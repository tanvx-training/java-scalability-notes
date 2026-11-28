# Chương 9. Labels và Annotations

Chương trình thi không đề cập rõ ràng đến khái niệm label; tuy nhiên, đây là một khái niệm quan trọng để hiểu cách một số primitive của Kubernetes hoạt động bên trong. Để tránh nhầm lẫn label với annotation, chúng ta cũng sẽ thảo luận về những điểm chung và khác biệt giữa hai khái niệm này.

Label là một công cụ thiết yếu để truy vấn, lọc và sắp xếp các object Kubernetes. Annotation đại diện cho metadata mang tính mô tả của các object Kubernetes nhưng không thể dùng để truy vấn. Trong chương này, bạn sẽ học cách gán và sử dụng cả hai khái niệm.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương trình thi không đề cập rõ ràng đến label và annotation. Việc hiểu label là quan trọng vì các primitive như Deployment, Service và NetworkPolicy không thể hoạt động nếu thiếu chúng.

## Làm việc với Label

Kubernetes cho phép bạn gán các cặp key-value cho object để sau này có thể dùng chúng trong một truy vấn tìm kiếm. Những cặp key-value đó được gọi là *label*. Để dễ hình dung, bạn có thể nghĩ về label như các tag của một bài blog.

Một label mô tả object Kubernetes bằng các thuật ngữ rõ ràng (ví dụ: một danh mục như "frontend" hay "backend"), nhưng nó không dành cho các mô tả dài dòng gồm nhiều từ về chức năng của object. Theo đặc tả, Kubernetes giới hạn độ dài của label tối đa 63 ký tự và chỉ cho phép một tập ký tự chữ-số và ký tự phân cách nhất định.

Hình 9-1 minh hoạ các Pod có tên `frontend`, `backend` và `database`. Mỗi Pod khai báo một tập label riêng.

![Hình 9-1. Các Pod có label](images/09-labels-and-annotations/fig-01.png)

*Hình 9-1. Các Pod có label*

Thông lệ là gán một hoặc nhiều label cho object lúc tạo; tuy nhiên, bạn có thể sửa đổi chúng khi cần đối với một object đang chạy (live object). Khi lần đầu nhìn thấy label, chúng có vẻ không quan trọng — nhưng tầm quan trọng của chúng là không thể xem nhẹ. Chúng rất cần thiết để hiểu hành vi lúc runtime của các object Kubernetes nâng cao hơn như Deployment và Service. Ở phần sau của chương này, chúng ta sẽ thấy ý nghĩa thực tế của label khi tìm hiểu kỹ hơn về Deployment.

### Khai báo Label

Bạn có thể khai báo label theo cách imperative bằng lệnh `run` hoặc theo cách declarative trong section `metadata.labels` của YAML manifest. Command-line option `--labels` (hoặc dạng viết tắt `-l`) định nghĩa một danh sách label phân tách bằng dấu phẩy khi tạo Pod. Lệnh sau tạo một Pod mới với hai label từ command line:

```bash
$ kubectl run labeled-pod --image=nginx:1.25.1 \
  --labels=tier=backend,env=dev
pod/labeled-pod created
```

Gán label cho object Kubernetes bằng cách chỉnh sửa manifest đòi hỏi phải thay đổi section `metadata`. Ví dụ 9-1 cho thấy định nghĩa Pod tương ứng với lệnh trước đó nếu chúng ta bắt đầu từ YAML manifest.

**Ví dụ 9-1. Một Pod định nghĩa hai label**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: labeled-pod
  labels:
    env: dev
    tier: backend
spec:
  containers:
  - image: nginx:1.25.1
    name: nginx
```

### Kiểm tra Label

Bạn có thể kiểm tra các label được gán cho một object Kubernetes từ nhiều góc độ khác nhau. Ở đây, chúng ta sẽ xem các cách phổ biến nhất để xác định label của một Pod. Giống như với mọi thông tin runtime khác, bạn có thể dùng lệnh `describe` hoặc `get` để lấy label:

```bash
$ kubectl describe pod labeled-pod | grep -C 2 Labels:
...
Labels:       env=dev
              tier=backend
