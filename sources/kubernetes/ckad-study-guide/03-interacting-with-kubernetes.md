# Chương 3. Tương tác với Kubernetes

Là một application developer, bạn sẽ muốn tương tác với Kubernetes cluster để quản lý các object vận hành ứng dụng của mình. Mọi lời gọi tới cluster đều được thành phần API server tiếp nhận và xử lý. Có nhiều cách khác nhau để thực hiện một lời gọi tới API server. Ví dụ, bạn có thể dùng một dashboard trên nền web, một công cụ command-line như `kubectl`, hoặc gửi trực tiếp một HTTPS request tới các RESTful API endpoint.

Kỳ thi không kiểm tra việc sử dụng giao diện người dùng trực quan để tương tác với Kubernetes cluster. Client duy nhất của bạn để giải các câu hỏi trong kỳ thi là `kubectl`. Chương này sẽ đề cập đến các primitive và object của Kubernetes API, cũng như các cách khác nhau để quản lý object bằng `kubectl`.

## Primitive và object của API

Primitive của Kubernetes là các khối xây dựng cơ bản gắn liền với kiến trúc Kubernetes để tạo và vận hành một ứng dụng trên nền tảng này. Ngay cả khi mới bắt đầu với Kubernetes, có thể bạn đã nghe đến các thuật ngữ Pod, Deployment và Service, tất cả đều là primitive của Kubernetes. Còn rất nhiều primitive khác phục vụ một mục đích chuyên biệt trong kiến trúc Kubernetes.

Để đưa ra một phép so sánh, hãy nghĩ lại về các khái niệm của lập trình hướng đối tượng. Trong các ngôn ngữ lập trình hướng đối tượng, một class định nghĩa bản thiết kế (blueprint) của một chức năng trong thế giới thực: các thuộc tính và hành vi của nó. Một primitive của Kubernetes tương đương với một class. Thực thể (instance) của một class trong lập trình hướng đối tượng là một object, tự quản lý trạng thái của nó và có khả năng giao tiếp với các phần khác của hệ thống. Bất cứ khi nào bạn tạo một object Kubernetes, bạn tạo ra một instance như vậy.

Ví dụ, Pod trong Kubernetes là class mà từ đó có thể có nhiều instance với định danh riêng. Mỗi object Kubernetes có một định danh duy nhất do hệ thống sinh ra (còn gọi là UID) để phân biệt rõ ràng giữa các thực thể của hệ thống. Sau đây, chúng ta sẽ xem xét các thuộc tính của một object Kubernetes. Hình 3-1 minh họa mối quan hệ giữa một primitive và một object của Kubernetes.

![Hình 3-1. Định danh của object Kubernetes](images/03-interacting-with-kubernetes/fig-01.png)

*Hình 3-1. Định danh của object Kubernetes*

Mọi primitive của Kubernetes đều tuân theo một cấu trúc chung, mà bạn có thể thấy nếu xem kỹ manifest của một object, như minh họa trong Hình 3-2. Ngôn ngữ đánh dấu chính được dùng cho manifest Kubernetes là YAML.

![Hình 3-2. Cấu trúc của object Kubernetes](images/03-interacting-with-kubernetes/fig-02.png)

*Hình 3-2. Cấu trúc của object Kubernetes*

Hãy xem xét từng phần và vai trò của nó trong hệ thống Kubernetes:

**API version**

API version của Kubernetes định nghĩa cấu trúc của một primitive và dùng nó để kiểm tra tính đúng đắn của dữ liệu. API version phục vụ mục đích tương tự như XML schema đối với tài liệu XML hay JSON schema đối với tài liệu JSON. Phiên bản thường trải qua một quá trình hoàn thiện, ví dụ từ alpha sang beta rồi đến bản chính thức. Đôi khi bạn sẽ thấy các tiền tố khác nhau được phân tách bằng dấu gạch chéo (`apps`). Bạn có thể liệt kê các API version tương thích với phiên bản cluster của mình bằng cách chạy lệnh `kubectl api-versions`.

**Kind**

Kind định nghĩa loại primitive, ví dụ như Pod hoặc Service. Rốt cuộc, nó trả lời câu hỏi: "Chúng ta đang làm việc với loại resource nào ở đây?"

**Metadata**

