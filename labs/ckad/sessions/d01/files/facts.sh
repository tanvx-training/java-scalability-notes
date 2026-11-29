# d01 — dữ kiện của verify d01: image localhost/shop/hello:1.0/:1.1 trong podman (kích thước, User, có javac hay không),
# ~/ckad/d01/hello-1.1.tar (oci-archive, đúng image), image :1.1 trong containerd k8s.io của cka-w1, cka-w2 (đọc qua ssh của
# CKA s01, crictl), namespace ckad, Deployment/Service hello (uid tiến trình bằng exec id -u, GET / qua apiserver proxy),
# ~/drills/d01/answers.env. In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (podman, kubectl, ssh, python3). Chỉ đọc
# (podman image mount trong podman unshare để tìm javac, rồi unmount); mỗi lệnh có timeout.
python3 - "$HOME" <<'PY'
import json, os, re, subprocess, sys, tarfile
home = sys.argv[1]
IMG = "localhost/shop/hello"
WORKERS = ("cka-w1", "cka-w2")
REASON = "ErrImageNeverPull"

def run(*args, timeout=30):
    try:
        p = subprocess.run(args, capture_output=True, timeout=timeout)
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

# 1. IMAGES: podman có trên cka-cp; :1.0 và :1.1 tồn tại; :1.1 nhỏ hơn :1.0.
bad = []
img = {}
rc, out, _ = run("podman", "--version")
if rc != 0: bad.append("chưa có podman trên cka-cp")
else:
    for t in ("1.0", "1.1"):
        d = js(*run("podman", "image", "inspect", f"{IMG}:{t}")[:2])
        if not d: bad.append(f"chưa có {IMG}:{t}")
        else: img[t] = d[0]
    if len(img) == 2 and not img["1.1"]["Size"] < img["1.0"]["Size"]:
        bad.append(f":1.1 ({round(img['1.1']['Size'] / 1e6)} MB) không nhỏ hơn :1.0 ({round(img['1.0']['Size'] / 1e6)} MB)")
say("IMAGES", bad)
ID = img.get("1.1", {}).get("Id", "")

# 2. NONROOT: config của :1.1 có User 10001; không có tệp javac trong filesystem của image (chạy trên JRE, không phải JDK).
bad = []
if "1.1" not in img: bad.append(f"chưa có {IMG}:1.1")
else:
    user = (img["1.1"].get("Config") or {}).get("User") or ""
    if user.split(":")[0] != "10001": bad.append(f"User của :1.1 là '{user or 'root'}', cần 10001")
    sh = f'p=$(podman image mount {IMG}:1.1) || exit 1; find "$p" -name javac \\( -type f -o -type l \\) | head -n1; podman image unmount {IMG}:1.1 >/dev/null'
    rc, out, err = run("podman", "unshare", "sh", "-c", sh, timeout=60)
    if rc != 0: bad.append("không mount được image :1.1: " + first(err))
    elif out: bad.append(":1.1 vẫn có javac (" + out.split("/merged", 1)[-1][:60] + "): image chạy phải là JRE")
say("NONROOT", bad)

# 3. TAR: ~/ckad/d01/hello-1.1.tar là oci-archive (oci-layout + index.json), tên localhost/shop/hello:1.1, đúng image :1.1.
bad = []
path = f"{home}/ckad/d01/hello-1.1.tar"
if not os.path.isfile(path): bad.append("chưa có ~/ckad/d01/hello-1.1.tar")
else:
    try:
        with tarfile.open(path) as tf:
            names = set(tf.getnames())
            def rd(n): return json.load(tf.extractfile(n))
            if "oci-layout" not in names or "index.json" not in names:
                bad.append("tar không phải oci-archive (thiếu oci-layout/index.json; docker-archive?)")
            else:
                ms = rd("index.json").get("manifests") or []
                refs = [(m.get("annotations") or {}).get("org.opencontainers.image.ref.name", "") for m in ms]
                if not any(r in (f"{IMG}:1.1", "1.1") for r in refs): bad.append("tar không mang tên :1.1 (ref " + ", ".join(refs)[:50] + ")")
                cfgs = []
                for m in ms:
                    b = "blobs/" + m["digest"].replace(":", "/")
                    if b in names: cfgs.append(rd(b).get("config", {}).get("digest", ""))
                if ID and f"sha256:{ID}" not in cfgs: bad.append("tar chứa image khác :1.1 hiện tại (config digest lệch)")
    except Exception as e:
        bad.append("không đọc được tar: " + str(e)[:60])
