# Chương 5. Minimizing Microservice Vulnerabilities

Các application stack vận hành trong một Kubernetes cluster thường tuân theo kiến trúc microservices. Domain “minimize microservice vulnerabilities” bao gồm việc quản trị (governance) và cưỡng chế (enforcement) các thiết lập bảo mật ở cấp Pod. Chúng ta sẽ đề cập đến các tính năng cốt lõi của Kubernetes, cũng như công cụ bên ngoài, giúp giảm thiểu các lỗ hổng bảo mật. Ngoài ra, chúng ta cũng sẽ nói về việc mã hóa giao tiếp mạng giữa các Pod chạy microservices.

Ở mức tổng quan, chương này bao gồm các khái niệm sau:

- Thiết lập các security domain cấp OS phù hợp bằng security context, Pod Security Admission (PSA) và Open Policy Agent Gatekeeper
- Quản lý Secret
- Sử dụng container runtime sandbox, chẳng hạn như gVisor và Kata Containers
- Triển khai mã hóa giao tiếp Pod-to-Pod thông qua mutual Transport Layer Security (TLS)

## Thiết lập các Security Domain cấp OS phù hợp

Cả Kubernetes core lẫn hệ sinh thái Kubernetes đều cung cấp các giải pháp để định nghĩa, cưỡng chế và quản trị các thiết lập bảo mật ở cấp Pod và container. Phần này sẽ thảo luận về security context, Pod Security Admission và Open Policy Agent Gatekeeper. Bạn sẽ học cách áp dụng từng tính năng và công cụ thông qua các ví dụ cho thấy tầm quan trọng của chúng đối với bảo mật. Hãy bắt đầu bằng việc dựng một kịch bản.

### Kịch bản: Kẻ tấn công lạm dụng quyền truy cập container bằng user root

Mặc định, container chạy với đặc quyền root. Một lỗ hổng trong ứng dụng có thể cho kẻ tấn công quyền truy cập `root` vào container. User root của container cũng chính là user root trên máy host. Kẻ tấn công khi đó không chỉ có thể kiểm tra hoặc sửa đổi ứng dụng, mà còn có khả năng cài thêm công cụ cho phép họ thoát ra khỏi container và bước vào host namespace với quyền `root`. Kẻ tấn công cũng có thể sao chép dữ liệu nhạy cảm từ filesystem của host vào container. Hình 5-1 minh họa kịch bản này.

![Hình 5-1. Kẻ tấn công lạm dụng quyền truy cập container bằng user root](images/05-minimizing-microservice-vulnerabilities/fig-01.png)

*Hình 5-1. Kẻ tấn công lạm dụng quyền truy cập container bằng user root*

Vì lý do đó, chạy container với user root mặc định là một ý tưởng tồi. Các phần tiếp theo sẽ giải thích cách khai báo một security context cho container để bắt buộc sử dụng user không phải root, hoặc một định danh user và/hoặc group cụ thể. Chúng ta cũng sẽ thảo luận về các thiết lập security context khác liên quan đến việc che chắn host khỏi truy cập từ container.

### Tìm hiểu Security Context

Kubernetes, với vai trò là công cụ điều phối container, có thể áp dụng thêm cấu hình để tăng cường bảo mật cho container. Bạn thực hiện điều đó bằng cách định nghĩa một security context. Security context định nghĩa các thiết lập về đặc quyền (privilege) và kiểm soát truy cập cho một Pod hoặc một container. Danh sách sau đưa ra một số ví dụ:

- User ID dùng để chạy Pod và/hoặc container
- Group ID dùng cho việc truy cập filesystem
- Cấp cho một process đang chạy bên trong container một số đặc quyền của user root nhưng không phải tất cả

Security context không phải là một primitive của Kubernetes. Nó được mô hình hóa như một tập các thuộc tính nằm dưới chỉ thị `securityContext` trong đặc tả Pod. Các thiết lập bảo mật được định nghĩa ở cấp Pod áp dụng cho tất cả các container chạy trong Pod; tuy nhiên, thiết lập ở cấp container được ưu tiên hơn. Để biết thêm thông tin về các thuộc tính bảo mật ở cấp Pod, hãy xem PodSecurityContext API. Các thuộc tính bảo mật ở cấp container có thể được tìm thấy trong SecurityContext API.

### Bắt buộc sử dụng user không phải root

Chúng ta sẽ xem một trường hợp sử dụng để làm cho chức năng này dễ hiểu hơn. Một số image, như image của reverse-proxy server mã nguồn mở nginx, phải được chạy với user `root`. Giả sử bạn muốn bắt buộc rằng container không thể chạy với user `root` như một cách hỗ trợ chiến lược bảo mật hợp lý hơn. File YAML manifest `container-non-root-user-error.yaml` trong Ví dụ 5-1 định nghĩa cấu hình bảo mật dành riêng cho một container. Security context này chỉ áp dụng cho chính container đó, không áp dụng cho các container khác nếu bạn định nghĩa thêm.

**Ví dụ 5-1. Bắt buộc dùng user không phải root trên một image cần chạy với user root**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: non-root-error
spec:
  containers:
  - image: nginx:1.23.1
    name: nginx
    securityContext:
      runAsNonRoot: true
