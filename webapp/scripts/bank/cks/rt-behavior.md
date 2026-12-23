@@@ cks-rt-behavior-01
comp: rt-behavior
level: 1
minutes: 4
title: Ghi cảnh báo Falco ra tệp dưới dạng JSON
context: node đã cài Falco dạng service, ssh sẵn
docs: The Falco Project | https://falco.org/docs/
refs: cks-study-guide, cks-cheat-sheet
@@task
Falco đang chạy dưới dạng systemd service trên node. Đội SIEM cần thu cảnh báo từ một tệp.

Cấu hình Falco trong `/etc/falco/falco.yaml` sao cho:

1. Cảnh báo được xuất ở định dạng JSON.
2. Cảnh báo được ghi vào tệp `/var/log/falco-alerts.log`.

Áp dụng cấu hình và bảo đảm service vẫn chạy bình thường.
@@setup
Cần một node Linux đã cài Falco bằng gói deb hoặc rpm, chạy dưới dạng systemd service, với `json_output` và `file_output` còn để mặc định (tắt).
@@solution
Cả hai thiết lập đều là khoá có sẵn trong `falco.yaml`, nên tìm và sửa tại chỗ thay vì thêm khoá trùng.

```bash
sudo cp /etc/falco/falco.yaml /root/falco.yaml.bak
sudo grep -nE -A4 '^(json_output|file_output):' /etc/falco/falco.yaml
sudo vim /etc/falco/falco.yaml
```

Sửa các khoá thành như sau:

```yaml
json_output: true
file_output:
  enabled: true
  keep_alive: false
  filename: /var/log/falco-alerts.log
```

Khởi động lại để chắc chắn cấu hình mới được nạp, rồi kiểm trạng thái.

```bash
sudo systemctl restart falco
systemctl status falco --no-pager
```
@@check
Sinh một sự kiện đáng ngờ rồi đọc tệp:

```bash
sudo cat /etc/shadow > /dev/null
kubectl run probe --image=nginx:1.27 --restart=Never -- sh -c 'sleep 10; cat /etc/shadow > /dev/null; sleep 600'
sleep 30
sudo tail -n 3 /var/log/falco-alerts.log   # mỗi dòng là một object JSON có "rule", "priority", "output"
kubectl delete pod probe
```
@@traps
- Thêm một khối `file_output` mới ở cuối tệp trong khi khối cũ vẫn còn tạo ra khoá trùng, Falco có thể báo lỗi cấu hình và không khởi động.
- Sửa xong mà không kiểm `systemctl status`: một lỗi thụt lề làm Falco dừng hẳn và bài mất điểm toàn bộ.

@@@ cks-rt-behavior-02
comp: rt-behavior
level: 1
minutes: 4
title: Tắt một rule Falco gây nhiễu mà không sửa bộ rule gốc
context: node đã cài Falco, ssh sẵn
docs: Falco Rules | https://falco.org/docs/concepts/rules/
refs: cks-study-guide
@@task
Trên cluster huấn luyện, học viên liên tục mở shell vào container nên rule Falco `Terminal shell in container` sinh quá nhiều cảnh báo.

Tắt riêng rule này. Không được sửa `/etc/falco/falco_rules.yaml`. Đặt cấu hình trong `/etc/falco/falco_rules.local.yaml` và bảo đảm Falco đang chạy đã nạp thay đổi. Mọi rule khác vẫn hoạt động.
@@setup
Cần một node đã cài Falco dạng service với bộ rule mặc định. Tạo một Pod để thử:

```bash
kubectl create namespace training-lab
kubectl -n training-lab run sandbox --image=nginx:1.27
```
@@solution
Rule trong tệp local được nạp sau bộ rule gốc, nên chỉ cần khai tên rule và ghi đè riêng thuộc tính `enabled`.

```bash
sudo vim /etc/falco/falco_rules.local.yaml
```

Thêm đoạn sau:

