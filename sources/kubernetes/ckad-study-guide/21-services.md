# Chương 21. Services

Trong mục "Sử dụng địa chỉ IP của Pod để giao tiếp mạng", chúng ta đã biết rằng bạn có thể giao tiếp với một Pod thông qua địa chỉ IP của nó. Khi Pod khởi động lại, nó sẽ tự động được gán một địa chỉ IP ảo mới trong cluster. Vì vậy, các thành phần khác trong hệ thống của bạn không thể dựa vào địa chỉ IP của Pod nếu chúng cần giao tiếp với nhau.

Việc xây dựng một kiến trúc microservices, trong đó mỗi thành phần chạy trong Pod riêng và cần giao tiếp với nhau thông qua một giao diện mạng ổn định, đòi hỏi một primitive khác: Service.

Service triển khai một lớp trừu tượng (abstraction layer) phía trên các Pod, gán một địa chỉ IP ảo cố định đứng trước tất cả các Pod có label phù hợp; địa chỉ IP ảo đó được gọi là Cluster IP. Chương này sẽ tập trung vào mọi khía cạnh của Service, và quan trọng nhất là cách expose các Pod ra bên trong và bên ngoài cluster dựa trên type được khai báo.

> **Truy cập Service trong minikube**
>
> Việc truy cập các Service có type `NodePort` và `LoadBalancer` trong minikube đòi hỏi cách xử lý đặc biệt. Hãy tham khảo tài liệu để biết hướng dẫn chi tiết.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Provide and troubleshoot access to applications via Services (Cung cấp và troubleshoot việc truy cập ứng dụng thông qua Service)

## Làm việc với Service

Nói ngắn gọn, Service cung cấp tên có thể khám phá được (discoverable name) và khả năng load balancing cho một tập hợp các Pod. Service không phụ thuộc vào địa chỉ IP nhờ thành phần control plane DNS của Kubernetes, một khía cạnh mà chúng ta sẽ thảo luận trong mục "Khám phá Service bằng DNS lookup". Tương tự như Deployment, Service xác định các Pod mà nó làm việc cùng bằng cơ chế label selection.

Hình 21-1 minh họa chức năng này. Pod 1 nhận traffic vì label được gán cho nó khớp với label selection được định nghĩa trong Service. Pod 2 không nhận traffic vì nó định nghĩa một label không khớp.

![Hình 21-1. Định tuyến traffic của Service dựa trên label selection](images/21-services/fig-01.png)

*Hình 21-1. Định tuyến traffic của Service dựa trên label selection*

Lưu ý rằng bạn có thể tạo một Service không có label selector để hỗ trợ các kịch bản khác. Hãy tham khảo tài liệu Kubernetes liên quan để biết thêm thông tin.

> **Service và Deployment**
>
> Service là khái niệm bổ trợ cho Deployment. Service định tuyến network traffic đến một tập hợp các Pod, còn Deployment quản lý một tập hợp các Pod, tức là các replica. Mặc dù bạn có thể sử dụng riêng rẽ từng khái niệm, nhưng nên dùng Deployment và Service cùng nhau. Lý do chính là khả năng scale số lượng replica, đồng thời vẫn có thể expose một endpoint để dồn network traffic đến các Pod đó.

## Các Service Type

Mỗi Service đều định nghĩa một type. Type chịu trách nhiệm expose Service ra bên trong và/hoặc bên ngoài cluster. Bảng 21-1 liệt kê các Service type liên quan đến kỳ thi.

**Bảng 21-1. Các Service type**

| Type | Mô tả |
|---|---|
| `ClusterIP` | Expose Service trên một IP nội bộ của cluster. Chỉ có thể truy cập từ bên trong cluster. Kubernetes sử dụng thuật toán round-robin để phân phối traffic đồng đều giữa các Pod đích. |
| `NodePort` | Expose Service trên địa chỉ IP của mỗi node tại một port tĩnh. Có thể truy cập từ bên ngoài cluster. Service type này không cung cấp load balancing giữa nhiều node. |
| `LoadBalancer` | Expose Service ra bên ngoài bằng load balancer của nhà cung cấp cloud. |

Có thể định nghĩa các Service type khác, ví dụ `ExternalName` hoặc headless Service; tuy nhiên, chúng ta sẽ không đề cập đến chúng trong cuốn sách này vì chúng không nằm trong phạm vi kỳ thi. Để biết thêm thông tin, hãy tham khảo tài liệu Kubernetes.

