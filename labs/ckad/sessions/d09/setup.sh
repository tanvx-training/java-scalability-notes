# d09 — chạy bởi `./labs/lab begin ckad d09` (sau khi verify d08 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image agnhost 2.67.0 và busybox:1.37 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d09 và ~/drills/d09, xoá
# answers.env của lần trước (PSA_VIOLATIONS phải đếm lại); chép ~/ckad/d09/psa-web.yaml (đề: luôn ghi đè). Không tạo object
# nào trên cluster (namespace ckad-sec, Pod psa-web, cap-ping là việc của người học), nên không cần create_keep; không đụng
# deploy/hello hay object của d01–d08. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'for i in registry.k8s.io/e2e-test-images/agnhost:2.67.0 docker.io/library/busybox:1.37; do
  sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1
done'
done
vm_put "$SESSION_DIR/files/psa-web.yaml" "$cp" /tmp/d09-psa-web.yaml
vm "$cp" 'set -e
mkdir -p ~/ckad/d09 ~/drills/d09
install -m 644 /tmp/d09-psa-web.yaml ~/ckad/d09/psa-web.yaml
rm -f /tmp/d09-psa-web.yaml ~/drills/d09/answers.env'
echo "d09: ~/ckad/d09/psa-web.yaml sẵn sàng (Pod psa-web cho namespace ckad-sec, chưa tạo); image agnhost 2.67.0, busybox:1.37 có trên cka-w1, cka-w2; đã xoá ~/drills/d09/answers.env của lần trước (nếu có)."