```

Container thất bại trong quá trình khởi động với trạng thái `CreateContainerConfigError`. Xem event log của Pod sẽ thấy rằng image cố chạy với user `root`. Security context đã cấu hình không cho phép điều đó:

```bash
$ kubectl apply -f container-non-root-user-error.yaml
pod/non-root-error created
$ kubectl get pod non-root-error
NAME             READY   STATUS                       RESTARTS   AGE
non-root-error   0/1     CreateContainerConfigError   0          9s
$ kubectl describe pod non-root-error
...
Events:
  Type     Reason     Age               From               Message
  ----     ------     ----              ----               -------
  Normal   Scheduled  24s               default-scheduler  Successfully \
  assigned default/non-root to minikube
  Normal   Pulling    24s               kubelet            Pulling image \
  "nginx:1.23.1"
  Normal   Pulled     16s               kubelet            Successfully \
  pulled image "nginx:1.23.1" in 7.775950615s
  Warning  Failed     4s (x3 over 16s)  kubelet            Error: container
  has runAsNonRoot and image will run as root (pod: "non-root-error_default
  (6ed9ed71-1002-4dc2-8cb1-3423f86bd144)", container: secured-container)
  Normal   Pulled     4s (x2 over 16s)  kubelet            Container image
  "nginx:1.23.1" already present on machine
```

Có những container image nginx thay thế không yêu cầu chạy với user `root`. Một ví dụ là bitnami/nginx. Ví dụ 5-2 cho thấy nội dung của file `container-non-root-user-success.yaml`. Thay đổi chính trong file này là giá trị được gán cho thuộc tính `spec.containers[].image`.

**Ví dụ 5-2. Bắt buộc dùng user không phải root trên một image hỗ trợ chạy với user ID**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: non-root-success
spec:
  containers:
  - image: bitnami/nginx:1.23.1
    name: nginx
    securityContext:
      runAsNonRoot: true
```

Khởi động container với chỉ thị `runAsNonRoot` sẽ hoạt động bình thường. Container chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f container-non-root-user-success.yaml
pod/non-root-success created
$ kubectl get pod non-root-success
NAME               READY   STATUS    RESTARTS   AGE
non-root-success   1/1     Running   0          7s
```

Hãy kiểm tra nhanh xem container chạy với user ID nào. Mở shell vào container và chạy lệnh `id`. Output hiển thị user ID, group ID và ID của các supplemental group. Image `bitnami/nginx` đặt user ID là 1001 nhờ một chỉ thị khi container image được build:

```bash
$ kubectl exec non-root-success -it -- /bin/sh
$ id
uid=1001 gid=0(root) groups=0(root)
$ exit
```

### Thiết lập User ID và Group ID cụ thể

Nhiều container image không đặt tường minh user ID hay group ID. Thay vì chạy với user mặc định `root`, bạn có thể đặt user ID và group ID mong muốn để giảm thiểu các rủi ro bảo mật tiềm ẩn. YAML manifest lưu trong file `container-user-id.yaml` ở Ví dụ 5-3 đặt user ID là 1000 và group ID là 3000.

**Ví dụ 5-3. Chạy container với user ID và group ID cụ thể**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: user-id
spec:
  containers:
  - image: busybox:1.35.0
    name: busybox
    command: ["sh", "-c", "sleep 1h"]
    securityContext:
      runAsUser: 1000
      runAsGroup: 3000
```

Việc tạo Pod sẽ diễn ra suôn sẻ. Container chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f container-user-id.yaml
pod/user-id created
$ kubectl get pods user-id
NAME      READY   STATUS    RESTARTS   AGE
user-id   1/1     Running   0          6s
```

Bạn có thể kiểm tra user ID và group ID sau khi mở shell vào container. User hiện tại không được phép tạo file trong thư mục `/`. Việc tạo file trong thư mục `/tmp` sẽ thành công, vì hầu hết user đều có quyền ghi vào đó:

```bash
$ kubectl exec user-id -it -- /bin/sh
/ $ id
uid=1000 gid=3000 groups=3000
/ $ touch test.txt
touch: test.txt: Permission denied
/ $ touch /tmp/test.txt
/ $ exit
```

### Tránh dùng Privileged Container

Kubernetes thiết lập sự tách biệt rõ ràng giữa container namespace và host namespace đối với process, network, mount, user ID, v.v. Bạn có thể cấu hình security context của container để giành đặc quyền trên một số khía cạnh của host namespace. Hãy hình dung các hệ quả sau khi sử dụng privileged container:

- Các process bên trong container có gần như cùng đặc quyền với các process trên host.
- Container có quyền truy cập vào tất cả device trên host.
- User root trong container có đặc quyền tương tự user `root` trên host.
- Mọi thư mục trên filesystem của host đều có thể được mount vào container.
- Có thể thay đổi các thiết lập kernel, ví dụ bằng cách dùng lệnh `sysctl`.

> **Sử dụng container ở privileged mode**
>
> Việc cấu hình một container dùng privileged mode nên là trường hợp hiếm hoi. Hầu hết ứng dụng và process chạy trong container không cần đặc quyền nâng cao vượt ra ngoài container namespace. Nếu bạn gặp một Pod đã được cấu hình dùng privileged mode, hãy liên hệ với đội hoặc developer phụ trách để làm rõ, vì nó sẽ mở ra một kẽ hở để kẻ tấn công giành quyền truy cập vào hệ thống host.

Hãy so sánh hành vi của một container non-privileged với một container được cấu hình chạy ở privileged mode. Trước tiên, chúng ta sẽ tạo một Pod thông thường như trong Ví dụ 5-4. Không có security context nào được đặt ở cấp Pod hay cấp container.

**Ví dụ 5-4. Pod với container ở chế độ non-privileged**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: non-privileged
spec:
  containers:
  - image: busybox:1.35.0
    name: busybox
    command: ["sh", "-c", "sleep 1h"]
```

Tạo Pod và bảo đảm rằng nó khởi chạy đúng:

```bash
$ kubectl apply -f non-privileged.yaml
pod/non-privileged created
$ kubectl get pods
NAME             READY   STATUS    RESTARTS   AGE
non-privileged   1/1     Running   0          6s
```

Để minh họa sự cô lập giữa container namespace và namespace của host, chúng ta sẽ thử dùng `sysctl` để đổi hostname. Như bạn thấy trong output của lệnh, container cưỡng chế rõ ràng các đặc quyền bị hạn chế:

```bash
$ kubectl exec non-privileged -it -- /bin/sh
/ # sysctl kernel.hostname=test
sysctl: error setting key 'kernel.hostname': Read-only file system
/ # exit
```

Để biến một container thành privileged, chỉ cần gán giá trị `true` cho thuộc tính security context `privileged`. YAML manifest trong Ví dụ 5-5 đưa ra một ví dụ.

**Ví dụ 5-5. Pod với container được cấu hình chạy ở privileged mode**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: privileged
spec:
  containers:
  - image: busybox:1.35.0
    name: busybox
    command: ["sh", "-c", "sleep 1h"]
    securityContext:
      privileged: true
```

Tạo Pod như thường lệ. Pod sẽ chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f privileged.yaml
pod/privileged created
$ kubectl get pod privileged
NAME         READY   STATUS    RESTARTS   AGE
privileged   1/1     Running   0          6s
```

Bây giờ bạn có thể thấy cùng lệnh `sysctl` đó cho phép bạn đổi hostname:

```bash
$ kubectl exec privileged -it -- /bin/sh
/ # sysctl kernel.hostname=test
kernel.hostname = test
/ # exit
```

Một cấu hình security context của container liên quan đến privileged mode là thuộc tính `allowPrivilegeEscalation`. Thuộc tính này cho phép một process đang chạy container giành được nhiều đặc quyền hơn process cha. Giá trị mặc định của thuộc tính là `false`, nhưng nếu bạn thấy thuộc tính được đặt là `true`, hãy đặt câu hỏi nghiêm túc về việc sử dụng nó. Trong hầu hết trường hợp, bạn không cần đến chức năng này.

### Kịch bản: Developer không tuân theo best practice về bảo mật Pod

Thật không công bằng nếu giả định rằng developer ở mọi chuyên môn và cấp bậc đều có kiến thức sâu rộng về các tính năng Kubernetes, đặc biệt là những tính năng liên quan đến best practice bảo mật. Ở phần trước, chúng ta đã tìm hiểu về security context và những thiết lập nên tránh. Nếu không được đào tạo liên tục, developer có lẽ không biết đến các best practice đó, và do vậy có thể tạo ra các Pod dùng thiết lập bảo mật có vấn đề hoặc hoàn toàn không có thiết lập nào. Hình 5-2 cho thấy một developer tạo Pod ở privileged mode, được bật bởi một manifest sao chép từ internet. Kẻ tấn công sẽ rất vui lòng lợi dụng thiết lập này.

![Hình 5-2. Developer tạo một Pod có bật privileged mode](images/05-minimizing-microservice-vulnerabilities/fig-02.png)

*Hình 5-2. Developer tạo một Pod có bật privileged mode*

Đây chính là lúc bạn, với vai trò chuyên gia bảo mật Kubernetes, vào cuộc. Hệ sinh thái Kubernetes cung cấp các tính năng cốt lõi và công cụ bên ngoài để cưỡng chế các tiêu chuẩn bảo mật cho Pod, sao cho các object không có cấu hình đúng sẽ bị từ chối, hoặc ít nhất là bị audit. Phần tiếp theo khám phá tính năng cốt lõi của Kubernetes có tên Pod Security Admission.

### Tìm hiểu Pod Security Admission (PSA)

Các phiên bản Kubernetes cũ đi kèm một tính năng gọi là Pod Security Policies (PSP). Pod Security Policies là một khái niệm giúp cưỡng chế các tiêu chuẩn bảo mật cho object Pod. Kubernetes 1.21 đã deprecate Pod Security Policies và giới thiệu chức năng thay thế là Pod Security Admission. PSA quyết định Pod Security Standard (PSS) nào cần tuân theo. Một PSS định nghĩa một dải các security policy từ hạn chế rất cao đến cho phép rất rộng.

Tuy nhiên, bản phát hành Kubernetes 1.25 đã loại bỏ hoàn toàn Pod Security Policies. Bạn vẫn có thể thấy tính năng này được liệt kê trong các phiên bản cũ của chương trình thi CKS. Trong cuốn sách này, chúng ta chỉ tập trung vào Pod Security Admission. PSA được bật mặc định từ Kubernetes 1.23; tuy nhiên, bạn cần khai báo những Pod nào phải tuân theo các tiêu chuẩn bảo mật. Tất cả những gì bạn cần làm để chọn tham gia tính năng PSA là thêm một label theo định dạng cụ thể vào một namespace. Mọi Pod trong namespace đó sẽ phải tuân theo các tiêu chuẩn đã khai báo.

Label gồm ba phần: prefix, mode và level. *Prefix* luôn dùng giá trị cố định `pod-security.kubernetes.io`, theo sau là dấu gạch chéo. *Mode* quyết định cách xử lý khi có vi phạm. Cuối cùng, *level* quy định mức độ tiêu chuẩn bảo mật cần tuân theo. Một label như vậy có thể trông như sau:

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

Mode cho phép đặt ba tùy chọn khác nhau, được trình bày trong Bảng 5-1.

**Bảng 5-1. Các mode của Pod Security Admission**

| Mode | Hành vi |
|---|---|
| `enforce` | Vi phạm sẽ khiến Pod bị từ chối. |
| `audit` | Việc tạo Pod được cho phép. Các vi phạm sẽ được ghi thêm vào audit log. |
| `warn` | Việc tạo Pod được cho phép. Các vi phạm sẽ được hiển thị trên console. |

Bảng 5-2 minh họa các security policy được xác định bởi level đặt cho PSA.

**Bảng 5-2. Các level của Pod Security Admission**

| Level | Hành vi |
|---|---|
| `privileged` | Policy hoàn toàn không hạn chế. |
| `baseline` | Policy hạn chế ở mức tối thiểu, bao quát các tiêu chuẩn quan trọng. |
| `restricted` | Policy hạn chế nghiêm ngặt, tuân theo các best practice để gia cố (harden) Pod từ góc độ bảo mật. |

Xem tài liệu Kubernetes để biết chi tiết về PSA, bao gồm các ví dụ sử dụng.

### Cưỡng chế Pod Security Standards cho một Namespace

Hãy áp dụng PSA cho một Pod trong namespace `psa`. Ví dụ 5-6 cho thấy định nghĩa của namespace và khai báo label liên quan. Label này sẽ cưỡng chế một PSS ở mức tiêu chuẩn bảo mật cao nhất.

**Ví dụ 5-6. Namespace cưỡng chế mức tiêu chuẩn bảo mật cao nhất**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: psa
  labels:
    pod-security.kubernetes.io/enforce: restricted
```

Bảo đảm rằng Pod được tạo trong namespace `psa`. Ví dụ 5-7 cho thấy YAML manifest của một Pod đơn giản chạy image `busybox`.

**Ví dụ 5-7. Pod vi phạm các hạn chế của PSA**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: busybox
  namespace: psa
spec:
  containers:
  - image: busybox:1.35.0
    name: busybox
    command: ["sh", "-c", "sleep 1h"]
```

Các vi phạm sẽ được hiển thị trên console khi chạy lệnh tạo Pod trong namespace. Như bạn thấy dưới đây, Pod không được phép tạo:

```bash
$ kubectl create -f psa-namespace.yaml
namespace/psa created
$ kubectl apply -f psa-violating-pod.yaml
Error from server (Forbidden): error when creating "psa-pod.yaml": pods \
"busybox" is forbidden: violates PodSecurity "restricted:latest": \
allowPrivilegeEscalation != false (container "busybox" must set \
securityContext.allowPrivilegeEscalation=false), unrestricted \
capabilities (container "busybox" must set securityContext. \
capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container \
"busybox" must set securityContext.runAsNonRoot=true), seccompProfile \
(pod or container "busybox" must set securityContext.seccompProfile. \
type to "RuntimeDefault" or "Localhost")
$ kubectl get pod -n psa
No resources found in psa namespace.
```

Bạn cần cấu hình các thiết lập security context của Pod để tuân theo các tiêu chuẩn rất nghiêm ngặt này. Ví dụ 5-8 cho thấy một định nghĩa Pod mẫu không vi phạm Pod Security Standard.

**Ví dụ 5-8. Pod tuân theo PSS**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: busybox
  namespace: psa
spec:
  containers:
  - image: busybox:1.35.0
    name: busybox
    command: ["sh", "-c", "sleep 1h"]
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
      runAsNonRoot: true
      runAsUser: 2000
      runAsGroup: 3000
      seccompProfile:
        type: RuntimeDefault
```

Việc tạo object Pod giờ đã hoạt động như mong đợi:

```bash
$ kubectl apply -f psa-non-violating-pod.yaml
pod/busybox created
$ kubectl get pod busybox -n psa
NAME      READY   STATUS    RESTARTS   AGE
busybox   1/1     Running   0          10s
```

PSA là một tính năng tích hợp sẵn, được bật mặc định trong Kubernetes phiên bản 1.23 trở lên. Nó dễ áp dụng, cho phép lựa chọn tiêu chuẩn policy phù hợp, và có thể được cấu hình để cưỡng chế hoặc chỉ ghi log các vi phạm.

Đáng tiếc là PSA chỉ áp dụng cho Pod với một tập policy được định trước. Bạn không thể viết rule tùy chỉnh của riêng mình, thay đổi thông báo, hoặc mutate object Pod nếu nó không tuân theo một PSS. Trong phần tiếp theo, chúng ta sẽ xem xét công cụ vượt ra ngoài chức năng của PSA.

### Tìm hiểu Open Policy Agent (OPA) và Gatekeeper

Open Policy Agent (OPA) là một policy engine mã nguồn mở, đa mục đích, dùng để cưỡng chế các rule. OPA không dành riêng cho Kubernetes và có thể được dùng trên nhiều technology stack khác. Một trong những lợi ích của nó là khả năng định nghĩa policy theo cách rất linh hoạt. Bạn có thể viết rule của riêng mình nhờ ngôn ngữ truy vấn có tên Rego. Logic validation viết bằng Rego quyết định object được chấp nhận hay bị từ chối.

Gatekeeper là một phần mở rộng cho Kubernetes sử dụng OPA. Gatekeeper cho phép định nghĩa và cưỡng chế các policy tùy chỉnh cho bất kỳ loại primitive nào của Kubernetes API. Do đó, nó linh hoạt hơn nhiều so với PSA nhưng đòi hỏi kiến thức sâu hơn về cách xây dựng các rule đó. Gatekeeper tham gia vào giai đoạn *admission control* đã được thảo luận trong “Xử lý một Request”. Danh sách policy sau đây cố gắng cho bạn hình dung về những gì có thể làm với Gatekeeper:

- Bảo đảm rằng tất cả object Service cần định nghĩa một label với key `team`
- Bảo đảm rằng tất cả container image do Pod định nghĩa phải được pull từ registry nội bộ của công ty
- Bảo đảm rằng các Deployment phải điều khiển ít nhất ba replica

Tại thời điểm viết sách, Gatekeeper cho phép cưỡng chế policy bằng cách từ chối việc tạo object nếu các yêu cầu không được đáp ứng. Các phiên bản tương lai của Gatekeeper cũng có thể cung cấp cơ chế mutate một object khi nó được tạo. Ví dụ, bạn có thể muốn thêm các cặp key-value label cụ thể cho bất kỳ object nào được tạo. Việc mutation sẽ tự động thêm các label đó.

### Cài đặt Gatekeeper

Cài đặt Gatekeeper tương đối dễ. Tất cả những gì bạn cần làm là tạo một loạt object Kubernetes từ một YAML manifest do dự án Gatekeeper cung cấp. Bạn cần có quyền cluster admin để cài đặt Gatekeeper đúng cách. Lệnh sau cho thấy lệnh `kubectl` dùng để apply bản phát hành mới nhất. Để biết thêm thông tin, xem tài liệu hướng dẫn cài đặt:

```bash
$ kubectl apply -f https://raw.githubusercontent.com/open-policy-agent/\
gatekeeper/master/deploy/gatekeeper.yaml
```

Các object của Gatekeeper đã được cài vào namespace `gatekeeper-system`. Hãy bảo đảm tất cả Pod trong namespace chuyển sang trạng thái “Running” trước khi thử dùng Gatekeeper:

```bash
$ kubectl get namespaces
NAME                STATUS   AGE
default             Active   29h
gatekeeper-system   Active   4s
...
```

### Triển khai một OPA Policy

Chúng ta sẽ dùng một trường hợp sử dụng cụ thể làm ví dụ để minh họa các thành phần cần thiết khi định nghĩa một OPA policy tùy chỉnh. “Sử dụng network policy để hạn chế giao tiếp Pod-to-Pod” đã giải thích cách gán label cho một namespace để nó có thể được chọn từ một network policy. Về cốt lõi, OPA policy tùy chỉnh của chúng ta sẽ quy định rằng các namespace cần định nghĩa ít nhất một label với key `app` để biểu thị ứng dụng được namespace đó host.

Gatekeeper yêu cầu chúng ta triển khai hai thành phần cho một policy tùy chỉnh: *constraint template* và *constraint*. Nói ngắn gọn, constraint template định nghĩa các rule bằng Rego và mô tả schema cho constraint. Ví dụ 5-9 cho thấy một định nghĩa constraint template để cưỡng chế việc gán label.

**Ví dụ 5-9. OPA constraint template yêu cầu định nghĩa ít nhất một label**

```yaml
apiVersion: templates.gatekeeper.sh/v1
kind: ConstraintTemplate
metadata:
  name: k8srequiredlabels
spec:
  crd:
    spec:
      names:
        kind: K8sRequiredLabels # ❶
      validation:
        openAPIV3Schema: # ❷
          type: object
          properties:
            labels:
              type: array
              items:
                type: string
  targets:
    - target: admission.k8s.gatekeeper.sh
      rego: | # ❸
        package k8srequiredlabels

        violation[{"msg": msg, "details": {"missing_labels": missing}}] {
          provided := {label | input.review.object.metadata.labels[label]}
          required := {label | label := input.parameters.labels[_]}
          missing := required - provided
          count(missing) > 0
          msg := sprintf("you must provide labels: %v", [missing])
        }
```

❶ Khai báo kind sẽ được constraint sử dụng.

❷ Chỉ định validation schema của constraint. Trong trường hợp này, chúng ta cho phép truyền vào một property tên `labels` chứa các label key bắt buộc.

❸ Dùng Rego để kiểm tra sự tồn tại của các label và so sánh chúng với danh sách key bắt buộc.

Constraint về bản chất là một bản hiện thực của constraint template. Nó dùng kind do constraint template định nghĩa và điền dữ liệu do người dùng cuối cung cấp. Trong Ví dụ 5-10, kind là `K8sRequiredLabels`, chính là kind chúng ta đã định nghĩa trong constraint template. Chúng ta match trên các namespace và mong đợi chúng định nghĩa label với key `app`.

**Ví dụ 5-10. OPA constraint định nghĩa “dữ liệu” cho policy**

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sRequiredLabels # ❶
metadata:
  name: ns-must-have-app-label-key
spec:
  match: # ❷
    kinds:
      - apiGroups: [""]
        kinds: ["Namespace"]
  parameters: # ❸
    labels: ["app"]
```

❶ Dùng kind do constraint template định nghĩa.

❷ Định nghĩa các API resource mà constraint template sẽ áp dụng.

❸ Khai báo rằng property `labels` yêu cầu key `app` phải tồn tại.

Khi đã có các YAML manifest liên quan, hãy tạo các object cho constraint template và constraint. Giả sử constraint template đã được ghi vào file `constraint-template-labels.yaml` và constraint vào file `constraint-ns-labels.yaml`:

```bash
$ kubectl apply -f constraint-template-labels.yaml
constrainttemplate.templates.gatekeeper.sh/k8srequiredlabels created
$ kubectl apply -f constraint-ns-labels.yaml
k8srequiredlabels.constraints.gatekeeper.sh/ns-must-have-app-label-key crea
```

Bạn có thể kiểm chứng hành vi validation bằng một lệnh imperative chạy nhanh. Lệnh sau thử tạo một namespace mới mà không gán label. Gatekeeper sẽ hiển thị thông báo lỗi và ngăn việc tạo object:

```bash
$ kubectl create ns governed-ns
Error from server (Forbidden): admission webhook "validation.gatekeeper.sh
denied the request: [ns-must-have-app-label-key] you must provide labels: {
```

Hãy bảo đảm rằng chúng ta thực sự có thể tạo một namespace với label được gán như mong đợi. Ví dụ 5-11 cho thấy YAML manifest của một namespace như vậy.

**Ví dụ 5-11. YAML manifest cho namespace có gán label**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  labels:
    app: orion
  name: governed-ns
```

Lệnh sau tạo object từ file YAML manifest có tên `namespace-app-label.yaml`:

```bash
$ kubectl apply -f namespace-app-label.yaml
namespace/governed-ns created
```

Ví dụ đơn giản này đã minh họa cách sử dụng OPA Gatekeeper. Bạn có thể tìm thấy rất nhiều ví dụ khác trong OPA Gatekeeper Library. Mặc dù không được nêu tường minh trong chương trình thi CKS, bạn cũng có thể muốn tìm hiểu dự án Kyverno, dự án gần đây đã thu hút được nhiều sự quan tâm trong cộng đồng Kubernetes.

## Quản lý Secret

Không cuộc thảo luận nào về các tính năng bảo mật trong Kubernetes lại đầy đủ nếu không nhắc đến chủ đề Secret. Tôi giả định rằng bạn đã quen thuộc với API primitive Secret dùng để định nghĩa dữ liệu nhạy cảm và các cách khác nhau để sử dụng nó trong Pod. Vì chủ đề này đã là một phần của kỳ thi CKA, tôi sẽ không nhắc lại ở đây. Để biết thêm thông tin, xem phần liên quan trong *Certified Kubernetes Administrator (CKA) Study Guide* hoặc tài liệu Kubernetes. Tôi có nói về các khía cạnh bảo mật khi sử dụng ConfigMap và Secret trong container ở phần “Cấu hình Container bằng ConfigMap hoặc Secret”.

Kỳ thi CKS nhấn mạnh hơn vào các khía cạnh chuyên sâu của việc quản lý Secret. Một trong những kịch bản đó, mà chúng ta đã đề cập, là việc xử lý một Secret bạn có thể gán cho service account. Hãy xem lại “Tạo Secret cho một service account” để ôn lại chủ đề này. Vì chúng ta sẽ không thảo luận tất cả các loại Secret dựng sẵn ở đây, bạn nên đọc thêm về mục đích và cách tạo chúng trong phần liên quan của tài liệu Kubernetes.

Nơi lưu trữ trung tâm cho các cặp key-value của Secret là etcd. Hãy xem các vấn đề tiềm ẩn có thể phát sinh nếu kẻ tấn công giành được quyền truy cập vào backing store chứa dữ liệu cluster của Kubernetes.

### Kịch bản: Kẻ tấn công giành quyền truy cập vào node chạy etcd

etcd chạy ở đâu phụ thuộc vào topology của Kubernetes cluster. Trong kịch bản này, chúng ta giả định etcd chạy trên control plane node. Mọi dữ liệu lưu trong etcd đều tồn tại ở dạng không mã hóa, nên quyền truy cập vào control plane node cho phép đọc Secret ở dạng plain text. Hình 5-3 cho thấy kẻ tấn công giành quyền truy cập vào control plane node và do đó truy cập được các Secret không mã hóa trong etcd.

![Hình 5-3. Kẻ tấn công giành quyền truy cập vào etcd để đọc Secret](images/05-minimizing-microservice-vulnerabilities/fig-03.png)

*Hình 5-3. Kẻ tấn công giành quyền truy cập vào etcd để đọc Secret*

Một cách để giảm thiểu tình huống này là mã hóa dữ liệu lưu trong etcd. Khi đó, việc truy cập etcd, dù bằng `etcdctl` hay đọc dữ liệu etcd từ filesystem, sẽ không còn làm lộ thông tin nhạy cảm ở dạng con người đọc được.

### Truy cập dữ liệu etcd

Chúng ta sẽ bắt đầu bằng việc cho thấy kẻ tấn công có thể đọc dữ liệu etcd như thế nào sau khi đăng nhập được vào control plane node. Trước tiên, chúng ta cần tạo một object Secret để lưu vào etcd. Dùng lệnh imperative sau để tạo một entry:

```bash
$ kubectl create secret generic app-config --from-literal=password=passwd123
secret/app-config created
```

Chúng ta đã tạo một Secret với cặp key-value `password=passwd123`. Mở shell vào control plane node bằng SSH. Bạn có thể dễ dàng dùng công cụ client của etcd là `etcdctl` để đọc một entry từ etcd.

> **Sử dụng công cụ client etcdctl của etcd**
>
> Rất có thể bạn chưa cài `etcdctl` trên control plane node. Hãy làm theo hướng dẫn cài đặt để có công cụ này. Trên Debian Linux, có thể cài bằng `sudo apt install etcd-client`. Để xác thực với etcd, bạn cần cung cấp các tùy chọn dòng lệnh bắt buộc `--cacert`, `--cert` và `--key`. Bạn có thể tìm các giá trị tương ứng trong file cấu hình của API server, thường nằm tại `/etc/kubernetes/manifests/kube-apiserver.yaml`. Các tham số cần tìm bắt đầu bằng prefix `--etcd`.

Lệnh sau dùng các tùy chọn CLI bắt buộc để đọc nội dung của object Secret có tên `app-config`. Output dưới đây hiển thị nội dung file ở định dạng hexadecimal. Tuy không rõ ràng 100%, bạn vẫn có thể nhận ra cặp key-value ở dạng plain text trong output:

```text
$ sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
--cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/\
etcd/server.key get /registry/secrets/default/app-config | hexdump -C
00000000  2f 72 65 67 69 73 74 72  79 2f 73 65 63 72 65 74  |/registry/secr
00000010  73 2f 64 65 66 61 75 6c  74 2f 61 70 70 2d 63 6f  |s/default/app-
00000020  6e 66 69 67 0a 6b 38 73  00 0a 0c 0a 02 76 31 12  |nfig.k8s.....v
00000030  06 53 65 63 72 65 74 12  d9 01 0a b7 01 0a 0a 61  |.Secret......
00000040  70 70 2d 63 6f 6e 66 69  67 12 00 1a 07 64 65 66  |pp-config....d
00000050  61 75 6c 74 22 00 2a 24  36 38 64 65 65 34 34 38  |ault".*$68dee4
00000060  2d 34 39 62 37 2d 34 34  32 66 2d 39 62 32 66 2d  |-49b7-442f-9b2
00000070  33 66 39 62 39 62 32 61  66 66 36 64 32 00 38 00  |3f9b9b2aff6d2
00000080  42 08 08 97 f8 a4 9b 06  10 00 7a 00 8a 01 65 0a  |B.........z..
00000090  0e 6b 75 62 65 63 74 6c  2d 63 72 65 61 74 65 12  |.kubectl-creat
000000a0  06 55 70 64 61 74 65 1a  02 76 31 22 08 08 97 f8  |.Update..v1".
000000b0  a4 9b 06 10 00 32 08 46  69 65 6c 64 73 56 31 3a  |.....2.FieldsV
000000c0  31 0a 2f 7b 22 66 3a 64  61 74 61 22 3a 7b 22 2e  |1./{"f:data":{
000000d0  22 3a 7b 7d 2c 22 66 3a  70 61 73 73 77 6f 72 64  |":{},"f:passwo
000000e0  22 3a 7b 7d 7d 2c 22 66  3a 74 79 70 65 22 3a 7b  |":{}},"f:type
000000f0  7d 7d 42 00 12 15 0a 08  70 61 73 73 77 6f 72 64  |}}B.....passwo
00000100  12 09 70 61 73 73 77 64  31 32 33 1a 06 4f 70 61  |..passwd123..O
00000110  71 75 65 1a 00 22 00 0a                           |que.."..|
```

Ở bước tiếp theo, chúng ta sẽ mã hóa Secret lưu trong etcd rồi kiểm tra lại các entry hiện có bằng cùng lệnh đó.

### Mã hóa dữ liệu etcd

Bạn có thể kiểm soát cách dữ liệu API được mã hóa trong etcd nhờ tùy chọn dòng lệnh `--encryption-provider-config` truyền cho process API server. Giá trị gán cho tham số này cần trỏ tới một file cấu hình định nghĩa object `EncryptionConfiguration`. Trước tiên chúng ta sẽ tạo file cấu hình, sau đó cấu hình process API server để sử dụng nó.

Sinh một key ngẫu nhiên 32 byte và mã hóa base64. Giá trị này cần cho việc cấu hình một thành phần gọi là provider trong encryption configuration:

```bash
$ head -c 32 /dev/urandom | base64
W68xlPT/VXcOSEZJvWeIvkGJnGfQNFpvZYfT9e+ZYuY=
```

Tiếp theo, chúng ta sẽ dùng key đã mã hóa base64 và gán nó cho một provider trong encryption configuration, như trong Ví dụ 5-12. Lưu nội dung vào file `/etc/kubernetes/enc/enc.yaml`.

**Ví dụ 5-12. YAML manifest cho encryption configuration**

```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources:
      - secrets # ❶
    providers:
      - aescbc:
          keys:
            - name: key1
              secret: W68xlPT/VXcOSEZJvWeIvkGJnGfQNFpvZYfT9e+ZYuY= # ❷
      - identity: {}
```

❶ Định nghĩa API resource cần được mã hóa trong etcd. Ở đây chúng ta chỉ mã hóa dữ liệu Secret.

❷ Key đã mã hóa base64 được gán cho một encryption provider AES-CBC.

Chỉnh sửa manifest tại `/etc/kubernetes/manifests/kube-apiserver.yaml`, YAML manifest định nghĩa cách chạy API server trong một Pod. Thêm tham số `--encryption-provider-config`, đồng thời định nghĩa Volume và mountpath của nó cho file cấu hình như sau:

```bash
$ sudo vim /etc/kubernetes/manifests/kube-apiserver.yaml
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
    - --encryption-provider-config=/etc/kubernetes/enc/enc.yaml
    volumeMounts:
    ...
    - name: enc
      mountPath: /etc/kubernetes/enc
      readonly: true
  volumes:
  ...
  - name: enc
    hostPath:
      path: /etc/kubernetes/enc
      type: DirectoryOrCreate
...
```

Pod chạy API server sẽ tự động khởi động lại. Quá trình này có thể mất vài phút. Khi đã khởi động lại hoàn toàn, bạn sẽ truy vấn được nó:

```bash
$ kubectl get pods -n kube-system
NAME                           READY   STATUS    RESTARTS   AGE
...
kube-apiserver-control-plane   1/1     Running   0          69s
```

Các Secret mới sẽ được mã hóa tự động. Các Secret hiện có cần được cập nhật. Bạn có thể chạy lệnh sau để cập nhật Secret trên tất cả namespace. Trong đó có Secret tên `app-config` ở namespace `default`:

```bash
$ kubectl get secrets --all-namespaces -o json | kubectl replace -f -
...
secret/app-config replaced
```

Chạy lại lệnh `etcdctl` đã dùng trước đó sẽ cho thấy provider `aescbc` đã được dùng để mã hóa dữ liệu. Giá trị password không còn đọc được ở dạng plain text nữa:

```text
$ sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt \
--cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/\
etcd/server.key get /registry/secrets/default/app-config | hexdump -C
00000000  2f 72 65 67 69 73 74 72  79 2f 73 65 63 72 65 74  |/registry/secr
00000010  73 2f 64 65 66 61 75 6c  74 2f 61 70 70 2d 63 6f  |s/default/app-
00000020  6e 66 69 67 0a 6b 38 73  3a 65 6e 63 3a 61 65 73  |nfig.k8s:enc:a
00000030  63 62 63 3a 76 31 3a 6b  65 79 31 3a ae 26 e9 c2  |cbc:v1:key1:.&
00000040  7b fd a2 74 30 24 85 61  3c 18 1e 56 00 a1 24 65  |{..t0$.a<..V.
00000050  52 3c 3f f1 24 43 9f 6d  de 5f b0 84 32 18 84 47  |R<?.$C.m._..2
00000060  d5 30 e9 64 84 22 f5 d0  0b 6f 02 af db 1d 51 34  |.0.d."...o...
00000070  db 57 c8 17 93 ed 9e 00  ea 9a 7b ec 0e 75 0c 49  |.W........{..u
00000080  6a e9 97 cd 54 d4 ae 6b  b6 cb 65 8a 5d 4c 3c 9c  |j...T..k..e.]L
00000090  db 9b ed bc ce bf 3c ef  f6 2e cb 6d a2 53 25 49  |......<....m.S
000000a0  d4 26 c5 4c 18 f3 65 bb  a8 4c 0f 8d 6e be 7b d3  |.&.L..e..L..n
000000b0  24 9b a8 09 9c bb a3 f9  53 49 78 86 f5 24 e7 10  |$.......SIx..$
000000c0  ad 05 45 b8 cb 31 bd 38  b6 5c 00 02 b2 a4 62 13  |..E..1.8.\...
000000d0  d5 82 6b 73 79 97 7e fa  2f 5d 3b 91 a0 21 50 9d  |..ksy.~./];..
000000e0  77 1a 32 44 e1 93 9b 9c  be bf 49 d2 f9 dc 56 23  |w.2D......I..
000000f0  07 a8 ca a5 e3 e7 d1 ae  9c 22 1f 98 b1 63 b8 73  |........."...c
00000100  66 3f 9f a5 6a 45 60 a7  81 eb 32 e5 42 4d 2b fd  |f?..jE`...2.BM
00000110  65 6c c2 c7 74 9f 1d 6a  1c 24 32 0e 7a 94 a2 60  |el..t..j.$2.z
00000120  22 77 58 c9 69 c3 55 72  e8 fb 0b 63 9d 7f 04 31  |"wX.i.Ur...c.
00000130  00 a2 07 76 af 95 4e 03  0a 92 10 b8 bb 1e 89 94  |...v..N......
00000140  45 60 01 45 bf d7 95 df  ff 2e 9e 31 0a           |E`.E.......1.
0000014d
```

Để biết thêm chi tiết về mã hóa dữ liệu etcd, hãy tham khảo tài liệu Kubernetes. Ở đó, bạn sẽ tìm thấy thông tin bổ sung về các encryption provider khác, cách rotate decryption key, và quy trình cần cân nhắc đối với thiết lập cluster high-availability (HA).

## Tìm hiểu Container Runtime Sandbox

Container chạy trong một container runtime được cô lập khỏi môi trường host. Process hoặc ứng dụng chạy trong container có thể tương tác với kernel bằng cách thực hiện syscall. Chúng ta có thể có nhiều container (do các Pod điều khiển) chạy trên cùng một node của Kubernetes cluster và do đó dùng chung một kernel. Trong một số điều kiện nhất định, các lỗ hổng có thể dẫn đến tình huống một process đang chạy container “thoát ra” (break out) khỏi môi trường cô lập của nó và truy cập vào một container khác chạy trên cùng máy host. Một *container runtime sandbox* chạy song song với container runtime thông thường nhưng bổ sung thêm một lớp bảo mật bằng cách siết chặt việc cô lập process.

Có một vài trường hợp sử dụng mà việc dùng container runtime sandbox là hợp lý. Ví dụ, Kubernetes cluster của bạn xử lý workload của nhiều khách hàng khác nhau trên cùng một hạ tầng, gọi là môi trường multi-tenant. Một lý do khác để muốn dựa vào sự cô lập container mạnh hơn là bạn có thể không tin tưởng process hoặc ứng dụng chạy trong container image, và nên như vậy nếu bạn đã pull container image từ một registry công khai và không thể xác minh người tạo ra nó hoặc hành vi runtime của nó.

### Kịch bản: Kẻ tấn công giành quyền truy cập vào một container khác

Trong kịch bản này, chúng ta đối mặt với một developer pull container image từ một registry công khai, được một Pod tham chiếu. Container chưa được quét lỗ hổng bảo mật. Kẻ tấn công có thể push một tag mới của container image thực thi mã độc. Sau khi một container được khởi tạo từ image, mã độc chạy trong kernel group của container 1 có thể truy cập process đang chạy trong container 2. Như bạn thấy trong Hình 5-4, cả hai container dùng chung kernel của hệ thống host.

![Hình 5-4. Kẻ tấn công giành quyền truy cập vào một container khác](images/05-minimizing-microservice-vulnerabilities/fig-04.png)

*Hình 5-4. Kẻ tấn công giành quyền truy cập vào một container khác*

Nói chung, tin tưởng mù quáng vào container image công khai không phải là ý hay. Một cách để bảo đảm container image như vậy chạy với mức cô lập cao hơn là dùng container runtime sandbox. Phần tiếp theo sẽ giới thiệu với bạn hai bản hiện thực, cả hai đều được chương trình thi nhắc đến tường minh.

### Các bản hiện thực Container Runtime Sandbox hiện có

Trong cuốn sách này, chúng ta chỉ nói về hai bản hiện thực container runtime sandbox là Kata Containers và gVisor. Kata Containers đạt được sự cô lập container bằng cách chạy chúng trong một máy ảo nhẹ. gVisor đi theo hướng khác. Về thực chất, nó hiện thực một Linux kernel chạy trên hệ thống host. Do đó, syscall không còn được dùng chung giữa tất cả container trên hệ thống host nữa.

Việc thảo luận sâu hơn về tập tính năng hoặc trường hợp sử dụng cụ thể của các bản hiện thực container runtime sandbox đó vượt ra ngoài phạm vi cuốn sách. Chúng ta chỉ tìm hiểu cách dùng một giải pháp làm ví dụ, đó là gVisor, và cách gắn nó vào Kubernetes. Hãy xem bài nói chuyện “Kata Containers and gVisor: a Quantitative Comparison” để có so sánh chuyên sâu.

### Cài đặt và cấu hình gVisor

Các hướng dẫn sau mô tả những bước cần thiết để cài gVisor trên Linux bằng trình quản lý package `apt`. Bạn sẽ cần lặp lại các bước này trên tất cả máy host được khai báo là worker node. Trong kỳ thi, bạn sẽ không phải cài gVisor hay Kata Containers. Bạn có thể giả định rằng container runtime sandbox đã được cài đặt và cấu hình sẵn.

Bắt đầu bằng việc cài các dependency cho gVisor bằng lệnh sau:

```bash
$ sudo apt-get update && \
  sudo apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg
```

Tiếp theo, cấu hình key dùng để ký các archive và repository. Như bạn thấy trong các lệnh sau, gVisor được lưu trữ trên Google storage:

```bash
$ curl -fsSL https://gvisor.dev/archive.key | sudo gpg --dearmor -o /usr/share/\
keyrings/gvisor-archive-keyring.gpg
$ echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/\
gvisor-archive-keyring.gpg] https://storage.googleapis.com/gvisor/releases \
release main" | sudo tee /etc/apt/sources.list.d/gvisor.list > /dev/null
```

gVisor bao gồm một runtime theo chuẩn Open Container Initiative (OCI) gọi là runsc. Runtime runsc tích hợp với các công cụ như Docker và Kubernetes để chạy container runtime sandbox. Lệnh sau cài file thực thi từ repository:

```bash
$ sudo apt-get update && sudo apt-get install -y runsc
```

Giả sử chúng ta đang dùng containerd làm container runtime. Bạn cần thêm một số cấu hình vào containerd để nó nhận biết runsc. Bạn có thể tìm hướng dẫn tương tự cho các container runtime khác trong tài liệu gVisor:

```bash
$ cat <<EOF | sudo tee /etc/containerd/config.toml
version = 2
[plugins."io.containerd.runtime.v1.linux"]
  shim_debug = true
