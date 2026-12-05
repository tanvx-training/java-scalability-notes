# d13 — dữ kiện của verify d13, đọc từ namespace ckad-front, ckad-back (Deployment, Pod, Service, EndpointSlice, Ingress,
# NetworkPolicy), từ ConfigMap kubelet-config của kube-system (cluster domain), từ ~/drills/d13/answers.env, và từ phép thử
# THẬT: curl qua NodePort 30080 của ingress-nginx (Host shop.ckad.local, tới InternalIP của cka-w1), `kubectl exec` vào Pod
# front (curl có trong image agnhost), và từ một Pod tạm trong ckad:
#   SVC       Service api trong ckad-back: port 8080, targetPort 8080 (số, hay tên cổng 8080 của container), selector có
#             app=api và chọn đúng hai Pod api (không chọn db); EndpointSlice của api có đúng IP hai Pod api Ready, cổng 8080
#   INGRESS   Ingress shop-front (ckad-front) và shop-api (ckad-back): ingressClassName nginx, host shop.ckad.local, path `/`
#             và `/api`, pathType Prefix, backend front:8080 và api:8080; curl `/` trả `front-…`, `/api` trả `api-…`
#             (đường được phép: thử lại tới 10 giây)
#   NETPOL    NetworkPolicy default-deny (ckad-back: mọi Pod, Ingress, không rule nào), api-from-front (ckad-back: chọn Pod api,
#             không chọn db; một peer namespaceSelector theo kubernetes.io/metadata.name khớp ckad-front kèm podSelector khớp
#             Pod front; rule khai ports có 8080), front-egress (ckad-front: chọn Pod front, Egress, UDP và TCP 53 tới
#             kube-system và không rule cổng 53 nào thiếu `to`, và một peer namespaceSelector khớp ckad-back kèm podSelector
#             chọn Pod api, không chọn db, rule khai ports có 8080). Mỗi namespaceSelector chỉ được chọn đúng namespace của nó
#             (NotIn, Exists, In nhiều tên thì đỏ); rồi
#             thử thật: front → api.ckad-back:8080 được (theo tên, thử lại tới 10 giây); front → IP Pod db:8080 và
#             front → 1.1.1.1:80 bị chặn; Pod tạm trong ckad → IP Pod api:8080 và IP Pod db:8080 bị chặn (Pod tạm phân giải
#             được tên trước đã, để "bị chặn" không phải do Pod tạm hỏng mạng); front → 1.1.1.1 bị chặn chỉ tính khi Pod tạm
#             (không policy nào chọn) tới được 1.1.1.1:80; ingress-nginx → api được (curl `/api`)
#   API_FQDN  API_FQDN trong answers.env là tên DNS đầy đủ của Service api theo cluster domain thật (clusterDomain của
#             kubelet-config, không có thì search của /etc/resolv.conf trong Pod front)
# Đường bị chặn: curl hết giờ 3 giây hai lần liền (Calico bỏ gói, không trả RST); kết nối được thì thử lại tới 10 giây (policy
# vừa áp cần vài giây để Calico lập trình), vẫn được thì đỏ. Pod tạm d13-probe-<4 hex> (agnhost pause, đạt mức restricted:
# runAsNonRoot, uid 65534, allowPrivilegeEscalation false, drop ALL, seccomp RuntimeDefault; 10m/16Mi, giới hạn 50m/32Mi)
# luôn bị xoá: finally của Python (SIGTERM/SIGHUP/SIGINT cũng đi qua finally), trap EXIT của bash xoá theo nhãn, và Pod sót
# của lần chạy bị giết được xoá trước khi tạo Pod mới. Lời đỏ không in cluster domain hay FQDN verify suy ra; chỉ nhắc lại giá
# trị người học tự ghi.
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, curl). Mỗi lệnh có timeout. Chỉ ghi đúng Pod tạm.
probe_cleanup() {
  kubectl --request-timeout=15s -n ckad delete pod -l ckad.devprep.io/d13-probe=1 --ignore-not-found --wait=false >/dev/null 2>&1 || true
}
trap probe_cleanup EXIT
python3 - "$HOME" <<'PY'
import os, secrets, signal, sys, time
#@prelude
home = sys.argv[1]
FRONT, BACK, HOST = "ckad-front", "ckad-back", "shop.ckad.local"
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
PROBE_LABEL = "ckad.devprep.io/d13-probe"
NAME_KEY = "kubernetes.io/metadata.name"
ans = load_answers(f"{home}/drills/d13/answers.env")

