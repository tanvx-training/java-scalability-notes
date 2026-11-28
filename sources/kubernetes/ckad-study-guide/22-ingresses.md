# Chương 22. Ingresses

Chương 21 đã đi sâu vào mục đích và cách tạo primitive Service. Khi cần expose ứng dụng cho các consumer bên ngoài, việc lựa chọn Service type phù hợp trở nên rất quan trọng. Lựa chọn thực tế nhất thường là tạo một Service có type `LoadBalancer`. Một Service như vậy cung cấp khả năng load balancing bằng cách gán một địa chỉ IP ngoài mà các consumer bên ngoài Kubernetes cluster có thể truy cập.

Tuy nhiên, việc chọn một Service `LoadBalancer` cho mỗi ứng dụng cần truy cập từ bên ngoài có những nhược điểm. Trong môi trường của nhà cung cấp cloud, mỗi Service sẽ kích hoạt việc cấp phát một load balancer bên ngoài, dẫn đến chi phí tăng lên. Ngoài ra, việc quản lý một tập hợp các Service object `LoadBalancer` có thể gây ra những thách thức về mặt quản trị, vì phải tạo một object mới cho mỗi microservice cần truy cập từ bên ngoài.

Để giảm thiểu những vấn đề này, primitive Ingress xuất hiện, cung cấp một điểm truy cập duy nhất có load balancing cho một application stack. Ingress có khả năng định tuyến các request HTTP(S) từ bên ngoài đến một hoặc nhiều Service bên trong cluster dựa trên một hostname tùy chọn có thể phân giải bằng DNS và URL context path. Chương này sẽ hướng dẫn bạn cách tạo và truy cập một Ingress.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Use Ingress rules to expose applications (Sử dụng Ingress rule để expose ứng dụng)

> **Truy cập Ingress trong minikube**
>
> Việc truy cập một Ingress trong minikube đòi hỏi cách xử lý đặc biệt. Hãy tham khảo tutorial của Kubernetes "Set up Ingress on Minikube with the NGINX Ingress Controller" để biết hướng dẫn chi tiết.

## Làm việc với Ingress

Ingress expose các route HTTP (và tùy chọn HTTPS) cho các client bên ngoài cluster thông qua một URL có thể truy cập từ bên ngoài. Các routing rule được cấu hình trong Ingress quyết định cách traffic được định tuyến. Môi trường Kubernetes của các nhà cung cấp cloud thường sẽ triển khai một load balancer bên ngoài. Ingress nhận một địa chỉ IP công khai từ load balancer. Bạn có thể cấu hình các rule để định tuyến traffic đến nhiều Service dựa trên các URL context path cụ thể, như thể hiện trong Hình 22-1.

![Hình 22-1. Quản lý truy cập từ bên ngoài đến các Service qua HTTP(S)](images/22-ingresses/fig-01.png)

*Hình 22-1. Quản lý truy cập từ bên ngoài đến các Service qua HTTP(S)*

Kịch bản được mô tả trong Hình 22-1 khởi tạo một Ingress làm điểm truy cập duy nhất cho các lệnh gọi HTTP(S) đến tên miền "next.example.com". Dựa trên URL context được cung cấp, Ingress chuyển hướng traffic đến một trong hai Service giả định: một Service dành cho ứng dụng nghiệp vụ và Service còn lại để lấy các metric liên quan đến ứng dụng.

Cụ thể, URL context path `/app` được định tuyến đến App Service chịu trách nhiệm quản lý ứng dụng nghiệp vụ. Ngược lại, việc gửi request đến URL context `/metrics` sẽ khiến lệnh gọi được chuyển tiếp đến Metrics Service, Service có khả năng trả về các metric liên quan.

### Cài đặt Ingress controller

