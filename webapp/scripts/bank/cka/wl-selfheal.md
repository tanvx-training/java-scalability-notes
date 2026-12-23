@@@ cka-wl-selfheal-01
comp: wl-selfheal
level: 1
minutes: 4
title: Tách một Pod đang nghi lỗi ra khỏi Deployment mà vẫn giữ nó chạy
context: namespace `shop-31`
docs: ReplicaSet | https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/
refs: k8sbook-14, ckabook-11
@@task
Deployment `cart` trong namespace `shop-31` chạy 3 replica, đứng sau Service `cart`. Đội phát triển muốn giữ lại một Pod để điều tra.

1. Chọn Pod đứng đầu trong danh sách Pod `app=cart` (sắp theo tên) và ghi tên Pod đó vào tệp `/opt/course/31/debug-pod.txt`.
2. Tách Pod đó ra: nó vẫn phải `Running`, không còn nhận traffic từ Service `cart` và không còn do ReplicaSet quản lý.
3. Gắn cho Pod đó label `debug=true`.

Sau khi làm xong, Deployment `cart` vẫn phải có đủ 3 Pod sẵn sàng. Không sửa Deployment và Service.
@@setup
```bash
kubectl create namespace shop-31
kubectl -n shop-31 create deployment cart --image=nginx:1.27 --replicas=3
kubectl -n shop-31 expose deployment cart --port=80
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
```
@@solution
ReplicaSet chỉ quản lý Pod khớp selector, và Service cũng chọn Pod theo label. Chỉ cần gỡ label `app` khỏi Pod là cả hai cùng buông nó ra, còn ReplicaSet tạo ngay một Pod thay thế. Lấy tên Pod và ghi ra tệp trước, vì sau khi gỡ label thì Pod không còn xuất hiện khi lọc theo `app=cart`.

```bash
kubectl -n shop-31 get pods -l app=cart --sort-by=.metadata.name
POD=$(kubectl -n shop-31 get pods -l app=cart --sort-by=.metadata.name -o jsonpath='{.items[0].metadata.name}')
echo "$POD" > /opt/course/31/debug-pod.txt
kubectl -n shop-31 label pod "$POD" app- debug=true
```
@@check
```bash
POD=$(cat /opt/course/31/debug-pod.txt)
kubectl -n shop-31 get pod "$POD" --show-labels                                  # Running, có debug=true, không còn app=cart
kubectl -n shop-31 get pod "$POD" -o jsonpath='{.metadata.ownerReferences}'      # rỗng
kubectl -n shop-31 get deployment cart                                           # READY 3/3
kubectl -n shop-31 get endpointslices -l kubernetes.io/service-name=cart -o yaml # 3 địa chỉ, không có Pod đã tách
```
@@traps
- Gỡ label `pod-template-hash` thay vì `app` làm ReplicaSet buông Pod, nhưng Service chọn theo `app=cart` vẫn gửi traffic vào Pod đang điều tra.
- Pod đã tách không còn ai quản lý: nếu lỡ xoá nó thì không có gì tạo lại và dữ liệu cần điều tra mất hẳn.
@@@ cka-wl-selfheal-02
comp: wl-selfheal
level: 2
minutes: 7
title: Chạy một agent đọc log trên mọi node, kể cả control plane
context: namespace `obs-08`, cluster có node control plane và worker
docs: DaemonSet | https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
refs: k8sbook-17
@@task
Đội vận hành cần một agent chạy trên từng node của cluster, kể cả node control plane.

Trong namespace `obs-08`, tạo DaemonSet `node-agent` với các yêu cầu sau:

1. Label `app=node-agent` cho Pod, một container tên `agent` dùng image `busybox:1.36`, chạy lệnh `sleep 1d`.
2. Request `cpu: 20m` và `memory: 32Mi`.
3. Mount thư mục `/var/log` của node vào `/host/log` trong container, chỉ đọc.
4. Pod phải được lập lịch cả trên node control plane (taint mặc định `node-role.kubernetes.io/control-plane:NoSchedule`).
@@setup
```bash
kubectl create namespace obs-08
```
@@solution
Không có lệnh `kubectl create daemonset`. Cách nhanh nhất là sinh YAML của Deployment rồi đổi `kind`, bỏ `replicas`, `strategy` và `status`.

```bash
kubectl -n obs-08 create deployment node-agent --image=busybox:1.36 \
  --dry-run=client -o yaml > ds.yaml
```

Sửa `ds.yaml` thành như sau rồi apply. Toleration cho phép Pod vào node control plane đang có taint.

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: node-agent
  namespace: obs-08
spec:
  selector:
    matchLabels:
      app: node-agent
  template:
    metadata:
      labels:
        app: node-agent
    spec:
      tolerations:
      - key: node-role.kubernetes.io/control-plane
        operator: Exists
        effect: NoSchedule
      containers:
      - name: agent
        image: busybox:1.36
        command: ["sleep", "1d"]
        resources:
          requests:
            cpu: 20m
            memory: 32Mi
        volumeMounts:
        - name: varlog
          mountPath: /host/log
          readOnly: true
      volumes:
      - name: varlog
        hostPath:
          path: /var/log
