@@@ ckad-en-configmap-01
comp: en-configmap
level: 1
minutes: 4
title: ConfigMap từ tệp với tên key khác, mount thành thư mục
context: namespace `inventory-cfg`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckadbook-19
@@task
Tệp `/opt/course/1/server.conf` chứa cấu hình của một dịch vụ kho hàng.

1. Trong namespace `inventory-cfg`, tạo ConfigMap `inventory-conf` từ tệp đó, nhưng tên key phải là `app.properties`.
2. Tạo Pod `inventory` (image `busybox:1.36`, lệnh `sleep 3600`) mount ConfigMap này thành thư mục `/etc/inventory`.
@@setup
```bash
kubectl create namespace inventory-cfg
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
printf 'port=8080\nwarehouse=hcm-01\n' > /opt/course/1/server.conf
```
@@solution
`--from-file` mặc định lấy tên tệp làm key; cú pháp `<key>=<đường dẫn>` cho phép đặt tên key khác.

```bash
kubectl -n inventory-cfg create configmap inventory-conf \
  --from-file=app.properties=/opt/course/1/server.conf
kubectl -n inventory-cfg run inventory --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > inventory.yaml
```

`kubectl run` không có cờ mount volume, nên thêm `volumes` và `volumeMounts` vào tệp vừa sinh cho giống như sau rồi apply.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: inventory
  namespace: inventory-cfg
spec:
  containers:
  - name: inventory
    image: busybox:1.36
    command: ["sleep", "3600"]
    volumeMounts:
    - name: conf
      mountPath: /etc/inventory
  volumes:
  - name: conf
    configMap:
      name: inventory-conf
```

```bash
kubectl apply -f inventory.yaml
```
@@check
```bash
kubectl -n inventory-cfg describe configmap inventory-conf           # key là app.properties, không phải server.conf
kubectl -n inventory-cfg exec inventory -- ls /etc/inventory         # app.properties
kubectl -n inventory-cfg exec inventory -- cat /etc/inventory/app.properties   # port=8080, warehouse=hcm-01
```
@@traps
- Viết `--from-file=/opt/course/1/server.conf` thì key là `server.conf`, ứng dụng không tìm thấy `app.properties`.
- File sinh bằng `--dry-run=client` không có `namespace`; nếu bạn không thêm vào tệp và apply thiếu `-n`, Pod rơi vào namespace hiện tại và kẹt vì không thấy ConfigMap.

@@@ ckad-en-configmap-02
comp: en-configmap
level: 1
minutes: 4
title: Nạp toàn bộ tệp env vào biến môi trường của Pod
context: namespace `mailer`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckadbook-19
@@task
Tệp `/opt/course/2/mail.env` có nhiều dòng dạng `KHOÁ=giá trị`.

1. Trong namespace `mailer`, tạo ConfigMap `mail-env` sao cho mỗi dòng của tệp trở thành một key riêng.
2. Tạo Pod `sender` (image `busybox:1.36`, lệnh `sleep 3600`) nhận tất cả các key của ConfigMap đó làm biến môi trường cùng tên.
@@setup
```bash
kubectl create namespace mailer
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
printf 'SMTP_HOST=smtp.internal\nSMTP_PORT=2525\nMAIL_FROM=noreply@example.com\n' > /opt/course/2/mail.env
```
@@solution
`--from-env-file` tách từng dòng thành một key; `envFrom` nạp cả ConfigMap mà không phải liệt kê từng biến.

```bash
kubectl -n mailer create configmap mail-env --from-env-file=/opt/course/2/mail.env
kubectl -n mailer run sender --image=busybox:1.36 \
  --dry-run=client -o yaml --command -- sleep 3600 > sender.yaml
```

Thêm `envFrom` vào container, giữ đúng namespace, rồi apply.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: sender
  namespace: mailer
spec:
  containers:
  - name: sender
    image: busybox:1.36
    command: ["sleep", "3600"]
    envFrom:
    - configMapRef:
        name: mail-env
```

```bash
kubectl apply -f sender.yaml
```
@@check
```bash
kubectl -n mailer get configmap mail-env -o yaml        # data có 3 key SMTP_HOST, SMTP_PORT, MAIL_FROM
kubectl -n mailer exec sender -- env | grep -E 'SMTP_|MAIL_FROM'   # đủ 3 biến với đúng giá trị
```
@@traps
- Dùng `--from-file` thay cho `--from-env-file` thì cả tệp nằm trong một key `mail.env`, và `envFrom` không tạo ra các biến `SMTP_HOST`, `SMTP_PORT`.
- Trong `envFrom` trường đúng là `configMapRef`; `configMapKeyRef` chỉ dùng trong `env[].valueFrom` cho từng key.

