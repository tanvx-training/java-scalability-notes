. "$LAB_ROOT/tst/env.sh"
# Chỉ lần nạp thứ 2 (base_milestone, sau lần kiểm của load_base) in rác ra stdout; đếm bằng tệp $STRAY_COUNT.
if [ -n "${STRAY_COUNT:-}" ]; then
  echo x >> "$STRAY_COUNT"
  [ "$(wc -l < "$STRAY_COUNT" | tr -d ' ')" -ne 2 ] || echo "stray output from env"
fi
