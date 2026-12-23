@@@ cka-ts-logs-01
comp: ts-logs
level: 1
minutes: 3
title: Trích các dòng lỗi từ log của một Pod
context: namespace `shop-logs`
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
refs: ckabook-21
@@task
Pod `order-api` trong namespace `shop-logs` ghi log ra stdout.

Ghi tất cả các dòng log chứa chuỗi `ERROR` (phân biệt chữ hoa, chữ thường) của Pod này vào tệp `/opt/course/8/errors.log`, giữ nguyên nội dung từng dòng và thứ tự.
@@setup
```bash
kubectl create namespace shop-logs
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
kubectl apply -n shop-logs -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: order-api
spec:
  containers:
  - name: api
    image: busybox:1.36
    command:
    - sh
    - -c
    - |
      for i in $(seq 1 30); do
        if [ $((i % 6)) -eq 0 ]; then
          echo "ERROR order=$i payment timeout"
        else
          echo "INFO order=$i accepted error_count=0"
        fi
      done
      sleep infinity
EOF
```
@@solution
Pod chỉ có một container nên không cần `-c`. Lọc bằng `grep` rồi chuyển hướng vào tệp.

```bash
kubectl logs -n shop-logs order-api | grep 'ERROR' > /opt/course/8/errors.log
```
@@check
```bash
wc -l < /opt/course/8/errors.log          # 5
grep -c INFO /opt/course/8/errors.log     # 0
head -n 1 /opt/course/8/errors.log        # ERROR order=6 payment timeout
```
@@traps
- Dùng `grep -i error` sẽ lấy cả các dòng `INFO` có `error_count=0`, tệp kết quả thừa dòng.

@@@ cka-ts-logs-02
comp: ts-logs
level: 2
minutes: 6
title: Pod đứng mãi ở trạng thái Init
context: namespace `inv-boot`
docs: Debug Init Containers | https://kubernetes.io/docs/tasks/debug/debug-application/debug-init-containers/
docs: Init Containers | https://kubernetes.io/docs/concepts/workloads/pods/init-containers/
refs: ckabook-21
@@task
Pod `stock-api` trong namespace `inv-boot` không chuyển sang `Running`.

1. Ghi log của container đang chặn Pod vào tệp `/opt/course/9/init.log`.
2. Dựa vào log, tạo phần phụ thuộc còn thiếu trong cùng namespace (một Pod và một Service trùng tên, image `nginx:1.27-alpine`) để `stock-api` chạy được. Không sửa hay tạo lại `stock-api`.
@@setup
```bash
kubectl create namespace inv-boot
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
kubectl apply -n inv-boot -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: stock-api
spec:
  initContainers:
  - name: wait-config
    image: busybox:1.36
    command:
    - sh
    - -c
    - |
      until wget -q -T 2 -O /dev/null http://stock-config:80; do
        echo "waiting for http://stock-config:80"
        sleep 3
      done
  containers:
  - name: api
    image: nginx:1.27-alpine
EOF
```
@@solution
Trạng thái `Init:0/1` cho biết init container chưa hoàn tất. Lấy tên nó rồi đọc log bằng `-c`.

```bash
kubectl -n inv-boot get pod stock-api
kubectl -n inv-boot get pod stock-api -o jsonpath='{.spec.initContainers[*].name}{"\n"}'
kubectl -n inv-boot logs stock-api -c wait-config > /opt/course/9/init.log
cat /opt/course/9/init.log
```

Log cho thấy Pod đang chờ `http://stock-config:80`. Tạo Pod `stock-config` rồi expose thành Service cùng tên ở cổng 80.

```bash
kubectl -n inv-boot run stock-config --image=nginx:1.27-alpine --port=80
kubectl -n inv-boot expose pod stock-config --port=80
kubectl -n inv-boot wait --for=condition=Ready pod/stock-api --timeout=120s
```
@@check
```bash
grep -c 'stock-config' /opt/course/9/init.log   # lớn hơn 0
kubectl -n inv-boot get svc stock-config        # cổng 80/TCP
kubectl -n inv-boot get pod stock-api           # 1/1 Running
```
@@traps
- `kubectl logs stock-api` không có `-c` sẽ đọc container chính, lúc này chưa khởi động nên chỉ nhận lỗi `PodInitializing`.
- Chỉ tạo Pod mà quên Service: tên `stock-config` không phân giải được trong DNS và init container tiếp tục chờ.

