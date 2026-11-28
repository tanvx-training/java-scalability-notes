# d04 — lời giải chuẩn: ~/ckad/d04/hello-info.yaml (files/hello-info.yaml: ConfigMap hello-config, Secret hello-secret, Pod
# hello-info với env Downward API, projected volume /etc/shop bốn nguồn, emptyDir Memory /cache, generic ephemeral volume
# /scratch); đầy /cache để thấy "No space left on device"; tình huống hỏng: Pod cache-hog (files/cache-hog.yaml) ghi 32Mi vào
# emptyDir sizeLimit 16Mi → kubelet evict, lưu ~/drills/d04/cache-hog.yaml, xoá Pod, ghi ~/drills/d04/answers.env.
# Không đụng Deployment hello của d01/d02 hay Job/CronJob của d03. Chạy lại nhiều lần được (files/solve.sh). Nạp bởi `lab`
# trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "rm -rf /tmp/d04 && mkdir -p /tmp/d04"
for f in hello-info.yaml cache-hog.yaml; do
  vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d04/$f"
done
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
