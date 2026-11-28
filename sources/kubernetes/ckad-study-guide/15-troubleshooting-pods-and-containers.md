# Chương 15. Troubleshooting Pods và Containers

Khi vận hành một ứng dụng trên cluster Kubernetes production, sự cố gần như là điều không thể tránh khỏi. Bạn không thể phó mặc hoàn toàn công việc này cho quản trị viên Kubernetes — với tư cách là một application developer, bạn có trách nhiệm phải biết cách troubleshooting các vấn đề của những Kubernetes object mà chính bạn đã thiết kế và triển khai.

Trong chương này, chúng ta sẽ xem xét các chiến lược troubleshooting giúp xác định nguyên nhân gốc rễ (root cause) của một vấn đề, để từ đó bạn có thể hành động và khắc phục sự cố một cách phù hợp. Các chiến lược được trình bày ở đây bắt đầu từ góc nhìn tổng quan của một Kubernetes object, rồi đi sâu vào chi tiết khi cần.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến các mục tiêu sau:
>
> - Use provided tools to monitor Kubernetes applications (Sử dụng các công cụ được cung cấp để giám sát ứng dụng Kubernetes)
> - Utilize container logs (Tận dụng log của container)
> - Debugging in Kubernetes (Debugging trong Kubernetes)

## Troubleshooting Pod

Trong hầu hết các trường hợp, việc tạo một Pod không gặp vấn đề gì. Bạn chỉ cần chạy lệnh `run`, `create` hoặc `apply` để khởi tạo Pod. Nếu YAML manifest được viết đúng, Kubernetes sẽ chấp nhận yêu cầu của bạn, và vì vậy người ta thường mặc định rằng mọi thứ hoạt động như mong đợi. Để xác minh hành vi đúng, việc đầu tiên bạn nên làm là kiểm tra thông tin runtime tổng quan của Pod. Thao tác này có thể liên quan đến các Kubernetes object khác, chẳng hạn một Deployment chịu trách nhiệm rollout nhiều replica của một Pod.

### Lấy thông tin tổng quan

Để lấy thông tin, hãy chạy lệnh `kubectl get pods` nếu chỉ muốn xem các Pod đang chạy trong namespace, hoặc lệnh `kubectl get all` để lấy các loại object nổi bật nhất trong namespace (bao gồm cả Deployment). Bạn sẽ muốn chú ý đến các cột `READY`, `STATUS` và `RESTARTS`. Trong trường hợp lý tưởng, số container ở trạng thái ready khớp với số container bạn đã định nghĩa trong `spec`. Với một Pod chỉ có một container, cột `READY` sẽ hiển thị 1/1.

Status nên là `Running` để cho biết Pod đã vào đúng trạng thái trong vòng đời của nó. Hãy lưu ý rằng hoàn toàn có khả năng một Pod hiển thị trạng thái `Running` nhưng ứng dụng thực ra lại không hoạt động đúng. Nếu số lần restart lớn hơn 0, bạn có thể muốn kiểm tra logic của liveness probe (nếu có định nghĩa) và xác định lý do vì sao cần phải restart.

Pod sau đây có status `ErrImagePull` và có 0/1 container sẵn sàng nhận traffic đến. Nói ngắn gọn, Pod này đang gặp vấn đề:

```text
$ kubectl get pods
NAME              READY   STATUS         RESTARTS   AGE
misbehaving-pod   0/1     ErrImagePull   0          2s
```

Sau một thời gian làm việc với Kubernetes, bạn sẽ tự động nhận ra các tình trạng lỗi phổ biến. Bảng 15-1 liệt kê một số status lỗi đó và giải thích cách khắc phục.

**Bảng 15-1. Các status lỗi phổ biến của Pod**

