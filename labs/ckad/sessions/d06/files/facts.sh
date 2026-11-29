# d06 — dữ kiện của verify d06 trong namespace ckad, đọc từ cluster (lịch sử và values của release Helm, Deployment,
# ReplicaSet, Pod, ConfigMap, Service, EndpointSlice), từ phản hồi thật của podinfo (curl tới ClusterIP từ cka-cp) và từ hai
# tệp người học làm ra (rendered.yaml, overlay Kustomize):
#   HELM_HIST  release ckad-web có đúng 4 revision: 1 install chart podinfo-6.16.0 (image 6.16.0, ui.message của đề), 2 upgrade
#              chart podinfo-6.17.0 (ui.color của đề), 3 failed với image.tag 6.99.0, 4 deployed là rollback về 2;
#              FAILED_REVISION trong ~/drills/d06/answers.env bằng số revision failed trong history
#   HELM_NOW   bản đang chạy: chart podinfo-6.17.0, values ui.message, ui.color, replicaCount 1, image.tag 6.17.0, requests
#              và limits ≤ 50m/64Mi; Deployment ckad-web-podinfo của release mang đúng image, env và resources, 1/1 Pod Ready;
#              GET / của Service ckad-web-podinfo trả version 6.17.0 cùng message, color của đề
#   TEMPLATE   ~/ckad/d06/rendered.yaml là output của helm template cho release ckad-web: Deployment ckad-web-podinfo nhãn
#              helm.sh/chart podinfo-6.17.0, image 6.17.0, ui.message và resources từ values.yaml
#   KZ_FILE    overlay ~/ckad/d06/kz/overlays/dev dựng được (kubectl kustomize), lấy ../../base làm resources, base còn nguyên
#              (tag giữ chỗ, 1 replica), sinh Deployment/Service dev-kz-web và ConfigMap dev-kz-config-<hash> trong ckad, và
#              `kubectl diff -k` không thấy khác với cluster
#   KZ_STATE   Deployment dev-kz-web 2/2 Pod Ready với agnhost:2.67.0, limits ≤ 50m/64Mi, envFrom trỏ ConfigMap có hash do
#              kustomize tính từ chính dữ liệu của nó (không phải tên tự đặt), GREETING=xin-chao (đọc cả trong container);
#              Service dev-kz-web có đúng hai Pod đó làm endpoint; HASHED_CM trong answers.env là tên ConfigMap đó
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (helm, kubectl, python3, curl). Chỉ đọc (một thư mục tạm trong /tmp
# để kustomize tính hash, xoá ngay; vài `kubectl exec printenv`); mỗi lệnh có timeout. Pod đang kết thúc không được tính.
python3 - "$HOME" <<'PY'
import json, os, re, shutil, subprocess, sys, tempfile, time
#@prelude
home = sys.argv[1]
REL, NS = "ckad-web", "ckad"
DEP = "ckad-web-podinfo"                      # tên Deployment và Service mà chart podinfo đặt cho release ckad-web
MESSAGE, COLOR = "Xin chào từ d06", "#2e8b57"
PODINFO = "ghcr.io/stefanprodan/podinfo"
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
BASE_IMG = "registry.k8s.io/e2e-test-images/agnhost:set-by-overlay"
D = f"{home}/ckad/d06"
OVL, BASE = f"{D}/kz/overlays/dev", f"{D}/kz/base"
ans = load_answers(f"{home}/drills/d06/answers.env")

def hj(*a, timeout=30):
    rc, out, _ = run("helm", *a, "-n", NS, "-o", "json", timeout=timeout)
    return js(rc, out)
def dig(d, *ks):
    for x in ks: d = (d or {}).get(x) if isinstance(d, dict) else None
    return d
def ready(p):
    return (p.get("status") or {}).get("phase") == "Running" and any(
        c.get("type") == "Ready" and c.get("status") == "True" for c in (p.get("status") or {}).get("conditions") or [])
def ctrl(o): return next((r for r in o["metadata"].get("ownerReferences") or [] if r.get("controller")), None)
def main_ctr(spec): return ((spec or {}).get("containers") or [{}])[0]
def env_of(c): return {e.get("name"): e.get("value") for e in c.get("env") or []}
def small(res, bad, who):
    req, lim = (res or {}).get("requests") or {}, (res or {}).get("limits") or {}
    cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
    if not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > 50 or mb > 64 * 2**20:
        bad.append(f"{who}: cần requests và limits ≤ 50m/64Mi")
def answer(key):
    if ans is None: return None, "chưa có ~/drills/d06/answers.env"
    if key not in ans: return None, f"answers.env chưa có {key}"
    return ans[key], None

pods = [p for p in (kj("-n", NS, "get", "pod") or {}).get("items") or [] if not p["metadata"].get("deletionTimestamp")]
rss = (kj("-n", NS, "get", "rs") or {}).get("items") or []
def cur_pods(d):
    # Pod của ReplicaSet hiện tại (cùng revision với Deployment), bỏ Pod đã xong/lỗi.
    rev = (d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision")
    cur = {r["metadata"]["uid"] for r in rss if (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]
           and (r["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision") == rev}
    return [p for p in pods if (ctrl(p) or {}).get("uid") in cur and (p.get("status") or {}).get("phase") not in ("Succeeded", "Failed")]
def all_pods(d):
    mine = {r["metadata"]["uid"] for r in rss if (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]}
    return [p for p in pods if (ctrl(p) or {}).get("uid") in mine]
def yaml_docs(text):
    import yaml
    try: return [x for x in yaml.safe_load_all(text) if isinstance(x, dict)]
    except Exception: return []
def ready_ips(svc):
    ips = set()
    for s in (kj("-n", NS, "get", "endpointslice", "-l", f"kubernetes.io/service-name={svc}") or {}).get("items") or []:
        for e in s.get("endpoints") or []:
            if (e.get("conditions") or {}).get("ready"): ips.update(e.get("addresses") or [])
    return ips

# 1. HELM_HIST
bad = []
hist = hj("history", REL, "--max", "100")
if hist is None: bad.append(f"chưa có release {REL} trong namespace {NS}")
else:
    hist = sorted(hist, key=lambda h: h.get("revision", 0))
    revs = [h.get("revision") for h in hist]
    st = {h.get("revision"): h for h in hist}
    if revs != [1, 2, 3, 4]:
        bad.append(f"có revision {','.join(map(str, revs))}, cần đúng 4; gỡ: helm uninstall {REL} -n {NS}")
    else:
        v1 = hj("get", "values", REL, "--revision", "1", "-a") or {}
        if st[1].get("chart") != "podinfo-6.16.0": bad.append(f"revision 1 chart {st[1].get('chart')}, cần podinfo-6.16.0")
        if dig(v1, "image", "tag") != "6.16.0": bad.append(f"revision 1 image.tag {dig(v1, 'image', 'tag')}, cần 6.16.0")
        if dig(v1, "ui", "message") != MESSAGE: bad.append("revision 1 chưa có ui.message của đề (cài bằng -f values.yaml)")
        if st[1].get("status") != "superseded": bad.append(f"revision 1 {st[1].get('status')}, cần superseded")
        v2 = hj("get", "values", REL, "--revision", "2", "-a") or {}
        if st[2].get("chart") != "podinfo-6.17.0": bad.append(f"revision 2 chart {st[2].get('chart')}, cần podinfo-6.17.0")
        if st[2].get("status") != "superseded": bad.append(f"revision 2 {st[2].get('status')}, cần superseded")
        if dig(v2, "ui", "color") != COLOR: bad.append(f"revision 2 ui.color {dig(v2, 'ui', 'color')}, cần {COLOR}")
        if dig(v2, "ui", "message") != MESSAGE: bad.append("revision 2 mất ui.message của revision 1")
        v3 = hj("get", "values", REL, "--revision", "3", "-a") or {}
        if st[3].get("status") != "failed": bad.append(f"revision 3 {st[3].get('status')}, cần failed (upgrade --wait --timeout hết giờ)")
        if dig(v3, "image", "tag") != "6.99.0": bad.append(f"revision 3 image.tag {dig(v3, 'image', 'tag')}, cần 6.99.0")
        if st[4].get("status") != "deployed": bad.append(f"revision 4 {st[4].get('status')}, cần deployed")
        if st[4].get("rollback_revision") != 2 and st[4].get("description") != "Rollback to 2":
            bad.append(f"revision 4 không phải rollback về 2 ({first(str(st[4].get('description')))[:40]})")
    failed = [str(h.get("revision")) for h in hist if h.get("status") == "failed"]
    v, err = answer("FAILED_REVISION")
    if err: bad.append(err)
    elif len(failed) != 1 or v != failed[0]: bad.append(f"FAILED_REVISION={v} sai (revision failed trong helm history)")
say("HELM_HIST", bad)

# 2. HELM_NOW
bad = []
cur = hist[-1] if hist else None
if cur is None: bad.append(f"chưa có release {REL}")
else:
    if cur.get("status") != "deployed": bad.append(f"revision hiện tại {cur.get('revision')} {cur.get('status')}, cần deployed")
    if cur.get("chart") != "podinfo-6.17.0": bad.append(f"chart hiện tại {cur.get('chart')}, cần podinfo-6.17.0")
    va = hj("get", "values", REL, "-a") or {}
    if dig(va, "ui", "message") != MESSAGE: bad.append(f"ui.message {dig(va, 'ui', 'message')!r}, cần {MESSAGE!r}")
    if dig(va, "ui", "color") != COLOR: bad.append(f"ui.color {dig(va, 'ui', 'color')}, cần {COLOR}")
    if va.get("replicaCount") != 1: bad.append(f"replicaCount {va.get('replicaCount')}, cần 1")
    if dig(va, "image", "tag") != "6.17.0":
        bad.append(f"image.tag {dig(va, 'image', 'tag')}, cần 6.17.0"
                   + (" (--reuse-values giữ default của chart cũ)" if dig(va, "image", "tag") == "6.16.0" else ""))
d = kj("-n", NS, "get", "deploy", DEP)
if d is None: bad.append(f"chưa có Deployment {DEP}")
else:
    ann = d["metadata"].get("annotations") or {}
    if ann.get("meta.helm.sh/release-name") != REL: bad.append(f"Deployment {DEP} không thuộc release {REL}")
    c = main_ctr(d["spec"]["template"].get("spec"))
    if c.get("image") != f"{PODINFO}:6.17.0": bad.append(f"Deployment chạy {str(c.get('image')).split('/')[-1]}, cần podinfo:6.17.0")
    e = env_of(c)
    if e.get("PODINFO_UI_MESSAGE") != MESSAGE or e.get("PODINFO_UI_COLOR") != COLOR: bad.append("env PODINFO_UI_MESSAGE/COLOR của Pod chưa đúng đề")
    small(c.get("resources"), bad, DEP)
    if d["spec"].get("replicas") != 1: bad.append(f"{DEP} replicas {d['spec'].get('replicas')}, cần 1")
    mine = cur_pods(d)
    if len(mine) != 1 or not all(ready(p) for p in mine): bad.append(f"{DEP}: {sum(map(ready, mine))}/{len(mine)} Pod Ready, cần 1/1")
    stale = [p for p in all_pods(d) if p not in mine]
    if stale: bad.append(f"còn {len(stale)} Pod của ReplicaSet cũ (tag 6.99.0?)")
s = kj("-n", NS, "get", "svc", DEP)
if s is None: bad.append(f"chưa có Service {DEP}")
elif not bad:
    ip, port = s["spec"].get("clusterIP"), next((p.get("port") for p in s["spec"].get("ports") or [] if p.get("name") == "http"), 9898)
    got, end = None, time.monotonic() + 60
    while time.monotonic() < end:
        rc, out, _ = run("curl", "-s", "--max-time", "3", f"http://{ip}:{port}/", timeout=6)
        got = js(rc, out)
        if got: break
        time.sleep(2)
    if not got: bad.append(f"GET / của Service {DEP} không trả JSON")
    elif (got.get("version"), got.get("message"), got.get("color")) != ("6.17.0", MESSAGE, COLOR):
        bad.append(f"GET / trả version {got.get('version')}, color {got.get('color')}, message {got.get('message')!r}")
say("HELM_NOW", bad)

# 3. TEMPLATE
bad = []
path = f"{D}/rendered.yaml"
if not os.path.isfile(path): bad.append("chưa có ~/ckad/d06/rendered.yaml")
else:
    try: docs = [x for x in load_yaml(path) if isinstance(x, dict)]
    except Exception as ex: docs = []; bad.append("rendered.yaml không đọc được: " + first(str(ex))[:60])
    td = next((x for x in docs if x.get("kind") == "Deployment" and dig(x, "metadata", "name") == DEP), None)
    if td is None:
        if not bad: bad.append(f"rendered.yaml không có Deployment {DEP} (helm template {REL} podinfo/podinfo …)")
    else:
        lab = dig(td, "metadata", "labels") or {}
        if lab.get("helm.sh/chart") != "podinfo-6.17.0": bad.append(f"rendered.yaml: chart {lab.get('helm.sh/chart')}, cần podinfo-6.17.0")
        c = main_ctr(dig(td, "spec", "template", "spec"))
        if c.get("image") != f"{PODINFO}:6.17.0": bad.append(f"rendered.yaml: image {str(c.get('image')).split('/')[-1]}, cần podinfo:6.17.0")
        if env_of(c).get("PODINFO_UI_MESSAGE") != MESSAGE: bad.append("rendered.yaml: thiếu ui.message của values.yaml (-f values.yaml)")
        small(c.get("resources"), bad, "rendered.yaml")
say("TEMPLATE", bad)

# 4. KZ_FILE
bad = []
kfile = next((f"{OVL}/{n}" for n in ("kustomization.yaml", "kustomization.yml", "Kustomization") if os.path.isfile(f"{OVL}/{n}")), None)
ovl = []
if kfile is None: bad.append("chưa có ~/ckad/d06/kz/overlays/dev/kustomization.yaml")
else:
    try: kz = (load_yaml(kfile) or [{}])[0]
    except Exception: kz = {}
    res = [os.path.normpath(os.path.join(OVL, str(r))) for r in (kz.get("resources") or []) + (kz.get("bases") or [])]
    if os.path.normpath(BASE) not in res: bad.append("overlay chưa lấy ../../base làm resources")
    rc, out, err = k("kustomize", OVL, timeout=40)
    if rc != 0: bad.append("kubectl kustomize overlay lỗi: " + first(err)[:80])
    else:
        ovl = yaml_docs(out)
        names = {(x.get("kind"), dig(x, "metadata", "name"), dig(x, "metadata", "namespace")) for x in ovl}
        for want in (("Deployment", "dev-kz-web", NS), ("Service", "dev-kz-web", NS)):
            if want not in names: bad.append(f"overlay không sinh {want[0]} {want[1]} trong {NS}")
        if not any(kd == "ConfigMap" and re.fullmatch(r"dev-kz-config-[a-z0-9]{10}", n or "") and ns == NS for kd, n, ns in names):
            bad.append(f"overlay không sinh ConfigMap dev-kz-config-<hash> trong {NS} (configMapGenerator)")
    rc, out, err = k("kustomize", BASE, timeout=40)
    bd = next((x for x in yaml_docs(out) if x.get("kind") == "Deployment"), None) if rc == 0 else None
    if bd is None or dig(bd, "metadata", "name") != "kz-web" or main_ctr(dig(bd, "spec", "template", "spec")).get("image") != BASE_IMG \
            or dig(bd, "spec", "replicas") != 1 or dig(bd, "metadata", "namespace"):
        bad.append("base đã bị sửa (tag, replicas, namespace đặt ở overlay, không sửa base)")
    if not bad:
        rc, out, err = k("diff", "-k", OVL, timeout=60)
        if rc == 1: bad.append("kubectl diff -k thấy khác: cluster chưa khớp overlay (sửa xong chưa apply -k?)")
        elif rc != 0: bad.append("kubectl diff -k lỗi: " + first(err)[:80])
say("KZ_FILE", bad)

# 5. KZ_STATE
bad = []
d = kj("-n", NS, "get", "deploy", "dev-kz-web")
cmname = None
if d is None: bad.append("chưa có Deployment dev-kz-web trong ckad")
else:
    c = main_ctr(d["spec"]["template"].get("spec"))
    if c.get("image") != AGN: bad.append(f"dev-kz-web image {str(c.get('image')).split('/')[-1]}, cần agnhost:2.67.0")
    small(c.get("resources"), bad, "dev-kz-web")
    if d["spec"].get("replicas") != 2: bad.append(f"dev-kz-web replicas {d['spec'].get('replicas')}, cần 2")
    refs = [dig(x, "configMapRef", "name") for x in c.get("envFrom") or [] if x.get("configMapRef")]
    cmname = refs[0] if len(refs) == 1 else None
    if cmname is None: bad.append("dev-kz-web cần đúng một envFrom configMapRef")
    mine = cur_pods(d)
    rd = [p for p in mine if ready(p)]
    if len(mine) != 2 or len(rd) != 2: bad.append(f"dev-kz-web {len(rd)}/{len(mine)} Pod Ready, cần 2/2")
    if cmname:
        cm = kj("-n", NS, "get", "cm", cmname)
        data = (cm or {}).get("data") or {}
        if cm is None: bad.append(f"chưa có ConfigMap {cmname}")
        elif data.get("GREETING") != "xin-chao": bad.append(f"ConfigMap {cmname}: GREETING={data.get('GREETING')}, cần xin-chao")
        elif not re.fullmatch(r"dev-kz-config-[a-z0-9]{10}", cmname):
            bad.append(f"ConfigMap {cmname} không có hash của configMapGenerator")
        else:
            # Tính lại hash: kustomize băm dữ liệu của ConfigMap (đo: không phụ thuộc namePrefix, namespace hay
            # generatorOptions), nên cùng dữ liệu qua configMapGenerator phải ra đúng tên này.
            tmp = tempfile.mkdtemp(prefix="d06-hash-")
            try:
                with open(f"{tmp}/kustomization.yaml", "w") as f:
                    f.write("namePrefix: dev-\nconfigMapGenerator:\n- name: kz-config\n  literals:\n")
                    for a, b in sorted(data.items()): f.write("  - " + json.dumps(f"{a}={b}", ensure_ascii=False) + "\n")
                rc, out, err = k("kustomize", tmp, timeout=30)
            finally:
                shutil.rmtree(tmp, ignore_errors=True)
            want = next((dig(x, "metadata", "name") for x in yaml_docs(out) if x.get("kind") == "ConfigMap"), None) if rc == 0 else None
            if want != cmname: bad.append(f"ConfigMap {cmname} không do configMapGenerator sinh (hash đúng: {str(want).rsplit('-', 1)[-1]})")
        if rd:
            rc, out, err = k("-n", NS, "exec", rd[0]["metadata"]["name"], "--", "printenv", "GREETING", timeout=30)
            if rc != 0 or out != "xin-chao": bad.append(f"trong container GREETING={out or first(err)[:40]}, cần xin-chao")
    s = kj("-n", NS, "get", "svc", "dev-kz-web")
    if s is None: bad.append("chưa có Service dev-kz-web")
    elif ready_ips("dev-kz-web") != {(p.get("status") or {}).get("podIP") for p in rd} or len(rd) != 2:
        bad.append("Service dev-kz-web chưa có đúng hai Pod của dev-kz-web làm endpoint")
v, err = answer("HASHED_CM")
if err: bad.append(err)
elif not cmname or v != cmname: bad.append(f"HASHED_CM={v} sai (tên ConfigMap mà dev-kz-web đang đọc)")
say("KZ_STATE", bad)
PY
