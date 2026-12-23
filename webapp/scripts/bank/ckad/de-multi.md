@@@ ckad-de-multi-01
comp: de-multi
level: 1
minutes: 5
title: Trang báo cáo do một container phụ sinh ra cho nginx phục vụ
context: namespace `dm-report`
docs: Communicate Between Containers in the Same Pod | https://kubernetes.io/docs/tasks/access-application-cluster/communicate-containers-same-pod-shared-volume/
refs: ckadbook-08, ckadbook-07
@@task
Trong namespace `dm-report`, tạo Pod `report-web` gồm hai container chạy song song, dùng chung một volume `emptyDir` tên `html`:

1. Container `web`, image `nginx:1.27-alpine`, mount volume tại `/usr/share/nginx/html`.
2. Container `generator`, image `busybox:1.36`, mount volume tại `/data`, cứ 5 giây ghi đè tệp `/data/index.html` bằng một dòng `report` kèm thời điểm hiện tại.
@@setup
```bash
kubectl create namespace dm-report
```
@@solution
Sinh khung Pod bằng `kubectl run`, sau đó thêm container thứ hai và volume bằng tay.

```bash
kubectl -n dm-report run report-web --image=nginx:1.27-alpine --dry-run=client -o yaml > report-web.yaml
```

Sửa tệp thành nội dung sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: report-web
  namespace: dm-report
spec:
  volumes:
  - name: html
    emptyDir: {}
  containers:
  - name: web
    image: nginx:1.27-alpine
    volumeMounts:
    - name: html
      mountPath: /usr/share/nginx/html
  - name: generator
    image: busybox:1.36
    command: ["sh", "-c", "while true; do echo \"report $(date)\" > /data/index.html; sleep 5; done"]
    volumeMounts:
    - name: html
      mountPath: /data
```

```bash
kubectl apply -f report-web.yaml
```
@@check
```bash
kubectl -n dm-report get pod report-web                                        # READY 2/2
kubectl -n dm-report exec report-web -c web -- wget -qO- http://127.0.0.1      # report <thời điểm>
sleep 6
kubectl -n dm-report exec report-web -c web -- wget -qO- http://127.0.0.1      # thời điểm đã mới hơn
```
@@traps
- `kubectl run` đặt tên container trùng tên Pod (`report-web`); quên đổi thành `web` là sai yêu cầu dù Pod vẫn chạy.
- Container `generator` không có vòng lặp thì ghi xong là thoát, kubelet khởi động lại liên tục và Pod rơi vào `CrashLoopBackOff`.

@@@ ckad-de-multi-02
comp: de-multi
level: 1
minutes: 4
title: Chuẩn bị nội dung trang trước khi web server khởi động
context: namespace `dm-docs`
docs: Init Containers | https://kubernetes.io/docs/concepts/workloads/pods/init-containers/
refs: ckadbook-08
@@task
Trong namespace `dm-docs`, tạo Pod `docs-server`:

1. Container chính `nginx`, image `nginx:1.27-alpine`, phục vụ nội dung tại `/usr/share/nginx/html`.
2. Trước khi `nginx` khởi động, một init container `prepare` (image `busybox:1.36`) phải ghi đúng chuỗi `internal docs` vào tệp `index.html` mà `nginx` sẽ phục vụ.
3. Hai container chia sẻ dữ liệu qua một volume `emptyDir` tên `content`.
@@setup
```bash
kubectl create namespace dm-docs
```
@@solution
Init container không có lệnh imperative, nên sinh khung Pod rồi thêm `initContainers` và `volumes`.

```bash
kubectl -n dm-docs run docs-server --image=nginx:1.27-alpine --dry-run=client -o yaml > docs-server.yaml
```

Sửa tệp thành nội dung sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: docs-server
  namespace: dm-docs
spec:
  volumes:
  - name: content
    emptyDir: {}
  initContainers:
  - name: prepare
    image: busybox:1.36
    command: ["sh", "-c", "echo 'internal docs' > /work/index.html"]
    volumeMounts:
    - name: content
      mountPath: /work
  containers:
  - name: nginx
    image: nginx:1.27-alpine
    volumeMounts:
    - name: content
      mountPath: /usr/share/nginx/html
```