def stop(sig, frame): raise SystemExit(1)
for s in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT): signal.signal(s, stop)

def live(p): return not p["metadata"].get("deletionTimestamp")
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def pods(ns, sel):
    return [p for p in (kj("-n", ns, "get", "pod", "-l", sel) or {}).get("items") or [] if live(p)]
def ready_pods(ns, sel):
    return [p for p in pods(ns, sel) if cond(p, "Ready") == "True" and (p.get("status") or {}).get("podIP")]
def sel_match(sel, labels):
    # LabelSelector (matchLabels, matchExpressions) trên một bộ nhãn. Selector rỗng ({}) khớp mọi thứ; None không khớp gì.
    if sel is None: return False
    labels = labels or {}
    if any(labels.get(a) != b for a, b in (sel.get("matchLabels") or {}).items()): return False
    for e in sel.get("matchExpressions") or []:
        key, op, vals = e.get("key"), e.get("operator"), e.get("values") or []
        if op == "In" and labels.get(key) not in vals: return False
        if op == "NotIn" and key in labels and labels[key] in vals: return False
        if op == "Exists" and key not in labels: return False
        if op == "DoesNotExist" and key in labels: return False
        if op not in ("In", "NotIn", "Exists", "DoesNotExist"): return False
    return True
def sel_keys(sel):
    return set((sel or {}).get("matchLabels") or {}) | {e.get("key") for e in (sel or {}).get("matchExpressions") or []}
def ptypes(np):
    sp = np.get("spec") or {}
    return sp.get("policyTypes") or (["Ingress"] + (["Egress"] if sp.get("egress") else []))
def has_port(rule, port, proto="TCP"):
    ps = rule.get("ports")
    if not ps: return True  # không khai ports: mọi cổng
    return any((p.get("protocol") or "TCP") == proto and p.get("port") in (port, str(port)) for p in ps)
def labels(o): return (o or {}).get("metadata", {}).get("labels") or {}
OTHER_NS = ("ckad-front", "ckad-back", "kube-system", "ckad", "default", "ingress-nginx", "ckad-zz-other")
def ns_pinned(sel, ns, ns_labels):
    # namespaceSelector theo kubernetes.io/metadata.name, khớp đúng namespace `ns` và không khớp namespace nào khác: NotIn,
    # Exists hay In nhiều tên cũng khớp namespace đích nhưng mở thêm namespace khác.
    return (NAME_KEY in sel_keys(sel) and sel_match(sel, {**(ns_labels or {}), NAME_KEY: ns})
            and not any(sel_match(sel, {NAME_KEY: o}) for o in OTHER_NS if o != ns))
def ports_8080(rule): return bool(rule.get("ports")) and has_port(rule, 8080)

def curl_exec(ns, pod, cont, url):
    # Một lần curl trong container: ("open", thân) | ("timeout",) | ("refused",) | ("dns",) | ("err", lời).
    rc, out, err = k("-n", ns, "exec", pod, "-c", cont, "--", "curl", "-sS", "--connect-timeout", "3", "--max-time", "3", url, timeout=15)
    if rc == 0: return ("open", out)
    # DNS bị egress chặn: curl không ra mã 6 mà hết giờ ở bước tra tên (mã 28, `Resolving timed out`, đo trên Calico).
    if rc == 28 and "Resolving timed out" in err: return ("dns",)
    if rc == 28: return ("timeout",)
    if rc == 7: return ("refused",)
    if rc == 6: return ("dns",)
    return ("err", first(err or out) or f"mã {rc}")
