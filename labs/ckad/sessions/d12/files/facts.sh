# d12 — dữ kiện của verify d12, đọc từ namespace ckad (Issuer, Certificate, Secret TLS, ShopFeature), từ CRD
# shopfeatures.shop.example.com (default và maximum của schema), từ ~/drills/d12/answers.env và tệp reason setup.sh đã ghi
# (/root/.lab/ckad-d12/reason, đọc bằng `sudo -n cat`, không bao giờ in ra):
#   ISSUER        Issuer ckad-selfsigned trong ckad, spec chỉ có selfSigned, condition Ready=True (ClusterIssuer cùng tên
#                 không thay được: đỏ có gợi ý)
#   CERT_WEB      Certificate ckad-web: issuerRef Issuer ckad-selfsigned, secretName ckad-web-tls, dnsNames đúng
#                 [web.ckad.local], duration 720h, renewBefore 240h, privateKey ECDSA 256, Ready=True; tls.crt trong Secret
#                 ckad-web-tls (openssl) có SAN DNS:web.ckad.local, khoá EC 256 bit, notAfter − notBefore = 720h
#   CERT_API      Certificate ckad-api (setup.sh tạo): issuerRef đã sửa thành Issuer ckad-selfsigned, secretName, dnsNames
#                 giữ như setup, Ready=True, tls.crt của ckad-api-tls có SAN DNS:api.ckad.local; CERT_REASON khớp tệp reason
#   CERT_RENEWAL  CERT_RENEWAL khớp status.renewalTime hiện tại của ckad-web (so theo thời điểm); cert đã được cấp lại
#                 (status.revision > 1) mà giá trị ghi sớm hơn hẳn renewalTime hiện tại thì vẫn đạt, kèm dòng
#                 CERT_RENEWAL_NOTE (verify.sh in nó sau nhãn dòng xanh; không chứa giá trị nào của cluster)
#   SHOPFEATURE   ShopFeature dark-mode (enabled true, rolloutPercent 25, owner web), beta-cart (enabled false,
#                 rolloutPercent bằng default của schema đọc từ CRD); SF_MAX khớp maximum của rolloutPercent trong CRD
# Lời đỏ không in reason của tệp root, renewalTime của cluster, maximum hay default của schema, và không in reason/message
# của condition nào trên Certificate (chúng chứa đáp án); chỉ nhắc lại giá trị người học tự ghi.
# In dạng KHOÁ=giá-trị. Chạy trên cka-cp bằng user ubuntu (kubectl, python3, openssl, sudo -n). Chỉ đọc; mỗi lệnh có timeout.
# $1 của python: $HOME.
python3 - "$HOME" <<'PY'
import base64, sys
#@prelude
home = sys.argv[1]
NS = "ckad"
ISS = "ckad-selfsigned"
CRD = "shopfeatures.shop.example.com"
ans = load_answers(f"{home}/drills/d12/answers.env")

def cond(o, t):
    return next((c.get("status") for c in (o.get("status") or {}).get("conditions") or [] if c.get("type") == t), None)
def dur_s(s):
    # Thời lượng kiểu Go (720h, 720h0m0s, 43200m): trả số giây, None nếu không đọc được.
    m = re.fullmatch(r"(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m(?!s))?(?:(\d+(?:\.\d+)?)s)?", str(s or ""))
    if not m or not any(m.groups()): return None
    h, mi, se = (float(x) if x else 0.0 for x in m.groups())
    return h * 3600 + mi * 60 + se
def need(key):
    # Đòi khoá vô điều kiện: (giá trị, lý do đỏ hay None).
    if ans is None: return None, "chưa có ~/drills/d12/answers.env"
    if key not in ans or ans[key] == "": return None, f"answers.env chưa có {key}"
    return ans[key], None
def issuer_ref(c, name):
    # Lý do đỏ của issuerRef (None khi đúng Issuer `ISS` của ckad). kind mặc định Issuer, group mặc định cert-manager.io.
    ref = (c.get("spec") or {}).get("issuerRef") or {}
    kind, group = ref.get("kind") or "Issuer", ref.get("group") or "cert-manager.io"
    if kind == "ClusterIssuer": return f"{name} dùng ClusterIssuer: đề đòi Issuer {ISS} trong ckad"
    if kind != "Issuer" or group != "cert-manager.io": return f"{name}: issuerRef cần kind Issuer, group cert-manager.io (đang {kind}, {group})"
    if ref.get("name") != ISS: return f"{name}: issuerRef.name {str(ref.get('name'))[:30]} sai"
    return None