Metadata mô tả thông tin ở mức cao hơn về object, ví dụ như tên của nó, nó thuộc namespace nào, hoặc nó có định nghĩa label và annotation hay không. Phần này cũng định nghĩa UID.

**Spec**

Specification (gọi tắt là "spec") khai báo trạng thái mong muốn, ví dụ: object này sẽ trông như thế nào sau khi được tạo? Image nào sẽ chạy trong container, hoặc những environment variable nào cần được thiết lập?

**Status**

Status mô tả trạng thái thực tế của một object. Các controller của Kubernetes và các vòng lặp đối soát (reconciliation loop) của chúng liên tục cố gắng chuyển một object Kubernetes từ trạng thái mong muốn sang trạng thái thực tế. Object chưa được hiện thực hóa nếu status trong YAML hiển thị giá trị `{}`.

Với cấu trúc cơ bản này trong đầu, hãy cùng xem cách tạo một object Kubernetes với sự trợ giúp của `kubectl`.

## Sử dụng kubectl

`kubectl` là công cụ chính để tương tác với các Kubernetes cluster từ command line. Kỳ thi tập trung hoàn toàn vào việc sử dụng `kubectl`. Vì vậy, điều tối quan trọng là phải hiểu rõ mọi ngóc ngách của nó và thực hành sử dụng thật nhiều.

Phần này cung cấp cho bạn tổng quan ngắn gọn về mẫu sử dụng điển hình của nó. Hãy bắt đầu bằng việc xem cú pháp để chạy lệnh. Một lần thực thi `kubectl` bao gồm một command, một resource type, một resource name và các command-line flag tùy chọn:

```bash
$ kubectl [command] [TYPE] [NAME] [flags]
```

Command chỉ định thao tác mà bạn định thực hiện. Các command điển hình là các động từ như `create`, `get`, `describe` hoặc `delete`. Tiếp theo, bạn cần cung cấp resource type mà bạn đang làm việc, dưới dạng tên resource type đầy đủ hoặc dạng viết tắt. Ví dụ, ở đây bạn có thể làm việc với `service` hoặc dùng dạng viết tắt `svc`.

Tên của resource xác định định danh của object mà người dùng nhìn thấy, thực chất là giá trị của `metadata.name` trong biểu diễn YAML. Lưu ý rằng tên object không giống với UID. UID là một tham chiếu object nội bộ của Kubernetes được sinh tự động, mà thông thường bạn không phải tương tác. Tên của một object phải là duy nhất trong số tất cả các object cùng resource type trong một namespace.

Cuối cùng, bạn có thể cung cấp từ không đến nhiều command-line flag để mô tả thêm hành vi cấu hình. Một ví dụ điển hình về command-line flag là flag `--port`, dùng để expose port của container trong Pod.

Hình 3-3 minh họa một lệnh `kubectl` đầy đủ khi thực thi.

![Hình 3-3. Mẫu sử dụng kubectl](images/03-interacting-with-kubernetes/fig-03.png)

*Hình 3-3. Mẫu sử dụng kubectl*

Xuyên suốt cuốn sách này, chúng ta sẽ khám phá các lệnh `kubectl` giúp bạn làm việc hiệu quả nhất trong kỳ thi. Tuy nhiên, còn có rất nhiều lệnh khác, và chúng thường vượt ra ngoài những lệnh bạn sẽ dùng hằng ngày với tư cách application developer. Tiếp theo, chúng ta sẽ xem kỹ hơn lệnh `create`, cách imperative để tạo một object Kubernetes. Chúng ta cũng sẽ so sánh cách tạo object theo kiểu imperative với cách tiếp cận declarative.

## Quản lý object

Bạn có thể tạo object trong một Kubernetes cluster theo hai cách: imperative hoặc declarative. Các phần sau mô tả từng cách tiếp cận, bao gồm lợi ích, hạn chế và các trường hợp sử dụng của chúng.

### Quản lý object theo cách imperative

Quản lý object theo cách imperative không yêu cầu định nghĩa manifest. Bạn sẽ dùng `kubectl` để điều khiển việc tạo, sửa đổi và xóa object bằng một lệnh duy nhất kèm một hoặc nhiều command-line option. Hãy xem tài liệu Kubernetes để có mô tả chi tiết hơn về quản lý object theo cách imperative.

#### Tạo object

