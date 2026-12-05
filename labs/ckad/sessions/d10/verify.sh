# d10 — kiểm (5 dòng) trong namespace ckad và ckad-adm, theo dữ kiện đọc từ cluster, từ `auth can-i --as`, từ
# `--dry-run=server` (không ghi gì) và từ ~/drills/d10/answers.env, ~/ckad/d10/{rejected,fixed}/: ServiceAccount, Role tối
# thiểu và RoleBinding cfg-reader (ma trận can-i), Pod api-reader gọi API bằng token gắn tự động, deploy/hello dùng SA hello
# không token, ba lỗi admission (đáp án suy từ lời từ chối thật của ba tệp đề; bản sửa trong fixed/), audience của token,
# trạng thái gốc còn khoẻ (d01/files/base-facts.sh).
# Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), Pod hello, api-reader, busy-* Ready (tối đa 180 giây),
# cộng facts.sh (~25 lệnh kubectl, 9 dry-run, log của api-reader chờ tối đa 40 giây) và base-facts.sh: chậm nhất ~12 phút,
# thường dưới 20 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod hello, api-reader, busy-*, nếu đang khởi động: tối đa ~12 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc; Pod chưa có thì không chờ (đầu vào: chưa có gì, chờ là phí).
vm "$cp" 'ready() {
  kubectl --request-timeout=15s -n "$1" get pod -l "$2" -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)"
}
end=$((SECONDS + 180))
until { ready ckad "app in (hello,api-reader)" && ready ckad-adm app=busy; } || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
# sha256 của ba tệp đề (bản trong repo): facts.sh đòi ~/ckad/d10/rejected/*.yaml còn y nguyên trước khi đọc lời từ chối.
sums="$(cd "$SESSION_DIR/files/rejected" && shasum -a 256 privileged.yaml third-pod.yaml big-cpu.yaml | awk '{printf "%s %s ", $2, $1}')"
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "D10_SUMS='$sums'
$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom TOKEN_AUD và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
aud_base_row() {
  local r="" k
  for k in TOKEN_AUD BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "ServiceAccount, Role (get/list/watch configmaps), RoleBinding cfg-reader; can-i --as cfg-reader: list configmaps được, còn lại bị từ chối" \
  "đạt" echo "$(fact RBAC)"
expect_eq "Pod api-reader: SA cfg-reader, token gắn tự động, đạt restricted, Ready; log 2 phút qua có danh sách ConfigMap của ckad" \
  "đạt" echo "$(fact API_READER)"
expect_eq "deploy/hello dùng SA hello, automount tắt: Pod không có token, 2/2, vẫn qua restricted" \
  "đạt" echo "$(fact HELLO_SA)"
expect_eq "ADM_*: plugin đã từ chối ba tệp đề (theo lời thật của dry-run); ba bản sửa trong fixed/ qua đúng chỗ" \
  "đạt" echo "$(fact ADMISSION)"
expect_eq "TOKEN_AUD khớp audience apiserver cấp cho token; gốc còn khoẻ" \
  "đạt" aud_base_row
assert_summary
