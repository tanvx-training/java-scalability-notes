# d07 — dữ kiện của verify d07 trong namespace ckad, đọc từ cluster (api-versions, Deployment/ReplicaSet/Pod, Service,
# EndpointSlice, Ingress, CronJob, PDB, HPA, CRD, Notice), từ phản hồi thật qua ingress-nginx (curl từ cka-cp tới NodePort
# 30080 của cka-w1), từ binary kubectl-convert trên cka-cp và từ tệp người học làm ra (~/ckad/d07/fixed/, answers.env):
#   CONVERT     `kubectl-convert` có trong PATH của user ubuntu, chạy được (`kubectl convert --help`) và sha256 trùng tệp
#               .sha256 chính thức của một bản v1.37.x linux/arm64 (bảng đo dưới đây; trùng bản amd64 thì nói rõ)
#   FIXED       ~/ckad/d07/fixed/ đọc được (YAML/JSON), mỗi document có apiVersion mà cluster phục vụ (`kubectl api-versions`),
#               có đủ sáu object của đề trong ckad, Deployment không ghi spec.replicas (HPA quản lý), chính các document đó mang
#               trường đề cho (cùng phép kiểm với OBJECTS: `kubectl diff` chỉ so trường có trong tệp, nên tệp thiếu
#               ingressClassName mà cluster được `patch` cho đúng vẫn ra diff 0), và `kubectl diff -f fixed/` trả 0 (1: cluster
#               khác tệp; >1: lỗi thật, in lý do)
#   OBJECTS     trường đề cho của sáu object đọc từ cluster: Deployment legacy-web (selector app=legacy-web khớp nhãn template,
#               agnhost serve-hostname 8080, requests/limits, revisionHistoryLimit 10, progressDeadlineSeconds 600, ≥ 1 Pod Ready
#               của ReplicaSet hiện tại), Service (80 → 8080, endpoint là Pod đó), Ingress (ingressClassName nginx, không còn
#               annotation kubernetes.io/ingress.class, host legacy.ckad.local, path / pathType Prefix, backend legacy-web cổng 80
#               hay tên http), CronJob legacy-report (lịch, suspend, image, lệnh), PDB (minAvailable 1, selector, khớp ≥ 1 Pod),
#               HPA (scaleTargetRef apps/v1 Deployment legacy-web, 1–2 replica, CPU Utilization 80)
#   INGRESS     curl -H 'Host: legacy.ckad.local' http://<InternalIP của cka-w1>:30080/ trả đúng tên một Pod legacy-web Ready
#   NOTICE      Notice welcome trong ckad với spec của đề, managedFields có một mục ghi bằng ckad.devprep.io/v1alpha1 (đã apply
#               notice-old.yaml), annotation last-applied-configuration ghi apiVersion ckad.devprep.io/v1;
#               CRD còn đúng đề (v1alpha1 served + deprecated, v1 storage); DEPRECATION_WARNING trong answers.env bằng
#               deprecationWarning của v1alpha1 trong CRD (đọc lúc verify; có hay không tiền tố "Warning: ")
#   NOT_SERVED  NOT_SERVED trong answers.env (phân cách bằng dấu phẩy hay khoảng trắng, không kể thứ tự) bằng tập apiVersion của
#               các tệp trong ~/ckad/d07/legacy/ mà `kubectl api-versions` không có; legacy/ phải còn đúng sáu tệp setup.sh đã
#               chép (so sha256 với /root/.lab/ckad-d07/legacy.sha256, đọc bằng `sudo -n cat`)
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3 có PyYAML, curl, sudo, sha256 bằng hashlib). Chỉ đọc
# (`kubectl diff` là server dry-run); mỗi lệnh có timeout. Pod đang kết thúc không được tính.
python3 - "$HOME" <<'PY'
import glob, hashlib, os, shutil, sys, time
#@prelude
home = sys.argv[1]
NS = "ckad"
D = f"{home}/ckad/d07"
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
CRD = "notices.ckad.devprep.io"
# sha256 chính thức của kubectl-convert (dl.k8s.io/release/<v>/bin/linux/<arch>/kubectl-convert.sha256), đo 2026-11-30.
SHA_ARM64 = {
    "36bada2f09dd6dc62305e3922d213114c750a5efd093d8766d55f18964d274ea": "v1.37.0",
    "9ca8dc5a9585be53cf81eb8204bfe5f978bf717bc3e21401c4880ea70c8362c0": "v1.37.1",
    "ace7710e25749a275e742dbdfb0bc510f0c2cdf2d5a207556063c4ecfee561b2": "v1.37.2",
    "ad95295e2d5872019641ba2bc07328eee4e7c79114c08723017d4591182a6e30": "v1.37.3",
}
SHA_AMD64 = {
    "f0cec57d05bb45567527673bce2992b70ee03b2ed12a789bd2b6545896c15a3e", "dfef6d604d96e4f7a84a18a5b40fdcf3d2a48a08c7c863688799d08c639ea87e",
    "f4aa33d6dac624ce79979c9ab085bb9c07173455ba0c2b1e15d9330b141f36a9", "77c655c24db28c5f3338d5c5719f66bfb7948bf4868701065b6040b7cb0b9769",
}
SIX = (("Deployment", "legacy-web"), ("Service", "legacy-web"), ("Ingress", "legacy-web"),
       ("CronJob", "legacy-report"), ("PodDisruptionBudget", "legacy-web"), ("HorizontalPodAutoscaler", "legacy-web"))
