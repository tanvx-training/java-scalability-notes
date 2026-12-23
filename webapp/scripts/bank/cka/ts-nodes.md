@@@ cka-ts-nodes-01
comp: ts-nodes
level: 1
minutes: 3
title: Pod của Deployment `storefront` nằm Pending trên node đã chỉ định
context: namespace `shop-02`, node `node-1`
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
refs: ckabook-22
@@task
Deployment `storefront` trong namespace `shop-02` phải chạy 3 replica trên `node-1` (đã khai báo bằng `nodeSelector`), nhưng mọi Pod đang ở trạng thái `Pending`.

Tìm nguyên nhân và khắc phục để cả 3 Pod chạy trên `node-1`. Không sửa Deployment `storefront`.
@@setup
Cluster tập có control plane `cp-1` và hai worker `node-1`, `node-2`.

```bash
kubectl cordon node-1
kubectl create namespace shop-02
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: storefront
  namespace: shop-02
spec:
  replicas: 3
  selector:
    matchLabels:
      app: storefront
  template:
    metadata:
      labels:
        app: storefront
    spec:
      nodeSelector:
        kubernetes.io/hostname: node-1
      containers:
      - name: nginx
        image: nginx:1.27-alpine
EOF
```
@@solution
Bắt đầu từ sự kiện của một Pod Pending để biết scheduler từ chối node vì lý do gì, rồi nhìn trạng thái node.

```bash
kubectl -n shop-02 describe pod -l app=storefront | grep -A5 Events
kubectl get nodes
```

`node-1` hiển thị `Ready,SchedulingDisabled`, tức node đã bị cordon. Bỏ cordon là đủ; scheduler tự xếp các Pod đang chờ.

```bash
kubectl uncordon node-1
kubectl -n shop-02 rollout status deployment storefront
```
@@check
```bash
kubectl get node node-1                  # STATUS là Ready, không còn SchedulingDisabled
kubectl -n shop-02 get pods -o wide      # 3 Pod Running, cột NODE là node-1
```
@@traps
- Xoá `nodeSelector` để Pod chạy sang node khác làm Pod hết Pending nhưng trái đề: không được sửa Deployment và Pod phải chạy trên `node-1`.
- `Ready,SchedulingDisabled` vẫn có chữ `Ready`, lướt nhanh dễ cho là node bình thường và đi tìm lỗi ở image hay resource.

@@@ cka-ts-nodes-02
comp: ts-nodes
level: 1
minutes: 4
title: Thống kê các node sẵn sàng nhận Pod thông thường
context: toàn cluster, ghi kết quả trên máy đang dùng `kubectl`
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
refs: ckabook-14
@@task
Xác định các node đang ở trạng thái `Ready` và không mang taint nào có effect `NoSchedule`.

1. Ghi tên các node đó, mỗi tên một dòng, vào tệp `/opt/course/2/schedulable.txt`.
2. Ghi số lượng node đó (chỉ một con số) vào tệp `/opt/course/2/count.txt`.
@@setup
Cluster tập có control plane `cp-1` (giữ taint mặc định của kubeadm) và hai worker `node-1`, `node-2`, cả ba đều `Ready`.

```bash
kubectl taint node node-1 tier=spot:PreferNoSchedule
kubectl taint node node-2 dedicated=batch:NoSchedule
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
In tên, trạng thái `Ready` và danh sách effect của từng node trên một dòng để lọc một lần, không phải `describe` từng node.

```bash
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.conditions[?(@.type=="Ready")].status}{"\t"}{.spec.taints[*].effect}{"\n"}{end}'
```

Lọc node có `Ready` bằng `True` và không có effect đúng bằng `NoSchedule`, rồi đếm số dòng.

```bash
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.conditions[?(@.type=="Ready")].status}{"\t"}{.spec.taints[*].effect}{"\n"}{end}' \
  | awk -F'\t' '$2=="True" && $3 !~ /(^| )NoSchedule( |$)/ {print $1}' > /opt/course/2/schedulable.txt
