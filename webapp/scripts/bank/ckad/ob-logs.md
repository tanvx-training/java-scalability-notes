@@@ ckad-ob-logs-01
comp: ob-logs
level: 1
minutes: 3
title: Lọc dòng lỗi từ log của một container trong Pod hai container
context: namespace `pay-gate`
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
refs: ckadbook-15
@@task
Trong namespace `pay-gate`, Pod `checkout` có hai container: `app` và `audit`.

Ghi mọi dòng log chứa chuỗi `ERROR` của riêng container `app` vào tệp `/opt/course/201/app-errors.log`. Tệp không được lẫn log của container khác.
@@setup
```bash
kubectl create namespace pay-gate
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: checkout
  namespace: pay-gate
spec:
  containers:
  - name: app
    image: busybox:1.36
    command: ["sh", "-c", "echo 'INFO start'; echo 'ERROR card gateway timeout'; echo 'INFO retry'; echo 'ERROR card gateway refused'; sleep 3600"]
  - name: audit
    image: busybox:1.36
    command: ["sh", "-c", "echo 'ERROR audit sink unreachable'; sleep 3600"]
EOF
sudo mkdir -p /opt/course/201 && sudo chown "$USER" /opt/course/201
```
@@solution
Pod có nhiều container nên chỉ rõ container bằng `-c`, rồi lọc bằng `grep` và chuyển hướng ra tệp.

```bash
kubectl -n pay-gate logs checkout -c app | grep ERROR > /opt/course/201/app-errors.log
```
@@check
```bash
cat /opt/course/201/app-errors.log
# ERROR card gateway timeout
# ERROR card gateway refused
grep -c audit /opt/course/201/app-errors.log   # 0
```
@@traps
- Bỏ `-c app` thì `kubectl logs` chọn container mặc định (ở đây là container đầu tiên) và in thông báo; với Pod khác thứ tự, bạn sẽ lấy nhầm log mà không để ý.
- Dùng `--all-containers` sẽ trộn cả dòng `ERROR audit sink unreachable` vào tệp và câu bị chấm sai.
@@@ ckad-ob-logs-02
comp: ob-logs
level: 1
minutes: 4
title: Lấy log của lần chạy trước khi container khởi động lại liên tục
context: namespace `ledger-sync`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
refs: ckadbook-15
@@task
Trong namespace `ledger-sync`, Pod `syncer` cứ chạy vài giây rồi bị khởi động lại.

1. Ghi log của lần chạy đã kết thúc gần nhất của container vào tệp `/opt/course/202/previous.log`.
2. Ghi exit code của lần kết thúc đó (chỉ con số) vào tệp `/opt/course/202/exit-code.txt`.

Không sửa hay xoá Pod.
@@setup
```bash
kubectl create namespace ledger-sync
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: syncer
  namespace: ledger-sync
spec:
  containers:
  - name: syncer
    image: busybox:1.36
    command: ["sh", "-c", "echo 'loading ledger snapshot'; echo 'fatal: checksum mismatch in segment 7'; sleep 5; exit 3"]
EOF
sudo mkdir -p /opt/course/202 && sudo chown "$USER" /opt/course/202
```
@@solution
Xem `RESTARTS` trước để chắc chắn đã có ít nhất một lần chạy kết thúc, rồi dùng `--previous`. Exit code nằm trong `lastState.terminated` của trạng thái container.

```bash
kubectl -n ledger-sync get pod syncer
kubectl -n ledger-sync logs syncer --previous > /opt/course/202/previous.log
kubectl -n ledger-sync get pod syncer \
  -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}' \
  > /opt/course/202/exit-code.txt
```
@@check
```bash
cat /opt/course/202/previous.log    # có dòng "fatal: checksum mismatch in segment 7"
cat /opt/course/202/exit-code.txt   # 3
```
@@traps
- Khi container chưa khởi động lại lần nào, `--previous` báo lỗi không tìm thấy container đã kết thúc và tệp kết quả rỗng; hãy xem cột `RESTARTS` trước.
- Đọc exit code từ `state` thay vì `lastState`: lúc đó container đang chạy hoặc đang chờ nên không có giá trị của lần chạy đã kết thúc.
@@@ ckad-ob-logs-03
comp: ob-logs
level: 2
minutes: 5
title: Gom cảnh báo từ log của mọi Pod thuộc một Deployment
context: namespace `search-idx`
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
refs: ckadbook-15
@@task
Trong namespace `search-idx`, Deployment `indexer` chạy 3 replica, Pod mang label `app=indexer`.

