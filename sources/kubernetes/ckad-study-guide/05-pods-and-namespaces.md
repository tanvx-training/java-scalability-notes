# Chương 5. Pods và Namespaces

Primitive quan trọng nhất trong Kubernetes API là Pod. Pod cho phép bạn chạy một ứng dụng đã được container hóa. Trong thực tế, bạn sẽ thường gặp ánh xạ một-một giữa Pod và container; tuy nhiên, các use case được bàn trong Chương 8 sẽ được lợi khi khai báo nhiều hơn một container trong cùng một Pod.

Ngoài việc chạy container, Pod còn có thể sử dụng các dịch vụ khác như storage, dữ liệu cấu hình và nhiều thứ khác nữa. Vì vậy, hãy hình dung Pod như một lớp bọc (wrapper) để chạy container, đồng thời cho phép kết hợp thêm các tính năng Kubernetes mang tính xuyên suốt (cross-cutting) và chuyên biệt.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương trình thi không đề cập rõ ràng đến Pod và namespace. Tuy nhiên, chắc chắn bạn sẽ cần hiểu các primitive này vì chúng là thiết yếu để chạy workload trong Kubernetes.

## Làm việc với Pod

Trong chương này, chúng ta sẽ xem cách làm việc với một Pod chỉ chạy một container duy nhất. Chúng ta sẽ bàn về tất cả các lệnh `kubectl` quan trọng để tạo, chỉnh sửa, tương tác và xóa Pod theo cả hai cách tiếp cận imperative và declarative.

### Tạo Pod

Định nghĩa Pod cần chỉ rõ image cho mỗi container. Khi tạo object Pod, dù theo cách imperative hay declarative, scheduler sẽ gán Pod vào một node, và container runtime engine sẽ kiểm tra xem container image đã có sẵn trên node đó hay chưa. Nếu image chưa có, engine sẽ tải nó về từ một container image registry. Theo mặc định, registry là Docker Hub. Ngay khi image đã có trên node, container sẽ được khởi tạo và chạy. Hình 5-1 minh họa luồng thực thi này.

![Hình 5-1. Container Runtime Interface tương tác với container image](images/05-pods-and-namespaces/fig-01.png)

*Hình 5-1. Container Runtime Interface tương tác với container image*

Lệnh `run` là điểm khởi đầu chính để tạo Pod theo cách imperative. Hãy cùng tìm hiểu cách dùng lệnh này và những command line option quan trọng nhất mà bạn nên ghi nhớ và luyện tập. Giả sử bạn muốn chạy một instance Hazelcast bên trong một Pod. Container cần dùng image Hazelcast mới nhất, expose port 5701 và định nghĩa một environment variable. Ngoài ra, chúng ta cũng muốn gán hai label cho Pod. Lệnh imperative sau đây kết hợp tất cả các thông tin này và không cần chỉnh sửa gì thêm trên live object:

```bash
$ kubectl run hazelcast --image=hazelcast/hazelcast:5.1.7 \
  --port=5701 --env="DNS_DOMAIN=cluster" --labels="app=hazelcast,env=prod"
```

Lệnh `run` cung cấp rất nhiều command line option. Hãy chạy `kubectl run --help` hoặc tham khảo tài liệu Kubernetes để có cái nhìn tổng quan. Với kỳ thi, bạn không cần hiểu mọi option. Bảng 5-1 liệt kê các option được dùng phổ biến nhất.

**Bảng 5-1. Các command line option quan trọng của `kubectl run`**

| Option | Giá trị ví dụ | Mô tả |
|---|---|---|
| `--image` | `nginx:1.25.1` | Image cho container sẽ chạy. |
| `--port` | `8080` | Port mà container này expose. |
| `--rm` | N/A | Xóa Pod sau khi lệnh trong container kết thúc. Xem "Tạo Pod tạm thời" để biết thêm thông tin. |
| `--env` | `PROFILE=dev` | Các environment variable cần thiết lập trong container. |
| `--labels` | `app=frontend` | Danh sách label, phân tách bằng dấu phẩy, để gán cho Pod. Chương 9 giải thích chi tiết hơn về label. |

