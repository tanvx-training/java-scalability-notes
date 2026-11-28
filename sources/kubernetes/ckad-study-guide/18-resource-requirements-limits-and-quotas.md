# Chương 18. Resource Requirements, Limits và Quotas

Workload chạy trong Pod sẽ tiêu thụ một lượng tài nguyên nhất định (ví dụ CPU và bộ nhớ). Bạn nên định nghĩa resource requirement (yêu cầu tài nguyên) cho các ứng dụng đó. Ở cấp container, bạn có thể định nghĩa lượng tài nguyên tối thiểu cần để chạy ứng dụng, cũng như lượng tài nguyên tối đa mà ứng dụng được phép tiêu thụ. Lập trình viên ứng dụng nên xác định mức tài nguyên phù hợp (right-sizing) bằng load test hoặc bằng cách theo dõi mức tiêu thụ tài nguyên lúc runtime.

> **Ghi chú**
>
> Kubernetes đo tài nguyên CPU bằng millicore và tài nguyên bộ nhớ bằng byte. Đó là lý do bạn có thể thấy tài nguyên được định nghĩa là `600m` hoặc `100Mi`. Để tìm hiểu sâu về các đơn vị tài nguyên này, bạn nên tham khảo mục "Resource units in Kubernetes" trong tài liệu chính thức.

Quản trị viên Kubernetes có thể đặt ra các biện pháp để bắt buộc việc sử dụng dung lượng tài nguyên sẵn có. Chúng ta sẽ thảo luận hai primitive của Kubernetes trong lĩnh vực này: ResourceQuota và LimitRange. ResourceQuota định nghĩa các ràng buộc tài nguyên tổng hợp ở cấp namespace. LimitRange là một policy dùng để ràng buộc hoặc gán giá trị mặc định cho việc cấp phát tài nguyên của một object đơn lẻ thuộc một kiểu cụ thể (chẳng hạn một Pod hoặc một PersistentVolumeClaim).

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand and define resource requirements, limits, and quotas (Hiểu và định nghĩa resource requirement, limit và quota)

## Làm việc với Resource Requirement

Thực tiễn được khuyến nghị là bạn nên chỉ định resource request và limit cho mọi container. Việc xác định các kỳ vọng về tài nguyên đó không phải lúc nào cũng dễ dàng, đặc biệt với những ứng dụng chưa từng được chạy trong môi trường production. Load test ứng dụng sớm trong chu kỳ phát triển có thể giúp phân tích nhu cầu tài nguyên. Những điều chỉnh tiếp theo có thể được thực hiện bằng cách theo dõi mức tiêu thụ tài nguyên của ứng dụng sau khi deploy nó lên cluster.

### Định nghĩa Resource Request cho container

Một thước đo được dùng khi lập lịch (scheduling) workload là resource request được định nghĩa bởi các container trong một Pod. Các tài nguyên thường được chỉ định là CPU và bộ nhớ. Scheduler đảm bảo rằng dung lượng tài nguyên của node có thể đáp ứng resource requirement của Pod. Cụ thể hơn, scheduler tính tổng resource request theo từng loại tài nguyên trên tất cả các container được định nghĩa trong Pod và so sánh chúng với tài nguyên còn trống của node.

Mỗi container trong một Pod có thể định nghĩa resource request của riêng nó. Bảng 18-1 mô tả các tùy chọn có sẵn kèm giá trị ví dụ.

*Bảng 18-1. Các tùy chọn cho resource request*

| Thuộc tính YAML | Mô tả | Giá trị ví dụ |
|---|---|---|
| `spec.containers[].resources.requests.cpu` | Loại tài nguyên CPU | `500m` (năm trăm millicpu) |
| `spec.containers[].resources.requests.memory` | Loại tài nguyên bộ nhớ | `64Mi` (2^26 byte) |
| `spec.containers[].resources.requests.hugepages-<size>` | Loại tài nguyên huge page | `hugepages-2Mi: 60Mi` |
| `spec.containers[].resources.requests.ephemeral-storage` | Loại tài nguyên ephemeral storage | `4Gi` |

