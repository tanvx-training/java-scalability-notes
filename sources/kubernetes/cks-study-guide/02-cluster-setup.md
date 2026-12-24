# Chương 2. Cluster Setup

Domain đầu tiên của kỳ thi đề cập đến các vấn đề liên quan đến việc thiết lập và cấu hình cluster Kubernetes. Trong chương này, chúng ta sẽ chỉ đi sâu vào các khía cạnh đặc thù về bảo mật, chứ không bàn đến những trách nhiệm thông thường của một quản trị viên Kubernetes.

Ở mức tổng quan, chương này đề cập đến các khái niệm sau:

- Sử dụng network policy để hạn chế giao tiếp giữa các Pod (Pod-to-Pod)
- Chạy công cụ CIS benchmark để xác định các rủi ro bảo mật của các thành phần cluster
- Thiết lập một đối tượng Ingress có hỗ trợ TLS
- Bảo vệ các node port, API endpoint và quyền truy cập GUI
- Kiểm tra các platform binary dựa trên checksum của chúng

## Sử dụng network policy để hạn chế giao tiếp Pod-to-Pod

Để một kiến trúc microservice hoạt động được trong Kubernetes, một Pod cần có khả năng kết nối tới một Pod khác đang chạy trên cùng node hoặc trên node khác mà không cần Network Address Translation (NAT). Kubernetes gán cho mỗi Pod một địa chỉ IP duy nhất ngay khi tạo, lấy từ dải Pod CIDR của node chứa nó. Địa chỉ IP này mang tính tạm thời (ephemeral) nên không thể coi là ổn định theo thời gian. Mỗi lần Pod khởi động lại, nó sẽ được cấp một địa chỉ IP mới. Bạn nên dùng giao tiếp Pod-to-Service thay vì giao tiếp Pod-to-Pod để có thể dựa vào một giao diện mạng nhất quán.

Địa chỉ IP được gán cho một Pod là duy nhất trên toàn bộ các node và namespace. Điều này đạt được bằng cách gán cho mỗi node một subnet riêng khi đăng ký node đó. Khi tạo một Pod mới trên một node, địa chỉ IP được cấp từ subnet đã gán. Việc này do plugin Container Network Interface (CNI) đảm nhiệm. Nhờ đó, các Pod trên một node có thể giao tiếp với tất cả các Pod khác đang chạy trên bất kỳ node nào khác của cluster.

