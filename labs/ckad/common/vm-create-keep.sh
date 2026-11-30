# ckad — create_keep: đoạn bash ghép LÊN TRƯỚC phần thân script gửi vào VM (như aptlock.sh); không chạy trên Mac.
# Cách ghép ở setup.sh (đường dẫn tính như _CKAD_COMMON của facts.sh):
#   vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
#   $body"
#   create_keep <manifest>   `kubectl create --save-config -f <manifest>` (không apply: object đã có thì giữ nguyên).
#     Trả 0 khi tạo được, hoặc khi stderr KHÔNG rỗng và mọi dòng có chữ AlreadyExists.
#     Mọi trường hợp khác (kể cả mã ≠ 0 với stderr rỗng): in lỗi ra stderr, trả 1. Người gọi: `create_keep F || exit 1`.
# Gọi thẳng `kubectl --request-timeout` (không dựa vào hàm k của người gọi).
create_keep() {
  local f="$1" e rc=0
  e="$(mktemp)" || { echo "create_keep: không tạo được tệp tạm" >&2; return 1; }
  kubectl --request-timeout=15s create --save-config -f "$f" 2>"$e" || rc=$?
  if [ "$rc" -eq 0 ]; then rm -f "$e"; return 0; fi
  if grep -q '[^[:space:]]' "$e" && ! grep -v AlreadyExists "$e" | grep -q '[^[:space:]]'; then rm -f "$e"; return 0; fi
  if grep -q '[^[:space:]]' "$e"; then cat "$e" >&2; else echo "create_keep: kubectl create -f $f thoát mã $rc, stderr rỗng" >&2; fi
  rm -f "$e"
  return 1
}
