@@@ cka-ar-kubeadm-01
comp: ar-kubeadm
level: 1
minutes: 3
title: Sinh lệnh join có thời hạn ngắn cho worker mới
context: node `cp-1` (control plane), ssh sẵn
docs: kubeadm join | https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-join/
refs: ckabook-04
@@task
Cần thêm một worker vào cluster. Trên `cp-1`, tạo một bootstrap token mới có thời hạn 1 giờ, description `join-batch`, và ghi lệnh `kubeadm join` đầy đủ dùng token đó vào `/opt/course/1/join.sh`.

Không cần chạy lệnh join.
@@setup
```bash
sudo mkdir -p /opt/course/1 && sudo chown "$USER" /opt/course/1
```
@@solution
`--print-join-command` in sẵn endpoint, token và hash của CA, không phải tự tính gì.

```bash
sudo kubeadm token create --ttl 1h --description join-batch --print-join-command > /opt/course/1/join.sh
```
@@check
```bash
cat /opt/course/1/join.sh   # kubeadm join <endpoint>:6443 --token ... --discovery-token-ca-cert-hash sha256:...
sudo kubeadm token list     # token có description join-batch, TTL còn dưới 1 giờ
```
@@traps
- Bỏ `--ttl` thì token sống 24 giờ, không đúng yêu cầu.
- Token cũ trong `kubeadm token list` không dùng được cho bài: đề đòi token mới với thời hạn và description cụ thể.
@@@ cka-ar-kubeadm-02
comp: ar-kubeadm
level: 2
minutes: 8
title: Khởi tạo control plane với dải mạng cho trước
context: node `cp-new` (máy trống đã cài sẵn công cụ), ssh sẵn
docs: Creating a cluster with kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/
refs: ckabook-04
@@task
Máy `cp-new` đã cài containerd, `kubeadm`, `kubelet`, `kubectl` và chưa thuộc cluster nào.

1. Khởi tạo control plane bằng `kubeadm` với Pod network `10.244.0.0/16` và Service network `10.112.0.0/16`.
2. Cấu hình để user thường hiện tại dùng được `kubectl`.
3. Chưa cài CNI plugin.
@@setup
Cần một VM tập đã cài containerd, `kubeadm`, `kubelet`, `kubectl`, chưa chạy `kubeadm init` (hoặc đã `sudo kubeadm reset -f` và xoá `$HOME/.kube/config`).
@@solution
Hai dải mạng truyền thẳng bằng cờ của `kubeadm init`.

```bash
sudo kubeadm init --pod-network-cidr=10.244.0.0/16 --service-cidr=10.112.0.0/16
```

Chép kubeconfig admin cho user hiện tại, đúng như ba lệnh `kubeadm init` in ra ở cuối.

```bash
mkdir -p $HOME/.kube
sudo cp -i /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config
```
@@check
```bash
kubectl get nodes                               # cp-new, NotReady vì chưa có CNI
kubectl -n kube-system get svc kube-dns         # CLUSTER-IP 10.112.0.10
sudo grep -E 'service-cluster-ip-range' /etc/kubernetes/manifests/kube-apiserver.yaml   # 10.112.0.0/16
sudo grep -E 'cluster-cidr' /etc/kubernetes/manifests/kube-controller-manager.yaml      # 10.244.0.0/16
```
@@traps
- Node `NotReady` và CoreDNS `Pending` là bình thường khi chưa có CNI; đừng reset cluster vì thấy vậy.
- Nhầm `--service-cidr` với `--pod-network-cidr` thì phải `kubeadm reset` và làm lại, không sửa được bằng một thao tác.
- Chạy `kubectl` khi chưa chép `admin.conf` sẽ bị từ chối kết nối tới `localhost:8080`.
@@@ cka-ar-kubeadm-03
comp: ar-kubeadm
level: 2
minutes: 8
title: Join worker bằng token và CA hash tự tính
context: node `cp-1` (control plane) và node `worker-3`, ssh sẵn
docs: kubeadm join | https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-join/
refs: ckabook-04
@@task
Máy `worker-3` đã cài containerd, `kubeadm`, `kubelet` nhưng chưa thuộc cluster. Quy định nội bộ không cho dùng cờ `--print-join-command`.

1. Trên `cp-1`, tính hash khoá công khai của CA cluster và ghi vào `/opt/course/3/ca-hash.txt` theo dạng `sha256:<hex>`.
2. Tạo bootstrap token mới có thời hạn 2 giờ.
3. Join `worker-3` vào cluster bằng token và hash đó.
@@setup
Cần cluster kubeadm và một VM thứ hai đã cài containerd, `kubeadm`, `kubelet`, chưa join. Trên `cp-1`:

```bash
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Hash là SHA-256 của public key trong `/etc/kubernetes/pki/ca.crt`; chuỗi lệnh `openssl` này có trong trang tài liệu `kubeadm join`.

```bash
HASH=$(openssl x509 -pubkey -in /etc/kubernetes/pki/ca.crt \
  | openssl rsa -pubin -outform der 2>/dev/null \
  | openssl dgst -sha256 -hex | sed 's/^.* //')
echo "sha256:$HASH" > /opt/course/3/ca-hash.txt
sudo kubeadm token create --ttl 2h
kubectl config view --minify -o jsonpath='{.clusters[0].cluster.server}{"\n"}'
```

Lệnh cuối cho địa chỉ API server. Sang `worker-3` và chạy join, thay ba giá trị bằng kết quả thật (endpoint bỏ phần `https://`).

```bash
sudo kubeadm join API_HOST:6443 --token TOKEN \
  --discovery-token-ca-cert-hash sha256:HASH
```
@@check
```bash
cat /opt/course/3/ca-hash.txt   # sha256: theo sau là 64 ký tự hex
sudo kubeadm token list         # có token mới, TTL dưới 2 giờ
kubectl get nodes               # worker-3 xuất hiện, Ready khi CNI đã chạy trên đó
```
@@traps
- Hash lấy trên public key dạng DER, không phải trên cả tệp `ca.crt`: `sha256sum ca.crt` cho ra giá trị sai và join bị từ chối.
- `kubeadm join` phải chạy trên `worker-3` với `sudo`; chạy nhầm trên control plane sẽ dừng ở preflight.
@@@ cka-ar-kubeadm-04
comp: ar-kubeadm
level: 3
minutes: 12
title: Dựng control plane từ tệp cấu hình kubeadm
context: node `cp-new` (máy trống đã cài sẵn công cụ), ssh sẵn
docs: kubeadm Configuration (v1beta4) | https://kubernetes.io/docs/reference/config-api/kubeadm-config.v1beta4/
docs: Customizing components with the kubeadm API | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/control-plane-flags/
refs: ckabook-04
@@task
Viết tệp `/opt/course/4/kubeadm.yaml` và khởi tạo cluster trên `cp-new` chỉ bằng tệp đó, với các yêu cầu:

1. `controlPlaneEndpoint` là `k8s-api.lab.local:6443` (tên đã phân giải được trên máy).
2. Pod network `10.200.0.0/16`.
3. Certificate của API server có thêm SAN `api.backup.lab.local`.
4. API server chạy với cờ `--profiling=false`.
5. kubelet dùng `cgroupDriver: systemd` và `maxPods: 80`.
@@setup
Cần một VM tập đã cài containerd, `kubeadm`, `kubelet`, `kubectl`, chưa init.

```bash
echo "$(hostname -I | awk '{print $1}') k8s-api.lab.local" | sudo tee -a /etc/hosts
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
Một tệp chứa được nhiều document: `ClusterConfiguration` cho control plane và `KubeletConfiguration` cho kubelet. Ở `v1beta4`, `extraArgs` là danh sách cặp `name`/`value`, tên cờ không có `--`.

```bash
cat > /opt/course/4/kubeadm.yaml <<'EOF'
apiVersion: kubeadm.k8s.io/v1beta4
kind: ClusterConfiguration
controlPlaneEndpoint: k8s-api.lab.local:6443
networking:
  podSubnet: 10.200.0.0/16
apiServer:
  certSANs:
  - api.backup.lab.local
  extraArgs:
  - name: profiling
    value: "false"
