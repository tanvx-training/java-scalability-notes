@@@ cka-wl-autoscale-01
comp: wl-autoscale
level: 1
minutes: 3
title: Tự động co giãn một Deployment theo mức sử dụng CPU
context: namespace `search-01`
docs: Horizontal Pod Autoscaling | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
refs: ckabook-12
@@task
Deployment `indexer` trong namespace `search-01` đã khai báo CPU request. Cluster đã có metrics-server.

Tạo HorizontalPodAutoscaler tên `indexer` cho Deployment này với tối thiểu 2 và tối đa 6 replica, mục tiêu mức sử dụng CPU trung bình là 70%.
@@setup
Cluster tập cần có metrics-server.

```bash
kubectl create namespace search-01
kubectl -n search-01 create deployment indexer --image=nginx:1.27
kubectl -n search-01 set resources deployment/indexer --requests=cpu=100m
```
@@solution
`kubectl autoscale` tạo HPA cùng tên với Deployment chỉ bằng một lệnh. Các bản kubectl mới có thêm cờ `--cpu=70%` và đánh dấu `--cpu-percent` là deprecated; xem `kubectl autoscale -h` để biết bản đang dùng.

```bash
kubectl -n search-01 autoscale deployment indexer --min=2 --max=6 --cpu-percent=70
kubectl -n search-01 get hpa indexer
```
@@check
```bash
kubectl -n search-01 get hpa indexer -o jsonpath='{.spec.minReplicas} {.spec.maxReplicas}{"\n"}'   # 2 6
kubectl -n search-01 get hpa indexer -o jsonpath='{.spec.metrics[0].resource.target.averageUtilization}{"\n"}'   # 70
kubectl -n search-01 get deployment indexer   # sau ít phút READY 2/2
```
@@traps
- Bỏ `--min` thì HPA dùng tối thiểu 1 replica, không đạt yêu cầu dù mọi thứ khác đúng.
- `kubectl scale --replicas=2` chỉ đổi số replica một lần, không tạo ra đối tượng HPA nào để chấm.

@@@ cka-wl-autoscale-02
comp: wl-autoscale
level: 1
minutes: 4
title: Nới giới hạn replica của autoscaler đang quản một Deployment
context: namespace `edge-04`
docs: Horizontal Pod Autoscaling | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
refs: ckabook-12
@@task
Namespace `edge-04` có nhiều HorizontalPodAutoscaler.

