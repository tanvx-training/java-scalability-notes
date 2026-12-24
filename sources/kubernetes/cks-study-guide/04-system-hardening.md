# Chương 4. System Hardening

Domain "system hardening" xử lý các khía cạnh bảo mật liên quan đến hệ thống host bên dưới đang chạy các Kubernetes cluster node. Các chủ đề được bàn ở đây đề cập đến những kỹ thuật và tùy chọn cấu hình về cơ bản là chức năng cốt lõi của Linux. Chúng bao gồm việc vô hiệu hóa service và gỡ bỏ package, quản lý user và group, vô hiệu hóa port, và thiết lập các firewall rule. Cuối cùng, chương này bàn về các công cụ hardening của Linux kernel có thể hạn chế những thao tác mà một process chạy trong container có thể thực hiện ở cấp host.

Ở mức tổng quan, chương này đề cập đến các khái niệm sau:

- Giảm thiểu footprint của hệ điều hành host
- Giảm thiểu IAM role
- Giảm thiểu truy cập từ bên ngoài vào mạng
- Sử dụng các công cụ hardening kernel như AppArmor và seccomp

## Giảm thiểu footprint của hệ điều hành host

Các cluster node chạy trên máy vật lý hoặc máy ảo. Trong hầu hết trường hợp, hệ điều hành trên các máy đó là một bản phân phối Linux. Hiển nhiên, hệ điều hành có thể để lộ các lỗ hổng bảo mật.

Theo thời gian, bạn cần giữ phiên bản hệ điều hành luôn cập nhật với các bản vá bảo mật mới nhất. Quá trình này có thể bao gồm việc nâng cấp hệ điều hành của một node, ví dụ từ Ubuntu 18 lên 22. Việc nâng cấp hệ điều hành nằm ngoài phạm vi của cuốn sách này; để biết thêm thông tin, hãy xem tài liệu Linux liên quan.

Nhiều bản phân phối Linux, chẳng hạn như Ubuntu, đi kèm các công cụ, ứng dụng và service bổ sung không nhất thiết cần cho việc vận hành Kubernetes cluster. Với vai trò quản trị viên, nhiệm vụ của bạn là xác định các rủi ro bảo mật, vô hiệu hóa hoặc gỡ bỏ mọi chức năng đặc thù của hệ điều hành có thể để lộ lỗ hổng, và giữ cho hệ điều hành được vá để có các bản sửa bảo mật mới nhất. Hệ điều hành càng ít chức năng thì rủi ro càng nhỏ.

> **CIS benchmark cho Ubuntu Linux**
>
> Để làm tài liệu tham chiếu, bạn có thể muốn so sánh cấu hình hệ điều hành của mình với CIS benchmark cho Ubuntu Linux.

### Kịch bản: Kẻ tấn công khai thác lỗ hổng của một package

Hình 4-1 minh họa một kẻ tấn công khai thác lỗ hổng của một package được cài trên hệ thống. Ví dụ, ứng dụng đó có thể là trình quản lý package snapd. Giả sử kẻ tấn công lợi dụng lỗ hổng đã biết USN-5292-1, vốn có khả năng làm lộ thông tin nhạy cảm cho kẻ tấn công.

![Hình 4-1. Kẻ tấn công khai thác một lỗ hổng ở cấp hệ điều hành](images/04-system-hardening/fig-01.png)

*Hình 4-1. Kẻ tấn công khai thác một lỗ hổng ở cấp hệ điều hành*

Phần sau sẽ giải thích cách giảm thiểu rủi ro bảo mật đối với các service và package không thực sự cần cho việc vận hành Kubernetes bằng cách đơn giản là vô hiệu hóa hoặc gỡ bỏ chúng.

### Vô hiệu hóa service

Trên Linux, nhiều ứng dụng chạy dưới dạng service ở chế độ nền. Service có thể được quản lý bằng công cụ dòng lệnh `systemctl`. Lệnh `systemctl` sau liệt kê tất cả các service đang chạy:

```bash
$ systemctl | grep running
...
snapd.service   loaded active running   Snap Daemon
```

Một trong những service chúng ta không cần để vận hành cluster node là trình quản lý package snapd. Để biết thêm chi tiết về service này, hãy lấy trạng thái của nó bằng subcommand `status`:

```bash
$ systemctl status snapd
● snapd.service - Snap Daemon
     Loaded: loaded (/lib/systemd/system/snapd.service; enabled; vendor \
     preset: enabled)
     Active: active (running) since Mon 2022-09-19 22:49:56 UTC; 30min ag
TriggeredBy: ● snapd.socket
   Main PID: 704 (snapd)
      Tasks: 12 (limit: 2339)
     Memory: 45.9M
     CGroup: /system.slice/snapd.service
             └─704 /usr/lib/snapd/snapd
```

Bạn có thể dừng service bằng subcommand `stop` của `systemctl`:

```bash
$ sudo systemctl stop snapd
Warning: Stopping snapd.service, but it can still be activated by:
  snapd.socket
```

Chạy subcommand `disable` để ngăn service được khởi động lại khi hệ thống restart:

```bash
$ sudo systemctl disable snapd
Removed /etc/systemd/system/multi-user.target.wants/snapd.service.
```