Để làm rõ cách sử dụng các resource request này, chúng ta sẽ xem một định nghĩa ví dụ. YAML manifest của Pod trong Ví dụ 18-1 định nghĩa hai container, mỗi container có resource request riêng. Bất kỳ node nào được phép chạy Pod này đều cần đáp ứng được dung lượng bộ nhớ tối thiểu là 320Mi và 1250m CPU, tức tổng tài nguyên của cả hai container.

**Ví dụ 18-1. Thiết lập resource request cho container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rate-limiter
spec:
  containers:
  - name: business-app
    image: bmuschko/nodejs-business-app:1.0.0
    ports:
    - containerPort: 8080
    resources:
      requests:
        memory: "256Mi"
        cpu: "1"
  - name: ambassador
    image: bmuschko/nodejs-ambassador:1.0.0
    ports:
    - containerPort: 8081
    resources:
      requests:
        memory: "64Mi"
        cpu: "250m"
```

Hoàn toàn có khả năng một Pod không thể được lập lịch do các node không đủ tài nguyên trống. Trong những trường hợp đó, event log của Pod sẽ chỉ ra tình huống này với lý do `PodExceedsFreeCPU` hoặc `PodExceedsFreeMemory`. Để biết thêm thông tin về cách troubleshoot và giải quyết tình huống này, hãy xem mục liên quan trong tài liệu.

### Định nghĩa Resource Limit cho container

Một thước đo khác mà bạn có thể đặt cho container là resource limit. Resource limit đảm bảo rằng container không thể tiêu thụ nhiều hơn lượng tài nguyên được cấp. Ví dụ, bạn có thể quy định rằng ứng dụng chạy trong container phải bị giới hạn ở mức 1000m CPU và 512Mi bộ nhớ.

Tùy thuộc vào container runtime mà cluster sử dụng, việc vượt quá bất kỳ resource limit cho phép nào sẽ dẫn đến việc process của ứng dụng chạy trong container bị chấm dứt, hoặc hệ thống sẽ ngăn việc cấp phát tài nguyên vượt quá limit. Để tìm hiểu chuyên sâu về cách container runtime Docker Engine xử lý resource limit, hãy xem tài liệu.

Bảng 18-2 mô tả các tùy chọn có sẵn kèm giá trị ví dụ.

*Bảng 18-2. Các tùy chọn cho resource limit*

| Thuộc tính YAML | Mô tả | Giá trị ví dụ |
|---|---|---|
| `spec.containers[].resources.limits.cpu` | Loại tài nguyên CPU | `500m` (500 millicpu) |
| `spec.containers[].resources.limits.memory` | Loại tài nguyên bộ nhớ | `64Mi` (2^26 byte) |
| `spec.containers[].resources.limits.hugepages-<size>` | Loại tài nguyên huge page | `hugepages-2Mi: 60Mi` |
| `spec.containers[].resources.limits.ephemeral-storage` | Loại tài nguyên ephemeral storage | `4Gi` |

Ví dụ 18-2 minh họa việc định nghĩa limit trong thực tế. Ở đây, container có tên `business-app` không thể sử dụng quá 512Mi bộ nhớ. Container có tên `ambassador` định nghĩa limit là 128Mi bộ nhớ.

**Ví dụ 18-2. Thiết lập resource limit cho container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rate-limiter
spec:
  containers:
  - name: business-app
    image: bmuschko/nodejs-business-app:1.0.0
    ports:
    - containerPort: 8080
    resources:
      limits:
        memory: "256Mi"
  - name: ambassador
    image: bmuschko/nodejs-ambassador:1.0.0
    ports:
    - containerPort: 8081
    resources:
      limits:
        memory: "64Mi"
```

### Định nghĩa cả Resource Request và Limit cho container

Để cung cấp cho Kubernetes bức tranh đầy đủ về kỳ vọng tài nguyên của ứng dụng, bạn phải chỉ định resource request và limit cho mọi container. Ví dụ 18-3 kết hợp resource request và limit trong một YAML manifest duy nhất.

