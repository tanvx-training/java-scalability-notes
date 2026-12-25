# Chương 13. Observability và monitoring

Chương này gồm các nội dung

- Logging với Spring Boot, Loki và Fluent Bit
- Dùng health probe với Spring Boot Actuator và Kubernetes
- Tạo metric với Spring Boot Actuator, Prometheus và Grafana
- Cấu hình distributed tracing với OpenTelemetry và Tempo
- Quản lý ứng dụng bằng Spring Boot Actuator

Trong các chương trước, bạn đã học về một số pattern và công nghệ có thể dùng để xây dựng ứng dụng an toàn, scalable và resilient. Tuy vậy, chúng ta vẫn chưa quan sát được bên trong hệ thống Polar Bookshop, nhất là khi có sự cố. Trước khi đưa lên production, ta cần đảm bảo các ứng dụng observable và deployment platform cung cấp đủ công cụ cần thiết để monitor và hiểu sâu về hệ thống.

*Monitoring* là việc kiểm tra telemetry có sẵn của ứng dụng và định nghĩa cảnh báo cho các trạng thái lỗi đã biết. *Observability* đi xa hơn, hướng tới trạng thái mà ta có thể đặt những câu hỏi bất kỳ về hệ thống mà không cần biết trước câu hỏi. Product team cần đảm bảo ứng dụng của họ công bố thông tin liên quan; còn platform team cần cung cấp hạ tầng để tiêu thụ thông tin đó và đặt câu hỏi về việc vận hành của chúng.

Như bạn còn nhớ từ Chương 1, *observability* là một trong các thuộc tính của ứng dụng cloud native. Observability là thước đo mức độ ta có thể suy ra trạng thái bên trong của ứng dụng từ các đầu ra của nó. Trong Chương 2, bạn đã học về phương pháp luận 15-Factor, trong đó có hai factor giúp xây dựng ứng dụng observable. Factor 14 gợi ý coi ứng dụng của bạn như tàu thăm dò vũ trụ và suy nghĩ xem cần loại telemetry nào để monitor và điều khiển ứng dụng từ xa, chẳng hạn log, metric và trace. Factor 6 khuyến nghị coi log là một stream sự kiện thay vì xử lý các file log.

Trong chương này, bạn sẽ học cách đảm bảo ứng dụng Spring Boot công bố thông tin liên quan để suy ra trạng thái bên trong, như log, health probe, metric, trace và dữ liệu giá trị khác về schema migration và build. Tôi cũng sẽ chỉ cho bạn cách dùng observability stack mã nguồn mở của Grafana để kiểm chứng các thay đổi bạn thực hiện trên ứng dụng. Tuy nhiên, tôi sẽ không đi quá sâu, vì đó là thứ platform team deploy và vận hành.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter13/13-begin và Chapter13/13-end, chứa trạng thái đầu và cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 13.1 Logging với Spring Boot, Loki và Fluent Bit

Log (hay *event log*) là các bản ghi rời rạc về những điều đã xảy ra theo thời gian trong một ứng dụng phần mềm. Chúng gồm một timestamp, cần thiết để trả lời câu hỏi “sự kiện xảy ra khi nào?”, và một số thông tin cung cấp chi tiết về sự kiện cùng ngữ cảnh của nó, giúp ta trả lời các câu hỏi như “chuyện gì đã xảy ra vào thời điểm này?”, “thread nào đang xử lý sự kiện?”, hay “user/tenant nào đang ở trong ngữ cảnh?”

Khi troubleshoot và debug, log là một trong những công cụ thiết yếu để dựng lại những gì đã xảy ra tại một thời điểm cụ thể trong một instance ứng dụng. Log thường được phân loại theo kiểu hoặc mức nghiêm trọng của sự kiện, như *trace*, *debug*, *info*, *warn* và *error*. Đây là cơ chế linh hoạt cho phép ta chỉ log những sự kiện nghiêm trọng nhất ở production mà vẫn có thể tạm thời đổi log level khi debug.

Định dạng của một bản ghi log có thể khác nhau, từ plain text đơn giản đến một tập hợp cặp key/value có tổ chức hơn, cho đến các bản ghi có cấu trúc hoàn toàn ở định dạng JSON.

Theo truyền thống, ta cấu hình để log được ghi ra các file nằm trên máy host, khiến ứng dụng phải lo về quy ước đặt tên file, xoay vòng file (file rotation) và kích thước file. Trên cloud, ta tuân theo phương pháp luận 15-Factor, khuyến nghị coi log là các sự kiện được stream ra standard output. Ứng dụng cloud native stream log và không bận tâm chúng được xử lý hay lưu trữ thế nào.

Phần này sẽ hướng dẫn bạn thêm và cấu hình log trong ứng dụng Spring Boot. Sau đó tôi sẽ giải thích cách log được thu thập và tổng hợp trong hạ tầng cloud native. Cuối cùng, bạn sẽ chạy Fluent Bit để thu thập log, chạy Loki để tổng hợp log, và dùng Grafana để truy vấn log do các ứng dụng Spring Boot tạo ra.

#### 13.1.1 Logging với Spring Boot