Một số developer quen tạo Pod từ YAML manifest hơn. Có lẽ bạn đã quen với cách tiếp cận declarative vì đang dùng nó trong công việc. Bạn có thể biểu diễn cùng cấu hình cho Pod Hazelcast bằng cách mở editor, sao chép một đoạn code YAML của Pod từ tài liệu trực tuyến của Kubernetes rồi chỉnh sửa theo nhu cầu. Ví dụ 5-1 cho thấy Pod manifest được lưu trong file `pod.yaml`:

**Ví dụ 5-1. Pod YAML manifest**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hazelcast
  labels:
    app: hazelcast
    env: prod
spec:
  containers:
  - name: hazelcast
    image: hazelcast/hazelcast:5.1.7
    env:
    - name: DNS_DOMAIN
      value: cluster
    ports:
    - containerPort: 5701
```

❶ Gán tên `hazelcast` cho Pod.

❷ Chỉ định các label cho Pod.

❸ Khai báo container image sẽ được thực thi trong container của Pod.

❹ Inject một hoặc nhiều environment variable vào container.

❺ Số port sẽ được expose trên địa chỉ IP của Pod.

Tạo Pod từ manifest rất đơn giản. Chỉ cần dùng lệnh `create` hoặc `apply`, như minh họa dưới đây và đã được giải thích trong "Quản lý Object":

```bash
$ kubectl apply -f pod.yaml
pod/hazelcast created
```

### Liệt kê Pod

Giờ bạn đã tạo được một Pod, bạn có thể kiểm tra thêm thông tin runtime của nó. Lệnh `kubectl` cung cấp một lệnh để liệt kê tất cả các Pod đang chạy trong cluster: `get pods`. Lệnh sau hiển thị Pod có tên `hazelcast`:

```text
$ kubectl get pods
NAME            READY     STATUS        RESTARTS      AGE
hazelcast       1/1       Running       0             17s
```

Các Kubernetes cluster thực tế có thể chạy hàng trăm Pod cùng lúc. Nếu bạn biết tên của Pod cần quan tâm, thường thì truy vấn theo tên sẽ dễ hơn. Bạn vẫn sẽ chỉ thấy một Pod duy nhất:

```text
$ kubectl get pods hazelcast
NAME            READY     STATUS        RESTARTS      AGE
hazelcast       1/1       Running       0             17s
```

### Các giai đoạn trong vòng đời của Pod

Vì Kubernetes là một state engine với các vòng lặp điều khiển (control loop) bất đồng bộ, có thể trạng thái của Pod không hiển thị `Running` ngay lập tức khi bạn liệt kê các Pod. Thường sẽ mất vài giây để tải image và khởi động container. Khi được tạo, object Pod sẽ trải qua nhiều giai đoạn vòng đời (life cycle phase), như minh họa trong Hình 5-2.

![Hình 5-2. Các giai đoạn trong vòng đời của Pod](images/05-pods-and-namespaces/fig-02.png)

*Hình 5-2. Các giai đoạn trong vòng đời của Pod*

Hiểu ý nghĩa của từng giai đoạn là điều quan trọng vì nó cho bạn biết tình trạng hoạt động của một Pod. Ví dụ, trong kỳ thi bạn có thể được yêu cầu xác định một Pod đang gặp sự cố và debug object đó sâu hơn. Bảng 5-2 mô tả tất cả các giai đoạn trong vòng đời của Pod.

**Bảng 5-2. Các giai đoạn trong vòng đời của Pod**

| Option | Mô tả |
|---|---|
| `Pending` | Pod đã được hệ thống Kubernetes chấp nhận, nhưng một hoặc nhiều container image chưa được tạo. |
| `Running` | Có ít nhất một container vẫn đang chạy hoặc đang trong quá trình khởi động hay khởi động lại. |
| `Succeeded` | Tất cả container trong Pod đã kết thúc thành công. |
| `Failed` | Các container trong Pod đã kết thúc; có ít nhất một container thất bại với lỗi. |
| `Unknown` | Không thể lấy được trạng thái của Pod. |

Không nên nhầm lẫn các giai đoạn vòng đời của Pod với trạng thái (state) của container bên trong Pod. Container có thể ở một trong ba trạng thái: `Waiting`, `Running` và `Terminated`. Bạn có thể đọc thêm về trạng thái container trong tài liệu Kubernetes.

### Hiển thị chi tiết Pod

Bảng kết quả do lệnh `get` hiển thị chỉ cung cấp thông tin tổng quan về một Pod. Nhưng nếu bạn cần xem chi tiết sâu hơn thì sao? Lệnh `describe` có thể giúp bạn:

```text
$ kubectl describe pods hazelcast
Name:                     hazelcast
Namespace:                default
Priority:                 0
PriorityClassName:        <none>
Node:                     docker-desktop/192.168.65.3
Start Time:               Wed, 20 May 2020 19:35:47 -0600
Labels:                   app=hazelcast
                          env=prod
