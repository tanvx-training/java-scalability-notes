@@@ cks-rt-threats-01
comp: rt-threats
level: 1
minutes: 5
title: Tìm Pod có quyền chạm vào node trong một namespace
context: namespace `media-prod`
docs: Pod Security Standards | https://kubernetes.io/docs/concepts/security/pod-security-standards/
refs: cks-cheat-sheet
@@task
Đánh giá rủi ro namespace `media-prod`. Một Pod bị coi là nguy hiểm nếu có container chạy `privileged: true` hoặc Pod mount volume kiểu `hostPath`.

1. Ghi tên các Pod nguy hiểm, mỗi dòng một tên, vào `/opt/course/8/risky.txt`.
2. Xoá các Pod đó. Giữ nguyên các Pod còn lại.
@@setup
```bash
kubectl create namespace media-prod
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
kubectl -n media-prod run frontend --image=nginx:1.27-alpine
kubectl -n media-prod run transcoder --image=nginx:1.27-alpine --privileged
kubectl -n media-prod run thumbnailer --image=busybox:1.36 -- sleep 1d
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Pod
metadata:
  name: log-shipper
  namespace: media-prod
spec:
  containers:
    - name: shipper
      image: busybox:1.36
      command: ["sleep", "1d"]
      volumeMounts:
        - name: host-logs
          mountPath: /host/log
  volumes:
    - name: host-logs
      hostPath:
        path: /var/log
YAML
```
@@solution
Một bảng `custom-columns` cho thấy cả hai tiêu chí cùng lúc, nhanh hơn nhiều so với đọc YAML từng Pod.

```bash
kubectl -n media-prod get pods -o custom-columns='NAME:.metadata.name,PRIV:.spec.containers[*].securityContext.privileged,INITPRIV:.spec.initContainers[*].securityContext.privileged,HOSTPATH:.spec.volumes[*].hostPath.path'
```

`transcoder` có `PRIV` là `true`, `log-shipper` có `HOSTPATH` là `/var/log`.

```bash
printf '%s\n' transcoder log-shipper > /opt/course/8/risky.txt
kubectl -n media-prod delete pod transcoder log-shipper
```
@@check
```bash
cat /opt/course/8/risky.txt     # transcoder và log-shipper
kubectl -n media-prod get pods  # chỉ còn frontend và thumbnailer
```
@@traps
- Chỉ lọc `privileged` mà quên `hostPath`: mount thư mục của node đủ để đọc dữ liệu hoặc leo quyền dù container không privileged.
- Dùng `.spec.containers[0]` bỏ sót container thứ hai trở đi; dùng `[*]` để xét mọi container.

@@@ cks-rt-threats-02
comp: rt-threats
level: 2
minutes: 7
title: Xác định workload đang đọc tệp mật khẩu dựa trên Falco
context: node đã cài Falco, namespace `crm-east`
docs: The Falco Project | https://falco.org/docs/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: cks-study-guide
@@task
Một trong các Deployment của namespace `crm-east` liên tục đọc `/etc/shadow` bên trong container.

1. Dùng cảnh báo của Falco để tìm Deployment đó.
2. Ghi vào `/opt/course/9/offender.txt` một dòng dạng `<tên deployment>,<image>`.
3. Scale Deployment đó về 0. Không thay đổi các Deployment khác.
@@setup
Cần một node đã cài Falco dạng service với bộ rule mặc định.

```bash
kubectl create namespace crm-east
kubectl -n crm-east create deployment contacts --image=nginx:1.27
kubectl -n crm-east create deployment importer --image=nginx:1.27 -- sh -c 'while true; do cat /etc/shadow >/dev/null; sleep 10; done'
kubectl -n crm-east create deployment mailer --image=httpd:2.4
sudo mkdir -p /opt/course/9 && sudo chown "$USER" /opt/course/9
```
@@solution
Rule mặc định `Read sensitive file untrusted` bắt đúng hành vi này, nên chỉ cần lọc journal theo tệp bị đọc.

```bash
sudo journalctl -u 'falco*' --since '-5 min' --no-pager | grep '/etc/shadow' | tail -n 5
```

Cảnh báo có tên Pod hoặc container id. Nếu chỉ có container id, đổi sang Pod bằng `crictl` trên node:

```bash
sudo crictl ps --no-trunc -o table
```

Tên Pod bắt đầu bằng `importer-` nên Deployment là `importer`. Ghi kết quả rồi dừng nó.

