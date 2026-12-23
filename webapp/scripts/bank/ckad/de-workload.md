@@@ ckad-de-workload-01
comp: de-workload
level: 1
minutes: 3
title: Tác vụ ghi nhịp tim chạy định kỳ mười phút một lần
context: namespace `rep-07`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
refs: ckadbook-06
@@task
Trong namespace `rep-07`, tạo workload phù hợp tên `db-heartbeat` chạy lệnh `sh -c 'date; echo heartbeat'` bằng image `busybox:1.36`, mười phút một lần (phút 0, 10, 20…). Mỗi lần chạy xong thì Pod kết thúc.
@@setup
```bash
kubectl create namespace rep-07
```
@@solution
Việc chạy theo lịch rồi kết thúc là CronJob, tạo được hoàn toàn bằng một lệnh.

```bash
kubectl -n rep-07 create cronjob db-heartbeat --image=busybox:1.36 \
  --schedule="*/10 * * * *" -- sh -c 'date; echo heartbeat'
```
@@check
```bash
kubectl -n rep-07 get cronjob db-heartbeat          # SCHEDULE */10 * * * *, SUSPEND False
kubectl -n rep-07 create job hb-test --from=cronjob/db-heartbeat
kubectl -n rep-07 wait --for=condition=complete job/hb-test --timeout=60s
kubectl -n rep-07 logs job/hb-test                  # dòng cuối là heartbeat
kubectl -n rep-07 delete job hb-test
```
@@traps
- Không đặt lịch trong dấu nháy thì shell bung dấu `*` thành tên tệp và CronJob nhận lịch sai.
- Viết `10 * * * *` là chạy một lần mỗi giờ tại phút thứ 10, không phải mười phút một lần.

@@@ ckad-de-workload-02
comp: de-workload
level: 1
minutes: 4
title: Chạy ngay một lần tác vụ xuất dữ liệu ban đêm
context: namespace `bi-exports`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
refs: ckadbook-06
@@task
CronJob `nightly-export` trong namespace `bi-exports` chạy lúc 2 giờ sáng. Phòng phân tích cần dữ liệu ngay.

1. Tạo Job `nightly-export-manual` dùng đúng cấu hình của CronJob đó, không đổi lịch của CronJob.
2. Đợi Job hoàn thành rồi ghi log của nó vào `/opt/course/40/export.log`.
@@setup
```bash
kubectl create namespace bi-exports
kubectl -n bi-exports create cronjob nightly-export --image=busybox:1.36 \
  --schedule="0 2 * * *" -- sh -c 'echo export-started; sleep 5; echo export-done'
sudo mkdir -p /opt/course/40 && sudo chown "$USER" /opt/course/40
```
@@solution
`--from=cronjob/...` sao chép `jobTemplate` thành một Job chạy ngay, nên không phải viết lại image và lệnh.

```bash
kubectl -n bi-exports create job nightly-export-manual --from=cronjob/nightly-export
kubectl -n bi-exports wait --for=condition=complete job/nightly-export-manual --timeout=90s
kubectl -n bi-exports logs job/nightly-export-manual > /opt/course/40/export.log
```
@@check
```bash
cat /opt/course/40/export.log
# export-started
# export-done
kubectl -n bi-exports get job nightly-export-manual   # COMPLETIONS 1/1
kubectl -n bi-exports get cronjob nightly-export      # SCHEDULE vẫn là 0 2 * * *
```
@@traps
- Sửa lịch CronJob thành `* * * * *` để ép chạy làm thay đổi cấu hình đề yêu cầu giữ nguyên, và Job sinh ra cũng không mang tên đúng.
- Lấy log trước khi Job xong thì tệp thiếu dòng `export-done`.

