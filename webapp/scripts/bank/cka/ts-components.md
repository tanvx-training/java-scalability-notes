@@@ cka-ts-components-01
comp: ts-components
level: 1
minutes: 4
title: Pod mới đứng Pending và không có Event nào
context: node `cp-1` (control plane), ssh sẵn; namespace `orders-q`
docs: Create static Pods | https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
refs: ckabook-22
@@task
Trong namespace `orders-q`, Pod `intake` (image `nginx:1.27`) đứng ở trạng thái `Pending` và `kubectl describe` không hiện Event nào, dù mọi node đều `Ready`.

Tìm thành phần control plane gây ra việc này và khôi phục nó để Pod `intake` chạy được. Không sửa hay tạo lại Pod `intake`, không gán `nodeName` cho nó.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
sudo mv /etc/kubernetes/manifests/kube-scheduler.yaml /etc/kubernetes/kube-scheduler.yaml
sleep 30
kubectl create namespace orders-q
kubectl -n orders-q run intake --image=nginx:1.27
```
@@solution
`Pending` mà không có Event `FailedScheduling` nghĩa là chưa có scheduler nào xử lý Pod. Kiểm xem Pod `kube-scheduler` có tồn tại không.

```bash
kubectl -n orders-q describe pod intake
kubectl -n kube-system get pods -l tier=control-plane
```

Không có Pod scheduler. Scheduler của kubeadm là static Pod, nên tìm manifest của nó: thư mục kubelet theo dõi là `/etc/kubernetes/manifests/`.

```bash
ls /etc/kubernetes/manifests/
sudo find /etc/kubernetes -name 'kube-scheduler*.yaml'
```

Tệp đang nằm ngoài thư mục đó. Đưa về đúng chỗ, kubelet sẽ tự tạo lại Pod.

```bash
sudo mv /etc/kubernetes/kube-scheduler.yaml /etc/kubernetes/manifests/
kubectl -n kube-system get pods -l component=kube-scheduler -w
```
@@check
```bash
kubectl -n kube-system get pods -l component=kube-scheduler   # 1/1 Running
kubectl -n orders-q get pod intake -o wide                    # Running, có tên node
```
@@traps
- Gán `nodeName` cho Pod làm nó chạy được nhưng scheduler vẫn chết, mọi Pod mới khác vẫn `Pending` và bài không được tính.
- Static Pod không tạo lại được bằng `kubectl apply`; phải đặt manifest vào đúng `staticPodPath` để kubelet đọc.

@@@ cka-ts-components-02
comp: ts-components
level: 1
minutes: 5
title: Scheduler không khởi động được sau khi có người chỉnh manifest
context: node `cp-1` (control plane), ssh sẵn; namespace `billing-q`
docs: kube-scheduler | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-scheduler/
docs: Create static Pods | https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
refs: ckabook-22
@@task
Sau một lần bảo trì, Pod `kube-scheduler` trong `kube-system` không chạy được và Pod `invoice` trong namespace `billing-q` đứng `Pending`.

Sửa lỗi của scheduler để `kube-scheduler` ở trạng thái `Running`, `Ready` và Pod `invoice` được xếp lịch. Không tạo lại Pod `invoice`.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/kube-scheduler.yaml /root/kube-scheduler.yaml.bak
sudo sed -i 's/- kube-scheduler$/- kube-schedulerr/' /etc/kubernetes/manifests/kube-scheduler.yaml
sleep 30
kubectl create namespace billing-q
kubectl -n billing-q run invoice --image=nginx:1.27
```
@@solution
Xem trạng thái và Event của Pod scheduler trước: lỗi khởi động container hiện ngay ở đó.

```bash
kubectl -n kube-system get pods -l component=kube-scheduler
kubectl -n kube-system describe pod -l component=kube-scheduler | tail -n 20
```

Thông báo cho biết không tìm thấy file thực thi `kube-schedulerr`. Sửa phần tử đầu của `command` trong manifest.

```bash
sudo vim /etc/kubernetes/manifests/kube-scheduler.yaml
```

Dòng đầu dưới `command:` phải là:

```yaml
- kube-scheduler
```

Lưu tệp rồi chờ kubelet tạo lại static Pod.

