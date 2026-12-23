@@@ cka-wl-admission-sched-01
comp: wl-admission-sched
level: 1
minutes: 5
title: Đặt độ ưu tiên cho Deployment thanh toán theo các lớp đã có
context: namespace `orders-12`
docs: Pod Priority and Preemption | https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/
refs: ckabook-14
@@task
Cluster đã có một số PriorityClass do đội nền tảng định nghĩa.

1. Tạo PriorityClass `checkout-critical` có giá trị nhỏ hơn đúng 1 so với giá trị lớn nhất trong các PriorityClass do người dùng định nghĩa (không tính các lớp bắt đầu bằng `system-`). Lớp này không được là mặc định toàn cluster.
2. Cho Deployment `checkout` trong namespace `orders-12` dùng PriorityClass đó và bảo đảm rollout hoàn tất.
@@setup
```bash
kubectl create namespace orders-12
kubectl create priorityclass batch-low --value=1000
kubectl create priorityclass platform-high --value=500000
kubectl -n orders-12 create deployment checkout --image=nginx:1.27 --replicas=2
```
@@solution
Liệt kê PriorityClass để tìm giá trị lớn nhất không thuộc `system-`. Với các lớp trên, đó là `platform-high` = 500000.

```bash
kubectl get priorityclass --sort-by=.value
```

Tạo lớp mới bằng lệnh, rồi patch Pod template. Thay đổi template sẽ tự kích hoạt rollout.

```bash
kubectl create priorityclass checkout-critical --value=499999
kubectl -n orders-12 patch deployment checkout \
  -p '{"spec":{"template":{"spec":{"priorityClassName":"checkout-critical"}}}}'
kubectl -n orders-12 rollout status deployment checkout
```
@@check
```bash
kubectl get priorityclass checkout-critical      # VALUE 499999, GLOBAL-DEFAULT false
kubectl -n orders-12 get pods -o custom-columns=NAME:.metadata.name,CLASS:.spec.priorityClassName,PRIO:.spec.priority
# cả 2 Pod: checkout-critical, 499999
```
@@traps
- Lấy nhầm `system-cluster-critical` làm giá trị lớn nhất cho ra số trên 1 tỷ, API server từ chối PriorityClass do người dùng tạo với giá trị đó.
- Đặt `priorityClassName` ở `spec` của Deployment thay vì `spec.template.spec` thì Pod không nhận độ ưu tiên nào.
@@@ cka-wl-admission-sched-02
comp: wl-admission-sched
level: 2
minutes: 6
title: Dành riêng một worker cho Pod huấn luyện mô hình
context: namespace `ml-04`, node `worker-1`
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
refs: ckabook-14
@@task
Node `worker-1` được dành cho công việc huấn luyện mô hình.

1. Đặt taint `dedicated=training:NoSchedule` lên `worker-1`, để Pod thông thường không được lập lịch lên đó nữa. Pod đang chạy trên node không bị đuổi.
2. Trong namespace `ml-04`, tạo Pod `trainer` dùng image `busybox:1.36`, chạy `sleep 1d`, chịu được đúng taint trên.
3. Pod `trainer` phải luôn được scheduler đặt lên `worker-1`, không gán thẳng bằng `nodeName`.
@@setup
Cần một cluster có ít nhất một node worker. Nếu worker của bạn không tên `worker-1`, thay tên đó trong toàn bộ bài.

```bash
kubectl create namespace ml-04
```
@@solution
Taint đặt bằng một lệnh.

```bash
kubectl taint node worker-1 dedicated=training:NoSchedule
kubectl -n ml-04 run trainer --image=busybox:1.36 --dry-run=client -o yaml \
  --command -- sleep 1d > trainer.yaml
```

Toleration chỉ cho phép Pod vào node có taint chứ không kéo Pod tới đó, nên cần thêm `nodeSelector` theo label `kubernetes.io/hostname`. Sửa `trainer.yaml` thành:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: trainer
  namespace: ml-04
