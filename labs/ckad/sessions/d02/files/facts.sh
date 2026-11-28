# d02 — dữ kiện của verify d02: Deployment ckad/hello có init container wait-catalog (chờ DNS catalog.shop), sidecar native
# log-shipper (initContainers, restartPolicy Always), emptyDir applog gắn chung với container hello (LOG_FILE); một request vừa
# gọi hiện trong `logs -c log-shipper`; Pod READY 2/2 với requests/limits nhỏ; ~/ckad/d02/hello-multi.yaml khớp cluster
# (nội dung tệp, qua replace --dry-run=server); tình huống hỏng (tên DNS sai) đã làm thật và INIT_STUCK_STATUS khớp STATUS
# mà kubectl in cho Pod kẹt của chính ReplicaSet tên sai.
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3). Chỉ đọc: ngoài một GET /verify-<token> qua
# apiserver proxy (thêm một dòng access log) và một replace --dry-run=server (không ghi gì); mỗi lệnh có timeout.
python3 - "$HOME" <<'PY'
import json, os, re, secrets, subprocess, sys, time
home = sys.argv[1]
IMG = "localhost/shop/hello:1.1"
BUSYBOX = "busybox:1.37"
GOOD = "catalog.shop.svc.cluster.local"
BAD = re.compile(r"catalog\.shop\.svc\.cluster\.loca(?!l)")
LOG_FILE = "/var/log/app/access.log"
# Init container thật sự chờ: có công cụ tra tên và một vòng lặp (`echo <tên>` không phải chờ).
LOOKUP = re.compile(r"\b(nslookup|getent|dig|host|nc)\b")
LOOP = re.compile(r"\b(until|while)\b")
# kubectl in STATUS `Init:<số init đã xong hoặc sidecar đã chạy>/<số initContainers>` cho Pod đang chờ ở một init container
# (đo trên lab, Kubernetes 1.37.2: `Init:0/2` với wait-catalog, log-shipper; `Init:0/1` khi chưa có sidecar). Giá trị đúng
# của INIT_STUCK_STATUS tính từ template của ReplicaSet tên sai: chỉ số của init container chờ tên sai / số initContainers.
def stuck_status(t):
    ic = (t.get("spec") or {}).get("initContainers") or []
    i = next((n for n, c in enumerate(ic) if BAD.search(cmdline(c))), None)
    return None if i is None else f"Init:{i}/{len(ic)}"

def run(*args, timeout=30, stdin=None):
    try:
        p = subprocess.run(args, capture_output=True, timeout=timeout, input=stdin)
        return p.returncode, p.stdout.decode(errors="replace").strip(), p.stderr.decode(errors="replace").strip()
    except Exception as e:
        return 99, "", str(e)
def js(rc, out):
    try: return json.loads(out) if rc == 0 else None
    except Exception: return None
def k(*a, timeout=30): return run("kubectl", "--request-timeout=15s", *a, timeout=timeout)
def kj(*a): return js(*k(*a, "-o", "json")[:2])
def say(key, bad): print(f"{key}=" + ("; ".join(bad)[:170] or "đạt"))
def first(s): return (s.splitlines() or [""])[0][:70]
def cpu_m(q):
    q = str(q or "")
    try: return float(q[:-1]) if q.endswith("m") else float(q) * 1000
    except ValueError: return None
UNITS = {"Ki": 2**10, "Mi": 2**20, "Gi": 2**30, "K": 10**3, "M": 10**6, "G": 10**9, "": 1}
def mem_b(q):
    m = re.fullmatch(r"([0-9.]+)(Ki|Mi|Gi|K|M|G|)", str(q or ""))
    return float(m.group(1)) * UNITS[m.group(2)] if m else None
def cmdline(c): return " ".join((c.get("command") or []) + (c.get("args") or []))
def by_name(lst, n): return next((c for c in lst or [] if c.get("name") == n), None)