Để Ingress hoạt động, một Ingress controller là thiết yếu. Controller này đánh giá tập hợp các rule được Ingress định nghĩa, từ đó quyết định việc định tuyến traffic. Việc lựa chọn Ingress controller thường phụ thuộc vào use case, yêu cầu và sở thích cụ thể của quản trị viên Kubernetes cluster. Các ví dụ đáng chú ý về Ingress controller đạt chuẩn production bao gồm F5 NGINX Ingress Controller hoặc AKS Application Gateway Ingress Controller. Các lựa chọn khác có thể được tìm hiểu trong tài liệu Kubernetes.

Sau khi cài đặt Ingress controller, bạn sẽ thấy ít nhất một Pod chạy Ingress controller đó. Output này hiển thị Pod được tạo bởi NGINX Ingress controller nằm trong namespace `ingress-nginx`:

```text
$ kubectl get pods -n ingress-nginx
NAME                                                                   READY   STATUS      RESTARTS
ingress-nginx-admission-create-qqhrp                                   0/1     Completed   0
ingress-nginx-admission-patch-56z26                                    0/1     Completed   1
ingress-nginx-controller-7c6974c4d8-2gg8c                              1/1     Running     0
```

Khi Pod của Ingress controller chuyển sang trạng thái "Running", bạn có thể cho rằng các rule được định nghĩa bởi các Ingress object sẽ được đánh giá.

## Triển khai nhiều Ingress controller

Chắc chắn rồi, việc triển khai nhiều Ingress controller trong một cluster là một lựa chọn khả thi, đặc biệt nếu nhà cung cấp cloud đã cấu hình sẵn một Ingress controller trong Kubernetes cluster. Ingress API giới thiệu thuộc tính `spec.ingressClassName` để hỗ trợ việc chọn một hiện thực controller cụ thể theo tên. Để xác định tất cả các Ingress class đã được cài đặt, bạn có thể dùng lệnh sau:

```text
$ kubectl get ingressclasses
NAME    CONTROLLER                       PARAMETERS       AGE
nginx     k8s.io/ingress-nginx           <none>           14m
```

Kubernetes xác định Ingress class mặc định bằng cách quét annotation `ingressclass.kubernetes.io/is-default-class: "true"` trong tất cả các Ingress class object. Trong trường hợp các Ingress object không chỉ định rõ Ingress class bằng thuộc tính `spec.ingressClassName`, chúng sẽ tự động mặc định dùng Ingress class được đánh dấu là mặc định thông qua annotation này. Cơ chế này mang lại sự linh hoạt trong việc quản lý Ingress class và cho phép có một hành vi mặc định khi không có class cụ thể nào được chỉ định trong từng Ingress object.

## Cấu hình Ingress rule

Khi tạo một Ingress, bạn có thể linh hoạt định nghĩa một hoặc nhiều rule. Mỗi rule bao gồm đặc tả của một host tùy chọn, một tập hợp các URL context path và backend chịu trách nhiệm định tuyến traffic đến. Cấu trúc này cho phép kiểm soát chi tiết cách các request HTTP(S) từ bên ngoài được điều hướng bên trong Kubernetes cluster, phục vụ các service khác nhau dựa trên các điều kiện được chỉ định. Bảng 22-1 mô tả ba thành phần của rule.

**Bảng 22-1. Ingress rule**

| Loại | Ví dụ | Mô tả |
|---|---|---|
| Một host tùy chọn | `next.example.com` | Nếu được cung cấp, các rule sẽ áp dụng cho host đó. Nếu không định nghĩa host, toàn bộ traffic HTTP(S) đi vào đều được xử lý (ví dụ, nếu được gửi qua địa chỉ IP của Ingress). |
| Danh sách các path | `/app` | Traffic đến phải khớp với host và path để được chuyển tiếp đúng đến một Service. |
| Backend | `app-service:8080` | Tổ hợp của tên Service và port. |

