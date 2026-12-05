# d14 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (namespace ckad-speed có dấu, README.txt có token, bản
# ghi context ban đầu đã có). Làm 15 câu theo thứ tự của README.txt, imperative trước, YAML khi lệnh không có cờ (resources của
# Pod trần, completions/parallelism, envFrom, serviceAccountName). Chạy lại được, kể cả trên chính đầu ra của nó: object
# tạo bằng `create`/`expose` thì bỏ qua khi đã có; còn lại dùng `apply`, `set`, `label --overwrite`, `patch` (không đổi gì khi
# đã đúng). Không đổi current-context: s14 chỉ `set-context speed`. Mọi lệnh có timeout; vòng chờ theo đồng hồ.
set -e
k() { kubectl --request-timeout=15s "$@"; }
NS=ckad-speed
do="--dry-run=client -o yaml"
has() { k -n $NS get "$@" >/dev/null 2>&1; }
mkdir -p ~/ckad/d14 ~/drills/d14
cd ~/ckad/d14

echo "== s01"
k -n $NS run s01 --image=busybox:1.37 -l tier=tools $do --command -- sleep 3600 >/dev/null
cat > s01.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  labels:
    tier: tools
  name: s01
  namespace: ckad-speed
spec:
  containers:
  - command:
    - sleep
    - "3600"
    image: busybox:1.37
    name: s01
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
EOF
k apply -f s01.yaml

echo "== s02"
has deploy s02 || k -n $NS create deploy s02 --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname
k -n $NS set resources deploy s02 --requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi
k -n $NS rollout status deploy s02 --timeout=120s

echo "== s03"
k -n $NS logs deploy/s02 | grep -m1 'Serving on port' || true
has svc s02 || k -n $NS expose deploy s02 --port 80 --target-port 9376
k -n $NS get endpointslices -l kubernetes.io/service-name=s02

echo "== s04"
k -n $NS create cm s04 --from-literal=MODE=fast --from-literal=LEVEL=3 $do | k apply -f -

echo "== s05"
tok=$(sed -n 's/^ *token=//p' ~/ckad/d14/README.txt)
[ -n "$tok" ] || { echo "d14: README.txt không có dòng token=" >&2; exit 1; }
k -n $NS create secret generic s05 --from-literal=token="$tok" $do | k apply -f -

echo "== s06"
k -n $NS create job s06 --image=busybox:1.37 $do -- echo done >/dev/null
cat > s06.yaml <<'EOF'
apiVersion: batch/v1
kind: Job
metadata:
  name: s06
  namespace: ckad-speed
spec:
  completions: 3
  parallelism: 3
  template:
    metadata: {}
    spec:
      containers:
      - command:
        - echo
        - done
        image: busybox:1.37
        name: s06
        resources:
          requests:
            cpu: 10m
            memory: 16Mi
          limits:
            cpu: 50m
            memory: 32Mi
      restartPolicy: Never
status: {}
EOF
k apply -f s06.yaml

echo "== s07"
has cronjob s07 || k -n $NS create cronjob s07 --image=busybox:1.37 --schedule='*/30 * * * *' -- date
k -n $NS patch cronjob s07 -p '{"spec":{"suspend":true}}'

echo "== s08"
cat > s08.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  labels:
    run: s08
  name: s08
  namespace: ckad-speed
spec:
  containers:
  - command:
    - sleep
    - "3600"
    envFrom:
    - configMapRef:
        name: s04
    image: busybox:1.37
    name: s08
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
EOF
k apply -f s08.yaml

echo "== s09"
k -n $NS create sa s09 $do | k apply -f -
cat > s09.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  labels:
    run: s09
  name: s09
  namespace: ckad-speed
spec:
  serviceAccountName: s09
  containers:
  - command:
    - sleep
    - "3600"
    image: busybox:1.37
    name: s09
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
EOF
k apply -f s09.yaml

echo "== s10"
k -n $NS create quota s10 --hard=pods=10,requests.cpu=1 $do | k apply -f -

echo "== s11"
k -n $NS create role s11 --verb=get,list --resource=pods $do | k apply -f -
k -n $NS create rolebinding s11 --role=s11 --serviceaccount=ckad-speed:s09 $do | k apply -f -
k auth can-i list pods -n $NS --as=system:serviceaccount:ckad-speed:s09
k auth can-i delete pods -n $NS --as=system:serviceaccount:ckad-speed:s09 || true

echo "== s12"
k -n $NS label pod s01 checked=yes --overwrite
k -n $NS annotate pod s01 owner=exam --overwrite

echo "== s13"
k -n $NS set env deploy/s02 MODE=exam
k -n $NS rollout status deploy/s02 --timeout=120s

echo "== s14"
ctx=$(k config current-context)
cl=$(k config view -o jsonpath="{.contexts[?(@.name==\"$ctx\")].context.cluster}")
us=$(k config view -o jsonpath="{.contexts[?(@.name==\"$ctx\")].context.user}")
k config set-context speed --cluster="$cl" --user="$us" --namespace=ckad-speed
k config get-contexts
[ "$(k config current-context)" = "$ctx" ] || { echo "d14: current-context đã bị đổi" >&2; exit 1; }

echo "== s15"
t=$(k explain pod.spec.securityContext.runAsUser | sed -n 's/^FIELD: *runAsUser *<\(.*\)>.*/\1/p')
[ -n "$t" ] || { echo "d14: không đọc được kiểu từ kubectl explain" >&2; exit 1; }
printf 'EXPLAIN_TYPE=%s\n' "$t" > ~/drills/d14/answers.env
cat ~/drills/d14/answers.env

echo "== chờ Job s06 và Pod"
k -n $NS wait --for=condition=complete job/s06 --timeout=120s
k -n $NS wait --for=condition=Ready pod/s01 pod/s08 pod/s09 --timeout=120s
