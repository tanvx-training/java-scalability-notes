# d11 — dữ kiện của verify d11, đọc từ namespace ckad-cfg (ConfigMap, Secret, ResourceQuota, LimitRange, Pod), từ `exec` vào
# cfg-app, từ `create --dry-run=server` (không ghi gì), từ ~/ckad/d11/ (tệp đề), ~/drills/d11/answers.env và mật khẩu
# setup.sh đã sinh (/root/.lab/ckad-d11/password, đọc bằng `sudo -n cat`, không bao giờ in ra):
#   CONFIG   ba tệp đề ~/ckad/d11/{app.properties,db.env,hungry.yaml} còn nguyên (sha256 verify truyền vào); ConfigMap
#            app-config đúng một key app.properties, giá trị khớp từng byte tệp đề (--from-file); app-env đúng các
#            KHOÁ=giá-trị của db.env, theo luật env-file của kubectl (bỏ dòng trống và dòng #); app-flags đúng
#            FEATURE_X=on và immutable: true
#   SECRET   Secret db-cred kiểu Opaque, đúng hai key username, password; giải base64 một lần ra shop và đúng mật khẩu
#            của setup.sh (mã hai lần thì đỏ có gợi ý, không in giá trị)
#   QUOTA    ResourceQuota cfg-quota đúng năm giới hạn requests.cpu 200m, requests.memory 256Mi, limits.cpu 400m,
#            limits.memory 512Mi, pods 4 (không thêm, không thiếu); LimitRange cfg-limits có mục Container với
#            defaultRequest 10m/16Mi, default 50m/32Mi; Pod đang sống trong ckad-cfg đúng hai Pod cfg-app, hungry, và
#            status.used của quota khớp tổng requests/limits và số Pod của chúng (chờ tối đa 30 giây cho controller đếm lại)
#   CFG_APP  Pod cfg-app: một container busybox:1.37, Ready; resources do LimitRange điền (annotation
#            kubernetes.io/limit-ranger nêu cả request và limit, giá trị 10m/16Mi – 50m/32Mi); envFrom Secret db-cred với
#            prefix DB_ và ConfigMap app-env; FEATURE_X qua valueFrom configMapKeyRef app-flags; app-config mount ở
#            /etc/app/app.properties bằng subPath, volume có items; `exec`: env DB_username, DB_password, các khoá của
#            db.env, FEATURE_X đúng giá trị; /etc/app/app.properties là tệp thường (không phải symlink ..data của cả
#            volume) có sha256 bằng tệp đề
#   HUNGRY   `create --dry-run=server` trên chính ~/ckad/d11/hungry.yaml bị cfg-quota từ chối; QUOTA_REJECT trong answers.env
#            là (các) tài nguyên ghi trong lời từ chối thật (requested: <tài nguyên>=…); lời đỏ của QUOTA_REJECT chỉ nhắc lại
#            giá trị người học ghi, không in tên verify suy ra. Các lời đỏ khác của QUOTA và HUNGRY có in tên tài nguyên
#            (vd. requests.memory: "status.used … lệch", "hungry cần requests.memory 32Mi") vì đó là chữ của đề. Pod
#            hungry chạy (Ready), image busybox:1.37, requests.memory đúng 32Mi, limits ≤ 50m/64Mi
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, sudo -n). Chỉ đọc (lệnh ghi duy nhất là
# --dry-run=server); mỗi lệnh có timeout. Pod đang kết thúc không được tính. $1 của python: $HOME; $2: "tên sha256 …".
python3 - "$HOME" "${D11_SUMS:-}" <<'PY'
import base64, binascii, hashlib, os, sys, time
#@prelude
home, sums_arg = sys.argv[1], sys.argv[2]
NS = "ckad-cfg"
D = f"{home}/ckad/d11"
BUSY = ("busybox:1.37", "docker.io/library/busybox:1.37")
FILES = ("app.properties", "db.env", "hungry.yaml")
HARD = {"requests.cpu": "200m", "requests.memory": "256Mi", "limits.cpu": "400m", "limits.memory": "512Mi", "pods": "4"}
LR_REQ, LR_LIM = {"cpu": "10m", "memory": "16Mi"}, {"cpu": "50m", "memory": "32Mi"}
ans = load_answers(f"{home}/drills/d11/answers.env")
sums = dict(zip(sums_arg.split()[0::2], sums_arg.split()[1::2]))

def live(o): return o is not None and not o["metadata"].get("deletionTimestamp")
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def qty(name, v):
    # Số so được của một lượng: cpu tính theo milli-core, còn lại (bộ nhớ, số Pod) theo byte/đơn vị.
    return cpu_m(v) if name.endswith("cpu") else mem_b(v)
def same(name, a, b):
    x, y = qty(name, a), qty(name, b)
    return x is not None and y is not None and abs(x - y) < 1e-6
def b64(s):
    try: return base64.b64decode(s, validate=True).decode()
    except (binascii.Error, UnicodeDecodeError, ValueError): return None
def env_file(text):
    # Luật --from-env-file của kubectl: bỏ khoảng trắng đầu dòng, bỏ dòng trống và dòng bắt đầu bằng #; KHOÁ=giá-trị
    # tách ở dấu = đầu tiên, giá trị giữ nguyên (không bỏ nháy).
    out = {}
    for l in text.splitlines():
        l = l.lstrip()
        if not l or l.startswith("#"): continue
        a, _, b = l.partition("=")
        out[a] = b
    return out

# Tệp đề: sha256 phải khớp bản trong repo (verify truyền vào), rồi mới dùng làm chuẩn.
src, src_bad = {}, []
for f in FILES:
    try: raw = open(f"{D}/{f}", "rb").read()
    except Exception: src_bad.append(f"không có ~/ckad/d11/{f}: chạy lại begin"); continue
    if sums.get(f) != hashlib.sha256(raw).hexdigest(): src_bad.append(f"~/ckad/d11/{f} đã bị sửa (đừng sửa tệp đề): chạy lại begin"); continue
    src[f] = raw
props = src.get("app.properties")
dbenv = env_file(src["db.env"].decode()) if "db.env" in src else None

# 1. CONFIG
bad = [x for x in src_bad if "hungry.yaml" not in x]
cm = kj("-n", NS, "get", "configmap", "app-config")
if cm is None: bad.append("chưa có ConfigMap app-config")
else:
    data, bdata = cm.get("data") or {}, cm.get("binaryData") or {}
    keys = sorted(set(data) | set(bdata))
    if keys != ["app.properties"]: bad.append(f"app-config cần đúng một key app.properties (đang: {', '.join(keys) or 'trống'})")
    elif props is not None:
        v = data["app.properties"].encode() if "app.properties" in data else base64.b64decode(bdata["app.properties"])
        if v != props: bad.append("app-config/app.properties không khớp từng byte ~/ckad/d11/app.properties (tạo bằng --from-file)")
cm = kj("-n", NS, "get", "configmap", "app-env")
if cm is None: bad.append("chưa có ConfigMap app-env")
elif dbenv is not None:
    data = cm.get("data") or {}
    if sorted(data) == ["db.env"]: bad.append("app-env có một key db.env: cần --from-env-file, không phải --from-file")
    elif sorted(data) != sorted(dbenv):
        bad.append(f"app-env cần đúng key {', '.join(sorted(dbenv))} (đang: {', '.join(sorted(data)) or 'trống'})")
    else:
        diff = [x for x in sorted(dbenv) if data[x] != dbenv[x]]
        if diff: bad.append(f"app-env: giá trị {', '.join(diff)} khác db.env")
cm = kj("-n", NS, "get", "configmap", "app-flags")
if cm is None: bad.append("chưa có ConfigMap app-flags")
else:
    if (cm.get("data") or {}) != {"FEATURE_X": "on"} or cm.get("binaryData"): bad.append(f"app-flags cần đúng FEATURE_X=on (đang: {', '.join(f'{a}={b}' for a, b in (cm.get('data') or {}).items()) or 'trống'})")
    if cm.get("immutable") is not True: bad.append("app-flags chưa immutable: true")
say("CONFIG", bad)

# 2. SECRET
bad = []
rc, out, err = run("sudo", "-n", "cat", "/root/.lab/ckad-d11/password", timeout=15)
pw = out.strip() if rc == 0 else ""
if len(pw) != 16: bad.append("không đọc được mật khẩu setup.sh đã sinh (/root/.lab/ckad-d11/password): chạy lại begin")
sec = kj("-n", NS, "get", "secret", "db-cred")
if sec is None: bad.append("chưa có Secret db-cred")
else:
    data = sec.get("data") or {}
    if sec.get("type") != "Opaque": bad.append(f"db-cred cần type Opaque (generic), đang {sec.get('type')}")
    if sorted(data) != ["password", "username"]: bad.append(f"db-cred cần đúng hai key username, password (đang: {', '.join(sorted(data)) or 'trống'})")
    else:
        u, p = b64(data["username"]), b64(data["password"])
        twice = []
        # Mã hai lần thì chỉ báo gợi ý chung (lời ngắn, không in giá trị): create secret và stringData tự mã base64.
        if u != "shop":
            if u is not None and b64(u) == "shop": twice.append("username")
            else: bad.append("username không phải shop")
        if pw and p != pw:
            if p is not None and b64(p) == pw: twice.append("password")
            else: bad.append("password không khớp mật khẩu trong ~/ckad/d11/README.txt")
        if twice: bad.append(f"{', '.join(twice)} bị mã base64 hai lần: đưa chuỗi thô")
say("SECRET", bad)

# 3. QUOTA
bad = []
q = kj("-n", NS, "get", "resourcequota", "cfg-quota")
if q is None: bad.append("chưa có ResourceQuota cfg-quota")
else:
    hard = (q.get("spec") or {}).get("hard") or {}
    miss = [f"{a}={b}" for a, b in HARD.items() if a not in hard or not same(a, hard[a], b)]
    extra = [a for a in hard if a not in HARD]
    if miss: bad.append(f"cfg-quota thiếu hay sai: {', '.join(miss)}")
    if extra: bad.append(f"cfg-quota có giới hạn thừa: {', '.join(extra)}")
lr = kj("-n", NS, "get", "limitrange", "cfg-limits")
if lr is None: bad.append("chưa có LimitRange cfg-limits")
else:
    items = [x for x in (lr.get("spec") or {}).get("limits") or [] if x.get("type") == "Container"]
    def lr_ok(x):
        dr, df = x.get("defaultRequest") or {}, x.get("default") or {}
        return (sorted(dr) == ["cpu", "memory"] and sorted(df) == ["cpu", "memory"]
                and all(same(r, dr[r], LR_REQ[r]) and same(r, df[r], LR_LIM[r]) for r in ("cpu", "memory")))
    if not any(lr_ok(x) for x in items): bad.append("cfg-limits cần mục type Container: defaultRequest cpu 10m, memory 16Mi; default cpu 50m, memory 32Mi")
if q is not None and not bad:
    end = time.monotonic() + 30
    while True:
        pods = [p for p in (kj("-n", NS, "get", "pod") or {}).get("items") or [] if live(p)
                and (p.get("status") or {}).get("phase") not in ("Succeeded", "Failed")]
        names = sorted(p["metadata"]["name"] for p in pods)
        want = {"pods": float(len(pods))}
        for r in ("requests.cpu", "requests.memory", "limits.cpu", "limits.memory"):
            kind, res = r.split(".")
            want[r] = sum(qty(r, ((c.get("resources") or {}).get(kind) or {}).get(res) or "0") or 0
                          for p in pods for c in p["spec"].get("containers") or [])
        used = ((kj("-n", NS, "get", "resourcequota", "cfg-quota") or {}).get("status") or {}).get("used") or {}
        show = lambda r: f"{want[r]:g}m" if r.endswith("cpu") else f"{want[r] / 2**20:g}Mi" if r.endswith("memory") else f"{want[r]:g}"
        off = [f"{r} used {used.get(r, '-')}, Pod cộng lại {show(r)}" for r in want
               if qty(r, used.get(r)) is None or abs(qty(r, used.get(r)) - want[r]) > 1e-6]
        if (names == ["cfg-app", "hungry"] and not off) or time.monotonic() >= end: break
        time.sleep(3)
    if names != ["cfg-app", "hungry"]: bad.append(f"ckad-cfg cần đúng hai Pod cfg-app, hungry (đang: {', '.join(names) or 'không có'})")
    elif off: bad.append("status.used của cfg-quota lệch: " + "; ".join(off)[:120])
say("QUOTA", bad)

# 4. CFG_APP
bad = []
pod = kj("-n", NS, "get", "pod", "cfg-app")
if not live(pod): bad.append("chưa có Pod cfg-app")
else:
    sp = pod["spec"]
    cs = sp.get("containers") or []
    c = cs[0] if len(cs) == 1 else {}
    if len(cs) != 1 or c.get("image") not in BUSY: bad.append("cfg-app cần đúng một container busybox:1.37")
    if cond(pod, "Ready") != "True": bad.append("cfg-app chưa Ready")
    r = c.get("resources") or {}
    ann = (pod["metadata"].get("annotations") or {}).get("kubernetes.io/limit-ranger") or ""
    mr = re.search(r"set: ([^;]*) request for container", ann)
    ml = re.search(r"([^;]*) limit for container", ann)
    filled = bool(mr and ml and all(x in mr.group(1) and x in ml.group(1) for x in ("cpu", "memory")))
    vals = all(same(x, (r.get("requests") or {}).get(x), LR_REQ[x]) and same(x, (r.get("limits") or {}).get(x), LR_LIM[x]) for x in ("cpu", "memory"))
    if c and not filled: bad.append("resources của cfg-app không do LimitRange điền: bỏ resources khỏi manifest")
    elif c and not vals: bad.append("resources của cfg-app khác mặc định của cfg-limits (10m/16Mi – 50m/32Mi)")
    ef = c.get("envFrom") or []
    if not any((e.get("secretRef") or {}).get("name") == "db-cred" and e.get("prefix") == "DB_" for e in ef):
        bad.append("envFrom cần secretRef db-cred với prefix DB_")
    if not any((e.get("configMapRef") or {}).get("name") == "app-env" for e in ef): bad.append("envFrom cần configMapRef app-env")
    fx = by_name(c.get("env"), "FEATURE_X") or {}
    ref = (fx.get("valueFrom") or {}).get("configMapKeyRef") or {}
    if ref.get("name") != "app-flags" or ref.get("key") != "FEATURE_X": bad.append("FEATURE_X cần valueFrom.configMapKeyRef app-flags/FEATURE_X")
    mt = next((v for v in c.get("volumeMounts") or [] if v.get("mountPath", "").rstrip("/") in ("/etc/app/app.properties", "/etc/app")), None)
    vol = by_name(sp.get("volumes"), (mt or {}).get("name")) or {}
    vcm = vol.get("configMap") or {}
    if mt is None: bad.append("chưa mount app-config ở /etc/app/app.properties")
    elif mt.get("mountPath").rstrip("/") == "/etc/app":
        bad.append("app-config mount cả volume vào /etc/app, che cả thư mục: cần subPath")
    elif not mt.get("subPath"):
        bad.append("mount /etc/app/app.properties thiếu subPath (thành thư mục chứa tệp)")
    elif vcm.get("name") != "app-config" or not any(i.get("key") == "app.properties" for i in vcm.get("items") or []):
        bad.append("volume mount ở /etc/app/app.properties cần configMap app-config có items key app.properties")
    if not bad:
        rc, out, err = k("-n", NS, "exec", "cfg-app", "-c", c["name"], "--", "env")
        env = dict(l.split("=", 1) for l in out.splitlines() if "=" in l) if rc == 0 else None
        if env is None: bad.append(f"không exec được vào cfg-app: {first(err)}")
        else:
            if env.get("DB_username") != "shop": bad.append("env DB_username trong cfg-app không phải shop")
            if pw and env.get("DB_password") != pw: bad.append("env DB_password trong cfg-app không khớp mật khẩu của đề (Secret sửa sau khi Pod chạy: tạo lại Pod)")
            if env.get("FEATURE_X") != "on": bad.append("env FEATURE_X trong cfg-app không phải on")
            diff = [x for x in sorted(dbenv or {}) if env.get(x) != dbenv[x]]
            if diff: bad.append(f"env của cfg-app thiếu hay sai {', '.join(diff)} (từ app-env)")
        rc, out, err = k("-n", NS, "exec", "cfg-app", "-c", c["name"], "--", "sh", "-c",
                         "if [ -L /etc/app/app.properties ]; then echo LINK; else sha256sum /etc/app/app.properties; fi; ls -A /etc/app")
        lines = out.splitlines()
        if rc != 0: bad.append(f"không đọc được /etc/app/app.properties trong cfg-app: {first(err or out)}")
        elif lines[:1] == ["LINK"] or "..data" in lines[1:]:
            bad.append("/etc/app/app.properties là symlink ..data (mount cả volume): cần subPath")
        elif props is not None and (lines[0].split() or [""])[0] != hashlib.sha256(props).hexdigest():
            bad.append("/etc/app/app.properties trong cfg-app không khớp từng byte tệp đề")
say("CFG_APP", bad)

# 5. HUNGRY
bad = []
want = None
if "hungry.yaml" not in src:
    bad.append(next((x for x in src_bad if "hungry.yaml" in x), "không có ~/ckad/d11/hungry.yaml"))
else:
    end = time.monotonic() + 20
    while True:
        rc, out, err = k("create", "--dry-run=server", "-f", f"{D}/hungry.yaml", "-o", "name", timeout=40)
        msg = " ".join(l.strip() for l in err.splitlines() if l.strip() and not l.startswith("Warning:"))
        # Quota mới tạo chưa có status: apiserver từ chối "status unknown for quota" vài giây đầu. Chờ controller.
        if "status unknown for quota" not in msg or time.monotonic() >= end: break
        time.sleep(3)
    mq = re.search(r"exceeded quota: ([^,]+), requested: (\S+?), used: ", msg)
    if rc == 0: bad.append("hungry.yaml gốc được nhận: cfg-quota chưa có hay chưa đúng giới hạn")
    elif mq is None: bad.append(f"hungry.yaml bị từ chối bởi lời khác lời của quota: {(err.splitlines() or [''])[-1][:100]}")
    elif mq.group(1) != "cfg-quota": bad.append(f"hungry.yaml bị quota {mq.group(1)} từ chối, đề chỉ có cfg-quota")
    else: want = sorted(x.split("=")[0] for x in mq.group(2).split(","))
if ans is None: bad.append("chưa có ~/drills/d11/answers.env")
elif "QUOTA_REJECT" not in ans: bad.append("answers.env chưa có QUOTA_REJECT")
elif want is not None and sorted(x.strip() for x in ans["QUOTA_REJECT"].split(",") if x.strip()) != want:
    # Không in tên tài nguyên verify suy ra: đó là đáp án. Lời từ chối người học tự đọc khi apply hungry.yaml.
    bad.append(f"QUOTA_REJECT={ans['QUOTA_REJECT'][:30]} chưa đúng tài nguyên sau requested:")
h = kj("-n", NS, "get", "pod", "hungry")
if not live(h): bad.append("chưa có Pod hungry (bản 32Mi)")
else:
    cs = h["spec"].get("containers") or []
    c = cs[0] if len(cs) == 1 else {}
    r = c.get("resources") or {}
    req, lim = r.get("requests") or {}, r.get("limits") or {}
    if len(cs) != 1 or c.get("image") not in BUSY: bad.append("hungry cần đúng một container busybox:1.37 như tệp đề")
    elif not same("memory", req.get("memory"), "32Mi"): bad.append(f"hungry cần requests.memory 32Mi (đang {req.get('memory')})")
    elif (mem_b(lim.get("memory")) or 1e18) > 64 * 2**20 or (cpu_m(lim.get("cpu")) or 1e9) > 50:
        bad.append(f"hungry cần limits ≤ 50m CPU, 64Mi (đang {lim.get('cpu')}, {lim.get('memory')})")
    if cond(h, "Ready") != "True": bad.append("hungry chưa Ready")
say("HUNGRY", bad)
PY