Annotations:              <none>
Status:                   Running
IP:                       10.1.0.41
Containers:
  ...
Events:
  ...
```

Output trên terminal chứa thông tin metadata của Pod, các container mà nó chạy và event log, chẳng hạn như các lỗi xảy ra khi Pod được schedule. Output ví dụ ở đây đã được rút gọn để chỉ hiển thị phần metadata. Bạn nên chuẩn bị tinh thần rằng output thực tế sẽ rất dài.

Có một cách để cụ thể hơn về thông tin bạn muốn hiển thị. Bạn có thể kết hợp lệnh `describe` với lệnh Unix `grep` nếu muốn xác định image đang chạy trong container:

```text
$ kubectl describe pods hazelcast | grep Image:
    Image:          hazelcast/hazelcast:5.1.7
```

### Truy cập logs của Pod

Là những developer ứng dụng, chúng ta biết rất rõ những gì sẽ xuất hiện trong các file log do chính ứng dụng mình viết tạo ra. Lỗi runtime có thể xảy ra khi vận hành ứng dụng trong container. Lệnh `logs` tải về log output của một container. Output sau cho thấy Hazelcast server đã khởi động thành công:

```text
$ kubectl logs hazelcast
...
May 25, 2020 3:36:26 PM com.hazelcast.core.LifecycleService
INFO: [10.1.0.46]:5701 [dev] [4.0.1] [10.1.0.46]:5701 is STARTED
```

Rất có thể sẽ có thêm nhiều log entry được tạo ra ngay khi container nhận traffic từ người dùng cuối. Bạn có thể stream logs bằng command line option `-f`. Option này hữu ích khi bạn muốn xem logs theo thời gian thực.

Kubernetes sẽ cố gắng khởi động lại container trong một số điều kiện nhất định, chẳng hạn khi image không thể được resolve ở lần thử đầu tiên. Khi container khởi động lại, bạn sẽ không còn truy cập được logs của container trước đó; lệnh `logs` chỉ hiển thị logs của container hiện tại. Tuy nhiên, bạn vẫn có thể xem lại logs của container trước đó bằng cách thêm command line option `-p`. Bạn có thể dùng option này để xác định nguyên nhân gốc rễ đã khiến container bị khởi động lại.

### Thực thi lệnh trong container

Một số tình huống đòi hỏi bạn phải mở shell vào một container đang chạy và khám phá filesystem. Có thể bạn muốn kiểm tra cấu hình của ứng dụng hoặc debug trạng thái hiện tại của nó. Bạn có thể dùng lệnh `exec` để mở shell trong container và khám phá nó một cách tương tác, như sau:

```bash
$ kubectl exec -it hazelcast -- /bin/sh
# ...
```

Lưu ý rằng bạn không cần cung cấp loại resource. Lệnh này chỉ hoạt động với Pod. Hai dấu gạch ngang (`--`) dùng để phân tách lệnh `exec` và các option của nó với lệnh bạn muốn chạy bên trong container.

Bạn cũng có thể thực thi một lệnh đơn lẻ bên trong container. Giả sử bạn muốn hiển thị các environment variable có sẵn trong container mà không cần đăng nhập vào đó. Chỉ cần bỏ flag tương tác `-it` và cung cấp lệnh tương ứng sau hai dấu gạch ngang:

```text
$ kubectl exec hazelcast -- env
...
DNS_DOMAIN=cluster
```

### Tạo Pod tạm thời

Lệnh được thực thi bên trong Pod — thường là một ứng dụng hiện thực business logic — được thiết kế để chạy vô thời hạn. Một khi Pod đã được tạo, nó sẽ tồn tại mãi. Trong một số điều kiện, bạn muốn thực thi một lệnh trong Pod chỉ để troubleshooting. Use case này không đòi hỏi object Pod phải tiếp tục chạy sau khi lệnh thực thi xong. Đó là lúc Pod tạm thời (temporary Pod) phát huy tác dụng.

Lệnh `run` cung cấp flag `--rm`, flag này sẽ tự động xóa Pod sau khi lệnh chạy bên trong nó kết thúc. Giả sử bạn muốn hiển thị tất cả environment variable bằng `env` để xem những gì có sẵn bên trong container. Lệnh sau thực hiện chính xác điều đó:

```text
$ kubectl run busybox --image=busybox:1.36.1 --rm -it --restart=Never -- env
...
HOSTNAME=busybox
pod "busybox" deleted
```

Thông báo cuối cùng trong output nêu rõ rằng Pod đã bị xóa sau khi lệnh thực thi xong.

### Sử dụng địa chỉ IP của Pod để giao tiếp mạng

Mỗi Pod được gán một địa chỉ IP khi được tạo. Bạn có thể xem địa chỉ IP của Pod bằng command line option `-o wide` cho lệnh `get pod` hoặc bằng cách describe Pod. Địa chỉ IP của Pod trong output console sau là `10.244.0.5`:

```text
$ kubectl run nginx --image=nginx:1.25.1 --port=80
pod/nginx created
$ kubectl get pod nginx -o wide
NAME    READY   STATUS    RESTARTS             AGE    IP                 NODE       \
NOMINATED NODE   READINESS GATES
nginx   1/1     Running   0                    37s    10.244.0.5         minikube   \
<none>           <none>
$ kubectl get pod nginx -o yaml
...
status:
  podIP: 10.244.0.5
