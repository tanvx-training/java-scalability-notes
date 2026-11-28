echo "b1/check" >> "$TRACE"
expect_ok "b1 check" test "${FAIL:-}" != "b1/check"
assert_summary
