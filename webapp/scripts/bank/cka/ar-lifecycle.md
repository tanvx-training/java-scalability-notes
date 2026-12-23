@@@ cka-ar-lifecycle-01
comp: ar-lifecycle
level: 1
minutes: 4
title: Ngừng xếp Pod mới lên một node mà không đụng Pod đang chạy
context: node `w-2`, kubectl từ control plane
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
refs: ckabook-04, ckabook-14
@@task
Node `w-2` sắp được kiểm tra phần cứng. Chưa được phép làm gián đoạn các Pod đang chạy trên node này.

1. Đánh dấu `w-2` để scheduler không xếp thêm Pod mới lên đó. Không xoá hay di chuyển Pod nào.
2. Ghi danh sách mọi Pod (ở mọi namespace) đang nằm trên `w-2` vào tệp `/opt/course/21/w2-pods.txt`, mỗi dòng gồm namespace và tên Pod, không có dòng tiêu đề.
@@setup
Cluster tập cần một worker tên `w-2` (nếu tên khác thì thay trong các lệnh).

```bash
kubectl create namespace ops-21
kubectl -n ops-21 create deployment status-page --image=nginx:1.27-alpine --replicas=4
sudo mkdir -p /opt/course/21 && sudo chown "$USER" /opt/course/21
```
@@solution
`cordon` chỉ đặt `spec.unschedulable` cho node, không đuổi Pod. `drain` thì đuổi Pod, nên không dùng ở đây.

```bash
kubectl cordon w-2
```

Lọc Pod theo node bằng field selector và chỉ in hai cột cần thiết.

```bash
kubectl get pods -A --field-selector spec.nodeName=w-2 --no-headers \
  -o custom-columns=NS:.metadata.namespace,NAME:.metadata.name > /opt/course/21/w2-pods.txt
```
@@check
```bash
kubectl get node w-2                      # STATUS có Ready,SchedulingDisabled
cat /opt/course/21/w2-pods.txt            # mỗi dòng: <namespace> <pod>, không có tiêu đề
kubectl get pods -A --field-selector spec.nodeName=w-2   # cùng các Pod đó, vẫn Running
```
@@traps
- Dùng `kubectl drain` thay cho `cordon` sẽ đuổi Pod đang chạy, đúng điều đề cấm.
- Bỏ `-A` thì chỉ thấy Pod của namespace hiện tại, tệp kết quả thiếu các Pod hệ thống như `kube-proxy`.
@@@ cka-ar-lifecycle-02
comp: ar-lifecycle
level: 1
minutes: 4
title: Tra hạn dùng chứng chỉ của control plane
context: node `cp-1` (control plane), ssh sẵn
docs: Certificate Management with kubeadm | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
refs: ckabook-04
@@task
Đội vận hành muốn biết chứng chỉ của cluster kubeadm còn dùng được tới khi nào.

1. Ghi dòng của chứng chỉ `apiserver` trong báo cáo hạn chứng chỉ của kubeadm vào `/opt/course/22/apiserver-expiry.txt`.
2. Ghi ngày hết hạn của chứng chỉ CA `/etc/kubernetes/pki/ca.crt` (đọc trực tiếp từ tệp bằng `openssl`) vào `/opt/course/22/ca-expiry.txt`.
3. Ghi lệnh kubeadm dùng để gia hạn toàn bộ chứng chỉ vào `/opt/course/22/renew.sh`. Không chạy lệnh đó.
@@setup
Cần control plane dựng bằng kubeadm.

```bash
sudo mkdir -p /opt/course/22 && sudo chown "$USER" /opt/course/22
```
@@solution
`kubeadm certs check-expiration` liệt kê mọi chứng chỉ do kubeadm quản lý. Mẫu `^apiserver ` có dấu cách ở cuối để không dính `apiserver-etcd-client` và `apiserver-kubelet-client`.

```bash
sudo kubeadm certs check-expiration | grep '^apiserver ' > /opt/course/22/apiserver-expiry.txt
sudo openssl x509 -noout -enddate -in /etc/kubernetes/pki/ca.crt > /opt/course/22/ca-expiry.txt
echo 'kubeadm certs renew all' > /opt/course/22/renew.sh
```
@@check
```bash
cat /opt/course/22/apiserver-expiry.txt   # đúng một dòng, bắt đầu bằng apiserver
cat /opt/course/22/ca-expiry.txt          # notAfter=...
cat /opt/course/22/renew.sh               # kubeadm certs renew all
```
@@traps
- `grep apiserver` không neo đầu dòng và dấu cách sẽ lấy cả ba dòng chứng chỉ có chữ `apiserver`.
- Chứng chỉ CA của kubeadm có hạn dài hơn hẳn chứng chỉ lá; lấy nhầm ngày của `apiserver.crt` cho CA là sai kết quả.
@@@ cka-ar-lifecycle-03
comp: ar-lifecycle
level: 2
minutes: 7
title: Gia hạn chứng chỉ phục vụ của kube-apiserver
context: node `cp-1` (control plane), ssh sẵn
docs: Certificate Management with kubeadm | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
refs: ckabook-04
@@task
Chỉ chứng chỉ `apiserver` cần được gia hạn trên `cp-1`, các chứng chỉ khác giữ nguyên.