### Tính kế thừa giữa các Service type

Các Service type vừa nêu, `ClusterIP`, `NodePort` và `LoadBalancer`, giúp Service có thể truy cập được với các mức độ expose khác nhau. Điều bắt buộc phải hiểu là các Service type này cũng được xây dựng chồng lên nhau. Hình 21-2 thể hiện mối quan hệ giữa các Service type khác nhau.

![Hình 21-2. Đặc tính khả năng truy cập mạng của các Service type](images/21-services/fig-02.png)

*Hình 21-2. Đặc tính khả năng truy cập mạng của các Service type*

Ví dụ, việc tạo một Service có type `NodePort` có nghĩa là Service đó cũng sẽ mang các đặc tính truy cập mạng của Service type `ClusterIP`. Đổi lại, một Service `NodePort` có thể được truy cập cả từ bên trong lẫn bên ngoài cluster. Chương này minh họa từng Service type bằng ví dụ. Bạn sẽ thấy các tham chiếu đến hành vi expose được kế thừa trong các mục tiếp theo.

### Khi nào dùng Service type nào?

Khi xây dựng một kiến trúc microservices, câu hỏi đặt ra là nên chọn Service type nào để hiện thực các use case nhất định. Chúng ta sẽ thảo luận ngắn gọn câu hỏi này ở đây.

Service type `ClusterIP` phù hợp với các use case đòi hỏi expose một microservice cho các Pod khác bên trong cluster. Giả sử bạn có một microservice frontend cần kết nối đến một hoặc nhiều microservice backend. Để hiện thực đúng kịch bản này, bạn sẽ dựng một Service `ClusterIP` định tuyến traffic đến các Pod backend. Các Pod frontend khi đó sẽ giao tiếp với Service đó.

Service type `NodePort` thường được nhắc đến như một cách để expose ứng dụng cho các consumer bên ngoài cluster. Consumer sẽ phải biết địa chỉ IP của node và port được gán tĩnh để kết nối đến Service. Điều đó có vấn đề vì nhiều lý do. Thứ nhất, node port thường được cấp phát động. Do đó, thông thường bạn sẽ không biết trước giá trị của nó. Thứ hai, việc cung cấp địa chỉ IP của node sẽ chỉ dồn network traffic qua một node duy nhất, nên bạn sẽ không có load balancing. Cuối cùng, khi mở một node port truy cập công khai, bạn có nguy cơ làm tăng bề mặt tấn công (attack surface) của cluster. Vì tất cả những lý do này, Service `NodePort` chủ yếu được dùng cho mục đích phát triển hoặc kiểm thử, ít dùng trong môi trường production.

Service type `LoadBalancer` giúp ứng dụng có thể được truy cập bởi các consumer bên ngoài thông qua một địa chỉ IP ngoài do một load balancer bên ngoài cung cấp. Network traffic sẽ được phân phối giữa nhiều node trong cluster. Giải pháp này rất phù hợp cho môi trường production, nhưng hãy nhớ rằng mỗi load balancer được cấp phát sẽ phát sinh chi phí và có thể dẫn đến hóa đơn hạ tầng đắt đỏ. Một giải pháp tiết kiệm chi phí hơn là sử dụng Ingress, được thảo luận trong Chương 22.

## Port Mapping

Service sử dụng label selection để xác định tập hợp các Pod mà nó chuyển tiếp traffic đến. Việc định tuyến network traffic thành công phụ thuộc vào port mapping.

Hình 21-3 thể hiện một Service nhận traffic đến trên port 80. Đó là port được định nghĩa bởi thuộc tính `spec.ports[].port` trong manifest. Mọi traffic đến sau đó được định tuyến tới target port, được biểu diễn bởi `spec.ports[].targetPort`.

![Hình 21-3. Port mapping của Service](images/21-services/fig-03.png)

*Hình 21-3. Port mapping của Service*

Target port chính là port được container định nghĩa bằng `spec.containers[].ports[].containerPort` chạy bên trong Pod được chọn bởi label. Trong ví dụ này, đó là port 8080. (Các) Pod được chọn chỉ nhận traffic nếu target port của Service và container port khớp nhau.

