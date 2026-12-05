# Lỗi inc-netpol: NetworkPolicy baseline (có sẵn ở mọi namespace sự cố, cho app=web nhận từ mọi Pod cùng namespace) bị thay
# rule ingress bằng danh sách rỗng: chặn mọi ingress vào app=web. Pod vẫn Ready (probe của kubelet đi từ node, không bị
# chặn), Service có đủ endpoints, nhưng gọi web từ Pod nào cũng hết giờ. Namespace: INC_NS (mặc định ckad-inc-drill); app nền
# dựng nếu chưa có (common/). Không in gì. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" patch networkpolicy baseline --type=json -p '[{"op":"add","path":"/spec/ingress","value":[]}]' >/dev/null
BODY
)"
