# ckad — phần đầu chạy trên cka-cp của mọi lỗi inc-* (break.sh ghép sau create_keep, NS và APP_YAML). User ubuntu, kubectl.
# Chờ apiserver (tối đa 3 phút); namespace đích đang Terminating (vd. `k delete ns` giữa hai drill) thì chờ nó biến mất (tối
# đa 3 phút); dựng app nền từ app.yaml (thay @NS@, @KEY@ = 24 hex ngẫu nhiên) bằng create_keep: object đã có thì giữ nguyên;
# rồi chờ Deployment web rollout xong (tối đa 2 phút) để lỗi gây trên một app đang khoẻ (hai Pod cũ Ready và phục vụ). web chưa
# khoẻ (lỗi trước trong cùng namespace chưa sửa) thì dừng, không chồng lỗi. Không in gì khi thành công.
set -e
k() { kubectl --request-timeout=15s "$@"; }
end=$((SECONDS + 180))
until [ "$(k get --raw /readyz 2>/dev/null)" = ok ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "lab: apiserver chưa sẵn sàng sau 3 phút" >&2; exit 1; }
  sleep 2
done
end=$((SECONDS + 180))
while [ "$(k get ns "$NS" --ignore-not-found -o jsonpath='{.status.phase}' 2>/dev/null)" = Terminating ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "lab: namespace $NS chưa xoá xong sau 3 phút, chạy lại sau" >&2; exit 1; }
  sleep 3
done
inc_key=$(head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \n')
inc_f=$(mktemp)
printf '%s\n' "$APP_YAML" | sed -e "s/@NS@/$NS/g" -e "s/@KEY@/$inc_key/g" >"$inc_f"
create_keep "$inc_f" >/dev/null || { rm -f "$inc_f"; exit 1; }
rm -f "$inc_f"
k -n "$NS" rollout status deploy/web --timeout=120s >/dev/null 2>&1 ||
  { echo "lab: Deployment web trong $NS chưa khoẻ sau 2 phút (sự cố trước chưa sửa?): k delete ns $NS rồi chạy lại" >&2; exit 1; }
