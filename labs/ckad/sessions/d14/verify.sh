# d14 — kiểm (6 dòng) 15 câu ngắn trong namespace ckad-speed, context speed trong kubeconfig của ubuntu và EXPLAIN_TYPE, theo
# dữ kiện đọc từ cluster, `exec` vào s08, `auth can-i --as` của SA s09, `kubectl explain`, `kubectl config view`,
# ~/drills/d14/answers.env và hai tệp root của setup.sh (token, context ban đầu): nhóm s01–s05, s06–s10, s11–s13, context
# s14, kiểu s15, và resources của mọi Pod cùng trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc. Nạp bởi `lab`
# trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh: apiserver, shop, 420 giây), Pod đang chạy của ckad-speed Ready
# (tối đa 180 giây; Pod đã xong của Job s06 không chờ), cộng facts.sh (~7 lệnh kubectl, 1 exec) và base-facts.sh: chậm
# nhất ~11 phút, thường dưới 10 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod của ckad-speed, nếu đang khởi động: tối đa ~11 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc và Pod đã xong (Succeeded/Failed); namespace chưa có Pod thì không chờ.
vm "$cp" 'end=$((SECONDS + 180))
until kubectl --request-timeout=15s -n ckad-speed get pod -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\") and (p.get(\"status\") or {}).get(\"phase\") not in (\"Succeeded\", \"Failed\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom RES và ba khoá gốc: đỏ trên đầu vào (chưa có Pod nào), đỏ cả khi buổi làm hỏng shop, node hay CRD.
res_base_row() {
  local r="" k
  for k in RES BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "s01–s05: Pod s01, Deployment s02, Service s02 (80 → serve-hostname), ConfigMap s04, Secret s05 (token)" \
  "đạt" echo "$(fact SPEED_A)"
expect_eq "s06–s10: Job s06 (3/3), CronJob s07 (suspend), Pod s08 (envFrom s04), SA và Pod s09, ResourceQuota s10" \
  "đạt" echo "$(fact SPEED_B)"
expect_eq "s11–s13: Role/RoleBinding s11 (SA s09 get, list pods), nhãn và annotation của s01, s02 có MODE=exam" \
  "đạt" echo "$(fact SPEED_C)"
expect_eq "s14: context speed (cluster, user của context ban đầu, namespace ckad-speed); current-context không đổi" \
  "đạt" echo "$(fact CONTEXT)"
expect_eq "s15: EXPLAIN_TYPE khớp kiểu của pod.spec.securityContext.runAsUser theo kubectl explain" \
  "đạt" echo "$(fact EXPLAIN)"
expect_eq "Mọi Pod của ckad-speed có requests 10m/16Mi, limits 50m/32Mi; gốc còn khoẻ" \
  "đạt" res_base_row
assert_summary
