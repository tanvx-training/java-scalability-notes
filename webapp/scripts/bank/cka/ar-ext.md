@@@ cka-ar-ext-01
comp: ar-ext
level: 1
minutes: 5
title: Trỏ crictl vào container runtime và tra container trên node
context: node `w-1`, ssh sẵn
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
docs: Container Runtimes | https://kubernetes.io/docs/setup/production-environment/container-runtimes/
refs: ckabook-02
@@task
Node `w-1` chạy containerd với socket `/run/containerd/containerd.sock`.

1. Cấu hình để `crictl` luôn dùng socket này cho cả runtime và image mà không cần truyền cờ.
2. Ghi ID của container `kube-proxy` đang chạy trên `w-1` vào `/opt/course/41/kube-proxy-id.txt`.
3. Ghi kết quả lệnh xem phiên bản của `crictl` (có tên và phiên bản runtime) vào `/opt/course/41/runtime.txt`.
@@setup
Cần một node dùng containerd và có `crictl`; `kube-proxy` chạy dạng DaemonSet như cluster kubeadm mặc định.

```bash
sudo mkdir -p /opt/course/41 && sudo chown "$USER" /opt/course/41
```
@@solution
`crictl` đọc cấu hình mặc định từ `/etc/crictl.yaml`.

```bash
sudo tee /etc/crictl.yaml <<'EOF'
runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
EOF
```

`-q` chỉ in ID, `--name` lọc theo tên container.

```bash
sudo crictl ps --name kube-proxy -q > /opt/course/41/kube-proxy-id.txt
sudo crictl version > /opt/course/41/runtime.txt
```
@@check
```bash
cat /etc/crictl.yaml                    # hai endpoint unix:///run/containerd/containerd.sock
cat /opt/course/41/kube-proxy-id.txt    # đúng một ID
cat /opt/course/41/runtime.txt          # RuntimeName: containerd, có RuntimeVersion
```
@@traps
- Endpoint phải có tiền tố `unix://`; ghi trần đường dẫn socket là dạng đã lỗi thời và dễ bị cảnh báo hoặc từ chối.
- `crictl ps -a` liệt kê cả container đã thoát, tệp ID có thể lẫn container `kube-proxy` cũ.
@@@ cka-ar-ext-02
comp: ar-ext
level: 2
minutes: 6
title: Xác định CNI và dải địa chỉ Pod mà cluster đang dùng
context: node `cp-1` (control plane), ssh sẵn
docs: Network Plugins | https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
@@task
Trước khi mở rộng mạng, cần ghi lại cấu hình CNI của cluster kubeadm này.

1. Ghi đường dẫn đầy đủ của tệp cấu hình CNI mà container runtime đang dùng trên `cp-1` vào `/opt/course/42/cni-file.txt`.
2. Ghi giá trị `type` của từng plugin trong chuỗi `plugins` của tệp đó (không tính `ipam`), mỗi dòng một giá trị theo đúng thứ tự, vào `/opt/course/42/plugins.txt`.
3. Ghi dải Pod CIDR của cả cluster mà `kube-controller-manager` được cấu hình vào `/opt/course/42/cluster-cidr.txt`.
4. Ghi Pod CIDR được cấp cho node `cp-1` vào `/opt/course/42/node-cidr.txt`.
@@setup
Cần cluster kubeadm khởi tạo với `--pod-network-cidr` và đã cài một CNI bất kỳ.

```bash
sudo mkdir -p /opt/course/42 && sudo chown "$USER" /opt/course/42
```
@@solution
Cấu hình CNI nằm trong `/etc/cni/net.d/`. Khi có nhiều tệp, containerd mặc định dùng tệp đứng đầu theo thứ tự tên trong số các tệp `.conf`, `.conflist`, `.json`.

```bash
sudo ls /etc/cni/net.d/
F=$(sudo ls /etc/cni/net.d/*.conflist /etc/cni/net.d/*.conf /etc/cni/net.d/*.json 2>/dev/null | sort | head -1)
echo "$F" > /opt/course/42/cni-file.txt
sudo cat "$F"
```

