# Chương 19. ConfigMaps và Secrets

Kubernetes dành riêng hai primitive cho việc định nghĩa dữ liệu cấu hình: ConfigMap và Secret. Cả hai primitive đều hoàn toàn tách biệt khỏi vòng đời của Pod, nhờ đó bạn có thể thay đổi giá trị dữ liệu cấu hình mà không nhất thiết phải deploy lại Pod.

Về bản chất, ConfigMap và Secret lưu trữ một tập các cặp key-value. Các cặp key-value đó có thể được inject vào container dưới dạng environment variable, hoặc có thể được mount dưới dạng Volume. Hình 19-1 minh họa các lựa chọn này.

![Hình 19-1. Sử dụng dữ liệu cấu hình](images/19-configmaps-and-secrets/fig-01.png)

*Hình 19-1. Sử dụng dữ liệu cấu hình*

Bề ngoài, ConfigMap và Secret có vẻ gần như giống hệt nhau về mục đích và cấu trúc; tuy nhiên, giữa chúng có một khác biệt nhỏ nhưng quan trọng. ConfigMap lưu dữ liệu dạng plain text, ví dụ URL kết nối, runtime flag, hoặc thậm chí dữ liệu có cấu trúc như nội dung JSON hoặc YAML. Secret phù hợp hơn để biểu diễn dữ liệu nhạy cảm như mật khẩu, API key hoặc chứng chỉ SSL, và lưu dữ liệu ở dạng mã hóa base64.

> **Mã hóa dữ liệu của ConfigMap và Secret**
>
> Thành phần của cluster lưu trữ dữ liệu của các object ConfigMap và Secret là etcd. Mặc định, etcd quản lý dữ liệu này ở dạng không mã hóa. Bạn có thể cấu hình mã hóa dữ liệu trong etcd như mô tả trong tài liệu Kubernetes. Mã hóa etcd không nằm trong phạm vi của kỳ thi.

Chương này tham chiếu rất nhiều đến khái niệm Volume. Hãy xem lại Chương 7 để ôn lại cơ chế sử dụng Volume trong Pod.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến các mục tiêu sau:
>
> - Understand ConfigMaps (Hiểu về ConfigMap)
> - Create and consume Secrets (Tạo và sử dụng Secret)

## Làm việc với ConfigMap

Các ứng dụng thường cài đặt logic sử dụng dữ liệu cấu hình để điều khiển hành vi lúc runtime. Ví dụ về dữ liệu cấu hình bao gồm URL kết nối và các tùy chọn giao tiếp mạng (như số lần retry hoặc timeout) tới các dịch vụ bên thứ ba, vốn khác nhau giữa các môi trường deploy đích.

Không hiếm trường hợp cùng một dữ liệu cấu hình cần được cung cấp cho nhiều Pod. Thay vì copy-paste cùng các cặp key-value trong nhiều định nghĩa Pod, bạn có thể chọn tập trung thông tin vào một object ConfigMap. Object ConfigMap chứa dữ liệu cấu hình và có thể được sử dụng bởi bao nhiêu Pod tùy ý. Do đó, bạn chỉ cần sửa dữ liệu ở một nơi duy nhất khi cần thay đổi.

### Tạo ConfigMap

Bạn có thể tạo ConfigMap bằng lệnh imperative `create configmap`. Lệnh này yêu cầu bạn cung cấp nguồn dữ liệu dưới dạng một option. Kubernetes phân biệt bốn option khác nhau được trình bày trong Bảng 19-1.

*Bảng 19-1. Các option nguồn dữ liệu cho ConfigMap*

| Option | Ví dụ | Mô tả |
|---|---|---|
| `--from-literal` | `--from-literal=locale=en_US` | Giá trị literal, là các cặp key-value dạng plain text |
| `--from-env-file` | `--from-env-file=config.env` | Một file chứa các cặp key-value và coi chúng là environment variable |
| `--from-file` | `--from-file=app-config.json` | Một file có nội dung tùy ý |
| `--from-file` | `--from-file=config-dir` | Một thư mục chứa một hoặc nhiều file |

