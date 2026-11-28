# d03 — dữ kiện của verify d03: Job Indexed report-indexed (Complete 3/3, parallelism 2, log từng chỉ số), bằng chứng
# ~/drills/d03/export-once.yaml của Job export-once có ttlSecondsAfterFinished 60 (đối chiếu với Job còn sống, Event của Job
# trong giờ đầu và journal containerd/kubelet của node: Pod export-once-xxxxx thật sự chạy trong khoảng thời gian tệp ghi và
# bị dọn khoảng 60 giây sau khi xong), Job slow hết activeDeadlineSeconds và DEADLINE_REASON khớp reason thật của nó, CronJob
# ckad-cleanup đúng năm trường cấu hình, Job cleanup-manual (còn trên cluster) tạo từ chính CronJob đó, PICK_1..3.
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, ssh tới cka-w1/cka-w2 như CKA s01, sudo
# journalctl). Chỉ đọc; mỗi lệnh có timeout.
python3 - "$HOME" <<'PY'
import datetime, json, os, re, subprocess, sys
home = sys.argv[1]
BUSYBOX = "busybox:1.37"
NODES = ("cka-cp", "cka-w1", "cka-w2")
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
# Bảng đáp án của ba câu chọn workload (mô tả ở t1 của buổi; mỗi câu đúng một đáp án).
PICKS = {"PICK_1": "DaemonSet", "PICK_2": "StatefulSet", "PICK_3": "Job"}
# Reason của condition Failed khi Job vượt activeDeadlineSeconds (đo trên lab, Kubernetes 1.37.2). Verify so DEADLINE_REASON
# với reason đọc từ chính Job slow; hằng này chỉ để báo khi Job slow hỏng vì lý do khác (vd. BackoffLimitExceeded).
DEADLINE = "DeadlineExceeded"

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
def cmdline(c): return " ".join((c.get("command") or []) + (c.get("args") or []))
def cond(o, t):
    return next((c for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t and c.get("status") == "True"), None)
def ts(s):
    try: return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc).timestamp()
    except Exception: return None
def get(kind, name):
    rc, out, err = k("-n", "ckad", "get", kind, name, "-o", "json")
    if rc == 0: return js(rc, out), ""
    return None, ("không có" if "NotFound" in err else "lỗi đọc: " + first(err))
def tmpl_spec(job): return ((job.get("spec") or {}).get("template") or {}).get("spec") or {}
# Mọi container của Pod template: busybox:1.37, requests và limits ≤ 50m/64Mi.
def small(name, spec):
    bad = []
    for c in (spec.get("initContainers") or []) + (spec.get("containers") or []):
        r = c.get("resources") or {}
        req, lim = r.get("requests") or {}, r.get("limits") or {}
        cm, mb = cpu_m(lim.get("cpu")), mem_b(lim.get("memory"))
        if c.get("image") != BUSYBOX: bad.append(f"{name}/{c.get('name')}: image {c.get('image')}, cần {BUSYBOX}")
        if not req.get("cpu") or not req.get("memory") or cm is None or mb is None or cm > 50 or mb > 64 * 2**20:
            bad.append(f"{name}/{c.get('name')}: cần requests và limits ≤ 50m/64Mi")
    return bad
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
def evidence(path, name):
    # Tệp bằng chứng: đúng một Job <name> ở ckad (một tài liệu hay List một phần tử, như `get job -o yaml` in ra).
    if not os.path.isfile(path): return None, f"chưa có {path.replace(home, '~')}"
    try: docs = load_yaml(path)
    except Exception as e: return None, f"không đọc được {os.path.basename(path)}: {str(e)[:50]}"
    jobs = [d for d in docs if isinstance(d, dict) and d.get("kind") == "Job"
            and (d.get("metadata") or {}).get("name") == name and (d.get("metadata") or {}).get("namespace") == "ckad"]
    if len(jobs) != 1: return None, f"{os.path.basename(path)} không chứa đúng một Job {name} của ckad"
    return jobs[0], ""