```

```bash
kubectl apply -f ds.yaml
kubectl -n obs-08 rollout status daemonset node-agent
```
@@check
```bash
kubectl get nodes                                         # đếm số node
kubectl -n obs-08 get daemonset node-agent                # DESIRED và READY bằng số node
kubectl -n obs-08 get pods -o wide                        # mỗi node một Pod, có cả control plane
kubectl -n obs-08 exec ds/node-agent -- touch /host/log/x # lỗi Read-only file system
```
@@traps
- Thiếu toleration thì DaemonSet vẫn báo đủ Pod trên các worker, `DESIRED` chỉ thấp hơn số node nên rất dễ bỏ qua.
- Đặt `readOnly: true` trong `volumes.hostPath` là sai chỗ: trường này thuộc `volumeMounts` của container.
@@@ cka-wl-selfheal-03
comp: wl-selfheal
level: 2
minutes: 7
title: Dựng ứng dụng có tên mạng ổn định cho từng Pod
context: namespace `ledger-05`
docs: StatefulSets | https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
refs: k8sbook-16
@@task
Ứng dụng ghi sổ cần mỗi bản sao có tên cố định và có thể được gọi riêng qua DNS, kể cả sau khi Pod bị tạo lại.

Trong namespace `ledger-05`:

1. Tạo headless Service `journal`, cổng 80, chọn các Pod có label `app=journal`.
2. Tạo StatefulSet `journal` gồm 3 replica, image `nginx:1.27-alpine`, containerPort 80, dùng Service trên làm Service quản lý. Không cần volume.
3. Ghi tên DNS đầy đủ (FQDN) của Pod thứ hai vào tệp `/opt/course/5/peer.txt`. Cluster domain là `cluster.local`.
@@setup
```bash
kubectl create namespace ledger-05
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Headless Service tạo được bằng lệnh với `--clusterip=None`; lệnh này tự đặt selector `app=journal` theo tên Service.

```bash
kubectl -n ledger-05 create service clusterip journal --clusterip=None --tcp=80:80
```

StatefulSet không có lệnh tạo nên viết YAML (hoặc chép mẫu từ tài liệu). `serviceName` phải trùng tên headless Service thì mỗi Pod mới có bản ghi DNS riêng.

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: journal
  namespace: ledger-05
spec:
  serviceName: journal
  replicas: 3
  selector:
    matchLabels:
      app: journal
  template:
    metadata:
      labels:
        app: journal
    spec:
      containers:
      - name: nginx
        image: nginx:1.27-alpine
        ports:
        - containerPort: 80
```

Lưu thành `sts.yaml`, apply và ghi tên. Pod đánh số từ 0 nên Pod thứ hai là `journal-1`.

```bash
kubectl apply -f sts.yaml
kubectl -n ledger-05 rollout status statefulset journal
echo journal-1.journal.ledger-05.svc.cluster.local > /opt/course/5/peer.txt
```
@@check
```bash
kubectl -n ledger-05 get svc journal            # CLUSTER-IP là None
kubectl -n ledger-05 get pods                   # journal-0, journal-1, journal-2 đều Running
kubectl -n ledger-05 run dnscheck --rm -i --restart=Never --image=busybox:1.36 -- \
  nslookup "$(cat /opt/course/5/peer.txt)"      # phân giải ra IP của journal-1
kubectl -n ledger-05 delete pod journal-1       # Pod mới vẫn tên journal-1
```
@@traps
- Quên `--clusterip=None` thì Service có ClusterIP và tên `journal-1.journal...` không phân giải được. `clusterIP` không sửa được tại chỗ, phải xoá Service rồi tạo lại.
- `serviceName` ghi sai thì StatefulSet vẫn chạy đủ 3 Pod, lỗi chỉ lộ ra khi tra DNS của từng Pod.
@@@ cka-wl-selfheal-04
comp: wl-selfheal
level: 2
minutes: 7
title: Thêm kiểm tra sức khoẻ và cập nhật không gián đoạn cho web danh mục
context: namespace `catalog-17`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/ ; Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: k8sbook-06, k8sbook-15
@@task
Deployment `catalog-web` trong namespace `catalog-17` (container `nginx`) chưa có kiểm tra sức khoẻ nào. Cập nhật Deployment:

1. Readiness probe: HTTP GET đường dẫn `/` cổng 80, bắt đầu sau 5 giây, lặp mỗi 10 giây.
2. Liveness probe: kiểm tra kết nối TCP tới cổng 80, bắt đầu sau 15 giây, lặp mỗi 20 giây, khởi động lại sau 3 lần thất bại liên tiếp.
3. Khi rolling update, số Pod sẵn sàng không bao giờ được thấp hơn số replica mong muốn, và chỉ được tạo dư tối đa 1 Pod.

Rollout phải hoàn tất.
@@setup
```bash
kubectl create namespace catalog-17
kubectl -n catalog-17 create deployment catalog-web --image=nginx:1.27 --replicas=3
```
@@solution
Probe và strategy đều phải sửa YAML, nên mở `kubectl edit` một lần và thêm cả hai.

```bash
kubectl -n catalog-17 edit deployment catalog-web
```

Trong `spec`, thay khối `strategy` bằng đoạn sau. `maxUnavailable: 0` giữ đủ Pod sẵn sàng, `maxSurge: 1` giới hạn số Pod dư.

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0
    maxSurge: 1
```

