@@@ ckad-en-secret-01
comp: en-secret
level: 1
minutes: 5
title: Secret từ giá trị chữ và đưa vào biến môi trường
context: namespace `orders-db`
docs: Distribute Credentials Securely Using Secrets | https://kubernetes.io/docs/tasks/inject-data-application/distribute-credentials-secure/
refs: ckadbook-19
@@task
1. Trong namespace `orders-db`, tạo Secret `db-login` với `username` là `orders_app` và `password` là `Qx7$kd!2mZ`.
2. Tạo Pod `orders-client` (image `busybox:1.36`, lệnh `sleep 3600`) có biến môi trường `DB_USER` lấy từ key `username` và `DB_PASSWORD` lấy từ key `password` của Secret đó.
@@setup
```bash
kubectl create namespace orders-db
```
@@solution
Mật khẩu có `$` và `!` nên phải đặt trong nháy đơn để shell không diễn giải.

```bash
kubectl -n orders-db create secret generic db-login \
  --from-literal=username=orders_app --from-literal=password='Qx7$kd!2mZ'
kubectl -n orders-db run orders-client --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > client.yaml
```

Đề đặt tên biến khác tên key nên khai báo từng biến bằng `secretKeyRef`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: orders-client
  namespace: orders-db
spec:
  containers:
  - name: orders-client
    image: busybox:1.36
    command: ["sleep", "3600"]
    env:
    - name: DB_USER
      valueFrom:
        secretKeyRef:
          name: db-login
          key: username
    - name: DB_PASSWORD
      valueFrom:
        secretKeyRef:
          name: db-login
          key: password
```

```bash
kubectl apply -f client.yaml
```
@@check
```bash
kubectl -n orders-db exec orders-client -- sh -c 'echo "$DB_USER $DB_PASSWORD"'   # orders_app Qx7$kd!2mZ
kubectl -n orders-db get secret db-login -o jsonpath='{.data.password}' | base64 -d; echo   # Qx7$kd!2mZ
```
@@traps
- Dùng nháy kép cho mật khẩu thì shell thay `$kd` bằng chuỗi rỗng, Secret lưu sai giá trị mà không báo lỗi.
- Tự mã hoá base64 rồi đưa vào `--from-literal` làm giá trị bị mã hoá hai lần.

@@@ ckad-en-secret-02
comp: en-secret
level: 1
minutes: 3
title: Giải mã giá trị trong Secret có sẵn và ghi ra tệp
context: namespace `vault-ops`
docs: Managing Secrets using kubectl | https://kubernetes.io/docs/tasks/configmap-secret/managing-secret-using-kubectl/
refs: ckadbook-19
@@task
Namespace `vault-ops` có Secret `legacy-backup`.

1. Ghi giá trị đã giải mã của key `admin.password` vào tệp `/opt/course/2/password.txt`.
2. Ghi giá trị đã giải mã của key `token` vào tệp `/opt/course/2/token.txt`.
@@setup
```bash
kubectl create namespace vault-ops
kubectl -n vault-ops create secret generic legacy-backup \
  --from-literal=admin.password='Tr0ub4dor-3' --from-literal=token='bk-9f31a7'
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Lấy từng trường bằng `jsonpath` rồi giải mã. Key có dấu chấm phải thoát dấu chấm bằng `\.` trong biểu thức.

```bash
kubectl -n vault-ops get secret legacy-backup \
  -o jsonpath='{.data.admin\.password}' | base64 -d > /opt/course/2/password.txt
kubectl -n vault-ops get secret legacy-backup \
  -o jsonpath='{.data.token}' | base64 -d > /opt/course/2/token.txt
```
@@check
```bash
cat /opt/course/2/password.txt; echo    # Tr0ub4dor-3
cat /opt/course/2/token.txt; echo       # bk-9f31a7
```
@@traps
- Viết `{.data.admin.password}` thì jsonpath tìm trường lồng nhau, không thấy gì và tệp kết quả rỗng.
- `kubectl describe secret` chỉ hiện số byte, không hiện giá trị; `get -o yaml` cho chuỗi base64, chép thẳng vào tệp là sai.

@@@ ckad-en-secret-03
comp: en-secret
level: 2
minutes: 6
title: Mount một key của Secret thành tệp chỉ chủ sở hữu đọc được
context: namespace `partner-api`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckadbook-19
@@task
Namespace `partner-api` có Secret `api-keys` gồm hai key `primary` và `secondary`.

