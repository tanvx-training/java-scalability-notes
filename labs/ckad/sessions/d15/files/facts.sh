# d15 — dữ kiện của verify d15, đọc từ sáu namespace ckad-inc-1…6 (một lệnh `get` gom Deployment, ReplicaSet, Pod, Service,
# EndpointSlice, ResourceQuota mỗi namespace), `exec <Pod web> -- printenv API_KEY`, phép thử THẬT từ một Pod tạm trong chính
# namespace đó (curl http://web/), ~/drills/d15/answers.env và hai tệp root của setup.sh đọc bằng `sudo -n cat`: ánh xạ
# namespace → loại lỗi (/root/.lab/ckad-d15/map, không bao giờ in ra) và giá trị gốc của API_KEY (/root/.lab/ckad-d15/api-key,
# không bao giờ in ra).
#   INC_N  (N = 1…6) app web của ckad-inc-N khoẻ tận gốc, rồi INC_N trong answers.env bằng loại lỗi của ánh xạ:
#          - Deployment web có 2 replica, rollout xong (observedGeneration, 2 Pod của bản mới, cả hai Ready, không còn Pod cũ);
#          - Service web có endpoints đúng IP hai Pod web Ready;
#          - khi rollout đã xong: image agnhost 2.67.0 như trước sự cố; readinessProbe còn, httpGet hay tcpSocket tới cổng
#            8080; API_KEY đọc từ Secret web-cred (secretKeyRef) và `printenv API_KEY` trong Pod web bằng giá trị gốc; có
#            ResourceQuota với hard.pods ≥ 3 (2 replica + 1 surge). Xoá quota, xoá probe, bỏ env API_KEY đều đỏ;
#          - khi rollout xong và endpoints đúng: Pod tạm trong namespace gọi http://web/ được và nhận tên một Pod web (thử lại
#            tới 10 giây: policy vừa sửa cần vài giây để Calico lập trình).
#          Lời đỏ chỉ nói app chưa khoẻ ở đâu và "loại lỗi ghi chưa khớp"; không in loại đúng. Các kiểm tra chỉ có nghĩa khi
#          rollout đã xong (probe, image, API_KEY, quota, gọi thử) không chạy khi rollout còn kẹt, để lời đỏ của bốn lỗi làm
#          kẹt rollout giống hệt nhau trên đầu vào (verify không được thành công cụ chẩn đoán thay người học).
#   ANS    answers.env có đủ INC_1…INC_6, mỗi giá trị một trong image|probe|selector|secret|quota|netpol, sáu giá trị khác
#          nhau (mỗi loại lỗi đúng một namespace).
# Pod tạm d15-probe-<4 hex> (agnhost pause, mức restricted, 10m/16Mi, giới hạn 50m/32Mi) chỉ tạo ở namespace cần gọi thử, luôn
# bị xoá: finally của Python (SIGTERM/SIGHUP/SIGINT cũng đi qua finally), trap EXIT của bash xoá theo nhãn ở cả sáu namespace,
# và Pod sót của lần chạy bị giết được xoá trước khi tạo mới. Bị quota từ chối (Pod cũ vừa thay còn đếm) thì thử tạo lại tới
# 30 giây. In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, sudo -n). Mỗi lệnh có timeout. Chỉ ghi
# đúng Pod tạm.
probe_cleanup() {
  for n in 1 2 3 4 5 6; do
    kubectl --request-timeout=15s -n ckad-inc-$n delete pod -l ckad.devprep.io/d15-probe=1 --ignore-not-found --wait=false >/dev/null 2>&1 || true
  done
}
trap probe_cleanup EXIT
python3 - "$HOME" <<'PY'
import secrets, signal, sys, time
#@prelude
home = sys.argv[1]
TYPES = ("image", "probe", "selector", "secret", "quota", "netpol")
NSS = [f"ckad-inc-{i}" for i in range(1, 7)]
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
LAB = "/root/.lab/ckad-d15"
PROBE_LABEL = "ckad.devprep.io/d15-probe"
ans = load_answers(f"{home}/drills/d15/answers.env")

def stop(sig, frame): raise SystemExit(1)
for s in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT): signal.signal(s, stop)

def live(o): return not o["metadata"].get("deletionTimestamp")
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def labels(o): return (o or {}).get("metadata", {}).get("labels") or {}
def ready(p): return cond(p, "Ready") == "True"
def norm(v): return (v or "").strip().lower()
def port_num(c, p):
    if isinstance(p, int): return p
    if isinstance(p, str) and p.isdigit(): return int(p)
    return next((x.get("containerPort") for x in c.get("ports") or [] if p and x.get("name") == p), None)
def qty(v):
    try: return int(str(v))
    except ValueError: return None

# Ánh xạ của setup.sh: đúng sáu dòng "<namespace> <loại>", sáu loại khác nhau; lệch thì không đoán.
rc, out, _ = run("sudo", "-n", "cat", f"{LAB}/map")
mp = {}
for line in (out.splitlines() if rc == 0 else []):
    p = line.split()
    if len(p) == 2 and p[0] in NSS and p[1] in TYPES: mp[p[0]] = p[1]
