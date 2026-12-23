@@@ cka-ts-monitor-01
comp: ts-monitor
level: 1
minutes: 3
title: Tìm Pod tốn CPU nhất trong nhóm worker
context: namespace `obs-batch`, metrics-server đã cài
docs: kubectl top pod | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/kubectl_top_pod/
docs: Resource metrics pipeline | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
refs: ckabook-12
@@task
Namespace `obs-batch` chạy nhiều Pod. Trong số các Pod mang nhãn `tier=worker`, tìm Pod đang dùng nhiều CPU nhất.

Ghi duy nhất tên Pod đó vào tệp `/opt/course/1/top-cpu.txt`.
@@setup
Cluster cần có metrics-server đang hoạt động. Sau khi dựng, chờ khoảng một phút để có số liệu.

```bash
kubectl create namespace obs-batch
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
for spec in resize:worker:30m encode:worker:250m index:worker:80m proxy:edge:450m; do
  IFS=: read -r name tier cpu <<< "$spec"
  kubectl apply -n obs-batch -f - <<EOF
apiVersion: v1
kind: Pod
metadata:
  name: $name
  labels:
    tier: $tier
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "while true; do :; done"]
    resources:
      requests:
        cpu: 10m
      limits:
        cpu: $cpu
EOF
done
```
@@solution
`kubectl top pod` lọc được theo nhãn và sắp xếp giảm dần theo CPU, nên dòng đầu tiên là đáp án.

```bash
kubectl top pod -n obs-batch -l tier=worker --sort-by=cpu
```

Ghi riêng cột tên của dòng đầu vào tệp.

```bash
kubectl top pod -n obs-batch -l tier=worker --sort-by=cpu --no-headers \
  | head -n 1 | awk '{print $1}' > /opt/course/1/top-cpu.txt
```
@@check
```bash
cat /opt/course/1/top-cpu.txt                                     # encode
kubectl top pod -n obs-batch -l tier=worker --sort-by=cpu         # encode đứng đầu
```
@@traps
- Quên `-l tier=worker` thì Pod đứng đầu là `proxy`, một Pod không thuộc nhóm được hỏi.
- Chuyển hướng cả bảng output vào tệp: đề chỉ đòi tên Pod, thừa header và các cột số liệu sẽ bị chấm sai.

@@@ cka-ts-monitor-02
comp: ts-monitor
level: 1
minutes: 3
title: Ghi lại node đang dùng nhiều bộ nhớ nhất
context: toàn cluster, metrics-server đã cài
docs: Tools for monitoring resources | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-usage-monitoring/
docs: Resource metrics pipeline | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
@@task
Tìm node đang dùng nhiều bộ nhớ nhất trong cluster, tính theo lượng byte đang dùng chứ không theo phần trăm.

Ghi vào tệp `/opt/course/2/top-node.txt` đúng một dòng gồm tên node và phần trăm bộ nhớ đang dùng của node đó, cách nhau một dấu cách, ví dụ `node-a 41%`.
@@setup
Cluster cần có metrics-server đang hoạt động; cluster từ hai node trở lên thì bài có ý nghĩa hơn.

```bash
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
`kubectl top node` sắp xếp được theo bộ nhớ. Các cột lần lượt là tên, CPU, phần trăm CPU, bộ nhớ, phần trăm bộ nhớ, nên cần cột 1 và cột 5.

```bash
kubectl top node --sort-by=memory
kubectl top node --sort-by=memory --no-headers \
  | head -n 1 | awk '{print $1, $5}' > /opt/course/2/top-node.txt
```
@@check
```bash
cat /opt/course/2/top-node.txt                # một dòng: <tên node> <số>%
kubectl top node --sort-by=memory             # node đứng đầu trùng với tệp (phần trăm có thể lệch nhẹ theo thời điểm)
```
@@traps
- Lấy cột 3 thay vì cột 5 là ghi nhầm phần trăm CPU.
- Sắp theo phần trăm bằng mắt có thể chọn sai node khi các node có dung lượng RAM khác nhau; đề hỏi lượng byte đang dùng.

@@@ cka-ts-monitor-03
comp: ts-monitor
level: 2
minutes: 5
title: Tìm container ngốn CPU nhất giữa các Pod nhiều container
context: namespace `media-mix`, metrics-server đã cài
docs: kubectl top pod | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/kubectl_top_pod/
@@task
Các Pod trong namespace `media-mix` có nhiều container. Tìm **container** (không phải Pod) đang dùng nhiều CPU nhất trong namespace này.

Ghi vào tệp `/opt/course/3/container.txt` một dòng dạng `<tên pod>,<tên container>`.
@@setup
Cluster cần có metrics-server đang hoạt động. Sau khi dựng, chờ khoảng một phút để có số liệu.

```bash
kubectl create namespace media-mix
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
kubectl apply -n media-mix -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: transcoder
spec:
  containers:
  - name: video
    image: busybox:1.36
    command: ["sh", "-c", "while true; do :; done"]
    resources:
      limits:
        cpu: 150m
  - name: audio
    image: busybox:1.36
    command: ["sh", "-c", "while true; do :; done"]
    resources:
      limits:
        cpu: 150m