spec:
  nodeSelector:
    kubernetes.io/hostname: worker-1
  tolerations:
  - key: dedicated
    operator: Equal
    value: training
    effect: NoSchedule
  containers:
  - name: trainer
    image: busybox:1.36
    command: ["sleep", "1d"]
```

```bash
kubectl apply -f trainer.yaml
```
@@check
```bash
kubectl describe node worker-1 | grep -A2 Taints     # dedicated=training:NoSchedule
kubectl -n ml-04 get pod trainer -o wide             # Running trên worker-1
kubectl -n ml-04 get pod trainer -o yaml             # có toleration và nodeSelector, scheduler gán node
# Làm xong, gỡ taint để không ảnh hưởng bài khác:
kubectl taint node worker-1 dedicated=training:NoSchedule-
```
@@traps
- Chỉ thêm toleration thì trên cluster nhiều worker Pod có thể chạy ở node khác, dù lúc kiểm có thể tình cờ rơi đúng `worker-1`.
- Dùng effect `NoExecute` thay `NoSchedule` sẽ đuổi các Pod đang chạy trên node mà không có toleration.
@@@ cka-wl-admission-sched-03
comp: wl-admission-sched
level: 2
minutes: 7
title: Ràng buộc Deployment tìm kiếm vào node theo loại đĩa và rack
context: namespace `search-07`, node `worker-1`
docs: Assigning Pods to Nodes | https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
refs: ckabook-14
@@task
Node `worker-1` đã có label `disktype=ssd`. Sửa Deployment `search-api` trong namespace `search-07` bằng node affinity:

1. Pod chỉ được lập lịch lên node có label `disktype` với giá trị `ssd` hoặc `nvme`.
2. Trong các node đó, ưu tiên (không bắt buộc) node có label `rack=r1`, trọng số 80.

Không dùng `nodeSelector` và `nodeName`. Cả 3 replica phải Running.
@@setup
Cần một cluster có ít nhất một node worker. Nếu worker của bạn không tên `worker-1`, thay tên đó trong toàn bộ bài.

```bash
kubectl label node worker-1 disktype=ssd --overwrite
kubectl create namespace search-07
kubectl -n search-07 create deployment search-api --image=nginx:1.27-alpine --replicas=3
```
@@solution
Điều kiện "hoặc" trên giá trị cần toán tử `In`, mà `nodeSelector` không làm được. Chép khung node affinity từ tài liệu rồi thêm vào Pod template.

```bash
kubectl -n search-07 edit deployment search-api
```

Thêm vào `spec.template.spec`:

```yaml
affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
      - matchExpressions:
        - key: disktype
          operator: In
          values: ["ssd", "nvme"]
    preferredDuringSchedulingIgnoredDuringExecution:
    - weight: 80
      preference:
        matchExpressions:
        - key: rack
          operator: In
          values: ["r1"]