```bash
kubectl -n kube-system get pods -l component=kube-scheduler -w
```
@@check
```bash
kubectl -n kube-system get pods -l component=kube-scheduler   # 1/1 Running
kubectl -n billing-q get pod invoice -o wide                  # Running, có tên node
```
@@traps
- Sao lưu manifest ngay trong `/etc/kubernetes/manifests/` khiến kubelet đọc cả bản sao như một static Pod nữa; hãy để bản sao ở thư mục khác.
- `kubectl edit pod` trên static Pod chỉ đụng tới mirror Pod, không thay đổi được tệp manifest trên node.

@@@ cka-ts-components-03
comp: ts-components
level: 2
minutes: 7
title: Scheduler vẫn có Pod nhưng workload mới không được xếp lịch
context: node `cp-1` (control plane), ssh sẵn; namespace `depot-q`
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
docs: PKI certificates and requirements | https://kubernetes.io/docs/setup/best-practices/certificates/
refs: ckabook-22
@@task
Các Pod mới trong cluster đứng `Pending`, ví dụ Pod `loader` trong namespace `depot-q`. Manifest của `kube-scheduler` không bị ai sửa.

Tìm nguyên nhân, sửa sao cho scheduler làm việc trở lại và Pod `loader` chuyển sang `Running`.
@@setup
Cần cluster dựng bằng kubeadm, API server nghe cổng 6443; chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/scheduler.conf /root/scheduler.conf.bak
sudo sed -i 's#\(server: https://.*\):6443#\1:6444#' /etc/kubernetes/scheduler.conf
sudo mv /etc/kubernetes/manifests/kube-scheduler.yaml /root/kube-scheduler.yaml
sleep 30
sudo mv /root/kube-scheduler.yaml /etc/kubernetes/manifests/
sleep 30
kubectl create namespace depot-q
kubectl -n depot-q run loader --image=nginx:1.27
```
@@solution
Manifest không đổi thì nhìn log của scheduler: nó cho biết scheduler đang gặp khó khăn gì khi làm việc.

```bash
kubectl -n kube-system get pods -l component=kube-scheduler
kubectl -n kube-system logs -l component=kube-scheduler --tail=20
```

Log báo `connection refused` khi gọi API server ở cổng `6444`. Scheduler lấy địa chỉ đó từ kubeconfig riêng của nó. So với `admin.conf`, rồi sửa cổng.

```bash
sudo grep server: /etc/kubernetes/admin.conf /etc/kubernetes/scheduler.conf
sudo sed -i 's#\(server: https://.*\):6444#\1:6443#' /etc/kubernetes/scheduler.conf
```

Sửa kubeconfig không làm kubelet tạo lại container, nên phải tự khởi động lại static Pod bằng cách rút manifest ra rồi đưa vào.

```bash
sudo mv /etc/kubernetes/manifests/kube-scheduler.yaml /root/
sleep 30
sudo mv /root/kube-scheduler.yaml /etc/kubernetes/manifests/
```
@@check
```bash
sudo grep server: /etc/kubernetes/scheduler.conf              # cổng 6443
kubectl -n kube-system get pods -l component=kube-scheduler   # 1/1 Running
kubectl -n depot-q get pod loader                             # Running
```
@@traps
- Sửa `scheduler.conf` xong mà không khởi động lại scheduler thì tiến trình vẫn có thể dùng địa chỉ cũ đã đọc lúc khởi động.
- Chép `admin.conf` đè lên `scheduler.conf` làm scheduler chạy bằng quyền quản trị cluster; chỉ sửa đúng trường sai.

@@@ cka-ts-components-04
comp: ts-components
level: 2
minutes: 6
title: Scale Deployment nhưng số Pod không thay đổi
context: node `cp-1` (control plane), ssh sẵn; namespace `media-q`
docs: kube-controller-manager | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
refs: ckabook-22
@@task
Đội media đã scale Deployment `encoder` trong namespace `media-q` lên 3 replica nhưng vẫn chỉ có 1 Pod, `READY` hiện `1/3`.

Tìm thành phần control plane bị lỗi, sửa nó và xác nhận `encoder` đạt 3 replica sẵn sàng.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
kubectl create namespace media-q
kubectl -n media-q create deployment encoder --image=nginx:1.27
kubectl -n media-q rollout status deployment encoder
sudo cp /etc/kubernetes/manifests/kube-controller-manager.yaml /root/kube-controller-manager.yaml.bak
sudo sed -i 's#- --kubeconfig=/etc/kubernetes/controller-manager.conf#- --kubeconfig=/etc/kubernetes/controller-manager.cfg#' /etc/kubernetes/manifests/kube-controller-manager.yaml
sleep 30
kubectl -n media-q scale deployment encoder --replicas=3
```
@@solution
Việc biến số replica mong muốn thành Pod là của controller-manager, nên kiểm Pod của nó và log của container đã thoát.