Một Ingress controller có thể tùy chọn định nghĩa một default backend, được dùng làm route dự phòng khi không có Ingress rule nào được cấu hình khớp. Bạn có thể tìm hiểu thêm về nó trong tài liệu của primitive Ingress.

## Tạo Ingress

Bạn có thể tạo một Ingress bằng lệnh imperative `create ingress`. Option dòng lệnh chính mà bạn cần cung cấp là `--rule`, định nghĩa các rule theo dạng phân tách bằng dấu phẩy. Ký pháp cho mỗi cặp key-value là `<host>/<path>=<service>:<port>`. Hãy tạo một Ingress object với hai rule:

```bash
$ kubectl create ingress next-app \
  --rule="next.example.com/app=app-service:8080" \
  --rule="next.example.com/metrics=metrics-service:9090"
ingress.networking.k8s.io/next-app created
```

Nếu xem output của lệnh `create ingress --help`, bạn sẽ thấy có thể chỉ định các rule chi tiết hơn.

> **Hỗ trợ TLS termination**
>
> Port 80 cho traffic HTTP được ngầm định, vì chúng ta không chỉ định tham chiếu đến một Secret object chứa TLS. Nếu bạn đã chỉ định `tls=mysecret` trong định nghĩa rule, thì port 443 cũng sẽ được liệt kê ở đây. Để biết thêm thông tin về việc bật traffic HTTPS, hãy xem tài liệu Kubernetes. Kỳ thi không đề cập đến việc cấu hình TLS termination cho Ingress.

Sử dụng YAML manifest để định nghĩa Ingress thường trực quan hơn và được nhiều người ưa chuộng. Nó cung cấp một cách rõ ràng và có cấu trúc hơn để thể hiện cấu hình mong muốn. Ingress được định nghĩa dưới dạng YAML manifest được thể hiện trong Ví dụ 22-1.

**Ví dụ 22-1. Một Ingress được định nghĩa bằng YAML manifest**

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: next-app
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /$1
spec:
  rules:
  - host: next.example.com
    http:
      paths:
      - backend:
          service:
            name: app-service
            port:
              number: 8080
        path: /app
        pathType: Exact
  - host: next.example.com
    http:
      paths:
      - backend:
          service:
            name: metrics-service
            port:
              number: 9090
        path: /metrics
        pathType: Exact
