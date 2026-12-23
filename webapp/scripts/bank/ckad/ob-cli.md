@@@ ckad-ob-cli-01
comp: ob-cli
level: 1
minutes: 3
title: Tìm Pod đang dùng nhiều CPU nhất trong một namespace
context: namespace `media-12`, cluster đã có metrics-server
docs: Tools for Monitoring Resources | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-usage-monitoring/
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
refs: ckadbook-15
@@task
Một Pod trong namespace `media-12` đang ngốn CPU bất thường. Ghi **tên Pod** dùng nhiều CPU nhất vào `/opt/course/12/top-cpu.txt`. Tệp chỉ chứa tên Pod.
@@setup
Cluster cần có metrics-server (minikube: `minikube addons enable metrics-server`). Sau khi chạy khối dưới, đợi khoảng một phút để có số liệu.

```bash
kubectl create namespace media-12
kubectl -n media-12 create deployment ingest --image=nginx:1.27-alpine
kubectl -n media-12 create deployment notify --image=nginx:1.27-alpine
kubectl -n media-12 create deployment render --image=busybox:1.36 -- sh -c 'while true; do :; done'
kubectl -n media-12 set resources deployment render --limits=cpu=300m --requests=cpu=50m
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
```
@@solution
`kubectl top pod` sắp xếp được theo CPU, dòng đầu tiên là Pod cần tìm. Bỏ dòng tiêu đề rồi lấy cột tên.

```bash
kubectl -n media-12 top pod --sort-by=cpu
kubectl -n media-12 top pod --sort-by=cpu --no-headers | head -1 | awk '{print $1}' > /opt/course/12/top-cpu.txt
```
@@check
```bash
cat /opt/course/12/top-cpu.txt        # một dòng, tên Pod bắt đầu bằng render-
kubectl -n media-12 top pod --sort-by=cpu   # Pod đó đứng đầu danh sách
```
@@traps
- Quên `--no-headers` thì `head -1` lấy phải dòng tiêu đề và tệp chứa chữ `NAME`.
- Ghi tên Deployment `render` thay vì tên Pod đầy đủ là sai yêu cầu của đề.

@@@ ckad-ob-cli-02
comp: ob-cli
level: 2
minutes: 6
title: Xác định container chiếm nhiều bộ nhớ nhất
context: namespace `analytics-13`, cluster đã có metrics-server
docs: Tools for Monitoring Resources | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-usage-monitoring/
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
refs: ckadbook-15
@@task
Các Pod trong namespace `analytics-13` đều có hai container. Tìm container dùng nhiều memory nhất trong cả namespace và ghi vào `/opt/course/13/top-mem.txt` một dòng theo dạng `<tên-pod> <tên-container>`.
@@setup
Cluster cần có metrics-server. Sau khi chạy khối dưới, đợi khoảng một phút để có số liệu.

```bash
kubectl create namespace analytics-13
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
cat <<'EOF' | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata: {name: etl-orders, namespace: analytics-13}
spec:
  containers:
  - {name: loader, image: "busybox:1.36", command: ["sleep", "86400"]}
  - {name: shipper, image: "busybox:1.36", command: ["sleep", "86400"]}
---
apiVersion: v1
kind: Pod
metadata: {name: etl-clicks, namespace: analytics-13}
spec:
  volumes:
  - name: buffer
    emptyDir: {medium: Memory}
  containers:
  - name: parser
    image: busybox:1.36
    command: ["sh", "-c", "dd if=/dev/zero of=/buffer/blob bs=1M count=120; sleep 86400"]
    volumeMounts:
    - {name: buffer, mountPath: /buffer}
  - {name: exporter, image: "busybox:1.36", command: ["sleep", "86400"]}
EOF
```
@@solution
Thêm `--containers` để thấy số liệu từng container. Kết quả được nhóm theo Pod, nên muốn so sánh mọi container thì sắp xếp lại theo cột memory (cột thứ tư).

```bash
kubectl -n analytics-13 top pod --containers
kubectl -n analytics-13 top pod --containers --no-headers \
  | sort -k4 -nr | head -1 | awk '{print $1, $2}' > /opt/course/13/top-mem.txt
```
@@check
```bash
cat /opt/course/13/top-mem.txt   # etl-clicks parser
kubectl -n analytics-13 top pod --containers
# parser dùng khoảng 120Mi, các container còn lại chỉ vài Mi hoặc ít hơn
```
@@traps
- Không có `--containers` thì chỉ thấy tổng theo Pod và không biết container nào dùng.
- Chỉ lấy dòng đầu của `--sort-by=memory` dễ sai: thứ tự được tính theo Pod trước, container đứng đầu chưa chắc lớn nhất toàn namespace.

