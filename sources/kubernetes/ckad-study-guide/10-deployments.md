# Chương 10. Deployments

Một điểm hấp dẫn lớn của Kubernetes là khả năng mở rộng (scalability) và nhân bản (replication). Để hỗ trợ các tính năng đó, Kubernetes cung cấp primitive Deployment. Trong chương này, chúng ta sẽ trình bày cách tạo một Deployment được scale thành nhiều replica, cách rollout một revision mới của ứng dụng, cách rollback về revision trước đó, và cách dùng autoscaler để tự động xử lý vấn đề scaling dựa trên workload hiện tại.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand Deployments and how to perform rolling updates (Hiểu Deployment và cách thực hiện rolling update)

## Làm việc với Deployment

Primitive để chạy một ứng dụng trong container là Pod. Việc dùng một instance Pod duy nhất để vận hành ứng dụng có những nhược điểm — nó tạo thành một điểm lỗi duy nhất (single point of failure) vì toàn bộ traffic nhắm đến ứng dụng đều được dồn vào Pod này. Hành vi này đặc biệt có vấn đề khi tải tăng lên do nhu cầu cao hơn (ví dụ: trong mùa mua sắm cao điểm của một ứng dụng thương mại điện tử, hoặc khi ngày càng nhiều microservice giao tiếp với một chức năng microservice tập trung, chẳng hạn như một authentication provider).

Một khía cạnh quan trọng khác khi chạy ứng dụng trong Pod là khả năng chịu lỗi (failure tolerance). Thành phần scheduler của cluster sẽ không lên lịch lại (reschedule) một Pod trong trường hợp node gặp sự cố, điều này có thể dẫn đến việc hệ thống ngừng hoạt động đối với người dùng cuối. Trong chương này, chúng ta sẽ nói về các cơ chế của Kubernetes hỗ trợ khả năng mở rộng và khả năng chịu lỗi của ứng dụng.

*ReplicaSet* là một API resource của Kubernetes kiểm soát nhiều instance giống hệt nhau của một Pod chạy ứng dụng, gọi là *replica*. Nó có khả năng scale số lượng replica lên hoặc xuống theo nhu cầu. Hơn nữa, nó biết cách rollout một phiên bản mới của ứng dụng trên tất cả các replica.

*Deployment* trừu tượng hoá chức năng của ReplicaSet và quản lý nó bên trong. Trên thực tế, điều này có nghĩa là bạn không phải tự tạo, sửa hay xoá các object ReplicaSet. Deployment lưu giữ lịch sử các phiên bản ứng dụng và có thể rollback về một phiên bản cũ hơn để khắc phục một sự cố production gây tắc nghẽn hoặc có khả năng gây tốn kém. Hơn nữa, nó cung cấp khả năng scale số lượng replica.

Hình 10-1 minh hoạ mối quan hệ giữa một Deployment, một ReplicaSet và các replica mà nó kiểm soát.

![Hình 10-1. Mối quan hệ giữa Deployment và ReplicaSet](images/10-deployments/fig-01.png)

*Hình 10-1. Mối quan hệ giữa Deployment và ReplicaSet*

Các phần sau giải thích cách quản lý Deployment, bao gồm các tính năng scaling và rollout.

### Tạo Deployment

Bạn có thể tạo một Deployment bằng lệnh imperative `create deployment`. Lệnh này cung cấp nhiều option, một số trong đó là bắt buộc. Tối thiểu, bạn cần cung cấp tên của Deployment và container image. Deployment chuyển thông tin này cho ReplicaSet, và ReplicaSet dùng nó để quản lý các replica. Số replica mặc định được tạo là 1; tuy nhiên, bạn có thể định nghĩa số replica cao hơn bằng option `--replicas`.

Hãy xem lệnh này hoạt động. Lệnh sau tạo Deployment có tên `app-cache`, chạy object cache Memcached bên trong container trên bốn replica:

```bash
$ kubectl create deployment app-cache --image=memcached:1.6.8 --replicas=4
deployment.apps/app-cache created
```

Việc ánh xạ giữa Deployment và các replica mà nó kiểm soát diễn ra thông qua label selection. Khi bạn chạy lệnh imperative, `kubectl` sẽ thiết lập ánh xạ này cho bạn. Ví dụ 10-1 cho thấy label selection trong YAML manifest. YAML manifest này có thể được dùng để tạo Deployment theo cách declarative, hoặc có được bằng cách kiểm tra live object được tạo bởi lệnh imperative trước đó.