```

❶ Gán một annotation dành riêng cho NGINX ingress để rewrite URL.

❷ Định nghĩa rule ánh xạ backend `app-service` tới URL `next.example.com/app`.

❸ Định nghĩa rule ánh xạ backend `metrics-service` tới URL `next.example.com/metrics`.

YAML manifest của Ingress có một điểm khác biệt lớn so với biểu diễn live object được tạo bởi lệnh imperative: việc gán một annotation của Ingress controller. Một số hiện thực Ingress controller cung cấp annotation để tùy chỉnh hành vi của chúng. Bạn có thể tìm danh sách đầy đủ các annotation đi kèm NGINX Ingress controller trong tài liệu tương ứng.

## Định nghĩa path type

YAML manifest ở trên minh họa một trong các lựa chọn để chỉ định path type thông qua thuộc tính `spec.rules[].http.paths[].pathType`. Path type định nghĩa cách một request đến được đánh giá so với path đã khai báo. Bảng 22-2 cho biết cách đánh giá đối với các request đến và path của chúng. Xem tài liệu Kubernetes để có danh sách đầy đủ hơn.

**Bảng 22-2. Các path type của Ingress**

| Path Type | Rule | Request đến |
|---|---|---|
| `Exact` | `/app` | Khớp với `/app` nhưng không khớp với `/app/test` hoặc `/app/` |
| `Prefix` | `/app` | Khớp với `/app` và `/app/` nhưng không khớp với `/app/test` |

Điểm khác biệt chính giữa path type `Exact` và `Prefix` nằm ở cách chúng xử lý dấu gạch chéo ở cuối (trailing slash). Path type `Prefix` chỉ tập trung vào phần prefix được cung cấp của một URL context path, cho phép nó chấp nhận các request có URL kèm dấu gạch chéo ở cuối. Ngược lại, path type `Exact` nghiêm ngặt hơn, đòi hỏi khớp chính xác URL context path đã chỉ định mà không tính đến dấu gạch chéo ở cuối.

## Liệt kê Ingress

Việc liệt kê Ingress có thể được thực hiện bằng lệnh `get ingress`. Bạn sẽ thấy một số thông tin mà bạn đã chỉ định khi tạo Ingress (ví dụ: các host):

```text
$ kubectl get ingress
NAME               CLASS     HOSTS                 ADDRESS           PORTS   AGE
next-app           nginx     next.example.com      192.168.66.4      80      5m38s
```

Ingress đã tự động chọn Ingress class mặc định `nginx` được cấu hình bởi Ingress controller. Bạn có thể tìm thông tin này dưới cột CLASS. Giá trị được liệt kê dưới cột ADDRESS là địa chỉ IP do load balancer bên ngoài cung cấp.

## Hiển thị chi tiết Ingress

Lệnh `describe ingress` là một công cụ giá trị để lấy thông tin chi tiết về một Ingress resource. Nó trình bày các rule dưới dạng bảng rõ ràng, giúp hiểu các cấu hình định tuyến. Ngoài ra, khi troubleshooting, điều thiết yếu là chú ý đến mọi thông báo hoặc event bổ sung.

Trong output được cung cấp, có thể thấy rõ rằng có thể có vấn đề với các Service có tên `app-service` và `metrics-service` được ánh xạ trong các Ingress rule. Sự sai lệch giữa các service được chỉ định và sự tồn tại thực tế của chúng có thể dẫn đến lỗi định tuyến:

```text
$ kubectl describe ingress next-app
Name:             next-app
Labels:                 <none>
Namespace:              default
Address:                192.168.66.4
Ingress Class:          nginx
Default backend:        <default>
Rules:
  Host                    Path    Backends
  ----                    ----    --------
  next.example.com
                          /app           app-service:8080 (<error: endpoints \
                          "app-service" not found>)
                          /metrics   metrics-service:9090 (<error: endpoints \
                          "metrics-service" not found>)
Annotations:              <none>
Events:
  Type       Reason     Age                          From                       ...
  ----       ------     ----                         ----                       ...
  Normal     Sync       6m45s (x2 over 7m3s)         nginx-ingress-controller   ...
```

Hơn nữa, việc quan sát event log thể hiện hoạt động đồng bộ (syncing) của Ingress controller là rất quan trọng. Mọi cảnh báo hoặc lỗi trong log này có thể cung cấp manh mối về các vấn đề tiềm ẩn trong quá trình đồng bộ.

Để giải quyết vấn đề, hãy đảm bảo rằng các Service được chỉ định trong Ingress rule thực sự tồn tại và có thể truy cập được bên trong Kubernetes cluster. Ngoài ra, hãy xem lại event log để tìm các thông báo liên quan có thể cho biết nguyên nhân của sự sai lệch.

Hãy giải quyết vấn đề không thể định tuyến đến các backend được cấu hình trong Ingress object. Các lệnh sau tạo các Pod và Service:

```bash
$ kubectl run app --image=k8s.gcr.io/echoserver:1.10 --port=8080 \
  -l app=app-service
pod/app created
$ kubectl run metrics --image=k8s.gcr.io/echoserver:1.10 --port=8080 \
  -l app=metrics-service
