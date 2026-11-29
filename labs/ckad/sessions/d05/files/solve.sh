# d05 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (web-blue và Service web đã có, image agnhost đã ở
# cka-w1, cka-w2). Chạy lại được, kể cả trên chính đầu ra của nó: web-green.yaml và api.yaml không đổi thì apply là
# `unchanged`; api.yaml đưa api-stable về bản v1 (dùng lại ReplicaSet gốc), rồi pause/set env/set resources/resume và set image
# tag sai tạo lại đúng các template cũ nên Deployment dùng lại ReplicaSet đã có (cùng pod-template-hash), không sinh thêm.
set -e
k() { kubectl --request-timeout=15s "$@"; }
IMG=registry.k8s.io/e2e-test-images/agnhost:2.67.0
D=~/ckad/d05
mkdir -p $D ~/drills/d05
calls() {  # calls <service> <số lần>: gọi ClusterIP từ cka-cp, đếm phản hồi theo tên Deployment (bỏ đuôi -<hash>-<id>)
  local ip; ip=$(k -n ckad get svc "$1" -o jsonpath='{.spec.clusterIP}')
  for i in $(seq "$2"); do curl -s --max-time 2 "http://$ip:8080/" || printf lỗi; echo; done |
    sed -E 's/-[a-z0-9]+-[a-z0-9]{5}$//' | sort | uniq -c
}
until_first() {  # until_first <service> <tiền tố>: chờ (tối đa 60 giây) tới khi Service trả về Pod có tiền tố đó
  local ip end=$((SECONDS + 60)); ip=$(k -n ckad get svc "$1" -o jsonpath='{.spec.clusterIP}')
  while [ "$SECONDS" -lt "$end" ]; do
    curl -s --max-time 2 "http://$ip:8080/" | grep -q "^$2" && return 0
    sleep 1
  done
  return 1
}

echo "== blue/green: web-green từ khung \`create deploy … \$do\`, nhãn app=web,color=green"
k -n ckad create deployment web-green --image=$IMG --replicas=2 --port=8080 --dry-run=client -o json \
    -- /agnhost serve-hostname --port 8080 | python3 -c '
import json, sys
d = json.load(sys.stdin)
lab = {"app": "web", "color": "green"}
d["metadata"]["labels"] = dict(lab)
d["spec"]["selector"]["matchLabels"] = dict(lab)
d["spec"]["template"]["metadata"]["labels"] = dict(lab)
c = d["spec"]["template"]["spec"]["containers"][0]
c["readinessProbe"] = {"httpGet": {"path": "/", "port": 8080}, "periodSeconds": 5}
c["resources"] = {"requests": {"cpu": "10m", "memory": "16Mi"}, "limits": {"cpu": "50m", "memory": "32Mi"}}
d.pop("status", None); d["spec"].pop("strategy", None)
print(json.dumps(d))' | k create --dry-run=client -f - -o yaml > $D/web-green.yaml
k apply -f $D/web-green.yaml
k -n ckad rollout status deploy/web-green --timeout=180s
k -n ckad get pod -l app=web -L color
k -n ckad set selector svc web app=web,color=green
until_first web web-green-
k -n ckad get endpointslice -l kubernetes.io/service-name=web
calls web 20

echo "== canary: api-stable 4 replica + api-canary 1 replica dưới Service api (app=api)"
# Chạy lại trên đầu ra của chính nó: api-stable có thể đang paused (lần trước dừng giữa chừng) thì apply không rollout.
k -n ckad get deploy api-stable >/dev/null 2>&1 && k -n ckad rollout resume deploy/api-stable >/dev/null 2>&1 || true
cat > $D/api.yaml <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-stable
  namespace: ckad
  labels: {app: api, track: stable}
spec:
  replicas: 4
  selector:
    matchLabels: {app: api, track: stable}
  template:
    metadata:
      labels: {app: api, track: stable}
    spec:
      containers:
      - name: api
        image: $IMG
        args: ["serve-hostname", "--port", "8080"]
        env:
        - {name: API_VERSION, value: v1}
        ports:
        - containerPort: 8080
        readinessProbe:
          httpGet: {path: /, port: 8080}
          periodSeconds: 5
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-canary
  namespace: ckad
  labels: {app: api, track: canary}