say("TAR", bad)

# 4. WORKERS: containerd namespace k8s.io (crictl) của cka-w1, cka-w2 có localhost/shop/hello:1.1, cùng image ID với podman.
bad = []
for w in WORKERS:
    rc, out, err = run("ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", w,
                       f"sudo crictl inspecti -o json {IMG}:1.1", timeout=30)
    d = js(rc, out)
    if d is None: bad.append(f"{w}: chưa có {IMG}:1.1 trong containerd k8s.io"); continue
    got = (d.get("status") or {}).get("id", "")
    if ID and got != f"sha256:{ID}": bad.append(f"{w}: :1.1 khác image podman ({got[7:19]}≠{ID[:12]})")
say("WORKERS", bad)

# 5. DEPLOY: Deployment ckad/hello 1 replica Available, image :1.1, imagePullPolicy Never, limits ≤ 100m/192Mi; Pod chạy
# uid 10001 (exec id -u) và đúng image ID của podman.
bad = []
d = kj("-n", "ckad", "get", "deploy", "hello")
if d is None: bad.append("chưa có Deployment ckad/hello")
else:
    sp, st = d["spec"], d.get("status") or {}
    c = next((x for x in sp["template"]["spec"].get("containers") or [] if x.get("image", "").startswith(IMG + ":")), None)
    if sp.get("replicas") != 1: bad.append(f"replicas {sp.get('replicas')}, cần 1")
    if c is None: bad.append(f"không container nào dùng {IMG}")
    else:
        if c["image"] != f"{IMG}:1.1": bad.append(f"image {c['image'].rsplit('/', 1)[-1]}, cần hello:1.1")
        if c.get("imagePullPolicy") != "Never": bad.append(f"imagePullPolicy {c.get('imagePullPolicy')}, cần Never")
        lim = (c.get("resources") or {}).get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if cm is None or mb is None or cm > 100 or mb > 192 * 2**20: bad.append(f"limits {lim.get('cpu')}/{lim.get('memory')}, cần ≤ 100m/192Mi")
    if not (st.get("observedGeneration", 0) >= d["metadata"]["generation"] and st.get("availableReplicas", 0) == 1
            and st.get("updatedReplicas", 0) == 1 and st.get("replicas", 0) == 1):
        bad.append(f"chưa Available đủ (available {st.get('availableReplicas', 0)}, updated {st.get('updatedReplicas', 0)}, replicas {st.get('replicas', 0)})")
    if not bad:
        rc, out, err = k("-n", "ckad", "exec", "deploy/hello", "--", "id", "-u")
        if rc != 0 or out != "10001": bad.append("exec id -u: " + (out or first(err))[:40] + ", cần 10001")
        pods = [p for p in (kj("-n", "ckad", "get", "pod", "-l", ",".join(f"{a}={b}" for a, b in (sp["selector"].get("matchLabels") or {}).items())) or {}).get("items", [])
                if not p["metadata"].get("deletionTimestamp")]
        ids = {cs.get("imageID", "") for p in pods for cs in (p.get("status") or {}).get("containerStatuses") or [] if cs.get("image", "").endswith("hello:1.1")}
        if ID and not any(ID in i for i in ids): bad.append("Pod không chạy đúng image :1.1 của podman (imageID lệch)")
say("DEPLOY", bad)

