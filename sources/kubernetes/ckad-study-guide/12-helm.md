# Chương 12. Helm

Helm là một templating engine và package manager (trình quản lý gói) cho một tập hợp các Kubernetes manifest. Khi chạy, nó thay thế các placeholder trong các file YAML template bằng các giá trị thực tế do người dùng cuối định nghĩa. Sản phẩm được tạo ra bởi file thực thi Helm là một file gọi là *chart*, đóng gói các manifest tạo nên các API resource của một ứng dụng. Bạn có thể upload file chart lên một *chart repository* để các nhóm khác có thể dùng nó triển khai các manifest đã đóng gói. Hệ sinh thái Helm cung cấp rất nhiều chart có thể tái sử dụng cho các trường hợp phổ biến, có thể tìm kiếm trên Artifact Hub (ví dụ, để chạy Grafana hoặc PostgreSQL).

Do Helm có rất nhiều chức năng, chúng ta sẽ chỉ thảo luận những điều cơ bản. Kỳ thi không yêu cầu bạn là chuyên gia Helm; thay vào đó, kỳ thi muốn bạn quen thuộc với quy trình cài đặt các package có sẵn bằng Helm. Việc build và publish chart của riêng bạn nằm ngoài phạm vi kỳ thi. Để biết thông tin chi tiết hơn về Helm, hãy xem tài liệu người dùng. Phiên bản Helm được dùng để mô tả chức năng ở đây là 3.13.0.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau:
>
> - Use the Helm package manager to deploy existing packages (Sử dụng package manager Helm để triển khai các package có sẵn)

## Quản lý một Chart có sẵn

Là một developer, bạn muốn tái sử dụng chức năng có sẵn thay vì tự bỏ công định nghĩa và cấu hình nó. Ví dụ, bạn có thể muốn cài đặt dịch vụ giám sát mã nguồn mở Prometheus trên cluster của mình.

Prometheus đòi hỏi cài đặt nhiều primitive Kubernetes. May mắn là cộng đồng Kubernetes đã cung cấp một Helm chart giúp việc cài đặt và cấu hình mọi thành phần trở nên rất dễ dàng, dưới dạng một Kubernetes operator.

Danh sách sau cho thấy quy trình điển hình để sử dụng và quản lý một Helm chart. Hầu hết các bước này cần dùng file thực thi `helm`:

1. Xác định chart bạn muốn cài đặt
2. Thêm repository chứa chart
3. Cài đặt chart từ repository
4. Kiểm tra các object Kubernetes đã được chart cài đặt
5. Hiển thị danh sách các chart đã cài đặt
6. Nâng cấp (upgrade) một chart đã cài đặt
7. Gỡ cài đặt (uninstall) một chart nếu không còn cần chức năng của nó

Các phần sau sẽ giải thích từng bước.

### Xác định một Chart

Qua nhiều năm, cộng đồng Kubernetes đã xây dựng và publish hàng nghìn Helm chart. Artifact Hub cung cấp khả năng tìm kiếm trên web để khám phá chart theo từ khoá.

Giả sử bạn muốn tìm một chart cài đặt giải pháp Continuous Integration Jenkins. Tất cả những gì bạn cần làm là nhập từ "jenkins" vào ô tìm kiếm và nhấn phím Enter. Hình 12-1 cho thấy danh sách kết quả trên Artifact Hub.

![Hình 12-1. Tìm kiếm chart Jenkins trên Artifact Hub](images/12-helm/fig-01.png)

*Hình 12-1. Tìm kiếm chart Jenkins trên Artifact Hub*

Tại thời điểm viết sách, có 141 kết quả khớp với từ khoá tìm kiếm. Bạn có thể xem chi tiết về chart bằng cách nhấp vào một trong các kết quả tìm kiếm, bao gồm mô tả tổng quan và repository chứa file chart. Ngoài ra, bạn có thể xem các template được đóng gói cùng file chart, cho biết các object sẽ được tạo khi cài đặt và các tuỳ chọn cấu hình của chúng. Hình 12-2 cho thấy trang của chart Jenkins chính thức.

![Hình 12-2. Chi tiết chart Jenkins](images/12-helm/fig-02.png)

*Hình 12-2. Chi tiết chart Jenkins*

Bạn không thể cài đặt chart trực tiếp từ Artifact Hub. Bạn phải cài đặt nó từ repository đang lưu trữ file chart.

### Thêm một Chart Repository

