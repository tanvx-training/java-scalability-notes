# d13 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image agnhost trên hai worker, namespace ckad-front,
# ckad-back với Service api hỏng), rồi files/solve.sh trên cka-cp: sửa Service api, hai Ingress cùng host, ba NetworkPolicy,
# thử từ Pod front, ghi ~/drills/d13/answers.env. Chỉ làm trong ckad-front, ckad-back: không đụng namespace ckad, shop,
# ingress-nginx, kube-system hay object của d01–d12. Chạy lại nhiều lần được, kể cả trên chính đầu ra của nó (object đã có
# thì setup.sh giữ nguyên, solve.sh dùng patch và apply). Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
