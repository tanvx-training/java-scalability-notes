@@@ cks-cs-cis-01
comp: cs-cis
level: 1
minutes: 4
title: Sửa quyền tệp cấu hình control plane theo CIS Benchmark
context: node control plane của cluster kubeadm, ssh sẵn
docs: PKI certificates and requirements | https://kubernetes.io/docs/setup/best-practices/certificates/
docs: kube-bench | https://github.com/aquasecurity/kube-bench
refs: cks-study-guide, cks-cheat-sheet
@@task
Kết quả kiểm CIS trên node control plane báo lỗi quyền và chủ sở hữu của ba tệp:

- `/etc/kubernetes/manifests/kube-apiserver.yaml`
- `/etc/kubernetes/manifests/etcd.yaml`
- `/var/lib/kubelet/config.yaml`

Đặt cả ba về quyền `600`, chủ sở hữu và nhóm `root:root`. Sau đó ghi vào `/opt/course/2/perms.txt` mỗi tệp một dòng theo dạng `<quyền> <user>:<group> <đường dẫn>`.
@@setup
Chạy trên node control plane của cluster kubeadm dùng để tập.

```bash
sudo chmod 644 /etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/manifests/etcd.yaml /var/lib/kubelet/config.yaml
sudo chown nobody /etc/kubernetes/manifests/etcd.yaml
sudo mkdir -p /opt/course/2 && sudo chown "$USER" /opt/course/2
```
@@solution
Đây là thao tác trên hệ tệp, không cần khởi động lại thành phần nào. Gom ba đường dẫn vào một biến để khỏi gõ lại, rồi dùng `stat` với định dạng đúng như đề yêu cầu.

```bash
files="/etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/manifests/etcd.yaml /var/lib/kubelet/config.yaml"
sudo chown root:root $files
sudo chmod 600 $files
sudo stat -c '%a %U:%G %n' $files > /opt/course/2/perms.txt
```
@@check
```bash
cat /opt/course/2/perms.txt   # ba dòng, mỗi dòng bắt đầu bằng "600 root:root"
kubectl get nodes             # node vẫn Ready
```
@@traps
- Chỉ `chmod` mà quên `chown`: `etcd.yaml` vẫn thuộc user khác và mục kiểm chủ sở hữu tiếp tục FAIL.
- Chạy `chmod` trên cả thư mục bằng `-R 600` làm mất quyền `x` của thư mục và ảnh hưởng những tệp không nằm trong yêu cầu.

@@@ cks-cs-cis-02
comp: cs-cis
level: 2
minutes: 6
title: Khắc phục hai finding về xác thực và phân quyền của kubelet
context: node control plane của cluster kubeadm, ssh sẵn
docs: Kubelet authentication/authorization | https://kubernetes.io/docs/reference/access-authn-authz/kubelet-authn-authz/
docs: Kubelet Configuration (v1beta1) | https://kubernetes.io/docs/reference/config-api/kubelet-config.v1beta1/
refs: cks-study-guide, cks-cheat-sheet
@@task
Báo cáo CIS của kubelet trên node này có hai mục FAIL:

1. Kubelet chấp nhận request ẩn danh.
2. Chế độ authorization của kubelet là `AlwaysAllow`.

Sửa cấu hình để tắt xác thực ẩn danh và để kubelet hỏi API server khi phân quyền. Xác thực bằng client certificate phải được giữ. Thay đổi phải có hiệu lực ngay và node phải trở lại trạng thái `Ready`.
@@setup
Chạy trên node control plane của cluster kubeadm dùng để tập. Lệnh đầu sao lưu cấu hình gốc.

```bash
sudo cp /var/lib/kubelet/config.yaml /root/kubelet-config.orig
sudo sed -i '/anonymous:/{n;s/enabled: false/enabled: true/}' /var/lib/kubelet/config.yaml
sudo sed -i 's/mode: Webhook/mode: AlwaysAllow/' /var/lib/kubelet/config.yaml
sudo systemctl restart kubelet
```
@@solution
Kubelet đọc `/var/lib/kubelet/config.yaml`; có thể xác nhận bằng cờ `--config` trên tiến trình. Sao lưu trước khi sửa vì YAML sai là kubelet không khởi động được.

```bash
ps -ef | grep [k]ubelet
sudo cp /var/lib/kubelet/config.yaml /root/kubelet-config.bak
sudo vi /var/lib/kubelet/config.yaml
```

Sửa hai khối sau, giữ nguyên các trường khác (kể cả `webhook` và `x509`):

```yaml
authentication:
  anonymous:
    enabled: false
  webhook:
    enabled: true
  x509:
    clientCAFile: /etc/kubernetes/pki/ca.crt
authorization:
  mode: Webhook
```

Cấu hình chỉ được đọc khi kubelet khởi động.