---
apiVersion: v1
kind: Pod
metadata:
  name: thumbnailer
spec:
  containers:
  - name: render
    image: busybox:1.36
    command: ["sh", "-c", "while true; do :; done"]
    resources:
      limits:
        cpu: 230m
  - name: shipper
    image: busybox:1.36
    command: ["sleep", "infinity"]
    resources:
      limits:
        cpu: 50m
EOF
```
@@solution
Cờ `--containers` in từng container. Lưu ý `--sort-by` sắp Pod theo tổng trước, rồi mới sắp container bên trong mỗi Pod, nên dòng đầu chưa chắc là container lớn nhất.

```bash
kubectl top pod -n media-mix --containers
```

Sắp lại toàn bộ các dòng theo cột CPU (cột 3) rồi lấy tên Pod và tên container.

```bash
kubectl top pod -n media-mix --containers --no-headers \
  | sort -k3 -nr | head -n 1 | awk '{print $1 "," $2}' > /opt/course/3/container.txt
```
@@check
```bash
cat /opt/course/3/container.txt                  # thumbnailer,render
kubectl top pod -n media-mix --containers        # render có CPU cao nhất, dù tổng của transcoder lớn hơn
```
@@traps
- Lấy container đầu tiên của `--containers --sort-by=cpu` sẽ ra container của `transcoder`, Pod có tổng lớn nhất, không phải container lớn nhất.
- Dùng `sort` không có `-n` thì so sánh theo chuỗi, ví dụ `9m` đứng trên `230m`.

@@@ cka-ts-monitor-04
comp: ts-monitor
level: 2
minutes: 6
title: Dừng workload tốn bộ nhớ nhất của hệ thống báo cáo
context: namespace `rep-eu` và `rep-us`, metrics-server đã cài
docs: kubectl top pod | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/kubectl_top_pod/
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
@@task
Hệ thống báo cáo chạy ở nhiều namespace, các Pod đều mang nhãn `app.kubernetes.io/part-of=reporting`.

1. Tìm Pod dùng nhiều bộ nhớ nhất trong số đó, trên toàn cluster. Ghi `<namespace>/<tên pod>` vào tệp `/opt/course/4/heavy.txt`.
2. Scale Deployment sở hữu Pod đó về 0 replica. Không thay đổi các Deployment khác.
@@setup
Cluster cần có metrics-server đang hoạt động. Sau khi dựng, chờ khoảng một phút để có số liệu.

```bash
kubectl create namespace rep-eu
kubectl create namespace rep-us
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
for spec in rep-eu:invoice-report:20 rep-eu:churn-report:60 rep-us:sales-report:160; do
  IFS=: read -r ns name mb <<< "$spec"
  kubectl apply -n "$ns" -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: $name
spec:
  replicas: 1
  selector:
    matchLabels:
      app: $name
  template:
    metadata:
      labels:
        app: $name
        app.kubernetes.io/part-of: reporting
    spec:
      containers:
      - name: report
        image: busybox:1.36
        command: ["sh", "-c", "dd if=/dev/zero of=/cache/blob bs=1M count=$mb; sleep infinity"]
        volumeMounts:
        - name: cache
          mountPath: /cache
      volumes:
      - name: cache
        emptyDir:
          medium: Memory
EOF
done
```
@@solution
`-A` xét mọi namespace, `-l` giữ đúng nhóm Pod; output khi đó có cột đầu là namespace.

```bash
kubectl top pod -A -l app.kubernetes.io/part-of=reporting --sort-by=memory
kubectl top pod -A -l app.kubernetes.io/part-of=reporting --sort-by=memory --no-headers \
  | head -n 1 | awk '{print $1 "/" $2}' > /opt/course/4/heavy.txt
