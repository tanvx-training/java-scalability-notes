# d14 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image trên hai worker, README.txt có token ở
# ~/ckad/d14/, token ở /root/.lab/ckad-d14/token, bản ghi context ban đầu, namespace ckad-speed có dấu setup, context speed
# của lần trước đã xoá), rồi files/solve.sh trên cka-cp: 15 câu theo thứ tự, ghi ~/drills/d14/answers.env. Chỉ làm trong
# ckad-speed và context speed: không đụng namespace ckad, current-context hay object của d01–d13. Chạy lại nhiều lần được,
# kể cả trên chính đầu ra của nó (namespace có dấu thì setup.sh giữ nguyên, solve.sh bỏ qua object đã có hay dùng apply).
# Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