if sorted(mp) != sorted(NSS) or sorted(mp.values()) != sorted(TYPES): mp = None
rc, out, _ = run("sudo", "-n", "cat", f"{LAB}/api-key")
key = out.strip() if rc == 0 and out.strip() else None

# 1. Sức khoẻ từng namespace (chưa gọi thử).
res = {}
for ns in NSS:
    bad, r = [], {"net": False}
    res[ns] = (bad, r)
    lst = kj("-n", ns, "get", "deployments,replicasets,pods,services,endpointslices,resourcequotas")
    if lst is None: bad.append(f"không đọc được namespace {ns} (apiserver chậm? chạy lại verify)"); continue
    by = {}
    for o in lst.get("items") or []: by.setdefault(o.get("kind"), []).append(o)
    dep = next((d for d in by.get("Deployment", []) if d["metadata"]["name"] == "web"), None)
    svc = next((s for s in by.get("Service", []) if s["metadata"]["name"] == "web"), None)
    if dep is None:
        bad.append(f"chưa có Deployment web trong {ns}: chạy lại ./labs/lab begin ckad d15"); continue
    pods = [p for p in by.get("Pod", []) if live(p) and labels(p).get("app") == "web"]
    rpods = [p for p in pods if ready(p) and (p.get("status") or {}).get("podIP")]
    sp, st = dep.get("spec") or {}, dep.get("status") or {}
    want = sp.get("replicas", 1)
    rolled = (want == 2 and st.get("observedGeneration", 0) >= dep["metadata"].get("generation", 0)
              and all(st.get(f, 0) == 2 for f in ("replicas", "updatedReplicas", "readyReplicas", "availableReplicas"))
              and len(pods) == 2 and len(rpods) == 2)
    if want != 2: bad.append(f"Deployment web cần 2 replica (đang {want})")
    elif not rolled: bad.append("rollout của web chưa xong (xem rollout status, rs, Pod, events)")
    ep_ok = False
    if svc is None: bad.append("chưa có Service web")
    else:
        sl = [s for s in by.get("EndpointSlice", []) if labels(s).get("kubernetes.io/service-name") == "web"]
        ips = {a for s in sl for e in s.get("endpoints") or [] if (e.get("conditions") or {}).get("ready") is not False
               for a in e.get("addresses") or []}
        wips = {p["status"]["podIP"] for p in rpods}
        if not ips: bad.append("Service web: endpoints rỗng")
        elif ips != wips: bad.append(f"Service web: endpoints có {len(ips)} địa chỉ, cần đúng IP các Pod web Ready")
        else: ep_ok = True
    if not rolled: continue
    tmpl = ((sp.get("template") or {}).get("spec") or {}).get("containers") or []
    c = by_name(tmpl, "web") or (tmpl[0] if tmpl else {})
    if c.get("image") != AGN: bad.append("image của web cần agnhost 2.67.0 như trước sự cố")
    rp = c.get("readinessProbe")
    if not rp: bad.append("readinessProbe của web đã bị xoá: xoá probe không phải sửa tận gốc")
    else:
        h = rp.get("httpGet") or rp.get("tcpSocket")
        if not h or port_num(c, h.get("port")) != 8080:
            bad.append("readinessProbe của web cần httpGet hay tcpSocket tới cổng 8080 (cổng app nghe)")
    env = by_name(c.get("env"), "API_KEY")
    ref = ((env or {}).get("valueFrom") or {}).get("secretKeyRef") or {}
    if env is None: bad.append("Pod web chưa có env API_KEY: bỏ env không phải sửa tận gốc")
    elif ref.get("name") != "web-cred": bad.append("API_KEY cần đọc từ Secret web-cred (valueFrom.secretKeyRef)")
    elif key is None: bad.append("không đọc được giá trị gốc của API_KEY: chạy lại ./labs/lab begin ckad d15")
    else:
        rc, out, err = k("-n", ns, "exec", rpods[0]["metadata"]["name"], "-c", c.get("name", "web"), "--", "printenv", "API_KEY", timeout=25)
        if rc != 0 or out.strip() != key: bad.append("API_KEY trong Pod web chưa bằng giá trị gốc của Secret web-cred")
    qs = by.get("ResourceQuota", [])
    hp = [qty(((q.get("spec") or {}).get("hard") or {}).get("pods")) for q in qs]
    if not qs: bad.append("chưa có ResourceQuota nào: xoá quota không phải sửa tận gốc")
    elif not any(h is not None and h >= 3 for h in hp):
        bad.append("ResourceQuota cần hard.pods ≥ 3 (2 replica + 1 surge), không thì rollout sau lại kẹt")
    r["net"] = ep_ok and svc is not None

# 2. Gọi thử http://web/ từ Pod tạm trong mỗi namespace cần (rollout xong, endpoints đúng).
def curl_exec(ns, pod):
    rc, out, err = k("-n", ns, "exec", pod, "-c", "probe", "--", "curl", "-sS", "--connect-timeout", "3", "--max-time", "3", "http://web/", timeout=15)
    if rc == 0: return ("open", out)
    if rc == 28: return ("timeout",)
    if rc == 7: return ("refused",)
    if rc == 6: return ("dns",)
    return ("err", first(err or out) or f"mã {rc}")