@@@ ckad-en-configmap-03
comp: en-configmap
level: 2
minutes: 6
title: Chuyển biến môi trường viết cứng của Deployment sang ConfigMap
context: namespace `checkout`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckadbook-19
@@task
Deployment `payment-gateway` trong namespace `checkout` đang khai báo trực tiếp giá trị của hai biến môi trường `GATEWAY_URL` và `TIMEOUT_SECONDS`.

1. Tạo ConfigMap `gateway-config` có key `url` và `timeout`, giữ nguyên hai giá trị đang dùng.
2. Sửa Deployment để `GATEWAY_URL` lấy từ key `url` và `TIMEOUT_SECONDS` lấy từ key `timeout`. Tên biến môi trường không đổi.
@@setup
```bash
kubectl create namespace checkout
kubectl -n checkout create deployment payment-gateway --image=nginx:1.27-alpine
kubectl -n checkout set env deployment/payment-gateway \
  GATEWAY_URL=https://pay.example.com/v2 TIMEOUT_SECONDS=15
```
@@solution
Đọc giá trị đang dùng trước khi tạo ConfigMap.

```bash
kubectl -n checkout set env deployment/payment-gateway --list
kubectl -n checkout create configmap gateway-config \
  --from-literal=url=https://pay.example.com/v2 --from-literal=timeout=15
kubectl -n checkout edit deployment payment-gateway
```

Vì tên key khác tên biến nên phải ánh xạ từng biến. Trong container, thay khối `env` bằng đoạn sau (xoá hẳn hai dòng `value:` cũ).

```yaml
env:
- name: GATEWAY_URL
  valueFrom:
    configMapKeyRef:
      name: gateway-config
      key: url
- name: TIMEOUT_SECONDS
  valueFrom:
    configMapKeyRef:
      name: gateway-config
      key: timeout
```

```bash
kubectl -n checkout rollout status deployment/payment-gateway
```
@@check
```bash
kubectl -n checkout get deployment payment-gateway -o jsonpath='{.spec.template.spec.containers[0].env}'   # cả hai biến dùng valueFrom.configMapKeyRef
kubectl -n checkout exec deploy/payment-gateway -- env | grep -E 'GATEWAY_URL|TIMEOUT_SECONDS'
# GATEWAY_URL=https://pay.example.com/v2 và TIMEOUT_SECONDS=15
```
@@traps
- Để lại `value:` bên cạnh `valueFrom:` thì API server từ chối: một biến không được có cả hai.
- `kubectl set env --from=configmap/gateway-config` đặt tên biến theo key (`URL`, `TIMEOUT`), sai tên đề yêu cầu.

@@@ ckad-en-configmap-04
comp: en-configmap
level: 2
minutes: 7
title: Thêm một trang tĩnh vào nginx mà không làm mất tệp có sẵn
context: namespace `campaign`
docs: Volumes (subPath) | https://kubernetes.io/docs/concepts/storage/volumes/#using-subpath
docs: ConfigMaps | https://kubernetes.io/docs/concepts/configuration/configmap/
refs: ckadbook-19, ckadbook-07
@@task
Deployment `landing` trong namespace `campaign` chạy `nginx:1.27`.

1. Tạo ConfigMap `landing-pages` từ tệp `/opt/course/4/maintenance.html`.
2. Sửa Deployment để tệp này xuất hiện tại `/usr/share/nginx/html/maintenance.html`. Các tệp có sẵn trong thư mục đó, như `index.html` và `50x.html`, phải còn nguyên.
@@setup
```bash
kubectl create namespace campaign
kubectl -n campaign create deployment landing --image=nginx:1.27
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
echo '<h1>Maintenance</h1>' > /opt/course/4/maintenance.html
```
@@solution
Mount cả volume vào `/usr/share/nginx/html` sẽ che mọi tệp của image. Dùng `subPath` để chỉ đặt đúng một tệp vào thư mục.

```bash
kubectl -n campaign create configmap landing-pages \
  --from-file=/opt/course/4/maintenance.html
kubectl -n campaign edit deployment landing
```

Thêm `volumeMounts` vào container `nginx` và `volumes` vào `spec.template.spec`:

```yaml
spec:
  template:
    spec:
      containers:
      - name: nginx
        image: nginx:1.27
        volumeMounts:
        - name: pages
          mountPath: /usr/share/nginx/html/maintenance.html
          subPath: maintenance.html
      volumes:
      - name: pages
        configMap:
          name: landing-pages
```