# Dấu vết nội bộ một Job thật có: uid dạng UUID, nhãn controller-uid của selector và template trùng uid, nhãn job-name đúng tên,
# creationTimestamp ≤ startTime ≤ completionTime, condition Complete. Tệp sửa tay một chỗ uid thì lệch ở đây.
def consistent(job, name):
    bad = []
    md = job.get("metadata") or {}
    uid = md.get("uid") or ""
    if not UUID.fullmatch(uid): bad.append(f"uid '{uid[:40]}' không phải UUID do apiserver cấp")
    sel = ((job.get("spec") or {}).get("selector") or {}).get("matchLabels") or {}
    tl = (((job.get("spec") or {}).get("template") or {}).get("metadata") or {}).get("labels") or {}
    for where, labels in (("selector", sel), ("template", tl)):
        if labels.get("batch.kubernetes.io/controller-uid") != uid: bad.append(f"nhãn controller-uid của {where} khác uid")
    for key in ("batch.kubernetes.io/job-name", "job-name"):
        if tl.get(key) != name: bad.append(f"nhãn {key} của template khác {name}")
    if tl.get("controller-uid") != uid: bad.append("nhãn controller-uid (cũ) của template khác uid")
    st = job.get("status") or {}
    c, s, e = ts(md.get("creationTimestamp")), ts(st.get("startTime")), ts(st.get("completionTime"))
    if not cond(job, "Complete") or (st.get("succeeded") or 0) < 1 or e is None:
        bad.append("trong tệp Job chưa Complete (lưu sau `k wait --for=condition=complete`)")
    elif None in (c, s) or not c <= s <= e: bad.append("creationTimestamp/startTime/completionTime không theo thứ tự")
    return bad
ns = kj("get", "ns", "ckad")
NS_T = ts(((ns or {}).get("metadata") or {}).get("creationTimestamp"))
NOW = datetime.datetime.now(datetime.timezone.utc).timestamp()
events = (kj("-n", "ckad", "get", "events") or {}).get("items")
def job_events(name):
    out = []
    for e in events or []:
        o = e.get("involvedObject") or {}
        if o.get("kind") == "Job" and o.get("name") == name:
            out.append((o.get("uid"), ts(e.get("lastTimestamp") or e.get("firstTimestamp") or (e.get("eventTime") or "")[:19] + "Z"),
                        e.get("reason"), e.get("message") or ""))
    return out
# Journal containerd + kubelet của mọi node (bền qua khởi động lại VM: /var/log/journal; không cần Event, hết hạn sau 1 giờ,
# hay Pod, TTL đã xoá), trong [t0, t1]. Với mỗi Pod <job>-xxxxx của namespace ckad:
#   start  containerd "RunPodSandbox for name:"<pod>" uid:"<pod uid>" namespace:"ckad""
#   done   kubelet "UnmountVolume started … /<pod uid>-kube-api-access…": Pod đã chạy xong (container thoát)
#   gone   kubelet "Cleaned up orphaned pod volumes dir … podUID="<pod uid>"": Pod đã bị xoá khỏi apiserver
# gone - done đo trên cùng đồng hồ của node, nên không phụ thuộc lệch giờ giữa VM và apiserver. Đo trên lab: Job TTL 60 cho
# 59.9–61.7 giây (6 lần), TTL 30 cho 31.8, `k delete job` tay 21.8 giây sau khi xong cho 21.8.
SANDBOX = re.compile(r'RunPodSandbox for name:\\?"([a-z0-9-]+)\\?"\s+uid:\\?"([0-9a-f-]{36})\\?"\s+namespace:\\?"ckad\\?"')
UNMOUNT = re.compile(r'UnmountVolume started for volume .*?/([0-9a-f-]{36})-kube-api-access')
ORPHAN = re.compile(r'Cleaned up orphaned pod volumes dir\\?"\s+podUID=\\?"([0-9a-f-]{36})')
def pod_traces(job, t0, t1):
    pods, errs = [], []
    jc = ["sudo", "-n", "journalctl", "-u", "containerd", "-u", "kubelet", "--no-pager", "-o", "short-unix",
          f"--since=@{int(t0)}", f"--until=@{int(t1) + 1}"]
    for n in NODES:
        cmd = jc if n == "cka-cp" else ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", n, " ".join(jc)]
        rc, out, err = run(*cmd, timeout=40)
        if rc != 0: errs.append(f"{n}: " + first(err)); continue
        start, done, gone = {}, {}, {}
        for line in out.splitlines():
            try: t = float(line.split()[0])
            except (ValueError, IndexError): continue
            m = SANDBOX.search(line)
            if m and "returns sandbox id" not in line and re.fullmatch(re.escape(job) + r"-[a-z0-9]{5}", m.group(1)):
                start.setdefault(m.group(2), (m.group(1), t))
            m = UNMOUNT.search(line)
            if m: done.setdefault(m.group(1), t)
            m = ORPHAN.search(line)
            if m: gone.setdefault(m.group(1), t)
        for uid, (name, t) in start.items():
            pods.append({"node": n, "name": name, "start": t, "done": done.get(uid), "gone": gone.get(uid)})
    return pods, errs

