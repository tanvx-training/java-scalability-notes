@@@ cks-sh-iam-01
comp: sh-iam
level: 1
minutes: 4
title: Thu quyền tài khoản Linux của một cộng tác viên đã nghỉ
context: node control plane Ubuntu, có quyền sudo
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide
@@task
Cộng tác viên dùng tài khoản `contractor` trên node đã kết thúc hợp đồng. Cần giữ lại tài khoản và thư mục home để điều tra, nhưng:

1. Loại `contractor` khỏi group `sudo`.
2. Khoá mật khẩu.
3. Đặt ngày hết hạn tài khoản trong quá khứ, để đăng nhập bằng SSH key cũng bị từ chối.
4. Đổi login shell thành `/usr/sbin/nologin`.
@@setup
Chạy trên node VM Ubuntu dùng để tập.

```bash
sudo useradd -m -s /bin/bash contractor
echo 'contractor:Practice-Only-123' | sudo chpasswd
sudo usermod -aG sudo contractor
```
@@solution
`gpasswd -d` gỡ đúng một group phụ, còn một lệnh `usermod` lo được cả ba việc còn lại: `-L` khoá mật khẩu, `-e 1` đặt hạn là 1970-01-02, `-s` đổi shell.

```bash
sudo gpasswd -d contractor sudo
sudo usermod -L -e 1 -s /usr/sbin/nologin contractor
```
@@check
```bash
id -nG contractor                 # không còn sudo
sudo passwd -S contractor         # cột thứ hai là L
sudo chage -l contractor          # Account expires: Jan 02, 1970
getent passwd contractor          # kết thúc bằng /usr/sbin/nologin, home vẫn là /home/contractor
```
@@traps
- Khoá mật khẩu không chặn được đăng nhập bằng SSH key; phải đặt hạn tài khoản như yêu cầu.
- `usermod -G` không kèm `-a` thay toàn bộ danh sách group phụ, dễ làm mất các group khác mà đề không yêu cầu gỡ.

@@@ cks-sh-iam-02
comp: sh-iam
level: 2
minutes: 7
title: Thu hẹp quyền sudo của tài khoản vận hành
context: node worker Ubuntu, có quyền sudo
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide
@@task
Tài khoản `ops-viewer` chỉ cần xem tình trạng kubelet, nhưng file `/etc/sudoers.d/ops-viewer` đang cho phép chạy mọi lệnh.

Sửa file đó để `ops-viewer` chỉ được chạy với quyền `root`, không cần mật khẩu, đúng hai lệnh:

- `/usr/bin/systemctl status kubelet --no-pager`
- `/usr/bin/journalctl -u kubelet --no-pager`

File phải thuộc `root`, quyền `0440`, và đúng cú pháp sudoers.
@@setup
Chạy trên node VM Ubuntu dùng để tập.

```bash
sudo useradd -m -s /bin/bash ops-viewer
echo 'ops-viewer ALL=(ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/ops-viewer >/dev/null
sudo chmod 0440 /etc/sudoers.d/ops-viewer
```
@@solution
Một file sudoers sai cú pháp có thể làm mất luôn khả năng dùng `sudo`, nên soạn ở file tạm, kiểm bằng `visudo -cf`, rồi mới cài vào chỗ thật.

```bash
echo 'ops-viewer ALL=(root) NOPASSWD: /usr/bin/systemctl status kubelet --no-pager, /usr/bin/journalctl -u kubelet --no-pager' > /tmp/ops-viewer
sudo visudo -cf /tmp/ops-viewer && sudo install -o root -g root -m 0440 /tmp/ops-viewer /etc/sudoers.d/ops-viewer
```
@@check
```bash
sudo -l -U ops-viewer                                               # chỉ liệt kê đúng hai lệnh NOPASSWD
sudo -l -U ops-viewer /usr/bin/systemctl restart kubelet; echo $?   # khác 0: không được phép
sudo -u ops-viewer sudo -n /usr/bin/journalctl -u kubelet --no-pager | tail -n 3   # chạy được
ls -l /etc/sudoers.d/ops-viewer                                     # -r--r----- root root
```
@@traps
- Cho phép `/usr/bin/journalctl` không kèm tham số hoặc bỏ `--no-pager` khiến người dùng mở được pager chạy bằng root và thoát ra shell.
- Sửa thẳng file bằng trình soạn thảo thường mà gõ sai một ký tự có thể làm `sudo` hỏng trên cả node.
- Lệnh trong sudoers phải là đường dẫn tuyệt đối; viết `systemctl status kubelet` sẽ bị báo lỗi cú pháp.