@@@ ckad-ob-cli-03
comp: ob-cli
level: 2
minutes: 6
title: Lập báo cáo số lần restart của các Pod
context: namespace `batch-14`
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
docs: JSONPath Support | https://kubernetes.io/docs/reference/kubectl/jsonpath/
refs: ckadbook-15
@@task
Trong namespace `batch-14`, mỗi Pod có một container.

1. Ghi vào `/opt/course/14/restarts.txt` danh sách Pod, sắp theo số lần restart **tăng dần**, mỗi dòng gồm tên Pod và số lần restart, không có dòng tiêu đề.
2. Ghi tên Pod restart nhiều nhất vào `/opt/course/14/worst.txt`.
@@setup
Sau khi chạy khối dưới, đợi khoảng hai phút cho số lần restart dừng tăng.

```bash
kubectl create namespace batch-14
sudo mkdir -p /opt/course/14 && sudo chown "$USER" /opt/course/14
for item in gateway:0 mailer:1 thumbnailer:2 indexer:3; do
cat <<EOF | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata: {name: ${item%:*}, namespace: batch-14}
spec:
  volumes:
  - {name: state, emptyDir: {}}
  containers:
  - name: app
    image: busybox:1.36
    env:
    - {name: FAILS, value: "${item#*:}"}
    command: ["sh", "-c", "n=\$(cat /state/n 2>/dev/null || echo 0); if [ \$n -lt \$FAILS ]; then echo \$((n+1)) > /state/n; exit 1; fi; sleep 86400"]
    volumeMounts:
    - {name: state, mountPath: /state}
EOF
done
```
@@solution
Số restart nằm ở `.status.containerStatuses[0].restartCount`. Dùng chính đường dẫn đó cho `--sort-by` và cho một cột trong `custom-columns`.

```bash
kubectl -n batch-14 get pods --no-headers \
  --sort-by='.status.containerStatuses[0].restartCount' \
  -o custom-columns='NAME:.metadata.name,RESTARTS:.status.containerStatuses[0].restartCount' \
  > /opt/course/14/restarts.txt
tail -1 /opt/course/14/restarts.txt | awk '{print $1}' > /opt/course/14/worst.txt
```
@@check
```bash
cat /opt/course/14/restarts.txt   # gateway 0, mailer 1, thumbnailer 2, indexer 3 theo đúng thứ tự
cat /opt/course/14/worst.txt      # indexer
```
@@traps
- `--sort-by` luôn sắp tăng dần, nên Pod restart nhiều nhất nằm ở dòng cuối chứ không phải dòng đầu.
- Không đặt dấu nháy quanh đường dẫn có `[0]` thì zsh coi đó là mẫu tên tệp và báo lỗi trước khi lệnh chạy.

@@@ ckad-ob-cli-04
comp: ob-cli
level: 1
minutes: 4
title: Lọc các event cảnh báo để tìm Pod có vấn đề
context: namespace `ops-15`
docs: kubectl Quick Reference | https://kubernetes.io/docs/reference/kubectl/quick-reference/
docs: Debug Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
refs: ckadbook-15
@@task
Có Pod trong namespace `ops-15` đang gặp vấn đề.

1. Ghi tất cả event loại `Warning` của namespace, sắp theo thời điểm tạo, vào `/opt/course/15/warnings.txt`.
2. Ghi tên Pod bị cảnh báo vào `/opt/course/15/pod.txt` và giá trị `REASON` của cảnh báo đó vào `/opt/course/15/reason.txt`.

Không cần sửa Pod.
@@setup
```bash
kubectl create namespace ops-15
sudo mkdir -p /opt/course/15 && sudo chown "$USER" /opt/course/15
kubectl -n ops-15 run status-page --image=nginx:1.27-alpine
kubectl -n ops-15 run audit-shipper --image=busybox:1.36 -- sleep 86400
kubectl -n ops-15 run report-runner --image=nginx:1.27-alpine \
  --overrides='{"spec":{"nodeSelector":{"disktype":"nvme-ops"}}}'
```
@@solution
Lọc event ngay ở phía server bằng `--field-selector type=Warning`, không cần `describe` từng Pod.