def allowed(fn, want):
    # Đường được phép: thử lại tới 10 giây cho tới khi thân bắt đầu bằng `want`. Trả (đạt?, kết quả cuối).
    end = time.monotonic() + 10
    while True:
        r = fn()
        if r[0] == "open" and r[1].startswith(want): return True, r
        if time.monotonic() >= end: return False, r
        time.sleep(1)
def blocked(fn):
    # Đường bị chặn: cần hai lần hết giờ liền. Kết nối được (hay lỗi khác) thì đếm lại từ đầu, thử tiếp tới 10 giây;
    # lần hết giờ thứ hai luôn được chạy, kể cả khi đã quá 10 giây. Trả (bị chặn?, kết quả cuối).
    end, streak = time.monotonic() + 10, 0
    while True:
        r = fn()
        if r[0] == "timeout":
            streak += 1
            if streak >= 2: return True, r
            continue
        streak = 0
        if time.monotonic() >= end: return False, r
        time.sleep(1)
def what(r):
    return {"open": "kết nối được", "refused": "bị từ chối (refused: không ai nghe, không phải policy chặn)",
            "dns": "không phân giải được tên", "timeout": "hết giờ"}.get(r[0], "lỗi: " + (r[1] if len(r) > 1 else ""))[:80]

# Dữ kiện chung
front_ns, back_ns = kj("get", "ns", FRONT), kj("get", "ns", BACK)
front_pods = ready_pods(FRONT, "app=front")
api_all = pods(BACK, "app=api")
api_ready = [p for p in api_all if cond(p, "Ready") == "True" and (p.get("status") or {}).get("podIP")]
db_ready = ready_pods(BACK, "app=db")
db_all = pods(BACK, "app=db")
fpod = front_pods[0]["metadata"]["name"] if front_pods else None
ext_blocked = None  # front → 1.1.1.1:80 hết giờ hai lần liền; chỉ có nghĩa khi Pod không bị policy nào chọn tới được đó

# 1. SVC
bad = []
svc = kj("-n", BACK, "get", "svc", "api")
if back_ns is None: bad.append("chưa có namespace ckad-back (chạy lại begin)")
elif svc is None: bad.append("chưa có Service api trong ckad-back (setup.sh tạo; đề đòi sửa đúng object đó, xoá rồi thì chạy lại begin)")
else:
    sp = svc.get("spec") or {}
    sel = sp.get("selector") or {}
    ports = sp.get("ports") or []
    if len(api_all) != 2 or len(api_ready) != 2: bad.append(f"Deployment api cần 2 Pod Ready (đang {len(api_ready)}/{len(api_all)})")
    if sel.get("app") != "api": bad.append(f"selector của Service api cần app=api (đang {','.join(f'{a}={b}' for a, b in sel.items())[:40] or 'trống'})")
    else:
        hit_db = [p for p in db_all if all(labels(p).get(a) == b for a, b in sel.items())]
        hit_api = [p for p in api_all if all(labels(p).get(a) == b for a, b in sel.items())]
        if hit_db: bad.append("selector của Service api chọn cả Pod db")
        if len(hit_api) != len(api_all): bad.append("selector của Service api không chọn hết Pod api (so với k get pod --show-labels)")
    p0 = ports[0] if len(ports) == 1 else None
    if p0 is None: bad.append(f"Service api cần đúng một cổng (đang {len(ports)})")
    else:
        if p0.get("port") != 8080: bad.append(f"Service api: port {p0.get('port')} không phải 8080 (Ingress và front gọi api:8080)")
        tp = p0.get("targetPort")
        names = {pp.get("name"): pp.get("containerPort") for p in api_all[:1] for c in p["spec"]["containers"] for pp in c.get("ports") or [] if pp.get("name")}
        if not (tp in (8080, "8080") or (isinstance(tp, str) and names.get(tp) == 8080)):
            bad.append(f"Service api: targetPort {tp} không tới cổng agnhost đang nghe (k -n ckad-back get pod -o yaml xem containerPort)")
    if not bad:
        sl = (kj("-n", BACK, "get", "endpointslices", "-l", "kubernetes.io/service-name=api") or {}).get("items")
        if sl is None: bad.append("không đọc được EndpointSlice của api")
        else:
            ips = {a for s in sl for e in s.get("endpoints") or [] if (e.get("conditions") or {}).get("ready") is not False for a in e.get("addresses") or []}
            eports = {p.get("port") for s in sl for p in s.get("ports") or []}
            want = {p["status"]["podIP"] for p in api_ready}
            if ips != want: bad.append(f"endpoints của api có {len(ips)} địa chỉ, cần đúng IP {len(want)} Pod api (k -n ckad-back get endpointslices -l kubernetes.io/service-name=api)")
            elif eports != {8080}: bad.append(f"endpoints của api ở cổng {','.join(str(x) for x in sorted(eports, key=str))}, cần 8080")
