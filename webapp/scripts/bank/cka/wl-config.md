@@@ cka-wl-config-01
comp: wl-config
level: 1
minutes: 4
title: Tạo ConfigMap từ tệp cấu hình và Secret từ giá trị cho sẵn
context: namespace `crm-01`
docs: ConfigMaps | https://kubernetes.io/docs/concepts/configuration/configmap/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-10
@@task
Trong namespace `crm-01`:

1. Tạo ConfigMap `crm-config` gồm key `application.properties` có nội dung là tệp `/opt/course/1/crm.properties`, và key `LOG_LEVEL` có giá trị `warn`.
2. Tạo Secret loại generic `crm-db` với key `username` có giá trị `crm_app` và key `password` có giá trị `S3cure-crm-77`.
@@setup
```bash
kubectl create namespace crm-01
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
printf 'server.port=8080\nfeature.export=true\n' > /opt/course/1/crm.properties
```
@@solution
Cả hai đối tượng tạo được bằng một lệnh. Cú pháp `--from-file=<key>=<đường dẫn>` đặt tên key khác tên tệp, và dùng chung được với `--from-literal`.

```bash
kubectl -n crm-01 create configmap crm-config \
  --from-file=application.properties=/opt/course/1/crm.properties \
  --from-literal=LOG_LEVEL=warn
kubectl -n crm-01 create secret generic crm-db \
  --from-literal=username=crm_app \
  --from-literal=password='S3cure-crm-77'
```
@@check
```bash
kubectl -n crm-01 describe configmap crm-config   # key application.properties và LOG_LEVEL
kubectl -n crm-01 get secret crm-db -o jsonpath='{.data.username}' | base64 -d; echo   # crm_app
kubectl -n crm-01 get secret crm-db -o jsonpath='{.data.password}' | base64 -d; echo   # S3cure-crm-77
```
@@traps
- Bỏ phần `application.properties=` thì key mang tên tệp `crm.properties`, ứng dụng tham chiếu key đúng tên sẽ không tìm thấy.
- Dùng `--from-env-file` sẽ tách từng dòng thành một key riêng, và cờ này không dùng chung được với `--from-literal`.

@@@ cka-wl-config-02
comp: wl-config
level: 2
minutes: 7
title: Đưa ConfigMap và Secret vào biến môi trường của Deployment
context: namespace `booking`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-10
@@task
Namespace `booking` có Deployment `reservation`, ConfigMap `reservation-env` và Secret `reservation-db`.

Sửa Deployment `reservation` sao cho:

1. Mọi key của ConfigMap `reservation-env` trở thành biến môi trường cùng tên trong container.
2. Biến môi trường `DB_PASSWORD` lấy giá trị từ key `password` của Secret `reservation-db`.

Không ghi giá trị trực tiếp vào Deployment. Chờ rollout hoàn tất.
@@setup
```bash
kubectl create namespace booking
kubectl -n booking create configmap reservation-env --from-literal=APP_MODE=production --from-literal=MAX_SEATS=8
kubectl -n booking create secret generic reservation-db --from-literal=password='Rsv-2041-pw'
kubectl -n booking create deployment reservation --image=nginx:1.27 --replicas=2
kubectl -n booking rollout status deployment/reservation
```
@@solution
Đề cần cả `envFrom` lẫn một biến đặt tên riêng lấy từ Secret. `kubectl set env --from` chỉ suy tên biến từ tên key và không tạo ra `envFrom`, nên sửa thẳng YAML là gọn nhất.

```bash
kubectl -n booking edit deployment reservation
```

Thêm vào container `nginx` (cùng mức thụt với `image`):

```yaml
envFrom:
- configMapRef:
    name: reservation-env
env:
- name: DB_PASSWORD
  valueFrom:
    secretKeyRef:
      name: reservation-db
      key: password
```

```bash
kubectl -n booking rollout status deployment/reservation
```
@@check
```bash
kubectl -n booking exec deploy/reservation -- printenv APP_MODE MAX_SEATS DB_PASSWORD   # production, 8, Rsv-2041-pw
kubectl -n booking get deployment reservation -o yaml | grep -A3 -E 'configMapRef|secretKeyRef'   # tham chiếu, không có giá trị trực tiếp
```
@@traps
- `envFrom` dùng `configMapRef`, còn `env[].valueFrom` dùng `configMapKeyRef` hoặc `secretKeyRef`; nhầm hai bộ tên này thì API server từ chối manifest.
- Đặt `envFrom` ngang mức `containers` thay vì bên trong container khiến trường không hợp lệ và thay đổi không được lưu.

