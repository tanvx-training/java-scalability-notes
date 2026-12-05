# d11 — lời giải chuẩn: chạy setup.sh (restore/selftest chỉ chạy apply.sh: image trên hai worker, tệp đề và README.txt ở
# ~/ckad/d11/, mật khẩu ở /root/.lab/ckad-d11/password, namespace ckad-cfg có dấu setup), rồi files/solve.sh trên cka-cp: ba
# ConfigMap, Secret db-cred, quota và LimitRange, Pod cfg-app, QUOTA_REJECT và Pod hungry bản 32Mi, ghi
# ~/drills/d11/answers.env. Chỉ làm trong ckad-cfg: không đụng namespace ckad, shop/demo hay object của d01–d10. Chạy lại
# nhiều lần được, kể cả trên chính đầu ra của nó (namespace có dấu thì setup.sh giữ nguyên). Nạp bởi `lab` trên Mac
# (bash 3.2, set -e).
cp="$LAB_CP"
vm "$cp" "$(cat "$LAB_ROOT/cka/sessions/s26/files/wait.sh")" >/dev/null 2>&1 || true
. "$SESSION_DIR/setup.sh"
vm "$cp" "$(cat "$SESSION_DIR/files/solve.sh")"