Sử dụng lệnh `run` hoặc `create` để tạo một object ngay lập tức. Mọi cấu hình cần thiết khi runtime đều được cung cấp qua các command-line option. Lợi ích của cách tiếp cận này là thời gian thực hiện nhanh mà không cần vật lộn với các cấu trúc YAML. Lệnh `run` sau tạo một Pod tên là `frontend`, thực thi container image `nginx:1.24.0` trong một container với port 80 được expose:

```bash
$ kubectl run frontend --image=nginx:1.24.0 --port=80
pod/frontend created
```

#### Cập nhật object

Cấu hình của các live object vẫn có thể được sửa đổi. `kubectl` hỗ trợ trường hợp sử dụng này bằng cách cung cấp lệnh `edit` hoặc `patch`.

Lệnh `edit` mở một trình soạn thảo với cấu hình thô của live object. Các thay đổi đối với cấu hình sẽ được áp dụng cho live object sau khi thoát khỏi trình soạn thảo. Lệnh này sẽ mở trình soạn thảo được định nghĩa bởi environment variable `KUBE_EDITOR` hoặc `EDITOR`, hoặc dùng mặc định `vi` trên Linux hay `notepad` trên Windows. Lệnh sau minh họa việc sử dụng lệnh `edit` cho live object Pod có tên `frontend`:

```bash
$ kubectl edit pod frontend
```

Lệnh `patch` cho phép sửa đổi chi tiết một live object ở mức thuộc tính bằng cách sử dụng JSON merge patch. Ví dụ sau minh họa việc dùng lệnh `patch` để cập nhật tag của container image được gán cho Pod đã tạo trước đó. Flag `-p` định nghĩa cấu trúc JSON dùng để sửa đổi live object:

```bash
$ kubectl patch pod frontend -p '{"spec":{"containers":[{"name":"frontend","image":"nginx:1.25.1"}]}}'
pod/frontend patched
```

#### Xóa object

Bạn có thể xóa một object Kubernetes bất cứ lúc nào. Trong kỳ thi, nhu cầu này có thể nảy sinh nếu bạn mắc lỗi khi giải một bài và muốn bắt đầu lại từ đầu để đảm bảo trạng thái sạch sẽ. Trong môi trường Kubernetes production, bạn sẽ muốn xóa các object không còn cần thiết. Lệnh `delete` sau xóa object Pod theo tên `frontend` của nó:

```bash
$ kubectl delete pod frontend
pod "frontend" deleted
```

Khi thực thi lệnh `delete`, Kubernetes cố gắng xóa object mục tiêu một cách nhẹ nhàng (gracefully) để giảm thiểu tác động lên người dùng cuối. Nếu object không thể bị xóa trong khoảng thời gian ân hạn (grace period) mặc định (30 giây), kubelet sẽ cố gắng buộc dừng (kill) object đó.

Trong kỳ thi, tác động lên người dùng cuối không phải là mối quan tâm. Mục tiêu quan trọng nhất là hoàn thành tất cả các tác vụ trong thời gian dành cho thí sinh. Vì vậy, chờ một object bị xóa một cách nhẹ nhàng là lãng phí thời gian. Bạn có thể buộc xóa ngay lập tức một object bằng command-line option `--now`. Lệnh sau kill Pod có tên `nginx` bằng tín hiệu SIGKILL:

```bash
$ kubectl delete pod nginx --now
```

### Quản lý object theo cách declarative

Quản lý object theo cách declarative yêu cầu một hoặc nhiều manifest ở định dạng YAML hoặc JSON mô tả trạng thái mong muốn của một object. Bạn tạo, cập nhật và xóa object bằng cách tiếp cận này.

Lợi ích của việc sử dụng phương pháp declarative là khả năng tái lập (reproducibility) và cải thiện khả năng bảo trì, vì trong hầu hết các trường hợp, file được check in vào hệ thống quản lý phiên bản (version control). Cách tiếp cận declarative là cách được khuyến nghị để tạo object trong môi trường production.

Bạn có thể tìm thêm thông tin về quản lý object theo cách declarative trong tài liệu Kubernetes.

#### Tạo object

Cách tiếp cận declarative tạo object từ một manifest (trong hầu hết trường hợp là một file YAML) bằng lệnh `apply`. Lệnh này hoạt động bằng cách trỏ tới một file, một thư mục chứa các file, hoặc một file được tham chiếu bởi một URL HTTP(S) thông qua option `-f`. Nếu một hoặc nhiều object đã tồn tại, lệnh sẽ đồng bộ các thay đổi được thực hiện trên cấu hình với live object.

