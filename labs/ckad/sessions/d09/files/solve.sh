# d09 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (~/ckad/d09/psa-web.yaml đã có). Chạy lại được, kể
# cả trên chính đầu ra của nó:
#   1. siết deploy/hello bằng `kubectl patch --patch-file` (strategic merge, không `$patch: replace` nên probe của d08 giữ
#      nguyên): securityContext cấp Pod và cấp container cho cả ba container; template đã đúng thì patch là "no change",
#      không rollout; rồi `exec … id` và `touch /x`;
#   2. namespace ckad-sec với nhãn enforce=restricted;
#   3. psa-web: `create --dry-run=server` bản của đề để in lời từ chối của PodSecurity, rồi apply bản đã sửa
#      (~/ckad/d09/psa-web-fixed.yaml);
#   4. Pod cap-ping (drop ALL, add NET_RAW), ping Pod hello;
#   5. PSA_VIOLATIONS: `label --dry-run=server` trên ckad để xem cảnh báo (có thể chỉ kiểm một phần), rồi đếm chắc bằng
#      bản sao từng Pod `create --dry-run=server` vào ckad-sec (jq), ghi answers.env.
# Không gắn nhãn enforce lên ckad, không đụng shop/demo hay object của d01–d08 ngoài deploy/hello. Mọi lệnh có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d09
mkdir -p $D ~/drills/d09
cd $D

echo "== 1. siết deploy/hello"
cat > hello-secure.yaml <<'EOF'
# strategic merge patch: initContainers và containers trộn theo name, probe của d08 không bị đụng.
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        fsGroup: 10001
        seccompProfile:
          type: RuntimeDefault
      initContainers:
      - name: wait-catalog
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
      - name: log-shipper
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
      containers:
      - name: hello
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
EOF
k -n ckad patch deploy hello --patch-file hello-secure.yaml
k -n ckad rollout status deploy/hello --timeout=180s
k -n ckad get pod -l app=hello
k -n ckad exec deploy/hello -c hello -- id
k -n ckad exec deploy/hello -c hello -- touch /x 2>&1 || true

echo "== 2. namespace ckad-sec"
k get ns ckad-sec >/dev/null 2>&1 || k create ns ckad-sec
k label ns ckad-sec pod-security.kubernetes.io/enforce=restricted --overwrite
k get ns ckad-sec --show-labels

echo "== 3. psa-web"
# Bản của đề bị từ chối (create --dry-run=server: không ghi gì, kể cả khi psa-web đã có).
k create --dry-run=server -f psa-web.yaml 2>&1 || true
cat > psa-web-fixed.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: psa-web
  namespace: ckad-sec
  labels:
    app: psa-web
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 65534
    runAsGroup: 65534
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: web
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["serve-hostname", "--port", "8080"]
    ports:
    - containerPort: 8080
    readinessProbe:
      httpGet:
        path: /
        port: 8080
      periodSeconds: 5
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
EOF
# Pod đang có mà spec khác (Pod gần như bất biến: apply bị từ chối) thì xoá (chờ tối đa 90 giây) rồi tạo lại.
k apply -f psa-web-fixed.yaml || { timeout 120 kubectl delete -f psa-web-fixed.yaml --timeout=90s; k apply -f psa-web-fixed.yaml; }
k -n ckad-sec wait --for=condition=Ready pod/psa-web --timeout=90s

echo "== 4. cap-ping"
cat > cap-ping.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: cap-ping
  namespace: ckad
  labels:
    app: cap-ping
spec:
  terminationGracePeriodSeconds: 5
  containers:
  - name: ping
    image: busybox:1.37
    command: ["sleep", "86400"]
    securityContext:
      capabilities:
        drop: ["ALL"]
        add: ["NET_RAW"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
EOF
# Pod đang có mà spec khác (Pod gần như bất biến: apply bị từ chối) thì xoá (chờ tối đa 90 giây) rồi tạo lại.
k apply -f cap-ping.yaml || { timeout 120 kubectl delete -f cap-ping.yaml --timeout=90s; k apply -f cap-ping.yaml; }
k -n ckad wait --for=condition=Ready pod/cap-ping --timeout=90s
# Đích ping: Pod hello hiện tại (chưa bị xoá; ngay sau rollout Pod cũ còn Terminating), chờ tối đa 120 giây.
end=$((SECONDS + 120)); IP=""
until IP=$(k -n ckad get pod -l app=hello -o json | jq -r '[.items[] | select(.metadata.deletionTimestamp | not)]
    | if length == 1 then (.[0].status.podIP // empty) else empty end') && [ -n "$IP" ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d09: chưa có đúng một Pod hello sống có IP sau 120 giây" >&2; exit 1; }
  sleep 2
done
k -n ckad exec cap-ping -- grep Cap /proc/1/status
k -n ckad exec cap-ping -- ping -c1 -W3 "$IP"

echo "== 5. PSA_VIOLATIONS"
# Cách nhanh: bật thử enforce=restricted trên ckad bằng dry-run (không ghi gì). PodSecurity chỉ kiểm Pod đang có trong
# khoảng 1 giây: thấy dòng `only checked against the first N of M existing pods` thì số trong cảnh báo chưa đủ.
k label --dry-run=server --overwrite ns ckad pod-security.kubernetes.io/enforce=restricted 2>&1 | tee psa-dryrun.txt
# Cách chắc: mỗi Pod của ckad (trừ Pod đang kết thúc) một bản sao spec, `create --dry-run=server` vào ckad-sec (enforce
# restricted), đếm lời từ chối.
k -n ckad get pod -o json | jq '{apiVersion: "v1", kind: "List", items: [.items[] | select(.metadata.deletionTimestamp | not)
  | {apiVersion: "v1", kind: "Pod", metadata: {name: ("chk-" + .metadata.name), namespace: "ckad-sec"},
     spec: (.spec | .containers += [(.ephemeralContainers // [])[] | del(.targetContainerName)]
            | del(.ephemeralContainers, .nodeName, .priority, .preemptionPolicy, .serviceAccountName, .serviceAccount))}]}' \
  > psa-copies.json
k create --dry-run=server -f psa-copies.json -o name > psa-check.txt 2>&1 || true
grep -o 'pods "chk-[^"]*" is forbidden: violates PodSecurity "[^"]*": [^,]*' psa-check.txt || true
n=$(grep -c 'violates PodSecurity' psa-check.txt || true)
echo "Pod của ckad mà restricted sẽ từ chối: $n (được nhận: $(grep -c '^pod/' psa-check.txt || true))"
printf 'PSA_VIOLATIONS=%s\n' "$n" > ~/drills/d09/answers.env
cat ~/drills/d09/answers.env