**Ví dụ 18-3. Thiết lập resource request và limit cho container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: rate-limiter
spec:
  containers:
  - name: business-app
    image: bmuschko/nodejs-business-app:1.0.0
    ports:
    - containerPort: 8080
    resources:
      requests:
        memory: "256Mi"
        cpu: "1"
      limits:
        memory: "256Mi"
  - name: ambassador
    image: bmuschko/nodejs-ambassador:1.0.0
    ports:
    - containerPort: 8081
    resources:
      requests:
        memory: "64Mi"
        cpu: "250m"
      limits:
        memory: "64Mi"
```

Việc gán resource requirement tĩnh cho container là một quá trình ước lượng gần đúng. Bạn muốn tối đa hóa hiệu quả sử dụng tài nguyên trong Kubernetes cluster của mình. Đáng tiếc là tài liệu Kubernetes không đưa ra nhiều hướng dẫn về best practice. Bài blog "For the Love of God, Stop Using CPU Limits on Kubernetes" đưa ra các hướng dẫn sau:

- Luôn định nghĩa memory request.
- Luôn định nghĩa memory limit.
- Luôn đặt memory request bằng với limit.
- Luôn định nghĩa CPU request.
- Không dùng CPU limit.

Sau khi đưa ứng dụng lên production, bạn vẫn cần theo dõi các mẫu tiêu thụ tài nguyên của ứng dụng. Hãy xem xét mức tiêu thụ tài nguyên lúc runtime và theo dõi hành vi scheduling thực tế cũng như các hành vi không mong muốn có thể xảy ra khi ứng dụng nhận tải. Tìm được điểm cân bằng hợp lý có thể khá vất vả. Các dự án như Goldilocks và KRR đã ra đời để đưa ra khuyến nghị và hướng dẫn về việc xác định resource request một cách phù hợp. Các tùy chọn khác, như container resize policy được giới thiệu trong Kubernetes 1.27, cho phép kiểm soát chi tiết hơn cách tài nguyên CPU và bộ nhớ của container được tự động thay đổi kích thước lúc runtime.

## Làm việc với Resource Quota

Primitive ResourceQuota của Kubernetes thiết lập lượng tài nguyên tối đa có thể sử dụng cho mỗi namespace. Khi đã được áp dụng, Kubernetes scheduler sẽ đảm nhận việc thực thi các quy tắc đó. Danh sách sau đây cho bạn hình dung về các quy tắc có thể định nghĩa:

- Đặt giới hạn trên cho số lượng object có thể được tạo đối với một kiểu cụ thể (ví dụ tối đa ba Pod).
- Giới hạn tổng tài nguyên tính toán (ví dụ 3Gi RAM).
- Yêu cầu một Quality of Service (QoS) class cho Pod (ví dụ `BestEffort` để chỉ ra rằng Pod không được đặt bất kỳ memory hay CPU limit hoặc request nào).

### Tạo ResourceQuota

Việc tạo một object ResourceQuota thường là công việc của quản trị viên Kubernetes, nhưng định nghĩa và tạo một object như vậy khá dễ dàng. Đầu tiên, hãy tạo namespace mà quota sẽ áp dụng:

```bash
$ kubectl create namespace team-awesome
namespace/team-awesome created
```

Tiếp theo, định nghĩa ResourceQuota bằng YAML. Để minh họa chức năng của ResourceQuota, hãy thêm các ràng buộc cho namespace như trong Ví dụ 18-4.

**Ví dụ 18-4. Định nghĩa hard resource limit bằng ResourceQuota**

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: awesome-quota
  namespace: team-awesome
spec:
  hard:
    pods: 2
    requests.cpu: "1"
    requests.memory: 1024Mi
    limits.cpu: "4"
    limits.memory: 4096Mi
```

❶ Giới hạn số lượng Pod là 2.

❷ Định nghĩa tài nguyên tối thiểu được request trên tất cả các Pod ở trạng thái chưa kết thúc (non-terminal) là 1 CPU và 1024Mi RAM.

