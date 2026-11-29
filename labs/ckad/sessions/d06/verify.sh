# d06 — kiểm (5 dòng) trong namespace ckad, theo dữ kiện đọc từ cluster (lịch sử và values của release Helm ckad-web,
# Deployment/ReplicaSet/Pod/ConfigMap/Service), phản hồi thật của podinfo (curl tới ClusterIP từ cka-cp) và hai tệp bài làm
# (rendered.yaml, overlay Kustomize; `kubectl diff -k` so overlay với cluster): bốn revision cuối của lịch sử Helm (cài 6.16.0,
# nâng 6.17.0, nâng hỏng tag 6.99.0 failed, rollback về bản nâng) và FAILED_REVISION; bản đang chạy (chart 6.17.0, ui.message,
# ui.color, image 6.17.0, Pod Ready, resources như đề, GET / trả đúng); rendered.yaml của helm template; overlay dựng được từ
# base còn nguyên và khớp cluster; dev-kz-web 2/2 đọc ConfigMap có hash của configMapGenerator, HASHED_CM khớp, trạng thái
# gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và Pod của ckad-web, dev-kz-web Ready (tối đa 180
# giây), cộng facts.sh (~15 lệnh helm/kubectl, một curl) và base-facts.sh: chậm nhất ~11 phút, thường dưới 15 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod của ckad-web, dev-kz-web, nếu đang khởi động: tối đa ~11 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc (như d05: `kubectl wait pod -l` chờ đủ timeout khi Pod bị xoá giữa chừng).
vm "$cp" 'end=$((SECONDS + 180))
while [ "$SECONDS" -lt "$end" ]; do
  kubectl --request-timeout=15s -n ckad get pod -l "app.kubernetes.io/name=ckad-web-podinfo" -o json 2>/dev/null >/tmp/d06-w1.json &&
  kubectl --request-timeout=15s -n ckad get pod -l "app=kz-web" -o json 2>/dev/null >/tmp/d06-w2.json && python3 -c "
import json, sys
ps = [p for f in sys.argv[1:] for p in json.load(open(f))[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)" /tmp/d06-w1.json /tmp/d06-w2.json && break
  sleep 3
done
rm -f /tmp/d06-w1.json /tmp/d06-w2.json' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom KZ_STATE và ba khoá gốc: đỏ trên đầu vào (chưa có dev-kz-web), đỏ cả khi buổi làm hỏng shop, node hay CRD.
kz_base_row() {
  local r="" k
  for k in KZ_STATE BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Lịch sử Helm ckad-web (bốn revision cuối): cài 6.16.0, nâng 6.17.0, nâng hỏng tag 6.99.0 failed, rollback về bản nâng; FAILED_REVISION khớp" \
  "đạt" echo "$(fact HELM_HIST)"
expect_eq "ckad-web chạy chart podinfo-6.17.0, image 6.17.0, ui.message và ui.color của đề, 1/1 Pod Ready, 10m/16Mi–50m/64Mi; GET / trả đúng" \
  "đạt" echo "$(fact HELM_NOW)"
expect_eq "~/ckad/d06/rendered.yaml là helm template của ckad-web (có hook test): Deployment chart podinfo-6.17.0, image 6.17.0, values.yaml" \
  "đạt" echo "$(fact TEMPLATE)"
expect_eq "Overlay kz/overlays/dev dựng từ ../../base còn nguyên, configMapGenerator kz-config, sinh dev-kz-web; kubectl diff -k không khác" \
  "đạt" echo "$(fact KZ_FILE)"
expect_eq "dev-kz-web 2/2 với agnhost:2.67.0, limits 50m/32Mi, envFrom ConfigMap có hash (GREETING=xin-chao), HASHED_CM khớp; gốc còn khoẻ" \
  "đạt" kz_base_row
assert_summary
