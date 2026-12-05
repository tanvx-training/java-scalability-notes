# d13 — chạy bởi `./labs/lab begin ckad d13` (sau khi verify d12 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image agnhost 2.67.0 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d13 và ~/drills/d13, xoá answers.env của lần
# trước; chép ~/ckad/d13/{front.yaml,back.yaml} (bản setup đã tạo, luôn ghi đè). Tạo namespace ckad-front (Deployment, Service
# front) và ckad-back (Deployment api 2 replica, db 1 replica, Service api hỏng: selector app=apis, targetPort 8081; Service
# db đúng) bằng create_keep: object đã có thì giữ nguyên (begin lần hai không đưa Service api về bản hỏng, không đụng Ingress
# hay NetworkPolicy bạn đã viết). Chờ ba Deployment rollout xong (tối đa 180 giây mỗi cái). Không tạo Ingress, NetworkPolicy
# (việc của người học); không đụng namespace ckad, shop, ingress-nginx, kube-system hay object của d01–d12; không gắn nhãn Pod
# Security. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
img="registry.k8s.io/e2e-test-images/agnhost:2.67.0"
for w in cka-w1 cka-w2; do
  vm "$w" "sudo timeout 30 crictl inspecti $img >/dev/null 2>&1 || sudo timeout 300 crictl pull $img >/dev/null"
done
for f in front.yaml back.yaml; do vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d13-$f"; done
body='set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/ckad/d13 ~/drills/d13
for f in front.yaml back.yaml; do install -m 644 /tmp/d13-$f ~/ckad/d13/$f; done
rm -f /tmp/d13-front.yaml /tmp/d13-back.yaml ~/drills/d13/answers.env
# create (không apply): object đã có thì báo AlreadyExists và giữ nguyên; lỗi khác thì dừng.
create_keep ~/ckad/d13/front.yaml || exit 1
create_keep ~/ckad/d13/back.yaml || exit 1
k -n ckad-front rollout status deploy/front --timeout=180s >/dev/null
k -n ckad-back rollout status deploy/api --timeout=180s >/dev/null
k -n ckad-back rollout status deploy/db --timeout=180s >/dev/null'
vm "$cp" "$(cat "$SESSION_DIR/../../common/vm-create-keep.sh")
$body"
echo "d13: namespace ckad-front (front) và ckad-back (api 2 replica, db, Service api có lỗi đặt sẵn) có mặt (tạo nếu chưa có, đã có thì giữ nguyên); ~/ckad/d13/{front.yaml,back.yaml} là bản setup đã tạo; image $img có trên cka-w1, cka-w2; đã xoá ~/drills/d13/answers.env của lần trước (nếu có)."
