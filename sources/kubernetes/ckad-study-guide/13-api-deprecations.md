# Chương 13. API Deprecations

Dự án Kubernetes định kỳ phát hành các phiên bản mới. Mỗi release bổ sung tính năng mới và sửa lỗi, nhưng cũng có thể đưa vào các deprecation (đánh dấu ngừng hỗ trợ) đối với các API hiện có. API là giao diện mà các developer ứng dụng tương tác khi định nghĩa các object Kubernetes.

Deprecation có thể có hiệu lực nếu nhóm Kubernetes lên kế hoạch thay đổi, thay thế hoặc loại bỏ hoàn toàn việc hỗ trợ một API. Bạn cần hiểu cách xử lý API deprecation để tránh các sự cố trước khi cập nhật node lên phiên bản Kubernetes mới hơn.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Understand API deprecations (Hiểu về API deprecation)

## Tìm hiểu chính sách Deprecation

Dự án Kubernetes phát hành ba phiên bản mỗi năm dương lịch. Lý tưởng nhất, quản trị viên của một Kubernetes cluster nâng cấp lên phiên bản mới nhất càng sớm càng tốt để tận dụng các cải tiến và bản vá bảo mật. Tuy nhiên, việc nâng cấp một cluster không phải là không có chi phí và rủi ro tiềm ẩn. Bạn cần đảm bảo rằng các object hiện đang chạy trong cluster vẫn tương thích với phiên bản mà bạn đang nâng cấp lên.

Một release Kubernetes có thể deprecate một API, nghĩa là API đó được lên lịch để loại bỏ hoặc thay thế. Các quy tắc đưa ra một deprecation tuân theo *deprecation policy* (chính sách deprecation) được giải thích trong tài liệu Kubernetes.

Giá trị bạn gán cho thuộc tính version trong một manifest chỉ định API version. Việc sử dụng một API đã bị deprecate sẽ hiển thị thông báo cảnh báo khi tạo hoặc cập nhật object. Mặc dù bạn vẫn có thể tạo hoặc chỉnh sửa object, thông báo cảnh báo sẽ cho người dùng biết hành động cần thực hiện để đảm bảo khả năng tương thích của nó với các phiên bản Kubernetes mới hơn trong tương lai. *Deprecated API migration guide* (hướng dẫn chuyển đổi API đã bị deprecate) liệt kê các API đã bị deprecate và các phiên bản được lên lịch sẽ loại bỏ hỗ trợ cho API đó.

## Liệt kê các API Version có sẵn

Kubectl cung cấp một lệnh để khám phá các API version có sẵn. Lệnh `api-versions` liệt kê tất cả API version theo định dạng group/version:

```bash
$ kubectl api-versions
admissionregistration.k8s.io/v1
apiextensions.k8s.io/v1
apiregistration.k8s.io/v1
apps/v1
authentication.k8s.io/v1
authorization.k8s.io/v1
autoscaling/v1
autoscaling/v2
batch/v1
certificates.k8s.io/v1
coordination.k8s.io/v1
discovery.k8s.io/v1
events.k8s.io/v1
flowcontrol.apiserver.k8s.io/v1beta2
flowcontrol.apiserver.k8s.io/v1beta3
networking.k8s.io/v1
node.k8s.io/v1
policy/v1
rbac.authorization.k8s.io/v1
scheduling.k8s.io/v1
storage.k8s.io/v1
v1
```

Một số API, như API của group `autoscaling`, tồn tại với nhiều version khác nhau, `v1` và `v2`. Nói chung, bạn có thể làm cho manifest của mình bền vững hơn trong tương lai bằng cách chọn major version cao hơn. Tại thời điểm viết sách, trạng thái deprecation của bất kỳ API nào trong số đó không được đưa vào output của lệnh `api-versions`. Bạn sẽ cần tra cứu trạng thái trong tài liệu Kubernetes.

## Xử lý cảnh báo Deprecation

Hãy minh hoạ tác động của việc sử dụng một API đã bị deprecate. Ví dụ sau giả định rằng bạn đang chạy một Kubernetes cluster có phiên bản từ 1.23 đến 1.25. Ví dụ 13-1 cho thấy một manifest cho Horizontal Pod Autoscaler sử dụng API version beta của group `autoscaling`.

**Ví dụ 13-1. Một định nghĩa Horizontal Pod Autoscaler sử dụng API đã bị deprecate**

```yaml
apiVersion: autoscaling/v2beta2
kind: HorizontalPodAutoscaler
metadata:
  name: php-apache
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: php-apache
  minReplicas: 1
  maxReplicas: 10
```

Việc tạo một object mới từ YAML manifest sẽ không gây ra lỗi. Kubernetes vẫn vui vẻ tạo object, nhưng lệnh sẽ cho bạn biết điều gì sẽ xảy ra với API đó trong một phiên bản Kubernetes tương lai. Như trong output sau, bạn được gợi ý thay thế việc dùng API này bằng `autoscaling/v2`:

```bash
$ kubectl create -f hpa.yaml
Warning: autoscaling/v2beta2 HorizontalPodAutoscaler is deprecated in v1.2
unavailable in v1.26+; use autoscaling/v2 HorizontalPodAutoscaler
```

Ngoài thông báo cảnh báo, bạn cũng có thể muốn xem deprecated API migration guide. Một cách dễ dàng để tìm thông tin về API đã bị deprecate là tìm kiếm nó trong hướng dẫn deprecation. Ví dụ, bạn sẽ tìm thấy đoạn sau về API `autoscaling/v2beta2`:

> *API version `autoscaling/v2beta2` của HorizontalPodAutoscaler không còn được phục vụ kể từ v1.26.*
>
> - *Chuyển đổi các manifest và API client sang dùng API version `autoscaling/v2`, có sẵn từ v1.23.*
> - *Tất cả các object đã được lưu trữ hiện có đều truy cập được thông qua API mới*
>
> —Deprecated API Migration Guide

Tất cả những gì bạn cần làm để manifest của mình bền vững trong tương lai là gán API version mới.

## Xử lý một API đã bị loại bỏ hoặc thay thế

Quản trị viên của một Kubernetes cluster có thể quyết định nhảy nhiều minor version cùng một lúc khi nâng cấp. Có khả năng bạn sẽ không nhận ra rằng một API bạn đang dùng đã bị loại bỏ. Điều quan trọng là phải kiểm tra khả năng tương thích của các object Kubernetes hiện có trước khi nâng cấp cluster production để tránh mọi gián đoạn.

Giả sử bạn đã và đang dùng định nghĩa ClusterRole như trong Ví dụ 13-2. Việc quản lý object này hoạt động tốt với Kubernetes 1.8; tuy nhiên, quản trị viên đã nâng cấp các node của cluster lên tận 1.22.

**Ví dụ 13-2. Một ClusterRole sử dụng API version rbac.authorization.k8s.io/v1beta1**

```yaml
apiVersion: rbac.authorization.k8s.io/v1beta1
kind: ClusterRole
metadata:
  name: pod-reader
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "watch", "list"]
```

Việc thử tạo object từ file manifest ClusterRole sẽ không hiển thị thông báo deprecation. Thay vào đó, `kubectl` sẽ trả về một thông báo lỗi. Kết quả là lệnh đã không tạo được object:

```bash
$ kubectl apply -f clusterrole.yaml
error: resource mapping not found for name: "pod-reader" namespace: "" fro
"clusterrole.yaml": no matches for kind "ClusterRole" in version \
"rbac.authorization.k8s.io/v1beta1"
```

Chỉ nhìn vào thông báo lỗi, bạn sẽ không hiểu rõ tại sao lệnh thất bại. Bạn nên tra cứu deprecated API migration guide. Tìm kiếm API version `rbac.authorization.k8s.io/v1beta1` trên trang này sẽ cho bạn thông tin sau. Giải pháp ở đây là gán API thay thế `rbac.authorization.k8s.io/v1`:

> *API version `rbac.authorization.k8s.io/v1beta1` của ClusterRole, ClusterRoleBinding, Role và RoleBinding không còn được phục vụ kể từ v1.22.*
>
> - *Chuyển đổi các manifest và API client sang dùng API version `rbac.authorization.k8s.io/v1`, có sẵn từ v1.8.*
> - *Tất cả các object đã được lưu trữ hiện có đều truy cập được thông qua các API mới*
> - *Không có thay đổi đáng chú ý*
>
> —Deprecated API Migration Guide

Trong một số điều kiện nhất định, một primitive Kubernetes có thể không cung cấp API thay thế. Như một trường hợp tiêu biểu, tôi muốn nhắc tới primitive PodSecurityPolicy ở đây. Tính năng này đã được thay thế bởi một khái niệm mới nội bộ của Kubernetes, Pod Security Admission. Bạn nên theo dõi release note của các phiên bản Kubernetes sắp tới để nắm được những thay đổi lớn hơn.

## Tóm tắt

Chắc chắn bạn sẽ gặp phải API deprecation khi sử dụng Kubernetes lâu dài. Là một developer, bạn cần biết cách diễn giải các thông báo cảnh báo deprecation. Tài liệu Kubernetes cung cấp tất cả thông tin bạn cần để xác định một API hoặc tính năng thay thế. Bạn nên kiểm thử tất cả YAML manifest hiện có của các object đang được dùng trong các cluster production trước khi nâng cấp node lên phiên bản Kubernetes mới hơn.

## Những điểm cốt yếu cho kỳ thi

**Luôn để sẵn tài liệu về API deprecation**

Kỳ thi nhiều khả năng sẽ đưa cho bạn một object sử dụng API đã bị deprecate. Bạn sẽ cần để sẵn trang tài liệu Deprecated API Migration Guide để xử lý những tình huống như vậy. Trang này mô tả các API đã bị deprecate, bị loại bỏ và bị thay thế, được phân loại theo phiên bản Kubernetes. Hãy dùng chức năng tìm kiếm của trình duyệt để nhanh chóng tìm thông tin liên quan về một API. Các liên kết tham chiếu nhanh ở phía bên phải trang cho phép bạn nhanh chóng chuyển tới một phiên bản Kubernetes cụ thể.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Quản trị viên Kubernetes phụ trách cluster đang lên kế hoạch nâng cấp tất cả node từ Kubernetes 1.8 lên 1.28. Bạn đã định nghĩa nhiều Kubernetes YAML manifest để vận hành một application stack. Quản trị viên đã cung cấp cho bạn một môi trường thử nghiệm Kubernetes 1.28. Hãy đảm bảo rằng tất cả YAML manifest đều tương thích với Kubernetes phiên bản 1.28.

   Di chuyển tới thư mục `app-a/ch13/deprecated` của GitHub repository bmuschko/ckad-study-guide đã được checkout. Xem xét các file `deployment.yaml` và `configmap.yaml` trong thư mục hiện tại.

   Tạo các object từ các YAML manifest. Chỉnh sửa các định nghĩa khi cần thiết.

   Xác minh rằng các object có thể được khởi tạo với Kubernetes 1.28.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm theo playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau bao quát nội dung của chương này:
>
> - Identifying and Replacing a Deprecated API