```bash
kubectl apply -f docs-server.yaml
```
@@check
```bash
kubectl -n dm-docs get pod docs-server                                           # READY 1/1, Running
kubectl -n dm-docs exec docs-server -c nginx -- wget -qO- http://127.0.0.1       # internal docs
kubectl -n dm-docs get pod docs-server -o jsonpath='{.status.initContainerStatuses[0].state.terminated.reason}'   # Completed
```
@@traps
- `initContainers` nằm ngang hàng với `containers` trong `spec`; đặt nhầm vào trong một container thì API từ chối trường lạ.
- Init container ghi vào một đường dẫn không nằm trên volume `content` thì tệp mất khi nó kết thúc; `nginx` thấy thư mục rỗng và trả lỗi 403.

@@@ ckad-de-multi-03
comp: de-multi
level: 1
minutes: 4
title: Thu log từng container của một Pod nhiều container
context: namespace `dm-logs`
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
refs: ckadbook-08, ckadbook-15
@@task
Pod `billing` trong namespace `dm-logs` có một init container và hai container chính.

1. Ghi log của init container `migrate` vào `/opt/course/3/migrate.log`.
2. Ghi log của container `log-agent` vào `/opt/course/3/agent.log`.
3. Ghi tên các container chính (không gồm init container), trên một dòng và cách nhau bằng dấu cách, vào `/opt/course/3/containers.txt`.
@@setup
```bash
kubectl create namespace dm-logs
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: billing
  namespace: dm-logs
spec:
  initContainers:
  - name: migrate
    image: busybox:1.36
    command: ["sh", "-c", "echo 'schema version 42 applied'"]
  containers:
  - name: api
    image: busybox:1.36
    command: ["sh", "-c", "echo 'api listening'; sleep 36000"]
  - name: log-agent
    image: busybox:1.36
    command: ["sh", "-c", "echo 'agent shipping logs'; sleep 36000"]
EOF
```
@@solution
Chọn container bằng `-c`; cờ này dùng được cho cả init container đã kết thúc. Danh sách tên container lấy bằng JSONPath.

```bash
kubectl -n dm-logs logs billing -c migrate > /opt/course/3/migrate.log
kubectl -n dm-logs logs billing -c log-agent > /opt/course/3/agent.log
kubectl -n dm-logs get pod billing -o jsonpath='{.spec.containers[*].name}' > /opt/course/3/containers.txt
```
@@check
```bash
cat /opt/course/3/migrate.log      # schema version 42 applied
cat /opt/course/3/agent.log        # agent shipping logs
cat /opt/course/3/containers.txt   # api log-agent
```
@@traps
- Bỏ `-c` thì `kubectl logs` chỉ lấy log của một container mặc định (container đầu tiên, `api`), tệp kết quả sai mà lệnh vẫn thành công.
- JSONPath `.spec.initContainers[*].name` là danh sách init container; đề chỉ hỏi container chính nên dùng `.spec.containers`.

@@@ ckad-de-multi-04
comp: de-multi
level: 2
minutes: 6
title: Bổ sung sidecar đọc log cho Deployment đang chạy
context: namespace `dm-checkout`
docs: Sidecar Containers | https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/
refs: ckadbook-08
@@task
Deployment `checkout` trong namespace `dm-checkout` có container `app` ghi log vào tệp `/var/log/app/access.log` trên một volume `emptyDir` tên `logs`. Log này chưa xem được bằng `kubectl logs`.

Thêm một sidecar container theo kiểu native sidecar của Kubernetes (khởi động trước `app` và chạy suốt vòng đời Pod):

- Tên `log-shipper`, image `busybox:1.36`.
- In toàn bộ nội dung `access.log` từ dòng đầu ra stdout và tiếp tục theo dõi tệp.
- Mount volume `logs` ở chế độ chỉ đọc tại `/var/log/app`.

Không thay đổi container `app`.
@@setup
```bash
kubectl create namespace dm-checkout
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  namespace: dm-checkout
spec:
  replicas: 2
  selector:
    matchLabels:
      app: checkout
  template:
    metadata:
      labels:
        app: checkout
    spec:
      volumes:
      - name: logs
        emptyDir: {}
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "while true; do echo \"GET /cart 200 $(date)\" >> /var/log/app/access.log; sleep 3; done"]
        volumeMounts:
        - name: logs
          mountPath: /var/log/app
EOF
```
@@solution
Native sidecar là một init container có `restartPolicy: Always`. Sửa thẳng Deployment để nó tự rollout Pod mới.