say("SVC", bad)

# 2. INGRESS
bad = []
def ing_check(ns, name, path, svcname):
    ing = kj("-n", ns, "get", "ingress", name)
    if ing is None: return [f"chưa có Ingress {name} trong {ns}"]
    sp, out = ing.get("spec") or {}, []
    if sp.get("ingressClassName") != "nginx": out.append(f"{name}: ingressClassName cần nginx (đang {sp.get('ingressClassName')})")
    rules = [r for r in sp.get("rules") or [] if r.get("host") == HOST]
    if not rules: return out + [f"{name}: chưa có rule host {HOST}"]
    ps = [p for r in rules for p in (r.get("http") or {}).get("paths") or [] if p.get("path") == path]
    if not ps: return out + [f"{name}: host {HOST} chưa có path {path}"]
    p = ps[0]
    if p.get("pathType") != "Prefix": out.append(f"{name}: path {path} cần pathType Prefix (đang {p.get('pathType')})")
    be = ((p.get("backend") or {}).get("service") or {})
    if be.get("name") != svcname or (be.get("port") or {}).get("number") != 8080:
        out.append(f"{name}: path {path} cần backend {svcname}:8080 (đang {be.get('name')}:{(be.get('port') or {}).get('number') or (be.get('port') or {}).get('name')})")
    return out
bad += ing_check(FRONT, "shop-front", "/", "front")
bad += ing_check(BACK, "shop-api", "/api", "api")
nodes = (kj("get", "node", "cka-w1") or {}).get("status", {}).get("addresses") or []
w1 = next((a.get("address") for a in nodes if a.get("type") == "InternalIP"), None)
def via_ingress(path):
    def go():
        rc, out, err = run("curl", "-sS", "--noproxy", "*", "--max-time", "3", "-H", f"Host: {HOST}", f"http://{w1}:30080{path}", timeout=10)
        return ("open", out) if rc == 0 else ("timeout",) if rc == 28 else ("err", first(err) or f"mã {rc}")
    return go
ing_api = None
if w1 is None: bad.append("không đọc được InternalIP của cka-w1")
else:
    ok, r = allowed(via_ingress("/"), "front-")
    if not ok: bad.append(f"curl -H 'Host: {HOST}' :30080/ không trả front-… ({(r[1] if r[0] == 'open' else what(r))[:50]})")
    ing_api, r = allowed(via_ingress("/api"), "api-")
    if not ing_api: bad.append(f"curl -H 'Host: {HOST}' :30080/api không trả api-… ({(r[1] if r[0] == 'open' else what(r))[:50]})")
say("INGRESS", bad)

# 3. NETPOL
bad = []
def np_get(ns, name): return kj("-n", ns, "get", "networkpolicy", name)
dd, aff, fe = np_get(BACK, "default-deny"), np_get(BACK, "api-from-front"), np_get(FRONT, "front-egress")
if dd is None: bad.append("chưa có NetworkPolicy default-deny trong ckad-back")
elif (dd["spec"].get("podSelector") or {}) not in ({}, {"matchLabels": {}}) or "Ingress" not in ptypes(dd) or dd["spec"].get("ingress"):
    bad.append("default-deny cần podSelector {} (mọi Pod), policyTypes có Ingress, không rule ingress nào")