Rất dễ nhầm lẫn giữa hai option `--from-env-file` và `--from-file`. Option `--from-env-file` yêu cầu một file chứa các environment variable theo định dạng `KEY=value`, mỗi biến trên một dòng. Các cặp key-value tuân theo quy ước đặt tên điển hình cho environment variable (ví dụ key viết hoa và các từ được phân tách bằng dấu gạch dưới). Trước đây, option này được dùng để xử lý file *.env* của Docker Compose, tuy nhiên bạn có thể dùng nó cho bất kỳ file nào khác chứa environment variable.

Option `--from-env-file` không bắt buộc hay chuẩn hóa quy ước đặt tên điển hình cho environment variable. Option `--from-file` trỏ tới một file hoặc thư mục chứa nội dung tùy ý. Đây là option phù hợp cho các file chứa dữ liệu cấu hình có cấu trúc mà ứng dụng sẽ đọc (ví dụ file properties, file JSON hoặc file XML).

Lệnh sau minh họa việc tạo ConfigMap trong thực tế. Chúng ta chỉ đơn giản cung cấp các cặp key-value dưới dạng literal:

```bash
$ kubectl create configmap db-config --from-literal=DB_HOST=mysql-servic
  --from-literal=DB_USER=backend
configmap/db-config created
```

Object YAML thu được trông giống như trong Ví dụ 19-1. Như bạn thấy, object định nghĩa các cặp key-value trong một phần có tên `data`. ConfigMap không có phần `spec`.

**Ví dụ 19-1. YAML manifest của ConfigMap**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: db-config
data:
  DB_HOST: mysql-service
  DB_USER: backend
```

Có thể bạn đã nhận thấy rằng key được gán cho dữ liệu ConfigMap tuân theo quy ước đặt tên điển hình của environment variable. Mục đích là để sử dụng chúng như vậy trong container.

### Sử dụng ConfigMap dưới dạng Environment Variable

Khi đã tạo ConfigMap, giờ bạn có thể inject các cặp key-value của nó dưới dạng environment variable vào container. Ví dụ 19-2 cho thấy cách dùng `spec.containers[].envFrom[].configMapRef` để tham chiếu ConfigMap theo tên.

**Ví dụ 19-2. Inject các cặp key-value của ConfigMap vào container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: backend
spec:
  containers:
  - image: bmuschko/web-app:1.0.1
    name: backend
    envFrom:
      - configMapRef:
          name: db-config
```

Sau khi tạo Pod từ YAML manifest, bạn có thể kiểm tra các environment variable có trong container bằng cách chạy lệnh Unix `env`:

```text
$ kubectl exec backend -- env
...
DB_HOST=mysql-service
DB_USER=backend
...
```

Dữ liệu cấu hình được inject sẽ được liệt kê cùng các environment variable có sẵn trong container.

### Mount ConfigMap dưới dạng Volume

Một cách khác để cấu hình ứng dụng lúc runtime là xử lý một file cấu hình mà máy có thể đọc được. Giả sử chúng ta đã quyết định lưu cấu hình cơ sở dữ liệu trong một file JSON có tên *db.json* với cấu trúc như trong Ví dụ 19-3.

**Ví dụ 19-3. Một file JSON dùng để cấu hình thông tin cơ sở dữ liệu**

```json
{
     "db": {
       "host": "mysql-service",
       "user": "backend"
     }
}
```

Vì không làm việc với các cặp key-value literal, chúng ta cần cung cấp option `--from-file` khi tạo object ConfigMap:

```bash
$ kubectl create configmap db-config --from-file=db.json
configmap/db-config created
```

Ví dụ 19-4 cho thấy YAML manifest tương ứng của ConfigMap. Bạn có thể thấy tên file trở thành key; nội dung của file được dùng làm một giá trị nhiều dòng.