```bash
kubectl -n dm-checkout edit deployment checkout
```

Thêm vào `spec.template.spec`, ngang hàng với `containers`:

```yaml
initContainers:
- name: log-shipper
  image: busybox:1.36
  restartPolicy: Always
  command: ["sh", "-c", "tail -n +1 -F /var/log/app/access.log"]
  volumeMounts:
  - name: logs
    mountPath: /var/log/app
    readOnly: true
```

```bash
kubectl -n dm-checkout rollout status deployment checkout
```
@@check
```bash
kubectl -n dm-checkout get pods                                              # hai Pod mới READY 2/2
kubectl -n dm-checkout logs deploy/checkout -c log-shipper --tail=3          # các dòng GET /cart 200
kubectl -n dm-checkout get deploy checkout -o jsonpath='{.spec.template.spec.initContainers[0].restartPolicy}'   # Always
```
@@traps
- Thiếu `restartPolicy: Always` thì `tail -F` là init container thường không bao giờ kết thúc, container `app` không được khởi động và Pod kẹt ở `Init:0/1`.
- `restartPolicy` phải nằm ở cấp container; đặt ở `spec` của Pod template thì không tạo ra sidecar, còn Deployment vốn chỉ nhận `Always` ở đó.
- Dùng `tail -f` khi tệp chưa được tạo thì `tail` báo lỗi và thoát; `-F` chờ và mở lại tệp.

@@@ ckad-de-multi-05
comp: de-multi
level: 2
minutes: 7
title: Chặn ứng dụng khởi động cho tới khi phụ thuộc trả lời
context: namespace `dm-store`
docs: Init Containers | https://kubernetes.io/docs/concepts/workloads/pods/init-containers/
refs: ckadbook-08
@@task
Trong namespace `dm-store` có hai Deployment `storefront` và `catalog`. `storefront` chỉ được khởi động khi `catalog` đã trả lời HTTP qua địa chỉ `http://catalog-api:8080`.

1. Thêm vào Deployment `storefront` một init container `wait-catalog` (image `busybox:1.36`), lặp mỗi 2 giây cho tới khi gọi được địa chỉ trên.
2. Sau đó tạo Service `catalog-api` kiểu ClusterIP, cổng `8080`, trỏ tới cổng `80` của các Pod thuộc Deployment `catalog`.
3. Bảo đảm rollout của `storefront` hoàn tất.
@@setup
```bash
kubectl create namespace dm-store
kubectl -n dm-store create deployment catalog --image=nginx:1.27-alpine
kubectl -n dm-store create deployment storefront --image=httpd:2.4
```
@@solution
Thêm init container bằng `kubectl edit`. Vòng `until` chỉ thoát khi `wget` thành công.

```bash
kubectl -n dm-store edit deployment storefront
```

Thêm vào `spec.template.spec`:

```yaml
initContainers:
- name: wait-catalog
  image: busybox:1.36
  command: ["sh", "-c", "until wget -q -T 2 -O /dev/null http://catalog-api:8080; do echo waiting; sleep 2; done"]
```

Lúc này Pod mới nằm ở `Init:0/1`, Pod cũ vẫn chạy. Tạo Service rồi chờ rollout.

```bash
kubectl -n dm-store expose deployment catalog --name=catalog-api --port=8080 --target-port=80
kubectl -n dm-store rollout status deployment storefront
```
@@check
```bash
kubectl -n dm-store get pods                                   # Pod storefront mới 1/1 Running
kubectl -n dm-store get endpointslices -l kubernetes.io/service-name=catalog-api   # có địa chỉ, cổng 80
kubectl -n dm-store logs deploy/storefront -c wait-catalog     # có thể có vài dòng waiting, không còn chạy
```
@@traps
- Thiếu `--target-port=80` thì Service chuyển tới cổng 8080 của Pod, nơi không có gì lắng nghe, và init container chờ mãi.
- Đặt `--name` sai hoặc quên: `kubectl expose` lấy tên Deployment (`catalog`) làm tên Service, địa chỉ `catalog-api` không phân giải được.