spec:
  replicas: 1
  selector:
    matchLabels: {app: api, track: canary}
  template:
    metadata:
      labels: {app: api, track: canary}
    spec:
      containers:
      - name: api
        image: $IMG
        args: ["serve-hostname", "--port", "8080"]
        env:
        - {name: API_VERSION, value: v2}
        ports:
        - containerPort: 8080
        readinessProbe:
          httpGet: {path: /, port: 8080}
          periodSeconds: 5
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
---
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: ckad
  labels: {app: api}
spec:
  selector: {app: api}
  ports:
  - {port: 8080, targetPort: 8080}
EOF
k apply -f $D/api.yaml
k -n ckad rollout status deploy/api-stable --timeout=240s
k -n ckad rollout status deploy/api-canary --timeout=180s
until_first api api-
k -n ckad get endpointslice -l kubernetes.io/service-name=api
calls api 50

echo "== rolling: maxSurge 1, maxUnavailable 0; pause → set env + set resources → resume (một revision)"
k -n ckad patch deploy api-stable -p '{"spec":{"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":1,"maxUnavailable":0}}}}'
k -n ckad rollout pause deploy/api-stable
k -n ckad set env deploy/api-stable -c api API_VERSION=v2
k -n ckad set resources deploy/api-stable -c api --limits=cpu=40m,memory=32Mi
k -n ckad get rs -l app=api,track=stable
k -n ckad rollout resume deploy/api-stable
k -n ckad rollout status deploy/api-stable --timeout=240s
k -n ckad rollout history deploy/api-stable

echo "== tình huống hỏng: set image tag không tồn tại → rollout kẹt"
k -n ckad set image deploy/api-stable api=$IMG-missing
reason=""; end=$((SECONDS + 120))   # vòng chờ giới hạn theo đồng hồ (mỗi kubectl có --request-timeout=15s)
while [ "$SECONDS" -lt "$end" ]; do
  reason=$(k -n ckad get pod -l app=api,track=stable -o jsonpath='{range .items[*]}{.status.containerStatuses[0].state.waiting.reason}{"\n"}{end}' 2>/dev/null |
    grep -E '^(ErrImagePull|ImagePullBackOff)$' | head -n1 || true)
  [ -n "$reason" ] && break
  sleep 3
done
if k -n ckad rollout status deploy/api-stable --timeout=20s; then echo "d05: rollout tag sai không kẹt" >&2; exit 1; fi
k -n ckad get pod -l app=api,track=stable
ready=$(k -n ckad get pod -l app=api,track=stable -o json | python3 -c '
import json, sys
print(sum(1 for p in json.load(sys.stdin)["items"] if not p["metadata"].get("deletionTimestamp") and any(
    c["type"] == "Ready" and c["status"] == "True" for c in (p.get("status") or {}).get("conditions") or [])))')
echo "Pod mới: $reason; Pod Ready trong lúc kẹt: $ready"
[ "$reason" ] && [ "$ready" = 4 ] || { echo "d05: cần Pod tag sai ở ErrImagePull/ImagePullBackOff và 4 Pod Ready (có '$reason', $ready)" >&2; exit 1; }
printf 'STUCK_READY=%s\n' "$ready" > ~/drills/d05/answers.env
cat ~/drills/d05/answers.env
k -n ckad rollout undo deploy/api-stable
k -n ckad rollout status deploy/api-stable --timeout=180s
end=$((SECONDS + 60))   # Pod tag sai (không có container chạy) biến mất sau vài giây
while [ "$SECONDS" -lt "$end" ] && k -n ckad get pod -l app=api,track=stable -o jsonpath='{.items[*].spec.containers[0].image}' | grep -q -- -missing; do sleep 2; done
k -n ckad get rs -l app=api -o wide
calls api 50