Tạo Pod `partner-client` (image `busybox:1.36`, lệnh `sleep 3600`) sao cho:

- Chỉ key `primary` xuất hiện trong container, tại đường dẫn `/etc/keys/api.key`.
- Tệp có quyền `0400`.
- Volume được mount ở chế độ chỉ đọc.
@@setup
```bash
kubectl create namespace partner-api
kubectl -n partner-api create secret generic api-keys \
  --from-literal=primary=pk-live-111 --from-literal=secondary=pk-live-222
```
@@solution
Sinh khung Pod, sau đó thêm volume kiểu `secret`: `items` chọn key và đổi tên tệp, `defaultMode` đặt quyền.

```bash
kubectl -n partner-api run partner-client --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > partner.yaml
```

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: partner-client
  namespace: partner-api
spec:
  containers:
  - name: partner-client
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: keys
      mountPath: /etc/keys
      readOnly: true
  volumes:
  - name: keys
    secret:
      secretName: api-keys
      defaultMode: 0400
      items:
      - key: primary
        path: api.key
```

```bash
kubectl apply -f partner.yaml
```
@@check
```bash
kubectl -n partner-api exec partner-client -- ls /etc/keys                     # chỉ có api.key
kubectl -n partner-api exec partner-client -- stat -L -c %a /etc/keys/api.key  # 400
kubectl -n partner-api exec partner-client -- cat /etc/keys/api.key            # pk-live-111
```
@@traps
- Trong volume Secret trường là `secretName`, không phải `name` như ở ConfigMap; viết sai thì apply bị từ chối.
- `defaultMode: 400` không có số 0 đứng đầu là số thập phân, cho ra quyền khác `0400`.
- `ls -l` trên tệp mount chỉ thấy symlink; dùng `stat -L` để xem quyền của tệp đích.

@@@ ckad-en-secret-04
comp: en-secret
level: 2
minutes: 6
title: Đóng gói chứng chỉ và khoá riêng cho một Pod
context: namespace `shop-front`
docs: Secrets (TLS) | https://kubernetes.io/docs/concepts/configuration/secret/#tls-secrets
refs: ckadbook-19
@@task
Chứng chỉ `/opt/course/4/tls.crt` và khoá riêng `/opt/course/4/tls.key` đã có sẵn.

1. Trong namespace `shop-front`, tạo Secret `shop-tls` có kiểu `kubernetes.io/tls` từ hai tệp trên.
2. Tạo Pod `tls-terminator` (image `nginx:1.27-alpine`) mount Secret này tại thư mục `/etc/nginx/tls`, chỉ đọc.
@@setup
```bash
kubectl create namespace shop-front
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj '/CN=shop.example.com' \
  -keyout /opt/course/4/tls.key -out /opt/course/4/tls.crt
```
@@solution
`kubectl create secret tls` tự đặt đúng kiểu và đặt tên hai key là `tls.crt`, `tls.key`.

```bash
kubectl -n shop-front create secret tls shop-tls \
  --cert=/opt/course/4/tls.crt --key=/opt/course/4/tls.key
kubectl -n shop-front run tls-terminator --image=nginx:1.27-alpine \
  --dry-run=client -o yaml > tls-pod.yaml
```

Thêm volume vào tệp vừa sinh cho giống như sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: tls-terminator
  namespace: shop-front
spec:
  containers:
  - name: tls-terminator
    image: nginx:1.27-alpine
    volumeMounts:
    - name: tls
      mountPath: /etc/nginx/tls
      readOnly: true
  volumes:
  - name: tls
    secret:
      secretName: shop-tls
```

```bash
kubectl apply -f tls-pod.yaml
```
@@check
```bash
kubectl -n shop-front get secret shop-tls -o jsonpath='{.type}{"\n"}'     # kubernetes.io/tls
kubectl -n shop-front exec tls-terminator -- ls /etc/nginx/tls            # tls.crt tls.key
```
@@traps
- `create secret generic --from-file` cho ra kiểu `Opaque`, không đạt yêu cầu kiểu `kubernetes.io/tls`; kiểu của Secret không sửa được, phải tạo lại.
- Đảo `--cert` và `--key` thì lệnh báo lỗi vì không phân tích được cặp khoá.