```bash
kubectl -n ops-15 get events --field-selector type=Warning \
  --sort-by=.metadata.creationTimestamp > /opt/course/15/warnings.txt
cat /opt/course/15/warnings.txt
```

Cột `OBJECT` cho biết Pod, cột `REASON` cho biết loại lỗi: ở đây Pod không được lập lịch vì không node nào khớp `nodeSelector`.

```bash
echo report-runner > /opt/course/15/pod.txt
echo FailedScheduling > /opt/course/15/reason.txt
```
@@check
```bash
cat /opt/course/15/warnings.txt   # chỉ có dòng loại Warning, OBJECT là pod/report-runner
cat /opt/course/15/pod.txt        # report-runner
cat /opt/course/15/reason.txt     # FailedScheduling
```
@@traps
- `kubectl get events` không sắp theo thời gian một cách đảm bảo; thiếu `--sort-by` là thiếu yêu cầu của đề.
- Event chỉ được giữ trong thời gian ngắn (mặc định khoảng một giờ), nên với cluster tập hãy làm ngay sau khi dựng.

@@@ ckad-ob-cli-05
comp: ob-cli
level: 3
minutes: 9
title: Truy ra Deployment batch ngốn CPU nhất trên toàn cluster
context: mọi namespace, cluster đã có metrics-server
docs: Tools for Monitoring Resources | https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-usage-monitoring/
docs: Owners and Dependents | https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
refs: ckadbook-15, ckadbook-10
@@task
Node đang quá tải vì các tác vụ nền. Trong số các Pod có label `tier=batch` ở **mọi namespace**:

1. Tìm Pod đang dùng nhiều CPU nhất và xác định Deployment quản lý nó.
2. Ghi vào `/opt/course/16/culprit.txt` một dòng dạng `<namespace>/<tên-deployment>`.
3. Scale Deployment đó về 0. Không thay đổi workload nào khác.
@@setup
Cluster cần có metrics-server. Sau khi chạy khối dưới, đợi khoảng một phút để có số liệu.

```bash
sudo mkdir -p /opt/course/16 && sudo chown "$USER" /opt/course/16
kubectl create namespace studio-16
kubectl create namespace office-16
mk() { # namespace tên tier giới-hạn-cpu lệnh
cat <<EOF | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata: {name: $2, namespace: $1}
spec:
  selector:
    matchLabels: {app: $2}
  template:
    metadata:
      labels: {app: $2, tier: $3}
    spec:
      containers:
      - name: main
        image: busybox:1.36
        command: ["sh", "-c", "$5"]
        resources:
          requests: {cpu: 10m}
          limits: {cpu: $4}
EOF
}
mk studio-16 video-encoder batch 300m "while true; do :; done"
mk office-16 report-builder batch 50m "while true; do :; done"
mk office-16 mail-sender batch 100m "sleep 86400"
mk office-16 search-api frontend 500m "while true; do :; done"
```
@@solution
`top pod -A -l` lọc theo label trên mọi namespace; nhờ đó Pod ngốn CPU nhưng không thuộc nhóm batch bị loại.

```bash
kubectl top pod -A -l tier=batch --sort-by=cpu
```

Pod do ReplicaSet sở hữu, ReplicaSet do Deployment sở hữu. Lần theo `ownerReferences` để lấy đúng tên.

```bash
read -r NS POD _ < <(kubectl top pod -A -l tier=batch --sort-by=cpu --no-headers | head -1)
RS=$(kubectl -n "$NS" get pod "$POD" -o jsonpath='{.metadata.ownerReferences[0].name}')
DEP=$(kubectl -n "$NS" get rs "$RS" -o jsonpath='{.metadata.ownerReferences[0].name}')
echo "$NS/$DEP" > /opt/course/16/culprit.txt
kubectl -n "$NS" scale deployment "$DEP" --replicas=0
```
@@check
```bash
cat /opt/course/16/culprit.txt   # studio-16/video-encoder
kubectl -n studio-16 get deployment video-encoder   # READY 0/0
kubectl -n office-16 get deployments   # report-builder, mail-sender, search-api vẫn 1/1
```
@@traps
- Quên `-l tier=batch` thì Pod đứng đầu là `search-api`, một dịch vụ frontend không được phép đụng tới.
- Xoá Pod thay vì scale Deployment thì ReplicaSet tạo ngay Pod mới và CPU lại bị chiếm.
- Quên `-A` thì chỉ xem namespace hiện tại và bỏ sót thủ phạm ở namespace khác.
