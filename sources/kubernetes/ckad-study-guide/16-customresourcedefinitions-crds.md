# Chương 16. CustomResourceDefinitions (CRDs)

Kubernetes cung cấp các primitive hỗ trợ những use case phổ biến nhất mà người vận hành một application stack cần đến. Đối với các use case tùy biến, Kubernetes cho phép triển khai và cài đặt các phần mở rộng (extension) cho nền tảng.

*CustomResourceDefinition* (CRD) là một cơ chế mở rộng của Kubernetes, dùng để đưa vào các API primitive tùy biến nhằm đáp ứng những yêu cầu mà các primitive có sẵn không đáp ứng được. Chương này chủ yếu tập trung vào việc triển khai và tương tác với CRD.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Discover and use resources that extend Kubernetes (CRD) (Khám phá và sử dụng các resource mở rộng Kubernetes (CRD))

## Làm việc với CRD

Có thể hiểu CRD là schema định nghĩa bản thiết kế (blueprint) cho một custom object, và sau đó là việc khởi tạo các object thuộc kiểu mới được đưa vào đó. Để một CRD thực sự hữu ích, nó phải được hỗ trợ bởi một *controller*. Controller tương tác với Kubernetes API và hiện thực logic reconciliation (đối soát trạng thái) để tương tác với các CRD object. Sự kết hợp giữa CRD và controller thường được gọi là *operator pattern*. Kỳ thi không yêu cầu bạn hiểu về controller; do đó, việc hiện thực chúng sẽ không được đề cập trong chương này. Hình 16-1 thể hiện operator pattern cùng tất cả các thành phần của nó.

![Hình 16-1. Kubernetes operator pattern](images/16-customresourcedefinitions-crds/fig-01.png)

*Hình 16-1. Kubernetes operator pattern*

Cộng đồng Kubernetes đã hiện thực rất nhiều operator hữu ích, có thể tìm thấy trên OperatorHub.io. Bạn có thể cài đặt nhiều operator trong số đó chỉ bằng một lệnh `kubectl`. Một operator nổi bật là External Secrets Operator, giúp tích hợp các trình quản lý Secret bên ngoài, như AWS Secrets Manager và HashiCorp Vault, với Kubernetes. Cho kỳ thi, bạn cần hiểu cách khám phá các CRD schema do operator bên ngoài cung cấp và cách tương tác với các object tuân theo CRD schema đó. Trong chương này, chúng ta sẽ đi xa hơn một chút và bàn về việc tạo CRD schema của riêng bạn.

### Ví dụ về CRD

Việc hiện thực và tương tác với một CRD được giải thích tốt nhất thông qua ví dụ. Chúng ta sẽ hiện thực và khởi tạo một CRD đại diện cho một smoke test dành cho một Service object, được thực thi sau khi một application stack đã được triển khai lên Kubernetes.

**Nền tảng kỹ thuật**

Giả sử bạn phụ trách quản lý một ứng dụng web. Các Kubernetes object cần thiết để quản lý ứng dụng gồm một Deployment để chạy ứng dụng trong các Pod và một Service object để định tuyến traffic mạng tới các replica.

**Chức năng mong muốn**

Một smoke test cần được kích hoạt tự động sau khi triển khai các Kubernetes object chịu trách nhiệm vận hành ứng dụng. Lúc runtime, smoke test thực hiện các lời gọi HTTPS tới một endpoint của ứng dụng bằng cách nhắm tới DNS name của Service. Kết quả của smoke test (dù thành công hay thất bại) sẽ được gửi tới một dịch vụ bên ngoài để có thể hiển thị dưới dạng biểu đồ và đồ thị trên một dashboard.

**Mục tiêu**

Để hiện thực chức năng này, bạn có thể quyết định viết một CRD và một controller. Trong chương này, chúng ta chỉ đề cập đến CRD cho smoke test, chứ không đề cập đến controller — thành phần sẽ đảm nhận phần việc nặng nhọc là thực thi smoke test.

### Hiện thực một CRD schema

Để một CRD hoạt động được, bạn phải tạo hai object: custom resource schema và custom resource object. Custom resource schema đặc tả bản thiết kế của CRD dưới dạng một đặc tả OpenAPI v3. Custom resource object tuân theo đặc tả của CRD schema và gán giá trị cho các thuộc tính có trong schema.

> **Sử dụng Kubebuilder để sinh CRD**
>
> Đặc tả của một CRD schema có thể trở nên khá đồ sộ. Để tránh phải viết tay những đặc tả đó, hãy tham khảo dự án Kubebuilder. Một chức năng của Kubebuilder là khả năng sinh CRD schema với lượng đầu vào tối thiểu do người dùng cung cấp. Sử dụng công cụ này có thể giúp tiết kiệm thời gian khi khởi động một dự án Kubernetes operator.

Trước tiên, hãy xem custom resource schema của smoke test. Schema này sử dụng kind CustomResourceDefinition, như trong Ví dụ 16-1.

