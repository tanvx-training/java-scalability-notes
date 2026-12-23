@@@ cks-sh-footprint-01
comp: sh-footprint
level: 1
minutes: 4
title: Tắt dịch vụ lạ đang mở cổng 8899 trên node
context: node worker, ssh sẵn, có quyền sudo
docs: Securing a Cluster | https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trên node này có một dịch vụ không thuộc Kubernetes đang lắng nghe TCP cổng `8899`.

1. Tìm systemd unit đang mở cổng đó và ghi tên unit (kèm đuôi `.service`) vào `/opt/course/35/service.txt`.
2. Dừng dịch vụ và không cho nó tự chạy lại sau khi khởi động máy.

Không xoá file unit.
@@setup
Chạy trên node VM dùng để tập, không chạy trên máy làm việc của bạn.

```bash
sudo mkdir -p /opt/course/35 /srv/debug-httpd && sudo chown "$USER" /opt/course/35
sudo tee /etc/systemd/system/debug-httpd.service >/dev/null <<'UNIT'
[Unit]
Description=Debug HTTP server

[Service]
ExecStart=/usr/bin/python3 -m http.server 8899 --directory /srv/debug-httpd

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now debug-httpd.service
```
@@solution
`ss -tlnp` cho biết PID đang giữ cổng, còn `systemctl status <PID>` cho biết PID đó thuộc unit nào.

```bash
sudo ss -tlnp | grep ':8899'
systemctl status <PID>
```

Thay `<PID>` bằng số vừa thấy. Sau khi biết unit, `disable --now` vừa dừng vừa bỏ tự khởi động.

```bash
echo debug-httpd.service > /opt/course/35/service.txt
sudo systemctl disable --now debug-httpd.service
```
@@check
```bash
cat /opt/course/35/service.txt           # debug-httpd.service
systemctl is-active debug-httpd          # inactive
systemctl is-enabled debug-httpd         # disabled
sudo ss -tlnp | grep ':8899'             # không còn dòng nào
```
@@traps
- Chỉ `kill` tiến trình hoặc `systemctl stop` thì dịch vụ quay lại sau khi khởi động lại node, và bài vẫn bị tính là chưa xong.
- `ss` chạy không có `sudo` không hiện tên và PID của tiến trình thuộc người dùng khác, nên không lần ra được unit.

@@@ cks-sh-footprint-02
comp: sh-footprint
level: 2
minutes: 6
title: Gỡ phần mềm thừa đang phục vụ cổng 21
context: node worker Ubuntu, có quyền sudo
docs: Securing a Cluster | https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
refs: cks-study-guide
@@task
Chính sách của đội yêu cầu node không chạy phần mềm ngoài nhu cầu. Hiện có một chương trình đang lắng nghe TCP cổng `21`.

1. Xác định package đã cài chương trình đó và ghi tên package vào `/opt/course/36/package.txt`.
2. Gỡ hoàn toàn package, gồm cả file cấu hình. Chỉ tắt dịch vụ là chưa đủ.
@@setup
Chạy trên node VM Ubuntu dùng để tập.

```bash
sudo mkdir -p /opt/course/36 && sudo chown "$USER" /opt/course/36
sudo apt-get update && sudo apt-get install -y vsftpd
sudo systemctl enable --now vsftpd
```
@@solution
Đi từ cổng tới tiến trình, từ tiến trình tới file thực thi, rồi hỏi `dpkg -S` xem file thuộc package nào.

```bash
sudo ss -tlnp | grep ':21 '
sudo readlink /proc/<PID>/exe
dpkg -S /usr/sbin/vsftpd
```

`<PID>` lấy từ dòng đầu, đường dẫn cho `dpkg -S` lấy từ lệnh thứ hai. `purge` gỡ cả file cấu hình, khác với `remove`.

```bash
echo vsftpd > /opt/course/36/package.txt
sudo apt-get purge -y vsftpd
```
@@check
```bash
cat /opt/course/36/package.txt   # vsftpd
dpkg -s vsftpd                   # báo package chưa được cài
ls /etc/vsftpd.conf              # không còn file
sudo ss -tlnp | grep ':21 '      # không còn dòng nào
```
@@traps
- `apt-get remove` để lại file cấu hình, `dpkg -l` vẫn hiện package ở trạng thái `rc`, không đạt yêu cầu gỡ hoàn toàn.
- `grep ':21'` không có dấu cách phía sau còn khớp cả cổng như 2112 hay 21000, dễ lần nhầm sang tiến trình khác và gỡ nhầm package.

@@@ cks-sh-footprint-03
comp: sh-footprint
level: 2
minutes: 6
title: Vô hiệu hoá các kernel module giao thức không dùng tới
context: node worker, có quyền sudo
docs: Securing a Cluster | https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
docs: Seccomp and Linux kernel security constraints | https://kubernetes.io/docs/concepts/security/linux-kernel-security-constraints/
refs: cks-study-guide, cks-cheat-sheet
@@task
Node này không dùng giao thức SCTP và TIPC.

