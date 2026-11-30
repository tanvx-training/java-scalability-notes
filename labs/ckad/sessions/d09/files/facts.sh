# d09 — dữ kiện của verify d09, đọc từ cluster (deploy/hello và Pod hiện tại của nó trong ckad, namespace ckad và ckad-sec,
# Pod psa-web, Pod cap-ping), từ kernel trong container (`kubectl exec`: id, touch, /proc/1/status, ping) và từ
# ~/drills/d09/answers.env:
#   HELLO_SEC        template của deploy/hello: securityContext cấp Pod fsGroup 10001; với MỌI container (init wait-catalog,
#                    sidecar log-shipper, hello) giá trị hiệu lực (container ghi đè Pod) runAsNonRoot true, runAsUser 10001,
#                    runAsGroup 10001, seccompProfile RuntimeDefault, và ở cấp container allowPrivilegeEscalation false,
#                    readOnlyRootFilesystem true, capabilities.drop có ALL, không add, không privileged; probe của d08 còn
#                    (startup/liveness/readiness của hello, liveness của log-shipper); rollout xong, đúng một Pod của template
#                    hiện tại, READY 2/2; trong container hello `id` cho uid=10001 gid=10001, `touch /x` thất bại vì
#                    Read-only file system (cả trong log-shipper)
#   PSA_NS           namespace ckad-sec có nhãn pod-security.kubernetes.io/enforce=restricted (enforce-version không có, latest
#                    hay đúng v1.<minor của cluster>); namespace ckad KHÔNG có nhãn enforce (gợi ý gỡ nhãn nếu có)
#   PSA_WEB          Pod psa-web trong ckad-sec: agnhost 2.67.0 serve-hostname cổng 8080 như đề, Ready, uid hiệu lực 65534;
#                    bản sao spec của nó được PodSecurity nhận ở mức restricted (`create --dry-run=server` vào ckad-sec), nên
#                    Pod tạo trước khi gắn nhãn (PSA không đuổi Pod đang chạy) vẫn bị bắt
#   CAPS             Pod cap-ping trong ckad: busybox:1.37, requests/limits ≤ 50m/64Mi, capabilities.drop có ALL, add đúng
#                    [NET_RAW], không privileged; CapEff của tiến trình 1 trong container đúng bằng bit NET_RAW (0x2000);
#                    `ping -c1` tới IP Pod hello hiện tại thành công (thử lại một lần)
#   PSA_VIOLATIONS   PSA_VIOLATIONS trong answers.env bằng số Pod của ckad mà
#                    `kubectl label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted`
#                    cảnh báo (mỗi dòng `Warning: <pod> (and N other pods): …` tính 1 + N); PSA_COUNT là số đo được
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3). Chỉ đọc (mọi lệnh ghi đều --dry-run=server);
# mỗi lệnh có timeout. Pod đang kết thúc không được tính.
python3 - "$HOME" <<'PY'
import sys
#@prelude
home = sys.argv[1]
NS, SEC = "ckad", "ckad-sec"
BUSY = ("busybox:1.37", "docker.io/library/busybox:1.37")
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
ENF = "pod-security.kubernetes.io/enforce"
ans = load_answers(f"{home}/drills/d09/answers.env")
WARN = re.compile(r"^Warning: (\S+?)(?: \(and (\d+) other pods?\))?: (.+)$")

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
def sc_eff(pod_sc, c, key):
    # Giá trị hiệu lực: securityContext của container ghi đè của Pod (runAsUser, runAsGroup, runAsNonRoot, seccompProfile).
    v = (c.get("securityContext") or {}).get(key)
    return v if v is not None else (pod_sc or {}).get(key)
def caps(c):
    cp = (c.get("securityContext") or {}).get("capabilities") or {}
    norm = lambda xs: sorted({str(x).upper().removeprefix("CAP_") for x in xs or []})
    return norm(cp.get("drop")), norm(cp.get("add"))
def ex(ns, pod, cont, *cmd, timeout=20):
    return k("-n", ns, "exec", pod, "-c", cont, "--", *cmd, timeout=timeout)
def psa_dryrun(ns):
    # Bật thử enforce=restricted bằng --dry-run=server: PodSecurity cảnh báo các Pod đang chạy sẽ vi phạm (không ghi gì).
    rc, out, err = k("label", "--dry-run=server", "--overwrite", "ns", ns, f"{ENF}=restricted")
    if rc != 0: return None, f"label --dry-run=server ns {ns} lỗi: {first(err) or rc}"
    n, names = 0, []
    for l in err.splitlines():
        m = WARN.match(l.strip())
        if not m or m.group(1) == "existing" or "violate the new PodSecurity" in l: continue
        n += 1 + int(m.group(2) or 0); names.append(m.group(1))
    return (n, names), None

ver = (kj("version") or {}).get("serverVersion") or {}
minor = re.sub(r"\D", "", str(ver.get("minor") or ""))