# 1. REPORT: Job report-indexed: completionMode Indexed, completions 3, parallelism 2; Complete, succeeded 3, completedIndexes
# 0-2; Pod template busybox:1.37 với requests/limits nhỏ.
bad = []
rj, err = get("job", "report-indexed")
if rj is None: bad.append(f"Job ckad/report-indexed {err}")
else:
    sp, st = rj["spec"], rj.get("status") or {}
    if sp.get("completionMode") != "Indexed": bad.append(f"completionMode {sp.get('completionMode') or 'NonIndexed'}, cần Indexed")
    if sp.get("completions") != 3: bad.append(f"completions {sp.get('completions')}, cần 3")
    if sp.get("parallelism") != 2: bad.append(f"parallelism {sp.get('parallelism')}, cần 2")
    if not cond(rj, "Complete") or st.get("succeeded") != 3 or st.get("completedIndexes") != "0-2":
        bad.append(f"chưa Complete 3/3 (succeeded {st.get('succeeded', 0)}, completedIndexes {st.get('completedIndexes') or '-'})")
    bad += small("report-indexed", tmpl_spec(rj))
say("REPORT", bad)

# 2. RLOG: lệnh của container in `phần $JOB_COMPLETION_INDEX` (khai triển biến, như t2 yêu cầu); với mỗi chỉ số 0, 1, 2 có
# một Pod Succeeded của chính Job này (ownerReference uid, annotation job-completion-index) và log của Pod đó có `phần <chỉ số>`.
# Chỉ có số trong hostname (report-indexed-<i>) hay chữ JOB_COMPLETION_INDEX không có `$` thì đỏ.
bad = []
if rj is None: bad.append(f"Job ckad/report-indexed {err}")
else:
    cs = tmpl_spec(rj).get("containers") or [{}]
    if not re.search(r"phần \$\{?JOB_COMPLETION_INDEX\b", cmdline(cs[0])): bad.append("lệnh của container không in `phần $JOB_COMPLETION_INDEX`")
    pods = (kj("-n", "ckad", "get", "pod", "-l", "batch.kubernetes.io/job-name=report-indexed") or {}).get("items") or []
    mine = [p for p in pods if any(o.get("uid") == rj["metadata"]["uid"] for o in p["metadata"].get("ownerReferences") or [])]
    for i in range(3):
        ps = [p for p in mine if p["metadata"].get("annotations", {}).get("batch.kubernetes.io/job-completion-index") == str(i)
              and (p.get("status") or {}).get("phase") == "Succeeded"]
        if not ps: bad.append(f"không có Pod Succeeded cho chỉ số {i}"); continue
        rc, out, e2 = k("-n", "ckad", "logs", ps[0]["metadata"]["name"], "-c", cs[0].get("name", ""))
        if rc != 0: bad.append(f"không đọc được log chỉ số {i}: " + first(e2)[:50])
        elif not re.search(rf"phần {i}(?![0-9])", out): bad.append(f"log của Pod chỉ số {i} không có 'phần {i}': '{first(out)[:40]}'")
say("RLOG", bad)