```bash
kubectl -n media-q get deployment,replicaset,pods
kubectl -n kube-system get pods -l component=kube-controller-manager
kubectl -n kube-system logs -l component=kube-controller-manager --tail=20
```

Log báo không mở được `/etc/kubernetes/controller-manager.cfg`. Đối chiếu với tệp thật có trên node.

```bash
ls /etc/kubernetes/*.conf
sudo sed -i 's#- --kubeconfig=/etc/kubernetes/controller-manager.cfg#- --kubeconfig=/etc/kubernetes/controller-manager.conf#' /etc/kubernetes/manifests/kube-controller-manager.yaml
kubectl -n media-q rollout status deployment encoder
```
@@check
```bash
kubectl -n kube-system get pods -l component=kube-controller-manager   # 1/1 Running
kubectl -n media-q get deployment encoder                              # READY 3/3
```
@@traps
- Tạo tay thêm hai Pod cùng nhãn không sửa được gì: controller-manager vẫn chết và các controller khác của cluster vẫn ngừng.
- Manifest còn có `--authentication-kubeconfig` và `--authorization-kubeconfig`; sửa nhầm các dòng này thì lỗi ở `--kubeconfig` vẫn nguyên.

@@@ cka-ts-components-05
comp: ts-components
level: 2
minutes: 8
title: Deployment mới không sinh ra Pod nào dù control plane đều Running
context: node `cp-1` (control plane), ssh sẵn; namespace `catalog-q`
docs: kube-controller-manager | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/
refs: ckabook-22
@@task
Deployment `indexer` trong namespace `catalog-q` yêu cầu 2 replica nhưng không có ReplicaSet và không có Pod nào. Các Pod trong `kube-system` đều `Running`.

