# d04 — kiểm (7 dòng): Pod ckad/hello-info có env POD_NAME, POD_IP (fieldRef) và MEM_LIMIT_MI (resourceFieldRef limits.memory,
# divisor 1Mi) bằng đúng tên, IP và limit thật; projected volume /etc/shop đủ bốn nguồn (ConfigMap hello-config, Secret
# hello-secret, downwardAPI labels, serviceAccountToken audience shop 3600 giây) với nội dung tệp khớp nguồn; token là JWT
# aud [shop], iss của cluster, được TokenReview xác nhận do cluster cấp cho chính Pod này; /cache là tmpfs 16Mi (emptyDir
# Memory); PVC hello-info-scratch Bound, StorageClass mặc định, thuộc Pod (ownerReference); bằng chứng ~/drills/d04/cache-hog.yaml
# là Pod thật (emptyDir sizeLimit 16Mi, dd ghi 32Mi, limits nhỏ) bị evict vì emptyDir vượt sizeLimit (journal của node: đúng
# uid, có dòng evict), EVICT_REASON khớp, Pod đã xoá;
# image :1.1 với limits nhỏ, không còn Pod Failed trong ckad; trạng thái gốc còn khoẻ (d01/files/base-facts.sh). Chỉ đọc
# (ngoài vài exec đọc tệp và một TokenReview). Nạp bởi `lab` trên Mac (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) và Pod hello-info Ready (tối đa 180 giây), cộng facts.sh
# (~20 lệnh kubectl, một journalctl qua ssh, mỗi lệnh tối đa 30–40 giây) và base-facts.sh: chậm nhất ~20 phút.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver, shop và Pod hello-info, nếu đang khởi động: tối đa ~20 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "kubectl --request-timeout=15s -n ckad get pod hello-info >/dev/null 2>&1 && kubectl --request-timeout=15s -n ckad wait --for=condition=Ready pod/hello-info --timeout=180s" >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
src_base="$(ckad_facts "$SESSION_DIR/../d01/files/base-facts.sh")" || exit 2
base="$(vm "$cp" "$src_base" 2>/dev/null)"
fact() { printf '%s\n' "$facts" "$base" | sed -n "s/^$1=//p" | head -n1; }
# Dòng cuối gom POD và ba khoá gốc: đỏ trên đầu vào (chưa có hello-info), đỏ cả khi buổi làm hỏng shop, node hay CRD.
pod_base_row() {
  local r="" k
  for k in POD BASE_NODES BASE_SHOP BASE_CRDS; do
    [ "$(fact $k)" = "đạt" ] || r="$r; $k: $(fact $k)"
  done
  [ -n "$r" ] && echo "${r#; }" || echo "đạt"
}
expect_eq "Downward API: POD_NAME, POD_IP (fieldRef), MEM_LIMIT_MI (resourceFieldRef, divisor 1Mi) bằng tên, IP và limit thật của hello-info" \
  "đạt" echo "$(fact ENV)"
expect_eq "Projected volume /etc/shop: ConfigMap hello-config, Secret hello-secret, downwardAPI labels, serviceAccountToken (shop, 3600 giây)" \
  "đạt" echo "$(fact PROJECTED)"
expect_eq "Token trong /etc/shop: aud [shop], iss của cluster, TokenReview xác nhận cluster cấp cho chính Pod hello-info" "đạt" echo "$(fact TOKEN)"
expect_eq "emptyDir cache medium Memory, sizeLimit 16Mi: /cache là tmpfs 16Mi" "đạt" echo "$(fact CACHE)"
expect_eq "Generic ephemeral volume scratch: PVC hello-info-scratch 64Mi Bound, StorageClass mặc định, thuộc Pod hello-info" "đạt" echo "$(fact SCRATCH)"
expect_eq "~/drills/d04/cache-hog.yaml: Pod cache-hog thật (emptyDir sizeLimit 16Mi, ghi 32Mi) bị evict; EVICT_REASON khớp; Pod đã xoá" \
  "đạt" echo "$(fact EVICT)"
expect_eq "Pod hello-info Ready (image :1.1, Never, limits ≤ 100m/192Mi, -Xmx64m), không còn Pod Failed; trạng thái gốc còn khoẻ" \
  "đạt" pod_base_row
assert_summary