...
```

Địa chỉ IP được gán cho Pod là duy nhất trên tất cả các node và namespace. Điều này đạt được bằng cách gán một subnet riêng cho mỗi node khi đăng ký node đó. Khi tạo Pod mới trên một node, địa chỉ IP sẽ được cấp phát (lease) từ subnet đã gán. Việc này được xử lý bởi trình quản lý vòng đời mạng kube-proxy cùng với Domain Name Service (DNS) và Container Network Interface (CNI).

Bạn có thể dễ dàng kiểm chứng hành vi này bằng cách tạo một Pod tạm thời gọi đến địa chỉ IP của một Pod khác bằng công cụ dòng lệnh `curl` hoặc `wget`:

```text
$ kubectl run busybox --image=busybox:1.36.1 --rm -it --restart=Never \
  -- wget 172.17.0.4:80
Connecting to 172.17.0.4:80 (172.17.0.4:80)
saving to 'index.html'
index.html            100% |********************************|                        615   0:00:0
'index.html' saved
pod "busybox" deleted
```

Điều quan trọng cần hiểu là địa chỉ IP này không được coi là ổn định theo thời gian. Mỗi lần Pod khởi động lại sẽ được cấp một địa chỉ IP mới. Vì vậy, địa chỉ IP này thường được gọi là địa chỉ IP ảo (virtual IP address). Việc xây dựng một kiến trúc microservices — trong đó mỗi ứng dụng chạy trong Pod riêng và cần giao tiếp với nhau qua một network interface ổn định — đòi hỏi một khái niệm khác: Service. Tham khảo Chương 21 để biết thêm thông tin.

### Cấu hình Pod

Chương trình thi kỳ vọng bạn thành thạo việc chỉnh sửa YAML manifest, dù ở dạng file hay dạng biểu diễn của live object. Phần này cho bạn thấy một số kịch bản cấu hình điển hình mà bạn có thể gặp trong kỳ thi. Các chương sau sẽ đào sâu kiến thức của bạn bằng cách đề cập đến những khía cạnh cấu hình khác.

#### Khai báo environment variable

Ứng dụng cần cung cấp cách để hành vi runtime của nó có thể cấu hình được. Ví dụ, bạn có thể muốn inject URL tới một web service bên ngoài hoặc khai báo username cho kết nối database. Environment variable là một lựa chọn phổ biến để cung cấp cấu hình runtime này.

> **Tránh tạo container image cho từng môi trường**
>
> Bạn có thể bị cám dỗ mà nói rằng: "Này, hãy tạo một container image cho mỗi môi trường triển khai mà chúng ta cần, bao gồm cả cấu hình của nó." Đó là một ý tưởng tồi. Một trong những thực hành của continuous delivery và các nguyên tắc Twelve-Factor App là chỉ build artifact có thể triển khai cho một commit đúng một lần. Trong trường hợp này, artifact chính là container image. Những khác biệt về hành vi runtime do cấu hình nên được kiểm soát bằng cách inject thông tin runtime khi khởi tạo container. Bạn có thể dùng environment variable để điều khiển hành vi khi cần.

Định nghĩa environment variable trong Pod YAML manifest khá dễ dàng. Hãy thêm hoặc bổ sung phần `env` của một container. Mỗi environment variable gồm một cặp key-value, được biểu diễn bởi các thuộc tính `name` và `value`. Kubernetes không bắt buộc hay chuẩn hóa các quy ước đặt tên thông thường cho key của environment variable, tuy nhiên bạn nên tuân theo chuẩn dùng chữ in hoa và ký tự gạch dưới (`_`) để phân tách các từ.

Để minh họa một tập environment variable, hãy xem Ví dụ 5-2. Đoạn code này mô tả một Pod chạy một ứng dụng Java sử dụng framework Spring Boot.

**Ví dụ 5-2. YAML manifest của một Pod định nghĩa environment variable**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: spring-boot-app
spec:
  containers:
  - name: spring-boot-app
    image: bmuschko/spring-boot-app:1.5.3
    env:
    - name: SPRING_PROFILES_ACTIVE
      value: prod
    - name: VERSION
      value: '1.5.3'
```

