# ckad — ghép phần Python dùng chung vào facts.sh. Nạp bằng `.` trong script chạy trên Mac (bash 3.2).
#   ckad_facts <tệp>   in tệp, thay đúng một dòng `#@prelude` bằng common/prelude.py.
# Tệp thiếu dòng đó hoặc có hai dòng trở lên: báo lỗi ra stderr, trả 2 (không in gì ra stdout).
# Cách dùng ở nơi gửi vào VM (không để `$(…)` lỗi thành script rỗng):
#   src="$(ckad_facts "$f")" || exit 2; vm "$cp" "$src"
_CKAD_COMMON="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ckad_facts() {
  local f="$1" n
  [ -f "$f" ] || { echo "ckad_facts: không có tệp $f" >&2; return 2; }
  [ -r "$_CKAD_COMMON/prelude.py" ] || { echo "ckad_facts: không đọc được $_CKAD_COMMON/prelude.py" >&2; return 2; }
  n="$(grep -c '^#@prelude$' "$f" || true)"
  if [ "$n" != 1 ]; then
    echo "ckad_facts: $f cần đúng một dòng '#@prelude', đang có $n" >&2
    return 2
  fi
  awk -v pre="$_CKAD_COMMON/prelude.py" '
    $0 == "#@prelude" { while ((getline line < pre) > 0) print line; close(pre); next }
    { print }' "$f"
}
