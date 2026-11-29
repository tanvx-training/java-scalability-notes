# d08 — dữ kiện của verify d08 trong namespace ckad, đọc từ cluster (Deployment/ReplicaSet/Pod hello, Pod grpc-health,
# Deployment/Pod crashy, ConfigMap crashy-config, Pod crashy-debug, Pod load-*), từ tệp bằng chứng người học ghi trong
# ~/drills/d08/ (answers.env, crashy.log, events.txt) và từ bản ghi của setup.sh (/root/.lab/ckad-d08/burner, đọc bằng
# `sudo -n cat`):
#   PROBES         template của deploy/hello: container hello có startupProbe httpGet /healthz cổng 8080 với
#                  failureThreshold × periodSeconds ≥ 60 giây, livenessProbe httpGet /healthz 8080, readinessProbe tcpSocket
#                  8080 (cổng số hay tên cổng trỏ tới 8080); rollout xong (1/1 Available, cập nhật xong); đúng một Pod của
#                  template hiện tại, READY 2/2; restartCount của container hello không tăng trong cửa sổ đo (≥ 15 giây)
#   SIDECAR_PROBE  log-shipper vẫn là sidecar native (initContainers, restartPolicy Always) và có livenessProbe exec chạy
#                  `pidof tail` hay `pgrep … tail`; trong Pod hiện tại nó đang chạy, restartCount không tăng trong cửa sổ đo
#                  (PROBES, SIDECAR_PROBE, GRPC còn đòi không có sự kiện Killing "… failed liveness probe" cho chính Pod; không
#                  đọc được events thì đỏ)
#   GRPC           Pod trần grpc-health: agnhost 2.67.0 `grpc-health-checking` (cổng gRPC 5000: mặc định hay --port 5000),
#                  readinessProbe và livenessProbe kiểu grpc cổng 5000, Ready, requests/limits ≤ 50m/64Mi; restartCount
#                  không tăng trong cửa sổ đo
#   CRASHY         Deployment crashy 1/1 Available, container crashy đang chạy ≥ 5 giây; template còn đúng lệnh của đề (đọc
#                  /config/app.conf, `exit N`) và volume configMap crashy-config gắn ở /config không remap key; ConfigMap
#                  crashy-config có key app.conf; CRASH_EXIT trong answers.env bằng N của template; Pod crashy-debug là bản
#                  sao của Pod crashy (không có controller, container crashy busybox:1.37 cùng volume configMap ở /config và
#                  cùng resources với template, lệnh đã thay, đang chạy); ~/drills/d08/crashy.log có đúng dòng FATAL mà lệnh
#                  của template in; ~/drills/d08/events.txt có sự kiện BackOff của một Pod crashy-<pod-template-hash>-… thuộc một ReplicaSet
#                  thật của Deployment crashy
#   EPHEMERAL      Pod hello hiện tại có spec.ephemeralContainers với image busybox:1.37 và targetContainerName hello
#   TOP            TOP_CPU_POD trong answers.env bằng tên Pod bận trong bản ghi của setup.sh; không còn Pod load-* nào (Pod
#                  đang kết thúc không tính)
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, sudo). Chỉ đọc; mỗi lệnh có timeout. Pod đang
# kết thúc không được tính. Mất ~15 giây (cửa sổ đo restartCount).
python3 - "$HOME" <<'PY'
import os, sys, time
#@prelude
home = sys.argv[1]
NS = "ckad"
BUSY = ("busybox:1.37", "docker.io/library/busybox:1.37")
AGN = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
WINDOW = 15
t0 = time.monotonic()
ans = load_answers(f"{home}/drills/d08/answers.env")
PIDOF = re.compile(r"\b(pidof|pgrep)\b(\s+-\S+)*\s+tail\b")
EXIT = re.compile(r"\bexit\s+(\d+)\b")
FATAL = re.compile(r'echo\s+"(FATAL:[^"$`\\]*)"')

def live(items): return [p for p in items or [] if not p["metadata"].get("deletionTimestamp")]
def ctrl(o): return next((r for r in o["metadata"].get("ownerReferences") or [] if r.get("controller")), None)
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def cst(p, kind, n): return by_name(((p or {}).get("status") or {}).get(kind), n) or {}
def answer(key):
    if ans is None: return None, "chưa có ~/drills/d08/answers.env"
    if key not in ans: return None, f"answers.env chưa có {key}"
    return ans[key], None