dep = kj("-n", "ckad", "get", "deploy", "hello")
spec = (dep or {}).get("spec", {}).get("template", {}).get("spec", {})
inits = spec.get("initContainers") or []
ctrs = spec.get("containers") or []
names_i = [c.get("name") for c in inits]
# Pod hiện tại của deploy/hello: đúng một Pod chưa bị xoá, thuộc ReplicaSet mới nhất (pod-template-hash của template hiện tại).
pod, pod_err = None, ""
if dep is not None:
    sel = ",".join(f"{a}={b}" for a, b in (dep["spec"]["selector"].get("matchLabels") or {}).items())
    pods = [p for p in (kj("-n", "ckad", "get", "pod", "-l", sel) or {}).get("items", []) if not p["metadata"].get("deletionTimestamp")]
    rss = (kj("-n", "ckad", "get", "rs", "-l", sel) or {}).get("items", [])
    uid = dep["metadata"]["uid"]
    rev = dep["metadata"].get("annotations", {}).get("deployment.kubernetes.io/revision")
    cur = next((r for r in rss if any(o.get("uid") == uid for o in r["metadata"].get("ownerReferences") or [])
                and r["metadata"].get("annotations", {}).get("deployment.kubernetes.io/revision") == rev), None)
    h = (cur or {}).get("metadata", {}).get("labels", {}).get("pod-template-hash")
    mine = [p for p in pods if h and p["metadata"].get("labels", {}).get("pod-template-hash") == h]
    if len(pods) != 1 or len(mine) != 1:
        pod_err = f"cần đúng 1 Pod của template hiện tại, đang có {len(pods)} Pod ({len(mine)} của template mới)"
    else:
        pod = mine[0]
def cstat(kind, n):
    return by_name(((pod or {}).get("status") or {}).get(kind), n) or {}

# 1. INIT: initContainers[0] là wait-catalog (busybox:1.37), chờ đúng tên catalog.shop.svc.cluster.local, là init thường
# (không restartPolicy Always); trong Pod hiện tại nó đã chạy xong: terminated, exit 0.
bad = []
if dep is None: bad.append("chưa có Deployment ckad/hello")
elif "wait-catalog" not in names_i: bad.append("chưa có init container wait-catalog")
else:
    c = by_name(inits, "wait-catalog")
    if names_i[0] != "wait-catalog": bad.append(f"init đầu tiên là {names_i[0]}, cần wait-catalog")
    if c.get("image") != BUSYBOX: bad.append(f"wait-catalog image {c.get('image')}, cần {BUSYBOX}")
    if c.get("restartPolicy") == "Always": bad.append("wait-catalog có restartPolicy Always (thành sidecar), cần init thường")
    if GOOD not in cmdline(c): bad.append(f"lệnh wait-catalog không chờ {GOOD}")
    elif not LOOKUP.search(cmdline(c)) or not LOOP.search(cmdline(c)):
        bad.append("wait-catalog không lặp tra DNS (cần until/while với nslookup/getent/dig/nc)")
    if pod is None: bad.append(pod_err)
    else:
        t = (cstat("initContainerStatuses", "wait-catalog").get("state") or {}).get("terminated") or {}
        if t.get("exitCode") != 0: bad.append("wait-catalog chưa chạy xong với exit 0 trong Pod hiện tại")
say("INIT", bad)

