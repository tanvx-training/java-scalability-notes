# d12 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: chờ cert-manager bằng s39/files/wait-cm.sh,
# Certificate ckad-api hỏng, tệp reason ở /root/.lab/ckad-d12/reason), rồi files/solve.sh trên cka-cp: Issuer
# ckad-selfsigned, Certificate ckad-web, sửa issuerRef của ckad-api, hai ShopFeature, ghi ~/drills/d12/answers.env. Chạy
# ngay sau khi VM bật lại vẫn được: chờ apiserver (s26/files/wait.sh) rồi cert-manager trước khi tạo CR, và mọi lần tạo CR của
# cert-manager thử lại khi webhook chưa nhận. Không tạo Pod, không đụng namespace shop, cert-manager hay object của d01–d11.
# Chạy lại nhiều lần được, kể cả trên chính đầu ra của nó. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