1. Tìm HPA đang điều khiển Deployment `api-gateway` và ghi tên của nó vào tệp `/opt/course/2/hpa.txt`.
2. Sửa HPA đó thành tối thiểu 3 và tối đa 10 replica. Không thay đổi HPA khác.
@@setup
```bash
kubectl create namespace edge-04
kubectl -n edge-04 create deployment api-gateway --image=nginx:1.27
kubectl -n edge-04 create deployment static-files --image=nginx:1.27
kubectl -n edge-04 set resources deployment/api-gateway --requests=cpu=50m
kubectl -n edge-04 set resources deployment/static-files --requests=cpu=50m
kubectl -n edge-04 autoscale deployment api-gateway --name=front-scaler --min=1 --max=3 --cpu-percent=80
kubectl -n edge-04 autoscale deployment static-files --name=api-gateway-scaler --min=1 --max=3 --cpu-percent=80
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Tên HPA không nhất thiết trùng tên workload. Cột `REFERENCE` của `kubectl get hpa` cho biết HPA nào trỏ tới Deployment nào.

```bash
kubectl -n edge-04 get hpa
```

HPA trỏ tới `Deployment/api-gateway` là `front-scaler`. Ghi tên rồi patch hai trường.

```bash
echo front-scaler > /opt/course/2/hpa.txt
kubectl -n edge-04 patch hpa front-scaler -p '{"spec":{"minReplicas":3,"maxReplicas":10}}'
```
@@check
```bash
cat /opt/course/2/hpa.txt        # front-scaler
kubectl -n edge-04 get hpa       # front-scaler: MINPODS 3, MAXPODS 10; api-gateway-scaler giữ 1 và 3
kubectl -n edge-04 get deployment api-gateway   # sau ít phút READY 3/3
```
@@traps
- Chọn HPA theo tên `api-gateway-scaler` là sai: nó điều khiển `static-files`, phải dựa vào cột `REFERENCE`.
- Scale tay Deployment lên 3 không thay đổi HPA; autoscaler vẫn giữ giới hạn cũ và có thể thu số Pod về lại.

@@@ cka-wl-autoscale-03
comp: wl-autoscale
level: 2
minutes: 7
title: Viết HPA có kiểm soát tốc độ thu nhỏ
context: namespace `stream`
docs: Horizontal Pod Autoscaling | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
refs: ckabook-12
@@task
Deployment `transcoder` trong namespace `stream` đã khai báo CPU request. Tạo HorizontalPodAutoscaler `transcoder-hpa` (API `autoscaling/v2`) cho nó:

1. Từ 2 đến 8 replica, mục tiêu mức sử dụng CPU trung bình 60%.
2. Khi thu nhỏ, dùng cửa sổ ổn định 120 giây.
3. Khi thu nhỏ, giảm tối đa 1 Pod trong mỗi 60 giây.
@@setup
```bash
kubectl create namespace stream
kubectl -n stream create deployment transcoder --image=nginx:1.27 --replicas=2
kubectl -n stream set resources deployment/transcoder --requests=cpu=100m
```
@@solution
`kubectl autoscale` không có cờ cho `behavior`, nên sinh khung rồi bổ sung, hoặc chép mẫu từ trang tài liệu HPA. Manifest đầy đủ:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: transcoder-hpa
  namespace: stream
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: transcoder
  minReplicas: 2
  maxReplicas: 8
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 120
      policies:
      - type: Pods
        value: 1
        periodSeconds: 60
```

Lưu vào `hpa.yaml` rồi áp dụng.

```bash
kubectl apply -f hpa.yaml
```
@@check
```bash
kubectl -n stream get hpa transcoder-hpa   # REFERENCE Deployment/transcoder, MINPODS 2, MAXPODS 8
kubectl -n stream get hpa transcoder-hpa -o jsonpath='{.spec.behavior.scaleDown}{"\n"}'   # window 120, Pods 1 mỗi 60 giây
```
@@traps
- `type: Percent` với `value: 1` nghĩa là giảm tối đa 1% mỗi chu kỳ, không phải 1 Pod.
- `behavior` nằm trực tiếp dưới `spec`, ngang hàng `metrics`; đặt lồng trong `metrics` thì manifest không hợp lệ.
- Đặt `stabilizationWindowSeconds` dưới `scaleUp` làm chậm việc tăng Pod trong khi việc thu nhỏ vẫn theo mặc định 300 giây.

@@@ cka-wl-autoscale-04
comp: wl-autoscale
level: 2
minutes: 7
title: Co giãn theo đồng thời CPU và bộ nhớ
context: namespace `analytics`
docs: HorizontalPodAutoscaler Walkthrough | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/
refs: ckabook-12
@@task
Trong namespace `analytics` có Deployment `aggregator`, container chưa khai báo resource request.

1. Đặt request `cpu=100m` và `memory=128Mi` cho container.
2. Tạo HorizontalPodAutoscaler `aggregator` với 1 đến 5 replica, dựa trên hai metric: mức sử dụng CPU trung bình 75% và lượng bộ nhớ trung bình mỗi Pod là `200Mi`.
@@setup
```bash
kubectl create namespace analytics
kubectl -n analytics create deployment aggregator --image=nginx:1.27
```
@@solution
Mục tiêu theo phần trăm chỉ tính được khi container có request, nên đặt request trước.

```bash
kubectl -n analytics set resources deployment/aggregator --requests=cpu=100m,memory=128Mi
```

Hai metric khác kiểu mục tiêu: CPU dùng `Utilization` (phần trăm so với request), bộ nhớ dùng `AverageValue` (giá trị tuyệt đối). Lưu manifest sau vào `hpa.yaml`.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: aggregator
  namespace: analytics
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: aggregator
  minReplicas: 1
  maxReplicas: 5
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 75
  - type: Resource
    resource:
      name: memory
      target:
        type: AverageValue
        averageValue: 200Mi