Đọc mảng `plugins` và chép lại `type` của từng phần tử bằng `vi /opt/course/42/plugins.txt`. Sau đó lấy hai dải địa chỉ, một từ manifest của controller manager, một từ object Node.

```bash
sudo grep -- '--cluster-cidr' /etc/kubernetes/manifests/kube-controller-manager.yaml \
  | cut -d= -f2 > /opt/course/42/cluster-cidr.txt
kubectl get node cp-1 -o jsonpath='{.spec.podCIDR}' > /opt/course/42/node-cidr.txt
```
@@check
```bash
cat /opt/course/42/cni-file.txt       # tệp đứng đầu trong /etc/cni/net.d/
cat /opt/course/42/plugins.txt        # ví dụ với flannel: flannel rồi portmap
cat /opt/course/42/cluster-cidr.txt   # ví dụ 10.244.0.0/16
cat /opt/course/42/node-cidr.txt      # một dải con nằm trong cluster CIDR
```
@@traps
- `/opt/cni/bin/` chứa file thực thi của mọi plugin đã cài, không cho biết plugin nào đang được cấu hình dùng.
- `--service-cluster-ip-range` là dải của Service, không phải dải của Pod.
- Một số CNI tự quản IPAM riêng, nên địa chỉ Pod thực tế có thể không nằm trong `spec.podCIDR`; đề hỏi giá trị cấu hình nào thì ghi đúng giá trị đó.
@@@ cka-ar-ext-03
comp: ar-ext
level: 2
minutes: 6
title: Đối chiếu CSI driver trong cluster rồi tạo StorageClass phù hợp
context: tài nguyên cấp cluster, kubectl từ control plane
docs: Volumes - CSI | https://kubernetes.io/docs/concepts/storage/volumes/#csi
docs: Storage Classes | https://kubernetes.io/docs/concepts/storage/storage-classes/
refs: ckabook-16
@@task
Cluster đã đăng ký vài CSI driver.

1. Ghi tên các CSIDriver không cần bước attach volume vào node vào `/opt/course/43/no-attach.txt`, mỗi dòng một tên.
2. Tạo StorageClass `archive-files` dùng CSI driver mà StorageClass `shared-files` đang dùng, với `reclaimPolicy` là `Retain` và chỉ tạo volume khi đã có Pod dùng claim. Không sửa `shared-files`.
@@setup
Các object CSIDriver dưới đây chỉ để tập tra cứu, không có driver thật đứng sau.

```bash
kubectl apply -f - <<'EOF'
apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata:
  name: files.csi.lab.local
spec:
  attachRequired: false
---
apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata:
  name: block.csi.lab.local
spec:
  attachRequired: true
---
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: shared-files
provisioner: files.csi.lab.local
EOF
sudo mkdir -p /opt/course/43 && sudo chown "$USER" /opt/course/43
```
@@solution
Thông tin cần tìm nằm ở `spec.attachRequired` của object CSIDriver.

```bash
kubectl get csidrivers --no-headers \
  -o custom-columns=NAME:.metadata.name,ATTACH:.spec.attachRequired \
  | awk '$2=="false"{print $1}' > /opt/course/43/no-attach.txt
kubectl get storageclass shared-files -o jsonpath='{.provisioner}{"\n"}'
```

StorageClass không có lệnh `create` imperative nên viết YAML. "Chỉ tạo volume khi đã có Pod dùng claim" là `WaitForFirstConsumer`.

