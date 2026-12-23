@@@ ckad-ob-probes-01
comp: ob-probes
level: 1
minutes: 4
title: Pod worker tự kiểm sức khoẻ bằng lệnh trong container
context: namespace `worker-05`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14
@@task
Tạo Pod `ping-worker` trong namespace `worker-05` với một container tên `worker`, image `busybox:1.36`, chạy lệnh `sh -c 'touch /tmp/healthy; sleep 3600'`.

Container cần có liveness probe chạy lệnh `cat /tmp/healthy`: lần kiểm đầu sau 5 giây, lặp lại mỗi 10 giây, restart sau 3 lần thất bại liên tiếp.
@@setup
```bash
kubectl create namespace worker-05
```
@@solution
Sinh khung YAML bằng `kubectl run`, sau đó chỉ cần chèn khối `livenessProbe`.

```bash
kubectl -n worker-05 run ping-worker --image=busybox:1.36 --dry-run=client -o yaml \
  --command -- sh -c 'touch /tmp/healthy; sleep 3600' > ping-worker.yaml
```

Sửa tên container thành `worker` và thêm probe, được manifest sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: ping-worker
  namespace: worker-05
spec:
  containers:
  - name: worker
    image: busybox:1.36
    command: ["sh", "-c", "touch /tmp/healthy; sleep 3600"]
    livenessProbe:
      exec:
        command: ["cat", "/tmp/healthy"]
      initialDelaySeconds: 5
      periodSeconds: 10
      failureThreshold: 3
```

```bash
kubectl apply -f ping-worker.yaml
```
@@check
```bash
kubectl -n worker-05 get pod ping-worker          # 1/1 Running, RESTARTS 0
kubectl -n worker-05 describe pod ping-worker | grep Liveness
# exec [cat /tmp/healthy] delay=5s ... period=10s ... #failure=3
```
@@traps
- `exec.command` là mảng từng tham số; viết `["cat /tmp/healthy"]` thì kubelet đi tìm một chương trình có tên chứa dấu cách và probe luôn thất bại.
- `kubectl run` đặt tên container trùng tên Pod; không đổi thành `worker` là sai yêu cầu.

@@@ ckad-ob-probes-02
comp: ob-probes
level: 1
minutes: 4
title: Chỉ nhận traffic khi trang chủ của catalog trả lời được
context: namespace `store-06`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14
@@task
Deployment `catalog` trong namespace `store-06` đang chạy 3 replica nhưng Pod được coi là sẵn sàng ngay khi container khởi động.

Thêm cho container `nginx` một readiness probe gọi HTTP GET `/` cổng `80`, chờ 3 giây trước lần kiểm đầu và lặp lại mỗi 5 giây. Đợi rollout hoàn tất.
@@setup
```bash
kubectl create namespace store-06
kubectl -n store-06 create deployment catalog --image=nginx:1.27 --replicas=3
```
@@solution
Probe nằm trong Pod template nên sửa Deployment là đủ, controller sẽ tự thay Pod. Dùng `kubectl edit` và thêm khối dưới đây vào container `nginx`.

```bash
kubectl -n store-06 edit deployment catalog
```

```yaml
# thêm cùng cấp với image và name của container nginx
readinessProbe:
  httpGet:
    path: /
    port: 80
  initialDelaySeconds: 3
  periodSeconds: 5
```

```bash
kubectl -n store-06 rollout status deployment catalog
```
@@check
```bash
kubectl -n store-06 get deployment catalog   # READY 3/3, UP-TO-DATE 3
kubectl -n store-06 describe deployment catalog | grep Readiness
# http-get http://:80/ delay=3s ... period=5s
```
@@traps
- Đặt `readinessProbe` dưới `spec.template.spec` thay vì trong phần tử của `containers` thì bị từ chối vì trường không tồn tại ở đó.
- Đề yêu cầu readiness chứ không phải liveness: dùng nhầm `livenessProbe` thì lỗi sẽ làm restart container thay vì ngừng gửi traffic.

@@@ ckad-ob-probes-03
comp: ob-probes
level: 2
minutes: 7
title: Ứng dụng khởi động chậm bị restart trước khi kịp phục vụ
context: namespace `erp-07`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14, k8sbook-06
@@task
Pod `legacy-erp` trong namespace `erp-07` cần khoảng 40 giây để khởi động nhưng liên tục bị restart. Manifest nằm ở `/opt/course/7/legacy-erp.yaml`.

1. Giữ nguyên liveness probe.
2. Thêm startup probe gọi cùng endpoint, kiểm mỗi 5 giây, cho ứng dụng tối đa 90 giây để khởi động.
3. Tạo lại Pod từ tệp đã sửa và bảo đảm nó chạy ổn định, không restart.
@@setup
```bash
kubectl create namespace erp-07
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
cat > /opt/course/7/legacy-erp.yaml <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: legacy-erp
  namespace: erp-07