**Ví dụ 10-1. YAML manifest cho một Deployment**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: app-cache
  labels:
    app: app-cache
spec:
  replicas: 4
  selector:
    matchLabels:
      app: app-cache
  template:
    metadata:
      labels:
        app: app-cache
    spec:
      containers:
      - name: memcached
        image: memcached:1.6.8
```

Khi được tạo bằng lệnh imperative, `app` là label key mà Deployment sử dụng theo mặc định. Bạn có thể tìm thấy key này ở ba vị trí khác nhau trong YAML output:

1. `metadata.labels`
2. `spec.selector.matchLabels`
3. `spec.template.metadata.labels`

Để label selection hoạt động đúng, phần gán của `spec.selector.matchLabels` và `spec.template.metadata` cần phải khớp nhau, như minh hoạ trong Hình 10-2.

Giá trị của `metadata.labels` không liên quan đến việc ánh xạ Deployment với Pod template. Như bạn có thể thấy trong hình, phần gán label cho `metadata.labels` đã được cố tình đổi thành `deploy: app-cache` để nhấn mạnh rằng nó không quan trọng đối với việc chọn Pod template của Deployment.

![Hình 10-2. Label selection của Deployment](images/10-deployments/fig-02.png)

*Hình 10-2. Label selection của Deployment*

### Liệt kê Deployment và các Pod của chúng

Bạn có thể kiểm tra một Deployment sau khi tạo bằng lệnh `get deployments`. Output của lệnh hiển thị các chi tiết quan trọng về replica của nó, như sau:

```bash
$ kubectl get deployments
NAME        READY   UP-TO-DATE   AVAILABLE   AGE
app-cache   4/4     4            4           125m
```

Các tiêu đề cột liên quan đến replica do Deployment kiểm soát được trình bày trong Bảng 10-1.

**Bảng 10-1. Thông tin runtime về replica khi liệt kê deployment**

| Tiêu đề cột | Mô tả |
|---|---|
| READY | Liệt kê số replica sẵn sàng phục vụ người dùng cuối theo định dạng `<ready>/<desired>`. Số replica mong muốn tương ứng với giá trị của `spec.replicas`. |
| UP-TO-DATE | Liệt kê số replica đã được cập nhật để đạt trạng thái mong muốn. |
| AVAILABLE | Liệt kê số replica sẵn sàng phục vụ người dùng cuối. |

Bạn có thể nhận diện các Pod do Deployment kiểm soát qua tiền tố trong tên của chúng. Trong trường hợp Deployment đã tạo ở trên, tên của các Pod bắt đầu bằng `app-cache-`. Chuỗi hash theo sau tiền tố được sinh tự động và nối vào tên khi tạo:

```bash
$ kubectl get pods
NAME                         READY   STATUS    RESTARTS   AGE
app-cache-596bc5586d-84dkv   1/1     Running   0          6h5m
app-cache-596bc5586d-8bzfs   1/1     Running   0          6h5m
app-cache-596bc5586d-rc257   1/1     Running   0          6h5m
app-cache-596bc5586d-tvm4d   1/1     Running   0          6h5m
```

### Hiển thị chi tiết Deployment

Bạn có thể hiển thị chi tiết của một Deployment. Các chi tiết đó bao gồm tiêu chí label selection, vốn có thể cực kỳ hữu ích khi troubleshooting một Deployment bị cấu hình sai. Output sau cho thấy toàn bộ thông tin:

```text
$ kubectl describe deployment app-cache
Name:                   app-cache
Namespace:              default
CreationTimestamp:      Sat, 07 Aug 2021 09:44:18 -0600
Labels:                 app=app-cache
Annotations:            deployment.kubernetes.io/revision: 1
Selector:               app=app-cache
Replicas:               4 desired | 4 updated | 4 total | 4 available | \
                        0 unavailable
StrategyType:           RollingUpdate
MinReadySeconds:        0
RollingUpdateStrategy:  25% max unavailable, 25% max surge
Pod Template:
  Labels:  app=app-cache
  Containers:
   memcached:
    Image:        memcached:1.6.10
    Port:         <none>
    Host Port:    <none>
    Environment:  <none>
    Mounts:       <none>
  Volumes:        <none>