Sửa cấu hình control plane để Deployment `indexer` có đủ 2 Pod sẵn sàng. Không xoá hay tạo lại Deployment.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/kube-controller-manager.yaml /root/kube-controller-manager.yaml.bak
sudo sed -i 's/- --controllers=.*/&,-deployment-controller/' /etc/kubernetes/manifests/kube-controller-manager.yaml
sleep 40
kubectl create namespace catalog-q
kubectl -n catalog-q create deployment indexer --image=nginx:1.27 --replicas=2
```
@@solution
Deployment không có cả ReplicaSet nghĩa là controller của Deployment không hoạt động. Xác nhận rồi xem cờ của controller-manager.

```bash
kubectl -n catalog-q describe deployment indexer
kubectl -n catalog-q get replicaset
sudo grep -n -- '--controllers' /etc/kubernetes/manifests/kube-controller-manager.yaml
```

Trong `--controllers`, dấu `-` trước tên nghĩa là tắt controller đó. Ở đây `-deployment-controller` tắt đúng controller đang cần.

```bash
sudo vim /etc/kubernetes/manifests/kube-controller-manager.yaml
```

Sửa dòng cờ về giá trị mặc định của kubeadm:

```yaml
- --controllers=*,bootstrapsigner,tokencleaner
```

```bash
kubectl -n kube-system get pods -l component=kube-controller-manager -w
kubectl -n catalog-q rollout status deployment indexer
```
@@check
```bash
kubectl -n catalog-q get replicaset            # có 1 ReplicaSet, DESIRED 2
kubectl -n catalog-q get deployment indexer    # READY 2/2
```
@@traps
- Pod controller-manager `Running` không có nghĩa mọi controller bên trong đều chạy; phải đọc cờ `--controllers`.
- Xoá cả `bootstrapsigner` và `tokencleaner` khỏi cờ sẽ tắt hai controller mà `kubeadm join` bằng token cần tới.

@@@ cka-ts-components-06
comp: ts-components
level: 2
minutes: 8
title: kubectl báo connection refused trên toàn cluster
context: node `cp-1` (control plane), ssh sẵn
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
docs: kube-apiserver | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/
refs: ckabook-22
@@task
Mọi lệnh `kubectl` đều trả lỗi kết nối tới API server ở cổng 6443. etcd được cho là vẫn khoẻ.

Khôi phục API server, rồi ghi tên cờ bị cấu hình sai (chỉ tên cờ, dạng `--ten-co`) vào `/opt/course/6/flag.txt`.
@@setup
Cần cluster dựng bằng kubeadm với etcd chạy cùng node; chạy trên node control plane.

```bash
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i 's#--etcd-servers=https://127.0.0.1:2379#--etcd-servers=https://127.0.0.1:2381#' /etc/kubernetes/manifests/kube-apiserver.yaml
```
@@solution
Khi API server chết thì `kubectl logs` không dùng được; đọc container trực tiếp qua `crictl`. Container có thể vừa thoát nên cần `-a`.

```bash
sudo crictl ps -a --name kube-apiserver
sudo crictl logs $(sudo crictl ps -a --name kube-apiserver -q | head -n 1) 2>&1 | tail -n 20
```

Log cho thấy không kết nối được etcd ở `127.0.0.1:2381`. Đối chiếu với cổng client mà etcd thực sự nghe.

```bash
sudo grep listen-client-urls /etc/kubernetes/manifests/etcd.yaml   # cổng 2379
sudo grep etcd-servers /etc/kubernetes/manifests/kube-apiserver.yaml
sudo sed -i 's#--etcd-servers=https://127.0.0.1:2381#--etcd-servers=https://127.0.0.1:2379#' /etc/kubernetes/manifests/kube-apiserver.yaml
echo '--etcd-servers' > /opt/course/6/flag.txt
```

Chờ kubelet tạo lại container, thường mất dưới một phút.

```bash
sudo crictl ps --name kube-apiserver
```
@@check
```bash
kubectl get --raw='/readyz'      # ok
kubectl get nodes                # liệt kê được node
cat /opt/course/6/flag.txt       # --etcd-servers
```
@@traps
- Cổng 2381 là cổng metrics mặc định của etcd do kubeadm cấu hình, không phải cổng client; API server phải trỏ tới 2379.
- Sửa manifest xong gọi `kubectl` ngay sẽ vẫn lỗi; API server cần vài chục giây, đừng sửa thêm khi chưa xem `crictl ps`.

@@@ cka-ts-components-07
comp: ts-components
level: 3
minutes: 10
title: API server biến mất, không còn cả container để đọc log
context: node `cp-1` (control plane), ssh sẵn
docs: Create static Pods | https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
refs: ckabook-22
@@task
Sau khi một đồng nghiệp chỉnh cấu hình control plane, `kubectl` không kết nối được nữa và `crictl ps` không thấy container `kube-apiserver` nào đang chạy.

Khôi phục API server và giữ nguyên các cờ đang có trong cấu hình của nó.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane. Bản sao tốt để ở `/root`, chỉ dùng khi bí.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i 's/^  - command:$/  - command/' /etc/kubernetes/manifests/kube-apiserver.yaml
```
@@solution
Không có container mới nào được tạo thì lỗi nằm trước bước chạy container: kubelet không đọc được manifest. Nơi ghi lại chuyện đó là log của kubelet.

```bash
sudo crictl ps -a --name kube-apiserver
sudo journalctl -u kubelet --since '10 min ago' --no-pager | grep -i 'kube-apiserver.yaml' | tail -n 5
```

Log báo không phân tích được tệp `/etc/kubernetes/manifests/kube-apiserver.yaml`. Sao lưu ra ngoài thư mục manifests rồi mở tệp, xem phần đầu của `containers`.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.broken
sudo head -n 25 /etc/kubernetes/manifests/kube-apiserver.yaml
sudo vim /etc/kubernetes/manifests/kube-apiserver.yaml
```

Dòng `- command` thiếu dấu hai chấm. Đoạn đúng có dạng:

```yaml
spec:
  containers:
  - command:
    - kube-apiserver
    # các cờ giữ nguyên