❸ Định nghĩa tài nguyên tối đa được sử dụng bởi tất cả các Pod ở trạng thái chưa kết thúc là 4 CPU và 4096Mi RAM.

Bạn đã sẵn sàng tạo ResourceQuota cho namespace:

```bash
$ kubectl create -f awesome-quota.yaml
resourcequota/awesome-quota created
```

### Hiển thị chi tiết ResourceQuota

Bạn có thể hiển thị bảng tổng quan về tài nguyên đã sử dụng so với hard limit bằng lệnh `kubectl describe`:

```text
$ kubectl describe resourcequota awesome-quota -n team-awesome
Name:            awesome-quota
Namespace:            team-awesome
Resource              Used Hard
--------              ----    ----
limits.cpu            0       4
limits.memory         0       4Gi
pods                  0       2
requests.cpu          0       1
requests.memory       0       1Gi
```

Cột `Hard` liệt kê đúng các giá trị bạn đã cung cấp trong định nghĩa ResourceQuota. Các giá trị đó sẽ không thay đổi chừng nào bạn chưa sửa đặc tả của object. Ở cột `Used`, bạn có thể thấy mức tiêu thụ tài nguyên tổng hợp thực tế trong namespace. Tại thời điểm này, tất cả các giá trị đều là 0 vì chưa có Pod nào được tạo.

### Khám phá hành vi runtime của ResourceQuota

Với các quy tắc quota đã được áp dụng cho namespace `team-awesome`, chúng ta muốn xem việc thực thi chúng trong thực tế. Chúng ta sẽ bắt đầu bằng cách tạo nhiều Pod hơn số lượng tối đa, tức là hai. Để kiểm tra điều này, chúng ta có thể tạo Pod với bất kỳ định nghĩa nào. Ví dụ, chúng ta dùng một định nghĩa tối giản chạy image `nginx:1.25.3` trong container, như trong Ví dụ 18-5.

**Ví dụ 18-5. Một Pod không có resource requirement**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
  namespace: team-awesome
spec:
  containers:
  - image: nginx:1.25.3
    name: nginx
```

Từ định nghĩa YAML được lưu trong *nginx-pod.yaml*, hãy tạo một Pod và xem điều gì xảy ra. Thực tế, Kubernetes sẽ từ chối tạo object với thông báo lỗi sau:

```text
$ kubectl apply -f nginx-pod.yaml
Error from server (Forbidden): error when creating "nginx-pod.yaml": \
pods "nginx" is forbidden: failed quota: awesome-quota: must specify \
limits.cpu for: nginx; limits.memory for: nginx; requests.cpu for: \
nginx; requests.memory for: nginx
```

Vì chúng ta đã định nghĩa resource quota tối thiểu và tối đa cho các object trong namespace, chúng ta phải đảm bảo rằng các object Pod thực sự định nghĩa resource request và limit. Hãy sửa định nghĩa ban đầu bằng cách cập nhật phần chỉ thị dưới `resources`, như trong Ví dụ 18-6.

**Ví dụ 18-6. Một Pod có resource requirement**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
  namespace: team-awesome
spec:
  containers:
  - image: nginx:1.25.3
    name: nginx
    resources:
      requests:
        cpu: "0.5"
        memory: "512Mi"
      limits:
        cpu: "1"
        memory: "1024Mi"
```

Chúng ta có thể tạo hai Pod với tên riêng biệt — `nginx1` và `nginx2` — từ manifest đó; tổng resource requirement của chúng vẫn nằm trong giới hạn được định nghĩa trong ResourceQuota:

```text
$ kubectl apply -f nginx-pod1.yaml
pod/nginx1 created
$ kubectl apply -f nginx-pod2.yaml
pod/nginx2 created
$ kubectl describe resourcequota awesome-quota -n team-awesome
Name:                 awesome-quota
Namespace:            team-awesome
Resource              Used    Hard
--------              ----    ----
limits.cpu            2       4
limits.memory         2Gi     4Gi
pods                  2       2
requests.cpu          1       1
requests.memory       1Gi     1Gi
```