## Tạo Service

Bạn có thể tạo Service theo nhiều cách, một số cách phù hợp hơn cho kỳ thi vì chúng cho phép thao tác nhanh. Trước tiên, hãy thảo luận cách tiếp cận imperative.

Service cần chọn Pod theo một label phù hợp. Pod được tạo bởi lệnh `run` sau đây có tên là `echoserver`, expose ứng dụng trên container port 8080. Bên trong, lệnh này tự động gán cặp key-value label `run=echoserver` cho object:

```bash
$ kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never \
  --port=8080
pod/echoserver created
```

Bạn có thể tạo một Service object bằng lệnh `create service`. Hãy chắc chắn cung cấp Service type như một argument bắt buộc. Ở đây chúng ta dùng type `clusterip`. Option dòng lệnh `--tcp` chỉ định port mapping. Port 80 expose Service cho network traffic đến. Port 8080 nhắm đến container port mà Pod expose:

```bash
$ kubectl create service clusterip echoserver --tcp=80:8080
service/echoserver created
```

Một quy trình còn nhanh hơn để tạo đồng thời Pod và Service có thể đạt được bằng lệnh `run` với option `--expose`. Lệnh sau tạo cả hai object trong một lần, đồng thời thiết lập label selection phù hợp. Option dòng lệnh này là lựa chọn tốt trong kỳ thi để tiết kiệm thời gian nếu bạn được yêu cầu tạo một Pod và một Service:

```bash
$ kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never \
  --port=8080 --expose
service/echoserver created
pod/echoserver created
```

Thực tế, việc sử dụng Deployment và Service cùng nhau phổ biến hơn. Tập lệnh sau tạo một Deployment với năm replica, sau đó dùng lệnh `expose deployment` để khởi tạo Service object. Port mapping có thể được cung cấp bằng các option `--port` và `--target-port`:

```bash
$ kubectl create deployment echoserver --image=k8s.gcr.io/echoserver:1.10 \
  --replicas=5
deployment.apps/echoserver created
$ kubectl expose deployment echoserver --port=80 --target-port=8080
service/echoserver exposed
```

Ví dụ 21-1 thể hiện một Service dưới dạng YAML manifest. Service khai báo cặp key-value `app=echoserver` cho label selection và định nghĩa port mapping từ 80 đến 8080.

**Ví dụ 21-1. Một Service được định nghĩa bằng YAML manifest**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: echoserver
spec:
  selector:
    run: echoserver
  ports:
  - port: 80
    targetPort: 8080