```

Chờ kubelet tạo lại static Pod.

```bash
sudo crictl ps --name kube-apiserver
```
@@check
```bash
kubectl get --raw='/readyz'                                  # ok
kubectl -n kube-system get pods -l component=kube-apiserver  # 1/1 Running
```
@@traps
- Chỉ tìm trong `crictl logs` sẽ không thấy gì: khi manifest hỏng cú pháp, nguyên nhân chỉ nằm trong log của kubelet.
- Để tệp sao lưu `.yaml.broken` hay `.bak` trong `/etc/kubernetes/manifests/` khiến kubelet đọc luôn nó và gây thêm lỗi khó hiểu.

@@@ cka-ts-components-08
comp: ts-components
level: 3
minutes: 10
title: API server cứ vài phút lại khởi động lại
context: node `cp-1` (control plane), ssh sẵn
docs: Configure Liveness, Readiness and Startup Probes | https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
docs: Kubernetes API health endpoints | https://kubernetes.io/docs/reference/using-api/health-checks/
refs: ckabook-22
@@task
Người dùng báo `kubectl` thỉnh thoảng mất kết nối. Pod `kube-apiserver` không bao giờ đạt `1/1` và số lần restart tăng đều sau mỗi vài phút.

Tìm nguyên nhân và sửa để API server ở trạng thái `Ready` ổn định, không còn restart. Không được xoá bỏ probe nào.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i 's#path: /livez$#path: /livez-check#' /etc/kubernetes/manifests/kube-apiserver.yaml
```
@@solution
Container chạy rồi bị giết theo chu kỳ thường là do probe. Lúc API server còn trả lời, đọc Event của Pod; nếu đang mất kết nối thì chờ một chút.

```bash
kubectl -n kube-system get pods -l component=kube-apiserver
kubectl -n kube-system describe pod -l component=kube-apiserver | grep -iE 'probe|Unhealthy|Killing'
```

Event cho thấy startup probe thất bại với mã HTTP lỗi. Xem đường dẫn mà các probe đang gọi.

```bash
sudo grep -n -A8 -E 'livenessProbe|readinessProbe|startupProbe' /etc/kubernetes/manifests/kube-apiserver.yaml
```

`startupProbe` và `livenessProbe` gọi `/livez-check`, một đường dẫn không phải endpoint sức khoẻ. Endpoint đúng là `/livez`; `readinessProbe` vẫn dùng `/readyz`.

```bash
sudo sed -i 's#path: /livez-check$#path: /livez#' /etc/kubernetes/manifests/kube-apiserver.yaml
kubectl -n kube-system get pods -l component=kube-apiserver -w
```
@@check
```bash
sudo grep 'path:' /etc/kubernetes/manifests/kube-apiserver.yaml   # probe dùng /livez và /readyz
kubectl -n kube-system get pods -l component=kube-apiserver       # 1/1 Running; sau 5 phút RESTARTS không tăng
```
@@traps
- Thấy `kubectl` chạy được ngay sau khi container khởi động rồi kết luận đã xong: lỗi probe chỉ giết container sau vài phút.
- Chỉ sửa `livenessProbe` mà bỏ sót `startupProbe` thì container vẫn bị giết, vì liveness chưa chạy chừng nào startup chưa đạt.

@@@ cka-ts-components-09
comp: ts-components
level: 3
minutes: 12
title: Cả API server liên tục thoát, cluster không dùng được
context: node `cp-1` (control plane, etcd stacked), ssh sẵn
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: ckabook-22, ckabook-05
@@task
`kubectl` không kết nối được. Trên node control plane, container `kube-apiserver` khởi động rồi thoát liên tục.

Tìm thành phần là nguyên nhân gốc và sửa để cluster hoạt động lại. Không khôi phục etcd từ snapshot và không xoá dữ liệu etcd.
@@setup
Cần cluster dựng bằng kubeadm với etcd chạy cùng node; chạy trên node control plane.

```bash
sudo cp /etc/kubernetes/manifests/etcd.yaml /root/etcd.yaml.bak
sudo sed -i 's#--cert-file=/etc/kubernetes/pki/etcd/server.crt#--cert-file=/etc/kubernetes/pki/etcd/server-tls.crt#' /etc/kubernetes/manifests/etcd.yaml
```
@@solution
Bắt đầu từ log của API server, rồi lần theo thứ nó phụ thuộc.

```bash
sudo crictl ps -a
sudo crictl logs $(sudo crictl ps -a --name kube-apiserver -q | head -n 1) 2>&1 | tail -n 10
```

API server không kết nối được `127.0.0.1:2379`, nên nguyên nhân nằm ở etcd. Đọc log container etcd.

```bash
sudo crictl logs $(sudo crictl ps -a --name etcd -q | head -n 1) 2>&1 | tail -n 10
```

