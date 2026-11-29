# d03 — kiểm (7 dòng): Job ckad/report-indexed Indexed, completions 3, parallelism 2, Complete 3/3 (completedIndexes 0-2), log
# của Pod từng chỉ số 0, 1, 2 có `phần <chỉ số>` (lệnh in phần $JOB_COMPLETION_INDEX); bằng chứng ~/drills/d03/export-once.yaml
# là Job export-once thật (uid và nhãn controller-uid khớp nhau, Complete, TTL 60; đối chiếu Job còn sống, Event trong giờ đầu,
# journal containerd/kubelet của node: Pod chạy đúng lúc tệp ghi và bị dọn khoảng 60 giây sau khi xong), hoặc Job còn với TTL;
# Job slow Failed vì activeDeadlineSeconds 20 và DEADLINE_REASON khớp reason thật; CronJob ckad-cleanup đúng năm trường
# (schedule, concurrencyPolicy Replace, suspend, history 1/1); Job cleanup-manual còn trên cluster, thuộc đúng CronJob đó;
# PICK_1..3 đúng; mọi Pod
# template busybox:1.37 với requests/limits nhỏ; trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc. Nạp bởi `lab`
# trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), cộng facts.sh (~12 lệnh kubectl, ba lệnh journalctl qua
# ssh, mỗi lệnh tối đa 30–40 giây) và base-facts.sh: chậm nhất ~16 phút.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver và shop, nếu đang khởi động: tối đa ~16 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom PICK và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
pick_base_row() {
  local r="" k
  for k in PICK BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Job report-indexed: Indexed, completions 3, parallelism 2, Complete 3/3 (completedIndexes 0-2), busybox:1.37 với limits nhỏ" \
  "đạt" echo "$(fact REPORT)"
expect_eq "Log của Pod từng chỉ số 0, 1, 2 có 'phần <chỉ số>' (lệnh in phần \$JOB_COMPLETION_INDEX)" "đạt" echo "$(fact RLOG)"
expect_eq "~/drills/d03/export-once.yaml: Job export-once thật đã Complete, ttlSecondsAfterFinished 60; bị dọn ~60 giây sau khi xong hoặc còn với TTL" \
  "đạt" echo "$(fact EXPORT)"
expect_eq "Job slow (activeDeadlineSeconds 20, sleep 60) Failed vì hết hạn, không còn Pod chạy; DEADLINE_REASON khớp reason thật" \
  "đạt" echo "$(fact DEADLINE)"
expect_eq "CronJob ckad-cleanup: */10 * * * *, concurrencyPolicy Replace, suspend, history 1/1, busybox:1.37 với limits nhỏ" \
  "đạt" echo "$(fact CRON)"
expect_eq "Job cleanup-manual còn trên cluster, tạo từ CronJob ckad-cleanup (ownerReference, instantiate=manual), Complete" "đạt" echo "$(fact MANUAL)"
expect_eq "PICK_1..3 chọn đúng workload; trạng thái gốc còn khoẻ (node 1.37, shop, CRD s39)" "đạt" pick_base_row
assert_summary