**Ví dụ 19-4. YAML manifest của ConfigMap định nghĩa dữ liệu có cấu trúc**

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: db-config
data:
  db.json: |-
    {
       "db": {
          "host": "mysql-service",
          "user": "backend"
       }
    }
```

❶ Cú pháp chuỗi nhiều dòng (`|-`) dùng trong cấu trúc YAML này loại bỏ ký tự xuống dòng ở cuối và loại bỏ các dòng trống ở cuối. Để biết thêm thông tin, hãy xem cú pháp YAML cho chuỗi nhiều dòng.

Pod mount ConfigMap dưới dạng volume vào một đường dẫn cụ thể bên trong container với quyền chỉ đọc. Giả định là ứng dụng sẽ đọc file cấu hình khi khởi động. Ví dụ 19-5 minh họa định nghĩa YAML.

**Ví dụ 19-5. Mount ConfigMap dưới dạng volume**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: backend
spec:
  containers:
  - image: bmuschko/web-app:1.0.1
    name: backend
    volumeMounts:
    - name: db-config-volume
      mountPath: /etc/config
  volumes:
  - name: db-config-volume
    configMap:
      name: db-config
```

❶ Gán kiểu volume để tham chiếu tới một object ConfigMap theo tên.

Để kiểm chứng hành vi đúng, hãy mở một interactive shell vào container. Như bạn thấy trong các lệnh sau, thư mục */etc/config* chứa một file có tên là key mà chúng ta đã dùng trong ConfigMap. Nội dung của nó là cấu hình JSON:

```text
$ kubectl exec -it backend -- /bin/sh
# ls -1 /etc/config
db.json
# cat /etc/config/db.json
{
     "db": {
         "host": "mysql-service",
         "user": "backend"
     }
}
```

Giờ đây, code của ứng dụng có thể đọc file từ đường dẫn mount và cấu hình hành vi runtime khi cần.

## Làm việc với Secret

Dữ liệu được lưu trong ConfigMap là các cặp key-value plain text tùy ý. So với ConfigMap, primitive Secret được dùng để biểu diễn dữ liệu cấu hình nhạy cảm. Một ví dụ điển hình cho dữ liệu Secret là mật khẩu hoặc API key dùng cho authentication.

> **Giá trị lưu trong Secret chỉ được encode, không được mã hóa**
>
> Secret yêu cầu giá trị của mỗi mục phải được encode Base64. Base64 chỉ encode một giá trị chứ không mã hóa nó. Do đó, bất kỳ ai có quyền truy cập giá trị đó đều có thể decode nó mà không gặp khó khăn gì. Vì vậy, nên tránh lưu các manifest Secret trong source code repository cùng với các file resource khác.

Thật đáng tiếc khi dự án Kubernetes quyết định chọn thuật ngữ "Secret" để biểu diễn dữ liệu nhạy cảm. Cách gọi tên này ngụ ý rằng dữ liệu thực sự bí mật và do đó đã được mã hóa. Bạn có thể chọn từ nhiều phương án để giữ an toàn cho dữ liệu nhạy cảm trong các dự án thực tế.

Bitnami Sealed Secrets là một Kubernetes operator sẵn sàng cho production và đã được kiểm chứng, sử dụng mã hóa bất đối xứng cho dữ liệu. Phần biểu diễn manifest của dữ liệu, tức CRD SealedSecret, an toàn để lưu trong một source code repository công khai. Bản thân bạn không thể giải mã dữ liệu này. Controller được cài đặt cùng operator là thực thể duy nhất có thể giải mã dữ liệu. Một lựa chọn khác là lưu dữ liệu nhạy cảm trong các trình quản lý secret bên ngoài, ví dụ HashiCorp Vault hoặc AWS Secrets Manager, và tích hợp chúng với Kubernetes. External Secrets Operator đồng bộ secret từ các API bên ngoài vào Kubernetes. Kỳ thi chỉ yêu cầu bạn hiểu primitive Secret có sẵn, được trình bày trong các phần sau.

### Tạo Secret