1. Gỡ các module `sctp` và `tipc` khỏi kernel nếu chúng đang được nạp.
2. Cấu hình trong file `/etc/modprobe.d/cks-blacklist.conf` để hai module không được tự nạp, và cả lệnh `modprobe` thủ công cũng không nạp được.
@@setup
Chạy trên node VM dùng để tập.

```bash
sudo rm -f /etc/modprobe.d/cks-blacklist.conf
sudo modprobe sctp || true
sudo modprobe tipc || true
```
@@solution
Dòng `blacklist` chỉ ngăn việc tự nạp theo alias. Muốn `modprobe <tên>` cũng không nạp được thì phải thêm dòng `install <tên> /bin/false`, khiến modprobe chạy `false` thay vì nạp module.

```bash
lsmod | grep -E '^(sctp|tipc) '
sudo modprobe -r sctp tipc
sudo tee /etc/modprobe.d/cks-blacklist.conf >/dev/null <<'CONF'
blacklist sctp
blacklist tipc
install sctp /bin/false
install tipc /bin/false
CONF
```
@@check
```bash
lsmod | grep -E '^(sctp|tipc) '    # không có dòng nào
sudo modprobe -n -v sctp           # có dòng: install /bin/false
sudo modprobe -n -v tipc           # có dòng: install /bin/false
sudo modprobe sctp; echo $?        # khác 0, lsmod vẫn không có sctp
```
@@traps
- Chỉ ghi `blacklist sctp` thì `sudo modprobe sctp` vẫn nạp được module như thường.
- File trong `/etc/modprobe.d/` phải có đuôi `.conf`; đặt tên khác thì modprobe bỏ qua và cấu hình không có hiệu lực.
- Cấu hình không tự gỡ module đang nạp; quên `modprobe -r` thì module vẫn hoạt động cho tới khi khởi động lại.

@@@ cks-sh-footprint-04
comp: sh-footprint
level: 3
minutes: 8
title: Cổng 2323 vẫn mở dù dịch vụ bảo trì đã bị dừng
context: node worker, có quyền sudo
docs: Securing a Cluster | https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
refs: cks-study-guide
@@task
Đồng nghiệp đã chạy `systemctl stop maint-agent.service`, nhưng TCP cổng `2323` trên node vẫn đang lắng nghe.

1. Tìm unit đang giữ cổng và ghi tên đầy đủ của nó vào `/opt/course/37/unit.txt`.
2. Đóng cổng.
3. Bảo đảm cả unit đó lẫn `maint-agent.service` không thể được khởi động lại, kể cả bằng tay hay do unit khác kéo theo.

Không xoá file unit gốc.
@@setup
Chạy trên node VM dùng để tập.

```bash
sudo mkdir -p /opt/course/37 /usr/local/lib/systemd/system && sudo chown "$USER" /opt/course/37
sudo tee /usr/local/lib/systemd/system/maint-agent.service >/dev/null <<'UNIT'
[Service]
ExecStart=/bin/sleep infinity
UNIT
sudo tee /usr/local/lib/systemd/system/maint-agent.socket >/dev/null <<'UNIT'
[Socket]
ListenStream=2323

[Install]
WantedBy=sockets.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now maint-agent.socket
```
@@solution
`ss` cho thấy chính `systemd` (PID 1) đang giữ cổng, dấu hiệu của socket activation: socket unit mở cổng thay cho dịch vụ và khởi động dịch vụ khi có kết nối. `list-sockets` cho biết unit nào ứng với cổng.

```bash
sudo ss -tlnp | grep ':2323'
systemctl list-sockets | grep 2323
echo maint-agent.socket > /opt/course/37/unit.txt
```

Tắt socket, dừng dịch vụ phòng khi nó đã được kích hoạt, rồi `mask` cả hai để không gì khởi động lại được.

```bash
sudo systemctl disable --now maint-agent.socket
sudo systemctl stop maint-agent.service
sudo systemctl mask maint-agent.socket maint-agent.service
```
@@check
```bash
cat /opt/course/37/unit.txt                                  # maint-agent.socket
sudo ss -tlnp | grep ':2323'                                 # không còn dòng nào
systemctl is-enabled maint-agent.socket maint-agent.service  # masked, masked
sudo systemctl start maint-agent.socket                      # lỗi: unit is masked
```
@@traps
- Chỉ tắt `.service` thì socket vẫn lắng nghe, và kết nối đầu tiên tới cổng sẽ khởi động lại dịch vụ.
- `disable` chỉ bỏ tự khởi động, vẫn cho `systemctl start` bằng tay; yêu cầu không thể khởi động lại đòi hỏi `mask`.
