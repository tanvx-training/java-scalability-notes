# Lỗi inc-probe: readinessProbe của web sang cổng 8081 (không ai nghe). Pod mới Running mà không bao giờ Ready, rollout kẹt;
# hai Pod cũ vẫn phục vụ. Namespace: INC_NS (mặc định ckad-inc-drill); app nền dựng nếu chưa có (common/). Không in gì. Nạp
# bởi `lab` trên Mac (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" patch deploy web --type=json -p '[{"op":"test","path":"/spec/template/spec/containers/0/name","value":"web"},{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8081}]' >/dev/null
BODY
)"