Conditions:
  Type           Status  Reason
  ----           ------  ------
  Progressing    True    NewReplicaSetAvailable
  Available      True    MinimumReplicasAvailable
OldReplicaSets:  <none>
NewReplicaSet:   app-cache-596bc5586d (4/4 replicas created)
Events:          <none>
```

Có thể bạn đã để ý thấy output có chứa tham chiếu đến một ReplicaSet. Mục đích của ReplicaSet là nhân bản một tập Pod giống hệt nhau. Bạn không cần hiểu sâu về chức năng cốt lõi của ReplicaSet cho kỳ thi. Chỉ cần biết rằng Deployment tự động tạo ReplicaSet và dùng tên của Deployment làm tiền tố cho ReplicaSet, tương tự như các Pod mà nó kiểm soát. Trong trường hợp Deployment có tên `app-cache` ở trên, tên của ReplicaSet là `app-cache-596bc5586d`.

### Xoá Deployment

Một Deployment chịu trách nhiệm hoàn toàn cho việc tạo và xoá các object mà nó kiểm soát: Pod và ReplicaSet. Khi bạn xoá một Deployment, các object tương ứng cũng bị xoá theo. Giả sử bạn đang làm việc với tập object như trong output sau:

```bash
$ kubectl get deployments,pods,replicasets
NAME                        READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/app-cache   4/4     4            4           6h47m

NAME                             READY   STATUS    RESTARTS   AGE
pod/app-cache-596bc5586d-84dkv   1/1     Running   0          6h47m
pod/app-cache-596bc5586d-8bzfs   1/1     Running   0          6h47m
pod/app-cache-596bc5586d-rc257   1/1     Running   0          6h47m
pod/app-cache-596bc5586d-tvm4d   1/1     Running   0          6h47m

