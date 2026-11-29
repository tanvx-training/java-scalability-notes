# d08 — kiểm (6 dòng) trong namespace ckad, theo dữ kiện đọc từ cluster (deploy/hello và Pod hiện tại của nó, Pod grpc-health,
# Deployment crashy, ConfigMap crashy-config, Pod crashy-debug, Pod load-*), tệp bằng chứng trong ~/drills/d08/ (answers.env,
# crashy.log, events.txt) và bản ghi Pod bận của setup.sh (/root/.lab/ckad-d08/burner): probe của hello (startup/liveness
# httpGet, readiness tcpSocket, restartCount không tăng trong 15 giây đo), liveness exec của sidecar log-shipper, Pod gRPC với
# probe grpc, tình huống hỏng crashy đã sửa ở ConfigMap cùng bản sao debug, ephemeral container trong Pod hello, Pod ngốn CPU
# (so với bản ghi, không với `kubectl top` lúc chấm) và trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc.
# Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), Pod hello và grpc-health Ready (tối đa 180 giây), Pod
# crashy Ready khi ConfigMap đã sửa (tối đa 90 giây), cộng facts.sh (~12 lệnh kubectl và cửa sổ đo 15 giây) và base-facts.sh:
# chậm nhất ~13 phút, thường dưới 30 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod hello, grpc-health, crashy, nếu đang khởi động: tối đa ~13 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc. crashy chỉ được chờ khi ConfigMap đã có app.conf (đầu vào: nó crash
# thật, chờ là phí 90 giây).
vm "$cp" 'ready() {
  kubectl --request-timeout=15s -n ckad get pod -l "$1" -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)"
}
end=$((SECONDS + 180))
until ready "app in (hello,grpc-health)" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done
if kubectl --request-timeout=15s -n ckad get cm crashy-config -o jsonpath="{.data.app\.conf}" 2>/dev/null | grep -q .; then
  end=$((SECONDS + 90))
  until ready "app=crashy" || [ "$SECONDS" -ge "$end" ]; do sleep 3; done
fi' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom TOP và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env, còn Pod load-*), đỏ cả khi buổi làm hỏng shop, node hay CRD.
top_base_row() {
  local r="" k
  for k in TOP BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "hello: startupProbe httpGet /healthz (≥ 60 giây), livenessProbe httpGet /healthz, readinessProbe tcpSocket 8080; Pod 2/2, không khởi động lại khi đo" \
  "đạt" echo "$(fact PROBES)"
expect_eq "Sidecar native log-shipper có livenessProbe exec (pidof tail), không khởi động lại khi đo" \
  "đạt" echo "$(fact SIDECAR_PROBE)"
expect_eq "Pod grpc-health: agnhost grpc-health-checking, readinessProbe và livenessProbe grpc cổng 5000, Ready" \
  "đạt" echo "$(fact GRPC)"
expect_eq "crashy: sửa ConfigMap (key app.conf), Deployment 1/1 Available; CRASH_EXIT đúng; crashy-debug là bản sao; crashy.log, events.txt" \
  "đạt" echo "$(fact CRASHY)"
expect_eq "Pod hello hiện tại có ephemeral container busybox:1.37 với --target=hello" \
  "đạt" echo "$(fact EPHEMERAL)"
expect_eq "TOP_CPU_POD là Pod load-* ngốn CPU (bản ghi của setup); đã xoá năm Pod load-*; gốc còn khoẻ" \
  "đạt" top_base_row
assert_summary