@@@ ckad-de-workload-03
comp: de-workload
level: 1
minutes: 4
title: Chạy một lần script khởi tạo dữ liệu và lưu kết quả
context: namespace `mig-22`
docs: Jobs | https://kubernetes.io/docs/concepts/workloads/controllers/job/
refs: ckadbook-06
@@task
Trong namespace `mig-22`, cần chạy đúng một lần lệnh `sh -c 'echo seeding; sleep 10; echo seeded'` bằng image `busybox:1.36`. Nếu Pod lỗi, cluster phải tự thử lại; khi đã thành công thì không chạy nữa.

1. Tạo workload phù hợp tên `seed-catalog`.
2. Khi nó hoàn thành, ghi log vào `/opt/course/41/seed.log`.
@@setup
```bash
kubectl create namespace mig-22
sudo mkdir -p /opt/course/41 && sudo chown "$USER" /opt/course/41
```
@@solution
Chạy tới khi thành công rồi dừng là đặc điểm của Job. Deployment hoặc Pod `restartPolicy: Always` sẽ chạy lại mãi.

```bash
kubectl -n mig-22 create job seed-catalog --image=busybox:1.36 \
  -- sh -c 'echo seeding; sleep 10; echo seeded'
kubectl -n mig-22 wait --for=condition=complete job/seed-catalog --timeout=90s
kubectl -n mig-22 logs job/seed-catalog > /opt/course/41/seed.log
```
@@check
```bash
kubectl -n mig-22 get job seed-catalog   # STATUS Complete, COMPLETIONS 1/1
cat /opt/course/41/seed.log              # seeding, seeded
```
@@traps
- Tạo Pod trần bằng `kubectl run --restart=OnFailure` thì không có controller tạo Pod thay thế khi node hỏng hoặc Pod bị xoá.
- Thiếu `--` trước lệnh thì `kubectl` đọc `-c` như cờ của chính nó và báo lỗi.

@@@ ckad-de-workload-04
comp: de-workload
level: 2
minutes: 7
title: Kết xuất sáu khung hình, hai khung cùng lúc
context: namespace `render-farm`
docs: Jobs | https://kubernetes.io/docs/concepts/workloads/controllers/job/
refs: ckadbook-06
@@task
Trong namespace `render-farm`, tạo Job `frame-render` với image `busybox:1.36`, mỗi Pod chạy lệnh in ra `frame N`, trong đó `N` là chỉ số của phần việc (từ 0 tới 5), rồi ngủ 5 giây.

- Cần đúng 6 phần việc thành công, mỗi chỉ số một lần, tối đa 2 Pod chạy đồng thời.
- Job bị đánh dấu thất bại sau 3 lần thử lại hoặc khi chạy quá 300 giây.
- Container không tự khởi động lại trong cùng Pod.
@@setup
```bash
kubectl create namespace render-farm
```
@@solution
Mỗi Pod cần biết phần việc của mình nên dùng `completionMode: Indexed`; Kubernetes đặt biến `JOB_COMPLETION_INDEX` cho container. Sinh khung YAML bằng lệnh rồi thêm các trường vào `spec` của Job.

```bash
kubectl -n render-farm create job frame-render --image=busybox:1.36 \
  --dry-run=client -o yaml -- sh -c 'echo frame $JOB_COMPLETION_INDEX; sleep 5' > frame.yaml
```

Sửa thành:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: frame-render
  namespace: render-farm
spec:
  completions: 6
  parallelism: 2
  completionMode: Indexed
  backoffLimit: 3
  activeDeadlineSeconds: 300
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: frame-render
        image: busybox:1.36
        command: ["sh", "-c", "echo frame $JOB_COMPLETION_INDEX; sleep 5"]