Dù tôi không thể giải thích ý nghĩa của mọi thuộc tính của một CustomResourceDefinition ở đây, tôi muốn chỉ ra một số khía cạnh quan trọng. CustomResourceDefinition đặc tả group, version và các tên của custom primitive. Nó cũng nêu rõ tất cả các thuộc tính có thể cấu hình, bao gồm cả kiểu dữ liệu của chúng. Để có mô tả chi tiết hơn về CustomResourceDefinition, hãy xem tài liệu Kubernetes.

**Ví dụ 16-1. Một custom resource schema đại diện cho một smoke test**

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: smoketests.stable.bmuschko.com
spec:
  group: stable.bmuschko.com
  versions:
    - name: v1
      served: true
      storage: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                service:
                  type: string
                path:
                  type: string
                timeout:
                  type: integer
                retries:
                  type: integer
  scope: Namespaced
  names:
    plural: smoketests
    singular: smoketest
    kind: SmokeTest
    shortNames:
    - st
```

❶ Tổ hợp của các định danh `<plural>.<group>`.

❷ API group mà CRD sử dụng.

❸ Các version mà CRD hỗ trợ. Một version có thể định nghĩa 0..n thuộc tính.

❹ Các thuộc tính được thiết lập bởi custom type.

❺ Các định danh cho custom type, ví dụ kind và các tên dạng số ít/số nhiều/viết tắt.

File *smoketest-resource.yaml* chứa nội dung YAML trong ví dụ trên. Giờ đây bạn có thể tạo object cho schema bằng các lệnh `kubectl` quen thuộc:

```bash
$ kubectl apply -f smoketest-resource.yaml
customresourcedefinition.apiextensions.k8s.io/smoketests.stable.bmuschko.
created
```

### Khởi tạo một object cho CRD

Sau khi schema object được tạo, bạn có thể tạo các object cho custom type mới. YAML manifest trong Ví dụ 16-2 định nghĩa một primitive thuộc kiểu `SmokeTest` có tên `backend-smoke-test` dành cho Service có tên `backend`. Như bạn thấy trong manifest, có thể chỉ định thêm các thuộc tính để tinh chỉnh hành vi runtime của nó.

**Ví dụ 16-2. Khởi tạo CRD kind SmokeTest**

```yaml
apiVersion: stable.bmuschko.com/v1
kind: SmokeTest
metadata:
  name: backend-smoke-test
spec:
  service: backend
  path: /health
  timeout: 600
  retries: 3
