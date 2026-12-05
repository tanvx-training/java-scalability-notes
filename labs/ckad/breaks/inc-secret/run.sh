# Lỗi inc-secret: env API_KEY của web đọc key `api_key` của Secret web-cred, key không có (Secret chỉ có `api-key`). Pod mới
# CreateContainerConfigError, rollout kẹt; hai Pod cũ vẫn phục vụ. Sửa đúng nghĩa: trỏ lại key có thật, API_KEY trong Pod bằng
# giá trị gốc của Secret. Namespace: INC_NS (mặc định ckad-inc-drill); app nền dựng nếu chưa có (common/). Không in gì. Nạp
# bởi `lab` trên Mac (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" patch deploy web --type=json -p '[{"op":"test","path":"/spec/template/spec/containers/0/env/0/name","value":"API_KEY"},{"op":"replace","path":"/spec/template/spec/containers/0/env/0/valueFrom/secretKeyRef/key","value":"api_key"}]' >/dev/null
BODY
)"