```

```bash
kubectl -n search-07 rollout status deployment search-api
```
@@check
```bash
kubectl get nodes -L disktype,rack                  # xem node nào đủ điều kiện
kubectl -n search-07 get pods -o wide               # 3 Pod Running, đều trên node có disktype ssd hoặc nvme
kubectl -n search-07 get deployment search-api -o jsonpath='{.spec.template.spec.affinity}'
# có cả required (In ssd, nvme) và preferred (weight 80, rack r1)
```
@@traps
- `required...` là một object chứa `nodeSelectorTerms`, còn `preferred...` là một danh sách có `weight` và `preference`; chép lẫn hai cấu trúc thì manifest bị từ chối.
- Viết `ssd` và `nvme` thành hai phần tử riêng của `nodeSelectorTerms` vẫn là phép "hoặc", nhưng viết thành hai `matchExpressions` trong cùng một term thì thành "và" và Pod Pending.
@@@ cka-wl-admission-sched-04
comp: wl-admission-sched
level: 1
minutes: 5
title: Đặt giá trị tài nguyên mặc định và trần cho container trong sandbox
context: namespace `sandbox-09`
docs: Limit Ranges | https://kubernetes.io/docs/concepts/policy/limit-range/
refs: ckabook-13
@@task
Lập trình viên thường tạo Pod trong namespace `sandbox-09` mà không khai báo tài nguyên.

1. Tạo LimitRange `container-defaults` áp cho từng container: request mặc định `cpu: 100m`, `memory: 128Mi`; limit mặc định `cpu: 500m`, `memory: 256Mi`; tối đa `cpu: 1`, `memory: 512Mi`.
2. Sau đó tạo Pod `probe-defaults` dùng image `nginx:1.27`, không khai báo `resources`.
3. Ghi giá trị `resources` mà Pod này thực nhận được vào tệp `/opt/course/9/resources.json`.
@@setup
```bash
kubectl create namespace sandbox-09
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
```
@@solution
LimitRange không có lệnh tạo, nên chép mẫu từ tài liệu. `defaultRequest` là request mặc định, còn `default` là limit mặc định.

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: container-defaults
  namespace: sandbox-09
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 100m
      memory: 128Mi
    default:
      cpu: 500m
      memory: 256Mi
    max:
      cpu: "1"
      memory: 512Mi
```

Apply trước rồi mới tạo Pod, vì LimitRange chỉ tác động lúc Pod được tạo.

```bash
kubectl apply -f limitrange.yaml
kubectl -n sandbox-09 run probe-defaults --image=nginx:1.27
kubectl -n sandbox-09 get pod probe-defaults \
  -o jsonpath='{.spec.containers[0].resources}' > /opt/course/9/resources.json
```
@@check
```bash
cat /opt/course/9/resources.json                      # limits 500m/256Mi, requests 100m/128Mi
kubectl -n sandbox-09 describe limitrange container-defaults
kubectl -n sandbox-09 run too-big --image=nginx:1.27 --dry-run=server \
  --overrides='{"spec":{"containers":[{"name":"too-big","image":"nginx:1.27","resources":{"limits":{"memory":"1Gi"}}}]}}'
# bị từ chối: maximum memory usage per Container is 512Mi
```
@@traps
- Đảo `default` và `defaultRequest` thì request mặc định lớn hơn limit mặc định, API server từ chối ngay khi tạo LimitRange.
- Tạo Pod trước LimitRange thì Pod không được điền giá trị mặc định; phải xoá và tạo lại.
@@@ cka-wl-admission-sched-05
comp: wl-admission-sched
level: 3
minutes: 8
title: Deployment dựng báo cáo không tạo được Pod nào
context: namespace `report-15`
docs: Resource Quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/
refs: ckabook-13, ckadbook-18
@@task
Deployment `renderer` trong namespace `report-15` có `READY 0/3` và không có Pod nào.

1. Tìm nguyên nhân và sửa để đủ 3 replica chạy. Không sửa hay xoá ResourceQuota, không giảm số replica.
2. Mỗi container dùng request `cpu: 150m`, `memory: 128Mi` và limit `cpu: 300m`, `memory: 256Mi`.
3. Sau khi rollout xong, ghi tổng `requests.cpu` mà quota đang tính là đã dùng vào tệp `/opt/course/15/used-cpu.txt`.
@@setup
```bash
kubectl create namespace report-15
kubectl -n report-15 create quota compute \
  --hard=requests.cpu=500m,requests.memory=512Mi,limits.cpu=1,limits.memory=1Gi
kubectl -n report-15 create deployment renderer --image=nginx:1.27-alpine --replicas=3
sudo mkdir -p /opt/course/15 && sudo chown "$USER" /opt/course/15
```
@@solution
Không có Pod nghĩa là lỗi xảy ra lúc tạo Pod, trước khi tới scheduler, nên `describe pod` không giúp được. Thông báo nằm ở sự kiện của ReplicaSet.

