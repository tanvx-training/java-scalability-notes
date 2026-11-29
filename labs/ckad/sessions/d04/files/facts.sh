# d04 — dữ kiện của verify d04: Pod ckad/hello-info có env Downward API (POD_NAME, POD_IP, MEM_LIMIT_MI) đúng với Pod thật,
# projected volume /etc/shop gộp ConfigMap hello-config, Secret hello-secret, nhãn (downwardAPI) và token ServiceAccount
# (audience shop, 3600 giây; TokenReview của apiserver xác nhận token do cluster cấp cho chính Pod này), emptyDir cache
# medium Memory 16Mi là tmpfs tại /cache, generic ephemeral volume scratch (PVC hello-info-scratch Bound, thuộc Pod); bằng
# chứng ~/drills/d04/cache-hog.yaml của Pod bị evict vì emptyDir vượt sizeLimit (đối chiếu journal kubelet/containerd của
# node: đúng uid, có dòng evict) và EVICT_REASON khớp; không còn Pod Failed trong ckad.
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, ssh tới cka-w1/cka-w2 như CKA s01, sudo
# journalctl). Chỉ đọc: ngoài vài `kubectl exec` đọc env/tệp và một TokenReview (không lưu gì); mỗi lệnh có timeout.
python3 - "$HOME" <<'PY'
import base64, datetime, json, os, re, subprocess, sys
home = sys.argv[1]
IMG = "localhost/shop/hello:1.1"
NODES = ("cka-cp", "cka-w1", "cka-w2")
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
# kubelet đặt reason này cho mọi Pod nó evict (đo trên lab, Kubernetes 1.37.2: status.reason Evicted, message
# `Usage of EmptyDir volume "cache" exceeds the limit "16Mi". `).
EVICTED = "Evicted"
EMPTYDIR_MSG = re.compile(r'Usage of EmptyDir volume "([^"]+)" exceeds the limit "([^"]+)"')

def run(*args, timeout=30, stdin=None):
    try:
        p = subprocess.run(args, capture_output=True, timeout=timeout, input=stdin)
        return p.returncode, p.stdout.decode(errors="replace").strip(), p.stderr.decode(errors="replace").strip()
    except Exception as e:
        return 99, "", str(e)
def js(rc, out):
    try: return json.loads(out) if rc == 0 else None
    except Exception: return None
def k(*a, timeout=30, stdin=None): return run("kubectl", "--request-timeout=15s", *a, timeout=timeout, stdin=stdin)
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
def load_yaml(path):
    try:
        import yaml
        docs = [d for d in yaml.safe_load_all(open(path)) if d]
    except ImportError:
        rc, out, err = k("create", "--dry-run=client", "-o", "json", "-f", path)
        docs = [js(rc, out)] if js(rc, out) else []
    out = []
    for d in docs:
        out += d.get("items", []) if d.get("kind") == "List" else [d]
    return out
# Cỡ của busybox dd (bs=, count=): số nguyên + hậu tố tuỳ chọn của busybox: c=1, w=2, b=512, k/K=1024, kB=1000, M=2^20,
# MB=10^6, G=2^30, GB=10^9. Chữ thường m, g, KiB... busybox từ chối nên không nhận.
DD_SUF = {"": 1, "c": 1, "w": 2, "b": 512, "k": 1024, "K": 1024, "kB": 1000, "M": 2**20, "MB": 10**6, "G": 2**30, "GB": 10**9}
def dd_bytes(m):
    mm = re.fullmatch(r"([0-9]+)([A-Za-z]*)", m.group(1)) if m else None
    return int(mm.group(1)) * DD_SUF[mm.group(2)] if mm and mm.group(2) in DD_SUF else None
def by_name(lst, n): return next((c for c in lst or [] if c.get("name") == n), None)
def ts(s):
    try: return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc).timestamp()
    except Exception: return None
NOW = datetime.datetime.now(datetime.timezone.utc).timestamp()

pod = kj("-n", "ckad", "get", "pod", "hello-info")
ready = bool(pod) and not pod["metadata"].get("deletionTimestamp") and any(
    c.get("type") == "Ready" and c.get("status") == "True" for c in (pod.get("status") or {}).get("conditions") or [])
