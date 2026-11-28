# Chương 17. Authentication, Authorization và Admission Control

API server là cổng vào của cluster Kubernetes. Bất kỳ người dùng, client (ví dụ `kubectl`), thành phần của cluster hay service account nào cũng truy cập API server bằng cách thực hiện một lời gọi RESTful API qua HTTPS. Đây là điểm trung tâm để thực hiện các thao tác như tạo một Pod hay xóa một Service.

Trong chương này, chúng ta sẽ tập trung vào các khía cạnh liên quan đến bảo mật của API server. Để có thảo luận chi tiết về cơ chế hoạt động bên trong của API server và cách sử dụng Kubernetes API, hãy tham khảo cuốn *Managing Kubernetes* của Brendan Burns và Craig Tracey (O'Reilly).

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand authentication, authorization, and admission control (Hiểu về authentication, authorization và admission control)

## Xử lý một request

Hình 17-1 minh họa các giai đoạn mà một request phải đi qua khi có lời gọi tới API server. Để tham khảo, bạn có thể tìm thêm thông tin trong tài liệu Kubernetes.

![Hình 17-1. Quá trình xử lý request của API server](images/17-authentication-authorization-and-admission-control/fig-01.png)

*Hình 17-1. Quá trình xử lý request của API server*

Giai đoạn đầu tiên của việc xử lý request là *authentication* (xác thực). Authentication xác minh danh tính của bên gọi bằng cách kiểm tra client certificate hoặc bearer token. Nếu bearer token gắn với một service account, nó sẽ được xác minh tại đây.

Giai đoạn thứ hai xác định xem danh tính được cung cấp ở giai đoạn một có được phép truy cập verb và HTTP path được yêu cầu hay không. Do đó, giai đoạn hai xử lý *authorization* (phân quyền) cho request, được hiện thực bằng mô hình RBAC tiêu chuẩn của Kubernetes. Tại đây, chúng ta đảm bảo rằng service account được phép liệt kê Pod hoặc tạo một Service object mới nếu đó là điều được yêu cầu.

Giai đoạn thứ ba của việc xử lý request là *admission control*. Admission control xác minh xem request có đúng định dạng hay không, hoặc có cần được sửa đổi trước khi request được xử lý hay không. Ví dụ, một admission control policy có thể đảm bảo rằng request tạo Pod phải bao gồm định nghĩa của một label cụ thể. Nếu request không định nghĩa label đó, nó sẽ bị từ chối.

## Authentication với kubectl

Developer tương tác với Kubernetes API bằng cách chạy công cụ command line `kubectl`. Mỗi khi bạn thực thi một lệnh bằng `kubectl`, lời gọi HTTPS bên dưới tới API server đều cần được xác thực.

### Kubeconfig

Thông tin xác thực (credential) để sử dụng `kubectl` được lưu trong file *$HOME/.kube/config*, còn được gọi là file kubeconfig. File kubeconfig định nghĩa các endpoint API server của những cluster mà chúng ta muốn tương tác, cùng với danh sách các user đã đăng ký với cluster, bao gồm credential của họ dưới dạng client certificate. Ánh xạ giữa một cluster và một user cho một namespace nhất định được gọi là *context*. `kubectl` sử dụng context đang được chọn để biết cần giao tiếp với cluster nào và dùng credential nào.

> **Ghi chú**
>
> Bạn có thể trỏ environment variable `KUBECONFIG` tới một tập các file kubeconfig. Lúc runtime, `kubectl` sẽ gộp nội dung của tập file kubeconfig đã định nghĩa và sử dụng chúng. Theo mặc định, `KUBECONFIG` không được thiết lập và sẽ dùng giá trị dự phòng là *$HOME/.kube/config*.

Ví dụ 17-1 trình bày một file kubeconfig. Hãy lưu ý rằng các đường dẫn file được gán trong ví dụ là riêng cho từng user và có thể khác trong môi trường của bạn. Bạn có thể tìm mô tả chi tiết về tất cả các thuộc tính có thể cấu hình trong tài liệu API của resource type Config.

**Ví dụ 17-1. Một file kubeconfig**

```yaml
apiVersion: v1
kind: Config
clusters:
- cluster:
    certificate-authority: /Users/bmuschko/.minikube/ca.crt
    extensions:
    - extension:
        last-update: Mon, 09 Oct 2023 07:33:01 MDT
        provider: minikube.sigs.k8s.io
        version: v1.30.1
      name: cluster_info
    server: https://127.0.0.1:63709
  name: minikube
contexts:
- context:
    cluster: minikube
    user: bmuschko
  name: bmuschko
- context:
    cluster: minikube
    extensions:
    - extension:
        last-update: Mon, 09 Oct 2023 07:33:01 MDT
        provider: minikube.sigs.k8s.io
        version: v1.30.1
      name: context_info
    namespace: default
    user: minikube
  name: minikube
current-context: minikube
preferences: {}
users:
- name: bmuschko
  user:
    client-key-data: <REDACTED>
- name: minikube
  user:
    client-certificate: /Users/bmuschko/.minikube/profiles/minikube/client
    client-key: /Users/bmuschko/.minikube/profiles/minikube/client.key
```

❶ Danh sách các tên tham chiếu tới cluster và endpoint API server của chúng.

❷ Danh sách các tên tham chiếu tới context (tổ hợp của cluster và user).

❸ Context đang được chọn.

❹ Danh sách các tên tham chiếu tới user và credential của họ.

Việc quản lý user do quản trị viên cluster đảm nhận. Quản trị viên tạo một user đại diện cho developer và trao các thông tin liên quan (username và credential) cho người muốn tương tác với cluster qua `kubectl`. Ngoài ra, cũng có thể tích hợp với các identity provider bên ngoài cho mục đích authentication, ví dụ thông qua OpenID Connect.

Việc tạo thủ công một user mới gồm nhiều bước, như được mô tả trong tài liệu Kubernetes. Sau đó developer sẽ thêm user vào file kubeconfig trên máy dùng để tương tác với cluster.

### Quản lý kubeconfig bằng kubectl

Bạn không cần phải chỉnh sửa thủ công (các) file kubeconfig để thay đổi hoặc thêm cấu hình. `kubectl` cung cấp các lệnh để đọc và sửa đổi nội dung của nó. Các lệnh sau đây cung cấp một cái nhìn tổng quan. Bạn có thể tìm thêm ví dụ về các lệnh trong kubectl cheatsheet.

Để xem nội dung đã gộp của (các) file kubeconfig, hãy chạy lệnh sau:

```text
$ kubectl config view
apiVersion: v1
kind: Config
clusters:
...
```

Để hiển thị context đang được chọn, hãy dùng subcommand `current-context`. Context có tên `minikube` là context đang hoạt động:

```bash
$ kubectl config current-context
minikube
```

Để thay đổi context, hãy cung cấp tên context cho subcommand `use-context`. Ở đây, chúng ta chuyển sang context `bmuschko`:

```bash
$ kubectl config use-context bmuschko
Switched to context "bmuschko".
```

Để đăng ký một user với (các) file kubeconfig, hãy dùng subcommand `set-credentials`. Chúng ta chọn gán username `myuser` và trỏ tới client certificate bằng cách cung cấp các CLI flag tương ứng:

```bash
$ kubectl config set-credentials myuser \
  --client-key=myuser.key --client-certificate=myuser.crt \
  --embed-certs=true
```

Cho kỳ thi, hãy làm quen với lệnh `kubectl config`. Mọi bài làm trong kỳ thi đều yêu cầu bạn làm việc với một context và/hoặc namespace cụ thể.

## Authorization với Role-Based Access Control

Chúng ta đã biết rằng API server sẽ cố gắng xác thực mọi request được gửi bằng `kubectl` bằng cách xác minh credential được cung cấp. Một request đã được xác thực sau đó cần được kiểm tra với các quyền (permission) đã gán cho bên yêu cầu. Giai đoạn authorization trong quy trình xử lý API kiểm tra xem thao tác có được phép thực hiện trên API resource được yêu cầu hay không.

Trong Kubernetes, các quyền đó có thể được kiểm soát bằng *Role-Based Access Control* (RBAC). Nói ngắn gọn, RBAC định nghĩa các policy cho user, group và service account bằng cách cho phép hoặc không cho phép quyền truy cập để quản lý API resource. Việc bật và cấu hình RBAC là bắt buộc đối với bất kỳ tổ chức nào đặt nặng vấn đề bảo mật.

Việc thiết lập quyền là trách nhiệm của quản trị viên cluster. Trong các phần sau, chúng ta sẽ bàn ngắn gọn về tác động của RBAC đối với các request từ user và service account.

### Tổng quan về RBAC

RBAC giúp hiện thực nhiều use case khác nhau:

- Thiết lập một hệ thống để các user với vai trò khác nhau truy cập một tập Kubernetes resource
- Kiểm soát các tiến trình (gắn với một service account) chạy trong Pod và thực hiện thao tác với Kubernetes API
- Giới hạn khả năng nhìn thấy một số resource nhất định theo từng namespace

RBAC gồm ba khối xây dựng chính, như trong Hình 17-2. Cùng nhau, chúng kết nối các API primitive và các thao tác được phép trên chúng với cái gọi là *subject*, tức là một user, một group hoặc một service account.

![Hình 17-2. Các khối xây dựng chính của RBAC](images/17-authentication-authorization-and-admission-control/fig-02.png)

*Hình 17-2. Các khối xây dựng chính của RBAC*

Trách nhiệm của từng khối như sau:

**Subject**

User hoặc service account muốn truy cập một resource

**Resource**

Loại Kubernetes API resource (ví dụ một Deployment hoặc node)

**Verb**

Thao tác có thể thực thi trên resource (ví dụ tạo một Pod hoặc xóa một Service)

### Tìm hiểu các RBAC API primitive

Với những khái niệm chính này trong đầu, hãy xem xét các Kubernetes API primitive hiện thực chức năng RBAC:

**Role**

API primitive Role khai báo các API resource và các thao tác trên chúng mà quy tắc này áp dụng trong một namespace cụ thể. Ví dụ, bạn có thể muốn nói "cho phép liệt kê và xóa Pod", hoặc diễn đạt "cho phép xem log của Pod", hoặc thậm chí cả hai trong cùng một Role. Bất kỳ thao tác nào không được nêu rõ ràng sẽ bị cấm ngay khi Role được bind với subject.

**RoleBinding**

API primitive RoleBinding bind Role object với (các) subject trong một namespace cụ thể. Nó là chất keo để làm cho các quy tắc có hiệu lực. Ví dụ, bạn có thể muốn nói "bind Role cho phép cập nhật Service với user John Doe".

Hình 17-3 thể hiện mối quan hệ giữa các API primitive liên quan. Hãy nhớ rằng hình chỉ thể hiện một danh sách chọn lọc các loại API resource và thao tác.

![Hình 17-3. Các RBAC primitive](images/17-authentication-authorization-and-admission-control/fig-03.png)

*Hình 17-3. Các RBAC primitive*

Các phần sau minh họa cách sử dụng Role và RoleBinding trong phạm vi namespace, nhưng các thao tác và thuộc tính tương tự cũng áp dụng cho Role và RoleBinding trong phạm vi toàn cluster, được thảo luận trong "RBAC trong phạm vi namespace và toàn cluster".

### Các Role mặc định dành cho người dùng

Kubernetes định nghĩa một tập Role mặc định. Bạn có thể gán chúng cho một subject thông qua RoleBinding, hoặc tự định nghĩa các Role tùy biến tùy theo nhu cầu. Bảng 17-1 mô tả các Role mặc định dành cho người dùng.

**Bảng 17-1. Các Role mặc định dành cho người dùng**

| ClusterRole mặc định | Mô tả |
|---|---|
| `cluster-admin` | Cho phép quyền đọc và ghi đối với resource trên tất cả namespace. |
| `admin` | Cho phép quyền đọc và ghi đối với resource trong namespace, bao gồm cả Role và RoleBinding. |
| `edit` | Cho phép quyền đọc và ghi đối với resource trong namespace, ngoại trừ Role và RoleBinding. Cung cấp quyền truy cập Secret. |
| `view` | Cho phép quyền chỉ đọc đối với resource trong namespace, ngoại trừ Role, RoleBinding và Secret. |

Để định nghĩa Role và RoleBinding mới, bạn sẽ phải dùng một context cho phép tạo hoặc sửa đổi chúng, tức là `cluster-admin` hoặc `admin`.

### Tạo Role

Có thể tạo Role theo cách imperative bằng lệnh `create role`. Các option quan trọng nhất của lệnh là `--verb` để định nghĩa các verb, hay còn gọi là thao tác, và `--resource` để khai báo danh sách API resource (cả core primitive lẫn CRD). Lệnh sau tạo một Role mới cho các resource Pod, Deployment và Service với các verb `list`, `get` và `watch`:

```bash
$ kubectl create role read-only --verb=list,get,watch \
  --resource=pods,deployments,services
role.rbac.authorization.k8s.io/read-only created
```

Việc khai báo nhiều verb và resource cho một lệnh imperative `create role` có thể thực hiện dưới dạng danh sách phân tách bằng dấu phẩy cho command-line option tương ứng, hoặc dưới dạng nhiều argument. Ví dụ, `--verb=list,get,watch` và `--verb=list --verb=get --verb=watch` mang cùng một chỉ thị. Bạn cũng có thể dùng ký tự đại diện "*" để chỉ tất cả verb hoặc resource.

Command-line option `--resource-name` nêu rõ một hoặc nhiều tên object mà các quy tắc policy sẽ áp dụng. Tên của một Pod có thể là `nginx` và được liệt kê ở đây bằng tên của nó. Việc cung cấp danh sách tên resource là tùy chọn. Nếu không cung cấp tên nào, các quy tắc sẽ áp dụng cho tất cả object thuộc một loại resource.

Cách tiếp cận declarative có thể hơi dài dòng. Như bạn thấy trong Ví dụ 17-2, phần `rules` liệt kê các resource và verb. Những resource có API group, như Deployment sử dụng API version `apps/v1`, cần khai báo tường minh group đó dưới thuộc tính `apiGroups`. Tất cả resource khác (ví dụ Pod và Service) chỉ cần dùng một chuỗi rỗng, vì API version của chúng không chứa group. Lưu ý rằng lệnh imperative để tạo Role sẽ tự động xác định API group.

**Ví dụ 17-2. Một YAML manifest định nghĩa một Role**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: read-only
rules:
- apiGroups:
  - ""
  resources:
  - pods
  - services
  verbs:
  - list
  - get
  - watch
- apiGroups:
  - apps
  resources:
  - deployments
  verbs:
  - list
  - get
  - watch
```

❶ Bất kỳ resource nào thuộc về một API group cần được liệt kê thành một quy tắc riêng một cách tường minh, bên cạnh các API resource không thuộc API group nào.

### Liệt kê Role

Sau khi Role được tạo, có thể liệt kê object của nó. Danh sách Role chỉ hiển thị tên và thời điểm tạo. Mỗi role được liệt kê không tiết lộ bất kỳ chi tiết nào của nó:

```text
$ kubectl get roles
NAME        CREATED AT
read-only   2021-06-23T19:46:48Z
```

### Hiển thị chi tiết Role

Bạn có thể kiểm tra chi tiết của một Role bằng lệnh `describe`. Output hiển thị một bảng ánh xạ mỗi resource với các verb được phép:

```text
$ kubectl describe role read-only
Name:              read-only
Labels:            <none>
Annotations:       <none>
PolicyRule:
  Resources               Non-Resource URLs         Resource Names         Verbs
  ---------               -----------------         --------------         -----
  pods                    []                        []                     [list get watch]
  services                []                        []                     [list get watch]
  deployments.apps        []                        []                     [list get watch]
```

Cluster này chưa có resource nào được tạo, vì vậy danh sách tên resource trong output console sau hiện đang trống.

### Tạo RoleBinding

Lệnh imperative để tạo một RoleBinding object là `create rolebinding`. Để bind một Role với RoleBinding, hãy dùng command-line option `--role`. Loại subject có thể được gán bằng cách khai báo các option `--user`, `--group` hoặc `--serviceaccount`. Lệnh sau tạo RoleBinding có tên `read-only-binding` cho user tên là `bmuschko`:

```bash
$ kubectl create rolebinding read-only-binding --role=read-only --user=bmu
rolebinding.rbac.authorization.k8s.io/read-only-binding created
```

Ví dụ 17-3 trình bày một YAML manifest biểu diễn RoleBinding. Bạn có thể thấy từ cấu trúc rằng một role có thể được ánh xạ tới một hoặc nhiều subject. Kiểu dữ liệu là một mảng, được biểu thị bằng dấu gạch ngang dưới thuộc tính `subjects`. Tại thời điểm này, chỉ có user `bmuschko` được gán.

**Ví dụ 17-3. Một YAML manifest định nghĩa một RoleBinding**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-only-binding
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: Role
  name: read-only
subjects:
- apiGroup: rbac.authorization.k8s.io
  kind: User
  name: bmuschko
```

### Liệt kê RoleBinding

Thông tin quan trọng nhất mà danh sách RoleBinding hiển thị là Role được liên kết. Lệnh sau cho thấy RoleBinding `read-only-binding` đã được ánh xạ tới Role `read-only`:

```text
$ kubectl get rolebindings
NAME                ROLE             AGE
read-only-binding   Role/read-only   24h
```

Output không cung cấp thông tin gì về các subject. Bạn sẽ cần hiển thị chi tiết của object để có thêm thông tin, như được mô tả trong phần tiếp theo.

### Hiển thị chi tiết RoleBinding

Có thể kiểm tra RoleBinding bằng lệnh `describe`. Output hiển thị một bảng các subject và role được gán. Ví dụ sau hiển thị biểu diễn mô tả của RoleBinding có tên `read-only-binding`:

```text
$ kubectl describe rolebinding read-only-binding
Name:             read-only-binding
Labels:           <none>
Annotations:      <none>
Role:
  Kind:    Role
  Name:    read-only
Subjects:
  Kind Name            Namespace
  ---- ----            ---------
  User bmuschko
```

### Xem các quy tắc RBAC có hiệu lực

Hãy xem Kubernetes thực thi các quy tắc RBAC như thế nào với kịch bản mà chúng ta đã thiết lập cho đến giờ. Trước tiên, chúng ta sẽ tạo một Deployment mới với quyền `cluster-admin`. Trong Minikube, các quyền đó có sẵn cho context `minikube` theo mặc định:

```bash
$ kubectl config current-context
minikube
$ kubectl create deployment myapp --image=nginx:1.25.2 --port=80 --replica
deployment.apps/myapp created
```

Bây giờ, chúng ta sẽ chuyển sang context của user `bmuschko`:

```bash
$ kubectl config use-context bmuschko-context
Switched to context "bmuschko-context".
```

Hãy nhớ rằng user `bmuschko` được phép liệt kê Deployment. Chúng ta sẽ xác minh điều đó bằng lệnh `get deployments`:

```text
$ kubectl get deployments
NAME    READY   UP-TO-DATE   AVAILABLE   AGE
myapp   2/2     2            2           8s
```

Các quy tắc RBAC chỉ cho phép liệt kê Deployment, Pod và Service. Lệnh sau cố gắng liệt kê ReplicaSet, dẫn đến lỗi:

```text
$ kubectl get replicasets
Error from server (Forbidden): replicasets.apps is forbidden: User "bmuschk
cannot list resource "replicasets" in API group "apps" in the namespace "de
```

Hành vi tương tự cũng có thể quan sát được khi cố dùng các verb khác ngoài `list`, `get` hoặc `watch`. Lệnh sau cố gắng xóa một Deployment:

```text
$ kubectl delete deployment myapp
Error from server (Forbidden): deployments.apps "myapp" is forbidden: User
"bmuschko" cannot delete resource "deployments" in API group "apps" in the
namespace "default"
```

Bất cứ lúc nào, bạn cũng có thể kiểm tra quyền của một user bằng lệnh `auth can-i`. Lệnh này cho bạn lựa chọn liệt kê tất cả các quyền hoặc kiểm tra một quyền cụ thể:

```text
$ kubectl auth can-i --list --as bmuschko
Resources          Non-Resource URLs   Resource Names                      Verbs
...
pods               []                  []                                  [list get watch]
services           []                  []                                  [list get watch]
deployments.apps   []                  []                                  [list get watch]
$ kubectl auth can-i list pods --as bmuschko
yes
```

### RBAC trong phạm vi namespace và toàn cluster

Role và RoleBinding áp dụng cho một namespace cụ thể. Bạn sẽ phải chỉ định namespace khi tạo cả hai object này. Đôi khi, một tập Role và RoleBinding cần áp dụng cho nhiều namespace hoặc thậm chí cho toàn bộ cluster. Để định nghĩa ở phạm vi toàn cluster, Kubernetes cung cấp các loại API resource ClusterRole và ClusterRoleBinding. Các thành phần cấu hình về cơ bản là giống nhau. Điểm khác biệt duy nhất là giá trị của thuộc tính `kind`:

- Để định nghĩa một Role trong phạm vi toàn cluster, hãy dùng subcommand imperative `clusterrole` hoặc kind `ClusterRole` trong YAML manifest.
- Để định nghĩa một RoleBinding trong phạm vi toàn cluster, hãy dùng subcommand imperative `clusterrolebinding` hoặc kind `ClusterRoleBinding` trong YAML manifest.

ClusterRole và ClusterRoleBinding không chỉ thiết lập quyền trên toàn cluster đối với resource thuộc namespace (namespaced resource), mà còn có thể được dùng để thiết lập quyền cho các resource không thuộc namespace như CRD và node.

## Làm việc với service account

Chúng ta đã và đang dùng file thực thi `kubectl` để chạy các thao tác với một cluster Kubernetes. Bên dưới, phần hiện thực của nó gọi API server bằng cách thực hiện một lời gọi HTTP tới các endpoint được expose. Một số ứng dụng chạy bên trong Pod cũng có thể cần giao tiếp với API server. Ví dụ, ứng dụng có thể yêu cầu thông tin cụ thể về các node trong cluster hoặc các namespace hiện có.

Pod có thể sử dụng một service account để xác thực với API server thông qua một authentication token. Quản trị viên Kubernetes gán các quy tắc cho service account thông qua RBAC để cấp quyền truy cập vào những resource và hành động cụ thể, như minh họa trong Hình 17-4.

![Hình 17-4. Sử dụng service account để giao tiếp với API server](images/17-authentication-authorization-and-admission-control/fig-04.png)

*Hình 17-4. Sử dụng service account để giao tiếp với API server*

Không nhất thiết phải có Pod tham gia vào quá trình này. Những use case khác đòi hỏi tận dụng service account bên ngoài cluster Kubernetes. Ví dụ, bạn có thể muốn giao tiếp với API server như một phần của một bước tự động hóa trong CI/CD pipeline. Service account có thể cung cấp credential để xác thực với API server.

### Service account mặc định

Cho đến giờ, chúng ta chưa định nghĩa service account cho Pod nào. Nếu không được gán tường minh, Pod sẽ sử dụng service account `default`, vốn có các quyền giống như một user chưa được xác thực. Điều này có nghĩa là Pod không thể xem hay sửa đổi trạng thái cluster, cũng không thể liệt kê hay sửa đổi bất kỳ resource nào của nó. Tuy nhiên, service account mặc định có thể yêu cầu thông tin cơ bản về cluster thông qua Role `system:discovery` được gán cho nó.

Bạn có thể truy vấn các service account hiện có bằng subcommand `serviceaccounts`. Bạn sẽ chỉ thấy service account `default` được liệt kê trong output:

```text
$ kubectl get serviceaccounts
NAME      SECRETS   AGE
default   0         4d
```

Mặc dù bạn có thể thực thi thao tác `kubectl` để xóa service account `default`, Kubernetes sẽ khởi tạo lại service account này ngay lập tức.

### Tạo một service account

Bạn có thể tạo một service account object tùy biến bằng cách tiếp cận imperative hoặc declarative. Lệnh sau tạo một service account object có tên `cicd-bot`. Giả định ở đây là service account này được dùng cho các lời gọi tới API server do một CI/CD pipeline thực hiện:

```bash
$ kubectl create serviceaccount cicd-bot
serviceaccount/cicd-bot created
```

Bạn cũng có thể biểu diễn service account dưới dạng một manifest. Ở dạng đơn giản nhất, định nghĩa chỉ gán kind `ServiceAccount` và một tên, như trong Ví dụ 17-4.

**Ví dụ 17-4. YAML manifest cho một service account**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: cicd-bot
```

Bạn có thể thiết lập một vài option cấu hình cho service account. Ví dụ, bạn có thể muốn tắt việc tự động mount authentication token khi gán service account cho một Pod. Mặc dù bạn sẽ không cần hiểu những option cấu hình này cho kỳ thi, việc tìm hiểu sâu hơn về các best practice bảo mật bằng cách đọc về chúng trong tài liệu Kubernetes là điều hợp lý.

### Thiết lập quyền cho một service account

Điều quan trọng là chỉ giới hạn các quyền ở mức cần thiết để ứng dụng hoạt động đối với service account. Các phần tiếp theo sẽ giải thích cách đạt được điều này nhằm giảm thiểu bề mặt tấn công (attack surface) tiềm năng.

Để kịch bản này hoạt động, bạn sẽ cần tạo một ServiceAccount object và gán nó cho Pod. Service account có thể được kết hợp với RBAC và được gán một Role và RoleBinding để định nghĩa những thao tác mà nó được phép thực hiện.

#### Bind service account với Pod

Để bắt đầu, chúng ta sẽ thiết lập một Pod liệt kê tất cả Pod và Deployment trong namespace `k97` bằng cách gọi Kubernetes API. Lời gọi được thực hiện như một phần của vòng lặp vô hạn cứ mỗi mười giây một lần. Phản hồi từ lời gọi API sẽ được ghi ra standard output, có thể truy cập qua log của Pod.

> **Truy cập endpoint của API server**
>
> Truy cập Kubernetes API từ một Pod rất đơn giản. Thay vì dùng địa chỉ IP và port của Pod API server, bạn chỉ cần tham chiếu tới một Service có tên `kubernetes.default.svc`. Service đặc biệt này nằm trong namespace `default` và được cluster tự động dựng lên.

Để xác thực với API server, chúng ta sẽ gửi một bearer token gắn với service account mà Pod sử dụng. Hành vi mặc định của service account là tự động mount API credential tại đường dẫn */var/run/secrets/kubernetes.io/serviceaccount/token*. Chúng ta chỉ cần lấy nội dung của file bằng công cụ command-line `cat` và gửi kèm nó dưới dạng một header cho HTTP request. Ví dụ 17-5 định nghĩa namespace, service account và Pod trong một file YAML manifest duy nhất: *setup.yaml*.

**Ví dụ 17-5. YAML manifest để gán một service account cho Pod**

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: k97
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: sa-api
  namespace: k97
---
apiVersion: v1
kind: Pod
metadata:
  name: list-objects
  namespace: k97
spec:
  serviceAccountName: sa-api
  containers:
  - name: pods
    image: alpine/curl:3.14
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H \
              "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/
              serviceaccount/token)" https://kubernetes.default.svc.cluster
              local/api/v1/namespaces/k97/pods; sleep 10; done']
  - name: deployments
    image: alpine/curl:3.14
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H \
              "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/
              serviceaccount/token)" https://kubernetes.default.svc.cluster
              local/apis/apps/v1/namespaces/k97/deployments;
              sleep 10; done']
```

❶ Service account được tham chiếu theo tên, dùng để giao tiếp với Kubernetes API.

❷ Thực hiện một lời gọi API để lấy danh sách Pod trong namespace `k97`.

❸ Thực hiện một lời gọi API để lấy danh sách Deployment trong namespace `k97`.

Tạo các object từ YAML manifest bằng lệnh sau:

```bash
$ kubectl apply -f setup.yaml
namespace/k97 created
serviceaccount/sa-api created
pod/list-objects created
```

#### Xác minh các quyền mặc định

Pod có tên `list-objects` thực hiện lời gọi tới API server để lấy danh sách Pod và Deployment trong các container riêng biệt. Container `pods` thực hiện lời gọi để liệt kê Pod. Container `deployments` gửi request tới API server để liệt kê Deployment.

Như được giải thích trong tài liệu Kubernetes, các RBAC policy mặc định không cấp bất kỳ quyền nào cho service account bên ngoài namespace `kube-system`. Log của các container `pods` và `deployments` trả về thông báo lỗi cho biết service account `sa-api` không được cấp quyền để liệt kê các resource:

```text
$ kubectl logs list-objects -c pods -n k97
{
    "kind": "Status",
    "apiVersion": "v1",
    "metadata": {},
    "status": "Failure",
    "message": "pods is forbidden: User \"system:serviceaccount:k97:sa-api\"
                 cannot list resource \"pods\" in API group \"\" in the \
                 namespace \"k97\"",
    "reason": "Forbidden",
    "details": {
      "kind": "pods"
    },
    "code": 403
}
$ kubectl logs list-objects -c deployments -n k97
{
    "kind": "Status",
    "apiVersion": "v1",
    "metadata": {},
    "status": "Failure",
    "message": "deployments.apps is forbidden: User \
                \"system:serviceaccount:k97:sa-api\" cannot list resource \
                \"deployments\" in API group \"apps\" in the namespace \
                \"k97\"",
    "reason": "Forbidden",
    "details": {
      "group": "apps",
      "kind": "deployments"
    },
    "code": 403
}
```

Tiếp theo, chúng ta sẽ dựng một Role và RoleBinding object với các quyền API cần thiết để thực hiện những lời gọi cần thiết.

#### Tạo Role

Bắt đầu bằng việc định nghĩa Role có tên `list-pods-role` như trong Ví dụ 17-6, trong file `role.yaml`. Tập quy tắc chỉ thêm resource Pod và verb `list`.

**Ví dụ 17-6. YAML manifest cho một Role cho phép liệt kê Pod**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: list-pods-role
  namespace: k97
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["list"]
```

Tạo object bằng cách trỏ tới file YAML manifest tương ứng:

```bash
$ kubectl apply -f role.yaml
role.rbac.authorization.k8s.io/list-pods-role created
```

#### Tạo RoleBinding

Ví dụ 17-7 định nghĩa YAML manifest cho RoleBinding trong file `rolebinding.yaml`. RoleBinding ánh xạ Role `list-pods-role` tới service account có tên `sa-pod-api` và chỉ áp dụng nó cho namespace `k97`.

**Ví dụ 17-7. YAML manifest cho một RoleBinding gắn với một service account**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: serviceaccount-pod-rolebinding
  namespace: k97
subjects:
- kind: ServiceAccount
  name: sa-api
roleRef:
  kind: Role
  name: list-pods-role
  apiGroup: rbac.authorization.k8s.io
```

Tạo cả hai RoleBinding object bằng lệnh `apply`:

```bash
$ kubectl apply -f rolebinding.yaml
rolebinding.rbac.authorization.k8s.io/serviceaccount-pod-rolebinding create
```

#### Xác minh các quyền đã được cấp

Với quyền `list` đã được cấp, giờ đây service account có thể lấy đúng tất cả Pod trong namespace `k97`. Lệnh `curl` trong container `pods` thành công, như trong output sau:

```text
$ kubectl logs list-objects -c pods -n k97
{
    "kind": "PodList",
    "apiVersion": "v1",
    "metadata": {
        "resourceVersion": "628"
    },
    "items": [
        {
             "metadata": {
               "name": "list-objects",
               "namespace": "k97",
              ...
         }
    ]
}
```

Chúng ta chưa cấp bất kỳ quyền nào cho service account đối với các resource khác. Việc liệt kê Deployment trong namespace `k97` vẫn thất bại. Output sau cho thấy phản hồi từ lệnh `curl` trong namespace `deployments`:

```text
$ kubectl logs list-objects -c deployments -n k97
{
     "kind": "Status",
     "apiVersion": "v1",
     "metadata": {},
     "status": "Failure",
     "message": "deployments.apps is forbidden: User \
                 \"system:serviceaccount:k97:sa-api\" cannot list resource \
                 \"deployments\" in API group \"apps\" in the namespace \
                  \"k97\"",
     "reason": "Forbidden",
     "details": {
       "group": "apps",
       "kind": "deployments"
     },
     "code": 403
}
```

Bạn có thể tùy ý sửa đổi Role object để cho phép liệt kê cả Deployment object.

## Admission Control

Giai đoạn cuối cùng của việc xử lý một request tới API server là admission control. Admission control được hiện thực bởi các *admission controller*. Một admission controller cung cấp cách để chấp thuận, từ chối hoặc sửa đổi (mutate) một request trước khi nó có hiệu lực.

Admission controller có thể được đăng ký với cấu hình của API server. Theo mặc định, file cấu hình nằm tại */etc/kubernetes/manifests/kube-apiserver.yaml*. Quản lý cấu hình API server là công việc của quản trị viên cluster. Lệnh gọi API server từ command-line sau bật các admission control plugin có tên `NamespaceLifecycle`, `PodSecurity` và `LimitRanger`:

```bash
$ kube-apiserver --enable-admission-plugins=NamespaceLifecycle,PodSecurity
  LimitRanger
```

Là một developer, bạn đang vô tình sử dụng các admission control plugin đã được cấu hình sẵn cho bạn. Một ví dụ là LimitRanger và ResourceQuota, mà chúng ta sẽ thảo luận trong "Làm việc với LimitRange" và "Làm việc với ResourceQuota".

## Tóm tắt

API server xử lý các request tới Kubernetes API. Mọi request đều phải đi qua ba giai đoạn: authentication, authorization và admission control. Mỗi giai đoạn đều có thể dừng sớm quá trình xử lý. Ví dụ, nếu credential gửi kèm request không thể được xác thực, request sẽ bị loại bỏ ngay lập tức.

Chúng ta đã xem các ví dụ của tất cả các giai đoạn. Phần authentication đề cập đến `kubectl` với vai trò là client thực hiện lời gọi tới Kubernetes API. File kubeconfig đóng vai trò là nguồn cấu hình cho các cluster, user được đặt tên và credential của họ. Trong Kubernetes, authorization được xử lý bằng RBAC. Chúng ta đã tìm hiểu các Kubernetes primitive cho phép bạn cấu hình quyền đối với API resource gắn với một hoặc nhiều subject. Cuối cùng, chúng ta đã đề cập ngắn gọn đến mục đích của admission control và liệt kê một số plugin đóng vai trò controller để xác thực (validate) hoặc sửa đổi (mutate) một request tới Kubernetes API.

## Những điểm cốt yếu cho kỳ thi

**Thực hành tương tác với Kubernetes API**

Chương này đã minh họa một số cách giao tiếp với Kubernetes API. Chúng ta đã thực hiện các API request bằng cách chuyển sang context của một user và với sự trợ giúp của một lời gọi RESTful API bằng `curl`. Hãy tự khám phá Kubernetes API và các endpoint của nó để có cái nhìn rộng hơn.

**Hiểu các hệ quả của việc định nghĩa quy tắc RBAC cho user và service account**

Các request của user ẩn danh (anonymous) tới Kubernetes API sẽ không được phép thực hiện bất kỳ thao tác đáng kể nào. Đối với các request đến từ một user hoặc một service account, bạn sẽ cần phân tích cẩn thận các quyền được cấp cho subject. Hãy nắm vững mọi khía cạnh của việc định nghĩa quy tắc RBAC bằng cách tạo các object liên quan để kiểm soát quyền. Service account tự động mount một token khi được dùng trong Pod. Chỉ expose token dưới dạng volume nếu bạn có ý định thực hiện các lời gọi API từ Pod.

**Tìm hiểu nhu cầu cơ bản của admission control**

Cho kỳ thi, bạn sẽ không cần hiểu cách cấu hình các admission control plugin trong API server. Developer tương tác với chúng, nhưng các công việc cấu hình thuộc về quản trị viên cluster. Hãy đọc về các plugin khác nhau để hiểu rõ hơn về bức tranh tổng thể của admission control.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tiền đề của bài tập này là tạo một user mới và thêm cô ấy vào file kubeconfig. Sau đó bạn sẽ định nghĩa một context sử dụng user này, chuyển sang context đó và thực thi một lệnh `kubectl`.

   Tạo một certificate cho user có tên `mary`. Không cấp bất kỳ quyền nào cho user này.

   Thêm user vào file kubeconfig. Định nghĩa context có tên `mary-context` gán user này với một cluster đã có sẵn trong file kubeconfig.

   Đặt context đang được chọn thành `mary-context`. Tạo một Pod bằng `kubectl`. Bạn mong đợi thấy kết quả gì?

2. Bạn sẽ dùng RBAC để cấp quyền cho một service account. Các quyền chỉ nên áp dụng cho một số API resource và thao tác nhất định.

   Tạo một namespace mới có tên `t23`. Tạo một Pod có tên `service-list` trong namespace `t23`. Container sử dụng image `alpine/curl:3.14` và thực hiện một lời gọi `curl` tới Kubernetes API để liệt kê các Service object trong namespace `default` trong một vòng lặp vô hạn.

   Tạo và gắn service account `api-call` vào Pod.

   Kiểm tra log của container sau khi Pod đã khởi động. Bạn mong đợi thấy phản hồi gì từ lệnh `curl`?

   Gán một ClusterRole và RoleBinding cho service account, chỉ cho phép thao tác mà Pod cần. Ghi lại phản hồi từ lệnh `curl`.

3. Xác định các admission controller plugin đã được cấu hình cho API server.

   Tìm file cấu hình của API server.

   Kiểm tra command-line flag định nghĩa các admission controller plugin. Ghi lại giá trị của nó.

> **Luyện thi tương tác**
>
> Thực hành thêm và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD của bạn bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đề cập đến nội dung của chương này:
>
> - Regulating Access to API Resources with RBAC