# 3. EXPORT: ~/drills/d03/export-once.yaml là Job export-once thật đã Complete, ttlSecondsAfterFinished 60. Đối chiếu:
#  - dấu vết nội bộ (consistent), creationTimestamp sau khi có namespace ckad và không ở tương lai;
#  - Job export-once còn trên cluster thì phải có TTL 60 (cùng uid thì chính là nó);
#  - Event của Job export-once trong khoảng thời gian của tệp (còn trong giờ đầu) phải mang đúng uid của tệp;
#  - journal của một node có Pod export-once-xxxxx (namespace ckad) mở sandbox trong [creation − 60 s, completion + 60 s]
#    (60 giây cho lệch đồng hồ giữa VM và apiserver) và, nếu Job đã mất, Pod đó bị xoá 55–90 giây sau khi chạy xong: dấu
#    vết của TTL 60. Giới hạn: Job chạy không TTL rồi bị `k delete job` tay đúng khoảng 60 giây sau khi xong thì không phân
#    biệt được (không có audit log; kube-controller-manager không ghi gì khi TTL xoá Job).
bad = []
path = f"{home}/drills/d03/export-once.yaml"
ej, err = evidence(path, "export-once")
if ej is None: bad.append(err)
else:
    if (ej.get("spec") or {}).get("ttlSecondsAfterFinished") != 60:
        bad.append(f"ttlSecondsAfterFinished trong tệp {(ej.get('spec') or {}).get('ttlSecondsAfterFinished')}, cần 60")
    bad += consistent(ej, "export-once")
    md, st = ej.get("metadata") or {}, ej.get("status") or {}
    c, e = ts(md.get("creationTimestamp")), ts(st.get("completionTime"))
    if c is not None and NS_T is not None and not NS_T <= c <= NOW + 60:
        bad.append("creationTimestamp trong tệp không nằm giữa lúc tạo namespace ckad và bây giờ")
    live, lerr = get("job", "export-once")
    if live is not None and (live.get("spec") or {}).get("ttlSecondsAfterFinished") != 60:
        bad.append("Job export-once đang có trên cluster không có ttlSecondsAfterFinished 60")
    elif live is None and lerr != "không có": bad.append(f"Job export-once {lerr}")
    if not bad and c is not None and e is not None:
        if live is not None and live["metadata"]["uid"] == md.get("uid") and live.get("status", {}).get("completionTime") != st.get("completionTime"):
            bad.append("tệp và Job còn trên cluster cùng uid mà khác completionTime: tệp đã bị sửa")
        win = [ev for ev in job_events("export-once") if ev[1] is not None and c - 5 <= ev[1] <= e + 5]
        if win and md.get("uid") not in {ev[0] for ev in win}:
            bad.append("uid trong tệp khác uid của Job export-once mà Event ghi lại cùng lúc: tệp đã bị sửa")
        traces, errs = pod_traces("export-once", c - 60, e + 240)
        ran = [p for p in traces if c - 60 <= p["start"] <= e + 60]
        if not ran:
            bad.append("journal của node không có Pod export-once-xxxxx nào chạy trong khoảng thời gian tệp ghi"
                       + (" (" + "; ".join(errs)[:60] + ")" if errs else ""))
        elif live is None or live["metadata"]["uid"] != md.get("uid"):
            gaps = [p["gone"] - p["done"] for p in ran if p["done"] is not None and p["gone"] is not None]
            if not any(55 <= g <= 90 for g in gaps):
                bad.append("Pod export-once không bị dọn khoảng 60 giây sau khi xong (journal: "
                           + (", ".join(f"{g:.0f} giây" for g in gaps) or "chưa thấy bị dọn") + "): không phải TTL 60")
say("EXPORT", bad)

# 4. DEADLINE: Job slow: activeDeadlineSeconds 20, lệnh có `sleep 60`; Failed vì hết hạn (reason đọc từ condition Failed của
# chính Job), không còn Pod chạy; DEADLINE_REASON trong answers.env khớp reason đó. Không có Job slow thì đỏ (ghi tay không đủ).
bad = []
ans = {}
try:
    for l in open(f"{home}/drills/d03/answers.env"):
        if "=" in l and not l.lstrip().startswith("#"):
            a, b = l.strip().split("=", 1); ans[a.strip()] = b.strip().strip('"\'')
