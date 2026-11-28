# Chương 23. Network Policies

Tính duy nhất của địa chỉ IP được gán cho một Pod được duy trì trên tất cả các node và namespace. Điều này đạt được bằng cách cấp phát một subnet riêng cho mỗi node đã đăng ký khi node đó được tạo. Plugin Container Network Interface (CNI) đảm nhiệm việc cấp phát địa chỉ IP từ subnet được gán khi một Pod mới được tạo trên một node. Nhờ đó, các Pod trên một node có thể giao tiếp liền mạch với tất cả các Pod khác đang chạy trên bất kỳ node nào trong cluster.

Network policy trong Kubernetes hoạt động tương tự như các firewall rule, được thiết kế riêng để quản lý giao tiếp Pod-to-Pod. Các policy này bao gồm các rule chỉ định chiều của network traffic (ingress và/hoặc egress) cho một hoặc nhiều Pod trong một namespace hoặc giữa các namespace khác nhau. Ngoài ra, các rule này định nghĩa các port đích cho việc giao tiếp. Khả năng kiểm soát chi tiết này giúp tăng cường bảo mật và quản lý luồng traffic bên trong Kubernetes cluster.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Demonstrate basic understanding of Network Policies (Thể hiện hiểu biết cơ bản về Network Policy)

## Làm việc với Network Policy

Bên trong một Kubernetes cluster, bất kỳ Pod nào cũng có thể giao tiếp với bất kỳ Pod nào khác mà không bị hạn chế bằng địa chỉ IP hoặc tên DNS của nó, kể cả khi khác namespace. Việc giao tiếp không giới hạn giữa các Pod không chỉ tiềm ẩn rủi ro bảo mật mà còn khiến việc hiểu mô hình giao tiếp trong kiến trúc của bạn trở nên khó khăn hơn. Một network policy định nghĩa các rule kiểm soát traffic đi từ và đi đến một Pod, như minh họa trong Hình 23-1.

![Hình 23-1. Network policy định nghĩa traffic đi từ và đi đến một Pod](images/23-network-policies/fig-01.png)

*Hình 23-1. Network policy định nghĩa traffic đi từ và đi đến một Pod*

Ví dụ, không có lý do chính đáng nào để cho phép một ứng dụng backend chạy trong một Pod giao tiếp trực tiếp với ứng dụng frontend chạy trong một Pod khác. Việc giao tiếp nên được điều hướng từ Pod frontend đến Pod backend.

### Cài đặt network policy controller

Network policy không thể hoạt động nếu không có network policy controller. Network policy controller đánh giá tập hợp các rule được định nghĩa bởi một network policy. Bạn có thể tìm hướng dẫn cho nhiều network policy controller khác nhau trong tài liệu Kubernetes.

Cilium là một CNI có hiện thực network policy controller. Bạn có thể cài đặt Cilium trên Kubernetes cluster của nhà cung cấp cloud cũng như on-prem. Hãy tham khảo hướng dẫn cài đặt để biết thông tin chi tiết. Sau khi cài đặt, bạn sẽ thấy ít nhất hai Pod chạy Cilium và Cilium Operator trong namespace `kube-system`:

```text
$ kubectl get pods -n kube-system
NAME                                                    READY         STATUS    RESTARTS   AGE
cilium-k5td6                                            1/1           Running   0          110s
cilium-operator-f5dcdcc8d-njfbk                         1/1           Running   0          110s
```

Bây giờ bạn có thể cho rằng các rule được định nghĩa bởi các network policy object sẽ được đánh giá. Ngoài ra, bạn có thể dùng công cụ dòng lệnh của Cilium để xác thực việc cài đặt đúng.

## Tạo một network policy

Label selection đóng vai trò then chốt trong việc xác định network policy áp dụng cho những Pod nào. Chúng ta đã thấy khái niệm này được áp dụng trong các ngữ cảnh khác (ví dụ: Deployment và Service). Hơn nữa, network policy định nghĩa chiều của traffic được cho phép hoặc không cho phép. Trong ngữ cảnh của network policy, traffic đi vào được gọi là *ingress*, còn traffic đi ra được gọi là *egress*. Đối với ingress và egress, bạn có thể whitelist các nguồn traffic như Pod, địa chỉ IP hoặc port.

