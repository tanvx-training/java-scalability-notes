# d05 — chạy bởi `./labs/lab begin ckad d05` (sau khi verify d04 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kéo image agnhost đã ghim vào containerd của cka-w1, cka-w2 (bỏ qua nếu đã có), tạo ~/ckad/d05 và ~/drills/d05, xoá
# answers.env của lần trước (STUCK_READY phải đo lại), chép ~/ckad/d05/web-blue.yaml và tạo Deployment web-blue cùng Service
# web (chọn color=blue) nếu chưa có. Object đã có thì không đụng: `begin` lần hai không đưa selector của web về blue, không
# đụng web-green, api-* hay Deployment hello. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
img="registry.k8s.io/e2e-test-images/agnhost:2.67.0"
for w in cka-w1 cka-w2; do
  vm "$w" "sudo timeout 30 crictl inspecti $img >/dev/null 2>&1 || sudo timeout 300 crictl pull $img >/dev/null"
done
vm_put "$SESSION_DIR/files/web-blue.yaml" "$cp" /tmp/d05-web-blue.yaml
body='set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/ckad/d05 ~/drills/d05
install -m 644 /tmp/d05-web-blue.yaml ~/ckad/d05/web-blue.yaml
rm -f /tmp/d05-web-blue.yaml ~/drills/d05/answers.env
# create (không apply): object đã có thì báo AlreadyExists và giữ nguyên; lỗi khác thì dừng.
create_keep ~/ckad/d05/web-blue.yaml || exit 1
k -n ckad rollout status deploy/web-blue --timeout=180s >/dev/null'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d05: ~/ckad/d05/web-blue.yaml sẵn sàng (Deployment web-blue 2 replica, Service web chọn app=web,color=blue: tạo nếu chưa có, đã có thì giữ nguyên); image $img có trên cka-w1, cka-w2; đã xoá ~/drills/d05/answers.env của lần trước (nếu có)."
