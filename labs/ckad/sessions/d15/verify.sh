# d15 — kiểm (7 dòng) sáu sự cố ẩn trong ckad-inc-1…6, theo dữ kiện đọc từ cluster, `printenv API_KEY` trong Pod web, phép thử
# thật (Pod tạm trong mỗi namespace gọi http://web/, facts.sh tạo rồi luôn xoá), ~/drills/d15/answers.env và hai tệp root của
# setup.sh (ánh xạ sự cố, giá trị gốc của API_KEY; không bao giờ in ra): mỗi namespace một dòng (web khoẻ tận gốc và INC_N đúng
# loại lỗi), dòng cuối gom answers.env (đủ sáu khoá, sáu loại khác nhau) với trạng thái gốc còn khoẻ (d01/files/base-facts.sh).
# Chỉ ghi đúng Pod tạm d15-probe-* trong ckad-inc-*. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh: apiserver, shop, 420 giây), mỗi ckad-inc-N có ≥ 2 Pod web Ready
# (đúng cả khi sự cố chưa sửa: Pod cũ vẫn phục vụ; Ready sau lúc boot nếu cka-cp vừa bật; tối đa 180 giây), cộng facts.sh (6
# lệnh get, ≤ 6 exec, ≤ 6 Pod tạm chờ bằng một lệnh get mỗi 2 giây, gọi thử tới 10 giây mỗi namespace) và base-facts.sh: chậm nhất ~14 phút, thường dưới 30 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod web của ckad-inc-1…6, nếu đang khởi động: tối đa ~11 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" 'boot=$(date -d "$(uptime -s)" +%s); [ $(($(date +%s) - boot)) -lt 900 ] || boot=0
end=$((SECONDS + 180))
until kubectl --request-timeout=15s get pod -A -l app=web -o json 2>/dev/null | python3 -c "
import calendar, json, sys, time
boot = int(sys.argv[1]); items = json.load(sys.stdin)[\"items\"]
def rd(p):
    c = next((c for c in (p.get(\"status\") or {}).get(\"conditions\") or [] if c.get(\"type\") == \"Ready\"), {})
    return c.get(\"status\") == \"True\" and calendar.timegm(time.strptime(c[\"lastTransitionTime\"], \"%Y-%m-%dT%H:%M:%SZ\")) >= boot
n = {f\"ckad-inc-{i}\": 0 for i in range(1, 7)}
for p in items:
    ns = p[\"metadata\"].get(\"namespace\")
    if ns in n and not p[\"metadata\"].get(\"deletionTimestamp\") and rd(p): n[ns] += 1
sys.exit(0 if all(v >= 2 for v in n.values()) else 1)" "$boot" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom ANS và ba khoá gốc: đỏ trên đầu vào (setup.sh xoá answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
ans_base_row() {
  local r="" k
  for k in ANS BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
for i in 1 2 3 4 5 6; do
  expect_eq "ckad-inc-$i: web khoẻ tận gốc (rollout, endpoints, gọi qua Service, API_KEY, quota, probe); INC_$i đúng loại" \
    "đạt" echo "$(fact INC_$i)"
done
expect_eq "answers.env đủ INC_1…INC_6, sáu loại khác nhau; gốc còn khoẻ" \
  "đạt" ans_base_row
assert_summary