wc -l < /opt/course/2/schedulable.txt | tr -d ' ' > /opt/course/2/count.txt
```

Cluster nhỏ thì có thể đọc output của lệnh đầu và ghi tay bằng `echo`.
@@check
```bash
cat /opt/course/2/schedulable.txt   # chỉ có node-1
cat /opt/course/2/count.txt         # 1
```
@@traps
- `grep -v NoSchedule` loại luôn node chỉ có `PreferNoSchedule` vì chuỗi này chứa `NoSchedule`, khiến đáp án thiếu `node-1`.
- `kubectl get nodes` không hiện taint: chỉ nhìn cột `STATUS` sẽ đếm cả control plane và `node-2`.

@@@ cka-ts-nodes-03
comp: ts-nodes
level: 1
minutes: 4
title: Worker `node-1` chuyển sang NotReady
context: node `node-1`, ssh sẵn
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
refs: ckabook-22
@@task
Node `node-1` đang báo `NotReady`.

Tìm nguyên nhân và đưa node về trạng thái `Ready`. Cách khắc phục phải còn hiệu lực sau khi node khởi động lại.
@@setup
Cần cluster tập dựng bằng kubeadm trên máy ảo. Chạy trên `node-1`.

```bash
sudo systemctl disable --now kubelet
```
@@solution
Xem điều kiện của node trước: `Kubelet stopped posting node status` nghĩa là API server không còn nhận heartbeat, nên phải vào node kiểm tra kubelet.

```bash
kubectl describe node node-1 | grep -A8 Conditions
ssh node-1
sudo systemctl status kubelet
```

Service ở trạng thái `inactive (dead)` và `disabled`. Dùng `enable --now` để vừa chạy ngay vừa tự chạy sau khi khởi động lại.

```bash
sudo systemctl enable --now kubelet
sudo systemctl is-active kubelet
exit
```
@@check
```bash
kubectl get node node-1                 # Ready (chờ vài chục giây)
ssh node-1 systemctl is-enabled kubelet # enabled
ssh node-1 systemctl is-active kubelet  # active
```
@@traps
- Chỉ `systemctl start kubelet` thì node Ready ngay nhưng service vẫn `disabled`; sau khi khởi động lại node lại `NotReady`.
- Quên `exit` khỏi `node-1` rồi làm bài kế tiếp trên nhầm máy, lệnh `kubectl` ở worker thường không có kubeconfig.

@@@ cka-ts-nodes-04
comp: ts-nodes
level: 1
minutes: 5
title: Node `node-2` NotReady dù kubelet vẫn đang chạy
context: node `node-2`, ssh sẵn
docs: Container Runtimes | https://kubernetes.io/docs/setup/production-environment/container-runtimes/
docs: Debugging with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: ckabook-22
@@task
Node `node-2` báo `NotReady`. Người trực ca trước đã kiểm tra và thấy service `kubelet` vẫn `active`.

Tìm nguyên nhân, đưa `node-2` về `Ready` và bảo đảm lỗi không tái diễn sau khi node khởi động lại.
@@setup
Cần cluster tập dựng bằng kubeadm trên máy ảo, container runtime là containerd. Chạy trên `node-2`.

```bash
sudo systemctl disable --now containerd
```
@@solution
Kubelet sống mà node vẫn lỗi thì xem log của nó và thử gọi thẳng container runtime.

```bash
ssh node-2
sudo journalctl -u kubelet -n 30 --no-pager
sudo systemctl status containerd
```

Log báo không kết nối được tới socket của containerd, còn service `containerd` đang `inactive` và `disabled`. Bật lại cả hai thuộc tính.

```bash
sudo systemctl enable --now containerd
sudo crictl --runtime-endpoint unix:///run/containerd/containerd.sock ps
exit
```
@@check
```bash
kubectl get node node-2                    # Ready
ssh node-2 systemctl is-active containerd  # active
ssh node-2 systemctl is-enabled containerd # enabled
```
@@traps
- Restart `kubelet` nhiều lần không giải quyết được gì vì thứ đang dừng là `containerd`.
- `docker ps` không dùng để kiểm tra node chạy containerd; công cụ đúng là `crictl`.

@@@ cka-ts-nodes-05
comp: ts-nodes
level: 2
minutes: 6
title: Kubelet trên `node-1` khởi động lại liên tục sau đợt chỉnh hệ điều hành
context: node `node-1`, ssh sẵn
docs: Swap memory management | https://kubernetes.io/docs/concepts/cluster-administration/swap-memory-management/
docs: Troubleshooting kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/troubleshooting-kubeadm/
refs: ckabook-22
@@task
Sau khi đội hạ tầng chỉnh cấu hình hệ điều hành, node `node-1` chuyển sang `NotReady` và service `kubelet` liên tục khởi động lại.

Đưa node về `Ready`. Không sửa cấu hình của kubelet; hãy đưa hệ điều hành về trạng thái kubelet chấp nhận, và giữ được trạng thái đó sau khi khởi động lại.
@@setup
Cần cluster tập kubeadm trên máy ảo với cấu hình kubelet mặc định. Chạy trên `node-1`.

```bash
sudo fallocate -l 512M /swap-lab
sudo chmod 600 /swap-lab
sudo mkswap /swap-lab
sudo swapon /swap-lab
echo '/swap-lab none swap sw 0 0' | sudo tee -a /etc/fstab
sudo systemctl restart kubelet
```
@@solution
Service tự khởi động lại liên tục thì nguyên nhân nằm trong log của nó.

```bash
ssh node-1
sudo journalctl -u kubelet -n 40 --no-pager | grep -i swap
swapon --show
```

Kubelet từ chối chạy khi swap đang bật (`failSwapOn` mặc định là `true`). Tắt swap ngay, rồi comment dòng swap trong `/etc/fstab` để không bật lại khi khởi động.

```bash
sudo swapoff -a
sudo sed -i '/\sswap\s/s/^[^#]/#&/' /etc/fstab
grep swap /etc/fstab
sudo systemctl restart kubelet
exit
```
@@check
```bash
ssh node-1 swapon --show                 # không in gì
ssh node-1 "grep swap /etc/fstab"        # mọi dòng swap bắt đầu bằng #
kubectl get node node-1                  # Ready
```
@@traps
- Chỉ chạy `swapoff -a` mà không sửa `/etc/fstab` thì sau khi khởi động lại swap bật trở lại và node lại `NotReady`.
- Đặt `failSwapOn: false` trong `/var/lib/kubelet/config.yaml` làm node Ready nhưng trái yêu cầu không sửa cấu hình kubelet.

@@@ cka-ts-nodes-06
comp: ts-nodes
level: 2
minutes: 7
title: Kubelet trên `node-2` không khởi động được
context: node `node-2`, ssh sẵn
docs: Kubelet Configuration | https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/
docs: PKI certificates and requirements | https://kubernetes.io/docs/setup/best-practices/certificates/
refs: ckabook-22
@@task
Node `node-2` đang `NotReady`; `kubelet` trên node này không giữ được trạng thái chạy.

Tìm lỗi và sửa để node trở lại `Ready`. Không chạy lại `kubeadm join` hay `kubeadm reset`.
@@setup
Cần cluster tập kubeadm trên máy ảo. Chạy trên `node-2`.

```bash
sudo sed -i 's#/etc/kubernetes/pki/ca.crt#/etc/kubernetes/pki/cluster-ca.crt#' /var/lib/kubelet/config.yaml
sudo systemctl restart kubelet
```
@@solution
Đọc dòng lỗi cuối trong log của kubelet; nó thường chỉ thẳng tệp đang hỏng.

```bash
ssh node-2
sudo systemctl status kubelet
sudo journalctl -u kubelet -n 30 --no-pager
```

Log báo không đọc được CA `/etc/kubernetes/pki/cluster-ca.crt` vì tệp không tồn tại. Kiểm tra tên tệp thật và chỗ khai báo trong cấu hình kubelet.

```bash
ls /etc/kubernetes/pki/
sudo grep -n clientCAFile /var/lib/kubelet/config.yaml
```

Sửa về đúng `ca.crt` rồi restart. Đây là thay đổi ở tệp cấu hình, không phải unit file, nên không cần `daemon-reload`.

```bash
sudo sed -i 's#/etc/kubernetes/pki/cluster-ca.crt#/etc/kubernetes/pki/ca.crt#' /var/lib/kubelet/config.yaml
sudo systemctl restart kubelet
sudo systemctl is-active kubelet
exit
```
@@check
```bash
ssh node-2 systemctl is-active kubelet   # active (kiểm lại sau khoảng 20 giây)
kubectl get node node-2                  # Ready
```
@@traps
- Kiểm `is-active` ngay sau restart có thể thấy `active` rồi service chết sau vài giây; kiểm lại và xem trạng thái node.
- Sao chép một chứng chỉ khác thành `cluster-ca.crt` để hết lỗi đọc tệp là chữa sai chỗ, API server sẽ không còn được xác thực đúng khi gọi kubelet.

@@@ cka-ts-nodes-07
comp: ts-nodes
level: 2
minutes: 7
title: Node `node-1` ngừng gửi trạng thái dù các service đều đang chạy
context: node `node-1`, ssh sẵn
docs: Troubleshooting Clusters | https://kubernetes.io/docs/tasks/debug/debug-cluster/
refs: ckabook-22
@@task
Node `node-1` ở trạng thái `NotReady` với thông báo `Kubelet stopped posting node status`, trong khi `kubelet` và `containerd` trên node đều `active`.

Tìm nguyên nhân và đưa node về `Ready`. API server của cluster lắng nghe ở cổng mặc định `6443`.
@@setup
Cần cluster tập kubeadm trên máy ảo. Chạy trên `node-1`.

```bash
sudo sed -i 's/:6443$/:6444/' /etc/kubernetes/kubelet.conf
sudo systemctl restart kubelet
```
@@solution
Service chạy mà node không báo trạng thái thì kubelet đang không nói chuyện được với API server. Log sẽ cho biết địa chỉ nó đang gọi.

```bash
ssh node-1
sudo journalctl -u kubelet -n 30 --no-pager
```

Log đầy lỗi `connection refused` tới cổng `6444`. Địa chỉ API server của kubelet nằm trong kubeconfig `/etc/kubernetes/kubelet.conf`.

```bash
sudo grep server: /etc/kubernetes/kubelet.conf
sudo sed -i 's/:6444$/:6443/' /etc/kubernetes/kubelet.conf
sudo systemctl restart kubelet
exit
```
@@check
```bash
ssh node-1 "sudo grep server: /etc/kubernetes/kubelet.conf"   # kết thúc bằng :6443
kubectl get node node-1                                        # Ready
```
@@traps
- Sửa `kubelet.conf` mà không restart kubelet thì tiến trình vẫn dùng địa chỉ cũ.
- Tìm lỗi trong `/var/lib/kubelet/config.yaml` không ra, vì địa chỉ API server nằm ở `/etc/kubernetes/kubelet.conf`.

@@@ cka-ts-nodes-08
comp: ts-nodes
level: 2
minutes: 5
title: Workload dành riêng cho `node-1` không được xếp lịch
context: namespace `media-08`, node `node-1`
docs: Taints and Tolerations | https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
refs: ckabook-14
@@task
`node-1` được dành riêng cho đội media. Deployment `transcoder` trong namespace `media-08` phải chạy 2 replica trên node này nhưng các Pod đang `Pending`.

Khắc phục để cả 2 Pod `Running` trên `node-1`. Không sửa Deployment, và `node-1` vẫn phải từ chối các Pod không thuộc đội media.
@@setup
Cluster tập có control plane `cp-1` và hai worker `node-1`, `node-2`.

```bash
kubectl taint node node-1 dedicated=media:NoSchedule
kubectl taint node node-1 maintenance=disk-swap:NoSchedule
kubectl create namespace media-08
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: transcoder
  namespace: media-08
