# d10 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (~/ckad/d10/rejected/ và namespace ckad-adm đã có).
# Chạy lại được, kể cả trên chính đầu ra của nó:
#   1. ServiceAccount cfg-reader, Role cfg-reader (get/list/watch configmaps), RoleBinding cfg-reader; ma trận `auth can-i --as`;
#   2. Pod api-reader (curl, SA cfg-reader, token gắn tự động, đạt restricted), log liệt kê ConfigMap của ckad;
#   3. ServiceAccount hello (automountServiceAccountToken: false), `set serviceaccount` cho deploy/hello (strategic merge:
#      securityContext và probe của d08–d09 giữ nguyên; template đã đúng thì không rollout);
#   4. `create token cfg-reader --duration=10m`, giải payload bằng jq, TOKEN_AUD;
#   5. dry-run=server ba tệp đề, đọc plugin đã từ chối; bản sửa ở ~/ckad/d10/fixed/, dry-run lại; ghi answers.env.
# Không đụng shop/demo hay object của d01–d09 ngoài deploy/hello. Mọi lệnh có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
D=~/ckad/d10
mkdir -p $D/fixed ~/drills/d10
cd $D

echo "== 1. ServiceAccount, Role, RoleBinding cfg-reader"
# create … --dry-run=client -o yaml | apply: chạy lại được (create trần báo AlreadyExists ở lần hai).
k -n ckad create serviceaccount cfg-reader --dry-run=client -o yaml | k apply -f -
k -n ckad create role cfg-reader --verb=get,list,watch --resource=configmaps --dry-run=client -o yaml | k apply -f -
k -n ckad create rolebinding cfg-reader --role=cfg-reader --serviceaccount=ckad:cfg-reader --dry-run=client -o yaml | k apply -f -
for q in "list configmaps -n ckad" "get secrets -n ckad" "delete configmaps -n ckad" "list configmaps -n default" "list pods -n ckad"; do
  echo "$q: $(k auth can-i $q --as system:serviceaccount:ckad:cfg-reader || true)"
done

echo "== 2. Pod api-reader"
cat > api-reader.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: api-reader
  namespace: ckad
  labels:
    app: api-reader
spec:
  serviceAccountName: cfg-reader
  terminationGracePeriodSeconds: 5
  securityContext:
    runAsNonRoot: true
    runAsUser: 100
    runAsGroup: 101
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: reader
    image: curlimages/curl:8.23.0
    command: ["sh", "-c"]
    args:
    - |
      SA=/var/run/secrets/kubernetes.io/serviceaccount
      while true; do
        out=$(curl -sS --max-time 10 --cacert $SA/ca.crt -H "Authorization: Bearer $(cat $SA/token)" "https://kubernetes.default.svc/api/v1/namespaces/ckad/configmaps?pretty=false" 2>&1)
        echo "$(date -u +%FT%TZ) configmaps: $(echo "$out" | grep -o '"metadata":{"name":"[^"]*"' | cut -d'"' -f6 | tr '\n' ' ')$(echo "$out" | grep -oE '"reason":"[^"]*"|^curl: .*')"
        sleep 30
      done
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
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
k apply -f api-reader.yaml || { timeout 120 kubectl delete -f api-reader.yaml --timeout=90s; k apply -f api-reader.yaml; }
k -n ckad wait --for=condition=Ready pod/api-reader --timeout=90s
k -n ckad get pod api-reader -o jsonpath='{.spec.serviceAccountName} {.spec.volumes[*].name}{"\n"}'
# Lần gọi đầu chạy ngay khi container lên; chờ tối đa 40 giây cho danh sách đầu tiên.
end=$((SECONDS + 40))
until k -n ckad logs api-reader | grep -q 'kube-root-ca.crt'; do
  [ "$SECONDS" -lt "$end" ] || { echo "d10: api-reader chưa liệt kê được ConfigMap nào sau 40 giây" >&2; exit 1; }
  sleep 2
done
k -n ckad logs api-reader --tail=2

echo "== 3. ServiceAccount hello, automount tắt"
cat > sa-hello.yaml <<'EOF'
apiVersion: v1
kind: ServiceAccount
metadata:
  name: hello
  namespace: ckad
automountServiceAccountToken: false
EOF
k apply -f sa-hello.yaml
k -n ckad set serviceaccount deploy/hello hello
k -n ckad rollout status deploy/hello --timeout=180s
k -n ckad get pod -l app=hello -o jsonpath='{range .items[*]}{.metadata.name} {.spec.serviceAccountName} {.spec.volumes[*].name}{"\n"}{end}'
k -n ckad exec deploy/hello -c hello -- ls /var/run/secrets/kubernetes.io/serviceaccount 2>&1 || true

echo "== 4. Token của cfg-reader"
k -n ckad create token cfg-reader --duration=10m > token.txt
jq -R 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson | {aud, sub, iat, exp}' token.txt
aud=$(jq -rR 'split(".")[1] | gsub("-"; "+") | gsub("_"; "/") | @base64d | fromjson | .aud[0]' token.txt)

echo "== 5. Lỗi admission"
plugin() {
  case "$1" in
    *"violates PodSecurity"*) echo PodSecurity ;;
    *"exceeded quota"*|*"status unknown for quota"*) echo ResourceQuota ;;
    *"usage per Container"*|*"usage per Pod"*|*"limit to request ratio"*) echo LimitRanger ;;
    *) echo "?" ;;
  esac
}
for f in privileged third-pod big-cpu; do
  msg=$(k apply --dry-run=server -f rejected/$f.yaml 2>&1 || true)
  echo "$f.yaml: $msg"
  eval "adm_$(echo $f | tr - _)=$(plugin "$msg")"
done
cat > fixed/privileged.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: privileged
  namespace: ckad-adm
  labels:
    app: privileged
spec:
  containers:
  - name: tools
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
EOF
cat > fixed/big-cpu.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: big-cpu
  namespace: ckad-adm
  labels:
    app: big-cpu
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    resources:
      requests:
        cpu: 50m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
EOF
cat > fixed/third-pod.yaml <<'EOF'
apiVersion: v1
kind: ResourceQuota
metadata:
  name: adm-quota
  namespace: ckad-adm
spec:
  hard:
    pods: "3"
EOF
for f in privileged big-cpu third-pod; do
  echo "fixed/$f.yaml: $(k apply --dry-run=server -f fixed/$f.yaml 2>&1 || true)"
done
printf 'TOKEN_AUD=%s\nADM_PRIVILEGED=%s\nADM_THIRD_POD=%s\nADM_BIG_CPU=%s\n' "$aud" "$adm_privileged" "$adm_third_pod" "$adm_big_cpu" > ~/drills/d10/answers.env
cat ~/drills/d10/answers.env