etcd không mở được `/etc/kubernetes/pki/etcd/server-tls.crt`. Xem tên tệp chứng chỉ thật rồi sửa cờ `--cert-file`.

```bash
sudo ls /etc/kubernetes/pki/etcd/
sudo sed -i 's#--cert-file=/etc/kubernetes/pki/etcd/server-tls.crt#--cert-file=/etc/kubernetes/pki/etcd/server.crt#' /etc/kubernetes/manifests/etcd.yaml
```

etcd chạy lại trước, API server sẽ tự hồi phục ở lần khởi động kế tiếp; nếu đang trong thời gian back-off thì chờ thêm vài phút.

```bash
sudo crictl ps --name etcd
sudo crictl ps --name kube-apiserver
```
@@check
```bash
kubectl get --raw='/readyz'                                              # ok
kubectl -n kube-system get pods -l tier=control-plane                    # etcd và kube-apiserver đều 1/1 Running
```
@@traps
- Sửa cấu hình API server vì thấy nó crash trong khi lỗi nằm ở etcd: log `connection refused` tới 2379 là dấu hiệu phải xem etcd.
- Dùng `server.crt` cho `--peer-cert-file` hoặc `peer.crt` cho `--cert-file` làm hỏng thêm TLS; mỗi cờ có cặp chứng chỉ riêng.

@@@ cka-ts-components-10
comp: ts-components
level: 2
minutes: 8
title: kubectl logs và exec bị từ chối trong khi Pod vẫn Running
context: node `cp-1` (control plane), ssh sẵn; namespace `audit-q`
docs: PKI certificates and requirements | https://kubernetes.io/docs/setup/best-practices/certificates/
docs: Kubelet authentication and authorization | https://kubernetes.io/docs/reference/access-authn-authz/kubelet-authn-authz/
refs: ckabook-22
@@task
Trong namespace `audit-q`, Pod `collector` đang `Running` nhưng `kubectl logs` và `kubectl exec` trên nó (và trên mọi Pod khác) đều trả lỗi.

Sửa cấu hình control plane, sau đó ghi log của Pod `collector` vào tệp `/opt/course/10/collector.log`.
@@setup
Cần cluster dựng bằng kubeadm; chạy trên node control plane.

```bash
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
kubectl create namespace audit-q
kubectl -n audit-q run collector --image=busybox:1.36 -- sh -c 'echo collector-started; sleep 36000'
kubectl -n audit-q wait --for=condition=Ready pod/collector --timeout=90s
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo sed -i 's#\(--kubelet-client-certificate=/etc/kubernetes/pki/\).*#\1front-proxy-client.crt#; s#\(--kubelet-client-key=/etc/kubernetes/pki/\).*#\1front-proxy-client.key#' /etc/kubernetes/manifests/kube-apiserver.yaml
```
@@solution
`logs` và `exec` đi từ API server sang kubelet, khác với `get`. Đọc thông báo lỗi để biết đoạn nào hỏng.

```bash
kubectl -n audit-q logs collector
sudo grep -n 'kubelet-client' /etc/kubernetes/manifests/kube-apiserver.yaml
```

Lỗi là kubelet không chấp nhận danh tính của API server. Xem CA nào đã ký chứng chỉ đang dùng.

```bash
sudo openssl x509 -in /etc/kubernetes/pki/front-proxy-client.crt -noout -subject -issuer
sudo openssl x509 -in /etc/kubernetes/pki/apiserver-kubelet-client.crt -noout -subject -issuer
```

Chứng chỉ `front-proxy-client` do front-proxy CA ký, kubelet không tin CA đó. Trả hai cờ về cặp `apiserver-kubelet-client`.

```bash
sudo sed -i 's#\(--kubelet-client-certificate=/etc/kubernetes/pki/\).*#\1apiserver-kubelet-client.crt#; s#\(--kubelet-client-key=/etc/kubernetes/pki/\).*#\1apiserver-kubelet-client.key#' /etc/kubernetes/manifests/kube-apiserver.yaml
sleep 40
kubectl -n audit-q logs collector > /opt/course/10/collector.log
```
@@check
```bash
kubectl -n audit-q exec collector -- date     # in ra thời gian, không lỗi
cat /opt/course/10/collector.log              # collector-started
```
@@traps
- Chỉ sửa `--kubelet-client-certificate` mà quên `--kubelet-client-key` thì cặp không khớp và API server không khởi động được.
- Sửa cấu hình kubelet để cho phép truy cập ẩn danh làm lệnh chạy được nhưng mở toang kubelet; lỗi thật nằm ở cờ của API server.

