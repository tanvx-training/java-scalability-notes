# d08 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image trên hai worker, crashy, Pod load-*) với
# D08_KEEP_DONE=1 (Pod load-* đã xoá sau nhiệm vụ top thì không tạo lại), chép files/grpc-health.yaml vào cka-cp, rồi
# files/solve.sh trên cka-cp: probe cho deploy/hello (patch no-op khi đã có: không rollout lại, ephemeral container còn), ephemeral
# container --target=hello (chỉ khi Pod hiện tại chưa có), Pod grpc-health, crashy (events, log của lần crash, mã thoát,
# --copy-to crashy-debug, sửa ConfigMap), `top` tìm Pod bận rồi xoá năm Pod load-*, ghi ~/drills/d08/answers.env. Không đụng
# namespace shop/demo hay object của d01–d07 ngoài deploy/hello. Chạy lại nhiều lần được, kể cả trên chính đầu ra của nó.
# Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
D08_KEEP_DONE=1
. "$SESSION_DIR/setup.sh"
vm_put "$SESSION_DIR/files/grpc-health.yaml" "$cp" /tmp/d08-grpc-health.yaml
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