spec:
  containers:
  - name: erp
    image: busybox:1.36
    command: ["sh", "-c", "mkdir -p /tmp/www; sleep 40; echo ok > /tmp/www/healthz; exec httpd -f -p 8080 -h /tmp/www"]
    livenessProbe:
      httpGet:
        path: /healthz
        port: 8080
      initialDelaySeconds: 5
      periodSeconds: 5
      failureThreshold: 3
EOF
kubectl apply -f /opt/course/7/legacy-erp.yaml
```
@@solution
`describe` cho thấy liveness probe bị `connection refused` và container bị kill sau vài lần kiểm, trước mốc 40 giây. Startup probe tạm hoãn liveness cho tới khi nó thành công một lần; thời gian cho phép bằng `failureThreshold × periodSeconds`, tức 18 × 5 = 90 giây.

```bash
kubectl -n erp-07 describe pod legacy-erp
```

Thêm vào container `erp` trong tệp, cùng cấp với `livenessProbe`:

```yaml
startupProbe:
  httpGet:
    path: /healthz
    port: 8080
  periodSeconds: 5
  failureThreshold: 18
```

Không sửa được probe của Pod đang chạy, nên phải xoá và tạo lại.

```bash
kubectl replace --force -f /opt/course/7/legacy-erp.yaml
kubectl -n erp-07 get pod legacy-erp -w
```
@@check
```bash
kubectl -n erp-07 get pod legacy-erp   # sau khoảng 45 giây: 1/1 Running, RESTARTS 0
kubectl -n erp-07 get pod legacy-erp -o jsonpath='{.spec.containers[0].startupProbe.failureThreshold}'   # 18
kubectl -n erp-07 get pod legacy-erp -o jsonpath='{.spec.containers[0].livenessProbe.initialDelaySeconds}'   # 5
```
@@traps
- `kubectl apply` lên Pod đang chạy sẽ bị từ chối vì probe không nằm trong số trường được phép sửa; cần `replace --force` hoặc xoá rồi tạo.
- Giữ `failureThreshold` mặc định là 3 thì startup probe chỉ cho 15 giây và Pod vẫn bị restart.

@@@ ckad-ob-probes-04
comp: ob-probes
level: 2
minutes: 7
title: Hai kiểu probe khác nhau cho Deployment Redis
context: namespace `cache-08`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14
@@task
Cấu hình health check cho Deployment `cache` (container `redis`) trong namespace `cache-08`.

1. Khai báo cổng `6379` của container với tên `redis`.
2. Readiness probe: kiểm kết nối TCP tới cổng, tham chiếu bằng **tên** cổng, mỗi 5 giây.
3. Liveness probe: chạy `redis-cli ping` trong container, bắt đầu sau 15 giây, mỗi 20 giây.
4. Đợi rollout hoàn tất.
@@setup
```bash
kubectl create namespace cache-08
kubectl -n cache-08 create deployment cache --image=redis:7 --replicas=2
```
@@solution
Không có lệnh imperative nào tạo probe, nên sửa trực tiếp Deployment đang có.

```bash
kubectl -n cache-08 edit deployment cache
```

Phần container sau khi sửa (các trường khác giữ nguyên):

```yaml
containers:
- name: redis
  image: redis:7
  ports:
  - name: redis
    containerPort: 6379
  readinessProbe:
    tcpSocket:
      port: redis
    periodSeconds: 5
  livenessProbe:
    exec:
      command: ["redis-cli", "ping"]
    initialDelaySeconds: 15
    periodSeconds: 20