```

Tên Pod của Deployment có dạng `<deployment>-<hash>-<hậu tố>`. Xác nhận Deployment trong namespace tìm được rồi scale.

```bash
cat /opt/course/4/heavy.txt
kubectl -n rep-us get deployment
kubectl -n rep-us scale deployment sales-report --replicas=0
```
@@check
```bash
cat /opt/course/4/heavy.txt                 # rep-us/sales-report-<hash>-<hậu tố>
kubectl -n rep-us get deploy sales-report   # READY 0/0
kubectl -n rep-eu get deploy                # invoice-report và churn-report vẫn 1/1
```
@@traps
- Xoá Pod thay vì scale Deployment: ReplicaSet tạo ngay một Pod mới và bộ nhớ lại bị chiếm.
- Scale trước khi ghi tệp thì Pod biến mất khỏi `kubectl top`, không còn tên để ghi.

@@@ cka-ts-monitor-05
comp: ts-monitor
level: 2
minutes: 7
title: Chỉnh tài nguyên cho Deployment dùng vượt mức đã request
context: namespace `cart-perf`, metrics-server đã cài
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
docs: kubectl top pod | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_top/kubectl_top_pod/
refs: ckabook-13
@@task
Trong namespace `cart-perf` có ba Deployment. Một trong số đó đang dùng bộ nhớ nhiều hơn hẳn mức memory request đã khai báo.

1. Ghi tên Deployment đó vào tệp `/opt/course/5/over.txt`.
2. Sửa Deployment đó để memory request là `256Mi` và memory limit là `384Mi`. Đảm bảo Pod mới chạy ổn định.
@@setup
Cluster cần có metrics-server đang hoạt động. Sau khi dựng, chờ khoảng một phút để có số liệu.

```bash
kubectl create namespace cart-perf
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
for spec in basket:10 pricing:180 coupon:20; do
  IFS=: read -r name mb <<< "$spec"
  kubectl apply -n cart-perf -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: $name
spec:
  replicas: 1
  selector:
    matchLabels:
      app: $name
  template:
    metadata:
      labels:
        app: $name
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "dd if=/dev/zero of=/cache/blob bs=1M count=$mb; sleep infinity"]
        resources:
          requests:
            memory: 64Mi
        volumeMounts:
        - name: cache
          mountPath: /cache
      volumes:
      - name: cache
        emptyDir:
          medium: Memory
EOF
done
```
@@solution
So hai bảng cạnh nhau: mức đang dùng từ `kubectl top` và mức request từ spec của Pod.

```bash
kubectl top pod -n cart-perf --sort-by=memory
kubectl get pod -n cart-perf \
  -o custom-columns=NAME:.metadata.name,REQUEST:.spec.containers[0].resources.requests.memory
```

Pod của `pricing` dùng khoảng 180Mi trong khi request 64Mi. Ghi tên Deployment, sửa tài nguyên bằng một lệnh và chờ rollout xong.

```bash
echo pricing > /opt/course/5/over.txt
kubectl -n cart-perf set resources deployment pricing \
  --requests=memory=256Mi --limits=memory=384Mi
kubectl -n cart-perf rollout status deployment pricing
```
@@check
```bash
cat /opt/course/5/over.txt     # pricing
kubectl -n cart-perf get deploy pricing \
  -o jsonpath='{.spec.template.spec.containers[0].resources}'   # requests memory 256Mi, limits memory 384Mi
kubectl -n cart-perf get pod -l app=pricing                    # 1/1 Running, RESTARTS 0
```
@@traps
- Đặt limit thấp hơn mức đang dùng làm container bị `OOMKilled` và Pod rơi vào `CrashLoopBackOff`.
- Sửa trực tiếp Pod không giữ được thay đổi: Deployment thay Pod theo template của nó, nên phải sửa ở Deployment.

@@@ cka-ts-monitor-06
comp: ts-monitor
level: 2
minutes: 7
title: Báo cáo tài nguyên đã cấp phát trên node chạy cơ sở dữ liệu
context: namespace `fin-ledger` và node đang chạy Pod `ledger-db`
docs: Resource Management for Pods and Containers | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
refs: ckabook-13
@@task
1. Xác định node đang chạy Pod `ledger-db` trong namespace `fin-ledger`. Từ mục `Allocated resources` của node đó, ghi tổng **requests** của CPU và memory vào tệp `/opt/course/6/allocated.txt`, gồm hai dòng theo dạng `cpu <giá trị>` và `memory <giá trị>`, giá trị đúng như Kubernetes in ra (không kèm phần trăm).
2. Trong namespace `fin-ledger`, ghi tên Pod có CPU **request** lớn nhất vào tệp `/opt/course/6/biggest.txt`.
@@setup
```bash
kubectl create namespace fin-ledger
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
for spec in ledger-db:100m:200m ledger-api:150m:200m ledger-cron:40m:500m; do
  IFS=: read -r name req lim <<< "$spec"
  kubectl apply -n fin-ledger -f - <<EOF
apiVersion: v1
kind: Pod
metadata:
  name: $name
spec:
  containers:
  - name: app
    image: registry.k8s.io/pause:3.10
    resources:
      requests:
        cpu: $req
        memory: 32Mi
      limits:
        cpu: $lim
