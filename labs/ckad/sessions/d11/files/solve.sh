# d11 — phần lời giải chạy trên cka-cp bằng user ubuntu, sau setup.sh (~/ckad/d11/ và namespace ckad-cfg trống đã có).
# Chạy lại được, kể cả trên chính đầu ra của nó:
#   1. ConfigMap app-config (--from-file), app-env (--from-env-file), app-flags (literal, immutable: true);
#   2. Secret db-cred (--from-literal, mật khẩu đọc từ ~/ckad/d11/README.txt);
#   3. ResourceQuota cfg-quota (create quota), LimitRange cfg-limits (YAML), trước mọi Pod;
#   4. Pod cfg-app không khai resources: envFrom (prefix DB_), valueFrom, items + subPath; kiểm env, tệp, resources;
#   5. hungry.yaml bị quota từ chối, QUOTA_REJECT đọc từ lời từ chối; Pod hungry bản 32Mi (~/ckad/d11/hungry-32.yaml).
# Không đụng namespace ckad, shop/demo hay object của d01–d10. Mọi lệnh có timeout.
set -e
k() { kubectl --request-timeout=15s "$@"; }
mkdir -p ~/drills/d11
cd ~/ckad/d11

echo "== 1. ConfigMap"
# create … --dry-run=client -o yaml | apply: chạy lại được (create trần báo AlreadyExists ở lần hai).
k -n ckad-cfg create configmap app-config --from-file=app.properties --dry-run=client -o yaml | k apply -f -
k -n ckad-cfg create configmap app-env --from-env-file=db.env --dry-run=client -o yaml | k apply -f -
cat > app-flags.yaml <<'EOF'
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-flags
  namespace: ckad-cfg
data:
  FEATURE_X: "on"
immutable: true
EOF
k apply -f app-flags.yaml
k -n ckad-cfg get configmap app-env -o jsonpath='{.data}{"\n"}'

echo "== 2. Secret"
PW=$(sed -n 's/^password=//p' README.txt)
[ ${#PW} -eq 16 ] || { echo "d11: không đọc được mật khẩu 16 ký tự trong README.txt" >&2; exit 1; }
k -n ckad-cfg create secret generic db-cred --from-literal=username=shop --from-literal=password="$PW" --dry-run=client -o yaml | k apply -f -
[ "$(k -n ckad-cfg get secret db-cred -o jsonpath='{.data.password}' | base64 -d)" = "$PW" ] && echo "db-cred: password khớp README.txt"

echo "== 3. Quota và LimitRange"
k -n ckad-cfg create quota cfg-quota --hard=requests.cpu=200m,requests.memory=256Mi,limits.cpu=400m,limits.memory=512Mi,pods=4 --dry-run=client -o yaml | k apply -f -
cat > cfg-limits.yaml <<'EOF'
apiVersion: v1
kind: LimitRange
metadata:
  name: cfg-limits
  namespace: ckad-cfg
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 10m
      memory: 16Mi
    default:
      cpu: 50m
      memory: 32Mi
EOF
k apply -f cfg-limits.yaml
# Quota mới tạo chưa có status: Pod tạo lúc đó bị từ chối "status unknown for quota". Chờ controller (tối đa 60 giây).
end=$((SECONDS + 60))
until [ -n "$(k -n ckad-cfg get resourcequota cfg-quota -o jsonpath='{.status.hard.pods}')" ]; do
  [ "$SECONDS" -lt "$end" ] || { echo "d11: cfg-quota chưa có status sau 60 giây" >&2; exit 1; }
  sleep 2
done

echo "== 4. Pod cfg-app"
cat > cfg-app.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: cfg-app
  namespace: ckad-cfg
  labels:
    app: cfg-app
spec:
  terminationGracePeriodSeconds: 5
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "86400"]
    envFrom:
    - secretRef:
        name: db-cred
      prefix: DB_
    - configMapRef:
        name: app-env
    env:
    - name: FEATURE_X
      valueFrom:
        configMapKeyRef:
          name: app-flags
          key: FEATURE_X
    volumeMounts:
    - name: config
      mountPath: /etc/app/app.properties
      subPath: app.properties
  volumes:
  - name: config
    configMap:
      name: app-config
      items:
      - key: app.properties
        path: app.properties
EOF
# Pod đang có mà spec khác (Pod gần như bất biến: apply bị từ chối) thì xoá (chờ tối đa 90 giây) rồi tạo lại.
k apply -f cfg-app.yaml || { timeout 120 kubectl delete -f cfg-app.yaml --timeout=90s; k apply -f cfg-app.yaml; }
k -n ckad-cfg wait --for=condition=Ready pod/cfg-app --timeout=90s
k -n ckad-cfg exec cfg-app -- sh -c 'env | grep -E "^(DB_|JAVA_OPTS|FEATURE_X)" | sed "s/^DB_password=.*/DB_password=<16 ký tự>/" | sort'
k -n ckad-cfg exec cfg-app -- sh -c 'ls -l /etc/app; sha256sum /etc/app/app.properties'
sha256sum app.properties
k -n ckad-cfg get pod cfg-app -o jsonpath='{.spec.containers[0].resources}{"\n"}{.metadata.annotations.kubernetes\.io/limit-ranger}{"\n"}'

echo "== 5. hungry"
# create --dry-run=server: không ghi gì, nên chạy lại được cả khi Pod hungry (bản 32Mi) đã có.
msg=$(k create --dry-run=server -f hungry.yaml 2>&1 || true)
echo "$msg"
rej=$(echo "$msg" | sed -n 's/.*exceeded quota: cfg-quota, requested: \([^=]*\)=.*/\1/p')
[ -n "$rej" ] || { echo "d11: hungry.yaml không bị cfg-quota từ chối như đề" >&2; exit 1; }
grep -v '^#' hungry.yaml | sed 's/memory: 300Mi/memory: 32Mi/' > hungry-32.yaml
k apply -f hungry-32.yaml || { timeout 120 kubectl delete -f hungry-32.yaml --timeout=90s; k apply -f hungry-32.yaml; }
k -n ckad-cfg wait --for=condition=Ready pod/hungry --timeout=90s
k -n ckad-cfg describe resourcequota cfg-quota
printf 'QUOTA_REJECT=%s\n' "$rej" > ~/drills/d11/answers.env
cat ~/drills/d11/answers.env