ans = load_answers(f"{home}/drills/d07/answers.env")

def dig(d, *ks):
    for x in ks: d = (d or {}).get(x) if isinstance(d, dict) else None
    return d
def ready(p):
    return (p.get("status") or {}).get("phase") == "Running" and any(
        c.get("type") == "Ready" and c.get("status") == "True" for c in (p.get("status") or {}).get("conditions") or [])
def ctrl(o): return next((r for r in o["metadata"].get("ownerReferences") or [] if r.get("controller")), None)
def main_ctr(spec): return ((spec or {}).get("containers") or [{}])[0]
def res_ok(res):
    req, lim = (res or {}).get("requests") or {}, (res or {}).get("limits") or {}
    return (cpu_m(req.get("cpu")), mem_b(req.get("memory")), cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))) == \
        (10, 16 * 2**20, 50, 32 * 2**20)
def answer(key):
    if ans is None: return None, "chưa có ~/drills/d07/answers.env"
    if key not in ans: return None, f"answers.env chưa có {key}"
    return ans[key], None
def docs_of(path):
    # (document là dict, lỗi): lỗi parse là lý do thật để in ra dòng đỏ, không nuốt đi.
    try: return [x for x in load_yaml(path) if isinstance(x, dict)], None
    except Exception as ex: return [], f"{os.path.basename(path)}: YAML sai: " + first(str(ex))[:60]