Environment variable đầu tiên có tên `SPRING_PROFILES_ACTIVE` định nghĩa một con trỏ tới cái gọi là profile. Một profile chứa các thuộc tính đặc thù cho từng môi trường. Ở đây, chúng ta trỏ tới profile cấu hình môi trường production. Environment variable `VERSION` chỉ định phiên bản ứng dụng. Giá trị của nó tương ứng với tag của image và có thể được ứng dụng đang chạy sử dụng để hiển thị trên giao diện người dùng.

#### Định nghĩa command với argument

Nhiều container image đã định nghĩa sẵn instruction `ENTRYPOINT` hoặc `CMD`. Lệnh được gán cho instruction này sẽ tự động được thực thi như một phần của quá trình khởi động container. Ví dụ, image Hazelcast mà chúng ta dùng trước đó định nghĩa instruction `CMD ["/opt/hazelcast/start-hazelcast.sh"]`.

Trong định nghĩa Pod, bạn có thể định nghĩa lại các instruction `ENTRYPOINT` và `CMD` của image, hoặc gán một lệnh để container thực thi nếu image chưa chỉ định. Bạn có thể cung cấp thông tin này thông qua các thuộc tính `command` và `args` của container. Thuộc tính `command` ghi đè instruction `ENTRYPOINT` của image. Thuộc tính `args` thay thế instruction `CMD` của image.