```

```bash
kubectl -n cache-08 rollout status deployment cache
```
@@check
```bash
kubectl -n cache-08 get pods   # hai Pod 1/1 Running, RESTARTS 0
kubectl -n cache-08 describe deployment cache | grep -E 'Liveness|Readiness'
# Liveness: exec [redis-cli ping] delay=15s ... period=20s
# Readiness: tcp-socket :redis ... period=5s
```
@@traps
- Dùng `port: redis` mà quên đặt `name: redis` trong `ports` thì kubelet không phân giải được tên cổng và Pod không bao giờ Ready.
- Probe `exec` chỉ nhìn mã thoát: `redis-cli ping` vẫn có thể thoát 0 khi server trả lời lỗi, nên đừng coi nó là phép kiểm dữ liệu đầy đủ.

@@@ ckad-ob-probes-05
comp: ob-probes
level: 2
minutes: 6
title: Frontend liên tục restart dù image không đổi
context: namespace `web-09`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14, ckadbook-15
@@task
Pod của Deployment `frontend` trong namespace `web-09` liên tục restart. Ứng dụng là nginx mặc định.

1. Tìm nguyên nhân và ghi **thông báo lỗi** trong event của kubelet (dòng bắt đầu bằng `Liveness probe failed`) vào `/opt/course/9/cause.txt`.
2. Sửa Deployment để Pod chạy ổn định. Không được gỡ probe.
@@setup
```bash
kubectl create namespace web-09
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: web-09
spec:
  replicas: 2
  selector:
    matchLabels: {app: frontend}
  template:
    metadata:
      labels: {app: frontend}
    spec:
      containers:
      - name: nginx
        image: nginx:1.27
        livenessProbe:
          httpGet: {path: /, port: 8080}
          initialDelaySeconds: 5
          periodSeconds: 5
          failureThreshold: 2
EOF
```
@@solution
Xem `RESTARTS`, rồi đọc event: kubelet ghi rõ vì sao nó kill container. Event `Unhealthy` cho thấy probe gọi cổng 8080 trong khi nginx nghe ở cổng 80.

```bash
kubectl -n web-09 get pods
kubectl -n web-09 describe pod -l app=frontend
kubectl -n web-09 get events --field-selector reason=Unhealthy \
  -o jsonpath='{.items[0].message}' > /opt/course/9/cause.txt
```

Sửa `port: 8080` thành `port: 80` trong `livenessProbe`.

```bash
kubectl -n web-09 edit deployment frontend
kubectl -n web-09 rollout status deployment frontend
```
@@check
```bash
cat /opt/course/9/cause.txt   # Liveness probe failed: ... :8080 ... connection refused
kubectl -n web-09 get pods    # hai Pod mới 1/1 Running, RESTARTS 0 sau hơn 30 giây
kubectl -n web-09 get deployment frontend -o jsonpath='{.spec.template.spec.containers[0].livenessProbe.httpGet.port}'   # 80
```
@@traps
- Sửa Deployment trước khi lấy thông báo lỗi thì Pod cũ bị thay, việc tìm lại đúng dòng event khó hơn nhiều.
- `kubectl logs` của nginx không nói gì về probe thất bại; thông tin nằm ở event của Pod.

@@@ ckad-ob-probes-06
comp: ob-probes
level: 3
minutes: 10
title: Service của trang tài liệu không phản hồi và Pod restart
context: namespace `docs-10`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14, ckadbook-15
@@task
Service `docs-site` trong namespace `docs-10` không phản hồi, các Pod phía sau không bao giờ Ready và thỉnh thoảng restart. Ứng dụng là Apache httpd mặc định, phục vụ trang chủ tại `/` trên cổng `80`.

1. Sửa Deployment `docs-site` để cả 2 Pod Ready và không restart nữa. Giữ cả hai probe và giữ nguyên kiểu kiểm của từng probe.
2. Ghi địa chỉ IP của các endpoint thuộc Service `docs-site` vào `/opt/course/10/endpoints.txt`, mỗi IP một dòng.
@@setup
```bash
kubectl create namespace docs-10
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
cat <<'EOF' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: docs-site
  namespace: docs-10