Lúc này service đã được dừng và vô hiệu hóa:

```bash
$ systemctl status snapd
● snapd.service - Snap Daemon
     Loaded: loaded (/lib/systemd/system/snapd.service; disabled; vendor
     preset: enabled)
     Active: inactive (dead) since Mon 2022-09-19 23:22:22 UTC; 4min 4s a
TriggeredBy: ● snapd.socket
   Main PID: 704 (code=exited, status=0/SUCCESS)
```

### Gỡ bỏ các package không mong muốn

Giờ service đã bị vô hiệu hóa, không còn lý do gì để giữ lại package nữa. Bạn có thể gỡ package để giải phóng thêm dung lượng đĩa và bộ nhớ. Bạn có thể dùng lệnh `apt purge` để gỡ một package cùng các package phụ thuộc bắc cầu của nó, như minh họa dưới đây:

```bash
$ sudo apt purge --auto-remove snapd
Reading package lists... Done
Building dependency tree
Reading state information... Done
The following packages will be REMOVED:
  snapd* squashfs-tools*
0 upgraded, 0 newly installed, 2 to remove and 116 not upgraded.
After this operation, 147 MB disk space will be freed.
Do you want to continue? [Y/n] y
...
```

Bạn có thể dùng cùng lệnh này ngay cả khi package không được điều khiển bởi một service nào. Hãy xác định những package bạn không cần và đơn giản là gỡ chúng đi. Kết quả bạn sẽ có một hệ thống với footprint gọn nhẹ hơn nhiều.

Một kẻ tấn công tiềm tàng không còn có thể dùng service snapd để khai thác hệ thống nữa. Bạn nên lặp lại quá trình này cho mọi service không mong muốn. Kết quả là service snapd không còn tồn tại trên hệ thống:

```bash
$ systemctl status snapd
Unit snapd.service could not be found.
```

## Giảm thiểu IAM role

Quản lý danh tính và quyền truy cập (identity and access management, IAM) ở cấp hệ thống bao gồm việc quản lý các user Linux, các group mà họ thuộc về, và các quyền được cấp cho họ. Mọi thư mục và file đều có file permission gán cho một user.

Quản lý user và quyền truy cập đúng cách là trách nhiệm kinh điển của mọi quản trị viên hệ thống. Mặc dù vai trò quản trị viên Kubernetes của bạn có thể không trực tiếp liên quan đến IAM ở cấp hệ thống, việc hiểu các hệ quả đối với bảo mật là rất quan trọng. Nhiều khả năng bạn sẽ phải làm việc cùng một đồng nghiệp để hardening hệ thống đang chạy Kubernetes cluster.

Phần này sẽ giới thiệu ngắn gọn về cách quản lý user và group. Chúng ta cũng sẽ bàn về cách đặt file permission và quyền sở hữu (ownership) để giảm thiểu quyền truy cập nhiều nhất có thể. Trong sách này chúng ta chỉ lướt qua bề mặt của chủ đề. Để biết thêm thông tin, hãy tham khảo tài liệu Linux mà bạn chọn.

### Kịch bản: Kẻ tấn công dùng credential để truy cập file

Một vụ xâm phạm bảo mật có thể dẫn đến việc credential của user bị đánh cắp. Việc có được credential hợp lệ của user mở ra cánh cửa cho các hướng tấn công (attack vector) khác. Hình 4-2 cho thấy một kẻ tấn công có thể đăng nhập vào một cluster node bằng credential bị đánh cắp và giờ có thể tương tác với tất cả file và thư mục theo các quyền đã cấp cho user đó.

![Hình 4-2. Kẻ tấn công dùng credential đánh cắp được để truy cập file](images/04-system-hardening/fig-02.png)

*Hình 4-2. Kẻ tấn công dùng credential đánh cắp được để truy cập file*

Bạn nên tuân theo nguyên tắc đặc quyền tối thiểu (principle of least privilege). Chỉ cấp quyền quản trị cho một nhóm user giới hạn. Mọi user khác chỉ nên được phép thực hiện các thao tác cần thiết để làm công việc của họ.

### Tìm hiểu về quản lý user

Mọi user phải xác thực với hệ thống để sử dụng nó. User đã xác thực được truy cập các tài nguyên dựa trên quyền được gán. Phần này sẽ hướng dẫn bạn các thao tác chính cần thiết để quản lý user.

#### Liệt kê user

Để liệt kê tất cả user trên hệ thống, hãy hiển thị nội dung file `/etc/passwd`. Mỗi mục tuân theo mẫu chung `username:password:UID:GID:comment:home:shell`. Một số trường trong mẫu có thể để trống:

```bash
$ cat /etc/passwd
root:x:0:0:root:/root:/bin/bash
nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin
...
```

Output của lệnh hiển thị user root ở vị trí đầu tiên. Phần cuối của chuỗi cho user `root`, `/bin/bash`, cho biết user này được phép đăng nhập vào hệ thống với shell `bash`. Các user khác có thể hoàn toàn không được phép đăng nhập. Với những user đó, bạn sẽ thấy chuỗi `/usr/sbin/nologin` được gán cho trường `shell`.

Tại bất kỳ thời điểm nào, bạn có thể xem những process nào đã được các user khởi chạy. Lệnh sau hiển thị tất cả process `bash`, kèm user tương ứng đã khởi chạy nó:

```bash
$ ps aux | grep bash
root         956  0.0  0.4  22512 19200 pts/0    Ss   17:57   0:00 -bash
root        7064  0.0  0.0   6608  2296 pts/0    S+   18:08   0:00 grep \
--color=auto bash
```

#### Thêm user

Vào một lúc nào đó, bạn có thể muốn cho các thành viên trong team truy cập vào những máy đang chạy cluster node, với quyền hạn chế. Bạn có thể thêm user mới vào hệ thống bằng lệnh `adduser`. Thêm cờ `--shell /sbin/nologin` để vô hiệu hóa quyền truy cập shell của user. Lệnh sau tạo user `ben`:

```bash
$ sudo adduser ben
Adding user ‘ben’ ...
Adding new group ‘ben’ (1001) ...
Adding new user ‘ben’ (1001) with group ‘ben’ ...
Creating home directory ‘/home/ben’ ...
Copying files from ‘/etc/skel’ ...
New password:
Retype new password:
...
```

Mục của user đã được thêm vào file `/etc/passwd`:

```bash
$ cat /etc/passwd
...
ben:x:1001:1001:,,,:/home/ben:/bin/bash
```

#### Chuyển sang một user

Bạn có thể đổi user trong một shell bằng lệnh `su`. Lệnh sau chuyển sang user `ben` mà chúng ta đã tạo trước đó. Bạn sẽ được yêu cầu nhập password của user:

```bash
$ su ben
Password:
ben@controlplane:/root$ pwd
/root
```

Shell sẽ cho biết user hiện tại qua prompt của nó. Bạn sẽ thừa hưởng các biến môi trường từ tài khoản đang dùng khi chạy lệnh `su`. Để tạo một môi trường mới, hãy thêm dấu gạch ngang vào lệnh `su`:

```bash
$ su - ben
ben@controlplane:~$ pwd
/home/ben
```

Một cách khác để tạm thời chuyển user là dùng lệnh `sudo`. Bạn cần có đặc quyền nâng cao để chạy lệnh này. Do đó, lệnh `sudo` tương đương với "chạy lệnh này với tư cách quản trị viên":

```bash
$ sudo -u ben pwd
/root
```

#### Xóa user

Các thành viên trong team, được đại diện bằng user trong hệ thống, có thể chuyển sang team khác hoặc đơn giản là rời công ty. Bạn sẽ muốn thu hồi quyền truy cập của user để ngăn việc sử dụng trái phép credential. Lệnh sau xóa user, bao gồm cả thư mục home của user:

```bash
$ sudo userdel -r ben
```

### Tìm hiểu về quản lý group

Đối với quản trị viên hệ thống, việc gom các user có yêu cầu truy cập tương tự vào group thuận tiện hơn là kiểm soát quyền ở cấp từng user riêng lẻ. Các hệ thống Linux cung cấp khái niệm group như một cách tổ chức user theo team hoặc theo vai trò cụ thể trong tổ chức. Chúng ta sẽ đề cập ngắn gọn những khía cạnh quan trọng nhất của việc quản lý group.

#### Liệt kê group

Có thể liệt kê group bằng cách xem nội dung file `/etc/group`. Mỗi mục tuân theo mẫu chung `groupname:password:GID:group members`:

```bash
$ cat /etc/group
root:x:0:
plugdev:x:46:packer
nogroup:x:65534:
...
```

Như bạn thấy trong output, một số trường có thể để trống. Group duy nhất có thành viên được gán là `plugdev`, với thành viên tên `packer`.

#### Thêm group

Dùng lệnh `groupadd` để thêm group mới. Ví dụ sau thêm group `kube-developers`:

```bash
$ sudo groupadd kube-developers
```

Group giờ sẽ được liệt kê trong file `/etc/group`. Lưu ý rằng group identifier là 1004:

```bash
$ cat /etc/group
...
kube-developers:x:1004:
```

#### Gán user vào group

Để gán một group cho user, hãy dùng lệnh `usermod`. Lệnh sau thêm user `ben` vào group `kube-developers`:

```bash
$ sudo usermod -g kube-developers ben
```

Group identifier 1004 đóng vai trò đại diện cho group `kube-developers`:

```bash
$ cat /etc/passwd | grep ben
ben:x:1001:1004:,,,:/home/ben:/bin/bash
```

#### Xóa group

Đôi khi bạn muốn loại bỏ hẳn một group. Có thể vai trò trong tổ chức mà một group Linux đại diện không còn tồn tại nữa. Dùng lệnh `groupdel` để xóa group. Bạn sẽ nhận được thông báo lỗi nếu vẫn còn thành viên thuộc group đó:

```bash
$ sudo groupdel kube-developers
groupdel: cannot remove the primary group of user ben
```

Trước khi xóa group, bạn nên gán lại các thành viên sang một group khác bằng lệnh `usermod`. Lệnh sau đổi group từ `kube-developers` sang `kube-admins`. Giả sử group `kube-admins` đã được tạo trước đó:

```bash
$ sudo usermod -g kube-admins ben
$ sudo groupdel kube-developers
```

### Tìm hiểu về file permission và ownership