@@@ cka-wl-config-03
comp: wl-config
level: 2
minutes: 8
title: Mount tệp cấu hình và khoá bí mật vào Pod
context: namespace `reports`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckabook-10, ckabook-15
@@task
Namespace `reports` đã có ConfigMap `portal-config` (key `env.json`) và Secret `portal-token` (key `token`).

Tạo Pod `portal` dùng image `nginx:1.27` sao cho:

1. Key `env.json` xuất hiện tại `/usr/share/nginx/html/env.json`, các tệp có sẵn trong thư mục đó (như `index.html`) vẫn còn.
2. Secret được mount chỉ đọc tại thư mục `/etc/portal`, key `token` xuất hiện với tên tệp `api.token` và quyền `0400`.
@@setup
```bash
kubectl create namespace reports
kubectl -n reports create configmap portal-config --from-literal=env.json='{"region":"ap-south"}'
kubectl -n reports create secret generic portal-token --from-literal=token='tk-93af21'
```
@@solution
Sinh khung Pod bằng `--dry-run`, rồi thêm volume. Mount một tệp vào thư mục có sẵn phải dùng `subPath`, nếu không cả thư mục bị volume che mất.

```bash
kubectl -n reports run portal --image=nginx:1.27 --dry-run=client -o yaml > portal.yaml
```

Sửa `portal.yaml` thành:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: portal
  namespace: reports
spec:
  containers:
  - name: portal
    image: nginx:1.27
    volumeMounts:
    - name: config
      mountPath: /usr/share/nginx/html/env.json
      subPath: env.json
    - name: token
      mountPath: /etc/portal
      readOnly: true
  volumes:
  - name: config
    configMap:
      name: portal-config
  - name: token
    secret:
      secretName: portal-token
      defaultMode: 0400
      items:
      - key: token
        path: api.token
```

```bash
kubectl apply -f portal.yaml
kubectl -n reports wait --for=condition=Ready pod/portal
```
@@check
```bash
kubectl -n reports exec portal -- ls /usr/share/nginx/html            # có index.html và env.json
kubectl -n reports exec portal -- cat /usr/share/nginx/html/env.json  # {"region":"ap-south"}
kubectl -n reports exec portal -- stat -L -c '%a' /etc/portal/api.token   # 400
kubectl -n reports exec portal -- cat /etc/portal/api.token           # tk-93af21
```
@@traps
- Mount ConfigMap vào `/usr/share/nginx/html` mà không có `subPath` làm `index.html` biến mất khỏi container.
- Volume Secret khai báo bằng `secretName`, còn volume ConfigMap dùng `name`; viết lẫn hai trường này thì manifest bị từ chối.
- Ghi `defaultMode: 400` (không có số 0 đầu) được hiểu là số thập phân 400, cho ra quyền khác với `0400`.

@@@ cka-wl-config-04
comp: wl-config
level: 2
minutes: 7
title: Trích giá trị Secret cũ và đổi mật khẩu cho ứng dụng
context: namespace `notify`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-10
@@task
Deployment `mailer` trong namespace `notify` đọc biến môi trường `SMTP_PASSWORD` từ Secret `smtp-auth`.

1. Ghi mật khẩu hiện tại (dạng đã giải mã) trong key `password` vào tệp `/opt/course/4/old-password.txt`.
2. Đổi giá trị key `password` thành `Mail-Rotate-58`, giữ nguyên các key khác.
3. Bảo đảm mọi Pod của `mailer` đang dùng mật khẩu mới.
@@setup
```bash
kubectl create namespace notify
kubectl -n notify create secret generic smtp-auth --from-literal=username=mailer --from-literal=password='Old-Mail-13'
kubectl -n notify create deployment mailer --image=nginx:1.27 --replicas=2
kubectl -n notify patch deployment mailer -p '{"spec":{"template":{"spec":{"containers":[{"name":"nginx","env":[{"name":"SMTP_PASSWORD","valueFrom":{"secretKeyRef":{"name":"smtp-auth","key":"password"}}}]}]}}}}'
kubectl -n notify rollout status deployment/mailer
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
Giá trị trong `data` được mã hoá base64. Lưu giá trị cũ trước khi sửa vì sau đó không lấy lại được từ Secret.

```bash
kubectl -n notify get secret smtp-auth -o jsonpath='{.data.password}' | base64 -d > /opt/course/4/old-password.txt
```