NAME                                   DESIRED   CURRENT   READY   AGE
replicaset.apps/app-cache-596bc5586d   4         4         4       6h47m
```

Chạy lệnh `delete deployment` để xoá theo kiểu cascade (xoá dây chuyền) các object mà nó quản lý:

```bash
$ kubectl delete deployment app-cache
deployment.apps "app-cache" deleted
$ kubectl get deployments,pods,replicasets
No resources found in default namespace.
```

## Thực hiện Rolling Update và Rollback

Deployment trừu tượng hoá hoàn toàn khả năng rollout và rollback bằng cách giao trách nhiệm này cho (các) ReplicaSet mà nó quản lý. Khi người dùng thay đổi định nghĩa Pod template trong Deployment, nó sẽ tạo một ReplicaSet mới để áp dụng các thay đổi cho các replica mà nó kiểm soát, rồi tắt ReplicaSet trước đó. Trong phần này, chúng ta sẽ nói về cả hai tình huống: deploy một phiên bản mới của ứng dụng và quay về một phiên bản cũ của ứng dụng.

### Cập nhật Pod Template của Deployment

Bạn có thể chọn từ nhiều option để cập nhật định nghĩa của các replica do một Deployment kiểm soát. Option nào cũng hợp lệ, nhưng chúng khác nhau về mức độ dễ dùng và môi trường vận hành.

Trong các dự án thực tế, bạn nên đưa các file manifest vào version control. Khi đó, các thay đổi về định nghĩa sẽ được thực hiện bằng cách sửa trực tiếp file. Lệnh `kubectl apply` có thể cập nhật một live object bằng cách trỏ đến manifest đã thay đổi:

```bash
$ kubectl apply -f deployment.yaml
```

Lệnh `kubectl edit` cho phép bạn thay đổi Pod template một cách tương tác bằng cách sửa manifest của live object trong một trình soạn thảo. Để chỉnh sửa live object Deployment có tên `web-server`, hãy dùng lệnh sau:

```bash
$ kubectl edit deployment web-server
```

Lệnh imperative `kubectl set image` chỉ thay đổi container image được gán cho một Pod template bằng cách chọn theo tên của container. Ví dụ, bạn có thể dùng lệnh này để gán image `nginx:1.25.2` cho container có tên `nginx` trong Deployment `web-server`:

```bash
$ kubectl set image deployment web-server nginx=nginx:1.25.2
```

Lệnh `kubectl replace` cho phép bạn thay thế Deployment hiện có bằng một định nghĩa mới chứa thay đổi của bạn trong manifest. Flag tùy chọn `--force` sẽ xoá object hiện có trước rồi tạo lại nó từ đầu. Lệnh sau giả định rằng bạn đã thay đổi phần gán container image trong `deployment.yaml`:

```bash
$ kubectl replace -f deployment.yaml
```

Lệnh `kubectl patch` yêu cầu bạn cung cấp các thay đổi cần hợp nhất (merge) dưới dạng một patch để cập nhật Deployment. Lệnh sau cho thấy thao tác này. Ở đây, bạn gửi các thay đổi cần thực hiện dưới dạng một cấu trúc JSON:

```bash
$ kubectl patch deployment web-server -p '{"spec":{"template":{"spec":\
{"containers":[{"name":"nginx","image":"nginx:1.25.2"}]}}}}'
```

### Rollout một Revision mới

Deployment giúp dễ dàng rollout một phiên bản mới của ứng dụng tới tất cả các replica mà nó kiểm soát. Giả sử bạn muốn nâng cấp version của Memcached từ 1.6.8 lên 1.6.10 để hưởng lợi từ các tính năng và bản sửa lỗi mới nhất. Tất cả những gì bạn cần làm là thay đổi trạng thái mong muốn (desired state) của object bằng cách cập nhật Pod template. Deployment sẽ lần lượt cập nhật từng replica lên phiên bản mới. Quá trình này được gọi là chiến lược *rolling update*.

Lệnh `set image` cung cấp một cách nhanh chóng, tiện lợi để thay đổi image của Deployment, như trong lệnh sau:

```bash
$ kubectl set image deployment app-cache memcached=memcached:1.6.10
deployment.apps/app-cache image updated
```

Bạn có thể kiểm tra trạng thái hiện tại của một rollout đang diễn ra bằng lệnh `rollout status`. Output cho biết số replica đã được cập nhật kể từ khi thực thi lệnh:

```bash
$ kubectl rollout status deployment app-cache
Waiting for rollout to finish: 2 out of 4 new replicas have been updated..
deployment "app-cache" successfully rolled out
```

Kubernetes theo dõi các thay đổi bạn thực hiện với một Deployment theo thời gian trong rollout history. Mỗi thay đổi được đại diện bởi một revision. Khi thay đổi Pod template của Deployment — ví dụ, bằng cách cập nhật image — Deployment sẽ kích hoạt việc tạo một ReplicaSet mới. Deployment sẽ dần dần di chuyển các Pod từ ReplicaSet cũ sang ReplicaSet mới. Bạn có thể kiểm tra rollout history bằng cách chạy lệnh sau. Bạn sẽ thấy hai revision được liệt kê:

```bash
$ kubectl rollout history deployment app-cache
deployment.apps/app-cache
REVISION  CHANGE-CAUSE
1         <none>
2         <none>
```

Revision đầu tiên được ghi lại cho trạng thái ban đầu của Deployment khi bạn tạo object. Revision thứ hai được thêm vào khi thay đổi image tag.

> **Lưu ý**
>
> Theo mặc định, một Deployment lưu giữ tối đa 10 revision trong lịch sử. Bạn có thể thay đổi giới hạn này bằng cách gán một giá trị khác cho `spec.revisionHistoryLimit`.

Để xem chi tiết hơn về revision, hãy chạy lệnh sau. Bạn có thể thấy image sử dụng giá trị `memcached:1.6.10`:

```text
$ kubectl rollout history deployments app-cache --revision=2
deployment.apps/app-cache with revision #2
Pod Template:
  Labels:       app=app-cache
                pod-template-hash=596bc5586d
  Containers:
   memcached:
    Image:        memcached:1.6.10
    Port:         <none>
    Host Port:    <none>
    Environment:  <none>
    Mounts:       <none>
  Volumes:        <none>