if aff is None: bad.append("chưa có NetworkPolicy api-from-front trong ckad-back")
else:
    ps = aff["spec"].get("podSelector")
    if not all(sel_match(ps, labels(p)) for p in api_all) or any(sel_match(ps, labels(p)) for p in db_all):
        bad.append("api-from-front: podSelector cần chọn Pod api và không chọn db")
    if "Ingress" not in ptypes(aff): bad.append("api-from-front: policyTypes cần Ingress")
    peers = [(r, pe) for r in aff["spec"].get("ingress") or [] for pe in r.get("from") or []]
    fl = labels(front_pods[0]) if front_pods else {"app": "front"}
    front_l = {**labels(front_ns), NAME_KEY: FRONT}
    # Peer đúng hình dạng (namespaceSelector theo tên khớp ckad-front, cùng phần tử với podSelector chọn front), rồi hai điều
    # kiện riêng: namespaceSelector chỉ chọn ckad-front, và rule khai ports có 8080 (không khai ports là mọi cổng).
    cands = [(ns_pinned(pe.get("namespaceSelector"), FRONT, front_l), ports_8080(r)) for r, pe in peers
             if NAME_KEY in sel_keys(pe.get("namespaceSelector")) and sel_match(pe.get("namespaceSelector"), front_l)
             and pe.get("podSelector") is not None and sel_keys(pe.get("podSelector")) and sel_match(pe.get("podSelector"), fl)]
    if not cands: bad.append(f"api-from-front: cần một peer namespaceSelector theo {NAME_KEY}=ckad-front kèm podSelector app=front (cùng một phần tử from), cổng 8080")
    elif not any(a and b for a, b in cands):
        if not any(a for a, b in cands):
            bad.append("api-from-front: namespaceSelector phải chọn đúng ckad-front, chỉ namespace đó (NotIn, Exists hay In nhiều tên chọn cả namespace khác)")
        else: bad.append("api-from-front: rule từ front cần khai ports có TCP 8080 (không khai ports là mở mọi cổng của api)")