EOF
done
```
@@solution
Lấy tên node từ spec của Pod, rồi đọc mục `Allocated resources` trong `kubectl describe node`. Đây là số đã được request, khác với mức đang dùng mà `kubectl top` hiển thị.

```bash
NODE=$(kubectl -n fin-ledger get pod ledger-db -o jsonpath='{.spec.nodeName}')
kubectl describe node "$NODE" | sed -n '/^Allocated resources:/,/^Events:/p'
kubectl describe node "$NODE" | sed -n '/^Allocated resources:/,/^Events:/p' \
  | awk '$1=="cpu" || $1=="memory" {print $1, $2}' > /opt/course/6/allocated.txt
```

Liệt kê CPU request của từng Pod rồi ghi tên Pod lớn nhất.

```bash
kubectl -n fin-ledger get pod \
  -o custom-columns=NAME:.metadata.name,REQ:.spec.containers[0].resources.requests.cpu
echo ledger-api > /opt/course/6/biggest.txt
```
@@check
```bash
cat /opt/course/6/allocated.txt   # hai dòng cpu và memory, khớp cột Requests trong kubectl describe node
cat /opt/course/6/biggest.txt     # ledger-api
```
@@traps
- Chép cột `Limits` thay vì `Requests`; `ledger-cron` có limit cao nhất nhưng request lại thấp nhất.
- Dùng `kubectl top node` cho câu này là sai nguồn: đó là mức tiêu thụ thực tế, không phải tổng request đã cấp phát.

@@@ cka-ts-monitor-07
comp: ts-monitor
level: 3
minutes: 9
title: Lệnh kubectl top không còn trả về số liệu
context: namespace `kube-system`, cluster đã cài metrics-server
docs: Resource metrics pipeline | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
@@task
Đội vận hành báo rằng `kubectl top node` và `kubectl top pod` đều lỗi, dù metrics-server vẫn đang được cài trong namespace `kube-system`.

1. Tìm nguyên nhân và khôi phục việc thu thập số liệu. Không cài lại metrics-server.
2. Sau đó ghi output của `kubectl top pod -n kube-system --sort-by=cpu` vào tệp `/opt/course/7/kube-system-top.txt`.
@@setup
Cần cluster đã cài metrics-server bằng manifest `components.yaml` chính thức (Service và Pod mang nhãn `k8s-app: metrics-server`) và `kubectl top node` đang chạy được. Khối lệnh sau tạo sự cố.

```bash
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
kubectl -n kube-system patch service metrics-server \
  -p '{"spec":{"selector":{"k8s-app":"metrics-collector"}}}'
```
@@solution
`kubectl top` đi qua API aggregation: API server chuyển tiếp nhóm `metrics.k8s.io` tới Service `metrics-server`. Kiểm từ APIService trở xuống.

```bash
kubectl top node
kubectl get apiservice v1beta1.metrics.k8s.io
kubectl describe apiservice v1beta1.metrics.k8s.io
```

APIService có `AVAILABLE` là `False`, lý do cho thấy Service không có endpoint. Trong khi đó Pod vẫn `Running`, nên so selector của Service với nhãn của Pod.

```bash
kubectl -n kube-system get deploy metrics-server
kubectl -n kube-system get endpointslices -l kubernetes.io/service-name=metrics-server
kubectl -n kube-system get service metrics-server -o jsonpath='{.spec.selector}{"\n"}'
kubectl -n kube-system get pod --show-labels | grep metrics-server
```

Selector đang là `k8s-app=metrics-collector`, còn Pod mang `k8s-app=metrics-server`. Sửa lại selector, chờ APIService sẵn sàng rồi ghi kết quả.

```bash
kubectl -n kube-system patch service metrics-server \
  -p '{"spec":{"selector":{"k8s-app":"metrics-server"}}}'
kubectl wait --for=condition=Available apiservice/v1beta1.metrics.k8s.io --timeout=120s
kubectl top pod -n kube-system --sort-by=cpu > /opt/course/7/kube-system-top.txt
```

Nếu `kubectl top` vẫn báo chưa có số liệu, chờ vài chục giây rồi chạy lại.
@@check
```bash
kubectl get apiservice v1beta1.metrics.k8s.io   # AVAILABLE True
kubectl top node                                # có số liệu CPU và memory
head -n 3 /opt/course/7/kube-system-top.txt     # header NAME CPU(cores) MEMORY(bytes) và các dòng Pod
```
@@traps
- Thấy Pod metrics-server `Running` rồi kết luận nó ổn: lỗi nằm ở đường đi từ API server tới Pod, phải xem APIService và EndpointSlice.
- Sửa nhãn trên Pod đang chạy cho khớp selector sai: Pod mới do Deployment tạo sẽ lại mang nhãn cũ và sự cố tái diễn.