```

❶ Chọn tất cả các Pod có label được gán tương ứng.

❷ Định nghĩa port vào và port ra của Service. Port ra cần khớp với container port của các Pod được chọn.

YAML manifest của Service ở trên không gán type một cách tường minh. Một Service object không chỉ định giá trị cho thuộc tính `spec.type` sẽ mặc định là `ClusterIP` khi được tạo.

## Liệt kê Service

Việc liệt kê tất cả Service sẽ hiển thị một bảng gồm Service type, địa chỉ cluster IP, địa chỉ IP ngoài (tùy chọn) và (các) port đến. Dưới đây là output cho Pod `echoserver` mà chúng ta đã tạo trước đó:

```text
$ kubectl get services
NAME         TYPE                 CLUSTER-IP            EXTERNAL-IP         PORT(S)   AGE
echoserver        ClusterIP       10.109.241.68         <none>              80/TCP    6s
```

Kubernetes gán một địa chỉ cluster IP vì Service type là `ClusterIP`. Service type này không có địa chỉ IP ngoài. Service có thể truy cập được trên port 80.

## Hiển thị chi tiết Service

Bạn có thể muốn xem sâu vào chi tiết của một Service cho mục đích troubleshooting. Đó có thể là trường hợp khi traffic đến Service không được định tuyến đúng tới tập hợp Pod mà bạn mong đợi sẽ xử lý request.

Lệnh `describe service` hiển thị những thông tin giá trị về cấu hình của một Service. Phần cấu hình liên quan đến việc troubleshooting một Service là giá trị của các field Selector, IP, Port, TargetPort và Endpoints. Một nguồn cấu hình sai phổ biến là label selection và port assignment không chính xác. Hãy đảm bảo rằng các label được chọn thực sự có mặt trên các Pod mà bạn muốn định tuyến traffic đến, và target port của Service khớp với container port được expose của các Pod.

Hãy xem output của lệnh `describe` sau. Đó là chi tiết của một Service được tạo cho năm Pod do một Deployment quản lý. Thuộc tính Endpoints liệt kê một loạt endpoint, mỗi endpoint ứng với một Pod:

```text
$ kubectl describe service echoserver
Name:                     echoserver
Namespace:                default
Labels:                   app=echoserver
Annotations:              <none>
Selector:                 app=echoserver
Type:                     ClusterIP
IP Family Policy:         SingleStack
IP Families:              IPv4
IP:                       10.109.241.68
IPs:                      10.109.241.68
Port:                     <unset> 80/TCP
TargetPort:               8080/TCP
Endpoints:                172.17.0.4:8080,172.17.0.5:8080,172.17.0.7:8080 + 2 more...
Session Affinity:        None
Events:                  <none>
```

Endpoint là một network endpoint có thể phân giải được, đóng vai trò là địa chỉ IP ảo và container port của một Pod. Nếu một Service không hiển thị endpoint nào thì nhiều khả năng bạn đang gặp phải lỗi cấu hình.

Kubernetes biểu diễn endpoint bằng một primitive riêng mà bạn có thể truy vấn. Endpoint object được tạo cùng lúc với khi bạn khởi tạo Service object. Lệnh sau liệt kê các endpoint cho Service có tên `echoserver`:

```text
$ kubectl get endpoints echoserver
NAME             ENDPOINTS
echoserver       172.17.0.4:8080,172.17.0.5:8080,172.17.0.7:8080 + 2 more...
```

Chi tiết của endpoint cho biết danh sách đầy đủ các tổ hợp địa chỉ IP và port:

```text
$ kubectl describe endpoints echoserver
Name:              echoserver
Namespace:         default
Labels:            app=echoserver
Annotations:       endpoints.kubernetes.io/last-change-trigger-time: \
                   2021-11-15T19:09:04Z
Subsets:
  Addresses:         172.17.0.4,172.17.0.5,172.17.0.7,172.17.0.8,172.17.0
  NotReadyAddresses: <none>
  Ports:
    Name     Port Protocol
     ----        ----    --------
     <unset>     8080    TCP


Events:     <none>
```

## Service type ClusterIP

`ClusterIP` là Service type mặc định. Nó expose Service trên một địa chỉ IP nội bộ của cluster. Điều đó có nghĩa là Service chỉ có thể được truy cập từ một Pod chạy bên trong cluster chứ không phải từ bên ngoài cluster (ví dụ, nếu bạn gọi đến Service từ máy local của mình). Hình 21-4 minh họa khả năng truy cập của một Service có type `ClusterIP`.

![Hình 21-4. Khả năng truy cập của một Service có type ClusterIP](images/21-services/fig-04.png)

*Hình 21-4. Khả năng truy cập của một Service có type ClusterIP*

### Tạo và kiểm tra Service

Chúng ta sẽ tạo một Pod và một Service tương ứng để minh họa hành vi lúc runtime của Service type `ClusterIP`. Pod có tên `echoserver` expose container port 8080 và chỉ định label `app=echoserver`. Service định nghĩa port 5005 cho traffic đến, traffic này được chuyển tiếp đến port ra 8080. Label selection khớp với Pod mà chúng ta đã thiết lập:

```bash
$ kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never \
  --port=8080 -l app=echoserver
pod/echoserver created
$ kubectl create service clusterip echoserver --tcp=5005:8080
service/echoserver created
```

Kiểm tra live object bằng lệnh `kubectl get service echoserver -o yaml` sẽ hiển thị địa chỉ cluster IP được gán. Ví dụ 21-2 thể hiện phiên bản rút gọn của biểu diễn runtime của Service.

**Ví dụ 21-2. Một Service object ClusterIP lúc runtime**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: echoserver
spec:
  type: ClusterIP
  clusterIP: 10.96.254.0
  selector:
    app: echoserver
  ports:
  - port: 5005
    targetPort: 8080
    protocol: TCP
```

❶ Service type được đặt là `ClusterIP`.

❷ Địa chỉ cluster IP được gán cho Service lúc runtime.