[plugins."io.containerd.grpc.v1.cri".containerd.runtimes.runc]
  runtime_type = "io.containerd.runc.v2"
[plugins."io.containerd.grpc.v1.cri".containerd.runtimes.runsc]
  runtime_type = "io.containerd.runsc.v1"
EOF
```

Cuối cùng, khởi động lại containerd để các thay đổi có hiệu lực:

```bash
$ sudo systemctl restart containerd
```

Chúng ta đã cài đặt thành công gVisor và giờ có thể cấu hình Pod để sử dụng nó.

### Tạo và sử dụng Runtime Class

Để dùng container runtime sandbox trong một Pod cần hai bước. Trước tiên, bạn cần tạo một runtime class. RuntimeClass là một Kubernetes API resource định nghĩa cấu hình của container runtime. Ví dụ 5-13 cho thấy YAML manifest của một container runtime trỏ tới runsc làm handler mà chúng ta đã đặt trong file cấu hình containerd trước đó.

**Ví dụ 5-13. YAML manifest định nghĩa runtime class dùng handler runsc**

```yaml
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc
```

Bây giờ chúng ta có thể tham chiếu tên runtime class, `gvisor`, trong cấu hình của Pod. Ví dụ 5-14 cho thấy một định nghĩa Pod gán runtime class bằng thuộc tính `spec.runtimeClassName`.

**Ví dụ 5-14. YAML manifest cho Pod dùng runtime class**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  runtimeClassName: gvisor
  containers:
  - name: nginx
    image: nginx:1.23.2
```