# 2. SIDECAR: log-shipper nằm trong initContainers, sau wait-catalog, restartPolicy Always, busybox:1.37; containers chỉ có
# hello (sidecar để trong containers là sidecar kiểu cũ: đỏ); trong Pod hiện tại log-shipper đang chạy.
bad = []
if dep is None: bad.append("chưa có Deployment ckad/hello")
else:
    if "log-shipper" in [c.get("name") for c in ctrs]: bad.append("log-shipper nằm trong containers, cần initContainers + restartPolicy Always")
    elif [c.get("name") for c in ctrs] != ["hello"]: bad.append("containers phải chỉ có hello: " + ", ".join(c.get("name", "?") for c in ctrs)[:50])
    c = by_name(inits, "log-shipper")
    if c is None: bad.append("initContainers chưa có log-shipper")
    else:
        if c.get("restartPolicy") != "Always": bad.append("log-shipper chưa có restartPolicy: Always (init thường sẽ chặn Pod)")
        if c.get("image") != BUSYBOX: bad.append(f"log-shipper image {c.get('image')}, cần {BUSYBOX}")
        if "wait-catalog" in names_i and names_i.index("log-shipper") < names_i.index("wait-catalog"):
            bad.append("log-shipper đứng trước wait-catalog, cần sau")
        if pod is None: bad.append(pod_err)
        else:
            s = cstat("initContainerStatuses", "log-shipper")
            if not (s.get("state") or {}).get("running"): bad.append("log-shipper không chạy trong Pod hiện tại")
say("SIDECAR", bad)

# 3. MOUNT: volume applog là emptyDir; hello có LOG_FILE=/var/log/app/access.log nằm trong mount applog của nó; log-shipper
# gắn cùng volume applog và tail tệp access.log.
bad = []
if dep is None: bad.append("chưa có Deployment ckad/hello")
else:
    vol = by_name(spec.get("volumes"), "applog")
    if vol is None: bad.append("chưa có volume applog")
    elif "emptyDir" not in vol: bad.append("volume applog không phải emptyDir")
    h = by_name(ctrs, "hello") or {}
    env = {e.get("name"): e.get("value") for e in h.get("env") or []}
    if env.get("LOG_FILE") != LOG_FILE: bad.append(f"hello LOG_FILE={env.get('LOG_FILE') or '(chưa đặt)'}, cần {LOG_FILE}")
    hm = [m for m in h.get("volumeMounts") or [] if m.get("name") == "applog"]
    if not hm: bad.append("hello chưa gắn applog")
    elif not any(LOG_FILE.startswith(m["mountPath"].rstrip("/") + "/") for m in hm): bad.append("LOG_FILE không nằm trong mount applog của hello")
    s = by_name(inits, "log-shipper") or by_name(ctrs, "log-shipper") or {}
    if not [m for m in s.get("volumeMounts") or [] if m.get("name") == "applog"]: bad.append("log-shipper chưa gắn applog (không mount chung)")
    if "access.log" not in cmdline(s): bad.append("log-shipper không đọc access.log")
say("MOUNT", bad)

# 4. LOGLINE: GET /verify-<token> qua apiserver proxy của Service hello; trong 20 giây dòng có token hiện trong log của
# container log-shipper của Pod hiện tại.
bad = []
if pod is None: bad.append(pod_err or "chưa có Deployment ckad/hello")
else:
    tok = "verify-" + secrets.token_hex(4)
    rc, out, err = k("get", "--raw", f"/api/v1/namespaces/ckad/services/hello:8080/proxy/{tok}")
    if not out.startswith("hello-shop"): bad.append(f"GET /{tok} trả '" + (out or first(err))[:50] + "'")
    else:
        seen, last = False, ""
        end = time.time() + 20
        while time.time() < end:
            rc, out, err = k("-n", "ckad", "logs", pod["metadata"]["name"], "-c", "log-shipper", "--tail=200")
            if rc == 0 and tok in out: seen = True; break
            last = first(err) if rc else (out.splitlines() or ["(trống)"])[-1][:60]
            if rc and "not valid for pod" in err: last = "Pod không có container log-shipper"; break
            time.sleep(2)
        if not seen: bad.append(f"logs -c log-shipper chưa có dòng của GET /{tok} (cuối: {last})")
say("LOGLINE", bad)