@@@ ckad-de-multi-06
comp: de-multi
level: 2
minutes: 8
title: Thêm container trung gian để ứng dụng gọi backend qua localhost
context: namespace `dm-rates`
docs: Pods | https://kubernetes.io/docs/concepts/workloads/pods/
refs: ckadbook-08, ckadbook-19
@@task
Pod `quote-app` trong namespace `dm-rates` có container `app` gọi `http://localhost:9000` mỗi 5 giây, nhưng trong Pod chưa có gì lắng nghe ở cổng đó.

Áp dụng mẫu ambassador: thêm vào Pod một container `ambassador` (image `nginx:1.27-alpine`) làm proxy tới Service `rates-backend`. Cấu hình nginx đã có sẵn trong ConfigMap `ambassador-conf` (khoá `default.conf`); mount ConfigMap này vào thư mục `/etc/nginx/conf.d` của container `ambassador`.

Được phép tạo lại Pod. Giữ nguyên tên Pod và container `app`.
@@setup
```bash
kubectl create namespace dm-rates
kubectl -n dm-rates create deployment rates-backend --image=nginx:1.27-alpine
kubectl -n dm-rates expose deployment rates-backend --port=8080 --target-port=80
cat > ambassador.conf <<'EOF'
server {
    listen 9000;
    location / {
        proxy_pass http://rates-backend:8080;
    }
}
EOF
kubectl -n dm-rates create configmap ambassador-conf --from-file=default.conf=ambassador.conf
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: quote-app
  namespace: dm-rates
spec:
  containers:
  - name: app
    image: curlimages/curl:8.10.1
    command: ["sh", "-c", "while true; do curl -s -o /dev/null -w '%{http_code}\\n' http://localhost:9000; sleep 5; done"]
EOF
```
@@solution
Không thể thêm container vào Pod đang chạy, nên xuất YAML ra tệp, sửa rồi thay thế.

```bash
kubectl -n dm-rates get pod quote-app -o yaml > quote-app.yaml
```

Trong `quote-app.yaml`, thêm phần tử sau vào `spec.containers`:

```yaml
- name: ambassador
  image: nginx:1.27-alpine
  volumeMounts:
  - name: ambassador-conf
    mountPath: /etc/nginx/conf.d
```

Thêm vào danh sách `spec.volumes` đang có:

```yaml
- name: ambassador-conf
  configMap:
    name: ambassador-conf
```

```bash
kubectl replace --force -f quote-app.yaml
```
@@check
```bash
kubectl -n dm-rates get pod quote-app                                   # READY 2/2
kubectl -n dm-rates exec quote-app -c app -- curl -s http://localhost:9000   # trang Welcome to nginx! của backend
kubectl -n dm-rates logs quote-app -c app --tail=2                      # 200
```
@@traps
- `kubectl edit` không cho thêm container vào Pod đang chạy; phải `kubectl replace --force` (xoá rồi tạo lại).
- YAML xuất ra đã có sẵn `volumes` (token của ServiceAccount); viết thêm một khoá `volumes` thứ hai sẽ gây lỗi parse hoặc ghi đè danh sách cũ.
- Mount ConfigMap vào `/etc/nginx` thay vì `/etc/nginx/conf.d` sẽ che mất `nginx.conf` và container `ambassador` không khởi động được.

@@@ ckad-de-multi-07
comp: de-multi
level: 2
minutes: 8
title: Chuyển định dạng log sang JSON bằng một container phụ
context: namespace `dm-meter`
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
refs: ckadbook-08
@@task
Trong namespace `dm-meter`, tạo Pod `meter` theo mẫu adapter, dùng volume `emptyDir` tên `raw` mount tại `/var/log/meter` ở cả hai container (image `busybox:1.36`):

1. Container `app`: cứ 5 giây ghi thêm vào `/var/log/meter/raw.log` một dòng dạng `<epoch>|INFO|reading ok`, trong đó `<epoch>` là số giây Unix.
2. Container `adapter`: đọc tệp đó liên tục và in mỗi dòng ra stdout dưới dạng JSON `{"ts":"<epoch>","level":"INFO","msg":"reading ok"}`.
@@setup
```bash
kubectl create namespace dm-meter
```
@@solution
Viết YAML hai container. `adapter` dùng `tail -F` nối với vòng `while read` tách trường theo ký tự `|`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: meter
  namespace: dm-meter
