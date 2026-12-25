# Chương 14. Quản lý configuration và secret

Chương này gồm các nội dung

- Cấu hình ứng dụng trên Kubernetes
- Dùng ConfigMap và Secret trong Kubernetes
- Quản lý deployment và configuration bằng Kustomize

Release ứng dụng lên production liên quan đến hai khía cạnh quan trọng: một artifact thực thi được và configuration của nó. Artifact thực thi có thể là file JAR hoặc container image. Các chương trước đã trình bày nhiều nguyên tắc, pattern và công cụ để xây dựng ứng dụng loosely coupled, resilient, scalable, an toàn và observable. Bạn đã thấy cách đóng gói ứng dụng thành JAR artifact thực thi được hoặc container image. Tôi cũng đã hướng dẫn bạn implement commit stage của deployment pipeline, giai đoạn cuối cùng tạo ra một release candidate.

Khía cạnh còn lại của việc sẵn sàng cho production là configuration. Chương 4 đã giới thiệu tầm quan trọng của externalized configuration đối với ứng dụng cloud native và trình bày nhiều kỹ thuật cấu hình ứng dụng Spring Boot. Chương này tiếp tục câu chuyện đó để chuẩn bị deploy toàn bộ một hệ thống cloud native lên môi trường Kubernetes production.

Trước tiên, tôi sẽ mô tả một vài lựa chọn để cấu hình ứng dụng Spring Boot trên Kubernetes và những gì còn thiếu để dùng Spring Cloud Config ở production. Sau đó bạn sẽ học cách dùng ConfigMap và Secret, cơ chế native để xử lý configuration trên Kubernetes. Trong phần thảo luận này, bạn sẽ làm quen với Spring Cloud Kubernetes và các use case chính của nó. Cuối cùng, tôi sẽ mở rộng về quản lý configuration và secret cho các workload production trên Kubernetes, và bạn sẽ học cách implement điều đó bằng Kustomize.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter14/14-begin và Chapter14/14-end, chứa trạng thái đầu và cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 14.1 Cấu hình ứng dụng trên Kubernetes

Theo phương pháp luận 15-Factor, configuration là mọi thứ thay đổi giữa các môi trường deployment. Ta đã bắt đầu làm việc với configuration ở Chương 4 và từ đó đã dùng các chiến lược cấu hình khác nhau:

- *Property file đóng gói cùng ứng dụng*: Chúng có thể đóng vai trò đặc tả những dữ liệu cấu hình mà ứng dụng hỗ trợ, và hữu ích để định nghĩa các giá trị mặc định hợp lý, chủ yếu hướng tới môi trường development.
- *Environment variable*: Được mọi hệ điều hành hỗ trợ, nên rất tốt cho tính portable. Chúng hữu ích để định nghĩa dữ liệu cấu hình tùy theo hạ tầng hoặc platform nơi ứng dụng được deploy, như active profile, hostname, tên service và số port. Ta đã dùng chúng trong Docker và Kubernetes.
- *Configuration service*: Cung cấp khả năng lưu trữ bền vững dữ liệu cấu hình, auditing và accountability (truy trách nhiệm). Nó hữu ích để định nghĩa dữ liệu cấu hình đặc thù của ứng dụng, như feature flag, thread pool, connection pool, timeout và URL đến các dịch vụ bên thứ ba. Ta đã áp dụng chiến lược này với Spring Cloud Config.

Ba chiến lược đó đủ tổng quát để ta dùng chúng cấu hình ứng dụng cho mọi môi trường cloud và mô hình dịch vụ (CaaS, PaaS, FaaS). Riêng với Kubernetes, còn một chiến lược cấu hình nữa do platform cung cấp một cách native: ConfigMap và Secret.

Đây là cách rất tiện lợi để định nghĩa dữ liệu cấu hình phụ thuộc vào hạ tầng và platform nơi ứng dụng được deploy: tên service (định nghĩa bởi các đối tượng Kubernetes `Service`), credential và certificate để truy cập các service khác chạy trên platform, graceful shutdown, logging và monitoring. Bạn có thể dùng ConfigMap và Secret để bổ sung hoặc thay thế hoàn toàn những gì configuration service làm. Chọn cái nào tùy ngữ cảnh. Dù thế nào, Spring Boot hỗ trợ native cho tất cả lựa chọn đó.

Với hệ thống Polar Bookshop, ta sẽ dùng ConfigMap và Secret thay cho Config Service để cấu hình ứng dụng trong môi trường Kubernetes. Dù vậy, tất cả công việc đã làm với Config Service sẽ khiến việc đưa nó vào deployment tổng thể của Polar Bookshop trên Kubernetes trở nên đơn giản. Trong phần này, tôi sẽ chia sẻ một số cân nhắc cuối cùng để làm Config Service production-ready, phòng khi bạn muốn mở rộng các ví dụ và đưa nó vào deployment cuối cùng ở production.

#### 14.1.1 Bảo mật configuration server bằng Spring Security

Ở các chương trước, ta đã dành khá nhiều thời gian để đảm bảo mức bảo mật cao cho các ứng dụng Spring Boot trong Polar Bookshop. Tuy nhiên, Config Service không nằm trong số đó, và nó vẫn chưa được bảo vệ. Dù là config server, về bản chất nó vẫn là một ứng dụng Spring Boot. Vì vậy, ta có thể bảo mật nó bằng bất kỳ chiến lược nào Spring Security cung cấp.

Config Service được các ứng dụng Spring Boot khác trong kiến trúc truy cập qua HTTP. Trước khi dùng nó ở production, ta phải đảm bảo chỉ những bên đã được xác thực và cấp quyền mới lấy được dữ liệu cấu hình. Một lựa chọn là dùng OAuth2 Client Credentials flow để bảo mật tương tác giữa Config Service và các ứng dụng dựa trên Access Token. Đây là OAuth2 flow chuyên để bảo vệ tương tác service-to-service.

