# d04 — phần lời giải chạy trên cka-cp bằng user ubuntu (apply.sh đã đặt hello-info.yaml, cache-hog.yaml vào /tmp/d04/).
# Chạy lại được: hello-info.yaml không đổi thì apply là `unchanged` và giữ Pod; Pod khác tệp (spec Pod gần như bất biến) thì
# xoá Pod, chờ PVC ephemeral của nó bị dọn, rồi tạo lại; cache-hog chạy lại mỗi lần, bằng chứng và reason đo lại.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d04
mkdir -p $D ~/drills/d04
for f in hello-info.yaml cache-hog.yaml; do install -m 644 /tmp/d04/$f $D/$f; done
rm -rf /tmp/d04

echo "== hello-info: Downward API, projected volume, emptyDir Memory, generic ephemeral volume"
if ! k apply -f $D/hello-info.yaml 2>/tmp/d04-apply.err; then
  grep -q -E 'Forbidden|immutable' /tmp/d04-apply.err || { cat /tmp/d04-apply.err >&2; exit 1; }
  k -n ckad delete pod hello-info --wait=true --timeout=120s
  k -n ckad wait --for=delete pvc/hello-info-scratch --timeout=120s 2>/dev/null || true
  k apply -f $D/hello-info.yaml
fi
rm -f /tmp/d04-apply.err
k -n ckad wait --for=condition=Ready pod/hello-info --timeout=180s
k -n ckad get pod hello-info -o wide
k -n ckad exec hello-info -- sh -c 'echo POD_NAME=$POD_NAME POD_IP=$POD_IP MEM_LIMIT_MI=$MEM_LIMIT_MI; ls /etc/shop; cat /etc/shop/labels; echo; df -k /cache /scratch'
k -n ckad get pvc hello-info-scratch
k -n ckad exec hello-info -- cat /etc/shop/token | python3 -c '
import base64, json, sys
p = sys.stdin.read().split(".")[1]
c = json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)))
print("aud", c["aud"], "iss", c["iss"], "sống", c["exp"] - c["iat"], "giây", "sub", c["sub"])'

echo "== emptyDir Memory đầy: ghi 32Mi vào /cache 16Mi"
k -n ckad exec hello-info -- sh -c 'echo memory.current trước: $(cat /sys/fs/cgroup/memory.current); dd if=/dev/zero of=/cache/fill bs=1M count=32 2>&1 | head -2; df -k /cache | tail -1; echo memory.current sau: $(cat /sys/fs/cgroup/memory.current); rm -f /cache/fill' || true

echo "== tình huống hỏng: cache-hog ghi 32Mi vào emptyDir sizeLimit 16Mi"
k -n ckad delete pod cache-hog --ignore-not-found --wait=true --timeout=60s
k apply -f $D/cache-hog.yaml
phase=""; t0=$SECONDS; end=$((SECONDS + 240))   # vòng chờ giới hạn theo đồng hồ (mỗi kubectl có --request-timeout=15s)
while [ "$SECONDS" -lt "$end" ]; do
  phase=$(k -n ckad get pod cache-hog -o jsonpath='{.status.phase}' 2>/dev/null || true)
  [ "$phase" = Failed ] && break
  sleep 5
done
echo "cache-hog: $phase sau khoảng $((SECONDS - t0)) giây"
k -n ckad get pod cache-hog -o yaml > ~/drills/d04/cache-hog.yaml
reason=$(k -n ckad get pod cache-hog -o jsonpath='{.status.reason}')
k -n ckad get pod cache-hog -o jsonpath='{.status.phase} {.status.reason}: {.status.message}{"\n"}'
k -n ckad get events --field-selector involvedObject.name=cache-hog -o custom-columns=REASON:.reason,MESSAGE:.message
k -n ckad delete pod cache-hog --wait=true --timeout=60s
[ "$reason" = Evicted ] || { echo "d04: cache-hog không bị evict mà '$phase/$reason'" >&2; exit 1; }
printf 'EVICT_REASON=%s\n' "$reason" > ~/drills/d04/answers.env
cat ~/drills/d04/answers.env
k -n ckad get pod,pvc
