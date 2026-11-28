# Chương 20. Security Contexts

Chạy một Pod trong Kubernetes mà không triển khai các biện pháp bảo mật chặt chẽ hơn có thể gây ra rủi ro bảo mật. Nếu không có các biện pháp này, kẻ tấn công có khả năng giành được quyền truy cập vào hệ thống host hoặc thực hiện các hành vi độc hại, chẳng hạn như truy cập các file chứa dữ liệu nhạy cảm. *Security context* định nghĩa các thiết lập về đặc quyền (privilege) và kiểm soát truy cập cho container như một phần của đặc tả Pod. Danh sách sau đưa ra một số ví dụ về các tham số liên quan đến bảo mật:

- User ID dùng để chạy Pod và/hoặc container
- Group ID dùng cho việc truy cập filesystem
- Cấp cho một process đang chạy bên trong container một số đặc quyền của user root nhưng không phải tất cả

Chương này sẽ cung cấp cho bạn cái nhìn tổng quan về việc định nghĩa security context và thấy được tác động runtime của chúng trong thực tế. Do phạm vi các thiết lập bảo mật rất rộng, chúng ta sẽ không thể thảo luận hết tất cả. Bạn sẽ tìm thấy thêm các trường hợp sử dụng và tùy chọn cấu hình trong tài liệu Kubernetes.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand SecurityContext (Hiểu về SecurityContext)

## Làm việc với Security Context

Security context không phải là một primitive của Kubernetes. Nó được mô hình hóa như một tập các thuộc tính nằm dưới chỉ thị `securityContext` trong đặc tả Pod. Các thiết lập bảo mật được định nghĩa ở cấp Pod áp dụng cho tất cả các container chạy trong Pod. Khi được áp dụng cho một container đơn lẻ, nó sẽ không ảnh hưởng đến các container khác chạy trong cùng Pod.

- Bạn có thể áp dụng thiết lập bảo mật cho tất cả các container của một Pod bằng thuộc tính `spec.securityContext`.
- Đối với từng container riêng lẻ, bạn có thể áp dụng thiết lập bảo mật bằng thuộc tính `spec.containers[].securityContext`.

Hình 20-1 cho thấy việc sử dụng các thiết lập bảo mật `runAsUser` và `fsGroup` được áp dụng ở cấp Pod và cấp container. Một phần sau sẽ mô tả tác động runtime của các thiết lập đó qua ví dụ.

![Hình 20-1. Áp dụng thiết lập bảo mật ở cấp Pod và cấp container](images/20-security-contexts/fig-01.png)

*Hình 20-1. Áp dụng thiết lập bảo mật ở cấp Pod và cấp container*

Một số thuộc tính security context có sẵn ở cả cấp Pod và cấp container. Nếu bạn định nghĩa cùng một security context ở cả hai cấp thì giá trị được gán ở cấp container sẽ được ưu tiên. Hình 20-2 cho thấy việc ghi đè một giá trị security context ở cấp container cho container có tên `nginx`. Với container đó, giá trị 2000 sẽ được áp dụng.

![Hình 20-2. Ghi đè một thuộc tính security context ở cấp container](images/20-security-contexts/fig-02.png)

*Hình 20-2. Ghi đè một thuộc tính security context ở cấp container*

Để biết thêm thông tin về chi tiết các thuộc tính bảo mật ở cấp Pod, hãy xem PodSecurityContext API. Các thuộc tính bảo mật ở cấp container có thể được tìm thấy trong SecurityContext API.

> **Áp dụng security context cho Pod template của Deployment**
>
> Định nghĩa của một Deployment áp dụng các thuộc tính security context theo cùng cách như một định nghĩa Pod thông thường. Bạn sẽ dùng cùng các thuộc tính ở cấp Pod và cấp container trong phần Pod template của Deployment.

Việc định nghĩa các tham số liên quan đến bảo mật bằng security context luôn chỉ giới hạn ở một container. Hệ sinh thái Kubernetes cung cấp những cách khác để cải thiện hoặc quản trị bảo mật cho ứng dụng, một số trong đó gắn trực tiếp với khái niệm security context. Ví dụ, bạn có thể dùng Pod Security Admission để bắt buộc các thiết lập bảo mật mong muốn cho tất cả các Pod trong một namespace.

### Định nghĩa Security Context ở cấp Pod

