# prelude.py — phần Python dùng chung của mọi facts.sh của CKAD (ckad_facts thay dòng `#@prelude` bằng tệp này).
# Không có hằng hay import riêng của buổi nào; hàm đã bị chép lại ở nhiều facts.sh nay chỉ còn một bản ở đây.
import datetime, json, re, subprocess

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
def cmdline(c): return " ".join((c.get("command") or []) + (c.get("args") or []))
def by_name(lst, n): return next((c for c in lst or [] if c.get("name") == n), None)
def ts(s):
    try: return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=datetime.timezone.utc).timestamp()
    except Exception: return None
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
def load_answers(path):
    # answers.env của người học: mỗi dòng KHOÁ=giá-trị; bỏ dòng trống, dòng bắt đầu bằng #, dòng không có `=` (vd. `KHOÁ: v`);
    # cắt khoảng trắng quanh khoá và giá trị, bỏ nháy đơn/kép bao giá trị. Trả dict (rỗng nếu không có dòng hợp lệ nào), None
    # nếu không đọc được tệp. Nơi gọi đòi khoá của mình vô điều kiện: None → "chưa có …/answers.env", thiếu khoá → "chưa có KHOÁ".
    try:
        with open(path) as f: lines = f.read().splitlines()
    except Exception:
        return None
    ans = {}
    for l in lines:
        if "=" in l and not l.lstrip().startswith("#"):
            a, b = l.strip().split("=", 1); ans[a.strip()] = b.strip().strip('"\'')
    return ans
