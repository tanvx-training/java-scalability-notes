# Lỗi inc-image: Deployment web đổi image sang một tag agnhost không tồn tại (2.67.9). Pod mới ErrImagePull/ImagePullBackOff,
# rollout kẹt; maxUnavailable 0 nên hai Pod cũ vẫn Ready và phục vụ qua Service (lỗi ẩn). Namespace: INC_NS (mặc định
# ckad-inc-drill); app nền dựng nếu chưa có (common/). Không in gì. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" set image deploy/web web=registry.k8s.io/e2e-test-images/agnhost:2.67.9 >/dev/null
BODY
)"