Bạn có thể hình dung điều gì sẽ xảy ra nếu chúng ta thử tạo thêm một Pod với định nghĩa giống `nginx1` và `nginx2`. Việc tạo sẽ thất bại vì hai lý do. Lý do thứ nhất là chúng ta không được phép tạo Pod thứ ba trong namespace, vì số lượng tối đa được đặt là hai. Lý do thứ hai là chúng ta sẽ vượt quá mức tối đa được cấp cho `requests.cpu` và `requests.memory`. Thông báo lỗi sau cung cấp cho chúng ta thông tin này:

```text
$ kubectl apply -f nginx-pod3.yaml
Error from server (Forbidden): error when creating "nginx-pod3.yaml": \
pods "nginx3" is forbidden: exceeded quota: awesome-quota, requested: \
pods=1,requests.cpu=500m,requests.memory=512Mi, used: pods=2,requests.cpu
requests.memory=1Gi, limited: pods=2,requests.cpu=1,requests.memory=1Gi
```

## Làm việc với Limit Range

Ở phần trước, bạn đã học cách resource quota có thể hạn chế tổng mức tiêu thụ tài nguyên trong một namespace cụ thể. Đối với từng object Pod riêng lẻ, resource quota không thể đặt bất kỳ ràng buộc nào. Đó là lúc limit range phát huy tác dụng. Việc thực thi các quy tắc LimitRange diễn ra trong giai đoạn admission control khi xử lý một API request.

LimitRange là một primitive của Kubernetes dùng để ràng buộc hoặc gán giá trị mặc định cho việc cấp phát tài nguyên của các kiểu object cụ thể:

- Bắt buộc mức sử dụng tài nguyên tính toán tối thiểu và tối đa cho mỗi Pod hoặc container trong một namespace
- Bắt buộc storage request tối thiểu và tối đa cho mỗi PersistentVolumeClaim trong một namespace
- Bắt buộc một tỷ lệ giữa request và limit cho một tài nguyên trong một namespace
- Đặt request/limit mặc định cho tài nguyên tính toán trong một namespace và tự động đưa (inject) chúng vào container lúc runtime

> **Định nghĩa nhiều hơn một LimitRange trong một namespace**
>
> Tốt nhất là chỉ tạo một object LimitRange duy nhất cho mỗi namespace. Resource request và limit mặc định được chỉ định bởi nhiều object LimitRange trong cùng một namespace sẽ khiến việc chọn quy tắc trở nên không xác định (non-deterministic). Chỉ một trong các định nghĩa mặc định sẽ được áp dụng, nhưng bạn không thể đoán trước là cái nào.

### Tạo LimitRange

LimitRange cung cấp một danh sách các thuộc tính ràng buộc có thể cấu hình. Tất cả đều được mô tả rất chi tiết trong tài liệu Kubernetes API cho LimitRangeSpec. Ví dụ 18-7 cho thấy YAML manifest của một LimitRange sử dụng một số thuộc tính ràng buộc.

**Ví dụ 18-7. Một limit range định nghĩa nhiều tiêu chí ràng buộc**

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: cpu-resource-constraint
spec:
  limits:
  - type: Container
    defaultRequest:
      cpu: 200m
    default:
      cpu: 200m
    min:
      cpu: 100m
    max:
      cpu: "2"