1. Ghi serial hiện tại của `/etc/kubernetes/pki/apiserver.crt` vào `/opt/course/23/serial-old.txt`.
2. Gia hạn chứng chỉ `apiserver` bằng kubeadm.
3. Khởi động lại `kube-apiserver` để nó nạp chứng chỉ mới.
4. Ghi serial của chứng chỉ mà cổng `6443` đang thực sự trình ra vào `/opt/course/23/serial-new.txt`.
@@setup
Cần control plane dựng bằng kubeadm.

```bash
sudo mkdir -p /opt/course/23 && sudo chown "$USER" /opt/course/23
```
@@solution
Lưu serial cũ trước khi gia hạn, rồi chỉ gia hạn đúng tên `apiserver`.

```bash
sudo openssl x509 -noout -serial -in /etc/kubernetes/pki/apiserver.crt > /opt/course/23/serial-old.txt
sudo kubeadm certs renew apiserver
```

`kube-apiserver` là static Pod: đưa manifest ra khỏi thư mục để kubelet dừng nó, chờ container biến mất rồi đưa trở lại.

```bash
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/kube-apiserver.yaml.tmp
sleep 20
sudo crictl ps --name kube-apiserver     # chờ tới khi không còn container
sudo mv /etc/kubernetes/kube-apiserver.yaml.tmp /etc/kubernetes/manifests/kube-apiserver.yaml
```

Đợi API server trả lời lại rồi đọc chứng chỉ từ chính cổng đang phục vụ.

```bash
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
echo | openssl s_client -connect 127.0.0.1:6443 2>/dev/null \
  | openssl x509 -noout -serial > /opt/course/23/serial-new.txt
```
@@check
```bash
cat /opt/course/23/serial-old.txt /opt/course/23/serial-new.txt       # hai giá trị khác nhau
sudo openssl x509 -noout -serial -in /etc/kubernetes/pki/apiserver.crt   # trùng serial-new
sudo kubeadm certs check-expiration | grep '^apiserver '              # còn gần 1 năm
kubectl get nodes                                                     # trả lời bình thường
```
@@traps
- `kubectl delete pod` lên mirror Pod của `kube-apiserver` không khởi động lại container thật; phải tác động qua manifest static Pod.
- `kubeadm certs renew all` gia hạn cả những chứng chỉ đề yêu cầu giữ nguyên.
- kubelet đọc mọi tệp không bắt đầu bằng dấu chấm trong `manifests/`, nên chỉ đổi đuôi tệp tại chỗ không dừng được Pod.
@@@ cka-ar-lifecycle-04
comp: ar-lifecycle
level: 2
minutes: 6
title: Chụp snapshot etcd và ghi lại trạng thái của bản chụp
context: node `cp-1` (control plane), ssh sẵn
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
refs: ckabook-05
@@task
Trước đợt bảo trì, cần sao lưu etcd đang chạy dạng static Pod trên `cp-1`. `etcdctl` và `etcdutl` đã có sẵn trên node.

1. Lưu snapshot của etcd vào `/opt/course/24/etcd-backup.db`.
2. Kiểm tra bản chụp và ghi bảng trạng thái (hash, revision, tổng số key, dung lượng) vào `/opt/course/24/status.txt`.

etcd yêu cầu TLS cho client; tìm chứng chỉ trong cấu hình đang chạy.
@@setup
Cần control plane kubeadm dùng stacked etcd, đã cài `etcdctl` và `etcdutl`.

```bash
sudo mkdir -p /opt/course/24 && sudo chown "$USER" /opt/course/24
```
@@solution
Đọc manifest etcd để lấy đúng địa chỉ và đường dẫn chứng chỉ thay vì gõ theo trí nhớ.

```bash
sudo grep -E 'listen-client-urls|--cert-file|--key-file|--trusted-ca-file' /etc/kubernetes/manifests/etcd.yaml
```

`snapshot save` nói chuyện với etcd đang chạy nên cần đủ ba tệp TLS. `snapshot status` chỉ đọc tệp nên dùng `etcdutl`, không cần TLS.