```bash
kubectl -n campaign rollout status deployment/landing
```
@@check
```bash
kubectl -n campaign exec deploy/landing -- ls /usr/share/nginx/html   # có 50x.html, index.html, maintenance.html
kubectl -n campaign exec deploy/landing -- curl -s localhost/maintenance.html   # <h1>Maintenance</h1>
```
@@traps
- Bỏ `subPath` mà để `mountPath` là thư mục `html` thì `index.html` và `50x.html` biến mất khỏi container.
- Có `mountPath` trỏ tới tệp nhưng thiếu `subPath` thì `maintenance.html` thành một thư mục chứa các key, nginx không trả đúng nội dung.
- Tệp mount bằng `subPath` không tự cập nhật khi ConfigMap đổi; muốn nhận nội dung mới phải tạo lại Pod.

@@@ ckad-en-configmap-05
comp: en-configmap
level: 2
minutes: 7
title: Đổi một giá trị trong ConfigMap đang bị khoá không cho sửa
context: namespace `pricing`
docs: ConfigMaps (immutable) | https://kubernetes.io/docs/concepts/configuration/configmap/#configmap-immutable
refs: ckadbook-19
@@task
Deployment `calculator` trong namespace `pricing` đọc biến môi trường từ ConfigMap `tax-rates`. ConfigMap này được đặt là immutable.

Đổi giá trị key `VAT` từ `8` thành `10`. ConfigMap vẫn phải tên `tax-rates`, giữ key `CURRENCY=VND` và vẫn immutable. Các Pod đang chạy của `calculator` phải thấy giá trị mới.
@@setup
```bash
kubectl create namespace pricing
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ConfigMap
metadata:
  name: tax-rates
  namespace: pricing
immutable: true
data:
  VAT: "8"
  CURRENCY: VND
EOF
kubectl -n pricing create deployment calculator --image=nginx:1.27-alpine
kubectl -n pricing set env deployment/calculator --from=configmap/tax-rates
```
@@solution
Dữ liệu của ConfigMap immutable không sửa được, cũng không tắt `immutable` được. Chỉ còn cách xuất ra tệp, sửa giá trị `VAT` trong tệp thành `"10"`, rồi xoá và tạo lại bằng `replace --force`.

```bash
kubectl -n pricing get configmap tax-rates -o yaml > tax-rates.yaml
vim tax-rates.yaml     # đổi VAT: "8" thành VAT: "10", giữ immutable: true
kubectl replace --force -f tax-rates.yaml
```

Biến môi trường chỉ được đọc khi container khởi động, nên phải tạo Pod mới.

```bash
kubectl -n pricing rollout restart deployment/calculator
kubectl -n pricing rollout status deployment/calculator
```
@@check
```bash
kubectl -n pricing get configmap tax-rates -o jsonpath='{.data.VAT} {.data.CURRENCY} {.immutable}{"\n"}'   # 10 VND true
kubectl -n pricing exec deploy/calculator -- env | grep -E '^(VAT|CURRENCY)='   # VAT=10, CURRENCY=VND
```
@@traps
- Tạo lại ConfigMap mà quên `immutable: true` hoặc quên key `CURRENCY` thì bị tính sai dù `VAT` đã đúng.
- Không restart Deployment thì Pod cũ vẫn giữ `VAT=8`, vì biến môi trường không tự cập nhật.

@@@ ckad-en-configmap-06
comp: en-configmap
level: 3
minutes: 10
title: Pod của dịch vụ báo cáo không khởi động được
context: namespace `reporting`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckadbook-19, ckadbook-15
@@task
Deployment `report-web` trong namespace `reporting` không có Pod nào Ready.

Tìm và khắc phục nguyên nhân để Pod chạy được. Không được sửa Deployment: nó đang khai báo đúng những gì ứng dụng cần. Hãy sửa ConfigMap `report-settings`, giữ nguyên các giá trị cấu hình hiện có.
@@setup
```bash
kubectl create namespace reporting
kubectl -n reporting create configmap report-settings \
  --from-literal=LOG_LEVEL=warn --from-literal=application.conf='format=pdf'
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-web
  namespace: reporting
spec:
  replicas: 1
  selector:
    matchLabels:
      app: report-web
  template:
    metadata:
      labels:
        app: report-web
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        env:
        - name: LOG_LEVEL
          valueFrom:
            configMapKeyRef:
              name: report-settings
              key: log_level
        volumeMounts:
        - name: conf
          mountPath: /etc/report
      volumes:
      - name: conf
        configMap:
          name: report-settings
          items:
          - key: app.conf
            path: app.conf
EOF
```
@@solution
Xem trạng thái và Events của Pod. Pod kẹt ở `ContainerCreating` với sự kiện `FailedMount` báo key `app.conf` không tồn tại.

```bash
kubectl -n reporting get pods
kubectl -n reporting describe pod -l app=report-web
```

Đối chiếu mọi key mà Deployment tham chiếu với key đang có. Deployment cần `app.conf` (volume) và `log_level` (env), còn ConfigMap lại có `application.conf` và `LOG_LEVEL`. Lỗi thứ hai chỉ lộ ra sau khi volume mount được, nên sửa cả hai một lượt.