```

❶ Ngữ cảnh mà các ràng buộc được áp dụng. Trong trường hợp này là một container chạy trong Pod.

❷ Giá trị CPU resource request mặc định được gán cho container nếu không được cung cấp.

❸ Giá trị CPU resource limit mặc định được gán cho container nếu không được cung cấp.

❹ Giá trị CPU resource request và limit tối thiểu và tối đa có thể gán cho một container.

Như thường lệ, chúng ta có thể tạo object từ manifest bằng lệnh `kubectl create` hoặc `kubectl apply`. Định nghĩa của LimitRange đã được lưu trong file *cpu-resource-constraint-limitrange.yaml*:

```bash
$ kubectl apply -f cpu-resource-constraint.yaml
limitrange/cpu-resource-constraint created
```

Các ràng buộc sẽ được áp dụng tự động khi tạo object mới. Việc thay đổi ràng buộc của một object LimitRange đã tồn tại sẽ không ảnh hưởng gì đến các Pod đang chạy.

### Hiển thị chi tiết LimitRange

Các object LimitRange đang tồn tại có thể được kiểm tra bằng lệnh `kubectl describe`. Lệnh sau hiển thị chi tiết của object LimitRange có tên `cpu-resource-constraint`:

```text
$ kubectl describe limitrange cpu-resource-constraint
Name:           cpu-resource-constraint
Namespace:      default
Type            Resource Min    Max Default Request               Default Limit   ...
----            -------- ---    --- ---------------               -------------
Container       cpu          100m    2     200m                   200m            ...
```

Output của lệnh hiển thị mỗi ràng buộc limit trên một dòng. Bất kỳ thuộc tính ràng buộc nào không được object đặt tường minh sẽ hiển thị ký tự gạch ngang (`-`) làm giá trị được gán.

### Khám phá hành vi runtime của LimitRange

Hãy minh họa tác động của LimitRange đối với việc tạo Pod. Chúng ta sẽ đi qua hai trường hợp sử dụng khác nhau:

1. Tự động đặt resource requirement nếu định nghĩa Pod không cung cấp chúng.
2. Ngăn chặn việc tạo Pod nếu resource requirement được khai báo bị LimitRange cấm.

#### Đặt resource requirement mặc định

LimitRange định nghĩa CPU resource request mặc định là 200m và CPU resource limit mặc định là 200m. Điều đó có nghĩa là nếu một Pod sắp được tạo mà không định nghĩa CPU resource request và limit, LimitRange sẽ tự động gán các giá trị mặc định.

Ví dụ 18-8 cho thấy một định nghĩa Pod không có resource requirement.

**Ví dụ 18-8. Một Pod không định nghĩa resource requirement**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-without-resource-requirements
spec:
  containers:
  - image: nginx:1.25.3
    name: nginx
```

Việc tạo object từ nội dung được lưu trong file *nginx-without-resource-requirements.yaml* sẽ hoạt động như mong đợi:

```bash
$ kubectl apply -f nginx-without-resource-requirements.yaml
pod/nginx-without-resource-requirements created
```

Object Pod sẽ bị thay đổi (mutate) theo hai cách. Thứ nhất, resource requirement mặc định do LimitRange đặt ra được áp dụng. Thứ hai, một annotation với key `kubernetes.io/limit-ranger` sẽ được thêm vào, cung cấp thông tin meta về những gì đã được thay đổi. Bạn có thể tìm thấy cả hai thông tin này trong output của lệnh `describe`:

```text
$ kubectl describe pod nginx-without-resource-requirements
...
Annotations:      kubernetes.io/limit-ranger: LimitRanger plugin set: cpu
request for container nginx; cpu limit for container nginx
...
Containers:
  nginx:
      ...
      Limits:
        cpu: 200m
      Requests:
        cpu: 200m
...
```

#### Bắt buộc resource requirement

LimitRange cũng có thể bắt buộc resource limit. Với object LimitRange chúng ta đã tạo trước đó, lượng CPU tối thiểu được đặt là 100m và lượng CPU tối đa được đặt là 2. Để thấy hành vi bắt buộc này trong thực tế, chúng ta sẽ tạo một Pod mới như trong Ví dụ 18-9.

**Ví dụ 18-9. Một Pod định nghĩa CPU resource request và limit**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-with-resource-requirements
spec:
  containers:
  - image: nginx:1.25.3
    name: nginx
    resources:
      requests:
        cpu: "50m"
      limits:
        cpu: "3"