```bash
sudo etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /opt/course/24/etcd-backup.db

sudo etcdutl --write-out=table snapshot status /opt/course/24/etcd-backup.db > /opt/course/24/status.txt
```
@@check
```bash
sudo ls -l /opt/course/24/etcd-backup.db   # tệp tồn tại, dung lượng lớn hơn 0
cat /opt/course/24/status.txt              # bảng có HASH, REVISION, TOTAL KEYS, TOTAL SIZE
```
@@traps
- Thiếu `--cacert`, `--cert`, `--key` thì `snapshot save` treo rồi báo `context deadline exceeded`.
- Dùng CA của Kubernetes `/etc/kubernetes/pki/ca.crt` thay cho CA của etcd trong `pki/etcd/` làm TLS bị từ chối.
- `etcdctl snapshot status` đã bị gỡ ở etcd 3.6; dùng `etcdutl`.
@@@ cka-ar-lifecycle-05
comp: ar-lifecycle
level: 2
minutes: 6
title: Dọn một node để bảo trì khi trên đó có nhiều loại Pod
context: node `w-1`, namespace `maint-25`
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
refs: ckabook-04
@@task
Node `w-1` cần tắt để thay đĩa. Trên đó có Pod của DaemonSet, Pod dùng `emptyDir` và Pod không do controller nào quản lý.

1. Ghi tên các Pod trong namespace `maint-25` không có controller quản lý vào `/opt/course/25/bare-pods.txt`, mỗi dòng một tên.
2. Đưa mọi workload ra khỏi `w-1` (trừ Pod của DaemonSet). Mất dữ liệu trong `emptyDir` và mất các Pod không có controller là chấp nhận được.
3. Để nguyên `w-1` ở trạng thái không nhận Pod mới.
@@setup
Cần cluster có ít nhất hai worker, một worker tên `w-1`.

```bash
kubectl create namespace maint-25
kubectl -n maint-25 run report-once --image=busybox:1.36 \
  --overrides='{"apiVersion":"v1","spec":{"nodeName":"w-1"}}' -- sleep 86400
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: thumb-cache
  namespace: maint-25
spec:
  replicas: 3
  selector:
    matchLabels:
      app: thumb-cache
  template:
    metadata:
      labels:
        app: thumb-cache
    spec:
      containers:
      - name: web
        image: nginx:1.27-alpine
        volumeMounts:
        - name: cache
          mountPath: /cache
      volumes:
      - name: cache
        emptyDir: {}
EOF
sudo mkdir -p /opt/course/25 && sudo chown "$USER" /opt/course/25
```
@@solution
Ghi danh sách trước khi drain, vì drain xong thì các Pod này không còn nữa. Pod không có controller là Pod không có `ownerReferences`.

```bash
kubectl -n maint-25 get pods --no-headers \
  -o custom-columns=NAME:.metadata.name,OWNER:.metadata.ownerReferences[0].kind \
  | awk '$2=="<none>"{print $1}' > /opt/course/25/bare-pods.txt
```

Mỗi loại Pod cần một cờ: `--ignore-daemonsets` cho DaemonSet, `--delete-emptydir-data` cho `emptyDir`, `--force` cho Pod không có controller. `drain` tự cordon node nên không cần làm gì thêm.

```bash
kubectl drain w-1 --ignore-daemonsets --delete-emptydir-data --force
```
@@check
```bash
cat /opt/course/25/bare-pods.txt                          # report-once
kubectl get node w-1                                      # Ready,SchedulingDisabled
kubectl get pods -A -o wide --field-selector spec.nodeName=w-1   # chỉ còn Pod DaemonSet (và static Pod nếu có)
kubectl -n maint-25 get pods -o wide                      # các Pod thumb-cache Running trên node khác
```
@@traps
- Uncordon sau khi drain làm hỏng yêu cầu cuối: node phải tiếp tục ở trạng thái `SchedulingDisabled`.
- `--force` xoá hẳn Pod không có controller, không nơi nào tạo lại; phải ghi danh sách trước khi chạy drain.
@@@ cka-ar-lifecycle-06
comp: ar-lifecycle
level: 2
minutes: 8
title: Nâng cấp một worker cho khớp phiên bản control plane
context: node `w-1` (worker) và `cp-1`, ssh sẵn
docs: Upgrading Linux nodes | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/upgrading-linux-nodes/
docs: Upgrading kubeadm clusters | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
refs: ckabook-04
@@task
Control plane `cp-1` đã ở phiên bản `1.37.0`, worker `w-1` còn ở `1.36.x`. Node chạy Ubuntu, gói cài từ `pkgs.k8s.io`.