@@@ cka-ts-components-11
comp: ts-components
level: 1
minutes: 5
title: Service mới tạo không truy cập được từ Pod khác
context: cluster kubeadm; namespace `kube-system` và `shop-q`
docs: Debug Services | https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
docs: DaemonSet | https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/
refs: ckabook-22
@@task
Trong namespace `shop-q`, Service `front` vừa tạo có endpoint đầy đủ nhưng gọi từ Pod khác bằng ClusterIP hay tên đều không được.

Tìm thành phần cluster bị lỗi và khôi phục nó trên mọi node. Không sửa Service `front` hay Deployment `front`.
@@setup
Chạy trên cluster kubeadm hoặc kind có kube-proxy.

```bash
kubectl -n kube-system patch daemonset kube-proxy --type=merge -p '{"spec":{"template":{"spec":{"nodeSelector":{"kubernetes.io/os":"linx"}}}}}'
kubectl -n kube-system wait --for=delete pod -l k8s-app=kube-proxy --timeout=90s
kubectl create namespace shop-q
kubectl -n shop-q create deployment front --image=nginx:1.27
kubectl -n shop-q expose deployment front --port=80
```
@@solution
Endpoint có mà ClusterIP không tới được thì xem thành phần lập trình luật chuyển tiếp trên node là kube-proxy.

```bash
kubectl -n shop-q get endpointslices -l kubernetes.io/service-name=front
kubectl -n kube-system get daemonset kube-proxy
```

DaemonSet có `DESIRED 0`, nghĩa là không node nào khớp điều kiện chọn. Xem `nodeSelector` và so với nhãn node.

```bash
kubectl -n kube-system get daemonset kube-proxy -o jsonpath='{.spec.template.spec.nodeSelector}{"\n"}'
kubectl get nodes -L kubernetes.io/os
```

Giá trị `linx` bị gõ sai.

```bash
kubectl -n kube-system patch daemonset kube-proxy --type=merge \
  -p '{"spec":{"template":{"spec":{"nodeSelector":{"kubernetes.io/os":"linux"}}}}}'
kubectl -n kube-system rollout status daemonset kube-proxy
```
@@check
```bash
kubectl -n kube-system get daemonset kube-proxy   # DESIRED và READY bằng số node
kubectl -n shop-q run probe --image=busybox:1.36 --restart=Never --rm -i -- wget -qO- -T 3 http://front   # trang chào của nginx
```
@@traps
- Endpoint đầy đủ chỉ chứng tỏ selector và Pod đúng; không chứng tỏ node đã có luật chuyển ClusterIP tới Pod.
- Gắn nhãn `kubernetes.io/os=linx` cho node để khớp là sửa ngược: kubelet quản lý nhãn này và node mới sẽ lại thiếu kube-proxy.

@@@ cka-ts-components-12
comp: ts-components
level: 2
minutes: 7
title: Pod kube-proxy rơi vào CrashLoopBackOff trên mọi node
context: cluster kubeadm; namespace `kube-system`
docs: kube-proxy | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
docs: ConfigMaps | https://kubernetes.io/docs/concepts/configuration/configmap/
refs: ckabook-22
@@task
Các Pod `kube-proxy` trong `kube-system` đang `CrashLoopBackOff`, nên thay đổi về Service không còn được áp dụng lên node.

Sửa để mọi Pod `kube-proxy` chạy ổn định. Sau đó ghi giá trị trường `kubeconfig` đúng trong cấu hình kube-proxy vào `/opt/course/12/kubeconfig-path.txt`.
@@setup
Chạy trên cluster kubeadm hoặc kind có kube-proxy.

```bash
sudo mkdir -p /opt/course/12 && sudo chown "$USER" /opt/course/12
kubectl -n kube-system get configmap kube-proxy -o yaml \
  | sed 's#/var/lib/kube-proxy/kubeconfig.conf#/var/lib/kube-proxy/kubeconfig.cfg#' \
  | kubectl replace -f -
kubectl -n kube-system delete pod -l k8s-app=kube-proxy
```
@@solution
Đọc log của Pod đang crash để biết nó thiếu gì.