pod/metrics created
$ kubectl create service clusterip app-service --tcp=8080:8080
service/app-service created
$ kubectl create service clusterip metrics-service --tcp=9090:8080
service/metrics-service created
```

Lúc này, kiểm tra Ingress object không còn hiển thị lỗi nào cho các rule đã cấu hình. Nếu bây giờ bạn có thể thấy danh sách các backend có thể phân giải cùng với địa chỉ IP ảo và port tương ứng của Pod, thì Ingress object đã được cấu hình đúng, và các backend đã được nhận diện và có thể truy cập:

```text
$ kubectl describe ingress next-app
Name:                   next-app
Labels:                 <none>
Namespace:              default
Address:                192.168.66.4
Ingress Class:          nginx
Default backend:        <default>
Rules:
      Host                Path    Backends
      ----                ----    --------
      next.example.com
                          /app          app-service:8080 (10.244.0.6:8080)
                          /metrics      metrics-service:9090 (10.244.0.7:8080)
Annotations:              <none>
Events:
  Type         Reason   Age                      From                       Message
      ----     ------   ----                     ----                       -------
      Normal   Sync     13m (x2 over 13m)        nginx-ingress-controller   Scheduled fo
```

Bạn nên quay lại xem chi tiết Ingress nếu gặp bất kỳ vấn đề nào khi định tuyến traffic qua một Ingress endpoint.

## Truy cập Ingress

Để cho phép định tuyến traffic HTTP(S) đến thông qua Ingress và tiếp theo đến Service đã cấu hình, điều quan trọng là phải thiết lập một DNS entry ánh xạ tới địa chỉ bên ngoài. Việc này thường liên quan đến cấu hình một bản ghi A hoặc một bản ghi CNAME. Dự án ExternalDNS là một công cụ hữu ích có thể hỗ trợ quản lý tự động các bản ghi DNS này.

Để kiểm thử local trên một Kubernetes cluster chạy trên máy của bạn, hãy làm theo các bước sau:

1. Tìm địa chỉ IP của load balancer mà Ingress sử dụng.
2. Thêm ánh xạ từ địa chỉ IP sang hostname vào file */etc/hosts* của bạn.

Bằng cách thêm địa chỉ IP vào file */etc/hosts* local, bạn giả lập việc phân giải DNS ở máy local, cho phép bạn kiểm thử hành vi của Ingress mà không cần dựa vào các bản ghi DNS thực tế:

```text
$ kubectl get ingress next-app \
  --output=jsonpath="{.status.loadBalancer.ingress[0]['ip']}"
