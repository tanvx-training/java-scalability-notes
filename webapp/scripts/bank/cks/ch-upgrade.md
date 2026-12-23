@@@ cks-ch-upgrade-01
comp: ch-upgrade
level: 1
minutes: 5
title: Kiểm kê phiên bản cluster và bản vá mới nhất đang có
context: node `cp-1` (control plane), ssh sẵn
docs: Upgrading kubeadm clusters | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
refs: cks-study-guide, ckabook-04
@@task
Đội bảo mật cần biết cluster có đang chậm bản vá hay không. Cluster đang chạy dòng 1.36 và kho gói apt trên `cp-1` đã trỏ sẵn tới dòng đó.

1. Ghi tên từng node và phiên bản kubelet của nó vào `/opt/course/7/nodes.txt`, mỗi node một dòng.
2. Ghi phiên bản gói `kubeadm` mới nhất mà kho apt hiện cung cấp (dạng như apt hiển thị) vào `/opt/course/7/latest.txt`.

Không nâng cấp gì.
@@setup
Cần cluster kubeadm chạy Kubernetes 1.36.x trên Ubuntu hoặc Debian, cài gói từ `pkgs.k8s.io`.

```bash
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Phiên bản kubelet nằm trong `status.nodeInfo` của Node, lấy bằng `custom-columns` để ra đúng hai cột.

```bash
kubectl get nodes --no-headers \
  -o custom-columns=NAME:.metadata.name,KUBELET:.status.nodeInfo.kubeletVersion \
  > /opt/course/7/nodes.txt
