# d01 — phần lời giải chạy trên cka-cp bằng user ubuntu (apply.sh đã đặt bốn tệp của files/ vào /tmp/d01/ và cài podman).
# Chạy lại được: build dùng cache của podman (cùng image ID), worker đã có đúng image ID thì không nạp lại, Deployment bằng
# `kubectl apply`, tình huống hỏng đo lại mỗi lần rồi trả về 1.1.
set -e
k() { kubectl --request-timeout=15s "$@"; }
IMG=localhost/shop/hello
D=~/ckad/d01
mkdir -p $D ~/drills/d01
for f in HelloShop.java Dockerfile.single Dockerfile hello.yaml; do install -m 644 /tmp/d01/$f $D/$f; done
rm -rf /tmp/d01
cd $D

echo "== podman build: $IMG:1.0 (một stage) và $IMG:1.1 (multi-stage, USER 10001)"
podman build -q -t $IMG:1.0 -f Dockerfile.single . >/dev/null
podman build -q -t $IMG:1.1 -f Dockerfile . >/dev/null
podman images --format '{{.Repository}}:{{.Tag}} {{.Size}}' | grep "^$IMG:"
podman image inspect $IMG:1.1 --format 'User={{.Config.User}}'

echo "== chạy thử :1.1 bằng podman (cổng 18080)"
podman rm -f hello-test >/dev/null 2>&1 || true
podman run --rm -d --name hello-test -p 18080:8080 $IMG:1.1 >/dev/null
body=""; for i in $(seq 1 30); do body=$(curl -s --max-time 2 http://127.0.0.1:18080/ || true); [ -n "$body" ] && break; sleep 1; done
podman stop -t 2 hello-test >/dev/null
echo "curl :18080/ → $body"
case "$body" in "hello-shop 1.1 uid=10001") ;; *) echo "d01: podman run :1.1 trả '$body'" >&2; exit 1 ;; esac

echo "== podman save --format oci-archive → $D/hello-1.1.tar"
rm -f $D/hello-1.1.tar
podman save -q --format oci-archive -o $D/hello-1.1.tar $IMG:1.1
ls -lh $D/hello-1.1.tar | awk '{print $5, $9}'

id=$(podman image inspect $IMG:1.1 --format '{{.Id}}')
for w in cka-w1 cka-w2; do
  got=$(ssh -o BatchMode=yes -o ConnectTimeout=5 $w "sudo crictl inspecti -o go-template --template '{{.status.id}}' $IMG:1.1" 2>/dev/null || true)
  if [ "$got" = "sha256:$id" ]; then echo "$w: đã có $IMG:1.1 (cùng image ID)"; continue; fi
  scp -q -o BatchMode=yes $D/hello-1.1.tar $w:/tmp/hello-1.1.tar
  ssh -o BatchMode=yes $w "sudo ctr -n k8s.io images import /tmp/hello-1.1.tar && rm -f /tmp/hello-1.1.tar"
done

echo "== namespace ckad, Deployment và Service hello"
cat <<'NS' | k apply -f - >/dev/null
apiVersion: v1
kind: Namespace
metadata:
  name: ckad
  labels:
    app.kubernetes.io/part-of: ckad
NS
k apply -f $D/hello.yaml
k -n ckad rollout status deploy/hello --timeout=180s

echo "== tình huống hỏng: tag 1.2 không có trong containerd của worker"
k -n ckad set image deploy/hello hello=$IMG:1.2 >/dev/null
reason=""
end=$((SECONDS + 120))   # vòng chờ giới hạn theo đồng hồ (mỗi kubectl có --request-timeout=15s)
while [ "$SECONDS" -lt "$end" ]; do
  reason=$(k -n ckad get pod -l app=hello -o jsonpath="{range .items[?(@.spec.containers[0].image==\"$IMG:1.2\")]}{.status.containerStatuses[0].state.waiting.reason}{end}" 2>/dev/null)
  case "$reason" in ''|ContainerCreating) sleep 2 ;; *) break ;; esac
done
k -n ckad get pod -l app=hello
k -n ckad apply -f $D/hello.yaml >/dev/null
k -n ckad rollout status deploy/hello --timeout=180s
# Chờ Pod :1.2 (đang kết thúc) biến hẳn, tối đa 60 giây theo đồng hồ, để trạng thái sau apply sạch.
end=$(($(date +%s) + 60))
while k -n ckad get pod -l app=hello -o jsonpath='{range .items[*]}{.spec.containers[0].image}{"\n"}{end}' 2>/dev/null | grep -q ':1\.2$' \
  && [ "$(date +%s)" -lt "$end" ]; do sleep 2; done
[ "$reason" = ErrImageNeverPull ] || { echo "d01: Pod dùng tag 1.2 không báo ErrImageNeverPull mà '$reason'" >&2; exit 1; }
printf 'BROKEN_IMAGE_REASON=%s\n' "$reason" > ~/drills/d01/answers.env
cat ~/drills/d01/answers.env