```bash
kubectl -n kube-system get pods -l k8s-app=kube-proxy
kubectl -n kube-system logs -l k8s-app=kube-proxy --tail=10
```

Log báo không tìm thấy `/var/lib/kube-proxy/kubeconfig.cfg`. Thư mục đó được mount từ ConfigMap `kube-proxy`, nên tên tệp thật là tên các khoá trong ConfigMap.

```bash
kubectl -n kube-system describe configmap kube-proxy
```

ConfigMap có khoá `kubeconfig.conf`, còn `config.conf` lại trỏ tới `kubeconfig.cfg`. Sửa dòng `kubeconfig:` trong `config.conf`, rồi khởi động lại DaemonSet.

```bash
kubectl -n kube-system edit configmap kube-proxy
kubectl -n kube-system rollout restart daemonset kube-proxy
kubectl -n kube-system rollout status daemonset kube-proxy
echo /var/lib/kube-proxy/kubeconfig.conf > /opt/course/12/kubeconfig-path.txt
```
@@check
```bash
kubectl -n kube-system get pods -l k8s-app=kube-proxy   # mọi Pod 1/1 Running, RESTARTS không tăng
cat /opt/course/12/kubeconfig-path.txt                  # /var/lib/kube-proxy/kubeconfig.conf
```
@@traps
- Sửa ConfigMap xong mà chỉ ngồi chờ: Pod đang back-off có thể rất lâu mới khởi động lại; `rollout restart` DaemonSet để áp dụng ngay.
- Đổi tên khoá `kubeconfig.conf` thành `kubeconfig.cfg` cũng làm Pod chạy nhưng lệch cấu hình chuẩn của kubeadm, lần nâng cấp sau dễ hỏng lại.

@@@ cka-ts-components-13
comp: ts-components
level: 1
minutes: 5
title: Báo cáo tình trạng các thành phần control plane
context: node `cp-1` (control plane, etcd stacked), ssh sẵn
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
docs: Kubernetes API health endpoints | https://kubernetes.io/docs/reference/using-api/health-checks/
refs: ckabook-22, ckabook-05
@@task
Trước đợt bảo trì, hãy lập báo cáo về control plane:

1. Ghi kết quả kiểm tra readiness chi tiết (từng mục) của API server vào `/opt/course/13/readyz.txt`.
2. Ghi kết quả `etcdctl endpoint health` của etcd vào `/opt/course/13/etcd-health.txt`.
3. Ghi tên và image của các Pod control plane trong `kube-system` vào `/opt/course/13/images.txt`, mỗi Pod một dòng.
@@setup
Cần cluster dựng bằng kubeadm với etcd chạy cùng node; chạy trên node control plane.

```bash
sudo mkdir -p /opt/course/13 && sudo chown "$USER" /opt/course/13
```
@@solution
API server có endpoint `/readyz`, thêm `verbose` để liệt kê từng mục kiểm.

```bash
kubectl get --raw='/readyz?verbose' > /opt/course/13/readyz.txt
```

etcd yêu cầu client TLS. Chạy `etcdctl` ngay trong Pod etcd và dùng chứng chỉ trong `/etc/kubernetes/pki/etcd/`; thêm `2>&1` để bắt cả kết quả in ra stderr.

```bash
ETCD=$(kubectl -n kube-system get pod -l component=etcd -o name | head -n 1)
kubectl -n kube-system exec $ETCD -- etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  endpoint health > /opt/course/13/etcd-health.txt 2>&1
```

Các Pod control plane của kubeadm mang nhãn `tier=control-plane`.

```bash
kubectl -n kube-system get pods -l tier=control-plane --no-headers \
  -o custom-columns='NAME:.metadata.name,IMAGE:.spec.containers[0].image' \
  > /opt/course/13/images.txt
```
@@check
```bash
tail -n 1 /opt/course/13/readyz.txt      # readyz check passed
cat /opt/course/13/etcd-health.txt       # 127.0.0.1:2379 is healthy
cat /opt/course/13/images.txt            # etcd, kube-apiserver, kube-controller-manager, kube-scheduler
```
@@traps
- Gọi `etcdctl` không có `--cacert`, `--cert`, `--key` sẽ treo rồi báo hết thời gian chờ, vì etcd bắt buộc xác thực bằng chứng chỉ.
- `kubectl get componentstatuses` đã bị đánh dấu lỗi thời, không nên dùng làm bằng chứng sức khoẻ của control plane.