spec:
  replicas: 2
  selector:
    matchLabels:
      app: transcoder
  template:
    metadata:
      labels:
        app: transcoder
    spec:
      nodeSelector:
        kubernetes.io/hostname: node-1
      tolerations:
      - key: dedicated
        operator: Equal
        value: media
        effect: NoSchedule
      containers:
      - name: worker
        image: busybox:1.36
        command: ["sleep", "3600"]
EOF
```
@@solution
Đối chiếu taint của node với toleration mà Pod đang có.

```bash
kubectl describe node node-1 | grep -A3 Taints
kubectl -n media-08 get deployment transcoder -o jsonpath='{.spec.template.spec.tolerations}'
```

Pod chỉ tolerate `dedicated=media`. Taint `maintenance=disk-swap` còn sót lại sau bảo trì là thứ chặn lịch, nên chỉ gỡ đúng taint đó (dấu `-` ở cuối).

```bash
kubectl taint node node-1 maintenance=disk-swap:NoSchedule-
kubectl -n media-08 rollout status deployment transcoder
```
@@check
```bash
kubectl -n media-08 get pods -o wide                         # 2 Pod Running trên node-1
kubectl get node node-1 -o jsonpath='{.spec.taints[*].key}'  # chỉ còn dedicated
```
@@traps
- Gỡ cả taint `dedicated` khiến node nhận mọi Pod, trái yêu cầu dành riêng cho đội media.
- Thiếu dấu `-` cuối lệnh `kubectl taint` thì thành lệnh thêm taint, và lệnh báo lỗi vì taint đã tồn tại chứ không gỡ gì.

@@@ cka-ts-nodes-09
comp: ts-nodes
level: 2
minutes: 8
title: Chỉ một phần Pod của `report-worker` chạy được trên `node-1`
context: namespace `analytics-09`, node `node-1` (ssh sẵn)
docs: Kubelet Configuration | https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/
refs: ckabook-22
@@task
Deployment `report-worker` trong namespace `analytics-09` yêu cầu 6 replica trên `node-1`, nhưng một số Pod đứng mãi ở `Pending` dù các Pod không khai báo `requests` và node còn thừa CPU, bộ nhớ.

Sửa nguyên nhân ở phía node để cả 6 Pod `Running`. Giá trị bị sai phải được đưa về mức `110`. Không sửa Deployment.
@@setup
Cần cluster tập kubeadm trên máy ảo, có hai worker `node-1`, `node-2`. Chạy trên `node-1`:

```bash
sudo sed -i '/^maxPods:/d' /var/lib/kubelet/config.yaml
echo 'maxPods: 6' | sudo tee -a /var/lib/kubelet/config.yaml
sudo systemctl restart kubelet
```

Chạy trên máy dùng `kubectl`:

```bash
kubectl create namespace analytics-09
kubectl apply -f - <<'EOF'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: report-worker
  namespace: analytics-09