Bạn có thể tạo Secret bằng lệnh imperative `create secret`. Ngoài ra, cần cung cấp một subcommand bắt buộc để xác định kiểu Secret. Bảng 19-2 liệt kê các kiểu khác nhau. Kubernetes gán giá trị trong cột Internal Type cho thuộc tính `type` của live object. "Các kiểu Secret chuyên biệt" thảo luận các kiểu Secret khác và trường hợp sử dụng của chúng.

*Bảng 19-2. Các option để tạo Secret*

| Option CLI | Mô tả | Internal Type |
|---|---|---|
| `generic` | Tạo secret từ một file, thư mục hoặc giá trị literal | `Opaque` |
| `docker-registry` | Tạo secret để dùng với Docker registry, ví dụ để pull image từ một private registry khi Pod yêu cầu | `kubernetes.io/dockercfg` |
| `tls` | Tạo TLS secret | `kubernetes.io/tls` |

Kiểu Secret được dùng phổ biến nhất là `generic`. Các option cho Secret `generic` hoàn toàn giống với ConfigMap, như trong Bảng 19-3.

*Bảng 19-3. Các option nguồn dữ liệu cho Secret*

| Option | Ví dụ | Mô tả |
|---|---|---|
| `--from-literal` | `--from-literal=password=secret` | Giá trị literal, là các cặp key-value dạng plain text |
| `--from-env-file` | `--from-env-file=config.env` | Một file chứa các cặp key-value và coi chúng là environment variable |
| `--from-file` | `--from-file=id_rsa=~/.ssh/id_rsa` | Một file có nội dung tùy ý |
| `--from-file` | `--from-file=config-dir` | Một thư mục chứa một hoặc nhiều file |

Để minh họa chức năng này, hãy tạo một Secret kiểu `generic`. Lệnh lấy các cặp key-value từ literal được cung cấp dưới dạng option dòng lệnh:

```bash
$ kubectl create secret generic db-creds --from-literal=pwd=s3cre!
secret/db-creds created
```

Khi được tạo bằng lệnh imperative, Secret sẽ tự động encode Base64 giá trị được cung cấp. Có thể thấy điều này khi xem YAML manifest được tạo ra. Bạn có thể thấy trong Ví dụ 19-6 rằng giá trị `s3cre!` đã được chuyển thành `czNjcmUh`, tức giá trị tương đương sau khi encode Base64.

**Ví dụ 19-6. Một Secret với các giá trị đã encode Base64**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-creds
type: Opaque
data:
  pwd: czNjcmUh
```

❶ Giá trị `Opaque` cho `type` đã được gán để biểu diễn dữ liệu nhạy cảm chung chung.

❷ Giá trị plain text đã được tự động encode Base64 nếu object được tạo theo cách imperative.

Nếu bạn bắt đầu với YAML manifest để tạo object Secret, bạn sẽ cần tự tạo giá trị đã encode Base64 nếu muốn gán nó cho thuộc tính `data`. Một công cụ Unix làm được việc này là `base64`. Lệnh sau thực hiện chính xác điều đó:

```bash
$ echo -n 's3cre!' | base64
czNjcmUh
```

Xin nhắc lại, nếu bạn có quyền truy cập một object Secret hoặc YAML manifest của nó thì bạn có thể decode giá trị đã encode Base64 bất cứ lúc nào bằng công cụ Unix `base64`. Do đó, bạn cũng có thể chỉ định giá trị ở dạng plain text khi định nghĩa manifest, điều mà chúng ta sẽ thảo luận trong phần tiếp theo.

#### Định nghĩa dữ liệu Secret với giá trị plain text

Việc phải tạo và gán các giá trị đã encode Base64 vào manifest Secret có thể trở nên phiền phức. Primitive Secret cung cấp thuộc tính `stringData` để thay thế cho thuộc tính `data`. Với `stringData`, bạn có thể gán giá trị plain text trong file manifest, như trong Ví dụ 19-7.

**Ví dụ 19-7. Một Secret với các giá trị plain text**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-creds
type: Opaque
stringData:
  pwd: s3cre!
```