Tạo object runtime class và Pod bằng lệnh `apply`:

```bash
$ kubectl apply -f runtimeclass.yaml
runtimeclass.node.k8s.io/gvisor created
$ kubectl apply -f pod.yaml
pod/nginx created
```

Bạn có thể xác minh rằng container đang chạy với container runtime sandbox. Chỉ cần thực thi lệnh `dmesg` để xem kernel ring buffer. Output của lệnh sẽ nhắc đến gVisor, như dưới đây:

```bash
$ kubectl exec nginx -- dmesg
[    0.000000] Starting gVisor...
[    0.123202] Preparing for the zombie uprising...
[    0.415862] Rewriting operating system in Javascript...
[    0.593368] Reading process obituaries...
[    0.741642] Segmenting fault lines...
[    0.797360] Daemonizing children...
[    0.831010] Creating bureaucratic processes...
[    1.313731] Searching for needles in stacks...
[    1.455084] Constructing home...
[    1.834278] Gathering forks...
[    1.928142] Mounting deweydecimalfs...
[    2.109973] Setting up VFS...
[    2.157224] Ready!
```

## Tìm hiểu mã hóa Pod-to-Pod với mTLS

Trong “Sử dụng network policy để hạn chế giao tiếp Pod-to-Pod”, chúng ta đã nói về giao tiếp Pod-to-Pod. Một trong những điều quan trọng rút ra là mọi Pod đều có thể nói chuyện với bất kỳ Pod nào khác bằng cách nhắm tới địa chỉ IP ảo của nó, trừ khi bạn đặt một network policy hạn chế hơn. Mặc định, giao tiếp giữa hai Pod không được mã hóa.