# 5. FILE: ~/ckad/d02/hello-multi.yaml tự mô tả đủ Deployment ckad/hello. Đọc nội dung tệp (create --dry-run=client), bỏ
# resourceVersion/uid, gửi PUT thử (`replace --dry-run=server`: server điền mặc định, không trộn với cluster) rồi so
# spec.template và replicas với cluster. Không dùng apply --dry-run: apply là trộn ba bên với last-applied-configuration,
# nên tệp cũ của d01 vẫn "khớp" một Deployment mà init container, sidecar, volume được thêm bằng patch/edit/set.
bad = []
path = f"{home}/ckad/d02/hello-multi.yaml"
RESTARTED = "kubectl.kubernetes.io/restartedAt"
def tmpl(o):
    t = json.loads(json.dumps(o["spec"]["template"]))
    (t.get("metadata", {}).get("annotations") or {}).pop(RESTARTED, None)   # `rollout restart` thêm ở cluster, không ở tệp
    if not (t.get("metadata", {}).get("annotations")): t.get("metadata", {}).pop("annotations", None)
    return t
if not os.path.isfile(path): bad.append("chưa có ~/ckad/d02/hello-multi.yaml")
elif dep is None: bad.append("chưa có Deployment ckad/hello")
else:
    # Tệp nhiều tài liệu (Deployment + Service) cho ra nhiều object JSON nối nhau, không phải một List.
    rc, out, err = k("create", "--dry-run=client", "-o", "json", "-f", path)
    objs, dec, i = [], json.JSONDecoder(), 0
    try:
        while rc == 0 and i < len(out):
            while i < len(out) and out[i].isspace(): i += 1
            if i >= len(out): break
            o, i = dec.raw_decode(out, i)
            objs += o.get("items", []) if o.get("kind") == "List" else [o]
    except ValueError: objs = []
    if not objs: bad.append("không đọc được tệp: " + (first(err) or "không có object nào"))
    else:
        items = objs
        f = next((o for o in items if o.get("kind") == "Deployment" and o.get("metadata", {}).get("name") == "hello"
                  and o["metadata"].get("namespace", "ckad") == "ckad"), None)
        if f is None: bad.append("tệp không có Deployment hello trong namespace ckad")
        else:
            for key in ("resourceVersion", "uid", "creationTimestamp", "generation", "managedFields"): f["metadata"].pop(key, None)
            f["metadata"]["namespace"] = "ckad"
            f.pop("status", None)
            rc, out, err = run("kubectl", "--request-timeout=15s", "-n", "ckad", "replace", "--dry-run=server", "-f", "-",
                               "-o", "json", timeout=45, stdin=json.dumps(f).encode())
            r = js(rc, out)
            if r is None: bad.append("replace --dry-run=server với nội dung tệp lỗi: " + first(err))
            else:
                if r["spec"].get("replicas") != dep["spec"].get("replicas"): bad.append("replicas trong tệp khác cluster")
                if tmpl(r) != tmpl(dep):
                    ft, lt = r["spec"]["template"]["spec"], dep["spec"]["template"]["spec"]
                    diff = [key for key in sorted(set(ft) | set(lt)) if ft.get(key) != lt.get(key)] or ["metadata"]
                    bad.append("template trong tệp khác cluster (" + ", ".join(diff)[:60] + "): tệp không mô tả Deployment đang chạy")
say("FILE", bad)

# 6. ANS: tình huống hỏng đã làm thật — deploy/hello từng rollout với wait-catalog chờ tên sai catalog.shop.svc.cluster.loca:
# một ReplicaSet do chính nó sở hữu (ownerReference uid) có template như vậy, nay 0 replica (ReplicaSet cũ ở lại theo
# revisionHistoryLimit, bền qua down/up). INIT_STUCK_STATUS trong answers.env khớp STATUS đo được; không còn Pod tên sai.
bad = []
rb, want = [], set()
rss = (kj("-n", "ckad", "get", "rs") or {}).get("items")
if dep is None: bad.append("chưa có Deployment ckad/hello")
elif rss is None: bad.append("không đọc được ReplicaSet ở ckad")
else:
    uid = dep["metadata"]["uid"]
    def wrong(t): return any(BAD.search(cmdline(c)) for c in (t.get("spec") or {}).get("initContainers") or [])
    rb = [r for r in rss if any(o.get("kind") == "Deployment" and o.get("uid") == uid for o in r["metadata"].get("ownerReferences") or [])
          and wrong(r["spec"]["template"])]
    want = {stuck_status(r["spec"]["template"]) for r in rb}
    if not rb: bad.append("chưa thấy ReplicaSet tên sai (cluster.loca) của deploy/hello: chưa làm tình huống hỏng?")
    elif any(r["spec"].get("replicas", 1) != 0 for r in rb): bad.append("ReplicaSet tên sai còn replicas > 0 (chưa sửa)")
    if wrong(dep["spec"]["template"]): bad.append("Deployment vẫn chờ tên sai")