```bash
sudo systemctl restart kubelet
sudo systemctl is-active kubelet
```
@@check
```bash
curl -sk https://localhost:10250/pods   # Unauthorized
sudo grep -A2 '^authorization:' /var/lib/kubelet/config.yaml   # mode: Webhook
kubectl get nodes                        # Ready
```
@@traps
- Sửa tệp mà không `systemctl restart kubelet` thì tiến trình vẫn chạy cấu hình cũ và `curl` vẫn trả về danh sách Pod.
- Đổi nhầm `authentication.webhook.enabled` thành `false` sẽ khiến các client dùng bearer token không còn xác thực được với kubelet.

@@@ cks-cs-cis-03
comp: cs-cis
level: 2
minutes: 8
title: Tắt profiling trên các thành phần control plane
context: node control plane của cluster kubeadm, ssh sẵn
docs: kube-apiserver | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/
docs: kube-controller-manager | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/
docs: kube-scheduler | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-scheduler/
refs: cks-study-guide, cks-cheat-sheet
@@task
CIS Benchmark yêu cầu tắt endpoint profiling. Trên node control plane, cấu hình `kube-apiserver`, `kube-controller-manager` và `kube-scheduler` để cả ba chạy với profiling bị tắt. Cả ba phải hoạt động bình thường trở lại.

Nếu cần sao lưu manifest, đặt bản sao trong `/root/`.
@@setup
Cluster kubeadm mặc định không đặt cờ này, nên không cần dựng gì thêm. Nếu đã làm bài này trước đó thì gỡ cờ `--profiling=false` khỏi ba manifest.
@@solution
Cả ba là static Pod, sửa manifest trong `/etc/kubernetes/manifests/` là kubelet tự tạo lại. Sao lưu ra ngoài thư mục đó.

```bash
cd /etc/kubernetes/manifests
sudo cp kube-apiserver.yaml kube-controller-manager.yaml kube-scheduler.yaml /root/
sudo vi kube-apiserver.yaml
sudo vi kube-controller-manager.yaml
sudo vi kube-scheduler.yaml
```

Trong mỗi tệp, thêm một dòng vào danh sách `command`, ngay dưới tên chương trình và cùng mức thụt lề với các cờ khác:

```text
    - --profiling=false
```

Chờ container mới lên, API server có thể mất một đến hai phút.

```bash
sudo crictl ps | grep -E 'kube-(apiserver|controller|scheduler)'
kubectl -n kube-system get pods
```
@@check
```bash
ps -ef | grep -E '[k]ube-(apiserver|controller-manager|scheduler)' | grep -c -- '--profiling=false'   # 3
kubectl get --raw /debug/pprof/   # lỗi NotFound
kubectl -n kube-system get pods   # ba Pod control plane Running
```
@@traps
- Để tệp sao lưu trong `/etc/kubernetes/manifests/`: kubelet coi đó là thêm một static Pod cùng tên và có thể chạy bản cũ.
- Gõ sai tên cờ làm container thoát ngay; khi `kubectl` không trả lời thì xem log bằng `sudo crictl ps -a` rồi `sudo crictl logs`.

@@@ cks-cs-cis-04
comp: cs-cis
level: 2
minutes: 7
title: Siết xác thực client và peer của etcd
context: node control plane của cluster kubeadm, ssh sẵn
docs: Operating etcd clusters | https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
docs: etcd documentation | https://etcd.io/docs/
refs: cks-study-guide, cks-cheat-sheet
@@task
Kiểm tra cấu hình etcd theo CIS Benchmark và sửa để đạt đủ các điều sau:

- Bắt buộc xác thực client certificate cho kết nối từ client.
- Bắt buộc xác thực client certificate giữa các peer.
- Không dùng chứng chỉ tự sinh (`auto TLS`) cho client.

Sau khi sửa, etcd và API server phải hoạt động bình thường.
@@setup
Chạy trên node control plane của cluster kubeadm một node, dùng để tập.

```bash
sudo cp /etc/kubernetes/manifests/etcd.yaml /root/etcd.yaml.orig
sudo sed -i 's/^\( *\)- --client-cert-auth=true/\1- --client-cert-auth=false\n\1- --auto-tls=true/' /etc/kubernetes/manifests/etcd.yaml
sudo sed -i 's/- --peer-client-cert-auth=true/- --peer-client-cert-auth=false/' /etc/kubernetes/manifests/etcd.yaml
```
@@solution
Trước hết xem các cờ liên quan trong manifest của static Pod etcd, rồi sao lưu ra ngoài thư mục manifests.

```bash
sudo grep -nE 'cert-auth|auto-tls' /etc/kubernetes/manifests/etcd.yaml
sudo cp /etc/kubernetes/manifests/etcd.yaml /root/etcd.yaml.bak
sudo vi /etc/kubernetes/manifests/etcd.yaml
```

Đặt hai cờ xác thực thành `true` và xoá dòng `--auto-tls=true` (mặc định của cờ này là `false`):

