@@@ ckad-en-resources-01
comp: en-resources
level: 1
minutes: 4
title: Tạo Pod có request và giới hạn bộ nhớ nhưng không giới hạn CPU
context: namespace `catalog`
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18
@@task
Tạo Pod `search` trong namespace `catalog` với image `nginx:1.27` và container tên `search`:

- request `cpu: 100m`, `memory: 128Mi`;
- limit `memory: 256Mi`;
- không đặt limit CPU.
@@setup
```bash
kubectl create namespace catalog
```
@@solution
`kubectl run` không còn cờ để khai tài nguyên, nên sinh YAML bằng `--dry-run=client` rồi điền khối `resources`.

```bash
kubectl -n catalog run search --image=nginx:1.27 --dry-run=client -o yaml > search.yaml
```

Sửa `search.yaml` để có nội dung như sau.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: search
  namespace: catalog
spec:
  containers:
  - name: search
    image: nginx:1.27
    resources:
      requests:
        cpu: 100m
        memory: 128Mi
      limits:
        memory: 256Mi
```

```bash
kubectl apply -f search.yaml
```
@@check
```bash
kubectl -n catalog get pod search   # Running
kubectl -n catalog get pod search -o jsonpath='{.spec.containers[0].resources}'
# limits chỉ có memory 256Mi; requests có cpu 100m và memory 128Mi
```
@@traps
- Viết `128M` thay cho `128Mi` là đơn vị khác (hệ thập phân), chấm theo giá trị sẽ lệch.
- Sinh YAML xong mà còn để dòng `resources: {}` rồi thêm khối `resources` thứ hai thì khoá bị trùng, apply báo lỗi hoặc mất giá trị.

@@@ ckad-en-resources-02
comp: en-resources
level: 1
minutes: 3
title: Đặt tài nguyên cho một container trong Deployment hai container
context: namespace `shop-eu`
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18
@@task
Deployment `checkout` trong namespace `shop-eu` có hai container: `app` và `log-agent`.

Chỉ cho container `app`: request `cpu: 50m`, `memory: 64Mi`; limit `cpu: 250m`, `memory: 128Mi`. Không thay đổi container `log-agent`. Đảm bảo rollout hoàn tất.
@@setup
```bash
kubectl create namespace shop-eu
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout
  namespace: shop-eu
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
      containers:
      - name: app
        image: nginx:1.27-alpine
      - name: log-agent
        image: busybox:1.36
        command: ["sleep", "3600"]
EOF
```
@@solution
`kubectl set resources` với `-c` chỉ tác động đúng container được nêu, nhanh và ít sai hơn sửa YAML.

```bash
kubectl -n shop-eu set resources deployment checkout -c=app \
  --requests=cpu=50m,memory=64Mi --limits=cpu=250m,memory=128Mi
kubectl -n shop-eu rollout status deployment checkout
```
@@check
```bash
kubectl -n shop-eu get deploy checkout -o jsonpath='{range .spec.template.spec.containers[*]}{.name}{" "}{.resources}{"\n"}{end}'
# app có đủ bốn giá trị; log-agent là {}
kubectl -n shop-eu get pods -l app=checkout   # 2 Pod, 2/2 Running
```
@@traps
- Bỏ `-c=app` thì `set resources` áp cho mọi container, `log-agent` bị đổi theo.
- Sửa trực tiếp Pod đang chạy thay vì Deployment không giữ được thay đổi: Pod mới sinh ra vẫn theo template cũ.

@@@ ckad-en-resources-03
comp: en-resources
level: 2
minutes: 6
title: Pod của dịch vụ báo cáo nằm Pending mãi
context: namespace `reporting`
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18
@@task
Các Pod của Deployment `report-gen` trong namespace `reporting` đứng ở trạng thái `Pending`.

1. Ghi lý do mà scheduler đưa ra (message của sự kiện `FailedScheduling`) vào `/opt/course/13/reason.txt`.
2. Sửa Deployment để cả 2 Pod `Running` với request `cpu: 100m`, `memory: 128Mi` và limit `cpu: 200m`, `memory: 256Mi`.
@@setup
```bash
kubectl create namespace reporting
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-gen
  namespace: reporting
spec:
  replicas: 2
  selector:
    matchLabels:
      app: report-gen
  template:
    metadata:
      labels:
        app: report-gen
    spec:
      containers:
      - name: report-gen
        image: busybox:1.36
        command: ["sleep", "3600"]
        resources:
          requests:
            cpu: "100"
            memory: 128Mi
          limits:
            cpu: "100"
            memory: 256Mi
EOF
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
```
@@solution
Với Pod `Pending`, xem sự kiện trước. `Insufficient cpu` nghĩa là không node nào còn đủ phần CPU allocatable cho request; ở đây request là `100` CPU, không phải `100m`.

```bash
kubectl -n reporting describe pod -l app=report-gen
kubectl -n reporting get events --field-selector reason=FailedScheduling \
  -o jsonpath='{.items[0].message}' > /opt/course/13/reason.txt
```

Sửa cả request lẫn limit trong Pod template.

```bash
kubectl -n reporting set resources deployment report-gen \
  --requests=cpu=100m,memory=128Mi --limits=cpu=200m,memory=256Mi
