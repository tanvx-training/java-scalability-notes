# d14 — dữ kiện của verify d14, đọc từ namespace ckad-speed (một lệnh `get` gom mọi loại object), từ `exec` vào Pod s08, từ
# `auth can-i --as` của SA s09, từ `kubectl explain`, từ kubeconfig của ubuntu (`kubectl config view`), từ
# ~/drills/d14/answers.env, và từ hai tệp setup.sh ghi (đọc bằng `sudo -n cat`): token của s05
# (/root/.lab/ckad-d14/token, không bao giờ in ra) và context ban đầu (/root/.lab/ckad-d14/context: dòng 1 tên, dòng 2
# namespace, có thể rỗng):
#   SPEED_A  s01 Pod busybox:1.37 `sleep 3600`, nhãn tier=tools, Ready; s02 Deployment agnhost 2.67.0 `serve-hostname`,
#            2 replica, rollout xong; s03 Service s02 đúng một cổng 80, targetPort tới cổng serve-hostname đang nghe (9376,
#            số hay tên cổng), selector chọn Pod của s02, EndpointSlice có đúng IP các Pod s02 Ready ở cổng 9376; s04
#            ConfigMap đúng MODE=fast, LEVEL=3; s05 Secret Opaque đúng một key token, giải base64 một lần ra token của
#            setup.sh (mã hai lần thì đỏ có gợi ý)
#   SPEED_B  s06 Job busybox `echo done`, completions 3, parallelism 3, Complete với 3 lần thành công; s07 CronJob
#            busybox, schedule `*/30 * * * *`, suspend true; s08 Pod busybox `envFrom` ConfigMap s04, Ready, `printenv`
#            trong container ra fast, 3; s09 ServiceAccount s09 và Pod s09 (busybox, serviceAccountName s09, Ready); s10
#            ResourceQuota đúng hai giới hạn pods 10, requests.cpu 1
#   SPEED_C  s11 Role s11 đúng một rule get, list trên pods (nhóm core), RoleBinding s11 → Role s11 cho SA s09, và thật:
#            `auth can-i list pods --as=system:serviceaccount:ckad-speed:s09` yes, `delete pods` no; s12 Pod s01 có nhãn
#            checked=yes, annotation owner=exam; s13 Deployment s02 có env MODE=exam, revision ≥ 2, rollout xong
#   CONTEXT  context speed: cluster và user của context ban đầu, namespace ckad-speed; current-context vẫn là context ban
#            đầu (là speed thì gợi ý `kubectl config use-context <ban đầu>`); context ban đầu còn và giữ namespace cũ
#   EXPLAIN  EXPLAIN_TYPE trong answers.env bằng kiểu trong dòng FIELD của `kubectl explain
#            pod.spec.securityContext.runAsUser` (bỏ <>, không phân biệt hoa thường); lời đỏ không in kiểu đúng
#   RES      có Pod trong ckad-speed; mọi container của mọi Pod (kể cả Pod đã xong của Job) và template của s02, s06 có
#            requests 10m/16Mi, limits 50m/32Mi
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, sudo -n). Chỉ đọc; mỗi lệnh có timeout. Pod
# đang kết thúc không được tính.
python3 - "$HOME" <<'PY'
import base64, binascii, sys
#@prelude
home = sys.argv[1]
NS = "ckad-speed"
BUSY = ("busybox:1.37", "docker.io/library/busybox:1.37")
AGN = ("registry.k8s.io/e2e-test-images/agnhost:2.67.0",)
PORT = 9376  # cổng agnhost serve-hostname nghe mặc định (đo trên lab)
WANT_RES = {"requests": {"cpu": 10, "memory": 16 * 2**20}, "limits": {"cpu": 50, "memory": 32 * 2**20}}
ans = load_answers(f"{home}/drills/d14/answers.env")

def live(o): return o is not None and not o["metadata"].get("deletionTimestamp")
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def labels(o): return (o or {}).get("metadata", {}).get("labels") or {}
def ctrs(spec): return (spec or {}).get("containers") or []
def b64(s):
    try: return base64.b64decode(s, validate=True).decode()
    except (binascii.Error, UnicodeDecodeError, ValueError): return None
def res_ok(c):
    r = c.get("resources") or {}
    for part, want in WANT_RES.items():
        got = r.get(part) or {}
        if cpu_m(got.get("cpu")) != want["cpu"] or mem_b(got.get("memory")) != want["memory"]: return False
    return True