spec:
  replicas: 2
  selector:
    matchLabels: {app: docs-site}
  template:
    metadata:
      labels: {app: docs-site}
    spec:
      containers:
      - name: httpd
        image: httpd:2.4
        readinessProbe:
          httpGet: {path: /healthz, port: 80}
          periodSeconds: 5
        livenessProbe:
          tcpSocket: {port: 8080}
          initialDelaySeconds: 10
          periodSeconds: 10
EOF
kubectl -n docs-10 expose deployment docs-site --port=80
```
@@solution
Có hai triệu chứng nên kiểm cả hai probe. Event cho thấy readiness nhận mã `404` (đường dẫn `/healthz` không tồn tại) và liveness bị `connection refused` ở cổng 8080.

```bash
kubectl -n docs-10 get pods
kubectl -n docs-10 describe pod -l app=docs-site
kubectl -n docs-10 edit deployment docs-site
```

Hai probe sau khi sửa:

```yaml
readinessProbe:
  httpGet:
    path: /
    port: 80
  periodSeconds: 5
livenessProbe:
  tcpSocket:
    port: 80
  initialDelaySeconds: 10
  periodSeconds: 10
```

Đợi rollout xong và `get pods` chỉ còn hai Pod mới, rồi lấy IP từ EndpointSlice của Service.

```bash
kubectl -n docs-10 rollout status deployment docs-site
kubectl -n docs-10 get pods
kubectl -n docs-10 get endpointslices -l kubernetes.io/service-name=docs-site \
  -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]}{"\n"}{end}' \
  > /opt/course/10/endpoints.txt
```
@@check
```bash
kubectl -n docs-10 get pods   # hai Pod 1/1 Running, RESTARTS 0 sau hơn một phút
cat /opt/course/10/endpoints.txt
kubectl -n docs-10 get pods -o wide   # IP hai Pod trùng với hai dòng trong tệp
kubectl -n docs-10 run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- http://docs-site   # It works!
```
@@traps
- Sửa readiness xong thấy Pod Ready rồi dừng: liveness sai cổng vẫn kill container sau khoảng 30 đến 40 giây.
- Ghi IP trước khi rollout hoàn tất sẽ lẫn địa chỉ của Pod cũ hoặc Pod chưa Ready vào tệp.

@@@ ckad-ob-probes-07
comp: ob-probes
level: 2
minutes: 8
title: Tạm rút một Pod khỏi Service để bảo trì mà không restart
context: namespace `pay-11`
docs: Pod Lifecycle | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: ckadbook-14
@@task
Deployment `checkout` (container `nginx`) trong namespace `pay-11` cần một cơ chế bảo trì: khi tệp `/tmp/maintenance` tồn tại trong một Pod, Pod đó ngừng nhận traffic từ Service `checkout` nhưng container không bị restart. Xoá tệp thì Pod nhận traffic trở lại.

1. Cấu hình probe phù hợp, kiểm mỗi 5 giây, một lần thất bại là đủ để đánh dấu không sẵn sàng.
2. Sau khi rollout xong, đưa **một** Pod vào chế độ bảo trì và ghi tên Pod đó vào `/opt/course/11/maintenance-pod.txt`. Giữ nguyên trạng thái này.
@@setup
```bash
kubectl create namespace pay-11
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
kubectl -n pay-11 create deployment checkout --image=nginx:1.27-alpine --replicas=3
kubectl -n pay-11 expose deployment checkout --port=80
```
@@solution
"Ngừng nhận traffic nhưng không restart" là việc của readiness probe. Lệnh `test ! -f` thoát 0 khi tệp không tồn tại, nên có tệp nghĩa là probe thất bại.

```bash
kubectl -n pay-11 edit deployment checkout
```

Thêm vào container `nginx`:

```yaml
readinessProbe:
  exec:
    command: ["sh", "-c", "test ! -f /tmp/maintenance"]
  periodSeconds: 5
  failureThreshold: 1
```

Chờ rollout xong mới chọn Pod, vì rollout thay toàn bộ Pod cũ.

```bash
kubectl -n pay-11 rollout status deployment checkout
kubectl -n pay-11 get pods
POD=$(kubectl -n pay-11 get pods -l app=checkout --sort-by=.metadata.creationTimestamp \
  -o jsonpath='{.items[-1:].metadata.name}')