Địa chỉ cluster IP giúp Service có thể truy cập được trong ví dụ này là `10.96.254.0`. Liệt kê Service object là một cách khác để hiển thị thông tin chúng ta cần để gọi đến Service:

```text
$ kubectl get service echoserver
NAME             TYPE             CLUSTER-IP         EXTERNAL-IP        PORT(S)    AGE
echoserver       ClusterIP        10.96.254.0        <none>             5005/TCP   8s
```

Tiếp theo, chúng ta sẽ thử gọi đến Service.

### Truy cập Service

Bạn có thể truy cập Service bằng cách kết hợp địa chỉ cluster IP và port đến: 10.96.254.0:5005. Việc gửi request từ bất kỳ máy nào khác nằm ngoài cluster sẽ thất bại, như được minh họa bởi lệnh `wget` sau:

```text
$ wget 10.96.254.0:5005 --timeout=5 --tries=1
--2021-11-15 15:45:36-- http://10.96.254.0:5005/
Connecting to 10.96.254.0:5005... ]failed: Operation timed out.
Giving up.
```

Truy cập Service từ một Pod bên trong cluster sẽ định tuyến đúng request đến Pod khớp với label selection:

```text
$ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
  -- wget 10.96.254.0:5005
Connecting to 10.96.254.0:5005 (10.96.254.0:5005)
saving to 'index.html'
index.html           100% |********************************|              408   0:00:0
'index.html' saved
pod "tmp" deleted
```

Ngoài việc dùng địa chỉ cluster IP và port, bạn cũng có thể khám phá một Service bằng tên DNS và các environment variable có sẵn cho container.

#### Khám phá Service bằng DNS lookup

Kubernetes đăng ký mọi Service theo tên của nó với sự trợ giúp của dịch vụ DNS có tên CoreDNS. Bên trong, CoreDNS sẽ lưu tên Service như một hostname và ánh xạ nó tới địa chỉ cluster IP. Truy cập Service bằng tên DNS thay vì địa chỉ IP thuận tiện và dễ hiểu hơn nhiều khi xây dựng kiến trúc microservice.

Bạn có thể xác minh việc service discovery hoạt động đúng bằng cách chạy một Pod trong cùng namespace và gọi đến Service bằng hostname và port đến của nó:

```text
$ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
  -- wget echoserver:5005
Connecting to echoserver:5005 (10.96.254.0:5005)
saving to 'index.html'
index.html                 100% |********************************|        408   0:00:0
'index.html' saved
pod "tmp" deleted
```

Việc gọi từ một Pod đến một Service nằm ở namespace khác không phải là hiếm. Chỉ tham chiếu đến hostname của Service sẽ không hoạt động khi khác namespace. Bạn cần nối thêm cả namespace. Lệnh sau gọi từ một Pod trong namespace `other` đến Service trong namespace `default`:

```text
$ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
  -n other -- wget echoserver.default:5005
Connecting to echoserver.default:5005 (10.96.254.0:5005)
saving to 'index.html'
index.html                 100% |********************************|        408   0:00:0
'index.html' saved
pod "tmp" deleted
```

Hostname đầy đủ của một Service là `echoserver.default.svc.cluster.local`. Chuỗi `svc` mô tả loại resource mà chúng ta đang giao tiếp. CoreDNS sử dụng giá trị mặc định `cluster.local` làm tên miền (có thể cấu hình nếu bạn muốn thay đổi). Bạn không cần phải viết đầy đủ hostname khi giao tiếp với một Service.

#### Khám phá Service bằng environment variable

Bạn có thể thấy việc sử dụng trực tiếp thông tin kết nối Service từ ứng dụng chạy trong Pod dễ dàng hơn. Kubelet cung cấp địa chỉ cluster IP và port của mọi Service đang hoạt động dưới dạng environment variable. Quy ước đặt tên cho các environment variable liên quan đến Service là `<SERVICE_NAME>_SERVICE_HOST` và `<SERVICE_NAME>_SERVICE_PORT`.

> **Tính sẵn có của các environment variable của Service**
>
> Hãy đảm bảo bạn tạo Service trước khi khởi tạo Pod. Nếu không, các environment variable đó sẽ không được điền giá trị.

Bạn có thể kiểm tra các cặp key-value thực tế bằng cách liệt kê các environment variable của container như sau:

```text
$ kubectl exec -it echoserver -- env
ECHOSERVER_SERVICE_HOST=10.96.254.0
ECHOSERVER_SERVICE_PORT=8080
...
```

Tên của Service, `echoserver`, không chứa ký tự đặc biệt nào. Đó là lý do việc chuyển đổi sang key của environment variable khá đơn giản; tên Service chỉ đơn giản được viết hoa để tuân theo quy ước đặt tên environment variable. Mọi ký tự đặc biệt (chẳng hạn dấu gạch ngang) trong tên Service sẽ được thay bằng ký tự gạch dưới. Bạn cần đảm bảo rằng Service đã được tạo trước khi khởi động Pod nếu muốn các environment variable đó được điền giá trị.

## Service type NodePort

Khai báo một Service với type `NodePort` sẽ expose quyền truy cập thông qua địa chỉ IP của node và có thể được phân giải từ bên ngoài Kubernetes cluster. Địa chỉ IP của node có thể được truy cập kết hợp với một số port trong khoảng từ 30000 đến 32767 (còn gọi là node port), được gán tự động khi tạo Service. Hình 21-5 minh họa việc định tuyến traffic đến các Pod thông qua một Service type `NodePort`.

![Hình 21-5. Khả năng truy cập của một Service có type NodePort](images/21-services/fig-05.png)

*Hình 21-5. Khả năng truy cập của một Service có type NodePort*

Node port được mở trên mọi node trong cluster, và giá trị của nó là toàn cục và duy nhất ở phạm vi cluster. Để tránh xung đột port, tốt nhất là không định nghĩa chính xác node port mà để Kubernetes tự tìm một port còn trống.

### Tạo và kiểm tra Service

Hai lệnh tiếp theo tạo một Pod và một Service có type `NodePort`. Điểm khác biệt duy nhất ở đây là `nodeport` được cung cấp thay cho `clusterip` trong option dòng lệnh:

```bash
$ kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never \
  --port=8080 -l app=echoserver
pod/echoserver created
$ kubectl create service nodeport echoserver --tcp=5005:8080
service/echoserver created
```

Biểu diễn runtime của Service object được thể hiện trong Ví dụ 21-3. Điều quan trọng cần chỉ ra là node port sẽ được gán tự động. Hãy nhớ rằng `NodePort` (chữ N viết hoa) là Service type, còn `nodePort` (chữ n viết thường) là key cho giá trị.

**Ví dụ 21-3. Một Service object NodePort lúc runtime**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: echoserver
spec:
  type: NodePort
  clusterIP: 10.96.254.0
  selector:
    app: echoserver
  ports:
  - port: 5005
    nodePort: 30158
    targetPort: 8080
    protocol: TCP
```

❶ Service type được đặt là `NodePort`.

❷ Node port được gán tĩnh, giúp Service có thể truy cập được từ bên ngoài cluster.

Sau khi Service được tạo, bạn có thể liệt kê nó. Bạn sẽ thấy phần biểu diễn port chứa port được gán tĩnh giúp Service có thể truy cập được:

```text
$ kubectl get service echoserver
NAME             TYPE             CLUSTER-IP             EXTERNAL-IP          PORT(S)           A
echoserver       NodePort         10.101.184.152         <none>               5005:30158/TCP    5
```

Trong output này, node port là 30158 (nhận biết qua dấu hai chấm phân cách). Port đến 5005 vẫn khả dụng cho mục đích phân giải Service từ bên trong cluster.

### Truy cập Service

Từ bên trong cluster, bạn vẫn có thể truy cập Service bằng địa chỉ cluster IP và số port. Service này thể hiện hành vi giống hệt như khi nó có type `ClusterIP`:

```text
$ kubectl run tmp --image=busybox:1.36.1 --restart=Never -it --rm \
  -- wget 10.101.184.152:5005
Connecting to 10.101.184.152:5005 (10.101.184.152:5005)
saving to 'index.html'
index.html           100% |********************************|                         414   0:00:0
'index.html' saved
pod "tmp" deleted
```

Từ bên ngoài cluster, bạn cần dùng địa chỉ IP của bất kỳ worker node nào trong cluster và port được gán tĩnh. Một cách để xác định địa chỉ IP của worker node là hiển thị chi tiết node. Một lựa chọn khác là dùng giá trị thuộc tính `status.hostIP` của một Pod, đó là địa chỉ IP của worker node mà Pod đang chạy trên đó.

Địa chỉ IP của node ở đây là `192.168.64.15`. Nó có thể được dùng để gọi Service từ bên ngoài cluster:

```text
$ kubectl get nodes -o \
  jsonpath='{ $.items[*].status.addresses[?(@.type=="InternalIP")].address }'