```

Cập nhật chỉ mục apt trước khi hỏi, nếu không sẽ đọc danh sách cũ. `apt-cache madison` liệt kê bản mới nhất ở dòng đầu.

```bash
sudo apt-get update
apt-cache madison kubeadm | awk 'NR==1{print $3}' > /opt/course/7/latest.txt
```
@@check
```bash
cat /opt/course/7/nodes.txt      # mỗi node một dòng: tên và v1.36.x
cat /opt/course/7/latest.txt     # dạng 1.36.x-y.z
apt-cache policy kubeadm         # Candidate trùng với latest.txt, Installed không đổi
```
@@traps
- Bỏ qua `apt-get update`: chỉ mục cũ không có bản vá vừa phát hành, tệp kết quả thiếu đúng bản cần nâng.
- Lấy cột `VERSION` của `kubectl get nodes` rồi coi đó là phiên bản control plane; đó chỉ là phiên bản kubelet của từng node.

@@@ cks-ch-upgrade-02
comp: ch-upgrade
level: 2
minutes: 8
title: Đưa worker node lên cùng phiên bản với control plane
context: node `cp-1` (control plane) và worker `node-1`, ssh sẵn
docs: Upgrading Linux nodes | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/upgrading-linux-nodes/
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
refs: ckabook-04, cks-cheat-sheet
@@task
Control plane đã chạy Kubernetes 1.37.x nhưng worker `node-1` vẫn ở 1.36.x và thiếu các bản vá.

1. Đưa `node-1` ra khỏi phục vụ một cách an toàn.
2. Nâng `kubeadm`, cấu hình node, `kubelet` và `kubectl` trên `node-1` lên đúng phiên bản 1.37.x của control plane.
3. Cho `node-1` nhận Pod trở lại. Các gói `kubeadm`, `kubelet`, `kubectl` phải ở trạng thái hold.
@@setup
Cần cluster kubeadm trên Ubuntu hoặc Debian có control plane `cp-1` đã nâng lên 1.37.x và worker `node-1` còn ở 1.36.x (ví dụ dựng 1.36 rồi chỉ nâng control plane).
@@solution
Drain từ máy có quyền quản trị cluster, rồi mới đăng nhập vào node để đổi kho gói sang dòng 1.37 (mỗi minor có một kho riêng).

```bash
kubectl get nodes
kubectl drain node-1 --ignore-daemonsets --delete-emptydir-data
ssh node-1
```

Trên `node-1`: chọn đúng phiên bản gói khớp với control plane (bản mà `kubectl get nodes` hiện cho `cp-1`; thay giá trị `TARGET` cho đúng).

```bash
sudo sed -i 's#/v1\.36/#/v1.37/#' /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
TARGET=1.37.0   # phiên bản của cp-1, không có chữ v
VER=$(apt-cache madison kubeadm | awk -v p="$TARGET-" 'index($3, p) == 1 {print $3; exit}')
sudo apt-mark unhold kubeadm kubelet kubectl
sudo apt-get install -y kubeadm="$VER"
sudo kubeadm upgrade node
sudo apt-get install -y kubelet="$VER" kubectl="$VER"
sudo apt-mark hold kubeadm kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
exit
```

Quay lại `cp-1` và mở lại node.

```bash
kubectl uncordon node-1
```
@@check
```bash
kubectl get nodes                 # node-1 Ready, không còn SchedulingDisabled, VERSION trùng cp-1
ssh node-1 apt-mark showhold      # kubeadm, kubectl, kubelet
ssh node-1 kubeadm version -o short   # v1.37.x
```
@@traps
- Chạy `kubeadm upgrade apply` trên worker: lệnh đó dành cho control plane đầu tiên, worker dùng `kubeadm upgrade node`.
- Quên đổi kho apt sang `v1.37`: apt chỉ thấy các gói 1.36 và không có phiên bản cần cài.
- Cài kubelet mới mà không `daemon-reload` và `restart`: tiến trình cũ vẫn chạy, `kubectl get nodes` vẫn hiện bản cũ.

@@@ cks-ch-upgrade-03
comp: ch-upgrade
level: 2
minutes: 8
title: Chuẩn bị node cho bảo trì khi việc drain không tiến triển
context: namespace `checkout-12`; worker `node-1` và `node-2`
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
refs: ckabook-04, cks-cheat-sheet
@@task
`node-1` cần được drain để nâng phiên bản vá lỗ hổng. Trong namespace `checkout-12` có Deployment `cart` và một PodDisruptionBudget `cart-pdb`.

1. Drain `node-1`.
2. Không được sửa hay xoá `cart-pdb`, không dùng cách xoá Pod bỏ qua eviction, và luôn giữ ít nhất 2 Pod `cart` sẵn sàng.
3. Để `node-1` ở trạng thái không nhận Pod mới.
@@setup
```bash
kubectl create namespace checkout-12
kubectl cordon node-2
kubectl -n checkout-12 create deployment cart --image=nginx:1.27-alpine --replicas=2
kubectl -n checkout-12 rollout status deployment/cart
kubectl -n checkout-12 create poddisruptionbudget cart-pdb --selector=app=cart --min-available=2
kubectl uncordon node-2
```
@@solution
Chạy drain trước để thấy lý do bị kẹt, rồi xem PDB.

```bash
kubectl drain node-1 --ignore-daemonsets --delete-emptydir-data --timeout=30s
kubectl -n checkout-12 get pdb cart-pdb
```

`ALLOWED DISRUPTIONS` bằng 0 vì có đúng 2 replica mà `minAvailable` là 2, nên eviction luôn bị từ chối. Thêm một replica: node đã bị cordon nên Pod mới lên `node-2`, sau đó PDB cho phép evict từng Pod.

```bash
kubectl -n checkout-12 scale deployment cart --replicas=3
kubectl -n checkout-12 rollout status deployment/cart
kubectl drain node-1 --ignore-daemonsets --delete-emptydir-data
```
@@check
```bash
kubectl get node node-1                              # Ready,SchedulingDisabled
kubectl -n checkout-12 get pods -o wide              # 3 Pod Running trên node-2
kubectl -n checkout-12 get pdb cart-pdb              # MIN AVAILABLE 2, ALLOWED DISRUPTIONS 1
```
@@traps
- Dùng `--disable-eviction` hoặc xoá Pod bằng tay để vượt PDB: đề cấm và dịch vụ có thể còn ít hơn 2 Pod.
- `--force` không vượt được PDB; cờ này chỉ cho phép xoá Pod không do controller nào quản lý.
- Chạy `kubectl uncordon node-1` sau khi drain xong làm node nhận Pod trở lại trước khi nâng cấp.

@@@ cks-ch-upgrade-04
comp: ch-upgrade
level: 3
minutes: 12
title: Nâng control plane từ 1.36 lên 1.37
context: node `cp-1` (control plane), ssh sẵn
docs: Upgrading kubeadm clusters | https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
refs: ckabook-04, cks-study-guide
@@task
Cluster đang chạy 1.36.x. Vì lý do bảo mật, hãy nâng riêng node `cp-1` lên bản 1.37.x mới nhất có trong kho gói chính thức.

1. Nâng các thành phần control plane, `kubelet` và `kubectl` trên `cp-1`. Không nâng worker.
2. Kết thúc với `cp-1` ở trạng thái `Ready`, nhận Pod được như trước, các gói Kubernetes ở trạng thái hold.
3. Ghi phiên bản `kubelet` mới của `cp-1` vào `/opt/course/8/cp-version.txt`.
@@setup
Cần cluster kubeadm một control plane `cp-1` chạy 1.36.x trên Ubuntu hoặc Debian. Nên chụp snapshot máy ảo tập trước khi làm.

```bash
sudo mkdir -p /opt/course/8 && sudo chown "$USER" /opt/course/8
```
@@solution
Thứ tự bắt buộc: kubeadm trước, rồi `kubeadm upgrade apply`, cuối cùng mới tới kubelet và kubectl. Bắt đầu bằng việc đổi kho apt sang minor mới.

```bash
sudo sed -i 's#/v1\.36/#/v1.37/#' /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
VER=$(apt-cache madison kubeadm | awk 'NR==1{print $3}')
sudo apt-mark unhold kubeadm
sudo apt-get install -y kubeadm="$VER"
sudo apt-mark hold kubeadm
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply "v${VER%-*}"
```

Drain node rồi nâng kubelet và kubectl.

```bash
kubectl drain cp-1 --ignore-daemonsets --delete-emptydir-data
sudo apt-mark unhold kubelet kubectl
sudo apt-get install -y kubelet="$VER" kubectl="$VER"
sudo apt-mark hold kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 3; done
kubectl uncordon cp-1
kubectl get node cp-1 -o jsonpath='{.status.nodeInfo.kubeletVersion}' > /opt/course/8/cp-version.txt
```
@@check
```bash
kubectl get nodes                        # cp-1 Ready v1.37.x; worker vẫn v1.36.x
kubectl version                          # Server Version v1.37.x
apt-mark showhold                        # kubeadm, kubectl, kubelet
cat /opt/course/8/cp-version.txt         # v1.37.x
```
@@traps
- Chạy `kubeadm upgrade apply` khi gói kubeadm còn 1.36: lệnh bị từ chối vì phiên bản đích thuộc minor mới hơn chính kubeadm đang chạy.
- Ghi tệp phiên bản ngay sau khi restart kubelet: trạng thái Node có thể chưa cập nhật, kiểm lại bằng `kubectl get nodes`.
- Quên `kubectl uncordon cp-1` sau khi nâng: node vẫn `SchedulingDisabled` và bài bị coi là chưa xong.