spec = (pod or {}).get("spec") or {}
ctr = by_name(spec.get("containers"), "hello") or ((spec.get("containers") or [None])[0]) or {}
vols = {v.get("name"): v for v in spec.get("volumes") or []}
def mount_of(vname): return next((m.get("mountPath") for m in ctr.get("volumeMounts") or [] if m.get("name") == vname), None)
def ex(*cmd):
    return k("-n", "ckad", "exec", "hello-info", "-c", ctr.get("name", "hello"), "--", *cmd, timeout=40)
NOPOD = "chưa có Pod ckad/hello-info" if pod is None else "Pod hello-info chưa Running/Ready"
mounts = {}
if ready:
    rc, out, err = ex("cat", "/proc/mounts")
    for l in out.splitlines():
        f = l.split()
        if len(f) >= 4: mounts[f[1]] = (f[2], f[3])

# 1. ENV: POD_NAME, POD_IP lấy từ fieldRef (metadata.name, status.podIP), MEM_LIMIT_MI từ resourceFieldRef limits.memory
# divisor 1Mi; giá trị trong container (exec env) bằng tên Pod, IP thật của Pod và limit thật tính theo Mi. Ghi giá trị cứng
# (value:) thì đỏ dù trùng.
bad = []
if not ready: bad.append(NOPOD)
else:
    env = {e.get("name"): e for e in ctr.get("env") or []}
    def src(n): return (env.get(n) or {}).get("valueFrom") or {}
    if (src("POD_NAME").get("fieldRef") or {}).get("fieldPath") != "metadata.name": bad.append("POD_NAME không lấy từ fieldRef metadata.name")
    if (src("POD_IP").get("fieldRef") or {}).get("fieldPath") != "status.podIP": bad.append("POD_IP không lấy từ fieldRef status.podIP")
    rf = src("MEM_LIMIT_MI").get("resourceFieldRef") or {}
    if rf.get("resource") != "limits.memory" or mem_b(rf.get("divisor")) != 2**20:
        bad.append("MEM_LIMIT_MI không lấy từ resourceFieldRef limits.memory, divisor 1Mi")
    rc, out, err = ex("env")
    got = dict(l.split("=", 1) for l in out.splitlines() if "=" in l)
    lim = mem_b(((ctr.get("resources") or {}).get("limits") or {}).get("memory"))
    want = {"POD_NAME": pod["metadata"]["name"], "POD_IP": (pod.get("status") or {}).get("podIP"),
            "MEM_LIMIT_MI": str(int(-(-lim // 2**20))) if lim else None}
    if rc != 0: bad.append("exec env lỗi: " + first(err))
    else:
        for n, w in want.items():
            if got.get(n) != w: bad.append(f"{n}={got.get(n)} trong container, cần {w}")
say("ENV", bad)

# 2. PROJECTED: một projected volume gắn ở /etc/shop có đủ bốn nguồn: configMap hello-config, secret hello-secret,
# downwardAPI có metadata.labels, serviceAccountToken audience shop với expirationSeconds 3600. Trong container: mỗi khoá
# của ConfigMap/Secret là một tệp cùng nội dung, tệp nhãn ghi đúng nhãn của Pod, tệp token có mặt.
bad = []
pv, sa_path = None, None
if not ready: bad.append(NOPOD)
else:
    pname = next((n for n, v in vols.items() if "projected" in v and mount_of(n) == "/etc/shop"), None)
    if pname is None: bad.append("chưa có projected volume gắn tại /etc/shop")
    else:
        pv = vols[pname]["projected"]
        srcs = pv.get("sources") or []
        cm = next((s["configMap"] for s in srcs if (s.get("configMap") or {}).get("name") == "hello-config"), None)
        se = next((s["secret"] for s in srcs if (s.get("secret") or {}).get("name") == "hello-secret"), None)
        da = next((i for s in srcs for i in (s.get("downwardAPI") or {}).get("items") or []
                   if (i.get("fieldRef") or {}).get("fieldPath") == "metadata.labels"), None)
        tk = next((s["serviceAccountToken"] for s in srcs if s.get("serviceAccountToken")), None)
        if cm is None: bad.append("thiếu nguồn configMap hello-config")
        if se is None: bad.append("thiếu nguồn secret hello-secret")
        if da is None: bad.append("thiếu nguồn downwardAPI metadata.labels")
        if tk is None: bad.append("thiếu nguồn serviceAccountToken")
        else:
            sa_path = tk.get("path")
            if tk.get("audience") != "shop": bad.append(f"token audience {tk.get('audience')}, cần shop")
            if tk.get("expirationSeconds") != 3600: bad.append(f"token expirationSeconds {tk.get('expirationSeconds')}, cần 3600")
        files = {}
        for obj, kind in ((cm, "configmap"), (se, "secret")):
            if obj is None: continue
            o = kj("-n", "ckad", "get", kind, obj["name"])
            if o is None: bad.append(f"chưa có {kind} {obj['name']}"); continue
            data = o.get("data") or {}
            if kind == "secret": data = {a: base64.b64decode(b).decode(errors="replace") for a, b in data.items()}
            paths = {i["key"]: i["path"] for i in obj.get("items") or []} if obj.get("items") else {a: a for a in data}
            for key, p in paths.items(): files[p] = data.get(key)
        if da is not None:
            files[da.get("path")] = "\n".join(f'{a}="{b}"' for a, b in sorted((pod["metadata"].get("labels") or {}).items()))
        for p, want in files.items():
            rc, out, err = ex("cat", f"/etc/shop/{p}")
            if rc != 0: bad.append(f"/etc/shop/{p} không đọc được"); continue
            if out.strip() != (want or "").strip(): bad.append(f"/etc/shop/{p} khác nguồn")
        if sa_path and ex("sh", "-c", f"test -s /etc/shop/{sa_path}")[0] != 0: bad.append(f"chưa có tệp token /etc/shop/{sa_path}")
say("PROJECTED", bad)

# 3. TOKEN: tệp token trong /etc/shop (đường dẫn của nguồn serviceAccountToken, không có thì /etc/shop/token): JWT có aud
# đúng [shop], iss là issuer của cluster (/.well-known/openid-configuration), sống 3600 giây; TokenReview (audiences [shop])
# trả authenticated, user là ServiceAccount của Pod và token gắn với chính Pod hello-info (pod-name, pod-uid). Token tự
# viết, token của apiserver audience khác, hay token `kubectl create token` không gắn Pod thì đỏ.
bad = []
if not ready: bad.append(NOPOD)
else:
    rc, tok, err = ex("cat", f"/etc/shop/{sa_path or 'token'}")
    parts = tok.split(".")
    payload = None
    if rc != 0: bad.append(f"không đọc được /etc/shop/{sa_path or 'token'}")
    elif len(parts) != 3: bad.append("tệp token không phải JWT (ba phần nối bằng dấu chấm)")
    else:
        try: payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=" * (-len(parts[1]) % 4)))
        except Exception: bad.append("không giải mã được payload JWT")
    if payload is not None:
        aud = payload.get("aud")
        if (aud if isinstance(aud, list) else [aud]) != ["shop"]: bad.append(f"aud {aud}, cần [shop]")
        iss = (js(*k("get", "--raw", "/.well-known/openid-configuration")[:2]) or {}).get("issuer")
        if payload.get("iss") != iss: bad.append(f"iss {str(payload.get('iss'))[:40]} khác issuer của cluster")
        if (payload.get("exp") or 0) - (payload.get("iat") or 0) != 3600: bad.append("token không sống 3600 giây (exp - iat)")
        tr = {"apiVersion": "authentication.k8s.io/v1", "kind": "TokenReview", "spec": {"token": tok, "audiences": ["shop"]}}
        r = js(*k("create", "-f", "-", "-o", "json", stdin=json.dumps(tr).encode())[:2])
        st = (r or {}).get("status") or {}
        user = st.get("user") or {}
        extra = user.get("extra") or {}
        sa = spec.get("serviceAccountName") or "default"
        if r is None: bad.append("TokenReview lỗi")
        elif not st.get("authenticated"): bad.append("apiserver không xác thực token (TokenReview: " + (st.get("error") or "authenticated false")[:50] + ")")
        else:
            if user.get("username") != f"system:serviceaccount:ckad:{sa}": bad.append(f"token của {user.get('username')}, cần ServiceAccount {sa} của ckad")
            if extra.get("authentication.kubernetes.io/pod-name") != ["hello-info"] or \
               extra.get("authentication.kubernetes.io/pod-uid") != [pod["metadata"]["uid"]]:
                bad.append("token không gắn với Pod hello-info này (pod-name/pod-uid của TokenReview)")
say("TOKEN", bad)

# 4. CACHE: volume cache là emptyDir medium Memory, sizeLimit 16Mi, gắn tại /cache; trong container /cache là tmpfs size 16Mi.
bad = []
if not ready: bad.append(NOPOD)
else:
    ed = (vols.get("cache") or {}).get("emptyDir")
    if ed is None: bad.append("volume cache không phải emptyDir")
    else:
        if ed.get("medium") != "Memory": bad.append("emptyDir cache chưa có medium: Memory")
        if mem_b(ed.get("sizeLimit")) != 16 * 2**20: bad.append(f"sizeLimit {ed.get('sizeLimit')}, cần 16Mi")
    if mount_of("cache") != "/cache": bad.append("volume cache chưa gắn tại /cache")
    fs = mounts.get("/cache")
    if fs is None: bad.append("không thấy /cache trong /proc/mounts")
    elif fs[0] != "tmpfs": bad.append(f"/cache là {fs[0]}, cần tmpfs")
    elif "size=16384k" not in fs[1].split(","): bad.append(f"tmpfs /cache không có size 16Mi ({fs[1][:40]})")
say("CACHE", bad)

# 5. SCRATCH: volume scratch là generic ephemeral volume (volumeClaimTemplate 64Mi, StorageClass mặc định), gắn tại /scratch;
# PVC hello-info-scratch Bound, ownerReference controller là Pod hello-info (uid) nên bị xoá theo Pod; /scratch là một mount
# riêng trong container.
bad = []
if not ready: bad.append(NOPOD)
else:
    eph = (vols.get("scratch") or {}).get("ephemeral")
    if eph is None: bad.append("volume scratch không phải generic ephemeral volume")
    else:
        cs = (eph.get("volumeClaimTemplate") or {}).get("spec") or {}
        if mem_b(((cs.get("resources") or {}).get("requests") or {}).get("storage")) != 64 * 2**20: bad.append("volumeClaimTemplate cần storage 64Mi")
    if mount_of("scratch") != "/scratch": bad.append("volume scratch chưa gắn tại /scratch")
    elif "/scratch" not in mounts: bad.append("không thấy /scratch trong /proc/mounts")
    pvc = kj("-n", "ckad", "get", "pvc", "hello-info-scratch")
    scs = (kj("get", "storageclass") or {}).get("items") or []
    dflt = next((s["metadata"]["name"] for s in scs if (s["metadata"].get("annotations") or {}).get("storageclass.kubernetes.io/is-default-class") == "true"), None)
    if pvc is None: bad.append("chưa có PVC hello-info-scratch")
    else:
        if (pvc.get("status") or {}).get("phase") != "Bound": bad.append(f"PVC {(pvc.get('status') or {}).get('phase')}, cần Bound")
        if pvc["spec"].get("storageClassName") != dflt: bad.append(f"PVC dùng StorageClass {pvc['spec'].get('storageClassName')}, cần mặc định {dflt}")
        if not any(o.get("kind") == "Pod" and o.get("uid") == pod["metadata"]["uid"] and o.get("controller")
                   for o in pvc["metadata"].get("ownerReferences") or []):
            bad.append("PVC không thuộc Pod hello-info (ownerReference): sẽ không bị xoá theo Pod")
say("SCRATCH", bad)

# 6. EVICT: ~/drills/d04/cache-hog.yaml là Pod cache-hog thật bị kubelet evict vì emptyDir vượt sizeLimit:
#  - tệp: đúng một Pod cache-hog của ckad, uid dạng UUID, nodeName là node của lab, phase Failed, reason Evicted, message
#    "Usage of EmptyDir volume "<v>" exceeds the limit "<sizeLimit>"" khớp một emptyDir có sizeLimit trong spec của tệp;
#    như đề bài: sizeLimit đó là 16Mi, container ghi đúng 32Mi bằng `dd … bs=<cỡ> count=<số>` (bs × count = 32Mi), mọi
#    container busybox:1.37 với requests và limits ≤ 50m/64Mi;
#  - journal của node đó (bền qua khởi động lại) trong [creation − 120 s, creation + 900 s] (rộng cho lệch đồng hồ VM;
#    so theo uid nên không bắt nhầm): containerd mở sandbox cho Pod cache-hog với đúng uid của tệp, rồi kubelet ghi
#    "Eviction manager: pod is evicted successfully" cho ckad/cache-hog trước khi có sandbox cache-hog nào khác;
#  - EVICT_REASON trong answers.env bằng reason của tệp; Pod cache-hog đã bị xoá khỏi cluster.
bad = []
path = f"{home}/drills/d04/cache-hog.yaml"
ev = None
if not os.path.isfile(path): bad.append("chưa có ~/drills/d04/cache-hog.yaml")
else:
    try: items = load_yaml(path)
    except Exception as e:
        items = []; bad.append("không đọc được cache-hog.yaml: " + str(e)[:50])
    docs = items
    pods = [d for d in items if isinstance(d, dict) and d.get("kind") == "Pod" and (d.get("metadata") or {}).get("name") == "cache-hog"
            and (d.get("metadata") or {}).get("namespace") == "ckad"]
    if docs and len(pods) != 1: bad.append("cache-hog.yaml không chứa đúng một Pod cache-hog của ckad")
    elif pods: ev = pods[0]
if ev is not None:
    md, st, sp = ev.get("metadata") or {}, ev.get("status") or {}, ev.get("spec") or {}
    uid, node = md.get("uid") or "", sp.get("nodeName")
    c = ts(md.get("creationTimestamp"))
    if not UUID.fullmatch(uid): bad.append(f"uid '{uid[:40]}' không phải UUID do apiserver cấp")
    if node not in NODES: bad.append(f"nodeName {node} không phải node của lab")
    if st.get("phase") != "Failed" or st.get("reason") != EVICTED: bad.append(f"trong tệp Pod {st.get('phase')}/{st.get('reason')}, cần Failed/{EVICTED} (lưu sau khi bị evict)")
    m = EMPTYDIR_MSG.search(st.get("message") or "")
    if m is None: bad.append("message trong tệp không phải emptyDir vượt sizeLimit")
    else:
        v = next((x for x in sp.get("volumes") or [] if x.get("name") == m.group(1) and "emptyDir" in x), None)
        if v is None or str((v["emptyDir"] or {}).get("sizeLimit")) != m.group(2):
            bad.append(f"spec trong tệp không có emptyDir {m.group(1)} sizeLimit {m.group(2)} như message")
        elif mem_b((v["emptyDir"] or {}).get("sizeLimit")) != 16 * 2**20: bad.append(f"sizeLimit của {m.group(1)} là {m.group(2)}, đề cần 16Mi")
    cs = (sp.get("initContainers") or []) + (sp.get("containers") or [])
    wrote = None
    for c2 in cs:
        dd = re.search(r"\bdd\b[^;&|]*", " ".join((c2.get("command") or []) + (c2.get("args") or [])))
        if dd:
            bs = dd_bytes(re.search(r"\bbs=(\S+)", dd.group(0))); cnt = dd_bytes(re.search(r"\bcount=(\S+)", dd.group(0)))
            if bs and cnt: wrote = bs * cnt
    if wrote != 32 * 2**20: bad.append("lệnh trong tệp không ghi đúng 32Mi bằng dd (bs × count)")
    for c2 in cs:
        r = c2.get("resources") or {}
        req, lim = r.get("requests") or {}, r.get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if c2.get("image") != "busybox:1.37" or not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > 50 or mb > 64 * 2**20:
            bad.append(f"{c2.get('name')} trong tệp: cần busybox:1.37, requests và limits ≤ 50m/64Mi")
    if c is None: bad.append("tệp thiếu creationTimestamp")
    if not bad:
        jc = f"sudo -n journalctl -u containerd -u kubelet --no-pager -o short-unix --since=@{int(c) - 120} --until=@{int(c) + 900}"
        rc, out, err = run(*(["sh", "-c", jc] if node == "cka-cp" else ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", node, jc]), timeout=40)
        if rc != 0: bad.append(f"không đọc được journal của {node}: " + first(err)[:50])
        else:
            sbx = re.compile(r'RunPodSandbox for name:\\?"cache-hog\\?"\s+uid:\\?"([0-9a-f-]{36})\\?"\s+namespace:\\?"ckad\\?"')
            mine, evicted = None, False
            for l in out.splitlines():
                s = sbx.search(l)
                if s and "returns sandbox id" not in l:
                    if mine is None and s.group(1) == uid: mine = True; continue
                    if mine and s.group(1) != uid: break      # Pod cache-hog khác (lần sau) bắt đầu: dừng
                if mine and 'pod is evicted successfully' in l and 'pod="ckad/cache-hog"' in l: evicted = True; break
            if mine is None: bad.append(f"journal của {node} không có Pod cache-hog với uid của tệp: tệp đã bị sửa hay Pod chưa từng chạy")
            elif not evicted: bad.append(f"journal của {node} không có dòng kubelet evict Pod cache-hog này")
ans = {}
try:
    for l in open(f"{home}/drills/d04/answers.env"):
        if "=" in l and not l.lstrip().startswith("#"):
            a, b = l.strip().split("=", 1); ans[a.strip()] = b.strip().strip('"\'')
except Exception: bad.append("chưa có ~/drills/d04/answers.env")
if ans:
    v = ans.get("EVICT_REASON")
    if v is None: bad.append("answers.env chưa có EVICT_REASON")
    elif ev is not None and v != (ev.get("status") or {}).get("reason"): bad.append(f"EVICT_REASON={v} khác reason của Pod bị evict")
live = kj("-n", "ckad", "get", "pod", "cache-hog")
if live is not None and not live["metadata"].get("deletionTimestamp"): bad.append("Pod cache-hog vẫn còn: lưu tệp rồi xoá Pod")
say("EVICT", bad)

# 7. POD: Pod hello-info Running/Ready, image :1.1, imagePullPolicy Never, mọi container có requests và limits ≤ 100m/192Mi,
# JAVA_TOOL_OPTIONS chứa -Xmx64m; không còn Pod Failed nào trong ckad ngoài Pod của Job (Pod evict phải được xoá).
bad = []
if not ready: bad.append(NOPOD)
else:
    if ctr.get("image") != IMG: bad.append(f"image {ctr.get('image')}, cần {IMG}")
    if ctr.get("imagePullPolicy") != "Never": bad.append("imagePullPolicy chưa là Never")
    env = {e.get("name"): e.get("value") for e in ctr.get("env") or []}
    if "-Xmx64m" not in (env.get("JAVA_TOOL_OPTIONS") or ""): bad.append("JAVA_TOOL_OPTIONS chưa có -Xmx64m")
    for c2 in (spec.get("initContainers") or []) + (spec.get("containers") or []):
        r = c2.get("resources") or {}
        req, lim = r.get("requests") or {}, r.get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > 100 or mb > 192 * 2**20:
            bad.append(f"{c2.get('name')}: cần requests và limits ≤ 100m/192Mi")
# Pod Failed của một Job (lần thử lỗi của d03, do Job quản lý) không tính; Pod trần bị evict thì phải xoá.
failed = [p["metadata"]["name"] for p in (kj("-n", "ckad", "get", "pod") or {}).get("items") or []
          if (p.get("status") or {}).get("phase") == "Failed" and not p["metadata"].get("deletionTimestamp")
          and not any(o.get("kind") == "Job" for o in p["metadata"].get("ownerReferences") or [])]
if failed: bad.append("còn Pod Failed trong ckad: " + ", ".join(failed)[:60])
say("POD", bad)
PY