except Exception: pass
sj, err = get("job", "slow")
if sj is None: bad.append(f"Job ckad/slow {err}: chưa làm tình huống hỏng")
else:
    sp, st = sj["spec"], sj.get("status") or {}
    if sp.get("activeDeadlineSeconds") != 20: bad.append(f"activeDeadlineSeconds {sp.get('activeDeadlineSeconds')}, cần 20")
    cs = tmpl_spec(sj).get("containers") or [{}]
    if not re.search(r"\bsleep\s+60\b", cmdline(cs[0])): bad.append("lệnh của slow không có `sleep 60`")
    if sp.get("ttlSecondsAfterFinished") is not None: bad.append("Job slow có ttlSecondsAfterFinished: sẽ bị dọn, bỏ trường này")
    f = cond(sj, "Failed")
    real = (f or {}).get("reason")
    if f is None: bad.append("Job slow chưa Failed" + (" (đang chạy)" if st.get("active") else ""))
    elif real != DEADLINE: bad.append(f"Job slow Failed vì {real}, không phải vì hết activeDeadlineSeconds")
    if st.get("active"): bad.append(f"Job slow còn {st.get('active')} Pod chạy")
    bad += small("slow", tmpl_spec(sj))
    v = ans.get("DEADLINE_REASON")
    if not ans: bad.append("chưa có ~/drills/d03/answers.env")
    elif v is None: bad.append("answers.env chưa có DEADLINE_REASON")
    elif real and v != real: bad.append(f"DEADLINE_REASON={v} khác reason thật của Job slow")
say("DEADLINE", bad)

# 5. CRON: CronJob ckad-cleanup: schedule */10 * * * *, concurrencyPolicy Replace, suspend true, history 1/1; Pod template
# busybox:1.37 với requests/limits nhỏ.
bad = []
cj, err = get("cronjob", "ckad-cleanup")
if cj is None: bad.append(f"CronJob ckad/ckad-cleanup {err}")
else:
    sp = cj["spec"]
    want = (("schedule", "*/10 * * * *"), ("concurrencyPolicy", "Replace"), ("suspend", True),
            ("successfulJobsHistoryLimit", 1), ("failedJobsHistoryLimit", 1))
    for f, w in want:
        if sp.get(f) != w: bad.append(f"{f} {json.dumps(sp.get(f), ensure_ascii=False)}, cần {json.dumps(w, ensure_ascii=False)}")
    bad += small("ckad-cleanup", ((sp.get("jobTemplate") or {}).get("spec") or {}).get("template", {}).get("spec") or {})
say("CRON", bad)

# 6. MANUAL: Job cleanup-manual (trên cluster) tạo bằng `create job --from=cronjob/ckad-cleanup`: ownerReference tới đúng
# CronJob đang có (uid), annotation cronjob.kubernetes.io/instantiate=manual, cùng Pod template với CronJob, Complete. Job đã
# mất (history 1 của CronJob xoá Job tay cũ khi có Job mới hơn thành công) thì đỏ: tạo lại, không chấm tệp.
bad = []
mj, merr = get("job", "cleanup-manual")
src = "Job"
if mj is None:
    bad.append(f"Job ckad/cleanup-manual {merr}" + (": tạo bằng create job --from (Job tay mới hơn của CronJob xoá nó khỏi history 1)" if merr == "không có" else ""))
elif cj is None: bad.append("chưa có CronJob ckad-cleanup để đối chiếu")
else:
    own = [o for o in mj["metadata"].get("ownerReferences") or [] if o.get("kind") == "CronJob"]
    if not any(o.get("name") == "ckad-cleanup" and o.get("uid") == cj["metadata"]["uid"] for o in own):
        bad.append(f"{src}: không có ownerReference tới CronJob ckad-cleanup hiện tại (cần create job --from)")
    if (mj["metadata"].get("annotations") or {}).get("cronjob.kubernetes.io/instantiate") != "manual":
        bad.append(f"{src}: thiếu annotation cronjob.kubernetes.io/instantiate=manual")
    jt = ((cj["spec"].get("jobTemplate") or {}).get("spec") or {}).get("template", {}).get("spec") or {}
    if [cmdline(c) for c in tmpl_spec(mj).get("containers") or []] != [cmdline(c) for c in jt.get("containers") or []]:
        bad.append(f"{src}: lệnh container khác jobTemplate của CronJob")
    if not cond(mj, "Complete"): bad.append("Job cleanup-manual chưa Complete")
say("MANUAL", bad)

# 7. PICK: PICK_1..3 trong answers.env đúng bảng (không phân biệt hoa thường).
bad = []
if not ans: bad.append("chưa có ~/drills/d03/answers.env")
else:
    for key, w in PICKS.items():
        v = ans.get(key)
        if v is None: bad.append(f"answers.env chưa có {key}")
        elif v.strip().lower() != w.lower(): bad.append(f"{key}={v} chưa đúng")
say("PICK", bad)
PY