Network policy hoạt động tương tự các rule của firewall, nhưng dành cho giao tiếp Pod-to-Pod. Các rule có thể bao gồm hướng của lưu lượng mạng (ingress và/hoặc egress) cho một hoặc nhiều Pod trong một namespace hoặc giữa các namespace khác nhau, cũng như các port mục tiêu. Để tìm hiểu sâu về những kiến thức cơ bản của network policy, hãy tham khảo cuốn sách *Certified Kubernetes Application Developer (CKAD) Study Guide* (O'Reilly) hoặc tài liệu Kubernetes. Kỳ thi CKS chủ yếu tập trung vào việc hạn chế truy cập ở cấp cluster bằng network policy.

Việc định nghĩa chính xác các rule của network policy có thể khá khó. Trang networkpolicy.io cung cấp một trình soạn thảo trực quan cho network policy, hiển thị biểu diễn đồ họa ngay trong trình duyệt.

### Kịch bản: Kẻ tấn công giành được quyền truy cập vào một Pod

Giả sử bạn đang làm việc cho một công ty vận hành một cluster Kubernetes có ba worker node. Worker node 1 hiện đang chạy hai Pod thuộc một kiến trúc microservices. Với hành vi mặc định của Kubernetes đối với giao tiếp mạng Pod-to-Pod, Pod 1 có thể nói chuyện với Pod 2 không bị hạn chế và ngược lại.

Như bạn thấy trong Hình 2-1, một kẻ tấn công đã giành được quyền truy cập vào Pod 1. Nếu không định nghĩa network policy, kẻ tấn công chỉ việc nói chuyện với Pod 2 và gây thêm thiệt hại. Lỗ hổng này không chỉ giới hạn trong một namespace. Pod 3 và Pod 4 cũng có thể bị truy cập và xâm phạm.

![Hình 2-1. Kẻ tấn công giành được quyền truy cập vào Pod 1 có quyền truy cập mạng tới các Pod khác](images/02-cluster-setup/fig-01.png)

*Hình 2-1. Kẻ tấn công giành được quyền truy cập vào Pod 1 có quyền truy cập mạng tới các Pod khác*

### Quan sát hành vi mặc định

Chúng ta sẽ thiết lập ba Pod để minh họa trong thực tế việc giao tiếp mạng Pod-to-Pod không bị hạn chế. Như bạn thấy trong Ví dụ 2-1, YAML manifest định nghĩa các Pod tên `backend` và `frontend` trong namespace `g04`. Pod `other` nằm trong namespace `default`. Hãy chú ý đến việc gán label cho namespace và các Pod. Chúng ta sẽ tham chiếu đến chúng ở phần sau của chương này khi định nghĩa network policy.

**Ví dụ 2-1. YAML manifest cho ba Pod trong các namespace khác nhau**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  labels:
    app: orion
  name: g04
---
apiVersion: v1
kind: Pod
metadata:
  labels:
    tier: backend
  name: backend
  namespace: g04
spec:
  containers:
  - image: bmuschko/nodejs-hello-world:1.0.0
    name: hello
    ports:
    - containerPort: 3000
  restartPolicy: Never
---
apiVersion: v1
kind: Pod
metadata:
  labels:
    tier: frontend
  name: frontend
  namespace: g04
spec:
  containers:
  - image: alpine
    name: frontend
    args:
    - /bin/sh
    - -c
    - while true; do sleep 5; done;
  restartPolicy: Never
---
apiVersion: v1
kind: Pod
metadata:
  labels:
    tier: outside
  name: other
spec:
  containers:
  - image: alpine
    name: other
    args:
    - /bin/sh
    - -c
    - while true; do sleep 5; done;
  restartPolicy: Never
```

Bắt đầu bằng cách tạo các đối tượng từ YAML manifest có sẵn bằng lệnh khai báo (declarative) `kubectl apply`:

```bash
$ kubectl apply -f setup.yaml
namespace/g04 created
pod/backend created
pod/frontend created
pod/other created
```

Hãy xác minh rằng namespace `g04` đang chạy đúng các Pod. Dùng tùy chọn CLI `-o wide` để xác định các địa chỉ IP ảo được gán cho các Pod. Pod `backend` dùng địa chỉ IP 10.0.0.43, còn Pod `frontend` dùng địa chỉ IP 10.0.0.193:

```bash
$ kubectl get pods -n g04 -o wide
NAME       READY   STATUS    RESTARTS   AGE   IP           NODE     \
  NOMINATED NODE   READINESS GATES
backend    1/1     Running   0          15s   10.0.0.43    minikube \
  <none>           <none>
frontend   1/1     Running   0          15s   10.0.0.193   minikube \
  <none>           <none>
```

Namespace `default` chứa một Pod duy nhất:

```bash
$ kubectl get pods
NAME    READY   STATUS    RESTARTS   AGE
other   1/1     Running   0          4h45m
```

Pod `frontend` có thể nói chuyện với Pod `backend` vì chưa có hạn chế giao tiếp nào được áp đặt:

```bash
$ kubectl exec frontend -it -n g04 -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
remote file exists
/ # exit
```

Pod `other` nằm trong namespace `default` có thể giao tiếp với Pod `backend` mà không gặp vấn đề gì:

```bash
$ kubectl exec other -it -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
remote file exists
/ # exit
```

Trong phần tiếp theo, chúng ta sẽ bàn về việc hạn chế giao tiếp mạng Pod-to-Pod ở mức tối đa nhờ các rule network policy deny-all. Sau đó chúng ta sẽ chỉ mở giao tiếp ingress và/hoặc egress cho đúng loại giao tiếp mạng cần thiết để kiến trúc microservices hoạt động đúng.

### Từ chối lưu lượng mạng theo hướng

Cách tốt nhất để hạn chế lưu lượng mạng Pod-to-Pod là áp dụng nguyên tắc đặc quyền tối thiểu (least privilege). Đặc quyền tối thiểu nghĩa là các Pod nên giao tiếp với đặc quyền thấp nhất đối với giao tiếp mạng. Thông thường, bạn bắt đầu bằng cách cấm lưu lượng theo mọi hướng, sau đó mở những lưu lượng mà kiến trúc ứng dụng cần.

Tài liệu Kubernetes cung cấp một vài ví dụ YAML manifest hữu ích. Ví dụ 2-2 cho thấy một network policy từ chối lưu lượng ingress tới tất cả các Pod trong namespace `g04`.

**Ví dụ 2-2. Network policy deny-all ingress mặc định**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: g04
spec:
  podSelector: {}
  policyTypes:
  - Ingress
```

Việc chọn tất cả các Pod được biểu thị bằng giá trị `{}` gán cho thuộc tính `spec.podSelector`. Giá trị của thuộc tính `spec.policyTypes` định nghĩa hướng lưu lượng bị từ chối. Với lưu lượng đi vào, bạn có thể thêm `Ingress` vào mảng. Lưu lượng đi ra có thể được chỉ định bằng giá trị `Egress`. Trong ví dụ cụ thể này, chúng ta cấm toàn bộ lưu lượng ingress. Lưu lượng egress vẫn được phép.

Nội dung của network policy "deny-all" đã được lưu trong file `deny-all-ingress-network-policy.yaml`. Lệnh sau tạo đối tượng từ file:

```bash
$ kubectl apply -f deny-all-ingress-network-policy.yaml
networkpolicy.networking.k8s.io/default-deny-ingress created
```

Hãy xem điều này đã thay đổi hành vi runtime của giao tiếp mạng Pod-to-Pod như thế nào. Pod `frontend` không còn nói chuyện được với Pod `backend` nữa, như quan sát được khi chạy lại đúng lệnh `wget` đã dùng trước đó. Lời gọi mạng bị timeout sau một giây, theo tùy chọn CLI `--timeout`:

```bash
$ kubectl exec frontend -it -n g04 -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
wget: download timed out
/ # exit
```

Hơn nữa, các Pod đang chạy trong namespace khác cũng không còn kết nối được tới Pod `backend`. Lệnh `wget` sau thực hiện một lời gọi từ Pod `other` đang chạy trong namespace `default` tới địa chỉ IP của Pod `backend`:

```bash
$ kubectl exec other -it -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
wget: download timed out
```

Lời gọi này cũng bị timeout.

### Cho phép lưu lượng đi vào một cách chi tiết

Network policy có tính cộng dồn (additive). Để cấp thêm quyền cho giao tiếp mạng, bạn chỉ cần tạo thêm một network policy khác với các rule chi tiết hơn. Giả sử chúng ta muốn cho phép lưu lượng ingress tới Pod `backend` chỉ từ Pod `frontend` nằm trong cùng namespace. Lưu lượng ingress từ tất cả các Pod khác phải bị từ chối, bất kể chúng đang chạy trong namespace nào.

Network policy dựa rất nhiều vào việc chọn theo label để định nghĩa rule. Hãy xác định các label của namespace `g04` và của các đối tượng Pod đang chạy trong namespace đó để chúng ta có thể dùng chúng trong network policy:

```bash
$ kubectl get ns g04 --show-labels
NAME   STATUS   AGE   LABELS
g04    Active   12m   app=orion,kubernetes.io/metadata.name=g04
$ kubectl get pods -n g04 --show-labels
NAME       READY   STATUS    RESTARTS   AGE     LABELS
backend    1/1     Running   0          9m46s   tier=backend
frontend   1/1     Running   0          9m46s   tier=frontend
```

Việc gán label cho namespace `g04` bao gồm cặp key-value `app=orion`. Tập label của Pod `backend` bao gồm cặp key-value `tier=backend`, còn Pod `frontend` có cặp key-value `tier=frontend`.

Hãy tạo một network policy mới cho phép Pod `frontend` nói chuyện với Pod `backend` chỉ trên port 3000. Không giao tiếp nào khác được phép. YAML manifest trong Ví dụ 2-3 cho thấy định nghĩa đầy đủ của network policy.

**Ví dụ 2-3. Network policy cho phép lưu lượng ingress**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: backend-ingress
  namespace: g04
spec:
  podSelector:
    matchLabels:
      tier: backend
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          app: orion
      podSelector:
        matchLabels:
          tier: frontend
    ports:
    - protocol: TCP
      port: 3000
```

Định nghĩa của network policy đã được lưu trong file `backend-ingress-network-policy.yaml`. Tạo đối tượng từ file:

```bash
$ kubectl apply -f backend-ingress-network-policy.yaml
networkpolicy.networking.k8s.io/backend-ingress created
```

Giờ đây Pod `frontend` đã có thể nói chuyện với Pod `backend`:

```bash
$ kubectl exec frontend -it -n g04 -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
remote file exists
/ # exit
```

Các Pod chạy bên ngoài namespace `g04` vẫn không thể kết nối tới Pod `backend`. Lệnh `wget` bị timeout:

```bash
$ kubectl exec other -it -- /bin/sh
/ # wget --spider --timeout=1 10.0.0.43:3000
Connecting to 10.0.0.43:3000 (10.0.0.43:3000)
wget: download timed out
```

## Áp dụng best practice bảo mật cho các thành phần Kubernetes

Việc quản lý một cluster Kubernetes on-premises cho bạn toàn quyền kiểm soát các tùy chọn cấu hình áp dụng cho các thành phần cluster, chẳng hạn API server, etcd, kubelet và các thành phần khác. Không hiếm trường hợp người ta đơn giản dùng luôn các thiết lập cấu hình mặc định mà `kubeadm` sử dụng khi tạo các node của cluster. Một số thiết lập mặc định đó có thể khiến các thành phần cluster phơi ra những cơ hội tấn công không cần thiết.

Gia cố (harden) các biện pháp bảo mật của cluster là một hoạt động tối quan trọng đối với bất kỳ quản trị viên Kubernetes nào muốn giảm thiểu các vector tấn công. Bạn có thể thực hiện việc này thủ công nếu nắm được các best practice, hoặc dùng một quy trình tự động.

Center for Internet Security (CIS) là một tổ chức phi lợi nhuận công bố các best practice về an ninh mạng. Một phần trong danh mục best practice của họ là Kubernetes CIS Benchmark, một bộ danh mục các best practice cho môi trường Kubernetes. Bạn sẽ tìm thấy danh sách chi tiết các thiết lập bảo mật được khuyến nghị cho các thành phần cluster trên trang web của họ.

> **CIS benchmarking cho các môi trường Kubernetes của cloud provider**
>
> Kubernetes CIS Benchmark hướng tới các bản cài đặt Kubernetes tự quản lý. Các môi trường Kubernetes của cloud provider, chẳng hạn Amazon Elastic Kubernetes Service (EKS) và Google Kubernetes Engine (GKE), cung cấp một control plane được quản lý, kèm theo các công cụ dòng lệnh riêng của họ. Vì vậy, các khuyến nghị bảo mật của Kubernetes CIS Benchmark có thể kém phù hợp hơn. Một số công cụ, như kube-bench được bàn tiếp theo đây, cung cấp các kiểm tra xác minh dành riêng cho cloud provider.

### Sử dụng kube-bench

Bạn có thể dùng công cụ kube-bench để tự động kiểm tra các thành phần của cluster Kubernetes theo các best practice của CIS Benchmark. Kube-bench có thể được thực thi theo nhiều cách. Ví dụ, bạn có thể cài nó dưới dạng binary dành riêng cho nền tảng ở định dạng file RPM hoặc Debian. Cách tiện lợi và trực tiếp nhất để chạy quy trình xác minh là chạy kube-bench trong một Pod ngay trên cluster Kubernetes. Để làm vậy, hãy tạo một đối tượng Job nhờ một YAML manifest được lưu trong GitHub repository của công cụ.

Bắt đầu bằng cách tạo Job từ file `job-master.yaml`, hoặc `job-node.yaml`, tùy bạn muốn kiểm tra control plane node hay worker node. Lệnh sau chạy các kiểm tra xác minh đối với control plane node:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job-master.yaml
job.batch/kube-bench-master created
```

Khi Job được thực thi, Pod tương ứng chạy quy trình xác minh có thể được nhận diện bằng tên của nó trong namespace `default`. Tên Pod bắt đầu bằng tiền tố `kube-bench`, sau đó được nối thêm loại node và một chuỗi hash ở cuối. Output sau dùng Pod có tên `kube-bench-master-8f6qh`:

```bash
$ kubectl get pods
NAME                      READY   STATUS      RESTARTS   AGE
kube-bench-master-8f6qh   0/1     Completed   0          45s
```

Chờ cho đến khi Pod chuyển sang trạng thái "Completed" để chắc chắn rằng mọi kiểm tra xác minh đã hoàn tất. Bạn có thể xem kết quả benchmark bằng cách xuất log của Pod:

```bash
$ kubectl logs kube-bench-master-8f6qh
```

Đôi khi, ghi kết quả xác minh ra file sẽ tiện hơn. Bạn có thể chuyển hướng output của lệnh `kubectl logs` vào một file, ví dụ bằng lệnh `kubectl logs kube-bench-master-8f6qh > control-plane-kube-bench-results.txt`.

### Kết quả xác minh của kube-bench

Kết quả xác minh được tạo ra có thể dài và chi tiết, nhưng nó gồm các thành phần chính sau: loại node được kiểm tra, các thành phần được kiểm tra, danh sách các kiểm tra đạt, danh sách các kiểm tra không đạt, danh sách các cảnh báo và một bản tóm tắt tổng quan:

```text
[INFO] 1 Control Plane Security Configuration ❶
[INFO] 1.1 Control Plane Node Configuration Files
[PASS] 1.1.1 Ensure that the API server pod specification file permissions
set to 644 or more restrictive (Automated) ❷
...
[INFO] 1.2 API Server
[WARN] 1.2.1 Ensure that the --anonymous-auth argument is set to false \
(Manual) ❸
...
[FAIL] 1.2.6 Ensure that the --kubelet-certificate-authority argument is se
as appropriate (Automated) ❹

== Remediations master ==
...
1.2.1 Edit the API server pod specification file /etc/kubernetes/manifests/
kube-apiserver.yaml on the control plane node and set the below parameter.
--anonymous-auth=false
...
1.2.6 Follow the Kubernetes documentation and setup the TLS connection betw
the apiserver and kubelets. Then, edit the API server pod specification fil
/etc/kubernetes/manifests/kube-apiserver.yaml on the control plane node and
set the --kubelet-certificate-authority parameter to the path to the cert \
file for the certificate authority. ❺
--kubelet-certificate-authority=<ca-string> ❺

...
== Summary total == ❻
42 checks PASS
9 checks FAIL
11 checks WARN
0 checks INFO
```

❶ Node được kiểm tra, trong trường hợp này là control plane node.

❷ Một kiểm tra đạt. Ở đây là quyền của file cấu hình API server.

❸ Một thông báo cảnh báo nhắc bạn kiểm tra thủ công giá trị của một đối số được truyền cho file thực thi của API server.

❹ Một kiểm tra không đạt. Ví dụ, flag `--kubelet-certificate-authority` cần được thiết lập cho file thực thi của API server.

❺ Hành động khắc phục cần thực hiện để sửa một vấn đề. Số hiệu, ví dụ 1.2.1, của lỗi hoặc cảnh báo tương ứng với số hiệu được gán cho hành động khắc phục.

❻ Bản tóm tắt tất cả các kiểm tra đạt và không đạt, cùng các thông báo cảnh báo và thông tin.

### Sửa các vấn đề bảo mật được phát hiện

Danh sách các cảnh báo và lỗi được báo cáo lúc đầu có thể hơi choáng ngợp. Hãy nhớ rằng bạn không cần sửa tất cả cùng một lúc. Một số kiểm tra chỉ là hướng dẫn hoặc lời nhắc xác minh giá trị đã gán cho một cấu hình. Các bước sau sẽ hướng dẫn bạn qua quy trình loại bỏ một thông báo cảnh báo.

Các file cấu hình của những thành phần control plane nằm trong thư mục `/etc/kubernetes/manifests` trên hệ thống host của control plane node. Giả sử bạn muốn sửa cảnh báo 1.2.12 do kube-bench báo cáo:

```text
[INFO] 1.2 API Server
...
[WARN] 1.2.12 Ensure that the admission control plugin AlwaysPullImages is
set (Manual)

== Remediations master ==
...
1.2.12 Edit the API server pod specification file /etc/kubernetes/manifests
kube-apiserver.yaml
on the control plane node and set the --enable-admission-plugins parameter
to include AlwaysPullImages.
--enable-admission-plugins=...,AlwaysPullImages,...
```

Theo đề xuất của hành động khắc phục, bạn cần chỉnh sửa file cấu hình của API server và thêm giá trị `AlwaysPullImages` vào danh sách admission plugin. Hãy chỉnh sửa file `kube-apiserver.yaml`:

```bash
$ sudo vim /etc/kubernetes/manifests/kube-apiserver.yaml
```

Sau khi nối thêm giá trị `AlwaysPullImages` vào đối số `--enable-admission-plugins`, kết quả có thể trông như sau:

```yaml
apiVersion: v1
kind: Pod
metadata:
  annotations:
    kubeadm.kubernetes.io/kube-apiserver.advertise-address.endpoint: \
    192.168.56.10:6443
  creationTimestamp: null
  labels:
    component: kube-apiserver
    tier: control-plane
  name: kube-apiserver
  namespace: kube-system
spec:
  containers:
  - command:
    - kube-apiserver
    - --advertise-address=192.168.56.10
    - --allow-privileged=true
    - --authorization-mode=Node,RBAC
    - --client-ca-file=/etc/kubernetes/pki/ca.crt
    - --enable-admission-plugins=NodeRestriction,AlwaysPullImages
...
```

Lưu các thay đổi vào file. Pod chạy API server trong namespace `kube-system` sẽ tự động được khởi động lại. Quá trình khởi động có thể mất vài giây. Vì vậy, lệnh sau có thể phải chờ một lúc mới thực thi thành công:

```bash
$ kubectl get pods -n kube-system
NAME                           READY   STATUS    RESTARTS   AGE
...
kube-apiserver-control-plane   1/1     Running   0          71m
...
```

Bạn cần xóa đối tượng Job hiện có trước khi có thể xác minh kết quả đã thay đổi:

```bash
$ kubectl delete job kube-bench-master
job.batch "kube-bench-master" deleted
```

Kiểm tra xác minh 1.2.12 giờ đây báo cáo kết quả đạt:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job-master.yaml
job.batch/kube-bench-master created
$ kubectl get pods
NAME                      READY   STATUS      RESTARTS   AGE
kube-bench-master-5gjdn   0/1     Completed   0          10s
$ kubectl logs kube-bench-master-5gjdn | grep 1.2.12
[PASS] 1.2.12 Ensure that the admission control plugin AlwaysPullImages is
set (Manual)
```

## Tạo Ingress với TLS termination

Một Ingress định tuyến lưu lượng HTTP và/hoặc HTTPS từ bên ngoài cluster tới một hoặc nhiều Service dựa trên việc khớp đường dẫn ngữ cảnh (context path) của URL. Bạn có thể thấy chức năng của nó trong Hình 2-2.

![Hình 2-2. Quản lý truy cập từ bên ngoài vào các Service qua HTTP(S)](images/02-cluster-setup/fig-02.png)

*Hình 2-2. Quản lý truy cập từ bên ngoài vào các Service qua HTTP(S)*

Ingress đã được cấu hình để chấp nhận lưu lượng HTTP và HTTPS từ bên ngoài cluster. Nếu bên gọi cung cấp context path `/app` thì lưu lượng được định tuyến tới Service 1. Nếu bên gọi cung cấp context path `/api` thì lưu lượng được định tuyến tới Service 2. Điều quan trọng cần chỉ ra là giao tiếp thường dùng HTTP không mã hóa ngay sau khi đi qua Ingress.

Vì tài nguyên API Ingress là một phần của kỳ thi CKAD và CKA, chúng ta sẽ không bàn lại các kiến thức cơ bản ở đây. Để xem thảo luận chi tiết, hãy tham khảo thông tin trong *Certified Kubernetes Administrator (CKA) Study Guide* hoặc tài liệu Kubernetes.

> **Vai trò của Ingress controller**
>
> Hãy nhớ rằng Ingress không thể hoạt động nếu không có Ingress controller. Ingress controller đánh giá tập hợp các rule do một Ingress định nghĩa để quyết định việc định tuyến lưu lượng. Một ví dụ về Ingress controller cấp production là F5 NGINX Ingress Controller hoặc AKS Application Gateway Ingress Controller. Bạn có thể tìm thấy các lựa chọn khác được liệt kê trong tài liệu Kubernetes. Nếu bạn đang dùng minikube, hãy nhớ bật Ingress add-on.

Trọng tâm chính của CKS là thiết lập các đối tượng Ingress với TLS termination. Việc cấu hình Ingress cho giao tiếp HTTPS giúp bạn không phải lo bảo mật giao tiếp mạng ở cấp Service. Trong phần này của sách, bạn sẽ học cách tạo chứng chỉ (certificate) và key TLS, cách đưa certificate và key vào một đối tượng Secret kiểu TLS, và cách cấu hình một đối tượng Ingress để nó hỗ trợ giao tiếp HTTPS.

### Thiết lập backend cho Ingress

Trong ngữ cảnh của Ingress, *backend* là tổ hợp của tên Service và port. Trước khi tạo Ingress, chúng ta sẽ lo phần Service, một Deployment và các Pod chạy nginx để sau đó có thể minh họa việc định tuyến lưu lượng HTTPS tới một ứng dụng thực tế. Tất cả các đối tượng đó phải tồn tại trong namespace `t75`. Ví dụ 2-4 định nghĩa tất cả các tài nguyên đó trong một file YAML manifest duy nhất `setup.yaml` như một cách để nhanh chóng tạo backend cho Ingress.

**Ví dụ 2-4. YAML manifest để expose nginx thông qua một Service**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: t75
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment
  namespace: t75
  labels:
    app: nginx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
      - name: nginx
        image: nginx:1.14.2
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: accounting-service
  namespace: t75
spec:
  selector:
    app: nginx
  ports:
    - protocol: TCP
      port: 80
      targetPort: 80
```

Tạo các đối tượng từ file YAML bằng lệnh sau:

```bash
$ kubectl apply -f setup.yaml
namespace/t75 created
deployment.apps/nginx-deployment created
service/accounting-service created
```

Hãy nhanh chóng xác minh rằng các đối tượng đã được tạo đúng và các Pod đã chuyển sang trạng thái "Running". Khi thực thi lệnh `get all`, bạn sẽ thấy một Deployment tên `nginx-deployment` điều khiển ba replica, và một Service tên `accounting-service` thuộc kiểu `ClusterIP`:

```bash
$ kubectl get all -n t75
NAME                                    READY   STATUS    RESTARTS   AGE
pod/nginx-deployment-6595874d85-5rdrh   1/1     Running   0          108s
pod/nginx-deployment-6595874d85-jmhvh   1/1     Running   0          108s
pod/nginx-deployment-6595874d85-vtwxp   1/1     Running   0          108s

NAME                         TYPE        CLUSTER-IP      EXTERNAL-IP   PORT
  AGE
service/accounting-service   ClusterIP   10.97.101.228   <none>        80/T
  108s

NAME                               READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/nginx-deployment   3/3     3            3           108s
```

Việc gọi endpoint của Service từ một Pod khác chạy trên cùng node sẽ nhận được phản hồi thành công từ Pod nginx. Ở đây, chúng ta dùng lệnh `wget` để xác minh hành vi:

```bash
$ kubectl run tmp --image=busybox --restart=Never -it --rm \
  -- wget 10.97.101.228:80
Connecting to 10.97.101.228:80 (10.97.101.228:80)
saving to 'index.html'
index.html           100% |**|   612  0:00:00 ETA
'index.html' saved
pod "tmp" deleted
```

Khi các đối tượng đó đã sẵn sàng và hoạt động như mong đợi, giờ chúng ta có thể tập trung vào việc tạo một Ingress với TLS termination.

### Tạo chứng chỉ và key TLS

Chúng ta cần sinh một certificate và key TLS trước khi có thể tạo một Secret TLS. Để làm việc này, chúng ta sẽ dùng lệnh OpenSSL. Các file kết quả được đặt tên là `accounting.crt` và `accounting.key`:

```bash
$ openssl req -nodes -new -x509 -keyout accounting.key -out accounting.crt
  -subj "/CN=accounting.tls"
Generating a 2048 bit RSA private key
...........................+
..........................+
writing new private key to 'accounting.key'
-----
$ ls
accounting.crt accounting.key
```

Khi dùng trong môi trường production, bạn sẽ sinh một file key và dùng nó để xin certificate TLS từ một certificate authority (CA). Để biết thêm thông tin về việc tạo certificate và key TLS, hãy xem tài liệu OpenSSL.

### Tạo Secret kiểu TLS

Cách dễ nhất để tạo một Secret là nhờ một lệnh mệnh lệnh (imperative). Phương pháp tạo này không đòi hỏi bạn phải tự mã hóa base64 các giá trị certificate và key. Việc mã hóa diễn ra tự động khi đối tượng được tạo. Lệnh sau dùng tùy chọn Secret `tls` và gán tên file certificate và key bằng các tùy chọn `--cert` và `--key`:

```bash
$ kubectl create secret tls accounting-secret --cert=accounting.crt \
  --key=accounting.key -n t75
secret/accounting-secret created
```

Ví dụ 2-5 cho thấy biểu diễn YAML của một Secret TLS nếu bạn muốn tạo đối tượng theo kiểu khai báo.

**Ví dụ 2-5. Một Secret dùng kiểu `kubernetes.io/tls`**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: accounting-secret
  namespace: t75
type: kubernetes.io/tls
data:
  tls.crt: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk...
  tls.key: LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk...
```

Hãy đảm bảo gán giá trị cho các thuộc tính `tls.crt` và `tls.key` dưới dạng giá trị mã hóa base64 trên một dòng duy nhất. Để tạo giá trị mã hóa base64, bạn chỉ cần trỏ lệnh `base64` tới tên file mà bạn muốn chuyển đổi nội dung. Ví dụ sau mã hóa base64 nội dung của file `accounting.crt`:

```bash
$ base64 accounting.crt
LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tLS0tCk1JSUNyakNDQ...
```

### Tạo Ingress

Bạn có thể dùng phương pháp imperative để tạo Ingress nhờ một lệnh một dòng như trong đoạn sau. Việc soạn giá trị cho đối số `--rule` khó làm cho đúng. Nhiều khả năng bạn sẽ phải tham khảo tùy chọn `--help` của lệnh `create ingress` vì nó đòi hỏi một biểu thức cụ thể. Thông tin liên quan đến việc tạo kết nối giữa đối tượng Ingress và Secret TLS là đối số được nối thêm `tls=accounting-secret`:

```bash
$ kubectl create ingress accounting-ingress \
  --rule="accounting.internal.acme.com/*=accounting-service:80, \
  tls=accounting-secret" -n t75
ingress.networking.k8s.io/accounting-ingress created
```

Ví dụ 2-6 cho thấy biểu diễn YAML của một Ingress. Thuộc tính dùng để định nghĩa thông tin TLS là `spec.tls[]`.

**Ví dụ 2-6. YAML manifest định nghĩa một Ingress có TLS termination**

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: accounting-ingress
  namespace: t75
spec:
  tls:
  - hosts:
    - accounting.internal.acme.com
    secretName: accounting-secret
  rules:
  - host: accounting.internal.acme.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: accounting-service
            port:
              number: 80
```

Sau khi tạo đối tượng Ingress theo cách imperative hoặc declarative, bạn sẽ tìm thấy nó trong namespace `t75`. Như bạn thấy trong output sau, port 443 được liệt kê ở cột "PORT", cho biết TLS termination đã được bật:

```bash
$ kubectl get ingress -n t75
NAME                 CLASS   HOSTS                          ADDRESS       \
  PORTS     AGE
accounting-ingress   nginx   accounting.internal.acme.com   192.168.64.91 \
  80, 443   55s
```

Mô tả (describe) đối tượng Ingress cho thấy backend đã được ánh xạ tới đường dẫn `/` và sẽ định tuyến lưu lượng tới Pod thông qua Service tên `accounting-service`:

```bash
$ kubectl describe ingress accounting-ingress -n t75
Name:             accounting-ingress
Labels:           <none>
Namespace:        t75
Address:          192.168.64.91
Ingress Class:    nginx
Default backend:  <default>
TLS:
  accounting-secret terminates accounting.internal.acme.com
Rules:
  Host                          Path  Backends
  ----                          ----  --------
  accounting.internal.acme.com
                                /   accounting-service:80 \
                                (172.17.0.5:80,172.17.0.6:80,172.17.0.7:80
Annotations:                    <none>
Events:
  Type    Reason  Age               From                      Message
  ----    ------  ----              ----                      -------
  Normal  Sync    1s (x2 over 31s)  nginx-ingress-controller  Scheduled for
```

### Gọi Ingress

Để thử nghiệm hành vi trên một cluster Kubernetes cục bộ trên máy của bạn, trước tiên bạn cần tìm địa chỉ IP của một node. Lệnh sau cho biết địa chỉ IP trong môi trường minikube:

```bash
$ kubectl get nodes -o wide
NAME       STATUS   ROLES           AGE     VERSION   INTERNAL-IP   \
  EXTERNAL-IP   OS-IMAGE               KERNEL-VERSION   CONTAINER-RUNTIME
minikube   Ready    control-plane   3d19h   v1.24.1   192.168.64.91 \
  <none>        Buildroot 2021.02.12   5.10.57          docker://20.10.16
```

Tiếp theo, bạn cần thêm ánh xạ địa chỉ IP với hostname vào file `/etc/hosts`:

```bash
$ sudo vim /etc/hosts
...
192.168.64.91   accounting.internal.acme.com
```

Giờ bạn có thể gửi request HTTPS tới Ingress bằng tên miền đã gán và nhận lại mã phản hồi HTTP 200:

```bash
$ wget -O- https://accounting.internal.acme.com --no-check-certificate
--2022-07-28 15:32:43--  https://accounting.internal.acme.com/
Resolving accounting.internal.acme.com (accounting.internal.acme.com)... \
192.168.64.91
Connecting to accounting.internal.acme.com (accounting.internal.acme.com) \
|192.168.64.91|:443... connected.
WARNING: cannot verify accounting.internal.acme.com's certificate, issued \
by ‘CN=Kubernetes Ingress Controller Fake Certificate,O=Acme Co’:
  Self-signed certificate encountered.
WARNING: no certificate subject alternative name matches
        requested host name ‘accounting.internal.acme.com’.
HTTP request sent, awaiting response... 200 OK
```

## Bảo vệ metadata và endpoint của node

Các cluster Kubernetes expose những port dùng để giao tiếp với các thành phần cluster. Ví dụ, API server mặc định dùng port 6443 để các client như `kubectl` có thể nói chuyện với nó khi thực thi lệnh.

Tài liệu Kubernetes liệt kê các port đó trong mục "Ports and Protocols". Hai bảng sau cho thấy các port được gán mặc định theo từng node.

Bảng 2-1 cho thấy các port inbound mặc định trên node của cluster.

**Bảng 2-1. Các port inbound của control plane node**

| Dải port | Mục đích |
| --- | --- |
| 6643 | Kubernetes API server |
| 2379–2380 | etcd server client API |
| 10250 | Kubelet API |
| 10259 | kube-scheduler |
| 10257 | kube-controller-manager |

Nhiều port trong số đó có thể cấu hình được. Ví dụ, bạn có thể thay đổi port của API server bằng cách cung cấp một giá trị khác cho flag `--secure-port` trong file cấu hình `/etc/kubernetes/manifests/kube-apiserver.yaml`, như được ghi trong tài liệu của thành phần cluster đó. Đối với tất cả các thành phần cluster khác, vui lòng tham khảo tài liệu tương ứng của chúng.

Bảng 2-2 liệt kê các port inbound mặc định trên một worker node.

**Bảng 2-2. Các port inbound của worker node**

| Dải port | Mục đích |
| --- | --- |
| 10250 | Kubelet API |
| 30000–32767 | NodePort Services |

Để bảo vệ các port mà các thành phần cluster sử dụng, hãy thiết lập các rule firewall nhằm giảm thiểu bề mặt tấn công (attack surface). Ví dụ, bạn có thể quyết định không expose API server cho bất kỳ ai bên ngoài mạng nội bộ. Các client dùng `kubectl` sẽ chỉ chạy được lệnh đối với cluster Kubernetes nếu đã đăng nhập vào VPN, khiến cluster ít bị tổn thương trước các cuộc tấn công hơn.

Các cluster Kubernetes của cloud provider (ví dụ trên AWS, Azure hoặc Google Cloud) expose cái gọi là metadata service. Metadata service là các API có thể cung cấp dữ liệu nhạy cảm, chẳng hạn một token xác thực, để VM hoặc Pod sử dụng mà không cần thêm bất kỳ bước authorization nào. Với kỳ thi CKS, bạn cần biết về các node endpoint và metadata service của cloud provider đó. Hơn nữa, bạn nên hiểu ở mức tổng quan cách bảo vệ chúng khỏi truy cập trái phép.

### Kịch bản: Một Pod bị xâm phạm có thể truy cập metadata server

Hình 2-3 cho thấy một kẻ tấn công đã giành được quyền truy cập vào một Pod đang chạy trên một node trong cluster Kubernetes của cloud provider.

![Hình 2-3. Kẻ tấn công giành được quyền truy cập vào Pod có quyền truy cập tới metadata server](images/02-cluster-setup/fig-03.png)

*Hình 2-3. Kẻ tấn công giành được quyền truy cập vào Pod có quyền truy cập tới metadata server*

Quyền truy cập tới metadata server chưa hề bị hạn chế dưới bất kỳ hình thức nào. Kẻ tấn công có thể lấy được thông tin nhạy cảm, từ đó có thể mở ra những khả năng xâm nhập khác.

### Bảo vệ quyền truy cập metadata server bằng network policy

Hãy chọn một trong các cloud provider có expose metadata endpoint. Trong AWS, metadata server có thể được truy cập qua địa chỉ IP 169.254.169.254, như mô tả trong tài liệu AWS. Các endpoint được expose có thể cung cấp quyền truy cập vào metadata của EC2 instance. Ví dụ, bạn có thể lấy địa chỉ IP cục bộ của một instance để quản lý kết nối tới một ứng dụng bên ngoài, hoặc để liên lạc với instance nhờ một script. Xem trang tài liệu tương ứng để biết các lời gọi tới những endpoint đó bằng công cụ dòng lệnh curl.

Để ngăn mọi Pod trong một namespace kết nối tới địa chỉ IP của metadata server, hãy thiết lập một network policy cho phép lưu lượng egress tới tất cả các địa chỉ IP ngoại trừ 169.254.169.254. Ví dụ 2-7 minh họa một YAML manifest với bộ rule như vậy.

**Ví dụ 2-7. Network policy default deny-all egress tới địa chỉ IP 169.254.169.254**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress-metadata-server
  namespace: a12
spec:
  podSelector: {}
  policyTypes:
  - Egress
  egress:
  - to:
    - ipBlock:
        cidr: 0.0.0.0/0
        except:
        - 169.254.169.254/32
```

Sau khi network policy được tạo, các Pod trong namespace `a12` sẽ không còn kết nối được tới các metadata endpoint nữa. Để xem các ví dụ chi tiết sử dụng các endpoint qua `curl`, hãy xem tài liệu AWS liên quan.

## Bảo vệ các thành phần GUI

Công cụ `kubectl` không phải là giao diện người dùng (UI) duy nhất để quản lý cluster. Mặc dù `kubectl` cho phép thực hiện các thao tác chi tiết, hầu hết các tổ chức thích một giao diện đồ họa (GUI) tiện lợi hơn để quản lý các đối tượng của cluster. Bạn có thể chọn từ nhiều lựa chọn khác nhau. Kubernetes Dashboard là một ứng dụng web miễn phí. Các GUI dashboard khác cho Kubernetes như Portainer còn vượt ra ngoài chức năng cơ bản bằng cách bổ sung khả năng theo dõi event hoặc trực quan hóa mức tiêu thụ tài nguyên phần cứng. Trong phần này, chúng ta sẽ tập trung vào Kubernetes Dashboard vì nó dễ cài đặt và cấu hình.

### Kịch bản: Kẻ tấn công giành được quyền truy cập vào chức năng của Dashboard

Kubernetes Dashboard chạy dưới dạng một Pod bên trong cluster. Việc cài đặt Dashboard cũng tạo một Service kiểu `ClusterIP` chỉ cho phép truy cập endpoint từ bên trong cluster. Để người dùng cuối truy cập được Dashboard, bạn phải expose Service ra bên ngoài cluster. Ví dụ, bạn có thể chuyển sang kiểu Service `NodePort` hoặc dựng một Ingress. Hình 2-4 minh họa kiến trúc tổng quan của việc triển khai và truy cập Dashboard.

![Hình 2-4. Kẻ tấn công giành được quyền truy cập vào Dashboard](images/02-cluster-setup/fig-04.png)

*Hình 2-4. Kẻ tấn công giành được quyền truy cập vào Dashboard*

Ngay khi bạn expose Dashboard ra thế giới bên ngoài, kẻ tấn công có khả năng giành được quyền truy cập vào nó. Nếu không có các thiết lập bảo mật đúng đắn, các đối tượng có thể bị xóa, sửa đổi hoặc bị dùng cho mục đích xấu. Nạn nhân nổi bật nhất của một cuộc tấn công như vậy là Tesla, công ty vào năm 2018 đã trở thành con mồi của các hacker giành được quyền truy cập vào Dashboard không được bảo vệ để đào tiền mã hóa. Kể từ đó, các phiên bản mới hơn của Dashboard đã thay đổi thiết lập mặc định để an toàn hơn ngay từ đầu.

### Cài đặt Kubernetes Dashboard

Cài đặt Kubernetes Dashboard rất đơn giản. Bạn có thể tạo các đối tượng liên quan nhờ YAML manifest có sẵn trong GitHub repository của dự án. Lệnh sau cài đặt tất cả các đối tượng cần thiết:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/kubernetes/dashboard/v2.6.0/aio/deploy/recommended.yaml
```

> **Hiển thị metrics trong Dashboard**
>
> Bạn cũng có thể muốn cài metrics server nếu quan tâm đến việc xem các metrics về mức tiêu thụ tài nguyên như một phần chức năng của Dashboard.

Bạn có thể tìm thấy các đối tượng do manifest tạo ra trong namespace `kubernetes-dashboard`. Trong số đó có các Deployment, Pod và Service. Lệnh sau liệt kê tất cả chúng:

```bash
$ kubectl get deployments,pods,services -n kubernetes-dashboard
NAME                                        READY   UP-TO-DATE   AVAILABLE
deployment.apps/dashboard-metrics-scraper   1/1     1            1
deployment.apps/kubernetes-dashboard        1/1     1            1

NAME                                             READY   STATUS    RESTARTS
pod/dashboard-metrics-scraper-78dbd9dbf5-f8z4x   1/1     Running   0
pod/kubernetes-dashboard-5fd5574d9f-ns7nl        1/1     Running   0

NAME                                TYPE        CLUSTER-IP       EXTERNAL-I
  PORT(S)    AGE
service/dashboard-metrics-scraper   ClusterIP   10.98.6.37       <none>
  8000/TCP   11m
service/kubernetes-dashboard        ClusterIP   10.102.234.158   <none>
  80/TCP     11m
```

### Truy cập Kubernetes Dashboard

Lệnh `kubectl proxy` có thể giúp tạo tạm thời một proxy cho phép bạn mở Dashboard trong trình duyệt. Chức năng này chỉ dành cho mục đích troubleshooting và không hướng tới môi trường production. Bạn có thể tìm thông tin về lệnh `proxy` trong tài liệu:

```bash
$ kubectl proxy
Starting to serve on 127.0.0.1:8001
```

Mở trình duyệt với URL http://localhost:8001/api/v1/namespaces/kubernetes-dashboard/services/https:kubernetes-dashboard:/proxy. Dashboard sẽ yêu cầu bạn cung cấp phương thức xác thực và thông tin đăng nhập. Cách được khuyến nghị để cấu hình Dashboard là thông qua bearer token.

### Tạo user có đặc quyền quản trị

Trước khi có thể xác thực ở màn hình đăng nhập, bạn cần tạo một đối tượng ServiceAccount và một ClusterRoleBinding cấp quyền admin. Bắt đầu bằng cách tạo file `admin-user-serviceaccount.yaml` và điền vào đó nội dung trong Ví dụ 2-8.

**Ví dụ 2-8. Service account cho quyền admin**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: admin-user
  namespace: kubernetes-dashboard
```

Tiếp theo, lưu nội dung của Ví dụ 2-9 vào file `admin-user-clusterrolebinding.yaml` để ánh xạ ClusterRole tên `cluster-admin` với ServiceAccount.

**Ví dụ 2-9. ClusterRoleBinding cho quyền admin**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: admin-user
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cluster-admin
subjects:
- kind: ServiceAccount
  name: admin-user
  namespace: kubernetes-dashboard
```

Tạo cả hai đối tượng bằng lệnh khai báo sau:

```bash
$ kubectl create -f admin-user-serviceaccount.yaml
serviceaccount/admin-user created
$ kubectl create -f admin-user-clusterrolebinding.yaml
clusterrolebinding.rbac.authorization.k8s.io/admin-user created
```

Giờ bạn có thể tạo bearer token của user admin bằng lệnh sau. Lệnh này sẽ sinh một token cho đối tượng ServiceAccount được cung cấp và in nó ra console:

```bash
$ kubectl create token admin-user -n kubernetes-dashboard
eyJhbGciOiJSUzI1NiIsImtpZCI6...
```

> **Thời hạn của token service account**
>
> Theo mặc định, token này sẽ hết hạn sau 24 giờ. Nghĩa là đối tượng token sẽ tự động bị xóa khi "time to live" (TTL) đã trôi qua. Bạn có thể thay đổi TTL của token bằng cách cung cấp tùy chọn dòng lệnh `--ttl`. Ví dụ, giá trị `40h` sẽ làm token hết hạn sau 40 giờ. Giá trị `0` cho biết token sẽ không bao giờ hết hạn.

Sao chép output của lệnh và dán vào trường "Enter token" ở màn hình đăng nhập, như trong Hình 2-5.

![Hình 2-5. Cách dùng token ở màn hình đăng nhập Dashboard](images/02-cluster-setup/fig-05.png)

*Hình 2-5. Cách dùng token ở màn hình đăng nhập Dashboard*

Nhấn nút "Sign in" sẽ đưa bạn đến Dashboard như trong Hình 2-6.

![Hình 2-6. Màn hình Dashboard hiển thị các Pod trong một namespace cụ thể](images/02-cluster-setup/fig-06.png)

*Hình 2-6. Màn hình Dashboard hiển thị các Pod trong một namespace cụ thể*

Giờ bạn có thể quản lý các đối tượng của người dùng cuối và của cluster mà không bị hạn chế gì.

### Tạo user có đặc quyền bị hạn chế

Trong phần trước, bạn đã học cách tạo một user có quyền quản trị trên toàn cluster. Tuy nhiên, hầu hết người dùng Dashboard chỉ cần một tập quyền hạn chế. Ví dụ, các developer xây dựng và vận hành ứng dụng cloud-native nhiều khả năng chỉ cần một tập con của quyền quản trị để thực hiện công việc của họ trên cluster Kubernetes. Việc tạo một user cho Dashboard với đặc quyền bị hạn chế gồm ba bước:

1. Tạo một đối tượng ServiceAccount.
2. Tạo một đối tượng ClusterRole định nghĩa các quyền.
3. Tạo một ClusterRoleBinding ánh xạ ClusterRole với ServiceAccount.

Như bạn thấy, quy trình này rất giống với quy trình chúng ta đã làm cho user admin. Bước 2 là bước mới, vì chúng ta cần chỉ định cụ thể những quyền nào muốn cấp. Các YAML manifest dưới đây sẽ mô phỏng một user làm việc với vai trò developer, chỉ được phép có quyền chỉ đọc (ví dụ: get, list và watch các resource).

Bắt đầu bằng cách tạo file `restricted-user-serviceaccount.yaml` và điền vào đó nội dung trong Ví dụ 2-10.

**Ví dụ 2-10. Service account cho quyền bị hạn chế**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: developer-user
  namespace: kubernetes-dashboard
```

ClusterRole trong Ví dụ 2-11 chỉ cho phép get, list và watch các resource. Mọi thao tác khác đều không được phép. Lưu nội dung vào file `restricted-user-clusterrole.yaml`.

**Ví dụ 2-11. ClusterRole cho quyền bị hạn chế**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  annotations:
    rbac.authorization.kubernetes.io/autoupdate: "true"
  name: cluster-developer
rules:
- apiGroups:
  - '*'
  resources:
  - '*'
  verbs:
  - get
  - list
  - watch
- nonResourceURLs:
  - '*'
  verbs:
  - get
  - list
  - watch
```

Cuối cùng, ánh xạ ServiceAccount với ClusterRole trong file `restricted-user-clusterrolebinding.yaml`, như trong Ví dụ 2-12.

**Ví dụ 2-12. ClusterRoleBinding cho quyền bị hạn chế**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: developer-user
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cluster-developer
subjects:
- kind: ServiceAccount
  name: developer-user
  namespace: kubernetes-dashboard
```

Tạo tất cả các đối tượng bằng lệnh khai báo sau:

```bash
$ kubectl create -f restricted-user-serviceaccount.yaml
serviceaccount/restricted-user created
$ kubectl create -f restricted-user-clusterrole.yaml
clusterrole.rbac.authorization.k8s.io/cluster-developer created
$ kubectl create -f restricted-user-clusterrolebinding.yaml
clusterrolebinding.rbac.authorization.k8s.io/developer-user created
```

Sinh bearer token của user bị hạn chế bằng lệnh sau:

```bash
$ kubectl create token developer-user -n kubernetes-dashboard
eyJhbGciOiJSUzI1NiIsImtpZCI6...
```

Các thao tác mà user đã đăng nhập không được phép thực hiện sẽ không được hiển thị dưới dạng tùy chọn bị vô hiệu hóa (disabled) trên GUI. Bạn vẫn có thể chọn tùy chọn đó; tuy nhiên, một thông báo lỗi sẽ được hiển thị. Hình 2-7 minh họa hành vi của Dashboard nếu bạn cố xóa một Pod bằng user không có quyền thực hiện thao tác đó.

![Hình 2-7. Thông báo lỗi hiển thị khi cố thực hiện một thao tác được phép](images/02-cluster-setup/fig-07.png)

*Hình 2-7. Thông báo lỗi hiển thị khi cố thực hiện một thao tác được phép*

### Tránh các đối số cấu hình không an toàn

Việc bảo mật Dashboard trong môi trường production đòi hỏi sử dụng các đối số thực thi (execution arguments) cần thiết để cấu hình đúng authentication và authorization. Theo mặc định, chức năng đăng nhập được bật và endpoint HTTPS sẽ được expose trên port 8443. Bạn có thể cung cấp certificate TLS bằng các tùy chọn dòng lệnh `--tls-cert-file` và `--tls-cert-key` nếu không muốn chúng được sinh tự động.

Tránh thiết lập các đối số dòng lệnh `--insecure-port` để expose một endpoint HTTP và `--enable-insecure-login` để cho phép phục vụ trang đăng nhập qua HTTP thay vì HTTPS. Hơn nữa, hãy đảm bảo rằng bạn *không* dùng tùy chọn `--enable-skip-login` vì nó cho phép bỏ qua phương thức xác thực chỉ bằng cách nhấn nút Skip ở màn hình đăng nhập.

## Kiểm tra các platform binary của Kubernetes

Dự án Kubernetes công bố các binary phía client và server trong mỗi bản release. Binary phía client là file thực thi `kubectl`. Binary phía server bao gồm `kubeadm`, cũng như file thực thi của API server, scheduler và kubelet. Bạn có thể tìm thấy các file đó trong mục "tags" của GitHub repository Kubernetes hoặc trên trang release tại https://dl.k8s.io.

### Kịch bản: Kẻ tấn công chèn mã độc vào binary

Các file thực thi `kubectl` và `kubeadm` là thiết yếu để tương tác với Kubernetes. `kubectl` cho phép bạn chạy lệnh đối với API server, ví dụ để quản lý các đối tượng. `kubeadm` cần thiết để nâng cấp các node của cluster từ phiên bản này sang phiên bản khác. Giả sử bạn đang trong quá trình nâng cấp phiên bản cluster từ 1.23 lên 1.24. Trong quá trình đó, bạn cũng sẽ cần nâng cấp binary `kubeadm`. Tài liệu nâng cấp chính thức chỉ rõ cần dùng những lệnh nào để nâng cấp binary này.

Giả sử một kẻ tấn công đã sửa đổi được file thực thi `kubeadm` phiên bản 1.24 và dụ bạn tin rằng bạn cần tải chính binary đó từ một vị trí đã đặt sẵn binary độc hại. Như trong Hình 2-8, bạn sẽ tự đặt mình vào nguy cơ chạy mã độc mỗi lần gọi file thực thi `kubeadm` đã bị sửa đổi. Ví dụ, bạn có thể đang gửi thông tin đăng nhập tới một server bên ngoài cluster, mở ra những cách mới để xâm nhập vào môi trường Kubernetes của bạn.

![Hình 2-8. Kẻ tấn công chèn mã độc vào một binary](images/02-cluster-setup/fig-08.png)

*Hình 2-8. Kẻ tấn công chèn mã độc vào một binary*

### Kiểm tra binary dựa trên hash

Bạn có thể kiểm tra tính hợp lệ của một binary nhờ một mã hash như MD5 hoặc SHA. Kubernetes công bố mã hash SHA256 cho từng binary. Bạn nên thực hiện kiểm tra hash cho từng binary trước khi dùng chúng lần đầu tiên. Nếu mã hash được sinh ra không khớp với mã hash bạn đã tải về thì binary đó có điều gì không ổn. Binary có thể đã bị bên thứ ba sửa đổi, hoặc bạn đã không dùng mã hash đúng với loại hay phiên bản binary.

Bạn có thể tải mã hash tương ứng của một binary từ https://dl.k8s.io. URL đầy đủ của mã hash phản ánh phiên bản, hệ điều hành và kiến trúc của binary. Danh sách sau đưa ra các URL ví dụ cho những platform binary tương thích với Linux AMD64:

- `kubectl`: https://dl.k8s.io/v1.26.1/bin/linux/amd64/kubectl.sha256
- `kubeadm`: https://dl.k8s.io/v1.26.1/bin/linux/amd64/kubeadm.sha256
- `kubelet`: https://dl.k8s.io/v1.26.1/bin/linux/amd64/kubelet.sha256
- `kube-apiserver`: https://dl.k8s.io/v1.26.1/bin/linux/amd64/kube-apiserver.sha256

Bạn sẽ phải dùng công cụ kiểm tra mã hash dành riêng cho hệ điều hành để kiểm tra tính hợp lệ của binary. Bạn có thể phải cài công cụ đó nếu máy của bạn chưa có. Các lệnh sau cho thấy cách dùng công cụ trên các hệ điều hành khác nhau, như được giải thích trong tài liệu Kubernetes:

- Linux: `echo "$(cat kubectl.sha256) kubectl" | sha256sum --check`
- MacOSX: `echo "$(cat kubectl.sha256) kubectl" | shasum -a 256 --check`
- Windows với Powershell: `$($(CertUtil -hashfile .\kubectl.exe SHA256)[1] -replace " ", "") -eq $(type .\kubectl.exe.sha256)`

Các lệnh sau minh họa việc tải binary `kubeadm` phiên bản 1.26.1 và file hash SHA256 tương ứng:

```bash
$ curl -LO "https://dl.k8s.io/v1.26.1/bin/linux/amd64/kubeadm"
$ curl -LO "https://dl.k8s.io/v1.26.1/bin/linux/amd64/kubeadm.sha256"
```

Công cụ kiểm tra `shasum` có thể xác minh checksum có khớp hay không:

```bash
$ echo "$(cat kubeadm.sha256)  kubeadm" | shasum -a 256 --check
kubeadm: OK
```

Lệnh trên trả về thông báo "OK". File binary không bị can thiệp. Bất kỳ thông báo nào khác đều cho thấy rủi ro bảo mật tiềm ẩn khi thực thi binary đó.

## Tóm tắt

Domain "cluster setup" tập trung vào các khía cạnh bảo mật liên quan đến việc thiết lập một cluster Kubernetes. Ngay cả khi bạn tạo cluster từ đầu bằng `kubeadm`, điều đó không có nghĩa là bạn đương nhiên đang tuân theo best practice. Dùng kube-bench để phát hiện các rủi ro bảo mật tiềm ẩn là một khởi đầu tốt. Hãy sửa lần lượt từng vấn đề mà công cụ báo cáo. Bạn cũng có thể muốn kiểm tra các binary phía client và server dựa trên checksum của chúng để đảm bảo chúng không bị kẻ tấn công sửa đổi. Một số tổ chức dùng Dashboard để quản lý cluster và các đối tượng của nó. Hãy đảm bảo rằng authentication và authorization của Dashboard giới hạn quyền truy cập trong một nhóm nhỏ các bên liên quan.

Một khía cạnh bảo mật quan trọng là giao tiếp mạng. Theo mặc định, giao tiếp Pod-to-Pod không bị hạn chế. Hãy xem xét kỹ kiến trúc ứng dụng đang chạy bên trong Kubernetes. Chỉ cho phép lưu lượng mạng theo hướng đi từ và đến các Pod để đáp ứng yêu cầu của kiến trúc. Từ chối mọi lưu lượng mạng khác. Khi expose ứng dụng ra bên ngoài cluster, hãy đảm bảo các đối tượng Ingress đã được cấu hình với TLS termination. Điều này đảm bảo dữ liệu được mã hóa theo cả hai chiều, để kẻ tấn công không thể quan sát được thông tin nhạy cảm như mật khẩu được gửi giữa client và cluster Kubernetes.

## Những điểm cốt yếu cho kỳ thi

*Hiểu mục đích và tác động của network policy*

Theo mặc định, giao tiếp Pod-to-Pod không bị hạn chế. Hãy khởi tạo một rule default deny để hạn chế lưu lượng mạng Pod-to-Pod theo nguyên tắc đặc quyền tối thiểu. Thuộc tính `spec.podSelector` của một network policy chọn Pod mục tiêu mà các rule áp dụng, dựa trên việc chọn theo label. Các rule ingress và egress định nghĩa các Pod, namespace, địa chỉ IP và port được phép cho lưu lượng đi vào và đi ra. Các network policy có thể được gộp lại. Một rule default deny có thể cấm lưu lượng ingress và/hoặc egress. Một network policy bổ sung có thể nới các rule đó bằng một định nghĩa chi tiết hơn.

*Thực hành dùng kube-bench để phát hiện lỗ hổng của các thành phần cluster*

Kubernetes CIS Benchmark là một tập các best practice về thiết lập bảo mật được khuyến nghị trong môi trường Kubernetes production. Bạn có thể tự động hóa quá trình phát hiện rủi ro bảo mật nhờ công cụ kube-bench. Báo cáo được tạo ra khi chạy kube-bench mô tả các hành động khắc phục chi tiết để sửa một vấn đề được phát hiện. Hãy học cách diễn giải kết quả và cách giảm thiểu vấn đề.

*Biết cách cấu hình Ingress với TLS termination*

Một Ingress có thể được cấu hình để gửi và nhận dữ liệu mã hóa bằng cách expose một endpoint HTTPS. Để làm được điều này, bạn cần tạo một đối tượng Secret TLS và gán cho nó một certificate và key TLS. Sau đó Ingress có thể sử dụng Secret này thông qua thuộc tính `spec.tls[]`.

*Biết cách cấu hình các thành phần GUI để truy cập an toàn*

Các thành phần GUI, chẳng hạn Kubernetes Dashboard, cung cấp một cách tiện lợi để quản lý các đối tượng. Kẻ tấn công có thể gây hại cho cluster của bạn nếu ứng dụng không được bảo vệ khỏi truy cập trái phép. Với kỳ thi, bạn cần biết cách thiết lập RBAC đúng đắn cho các bên liên quan cụ thể. Hơn nữa, bạn được kỳ vọng hiểu sơ bộ về các đối số dòng lệnh liên quan đến bảo mật. Hãy thực hành quy trình cài đặt Dashboard, học cách tinh chỉnh các đối số dòng lệnh của nó, và hiểu tác động của việc thiết lập quyền cho các user khác nhau.

*Biết cách phát hiện platform binary bị sửa đổi*

Các platform binary như `kubectl` và `kubeadm` có thể được kiểm tra dựa trên mã hash tương ứng của chúng. Hãy biết nơi tìm file hash và cách dùng công cụ kiểm tra để xác định binary có bị can thiệp hay không.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một network policy từ chối lưu lượng egress tới bất kỳ tên miền nào bên ngoài cluster. Network policy áp dụng cho các Pod có label `app=backend`, đồng thời cho phép lưu lượng egress trên port 53 với UDP và TCP tới các Pod trong bất kỳ namespace nào khác.
2. Tạo một Pod tên `allowed` chạy image `busybox:1.36.0` trên port 80 và gán cho nó label `app=frontend`. Thực hiện một lời gọi `curl` tới `http://google.com`. Lời gọi mạng phải được cho phép, vì network policy không áp dụng cho Pod này.
3. Tạo một Pod khác tên `denied` chạy image `busybox:1.36.0` trên port 80 và gán cho nó label `app=backend`. Thực hiện một lời gọi `curl` tới `http://google.com`. Lời gọi mạng phải bị chặn.
4. Cài đặt Kubernetes Dashboard hoặc đảm bảo rằng nó đã được cài. Trong namespace `kubernetes-dashboard`, tạo một ServiceAccount tên `observer-user`. Ngoài ra, tạo ClusterRole và ClusterRoleBinding tương ứng. ServiceAccount chỉ được phép xem Deployment. Mọi thao tác khác phải bị từ chối. Để làm ví dụ, hãy tạo Deployment tên `deploy` trong namespace `default` bằng lệnh sau: `kubectl create deployment deploy --image=nginx --replicas=3`.
5. Tạo một token không bao giờ hết hạn cho ServiceAccount tên `observer-user`. Đăng nhập vào Dashboard bằng token đó. Đảm bảo rằng chỉ xem được Deployment chứ không xem được bất kỳ loại resource nào khác.
6. Tải file binary của API server phiên bản 1.26.1 trên Linux AMD64. Tải file checksum SH256 của file thực thi API-server phiên bản 1.23.1. Chạy công cụ xác minh dành riêng cho hệ điều hành và quan sát kết quả.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành thêm và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng cách làm các lab CKS tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng thì bạn mới có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Creating a deny-egress Network Policy for a Specific Pod
> - Fixing Issues Discovered by kube-bench
> - Configuring TLS Termination for an Ingress
> - Restricting Dashboard Permissions with RBAC
> - Verifying Platform Binaries with Checksums
