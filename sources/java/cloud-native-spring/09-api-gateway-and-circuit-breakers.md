# Chương 9. API gateway và circuit breaker

Chương này gồm các nội dung

- Triển khai edge service bằng Spring Cloud Gateway và Reactive Spring
- Cấu hình circuit breaker bằng Spring Cloud Circuit Breaker và Resilience4J
- Định nghĩa rate limiter bằng Spring Cloud Gateway và Redis
- Quản lý session phân tán bằng Spring Session Data Redis
- Định tuyến traffic của ứng dụng bằng Kubernetes Ingress

Ở chương trước, bạn đã học một số khía cạnh của việc xây dựng ứng dụng resilient, scalable và tiết kiệm chi phí theo mô hình reactive. Trong chương này, Spring reactive stack sẽ là nền tảng để triển khai một API gateway cho hệ thống Polar Bookshop. API gateway là một pattern phổ biến trong các kiến trúc phân tán như microservices, dùng để tách rời các API nội bộ khỏi client. Khi đã thiết lập một điểm vào như vậy cho hệ thống, bạn cũng có thể dùng nó để xử lý các cross-cutting concern (mối quan tâm xuyên suốt) như security, monitoring và resilience.

Chương này sẽ hướng dẫn bạn dùng Spring Cloud Gateway để xây dựng ứng dụng Edge Service, triển khai API gateway và một số cross-cutting concern đó. Bạn sẽ cải thiện khả năng resilience của hệ thống bằng cách cấu hình circuit breaker với Spring Cloud Circuit Breaker, định nghĩa rate limiter với Spring Data Redis Reactive, và dùng retry cùng timeout giống như đã học ở chương trước.

Tiếp theo, tôi sẽ bàn về cách thiết kế ứng dụng stateless. Một số state cần được lưu lại để ứng dụng có ích; bạn đã dùng cơ sở dữ liệu quan hệ rồi. Chương này sẽ hướng dẫn bạn lưu state của web session bằng Spring Session Data Redis, dựa trên một NoSQL data store in-memory.

Cuối cùng, bạn sẽ thấy cách quản lý truy cập từ bên ngoài vào các ứng dụng chạy trong Kubernetes cluster bằng Kubernetes Ingress API.

Hình 9.1 cho thấy hệ thống Polar Bookshop sẽ trông thế nào sau khi hoàn thành chương này.

![Hình 9.1. Kiến trúc của hệ thống Polar Bookshop sau khi thêm Edge Service và Redis](images/09-api-gateway-and-circuit-breakers/fig-01.png)

*Hình 9.1. Kiến trúc của hệ thống Polar Bookshop sau khi thêm Edge Service và Redis*

> **Lưu ý**
>
> Mã nguồn các ví dụ trong chương này nằm trong thư mục Chapter09/09-begin và Chapter09/09-end, chứa trạng thái ban đầu và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 9.1 Edge server và Spring Cloud Gateway

Spring Cloud Gateway là một dự án xây dựng trên Spring WebFlux và Project Reactor, cung cấp API gateway và một nơi tập trung để xử lý các cross-cutting concern như security, resilience và monitoring. Nó được làm ra cho lập trình viên, và phù hợp cả với kiến trúc Spring lẫn các môi trường không đồng nhất.

API gateway cung cấp một điểm vào cho hệ thống của bạn. Trong các hệ thống phân tán như microservices, đây là cách thuận tiện để tách client khỏi mọi thay đổi trong API của các service nội bộ. Bạn được tự do thay đổi cách phân rã hệ thống thành các service và API của chúng, vì gateway có thể chuyển đổi từ một public API ổn định hơn, thân thiện với client hơn sang API nội bộ.

Giả sử bạn đang chuyển từ monolith sang microservices. Khi đó, API gateway có thể được dùng làm *monolith strangler* và bọc các ứng dụng legacy cho đến khi chúng được migrate sang kiến trúc mới, giữ cho quá trình này trong suốt với client. Trong trường hợp có nhiều loại client (single-page application, ứng dụng di động, ứng dụng desktop, thiết bị IoT), API gateway cho phép bạn cung cấp cho từng loại một API được thiết kế phù hợp hơn với nhu cầu của chúng (còn gọi là pattern *backend-for-frontend*). Đôi khi gateway cũng có thể triển khai pattern *API composition*, cho phép bạn query và join dữ liệu từ nhiều service trước khi trả kết quả về client (ví dụ, dùng dự án mới Spring for GraphQL).

Các lời gọi được gateway chuyển tiếp đến các service downstream theo những quy tắc routing đã chỉ định, tương tự reverse proxy. Nhờ vậy client không cần theo dõi các service khác nhau tham gia vào một transaction, logic của client đơn giản hơn và số lời gọi nó phải thực hiện cũng giảm.

Vì API gateway là điểm vào của hệ thống, nó cũng là nơi rất thích hợp để xử lý các cross-cutting concern như security, monitoring và resilience. *Edge server* là các ứng dụng nằm ở rìa hệ thống, triển khai những khía cạnh như API gateway và cross-cutting concern. Bạn có thể cấu hình circuit breaker để ngăn lỗi lan truyền dây chuyền khi gọi các service downstream. Bạn có thể định nghĩa retry và timeout cho mọi lời gọi đến các service nội bộ. Bạn có thể kiểm soát traffic đi vào và áp chính sách quota để giới hạn việc sử dụng hệ thống theo một số tiêu chí (chẳng hạn hạng thành viên của người dùng: basic, premium, pro). Bạn cũng có thể triển khai authentication và authorization ở rìa rồi truyền token đến các service downstream (như bạn sẽ thấy ở Chương 11 và 12).

Tuy nhiên, cần nhớ rằng edge server làm hệ thống phức tạp thêm. Đó là thêm một thành phần phải build, deploy và quản lý trên production. Nó cũng thêm một network hop vào hệ thống, nên response time sẽ tăng. Chi phí này thường không đáng kể, nhưng bạn nên ghi nhớ. Vì edge server là điểm vào của hệ thống, nó có nguy cơ trở thành single point of failure. Để giảm thiểu ở mức cơ bản, bạn nên deploy ít nhất hai replica của edge server, theo đúng cách chúng ta đã bàn cho config server ở Chương 4.

Spring Cloud Gateway đơn giản hóa đáng kể việc xây dựng edge service, chú trọng sự đơn giản và năng suất. Hơn nữa, vì dựa trên reactive stack, nó có thể scale hiệu quả để xử lý khối lượng công việc lớn vốn tự nhiên xuất hiện ở rìa hệ thống.

Phần tiếp theo sẽ hướng dẫn bạn dựng một edge server bằng Spring Cloud Gateway. Bạn sẽ tìm hiểu về route, predicate và filter, là các khối xây dựng của gateway. Và bạn sẽ áp dụng các pattern retry và timeout đã học ở chương trước vào tương tác giữa gateway và các service downstream.