| Status | Nguyên nhân gốc rễ | Cách khắc phục khả dĩ |
|---|---|---|
| `ImagePullBackOff` hoặc `ErrImagePull` | Không thể pull image từ registry. | Kiểm tra tên image có đúng không, kiểm tra tên image có tồn tại trong registry không, xác minh kết nối mạng từ node tới registry, đảm bảo authentication hợp lệ. |
| `CrashLoopBackOff` | Ứng dụng hoặc command chạy trong container bị crash. | Kiểm tra command được thực thi trong container, đảm bảo image có thể chạy đúng (ví dụ, bằng cách tạo một container với Docker). |
| `CreateContainerConfigError` | Không tìm thấy ConfigMap hoặc Secret mà container tham chiếu tới. | Kiểm tra tên của configuration object có đúng không, xác minh configuration object có tồn tại trong namespace không. |

### Kiểm tra events

Có thể bạn sẽ không gặp bất kỳ status lỗi nào kể trên. Nhưng vẫn có khả năng Pod gặp vấn đề về cấu hình. Bạn có thể lấy thông tin chi tiết về Pod bằng lệnh `kubectl describe pod` để kiểm tra các event của nó.

Output sau đây thuộc về một Pod cố gắng mount một Secret không tồn tại. Thay vì hiển thị một thông báo lỗi cụ thể, Pod bị kẹt ở status `ContainerCreating`:

```text
$ kubectl get pods
NAME             READY     STATUS                    RESTARTS      AGE
secret-pod       0/1       ContainerCreating         0             4m57s
$ kubectl describe pod secret-pod
...
Events:
Type      Reason          Age                        From                  Message
----      ------          ----                       ----                  -------
Normal    Scheduled       <unknown>                  default-scheduler Successfully \
                                                                       assigned
                                                                       default/secret-p
                                                                       to minikube
Warning FailedMount 3m15s                            kubelet, minikube Unable to attach
                                                                           mount volumes: \
                                                                           unmounted \
                                                                           volumes=[mysecre
                                                                           unattached volum
                                                                           [default-token-b
                                                           mysecret]: timed
                                                           waiting for the
                                                           condition
Warning FailedMount 68s (x10 over 5m18s) kubelet, minikube MountVolume.SetU
                                                                       failed for volum
                                                                       "mysecret" : sec
                                                                       "mysecret" not f
Warning FailedMount 61s                              kubelet, minikube Unable to attach
                                                                       mount volumes: \
                                                                           unmounted volume
                                                                           [mysecret], \
                                                                           unattached \
                                                                           volumes=[mysecre
                                                                           default-token-bf
                                                                           ]: timed out \
                                                                           waiting for the
                                                                           condition
```

Một lệnh hữu ích khác là `kubectl get events`. Output của lệnh này liệt kê các event của tất cả Pod trong một namespace nhất định. Bạn có thể dùng thêm các command-line option để lọc và sắp xếp event:

```text
$ kubectl get events
LAST SEEN   TYPE            REASON                  OBJECT                  MESSAGE
3m14s       Warning         BackOff                 pod/custom-cmd          Back-off \
                                                                            restarting \
                                                                            failed contain
2s             Warning      FailedNeedsStart        cronjob/google-ping     Cannot determi
                                                                            if job needs t
                                                                              be started: to
                                                                              many missed st
                                                                              time (> 100).
                                                                              or decrease \
                                                                              .spec. \
                                                                              startingDeadli
                                                                              Seconds or che
                                                                              clock skew
```

Đôi khi chừng đó troubleshooting là chưa đủ. Bạn có thể phải đào sâu vào hành vi runtime và cấu hình của ứng dụng bên trong container.

### Sử dụng port forwarding

Trong môi trường production, bạn sẽ vận hành ứng dụng trên nhiều Pod do một ReplicaSet quản lý. Không hiếm trường hợp một trong các replica đó gặp sự cố lúc runtime. Thay vì troubleshooting Pod có vấn đề từ một Pod tạm thời bên trong cluster, bạn cũng có thể chuyển tiếp (forward) traffic tới một Pod thông qua một kết nối HTTP dạng tunnel. Đây chính là lúc lệnh `port-forward` phát huy tác dụng.