Gán file permission với quyền truy cập tối thiểu nhất có thể là điều cốt yếu để tối đa hóa bảo mật. Đây là lúc file permission và ownership của Linux phát huy tác dụng. Tôi sẽ chỉ bàn về các thao tác liên quan ở mức tổng quan. Hãy tham khảo bài blog của Linux Foundation về Linux file permission để biết thêm chi tiết.

#### Xem file permission và ownership

Mọi user đều có thể tạo thư mục và file mới. Ví dụ, bạn có thể dùng lệnh `touch` để tạo một file rỗng. Lệnh sau tạo một file tên `my-file` trong thư mục hiện tại:

```bash
$ touch my-file
```

Để xem nội dung thư mục ở định dạng "long", hãy dùng lệnh `ls`. Định dạng long của output, được yêu cầu bằng tham số dòng lệnh `-l`, hiển thị file permission và file ownership:

```bash
$ ls -l
total 0
-rw-r--r-- 1 root root 0 Sep 26 17:53 my-file
```

Phần quan trọng trong output là `-rw-r--r--`. Ký tự đầu tiên là ký tự permission đặc biệt có thể khác nhau tùy hệ thống, theo sau là ba nhóm với ký hiệu `rwx`. Ba ký tự đầu là quyền của owner, bộ ba ký tự thứ hai là quyền của group, và ba ký tự cuối biểu thị quyền của tất cả user. Ký hiệu `r` nghĩa là quyền đọc, `w` là quyền ghi, và `x` là quyền thực thi. Trong ví dụ trên, user `root` có thể đọc và ghi file, còn group và tất cả user khác chỉ có thể đọc file.

#### Thay đổi file ownership

Dùng lệnh `chown` để thay đổi user và group được gán cho một file hoặc thư mục. Cú pháp của lệnh theo mẫu `chown owner:group filename`. Lệnh sau đổi ownership của file sang user `ben` nhưng không gán lại group. User chạy lệnh `chown` cần có quyền ghi:

```bash
$ chown ben my-file
$ ls -l
total 0
-rw-r--r-- 1 ben  root 0 Sep 26 17:53 my-file
```

#### Thay đổi file permission

Bạn có thể thêm hoặc bỏ permission bằng lệnh `chmod` với nhiều cách ký hiệu khác nhau. Ví dụ, dùng lệnh sau để bỏ quyền ghi của file owner:

```bash
$ chmod -w file1
$ ls -l
total 0
-r--r--r-- 1 ben  root 0 Sep 26 17:53 my-file
```

## Giảm thiểu truy cập từ bên ngoài vào mạng

Truy cập từ bên ngoài vào các cluster node chỉ nên được cho phép trên những port cần thiết để vận hành Kubernetes. Chúng ta đã bàn về các port chuẩn của Kubernetes trong mục "Bảo vệ metadata và endpoint của node". Truy cập vào mọi port khác nên bị chặn.

### Xác định và vô hiệu hóa các port đang mở

Những ứng dụng như FTP server, web server, và các dịch vụ chia sẻ file và in ấn như Samba mở port như một phương tiện để phơi bày endpoint giao tiếp cho client. Việc chạy các ứng dụng mở giao tiếp mạng có thể làm lộ rủi ro bảo mật. Bạn có thể loại bỏ rủi ro bằng cách đơn giản là vô hiệu hóa service và gỡ cài đặt ứng dụng.

Giả sử chúng ta đã cài web server Apache 2 HTTP trên một control plane node bằng các lệnh sau:

```bash
$ sudo apt update
$ sudo apt install apache2
```

> **Cập nhật về lệnh netstat**
>
> Lệnh `netstat` đã bị deprecated, thay bằng lệnh `ss` nhanh hơn và dễ đọc hơn đối với con người. Để biết thêm thông tin, hãy tham khảo tài liệu của hệ điều hành bạn đang dùng.

Chúng ta có thể kiểm tra tất cả port đang mở bằng công cụ dòng lệnh `ss`, một tiện ích có chức năng tương tự `netstat`. Lệnh sau hiển thị tất cả port đang mở, kèm process của chúng. Trong đó có port 80 do Apache 2 phơi ra:

```bash
$ sudo ss -ltpn
State    Recv-Q   Send-Q   Local Address:Port   Peer Address:Port   Proce
...
LISTEN   0        511      *:80                 *:*                 users
(("apache2",pid=18435,fd=4),("apache2",pid=18434,fd=4),("apache2", ]\
pid=18432,fd=4))
```

Có thể bạn chỉ cần web server tạm thời và đơn giản là quên mất mình đã cài nó. Process hiện đang được quản lý bởi một server. Bạn có thể xem trạng thái của service bằng lệnh `systemctl status`:

```bash
$ sudo systemctl status apache2
● apache2.service - The Apache HTTP Server
     Loaded: loaded (/lib/systemd/system/apache2.service; enabled; vendor
     preset: enabled)
     Active: active (running) since Tue 2022-09-20 22:25:25 UTC; 39s ago
       Docs: https://httpd.apache.org/docs/2.4/
   Main PID: 18432 (apache2)
      Tasks: 55 (limit: 2339)
     Memory: 5.6M
     CGroup: /system.slice/apache2.service
             ├─18432 /usr/sbin/apache2 -k start
             ├─18434 /usr/sbin/apache2 -k start
             └─18435 /usr/sbin/apache2 -k start
```