---
apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
cgroupDriver: systemd
maxPods: 80
EOF
```

Kiểm cú pháp trước khi init, vì làm lại sau khi init hỏng tốn nhiều thời gian hơn.

```bash
sudo kubeadm config validate --config /opt/course/4/kubeadm.yaml
sudo kubeadm init --config /opt/course/4/kubeadm.yaml
mkdir -p $HOME/.kube
sudo cp -i /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config
```
@@check
```bash
kubectl cluster-info                                   # địa chỉ https://k8s-api.lab.local:6443
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -ext subjectAltName   # có DNS:api.backup.lab.local
sudo grep profiling /etc/kubernetes/manifests/kube-apiserver.yaml    # --profiling=false
kubectl get node -o jsonpath='{.items[0].status.capacity.pods}{"\n"}'   # 80
kubectl -n kube-system get cm kubeadm-config -o yaml | grep podSubnet   # 10.200.0.0/16
```
@@traps
- Viết `extraArgs` dạng map `profiling: "false"` là cú pháp của `v1beta3`; khai `v1beta4` mà dùng map thì tệp không hợp lệ.
- Không trộn `--config` với các cờ như `--pod-network-cidr`: `kubeadm` từ chối, mọi giá trị phải nằm trong tệp.
- Đặt `maxPods` hay `cgroupDriver` trong `ClusterConfiguration` thì `kubeadm` coi là trường lạ và không áp dụng cho kubelet; chúng thuộc `KubeletConfiguration`.
@@@ cka-ar-kubeadm-05
comp: ar-kubeadm
level: 2
minutes: 7
title: Gỡ một worker khỏi cluster để thanh lý
context: control plane và node `worker-2`, namespace `decom`
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
docs: kubeadm reset | https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-reset/
refs: ckabook-04
@@task
Node `worker-2` sẽ bị thanh lý. Trên đó có Pod `standalone` (namespace `decom`) không do controller nào quản lý.

1. Lưu manifest hiện tại của Pod `standalone` vào `/opt/course/5/standalone.yaml`.
2. Đuổi mọi workload khỏi `worker-2` một cách an toàn.
3. Xoá node khỏi cluster.
4. Trên `worker-2`, hoàn tác những gì `kubeadm join` đã làm và xoá thư mục `/etc/cni/net.d`.
@@setup
Cần cluster kubeadm có ít nhất một worker tên `worker-2` (đổi tên node trong các lệnh nếu cluster của bạn đặt khác).

```bash
kubectl create namespace decom
kubectl -n decom run standalone --image=nginx:1.27 --overrides='{"apiVersion":"v1","spec":{"nodeName":"worker-2"}}'
kubectl -n decom create deployment web --image=nginx:1.27-alpine --replicas=3
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Lưu manifest trước, vì `drain` xoá hẳn Pod đơn lẻ. `--force` cần cho Pod không có controller, `--ignore-daemonsets` cho Pod của DaemonSet, `--delete-emptydir-data` khi có volume `emptyDir`.

```bash
kubectl -n decom get pod standalone -o yaml > /opt/course/5/standalone.yaml
kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data --force
kubectl delete node worker-2
```

`kubectl delete node` chỉ xoá đối tượng trong API. Phải ssh sang `worker-2` để dọn kubelet và chứng chỉ; `kubeadm reset` không tự xoá cấu hình CNI.

```bash
sudo kubeadm reset -f
sudo rm -rf /etc/cni/net.d
```
@@check
```bash
kubectl get nodes                                   # không còn worker-2
kubectl -n decom get pods -o wide                   # không còn standalone, không Pod nào ở worker-2 (hết worker khác thì web ở Pending)
grep 'name: standalone' /opt/course/5/standalone.yaml
```
Trên `worker-2`: `ls /etc/kubernetes/kubelet.conf /etc/cni/net.d` phải báo không tồn tại.
@@traps
- Chạy `drain --force` trước khi lưu manifest thì Pod `standalone` mất luôn và không còn gì để ghi ra tệp.
- Chỉ `kubectl delete node` mà không `kubeadm reset` thì kubelet trên máy vẫn chạy với chứng chỉ cũ và có thể đăng ký lại node.
@@@ cka-ar-kubeadm-06
comp: ar-kubeadm
level: 1
minutes: 4
title: Tra cấu hình đã dùng để dựng cluster
context: node `cp-1` (control plane), ssh sẵn
docs: Creating a cluster with kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/
refs: ckabook-04
@@task
Cluster được dựng bằng `kubeadm` với Pod network khai tường minh. Ghi vào `/opt/course/6/cluster.txt` đúng ba dòng, mỗi dòng chỉ gồm giá trị, theo thứ tự:

1. Pod subnet của cluster.
2. Service subnet của cluster.
3. Thư mục static Pod mà kubelet trên `cp-1` đang dùng.
@@setup
```bash
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
`kubeadm` lưu `ClusterConfiguration` trong ConfigMap `kubeadm-config` ở `kube-system`; thư mục static Pod nằm trong cấu hình kubelet.

```bash
CFG=$(kubectl -n kube-system get cm kubeadm-config -o jsonpath='{.data.ClusterConfiguration}')
echo "$CFG" | awk '$1=="podSubnet:"{print $2}' > /opt/course/6/cluster.txt
echo "$CFG" | awk '$1=="serviceSubnet:"{print $2}' >> /opt/course/6/cluster.txt
sudo awk '$1=="staticPodPath:"{print $2}' /var/lib/kubelet/config.yaml >> /opt/course/6/cluster.txt
```
@@check
```bash
cat /opt/course/6/cluster.txt   # ba dòng: CIDR của Pod, CIDR của Service, đường dẫn như /etc/kubernetes/manifests
kubectl -n kube-system get cm kubeadm-config -o yaml | grep -E 'Subnet'   # khớp hai dòng đầu
sudo grep staticPodPath /var/lib/kubelet/config.yaml                      # khớp dòng cuối
```
@@traps
- Lấy `podCIDR` của một node thay cho Pod subnet của cả cluster: đó chỉ là lát cắt nhỏ cấp cho riêng node đó.
- Ghi cả tên khoá như `podSubnet: ...` vào tệp thì sai định dạng đề yêu cầu chỉ có giá trị.