Hãy minh họa hành vi này. Lệnh sau tạo một Deployment mới chạy nginx với ba replica:

```bash
$ kubectl create deployment nginx --image=nginx:1.24.0 --replicas=3 --port
deployment.apps/nginx created
```

Các Pod được tạo ra sẽ có tên duy nhất, được suy ra từ tên của Deployment. Giả sử Pod `nginx-595dff4799-ph4js` có vấn đề mà bạn muốn troubleshooting:

```text
$ kubectl get pods
NAME                     READY   STATUS    RESTARTS   AGE
nginx-595dff4799-pfgdg   1/1     Running   0          6m25s
nginx-595dff4799-ph4js   1/1     Running   0          6m25s
nginx-595dff4799-s76s8   1/1     Running   0          6m25s
```

Lệnh `port-forward` chuyển tiếp các kết nối HTTP từ một port cục bộ tới một port mà Pod expose. Lệnh ví dụ sau chuyển tiếp port 2500 trên máy cục bộ của bạn tới container port 80 đang chạy trong Pod `nginx-595dff4799-ph4js`:

```bash
$ kubectl port-forward nginx-595dff4799-ph4js 2500:80
Forwarding from 127.0.0.1:2500 -> 80
Forwarding from [::1]:2500 -> 80
```

Lệnh `port-forward` không tự kết thúc. Bạn phải mở một terminal khác để thực hiện các lời gọi tới Pod thông qua port forwarding. Lệnh sau đơn giản kiểm tra xem Pod có truy cập được từ máy cục bộ của bạn hay không bằng `curl`:

```bash
curl -Is localhost:2500 | head -n 1
HTTP/1.1 200 OK
```

Mã phản hồi HTTP 200 cho thấy rõ ràng rằng chúng ta có thể truy cập Pod từ bên ngoài cluster. Lệnh `port-forward` không được thiết kế để chạy trong thời gian dài. Mục đích chính của nó là để kiểm thử hoặc troubleshooting một Pod mà không cần phải expose Pod đó thông qua một Service.

## Troubleshooting Container

Bạn có thể tương tác với container để tìm hiểu sâu về môi trường runtime của ứng dụng. Các phần tiếp theo sẽ trình bày cách kiểm tra log, mở một interactive shell vào container, và debug những container không cung cấp shell.

> **Ghi chú**
>
> Các lệnh được mô tả trong những phần sau cũng áp dụng cho init container và sidecar container. Hãy dùng command line flag `-c` hoặc `--container` để chỉ định một container cụ thể nếu bạn đang chạy nhiều hơn một container. Xem Chương 8 để biết thêm thông tin về multi-container Pod.

### Kiểm tra log

Khi troubleshooting một Pod, bạn có thể lấy thêm một mức chi tiết tiếp theo bằng cách tải về và kiểm tra log của nó. Có thể bạn sẽ tìm thấy, cũng có thể không, thông tin bổ sung chỉ ra nguyên nhân gốc rễ của một Pod hoạt động sai, nhưng chắc chắn đáng để xem qua. YAML manifest trong Ví dụ 15-1 định nghĩa một Pod chạy một shell command.

**Ví dụ 15-1. Một Pod chạy shell command bị lỗi**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: incorrect-cmd-pod
spec:
  containers:
  - name: test-container
    image: busybox:1.36.1
    command: ["/bin/sh", "-c", "unknown"]