...
$ kubectl get pod labeled-pod -o yaml | grep -C 1 labels:
metadata:
  labels:
    env: dev
    tier: backend
...
```

Nếu muốn liệt kê label cho tất cả các loại object hoặc cho một loại object cụ thể, hãy dùng command-line option `--show-labels`. Option này rất tiện khi bạn cần sàng lọc qua một danh sách object dài. Output sẽ tự động thêm một cột mới có tên `LABELS`:

```bash
$ kubectl get pods --show-labels
NAME          READY   STATUS    RESTARTS   AGE   LABELS
labeled-pod   1/1     Running   0          38m   env=dev,tier=backend
```

### Sửa đổi Label cho một Live Object

Bạn có thể thêm hoặc xoá label khỏi một object Kubernetes đang tồn tại, hoặc đơn giản là sửa đổi một label hiện có bất cứ lúc nào. Một cách để làm điều này là chỉnh sửa live object và thay đổi định nghĩa label trong section `metadata.labels`. Cách còn lại, cho tốc độ thao tác nhanh hơn một chút, là lệnh `label`. Các lệnh sau thêm một label mới, thay đổi giá trị của label, rồi xoá label bằng ký tự dấu trừ:

```bash
$ kubectl label pod labeled-pod region=eu
pod/labeled-pod labeled
$ kubectl get pod labeled-pod --show-labels
NAME          READY   STATUS    RESTARTS   AGE   LABELS
labeled-pod   1/1     Running   0          22h   env=dev,region=eu,tier=ba
$ kubectl label pod labeled-pod region=us --overwrite
pod/labeled-pod labeled
$ kubectl get pod labeled-pod --show-labels
NAME          READY   STATUS    RESTARTS   AGE   LABELS
labeled-pod   1/1     Running   0          22h   env=dev,region=us,tier=ba
$ kubectl label pod labeled-pod region-
pod/labeled-pod labeled
$ kubectl get pod labeled-pod --show-labels
NAME          READY   STATUS    RESTARTS   AGE   LABELS
labeled-pod   1/1     Running   0          22h   env=dev,tier=backend
```

### Sử dụng Label Selector

Label chỉ trở nên có ý nghĩa khi được kết hợp với tính năng lựa chọn (selection). Một *label selector* sử dụng một tập tiêu chí để truy vấn các object Kubernetes. Ví dụ, bạn có thể dùng label selector để diễn đạt "chọn tất cả các Pod có label `env=dev`, `tier=frontend`, và có một label với key `version` bất kể giá trị được gán là gì", như minh hoạ trong Hình 9-2.

![Hình 9-2. Chọn Pod theo tiêu chí label](images/09-labels-and-annotations/fig-02.png)

*Hình 9-2. Chọn Pod theo tiêu chí label*

Kubernetes cung cấp hai cách để chọn object theo label: từ command line và bên trong manifest. Hãy cùng tìm hiểu cả hai cách.

#### Chọn theo label từ command line

Trên command line, bạn có thể chọn object theo label bằng option `--selector` (dạng viết tắt `-l`). Bạn có thể biểu diễn bộ lọc bằng cách cung cấp một *equality-based requirement* (yêu cầu dựa trên phép so sánh bằng) hoặc một *set-based requirement* (yêu cầu dựa trên tập hợp). Cả hai loại yêu cầu có thể được kết hợp trong một truy vấn.

Equality-based requirement có thể dùng các toán tử `=`, `==` hoặc `!=`. Bạn có thể phân tách nhiều điều kiện lọc bằng dấu phẩy, khi đó chúng được kết hợp với phép boolean `AND`. Hiện tại, việc chọn label theo equality-based chưa thể biểu diễn phép boolean `OR`. Một biểu thức điển hình có thể là: "chọn tất cả các Pod có label `env=prod`."

Set-based requirement có thể lọc object dựa trên một tập giá trị bằng các toán tử `in`, `notin` và `exists`. Các toán tử `in` và `notin` hoạt động dựa trên phép boolean `OR`. Một biểu thức điển hình có thể là: "chọn tất cả các Pod có label key `env` với giá trị `prod` hoặc `dev`."

Để minh hoạ chức năng này, chúng ta sẽ bắt đầu bằng việc thiết lập ba Pod khác nhau có label. Tất cả các lệnh `kubectl` đều dùng command-line option `--show-labels` để so sánh kết quả với kỳ vọng của chúng ta. Option `--show-labels` không cần thiết cho việc chọn theo label:

```bash
$ kubectl run frontend --image=nginx:1.25.1 --labels=env=prod,team=shiny
pod/frontend created
$ kubectl run backend --image=nginx:1.25.1 --labels=env=prod,team=legacy,app=v1.2.4
pod/backend created
$ kubectl run database --image=nginx:1.25.1 --labels=env=prod,team=storag
pod/database created
$ kubectl get pods --show-labels
NAME       READY   STATUS    RESTARTS   AGE   LABELS
backend    1/1     Running   0          37s   app=v1.2.4,env=prod,team=leg
database   1/1     Running   0          32s   env=prod,team=storage
frontend   1/1     Running   0          42s   env=prod,team=shiny
```

Chúng ta sẽ bắt đầu bằng việc lọc các Pod với một equality-based requirement. Ở đây, chúng ta tìm tất cả các Pod có label `env=prod`. Kết quả trả về cả ba Pod:

```bash
$ kubectl get pods -l env=prod --show-labels
NAME       READY   STATUS    RESTARTS   AGE   LABELS
backend    1/1     Running   0          37s   app=v1.2.4,env=prod,team=leg
database   1/1     Running   0          32s   env=prod,team=storage
frontend   1/1     Running   0          42s   env=prod,team=shiny
```

Thao tác lọc tiếp theo sử dụng một set-based requirement. Chúng ta yêu cầu tất cả các Pod có label key `team` với giá trị `storage` hoặc `shiny`. Kết quả chỉ trả về các Pod có tên `backend` và `frontend`:

```bash
$ kubectl get pods -l 'team in (shiny, legacy)' --show-labels
NAME       READY   STATUS    RESTARTS   AGE   LABELS
backend    1/1     Running   0          19m   app=v1.2.4,env=prod,team=leg
frontend   1/1     Running   0          20m   env=prod,team=shiny
```

Cuối cùng, chúng ta sẽ kết hợp một equality-based requirement với một set-based requirement. Kết quả chỉ trả về Pod `backend`:

```bash
$ kubectl get pods -l 'team in (shiny, legacy)',app=v1.2.4 --show-labels
NAME      READY   STATUS    RESTARTS   AGE   LABELS
backend   1/1     Running   0          29m   app=v1.2.4,env=prod,team=lega
```

#### Chọn theo label trong manifest

Một số object Kubernetes nâng cao như Deployment, Service hay network policy đóng vai trò proxy cấu hình cho các Pod. Chúng thường chọn một tập Pod theo label rồi cung cấp thêm giá trị gia tăng. Ví dụ, một network policy kiểm soát traffic mạng đi đến và đi ra từ một tập Pod. Chỉ những Pod có label khớp mới áp dụng các quy tắc mạng. Ví dụ 9-2 áp dụng network policy cho các Pod với equality-based requirement `tier=frontend`. Để biết thêm chi tiết về network policy, xem Chương 23.

**Ví dụ 9-2. Chọn theo label trong API của network policy**

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: frontend-network-policy
spec:
  podSelector:
    matchLabels:
      tier: frontend
...
```

