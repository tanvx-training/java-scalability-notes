# d10 — dữ kiện của verify d10, đọc từ cluster (ServiceAccount, Role, RoleBinding, Pod api-reader, deploy/hello và Pod hiện
# tại của nó trong ckad; namespace ckad-adm; Pod kube-apiserver trong kube-system, chỉ đọc), từ `auth can-i --as`, từ
# `--dry-run=server` (không ghi gì) và từ ~/drills/d10/answers.env, ~/ckad/d10/{rejected,fixed}/:
#   RBAC        ServiceAccount cfg-reader có trong ckad; Role cfg-reader đúng một rule: apiGroups [""], resources [configmaps],
#               verbs đúng {get, list, watch}, không resourceNames; RoleBinding cfg-reader trỏ Role cfg-reader, subjects đúng
#               một ServiceAccount ckad/cfg-reader; ma trận `auth can-i … --as system:serviceaccount:ckad:cfg-reader`:
#               được list configmaps -n ckad; bị từ chối get secrets -n ckad, delete configmaps -n ckad, list configmaps
#               -n default, list pods -n ckad
#   API_READER  Pod api-reader trong ckad: image curlimages/curl:8.23.0, requests/limits ≤ 50m/64Mi, serviceAccountName
#               cfg-reader, token gắn tự động (volume projected serviceAccountToken mount ở
#               /var/run/secrets/kubernetes.io/serviceaccount), Ready, bản sao spec được PodSecurity nhận ở mức restricted
#               (`create --dry-run=server` vào ckad-sec: Pod của ckad vi phạm restricted làm PSA_VIOLATIONS của d09 sai);
#               log trong 2 phút qua có `kube-root-ca.crt` (tên ConfigMap luôn có trong ckad: có nghĩa là ít nhất một lần
#               liệt kê thành công; chờ tối đa 40 giây: lần gọi API đầu sau khi VM bật có thể hỏng vì DNS chưa sẵn)
#   HELLO_SA    ServiceAccount hello có trong ckad; template của deploy/hello dùng serviceAccountName hello, automount hiệu
#               lực là tắt (template false, hoặc template không khai và SA hello false); rollout xong, đúng một Pod của
#               template hiện tại, READY 2/2, Pod dùng SA hello, không có volume serviceAccountToken nào và không container
#               nào mount /var/run/secrets/kubernetes.io/serviceaccount; bản sao spec vẫn qua restricted (giữ securityContext
#               của d09)
#   ADMISSION   ADM_PRIVILEGED, ADM_THIRD_POD, ADM_BIG_CPU trong answers.env bằng tên plugin suy ra từ lời từ chối thật của
#               `apply --dry-run=server` trên chính ba tệp ~/ckad/d10/rejected/*.yaml (sha256 phải khớp tệp đề, verify truyền
#               vào), bảng ánh xạ: `violates PodSecurity` → PodSecurity, `exceeded quota`/`status unknown for quota` →
#               ResourceQuota, `usage per Container|Pod`, `limit to request ratio` → LimitRanger; tệp gốc được nhận hay lời
#               lạ → đỏ có lý do. Ba bản sửa ~/ckad/d10/fixed/{privileged,big-cpu,third-pod}.yaml, mỗi tệp dry-run=server
#               trong ckad-adm: privileged.yaml, big-cpu.yaml giữ Pod cùng tên, image của đề, PodSecurity và LimitRanger
#               nhận; lời từ chối duy nhất được phép là ResourceQuota (quota đầy là cố ý); third-pod.yaml sửa đúng chỗ là
#               ResourceQuota adm-quota (hard pods > số Pod đang dùng), được nhận
#   TOKEN_AUD   TOKEN_AUD trong answers.env là một audience mà apiserver cấp cho token (cờ --api-audiences của Pod
#               kube-apiserver, không có thì --service-account-issuer)
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3). Chỉ đọc (mọi lệnh ghi đều --dry-run=server);
# mỗi lệnh có timeout. Pod đang kết thúc không được tính. $1 của python: $HOME; $2: "tên sha256 …" của ba tệp đề.
python3 - "$HOME" "${D10_SUMS:-}" <<'PY'
import hashlib, os, sys, time
#@prelude
home, sums_arg = sys.argv[1], sys.argv[2]
NS, ADM, SEC = "ckad", "ckad-adm", "ckad-sec"
CURL = ("curlimages/curl:8.23.0", "docker.io/curlimages/curl:8.23.0")
BUSY = ("busybox:1.37", "docker.io/library/busybox:1.37")
SADIR = "/var/run/secrets/kubernetes.io/serviceaccount"
AS = "system:serviceaccount:ckad:cfg-reader"
FILES = ("privileged", "third-pod", "big-cpu")
KEYS = {"privileged": "ADM_PRIVILEGED", "third-pod": "ADM_THIRD_POD", "big-cpu": "ADM_BIG_CPU"}
ans = load_answers(f"{home}/drills/d10/answers.env")
sums = dict(zip(sums_arg.split()[0::2], sums_arg.split()[1::2]))