@@@ cks-sh-iam-03
comp: sh-iam
level: 3
minutes: 10
title: Rà soát những danh tính đang có quyền quá rộng trên control plane
context: node control plane, có quyền sudo
docs: PKI certificates and requirements | https://kubernetes.io/docs/setup/best-practices/certificates/
docs: RBAC Good Practices | https://kubernetes.io/docs/concepts/security/rbac-good-practices/
refs: cks-study-guide
@@task
Kiểm toán node control plane phát hiện quyền quản trị bị phát tán. Hãy khắc phục:

1. Ghi tên mọi tài khoản khác `root` đang có UID `0` vào `/opt/course/38/uid0.txt`, rồi xoá các tài khoản đó.
2. Người dùng `dev-lan` đang giữ một bản sao kubeconfig quản trị trong thư mục home. Xoá bản sao này nhưng giữ tài khoản `dev-lan`.
3. Đưa `/etc/kubernetes/admin.conf` về chủ sở hữu `root:root`, quyền `600`.
@@setup
Chỉ chạy trên node control plane của cluster tập (kubeadm) sẽ bỏ đi được, vì khối này cố ý tạo lỗ hổng.

```bash
sudo mkdir -p /opt/course/38 && sudo chown "$USER" /opt/course/38
sudo useradd -o -u 0 -g 0 -M -d /root -s /bin/bash sys-helper
sudo useradd -m -s /bin/bash dev-lan
sudo install -d -o dev-lan -g dev-lan -m 700 /home/dev-lan/.kube
sudo install -o dev-lan -g dev-lan -m 600 /etc/kubernetes/admin.conf /home/dev-lan/.kube/config
sudo chmod 644 /etc/kubernetes/admin.conf
```
@@solution
Trong `/etc/passwd`, cột thứ ba là UID: lọc UID `0` để tìm các tài khoản tương đương root.

```bash
awk -F: '$3 == 0 && $1 != "root" {print $1}' /etc/passwd | tee /opt/course/38/uid0.txt
```

Vì UID 0 trùng với các tiến trình đang chạy của root, `userdel` sẽ từ chối với lý do tài khoản đang được dùng; cần `-f`. Không thêm `-r`, vì home của tài khoản này là `/root`.

```bash
sudo userdel -f sys-helper
```

Cuối cùng xoá bản sao kubeconfig và siết quyền file gốc.

```bash
sudo rm /home/dev-lan/.kube/config
sudo chown root:root /etc/kubernetes/admin.conf
sudo chmod 600 /etc/kubernetes/admin.conf
```
@@check
```bash
cat /opt/course/38/uid0.txt                    # sys-helper
awk -F: '$3 == 0 {print $1}' /etc/passwd       # chỉ còn root
sudo ls /home/dev-lan/.kube                    # không còn config
id dev-lan                                     # tài khoản vẫn còn
stat -c '%U:%G %a' /etc/kubernetes/admin.conf  # root:root 600
```
@@traps
- `userdel -r` với tài khoản có home là `/root` có thể xoá luôn thư mục home của root.
- Xoá file kubeconfig không thu hồi được client certificate đã bị sao chép; Kubernetes không có cơ chế thu hồi, nên thực tế còn phải xoay CA hoặc tước quyền của danh tính đó.
