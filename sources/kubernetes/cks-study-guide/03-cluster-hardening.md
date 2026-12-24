# Chương 3. Cluster Hardening

Domain "cluster hardening" đề cập đến những chủ đề quan trọng để giữ cho cluster an toàn nhất có thể sau khi nó đã được dựng và cấu hình ban đầu. Trong phần thảo luận của chương này, bạn có thể nhận thấy rằng tôi sẽ nhắc đến các khái niệm và thực hành thường thuộc phạm vi công việc của Kubernetes administrator. Ở những chỗ phù hợp, tôi sẽ cung cấp link đến các chủ đề đã được kỳ thi CKA bao quát.

Ở mức tổng quan, chương này trình bày các khái niệm sau:

- Hạn chế quyền truy cập vào Kubernetes API
- Cấu hình role-based access control (RBAC) để giảm thiểu mức độ phơi bày
- Thận trọng khi sử dụng service account
- Cập nhật Kubernetes thường xuyên

## Tương tác với Kubernetes API

API server là cửa ngõ vào Kubernetes cluster. Bất kỳ người dùng nào, client nào (ví dụ `kubectl`), thành phần nào của cluster hay service account nào cũng đều truy cập API server bằng cách thực hiện lời gọi RESTful API qua HTTPS. Đây chính là điểm trung tâm *duy nhất* để thực hiện các thao tác như tạo một Pod hay xóa một Service.