```bash
kubectl -n reporting get deployment report-web -o yaml
kubectl -n reporting get configmap report-settings -o yaml
kubectl -n reporting create configmap report-settings \
  --from-literal=log_level=warn --from-literal=app.conf='format=pdf' \
  --dry-run=client -o yaml | kubectl replace -f -
```

kubelet tự thử lại nhưng có thể chờ lâu; xoá Pod để ReplicaSet tạo Pod mới ngay.

```bash
kubectl -n reporting delete pod -l app=report-web
kubectl -n reporting rollout status deployment/report-web
```
@@check
```bash
kubectl -n reporting get pods                                        # 1/1 Running
kubectl -n reporting exec deploy/report-web -- sh -c 'echo $LOG_LEVEL; cat /etc/report/app.conf'
# warn
# format=pdf
```
@@traps
- Tên key phân biệt hoa thường: `LOG_LEVEL` không thay được cho `log_level`, container sẽ báo `CreateContainerConfigError`.
- Chỉ sửa key của volume rồi dừng thì Pod chuyển sang lỗi khác mà vẫn không Ready; phải kiểm lại đến khi `1/1`.
@@@ ckad-en-configmap-07
comp: en-configmap
level: 2
minutes: 7
title: ConfigMap từ literal + file, inject qua envFrom và volume
context: namespace `saturn`
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
@@task
Làm việc trong namespace `saturn` (tạo nếu chưa có). Ứng dụng cần cấu hình từ 2 nguồn: một biến môi trường đơn giản và một file cấu hình UI — tất cả gói trong MỘT ConfigMap, inject vào Pod bằng cả hai cách.

1. Tạo namespace `saturn`. Trên máy làm bài, tạo file `ui.properties` gồm đúng 2 dòng: `color=blue` và `mode=dark`.
2. Tạo ConfigMap `app-config` từ literal `APP_MODE=production` VÀ từ file `ui.properties`.
3. Tạo Pod `cfg-pod` dùng image `busybox:1.36` chạy `sleep 3600`: inject toàn bộ ConfigMap qua `envFrom` VÀ mount ConfigMap thành volume tại `/etc/ui`.
4. Xác nhận trong container: biến môi trường `APP_MODE=production` tồn tại và file `/etc/ui/ui.properties` có đúng nội dung.
@@hints
- Một lệnh tạo được cả hai: `kubectl create cm app-config --from-literal=... --from-file=... -n saturn`.
- `envFrom` + `configMapRef` đưa mọi key thành env; volume `configMap` đưa mọi key thành file.
- Key `ui.properties` có dấu chấm vẫn thành biến môi trường qua `envFrom`, nhưng shell không tham chiếu được bằng `$`; đọc nó ở dạng tệp trong `/etc/ui`.
@@solution
```bash
kubectl create ns saturn
printf 'color=blue\nmode=dark\n' > ui.properties

kubectl create cm app-config -n saturn \
  --from-literal=APP_MODE=production \
  --from-file=ui.properties
```

YAML hoàn chỉnh cho Pod (`cfg-pod.yaml`):

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: cfg-pod
  namespace: saturn
spec:
  containers:
  - name: cfg-pod
    image: busybox:1.36
    command: ['sleep', '3600']
    envFrom:
    - configMapRef:
        name: app-config
    volumeMounts:
    - name: config-vol
      mountPath: /etc/ui
  volumes:
  - name: config-vol
    configMap:
      name: app-config
```

```bash
kubectl apply -f cfg-pod.yaml
```

Ghi chú: `envFrom` cũng đưa key `ui.properties` vào môi trường của container, vì Kubernetes chấp nhận tên biến có dấu chấm. Shell không đọc được biến đó bằng `$`, nên ứng dụng dùng nó ở dạng tệp trong volume.
@@check
```bash
kubectl get cm app-config -n saturn -o yaml
# data có 2 key: APP_MODE và ui.properties

kubectl exec cfg-pod -n saturn -- env | grep APP_MODE
# APP_MODE=production

kubectl exec cfg-pod -n saturn -- cat /etc/ui/ui.properties
# color=blue
# mode=dark

kubectl exec cfg-pod -n saturn -- ls /etc/ui
# APP_MODE  ui.properties   (mọi key đều thành file trong volume)
```
@@traps
- `--from-file=ui.properties` lấy tên tệp làm key; viết `--from-file=<key>=<tệp>` thì tệp trong `/etc/ui` đổi tên theo key, sai yêu cầu.
- `--from-env-file` thay cho `--from-file` biến mỗi dòng của tệp thành một key riêng, không còn tệp `ui.properties`.