192.168.64.15
$ wget 192.168.64.15:30158
--2021-11-16 14:10:16-- http://192.168.64.15:30158/
Connecting to 192.168.64.15:30158... connected.
HTTP request sent, awaiting response... 200 OK
Length: unspecified [text/plain]
Saving to: ‘index.html’
...
```

## Service type LoadBalancer

Service type cuối cùng được thảo luận trong cuốn sách này là `LoadBalancer`. Service type này cấp phát một load balancer bên ngoài, chủ yếu có sẵn ở các nhà cung cấp cloud Kubernetes, load balancer này expose một địa chỉ IP duy nhất để phân phối các request đến tới các node của cluster. Việc hiện thực chiến lược load balancing (ví dụ: round robin) tùy thuộc vào nhà cung cấp cloud.

> **Load balancer cho Kubernetes cluster on-premises**
>
> Kubernetes không cung cấp giải pháp load balancer native cho các cluster on-premises. Các nhà cung cấp cloud chịu trách nhiệm cung cấp một hiện thực phù hợp. Dự án MetalLB hướng đến việc lấp đầy khoảng trống này.

Hình 21-6 thể hiện tổng quan kiến trúc của Service type `LoadBalancer`.

![Hình 21-6. Khả năng truy cập của một Service có type LoadBalancer](images/21-services/fig-06.png)

*Hình 21-6. Khả năng truy cập của một Service có type LoadBalancer*

Như bạn có thể thấy từ hình minh họa, load balancer định tuyến traffic giữa các node khác nhau, miễn là các Pod đích thỏa mãn label selection được yêu cầu.

### Tạo và kiểm tra Service

Để tạo một Service dưới dạng load balancer, hãy đặt type là `LoadBalancer` trong manifest hoặc dùng lệnh `create service loadbalancer`:

```bash
$ kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never \
  --port=8080 -l app=echoserver
pod/echoserver created
$ kubectl create service loadbalancer echoserver --tcp=5005:8080
service/echoserver created
```

Đặc tính runtime của Service type `LoadBalancer` trông tương tự như của Service type `NodePort`. Điểm khác biệt chính là cột địa chỉ IP ngoài có giá trị, như thể hiện trong Ví dụ 21-4.

**Ví dụ 21-4. Một Service object LoadBalancer lúc runtime**

```yaml
apiVersion: v1
kind: Service
metadata:
  name: echoserver
spec:
  type: LoadBalancer
  clusterIP: 10.96.254.0
  loadBalancer: 10.109.76.157
  selector:
    app: echoserver
  ports:
  - port: 5005
    targetPort: 8080
    nodePort: 30158
    protocol: TCP
