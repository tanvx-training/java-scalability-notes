# Chương 14. Container Probes

Các ứng dụng chạy trong container không hoạt động theo kiểu "khởi chạy rồi bỏ mặc" (fire and forget). Một khi Kubernetes khởi động container, bạn sẽ muốn biết liệu ứng dụng đã sẵn sàng để sử dụng hay chưa và liệu nó có còn hoạt động như mong đợi sau một giờ, một tuần hay một tháng nữa hay không. *Health probe* là một tiến trình nhỏ chạy định kỳ, hỏi ứng dụng về trạng thái của nó và thực hiện hành động khi gặp những điều kiện nhất định.

Trong chương này, chúng ta sẽ thảo luận về các container health probe, cụ thể hơn là readiness probe, liveness probe và startup probe. Bạn sẽ tìm hiểu về các phương thức kiểm tra health khác nhau và cách định nghĩa chúng cho đúng trường hợp sử dụng.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Implement probes and health checks (Triển khai probe và health check)

## Làm việc với Probe

Ngay cả với chiến lược kiểm thử tốt nhất, gần như không thể tìm ra tất cả lỗi trước khi triển khai phần mềm lên môi trường production. Điều đó đặc biệt đúng với những tình huống lỗi chỉ xảy ra sau khi vận hành phần mềm trong một khoảng thời gian dài. Không hiếm khi thấy memory leak, deadlock, vòng lặp vô hạn và các tình trạng tương tự xuất hiện khi người dùng cuối đặt tải lên ứng dụng.

Việc giám sát phù hợp có thể giúp xác định những vấn đề đó; tuy nhiên, bạn vẫn cần hành động để giảm thiểu tình huống. Thứ nhất, có lẽ bạn sẽ muốn khởi động lại ứng dụng để ngăn chặn sự cố tiếp diễn. Thứ hai, nhóm phát triển cần xác định nguyên nhân gốc rễ và sửa code của ứng dụng.

### Các loại Probe

Kubernetes cung cấp một khái niệm gọi là *health probing* để tự động hoá việc phát hiện và khắc phục những vấn đề như vậy. Bạn có thể cấu hình một container để thực thi một tiến trình nhỏ định kỳ nhằm kiểm tra các điều kiện nhất định. Các tiến trình này được định nghĩa như sau:

**Readiness probe**

Ngay cả sau khi ứng dụng đã khởi động, nó vẫn có thể cần thực hiện các thủ tục cấu hình, ví dụ như kết nối tới database và chuẩn bị dữ liệu. Probe này kiểm tra xem ứng dụng đã sẵn sàng phục vụ các request đến hay chưa. Hình 14-1 minh hoạ readiness probe.

![Hình 14-1. Readiness probe kiểm tra xem ứng dụng đã sẵn sàng nhận traffic hay chưa](images/14-container-probes/fig-01.png)

*Hình 14-1. Readiness probe kiểm tra xem ứng dụng đã sẵn sàng nhận traffic hay chưa*

**Liveness probe**

Khi ứng dụng đang chạy, bạn muốn đảm bảo rằng nó vẫn hoạt động như mong đợi mà không gặp sự cố. Probe này định kỳ kiểm tra khả năng phản hồi của ứng dụng. Kubernetes tự động khởi động lại container nếu probe cho rằng ứng dụng đang ở trạng thái không khoẻ (unhealthy), như minh hoạ trong Hình 14-2.

![Hình 14-2. Liveness probe kiểm tra xem ứng dụng có khoẻ mạnh không](images/14-container-probes/fig-02.png)

*Hình 14-2. Liveness probe kiểm tra xem ứng dụng có khoẻ mạnh không*

**Startup probe**

Đặc biệt là các ứng dụng legacy có thể mất nhiều thời gian để khởi động, có thể tới vài phút. Có thể khởi tạo một startup probe để chờ một khoảng thời gian định trước trước khi liveness probe được phép bắt đầu probing. Bằng cách thiết lập một startup probe, bạn có thể ngăn tiến trình ứng dụng bị quá tải bởi các probing request. Startup probe sẽ kill container nếu ứng dụng không thể khởi động trong khung thời gian đã đặt. Hình 14-3 minh hoạ hành vi của một startup probe.

![Hình 14-3. Startup probe trì hoãn việc khởi động liveness probe](images/14-container-probes/fig-03.png)