kubectl -n reporting rollout status deployment report-gen
```
@@check
```bash
kubectl -n reporting get pods -l app=report-gen   # 2 Pod Running
cat /opt/course/13/reason.txt                     # có Insufficient cpu
kubectl -n reporting get deploy report-gen -o jsonpath='{.spec.template.spec.containers[0].resources}'
```
@@traps
- `cpu: "100"` là 100 lõi CPU; đơn vị millicore bắt buộc có hậu tố `m`.
- Sửa mỗi limit xuống 200m mà giữ request 100 thì API server từ chối vì request không được lớn hơn limit.

@@@ ckad-en-resources-04
comp: en-resources
level: 2
minutes: 7
title: Tạo ba Pod thuộc ba lớp QoS khác nhau
context: namespace `qos-lab`
docs: Pod Quality of Service Classes | https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/
refs: ckadbook-18
@@task
Trong namespace `qos-lab`, tạo ba Pod dùng image `nginx:1.27-alpine`, mỗi Pod một container:

- `gold`: thuộc QoS class `Guaranteed`, với `cpu: 100m` và `memory: 64Mi`.
- `silver`: thuộc QoS class `Burstable`, chỉ khai request `memory: 64Mi`.
- `bronze`: thuộc QoS class `BestEffort`.

Ghi tên và QoS class do cluster gán cho ba Pod (mỗi Pod một dòng) vào `/opt/course/14/qos.txt`.
@@setup
```bash
kubectl create namespace qos-lab
sudo mkdir -p /opt/course/14 && sudo chown "$USER" /opt/course/14
```
@@solution
QoS class được suy ra từ `resources`: `Guaranteed` khi mọi container có limit CPU và memory bằng request; `BestEffort` khi không khai gì; còn lại là `Burstable`. `bronze` tạo bằng lệnh, hai Pod kia cần khối `resources`.

```bash
kubectl -n qos-lab run bronze --image=nginx:1.27-alpine
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: gold
  namespace: qos-lab
spec:
  containers:
  - name: gold
    image: nginx:1.27-alpine
    resources:
      requests:
        cpu: 100m
        memory: 64Mi
      limits:
        cpu: 100m
        memory: 64Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: silver
  namespace: qos-lab
spec:
  containers:
  - name: silver
    image: nginx:1.27-alpine
    resources:
      requests:
        memory: 64Mi
EOF
kubectl -n qos-lab get pods --no-headers \
  -o custom-columns=NAME:.metadata.name,QOS:.status.qosClass > /opt/course/14/qos.txt
```
@@check
```bash
cat /opt/course/14/qos.txt
# bronze BestEffort, gold Guaranteed, silver Burstable
kubectl -n qos-lab get pods   # cả ba Running
```
@@traps
- `gold` chỉ khai request thì thành `Burstable`; chỉ khai limit thì vẫn `Guaranteed` vì request được lấy bằng limit.
- Chỉ cần một container (kể cả init container) thiếu limit CPU hoặc memory là cả Pod không còn `Guaranteed`.

@@@ ckad-en-resources-05
comp: en-resources
level: 3
minutes: 8
title: Container của tiến trình nạp dữ liệu khởi động lại liên tục
context: namespace `etl`
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
refs: ckadbook-18, ckadbook-15
@@task
Pod của Deployment `importer` trong namespace `etl` restart liên tục. Khi khởi động, chương trình cần một vùng đệm khoảng 80MiB.

1. Ghi lý do kết thúc của container ở lần chạy trước (một từ, đúng như Kubernetes báo) vào `/opt/course/15/reason.txt`.
2. Sửa Deployment để Pod chạy ổn định: request `memory: 96Mi`, limit `memory: 128Mi`. Không sửa command và image.
@@setup
```bash
kubectl create namespace etl
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: importer
  namespace: etl
spec:
  replicas: 1
  selector:
    matchLabels:
      app: importer
  template:
    metadata:
      labels:
        app: importer
    spec:
      containers:
      - name: importer
        image: busybox:1.36
        command: ["sh", "-c", "dd if=/dev/zero of=/dev/null bs=80M count=1 && echo loaded && sleep 3600"]
        resources:
          requests:
            memory: 16Mi
          limits:
            memory: 32Mi
EOF
sudo mkdir -p /opt/course/15 && sudo chown "$USER" /opt/course/15
```
@@solution
Container restart liên tục thì xem `Last State`: nó cho biết lần chạy trước chết vì gì. Log thường không có gì vì tiến trình bị kernel giết.

```bash
kubectl -n etl get pods
kubectl -n etl describe pod -l app=importer
kubectl -n etl get pod -l app=importer \
  -o jsonpath='{.items[0].status.containerStatuses[0].lastState.terminated.reason}' > /opt/course/15/reason.txt
cat /opt/course/15/reason.txt
```

`OOMKilled` (exit code 137) nghĩa là container vượt limit memory. Nâng cả request và limit theo đề.

```bash
kubectl -n etl set resources deployment importer --requests=memory=96Mi --limits=memory=128Mi
kubectl -n etl rollout status deployment importer
```
@@check
```bash
cat /opt/course/15/reason.txt          # OOMKilled
kubectl -n etl get pods -l app=importer   # Running, RESTARTS 0
kubectl -n etl logs deploy/importer       # có dòng loaded
kubectl -n etl get deploy importer -o jsonpath='{.spec.template.spec.containers[0].resources}'
```
@@traps
- Đọc `state` thay vì `lastState` thường chỉ thấy `CrashLoopBackOff`, đó là trạng thái chờ chứ không phải lý do container chết.
- Sửa Deployment trước khi lấy lý do thì Pod cũ bị thay, mất `lastState` để ghi vào tệp.
- Chỉ nâng request mà giữ limit 32Mi bị API server từ chối, và giới hạn gây OOM là limit chứ không phải request.