# 6. SVC: Service ckad/hello ClusterIP, port 8080; GET / qua apiserver proxy trả đúng chuỗi.
bad = []
s = kj("-n", "ckad", "get", "svc", "hello")
if s is None: bad.append("chưa có Service ckad/hello")
else:
    if s["spec"].get("type") != "ClusterIP": bad.append(f"type {s['spec'].get('type')}, cần ClusterIP")
    if 8080 not in [p.get("port") for p in s["spec"].get("ports") or []]: bad.append("Service chưa có port 8080")
    if not bad:
        rc, out, err = k("get", "--raw", "/api/v1/namespaces/ckad/services/hello:8080/proxy/")
        if out != "hello-shop 1.1 uid=10001": bad.append("GET / trả '" + (out or first(err))[:60] + "'")
say("SVC", bad)

# 7. ANS: tình huống hỏng đã làm thật — Deployment hello từng rollout sang :1.2: một ReplicaSet do chính nó sở hữu (ownerReference
# uid) có template image :1.2, nay 0 replica. ReplicaSet cũ ở lại trong etcd theo revisionHistoryLimit (mặc định 10), dù trả về
# 1.1 bằng apply hay rollout undo, và bền qua down/up; ghi answers.env bằng tay mà không làm t6 thì không có nó. answers.env
# BROKEN_IMAGE_REASON khớp reason thật của Pod dùng tag không có với imagePullPolicy Never (apply.sh đo); không còn Pod :1.2.
bad = []
dep = kj("-n", "ckad", "get", "deploy", "hello")
rss = (kj("-n", "ckad", "get", "rs") or {}).get("items")
if dep is None: bad.append("chưa có Deployment ckad/hello")
elif rss is None: bad.append("không đọc được ReplicaSet ở ckad")
else:
    uid = dep["metadata"]["uid"]
    r12 = [r for r in rss if any(o.get("kind") == "Deployment" and o.get("uid") == uid for o in r["metadata"].get("ownerReferences") or [])
           and any(c.get("image") == f"{IMG}:1.2" for c in r["spec"]["template"]["spec"].get("containers") or [])]
    if not r12: bad.append("chưa thấy ReplicaSet :1.2 của deploy/hello (chưa làm t6: set image sang 1.2?)")
    elif any(r["spec"].get("replicas", 1) != 0 for r in r12): bad.append("ReplicaSet :1.2 còn replicas > 0 (chưa trả về 1.1)")
ans = {}
try:
    for l in open(f"{home}/drills/d01/answers.env"):
        if "=" in l and not l.lstrip().startswith("#"):
            a, b = l.strip().split("=", 1); ans[a.strip()] = b.strip().strip('"\'')
except Exception: bad.append("chưa có ~/drills/d01/answers.env")
if ans:
    v = ans.get("BROKEN_IMAGE_REASON")
    if v is None: bad.append("answers.env chưa có BROKEN_IMAGE_REASON")
    elif v != REASON: bad.append(f"BROKEN_IMAGE_REASON={v} chưa đúng")
pods = (kj("-n", "ckad", "get", "pod") or {}).get("items")
if pods is None: bad.append("không đọc được Pod ở ckad")
else:
    # Pod :1.2 đang kết thúc (deletionTimestamp, ReplicaSet :1.2 vừa về 0) không tính: nó tự biến mất, verify không phụ thuộc thời điểm.
    left = [p["metadata"]["name"] for p in pods if not p["metadata"].get("deletionTimestamp")
            and any(c.get("image", "").endswith(":1.2") for c in p["spec"].get("containers") or [])]
    if left: bad.append("còn Pod dùng :1.2: " + ", ".join(left)[:60])
say("ANS", bad)

# 8. NS: namespace ckad có nhãn app.kubernetes.io/part-of=ckad.
n = kj("get", "ns", "ckad")
if n is None: say("NS", ["chưa có namespace ckad"])
else:
    lab = (n["metadata"].get("labels") or {}).get("app.kubernetes.io/part-of")
    say("NS", [] if lab == "ckad" else [f"nhãn app.kubernetes.io/part-of={lab}, cần ckad"])
PY