def tls(secret, dns):
    # Đọc tls.crt của Secret bằng openssl: (thông tin, lý do đỏ hay None).
    sec = kj("-n", NS, "get", "secret", secret)
    if sec is None: return None, f"chưa có Secret {secret}"
    try: pem = base64.b64decode((sec.get("data") or {}).get("tls.crt") or "")
    except Exception: pem = b""
    if not pem: return None, f"Secret {secret} không có tls.crt"
    rc, out, err = run("openssl", "x509", "-noout", "-text", timeout=15, stdin=pem)
    if rc != 0: return None, f"tls.crt của {secret} không đọc được bằng openssl: {first(err)}"
    info = {"dns": re.findall(r"DNS:([^,\s]+)", out), "ec": "id-ecPublicKey" in out}
    mb = re.search(r"Public-Key: \((\d+) bit", out)
    info["bits"] = int(mb.group(1)) if mb else None
    def when(label):
        mt = re.search(label + r"\s*:\s*(\w+\s+\d+\s+[\d:]+\s+\d+)\s+GMT", out)
        if not mt: return None
        try: return datetime.datetime.strptime(" ".join(mt.group(1).split()), "%b %d %H:%M:%S %Y").replace(tzinfo=datetime.timezone.utc).timestamp()
        except ValueError: return None
    info["life"] = (when("Not After") - when("Not Before")) if when("Not After") and when("Not Before") else None
    if dns not in info["dns"]: return info, f"tls.crt của {secret} không có SAN DNS:{dns}"
    return info, None
def crd_rollout():
    # (default, maximum) của spec.rolloutPercent trong bản served + storage của CRD, hay (None, None).
    crd = kj("get", "crd", CRD) or {}
    for v in (crd.get("spec") or {}).get("versions") or []:
        if v.get("served") and v.get("storage"):
            p = ((((v.get("schema") or {}).get("openAPIV3Schema") or {}).get("properties") or {}).get("spec") or {}).get("properties") or {}
            rp = p.get("rolloutPercent") or {}
            return rp.get("default"), rp.get("maximum")
    return None, None

# 1. ISSUER
bad = []
iss = kj("-n", NS, "get", "issuer", ISS)
if iss is None:
    ci = kj("get", "clusterissuer", ISS)
    bad.append(f"chưa có Issuer {ISS} trong ckad" + (" (có ClusterIssuer cùng tên: đề đòi Issuer, kind Issuer trong ckad)" if ci else ""))
else:
    sp = iss.get("spec") or {}
    if not isinstance(sp.get("selfSigned"), dict) or sorted(sp) != ["selfSigned"]:
        bad.append(f"{ISS} cần đúng selfSigned: {{}} (đang: {', '.join(sorted(sp)) or 'spec trống'})")
    if cond(iss, "Ready") != "True": bad.append(f"Issuer {ISS} chưa Ready (k -n ckad describe issuer {ISS})")
say("ISSUER", bad)

# 2. CERT_WEB
bad = []
web = kj("-n", NS, "get", "certificate", "ckad-web")
if web is None: bad.append("chưa có Certificate ckad-web")
else:
    sp = web.get("spec") or {}
    r = issuer_ref(web, "ckad-web")
    if r: bad.append(r)
    if sp.get("secretName") != "ckad-web-tls": bad.append(f"ckad-web: secretName {str(sp.get('secretName'))[:30]} không phải ckad-web-tls")
    if sp.get("dnsNames") != ["web.ckad.local"]: bad.append(f"ckad-web: dnsNames cần đúng [web.ckad.local] (đang {', '.join(sp.get('dnsNames') or []) or 'trống'})"[:120])
    if dur_s(sp.get("duration")) != 720 * 3600: bad.append(f"ckad-web: duration {sp.get('duration')} không phải 720h")
    if dur_s(sp.get("renewBefore")) != 240 * 3600: bad.append(f"ckad-web: renewBefore {sp.get('renewBefore')} không phải 240h")
    pk = sp.get("privateKey") or {}
    if pk.get("algorithm") != "ECDSA" or pk.get("size", 256) != 256:
        bad.append(f"ckad-web: privateKey cần algorithm ECDSA, size 256 (đang {pk.get('algorithm')}, {pk.get('size')})")
    if cond(web, "Ready") != "True": bad.append("ckad-web chưa Ready (k -n ckad describe certificate ckad-web)")
    else:
        info, err = tls("ckad-web-tls", "web.ckad.local")
        if err: bad.append(err)
        elif not info["ec"] or info["bits"] != 256: bad.append(f"tls.crt của ckad-web-tls không phải khoá EC 256 bit (đang {'EC' if info['ec'] else 'không EC'}, {info['bits']} bit)")
        elif info["life"] is None or abs(info["life"] - 720 * 3600) > 120: bad.append("tls.crt của ckad-web-tls không có thời hạn 720h (cert cũ? k -n ckad describe certificate ckad-web)")
say("CERT_WEB", bad)