Trong `spec.template.spec.containers[0]`, thêm hai probe.

```yaml
readinessProbe:
  httpGet:
    path: /
    port: 80
  initialDelaySeconds: 5
  periodSeconds: 10
livenessProbe:
  tcpSocket:
    port: 80
  initialDelaySeconds: 15
  periodSeconds: 20
  failureThreshold: 3
```

```bash
kubectl -n catalog-17 rollout status deployment catalog-web
```
@@check
```bash
kubectl -n catalog-17 get deployment catalog-web        # READY 3/3, UP-TO-DATE 3
kubectl -n catalog-17 describe deployment catalog-web   # Liveness tcp-socket :80, Readiness http-get, 0 max unavailable, 1 max surge
kubectl -n catalog-17 get pods                          # RESTARTS bằng 0
```
@@traps
- Probe đặt ngang hàng với `containers` thay vì nằm trong từng container thì API server từ chối vì trường không hợp lệ ở Pod spec.
- Chỉ đặt `maxUnavailable: 0` mà bỏ `maxSurge` thì `maxSurge` giữ mặc định 25%, với 3 replica tình cờ ra 1 nhưng sẽ vượt yêu cầu khi scale lên.
@@@ cka-wl-selfheal-05
comp: wl-selfheal
level: 3
minutes: 9
title: Worker xuất hoá đơn bị khởi động lại liên tục và không bao giờ sẵn sàng
context: namespace `billing-26`
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
refs: k8sbook-06, ckadbook-14
@@task
Deployment `invoice-worker` trong namespace `billing-26` liên tục bị khởi động lại. Theo đội phát triển, ứng dụng cần khoảng 60 giây để khởi động, sau đó tạo tệp `/tmp/ready`.

Sửa Deployment sao cho:

1. Ứng dụng được phép khởi động tối đa 120 giây trước khi bị coi là hỏng, kiểm tra mỗi 5 giây.
2. Sau khi đã khởi động, việc phát hiện ứng dụng hỏng vẫn nhanh như cấu hình liveness hiện tại.
3. Pod chỉ được coi là Ready khi tệp `/tmp/ready` tồn tại (kiểm tra mỗi 5 giây).

Không đổi image, lệnh chạy và liveness probe.
@@setup
```bash
kubectl create namespace billing-26
kubectl apply -f - <<'YAML'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: invoice-worker
  namespace: billing-26
spec:
  replicas: 1
  selector:
    matchLabels:
      app: invoice-worker
  template:
    metadata:
      labels:
        app: invoice-worker
    spec:
      terminationGracePeriodSeconds: 5
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sh", "-c", "sleep 60; touch /tmp/ready; sleep 1d"]
        livenessProbe:
          exec:
            command: ["cat", "/tmp/ready"]
          periodSeconds: 5
          failureThreshold: 3
YAML
```
@@solution
Xem sự kiện của Pod trước. `describe` cho thấy `Liveness probe failed` rồi `failed liveness probe, will be restarted`: container bị giết sau khoảng 15 giây, trong khi ứng dụng cần 60 giây.

```bash
kubectl -n billing-26 get pods
kubectl -n billing-26 describe pod -l app=invoice-worker
kubectl -n billing-26 get deployment invoice-worker -o yaml
```

Tăng `initialDelaySeconds` hay `failureThreshold` của liveness đều trái đề. Startup probe là đúng chỗ: trong lúc nó chưa thành công, liveness và readiness bị hoãn. 24 lần x 5 giây = 120 giây.

```bash
kubectl -n billing-26 edit deployment invoice-worker
```

Thêm vào container `worker`, ngang hàng với `livenessProbe`:

```yaml
startupProbe:
  exec:
    command: ["cat", "/tmp/ready"]
  periodSeconds: 5
  failureThreshold: 24
readinessProbe:
  exec:
    command: ["cat", "/tmp/ready"]
  periodSeconds: 5
```

```bash
kubectl -n billing-26 rollout status deployment invoice-worker --timeout=180s
```
@@check
```bash
kubectl -n billing-26 get pods          # sau hơn 1 phút: 1/1 Running, RESTARTS 0
kubectl -n billing-26 get deployment invoice-worker -o jsonpath='{.spec.template.spec.containers[0]}'
# có startupProbe (periodSeconds 5, failureThreshold 24), readinessProbe; livenessProbe giữ nguyên 5 và 3
```
@@traps
- Nâng `failureThreshold` của liveness cho đủ 60 giây làm Pod hết bị khởi động lại nhưng về sau phát hiện treo chậm hơn nhiều, trái yêu cầu.
- `failureThreshold: 3` mặc định của startup probe với chu kỳ 5 giây chỉ cho 15 giây, vòng khởi động lại vẫn y nguyên.
