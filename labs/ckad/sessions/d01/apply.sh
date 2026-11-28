# d01 — lời giải chuẩn: podman trên cka-cp (files/podman.sh); ~/ckad/d01/{Dockerfile.single,Dockerfile} build
# localhost/shop/hello:1.0 (một stage, JDK, root) và :1.1 (multi-stage, JRE, USER 10001); chạy thử :1.1 bằng podman; save
# --format oci-archive ra ~/ckad/d01/hello-1.1.tar; chép sang cka-w1, cka-w2 bằng scp và `ctr -n k8s.io images import`;
# namespace ckad, Deployment + Service hello (~/ckad/d01/hello.yaml); tình huống hỏng: đổi sang tag 1.2 không có → đo reason
# thật của Pod, trả về 1.1, ghi ~/drills/d01/answers.env. Chạy lại nhiều lần được (files/solve.sh). Nạp bởi `lab` trên Mac
# (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s42/files/aptlock.sh" "$SESSION_DIR/files/podman.sh")"
vm "$cp" "rm -rf /tmp/d01 && mkdir -p /tmp/d01"
for f in HelloShop.java Dockerfile.single Dockerfile hello.yaml; do
  vm_put "$SESSION_DIR/files/$f" "$cp" "/tmp/d01/$f"
done
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
