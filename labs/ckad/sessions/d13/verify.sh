# d13 — kiểm (4 dòng) trong namespace ckad-front, ckad-back, theo dữ kiện đọc từ cluster và phép thử thật (curl qua NodePort
# 30080 của ingress-nginx, curl từ Pod front, curl từ một Pod tạm trong ckad mà facts.sh tạo rồi luôn xoá), từ
# ~/drills/d13/answers.env và cluster domain của kubelet-config: Service api đã sửa và endpoints, hai Ingress cùng host,
# NetworkPolicy (default-deny, api-from-front, front-egress) và hành vi mạng, API_FQDN cùng trạng thái gốc còn khoẻ
# (d01/files/base-facts.sh). Chỉ ghi đúng Pod tạm d13-probe-* trong ckad. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s29 (s29/files/wait.sh: apiserver, shop, CoreDNS, ingress-nginx, 420 giây), Pod của
# ckad-front, ckad-back Ready (tối đa 180 giây), cộng facts.sh (~20 lệnh kubectl, ~10 curl; đường bị chặn tốn 6 giây mỗi
# đường, Pod tạm tối đa 60 giây) và base-facts.sh: chậm nhất ~14 phút, thường dưới 40 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop, CoreDNS, ingress-nginx và Pod của ckad-front, ckad-back, nếu đang khởi động: tối đa ~14 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s29/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc; namespace chưa có Pod thì không chờ.
vm "$cp" 'end=$((SECONDS + 180))
until kubectl --request-timeout=15s get pod -n ckad-front -o json 2>/dev/null >/tmp/d13-wf.json &&
      kubectl --request-timeout=15s get pod -n ckad-back -o json 2>/dev/null >/tmp/d13-wb.json && python3 -c "
import json, sys
ps = [p for f in sys.argv[1:] for p in json.load(open(f))[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" /tmp/d13-wf.json /tmp/d13-wb.json || [ "$SECONDS" -ge "$end" ]; do sleep 3; done
rm -f /tmp/d13-wf.json /tmp/d13-wb.json' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom API_FQDN và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
fqdn_base_row() {
  local r="" k
  for k in API_FQDN BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Service api (ckad-back): selector app=api, targetPort 8080, endpoints đúng hai Pod api" \
  "đạt" echo "$(fact SVC)"
expect_eq "Ingress shop-front (/) và shop-api (/api) cùng host shop.ckad.local, class nginx; curl qua 30080 tới đúng front, api" \
  "đạt" echo "$(fact INGRESS)"
expect_eq "NetworkPolicy default-deny, api-from-front, front-egress; front → api được, front → db/ngoài và ckad → api/db bị chặn" \
  "đạt" echo "$(fact NETPOL)"
expect_eq "API_FQDN khớp tên DNS đầy đủ của Service api; gốc còn khoẻ" \
  "đạt" fqdn_base_row
assert_summary