❶ Thuộc tính `stringData` cho phép gán các cặp key-value dạng plain text.

❷ Giá trị được tham chiếu bởi key `pwd` được cung cấp ở định dạng plain text.

Kubernetes sẽ tự động encode Base64 giá trị `s3cre!` khi tạo object từ manifest. Kết quả là phần biểu diễn live object như trong Ví dụ 19-8, mà bạn có thể lấy bằng lệnh `kubectl get secret db-creds -o yaml`.

**Ví dụ 19-8. Một live object Secret**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-creds
type: Opaque
data:
  pwd: czNjcmUh!
```

❶ Live object của Secret luôn dùng thuộc tính `data` mặc dù bạn có thể đã dùng `stringData` trong manifest.

❷ Giá trị đã được encode Base64 khi tạo object.

Bạn có thể biểu diễn dữ liệu Secret tùy ý bằng kiểu `Opaque`. Kubernetes cung cấp các kiểu Secret chuyên biệt mà bạn có thể chọn nếu dữ liệu phù hợp với các trường hợp sử dụng cụ thể. Chúng ta sẽ thảo luận các kiểu Secret chuyên biệt đó trong phần tiếp theo.

#### Các kiểu Secret chuyên biệt

Thay vì dùng kiểu Secret `Opaque`, bạn cũng có thể dùng một trong các kiểu chuyên biệt để biểu diễn dữ liệu cấu hình cho những trường hợp sử dụng cụ thể. Kiểu `kubernetes.io/basic-auth` dành cho basic authentication và yêu cầu các key `username` và `password`. Tại thời điểm viết sách, Kubernetes không kiểm tra tính đúng đắn của các key được gán.

Object được tạo từ định nghĩa này sẽ tự động encode Base64 giá trị của cả hai key. Ví dụ 19-9 minh họa YAML manifest cho một Secret có kiểu `kubernetes.io/basic-auth`.

**Ví dụ 19-9. Sử dụng kiểu Secret kubernetes.io/basic-auth**

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: secret-basic-auth
type: kubernetes.io/basic-auth
stringData:
  username: bmuschko
  password: secret
```

❶ Dùng thuộc tính `stringData` để có thể gán các giá trị plain text.

❷ Chỉ định các key bắt buộc mà kiểu Secret `kubernetes.io/basic-auth` yêu cầu.

### Sử dụng Secret dưới dạng Environment Variable

Việc sử dụng Secret dưới dạng environment variable hoạt động tương tự như cách bạn làm với ConfigMap. Ở đây, bạn dùng biểu thức YAML `spec.containers[].envFrom[].secretRef` để tham chiếu tên của Secret. Ví dụ 19-10 inject Secret có tên `secret-basic-auth` dưới dạng environment variable vào container có tên `backend`.

**Ví dụ 19-10. Inject các cặp key-value của Secret vào container**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: backend
spec:
  containers:
  - image: bmuschko/web-app:1.0.1
    name: backend
    envFrom:
    - secretRef:
        name: secret-basic-auth
```

Kiểm tra các environment variable trong container cho thấy các giá trị Secret không cần phải decode. Đó là việc Kubernetes tự động thực hiện. Do đó, ứng dụng đang chạy không cần cài đặt logic riêng để decode giá trị. Lưu ý rằng Kubernetes không kiểm tra hay chuẩn hóa quy ước đặt tên điển hình của environment variable, như bạn có thể thấy trong output sau:

```text
$ kubectl exec backend -- env
...
username=bmuschko
password=secret
...
```

#### Ánh xạ lại key của environment variable

Đôi khi, các cặp key-value được lưu trong Secret không tuân theo quy ước đặt tên điển hình cho environment variable hoặc không thể thay đổi mà không ảnh hưởng đến các dịch vụ đang chạy. Bạn có thể định nghĩa lại các key được dùng để inject environment variable vào Pod bằng thuộc tính `spec.containers[].env[].valueFrom`. Ví dụ 19-11 chuyển key `username` thành `USER` và key `password` thành `PWD`.

**Ví dụ 19-11. Ánh xạ lại key của environment variable cho các mục Secret**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: backend
spec:
  containers:
  - image: bmuschko/web-app:1.0.1
    name: backend
    env:
    - name: USER
      valueFrom:
        secretKeyRef:
          name: secret-basic-auth
          key: username
    - name: PWD
      valueFrom:
        secretKeyRef:
          name: secret-basic-auth
          key: password
```