spec:
  volumes:
  - name: raw
    emptyDir: {}
  containers:
  - name: app
    image: busybox:1.36
    command:
    - sh
    - -c
    - |
      while true; do
        echo "$(date +%s)|INFO|reading ok" >> /var/log/meter/raw.log
        sleep 5
      done
    volumeMounts:
    - name: raw
      mountPath: /var/log/meter
  - name: adapter
    image: busybox:1.36
    command:
    - sh
    - -c
    - |
      tail -n +1 -F /var/log/meter/raw.log | while IFS='|' read -r ts level msg; do
        echo "{\"ts\":\"$ts\",\"level\":\"$level\",\"msg\":\"$msg\"}"
      done
    volumeMounts:
    - name: raw
      mountPath: /var/log/meter
```

Lưu thành `meter.yaml` rồi áp dụng.

```bash
kubectl apply -f meter.yaml
```
@@check
```bash
kubectl -n dm-meter get pod meter                       # READY 2/2
kubectl -n dm-meter logs meter -c adapter --tail=2      # {"ts":"17…","level":"INFO","msg":"reading ok"}
```
@@traps
- Trong lệnh của `app`, đặt chuỗi có `|` ngoài dấu nháy thì shell hiểu là pipe và tệp không có dòng nào đúng dạng.
- Không escape dấu `"` bên trong `echo "..."` thì dấu nháy bị shell nuốt, đầu ra không còn là JSON hợp lệ.

@@@ ckad-de-multi-08
comp: de-multi
level: 3
minutes: 10
title: Job xuất dữ liệu chạy xong việc nhưng không bao giờ Complete
context: namespace `dm-batch`
docs: Sidecar Containers | https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/
docs: Jobs | https://kubernetes.io/docs/concepts/workloads/controllers/job/
refs: ckadbook-06, ckadbook-08
@@task
Job `nightly-export` trong namespace `dm-batch` gồm container `export` làm việc và container `log-tail` in log của nó ra stdout. `export` đã xong việc từ lâu nhưng Job vẫn không chuyển sang `Complete`.

Sửa để Job đạt `Complete`, với các điều kiện:

- Vẫn có container `log-tail` in log trong suốt thời gian `export` chạy.
- Không đổi tên Job, tên container, image và lệnh của hai container.
@@setup
```bash
kubectl create namespace dm-batch
kubectl apply -f - <<'EOF'
apiVersion: batch/v1
kind: Job
metadata:
  name: nightly-export
  namespace: dm-batch
spec:
  template:
    spec:
      restartPolicy: Never
      volumes:
      - name: logs
        emptyDir: {}
      containers:
      - name: export
        image: busybox:1.36
        command: ["sh", "-c", "for i in 1 2 3 4 5; do echo \"record $i\" >> /var/log/export/export.log; sleep 2; done"]
        volumeMounts:
        - name: logs
          mountPath: /var/log/export
      - name: log-tail
        image: busybox:1.36
        command: ["sh", "-c", "tail -n +1 -F /var/log/export/export.log"]
        volumeMounts:
        - name: logs
          mountPath: /var/log/export
EOF
```
@@solution
Nhìn trạng thái Pod trước: `READY 1/2`, container `export` đã `Completed` còn `log-tail` chạy mãi. Job chỉ hoàn tất khi mọi container chính kết thúc, nên `log-tail` phải thành native sidecar.

```bash
kubectl -n dm-batch get pods
kubectl -n dm-batch describe pod -l job-name=nightly-export
```

Template của Job không sửa được tại chỗ. Xuất YAML rồi chỉnh.

```bash
kubectl -n dm-batch get job nightly-export -o yaml > job.yaml
```

Trong `job.yaml`, xoá `spec.selector`, xoá toàn bộ `spec.template.metadata.labels` (các nhãn `controller-uid` và `job-name` sinh tự động), rồi chuyển khối `log-tail` từ `containers` sang `initContainers` và thêm `restartPolicy: Always`. Phần `spec` sau khi sửa:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: nightly-export
  namespace: dm-batch