Nâng `kubeadm`, `kubelet` và `kubectl` trên `w-1` lên `1.37.0`, cập nhật cấu hình node bằng kubeadm, đưa workload ra khỏi node trong lúc nâng kubelet và trả node về trạng thái nhận Pod khi xong. Giữ các gói ở trạng thái `hold` sau khi cài.
@@setup
Cần cluster kubeadm trên máy ảo Ubuntu (không dùng được kind): control plane đã nâng lên 1.37.0, worker `w-1` còn 1.36.x và gói đang được `apt-mark hold`.
@@solution
Repo `pkgs.k8s.io` tách theo từng bản minor, nên trước hết phải trỏ repo của `w-1` sang `v1.37`. Sau đó nâng `kubeadm` trước.

```bash
# trên w-1
sudo sed -i 's#/v1\.36/#/v1.37/#' /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
sudo apt-mark unhold kubeadm
sudo apt-get install -y kubeadm='1.37.0-*'
sudo apt-mark hold kubeadm
sudo kubeadm upgrade node
```

Worker dùng `upgrade node`, không dùng `upgrade apply`. Drain chạy từ nơi có kubeconfig quản trị.

```bash
# trên cp-1
kubectl drain w-1 --ignore-daemonsets
```

Nếu drain từ chối vì `emptyDir` hoặc Pod không có controller, đọc thông báo rồi thêm `--delete-emptydir-data` hoặc `--force`. Tiếp theo nâng kubelet.

```bash
# trên w-1
sudo apt-mark unhold kubelet kubectl
sudo apt-get install -y kubelet='1.37.0-*' kubectl='1.37.0-*'
sudo apt-mark hold kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
```

```bash
# trên cp-1
kubectl uncordon w-1
```
@@check
```bash
kubectl get nodes                   # w-1 Ready, VERSION v1.37.0, không còn SchedulingDisabled
# trên w-1
kubeadm version -o short            # v1.37.0
apt-mark showhold                   # có kubeadm, kubectl, kubelet
```
@@traps
- Không đổi repo sang `v1.37` thì `apt-get` không tìm thấy gói `1.37.0`.
- Cài gói mới mà không restart kubelet thì `kubectl get nodes` vẫn hiện phiên bản cũ.
- Quên `uncordon` thì node ở `SchedulingDisabled` và bị chấm chưa hoàn thành.
@@@ cka-ar-lifecycle-07
comp: ar-lifecycle
level: 3
minutes: 12
title: Lấy lại một namespace bị xoá nhầm từ bản sao lưu etcd
context: node `cp-1` (control plane duy nhất), ssh sẵn
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
refs: ckabook-05
@@task
Namespace `billing-27` vừa bị xoá nhầm. Bản snapshot etcd chụp trước đó nằm ở `/opt/course/27/etcd-pre.db`.

Khôi phục cluster từ snapshot này vào thư mục dữ liệu mới `/var/lib/etcd-restore` và cho etcd (static Pod) dùng thư mục đó. Không xoá thư mục `/var/lib/etcd`. Khi xong, namespace `billing-27` cùng Deployment `invoice-api` phải xuất hiện lại và control plane hoạt động bình thường.
@@setup
Chỉ chạy trên cluster tập kubeadm một control plane, có `etcdctl` và `etcdutl`. Khôi phục sẽ đưa toàn bộ cluster về thời điểm chụp.

```bash
sudo mkdir -p /opt/course/27 && sudo chown "$USER" /opt/course/27
kubectl create namespace billing-27
kubectl -n billing-27 create deployment invoice-api --image=nginx:1.27 --replicas=2
sudo etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /opt/course/27/etcd-pre.db
kubectl delete namespace billing-27
```
@@solution
Dừng các thành phần đọc ghi etcd trước, để chúng không giữ cache của trạng thái hiện tại. Chúng là static Pod nên chỉ cần chuyển manifest ra ngoài.

```bash
sudo mkdir -p /etc/kubernetes/manifests-off
cd /etc/kubernetes/manifests
sudo mv kube-apiserver.yaml kube-controller-manager.yaml kube-scheduler.yaml ../manifests-off/
cd
sudo crictl ps    # chờ tới khi không còn kube-apiserver
```

Khôi phục snapshot ra thư mục mới. Đây là thao tác trên tệp nên dùng `etcdutl`, không cần chứng chỉ.

```bash
sudo etcdutl snapshot restore /opt/course/27/etcd-pre.db --data-dir=/var/lib/etcd-restore
```