```

Chiến lược rolling update đảm bảo ứng dụng luôn sẵn sàng phục vụ người dùng cuối. Cách tiếp cận này ngụ ý rằng hai phiên bản của cùng một ứng dụng sẽ cùng tồn tại trong quá trình cập nhật. Là lập trình viên ứng dụng, bạn phải ý thức được rằng sự tiện lợi không phải là không có tác dụng phụ tiềm ẩn. Nếu bạn vô tình đưa vào một thay đổi gây phá vỡ tương thích (breaking change) với public API của ứng dụng, bạn có thể tạm thời làm hỏng các bên sử dụng (consumer), vì họ có thể gọi đến revision 1 hoặc 2 của ứng dụng.

Bạn có thể thay đổi chiến lược cập nhật mặc định của Deployment bằng cách cung cấp một giá trị khác cho thuộc tính `spec.strategy.type`; tuy nhiên, hãy cân nhắc các đánh đổi. Ví dụ, giá trị `Recreate` sẽ kill tất cả các Pod trước, rồi mới tạo các Pod mới với revision mới nhất, có khả năng gây downtime cho các consumer. Xem Chương 11 để có mô tả chi tiết hơn về các deployment strategy phổ biến.

### Thêm Change Cause cho một Revision

Rollout history hiển thị cột `CHANGE-CAUSE`. Bạn có thể điền thông tin cho một revision để ghi lại lý do bạn đưa vào một thay đổi mới hoặc lệnh `kubectl` nào bạn đã dùng để thực hiện thay đổi đó.

Theo mặc định, việc thay đổi Pod template không tự động ghi lại change cause. Để thêm change cause cho revision hiện tại, hãy thêm một annotation với key dành riêng `kubernetes.io/change-cause` vào object Deployment. Lệnh imperative `annotate` sau gán change cause "Image updated to 1.6.10":

```bash
$ kubectl annotate deployment app-cache kubernetes.io/change-cause=\
"Image updated to 1.6.10"
deployment.apps/app-cache annotated
```

Rollout history giờ đây hiển thị giá trị change cause cho revision hiện tại:

```bash
$ kubectl rollout history deployment app-cache
deployment.apps/app-cache
REVISION  CHANGE-CAUSE
1         <none>
2         Image updated to 1.6.10
```

### Rollback về một Revision trước đó

Các sự cố có thể phát sinh trên production đòi hỏi hành động nhanh chóng. Ví dụ, container image bạn vừa rollout chứa một lỗi nghiêm trọng. Kubernetes cho bạn lựa chọn rollback về một trong các revision trước đó trong rollout history. Bạn có thể làm điều này bằng lệnh `rollout undo`. Để chọn một revision cụ thể, hãy cung cấp command-line option `--to-revision`. Lệnh sẽ rollback về revision liền trước nếu bạn không cung cấp option này. Ở đây, chúng ta rollback về revision 1:

```bash
$ kubectl rollout undo deployment app-cache --to-revision=1
deployment.apps/app-cache rolled back
```

Kết quả là Kubernetes thực hiện một rolling update cho tất cả các replica với revision 1.

> **Rollback và dữ liệu persistent**
>
> Lệnh `rollout undo` không khôi phục bất kỳ dữ liệu persistent nào gắn với ứng dụng. Thay vào đó, nó chỉ đơn giản khôi phục về một instance mới của trạng thái đã khai báo trước đó của ReplicaSet.

Rollout history giờ đây liệt kê revision 3. Vì chúng ta đã rollback về revision 1, không cần giữ entry đó như một bản trùng lặp nữa. Kubernetes đơn giản biến revision 1 thành 3 và xoá 1 khỏi danh sách:

```bash
$ kubectl rollout history deployment app-cache
deployment.apps/app-cache
REVISION  CHANGE-CAUSE
2         Image updated to 1.16.10
3         <none>
```

## Scaling Workload

Khả năng mở rộng là một trong những khả năng có sẵn của Kubernetes. Chúng ta sẽ học cách scale thủ công số lượng replica để phản ứng với việc tải ứng dụng tăng lên. Hơn nữa, chúng ta sẽ nói về API resource Horizontal Pod Autoscaler, cho phép bạn tự động scale tập Pod được quản lý dựa trên các ngưỡng tài nguyên như CPU và memory.

### Scale thủ công một Deployment

Scale (lên hoặc xuống) số lượng replica do một Deployment kiểm soát là một quá trình đơn giản. Bạn có thể chỉnh sửa thủ công live object bằng lệnh `edit deployment` và thay đổi giá trị của thuộc tính `spec.replicas`, hoặc bạn có thể dùng lệnh imperative `scale deployment`. Trong các môi trường production thực tế, bạn nên sửa YAML manifest của Deployment, đưa nó vào version control rồi áp dụng các thay đổi. Lệnh sau tăng số lượng replica từ bốn lên sáu:

```bash
$ kubectl scale deployment app-cache --replicas=6
deployment.apps/app-cache scaled
```

Bạn có thể quan sát việc tạo replica theo thời gian thực bằng flag `-w` trên command line. Bạn sẽ thấy status của các Pod mới được tạo chuyển từ `ContainerCreating` sang `Running`:

```bash
$ kubectl get pods -w
NAME                         READY   STATUS              RESTARTS   AGE
app-cache-5d6748d8b9-6cc4j   1/1     ContainerCreating   0          11s
app-cache-5d6748d8b9-6rmlj   1/1     Running             0          28m
app-cache-5d6748d8b9-6z7g5   1/1     ContainerCreating   0          11s
app-cache-5d6748d8b9-96dzf   1/1     Running             0          28m
app-cache-5d6748d8b9-jkjsv   1/1     Running             0          28m
app-cache-5d6748d8b9-svrxw   1/1     Running             0          28m
```

Scale thủ công số lượng replica đòi hỏi phải phỏng đoán một chút. Bạn vẫn phải giám sát tải trên hệ thống để xem số lượng replica có đủ để xử lý traffic đến hay không.

### Autoscaling một Deployment

Một cách khác để scale Deployment là nhờ sự trợ giúp của *Horizontal Pod Autoscaler* (HPA). HPA là một API primitive định nghĩa các quy tắc để tự động scale số lượng replica trong những điều kiện nhất định. Các điều kiện scaling phổ biến bao gồm giá trị mục tiêu (target value), giá trị trung bình (average value), hoặc mức sử dụng trung bình (average utilization) của một metric cụ thể (ví dụ: cho CPU và/hoặc memory). Tham khảo MetricTarget API để biết thêm thông tin.

Giả sử bạn muốn định nghĩa mức sử dụng CPU trung bình làm điều kiện scaling. Lúc runtime, HPA kiểm tra các metric do metrics server thu thập để xác định xem mức sử dụng CPU hoặc memory tối đa trung bình trên tất cả các replica của Deployment thấp hơn hay cao hơn ngưỡng đã định nghĩa. Hãy đảm bảo rằng bạn đã cài đặt metrics server trong cluster. Việc thu thập metric có thể mất vài phút ban đầu sau khi cài đặt component. Xem mục "Kiểm tra Resource Metric" (Inspecting Resource Metrics) để biết thêm thông tin.

Hình 10-3 cho thấy sơ đồ kiến trúc tổng quan có liên quan đến HPA.

![Hình 10-3. Autoscaling một Deployment](images/10-deployments/fig-03.png)

*Hình 10-3. Autoscaling một Deployment*

#### Tạo Horizontal Pod Autoscaler

Hình 10-4 cho thấy việc sử dụng một HPA sẽ scale up số lượng replica nếu đạt mức sử dụng CPU trung bình 80% trên tất cả các Pod khả dụng do Deployment kiểm soát.

![Hình 10-4. Autoscaling một Deployment theo chiều ngang](images/10-deployments/fig-04.png)

*Hình 10-4. Autoscaling một Deployment theo chiều ngang*

Bạn có thể dùng lệnh `autoscale deployment` để tạo một HPA cho một Deployment đang tồn tại. Option `--cpu-percent` định nghĩa ngưỡng sử dụng CPU tối đa trung bình. Tại thời điểm viết sách, lệnh imperative này không cung cấp option để định nghĩa ngưỡng sử dụng memory tối đa trung bình. Các option `--min` và `--max` lần lượt cung cấp số replica tối thiểu có thể scale down xuống và số replica tối đa mà HPA có thể tạo ra để xử lý tải tăng:

```bash
$ kubectl autoscale deployment app-cache --cpu-percent=80 --min=3 --max=5
horizontalpodautoscaler.autoscaling/app-cache autoscaled
```

Lệnh này là một lối tắt tuyệt vời để tạo HPA cho một Deployment. Biểu diễn YAML manifest của object HPA trông như Ví dụ 10-2.

**Ví dụ 10-2. YAML manifest cho một HPA**

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: app-cache
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: app-cache
  minReplicas: 3
  maxReplicas: 5
  metrics:
  - resource:
      name: cpu
      target:
        averageUtilization: 80
        type: Utilization
    type: Resource
```