# 1. HELLO_SEC
bad = []
hello = kj("-n", NS, "get", "deploy", "hello")
hpod = None
if hello is None: bad.append("chưa có Deployment ckad/hello")
else:
    ts_ = hello["spec"]["template"]["spec"]
    psc = ts_.get("securityContext") or {}
    if psc.get("fsGroup") != 10001: bad.append(f"securityContext cấp Pod cần fsGroup 10001 (đang {psc.get('fsGroup')}; fsGroup chỉ có ở cấp Pod)")
    conts = [("init", c) for c in ts_.get("initContainers") or []] + [("", c) for c in ts_.get("containers") or []]
    names = [c.get("name") for _, c in conts]
    for need in ("wait-catalog", "log-shipper", "hello"):
        if need not in names: bad.append(f"template không còn container {need}")
    for _, c in conts:
        n, csc = c.get("name"), c.get("securityContext") or {}
        miss = []
        if sc_eff(psc, c, "runAsNonRoot") is not True: miss.append("runAsNonRoot")
        if sc_eff(psc, c, "runAsUser") != 10001: miss.append(f"runAsUser 10001 (đang {sc_eff(psc, c, 'runAsUser')})")
        if sc_eff(psc, c, "runAsGroup") != 10001: miss.append("runAsGroup 10001")
        if (sc_eff(psc, c, "seccompProfile") or {}).get("type") != "RuntimeDefault": miss.append("seccompProfile RuntimeDefault")
        if csc.get("allowPrivilegeEscalation") is not False: miss.append("allowPrivilegeEscalation false")
        if csc.get("readOnlyRootFilesystem") is not True: miss.append("readOnlyRootFilesystem")
        drop, add = caps(c)
        if "ALL" not in drop: miss.append("drop ALL")
        if add: miss.append("không add capability (" + ",".join(add) + ")")
        if csc.get("privileged"): miss.append("không privileged")
        if miss: bad.append(f"{n}: " + ", ".join(miss))
    hc = by_name(ts_.get("containers"), "hello") or {}
    ls = by_name(ts_.get("initContainers"), "log-shipper") or {}
    lost = [x for x in ("startupProbe", "livenessProbe", "readinessProbe") if not hc.get(x)] + (["livenessProbe của log-shipper"] if not ls.get("livenessProbe") else [])
    if lost: bad.append("mất probe của d08: " + ", ".join(lost))
    if not rollout_done(hello): bad.append("deploy/hello chưa rollout xong (1/1 Available, cập nhật xong)")
    else:
        hpod, err = current_pod(hello)
        if hpod is None: bad.append(err)
if hpod is not None and not bad:
    rc, out, err = k("-n", NS, "get", "pod", hpod["metadata"]["name"], "--no-headers")
    ready = (out.split() + ["", ""])[1]
    if ready != "2/2": bad.append(f"Pod hello READY {ready or first(err)}, cần 2/2")
    rc, out, err = ex(NS, hpod["metadata"]["name"], "hello", "id")
    if rc != 0: bad.append(f"exec id trong hello lỗi: {first(err) or rc}")
    elif not (re.search(r"\buid=10001\b", out) and re.search(r"\bgid=10001\b", out)): bad.append(f"hello chạy với `{first(out)}`, cần uid=10001 gid=10001")
    for cn in ("hello", "log-shipper"):
        rc, out, err = ex(NS, hpod["metadata"]["name"], cn, "touch", "/x")
        if rc == 0: bad.append(f"`touch /x` trong {cn} ghi được: rootfs chưa chỉ đọc")
        elif "Read-only file system" not in out + err: bad.append(f"`touch /x` trong {cn} lỗi khác Read-only file system: {first(err or out)}")
say("HELLO_SEC", bad)

# 2. PSA_NS
bad = []
sec = kj("get", "ns", SEC)
ckad = kj("get", "ns", NS)
sec_ok = False
if sec is None: bad.append("chưa có namespace ckad-sec")
else:
    lb = sec["metadata"].get("labels") or {}
    if lb.get(ENF) != "restricted": bad.append(f"ckad-sec cần nhãn {ENF}=restricted (đang {lb.get(ENF)})")
    else:
        v = lb.get(ENF + "-version")
        if v not in (None, "latest", f"v1.{minor}"): bad.append(f"ckad-sec có {ENF}-version={v}: bỏ nhãn đó hay đặt latest")
        else: sec_ok = True
if ckad is None: bad.append("không đọc được namespace ckad")
elif ENF in (ckad["metadata"].get("labels") or {}):
    bad.append(f"ckad có nhãn {ENF}={(ckad['metadata']['labels'])[ENF]}: Pod tạo lại ở buổi sau sẽ bị từ chối; gỡ: k label ns ckad {ENF}-")
say("PSA_NS", bad)