```yaml
- rule: Terminal shell in container
  enabled: false
  override:
    enabled: replace
```

Kiểm cú pháp cùng với bộ rule gốc (tệp local đứng một mình thì không có rule để ghi đè), rồi khởi động lại.

```bash
sudo falco -V /etc/falco/falco_rules.yaml -V /etc/falco/falco_rules.local.yaml
sudo systemctl restart falco
systemctl status falco --no-pager
```
@@check
```bash
kubectl -n training-lab exec -it sandbox -- sh -c 'sleep 2'
sleep 5
sudo journalctl -u 'falco*' --since '-1 min' --no-pager | grep -i 'shell was spawned'   # không có dòng nào
kubectl -n training-lab exec sandbox -- cat /etc/shadow > /dev/null
sleep 5
sudo journalctl -u 'falco*' --since '-1 min' --no-pager | grep -i 'sensitive file'      # vẫn có cảnh báo
```
@@traps
- Sửa thẳng `falco_rules.yaml` trái yêu cầu đề, và thay đổi bị mất khi bộ rule được cập nhật.
- Quên khởi động lại hoặc nạp lại Falco thì rule cũ vẫn chạy trong bộ nhớ, cảnh báo vẫn xuất hiện như trước.

@@@ cks-rt-behavior-03
comp: rt-behavior
level: 2
minutes: 7
title: Đổi định dạng và mức ưu tiên cảnh báo mở shell trong container
context: node đã cài Falco, namespace `billing-rt`
docs: Falco Rules | https://falco.org/docs/concepts/rules/
docs: The Falco Project | https://falco.org/docs/
refs: cks-study-guide, cks-cheat-sheet
@@task
Đội vận hành muốn cảnh báo của rule `Terminal shell in container` dễ xử lý bằng máy hơn.

1. Trong `/etc/falco/falco_rules.local.yaml`, đổi output của rule này thành đúng dạng `SHELL,<thời gian>,<namespace>,<tên pod>,<tên user>,<command line>` và đổi priority thành `WARNING`. Không sửa condition.
2. Khởi động lại Falco.
3. Mở một shell tương tác vào Pod `ledger-api` trong namespace `billing-rt`, rồi ghi các dòng cảnh báo mới vào `/opt/course/3/shell.log`.
@@setup
Cần một node đã cài Falco dạng service với bộ rule mặc định.

```bash
kubectl create namespace billing-rt
kubectl -n billing-rt run ledger-api --image=nginx:1.27
sudo mkdir -p /opt/course/3 && sudo chown "$USER" /opt/course/3
```
@@solution
Xem tên field đang dùng trong rule gốc, rồi chỉ ghi đè hai thuộc tính cần đổi để condition giữ nguyên.

```bash
grep -A25 -- '- rule: Terminal shell in container' /etc/falco/falco_rules.yaml
sudo vim /etc/falco/falco_rules.local.yaml
```

```yaml
- rule: Terminal shell in container
  output: "SHELL,%evt.time,%k8s.ns.name,%k8s.pod.name,%user.name,%proc.cmdline"
  priority: WARNING
  override:
    output: replace
    priority: replace
```

```bash
sudo systemctl restart falco
sleep 10
kubectl -n billing-rt exec -it ledger-api -- sh
```

Gõ `exit`, sau đó lọc journal của Falco. Rule chỉ bắt shell có TTY nên phải dùng `-it`.

```bash
sudo journalctl -u 'falco*' --since '-2 min' --no-pager | grep 'SHELL,' > /opt/course/3/shell.log
```
@@check
```bash
cat /opt/course/3/shell.log   # có "Warning SHELL,<giờ>,billing-rt,ledger-api,root,sh"
systemctl is-active falco     # active
```

Trước `SHELL,` còn phần thời gian và priority do Falco tự thêm, đó là bình thường.
@@traps
- Chép lại cả rule nhưng gõ thiếu một phần condition làm rule bắt sai; ghi đè riêng `output` và `priority` an toàn hơn.
- `kubectl exec` không có `-t` thì tiến trình không có TTY, rule này không kích hoạt và tệp kết quả rỗng.
- Viết `%k8s.pod` hay `%pod.name` là field không tồn tại, Falco từ chối nạp bộ rule và service dừng.