Kubernetes không cần đến Apache 2. Chúng ta quyết định tắt service và gỡ cài đặt package:

```bash
$ sudo systemctl stop apache2
$ sudo systemctl disable apache2
Synchronizing state of apache2.service with SysV service script with \
/lib/systemd/systemd-sysv-install.
Executing: /lib/systemd/systemd-sysv-install disable apache2
Removed /etc/systemd/system/multi-user.target.wants/apache2.service.
$ sudo apt purge --auto-remove apache2
```

Xác nhận rằng port không còn được sử dụng. Lệnh `ss` không còn tìm thấy ứng dụng nào phơi port 80:

```bash
$ sudo ss -ltpn | grep :80
```

### Thiết lập firewall rule

Một cách khác để kiểm soát port là nhờ firewall ở cấp hệ điều hành. Trên Linux, bạn có thể dùng Uncomplicated Firewall (UFW). Phần này sẽ giới thiệu rất ngắn gọn cách bật UFW và cách cấu hình firewall rule.

Theo nguyên tắc đặc quyền tối thiểu, bạn nên bắt đầu bằng việc bật firewall và đặt các deny rule cho *mọi* lưu lượng mạng vào và ra. Các lệnh sau minh họa các bước để đạt được điều đó:

```bash
$ sudo ufw allow ssh
Rules updated
Rules updated (v6)
$ sudo ufw default deny outgoing
Default outgoing policy changed to deny
(be sure to update your rules accordingly)
$ sudo ufw default deny incoming
Default incoming policy changed to deny
(be sure to update your rules accordingly)
$ sudo ufw enable
Command may disrupt existing ssh connections. Proceed with operation (y|n
Firewall is active and enabled on system startup
```

Bạn sẽ muốn cho phép các công cụ bên ngoài như `kubectl` kết nối đến API server đang chạy trên port 6443. Trên control plane node, chạy lệnh sau để cho phép truy cập vào port của API server:

```bash
$ sudo ufw allow 6443
Rule added
Rule added (v6)
```

Bạn sẽ phải lặp lại quy trình tương tự để mở các port khác trên control plane node và worker node. Hãy bảo đảm rằng mọi port không cần thiết để vận hành Kubernetes đều bị chặn.

## Sử dụng các công cụ hardening kernel

Các ứng dụng hoặc process chạy bên trong container có thể thực hiện system call. Một ví dụ điển hình là lệnh `curl` thực hiện một HTTP request. System call là một sự trừu tượng hóa trong lập trình, chạy ở user space, dùng để yêu cầu một dịch vụ từ kernel. Chúng ta có thể hạn chế những system call nào được phép thực hiện nhờ các công cụ hardening kernel. Kỳ thi CKS nêu rõ hai công cụ trong lĩnh vực này là AppArmor và seccomp. Chúng ta sẽ bàn về cả hai công cụ và cơ chế tích hợp chúng với Kubernetes.

### Sử dụng AppArmor

AppArmor cung cấp kiểm soát truy cập cho các chương trình chạy trên hệ thống Linux. Công cụ này hiện thực một lớp bảo mật bổ sung giữa các ứng dụng được gọi trong user space và chức năng hệ thống bên dưới. Ví dụ, chúng ta có thể hạn chế các lời gọi mạng hoặc tương tác với filesystem. Nhiều bản phân phối Linux (ví dụ Debian, Ubuntu, openSUSE) đã đi kèm sẵn AppArmor. Vì vậy, AppArmor không cần cài đặt thủ công. Các bản phân phối Linux không hỗ trợ AppArmor thì dùng Security-Enhanced Linux (SELinux), vốn có cách tiếp cận tương tự AppArmor. Việc hiểu SELinux nằm ngoài phạm vi kỳ thi CKS.

#### Tìm hiểu về profile

Các rule định nghĩa chương trình được hay không được làm gì được khai báo trong một AppArmor profile. Mỗi profile cần được nạp (load) vào AppArmor trước khi có hiệu lực. AppArmor cung cấp công cụ dòng lệnh để kiểm tra các profile đã được nạp. Chạy lệnh `aa-status` để xem tóm tắt tất cả profile đã nạp. Bạn sẽ thấy AppArmor đã đi kèm sẵn một tập profile ứng dụng mặc định để bảo vệ các service của Linux:

```bash
$ sudo aa-status
apparmor module is loaded.
31 profiles are loaded.
31 profiles are in enforce mode.
   /snap/snapd/15177/usr/lib/snapd/snap-confine
   ...
0 profiles are in complain mode.
14 processes have profiles defined.
14 processes are in enforce mode.
   /pause (11934) docker-default
   ...
0 processes are in complain mode.
0 processes are unconfined but have a profile defined.
```

Chế độ (mode) của profile quyết định cách xử lý các rule tại runtime khi có một sự kiện khớp xảy ra. AppArmor phân biệt hai loại profile mode:

*Enforce*

Hệ thống bắt buộc thực thi các rule, báo cáo vi phạm và ghi vào syslog. Bạn sẽ muốn dùng chế độ này để ngăn một chương trình thực hiện những lời gọi cụ thể.

*Complain*