```text
    - --client-cert-auth=true
    - --peer-client-cert-auth=true
```

Kubelet tạo lại etcd; API server sẽ gián đoạn ngắn.

```bash
sudo crictl ps | grep etcd
kubectl -n kube-system get pods
```
@@check
```bash
sudo grep -nE 'cert-auth|auto-tls' /etc/kubernetes/manifests/etcd.yaml   # hai cờ cert-auth=true, không còn auto-tls=true
ps -ef | grep '[e]tcd ' | grep -o -- '--[a-z-]*cert-auth=[a-z]*'          # các giá trị đều là true
kubectl get --raw /readyz/etcd                                            # ok
```
@@traps
- Chỉ sửa `--client-cert-auth` mà bỏ sót `--peer-client-cert-auth`: hai cờ tên gần giống nhau nhưng là hai mục kiểm riêng.
- Đụng vào `--cert-file`, `--key-file` hay `--trusted-ca-file` là không cần thiết và một đường dẫn sai sẽ làm etcd chết, kéo theo API server.

@@@ cks-cs-cis-05
comp: cs-cis
level: 3
minutes: 12
title: Chạy kube-bench và khôi phục phân quyền an toàn cho API server
context: node control plane, `kube-bench` đã cài sẵn
docs: kube-apiserver | https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/
docs: Using Node Authorization | https://kubernetes.io/docs/reference/access-authn-authz/node/
docs: kube-bench | https://github.com/aquasecurity/kube-bench
refs: cks-study-guide, cks-cheat-sheet
@@task
API server của cluster này đã bị cấu hình lỏng.

1. Chạy `kube-bench` cho các mục control plane và lưu toàn bộ output vào `/opt/course/3/before.txt`.
2. Sửa `kube-apiserver` để authorization chỉ dùng `Node` và `RBAC`, đúng thứ tự đó.
3. Bật admission plugin `NodeRestriction`.
4. Sau khi API server hoạt động lại, chạy lại `kube-bench` và lưu output vào `/opt/course/3/after.txt`.
@@setup
Chạy trên node control plane của cluster kubeadm dùng để tập, đã cài `kube-bench`.

```bash
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.orig
sudo sed -i 's/--authorization-mode=Node,RBAC/--authorization-mode=AlwaysAllow/' /etc/kubernetes/manifests/kube-apiserver.yaml
sudo sed -i '/--enable-admission-plugins=NodeRestriction/d' /etc/kubernetes/manifests/kube-apiserver.yaml
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Lưu báo cáo trước khi sửa, đọc các dòng FAIL cùng phần Remediation để biết đúng cờ cần đổi.

```bash
sudo kube-bench run --targets master > /opt/course/3/before.txt
grep -E '\[FAIL\]' /opt/course/3/before.txt
grep -nE 'authorization-mode|admission-plugins' /etc/kubernetes/manifests/kube-apiserver.yaml
sudo cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/kube-apiserver.yaml.bak
sudo vi /etc/kubernetes/manifests/kube-apiserver.yaml
```

Sửa dòng authorization và thêm dòng admission trong danh sách `command`. Nếu đã có `--enable-admission-plugins` thì nối `NodeRestriction` vào giá trị cũ bằng dấu phẩy.

```text
    - --authorization-mode=Node,RBAC
    - --enable-admission-plugins=NodeRestriction
```

Chờ API server lên lại rồi mới chạy báo cáo lần hai.

```bash
until kubectl get --raw /readyz >/dev/null 2>&1; do sleep 5; done
ps -ef | grep '[k]ube-apiserver' | grep -o -- '--authorization-mode=[^ ]*'
sudo kube-bench run --targets master > /opt/course/3/after.txt
```

Ngay sau khi lưu manifest, container cũ có thể vẫn đang trả lời; chỉ chạy tiếp khi lệnh `ps` đã hiện `Node,RBAC`.
@@check
```bash
kubectl auth can-i '*' '*' --as=someone-unknown   # no
ps -ef | grep '[k]ube-apiserver' | grep -o -- '--enable-admission-plugins=[^ ]*'   # có NodeRestriction
ls -l /opt/course/3/before.txt /opt/course/3/after.txt   # hai tệp đều có nội dung
grep -iE 'AlwaysAllow|NodeRestriction' /opt/course/3/after.txt   # các mục tương ứng không còn FAIL
```
@@traps
- Thêm một cờ `--authorization-mode` thứ hai thay vì sửa cờ cũ khiến cấu hình khó đoán và kube-bench có thể đọc giá trị khác với bạn nghĩ.
- Thiếu `RBAC` trong danh sách làm mọi binding RBAC mất tác dụng, kể cả quyền của các controller trong cluster.
- Chạy kube-bench lần hai khi API server cũ chưa bị thay sẽ cho báo cáo vẫn FAIL dù manifest đã sửa đúng.