spec:
  template:
    spec:
      restartPolicy: Never
      volumes:
      - name: logs
        emptyDir: {}
      initContainers:
      - name: log-tail
        image: busybox:1.36
        restartPolicy: Always
        command: ["sh", "-c", "tail -n +1 -F /var/log/export/export.log"]
        volumeMounts:
        - name: logs
          mountPath: /var/log/export
      containers:
      - name: export
        image: busybox:1.36
        command: ["sh", "-c", "for i in 1 2 3 4 5; do echo \"record $i\" >> /var/log/export/export.log; sleep 2; done"]
        volumeMounts:
        - name: logs
          mountPath: /var/log/export
```

```bash
kubectl replace --force -f job.yaml
```
@@check
```bash
kubectl -n dm-batch wait --for=condition=complete job/nightly-export --timeout=120s   # condition met
kubectl -n dm-batch logs job/nightly-export -c log-tail                               # record 1 ... record 5
```
Sau khi `export` thoát, Pod có thể mất khoảng 30 giây để dừng sidecar rồi Job mới `Complete`.
@@traps
- Giữ lại `spec.selector` và nhãn `controller-uid` cũ khi tạo lại thì API từ chối manifest.
- `restartPolicy: Always` chỉ đặt cho container `log-tail`; `restartPolicy` của Pod trong Job phải giữ `Never` hoặc `OnFailure`.
- Xoá hẳn `log-tail` làm Job `Complete` nhưng vi phạm yêu cầu vẫn in log.

@@@ ckad-de-multi-09
comp: de-multi
level: 3
minutes: 10
title: Deployment order-api không có Pod nào Ready
context: namespace `dm-orders`
docs: Debug Init Containers | https://kubernetes.io/docs/tasks/debug/debug-application/debug-init-containers/
refs: ckadbook-08, ckadbook-15
@@task
Deployment `order-api` trong namespace `dm-orders` chưa bao giờ có Pod Ready. Thiết kế đúng của nó như sau:

1. Init container `wait-config` chờ tới khi Service cấu hình trong cùng namespace trả lời HTTP.
2. Init container `render-config` sinh tệp `app.conf`.
3. Container `api` đọc `/etc/app/app.conf` rồi chạy tiếp.

Tìm và sửa mọi lỗi để Deployment đạt 1/1 Ready. Service `config-server` và Deployment đứng sau nó đang đúng, không được sửa. Không đổi lệnh của container `api`.
@@setup
```bash
kubectl create namespace dm-orders
kubectl -n dm-orders create deployment config-server --image=nginx:1.27-alpine
kubectl -n dm-orders expose deployment config-server --port=80
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-api
  namespace: dm-orders
spec:
  replicas: 1
  selector:
    matchLabels:
      app: order-api
  template:
    metadata:
      labels:
        app: order-api
    spec:
      volumes:
      - name: config
        emptyDir: {}
      - name: scratch
        emptyDir: {}
      initContainers:
      - name: wait-config
        image: busybox:1.36
        command: ["sh", "-c", "until wget -T 2 -O /dev/null http://config-svc; do sleep 2; done"]
      - name: render-config
        image: busybox:1.36
        command: ["sh", "-c", "echo 'mode=prod' > /work/app.conf"]
        volumeMounts:
        - name: scratch
          mountPath: /work
      containers:
      - name: api
        image: busybox:1.36
        command: ["sh", "-c", "cat /etc/app/app.conf && sleep 36000"]
        volumeMounts:
        - name: config
          mountPath: /etc/app
EOF
```
@@solution
Chẩn đoán theo thứ tự chạy của Pod. Trạng thái `Init:0/2` cho biết init container đầu tiên chưa xong, xem log của nó.

```bash
kubectl -n dm-orders get pods
kubectl -n dm-orders logs deploy/order-api -c wait-config
kubectl -n dm-orders get svc
```

Log báo `bad address 'config-svc'`, trong khi Service thật tên `config-server`. Sửa URL trong lệnh của `wait-config`.

```bash
kubectl -n dm-orders edit deployment order-api
```

Sau rollout, Pod mới qua được init nhưng `api` rơi vào `CrashLoopBackOff`.

```bash
kubectl -n dm-orders get pods
kubectl -n dm-orders logs deploy/order-api -c api
```

Nếu `logs deploy/...` chọn phải Pod cũ, dùng tên Pod mới. Log báo không mở được `/etc/app/app.conf`: `render-config` ghi vào volume `scratch`, còn `api` đọc volume `config`. Mở lại Deployment và đổi mount của `render-config` thành:

```yaml
volumeMounts:
- name: config
  mountPath: /work