Cách bạn định nghĩa việc chọn theo label trong manifest phụ thuộc vào API version của resource Kubernetes và có thể khác nhau giữa các loại. Nội dung trong các chương sau sẽ sử dụng việc chọn theo label rất nhiều.

### Các Label được khuyến nghị

Khi tiếp tục làm việc với label, bạn có thể sẽ thấy có những cặp key-value phổ biến mà bạn muốn gán cho các object. Nhiều label trong số đó xoay quanh metadata của ứng dụng, chẳng hạn như tên của component bạn đang deploy bằng một Pod, hoặc version của nó.

Kubernetes đề xuất một danh sách các label được khuyến nghị (recommended labels), tất cả đều bắt đầu bằng tiền tố key `app.kubernetes.io`. Ví dụ 9-3 cho thấy việc gán label version và component trong một định nghĩa Pod.

**Ví dụ 9-3. Một Pod sử dụng các label được khuyến nghị**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
  labels:
    app.kubernetes.io/version: "1.25.1"
    app.kubernetes.io/component: server
spec:
  containers:
  - name: nginx
    image: nginx:1.25.1
```

Hãy làm quen với các label được khuyến nghị này để bạn có thể dùng chúng trên tất cả các object mà bạn quản lý. Điều này mang lại lợi ích là giúp các công cụ trong hệ sinh thái Kubernetes dùng chung một thuật ngữ, và giúp các lập trình viên dùng chung một "ngôn ngữ" khi nói về meta information của ứng dụng.

## Làm việc với Annotation

Annotation được khai báo tương tự như label, nhưng chúng phục vụ một mục đích khác. Chúng đại diện cho các cặp key-value để cung cấp metadata mang tính mô tả. Điểm khác biệt quan trọng nhất là annotation không thể được dùng để truy vấn hay lựa chọn object. Các ví dụ điển hình về annotation có thể bao gồm commit hash ID của SCM, thông tin release, hoặc thông tin liên hệ của các team vận hành object đó. Hãy đảm bảo đặt giá trị của annotation trong dấu nháy đơn hoặc nháy kép nếu nó chứa ký tự đặc biệt hoặc khoảng trắng. Hình 9-3 minh hoạ một Pod với ba annotation.

![Hình 9-3. Pod có annotation](images/09-labels-and-annotations/fig-03.png)

*Hình 9-3. Pod có annotation*

Kubernetes định nghĩa một danh sách các annotation dành riêng (reserved annotation) mà nó sẽ đánh giá lúc runtime để kiểm soát hành vi runtime của object. Bạn có thể tìm thêm thông tin tại mục "Annotation dành riêng".

### Khai báo Annotation

Lệnh `kubectl run` không cung cấp command-line option để định nghĩa annotation tương tự như option dành cho label. Bạn sẽ phải bắt đầu bằng việc viết một YAML manifest và thêm các annotation mong muốn dưới `metadata.annotations`, như minh hoạ trong Ví dụ 9-4.

**Ví dụ 9-4. Một Pod định nghĩa ba annotation**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: annotated-pod
  annotations:
    commit: 866a8dc
    author: 'Benjamin Muschko'
    branch: 'bm/bugfix'
spec:
  containers:
  - image: nginx:1.25.1
    name: nginx
```