Ghi vào tệp `/opt/course/203/warnings.log` toàn bộ dòng log chứa `WARN` của cả 3 Pod, tính từ lúc container khởi động. Mỗi dòng phải có tiền tố cho biết nó đến từ Pod và container nào.
@@setup
```bash
kubectl create namespace search-idx
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: indexer
  namespace: search-idx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: indexer
  template:
    metadata:
      labels:
        app: indexer
    spec:
      containers:
      - name: indexer
        image: busybox:1.36
        command: ["sh", "-c", "echo 'WARN stopword list missing'; for i in $(seq 1 40); do echo \"INFO indexed batch $i\"; done; echo 'WARN shard 2 is slow'; sleep 3600"]
EOF
kubectl -n search-idx rollout status deployment/indexer
sudo mkdir -p /opt/course/203 && sudo chown "$USER" /opt/course/203
```
@@solution
Chọn Pod bằng label để lấy cả 3 cùng lúc, thêm `--prefix` để có tiền tố. Khi dùng selector, `kubectl logs` mặc định chỉ trả 10 dòng cuối mỗi container, nên phải đặt `--tail=-1`.

```bash
kubectl -n search-idx logs -l app=indexer --prefix --tail=-1 \
  | grep WARN > /opt/course/203/warnings.log
```
@@check
```bash
wc -l < /opt/course/203/warnings.log                     # 6
grep -c 'stopword list missing' /opt/course/203/warnings.log   # 3
head -n 2 /opt/course/203/warnings.log                   # mỗi dòng bắt đầu bằng [pod/indexer-.../indexer]
```
@@traps
- Quên `--tail=-1` thì mỗi Pod chỉ trả 10 dòng cuối: mất dòng `WARN` ở đầu log, tệp chỉ có 3 dòng thay vì 6.
- `kubectl logs deployment/indexer` chỉ đọc một Pod trong số 3, dù Deployment có nhiều replica.
@@@ ckad-ob-logs-04
comp: ob-logs
level: 2
minutes: 7
title: Đưa log ghi trong tệp của ứng dụng ra stdout bằng sidecar
context: namespace `edge-proxy`
docs: Sidecar Containers | https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
refs: ckadbook-08
@@task
Trong namespace `edge-proxy`, Deployment `gatekeeper` có container `app` chỉ ghi log vào tệp `/var/log/app/access.log`, nên `kubectl logs` không thấy gì.

Sửa Deployment để:

1. Thêm volume `emptyDir` tên `logs`, mount tại `/var/log/app` trong container `app`.
2. Thêm sidecar tên `log-stream`, image `busybox:1.36`, khai báo trong `initContainers` với `restartPolicy: Always`, in toàn bộ nội dung tệp log ra stdout và tiếp tục theo dõi các dòng mới.

Không đổi lệnh của container `app`.
@@setup
```bash
kubectl create namespace edge-proxy
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gatekeeper
  namespace: edge-proxy
spec:
  replicas: 1
  selector:
    matchLabels:
      app: gatekeeper
  template:
    metadata:
      labels:
        app: gatekeeper
    spec:
      containers:
      - name: app
        image: busybox:1.36
        command: ["sh", "-c", "mkdir -p /var/log/app; while true; do echo \"$(date) GET /health 200\" >> /var/log/app/access.log; sleep 5; done"]
EOF
```
@@solution
Không có lệnh imperative để thêm volume và sidecar, nên sửa trực tiếp bằng `kubectl edit`.

```bash
kubectl -n edge-proxy edit deployment gatekeeper
```

Trong `spec.template.spec`, thêm `volumes`, `initContainers` và `volumeMounts` cho container `app` (giữ nguyên `command` của `app`). Đoạn sau là phần `spec.template.spec` sau khi sửa:

```yaml
volumes:
- name: logs
  emptyDir: {}
initContainers:
- name: log-stream
  image: busybox:1.36
  restartPolicy: Always
  command: ["sh", "-c", "tail -n +1 -F /var/log/app/access.log"]
  volumeMounts:
  - name: logs
    mountPath: /var/log/app
containers:
- name: app
  image: busybox:1.36
  command: ["sh", "-c", "mkdir -p /var/log/app; while true; do echo \"$(date) GET /health 200\" >> /var/log/app/access.log; sleep 5; done"]
  volumeMounts:
  - name: logs
    mountPath: /var/log/app
```

```bash
kubectl -n edge-proxy rollout status deployment/gatekeeper
```
@@check
```bash
kubectl -n edge-proxy get pods -l app=gatekeeper                  # 2/2 Running
kubectl -n edge-proxy logs deployment/gatekeeper -c log-stream    # thấy các dòng "GET /health 200"
kubectl -n edge-proxy get deployment gatekeeper \
  -o jsonpath='{.spec.template.spec.initContainers[0].restartPolicy}'   # Always
```
@@traps
- Chỉ mount volume ở sidecar mà quên container `app`: hai container nhìn hai thư mục khác nhau và `log-stream` không in được dòng nào.
- Khai báo init container chạy `tail` mà thiếu `restartPolicy: Always` thì Pod kẹt ở `Init:0/1`, container `app` không bao giờ khởi động.
- `tail -f` không có `-n +1` chỉ in 10 dòng cuối đang có, không đúng yêu cầu in toàn bộ tệp.
@@@ ckad-ob-logs-05
comp: ob-logs
level: 3
minutes: 9
title: Báo cáo định kỳ không chạy được, cần đọc log rồi khắc phục
context: namespace `bi-reports`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
docs: Configure a Pod to Use a ConfigMap | https://kubernetes.io/docs/tasks/configure-pod-container/configure-pod-configmap/
refs: ckadbook-15, ckadbook-19
@@task
Trong namespace `bi-reports`, Deployment `report-gen` không giữ được Pod ở trạng thái Running. ConfigMap `report-settings` trong cùng namespace chứa cấu hình của ứng dụng.

1. Trước khi sửa, ghi dòng log bắt đầu bằng `ERROR` của lần chạy bị lỗi vào tệp `/opt/course/205/cause.log`.
2. Sửa Deployment để Pod chạy ổn định. Giá trị cần cấp phải được tham chiếu từ ConfigMap, không viết cứng. Không sửa ConfigMap và không đổi lệnh của container.
3. Sau khi Pod mới chạy, ghi log của nó, mỗi dòng kèm timestamp, vào tệp `/opt/course/205/after.log`.
@@setup
```bash
kubectl create namespace bi-reports
kubectl -n bi-reports create configmap report-settings --from-literal=bucket=finance-archive --from-literal=region=north
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-gen
  namespace: bi-reports
spec:
  replicas: 1
  selector:
    matchLabels:
      app: report-gen
  template:
    metadata:
      labels:
        app: report-gen
    spec:
      containers:
      - name: generator
        image: busybox:1.36
        command: ["sh", "-c", "if [ -z \"$REPORT_BUCKET\" ]; then echo 'ERROR REPORT_BUCKET is not set'; sleep 3; exit 1; fi; echo \"uploading reports to $REPORT_BUCKET\"; sleep 3600"]
EOF
sudo mkdir -p /opt/course/205 && sudo chown "$USER" /opt/course/205
```
@@solution
Pod đang `CrashLoopBackOff`, nên đọc log của lần chạy đã chết trước khi đụng vào Deployment (sửa xong là Pod cũ bị thay, log mất theo).

```bash
kubectl -n bi-reports get pods
kubectl -n bi-reports logs deployment/report-gen --previous | grep '^ERROR' > /opt/course/205/cause.log
kubectl -n bi-reports get configmap report-settings -o yaml
```

Log cho thấy thiếu biến `REPORT_BUCKET`; ConfigMap có key `bucket`. Thêm biến tham chiếu tới key đó.