Phần mô tả chart có thể đề cập tới repository lưu trữ file chart. Ngoài ra, bạn có thể nhấp vào nút "Install" để hiển thị thông tin repository và lệnh để thêm nó. Hình 12-3 cho thấy cửa sổ pop-up xuất hiện sau khi nhấp vào nút "Install".

Mặc định, một bản cài đặt Helm không định nghĩa repository bên ngoài nào. Lệnh sau cho thấy cách liệt kê mọi repository đã đăng ký. Chưa có repository nào được đăng ký:

```bash
$ helm repo list
Error: no repositories to show
```

![Hình 12-3. Hướng dẫn cài đặt chart Jenkins](images/12-helm/fig-03.png)

*Hình 12-3. Hướng dẫn cài đặt chart Jenkins*

Như bạn thấy trong ảnh chụp màn hình, file chart nằm trong repository có URL *https://charts.jenkins.io*. Chúng ta sẽ cần thêm repository này. Đây là thao tác chỉ cần làm một lần. Bạn có thể cài đặt các chart khác từ repository đó, hoặc cập nhật một chart có nguồn gốc từ repository đó bằng các lệnh mà chúng ta sẽ thảo luận ở phần sau.

Bạn cần cung cấp một tên cho repository khi đăng ký. Hãy đặt tên repository càng mô tả rõ càng tốt. Lệnh sau đăng ký repository với tên `jenkinsci`:

```bash
$ helm repo add jenkinsci https://charts.jenkins.io/
"jenkinsci" has been added to your repositories
```

Giờ đây, liệt kê các repository sẽ cho thấy ánh xạ giữa tên và URL:

```bash
$ helm repo list
NAME        URL
jenkinsci   https://charts.jenkins.io/
```

Bạn đã thêm vĩnh viễn repository vào bản cài đặt Helm.

### Tìm kiếm Chart trong một Repository

Cửa sổ pop-up "Install" đã cung cấp sẵn lệnh để cài đặt chart. Bạn cũng có thể tìm kiếm các chart có sẵn trong repository trong trường hợp bạn không biết tên hoặc phiên bản mới nhất của chúng. Thêm flag `--versions` để liệt kê tất cả các phiên bản có sẵn:

```bash
$ helm search repo jenkinsci
NAME                        CHART VERSION      APP VERSION        DESCRIPTION
jenkinsci/jenkins           4.6.5              2.414.2            ...
```

Phiên bản mới nhất hiện có là 4.6.5. Kết quả này có thể khác khi bạn chạy lệnh trên máy của mình, vì dự án Jenkins có thể đã phát hành phiên bản mới hơn.

### Cài đặt một Chart

Giả sử phiên bản mới nhất của Helm chart chứa một lỗ hổng bảo mật. Vì vậy, chúng ta quyết định cài đặt chart Jenkins với phiên bản trước đó, 4.6.4. Bạn cần gán một tên để có thể nhận diện một chart đã cài đặt. Tên chúng ta sẽ dùng ở đây là `my-jenkins`:

```bash
$ helm install my-jenkins jenkinsci/jenkins --version 4.6.4
NAME: my-jenkins
LAST DEPLOYED: Thu Sep 28 09:47:21 2023
NAMESPACE: default
STATUS: deployed
REVISION: 1
NOTES:
...
```

Chart đã tự động tạo các object Kubernetes trong namespace `default`. Bạn có thể dùng lệnh sau để khám phá các loại resource quan trọng nhất:

```bash
$ kubectl get all
NAME                      READY        STATUS           RESTARTS        AGE
pod/my-jenkins-0          2/2          Running          0               12m

NAME                                   TYPE                    CLUSTER-IP       EXTERNAL-IP   ..
service/my-jenkins                     ClusterIP               10.99.166.189    <none>        ..
service/my-jenkins-agent               ClusterIP               10.110.246.141   <none>        ..


NAME                                        READY         AGE
statefulset.apps/my-jenkins                 1/1           12m
```

Chart đã được cài đặt với các tuỳ chọn cấu hình mặc định. Bạn có thể xem các giá trị mặc định đó bằng cách nhấp vào nút "Default Values" trên trang chart, như minh hoạ trong Hình 12-4.

![Hình 12-4. Các giá trị mặc định của chart Jenkins](images/12-helm/fig-04.png)

*Hình 12-4. Các giá trị mặc định của chart Jenkins*

Bạn cũng có thể khám phá các tuỳ chọn cấu hình đó bằng lệnh sau. Output dưới đây chỉ hiển thị một phần các giá trị, đó là username của admin và mật khẩu của nó, được biểu diễn bởi `controller.adminUser` và `controller.adminPassword`:

```bash
$ helm show values jenkinsci/jenkins
...
controller:
  # When enabling LDAP or another non-Jenkins identity source, the built-i
  # admin account will no longer exist.
  # If you disable the non-Jenkins identity store and instead use the Jenk
  # internal one,
  # you should revert controller.adminUser to your preferred admin user:
  adminUser: "admin"
  # adminPassword: <defaults to random>
...
```

Bạn có thể tuỳ chỉnh bất kỳ giá trị cấu hình nào khi cài đặt chart. Để truyền dữ liệu cấu hình trong quá trình cài đặt, hãy dùng một trong các flag sau:

- `--values`: Chỉ định các giá trị ghi đè (override) dưới dạng đường dẫn tới một file YAML manifest.
- `--set`: Chỉ định các giá trị ghi đè trực tiếp từ dòng lệnh.

Để biết thêm thông tin, hãy xem mục "Customizing the Chart Before Installing" trong tài liệu Helm.

Bạn có thể quyết định cài đặt chart vào một namespace tuỳ chỉnh. Dùng flag `-n` để cung cấp tên của một namespace đã tồn tại. Thêm flag `--create-namespace` để tự động tạo namespace nếu nó chưa tồn tại.

Lệnh sau cho thấy cách tuỳ chỉnh một số giá trị và namespace được dùng trong quá trình cài đặt:

```bash
$ helm install my-jenkins jenkinsci/jenkins --version 4.6.4 \
--set controller.adminUser=boss --set controller.adminPassword=password \
-n jenkins --create-namespace
```

Ở đây chúng ta đã đặt cụ thể username và mật khẩu cho người dùng admin. Helm đã tạo các object do chart kiểm soát vào namespace `jenkins`.

### Liệt kê các Chart đã cài đặt

Chart có thể nằm trong namespace `default` hoặc một namespace tuỳ chỉnh. Bạn có thể xem danh sách các chart đã cài đặt bằng lệnh `helm list`. Nếu bạn không biết chart nằm ở namespace nào, chỉ cần thêm flag `--all-namespaces` vào lệnh:

```bash
$ helm list --all-namespaces
NAME         NAMESPACE   REVISION               UPDATED           STATUS     CHART
my-jenkins   default     1                      2023-09-28...     deployed   jenkins-4.6
```

Output của lệnh bao gồm cột `NAMESPACE`, cho biết namespace mà một chart cụ thể sử dụng. Tương tự cách dùng `kubectl`, lệnh `helm list` cung cấp option `-n` để chỉ rõ một namespace. Nếu không cung cấp flag nào cho lệnh, kết quả trả về sẽ là của namespace `default`.

### Nâng cấp một Chart đã cài đặt

Nâng cấp một chart đã cài đặt thường có nghĩa là chuyển sang một phiên bản chart mới. Bạn có thể kiểm tra các phiên bản mới có trong repository bằng cách chạy lệnh này:

```bash
$ helm repo update
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "jenkinsci" chart repository
Update Complete. ⎈Happy Helming!⎈
```

Nếu bạn muốn nâng cấp bản cài đặt chart hiện có lên một phiên bản chart mới hơn thì sao? Hãy chạy lệnh sau để nâng cấp chart lên phiên bản cụ thể đó với cấu hình mặc định:

```bash
$ helm upgrade my-jenkins jenkinsci/jenkins --version 4.6.5
Release "my-jenkins" has been upgraded. Happy Helming!
...
```

Giống như lệnh `install`, bạn sẽ phải cung cấp các giá trị cấu hình tuỳ chỉnh nếu muốn điều chỉnh hành vi runtime của chart khi nâng cấp.

### Gỡ cài đặt một Chart

Đôi khi bạn không còn cần chạy một chart nữa. Lệnh gỡ cài đặt một chart rất đơn giản, như minh hoạ dưới đây. Nó sẽ xoá mọi object do chart kiểm soát. Đừng quên cung cấp flag `-n` nếu trước đó bạn đã cài đặt chart vào một namespace khác `default`:

```bash
$ helm uninstall my-jenkins
release "my-jenkins" uninstalled
```

Việc thực thi lệnh có thể mất tới 30 giây, vì Kubernetes cần chờ thời gian grace period của workload kết thúc.

## Tóm tắt