def what(r):
    return {"open": "trả " + (r[1][:30] if len(r) > 1 else ""), "refused": "bị từ chối", "timeout": "hết giờ",
            "dns": "không phân giải được tên web"}.get(r[0], "lỗi: " + (r[1] if len(r) > 1 else ""))[:60]
def spec_of(ns, name):
    return {"apiVersion": "v1", "kind": "Pod",
            "metadata": {"name": name, "namespace": ns, "labels": {PROBE_LABEL: "1"}},
            "spec": {"automountServiceAccountToken": False, "terminationGracePeriodSeconds": 1, "restartPolicy": "Never",
                     "securityContext": {"runAsNonRoot": True, "runAsUser": 65534, "runAsGroup": 65534, "seccompProfile": {"type": "RuntimeDefault"}},
                     "containers": [{"name": "probe", "image": AGN, "args": ["pause"],
                                     "securityContext": {"allowPrivilegeEscalation": False, "capabilities": {"drop": ["ALL"]}},
                                     "resources": {"requests": {"cpu": "10m", "memory": "16Mi"}, "limits": {"cpu": "50m", "memory": "32Mi"}}}]}}
need = [ns for ns in NSS if res[ns][1]["net"]]
probes = {}
try:
    for ns in need: k("-n", ns, "delete", "pod", "-l", f"{PROBE_LABEL}=1", "--ignore-not-found", "--wait=false")
    pend = {ns: f"d15-probe-{secrets.token_hex(2)}" for ns in need}
    end = time.monotonic() + 30
    while pend:
        for ns, name in list(pend.items()):
            rc, out, err = k("create", "-f", "-", stdin=json.dumps(spec_of(ns, name)).encode())
            if rc == 0: probes[ns] = name; del pend[ns]
            elif "exceeded quota" not in err or time.monotonic() >= end:
                res[ns][0].append(f"không tạo được Pod thử trong {ns}: {first(err)}"); del pend[ns]
        if pend: time.sleep(2)
    # Một lệnh get cho mọi Pod tạm, mỗi 2 giây: kubectl lặp theo từng namespace mỗi giây làm cka-cp (2 vCPU) quá tải khi
    # cluster đã chậm (đo: tải VM 34 lúc chạy song song sáu vòng chờ).
    end = time.monotonic() + 60
    waiting = set(probes)
    while waiting and time.monotonic() < end:
        lst = (kj("get", "pod", "-A", "-l", f"{PROBE_LABEL}=1") or {}).get("items") or []
        up = {(p["metadata"].get("namespace"), p["metadata"]["name"]) for p in lst if live(p) and ready(p)}
        waiting = {ns for ns in waiting if (ns, probes[ns]) not in up}
        if waiting: time.sleep(2)
    for ns, name in probes.items():
        if ns in waiting: res[ns][0].append(f"Pod thử {name} chưa Ready sau 60 giây: chạy lại verify"); continue
        end = time.monotonic() + 10
        while True:
            r = curl_exec(ns, name)
            if r[0] == "open" and r[1].startswith("web-"): break
            if time.monotonic() >= end:
                res[ns][0].append(f"gọi http://web từ Pod cùng namespace không được: {what(r)}"); break
            time.sleep(1)
finally:
    for ns, name in probes.items():
        k("-n", ns, "delete", "pod", name, "--ignore-not-found", "--wait=true", "--timeout=30s", timeout=40)

# 3. Loại lỗi ghi trong answers.env.
for i, ns in enumerate(NSS, 1):
    bad, kk = res[ns][0], f"INC_{i}"
    if mp is None: bad.append("không đọc được ánh xạ sự cố của setup: chạy lại ./labs/lab begin ckad d15")
    if ans is None: bad.append("chưa có ~/drills/d15/answers.env")
    elif not norm(ans.get(kk)): bad.append(f"answers.env chưa có {kk}")
    elif norm(ans[kk]) not in TYPES: bad.append(f"{kk}={ans[kk][:20]} không phải một trong {'|'.join(TYPES)}")
    elif mp is not None and norm(ans[kk]) != mp[ns]: bad.append(f"{kk}={norm(ans[kk])}: loại lỗi ghi chưa khớp")
    say(kk, bad)
bad = []
if ans is None: bad.append("chưa có ~/drills/d15/answers.env")
else:
    miss = [f"INC_{i}" for i in range(1, 7) if not norm(ans.get(f"INC_{i}"))]
    if miss: bad.append("answers.env chưa có " + ", ".join(miss))
    vals = [norm(ans.get(f"INC_{i}")) for i in range(1, 7)]
    if any(v and v not in TYPES for v in vals): bad.append("có giá trị INC_N ngoài image|probe|selector|secret|quota|netpol")
    dup = sorted({v for v in vals if v and vals.count(v) > 1})
    if dup: bad.append(f"{len(dup)} loại bị ghi trùng ở hai namespace: mỗi loại lỗi đúng một namespace")
say("ANS", bad)
PY
