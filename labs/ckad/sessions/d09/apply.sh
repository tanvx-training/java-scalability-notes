# d09 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image trên hai worker, ~/ckad/d09/psa-web.yaml),
# rồi files/solve.sh trên cka-cp: siết deploy/hello (patch no-op khi đã có: không rollout lại), namespace ckad-sec với nhãn
# enforce=restricted, psa-web đã sửa, Pod cap-ping (drop ALL, add NET_RAW), đếm Pod của ckad mà restricted sẽ từ chối
# (bản sao từng Pod `create --dry-run=server` vào ckad-sec), ghi ~/drills/d09/answers.env. Không gắn nhãn enforce lên ckad, không đụng namespace shop/demo
# hay object của d01–d08 ngoài deploy/hello. Chạy lại nhiều lần được, kể cả trên chính đầu ra của nó.
# Nạp bởi `lab` trên Mac (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