```

```bash
kubectl apply -f frame.yaml
```
@@check
```bash
kubectl -n render-farm wait --for=condition=complete job/frame-render --timeout=120s
kubectl -n render-farm get job frame-render     # COMPLETIONS 6/6
kubectl -n render-farm get job frame-render -o jsonpath='{.status.completedIndexes}'   # 0-5
kubectl -n render-farm logs -l job-name=frame-render --prefix   # sáu dòng frame 0 tới frame 5
```
@@traps
- Đặt `activeDeadlineSeconds` hoặc `backoffLimit` trong `template.spec` sai cấp: `backoffLimit` bị từ chối, còn `activeDeadlineSeconds` chỉ áp cho từng Pod chứ không cho cả Job.
- Bọc script bằng nháy kép khi gõ lệnh trong shell làm `$JOB_COMPLETION_INDEX` bị bung thành rỗng ngay trên máy bạn.

@@@ ckad-de-workload-05
comp: de-workload
level: 2
minutes: 6
title: Siết lại cách chạy của tác vụ đối soát sổ cái
context: namespace `fin-ops`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
docs: Jobs | https://kubernetes.io/docs/concepts/workloads/controllers/job/
refs: ckadbook-06
@@task
Sửa CronJob `ledger-reconcile` trong namespace `fin-ops` để đạt các yêu cầu sau:

1. Chạy lúc 01:30 từ thứ Hai tới thứ Sáu.
2. Không bao giờ có hai lần chạy chồng nhau: lần mới bị bỏ qua nếu lần trước chưa xong.
3. Giữ lại 2 Job thành công và 4 Job thất bại.
4. Nếu trễ quá 200 giây so với lịch thì không khởi chạy lần đó.
5. Mỗi Job thử lại tối đa 2 lần và bị dừng sau 600 giây.
@@setup
```bash
kubectl create namespace fin-ops
kubectl -n fin-ops create cronjob ledger-reconcile --image=busybox:1.36 \
  --schedule="0 * * * *" -- sh -c 'echo reconcile; sleep 20'
```
@@solution
Sửa trực tiếp bằng `kubectl edit` là nhanh nhất. Bốn trường đầu nằm ở `spec` của CronJob, hai giới hạn cuối nằm ở `spec` của `jobTemplate`.

```bash
kubectl -n fin-ops edit cronjob ledger-reconcile
```

Đặt các trường sau, giữ nguyên `template`:

```yaml
spec:
  schedule: "30 1 * * 1-5"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 2
  failedJobsHistoryLimit: 4
  startingDeadlineSeconds: 200
  jobTemplate:
    spec:
      backoffLimit: 2
      activeDeadlineSeconds: 600
      # template giữ nguyên
```
@@check
```bash
kubectl -n fin-ops get cronjob ledger-reconcile -o jsonpath='{.spec.schedule}|{.spec.concurrencyPolicy}|{.spec.successfulJobsHistoryLimit}|{.spec.failedJobsHistoryLimit}|{.spec.startingDeadlineSeconds}'
# 30 1 * * 1-5|Forbid|2|4|200
kubectl -n fin-ops get cronjob ledger-reconcile -o jsonpath='{.spec.jobTemplate.spec.backoffLimit} {.spec.jobTemplate.spec.activeDeadlineSeconds}'
# 2 600
```
@@traps
- `Replace` cũng tránh chồng lấn nhưng giết lần đang chạy; đề yêu cầu bỏ qua lần mới nên phải là `Forbid`.
- `backoffLimit` đặt ngang cấp `schedule` bị API từ chối; nó thuộc `jobTemplate.spec`.

@@@ ckad-de-workload-06
comp: de-workload
level: 2
minutes: 7
title: Thay Pod giỏ hàng đơn lẻ bằng workload tự phục hồi
context: namespace `shop-31`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: ckadbook-10
@@task
Trong namespace `shop-31`, ứng dụng giỏ hàng đang chạy bằng một Pod trần `cart`, có Service `cart` trỏ tới. Khi node hỏng, không có gì tạo lại Pod.

1. Thay nó bằng một workload phù hợp cho dịch vụ không trạng thái, tên `cart`, 3 bản sao, giữ nguyên image, biến môi trường, cổng và nhãn của Pod.
2. Xoá Pod trần `cart`.
3. Service `cart` không được sửa và phải trỏ tới 3 Pod mới.
@@setup
```bash
kubectl create namespace shop-31
kubectl -n shop-31 run cart --image=nginx:1.27-alpine --labels=app=cart,tier=backend \
  --env=CART_TTL=900 --port=80
