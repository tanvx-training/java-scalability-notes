@@@ cka-ar-ha-01
comp: ar-ha
level: 1
minutes: 5
title: Liệt kê thành viên etcd và tìm leader của cụm control plane
context: node `cp-1`, cluster ba control plane dùng stacked etcd
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
docs: Options for Highly Available Topology | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/ha-topology/
refs: ckabook-05
@@task
Cluster HA có ba control plane, mỗi node chạy một thành viên etcd. `etcdctl` đã có sẵn trên `cp-1`.

1. Ghi danh sách thành viên etcd dạng bảng vào `/opt/course/31/members.txt`.
2. Ghi bảng trạng thái của mọi endpoint trong cụm (có cột cho biết thành viên nào là leader) vào `/opt/course/31/status.txt`.
@@setup
Lý tưởng là cluster kubeadm ba control plane. Cluster một control plane vẫn tập được lệnh, khi đó bảng chỉ có một dòng.

```bash
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
```
@@solution
Cả hai lệnh cần cùng bộ cờ TLS, nên đặt chúng vào một mảng của shell để khỏi gõ lại.

```bash
ETCD=(sudo etcdctl --endpoints=https://127.0.0.1:2379
  --cacert=/etc/kubernetes/pki/etcd/ca.crt
  --cert=/etc/kubernetes/pki/etcd/server.crt
  --key=/etc/kubernetes/pki/etcd/server.key)

"${ETCD[@]}" member list -w table > /opt/course/31/members.txt
"${ETCD[@]}" endpoint status --cluster -w table > /opt/course/31/status.txt
```

`--cluster` hỏi tất cả endpoint lấy từ danh sách thành viên, không chỉ node đang đứng.
@@check
```bash
cat /opt/course/31/members.txt   # ba dòng, STATUS là started
cat /opt/course/31/status.txt    # ba endpoint, đúng một dòng có IS LEADER = true
```
@@traps
- Thiếu `--cluster` thì bảng trạng thái chỉ có endpoint `127.0.0.1`, có thể không hề thấy leader.
- etcd nằm trong `pki/etcd/` với CA riêng; dùng nhầm chứng chỉ của API server thì kết nối bị từ chối.
@@@ cka-ar-ha-02
comp: ar-ha
level: 2
minutes: 6
title: Chuẩn bị lệnh cho một control plane mới gia nhập cluster HA
context: node `cp-1` (control plane), ssh sẵn
docs: Creating Highly Available Clusters with kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/
refs: ckabook-04
@@task
Cluster kubeadm đã cấu hình `controlPlaneEndpoint` trỏ tới load balancer. Token và khoá chứng chỉ lúc `kubeadm init` đều đã hết hạn.

Trên `cp-1`, tạo lại những gì cần thiết và ghi vào `/opt/course/32/join-cp.sh` một lệnh `kubeadm join` hoàn chỉnh để node mới gia nhập với vai trò control plane. Không cần chạy lệnh đó.
@@setup
Cần cluster kubeadm được khởi tạo với `--control-plane-endpoint`. Cluster không đặt giá trị này sẽ không tạo được lệnh join control plane hợp lệ.

```bash
sudo mkdir -p /opt/course/32 && sudo chown "$USER" /opt/course/32
```
@@solution
Control plane mới cần các CA và khoá dùng chung. `upload-certs` đưa chúng (đã mã hoá) vào Secret `kubeadm-certs` và in ra khoá giải mã ở dòng cuối.

```bash
KEY=$(sudo kubeadm init phase upload-certs --upload-certs | tail -1)
```

`token create` có thể in luôn lệnh join; thêm `--certificate-key` thì lệnh đó có cả `--control-plane`.

```bash
sudo kubeadm token create --print-join-command --certificate-key "$KEY" > /opt/course/32/join-cp.sh
```
@@check
```bash
cat /opt/course/32/join-cp.sh
# có: kubeadm join <load-balancer>:6443, --token, --discovery-token-ca-cert-hash,
# --control-plane và --certificate-key
kubectl -n kube-system get secret kubeadm-certs   # tồn tại
sudo kubeadm token list                           # có token mới còn hạn
```
@@traps
- Lệnh từ `kubeadm token create --print-join-command` không kèm `--certificate-key` chỉ join được worker.
- Secret `kubeadm-certs` tự bị xoá sau 2 giờ; khoá cũ dùng lại sẽ không giải mã được, phải chạy `upload-certs` lần nữa.
@@@ cka-ar-ha-03
comp: ar-ha
level: 3
minutes: 10
title: Loại một control plane đã hỏng vĩnh viễn khỏi cluster HA
context: node `cp-1`, control plane `cp-3` không còn khởi động được
docs: Operating etcd clusters for Kubernetes | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
docs: Creating Highly Available Clusters with kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/
refs: ckabook-05, ckabook-22
@@task
Cluster có ba control plane dùng stacked etcd. Máy `cp-3` đã hỏng đĩa và sẽ không quay lại.

1. Gỡ thành viên etcd của `cp-3` khỏi cụm etcd.
2. Xoá object Node `cp-3` khỏi cluster.
3. Ghi danh sách thành viên etcd còn lại (dạng bảng) vào `/opt/course/33/members.txt`.

Không làm gián đoạn `cp-1` và `cp-2`.
@@setup
Cần cluster tập ba control plane (`cp-1`, `cp-2`, `cp-3`). Tắt hẳn máy `cp-3` để giả lập hỏng phần cứng.

```bash
sudo mkdir -p /opt/course/33 && sudo chown "$USER" /opt/course/33
```
@@solution
Xác nhận trước: node nào `NotReady` và thành viên etcd nào ứng với nó. Hai trên ba thành viên còn sống nên cụm vẫn đủ quorum để thay đổi thành viên.

```bash
kubectl get nodes
ETCD=(sudo etcdctl --endpoints=https://127.0.0.1:2379
  --cacert=/etc/kubernetes/pki/etcd/ca.crt
  --cert=/etc/kubernetes/pki/etcd/server.crt
  --key=/etc/kubernetes/pki/etcd/server.key)
"${ETCD[@]}" member list -w table
```

Lấy đúng ID ở dòng có NAME là `cp-3`, gỡ nó, rồi xoá Node.

```bash
ID=$("${ETCD[@]}" member list | awk -F', ' '$3=="cp-3"{print $1}')
echo "$ID"
"${ETCD[@]}" member remove "$ID"
kubectl delete node cp-3
"${ETCD[@]}" member list -w table > /opt/course/33/members.txt
```

Ngoài phạm vi chấm, cluster thật còn phải bỏ `cp-3` khỏi backend của load balancer.
@@check
```bash
cat /opt/course/33/members.txt   # chỉ còn cp-1 và cp-2, started
kubectl get nodes                # không còn cp-3, hai control plane Ready
sudo etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  endpoint health --cluster      # hai endpoint healthy
```
@@traps
- `kubectl delete node` không bảo đảm gỡ thành viên etcd của một máy đã chết; bỏ qua `member remove` thì etcd vẫn tính ba thành viên.
- Gỡ nhầm một thành viên đang sống khi `cp-3` còn trong danh sách làm cụm mất quorum và API server ngừng ghi.
- `member remove` nhận ID dạng hex, không nhận tên node.
