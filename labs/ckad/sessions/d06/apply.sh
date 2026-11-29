# d06 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image podinfo trên hai worker, base Kustomize),
# rồi files/solve.sh trên cka-cp: release ckad-web (install chart 6.16.0 -f values.yaml, upgrade 6.17.0
# --reset-then-reuse-values --set ui.color, upgrade hỏng image.tag 6.99.0 --wait --timeout 45s, rollback về bản nâng; lịch sử khác đề thì làm lại chuỗi), helm
# template ra ~/ckad/d06/rendered.yaml, overlay ~/ckad/d06/kz/overlays/dev và `kubectl apply -k`, ghi ~/drills/d06/answers.env.
# Không đụng release shop/demo hay object của d01–d05. Chạy lại nhiều lần được. Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