Trong manifest etcd chỉ cần đổi `hostPath` của volume `etcd-data`. `mountPath` và cờ `--data-dir` bên trong container giữ nguyên `/var/lib/etcd`.

```bash
sudo sed -i 's#path: /var/lib/etcd$#path: /var/lib/etcd-restore#' /etc/kubernetes/manifests/etcd.yaml
sudo grep -n -B1 -A2 'etcd-restore' /etc/kubernetes/manifests/etcd.yaml
```

Đưa các manifest trở lại và khởi động lại kubelet.

```bash
sudo mv /etc/kubernetes/manifests-off/*.yaml /etc/kubernetes/manifests/
sudo systemctl restart kubelet
```

API server có thể mất một hai phút mới trả lời. Nếu lâu hơn, xem `sudo crictl ps -a` và `sudo crictl logs <id>` của etcd.
@@check
```bash
kubectl get ns billing-27                       # Active
kubectl -n billing-27 get deploy invoice-api    # 2/2 sau khi ổn định
kubectl -n kube-system get pods                 # etcd, apiserver, scheduler, controller-manager Running
sudo grep 'path: /var/lib/etcd' /etc/kubernetes/manifests/etcd.yaml   # /var/lib/etcd-restore
```
@@traps
- Đổi `--data-dir` mà không đổi `mountPath` và `hostPath` cho khớp khiến etcd khởi động với thư mục rỗng và cluster trông như mới tinh.
- Khôi phục vào thư mục đã có dữ liệu sẽ bị `etcdutl` từ chối; luôn chỉ một thư mục mới.
- Để tệp sao lưu của `etcd.yaml` ngay trong `manifests/` khiến kubelet đọc cả hai và chạy sai cấu hình.
@@@ cka-ar-lifecycle-08
comp: ar-lifecycle
level: 3
minutes: 12
title: Nâng cấp control plane kubeadm lên bản minor tiếp theo
context: node `cp-1` (control plane), ssh sẵn
docs: Upgrading kubeadm clusters | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
docs: Changing The Kubernetes Package Repository | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/change-package-repository/
refs: ckabook-04
@@task
Cluster đang chạy `1.36.x`. Nâng riêng control plane `cp-1` lên đúng phiên bản `1.37.0`: các thành phần control plane, `kubeadm`, `kubelet` và `kubectl`. Node chạy Ubuntu, gói cài từ `pkgs.k8s.io` và đang được `hold`.

Đưa workload ra khỏi `cp-1` trước khi nâng kubelet, sau đó cho node nhận Pod trở lại. Không nâng cấp các worker.
@@setup
Cần cluster kubeadm 1.36.x trên máy ảo Ubuntu (không dùng được kind), control plane tên `cp-1`. Nên chụp snapshot máy ảo trước để làm lại được.
@@solution
Trỏ repo sang `v1.37`, rồi nâng `kubeadm` trước vì nó quyết định phiên bản control plane được phép nâng tới.

```bash
sudo sed -i 's#/v1\.36/#/v1.37/#' /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
sudo apt-mark unhold kubeadm
sudo apt-get install -y kubeadm='1.37.0-*'
sudo apt-mark hold kubeadm
kubeadm version -o short
```

Xem kế hoạch, sau đó áp dụng đúng phiên bản đề yêu cầu.

```bash
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply v1.37.0
```

`upgrade apply` không đụng tới kubelet. Drain node rồi nâng `kubelet` và `kubectl`.

```bash
kubectl drain cp-1 --ignore-daemonsets
sudo apt-mark unhold kubelet kubectl
sudo apt-get install -y kubelet='1.37.0-*' kubectl='1.37.0-*'
sudo apt-mark hold kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
kubectl uncordon cp-1
```

Nếu drain báo còn Pod dùng `emptyDir`, thêm `--delete-emptydir-data`.
@@check
```bash
kubectl get nodes          # cp-1 Ready, v1.37.0; worker vẫn 1.36.x
kubectl version            # Client và Server đều v1.37.0
kubectl -n kube-system get pod -l component=kube-apiserver \
  -o jsonpath='{.items[0].spec.containers[0].image}'   # tag v1.37.0
apt-mark showhold          # kubeadm, kubectl, kubelet
```
@@traps
- Chạy `kubeadm upgrade apply` khi gói `kubeadm` còn ở 1.36 sẽ bị từ chối.
- `kubeadm upgrade node` dành cho control plane thứ hai trở đi và worker; control plane đầu tiên dùng `upgrade apply`.
- `kubectl get nodes` hiện phiên bản kubelet, nên quên restart kubelet thì node vẫn báo 1.36 dù control plane đã lên.