```

Resource requirement của Pod này không tuân theo các ràng buộc mà object LimitRange mong đợi. CPU resource request nhỏ hơn 100m, và CPU resource limit lớn hơn 2. Kết quả là object sẽ không được tạo và một thông báo lỗi tương ứng sẽ được hiển thị:

```text
$ kubectl apply -f nginx-with-resource-requirements.yaml
Error from server (Forbidden): error when creating "nginx-with-resource-\
requirements.yaml": pods "nginx-with-resource-requirements" is forbidden
[minimum cpu usage per Container is 100 m, but request is 50 m, maximum c
usage per Container is 2, but limit is 3]
```

Thông báo lỗi cung cấp một số gợi ý về định nghĩa tài nguyên được mong đợi. Đáng tiếc là thông báo không chỉ ra tên của object LimitRange đang bắt buộc các kỳ vọng đó. Hãy chủ động kiểm tra xem một object LimitRange đã được tạo cho namespace hay chưa và những tham số nào đã được đặt bằng `kubectl get limitranges`.

## Tóm tắt

Resource request là một trong nhiều yếu tố mà thuật toán của kube-scheduler xem xét khi quyết định node nào có thể lập lịch cho một Pod. Một container có thể chỉ định request bằng `spec.containers[].resources.requests`. Scheduler chọn node dựa trên dung lượng phần cứng còn trống của nó. Resource limit đảm bảo rằng container không thể tiêu thụ nhiều hơn lượng tài nguyên được cấp. Limit có thể được định nghĩa cho container bằng thuộc tính `spec.containers[].resources.limits`. Nếu một ứng dụng tiêu thụ nhiều tài nguyên hơn mức cho phép (ví dụ do memory leak trong phần cài đặt), container runtime nhiều khả năng sẽ chấm dứt process của ứng dụng.

Resource quota định nghĩa các tài nguyên tính toán (ví dụ CPU, RAM và ephemeral storage) dành cho một namespace nhằm ngăn các Pod chạy trong đó tiêu thụ không giới hạn. Theo đó, các Pod phải hoạt động trong phạm vi tài nguyên này bằng cách khai báo kỳ vọng tài nguyên tối thiểu và tối đa của chúng. Bạn cũng có thể giới hạn số lượng object thuộc các kiểu tài nguyên (như Pod, Secret hoặc ConfigMap) được phép tạo. Kubernetes scheduler sẽ thực thi các giới hạn đó khi có yêu cầu tạo object.

Limit range khác với ResourceQuota ở chỗ nó định nghĩa ràng buộc tài nguyên cho một object đơn lẻ thuộc một kiểu cụ thể. Nó cũng có thể hỗ trợ việc quản trị (governance) object bằng cách chỉ định các giá trị tài nguyên mặc định sẽ được tự động áp dụng nếu API request tạo object không cung cấp thông tin này.

## Những điểm cốt yếu cho kỳ thi

*Trải nghiệm tác động của resource requirement đối với scheduling và autoscaling*

Một container được định nghĩa trong Pod có thể chỉ định resource request và limit. Hãy thực hành các tình huống trong đó bạn định nghĩa các requirement này riêng lẻ và kết hợp cho Pod một container và multi-container Pod. Khi tạo Pod, bạn cần thấy được tác động của chúng lên việc lập lịch object trên một node. Ngoài ra, hãy thực hành cách xác định dung lượng tài nguyên còn trống của một node.

*Hiểu mục đích và tác động runtime của resource quota*

ResourceQuota định nghĩa giới hạn tài nguyên cho các object nằm trong một namespace. Các giới hạn được dùng phổ biến nhất áp dụng cho tài nguyên tính toán. Hãy thực hành định nghĩa chúng và hiểu tác động của chúng đối với việc tạo Pod. Điều quan trọng là phải biết lệnh liệt kê các hard requirement của một ResourceQuota cùng các tài nguyên đang được sử dụng. Bạn sẽ thấy ResourceQuota còn cung cấp những tùy chọn khác. Hãy tìm hiểu chi tiết hơn về chúng để có cái nhìn rộng hơn về chủ đề này.

*Hiểu mục đích và tác động runtime của limit range*

LimitRange có thể chỉ định ràng buộc tài nguyên và giá trị mặc định cho các primitive cụ thể. Nếu bạn gặp tình huống nhận được thông báo lỗi khi tạo object, hãy kiểm tra xem có object limit range nào đang bắt buộc những ràng buộc đó hay không. Đáng tiếc là thông báo lỗi không chỉ ra object nào đang bắt buộc, nên bạn có thể phải chủ động liệt kê các object LimitRange để xác định các ràng buộc.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Bạn được giao nhiệm vụ tạo một Pod để chạy một ứng dụng trong container. Trong quá trình phát triển ứng dụng, bạn đã chạy load test để xác định lượng tài nguyên tối thiểu cần thiết và lượng tài nguyên tối đa mà ứng dụng được phép tăng lên. Hãy định nghĩa các resource request và limit đó cho Pod.

   Định nghĩa một Pod có tên `hello-world` chạy container image `bmuschko/nodejs-hello-world:1.0.0`. Container expose port 3000.

   Thêm một Volume kiểu `emptyDir` và mount nó vào container tại đường dẫn `/var/log`.

   Với container, chỉ định lượng tài nguyên tối thiểu sau:

   - CPU: 100m
   - Memory: 500Mi
   - Ephemeral storage: 1Gi

   Với container, chỉ định lượng tài nguyên tối đa sau:

   - Memory: 500Mi
   - Ephemeral storage: 2Gi

   Tạo Pod từ YAML manifest. Kiểm tra chi tiết Pod. Pod chạy trên node nào?

2. Trong bài tập này, bạn sẽ tạo một resource quota với CPU và memory limit cụ thể cho một namespace mới. Các Pod được tạo trong namespace sẽ phải tuân theo các limit đó.

   Tạo một ResourceQuota có tên `app` trong namespace `rq-demo` bằng định nghĩa YAML sau trong file *resourcequota.yaml*:

   ```yaml
   apiVersion: v1
   kind: ResourceQuota
   metadata:
     name: app
   spec:
     hard:
       pods: "2"
       requests.cpu: "2"
       requests.memory: 500Mi
   ```

   Tạo một Pod mới vượt quá limit của resource quota, ví dụ bằng cách định nghĩa 1Gi memory nhưng vẫn nằm dưới mức CPU, ví dụ 0.5. Ghi lại thông báo lỗi.

   Thay đổi request limit để đáp ứng các requirement, nhằm đảm bảo Pod có thể được tạo thành công. Ghi lại output của lệnh hiển thị lượng tài nguyên đã sử dụng cho namespace.

3. LimitRange có thể hạn chế mức tiêu thụ tài nguyên của các Pod trong một namespace và gán tài nguyên tính toán mặc định nếu không có resource requirement nào được định nghĩa. Bạn sẽ thực hành tác động của LimitRange đối với việc tạo Pod trong các tình huống khác nhau.

   Di chuyển đến thư mục *app-a/ch18/limitrange* của GitHub repository *bmuschko/ckad-study-guide* đã checkout. Kiểm tra định nghĩa YAML manifest trong file *setup.yaml*. Tạo các object từ file YAML manifest đó.

   Tạo một Pod mới có tên `pod-without-resource-requirements` trong namespace `d92` sử dụng container image `nginx:1.23.4-alpine` mà không có bất kỳ resource requirement nào. Kiểm tra chi tiết Pod. Bạn kỳ vọng những định nghĩa tài nguyên nào sẽ được gán?

   Tạo một Pod mới có tên `pod-with-more-cpu-resource-requirements` trong namespace `d92` sử dụng container image `nginx:1.23.4-alpine` với CPU resource request là 400m và limit là 1.5. Bạn kỳ vọng thấy hành vi runtime nào?

   Tạo một Pod mới có tên `pod-with-less-cpu-resource-requirements` trong namespace `d92` sử dụng container image `nginx:1.23.4-alpine` với CPU resource request là 350m và limit là 400m. Bạn kỳ vọng thấy hành vi runtime nào?

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Defining Container Resource Requests and Limits
> - Defining a Resource Quota for a Namespace
> - Creating a Pod Conforming with LimitRange in a Namespace
