# d05 — dữ kiện của verify d05 trong namespace ckad, đọc từ cluster (Deployment, ReplicaSet và ownerReference của chúng, Pod,
# Service, EndpointSlice) và gọi thật hai Service bằng curl tới ClusterIP từ cka-cp:
#   BG       web-blue, web-green 2/2 (nhãn app=web, color=blue|green), Service web chỉ chọn Pod của web-green, EndpointSlice
#            đúng hai Pod đó, 20/20 phản hồi là tên một Pod web-green-
#   CANARY   api-stable 4 Pod (app=api, track=stable), api-canary 1 Pod (app=api, track=canary, API_VERSION=v2), Service api
#            selector đúng {app: api}, 5 endpoint ready, 200 phản hồi đều là Pod của hai Deployment, tỷ lệ canary trong khoảng
#   ROLLING  api-stable maxSurge 1, maxUnavailable 0, không paused; có ReplicaSet gốc (v1, CPU 50m); trong các ReplicaSet dùng
#            image đúng, đúng một cái mang cả API_VERSION=v2 và limit CPU 40m, không cái nào chỉ mang một trong hai
#            (đổi bằng hai lệnh không pause), và nó là ReplicaSet hiện tại (revision), 4/4 Ready
#   STUCK    ReplicaSet tag -missing của api-stable còn đó với 0 replica, không còn Pod của nó; STUCK_READY trong
#            ~/drills/d05/answers.env bằng spec.replicas − maxUnavailable của api-stable (tính từ cluster)
#   SMALL    bốn Deployment dùng agnhost đã ghim, serve-hostname cổng 8080, readinessProbe httpGet / cổng 8080, requests và
#            limits ≤ 50m/64Mi
#   CANARY_RATIO  (chỉ để in) số phản hồi từ api-canary / 200
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, curl). Chỉ đọc; mỗi lệnh có timeout. Pod đang
# kết thúc (deletionTimestamp) không được tính.
python3 - "$HOME" <<'PY'
import json, os, re, subprocess, sys, time
#@prelude
home = sys.argv[1]
IMG = "registry.k8s.io/e2e-test-images/agnhost:2.67.0"
BAD_IMG = IMG + "-missing"
WEB_N, API_N = 20, 200
# Khoảng chấm của tỷ lệ canary (1 Pod trên 5, kỳ vọng 20%). kube-proxy iptables chọn endpoint ngẫu nhiên cho mỗi kết nối
# mới: 200 request là Binomial(200, 0.2), độ lệch chuẩn 2.83 điểm %; 8–35% rộng hơn 4 độ lệch chuẩn mỗi phía. Số đo ở
# labs/ckad/README.md (mục d05).
CANARY_LO, CANARY_HI = 0.08, 0.35

def ready(p):
    return (p.get("status") or {}).get("phase") == "Running" and any(
        c.get("type") == "Ready" and c.get("status") == "True" for c in (p.get("status") or {}).get("conditions") or [])
def ctrl(o):
    return next((r for r in o["metadata"].get("ownerReferences") or [] if r.get("controller")), None)