### Kiểm tra Annotation

Tương tự như label, bạn có thể dùng lệnh `describe` hoặc `get` để lấy các annotation đã được gán:

```bash
$ kubectl describe pod annotated-pod | grep -C 2 Annotations:
...
Annotations:  author: Benjamin Muschko
              branch: bm/bugfix
              commit: 866a8dc
...
$ kubectl get pod annotated-pod -o yaml | grep -C 3 annotations:
metadata:
  annotations:
    author: Benjamin Muschko
    branch: bm/bugfix
    commit: 866a8dc
...
```

### Sửa đổi Annotation cho một Live Object

Lệnh `annotate` là lệnh tương ứng của lệnh `labels` nhưng dùng cho annotation. Như bạn có thể thấy trong các ví dụ sau, cách sử dụng là giống nhau:

```bash
$ kubectl annotate pod annotated-pod oncall='800-555-1212'
pod/annotated-pod annotated
$ kubectl annotate pod annotated-pod oncall='800-555-2000' --overwrite
pod/annotated-pod annotated
$ kubectl annotate pod annotated-pod oncall-
pod/annotated-pod annotated
```

### Annotation dành riêng

Bản thân Kubernetes và các phần mở rộng của Kubernetes sử dụng khái niệm annotation để cấu hình hành vi runtime cho một object. Ví dụ, bạn có thể gán annotation dành riêng `pod-security.kubernetes.io/enforce: "baseline"` cho một object namespace để áp đặt các tiêu chuẩn bảo mật cho tất cả các Pod nằm trong namespace đó. Ví dụ 9-5 cho thấy một định nghĩa namespace có gán annotation này.