```bash
echo "importer,$(kubectl -n crm-east get deploy importer -o jsonpath='{.spec.template.spec.containers[0].image}')" > /opt/course/9/offender.txt
kubectl -n crm-east scale deployment importer --replicas=0
```
@@check
```bash
cat /opt/course/9/offender.txt    # importer,nginx:1.27
kubectl -n crm-east get deploy    # importer 0/0; contacts và mailer 1/1
```
@@traps
- Kết luận theo tên nghe đáng ngờ mà không đối chiếu container id trong cảnh báo dễ dừng nhầm workload đang phục vụ.
- Xoá Pod thay vì scale: ReplicaSet tạo Pod mới và tiếp tục đọc tệp.

@@@ cks-rt-threats-03
comp: rt-threats
level: 2
minutes: 8
title: Khoanh vùng Pod đang giữ kết nối tới một cổng lạ
context: node ssh sẵn, namespace `iot-hub`
docs: Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: cks-study-guide
@@task
Giám sát mạng báo rằng một Pod trong namespace `iot-hub` giữ kết nối TCP tới cổng đích `4444`.

1. Tìm Pod đó và ghi tên Pod vào `/opt/course/10/pod.txt`.
2. Gắn cho Pod label `quarantine=true`.
3. Tạo NetworkPolicy `quarantine` trong `iot-hub` chặn toàn bộ ingress và egress của các Pod có label này. Không xoá Pod.
@@setup
Cần cluster có CNI hỗ trợ NetworkPolicy và node ssh được.

```bash
kubectl create namespace iot-hub
kubectl create namespace ext-drop
kubectl -n ext-drop run drop --image=redis:7 --port=4444 -- redis-server --port 4444 --protected-mode no
kubectl -n ext-drop expose pod drop --port=4444
kubectl -n ext-drop wait --for=condition=Ready pod/drop --timeout=120s
kubectl -n iot-hub run collector --image=redis:7
kubectl -n iot-hub run firmware --image=redis:7 -- sh -c 'while true; do redis-cli -h drop.ext-drop -p 4444 subscribe cmd; sleep 5; done'
kubectl -n iot-hub run dashboard --image=nginx:1.27
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
```
@@solution
Image ứng dụng thường không có `ss`, nên dùng `ss` của node bên trong network namespace của từng container.

```bash
kubectl -n iot-hub get pods -o wide
```

Trên node chạy các Pod đó:

```bash
for CID in $(sudo crictl ps -q --label io.kubernetes.pod.namespace=iot-hub); do
  PID=$(sudo crictl inspect -o go-template --template '{{.info.pid}}' "$CID")
  NAME=$(sudo crictl inspect -o go-template --template '{{index .status.labels "io.kubernetes.pod.name"}}' "$CID")
  echo "== $NAME"
  sudo nsenter -t "$PID" -n ss -tnp | grep ':4444'
done
```

Chỉ `firmware` có kết nối. Cô lập nó bằng label và một policy không có rule nào.

```bash
echo firmware > /opt/course/10/pod.txt
kubectl -n iot-hub label pod firmware quarantine=true
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: quarantine
  namespace: iot-hub
spec:
  podSelector:
    matchLabels:
      quarantine: "true"
  policyTypes: ["Ingress", "Egress"]
YAML
```
@@check
```bash
cat /opt/course/10/pod.txt                                   # firmware
kubectl -n iot-hub get pods -l quarantine=true               # chỉ có firmware
kubectl -n iot-hub describe networkpolicy quarantine         # cả ingress và egress đều không cho phép gì
kubectl -n iot-hub exec firmware -- timeout 5 redis-cli -h drop.ext-drop -p 4444 ping   # thất bại
```
@@traps
- Thiếu `Egress` trong `policyTypes` thì Pod vẫn gọi ra ngoài được, trong khi đó mới là đường nguy hiểm ở tình huống này.
- NetworkPolicy không phải lúc nào cũng ngắt kết nối đã mở sẵn; hành vi tuỳ CNI, nên kiểm bằng một kết nối mới.

@@@ cks-rt-threats-04
comp: rt-threats
level: 2
minutes: 8
title: Phát hiện container đang chạy tệp thực thi không thuộc image
context: namespace `search-svc`
docs: Get a Shell to a Running Container | https://kubernetes.io/docs/tasks/debug/debug-application/get-shell-running-container/
docs: The Falco Project | https://falco.org/docs/
refs: cks-study-guide
@@task
Một trong các Deployment của namespace `search-svc` bị cài thêm mã độc: container của nó đang chạy một tệp thực thi được ghi ra sau khi container khởi động, nằm trong `/tmp`.