@@@ cks-rt-behavior-04
comp: rt-behavior
level: 2
minutes: 8
title: Viết rule Falco phát hiện trình quản lý gói chạy trong container
context: node đã cài Falco, namespace `web-shop`
docs: Falco Rules | https://falco.org/docs/concepts/rules/
refs: cks-study-guide, cks-cheat-sheet
@@task
Container đang chạy không được cài thêm phần mềm.

1. Trong `/etc/falco/falco_rules.local.yaml`, tạo rule `Package manager in container`: kích hoạt khi một tiến trình `apt`, `apt-get` hoặc `apk` được chạy trong container. Priority `ERROR`.
2. Output đúng dạng `PKG,<namespace>,<tên pod>,<tên tiến trình>`.
3. Chạy Falco trong 45 giây và ghi các dòng cảnh báo của rule này vào `/opt/course/4/pkg.log`.
@@setup
Cần một node đã cài Falco. Pod dưới đây gọi `apt-get` mỗi 5 giây.

```bash
kubectl create namespace web-shop
kubectl -n web-shop run catalog --image=nginx:1.27 --command -- sh -c 'while true; do apt-get --version >/dev/null; sleep 5; done'
sudo mkdir -p /opt/course/4 && sudo chown "$USER" /opt/course/4
```
@@solution
Bộ rule mặc định đã có macro `spawned_process` và `container`, chỉ cần thêm danh sách tên tiến trình.

```bash
sudo vim /etc/falco/falco_rules.local.yaml
```

```yaml
- list: pkg_mgr_binaries
  items: [apt, apt-get, apk]

- rule: Package manager in container
  desc: A package manager was executed inside a container
  condition: spawned_process and container and proc.name in (pkg_mgr_binaries)
  output: "PKG,%k8s.ns.name,%k8s.pod.name,%proc.name"
  priority: ERROR
```

`-M 45` cho Falco tự dừng sau 45 giây, `-U` tắt đệm output. Falco đọc cấu hình mặc định nên nạp cả tệp local.

```bash
sudo falco -U -M 45 | grep 'PKG,' > /opt/course/4/pkg.log
sudo systemctl restart falco
```
@@check
```bash
cat /opt/course/4/pkg.log   # nhiều dòng "Error PKG,web-shop,catalog,apt-get"
sudo falco -V /etc/falco/falco_rules.yaml -V /etc/falco/falco_rules.local.yaml   # hợp lệ
```
@@traps
- Chỉ viết `proc.name in (pkg_mgr_binaries)` mà thiếu `container` thì lệnh `apt` chạy trên chính node cũng bị cảnh báo.
- Dùng `proc.cmdline = apt-get` chỉ khớp khi lệnh không có tham số nào, nên gần như không bao giờ kích hoạt.
- Chạy `falco -r /etc/falco/falco_rules.local.yaml` đơn lẻ sẽ lỗi vì các macro nằm trong bộ rule gốc không được nạp.

@@@ cks-rt-behavior-05
comp: rt-behavior
level: 2
minutes: 8
title: Truy tìm tệp mà một container liên tục đọc bằng strace
context: node của Pod `report-gen`, namespace `analytics-7`
docs: Debugging Kubernetes nodes with crictl | https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/
refs: cks-study-guide
@@task
Pod `report-gen` trong namespace `analytics-7` bị nghi đọc dữ liệu nó không nên đọc. Không được dùng `kubectl exec`, không sửa hay khởi động lại Pod.

Từ node đang chạy Pod, theo dõi các syscall mở tệp của tiến trình chính trong container và cả tiến trình con. Ghi đường dẫn đầy đủ của tệp nằm dưới `/var/lib/` mà chúng liên tục mở vào `/opt/course/5/leaked-path.txt`.
@@setup
Cần cluster có node ssh được, đã cài `strace` và `crictl`.