```

❶ Group và Version của custom kind.

❷ Kind được định nghĩa bởi CRD.

❸ Các thuộc tính và giá trị của chúng, giúp custom kind có thể cấu hình được.

Hãy tạo SmokeTest object từ file *smoketest.yaml*:

```bash
$ kubectl apply -f smoketest.yaml
smoketest.stable.bmuschko.com/backend-smoke-test created
```

Bạn có thể tương tác với `backend-smoke-test` như bất kỳ object nào khác trong Kubernetes. Ví dụ, để liệt kê object, hãy dùng lệnh `get`. Để xóa object, hãy dùng lệnh `delete`. Các lệnh sau minh họa những thao tác đó:

```text
$ kubectl get smoketest backend-smoke-test
NAME                 AGE
backend-smoke-test   12s
$ kubectl delete smoketest backend-smoke-test
smoketest.stable.bmuschko.com "backend-smoke-test" deleted
```

Bạn có thể tạo thêm các object thuộc kiểu này khi cần để thực thi smoke test đối với các Service khác, miễn là mỗi object có một tên duy nhất. Giờ chúng ta đã có CRD schema object. Trong phần tiếp theo, chúng ta sẽ tương tác với nó.

### Khám phá CRD

Một CRD schema đăng ký một API resource mới. Mọi API resource đều có thể được khám phá. Bạn có thể liệt kê các custom API resource theo cùng cách như với các API resource có sẵn. Lệnh sau liệt kê các API resource theo API group `stable.bmuschko.com`:

```text
$ kubectl api-resources --api-group=stable.bmuschko.com
NAME         SHORTNAMES   APIVERSION               NAMESPACED   KIND
smoketests   st           stable.bmuschko.com/v1   true         SmokeTest
```

Có thể tương tác với CRD object như với bất kỳ object nào khác bằng `kubectl`. Bạn có thể tạo, đọc, cập nhật và xóa chúng. Lệnh sau liệt kê tất cả CRD được cài đặt trong cluster:

```text
$ kubectl get crds
NAME                             CREATED AT
smoketests.stable.bmuschko.com   2023-05-04T14:49:40Z
```

CRD bạn thấy trong output là CRD đại diện cho smoke test. Nếu bạn thấy các CRD khác trong output, chúng có thể được cung cấp bởi operator bên ngoài đã cài đặt trong cluster của bạn.

### Hiện thực một controller

Smoke test object chỉ biểu diễn dữ liệu và tự nó sẽ không có ích gì. Bạn cần thêm một hiện thực controller để làm gì đó với các object này. Nói ngắn gọn, controller hoạt động như một tiến trình reconciliation bằng cách kiểm tra trạng thái của các CRD object thông qua các lời gọi tới Kubernetes API.

Lúc runtime, một hiện thực controller cần định kỳ kiểm tra (poll) các SmokeTest object mới và thực hiện các request HTTPS tới endpoint của Service đã cấu hình. Cuối cùng, controller kiểm tra phản hồi từ request, đánh giá kết quả và gửi nó tới một dịch vụ bên ngoài để ghi vào cơ sở dữ liệu. Sau đó, một dashboard có thể khai thác các kết quả lịch sử và hiển thị chúng khi cần, ví dụ dưới dạng biểu đồ và đồ thị.

Controller có thể sử dụng một trong các thư viện client của Kubernetes, viết bằng Go hoặc Python, để truy cập custom resource. Hãy xem tài liệu liên quan để biết thêm thông tin và ví dụ về cách hiện thực một controller.

## Tóm tắt

Một CRD schema định nghĩa cấu trúc của một custom resource. Schema bao gồm group, name, version và các thuộc tính có thể cấu hình của nó. Có thể tạo các object mới thuộc kind này sau khi đăng ký schema. Bạn có thể tương tác với một custom object bằng `kubectl` với cùng các lệnh CRUD dùng cho bất kỳ primitive nào khác.

CRD phát huy hết tiềm năng khi được kết hợp với một hiện thực controller. Hiện thực controller kiểm tra trạng thái của các custom object cụ thể và phản ứng dựa trên trạng thái phát hiện được. Kubernetes gọi CRD và controller tương ứng là operator pattern. Cộng đồng Kubernetes đã hiện thực nhiều operator để đáp ứng các yêu cầu tùy biến. Bạn có thể cài đặt chúng vào cluster của mình để tái sử dụng chức năng đó.

## Những điểm cốt yếu cho kỳ thi

**Nắm được ở mức tổng quan các option có thể cấu hình của một CRD schema**

Bạn không bị yêu cầu phải hiện thực một CRD schema. Tất cả những gì bạn cần biết là cách khám phá và sử dụng chúng bằng `kubectl`. Việc hiện thực controller chắc chắn nằm ngoài phạm vi kỳ thi.

**Thực hành các lệnh cài đặt và khám phá CRD**

Hãy học cách dùng lệnh `kubectl get crds` để khám phá các CRD đã cài đặt, và cách tạo object từ một CRD schema. Nếu muốn tìm hiểu sâu hơn, hãy cài đặt một CRD mã nguồn mở, chẳng hạn Prometheus operator hoặc Jaeger operator, và kiểm tra schema của nó.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Bạn quyết định quản lý một bản cài đặt MongoDB trong Kubernetes với sự trợ giúp của community operator chính thức. Operator này cung cấp một CRD. Sau khi cài đặt operator, bạn sẽ tương tác với CRD.

   Di chuyển tới thư mục *app-a/ch16/mongodb-operator* của GitHub repository *bmuschko/ckad-study-guide* đã checkout. Cài đặt operator bằng lệnh sau: `kubectl apply -f mongodbcommunity.mongodb.com_mongodbcommunity.yaml`.

   Liệt kê tất cả CRD bằng lệnh `kubectl` thích hợp. Bạn có xác định được CRD đã được cài đặt bởi quy trình cài đặt không?

   Kiểm tra schema của CRD. Type và tên các thuộc tính của CRD này là gì?

2. Là một application developer, bạn có thể muốn cài đặt chức năng Kubernetes giúp mở rộng nền tảng bằng Kubernetes operator pattern. Mục tiêu của bài tập này là giúp bạn làm quen với việc tạo và quản lý CRD. Bạn sẽ không cần viết controller.

   Tạo một CRD resource có tên `backup.example.com` với các đặc tả sau:

   - Group: `example.com`
   - Version: `v1`
   - Kind: `Backup`
   - Singular: `backup`
   - Plural: `backups`
   - Các thuộc tính kiểu `string`: `cronExpression`, `podName`, `path`

   Lấy thông tin chi tiết của custom resource `Backup` đã tạo ở bước trước.

   Tạo một custom object có tên `nginx-backup` cho CRD. Cung cấp các giá trị thuộc tính sau:

   - `cronExpression`: `0 0 * * *`
   - `podName`: `nginx`
   - `path`: `/usr/local/nginx`

   Lấy thông tin chi tiết của object `nginx-backup` đã tạo ở bước trước.

> **Luyện thi tương tác**
>
> Thực hành thêm và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD của bạn bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành đúng trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đề cập đến nội dung của chương này:
>
> - Defining and Interacting with a CRD
