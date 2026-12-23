@@@ cka-ar-infra-01
comp: ar-infra
level: 1
minutes: 3
title: Tắt swap bền vững trên máy sắp làm worker
context: node `worker-3` (chưa join cluster), ssh sẵn
docs: Installing kubeadm | https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/install-kubeadm/
refs: ckabook-04
@@task
Máy `worker-3` sắp được join vào cluster với cấu hình kubelet mặc định, nhưng đang bật swap.

1. Tắt toàn bộ swap ngay lập tức.
2. Bảo đảm swap không tự bật lại sau khi khởi động lại máy. Với dòng swap trong `/etc/fstab`, comment lại thay vì xoá.
@@setup
Chạy trên một VM tập bỏ đi được, không phải máy đang dùng thật.

```bash
sudo dd if=/dev/zero of=/swap-lab bs=1M count=256
sudo chmod 600 /swap-lab
sudo mkswap /swap-lab
sudo swapon /swap-lab
echo '/swap-lab none swap sw 0 0' | sudo tee -a /etc/fstab
```
@@solution
`swapoff -a` chỉ có tác dụng tới lần khởi động sau, nên phải sửa cả `/etc/fstab`. Lệnh `sed` thêm dấu `#` vào đầu mọi dòng khai swap chưa bị comment và giữ bản sao lưu.

```bash
swapon --show
sudo swapoff -a
sudo sed -i.bak -E '/\sswap\s/ s/^[^#]/#&/' /etc/fstab
grep -w swap /etc/fstab
```

Nếu sau đó `swapon --show` vẫn còn thiết bị (ví dụ zram hay swap unit của systemd), xem `systemctl list-units --type swap` để tắt đúng unit.
@@check
```bash
swapon --show                                   # không in gì
free -h                                         # dòng Swap là 0B
grep -v '^\s*#' /etc/fstab | grep -w swap       # không in gì
```
@@traps
- Chỉ chạy `swapoff -a` thì sau khi reboot swap bật lại và kubelet mặc định không khởi động được, node thành `NotReady`.
- Sửa hỏng một dòng khác trong `/etc/fstab` có thể làm máy không boot được; xem lại tệp sau khi chạy `sed`.
@@@ cka-ar-infra-02
comp: ar-infra
level: 2
minutes: 5
title: Chuẩn bị kernel module và sysctl cho node mới
context: node `worker-4` (chưa join cluster), ssh sẵn
docs: Container Runtimes | https://kubernetes.io/docs/setup/production-environment/container-runtimes/
refs: ckabook-04
@@task
Chuẩn bị kernel của máy `worker-4` trước khi cài Kubernetes. Cấu hình phải có hiệu lực ngay và còn nguyên sau khi khởi động lại.

1. Nạp hai module `overlay` và `br_netfilter`, khai trong `/etc/modules-load.d/k8s.conf`.
2. Đặt `net.ipv4.ip_forward`, `net.bridge.bridge-nf-call-iptables` và `net.bridge.bridge-nf-call-ip6tables` bằng `1`, khai trong `/etc/sysctl.d/k8s.conf`.
@@setup
Chạy trên một VM tập bỏ đi được.

```bash
sudo rm -f /etc/modules-load.d/k8s.conf /etc/sysctl.d/k8s.conf
sudo sysctl -w net.ipv4.ip_forward=0
```
@@solution
Module phải được nạp trước, vì các khoá `net.bridge.*` chỉ tồn tại khi `br_netfilter` đã có trong kernel. Tệp trong `modules-load.d` lo việc nạp lại lúc boot.

```bash
printf 'overlay\nbr_netfilter\n' | sudo tee /etc/modules-load.d/k8s.conf
sudo modprobe overlay
sudo modprobe br_netfilter
```

Ghi tệp sysctl rồi nạp lại toàn bộ cấu hình sysctl của hệ thống.

