# d15 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image agnhost trên hai worker, sáu namespace
# ckad-inc-1…6 dựng lại với một bộ sự cố mới, ánh xạ và giá trị gốc của API_KEY trong /root/.lab/ckad-d15/), rồi
# files/solve.sh trên cka-cp: đọc ánh xạ, sửa tận gốc từng namespace, chờ rollout, ghi ~/drills/d15/answers.env. Chạy lại
# nhiều lần được (mỗi lần là một bộ sự cố mới rồi sửa). Chỉ làm trong ckad-inc-1…6: không đụng namespace ckad, ckad-speed,
# shop hay object của d01–d14. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