> **Lưu ý**
>
> Nếu bạn chưa làm theo các ví dụ ở những chương trước, bạn có thể xem repository đi kèm sách và dùng dự án trong Chapter09/09-begin làm điểm khởi đầu (https://github.com/ThomasVitale/cloud-native-spring-in-action).

#### 9.1.1 Khởi tạo edge server với Spring Cloud Gateway

Hệ thống Polar Bookshop cần một edge server để định tuyến traffic đến các API nội bộ và giải quyết một số cross-cutting concern. Bạn có thể khởi tạo dự án Edge Service mới từ Spring Initializr ([https://start.spring.io](https://start.spring.io/)), lưu kết quả vào một Git repository mới tên `edge-service`, rồi push lên GitHub. Các tham số khởi tạo được minh họa ở hình 9.2.

![Hình 9.2. Các tham số để khởi tạo dự án Edge Service](images/09-api-gateway-and-circuit-breakers/fig-02.png)

*Hình 9.2. Các tham số để khởi tạo dự án Edge Service*

> **Mẹo**
>
> Trong thư mục begin của chương này, bạn sẽ thấy một lệnh `curl` có thể chạy trong cửa sổ Terminal. Lệnh này tải về một file zip chứa toàn bộ code cần để bắt đầu, không phải tự sinh trên website Spring Initializr.

Phần `dependencies` của file build.gradle được sinh tự động trông như sau:

```groovy
dependencies {
  implementation 'org.springframework.cloud:spring-cloud-starter-gateway'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
```

Đây là các dependency chính:

- *Spring Cloud Gateway* (`org.springframework.cloud:spring-cloud-starter-gateway`): Cung cấp tiện ích để định tuyến request đến các API và xử lý cross-cutting concern như resilience, security và monitoring. Nó được xây dựng trên Spring reactive stack.
- *Spring Boot Test* (`org.springframework.boot:spring-boot-starter-test`): Cung cấp nhiều library và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được tự động đưa vào mọi dự án Spring Boot.

Về bản chất, Spring Cloud Gateway là một ứng dụng Spring Boot. Nó cung cấp mọi tính năng tiện lợi mà chúng ta đã dùng ở các chương trước, như auto-configuration, embedded server, tiện ích test, externalized configuration, v.v. Nó cũng được xây dựng trên Spring reactive stack, nên bạn có thể dùng các công cụ và pattern đã học ở chương trước về Spring WebFlux và Reactor. Hãy bắt đầu bằng việc cấu hình embedded Netty server.

Trước tiên, đổi tên file application.properties do Spring Initializr sinh ra (edge-service/src/main/resources) thành application.yml. Sau đó mở file và cấu hình Netty server như bạn đã học ở chương trước.

**Listing 9.1 Cấu hình Netty server và graceful shutdown**

```yaml
server:
  port: 9000  ❶
  netty:
    connection-timeout: 2s  ❷
    idle-timeout: 15s  ❸
  shutdown: graceful  ❹

spring:
  application:
    name: edge-service
  lifecycle:
    timeout-per-shutdown-phase: 15s  ❺
```

❶ Port mà server sẽ nhận kết nối

❷ Thời gian chờ để thiết lập kết nối TCP với server

❸ Thời gian chờ trước khi đóng kết nối TCP nếu không có dữ liệu nào được truyền

❹ Bật graceful shutdown

❺ Định nghĩa grace period 15 giây

Ứng dụng đã được thiết lập, giờ bạn có thể tiếp tục và bắt đầu khám phá các tính năng của Spring Cloud Gateway.

#### 9.1.2 Định nghĩa route và predicate

Spring Cloud Gateway cung cấp ba khối xây dựng chính:

- *Route*: Được xác định bằng một ID duy nhất, một tập predicate để quyết định có đi theo route này hay không, một URI để chuyển tiếp request nếu các predicate cho phép, và một tập filter được áp dụng trước hoặc sau khi chuyển tiếp request xuống downstream.
- *Predicate*: So khớp bất cứ thứ gì trong HTTP request, gồm path, host, header, query parameter, cookie và body.
- *Filter*: Sửa đổi HTTP request hoặc response trước hoặc sau khi chuyển tiếp request đến service downstream.

Giả sử client gửi một request đến Spring Cloud Gateway. Nếu request khớp với một route thông qua các predicate của route đó, `HandlerMapping` của Gateway sẽ gửi request đến `WebHandler` của Gateway, và đến lượt nó sẽ cho request chạy qua một chuỗi filter.

Có hai filter chain. Một chain chứa các filter chạy trước khi request được gửi đến service downstream. Chain còn lại chạy sau khi gửi request xuống downstream và trước khi chuyển tiếp response. Bạn sẽ tìm hiểu các loại filter khác nhau ở mục tiếp theo. Hình 9.3 cho thấy cách routing hoạt động trong Spring Cloud Gateway.

![Hình 9.3. Request được so khớp với predicate, lọc qua filter và chuyển tiếp đến service downstream, response trả về lại đi qua một tập filter khác](images/09-api-gateway-and-circuit-breakers/fig-03.png)

*Hình 9.3. Request được so khớp với các predicate, đi qua filter, rồi cuối cùng được chuyển tiếp đến service downstream; service này trả về một response, response đi qua một tập filter khác trước khi được trả cho client. Trong hệ thống Polar Bookshop, chúng ta đã xây dựng hai ứng dụng có API dành cho thế giới bên ngoài truy cập (public API): Catalog Service và Order Service. Chúng ta có thể dùng Edge Service để giấu chúng sau một API gateway. Trước hết, cần định nghĩa các route.*

Một route tối thiểu phải được cấu hình với một ID duy nhất, một URI để chuyển tiếp request đến, và ít nhất một predicate. Mở file application.yml của dự án Edge Service, rồi cấu hình hai route đến Catalog Service và Order Service.

**Listing 9.2 Cấu hình route đến các service downstream**

```yaml
spring:
  cloud:
    gateway:
      routes:  ❶
        - id: catalog-route  ❷
          uri: ${CATALOG_SERVICE_URL:http://localhost:9001}/books
          predicates:
            - Path=/books/**  ❸
        - id: order-route
          uri: ${ORDER_SERVICE_URL:http://localhost:9002}/orders  ❹
          predicates:
            - Path=/orders/**
```

❶ Danh sách các định nghĩa route

❷ ID của route

❸ Predicate là path cần so khớp

❹ Giá trị URI lấy từ biến môi trường, nếu không có thì dùng giá trị mặc định.

Cả hai route cho Catalog Service và Order Service đều được so khớp dựa trên predicate `Path`. Mọi request đến có path bắt đầu bằng `/books` sẽ được chuyển tiếp đến Catalog Service. Nếu path bắt đầu bằng `/orders`, Order Service sẽ nhận request. Các URI được tính từ giá trị của biến môi trường (`CATALOG_SERVICE_URL` và `ORDER_SERVICE_URL`). Nếu chúng chưa được định nghĩa, giá trị mặc định viết sau dấu hai chấm (`:`) đầu tiên sẽ được dùng. Đây là một cách làm khác so với cách chúng ta định nghĩa URL ở chương trước, vốn dựa trên custom property; tôi muốn cho bạn thấy cả hai lựa chọn.

Dự án có sẵn nhiều predicate khác nhau, bạn có thể dùng trong cấu hình route để so khớp với mọi khía cạnh của HTTP request, gồm `Cookie`, `Header`, `Host`, `Method`, `Path`, `Query` và `RemoteAddr`. Bạn cũng có thể kết hợp chúng thành điều kiện *AND*. Trong ví dụ trên, chúng ta đã dùng predicate `Path`. Xem tài liệu chính thức để có danh sách đầy đủ các predicate có trong Spring Cloud Gateway: https://spring.io/projects/spring-cloud-gateway.

> **Định nghĩa route bằng Java/Kotlin DSL**
>
> Spring Cloud Gateway là một dự án rất linh hoạt, cho phép bạn cấu hình route theo cách phù hợp nhất với nhu cầu. Ở đây bạn đã cấu hình route trong property file (application.yml hoặc application.properties), nhưng cũng có sẵn DSL để cấu hình route bằng code Java hoặc Kotlin. Các phiên bản tương lai của dự án cũng sẽ triển khai tính năng lấy cấu hình route từ một data source bằng Spring Data.
>
> Dùng cách nào là tùy bạn. Đặt route trong configuration property cho phép bạn dễ dàng tùy biến chúng theo môi trường và cập nhật lúc runtime mà không cần build lại và deploy lại ứng dụng. Chẳng hạn, bạn sẽ có các lợi ích đó khi dùng Spring Cloud Config Server. Mặt khác, DSL cho Java và Kotlin cho phép bạn định nghĩa các route phức tạp hơn. Configuration property chỉ cho phép kết hợp các predicate bằng toán tử logic *AND*. DSL còn cho phép dùng các toán tử logic khác như *OR* và *NOT*.

Hãy kiểm chứng xem nó có hoạt động đúng như mong đợi không. Chúng ta sẽ dùng Docker để chạy các service downstream và PostgreSQL, còn Edge Service thì chạy local trên JVM để làm việc hiệu quả hơn, vì ta đang tích cực phát triển ứng dụng này.

Trước tiên, cần Catalog Service và Order Service đều đang chạy. Từ thư mục gốc của mỗi dự án, chạy `./gradlew bootBuildImage` để đóng gói chúng thành container image. Sau đó khởi động chúng bằng Docker Compose. Mở cửa sổ Terminal, chuyển đến thư mục chứa file docker-compose.yml (polar-deployment/docker), và chạy lệnh sau:

```bash
$ docker-compose up -d catalog-service order-service
```

Vì cả hai ứng dụng đều phụ thuộc vào PostgreSQL, Docker Compose cũng sẽ chạy container PostgreSQL.

Khi các service downstream đều đã chạy, đến lúc khởi động Edge Service. Từ cửa sổ Terminal, chuyển đến thư mục gốc của dự án (edge-service) và chạy lệnh sau:

```bash
$ ./gradlew bootRun
```

Ứng dụng Edge Service sẽ bắt đầu nhận request trên port 9000. Để test lần cuối, hãy thử thực hiện các thao tác trên books và orders, nhưng lần này qua API gateway (tức là dùng port 9000 thay vì các port riêng mà Catalog Service và Order Service đang lắng nghe). Chúng phải trả về response `200 OK`:

```bash
$ http :9000/books
$ http :9000/orders
```

Kết quả giống hệt khi bạn gọi trực tiếp Catalog Service và Order Service, nhưng lần này chỉ cần biết một hostname và một port. Khi test xong, dừng ứng dụng bằng Ctrl-C. Sau đó kết thúc mọi container bằng Docker Compose:

```bash
$ docker-compose down
```

Bên dưới, Edge Service dùng HTTP client của Netty để chuyển tiếp request đến các service downstream. Như đã bàn kỹ ở chương trước, mỗi khi ứng dụng gọi một service bên ngoài, điều thiết yếu là phải cấu hình timeout để nó resilient trước các lỗi giao tiếp liên tiến trình. Spring Cloud Gateway cung cấp các property riêng để cấu hình timeout cho HTTP client.

Mở lại file application.yml của Edge Service, định nghĩa giá trị cho connection timeout (giới hạn thời gian để thiết lập kết nối với service downstream) và cho response timeout (giới hạn thời gian để nhận response).

**Listing 9.3 Cấu hình timeout cho HTTP client của gateway**

```yaml
spring:
  cloud:
    gateway:
      httpclient:  ❶
        connect-timeout: 2000  ❷
        response-timeout: 5s  ❸
```

❶ Các configuration property cho HTTP client

❷ Giới hạn thời gian để thiết lập kết nối (tính bằng ms)

❸ Giới hạn thời gian để nhận response (Duration)

Mặc định, Netty HTTP client mà Spring Cloud Gateway sử dụng được cấu hình với connection pool kiểu *elastic* để tăng động số kết nối đồng thời khi khối lượng công việc tăng. Tùy vào số request mà hệ thống nhận cùng lúc, bạn có thể muốn chuyển sang connection pool kiểu *fixed* để kiểm soát số kết nối chặt hơn. Bạn có thể cấu hình Netty connection pool trong Spring Cloud Gateway qua nhóm property `spring.cloud.gateway.httpclient.pool` trong file application.yml.

**Listing 9.4 Cấu hình connection pool cho HTTP client của gateway**

```yaml
spring:
  cloud:
    gateway:
      httpclient:
        connect-timeout: 5000
        response-timeout: 5s
        pool:
          type: elastic  ❶
          max-idle-time: 15s  ❷
          max-life-time: 60s  ❸
```

❶ Loại connection pool (elastic, fixed hoặc disabled)

❷ Thời gian nhàn rỗi, sau đó kênh giao tiếp sẽ bị đóng

❸ Thời gian mà sau đó kênh giao tiếp sẽ bị đóng

Bạn có thể xem tài liệu chính thức của Reactor Netty để biết thêm chi tiết về cách connection pool hoạt động, các cấu hình hiện có, và mẹo chọn giá trị theo từng kịch bản cụ thể (https://projectreactor.io/docs).

Ở mục tiếp theo, chúng ta sẽ bắt đầu triển khai thứ thú vị hơn việc chỉ chuyển tiếp request: ta sẽ xem sức mạnh của filter trong Spring Cloud Gateway.

#### 9.1.3 Xử lý request và response qua filter

Chỉ riêng route và predicate đã khiến ứng dụng hoạt động như một proxy, nhưng chính filter mới làm Spring Cloud Gateway thực sự mạnh mẽ.

Filter có thể chạy trước khi chuyển tiếp request đến đến ứng dụng downstream (*pre-filter*). Chúng có thể dùng để:

- Thao tác trên các request header
- Áp dụng rate limiting và circuit breaking
- Định nghĩa retry và timeout cho request được proxy
- Kích hoạt luồng authentication với OAuth2 và OpenID Connect

Các filter khác có thể áp dụng cho response đi ra, sau khi nhận từ ứng dụng downstream và trước khi gửi lại cho client (*post-filter*). Chúng có thể dùng để:

- Thiết lập các security header
- Thao tác trên response body để loại bỏ thông tin nhạy cảm

Spring Cloud Gateway đi kèm nhiều filter mà bạn có thể dùng để thực hiện các hành động khác nhau, gồm thêm header vào request, cấu hình circuit breaker, lưu web session, retry request khi thất bại, hay kích hoạt rate limiter.

Ở chương trước, bạn đã học cách dùng pattern retry để cải thiện khả năng resilience của ứng dụng. Giờ bạn sẽ học cách áp dụng nó làm default filter cho mọi request `GET` đi qua các route định nghĩa trong gateway.

*DÙNG RETRY FILTER*

Bạn có thể định nghĩa default filter trong file application.yml nằm ở src/main/resources. Một trong các filter mà Spring Cloud Gateway cung cấp là filter `Retry`. Cấu hình tương tự những gì chúng ta đã làm ở Chương 8.

Hãy định nghĩa tối đa ba lần retry cho mọi request `GET` mỗi khi lỗi thuộc dải `5xx` (`SERVER_ERROR`). Chúng ta không muốn retry request khi lỗi thuộc dải `4xx`. Ví dụ, nếu kết quả là response `404` thì retry request chẳng có ý nghĩa gì. Chúng ta cũng có thể liệt kê các exception cần thử retry, như `IOException` và `TimeoutException`.

Đến giờ, bạn đã biết rằng không nên cứ retry request liên tiếp cái này ngay sau cái kia. Thay vào đó, bạn nên dùng một chiến lược backoff. Mặc định, độ trễ được tính theo công thức `firstBackoff * (factor ^ n)`. Nếu bạn đặt tham số `basedOnPreviousValue` là `true`, công thức sẽ là `prevBackoff * factor`.

**Listing 9.5 Áp dụng retry filter cho mọi route**

```yaml
spring:
  cloud:
    gateway:
      default-filters:  ❶
        - name: Retry  ❷
          args:
            retries: 3  ❸
            methods: GET  ❹
            series: SERVER_ERROR  ❺
            exceptions: java.io.IOException, java.util.concurrent.TimeoutException  ❻
            backoff:  ❼
              firstBackoff: 50ms
              maxBackOff: 500ms
              factor: 2
              basedOnPreviousValue: false
```

❶ Danh sách default filter

❷ Tên của filter

❸ Tối đa 3 lần retry

❹ Chỉ retry các request GET

❺ Chỉ retry khi gặp lỗi 5XX

❻ Chỉ retry khi các exception đã cho được ném ra

❼ Retry với độ trễ tính theo “firstBackoff * (factor ^ n)”

Pattern retry hữu ích khi một service downstream tạm thời không khả dụng. Nhưng nếu nó ngừng hoạt động lâu hơn vài khoảnh khắc thì sao? Lúc đó, chúng ta có thể ngừng chuyển tiếp request đến nó cho đến khi chắc chắn nó đã trở lại. Tiếp tục gửi request sẽ chẳng có lợi cho cả bên gọi lẫn bên được gọi. Trong kịch bản đó, pattern circuit breaker rất hữu dụng. Đó là chủ đề của mục tiếp theo.

### 9.2 Fault tolerance với Spring Cloud Circuit Breaker và Resilience4J

Như bạn đã biết, resilience là thuộc tính thiết yếu của ứng dụng cloud native. Một trong các nguyên tắc để đạt resilience là chặn không cho lỗi lan dây chuyền và ảnh hưởng đến các thành phần khác. Hãy xét một hệ thống phân tán trong đó ứng dụng X phụ thuộc vào ứng dụng Y. Nếu ứng dụng Y lỗi, ứng dụng X có lỗi theo không? Circuit breaker có thể chặn lỗi ở một thành phần lan sang các thành phần phụ thuộc vào nó, bảo vệ phần còn lại của hệ thống. Điều này được thực hiện bằng cách tạm ngừng giao tiếp với thành phần bị lỗi cho đến khi nó phục hồi. Pattern này bắt nguồn từ hệ thống điện, nơi mạch được ngắt về mặt vật lý để cắt kết nối điện, tránh phá hủy cả ngôi nhà khi một phần hệ thống hỏng do quá dòng.

Trong thế giới hệ thống phân tán, bạn có thể đặt circuit breaker tại các điểm tích hợp giữa các thành phần. Hãy nghĩ về Edge Service và Catalog Service. Trong kịch bản thông thường, mạch ở trạng thái *closed* (đóng), nghĩa là hai service có thể tương tác qua mạng. Với mỗi response lỗi server mà Catalog Service trả về, circuit breaker trong Edge Service sẽ ghi nhận một lần thất bại. Khi số lần thất bại vượt quá một ngưỡng nhất định, circuit breaker ngắt, và mạch chuyển sang *open* (mở).

Khi mạch đang mở, giao tiếp giữa Edge Service và Catalog Service không được phép. Mọi request lẽ ra được chuyển tiếp đến Catalog Service sẽ thất bại ngay. Ở trạng thái này, hoặc một lỗi được trả về client, hoặc logic fallback được thực thi. Sau một khoảng thời gian thích hợp để hệ thống phục hồi, circuit breaker chuyển sang trạng thái *half-open* (nửa mở), cho phép lời gọi tiếp theo đến Catalog Service đi qua. Đó là giai đoạn thăm dò để kiểm tra xem việc liên lạc với service downstream còn vấn đề không. Nếu lời gọi thành công, circuit breaker được reset và chuyển sang *closed*. Nếu không, nó quay lại *open*. Hình 9.4 cho thấy cách circuit breaker chuyển trạng thái.

![Hình 9.4. Circuit breaker chuyển giữa ba trạng thái closed, open và half-open](images/09-api-gateway-and-circuit-breakers/fig-04.png)

*Hình 9.4. Circuit breaker bảo đảm fault tolerance khi một service downstream vượt quá số lần thất bại tối đa cho phép, bằng cách chặn mọi giao tiếp giữa service upstream và downstream. Logic dựa trên ba trạng thái: closed, open và half-open.*

Khác với retry, khi circuit breaker đã ngắt thì không còn lời gọi nào đến service downstream được phép nữa. Giống như retry, hành vi của circuit breaker phụ thuộc vào một ngưỡng và một timeout, và nó cho phép bạn định nghĩa một fallback method để gọi. Mục tiêu của resilience là giữ cho hệ thống khả dụng với người dùng, ngay cả khi có lỗi. Trong trường hợp xấu nhất, như khi circuit breaker ngắt, bạn nên bảo đảm graceful degradation. Bạn có thể áp dụng các chiến lược khác nhau cho fallback method. Ví dụ, với request `GET`, bạn có thể quyết định trả về một giá trị mặc định hoặc giá trị gần nhất có trong cache.

Dự án Spring Cloud Circuit Breaker cung cấp một abstraction để định nghĩa circuit breaker trong ứng dụng Spring. Bạn có thể chọn giữa implementation reactive và non-reactive dựa trên Resilience4J ([https://resilience4j.readme.io](https://resilience4j.readme.io/)). Netflix Hystrix từng là lựa chọn phổ biến cho kiến trúc microservices, nhưng đã chuyển sang chế độ bảo trì từ năm 2018. Sau đó, Resilience4J trở thành lựa chọn được ưu tiên vì nó cung cấp đúng những tính năng của Hystrix và còn hơn thế.

Spring Cloud Gateway tích hợp sẵn với Spring Cloud Circuit Breaker, cung cấp cho bạn gateway filter `CircuitBreaker` để bảo vệ các tương tác với mọi service downstream. Trong các mục sau, bạn sẽ cấu hình circuit breaker cho các route từ Edge Service đến Catalog Service và Order Service.

#### 9.2.1 Giới thiệu circuit breaker với Spring Cloud Circuit Breaker

Để dùng Spring Cloud Circuit Breaker trong Spring Cloud Gateway, bạn cần thêm dependency cho implementation cụ thể mà bạn muốn dùng. Ở đây, chúng ta sẽ dùng phiên bản reactive của Resilience4J. Hãy thêm dependency mới vào file build.gradle của dự án Edge Service (edge-service). Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 9.6 Thêm dependency cho Spring Cloud Circuit Breaker**

```groovy
dependencies {
  ...
  implementation 'org.springframework.cloud:spring-cloud-starter-circuitbreaker-reactor-resilience4j'
}
```

Filter `CircuitBreaker` trong Spring Cloud Gateway dựa vào Spring Cloud Circuit Breaker để bọc một route. Cũng như với filter `Retry`, bạn có thể chọn áp dụng nó cho các route cụ thể hoặc định nghĩa làm default filter. Ta chọn cách thứ nhất. Bạn cũng có thể chỉ định một fallback URI tùy chọn để xử lý request khi mạch ở trạng thái mở. Trong ví dụ này (application.yml), cả hai route đều được cấu hình filter `CircuitBreaker`, nhưng chỉ `catalog-route` có giá trị `fallbackUri`, để tôi có thể cho bạn thấy cả hai kịch bản.

**Listing 9.7 Cấu hình circuit breaker cho các route của gateway**

```yaml
spring:
  cloud:
    gateway:
      routes:
        - id: catalog-route
          uri: ${CATALOG_SERVICE_URL:http://localhost:9001}/books
          predicates:
            - Path=/books/**
          filters:
            - name: CircuitBreaker  ❶
              args:
                name: catalogCircuitBreaker  ❷
                fallbackUri: forward:/catalog-fallback  ❸
        - id: order-route
          uri: ${ORDER_SERVICE_URL:http://localhost:9002}/orders
          predicates:
            - Path=/orders/**
          filters:
            - name: CircuitBreaker  ❹
              args:
                name: orderCircuitBreaker
```

❶ Tên của filter

❷ Tên của circuit breaker

❸ Chuyển tiếp request đến URI này khi mạch mở

❹ Không định nghĩa fallback cho circuit breaker này.

Bước tiếp theo là cấu hình circuit breaker.

#### 9.2.2 Cấu hình circuit breaker với Resilience4J

Sau khi định nghĩa những route muốn áp dụng filter `CircuitBreaker`, bạn cần cấu hình bản thân các circuit breaker. Như thường thấy trong Spring Boot, bạn có hai lựa chọn chính. Bạn có thể cấu hình circuit breaker qua các property do Resilience4J cung cấp hoặc qua một bean `Customizer`. Vì đang dùng phiên bản reactive của Resilience4J, bean cấu hình cụ thể sẽ có kiểu `Customizer<ReactiveResilience4JCircuitBreakerFactory>`. Dù theo cách nào, bạn có thể chọn định nghĩa cấu hình riêng cho từng circuit breaker đã dùng trong file application.yml (trong trường hợp của ta là `catalogCircuitBreaker` và `orderCircuitBreaker`) hoặc khai báo một số giá trị mặc định áp dụng cho tất cả.

Với ví dụ này, chúng ta có thể định nghĩa circuit breaker xét một window gồm 20 lời gọi (`slidingWindowSize`). Mỗi lời gọi mới làm window trượt đi, bỏ lời gọi được ghi nhận lâu nhất. Khi ít nhất 50% số lời gọi trong window gặp lỗi (`failureRateThreshold`), circuit breaker sẽ ngắt, và mạch chuyển sang trạng thái mở. Sau 15 giây (`waitDurationInOpenState`), mạch được phép chuyển sang trạng thái half-open, trong đó cho phép 5 lời gọi (`permittedNumberOfCallsInHalfOpenState`). Nếu ít nhất 50% trong số đó trả về lỗi, mạch sẽ quay lại trạng thái mở. Ngược lại, circuit breaker chuyển về trạng thái đóng.

Đến phần code. Trong dự án Edge Service (edge-service), ở cuối file application.yml, hãy định nghĩa cấu hình mặc định cho mọi circuit breaker của Resilience4J.

**Listing 9.8 Cấu hình circuit breaker và time limiter**

```yaml
resilience4j:
  circuitbreaker:
    configs:
      default:  ❶
        slidingWindowSize: 20  ❷
        permittedNumberOfCallsInHalfOpenState: 5  ❸
        failureRateThreshold: 50  ❹
        waitDurationInOpenState: 15000  ❺
  timelimiter:
    configs:
      default:  ❻
        timeoutDuration: 5s  ❼
```

❶ Bean cấu hình mặc định cho mọi circuit breaker

❷ Kích thước sliding window dùng để ghi lại kết quả các lời gọi khi mạch đóng

❸ Số lời gọi được phép khi mạch half-open

❹ Khi tỉ lệ thất bại vượt ngưỡng, mạch chuyển sang mở.

❺ Thời gian chờ trước khi chuyển từ open sang half-open (ms)

❻ Bean cấu hình mặc định cho mọi time limiter

❼ Cấu hình timeout (giây)

Chúng ta cấu hình cả circuit breaker lẫn time limiter, một thành phần bắt buộc khi dùng implementation Resilience4J của Spring Cloud Circuit Breaker. Timeout cấu hình qua Resilience4J sẽ được ưu tiên hơn response timeout mà ta đã định nghĩa ở mục trước cho Netty HTTP client (`spring.cloud.gateway.httpclient.response-timeout`).

Khi circuit breaker chuyển sang trạng thái mở, ít nhất chúng ta muốn hạ mức dịch vụ một cách nhẹ nhàng (graceful degradation) và làm cho trải nghiệm người dùng dễ chịu nhất có thể. Tôi sẽ chỉ cách làm ở mục tiếp theo.

#### 9.2.3 Định nghĩa fallback REST API với Spring WebFlux

Khi thêm filter `CircuitBreaker` vào `catalog-route`, chúng ta đã định nghĩa giá trị cho property `fallbackUri` để chuyển tiếp request đến endpoint `/catalog-fallback` khi mạch ở trạng thái mở. Vì filter `Retry` cũng được áp dụng cho route đó, fallback endpoint sẽ được gọi ngay cả khi mọi lần retry cho một request đều thất bại. Đã đến lúc định nghĩa endpoint đó.

Như tôi đã nhắc ở các chương trước, Spring hỗ trợ định nghĩa REST endpoint bằng class `@RestController` hoặc router function. Hãy dùng cách khai báo functional cho các fallback endpoint.

Trong package mới `com.polarbookshop.edgeservice.web` của dự án Edge Service, tạo class mới `WebEndpoints`. Functional endpoint trong Spring WebFlux được định nghĩa dưới dạng các route trong một bean `RouterFunction<ServerResponse>`, dùng fluent API do `RouterFunctions` cung cấp. Với mỗi route, bạn cần định nghĩa URL của endpoint, một method và một handler.

**Listing 9.9 Fallback endpoint cho trường hợp Catalog Service ngừng hoạt động**

```java
package com.polarbookshop.edgeservice.web;

import reactor.core.publisher.Mono;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerResponse;

@Configuration
public class WebEndpoints {

  @Bean  ❶
  public RouterFunction<ServerResponse> routerFunction() {
    return RouterFunctions.route()  ❷
      .GET("/catalog-fallback", request ->  ❸
        ServerResponse.ok().body(Mono.just(""), String.class))
      .POST("/catalog-fallback", request ->  ❹
        ServerResponse.status(HttpStatus.SERVICE_UNAVAILABLE).build())
      .build();  ❺
  }
}
```

❶ Functional REST endpoint được định nghĩa trong một bean.

❷ Cung cấp fluent API để xây dựng route

❸ Fallback response dùng cho endpoint GET

❹ Fallback response dùng cho endpoint POST

❺ Build các functional endpoint

Để đơn giản, fallback cho request `GET` trả về chuỗi rỗng, còn fallback cho request `POST` trả về lỗi HTTP 503. Trong kịch bản thực tế, bạn có thể muốn áp dụng các chiến lược fallback khác tùy ngữ cảnh, gồm ném một custom exception để client xử lý hoặc trả về giá trị gần nhất đã lưu trong cache cho request ban đầu.

Đến giờ, chúng ta đã dùng retry, timeout, circuit breaker và failover (fallback). Ở mục tiếp theo, tôi sẽ bàn thêm cách phối hợp tất cả các pattern resilience đó.

#### 9.2.4 Kết hợp circuit breaker, retry và time limiter

Khi bạn kết hợp nhiều pattern resilience, thứ tự áp dụng chúng là điều cốt yếu. Spring Cloud Gateway lo việc áp dụng `TimeLimiter` trước (hoặc timeout trên HTTP client), sau đó đến filter `CircuitBreaker`, và cuối cùng là `Retry`. Hình 9.5 cho thấy các pattern này phối hợp thế nào để tăng khả năng resilience của ứng dụng.

![Hình 9.5. Khi triển khai nhiều pattern resilience, chúng được áp dụng theo một thứ tự nhất định](images/09-api-gateway-and-circuit-breakers/fig-05.png)

*Hình 9.5. Khi triển khai nhiều pattern resilience, chúng được áp dụng theo một thứ tự nhất định.*

Bạn có thể kiểm chứng kết quả của việc áp dụng các pattern này vào Edge Service bằng một công cụ như Apache Benchmark (https://httpd.apache.org/docs/2.4/programs/ab.html). Nếu dùng macOS hoặc Linux, có thể máy bạn đã cài sẵn công cụ này. Nếu chưa, bạn có thể làm theo hướng dẫn trên website chính thức để cài.

Hãy bảo đảm cả Catalog Service và Order Service đều không chạy để test circuit breaker trong kịch bản lỗi. Sau đó bật debug logging cho Resilience4J để theo dõi các lần chuyển trạng thái của circuit breaker. Ở cuối file application.yml trong dự án Edge Service, thêm cấu hình sau.

**Listing 9.10 Bật debug logging cho Resilience4J**

```yaml
logging:
  level:
    io.github.resilience4j: DEBUG
```

Tiếp theo, build và chạy Edge Service (`./gradlew bootRun`). Vì không có service downstream nào đang chạy (nếu có, bạn nên dừng chúng), mọi request mà Edge Service gửi đến chúng đều sẽ lỗi. Hãy xem điều gì xảy ra khi chạy 21 request `POST` tuần tự (`-n 21 -c 1 -m POST`) đến endpoint `/orders`. Nhớ rằng request `POST` không có cấu hình retry, và `order-route` không có fallback, nên kết quả chỉ chịu ảnh hưởng của timeout và circuit breaker:

```bash
$ ab -n 21 -c 1 -m POST http://localhost:9000/orders
```

Từ output của `ab`, bạn có thể thấy mọi request đều trả về lỗi:

```text
Complete requests: 21
Non-2xx responses: 21
```

Circuit breaker được cấu hình để ngắt sang trạng thái mở khi ít nhất 50% số lời gọi trong một window kích thước 20 bị thất bại. Vì bạn vừa mới khởi động ứng dụng, mạch sẽ chuyển sang trạng thái mở sau 20 request. Trong log của ứng dụng, bạn có thể phân tích các request đã được xử lý ra sao. Mọi request đều thất bại, nên circuit breaker ghi nhận một event `ERROR` cho từng request:

```text
Event ERROR published: CircuitBreaker 'orderCircuitBreaker'
  recorded an error.
```

Ở request thứ 20, một event `FAILURE_RATE_EXCEEDED` được ghi lại vì đã vượt ngưỡng thất bại. Điều đó dẫn đến event `STATE_TRANSITION` làm mở mạch:

```text
Event ERROR published: CircuitBreaker 'orderCircuitBreaker'
  recorded an error.
Event FAILURE_RATE_EXCEEDED published: CircuitBreaker 'orderCircuitBreaker'
  exceeded failure rate threshold.
Event STATE_TRANSITION published: CircuitBreaker 'orderCircuitBreaker'
  changed state from CLOSED to OPEN
```

Request thứ 21 thậm chí không thử liên lạc với Order Service: mạch đang mở nên nó không đi qua được. Một event `NOT_PERMITTED` được ghi lại để báo hiệu lý do request thất bại:

```text
Event NOT_PERMITTED published: CircuitBreaker 'orderCircuitBreaker'
  recorded a call which was not permitted.
```

> **Lưu ý**
>
> Giám sát trạng thái của circuit breaker trên production là việc rất quan trọng. Ở Chương 13, tôi sẽ chỉ cách export thông tin đó thành Prometheus metric để bạn trực quan hóa trên dashboard Grafana thay vì xem log. Trong lúc chờ, nếu muốn một lời giải thích trực quan hơn, bạn cứ xem bài trình bày “Spring Cloud Gateway: Resilience, Security, and Observability” của tôi về circuit breaker tại Spring I/O 2022 (http://mng.bz/z55A).

Bây giờ hãy xem điều gì xảy ra khi gọi một endpoint `GET` đã cấu hình cả retry lẫn fallback. Trước khi tiếp tục, chạy lại ứng dụng để bắt đầu với trạng thái circuit breaker sạch (`./gradlew bootRun`). Sau đó chạy lệnh sau:

```bash
$ ab -n 21 -c 1 -m GET http://localhost:9000/books
```

Nếu xem log của ứng dụng, bạn sẽ thấy circuit breaker hành xử đúng y như trước: 20 request được phép (mạch đóng), tiếp theo là một request không được phép (mạch mở). Tuy nhiên, kết quả của lệnh trên cho thấy 21 request hoàn thành không có lỗi nào:

```text
Complete requests: 21
Failed requests: 0
```

Lần này, mọi request đã được chuyển tiếp đến fallback endpoint, nên client không gặp lỗi nào.

Chúng ta đã cấu hình filter `Retry` để kích hoạt khi xảy ra `IOException` hoặc `TimeoutException`. Trong trường hợp này, vì service downstream không chạy, exception được ném ra có kiểu `ConnectException`, nên request không bị retry, thật tiện, nhờ đó tôi cho bạn thấy được hành vi kết hợp của circuit breaker và fallback mà không có retry.

Đến giờ, chúng ta đã xem các pattern làm cho tương tác giữa Edge Service và các ứng dụng downstream resilient hơn. Còn điểm vào của hệ thống thì sao? Mục tiếp theo sẽ giới thiệu rate limiter, thứ sẽ kiểm soát luồng request đi vào hệ thống qua ứng dụng Edge Service. Trước khi tiếp tục, dừng ứng dụng bằng Ctrl-C.

### 9.3 Request rate limiting với Spring Cloud Gateway và Redis

Rate limiting là pattern dùng để kiểm soát tốc độ traffic gửi đến hoặc nhận từ một ứng dụng, giúp hệ thống resilient và vững chắc hơn. Trong ngữ cảnh tương tác HTTP, bạn có thể áp dụng pattern này để kiểm soát network traffic đi ra hoặc đi vào bằng client-side rate limiter và server-side rate limiter tương ứng.

*Client-side rate limiter* dùng để giới hạn số request gửi đến một service downstream trong một khoảng thời gian cho trước. Đây là pattern hữu ích khi service downstream được các tổ chức bên thứ ba như cloud provider quản lý và cung cấp. Bạn sẽ muốn tránh phát sinh chi phí thêm do đã gửi nhiều request hơn mức gói đăng ký cho phép. Với các service tính phí theo mức dùng (pay-per-use), việc này giúp ngăn các khoản chi ngoài dự kiến.

Nếu service downstream thuộc hệ thống của chính bạn, bạn có thể dùng rate limiter để tránh tự gây ra vấn đề DoS cho mình. Tuy nhiên, trong trường hợp này, pattern *bulkhead* (hay *concurrent request limiter*) sẽ phù hợp hơn: nó đặt giới hạn cho số request đồng thời được phép và xếp hàng những request bị chặn. Tốt hơn nữa là adaptive bulkhead, trong đó giới hạn concurrency được một thuật toán cập nhật động để thích ứng tốt hơn với tính elastic của hạ tầng cloud.

*Server-side rate limiter* dùng để giới hạn số request mà một service upstream (hoặc client) nhận trong một khoảng thời gian cho trước. Pattern này tiện dụng khi triển khai trong API gateway để bảo vệ toàn hệ thống khỏi quá tải hoặc tấn công DoS. Khi số người dùng tăng, hệ thống cần scale một cách resilient, bảo đảm chất lượng dịch vụ chấp nhận được cho mọi người dùng. Traffic người dùng tăng đột ngột là chuyện được dự liệu, và thường được xử lý trước hết bằng cách thêm tài nguyên hạ tầng hoặc thêm instance ứng dụng. Nhưng theo thời gian, chúng có thể trở thành vấn đề và thậm chí gây ngừng dịch vụ. Server-side rate limiter giúp giải quyết điều đó.

Khi một người dùng vượt quá số request cho phép trong một time window nhất định, mọi request dư ra bị từ chối với status `HTTP 429 - Too Many Requests`. Giới hạn được áp theo một chiến lược cho trước. Ví dụ, bạn có thể giới hạn request theo session, theo địa chỉ IP, theo người dùng hoặc theo tenant. Mục tiêu chung là giữ cho hệ thống khả dụng với mọi người dùng khi gặp nghịch cảnh. Đó chính là định nghĩa của resilience. Pattern này cũng tiện để cung cấp dịch vụ cho người dùng theo hạng đăng ký. Ví dụ, bạn có thể định nghĩa các rate limit khác nhau cho người dùng basic, premium và enterprise.

Resilience4J hỗ trợ các pattern client-side rate limiter và bulkhead cho cả ứng dụng reactive lẫn non-reactive. Spring Cloud Gateway hỗ trợ pattern server-side rate limiter, và mục này sẽ chỉ cho bạn cách dùng nó cho Edge Service bằng Spring Cloud Gateway và Spring Data Redis Reactive. Hãy bắt đầu bằng việc dựng một container Redis.

#### 9.3.1 Chạy Redis dưới dạng container

Hãy hình dung bạn muốn giới hạn truy cập vào API sao cho mỗi người dùng chỉ được thực hiện 10 request mỗi giây. Triển khai yêu cầu như vậy cần một cơ chế lưu trữ để theo dõi số request mỗi người dùng thực hiện trong từng giây. Khi chạm giới hạn, các request tiếp theo phải bị từ chối. Khi giây đó kết thúc, mỗi người dùng được thực hiện thêm 10 request trong giây kế tiếp. Dữ liệu mà thuật toán rate limiting dùng thì nhỏ và tạm thời, nên bạn có thể nghĩ đến việc lưu nó trong bộ nhớ ngay bên trong ứng dụng.

Tuy nhiên, làm vậy sẽ khiến ứng dụng stateful và dẫn đến sai sót, vì mỗi instance ứng dụng sẽ giới hạn request dựa trên một phần dữ liệu. Nghĩa là người dùng được thực hiện 10 request mỗi giây trên mỗi instance chứ không phải tính tổng, vì mỗi instance chỉ theo dõi các request đến của riêng nó. Giải pháp là dùng một data service chuyên dụng để lưu state của rate limiting và cho mọi replica của ứng dụng truy cập. Redis xuất hiện.

Redis ([https://redis.com](https://redis.com/)) là một store in-memory thường được dùng làm cache, message broker hoặc cơ sở dữ liệu. Trong Edge Service, ta sẽ dùng nó làm data service phía sau implementation request rate limiter do Spring Cloud Gateway cung cấp. Dự án Spring Data Redis Reactive cung cấp phần tích hợp giữa ứng dụng Spring Boot và Redis.

Trước hết hãy định nghĩa một container Redis. Mở file docker-compose.yml bạn đã tạo trong repository `polar-deployment`. (Nếu chưa làm theo các ví dụ, bạn có thể dùng Chapter09/09-begin/polar-deployment/docker/docker-compose.yml trong mã nguồn đi kèm sách làm điểm khởi đầu.) Sau đó thêm một service definition mới dùng image Redis chính thức, và expose nó qua port `6379`.

**Listing 9.11 Định nghĩa container Redis**

```yaml
version: "3.8"
services:
  ...
  polar-redis:
    image: "redis:7.0"  ❶
    container_name: "polar-redis"
    ports:
      - 6379:6379  ❷
```

❶ Dùng Redis 7.0

❷ Expose Redis qua port 6379

Tiếp theo, mở cửa sổ Terminal, chuyển đến thư mục chứa file docker-compose.yml, và chạy lệnh sau để khởi động container Redis:

```bash
$ docker-compose up -d polar-redis
```

Trong mục tiếp theo, bạn sẽ cấu hình tích hợp Redis với Edge Service.

#### 9.3.2 Tích hợp Spring với Redis

Dự án Spring Data có các module hỗ trợ nhiều lựa chọn cơ sở dữ liệu. Ở các chương trước, chúng ta đã làm việc với Spring Data JDBC và Spring Data R2DBC để dùng cơ sở dữ liệu quan hệ. Giờ chúng ta sẽ dùng Spring Data Redis, hỗ trợ data store in-memory, phi quan hệ này. Cả ứng dụng imperative lẫn reactive đều được hỗ trợ.

Trước tiên cần thêm dependency mới Spring Data Redis Reactive vào file build.gradle của dự án Edge Service (edge-service). Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 9.12 Thêm dependency cho Spring Data Redis Reactive**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-data-redis-reactive'
}
```

Sau đó, trong file application.yml, cấu hình tích hợp Redis qua các property do Spring Boot cung cấp. Ngoài `spring.redis.host` và `spring.redis.port` để định nghĩa nơi kết nối đến Redis, bạn còn có thể chỉ định connection timeout và read timeout bằng `spring.redis.connect-timeout` và `spring.redis.timeout` tương ứng.

**Listing 9.13 Cấu hình tích hợp Redis**

```yaml
spring:
  redis:
    connect-timeout: 2s  ❶
    host: localhost  ❷
    port: 6379  ❸
    timeout: 1s  ❹
```

❶ Giới hạn thời gian để thiết lập kết nối

❷ Host Redis mặc định

❸ Port Redis mặc định

❹ Giới hạn thời gian để nhận response

Trong mục tiếp theo, bạn sẽ thấy cách dùng Redis làm nền cho gateway filter `RequestRateLimiter`, filter cung cấp hỗ trợ server-side rate limiting.

#### 9.3.3 Cấu hình request rate limiter

Tùy yêu cầu, bạn có thể cấu hình filter `RequestRateLimiter` cho các route cụ thể hoặc làm default filter. Ở đây chúng ta sẽ cấu hình nó làm default filter để áp dụng cho mọi route, cả hiện tại lẫn tương lai.

Implementation của `RequestRateLimiter` trên Redis dựa trên *thuật toán token bucket*. Mỗi người dùng được gán một bucket, trong đó token được nhỏ vào theo thời gian với một tốc độ nhất định (*replenish rate*, tốc độ nạp lại). Mỗi bucket có sức chứa tối đa (*burst capacity*). Khi người dùng gửi một request, một token bị lấy ra khỏi bucket của họ. Khi không còn token nào, request không được phép, và người dùng phải chờ đến khi có thêm token được nhỏ vào bucket.

> **Lưu ý**
>
> Nếu muốn biết thêm về thuật toán token bucket, tôi khuyên bạn đọc bài “Scaling your API with Rate Limiters” của Paul Tarjan về cách họ dùng nó để triển khai rate limiter tại Stripe (https://stripe.com/blog/rate-limiters).

Trong ví dụ này, hãy cấu hình thuật toán sao cho mỗi request tốn `1` token (`redis-rate-limiter.requestedTokens`). Token được nhỏ vào bucket theo replenish rate đã cấu hình (`redis-rate-limiter.replenishRate`), ta sẽ đặt là `10` token mỗi giây. Đôi khi có những đợt tăng đột biến, dẫn đến số request lớn hơn thường lệ. Bạn có thể cho phép burst tạm thời bằng cách định nghĩa sức chứa lớn hơn cho bucket (`redis-rate-limiter.burstCapacity`), chẳng hạn `20`. Nghĩa là khi có đột biến, tối đa 20 request được phép mỗi giây. Vì replenish rate thấp hơn burst capacity, các burst liên tiếp không được phép. Nếu hai đợt đột biến xảy ra liền nhau, chỉ đợt đầu thành công, còn đợt thứ hai sẽ có một số request bị loại với response `HTTP 429 - Too Many Requests`. Cấu hình thu được trong file application.yml được trình bày ở listing sau.

**Listing 9.14 Cấu hình request rate limiter làm gateway filter**

```yaml
spring:
  cloud:
    gateway:
      default-filters:
        name: RequestRateLimiter
          args:
            redis-rate-limiter:
              replenishRate: 10  ❶
              burstCapacity: 20  ❷
              requestedTokens: 1  ❸
```

❶ Số token được nhỏ vào bucket mỗi giây

❷ Cho phép burst tối đa 20 request

❸ Mỗi request tốn bao nhiêu token

Không có quy tắc chung nào để tìm ra con số tốt cho request rate limiter. Bạn nên bắt đầu từ yêu cầu của ứng dụng và theo cách thử và sai: phân tích traffic production, tinh chỉnh cấu hình, và lặp lại đến khi đạt được thiết lập giữ cho hệ thống khả dụng mà không ảnh hưởng xấu đến trải nghiệm người dùng. Ngay cả sau đó, bạn vẫn nên tiếp tục theo dõi trạng thái của rate limiter, vì mọi thứ có thể thay đổi trong tương lai.

Spring Cloud Gateway dựa vào Redis để theo dõi số request xảy ra trong mỗi giây. Mặc định, mỗi người dùng được gán một bucket. Tuy nhiên, chúng ta chưa đưa vào cơ chế authentication, nên sẽ dùng một bucket duy nhất cho mọi request đến khi giải quyết các mối quan tâm về security ở Chương 11 và 12.

> **Lưu ý**
>
> Điều gì xảy ra nếu Redis không khả dụng? Spring Cloud Gateway được xây dựng với ý thức về resilience, nên nó vẫn giữ mức dịch vụ, nhưng các rate limiter sẽ bị vô hiệu cho đến khi Redis hoạt động trở lại.

Filter `RequestRateLimiter` dựa vào một bean `KeyResolver` để quyết định dùng bucket nào cho mỗi request. Mặc định, nó dùng người dùng hiện đã được authenticate trong Spring Security. Cho đến khi thêm security vào Edge Service, chúng ta sẽ định nghĩa một bean `KeyResolver` tùy biến và cho nó trả về một giá trị hằng (ví dụ `anonymous`) để mọi request được ánh xạ vào cùng một bucket.

Trong dự án Edge Service, tạo class `RateLimiterConfig` trong package mới `com.polarbookshop.edgeservice.config`, và khai báo một bean `KeyResolver`, triển khai chiến lược trả về một key hằng.

**Listing 9.15 Định nghĩa chiến lược xác định bucket dùng cho mỗi request**

```java
package com.polarbookshop.edgeservice.config;

import reactor.core.publisher.Mono;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RateLimiterConfig {

   @Bean
   public KeyResolver keyResolver() {
      return exchange -> Mono.just("anonymous");  ❶
   }
}
```

❶ Rate limiting được áp dụng cho request bằng một key hằng.

Spring Cloud Gateway được cấu hình để gắn thêm vào mỗi HTTP response các header chứa chi tiết về rate limiting, ta có thể dùng chúng để kiểm chứng hành vi của nó. Build lại và chạy Edge Service (`./gradlew bootRun`), rồi thử gọi một endpoint.

```bash
$ http :9000/books
```

Body của response phụ thuộc vào việc Catalog Service có đang chạy hay không, nhưng điều đó không quan trọng trong ví dụ này. Điểm đáng chú ý là các HTTP header của response. Chúng cho thấy cấu hình của rate limiter và số request còn được phép trong time window (1 giây):

```text
HTTP/1.1 200 OK
Content-Type: application/json
X-RateLimit-Burst-Capacity: 20
X-RateLimit-Remaining: 19
X-RateLimit-Replenish-Rate: 10
X-RateLimit-Requested-Tokens: 1
```

Bạn có thể không muốn lộ thông tin này cho client trong trường hợp nó giúp kẻ xấu dựng các cuộc tấn công vào hệ thống. Hoặc bạn có thể cần tên header khác. Dù thế nào, bạn có thể dùng nhóm property `spring.cloud.gateway.redis-rate-limiter` để cấu hình hành vi đó. Khi test xong, dừng ứng dụng bằng Ctrl-C.

> **Lưu ý**
>
> Khi pattern rate limiter được kết hợp với các pattern khác như time limiter, circuit breaker và retry, rate limiter được áp dụng đầu tiên. Nếu request của người dùng vượt quá rate limit, nó bị từ chối ngay.

Redis là một data store hiệu quả, bảo đảm truy cập dữ liệu nhanh, high availability và resilience. Trong mục này, chúng ta dùng nó làm nơi lưu trữ cho rate limiter, và mục tiếp theo sẽ cho bạn thấy cách dùng nó trong một kịch bản phổ biến khác: quản lý session.

### 9.4 Quản lý session phân tán với Redis

Ở các chương trước, tôi thường nhấn mạnh rằng ứng dụng cloud native nên stateless. Chúng ta scale in và scale out chúng, và nếu chúng không stateless thì mỗi lần một instance bị tắt là ta mất state. Một số state cần được lưu lại, nếu không ứng dụng có lẽ sẽ vô dụng. Ví dụ, Catalog Service và Order Service là stateless, nhưng chúng dựa vào một service stateful (cơ sở dữ liệu PostgreSQL) để lưu vĩnh viễn dữ liệu về sách và đơn hàng. Ngay cả khi ứng dụng bị tắt, dữ liệu vẫn còn và khả dụng cho mọi instance của ứng dụng.

Edge Service không xử lý thực thể nghiệp vụ nào cần lưu, nhưng nó vẫn cần một service stateful (Redis) để lưu state liên quan đến filter `RequestRateLimiter`. Khi Edge Service được nhân bản, điều quan trọng là theo dõi còn bao nhiêu request trước khi vượt ngưỡng. Dùng Redis, chức năng rate limiter được bảo đảm nhất quán và an toàn.

Hơn nữa, ở Chương 11 bạn sẽ mở rộng Edge Service để thêm authentication và authorization. Vì đây là điểm vào hệ thống Polar Bookshop, authenticate người dùng ở đó là hợp lý. Dữ liệu về session đã authenticate sẽ phải được lưu bên ngoài ứng dụng, vì cùng lý do như thông tin của rate limiter. Nếu không, người dùng có thể phải authenticate lại mỗi khi request rơi vào một instance Edge Service khác.

Ý tưởng chung là giữ cho ứng dụng stateless và dùng data service để lưu state. Như đã học ở Chương 5, data service cần bảo đảm high availability, replication và durability. Trong môi trường local, bạn có thể bỏ qua khía cạnh đó, nhưng trên production bạn sẽ dựa vào data service do cloud provider cung cấp, cho cả PostgreSQL lẫn Redis.

Mục tiếp theo sẽ trình bày cách làm việc với Spring Session Data Redis để thiết lập quản lý session phân tán.

#### 9.4.1 Xử lý session với Spring Session Data Redis

Spring cung cấp các tính năng quản lý session qua dự án Spring Session. Mặc định, dữ liệu session được lưu trong bộ nhớ, nhưng điều đó không khả thi với ứng dụng cloud native. Bạn muốn giữ nó trong một service bên ngoài để dữ liệu vẫn còn khi ứng dụng tắt. Một lý do căn bản khác để dùng session store phân tán là bạn thường có nhiều instance của một ứng dụng. Bạn sẽ muốn chúng truy cập cùng dữ liệu session để mang lại trải nghiệm liền mạch cho người dùng.

Redis là lựa chọn phổ biến để quản lý session, và được Spring Session Data Redis hỗ trợ. Hơn nữa, bạn đã dựng sẵn nó cho rate limiter. Bạn có thể thêm nó vào Edge Service với cấu hình tối thiểu.

Trước tiên, bạn cần thêm dependency mới Spring Session Data Redis vào file build.gradle của dự án Edge Service. Bạn cũng có thể thêm library Testcontainers để dùng một container Redis gọn nhẹ khi viết integration test. Nhớ refresh và reimport các Gradle dependency sau khi thêm.

**Listing 9.16 Thêm dependency cho Spring Session và Testcontainers**

```groovy
ext {
  ...
  set('testcontainersVersion', "1.17.3")
}

dependencies {
  ...
  implementation 'org.springframework.session:spring-session-data-redis'
  testImplementation 'org.testcontainers:junit-jupiter'
}

dependencyManagement {
  imports {
    ...
    mavenBom "org.testcontainers:testcontainers-bom:${testcontainersVersion}"
  }
}
```

Tiếp theo, bạn cần chỉ cho Spring Boot dùng Redis để quản lý session (`spring.session.store-type`) và định nghĩa một namespace duy nhất làm tiền tố cho mọi dữ liệu session từ Edge Service (`spring.session.redis.namespace`). Bạn cũng có thể định nghĩa timeout cho session (`spring.session.timeout`). Nếu không chỉ định timeout, mặc định là 30 phút.

Cấu hình Spring Session trong file application.yml như sau.

**Listing 9.17 Cấu hình Spring Session để lưu dữ liệu trong Redis**

```yaml
spring:
  session:
    store-type: redis
    timeout: 10m
    redis:
      namespace: polar:edge
```

Quản lý web session trong gateway cần cẩn thận thêm một chút để bảo đảm bạn lưu đúng state vào đúng thời điểm. Trong ví dụ này, chúng ta muốn session được lưu vào Redis trước khi chuyển tiếp request xuống downstream. Làm cách nào? Nếu bạn đang nghĩ không biết có gateway filter cho việc đó không, thì bạn đã đúng!

Trong file application.yml của dự án Edge Service, thêm `SaveSession` làm default filter để chỉ cho Spring Cloud Gateway luôn lưu web session trước khi chuyển tiếp request xuống downstream.

**Listing 9.18 Cấu hình gateway để lưu dữ liệu session**

```yaml
spring:
  cloud:
    gateway:
      default-filters:
        - SaveSession  ❶
```

❶ Bảo đảm dữ liệu session được lưu trước khi chuyển tiếp request xuống downstream

Đó là điểm then chốt khi Spring Session được kết hợp với Spring Security. Chương 11 và 12 sẽ trình bày thêm chi tiết về quản lý session. Còn bây giờ, hãy thiết lập một integration test để kiểm chứng Spring context trong Edge Service được load đúng, gồm cả phần tích hợp với Redis.

Cách làm của chúng ta tương tự cách đã dùng để định nghĩa test container PostgreSQL ở chương trước. Hãy mở rộng class `EdgeServiceApplicationTests` có sẵn do Spring Initializr sinh ra và cấu hình một test container Redis. Trong ví dụ này, chỉ cần kiểm chứng rằng Spring context được load đúng khi Redis được dùng để lưu dữ liệu liên quan đến web session.

**Listing 9.19 Dùng container Redis để test việc load Spring context**

```java
package com.polarbookshop.edgeservice;

import org.junit.jupiter.api.Test;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(  ❶
  webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT
)
@Testcontainers  ❷
class EdgeServiceApplicationTests {

   private static final int REDIS_PORT = 6379;

   @Container
   static GenericContainer<?> redis =  ❸
      new GenericContainer<>(DockerImageName.parse("redis:7.0"))
       .withExposedPorts(REDIS_PORT);

   @DynamicPropertySource  ❹
   static void redisProperties(DynamicPropertyRegistry registry) {
      registry.add("spring.redis.host",
          () -> redis.getHost());
      registry.add("spring.redis.port",
          () -> redis.getMappedPort(REDIS_PORT));
   }

   @Test
   void verifyThatSpringContextLoads() {  ❺
   }

}
```

❶ Load một Spring web application context đầy đủ và một web environment lắng nghe trên port ngẫu nhiên

❷ Kích hoạt tự động khởi động và dọn dẹp test container

❸ Định nghĩa một container Redis để test

❹ Ghi đè cấu hình Redis để trỏ đến instance Redis dùng cho test

❺ Một test rỗng dùng để kiểm chứng application context được load đúng và kết nối với Redis đã được thiết lập thành công

Cuối cùng, chạy integration test như sau:

```bash
$ ./gradlew test --tests EdgeServiceApplicationTests
```

Nếu muốn tắt việc quản lý session qua Redis trong một số test, bạn có thể đặt property `spring.session.store-type` thành `none` trong một test class cụ thể bằng annotation `@TestPropertySource`, hoặc trong property file nếu muốn áp dụng cho mọi test class.

> **Polar Labs**
>
> Hãy áp dụng những gì đã học ở các chương trước và chuẩn bị ứng dụng Edge Service để deploy.
>
> 1. Thêm Spring Cloud Config Client vào Edge Service để nó lấy dữ liệu cấu hình từ Config Service.
> 2. Cấu hình tích hợp Cloud Native Buildpacks, container hóa ứng dụng, và định nghĩa commit stage của deployment pipeline, như đã học ở Chương 3 và 6.
> 3. Viết manifest Deployment và Service để deploy Edge Service lên Kubernetes cluster.
> 4. Cấu hình Tilt để tự động hóa việc deploy Edge Service lên Kubernetes cluster local được khởi tạo bằng minikube.
>
> Bạn có thể xem thư mục Chapter09/09-end trong repository mã nguồn đi kèm sách để đối chiếu kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action). Bạn cũng có thể deploy các backing service từ manifest có trong thư mục Chapter09/09-end/polar-deployment/kubernetes/platform/development bằng `kubectl apply -f services`.

### 9.5 Quản lý truy cập từ bên ngoài với Kubernetes Ingress

Spring Cloud Gateway giúp bạn định nghĩa một edge service, nơi bạn có thể triển khai nhiều pattern và cross-cutting concern tại điểm ingress của hệ thống. Ở các mục trước, bạn đã thấy cách dùng nó làm API gateway, triển khai các pattern resilience như rate limiting và circuit breaker, và định nghĩa session phân tán. Ở Chương 11 và 12, chúng ta cũng sẽ thêm tính năng authentication và authorization cho Edge Service.

Edge Service là điểm vào của hệ thống Polar Bookshop. Tuy nhiên, khi được deploy trong Kubernetes cluster, nó chỉ truy cập được từ bên trong chính cluster đó. Ở Chương 7, chúng ta đã dùng tính năng *port-forward* để expose một Kubernetes Service định nghĩa trong minikube cluster ra máy tính local. Đó là cách hữu ích khi phát triển, nhưng không phù hợp cho production.

Mục này sẽ trình bày cách quản lý truy cập từ bên ngoài vào các ứng dụng chạy trong Kubernetes cluster bằng Ingress API.

> **Lưu ý**
>
> Mục này giả định bạn đã làm các việc liệt kê trong sidebar “Polar Labs” ở trên và chuẩn bị Edge Service để deploy lên Kubernetes.

#### 9.5.1 Hiểu về Ingress API và Ingress Controller

Khi cần expose ứng dụng bên trong Kubernetes cluster, ta có thể dùng một object Service kiểu `ClusterIP`. Đó là cách ta đã làm đến nay để các Pod tương tác được với nhau trong cluster. Ví dụ, nhờ vậy các Pod của Catalog Service giao tiếp được với Pod PostgreSQL.

Một object Service cũng có thể có kiểu `LoadBalancer`, dựa vào một load balancer bên ngoài do cloud provider cấp phát để expose ứng dụng ra internet. Ta có thể định nghĩa một Service `LoadBalancer` cho Edge Service thay cho Service `ClusterIP`. Khi chạy hệ thống trên public cloud, nhà cung cấp sẽ cấp phát một load balancer, gán một địa chỉ IP public, và toàn bộ traffic từ load balancer đó sẽ được dẫn đến các Pod của Edge Service. Đây là cách làm linh hoạt cho phép bạn expose một service trực tiếp ra internet, và nó hoạt động với nhiều loại traffic.

Cách dùng Service `LoadBalancer` đòi hỏi gán một địa chỉ IP khác nhau cho mỗi service ta quyết định expose ra internet. Vì các service được expose trực tiếp, ta không có cơ hội áp dụng thêm cấu hình mạng nào, chẳng hạn TLS termination. Ta có thể cấu hình HTTPS trong Edge Service, định tuyến mọi traffic đến cluster qua gateway (kể cả các platform service không thuộc Polar Bookshop), và áp dụng thêm cấu hình mạng tại đó. Hệ sinh thái Spring cung cấp mọi thứ cần thiết để giải quyết các mối quan tâm đó, và trong nhiều kịch bản có lẽ ta sẽ làm vậy. Tuy nhiên, vì muốn chạy hệ thống trên Kubernetes, ta có thể quản lý các mối quan tâm hạ tầng đó ở tầng platform và giữ cho ứng dụng đơn giản, dễ bảo trì hơn. Đó là lúc Ingress API phát huy tác dụng.

*Ingress* là một object “quản lý truy cập từ bên ngoài vào các service trong cluster, thường là HTTP. Ingress có thể cung cấp load balancing, SSL termination và name-based virtual hosting” (https://kubernetes.io/docs). Object Ingress đóng vai trò điểm vào Kubernetes cluster và có khả năng định tuyến traffic từ một địa chỉ IP bên ngoài duy nhất đến nhiều service chạy bên trong cluster. Ta có thể dùng object Ingress để thực hiện load balancing, nhận traffic bên ngoài hướng đến một URL cụ thể, và quản lý TLS termination để expose các service của ứng dụng qua HTTPS.

Object Ingress tự nó không làm được gì. Ta dùng object Ingress để khai báo *desired state* (trạng thái mong muốn) về routing và TLS termination. Thành phần thực sự thực thi các quy tắc đó và định tuyến traffic từ ngoài cluster đến ứng dụng bên trong là *ingress controller*. Vì có nhiều implementation, bản phân phối Kubernetes lõi không kèm ingress controller mặc định nào; việc cài đặt là tùy bạn. Ingress controller là các ứng dụng thường được xây dựng bằng reverse proxy như NGINX, HAProxy hoặc Envoy. Một số ví dụ là Ambassador Emissary, Contour và Ingress NGINX.

Trên production, cloud platform hoặc công cụ chuyên dụng sẽ được dùng để cấu hình ingress controller. Trong môi trường local, ta cần thêm một số cấu hình để routing hoạt động. Với ví dụ Polar Bookshop, chúng ta sẽ dùng Ingress NGINX (https://github.com/kubernetes/ingress-nginx) ở cả hai môi trường.

> **Lưu ý**
>
> Có hai ingress controller phổ biến dựa trên NGINX. Dự án Ingress NGINX (https://github.com/kubernetes/ingress-nginx) được phát triển, hỗ trợ và bảo trì ngay trong dự án Kubernetes. Nó là mã nguồn mở, và là thứ chúng ta sẽ dùng trong sách này. NGINX Controller ([www.nginx.com/products/nginx-controller](http://www.nginx.com/products/nginx-controller)) là sản phẩm do công ty F5 NGINX phát triển và bảo trì, có cả bản miễn phí và bản thương mại.

Hãy xem cách dùng Ingress NGINX trên Kubernetes cluster local. Ingress controller là một workload như bất kỳ ứng dụng nào khác chạy trên Kubernetes, và có thể được deploy theo nhiều cách. Lựa chọn đơn giản nhất là dùng kubectl để apply các manifest deployment của nó vào cluster. Vì ta dùng minikube để quản lý Kubernetes cluster local, ta có thể dựa vào một add-on tích hợp sẵn để bật chức năng Ingress dựa trên Ingress NGINX.

Trước tiên, hãy khởi động cluster local `polar` đã giới thiệu ở Chương 7. Vì đã cấu hình minikube chạy trên Docker, hãy bảo đảm Docker Engine của bạn đang chạy:

```bash
$ minikube start --cpus 2 --memory 4g --driver docker --profile polar
```

Tiếp theo, ta có thể bật add-on `ingress`, nó sẽ bảo đảm Ingress NGINX được deploy vào cluster local:

```bash
$ minikube addons enable ingress --profile polar
```

Cuối cùng, bạn có thể lấy thông tin về các thành phần khác nhau được deploy cùng Ingress NGINX như sau:

```bash
$ kubectl get all -n ingress-nginx
```

Lệnh trên chứa một tham số ta chưa gặp: `-n ingress-nginx`. Nó nghĩa là ta muốn lấy mọi object được tạo trong *namespace* `ingress-nginx`.

*Namespace* là “một abstraction được Kubernetes dùng để hỗ trợ cô lập các nhóm resource trong cùng một cluster. Namespace được dùng để tổ chức các object trong cluster và cung cấp cách phân chia resource của cluster” (https://kubernetes.io/docs/reference/glossary).

Chúng ta dùng namespace để giữ cluster gọn gàng và định nghĩa network policy nhằm cô lập một số resource vì lý do security. Đến giờ, ta làm việc với namespace `default`, và sẽ tiếp tục như vậy cho mọi ứng dụng Polar Bookshop. Tuy nhiên, với các platform service như Ingress NGINX, ta sẽ dùng namespace riêng để cô lập các resource đó.

Giờ Ingress NGINX đã được cài, hãy deploy các backing service mà các ứng dụng Polar Bookshop sử dụng. Xem repository mã nguồn đi kèm sách này (Chapter09/09-end) và sao chép nội dung thư mục polar-deployment/kubernetes/platform/development vào cùng đường dẫn trong repository `polar-deployment` của bạn, ghi đè mọi file đã dùng ở các chương trước. Thư mục này chứa các Kubernetes manifest cơ bản để chạy PostgreSQL và Redis.

Mở cửa sổ Terminal, chuyển đến thư mục kubernetes/platform/development trong repository `polar-deployment`, và chạy lệnh sau để deploy PostgreSQL và Redis vào cluster local:

```bash
$ kubectl apply -f services
```

Bạn có thể kiểm tra kết quả bằng lệnh sau:

```bash
$ kubectl get deployment
NAME             READY   UP-TO-DATE   AVAILABLE   AGE
polar-postgres   1/1     1            1           73s
polar-redis      1/1     1            1           73s
```

> **Mẹo**
>
> Để tiện cho bạn, tôi đã chuẩn bị một script thực hiện toàn bộ các thao tác trên chỉ bằng một lệnh. Bạn có thể chạy nó để tạo Kubernetes cluster local bằng minikube, bật add-on Ingress NGINX, và deploy các backing service mà Polar Bookshop sử dụng. Bạn sẽ thấy các file create-cluster.sh và destroy-cluster.sh trong thư mục kubernetes/platform/development vừa sao chép vào repository `polar-deployment`. Trên macOS và Linux, có thể bạn cần cấp quyền thực thi cho script bằng lệnh `chmod +x create-cluster.sh`.

Hãy kết thúc mục này bằng cách đóng gói Edge Service thành container image và load artifact vào Kubernetes cluster local. Mở cửa sổ Terminal, chuyển đến thư mục gốc của Edge Service (edge-service), và chạy các lệnh sau:

```bash
$ ./gradlew bootBuildImage
$ minikube image load edge-service --profile polar
```

Trong mục tiếp theo, bạn sẽ định nghĩa một object Ingress và cấu hình nó để quản lý truy cập từ bên ngoài vào hệ thống Polar Bookshop chạy trong Kubernetes cluster.

#### 9.5.2 Làm việc với object Ingress

Edge Service lo việc routing của ứng dụng, nhưng nó không nên bận tâm đến cấu hình hạ tầng và mạng bên dưới. Dùng resource Ingress, ta có thể tách hai trách nhiệm này. Lập trình viên bảo trì Edge Service, còn platform team quản lý ingress controller và cấu hình mạng (có thể dựa vào một service mesh như Linkerd hoặc Istio). Hình 9.6 cho thấy kiến trúc deployment của Polar Bookshop sau khi đưa vào Ingress.

![Hình 9.6. Kiến trúc deployment của hệ thống Polar Bookshop sau khi thêm Ingress](images/09-api-gateway-and-circuit-breakers/fig-06.png)

*Hình 9.6. Kiến trúc deployment của hệ thống Polar Bookshop sau khi đưa vào một Ingress để quản lý truy cập từ bên ngoài vào cluster*

Hãy định nghĩa một Ingress để định tuyến mọi HTTP traffic từ ngoài cluster đến Edge Service. Thông thường người ta định nghĩa route và cấu hình Ingress dựa trên tên DNS được dùng để gửi HTTP request. Vì đang làm việc local và giả sử không có tên DNS, ta có thể gọi địa chỉ IP bên ngoài được cấp cho Ingress để truy cập được từ ngoài cluster. Trên Linux, bạn có thể dùng địa chỉ IP gán cho minikube cluster. Bạn lấy giá trị đó bằng lệnh sau:

```bash
$ minikube ip --profile polar
192.168.49.2
```

Trên macOS và Windows, add-on `ingress` chưa hỗ trợ dùng địa chỉ IP của minikube cluster khi chạy trên Docker. Thay vào đó, ta cần dùng lệnh `minikube tunnel --profile polar` để expose cluster ra môi trường local, rồi dùng địa chỉ IP `127.0.0.1` để gọi cluster. Lệnh này tương tự `kubectl port-forward`, nhưng áp dụng cho cả cluster thay vì một service cụ thể.

Sau khi xác định địa chỉ IP cần dùng, hãy định nghĩa object Ingress cho Polar Bookshop. Trong dự án Edge Service, tạo file mới ingress.yml trong thư mục k8s.

**Listing 9.20 Expose Edge Service ra ngoài cluster qua Ingress**

```yaml
apiVersion: networking.k8s.io/v1  ❶
kind: Ingress  ❷
metadata:
  name: polar-ingress  ❸
spec:
  ingressClassName: nginx  ❹
  rules:
    - http:  ❺
        paths:
          - path: /  ❻
            pathType: Prefix
            backend:
              service:
                name: edge-service  ❼
                port:
                  number: 80  ❽
```

❶ API version cho object Ingress

❷ Loại object cần tạo

❸ Tên của Ingress

❹ Cấu hình ingress controller chịu trách nhiệm quản lý object này

❺ Quy tắc Ingress cho HTTP traffic

❻ Quy tắc mặc định cho mọi request

❼ Tên object Service mà traffic được chuyển tiếp đến

❽ Số port của Service mà traffic được chuyển tiếp đến

Đến đây ta đã sẵn sàng deploy Edge Service và Ingress lên Kubernetes cluster local. Mở cửa sổ Terminal, chuyển đến thư mục gốc của Edge Service (edge-service), và chạy lệnh sau:

```bash
$ kubectl apply -f k8s
```

Hãy kiểm tra object Ingress đã được tạo đúng bằng lệnh sau:

```bash
$ kubectl get ingress

NAME               CLASS   HOSTS   PORTS   AGE
polar-ingress      nginx   *       80      21s
```

Đến lúc kiểm tra Edge Service có truy cập được đúng qua Ingress không. Nếu dùng Linux, bạn không cần bước chuẩn bị nào thêm. Nếu dùng macOS hoặc Windows, mở cửa sổ Terminal mới và chạy lệnh sau để expose minikube cluster ra localhost. Lệnh sẽ tiếp tục chạy để tunnel còn truy cập được, nên hãy giữ cửa sổ Terminal mở. Lần đầu chạy lệnh này, có thể bạn được yêu cầu nhập mật khẩu máy để cấp quyền tạo tunnel đến cluster:

```bash
$ minikube tunnel --profile polar
```

Cuối cùng, mở cửa sổ Terminal mới và chạy lệnh sau để test ứng dụng (trên Linux, dùng địa chỉ IP của minikube thay cho `127.0.0.1`):

```bash
$ http 127.0.0.1/books
```

Vì Catalog Service không chạy, Edge Service sẽ thực thi hành vi fallback ta đã cấu hình trước đó và trả về response `200 OK` với body rỗng. Đó là điều ta mong đợi, và nó chứng tỏ cấu hình Ingress hoạt động.

Khi thử deploy xong, bạn có thể dừng và xóa Kubernetes cluster local bằng các lệnh sau:

```bash
$ minikube stop --profile polar
$ minikube delete --profile polar
```

> **Mẹo**
>
> Để tiện, bạn cũng có thể dùng script destroy-cluster.sh (có trong thư mục kubernetes/platform/development của repository `polar-deployment`) mà bạn đã sao chép trước đó từ mã nguồn của sách. Trên macOS và Linux, có thể bạn cần cấp quyền thực thi cho script bằng lệnh `chmod +x destroy-cluster.sh`.

Làm tốt lắm! Giờ ta đã sẵn sàng làm Edge Service tốt hơn nữa bằng cách thêm authentication và authorization. Tuy nhiên, trước khi cấu hình security, ta vẫn cần hoàn thiện business logic của Polar Bookshop cho việc điều phối gửi đơn hàng. Ở chương tiếp theo, bạn sẽ làm việc đó trong khi tìm hiểu kiến trúc event-driven, Spring Cloud Function, và Spring Cloud Stream với RabbitMQ.

### Tóm tắt

- API gateway mang lại nhiều lợi ích trong kiến trúc phân tán, gồm tách rời các service nội bộ khỏi API bên ngoài và cung cấp một nơi tập trung, thuận tiện để xử lý cross-cutting concern như security, monitoring và resilience.
- Spring Cloud Gateway dựa trên Spring reactive stack. Nó cung cấp một implementation API gateway, và tích hợp với các dự án Spring khác để thêm cross-cutting concern cho ứng dụng, gồm Spring Security, Spring Cloud Circuit Breaker và Spring Session.
- Route là cốt lõi của Spring Cloud Gateway. Chúng được xác định bằng một ID duy nhất, một tập predicate quyết định có đi theo route hay không, một URI để chuyển tiếp request nếu các predicate cho phép, và một tập filter được áp dụng trước hoặc sau khi chuyển tiếp request xuống downstream.
- Filter `Retry` dùng để cấu hình số lần retry cho các route cụ thể.
- Filter `RequestRateLimiter`, tích hợp với Spring Data Redis Reactive, giới hạn số request có thể được nhận trong một time window nhất định.
- Filter `CircuitBreaker`, dựa trên Spring Cloud Circuit Breaker và Resilience4J, định nghĩa circuit breaker, time limiter và fallback cho các route cụ thể.
- Ứng dụng cloud native nên stateless. Data service nên được dùng để lưu state. Ví dụ, PostgreSQL được dùng để lưu trữ bền vững, còn Redis dùng cho cache và dữ liệu session.
- Resource Kubernetes Ingress cho phép bạn quản lý truy cập từ bên ngoài vào các ứng dụng chạy trong Kubernetes cluster.
- Các quy tắc routing được thực thi bởi ingress controller, một ứng dụng cũng chạy trong cluster.