```bash
kubectl create namespace analytics-7
kubectl -n analytics-7 run report-gen --image=nginx:1.27 --command -- sh -c 'mkdir -p /var/lib/payroll; echo x > /var/lib/payroll/salaries.csv; while true; do cat /var/lib/payroll/salaries.csv >/dev/null; sleep 3; done'
sudo mkdir -p /opt/course/5 && sudo chown "$USER" /opt/course/5
```
@@solution
Tìm node của Pod, ssh vào đó, lấy PID trên host của container qua `crictl`.

```bash
kubectl -n analytics-7 get pod report-gen -o wide
```

Trên node đó:

```bash
CID=$(sudo crictl ps -q --label io.kubernetes.pod.namespace=analytics-7 --label io.kubernetes.pod.name=report-gen)
PID=$(sudo crictl inspect -o go-template --template '{{.info.pid}}' "$CID")
sudo timeout -s INT 20 strace -f -p "$PID" -e trace=openat -o /tmp/report-gen.strace
sudo grep '/var/lib/' /tmp/report-gen.strace | head
```

`-f` bám theo tiến trình `cat` do shell sinh ra. Ghi đường dẫn tìm được vào tệp kết quả trên máy làm bài.

```bash
echo /var/lib/payroll/salaries.csv > /opt/course/5/leaked-path.txt
```
@@check
```bash
cat /opt/course/5/leaked-path.txt          # /var/lib/payroll/salaries.csv
kubectl -n analytics-7 get pod report-gen  # Running, RESTARTS 0
```
@@traps
- Thiếu `-f` thì chỉ thấy shell chờ tiến trình con, không thấy lời gọi `openat` vì việc đọc tệp nằm trong `cat`.
- PID nhìn thấy bên trong container khác PID trên host; `strace -p 1` trên node là bám vào systemd.

@@@ cks-rt-behavior-06
comp: rt-behavior
level: 2
minutes: 7
title: Cảnh báo khi container ghi vào thư mục cấu hình hệ thống
context: node đã cài Falco, namespace `edge-proxy`
docs: Falco Rules | https://falco.org/docs/concepts/rules/
refs: cks-study-guide
@@task
Tạo trong `/etc/falco/falco_rules.local.yaml` rule `Write below etc in edge-proxy` với các yêu cầu:

1. Kích hoạt khi một tiến trình trong container thuộc namespace `edge-proxy` mở để ghi một tệp dưới `/etc/`.
2. Priority `WARNING`, output đúng dạng `ETCW,<tên pod>,<đường dẫn tệp>,<command line>`.
3. Khởi động lại Falco, rồi ghi tên tệp bị Pod trong namespace này sửa vào `/opt/course/6/target.txt`.
@@setup
Cần một node đã cài Falco dạng service.

```bash
kubectl create namespace edge-proxy
kubectl -n edge-proxy run gateway --image=nginx:1.27 --command -- sh -c 'while true; do date >> /etc/resolv.conf.bak; sleep 5; done'
sudo mkdir -p /opt/course/6 && sudo chown "$USER" /opt/course/6
```
@@solution
Macro `open_write` và `container` có sẵn trong bộ rule mặc định. Giới hạn theo namespace và tiền tố đường dẫn.

```bash
sudo vim /etc/falco/falco_rules.local.yaml
```

```yaml
- rule: Write below etc in edge-proxy
  desc: A file below /etc was opened for writing in namespace edge-proxy
  condition: open_write and container and k8s.ns.name = edge-proxy and fd.name startswith /etc/
  output: "ETCW,%k8s.pod.name,%fd.name,%proc.cmdline"
  priority: WARNING
```