def rolled(d):
    st, want = d.get("status") or {}, (d.get("spec") or {}).get("replicas", 1)
    return (st.get("observedGeneration", 0) >= d["metadata"].get("generation", 0) and st.get("updatedReplicas", 0) == want
            and st.get("replicas", 0) == want and st.get("availableReplicas", 0) == want)

# Dữ kiện chung: một lệnh get cho mọi loại object của namespace.
ns_obj = kj("get", "ns", NS)
lst = kj("-n", NS, "get", "pods,deployments,services,endpointslices,configmaps,secrets,jobs,cronjobs,serviceaccounts,"
         "resourcequotas,roles,rolebindings")
items = (lst or {}).get("items")
NO_NS = "chưa có namespace ckad-speed (chạy lại ./labs/lab begin ckad d14)"
NO_READ = "không đọc được object trong ckad-speed (kubectl lỗi hay hết giờ): chạy lại verify"
def obj(kind, name):
    o = next((x for x in items or [] if x.get("kind") == kind and x["metadata"]["name"] == name), None)
    return o if live(o) else None
pods = [p for p in items or [] if p.get("kind") == "Pod" and live(p)]

def check_pod(bad, q, name, images, cmd):
    p = obj("Pod", name)
    if p is None: bad.append(f"{q}: chưa có Pod {name}"); return None
    cs = ctrs(p.get("spec"))
    if len(cs) != 1: bad.append(f"{q}: Pod {name} cần đúng một container (đang {len(cs)})"); return p
    if cs[0].get("image") not in images: bad.append(f"{q}: Pod {name} cần image {images[0]} (đang {cs[0].get('image')})")
    if cmd not in cmdline(cs[0]): bad.append(f"{q}: lệnh của Pod {name} cần {cmd} (đang {cmdline(cs[0])[:30] or 'trống'})")
    if cond(p, "Ready") != "True": bad.append(f"{q}: Pod {name} chưa Ready (phase {(p.get('status') or {}).get('phase')})")
    return p

def ns_guard(bad):
    if ns_obj is None: bad.append(NO_NS); return False
    if items is None: bad.append(NO_READ); return False
    return True