#### Liệt kê Horizontal Pod Autoscaler

Dạng viết tắt của lệnh cho Horizontal Pod Autoscaler là `hpa`. Liệt kê tất cả các object HPA sẽ mô tả rõ ràng trạng thái hiện tại của chúng: mức sử dụng CPU và số lượng replica tại thời điểm này:

```bash
$ kubectl get hpa
NAME        REFERENCE              TARGETS         MINPODS   MAXPODS   REPL
  AGE
app-cache   Deployment/app-cache   <unknown>/80%   3         5         4
  58s
```

Nếu Pod template của Deployment không định nghĩa resource requirement cho CPU, hoặc nếu không thể lấy được CPU metric từ metrics server, giá trị bên trái của cột `TARGETS` sẽ hiển thị `<unknown>`. Ví dụ 10-3 thiết lập resource requirement cho Pod template để HPA có thể hoạt động đúng. Bạn có thể tìm hiểu thêm về việc định nghĩa resource requirement trong mục "Làm việc với Resource Requirement" (Working with Resource Requirements).

**Ví dụ 10-3. Thiết lập resource requirement về CPU cho Pod template**

```yaml
# ...
spec:
  # ...
  template:
    # ...
    spec:
      containers:
      - name: memcached
        # ...
        resources:
          requests:
            cpu: 250m
          limits:
            cpu: 500m
```

