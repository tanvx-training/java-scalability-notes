# d10 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image trên hai worker, ~/ckad/d10/rejected/,
# namespace ckad-adm với LimitRange, hai Pod busy-*, ResourceQuota đầy), rồi files/solve.sh trên cka-cp: ServiceAccount, Role,
# RoleBinding cfg-reader, Pod api-reader, ServiceAccount hello cho deploy/hello (automount tắt; set serviceaccount là no-op khi
# đã có: không rollout lại), token và audience, ba lỗi admission với bản sửa ở ~/ckad/d10/fixed/, ghi
# ~/drills/d10/answers.env. Không đụng namespace shop/demo hay object của d01–d09 ngoài deploy/hello. Chạy lại nhiều lần
# được, kể cả trên chính đầu ra của nó. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