Hệ thống không bắt buộc thực thi các rule nhưng sẽ ghi các vi phạm vào log. Chế độ này hữu ích nếu bạn muốn khám phá những lời gọi mà một chương trình thực hiện.

Ví dụ 4-1 định nghĩa một custom profile trong file `k8s-deny-write` để hạn chế quyền ghi file. File này cần được đặt trong thư mục `/etc/apparmor.d` của mọi worker node chạy workload. Việc giải thích chi tiết tất cả các rule nằm ngoài phạm vi cuốn sách này. Để biết thêm thông tin, hãy xem AppArmor wiki.

**Ví dụ 4-1. Một AppArmor profile để hạn chế quyền ghi file**

```text
#include <tunables/global>

profile k8s-deny-write flags=(attach_disconnected) { # ❶
  #include <abstractions/base>

  file, # ❷

  deny /** w, # ❸
}
```

❶ Định danh sau keyword `profile` là tên của profile.

❷ Áp dụng cho các thao tác với file.

❸ Cấm mọi thao tác ghi file.

#### Thiết lập một custom profile

Để nạp profile vào AppArmor, hãy chạy lệnh sau trên worker node:

```bash
$ sudo apparmor_parser /etc/apparmor.d/k8s-deny-write
```

Lệnh này mặc định dùng chế độ enforce. Để nạp profile ở chế độ complain, dùng tùy chọn `-C`. Giờ lệnh `aa-status` sẽ liệt kê thêm profile này bên cạnh các profile mặc định. Như bạn thấy trong output, profile được liệt kê ở chế độ enforce:

```bash
$ sudo aa-status
apparmor module is loaded.
32 profiles are loaded.
32 profiles are in enforce mode.
   k8s-deny-write
   ...
```

AppArmor hỗ trợ thêm các lệnh tiện ích bổ sung trong một package tiện ích. Bạn có thể cài package này thủ công bằng các lệnh sau nếu muốn dùng chúng:

```bash
$ sudo apt-get update
$ sudo apt-get install apparmor-utils
```

Sau khi cài đặt, bạn có thể dùng lệnh `aa-enforce` để nạp profile ở chế độ enforce, và `aa-complain` để nạp profile ở chế độ complain. Với kỳ thi, có lẽ dùng luôn lệnh chuẩn `apparmor_parser` sẽ dễ hơn.

#### Áp dụng profile cho container

Bạn cần bảo đảm một vài điều kiện tiên quyết trước khi dùng các rule AppArmor trong định nghĩa Pod. Thứ nhất, container runtime cần hỗ trợ AppArmor để các rule có hiệu lực. Thêm vào đó, AppArmor cần được cài đặt trên worker node chạy Pod. Cuối cùng, hãy chắc chắn bạn đã nạp profile như mô tả ở phần trước.

Ví dụ 4-2 cho thấy một YAML manifest của Pod được định nghĩa trong file `pod.yaml`. Để áp dụng profile cho container, bạn sẽ cần đặt một annotation cụ thể. Annotation key cần dùng key theo định dạng `container.apparmor.security.beta.kubernetes.io/<container-name>`. Trong trường hợp của chúng ta, tên container là `hello`. Key đầy đủ là `container.apparmor.security.beta.kubernetes.io/hello`. Giá trị của annotation theo mẫu `localhost/<profile-name>`. Custom profile chúng ta muốn dùng ở đây là `k8s-deny-write`. Để biết thêm về các tùy chọn cấu hình, hãy xem tài liệu Kubernetes.

**Ví dụ 4-2. Một Pod áp dụng AppArmor profile cho container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hello-apparmor
  annotations:
    container.apparmor.security.beta.kubernetes.io/hello: localhost/k8s-deny-write # ❶ ❷
spec:
  containers:
  - name: hello # ❸
    image: busybox:1.28
    command: ["sh", "-c", "echo 'Hello AppArmor!' && sleep 1h"]
