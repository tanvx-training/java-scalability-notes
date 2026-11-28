echo "b1/verify" >> "$TRACE"
expect_ok "b1 verify" test "${FAIL:-}" != "b1/verify"
assert_summary