kubectl -n pay-11 exec "$POD" -- touch /tmp/maintenance
echo "$POD" > /opt/course/11/maintenance-pod.txt
```
@@check
```bash
kubectl -n pay-11 get pods   # Pod trong tệp là 0/1 Running, RESTARTS 0; hai Pod kia 1/1
kubectl -n pay-11 get endpointslices -l kubernetes.io/service-name=checkout \
  -o jsonpath='{range .items[*].endpoints[*]}{.targetRef.name}{" "}{.conditions.ready}{"\n"}{end}'
# Pod trong tệp: false; hai Pod còn lại: true
```
@@traps
- Dùng liveness probe cho việc này thì kubelet restart container, tệp `/tmp/maintenance` mất theo và Pod lại nhận traffic.
- Tạo tệp trước khi rollout hoàn tất có thể trúng một Pod cũ sắp bị xoá, hoặc làm rollout đứng.
@@@ ckad-ob-probes-08
comp: ob-probes
level: 2
minutes: 6
title: Liveness và readiness probe với tham số cụ thể
context: namespace `venus`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
@@task
Làm việc trong namespace `venus` (tạo nếu chưa có). Ứng dụng cần: liveness probe qua HTTP để restart khi treo, và readiness probe qua file cờ — pod chỉ nhận traffic khi file `/tmp/ready` tồn tại.

1. Tạo Pod `probe-pod` dùng image `nginx:1.27-alpine` trong namespace `venus`.
2. Thêm `livenessProbe` kiểu `httpGet` path `/` port `80` với: `initialDelaySeconds: 5`, `periodSeconds: 10`, `failureThreshold: 3`.
3. Thêm `readinessProbe` kiểu `exec` chạy lệnh `cat /tmp/ready` với: `initialDelaySeconds: 5`, `periodSeconds: 5`.
4. Xác nhận Pod `Running` nhưng `READY 0/1` (vì file `/tmp/ready` chưa tồn tại).
5. Tạo file `/tmp/ready` bên trong container và xác nhận Pod chuyển sang `READY 1/1`.
@@hints
- Readiness fail KHÔNG restart container — chỉ loại pod khỏi Service endpoints; liveness fail mới restart.
- Tạo file cờ: `kubectl exec probe-pod -n venus -- touch /tmp/ready`.
@@solution
Generate khung rồi thêm 2 probe — YAML hoàn chỉnh:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: probe-pod
  namespace: venus
  labels:
    run: probe-pod
spec:
  containers:
  - name: probe-pod
    image: nginx:1.27-alpine
    ports:
    - containerPort: 80
    livenessProbe:
      httpGet:
        path: /
        port: 80
      initialDelaySeconds: 5
      periodSeconds: 10
      failureThreshold: 3
    readinessProbe:
      exec:
        command: ['cat', '/tmp/ready']
      initialDelaySeconds: 5
      periodSeconds: 5
```

```bash
kubectl apply -f probe-pod.yaml
kubectl get pod probe-pod -n venus          # Running nhưng READY 0/1

# Bật cờ ready:
kubectl exec probe-pod -n venus -- touch /tmp/ready
kubectl get pod probe-pod -n venus -w       # trong ~5s chuyển READY 1/1
```
@@check
```bash
# Trước khi touch:
kubectl get pod probe-pod -n venus
# STATUS = Running, READY = 0/1

kubectl describe pod probe-pod -n venus | grep -A3 Conditions
# Ready = False
# Events có dòng: Readiness probe failed: cat: can't open '/tmp/ready'

# Sau khi touch /tmp/ready (chờ tối đa 5s — periodSeconds):
kubectl get pod probe-pod -n venus
# READY = 1/1

kubectl get pod probe-pod -n venus -o jsonpath='{.spec.containers[0].livenessProbe.failureThreshold}'
# 3
```
@@traps
- Nhầm hai probe với nhau: liveness kiểu `cat /tmp/ready` khiến container bị restart liên tục thay vì chỉ ở `0/1`.
- Probe khai trong từng container; đặt ở cấp `spec` của Pod là manifest bị từ chối.