# 1. SPEED_A: s01–s05
bad = []
if ns_guard(bad):
    s01 = check_pod(bad, "s01", "s01", BUSY, "sleep 3600")
    if s01 is not None and labels(s01).get("tier") != "tools": bad.append("s01: Pod s01 thiếu nhãn tier=tools")
    d = obj("Deployment", "s02")
    s02_pods = []
    if d is None: bad.append("s02: chưa có Deployment s02")
    else:
        sp = d.get("spec") or {}
        cs = ctrs((sp.get("template") or {}).get("spec"))
        if sp.get("replicas", 1) != 2: bad.append(f"s02: Deployment s02 cần 2 replica (đang {sp.get('replicas', 1)})")
        if len(cs) != 1 or cs[0].get("image") not in AGN: bad.append(f"s02: Deployment s02 cần một container image {AGN[0]}")
        elif "serve-hostname" not in cmdline(cs[0]): bad.append("s02: container của s02 cần chạy serve-hostname")
        if not rolled(d):
            st = d.get("status") or {}
            bad.append(f"s02: rollout của s02 chưa xong (available {st.get('availableReplicas', 0)}/{sp.get('replicas', 1)})")
        sel = (sp.get("selector") or {}).get("matchLabels") or {}
        s02_pods = [p for p in pods if sel and all(labels(p).get(a) == b for a, b in sel.items())]
    # s03: Service s02
    svc, n0 = obj("Service", "s02"), len(bad)
    if svc is None: bad.append("s03: chưa có Service s02 (expose Deployment s02)")
    else:
        sp = svc.get("spec") or {}
        ports, sel = sp.get("ports") or [], sp.get("selector") or {}
        if len(ports) != 1 or ports[0].get("port") != 80: bad.append(f"s03: Service s02 cần đúng một cổng 80 (đang {','.join(str(p.get('port')) for p in ports) or 'không có'})")
        else:
            tp = ports[0].get("targetPort")
            named = {pp.get("name"): pp.get("containerPort") for p in s02_pods[:1] for c in ctrs(p.get("spec")) for pp in c.get("ports") or [] if pp.get("name")}
            if not (tp in (PORT, str(PORT)) or (isinstance(tp, str) and named.get(tp) == PORT)):
                bad.append(f"s03: Service s02: targetPort {tp} không tới cổng serve-hostname đang nghe (k logs deploy/s02)")
        hit = [p for p in s02_pods if sel and all(labels(p).get(a) == b for a, b in sel.items())]
        if not sel or not s02_pods or len(hit) != len(s02_pods): bad.append("s03: selector của Service s02 cần chọn đúng các Pod của Deployment s02")
        elif len(bad) == n0:
            sl = [e for e in items if e.get("kind") == "EndpointSlice" and labels(e).get("kubernetes.io/service-name") == "s02"]
            ips = {a for s in sl for e in s.get("endpoints") or [] if (e.get("conditions") or {}).get("ready") is not False for a in e.get("addresses") or []}
            want = {(p.get("status") or {}).get("podIP") for p in s02_pods if cond(p, "Ready") == "True"}
            eports = {p.get("port") for s in sl for p in s.get("ports") or []}
            if not want or ips != want: bad.append(f"s03: endpoints của s02 có {len(ips)} địa chỉ, cần đúng IP {len(want)} Pod s02 Ready")
            elif eports != {PORT}: bad.append(f"s03: endpoints của s02 ở cổng {','.join(str(x) for x in sorted(eports, key=str))}, chưa phải cổng serve-hostname")
    cm = obj("ConfigMap", "s04")
    if cm is None: bad.append("s04: chưa có ConfigMap s04")
    elif (cm.get("data") or {}) != {"MODE": "fast", "LEVEL": "3"}:
        bad.append(f"s04: ConfigMap s04 cần đúng MODE=fast, LEVEL=3 (đang khoá {','.join(sorted(cm.get('data') or {})) or 'trống'})")
    sec = obj("Secret", "s05")
    if sec is None: bad.append("s05: chưa có Secret s05")
    else:
        rc, tok, _ = run("sudo", "-n", "cat", "/root/.lab/ckad-d14/token", timeout=15)
        data = sec.get("data") or {}
        if sec.get("type") != "Opaque": bad.append(f"s05: Secret s05 cần type Opaque (generic), đang {sec.get('type')}")
        if sorted(data) != ["token"]: bad.append(f"s05: Secret s05 cần đúng một key token (đang {','.join(sorted(data)) or 'trống'})")
        elif rc != 0 or not tok: bad.append("s05: không đọc được token của setup.sh (sudo -n cat /root/.lab/ckad-d14/token): chạy lại begin")
        else:
            got = b64(data["token"])
            if got == tok: pass
            elif got is not None and b64(got) == tok: bad.append("s05: token bị mã base64 hai lần: --from-literal nhận chuỗi thô")
            else: bad.append("s05: token chưa khớp giá trị trong ~/ckad/d14/README.txt")
say("SPEED_A", bad)