*Hình 14-3. Startup probe trì hoãn việc khởi động liveness probe*

Từ góc độ vận hành, probe quan trọng nhất cần triển khai là readiness probe. Nếu không định nghĩa liveness probe và startup probe, các thành phần control plane của Kubernetes sẽ xử lý phần lớn hành vi mặc định.

Mỗi probe cung cấp những phương thức riêng để kiểm tra health của một container, sẽ được thảo luận trong phần tiếp theo.

### Các phương thức kiểm tra Health

Bạn có thể định nghĩa một hoặc nhiều phương thức kiểm tra health cho một container. Bảng 14-1 mô tả các phương thức kiểm tra health có sẵn, thuộc tính YAML tương ứng và hành vi runtime của chúng.

**Bảng 14-1. Các phương thức kiểm tra health có sẵn**

| Phương thức | Option | Mô tả |
|---|---|---|
| Custom command | `exec.command` | Thực thi một lệnh bên trong container (ví dụ, lệnh `cat`) và kiểm tra exit code của nó. Kubernetes coi exit code bằng 0 là thành công. Exit code khác 0 biểu thị lỗi. |
| HTTP GET request | `httpGet` | Gửi một HTTP GET request tới một endpoint do ứng dụng expose. Mã phản hồi HTTP trong khoảng từ 200 đến 399 biểu thị thành công. Mọi mã phản hồi khác đều bị coi là lỗi. |
| TCP socket connection | `tcpSocket` | Thử mở một kết nối TCP socket tới một port. Nếu kết nối được thiết lập, lần probing đó thành công. Việc không thể kết nối được tính là lỗi. |
| gRPC | `grpc` | Ứng dụng triển khai GRPC Health Checking Protocol, giao thức này kiểm tra xem server có thể xử lý một Remote Procedure Call (RPC) hay không. |

Hãy nhớ rằng bạn có thể kết hợp bất kỳ probe nào với bất kỳ phương thức health check nào. Phương thức kiểm tra health bạn chọn phụ thuộc rất nhiều vào loại ứng dụng bạn đang chạy trong container. Ví dụ, lựa chọn hiển nhiên cho một ứng dụng web là dùng phương thức kiểm tra HTTP GET request.

### Các thuộc tính Health Check

Mỗi probe cung cấp một tập thuộc tính có thể cấu hình thêm hành vi runtime, như trong Bảng 14-2. Để biết thêm thông tin, hãy xem API của core object Probe v1.

**Bảng 14-2. Các thuộc tính để tinh chỉnh hành vi runtime của health check**

| Thuộc tính | Giá trị mặc định | Mô tả |
|---|---|---|
| `initialDelaySeconds` | 0 | Độ trễ tính bằng giây cho đến khi lần kiểm tra đầu tiên được thực thi. |
| `periodSeconds` | 10 | Khoảng thời gian giữa các lần thực thi kiểm tra (ví dụ, mỗi 20 giây). |
| `timeoutSeconds` | 1 | Số giây tối đa cho đến khi thao tác kiểm tra bị timeout. |
| `successThreshold` | 1 | Số lần kiểm tra thành công cần thiết để probe được coi là thành công sau một lần thất bại. |
| `failureThreshold` | 3 | Số lần kiểm tra thất bại trước khi probe bị đánh dấu là thất bại và hành động được thực hiện. |
| `terminationGracePeriodSeconds` | 30 | Khoảng thời gian gia hạn (grace period) trước khi buộc container dừng lại khi thất bại. |

Các phần sau sẽ minh hoạ cách dùng hầu hết các phương thức kiểm tra cho các loại probe khác nhau.

### Readiness Probe

Trong kịch bản này, chúng ta sẽ muốn định nghĩa một readiness probe cho một ứng dụng Node.js. Ứng dụng Node.js expose một HTTP endpoint trên context path gốc và chạy trên port 3000. Vì đang làm việc với một ứng dụng web, HTTP GET request là lựa chọn hoàn hảo để probing trạng thái sẵn sàng của nó. Bạn có thể tìm source code của ứng dụng trong GitHub repository của sách.

Trong YAML manifest ở Ví dụ 14-1, readiness probe thực thi lần kiểm tra đầu tiên sau hai giây và sau đó lặp lại việc kiểm tra mỗi tám giây. Tất cả các thuộc tính khác dùng giá trị mặc định. Readiness probe sẽ tiếp tục kiểm tra định kỳ, ngay cả sau khi ứng dụng đã khởi động thành công.