TLS cung cấp khả năng mã hóa cho giao tiếp mạng, thường đi cùng giao thức HTTP. Đó là khi chúng ta nói về việc dùng giao thức HTTPS để gọi các trang web từ trình duyệt. Như một phần của quá trình xác thực, client đưa client certificate của mình cho server để chứng minh danh tính. Tuy nhiên, server không xác thực client.

Khi tải một trang web, danh tính của client, trong trường hợp này là trình duyệt, thường không quan trọng. Điều quan trọng là trang web chứng minh được danh tính của nó. Mutual TLS (mTLS) giống như TLS, nhưng cả hai phía đều phải xác thực. Cách tiếp cận này có các lợi ích sau. Thứ nhất, bạn đạt được giao tiếp an toàn nhờ mã hóa. Thứ hai, bạn có thể xác minh danh tính của client. Kẻ tấn công không thể dễ dàng mạo danh một Pod khác.

### Kịch bản: Kẻ tấn công nghe lén giao tiếp giữa hai Pod

Kẻ tấn công có thể lợi dụng hành vi mặc định là giao tiếp mạng Pod-to-Pod không mã hóa. Như bạn thấy trong Hình 5-5, kẻ tấn công thậm chí không cần đột nhập vào Pod. Họ có thể đơn giản là nghe lén giao tiếp Pod-to-Pod bằng cách mạo danh phía gửi hoặc phía nhận, trích xuất thông tin nhạy cảm, rồi dùng nó cho các vector tấn công cao cấp hơn.