# 2. SPEED_B: s06–s10
bad = []
if ns_guard(bad):
    job = obj("Job", "s06")
    if job is None: bad.append("s06: chưa có Job s06")
    else:
        sp = job.get("spec") or {}
        cs = ctrs(((sp.get("template") or {}).get("spec")))
        if sp.get("completions") != 3 or sp.get("parallelism") != 3:
            bad.append(f"s06: Job s06 cần completions 3 và parallelism 3 (đang {sp.get('completions')}/{sp.get('parallelism')})")
        if len(cs) != 1 or cs[0].get("image") not in BUSY: bad.append(f"s06: Job s06 cần một container image {BUSY[0]}")
        elif "echo done" not in cmdline(cs[0]): bad.append(f"s06: lệnh của Job s06 cần echo done (đang {cmdline(cs[0])[:30] or 'trống'})")
        st = job.get("status") or {}
        if cond(job, "Complete") != "True" or st.get("succeeded", 0) != 3:
            bad.append(f"s06: Job s06 chưa Complete (succeeded {st.get('succeeded', 0)}/3; k describe job s06)")
    cj = obj("CronJob", "s07")
    if cj is None: bad.append("s07: chưa có CronJob s07")
    else:
        sp = cj.get("spec") or {}
        cs = ctrs((((sp.get("jobTemplate") or {}).get("spec") or {}).get("template") or {}).get("spec"))
        if sp.get("schedule") != "*/30 * * * *": bad.append(f"s07: CronJob s07 cần schedule */30 * * * * (đang {sp.get('schedule')})")
        if sp.get("suspend") is not True: bad.append("s07: CronJob s07 cần suspend: true (k patch)")
        if len(cs) != 1 or cs[0].get("image") not in BUSY: bad.append(f"s07: CronJob s07 cần một container image {BUSY[0]}")
    s08 = check_pod(bad, "s08", "s08", BUSY, "sleep 3600")
    if s08 is not None:
        c = (ctrs(s08.get("spec")) or [{}])[0]
        if not any((e.get("configMapRef") or {}).get("name") == "s04" for e in c.get("envFrom") or []):
            bad.append("s08: Pod s08 cần envFrom configMapRef s04")
        elif cond(s08, "Ready") == "True":
            rc, out, err = k("-n", NS, "exec", "s08", "--", "printenv", "MODE", "LEVEL", timeout=20)
            if rc != 0 or out.split() != ["fast", "3"]: bad.append("s08: printenv MODE LEVEL trong s08 chưa ra fast, 3")
    if obj("ServiceAccount", "s09") is None: bad.append("s09: chưa có ServiceAccount s09")
    s09 = check_pod(bad, "s09", "s09", BUSY, "sleep 3600")
    if s09 is not None and (s09.get("spec") or {}).get("serviceAccountName") != "s09":
        bad.append(f"s09: Pod s09 cần serviceAccountName s09 (đang {(s09.get('spec') or {}).get('serviceAccountName')})")
    q = obj("ResourceQuota", "s10")
    if q is None: bad.append("s10: chưa có ResourceQuota s10")
    else:
        hard = (q.get("spec") or {}).get("hard") or {}
        if sorted(hard) != ["pods", "requests.cpu"] or mem_b(hard.get("pods")) != 10 or cpu_m(hard.get("requests.cpu")) != 1000:
            bad.append(f"s10: ResourceQuota s10 cần đúng pods=10, requests.cpu=1 (đang {','.join(f'{a}={b}' for a, b in sorted(hard.items()))[:50] or 'trống'})")
say("SPEED_B", bad)

# 3. SPEED_C: s11–s13
bad = []
if ns_guard(bad):
    role, rb = obj("Role", "s11"), obj("RoleBinding", "s11")
    if role is None: bad.append("s11: chưa có Role s11")
    else:
        rules = role.get("rules") or []
        r0 = rules[0] if len(rules) == 1 else {}
        if not (r0.get("apiGroups") == [""] and r0.get("resources") == ["pods"] and sorted(r0.get("verbs") or []) == ["get", "list"]):
            bad.append("s11: Role s11 cần đúng get, list trên pods (một rule, nhóm core)")
    if rb is None: bad.append("s11: chưa có RoleBinding s11")
    else:
        ref = rb.get("roleRef") or {}
        if ref.get("kind") != "Role" or ref.get("name") != "s11": bad.append(f"s11: RoleBinding s11 cần roleRef Role s11 (đang {ref.get('kind')} {ref.get('name')})")
        if not any(s.get("kind") == "ServiceAccount" and s.get("name") == "s09" and s.get("namespace") == NS for s in rb.get("subjects") or []):
            bad.append("s11: RoleBinding s11 cần subject ServiceAccount ckad-speed:s09")
    who = f"--as=system:serviceaccount:{NS}:s09"
    rc, out, _ = k("auth", "can-i", "list", "pods", "-n", NS, who)
    if out != "yes": bad.append(f"s11: SA s09 chưa list được pods (auth can-i list pods {who})")
    rc, out, _ = k("auth", "can-i", "delete", "pods", "-n", NS, who)
    if out != "no": bad.append("s11: SA s09 xoá được pods: quyền rộng hơn get, list")
    s01 = obj("Pod", "s01")
    if s01 is None: bad.append("s12: chưa có Pod s01")
    else:
        if labels(s01).get("checked") != "yes": bad.append("s12: Pod s01 thiếu nhãn checked=yes")
        if (s01["metadata"].get("annotations") or {}).get("owner") != "exam": bad.append("s12: Pod s01 thiếu annotation owner=exam")
    d = obj("Deployment", "s02")
    if d is None: bad.append("s13: chưa có Deployment s02")
    else:
        cs = ctrs(((d.get("spec") or {}).get("template") or {}).get("spec"))
        if not cs or not any(e.get("name") == "MODE" and e.get("value") == "exam" for e in cs[0].get("env") or []):
            bad.append("s13: Deployment s02 chưa có env MODE=exam (k set env)")
        try: rev = int((d["metadata"].get("annotations") or {}).get("deployment.kubernetes.io/revision", "0"))
        except ValueError: rev = 0
        if rev < 2: bad.append(f"s13: Deployment s02 ở revision {rev}, cần ≥ 2")
        if not rolled(d): bad.append("s13: rollout của s02 chưa xong (k rollout status deploy/s02)")