```

❶ Annotation key gồm một tiền tố cố định (hard-coded) và tên container, phân tách bằng ký tự gạch chéo.

❷ Tên profile có sẵn trên node hiện tại, được chỉ ra bởi `localhost`.

❸ Tên container.

Chúng ta đã sẵn sàng tạo Pod. Chạy lệnh `apply` và trỏ nó đến YAML manifest. Chờ đến khi Pod chuyển sang trạng thái "Running":

```bash
$ kubectl apply -f pod.yaml
pod/hello-apparmor created
$ kubectl get pod hello-apparmor
NAME             READY   STATUS    RESTARTS   AGE
hello-apparmor   1/1     Running   0          4s
```

Giờ bạn có thể mở shell vào container và thực hiện một thao tác ghi file:

```bash
$ kubectl exec -it hello-apparmor -- /bin/sh
/ # touch test.txt
touch: test.txt: Permission denied
```

AppArmor sẽ ngăn việc ghi file vào filesystem của container. Thông báo "Permission denied" sẽ hiện ra nếu bạn thử thực hiện thao tác đó.

### Sử dụng seccomp

Seccomp, viết tắt của "Secure Computing Mode", là một tính năng khác của Linux kernel có thể hạn chế các lời gọi từ userspace vào kernel. Seccomp profile là cơ chế để định nghĩa các rule hạn chế syscall và các đối số của chúng. Dùng seccomp có thể giảm rủi ro bị khai thác một lỗ hổng của Linux kernel. Để biết thêm về seccomp trên Kubernetes, hãy xem tài liệu.

#### Áp dụng profile mặc định của container runtime cho container

Các container runtime, chẳng hạn Docker Engine hoặc containerd, đi kèm một seccomp profile mặc định. Seccomp profile mặc định cho phép những syscall được các ứng dụng dùng phổ biến nhất, đồng thời cấm sử dụng các syscall bị coi là nguy hiểm.

Kubernetes không áp dụng profile mặc định của container runtime cho container khi tạo Pod, nhưng bạn có thể bật điều đó bằng feature gate `SeccompDefault`. Một cách khác, bạn có thể chọn dùng tính năng này cho từng Pod bằng cách đặt loại seccomp profile thành `RuntimeDefault` nhờ thuộc tính security context `seccompProfile`. Ví dụ 4-3 minh họa cách dùng.

**Ví dụ 4-3. Một Pod áp dụng seccomp profile mặc định do container runtime cung cấp**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hello-seccomp
spec:
  securityContext:
    seccompProfile:
      type: RuntimeDefault # ❶
  containers:
  - name: hello
    image: busybox:1.28
    command: ["sh", "-c", "echo 'Hello seccomp!' && sleep 1h"]
```

❶ Áp dụng profile mặc định của container runtime.

Bạn có thể khởi chạy Pod bằng lệnh `apply` và trỏ đến YAML manifest. Pod sẽ chuyển sang trạng thái "Running":

```bash
$ kubectl apply -f pod.yaml
pod/hello-seccomp created
$ kubectl get pod hello-seccomp
NAME            READY   STATUS    RESTARTS   AGE
hello-seccomp   1/1     Running   0          4s
```

Lệnh `echo` chạy trong container được seccomp profile mặc định coi là không có vấn đề gì về mặt bảo mật. Lệnh sau kiểm tra log của container:

```bash
$ kubectl logs hello-seccomp
Hello seccomp!
```

Lời gọi đã được cho phép và kết quả là thông báo "Hello seccomp!" được ghi ra standard output.

#### Thiết lập một custom profile

Ngoài profile mặc định của container runtime, bạn có thể tạo và thiết lập custom profile của riêng mình. Thư mục chuẩn cho các file này là `/var/lib/kubelet/seccomp`. Chúng ta sẽ tổ chức các custom profile trong thư mục con `profiles`. Tạo thư mục nếu nó chưa tồn tại:

```bash
$ sudo mkdir -p /var/lib/kubelet/seccomp/profiles
```

Chúng ta quyết định tạo custom profile trong file `mkdir-violation.json` ở thư mục profile. Ví dụ 4-4 cho thấy chi tiết định nghĩa profile. Tóm lại, bộ rule không cho phép sử dụng syscall `mkdir`.

**Ví dụ 4-4. Một seccomp profile ngăn thực thi syscall `mkdir`**

```json
{
    "defaultAction": "SCMP_ACT_ALLOW", // ❶
    "architectures": [ // ❷
        "SCMP_ARCH_X86_64",
        "SCMP_ARCH_X86",
        "SCMP_ARCH_X32"
    ],
    "syscalls": [
        {
            "names": [
                "mkdir"
            ],
            "action": "SCMP_ACT_ERRNO" // ❸
        }
    ]
}
```

❶ Action mặc định áp dụng cho mọi system call. Ở đây chúng ta cho phép tất cả syscall bằng `SCMP_ACT_ALLOW`.

❷ Bạn có thể lọc theo các kiến trúc cụ thể mà action mặc định sẽ áp dụng. Việc khai báo field này là tùy chọn.

❸ Action mặc định có thể bị ghi đè bằng cách khai báo các rule chi tiết hơn. Action `SCMP_ACT_ERRNO` sẽ ngăn việc thực thi syscall `mkdir`.

Việc đặt một custom profile vào thư mục `/var/lib/kubelet/seccomp` không tự động áp dụng các rule cho Pod. Bạn vẫn cần cấu hình Pod để sử dụng nó.

#### Áp dụng custom profile cho container

Áp dụng một custom profile theo mẫu tương tự như áp dụng profile mặc định của container runtime, với vài khác biệt nhỏ. Như bạn thấy trong Ví dụ 4-5, chúng ta trỏ thuộc tính `seccompProfile` của security profile đến file `mkdir-violation.json` và đặt type là `Localhost`.

**Ví dụ 4-5. Một Pod áp dụng custom seccomp profile để ngăn syscall `mkdir`**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hello-seccomp
spec:
  securityContext:
    seccompProfile:
      type: Localhost # ❶
      localhostProfile: profiles/mkdir-violation.json # ❷
  containers:
  - name: hello
    image: busybox:1.28
    command: ["sh", "-c", "echo 'Hello seccomp!' && sleep 1h"]
    securityContext:
      allowPrivilegeEscalation: false