# 3. CERT_API
bad = []
api = kj("-n", NS, "get", "certificate", "ckad-api")
if api is None: bad.append("chưa có Certificate ckad-api (setup.sh tạo; đề đòi sửa đúng object đó, xoá rồi thì chạy lại begin)")
else:
    sp = api.get("spec") or {}
    r = issuer_ref(api, "ckad-api")
    if r: bad.append(r)
    if sp.get("secretName") != "ckad-api-tls" or sp.get("dnsNames") != ["api.ckad.local"]:
        bad.append("ckad-api: chỉ sửa issuerRef, giữ secretName ckad-api-tls và dnsNames [api.ckad.local] như setup")
    if cond(api, "Ready") != "True": bad.append("ckad-api chưa Ready")
    elif not r:
        info, err = tls("ckad-api-tls", "api.ckad.local")
        if err: bad.append(err)
rc, out, err = run("sudo", "-n", "cat", "/root/.lab/ckad-d12/reason", timeout=15)
want = out.strip() if rc == 0 else ""
got, why = need("CERT_REASON")
if not want: bad.append("không đọc được reason setup.sh đã ghi (/root/.lab/ckad-d12/reason): chạy lại begin")
if why: bad.append(why)
elif want and got != want:
    # Không in reason của tệp root: đó là đáp án. Người học đọc nó ở describe certificate lúc ckad-api còn hỏng.
    bad.append(f"CERT_REASON={got[:30]} chưa khớp reason của Ready lúc ckad-api hỏng")
say("CERT_API", bad)

# 4. CERT_RENEWAL
bad, renewed = [], False
rt = ((web or {}).get("status") or {}).get("renewalTime")
got, why = need("CERT_RENEWAL")
if web is None: bad.append("chưa có Certificate ckad-web")
elif not rt: bad.append("ckad-web chưa có status.renewalTime (chưa cấp xong)")
if why: bad.append(why)
elif ts(got) is None: bad.append(f"CERT_RENEWAL={got[:30]} không phải thời điểm dạng 2006-01-02T15:04:05Z như status.renewalTime")
elif rt and ts(got) != ts(rt):
    # cert-manager tự gia hạn ckad-web ở renewalTime (480 giờ sau khi cấp): sau đó revision > 1 và renewalTime nhảy tới lần
    # sau. Giá trị người học ghi trước lúc đó (sớm hơn hẳn renewalTime hiện tại) vẫn tính là đạt, kèm một ghi chú trung tính.
    rev = ((web or {}).get("status") or {}).get("revision")
    if isinstance(rev, int) and rev > 1 and ts(got) < ts(rt):
        renewed = True
    else:
        # Không in renewalTime của cluster: đó là đáp án.
        bad.append(f"CERT_RENEWAL={got[:30]} khác status.renewalTime hiện tại của ckad-web (cert cấp lại thì giá trị đổi: đọc lại)")
say("CERT_RENEWAL", bad)
if renewed and not bad:
    # Dòng phụ cho verify.sh (không in giá trị nào của cluster).
    print("CERT_RENEWAL_NOTE=ckad-web đã được cấp lại sau khi bạn ghi CERT_RENEWAL; giá trị cũ vẫn được chấp nhận")

# 5. SHOPFEATURE
bad = []
dflt, mx = crd_rollout()
if mx is None or dflt is None: bad.append(f"không đọc được default/maximum của rolloutPercent trong CRD {CRD}")
sfs = {s["metadata"]["name"]: s for s in (kj("-n", NS, "get", "shopfeatures.shop.example.com") or {}).get("items") or []}
dm = (sfs.get("dark-mode") or {}).get("spec")
if dm is None: bad.append("chưa có ShopFeature dark-mode trong ckad")
elif dm.get("enabled") is not True or dm.get("rolloutPercent") != 25 or dm.get("owner") != "web":
    bad.append(f"dark-mode cần enabled true, rolloutPercent 25, owner web (đang {dm.get('enabled')}, {dm.get('rolloutPercent')}, {str(dm.get('owner'))[:20]})")
bc = (sfs.get("beta-cart") or {}).get("spec")
if bc is None: bad.append("chưa có ShopFeature beta-cart trong ckad")
else:
    if bc.get("enabled") is not False: bad.append(f"beta-cart cần enabled false (đang {bc.get('enabled')})")
    if dflt is not None and bc.get("rolloutPercent") != dflt:
        # Không in default của schema; giá trị đang có là của người học.
        bad.append(f"beta-cart: rolloutPercent {bc.get('rolloutPercent')} không phải default của schema (đừng khai trường này)")
got, why = need("SF_MAX")
if why: bad.append(why)
elif mx is not None and got.strip() != str(mx):
    # Không in maximum của schema: đó là đáp án.
    bad.append(f"SF_MAX={got[:20]} chưa khớp maximum của rolloutPercent trong schema")
say("SHOPFEATURE", bad)
PY