Spring Boot hỗ trợ sẵn và auto-configuration cho các logging framework phổ biến nhất, gồm Logback, Log4J2, Commons Logging và Java Util Logging. Mặc định dùng Logback ([https://logback.qos.ch](https://logback.qos.ch/)), nhưng bạn có thể dễ dàng thay bằng library khác nhờ lớp trừu tượng của Simple Logging Facade for Java (SLF4J).

Khi dùng các interface từ SLF4J ([www.slf4j.org](http://www.slf4j.org/)), bạn được tự do đổi logging library mà không phải sửa code Java. Hơn nữa, ứng dụng cloud native nên coi log là sự kiện và stream chúng ra standard output. Đó chính là điều Spring Boot làm sẵn. Tiện lợi đúng không?

*CẤU HÌNH LOGGING TRONG SPRING BOOT*

Event log được phân loại theo level với mức chi tiết giảm dần và mức quan trọng tăng dần: trace, debug, info, warn, error. Mặc định, Spring Boot log mọi thứ từ level *info* trở lên.

*Logger* là một class tạo ra các log event. Bạn có thể đặt level cho logger qua configuration property, với tùy chọn áp dụng cấu hình toàn cục hoặc nhắm vào package hay class cụ thể. Ví dụ, ở Chương 9 ta đã đặt logger mức *debug* để xem thêm chi tiết về các circuit breaker được implement bằng Resilience4J (trong file application.yml của dự án Edge Service):

```yaml
logging:
  level:
    io.github.resilience4j: debug  ❶
```

❶ Đặt logger mức debug cho library Resilience4J

Có thể bạn cần cấu hình nhiều logger cùng lúc. Khi đó, bạn có thể gom chúng vào một *log group* và áp dụng cấu hình trực tiếp cho group. Spring Boot cung cấp sẵn hai log group, `web` và `sql`, nhưng bạn cũng có thể tự định nghĩa. Ví dụ, để phân tích tốt hơn hành vi của các circuit breaker trong ứng dụng Edge Service, bạn có thể định nghĩa một log group và cấu hình log level cho cả Resilience4J lẫn Spring Cloud Circuit Breaker.

Trong dự án Edge Service (edge-service), bạn có thể cấu hình log group mới trong file application.yml như sau.

**Listing 13.1 Cấu hình một group để điều khiển log của circuit breaker**

```yaml
logging:
  group:
    circuitbreaker: io.github.resilience4j, org.springframework.cloud.circuitbreaker  ❶
  level:
    circuitbreaker: info  ❷
```

❶ Gom nhiều logger vào một group để áp dụng cùng một cấu hình

❷ Đặt logger mức “info” cho cả Resilience4J và Spring Cloud Circuit Breaker, dễ đổi nếu bạn cần debug circuit breaker

Mặc định, mỗi event log cung cấp thông tin thiết yếu, gồm ngày giờ xảy ra, log level, process identifier (PID), tên thread phát sinh sự kiện, tên logger và log message. Nếu bạn xem log ứng dụng từ Terminal hỗ trợ ANSI, các log message còn được tô màu để dễ đọc (hình 13.1). Định dạng logging có thể tùy biến bằng nhóm configuration property `logging.pattern`.

![Hình 13.1. Event log gồm timestamp, thông tin ngữ cảnh và thông điệp về những gì đã xảy ra](images/13-observability-and-monitoring/fig-01.png)

*Hình 13.1. Event log gồm timestamp, thông tin ngữ cảnh và thông điệp về những gì đã xảy ra.*

> **Lưu ý**
>
> Spring Boot cung cấp nhiều tùy chọn cấu hình logging ra file. Vì điều đó không hữu ích cho ứng dụng cloud native, tôi sẽ không đề cập trong sách này. Nếu bạn quan tâm, hãy xem tài liệu chính thức để tìm hiểu thêm về log file (http://spring.io/projects/spring-boot).

*THÊM LOG VÀO ỨNG DỤNG SPRING BOOT*

Ngoài việc cấu hình logger cho các framework và library dùng trong dự án, bạn nên định nghĩa event log trong code của mình bất cứ khi nào phù hợp. Log bao nhiêu là đủ? Tùy ngữ cảnh. Nói chung, tôi cho rằng thà log quá nhiều còn hơn quá ít. Tôi đã thấy nhiều deployment chỉ chứa thay đổi để thêm log, trong khi trường hợp ngược lại khá hiếm.

Nhờ façade SLF4J, cú pháp định nghĩa event log mới trong Java giống nhau dù bạn dùng logging library nào: một instance `Logger` được tạo từ `LoggerFactory`. Hãy xem nó hoạt động thế nào bằng cách thêm log message mới vào web controller trong Catalog Service.

Trong dự án Catalog Service (catalog-service), mở class `BookController`, định nghĩa một instance `Logger` từ SLF4J, và thêm các message sẽ được in ra mỗi khi client gọi REST API của ứng dụng.

**Listing 13.2 Định nghĩa log event bằng SL4FJ**

```java
package com.polarbookshop.catalogservice.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
...

@RestController
@RequestMapping("books")
public class BookController {
  private static final Logger log =
    LoggerFactory.getLogger(BookController.class);  ❶
  private final BookService bookService;

  @GetMapping
  public Iterable<Book> get() {
    log.info(  ❷
      "Fetching the list of books in the catalog"
    );
    return bookService.viewBookList();
  }

  ...
}
```

❶ Định nghĩa logger cho class BookController

❷ Ghi log message đã cho ở level “info”

> **Lưu ý**
>
> Hãy tự định nghĩa logger và log event mới cho tất cả ứng dụng cấu thành hệ thống Polar Bookshop ở những chỗ hợp lý. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end).

> **Mapped Diagnostic Context (MDC)**
>
> Nhiều khả năng bạn sẽ cần thêm thông tin chung vào log message, như định danh của người dùng đang được xác thực, tenant của ngữ cảnh hiện tại, hay request URI. Bạn có thể thêm thẳng thông tin đó vào log message như trong listing trước, và nó sẽ hoạt động, nhưng dữ liệu sẽ không có cấu trúc. Thay vào đó, tôi thích làm việc với dữ liệu có cấu trúc.
>
> SLF4J và các logging library phổ biến, như Logback và Log4J2, hỗ trợ thêm thông tin có cấu trúc tùy theo ngữ cảnh request (authentication, tenant, thread) thông qua một công cụ tên là Mapped Diagnostic Context (MDC). Nếu muốn biết thêm về MDC, tôi khuyên bạn xem tài liệu chính thức của logging library bạn đang dùng.

Giờ đây ứng dụng của chúng ta đã log message dưới dạng event stream, ta cần thu thập và lưu chúng ở một nơi tập trung để có thể truy vấn. Phần tiếp theo sẽ đưa ra giải pháp cho việc đó.

#### 13.1.2 Quản lý log với Loki, Fluent Bit và Grafana

Khi chuyển sang hệ thống phân tán như microservices và môi trường phức tạp như cloud, quản lý log trở nên khó khăn và cần giải pháp khác so với ứng dụng truyền thống. Nếu có sự cố, ta tìm dữ liệu về lỗi ở đâu? Ứng dụng truyền thống dựa vào các file log lưu trên máy host. Ứng dụng cloud native được deploy trong môi trường động, được nhân bản và có vòng đời khác nhau. Ta cần thu thập log từ mọi ứng dụng đang chạy trong môi trường và gửi đến một thành phần trung tâm, nơi chúng được tổng hợp, lưu trữ và tìm kiếm.

Có rất nhiều lựa chọn để quản lý log trên cloud. Các cloud provider có sản phẩm riêng, như Azure Monitor Logs và Google Cloud Logging. Thị trường cũng có nhiều giải pháp enterprise, như Honeycomb, Humio, New Relic, Datadog và Elastic.

Với Polar Bookshop, ta sẽ dùng giải pháp dựa trên Grafana observability stack ([https://grafana.com](https://grafana.com/)). Nó gồm các công nghệ mã nguồn mở và bạn có thể tự chạy trong bất kỳ môi trường nào. Nó cũng có dạng managed service (Grafana Cloud) do Grafana Labs cung cấp.

Các thành phần của Grafana stack mà ta dùng để quản lý log là Loki để lưu trữ và tìm kiếm log, Fluent Bit để thu thập và tổng hợp log, và Grafana để trực quan hóa và truy vấn dữ liệu log.

> **Lưu ý**
>
> Bạn dùng công nghệ nào để quản lý log là lựa chọn của platform và không nên ảnh hưởng chút nào đến ứng dụng. Ví dụ, bạn phải có thể thay Grafana stack bằng Humio mà không thay đổi gì ở các ứng dụng Polar Bookshop.

Ta cần một *log collector* để lấy log message từ standard output của mọi ứng dụng đang chạy. Khi dùng Grafana stack, bạn được tự do chọn log collector trong số nhiều lựa chọn. Với hệ thống Polar Bookshop, ta sẽ dùng Fluent Bit, một dự án mã nguồn mở đã graduated của CNCF, “cho phép bạn thu thập log và metric từ nhiều nguồn, làm giàu chúng bằng filter, và phân phối đến bất kỳ đích nào được định nghĩa” ([https://fluentbit.io](https://fluentbit.io/)). Fluent Bit là dự án con của Fluentd, “một data collector mã nguồn mở cho tầng logging hợp nhất” ([www.fluentd.org](http://www.fluentd.org/)).

Fluent Bit sẽ thu thập log từ mọi container đang chạy và chuyển tiếp đến Loki, nơi lưu trữ và làm cho chúng tìm kiếm được. Loki là “một hệ thống tổng hợp log được thiết kế để lưu trữ và truy vấn log từ mọi ứng dụng và hạ tầng của bạn” (https://grafana.com/oss/loki).

Cuối cùng, Grafana sẽ dùng Loki làm data source và cung cấp tính năng trực quan hóa log. Grafana “cho phép bạn truy vấn, trực quan hóa, cảnh báo và hiểu” telemetry của mình, bất kể nó được lưu ở đâu (https://grafana.com/oss/grafana). Hình 13.2 minh họa kiến trúc logging này.

![Hình 13.2. Kiến trúc logging cho ứng dụng cloud native dựa trên Grafana stack](images/13-observability-and-monitoring/fig-02.png)

*Hình 13.2. Kiến trúc logging cho ứng dụng cloud native dựa trên Grafana stack*

Hãy bắt đầu bằng cách chạy Grafana, Loki và Fluent Bit dưới dạng container. Trong dự án Polar Deployment (polar-deployment), cập nhật cấu hình Docker Compose (docker/docker-compose.yml) để thêm các service mới. Chúng được cấu hình qua các file tôi đã đưa vào repository mã nguồn đi kèm sách (Chapter13/13-end/polar-deployment/docker/observability). Chép thư mục observability vào đúng đường dẫn đó trong dự án của bạn.

**Listing 13.3 Định nghĩa container cho Grafana, Loki và Fluent Bit**

```yaml
version: "3.8"
services:
  ...

  grafana:
    image: grafana/grafana:9.1.2
    container_name: grafana
    depends_on:
      - loki
    ports:
      - "3000:3000"
    environment:  ❶
      - GF_SECURITY_ADMIN_USER=user
      - GF_SECURITY_ADMIN_PASSWORD=password
    volumes:  ❷
      - ./observability/grafana/datasource.yml:/etc/grafana/provisioning/datasources/datasource.yml
      - ./observability/grafana/dashboards:/etc/grafana/provisioning/dashboards
      - ./observability/grafana/grafana.ini:/etc/grafana/grafana.ini
  loki:
    image: grafana/loki:2.6.1
    container_name: loki
    depends_on:
      - fluent-bit
    ports:
      - "3100:3100"

  fluent-bit:
    image: grafana/fluent-bit-plugin-loki:2.6.1-amd64
    container_name: fluent-bit
    ports:
      - "24224:24224"
    environment:
      - LOKI_URL=http://loki:3100/loki/api/v1/push  ❸
    volumes:  ❹
      - ./observability/fluent-bit/fluent-bit.conf:/fluent-bit/etc/fluent-bit.conf
```

❶ Username và password để truy cập Grafana

❷ Volume được dùng để nạp cấu hình cho data source và dashboard.

❸ Định nghĩa URL của Loki dùng để chuyển tiếp log message

❹ Volume được dùng để nạp cấu hình cho việc thu thập và chuyển giao log.

Tiếp theo, khởi động cả ba container bằng lệnh sau:

```bash
$ docker-compose up -d grafana
```

Nhờ các dependency giữa container được định nghĩa trong Docker Compose, việc khởi động Grafana cũng sẽ chạy luôn Loki và Fluent Bit.

Fluent Bit có thể được cấu hình để thu thập log từ nhiều nguồn khác nhau. Với Polar Bookshop, ta sẽ dựa vào Fluentd driver có sẵn trong Docker để tự động thu thập log từ các container đang chạy. Chính Docker platform lắng nghe log event từ mỗi container và định tuyến chúng đến service được chỉ định. Trong Docker, logging driver có thể được cấu hình trực tiếp trên container. Ví dụ, cập nhật cấu hình Catalog Service trong Docker Compose để dùng Fluentd logging driver, driver này sẽ gửi log sang container Fluent Bit.

**Listing 13.4 Dùng Fluentd driver để định tuyến log của container đến Fluent Bit**

```yaml
version: "3.8"
services:
  ...

  catalog-service:
    depends_on:
      - fluent-bit  ❶
      - polar-keycloak
      - polar-postgres
    image: "catalog-service"
    container_name: "catalog-service"
    ports:
      - 9001:9001
      - 8001:8001
    environment:
      - BPL_JVM_THREAD_COUNT=50
      - BPL_DEBUG_ENABLED=true
      - BPL_DEBUG_PORT=8001
      - SPRING_CLOUD_CONFIG_URI=http://config-service:8888
      - SPRING_DATASOURCE_URL=jdbc:postgresql://polar-postgres:5432/polardb_catalog
      - SPRING_PROFILES_ACTIVE=testdata
      - SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI=http://host.docker.internal:8080/realms/PolarBookshop
    logging:  ❷
      driver: fluentd  ❸
      options:
        fluentd-address: 127.0.0.1:24224  ❹
```

❶ Đảm bảo container Fluent Bit được khởi động trước Catalog Service

❷ Phần cấu hình logging driver của container

❸ Logging driver cần dùng

❹ Địa chỉ của instance Fluent Bit nơi log sẽ được định tuyến đến

Tiếp theo, đóng gói Catalog Service thành container image (`./gradlew bootBuildImage`), rồi chạy container ứng dụng như sau:

```bash
$ docker-compose up -d catalog-service
```

Nhờ các dependency giữa container được định nghĩa trong Docker Compose, Keycloak và PostgreSQL cũng sẽ tự động được khởi động.

Giờ ta đã sẵn sàng test thiết lập logging. Trước tiên, gửi vài request đến Catalog Service để kích hoạt việc tạo một số log message:

```bash
$ http :9001/books
```

Tiếp theo, mở cửa sổ trình duyệt, vào Grafana (http://localhost:3000), và đăng nhập bằng thông tin được cấu hình trong Docker Compose (`user`/`password`). Sau đó chọn trang Explore ở menu trái, chọn Loki làm data source, chọn Last 1 Hour trong menu thả xuống về thời gian, và chạy query sau để tìm mọi log do container `catalog-service` tạo ra:

```text
{container_name="/catalog-service"}
```

Kết quả sẽ tương tự hình 13.3, hiển thị log từ lúc ứng dụng khởi động cũng như các log message tùy chỉnh bạn đã thêm vào class `BookController`.

![Hình 13.3. Trong Grafana, bạn có thể duyệt và tìm kiếm các log message được Loki tổng hợp và lưu trữ](images/13-observability-and-monitoring/fig-03.png)

*Hình 13.3. Trong Grafana, bạn có thể duyệt và tìm kiếm các log message được Loki tổng hợp và lưu trữ.*

Khi test xong thiết lập logging, dừng mọi container bằng `docker-compose down`.

> **Lưu ý**
>
> Theo cùng cách làm, cập nhật cấu hình Docker Compose cho tất cả ứng dụng Spring Boot khác trong hệ thống Polar Bookshop để dùng Fluentd logging driver và dựa vào Fluent Bit để thu thập log. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end/polar-deployment/docker).

Log cung cấp một số thông tin về cách ứng dụng hành xử, nhưng chưa đủ để suy ra trạng thái bên trong của nó. Phần tiếp theo sẽ trình bày cách làm cho ứng dụng công bố thêm dữ liệu về tình trạng sức khỏe của chúng.

### 13.2 Health probe với Spring Boot Actuator và Kubernetes

Khi ứng dụng đã được deploy, làm sao biết nó có khỏe không? Nó có xử lý được request mới không? Nó đã rơi vào trạng thái lỗi chưa? Ứng dụng cloud native nên cung cấp thông tin về sức khỏe của mình để công cụ monitoring và deployment platform phát hiện khi có gì đó không ổn và hành động tương ứng. Ta cần các health endpoint chuyên dụng để kiểm tra trạng thái của ứng dụng và mọi component hay service mà nó có thể dùng.

Deployment platform có thể định kỳ gọi các health endpoint do ứng dụng công bố. Công cụ monitoring có thể kích hoạt cảnh báo hoặc thông báo khi một instance ứng dụng không khỏe. Với Kubernetes, platform sẽ kiểm tra health endpoint và tự động thay instance lỗi, hoặc tạm ngừng gửi traffic đến nó cho đến khi nó sẵn sàng xử lý request mới trở lại.

Với ứng dụng Spring Boot, bạn có thể tận dụng library Actuator để công bố thông tin về sức khỏe qua HTTP endpoint `/actuator/health`, gồm chi tiết về trạng thái ứng dụng và các component đang dùng, như database, event broker và config server.

Spring Boot Actuator là library hữu ích, cung cấp nhiều endpoint để monitor và quản lý ứng dụng Spring Boot. Các endpoint này có thể được công bố qua HTTP hoặc JMX, nhưng dù cách nào ta cũng phải bảo vệ chúng khỏi truy cập trái phép. Ta sẽ chỉ dùng HTTP endpoint, nên có thể dùng Spring Security để định nghĩa access policy như cho bất kỳ endpoint nào đã làm đến giờ.

Phần này sẽ trình bày cách cấu hình health endpoint trong ứng dụng Spring Boot bằng Actuator. Sau đó bạn sẽ thấy cách định nghĩa liveness probe và readiness probe để Kubernetes dùng được chức năng self-healing của nó.

#### 13.2.1 Định nghĩa health probe cho ứng dụng Spring Boot bằng Actuator

Trước hết, mở file build.gradle trong dự án Catalog Service (catalog-service), và đảm bảo nó có dependency Spring Boot Actuator (ta đã dùng nó ở Chương 4 để refresh cấu hình lúc runtime).

**Listing 13.5 Thêm dependency Spring Boot Actuator trong Catalog Service**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-actuator'
}
```

Có một vài giải pháp khả thi để bảo vệ các endpoint của Spring Boot Actuator. Ví dụ, bạn có thể bật HTTP Basic authentication chỉ cho các Actuator endpoint, còn mọi endpoint khác tiếp tục dùng OpenID Connect và OAuth2. Để đơn giản, trong hệ thống Polar Bookshop, ta sẽ để các Actuator endpoint không cần xác thực khi truy cập từ bên trong Kubernetes cluster và chặn mọi truy cập từ bên ngoài (như bạn sẽ thấy ở Chương 15).

> **Cảnh báo**
>
> Trong tình huống production thực tế, tôi khuyên nên bảo vệ truy cập đến các Actuator endpoint ngay cả từ bên trong cluster.

Vào class `SecurityConfig` của dự án Catalog Service và cập nhật cấu hình Spring Security để cho phép truy cập không cần xác thực đến các endpoint của Spring Boot Actuator.

**Listing 13.6 Cho phép truy cập không cần xác thực đến Actuator endpoint**

```java
@EnableWebSecurity
public class SecurityConfig {

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    return http
     .authorizeHttpRequests(authorize -> authorize
       .mvcMatchers("/actuator/**").permitAll()  ❶
       .mvcMatchers(HttpMethod.GET, "/", "/books/**").permitAll()
       .anyRequest().hasRole("employee")
     )
     .oauth2ResourceServer(OAuth2ResourceServerConfigurer::jwt)
     .sessionManagement(sessionManagement -> sessionManagement
       .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
     .csrf(AbstractHttpConfigurer::disable)
     .build();
  }
}
```

❶ Cho phép truy cập không cần xác thực đến mọi endpoint của Spring Boot Actuator

Cuối cùng, mở file application.yml trong dự án Catalog Service (catalog-service), và cấu hình Actuator để công bố HTTP endpoint health. Nếu đã làm theo các ví dụ ở Chương 4, có thể bạn đang có sẵn cấu hình cho endpoint `refresh`. Khi đó, hãy thay nó bằng endpoint `health`.

**Listing 13.7 Công bố Actuator endpoint `health`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health  ❶
```

❶ Công bố endpoint /actuator/health qua HTTP

Hãy kiểm tra kết quả. Trước tiên ta cần chạy tất cả backing service mà Catalog Service dùng: Config Service, Keycloak và PostgreSQL. Ta sẽ chạy chúng dưới dạng container. Đóng gói Config Service thành container image (`./gradlew bootBuildImage`). Rồi mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker), và chạy lệnh sau:

```bash
$ docker-compose up -d config-service polar-postgres polar-keycloak
```

Sau khi chắc chắn mọi container đã sẵn sàng, chạy Catalog Service trên JVM (`./gradlew bootRun`), mở cửa sổ Terminal, và gửi HTTP request `GET` đến health endpoint:

```bash
$ http :9001/actuator/health
```

Endpoint sẽ trả về trạng thái sức khỏe tổng thể của ứng dụng Catalog Service, có thể là `UP`, `OUT_OF_SERVICE`, `DOWN` hoặc `UNKNOWN`. Khi trạng thái là `UP`, endpoint trả về response `200` OK. Nếu không, nó trả về response `503` Service Unavailable.

```json
{
  "status": "UP"
}
```

Mặc định, Spring Boot Actuator chỉ trả về trạng thái sức khỏe tổng thể. Tuy nhiên, qua application property, bạn có thể làm cho nó cung cấp thông tin cụ thể hơn về một số component ứng dụng sử dụng. Để bảo vệ tốt hơn loại thông tin này, bạn có thể bật hiển thị chi tiết và component sức khỏe luôn luôn (`always`) hoặc chỉ khi request được authorize (`when_authorized`). Vì ta không bảo vệ Actuator endpoint ở tầng ứng dụng, hãy để thông tin bổ sung luôn hiển thị.

**Listing 13.8 Cấu hình endpoint `health` để công bố thêm thông tin**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      show-details: always  ❶
      show-components: always  ❷
```

❶ Luôn hiển thị chi tiết về sức khỏe của ứng dụng

❷ Luôn hiển thị thông tin về các component mà ứng dụng sử dụng

Một lần nữa, chạy lại Catalog Service (`./gradlew bootRun`), và gửi HTTP request `GET` đến http://localhost:9001/actuator/health. Lần này, đối tượng JSON trả về chứa thông tin chi tiết hơn về sức khỏe của ứng dụng. Dưới đây là một phần kết quả làm ví dụ.

```json
{
  "components": {  ❶
    "clientConfigServer": {
      "details": {
        "propertySources": [
          "configserver:https://github.com/PolarBookshop/config-repo/catalog-service.yml",
          "configClient"
        ]
      },
      "status": "UP"
    },
    "db": {
      "details": {
        "database": "PostgreSQL",
        "validationQuery": "isValid()"
      },
      "status": "UP"
    },
    ...
  },
  "status": "UP"  ❷
}
```

❶ Thông tin sức khỏe chi tiết về các component và tính năng ứng dụng sử dụng

❷ Trạng thái sức khỏe tổng thể của ứng dụng

Health endpoint tổng quát do Spring Boot Actuator cung cấp rất hữu ích cho việc monitoring và cấu hình cảnh báo hay thông báo, vì nó chứa chi tiết về cả ứng dụng lẫn việc tích hợp với các backing service. Trong phần tiếp theo, bạn sẽ thấy cách công bố thông tin cụ thể hơn, được deployment platform như Kubernetes dùng để quản lý container.

Trước khi tiếp tục, dừng tiến trình ứng dụng (Ctrl-C), nhưng giữ cho mọi container hiện tại tiếp tục chạy. Bạn sẽ sớm cần đến chúng!

#### 13.2.2 Cấu hình health probe trong Spring Boot và Kubernetes

Ngoài việc hiển thị thông tin chi tiết về sức khỏe ứng dụng, Spring Boot Actuator tự động phát hiện khi ứng dụng chạy trên môi trường Kubernetes và bật các *health probe* để trả về trạng thái liveness (`/actuator/health/liveness`) và readiness (`/actuator/health/readiness`), như minh họa ở hình 13.4:

- *Trạng thái liveness*: Khi ứng dụng không còn live, nghĩa là nó đã rơi vào một trạng thái lỗi bên trong mà nó không thể tự phục hồi. Mặc định, Kubernetes sẽ thử restart nó để khắc phục.
- *Trạng thái readiness*: Khi ứng dụng chưa ready, nghĩa là nó không xử lý được request mới, hoặc vì vẫn đang khởi tạo các component (trong giai đoạn khởi động), hoặc vì đang quá tải. Kubernetes sẽ ngừng chuyển request đến instance đó cho đến khi nó sẵn sàng nhận request mới trở lại.

![Hình 13.4. Kubernetes dùng liveness probe và readiness probe để thực hiện tính năng self-healing khi có lỗi](images/13-observability-and-monitoring/fig-04.png)

*Hình 13.4. Kubernetes dùng liveness probe và readiness probe để thực hiện tính năng self-healing khi có lỗi.*

*TÙY BIẾN LIVENESS PROBE VÀ READINESS PROBE*

Để mở rộng việc hỗ trợ health probe trong bất kỳ môi trường nào, bạn có thể cấu hình Spring Boot Actuator qua các property chuyên dụng. Mở dự án Catalog Service (catalog-service), và cập nhật file application.yml như sau.

**Listing 13.9 Bật liveness probe và readiness probe trong mọi môi trường**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      show-details: always
      show-components: always
      probes:
        enabled: true  ❶
```

❶ Bật hỗ trợ health probe

Hãy kiểm tra kết quả. Mọi backing service cho Catalog Service lẽ ra đang chạy trên Docker từ phần trước. Nếu không, hãy quay lại làm theo hướng dẫn để khởi động tất cả (`docker-compose up -d config-service polar-postgres polar-keycloak`). Sau đó chạy Catalog Service trên JVM (`./gradlew bootRun`), và gọi endpoint của liveness probe:

```bash
$ http :9001/actuator/health/liveness
{
  "status": "UP"
}
```

Trạng thái liveness của ứng dụng Spring Boot cho biết nó đang ở trạng thái bên trong đúng đắn hay đã hỏng. Nếu Spring application context đã khởi động thành công thì trạng thái bên trong là hợp lệ. Nó không phụ thuộc vào bất kỳ component bên ngoài nào. Nếu không, nó sẽ gây lỗi dây chuyền (cascading failure), vì Kubernetes sẽ cố restart các instance hỏng.

Cuối cùng, kiểm tra kết quả của endpoint readiness probe:

```bash
$ http :9001/actuator/health/readiness
{
  "status": "UP"
}
```

Trạng thái readiness của ứng dụng Spring Boot cho biết nó đã sẵn sàng nhận traffic và xử lý request mới hay chưa. Trong giai đoạn khởi động hoặc graceful shutdown, ứng dụng chưa ready và sẽ từ chối mọi request. Nó cũng có thể tạm thời không ready nếu tại một thời điểm nào đó bị quá tải. Khi nó không ready, Kubernetes sẽ không gửi traffic nào đến instance ứng dụng đó.

Khi test xong các health endpoint, dừng ứng dụng (Ctrl-C) và các container (`docker-compose down`).

> **Lưu ý**
>
> Hãy thêm Spring Boot Actuator vào tất cả ứng dụng cấu thành hệ thống Polar Bookshop. Trong Order Service và Edge Service, nhớ cấu hình truy cập không cần xác thực đến Actuator endpoint trong class `SecurityConfig`, như ta đã làm với Catalog Service. Trong Dispatcher Service, bạn còn cần thêm dependency Spring WebFlux (`org.springframework.boot:spring-boot-starter-webflux`) vì Actuator cần một web server được cấu hình để phục vụ các endpoint qua HTTP. Sau đó cấu hình health endpoint cho mọi ứng dụng, như bạn đã học trong phần này. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end).

Mặc định, readiness probe trong Spring Boot không phụ thuộc vào component bên ngoài nào. Bạn có thể quyết định có đưa hệ thống bên ngoài nào vào readiness probe hay không.

Ví dụ, Catalog Service là hệ thống bên ngoài đối với Order Service. Có nên đưa nó vào readiness probe không? Vì Order Service áp dụng các resilience pattern để xử lý tình huống Catalog Service không khả dụng, bạn nên để Catalog Service ngoài readiness probe. Khi nó không khả dụng, Order Service vẫn hoạt động đúng, nhưng chức năng suy giảm một cách êm thấm (graceful degradation).

Xét một ví dụ khác. Edge Service phụ thuộc vào Redis để lưu và lấy dữ liệu web session. Có nên đưa nó vào readiness probe không? Vì Edge Service không xử lý được request mới nào nếu không truy cập được Redis, đưa Redis vào readiness probe có thể là ý hay. Spring Boot Actuator sẽ xét cả trạng thái bên trong của ứng dụng lẫn việc tích hợp với Redis để xác định ứng dụng có sẵn sàng nhận request mới không.

Trong dự án Edge Service (edge-service), mở file application.yml, và định nghĩa các indicator dùng trong readiness probe: trạng thái readiness chuẩn của ứng dụng và trạng thái sức khỏe của Redis. Tôi giả sử bạn đã thêm Spring Boot Actuator vào Edge Service và cấu hình health endpoint như mô tả ở trên.

**Listing 13.10 Đưa Redis vào việc tính trạng thái readiness**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      show-details: always
      show-components: always
      probes:
        enabled: true
      group:
        readiness:
          include: readinessState,redis  ❶
```

❶ Readiness probe sẽ kết hợp trạng thái readiness của ứng dụng và tình trạng khả dụng của Redis.

*CẤU HÌNH LIVENESS PROBE VÀ READINESS PROBE TRONG KUBERNETES*

Kubernetes dựa vào health probe (liveness và readiness) để thực hiện nhiệm vụ của một container orchestrator. Ví dụ, khi desired state của một ứng dụng là có ba replica, Kubernetes đảm bảo luôn có ba instance ứng dụng đang chạy. Nếu instance nào không trả về response `200` từ liveness probe, Kubernetes sẽ restart nó. Khi khởi động hay nâng cấp một instance ứng dụng, ta muốn quá trình diễn ra mà người dùng không bị downtime. Vì vậy, Kubernetes sẽ không đưa instance vào load balancer cho đến khi nó sẵn sàng nhận request mới (khi Kubernetes nhận được response `200` từ readiness probe).

Vì thông tin liveness và readiness là đặc thù của từng ứng dụng, Kubernetes cần chính ứng dụng khai báo cách lấy thông tin đó. Nhờ Actuator, ứng dụng Spring Boot cung cấp liveness probe và readiness probe dưới dạng HTTP endpoint. Hãy xem cách cấu hình Kubernetes để dùng các endpoint đó làm health probe.

Trong dự án Catalog Service (catalog-service), mở Deployment manifest (k8s/deployment.yml), và cập nhật cấu hình cho liveness probe và readiness probe như sau.

**Listing 13.11 Cấu hình liveness probe và readiness probe cho Catalog Service**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  ...
spec:
  ...
  template:
    ...
    spec:
      containers:
        - name: catalog-service
          image: catalog-service
          ...
          livenessProbe:  ❶
            httpGet:  ❷
              path: /actuator/health/liveness  ❸
              port: 9001  ❹
            initialDelaySeconds: 10  ❺
            periodSeconds: 5  ❻
          readinessProbe:  ❼
            httpGet:
              path: /actuator/health/readiness
              port: 9001
            initialDelaySeconds: 5
            periodSeconds: 15
```

❶ Cấu hình cho liveness probe

❷ Dùng HTTP request GET để lấy trạng thái liveness

❸ Endpoint cần gọi để lấy trạng thái liveness

❹ Port dùng để lấy trạng thái liveness

❺ Độ trễ ban đầu trước khi bắt đầu kiểm tra trạng thái liveness

❻ Tần suất kiểm tra trạng thái liveness

❼ Cấu hình cho readiness probe

Cả hai probe đều có thể được cấu hình để Kubernetes bắt đầu dùng chúng sau một độ trễ ban đầu (`initialDelaySeconds`), và bạn cũng có thể định nghĩa tần suất gọi chúng (`periodSeconds`). Độ trễ ban đầu nên tính đến việc ứng dụng sẽ mất vài giây để khởi động, và nó phụ thuộc vào tài nguyên tính toán có sẵn. Chu kỳ polling không nên quá dài, để rút ngắn thời gian từ lúc instance ứng dụng rơi vào trạng thái lỗi đến lúc platform hành động để self-heal.

> **Cảnh báo**
>
> Nếu chạy các ví dụ này trên môi trường hạn chế tài nguyên, bạn có thể cần điều chỉnh độ trễ ban đầu và tần suất polling để ứng dụng có thêm thời gian khởi động và sẵn sàng nhận request. Bạn cũng có thể cần làm vậy khi chạy các ví dụ này trên máy Apple Silicon cho đến khi hỗ trợ ARM64 là một phần của Paketo Buildpacks (bạn có thể theo dõi cập nhật tại đây: https://github.com/paketo-buildpacks/stacks/issues/51). Đó là vì container image AMD64 chạy trên máy Apple Silicon (ARM64) qua một lớp tương thích dựa trên Rosetta, ảnh hưởng đến thời gian khởi động ứng dụng.

Hãy cấu hình liveness probe và readiness probe trong Deployment manifest cho tất cả ứng dụng cấu thành hệ thống Polar Bookshop. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end).

Ngoài event log, thông tin sức khỏe giúp ta suy ra thêm về trạng thái bên trong của ứng dụng, nhưng chưa đủ để đạt khả năng quan sát đầy đủ. Phần tiếp theo sẽ giới thiệu khái niệm metric và cách cấu hình chúng trong Spring Boot.

### 13.3 Metric và monitoring với Spring Boot Actuator, Prometheus và Grafana

Để monitor, quản lý và troubleshoot đúng cách một ứng dụng đang chạy ở production, ta cần trả lời được các câu hỏi như “ứng dụng đang tiêu thụ bao nhiêu CPU và RAM?”, “có bao nhiêu thread được dùng theo thời gian?”, và “tỉ lệ request thất bại là bao nhiêu?” Event log và health probe không giúp ta trả lời những câu hỏi đó. Ta cần thêm thứ khác. Ta cần thêm dữ liệu.

Metric là dữ liệu dạng số về ứng dụng, được đo và tổng hợp theo các khoảng thời gian đều đặn. Ta dùng metric để theo dõi sự xuất hiện của một sự kiện (như việc nhận được HTTP request), đếm các phần tử (như số thread JVM được cấp phát), đo thời gian thực hiện một tác vụ (như latency của một database query), hoặc lấy giá trị hiện tại của một tài nguyên (như mức tiêu thụ CPU và RAM hiện tại). Tất cả đều là thông tin giá trị để hiểu vì sao ứng dụng hành xử theo một cách nào đó. Bạn có thể monitor metric và đặt cảnh báo hay thông báo cho chúng.

Spring Boot Actuator thu thập metric của ứng dụng ngay từ đầu bằng cách tận dụng library Micrometer ([https://micrometer.io](https://micrometer.io/)). Micrometer chứa instrumentation code để thu thập các metric giá trị từ những component phổ biến trong một ứng dụng chạy trên JVM. Nó cung cấp một façade trung lập với vendor để bạn export metric thu từ Micrometer theo các định dạng khác nhau, như Prometheus/Open Metrics, Humio, Datadog và VMware Tanzu Observability. Cũng như SLF4J cung cấp façade trung lập với vendor cho các logging library, Micrometer làm điều tương tự cho các metrics exporter.

Ngoài các instrumentation library mặc định của Micrometer được Spring Boot cấu hình, bạn có thể import thêm instrumentation để thu thập metric từ các library cụ thể như Resilience4J, hoặc thậm chí tự định nghĩa mà không bị vendor lock-in.

Định dạng phổ biến nhất để export metric là định dạng Prometheus dùng, “một bộ công cụ monitoring hệ thống và cảnh báo mã nguồn mở” ([https://prometheus.io](https://prometheus.io/)). Cũng như Loki tổng hợp và lưu trữ event log, Prometheus làm điều tương tự với metric.

Trong phần này bạn sẽ thấy cách cấu hình metric trong Spring Boot. Sau đó bạn dùng Prometheus để tổng hợp metric và Grafana để trực quan hóa chúng trong dashboard.

#### 13.3.1 Cấu hình metric với Spring Boot Actuator và Micrometer

Spring Boot Actuator auto-configure sẵn Micrometer để thu thập metric về ứng dụng Java. Một cách công bố các metric này là bật HTTP endpoint `/actuator/metrics` do Actuator implement. Hãy xem cách làm.

Trong dự án Catalog Service (catalog-service), cập nhật file application.yml để công bố endpoint `metrics` qua HTTP.

**Listing 13.12 Công bố Actuator endpoint `metrics`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health, metrics  ❶
```

❶ Công bố cả endpoint health và metrics

Đảm bảo các backing service mà Catalog Service cần đang chạy bằng lệnh sau:

```bash
$ docker-compose up -d polar-keycloak polar-postgres
```

Sau đó chạy ứng dụng (`./gradlew bootRun`), và gọi endpoint `/actuator/metrics`:

```bash
$ http :9001/actuator/metrics
```

Kết quả là một tập hợp metric mà bạn có thể khám phá thêm bằng cách thêm tên metric vào endpoint (ví dụ, `/actuator/metrics/jvm.memory.used`).

Micrometer cung cấp instrumentation để tạo ra các metric đó, nhưng bạn có thể muốn export chúng theo định dạng khác. Sau khi quyết định dùng giải pháp monitoring nào để thu thập và lưu metric, bạn sẽ cần thêm dependency cụ thể cho công cụ đó. Trong Grafana observability stack, công cụ đó là Prometheus.

Trong dự án Catalog Service (catalog-service), cập nhật file build.gradle với dependency là library Micrometer cung cấp tích hợp với Prometheus. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 13.13 Thêm dependency cho Micrometer Prometheus**

```groovy
dependencies {
  ...
  runtimeOnly 'io.micrometer:micrometer-registry-prometheus'
}
```

Sau đó cập nhật file application.yml để công bố Actuator endpoint `prometheus` qua HTTP. Bạn cũng có thể bỏ endpoint `metrics` chung chung hơn, vì ta sẽ không dùng nó nữa.

**Listing 13.14 Công bố Actuator endpoint `prometheus`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health, prometheus  ❶
```

❶ Công bố cả endpoint health và prometheus

Chiến lược mặc định của Prometheus là pull-based, nghĩa là một instance Prometheus scrape (*kéo*) metric từ ứng dụng theo các khoảng thời gian đều đặn qua một endpoint chuyên dụng, trong trường hợp Spring Boot là `/actuator/prometheus`. Chạy lại ứng dụng (`./gradlew bootRun`), và gọi endpoint Prometheus để kiểm tra kết quả:

```bash
$ http :9001/actuator/prometheus
```

Kết quả là cùng tập metric bạn nhận được từ endpoint `metrics`, nhưng lần này được export theo định dạng Prometheus hiểu được. Đoạn sau là một phần trích từ response đầy đủ, làm nổi bật các metric liên quan đến số thread hiện tại:

```text
# HELP jvm_threads_states_threads The current number of threads
# TYPE jvm_threads_states_threads gauge
jvm_threads_states_threads{state="terminated",} 0.0
jvm_threads_states_threads{state="blocked",} 0.0
jvm_threads_states_threads{state="waiting",} 13.0
jvm_threads_states_threads{state="timed-waiting",} 7.0
jvm_threads_states_threads{state="new",} 0.0
jvm_threads_states_threads{state="runnable",} 11.0
```

Định dạng này dựa trên plain text và được gọi là *Prometheus exposition format*. Do Prometheus được dùng rộng rãi để tạo và export metric, định dạng này đã được hoàn thiện và chuẩn hóa trong OpenMetrics ([https://openmetrics.io](https://openmetrics.io/)), một dự án incubating của CNCF. Spring Boot hỗ trợ cả định dạng Prometheus gốc (hành vi mặc định) lẫn OpenMetrics, tùy theo header `Accept` của HTTP request. Nếu muốn lấy metric theo định dạng OpenMetrics, bạn cần yêu cầu tường minh:

```bash
$ http :9001/actuator/prometheus \
    'Accept:application/openmetrics-text; version=1.0.0; charset=utf-8'
```

Khi phân tích xong các metric Prometheus, dừng ứng dụng (Ctrl-C) và mọi container (`docker-compose down`).

> **Lưu ý**
>
> Bạn có thể gặp tình huống cần thu thập metric từ các ứng dụng ephemeral hoặc batch job không chạy đủ lâu để bị pull. Khi đó, Spring Boot cho phép bạn áp dụng chiến lược push-based để chính ứng dụng gửi metric đến Prometheus server. Tài liệu chính thức giải thích cách cấu hình hành vi này (http://spring.io/projects/spring-boot).

Spring Boot Actuator dựa vào instrumentation của Micrometer và cung cấp auto-configuration để tạo metric cho nhiều công nghệ bạn có thể dùng trong ứng dụng: JVM, logger, Spring MVC, Spring WebFlux, RestTemplate, WebClient, data source, Hibernate, Spring Data, RabbitMQ, v.v.

Khi Spring Cloud Gateway nằm trong classpath, như trường hợp Edge Service, các metric bổ sung về gateway route sẽ được export. Một số library, như Resilience4J, đóng góp instrumentation Micrometer chuyên dụng qua các dependency cụ thể để đăng ký thêm metric.

Mở file build.gradle trong dự án Edge Service (edge-service), và thêm dependency sau để đưa vào instrumentation Micrometer cho Resilience4J. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 13.15 Thêm dependency cho Micrometer Resilience4J**

```groovy
dependencies {
  ...
  runtimeOnly 'io.github.resilience4j:resilience4j-micrometer'
}
```

Giờ ta đã cấu hình Spring Boot công bố metric, hãy xem cách cấu hình Prometheus để scrape chúng và Grafana để trực quan hóa chúng.

#### 13.3.2 Monitor metric với Prometheus và Grafana

Giống Loki, Prometheus thu thập và lưu trữ metric. Nó thậm chí cung cấp GUI để trực quan hóa metric và định nghĩa alarm, nhưng ta sẽ dùng Grafana cho việc đó vì đây là công cụ toàn diện hơn.

Metric được lưu dưới dạng dữ liệu time-series, gồm timestamp lúc chúng được ghi nhận và, tùy chọn, các label. Trong Prometheus, label là cặp key/value bổ sung thông tin cho metric đang được ghi. Ví dụ, một metric ghi số thread ứng dụng đang dùng có thể được bổ sung label để phân loại trạng thái của thread (như blocked, waiting hay idle). Label giúp tổng hợp và truy vấn metric.

Micrometer đưa ra khái niệm *tag*, tương đương với *label* của Prometheus. Trong Spring Boot, bạn có thể dùng configuration property để định nghĩa các label chung cho mọi metric mà một ứng dụng tạo ra. Ví dụ, sẽ hữu ích khi thêm label `application` gắn mỗi metric với tên ứng dụng tạo ra nó.

Mở dự án Catalog Service (catalog-service), vào file application.yml, và định nghĩa một Micrometer tag chứa tên ứng dụng, tag này sẽ tạo thành label được áp dụng cho mọi metric. Vì tên ứng dụng đã được định nghĩa trong property `spring.application.name`, hãy dùng lại thay vì lặp giá trị.

**Listing 13.16 Gắn tag tên ứng dụng cho mọi metric**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health, prometheus
  endpoint:
    health:
      show-details: always
      show-components: always
      probes:
        enabled: true
  metrics:
    tags:
      application: ${spring.application.name}  ❶
```

❶ Thêm một Micrometer common tag chứa tên ứng dụng. Điều này khiến một Prometheus label được áp dụng cho mọi metric.

Với thay đổi này, mọi metric sẽ có label `application` chứa tên ứng dụng, rất hữu ích khi truy vấn metric và xây dựng dashboard để trực quan hóa chúng trong Grafana:

```text
jvm_threads_states_threads{application="catalog-service",state="waiting",} 13.0
```

Bạn đã gặp Grafana khi làm việc với log. Cũng như bạn đã duyệt log bằng cách dùng Loki làm data source cho Grafana, bạn có thể truy vấn metric bằng cách dùng Prometheus làm data source. Hơn nữa, bạn có thể dùng metric mà Prometheus lưu để định nghĩa dashboard, trực quan hóa dữ liệu bằng đồ họa, và đặt alarm hay thông báo khi một số metric trả về các giá trị nguy cấp đã biết. Ví dụ, khi tỉ lệ HTTP request thất bại mỗi phút vượt một ngưỡng nhất định, bạn có thể muốn nhận alarm hoặc thông báo để hành động. Hình 13.5 minh họa kiến trúc monitoring.

![Hình 13.5. Kiến trúc monitoring cho ứng dụng cloud native dựa trên Grafana stack](images/13-observability-and-monitoring/fig-05.png)

*Hình 13.5. Kiến trúc monitoring cho ứng dụng cloud native dựa trên Grafana stack*

Trong dự án Polar Deployment (polar-deployment), cập nhật cấu hình Docker Compose (docker/docker-compose.yml) để thêm Prometheus. Grafana đã được cấu hình dùng Prometheus làm data source trong các file cấu hình bạn đã đưa vào dự án trước đó từ Chapter13/13-end/polar-deployment/docker/observability.

**Listing 13.17 Định nghĩa container Prometheus để thu thập metric**

```yaml
version: "3.8"
services:
  ...

  grafana:
    image: grafana/grafana:9.1.2
    container_name: grafana
    depends_on:
      - loki
      - prometheus  ❶
    ...

  prometheus:
    image: prom/prometheus:v2.38.0
    container_name: prometheus
    ports:
      - "9090:9090"
    volumes:  ❷
      - ./observability/prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
```

❶ Đảm bảo Prometheus được khởi động trước Grafana

❷ Volume được dùng để nạp cấu hình cho việc scrape của Prometheus.

Khác với Loki, ta không cần component chuyên dụng để thu thập metric từ ứng dụng. Container Prometheus Server có thể vừa thu thập vừa lưu metric.

Tiếp theo, mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker), và chạy toàn bộ monitoring stack bằng lệnh sau:

```bash
$ docker-compose up -d grafana
```

Container Prometheus được cấu hình để poll metric mỗi 2 giây từ tất cả ứng dụng Spring Boot trong Polar Bookshop khi chúng chạy dưới dạng container. Đóng gói Catalog Service thành container image (`./gradlew bootBuildImage`), và chạy nó từ Docker Compose:

```bash
$ docker-compose up -d catalog-service
```

Gửi vài request đến Catalog Service (`http :9001/books`), rồi mở cửa sổ trình duyệt và vào Grafana tại http://localhost:3000 (`user`/`password`). Trong phần Explore, bạn có thể truy vấn metric giống như đã duyệt log. Chọn Prometheus làm data source, chọn Last 5 Minutes trong menu thả xuống về thời gian, và truy vấn các metric liên quan đến bộ nhớ JVM mà ứng dụng sử dụng như sau (hình 13.6):

```text
jvm_memory_used_bytes{application="catalog-service"}
```

![Hình 13.6. Trong Grafana, bạn có thể duyệt và truy vấn metric được Prometheus tổng hợp và lưu trữ](images/13-observability-and-monitoring/fig-06.png)

*Hình 13.6. Trong Grafana, bạn có thể duyệt và truy vấn metric được Prometheus tổng hợp và lưu trữ.*

Dữ liệu metric có thể dùng để vẽ dashboard để monitor các khía cạnh khác nhau của ứng dụng. Chọn Dashboards > Manage ở menu trái, và khám phá các dashboard tôi đã đưa vào Grafana, được gom trong thư mục Application.

Ví dụ, mở JVM Dashboard (hình 13.7). Nó trực quan hóa các metric khác nhau về JVM nơi ứng dụng Spring Boot chạy, như mức sử dụng CPU, heap memory, non-heap memory, garbage collection và thread.

![Hình 13.7. Trong Grafana, dashboard có thể dùng để trực quan hóa metric của Prometheus](images/13-observability-and-monitoring/fig-07.png)

*Hình 13.7. Trong Grafana, dashboard có thể dùng để trực quan hóa metric của Prometheus.*

Trên trang Dashboards, khám phá các dashboard khác tôi đã cấu hình để quan sát rõ hơn các ứng dụng Polar Bookshop. Mỗi dashboard được bổ sung thông tin về mục tiêu và cách sử dụng nó.

Khi kiểm tra xong metric của ứng dụng trong Grafana, dừng mọi container (`docker-compose down`).

#### 13.3.3 Cấu hình metric Prometheus trong Kubernetes

Khi chạy ứng dụng trong Kubernetes, ta có thể dùng các annotation chuyên dụng để đánh dấu container nào Prometheus server cần scrape, và cho nó biết HTTP endpoint và số port cần gọi.

Bạn sẽ có dịp test thiết lập này ở phần sau của sách, khi ta deploy toàn bộ Grafana observability stack vào một Kubernetes cluster production. Trước mắt, hãy chuẩn bị Deployment manifest cho tất cả ứng dụng Spring Boot trong Polar Bookshop. Ví dụ, listing sau cho thấy cách thay đổi manifest của Catalog Service (catalog-service/k8s/deployment.yml).

**Listing 13.18 Annotate Catalog Service để Prometheus scrape metric**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  labels:
    app: catalog-service
spec:
  replicas: 1
  selector:
    matchLabels:
      app: catalog-service
  template:
    metadata:
      labels:
        app: catalog-service
      annotations:
        prometheus.io/scrape: "true"  ❶
        prometheus.io/path: /actuator/prometheus  ❷
        prometheus.io/port: "9001"  ❸
  ...
```

❶ Báo hiệu rằng Prometheus nên scrape các container trong Pod này

❷ Xác định HTTP endpoint công bố metric Prometheus

❸ Chỉ định số port nơi metrics endpoint khả dụng

Annotation trong Kubernetes manifest phải có kiểu `String`, vì vậy cần dấu nháy cho những giá trị có thể bị parse nhầm thành số hoặc Boolean.

Hãy cấu hình metric và Prometheus cho tất cả ứng dụng còn lại trong hệ thống Polar Bookshop, bao gồm cấu hình cho Kubernetes manifest. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end).

Phần tiếp theo sẽ đề cập đến một loại telemetry nữa mà ta cần để monitor ứng dụng và làm cho chúng observable: trace.

### 13.4 Distributed tracing với OpenTelemetry và Tempo

Event log, health probe và metric cung cấp nhiều dữ liệu giá trị để suy ra trạng thái bên trong của ứng dụng. Tuy nhiên, không cái nào trong số đó tính đến việc ứng dụng cloud native là hệ thống phân tán. Một request của người dùng nhiều khả năng được xử lý bởi nhiều ứng dụng, nhưng đến giờ ta chưa có cách nào tương quan dữ liệu vượt qua ranh giới ứng dụng.

Một cách đơn giản để giải quyết vấn đề đó là tạo một định danh cho mỗi request ở rìa hệ thống (*correlation ID*), dùng nó trong event log, và chuyển tiếp nó đến các service liên quan khác. Nhờ correlation ID đó, ta có thể lấy mọi log message liên quan đến một transaction cụ thể từ nhiều ứng dụng.

Nếu đi tiếp theo ý tưởng đó, ta sẽ đến với *distributed tracing*, một kỹ thuật theo dõi request khi chúng đi qua hệ thống phân tán, cho phép ta khoanh vùng nơi xảy ra lỗi và troubleshoot vấn đề hiệu năng. Có ba khái niệm chính trong distributed tracing:

- Một *trace* biểu diễn các hoạt động gắn với một request hoặc transaction, được định danh duy nhất bằng *trace ID*. Nó gồm một hay nhiều span trải qua một hay nhiều service.
- Mỗi bước xử lý request được gọi là một *span*, được đặc trưng bởi timestamp bắt đầu và kết thúc, và được định danh duy nhất bằng cặp trace ID và *span ID*.
- *Tag* là metadata cung cấp thông tin bổ sung về ngữ cảnh của span, như request URI, username của người dùng đang đăng nhập, hay định danh tenant.

Hãy xét một ví dụ. Trong Polar Bookshop, bạn có thể lấy sách qua gateway (Edge Service), và request sau đó được chuyển tiếp đến Catalog Service. Trace liên quan đến việc xử lý một request như vậy sẽ bao gồm hai ứng dụng này và ít nhất ba span:

- Span đầu tiên là bước Edge Service thực hiện để nhận HTTP request ban đầu.
- Span thứ hai là bước Edge Service thực hiện để định tuyến request đến Catalog Service.
- Span thứ ba là bước Catalog Service thực hiện để xử lý request được định tuyến đến.

Có nhiều lựa chọn liên quan đến hệ thống distributed tracing. Trước hết, ta phải chọn định dạng và protocol dùng để tạo và truyền trace. Ta sẽ dùng OpenTelemetry (còn gọi là *OTel*), một dự án incubating của CNCF đang nhanh chóng trở thành chuẩn de facto cho distributed tracing và hướng tới hợp nhất việc thu thập dữ liệu telemetry ([https://opentelemetry.io](https://opentelemetry.io/)).

Tiếp theo, ta cần chọn dùng trực tiếp OpenTelemetry (với OpenTelemetry Java instrumentation) hay dựa vào một façade instrument code theo cách trung lập với vendor và tích hợp với các hệ thống distributed tracing khác nhau (như Spring Cloud Sleuth). Ta sẽ chọn phương án đầu.

Khi các ứng dụng đã được instrument cho distributed tracing, ta cần một công cụ để thu thập và lưu trace. Trong Grafana observability stack, backend distributed tracing được chọn là Tempo, một dự án “cho phép bạn scale tracing xa nhất có thể với chi phí vận hành tối thiểu và độ phức tạp thấp hơn bao giờ hết” (https://grafana.com/oss/tempo). Khác với cách ta dùng Prometheus, Tempo theo chiến lược push-based, trong đó chính ứng dụng đẩy dữ liệu đến backend distributed tracing.

Phần này sẽ chỉ cho bạn cách hoàn thiện thiết lập Grafana observability với Tempo và dùng nó để thu thập và lưu trace. Sau đó tôi sẽ chỉ cách dùng OpenTelemetry Java instrumentation trong ứng dụng Spring Boot để tạo và gửi trace đến Tempo. Cuối cùng, bạn sẽ học cách truy vấn trace từ Grafana.

> **OpenTelemetry, Spring Cloud Sleuth và Micrometer Tracing**
>
> Đã xuất hiện một vài chuẩn để implement distributed tracing và định ra hướng dẫn tạo, truyền trace và span. OpenZipkin là dự án trưởng thành hơn ([https://zipkin.io](https://zipkin.io/)). OpenTracing và OpenCensus là các dự án mới hơn đã cố chuẩn hóa cách instrument code ứng dụng để hỗ trợ distributed tracing. Hiện cả hai đều đã deprecated, vì họ đã hợp lực làm OpenTelemetry: framework tối thượng để “instrument, tạo, thu thập và export dữ liệu telemetry (metric, log và trace).” Tempo hỗ trợ tất cả các lựa chọn đó.
>
> Spring Cloud Sleuth (https://spring.io/projects/spring-cloud-sleuth) là dự án cung cấp auto-configuration cho distributed tracing trong ứng dụng Spring Boot. Nó lo việc instrument các library thường dùng trong ứng dụng Spring và cung cấp một lớp trừu tượng trên các library distributed tracing cụ thể. OpenZipkin là lựa chọn mặc định.
>
> Trong sách này, tôi quyết định chỉ cho bạn cách dùng trực tiếp OpenTelemetry Java instrumentation vì hai lý do chính. Thứ nhất, hỗ trợ cho OpenTelemetry trong Spring Cloud Sleuth vẫn đang thử nghiệm và chưa sẵn sàng cho production tại thời điểm viết sách (https://github.com/spring-projects-experimental/spring-cloud-sleuth-otel).
>
> Thứ hai, Spring Cloud Sleuth sẽ không được phát triển thêm một khi Spring Framework 6 và Spring Boot 3 được phát hành. Dự án Spring đã tặng core framework của Sleuth cho Micrometer và lập một dự án con mới là Micrometer Tracing, nhằm cung cấp façade trung lập với vendor cho trace, tương tự điều Micrometer đã làm cho metric. Micrometer Tracing sẽ hỗ trợ OpenZipkin và OpenTelemetry. Dựa trên Micrometer Tracing, việc instrument code sẽ trở thành một khía cạnh cốt lõi của mọi library Spring, như một phần của sáng kiến Spring Observability.

#### 13.4.1 Quản lý trace với Tempo và Grafana

Backend distributed tracing chịu trách nhiệm tổng hợp, lưu trữ và làm cho trace tìm kiếm được. Tempo là giải pháp trong Grafana observability stack. Hình 13.8 minh họa kiến trúc tracing.

![Hình 13.8. Kiến trúc distributed tracing cho ứng dụng cloud native dựa trên Grafana stack](images/13-observability-and-monitoring/fig-08.png)

*Hình 13.8. Kiến trúc distributed tracing cho ứng dụng cloud native dựa trên Grafana stack*

> **Lưu ý**
>
> Hầu hết vendor đều hỗ trợ OpenTelemetry, nên bạn có thể dễ dàng đổi backend distributed tracing mà không thay đổi gì trong ứng dụng. Ví dụ, thay vì Tempo, bạn có thể gửi trace đến các platform khác như Honeycomb, Lightstep hay VMware Tanzu Observability.

Trước tiên, hãy cập nhật file Docker Compose của Polar Bookshop để thêm Tempo (polar-deployment/docker/docker-compose.yml). Grafana đã được cấu hình dùng Tempo làm data source trong các file cấu hình bạn đã đưa vào dự án trước đó từ Chapter13/13-end/polar-deployment/docker/observability.

**Listing 13.19 Định nghĩa container Tempo để thu thập và lưu trace**

```yaml
version: "3.8"
services:
  ...

  grafana:
    image: grafana/grafana:9.1.2
    container_name: grafana
    depends_on:
      - loki
      - prometheus
      - tempo  ❶
    ...

  tempo:
    image: grafana/tempo:1.5.0
    container_name: tempo
    command: -config.file /etc/tempo-config.yml  ❷
    ports:
      - "4317:4317"  ❸
    volumes:  ❹
      - ./observability/tempo/tempo.yml:/etc/tempo-config.yml
```

❶ Đảm bảo Tempo được khởi động trước Grafana

❷ Nạp cấu hình tùy chỉnh trong giai đoạn khởi động

❸ Port nhận trace dùng giao thức OpenTelemetry qua gRPC

❹ Volume được dùng để nạp cấu hình cho Tempo.

Tiếp theo, hãy chạy toàn bộ Grafana observability stack trên Docker. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose, và chạy lệnh sau:

```bash
$ docker-compose up -d grafana
```

Tempo giờ đã sẵn sàng nhận trace OpenTelemetry qua gRPC ở port 4317. Trong phần tiếp theo, bạn sẽ thấy cách cập nhật một ứng dụng Spring Boot để tạo trace và gửi chúng sang Tempo.

#### 13.4.2 Cấu hình tracing trong Spring Boot với OpenTelemetry

Dự án OpenTelemetry bao gồm instrumentation tạo trace và span cho những library Java phổ biến nhất, gồm Spring, Tomcat, Netty, Reactor, JDBC, Hibernate và Logback. OpenTelemetry Java Agent là một JAR artifact do dự án cung cấp, có thể gắn vào bất kỳ ứng dụng Java nào. Nó inject động bytecode cần thiết để bắt trace và span từ tất cả các library đó, và export chúng theo các định dạng khác nhau mà bạn không phải sửa mã nguồn Java.

Java agent thường được cung cấp cho ứng dụng lúc runtime từ bên ngoài. Để quản lý dependency tốt hơn, trong trường hợp này tôi thích dùng Gradle (hoặc Maven) để đưa file JAR của agent vào artifact ứng dụng cuối cùng. Hãy xem cách làm.

Mở dự án Catalog Service (catalog-service). Sau đó thêm dependency OpenTelemetry Java Agent vào file build.gradle. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 13.20 Thêm dependency OpenTelemetry Java Agent trong Catalog Service**

```groovy
ext {
  ...
  set('otelVersion', "1.17.0")  ❶
}
dependencies {
  ...
  runtimeOnly "io.opentelemetry.javaagent:opentelemetry-javaagent:${otelVersion}"  ❷
}
```

❶ Phiên bản OpenTelemetry

❷ OpenTelemetry agent instrument code Java một cách động qua bytecode

Ngoài việc instrument code Java để bắt trace, OpenTelemetry Java Agent còn tích hợp với SLF4J (và implementation của nó). Nó cung cấp định danh trace và span dưới dạng thông tin ngữ cảnh có thể được inject vào log message qua lớp trừu tượng MDC của SLF4J. Điều đó khiến việc đi từ log message đến trace và ngược lại cực kỳ đơn giản, cho khả năng quan sát ứng dụng tốt hơn so với truy vấn riêng lẻ từng loại telemetry.

Hãy mở rộng định dạng log mặc định mà Spring Boot dùng và thêm các thông tin ngữ cảnh sau:

- Tên ứng dụng (giá trị từ property `spring.application.name` mà ta đã cấu hình cho mọi ứng dụng)
- Định danh trace (giá trị từ trường `trace_id` do OpenTelemetry agent điền, khi được bật)
- Định danh span (giá trị từ trường `span_id` do OpenTelemetry agent điền, khi được bật)

Trong dự án Catalog Service, mở file application.yml, và thêm ba thông tin mới cạnh log level (được biểu diễn bằng `%5p`) theo cú pháp Logback. Đây là cùng định dạng mà Spring Cloud Sleuth dùng.

**Listing 13.21 Thêm thông tin ngữ cảnh vào log, cạnh trường level**

```yaml
logging:
  pattern:
    level: "%5p [${spring.application.name},%X{trace_id},%X{span_id}]"
```

❶ Đưa tên ứng dụng, trace ID và span ID vào cạnh log level (%5p)

Tiếp theo, mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service, và chạy `./gradlew bootBuildImage` để đóng gói ứng dụng thành container image.

Bước cuối là cấu hình và bật OpenTelemetry Java Agent. Để đơn giản, ta chỉ bật OpenTelemetry khi chạy ứng dụng trong container và dựa vào environment variable để cấu hình nó.

Ta cần ba phần cấu hình để bật tracing thành công:

- *Chỉ thị cho JVM nạp OpenTelemetry Java agent.* Ta làm được điều đó qua environment variable chuẩn `JAVA_TOOL_OPTIONS` mà OpenJDK hỗ trợ để cung cấp cấu hình bổ sung cho JVM.
- *Dùng tên ứng dụng để gắn tag và phân loại trace.* Ta sẽ dùng environment variable `OTEL_SERVICE_NAME` mà OpenTelemetry Java agent hỗ trợ.
- *Định nghĩa URL của backend distributed tracing.* Trong trường hợp của ta, đó là Tempo ở port 4317, và có thể cấu hình qua environment variable `OTEL_EXPORTER_OTLP_ENDPOINT` mà OpenTelemetry Java agent hỗ trợ. Mặc định, trace được gửi qua gRPC.

Vào dự án Polar Deployment (polar-deployment), và mở file Docker Compose (docker/docker-compose.yml). Sau đó thêm cấu hình cần thiết vào Catalog Service để hỗ trợ tracing.

**Listing 13.22 Định nghĩa OpenTelemetry cho container Catalog Service**

```yaml
version: "3.8"
services:
  ...

  catalog-service:
    depends_on:
      - fluent-bit
      - polar-keycloak
      - polar-postgres
      - tempo  ❶
    image: "catalog-service"
    container_name: "catalog-service"
    ports:
      - 9001:9001
      - 8001:8001
    environment:
      - JAVA_TOOL_OPTIONS=-javaagent:/workspace/BOOT-INF/lib/opentelemetry-javaagent-1.17.0.jar  ❷
      - OTEL_SERVICE_NAME=catalog-service  ❸
      - OTEL_EXPORTER_OTLP_ENDPOINT=http://tempo:4317  ❹
      - OTEL_METRICS_EXPORTER=none
    ...
```

❶ Đảm bảo Tempo được khởi động trước Catalog Service

❷ Chỉ thị JVM chạy OpenTelemetry Java agent từ đường dẫn nơi Cloud Native Buildpacks đặt các dependency của ứng dụng

❸ Tên ứng dụng, dùng để gắn tag cho trace do Catalog Service tạo ra

❹ URL của backend distributed tracing hỗ trợ OpenTelemetry protocol (OTLP)

Cuối cùng, từ cùng thư mục đó, chạy Catalog Service dưới dạng container:

```bash
$ docker-compose up -d catalog-service
```

Khi ứng dụng đã chạy, gửi vài request để kích hoạt việc tạo một số log và trace về các HTTP request của bạn:

```bash
$ http :9001/books
```

Sau đó kiểm tra log từ container (`docker logs catalog-service`). Bạn sẽ thấy mỗi log message giờ có thêm một phần mới chứa tên ứng dụng và, khi có, định danh trace và span:

```text
[catalog-service,d9e61c8cf853fe7fdf953422c5ff567a,eef9e08caea9e32a]
```

Distributed tracing giúp ta theo dõi một request qua nhiều service, nên ta cần một ứng dụng nữa để kiểm tra nó hoạt động đúng. Hãy thực hiện các thay đổi tương tự cho Edge Service để hỗ trợ OpenTelemetry. Sau đó chạy ứng dụng dưới dạng container từ file Docker Compose:

```bash
$ docker-compose up -d edge-service
```

Một lần nữa, gửi vài request để kích hoạt việc tạo log và trace về các HTTP request. Lần này bạn nên đi qua gateway:

```bash
$ http :9000/books
```

Dùng trace ID mà Catalog Service đã log, ta có thể lấy (*tương quan*) mọi bước liên quan đến việc xử lý HTTP request đến endpoint `/books` bắt đầu ở Edge Service. Khả năng đi từ log đến trace (và ngược lại) cực kỳ hữu ích để quan sát rõ hơn mọi bước liên quan đến việc xử lý một request xuyên suốt hệ thống phân tán. Hãy xem nó hoạt động thế nào trong Grafana stack.

Mở cửa sổ trình duyệt, vào Grafana (http://localhost:3000), và đăng nhập bằng thông tin được cấu hình trong Docker Compose (`user/password`). Trên trang Explore, xem log của Catalog Service (`{container_name="/catalog-service"}`), giống như ta đã làm trước đó. Tiếp theo, nhấp vào log message mới nhất để xem thêm chi tiết. Bạn sẽ thấy nút Tempo cạnh định danh trace gắn với log message đó. Nếu nhấp vào, Grafana chuyển bạn đến trace liên quan bằng dữ liệu từ Tempo, tất cả trong cùng một khung nhìn (hình 13.9).

![Hình 13.9. Trong Grafana, bạn có thể đi từ log (Loki) đến trace (Tempo) bằng trace ID có trong log](images/13-observability-and-monitoring/fig-09.png)

*Hình 13.9. Trong Grafana, bạn có thể đi từ log (Loki) đến trace (Tempo) bằng trace ID có trong log.*

Khi xem xong log và trace, dừng mọi container (`docker-compose down`). Trước khi tiếp tục, hãy cấu hình OpenTelemetry cho tất cả ứng dụng còn lại trong hệ thống Polar Bookshop. Để tham khảo, bạn có thể xem repository mã nguồn đi kèm sách này (Chapter13/13-end).

Đến giờ, ta đã làm việc với ba loại dữ liệu telemetry chính: log, metric và trace. Ta cũng đã bật health endpoint để cung cấp thêm thông tin về trạng thái ứng dụng. Phần tiếp theo sẽ trình bày cách lấy thêm nhiều thông tin hơn nữa từ ứng dụng và quan sát tốt hơn việc vận hành của chúng.

### 13.5 Quản lý và monitoring ứng dụng với Spring Boot Actuator

Trong các phần trước, tôi đã chỉ cho bạn những dữ liệu telemetry chính mà mọi ứng dụng cloud native nên cung cấp để có observability tốt hơn. Phần cuối này dành cho một số thông tin cụ thể bạn có thể lấy từ ứng dụng để suy ra được nhiều hơn về việc vận hành của chúng.

Spring Boot Actuator cung cấp nhiều tính năng để làm cho ứng dụng của bạn production-ready. Bạn đã học về health endpoint và metrics endpoint, nhưng còn nhiều hơn thế. Bảng 13.1 liệt kê một số endpoint quản lý và monitoring hữu ích nhất mà Actuator implement. Phần này sẽ chỉ cho bạn cách dùng một số trong đó.

**Bảng 13.1. Một số endpoint quản lý và monitoring hữu ích nhất do Spring Boot Actuator công bố.**

| Endpoint | Mô tả |
|---|---|
| `/beans` | Hiển thị danh sách mọi Spring bean do ứng dụng quản lý |
| `/configprops` | Hiển thị danh sách mọi bean được annotate bằng `@ConfigurationProperties` |
| `/env` | Hiển thị danh sách mọi property có trong Spring `Environment` |
| `/flyway` | Liệt kê mọi migration do Flyway chạy và trạng thái của chúng |
| `/health` | Hiển thị thông tin về sức khỏe của ứng dụng |
| `/heapdump` | Trả về một file heap dump |
| `/info` | Hiển thị thông tin tùy ý về ứng dụng |
| `/loggers` | Hiển thị cấu hình của mọi logger trong ứng dụng và cho phép bạn sửa đổi chúng |
| `/metrics` | Trả về metric về ứng dụng |
| `/mappings` | Liệt kê mọi path được định nghĩa trong web controller |
| `/prometheus` | Trả về metric về ứng dụng ở định dạng Prometheus hoặc OpenMetrics |
| `/sessions` | Liệt kê mọi session đang hoạt động do Spring Session quản lý và cho phép bạn xóa chúng |
| `/threaddump` | Trả về một thread dump ở định dạng JSON |

#### 13.5.1 Monitor các Flyway migration trong Spring Boot

Ở Chương 5 và 8, bạn đã thấy cách quản lý phiên bản database schema bằng Flyway migration và tích hợp chúng với Spring Boot, cả trong stack imperative lẫn reactive. Flyway lưu lịch sử mọi migration đã chạy trên ứng dụng trong một bảng chuyên dụng của database. Sẽ tiện nếu trích xuất thông tin đó và monitor nó, để bạn được cảnh báo nếu có migration nào thất bại.

Spring Boot Actuator cung cấp endpoint chuyên dụng (`/actuator/flyway`) để hiển thị thông tin về mọi migration do Flyway chạy, gồm trạng thái, ngày, loại và phiên bản. Như đã học ở các phần trước, bạn có thể bật các HTTP endpoint mới cho Actuator implement qua property `management.endpoints.web.exposure.include`. Hãy xem nó hoạt động.

> **Lưu ý**
>
> Nếu bạn dùng Liquibase thay vì Flyway, Spring Boot Actuator cung cấp endpoint `/actuator/liquibase`.

Mở dự án Catalog Service (catalog-service), vào file application.yml, và cấu hình để Spring Boot Actuator công bố endpoint Flyway qua HTTP.

**Listing 13.23 Công bố Actuator endpoint `flyway`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: flyway, health, prometheus  ❶
```

❶ Thêm flyway vào danh sách Actuator endpoint được công bố qua HTTP

Sau đó chạy các backing service mà Catalog Service cần dưới dạng container. Từ file Docker Compose của bạn, thực thi lệnh sau:

```bash
$ docker-compose up -d polar-keycloak polar-postgres
```

Tiếp theo, chạy Catalog Service (`./gradlew bootRun`), và gọi endpoint Flyway:

```bash
$ http :9001/actuator/flyway
```

Kết quả là một file JSON chứa danh sách mọi migration do Flyway chạy cùng chi tiết của chúng. Đoạn sau là một phần trích từ response đầy đủ:

```json
{
  "contexts": {
    "catalog-service": {
      "flywayBeans": {
        "flyway": {
          "migrations": [
            {
              "checksum": -567578088,  ❶
              "description": "Initial schema",  ❷
              "executionTime": 66,
              "installedBy": "user",
              "installedOn": "2022-03-19T17:06:54Z",  ❸
              "installedRank": 1,
              "script": "V1__Initial_schema.sql",  ❹
              "state": "SUCCESS",  ❺
              "type": "SQL",  ❻
              "version": "1"  ❼
            },
            ...
          ]
        }
      }
    }
  }
}
```

❶ Checksum của migration script, dùng để đảm bảo file chưa bị thay đổi

❷ Mô tả của migration

❸ Thời điểm migration được thực hiện

❹ Tên script chứa code migration

❺ Trạng thái thực thi migration

❻ Loại migration (SQL hay Java)

❼ Phiên bản migration (được định nghĩa trong tên file script)

#### 13.5.2 Công bố thông tin ứng dụng

Trong tất cả endpoint mà Spring Boot Actuator implement, `/actuator/info` là endpoint đặc biệt nhất, vì nó không trả về dữ liệu nào. Thay vào đó, bạn tự quyết định dữ liệu nào bạn thấy hữu ích.

Một cách đóng góp dữ liệu cho endpoint là qua configuration property. Ví dụ, vào dự án Catalog Service (catalog-service), mở file application.yml, và thêm property sau để đưa vào tên hệ thống mà Catalog Service là một phần. Bạn cũng cần bật công bố endpoint `info` qua HTTP (tương tự những gì ta đã làm với các endpoint khác) và bật contributor `env` chịu trách nhiệm parse mọi property có tiền tố `info.`.

**Listing 13.24 Công bố và cấu hình Actuator endpoint `info`**

```yaml
info:
  system: Polar Bookshop  ❶

management:
  endpoints:
    web:
      exposure:
        include: flyway, health, info, prometheus  ❷
  info:
    env:
      enabled: true  ❸
```

❶ Mọi property bắt đầu bằng tiền tố “info.” sẽ được endpoint info trả về.

❷ Thêm info vào danh sách Actuator endpoint được công bố qua HTTP

❸ Bật thông tin môi trường lấy từ các property “info.”

Bạn cũng có thể đưa vào thông tin do Gradle hoặc Maven tự sinh về bản build của ứng dụng hoặc Git commit cuối cùng. Hãy xem cách thêm chi tiết về cấu hình build của ứng dụng. Trong dự án Catalog Service, vào file build.gradle và cấu hình task `springBoot` để sinh build information, thông tin này sẽ được parse thành đối tượng `BuildProperties` và đưa vào kết quả của endpoint `info`.

**Listing 13.25 Cấu hình Spring Boot để đưa vào thông tin build**

```groovy
springBoot {
  buildInfo()  ❶
}
```

❶ Lưu thông tin build vào file META-INF/build-info.properties, được đối tượng BuildProperties parse.

Hãy thử. Chạy lại Catalog Service (`./gradlew bootRun`). Sau đó gọi endpoint info:

```bash
$ http :9001/actuator/info
```

Kết quả sẽ là một đối tượng JSON chứa thông tin build và property tùy chỉnh `info.system` mà ta đã định nghĩa tường minh:

```json
{
  "build": {
    "artifact": "catalog-service",
    "group": "com.polarbookshop",
    "name": "catalog-service",
    "time": "2021-08-06T12:56:25.035Z",
    "version": "0.0.1-SNAPSHOT"
  },
  "system": "Polar Bookshop"
}
```

Bạn có thể công bố thêm thông tin về hệ điều hành và phiên bản Java đang dùng. Cả hai đều bật được qua configuration property. Hãy cập nhật file application.yml của dự án Catalog Service như sau.

**Listing 13.26 Thêm chi tiết Java và OS vào Actuator endpoint `info`**

```yaml
management:
  ...
  info:
    env:
      enabled: true
    java:
      enabled: true  ❶
    os:
      enabled: true  ❷
```

❶ Bật thông tin Java trong endpoint info

❷ Bật thông tin OS trong endpoint info

Hãy thử. Chạy lại Catalog Service (`./gradlew bootRun`). Sau đó gọi endpoint info:

```bash
$ http :9001/actuator/info
```

Kết quả giờ bao gồm thêm thông tin về phiên bản Java và hệ điều hành đang dùng, sẽ khác nhau tùy nơi bạn chạy ứng dụng:

```json
{
  ...
  "java": {
    "version": "17.0.3",
    "vendor": {
      "name": "Eclipse Adoptium",
      "version": "Temurin-17.0.3+7"
    },
    "runtime": {
      "name": "OpenJDK Runtime Environment",
      "version": "17.0.3+7"
    },
    "jvm": {
      "name": "OpenJDK 64-Bit Server VM",
      "vendor": "Eclipse Adoptium",
      "version": "17.0.3+7"
    }
  },
  "os": {
    "name": "Mac OS X",
    "version": "12.3.1",
    "arch": "aarch64"
  }
}
```

#### 13.5.3 Tạo và phân tích heap dump

Trong số những lỗi khó chịu nhất khi debug ứng dụng Java, memory leak có lẽ là thứ đầu tiên ta nghĩ đến. Công cụ monitoring nên cảnh báo bạn khi phát hiện dấu hiệu memory leak, thường được suy ra khi metric mức sử dụng JVM heap cứ tăng dần theo thời gian. Nếu không bắt được memory leak sớm, ứng dụng sẽ ném lỗi `OutOfMemoryError` đáng sợ và crash.

Một khi nghi ngờ ứng dụng bị memory leak, bạn phải tìm ra đối tượng nào đang bị giữ trong bộ nhớ và cản trở garbage collection. Có nhiều cách để tìm các đối tượng gây vấn đề. Ví dụ, bạn có thể bật Java Flight Recorder hoặc gắn một profiler như jProfiler vào ứng dụng đang chạy. Cách khác là chụp snapshot mọi đối tượng Java trong heap memory của JVM (một *heap dump*), rồi phân tích nó bằng công cụ chuyên dụng để tìm nguyên nhân gốc của memory leak.

Spring Boot Actuator cung cấp một endpoint tiện lợi (`/actuator/heapdump`) mà bạn có thể gọi để tạo heap dump. Hãy xem nó hoạt động. Vào dự án Catalog Service (catalog-service), mở file application.yml, và cấu hình Actuator để công bố endpoint `heapdump`.

**Listing 13.27 Công bố Actuator endpoint `heapdump`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: flyway, health, heapdump, info, prometheus  ❶
```

❶ Thêm heapdump vào danh sách Actuator endpoint được công bố qua HTTP

Tiếp theo, build và chạy Catalog Service (`./gradlew bootRun`). Cuối cùng, gọi endpoint `heapdump`:

```bash
$ http --download :9001/actuator/heapdump
```

Lệnh sẽ lưu file heapdump.bin vào thư mục hiện tại. Sau đó bạn có thể mở nó bằng công cụ chuyên phân tích heap như VisualVM ([https://visualvm.github.io](https://visualvm.github.io/)) hoặc JDK Mission Control (https://adoptopenjdk.net/jmc.html). Hình 13.10 cho thấy một ví dụ phân tích heap trong VisualVM.

![Hình 13.10. VisualVM cung cấp công cụ phân tích heap dump của ứng dụng Java](images/13-observability-and-monitoring/fig-10.png)

*Hình 13.10. VisualVM cung cấp công cụ phân tích heap dump của ứng dụng Java.*

Cuối cùng, dừng tiến trình ứng dụng (Ctrl-C) và mọi container (`docker-compose down`).

Tôi khuyến khích bạn xem tài liệu chính thức của Spring Boot Actuator, thử tất cả endpoint được hỗ trợ, và làm cho các ứng dụng của hệ thống Polar Bookshop observable hơn. Để lấy cảm hứng, hãy xem repository mã nguồn đi kèm sách để biết tôi đã bật những endpoint nào trên từng ứng dụng (Chapter13/13-end). Đó là những công cụ mạnh mà bạn nhiều khả năng sẽ thấy hữu ích và tiện lợi trong các ứng dụng thực tế chạy ở production.

### Tóm tắt

- Observability là một thuộc tính của ứng dụng cloud native, đo mức độ ta có thể suy ra trạng thái bên trong của ứng dụng từ các đầu ra của nó.
- Monitoring là kiểm soát các trạng thái lỗi đã biết. Observability đi xa hơn và cho phép ta đặt câu hỏi về những điều chưa biết.
- Log (hay event log) là các bản ghi rời rạc về những điều đã xảy ra theo thời gian trong một ứng dụng phần mềm.
- Spring Boot hỗ trợ logging qua SLF4J, cung cấp façade trên các logging library phổ biến nhất.
- Mặc định, log được in ra standard output theo khuyến nghị của phương pháp luận 15-Factor.
- Khi dùng Grafana observability stack, Fluent Bit thu thập log do mọi ứng dụng tạo ra và chuyển tiếp đến Loki, nơi lưu trữ và làm cho chúng tìm kiếm được. Sau đó bạn có thể dùng Grafana để duyệt log.
- Ứng dụng nên công bố health endpoint để kiểm tra trạng thái của chúng.
- Spring Boot Actuator công bố một health endpoint tổng thể hiển thị trạng thái của ứng dụng và mọi component hay service nó có thể dùng. Nó cũng cung cấp các endpoint chuyên biệt để Kubernetes dùng làm liveness probe và readiness probe.
- Khi liveness probe báo down, nghĩa là ứng dụng đã rơi vào trạng thái lỗi không thể phục hồi, nên Kubernetes sẽ thử restart nó.
- Khi readiness probe báo down, ứng dụng chưa sẵn sàng xử lý request, nên Kubernetes sẽ ngừng mọi traffic hướng đến instance đó.
- Metric là dữ liệu dạng số về ứng dụng, được đo theo các khoảng thời gian đều đặn.
- Spring Boot Actuator tận dụng façade Micrometer để instrument code Java, tạo metric và công bố chúng qua endpoint chuyên dụng.
- Khi Prometheus client nằm trên classpath, Spring Boot có thể công bố metric ở định dạng Prometheus hoặc OpenMetrics.
- Khi dùng Grafana observability stack, Prometheus tổng hợp và lưu metric từ mọi ứng dụng. Sau đó bạn có thể dùng Grafana để truy vấn metric, thiết kế dashboard và đặt cảnh báo.
- Distributed tracing, một kỹ thuật theo dõi request khi chúng đi qua hệ thống phân tán, cho phép ta khoanh vùng nơi xảy ra lỗi trong hệ thống phân tán và troubleshoot vấn đề hiệu năng.
- Trace được đặc trưng bởi trace ID và gồm nhiều span, biểu diễn các bước trong một transaction.
- Dự án OpenTelemetry gồm các API và instrumentation tạo trace và span cho những library Java phổ biến nhất.
- OpenTelemetry Java Agent là một JAR artifact do dự án cung cấp, có thể gắn vào bất kỳ ứng dụng Java nào. Nó inject động bytecode cần thiết để bắt trace và span từ tất cả các library đó và export chúng theo các định dạng khác nhau mà không phải sửa tường minh mã nguồn Java.
- Khi dùng Grafana observability stack, Tempo tổng hợp và lưu metric từ mọi ứng dụng. Sau đó bạn có thể dùng Grafana để truy vấn trace và tương quan chúng với log.
- Spring Boot Actuator cung cấp các endpoint quản lý và monitoring để đáp ứng mọi yêu cầu bạn có thể có nhằm làm cho ứng dụng production-ready.