Các environment variable thu được trong container giờ đây tuân theo quy ước điển hình cho environment variable, và chúng ta đã thay đổi cách code ứng dụng sử dụng chúng:

```text
$ kubectl exec backend -- env
...
USER=bmuschko
PWD=secret
...
```

Cơ chế gán lại environment variable tương tự cũng hoạt động với ConfigMap. Khi đó bạn sẽ dùng thuộc tính `spec.containers[].env[].valueFrom.configMapRef`.

### Mount Secret dưới dạng Volume

Để minh họa việc mount Secret dưới dạng volume, chúng ta sẽ tạo một Secret mới có kiểu `kubernetes.io/ssh-auth`. Kiểu Secret này lưu giá trị của một SSH private key mà bạn có thể xem bằng lệnh `cat ~/.ssh/id_rsa`. Để xử lý file SSH private key bằng lệnh `create secret`, nó cần có sẵn dưới dạng một file có tên `ssh-privatekey`:

```bash
$ cp ~/.ssh/id_rsa ssh-privatekey
$ kubectl create secret generic secret-ssh-auth --from-file=ssh-privatek
  --type=kubernetes.io/ssh-auth
secret/secret-ssh-auth created
```

Việc mount Secret dưới dạng volume tuân theo cách tiếp cận hai bước: định nghĩa volume trước, sau đó tham chiếu nó làm mount path cho một hoặc nhiều container. Kiểu volume có tên là `secret` như được dùng trong Ví dụ 19-12.

**Ví dụ 19-12. Mount Secret dưới dạng volume**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: backend
spec:
  containers:
  - image: bmuschko/web-app:1.0.1
    name: backend
    volumeMounts:
    - name: ssh-volume
      mountPath: /var/app
      readOnly: true
  volumes:
  - name: ssh-volume
    secret:
      secretName: secret-ssh-auth