Hãy tưởng tượng bạn muốn cung cấp một lệnh cho một image chưa có lệnh nào. Như thường lệ, có hai cách tiếp cận khác nhau: imperative và declarative. Chúng ta sẽ sinh YAML manifest với sự trợ giúp của lệnh `run`. Pod cần dùng image `busybox:1.36.1` và thực thi một lệnh shell hiển thị ngày giờ hiện tại mỗi 10 giây trong một vòng lặp vô hạn:

```bash
$ kubectl run mypod --image=busybox:1.36.1 -o yaml --dry-run=client \
  > pod.yaml -- /bin/sh -c "while true; do date; sleep 10; done"
```

Bạn có thể thấy trong file `pod.yaml` được sinh ra (đã rút gọn) ở Ví dụ 5-3 rằng lệnh đã được chuyển thành thuộc tính `args`. Kubernetes chỉ định mỗi argument trên một dòng riêng.

**Ví dụ 5-3. YAML manifest chứa thuộc tính `args`**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: mypod
spec:
  containers:
  - name: mypod
    image: busybox:1.36.1
    args:
    - /bin/sh
    - -c
    - while true; do date; sleep 10; done
```

Bạn cũng có thể đạt được kết quả tương tự bằng cách kết hợp các thuộc tính `command` và `args` nếu tự viết YAML manifest. Ví dụ 5-4 cho thấy một cách tiếp cận khác.

**Ví dụ 5-4. YAML manifest chứa thuộc tính `command` và `args`**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: mypod
spec:
  containers:
  - name: mypod
    image: busybox:1.36.1
    command: ["/bin/sh"]
    args: ["-c", "while true; do date; sleep 10; done"]
```

Bạn có thể nhanh chóng kiểm tra xem lệnh đã khai báo có thực sự hoạt động hay không. Trước tiên, tạo instance Pod, sau đó theo dõi (tail) logs:

```text
$ kubectl apply -f pod.yaml
pod/mypod created
$ kubectl logs mypod -f
Fri May 29 00:49:06 UTC 2020
Fri May 29 00:49:16 UTC 2020
Fri May 29 00:49:26 UTC 2020
...
```

### Xóa Pod

Sớm hay muộn bạn cũng sẽ muốn xóa một Pod. Trong kỳ thi, bạn có thể được yêu cầu xóa một Pod. Hoặc cũng có thể bạn đã cấu hình sai và muốn làm lại câu hỏi từ đầu:

```bash
$ kubectl delete pod hazelcast
pod "hazelcast" deleted
```

Hãy nhớ rằng Kubernetes cố gắng xóa Pod một cách nhẹ nhàng (gracefully). Điều này có nghĩa là Pod sẽ cố gắng hoàn tất các request đang xử lý để tránh gây gián đoạn không cần thiết cho người dùng cuối. Một thao tác xóa graceful có thể mất từ 5 đến 30 giây, khoảng thời gian bạn không muốn lãng phí trong kỳ thi. Xem Chương 1 để biết thêm cách tăng tốc quá trình này.

Một cách khác để xóa Pod là chỉ định cho lệnh `delete` YAML manifest mà bạn đã dùng để tạo nó. Hành vi là như nhau:

```bash
$ kubectl delete -f pod.yaml
pod "hazelcast" deleted
```