```

❶ Service type được đặt là `LoadBalancer`.

❷ Địa chỉ IP ngoài được gán cho Service lúc runtime.

Liệt kê Service sẽ hiển thị địa chỉ IP ngoài, là `10.109.76.157`, như được minh họa bằng lệnh sau:

```text
$ kubectl get service echoserver
NAME           TYPE                CLUSTER-IP           EXTERNAL-IP       PORT(S)
echoserver     LoadBalancer        10.109.76.157        10.109.76.157     5005:30642/TCP
```

Vì load balancer bên ngoài cần được nhà cung cấp cloud cấp phát, có thể mất một chút thời gian cho đến khi địa chỉ IP ngoài khả dụng.

### Truy cập Service

Để gọi Service từ bên ngoài cluster, hãy dùng địa chỉ IP ngoài và port đến của nó:

```text
$ wget 10.109.76.157:5005
--2021-11-17 11:30:44--        http://10.109.76.157:5005/
Connecting to 10.109.76.157:5005... connected.
HTTP request sent, awaiting response... 200 OK
Length: unspecified [text/plain]
Saving to: ‘index.html’
...
```

Như đã thảo luận, một Service `LoadBalancer` cũng có thể được truy cập theo cùng cách như khi bạn truy cập một Service `ClusterIP` hoặc `NodePort`.

## Tóm tắt

Kubernetes gán một địa chỉ IP duy nhất cho mỗi Pod trong cluster. Các Pod có thể giao tiếp với nhau bằng địa chỉ IP đó; tuy nhiên, bạn không thể dựa vào việc địa chỉ IP ổn định theo thời gian. Đó là lý do Kubernetes cung cấp loại resource Service.

Service chuyển tiếp network traffic đến một tập hợp Pod dựa trên label selection và port mapping. Mỗi Service cần được gán một type, type này quyết định cách Service có thể được truy cập từ bên trong hoặc bên ngoài cluster. Các Service type liên quan đến kỳ thi là `ClusterIP`, `NodePort` và `LoadBalancer`. CoreDNS, DNS server của Kubernetes, cho phép các Pod truy cập Service bằng hostname từ cùng namespace và từ các namespace khác.

## Những điểm cốt yếu cho kỳ thi

**Hiểu mục đích của Service**

Giao tiếp Pod-to-Pod qua địa chỉ IP không đảm bảo một giao diện mạng ổn định theo thời gian. Khi Pod khởi động lại, nó sẽ được cấp một địa chỉ IP ảo mới. Mục đích của Service là cung cấp giao diện mạng ổn định đó để bạn có thể vận hành kiến trúc microservice phức tạp chạy trong Kubernetes cluster. Trong hầu hết các trường hợp, Pod gọi Service bằng hostname. Hostname được cung cấp bởi DNS server có tên CoreDNS, chạy dưới dạng Pod trong namespace `kube-system`.

**Thực hành cách truy cập Service cho từng type**

Kỳ thi yêu cầu bạn hiểu sự khác biệt giữa các Service type `ClusterIP`, `NodePort` và `LoadBalancer`. Tùy thuộc vào type được gán, Service có thể được truy cập từ bên trong cluster hoặc từ bên ngoài cluster.

**Luyện tập các kịch bản troubleshooting Service**

Rất dễ cấu hình sai một Service. Bất kỳ cấu hình sai nào cũng sẽ khiến network traffic không thể đến được tập hợp Pod mà nó nhắm tới. Các lỗi cấu hình phổ biến bao gồm label selection và port assignment không chính xác. Lệnh `kubectl get endpoints` sẽ cho bạn biết Service có thể định tuyến traffic đến những Pod nào.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Service có tên `myapp` với type `ClusterIP`, expose port 80 và ánh xạ đến target port 80.

   Tạo một Deployment có tên `myapp` tạo 1 replica chạy image `nginx:1.23.4-alpine`. Expose container port 80. Scale Deployment lên 2 replica.

   Tạo một Pod tạm thời dùng image `busybox:1.36.1` và thực thi lệnh `wget` tới IP của service.

   Đổi service type thành `NodePort` để các Pod có thể được truy cập từ bên ngoài cluster. Thực thi lệnh `wget` tới service từ bên ngoài cluster.

2. Kate là một developer phụ trách triển khai một application stack dạng web. Cô ấy không quen thuộc với Kubernetes và nhờ bạn giúp đỡ. Các object liên quan đã được tạo; tuy nhiên, không thể thiết lập kết nối đến ứng dụng từ bên trong cluster. Hãy giúp Kate sửa cấu hình trong các YAML manifest của cô ấy.

   Di chuyển đến thư mục *app-a/ch21/troubleshooting* của GitHub repository bmuschko/ckad-study-guide đã checkout. Tạo các object từ YAML manifest *setup.yaml*. Kiểm tra các object trong namespace `y72`.

   Tạo một Pod tạm thời dùng image `busybox:1.36.1` trong namespace `y72`. Command của container nên thực hiện một lệnh gọi `wget` đến Service `web-app`. Lệnh gọi `wget` sẽ không thể thiết lập kết nối thành công đến Service.

   Xác định nguyên nhân gốc rễ của vấn đề kết nối và sửa nó. Xác minh hành vi đúng bằng cách lặp lại bước trước. Lệnh gọi `wget` lẽ ra phải trả về response thành công.

> **Thực hành thi tương tác**
>
> Hãy có thêm trải nghiệm thực hành và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Creating a Service of Type ClusterIP
> - Creating a Service of Type NodePort
> - Troubleshooting a Service