```bash
sudo tee /etc/sysctl.d/k8s.conf <<'EOF'
net.ipv4.ip_forward = 1
net.bridge.bridge-nf-call-iptables = 1
net.bridge.bridge-nf-call-ip6tables = 1
EOF
sudo sysctl --system
```
@@check
```bash
lsmod | grep -E '^(overlay|br_netfilter)'        # thấy br_netfilter và overlay
cat /etc/modules-load.d/k8s.conf                  # hai dòng: overlay, br_netfilter
sysctl net.ipv4.ip_forward net.bridge.bridge-nf-call-iptables net.bridge.bridge-nf-call-ip6tables   # đều = 1
```
Nếu `overlay` được build sẵn trong kernel thì `lsmod` không liệt kê nó; khi đó kiểm bằng `modprobe -n -v overlay` không báo lỗi.
@@traps
- Chỉ dùng `sysctl -w` và `modprobe` thì mọi thứ mất sau khi reboot; chỉ ghi tệp mà không nạp thì chưa có hiệu lực ngay.
- `kubeadm` dừng ở preflight khi `ip_forward` bằng `0`, nên quên khoá này thì `init` hoặc `join` thất bại.
@@@ cka-ar-infra-03
comp: ar-infra
level: 3
minutes: 9
title: Container runtime chưa sẵn sàng cho kubeadm
context: node `worker-5` (chưa join cluster), ssh sẵn
docs: Container Runtimes | https://kubernetes.io/docs/setup/production-environment/container-runtimes/
refs: ckabook-04
@@task
Trên `worker-5`, containerd đã cài và đang chạy nhưng `kubeadm` preflight báo không nói chuyện được với runtime qua CRI.

1. Sửa cấu hình containerd để plugin CRI hoạt động.
2. Cho runtime `runc` dùng cgroup driver `systemd`.
3. Bảo đảm containerd tự chạy khi khởi động máy.
4. Cấu hình `/etc/crictl.yaml` để `crictl` mặc định dùng socket `unix:///run/containerd/containerd.sock`.
@@setup
Chạy trên một VM tập bỏ đi được đã cài containerd và `crictl`, không có workload nào.

```bash
sudo mkdir -p /etc/containerd
echo 'disabled_plugins = ["cri"]' | sudo tee /etc/containerd/config.toml
sudo rm -f /etc/crictl.yaml
sudo systemctl restart containerd
```
@@solution
Chẩn đoán trước: gọi CRI trực tiếp và đọc tệp cấu hình. Lỗi kiểu `unknown service runtime.v1.RuntimeService` cùng dòng `disabled_plugins = ["cri"]` cho thấy plugin CRI bị tắt.

```bash
sudo crictl --runtime-endpoint unix:///run/containerd/containerd.sock info
cat /etc/containerd/config.toml
```

Sinh lại cấu hình mặc định (đã bật CRI) thay cho tệp cũ, rồi bật `SystemdCgroup`. Cách này đúng với cả containerd 1.x và 2.x dù tên bảng trong tệp khác nhau.

```bash
sudo cp /etc/containerd/config.toml /etc/containerd/config.toml.bak
containerd config default | sudo tee /etc/containerd/config.toml > /dev/null
sudo sed -i 's/SystemdCgroup = false/SystemdCgroup = true/' /etc/containerd/config.toml
sudo systemctl restart containerd
sudo systemctl enable containerd
```

Khai endpoint cho `crictl`.

```bash
sudo tee /etc/crictl.yaml <<'EOF'
runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
EOF
```
@@check
```bash
systemctl is-active containerd                        # active
systemctl is-enabled containerd                       # enabled
sudo crictl info | grep -i systemdcgroup              # true
grep SystemdCgroup /etc/containerd/config.toml        # SystemdCgroup = true
```
`crictl info` chạy được mà không cần `--runtime-endpoint` nghĩa là CRI đã bật và `/etc/crictl.yaml` đúng.
@@traps
- Sửa tệp cấu hình mà không `systemctl restart containerd` thì tiến trình vẫn chạy với cấu hình cũ.
- Gõ tay khối `SystemdCgroup` theo đường dẫn plugin của containerd 1.x vào cấu hình 2.x thì khoá bị bỏ qua, runtime vẫn dùng `cgroupfs`.