Để tiết kiệm thời gian trong kỳ thi, bạn có thể bỏ qua khoảng thời gian chờ (grace period) bằng cách thêm option `--now` vào lệnh `delete`. Tránh dùng flag `--now` trong các môi trường Kubernetes production.

## Làm việc với Namespace

Namespace là một cấu trúc API dùng để tránh xung đột tên, và chúng đại diện cho một phạm vi (scope) của tên object. Một use case tốt cho namespace là cô lập các object theo team hoặc theo trách nhiệm.

> **Namespace cho các object**
>
> Nội dung trong chương này minh họa việc dùng namespace cho các object Pod. Tuy nhiên, namespace không phải là khái niệm chỉ áp dụng cho Pod. Hầu hết các loại object đều có thể được nhóm theo namespace.

Hầu hết các câu hỏi trong kỳ thi sẽ yêu cầu bạn thực thi lệnh trong một namespace cụ thể đã được thiết lập sẵn cho bạn. Các phần sau sẽ điểm qua những thao tác cơ bản cần thiết để làm việc với namespace.

### Liệt kê Namespace

Một Kubernetes cluster khi khởi đầu có sẵn một vài namespace ban đầu. Bạn có thể liệt kê chúng bằng lệnh sau:

```text
$ kubectl get namespaces
NAME              STATUS                     AGE
default                             Active   157d
kube-node-lease                     Active   157d
kube-public                         Active   157d
kube-system                         Active   157d
```

Namespace `default` chứa các object chưa được gán vào một namespace cụ thể nào. Các namespace bắt đầu bằng tiền tố `kube-` không được coi là namespace dành cho người dùng cuối. Chúng được tạo bởi hệ thống Kubernetes. Là một developer ứng dụng, bạn sẽ không phải tương tác với chúng.

### Tạo và sử dụng Namespace

Để tạo một namespace mới, hãy dùng lệnh `create namespace`. Lệnh sau dùng tên `code-red`:

```text
$ kubectl create namespace code-red
namespace/code-red created
$ kubectl get namespace code-red
NAME       STATUS   AGE
code-red                 Active      16s
```

Ví dụ 5-5 cho thấy biểu diễn tương ứng dưới dạng YAML manifest.

**Ví dụ 5-5. Namespace YAML manifest**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: code-red
```

Khi namespace đã có, bạn có thể tạo các object bên trong nó. Bạn làm điều này bằng command line option `--namespace` hoặc dạng viết tắt `-n`. Các lệnh sau tạo một Pod mới trong namespace `code-red` rồi liệt kê các Pod có trong namespace đó:

```text
$ kubectl run pod --image=nginx:1.25.1 -n code-red
pod/pod created
$ kubectl get pods -n code-red
NAME   READY   STATUS    RESTARTS            AGE
pod       1/1      Running     0             13s
```

### Thiết lập Namespace ưu tiên

Việc cung cấp command line option `--namespace` hoặc `-n` cho mọi lệnh vừa tẻ nhạt vừa dễ sai sót. Bạn có thể thiết lập một namespace ưu tiên cố định nếu biết rằng mình cần tương tác với một namespace cụ thể mà bạn phụ trách. Lệnh đầu tiên dưới đây thiết lập namespace cố định `code-red`. Lệnh thứ hai hiển thị namespace cố định đang được thiết lập:

```text
$ kubectl config set-context --current --namespace=code-red
Context "minikube" modified.
$ kubectl config view --minify | grep namespace:
      namespace: hello