192.168.66.4
$ sudo vim /etc/hosts
...
192.168.66.4        next-app
```

Bây giờ bạn có thể gửi các HTTP request đến backend. Lệnh gọi này khớp với path rule `Exact` và do đó trả về mã response HTTP 200 từ ứng dụng:

```text
$ wget next.example.com/app --timeout=5 --tries=1
--2021-11-30 19:34:57-- http://next.example.com/app
Resolving next.example.com (next.example.com)... 192.168.66.4
Connecting to next.example.com (next.example.com)|192.168.66.4|:80... \
connected.
HTTP request sent, awaiting response... 200 OK
```

Lệnh gọi tiếp theo sử dụng URL có dấu gạch chéo ở cuối. Path rule của Ingress không hỗ trợ trường hợp này, và do đó lệnh gọi không thành công. Bạn sẽ nhận được mã response HTTP 404. Để lệnh gọi thứ hai hoạt động, bạn phải đổi path rule thành `Prefix`:

```text
$ wget next.example.com/app/ --timeout=5 --tries=1
--2021-11-30 15:36:26-- http://next.example.com/app/
Resolving next.example.com (next.example.com)... 192.168.66.4
Connecting to next.example.com (next.example.com)|192.168.66.4|:80... \
connected.
HTTP request sent, awaiting response... 404 Not Found
2021-11-30 15:36:26 ERROR 404: Not Found.
```

Bạn có thể quan sát hành vi tương tự đối với Metrics Service được cấu hình với URL context path `metrics`. Hãy thoải mái thử nghiệm điều đó.

## Tóm tắt

Loại resource Ingress định nghĩa các rule để định tuyến traffic HTTP(S) từ bên ngoài cluster đến một hoặc nhiều Service. Mỗi rule định nghĩa một URL context path để nhắm đến một Service. Để Ingress hoạt động, trước tiên bạn cần cài đặt một Ingress controller. Ingress controller định kỳ đánh giá các rule đó và đảm bảo chúng được áp dụng cho cluster. Để expose Ingress, nhà cung cấp cloud thường dựng một load balancer bên ngoài, cấp một địa chỉ IP ngoài cho Ingress.

## Những điểm cốt yếu cho kỳ thi

**Biết sự khác biệt giữa Service và Ingress**

Không nên nhầm lẫn Ingress với Service. Ingress dùng để định tuyến traffic HTTP(S) từ bên ngoài cluster đến một hoặc nhiều Service dựa trên một hostname tùy chọn và một path bắt buộc. Service định tuyến traffic đến một tập hợp Pod.

**Hiểu vai trò của Ingress controller**

Cần cài đặt một Ingress controller trước khi Ingress có thể hoạt động đúng. Nếu không cài đặt Ingress controller, các Ingress rule sẽ không có tác dụng. Bạn có thể chọn từ nhiều hiện thực Ingress controller khác nhau, tất cả đều được ghi lại trên trang tài liệu Kubernetes. Hãy giả định rằng một Ingress controller sẽ được cài đặt sẵn cho bạn trong môi trường thi.

**Thực hành định nghĩa Ingress rule**

Bạn có thể định nghĩa một hoặc nhiều rule trong một Ingress. Mỗi rule bao gồm một host tùy chọn, URL context path, cùng tên DNS và port của Service. Hãy thử định nghĩa nhiều hơn một rule và cách truy cập endpoint. Bạn sẽ không cần hiểu quy trình cấu hình TLS termination cho Ingress—khía cạnh này thuộc phạm vi kỳ thi CKS.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Deployment mới có tên `web` quản lý một replica duy nhất chạy image `bmuschko/nodejs-hello-world:1.0.0` trên port 3000. Expose Deployment bằng một Service có tên `web` với type `ClusterIP`. Service định tuyến traffic đến các Pod do Deployment `web` quản lý. Gửi một request đến endpoint của ứng dụng trên context path `/`. Bạn sẽ thấy thông điệp "Hello World."

   Tạo một Ingress expose path `/` cho host `hello-world.exposed`. Traffic sẽ được định tuyến đến Service đã tạo trước đó. Liệt kê Ingress object.

   Thêm một entry vào */etc/hosts* ánh xạ địa chỉ IP của load balancer tới host `hello-world.exposed`. Gửi một request đến *http://hello-world.exposed*. Bạn sẽ thấy thông điệp "Hello World."

2. Một ứng dụng đã được expose bằng một Ingress. Một số người dùng cuối của bạn báo cáo sự cố khi kết nối đến ứng dụng từ bên ngoài cluster. Hãy kiểm tra thiết lập hiện có và khắc phục vấn đề cho người dùng cuối.

   Di chuyển đến thư mục *app-a/ch22/troubleshooting* của GitHub repository bmuschko/ckad-study-guide đã checkout. Tạo các object từ YAML manifest *setup.yaml*. Kiểm tra các object trong namespace `s96`. Tạo một entry trong */etc/hosts* cho hostname `faulty.ingress.com`.

   Thực hiện một lệnh gọi HTTP đến `faulty.ingress.com/` bằng `wget` hoặc `curl`. Kiểm tra lỗi kết nối.

   Thay đổi cấu hình để đảm bảo người dùng cuối có thể kết nối đến Ingress. Xác minh khả năng kết nối đúng bằng cách thực hiện một lệnh gọi HTTP khác.

> **Thực hành thi tương tác**
>
> Hãy có thêm trải nghiệm thực hành và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đề cập đến nội dung của chương này:
>
> - Defining and Using an Ingress