@@@ ckad-en-secret-05
comp: en-secret
level: 2
minutes: 7
title: Thông tin đăng nhập registry dùng chung qua ServiceAccount
context: namespace `build-farm`
docs: Pull an Image from a Private Registry | https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/
docs: Configure Service Accounts for Pods | https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/
refs: ckadbook-19, ckadbook-17
@@task
Trong namespace `build-farm` đã có ServiceAccount `builder`.

1. Tạo Secret `registry-cred` kiểu dành cho Docker registry: server `registry.example.com`, user `ci-bot`, mật khẩu `R3g!stry-pw`.
2. Cấu hình để mọi Pod mới dùng ServiceAccount `builder` tự động có Secret này làm thông tin kéo image.
3. Tạo Pod `agent` (image `nginx:1.27-alpine`) dùng ServiceAccount `builder`. Không khai báo `imagePullSecrets` trong manifest của Pod.
@@setup
```bash
kubectl create namespace build-farm
kubectl -n build-farm create serviceaccount builder
```
@@solution
`imagePullSecrets` đặt trên ServiceAccount được admission controller chèn vào Pod lúc tạo.

```bash
kubectl -n build-farm create secret docker-registry registry-cred \
  --docker-server=registry.example.com --docker-username=ci-bot \
  --docker-password='R3g!stry-pw'
kubectl -n build-farm patch serviceaccount builder \
  -p '{"imagePullSecrets":[{"name":"registry-cred"}]}'
```

Tạo Pod sau khi đã patch, vì Pod tạo trước không được cập nhật.

```bash
kubectl -n build-farm run agent --image=nginx:1.27-alpine \
  --overrides='{"spec":{"serviceAccountName":"builder"}}'
```
@@check
```bash
kubectl -n build-farm get secret registry-cred -o jsonpath='{.type}{"\n"}'   # kubernetes.io/dockerconfigjson
kubectl -n build-farm get pod agent \
  -o jsonpath='{.spec.serviceAccountName} {.spec.imagePullSecrets[0].name}{"\n"}'   # builder registry-cred
```
@@traps
- Tạo Pod trước khi patch ServiceAccount thì Pod không có `imagePullSecrets`; phải xoá và tạo lại.
- `imagePullSecrets` là trường của ServiceAccount và `spec` của Pod; thêm Secret vào trường `secrets` của ServiceAccount không giúp kéo image.

@@@ ckad-en-secret-06
comp: en-secret
level: 3
minutes: 9
title: Pod của dịch vụ thanh toán không khởi động sau khi triển khai
context: namespaces `billing` và `billing-shared`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckadbook-19, ckadbook-15
@@task
Deployment `invoice-api` trong namespace `billing` không có Pod nào Ready. Nhóm hạ tầng cho biết thông tin đăng nhập cơ sở dữ liệu của dịch vụ được họ lưu ở namespace `billing-shared`.

Làm cho Deployment chạy được mà không sửa Deployment, và không sửa hay xoá gì trong `billing-shared`. Giá trị đăng nhập phải đúng như của nhóm hạ tầng.
@@setup
```bash
kubectl create namespace billing
kubectl create namespace billing-shared
kubectl -n billing-shared create secret generic db-credentials \
  --from-literal=DB_USER=invoice_rw --from-literal=DB_PASS='n8Vr-2kLp'
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: invoice-api
  namespace: billing
spec:
  replicas: 2
  selector:
    matchLabels:
      app: invoice-api
  template:
    metadata:
      labels:
        app: invoice-api
    spec:
      containers:
      - name: api
        image: nginx:1.27-alpine
        env:
        - name: DB_USERNAME
          valueFrom:
            secretKeyRef:
              name: invoice-db
              key: username
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: invoice-db
              key: password
EOF
```
@@solution
Pod báo `CreateContainerConfigError`; Events cho biết không tìm thấy Secret. Xem Deployment cần tên Secret và key nào, rồi so với Secret nguồn.

```bash
kubectl -n billing get pods
kubectl -n billing describe pod -l app=invoice-api
kubectl -n billing get deployment invoice-api -o yaml
kubectl -n billing-shared get secret db-credentials -o yaml
```