def env_of(c): return {e.get("name"): e.get("value") for e in c.get("env") or []}
def main_ctr(tpl): return ((tpl.get("spec") or {}).get("containers") or [{}])[0]
def intstr(v, total, up):
    # maxSurge làm tròn lên, maxUnavailable làm tròn xuống (như deployment controller); thiếu thì mặc định 25%.
    v = "25%" if v is None else v
    if isinstance(v, int): return v
    m = re.fullmatch(r"([0-9]+)%", str(v))
    if not m: return int(v) if str(v).isdigit() else None
    x = int(m.group(1)) * total
    return -(-x // 100) if up else x // 100
def curl(ip, port, n):
    out = []
    for _ in range(n):
        for _try in (0, 1):   # một request hết giờ (kube-proxy, CPU bận) được thử lại đúng một lần trước khi tính là lỗi
            rc, o, _ = run("curl", "-s", "--max-time", "2", f"http://{ip}:{port}/", timeout=5)
            if rc == 0: break
        out.append(o.strip() if rc == 0 else "")
    return out

deps = {d["metadata"]["name"]: d for d in (kj("-n", "ckad", "get", "deploy") or {}).get("items") or []}
rss = (kj("-n", "ckad", "get", "rs") or {}).get("items") or []
pods = [p for p in (kj("-n", "ckad", "get", "pod") or {}).get("items") or [] if not p["metadata"].get("deletionTimestamp")]
rs_dep = {}                                   # uid ReplicaSet -> tên Deployment sở hữu nó
for r in rss:
    o = ctrl(r)
    if o and o.get("kind") == "Deployment": rs_dep[r["metadata"]["uid"]] = o.get("name")
def pod_dep(p):
    o = ctrl(p)
    return rs_dep.get(o.get("uid")) if o and o.get("kind") == "ReplicaSet" else None
def pods_of(name): return [p for p in pods if pod_dep(p) == name]
def rss_of(name):
    d = deps.get(name)
    return [r for r in rss if d and (ctrl(r) or {}).get("uid") == d["metadata"]["uid"]]
def matches(sel, p):
    lab = p["metadata"].get("labels") or {}
    return bool(sel) and all(lab.get(a) == b for a, b in sel.items())
def ready_ips(svc):
    ips = set()
    for s in (kj("-n", "ckad", "get", "endpointslice", "-l", f"kubernetes.io/service-name={svc}") or {}).get("items") or []:
        for e in s.get("endpoints") or []:
            if (e.get("conditions") or {}).get("ready"): ips.update(e.get("addresses") or [])
    return ips

def check_dep(bad, name, replicas, labels):
    d = deps.get(name)
    if d is None: bad.append(f"chưa có Deployment {name}"); return []
    sp = d.get("spec") or {}
    tl = ((sp.get("template") or {}).get("metadata") or {}).get("labels") or {}
    ml = (sp.get("selector") or {}).get("matchLabels") or {}
    if sp.get("replicas") != replicas: bad.append(f"{name} replicas {sp.get('replicas')}, cần {replicas}")
    for a, b in labels.items():
        if tl.get(a) != b: bad.append(f"{name}: nhãn Pod {a}={tl.get(a)}, cần {b}")
        if ml.get(a) != b: bad.append(f"{name}: selector thiếu {a}={b}")
    mine = [p for p in pods_of(name) if (p.get("status") or {}).get("phase") not in ("Succeeded", "Failed")]
    nr = sum(1 for p in mine if ready(p))
    if nr != replicas or len(mine) != replicas: bad.append(f"{name} {nr}/{len(mine)} Pod Ready, cần {replicas}/{replicas}")
    return mine

def check_svc(bad, name, want_pods, sel_exact=None):
    s = kj("-n", "ckad", "get", "svc", name)
    if s is None: bad.append(f"chưa có Service {name}"); return None
    sp = s.get("spec") or {}
    sel = sp.get("selector") or {}
    if sel_exact is not None and sel != sel_exact:
        bad.append(f"Service {name} selector {','.join(f'{a}={b}' for a, b in sorted(sel.items())) or 'rỗng'}, cần đúng "
                   + ",".join(f"{a}={b}" for a, b in sorted(sel_exact.items())))
    ports = sp.get("ports") or []
    if not ports or ports[0].get("port") != 8080 or str(ports[0].get("targetPort")) != "8080":
        bad.append(f"Service {name} cần port 8080 → targetPort 8080")
    want = {p["metadata"]["name"] for p in want_pods}
    got = {p["metadata"]["name"] for p in pods if matches(sel, p) and (p.get("status") or {}).get("phase") not in ("Succeeded", "Failed")}
    if got != want:
        extra = sorted(got - want)
        bad.append(f"Service {name} chọn " + (f"cả Pod của {'/'.join(sorted({pod_dep(p) or '?' for p in pods if p['metadata']['name'] in extra}))}"
                                             if extra else "thiếu Pod cần chọn"))
    ips = ready_ips(name)
    wips = {(p.get("status") or {}).get("podIP") for p in want_pods if ready(p)}
    if ips != wips: bad.append(f"Service {name}: {len(ips)} endpoint ready, cần đúng {len(wips)} Pod")
    return sp

def wait_serving(ip, port):
    end = time.monotonic() + 60
    while time.monotonic() < end:
        if curl(ip, port, 1)[0]: return True
        time.sleep(2)
    return False

# 1. BG
bad = []
blue = check_dep(bad, "web-blue", 2, {"app": "web", "color": "blue"})
green = check_dep(bad, "web-green", 2, {"app": "web", "color": "green"})
sp = check_svc(bad, "web", green)
if sp is not None and not bad:
    ip = sp.get("clusterIP")
    names = {p["metadata"]["name"] for p in green}
    wait_serving(ip, 8080)
    got = curl(ip, 8080, WEB_N)
    ok = sum(1 for g in got if g.startswith("web-green-") and g in names)
    if ok != WEB_N: bad.append(f"{ok}/{WEB_N} phản hồi từ Pod web-green- (khác: {', '.join(sorted({g or 'lỗi' for g in got if g not in names}))[:50]})")
say("BG", bad)

# 2. CANARY
bad = []
stable = check_dep(bad, "api-stable", 4, {"app": "api", "track": "stable"})
canary = check_dep(bad, "api-canary", 1, {"app": "api", "track": "canary"})
cd = deps.get("api-canary")
if cd is not None and env_of(main_ctr(cd["spec"]["template"])).get("API_VERSION") != "v2": bad.append("api-canary chưa có env API_VERSION=v2")
sp = check_svc(bad, "api", stable + canary, {"app": "api"})
ratio = None
if sp is not None and not bad:
    ip = sp.get("clusterIP")
    sn = {p["metadata"]["name"] for p in stable}
    cn = {p["metadata"]["name"] for p in canary}
    wait_serving(ip, 8080)
    got = curl(ip, 8080, API_N)
    c = sum(1 for g in got if g in cn)
    other = [g for g in got if g not in cn and g not in sn]
    ratio = c / API_N
    if other: bad.append(f"{len(other)}/{API_N} phản hồi không từ api-stable/api-canary")
    if not CANARY_LO <= ratio <= CANARY_HI:
        bad.append(f"tỷ lệ canary {c}/{API_N} = {ratio:.0%}, ngoài khoảng {CANARY_LO:.0%}–{CANARY_HI:.0%}")
say("CANARY", bad)
print("CANARY_RATIO=" + (f"{c}/{API_N}" if ratio is not None else "không đo"))

# 3. ROLLING
bad = []
d = deps.get("api-stable")
if d is None: bad.append("chưa có Deployment api-stable")
else:
    sp = d["spec"]
    st = sp.get("strategy") or {}
    ru = st.get("rollingUpdate") or {}
    n = sp.get("replicas", 1)
    if st.get("type", "RollingUpdate") != "RollingUpdate": bad.append(f"strategy {st.get('type')}, cần RollingUpdate")
    if intstr(ru.get("maxSurge"), n, True) != 1: bad.append(f"maxSurge {ru.get('maxSurge', '25%')}, cần 1")
    if intstr(ru.get("maxUnavailable"), n, False) != 0: bad.append(f"maxUnavailable {ru.get('maxUnavailable', '25%')}, cần 0")
    if sp.get("paused"): bad.append("api-stable vẫn paused: chưa rollout resume")
    good = [r for r in rss_of("api-stable") if main_ctr(r["spec"]["template"]).get("image") == IMG]
    def flags(r):
        c = main_ctr(r["spec"]["template"])
        return env_of(c).get("API_VERSION"), cpu_m(((c.get("resources") or {}).get("limits") or {}).get("cpu"))
    both = [r for r in good if flags(r) == ("v2", 40)]
    half = [r for r in good if (flags(r)[0] == "v2") != (flags(r)[1] == 40)]
    if not any(flags(r) == ("v1", 50) for r in good): bad.append("không còn ReplicaSet gốc của api-stable (API_VERSION=v1, limit CPU 50m)")
    if len(both) != 1: bad.append(f"{len(both)} ReplicaSet mang cả API_VERSION=v2 và limit CPU 40m, cần đúng 1")
    if half: bad.append(f"{len(half)} ReplicaSet chỉ mang một trong hai thay đổi: đổi env và resources mà không pause")
    rev = (d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision")
    cur = [r for r in rss_of("api-stable") if (r["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision") == rev]
    if len(both) == 1 and (len(cur) != 1 or cur[0]["metadata"]["uid"] != both[0]["metadata"]["uid"]):
        bad.append("ReplicaSet hiện tại của api-stable không phải bản v2 + CPU 40m")
    elif len(both) == 1 and (both[0].get("status") or {}).get("readyReplicas", 0) != n:
        bad.append(f"ReplicaSet v2 + CPU 40m có {(both[0].get('status') or {}).get('readyReplicas', 0)}/{n} Pod Ready")
say("ROLLING", bad)

# 4. STUCK
bad = []
if d is None: bad.append("chưa có Deployment api-stable")
else:
    broken = [r for r in rss_of("api-stable") if main_ctr(r["spec"]["template"]).get("image") == BAD_IMG]
    if not broken: bad.append("không có ReplicaSet tag 2.67.0-missing của api-stable: chưa thử set image tag sai")
    elif any((r.get("spec") or {}).get("replicas") != 0 for r in broken): bad.append("ReplicaSet tag sai còn replica: chưa rollout undo")
    bu = {r["metadata"]["uid"] for r in broken}
    if any((ctrl(p) or {}).get("uid") in bu for p in pods): bad.append("còn Pod của ReplicaSet tag sai")
    n = d["spec"].get("replicas", 1)
    mu = intstr(((d["spec"].get("strategy") or {}).get("rollingUpdate") or {}).get("maxUnavailable"), n, False)
    ans = load_answers(f"{home}/drills/d05/answers.env")
    v = (ans or {}).get("STUCK_READY")
    if ans is None: bad.append("chưa có ~/drills/d05/answers.env")
    elif v is None: bad.append("answers.env chưa có STUCK_READY")
    elif mu is None or v != str(n - mu): bad.append(f"STUCK_READY={v} sai (số Pod Ready khi rollout kẹt)")
say("STUCK", bad)

# 5. SMALL
bad = []
for name in ("web-blue", "web-green", "api-stable", "api-canary"):
    d = deps.get(name)
    if d is None: bad.append(f"chưa có {name}"); continue
    tsp = d["spec"]["template"].get("spec") or {}
    for c in (tsp.get("initContainers") or []) + (tsp.get("containers") or []):
        r = c.get("resources") or {}
        req, lim = r.get("requests") or {}, r.get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if c.get("image") != IMG: bad.append(f"{name}/{c.get('name')}: image {str(c.get('image'))[-24:]}, cần agnhost:2.67.0")
        cl = cmdline(c)
        if "serve-hostname" not in cl or not re.search(r"--port[= ]8080\b", cl): bad.append(f"{name}: cần serve-hostname --port 8080")
        if not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > 50 or mb > 64 * 2**20:
            bad.append(f"{name}/{c.get('name')}: cần requests và limits ≤ 50m/64Mi")
    # readinessProbe như đề (t2, t4): httpGet / cổng 8080 trên container chính, để Pod chỉ thành endpoint khi đã nghe.
    hg = (main_ctr(d["spec"]["template"]).get("readinessProbe") or {}).get("httpGet") or {}
    if str(hg.get("port")) != "8080" or (hg.get("path") or "/") != "/": bad.append(f"{name}: cần readinessProbe httpGet / cổng 8080")
say("SMALL", bad)
PY