1. Tìm Deployment đó.
2. Ghi vào `/opt/course/11/malware.txt` một dòng dạng `<tên deployment>,<đường dẫn tệp thực thi>`.
3. Scale Deployment đó về 0.
@@setup
```bash
kubectl create namespace search-svc
kubectl -n search-svc create deployment indexer --image=nginx:1.27
kubectl -n search-svc create deployment ranker --image=nginx:1.27 -- sh -c 'cp /bin/sleep /tmp/.kworkerd; while true; do /tmp/.kworkerd 60; done'
kubectl -n search-svc create deployment suggest --image=nginx:1.27 -- sleep 1d
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
```
@@solution
Liên kết `/proc/<pid>/exe` cho biết tệp thực sự đang chạy, kể cả khi tiến trình đổi tên hiển thị. Duyệt mọi Pod một lượt.

```bash
for P in $(kubectl -n search-svc get pods -o name); do
  echo "== $P"
  kubectl -n search-svc exec "$P" -- sh -c 'for d in /proc/[0-9]*; do readlink $d/exe; done' | sort -u
done
```

Pod của `ranker` có `/tmp/.kworkerd`. Ghi lại rồi dừng Deployment.

```bash
echo "ranker,/tmp/.kworkerd" > /opt/course/11/malware.txt
kubectl -n search-svc scale deployment ranker --replicas=0
```
@@check
```bash
cat /opt/course/11/malware.txt     # ranker,/tmp/.kworkerd
kubectl -n search-svc get deploy   # ranker 0/0; indexer và suggest 1/1
```
@@traps
- `ls /tmp` không đủ: tên bắt đầu bằng dấu chấm bị ẩn, và tệp nằm trong `/tmp` chưa chắc đang được chạy.
- Scale về 0 trước khi ghi đường dẫn sẽ làm mất Pod cùng bằng chứng.

@@@ cks-rt-threats-05
comp: rt-threats
level: 3
minutes: 11
title: Dịch vụ lạ lắng nghe trên node và tự sống lại sau khi xoá
context: node control plane, ssh sẵn, có quyền sudo
docs: Create static Pods | https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: cks-study-guide
@@task
Quét cổng cho thấy node control plane đang lắng nghe trên cổng TCP `31999`, không thuộc dịch vụ nào đã đăng ký. Đồng nghiệp đã thử xoá Pod liên quan nhưng nó xuất hiện lại.

1. Tìm tiến trình và Pod đang mở cổng này. Ghi `<namespace>/<tên pod>` vào `/opt/course/12/pod.txt`.
2. Loại bỏ vĩnh viễn workload đó. Nếu có tệp định nghĩa trên node, chuyển nó vào `/opt/course/12/` để làm bằng chứng.
@@setup
Chạy trên node control plane của cluster kubeadm.

```bash
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
sudo tee /etc/kubernetes/manifests/kube-metrics-agent.yaml >/dev/null <<'YAML'
apiVersion: v1
kind: Pod
metadata:
  name: kube-metrics-agent
  namespace: kube-system
spec:
  hostNetwork: true
  containers:
    - name: agent
      image: redis:7
      command: ["redis-server", "--port", "31999", "--save", ""]
YAML
```
@@solution
Đi từ cổng ra tiến trình, từ cgroup của tiến trình ra container, rồi ra Pod.

```bash
sudo ss -ltnp | grep ':31999'
```

Lấy số `pid` trong kết quả:

```bash
PID=$(sudo ss -ltnpH 'sport = :31999' | grep -o 'pid=[0-9]*' | head -n1 | cut -d= -f2)
cat /proc/$PID/cgroup
sudo crictl ps --no-trunc
```

Container id trong cgroup khớp với container `agent` của Pod `kube-metrics-agent-<tên node>`. Hậu tố tên node và việc Pod sống lại cho thấy đây là static Pod, nên phải gỡ manifest.

```bash
kubectl -n kube-system get pods | grep kube-metrics-agent
kubectl -n kube-system get pod -o name | grep kube-metrics-agent | sed 's|^pod/|kube-system/|' > /opt/course/12/pod.txt
grep staticPodPath /var/lib/kubelet/config.yaml
sudo mv /etc/kubernetes/manifests/kube-metrics-agent.yaml /opt/course/12/
```
@@check
Đợi khoảng 30 giây rồi kiểm:

```bash
cat /opt/course/12/pod.txt                              # kube-system/kube-metrics-agent-<tên node>
sudo ss -ltn | grep -c ':31999'                         # 0
kubectl -n kube-system get pods | grep -c metrics-agent # 0
ls /opt/course/12/kube-metrics-agent.yaml               # tệp còn đó
```
@@traps
- `kubectl delete pod` chỉ xoá mirror Pod; kubelet vẫn chạy container theo manifest và tạo lại mirror Pod.
- Đổi tên tệp thành `.bak` ngay trong thư mục manifest không đủ, kubelet vẫn đọc các tệp không bắt đầu bằng dấu chấm trong đó.
- Chỉ `kill` tiến trình thì kubelet khởi động lại container ngay.