```

```bash
kubectl -n dm-orders rollout status deployment order-api
```
@@check
```bash
kubectl -n dm-orders get deploy order-api                  # READY 1/1
kubectl -n dm-orders logs deploy/order-api -c api          # mode=prod
kubectl -n dm-orders get svc config-server                 # vẫn giữ nguyên tên và cổng 80
```
@@traps
- Dừng lại sau khi Pod qua được `Init:0/2`: còn lỗi thứ hai chỉ lộ ra khi container `api` bắt đầu chạy.
- Trong lúc rollout còn dở, `kubectl logs deploy/order-api` có thể lấy log của Pod cũ; chỉ đích danh Pod mới để không chẩn đoán lại lỗi đã sửa.
@@@ ckad-de-multi-10
comp: de-multi
level: 2
minutes: 6
title: Pod đa container với init container chờ Service
context: namespace `apx`
docs: Communicate Between Containers in the Same Pod | https://kubernetes.io/docs/tasks/access-application-cluster/communicate-containers-same-pod-shared-volume/
@@task
Làm việc trong namespace `apx` (tạo nếu chưa có). Team backend yêu cầu một Pod web chỉ được khởi động phần chính sau khi Service của database đã tồn tại và phân giải được DNS trong cluster.

1. Tạo namespace `apx` nếu chưa có.
2. Tạo Pod tên `web-101` dùng image `nginx:1.27-alpine`, có init container tên `wait-db` dùng image `busybox:1.36` chạy vòng lặp `until nslookup db-svc; do sleep 2; done` cho đến khi Service `db-svc` phân giải được DNS.
3. Xác nhận Pod đang kẹt ở trạng thái `Init:0/1` (vì `db-svc` chưa tồn tại).
4. Tạo Deployment tên `db` dùng image `redis:7-alpine` trong namespace `apx`, rồi expose thành Service tên `db-svc` port `6379`.
5. Xác nhận Pod `web-101` chuyển sang trạng thái `Running`.
@@hints
- Generate YAML nhanh: `kubectl run web-101 --image=nginx:1.27-alpine -n apx --dry-run=client -o yaml > pod.yaml` rồi thêm phần `initContainers`.
- Init container phải kết thúc thành công (exit 0) thì container chính mới khởi động.
- Theo dõi init container bằng `kubectl logs web-101 -c wait-db -n apx`.
@@solution
Tạo namespace và generate YAML cho Pod:

```bash
kubectl create ns apx
kubectl run web-101 --image=nginx:1.27-alpine -n apx --dry-run=client -o yaml > pod.yaml
```

Sửa `pod.yaml` thêm `initContainers` — YAML hoàn chỉnh:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: web-101
  namespace: apx
  labels:
    run: web-101
spec:
  initContainers:
  - name: wait-db
    image: busybox:1.36
    command: ['sh', '-c', 'until nslookup db-svc; do echo waiting for db-svc; sleep 2; done']
  containers:
  - name: web-101
    image: nginx:1.27-alpine
    ports:
    - containerPort: 80
```

Apply và quan sát Pod kẹt ở bước init:

```bash
kubectl apply -f pod.yaml
kubectl get pod web-101 -n apx          # STATUS: Init:0/1 — đúng như mong đợi
```

Tạo database và Service để init container thoát:

```bash
kubectl create deploy db --image=redis:7-alpine -n apx
kubectl expose deploy db --name=db-svc --port=6379 -n apx
```

Khi `db-svc` phân giải được DNS, `wait-db` exit 0 và container chính khởi động.
@@check
```bash
kubectl get pod web-101 -n apx
# Trước khi có db-svc: STATUS = Init:0/1
# Sau khi tạo db-svc (chờ ~5-10s): STATUS = Running, READY = 1/1

kubectl logs web-101 -c wait-db -n apx
# Thấy vài dòng "waiting for db-svc" rồi kết quả nslookup thành công

kubectl describe pod web-101 -n apx
# Events: wait-db Started → Finished TRƯỚC khi container web-101 Started
```
@@traps
- Đặt `wait-db` vào `containers` thay vì `initContainers` thì nginx khởi động ngay, không chờ Service nào cả.
- Service mang tên khác `db-svc` (ví dụ để `kubectl expose` tự lấy tên `db`) thì `nslookup db-svc` không bao giờ thành công và Pod kẹt mãi ở `Init:0/1`.
@@@ ckad-de-multi-11
comp: de-multi
level: 2
minutes: 7
title: Sidecar chia sẻ emptyDir để stream log file
context: namespace `apx`
docs: Communicate Between Containers in the Same Pod | https://kubernetes.io/docs/tasks/access-application-cluster/communicate-containers-same-pod-shared-volume/
@@task
Làm việc trong namespace `apx` (tạo nếu chưa có). Một ứng dụng legacy ghi log ra file thay vì stdout, nên `kubectl logs` không thấy gì. Bạn cần thêm sidecar đọc file log và stream ra stdout của nó.