```

```bash
kubectl apply -f hpa.yaml
kubectl -n analytics describe hpa aggregator
```
@@check
```bash
kubectl -n analytics get deployment aggregator -o jsonpath='{.spec.template.spec.containers[0].resources.requests}{"\n"}'   # cpu 100m, memory 128Mi
kubectl -n analytics get hpa aggregator -o jsonpath='{.spec.metrics}{"\n"}'   # cpu Utilization 75, memory AverageValue 200Mi
```
@@traps
- Dùng `averageUtilization: 200` cho bộ nhớ là 200% của request, khác hẳn mức `200Mi` mỗi Pod.
- Viết hai khối `metrics:` riêng làm khoá trùng nhau; cần một danh sách `metrics` có hai phần tử.

@@@ cka-wl-autoscale-05
comp: wl-autoscale
level: 3
minutes: 10
title: Autoscaler của dịch vụ báo cáo không đọc được số liệu
context: namespace `bi-report`
docs: Horizontal Pod Autoscaling | https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
refs: ckabook-12, ckabook-21
@@task
HorizontalPodAutoscaler `report-api` trong namespace `bi-report` phải co giãn Deployment `report-api` nhưng không hoạt động. Cluster đã có metrics-server và nó chạy bình thường.

Sửa để HPA hiển thị được mức sử dụng CPU hiện tại. Giữ nguyên tên HPA, mục tiêu CPU và giới hạn replica. Nếu cần khai báo CPU cho container thì dùng request `100m`.
@@setup
Cluster tập cần có metrics-server.

```bash
kubectl create namespace bi-report
kubectl -n bi-report create deployment report-api --image=nginx:1.27 --replicas=2
cat <<'YAML' | kubectl apply -f -
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: report-api
  namespace: bi-report
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: report-api-v1
  minReplicas: 2
  maxReplicas: 6
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 65
YAML
```
@@solution
Bắt đầu từ `describe`: phần `Conditions` và `Events` nói HPA đang vướng ở bước nào.

```bash
kubectl -n bi-report describe hpa report-api
kubectl -n bi-report get deployment
```

Lỗi đầu là `FailedGetScale`: `scaleTargetRef` trỏ tới `report-api-v1`, không tồn tại. Sửa `name` thành `report-api`.

```bash
kubectl -n bi-report patch hpa report-api --type=merge \
  -p '{"spec":{"scaleTargetRef":{"apiVersion":"apps/v1","kind":"Deployment","name":"report-api"}}}'
kubectl -n bi-report describe hpa report-api
```

Sau khi trỏ đúng, HPA vẫn báo `<unknown>` với thông báo `missing request for cpu`, vì phần trăm sử dụng được tính trên request. Bổ sung request cho Deployment.

```bash
kubectl -n bi-report set resources deployment/report-api --requests=cpu=100m
kubectl -n bi-report rollout status deployment/report-api
kubectl -n bi-report get hpa report-api --watch
```

Số liệu cần khoảng một đến vài phút mới xuất hiện; nhấn Ctrl+C khi cột `TARGETS` đã có phần trăm.
@@check
```bash
kubectl -n bi-report get hpa report-api   # TARGETS dạng cpu: 0%/65%, MINPODS 2, MAXPODS 6
kubectl -n bi-report get hpa report-api -o jsonpath='{.spec.scaleTargetRef.name}{"\n"}'   # report-api
kubectl -n bi-report describe hpa report-api   # điều kiện ScalingActive là True
```
@@traps
- Dừng lại sau khi sửa `scaleTargetRef` thì HPA vẫn `<unknown>` vì container chưa có CPU request.
- Chỉ đặt limit CPU cũng làm request được gán bằng limit, nhưng không đúng giá trị `100m` đề yêu cầu.
- Xoá rồi tạo lại HPA bằng `kubectl autoscale` dễ làm lệch mục tiêu 65% hoặc giới hạn 2 đến 6.