rc, out, err = k("api-versions")
served = set(out.split()) if rc == 0 else None
def cur_ready(d, pods, rss):
    # Pod Ready của ReplicaSet hiện tại (cùng revision với Deployment), bỏ Pod đang kết thúc hay đã xong.
    if d is None: return []
    rev = (d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision")
    cur = {r["metadata"]["uid"] for r in rss if (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]
           and (r["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision") == rev}
    return [p for p in pods if (ctrl(p) or {}).get("uid") in cur and not p["metadata"].get("deletionTimestamp") and ready(p)]
def read_ready():
    pods = (kj("-n", NS, "get", "pod", "-l", "app=legacy-web") or {}).get("items") or []
    rss = (kj("-n", NS, "get", "rs", "-l", "app=legacy-web") or {}).get("items") or []
    d = kj("-n", NS, "get", "deploy", "legacy-web")
    return d, cur_ready(d, pods, rss)
dep, rdy = read_ready()
rdy_names = {p["metadata"]["name"] for p in rdy}
def cl(c): return " ".join(str(x) for x in (c.get("command") or []) + (c.get("args") or []))

# Trường đề cho của sáu object, kiểm trên object của cluster (live=True) và trên document trong fixed/ (live=False): `kubectl
# diff` của client-side apply chỉ so những trường có trong tệp, nên tệp thiếu một trường (vd. ingressClassName) mà cluster
# được `patch` cho đúng vẫn ra diff 0. Với tệp, revisionHistoryLimit/progressDeadlineSeconds được phép vắng (nhận default).
def chk_dep(o, who, live):
    b, s = [], o.get("spec") or {}
    sel = dig(s, "selector", "matchLabels") or {}
    lab = dig(s, "template", "metadata", "labels") or {}
    if sel != {"app": "legacy-web"} or (dig(s, "selector", "matchExpressions") or []): b.append(f"{who}Deployment: selector {sel}, cần đúng app=legacy-web")
    elif any(lab.get(a) != v for a, v in sel.items()): b.append(f"{who}Deployment: selector không khớp nhãn của template")
    c = main_ctr(dig(s, "template", "spec"))
    if c.get("image") != AGN or cl(c) != "serve-hostname --port 8080": b.append(f"{who}Deployment: cần agnhost:2.67.0 serve-hostname --port 8080")
    if not res_ok(c.get("resources")): b.append(f"{who}Deployment: cần requests 10m/16Mi, limits 50m/32Mi")
    rhl, pds = s.get("revisionHistoryLimit"), s.get("progressDeadlineSeconds")
    if not ((rhl, pds) == (10, 600) if live else (rhl in (None, 10) and pds in (None, 600))):
        b.append(f"{who}Deployment: revisionHistoryLimit {rhl}, progressDeadlineSeconds {pds}; cần 10, 600 (default của apps/v1)")
    return b
def chk_svc(o, who):
    b, s = [], o.get("spec") or {}
    sp = next((x for x in s.get("ports") or [] if x.get("port") == 80), None)
    if s.get("selector") != {"app": "legacy-web"}: b.append(f"{who}Service: selector cần đúng app=legacy-web")
    if sp is None or str(sp.get("targetPort")) != "8080": b.append(f"{who}Service: cần cổng 80 → targetPort 8080")
    return b, (sp or {}).get("name")
def chk_ing(o, who, port_name):
    b, s = [], o.get("spec") or {}
    if s.get("ingressClassName") != "nginx": b.append(f"{who}Ingress: ingressClassName {s.get('ingressClassName')}, cần nginx")
    if "kubernetes.io/ingress.class" in (dig(o, "metadata", "annotations") or {}): b.append(f"{who}Ingress: còn annotation kubernetes.io/ingress.class (dùng spec.ingressClassName)")
    rules = s.get("rules") or []
    paths = (dig(rules[0], "http", "paths") or []) if len(rules) == 1 else []
    if len(rules) != 1 or rules[0].get("host") != "legacy.ckad.local" or len(paths) != 1:
        b.append(f"{who}Ingress: cần một rule host legacy.ckad.local với một path")
    else:
        p = paths[0]
        if p.get("path") != "/" or p.get("pathType") != "Prefix": b.append(f"{who}Ingress: path {p.get('path')} pathType {p.get('pathType')}, cần / Prefix")
        be = dig(p, "backend", "service") or {}
        port = be.get("port") or {}
        if be.get("name") != "legacy-web": b.append(f"{who}Ingress: backend phải là Service legacy-web")
        elif not (port.get("number") == 80 or (port.get("name") and port.get("name") == port_name)):
            b.append(f"{who}Ingress: backend port {port.get('number') or port.get('name')}, cần cổng của Service (80 hay http)")
    return b
def chk_cj(o, who):
    b = []
    t = dig(o, "spec", "jobTemplate", "spec", "template", "spec") or {}
    c = main_ctr(t)
    if dig(o, "spec", "schedule") != "30 2 * * *" or dig(o, "spec", "suspend") is not True:
        b.append(f"{who}CronJob: cần schedule \"30 2 * * *\" và suspend: true")
    if c.get("image") != "busybox:1.37" or cl(c) != "sh -c echo legacy-report $(date)" or t.get("restartPolicy") != "OnFailure" or not res_ok(c.get("resources")):
        b.append(f"{who}CronJob: container report chưa đúng đề (busybox:1.37, lệnh, OnFailure, requests/limits)")
    return b
def chk_pdb(o, who):
    b = []
    if dig(o, "spec", "minAvailable") != 1 or dig(o, "spec", "maxUnavailable") is not None: b.append(f"{who}PDB: cần minAvailable: 1")
    if dig(o, "spec", "selector", "matchLabels") != {"app": "legacy-web"}: b.append(f"{who}PDB: selector cần đúng app=legacy-web")
    return b
def chk_hpa(o, who):
    b = []
    ref = dig(o, "spec", "scaleTargetRef") or {}
    if (ref.get("apiVersion"), ref.get("kind"), ref.get("name")) != ("apps/v1", "Deployment", "legacy-web"):
        b.append(f"{who}HPA: scaleTargetRef {ref.get('apiVersion')} {ref.get('kind')}/{ref.get('name')}, cần apps/v1 Deployment/legacy-web")
    if (dig(o, "spec", "minReplicas"), dig(o, "spec", "maxReplicas")) != (1, 2): b.append(f"{who}HPA: cần minReplicas 1, maxReplicas 2")
    m = dig(o, "spec", "metrics") or []
    if len(m) != 1 or m[0].get("type") != "Resource" or dig(m[0], "resource", "name") != "cpu" \
            or dig(m[0], "resource", "target") != {"type": "Utilization", "averageUtilization": 80}:
        b.append(f"{who}HPA: cần đúng một metric Resource cpu Utilization 80")
    return b
svc = kj("-n", NS, "get", "svc", "legacy-web")
live_port_name = chk_svc(svc, "")[1] if svc else None

# 1. CONVERT
bad = []
path = shutil.which("kubectl-convert")
if path is None: bad.append("chưa có kubectl-convert trong PATH của ubuntu trên cka-cp (kubectl convert báo unknown command)")
else:
    try:
        h = hashlib.sha256()
        with open(path, "rb") as f:
            for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
        sha = h.hexdigest()
    except Exception as ex: sha = None; bad.append(f"không đọc được {path}: " + first(str(ex))[:50])
    if sha in SHA_AMD64: bad.append(f"{path} là bản linux/amd64; cka-cp là arm64 (aarch64): tải bin/linux/arm64")
    elif sha and sha not in SHA_ARM64:
        cv = dig(js(*k("version", "--client", "-o", "json")[:2]), "clientVersion", "gitVersion")
        bad.append(f"không thuộc v1.37.0–v1.37.3 linux/arm64 đã đo; kubectl client {cv}; sha256 {sha[:8]}…; {path}: cài đúng bản client")
    elif sha:
        # Không qua k(): cờ đặt trước tên plugin (`kubectl --request-timeout=15s convert`) bị kubectl từ chối (đo).
        rc, out, err = run("kubectl", "convert", "--help", timeout=30)
        if rc != 0: bad.append("kubectl convert --help lỗi: " + first(err or out)[:60])
say("CONVERT", bad)

# 2. FIXED
bad = []
fdir = f"{D}/fixed"
files = sorted(f for f in glob.glob(f"{fdir}/*") if os.path.isfile(f) and f.endswith((".yaml", ".yml", ".json")))
if not files: bad.append("chưa có tệp .yaml/.yml/.json nào trong ~/ckad/d07/fixed/")
else:
    got = {}
    for f in files:
        ds, e = docs_of(f)
        if e: bad.append(e); continue
        for x in ds:
            av, kd, nm = x.get("apiVersion"), x.get("kind"), dig(x, "metadata", "name")
            if served is not None and av not in served:
                bad.append(f"fixed/{os.path.basename(f)}: {kd} {nm} dùng {av}, cluster không phục vụ")
            if dig(x, "metadata", "namespace") not in (NS, None): continue
            got[(kd, nm)] = (x, f"fixed/{os.path.basename(f)}: ")
    miss = [f"{kd} {nm}" for kd, nm in SIX if (kd, nm) not in got]
    if miss and not bad: bad.append("fixed/ thiếu " + ", ".join(miss))
    if not miss:
        fd, w = got[("Deployment", "legacy-web")]
        if "replicas" in (fd.get("spec") or {}): bad.append(f"{w}Deployment legacy-web còn spec.replicas (HPA quản lý số replica: bỏ dòng đó)")
        bad += chk_dep(fd, w, False)
        sb, fport = chk_svc(*got[("Service", "legacy-web")])
        bad += sb
        bad += chk_ing(*got[("Ingress", "legacy-web")], fport)
        bad += chk_cj(*got[("CronJob", "legacy-report")])
        bad += chk_pdb(*got[("PodDisruptionBudget", "legacy-web")])
        bad += chk_hpa(*got[("HorizontalPodAutoscaler", "legacy-web")])
    if served is None: bad.append("không đọc được kubectl api-versions")
    if not bad:
        rc, out, err = k("diff", "-f", fdir, timeout=90)
        if rc == 1: bad.append("kubectl diff -f fixed/ thấy khác: cluster chưa khớp tệp (sửa xong chưa apply, hay object tạo bằng cách khác)")
        elif rc != 0: bad.append(f"kubectl diff -f fixed/ lỗi (mã {rc}): " + first(err or out)[:80])
say("FIXED", bad)

# 3. OBJECTS
bad = []
if dep is None: bad.append("chưa có Deployment legacy-web trong ckad")
else:
    bad += chk_dep(dep, "", True)
    if not rdy: bad.append("Deployment legacy-web chưa có Pod Ready")
if svc is None: bad.append("chưa có Service legacy-web")
else:
    bad += chk_svc(svc, "")[0]
    ips = set()
    for es in (kj("-n", NS, "get", "endpointslice", "-l", "kubernetes.io/service-name=legacy-web") or {}).get("items") or []:
        for e in es.get("endpoints") or []:
            if (e.get("conditions") or {}).get("ready"): ips.update(e.get("addresses") or [])
    if rdy and ips != {(p.get("status") or {}).get("podIP") for p in rdy}: bad.append("Service: endpoint chưa đúng các Pod legacy-web Ready")
ing = kj("-n", NS, "get", "ingress", "legacy-web")
if ing is None: bad.append("chưa có Ingress legacy-web")
else: bad += chk_ing(ing, "", live_port_name)
cj = kj("-n", NS, "get", "cronjob", "legacy-report")
if cj is None: bad.append("chưa có CronJob legacy-report")
else: bad += chk_cj(cj, "")
pdb = kj("-n", NS, "get", "pdb", "legacy-web")
if pdb is None: bad.append("chưa có PodDisruptionBudget legacy-web")
else:
    pb = chk_pdb(pdb, "")
    bad += pb
    if not pb and rdy and (dig(pdb, "status", "expectedPods") or 0) < 1: bad.append("PDB chưa khớp Pod nào (status.expectedPods 0)")
hpa = kj("-n", NS, "get", "hpa", "legacy-web")
if hpa is None: bad.append("chưa có HPA legacy-web")
else: bad += chk_hpa(hpa, "")
say("OBJECTS", bad)

# 4. INGRESS
bad = []
node = kj("get", "node", "cka-w1")
w1 = next((a.get("address") for a in dig(node, "status", "addresses") or [] if a.get("type") == "InternalIP"), None)
if w1 is None: bad.append("không đọc được InternalIP của cka-w1")
else:
    body, code, end = "", "", time.monotonic() + 60
    while time.monotonic() < end:
        rc, out, _ = run("curl", "-s", "--max-time", "3", "-H", "Host: legacy.ckad.local", "-w", "\n%{http_code}", f"http://{w1}:30080/", timeout=6)
        body, _, code = out.rpartition("\n")
        if code == "200" and body.startswith("legacy-web-"): break
        time.sleep(2)
    body = body.strip()
    if code == "200" and body.startswith("legacy-web-") and body not in rdy_names:
        # HPA có thể vừa thêm Pod trong lúc verify: đọc lại Pod Ready trước khi kết luận.
        rdy_names = {p["metadata"]["name"] for p in read_ready()[1]}
    if code != "200": bad.append(f"curl -H 'Host: legacy.ckad.local' {w1}:30080/ trả HTTP {code or 'không kết nối được'}")
    elif not body.startswith("legacy-web-"): bad.append(f"Ingress trả {first(body)[:40]!r}, không phải tên Pod legacy-web")
    elif body not in rdy_names: bad.append(f"Ingress trả {body}, không phải Pod legacy-web Ready hiện tại")
say("INGRESS", bad)

# 5. NOTICE
bad = []
dw, dw_err = answer("DEPRECATION_WARNING")
crd = kj("get", "crd", CRD)
vers = {v.get("name"): v for v in dig(crd, "spec", "versions") or []}
old, new = vers.get("v1alpha1") or {}, vers.get("v1") or {}
crd_ok = bool(old.get("served") and old.get("deprecated") and old.get("deprecationWarning") and new.get("served") and new.get("storage"))
if crd is None: bad.append(f"chưa có CRD {CRD} (chạy lại ./labs/lab begin ckad d07)")
elif not crd_ok: bad.append(f"CRD {CRD} không còn như đề (v1alpha1 served deprecated, v1 storage): chạy lại begin")
else:
    n = kj("-n", NS, "get", "notice", "welcome", "--show-managed-fields")
    if n is None: bad.append("chưa có Notice welcome trong ckad")
    else:
        if dig(n, "spec") != {"audience": "developers", "message": "Chào mừng tới d07"}: bad.append("Notice welcome: spec khác notice-old.yaml")
        # managedFields giữ một mục cho mỗi apiVersion mà một manager đã dùng để ghi (đo: apply v1alpha1 rồi v1 cùng spec
        # còn cả hai mục): dấu vết bền rằng notice-old.yaml đã được apply.
        if not any(m.get("apiVersion") == "ckad.devprep.io/v1alpha1" for m in n["metadata"].get("managedFields") or []):
            bad.append("Notice welcome chưa từng được ghi bằng ckad.devprep.io/v1alpha1 (managedFields): apply notice-old.yaml trước, rồi bản v1")
        la = (n["metadata"].get("annotations") or {}).get("kubectl.kubernetes.io/last-applied-configuration")
        try: lav = json.loads(la).get("apiVersion") if la else None
        except ValueError: lav = "không đọc được"
        if lav is None: bad.append("Notice welcome không có last-applied-configuration (tạo bằng kubectl apply)")
        elif lav != "ckad.devprep.io/v1": bad.append(f"Notice welcome áp lần cuối bằng {lav}, cần ckad.devprep.io/v1")
if dw_err: bad.append(dw_err)
elif crd_ok and dw.removeprefix("Warning:").strip() != old["deprecationWarning"].strip():
    bad.append("DEPRECATION_WARNING không khớp cảnh báo server in khi dùng v1alpha1")
say("NOTICE", bad)

# 6. NOT_SERVED
bad = []
ns_, ns_err = answer("NOT_SERVED")
lfiles = sorted(glob.glob(f"{D}/legacy/*"))
want = set()
# setup.sh ghi sha256 của sáu tệp đề vào /root/.lab/ckad-d07/legacy.sha256 (root, 0600): legacy/ phải còn đúng sáu tệp đó.
rc, out, err = run("sudo", "-n", "cat", "/root/.lab/ckad-d07/legacy.sha256", timeout=15)
rec = {l.split()[1]: l.split()[0] for l in out.splitlines() if len(l.split()) == 2} if rc == 0 else {}
if not lfiles: bad.append("chưa có ~/ckad/d07/legacy/ (chạy lại ./labs/lab begin ckad d07)")
elif not rec: bad.append("không đọc được bản ghi sha256 của legacy/ do setup.sh ghi (chạy lại ./labs/lab begin ckad d07)")
else:
    def sha_of(f):
        try: return hashlib.sha256(open(f, "rb").read()).hexdigest()
        except Exception: return None
    cur = {os.path.basename(f): sha_of(f) for f in lfiles}
    if cur != rec:
        diff = sorted(set(cur) ^ set(rec)) or sorted(x for x in cur if cur[x] != rec.get(x))
        bad.append("legacy/ không còn nguyên như setup ghi (" + ", ".join(diff)[:60] + "): chạy lại ./labs/lab begin ckad d07")
    else:
        for f in lfiles:
            ds, e = docs_of(f)
            if e: bad.append("legacy/" + e)
            want |= {x.get("apiVersion") for x in ds if served is not None and x.get("apiVersion") not in served}
if served is None: bad.append("không đọc được kubectl api-versions")
if ns_err: bad.append(ns_err)
elif not bad:
    gotv = {x for x in re.split(r"[,\s]+", ns_) if x}
    if gotv != want: bad.append(f"NOT_SERVED={ns_[:60]} sai ({len(gotv & want)}/{len(want)} đúng, {len(gotv - want)} thừa)")
say("NOT_SERVED", bad)
PY