def live(o): return o is not None and not o["metadata"].get("deletionTimestamp")
def ctrl(o): return next((r for r in o["metadata"].get("ownerReferences") or [] if r.get("controller")), None)
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def res_small(c, cpu=50, mib=64):
    r = c.get("resources") or {}
    req, lim = r.get("requests") or {}, r.get("limits") or {}
    cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
    return bool(req.get("cpu") and req.get("memory") and cm is not None and mb is not None and cm <= cpu and mb <= mib * 2**20)
def rollout_done(d):
    st = (d or {}).get("status") or {}
    want = d["spec"].get("replicas", 1)
    return (st.get("observedGeneration", 0) >= d["metadata"]["generation"] and st.get("updatedReplicas", 0) == want
            and st.get("availableReplicas", 0) == want and st.get("replicas", 0) == want)
def current_pod(d):
    # Đúng một Pod chưa bị xoá, thuộc ReplicaSet của revision hiện tại (do chính Deployment sở hữu).
    sel = ",".join(f"{a}={b}" for a, b in (d["spec"]["selector"].get("matchLabels") or {}).items())
    pods = [p for p in (kj("-n", NS, "get", "pod", "-l", sel) or {}).get("items") or [] if live(p)]
    rss = (kj("-n", NS, "get", "rs", "-l", sel) or {}).get("items") or []
    rev = (d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision")
    cur = {r["metadata"]["uid"] for r in rss if (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]
           and (r["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision") == rev}
    mine = [p for p in pods if (ctrl(p) or {}).get("uid") in cur]
    if len(pods) != 1 or len(mine) != 1:
        return None, f"cần đúng 1 Pod {d['metadata']['name']} của template hiện tại, đang có {len(pods)} ({len(mine)} của template mới)"
    return mine[0], ""
def token_vols(spec):
    return [v["name"] for v in spec.get("volumes") or []
            if any(s.get("serviceAccountToken") for s in (v.get("projected") or {}).get("sources") or [])]
def sa_mounts(spec):
    return [c["name"] for c in (spec.get("initContainers") or []) + (spec.get("containers") or [])
            if any(m.get("mountPath", "").rstrip("/") == SADIR for m in c.get("volumeMounts") or [])]
def restricted_ok(p, name):
    # Bản sao spec như d09 (bỏ trường do admission khác điền; serviceAccountName vì SA không có trong ckad-sec) gửi
    # `create --dry-run=server` vào ckad-sec (enforce restricted, đầu ra của d09). Trả lý do lỗi hay None.
    sec = kj("get", "ns", SEC)
    if ((sec or {}).get("metadata", {}).get("labels") or {}).get("pod-security.kubernetes.io/enforce") != "restricted":
        return "không kiểm được restricted: cần namespace ckad-sec enforce=restricted (đầu ra d09)"
    sp = {a: b for a, b in p["spec"].items() if a not in ("nodeName", "priority", "preemptionPolicy", "serviceAccountName", "serviceAccount", "ephemeralContainers")}
    cp = {"apiVersion": "v1", "kind": "Pod", "spec": sp,
          "metadata": {"name": name, "namespace": SEC, "labels": p["metadata"].get("labels") or {}}}
    rc, out, err = k("create", "--dry-run=server", "-f", "-", "-o", "name", stdin=json.dumps(cp).encode())
    if rc == 0: return None
    m = re.search(r'violates PodSecurity "[^"]+": (.+)', err)
    return "không qua restricted: " + (m.group(1) if m else first(err))[:100]
def dry(path):
    # `apply --dry-run=server` trong ckad-adm: (danh sách object được nhận, danh sách lời lỗi không phải Warning).
    rc, out, err = k("-n", ADM, "apply", "--dry-run=server", "-f", path, timeout=60)
    ok = [l.strip() for l in out.splitlines() if "(server dry run)" in l]
    errs = [re.sub(r'^Error from server \(\w+\): error when \w+ "[^"]*": ', "", l.strip())
            for l in err.splitlines() if l.strip() and not l.startswith("Warning:")]
    return ok, errs
def docs_of(path):
    # (document là dict, lỗi): YAML sai, tệp thiếu hay document không phải object là lý do đỏ, không làm hỏng cả script.
    try: return [x for x in load_yaml(path) if isinstance(x, dict)], None
    except Exception as ex: return [], f"{os.path.basename(path)}: YAML sai: " + first(str(ex))[:60]
def plugin(msg):
    if "violates PodSecurity" in msg: return "PodSecurity"
    if "exceeded quota" in msg or "status unknown for quota" in msg: return "ResourceQuota"
    if re.search(r"usage per (Container|Pod)|limit to request ratio", msg): return "LimitRanger"
    return None

# 1. RBAC
bad = []
if kj("-n", NS, "get", "sa", "cfg-reader") is None: bad.append("chưa có ServiceAccount cfg-reader trong ckad")
role = kj("-n", NS, "get", "role", "cfg-reader")
if role is None: bad.append("chưa có Role cfg-reader trong ckad")
else:
    rules = role.get("rules") or []
    r = rules[0] if len(rules) == 1 else {}
    if len(rules) != 1: bad.append(f"Role cfg-reader cần đúng một rule (đang {len(rules)})")
    elif (r.get("apiGroups") or []) != [""] or (r.get("resources") or []) != ["configmaps"]:
        bad.append(f"rule cần apiGroups [\"\"], resources [configmaps] (đang {r.get('apiGroups')}, {r.get('resources')})")
    elif sorted(set(r.get("verbs") or [])) != ["get", "list", "watch"]:
        bad.append(f"verbs cần đúng get, list, watch (đang {', '.join(r.get('verbs') or [])})")
    elif r.get("resourceNames") or r.get("nonResourceURLs"):
        bad.append("rule không được có resourceNames hay nonResourceURLs")
rb = kj("-n", NS, "get", "rolebinding", "cfg-reader")
if rb is None: bad.append("chưa có RoleBinding cfg-reader trong ckad")
else:
    ref, subs = rb.get("roleRef") or {}, rb.get("subjects") or []
    if ref.get("kind") != "Role" or ref.get("name") != "cfg-reader": bad.append(f"RoleBinding cần roleRef Role cfg-reader (đang {ref.get('kind')} {ref.get('name')})")
    if [(s.get("kind"), s.get("name"), s.get("namespace")) for s in subs] != [("ServiceAccount", "cfg-reader", NS)]:
        bad.append("RoleBinding cần đúng một subject ServiceAccount cfg-reader của ckad")
for want, q in (("yes", "list configmaps -n ckad"), ("no", "get secrets -n ckad"), ("no", "delete configmaps -n ckad"),
                ("no", "list configmaps -n default"), ("no", "list pods -n ckad")):
    rc, out, err = k("auth", "can-i", *q.split(), "--as", AS)
    got = (out.split() or [""])[0]
    if got not in ("yes", "no"): bad.append(f"can-i {q}: lỗi {first(err) or rc}"); continue
    if got != want: bad.append(f"can-i {q} --as …:cfg-reader = {got}, cần {want}")
say("RBAC", bad)

# 2. API_READER
bad = []
ar = kj("-n", NS, "get", "pod", "api-reader")
if not live(ar): bad.append("chưa có Pod api-reader trong ckad")
else:
    sp = ar["spec"]
    cs = sp.get("containers") or []
    c = cs[0] if len(cs) == 1 else {}
    if len(cs) != 1 or c.get("image") not in CURL: bad.append("api-reader cần đúng một container curlimages/curl:8.23.0")
    elif not res_small(c): bad.append("container cần requests và limits ≤ 50m/64Mi")
    if sp.get("serviceAccountName") != "cfg-reader": bad.append(f"api-reader cần serviceAccountName cfg-reader (đang {sp.get('serviceAccountName')})")
    if not token_vols(sp) or not sa_mounts(sp): bad.append(f"api-reader không có token gắn tự động ở {SADIR} (đừng tắt automount ở Pod này)")
    if cond(ar, "Ready") != "True": bad.append("api-reader chưa Ready")
    e = restricted_ok(ar, "d10-api-reader-copy")
    if e: bad.append("api-reader " + e)
    if not bad:
        end = time.monotonic() + 40
        while True:
            rc, out, err = k("-n", NS, "logs", "api-reader", "--since=2m")
            if rc == 0 and "kube-root-ca.crt" in out: break
            if time.monotonic() >= end: break
            time.sleep(5)
        if rc != 0: bad.append(f"không đọc được log của api-reader: {first(err)}")
        elif "kube-root-ca.crt" not in out:
            bad.append("log 2 phút qua của api-reader không có danh sách ConfigMap của ckad: " + (first(out.splitlines()[-1] if out else "") or "log trống"))
say("API_READER", bad)

# 3. HELLO_SA
bad = []
sa = kj("-n", NS, "get", "sa", "hello")
hello = kj("-n", NS, "get", "deploy", "hello")
if sa is None: bad.append("chưa có ServiceAccount hello trong ckad")
if hello is None: bad.append("chưa có Deployment ckad/hello")
else:
    tsp = hello["spec"]["template"]["spec"]
    if tsp.get("serviceAccountName") != "hello": bad.append(f"template của hello cần serviceAccountName hello (đang {tsp.get('serviceAccountName') or 'default'})")
    am = tsp.get("automountServiceAccountToken")
    if am is None: am = (sa or {}).get("automountServiceAccountToken")
    if am is not False: bad.append("automount token của hello chưa tắt (automountServiceAccountToken: false ở SA hello hay template)")
    if not rollout_done(hello): bad.append("deploy/hello chưa rollout xong (1/1 Available, cập nhật xong)")
    elif not bad:
        hpod, err = current_pod(hello)
        if hpod is None: bad.append(err)
        else:
            ps = hpod["spec"]
            if ps.get("serviceAccountName") != "hello": bad.append(f"Pod hello đang dùng SA {ps.get('serviceAccountName')}")
            tv, sm = token_vols(ps), sa_mounts(ps)
            if tv or sm: bad.append(f"Pod hello vẫn có token: volume {', '.join(tv) or '-'}, mount ở {', '.join(sm) or '-'}")
            rc, out, err = k("-n", NS, "get", "pod", hpod["metadata"]["name"], "--no-headers")
            ready = (out.split() + ["", ""])[1]
            if ready != "2/2": bad.append(f"Pod hello READY {ready or first(err)}, cần 2/2")
            e = restricted_ok(hpod, "d10-hello-copy")
            if e: bad.append("Pod hello " + e + " (giữ securityContext của d09)")
say("HELLO_SA", bad)

# 4. ADMISSION
bad = []
got = {}
for f in FILES:
    path = f"{home}/ckad/d10/rejected/{f}.yaml"
    try: h = hashlib.sha256(open(path, "rb").read()).hexdigest()
    except Exception: h = None
    if h is None: bad.append(f"không có ~/ckad/d10/rejected/{f}.yaml: chạy lại begin"); continue
    if sums.get(f"{f}.yaml") != h: bad.append(f"rejected/{f}.yaml đã bị sửa (đừng sửa tệp đề): chạy lại begin để lấy lại"); continue
    ok, errs = dry(path)
    if ok and not errs: bad.append(f"rejected/{f}.yaml gốc được nhận: ckad-adm đã đổi (nhãn, quota, LimitRange); k delete ns ckad-adm rồi begin lại"); continue
    p = plugin(" ".join(errs))
    if p is None: bad.append(f"rejected/{f}.yaml bị từ chối bởi lời lạ: {(errs or [''])[0][:90]}"); continue
    got[f] = p
if ans is None: bad.append("chưa có ~/drills/d10/answers.env")
else:
    for f in FILES:
        key = KEYS[f]
        if key not in ans: bad.append(f"answers.env chưa có {key}")
        elif f in got and ans[key].strip().lower() != got[f].lower():
            bad.append(f"{key}={ans[key]} chưa đúng plugin đã từ chối rejected/{f}.yaml (đọc lại lời từ chối)")
quota = kj("-n", ADM, "get", "resourcequota", "adm-quota")
used = int(re.sub(r"\D", "", str((((quota or {}).get("status") or {}).get("used") or {}).get("pods") or "0")) or 0)
# Tệp đề thiếu hay hỏng đã được báo ở vòng trên (sha256): ở đây chỉ lấy image, lỗi thì để trống.
orig = {f: [o for o in docs_of(f"{home}/ckad/d10/rejected/{f}.yaml")[0] if o.get("kind") == "Pod"] for f in ("privileged", "big-cpu")}
for f in ("privileged", "big-cpu", "third-pod"):
    path = f"{home}/ckad/d10/fixed/{f}.yaml"
    try: open(path).close()
    except Exception: bad.append(f"chưa có ~/ckad/d10/fixed/{f}.yaml"); continue
    objs, err = docs_of(path)
    if err: bad.append(f"fixed/{err}"); continue
    if not objs: bad.append(f"fixed/{f}.yaml rỗng (không có object nào)"); continue
    ok, errs = dry(path)
    other = [e for e in errs if plugin(e) != "ResourceQuota"]
    # Chỉ in lời từ chối thô (đúng lời `kubectl apply` in cho người học), không in tên plugin verify suy ra: đó là đáp án ADM_*.
    if other: bad.append(f"fixed/{f}.yaml vẫn bị từ chối: {other[0][:100]}"); continue
    if f == "third-pod":
        q = next((o for o in objs if o.get("kind") == "ResourceQuota" and (o.get("metadata") or {}).get("name") == "adm-quota"), None)
        hp = re.sub(r"\D", "", str(((q or {}).get("spec") or {}).get("hard", {}).get("pods") or ""))
        if q is None: bad.append("fixed/third-pod.yaml chưa sửa đúng chỗ: Pod của đề không sai, sửa object thật sự chặn nó")
        elif not hp or int(hp) <= used: bad.append(f"fixed/third-pod.yaml: adm-quota cần hard pods > {used} (số Pod đang dùng)")
        elif errs: bad.append(f"fixed/third-pod.yaml chưa được nhận: {errs[0][:100]}")
    else:
        o = (orig.get(f) or [{}])[0]
        pods = [x for x in objs if x.get("kind") == "Pod" and (x.get("metadata") or {}).get("name") == f]
        imgs = [c.get("image") for c in ((pods or [{}])[0].get("spec") or {}).get("containers") or []]
        want = [c.get("image") for c in (o.get("spec") or {}).get("containers") or []]
        if not pods: bad.append(f"fixed/{f}.yaml cần Pod {f} như đề (sửa tệp, đừng đổi tên)")
        elif want and imgs != want: bad.append(f"fixed/{f}.yaml: giữ image như đề ({', '.join(want)})")
say("ADMISSION", bad)

# 5. TOKEN_AUD
bad = []
auds = []
api = ((kj("-n", "kube-system", "get", "pod", "-l", "component=kube-apiserver") or {}).get("items") or [])
if not api: bad.append("không đọc được Pod kube-apiserver (kube-system)")
else:
    c = api[0]["spec"]["containers"][0]
    args = (c.get("command") or []) + (c.get("args") or [])
    flag = lambda n: [a.split("=", 1)[1] for a in args if a.startswith(f"--{n}=")]
    auds = [x for v in flag("api-audiences") for x in v.split(",") if x] or flag("service-account-issuer")
    if not auds: bad.append("Pod kube-apiserver không có --api-audiences hay --service-account-issuer")
if ans is None: bad.append("chưa có ~/drills/d10/answers.env")
elif "TOKEN_AUD" not in ans: bad.append("answers.env chưa có TOKEN_AUD")
elif auds and ans["TOKEN_AUD"] not in auds: bad.append(f"TOKEN_AUD={ans['TOKEN_AUD'][:60]} không phải audience của token do apiserver cấp")
say("TOKEN_AUD", bad)
PY