kubectl -n shop-31 expose pod cart --name=cart --port=80
```
@@solution
Dịch vụ không trạng thái cần Deployment. Xem cấu hình Pod hiện có trước, sinh khung Deployment rồi bổ sung nhãn, biến môi trường và cổng.

```bash
kubectl -n shop-31 get pod cart -o yaml
kubectl -n shop-31 create deployment cart --image=nginx:1.27-alpine --replicas=3 \
  --port=80 --dry-run=client -o yaml > cart.yaml
```

Sửa `cart.yaml` thành:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cart
  namespace: shop-31
  labels:
    app: cart
spec:
  replicas: 3
  selector:
    matchLabels:
      app: cart
  template:
    metadata:
      labels:
        app: cart
        tier: backend
    spec:
      containers:
      - name: cart
        image: nginx:1.27-alpine
        ports:
        - containerPort: 80
        env:
        - name: CART_TTL
          value: "900"
```

```bash
kubectl apply -f cart.yaml
kubectl -n shop-31 rollout status deployment/cart
kubectl -n shop-31 delete pod cart
```
@@check
```bash
kubectl -n shop-31 get deployment cart                 # READY 3/3
kubectl -n shop-31 get pods -l app=cart,tier=backend   # 3 Pod, không còn Pod tên đúng là cart
kubectl -n shop-31 get endpointslices -l kubernetes.io/service-name=cart   # 3 địa chỉ
kubectl -n shop-31 exec deploy/cart -- printenv CART_TTL   # 900
```
@@traps
- Bỏ quên nhãn `tier: backend` trong `template` thì Service (chọn cả `app` và `tier`) không tìm được Pod nào.
- `value: 900` không có nháy là số nguyên, API từ chối vì `env.value` phải là chuỗi.

@@@ ckad-de-workload-07
comp: de-workload
level: 2
minutes: 7
title: Tác nhân giám sát chỉ chạy trên các node có GPU
context: namespace `ml-ops`; node có nhãn `hardware=gpu`
docs: DaemonSet | https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
@@task
Trong namespace `ml-ops`, cần một tác nhân `gpu-monitor` chạy đúng một Pod trên mỗi node có nhãn `hardware=gpu`, kể cả node được gắn nhãn sau này, và không chạy trên node khác.

- Image `busybox:1.36`, lệnh `sh -c 'while true; do echo gpu-check; sleep 30; done'`.
- Container yêu cầu `10m` CPU và `16Mi` bộ nhớ.
@@setup
```bash
kubectl create namespace ml-ops
kubectl label "$(kubectl get nodes -o name | tail -n 1)" hardware=gpu
```
@@solution
Một Pod trên mỗi node phù hợp là DaemonSet. Không có lệnh `create daemonset`, nên sinh Deployment rồi đổi `kind`, bỏ `replicas` và `strategy`, thêm `nodeSelector`.

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: gpu-monitor
  namespace: ml-ops
spec:
  selector:
    matchLabels:
      app: gpu-monitor
  template:
    metadata:
      labels:
        app: gpu-monitor
    spec:
      nodeSelector:
        hardware: gpu
      containers:
      - name: gpu-monitor
        image: busybox:1.36
        command: ["sh", "-c", "while true; do echo gpu-check; sleep 30; done"]
        resources:
          requests:
            cpu: 10m
            memory: 16Mi