Giả sử các ứng dụng giao tiếp qua HTTPS, chiến lược xác thực *HTTP Basic* là một lựa chọn khả thi khác. Khi dùng chiến lược này, ứng dụng có thể được cấu hình username và password qua các property do Spring Cloud Config Client cung cấp: `spring.cloud.config.username` và `spring.cloud.config.password`. Để biết thêm, hãy xem tài liệu chính thức của Spring Security (https://spring.io/projects/spring-security) và Spring Cloud Config (https://spring.io/projects/spring-cloud-config).

#### 14.1.2 Refresh configuration lúc runtime bằng Spring Cloud Bus

Hãy hình dung bạn đã deploy các ứng dụng Spring Boot lên một môi trường cloud như Kubernetes. Trong giai đoạn khởi động, mỗi ứng dụng nạp configuration từ một config server bên ngoài, nhưng đến một lúc bạn quyết định thay đổi trong config repo. Làm sao để ứng dụng biết configuration đã đổi và nạp lại nó?

Ở Chương 4, bạn đã học rằng có thể kích hoạt thao tác refresh configuration bằng cách gửi request `POST` đến endpoint `/actuator/refresh` do Spring Boot Actuator cung cấp. Request đến endpoint đó tạo ra event `RefreshScopeRefreshedEvent` bên trong application context. Mọi bean được đánh dấu `@ConfigurationProperties` hoặc `@RefreshScope` đều lắng nghe event đó và được nạp lại khi nó xảy ra.

Bạn đã thử cơ chế refresh trên Catalog Service, và nó chạy tốt, vì chỉ có một ứng dụng, thậm chí không được nhân bản. Còn ở production thì sao? Xét đến sự phân tán và quy mô của ứng dụng cloud native, việc gửi HTTP request đến mọi instance của từng ứng dụng có thể là vấn đề. Tự động hóa là phần cốt yếu của mọi chiến lược cloud native, nên ta cần cách kích hoạt `RefreshScopeRefreshedEvent` ở tất cả chúng trong một lần. Có vài giải pháp khả thi. Dùng Spring Cloud Bus là một trong số đó.

Spring Cloud Bus (https://spring.io/projects/spring-cloud-bus) thiết lập một kênh giao tiếp tiện lợi để phát (broadcast) event đến mọi instance ứng dụng kết nối với nó. Nó cung cấp implementation cho AMQP broker (như RabbitMQ) và Kafka, dựa trên dự án Spring Cloud Stream bạn đã học ở Chương 10.

Mọi thay đổi configuration đều là việc push một commit lên config repo. Sẽ tiện nếu thiết lập tự động hóa để Config Service refresh configuration khi có commit mới được push lên repository, loại bỏ hoàn toàn việc can thiệp thủ công. Spring Cloud Config cung cấp library Monitor để làm được điều đó. Nó công bố endpoint `/monitor` có thể kích hoạt event thay đổi configuration trong Config Service, sau đó Config Service gửi event qua Bus đến mọi ứng dụng đang lắng nghe. Nó cũng nhận các tham số mô tả file nào đã thay đổi và hỗ trợ nhận push notification từ các code repository provider phổ biến nhất như GitHub, GitLab và Bitbucket. Bạn có thể thiết lập webhook ở các dịch vụ đó để tự động gửi request `POST` đến Config Service sau mỗi lần push mới lên config repo.

Spring Cloud Bus giải quyết vấn đề phát event thay đổi configuration đến mọi ứng dụng đã kết nối. Với Spring Cloud Config Monitor, ta có thể tự động hóa việc refresh hơn nữa và khiến nó diễn ra sau khi thay đổi configuration được push lên repository đứng sau config server. Giải pháp này được minh họa ở hình 14.1.

![Hình 14.1. Phát thay đổi configuration qua Spring Cloud Bus sau khi Config Service nhận push notification ở mỗi lần config repo thay đổi](images/14-configuration-and-secrets-management/fig-01.png)

*Hình 14.1. Phát thay đổi configuration qua Spring Cloud Bus sau khi Config Service nhận push notification ở mỗi lần config repo thay đổi.*

> **Lưu ý**
>
> Bạn có thể dựa vào Spring Cloud Bus để phát thay đổi configuration ngay cả khi dùng các lựa chọn khác như Consul (với Spring Cloud Consul), Azure Key Vault (Spring Cloud Azure), AWS Parameter Store hoặc AWS Secrets Manager (Spring Cloud AWS), hay Google Cloud Secret Manager (Spring Cloud GCP). Khác với Spring Cloud Config, chúng không có sẵn khả năng push notification, nên bạn phải tự kích hoạt thay đổi configuration hoặc tự implement chức năng monitor.

#### 14.1.3 Quản lý secret với Spring Cloud Config

Quản lý secret là tác vụ tối quan trọng của mọi hệ thống phần mềm, và rất nguy hiểm khi mắc sai lầm. Đến giờ, ta đã để password trong property file hoặc environment variable, nhưng trong cả hai trường hợp chúng đều không được mã hóa. Một hệ quả của việc không mã hóa là ta không thể quản lý phiên bản chúng một cách an toàn. Ta muốn giữ mọi thứ dưới version control và dùng Git repository làm single source of truth, một trong các nguyên tắc đằng sau chiến lược GitOps mà tôi sẽ trình bày ở Chương 15.

Dự án Spring Cloud Config được trang bị tốt các tính năng để xử lý configuration cho ứng dụng cloud native, bao gồm quản lý secret. Mục tiêu chính là đưa secret vào property file và đặt chúng dưới version control, điều chỉ làm được nếu chúng được mã hóa.

Spring Cloud Config Server hỗ trợ mã hóa và giải mã, và công bố hai endpoint chuyên dụng: `/encrypt` và `/decrypt`. Việc mã hóa có thể dựa trên symmetric key hoặc cặp asymmetric key.

Khi dùng symmetric key, Spring Cloud Config Server giải mã secret tại chỗ và gửi chúng ở dạng đã giải mã đến các ứng dụng client. Ở production, mọi giao tiếp giữa các ứng dụng đều qua HTTPS, nên response gửi từ Config Service sẽ được mã hóa ngay cả khi configuration property thì không, khiến cách tiếp cận này đủ an toàn để dùng thực tế.

Bạn cũng có lựa chọn gửi giá trị property ở dạng mã hóa và để chính các ứng dụng giải mã, nhưng khi đó bạn phải cấu hình symmetric key cho mọi ứng dụng. Bạn cũng nên cân nhắc rằng giải mã không phải thao tác rẻ.

Spring Cloud Config cũng hỗ trợ mã hóa và giải mã bằng asymmetric key. Lựa chọn này cho bảo mật vững chắc hơn phương án symmetric nhưng cũng tăng độ phức tạp và chi phí bảo trì do các tác vụ quản lý key. Trong trường hợp đó, bạn có thể cân nhắc dựa vào một giải pháp quản lý secret chuyên dụng. Ví dụ, bạn có thể dùng một giải pháp do cloud provider cung cấp và dựa vào tích hợp Spring Boot do Spring Cloud implement, như Azure Key Vault (Spring Cloud Azure), AWS Parameter Store hoặc AWS Secrets Manager (Spring Cloud AWS), hay Google Cloud Secret Manager (Spring Cloud GCP).

Nếu bạn thích giải pháp mã nguồn mở, HashiCorp Vault ([www.vaultproject.io](http://www.vaultproject.io/)) có thể phù hợp. Đây là công cụ để quản lý mọi credential, token và certificate, cả từ CLI lẫn từ GUI tiện lợi. Bạn có thể tích hợp trực tiếp với ứng dụng Spring Boot bằng dự án Spring Vault hoặc thêm nó làm backend bổ sung cho Spring Cloud Config Server.

Để biết thêm về quản lý secret trong Spring, hãy xem tài liệu chính thức của Spring Vault (https://spring.io/projects/spring-vault) và Spring Cloud Config (https://spring.io/projects/spring-cloud-config).

#### 14.1.4 Tắt Spring Cloud Config

Phần tiếp theo sẽ giới thiệu một cách khác để cấu hình ứng dụng Spring Boot dựa trên chức năng native mà Kubernetes cung cấp qua ConfigMap và Secret. Đó là thứ ta sẽ dùng ở production.

Dù không còn dùng Config Service trong phần còn lại của sách, ta vẫn giữ lại mọi công việc đã làm với nó. Tuy nhiên, để mọi việc dễ hơn, ta sẽ mặc định tắt tích hợp Spring Cloud Config Client.

Mở dự án Catalog Service (catalog-service), và cập nhật file application.yml để ngừng import dữ liệu cấu hình từ Config Service và tắt tích hợp Spring Cloud Config Client. Mọi thứ khác giữ nguyên. Bất cứ khi nào muốn dùng lại Spring Cloud Config, bạn có thể bật dễ dàng (ví dụ, khi chạy ứng dụng trên Docker).

**Listing 14.1 Tắt Spring Cloud Config trong Catalog Service**

```yaml
spring:
  config:
    import: ""  ❶
  cloud:
    config:
      enabled: false  ❷
      uri: http://localhost:8888
      request-connect-timeout: 5000
      request-read-timeout: 5000
      fail-fast: false
      retry:
        max-attempts: 6
        initial-interval: 1000
        max-interval: 2000
        multiplier: 1.1
```

❶ Ngừng import dữ liệu cấu hình từ Config Service

❷ Tắt tích hợp Spring Cloud Config Client

Trong phần tiếp theo, bạn sẽ dùng ConfigMap và Secret thay cho Config Service để cấu hình ứng dụng Spring Boot.

### 14.2 Dùng ConfigMap và Secret trong Kubernetes

Phương pháp luận 15-Factor khuyến nghị luôn tách riêng code, configuration và credential. Kubernetes áp dụng triệt để nguyên tắc đó và định nghĩa hai API để xử lý configuration và credential độc lập với nhau: ConfigMap và Secret. Phần này sẽ giới thiệu chiến lược cấu hình mới này, do Kubernetes cung cấp native. Spring Boot hỗ trợ native và linh hoạt cho cả ConfigMap lẫn Secret. Tôi sẽ chỉ cách làm việc với ConfigMap và quan hệ của nó với environment variable, vốn vẫn là một lựa chọn cấu hình hợp lệ trong Kubernetes. Bạn sẽ thấy Secret không thực sự bí mật, và học cần làm gì để chúng thực sự bí mật. Cuối cùng, tôi sẽ đi qua một vài lựa chọn để xử lý thay đổi configuration và truyền chúng đến ứng dụng.

Trước khi đi tiếp, hãy chuẩn bị bối cảnh và khởi động một Kubernetes cluster cục bộ. Vào dự án Polar Deployment (polar-deployment), chuyển đến thư mục kubernetes/platform/development, và chạy lệnh sau để khởi động minikube cluster và deploy các backing service mà Polar Bookshop dùng:

```bash
$ ./create-cluster.sh
```

> **Lưu ý**
>
> Nếu bạn chưa làm theo các ví dụ ở những chương trước, bạn có thể xem repository đi kèm sách (https://github.com/ThomasVitale/cloud-native-spring-in-action) và dùng các dự án trong Chapter14/14-begin làm điểm xuất phát.

Lệnh sẽ mất vài phút để hoàn tất. Khi xong, bạn có thể xác nhận mọi backing service đã sẵn sàng bằng lệnh sau:

```text
$ kubectl get deploy

NAME             READY   UP-TO-DATE   AVAILABLE   AGE
polar-keycloak   1/1     1            1           3m94s
polar-postgres   1/1     1            1           3m94s
polar-rabbitmq   1/1     1            1           3m94s
polar-redis      1/1     1            1           3m94s
polar-ui         1/1     1            1           3m94s
```

Hãy bắt đầu bằng việc giới thiệu ConfigMap.

#### 14.2.1 Cấu hình Spring Boot với ConfigMap

Ở Chương 7, ta đã dùng environment variable để truyền configuration hardcode vào container chạy trong Kubernetes, nhưng chúng thiếu tính dễ bảo trì và cấu trúc. ConfigMap cho phép bạn lưu dữ liệu cấu hình theo cách có cấu trúc, dễ bảo trì. Chúng có thể được quản lý phiên bản cùng với phần còn lại của Kubernetes deployment manifest và có những thuộc tính tốt như một configuration repository chuyên dụng, gồm lưu trữ bền vững, auditing và accountability.

*ConfigMap* là “một API object dùng để lưu dữ liệu không bí mật dưới dạng cặp key-value. Pod có thể tiêu thụ ConfigMap dưới dạng environment variable, tham số dòng lệnh, hoặc file cấu hình trong volume” (https://kubernetes.io/docs/concepts/configuration/configmap).

Bạn có thể tạo ConfigMap bắt đầu từ một cặp key/value dạng chuỗi literal, từ một file (ví dụ .properties hoặc .yml), hoặc thậm chí từ một đối tượng nhị phân. Khi làm việc với ứng dụng Spring Boot, cách đơn giản nhất để tạo ConfigMap là bắt đầu từ một property file.

Hãy xem một ví dụ. Ở các chương trước, ta đã cấu hình Catalog Service qua environment variable. Để dễ bảo trì và có cấu trúc hơn, hãy lưu một số giá trị đó vào ConfigMap.

Mở dự án Catalog Service (catalog-service), và tạo file configmap.yml mới trong thư mục k8s. Ta sẽ dùng nó để áp dụng configuration sau, configuration này sẽ ghi đè các giá trị mặc định trong file application.yml đóng gói cùng ứng dụng:

- Cấu hình một lời chào tùy chỉnh.
- Cấu hình URL cho data source PostgreSQL.
- Cấu hình URL cho Keycloak.

**Listing 14.2 Định nghĩa ConfigMap để cấu hình Catalog Service**

```yaml
apiVersion: v1  ❶
kind: ConfigMap  ❷
metadata:
  name: catalog-config  ❸
  labels:  ❹
    app: catalog-service
data:  ❺
  application.yml: |  ❻
    polar:
      greeting: Welcome to the book catalog from Kubernetes!
    spring:
      datasource:
        url: jdbc:postgresql://polar-postgres/polardb_catalog
      security:
        oauth2:
          resourceserver:
            jwt:
              issuer-uri: http://polar-keycloak/realms/PolarBookshop
```

❶ API version của các đối tượng ConfigMap

❷ Loại đối tượng cần tạo

❸ Tên của ConfigMap

❹ Một tập label gắn vào ConfigMap

❺ Phần chứa dữ liệu cấu hình

❻ Một cặp key/value trong đó key là tên file cấu hình YAML và value là nội dung của nó

Giống các đối tượng Kubernetes khác ta đã làm việc, manifest của ConfigMap có thể được apply vào cluster bằng Kubernetes CLI. Mở cửa sổ Terminal, chuyển đến dự án Catalog Service (catalog-service), và chạy lệnh sau:

```bash
$ kubectl apply -f k8s/configmap.yml
```

Bạn có thể xác nhận ConfigMap đã được tạo đúng bằng lệnh này:

```text
$ kubectl get cm -l app=catalog-service

NAME             DATA   AGE
catalog-config   1      7s
```

Giá trị lưu trong ConfigMap có thể được dùng để cấu hình container đang chạy theo vài cách:

- Dùng ConfigMap làm nguồn dữ liệu cấu hình để truyền tham số dòng lệnh cho container.
- Dùng ConfigMap làm nguồn dữ liệu cấu hình để điền environment variable cho container.
- Mount ConfigMap thành volume trong container.

Như bạn đã học ở Chương 4 và thực hành từ đó, Spring Boot hỗ trợ externalized configuration theo nhiều cách, gồm qua tham số dòng lệnh và environment variable. Truyền dữ liệu cấu hình cho container dưới dạng tham số dòng lệnh hoặc environment variable có những hạn chế, kể cả khi dữ liệu được lưu trong ConfigMap. Ví dụ, mỗi khi thêm một property vào ConfigMap, bạn phải cập nhật Deployment manifest. Khi ConfigMap thay đổi, Pod không được thông báo và phải được tạo lại để đọc configuration mới. Cả hai vấn đề đó được giải quyết bằng cách mount ConfigMap thành volume.

Khi ConfigMap được mount thành volume vào container, có hai kết quả có thể xảy ra (hình 14.2):

- Nếu ConfigMap chứa một *property file nhúng*, mount nó thành volume sẽ tạo ra property file trong đường dẫn được mount. Spring Boot tự động tìm và đưa vào mọi property file nằm trong thư mục `/config` ở cùng gốc với file thực thi của ứng dụng hoặc trong thư mục con, nên đó là đường dẫn lý tưởng để mount ConfigMap. Bạn cũng có thể chỉ định thêm vị trí tìm property file qua configuration property `spring.config.additional-location=<path>`.
- Nếu ConfigMap chứa các *cặp key/value*, mount nó thành volume sẽ tạo ra một *config tree* trong đường dẫn được mount. Với mỗi cặp key/value, một file được tạo, đặt tên theo key và chứa value. Spring Boot hỗ trợ đọc configuration property từ config tree. Bạn có thể chỉ định nơi nạp config tree qua property `spring.config.import=configtree:<path>`.

![Hình 14.2. ConfigMap được mount thành volume có thể được Spring Boot tiêu thụ dưới dạng property file hoặc config tree](images/14-configuration-and-secrets-management/fig-02.png)

*Hình 14.2. ConfigMap được mount thành volume có thể được Spring Boot tiêu thụ dưới dạng property file hoặc config tree.*

Khi cấu hình ứng dụng Spring Boot, lựa chọn đầu tiên tiện nhất, vì nó dùng cùng định dạng property file như configuration mặc định bên trong ứng dụng. Hãy xem cách mount ConfigMap đã tạo vào container Catalog Service.

Mở dự án Catalog Service (catalog-service), và vào file deployment.yml trong thư mục k8s. Ta cần thực hiện ba thay đổi:

- Bỏ các environment variable cho những giá trị đã khai báo trong ConfigMap.
- Khai báo một volume được sinh từ ConfigMap `catalog-config`.
- Chỉ định volume mount cho container `catalog-service` để nạp ConfigMap thành file application.yml từ /workspace/config. Thư mục /workspace được Cloud Native Buildpacks tạo và dùng để chứa các file thực thi của ứng dụng, nên Spring Boot sẽ tự động tìm thư mục /config trong cùng đường dẫn và nạp mọi property file bên trong. Không cần cấu hình thêm vị trí nào.

**Listing 14.3 Mount ConfigMap thành volume vào container ứng dụng**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  labels:
    app: catalog-service
spec:
  ...
  template:
    ...
    spec:
      containers:
        - name: catalog-service
          image: catalog-service
          imagePullPolicy: IfNotPresent
          ...
          env:  ❶
            - name: BPL_JVM_THREAD_COUNT
              value: "50"
            - name: SPRING_PROFILES_ACTIVE
              value: testdata
          ...
          volumeMounts:  ❷
            - name: catalog-config-volume
              mountPath: /workspace/config  ❸
      volumes:  ❹
        - name: catalog-config-volume  ❺
          configMap:  ❻
            name: catalog-config
```

❶ Số thread JVM và Spring profile vẫn được cấu hình qua environment variable.

❷ Mount ConfigMap vào container dưới dạng volume

❸ Spring Boot sẽ tự động tìm và đưa vào các property file từ thư mục này.

❹ Định nghĩa các volume cho Pod

❺ Tên của volume

❻ ConfigMap dùng để tạo volume

Trước đó ta đã apply ConfigMap vào cluster. Hãy làm tương tự với Deployment manifest và Service manifest để xác nhận Catalog Service đọc đúng dữ liệu cấu hình từ ConfigMap hay không.

Trước tiên, ta phải đóng gói ứng dụng thành container image và nạp nó vào cluster. Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service (catalog-service), và chạy các lệnh sau:

```bash
$ ./gradlew bootBuildImage
$ minikube image load catalog-service --profile polar
```

Giờ ta đã sẵn sàng deploy ứng dụng vào cluster cục bộ bằng cách apply Deployment manifest và Service manifest:

```bash
$ kubectl apply -f k8s/deployment.yml -f k8s/service.yml
```

Bạn có thể kiểm tra khi nào Catalog Service đã khả dụng và sẵn sàng nhận request bằng lệnh này:

```text
$ kubectl get deploy -l app=catalog-service

NAME              READY   UP-TO-DATE   AVAILABLE   AGE
catalog-service   1/1     1            1           21s
```

Bên trong, Kubernetes dùng liveness probe và readiness probe mà ta đã cấu hình ở chương trước để suy ra sức khỏe của ứng dụng.

Tiếp theo, chuyển tiếp traffic từ máy cục bộ đến Kubernetes cluster bằng lệnh sau:

```text
$ kubectl port-forward service/catalog-service 9001:80
Forwarding from 127.0.0.1:9001 -> 9001
Forwarding from [::1]:9001 -> 9001
```

> **Lưu ý**
>
> Tiến trình khởi động bởi lệnh `kubectl port-forward` sẽ tiếp tục chạy cho đến khi bạn dừng nó bằng Ctrl-C.

Giờ bạn có thể gọi Catalog Service từ máy cục bộ ở port 9001, và request sẽ được chuyển tiếp đến đối tượng `Service` bên trong Kubernetes cluster. Mở cửa sổ Terminal mới, và gọi root endpoint do ứng dụng công bố để xác nhận giá trị `polar.greeting` chỉ định trong ConfigMap được dùng thay cho giá trị mặc định:

```text
$ http :9001/
Welcome to the book catalog from Kubernetes!
```

Hãy thử lấy cả danh sách sách từ catalog để xác nhận URL PostgreSQL chỉ định trong ConfigMap được dùng đúng:

```bash
$ http :9001/books
```

Khi test xong ứng dụng, dừng tiến trình port-forward (Ctrl-C) và xóa các đối tượng Kubernetes đã tạo. Mở cửa sổ Terminal, chuyển đến dự án Catalog Service (catalog-service), và chạy lệnh sau, nhưng giữ cluster chạy vì ta sẽ sớm dùng lại:

```bash
$ kubectl delete -f k8s
```

ConfigMap tiện lợi để cung cấp dữ liệu cấu hình cho ứng dụng chạy trên Kubernetes. Nhưng nếu ta phải truyền dữ liệu nhạy cảm thì sao? Trong phần tiếp theo, bạn sẽ thấy cách dùng Secret trong Kubernetes.

#### 14.2.2 Lưu thông tin nhạy cảm bằng Secret (hoặc không)

Phần quan trọng nhất của việc cấu hình ứng dụng là quản lý thông tin bí mật như password, certificate, token và key. Kubernetes cung cấp đối tượng Secret để chứa dữ liệu đó và truyền nó vào container.

*Secret* là một API object dùng để lưu và quản lý thông tin nhạy cảm, như password, OAuth token và ssh key. Pod có thể tiêu thụ Secret dưới dạng environment variable hoặc file cấu hình trong volume (https://kubernetes.io/docs/concepts/configuration/secret).

Điều khiến đối tượng này *bí mật* là quy trình dùng để quản lý nó. Tự bản thân, Secret giống hệt ConfigMap. Khác biệt duy nhất là dữ liệu trong Secret thường được encode Base64, một lựa chọn kỹ thuật để hỗ trợ file nhị phân. Bất kỳ đối tượng encode Base64 nào cũng có thể decode rất đơn giản. Một sai lầm phổ biến là nghĩ Base64 là một dạng mã hóa. Nếu chỉ nhớ một điều về Secret, hãy nhớ điều này: *Secret không hề bí mật!*

Cấu hình ta đang dùng để chạy Polar Bookshop trên Kubernetes cluster cục bộ dựa trên cùng credential mặc định dùng trong development, nên ta chưa cần Secret. Ta sẽ bắt đầu dùng chúng ở chương sau khi deploy ứng dụng lên production. Trước mắt, tôi muốn chỉ cho bạn cách tạo Secret. Sau đó tôi sẽ đi qua một số lựa chọn để đảm bảo chúng được bảo vệ đầy đủ.

Một cách tạo Secret là dùng Kubernetes CLI theo cách imperative. Mở cửa sổ Terminal và tạo một đối tượng Secret `test-credentials` cho một số credential test hư cấu (`user`/`password`).

```bash
$ kubectl create secret generic \  ❶
    test-credentials \  ❷
    --from-literal=test.username=user \  ❸
    --from-literal=test.password=password  ❹
```

❶ Tạo một secret loại generic với giá trị encode Base64

❷ Tên của Secret

❸ Thêm một giá trị bí mật cho test username

❹ Thêm một giá trị bí mật cho test password

Ta có thể xác nhận Secret đã được tạo thành công bằng lệnh sau:

```text
$ kubectl get secret test-credentials

NAME               TYPE     DATA   AGE
test-credentials   Opaque   2      73s
```

Ta cũng có thể lấy biểu diễn bên trong của Secret ở định dạng YAML quen thuộc bằng lệnh sau:

```yaml
$ kubectl get secret test-credentials -o yaml

apiVersion: v1  ❶
kind: Secret  ❷
metadata:
  name: test-credentials  ❸
type: Opaque
data:  ❹
  test.username: dXNlcg==
  test.password: cGFzc3dvcmQ=
```

❶ API version của các đối tượng Secret

❷ Loại đối tượng cần tạo

❸ Tên của Secret

❹ Phần chứa dữ liệu bí mật với giá trị encode Base64

Lưu ý là tôi đã sắp xếp lại đoạn YAML trên để dễ đọc hơn và bỏ bớt các trường bổ sung không liên quan đến nội dung đang bàn.

Tôi muốn nhắc lại: Secret không hề bí mật! Tôi có thể decode giá trị lưu trong Secret `test-credentials` bằng một lệnh đơn giản:

```text
$ echo 'cGFzc3dvcmQ=' | base64 --decode
password
```

Giống ConfigMap, Secret có thể được truyền vào container dưới dạng environment variable hoặc qua volume mount. Trong trường hợp thứ hai, bạn có thể mount chúng thành property file hoặc config tree. Ví dụ, Secret `test-credentials` sẽ được mount thành config tree vì nó gồm các cặp key/value chứ không phải một file.

Vì Secret không được mã hóa, ta không thể đưa chúng vào hệ thống version control. Platform engineer có trách nhiệm đảm bảo Secret được bảo vệ đầy đủ. Ví dụ, Kubernetes có thể được cấu hình để lưu Secret ở dạng mã hóa trong kho *etcd* nội bộ. Điều đó giúp bảo mật khi lưu trữ (security at rest), nhưng không giải quyết được vấn đề quản lý chúng trong hệ thống version control.

Bitnami đã giới thiệu dự án *Sealed Secrets* (https://github.com/bitnami-labs/sealed-secrets), nhằm mã hóa Secret và đưa chúng vào version control. Trước tiên bạn tạo một đối tượng `SealedSecret` đã mã hóa, bắt đầu từ các giá trị literal, tương tự như ta đã làm với Secret thường. Sau đó bạn đưa nó vào repository và đặt nó dưới version control một cách an toàn. Khi manifest `SealedSecret` được apply vào Kubernetes cluster, Sealed Secrets controller giải mã nội dung và sinh ra một đối tượng Secret chuẩn có thể dùng trong Pod.

Nếu secret của bạn được lưu trong một backend chuyên dụng như HashiCorp Vault hay Azure Key Vault thì sao? Khi đó, bạn có thể dùng một dự án như *External Secrets* (https://github.com/external-secrets/kubernetes-external-secrets). Đúng như tên gọi, dự án này cho phép bạn sinh Secret từ một nguồn bên ngoài. Đối tượng `ExternalSecret` có thể lưu an toàn trong repository và đặt dưới version control. Khi manifest `ExternalSecret` được apply vào Kubernetes cluster, External Secrets controller lấy giá trị từ nguồn bên ngoài được cấu hình và sinh ra một đối tượng Secret chuẩn có thể dùng trong Pod.

> **Lưu ý**
>
> Nếu muốn tìm hiểu thêm về cách bảo mật Kubernetes Secret, bạn có thể xem Chương 7 của *GitOps and Kubernetes* của Billy Yuen, Alexander Matyushentsev, Todd Ekenstam và Jesse Suen (Manning, 2021) và *Kubernetes Secrets Management* của Alex Soto Bueno và Andrew Block (Manning, 2022). Tôi sẽ không cung cấp thêm thông tin ở đây, vì đây thường là việc của platform team, không phải lập trình viên.

Khi bắt đầu dùng ConfigMap và Secret, ta phải quyết định dùng chính sách nào để cập nhật dữ liệu cấu hình và làm sao để ứng dụng dùng giá trị mới. Đó là chủ đề của phần tiếp theo.

#### 14.2.3 Refresh configuration lúc runtime với Spring Cloud Kubernetes

Khi dùng configuration service bên ngoài, có lẽ bạn sẽ muốn có cơ chế nạp lại ứng dụng khi configuration thay đổi. Ví dụ, khi dùng Spring Cloud Config, ta có thể implement cơ chế đó bằng Spring Cloud Bus.

Trong Kubernetes, ta cần cách tiếp cận khác. Khi bạn cập nhật ConfigMap hay Secret, Kubernetes lo việc cung cấp cho container phiên bản mới khi chúng được mount thành volume. Nếu bạn dùng environment variable, chúng sẽ không được thay bằng giá trị mới. Vì vậy ta thường ưu tiên giải pháp volume.

ConfigMap hay Secret đã cập nhật được cung cấp cho Pod khi chúng được mount thành volume, nhưng việc refresh configuration là trách nhiệm của từng ứng dụng. Mặc định, ứng dụng Spring Boot chỉ đọc dữ liệu cấu hình lúc khởi động. Có ba lựa chọn chính để refresh configuration khi nó được cung cấp qua ConfigMap và Secret:

- *Rolling restart*: Sau khi thay đổi ConfigMap hoặc Secret, có thể thực hiện rolling restart mọi Pod bị ảnh hưởng, khiến ứng dụng nạp lại toàn bộ dữ liệu cấu hình. Với lựa chọn này, các Kubernetes Pod vẫn immutable.
- *Spring Cloud Kubernetes Configuration Watcher*: Spring Cloud Kubernetes cung cấp một Kubernetes controller tên là Configuration Watcher, theo dõi các ConfigMap và Secret được mount thành volume vào ứng dụng Spring Boot. Tận dụng endpoint `/actuator/refresh` của Spring Boot Actuator hoặc Spring Cloud Bus, khi bất kỳ ConfigMap hay Secret nào được cập nhật, Configuration Watcher sẽ kích hoạt refresh configuration cho các ứng dụng bị ảnh hưởng.
- *Spring Cloud Kubernetes Config Server*: Spring Cloud Kubernetes cung cấp một configuration server hỗ trợ dùng ConfigMap và Secret làm một trong các nguồn dữ liệu cấu hình cho Spring Cloud Config. Bạn có thể dùng server như vậy để nạp configuration từ cả Git repository lẫn các đối tượng Kubernetes, với khả năng dùng cùng một cơ chế refresh cho cả hai.

Với Polar Bookshop, ta sẽ dùng lựa chọn đầu tiên và dựa vào Kustomize để kích hoạt restart ứng dụng mỗi khi có thay đổi mới được áp dụng cho ConfigMap hay Secret. Tôi sẽ mô tả chiến lược đó kỹ hơn ở phần sau của chương. Ở đây ta tập trung vào các tính năng của Spring Cloud Kubernetes và các dự án con của nó.

Spring Cloud Kubernetes (https://spring.io/projects/spring-cloud-kubernetes) là một dự án thú vị cung cấp tích hợp Spring Boot với Kubernetes API. Mục tiêu ban đầu của nó là giúp chuyển đổi từ kiến trúc microservices dựa trên Spring Cloud sang Kubernetes dễ dàng hơn. Nó cung cấp implementation cho các interface chuẩn của Spring Cloud dùng cho service discovery và load balancing để tích hợp với Kubernetes, và thêm hỗ trợ nạp configuration từ ConfigMap và Secret.

Nếu bạn làm dự án greenfield, bạn không cần Spring Cloud Kubernetes. Kubernetes cung cấp service discovery và load balancing một cách native, như bạn đã trải nghiệm ở Chương 7. Hơn nữa, Spring Boot hỗ trợ native configuration qua ConfigMap và Secret, nên kể cả trường hợp này cũng không cần Spring Cloud Kubernetes.

Khi migrate một dự án brownfield sang Kubernetes, và nó dùng các library như Spring Cloud Netflix Eureka cho service discovery và Spring Cloud Netflix Ribbon hay Spring Cloud Load Balancer cho load balancing, bạn có thể dùng Spring Cloud Kubernetes để chuyển đổi êm hơn. Tuy nhiên, tôi khuyên bạn refactor code để tận dụng tính năng service discovery và load balancing native của Kubernetes thay vì thêm Spring Cloud Kubernetes vào dự án.

Lý do chính tôi khuyên không dùng Spring Cloud Kubernetes trong các ứng dụng thông thường là nó đòi hỏi quyền truy cập Kubernetes API Server để quản lý Pod, Service, ConfigMap và Secret. Ngoài mối lo bảo mật khi cấp cho ứng dụng quyền truy cập các đối tượng nội bộ của Kubernetes, nó còn couple ứng dụng với Kubernetes một cách không cần thiết và ảnh hưởng đến khả năng bảo trì của giải pháp.

Khi nào thì dùng Spring Cloud Kubernetes là hợp lý? Một ví dụ: Spring Cloud Gateway có thể được tăng cường bằng Spring Cloud Kubernetes để kiểm soát service discovery và load balancing tốt hơn, gồm tự động đăng ký route mới dựa trên metadata của Service và lựa chọn chiến lược load balancing. Khi đó, bạn có thể dựa vào component Spring Cloud Kubernetes Discovery Server, giới hạn nhu cầu truy cập Kubernetes API chỉ ở discovery server.

Spring Cloud Kubernetes thực sự tỏa sáng khi implement các ứng dụng Kubernetes controller để thực hiện tác vụ quản trị trong cluster. Ví dụ, bạn có thể implement một controller theo dõi khi ConfigMap hay Secret thay đổi rồi kích hoạt refresh configuration trên ứng dụng dùng chúng. Thực tế, team Spring đã dùng Spring Cloud Kubernetes để xây một controller làm đúng việc đó: Configuration Watcher.

> **Lưu ý**
>
> Spring Cloud Kubernetes Configuration Watcher có sẵn dưới dạng container image trên Docker Hub. Nếu muốn biết thêm về cách nó hoạt động và cách deploy, bạn có thể xem tài liệu chính thức (https://spring.io/projects/spring-cloud-kubernetes).

Ngoài Configuration Watcher, Spring Cloud Kubernetes còn cung cấp các ứng dụng dùng ngay tiện lợi khác để giải quyết các mối quan tâm phổ biến của hệ thống phân tán trong Kubernetes. Một trong số đó là configuration server xây trên Spring Cloud Config và mở rộng chức năng để hỗ trợ đọc dữ liệu cấu hình từ ConfigMap và Secret. Nó có tên là Spring Cloud Kubernetes Config Server.

Bạn có thể dùng trực tiếp ứng dụng này (container image được publish trên Docker Hub) và deploy nó trên Kubernetes theo hướng dẫn trong tài liệu chính thức (https://spring.io/projects/spring-cloud-kubernetes).

Một cách khác là dùng mã nguồn của nó trên GitHub làm nền để xây configuration server nhận biết Kubernetes của riêng bạn. Ví dụ, như đã giải thích ở phần trước của chương, bạn có thể muốn bảo vệ nó bằng HTTP Basic authentication. Khi đó, bạn có thể dùng kinh nghiệm làm việc với Spring Cloud Config và xây một phiên bản nâng cao của Config Service cho Polar Bookshop trên nền Spring Cloud Kubernetes Config Server.

Trong phần tiếp theo, tôi sẽ giới thiệu Kustomize để quản lý cấu hình deployment trong Kubernetes.

### 14.3 Quản lý configuration bằng Kustomize

Kubernetes cung cấp nhiều tính năng hữu ích để chạy ứng dụng cloud native. Tuy vậy, nó đòi hỏi viết nhiều manifest YAML, đôi khi dư thừa và không dễ quản lý trong tình huống thực tế. Sau khi gom các manifest cần để deploy một ứng dụng, ta đối mặt với thêm những thách thức. Làm sao đổi giá trị trong ConfigMap tùy theo môi trường? Làm sao đổi phiên bản container image? Còn Secret và volume? Có thể cập nhật cấu hình health probe không?

Nhiều công cụ đã ra đời trong vài năm gần đây để cải thiện cách ta cấu hình và deploy workload trong Kubernetes. Với hệ thống Polar Bookshop, ta muốn một công cụ cho phép xử lý nhiều Kubernetes manifest như một thực thể duy nhất và tùy biến một phần cấu hình tùy theo môi trường nơi ứng dụng được deploy.

Kustomize ([https://kustomize.io](https://kustomize.io/)) là công cụ declarative giúp cấu hình deployment cho các môi trường khác nhau theo cách xếp lớp (layering). Nó tạo ra các Kubernetes manifest chuẩn, và được tích hợp sẵn trong Kubernetes CLI (kubectl), nên bạn không cần cài gì thêm.

> **Lưu ý**
>
> Các lựa chọn phổ biến khác để quản lý cấu hình deployment trong Kubernetes là ytt trong bộ Carvel (https://carvel.dev/ytt) và Helm ([https://helm.sh](https://helm.sh/)).

Phần này sẽ chỉ cho bạn các tính năng chính của Kustomize. Trước tiên bạn thấy cách *compose* (ghép) các Kubernetes manifest liên quan và xử lý chúng như một đơn vị. Sau đó tôi sẽ chỉ cách Kustomize sinh ConfigMap cho bạn từ một property file. Cuối cùng, tôi sẽ hướng dẫn một loạt tùy biến mà ta áp dụng lên các manifest base trước khi deploy workload vào môi trường staging. Chương sau sẽ mở rộng và đề cập đến kịch bản production.

Trước khi tiếp tục, hãy đảm bảo minikube cluster cục bộ vẫn đang chạy và các backing service của Polar Bookshop đã được deploy đúng. Nếu chưa, chạy `./create-cluster.sh` từ polar-deployment/kubernetes/platform/development.

> **Lưu ý**
>
> Các platform service chỉ được công bố bên trong cluster. Nếu muốn truy cập chúng từ máy cục bộ, bạn có thể dùng tính năng port-forwarding đã học ở Chương 7. Bạn có thể dùng GUI của Octant hoặc CLI (`kubectl port-forward service/polar-postgres 5432:5432`).

Giờ mọi backing service đã sẵn sàng, hãy xem cách quản lý và cấu hình một ứng dụng Spring Boot bằng Kustomize.

#### 14.3.1 Dùng Kustomize để quản lý và cấu hình ứng dụng Spring Boot

Đến giờ, ta deploy ứng dụng lên Kubernetes bằng cách apply nhiều Kubernetes manifest. Ví dụ, deploy Catalog Service đòi hỏi apply các manifest ConfigMap, Deployment và Service vào cluster. Khi dùng Kustomize, bước đầu tiên là ghép các manifest liên quan lại để xử lý chúng như một đơn vị. Kustomize làm điều đó qua resource `Kustomization`. Cuối cùng, ta muốn để Kustomize quản lý, xử lý và sinh Kubernetes manifest cho ta.

Hãy xem nó hoạt động thế nào. Mở dự án Catalog Service (catalog-service) và tạo file kustomization.yml trong thư mục k8s. Đây sẽ là điểm vào của Kustomize.

Trước tiên ta chỉ cho Kustomize biết nên dùng những Kubernetes manifest nào làm nền cho các tùy biến sau này. Hiện giờ, ta dùng Deployment manifest và Service manifest hiện có.

**Listing 14.4 Định nghĩa các Kubernetes manifest base cho Kustomize**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1  ❶
kind: Kustomization  ❷

resources:  ❸
  - deployment.yml
  - service.yml
```

❶ API version của Kustomize

❷ Loại resource được manifest định nghĩa

❸ Các Kubernetes manifest mà Kustomize cần quản lý và xử lý

Có thể bạn thắc mắc vì sao ta không đưa ConfigMap vào. Tôi rất vui vì bạn hỏi! Ta có thể đưa file configmap.yml đã tạo ở phần trước của chương vào, nhưng Kustomize có cách tốt hơn. Thay vì tham chiếu trực tiếp một ConfigMap, ta có thể cung cấp một property file và để Kustomize dùng nó sinh ra ConfigMap. Hãy xem cách làm.

Trước tiên, hãy chuyển phần thân của ConfigMap đã tạo (configmap.yml) sang file application.yml mới trong thư mục k8s.

**Listing 14.5 Các configuration property được cung cấp qua ConfigMap**

```yaml
polar:
  greeting: Welcome to the book catalog from Kubernetes!
spring:
  datasource:
    url: jdbc:postgresql://polar-postgres/polardb_catalog
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://polar-keycloak/realms/PolarBookshop
```

Sau đó xóa file configmap.yml. Ta không cần nó nữa. Cuối cùng, cập nhật file kustomization.yml để sinh ConfigMap `catalog-config` từ file application.yml vừa tạo.

**Listing 14.6 Để Kustomize sinh ConfigMap từ property file**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - deployment.yml
  - service.yml

configMapGenerator:  ❶
  - name: catalog-config
    files:  ❷
      - application.yml
    options:
      labels:  ❸
        app: catalog-service
```

❶ Phần chứa thông tin để sinh ConfigMap

❷ Dùng một property file làm nguồn cho ConfigMap

❸ Định nghĩa các label gán cho ConfigMap được sinh ra

> **Lưu ý**
>
> Tương tự, Kustomize cũng có thể sinh Secret từ giá trị literal hoặc file.

Hãy tạm dừng và xác nhận những gì đã làm hoạt động đúng. Cluster cục bộ của bạn lẽ ra đã có container image Catalog Service từ trước. Nếu chưa, hãy build container image (`./gradlew bootBuildImage`), và nạp nó vào minikube (`minikube image load catalog-service --profile polar`).

Tiếp theo, mở cửa sổ Terminal, chuyển đến dự án Catalog Service (catalog-service), và deploy ứng dụng bằng Kubernetes CLI quen thuộc. Khi apply Kubernetes manifest chuẩn, ta dùng flag `-f`. Khi apply một `Kustomization`, ta dùng flag `-k`:

```bash
$ kubectl apply -k k8s
```

Kết quả cuối cùng sẽ giống như khi apply trực tiếp Kubernetes manifest, nhưng lần này Kustomize xử lý tất cả qua resource `Kustomization`.

Để hoàn tất việc kiểm chứng, dùng chiến lược port-forwarding để công bố ứng dụng Catalog Service ra máy cục bộ (`kubectl port-forward service/catalog-service 9001:80`). Sau đó mở cửa sổ Terminal mới, và đảm bảo root endpoint trả về message được cấu hình qua ConfigMap do Kustomize sinh ra:

```text
$ http :9001/
Welcome to the book catalog from Kubernetes!
```

ConfigMap và Secret do Kustomize sinh ra được đặt tên với một hậu tố duy nhất (một *hash*) khi được deploy. Bạn có thể xác nhận tên thực được gán cho ConfigMap `catalog-config` bằng lệnh sau:

```text
$ kubectl get cm -l app=catalog-service

NAME                        DATA   AGE
catalog-config-btcmff5d78   1      7m58s
```

Mỗi khi bạn cập nhật đầu vào của generator, Kustomize tạo một manifest mới với hash khác, kích hoạt *rolling restart* các container đang mount ConfigMap hoặc Secret đã cập nhật thành volume. Đó là cách rất tiện để đạt được việc refresh configuration tự động mà không cần implement hay cấu hình thêm component nào.

Hãy xác nhận điều đó đúng. Trước tiên, cập nhật giá trị property `polar.greeting` trong file application.yml mà Kustomize dùng để sinh ConfigMap.

**Listing 14.7 Cập nhật configuration đầu vào của ConfigMap generator**

```yaml
polar:
  greeting: Welcome to the book catalog from a development Kubernetes environment!
...
```

Sau đó apply lại `Kustomization` (`kubectl apply -k k8s`). Kustomize sẽ sinh một ConfigMap mới với hash hậu tố khác, kích hoạt rolling restart mọi instance Catalog Service. Trong trường hợp này chỉ có một instance đang chạy. Ở production sẽ có nhiều hơn. Việc các instance được restart từng cái một nghĩa là cập nhật diễn ra với zero downtime, đúng mục tiêu của chúng ta trên cloud. Root endpoint của Catalog Service giờ sẽ trả về message mới:

```text
$ http :9001/
Welcome to the book catalog from a development Kubernetes environment!
```

Nếu tò mò, bạn có thể so kết quả này với điều xảy ra khi cập nhật ConfigMap mà không dùng Kustomize. Kubernetes sẽ cập nhật volume được mount vào container Catalog Service, nhưng ứng dụng sẽ không được restart và vẫn trả về giá trị cũ.

> **Lưu ý**
>
> Tùy yêu cầu, bạn có thể cần tránh rolling restart và để ứng dụng nạp lại configuration lúc runtime. Khi đó, bạn có thể tắt chiến lược hậu tố hash bằng generator option `disableNameSuffixHash: true` và có thể dựa vào thứ như Spring Cloud Kubernetes Configuration Watcher để thông báo cho ứng dụng mỗi khi ConfigMap hay Secret thay đổi.

Khi thử nghiệm xong thiết lập Kustomize, bạn có thể dừng tiến trình port-forwarding (Ctrl-C) và undeploy Catalog Service (`kubectl delete -k k8s`).

Vì đã chuyển từ Kubernetes manifest thuần sang Kustomize, ta còn phải cập nhật vài thứ. Ở Chương 7, ta đã dùng Tilt để có workflow phát triển tốt hơn khi làm việc cục bộ trên Kubernetes. Tilt hỗ trợ Kustomize, nên ta có thể cấu hình để nó deploy ứng dụng qua resource `Kustomization` thay vì qua Kubernetes manifest thuần. Hãy cập nhật Tiltfile trong dự án Catalog Service như sau.

**Listing 14.8 Cấu hình Tilt để deploy Catalog Service bằng Kustomize**

```python
custom_build(
    ref = 'catalog-service',
    command = './gradlew bootBuildImage --imageName $EXPECTED_REF',
    deps = ['build.gradle', 'src']
)

k8s_yaml(kustomize('k8s'))  ❶

k8s_resource('catalog-service', port_forwards=['9001'])
```

❶ Chạy ứng dụng từ Kustomization nằm trong thư mục k8s

Cuối cùng, ta cần cập nhật bước validate manifest trong commit stage workflow của Catalog Service, nếu không nó sẽ fail ở lần push thay đổi tiếp theo lên GitHub. Trong dự án Catalog Service, mở file commit-stage.yml (`.github/workflows`) và cập nhật như sau.

**Listing 14.9 Dùng Kubeval để validate các manifest do Kustomize sinh ra**

```yaml
name: Commit Stage
on: push
...
jobs:
  build:
    name: Build and Test
    ...
    steps:
      ...
      - name: Validate Kubernetes manifests
        uses: stefanprodan/kube-tools@v1
        with:
          kubectl: 1.24.3
          kubeval: 0.16.1
          command: |
            kustomize build k8s | kubeval --strict -  ❶
```

❶ Dùng Kustomize để sinh manifest rồi validate chúng bằng Kubeval

Đến giờ, lợi ích đáng kể nhất ta nhận được từ Kustomize là tự động rolling restart ứng dụng khi ConfigMap hoặc Secret được cập nhật. Trong phần tiếp theo, bạn sẽ tìm hiểu thêm về Kustomize và khám phá các tính năng mạnh mẽ của nó để quản lý các cấu hình Kubernetes khác nhau tùy theo môi trường deployment.

#### 14.3.2 Quản lý cấu hình Kubernetes cho nhiều môi trường bằng Kustomize

Trong quá trình phát triển, ta đã tuân theo phương pháp luận 15-Factor và đưa ra ngoài (externalize) cấu hình cho mọi khía cạnh của ứng dụng có thể thay đổi giữa các deployment ở những môi trường khác nhau. Bạn đã thấy cách dùng property file, environment variable, configuration service và ConfigMap. Tôi cũng đã chỉ cách dùng Spring profile để tùy biến cấu hình ứng dụng theo môi trường deployment. Giờ ta cần tiến thêm một bước và định ra chiến lược tùy biến toàn bộ cấu hình deployment tùy theo nơi ta deploy ứng dụng.

Ở phần trước, bạn đã học cách ghép và xử lý các Kubernetes manifest cùng nhau qua resource `Kustomization`. Với mỗi môi trường, ta có thể chỉ định các *patch* để áp dụng thay đổi hoặc cấu hình bổ sung lên trên những manifest cơ bản đó. Mọi bước tùy biến bạn thấy trong phần này sẽ được áp dụng mà không thay đổi gì trong mã nguồn ứng dụng, dùng chính các release artifact đã tạo trước đó. Đó là một khái niệm rất mạnh và là một trong những đặc trưng chính của ứng dụng cloud native.

Cách tiếp cận tùy biến cấu hình của Kustomize dựa trên khái niệm *base* và *overlay*. Thư mục k8s ta đã tạo trong dự án Catalog Service có thể coi là một *base*: một thư mục có file kustomization.yml kết hợp các Kubernetes manifest và tùy biến. *Overlay* là một thư mục khác có file kustomization.yml. Điều làm nó đặc biệt là nó định nghĩa các tùy biến dựa trên một hay nhiều base và kết hợp chúng. Từ cùng một base, bạn có thể chỉ định overlay cho từng môi trường deployment (như development, test, staging và production).

Như hình 14.3, mỗi `Kustomization` gồm một file kustomization.yml. Cái đóng vai trò *base* ghép nhiều Kubernetes resource như Deployment, Service và ConfigMap. Ngoài ra, nó không biết đến các overlay, nên hoàn toàn độc lập với chúng. Các *overlay* dùng một hay nhiều *base* làm nền và cung cấp cấu hình bổ sung qua patch.

![Hình 14.3. Base của Kustomize có thể dùng làm nền cho các tùy biến tiếp theo (overlay) tùy theo môi trường deployment](images/14-configuration-and-secrets-management/fig-03.png)

*Hình 14.3. Base của Kustomize có thể dùng làm nền cho các tùy biến tiếp theo (overlay) tùy theo môi trường deployment.*

Base và overlay có thể được định nghĩa trong cùng repository hoặc khác repository. Với hệ thống Polar Bookshop, ta sẽ dùng thư mục k8s trong mỗi dự án ứng dụng làm base và định nghĩa overlay trong repository `polar-deployment`. Tương tự những gì bạn đã học ở Chương 3 về codebase của ứng dụng, bạn có thể quyết định giữ cấu hình deployment trong cùng repository với ứng dụng hay không. Tôi quyết định dùng repository riêng vì một số lý do:

- Cho phép điều khiển việc deploy mọi thành phần hệ thống từ một nơi duy nhất.
- Cho phép version control, auditing và kiểm tra tuân thủ (compliance) tập trung trước khi deploy bất cứ thứ gì lên production.
- Phù hợp với cách tiếp cận GitOps, trong đó các tác vụ delivery và deployment được tách rời.

Ví dụ, hình 14.4 cho thấy các manifest Kustomize có thể được tổ chức thế nào trong trường hợp Catalog Service, với base và overlay nằm ở hai repository riêng.

![Hình 14.4. Base và overlay của Kustomize có thể lưu trong cùng một repository hoặc hai repository riêng; overlay dùng để tùy biến deployment cho các môi trường khác nhau](images/14-configuration-and-secrets-management/fig-04.png)

*Hình 14.4. Base và overlay của Kustomize có thể lưu trong cùng một repository hoặc hai repository riêng. Overlay có thể dùng để tùy biến deployment cho các môi trường khác nhau.*

Một quyết định khác là giữ các Kubernetes manifest base cùng mã nguồn ứng dụng hay chuyển chúng sang deployment repository. Tôi quyết định chọn cách đầu cho ví dụ Polar Bookshop, tương tự như ta đã làm với các configuration property mặc định. Một lợi ích là việc chạy từng ứng dụng trên Kubernetes cluster cục bộ khi phát triển trở nên đơn giản, hoặc trực tiếp hoặc dùng Tilt. Tùy yêu cầu, bạn có thể chọn cách này hay cách kia. Cả hai đều hợp lệ và được dùng trong thực tế.

> **Patch và template**
>
> Cách tùy biến cấu hình của Kustomize dựa trên việc áp dụng patch. Nó khá trái ngược với cách Helm hoạt động ([https://helm.sh](https://helm.sh/)). Helm yêu cầu bạn template hóa mọi phần của manifest mà bạn muốn thay đổi (kết quả là YAML không hợp lệ). Sau đó, bạn cung cấp các giá trị khác nhau cho những template đó ở mỗi môi trường. Nếu một trường không được template hóa, bạn không thể tùy biến giá trị của nó. Vì vậy, không hiếm khi người ta dùng Helm và Kustomize nối tiếp nhau để bù khuyết điểm cho nhau. Cả hai cách đều có ưu và nhược điểm.
>
> Trong sách này tôi quyết định dùng Kustomize vì nó có sẵn trong Kubernetes CLI, làm việc với file YAML hợp lệ, và hoàn toàn declarative. Helm mạnh hơn và còn xử lý được việc rollout và upgrade ứng dụng phức tạp mà Kubernetes không hỗ trợ native. Mặt khác, nó có đường cong học tập dốc, giải pháp template của nó có một số hạn chế, và nó không declarative.
>
> Một lựa chọn khác là ytt trong bộ Carvel (https://carvel.dev/ytt). Nó mang lại trải nghiệm vượt trội, hỗ trợ cả patch lẫn template, làm việc với file YAML hợp lệ, và chiến lược template của nó vững chắc hơn. Làm quen với ytt tốn công hơn một chút so với Kustomize, nhưng đáng công. Vì coi YAML là công dân hạng nhất, ytt có thể dùng để cấu hình và tùy biến bất kỳ file YAML nào, kể cả ngoài Kubernetes. Bạn dùng GitHub Actions workflow? Ansible playbook? Jenkins pipeline? Bạn có thể dùng ytt trong mọi tình huống đó.

Hãy xét Catalog Service. Ta đã có cấu hình deployment base được ghép bằng Kustomize. Nó nằm trong repository của dự án ở một thư mục riêng (catalog-service/k8s). Giờ hãy định nghĩa một overlay để tùy biến deployment cho staging.

#### 14.3.3 Định nghĩa configuration overlay cho staging

Ở các phần trước, ta đã dùng Kustomize để quản lý cấu hình Catalog Service trong môi trường development cục bộ. Các manifest đó sẽ là *base* cho nhiều tùy biến áp dụng cho từng môi trường dưới dạng *overlay*. Vì ta sẽ định nghĩa overlay trong repository `polar-deployment` còn base nằm trong repository `catalog-service`, mọi manifest của Catalog Service phải có trên nhánh main ở remote. Nếu chưa làm, hãy push mọi thay đổi đã áp dụng cho dự án Catalog Service lên remote repository trên GitHub.

> **Lưu ý**
>
> Như tôi đã giải thích ở Chương 2, tôi mong bạn đã tạo repository riêng trên GitHub cho mỗi dự án trong hệ thống Polar Bookshop. Trong chương này ta chỉ làm việc với repository `polar-deployment` và `catalog-service`, nhưng bạn cũng nên đã tạo repository cho `edge-service`, `order-service` và `dispatcher-service`.

Như đã đề cập, ta sẽ lưu mọi configuration overlay trong repository `polar-deployment`. Trong phần này và các phần sau, ta sẽ định nghĩa overlay cho môi trường staging. Chương sau sẽ đề cập production.

Hãy tạo thư mục mới kubernetes/applications trong repository `polar-deployment`. Ta sẽ dùng nó để chứa các tùy biến cho mọi ứng dụng trong hệ thống Polar Bookshop. Trong đường dẫn mới tạo, thêm thư mục catalog-service, nơi chứa mọi overlay để tùy biến deployment Catalog Service ở các môi trường khác nhau. Cụ thể, ta muốn chuẩn bị deployment ở staging, nên hãy tạo thư mục “staging” cho Catalog Service.

Mọi tùy biến (base hay overlay) đều cần file kustomization.yml. Hãy tạo một file cho staging overlay của Catalog Service (polar-deployment/kubernetes/applications/catalog-service/staging). Việc cấu hình đầu tiên là tham chiếu đến các manifest base.

Nếu đã làm theo, mã nguồn Catalog Service của bạn hẳn đang được theo dõi trong repository `catalog-service` trên GitHub. Tham chiếu đến remote base cần trỏ đến thư mục chứa file kustomization.yml, ở đây là k8s. Ngoài ra, ta nên tham chiếu một tag hoặc digest cụ thể cho phiên bản muốn deploy. Ta sẽ bàn về release strategy và versioning ở chương sau, nên hiện tại cứ trỏ đến nhánh `main`. URL cuối cùng sẽ dạng `github.com/<your_github_username>/catalog-service/k8s?ref=main`. Ví dụ, với tôi là `github.com/polarbookshop/catalog-service/k8s?ref=main`.

**Listing 14.10 Định nghĩa overlay cho staging trên một remote base**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:  ❶
  - github.com/<your_github_username>/catalog-service/k8s?ref=main
```

❶ Dùng các manifest trong repo Catalog Service của bạn trên GitHub làm base cho các tùy biến tiếp theo

> **Lưu ý**
>
> Tôi giả sử mọi repository GitHub bạn tạo cho Polar Bookshop đều truy cập công khai được. Nếu không, bạn có thể vào trang repository cụ thể trên GitHub và mở phần Settings của repository đó. Sau đó cuộn xuống cuối trang settings, và chuyển package sang công khai bằng cách nhấp nút Change Visibility.

Giờ ta đã có thể deploy Catalog Service từ staging overlay bằng Kubernetes CLI, nhưng kết quả sẽ không khác gì dùng trực tiếp base. Hãy bắt đầu áp dụng một số tùy biến riêng cho deployment staging.

#### 14.3.4 Tùy biến environment variable

Tùy biến đầu tiên ta có thể áp dụng là một environment variable để kích hoạt Spring profile `staging` cho Catalog Service. Hầu hết tùy biến có thể áp dụng qua patch theo chiến lược merge. Giống như Git merge thay đổi từ các nhánh khác nhau, Kustomize tạo ra các Kubernetes manifest cuối cùng với thay đổi đến từ những file `Kustomization` khác nhau (một hay nhiều base và một overlay).

Best practice khi định nghĩa patch Kustomize là giữ chúng nhỏ và tập trung. Để tùy biến environment variable, tạo file patch-env.yml trong staging overlay của Catalog Service (kubernetes/applications/catalog-service/staging). Ta cần chỉ định một số thông tin ngữ cảnh để Kustomize biết áp dụng patch vào đâu và merge thay đổi thế nào. Khi patch dùng để tùy biến container, Kustomize yêu cầu ta chỉ định kind và name của Kubernetes resource (ở đây là `Deployment`) và tên container. Lựa chọn tùy biến này gọi là *strategic merge patch*.

**Listing 14.11 Patch để tùy biến environment variable**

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

❶ Định nghĩa những Spring profile nào cần được kích hoạt

Tiếp theo ta cần chỉ cho Kustomize áp dụng patch. Trong file kustomization.yml của staging overlay cho Catalog Service, liệt kê file patch-env.yml như sau.

**Listing 14.12 Để Kustomize áp dụng patch cho environment variable**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=main

patchesStrategicMerge:  ❶
  - patch-env.yml  ❷
```

❶ Phần chứa danh sách patch cần áp dụng lên các manifest base theo chiến lược strategic merge

❷ Patch để tùy biến environment variable truyền vào container Catalog Service

Bạn có thể dùng cùng cách này để tùy biến nhiều khía cạnh của một Deployment, như số replica, liveness probe, readiness probe, timeout graceful shutdown, environment variable, volume, v.v. Trong phần tiếp theo, tôi sẽ chỉ cách tùy biến ConfigMap.

#### 14.3.5 Tùy biến ConfigMap

`Kustomization` base của Catalog Service chỉ cho Kustomize sinh ConfigMap `catalog-config` từ file application.yml. Để tùy biến giá trị trong ConfigMap đó, ta có hai lựa chọn chính: thay toàn bộ ConfigMap hoặc chỉ ghi đè những giá trị cần khác ở staging. Trong trường hợp thứ hai, nói chung ta có thể dựa vào một số chiến lược patch nâng cao của Kustomize để ghi đè các giá trị cụ thể trong ConfigMap.

Khi làm việc với Spring Boot, ta có thể tận dụng sức mạnh của Spring profile. Thay vì cập nhật giá trị trong ConfigMap hiện có, ta có thể thêm file application-staging.yml, mà ta biết là có độ ưu tiên cao hơn application.yml khi profile `staging` được kích hoạt. Kết quả cuối cùng là một ConfigMap chứa cả hai file.

Trước tiên, hãy tạo file application-staging.yml trong staging overlay của Catalog Service. Ta sẽ dùng property file này để định nghĩa giá trị khác cho property `polar.greeting`. Vì ta dùng chính minikube cluster trước đó làm môi trường staging, URL đến backing service và credential sẽ giống môi trường development. Trong thực tế, giai đoạn này sẽ có nhiều tùy biến hơn.

**Listing 14.13 Cấu hình riêng cho staging của Catalog Service**

```yaml
polar:
  greeting: Welcome to the book catalog from a staging Kubernetes environment!
```

Tiếp theo ta có thể dựa vào ConfigMap Generator của Kustomize để kết hợp file application-staging.yml (định nghĩa trong staging overlay) với file application.yml (định nghĩa trong `Kustomization` base) trong cùng ConfigMap `catalog-config`. Hãy cập nhật file kustomization.yml của staging overlay như sau.

**Listing 14.14 Merge các property file trong cùng một ConfigMap**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=main

patchesStrategicMerge:
  - patch-env.yml

configMapGenerator:
  - behavior: merge  ❶
    files:
      - application-staging.yml  ❷
    name: catalog-config  ❸
```

❶ Merge ConfigMap này với ConfigMap định nghĩa trong Kustomization base

❷ Property file bổ sung được thêm vào ConfigMap

❸ Cùng tên ConfigMap dùng trong Kustomization base

Vậy là xong phần ConfigMap. Phần tiếp theo sẽ trình bày cách cấu hình tên image và phiên bản cần deploy.

#### 14.3.6 Tùy biến tên và phiên bản image

Deployment manifest base định nghĩa trong repository Catalog Service (catalog-service/k8s/deployment.yml) được cấu hình dùng container image cục bộ và không chỉ định số phiên bản (nghĩa là tag `latest` được dùng). Điều đó tiện trong giai đoạn phát triển, nhưng không dùng được cho các môi trường deployment khác.

Nếu đã làm theo, mã nguồn Catalog Service của bạn hẳn đang được theo dõi trong repository `catalog-service` trên GitHub và có container image `ghcr.io/<your_github_username>/catalog-service:latest` được publish lên GitHub Container Registry (theo Commit Stage workflow). Chương sau sẽ đề cập release strategy và versioning. Trước đó, ta vẫn dùng tag `latest`. Còn về tên image, đã đến lúc pull container image từ registry thay vì dùng image cục bộ.

> **Lưu ý**
>
> Image publish lên GitHub Container Registry sẽ có cùng visibility với GitHub code repository tương ứng. Tôi giả sử mọi image ta build cho Polar Bookshop đều truy cập công khai được qua GitHub Container Registry. Nếu không, bạn có thể vào trang repository cụ thể trên GitHub và mở phần Packages của repository đó. Sau đó chọn Package Settings ở menu bên, cuộn xuống cuối trang settings, và chuyển package sang công khai bằng cách nhấp nút Change Visibility.

Tương tự như đã làm với environment variable, ta có thể dùng patch để đổi image mà resource Deployment của Catalog Service dùng. Tuy nhiên, vì đây là tùy biến rất phổ biến và cần thay đổi mỗi khi ta giao phiên bản mới của ứng dụng, Kustomize cung cấp cách tiện hơn để khai báo tên image và phiên bản muốn dùng cho mỗi container. Hơn nữa, ta có thể cập nhật trực tiếp file kustomization.yml hoặc dựa vào Kustomize CLI (được cài như một phần của Kubernetes CLI). Hãy thử cách sau.

Mở cửa sổ Terminal, chuyển đến staging overlay của Catalog Service (kubernetes/applications/catalog-service/staging), và chạy lệnh sau để định nghĩa image và phiên bản dùng cho container `catalog-service`. Nhớ thay `<your_github_username>` bằng username GitHub của bạn viết thường:

```bash
$ kustomize edit set image \
    catalog-service=ghcr.io/<your_github_username>/catalog-service:latest
```

Lệnh này sẽ tự động cập nhật file kustomization.yml với cấu hình mới, như bạn thấy trong listing sau.

**Listing 14.15 Cấu hình tên image và phiên bản cho container**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=main

patchesStrategicMerge:
  - patch-env.yml

configMapGenerator:
  - behavior: merge
    files:
      - application-staging.yml
    name: catalog-config

images:
  - name: catalog-service  ❶
    newName: ghcr.io/<your_github_username>/catalog-service  ❷
    newTag: latest  ❸
```

❶ Tên container như định nghĩa trong Deployment manifest

❷ Tên image mới cho container (với username GitHub viết thường)

❸ Tag mới cho container

Trong phần tiếp theo, tôi sẽ chỉ cách cấu hình số replica cần deploy.

#### 14.3.7 Tùy biến số replica

Ứng dụng cloud native nên highly available, mà Catalog Service thì chưa. Đến giờ ta chỉ deploy một instance ứng dụng. Điều gì xảy ra nếu nó crash hoặc tạm thời không khả dụng do workload cao? Ta sẽ không dùng được ứng dụng nữa. Không resilient lắm, đúng không? Ngoài những thứ khác, môi trường staging là nơi tốt để test hiệu năng và tính sẵn sàng. Tối thiểu, ta nên có hai instance đang chạy. Kustomize cung cấp cách tiện lợi để cập nhật số replica cho một Pod.

Mở file kustomization.yml trong staging overlay của Catalog Service (kubernetes/applications/catalog-service/staging) và cấu hình hai replica cho ứng dụng.

**Listing 14.16 Cấu hình replica cho container Catalog Service**

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization

resources:
  - github.com/<your_github_username>/catalog-service/k8s?ref=main

patchesStrategicMerge:
  - patch-env.yml

configMapGenerator:
  - behavior: merge
    files:
      - application-staging.yml
    name: catalog-config

images:
  - name: catalog-service
    newName: ghcr.io/<your_github_username>/catalog-service
    newTag: latest

replicas:
  - name: catalog-service  ❶
    count: 2  ❷
```

❶ Tên Deployment cần định nghĩa số replica

❷ Số replica

Cuối cùng đã đến lúc deploy Catalog Service và test cấu hình do staging overlay cung cấp. Để đơn giản, ta sẽ dùng chính minikube cluster cục bộ đã dùng đến giờ làm môi trường staging. Nếu minikube cluster trước đó vẫn đang chạy thì bạn sẵn sàng rồi. Nếu không, khởi động nó bằng cách chạy `./create-cluster.sh` từ polar-deployment/kubernetes/platform/development. Script sẽ dựng một Kubernetes cluster và deploy các backing service mà Polar Bookshop cần.

Sau đó mở cửa sổ Terminal, chuyển đến thư mục staging overlay của Catalog Service (applications/catalog-service/staging), và chạy lệnh sau để deploy ứng dụng qua Kustomize:

```bash
$ kubectl apply -k .
```

Bạn có thể theo dõi kết quả thao tác qua Kubernetes CLI (`kubectl get pod -l app=catalog-service`) hoặc GUI của Octant (xem Chương 7 để biết thêm). Khi ứng dụng đã khả dụng và sẵn sàng, ta có thể xem log ứng dụng bằng CLI:

```bash
$ kubectl logs deployment/catalog-service
```

Một trong những log event đầu tiên của Spring Boot sẽ cho biết profile `staging` đã được bật, đúng như ta cấu hình trong staging overlay qua patch. Ứng dụng không được công bố ra ngoài cluster, nhưng bạn có thể dùng chức năng port-forwarding để chuyển tiếp traffic từ môi trường cục bộ ở port 9001 đến Service đang chạy trong cluster ở port 80:

```bash
$ kubectl port-forward service/catalog-service 9001:80
```

Tiếp theo, mở cửa sổ Terminal mới và gọi root endpoint của ứng dụng:

```text
$ http :9001
Welcome to the book catalog from a staging Kubernetes environment!
```

Kết quả là message tùy chỉnh ta đã định nghĩa trong file application-staging.yml cho property `polar.greeting`. Đúng như ta mong đợi.

> **Lưu ý**
>
> Đáng chú ý là nếu gửi request `GET` đến `:9001/books`[,] bạn sẽ nhận được danh sách rỗng. Ở staging, ta chưa bật profile `testdata`, profile điều khiển việc sinh sách lúc khởi động. Ta chỉ muốn điều đó ở môi trường development hoặc test.

Tùy biến cuối cùng ta áp dụng cho staging overlay là số replica cần deploy. Hãy xác nhận bằng lệnh sau:

```text
$ kubectl get pod -l app=catalog-service

NAME                               READY   STATUS    RESTARTS   AGE
catalog-service-6c5fc7b955-9kvgf   1/1     Running   0          3m94s
catalog-service-6c5fc7b955-n7rgl   1/1     Running   0          3m94s
```

Kubernetes được thiết kế để đảm bảo tính sẵn sàng của mỗi ứng dụng. Nếu đủ tài nguyên, nó sẽ cố deploy hai replica trên hai node khác nhau. Nếu một node crash, ứng dụng vẫn khả dụng trên node kia. Đồng thời, Kubernetes lo deploy instance thứ hai ở nơi khác để đảm bảo luôn có hai replica đang chạy. Bạn có thể kiểm tra mỗi Pod được cấp phát trên node nào bằng `kubectl get pod -o wide`. Trong trường hợp của ta, minikube cluster chỉ có một node, nên cả hai instance sẽ được deploy cùng nhau.

Nếu tò mò, bạn cũng có thể thử cập nhật file application-staging.yml, apply lại `Kustomization` vào cluster (`kubectl apply -k .`), và xem các Pod Catalog Service được restart lần lượt (*rolling restart*) để nạp ConfigMap mới với zero downtime. Để hình dung chuỗi sự kiện, bạn có thể dùng Octant hoặc chạy lệnh này trên một cửa sổ Terminal riêng trước khi apply `Kustomization`: `kubectl get pods -l app=catalog-service -- watch`.

Khi test xong ứng dụng, bạn có thể kết thúc tiến trình port-forwarding bằng Ctrl-C và xóa cluster bằng `./destroy-cluster.sh` từ polar-deployment/kubernetes/platform/development.

Giờ bạn đã nắm các nền tảng của việc cấu hình và deploy ứng dụng Spring Boot bằng Kustomize, đã đến lúc lên production. Đó là nội dung của chương sau.

> **Polar Labs**
>
> Hãy áp dụng những gì đã học trong chương này cho tất cả ứng dụng trong hệ thống Polar Bookshop. Bạn sẽ cần các ứng dụng đã cập nhật này ở chương sau, khi ta deploy mọi thứ lên production.
>
> 1. Tắt Spring Cloud Config client.
> 2. Định nghĩa Kustomization manifest base, và cập nhật Tilt cùng commit stage workflow.
> 3. Dùng Kustomize để sinh ConfigMap.
> 4. Cấu hình staging overlay.
>
> Bạn có thể xem thư mục Chapter14/14-end trong repository mã nguồn đi kèm sách để kiểm tra kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### Tóm tắt

- Configuration server xây bằng Spring Cloud Config Server có thể được bảo vệ bằng bất kỳ tính năng nào Spring Security cung cấp. Ví dụ, bạn có thể yêu cầu client dùng HTTP Basic authentication để truy cập các configuration endpoint do server công bố.
- Dữ liệu cấu hình trong ứng dụng Spring Boot có thể được nạp lại bằng cách gọi endpoint `/actuator/refresh` do Spring Boot Actuator công bố.
- Để truyền thao tác refresh config đến các ứng dụng khác trong hệ thống, bạn có thể dùng Spring Cloud Bus.
- Spring Cloud Config Server cung cấp module Monitor công bố endpoint `/monitor` mà các code repository provider có thể gọi qua webhook mỗi khi có thay đổi mới được push lên configuration repository. Kết quả là mọi ứng dụng bị ảnh hưởng bởi thay đổi configuration sẽ được Spring Cloud Bus kích hoạt để nạp lại configuration. Toàn bộ quá trình diễn ra tự động.
- Quản lý secret là tác vụ tối quan trọng của mọi hệ thống phần mềm, và rất nguy hiểm khi mắc sai lầm.
- Spring Cloud Config cung cấp tính năng mã hóa và giải mã để xử lý secret an toàn trong configuration repository, dùng symmetric key hoặc asymmetric key.
- Bạn cũng có thể dùng giải pháp quản lý secret do các cloud provider như Azure, AWS và Google Cloud cung cấp, và tận dụng tích hợp với Spring Boot của Spring Cloud Azure, Spring Cloud AWS và Spring Cloud GCP.
- HashiCorp Vault là một lựa chọn khác. Bạn có thể dùng nó để cấu hình trực tiếp mọi ứng dụng Spring Boot qua dự án Spring Vault hoặc làm backend cho Spring Cloud Config Server.
- Khi ứng dụng Spring Boot được deploy vào Kubernetes cluster, bạn cũng có thể cấu hình chúng qua ConfigMap (cho dữ liệu cấu hình không nhạy cảm) và Secret (cho dữ liệu cấu hình nhạy cảm).
- Bạn có thể dùng ConfigMap và Secret làm nguồn giá trị cho environment variable hoặc mount chúng thành volume vào container. Cách sau được ưa chuộng hơn và được Spring Boot hỗ trợ native.
- Secret không hề bí mật. Dữ liệu bên trong mặc định không được mã hóa, nên bạn không nên đặt chúng dưới version control và đưa vào repository.
- Platform team chịu trách nhiệm bảo vệ secret, chẳng hạn bằng dự án Sealed Secrets để mã hóa secret và cho phép đặt chúng dưới version control.
- Quản lý nhiều Kubernetes manifest để deploy một ứng dụng không trực quan lắm. Kustomize cung cấp cách tiện lợi để quản lý, deploy, cấu hình và upgrade ứng dụng trong Kubernetes.
- Ngoài những thứ khác, Kustomize cung cấp generator để tạo ConfigMap và Secret, và cách kích hoạt rolling restart mỗi khi chúng được cập nhật.
- Cách tiếp cận tùy biến cấu hình của Kustomize dựa trên khái niệm base và overlay.
- Overlay được xây trên các manifest base, và mọi tùy biến được áp dụng qua patch. Bạn đã thấy cách định nghĩa patch để tùy biến environment variable, ConfigMap, container image và replica.