![Hình 5-5. Kẻ tấn công nghe lén giao tiếp Pod-to-Pod](images/05-minimizing-microservice-vulnerabilities/fig-05.png)

*Hình 5-5. Kẻ tấn công nghe lén giao tiếp Pod-to-Pod*

Bạn có thể giảm thiểu tình huống này bằng cách thiết lập mTLS. Phần tiếp theo sẽ đề cập ngắn gọn các phương án để thực hiện điều đó.

### Áp dụng mTLS trong Kubernetes

Phần khó khi triển khai mTLS trong một Kubernetes cluster là quản lý certificate. Như bạn có thể hình dung, chúng ta sẽ phải xử lý rất nhiều certificate khi triển khai kiến trúc microservices. Các certificate đó thường được sinh bởi một certificate authority (CA) chính thức để bảo đảm chúng đáng tin cậy. Việc yêu cầu một certificate bao gồm gửi một certificate signing request (CSR) tới CA. Nếu CA phê duyệt yêu cầu, nó tạo certificate, sau đó ký và trả về. Nên gán vòng đời ngắn cho certificate trước khi nó cần được cấp lại. Quá trình đó gọi là certificate rotation.

Chưa thật rõ kỳ thi CKS yêu cầu bạn hiểu mTLS đến mức độ chi tiết nào. Quy trình chung để yêu cầu và phê duyệt một certificate được mô tả trong tài liệu Kubernetes.