Patch bằng `stringData` cho phép ghi giá trị thô, không phải tự mã hoá, và không đụng tới key khác.

```bash
kubectl -n notify patch secret smtp-auth -p '{"stringData":{"password":"Mail-Rotate-58"}}'
```

Biến môi trường chỉ được đọc khi container khởi động, nên phải restart Deployment.

```bash
kubectl -n notify rollout restart deployment/mailer
kubectl -n notify rollout status deployment/mailer
```
@@check
```bash
cat /opt/course/4/old-password.txt; echo                        # Old-Mail-13
kubectl -n notify exec deploy/mailer -- printenv SMTP_PASSWORD  # Mail-Rotate-58
kubectl -n notify get secret smtp-auth -o jsonpath='{.data.username}' | base64 -d; echo   # mailer
```
@@traps
- Cập nhật Secret mà không restart thì Pod đang chạy vẫn giữ mật khẩu cũ trong biến môi trường.
- Tự mã hoá bằng `echo 'Mail-Rotate-58' | base64` sẽ kèm ký tự xuống dòng vào mật khẩu; phải dùng `echo -n` hoặc `stringData`.
- Ghi chuỗi base64 vào tệp kết quả thay vì giá trị đã giải mã là không đạt yêu cầu.

@@@ cka-wl-config-05
comp: wl-config
level: 3
minutes: 9
title: Pod của ứng dụng thanh toán không khởi động được container
context: namespace `ledger`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: ckabook-10, ckabook-21
@@task
Các Pod của Deployment `billing` trong namespace `ledger` không chạy được.

Sửa lỗi mà không chỉnh sửa Deployment. Khi cần bổ sung dữ liệu, dùng các giá trị sau:

- Địa chỉ cơ sở dữ liệu: `pg.ledger.svc`
- Mật khẩu cơ sở dữ liệu: `Ledger-pw-904`

Các key đang có trong những đối tượng cấu hình phải được giữ nguyên. Kết thúc bài, cả 2 Pod phải ở trạng thái sẵn sàng.
@@setup
```bash
kubectl create namespace ledger
kubectl -n ledger create configmap billing-config --from-literal=DB_HOST=pg.ledger.svc
cat <<'YAML' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing
  namespace: ledger
spec:
  replicas: 2
  selector:
    matchLabels:
      app: billing
  template:
    metadata:
      labels:
        app: billing
    spec:
      containers:
      - name: billing
        image: nginx:1.27
        env:
        - name: DB_HOST
          valueFrom:
            configMapKeyRef:
              name: billing-config
              key: db_host
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: billing-db
              key: password
YAML
```
@@solution
Trạng thái `CreateContainerConfigError` nghĩa là kubelet không dựng được cấu hình container. Event của Pod nói thiếu gì, còn manifest cho biết toàn bộ tham chiếu cần có.

```bash
kubectl -n ledger get pods
kubectl -n ledger describe pod -l app=billing | grep -i error
kubectl -n ledger get deployment billing -o jsonpath='{.spec.template.spec.containers[0].env}{"\n"}'
kubectl -n ledger get configmap billing-config -o yaml
kubectl -n ledger get secret
```

Có hai lỗi: ConfigMap chỉ có key `DB_HOST` trong khi Deployment đòi `db_host` (phân biệt hoa thường), và Secret `billing-db` chưa tồn tại. Thêm key mới, giữ key cũ, rồi tạo Secret.

```bash
kubectl -n ledger patch configmap billing-config -p '{"data":{"db_host":"pg.ledger.svc"}}'
kubectl -n ledger create secret generic billing-db --from-literal=password='Ledger-pw-904'
```

Kubelet tự thử lại nên không cần sửa Deployment; chờ một lúc cho Pod sẵn sàng.

```bash
kubectl -n ledger rollout status deployment/billing
```
@@check
```bash
kubectl -n ledger get pods   # 2 Pod Running, READY 1/1
kubectl -n ledger exec deploy/billing -- printenv DB_HOST DB_PASSWORD   # pg.ledger.svc, Ledger-pw-904
kubectl -n ledger get configmap billing-config -o jsonpath='{.data}{"\n"}'   # có cả DB_HOST và db_host
```
@@traps
- Event thường chỉ nêu lỗi đầu tiên; sửa ConfigMap xong mà không xem lại thì bỏ sót Secret còn thiếu.
- Đổi tên key `DB_HOST` thành `db_host` thay vì thêm key mới làm mất key đang có, trái yêu cầu của đề.
