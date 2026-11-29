# d05 — kiểm (5 dòng) trong namespace ckad, theo dữ kiện đọc từ cluster và phản hồi thật của Service (curl tới ClusterIP từ
# cka-cp), không theo tệp người học viết: blue/green (web-blue, web-green 2/2, Service web chỉ chọn Pod green, 20/20 phản hồi
# từ web-green-); canary bằng tỷ lệ replica (api-stable 4 + api-canary 1 dưới Service api chọn đúng app=api, 5 endpoint, tỷ lệ
# canary của 200 request trong 8–35%); rolling update của api-stable (maxSurge 1, maxUnavailable 0, không paused, đúng một
# ReplicaSet mang cả API_VERSION=v2 và limit CPU 40m, là ReplicaSet hiện tại, không có ReplicaSet trung gian); tình huống
# hỏng (ReplicaSet tag -missing còn với 0 replica, STUCK_READY = spec.replicas − maxUnavailable); bốn Deployment dùng agnhost
# đã ghim với readinessProbe httpGet / 8080 và requests/limits nhỏ, trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và Pod app=web, app=api Ready (tối đa 180 giây), cộng
# facts.sh (~10 lệnh kubectl, 220 curl mỗi cái tối đa 2 giây) và base-facts.sh: chậm nhất ~15 phút, thường dưới 20 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod web-*, api-*, nếu đang khởi động: tối đa ~15 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Không dùng `kubectl wait pod -l`: Pod bị xoá trong lúc chờ (ReplicaSet cũ còn Pod Terminating 30 giây sau rollout) làm
# nó chờ đủ timeout (đo trên lab). Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc.
vm "$cp" 'end=$((SECONDS + 180))
while [ "$SECONDS" -lt "$end" ]; do
  kubectl --request-timeout=15s -n ckad get pod -l "app in (web,api)" -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" && break
  sleep 3
done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom SMALL và ba khoá gốc: đỏ trên đầu vào (chưa có web-green, api-*), đỏ cả khi buổi làm hỏng shop, node hay CRD.
small_base_row() {
  local r="" k
  for k in SMALL BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Blue/green: web-blue, web-green 2/2 (app=web, color=blue|green); Service web chỉ chọn Pod green; 20/20 phản hồi từ web-green-" \
  "đạt" echo "$(fact BG)"
expect_eq "Canary: api-stable 4 Pod (track=stable) + api-canary 1 Pod (track=canary, API_VERSION=v2) dưới Service api chọn app=api; tỷ lệ canary 8–35%" \
  "đạt" echo "$(fact CANARY)"
echo "    (tỷ lệ canary đo lần này: $(fact CANARY_RATIO))"
expect_eq "Rolling api-stable: maxSurge 1, maxUnavailable 0, không paused; đúng một ReplicaSet mang cả API_VERSION=v2 và CPU 40m, là bản hiện tại" \
  "đạt" echo "$(fact ROLLING)"
expect_eq "Tình huống hỏng: ReplicaSet tag 2.67.0-missing của api-stable còn với 0 replica; STUCK_READY = spec.replicas − maxUnavailable" \
  "đạt" echo "$(fact STUCK)"
expect_eq "Bốn Deployment dùng agnhost:2.67.0 serve-hostname --port 8080, readinessProbe httpGet / 8080, requests/limits ≤ 50m/64Mi; gốc còn khoẻ" \
  "đạt" small_base_row
assert_summary
