# Chương 7. Monitoring, Logging, and Runtime Security

Domain cuối cùng của chương trình thi chủ yếu đề cập đến việc phát hiện hoạt động đáng ngờ ở cấp host và cấp container trong một Kubernetes cluster. Trước tiên chúng ta sẽ định nghĩa thuật ngữ *behavior analytics* (phân tích hành vi) và cách nó được áp dụng vào thế giới Kubernetes. Sau khi đã xong phần lý thuyết, chúng ta sẽ làm quen với công cụ Falco, công cụ có thể phát hiện các kịch bản xâm nhập.

Một khi container đã được khởi động, môi trường runtime của nó vẫn có thể bị sửa đổi. Ví dụ, với vai trò người vận hành, bạn có thể quyết định mở shell vào container để cài thêm công cụ một cách thủ công hoặc ghi file vào filesystem tạm thời của container. Sửa đổi một container sau khi nó đã khởi động có thể mở đường cho các rủi ro bảo mật. Bạn sẽ muốn hướng tới việc tạo ra các *immutable container* (container bất biến), tức là những container không thể bị sửa đổi sau khi đã khởi động. Chúng ta sẽ học cách cấu hình một Pod với các thiết lập đúng để làm cho các container của nó trở nên bất biến.

Cuối cùng, chúng ta sẽ nói về việc thu thập log cho các event xảy ra trong một Kubernetes cluster. Những log đó có thể được dùng để khắc phục sự cố ở cấp cluster, để tái dựng lại thời điểm và cách thức cấu hình cluster bị thay đổi dẫn đến hành vi runtime không mong muốn hoặc bị hỏng. Các log entry cũng có thể được dùng để lần theo một cuộc tấn công có thể đang diễn ra ngay lúc này, làm cơ sở để triển khai các biện pháp đối phó.

Ở mức tổng quan, chương này đề cập đến các khái niệm sau:

- Thực hiện behavior analytics để phát hiện các hoạt động độc hại
- Thực hiện điều tra và nhận diện bằng phân tích chuyên sâu
- Đảm bảo tính bất biến của container lúc runtime
- Sử dụng audit log để giám sát truy cập

## Thực hiện Behavior Analytics

Ngoài việc quản lý và nâng cấp một Kubernetes cluster, quản trị viên còn chịu trách nhiệm theo dõi các hoạt động có khả năng độc hại. Mặc dù bạn có thể làm việc này thủ công bằng cách đăng nhập vào các cluster node và quan sát các process ở cấp host và cấp container, đó là một công việc kém hiệu quả khủng khiếp.

*Behavior analytics* là quá trình quan sát các cluster node để tìm bất kỳ hoạt động nào có vẻ bất thường. Một quy trình tự động sẽ giúp lọc, ghi lại và cảnh báo các event đáng quan tâm.

### Kịch bản: Quản trị viên Kubernetes có thể quan sát các hành động của kẻ tấn công

Một kẻ tấn công đã giành được quyền truy cập vào một container bằng cách mở một shell chạy trên một worker node để phát động thêm các cuộc tấn công khắp Kubernetes cluster. Quản trị viên không thể dễ dàng phát hiện event này bằng cách kiểm tra thủ công từng container một. Hình 7-1 minh họa kịch bản này.

![Hình 7-1. Các event độc hại được công cụ behavior analytics ghi lại](images/07-monitoring-logging-and-runtime-security/fig-01.png)

*Hình 7-1. Các event độc hại được công cụ behavior analytics ghi lại*

Quản trị viên quyết định tự mình giải quyết vấn đề bằng cách cài đặt một công cụ behavior analytics. Công cụ này sẽ liên tục giám sát một số event nhất định và ghi lại chúng gần như tức thì. Giờ đây quản trị viên đã có một cơ chế hiệu quả để phát hiện các vụ xâm nhập và có thể hành động dựa trên đó.

Trong số các công cụ behavior analytics liên quan đến kỳ thi có Falco, Tracee và Tetragon. Trong cuốn sách này, chúng ta sẽ chỉ tập trung vào Falco, vì nó được liệt kê trong số các link đến trang tài liệu được phép truy cập trong khi thi.

### Tìm hiểu về Falco

Falco giúp phát hiện mối đe dọa bằng cách quan sát hoạt động ở cấp host và cấp container. Dưới đây là một vài ví dụ về những event mà Falco có thể theo dõi:

- Đọc hoặc ghi file tại những vị trí cụ thể trong filesystem
- Mở một shell binary cho container, chẳng hạn `/bin/bash` để mở một bash shell
- Cố gắng thực hiện lời gọi network đến các URL không mong muốn

Falco triển khai một tập các sensor lắng nghe những event và điều kiện đã được cấu hình. Mỗi sensor gồm một tập các rule ánh xạ một event tới một nguồn dữ liệu. Một alert được tạo ra khi một rule khớp với một event cụ thể. Các alert sẽ được gửi đến một output channel để ghi lại event, chẳng hạn standard output, một file, hoặc một HTTPS endpoint. Falco cho phép bật nhiều output channel cùng lúc. Hình 7-2 cho thấy kiến trúc tổng quan của Falco.

![Hình 7-2. Kiến trúc tổng quan của Falco](images/07-monitoring-logging-and-runtime-security/fig-02.png)

*Hình 7-2. Kiến trúc tổng quan của Falco*

Falco là một công cụ có rất nhiều tính năng và tùy chọn cấu hình. Chúng ta sẽ không thể thảo luận hết mọi tính năng trong cuốn sách này, nhưng tôi khuyên bạn nên dành chút thời gian để hiểu các khái niệm tổng quan của Falco.