```

Lưu vào `gpu-monitor.yaml` rồi áp dụng.

```bash
kubectl apply -f gpu-monitor.yaml
```
@@check
```bash
kubectl get nodes -l hardware=gpu
kubectl -n ml-ops get daemonset gpu-monitor   # DESIRED và READY bằng số node có nhãn
kubectl -n ml-ops get pods -o wide            # mỗi node có nhãn đúng một Pod
```
@@traps
- Dùng Deployment với `replicas` bằng số node hiện tại không bảo đảm mỗi node một Pod và không tự mở rộng khi có node GPU mới.
- Để sót `replicas` hoặc `strategy` sau khi đổi `kind` thì API báo trường không tồn tại và từ chối manifest.

@@@ ckad-de-workload-08
comp: de-workload
level: 2
minutes: 8
title: Ba broker cần tên mạng cố định cho từng bản sao
context: namespace `mq`
docs: StatefulSets | https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/
@@task
Trong namespace `mq`, triển khai 3 broker bằng image `redis:7` (cổng `6379`, nhãn `app=broker`).

- Workload tên `broker`; các Pod phải mang tên `broker-0`, `broker-1`, `broker-2` và giữ nguyên tên khi được tạo lại.
- Mỗi Pod phải phân giải được qua DNS theo tên riêng `<pod>.broker-hl.mq.svc.cluster.local`, với Service `broker-hl`.
- Không cần lưu trữ bền.
@@setup
```bash
kubectl create namespace mq
```
@@solution
Danh tính ổn định cho từng bản sao là việc của StatefulSet. Bản ghi DNS theo từng Pod cần một headless Service (`clusterIP: None`) và `serviceName` của StatefulSet trỏ đúng tên đó.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: broker-hl
  namespace: mq
spec:
  clusterIP: None
  selector:
    app: broker
  ports:
  - port: 6379
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: broker
  namespace: mq
spec:
  serviceName: broker-hl
  replicas: 3
  selector:
    matchLabels:
      app: broker
  template:
    metadata:
      labels:
        app: broker
    spec:
      containers:
      - name: redis
        image: redis:7
        ports:
        - containerPort: 6379
```

Lưu hai đối tượng vào `broker.yaml` rồi áp dụng.

```bash
kubectl apply -f broker.yaml
kubectl -n mq rollout status statefulset/broker
```
@@check
```bash
kubectl -n mq get pods -l app=broker      # broker-0, broker-1, broker-2 đều Running
kubectl -n mq get service broker-hl       # CLUSTER-IP None
kubectl -n mq run dns --rm -i --restart=Never --image=busybox:1.36 -- \
  nslookup broker-2.broker-hl.mq.svc.cluster.local   # trả về IP của Pod broker-2
```
@@traps
- `serviceName` ghi khác tên headless Service thì Pod vẫn chạy nhưng không có bản ghi DNS theo tên từng Pod.
- Tạo Service thường (có ClusterIP) thì không có bản ghi riêng cho từng Pod, và `clusterIP` không sửa được nên phải xoá tạo lại.

@@@ ckad-de-workload-09
comp: de-workload
level: 3
minutes: 10
title: Đổi bộ thu log sang chạy trên mọi node
context: namespace `obs-14`
docs: DaemonSet | https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
@@task
Deployment `log-shipper` trong namespace `obs-14` đọc log của node nhưng chỉ chạy trên một vài node.

1. Thay nó bằng DaemonSet cùng tên, giữ nguyên nhãn, image, lệnh và volume.
2. Pod phải chạy trên mọi node, kể cả control plane đang có taint `node-role.kubernetes.io/control-plane:NoSchedule`.
3. Khi cập nhật, mỗi lúc chỉ tối đa 1 node không có Pod sẵn sàng.
4. Lưu manifest DaemonSet vào `/opt/course/47/log-shipper.yaml` và xoá Deployment cũ.
@@setup
```bash
kubectl create namespace obs-14
sudo mkdir -p /opt/course/47 && sudo chown "$USER" /opt/course/47
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: log-shipper
  namespace: obs-14
spec:
  replicas: 2
  selector:
    matchLabels:
      app: log-shipper
  template:
    metadata:
      labels:
        app: log-shipper
    spec:
      containers:
      - name: shipper
        image: busybox:1.36
        command: ["sh", "-c", "while true; do ls /host/log | wc -l; sleep 30; done"]
        volumeMounts:
        - name: varlog
          mountPath: /host/log
          readOnly: true
      volumes:
      - name: varlog
        hostPath:
          path: /var/log
EOF
```
@@solution
Xuất Deployment ra tệp rồi sửa là nhanh và ít sai nhất: đổi `kind` thành `DaemonSet`, bỏ `replicas`, đổi `strategy` thành `updateStrategy`, xoá `status` và các metadata do cluster sinh, thêm toleration.