def port_of(c, p):
    # Cổng số, hay tên cổng của container (ports[].name) đổi ra số.
    if isinstance(p, int): return p
    return next((x.get("containerPort") for x in c.get("ports") or [] if x.get("name") == p), None)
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
    pods = live((kj("-n", NS, "get", "pod", "-l", sel) or {}).get("items"))
    rss = (kj("-n", NS, "get", "rs", "-l", sel) or {}).get("items") or []
    rev = (d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision")
    cur = {r["metadata"]["uid"] for r in rss if (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]
           and (r["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision") == rev}
    mine = [p for p in pods if (ctrl(p) or {}).get("uid") in cur]
    if len(pods) != 1 or len(mine) != 1:
        return None, f"cần đúng 1 Pod {d['metadata']['name']} của template hiện tại, đang có {len(pods)} ({len(mine)} của template mới)"
    return mine[0], ""
def restarts(p, kind, n): return cst(p, kind, n).get("restartCount")

# Đọc lần đầu: deploy/hello, Pod hiện tại, Pod grpc-health (cửa sổ đo restartCount bắt đầu từ đây).
hello = kj("-n", NS, "get", "deploy", "hello")
hpod, hpod_err = (None, "chưa có Deployment ckad/hello") if hello is None else current_pod(hello)
grpc = kj("-n", NS, "get", "pod", "grpc-health")
if grpc is not None and grpc["metadata"].get("deletionTimestamp"): grpc = None
r0 = {"hello": restarts(hpod, "containerStatuses", "hello"), "log-shipper": restarts(hpod, "initContainerStatuses", "log-shipper")}
tspec = ((hello or {}).get("spec") or {}).get("template", {}).get("spec", {})
hc = by_name(tspec.get("containers"), "hello") or {}
ls = by_name(tspec.get("initContainers"), "log-shipper")

# 4. CRASHY
bad = []
crashy = kj("-n", NS, "get", "deploy", "crashy")
cm = kj("-n", NS, "get", "cm", "crashy-config")
want_exit, fatal = None, None
if crashy is None: bad.append("chưa có Deployment crashy (bị xoá? begin lại để tạo, rồi sửa ConfigMap)")
else:
    cs = crashy["spec"]["template"]["spec"]
    c = by_name(cs.get("containers"), "crashy") or {}
    line = cmdline(c)
    m = EXIT.search(line); want_exit = int(m.group(1)) if m else None
    f = FATAL.search(line); fatal = f.group(1) if f else None
    if "/config/app.conf" not in line or want_exit is None or fatal is None:
        bad.append("lệnh của container crashy đã bị sửa (cần giữ lệnh của đề: sửa ConfigMap, không sửa Deployment)")
    vol = next((v for v in cs.get("volumes") or [] if (v.get("configMap") or {}).get("name") == "crashy-config"), None)
    mnt = [m for m in c.get("volumeMounts") or [] if vol and m.get("name") == vol.get("name")]
    if vol is None or not any(m.get("mountPath", "").rstrip("/") == "/config" and not m.get("subPath") for m in mnt):
        bad.append("container crashy không còn gắn ConfigMap crashy-config ở /config")
    elif (vol.get("configMap") or {}).get("items"):
        bad.append("volume config đặt items (remap key) trong Deployment: sửa key trong ConfigMap thay vì vậy")
    if not rollout_done(crashy): bad.append(f"Deployment crashy chưa 1/1 Available (available {(crashy.get('status') or {}).get('availableReplicas', 0)})")
    else:
        cp_, err = current_pod(crashy)
        run_ = (cst(cp_, "containerStatuses", "crashy").get("state") or {}).get("running") or {}
        st = ts(run_.get("startedAt"))
        if cp_ is None: bad.append(err)
        elif st is None or time.time() - st < 5: bad.append("container crashy chưa chạy ổn định (≥ 5 giây) trong Pod hiện tại")
if cm is None: bad.append("chưa có ConfigMap crashy-config")
elif not ((cm.get("data") or {}).get("app.conf") or "").strip(): bad.append("ConfigMap crashy-config chưa có key app.conf (đang có: " + ", ".join(sorted(cm.get("data") or {}))[:40] + ")")
v, err = answer("CRASH_EXIT")
if err: bad.append(err)
elif want_exit is not None and v.strip() != str(want_exit): bad.append(f"CRASH_EXIT={v} chưa đúng mã thoát của container crashy")
dbg = kj("-n", NS, "get", "pod", "crashy-debug")
if dbg is None or dbg["metadata"].get("deletionTimestamp"): bad.append("chưa có Pod crashy-debug (kubectl debug --copy-to)")
elif crashy is not None:
    ds = dbg["spec"]
    dc = by_name(ds.get("containers"), "crashy") or {}
    tc = by_name(crashy["spec"]["template"]["spec"].get("containers"), "crashy") or {}
    dvol = next((v for v in ds.get("volumes") or [] if (v.get("configMap") or {}).get("name") == "crashy-config"), None)
    if ctrl(dbg): bad.append(f"crashy-debug có controller {ctrl(dbg).get('kind')}: cần Pod trần (bản sao)")
    if not dc: bad.append("crashy-debug không có container crashy")
    else:
        if dc.get("image") not in BUSY: bad.append(f"crashy-debug: container crashy image {dc.get('image')}, cần như Pod crashy")
        if dvol is None or not any(m.get("name") == dvol.get("name") and m.get("mountPath", "").rstrip("/") == "/config" for m in dc.get("volumeMounts") or []):
            bad.append("crashy-debug không gắn ConfigMap crashy-config ở /config như Pod crashy")
        if (dc.get("resources") or {}) != (tc.get("resources") or {}): bad.append("crashy-debug: resources khác Pod crashy (không phải bản sao)")
        if cmdline(dc) == cmdline(tc): bad.append("crashy-debug chạy đúng lệnh của crashy (chưa thay lệnh, sẽ crash như bản gốc)")
        if not (cst(dbg, "containerStatuses", "crashy").get("state") or {}).get("running"): bad.append("container crashy của crashy-debug không chạy")
def read(path):
    try:
        with open(path, errors="replace") as fh: return fh.read()
    except Exception: return None
log = read(f"{home}/drills/d08/crashy.log")
if log is None: bad.append("chưa có ~/drills/d08/crashy.log (log của lần crash)")
elif fatal and fatal not in [l.strip() for l in log.splitlines()]: bad.append("~/drills/d08/crashy.log không có dòng FATAL mà crashy in")
ev = read(f"{home}/drills/d08/events.txt")
if ev is None: bad.append("chưa có ~/drills/d08/events.txt (get events --sort-by)")
else:
    # BackOff phải nêu một Pod crashy-<pod-template-hash>- của một ReplicaSet thật của Deployment crashy (cũ hay hiện tại).
    hashes = set()
    if crashy is not None:
        for r in (kj("-n", NS, "get", "rs", "-l", "app=crashy") or {}).get("items") or []:
            h = (r["metadata"].get("labels") or {}).get("pod-template-hash")
            if h and (ctrl(r) or {}).get("uid") == crashy["metadata"]["uid"]: hashes.add(h)
    pat = re.compile(r"\bcrashy-(" + "|".join(map(re.escape, sorted(hashes))) + r")-[a-z0-9]{5}\b") if hashes else None
    if pat is None: bad.append("không đọc được ReplicaSet của crashy để kiểm events.txt")
    elif not any("BackOff" in l and pat.search(l) for l in ev.splitlines()):
        bad.append("~/drills/d08/events.txt không có sự kiện BackOff của một Pod crashy thật")
say("CRASHY", bad)

# 5. EPHEMERAL
bad = []
if hpod is None: bad.append(hpod_err)
else:
    eph = hpod["spec"].get("ephemeralContainers") or []
    hit = [e for e in eph if e.get("image") in BUSY and e.get("targetContainerName") == "hello"]
    if not hit:
        bad.append("Pod hello hiện tại chưa có ephemeral container busybox:1.37 nhắm --target=hello"
                   + (f" (có {len(eph)} ephemeral khác)" if eph else " (làm sau khi rollout probe: Pod mới không giữ ephemeral)"))
say("EPHEMERAL", bad)

# 6. TOP
bad = []
rc, out, err = run("sudo", "-n", "cat", "/root/.lab/ckad-d08/burner", timeout=15)
burner = out.strip() if rc == 0 else None
if not burner: bad.append("không đọc được bản ghi Pod bận của setup.sh (/root/.lab/ckad-d08/burner): chạy lại begin")
v, err = answer("TOP_CPU_POD")
if err: bad.append(err)
elif burner and v.strip() != burner: bad.append(f"TOP_CPU_POD={v} không phải Pod ngốn CPU nhất trong năm Pod load-*")
pods = (kj("-n", NS, "get", "pod") or {}).get("items")
if pods is None: bad.append("không đọc được Pod ở ckad")
else:
    left = [p["metadata"]["name"] for p in live(pods) if p["metadata"]["name"].startswith("load-")]
    if left: bad.append("còn Pod load-*: " + ", ".join(left)[:60])
say("TOP", bad)

# Cửa sổ đo restartCount: đọc lại sau ít nhất WINDOW giây kể từ lần đọc đầu.
time.sleep(max(0, WINDOW - (time.monotonic() - t0)))
hpod2 = kj("-n", NS, "get", "pod", hpod["metadata"]["name"]) if hpod else None
grpc2 = kj("-n", NS, "get", "pod", "grpc-health") if grpc else None
# Sự kiện Killing "… <container> failed liveness probe" của chính Pod (uid): probe hiện tại đã từng giết container đó
# (probe đổi thì Pod mới, uid mới; sự kiện sống một giờ). Bắt liveness sai mà cửa sổ 15 giây không kịp thấy.
KILLED = re.compile(r"(?:Init container|Container) (\S+) failed liveness probe")
rc, out, err = k("get", "events", "-n", NS, "--field-selector", "reason=Killing", "-o", "json")
evs = (js(rc, out) or {}).get("items")
EV_ERR = None if evs is not None else "không đọc được events (Killing): " + (first(err) or f"mã {rc}")
evs = evs or []
def killed(p, n):
    uid = ((p or {}).get("metadata") or {}).get("uid")
    return sum(e.get("count") or 1 for e in evs if (e.get("involvedObject") or {}).get("uid") == uid
               and (KILLED.search(e.get("message") or "") or [None, None])[1] == n) if uid else 0
def grew(p2, kind, n, key):
    a, b = r0[key], restarts(p2, kind, n)
    return a is None or b is None or b > a

# 1. PROBES
bad = []
if hello is None: bad.append("chưa có Deployment ckad/hello")
else:
    sp, lp, rp = hc.get("startupProbe"), hc.get("livenessProbe"), hc.get("readinessProbe")
    def http_ok(p): return bool(p and p.get("httpGet") and p["httpGet"].get("path") == "/healthz" and port_of(hc, p["httpGet"].get("port")) == 8080)
    if not sp: bad.append("hello chưa có startupProbe")
    else:
        if not http_ok(sp): bad.append("startupProbe cần httpGet /healthz cổng 8080")
        win = sp.get("failureThreshold", 3) * sp.get("periodSeconds", 10)
        if win < 60: bad.append(f"startupProbe chỉ chờ {win} giây (failureThreshold × periodSeconds), cần ≥ 60")
    if not lp: bad.append("hello chưa có livenessProbe")
    elif not http_ok(lp): bad.append("livenessProbe cần httpGet /healthz cổng 8080" + (" (đang tcpSocket)" if lp.get("tcpSocket") else ""))
    if not rp: bad.append("hello chưa có readinessProbe")
    elif not (rp.get("tcpSocket") and port_of(hc, rp["tcpSocket"].get("port")) == 8080):
        bad.append("readinessProbe cần tcpSocket cổng 8080" + (" (đang httpGet)" if rp.get("httpGet") else ""))
    if not rollout_done(hello): bad.append("deploy/hello chưa rollout xong (1/1 Available, cập nhật xong)")
    if hpod is None: bad.append(hpod_err)
    else:
        rc, out, err = k("-n", NS, "get", "pod", hpod["metadata"]["name"], "--no-headers")
        ready = (out.split() + ["", ""])[1]
        if ready != "2/2": bad.append(f"Pod hello READY {ready or first(err)}, cần 2/2")
        if hpod2 is None or grew(hpod2, "containerStatuses", "hello", "hello"):
            bad.append(f"container hello khởi động lại trong {WINDOW} giây đo (restartCount {r0['hello']} → {restarts(hpod2, 'containerStatuses', 'hello')}): probe giết app?")
        elif EV_ERR: bad.append(EV_ERR)
        elif killed(hpod, "hello"): bad.append(f"liveness probe đã giết container hello {killed(hpod, 'hello')} lần trong Pod này (events)")
say("PROBES", bad)

# 2. SIDECAR_PROBE
bad = []
if hello is None: bad.append("chưa có Deployment ckad/hello")
elif ls is None: bad.append("initContainers không còn log-shipper (sidecar native của d02)")
else:
    if ls.get("restartPolicy") != "Always": bad.append("log-shipper không còn restartPolicy: Always (sidecar native)")
    lp = ls.get("livenessProbe") or {}
    ex = " ".join((lp.get("exec") or {}).get("command") or [])
    if not lp: bad.append("log-shipper chưa có livenessProbe")
    elif not lp.get("exec"): bad.append("livenessProbe của log-shipper cần kiểu exec")
    elif not PIDOF.search(ex): bad.append(f"liveness exec cần `pidof tail`, đang `{ex[:30]}`")
    if hpod is None: bad.append(hpod_err)
    else:
        if not (cst(hpod2 or hpod, "initContainerStatuses", "log-shipper").get("state") or {}).get("running"): bad.append("log-shipper không chạy trong Pod hiện tại")
        if hpod2 is None or grew(hpod2, "initContainerStatuses", "log-shipper", "log-shipper"):
            bad.append(f"log-shipper khởi động lại trong {WINDOW} giây đo: liveness exec sai?")
        elif EV_ERR: bad.append(EV_ERR)
        elif killed(hpod, "log-shipper"): bad.append(f"liveness exec đã giết log-shipper {killed(hpod, 'log-shipper')} lần trong Pod này (events)")
say("SIDECAR_PROBE", bad)

# 3. GRPC
bad = []
if grpc is None: bad.append("chưa có Pod grpc-health")
else:
    if ctrl(grpc): bad.append("grpc-health cần là Pod trần")
    gs = grpc["spec"].get("containers") or []
    c = next((x for x in gs if x.get("image") == AGN), None)
    if c is None: bad.append(f"grpc-health không có container image {AGN}")
    else:
        args = (c.get("command") or []) + (c.get("args") or [])
        if "grpc-health-checking" not in args: bad.append("container cần chạy agnhost grpc-health-checking")
        else:
            a = " ".join(args)
            m = re.search(r"--port[= ](\d+)", a)
            if m and m.group(1) != "5000": bad.append(f"grpc-health-checking --port {m.group(1)}, cần 5000")
        for kind in ("readinessProbe", "livenessProbe"):
            p = c.get(kind) or {}
            if not p.get("grpc"): bad.append(f"{kind} cần kiểu grpc" + (" (chưa có)" if not p else ""))
            elif port_of(c, p["grpc"].get("port")) != 5000: bad.append(f"{kind} grpc cổng {p['grpc'].get('port')}, cần 5000")
        if not res_small(c): bad.append("container cần requests và limits ≤ 50m/64Mi")
        n = c.get("name")
        if cond(grpc2 or grpc, "Ready") != "True": bad.append("Pod grpc-health chưa Ready")
        a0, a1 = cst(grpc, "containerStatuses", n).get("restartCount"), cst(grpc2, "containerStatuses", n).get("restartCount")
        if a0 is None or a1 is None or a1 > a0: bad.append(f"container {n} khởi động lại trong {WINDOW} giây đo")
        elif EV_ERR: bad.append(EV_ERR)
        elif killed(grpc, n): bad.append(f"liveness grpc đã giết container {n} {killed(grpc, n)} lần (events)")
say("GRPC", bad)
PY