@@@ cka-ts-logs-03
comp: ts-logs
level: 1
minutes: 4
title: Lấy log của lần chạy vừa bị sập
context: namespace `pay-crash`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
@@task
Pod `settle-worker` trong namespace `pay-crash` liên tục khởi động lại.

1. Ghi toàn bộ log của lần chạy **trước đó** (lần đã kết thúc) vào tệp `/opt/course/10/previous.log`.
2. Ghi exit code của lần kết thúc gần nhất (chỉ con số) vào tệp `/opt/course/10/exit-code.txt`.

Không cần sửa cho Pod chạy được.
@@setup
```bash
kubectl create namespace pay-crash
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
kubectl -n pay-crash run settle-worker --image=busybox:1.36 --restart=Always -- \
  sh -c 'echo "boot settle-worker"; sleep 5; echo "FATAL LEDGER_URL is not set"; exit 3'
```
@@solution
`--previous` đọc log của instance container đã chết, là nơi còn thông báo lỗi trọn vẹn.

```bash
kubectl -n pay-crash get pod settle-worker
kubectl -n pay-crash logs settle-worker --previous > /opt/course/10/previous.log
```

Exit code của lần kết thúc trước nằm trong `lastState.terminated`.

```bash
kubectl -n pay-crash get pod settle-worker \
  -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}' \
  > /opt/course/10/exit-code.txt
```
@@check
```bash
cat /opt/course/10/previous.log    # boot settle-worker và FATAL LEDGER_URL is not set
cat /opt/course/10/exit-code.txt   # 3
```
@@traps
- Bỏ `--previous` thì bạn đọc log của instance hiện tại, có thể mới chỉ có dòng `boot settle-worker` mà chưa có dòng lỗi.
- Chạy `--previous` khi container chưa khởi động lại lần nào sẽ báo không tìm thấy container đã kết thúc; chờ `RESTARTS` lớn hơn 0.

@@@ cka-ts-logs-04
comp: ts-logs
level: 2
minutes: 6
title: Gom lỗi 503 từ mọi replica của một Deployment
context: namespace `gw-logs`
docs: kubectl logs | https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
@@task
Deployment `edge-proxy` trong namespace `gw-logs` có 3 replica, các Pod mang nhãn `app=edge-proxy`.

1. Ghi mọi dòng log chứa `status=503` của **tất cả** các Pod, từ đầu log, vào tệp `/opt/course/11/503.log`. Mỗi dòng phải có tiền tố cho biết nó đến từ Pod và container nào.
2. Ghi tổng số dòng tìm được vào tệp `/opt/course/11/count.txt`.
@@setup
```bash
kubectl create namespace gw-logs
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
kubectl -n gw-logs create deployment edge-proxy --image=busybox:1.36 --replicas=3 -- \
  sh -c 'for i in $(seq 1 40); do if [ $((i % 10)) -eq 0 ]; then echo "GET /cart/$i status=503"; else echo "GET /cart/$i status=200"; fi; done; sleep infinity'
kubectl -n gw-logs rollout status deployment edge-proxy
```
@@solution
Chọn Pod bằng `-l` để đọc cả ba cùng lúc và thêm `--prefix`. Khi dùng selector, `kubectl logs` mặc định chỉ trả 10 dòng cuối mỗi container, nên phải đặt `--tail=-1`.

```bash
kubectl -n gw-logs logs -l app=edge-proxy --prefix --tail=-1 \
  | grep 'status=503' > /opt/course/11/503.log
wc -l < /opt/course/11/503.log | tr -d ' ' > /opt/course/11/count.txt
```
@@check
```bash
cat /opt/course/11/count.txt                              # 12
awk '{print $1}' /opt/course/11/503.log | sort | uniq -c  # 3 tiền tố [pod/edge-proxy-…/busybox], mỗi cái 4 dòng
```
@@traps
- Thiếu `--tail=-1` thì mỗi Pod chỉ góp 10 dòng cuối và bạn được 3 dòng lỗi thay vì 12, không có cảnh báo nào.
- `kubectl logs deployment/edge-proxy` chỉ đọc một Pod do kubectl tự chọn, không phải cả ba replica.