```

Các lần thực thi `kubectl` tiếp theo không cần ghi rõ namespace `code-red` nữa:

```text
$ kubectl get pods
NAME      READY    STATUS      RESTARTS      AGE
pod       1/1      Running     0             13s
```

Bạn luôn có thể chuyển về namespace `default` hoặc một namespace tùy chỉnh khác bằng lệnh `config set-context`:

```text
$ kubectl config set-context --current --namespace=default
Context "minikube" modified.
```

### Xóa Namespace

Xóa một namespace có hiệu ứng dây chuyền (cascading) lên các object tồn tại trong nó. Xóa một namespace sẽ tự động xóa các object của nó:

```text
$ kubectl delete namespace code-red
namespace "code-red" deleted
$ kubectl get pods -n code-red
No resources found in code-red namespace.
```

## Tóm tắt

Kỳ thi đặt trọng tâm lớn vào khái niệm Pod, một Kubernetes primitive chịu trách nhiệm chạy ứng dụng trong container. Một Pod có thể định nghĩa một hoặc nhiều container sử dụng container image. Khi Pod được tạo, container image sẽ được resolve và dùng để khởi động (bootstrap) ứng dụng. Mỗi Pod đều có thể được tùy biến thêm bằng cấu hình YAML phù hợp.

## Những điểm cốt yếu cho kỳ thi

**Biết cách tương tác với Pod**

Pod chạy một ứng dụng bên trong container. Bạn có thể kiểm tra trạng thái và cấu hình của Pod bằng cách xem xét object với các lệnh `kubectl get` hoặc `kubectl describe`. Hãy làm quen với các giai đoạn vòng đời của Pod để có thể nhanh chóng chẩn đoán lỗi. Lệnh `kubectl logs` có thể được dùng để tải thông tin log của container mà không cần mở shell vào container. Dùng lệnh `kubectl exec` để khám phá sâu hơn môi trường container, ví dụ để kiểm tra các process hoặc xem xét các file.

**Hiểu các tùy chọn cấu hình Pod nâng cao**

Đôi khi bạn phải bắt đầu với YAML manifest của một Pod rồi tạo Pod theo cách declarative. Đó có thể là trường hợp bạn muốn cung cấp environment variable cho container hoặc khai báo một command tùy chỉnh. Hãy luyện tập các tùy chọn cấu hình khác nhau bằng cách sao chép và dán các đoạn code liên quan từ tài liệu Kubernetes.

**Luyện tập sử dụng namespace tùy chỉnh**

Hầu hết các câu hỏi trong kỳ thi sẽ yêu cầu bạn làm việc trong một namespace cho trước. Bạn cần hiểu cách tương tác với namespace đó từ `kubectl` bằng các option `--namespace` và `-n`. Để tránh vô tình làm việc nhầm namespace, hãy biết cách thiết lập namespace cố định.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Pod mới tên `nginx` chạy image `nginx:1.17.10`. Expose container port 80. Pod cần nằm trong namespace có tên `ckad`.

   Lấy thông tin chi tiết của Pod, bao gồm cả địa chỉ IP của nó.

   Tạo một Pod tạm thời dùng image `busybox:1.36.1` để thực thi lệnh `wget` bên trong container. Lệnh `wget` cần truy cập endpoint do container `nginx` expose. Bạn sẽ thấy phần thân HTML của response được hiển thị trên terminal.

   Lấy logs của container `nginx`.

   Thêm các environment variable `DB_URL=postgresql://mydb:5432` và `DB_USERNAME=admin` vào container của Pod `nginx`.

   Mở shell vào container `nginx` và xem nội dung của thư mục hiện tại bằng `ls -l`. Thoát khỏi container.

2. Tạo một YAML manifest cho Pod tên `loop` chạy image `busybox:1.36.1` trong một container. Container cần chạy lệnh sau: `for i in {1..10}; do echo "Welcome $i times"; done`. Tạo Pod từ YAML manifest. Trạng thái của Pod là gì?

   Chỉnh sửa Pod tên `loop`. Thay đổi lệnh để chạy trong một vòng lặp vô tận. Mỗi vòng lặp cần echo ngày giờ hiện tại.

   Xem xét các event và trạng thái của Pod `loop`.

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các bài lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đây bao quát nội dung của chương này:
>
> - Creating and Interacting with a Pod in a Namespace
> - Creating a Pod that Uses a Custom Command
> - Modifying the Configuration of an Existing Pod
