# d01 — kiểm đầu vào (buổi đầu của ckad, không có buổi trước): trạng thái gốc = cluster CKA sau s42 còn khoẻ. Dùng chung
# files/base-facts.sh với verify của d01–d04: ba node Ready ở v1.37.x, release shop deployed với mọi Deployment Available và
# postgres-0 Ready, các CRD có từ CKA s39 (ShopFeature, cert-manager) Established. Đỏ thì `begin` dừng và gợi ý
# `./labs/lab restore cka s42`. Chỉ đọc. Nạp bởi `lab` (bash 3.2).
# Sau khi VM khởi động lại: chờ như s26 (s26/files/wait.sh, 420 giây) cộng base-facts (5 lệnh, mỗi lệnh tối đa 10–30 giây):
# chậm nhất ~10 phút.
. "$LAB_ROOT/ckad/common/facts.sh"
cp="$LAB_CP"
echo "  (chờ apiserver và Deployment của shop, nếu đang khởi động: tối đa ~10 phút)"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
src_facts="$(ckad_facts "$SESSION_DIR/files/base-facts.sh")" || exit 2
facts="$(vm "$cp" "$src_facts" 2>/dev/null)"
fact() { printf '%s\n' "$facts" | sed -n "s/^$1=//p" | head -n1; }
expect_eq "Gốc: ba node cka-cp, cka-w1, cka-w2 Ready, kubelet v1.37.x" "đạt" echo "$(fact BASE_NODES)"
expect_eq "Gốc: release shop deployed, mọi Deployment của shop Available, postgres-0 Ready" "đạt" echo "$(fact BASE_SHOP)"
expect_eq "Gốc: CRD từ CKA s39 có mặt, Established (shopfeatures.shop.example.com, sáu CRD cert-manager)" "đạt" echo "$(fact BASE_CRDS)"
assert_summary
