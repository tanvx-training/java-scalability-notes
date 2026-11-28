# d03 — lời giải chuẩn: bốn manifest của files/ chép sang ~/ckad/d03/: Job Indexed report-indexed (3 phần, 2 song song), Job
# export-once (TTL 60 giây; lưu `get job -o yaml` vào ~/drills/d03/export-once.yaml trước khi bị dọn, rồi chờ TTL xoá nó),
# tình huống hỏng Job slow (activeDeadlineSeconds 20, sleep 60 → đo reason thật), CronJob ckad-cleanup (suspend) và Job
# cleanup-manual tạo từ nó; ghi ~/drills/d03/answers.env (DEADLINE_REASON, PICK_1..3). Không đụng Deployment hello của d01/d02.
# Chạy lại nhiều lần được (files/solve.sh). Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "rm -rf /tmp/d03 && mkdir -p /tmp/d03"
for f in report-indexed.yaml export-once.yaml slow.yaml ckad-cleanup.yaml; do
  vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d03/$f"
done
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