> **Network policy không áp dụng cho Service**
>
> Trong hầu hết các trường hợp, bạn sẽ thiết lập các Service object để dồn network traffic đến các Pod dựa trên label và port selection. Network policy hoàn toàn không liên quan đến Service. Mọi rule đều dành riêng cho namespace và Pod.

Cách tạo network policy được giải thích tốt nhất bằng ví dụ. Giả sử bạn đang xử lý kịch bản sau: bạn đang chạy một Pod expose một API cho các consumer khác. Ví dụ, một Pod xử lý thanh toán cho các ứng dụng khác. Công ty bạn đang làm việc đang chuyển đổi các ứng dụng từ một hệ thống xử lý thanh toán cũ sang một hệ thống mới. Do đó, bạn chỉ muốn cho phép truy cập từ những ứng dụng có khả năng giao tiếp đúng với nó. Hiện tại, bạn có hai consumer—một cửa hàng tạp hóa và một quán cà phê—mỗi bên chạy ứng dụng của mình trong một Pod riêng. Quán cà phê đã sẵn sàng sử dụng API của hệ thống xử lý thanh toán, nhưng cửa hàng tạp hóa thì chưa. Hình 23-2 thể hiện các Pod và các label được gán cho chúng.

![Hình 23-2. Giới hạn traffic đi đến và đi từ một Pod](images/23-network-policies/fig-02.png)

*Hình 23-2. Giới hạn traffic đi đến và đi từ một Pod*

Trước khi tạo network policy, chúng ta sẽ dựng các Pod để mô phỏng kịch bản:

```bash
$ kubectl run grocery-store --image=nginx:1.25.3-alpine \
  -l app=grocery-store,role=backend --port 80
pod/grocery-store created
$ kubectl run payment-processor --image=nginx:1.25.3-alpine \
  -l app=payment-processor,role=api --port 80
pod/payment-processor created
$ kubectl run coffee-shop --image=nginx:1.25.3-alpine \
  -l app=coffee-shop,role=backend --port 80
```

Với hành vi mặc định của Kubernetes là cho phép giao tiếp Pod-to-Pod không giới hạn, ba Pod này sẽ có thể giao tiếp với nhau. Các lệnh sau xác minh hành vi đó. Pod cửa hàng tạp hóa và Pod quán cà phê thực hiện lệnh gọi `wget` đến địa chỉ IP của Pod xử lý thanh toán:

```text
$ kubectl get pod payment-processor --template '{{.status.podIP}}'
10.244.0.136
$ kubectl exec grocery-store -it -- wget --spider --timeout=1 10.244.0.136
Connecting to 10.244.0.136 (10.244.0.136:80)
remote file exists
$ kubectl exec coffee-shop -it -- wget --spider --timeout=1 10.244.0.136
Connecting to 10.244.0.136 (10.244.0.136:80)
remote file exists
```

Bạn không thể tạo một network policy mới bằng lệnh imperative `create`. Thay vào đó, bạn sẽ phải dùng cách tiếp cận declarative. YAML manifest trong Ví dụ 23-1, được lưu trong file *networkpolicy-api-allow.yaml*, thể hiện một network policy cho kịch bản đã mô tả ở trên.