Để minh họa chức năng này, chúng ta giả định có các thư mục và file cấu hình sau. Các lệnh sau đây tạo object từ một file duy nhất, từ tất cả các file trong một thư mục, và từ tất cả các file trong một thư mục theo cách đệ quy. Hãy tham khảo các file trong GitHub repository của sách nếu bạn muốn thử. Các chương sau sẽ giải thích mục đích của các primitive được sử dụng ở đây:

```text
.
├── app-stack
│   ├── mysql-pod.yaml
│   ├── mysql-service.yaml
│   ├── web-app-pod.yaml
│   └── web-app-service.yaml
├── nginx-deployment.yaml
└── web-app
    ├── config
    │   ├── db-configmap.yaml
    │   └── db-secret.yaml
    └── web-app-pod.yaml
```

Tạo một object từ một file duy nhất:

```bash
$ kubectl apply -f nginx-deployment.yaml
deployment.apps/nginx-deployment created
```

Tạo các object từ nhiều file trong một thư mục:

```bash
$ kubectl apply -f app-stack/
pod/mysql-db created
service/mysql-service created
pod/web-app created
service/web-app-service created
```

Tạo các object từ một cây thư mục chứa các file theo cách đệ quy:

```bash
$ kubectl apply -f web-app/ -R
configmap/db-config configured
secret/db-creds created
pod/web-app created
```

Tạo các object từ một file được tham chiếu bởi một URL HTTP(S):

```bash
$ kubectl apply -f https://raw.githubusercontent.com/bmuschko/\
ckad-study-guide/master/ch03/object-management/nginx-deployment.yaml
deployment.apps/nginx-deployment created
```

Lệnh `apply` theo dõi các thay đổi bằng cách thêm hoặc sửa đổi annotation với key `kubectl.kubernetes.io/last-applied-configuration`. Dưới đây là ví dụ về annotation trong output của lệnh `get pod`:

```bash
$ kubectl get pod web-app -o yaml
apiVersion: v1
kind: Pod
metadata:
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"v1","kind":"Pod","metadata":{"annotations":{}, \
        "labels":{"app":"web-app"},"name":"web-app","namespace":"default"}, \
        "spec":{"containers":[{"envFrom":[{"configMapRef":{"name":"db-config"}}, \
      {"secretRef":{"name":"db-creds"}}],"image":"bmuschko/web-app:1.0.1", \
      "name":"web-app","ports":[{"containerPort":3000,"protocol":"TCP"}]}], \
      "restartPolicy":"Always"}}
...
```

#### Cập nhật object

Việc cập nhật một object hiện có được thực hiện bằng chính lệnh `apply`. Tất cả những gì bạn cần làm là thay đổi file cấu hình rồi chạy lệnh với file đó. Ví dụ 3-1 sửa đổi cấu hình hiện có của một Deployment trong file `nginx-deployment.yaml`. Chúng ta đã thêm một label mới với key `team` và thay đổi số lượng replica từ 3 thành 5.

**Ví dụ 3-1. File cấu hình đã được sửa đổi cho một Deployment**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment
  labels:
    app: nginx
    team: red
spec:
  replicas: 5
...
```

Lệnh sau áp dụng file cấu hình đã thay đổi. Kết quả là số lượng Pod được kiểm soát bởi ReplicaSet bên dưới là 5:

```bash
$ kubectl apply -f nginx-deployment.yaml
deployment.apps/nginx-deployment configured
```

Annotation `kubectl.kubernetes.io/last-applied-configuration` của Deployment phản ánh thay đổi mới nhất đối với cấu hình:

```bash
$ kubectl get deployment nginx-deployment -o yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  annotations:
    kubectl.kubernetes.io/last-applied-configuration: |
      {"apiVersion":"apps/v1","kind":"Deployment","metadata":{"annotations":{}, \
      "labels":{"app":"nginx","team":"red"},"name":"nginx-deployment", \
      "namespace":"default"},"spec":{"replicas":5,"selector":{"matchLabels": \
      {"app":"nginx"}},"template":{"metadata":{"labels":{"app":"nginx"}}, \
      "spec":{"containers":[{"image":"nginx:1.14.2","name":"nginx", \
       "ports":[{"containerPort":80}]}]}}}}
