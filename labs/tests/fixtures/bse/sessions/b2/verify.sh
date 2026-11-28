echo "b2/verify" >> "$TRACE"
expect_ok "b2 verify" test "${FAIL:-}" != "b2/verify"
assert_summary