ans = {}
try:
    for l in open(f"{home}/drills/d02/answers.env"):
        if "=" in l and not l.lstrip().startswith("#"):
            a, b = l.strip().split("=", 1); ans[a.strip()] = b.strip().strip('"\'')
except Exception: bad.append("chưa có ~/drills/d02/answers.env")
if ans:
    v = ans.get("INIT_STUCK_STATUS")
    if v is None: bad.append("answers.env chưa có INIT_STUCK_STATUS")
    elif rb and v not in want: bad.append(f"INIT_STUCK_STATUS={v} chưa đúng STATUS thật")
pods = (kj("-n", "ckad", "get", "pod") or {}).get("items")
if pods is None: bad.append("không đọc được Pod ở ckad")
else:
    # Pod tên sai đang Terminating (sh của vòng chờ bỏ qua SIGTERM: kubelet chờ hết 30 giây grace) không tính là còn.
    left = [p["metadata"]["name"] for p in pods if not p["metadata"].get("deletionTimestamp")
            and any(BAD.search(cmdline(c)) for c in p["spec"].get("initContainers") or [])]
    if left: bad.append("còn Pod chờ tên sai: " + ", ".join(left)[:60])
say("ANS", bad)

# 7. READY: Deployment hello 1/1 Available, cập nhật xong; Pod hiện tại Ready, `kubectl get pod` in READY 2/2 (hello và
# sidecar log-shipper); hello vẫn :1.1; mọi container (kể cả init, sidecar) có requests và limits: busybox ≤ 50m/64Mi,
# hello ≤ 100m/192Mi.
bad = []
if dep is None: bad.append("chưa có Deployment ckad/hello")
else:
    st = dep.get("status") or {}
    if not (dep["spec"].get("replicas") == 1 and st.get("observedGeneration", 0) >= dep["metadata"]["generation"]
            and st.get("availableReplicas", 0) == 1 and st.get("updatedReplicas", 0) == 1 and st.get("replicas", 0) == 1):
        bad.append(f"chưa 1/1 Available (available {st.get('availableReplicas', 0)}, updated {st.get('updatedReplicas', 0)}, replicas {st.get('replicas', 0)})")
    h = by_name(ctrs, "hello") or {}
    if h.get("image") != IMG: bad.append(f"hello image {h.get('image')}, cần {IMG}")
    for c in inits + ctrs:
        r = c.get("resources") or {}
        cap = (100, 192) if c.get("name") == "hello" else (50, 64)
        req, lim = r.get("requests") or {}, r.get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > cap[0] or mb > cap[1] * 2**20:
            bad.append(f"{c.get('name')}: cần requests và limits ≤ {cap[0]}m/{cap[1]}Mi")
    if pod is None: bad.append(pod_err)
    else:
        n = pod["metadata"]["name"]
        rc, out, err = k("-n", "ckad", "get", "pod", n, "--no-headers")
        ready = (out.split() + ["", ""])[1]
        if ready != "2/2": bad.append(f"READY {ready or first(err)}, cần 2/2")
        if not cstat("containerStatuses", "hello").get("ready"): bad.append("hello chưa ready")
        s = cstat("initContainerStatuses", "log-shipper")
        if not s: bad.append("Pod không có sidecar native log-shipper (initContainerStatuses)")
        elif not s.get("ready"): bad.append("log-shipper chưa ready")
say("READY", bad)
PY