...
```

#### Xóa object

Mặc dù bạn có thể xóa object bằng lệnh `apply` khi cung cấp các option `--prune -l <labels>`, cách được khuyến nghị là xóa object bằng lệnh `delete` và trỏ nó tới file cấu hình. Lệnh sau xóa một Deployment và các object mà nó kiểm soát (ReplicaSet và các Pod):

```bash
$ kubectl delete -f nginx-deployment.yaml
deployment.apps "nginx-deployment" deleted
```

Bạn có thể dùng option `--now` để buộc xóa Pod, như đã mô tả trong mục "Xóa object" ở phần quản lý object theo cách imperative.

### Cách tiếp cận kết hợp

Đôi khi bạn có thể muốn dùng cách tiếp cận kết hợp (hybrid). Bạn có thể bắt đầu bằng phương pháp imperative để tạo ra một file manifest mà không thực sự tạo object. Bạn làm điều đó bằng cách thực thi lệnh `run` hoặc `create` với các command-line option `-o yaml` và `--dry-run=client`:

```bash
$ kubectl run frontend --image=nginx:1.25.1 --port=80 \
  -o yaml --dry-run=client > pod.yaml
```

Giờ đây bạn có thể dùng manifest YAML được sinh ra làm điểm khởi đầu để sửa đổi thêm trước khi tạo object. Chỉ cần mở file bằng một trình soạn thảo, thay đổi nội dung và thực thi lệnh declarative `apply`:

```bash
$ vim pod.yaml
$ kubectl apply -f pod.yaml
pod/frontend created
```

### Nên sử dụng cách tiếp cận nào?

Trong kỳ thi, sử dụng các lệnh imperative là cách hiệu quả và nhanh nhất để quản lý object. Không phải tất cả các option cấu hình đều được cung cấp qua command-line flag, điều này có thể buộc bạn phải dùng cách tiếp cận declarative. Cách tiếp cận kết hợp có thể giúp ích trong trường hợp này.

> **GitOps và Kubernetes**
>
> GitOps là một phương pháp tận dụng source code được check in vào các Git repository để tự động hóa việc quản lý hạ tầng, đặc biệt trong các môi trường cloud-native vận hành bằng Kubernetes. Các công cụ như Argo CD và Flux hiện thực các nguyên tắc GitOps để deploy ứng dụng lên Kubernetes thông qua cách tiếp cận declarative. Các team chịu trách nhiệm giám sát các Kubernetes cluster thực tế và các ứng dụng bên trong chúng rất có khả năng sẽ áp dụng cách tiếp cận declarative.

Mặc dù việc tạo object theo cách imperative có thể tối ưu thời gian thực hiện, trong một môi trường Kubernetes thực tế, chắc chắn bạn sẽ muốn sử dụng cách tiếp cận declarative. Một file manifest YAML đại diện cho nguồn sự thật (source of truth) tối thượng của một object Kubernetes. Các file được quản lý phiên bản có thể được kiểm tra (audit) và chia sẻ, đồng thời chúng lưu trữ lịch sử thay đổi phòng khi bạn cần quay lại một revision trước đó.

## Tóm tắt

Kubernetes thể hiện chức năng của nó để deploy và vận hành một ứng dụng cloud-native thông qua các primitive. Mỗi primitive tuân theo một cấu trúc chung: API version, kind, metadata và trạng thái mong muốn của resource, còn gọi là spec. Khi object được tạo hoặc sửa đổi, Kubernetes scheduler tự động cố gắng đảm bảo rằng trạng thái thực tế của object tuân theo specification đã định nghĩa. Mọi live object đều có thể được kiểm tra, chỉnh sửa và xóa.

Kubectl đóng vai trò là một client dựa trên CLI để tương tác với Kubernetes cluster. Bạn có thể dùng các command và flag của nó để quản lý các object Kubernetes. Cách tiếp cận imperative mang lại thời gian thực hiện nhanh để quản lý object bằng một lệnh duy nhất, miễn là bạn ghi nhớ các flag có sẵn. Cấu hình phức tạp hơn đòi hỏi phải dùng manifest YAML để định nghĩa một primitive. Hãy dùng lệnh declarative để tạo các object từ định nghĩa đó. Manifest YAML thường được check in vào version control và cung cấp cách để theo dõi các thay đổi đối với cấu hình.