Trong phần này, chúng ta chỉ tập trung vào các khía cạnh liên quan đến bảo mật của API server. Để tìm hiểu chi tiết về cơ chế hoạt động bên trong của API server và cách sử dụng Kubernetes API, hãy tham khảo cuốn sách *Managing Kubernetes* của Brendan Burns và Craig Tracey (O'Reilly).

### Xử lý một request

Hình 3-1 minh họa các giai đoạn mà một request đi qua khi có lời gọi đến API server. Để tham khảo, bạn có thể tìm thêm thông tin trong tài liệu Kubernetes.

![Hình 3-1. Quá trình xử lý request của API server](images/03-cluster-hardening/fig-01.png)

*Hình 3-1. Quá trình xử lý request của API server*

Giai đoạn đầu tiên của việc xử lý request là *authentication* (xác thực). Authentication xác minh danh tính của bên gọi bằng cách kiểm tra client certificate hoặc bearer token. Nếu bearer token được gắn với một service account thì nó sẽ được kiểm tra tại đây.

Giai đoạn thứ hai xác định xem danh tính được cung cấp ở giai đoạn đầu có được truy cập verb và HTTP path mà request yêu cầu hay không. Như vậy, giai đoạn hai lo việc *authorization* (phân quyền) cho request, được triển khai bằng mô hình RBAC chuẩn của Kubernetes. Tại đây, chúng ta sẽ bảo đảm rằng service account được phép liệt kê các Pod hoặc tạo một object Service mới, nếu đó là điều được yêu cầu.

Giai đoạn thứ ba của việc xử lý request liên quan đến *admission control*. Admission control kiểm tra xem request có đúng định dạng hay không và liệu nó có cần được chỉnh sửa trước khi được xử lý hay không. Ví dụ, một policy admission control có thể bảo đảm rằng request tạo Pod phải có định nghĩa một label cụ thể. Nếu không định nghĩa label đó thì request bị từ chối.

Giai đoạn cuối cùng của quy trình bảo đảm rằng resource nằm trong request là hợp lệ. Việc *validation* request có thể được triển khai như một phần của admission control nhưng không bắt buộc phải như vậy. Ví dụ, giai đoạn này bảo đảm rằng tên của một object Service tuân theo các quy tắc đặt tên chuẩn của Kubernetes đối với tên DNS được cung cấp.

### Kết nối đến API server

Bạn có thể dễ dàng xác định endpoint của API server bằng cách chạy lệnh sau:

```bash
$ kubectl cluster-info
Kubernetes control plane is running at https://172.28.40.5:6443
...
```

Với Kubernetes cluster này, API server được công khai qua URL https://172.28.40.5:6443. Ngoài ra, bạn cũng có thể xem các tùy chọn dòng lệnh `--advertise-address` và `--secure-port` trong file cấu hình của API server để xác định endpoint. Bạn có thể tìm thấy file cấu hình của API server tại `/etc/kubernetes/manifests/kube-apiserver.yaml`.

> **Cấu hình insecure port cho API server**
>
> Khả năng cấu hình API server sử dụng một insecure port (ví dụ 80) đã bị deprecated từ Kubernetes 1.10. Từ phiên bản 1.24, các flag insecure port `--port` và `--insecure-port` đã bị loại bỏ hoàn toàn, do đó không còn dùng được để cấu hình API server nữa. Xem release notes để biết thêm thông tin.

#### Sử dụng Service kubernetes

Kubernetes giúp việc truy cập API server thuận tiện hơn một chút trong một số trường hợp cụ thể. Ví dụ, bạn có thể muốn gửi request đến Kubernetes API từ một Pod. Thay vì dùng địa chỉ IP và port của API server, bạn chỉ cần tham chiếu đến Service có tên `kubernetes.default.svc`. Service đặc biệt này nằm trong namespace `default` và được cluster tự động dựng lên. Nếu xóa Service này, nó sẽ được tự động tạo lại. Bạn có thể dễ dàng tìm thấy Service bằng lệnh sau:

```bash
$ kubectl get service kubernetes
NAME         TYPE        CLUSTER-IP   EXTERNAL-IP   PORT(S)   AGE
kubernetes   ClusterIP   10.96.0.1    <none>        443/TCP   32s
```

Khi xem các endpoint của Service này, bạn sẽ thấy nó trỏ đến địa chỉ IP và port của API server, như được minh họa bằng việc chạy lệnh sau:

```bash
$ kubectl get endpoints kubernetes
NAME         ENDPOINTS          AGE
kubernetes   172.28.40.5:6443   4m3s
```

Địa chỉ IP và port của Service cũng được cung cấp cho Pod thông qua các biến môi trường. Bạn có thể đọc giá trị của các biến môi trường từ một chương trình chạy bên trong container. Địa chỉ IP của Service được phản ánh qua biến môi trường `KUBERNETES_SERVICE_HOST`. Port có thể được truy cập qua biến môi trường `KUBERNETES_SERVICE_PORT`. Để hiển thị môi trường, bạn chỉ cần truy cập các biến môi trường bằng lệnh `env` trong một Pod tạm thời:

```bash
$ kubectl run kubernetes-envs --image=alpine:3.16.2 -it --rm --restart=Never \
  -- env
KUBERNETES_SERVICE_HOST=10.96.0.1
KUBERNETES_SERVICE_PORT=443
```

Chúng ta sẽ dùng Service `kubernetes` trong mục "Giảm thiểu quyền cho một service account".

#### Truy cập ẩn danh

Lệnh sau thực hiện một lời gọi ẩn danh đến API bằng công cụ dòng lệnh `curl` để liệt kê tất cả namespace. Tùy chọn `-k` bỏ qua việc kiểm tra TLS certificate của server:

```bash
$ curl https://172.28.40.5:6443/api/v1/namespaces -k
{
  "kind": "Status",
  "apiVersion": "v1",
  "metadata": {},
  "status": "Failure",
  "message": "namespaces is forbidden: User \"system:anonymous\" cannot li
              resource \"namespaces\" in API group \"\" at the cluster sco
  "reason": "Forbidden",
  "details": {
    "kind": "namespaces"
  },
  "code": 403
}
```

Như bạn thấy từ phần body của HTTP response ở định dạng JSON, các lời gọi ẩn danh được API server chấp nhận nhưng không có quyền thích hợp để thực hiện thao tác. Về mặt nội bộ, Kubernetes ánh xạ lời gọi này tới username `system:anonymous`, mà thực chất là không được phân quyền để thực thi thao tác đó.

#### Truy cập bằng client certificate

Để thực hiện request với tư cách một người dùng đã được phân quyền, bạn cần tạo một người dùng mới hoặc dùng người dùng mặc định có sẵn với quyền administrator, có tên `kubernetes-admin`. Ngay lúc này chúng ta sẽ không đi qua quy trình tạo người dùng mới. Để biết thêm thông tin về việc tạo người dùng, hãy xem "Hạn chế quyền của người dùng".

Lệnh sau liệt kê tất cả người dùng hiện có, bao gồm client certificate và key của họ:

```bash
$ kubectl config view --raw
apiVersion: v1
clusters:
- cluster:
    certificate-authority-data: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tL... # ❶
    server: https://172.28.132.5:6443
  name: kubernetes
contexts:
- context:
    cluster: kubernetes
    user: kubernetes-admin
  name: kubernetes-admin@kubernetes
current-context: kubernetes-admin@kubernetes
kind: Config
preferences: {}
users:
- name: kubernetes-admin # ❷
  user:
    client-certificate-data: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tL... # ❸
    client-key-data: LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRVktL... # ❹
```

❶ Giá trị của certificate authority được encode base64

❷ Mục người dùng có quyền administrator được tạo sẵn theo mặc định

❸ Giá trị client certificate của người dùng được encode base64

❹ Giá trị private key của người dùng được encode base64

Để thực hiện lời gọi bằng người dùng `kubernetes-admin`, chúng ta cần trích các giá trị được encode base64 của CA, client certificate và private key ra file dưới dạng đã decode base64. Lệnh sau sao chép giá trị được encode base64 và dùng công cụ `base64` để decode trước khi ghi vào file. Giá trị CA sẽ được lưu vào file `ca`, giá trị client certificate vào `kubernetes-admin.crt`, còn private key vào `kubernetes-admin.key`:

```bash
$ echo LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tL... | base64 -d > ca
$ echo LS0tLS1CRUdJTiBDRVJUSUZJQ0FURS0tL... | base64 -d > kubernetes-admin.crt
$ echo LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRVktL... | base64 - \
> kubernetes-admin.key
```

Giờ bạn có thể trỏ lệnh `curl` đến các file đó bằng những tùy chọn dòng lệnh tương ứng. Request đến API server sẽ được xác thực đúng và trả về tất cả namespace hiện có, vì `kubernetes-admin` có quyền phù hợp:

```bash
$ curl --cacert ca --cert kubernetes-admin.crt --key kubernetes-admin.key
  https://172.28.132.5:6443/api/v1/namespaces
{
  "kind": "NamespaceList",
  "apiVersion": "v1",
  "metadata": {
    "resourceVersion": "2387"
  },
  "items": [
    ...
  ]
}
```

## Hạn chế quyền truy cập vào API server

Nếu bạn đang công khai API server ra internet, hãy tự hỏi liệu điều đó có cần thiết không. Một số cloud provider cung cấp tùy chọn tạo private cluster, giúp hạn chế hoặc vô hiệu hóa hoàn toàn truy cập công khai vào API server. Để biết thêm thông tin, hãy xem các trang tài liệu của EKS và GKE.

Nếu bạn đang vận hành một Kubernetes cluster on-premises, bạn sẽ cần thiết lập các firewall rule ngăn truy cập vào API server. Việc thiết lập firewall rule nằm ngoài phạm vi kỳ thi nên sẽ không được bàn trong cuốn sách này.

### Kịch bản: Kẻ tấn công có thể gọi API server từ internet

Các cloud provider đôi khi công khai API server ra internet để đơn giản hóa việc truy cập quản trị. Kẻ tấn công có thể thử gửi một request ẩn danh đến endpoint của API server bằng cách không cung cấp client certificate hay bearer token. Nếu đủ may mắn để lấy được credential của người dùng, kẻ tấn công có thể thực hiện lời gọi đã được xác thực. Tùy theo quyền được gán cho người dùng đó, các thao tác độc hại có thể được thực thi. Hình 3-2 minh họa một kẻ tấn công gọi API server từ internet.

![Hình 3-2. Kẻ tấn công gọi API server từ internet](images/03-cluster-hardening/fig-02.png)

*Hình 3-2. Kẻ tấn công gọi API server từ internet*

Trong chương này, chúng ta sẽ xem cách hạn chế truy cập vào API server và cách triển khai RBAC với quyền hạn chế qua ví dụ. Mục "Tìm hiểu Open Policy Agent (OPA) và Gatekeeper" sẽ xem lại admission control với sự hỗ trợ của OPA Gateway.

### Hạn chế quyền của người dùng

Chúng ta đã thấy rằng có thể dùng credential của người dùng `kubernetes-admin` để gọi Kubernetes API. Người dùng này nên được sử dụng thật dè sẻn, và credential của nó cũng không nên được chia sẻ cho nhiều người. Rất nhiều thiệt hại có thể xảy ra nếu credential rơi vào tay kẻ xấu. Hãy dành riêng người dùng này cho những người phụ trách quản trị cluster.

Với các bên liên quan khác của Kubernetes cluster, bạn nên thiết lập một người dùng riêng với một tập quyền hạn chế. Trong tổ chức của bạn có thể có những vai trò cụ thể mà bạn ánh xạ tới được. Ví dụ, bạn có thể có vai trò developer được phép quản lý Deployment, Pod, ConfigMap, Secret và Service, ngoài ra không gì khác. Để tạo người dùng mới và gán các quyền RBAC liên quan, hãy tham khảo tài liệu Kubernetes. Tóm lại, có bốn bước:

1. Tạo một private key.
2. Tạo và approve một CertificateSigningRequest.
3. Tạo một Role và một RoleBinding.
4. Thêm người dùng vào file kubeconfig.

Chúng ta sẽ trình bày chi tiết quy trình này, và sẽ quay lại khái niệm RBAC kỹ hơn đối với service account trong mục "Giảm thiểu quyền cho một service account".

#### Tạo private key

Tạo private key bằng file thực thi `openssl`. Hãy đặt tên file dễ hiểu, chẳng hạn `<username>.key`:

```bash
$ openssl genrsa -out johndoe.key 2048
Generating RSA private key, 2048 bit long modulus
...+
......................................................................+
e is 65537 (0x10001)
```

Tạo một certificate signing request (CSR) trong file có phần mở rộng `.csr`. Bạn cần cung cấp private key từ bước trước. Lệnh sau dùng username `johndoe` khi được hỏi nhập giá trị "Common Name". Tất cả các yêu cầu nhập khác đều là tùy chọn và có thể điền khi cần:

```bash
$ openssl req -new -key johndoe.key -out johndoe.csr
You are about to be asked to enter information that will be incorporated
into your certificate request.
What you are about to enter is what is called a Distinguished Name or a DN
There are quite a few fields but you can leave some blank
For some fields there will be a default value,
If you enter '.', the field will be left blank.
-----
Country Name (2 letter code) []:
State or Province Name (full name) []:
Locality Name (eg, city) []:
Organization Name (eg, company) []:
Organizational Unit Name (eg, section) []:
Common Name (eg, fully qualified host name) []:johndoe
Email Address []:

Please enter the following 'extra' attributes
to be sent with your certificate request
A challenge password []:
```

Lấy giá trị được encode base64 của nội dung file CSR bằng lệnh sau. Bạn sẽ cần nó khi tạo object CertificateSigningRequest ở bước tiếp theo:

```bash
$ cat johndoe.csr | base64 | tr -d "\n"
LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tL...
```

#### Tạo và approve một CertificateSigningRequest

Script sau tạo một object CertificateSigningRequest. Resource CertificateSigningRequest được dùng để yêu cầu một signer được chỉ định ký certificate:

```bash
$ cat <<EOF | kubectl apply -f -
apiVersion: certificates.k8s.io/v1
kind: CertificateSigningRequest
metadata:
  name: johndoe
spec:
  request: LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tL...
  signerName: kubernetes.io/kube-apiserver-client
  expirationSeconds: 86400
  usages:
  - client auth
EOF
certificatesigningrequest.certificates.k8s.io/johndoe created
```

Giá trị `kubernetes.io/kube-apiserver-client` của thuộc tính `spec.signerName` ký ra các certificate sẽ được API server công nhận là client certificate. Hãy dùng giá trị được encode base64 từ bước trước và gán nó làm giá trị cho thuộc tính `spec.request`. Cuối cùng, thuộc tính tùy chọn `spec.expirationSeconds` quyết định thời hạn sống của certificate. Giá trị được gán `86400` làm cho certificate có hiệu lực trong một ngày. Bạn sẽ muốn tăng thời gian hết hạn tùy theo việc bạn muốn certificate tồn tại bao lâu, hoặc đơn giản là không thêm thuộc tính này.

Sau khi tạo object CertificateSigningRequest, condition của nó sẽ là "Pending". Bạn cần approve signing request trong vòng 24 giờ, nếu không object sẽ bị tự động xóa như một cách garbage-collect các object không cần thiết trong cluster:

```bash
$ kubectl get csr johndoe
NAME        AGE   SIGNERNAME                            REQUESTOR     \
  REQUESTEDDURATION   CONDITION
johndoe     6s    kubernetes.io/kube-apiserver-client   minikube-user \
  24h                 Pending
```

Dùng lệnh `certificate approve` để approve signing request. Kết quả là condition chuyển thành "Approved,Issued":

```bash
$ kubectl certificate approve johndoe
certificatesigningrequest.certificates.k8s.io/johndoe approved
$ kubectl get csr johndoe
NAME        AGE   SIGNERNAME                            REQUESTOR     \
  REQUESTEDDURATION   CONDITION
johndoe     17s   kubernetes.io/kube-apiserver-client   minikube-user \
  24h                 Approved,Issued
```

Cuối cùng, export certificate đã được cấp từ object CertificateSigningRequest đã approve:

```bash
$ kubectl get csr johndoe -o jsonpath={.status.certificate}| base64 \
  -d > johndoe.crt
```

#### Tạo một Role và một RoleBinding

Đã đến lúc gán quyền RBAC. Ở bước này, bạn sẽ tạo một Role và một RoleBinding cho người dùng. Role này mô phỏng vai trò "application developer" trong tổ chức. Một developer chỉ nên được phép get, list, update và delete các Pod. Lệnh imperative sau tạo object Role:

```bash
$ kubectl create role developer --verb=create --verb=get --verb=list \
  --verb=update --verb=delete --resource=pods
role.rbac.authorization.k8s.io/developer created
```

Tiếp theo, chúng ta sẽ bind Role đó cho người dùng tên `johndoe`. Dùng lệnh imperative `create rolebinding` để làm việc này:

```bash
$ kubectl create rolebinding developer-binding-johndoe --role=developer \
  --user=johndoe
rolebinding.rbac.authorization.k8s.io/developer-binding-johndoe created
```

#### Thêm người dùng vào file kubeconfig

Ở bước cuối cùng này, bạn cần thêm người dùng vào file kubeconfig và tạo context cho người dùng đó. Lưu ý rằng tên cluster trong lệnh sau là `minikube`, vì chúng ta đang thử trên một bản cài đặt minikube:

```bash
$ kubectl config set-credentials johndoe --client-key=johndoe.key \
  --client-certificate=johndoe.crt --embed-certs=true
User "johndoe" set.
$ kubectl config set-context johndoe --cluster=minikube --user=johndoe
Context "johndoe" created.
```

#### Kiểm tra quyền

Đã đến lúc chuyển sang user context tên `johndoe`:

```bash
$ kubectl config use-context johndoe
Switched to context "johndoe".
```

Dùng `kubectl` làm client gọi đến API server, chúng ta sẽ kiểm tra rằng thao tác được phép. Lời gọi API để liệt kê tất cả Pod trong namespace `default` đã được xác thực và phân quyền:

```bash
$ kubectl get pods
No resources found in default namespace.
```

Output của lệnh cho thấy namespace `default` hiện không chứa object Pod nào nhưng lời gọi đã thành công. Hãy thử cả trường hợp ngược lại. Liệt kê namespace là thao tác mà người dùng này không được phép. Chạy lệnh `kubectl` tương ứng sẽ trả về thông báo lỗi:

```bash
$ kubectl get namespaces
Error from server (Forbidden): namespaces is forbidden: User "johndoe" can
list resource "namespaces" in API group "" at the cluster scope
```

Sau khi kiểm tra quyền xong, bạn có thể muốn chuyển lại về context có quyền admin:

```bash
$ kubectl config use-context minikube
Switched to context "minikube".
```

### Kịch bản: Kẻ tấn công có thể gọi API server từ một service account

Một user đại diện cho một người thật, thường tương tác với Kubernetes cluster bằng file thực thi `kubectl` hoặc UI dashboard. Trong một số ít trường hợp, ứng dụng chạy bên trong container của Pod cần tương tác với Kubernetes API. Một ví dụ điển hình cho yêu cầu này là package manager Helm. Helm quản lý các resource của Kubernetes dựa trên những YAML manifest được đóng gói trong một Helm chart. Kubernetes dùng một service account để xác thực process của Helm service với API server thông qua một authentication token. Service account này có thể được gán cho một Pod và ánh xạ tới các RBAC rule.

Kẻ tấn công giành được quyền truy cập vào Pod nhiều khả năng cũng sẽ lạm dụng được service account để gọi Kubernetes API, như trong Hình 3-3.

![Hình 3-3. Kẻ tấn công dùng một service account để gọi API server](images/03-cluster-hardening/fig-03.png)

*Hình 3-3. Kẻ tấn công dùng một service account để gọi API server*

### Giảm thiểu quyền cho một service account

Điều quan trọng là chỉ cấp quyền cho những service account thực sự cần thiết để ứng dụng hoạt động. Các mục tiếp theo sẽ giải thích cách đạt được điều này nhằm giảm thiểu bề mặt tấn công tiềm tàng.

Để kịch bản này hoạt động, bạn cần tạo một object ServiceAccount và gán nó cho Pod. Service account có thể được gắn với RBAC và được gán một Role cùng RoleBinding để định nghĩa những thao tác mà chúng được phép thực hiện.

#### Bind service account vào một Pod

Để bắt đầu, chúng ta sẽ dựng một Pod liệt kê tất cả Pod và Deployment trong namespace `k97` bằng cách gọi Kubernetes API. Lời gọi được thực hiện trong một vòng lặp vô hạn, cứ mười giây một lần. Response từ lời gọi API sẽ được ghi ra standard output, có thể xem qua log của Pod.

Để xác thực với API server, chúng ta sẽ gửi một bearer token gắn với service account mà Pod sử dụng. Hành vi mặc định của service account là tự động mount (auto-mount) API credential tại đường dẫn `/var/run/secrets/kubernetes.io/serviceaccount/token`. Chúng ta chỉ việc lấy nội dung file bằng công cụ dòng lệnh `cat` và gửi kèm dưới dạng một header của HTTP request. Ví dụ 3-1 định nghĩa namespace, service account và Pod trong cùng một file YAML manifest `setup.yaml`.

**Ví dụ 3-1. YAML manifest để gán một service account cho một Pod**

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
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" https://kubernetes.default.svc.cluster.local/api/v1/namespaces/k97/pods; sleep 10; done']
  - name: deployments
    image: alpine/curl:3.14
    command: ['sh', '-c', 'while true; do curl -s -k -m 5 -H "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" https://kubernetes.default.svc.cluster.local/apis/apps/v1/namespaces/k97/deployments; sleep 10; done']
```

Tạo các object từ file YAML bằng lệnh sau:

```bash
$ kubectl apply -f setup.yaml
namespace/k97 created
serviceaccount/sa-api created
pod/list-objects created
```

#### Kiểm tra quyền mặc định

Pod tên `list-objects` gọi đến API server để lấy danh sách Pod và Deployment trong các container riêng. Container `pods` thực hiện lời gọi liệt kê Pod. Container `deployments` gửi request đến API server để liệt kê Deployment.

Như được giải thích trong tài liệu Kubernetes, các RBAC policy mặc định không cấp bất kỳ quyền nào cho các service account bên ngoài namespace `kube-system`. Log của hai container `pods` và `deployments` trả về thông báo lỗi cho biết service account `sa-api` không được phép liệt kê các resource:

```bash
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

Tiếp theo, chúng ta sẽ dựng một object ClusterRole và RoleBinding với các quyền API cần thiết để thực hiện những lời gọi đó.

#### Tạo ClusterRole

Bắt đầu bằng việc định nghĩa ClusterRole tên `list-pods-clusterrole` như trong Ví dụ 3-2, đặt trong file `clusterrole.yaml`. Tập rule chỉ thêm resource Pod và verb `list`.

**Ví dụ 3-2. YAML manifest cho một ClusterRole cho phép liệt kê Pod**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: list-pods-clusterrole
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["list"]
```

Tạo object bằng cách trỏ đến file YAML manifest tương ứng:

```bash
$ kubectl apply -f clusterrole.yaml
clusterrole.rbac.authorization.k8s.io/list-pods-clusterrole created
```

#### Tạo RoleBinding

Ví dụ 3-3 định nghĩa YAML manifest cho RoleBinding trong file `rolebinding.yaml`. RoleBinding này ánh xạ ClusterRole `list-pods-clusterrole` tới service account tên `sa-pod-api` và chỉ áp dụng cho namespace `k97`.

**Ví dụ 3-3. YAML manifest cho một RoleBinding gắn với một service account**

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
  kind: ClusterRole
  name: list-pods-clusterrole
  apiGroup: rbac.authorization.k8s.io
```

Tạo cả object RoleBinding bằng lệnh `apply`:

```bash
$ kubectl apply -f rolebinding.yaml
rolebinding.rbac.authorization.k8s.io/serviceaccount-pod-rolebinding creat
```

#### Kiểm tra các quyền đã cấp

Với quyền `list` đã được cấp, giờ đây service account có thể lấy được đầy đủ tất cả Pod trong namespace `k97`. Lệnh `curl` trong container `pods` chạy thành công, như trong output sau:

```bash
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

Chúng ta không cấp cho service account quyền nào đối với các resource khác. Việc liệt kê Deployment trong namespace `k97` vẫn thất bại. Output sau cho thấy response từ lệnh `curl` trong namespace `deployments`:

```bash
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

Bạn cứ thoải mái sửa object ClusterRole để cho phép liệt kê cả các object Deployment.

#### Vô hiệu hóa automount của service account token

Pod mô tả ở mục trước đã dùng token của service account làm phương tiện xác thực với API server. Việc mount file token tại `/var/run/secrets/kubernetes.io/serviceaccount/token` là hành vi chuẩn của mọi service account. Bạn chỉ thực sự cần nội dung file này nếu Pod thật sự tương tác với Kubernetes API. Trong tất cả các trường hợp khác, hành vi này tạo ra một rủi ro bảo mật tiềm tàng, vì quyền truy cập vào Pod sẽ dẫn thẳng kẻ tấn công đến token.

Bạn có thể vô hiệu hóa hành vi automount cho một object service account bằng cách gán giá trị `false` cho thuộc tính `automountServiceAccountToken`, như trong Ví dụ 3-4.

**Ví dụ 3-4. Tắt hành vi automount token của một service account**

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: sa-api
  namespace: k97
automountServiceAccountToken: false
```

Nếu bạn muốn vô hiệu hóa hành vi automount cho từng Pod riêng lẻ, hãy dùng thuộc tính `spec.automountServiceAccountToken` trong định nghĩa Pod. Ví dụ 3-5 trình bày một YAML manifest cho một Pod.

**Ví dụ 3-5. Vô hiệu hóa automount token của một service account trong một Pod**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: list-objects
  namespace: k97
spec:
  serviceAccountName: sa-api
  automountServiceAccountToken: false
  ...
```

#### Sinh một service account token

Có nhiều trường hợp sử dụng khiến bạn muốn tạo một service account *vô hiệu hóa* việc automount token. Ví dụ, bạn có thể cần truy cập Kubernetes API từ một công cụ bên ngoài hoặc một continuous delivery pipeline để truy vấn thông tin về các object hiện có. Việc xác thực với API server trong những kịch bản đó vẫn cần một token. Các kịch bản vừa nêu không nhất thiết chạy một Pod được gán service account, mà chỉ đơn giản thực hiện một lời gọi RESTful API từ một công cụ như `curl`.

Để tạo token thủ công, hãy chạy lệnh `create token` và cung cấp tên service account làm đối số. Output của lệnh hiển thị token:

```bash
$ kubectl create token sa-api
eyJhbGciOiJSUzI1NiIsImtpZCI6IjBtQkJzVWlsQjl...
```

Bạn cần lưu token ở một nơi an toàn, ví dụ một password manager. Bạn không thể lấy lại token nếu làm mất nó. Bạn chỉ có thể tạo lại nó bằng cùng lệnh đó, và việc này sẽ tự động vô hiệu token trước. Mọi nơi tham chiếu đến token đó đều phải được thay đổi.

Với các quy trình tự động, sinh token có thời hạn sống giới hạn có thể hữu ích. Tùy chọn `--duration` sẽ tự động vô hiệu token sau khi "time-to-life" hết hạn:

```bash
$ kubectl create token sa-api --duration 10m
eyJhbGciOiJSUzI1NiIsImtpZCI6IjBtQkJzVWlsQjl...
```

#### Tạo Secret cho một service account

Từ Kubernetes 1.24, một object ServiceAccount không còn tự động tạo object Secret tương ứng chứa token nữa. Xem release notes để biết thêm thông tin. Khi liệt kê object ServiceAccount, số Secret hiển thị là 0. Object này cũng không còn chứa thuộc tính `secrets` trong biểu diễn YAML:

```bash
$ kubectl get serviceaccount sa-api -n k97
NAME     SECRETS   AGE
sa-api   0         42m
```

Bạn có thể sinh token bằng lệnh `create token`, như mô tả trong mục "Sinh một service account token", hoặc tạo thủ công một Secret tương ứng. Ví dụ 3-6 trình bày một YAML manifest cho Secret như vậy.

**Ví dụ 3-6. Tạo thủ công một Secret cho một service account**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: sa-api-secret
  namespace: k97
  annotations:
    kubernetes.io/service-account.name: sa-api
type: kubernetes.io/service-account-token
```

Để gán service account cho Secret, hãy thêm annotation với key `kubernetes.io/service-account.name`. Lệnh sau tạo object Secret:

```bash
$ kubectl create -f secret.yaml
secret/sa-api-secret created
```

Bạn có thể tìm thấy token trong phần "Data" khi describe object Secret:

```bash
$ kubectl describe secret sa-api-secret -n k97
...
Data
====
ca.crt:     1111 bytes
namespace:  3 bytes
token:      eyJhbGciOiJSUzI1NiIsImtpZCI6IjBtQkJzVWlsQjl...
```

## Cập nhật Kubernetes thường xuyên

Cài đặt một Kubernetes cluster với một phiên bản cụ thể không phải là việc làm một lần rồi quên. Ngay cả khi bạn dùng bản Long-Term Support (LTS) mới nhất tại thời điểm cài đặt, điều đó cũng không bảo đảm rằng cluster của bạn không có lỗ hổng bảo mật.

Theo thời gian, các bug và điểm yếu liên quan đến bảo mật sẽ được phát hiện. Điều này bao gồm cả hệ điều hành bên dưới và các dependency mà các node trong cluster chạy trên đó. Kẻ tấn công có thể dễ dàng tra cứu các lỗ hổng bảo mật trong cơ sở dữ liệu Common Vulnerabilities and Exposures (CVE) được công bố công khai và khai thác chúng.

### Sơ đồ đánh phiên bản

Việc cập nhật phiên bản Kubernetes trên tất cả các node một cách định kỳ là trách nhiệm của cluster administrator. Kubernetes tuân theo sơ đồ semantic versioning. Một Semantic Version gồm major version, minor version và patch version. Ví dụ, với phiên bản Kubernetes 1.24.3, major version là 1, minor version là 24 và patch version là 3.

Mỗi phần của phiên bản mang một ý nghĩa riêng. Thay đổi ở phần major version cho biết có breaking change. Việc tăng phần minor version nghĩa là đã thêm chức năng mới theo cách tương thích ngược. Phần patch version đơn thuần là sửa một bug.

> **Breaking change trong Kubernetes khi cập nhật minor version**
>
> Cần lưu ý rằng Kubernetes không phải lúc nào cũng tuân theo cách diễn giải nghiêm ngặt của semantic versioning. Ví dụ, admission controller PodSecurityPolicy (PSP) đã được thay thế bằng khái niệm Pod Security Admission trong phiên bản 1.25.0. Theo thông lệ, những thay đổi như vậy chỉ nên diễn ra khi cập nhật major version. Hãy tham khảo Kubernetes deprecation policy để hiểu rõ hơn cách một API, một flag hay một tính năng bị loại bỏ dần.

### Nhịp phát hành

Bạn có thể trông đợi một bản phát hành minor version mới của Kubernetes cứ ba tháng một lần. Bản phát hành có thể bao gồm các tính năng mới và thêm các bản sửa bug. Các bản sửa lỗi bảo mật có thể được thực hiện khi cần cho bản phát hành mới nhất của Kubernetes và sẽ được backport về hai minor release trước đó. Việc luôn theo kịp và cập nhật lên các bản phát hành mới nhất cho (các) cluster của chính bạn tốn khá nhiều nhân lực. Bạn cần dành thời gian cho những công việc đó một cách tương ứng.

### Thực hiện quy trình nâng cấp

Khuyến nghị là nâng cấp từ một minor version lên phiên bản cao hơn kế tiếp (ví dụ từ 1.23 lên 1.24), hoặc từ một patch version lên một phiên bản mới hơn (ví dụ từ 1.24.1 lên 1.24.3). Tránh nhảy qua nhiều minor version một lúc để không gặp các tác dụng phụ ngoài ý muốn.

Bạn có thể tìm thấy mô tả đầy đủ về các bước nâng cấp trong tài liệu Kubernetes chính thức. Hình 3-4 minh họa quy trình nâng cấp ở mức tổng quan.

Quy trình nâng cấp phiên bản cluster vốn đã thuộc kỳ thi CKA. Vì bạn phải đỗ CKA như một điều kiện tiên quyết, tôi cho rằng bạn đã biết cách thực hiện quy trình này. Để xem mô tả chi tiết, hãy tham khảo *Certified Kubernetes Administrator (CKA) Study Guide*.

![Hình 3-4. Quy trình nâng cấp phiên bản cluster](images/03-cluster-hardening/fig-04.png)

*Hình 3-4. Quy trình nâng cấp phiên bản cluster*

## Tóm tắt

Người dùng, các ứng dụng client (như `kubectl` hay `curl`), các Pod dùng service account và các thành phần của cluster đều giao tiếp với API server để quản lý các object. Việc bảo mật API server để ngăn truy cập với ý đồ xấu là điều tối quan trọng.

Để giảm thiểu bề mặt tấn công, hãy tránh công khai API server ra internet bằng cách dùng firewall rule. Với mỗi user hay service account, hãy dùng RBAC rule để hạn chế quyền thực thi thao tác trên Kubernetes API ở mức tối thiểu. Khi quyền đã được giảm thiểu, kẻ tấn công gây ra được ít thiệt hại hơn nhiều trong trường hợp chúng lấy được credential.

Hãy bảo đảm nâng cấp phiên bản Kubernetes cluster của bạn. Việc đưa vào các bản sửa bug và sửa lỗi bảo mật sẽ làm giảm rủi ro phơi bày những lỗ hổng không đáng có mà kẻ tấn công có thể lợi dụng.

## Những điểm cốt yếu cho kỳ thi

*Thực hành tương tác với Kubernetes API.*

Chương này đã trình bày các cách khác nhau để giao tiếp với Kubernetes API. Chúng ta đã thực hiện các API request bằng cách chuyển sang một user context, và bằng lời gọi RESTful API dùng `curl`. Bạn cần hiểu cách xác định endpoint của API server và cách dùng các phương thức xác thực khác nhau, ví dụ client credential và bearer token. Hãy tự khám phá Kubernetes API và các endpoint của nó để tiếp xúc rộng hơn.

*Hiểu những hệ quả của việc định nghĩa RBAC rule cho user và service account.*

Các request ẩn danh đến Kubernetes API sẽ không cho phép thực hiện thao tác đáng kể nào. Với những request đến từ một user hay một service account, bạn cần phân tích cẩn thận các quyền được cấp cho subject. Hãy nắm vững cách định nghĩa RBAC rule bằng việc tạo các object liên quan để kiểm soát quyền. Service account tự động mount một token khi được dùng trong một Pod. Chỉ đưa token ra dưới dạng Volume nếu bạn có ý định thực hiện lời gọi API từ Pod.

*Nắm được nhịp phát hành của Kubernetes và nhu cầu nâng cấp cluster.*

Một Kubernetes cluster cần được chăm sóc theo thời gian vì lý do bảo mật. Kẻ tấn công có thể tìm cách lợi dụng các lỗ hổng đã biết trong những phiên bản Kubernetes lỗi thời. Quy trình nâng cấp phiên bản là một phần công việc của mọi administrator và không nên bị bỏ qua.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Tạo client certificate và key cho người dùng tên `jill` thuộc group `observer`. Dùng admin context để tạo context cho người dùng `jill`.
2. Cho group (không phải cho user!), định nghĩa một Role và RoleBinding trong namespace `default` cho phép các verb `get`, `list` và `watch` đối với các resource Pod, ConfigMap và Secret. Tạo các object.
3. Chuyển sang user context và chạy một lệnh `kubectl` thực hiện một trong các thao tác được cấp quyền, và một lệnh `kubectl` không được phép. Chuyển lại về context `admin`.
4. Tạo một Pod tên `service-list` trong namespace `t23`. Container dùng image `alpine/curl:3.14` và thực hiện lời gọi `curl` đến Kubernetes API để liệt kê các object Service trong namespace `default` trong một vòng lặp vô hạn. Tạo và gắn service account `api-call`. Kiểm tra log của container sau khi Pod đã khởi động. Bạn dự kiến sẽ thấy response nào từ lệnh `curl`?
5. Gán cho service account một ClusterRole và RoleBinding chỉ cho phép thao tác mà Pod cần. Xem response từ lệnh `curl`.
6. Cấu hình Pod sao cho việc automount service account token bị vô hiệu hóa. Lấy giá trị token và dùng trực tiếp với lệnh `curl`. Bảo đảm rằng lệnh `curl` vẫn được phân quyền để thực hiện thao tác.
7. Di chuyển đến thư mục *app-a/ch03/upgrade-version* của repository GitHub *bmuschko/cks-study-guide* đã checkout. Khởi động các VM chạy cluster bằng lệnh `vagrant up`. Nâng cấp tất cả các node của cluster từ Kubernetes 1.25.6 lên 1.26.1. Cluster gồm một control plane node duy nhất tên `kube-control-plane` và một worker node tên `kube-worker-1`. Khi hoàn tất, hãy tắt cluster bằng `vagrant destroy -f`.

   *Điều kiện tiên quyết:* Bài tập này yêu cầu cài đặt các công cụ Vagrant và VirtualBox.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng các lab CKS tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng thì bạn mới chuyển sang bước tiếp theo được. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Assigning RBAC Permissions Using a ServiceAccount
> - Modifying RBAC Permissions for a ServiceAccount
> - Disabling ServiceAccount Automounting When Consumed by a Pod
> - Configuring the API Server with Specific TLS Parameters
