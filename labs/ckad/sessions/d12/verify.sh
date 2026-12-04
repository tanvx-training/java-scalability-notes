# d12 — kiểm (5 dòng) trong namespace ckad, theo dữ kiện đọc từ cluster (Issuer, Certificate, Secret TLS qua openssl,
# ShopFeature, schema của CRD shopfeatures.shop.example.com), từ ~/drills/d12/answers.env và tệp reason setup.sh đã ghi:
# Issuer ckad-selfsigned, Certificate ckad-web, Certificate ckad-api đã sửa và CERT_REASON, CERT_RENEWAL, hai ShopFeature và
# SF_MAX, trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), cert-manager (s39/files/wait-cm.sh, 240 giây), rồi
# Issuer và Certificate Ready (tối đa 120 giây, chỉ Certificate trỏ tới Issuer có thật: ckad-api còn hỏng thì không chờ),
# cộng facts.sh (~12 lệnh kubectl, 2 openssl) và base-facts.sh: chậm nhất ~13 phút, thường dưới 10 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop, cert-manager và Certificate của ckad, nếu đang khởi động: tối đa ~13 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s39/files/wait-cm.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ: Issuer của ckad và Certificate trỏ tới Issuer đang có (kind Issuer) Ready; chưa có gì thì không chờ.
vm "$cp" 'end=$((SECONDS + 120))
until kubectl --request-timeout=15s -n ckad get issuer,certificate -o json 2>/dev/null | python3 -c "
import json, sys
items = json.load(sys.stdin)[\"items\"]
ready = lambda o: any(c.get(\"type\") == \"Ready\" and c.get(\"status\") == \"True\" for c in (o.get(\"status\") or {}).get(\"conditions\") or [])
iss = {o[\"metadata\"][\"name\"] for o in items if o[\"kind\"] == \"Issuer\"}
wait = [o for o in items if o[\"kind\"] == \"Issuer\" or (o[\"kind\"] == \"Certificate\"
        and (o[\"spec\"].get(\"issuerRef\") or {}).get(\"kind\", \"Issuer\") == \"Issuer\" and (o[\"spec\"].get(\"issuerRef\") or {}).get(\"name\") in iss)]
sys.exit(0 if all(ready(o) for o in wait) else 1)" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom SHOPFEATURE và ba khoá gốc: đỏ trên đầu vào (chưa có ShopFeature, answers.env), đỏ cả khi buổi làm hỏng
# shop, node hay CRD.
sf_base_row() {
  local r="" k
  for k in SHOPFEATURE BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Issuer ckad-selfsigned (selfSigned) trong ckad, Ready" \
  "đạt" echo "$(fact ISSUER)"
expect_eq "Certificate ckad-web: Issuer ckad-selfsigned, 720h/240h, ECDSA 256, Ready; Secret ckad-web-tls có SAN web.ckad.local" \
  "đạt" echo "$(fact CERT_WEB)"
expect_eq "Certificate ckad-api: issuerRef đã sửa, Ready; CERT_REASON khớp reason lúc hỏng" \
  "đạt" echo "$(fact CERT_API)"
# Cert đã tự gia hạn sau khi người học ghi CERT_RENEWAL: facts.sh vẫn tính đạt và in thêm CERT_RENEWAL_NOTE (không có giá trị
# nào của cluster); ghi chú đó nối vào nhãn.
note="$(fact CERT_RENEWAL_NOTE)"
expect_eq "CERT_RENEWAL khớp status.renewalTime của ckad-web${note:+ ($note)}" \
  "đạt" echo "$(fact CERT_RENEWAL)"
expect_eq "ShopFeature dark-mode, beta-cart (default của schema); SF_MAX khớp schema; gốc còn khoẻ" \
  "đạt" sf_base_row
assert_summary
