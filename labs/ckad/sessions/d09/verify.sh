# d09 — kiểm (5 dòng) trong namespace ckad và ckad-sec, theo dữ kiện đọc từ cluster và từ kernel trong container
# (`kubectl exec`), không theo tệp người học viết ngoài ~/drills/d09/answers.env: deploy/hello đã siết (securityContext cấp
# Pod và mọi container, probe của d08 còn, uid 10001, rootfs chỉ đọc), namespace ckad-sec enforce restricted còn ckad thì
# không, Pod psa-web qua restricted (dry-run tạo bản sao vào ckad-sec), Pod cap-ping chỉ có NET_RAW (CapEff, ping), số Pod
# của ckad vi phạm restricted (verify tự đếm bằng `label --dry-run=server`), trạng thái gốc còn khoẻ (d01/files/base-facts.sh).
# Chỉ đọc. Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây), Pod hello, cap-ping, psa-web Ready (tối đa 180 giây),
# cộng facts.sh (~15 lệnh kubectl, 6 lệnh exec) và base-facts.sh: chậm nhất ~11 phút, thường dưới 20 giây.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod hello, cap-ping, psa-web, nếu đang khởi động: tối đa ~11 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
# Vòng chờ theo đồng hồ, bỏ qua Pod đang kết thúc; Pod chưa có thì không chờ (đầu vào: chưa có gì, chờ là phí).
vm "$cp" 'ready() {
  kubectl --request-timeout=15s -n "$1" get pod -l "$2" -o json 2>/dev/null | python3 -c "
import json, sys
ps = [p for p in json.load(sys.stdin)[\"items\"] if not p[\"metadata\"].get(\"deletionTimestamp\")]
sys.exit(0 if all(any(c[\"type\"] == \"Ready\" and c[\"status\"] == \"True\" for c in (p.get(\"status\") or {}).get(\"conditions\") or []) for p in ps) else 1)"
}
end=$((SECONDS + 180))
until { ready ckad "app in (hello,cap-ping)" && ready ckad-sec app=psa-web; } || [ "$SECONDS" -ge "$end" ]; do sleep 3; done' >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom PSA_VIOLATIONS và ba khoá gốc: đỏ trên đầu vào (chưa có answers.env), đỏ cả khi buổi làm hỏng shop, node hay CRD.
viol_base_row() {
  local r="" k
  for k in PSA_VIOLATIONS BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "hello: securityContext cấp Pod (non-root 10001, fsGroup, seccomp) và mọi container (rootfs chỉ đọc, drop ALL); probe của d08 còn; 2/2, uid 10001, touch / bị chặn" \
  "đạt" echo "$(fact HELLO_SEC)"
expect_eq "Namespace ckad-sec có nhãn pod-security.kubernetes.io/enforce=restricted; ckad không có nhãn enforce" \
  "đạt" echo "$(fact PSA_NS)"
expect_eq "Pod psa-web (ckad-sec) đã sửa: qua restricted, uid 65534, Ready" \
  "đạt" echo "$(fact PSA_WEB)"
expect_eq "Pod cap-ping: drop ALL, add đúng NET_RAW, không privileged; CapEff = NET_RAW; ping Pod khác được" \
  "đạt" echo "$(fact CAPS)"
echo "    (số Pod của ckad vi phạm restricted đo lần này: $(fact PSA_COUNT))"
expect_eq "PSA_VIOLATIONS khớp số Pod của ckad vi phạm restricted (label --dry-run=server); gốc còn khoẻ" \
  "đạt" viol_base_row
assert_summary