Pod chỉ tham chiếu được Secret trong cùng namespace. Cần Secret `invoice-db` trong `billing` với key `username`, `password`, khác tên key `DB_USER`, `DB_PASS` của nguồn. Vì vậy không chép nguyên YAML mà giải mã rồi tạo mới.

```bash
DBU=$(kubectl -n billing-shared get secret db-credentials -o jsonpath='{.data.DB_USER}' | base64 -d)
DBP=$(kubectl -n billing-shared get secret db-credentials -o jsonpath='{.data.DB_PASS}' | base64 -d)
kubectl -n billing create secret generic invoice-db \
  --from-literal=username="$DBU" --from-literal=password="$DBP"
kubectl -n billing rollout status deployment/invoice-api
```

kubelet tự thử lại, Pod sẽ chạy sau ít phút; muốn nhanh thì xoá Pod bằng `kubectl -n billing delete pod -l app=invoice-api`.
@@check
```bash
kubectl -n billing get deployment invoice-api                     # READY 2/2
kubectl -n billing exec deploy/invoice-api -- sh -c 'echo "$DB_USERNAME $DB_PASSWORD"'   # invoice_rw n8Vr-2kLp
kubectl -n billing-shared get secret db-credentials               # vẫn còn nguyên
```
@@traps
- Chép YAML của Secret sang namespace mới mà chỉ đổi `name` thì key vẫn là `DB_USER`, `DB_PASS`, Pod tiếp tục lỗi vì thiếu `username`.
- `secretKeyRef` không có trường namespace; không thể trỏ Deployment sang Secret của `billing-shared`.
@@@ ckad-en-secret-07
comp: en-secret
level: 1
minutes: 5
title: Secret: tạo, mount và decode
context: namespace `saturn`
docs: Distribute Credentials Securely Using Secrets | https://kubernetes.io/docs/tasks/inject-data-application/distribute-credentials-secure/
@@task
Làm việc trong namespace `saturn` (tạo nếu chưa có). Ứng dụng cần credentials của database dưới dạng file read-only trong container, và bạn phải chứng minh được cách decode giá trị Secret từ bên ngoài.

1. Tạo Secret generic tên `db-cred` trong namespace `saturn` với 2 key: `user=admin` và `password=S3cret123`.
2. Tạo Pod `sec-pod` dùng image `busybox:1.36` chạy `sleep 3600`, mount Secret tại `/etc/creds` với `readOnly: true`.
3. Decode giá trị `password` từ Secret chỉ bằng `kubectl` + `base64` (KHÔNG exec vào pod).
@@hints
- `kubectl create secret generic db-cred --from-literal=... --from-literal=... -n saturn`.
- Decode: `kubectl get secret db-cred -o jsonpath='{.data.password}' | base64 -d`.
@@solution
```bash
kubectl create ns saturn    # bỏ qua nếu đã có
kubectl create secret generic db-cred -n saturn \
  --from-literal=user=admin \
  --from-literal=password=S3cret123
```

YAML hoàn chỉnh cho Pod (`sec-pod.yaml`):

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sec-pod
  namespace: saturn
spec:
  containers:
  - name: sec-pod
    image: busybox:1.36
    command: ['sleep', '3600']
    volumeMounts:
    - name: creds
      mountPath: /etc/creds
      readOnly: true
  volumes:
  - name: creds
    secret:
      secretName: db-cred
```

```bash
kubectl apply -f sec-pod.yaml

# Decode không cần exec:
kubectl get secret db-cred -n saturn -o jsonpath='{.data.password}' | base64 -d
# S3cret123
```
@@check
```bash
kubectl get secret db-cred -n saturn
# TYPE = Opaque, DATA = 2

kubectl exec sec-pod -n saturn -- ls /etc/creds
# password  user

kubectl exec sec-pod -n saturn -- cat /etc/creds/password
# S3cret123   (trong container file đã ở dạng plaintext)

kubectl get secret db-cred -n saturn -o jsonpath='{.data.password}' | base64 -d
# S3cret123
```
@@traps
- Tự mã hoá bằng `echo 'S3cret123' | base64` rồi dán vào `data` sẽ kèm cả ký tự xuống dòng; dùng `--from-literal` hoặc `echo -n`.
- Lấy `.data.password` rồi quên `base64 -d` là ghi ra giá trị còn mã hoá.