```

Sau khi tạo object, Pod thất bại với status `CrashLoopBackOff`. Chạy lệnh `logs` cho thấy command chạy trong container có vấn đề:

```text
$ kubectl create -f crash-loop-backoff.yaml
pod/incorrect-cmd-pod created
$ kubectl get pods incorrect-cmd-pod
NAME                READY   STATUS             RESTARTS   AGE
incorrect-cmd-pod   0/1     CrashLoopBackOff   5          3m20s
$ kubectl logs incorrect-cmd-pod
/bin/sh: unknown: not found
```

Lệnh `logs` cung cấp hai option hữu ích. Option `-f` stream log, nghĩa là bạn sẽ thấy các dòng log mới theo thời gian thực khi chúng được tạo ra. Option `--previous` lấy log từ lần khởi tạo trước đó của container, rất hữu ích nếu container đã bị restart.

### Mở một interactive shell

Nếu không lệnh nào ở trên chỉ ra được nguyên nhân gốc rễ khiến Pod thất bại, đã đến lúc mở một interactive shell vào container. Là một application developer, bạn là người hiểu rõ nhất ứng dụng nên hoạt động như thế nào lúc runtime. Hãy kiểm tra các tiến trình đang chạy bằng các công cụ tiện ích của Unix hoặc Windows, tùy thuộc vào image chạy trong container.

Giả sử bạn gặp tình huống một Pod bề ngoài có vẻ hoạt động bình thường, như trong Ví dụ 15-2.

**Ví dụ 15-2. Một Pod định kỳ ghi ngày giờ hiện tại vào một file**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: failing-pod
spec:
  containers:
  - args:
    - /bin/sh
    - -c
    - while true; do echo $(date) >> ~/tmp/curr-date.txt; sleep \
      5; done;
    image: busybox:1.36.1
    name: failing-pod
```

Sau khi tạo Pod, bạn kiểm tra status. Nó hiển thị `Running`; tuy nhiên, khi gửi request tới ứng dụng, endpoint báo lỗi. Tiếp theo, bạn kiểm tra log. Output log hiển thị một thông báo lỗi chỉ ra một thư mục không tồn tại. Rõ ràng là thư mục mà ứng dụng cần đã không được thiết lập đúng:

```text
$ kubectl create -f failing-pod.yaml
pod/failing-pod created
$ kubectl get pods failing-pod
NAME          READY   STATUS    RESTARTS   AGE
failing-pod   1/1     Running   0          5s
$ kubectl logs failing-pod
/bin/sh: can't create /root/tmp/curr-date.txt: nonexistent directory
```

Lệnh `exec` mở một interactive shell để điều tra vấn đề sâu hơn. Trong đoạn code sau, chúng ta dùng các công cụ Unix `mkdir`, `cd` và `ls` bên trong container đang chạy để khắc phục vấn đề. Hiển nhiên, chiến lược khắc phục tốt hơn là tạo thư mục từ chính ứng dụng hoặc thêm một chỉ thị trong Dockerfile:

```text
$ kubectl exec failing-pod -it -- /bin/sh
# mkdir -p ~/tmp
# cd ~/tmp
# ls -l
total 4
-rw-r--r-- 1 root root 112 May 9 23:52 curr-date.txt
```

### Tương tác với một distroless container

Một số image chạy trong container được thiết kế cực kỳ tối giản vì lý do bảo mật. Ví dụ, các distroless image của Google không cài sẵn bất kỳ công cụ tiện ích Unix nào. Bạn thậm chí không thể mở shell vào container, vì nó không đi kèm shell.

> **Áp dụng best practice bảo mật cho container image**
>
> Việc phát hành container image có shell truy cập được và chạy bằng user root thường không được khuyến khích, vì những yếu tố này có thể bị lợi dụng làm vector tấn công tiềm năng. Hãy tìm hiểu chứng chỉ CKS để biết thêm về các vấn đề bảo mật trong Kubernetes.

Một trong các distroless image của Google là `k8s.gcr.io/pause:3.1`, như trong Ví dụ 15-3.

**Ví dụ 15-3. Chạy một distroless image**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: minimal-pod
spec:
  containers:
  - image: k8s.gcr.io/pause:3.1
    name: pause
