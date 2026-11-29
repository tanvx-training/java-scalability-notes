# d05 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image agnhost trên hai worker, web-blue và
# Service web), rồi files/solve.sh trên cka-cp: web-green (create deploy … $do, sửa nhãn) và đổi selector của Service web
# sang color=green; api-stable 4 + api-canary 1 dưới Service api (app=api), đếm 50 lần gọi; maxSurge 1 / maxUnavailable 0,
# pause → set env API_VERSION=v2 + set resources limit CPU 40m → resume; tình huống hỏng: set image tag -missing, đếm Pod
# Ready khi kẹt, ghi ~/drills/d05/answers.env, rollout undo. Không đụng Deployment hello hay namespace shop/demo. Chạy lại
# nhiều lần được. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