```bash
kubectl -n bi-reports edit deployment report-gen
```

Thêm vào container `generator`:

```yaml
env:
- name: REPORT_BUCKET
  valueFrom:
    configMapKeyRef:
      name: report-settings
      key: bucket
```

Đợi rollout xong rồi lấy log kèm timestamp.

```bash
kubectl -n bi-reports rollout status deployment/report-gen
kubectl -n bi-reports logs deployment/report-gen --timestamps > /opt/course/205/after.log
```
@@check
```bash
cat /opt/course/205/cause.log            # ERROR REPORT_BUCKET is not set
cat /opt/course/205/after.log            # <timestamp> uploading reports to finance-archive
kubectl -n bi-reports get pods           # 1/1 Running, RESTARTS 0 ở Pod mới
kubectl -n bi-reports get deployment report-gen \
  -o jsonpath='{.spec.template.spec.containers[0].env[0].valueFrom.configMapKeyRef.key}'   # bucket
```
@@traps
- Sửa Deployment trước khi lưu log: Pod lỗi bị thay thế và không còn cách nào lấy lại dòng `ERROR` của nó.
- `kubectl set env --from=configmap/report-settings` không kèm `--prefix=REPORT_` tạo biến `BUCKET` và `REGION`, ứng dụng vẫn báo thiếu `REPORT_BUCKET`.
@@@ ckad-ob-logs-06
comp: ob-logs
level: 1
minutes: 4
title: Trích xuất logs và JSONPath ra file
context: namespace `neptune`, thư mục `/opt/ckad`
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
@@task
Làm việc trong namespace `neptune` (tạo nếu chưa có). Team SRE cần bạn trích xuất thông tin runtime ra file để báo cáo — dạng câu hỏi lấy điểm nhanh rất hay gặp trong đề CKAD.

1. Tạo Pod `counter` dùng image `busybox:1.36` chạy lệnh `sh -c 'i=1; while true; do echo count $i; i=$((i+1)); sleep 2; done'`.
2. Lưu toàn bộ log hiện tại của `counter` vào file `/opt/ckad/counter.log` (tạo thư mục nếu chưa có).
3. Dùng JSONPath liệt kê image của TẤT CẢ pod trong namespace `neptune` (mỗi dòng một image), ghi vào `/opt/ckad/images.txt`.
4. In danh sách pod với đúng 2 cột `NAME` và `IMAGE` bằng custom-columns.
@@hints
- Log ra file chỉ là redirect của shell: `kubectl logs counter -n neptune > file`.
- Khung JSONPath lặp: `{range .items[*]}{.spec.containers[0].image}{"\n"}{end}`.
@@solution
```bash
kubectl create ns neptune    # bỏ qua nếu đã có
kubectl run counter --image=busybox:1.36 -n neptune -- sh -c 'i=1; while true; do echo count $i; i=$((i+1)); sleep 2; done'
kubectl get pod counter -n neptune          # chờ Running

# Log ra file:
sudo mkdir -p /opt/ckad
kubectl logs counter -n neptune > /opt/ckad/counter.log

# JSONPath — image của mọi pod, mỗi dòng một image:
kubectl get pods -n neptune -o jsonpath='{range .items[*]}{.spec.containers[0].image}{"\n"}{end}' > /opt/ckad/images.txt

# Custom-columns:
kubectl get pods -n neptune -o custom-columns='NAME:.metadata.name,IMAGE:.spec.containers[0].image'
```
@@check
```bash
head -3 /opt/ckad/counter.log
# count 1
# count 2
# count 3

cat /opt/ckad/images.txt
# busybox:1.36
# (kèm image của các pod khác trong neptune nếu có, ví dụ orders-api của lab12)

kubectl get pods -n neptune -o custom-columns='NAME:.metadata.name,IMAGE:.spec.containers[0].image'
# NAME      IMAGE
# counter   busybox:1.36
```
@@traps
- JSONPath không có `range` và `\n` thì mọi image dính trên một dòng, sai định dạng tệp được chấm.
- Thư mục `/opt/ckad` chưa tồn tại thì lệnh redirect thất bại và không có tệp nào được tạo.