```

Như bạn thấy trong lệnh `exec` dưới đây, image này không cung cấp shell:

```text
$ kubectl create -f minimal-pod.yaml
pod/minimal-pod created
$ kubectl get pods minimal-pod
NAME          READY   STATUS    RESTARTS   AGE
minimal-pod   1/1     Running   0          8s
$ kubectl exec minimal-pod -it -- /bin/sh
OCI runtime exec failed: exec failed: container_linux.go:349: starting \
container process caused "exec: \"/bin/sh\": stat /bin/sh: no such file \
or directory": unknown
command terminated with exit code 126
```

Kubernetes cung cấp khái niệm *ephemeral container* (container tạm thời). Những container này được thiết kế để dùng xong rồi bỏ và không có các tính năng đảm bảo khả năng phục hồi như probe. Bạn có thể triển khai một ephemeral container để troubleshooting những container tối giản vốn thường không cho phép dùng lệnh `exec`.

Kubernetes 1.18 đã giới thiệu lệnh `debug` mới, có thể chèn một ephemeral container vào một Pod đang chạy cho mục đích debug. Lệnh sau thêm một ephemeral container chạy image `busybox` vào Pod có tên `minimal-pod` và mở một interactive shell cho nó:

```text
$ kubectl alpha debug -it minimal-pod --image=busybox
Defaulting debug container name to debugger-jf98g.
If you don't see a command prompt, try pressing enter.
/ # pwd
/
/ # exit
Session ended, resume using 'kubectl alpha attach minimal-pod -c \
debugger-jf98g -i -t' command when the pod is running
```

## Kiểm tra resource metrics

Triển khai phần mềm lên một cluster Kubernetes mới chỉ là bước khởi đầu của việc vận hành ứng dụng lâu dài. Developer cần hiểu các mô hình và hành vi tiêu thụ tài nguyên của ứng dụng, với mục tiêu cung cấp một dịch vụ có khả năng mở rộng và tin cậy.

Trong thế giới Kubernetes, các công cụ giám sát như Prometheus và Datadog giúp thu thập, xử lý và trực quan hóa thông tin theo thời gian. Kỳ thi không yêu cầu bạn quen thuộc với các công cụ giám sát, logging, tracing và tổng hợp của bên thứ ba; tuy nhiên, sẽ hữu ích nếu bạn có hiểu biết cơ bản về hạ tầng Kubernetes bên dưới chịu trách nhiệm thu thập các metric sử dụng tài nguyên. Sau đây là ví dụ về các metric điển hình:

- Số lượng node trong cluster
- Tình trạng sức khỏe (health status) của các node
- Các metric hiệu năng của node như CPU, bộ nhớ, dung lượng đĩa, mạng
- Các metric hiệu năng ở cấp Pod như mức tiêu thụ CPU và bộ nhớ

Trách nhiệm này thuộc về *metrics server*, một bộ tổng hợp dữ liệu sử dụng tài nguyên trên toàn cluster. Như trong Hình 15-1, các kubelet chạy trên các node thu thập metric và gửi chúng tới metrics server.

![Hình 15-1. Thu thập dữ liệu cho metrics server](images/15-troubleshooting-pods-and-containers/fig-01.png)

*Hình 15-1. Thu thập dữ liệu cho metrics server*

Metrics server lưu dữ liệu trong bộ nhớ và không lưu trữ lâu dài dữ liệu theo thời gian. Nếu bạn đang tìm một giải pháp lưu giữ dữ liệu lịch sử, bạn cần xem xét các lựa chọn thương mại. Tham khảo tài liệu để biết thêm thông tin về quá trình cài đặt nó.

Nếu bạn đang dùng Minikube làm môi trường thực hành, việc bật add-on metrics-server rất đơn giản bằng lệnh sau:

```bash
$ minikube addons enable metrics-server
The 'metrics-server' addon is enabled
```

Giờ đây bạn có thể truy vấn metric của các node trong cluster và của Pod bằng lệnh `top`:

```text
$ kubectl top nodes
NAME       CPU(cores)   CPU%   MEMORY(bytes)   MEMORY%
minikube   283m         14%    1262Mi          32%
$ kubectl top pod frontend
NAME       CPU(cores)   MEMORY(bytes)
frontend   0m           2Mi
```

Sau khi cài đặt metrics server, cần vài phút để nó thu thập được thông tin về mức tiêu thụ tài nguyên. Hãy chạy lại lệnh `kubectl top` nếu bạn nhận được thông báo lỗi.

## Tóm tắt

Chúng ta đã thảo luận các chiến lược để xử lý những Pod bị lỗi hoặc hoạt động sai. Mục tiêu chính là chẩn đoán nguyên nhân gốc rễ của sự cố, rồi khắc phục bằng hành động phù hợp. Troubleshooting Pod không nhất thiết phải khó. Với đúng các lệnh `kubectl` trong bộ công cụ của mình, bạn có thể loại trừ từng nguyên nhân một để có bức tranh rõ ràng hơn.

Hệ sinh thái Kubernetes cung cấp rất nhiều lựa chọn để thu thập và xử lý metric của cluster theo thời gian. Trong số đó có các công cụ giám sát thương mại như Prometheus và Datadog. Nhiều công cụ trong số này sử dụng metrics server làm nguồn dữ liệu chuẩn (source of truth) cho các metric đó. Chúng ta cũng đã đề cập ngắn gọn đến quá trình cài đặt và lệnh `kubectl top` để lấy metric từ command line.

## Những điểm cốt yếu cho kỳ thi

**Biết cách debug các Pod object**

Trong chương này, chúng ta chủ yếu tập trung vào troubleshooting các Pod và container có vấn đề. Hãy thực hành tất cả các lệnh `kubectl` liên quan có thể giúp chẩn đoán sự cố. Tham khảo tài liệu Kubernetes để tìm hiểu thêm về việc debug các loại resource Kubernetes khác.

**Học cách lấy và diễn giải resource metrics**

Giám sát một cluster Kubernetes là một khía cạnh quan trọng để vận hành thành công trong môi trường thực tế. Bạn nên tìm hiểu về các sản phẩm giám sát thương mại và những dữ liệu mà metrics server có thể thu thập. Bạn có thể giả định rằng môi trường thi đã cài đặt sẵn metrics server. Hãy học cách dùng lệnh `kubectl top` để hiển thị resource metrics của Pod và node, cũng như cách diễn giải chúng.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Trong bài tập này, bạn sẽ rèn luyện kỹ năng troubleshooting bằng cách kiểm tra một Pod bị cấu hình sai. Di chuyển tới thư mục *app-a/ch15/troubleshooting* của GitHub repository *bmuschko/ckad-study-guide* đã checkout.

   Tạo một Pod mới từ YAML manifest trong file *pod.yaml*. Kiểm tra status của Pod. Bạn có thấy vấn đề gì không?

   Hiển thị log của container đang chạy và xác định vấn đề. Mở shell vào container. Bạn có thể xác minh vấn đề dựa trên thông báo log hiển thị được không?

   Đề xuất các giải pháp có thể khắc phục nguyên nhân gốc rễ của vấn đề.

2. Bạn sẽ kiểm tra các metric được metrics server thu thập. Di chuyển tới thư mục *app-a/ch15/stress-test* của GitHub repository *bmuschko/ckad-study-guide* đã checkout. Thư mục hiện tại chứa YAML manifest của ba Pod: *stress-1-pod.yaml*, *stress-2-pod.yaml* và *stress-3-pod.yaml*. Hãy xem qua các file manifest đó.

   Tạo namespace `stress-test` và các Pod bên trong namespace đó.

   Sử dụng dữ liệu có sẵn từ metrics server để xác định Pod nào tiêu thụ nhiều bộ nhớ nhất.

   Điều kiện tiên quyết: Bạn sẽ cần cài đặt metrics server nếu muốn kiểm tra được resource metrics thực tế. Bạn có thể tìm hướng dẫn cài đặt trên trang GitHub của dự án.

> **Luyện thi tương tác**
>
> Thực hành thêm và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD của bạn bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Determining Metrics for Pods
> - Troubleshooting a Pod