Helm đã phát triển để trở thành công cụ de facto (tiêu chuẩn thực tế) cho việc triển khai các application stack lên Kubernetes. Sản phẩm chứa các file manifest, các giá trị cấu hình mặc định và metadata được gọi là chart. Một nhóm hoặc một cá nhân có thể publish chart lên một chart repository. Người dùng có thể khám phá một chart đã publish thông qua giao diện người dùng Artifact Hub và cài đặt nó vào một Kubernetes cluster.

Một trong những quy trình làm việc chính của developer khi dùng Helm bao gồm tìm kiếm, cài đặt và nâng cấp một chart với một phiên bản cụ thể. Bạn bắt đầu bằng cách đăng ký repository chứa các file chart mà bạn muốn sử dụng. Lệnh `helm install` tải file chart xuống và lưu nó vào cache cục bộ. Nó cũng tạo các object Kubernetes được mô tả bởi chart.

Quá trình cài đặt có thể cấu hình được. Developer có thể cung cấp các giá trị ghi đè cho những giá trị cấu hình có thể tuỳ chỉnh. Lệnh `helm upgrade` cho phép bạn nâng cấp phiên bản của một chart đã được cài đặt. Để gỡ cài đặt một chart và xoá mọi object Kubernetes do chart quản lý, hãy chạy lệnh `helm uninstall`.

## Những điểm cốt yếu cho kỳ thi

**Giả định rằng file thực thi Helm đã được cài đặt sẵn**

Đáng tiếc là phần FAQ của kỳ thi không đề cập chi tiết nào về file thực thi Helm hay phiên bản Helm sẽ được dùng. Có thể giả định một cách hợp lý rằng nó sẽ được cài đặt sẵn cho bạn, và do đó bạn không cần ghi nhớ hướng dẫn cài đặt. Bạn sẽ có thể duyệt các trang tài liệu Helm.

**Làm quen với Artifact Hub**

Artifact Hub cung cấp giao diện web cho các Helm chart. Bạn nên khám phá khả năng tìm kiếm và các chi tiết được cung cấp bởi từng chart, cụ thể hơn là repository chứa file chart và các giá trị có thể cấu hình của nó. Trong kỳ thi, có lẽ bạn sẽ không được yêu cầu truy cập Artifact Hub vì URL của nó không nằm trong danh sách các trang tài liệu được phép. Bạn có thể giả định rằng câu hỏi thi sẽ cung cấp cho bạn URL của repository.

**Thực hành các lệnh cần thiết để sử dụng Helm chart có sẵn**

Kỳ thi không yêu cầu bạn build và publish file chart của riêng mình. Tất cả những gì bạn cần hiểu là cách sử dụng một chart có sẵn. Bạn cần quen thuộc với lệnh `helm repo add` để đăng ký một repository, lệnh `helm search repo` để tìm các phiên bản chart có sẵn, và lệnh `helm install` để cài đặt một chart. Bạn nên có hiểu biết cơ bản về quy trình nâng cấp một Helm chart đã cài đặt bằng lệnh `helm upgrade`.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Trong bài tập này, bạn sẽ dùng Helm để cài đặt các object Kubernetes cần thiết cho giải pháp giám sát mã nguồn mở Prometheus. Cách dễ nhất để cài đặt Prometheus trên Kubernetes là nhờ Helm chart prometheus-operator.

   Bạn có thể tìm kiếm `kube-prometheus-stack` trên Artifact Hub. Hãy thêm repository vào danh sách các repository mà Helm biết và truy cập được, với tên `prometheus-community`.

   Cập nhật thông tin mới nhất về các chart từ chart repository tương ứng.

   Chạy lệnh Helm để liệt kê các Helm chart có sẵn và phiên bản của chúng. Xác định phiên bản chart mới nhất của `kube-prometheus-stack`.

   Cài đặt chart `kube-prometheus-stack`. Liệt kê Helm chart đã cài đặt.

   Liệt kê Service tên `prometheus-operated` được tạo bởi Helm chart. Object này nằm trong namespace `default`.

   Dùng lệnh `kubectl port-forward` để chuyển tiếp port cục bộ 8080 tới port 9090 của Service. Mở trình duyệt và hiển thị dashboard của Prometheus.

   Dừng port forwarding và gỡ cài đặt Helm chart.

> **Luyện thi tương tác**
>
> Hãy luyện tập thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD bằng cách làm theo playlist các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau bao quát nội dung của chương này:
>
> - Installing an Existing Helm Chart from the Central Chart Repository
> - Implementing, Packaging, and Installing a Custom Helm Chart
