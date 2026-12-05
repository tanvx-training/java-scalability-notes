# Lỗi inc-quota: ResourceQuota baseline hạ từ pods 10 xuống 2 (đúng số Pod đang chạy), chờ quota controller ghi
# status.hard mới (tối đa 60 giây), rồi một rollout vô hại (`set env BUILD=<4 hex>`, giá trị mới mỗi lần). Pod surge bị
# admission từ chối (event FailedCreate, exceeded quota), ReplicaSet mới 0 Pod, rollout kẹt; hai Pod cũ vẫn phục vụ.
# Namespace: INC_NS (mặc định ckad-inc-drill); app nền dựng nếu chưa có (common/). Không in gì. Nạp bởi `lab` trên Mac
# (bash 3.2, set -e).
. "$SESSION_DIR/../common/break.sh"
inc_break "$(cat <<'BODY'
k -n "$NS" patch resourcequota baseline --type=merge -p '{"spec":{"hard":{"pods":"2"}}}' >/dev/null
end=$((SECONDS + 60))
until [ "$(k -n "$NS" get resourcequota baseline -o jsonpath='{.status.hard.pods}' 2>/dev/null)" = 2 ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "lab: quota của $NS chưa cập nhật sau 60 giây" >&2; exit 1; }
  sleep 1
done
k -n "$NS" set env deploy/web BUILD=$(head -c 2 /dev/urandom | od -An -tx1 | tr -d ' \n') >/dev/null
BODY
)"
