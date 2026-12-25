# Chương 15. Continuous delivery và GitOps

Chương này gồm các nội dung

- Hiểu continuous delivery và quản lý release
- Cấu hình Spring Boot cho production bằng Kustomize
- Deploy lên production với GitOps và Kubernetes

Qua từng chương, chúng ta đã tìm hiểu các pattern, nguyên tắc và best practice để làm việc với ứng dụng cloud native, và đã xây dựng một hệ thống hiệu sách bằng Spring Boot và Kubernetes. Giờ là lúc deploy Polar Bookshop lên production.

Tôi mong rằng bạn đã có các project của hệ thống Polar Bookshop trong những Git repository riêng trên GitHub. Nếu bạn chưa làm theo các chương trước, bạn có thể tham khảo thư mục Chapter15/15-begin trong mã nguồn đi kèm sách và dùng nó làm nền để tạo các repository đó.

Chương này sẽ hướng dẫn bạn qua một số khía cạnh cuối cùng của việc chuẩn bị ứng dụng cho production. Trước hết tôi sẽ bàn về các chiến lược đánh version cho release candidate và cách thiết kế acceptance stage của deployment pipeline. Sau đó bạn sẽ thấy cách cấu hình ứng dụng Spring Boot cho production và deploy chúng lên một Kubernetes cluster trên public cloud. Tiếp theo, tôi sẽ chỉ cho bạn cách hoàn thiện deployment pipeline bằng việc hiện thực production stage. Cuối cùng, bạn sẽ dùng Argo CD để hiện thực continuous deployment dựa trên các nguyên tắc GitOps.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter15/15-begin và Chapter15/15-end, chứa trạng thái ban đầu và trạng thái cuối của project (**https://github.com/ThomasVitale/cloud-native-spring-in-action**).

### 15.1 Deployment pipeline: Acceptance stage

Continuous delivery là một trong những thực hành nền tảng mà chúng ta đã xác định là có thể hỗ trợ trên hành trình đạt các mục tiêu cloud native: tốc độ, resilience, khả năng scale và tối ưu chi phí. Đó là một cách tiếp cận toàn diện để bàn giao phần mềm chất lượng cao một cách nhanh chóng, tin cậy và an toàn. Ý tưởng chính của continuous delivery là ứng dụng luôn ở trạng thái có thể release. Pattern chủ đạo để áp dụng continuous delivery là deployment pipeline, đi từ code commit đến phần mềm có thể release. Nó nên được tự động hóa nhiều nhất có thể và là con đường duy nhất lên production.

Chương 3 đã giải thích rằng một deployment pipeline có thể gồm ba stage chính: commit stage, acceptance stage và production stage. Xuyên suốt cuốn sách, chúng ta đã tự động hóa commit stage dưới dạng một workflow trong GitHub Actions. Sau khi lập trình viên commit code mới lên mainline, stage này trải qua build, unit test, integration test, static code analysis và đóng gói. Cuối stage, một artifact ứng dụng thực thi được publish lên artifact repository. Đó là một *release candidate*.

Phần này sẽ trình bày cách đánh version cho release candidate phục vụ continuous delivery. Sau đó bạn sẽ tìm hiểu thêm về acceptance stage, mục đích và kết quả của nó. Cuối cùng, tôi sẽ chỉ cách hiện thực một workflow tối giản trong GitHub Actions cho acceptance stage. Kết thúc stage này, release candidate sẽ sẵn sàng để deploy lên production.

#### 15.1.1 Đánh version release candidate cho continuous delivery

Đầu ra của commit stage trong deployment pipeline là một release candidate. Đó là artifact có thể deploy của một ứng dụng. Trong trường hợp của chúng ta, nó là một container image. Tất cả các bước tiếp theo trong pipeline sẽ đánh giá chất lượng của container image đó qua nhiều loại test khác nhau. Nếu không phát hiện vấn đề gì, release candidate cuối cùng sẽ được deploy lên production và release đến người dùng.

Release candidate được lưu trong artifact repository. Nếu là file JAR, nó sẽ được lưu trong Maven repository. Trong trường hợp của chúng ta, nó là container image và sẽ được lưu trong container registry. Cụ thể, ta sẽ dùng GitHub Container Registry.

Mỗi release candidate phải được định danh duy nhất. Cho đến nay, chúng ta đã dùng ngầm tag `latest` cho mọi version của container image. Chúng ta cũng bỏ qua version `0.0.1-SNAPSHOT` mà Gradle cấu hình mặc định trong mỗi project Spring Boot. Vậy nên đánh version cho release candidate như thế nào?

Một chiến lược phổ biến là *semantic versioning* ([**https://semver.org**](https://semver.org/)). Nó gồm các định danh theo dạng `<major>.<minor>.<patch>`. Bạn cũng có thể tùy chọn thêm một dấu gạch nối ở cuối, theo sau là một chuỗi, để đánh dấu bản pre-release. Theo mặc định, một project Spring Boot sinh ra từ Spring Initializr ([**https://start.spring.io**](https://start.spring.io/)) được khởi tạo với version `0.0.1-SNAPSHOT`, định danh một bản snapshot release. Một biến thể của chiến lược này là *calendar versioning* ([**https://calver.org**](https://calver.org/)), kết hợp các khái niệm của semantic versioning với ngày giờ.

Cả hai chiến lược này được dùng rộng rãi cho các dự án open source và phần mềm phát hành cho khách hàng dưới dạng sản phẩm, vì chúng ngầm cung cấp thông tin về nội dung của bản release mới. Chẳng hạn, ta kỳ vọng một major version mới có chức năng mới và những thay đổi API không tương thích với major version trước. Ngược lại, ta kỳ vọng một patch có phạm vi hạn chế và đảm bảo backward compatibility.

> **Lưu ý**
>
> Nếu bạn đang làm những dự án phần mềm mà semantic versioning là hợp lý, tôi khuyên bạn xem qua JReleaser, một công cụ tự động hóa release. “Mục tiêu của nó là đơn giản hóa việc tạo release và publish artifact lên nhiều package manager, đồng thời cung cấp các tùy chọn tùy biến” ([**https://jreleaser.org**](https://jreleaser.org/)).

Semantic versioning sẽ đòi hỏi một bước thủ công nào đó để gán số version dựa trên nội dung của release artifact: Nó có breaking change không? Nó chỉ chứa bản sửa lỗi? Khi đã có một con số, ta vẫn không biết rõ release artifact mới gồm những gì, nên cần dùng Git tag và định nghĩa ánh xạ giữa định danh Git commit và số version.

Mọi thứ còn khó hơn với các artifact snapshot. Lấy một project Spring Boot làm ví dụ. Theo mặc định, ta bắt đầu với version `0.0.1-SNAPSHOT`. Cho đến khi sẵn sàng chốt bản release `0.0.1`, mỗi lần ta push thay đổi mới lên nhánh main, commit stage sẽ được kích hoạt và một release candidate mới được publish với số `0.0.1-SNAPSHOT`. Mọi release candidate sẽ có cùng một số cho đến khi version `0.0.1` được release. Cách này không đảm bảo truy vết được thay đổi. Release candidate `0.0.1-SNAPSHOT` bao gồm những commit nào? Ta không thể biết. Hơn nữa, nó cũng kém tin cậy giống như khi dùng `latest`. Mỗi lần lấy artifact về, nó có thể khác với lần trước.

Với continuous delivery, dùng cách tiếp cận như semantic versioning không phải là lý tưởng để định danh duy nhất các release candidate. Khi tuân theo các nguyên tắc continuous integration, mỗi ngày ta sẽ build ra nhiều release candidate. Và release candidate nào cũng có khả năng được đưa lên production. Liệu ta có phải cập nhật semantic version cho từng code commit mới, với cách làm khác nhau tùy nội dung của nó (major, minor, patch)? Con đường từ code commit đến production nên được tự động hóa nhiều nhất có thể, cố gắng loại bỏ can thiệp thủ công. Nếu theo continuous deployment, ngay cả việc đưa lên production cũng diễn ra tự động. Vậy nên làm gì?

Một giải pháp là dùng Git commit hash để đánh version cho release candidate: cách này tự động, truy vết được, tin cậy, và bạn không cần Git tag. Bạn có thể dùng nguyên commit hash (ví dụ `486105e261cb346b87920aaa4ea6dce6eebd6223`) hoặc dùng nó làm cơ sở để sinh một con số thân thiện hơn với con người. Chẳng hạn, bạn có thể thêm tiền tố là timestamp hoặc một số thứ tự tăng dần, nhằm có thể biết release candidate nào mới nhất (ví dụ `20220731210356-486105e261cb346b87920aaa4ea6dce6eebd6223`).

Tuy vậy, semantic versioning và các chiến lược tương tự vẫn có chỗ đứng trong continuous delivery. Chúng có thể được dùng làm *tên hiển thị* bên cạnh định danh duy nhất, như Dave Farley đề xuất trong cuốn *Continuous Delivery Pipelines* (2021). Đó là cách cung cấp cho người dùng thông tin về release candidate mà vẫn tận dụng được lợi ích của continuous delivery.

Với Polar Bookshop, chúng ta sẽ áp dụng một giải pháp đơn giản là dùng trực tiếp Git commit hash để định danh release candidate. Do đó, ta sẽ bỏ qua số version cấu hình trong project Gradle (số này có thể được dùng làm tên version hiển thị). Ví dụ, một release candidate của Catalog Service sẽ là `ghcr.io/<your_github_username>/catalog-service:<commit-hash>`.

Giờ đã có chiến lược, hãy xem cách hiện thực nó cho Catalog Service. Vào project Catalog Service (catalog-service) và mở file commit-stage.yml trong thư mục .github/workflows. Trước đây ta đã định nghĩa một biến môi trường `VERSION` để giữ định danh duy nhất của release candidate. Hiện tại nó được đặt cố định là `latest`. Hãy thay bằng `${{ github.sha }}`, giá trị này sẽ được GitHub Actions resolve động thành Git commit hash hiện tại. Cho tiện, ta cũng sẽ thêm tag `latest` cho release candidate mới nhất, hữu ích cho các tình huống phát triển ở máy local.

**Listing 15.1 Dùng Git commit hash để đánh version release candidate**

```yaml
name: Commit Stage
on: push

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: polarbookshop/catalog-service
  VERSION: ${{ github.sha }}

build:
  name: Build and Test
  ...

package:
  name: Package and Publish
  ...
  steps:
    ...
    - name: Publish container image  ❶
      run: docker push \
             ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ env.VERSION }}
    - name: Publish container image (latest)  ❷
      run: |
        docker tag \
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ env.VERSION }} \
          ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:latest
        docker push ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:latest
```

❶ Publish một release candidate có version bằng Git commit hash

❷ Thêm tag “latest” cho release candidate mới nhất

Sau khi cập nhật workflow, hãy commit thay đổi và push lên GitHub. Việc đó sẽ kích hoạt commit stage workflow (hình 15.1). Kết quả là một container image được publish lên GitHub Container Registry, đánh version bằng Git commit hash hiện tại và có thêm tag `latest`.

![Hình 15.1. Commit stage đi từ code commit đến release candidate được publish lên artifact repository.](images/15-continuous-delivery-and-gitops/fig-01.png)

*Hình 15.1. Commit stage đi từ code commit đến release candidate được publish lên artifact repository.*

Khi pipeline chạy thành công, bạn sẽ thấy container image vừa publish ở trang chính của repository `catalog-service` trên GitHub. Trong thanh bên, bạn sẽ thấy mục Packages có phần tử “catalog-service”. Bấm vào đó, bạn sẽ được chuyển đến container repository của Catalog Service (hình 15.2). Khi dùng GitHub Container Registry, container image được lưu ngay cạnh mã nguồn, rất tiện.

![Hình 15.2. Trong trường hợp của chúng ta, release candidate là các container image được publish lên GitHub Container Registry.](images/15-continuous-delivery-and-gitops/fig-02.png)

*Hình 15.2. Trong trường hợp của chúng ta, release candidate là các container image được publish lên GitHub Container Registry.*

Lúc này, container image (release candidate của chúng ta) đã được định danh duy nhất và sẵn sàng đi qua acceptance stage. Đó là chủ đề của phần tiếp theo.

#### 15.1.2 Hiểu acceptance stage của deployment pipeline

Acceptance stage của deployment pipeline được kích hoạt mỗi khi một release candidate mới được publish lên artifact repository ở cuối commit stage. Nó bao gồm việc deploy ứng dụng vào một môi trường giống production và chạy thêm các test để tăng độ tin cậy vào khả năng release. Các test chạy trong acceptance stage thường chậm, nhưng ta nên cố giữ thời gian thực thi của toàn bộ deployment pipeline dưới một giờ.

Ở Chương 3, bạn đã biết cách phân loại software test của *Agile Testing Quadrants* (hình 15.3). Các quadrant phân loại test dựa trên việc chúng hướng về công nghệ hay nghiệp vụ, và chúng hỗ trợ team phát triển hay được dùng để phê bình dự án.

![Hình 15.3. Agile Testing Quadrants là một hệ phân loại hữu ích để lập kế hoạch cho chiến lược test phần mềm.](images/15-continuous-delivery-and-gitops/fig-03.png)

*Hình 15.3. Agile Testing Quadrants là một hệ phân loại hữu ích để lập kế hoạch cho chiến lược test phần mềm.*

Trong commit stage, ta chủ yếu tập trung vào quadrant thứ nhất, gồm unit test và integration test. Đó là các test hướng công nghệ hỗ trợ team, đảm bảo họ xây dựng *phần mềm đúng cách*. Mặt khác, acceptance stage tập trung vào quadrant thứ hai và thứ tư, đồng thời cố loại bỏ nhu cầu regression test thủ công. Stage này gồm các acceptance test chức năng và phi chức năng.

*Functional acceptance test* là các test hướng nghiệp vụ hỗ trợ team phát triển, đảm bảo họ đang xây dựng *đúng phần mềm*. Chúng đứng ở góc nhìn người dùng và thường được hiện thực bằng *executable specification* dùng một ngôn ngữ đặc thù miền (DSL) cấp cao, sau đó được dịch sang ngôn ngữ lập trình cấp thấp hơn. Ví dụ, bạn có thể dùng Cucumber ([**https://cucumber.io**](https://cucumber.io/)) để viết các kịch bản như “duyệt danh mục sách” hay “đặt mua sách” bằng văn bản thuần thân thiện với con người. Các kịch bản đó sau đó có thể được thực thi và kiểm chứng bằng một ngôn ngữ lập trình như Java.

Trong acceptance stage, ta cũng có thể kiểm chứng các *thuộc tính chất lượng* của release candidate qua *non-functional acceptance test*. Ví dụ, ta có thể chạy performance test và load test bằng công cụ như Gatling ([**https://gatling.io**](https://gatling.io/)), security test và compliance test, cũng như resilience test. Trong trường hợp cuối, ta có thể áp dụng *chaos engineering*, một kỷ luật được Netflix làm cho phổ biến, gồm việc khiến một số phần của hệ thống hỏng để kiểm chứng phần còn lại phản ứng ra sao và hệ thống resilient đến mức nào trước lỗi. Với ứng dụng Java, bạn có thể xem Chaos Monkey for Spring Boot (**https://codecentric.github.io/chaos-monkey-spring-boot**).

> **Lưu ý**
>
> Còn quadrant thứ ba thì sao? Theo các nguyên tắc continuous delivery, chúng ta cố không đưa test thủ công vào deployment pipeline. Dù vậy, ta thường vẫn cần chúng. Chúng đặc biệt quan trọng với các sản phẩm phần mềm hướng đến người dùng cuối như ứng dụng web và mobile. Vì thế, ta chạy chúng bên lề dưới dạng *exploratory testing* và *usability testing*, để tester được tự do hơn và ít bị ràng buộc bởi nhịp độ, thời điểm mà continuous integration và deployment pipeline đòi hỏi.

Một đặc điểm thiết yếu của acceptance stage là mọi test đều chạy trên môi trường giống production để đảm bảo độ tin cậy tốt nhất. Việc deploy sẽ theo đúng quy trình và script như production và có thể được kiểm tra bằng các system test chuyên biệt (quadrant thứ nhất).

Nếu một release candidate vượt qua mọi test trong acceptance stage, nghĩa là nó ở trạng thái *releasable* và có thể được bàn giao, deploy lên production. Hình 15.4 minh họa đầu vào và đầu ra của commit stage và acceptance stage trong một deployment pipeline.

![Hình 15.4. Commit stage đi từ code commit đến release candidate, sau đó đi qua acceptance stage. Nếu vượt qua mọi test, nó sẵn sàng cho production.](images/15-continuous-delivery-and-gitops/fig-04.png)

*Hình 15.4. Commit stage đi từ code commit đến release candidate, sau đó đi qua acceptance stage. Nếu vượt qua mọi test, nó sẵn sàng cho production.*

#### 15.1.3 Hiện thực acceptance stage bằng GitHub Actions

Trong phần này, bạn sẽ thấy cách hiện thực bộ khung của một workflow cho acceptance stage bằng GitHub Actions. Xuyên suốt cuốn sách, chúng ta tập trung vào unit test và integration test, vốn chạy trong commit stage. Với acceptance stage, ta cần viết các acceptance test chức năng và phi chức năng. Việc đó nằm ngoài phạm vi cuốn sách, nhưng tôi vẫn muốn chỉ cho bạn một số nguyên tắc thiết kế workflow, lấy Catalog Service làm ví dụ.

Mở project Catalog Service (catalog-service) và tạo file mới acceptance-stage.yml trong thư mục .github/workflows. Acceptance stage được kích hoạt mỗi khi một release candidate mới được publish lên artifact repository. Một cách định nghĩa trigger như vậy là lắng nghe các event mà GitHub publish mỗi khi commit stage workflow chạy xong.

**Listing 15.2 Kích hoạt acceptance stage sau khi commit stage hoàn tất**

```yaml
name: Acceptance Stage  ❶
on:
  workflow_run:  ❷
    workflows: ['Commit Stage']
    types: [completed]
    branches: main  ❸
```

❶ Tên của workflow

❷ Workflow này được kích hoạt khi workflow Commit Stage chạy xong.

❸ Workflow này chỉ chạy trên nhánh main.

Tuy nhiên, như vậy chưa đủ. Theo các nguyên tắc continuous integration, lập trình viên commit thường xuyên trong ngày và liên tục kích hoạt commit stage. Vì commit stage nhanh hơn nhiều so với acceptance stage, ta có nguy cơ tạo ra nút thắt cổ chai. Khi một lần chạy acceptance stage hoàn tất, ta không quan tâm đến việc kiểm chứng tất cả release candidate đã xếp hàng trong lúc đó. Ta chỉ quan tâm đến cái mới nhất, nên có thể bỏ những cái còn lại. GitHub Actions cung cấp cơ chế xử lý tình huống này qua concurrency control.

**Listing 15.3 Cấu hình concurrency cho việc thực thi workflow**

```yaml
name: Acceptance Stage
on:
  workflow_run:
    workflows: ['Commit Stage']
    types: [completed]
    branches: main
concurrency: acceptance  ❶
```

❶ Đảm bảo mỗi lúc chỉ có một workflow chạy

Tiếp theo, bạn sẽ định nghĩa một số job chạy song song trên môi trường giống production, thực hiện các acceptance test chức năng và phi chức năng. Trong ví dụ này, ta chỉ in ra một thông điệp, vì chưa hiện thực các autotest cho stage này.

**Listing 15.4 Chạy acceptance test chức năng và phi chức năng**

```yaml
name: Acceptance Stage
on:
  workflow_run:
    workflows: ['Commit Stage']
    types: [completed]
    branches: main
concurrency: acceptance

jobs:
  functional:  ❶
    name: Functional Acceptance Tests
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    runs-on: ubuntu-22.04
    steps:
      - run: echo "Running functional acceptance tests"
  performance:  ❶
    name: Performance Tests
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    runs-on: ubuntu-22.04
    steps:
      - run: echo "Running performance tests"
  security:  ❶
    name: Security Tests
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    runs-on: ubuntu-22.04
    steps:
      - run: echo "Running security tests"
```

❶ Job chỉ chạy nếu commit stage hoàn tất thành công.

> **Lưu ý**
>
> Các acceptance test có thể chạy trên môi trường staging gần giống production. Ứng dụng có thể được deploy bằng staging overlay mà chúng ta đã cấu hình ở chương trước.

Lúc này, hãy push thay đổi lên repository GitHub `catalog-service`, và xem GitHub trước tiên chạy commit stage workflow (được kích hoạt bởi code commit của bạn) rồi đến acceptance stage workflow (được kích hoạt khi commit stage workflow hoàn tất thành công). Hình 15.5 cho thấy kết quả chạy acceptance stage workflow.

![Hình 15.5. Commit stage đi từ code commit đến release candidate, sau đó đi qua acceptance stage. Nếu vượt qua mọi test, nó sẵn sàng cho production.](images/15-continuous-delivery-and-gitops/fig-05.png)

*Hình 15.5. Commit stage đi từ code commit đến release candidate, sau đó đi qua acceptance stage. Nếu vượt qua mọi test, nó sẵn sàng cho production.*

Polar Labs

Đã đến lúc áp dụng những gì bạn học trong phần này cho Edge Service, Dispatcher Service và Order Service.

1. Cập nhật commit stage workflow để mỗi release candidate được định danh duy nhất.
2. Push thay đổi lên GitHub, đảm bảo workflow hoàn tất thành công, và kiểm tra rằng có một container image được publish lên GitHub Container Registry.
3. Tạo acceptance stage workflow, push thay đổi lên GitHub, và xác nhận rằng nó được kích hoạt đúng khi commit stage workflow hoàn tất.

Trong repository mã nguồn đi kèm sách, bạn có thể xem kết quả cuối cùng trong thư mục Chapter15/15-end ([**https://github.com/ThomasVitale/cloud-native-spring -in-action**](https://github.com/ThomasVitale/cloud-native-spring-in-action)).

Deploy lên production cần sự kết hợp giữa một release candidate và cấu hình của nó. Giờ ta đã xác nhận release candidate sẵn sàng cho production, đã đến lúc tùy biến cấu hình của nó.

### 15.2 Cấu hình Spring Boot cho production

Chúng ta đang ngày càng gần đến việc deploy ứng dụng cloud native lên Kubernetes cluster ở production. Cho đến nay ta làm việc với cluster local bằng minikube. Giờ ta cần một Kubernetes cluster đầy đủ cho môi trường production. Trước khi đọc tiếp phần này, hãy làm theo hướng dẫn trong phụ lục B (các mục B.1 đến B.6) để khởi tạo một Kubernetes cluster trên public cloud DigitalOcean. Bạn cũng sẽ tìm thấy một số mẹo nếu muốn dùng nhà cung cấp cloud khác.

Khi đã có một Kubernetes cluster chạy trên cloud, bạn có thể đọc tiếp phần này, trình bày cấu hình bổ sung mà chúng ta cần cung cấp cho các ứng dụng Spring Boot trước khi deploy chúng lên môi trường production.

Ở chương trước, bạn đã biết Kustomize và kỹ thuật overlay để quản lý tùy biến cho các môi trường deployment khác nhau dựa trên một base chung. Bạn cũng đã thử tùy biến deployment của Catalog Service cho môi trường staging. Trong phần này ta sẽ làm điều tương tự cho production. Mở rộng những gì bạn thấy ở Chương 14, tôi sẽ chỉ cách tùy biến volume mount cho ConfigMap và Secret. Bạn cũng sẽ thấy cách cấu hình CPU và bộ nhớ cho container chạy trong Kubernetes, và tìm hiểu thêm cách Paketo Buildpacks quản lý tài nguyên cho Java Virtual Machine (JVM) trong mỗi container.

#### 15.2.1 Định nghĩa configuration overlay cho production

Trước tiên ta cần định nghĩa một overlay mới để tùy biến deployment của Catalog Service cho môi trường production. Như có lẽ bạn còn nhớ từ chương trước, base `Kustomization` của Catalog Service được lưu trong repository `catalog-service`. Các overlay ta giữ trong repository `polar-deployment`.

Hãy tạo một thư mục “production” mới trong kubernetes/applications/ catalog-service (trong repository `polar-deployment`). Ta sẽ dùng nó để lưu mọi tùy biến liên quan đến môi trường production. Bất kỳ base hay overlay nào cũng cần một file kustomization.yml, nên hãy tạo một file cho production overlay. Trong listing sau, nhớ thay `<your_github_username>` bằng username GitHub của bạn viết thường. Ngoài ra, thay `<release_sha>` bằng định danh duy nhất ứng với release candidate mới nhất của Catalog Service. Bạn có thể lấy version đó từ mục Packages ở trang chính của repository GitHub `catalog-service`.

**Listing 15.5 Định nghĩa overlay cho production dựa trên một remote base**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>  ❶
```

❶ Git commit hash (sha) định danh release candidate mới nhất của bạn

> **Lưu ý**
>
> Tôi giả định rằng mọi repository GitHub bạn tạo cho Polar Bookshop đều truy cập công khai được. Nếu không, bạn có thể vào trang của repository cụ thể trên GitHub và vào mục Settings của repository đó. Cuộn xuống cuối trang settings và đặt package thành công khai bằng cách bấm nút Change Visibility.

*TÙY BIẾN BIẾN MÔI TRƯỜNG*

Tùy biến đầu tiên ta áp dụng là một biến môi trường để kích hoạt Spring profile `prod` cho Catalog Service. Theo cách làm như ở chương trước, hãy tạo file patch-env.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production).

**Listing 15.6 Patch để tùy biến biến môi trường trong container**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
spec:
  template:
    spec:
      containers:
        - name: catalog-service
          env:
            - name: SPRING_PROFILES_ACTIVE  ❶
              value: prod
```

❶ Định nghĩa những Spring profile cần kích hoạt

Tiếp theo, ta cần bảo Kustomize áp dụng patch. Trong file kustomization.yml của production overlay cho Catalog Service, liệt kê file patch-env.yml như sau.

**Listing 15.7 Cho Kustomize áp dụng patch cho biến môi trường**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:  ❶
  - patch-env.yml  ❷
```

❶ Phần chứa danh sách patch cần áp dụng, theo chiến lược strategic merge

❷ Patch để tùy biến các biến môi trường truyền vào container Catalog Service

*TÙY BIẾN SECRET VÀ VOLUME*

Ở chương trước, bạn đã biết cách định nghĩa ConfigMap và Secret, và thấy cách mount chúng làm volume vào container Spring Boot. Trong base `Kustomization` ta chưa cấu hình Secret nào, vì đang dựa vào các giá trị mặc định giống lúc phát triển. Ở production, ta cần truyền URL và credential khác để Catalog Service truy cập được database PostgreSQL và Keycloak.

Khi thiết lập môi trường production trên DigitalOcean trước đó, bạn cũng đã tạo một Secret chứa credential truy cập database PostgreSQL (`polar-postgres-catalog-credentials`) và một Secret khác cho Keycloak (`keycloak-issuer-resourceserver-secret`). Giờ ta có thể mount chúng làm volume vào container Catalog Service, tương tự cách làm với ConfigMap ở Chương 14. Ta sẽ làm việc đó trong một patch riêng.

Tạo file patch-volumes.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production) và cấu hình patch như trong listing 15.8. Khi Kustomize áp dụng patch này lên manifest deployment của base, nó sẽ gộp volume ConfigMap định nghĩa trong base với các volume Secret định nghĩa trong patch.

**Listing 15.8 Mount Secret làm volume vào container Catalog Service**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
spec:
  template:
    spec:
      containers:
        - name: catalog-service
          volumeMounts:
            - name: postgres-credentials-volume
              mountPath: /workspace/secrets/postgres  ❶
            - name: keycloak-issuer-resourceserver-secret-volume
              mountPath: /workspace/secrets/keycloak  ❷
      volumes:
        - name: postgres-credentials-volume
          secret:  ❸
            secretName: polar-postgres-catalog-credentials
        - name: keycloak-issuer-resourceserver-secret-volume
          secret:  ❹
            secretName: keycloak-issuer-resourceserver-secret
```

❶ Mount volume chứa Secret có credential PostgreSQL

❷ Mount volume chứa Secret có Keycloak issuer URL

❸ Định nghĩa volume từ Secret chứa credential PostgreSQL

❹ Định nghĩa volume từ Secret chứa Keycloak issuer URL

Sau đó, giống như bạn đã học ở phần trước, ta cần tham chiếu patch trong file kustomization.yml của production overlay.

**Listing 15.9 Cho Kustomize áp dụng patch để mount Secret**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:
  - patch-env.yml
  - patch-volumes.yml  ❶
```

❶ Định nghĩa patch để mount Secret làm volume

Hiện tại, Secret đã được cấu hình để cung cấp cho container, nhưng Spring Boot vẫn chưa biết đến chúng. Ở phần tiếp theo, tôi sẽ chỉ cách bảo Spring Boot nạp các Secret đó dưới dạng config tree.

*TÙY BIẾN CONFIGMAP*

Base `Kustomization` của Catalog Service bảo Kustomize sinh một ConfigMap `catalog-config` từ file application.yml. Như đã học ở chương trước, ta có thể yêu cầu Kustomize thêm một file vào chính ConfigMap đó, là application-prod.yml, file mà ta biết sẽ được ưu tiên hơn file application.yml của base. Đó là cách ta tùy biến cấu hình ứng dụng cho production.

Trước tiên, tạo file application-prod.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production). Ta sẽ dùng file property này để cấu hình một lời chào tùy biến. Ta cũng cần bảo Spring Boot nạp các Secret dưới dạng config tree bằng property `spring.config.import`. Để biết thêm về config tree, xem Chương 14.

**Listing 15.10 Cấu hình riêng cho production của Catalog Service**

```yaml
polar:
  greeting: Welcome to our book catalog from a production Kubernetes environment!
spring:
  config:
    import: configtree:/workspace/secrets/*/  ❶
```

❶ Import cấu hình từ đường dẫn nơi các volume chứa Secret được mount. Nhớ thêm dấu gạch chéo cuối, nếu không việc import sẽ thất bại.

Tiếp theo, ta có thể dựa vào ConfigMap Generator của Kustomize để kết hợp file application-prod.yml (định nghĩa trong production overlay) với file application.yml (định nghĩa trong base `Kustomization`), trong cùng ConfigMap `catalog-config`. Hãy cập nhật file kustomization.yml của production overlay như sau.

**Listing 15.11 Gộp các file property vào cùng một ConfigMap**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:
  - patch-env.yml
  - patch-volumes.yml

configMapGenerator:
  - behavior: merge  ❶
    files:
      - application-prod.yml  ❷
    name: catalog-config  ❸
```

❶ Gộp ConfigMap này với ConfigMap định nghĩa trong base Kustomization

❷ File property bổ sung được thêm vào ConfigMap

❸ Cùng tên ConfigMap đã dùng trong base Kustomization

*TÙY BIẾN TÊN VÀ VERSION CỦA IMAGE*

Bước tiếp theo là cập nhật tên và version của image, theo cùng quy trình ta dùng ở chương trước. Lần này ta có thể dùng số version đúng nghĩa cho container image (release candidate của chúng ta).

Trước tiên, hãy chắc chắn bạn đã cài `kustomize` CLI trên máy. Bạn có thể xem hướng dẫn tại [**https://kustomize.io**](https://kustomize.io/). Nếu dùng macOS hoặc Linux, bạn có thể cài `kustomize` bằng lệnh sau: `brew install kustomize`.

Sau đó mở cửa sổ Terminal, vào production overlay của Catalog Service (kubernetes/applications/catalog-service/production), và chạy lệnh sau để định nghĩa image và version nào sẽ dùng cho container `catalog-service`. Nhớ thay `<your_github_username>` bằng username GitHub của bạn viết thường. Ngoài ra, thay `<sha>` bằng định danh duy nhất ứng với release candidate mới nhất của Catalog Service. Bạn có thể lấy version đó từ mục Packages ở trang chính của repository GitHub `catalog-service`:

```bash
$ kustomize edit set image \
    catalog-service=ghcr.io/<your_github_username>/catalog-service:<sha>
```

Lệnh này sẽ tự động cập nhật file kustomization.yml với cấu hình mới, như bạn thấy trong listing sau.

**Listing 15.12 Cấu hình tên và version image cho container**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:
  - patch-env.yml
  - patch-volumes.yml

configMapGenerator:
  - behavior: merge
    files:
      - application-prod.yml
    name: catalog-config

images:
  - name: catalog-service  ❶
    newName: ghcr.io/<your_github_username>/catalog-service  ❷
    newTag: <release_sha>  ❸
```

❶ Tên container như đã định nghĩa trong manifest Deployment

❷ Tên image mới cho container (với username GitHub của bạn viết thường)

❸ Tag mới cho container (là định danh duy nhất của release candidate)

> **Lưu ý**
>
> Image publish lên GitHub Container Registry sẽ có cùng visibility với repository mã nguồn GitHub tương ứng. Tôi giả định rằng mọi image bạn build cho Polar Bookshop đều truy cập công khai được qua GitHub Container Registry. Nếu không, bạn có thể vào trang của repository cụ thể trên GitHub và vào mục Packages của repository đó. Sau đó chọn Package Settings từ menu thanh bên, cuộn xuống cuối trang settings, và đặt package thành công khai bằng cách bấm nút Change Visibility.

Hiện tại ta dùng định danh duy nhất của release candidate ở hai nơi: URL của remote base và tag của image. Mỗi khi một release candidate mới được đưa lên production, ta phải nhớ cập nhật cả hai. Tốt hơn nữa, ta nên tự động hóa việc cập nhật. Tôi sẽ mô tả việc đó sau, khi ta hiện thực production stage của deployment pipeline.

*TÙY BIẾN SỐ REPLICA*

Ứng dụng cloud native được kỳ vọng là highly available, nhưng mặc định chỉ có một instance của Catalog Service được deploy. Tương tự cách làm cho môi trường staging, hãy tùy biến số replica của ứng dụng.

Mở file kustomization.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production) và định nghĩa hai replica cho container `catalog-service`.

**Listing 15.13 Cấu hình số replica cho container**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:
  - patch-env.yml
  - patch-volumes.yml

configMapGenerator:
  - behavior: merge
    files:
      - application-prod.yml
    name: catalog-config
images:
  - name: catalog-service
    newName: ghcr.io/<your_github_username>/catalog-service
    newTag: <release_sha>

replicas:
  - name: catalog-service  ❶
    count: 2  ❷
```

❶ Tên của Deployment mà bạn đang định nghĩa số replica

❷ Số replica

> **Lưu ý**
>
> Trong tình huống thực tế, có lẽ bạn muốn Kubernetes tự động scale ứng dụng ra và vào theo tải hiện tại, thay vì đặt một số cố định. Dynamic scaling là tính năng then chốt của mọi cloud platform. Trong Kubernetes, nó được hiện thực bởi một thành phần chuyên trách gọi là Horizontal Pod Autoscaler, dựa trên các metric được định nghĩa rõ, chẳng hạn mức tiêu thụ CPU trên mỗi container. Để biết thêm, xem tài liệu Kubernetes (**https://kubernetes.io/docs**).

Phần tiếp theo sẽ trình bày cách cấu hình CPU và bộ nhớ cho container Spring Boot chạy trong Kubernetes.

#### 15.2.2 Cấu hình CPU và bộ nhớ cho container Spring Boot

Khi làm việc với ứng dụng container hóa, tốt nhất là gán *resource limit* một cách tường minh. Ở Chương 1 bạn đã biết container là các ngữ cảnh cô lập tận dụng tính năng của Linux, như namespace và cgroup, để phân chia và giới hạn tài nguyên giữa các process. Tuy nhiên, giả sử bạn không chỉ định resource limit nào. Khi đó, mỗi container sẽ truy cập được toàn bộ CPU và bộ nhớ có trên máy host, với rủi ro một số container chiếm nhiều tài nguyên hơn mức cần và khiến các container khác crash vì thiếu tài nguyên.

Với các ứng dụng chạy trên JVM như Spring Boot, việc định nghĩa limit cho CPU và bộ nhớ còn quan trọng hơn nữa, vì chúng được dùng để định cỡ đúng các thành phần như thread pool của JVM, heap memory và non-heap memory. Cấu hình các giá trị đó luôn là thách thức với lập trình viên Java, và rất quan trọng vì chúng ảnh hưởng trực tiếp đến hiệu năng ứng dụng. May thay, nếu bạn dùng bản hiện thực Cloud Native Buildpacks của Paketo có trong Spring Boot, bạn không cần lo việc đó. Khi đóng gói ứng dụng Catalog Service bằng Paketo ở Chương 6, một thành phần *Java Memory Calculator* đã được đưa vào tự động. Khi bạn chạy ứng dụng container hóa, thành phần đó sẽ cấu hình bộ nhớ JVM dựa trên resource limit gán cho container. Nếu bạn không chỉ định limit nào, kết quả sẽ khó đoán, và đó không phải điều bạn muốn.

Còn có khía cạnh kinh tế cần cân nhắc. Nếu chạy ứng dụng trên public cloud, bạn thường bị tính tiền theo lượng tài nguyên tiêu thụ. Vì thế, hẳn bạn muốn kiểm soát lượng CPU và bộ nhớ mà mỗi container được dùng để tránh những bất ngờ khó chịu khi nhận hóa đơn.

Với các orchestrator như Kubernetes, còn một vấn đề quan trọng khác liên quan đến tài nguyên mà bạn nên lưu ý. Kubernetes schedule Pod để deploy lên bất kỳ node nào trong cluster. Nhưng điều gì xảy ra nếu một Pod được gán vào node không đủ tài nguyên để chạy container đúng cách? Giải pháp là khai báo lượng CPU và bộ nhớ tối thiểu mà container cần để hoạt động (*resource request*). Kubernetes sẽ dùng thông tin đó để chỉ deploy Pod lên một node cụ thể nếu có thể đảm bảo container nhận được ít nhất lượng tài nguyên đã yêu cầu.

Resource request và limit được định nghĩa theo từng container. Bạn có thể chỉ định cả request lẫn limit trong manifest Deployment. Ta chưa định nghĩa limit nào trong manifest base của Catalog Service vì ta đang chạy ở môi trường local và không muốn ràng buộc nó quá nhiều về yêu cầu tài nguyên. Tuy nhiên, workload production luôn nên có cấu hình tài nguyên. Hãy xem cách làm cho production deployment của Catalog Service.

*GÁN RESOURCE REQUEST VÀ LIMIT CHO CONTAINER*

Không có gì ngạc nhiên khi ta sẽ dùng một patch để áp dụng cấu hình CPU và bộ nhớ cho Catalog Service. Tạo file patch-resources.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production), và định nghĩa cả request lẫn limit cho tài nguyên của container. Dù đang xét kịch bản production, ta sẽ dùng giá trị thấp để tối ưu việc dùng tài nguyên trong cluster của bạn và tránh phát sinh chi phí. Trong thực tế, có lẽ bạn muốn phân tích kỹ hơn request và limit nào phù hợp với use case của mình.

**Listing 15.14 Cấu hình resource request và limit cho container**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
spec:
  template:
    spec:
      containers:
        - name: catalog-service
          resources:
            requests:  ❶
              memory: 756Mi  ❷
              cpu: 0.1  ❸
            limits:  ❹
              memory: 756Mi  ❺
              cpu: 2  ❻
```

❶ Lượng tài nguyên tối thiểu container cần để hoạt động

❷ Container được đảm bảo 756 MiB.

❸ Container được đảm bảo số chu kỳ CPU tương đương 0.1 CPU.

❹ Lượng tài nguyên tối đa container được phép tiêu thụ

❺ Container được tiêu thụ tối đa 756 MiB.

❻ Container được tiêu thụ số chu kỳ CPU tối đa tương đương 2 CPU.

Tiếp theo, mở file kustomization.yml trong production overlay của Catalog Service, và cấu hình Kustomize áp dụng patch.

**Listing 15.15 Áp dụng patch định nghĩa resource request và limit**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=<release_sha>

patchesStrategicMerge:
  - patch-env.yml
  - patch-resources.yml  ❶
  - patch-volumes.yml

configMapGenerator:
  - behavior: merge
    files:
      - application-prod.yml
    name: catalog-config

images:
  - name: catalog-service
    newName: ghcr.io/<your_github_username>/catalog-service
    newTag: <release_sha>

replicas:
  - name: catalog-service
    count: 2
```

❶ Cấu hình resource request và limit

Trong listing 15.14, request và limit của bộ nhớ bằng nhau, nhưng CPU thì không. Phần sau sẽ giải thích lý do của những lựa chọn đó.

*TỐI ƯU CPU VÀ BỘ NHỚ CHO ỨNG DỤNG SPRING BOOT*

Lượng CPU dành cho container ảnh hưởng trực tiếp đến thời gian khởi động của ứng dụng chạy trên JVM như Spring Boot. Thực tế, JVM tận dụng tối đa CPU có sẵn để chạy đồng thời các tác vụ khởi tạo và rút ngắn thời gian khởi động. Sau giai đoạn khởi động, ứng dụng sẽ dùng tài nguyên CPU ít hơn nhiều.

Một chiến lược phổ biến là định nghĩa CPU request (`resources.requests.cpu`) bằng lượng ứng dụng dùng trong điều kiện bình thường, để nó luôn được đảm bảo có đủ tài nguyên hoạt động đúng. Sau đó, tùy hệ thống, bạn có thể quyết định đặt CPU limit cao hơn hoặc bỏ hẳn (`resources .limits.cpu`) để tối ưu hiệu năng lúc khởi động, sao cho ứng dụng được dùng nhiều CPU nhất mà node có tại thời điểm đó.

*CPU* là một *compressible resource* (tài nguyên nén được), nghĩa là container có thể tiêu thụ nhiều tùy mức có sẵn. Khi chạm limit (do `resources.limits.cpu` hoặc do node không còn CPU), hệ điều hành bắt đầu throttle process của container; process vẫn chạy nhưng hiệu năng có thể thấp hơn. Vì CPU nén được, không chỉ định CPU limit đôi khi là lựa chọn hợp lệ để tăng hiệu năng. Dù vậy, hẳn bạn muốn xem xét tình huống cụ thể và đánh giá hệ quả của quyết định đó.

Khác với CPU, *bộ nhớ* là *non-compressible resource* (tài nguyên không nén được). Nếu container chạm limit (do `resources.limits.memory` hoặc do node không còn bộ nhớ), ứng dụng chạy trên JVM sẽ ném ra `OutOfMemoryError` đáng sợ, và hệ điều hành sẽ kết thúc process của container với trạng thái `OOMKilled` (bị kill do OutOfMemory). Không có chuyện throttle. Vì vậy, đặt đúng giá trị bộ nhớ đặc biệt quan trọng. Không có đường tắt để suy ra cấu hình phù hợp; bạn phải monitor ứng dụng chạy trong điều kiện bình thường. Điều đó đúng cho cả CPU lẫn bộ nhớ.

Khi đã tìm được giá trị bộ nhớ phù hợp cho ứng dụng, tôi khuyên bạn dùng nó cho cả request (`resources.requests.memory`) lẫn limit (`resources.limits.memory`). Lý do gắn chặt với cách JVM hoạt động, đặc biệt là hành vi của heap memory. Việc tăng giảm bộ nhớ container một cách động sẽ ảnh hưởng đến hiệu năng ứng dụng, vì heap memory được cấp phát động dựa trên bộ nhớ dành cho container. Dùng cùng một giá trị cho request và limit đảm bảo luôn có một lượng bộ nhớ cố định, giúp JVM đạt hiệu năng tốt hơn. Ngoài ra, nó cho phép Java Memory Calculator của Paketo Buildpacks cấu hình bộ nhớ JVM theo cách hiệu quả nhất.

Tôi đã nhắc đến Java Memory Calculator vài lần. Phần sau sẽ nói rõ hơn về nó.

*CẤU HÌNH TÀI NGUYÊN CHO JVM*

Paketo Buildpacks mà Spring Boot plugin cho Gradle/Maven sử dụng cung cấp thành phần Java Memory Calculator khi build container image cho ứng dụng Java. Thành phần này hiện thực một thuật toán đã được tinh chỉnh, cải tiến qua nhiều năm, nhờ kinh nghiệm chạy workload Java container hóa trên cloud của Pivotal (nay là VMware Tanzu).

Trong kịch bản production, cấu hình mặc định là điểm khởi đầu tốt cho hầu hết ứng dụng. Tuy nhiên, nó có thể đòi quá nhiều tài nguyên cho phát triển local hoặc demo. Một cách để JVM tiêu thụ ít tài nguyên hơn là giảm số thread JVM mặc định là 250 cho ứng dụng imperative. Vì lý do đó, ta đã dùng biến môi trường `BPL_JVM_THREAD_COUNT` để cấu hình số thread thấp cho hai ứng dụng dựa trên Servlet trong Polar Bookshop: Catalog Service và Config Service. Các ứng dụng reactive đã được cấu hình với ít thread hơn sẵn, vì chúng tiết kiệm tài nguyên hơn nhiều so với ứng dụng imperative. Do đó, ta không tùy biến số thread cho Edge Service, Order Service hay Dispatcher Service.

> **Lưu ý**
>
> Team Paketo đang mở rộng Java Memory Calculator để cung cấp chế độ low-profile, hữu ích khi làm việc local hoặc với ứng dụng tải thấp. Trong tương lai, sẽ có thể điều khiển chế độ cấu hình bộ nhớ bằng một flag thay vì phải chỉnh từng tham số. Bạn có thể tìm thêm thông tin về tính năng này trên project GitHub của Paketo Buildpacks (**http://mng.bz/5Q87**).

JVM có hai vùng bộ nhớ chính: heap và non-heap. Calculator tập trung tính giá trị cho các phần non-heap theo một công thức cụ thể. Phần bộ nhớ còn lại được gán cho heap. Nếu cấu hình mặc định chưa đủ tốt, bạn có thể tùy biến theo ý mình. Ví dụ, tôi từng gặp vấn đề bộ nhớ với một ứng dụng imperative quản lý session bằng Redis. Nó cần nhiều direct memory hơn mức cấu hình mặc định. Khi đó, tôi dùng thiết lập JVM chuẩn `-XX:MaxDirectMemorySize=50M` qua biến môi trường `JAVA_TOOL_OPTIONS` và tăng kích thước tối đa của direct memory từ 10 MB lên 50 MB. Nếu bạn tùy biến kích thước một vùng nhớ cụ thể, Calculator sẽ điều chỉnh việc phân bổ các vùng còn lại cho phù hợp.

> **Lưu ý**
>
> Quản lý bộ nhớ trong JVM là chủ đề hấp dẫn cần cả một cuốn sách riêng để trình bày đầy đủ. Vì thế, tôi sẽ không đi vào chi tiết cách cấu hình nó.

Vì đang cấu hình deployment cho production, hãy cập nhật số thread của Catalog Service sang một con số phù hợp hơn như `100`. Trong thực tế, tôi khuyên nên bắt đầu với giá trị mặc định `250` làm mốc. Với Polar Bookshop, tôi cố dung hòa giữa việc cho thấy một production deployment thật trông ra sao và việc giảm thiểu tài nguyên bạn phải tiêu thụ (và có thể phải trả tiền) trên public cloud platform.

Ta có thể cập nhật số thread cho Catalog Service trong patch đã định nghĩa trước đó để tùy biến biến môi trường. Mở file patch-env.yml trong production overlay của Catalog Service (kubernetes/applications/catalog-service/production), và cập nhật số thread JVM như sau.

**Listing 15.16 Số thread JVM mà Java Memory Calculator sử dụng**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
spec:
  template:
    spec:
      containers:
        - name: catalog-service
          env:
            - name: BPL_JVM_THREAD_COUNT  ❶
              value: "100"
            - name: SPRING_PROFILES_ACTIVE
              value: prod
```

❶ Số thread được tính đến trong phép tính bộ nhớ

Đó là thay đổi cấu hình cuối cùng ta cần làm trước khi deploy ứng dụng lên production. Ta sẽ làm việc đó tiếp theo.

#### 15.2.3 Deploy Spring Boot trên production

Mục tiêu cuối cùng của chúng ta là tự động hóa toàn bộ quy trình từ code commit đến production. Trước khi xem xét production stage của deployment pipeline, hãy kiểm chứng rằng các tùy biến đã định nghĩa là đúng bằng cách deploy thủ công Catalog Service lên production.

Như đã học ở chương trước, ta có thể dùng Kubernetes CLI để deploy ứng dụng lên Kubernetes từ một `Kustomization` overlay. Mở cửa sổ Terminal, vào thư mục production overlay của Catalog Service (polar-deployment/ kubernetes/applications/catalog-service/production), và chạy lệnh sau để deploy ứng dụng qua Kustomize:

```bash
$ kubectl apply -k .
```

Bạn có thể theo dõi tiến trình và xem khi nào hai instance của ứng dụng sẵn sàng nhận request bằng lệnh:

```bash
$ kubectl get pods -l app=catalog-service --watch
```

Để biết thêm thông tin về deployment, bạn có thể tiếp tục dùng Kubernetes CLI hoặc dùng Octant, công cụ cho phép trực quan hóa workload Kubernetes qua một GUI tiện lợi. Như đã giải thích ở Chương 7, bạn có thể khởi động Octant bằng lệnh `octant`. Ngoài ra, log ứng dụng có thể hữu ích để xác nhận Catalog Service đang chạy đúng:

```bash
$ kubectl logs deployment/catalog-service
```

Ứng dụng chưa được expose ra ngoài cluster (để làm vậy, ta cần Edge Service), nhưng bạn có thể dùng tính năng port-forwarding để chuyển traffic từ môi trường local ở port 9001 đến Service chạy trong cluster ở port 80:

```bash
$ kubectl port-forward service/catalog-service 9001:80
```

> **Lưu ý**
>
> Process khởi động bởi lệnh `kubectl port-forward` sẽ tiếp tục chạy cho đến khi bạn dừng nó bằng Ctrl-C.

Giờ bạn có thể gọi Catalog Service từ máy local ở port 9001, và request sẽ được chuyển đến object Service bên trong Kubernetes cluster. Mở một cửa sổ Terminal mới và gọi endpoint gốc do ứng dụng expose để xác nhận rằng giá trị `polar.greeting` chỉ định trong ConfigMap cho Spring profile `prod` được dùng thay cho giá trị mặc định:

```bash
$ http :9001/
Welcome to our book catalog from a production Kubernetes environment!
```

Chúc mừng! Bạn đã chính thức lên production! Khi xong, bạn có thể kết thúc port-forwarding bằng Ctrl-C. Cuối cùng, xóa deployment bằng cách chạy lệnh sau từ thư mục production overlay của Catalog Service:

```bash
$ kubectl delete -k .
```

Kubernetes cung cấp hạ tầng để hiện thực nhiều loại deployment strategy. Khi ta cập nhật manifest ứng dụng với một release version mới và apply vào cluster, Kubernetes thực hiện *rolling update*. Chiến lược này cập nhật dần các instance Pod bằng instance mới và đảm bảo zero downtime cho người dùng. Bạn đã thấy nó hoạt động ở chương trước.

Theo mặc định, Kubernetes áp dụng chiến lược rolling update, nhưng còn có các kỹ thuật khác mà bạn có thể dùng dựa trên các resource chuẩn của Kubernetes, hoặc dựa vào công cụ như Knative. Ví dụ, bạn có thể muốn dùng *blue/green deployment*, gồm việc deploy version mới của phần mềm vào một môi trường production thứ hai. Làm vậy, bạn có thể test lần cuối rằng mọi thứ chạy đúng. Khi môi trường sẵn sàng, bạn chuyển traffic từ môi trường production thứ nhất (*blue*) sang môi trường thứ hai (*green*).[1]

Một kỹ thuật deployment khác là *canary release*. Nó tương tự blue/green deployment, nhưng traffic từ môi trường blue sang green được chuyển dần theo thời gian. Mục tiêu là triển khai thay đổi cho một nhóm nhỏ người dùng trước, thực hiện một số kiểm chứng, rồi làm tương tự cho ngày càng nhiều người dùng cho đến khi tất cả đều dùng version mới.[2] Cả blue/green deployment lẫn canary release đều cho cách rollback thay đổi đơn giản.

> **Lưu ý**
>
> Nếu bạn muốn tìm hiểu thêm về các chiến lược deployment và release trên Kubernetes, tôi khuyên đọc Chương 5 cuốn *Continuous Delivery for Kubernetes* của Mauricio Salatino, do Manning xuất bản (**https://livebook.manning.com/book/continuous-delivery-for-kubernetes/chapter-5**).

Hiện tại, mỗi khi bạn commit thay đổi, cuối cùng một release candidate mới được publish và được phê duyệt nếu vượt qua thành công commit stage và acceptance stage. Sau đó bạn cần sao chép số version của release candidate mới và dán vào manifest Kubernetes thì mới có thể cập nhật thủ công ứng dụng trên production. Ở phần tiếp theo, bạn sẽ thấy cách tự động hóa quy trình đó bằng việc hiện thực phần cuối của deployment pipeline: production stage.

### 15.3 Deployment pipeline: Production stage

Chúng ta bắt đầu hiện thực một deployment pipeline từ Chương 3, và đã đi một chặng đường dài kể từ đó. Ta đã tự động hóa mọi bước từ code commit cho đến khi có một release candidate sẵn sàng cho production. Cho đến nay vẫn còn hai thao tác ta làm thủ công: cập nhật production script với version ứng dụng mới, và deploy nó lên Kubernetes.

Trong phần này, ta sẽ bắt đầu xem phần cuối của deployment pipeline, production stage, và tôi sẽ chỉ cách hiện thực nó dưới dạng workflow trong GitHub Actions.

#### 15.3.1 Hiểu production stage của deployment pipeline

Sau khi release candidate đã đi qua commit stage và acceptance stage, ta đủ tự tin để deploy nó lên production. Production stage có thể được kích hoạt thủ công hoặc tự động, tùy bạn có muốn đạt *continuous deployment* hay không.

*Continuous delivery* là “một kỷ luật phát triển phần mềm trong đó bạn xây dựng phần mềm sao cho nó có thể được release lên production bất cứ lúc nào.” Điểm mấu chốt là hiểu rằng phần mềm [3] *có thể* được release lên production, nhưng không *bắt buộc phải* như vậy. Đó là nguồn nhầm lẫn thường gặp giữa continuous delivery và continuous deployment. Nếu bạn còn muốn lấy release candidate mới nhất và deploy nó lên production một cách tự động, thì bạn có *continuous deployment*.

Production stage gồm hai bước chính:

1. Cập nhật deployment script (trong trường hợp của ta là manifest Kubernetes) với release version mới.
2. Deploy ứng dụng lên môi trường production.

> **Lưu ý**
>
> Một bước thứ ba tùy chọn là chạy một số automated test cuối cùng để xác nhận deployment thành công. Có lẽ bạn có thể tái sử dụng chính các system test đã đưa vào acceptance stage để kiểm chứng deployment trong môi trường staging.

Phần tiếp theo sẽ chỉ cách hiện thực bước đầu tiên của production stage bằng GitHub Actions, và ta sẽ bàn một số chiến lược hiện thực cho bước thứ hai. Mục tiêu là tự động hóa toàn bộ con đường từ code commit đến production và đạt continuous deployment.

#### 15.3.2 Hiện thực production stage bằng GitHub Actions

So với các stage trước, việc hiện thực production stage của deployment pipeline có thể khác nhau rất nhiều tùy một số yếu tố. Hãy bắt đầu bằng việc tập trung vào bước đầu tiên của production stage.

Cuối acceptance stage, ta có một release candidate đã được chứng minh là sẵn sàng cho production. Sau đó, ta cần cập nhật manifest Kubernetes trong production overlay với release version mới. Khi giữ cả mã nguồn ứng dụng lẫn deployment script trong cùng repository, production stage có thể lắng nghe một event cụ thể mà GitHub publish mỗi khi acceptance stage hoàn tất thành công, giống cách ta cấu hình luồng giữa commit stage và acceptance stage.

Trong trường hợp của ta, deployment script được giữ ở repository riêng, nghĩa là mỗi khi acceptance stage workflow chạy xong trong repository ứng dụng, ta cần thông báo cho production stage workflow trong repository deployment. GitHub Actions cho phép hiện thực quy trình thông báo này qua một custom event. Hãy xem nó hoạt động ra sao.

Mở project Catalog Service (catalog-service), và đến file acceptance-stage.yml trong thư mục .github/workflows. Sau khi mọi acceptance test đã chạy thành công, ta phải định nghĩa một bước cuối gửi thông báo đến repository `polar-deployment` và yêu cầu nó cập nhật manifest production của Catalog Service với release version mới. Đó sẽ là trigger cho production stage, mà ta sẽ hiện thực ngay sau đây.

**Listing 15.17 Kích hoạt production stage trong repository deployment**

```yaml
name: Acceptance Stage
on:
  workflow_run:
    workflows: ['Commit Stage']
    types: [completed]
    branches: main
concurrency: acceptance

env:  ❶
  OWNER: <your_github_username>
  REGISTRY: ghcr.io
  APP_REPO: catalog-service
  DEPLOY_REPO: polar-deployment
  VERSION: ${{ github.sha }}

jobs:
  functional:
    ...
  performance:
    ...
  security:
    ...
  deliver:
    name: Deliver release candidate to production
    needs: [ functional, performance, security ]  ❷
    runs-on: ubuntu-22.04
    steps:
      - name: Deliver application to production
        uses: peter-evans/repository-dispatch@v2  ❸
        with:
          token: ${{ secrets.DISPATCH_TOKEN }}  ❹
          repository: ${{ env.OWNER }}/${{ env.DEPLOY_REPO }}  ❺
          event-type: app_delivery  ❻
          client-payload: '{  ❼
            "app_image":
              "${{ env.REGISTRY }}/${{ env.OWNER }}/${{ env.APP_REPO }}",
            "app_name": "${{ env.APP_REPO }}",
            "app_version": "${{ env.VERSION }}"
          }'
```

❶ Định nghĩa dữ liệu liên quan dưới dạng biến môi trường

❷ Chỉ chạy khi mọi acceptance test chức năng và phi chức năng hoàn tất thành công

❸ Một action để gửi event đến repository khác và kích hoạt workflow

❹ Token cấp cho action quyền gửi event đến repository khác

❺ Repository cần thông báo

❻ Tên để nhận diện event (tùy bạn đặt)

❼ Payload của thông điệp gửi đến repository kia. Thêm bất kỳ thông tin nào mà repository kia có thể cần để thực hiện công việc.

Với bước mới này, nếu không phát hiện lỗi nào trong lúc chạy acceptance test, một thông báo sẽ được gửi đến repository `polar-deployment` để kích hoạt việc cập nhật Catalog Service.

Theo mặc định, GitHub Actions không cho phép bạn kích hoạt workflow nằm ở repository khác, kể cả khi cả hai đều thuộc về bạn hoặc tổ chức của bạn. Vì vậy, ta cần cung cấp cho action `repository-dispatch` một access token cấp cho nó quyền đó. Token có thể là personal access token (PAT), một công cụ của GitHub mà ta đã dùng ở Chương 6.

Vào tài khoản GitHub của bạn, đến Settings > Developer Settings > Personal Access Token, và chọn Generate New Token. Nhập một tên có ý nghĩa, và gán scope `workflow` để token có quyền kích hoạt workflow ở repository khác (hình 15.6). Cuối cùng, sinh token và sao chép giá trị của nó. GitHub chỉ hiển thị giá trị token một lần. Nhớ lưu lại vì bạn sẽ sớm cần đến.

![Hình 15.6. Personal access token (PAT) cấp quyền kích hoạt workflow ở repository khác](images/15-continuous-delivery-and-gitops/fig-06.png)

*Hình 15.6. Personal access token (PAT) cấp quyền kích hoạt workflow ở repository khác*

Tiếp theo, vào repository Catalog Service trên GitHub, đến tab Settings, rồi chọn Secrets > Actions. Trên trang đó, chọn New Repository Secret, đặt tên là `DISPATCH_TOKEN` (đúng tên đã dùng trong listing 15.17), và nhập giá trị PAT bạn vừa sinh. Nhờ tính năng Secrets của GitHub, ta có thể cung cấp PAT một cách an toàn cho acceptance stage workflow.

> **Cảnh báo**
>
> Như đã giải thích ở Chương 3, khi dùng action từ GitHub marketplace, bạn nên xử lý chúng như bất kỳ ứng dụng bên thứ ba nào và quản lý rủi ro bảo mật tương ứng. Trong acceptance stage, ta cung cấp cho một action bên thứ ba một access token có quyền thao tác trên repository và workflow. Bạn không nên làm điều đó một cách hời hợt. Trong trường hợp này, tôi tin tưởng tác giả của action và quyết định giao token cho action.

Khoan commit thay đổi lên repository `catalog-service`. Ta sẽ làm việc đó sau. Đến đây, ta đã hiện thực trigger cho production stage, nhưng chưa khởi tạo stage cuối. Hãy chuyển sang repository Polar Deployment và làm việc đó.

Mở project Polar Deployment (polar-deployment), và tạo file production-stage.yml trong thư mục mới .github/workflows. Production stage được kích hoạt mỗi khi acceptance stage từ một repository ứng dụng dispatch event `app_ delivery`. Bản thân event chứa thông tin ngữ cảnh về tên ứng dụng, image và version của release candidate mới nhất. Vì thông tin riêng của ứng dụng được tham số hóa, ta có thể dùng workflow này cho mọi ứng dụng của hệ thống Polar Bookshop, không chỉ Catalog Service.

Job đầu tiên của production stage là cập nhật manifest Kubernetes production với release version mới. Job này gồm ba bước:

1. Check out mã nguồn `polar-deployment`.
2. Cập nhật production `Kustomization` với version mới cho ứng dụng tương ứng.
3. Commit thay đổi lên repository `polar-deployment`.

Ta có thể hiện thực ba bước đó như sau.

**Listing 15.18 Cập nhật version image khi có ứng dụng mới được bàn giao**

```yaml
name: Production Stage

on:
  repository_dispatch:  ❶
    types: [app_delivery]

jobs:
  update:
    name: Update application version
    runs-on: ubuntu-22.04
    permissions:
      contents: write
    env:  ❷
      APP_IMAGE: ${{ github.event.client_payload.app_image }}
      APP_NAME: ${{ github.event.client_payload.app_name }}
      APP_VERSION: ${{ github.event.client_payload.app_version }}
    steps:
      - name: Checkout source code
        uses: actions/checkout@v3  ❸
      - name: Update image version
        run: |
          cd \  ❹
            kubernetes/applications/${{ env.APP_NAME }}/production
          kustomize edit set image \  ❺
            ${{ env.APP_NAME }}=${{ env.APP_IMAGE }}:${{ env.APP_VERSION }}
          sed -i 's/ref=[\w+]/${{ env.APP_VERSION }}/' \
            kustomization.yml  ❻
      - name: Commit updated manifests
        uses: stefanzweifel/git-auto-commit-action@v4  ❼
        with:  ❽
          commit_message: "Update ${{ env.APP_NAME }} to version ${{ env.APP_VERSION }}"
          branch: main
```

❶ Chỉ thực thi workflow khi nhận được event app_delivery mới, dispatch từ repository khác

❷ Lưu dữ liệu payload của event thành biến môi trường cho tiện

❸ Check out repository

❹ Chuyển đến production overlay của ứng dụng tương ứng

❺ Cập nhật tên và version image qua Kustomize cho ứng dụng tương ứng

❻ Cập nhật tag mà Kustomize dùng để truy cập đúng manifest base lưu trong repository ứng dụng

❼ Một action để commit và push các thay đổi mà bước trước đã áp dụng lên repository hiện tại

❽ Chi tiết về thao tác commit

Đó là tất cả những gì ta cần lúc này. Commit và push thay đổi lên `polar-deployment` từ xa trên GitHub. Sau đó quay lại project Catalog Service, commit các thay đổi trước đó cho acceptance stage, và push chúng lên `catalog-service` từ xa trên GitHub.

Commit mới lên repository `catalog-service` sẽ kích hoạt deployment pipeline. Trước tiên, commit stage sẽ tạo một container image (release candidate của chúng ta) và publish lên GitHub Container Registry. Sau đó acceptance stage sẽ giả lập chạy thêm test trên ứng dụng và cuối cùng gửi thông báo (custom event `app_delivery`) đến repository `polar-deployment`. Event kích hoạt production stage, stage này sẽ cập nhật manifest Kubernetes production của Catalog Service và commit thay đổi vào repository `polar-deployment`. Hình 15.7 minh họa đầu vào và đầu ra của ba stage trong deployment pipeline.

![Hình 15.7. Commit stage đi từ code commit đến release candidate, đi qua acceptance stage. Nếu vượt qua mọi test, production stage cập nhật manifest deployment.](images/15-continuous-delivery-and-gitops/fig-07.png)

*Hình 15.7. Commit stage đi từ code commit đến release candidate, đi qua acceptance stage. Nếu vượt qua mọi test, production stage cập nhật manifest deployment.*

Vào các project GitHub của bạn và theo dõi quá trình chạy ba stage. Cuối cùng, bạn sẽ thấy một commit mới trong repository `polar-deployment`, do GitHub Actions gửi, chứa thay đổi ở production overlay của Catalog Service để nó dùng release version mới nhất.

Tuyệt vời! Ta vừa loại bỏ được bước thủ công đầu tiên trong hai bước còn lại: cập nhật deployment script với release version mới nhất. Ta vẫn phải apply manifest Kubernetes vào cluster một cách thủ công bằng Kubernetes CLI. Bước thứ hai của production stage sẽ lo việc tự động hóa deployment ứng dụng mỗi khi một version mới được đưa lên production. Đó là chủ đề của phần tiếp theo.

Polar Labs Đã đến lúc áp dụng những gì bạn học trong phần này cho Edge Service, Dispatcher Service và Order Service.

1. Sinh một PAT có scope `workflow` cho từng ứng dụng. Không tái sử dụng token cho nhiều mục đích là một best practice về bảo mật.
2. Với từng ứng dụng, lưu PAT thành Secret từ trang repository GitHub.
3. Cập nhật acceptance stage workflow với một bước cuối gửi thông báo đến production stage, kèm thông tin về release candidate mới nhất.
4. Push thay đổi lên GitHub, đảm bảo workflow hoàn tất thành công, và kiểm tra rằng production stage workflow trong repository `polar-deployment` được kích hoạt đúng.

Edge Service là ứng dụng duy nhất truy cập được qua internet công cộng, và nó cần một patch bổ sung để cấu hình Ingress chặn các request đến Actuator endpoint từ bên ngoài cluster. Bạn có thể lấy patch bổ sung từ thư mục applications/edge-service/production, trong Chapter15/15-end/polar-deployment.

Để đơn giản, ta chấp nhận Actuator endpoint truy cập được không cần authentication từ bên trong cluster. Các ứng dụng nội bộ như Catalog Service không bị ảnh hưởng, vì Actuator endpoint của chúng không truy cập được qua Spring Cloud Gateway. Ngược lại, endpoint của Edge Service hiện đang truy cập được qua internet công cộng.

Điều đó không an toàn trong môi trường production. Một cách khắc phục đơn giản là cấu hình Ingress chặn mọi request đến endpoint `/actuator/**` từ bên ngoài cluster. Chúng vẫn truy cập được từ bên trong cluster để health probe hoạt động. Ta đang dùng Ingress Controller dựa trên NGINX, nên có thể dùng ngôn ngữ cấu hình của nó để khai báo một *deny rule* cho Actuator endpoint.

Trong repository mã nguồn đi kèm sách, bạn có thể xem kết quả cuối cùng trong thư mục Chapter15/15-end (**https://github.com/ThomasVitale/cloud-native-spring-in-action**).

### 15.4 Continuous deployment với GitOps

Theo cách truyền thống, continuous deployment được hiện thực bằng việc thêm một bước vào production stage của deployment pipeline. Bước bổ sung này sẽ authenticate với platform đích (như máy ảo hay Kubernetes cluster) và deploy version mới của ứng dụng. Những năm gần đây, một cách tiếp cận khác ngày càng phổ biến: GitOps. Thuật ngữ này do Alexis Richardson, CEO và nhà sáng lập Weaveworks ([**www.weave.works**](http://www.weave.works/)), đặt ra.

GitOps là tập hợp các thực hành để vận hành và quản lý hệ thống phần mềm, cho phép continuous delivery và deployment đồng thời đảm bảo sự linh hoạt và độ tin cậy. So với cách truyền thống, GitOps ưu tiên tách rời delivery khỏi deployment. Thay vì pipeline *push* deployment vào platform, chính platform *pull* desired state (trạng thái mong muốn) từ một source repository và thực hiện deployment. Ở trường hợp đầu, bước deployment được hiện thực trong production stage workflow. Ở trường hợp thứ hai, là trọng tâm của chúng ta, về lý thuyết deployment vẫn được coi là một phần của production stage, nhưng cách hiện thực khác.

GitOps không áp đặt công nghệ cụ thể, nhưng được hiện thực tốt nhất với Git và Kubernetes. Đó sẽ là trọng tâm của chúng ta.

GitOps Working Group, thuộc CNCF, định nghĩa GitOps qua bốn nguyên tắc ([**https://opengitops.dev**](https://opengitops.dev/)):

1. *Declarative*: “Hệ thống được quản lý bằng GitOps phải có desired state được biểu diễn theo kiểu declarative.”
  - Làm việc với Kubernetes, ta có thể biểu diễn desired state qua các file YAML (manifest).
  - Manifest Kubernetes khai báo điều ta muốn đạt được, không phải cách đạt được. Platform chịu trách nhiệm tìm cách đạt desired state.
2. *Versioned và immutable*: “Desired state được lưu theo cách đảm bảo tính immutable, có version và giữ toàn bộ lịch sử version.”
  - Git là lựa chọn ưu tiên để đảm bảo desired state được đánh version và giữ toàn bộ lịch sử. Nhờ đó, ngoài những lợi ích khác, ta có thể dễ dàng rollback về trạng thái trước.
  - Desired state lưu trong Git là immutable và đại diện cho single source of truth (nguồn sự thật duy nhất).
3. *Pull tự động*: “Các software agent tự động pull khai báo desired state từ nguồn.”
  - Ví dụ về software agent (*GitOps agent*) là Flux ([**https://fluxcd.io**](https://fluxcd.io/)), Argo CD (**https://argoproj.github.io/cd**) và kapp-controller (**https://carvel.dev/kapp-controller**).
  - Thay vì cấp cho công cụ CI/CD như GitHub Actions toàn quyền truy cập cluster hoặc chạy lệnh thủ công, ta cấp cho GitOps agent quyền truy cập một nguồn như Git để nó tự động pull thay đổi.
4. *Reconcile liên tục*: “Các software agent liên tục quan sát trạng thái thực tế của hệ thống và cố áp dụng desired state.”
  - Kubernetes gồm các controller liên tục quan sát hệ thống và đảm bảo actual state (trạng thái thực tế) của cluster khớp với desired state.
  - Trên nền đó, GitOps đảm bảo cluster đang dùng đúng desired state cần có. Mỗi khi phát hiện thay đổi trong nguồn Git, agent vào cuộc và reconcile desired state với cluster.

Hình 15.8 minh họa kết quả của việc áp dụng các nguyên tắc GitOps.

![Hình 15.8. Mỗi khi production stage workflow cập nhật repository deployment, GitOps controller reconcile desired state và actual state.](images/15-continuous-delivery-and-gitops/fig-08.png)

*Hình 15.8. Mỗi khi production stage workflow cập nhật repository deployment, GitOps controller reconcile desired state và actual state.*

Nếu xét bốn nguyên tắc, bạn sẽ thấy ta đã áp dụng hai nguyên tắc đầu. Ta đã biểu diễn desired state của ứng dụng theo kiểu declarative bằng manifest Kubernetes và Kustomize. Và ta đã lưu desired state trong một Git repository trên GitHub (`polar-deployment`), khiến nó có version và immutable. Ta còn thiếu một software agent tự động pull khai báo desired state từ nguồn Git và liên tục reconcile chúng bên trong Kubernetes cluster, qua đó đạt continuous deployment.

Ta sẽ bắt đầu bằng việc cài Argo CD ([**https://argo-cd.readthedocs.io**](https://argo-cd.readthedocs.io/)), một GitOps software agent. Sau đó ta cấu hình nó để hoàn tất bước cuối của deployment pipeline và để nó monitor repository `polar-deployment`. Mỗi khi manifest ứng dụng có thay đổi, Argo CD sẽ áp dụng thay đổi vào Kubernetes cluster production.

#### 15.4.1 Hiện thực GitOps với Argo CD

Hãy bắt đầu bằng việc cài Argo CD CLI. Xem hướng dẫn cài đặt trên website của dự án ([**https://argo-cd.readthedocs.io**](https://argo-cd.readthedocs.io/)). Nếu dùng macOS hoặc Linux, bạn có thể dùng Homebrew như sau:

```bash
$ brew install argocd
```

Ta sẽ dùng CLI để chỉ cho Argo CD Git repository nào cần monitor, và cấu hình nó tự động áp dụng thay đổi vào cluster để đạt continuous deployment. Nhưng trước hết ta cần deploy Argo CD vào Kubernetes cluster production.

> **Lưu ý**
>
> Tôi giả định Kubernetes CLI của bạn vẫn được cấu hình để truy cập cluster production trên DigitalOcean. Bạn có thể kiểm tra bằng `kubectl config current-context`. Nếu cần đổi context, chạy `kubectl config use-context <context-name>`. Danh sách mọi context hiện có lấy được bằng `kubectl config get-contexts`.

Mở cửa sổ Terminal, vào project Polar Deployment (polar-deployment), và đến thư mục kubernetes/platform/production/argocd. Bạn hẳn đã sao chép thư mục đó vào repository của mình khi thiết lập cluster production. Nếu chưa, hãy làm ngay từ repository mã nguồn đi kèm sách (Chapter15/15-end/polar-deployment/platform/production/argocd).

Sau đó chạy script sau để cài Argo CD vào cluster production. Cứ mở file và xem các chỉ dẫn trước khi chạy:

```bash
$ ./deploy.sh
```

> **Mẹo**
>
> Có thể trước tiên bạn cần cấp quyền thực thi cho script, bằng lệnh `chmod +x deploy.sh`.

Deployment của Argo CD gồm nhiều thành phần, trong đó có một giao diện web tiện lợi để bạn trực quan hóa và điều khiển mọi deployment do Argo CD quản lý. Lúc này, ta sẽ dùng CLI. Trong quá trình cài đặt, Argo CD đã tự sinh mật khẩu cho tài khoản admin (username là `admin`). Chạy lệnh sau để lấy giá trị mật khẩu (sẽ mất vài giây trước khi giá trị sẵn có):

```bash
$ kubectl -n argocd get secret argocd-initial-admin-secret \
    -o jsonpath="{.data.password}" | base64 -d; echo
```

Tiếp theo, hãy xác định địa chỉ IP ngoài được gán cho Argo CD server:

```bash
$ kubectl -n argocd get service argocd-server

NAME            TYPE           CLUSTER-IP     EXTERNAL-IP
argocd-server   LoadBalancer   10.245.16.74   <external-ip>
```

Platform có thể mất vài phút để cấp phát load balancer cho Argo CD. Trong lúc cấp phát, cột `EXTERNAL-IP` sẽ hiển thị trạng thái `<pending>`. Chờ và thử lại cho đến khi có địa chỉ IP. Ghi lại, vì ta sắp dùng đến.

Vì Argo CD server giờ đã được expose qua một load balancer công cộng, ta có thể dùng địa chỉ IP ngoài để truy cập các dịch vụ của nó. Trong ví dụ này ta sẽ dùng CLI, nhưng bạn có thể đạt kết quả tương tự bằng cách mở `<argocd-external-ip>` (địa chỉ IP gán cho Argo CD server của bạn) trong trình duyệt. Cách nào cũng phải đăng nhập bằng tài khoản admin tự sinh. Username là `admin`, mật khẩu là giá trị bạn đã lấy trước đó. Lưu ý bạn có thể nhận cảnh báo, vì không dùng HTTPS:

```bash
$ argocd login <argocd-external-ip>
```

Giờ là lúc xem continuous deployment hoạt động với GitOps. Tôi giả định bạn đã đi qua mọi phần trước của chương này. Đến đây, commit stage của repository Catalog Service trên GitHub (`catalog-service`) hẳn đã build một container image, acceptance stage đã kích hoạt repository Polar Deployment trên GitHub (`polar-deployment`), và production stage đã cập nhật production overlay của Catalog Service với release version mới nhất (polar-deployment/kubernetes/applications/catalog-service/production). Giờ ta sẽ cấu hình Argo CD monitor production overlay của Catalog Service và đồng bộ nó với cluster production mỗi khi phát hiện thay đổi trong repository. Nói cách khác, Argo CD sẽ liên tục deploy các version mới của Catalog Service do deployment pipeline cung cấp.

```bash
$ argocd app create catalog-service \  ❶
  --repo \  ❷
    https://github.com/<your_github_username>/polar-deployment.git \
  --path kubernetes/applications/catalog-service/production \  ❸
  --dest-server https://kubernetes.default.svc \  ❹
  --dest-namespace default \  ❺
  --sync-policy auto \  ❻
  --auto-prune  ❼
```

❶ Tạo ứng dụng catalog-service trong Argo CD

❷ Git repository cần monitor thay đổi. Điền username GitHub của bạn.

❸ Thư mục cần monitor thay đổi trong repository đã cấu hình

❹ Kubernetes cluster nơi ứng dụng được deploy. Ta dùng cluster mặc định cấu hình trong context của kubectl.

❺ Namespace nơi ứng dụng được deploy. Ta dùng namespace “default”.

❻ Cấu hình Argo CD tự động reconcile desired state trong Git repo với actual state trong cluster

❼ Cấu hình Argo CD tự động xóa các resource cũ sau mỗi lần đồng bộ

Bạn có thể kiểm tra trạng thái continuous deployment của Catalog Service bằng lệnh sau (tôi đã lọc kết quả cho dễ đọc):

```text
$ argocd app get catalog-service

GROUP  KIND        NAMESPACE  NAME                       STATUS  HEALTH
       ConfigMap   default    catalog-config-6d5dkt7577  Synced
       Service     default    catalog-service            Synced  Healthy
apps   Deployment  default    catalog-service            Synced  Healthy
```

Argo CD đã tự động apply production overlay của Catalog Service (polar-deployment/kubernetes/applications/catalog-service/production) vào cluster.

Khi mọi resource liệt kê bởi lệnh trên đều có trạng thái `Synced`, ta có thể kiểm chứng ứng dụng chạy đúng. Ứng dụng chưa được expose ra ngoài cluster, nhưng bạn có thể dùng tính năng port-forwarding để chuyển traffic từ môi trường local ở port 9001 đến Service chạy trong cluster ở port 80:

```bash
$ kubectl port-forward service/catalog-service 9001:80
```

Tiếp theo, gọi endpoint gốc do ứng dụng expose. Ta kỳ vọng nhận được giá trị đã cấu hình cho property `polar.greeting` trong production overlay của Catalog Service.

```bash
$ http :9001/
Welcome to our book catalog from a production Kubernetes environment!
```

Tuyệt vời! Chỉ một bước, ta đã tự động hóa không chỉ lần deployment đầu tiên mà cả mọi lần cập nhật sau này. Argo CD sẽ phát hiện bất kỳ thay đổi nào trong production overlay của Catalog Service và apply ngay manifest mới vào cluster. Đó có thể là một release version mới cần deploy, nhưng cũng có thể là thay đổi ở production overlay. Ví dụ, hãy thử cấu hình giá trị khác cho property `polar.greeting`.

Mở project Polar Deployment (polar-deployment), đến production overlay của Catalog service (kubernetes/applications/catalog-service/production), và cập nhật giá trị property `polar.greeting` trong file application-prod.yml.

**Listing 15.19 Cập nhật cấu hình riêng cho production của ứng dụng**

```yaml
polar:
  greeting: Welcome to our production book catalog synchronized with Argo CD!
spring:
  config:
    import: configtree:/workspace/secrets/*/
```

Sau đó commit và push thay đổi lên repository `polar-deployment` từ xa trên GitHub. Theo mặc định, Argo CD kiểm tra thay đổi trong Git repository ba phút một lần. Nó sẽ nhận ra thay đổi và apply lại `Kustomization`, dẫn đến việc Kustomize sinh một ConfigMap mới và rolling restart các Pod để làm mới cấu hình. Khi deployment trong cluster đã đồng bộ với desired state trong Git repo (bạn có thể kiểm tra bằng `argocd app get catalog-service`), hãy gọi lại endpoint gốc do Catalog Service expose. Ta kỳ vọng nhận được giá trị vừa cập nhật. Nếu gặp lỗi mạng, có thể process port-forwarding đã bị ngắt. Chạy lại `kubectl port-forward service/catalog-service 9001:80` để khắc phục:

```bash
$ http :9001/
Welcome to our production book catalog synchronized with Argo CD!
```

Tuyệt! Cuối cùng ta đã đạt được continuous deployment! Dừng lại một phút và ăn mừng bằng một thức uống tùy chọn. Bạn xứng đáng!

Polar Labs

Đã đến lúc áp dụng những gì bạn học trong phần này cho Edge Service, Dispatcher Service và Order Service.

1. Dùng Argo CD CLI, đăng ký từng ứng dụng còn lại như ta đã làm cho Catalog Service. Nhớ authenticate với Argo CD trước, như đã giải thích ở trên.
2. Với từng ứng dụng, xác nhận rằng Argo CD đã đồng bộ desired state từ repository `polar-deployment` với actual state trong cluster.

Nếu gặp vấn đề với Argo CD, bạn có thể dùng lệnh `argocd app get catalog-service` để kiểm tra trạng thái đồng bộ hoặc dùng trực tiếp giao diện web tại `<argocd-external-ip>`. Để troubleshoot resource Kubernetes, bạn có thể tận dụng Octant hoặc dùng một trong các kỹ thuật đã giải thích ở phần cuối Chương 7.

#### 15.4.2 Ghép tất cả lại

Nếu bạn đã làm theo và hoàn thành mọi Polar Labs, giờ bạn có toàn bộ hệ thống Polar Bookshop đang chạy trong một Kubernetes cluster production trên public cloud. Đó là một thành tựu lớn! Trong phần này, ta sẽ chạy thử và hoàn thiện vài điểm cuối. Hình 15.9 cho thấy trạng thái các ứng dụng trên Argo CD GUI, truy cập qua địa chỉ `<argocd-external-ip>` đã tìm ở trên.

![Hình 15.9. Argo CD GUI hiển thị tổng quan mọi ứng dụng được quản lý qua luồng GitOps.](images/15-continuous-delivery-and-gitops/fig-09.png)

*Hình 15.9. Argo CD GUI hiển thị tổng quan mọi ứng dụng được quản lý qua luồng GitOps.*

Cho đến nay, ta làm việc với Catalog Service, một ứng dụng nội bộ không expose ra ngoài cluster. Vì thế, ta dựa vào tính năng port-forwarding để test. Giờ toàn bộ hệ thống đã được deploy, ta có thể truy cập các ứng dụng đúng như thiết kế: qua Edge Service. Platform tự động cấu hình một load balancer có địa chỉ IP ngoài mỗi khi ta deploy một resource Ingress. Hãy tìm địa chỉ IP ngoài của Ingress đứng trước Edge Service:

```bash
$ kubectl get ingress

NAME            CLASS   HOSTS   ADDRESS           PORTS   AGE
polar-ingress   nginx   *       <ip-address>      80      31m
```

Dùng địa chỉ IP ngoài của Ingress, bạn có thể dùng Polar Bookshop từ internet công cộng. Mở trình duyệt và truy cập `<ip-address>`.

Hãy thử đăng nhập bằng Isabelle. Cứ thêm vài cuốn sách và duyệt danh mục. Sau đó đăng xuất và đăng nhập lại, lần này bằng Bjorn. Xác nhận rằng bạn không tạo hay sửa sách được, nhưng có thể đặt mua.

Khi đã test xong ứng dụng bằng hai tài khoản, hãy đăng xuất và xác nhận rằng bạn không truy cập được Actuator endpoint, ví dụ bằng cách vào `<ip-address>/actuator/health`. NGINX, công nghệ vận hành Ingress Controller, sẽ trả về response 403.

> **Lưu ý**
>
> Nếu bạn muốn dựng observability stack Grafana, hãy xem hướng dẫn trong repository mã nguồn đi kèm sách. Làm tốt lắm! Khi dùng xong cluster production, hãy làm theo phần cuối của phụ lục B để xóa mọi tài nguyên cloud khỏi DigitalOcean. Việc đó rất quan trọng để tránh phát sinh chi phí ngoài ý muốn.

### Tóm tắt

- Ý tưởng của continuous delivery là ứng dụng luôn ở trạng thái có thể release.
- Khi delivery pipeline chạy xong, bạn có một artifact (container image) có thể dùng để deploy ứng dụng lên production.
- Với continuous delivery, mỗi release candidate nên được định danh duy nhất.
- Dùng Git commit hash, bạn đảm bảo được tính duy nhất, khả năng truy vết và tự động hóa. Semantic versioning có thể được dùng làm *tên hiển thị* truyền đạt đến người dùng và khách hàng.
- Cuối commit stage, một release candidate được bàn giao vào artifact repository. Tiếp theo, acceptance stage deploy ứng dụng vào môi trường giống production và chạy test chức năng lẫn phi chức năng. Nếu tất cả thành công, release candidate sẵn sàng cho production.
- Cách tiếp cận của Kustomize để tùy biến cấu hình dựa trên khái niệm base và overlay. Overlay được xây trên manifest base và tùy biến qua patch.
- Bạn đã thấy cách định nghĩa patch để tùy biến biến môi trường, Secret được mount làm volume, tài nguyên CPU và bộ nhớ, ConfigMap và Ingress.
- Phần cuối của deployment pipeline là production stage, nơi manifest deployment được cập nhật với release version mới nhất và cuối cùng được deploy.
- Deployment có thể theo kiểu push-based hoặc pull-based.
- GitOps là tập hợp các thực hành để vận hành và quản lý hệ thống phần mềm.
- GitOps dựa trên bốn nguyên tắc, theo đó một system deployment phải declarative, có version và immutable, được pull tự động, và được reconcile liên tục.
- Argo CD là software agent chạy trong cluster, tự động pull desired state từ source repository và áp dụng vào cluster mỗi khi hai trạng thái lệch nhau. Đó là cách ta đã hiện thực continuous deployment.

**Chú thích**

[1] Xem M. Fowler, “BlueGreenDeployment,” *MartinFowler.com*, March 1, 2010, **http://mng.bz/WxOl**.

[2] Xem D. Sato, “CanaryRelease,” *MartinFowler.com*, June 25, 2014, **http://mng.bz/8Mz5**.

[3] Xem M. Fowler, “ContinuousDelivery,” *MartinFowler.com*, May 30, 2013, **http://mng.bz/7yXV**.
