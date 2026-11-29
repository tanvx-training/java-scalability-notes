# d07 — kiểm (6 dòng) trong namespace ckad, theo dữ kiện đọc từ cluster (api-versions, sáu object legacy-web/legacy-report,
# CRD và Notice welcome), phản hồi thật qua ingress-nginx (curl từ cka-cp tới NodePort 30080 của cka-w1 với Host
# legacy.ckad.local), binary kubectl-convert trên cka-cp (sha256 so với tệp .sha256 chính thức của v1.37.x linux/arm64) và tệp
# bài làm (~/ckad/d07/fixed/: apiVersion được phục vụ, đủ sáu object mang trường của đề, `kubectl diff -f` không khác;
# answers.env: NOT_SERVED tính từ legacy/ còn nguyên và api-versions, DEPRECATION_WARNING so với CRD), trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc.
# Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và Pod legacy-web Ready (tối đa 180 giây), cộng
# facts.sh (~15 lệnh kubectl gồm một `kubectl diff`, sha256 của binary 59 MB, curl qua Ingress tối đa 60 giây) và
# base-facts.sh: chậm nhất ~12 phút, thường dưới 20 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod legacy-web, nếu đang khởi động: tối đa ~12 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc (như d05: `kubectl wait pod -l` chờ đủ timeout khi Pod bị xoá giữa chừng).
vm "$cp" 'end=$((SECONDS + 180))
while [ "$SECONDS" -lt "$end" ]; do
  kubectl --request-timeout=15s -n ckad get pod -l app=legacy-web -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" && break
  sleep 3
done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom NOT_SERVED và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
served_base_row() {
  local r="" k
  for k in NOT_SERVED BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "kubectl-convert trên cka-cp (PATH của ubuntu): bản v1.37.x linux/arm64, sha256 khớp tệp .sha256 chính thức" \
  "đạt" echo "$(fact CONVERT)"
expect_eq "~/ckad/d07/fixed/: đủ sáu object mang trường của đề, apiVersion được phục vụ, không ghi replicas; kubectl diff -f fixed/ không khác" \
  "đạt" echo "$(fact FIXED)"
expect_eq "Sáu object ở API hiện hành với trường của đề: selector, defaults apps/v1, Ingress class nginx + pathType Prefix + cổng 80, HPA trỏ apps/v1" \
  "đạt" echo "$(fact OBJECTS)"
expect_eq "Ingress legacy.ckad.local qua ingress-nginx (InternalIP cka-w1:30080) trả tên một Pod legacy-web Ready" \
  "đạt" echo "$(fact INGRESS)"
expect_eq "Notice welcome từng ghi bằng v1alpha1 (managedFields), áp lần cuối bằng ckad.devprep.io/v1; DEPRECATION_WARNING khớp CRD" \
  "đạt" echo "$(fact NOTICE)"
expect_eq "NOT_SERVED khớp các apiVersion trong legacy/ (còn nguyên như setup) mà cluster không phục vụ; gốc còn khoẻ" \
  "đạt" served_base_row
assert_summary
