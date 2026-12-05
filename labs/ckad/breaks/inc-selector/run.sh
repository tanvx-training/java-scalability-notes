# Lỗi inc-selector: selector của Service web lệch một chữ (app=wep). Pod khoẻ, rollout xong, nhưng Service không chọn Pod
# nào: endpoints rỗng, gọi web bị từ chối. Namespace: INC_NS (mặc định ckad-inc-drill); app nền dựng nếu chưa có (common/).
# Không in gì. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" patch svc web -p '{"spec":{"selector":{"app":"wep"}}}' >/dev/null
BODY
)"