```

❶ Tham chiếu đến một profile trên node hiện tại.

❷ Áp dụng profile có tên `mkdir-violation.json` trong thư mục con `profiles`.

Tạo Pod bằng lệnh khai báo (declarative) `apply`. Chờ đến khi Pod chuyển sang trạng thái "Running":

```bash
$ kubectl apply -f pod.yaml
pod/hello-seccomp created
$ kubectl get pod hello-seccomp
NAME            READY   STATUS    RESTARTS   AGE
hello-seccomp   1/1     Running   0          4s
```

Mở shell vào container để xác minh rằng seccomp đã thực thi đúng các rule được áp dụng:

```bash
$ kubectl exec -it hello-seccomp -- /bin/sh
/ # mkdir test
mkdir: can't create directory test: Operation not permitted
```

Như bạn thấy trong output, thao tác hiển thị thông báo lỗi khi cố chạy lệnh `mkdir`. Rule trong custom profile đã bị vi phạm.

## Tóm tắt

Việc xử lý các khía cạnh bảo mật không chỉ giới hạn ở các component của Kubernetes cluster hay workload. Bạn còn có thể làm rất nhiều việc ở cấp hệ thống host. Chúng ta đã bàn về các khả năng khác nhau của hệ điều hành và cách sử dụng chúng để giảm thiểu các lỗ hổng bảo mật tiềm tàng.

Nhiều hệ điều hành đi kèm vô số package và service nhằm mang lại trải nghiệm phong phú hơn cho người dùng cuối. Điều quan trọng là xác định những chức năng không cần thiết để vận hành Kubernetes cluster. Hãy triệt để gỡ bỏ các package và service không cần thiết, và đóng những port bạn không cần. Bạn cũng sẽ muốn giới hạn user nào được phép truy cập vào các thư mục, file và ứng dụng cụ thể. Hãy dùng cơ chế quản lý user của Linux để hạn chế quyền.

Việc các ứng dụng và process chạy trong container thực hiện system call là rất phổ biến. Bạn có thể dùng các công cụ hardening của Linux kernel như AppArmor và seccomp để hạn chế những lời gọi đó. Chỉ cho phép những system call thiết yếu để đáp ứng nhu cầu của ứng dụng đang chạy trong container.

## Những điểm cốt yếu cho kỳ thi

*Có hiểu biết cơ bản về công cụ của hệ điều hành Linux.*

Kỳ thi CKS chủ yếu tập trung vào chức năng bảo mật trong Kubernetes. Domain này vượt sang ranh giới các tính năng bảo mật của hệ điều hành Linux. Bạn nên khám phá thêm các công cụ và khía cạnh bảo mật đặc thù của Linux, độc lập với nội dung trong chương này. Ở mức tổng quan, hãy làm quen với việc quản lý service, package, user và mạng trên Linux.

*Biết cách tích hợp các công cụ hardening của Linux kernel với Kubernetes.*

AppArmor và seccomp chỉ là một vài công cụ hardening kernel có thể tích hợp với Kubernetes để hạn chế các system call được thực hiện từ container. Hãy luyện tập quy trình nạp profile và áp dụng nó cho container. Để mở rộng tầm hiểu biết, bạn cũng có thể muốn khám phá các chức năng kernel khác hoạt động cùng Kubernetes, chẳng hạn SELinux hoặc sysctl.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Di chuyển đến thư mục *app-a/ch04/close-ports* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node duy nhất tên `kube-control-plane` và một worker node tên `kube-worker-1`. Sau khi xong, tắt cluster bằng `vagrant destroy -f`.

   Xác định process đang lắng nghe trên port 21 trong VM `kube-worker-1`. Bạn quyết định không phơi port này để giảm rủi ro kẻ tấn công khai thác nó. Đóng port bằng cách tắt process tương ứng.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

2. Di chuyển đến thư mục *app-a/ch04/apparmor* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node duy nhất tên `kube-control-plane`, và một worker node tên `kube-worker-1`. Sau khi xong, tắt cluster bằng `vagrant destroy -f`.

   Tạo một AppArmor profile tên `network-deny`. Profile phải ngăn mọi lưu lượng mạng vào và ra. Thêm profile vào tập rule AppArmor ở chế độ enforce. Áp dụng profile cho Pod tên `network-call` đang chạy trong namespace `default`. Kiểm tra log của Pod để bảo đảm rằng không thể thực hiện lời gọi mạng nữa.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

3. Di chuyển đến thư mục *app-a/ch04/seccomp* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node duy nhất tên `kube-control-plane`, và một worker node tên `kube-worker-1`. Sau khi xong, tắt cluster bằng `vagrant destroy -f`.

   Tạo một file seccomp profile tên `audit.json` ghi log tất cả syscall, đặt trong thư mục seccomp chuẩn. Áp dụng profile cho Pod tên `network-call` đang chạy trong namespace `default`. Kiểm tra file log `/var/log/syslog` để tìm các mục log.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

4. Tạo một Pod mới tên `sysctl-pod` với image `nginx:1.23.1`. Đặt các tham số sysctl `net.core.somaxconn` thành 1024 và `debug.iotrace` thành 1. Kiểm tra trạng thái của Pod.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng cách làm qua các lab CKS tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Shutting Down an Unnecessary Process
> - Identifying and Disabling Open Ports
> - Using AppArmor to Prevent Any Incoming and Outgoing Network Traffic
> - Logging syscalls with seccomp
> - Evaluating the Use of sysctl Commands
