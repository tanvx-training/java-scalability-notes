# ckad — dữ kiện "trạng thái gốc còn khoẻ" (gốc = cluster CKA sau s42, mốc st8-upgraded), dùng chung cho check.sh của d01 và
# verify.sh của d01–d04 (gọi qua $SESSION_DIR/../d01/files/base-facts.sh, không chép lại). In ba khoá, mỗi khoá `đạt` hoặc
# lý do ≤ 170 ký tự:
#   BASE_NODES  ba node cka-cp, cka-w1, cka-w2 Ready, kubelet v1.37.x
#   BASE_SHOP   release shop (namespace shop) deployed, mọi Deployment của shop có ≥ 1 replica và đủ Pod Available (bằng
#               replicas; Deployment có HPA: bằng minReplicas, vì Pod HPA vừa thêm chưa kịp Available), postgres-0 Ready
#   BASE_CRDS   các CRD có từ CKA s39 có mặt và Established: shopfeatures.shop.example.com và sáu CRD của cert-manager
# Chạy trên cka-cp bằng user ubuntu (kubectl, helm, python3). Chỉ đọc; mỗi lệnh có timeout.
python3 - <<'PY'
import json, subprocess
NODES = ("cka-cp", "cka-w1", "cka-w2")
CRDS = ("shopfeatures.shop.example.com", "certificates.cert-manager.io", "certificaterequests.cert-manager.io",
        "issuers.cert-manager.io", "clusterissuers.cert-manager.io", "orders.acme.cert-manager.io",
        "challenges.acme.cert-manager.io")

def run(*args, timeout=30):
    try:
        p = subprocess.run(args, capture_output=True, timeout=timeout)
        return p.returncode, p.stdout.decode(errors="replace")
    except Exception:
        return 99, ""
def js(rc, out):
    try: return json.loads(out) if rc == 0 else None
    except Exception: return None
def kj(*a): return js(*run("kubectl", "--request-timeout=10s", *a, "-o", "json"))
def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def say(key, bad): print(f"{key}=" + ("; ".join(bad)[:170] or "đạt"))

# BASE_NODES
bad = []
items = (kj("get", "node") or {}).get("items")
if items is None: bad.append("không đọc được node")
else:
    got = {n["metadata"]["name"]: n for n in items}
    if sorted(got) != sorted(NODES): bad.append("node: " + (", ".join(sorted(got)) or "không có"))
    for name in NODES:
        n = got.get(name)
        if n is None: continue
        v = n["status"]["nodeInfo"]["kubeletVersion"]
        if not v.startswith("v1.37."): bad.append(f"{name} {v}")
        if cond(n, "Ready") != "True": bad.append(f"{name} chưa Ready")
say("BASE_NODES", bad)

# BASE_SHOP
bad = []
rc, out = run("helm", "list", "-n", "shop", "-o", "json")
rel = next((r for r in js(rc, out) or [] if r.get("name") == "shop"), None)
if rel is None: bad.append("chưa có release shop")
elif rel.get("status") != "deployed": bad.append(f"release shop {rel.get('status')}")
deps = (kj("-n", "shop", "get", "deploy") or {}).get("items")
if not deps: bad.append("không đọc được Deployment của shop")
# HPA của shop (catalog) nâng replicas lúc tải cao (đo: ngay sau khi VM bật lại, 2→3); Pod HPA vừa thêm chưa kịp Available.
# Deployment có HPA trỏ tới chỉ cần đủ minReplicas Pod Available; Deployment khác cần đủ replicas. (Condition Available của
# Deployment không giúp: maxUnavailable 25% của 3 làm tròn xuống 0, nên nó False đúng lúc HPA vừa nâng.)
hpa_min = {}
for h in (kj("-n", "shop", "get", "hpa") or {}).get("items", []):
    ref = h["spec"].get("scaleTargetRef") or {}
    if ref.get("kind") == "Deployment": hpa_min[ref.get("name")] = h["spec"].get("minReplicas", 1)
for d in deps or []:
    st, want = d.get("status") or {}, d["spec"].get("replicas", 1)
    name = d["metadata"]["name"]
    need = min(want, hpa_min[name]) if name in hpa_min else want
    # replicas 0 cũng là "đủ" theo status, nhưng service đó không chạy: mọi Deployment của shop cần ≥ 1 replica.
    if want < 1 or st.get("availableReplicas", 0) < max(need, 1):
        bad.append(f"{name} {st.get('availableReplicas', 0)}/{want}" + (f" (HPA min {hpa_min[name]})" if name in hpa_min else ""))
pg = kj("-n", "shop", "get", "pod", "postgres-0")
if pg is None or cond(pg, "Ready") != "True": bad.append("postgres-0 chưa Ready")
say("BASE_SHOP", bad)

# BASE_CRDS
bad = []
crds = (kj("get", "crd") or {}).get("items")
if crds is None: bad.append("không đọc được CRD")
else:
    got = {c["metadata"]["name"]: c for c in crds}
    miss = [n for n in CRDS if n not in got]
    if miss: bad.append("thiếu CRD " + ", ".join(m.split(".")[0] for m in miss))
    notup = [n.split(".")[0] for n in CRDS if n in got and cond(got[n], "Established") != "True"]
    if notup: bad.append("chưa Established: " + ", ".join(notup))
say("BASE_CRDS", bad)
PY
