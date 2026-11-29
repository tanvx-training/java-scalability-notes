# d07 — chạy bởi `./labs/lab begin ckad d07` (sau khi verify d06 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kéo image agnhost đã ghim vào containerd của cka-w1, cka-w2 (bỏ qua nếu đã có: d05 đã kéo); chép đề vào cka-cp (luôn ghi
# đè, vì đó là đề chứ không phải bài làm): sáu manifest dùng API đã bị gỡ ở ~/ckad/d07/legacy/ và ~/ckad/d07/notice-old.yaml;
# ghi sha256 của sáu tệp đề vào /root/.lab/ckad-d07/legacy.sha256 (root, 0600) để verify biết legacy/ còn nguyên;
# tạo (hay cập nhật về đúng đề) CRD notices.ckad.devprep.io (v1alpha1 deprecated có deprecationWarning, v1 lưu) và chờ nó
# Established; tạo ~/drills/d07, xoá answers.env của lần trước. Không đụng ~/ckad/d07/fixed/, object legacy-web/legacy-report,
# Notice welcome, kubectl-convert hay object của d01–d06. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
img="registry.k8s.io/e2e-test-images/agnhost:2.67.0"
for w in cka-w1 cka-w2; do
  vm "$w" "sudo timeout 30 crictl inspecti $img >/dev/null 2>&1 || sudo timeout 300 crictl pull $img >/dev/null"
done
# Từng tệp một bằng vm_put (tar của macOS kèm tệp AppleDouble `._*` làm `kubectl apply -f legacy/` lỗi parse, đo).
for f in deployment service ingress cronjob pdb hpa; do
  vm_put "$SESSION_DIR/files/legacy/$f.yaml" "$cp" "/tmp/d07-legacy-$f.yaml"
done
vm_put "$SESSION_DIR/files/notice-old.yaml" "$cp" /tmp/d07-notice-old.yaml
vm_put "$SESSION_DIR/files/notice-crd.yaml" "$cp" /tmp/d07-notice-crd.yaml
vm "$cp" 'set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/drills/d07
rm -rf ~/ckad/d07/legacy
mkdir -p ~/ckad/d07/legacy
for f in deployment service ingress cronjob pdb hpa; do install -m 644 /tmp/d07-legacy-$f.yaml ~/ckad/d07/legacy/$f.yaml; rm -f /tmp/d07-legacy-$f.yaml; done
install -m 644 /tmp/d07-notice-old.yaml ~/ckad/d07/notice-old.yaml
# sha256 của sáu tệp đề, chỗ người học không được bảo đụng tới: verify đòi legacy/ còn nguyên trước khi tính NOT_SERVED.
sudo install -d -m 700 /root/.lab/ckad-d07
(cd ~/ckad/d07/legacy && sha256sum *.yaml) | sudo tee /root/.lab/ckad-d07/legacy.sha256 >/dev/null
sudo chmod 600 /root/.lab/ckad-d07/legacy.sha256
rm -f /tmp/d07-notice-old.yaml ~/drills/d07/answers.env
# CRD là đề: apply đưa nó về đúng bản của đề (unchanged nếu đã đúng); Notice đã có không bị đụng.
k apply -f /tmp/d07-notice-crd.yaml >/dev/null
rm -f /tmp/d07-notice-crd.yaml
k wait --for=condition=Established crd/notices.ckad.devprep.io --timeout=60s >/dev/null'
echo "d07: đề ở ~/ckad/d07/legacy/ (sáu manifest API cũ) và ~/ckad/d07/notice-old.yaml; CRD notices.ckad.devprep.io (v1alpha1 deprecated, v1 lưu) sẵn sàng; image $img có trên cka-w1, cka-w2; đã xoá ~/drills/d07/answers.env của lần trước (nếu có)."