# 3. PSA_WEB
bad = []
web = kj("-n", SEC, "get", "pod", "psa-web")
if not live(web): bad.append("chưa có Pod psa-web trong ckad-sec")
else:
    wc = by_name(web["spec"].get("containers"), "web") or (web["spec"].get("containers") or [{}])[0]
    args = (wc.get("command") or []) + (wc.get("args") or [])
    if wc.get("image") != AGN or "serve-hostname" not in args or not re.search(r"--port[= ]8080\b", " ".join(args)):
        bad.append(f"container cần như đề: {AGN} serve-hostname --port 8080")
    uid = sc_eff(web["spec"].get("securityContext"), wc, "runAsUser")
    if uid != 65534: bad.append(f"runAsUser hiệu lực {uid}, cần 65534")
    if cond(web, "Ready") != "True":
        w = next((s.get("state", {}).get("waiting", {}) for s in (web.get("status") or {}).get("containerStatuses") or []), {}) or {}
        bad.append("psa-web chưa Ready" + (f" ({w.get('reason')}: {(w.get('message') or '')[:60]})" if w.get("reason") else ""))
    if not sec_ok: bad.append("ckad-sec chưa có nhãn enforce=restricted: không kiểm được psa-web theo restricted")
    else:
        md = web["metadata"]
        copy = {"apiVersion": "v1", "kind": "Pod", "metadata": {"name": "psa-web-verify-copy", "namespace": SEC, "labels": md.get("labels") or {}},
                "spec": web["spec"]}
        rc, out, err = k("create", "--dry-run=server", "-f", "-", "-o", "name", stdin=json.dumps(copy).encode())
        if rc != 0:
            m = re.search(r'violates PodSecurity "[^"]+": (.+)', err)
            bad.append("spec của psa-web không qua restricted: " + (m.group(1) if m else first(err))[:110])
say("PSA_WEB", bad)

# 4. CAPS
bad = []
cap = kj("-n", NS, "get", "pod", "cap-ping")
if not live(cap): bad.append("chưa có Pod cap-ping trong ckad")
else:
    cs = cap["spec"].get("containers") or []
    c = next((x for x in cs if x.get("image") in BUSY), None)
    if len(cs) != 1 or c is None: bad.append("cap-ping cần đúng một container busybox:1.37")
    else:
        csc = c.get("securityContext") or {}
        drop, add = caps(c)
        if "ALL" not in drop: bad.append("capabilities.drop cần ALL")
        if add != ["NET_RAW"]: bad.append(f"capabilities.add cần đúng [NET_RAW] (đang {add or 'không có'})")
        if csc.get("privileged"): bad.append("privileged: true cho mọi capability (và mọi thiết bị): bỏ đi")
        if not res_small(c): bad.append("container cần requests và limits ≤ 50m/64Mi")
        if cond(cap, "Ready") != "True": bad.append("cap-ping chưa Ready")
        else:
            n = c.get("name")
            rc, out, err = ex(NS, "cap-ping", n, "grep", "CapEff", "/proc/1/status")
            m = re.search(r"CapEff:\s*([0-9a-f]+)", out)
            if not m: bad.append(f"không đọc được CapEff: {first(err) or rc}")
            elif int(m.group(1), 16) != 1 << 13: bad.append(f"CapEff của tiến trình 1 là {m.group(1)}, cần đúng NET_RAW (0000000000002000)")
            # Đích ping: Pod hello hiện tại (không có thì psa-web), một Pod khác trên mạng Pod của Calico.
            ip = ((hpod or {}).get("status") or {}).get("podIP") or (((web or {}).get("status") or {}).get("podIP") if live(web) else None)
            if not ip: bad.append("không có IP Pod hello (hay psa-web) để ping")
            else:
                for _ in range(2):
                    rc, out, err = ex(NS, "cap-ping", n, "ping", "-c1", "-W3", ip)
                    if rc == 0: break
                if rc != 0: bad.append(f"ping -c1 {ip} từ cap-ping thất bại: {first(err or out)}")
say("CAPS", bad)

# 5. PSA_VIOLATIONS
bad = []
if ckad is not None and ENF in (ckad["metadata"].get("labels") or {}):
    got, err = None, "ckad đang có nhãn enforce: dry-run không đếm được (gỡ nhãn trước)"
else:
    got, err = psa_dryrun(NS)
if err: bad.append(err)
print("PSA_COUNT=" + (str(got[0]) if got else "?"))
if ans is None: bad.append("chưa có ~/drills/d09/answers.env")
elif "PSA_VIOLATIONS" not in ans: bad.append("answers.env chưa có PSA_VIOLATIONS")
elif got is not None and ans["PSA_VIOLATIONS"] != str(got[0]):
    bad.append(f"PSA_VIOLATIONS={ans['PSA_VIOLATIONS']} chưa đúng số Pod của ckad vi phạm restricted (đếm cả `(and N other pods)`)")
say("PSA_VIOLATIONS", bad)
PY
