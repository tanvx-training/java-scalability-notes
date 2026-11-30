# d08 — chạy bởi `./labs/lab begin ckad d08` (sau khi verify d07 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kiểm image agnhost 2.67.0 và busybox:1.37 trên cka-w1, cka-w2 (kéo nếu thiếu); tạo ~/ckad/d08 và ~/drills/d08, xoá
# answers.env của lần trước; chép ~/ckad/d08/crashy.yaml (đề: luôn ghi đè) và tạo ConfigMap crashy-config + Deployment crashy
# nếu chưa có (đã có thì giữ nguyên: `begin` lần hai không làm hỏng lại ConfigMap đã sửa); tạo năm Pod load-* cho nhiệm vụ top
# (files/load.sh: giữ bộ còn nguyên; apply.sh đặt D08_KEEP_DONE=1 để không tạo lại khi chúng đã được xoá). Không đụng
# deploy/hello, Pod grpc-health, crashy-debug hay object của d01–d07. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'for i in registry.k8s.io/e2e-test-images/agnhost:2.67.0 docker.io/library/busybox:1.37; do
  sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1
done'
done
vm_put "$SESSION_DIR/files/crashy.yaml" "$cp" /tmp/d08-crashy.yaml
vm "$cp" 'set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/ckad/d08 ~/drills/d08
install -m 644 /tmp/d08-crashy.yaml ~/ckad/d08/crashy.yaml
rm -f /tmp/d08-crashy.yaml ~/drills/d08/answers.env
# create (không apply): object đã có thì báo AlreadyExists và giữ nguyên; lỗi khác thì dừng.
if ! k create --save-config -f ~/ckad/d08/crashy.yaml 2>/tmp/d08-create.err; then
  if grep -v AlreadyExists /tmp/d08-create.err >&2; then rm -f /tmp/d08-create.err; exit 1; fi
fi
rm -f /tmp/d08-create.err'
vm "$cp" "D08_KEEP_DONE=${D08_KEEP_DONE:-0}
$(cat "$SESSION_DIR/files/load.sh")"
echo "d08: ~/ckad/d08/crashy.yaml sẵn sàng (ConfigMap crashy-config + Deployment crashy: tạo nếu chưa có, đã có thì giữ nguyên); image agnhost 2.67.0, busybox:1.37 có trên cka-w1, cka-w2; đã xoá ~/drills/d08/answers.env của lần trước (nếu có)."