```bash
kubectl apply -f - <<'EOF'
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: archive-files
provisioner: files.csi.lab.local
reclaimPolicy: Retain
volumeBindingMode: WaitForFirstConsumer
EOF
```
@@check
```bash
cat /opt/course/43/no-attach.txt      # có files.csi.lab.local, không có block.csi.lab.local
kubectl get sc archive-files          # PROVISIONER files.csi.lab.local, Retain, WaitForFirstConsumer
kubectl get sc shared-files           # không đổi: Delete, Immediate
```
@@traps
- Bỏ trống `reclaimPolicy` thì giá trị mặc định là `Delete`, xoá PVC sẽ xoá luôn dữ liệu.
- `provisioner`, `reclaimPolicy`, `volumeBindingMode` nằm ở cấp ngoài cùng của StorageClass, không nằm dưới `spec`.
@@@ cka-ar-ext-04
comp: ar-ext
level: 3
minutes: 10
title: Pod trên một node kẹt ở ContainerCreating
context: node `w-1`, namespace `edge-44`
docs: Network Plugins | https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: ckabook-22
@@task
Sau một lần thử chuyển đổi mạng, các Pod mới trên node `w-1` không khởi động được, trong khi node vẫn báo `Ready`. Deployment `probe-web` trong namespace `edge-44` là một ví dụ.

Tìm nguyên nhân và sửa để cả hai Pod của `probe-web` chạy trên `w-1`, dùng lại đúng CNI mà cluster đang dùng. Không sửa Deployment và không cài thêm plugin mới.
@@setup
Chạy khối đầu trên node `w-1`, khối sau từ nơi có kubeconfig. Cluster cần dùng containerd và một CNI không tự đổi tên tệp cấu hình lạ (Cilium ở chế độ exclusive sẽ làm vậy).

```bash
sudo tee /etc/cni/net.d/00-migrate.conflist <<'EOF'
{
  "cniVersion": "0.3.1",
  "name": "migrate",
  "plugins": [{ "type": "fastnet" }]
}
EOF
```

```bash
kubectl create namespace edge-44
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: probe-web
  namespace: edge-44
spec:
  replicas: 2
  selector:
    matchLabels:
      app: probe-web
  template:
    metadata:
      labels:
        app: probe-web
    spec:
      nodeSelector:
        kubernetes.io/hostname: w-1
      containers:
      - name: web
        image: nginx:1.27-alpine
EOF
```
@@solution
Bắt đầu từ event của Pod. `ContainerCreating` kéo dài thường có event `FailedCreatePodSandBox` nói rõ bước nào hỏng.

```bash
kubectl -n edge-44 get pods -o wide
kubectl -n edge-44 describe pod -l app=probe-web | grep -A8 '^Events'
```

Event báo không tìm thấy plugin `fastnet` trong `/opt/cni/bin`, tức là runtime đang đọc một cấu hình CNI trỏ tới plugin không tồn tại. Kiểm trên node.

```bash
# trên w-1
ls -l /etc/cni/net.d/ /opt/cni/bin/
cat /etc/cni/net.d/00-migrate.conflist
```

Tệp `00-migrate.conflist` đứng trước cấu hình thật nên được chọn. Chuyển nó ra khỏi thư mục thay vì xoá để còn đối chiếu.

```bash
# trên w-1
sudo mv /etc/cni/net.d/00-migrate.conflist /root/
```

containerd theo dõi thư mục này và nạp lại, kubelet tự thử lại. Nếu sau một phút Pod vẫn kẹt thì chạy `sudo systemctl restart containerd` trên `w-1`, hoặc xoá Pod để Deployment tạo lại ngay.
@@check
```bash
kubectl -n edge-44 get pods -o wide      # hai Pod Running trên w-1, có IP
kubectl get node w-1                     # Ready
# trên w-1
ls /etc/cni/net.d/                       # không còn 00-migrate.conflist, cấu hình CNI cũ còn nguyên
```
@@traps
- Node `Ready` không có nghĩa CNI đúng: cấu hình đọc được nhưng trỏ tới plugin thiếu chỉ lộ ra khi tạo sandbox Pod.
- Xoá cả thư mục `/etc/cni/net.d/` làm mất luôn cấu hình thật và node chuyển sang `NotReady`.