Khi traffic đến các replica, mức sử dụng CPU hiện tại sẽ được hiển thị dưới dạng phần trăm. Ở đây mức sử dụng CPU tối đa trung bình là 15%:

```bash
$ kubectl get hpa
NAME        REFERENCE              TARGETS   MINPODS   MAXPODS   REPLICAS
app-cache   Deployment/app-cache   15%/80%   3         5         4
```

#### Hiển thị chi tiết Horizontal Pod Autoscaler

Event log của một HPA có thể cung cấp thêm thông tin chi tiết về các hoạt động scale lại. Hiển thị chi tiết HPA có thể là một công cụ tuyệt vời để theo dõi thời điểm số replica được scale lên hoặc xuống, cũng như các điều kiện scaling của chúng:

```text
$ kubectl describe hpa app-cache
Name:                                                  app-cache
Namespace:                                             default
Labels:                                                <none>
Annotations:                                           <none>
CreationTimestamp:                                     Sun, 15 Aug 2021 \
                                                       15:54:11 -0600
Reference:                                             Deployment/app-cache
Metrics:                                               ( current / target
  resource cpu on pods  (as a percentage of request):  0% (1m) / 80%
Min replicas:                                          3
Max replicas:                                          5
Deployment pods:                                       3 current / 3 desire
Conditions:
  Type            Status  Reason            Message
  ----            ------  ------            -------
  AbleToScale     True    ReadyForNewScale  recommended size matches curren
  ScalingActive   True    ValidMetricFound  the HPA was able to successfull
  calculate a replica count from cpu resource utilization (percentage of re
  ScalingLimited  True    TooFewReplicas    the desired replica count is le
  than the minimum replica count
Events:
  Type    Reason             Age   From                       Message
  ----    ------             ----  ----                       -------
  Normal  SuccessfulRescale  13m   horizontal-pod-autoscaler  New size: 3;
  reason: All metrics below target
```

#### Định nghĩa nhiều Scaling Metric

Bạn có thể định nghĩa nhiều hơn một loại resource làm scaling metric. Như bạn có thể thấy trong Ví dụ 10-4, chúng ta kiểm tra mức sử dụng CPU và memory để xác định xem các replica của một Deployment có cần được scale lên hoặc xuống hay không.

**Ví dụ 10-4. YAML manifest cho một HPA với nhiều metric**

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: app-cache
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: app-cache
  minReplicas: 3
  maxReplicas: 5
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 80
  - type: Resource
    resource:
      name: memory
      target:
        type: AverageValue
        averageValue: 500Mi