```bash
kubectl -n report-15 get deployment,replicaset,pods
kubectl -n report-15 describe replicaset
kubectl -n report-15 describe quota compute
```

Sự kiện `FailedCreate` báo `failed quota: compute: must specify ...`: khi quota giới hạn requests và limits, mọi Pod mới phải khai báo đủ các giá trị này. Đặt bằng một lệnh.

```bash
kubectl -n report-15 set resources deployment renderer \
  --requests=cpu=150m,memory=128Mi --limits=cpu=300m,memory=256Mi
kubectl -n report-15 rollout status deployment renderer
kubectl -n report-15 get quota compute \
  -o jsonpath='{.status.used.requests\.cpu}' > /opt/course/15/used-cpu.txt
```
@@check
```bash
kubectl -n report-15 get deployment renderer   # READY 3/3
kubectl -n report-15 describe quota compute    # requests.cpu 450m/500m, limits.cpu 900m/1
cat /opt/course/15/used-cpu.txt                # 450m
```
@@traps
- Sửa từng Pod là vô ích vì không có Pod nào; phải sửa Pod template của Deployment.
- Chỉ khai báo limits thì request được lấy bằng limit: 3 x 300m = 900m vượt `requests.cpu=500m` và chỉ tạo được 1 Pod.
@@@ cka-wl-admission-sched-06
comp: wl-admission-sched
level: 2
minutes: 7
title: Không để hai bản sao cache nằm chung một node
context: namespace `edge-21`, cluster có đúng 2 node worker
docs: Assigning Pods to Nodes | https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
refs: ckabook-14
@@task
Trong namespace `edge-21`, tạo Deployment `edge-cache`:

1. 3 replica, image `redis:7`, Pod có label `app=edge-cache`.
2. Bắt buộc: không node nào được chạy quá một Pod của Deployment này. Không dùng DaemonSet.

Cluster chỉ có 2 worker và node control plane giữ nguyên taint, nên sẽ có Pod không lập lịch được; đó là kết quả chấp nhận. Ghi tên Pod đang `Pending` vào tệp `/opt/course/21/pending.txt`.
@@setup
Cần một cluster kubeadm hoặc kind có 1 node control plane (còn taint mặc định) và đúng 2 node worker, cả hai không mang taint.

```bash
kubectl create namespace edge-21
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
```
@@solution
Sinh khung Deployment bằng lệnh rồi thêm Pod anti-affinity loại bắt buộc.

```bash
kubectl -n edge-21 create deployment edge-cache --image=redis:7 --replicas=3 \
  --dry-run=client -o yaml > edge.yaml
```

Thêm đoạn sau vào `spec.template.spec`. `topologyKey: kubernetes.io/hostname` nghĩa là mỗi node là một vùng loại trừ.

```yaml
affinity:
  podAntiAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
    - labelSelector:
        matchLabels:
          app: edge-cache
      topologyKey: kubernetes.io/hostname
```

```bash
kubectl apply -f edge.yaml
kubectl -n edge-21 get pods -o wide
kubectl -n edge-21 get pods --field-selector=status.phase=Pending \
  -o jsonpath='{.items[0].metadata.name}' > /opt/course/21/pending.txt
```
@@check
```bash
kubectl -n edge-21 get pods -o wide     # 2 Pod Running trên 2 worker khác nhau, 1 Pod Pending
kubectl -n edge-21 describe pod "$(cat /opt/course/21/pending.txt)"
# FailedScheduling: node không thoả pod anti-affinity, control plane có taint
```
@@traps
- Dùng `preferredDuringSchedulingIgnoredDuringExecution` thì cả 3 Pod đều Running và hai Pod nằm chung node, không đạt yêu cầu bắt buộc.
- `labelSelector` không khớp label của chính Pod template thì anti-affinity không loại trừ gì mà cũng không báo lỗi.
