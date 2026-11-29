# d02 — kiểm (7 dòng): Deployment ckad/hello có init container wait-catalog (busybox:1.37, lặp tra DNS
# catalog.shop.svc.cluster.local bằng until/while + nslookup/getent/dig/nc, đã chạy xong exit 0), sidecar native log-shipper (initContainers sau wait-catalog, restartPolicy Always, không nằm trong
# containers, đang chạy), emptyDir applog gắn chung cho hello (LOG_FILE=/var/log/app/access.log) và log-shipper; một GET
# /verify-<token> qua Service hiện trong `logs -c log-shipper`; nội dung ~/ckad/d02/hello-multi.yaml (replace --dry-run=server,
# không trộn với last-applied) ra đúng template trên cluster; ReplicaSet tên sai (cluster.loca) của deploy/hello còn đó với 0
# replica, INIT_STUCK_STATUS khớp STATUS kubectl in cho template đó (Init:<chỉ số>/<số initContainers>); Pod READY 2/2, requests/limits nhỏ cho cả ba container, trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc
# (ngoài một request GET và một dry-run). Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và rollout của hello (tối đa 180 giây), cộng facts.sh
# (~12 lệnh kubectl, mỗi lệnh tối đa 15–45 giây, chờ log tối đa 20 giây) và base-facts.sh: chậm nhất ~18 phút.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Deployment hello, nếu đang khởi động: tối đa ~18 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "kubectl --request-timeout=15s -n ckad get deploy hello >/dev/null 2>&1 && kubectl --request-timeout=15s -n ckad rollout status deploy/hello --timeout=180s" >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom READY và ba khoá gốc: đỏ trên đầu vào (Pod 1/1), đỏ cả khi buổi làm hỏng shop, node hay CRD.
ready_base_row() {
  local r="" k
  for k in READY BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Init container wait-catalog (busybox:1.37) đứng đầu, lặp tra DNS catalog.shop.svc.cluster.local tới khi được, đã chạy xong exit 0" \
  "đạt" echo "$(fact INIT)"
expect_eq "Sidecar native log-shipper: trong initContainers sau wait-catalog, restartPolicy Always, không nằm trong containers, đang chạy" \
  "đạt" echo "$(fact SIDECAR)"
expect_eq "emptyDir applog gắn chung cho hello (LOG_FILE=/var/log/app/access.log) và log-shipper (tail access.log)" "đạt" echo "$(fact MOUNT)"
expect_eq "GET /verify-<token> qua Service hello hiện trong k logs -c log-shipper" "đạt" echo "$(fact LOGLINE)"
expect_eq "~/ckad/d02/hello-multi.yaml tự mô tả đủ deploy/hello: replace --dry-run=server của tệp ra đúng template trên cluster" \
  "đạt" echo "$(fact FILE)"
expect_eq "Tên DNS sai đã thử thật (ReplicaSet cluster.loca của hello, nay 0 replica); INIT_STUCK_STATUS khớp STATUS thật" "đạt" echo "$(fact ANS)"
expect_eq "Pod hello READY 2/2, requests/limits nhỏ cho cả ba container; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)" "đạt" ready_base_row
assert_summary