```bash
kubectl -n obs-14 get deployment log-shipper -o yaml > /opt/course/47/log-shipper.yaml
vim /opt/course/47/log-shipper.yaml
```

Nội dung sau khi sửa:

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-shipper
  namespace: obs-14
spec:
  selector:
    matchLabels:
      app: log-shipper
  updateStrategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 1
  template:
    metadata:
      labels:
        app: log-shipper
    spec:
      tolerations:
      - key: node-role.kubernetes.io/control-plane
        operator: Exists
        effect: NoSchedule
      containers:
      - name: shipper
        image: busybox:1.36
        command: ["sh", "-c", "while true; do ls /host/log | wc -l; sleep 30; done"]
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
kubectl -n obs-14 delete deployment log-shipper
kubectl apply -f /opt/course/47/log-shipper.yaml
kubectl -n obs-14 rollout status daemonset/log-shipper
```
@@check
```bash
kubectl get nodes                               # đếm số node
kubectl -n obs-14 get daemonset log-shipper     # DESIRED và READY bằng số node
kubectl -n obs-14 get pods -o wide              # có Pod trên control plane
kubectl -n obs-14 get deployment                # No resources found
kubectl -n obs-14 get daemonset log-shipper -o jsonpath='{.spec.updateStrategy.rollingUpdate.maxUnavailable}'   # 1
```
@@traps
- Thiếu toleration thì DaemonSet vẫn báo đủ Pod theo DESIRED nhưng DESIRED không tính control plane, dễ tưởng là đã xong.
- Giữ khối `strategy` của Deployment bị từ chối vì DaemonSet dùng `updateStrategy`.

@@@ ckad-de-workload-10
comp: de-workload
level: 3
minutes: 10
title: Đồng bộ tồn kho định kỳ không còn cho ra kết quả
context: namespace `wh-12`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
docs: Jobs | https://kubernetes.io/docs/concepts/workloads/controllers/job/
refs: ckadbook-06, ckadbook-15
@@task
Đội kho báo CronJob `inventory-sync` trong namespace `wh-12` đã lâu không đồng bộ được. Yêu cầu:

1. CronJob tự chạy theo lịch `*/5 * * * *` hiện có và mỗi lần chạy phải hoàn thành. Script phải đọc địa chỉ nguồn từ ConfigMap `sync-config`. Không sửa ConfigMap.
2. Sau khi sửa, tạo Job `inventory-sync-verify` từ CronJob, đợi hoàn thành và ghi log vào `/opt/course/48/verify.log`.
@@setup
```bash
kubectl create namespace wh-12
sudo mkdir -p /opt/course/48 && sudo chown "$USER" /opt/course/48
kubectl -n wh-12 create configmap sync-config --from-literal=source-url=http://stock.internal
kubectl apply -f - <<'EOF'
apiVersion: batch/v1
kind: CronJob
metadata:
  name: inventory-sync
  namespace: wh-12
spec:
  schedule: "*/5 * * * *"
  suspend: true
  jobTemplate:
    spec:
      backoffLimit: 1
      template:
        spec:
          restartPolicy: Never
          containers:
          - name: sync
            image: busybox:1.36
            command: ["sh", "-c", "url=$(cat /etc/sync/url) && echo \"synced from $url\""]
            volumeMounts:
            - name: config
              mountPath: /etc/sync
          volumes:
          - name: config
            configMap:
              name: sync-config