**Ví dụ 23-1. Khai báo một NetworkPolicy bằng YAML**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-allow
spec:
  podSelector:
    matchLabels:
      app: payment-processor
      role: api
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: coffee-shop
```

❶ Chọn Pod mà policy sẽ áp dụng thông qua label selection.

❷ Cho phép traffic đi vào từ Pod có label phù hợp trong cùng namespace.

Một network policy định nghĩa một vài thuộc tính quan trọng, cùng nhau tạo thành tập rule của nó. Bảng 23-1 thể hiện các thuộc tính ở cấp spec.

**Bảng 23-1. Các thuộc tính spec của một network policy**

| Thuộc tính | Mô tả |
|---|---|
| `podSelector` | Chọn các Pod trong namespace mà network policy sẽ áp dụng. |
| `policyTypes` | Định nghĩa loại traffic (tức là ingress và/hoặc egress) mà network policy áp dụng. |
| `ingress` | Liệt kê các rule cho traffic đi vào. Mỗi rule có thể định nghĩa các phần `from` và `ports`. |
| `egress` | Liệt kê các rule cho traffic đi ra. Mỗi rule có thể định nghĩa các phần `to` và `ports`. |

Bạn có thể chỉ định các rule ingress và egress một cách độc lập bằng `spec.ingress.from[]` và `spec.egress.to[]`. Mỗi rule bao gồm một Pod selector, một namespace selector tùy chọn, hoặc kết hợp cả hai. Bảng 23-2 liệt kê các thuộc tính liên quan cho các selector `to` và `from`.

**Bảng 23-2. Các thuộc tính của selector to và from trong network policy**

| Thuộc tính | Mô tả |
|---|---|
| `podSelector` | Chọn các Pod theo (các) label trong cùng namespace với network policy, các Pod này được cho phép làm nguồn ingress hoặc đích egress. |
| `namespaceSelector` | Chọn các namespace theo (các) label, trong đó tất cả các Pod được cho phép làm nguồn ingress hoặc đích egress. |
| `namespaceSelector` và `podSelector` | Chọn các Pod theo (các) label bên trong các namespace được chọn theo (các) label. |

Hãy xem tác dụng của network policy trong thực tế. Tạo network policy object từ manifest:

```bash
$ kubectl apply -f networkpolicy-api-allow.yaml
networkpolicy.networking.k8s.io/api-allow created
```

Network policy ngăn việc gọi đến hệ thống xử lý thanh toán từ Pod cửa hàng tạp hóa. Việc truy cập hệ thống xử lý thanh toán từ Pod quán cà phê hoạt động hoàn hảo, vì Pod selector của network policy khớp với label `app=coffee-shop` được gán cho Pod:

```text
kubectl exec grocery-store -it -- wget --spider --timeout=1 10.244.0.136
Connecting to 10.244.0.136 (10.244.0.136:80)
wget: download timed out
command terminated with exit code 1
$ kubectl exec coffee-shop -it -- wget --spider --timeout=1 10.244.0.136
Connecting to 10.244.0.136 (10.244.0.136:80)
remote file exists
```

Là một developer, bạn có thể phải làm việc với những network policy do các thành viên khác trong nhóm hoặc quản trị viên thiết lập cho bạn. Bạn cần biết các lệnh `kubectl` để liệt kê và kiểm tra các network policy object nhằm hiểu tác động của chúng lên network traffic theo từng chiều giữa các microservice.

## Liệt kê network policy

Việc liệt kê network policy hoạt động giống như với bất kỳ primitive Kubernetes nào khác. Sử dụng lệnh `get` kết hợp với loại resource `networkpolicy`, hoặc dạng viết tắt của nó, `netpol`. Đối với network policy ở trên, bạn sẽ thấy một bảng hiển thị tên và Pod selector:

```text
$ kubectl get networkpolicy api-allow
NAME         POD-SELECTOR                                  AGE
api-allow    app=payment-processor,role=api                83m
```

Thật đáng tiếc là output của lệnh không cung cấp nhiều thông tin về các rule ingress và egress. Để lấy thêm thông tin, bạn phải đi sâu vào chi tiết.

## Hiển thị chi tiết network policy

Bạn có thể kiểm tra chi tiết của một network policy bằng lệnh `describe`. Output hiển thị tất cả các thông tin quan trọng: Pod selector, cùng các rule ingress và egress:

```text
$ kubectl describe networkpolicy api-allow
Name:         api-allow
Namespace:    default
Created on:    2024-01-10 09:06:59 -0700 MST
Labels:        <none>
Annotations: <none>
Spec:
  PodSelector:      app=payment-processor,role=api
  Allowing ingress traffic:
    To Port: <any> (traffic allowed to all ports)
    From:
      PodSelector: app=coffee-shop
  Not affecting egress traffic
  Policy Types: Ingress