say("SPEED_C", bad)

# 4. CONTEXT: s14
bad = []
cfg = js(*run("kubectl", "config", "view", "-o", "json", timeout=15)[:2])
rc, rec, _ = run("sudo", "-n", "cat", "/root/.lab/ckad-d14/context", timeout=15)
lines = rec.split("\n") if rc == 0 else []
orig, orig_ns = (lines[0].strip() if lines else ""), (lines[1].strip() if len(lines) > 1 else "")
if cfg is None: bad.append("không đọc được kubeconfig (kubectl config view)")
elif not orig: bad.append("không đọc được context ban đầu setup.sh ghi (/root/.lab/ckad-d14/context): chạy lại begin")
else:
    ctxs = {c.get("name"): c.get("context") or {} for c in cfg.get("contexts") or []}
    cur = cfg.get("current-context")
    # Lời ngắn để cả lệnh gợi ý lọt vào 80 ký tự đầu (assert.sh cắt phần thực tế ở 80 ký tự).
    if cur == "speed": bad.append(f"current-context là speed: kubectl config use-context {orig}")
    elif cur != orig: bad.append(f"current-context là {cur}: kubectl config use-context {orig}")
    o = ctxs.get(orig)
    if o is None: bad.append(f"không còn context {orig} trong kubeconfig")
    elif (o.get("namespace") or "default") != (orig_ns or "default"):
        bad.append(f"namespace bị đổi: kubectl config set-context --current --namespace={orig_ns or 'default'} (context {orig} đang {o.get('namespace')})")
    sp = ctxs.get("speed")
    if sp is None: bad.append("chưa có context speed (kubectl config set-context speed …)")
    elif o is not None:
        if sp.get("cluster") != o.get("cluster"): bad.append(f"context speed: cluster {sp.get('cluster')}, cần cluster của {orig} ({o.get('cluster')})")
        if sp.get("user") != o.get("user"): bad.append(f"context speed: user {sp.get('user')}, cần user của {orig} ({o.get('user')})")
        if sp.get("namespace") != NS: bad.append(f"context speed: namespace {sp.get('namespace')}, cần {NS}")
say("CONTEXT", bad)

# 5. EXPLAIN: s15
bad = []
rc, out, err = k("explain", "pod.spec.securityContext.runAsUser")
m = re.search(r"(?m)^FIELD:\s*runAsUser\s*<([^>]+)>", out) if rc == 0 else None
got = None
if ans is None: bad.append("chưa có ~/drills/d14/answers.env")
elif not ans.get("EXPLAIN_TYPE"): bad.append("answers.env chưa có EXPLAIN_TYPE")
else: got = ans["EXPLAIN_TYPE"]
if m is None: bad.append("không đọc được kiểu từ kubectl explain pod.spec.securityContext.runAsUser")
elif got is not None and got.strip().strip("<>").strip().lower() != m.group(1).strip().lower():
    # Không in kiểu đúng: đó là đáp án. Chỉ nhắc lại giá trị người học ghi.
    bad.append(f"EXPLAIN_TYPE={got[:30]} chưa khớp kiểu kubectl explain in cho runAsUser")
say("EXPLAIN", bad)

# 6. RES: mọi Pod và template của s02, s06
bad = []
if ns_guard(bad):
    if not pods: bad.append("chưa có Pod nào trong ckad-speed")
    nores = sorted({p["metadata"]["name"] for p in pods for c in ctrs(p.get("spec")) + ((p.get("spec") or {}).get("initContainers") or []) if not res_ok(c)})
    if nores: bad.append(f"Pod {', '.join(nores)[:60]} chưa có requests 10m/16Mi, limits 50m/32Mi")
    for kind, name in (("Deployment", "s02"), ("Job", "s06")):
        o = obj(kind, name)
        if o is not None and not all(res_ok(c) for c in ctrs(((o.get("spec") or {}).get("template") or {}).get("spec"))):
            bad.append(f"template của {kind} {name} chưa có requests 10m/16Mi, limits 50m/32Mi")
say("RES", bad)
PY