1. Tạo Pod tên `app-logs` với container chính tên `app` dùng image `busybox:1.36`, chạy lệnh `sh -c 'while true; do date >> /var/log/app.log; sleep 5; done'`.
2. Khai báo volume tên `shared-logs` kiểu `emptyDir`, mount vào `/var/log` của container `app`.
3. Thêm sidecar tên `log-reader` dùng image `busybox:1.36` chạy `sh -c 'tail -f /var/log/app.log'`, mount cùng volume `shared-logs` tại `/var/log`.
4. Đọc log ứng dụng thông qua sidecar bằng `kubectl logs`.
5. (Biến thể K8s ≥1.29) Viết lại Pod thành `app-logs-native` dùng native sidecar: chuyển `log-reader` vào `initContainers` với `restartPolicy: Always`.
@@hints
- Hai container mount CÙNG một volume `emptyDir` thì nhìn thấy chung dữ liệu.
- Xem log của một container cụ thể: `kubectl logs app-logs -c log-reader -n apx`.
- Native sidecar = entry trong `initContainers` có thêm `restartPolicy: Always` — khởi động trước container chính và sống suốt đời Pod.
@@solution
YAML hoàn chỉnh cho pattern sidecar kinh điển:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app-logs
  namespace: apx
spec:
  volumes:
  - name: shared-logs
    emptyDir: {}
  containers:
  - name: app
    image: busybox:1.36
    command: ['sh', '-c', 'while true; do date >> /var/log/app.log; sleep 5; done']
    volumeMounts:
    - name: shared-logs
      mountPath: /var/log
  - name: log-reader
    image: busybox:1.36
    command: ['sh', '-c', 'tail -f /var/log/app.log']
    volumeMounts:
    - name: shared-logs
      mountPath: /var/log
```

```bash
kubectl apply -f app-logs.yaml
kubectl logs app-logs -c log-reader -n apx     # thấy các dòng date
```

Biến thể native sidecar (K8s ≥1.29) — sidecar nằm trong `initContainers` với `restartPolicy: Always`, đảm bảo khởi động TRƯỚC container chính và không chặn Pod kết thúc:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app-logs-native
  namespace: apx
spec:
  volumes:
  - name: shared-logs
    emptyDir: {}
  initContainers:
  - name: log-reader
    image: busybox:1.36
    restartPolicy: Always          # biến init container thành sidecar
    command: ['sh', '-c', 'touch /var/log/app.log; tail -f /var/log/app.log']
    volumeMounts:
    - name: shared-logs
      mountPath: /var/log
  containers:
  - name: app
    image: busybox:1.36
    command: ['sh', '-c', 'while true; do date >> /var/log/app.log; sleep 5; done']
    volumeMounts:
    - name: shared-logs
      mountPath: /var/log
```
@@check
```bash
kubectl get pod app-logs -n apx
# READY = 2/2, STATUS = Running

kubectl logs app-logs -c log-reader -n apx
# Mỗi ~5 giây xuất hiện một dòng dạng: Thu Aug 21 10:15:04 UTC 2026

kubectl exec app-logs -c app -n apx -- tail -3 /var/log/app.log
# Cùng nội dung — chứng minh 2 container chia sẻ volume

kubectl get pod app-logs-native -n apx
# READY = 2/2 (native sidecar được tính vào READY như container thường)
```
@@traps
- Hai container mount hai volume khác tên thì sidecar `tail` một tệp không tồn tại và thoát ngay.
- `kubectl logs app-logs` không kèm `-c log-reader` đọc container mặc định `app`, vốn không ghi gì ra stdout.