if fe is None: bad.append("chưa có NetworkPolicy front-egress trong ckad-front")
else:
    if not front_pods or not sel_match(fe["spec"].get("podSelector"), labels(front_pods[0])): bad.append("front-egress: podSelector cần chọn Pod front")
    if "Egress" not in ptypes(fe): bad.append("front-egress: policyTypes cần Egress")
    egress = fe["spec"].get("egress") or []
    ks_l = {NAME_KEY: "kube-system"}
    def dns_rules(pin):
        return [r for r in egress if r.get("ports") and any(
            NAME_KEY in sel_keys(pe.get("namespaceSelector")) and sel_match(pe.get("namespaceSelector"), ks_l)
            and (not pin or ns_pinned(pe.get("namespaceSelector"), "kube-system", ks_l)) for pe in r.get("to") or [])]
    def both53(rs): return any(has_port(r, 53, "UDP") for r in rs) and any(has_port(r, 53, "TCP") for r in rs)
    # Rule cổng 53 không có `to` mở DNS tới mọi đích: front vẫn phân giải được (và hành vi không lộ ra), nhưng đề đòi giới hạn
    # DNS tới kube-system, nên chấm theo hình dạng, kể cả khi đã có rule DNS đúng bên cạnh.
    open53 = any(r.get("ports") and not r.get("to") and (has_port(r, 53, "UDP") or has_port(r, 53, "TCP")) for r in egress)
    if both53(dns_rules(True)):
        if open53: bad.append("front-egress: DNS mở ra mọi đích: có rule cổng 53 không có to (DNS chỉ được tới kube-system)")
    elif open53: bad.append("front-egress: DNS chưa giới hạn tới kube-system (rule cổng 53 không có to: mở DNS tới mọi đích)")
    elif both53(dns_rules(False)):
        bad.append("front-egress: namespaceSelector của rule DNS phải chọn đúng kube-system, chỉ namespace đó (NotIn, Exists hay In nhiều tên chọn cả namespace khác)")
    else: bad.append("front-egress: thiếu DNS, cần egress UDP và TCP 53 tới namespace kube-system")
    # Lối ra tới api: một peer có namespaceSelector theo kubernetes.io/metadata.name khớp ckad-back và, trong cùng phần tử,
    # podSelector chọn Pod api mà không chọn db; cổng 8080 khai rõ. default-deny của ckad-back che mất khác biệt về hành vi
    # (peer chỉ có namespaceSelector, hay hai peer OR, vẫn không tới được db), nên phải chấm theo hình dạng.
    back_l = {**labels(back_ns), NAME_KEY: BACK}
    api_l = [labels(p) for p in api_all] or [{"app": "api"}]
    db_l = [labels(p) for p in db_all] or [{"app": "db"}]
    to_api = [(ns_pinned(pe.get("namespaceSelector"), BACK, back_l), ports_8080(r)) for r in egress for pe in r.get("to") or []
              if NAME_KEY in sel_keys(pe.get("namespaceSelector")) and sel_match(pe.get("namespaceSelector"), back_l)
              and pe.get("podSelector") is not None and all(sel_match(pe.get("podSelector"), l) for l in api_l)
              and not any(sel_match(pe.get("podSelector"), l) for l in db_l)]
    if not any(a and b for a, b in to_api):
        if to_api and not any(a for a, b in to_api):
            bad.append("front-egress: namespaceSelector tới api phải chọn đúng ckad-back, chỉ namespace đó (NotIn, Exists hay In nhiều tên chọn cả namespace khác)")
        else: bad.append(f"front-egress: tới api cần một peer namespaceSelector {NAME_KEY}=ckad-back kèm podSelector chọn api, không chọn db (cùng phần tử to), cổng 8080")
# Thử thật từ Pod front
api_ip = api_ready[0]["status"]["podIP"] if api_ready else None
db_ip = db_ready[0]["status"]["podIP"] if db_ready else None
if fpod is None: bad.append("không có Pod front Ready trong ckad-front để thử")
else:
    fx = lambda url: (lambda: curl_exec(FRONT, fpod, "front", url))
    ok, r = allowed(fx("http://api.ckad-back:8080/"), "api-")
    if not ok:
        if r[0] == "dns": bad.append("front không phân giải được api.ckad-back: egress của front chưa mở DNS (UDP/TCP 53 tới kube-system)")
        else: bad.append(f"front → api.ckad-back:8080 cần được, đang {what(r) if r[0] != 'open' else 'trả ' + r[1][:30]}")
    if db_ip is None: bad.append("không có Pod db Ready để thử")
    else:
        ok, r = blocked(fx(f"http://{db_ip}:8080/"))
        if not ok: bad.append(f"front → db:8080 cần bị chặn, đang {what(r)}")
    ext_blocked, r = blocked(fx("http://1.1.1.1:80/"))
    if not ext_blocked: bad.append(f"front → 1.1.1.1:80 (ra ngoài) cần bị chặn, đang {what(r)}")
if ing_api is False: bad.append("ingress-nginx → api cần được (curl /api qua 30080 không tới api)")
# Thử thật từ một Pod tạm trong ckad (không có policy nào chọn nó): api và db phải bị chặn.
probe = f"d13-probe-{secrets.token_hex(2)}"
spec = {"apiVersion": "v1", "kind": "Pod",
        "metadata": {"name": probe, "namespace": "ckad", "labels": {PROBE_LABEL: "1"}},
        "spec": {"automountServiceAccountToken": False, "terminationGracePeriodSeconds": 1, "restartPolicy": "Never",
                 "securityContext": {"runAsNonRoot": True, "runAsUser": 65534, "runAsGroup": 65534, "seccompProfile": {"type": "RuntimeDefault"}},
                 "containers": [{"name": "probe", "image": AGN, "args": ["pause"],
                                 "securityContext": {"allowPrivilegeEscalation": False, "capabilities": {"drop": ["ALL"]}},
                                 "resources": {"requests": {"cpu": "10m", "memory": "16Mi"}, "limits": {"cpu": "50m", "memory": "32Mi"}}}]}}