Container image có thể định nghĩa các chỉ thị liên quan đến bảo mật để giảm bề mặt tấn công cho container đang chạy. Mặc định, container chạy với đặc quyền root, vốn cung cấp quyền truy cập tối cao vào tất cả các process và filesystem của container. Theo best practice, bạn nên viết Dockerfile tương ứng sao cho container được chạy với một user ID khác 0 nhờ chỉ thị `USER`. Có nhiều cách khác để bảo mật container ở cấp container, nhưng chúng ta sẽ không đi sâu hơn ở đây. Hãy tham khảo *Container Security* của Liz Rice (O'Reilly) để biết thêm thông tin.

Để làm rõ hơn chức năng của security context, hãy xem một trường hợp sử dụng. Một số image, như image của reverse-proxy server mã nguồn mở NGINX, phải được chạy với user root. Giả sử bạn muốn bắt buộc rằng container không thể chạy với user root như một chiến lược bảo mật hợp lý. YAML manifest trong Ví dụ 20-1 định nghĩa cấu hình bảo mật ở cấp Pod như một phần tử con trực tiếp của thuộc tính `spec`. Nếu bạn chạy các container khác bên trong Pod, thiết lập `runAsNonRoot` cũng sẽ áp dụng cho chúng.

**Ví dụ 20-1. Thiết lập security context ở cấp container cho image NGINX**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-non-root
spec:
  securityContext:
    runAsNonRoot: true
  containers:
  - image: nginx:1.25.3
    name: secured-container
```

❶ Bắt buộc dùng một user không phải root để chạy container.

Việc tạo Pod từ manifest này sẽ hoạt động như mong đợi:

```bash
$ kubectl apply -f container-nginx-root-user.yaml
pod/nginx-non-root created
```

Đáng tiếc là image này không tương thích. Container thất bại trong quá trình khởi động với trạng thái `CreateContainerConfigError`:

```text
$ kubectl get pod nginx-non-root
NAME                   READY     STATUS                               RESTARTS      AGE
nginx-non-root         0/1       CreateContainerConfigError           0             7s
```

Bạn sẽ tìm thấy nguyên nhân gốc của sự cố này trong event log:

```text
$ kubectl describe pod nginx-non-root
...
Events:
Type        Reason         Age                    From                    Message
----        ------         ----                   ----                    -------
Normal      Scheduled      <unknown>              default-scheduler       Successfully assig
                                                                          default/non-root t
                                                                          minikube
Normal      Pulling        18s                    kubelet, minikube       Pulling image \
                                                                          "nginx:1.25.3"
Normal      Pulled         14s                    kubelet, minikube       Successfully pulle
                                                                          image "nginx:1.25.
Warning     Failed         0s (x3 over 14s) kubelet, minikube             Error: container h
                                                                          runAsNonRoot and i
                                                                          will run as root
```

Có những image NGINX thay thế không yêu cầu chạy với user root. Một ví dụ là bitnami/nginx. Khi xem kỹ `Dockerfile` đã tạo ra image này, bạn sẽ thấy container chạy với user ID 1001. Ví dụ 20-2 cho thấy cách dùng image của Bitnami.

**Ví dụ 20-2. Thiết lập security context ở cấp container cho image NGINX của Bitnami**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: bitnami-ngnix-non-root
spec:
  securityContext:
    runAsNonRoot: true
  containers:
  - image: bitnami/nginx:1.25.3
    name: secured-container
```

Khởi động container với chỉ thị `runAsNonRoot` sẽ hoạt động bình thường:

```bash
$ kubectl apply -f container-bitnami-nginx-root-user.yaml
pod/bitnami-ngnix-non-root created
```

Container sẽ hiển thị trạng thái "Running":

```text
$ kubectl get pod nginx-non-root
NAME                     READY   STATUS                  RESTARTS       AGE
bitnami-ngnix-non-root           1/1        Running      0              7s
```

Container có thể được thực thi với user ID do container image đặt, điều mà bạn dễ dàng kiểm tra bằng cách chạy lệnh sau bên trong container:

```bash
$ kubectl exec -it bitnami-ngnix-non-root -- id -u
1001
```

Output của lệnh hiển thị user ID 1001, một user ID không phải root.

### Định nghĩa Security Context ở cấp container

Bạn có thể áp đặt nhiều hạn chế bảo mật khác lên một container chạy trong Kubernetes. Ví dụ, bạn có thể muốn đặt kiểm soát truy cập cho file và thư mục. Giả sử rằng mỗi khi một file được tạo trên filesystem, chủ sở hữu của file phải là group ID tùy ý 3500. YAML manifest trong Ví dụ 20-3 gán các thiết lập security context ở cấp container.

**Ví dụ 20-3. Thiết lập security context ở cấp container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: fs-secured
spec:
  containers:
  - image: nginx:1.25.3
    name: secured-container
    securityContext:
      fsGroup: 3500
    volumeMounts:
    - name: data-volume
      mountPath: /data/app
  volumes:
  - name: data-volume
    emptyDir: {}
```

Tạo object Pod từ file manifest và kiểm tra trạng thái. Pod sẽ chuyển sang trạng thái "Running":

```text
$ kubectl apply -f pod-file-system-group.yaml
pod/fs-secured created
$ kubectl get pods
NAME              READY    STATUS       RESTARTS      AGE
fs-secured        1/1      Running      0             24s
```

Bạn có thể dễ dàng kiểm chứng tác động của việc đặt filesystem group ID. Hãy mở một interactive shell vào container, di chuyển đến volume đã mount và tạo một file mới:

```text
$ kubectl exec -it fs-secured -- /bin/sh
# cd /data/app
# touch logs.txt
# ls -l
-rw-r--r-- 1 root 3500 0 Jul           9 01:41 logs.txt
```

Kiểm tra quyền sở hữu của file sẽ cho thấy group ID 3500 được tự động gán cho nó.

### Định nghĩa Security Context ở cả cấp Pod và cấp container

Cuối cùng, hãy minh họa hành vi ghi đè ở cấp container khi bạn đã định nghĩa cùng một thuộc tính ở cấp Pod. Ví dụ 20-4 cho thấy định nghĩa của `runAsNonRoot` ở cả hai cấp.

**Ví dụ 20-4. Thiết lập security context ở cấp Pod và cấp container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: non-root-user-override
spec:
  securityContext:
    runAsNonRoot: true
  containers:
  - image: nginx:1.25.3
    name: root
    securityContext:
      runAsNonRoot: false
  - image: bitnami/nginx:1.25.3
    name: non-root
```

❶ Gán giá trị mặc định `true` cho tất cả các container của Pod.

❷ Giá trị `false` sẽ được ưu tiên mặc dù `true` đã được gán ở cấp Pod.

Tạo object Pod từ file manifest:

```bash
$ kubectl apply -f pod-non-root-user-override.yaml
pod/non-root-user-override created
```

Mở một interactive shell vào container và thực thi lệnh hiển thị user ID đang chạy container:

```bash
$ kubectl exec -it -c root non-root-user-override -- id -u
0
$ kubectl exec -it -c non-root non-root-user-override -- id -u
1001
```

Container `root` trả về giá trị 0, là user ID của user root. Container `non-root` trả về user ID 1001, là ID do chính container image đặt.

## Tóm tắt

Việc bắt buộc các best practice về bảo mật cho Pod là rất quan trọng. Chương này đã trình bày khái niệm security context. Với sự trợ giúp của security context, bạn có thể kiểm soát quyền của container khi truy cập các đối tượng như file, chạy container ở chế độ privileged và unprivileged, chỉ định Linux capability, và nhiều hơn nữa.

Security context có thể được khai báo ở cấp Pod và cấp container. Cấp Pod áp dụng các thiết lập bảo mật được cung cấp cho tất cả các container trong Pod. Cấp container chỉ áp dụng cho từng container riêng lẻ. Thiết lập bảo mật ở cấp container sẽ ghi đè thiết lập bảo mật ở cấp Pod nếu cùng một thuộc tính được chỉ định ở cả hai cấp.

## Những điểm cốt yếu cho kỳ thi

*Thử nghiệm các tùy chọn có sẵn của security context*

Tài liệu người dùng và tài liệu API của Kubernetes là điểm khởi đầu tốt để khám phá các tùy chọn của security context. Bạn sẽ thấy có sự chồng lấn giữa các tùy chọn có sẵn trong PodSecurityContext API và SecurityContext API. Khi làm qua các trường hợp sử dụng khác nhau được giải quyết bằng một tùy chọn security context, hãy kiểm chứng kết quả bằng cách chạy một thao tác lẽ ra phải được cho phép hoặc bị cấm.

*Hiểu hệ quả của việc định nghĩa security context ở cấp Pod và cấp container*

Bạn có thể định nghĩa security context ở cấp Pod bằng `spec.securityContext`, và ở cấp container bằng `spec.containers[].securityContext`. Nếu được định nghĩa ở cấp Pod, các thiết lập có thể bị ghi đè bằng cách chỉ định chúng với một giá trị khác ở cấp container. Kỳ thi có thể đặt bạn trước những Pod đã tồn tại có đặt security context ở cả hai cấp. Hãy hiểu giá trị nào sẽ có hiệu lực.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Định nghĩa một Pod có tên `busybox-security-context` sử dụng image `busybox:1.36.1` cho một container duy nhất chạy lệnh `sh -c sleep 1h`.

   Thêm một ephemeral Volume kiểu `emptyDir`. Mount Volume vào container tại */data/test*.

   Định nghĩa một security context để chạy container với user ID 1000, group ID 3000 và filesystem group ID 2000. Đảm bảo rằng container không cho phép leo thang đặc quyền (privilege escalation).

   Tạo object Pod và đảm bảo rằng nó chuyển sang trạng thái "Running".

   Mở một shell vào container đang chạy và tạo một file mới có tên *logs.txt* trong thư mục */data/test*. User ID và group ID của file là gì?

2. Tạo một Deployment có tên `nginx` trong namespace `h20` với 3 replica. Pod template phải sử dụng image `nginx:1.25.3-alpine`.

   Sử dụng security context, gán Linux capability `drop` cho Pod template đó. Thuộc tính cho các drop capability phải dùng giá trị `all`.

   Tạo object Deployment và kiểm tra các replica của nó. NGINX có hoạt động như mong đợi không?

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đề cập đến nội dung của chương này:
>
> - Defining a Security Context for a Container