EOF
```
@@solution
Trước tiên xem CronJob: cột `SUSPEND` là `True` nên không có Job nào được tạo. Bỏ suspend chưa đủ, phải chạy thử để biết Job có thành công không.

```bash
kubectl -n wh-12 get cronjob inventory-sync
kubectl -n wh-12 create job sync-debug --from=cronjob/inventory-sync
kubectl -n wh-12 get pods
kubectl -n wh-12 logs job/sync-debug
kubectl -n wh-12 get configmap sync-config -o yaml
```

Log báo không có tệp `/etc/sync/url`, trong khi ConfigMap chỉ có khoá `source-url`, tức tệp tên `/etc/sync/source-url`. Sửa lệnh và bỏ suspend.

```bash
kubectl -n wh-12 edit cronjob inventory-sync
```

Hai chỗ cần đổi:

```yaml
spec:
  suspend: false
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: sync
            command: ["sh", "-c", "url=$(cat /etc/sync/source-url) && echo \"synced from $url\""]
```

Job đã tạo không nhận thay đổi, nên xoá Job thử và tạo Job mới.

```bash
kubectl -n wh-12 delete job sync-debug
kubectl -n wh-12 create job inventory-sync-verify --from=cronjob/inventory-sync
kubectl -n wh-12 wait --for=condition=complete job/inventory-sync-verify --timeout=90s
kubectl -n wh-12 logs job/inventory-sync-verify > /opt/course/48/verify.log
```
@@check
```bash
kubectl -n wh-12 get cronjob inventory-sync     # SUSPEND False, SCHEDULE */5 * * * *
cat /opt/course/48/verify.log                   # synced from http://stock.internal
kubectl -n wh-12 get jobs                       # sau mốc 5 phút kế tiếp có Job inventory-sync-... Complete
```
@@traps
- Chỉ đặt `suspend: false` rồi dừng: CronJob bắt đầu tạo Job nhưng Job nào cũng thất bại.
- Tạo Job kiểm chứng trước khi sửa CronJob thì Job mang lệnh cũ và không bao giờ hoàn thành.
@@@ ckad-de-workload-11
comp: de-workload
level: 1
minutes: 5
title: Job với completions, parallelism và backoffLimit
context: namespace `moon`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
@@task
Làm việc trong namespace `moon` (tạo nếu chưa có). Team data cần một batch job xử lý 6 phần dữ liệu, chạy tối đa 2 pod song song, và cho phép retry tối đa 4 lần khi fail.

1. Tạo namespace `moon` nếu chưa có.
2. Tạo Job tên `batch-compute` dùng image `busybox:1.36`, command `sh -c 'echo processing && sleep 3'`.
3. Cấu hình `completions: 6`, `parallelism: 2`, `backoffLimit: 4`.
4. Chờ Job hoàn thành và xác nhận có đúng 6 pod ở trạng thái `Completed`.
@@hints
- Generate nhanh: `kubectl create job batch-compute --image=busybox:1.36 -n moon --dry-run=client -o yaml -- sh -c 'echo processing && sleep 3' > job.yaml` rồi thêm 3 field vào `spec`.
- `restartPolicy` trong Job chỉ được là `Never` hoặc `OnFailure` (không được `Always`).
@@solution
Generate YAML rồi bổ sung 3 field:

```bash
kubectl create ns moon
kubectl create job batch-compute --image=busybox:1.36 -n moon --dry-run=client -o yaml -- sh -c 'echo processing && sleep 3' > job.yaml
```

YAML hoàn chỉnh:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: batch-compute
  namespace: moon
spec:
  completions: 6        # cần 6 lần chạy thành công
  parallelism: 2        # tối đa 2 pod song song
  backoffLimit: 4       # retry tối đa 4 lần khi fail
  template:
    spec:
      containers:
      - name: batch-compute
        image: busybox:1.36
        command: ['sh', '-c', 'echo processing && sleep 3']
      restartPolicy: Never
```