@@@ cka-ts-logs-05
comp: ts-logs
level: 2
minutes: 8
title: Đưa log ghi vào tệp ra stdout bằng sidecar
context: namespace `audit-app`
docs: Sidecar Containers | https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
@@task
Ứng dụng trong Deployment `ledger-writer` (namespace `audit-app`) chỉ ghi log vào tệp `/var/log/ledger/app.log` bên trong container, nên `kubectl logs` không thấy gì.

Sửa Deployment:

1. Thêm sidecar container tên `log-streamer`, image `busybox:1.36`, khai dưới dạng init container có `restartPolicy: Always`, in nội dung tệp trên ra stdout của nó và tiếp tục theo dõi dòng mới.
2. Dùng volume `emptyDir` tên `ledger-logs` để hai container cùng thấy thư mục `/var/log/ledger`.

Không đổi lệnh và image của container `writer`.
@@setup
```bash
kubectl create namespace audit-app
kubectl apply -n audit-app -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ledger-writer
spec:
  replicas: 1
  selector:
    matchLabels:
      app: ledger-writer
  template:
    metadata:
      labels:
        app: ledger-writer
    spec:
      containers:
      - name: writer
        image: busybox:1.36
        command:
        - sh
        - -c
        - |
          mkdir -p /var/log/ledger
          while true; do
            echo "$(date) entry committed" >> /var/log/ledger/app.log
            sleep 2
          done
EOF
```
@@solution
Thêm container và volume phải sửa YAML, nên mở thẳng Deployment.

```bash
kubectl -n audit-app edit deployment ledger-writer
```

Trong `spec.template.spec`, thêm `initContainers` và `volumes`, rồi thêm `volumeMounts` cho container `writer`. Kết quả phần này như sau.

```yaml
initContainers:
- name: log-streamer
  image: busybox:1.36
  restartPolicy: Always
  command: ["sh", "-c", "tail -n +1 -F /var/log/ledger/app.log"]
  volumeMounts:
  - name: ledger-logs
    mountPath: /var/log/ledger
containers:
- name: writer
  image: busybox:1.36
  command:
  - sh
  - -c
  - |
    mkdir -p /var/log/ledger
    while true; do
      echo "$(date) entry committed" >> /var/log/ledger/app.log
      sleep 2
    done
  volumeMounts:
  - name: ledger-logs
    mountPath: /var/log/ledger
volumes:
- name: ledger-logs
  emptyDir: {}
```

Lưu lại rồi chờ rollout và đọc log của sidecar.

```bash
kubectl -n audit-app rollout status deployment ledger-writer
kubectl -n audit-app logs deployment/ledger-writer -c log-streamer --tail=3
```
@@check
```bash
kubectl -n audit-app get pod -l app=ledger-writer                        # 2/2 Running
kubectl -n audit-app logs deploy/ledger-writer -c log-streamer --tail=3  # các dòng "entry committed"
```
@@traps
- Chỉ mount volume ở sidecar mà quên ở `writer`: hai container dùng hai filesystem khác nhau và sidecar không bao giờ thấy dữ liệu.
- Đặt `log-streamer` trong `initContainers` mà thiếu `restartPolicy: Always`: `tail -F` không kết thúc nên Pod kẹt ở `Init`.
- Dùng `tail -f` thay cho `-F` có thể làm sidecar thoát ngay vì lúc nó khởi động tệp log chưa tồn tại.

@@@ cka-ts-logs-06
comp: ts-logs
level: 3
minutes: 9
title: Tách riêng các dòng stderr của một container
context: namespace `batch-err`, ssh được vào node chạy Pod
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
@@task
Pod `importer` trong namespace `batch-err` ghi cả stdout lẫn stderr, và `kubectl logs` trộn hai luồng với nhau.

