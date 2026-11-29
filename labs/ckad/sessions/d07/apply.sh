# d07 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image agnhost trên hai worker, đề ở ~/ckad/d07,
# CRD notices.ckad.devprep.io), rồi files/solve.sh trên cka-cp: cài kubectl-convert khớp kubectl (kiểm sha256; có rồi và đúng thì
# bỏ qua), convert từng tệp của legacy/ vào fixed/ và sửa tay phần convert không làm (HPA viết lại), `kubectl apply -f fixed/`,
# gọi Ingress qua ingress-nginx, apply Notice bản cũ rồi bản v1, ghi ~/drills/d07/answers.env. Không đụng ingress-nginx, shop
# hay object của d01–d06. Chạy lại nhiều lần được. Cần mạng tới dl.k8s.io (tệp .sha256; lần đầu thêm binary ~59 MB, đo ~1 phút).
# Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