```bash
kubectl apply -f job.yaml
kubectl get job batch-compute -n moon -w     # theo dõi COMPLETIONS tăng dần
```
@@check
```bash
kubectl get job batch-compute -n moon
# COMPLETIONS = 6/6, STATUS = Complete

kubectl get pods -n moon -l job-name=batch-compute
# 6 pod, tất cả STATUS = Completed
# (trong lúc chạy: tối đa 2 pod Running cùng lúc — đúng parallelism)

kubectl logs -n moon -l job-name=batch-compute --tail=1
# Mỗi pod in ra: processing
```
@@traps
- Để `restartPolicy: Always` thì API server từ chối Job; chỉ `Never` hoặc `OnFailure` hợp lệ.
- `completions`, `parallelism` và `backoffLimit` nằm ở `spec` của Job; đặt vào `spec.template.spec` là manifest bị từ chối vì field lạ.
@@@ ckad-de-workload-12
comp: de-workload
level: 1
minutes: 5
title: CronJob backup với concurrencyPolicy
context: namespace `moon`
docs: CronJob | https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/
@@task
Làm việc trong namespace `moon` (tạo nếu chưa có). Cần lập lịch backup định kỳ, không cho phép 2 lần backup chạy chồng lên nhau, và phải kiểm chứng ngay mà không cần chờ tới giờ chạy.

1. Tạo CronJob tên `db-backup` trong namespace `moon` dùng image `busybox:1.36`, schedule `*/10 * * * *` (mỗi 10 phút), command `sh -c 'date; echo backup done'`.
2. Cấu hình `concurrencyPolicy: Forbid` và `successfulJobsHistoryLimit: 3`.
3. Không chờ 10 phút: trigger chạy tay một Job tên `backup-manual` từ CronJob này và xác nhận log in ra `backup done`.
@@hints
- Generate: `kubectl create cronjob db-backup --image=busybox:1.36 --schedule='*/10 * * * *' -n moon --dry-run=client -o yaml -- sh -c 'date; echo backup done'` rồi thêm 2 field vào `spec`.
- Chạy tay từ CronJob: `kubectl create job <tên> --from=cronjob/<tên-cronjob>`.
@@solution
Generate YAML rồi bổ sung 2 field cấp CronJob spec:

```bash
kubectl create cronjob db-backup --image=busybox:1.36 --schedule='*/10 * * * *' \
  -n moon --dry-run=client -o yaml -- sh -c 'date; echo backup done' > cj.yaml
```

YAML hoàn chỉnh:

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: db-backup
  namespace: moon
spec:
  schedule: "*/10 * * * *"
  concurrencyPolicy: Forbid            # không cho 2 job chạy chồng nhau
  successfulJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: db-backup
            image: busybox:1.36
            command: ['sh', '-c', 'date; echo backup done']
          restartPolicy: OnFailure
```

Apply và trigger chạy tay:

```bash
kubectl apply -f cj.yaml
kubectl create job backup-manual --from=cronjob/db-backup -n moon
```
@@check
```bash
kubectl get cj db-backup -n moon
# SCHEDULE = */10 * * * *, SUSPEND = False

kubectl get cj db-backup -n moon -o jsonpath='{.spec.concurrencyPolicy}'
# Forbid

kubectl get job backup-manual -n moon
# COMPLETIONS = 1/1

kubectl logs -n moon -l job-name=backup-manual
# In ra ngày giờ hiện tại, sau đó dòng: backup done
```
@@traps
- `concurrencyPolicy` và `successfulJobsHistoryLimit` nằm ở `spec` của CronJob, không nằm trong `jobTemplate`.
- Ngồi chờ tới phút chia hết cho 10 để xem kết quả là mất thời gian; `kubectl create job --from=cronjob/db-backup` chạy ngay.