```

Để đảm bảo HPA xác định được lượng tài nguyên đang được sử dụng, chúng ta cũng sẽ thiết lập resource requirement về memory cho Pod template, như minh hoạ trong Ví dụ 10-5.

**Ví dụ 10-5. Thiết lập resource requirement về memory cho Pod template**

```yaml
...
spec:
  ...
  template:
    ...
    spec:
      containers:
      - name: memcached
        ...
        resources:
          requests:
            cpu: 250m
            memory: 100Mi
          limits:
            cpu: 500m
            memory: 500Mi
```

Liệt kê HPA sẽ hiển thị cả hai metric trong cột `TARGETS`, như trong output của lệnh `get` dưới đây:

```bash
$ kubectl get hpa
NAME        REFERENCE              TARGETS                 MINPODS   MAXPOD
  REPLICAS   AGE
app-cache   Deployment/app-cache   1994752/500Mi, 0%/80%   3         5
  3          2m14s
```

## Tóm tắt

Deployment là một primitive thiết yếu để cung cấp khả năng cập nhật declarative và quản lý life cycle của Pod. ReplicaSet đảm nhận phần việc nặng nhọc là quản lý các Pod đó, thường được gọi là replica. Lập trình viên ứng dụng không phải tương tác trực tiếp với ReplicaSet; Deployment quản lý ReplicaSet ở bên dưới.

Deployment có thể dễ dàng rollout và rollback các revision của ứng dụng, được đại diện bởi image chạy trong container. Trong chương này, bạn đã học về các lệnh để kiểm soát revision history và các thao tác trên nó. Việc scale một Deployment thủ công đòi hỏi hiểu biết sâu sắc về các yêu cầu và tải của ứng dụng. Horizontal Pod Autoscaler có thể tự động scale số lượng replica dựa trên các ngưỡng CPU và memory quan sát được lúc runtime.

## Những điểm cốt yếu cho kỳ thi

**Nắm rõ mọi khía cạnh của Deployment**

Vì Deployment là một primitive trung tâm như vậy trong Kubernetes, bạn có thể chắc chắn rằng kỳ thi sẽ kiểm tra bạn về nó. Hãy biết cách tạo Deployment và học cách scale thành nhiều replica. Một trong những tính năng vượt trội của Deployment là chức năng rollout các revision mới. Hãy thực hành cách rollout một revision mới, kiểm tra rollout history và rollback về một revision trước đó.

**Hiểu các hệ quả khi sử dụng Horizontal Pod Autoscaler**

Số lượng replica do Deployment kiểm soát có thể được scale lên hoặc xuống bằng Horizontal Pod Autoscaler (HPA). Một HPA định nghĩa các ngưỡng cho tài nguyên như CPU và memory, những ngưỡng này sẽ báo cho object biết rằng cần xảy ra một sự kiện scaling. Điều quan trọng là phải hiểu rằng HPA chỉ hoạt động đúng nếu bạn cài đặt component metrics server và định nghĩa resource request và limit cho các container.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo một Deployment có tên `nginx` với 3 replica. Các Pod dùng image `nginx:1.23.0` và tên `nginx`. Deployment sử dụng label `tier=backend`. Pod template sử dụng label `app=v1`.

   Liệt kê Deployment và đảm bảo rằng đúng số lượng replica đang chạy.

   Cập nhật image thành `nginx:1.23.4`.

   Xác minh rằng thay đổi đã được rollout tới tất cả các replica.

   Gán change cause "Pick up patch version" cho revision.

   Scale Deployment lên 5 replica.

   Xem rollout history của Deployment. Đưa Deployment về lại revision 1.

   Đảm bảo rằng các Pod dùng image `nginx:1.23.0`.

2. Tạo một Deployment có tên `nginx` với 1 replica. Pod template của Deployment dùng container image `nginx:1.23.4`; thiết lập CPU resource request là 0.5 và memory resource request/limit là 500Mi.

   Tạo một HorizontalPodAutoscaler có tên `nginx-hpa` cho Deployment, scale tối thiểu 3 và tối đa 8 replica. Việc scaling dựa trên mức sử dụng CPU trung bình 75% và mức sử dụng memory trung bình 60%.

   Kiểm tra object HorizontalPodAutoscaler và xác định lượng tài nguyên đang được sử dụng. Bạn dự kiến sẽ có bao nhiêu replica?

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao gồm nội dung của chương này:
>
> - Creating and Manually Scaling a Deployment
> - Rolling Out a New Revision for a Deployment
> - Creating a Horizontal Pod Autoscaler