Trong hầu hết trường hợp, các quản trị viên Kubernetes dựa vào một Kubernetes service mesh để triển khai mTLS thay vì tự triển khai thủ công. Một Kubernetes service mesh, chẳng hạn Linkerd hoặc Istio, là công cụ để bổ sung các chức năng xuyên suốt (cross-cutting) cho cluster, như observability và bảo mật.

Một phương án khác là dùng transparent encryption để bảo đảm traffic không đi trên đường truyền ở dạng không mã hóa. Một số CNI plugin phổ biến, như Calico và Cilium, đã bổ sung hỗ trợ WireGuard. WireGuard là một giải pháp Virtual Private Network (VPN) mã nguồn mở, nhẹ và an toàn, không yêu cầu cấu hình hay quản lý encryption key hoặc certificate. Nhiều đội ngũ ưa dùng WireGuard hơn service mesh vì nó dễ quản lý hơn.

Service mesh và WireGuard nằm ngoài phạm vi kỳ thi.

## Tóm tắt

Việc cưỡng chế các best practice bảo mật cho Pod là rất quan trọng. Trong chương này, chúng ta đã xem xét các phương án khác nhau. Chúng ta đã tìm hiểu security context và cách định nghĩa chúng ở cấp Pod và cấp container. Ví dụ, chúng ta có thể cấu hình security context cho một container để chạy với user không phải root và ngăn việc sử dụng privileged mode. Việc định nghĩa các thiết lập đó thường là trách nhiệm của developer. Pod Security Admission là một tính năng Kubernetes đưa các thiết lập bảo mật Pod tiến thêm một bước. Bạn có thể cấu hình tập trung sao cho Pod phải tuân theo những tiêu chuẩn bảo mật nhất định. Tiêu chuẩn bảo mật đã cấu hình có thể được cưỡng chế, audit, hoặc chỉ ghi log ra standard output. Gatekeeper là một dự án mã nguồn mở hiện thực chức năng của Open Policy Agent cho Kubernetes. Bạn không chỉ quản trị được cấu hình của object Pod mà còn có thể áp dụng policy cho các loại object khác tại thời điểm tạo.