```bash
sudo systemctl restart falco
sleep 20
sudo journalctl -u 'falco*' --since '-1 min' --no-pager | grep 'ETCW,' | head -n 3
echo /etc/resolv.conf.bak > /opt/course/6/target.txt
```
@@check
```bash
sudo journalctl -u 'falco*' --since '-1 min' --no-pager | grep -c 'ETCW,gateway,/etc/resolv.conf.bak'   # lớn hơn 0
cat /opt/course/6/target.txt   # /etc/resolv.conf.bak
```
@@traps
- Dùng `fd.name = /etc/` chỉ khớp đúng chuỗi đó, không khớp tệp nào bên trong; phải dùng `startswith`.
- Bỏ điều kiện `k8s.ns.name` thì mọi container ghi vào `/etc` đều bị báo, sai phạm vi đề yêu cầu.

@@@ cks-rt-behavior-07
comp: rt-behavior
level: 3
minutes: 11
title: Rule phát hiện công cụ mạng có ngoại lệ cho namespace giám sát
context: node đã cài Falco, namespace `orders-rt` và `probes`
docs: Falco Rules | https://falco.org/docs/concepts/rules/
docs: The Falco Project | https://falco.org/docs/
refs: cks-study-guide, cks-cheat-sheet
@@task
Trong `/etc/falco/falco_rules.local.yaml`, tạo rule `Network tool in container` với yêu cầu:

1. Kích hoạt khi một trong các tiến trình `curl`, `wget`, `nc`, `ncat` được chạy trong container. Khai danh sách này bằng một `list` tên `net_tool_binaries`.
2. Không cảnh báo cho container trong namespace `probes`.
3. Priority `CRITICAL`, output đúng dạng `NET,<namespace>,<tên pod>,<image repository>,<command line>`.

Chạy Falco 45 giây, ghi cảnh báo của rule vào `/opt/course/7/net.log`, sau đó scale về 0 Deployment đã gây ra cảnh báo.
@@setup
Cần một node đã cài Falco.

```bash
kubectl create namespace orders-rt
kubectl create namespace probes
kubectl -n orders-rt create deployment worker --image=nginx:1.27 -- sh -c 'while true; do curl -s -m 2 http://example.invalid; sleep 5; done'
kubectl -n orders-rt create deployment api --image=nginx:1.27
kubectl -n probes create deployment uptime --image=nginx:1.27 -- sh -c 'while true; do curl -s -m 2 http://example.invalid; sleep 5; done'
sudo mkdir -p /opt/course/7 && sudo chown "$USER" /opt/course/7
```
@@solution
Loại trừ namespace ngay trong condition để cảnh báo của hệ giám sát không sinh ra từ đầu.

```bash
sudo vim /etc/falco/falco_rules.local.yaml
```

```yaml
- list: net_tool_binaries
  items: [curl, wget, nc, ncat]

- rule: Network tool in container
  desc: A network tool was executed inside a container
  condition: spawned_process and container and proc.name in (net_tool_binaries) and k8s.ns.name != probes
  output: "NET,%k8s.ns.name,%k8s.pod.name,%container.image.repository,%proc.cmdline"
  priority: CRITICAL
```

Chạy thử, đọc namespace và tên Pod để suy ra Deployment.

```bash
sudo falco -U -M 45 | grep 'NET,' > /opt/course/7/net.log
head -n 3 /opt/course/7/net.log
kubectl -n orders-rt scale deployment worker --replicas=0
sudo systemctl restart falco
```
@@check
```bash
grep -c 'NET,orders-rt,worker-' /opt/course/7/net.log   # lớn hơn 0
grep -c 'NET,probes' /opt/course/7/net.log              # 0
kubectl get deploy -n orders-rt                         # worker 0/0, api 1/1
kubectl get deploy -n probes                            # uptime vẫn 1/1
```
@@traps
- Viết `proc.name in (curl, wget) or proc.name = nc` không có ngoặc làm phần loại trừ namespace chỉ áp cho một vế của `or`.
- Xoá Pod thay vì scale Deployment thì Pod mới được tạo ngay và hành vi tiếp tục.