```

❶ Các file do Secret được mount dưới dạng volume cung cấp không thể bị sửa đổi.

❷ Lưu ý rằng thuộc tính `secretName` trỏ tới tên Secret không giống với thuộc tính dùng cho ConfigMap (là `name`).

Bạn sẽ tìm thấy file có tên `ssh-privatekey` trong mount path */var/app*. Để kiểm chứng, hãy mở một interactive shell và hiển thị nội dung file. Nội dung của file không bị encode Base64:

```text
$ kubectl exec -it backend -- /bin/sh
# ls -1 /var/app
ssh-privatekey
# cat /var/app/ssh-privatekey
-----BEGIN RSA PRIVATE KEY-----
Proc-Type: 4,ENCRYPTED
DEK-Info: AES-128-CBC,8734C9153079F2E8497C8075289EBBF1
...
-----END RSA PRIVATE KEY-----
```

## Tóm tắt

Hành vi runtime của ứng dụng có thể được điều khiển bằng cách inject dữ liệu cấu hình dưới dạng environment variable hoặc bằng cách mount một volume vào một đường dẫn. Trong Kubernetes, dữ liệu cấu hình này được biểu diễn bởi các API resource ConfigMap và Secret dưới dạng các cặp key-value. ConfigMap dành cho dữ liệu plain text, còn Secret encode các giá trị bằng Base64 để làm rối (obfuscate) chúng. Secret phù hợp hơn cho thông tin nhạy cảm như thông tin đăng nhập (credential) và SSH private key.

## Những điểm cốt yếu cho kỳ thi

*Thực hành tạo object ConfigMap theo cách imperative và declarative*

Cách nhanh nhất để tạo các object này là dùng các lệnh imperative `kubectl create configmap`. Hãy hiểu cách cung cấp dữ liệu với sự trợ giúp của các flag dòng lệnh khác nhau. ConfigMap chỉ định các cặp key-value plain text trong phần `data` của YAML manifest.

*Thực hành tạo object Secret theo cách imperative và declarative*

Tạo Secret bằng lệnh imperative `kubectl create secret` không yêu cầu bạn phải encode Base64 các giá trị được cung cấp. `kubectl` tự động thực hiện thao tác encode. Cách tiếp cận declarative yêu cầu YAML manifest của Secret phải chỉ định giá trị đã encode Base64 trong phần `data`. Bạn có thể dùng thuộc tính tiện lợi `stringData` thay cho thuộc tính `data` nếu muốn cung cấp giá trị plain text. Live object sẽ dùng giá trị đã encode Base64. Về mặt chức năng, không có sự khác biệt nào lúc runtime giữa việc dùng `data` và `stringData`.

*Hiểu mục đích của các kiểu Secret chuyên biệt*

Secret cung cấp các kiểu chuyên biệt, ví dụ `kubernetes.io/basic-auth` hoặc `kubernetes.io/service-account-token`, để biểu diễn dữ liệu cho các trường hợp sử dụng cụ thể. Hãy đọc về các kiểu khác nhau trong tài liệu Kubernetes và hiểu mục đích của chúng.

*Biết cách kiểm tra dữ liệu của ConfigMap và Secret*

Kỳ thi có thể đặt bạn trước các object ConfigMap và Secret đã tồn tại. Bạn cần hiểu cách dùng lệnh `kubectl get` hoặc `kubectl describe` để kiểm tra dữ liệu của các object đó. Live object của Secret luôn biểu diễn giá trị ở định dạng đã encode Base64.

*Luyện tập việc sử dụng ConfigMap và Secret trong Pod*

Trường hợp sử dụng chính của ConfigMap và Secret là để Pod sử dụng dữ liệu của chúng. Pod có thể inject dữ liệu cấu hình vào container dưới dạng environment variable hoặc mount dữ liệu cấu hình dưới dạng Volume. Cho kỳ thi, bạn cần nắm vững cả hai phương pháp sử dụng này.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Trong bài tập này, trước tiên bạn sẽ tạo một ConfigMap với nguồn là một file cấu hình YAML. Sau đó, bạn sẽ tạo một Pod, sử dụng ConfigMap dưới dạng Volume và kiểm tra các cặp key-value dưới dạng file.

   Di chuyển đến thư mục *app-a/ch19/configmap* của GitHub repository *bmuschko/ckad-study-guide* đã checkout. Kiểm tra file cấu hình YAML có tên *application.yaml*.

   Tạo một ConfigMap mới có tên `app-config` từ file đó.

   Tạo một Pod có tên `backend` sử dụng ConfigMap dưới dạng Volume tại mount path */etc/config*. Container chạy image `nginx:1.23.4-alpine`.

   Shell vào Pod và kiểm tra file tại đường dẫn Volume đã mount.

2. Trong bài tập này, trước tiên bạn sẽ tạo một Secret từ các giá trị literal. Tiếp theo, bạn sẽ tạo một Pod và sử dụng Secret dưới dạng environment variable. Cuối cùng, bạn sẽ in ra các giá trị của nó từ bên trong container.

   Tạo một Secret mới có tên `db-credentials` với cặp key/value `db-password=passwd`.

   Tạo một Pod có tên `backend` sử dụng Secret dưới dạng một environment variable có tên `DB_PASSWORD` và chạy container với image `nginx:1.23.4-alpine`.

   Shell vào Pod và in ra các environment variable đã được tạo. Bạn sẽ có thể tìm thấy biến `DB_PASSWORD`.

> **Thực hành thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Creating a ConfigMap and Consuming It as Environment Variables
> - Creating a ConfigMap and Consuming It as Volume
> - Creating a Secret and Consuming It as Environment Variables
> - Creating a Secret and Consuming It as Volume