```

Chi tiết của network policy không cho thấy một bức tranh rõ ràng về những Pod đã được chọn dựa trên các rule của nó. Bạn có thể tạo các Pod khớp và không khớp với các rule để xác minh hành vi mong muốn của network policy.

> **Trực quan hóa network policy**
>
> Việc định nghĩa đúng các rule của network policy có thể khá thử thách. Trang networkpolicy.io cung cấp một trình soạn thảo trực quan cho network policy, hiển thị biểu diễn đồ họa ngay trong trình duyệt.

Như đã giải thích trước đó, mọi Pod đều có thể giao tiếp với các Pod khác chạy trên bất kỳ node nào của cluster, điều này tiềm ẩn rủi ro bảo mật. Về lý thuyết, một kẻ tấn công giành được quyền truy cập vào một Pod có thể cố gắng xâm nhập một Pod khác bằng cách giao tiếp với nó qua địa chỉ IP ảo của nó.

## Áp dụng network policy mặc định

Nguyên tắc đặc quyền tối thiểu (principle of least privilege) là một khái niệm bảo mật nền tảng, và rất được khuyến nghị khi hạn chế network traffic Pod-to-Pod trong Kubernetes. Ý tưởng là ban đầu chặn toàn bộ traffic, sau đó mở có chọn lọc chỉ những kết nối cần thiết dựa trên kiến trúc và yêu cầu giao tiếp của ứng dụng.

Bạn có thể khóa chặt giao tiếp Pod-to-Pod với sự trợ giúp của một network policy mặc định. Network policy mặc định là các policy tùy chỉnh do quản trị viên thiết lập để áp đặt các mô hình giao tiếp hạn chế theo mặc định.

Để minh họa chức năng của một network policy mặc định như vậy, chúng ta sẽ thiết lập hai Pod trong namespace `internal-tools`. Bên trong namespace này, tất cả các Pod sẽ có thể giao tiếp với nhau:

```bash
$ kubectl create namespace internal-tools
namespace/internal-tools created
$ kubectl run metrics-api --image=nginx:1.25.3-alpine --port=80 \
  -l app=api -n internal-tools
pod/metrics-api created
$ kubectl run metrics-consumer --image=nginx:1.25.3-alpine --port=80 \
  -l app=consumer -n internal-tools
pod/metrics-consumer created
```

Hãy tạo một network policy mặc định chặn toàn bộ network traffic ingress và egress trong namespace. Chúng ta sẽ lưu network policy vào file *networkpolicy-deny-all.yaml*.

**Ví dụ 23-2. Chặn toàn bộ traffic bằng policy mặc định**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: internal-tools
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress
```

❶ Cặp dấu ngoặc nhọn cho `spec.podSelector` có nghĩa là "áp dụng cho tất cả các Pod trong namespace".

❷ Định nghĩa các loại traffic mà rule sẽ áp dụng, trong trường hợp này là traffic ingress và egress.

Tạo network policy từ manifest:

```bash
$ kubectl apply -f networkpolicy-deny-all.yaml
networkpolicy.networking.k8s.io/default-deny-all created
```

Network policy ngăn mọi giao tiếp mạng giữa các Pod trong namespace `internal-tools`, như thể hiện ở đây:

```text
$ kubectl get pod metrics-api --template '{{.status.podIP}}' -n internal-tools
10.244.0.182
$ kubectl exec metrics-consumer -it -n internal-tools \
  -- wget --spider --timeout=1 10.244.0.182
Connecting to 10.244.0.182 (10.244.0.182:80)
wget: download timed out
command terminated with exit code 1
$ kubectl get pod metrics-consumer --template '{{.status.podIP}}' \
  -n internal-tools
10.244.0.70
$ kubectl exec metrics-api -it -n internal-tools \
  -- wget --spider --timeout=1 10.244.0.70
Connecting to 10.244.0.70 (10.244.0.70:80)
wget: download timed out
command terminated with exit code 1
```

Với các ràng buộc deny mặc định đó, bạn có thể định nghĩa các rule chi tiết hơn và nới lỏng dần các hạn chế. Network policy mang tính cộng dồn (additive). Thông lệ phổ biến lúc này là thiết lập thêm các network policy để mở traffic theo từng chiều, nhưng chỉ những traffic thực sự cần thiết.

## Hạn chế truy cập đến các port cụ thể

Kiểm soát truy cập ở cấp port là một khía cạnh then chốt của bảo mật mạng trong Kubernetes. Nếu không được network policy định nghĩa rõ ràng, tất cả các port đều có thể truy cập được, điều này có thể gây ra rủi ro bảo mật. Ví dụ, nếu bạn có một ứng dụng chạy trong Pod expose port 80 ra bên ngoài, việc để tất cả các port khác mở sẽ mở rộng attack vector một cách không cần thiết. Các port rule có thể được chỉ định cho ingress và egress như một phần của network policy. Định nghĩa network policy trong Ví dụ 23-3 cho phép truy cập trên port 80.

