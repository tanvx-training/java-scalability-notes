# d02 — lời giải chuẩn: ~/ckad/d02/hello-multi.yaml (files/hello-multi.yaml) apply tại chỗ lên Deployment ckad/hello của d01:
# init container wait-catalog, sidecar native log-shipper, emptyDir applog, LOG_FILE; gọi / vài lần và đọc log sidecar;
# tình huống hỏng: apply bản chờ tên sai catalog.shop.svc.cluster.loca → đo STATUS thật của Pod kẹt, apply lại bản đúng,
# ghi ~/drills/d02/answers.env. Không xoá Deployment (ReplicaSet :1.2 của d01 phải còn). Chạy lại nhiều lần được
# (files/solve.sh). Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
vm_put "$SESSION_DIR/files/hello-multi.yaml" "$cp" /tmp/d02-hello-multi.yaml
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