try:
    k("-n", "ckad", "delete", "pod", "-l", f"{PROBE_LABEL}=1", "--ignore-not-found", "--wait=false")
    rc, out, err = k("create", "-f", "-", stdin=json.dumps(spec).encode())
    if rc != 0: bad.append(f"không tạo được Pod thử trong ckad: {first(err)}")
    else:
        end = time.monotonic() + 60
        while cond(kj("-n", "ckad", "get", "pod", probe) or {}, "Ready") != "True" and time.monotonic() < end: time.sleep(1)
        if cond(kj("-n", "ckad", "get", "pod", probe) or {}, "Ready") != "True": bad.append(f"Pod thử {probe} trong ckad chưa Ready sau 60 giây")
        else:
            px = lambda url: (lambda: curl_exec("ckad", probe, "probe", url))
            end = time.monotonic() + 10
            while True:
                rc, out, err = k("-n", "ckad", "exec", probe, "-c", "probe", "--", "nslookup", "api.ckad-back", timeout=15)
                if rc == 0 or time.monotonic() >= end: break
                time.sleep(1)
            if rc != 0: bad.append("Pod thử trong ckad không phân giải được tên (mạng của Pod thử chưa sẵn sàng): chạy lại verify")
            else:
                for nm, ip in (("api", api_ip), ("db", db_ip)):
                    if ip is None: continue
                    ok, r = blocked(px(f"http://{ip}:8080/"))
                    if not ok: bad.append(f"Pod trong ckad → {nm}:8080 cần bị chặn, đang {what(r)}")
                if ext_blocked:
                    # front hết giờ tới 1.1.1.1 chỉ chứng minh front-egress chặn nếu Pod không policy tới được chính địa chỉ đó.
                    ok, r = allowed(px("http://1.1.1.1:80/"), "")
                    if not ok: bad.append(f"không kết luận được front → ngoài: Pod không policy trong ckad cũng không tới được 1.1.1.1:80 ({what(r)}; VM có ra Internet không?)")
finally:
    k("-n", "ckad", "delete", "pod", probe, "--ignore-not-found", "--wait=true", "--timeout=30s", timeout=40)
say("NETPOL", bad)

# 4. API_FQDN
bad = []
dom = None
rc, out, err = k("-n", "kube-system", "get", "cm", "kubelet-config", "-o", "jsonpath={.data.kubelet}")
m = re.search(r"(?m)^clusterDomain:\s*[\"']?([A-Za-z0-9.-]+?)\.?[\"']?\s*$", out) if rc == 0 else None
if m: dom = m.group(1).lower()
elif fpod:
    rc, out, err = k("-n", FRONT, "exec", fpod, "-c", "front", "--", "cat", "/etc/resolv.conf")
    m = re.search(r"(?m)^search\s.*?\bckad-front\.svc\.([A-Za-z0-9.-]+)", out) if rc == 0 else None
    if m: dom = m.group(1).lower().rstrip(".")
got = None
if ans is None: bad.append("chưa có ~/drills/d13/answers.env")
elif not ans.get("API_FQDN"): bad.append("answers.env chưa có API_FQDN")
else: got = ans["API_FQDN"]
if dom is None: bad.append("không đọc được cluster domain (kubelet-config của kube-system, resolv.conf của front)")
elif got is not None and got.lower().rstrip(".") != f"api.{BACK}.svc.{dom}":
    # Không in cluster domain hay FQDN verify suy ra: đó là đáp án. Chỉ nhắc lại giá trị người học ghi.
    bad.append(f"API_FQDN={got[:60]} chưa phải tên DNS đầy đủ của Service api (dạng <service>.<namespace>.svc.<cluster domain>)")
say("API_FQDN", bad)
PY