**Ví dụ 9-5. Một Pod sử dụng annotation dành riêng**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: secured
  annotations:
    pod-security.kubernetes.io/enforce: "baseline"
```

Xem tài liệu Kubernetes để có danh sách đầy đủ các annotation dành riêng trong Kubernetes.

## Tóm tắt

Label là một khái niệm trung tâm để kiểm soát hành vi runtime của các object Kubernetes nâng cao hơn. Ví dụ, trong ngữ cảnh của một Deployment, Kubernetes yêu cầu bạn dùng label selection để chọn các Pod mà Deployment quản lý. Bạn có thể dùng label để chọn object dựa trên một truy vấn từ command line hoặc bên trong manifest nếu API của primitive hỗ trợ. Kubernetes gợi ý các label key cho những metadata ứng dụng thường dùng.

Annotation phục vụ một mục đích khác; chúng cung cấp metadata mang tính thông tin, dễ đọc với con người. Bạn không thể dùng annotation để truy vấn object. Kubernetes đưa ra các annotation dành riêng như một cách đánh dấu object để được xử lý đặc biệt lúc runtime.

## Những điểm cốt yếu cho kỳ thi

**Thực hành khai báo và chọn theo label**

Label là một khái niệm cực kỳ quan trọng trong Kubernetes, vì nhiều primitive khác hoạt động dựa trên label selection. Hãy thực hành cách khai báo label cho các object khác nhau, và dùng command-line option `-l` để truy vấn chúng dựa trên equality-based và set-based requirement. Label selection trong YAML manifest có thể trông hơi khác tùy thuộc vào API version của spec. Hãy thực hành thật nhiều label selection cho các primitive sử dụng chúng nhiều.

**Hiểu sự khác biệt giữa label và annotation**

Tất cả những gì bạn cần biết về annotation là cách khai báo chúng từ command line và trong YAML manifest. Hãy lưu ý rằng annotation chỉ dùng để gán metadata cho object và không thể dùng để truy vấn.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo ba Pod sử dụng image `nginx:1.25.1`. Tên của các Pod là `pod-1`, `pod-2` và `pod-3`.

   Gán label `tier=frontend` cho `pod-1` và label `tier=backend` cho `pod-2` và `pod-3`. Tất cả các pod cũng phải gán label `team=artemidis`.

   Gán annotation có key `deployer` cho `pod-1` và `pod-3`. Dùng tên của chính bạn làm giá trị.

   Từ command line, dùng label selection để tìm tất cả các Pod thuộc team `artemidis` hoặc `aircontrol` và được coi là một dịch vụ backend.

2. Tạo một Pod với image `nginx:1.25.1` gán hai label được khuyến nghị: một label định nghĩa tên ứng dụng với giá trị `F5-nginx`, và một label định nghĩa công cụ dùng để quản lý ứng dụng có tên `helm`.

   Hiển thị các label đã được gán của object Pod.

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao gồm nội dung của chương này:
>
> - Assigning Labels to Pods Imperatively
> - Assigning Labels to Pods Declaratively
> - Assigning Annotations to Pods Imperatively
> - Assigning Annotations to Pods Declaratively