**Ví dụ 14-1. Một readiness probe sử dụng HTTP GET request**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: readiness-pod
spec:
  containers:
  - image: bmuschko/nodejs-hello-world:1.0.0
    name: hello-world
    ports:
    - name: nodejs-port
      containerPort: 3000
    readinessProbe:
      httpGet:
        path: /
        port: nodejs-port
      initialDelaySeconds: 2
      periodSeconds: 8
```

❶ Bạn có thể gán tên cho một port để có thể tham chiếu tới nó trong một probe.

❷ Thay vì gán lại port 3000, chúng ta chỉ cần dùng tên port.

Tạo một Pod bằng cách trỏ lệnh `apply` tới YAML manifest. Trong quá trình khởi động Pod, có khả năng trạng thái hiển thị là `Running` nhưng container chưa sẵn sàng nhận các request đến, như được biểu thị bởi `0/1` trong cột `READY`:

```bash
$ kubectl apply -f readiness-probe.yaml
pod/readiness-pod created
$ kubectl get pod readiness-pod
NAME                READY   STATUS                RESTARTS      AGE
pod/readiness-pod   0/1     Running               0             6s
$ kubectl get pod readiness-pod
NAME                      READY     STATUS        RESTARTS      AGE
pod/readiness-pod         1/1       Running       0             68s
$ kubectl describe pod readiness-pod
...
Containers:
  hello-world:
      ...
      Readiness:          http-get http://:nodejs-port/ delay=2s timeout=1s \
                          period=8s #success=1 #failure=3
...
```

### Liveness Probe

Liveness probe kiểm tra xem ứng dụng có còn hoạt động như mong đợi hay không. Để minh hoạ liveness probe, chúng ta sẽ dùng một custom command. Custom command là cách linh hoạt nhất để kiểm tra health của một container, vì nó cho phép gọi bất kỳ lệnh nào có sẵn trong container. Đó có thể là một công cụ dòng lệnh đi kèm base image hoặc một công cụ mà bạn cài đặt trong quá trình containerization.

Trong Ví dụ 14-2, chúng ta sẽ để ứng dụng tạo và cập nhật một file, */tmp/heartbeat.txt*, để cho thấy rằng nó vẫn còn sống. Chúng ta sẽ làm điều này bằng cách cho nó chạy lệnh Unix `touch` mỗi năm giây. Probe sẽ định kỳ kiểm tra xem timestamp sửa đổi của file có cũ hơn một phút hay không. Nếu có, Kubernetes có thể cho rằng ứng dụng không hoạt động như mong đợi và sẽ khởi động lại container.

**Ví dụ 14-2. Một liveness probe sử dụng custom command**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: liveness-pod
spec:
  containers:
  - image: busybox:1.36.1
    name: app
    args:
    - /bin/sh
    - -c
    - 'while true; do touch /tmp/heartbeat.txt; sleep 5; done;'
    livenessProbe:
      exec:
        command:
        - test `find /tmp/heartbeat.txt -mmin -1`
      initialDelaySeconds: 5
      periodSeconds: 30
```

Lệnh tiếp theo dùng YAML manifest trong Ví dụ 14-2, được lưu trong file *liveness-probe.yaml*, để tạo Pod. Lệnh describe Pod hiển thị thông tin về liveness probe. Chúng ta không chỉ có thể xem custom command và cấu hình của nó, mà còn thấy được container đã bị khởi động lại bao nhiêu lần do probing thất bại:

```bash
$ kubectl apply -f liveness-probe.yaml
pod/liveness-pod created
$ kubectl get pod liveness-pod
NAME                      READY      STATUS        RESTARTS       AGE
pod/liveness-pod          1/1        Running       0              22s
$ kubectl describe pod liveness-pod
...
Containers:
  app:
      ...
      Restart Count:      0
      Liveness:           exec [test `find /tmp/heartbeat.txt -mmin -1`] delay=
                          timeout=1s period=30s #success=1 #failure=3
...
```

### Startup Probe

Mục đích của startup probe là xác định khi nào một ứng dụng đã khởi động hoàn toàn. Việc định nghĩa probe này hữu ích cho ứng dụng mất nhiều thời gian để khởi động. Kubelet tạm dừng readiness probe và liveness probe trong khi startup probe đang chạy. Startup probe kết thúc hoạt động của nó khi gặp một trong các điều kiện sau:

1. Nếu nó có thể xác minh rằng ứng dụng đã được khởi động
2. Nếu ứng dụng không phản hồi trong khoảng thời gian timeout

Để minh hoạ chức năng của startup probe, Ví dụ 14-3 định nghĩa một Pod chạy Apache HTTP server trong một container. Mặc định, image expose container port 80, và đó chính là thứ chúng ta probing bằng một kết nối TCP socket.

**Ví dụ 14-3. Một startup probe sử dụng kết nối TCP socket**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: startup-pod
spec:
  containers:
  - image: httpd:2.4.46
    name: http-server
    startupProbe:
      tcpSocket:
        port: 80
      initialDelaySeconds: 3
      periodSeconds: 15
    livenessProbe:
      ...
```

Như bạn thấy trong output terminal sau, lệnh `describe` cũng có thể lấy được cấu hình của một startup probe:

```bash
$ kubectl apply -f startup-probe.yaml
pod/startup-pod created
$ kubectl get pod startup-pod
NAME                     READY    STATUS        RESTARTS      AGE
pod/startup-pod          1/1      Running       0             31s
$ kubectl describe pod startup-pod
...
Containers:
  http-server:
      ...
      Startup:              tcp-socket :80 delay=3s timeout=1s period=15s \
                            #success=1 #failure=3
...
```

## Tóm tắt

Trong chương này, chúng ta đã xem xét tất cả các loại health probe có sẵn mà bạn có thể định nghĩa cho một Pod. Health probe là một tiến trình nhỏ chạy định kỳ, hỏi ứng dụng đang chạy trong container về trạng thái của nó. Hãy coi nó như việc bắt mạch cho hệ thống của bạn.

Readiness probe đảm bảo rằng container chỉ nhận traffic đến khi ứng dụng chạy đúng cách. Liveness probe đảm bảo rằng ứng dụng đang hoạt động như mong đợi và sẽ khởi động lại container nếu cần. Startup probe tạm dừng liveness probe cho đến khi quá trình khởi động ứng dụng hoàn tất. Trên thực tế, bạn sẽ thường thấy một container định nghĩa cả ba probe.

## Những điểm cốt yếu cho kỳ thi

**Hiểu mục đích của tất cả các probe**

Để chuẩn bị cho phần này của kỳ thi, hãy tập trung vào việc hiểu và sử dụng health probe. Bạn nên hiểu mục đích của startup probe, readiness probe và liveness probe, đồng thời thực hành cách cấu hình chúng. Trong Kubernetes cluster của bạn, hãy thử mô phỏng các điều kiện thành công và thất bại để thấy tác động của probe và các hành động mà chúng thực hiện.

**Thực hành sử dụng các phương thức kiểm tra khác nhau**

Bạn có thể chọn từ nhiều phương thức kiểm tra áp dụng cho probe. Hãy nắm được ở mức tổng quan khi nào nên áp dụng phương thức kiểm tra nào, và cách cấu hình từng phương thức.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Định nghĩa một Pod mới tên `web-server` với image `nginx:1.23.0` trong một YAML manifest. Expose container port 80. Chưa tạo Pod vội.

   Cho container, khai báo một startup probe kiểu `httpGet`. Xác minh rằng kubelet có thể gửi request tới endpoint ở context gốc. Dùng cấu hình mặc định cho probe.

   Cho container, khai báo một readiness probe kiểu `httpGet`. Xác minh rằng kubelet có thể gửi request tới endpoint ở context gốc. Chờ năm giây trước khi kiểm tra lần đầu tiên.

   Cho container, khai báo một liveness probe kiểu `httpGet`. Xác minh rằng kubelet có thể gửi request tới endpoint ở context gốc. Chờ 10 giây trước khi kiểm tra lần đầu tiên. Probe nên chạy kiểm tra mỗi 30 giây.

   Tạo Pod và theo dõi các giai đoạn vòng đời (life cycle phase) của Pod trong quá trình đó.

   Xem xét chi tiết runtime của các probe của Pod.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm theo playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Creating a Pod with a Readiness Probe of Type HTTP GET Request
> - Creating a Pod with a Liveness Probe of Type Custom Command
> - Creating a Pod with a Startup Probe of Type TCP Socket
