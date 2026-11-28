# d02 — phần lời giải chạy trên cka-cp bằng user ubuntu (apply.sh đã đặt files/hello-multi.yaml vào /tmp/d02-hello-multi.yaml).
# Chạy lại được: apply cùng tệp là `unchanged`; bản tên sai trùng template của ReplicaSet tên sai đã có nên Deployment dùng
# lại nó (không sinh ReplicaSet mới, không đẩy ReplicaSet :1.2 của d01 ra khỏi revisionHistoryLimit); STATUS đo lại mỗi lần.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d02
mkdir -p $D ~/drills/d02
install -m 644 /tmp/d02-hello-multi.yaml $D/hello-multi.yaml
rm -f /tmp/d02-hello-multi.yaml

echo "== init container wait-catalog, sidecar native log-shipper, emptyDir applog"
k apply -f $D/hello-multi.yaml
k -n ckad rollout status deploy/hello --timeout=240s
for i in 1 2 3; do k get --raw /api/v1/namespaces/ckad/services/hello:8080/proxy/ >/dev/null; done
sleep 2
k -n ckad logs deploy/hello -c log-shipper --tail=3

echo "== tình huống hỏng: wait-catalog chờ catalog.shop.svc.cluster.loca (thiếu chữ l)"
sed 's/catalog\.shop\.svc\.cluster\.local/catalog.shop.svc.cluster.loca/' $D/hello-multi.yaml | k apply -f - >/dev/null
# Pod mới thuộc ReplicaSet của template tên sai: tìm theo pod-template-hash, đọc cột STATUS như `kubectl get pod` in.
status=""; pod=""
end=$((SECONDS + 120))   # vòng chờ giới hạn theo đồng hồ (mỗi kubectl có --request-timeout=15s)
while [ "$SECONDS" -lt "$end" ]; do
  h=$(k -n ckad get rs -l app=hello -o json | python3 -c '
import json, re, sys
for r in json.load(sys.stdin)["items"]:
    ic = r["spec"]["template"]["spec"].get("initContainers") or []
    if any(re.search(r"cluster\.loca(?!l)", " ".join((c.get("command") or []) + (c.get("args") or []))) for c in ic):
        print(r["metadata"]["labels"]["pod-template-hash"])' 2>/dev/null || true)
  if [ -n "$h" ]; then
    row=$(k -n ckad get pod -l app=hello,pod-template-hash=$h --no-headers 2>/dev/null | head -n1)
    pod=$(echo "$row" | awk '{print $1}'); status=$(echo "$row" | awk '{print $3}')
    # Chờ wait-catalog đã chạy vòng chờ vài lượt (log có "chờ catalog"), để STATUS là trạng thái kẹt chứ không phải lúc tạo.
    if [ -n "$pod" ] && k -n ckad logs "$pod" -c wait-catalog --tail=5 2>/dev/null | grep -q 'chờ catalog'; then break; fi
  fi
  sleep 2
done
k -n ckad get pod -l app=hello
[ -n "$pod" ] && k -n ckad logs "$pod" -c wait-catalog --tail=4 || true
k -n ckad apply -f $D/hello-multi.yaml >/dev/null
k -n ckad rollout status deploy/hello --timeout=240s
# sh của vòng chờ là PID 1 trong container, bỏ qua SIGTERM: Pod tên sai chỉ biến mất sau 30 giây grace.
[ -n "$pod" ] && k -n ckad wait --for=delete pod/"$pod" --timeout=60s >/dev/null 2>&1 || true
case "$status" in Init:*) ;; *) echo "d02: Pod chờ tên sai không ở trạng thái Init:… mà '$status'" >&2; exit 1 ;; esac
printf 'INIT_STUCK_STATUS=%s\n' "$status" > ~/drills/d02/answers.env
cat ~/drills/d02/answers.env
k -n ckad get rs -l app=hello -o wide
