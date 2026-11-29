# d06 — chạy bởi `./labs/lab begin ckad d06` (sau khi verify d05 đạt), và bởi apply.sh (restore/selftest không chạy setup.sh):
# kéo image podinfo 6.16.0, 6.17.0 (ghcr.io, chart podinfo/podinfo) vào containerd của cka-w1, cka-w2 (bỏ qua nếu đã có, đo
# ~30 giây mỗi image lần đầu), để lần cài và nâng cấp trong giờ bấm không chờ mạng; tạo ~/ckad/d06 và ~/drills/d06, xoá
# answers.env của lần trước; chép base Kustomize vào ~/ckad/d06/kz/base (luôn ghi đè: base là đề, không phải bài làm). Không
# đụng release ckad-web, overlay ~/ckad/d06/kz/overlays, values.yaml, rendered.yaml hay object của d01–d05. Nạp bởi `lab`
# trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
for w in cka-w1 cka-w2; do
  vm "$w" 'for t in 6.16.0 6.17.0; do
  i=ghcr.io/stefanprodan/podinfo:$t
  sudo timeout 30 crictl inspecti $i >/dev/null 2>&1 || sudo timeout 300 crictl pull $i >/dev/null || exit 1
done'
done
for f in kustomization.yaml deployment.yaml service.yaml; do
  vm_put "$SESSION_DIR/files/kz-base/$f" "$cp" "/tmp/d06-kz-$f"
done
vm "$cp" 'set -e
mkdir -p ~/drills/d06
rm -rf ~/ckad/d06/kz/base
mkdir -p ~/ckad/d06/kz/base
for f in kustomization.yaml deployment.yaml service.yaml; do install -m 644 /tmp/d06-kz-$f ~/ckad/d06/kz/base/$f; rm -f /tmp/d06-kz-$f; done
rm -f ~/drills/d06/answers.env'
echo "d06: base Kustomize ở ~/ckad/d06/kz/base (Deployment, Service kz-web; tag image giữ chỗ); image podinfo 6.16.0, 6.17.0 có trên cka-w1, cka-w2; đã xoá ~/drills/d06/answers.env của lần trước (nếu có)."