**Ví dụ 23-3. Định nghĩa một network policy cho phép truy cập ingress trên port 8080**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: port-allow
  namespace: internal-tools
spec:
  podSelector:
    matchLabels:
      app: api
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: consumer
    ports:
    - protocol: TCP
      port: 80
```

❶ Chỉ cho phép traffic đi vào trên port 80.

Khi định nghĩa network policy, chỉ cho phép những port cần thiết để hiện thực các nhu cầu kiến trúc của bạn. Tất cả các port khác nên được khóa lại.

## Tóm tắt

Giao tiếp bên trong Pod (intra-Pod), hay giao tiếp giữa hai container của cùng một Pod, hoàn toàn không bị hạn chế trong Kubernetes. Network policy thiết lập các rule để kiểm soát network traffic đi từ hoặc đi đến một Pod. Bạn có thể coi network policy như các firewall rule dành cho Pod. Best practice là bắt đầu với một rule "chặn toàn bộ traffic" (deny all traffic) để giảm thiểu attack vector.

Từ đó, bạn có thể mở quyền truy cập khi cần. Việc tìm hiểu những chi tiết phức tạp của network policy đòi hỏi một chút thực hành, vì không dễ thấy ngay liệu các rule có hoạt động như mong đợi hay không.

## Những điểm cốt yếu cho kỳ thi

**Hiểu mục đích và tác động của network policy**

Theo mặc định, giao tiếp Pod-to-Pod không bị hạn chế. Hãy khởi tạo một rule deny mặc định để hạn chế network traffic Pod-to-Pod theo nguyên tắc đặc quyền tối thiểu. Thuộc tính `spec.podSelector` của một network policy chọn các Pod đích mà rule áp dụng dựa trên label selection. Các rule ingress và egress định nghĩa Pod, namespace, địa chỉ IP và port để cho phép traffic đi vào và đi ra.

**Biết cách hiện thực nguyên tắc đặc quyền tối thiểu**

Các network policy có thể được tổng hợp lại với nhau. Một rule deny mặc định có thể chặn traffic ingress và/hoặc egress. Một network policy bổ sung có thể mở các rule đó bằng một định nghĩa chi tiết hơn.

**Tìm hiểu các kịch bản network policy phổ biến**

Để tìm hiểu các kịch bản phổ biến, hãy xem GitHub repository có tên "Kubernetes Network Policy Recipes". Repository này đi kèm biểu diễn trực quan cho từng kịch bản và hướng dẫn bạn qua các bước để thiết lập network policy cùng các Pod liên quan. Đây là một tài nguyên thực hành tuyệt vời.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Bạn được giao nhiệm vụ thiết lập một network policy cho một application stack hiện có, bao gồm một Pod frontend trong namespace `end-user` và một Pod backend trong namespace `internal`.

   Di chuyển đến thư mục *app-a/ch23/app-stack* của GitHub repository bmuschko/ckad-study-guide đã checkout. Tạo các object từ YAML manifest *setup.yaml*. Kiểm tra các object trong cả hai namespace.

   Tạo một network policy có tên `app-stack` trong namespace `end-user`. Chỉ cho phép traffic egress từ Pod frontend đến Pod backend. Pod backend chỉ được phép truy cập trên port 80.

2. Di chuyển đến thư mục *app-a/ch23/troubleshooting* của GitHub repository bmuschko/ckad-study-guide đã checkout. Tạo các object từ YAML manifest *setup.yaml*. Kiểm tra các object trong namespace `k1` và `k2`.

   Xác định địa chỉ IP ảo của Pod `nginx` trong namespace `k2`.

   Thử thực hiện một lệnh gọi `wget` trên port 80 từ Pod `busybox` trong namespace `k1` đến Pod `nginx` trong namespace `k2`. Lệnh gọi sẽ thất bại với thiết lập hiện tại.

   Tạo một network policy cho phép tất cả các Pod trong namespace `k1` thực hiện các lệnh gọi ingress đến Pod `nginx` trong namespace `k2`. Các Pod trong tất cả các namespace khác phải bị chặn thực hiện lệnh gọi ingress đến các Pod trong namespace `k2`.

   Xác minh rằng kết nối mạng có thể được thiết lập.

> **Thực hành thi tương tác**
>
> Hãy có thêm trải nghiệm thực hành và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đề cập đến nội dung của chương này:
>
> - Restricting Access to and from a Pod with Network Policies