Một tài nguyên học tập tuyệt vời khác về Falco có thể được tìm thấy trên trang cổng đào tạo của Sysdig. "Falco 101" là một khóa học video miễn phí giải thích mọi ngóc ngách của sản phẩm. Tất cả những gì bạn cần làm để bắt đầu là đăng ký một tài khoản. Ngoài ra, tôi khuyên bạn nên đọc cuốn sách *Practical Cloud Native Security with Falco* của Loris Degioanni và Leonardo Grasso (O'Reilly). Nội dung sách tiếp cận việc học Falco theo cách thân thiện với người mới bắt đầu.

### Cài đặt Falco

Falco có thể được cài đặt dưới dạng binary trên hệ thống host hoặc dưới dạng một object DaemonSet trong Kubernetes. Bạn có thể yên tâm giả định rằng Falco đã được cài sẵn cho bạn trong môi trường thi. Để biết thêm thông tin về quy trình cài đặt, hãy xem phần liên quan trong tài liệu Falco. Các bước sau giải thích ngắn gọn việc cài đặt binary trên một máy Ubuntu. Falco cần được cài đặt trên tất cả các worker node của một Kubernetes cluster. Lưu ý rằng những hướng dẫn này có thể thay đổi trong các phiên bản Falco sau này.

Trước tiên, bạn cần tin cậy GPG key của Falco, cấu hình apt repository dành riêng cho Falco, và cập nhật danh sách package:

```bash
$ curl -s https://falco.org/repo/falcosecurity-packages.asc | apt-key add -
$ echo "deb https://download.falco.org/packages/deb stable main" | tee -a \
  /etc/apt/sources.list.d/falcosecurity.list
$ apt-get update -y
```

Sau đó bạn cài đặt kernel header bằng lệnh sau:

```bash
$ apt-get -y install linux-headers-$(uname -r)
```

Cuối cùng, bạn cần cài đặt Falco apt package phiên bản 0.33.1:

```bash
$ apt-get install -y falco=0.33.1
```

Falco đã được cài đặt thành công và đang chạy nền dưới dạng một systemd service. Chạy lệnh sau để kiểm tra trạng thái của Falco service:

```bash
$ sudo systemctl status falco
● falco.service - Falco: Container Native Runtime Security
     Loaded: loaded (/lib/systemd/system/falco.service; enabled; vendor pres
             enabled)
     Active: active (running) since Tue 2023-01-24 15:42:31 UTC; 43min ago
       Docs: https://falco.org/docs/
   Main PID: 8718 (falco)
      Tasks: 12 (limit: 1131)
     Memory: 30.2M
     CGroup: /system.slice/falco.service
             └─8718 /usr/bin/falco --pidfile=/var/run/falco.pid
```

Falco service phải ở trạng thái "active". Nó đã đang giám sát các event trong hệ thống của bạn.

### Cấu hình Falco

Falco service cung cấp một môi trường vận hành để giám sát hệ thống với một tập các rule mặc định. Những rule đó nằm trong các file YAML trong thư mục `/etc/falco`. Danh sách các file và thư mục con trong `/etc/falco` như sau:

```bash
$ tree /etc/falco
/etc/falco
├── aws_cloudtrail_rules.yaml
├── falco.yaml
├── falco_rules.local.yaml
├── falco_rules.yaml
├── k8s_audit_rules.yaml
├── rules.available
│   └── application_rules.yaml
└── rules.d
```

Trong số các file đó, tôi muốn mô tả mục đích tổng quan của những file quan trọng nhất.

#### File cấu hình Falco

File có tên `falco.yaml` là file cấu hình cho process Falco. Nó điều khiển channel sẽ được thông báo trong trường hợp có alert. Channel có thể là standard output hoặc một file. Ngoài ra, file này định nghĩa log level tối thiểu của các alert được đưa vào log, và cách cấu hình web server nhúng dùng để triển khai health check cho process Falco. Hãy tham khảo "Falco Configuration Options" để xem tài liệu tham chiếu đầy đủ về tất cả các tùy chọn hiện có.

#### Rule mặc định

File có tên `falco_rules.yaml` định nghĩa một tập các rule được cài sẵn. Falco coi những rule đó là được áp dụng mặc định. Trong số đó có các kiểm tra để tạo alert khi một shell vào container được mở hoặc khi một thao tác ghi được thực hiện vào thư mục hệ thống. Bạn có thể tìm thêm các ví dụ khác và định nghĩa rule tương ứng trên trang "Rules Examples".

#### Rule tùy chỉnh

File có tên `falco_rules.local.yaml` cho phép bạn định nghĩa rule tùy chỉnh và ghi đè rule mặc định. Với một bản cài đặt Falco mới, file này chỉ chứa các rule đã được comment lại để cung cấp cho bạn điểm khởi đầu khi thêm rule của riêng mình. Bạn có thể tìm hướng dẫn viết rule tùy chỉnh trong tài liệu Falco.

#### Rule dành riêng cho Kubernetes

File `k8s_audit_rules.yaml` định nghĩa các rule dành riêng cho Kubernetes bên cạnh việc ghi log các event system call. Ví dụ điển hình là "ghi log một event khi một namespace bị xóa" hoặc "ghi log một event khi một object Role hoặc ClusterRole được tạo."

#### Áp dụng thay đổi cấu hình

Việc sửa nội dung các file cấu hình sẽ không tự động được truyền đến process Falco. Bạn cần khởi động lại Falco service, như minh họa bằng lệnh sau:

```bash
$ sudo systemctl restart falco
```

Tiếp theo, chúng ta sẽ kích hoạt một số event được các rule mặc định của Falco bao phủ. Mỗi event đó sẽ tạo ra một alert được ghi vào channel đã cấu hình. Thiết lập ban đầu của Falco chuyển các thông điệp đến standard output.

### Tạo event và kiểm tra log của Falco

Hãy xem các alert của Falco trong thực tế. Một trong các rule mặc định mà Falco thêm vào sẽ tạo alert mỗi khi người dùng cố mở shell vào một container. Chúng ta cần thực hiện hoạt động này để thấy log entry cho nó. Để làm vậy, hãy tạo một Pod mới tên `nginx`, mở một bash shell vào container, rồi thoát khỏi container:

```bash
$ kubectl run nginx --image=nginx:1.23.3
pod/nginx created
$ kubectl exec -it nginx -- bash
root@nginx:/# exit
```

Xác định cluster node mà Pod đang chạy bằng cách kiểm tra chi tiết runtime của nó:

```bash
$ kubectl get pod nginx -o jsonpath='{.spec.nodeName}'
kube-worker-1
```

Pod này đang chạy trên cluster node tên `kube-worker-1`. Bạn sẽ cần kiểm tra log của Falco trên máy đó để tìm log entry liên quan. Bạn có thể xem các event đã ghi log bằng lệnh `journalctl` trực tiếp trên cluster node `kube-worker-1`. Lệnh sau tìm các entry chứa từ khóa `falco`:

```bash
$ sudo journalctl -fu falco
...
Jan 24 18:03:37 kube-worker-1 falco[8718]: 18:03:14.632368639: Notice A shel
was spawned in a container with an attached terminal (user=root user_loginui
nginx (id=18b247adb3ca) shell=bash parent=runc cmdline=bash pid=47773 \
terminal=34816 container_id=18b247adb3ca image=docker.io/library/nginx)
```

Bạn sẽ thấy các rule bổ sung được kích hoạt nếu bạn cố sửa đổi trạng thái của container. Giả sử bạn cài package Git bằng `apt` trong container `nginx`:

```bash
root@nginx:/# apt update
root@nginx:/# apt install git
```

Falco đã thêm các log entry cho những thao tác cấp hệ thống đó. Output sau thể hiện các alert:

```bash
$ sudo journalctl -fu falco
Jan 24 18:55:48 ubuntu-focal falco[8718]: 18:55:05.173895727: Error Package
management process launched in container (user=root user_loginuid=0 \
command=apt update pid=60538 container_id=18b247adb3ca container_name=nginx
image=docker.io/library/nginx:1.23.3)
Jan 24 18:55:48 ubuntu-focal falco[8718]: 18:55:11.050925982: Error Package
management process launched in container (user=root user_loginuid=0 \
command=apt install git-all pid=60823 container_id=18b247adb3ca \
container_name=nginx image=docker.io/library/nginx:1.23.3)
...
```

Trong phần tiếp theo, chúng ta sẽ xem xét các rule của Falco kích hoạt việc tạo alert và cú pháp của chúng.

### Kiến thức cơ bản về file rule của Falco

Một file rule của Falco thường gồm ba thành phần được định nghĩa bằng YAML: rule, macro và list. Bạn sẽ cần hiểu các thành phần đó ở mức tổng quan và biết cách sửa đổi chúng để đạt được một mục tiêu nhất định.

> **Tự viết Falco rule của riêng bạn**
>
> Trong khi thi, nhiều khả năng bạn sẽ không phải tự viết Falco rule. Bạn sẽ được cung cấp một tập rule có sẵn. Nếu muốn tìm hiểu sâu hơn về Falco rule, hãy xem trang tài liệu liên quan.

#### Rule

Một *rule* là điều kiện mà theo đó một alert sẽ được tạo ra. Nó cũng định nghĩa thông điệp output của alert. Thông điệp output có thể gồm một thông điệp được viết cứng và kết hợp các biến dựng sẵn. Alert được ghi ở log level `WARNING`. Ví dụ 7-1 cho thấy YAML của một rule lắng nghe các event cố truy cập camera của máy từ những process không phải phần mềm họp video truyền thống của bạn, chẳng hạn Skype hoặc Webex.

**Ví dụ 7-1. Một Falco rule giám sát việc truy cập camera**

```yaml
- rule: access_camera
  desc: a process other than skype/webex tries to access the camera
  condition: evt.type = open and fd.name = /dev/video0 and not proc.name in
             (skype, webex)
  output: Unexpected process opening camera video device (command=%proc.cmdline)
  priority: WARNING
```

#### Macro

Một *macro* là một điều kiện rule có thể tái sử dụng, giúp tránh việc sao chép và dán cùng một logic ở nhiều rule. Macro hữu ích khi file rule trở nên dài và bạn muốn cải thiện khả năng bảo trì.

Giả sử bạn đang trong quá trình đơn giản hóa một file rule. Bạn nhận thấy rằng nhiều rule dùng cùng một điều kiện lắng nghe việc truy cập camera. Ví dụ 7-2 cho thấy cách tách logic đó ra thành một macro.

**Ví dụ 7-2. Một Falco macro định nghĩa một điều kiện tái sử dụng được**

```yaml
- macro: camera_process_access
  condition: evt.type = open and fd.name = /dev/video0 and not proc.name in
             (skype, webex)
```

Giờ đây macro có thể được tham chiếu theo tên trong định nghĩa rule, như trong Ví dụ 7-3.

**Ví dụ 7-3. Một Falco rule sử dụng macro**

```yaml
- rule: access_camera
  desc: a process other than skype/webex tries to access the camera
  condition: camera_process_access
  output: Unexpected process opening camera video device (command=%proc.cmdline)
  priority: WARNING
```

#### List

Một *list* là một tập hợp các phần tử mà bạn có thể đưa vào rule, macro và các list khác. Hãy hình dung list như một mảng (array) trong các ngôn ngữ lập trình truyền thống. Ví dụ 7-4 tạo một list gồm tên các process liên quan đến phần mềm họp video.

**Ví dụ 7-4. Một Falco list**

```yaml
- list: video_conferencing_software
  items: [skype, webex]
```

Ví dụ 7-5 cho thấy cách dùng list theo tên trong một macro.

**Ví dụ 7-5. Một Falco macro sử dụng list**

```yaml
- macro: camera_process_access
  condition: evt.type = open and fd.name = /dev/video0 and not proc.name in
             (video_conferencing_software)
```

#### Mổ xẻ một rule có sẵn

Lý do Falco đi kèm các rule mặc định là để rút ngắn thời gian bắt tay vào việc với một production cluster. Thay vì phải tự nghĩ ra các rule và cú pháp đúng, bạn chỉ cần cài Falco và hưởng lợi từ các best practice ngay từ đầu.

Hãy quay lại một trong các event chúng ta đã kích hoạt trong "Tạo event và kiểm tra log của Falco". Tại thời điểm viết sách, tôi đang dùng Falco phiên bản 0.33.1. File rule `/etc/falco/falco_rules.yaml` đi kèm với nó chứa một rule tên "Terminal shell in container." Rule này quan sát event mở shell vào một container. Bạn có thể dễ dàng tìm rule bằng cách tìm kiếm một phần của thông điệp log, ví dụ "A shell was spawned in a container." Ví dụ 7-6 cho thấy cú pháp của định nghĩa rule, cũng như các phần YAML có chú thích.

**Ví dụ 7-6. Một Falco rule giám sát hoạt động shell vào container**

```yaml
- macro: spawned_process # ❶
  condition: (evt.type in (execve, execveat) and evt.dir=<)

- macro: container # ❶
  condition: (container.id != host)

- macro: container_entrypoint # ❶
  condition: (not proc.pname exists or proc.pname in (runc:[0:PARENT], \
              runc:[1:CHILD], runc, docker-runc, exe, docker-runc-cur))

- macro: user_expected_terminal_shell_in_container_conditions # ❶
  condition: (never_true)

- rule: Terminal shell in container # ❷
  desc: A shell was used as the entrypoint/exec point into a container with
        attached terminal.
  condition: > # ❸
    spawned_process and container
    and shell_procs and proc.tty != 0
    and container_entrypoint
    and not user_expected_terminal_shell_in_container_conditions
  output: > # ❹
    A shell was spawned in a container with an attached terminal (user=%user.name
    user_loginuid=%user.loginuid %container.info
    shell=%proc.name parent=%proc.pname cmdline=%proc.cmdline pid=%proc.pid
    terminal=%proc.tty container_id=%container.id image=%container.image.repository)
  priority: NOTICE # ❺
  tags: [container, shell, mitre_execution] # ❻
```

❶ Định nghĩa một macro, một điều kiện có thể tái sử dụng ở nhiều rule bằng cách tham chiếu theo tên.

❷ Chỉ định tên của rule.

❸ Điều kiện tổng hợp được tạo thành từ nhiều macro.

❹ Thông điệp cảnh báo khi event xảy ra. Thông điệp có thể dùng các field dựng sẵn để tham chiếu giá trị runtime.

❺ Cho biết mức độ nghiêm trọng của việc vi phạm rule.

❻ Phân loại tập rule thành các nhóm rule liên quan để dễ quản lý.

Đôi khi bạn có thể muốn thay đổi một rule có sẵn. Phần tiếp theo sẽ giải thích cách tốt nhất để ghi đè các rule mặc định.

### Ghi đè các rule có sẵn

Thay vì sửa định nghĩa rule trực tiếp trong `/etc/falco/falco_rules.yaml`, tôi khuyên bạn nên định nghĩa lại rule trong `/etc/falco/falco_rules.local.yaml`. Cách này giúp bạn quay về định nghĩa rule gốc trong trường hợp muốn bỏ các sửa đổi hoặc mắc lỗi trong quá trình thực hiện. Định nghĩa rule cần được thay đổi trên tất cả các worker node của cluster.

Định nghĩa rule trong Ví dụ 7-7 ghi đè rule tên "Terminal shell in container" bằng cách đổi priority thành `ALERT` và đổi output sang một định dạng mới có sử dụng các field dựng sẵn.

**Ví dụ 7-7. Rule đã sửa đổi để giám sát hoạt động shell vào container**

```yaml
- rule: Terminal shell in container
  desc: A shell was used as the entrypoint/exec point into a container with
        attached terminal.
  condition: >
    spawned_process and container
    and shell_procs and proc.tty != 0
    and container_entrypoint
    and not user_expected_terminal_shell_in_container_conditions
  output: > # ❶
    Opened shell: %evt.time,%user.name,%container.name
  priority: ALERT # ❷
  tags: [container, shell, mitre_execution]
```

❶ Đơn giản hóa output log được hiển thị khi có vi phạm.

❷ Coi việc vi phạm rule có priority `ALERT`.

Sau khi thêm rule vào `falco_rules.local.yaml`, chúng ta cần để Falco nhận các thay đổi. Khởi động lại Falco service bằng lệnh sau:

```bash
$ sudo systemctl restart falco
```

Kết quả là mọi nỗ lực mở shell vào container sẽ được ghi log với định dạng output và priority khác, như sau:

```bash
$ sudo journalctl -fu falco
...
Jan 24 21:19:13 kube-worker-1 falco[100017]: 21:19:13.961970887: Alert Opene
shell: 21:19:13.961970887,<NA>,nginx
```

Ngoài việc ghi đè các Falco rule có sẵn, bạn cũng có thể định nghĩa rule tùy chỉnh của riêng mình trong `/etc/falco/falco_rules.local.yaml`. Việc viết rule tùy chỉnh nằm ngoài phạm vi cuốn sách này, nhưng bạn sẽ tìm thấy rất nhiều thông tin về chủ đề này trong tài liệu Falco.

## Đảm bảo tính bất biến của container

Container mặc định là mutable (có thể thay đổi). Sau khi container đã khởi động, bạn có thể mở shell vào nó, cài bản vá cho phần mềm có sẵn, sửa file, hoặc thay đổi cấu hình của nó. Container mutable cho phép kẻ tấn công giành quyền truy cập vào container bằng cách tải xuống hoặc cài đặt phần mềm độc hại.

Để chống lại tình huống này, hãy đảm bảo container được vận hành ở trạng thái bất biến (immutable). Điều đó nghĩa là ngăn các thao tác ghi vào filesystem của container hoặc thậm chí không cho phép truy cập shell vào container. Nếu bạn cần thực hiện bất kỳ thay đổi đáng kể nào đối với container, chẳng hạn cập nhật một dependency hoặc thêm một tính năng ứng dụng mới, bạn nên phát hành một tag mới của container image thay vì sửa thủ công chính container đó. Sau đó bạn gán tag mới của container image cho Pod mà không phải sửa trực tiếp phần bên trong.

### Kịch bản: Kẻ tấn công cài đặt phần mềm độc hại

Hình 7-3 minh họa một kịch bản trong đó kẻ tấn công giành được quyền truy cập vào container bằng thông tin đăng nhập đánh cắp. Kẻ tấn công tải xuống và cài đặt phần mềm độc hại vì container cho phép thao tác ghi vào root filesystem. Phần mềm độc hại liên tục giám sát các hoạt động trong container; ví dụ, nó có thể phân tích log ứng dụng để tìm thông tin nhạy cảm. Sau đó nó có thể gửi thông tin đến một server bên ngoài Kubernetes cluster. Hệ quả là dữ liệu đó được dùng làm phương tiện để đăng nhập vào các phần khác của hệ thống.

![Hình 7-3. Kẻ tấn công mở shell vào container và cài đặt phần mềm độc hại](images/07-monitoring-logging-and-runtime-security/fig-03.png)

*Hình 7-3. Kẻ tấn công mở shell vào container và cài đặt phần mềm độc hại*

Trong phần tiếp theo, bạn sẽ học cách ngăn tình huống này xảy ra bằng cách dùng distroless container image, đưa dữ liệu cấu hình vào với sự trợ giúp của ConfigMap hoặc Secret, và cấu hình filesystem của container ở chế độ chỉ đọc. Kết hợp tất cả các thiết lập đó sẽ làm cho container thực sự bất biến.

### Sử dụng Distroless Container Image

Distroless container image ngày càng trở nên phổ biến trong thế giới container. Chúng chỉ đóng gói ứng dụng của bạn và các dependency runtime của nó, đồng thời loại bỏ càng nhiều thành phần của hệ điều hành càng tốt, ví dụ shell, package manager và thư viện. Distroless container image không chỉ có kích thước nhỏ hơn mà còn bảo mật hơn. Kẻ tấn công không thể mở shell vào container, và do đó filesystem không thể bị lạm dụng để cài phần mềm độc hại. Sử dụng distroless container image là tuyến phòng thủ đầu tiên trong việc tạo ra một immutable container. Chúng ta đã đề cập đến distroless container image trong "Picking a Base Image Small in Size". Hãy tham khảo mục đó để biết thêm thông tin.

### Cấu hình Container bằng ConfigMap hoặc Secret

Theo best practice, bạn nên dùng cùng một container image cho các môi trường triển khai khác nhau, dù cấu hình runtime của chúng có thể khác nhau. Mọi cấu hình đặc thù theo môi trường, chẳng hạn thông tin đăng nhập và các URL kết nối đến các phần khác của hệ thống, nên được đưa ra bên ngoài. Trong Kubernetes, bạn có thể đưa dữ liệu cấu hình vào container với sự trợ giúp của ConfigMap hoặc Secret dưới dạng biến môi trường hoặc file được mount qua Volume. Hình 7-4 cho thấy việc tái sử dụng cùng một container image để cấu hình Pod trong một cluster phát triển và một cluster production. Dữ liệu cấu hình đặc thù cho môi trường được cung cấp bởi ConfigMap.

![Hình 7-4. Sử dụng cùng một container image trên nhiều môi trường](images/07-monitoring-logging-and-runtime-security/fig-04.png)

*Hình 7-4. Sử dụng cùng một container image trên nhiều môi trường*

Việc tránh tạo các container image đặc thù theo môi trường giúp đơn giản hóa quá trình tạo image, giảm nguy cơ vô tình đưa vào rủi ro bảo mật, và làm cho việc kiểm thử chức năng dễ dàng hơn. Đưa giá trị runtime vào không đòi hỏi phải thay đổi container sau khi nó đã khởi động, và do đó là chìa khóa để làm cho nó bất biến.

Khi dùng Secret làm biến môi trường trong container, hãy đảm bảo tránh việc vô tình ghi các giá trị đó ra standard output, ví dụ dưới dạng giá trị plain text khi ghi một thông điệp log. Bất kỳ ai có quyền truy cập log của container đều có thể phân tích chúng để lấy các giá trị Secret. Để kiểm tra nhanh, hãy xác định những chỗ trong mã ứng dụng nơi bạn dùng Secret và đánh giá nguy cơ chúng bị lộ.

Để ôn lại cách tạo, cấu hình và sử dụng ConfigMap và Secret, hãy xem lại tài liệu Kubernetes.

### Cấu hình root filesystem chỉ đọc cho Container

Một khía cạnh khác của tính bất biến của container là ngăn quyền ghi vào filesystem của container. Bạn có thể cấu hình hành vi runtime này bằng cách gán giá trị `true` cho thuộc tính `spec.containers[].securityContext.readOnlyRootFilesystem`.

Có một số ứng dụng vẫn cần quyền ghi để đáp ứng yêu cầu chức năng của chúng. Ví dụ, nginx cần ghi vào các thư mục `/var/run`, `/var/cache/nginx` và `/usr/local/nginx`. Kết hợp với việc đặt `readOnlyRootFilesystem` thành `true`, bạn có thể khai báo các Volume để làm cho những thư mục đó ghi được. Ví dụ 7-8 cho thấy YAML manifest của một immutable container chạy nginx.

**Ví dụ 7-8. Một container không cho phép ghi vào root filesystem**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  containers:
  - name: nginx
    image: nginx:1.21.6
    securityContext:
      readOnlyRootFilesystem: true
    volumeMounts:
    - name: nginx-run
      mountPath: /var/run
    - name: nginx-cache
      mountPath: /var/cache/nginx
    - name: nginx-data
      mountPath: /usr/local/nginx
  volumes:
  - name: nginx-run
    emptyDir: {}
  - name: nginx-data
    emptyDir: {}
  - name: nginx-cache
    emptyDir: {}
```

Hãy xác định các yêu cầu đọc/ghi filesystem của ứng dụng trước khi tạo Pod. Cấu hình các mount path được phép ghi với sự trợ giúp của Volume. Mọi đường dẫn filesystem khác nên trở thành chỉ đọc.

## Sử dụng Audit Log để giám sát truy cập

Quản trị viên Kubernetes bắt buộc phải có bản ghi về các event đã xảy ra trong cluster. Những bản ghi đó có thể giúp phát hiện xâm nhập theo thời gian thực, hoặc có thể được dùng để lần ra các thay đổi cấu hình nhằm khắc phục sự cố. *Audit log* cung cấp cái nhìn theo trình tự thời gian về các event mà API server nhận được.

### Kịch bản: Quản trị viên có thể giám sát các event độc hại theo thời gian thực

Hình 7-5 cho thấy lợi ích của việc giám sát các event của Kubernetes API. Trong kịch bản này, kẻ tấn công cố thực hiện các lời gọi đến API server. Các event đáng quan tâm đã được cơ chế audit log ghi lại. Quản trị viên có thể xem những event đó bất cứ lúc nào, nhận diện các nỗ lực xâm nhập và thực hiện biện pháp đối phó.

![Hình 7-5. Kẻ tấn công bị giám sát thông qua việc quan sát audit log](images/07-monitoring-logging-and-runtime-security/fig-05.png)

*Hình 7-5. Kẻ tấn công bị giám sát thông qua việc quan sát audit log*

Ở đây chúng ta chỉ xem xét một trong các trường hợp sử dụng, trường hợp liên quan đến các mối lo ngại về bảo mật. Không nên đánh giá thấp khả năng truy vết các API request nội bộ của công ty. Bằng cách xem lại audit log, quản trị viên có thể hướng dẫn các lập trình viên ứng dụng đang cố tạo object Kubernetes, hoặc tái dựng những thay đổi cấu hình có thể đã dẫn đến hành vi lỗi của cluster.

### Tìm hiểu về Audit Log

Kubernetes có thể lưu bản ghi về các event do người dùng cuối kích hoạt đối với bất kỳ request nào gửi đến API server, hoặc về các event do chính control plane phát ra. Các entry trong audit log tồn tại ở định dạng JSON Lines và có thể gồm, nhưng không giới hạn ở, các thông tin sau:

- Event nào đã xảy ra?
- Ai đã kích hoạt event?
- Nó được kích hoạt khi nào?
- Thành phần Kubernetes nào đã xử lý request?

Loại event và dữ liệu request tương ứng cần được ghi lại được định nghĩa bởi một *audit policy*. Audit policy là một YAML manifest chỉ định các rule đó và phải được cung cấp cho process API server.

*Audit backend* chịu trách nhiệm lưu trữ các audit event đã ghi nhận, theo định nghĩa của audit policy. Bạn có hai lựa chọn backend có thể cấu hình:

- Log backend, ghi các event vào một file.
- Webhook backend, gửi các event đến một dịch vụ bên ngoài qua HTTP(S), ví dụ nhằm mục đích tích hợp một hệ thống logging và monitoring tập trung. Backend như vậy có thể giúp debug các vấn đề runtime như một ứng dụng bị crash.

Hình 7-6 ghép tất cả các mảnh cần thiết để cấu hình audit logging lại với nhau. Các phần sau sẽ giải thích chi tiết cách cấu hình chúng.

![Hình 7-6. Kiến trúc tổng quan của audit log](images/07-monitoring-logging-and-runtime-security/fig-06.png)

*Hình 7-6. Kiến trúc tổng quan của audit log*

Hãy xem xét kỹ hơn file audit policy và các tùy chọn cấu hình của nó.

### Tạo file Audit Policy

File audit policy thực chất là một YAML manifest cho một resource `Policy`. Mọi event mà API server nhận được sẽ được đối chiếu với các rule định nghĩa trong file policy theo thứ tự định nghĩa. Event được ghi log với audit level đã khai báo nếu tìm thấy một rule khớp. Bảng 7-1 liệt kê tất cả các audit level hiện có.

**Bảng 7-1. Các audit level**

| Level | Tác dụng |
| --- | --- |
| `None` | Không ghi log các event khớp với rule này. |
| `Metadata` | Chỉ ghi log metadata của request cho event. |
| `Request` | Ghi log metadata và request body cho event. |
| `RequestResponse` | Ghi log metadata, request body và response body cho event. |

Ví dụ 7-9 cho thấy một audit policy mẫu. Các rule được chỉ định dưới dạng một mảng phần tử trong thuộc tính tên `rules`. Mỗi rule khai báo một level, loại resource và API group mà nó áp dụng, cùng một namespace tùy chọn.

**Ví dụ 7-9. Nội dung của một file audit policy**

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages:
  - "RequestReceived" # ❶
rules:
  - level: RequestResponse # ❷
    resources:
    - group: ""
      resources: ["pods"]
  - level: Metadata # ❸
    resources:
    - group: ""
      resources: ["pods/log", "pods/status"]
```

❶ Ngăn việc sinh log cho tất cả các request ở stage `RequestReceived`

❷ Ghi log các thay đổi Pod ở level `RequestResponse`

❸ Ghi log các event chuyên biệt của Pod, ví dụ request về log và status, ở level `Metadata`

Audit policy ở trên không bao quát lắm nhưng sẽ cho bạn hình dung về định dạng của nó. Hãy tham khảo tài liệu Kubernetes để xem thêm ví dụ và chi tiết.

Khi file audit policy đã được tạo, process API server có thể sử dụng nó. Thêm flag `--audit-policy-file` vào process API server trong file `/etc/kubernetes/manifests/kube-apiserver.yaml`. Giá trị gán cho tham số này là đường dẫn đầy đủ (fully qualified path) đến file audit policy.

Tiếp theo, chúng ta sẽ đi qua các thiết lập cần thiết để cấu hình audit logging cho API server với log backend dựa trên file và webhook backend.

### Cấu hình Log Backend

Để thiết lập log backend dựa trên file, bạn cần thêm ba phần cấu hình vào file `/etc/kubernetes/manifests/kube-apiserver.yaml`. Danh sách sau tóm tắt cấu hình:

1. Cung cấp hai flag cho process API server: flag `--audit-policy-file` trỏ đến file audit policy; flag `--audit-log-path` trỏ đến file output của log.
2. Thêm Volume mount path cho file audit log policy và thư mục output của log.
3. Thêm định nghĩa Volume trỏ đến host path cho file audit log policy và thư mục output của log.

Ví dụ 7-10 cho thấy nội dung đã sửa đổi của file cấu hình API server.

**Ví dụ 7-10. Cấu hình file audit policy và file audit log**

```yaml
...
spec:
  containers:
  - command:
    - kube-apiserver
    - --audit-policy-file=/etc/kubernetes/audit-policy.yaml # ❶
    - --audit-log-path=/var/log/kubernetes/audit/audit.log # ❶
    ...
    volumeMounts:
    - mountPath: /etc/kubernetes/audit-policy.yaml # ❷
      name: audit
      readOnly: true
    - mountPath: /var/log/kubernetes/audit/ # ❷
      name: audit-log
      readOnly: false
  ...
  volumes:
  - name: audit # ❸
    hostPath:
      path: /etc/kubernetes/audit-policy.yaml
      type: File
  - name: audit-log # ❸
    hostPath:
      path: /var/log/kubernetes/audit/
      type: DirectoryOrCreate
```

❶ Cung cấp vị trí của file policy và file log cho process API server.

❷ Mount file policy và thư mục audit log vào các đường dẫn đã cho.

❸ Định nghĩa các Volume cho file policy và thư mục audit log.

Hành vi runtime của log backend có thể được tùy chỉnh thêm bằng cách truyền thêm các flag cho process API server. Ví dụ, bạn có thể chỉ định số ngày tối đa giữ lại các file audit log cũ bằng cách cung cấp flag `--audit-log-maxage`. Hãy tham khảo tài liệu Kubernetes để xem danh sách đầy đủ các flag.

Đã đến lúc tạo ra một số log entry. Lệnh `kubectl` sau gửi một request đến API server để tạo một Pod tên `nginx`:

```bash
$ kubectl run nginx --image=nginx:1.21.6
pod/nginx created
```

Ở bước trước, chúng ta đã cấu hình file audit log tại `/var/log/kubernetes/audit/audit.log`. Tùy thuộc vào các rule trong audit policy, số lượng entry có thể rất lớn, khiến việc tìm một event cụ thể trở nên khó khăn. Một cách đơn giản để lọc các event đã cấu hình là tìm kiếm giá trị `audit.k8s.io/v1` được gán cho thuộc tính `apiVersion`. Lệnh sau tìm các log entry liên quan, một cho level `RequestResponse` và một cho level `Metadata`:

```bash
$ sudo grep 'audit.k8s.io/v1' /var/log/kubernetes/audit/audit.log
...
{"kind":"Event","apiVersion":"audit.k8s.io/v1","level":"RequestResponse", \
"auditID":"285f4b99-951e-405b-b5de-6b66295074f4","stage":"ResponseComplete",
"requestURI":"/api/v1/namespaces/default/pods/nginx","verb":"get", \
"user":{"username":"system:node:node01","groups":["system:nodes", \
"system:authenticated"]},"sourceIPs":["172.28.116.6"],"userAgent": \
"kubelet/v1.26.0 (linux/amd64) kubernetes/b46a3f8","objectRef": \
{"resource":"pods","namespace":"default","name":"nginx","apiVersion":"v1"},
"responseStatus":{"metadata":{},"code":200},"responseObject":{"kind":"Pod",
"apiVersion":"v1","metadata":{"name":"nginx","namespace":"default", \
...
{"kind":"Event","apiVersion":"audit.k8s.io/v1","level":"Metadata","auditID":
"5c8e5ecc-0ce0-49e0-8ab2-368284f2f785","stage":"ResponseComplete", \
"requestURI":"/api/v1/namespaces/default/pods/nginx/status","verb":"patch",
"user":{"username":"system:node:node01","groups":["system:nodes", \
"system:authenticated"]},"sourceIPs":["172.28.116.6"],"userAgent": \
"kubelet/v1.26.0 (linux/amd64) kubernetes/b46a3f8","objectRef": \
{"resource":"pods","namespace":"default","name":"nginx","apiVersion":"v1", \
"subresource":"status"},"responseStatus":{"metadata":{},"code":200}, \
...
```

### Cấu hình Webhook Backend

Cấu hình webhook backend khác với cấu hình log backend. Chúng ta cần bảo API server gửi một HTTP(S) request đến một dịch vụ bên ngoài thay vì ghi vào file. Cấu hình đến dịch vụ bên ngoài, webhook, và thông tin đăng nhập cần để xác thực được định nghĩa trong một file kubeconfig, tương tự như những gì chúng ta đã làm trong "Configuring the ImagePolicyWebhook Admission Controller Plugin".

Thêm flag `--audit-webhook-config-file` vào process API server trong file `/etc/kubernetes/manifests/kube-apiserver.yaml`, và trỏ nó đến vị trí của file kubeconfig. Flag `--audit-webhook-initial-backoff` định nghĩa thời gian chờ sau request đầu tiên đến dịch vụ bên ngoài trước khi thử lại. Bạn vẫn phải gán flag `--audit-policy-file` để trỏ đến file audit policy.

## Tóm tắt

Giám sát và ghi log các event trong một Kubernetes cluster là nhiệm vụ quan trọng của mọi quản trị viên. Chúng ta đã dùng Falco để nhận diện và lọc các event liên quan đến bảo mật. Bạn đã tìm hiểu về mục đích và cú pháp của các file cấu hình khác nhau và cách tìm các alert liên quan trong log.

Ngoài việc sử dụng các công cụ behavior analytics, bạn sẽ muốn thiết lập audit logging cho các request đến API server. Audit logging ghi các event đã cấu hình vào một backend, hoặc là một file trên control plane node, hoặc là một dịch vụ bên ngoài qua lời gọi HTTP(S). Chúng ta đã đi qua quy trình bật audit logging cho process API server.

Một bước hợp lý để có container bảo mật hơn là làm cho chúng trở nên bất biến. Một immutable container chỉ hỗ trợ filesystem chỉ đọc, để kẻ tấn công tiềm năng không thể cài phần mềm độc hại. Hãy mount một Volume nếu ứng dụng chạy bên trong container cần ghi dữ liệu. Dùng distroless container image để chặn kẻ tấn công mở shell vào container.

## Những điểm cốt yếu cho kỳ thi

*Thực hành cách cấu hình và vận hành Falco.*

Falco chắc chắn sẽ xuất hiện như một chủ đề trong kỳ thi. Bạn sẽ cần hiểu cách đọc và sửa một rule trong file cấu hình. Tôi khuyên bạn nên xem qua cú pháp và các tùy chọn chi tiết hơn phòng khi bạn cần tự viết một rule. Điểm vào chính để chạy Falco là công cụ dòng lệnh. Có thể giả định rằng nó đã được cài sẵn trong môi trường thi.

*Biết cách nhận diện immutable container.*

Immutable container là chủ đề trọng tâm của domain thi này. Hãy hiểu cách đặt thuộc tính `spec.containers[].securityContext.readOnlyRootFilesystem` cho một Pod và cách mount một Volume vào một đường dẫn cụ thể trong trường hợp process của container cần thực hiện thao tác ghi.

*Hiểu sâu các tùy chọn cấu hình audit log.*

Việc thiết lập audit logging gồm hai bước. Thứ nhất, bạn cần hiểu cú pháp và cấu trúc của file audit policy. Khía cạnh còn lại là cách cấu hình API server để sử dụng file audit policy, cung cấp tham chiếu đến một backend, và mount các Volume filesystem liên quan. Hãy đảm bảo thực hành thực tế tất cả các khía cạnh đó.

## Bài tập mẫu

1. Chuyển đến thư mục *app-a/ch07/falco* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node duy nhất tên `kube-control-plane` và một worker node tên `kube-worker-1`. Sau khi hoàn tất, tắt cluster bằng `vagrant destroy -f`. Falco đã chạy sẵn dưới dạng systemd service.

   Kiểm tra process đang chạy trong Pod có sẵn tên `malicious`. Xem log của Falco và kiểm tra xem có rule nào đã tạo log cho process đó không.

   Cấu hình lại rule có sẵn đang tạo log cho event đó bằng cách đổi output thành `<timestamp>,<username>,<container-id>`. Tìm log entry đã thay đổi trong log của Falco.

   Cấu hình lại Falco để ghi log vào file tại `/var/logs/falco.log`. Tắt channel standard output. Đảm bảo rằng Falco ghi nối (append) các thông điệp mới vào file log.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

2. Chuyển đến thư mục *app-a/ch07/immutable-container* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Thực thi lệnh `kubectl apply -f setup.yaml`.

   Kiểm tra Pod được tạo bởi YAML manifest trong namespace `default`. Thực hiện các thay đổi phù hợp cho Pod để container của nó có thể được coi là bất biến.

3. Chuyển đến thư mục *app-a/ch07/audit-log* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node duy nhất tên `kube-control-plane` và một worker node tên `kube-worker-1`. Sau khi hoàn tất, tắt cluster bằng `vagrant destroy -f`.

   Sửa file audit policy có sẵn tại `/etc/kubernetes/audit/rules/audit-policy.yaml`. Thêm một rule ghi log các event cho ConfigMap và Secret ở level `Metadata`. Thêm một rule khác ghi log các event cho Service ở level `Request`.

   Cấu hình API server để sử dụng file audit policy. Log phải được ghi vào file `/var/log/kubernetes/audit/logs/apiserver.log`. Định nghĩa số ngày tối đa giữ lại các file audit log là năm ngày.

   Đảm bảo file log đã được tạo và chứa ít nhất một entry khớp với các event đã cấu hình.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành thêm và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng cách làm các lab CKS tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng thì bạn mới có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao phủ nội dung của chương này:
>
> - Configuring and Running Falco for Intrusion Detection
> - Identifying Immutable Containers
> - Configuring Audit Logging for a Log Backend