Các cặp key-value do Secret định nghĩa được lưu trong etcd ở dạng plain text. Bạn nên cấu hình mã hóa cho etcd để bảo đảm kẻ tấn công không thể đọc dữ liệu nhạy cảm từ đó. Để bật mã hóa, hãy tạo một YAML manifest cho EncryptionConfiguration, rồi truyền nó cho process API server bằng tùy chọn dòng lệnh `--encryption-provider-config`.

Container runtime sandbox giúp cô lập process và ứng dụng ở mức mạnh hơn so với container runtime thông thường. Các dự án Kata Containers và gVisor là những bản hiện thực của container runtime sandbox như vậy, có thể được cài đặt và cấu hình để làm việc với Kubernetes. Chúng ta đã thử gVisor. Sau khi cài đặt và cấu hình gVisor, bạn cần tạo một object RuntimeClass trỏ tới runsc. Trong cấu hình Pod, hãy trỏ tới object RuntimeClass theo tên.

Mặc định, giao tiếp Pod-to-Pod không được mã hóa và không được xác thực. Mutual TLS làm cho quá trình này an toàn hơn. Các Pod giao tiếp với nhau cần cung cấp certificate để chứng minh danh tính. Triển khai mTLS cho một cluster có hàng trăm microservice là một công việc tẻ nhạt. Mỗi Pod chạy một microservice cần sử dụng một certificate đã được phê duyệt từ một Client Authority. Service mesh giúp bổ sung mTLS như một tính năng cho Kubernetes cluster.

## Những điểm cốt yếu cho kỳ thi

*Thực hành sử dụng các tính năng cốt lõi của Kubernetes và công cụ bên ngoài để quản trị các thiết lập bảo mật.*

Trong chương này, chúng ta đã xem xét các thiết lập bảo mật cấp OS và cách quản trị chúng bằng các tính năng cốt lõi và công cụ bên ngoài khác nhau. Bạn cần hiểu các phương án, lợi ích và hạn chế của chúng, và có khả năng áp dụng chúng để hiện thực các yêu cầu theo ngữ cảnh. Hãy thực hành sử dụng security context, Pod Security Admission và Open Policy Agent Gatekeeper. Hệ sinh thái Kubernetes còn cung cấp nhiều công cụ khác trong lĩnh vực này. Bạn cứ tự khám phá để mở rộng tầm hiểu biết.

*Hiểu cách etcd quản lý dữ liệu Secret.*

Kỳ thi CKA đã bao gồm quy trình tạo và dùng Secret để inject dữ liệu cấu hình nhạy cảm vào Pod. Tôi giả định rằng bạn đã biết cách làm việc này. Mọi cặp key-value của Secret đều được lưu trong etcd. Hãy mở rộng kiến thức về quản lý Secret bằng cách học cách mã hóa etcd, để kẻ tấn công có quyền truy cập vào host chạy etcd không thể đọc thông tin ở dạng plain text.

*Biết cách cấu hình việc sử dụng container runtime sandbox.*

Container runtime sandbox giúp bổ sung sự cô lập chặt chẽ hơn cho container. Bạn sẽ không phải cài đặt một container runtime sandbox, chẳng hạn Kata Containers hoặc gVisor. Bạn cần hiểu quy trình cấu hình container runtime sandbox nhờ object RuntimeClass và cách gán RuntimeClass cho Pod theo tên.

*Nắm được khái niệm mTLS.*

Thiết lập mTLS cho tất cả microservice chạy trong Pod có thể cực kỳ tẻ nhạt do phải quản lý certificate. Đối với kỳ thi, hãy hiểu trường hợp sử dụng chung khi muốn thiết lập mTLS cho giao tiếp Pod-to-Pod. Tuy vậy, nhiều khả năng bạn không phải thực sự triển khai nó thủ công. Các Kubernetes cluster production dùng service mesh để cung cấp mTLS như một tính năng.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Pod tên `busybox-security-context` với container image `busybox:1.28` chạy lệnh `sh -c sleep 1h`. Thêm một Volume kiểu `emptydir` và mount vào đường dẫn `/data/test`. Cấu hình một security context với các thuộc tính sau: `runAsUser: 1000`, `runAsGroup: 3000` và `fsGroup: 2000`. Ngoài ra, đặt thuộc tính `allowPrivilegeEscalation` thành `false`.

   Mở shell vào container, chuyển đến thư mục `/data/test` và tạo file tên `hello.txt`. Kiểm tra group được gán cho file. Giá trị là gì? Thoát khỏi container.

2. Tạo một rule Pod Security Admission (PSA). Trong namespace tên `audited`, tạo một Pod Security Standard (PSS) với level `baseline`, được hiển thị ra console.

   Thử tạo một Pod trong namespace vi phạm PSS và sinh ra thông báo trên console log. Bạn có thể đặt tên, container image và cấu hình bảo mật bất kỳ. Pod có được tạo không? Cần cấu hình level PSA nào để ngăn việc tạo Pod?

3. Cài Gatekeeper trên cluster của bạn. Tạo một object Gatekeeper ConstraintTemplate định nghĩa số replica tối thiểu và tối đa do một ReplicaSet điều khiển. Khởi tạo một object Constraint sử dụng ConstraintTemplate đó. Đặt số replica tối thiểu là 3 và tối đa là 10.

   Tạo một object Deployment đặt số replica là 15. Gatekeeper không được cho phép tạo Deployment, ReplicaSet và Pod. Một thông báo lỗi phải được hiển thị. Thử tạo lại object Deployment nhưng với số replica là 7. Xác minh rằng tất cả object đã được tạo thành công.

4. Cấu hình mã hóa cho etcd bằng provider `aescbc`. Tạo một object Secret mới kiểu `Opaque`. Cung cấp cặp key-value `api-key=YZvkiWUkycvspyGHk3fQRAkt`. Truy vấn giá trị của Secret bằng etcdctl. Giá trị đã mã hóa là gì?

5. Chuyển đến thư mục *app-a/ch05/gvisor* của GitHub repository *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Cluster gồm một control plane node tên `kube-control-plane` và một worker node tên `kube-worker-1`. Khi xong, tắt cluster bằng `vagrant destroy -f`.

   gVisor đã được cài trong VM `kube-worker-1`. Mở shell vào VM và tạo một object RuntimeClass tên `container-runtime-sandbox` với runsc làm handler. Sau đó tạo một Pod tên `nginx` với container image `nginx:1.23.2` và gán RuntimeClass cho nó.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng cách làm các CKS lab tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng thì bạn mới chuyển sang bước tiếp theo. Nếu bị tắc, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Configuring Pod Security Context Attributes
> - Creating a Pod Security Admission (PSA) Rule
> - Governing Object Creation with OPA Gatekeeper
> - Configuring Encryption for etcd Using the Specific Provider
> - Creating a Secret and Consuming It from a Pod
> - Creating a RuntimeClass for gVisor and Using It in a Pod