Chỉ lấy các dòng thuộc luồng **stderr**, giữ nguyên định dạng như trong tệp log container trên node (có thời gian và tên luồng), rồi ghi vào tệp `/opt/course/13/stderr.log` trên máy bạn đang làm việc.
@@setup
```bash
kubectl create namespace batch-err
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
kubectl -n batch-err run importer --image=busybox:1.36 -- \
  sh -c 'for i in $(seq 1 20); do if [ $((i % 4)) -eq 0 ]; then echo "reject row=$i" >&2; else echo "import row=$i"; fi; done; sleep infinity'
```
@@solution
Container runtime lưu mỗi dòng log trên node theo dạng `<thời gian> <stdout|stderr> <F|P> <nội dung>`. Trước hết tìm node chạy Pod.

```bash
kubectl -n batch-err get pod importer -o wide
```

Trong `/var/log/containers/` có liên kết tên `<pod>_<namespace>_<container>-<id>.log`. Đọc qua `ssh` và lọc theo cột thứ hai; việc ghi tệp diễn ra trên máy đang làm việc. Với `kubectl run`, container mang tên của Pod.

```bash
NODE=$(kubectl -n batch-err get pod importer -o jsonpath='{.spec.nodeName}')
ssh "$NODE" 'sudo cat /var/log/containers/importer_batch-err_importer-*.log' \
  | awk '$2=="stderr"' > /opt/course/13/stderr.log
```

Nếu node là chính máy đang làm việc thì bỏ `ssh` và chạy thẳng `sudo cat`. Với cluster kind, thay `ssh "$NODE"` bằng `docker exec "$NODE" sh -c` và bỏ `sudo`.
@@check
```bash
wc -l < /opt/course/13/stderr.log                     # 5
awk '{print $2}' /opt/course/13/stderr.log | sort -u  # stderr
grep -c 'reject row=' /opt/course/13/stderr.log       # 5
```
@@traps
- `kubectl logs importer 2> stderr.log` chỉ bắt lỗi của chính lệnh `kubectl`; luồng stderr của container đã được trộn vào stdout của lệnh.
- Lọc theo nội dung như `grep reject` cho ra dòng không còn thời gian và tên luồng nếu lấy từ `kubectl logs`, sai định dạng đề yêu cầu.

@@@ cka-ts-logs-07
comp: ts-logs
level: 2
minutes: 7
title: Giới hạn dung lượng log container trên một worker
context: node `worker-1`, ssh sẵn
docs: Logging Architecture | https://kubernetes.io/docs/concepts/cluster-administration/logging/
docs: Kubelet Configuration (v1beta1) | https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/
@@task
Đĩa của node `worker-1` bị đầy vì log container. Cấu hình kubelet trên node này để mỗi tệp log container được xoay vòng khi đạt `20Mi` và giữ tối đa `4` tệp cho mỗi container. Thay đổi phải còn hiệu lực sau khi node khởi động lại.
@@setup
Cần một cluster kubeadm có worker node ssh vào được. Đặt `worker-1` là tên worker của bạn; không cần dựng thêm gì.
@@solution
Việc xoay vòng log do kubelet đảm nhận, cấu hình trong `/var/lib/kubelet/config.yaml`. Vào node, sao lưu rồi sửa tệp.

```bash
ssh worker-1
sudo cp /var/lib/kubelet/config.yaml /root/kubelet-config.yaml.bak
sudo grep -n containerLog /var/lib/kubelet/config.yaml
sudo vi /var/lib/kubelet/config.yaml
```

Thêm hai trường ở cấp ngoài cùng của tệp (nếu đã có thì sửa giá trị).

```yaml
containerLogMaxSize: 20Mi
containerLogMaxFiles: 4
```

Kubelet chỉ đọc lại cấu hình khi khởi động lại. Kiểm trạng thái rồi thoát khỏi node.

```bash
sudo systemctl restart kubelet
sudo systemctl is-active kubelet
exit
```
@@check
```bash
kubectl get node worker-1     # STATUS Ready
kubectl get --raw /api/v1/nodes/worker-1/proxy/configz | grep -o '"containerLogMax[^,}]*'
# "containerLogMaxSize":"20Mi" và "containerLogMaxFiles":4
```
@@traps
- Sửa tệp mà không `systemctl restart kubelet` thì cấu hình đang chạy không đổi và bài bị chấm sai.
- Sai thụt lề hoặc đặt hai trường vào trong khối con làm kubelet không khởi động được hoặc bỏ qua giá trị; node có thể chuyển sang `NotReady`.