spec:
  replicas: 6
  selector:
    matchLabels:
      app: report-worker
  template:
    metadata:
      labels:
        app: report-worker
    spec:
      nodeSelector:
        kubernetes.io/hostname: node-1
      containers:
      - name: pause
        image: registry.k8s.io/pause:3.10
EOF
```
@@solution
Lý do Pending nằm trong sự kiện của Pod; ở đây scheduler báo `Too many pods`.

```bash
kubectl -n analytics-09 get pods
kubectl -n analytics-09 describe pod -l app=report-worker | grep -i 'too many pods'
kubectl get node node-1 -o jsonpath='{.status.allocatable.pods}{"\n"}'
```

Số Pod tối đa của node do kubelet quyết định qua `maxPods`. Sửa trong tệp cấu hình rồi restart kubelet.

```bash
ssh node-1
sudo grep -n maxPods /var/lib/kubelet/config.yaml
sudo sed -i 's/^maxPods:.*/maxPods: 110/' /var/lib/kubelet/config.yaml
sudo systemctl restart kubelet
exit
```
@@check
```bash
kubectl get node node-1 -o jsonpath='{.status.allocatable.pods}{"\n"}'   # 110
kubectl -n analytics-09 get pods -o wide                                  # 6 Pod Running trên node-1
```
@@traps
- `kubectl edit node` để sửa `allocatable.pods` không có tác dụng: kubelet là bên ghi trạng thái này từ cấu hình của nó.
- Xoá bớt Pod hệ thống hoặc giảm replica chỉ che triệu chứng; giới hạn trên node vẫn còn.

@@@ cka-ts-nodes-10
comp: ts-nodes
level: 3
minutes: 10
title: Node `node-1` NotReady với kubelet và containerd đều hoạt động
context: node `node-1`, ssh sẵn, namespace `netlab-10`
docs: Network Plugins | https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
docs: Troubleshooting kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/troubleshooting-kubeadm/
refs: ckabook-22
@@task
Node `node-1` báo `NotReady`. `kubelet` và `containerd` trên node đều đang chạy, và các node khác bình thường.

1. Tìm nguyên nhân và đưa `node-1` về `Ready`. Không cài thêm CNI plugin mới.
2. Trong namespace `netlab-10` (đã có), tạo Pod `net-check` image `nginx:1.27-alpine` chạy trên `node-1`.
3. Ghi IP của Pod đó vào tệp `/opt/course/10/pod-ip.txt`.
@@setup
Cần cluster tập kubeadm trên máy ảo đã cài một CNI plugin (ví dụ Flannel hoặc Calico). Chạy trên `node-1`:

```bash
for f in /etc/cni/net.d/*.conflist; do sudo mv "$f" "$f.disabled"; done
sudo systemctl restart containerd
```

Chạy trên máy dùng `kubectl`:

```bash
kubectl create namespace netlab-10
sudo mkdir -p /opt/course/10 && sudo chown "$USER" /opt/course/10
```
@@solution
Đọc điều kiện `Ready` của node trước; thông báo ở đó phân biệt được lỗi runtime, lỗi mạng và mất heartbeat.

```bash
kubectl describe node node-1 | grep -A8 Conditions
```

Thông báo `cni plugin not initialized` cho biết runtime không đọc được cấu hình CNI. Kiểm tra thư mục cấu hình trên node.

```bash
ssh node-1
ls -l /etc/cni/net.d/
```

Tệp cấu hình đã bị đổi tên thành `*.conflist.disabled` nên bị bỏ qua. Bỏ hậu tố, rồi restart containerd để nạp lại chắc chắn.

```bash
for f in /etc/cni/net.d/*.disabled; do sudo mv "$f" "${f%.disabled}"; done
sudo systemctl restart containerd
exit
```

Nếu ở tình huống khác tệp đã mất hẳn, xoá Pod CNI của DaemonSet trên node đó để nó ghi lại cấu hình.

Đợi node `Ready`, rồi tạo Pod. `nodeName` không có cờ imperative riêng nên truyền qua `--overrides`.

```bash
kubectl wait --for=condition=Ready node/node-1 --timeout=90s
kubectl -n netlab-10 run net-check --image=nginx:1.27-alpine \
  --overrides='{"apiVersion":"v1","spec":{"nodeName":"node-1"}}'
kubectl -n netlab-10 wait --for=condition=Ready pod/net-check --timeout=90s
kubectl -n netlab-10 get pod net-check -o jsonpath='{.status.podIP}' > /opt/course/10/pod-ip.txt
```
@@check
```bash
kubectl get node node-1                              # Ready
kubectl -n netlab-10 get pod net-check -o wide       # Running trên node-1, có IP
cat /opt/course/10/pod-ip.txt                        # trùng IP ở cột IP
```
@@traps
- Apply lại manifest của một CNI khác khi chưa xem `/etc/cni/net.d/` có thể để hai cấu hình chồng nhau và làm hỏng mạng Pod.
- containerd chỉ nạp tệp có đuôi `.conf`, `.conflist` hoặc `.json`; giữ hậu tố khác thì tệp còn đó nhưng node vẫn `NotReady`.

@@@ cka-ts-nodes-11
comp: ts-nodes
level: 3
minutes: 10
title: Service kubelet trên `node-2` thất bại ngay khi khởi động
context: node `node-2`, ssh sẵn
docs: Configuring each kubelet using kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/kubelet-integration/
refs: ckabook-22
@@task
Node `node-2` đang `NotReady`. `systemctl restart kubelet` trên node không làm service chạy được.

1. Sửa lỗi để `node-2` trở lại `Ready` và giữ được sau khi khởi động lại.
2. Trên máy dùng `kubectl`, ghi đường dẫn đầy đủ của tệp đã gây lỗi vào `/opt/course/11/cause.txt`.
@@setup
Cần cluster tập kubeadm trên máy ảo, cài `kubelet` từ gói apt (binary ở `/usr/bin/kubelet`). Chạy trên `node-2`:

```bash
sudo mkdir -p /etc/systemd/system/kubelet.service.d
sudo tee /etc/systemd/system/kubelet.service.d/20-custom.conf <<'EOF'
[Service]
ExecStart=
ExecStart=/usr/local/bin/kubelet $KUBELET_KUBECONFIG_ARGS $KUBELET_CONFIG_ARGS $KUBELET_KUBEADM_ARGS $KUBELET_EXTRA_ARGS
EOF
sudo systemctl daemon-reload
sudo systemctl restart kubelet
```

Chạy trên máy dùng `kubectl`:

```bash
sudo mkdir -p /opt/course/11 && sudo chown "$USER" /opt/course/11
```
@@solution
`status=203/EXEC` trong `systemctl status` nghĩa là systemd không thực thi được chương trình, nên lỗi ở unit file chứ không ở cấu hình kubelet.

```bash
ssh node-2
sudo systemctl status kubelet
sudo systemctl cat kubelet
which kubelet
```

`systemctl cat` in unit gốc và mọi drop-in kèm đường dẫn. Tệp `20-custom.conf` ghi đè `ExecStart` bằng `/usr/local/bin/kubelet`, trong khi binary thật là `/usr/bin/kubelet`. Sửa đường dẫn, nạp lại unit rồi restart.

```bash
sudo sed -i 's#/usr/local/bin/kubelet#/usr/bin/kubelet#' /etc/systemd/system/kubelet.service.d/20-custom.conf
sudo systemctl daemon-reload
sudo systemctl restart kubelet
sudo systemctl is-active kubelet
exit
```

Ghi kết quả trên máy chính.

```bash
echo /etc/systemd/system/kubelet.service.d/20-custom.conf > /opt/course/11/cause.txt
```
@@check
```bash
ssh node-2 systemctl is-active kubelet   # active
kubectl get node node-2                  # Ready
cat /opt/course/11/cause.txt             # /etc/systemd/system/kubelet.service.d/20-custom.conf
```
@@traps
- Sửa drop-in mà quên `systemctl daemon-reload` thì systemd vẫn chạy định nghĩa cũ và lỗi y nguyên.
- Chỉ sửa `10-kubeadm.conf` không có tác dụng vì drop-in `20-custom.conf` được đọc sau và ghi đè `ExecStart`.

@@@ cka-ts-nodes-12
comp: ts-nodes
level: 3
minutes: 9
title: Đưa `node-1` vào bảo trì khi lệnh drain bị kẹt
context: namespace `checkout-12`, node `node-1`
docs: Safely Drain a Node | https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
docs: Specifying a Disruption Budget | https://kubernetes.io/docs/tasks/run-application/configure-pdb/
refs: ckabook-22
@@task
`node-1` cần tắt để thay phần cứng. Lần `kubectl drain` trước của đồng nghiệp bị kẹt ở các Pod của Deployment `cart` trong namespace `checkout-12`.

Drain `node-1` thành công với các ràng buộc sau:

- Không xoá, không sửa PodDisruptionBudget `cart-pdb`.
- `cart` luôn còn ít nhất 2 Pod sẵn sàng; được phép tăng số replica.
- Không bỏ qua eviction API.

Để `node-1` ở trạng thái không nhận Pod mới.
@@setup
Cluster tập có control plane `cp-1` và hai worker `node-1`, `node-2`. Tạm cordon `node-2` để hai Pod nằm trên `node-1`.

```bash
kubectl cordon node-2
kubectl create namespace checkout-12
kubectl -n checkout-12 create deployment cart --image=nginx:1.27-alpine --replicas=2
kubectl -n checkout-12 rollout status deployment cart
kubectl -n checkout-12 create pdb cart-pdb --selector=app=cart --min-available=2
kubectl uncordon node-2
```
@@solution
Xem PDB trước: cột `ALLOWED DISRUPTIONS` bằng 0 vì có đúng 2 Pod mà `minAvailable` là 2, nên eviction nào cũng bị từ chối.

```bash
kubectl -n checkout-12 get pdb cart-pdb
kubectl -n checkout-12 get pods -o wide
```

Cordon trước để Pod mới không rơi lại vào `node-1`, sau đó tăng replica để có một Pod dư.

```bash
kubectl cordon node-1
kubectl -n checkout-12 scale deployment cart --replicas=3
kubectl -n checkout-12 rollout status deployment cart
kubectl drain node-1 --ignore-daemonsets --delete-emptydir-data
```

`drain` tự thử lại: mỗi khi Pod thay thế trên `node-2` sẵn sàng, ngân sách mở ra cho Pod tiếp theo.
@@check
```bash
kubectl get node node-1                             # Ready,SchedulingDisabled
kubectl -n checkout-12 get pods -o wide             # 3 Pod Running, không Pod nào trên node-1
kubectl -n checkout-12 get pdb cart-pdb             # MIN AVAILABLE vẫn là 2
```
@@traps
- Dùng `--disable-eviction` hoặc `kubectl delete pod` vượt qua PDB, vi phạm ràng buộc và có thể làm `cart` còn dưới 2 Pod.
- `--force` không vượt được PDB; nó chỉ cho phép xoá Pod không do controller quản lý.
- Uncordon `node-1` sau khi drain xong làm node lại nhận Pod, trái trạng thái đề yêu cầu.

@@@ cka-ts-nodes-13
comp: ts-nodes
level: 2
minutes: 8
title: Node `node-1` NotReady sau khi có người thêm tuỳ chọn cho kubelet
context: node `node-1`, ssh sẵn
docs: Configuring each kubelet using kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/kubelet-integration/
docs: Container Runtimes | https://kubernetes.io/docs/setup/production-environment/container-runtimes/
refs: ckabook-22
@@task
Sau khi một đồng nghiệp bổ sung tuỳ chọn khởi động cho `kubelet`, node `node-1` chuyển sang `NotReady`. Container runtime của node là containerd.

Tìm tuỳ chọn gây lỗi, sửa và đưa node về `Ready`.
@@setup
Cần cluster tập kubeadm trên máy ảo, cài `kubelet` từ gói apt. Chạy trên `node-1`; tệp cũ (nếu có) được sao lưu trước khi ghi đè.

```bash
sudo cp /etc/default/kubelet /root/kubelet.default.bak 2>/dev/null || true
echo 'KUBELET_EXTRA_ARGS=--container-runtime-endpoint=unix:///run/containerd/cri.sock' | sudo tee /etc/default/kubelet
sudo systemctl restart kubelet
```
@@solution
Log kubelet cho biết nó chết ở bước nào.

```bash
ssh node-1
sudo journalctl -u kubelet -n 30 --no-pager
```

Lỗi nói không kiểm được CRI runtime tại `unix:///run/containerd/cri.sock`. Xem socket thật của containerd và tìm nơi khai báo endpoint sai; tuỳ chọn thêm vào thường nằm ở `/etc/default/kubelet`, dòng lệnh ghi đè giá trị trong tệp cấu hình.

```bash
ls /run/containerd/*.sock
sudo systemctl cat kubelet
cat /etc/default/kubelet
```

Socket đúng là `/run/containerd/containerd.sock`. Sửa giá trị, giữ nguyên các tuỳ chọn khác trên dòng nếu có.

```bash
sudo sed -i 's#/run/containerd/cri.sock#/run/containerd/containerd.sock#' /etc/default/kubelet
sudo systemctl restart kubelet
exit
```
@@check
```bash
ssh node-1 systemctl is-active kubelet   # active
kubectl get node node-1                  # Ready
```
@@traps
- Chỉ sửa `/var/lib/kubelet/config.yaml` không hết lỗi, vì cờ trên dòng lệnh được ưu tiên hơn tệp cấu hình.
- Xoá cả tệp `/etc/default/kubelet` có thể làm mất tuỳ chọn hợp lệ khác như `--node-ip`.
