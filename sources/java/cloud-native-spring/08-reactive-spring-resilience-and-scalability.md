# Chương 8. Reactive Spring: Resilience và scalability

Chương này gồm các nội dung

- Hiểu reactive programming với Reactor và Spring
- Xây dựng reactive server với Spring WebFlux và Spring Data R2DBC
- Xây dựng reactive client với WebClient
- Cải thiện resilience cho ứng dụng với Reactor
- Test ứng dụng reactive với Spring và Testcontainers

Polarsophia, tổ chức đứng sau công việc kinh doanh Polar Bookshop, rất hài lòng với tiến độ của sản phẩm phần mềm mới. Sứ mệnh của họ là lan tỏa kiến thức và nhận thức về Bắc Cực và vùng Arctic, và việc đưa catalog sách của họ đến khắp thế giới là một phần thiết yếu trong đó.

Ứng dụng Catalog Service bạn đã xây dựng đến giờ là điểm khởi đầu tốt. Nó đáp ứng các yêu cầu duyệt và quản lý sách, đồng thời tuân theo các pattern và practice cloud native. Nó tự chứa và stateless. Nó dùng database làm backing service để lưu state. Nó có thể được cấu hình từ bên ngoài qua biến môi trường hoặc configuration server. Nó tôn trọng environment parity. Nó được kiểm chứng bằng việc tự động chạy test trong deployment pipeline, theo các practice continuous delivery. Để portable tối đa, nó cũng được container hóa và có thể deploy lên cluster Kubernetes dùng các chức năng native như service discovery, load balancing và replication.

Một tính năng thiết yếu khác của hệ thống là khả năng mua sách. Trong chương này, bạn sẽ bắt đầu làm ứng dụng Order Service. Thành phần mới này không chỉ tương tác với database mà còn với Catalog Service. Khi ứng dụng phụ thuộc nhiều vào các thao tác I/O như gọi database hoặc tương tác với service khác qua giao tiếp HTTP request/response, mô hình thread-per-request dùng trong Catalog Service bắt đầu lộ giới hạn kỹ thuật.

Trong mô hình thread-per-request, mỗi request được gắn với một thread dành riêng cho việc xử lý nó. Nếu quá trình xử lý có gọi database hoặc service, thread sẽ gửi request đi rồi block, chờ phản hồi. Trong thời gian nhàn rỗi, tài nguyên cấp cho thread đó bị lãng phí, vì không thể dùng cho việc gì khác. Mô hình reactive programming giải quyết vấn đề này và cải thiện scalability, resilience và hiệu quả chi phí cho mọi ứng dụng I/O-bound.

Ứng dụng reactive hoạt động asynchronous và non-blocking, nghĩa là tài nguyên tính toán được dùng hiệu quả hơn. Đó là lợi thế lớn trên cloud, vì bạn trả tiền cho những gì bạn dùng. Khi một thread gửi lời gọi tới backing service, nó không chờ nhàn rỗi mà chuyển sang thực hiện thao tác khác. Điều này loại bỏ sự phụ thuộc tuyến tính giữa số thread và số request đồng thời, dẫn đến ứng dụng scalable hơn. Với cùng lượng tài nguyên tính toán, ứng dụng reactive có thể phục vụ nhiều người dùng hơn so với ứng dụng không reactive.

Ứng dụng cloud native là các hệ thống phân tán cao, được deploy trong môi trường động, nơi thay đổi là thường trực và sự cố có thể và sẽ xảy ra. Nếu service không sẵn sàng thì sao? Chuyện gì xảy ra nếu request bị mất trên đường tới service đích? Nếu phản hồi bị mất trên đường về bên gọi thì sao? Liệu ta có thể đảm bảo high availability trong bối cảnh này?

Resilience là một trong những mục tiêu khi chuyển lên cloud và là một trong những thuộc tính đặc trưng của ứng dụng cloud native. Hệ thống của chúng ta nên resilient trước sự cố và đủ ổn định để đảm bảo một mức dịch vụ nhất định cho người dùng. Các integration point giữa các service qua mạng là một trong những khu vực trọng yếu nhất để đạt được một hệ thống ổn định và resilient cho production. Điều này quan trọng đến mức Michael T. Nygard dành một phần lớn cuốn sách *Release It! Design and Deploy Production-Ready Software* (Pragmatic Bookshelf, 2018) cho chủ đề này.

Chương này tập trung vào việc xây dựng ứng dụng resilient, scalable và hiệu quả cho cloud bằng mô hình reactive. Trước tiên, tôi sẽ giới thiệu mô hình event loop và các đặc điểm chính của Reactive Streams, Project Reactor và Spring reactive stack. Sau đó bạn sẽ xây dựng ứng dụng reactive Order Service bằng Spring WebFlux và Spring Data R2DBC.

Order Service sẽ tương tác với Catalog Service để kiểm tra tình trạng còn hàng của sách và thông tin chi tiết, nên bạn sẽ xem cách hiện thực một reactive REST client bằng Spring WebClient. Integration point giữa hai service là khu vực trọng yếu cần được chăm sóc thêm để đạt được tính robust và fault tolerance. Dựa vào dự án Reactor, bạn sẽ áp dụng các stability pattern như retry, timeout và failover. Cuối cùng, bạn sẽ viết autotest để kiểm chứng hành vi của ứng dụng reactive bằng Spring Boot và Testcontainers.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter08/08-begin và Chapter08/08-end, chứa trạng thái đầu và cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 8.1 Kiến trúc asynchronous và non-blocking với Reactor và Spring

*Reactive Manifesto* (www.reactivemanifesto.org) mô tả một hệ thống reactive là responsive, resilient, elastic và message-driven. Sứ mệnh của nó là xây dựng ứng dụng loosely coupled, scalable, resilient và hiệu quả chi phí, hoàn toàn tương thích với định nghĩa cloud native của chúng ta. Cái mới là đạt mục tiêu đó bằng mô hình giao tiếp asynchronous và non-blocking dựa trên message passing.

Trước khi đi sâu vào việc xây dựng ứng dụng reactive trong Spring, ta sẽ tìm hiểu những điều cơ bản về reactive programming, tại sao nó quan trọng với ứng dụng cloud native, và nó khác imperative programming ra sao. Tôi sẽ giới thiệu mô hình event loop, mô hình khắc phục các nhược điểm của thread-per-request. Sau đó bạn sẽ học các khái niệm thiết yếu của đặc tả Reactive Streams được Project Reactor hiện thực, cùng Spring reactive stack.

#### 8.1.1 Từ thread-per-request đến event loop

Như bạn đã thấy ở Chương 3, ứng dụng không reactive cấp một thread cho mỗi request. Cho đến khi phản hồi được trả về, thread đó không được dùng cho việc gì khác. Đó là mô hình *thread-per-request*. Khi việc xử lý request bao gồm các thao tác nặng như I/O, thread sẽ block cho đến khi các thao tác đó hoàn thành. Ví dụ, nếu cần đọc database, thread sẽ chờ đến khi database trả dữ liệu về. Trong thời gian chờ, tài nguyên cấp cho thread xử lý không được dùng hiệu quả. Nếu muốn hỗ trợ nhiều người dùng đồng thời hơn, bạn phải đảm bảo có đủ thread và tài nguyên. Rốt cuộc, mô hình này đặt ra ràng buộc đối với scalability của ứng dụng và không sử dụng tài nguyên tính toán theo cách hiệu quả nhất có thể. Hình 8.1 cho thấy cách nó hoạt động.

![Hình 8.1. Mô hình thread-per-request: mỗi request do một thread riêng xử lý](images/08-reactive-spring-resilience-and-scalability/fig-01.png)

*Hình 8.1. Trong mô hình thread-per-request, mỗi request được xử lý bởi một thread dành riêng cho việc xử lý nó.*

Ứng dụng reactive ngay từ thiết kế đã scalable và hiệu quả hơn. Việc xử lý request trong ứng dụng reactive không đòi hỏi cấp riêng một thread nhất định: các request được đáp ứng một cách asynchronous dựa trên event. Ví dụ, nếu cần đọc database, thread đang xử lý phần đó của luồng sẽ không chờ database trả dữ liệu về. Thay vào đó, một callback được đăng ký, và khi thông tin đã sẵn sàng, một thông báo được gửi đi và một trong các thread đang rảnh sẽ thực thi callback. Trong thời gian đó, thread đã yêu cầu dữ liệu có thể được dùng để xử lý các request khác thay vì chờ nhàn rỗi.

Mô hình này, gọi là *event loop*, không đặt ra ràng buộc cứng đối với scalability của ứng dụng. Thực ra nó giúp scale dễ hơn, vì việc tăng số request đồng thời không phụ thuộc chặt vào số thread. Trên thực tế, cấu hình mặc định cho ứng dụng reactive trong Spring là chỉ dùng một thread cho mỗi CPU core. Với khả năng non-blocking I/O và mô hình giao tiếp dựa trên event, ứng dụng reactive cho phép sử dụng tài nguyên tính toán hiệu quả hơn. Hình 8.2 cho thấy cách nó hoạt động.

![Hình 8.2. Mô hình event loop: thread không block khi chờ thao tác nặng](images/08-reactive-spring-resilience-and-scalability/fig-02.png)

*Hình 8.2. Trong mô hình event loop, request được xử lý bởi các thread không block trong khi chờ một thao tác nặng, cho phép chúng xử lý request khác trong lúc đó.*

Tôi muốn nói ngắn gọn về sự khác biệt giữa hai mô hình này vì nó giúp giải thích lý do đằng sau reactive programming. Tuy nhiên, bạn không cần biết chi tiết cơ chế bên trong của chúng, vì ta sẽ không phải làm việc ở mức thấp như vậy hay tự hiện thực event loop. Thay vào đó, ta sẽ dựa vào các abstraction bậc cao tiện lợi, cho phép tập trung vào business logic của ứng dụng thay vì tốn thời gian xử lý ở mức thread.

Scale và tối ưu chi phí là hai lý do quan trọng để chuyển lên cloud, nên mô hình reactive hoàn toàn phù hợp với ứng dụng cloud native. Việc scale ứng dụng để đáp ứng workload tăng trở nên bớt đòi hỏi hơn. Bằng cách dùng tài nguyên hiệu quả hơn, bạn có thể tiết kiệm tiền cho tài nguyên tính toán do cloud provider cung cấp. Một lý do khác để chuyển lên cloud là resilience, và ứng dụng reactive cũng giúp ở điểm này.

Một trong những tính năng thiết yếu của ứng dụng reactive là chúng cung cấp non-blocking backpressure (còn gọi là *control flow*). Nghĩa là consumer có thể kiểm soát lượng dữ liệu nhận về, điều này giảm rủi ro producer gửi nhiều dữ liệu hơn consumer xử lý được, vốn có thể gây tấn công DoS, làm ứng dụng chậm đi, lan truyền sự cố, thậm chí khiến hệ thống sập hoàn toàn.

Mô hình reactive là giải pháp cho vấn đề các thao tác blocking I/O đòi hỏi nhiều thread hơn để xử lý concurrency cao, và có thể khiến ứng dụng chậm hoặc hoàn toàn không phản hồi. Đôi khi mô hình này bị hiểu nhầm là cách để tăng tốc độ ứng dụng. Reactive là để cải thiện scalability và resilience, không phải tốc độ.

Tuy nhiên, quyền năng lớn đi kèm rắc rối lớn. Chuyển sang reactive là lựa chọn tuyệt vời khi bạn kỳ vọng lưu lượng và concurrency cao với ít tài nguyên tính toán hơn, hoặc trong các kịch bản streaming. Nhưng bạn cũng nên biết về độ phức tạp tăng thêm do mô hình này mang lại. Ngoài việc đòi hỏi thay đổi tư duy sang hướng event-driven, ứng dụng reactive khó debug và troubleshoot hơn do I/O asynchronous. Trước khi vội viết lại toàn bộ ứng dụng thành reactive, hãy nghĩ kỹ xem điều đó có cần thiết không, và cân nhắc cả lợi ích lẫn nhược điểm.

Reactive programming không phải khái niệm mới. Nó đã được dùng nhiều năm. Lý do mô hình này thành công gần đây trong hệ sinh thái Java là nhờ đặc tả Reactive Streams và các hiện thực của nó, như Project Reactor, RxJava và Vert.x, vốn cung cấp cho lập trình viên các interface bậc cao tiện lợi để xây dựng ứng dụng asynchronous và non-blocking mà không phải xử lý chi tiết bên dưới của việc thiết kế một luồng message-driven. Mục sau sẽ giới thiệu Project Reactor, reactive framework được Spring sử dụng.

#### 8.1.2 Project Reactor: Reactive stream với Mono và Flux

Reactive Spring dựa trên Project Reactor, một framework để xây dựng ứng dụng asynchronous, non-blocking trên JVM. Reactor là một hiện thực của đặc tả *Reactive Streams*, hướng tới cung cấp “một chuẩn cho xử lý stream asynchronous với non-blocking back pressure” (www.reactive-streams.org).

Về khái niệm, reactive stream giống Java `Stream` API ở cách ta dùng chúng để xây dựng data pipeline. Một khác biệt then chốt là Java stream theo kiểu pull: consumer xử lý dữ liệu theo cách imperative và synchronous. Trong khi đó, reactive stream theo kiểu push: consumer được producer thông báo khi có dữ liệu mới, nên việc xử lý diễn ra asynchronous.

Reactive stream hoạt động theo mô hình producer/consumer. Producer được gọi là *publisher*. Chúng tạo ra dữ liệu mà cuối cùng có thể có. Reactor cung cấp hai API trung tâm hiện thực interface `Producer<T>` cho các object kiểu `<T>`, và chúng được dùng để kết hợp các data stream asynchronous, observable: `Mono<T>` và `Flux<T>`:

- `Mono<T>`: Biểu diễn một giá trị asynchronous duy nhất hoặc kết quả rỗng (0..1)
- `Flux<T>`: Biểu diễn một chuỗi asynchronous gồm không hoặc nhiều phần tử (0..N)

Trong Java stream, bạn sẽ xử lý các object như `Optional<Customer>` hay `Collection <Customer>`. Trong reactive stream, bạn sẽ có `Mono<Customer>` hoặc `Flux<Customer>`. Kết quả có thể của một reactive stream là kết quả rỗng, một giá trị hoặc một lỗi. Tất cả đều được xử lý như dữ liệu. Khi publisher trả về hết dữ liệu, ta nói reactive stream đã *completed* thành công.

Consumer được gọi là *subscriber* vì chúng subscribe vào một publisher và được thông báo mỗi khi có dữ liệu mới. Như một phần của *subscription*, consumer cũng có thể định nghĩa backpressure bằng cách báo cho publisher rằng chúng chỉ xử lý được một lượng dữ liệu nhất định mỗi lần. Đó là một tính năng mạnh mẽ, cho consumer quyền kiểm soát lượng dữ liệu nhận về, tránh bị quá tải và mất khả năng phản hồi. Reactive stream chỉ được kích hoạt khi có subscriber.

Bạn có thể xây dựng reactive stream kết hợp dữ liệu từ nhiều nguồn và biến đổi nó bằng bộ *operator* đồ sộ của Reactor. Trong Java stream, bạn có thể dùng fluent API để xử lý dữ liệu qua các operator như `map`, `flatMap` hay `filter`, mỗi operator tạo ra một object `Stream` mới và giữ bước trước immutable. Tương tự, bạn có thể xây dựng reactive stream bằng fluent API và operator để xử lý dữ liệu nhận được một cách asynchronous.

Ngoài các operator tiêu chuẩn có trong Java stream, bạn còn có thể dùng các operator mạnh hơn để áp dụng backpressure, xử lý lỗi và tăng resilience cho ứng dụng. Ví dụ, bạn sẽ xem cách dùng operator `retryWhen()` và `timeout()` để làm tương tác giữa Order Service và Catalog Service robust hơn. Operator có thể thực hiện hành động trên một publisher và trả về publisher mới mà không sửa publisher gốc, nên bạn dễ dàng xây dựng các data stream functional và immutable.

Project Reactor là nền tảng của Spring reactive stack, cho phép bạn hiện thực business logic bằng `Mono<T>` và `Flux<T>`. Ở mục tiếp theo, bạn sẽ tìm hiểu thêm về các lựa chọn để xây dựng ứng dụng reactive với Spring.

#### 8.1.3 Hiểu về Spring reactive stack

Khi xây dựng ứng dụng với Spring, bạn có thể chọn giữa servlet stack và reactive stack. Servlet stack dựa trên I/O synchronous, blocking và dùng mô hình thread-per-request để xử lý request. Ngược lại, reactive stack dựa trên I/O asynchronous, non-blocking và dùng mô hình event loop để xử lý request.

Servlet stack dựa trên Servlet API và một Servlet container (như Tomcat). Còn mô hình reactive dựa trên Reactive Streams API (được Project Reactor hiện thực) cùng với Netty hoặc một Servlet container (tối thiểu version 3.1). Cả hai stack đều cho phép bạn xây dựng ứng dụng RESTful bằng class có annotation `@RestController` (bạn đã dùng ở Chương 3) hoặc các functional endpoint gọi là router function (bạn sẽ học ở Chương 9). Servlet stack dùng Spring MVC, còn reactive stack dùng Spring WebFlux. Hình 8.3 so sánh hai stack. (Để có cái nhìn tổng quan rộng hơn, bạn có thể tham khảo [https://spring.io/reactive.](https://spring.io/reactive))

![Hình 8.3. So sánh servlet stack và reactive stack](images/08-reactive-spring-resilience-and-scalability/fig-03.png)

*Hình 8.3. Servlet stack dựa trên Servlet API và hỗ trợ các thao tác synchronous và blocking. Reactive stack dựa trên Project Reactor và hỗ trợ các thao tác asynchronous và non-blocking.*

Tomcat là lựa chọn mặc định cho ứng dụng dựa trên servlet như Catalog Service. Netty là lựa chọn ưu tiên cho ứng dụng reactive, mang lại hiệu năng tốt nhất.

Tất cả framework lớn trong hệ sinh thái Spring đều cung cấp cả lựa chọn không reactive và reactive, gồm Spring Security, Spring Data và Spring Cloud. Nhìn chung, Spring reactive stack cung cấp interface bậc cao hơn để xây dựng ứng dụng reactive, dựa vào các dự án Spring quen thuộc mà không phải bận tâm về hiện thực bên dưới của reactive stream.

### 8.2 Reactive server với Spring WebFlux và Spring Data R2DBC

Đến giờ ta đã làm việc với Catalog Service, một ứng dụng không reactive (hay *imperative*), dùng Spring MVC và Spring Data JDBC. Mục này sẽ dạy bạn cách xây dựng một ứng dụng web reactive (Order Service) bằng Spring WebFlux và Spring Data R2DBC. Order Service sẽ cung cấp chức năng mua sách. Giống Catalog Service, nó sẽ expose REST API và lưu dữ liệu trong database PostgreSQL. Khác với Catalog Service, nó dùng mô hình reactive programming để cải thiện scalability, resilience và hiệu quả chi phí.

Bạn sẽ thấy các nguyên tắc và pattern đã học ở các chương trước cũng áp dụng cho ứng dụng reactive. Khác biệt chính là ta chuyển từ hiện thực business logic theo kiểu imperative sang xây dựng các reactive stream được xử lý asynchronous.

Order Service cũng sẽ tương tác với Catalog Service qua REST API của nó để lấy thông tin sách và kiểm tra tình trạng còn hàng. Đó là trọng tâm của mục 8.3. Hình 8.4 thể hiện các thành phần mới của hệ thống.

![Hình 8.4. Order Service trong hệ thống Polar Bookshop](images/08-reactive-spring-resilience-and-scalability/fig-04.png)

*Hình 8.4. Ứng dụng Order Service expose API để gửi và lấy đơn đặt sách, dùng database PostgreSQL để lưu dữ liệu, và giao tiếp với Book Service để lấy thông tin sách.*

Như bạn đã học ở Chương 3, ta nên bắt đầu theo API first. Order Service sẽ expose REST API để lấy các đơn đặt sách hiện có và gửi đơn mới. Mỗi đơn chỉ liên quan đến một cuốn sách và tối đa năm bản. API được mô tả trong bảng 8.1.

**Bảng 8-1. Đặc tả REST API mà Order Service sẽ expose**

| Endpoint | HTTP method | Request body | Status | Response body | Mô tả |
|---|---|---|---|---|---|
| `/orders` | `POST` | `OrderRequest` | `200` | `Order` | Gửi đơn mới cho một cuốn sách với số lượng cho trước |
| `/orders` | `GET` |  | `200` | `Order[]` | Lấy tất cả đơn |

Giờ đến phần code.

> **Lưu ý**
>
> Nếu bạn chưa làm theo các ví dụ đã hiện thực ở các chương trước, bạn có thể tham khảo repository đi kèm sách và dùng dự án trong thư mục Chapter08/08-begin làm điểm khởi đầu (https://github.com/ThomasVitale/cloud-native-spring-in-action).

#### 8.2.1 Bootstrap ứng dụng reactive với Spring Boot

Bạn có thể khởi tạo dự án Order Service từ Spring Initializr ([https://start.spring.io](https://start.spring.io/)), lưu kết quả vào Git repository `order-service` mới và push lên GitHub. Các tham số khởi tạo được thể hiện ở hình 8.5.

![Hình 8.5. Tham số khởi tạo dự án Order Service từ Spring Initializr](images/08-reactive-spring-resilience-and-scalability/fig-05.png)

*Hình 8.5. Các tham số để khởi tạo dự án Order Service từ Spring Initializr*

> **Mẹo**
>
> Nếu bạn không muốn tự tạo thủ công trên website Spring Initializr, bạn sẽ tìm thấy một lệnh `curl` trong thư mục begin của chương này, có thể chạy trong cửa sổ Terminal để tải file zip. Nó chứa toàn bộ code bạn cần để bắt đầu.

Phần `dependencies` của file build.gradle tự sinh được trình bày ở đây:

```groovy
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter-data-r2dbc'
  implementation 'org.springframework.boot:spring-boot-starter-validation'
  implementation 'org.springframework.boot:spring-boot-starter-webflux'

  runtimeOnly 'org.postgresql:r2dbc-postgresql'

  testImplementation 'org.springframework.boot:spring-boot-starter-test'
  testImplementation 'io.projectreactor:reactor-test'
  testImplementation 'org.testcontainers:junit-jupiter'
  testImplementation 'org.testcontainers:postgresql'
  testImplementation 'org.testcontainers:r2dbc'
}
```

Đây là các dependency chính:

- *Spring Reactive Web* (`org.springframework.boot:spring-boot-starter-webflux`): Cung cấp các library cần thiết để xây dựng ứng dụng web reactive với Spring WebFlux và có Netty làm embedded server mặc định.
- *Spring Data R2DBC* (`org.springframework.boot:spring-boot-starter-data-r2dbc`): Cung cấp các library cần thiết để lưu dữ liệu vào relational database bằng R2DBC dùng Spring Data trong ứng dụng reactive.
- *Validation* (`org.springframework.boot:spring-boot-starter-validation`): Cung cấp các library cần thiết để validate object bằng Java Bean Validation API.
- *PostgreSQL* (`org.postgresql:r2dbc-postgresql`): Cung cấp R2DBC driver cho phép ứng dụng kết nối đến database PostgreSQL theo kiểu reactive.
- *Spring Boot Test* (`org.springframework.boot:spring-boot-starter-test`): Cung cấp nhiều library và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được tự động đưa vào mọi dự án Spring Boot.
- *Reactor Test* (`io.projectreactor:reactor-test`): Cung cấp tiện ích để test ứng dụng reactive dựa trên Project Reactor. Nó được tự động đưa vào mọi dự án Spring Boot reactive.
- *Testcontainers* (`org.testcontainers:junit-jupiter`, `org.testcontainers:postgresql`, `org.testcontainers:r2dbc`): Cung cấp các library cần thiết để test ứng dụng bằng container Docker gọn nhẹ. Cụ thể, nó cung cấp test container cho PostgreSQL hỗ trợ R2DBC driver.

Embedded server mặc định và được khuyến nghị cho ứng dụng reactive trong Spring Boot là Reactor Netty, được xây trên Netty để cung cấp khả năng reactive trong Project Reactor. Bạn có thể cấu hình nó qua property hoặc bằng cách định nghĩa một component `WebServerFactoryCustomizer<NettyReactiveWebServerFactory>`. Ta dùng cách đầu tiên.

Trước hết, đổi tên file application.properties do Spring Initializr sinh ra thành application.yml, và định nghĩa tên ứng dụng bằng property `spring.application.name`. Giống như đã làm với Tomcat, bạn có thể định nghĩa port của server qua property `server.port`, cấu hình graceful shutdown qua `server.shutdown`, và đặt grace period bằng `spring.lifecycle.timeout-per-shutdown-phase`. Dùng các property riêng của Netty, bạn có thể tùy chỉnh thêm hành vi của server. Ví dụ, bạn có thể định nghĩa connection timeout và idle timeout cho Netty bằng property `server.netty .connection-timeout` và `server.netty.idle-timeout`.

**Listing 8.1 Cấu hình Netty server và graceful shutdown**

```yaml
server:
  port: 9002  ❶
  shutdown: graceful  ❷
  netty:
    connection-timeout: 2s  ❸
    idle-timeout: 15s  ❹

spring:
  application:
    name: order-service
  lifecycle:
    timeout-per-shutdown-phase: 15s  ❺
```

❶ Port mà server nhận kết nối

❷ Bật graceful shutdown

❸ Thời gian chờ để thiết lập kết nối TCP với server

❹ Thời gian chờ trước khi đóng kết nối TCP nếu không có dữ liệu truyền qua

❺ Định nghĩa grace period 15 giây

Với phần thiết lập cơ bản này, giờ ta có thể định nghĩa domain entity và việc lưu trữ nó.

#### 8.2.2 Lưu dữ liệu theo kiểu reactive với Spring Data R2DBC

Ở Chương 5, bạn đã biết tương tác giữa ứng dụng Spring Boot và database bao gồm database driver, entity và repository. Các khái niệm bạn học trong bối cảnh Spring Data JDBC cũng áp dụng cho Spring Data R2DBC. Spring Data cung cấp các abstraction và pattern chung, nên việc làm quen với các module khác nhau rất dễ dàng.

Khác biệt chính của Order Service so với Catalog Service là loại database driver. JDBC là driver phổ biến nhất mà ứng dụng Java dùng để giao tiếp với relational database, nhưng nó không hỗ trợ reactive programming. Đã có vài nỗ lực cung cấp khả năng truy cập reactive vào relational database. Một dự án nổi bật và được hỗ trợ rộng rãi là Reactive Relational Database Connectivity (R2DBC) do Pivotal (nay là VMware Tanzu) khởi xướng. R2DBC driver có sẵn cho tất cả database lớn (như PostgreSQL, MariaDB, MySQL, SQL Server và Oracle DB), và có client cho một số dự án, gồm Spring Boot với Spring Data R2DBC và Testcontainers.

Mục này sẽ hướng dẫn bạn định nghĩa domain entity và persistence layer cho Order Service bằng Spring Data R2DBC và PostgreSQL. Hãy bắt đầu.

*CHẠY DATABASE POSTGRESQL CHO ORDER SERVICE*

Trước hết, ta cần một database. Ta sẽ áp dụng cách tiếp cận *database-per-service* để giữ các ứng dụng loosely coupled. Đã quyết định Catalog Service và Order Service mỗi bên có một database, ta có hai lựa chọn cho phần lưu trữ thực tế. Ta có thể dùng cùng một database server cho cả hai database, hoặc hai server khác nhau. Cho tiện, ta sẽ dùng chính PostgreSQL server đã thiết lập ở Chương 5 để chứa cả database `polardb_catalog` do Catalog Service dùng và database mới `polardb_order` do Order Service dùng.

Vào repository `polar-deployment` và tạo thư mục docker/postgresql mới. Sau đó thêm file init.sql mới vào thư mục. Thêm đoạn code sau vào file init.sql; đây là script khởi tạo mà PostgreSQL sẽ chạy trong giai đoạn khởi động.

**Listing 8.2 Khởi tạo PostgreSQL server với hai database**

```sql
CREATE DATABASE polardb_catalog;
CREATE DATABASE polardb_order;
```

Tiếp theo, mở file docker-compose.yml và cập nhật định nghĩa container PostgreSQL để nạp script khởi tạo. Nhớ xóa giá trị của biến môi trường `POSTGRES_DB`, vì giờ ta giao việc tạo database cho script. Trong mã nguồn của sách, xem Chapter08/08-end/polar-deployment/docker để kiểm tra kết quả cuối cùng.

**Listing 8.3 Khởi tạo PostgreSQL server từ script SQL**

```yaml
version: "3.8"
services:
  ...
  polar-postgres:
    image: "postgres:14.4"
    container_name: "polar-postgres"
    ports:
      - 5432:5432
    environment:  ❶
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
    volumes:  ❷
      - ./postgresql/init.sql:/docker-entrypoint-initdb.d/init.sql
```

❶ Không còn định nghĩa giá trị cho POSTGRES_DB nữa.

❷ Mount script SQL khởi tạo vào container dưới dạng volume

Cuối cùng, khởi động một container PostgreSQL mới dựa trên cấu hình mới. Mở cửa sổ Terminal, chuyển đến thư mục nơi bạn định nghĩa file docker-compose.yml và chạy lệnh sau:

```bash
$ docker-compose up -d polar-postgres
```

Trong phần còn lại của chương, tôi giả định bạn đã có database đang chạy.

*KẾT NỐI ĐẾN DATABASE BẰNG R2DBC*

Spring Boot cho phép cấu hình việc tích hợp ứng dụng reactive với relational database qua các property `spring.r2dbc`. Mở file application.yml của dự án Order Service và cấu hình kết nối với PostgreSQL. Connection pooling được bật mặc định, và bạn có thể cấu hình thêm bằng cách định nghĩa connection timeout và kích thước pool, giống như đã làm với JDBC ở Chương 5. Vì đây là ứng dụng reactive, connection pool có lẽ sẽ nhỏ hơn so với khi dùng JDBC. Bạn có thể tinh chỉnh các giá trị sau khi monitor ứng dụng chạy trong điều kiện bình thường.

**Listing 8.4 Cấu hình tích hợp database qua R2DBC**

```yaml
spring:
  r2dbc:
    username: user  ❶
    password: password  ❷
    url: r2dbc:postgresql://localhost:5432/polardb_order  ❸
    pool:
      max-create-connection-time: 2s  ❹
      initial-size: 5  ❺
      max-size: 10  ❻
```

❶ Một user có quyền truy cập database đã cho

❷ Mật khẩu của user đó

❸ R2DBC URL xác định database bạn muốn kết nối

❹ Thời gian tối đa chờ để lấy một kết nối từ pool

❺ Kích thước ban đầu của connection pool

❻ Số kết nối tối đa được giữ trong pool

Giờ bạn đã kết nối ứng dụng Spring Boot reactive với database PostgreSQL qua R2DBC driver, bạn có thể tiếp tục định nghĩa dữ liệu muốn lưu.

*ĐỊNH NGHĨA PERSISTENT ENTITY*

Ứng dụng Order Service cung cấp chức năng gửi và lấy đơn hàng. Đó là *domain entity*. Thêm package `com.polarbookshop.orderservice.order .domain` mới cho business logic, và tạo Java record `Order` để biểu diễn domain entity, giống như cách bạn định nghĩa `Book` trong Catalog Service.

Theo cùng cách tiếp cận đã dùng ở Chương 5, dùng annotation `@Id` để đánh dấu field biểu diễn primary key trong database, và dùng `@Version` để cung cấp số version, điều thiết yếu để xử lý cập nhật đồng thời và dùng optimistic locking. Bạn cũng có thể thêm các field cần thiết để chứa audit metadata bằng annotation `@CreatedDate` và `@LastModifiedDate`.

Chiến lược mặc định để ánh xạ entity sang bảng quan hệ là chuyển tên Java object thành chữ thường. Trong ví dụ này, Spring Data sẽ cố ánh xạ record `Order` sang bảng `order`. Vấn đề là `order` là từ dành riêng trong SQL. Không nên dùng nó làm tên bảng vì sẽ cần xử lý đặc biệt. Bạn có thể khắc phục bằng cách đặt tên bảng là `orders` và cấu hình ánh xạ object-relational qua annotation `@Table` (từ package `org.springframework.data.relational.core.mapping`).

**Listing 8.5 Record `Order` định nghĩa domain entity và persistent entity**

```java
package com.polarbookshop.orderservice.order.domain;

import java.time.Instant;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.annotation.Version;
import org.springframework.data.relational.core.mapping.Table;

@Table("orders")  ❶
public record Order (

  @Id
  Long id,  ❷

  String bookIsbn,
  String bookName,
  Double bookPrice,
  Integer quantity,
  OrderStatus status,

  @CreatedDate
  Instant createdDate,  ❸

  @LastModifiedDate
  Instant lastModifiedDate,  ❹

  @Version
  int version  ❺
){
  public static Order of(
    String bookIsbn, String bookName, Double bookPrice,
    Integer quantity, OrderStatus status
  ) {
    return new Order(
      null, bookIsbn, bookName, bookPrice, quantity, status, null, null, 0
    );
  }
}
```

❶ Cấu hình ánh xạ giữa object “Order” và bảng “orders”

❷ Primary key của entity

❸ Thời điểm entity được tạo

❹ Thời điểm entity được sửa lần cuối

❺ Số version của entity

Đơn hàng có thể trải qua các giai đoạn khác nhau. Nếu cuốn sách được yêu cầu có trong catalog thì đơn được *accepted*. Nếu không, đơn bị *rejected*. Khi đơn đã được chấp nhận, nó có thể được *dispatched*, như bạn sẽ thấy ở Chương 10. Bạn có thể định nghĩa ba status này trong enum `OrderStatus` thuộc package `com.polarbookshop.orderservice.order.domain`.

**Listing 8.6 Enum mô tả các status của đơn hàng**

```java
package com.polarbookshop.orderservice.order.domain;

public enum OrderStatus {
  ACCEPTED,
  REJECTED,
  DISPATCHED
}
```

Chức năng auditing của R2DBC có thể được bật trong một configuration class bằng annotation `@EnableR2dbcAuditing`. Tạo class `DataConfig` trong package `com.polarbookshop.orderservice.config` mới và bật auditing ở đó.

**Listing 8.7 Bật R2DBC auditing bằng cấu hình annotation**

```java
package com.polarbookshop.orderservice.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.r2dbc.config.EnableR2dbcAuditing;

@Configuration  ❶
@EnableR2dbcAuditing  ❷
public class DataConfig {}
```

❶ Đánh dấu một class là nguồn cấu hình Spring

❷ Bật R2DBC auditing cho persistent entity

Sau khi định nghĩa dữ liệu muốn lưu, bạn có thể tìm hiểu cách truy cập nó.

*SỬ DỤNG REACTIVE REPOSITORY*

Spring Data cung cấp abstraction *repository* cho tất cả module trong dự án, gồm cả R2DBC. Khác biệt duy nhất so với những gì bạn làm ở Chương 5 là bạn sẽ dùng một reactive repository.

Trong package `com.polarbookshop.orderservice.order.domain`, tạo interface `OrderRepository` mới và cho nó extend `ReactiveCrudRepository`, chỉ định kiểu dữ liệu được xử lý (`Order`) và kiểu dữ liệu của field có annotation `@Id` (`Long`).

**Listing 8.8 Repository interface để truy cập đơn hàng**

```java
package com.polarbookshop.orderservice.order.domain;

import org.springframework.data.repository.reactive.ReactiveCrudRepository;

public interface OrderRepository
  extends ReactiveCrudRepository<Order,Long> {}  ❶
```

❶ Extend một reactive repository cung cấp các thao tác CRUD, chỉ định kiểu entity được quản lý (Order) và kiểu primary key của nó (Long)

Các thao tác CRUD do `ReactiveCrudRepository` cung cấp là đủ cho các use case của ứng dụng Order Service, nên bạn không cần thêm method tùy chỉnh nào. Tuy nhiên, ta vẫn còn thiếu bảng `orders` trong database. Hãy định nghĩa nó bằng Flyway.

*QUẢN LÝ DATABASE SCHEMA BẰNG FLYWAY*

Spring Data R2DBC hỗ trợ khởi tạo data source qua file schema.sql và data.sql, giống Spring Data JDBC. Như bạn đã biết ở Chương 5, chức năng đó tiện cho demo và thử nghiệm, nhưng với production thì nên quản lý schema một cách tường minh.

Với Catalog Service, ta đã dùng Flyway để tạo và phát triển database schema. Ta có thể làm tương tự cho Order Service. Tuy nhiên, Flyway chưa hỗ trợ R2DBC, nên ta cần cung cấp một JDBC driver để giao tiếp với database. Các tác vụ migration của Flyway chỉ chạy khi ứng dụng khởi động và trên một thread duy nhất, nên dùng cách giao tiếp không reactive cho riêng trường hợp này không ảnh hưởng đến scalability và hiệu quả tổng thể của ứng dụng.

Trong file build.gradle của dự án Order Service, thêm các dependency mới cho Flyway, PostgreSQL JDBC driver và Spring JDBC. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 8.9 Thêm dependency cho Flyway và JDBC vào Order Service**

```groovy
dependencies {
  ...
  runtimeOnly 'org.flywaydb:flyway-core'  ❶
  runtimeOnly 'org.postgresql:postgresql'  ❷
  runtimeOnly 'org.springframework:spring-jdbc'  ❸
}
```

❶ Cung cấp chức năng quản lý version cho database thông qua migration

❷ Cung cấp JDBC driver cho phép ứng dụng kết nối đến database PostgreSQL

❸ Cung cấp phần tích hợp Spring với JDBC API. Nó thuộc Spring Framework, đừng nhầm với Spring Data JDBC.

Sau đó, bạn có thể viết script SQL tạo bảng `orders` trong file V1__Initial_ schema.sql dưới src/main/resources/db/migration. Đảm bảo bạn gõ hai dấu gạch dưới sau số version.

**Listing 8.10 Flyway migration script khởi tạo schema**

```sql
CREATE TABLE orders (  ❶
  id                  BIGSERIAL PRIMARY KEY NOT NULL,  ❷
  book_isbn           varchar(255) NOT NULL,
  book_name           varchar(255),
  book_price          float8,
  quantity            int NOT NULL,
  status              varchar(255) NOT NULL,
  created_date        timestamp NOT NULL,
  last_modified_date  timestamp NOT NULL,
  version             integer NOT NULL
);
```

❶ Định nghĩa bảng orders

❷ Khai báo field id là primary key

Cuối cùng, mở file application.yml và cấu hình Flyway dùng cùng database được quản lý bởi Spring Data R2DBC nhưng qua JDBC driver.

**Listing 8.11 Cấu hình tích hợp Flyway qua JDBC**

```yaml
spring:
  r2dbc:
    username: user
    password: password
    url: r2dbc:postgresql://localhost:5432/polardb_order
    pool:
      max-create-connection-time: 2s
      initial-size: 5
      max-size: 10
  flyway:
    user: ${spring.r2dbc.username}  ❶
    password: ${spring.r2dbc.password}  ❷
    url: jdbc:postgresql://localhost:5432/polardb_order  ❸
```

❶ Lấy giá trị từ username đã cấu hình cho R2DBC

❷ Lấy giá trị từ password đã cấu hình cho R2DBC

❸ Cùng database đã cấu hình cho R2DBC nhưng dùng JDBC driver

Như bạn có lẽ đã nhận thấy, việc định nghĩa domain object và thêm persistence layer trong ứng dụng reactive tương tự như với ứng dụng imperative. Khác biệt chính bạn gặp trong phần này là dùng R2DBC driver thay cho JDBC và có cấu hình Flyway riêng (ít nhất cho đến khi dự án Flyway bổ sung hỗ trợ R2DBC: https://github.com/flyway/flyway/issues/2502).

Ở mục tiếp theo, bạn sẽ học cách dùng `Mono` và `Flux` trong business logic.

#### 8.2.3 Hiện thực business logic với reactive stream

Spring reactive stack giúp việc xây dựng ứng dụng asynchronous, non-blocking trở nên dễ dàng. Ở mục trước, ta dùng Spring Data R2DBC mà không phải xử lý bất kỳ mối quan tâm reactive nào bên dưới. Điều đó nhìn chung đúng với mọi module reactive trong Spring. Là lập trình viên, bạn có thể dựa vào một cách tiếp cận quen thuộc, đơn giản và năng suất để xây dựng ứng dụng reactive trong khi framework lo toàn bộ phần việc nặng.

Mặc định, Spring WebFlux giả định mọi thứ đều reactive. Giả định này nghĩa là bạn được kỳ vọng tương tác với framework bằng cách trao đổi các object `Publisher<T>` như `Mono<T>` và `Flux<T>`. Ví dụ, `OrderRepository` ta tạo trước đó sẽ cung cấp đơn hàng dưới dạng object `Mono<Order>` và `Flux<Order>` thay vì trả về `Optional<Order>` và `Collection<Order>` như trong bối cảnh không reactive. Hãy xem thực tế.

Trong package `com.polarbookshop.orderservice.order.domain`, tạo class `OrderService` mới. Để bắt đầu, hãy hiện thực logic đọc đơn hàng qua repository. Khi có nhiều đơn, bạn có thể dùng object `Flux<Order>`, biểu diễn một chuỗi asynchronous gồm không hoặc nhiều đơn.

**Listing 8.12 Lấy đơn hàng qua reactive stream**

```java
package com.polarbookshop.orderservice.order.domain;

import reactor.core.publisher.Flux;
import org.springframework.stereotype.Service;

@Service  ❶
public class OrderService {
  private final OrderRepository orderRepository;
  public OrderService(OrderRepository orderRepository) {
    this.orderRepository = orderRepository;
  }
  public Flux<Order> getAllOrders() {  ❷
    return orderRepository.findAll();
  }
}
```

❶ Stereotype annotation đánh dấu một class là service do Spring quản lý

❷ Flux được dùng để publish nhiều đơn hàng (0..N)

Tiếp theo, ta cần một method để gửi đơn. Cho đến khi có tích hợp với Catalog Service, ta luôn có thể mặc định từ chối các đơn được gửi. `OrderRepository` expose method `save()` do `ReactiveCrudRepository` cung cấp. Bạn có thể xây dựng một reactive stream để chuyển một object kiểu `Mono<Order>` cho `OrderRepository`, nơi sẽ lưu đơn vào database.

Với một ISBN định danh cuốn sách và số bản cần đặt, bạn có thể dựng object `Mono` bằng `Mono.just()` giống như cách dựng Java `Stream` bằng `Stream.of()`. Khác biệt nằm ở hành vi reactive.

Bạn có thể dùng object `Mono` để bắt đầu một reactive stream rồi dựa vào operator `flatMap()` để chuyển dữ liệu cho `OrderRepository`. Thêm đoạn code sau vào class `OrderService` và hoàn tất phần hiện thực business logic.

**Listing 8.13 Lưu các đơn bị từ chối khi nhận yêu cầu đặt hàng**

```java
...
public Mono<Order> submitOrder(String isbn, int quantity) {
  return Mono.just(buildRejectedOrder(isbn, quantity))  ❶
    .flatMap(orderRepository::save);  ❷
}

public static Order buildRejectedOrder(
  String bookIsbn, int quantity
) {  ❸
  return Order.of(bookIsbn, null, null, quantity, OrderStatus.REJECTED);
}
...
```

❶ Tạo một “Mono” từ object “Order”

❷ Lưu vào database object Order được bước trước của reactive stream tạo ra một cách asynchronous

❸ Khi đơn bị từ chối, ta chỉ chỉ định ISBN, số lượng và status. Spring Data lo việc thêm identifier, version và audit metadata.

> **`map` so với `flatMap`**
>
> Khi dùng Reactor, việc chọn giữa operator `map()` và `flatMap()` thường gây nhầm lẫn. Cả hai operator đều trả về reactive stream (`Mono<T>` hoặc `Flux<T>`), nhưng trong khi `map()` ánh xạ giữa hai kiểu Java thông thường, `flatMap()` ánh xạ từ một kiểu Java sang một reactive stream khác.
>
> Trong listing 8.13, ta ánh xạ từ object kiểu `Order` sang `Mono<Order>` (do `OrderRepository` trả về). Vì operator `map()` kỳ vọng kiểu đích không phải reactive stream, nó vẫn sẽ bọc kết quả vào một stream và trả về object `Mono<Mono<Order>>`. Ngược lại, operator `flatMap()` kỳ vọng kiểu đích là reactive stream, nên nó biết cách xử lý publisher do `OrderRepository` tạo ra và trả về đúng object `Mono<Order>`.

Ở mục tiếp theo, bạn sẽ hoàn tất hiện thực cơ bản của Order Service bằng cách expose API để lấy và gửi đơn hàng.

#### 8.2.4 Expose REST API với Spring WebFlux

Có hai lựa chọn để định nghĩa RESTful endpoint trong ứng dụng Spring WebFlux: class `@RestController` hoặc functional bean (router function). Với ứng dụng Order Service, ta dùng lựa chọn đầu. Khác với những gì ta làm ở Chương 3, các method handler sẽ trả về reactive object.

Với endpoint `GET`, ta có thể dùng domain entity `Order` đã định nghĩa trước đó và trả về object `Flux<Order>`. Khi gửi đơn, người dùng phải cung cấp ISBN của cuốn sách mong muốn và số bản muốn mua. Ta có thể mô hình hóa thông tin đó trong record `OrderRequest` đóng vai trò data transfer object (DTO). Validate input cũng là thực hành tốt, như bạn đã học ở Chương 3.

Tạo package `com.polarbookshop.orderservice.order.web` mới, và định nghĩa record `OrderRequest` để chứa thông tin đơn được gửi.

**Listing 8.14 DTO class `OrderRequest` với các ràng buộc validation**

```java
package com.polarbookshop.orderservice.order.web;

import javax.validation.constraints.*;

public record OrderRequest (

  @NotBlank(message = "The book ISBN must be defined.")
  String isbn,  ❶

  @NotNull(message = "The book quantity must be defined.")
  @Min(value = 1, message = "You must order at least 1 item.")
  @Max(value = 5, message = "You cannot order more than 5 items.")
  Integer quantity  ❷
){}
```

❶ Không được null và phải chứa ít nhất một ký tự không phải khoảng trắng

❷ Không được null và phải có giá trị từ 1 đến 5

Trong cùng package, tạo class `OrderController` để định nghĩa hai RESTful endpoint được ứng dụng Order Service expose. Vì bạn đã định nghĩa ràng buộc validation cho object `OrderRequest`, bạn cũng cần dùng annotation `@Valid` quen thuộc để kích hoạt validation khi method được gọi.

**Listing 8.15 Định nghĩa handler xử lý REST request**

```java
package com.polarbookshop.orderservice.order.web;

import javax.validation.Valid;
import com.polarbookshop.orderservice.order.domain.Order;
import com.polarbookshop.orderservice.order.domain.OrderService;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import org.springframework.web.bind.annotation.*;

@RestController  ❶
@RequestMapping("orders")  ❷
public class OrderController {
  private final OrderService orderService;
  public OrderController(OrderService orderService) {
    this.orderService = orderService;
  }

  @GetMapping
  public Flux<Order> getAllOrders() {  ❸
    return orderService.getAllOrders();
  }

  @PostMapping
  public Mono<Order> submitOrder(
    @RequestBody @Valid OrderRequest orderRequest  ❹
  ) {
    return orderService.submitOrder(
     orderRequest.isbn(), orderRequest.quantity()
    );
  }
}
```

❶ Stereotype annotation đánh dấu class là một Spring component và là nguồn handler cho REST endpoint

❷ Xác định URI ánh xạ path gốc mà class cung cấp handler (/orders)

❸ Flux được dùng để publish nhiều đơn hàng (0..N).

❹ Nhận một object OrderRequest, được validate và dùng để tạo đơn. Đơn đã tạo được trả về dưới dạng Mono.

REST controller này hoàn tất hiện thực cơ bản của ứng dụng Order Service. Hãy xem nó hoạt động. Trước tiên, đảm bảo container PostgreSQL bạn tạo trước đó vẫn đang chạy. Sau đó mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Order Service và chạy ứng dụng:

```bash
$ ./gradlew bootRun
```

Bạn có thể thử API bằng cách gửi một đơn. Ứng dụng sẽ lưu đơn ở trạng thái rejected và trả về phản hồi `200` cho client:

```text
$ http POST :9002/orders isbn=1234567890 quantity=3

HTTP/1.1 200 OK
{
  "bookIsbn": "1234567890",
  "bookName": null,
  "bookPrice": null,
  "createdDate": "2022-06-06T09:40:58.374348Z",
  "id": 1,
  "lastModifiedDate": "2022-06-06T09:40:58.374348Z",
  "quantity": 3,
  "status": "REJECTED",
  "version": 1
}
```

Để việc gửi đơn có thể thành công, ta cần cho Order Service gọi Catalog Service để kiểm tra sách còn hàng và lấy thông tin cần thiết để xử lý đơn. Đó là trọng tâm của mục tiếp theo. Trước khi tiếp tục, hãy dừng ứng dụng bằng Ctrl-C.

### 8.3 Reactive client với Spring WebClient

Trong hệ thống cloud native, các ứng dụng có thể tương tác theo nhiều cách. Mục này tập trung vào các tương tác request/response qua HTTP mà bạn sẽ thiết lập giữa Order Service và Catalog Service. Trong kiểu tương tác này, client gửi request kỳ vọng nhận được phản hồi. Trong ứng dụng imperative, điều đó có nghĩa là một thread block cho đến khi phản hồi được trả về. Còn trong ứng dụng reactive, ta có thể dùng tài nguyên hiệu quả hơn để không thread nào phải chờ phản hồi, giải phóng tài nguyên cho việc xử lý khác.

Spring Framework đi kèm hai client thực hiện HTTP request: `RestTemplate` và `WebClient`. `RestTemplate` là REST client nguyên bản của Spring, cho phép tương tác HTTP request/response blocking dựa trên API kiểu template method. Từ Spring Framework 5.0, nó ở chế độ bảo trì và trên thực tế đã bị deprecated. Nó vẫn được dùng rộng rãi, nhưng sẽ không có thêm chức năng mới trong các bản phát hành tương lai.

`WebClient` là lựa chọn hiện đại thay thế `RestTemplate`. Nó cung cấp cả I/O blocking và non-blocking, là ứng viên hoàn hảo cho cả ứng dụng imperative lẫn reactive. Nó có thể được vận hành qua fluent API kiểu functional, cho phép cấu hình mọi khía cạnh của tương tác HTTP.

Mục này sẽ dạy bạn cách dùng `WebClient` để thiết lập tương tác request/response non-blocking. Tôi cũng sẽ giải thích cách làm ứng dụng resilient hơn bằng việc áp dụng các pattern như timeout, retry và failover dùng các Reactor operator `timeout()`, `retryWhen()` và `onError()`.

#### 8.3.1 Giao tiếp service-to-service trong Spring

Theo phương pháp luận 15-Factor, mọi backing service nên được gắn vào ứng dụng qua resource binding. Với database, bạn đã dựa vào các configuration property do Spring Boot cung cấp để chỉ định credential và URL. Khi backing service là một ứng dụng khác, bạn cần cung cấp URL của nó theo cách tương tự. Theo nguyên tắc externalized configuration, URL phải cấu hình được, không hardcode. Trong Spring, bạn có thể đạt được điều đó qua bean `@ConfigurationProperties`, như đã học ở Chương 4.

Trong dự án Order Service, thêm record `ClientProperties` vào package `com.polarbookshop.orderservice.config`. Ở đó, định nghĩa property tùy chỉnh `polar.catalog-service-uri` để cấu hình URI gọi Catalog Service.

**Listing 8.16 Định nghĩa property tùy chỉnh cho URI của Catalog Service**

```java
package com.polarbookshop.orderservice.config;

import java.net.URI;
import javax.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "polar")  ❶
public record ClientProperties(

  @NotNull
  URI catalogServiceUri  ❷
){}
```

❶ Prefix cho các property tùy chỉnh

❷ Property để chỉ định URI của Catalog Service. Nó không được null.

> **Lưu ý**
>
> Để IDE hỗ trợ autocomplete và kiểm tra kiểu, bạn cần thêm dependency `org.springframework.boot:spring-boot-configuration-processor` với scope `annotationProcessor` vào file build .gradle, như đã làm ở Chương 4. Bạn có thể tham khảo file Chapter08/08-end/order-service/build.gradle trong repository code đi kèm sách để kiểm tra kết quả cuối cùng ([https://github.com/ThomasVitale/cloud-native -spring-in-action](https://github.com/ThomasVitale/cloud-native-spring-in-action)).

Sau đó, bật các configuration property tùy chỉnh trong class `OrderServiceApplication` bằng annotation `@ConfigurationPropertiesScan`.

**Listing 8.17 Bật configuration property tùy chỉnh**

```java
package com.polarbookshop.orderservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan  ❶
public class OrderServiceApplication {
  public static void main(String[] args) {
    SpringApplication.run(OrderServiceApplication.class, args);
  }
}
```

❶ Nạp các configuration data bean vào Spring context

Cuối cùng, thêm giá trị cho property mới vào file application.yml. Làm mặc định, bạn có thể dùng URI của instance Catalog Service đang chạy trên môi trường cục bộ.

**Listing 8.18 Cấu hình URI cho Catalog Service (application.yml)**

```yaml
...
polar:
  catalog-service-uri: "http://localhost:9001"
```

> **Lưu ý**
>
> Khi deploy hệ thống bằng Docker Compose hoặc Kubernetes, bạn có thể ghi đè giá trị property qua biến môi trường, tận dụng tính năng service discovery của hai platform này.

Ở mục tiếp theo, bạn sẽ dùng giá trị được cấu hình qua property này để gọi Catalog Service từ Order Service.

#### 8.3.2 Hiểu cách trao đổi dữ liệu

Mỗi khi người dùng gửi đơn cho một cuốn sách cụ thể, Order Service cần gọi Catalog Service để kiểm tra sách được yêu cầu còn hàng không và lấy thông tin chi tiết, như tiêu đề, tác giả và giá. Tương tác này (HTTP request/response) được minh họa ở hình 8.6.

![Hình 8.6. Order Service gọi Catalog Service qua HTTP khi có đơn mới](images/08-reactive-spring-resilience-and-scalability/fig-06.png)

*Hình 8.6. Khi một đơn được gửi, Order Service gọi Catalog Service qua HTTP để kiểm tra sách còn hàng và lấy thông tin chi tiết.*

Mỗi yêu cầu đặt hàng được gửi cho một ISBN cụ thể. Order Service cần biết ISBN, tiêu đề, tác giả và giá của sách để xử lý đơn đúng. Hiện tại, Catalog Service expose endpoint `/books/{bookIsbn}` trả về tất cả thông tin có về một cuốn sách. Trong tình huống thực tế, bạn có thể expose một endpoint khác trả về object chỉ chứa thông tin cần thiết (một DTO). Cho mục đích của ví dụ này, ta sẽ tái sử dụng endpoint hiện có, vì trọng tâm lúc này là xây dựng reactive client.

Đã xác định được endpoint cần gọi, bạn nên mô hình hóa việc trao đổi giữa hai ứng dụng thế nào? Bạn vừa đến một ngã rẽ:

- *Tạo shared library*: Một lựa chọn là tạo shared library chứa các class được cả hai ứng dụng dùng, và import nó làm dependency vào cả hai dự án. Theo phương pháp luận 15-factor, library như vậy sẽ được theo dõi trong codebase riêng. Làm vậy đảm bảo model mà hai ứng dụng dùng nhất quán và không bao giờ lệch nhau. Tuy nhiên, nó đồng nghĩa với việc thêm implementation coupling.
- *Nhân bản class*: Lựa chọn khác là sao chép class vào ứng dụng upstream. Làm vậy, bạn không có implementation coupling, nhưng phải lo việc phát triển model được sao chép khi model gốc thay đổi ở ứng dụng downstream. Có một vài kỹ thuật như consumer-driven contract có thể phát hiện, qua test tự động, khi API được gọi thay đổi. Ngoài việc kiểm tra data model, các test đó còn kiểm chứng các khía cạnh khác của API được expose, như HTTP method, response status, header, biến, v.v. Tôi sẽ không bàn chủ đề này ở đây, nhưng nếu quan tâm, bạn nên xem dự án Spring Cloud Contract (https:// spring.io/projects/spring-cloud-contract).

Cả hai đều là lựa chọn khả thi. Áp dụng chiến lược nào tùy thuộc vào yêu cầu dự án và cơ cấu tổ chức của bạn. Với dự án Polar Bookshop, ta sẽ dùng lựa chọn thứ hai.

Trong package `com.polarbookshop.orderservice.book` mới, tạo record `Book` làm DTO, và chỉ đưa vào các field được logic xử lý đơn sử dụng. Như tôi đã chỉ ra trước đó, trong tình huống thực tế tôi sẽ expose một endpoint mới trong Catalog Service, trả về object sách theo DTO này. Cho đơn giản, ta dùng endpoint `/books/{bookIsbn}` hiện có, nên mọi thông tin không ánh xạ tới field nào trong class này sẽ bị bỏ khi deserialize JSON nhận được thành Java object. Đảm bảo các field bạn định nghĩa có cùng tên như trong object `Book` ở Catalog Service, nếu không việc parse sẽ thất bại. Đó là điều consumer-driven contract test có thể tự động kiểm chứng cho bạn.

**Listing 8.19 Record `Book` là DTO lưu thông tin sách**

```java
package com.polarbookshop.orderservice.book;

public record Book(
  String isbn,
  String title,
  String author,
  Double price
){}
```

Giờ bạn đã có DTO trong Order Service sẵn sàng chứa thông tin sách, hãy xem cách lấy nó từ Catalog Service.

#### 8.3.3 Hiện thực REST client với WebClient

Lựa chọn hiện đại và reactive cho REST client trong Spring là `WebClient`. Framework cung cấp một số cách khởi tạo object `WebClient`; trong ví dụ này ta dùng `WebClient.Builder`. Xem tài liệu chính thức để tìm hiểu các lựa chọn khác (https://spring.io/projects/spring-framework).

Trong package `com.polarbookshop.orderservice.config`, tạo class `ClientConfig` để cấu hình bean `WebClient` với base URL do `ClientProperties` cung cấp.

**Listing 8.20 Cấu hình bean `WebClient` để gọi Catalog Service**

```java
package com.polarbookshop.orderservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.WebClient;

@Configuration
public class ClientConfig {

  @Bean
  WebClient webClient(
    ClientProperties clientProperties,
    WebClient.Builder webClientBuilder  ❶
  ) {
    return webClientBuilder  ❷
      .baseUrl(clientProperties.catalogServiceUri().toString())
      .build();
  }
}
```

❶ Một object được Spring Boot auto-configure để build các bean WebClient

❷ Cấu hình base URL của WebClient thành URL Catalog Service được định nghĩa là property tùy chỉnh

> **Cảnh báo**
>
> Nếu bạn dùng IntelliJ IDEA, bạn có thể thấy cảnh báo rằng `WebClient .Builder` không thể autowire. Đừng lo. Đó là false positive. Bạn có thể tắt cảnh báo bằng cách gắn annotation `@SuppressWarnings("SpringJavaInjectionPointsAutowiringInspection")` lên field.

Tiếp theo, tạo class `BookClient` trong package `com.polarbookshop.orderservice.book`. Đó là nơi bạn sẽ dùng bean `WebClient` để gửi các lời gọi HTTP đến endpoint `GET /books/{bookIsbn}` do Catalog Service expose, thông qua fluent API của nó. `WebClient` cuối cùng sẽ trả về object `Book` được bọc trong một publisher `Mono`.

**Listing 8.21 Định nghĩa reactive REST client bằng `WebClient`**

```java
package com.polarbookshop.orderservice.book;

import reactor.core.publisher.Mono;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
public class BookClient {
  private static final String BOOKS_ROOT_API = "/books/";
  private final WebClient webClient;

  public BookClient(WebClient webClient) {
    this.webClient = webClient;  ❶
  }

  public Mono<Book> getBookByIsbn(String isbn) {
    return webClient
      .get()  ❷
      .uri(BOOKS_ROOT_API + isbn)  ❸
      .retrieve()  ❹
      .bodyToMono(Book.class);  ❺
  }
}
```

❶ Một bean WebClient được cấu hình như trước đó

❷ Request dùng method GET.

❸ URI đích của request là /books/{isbn}.

❹ Gửi request và lấy phản hồi

❺ Trả về object nhận được dưới dạng Mono<Book>

`WebClient` là một HTTP client reactive. Bạn vừa thấy nó có thể trả dữ liệu dưới dạng reactive publisher. Cụ thể, kết quả của việc gọi Catalog Service để lấy thông tin một cuốn sách là object `Mono<Book>`. Hãy xem cách đưa nó vào logic xử lý đơn được hiện thực trong `OrderService`.

Method `submitOrder()` trong class `OrderService` hiện luôn từ chối đơn. Nhưng sẽ không lâu nữa. Giờ bạn có thể autowire một instance `BookClient` và dùng `WebClient` bên dưới để bắt đầu một reactive stream xử lý thông tin sách và tạo đơn. Operator `map()` cho phép ánh xạ một `Book` thành một `Order` được chấp nhận. Nếu `BookClient` trả về kết quả rỗng, bạn có thể định nghĩa một `Order` bị từ chối bằng operator `defaultIfEmpty()`. Cuối cùng, stream kết thúc bằng việc gọi `OrderRepository` để lưu đơn (dù được chấp nhận hay bị từ chối).

**Listing 8.22 Gọi `BookClient` để lấy thông tin sách khi đặt hàng**

```java
package com.polarbookshop.orderservice.order.domain;

import com.polarbookshop.orderservice.book.Book;
import com.polarbookshop.orderservice.book.BookClient;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import org.springframework.stereotype.Service;

@Service
public class OrderService {
  private final BookClient bookClient;
  private final OrderRepository orderRepository;

  public OrderService(
   BookClient bookClient, OrderRepository orderRepository
  ) {
    this.bookClient = bookClient;
    this.orderRepository = orderRepository;
  }

  ...

  public Mono<Order> submitOrder(String isbn, int quantity) {
    return bookClient.getBookByIsbn(isbn)                               ❶
      .map(book -> buildAcceptedOrder(book, quantity))                  ❷
      .defaultIfEmpty(                                                  ❸
        buildRejectedOrder(isbn, quantity)
      )
      .flatMap(orderRepository::save);                                  ❹
  }

  public static Order buildAcceptedOrder(Book book, int quantity) {
    return Order.of(book.isbn(), book.title() + " - " + book.author(),
      book.price(), quantity, OrderStatus.ACCEPTED);                    ❺
  }

  public static Order buildRejectedOrder(String bookIsbn, int quantity) {
    return Order.of(bookIsbn, null, null, quantity, OrderStatus.REJECTED);
  }
}
```

❶ Gọi Catalog Service để kiểm tra sách còn hàng

❷ Nếu sách còn hàng thì chấp nhận đơn.

❸ Nếu sách không còn hàng thì từ chối đơn.

❹ Lưu đơn (dù được chấp nhận hay bị từ chối)

❺ Khi đơn được chấp nhận, ta chỉ định ISBN, tên sách (tiêu đề + tác giả), số lượng và status. Spring Data lo việc thêm identifier, version và audit metadata.

Hãy thử. Trước tiên, đảm bảo container PostgreSQL đang chạy bằng cách thực thi lệnh sau từ thư mục chứa cấu hình Docker Compose (polar-deployment/docker):

```bash
$ docker-compose up -d polar-postgres
```

Sau đó build và chạy cả Catalog Service lẫn Order Service (`./gradlew bootRun`).

> **Cảnh báo**
>
> Nếu bạn dùng máy tính Apple Silicon, log ứng dụng của Order Service có thể có một số cảnh báo liên quan đến phân giải DNS trong Netty. Trong trường hợp cụ thể này, ứng dụng vẫn hoạt động đúng. Nếu gặp vấn đề, bạn có thể thêm dependency sau vào dự án Order Service dạng `runtimeOnly` để khắc phục: `io.netty:netty-resolver-dns-native-macos:4.1.79.Final:osx-aarch_64`.

Cuối cùng, gửi đơn cho một trong các sách được tạo trong Catalog Service lúc khởi động. Nếu sách tồn tại, đơn sẽ được chấp nhận:

```text
$ http POST :9002/orders isbn=1234567891 quantity=3

HTTP/1.1 200 OK
{
  "bookIsbn": "1234567891",
  "bookName": "Northern Lights - Lyra Silverstar",
  "bookPrice": 9.9,
  "createdDate": "2022-06-06T09:59:32.961420Z",
  "id": 2,
  "lastModifiedDate": "2022-06-06T09:59:32.961420Z",
  "quantity": 3,
  "status": "ACCEPTED",
  "version": 1
}
```

Khi đã kiểm chứng xong tương tác, dừng các ứng dụng bằng Ctrl-C và container bằng `docker-compose down`.

Đến đây là xong phần hiện thực logic tạo đơn. Nếu sách có trong catalog, đơn được chấp nhận. Nếu nhận kết quả rỗng, đơn bị từ chối. Nhưng nếu Catalog Service trả lời quá lâu thì sao? Nếu nó tạm thời không sẵn sàng và không xử lý được request mới thì sao? Nếu nó trả về lỗi thì sao? Mục sau sẽ trả lời và xử lý tất cả những câu hỏi này.

### 8.4 Ứng dụng resilient với Reactive Spring

Resilience là việc giữ cho hệ thống sẵn sàng và cung cấp dịch vụ ngay cả khi sự cố xảy ra. Vì sự cố sẽ xảy ra và không có cách nào ngăn hết được, việc thiết kế ứng dụng fault-tolerant là rất quan trọng. Mục tiêu là giữ hệ thống sẵn sàng mà người dùng không nhận ra sự cố nào. Trong trường hợp xấu nhất, hệ thống có thể bị giảm chức năng (*graceful degradation*), nhưng vẫn phải sẵn sàng.

Điểm then chốt để đạt resilience (hay fault-tolerance) là giữ thành phần lỗi bị cô lập cho đến khi lỗi được sửa. Làm vậy, bạn sẽ ngăn được điều Michael T. Nygard gọi là *crack propagation* (vết nứt lan truyền). Hãy nghĩ về Polar Bookshop. Nếu Catalog Service rơi vào trạng thái lỗi và không phản hồi, bạn không muốn Order Service cũng bị ảnh hưởng. Các integration point giữa các application service nên được bảo vệ cẩn thận và làm cho resilient trước sự cố ảnh hưởng đến bên kia.

Có một số pattern để xây dựng ứng dụng resilient. Trong hệ sinh thái Java, một library phổ biến để hiện thực các pattern đó là Hystrix do Netflix phát triển, nhưng từ 2018 nó đã vào chế độ bảo trì và không còn được phát triển tiếp. Resilience4J trở nên rất phổ biến, lấp khoảng trống Hystrix để lại. Project Reactor, nền tảng của Reactive Spring stack, cũng cung cấp một số tính năng hữu ích cho resilience.

Trong mục này, bạn sẽ làm integration point giữa Order Service và Catalog Service robust hơn, dùng Reactive Spring để cấu hình timeout, retry và fallback. Ở chương sau, bạn sẽ tìm hiểu thêm về việc xây dựng ứng dụng resilient với Resilience4J và Spring Cloud Circuit Breaker.

#### 8.4.1 Timeout

Mỗi khi ứng dụng gọi một remote service, bạn không biết liệu và khi nào sẽ nhận được phản hồi. Timeout (còn gọi là *time limiter*) là công cụ đơn giản mà hiệu quả để giữ ứng dụng responsive trong trường hợp không nhận được phản hồi trong khoảng thời gian hợp lý.

Có hai lý do chính để thiết lập timeout:

- Nếu không giới hạn thời gian client chờ, bạn có nguy cơ tài nguyên tính toán bị block quá lâu (với ứng dụng imperative). Trong trường hợp xấu nhất, ứng dụng hoàn toàn không phản hồi vì tất cả thread đều bị block, chờ phản hồi từ remote service, và không còn thread nào để xử lý request mới.
- Nếu không thể đáp ứng Service Level Agreement (SLA), không có lý do gì để tiếp tục chờ câu trả lời. Nên cho request thất bại thì hơn.

Đây là một số ví dụ về timeout:

- *Connection timeout*: Giới hạn thời gian để thiết lập kênh giao tiếp với tài nguyên từ xa. Trước đó bạn đã cấu hình property `server.netty.connection-timeout` để giới hạn thời gian Netty chờ thiết lập kết nối TCP.
- *Connection pool timeout*: Giới hạn thời gian để client lấy được kết nối từ pool. Ở Chương 5, bạn đã cấu hình timeout cho Hikari connection pool qua property `spring.datasource.hikari.connection-timeout`.
- *Read timeout*: Giới hạn thời gian đọc từ tài nguyên từ xa sau khi đã thiết lập kết nối ban đầu. Ở các mục sau, bạn sẽ định nghĩa read timeout cho lời gọi đến Catalog Service do class `BookClient` thực hiện.

Trong mục này, bạn sẽ định nghĩa timeout cho `BookClient` sao cho khi hết hạn, ứng dụng Order Service ném exception. Bạn cũng có thể chỉ định failover thay vì ném exception tới người dùng. Hình 8.7 mô tả chi tiết tương tác request/response diễn ra thế nào khi có timeout và failover.

![Hình 8.7. Hành vi của timeout và fallback khi gọi remote service](images/08-reactive-spring-resilience-and-scalability/fig-07.png)

*Hình 8.7. Khi nhận được phản hồi từ remote service trong giới hạn thời gian, request thành công. Nếu timeout hết hạn mà không nhận được phản hồi thì hành vi fallback được thực thi, nếu có. Nếu không, một exception được ném ra.*

*ĐỊNH NGHĨA TIMEOUT CHO WEBCLIENT*

Project Reactor cung cấp operator `timeout()` để định nghĩa giới hạn thời gian hoàn thành một thao tác. Bạn có thể nối nó vào kết quả lời gọi `WebClient` để tiếp tục reactive stream. Cập nhật method `getBookByIsbn()` trong class `BookClient` như sau để định nghĩa timeout 3 giây.

**Listing 8.23 Định nghĩa timeout cho tương tác HTTP**

```java
...
public Mono<Book> getBookByIsbn(String isbn) {
  return webClient
    .get()
    .uri(BOOKS_ROOT_API + isbn)
    .retrieve()
    .bodyToMono(Book.class)
    .timeout(Duration.ofSeconds(3));  ❶
}
...
```

❶ Đặt timeout 3 giây cho request GET

Thay vì ném exception khi timeout hết hạn, bạn có thể cung cấp hành vi fallback. Vì Order Service không thể chấp nhận đơn nếu chưa xác minh sách còn hàng, bạn có thể cân nhắc trả về kết quả rỗng để đơn bị từ chối. Bạn có thể định nghĩa một kết quả rỗng reactive bằng `Mono.empty()`. Cập nhật method `getBookByIsbn()` trong class `BookClient` như sau.

**Listing 8.24 Định nghĩa timeout và fallback cho tương tác HTTP**

```java
...
public Mono<Book> getBookByIsbn(String isbn) {
  return webClient
    .get()
    .uri(BOOKS_ROOT_API + isbn)
    .retrieve()
    .bodyToMono(Book.class)
    .timeout(Duration.ofSeconds(3), Mono.empty())  ❶
}
...
```

❶ Fallback trả về một object Mono rỗng.

> **Lưu ý**
>
> Trong kịch bản production thực tế, bạn có thể muốn đưa cấu hình timeout ra ngoài bằng cách thêm field mới vào `ClientProperties`. Như vậy, bạn có thể đổi giá trị tùy môi trường mà không cần build lại ứng dụng. Cũng rất cần monitor mọi timeout và tinh chỉnh giá trị nếu cần.

*HIỂU CÁCH DÙNG TIMEOUT HIỆU QUẢ*

Timeout cải thiện resilience của ứng dụng và tuân theo nguyên tắc fail fast. Nhưng đặt giá trị tốt cho timeout có thể khó. Bạn nên xem xét kiến trúc hệ thống như một tổng thể. Ở ví dụ trước, bạn định nghĩa timeout 3 giây. Nghĩa là phản hồi phải đến được Order Service từ Catalog Service trong giới hạn đó. Nếu không, xảy ra lỗi hoặc fallback. Đến lượt mình, Catalog Service gửi request đến database PostgreSQL để lấy dữ liệu về cuốn sách cụ thể và chờ phản hồi. Một connection timeout bảo vệ tương tác đó. Bạn nên thiết kế cẩn thận chiến lược giới hạn thời gian cho tất cả integration point trong hệ thống để đáp ứng SLA của phần mềm và đảm bảo trải nghiệm người dùng tốt.

Nếu Catalog Service sẵn sàng nhưng phản hồi không đến được Order Service trong giới hạn thời gian, request nhiều khả năng vẫn được Catalog Service xử lý. Đó là điểm quan trọng cần cân nhắc khi cấu hình timeout. Với thao tác đọc hay query thì không quan trọng lắm vì chúng idempotent. Với thao tác ghi hay command, bạn muốn đảm bảo xử lý đúng khi timeout hết hạn, gồm cả việc cung cấp cho người dùng trạng thái đúng về kết quả thao tác.

Khi Catalog Service quá tải, có thể mất vài giây để lấy kết nối JDBC từ pool, lấy dữ liệu từ database và gửi phản hồi về Order Service. Trong trường hợp đó, bạn có thể nghĩ đến việc retry request thay vì fallback về hành vi mặc định hoặc ném exception.

#### 8.4.2 Retry

Khi một service downstream không phản hồi trong giới hạn thời gian hoặc trả lời bằng server error liên quan đến việc tạm thời không xử lý được request, bạn có thể cấu hình client thử lại. Khi một service không phản hồi đúng, nhiều khả năng nó đang gặp vấn đề, và khó có thể phục hồi ngay lập tức. Bắt đầu một chuỗi lần thử lại liên tiếp nhau có nguy cơ làm hệ thống càng mất ổn định. Bạn không muốn tự tấn công DoS chính ứng dụng của mình!

Cách tốt hơn là dùng chiến lược *exponential backoff* để thực hiện mỗi lần thử lại với độ trễ tăng dần. Bằng cách chờ ngày càng lâu giữa các lần thử, bạn có nhiều khả năng cho backing service thời gian phục hồi và phản hồi trở lại. Chiến lược tính độ trễ có thể cấu hình được.

Trong mục này, bạn sẽ cấu hình retry cho `BookClient`. Hình 8.8 mô tả chi tiết tương tác request/response diễn ra thế nào khi retry được cấu hình với exponential backoff. Ví dụ, hình thể hiện kịch bản trong đó độ trễ của mỗi lần thử lại được tính bằng số lần thử nhân với 100 ms (giá trị backoff ban đầu).

![Hình 8.8. Order Service thử lại tối đa ba lần với độ trễ tăng dần](images/08-reactive-spring-resilience-and-scalability/fig-08.png)

*Hình 8.8. Khi Catalog Service không phản hồi thành công, Order Service sẽ thử thêm tối đa ba lần với độ trễ tăng dần.*

*ĐỊNH NGHĨA RETRY CHO WEBCLIENT*

Project Reactor cung cấp operator `retryWhen()` để thử lại một thao tác khi nó thất bại. Vị trí bạn đặt nó trong reactive stream có ý nghĩa.

- Đặt operator `retryWhen()` sau `timeout()` nghĩa là timeout áp dụng cho mỗi lần thử lại.
- Đặt operator `retryWhen()` trước `timeout()` nghĩa là timeout áp dụng cho toàn bộ thao tác (tức là cả chuỗi gồm request ban đầu và các lần retry phải diễn ra trong giới hạn thời gian đã cho).

Trong `BookClient`, ta muốn timeout áp dụng cho từng lần thử lại, nên dùng cách đầu. Time limiter được áp dụng trước. Nếu timeout hết hạn, operator `retryWhen()` vào cuộc và thử lại request.

Cập nhật method `getBookByIsbn()` trong class `BookClient` để cấu hình chiến lược retry. Bạn có thể định nghĩa số lần thử và khoảng thời gian tối thiểu cho lần backoff đầu tiên. Độ trễ cho mỗi lần retry được tính bằng số thứ tự lần thử hiện tại nhân với khoảng backoff tối thiểu. Có thể dùng jitter factor để thêm tính ngẫu nhiên vào phần lũy thừa của mỗi backoff. Mặc định, dùng jitter tối đa 50% độ trễ đã tính. Khi có nhiều instance Order Service đang chạy, jitter factor đảm bảo các replica không retry request cùng lúc.

**Listing 8.25 Định nghĩa retry với exponential backoff cho lời gọi HTTP**

```java
public Mono<Book> getBookByIsbn(String isbn) {
  return webClient
    .get()
    .uri(BOOKS_ROOT_API + isbn)
    .retrieve()
    .bodyToMono(Book.class)
    .timeout(Duration.ofSeconds(3), Mono.empty())
    .retryWhen(  ❶
      Retry.backoff(3, Duration.ofMillis(100))
    );
}
```

❶ Exponential backoff được dùng làm chiến lược retry. Cho phép ba lần thử với backoff ban đầu 100 ms.

*HIỂU CÁCH DÙNG RETRY HIỆU QUẢ*

Retry làm tăng khả năng nhận được phản hồi từ remote service khi nó tạm thời quá tải hoặc không phản hồi. Hãy dùng chúng một cách khôn ngoan. Khi nói về timeout, tôi đã nhấn mạnh sự cần thiết phải xử lý thao tác đọc và ghi khác nhau. Với retry, điều này còn quan trọng hơn.

Các request idempotent như thao tác đọc có thể được retry mà không gây hại. Ngay cả một số request ghi cũng có thể idempotent. Ví dụ, request đổi tác giả của cuốn sách có ISBN cho trước từ “S.L. Cooper” thành “Sheldon Lee Cooper” là idempotent. Bạn có thể thực hiện nó vài lần mà kết quả không đổi. Bạn không nên retry các request không idempotent, nếu không sẽ có nguy cơ tạo ra trạng thái không nhất quán. Khi đặt một cuốn sách, bạn không muốn bị tính tiền nhiều lần chỉ vì lần thử đầu thất bại do phản hồi bị mất trên mạng và không bao giờ đến nơi.

Khi cấu hình retry trong một luồng có người dùng tham gia, nhớ cân bằng giữa resilience và trải nghiệm người dùng. Bạn không muốn người dùng chờ quá lâu trong khi request được retry ở hậu trường. Nếu không tránh được, hãy đảm bảo thông báo cho người dùng và phản hồi về trạng thái của request.

Retry là pattern hữu ích mỗi khi service downstream tạm thời không sẵn sàng hoặc chậm do quá tải, nhưng nhiều khả năng sẽ sớm hồi phục. Trong trường hợp này, bạn nên giới hạn số lần retry và dùng exponential backoff để tránh dồn thêm tải lên một service đã quá tải. Mặt khác, bạn không nên retry request nếu service thất bại với lỗi lặp đi lặp lại, chẳng hạn khi nó sập hoàn toàn hoặc trả về lỗi chấp nhận được như 404. Mục sau sẽ chỉ bạn cách định nghĩa fallback khi xảy ra lỗi cụ thể.

#### 8.4.3 Fallback và xử lý lỗi

Một hệ thống là resilient nếu nó tiếp tục cung cấp dịch vụ khi có lỗi mà người dùng không nhận ra. Đôi khi điều đó không khả thi, nên ít nhất bạn có thể làm là đảm bảo mức dịch vụ suy giảm nhẹ nhàng (graceful degradation). Chỉ định hành vi fallback có thể giúp bạn giới hạn lỗi trong một phạm vi nhỏ, đồng thời ngăn phần còn lại của hệ thống hoạt động sai hoặc rơi vào trạng thái lỗi.

Trong phần bàn về timeout trước đó, bạn đã cung cấp hành vi fallback khi không nhận được phản hồi trong giới hạn thời gian. Bạn sẽ muốn đưa fallback vào chiến lược chung để hệ thống resilient, chứ không chỉ trong một trường hợp cụ thể như timeout. Một hàm fallback có thể được kích hoạt khi xảy ra lỗi hoặc exception, nhưng không phải lỗi nào cũng giống nhau.

Một số lỗi là chấp nhận được và có ý nghĩa ngữ nghĩa trong bối cảnh business logic. Khi Order Service gọi Catalog Service để lấy thông tin về một cuốn sách, có thể nhận được phản hồi 404. Đó là phản hồi chấp nhận được, cần được xử lý để báo cho người dùng rằng không thể gửi đơn vì sách không có trong catalog.

Chiến lược retry bạn định nghĩa ở mục trước không có giới hạn: nó sẽ retry request chừng nào còn nhận phản hồi lỗi, kể cả lỗi chấp nhận được như 404. Tuy nhiên, trong trường hợp đó bạn không muốn retry. Project Reactor cung cấp operator `onErrorResume()` để định nghĩa fallback khi xảy ra một lỗi cụ thể. Bạn có thể thêm nó vào reactive stream sau operator `timeout()` và trước `retryWhen()`, để nếu nhận phản hồi 404 (exception `WebClientResponseException.NotFound`), operator retry không bị kích hoạt. Sau đó, bạn có thể dùng lại operator này ở cuối stream để bắt mọi exception khác và fallback về `Mono` rỗng. Cập nhật method `getBookByIsbn()` trong class `BookClient` như sau.

**Listing 8.26 Định nghĩa xử lý exception và fallback cho lời gọi HTTP**

```java
public Mono<Book> getBookByIsbn(String isbn) {
  return webClient
    .get()
    .uri(BOOKS_ROOT_API + isbn)
    .retrieve()
    .bodyToMono(Book.class)
    .timeout(Duration.ofSeconds(3), Mono.empty())
    .onErrorResume(WebClientResponseException.NotFound.class,
      exception -> Mono.empty())  ❶
    .retryWhen(Retry.backoff(3, Duration.ofMillis(100)))
    .onErrorResume(Exception.class,
      exception -> Mono.empty());  ❷
}
```

❶ Trả về object rỗng khi nhận phản hồi 404

❷ Nếu có lỗi sau 3 lần retry, bắt exception và trả về object rỗng.

> **Lưu ý**
>
> Trong kịch bản thực tế, có lẽ bạn muốn trả về thông tin ngữ cảnh tùy theo loại lỗi, thay vì luôn trả về object rỗng. Ví dụ, bạn có thể thêm field `reason` vào object `Order` để mô tả lý do bị từ chối. Là do sách không có trong catalog hay do sự cố mạng? Trong trường hợp thứ hai, bạn có thể báo cho người dùng rằng không thể xử lý đơn vì tạm thời không kiểm tra được sách còn hàng hay không. Lựa chọn tốt hơn là lưu đơn ở trạng thái pending, đưa yêu cầu gửi đơn vào queue và thử lại sau, dùng một trong các chiến lược tôi sẽ trình bày ở Chương 10.

Mục tiêu then chốt là thiết kế một hệ thống resilient mà trong trường hợp tốt nhất có thể cung cấp dịch vụ mà người dùng không nhận ra đã có sự cố. Còn trong trường hợp xấu nhất, nó vẫn hoạt động nhưng suy giảm nhẹ nhàng (graceful degradation).

> **Lưu ý**
>
> Spring WebFlux và Project Reactor là những chủ đề thú vị trong thế giới Spring. Nếu muốn tìm hiểu thêm cách reactive Spring hoạt động, tôi khuyên bạn xem cuốn *Reactive Spring* của Josh Long ([https://reactivespring.io](https://reactivespring.io/)). Trong danh mục của Manning, xem phần 3 cuốn *Spring in Action*, ấn bản thứ sáu, của Craig Walls (Manning, 2022).

Ở mục tiếp theo, bạn sẽ viết test tự động để kiểm chứng các khía cạnh khác nhau của ứng dụng Order Service.

### 8.5 Test ứng dụng reactive với Spring, Reactor và Testcontainers

Khi một ứng dụng phụ thuộc vào service downstream, bạn nên test tương tác theo đặc tả API của service đó. Trong mục này, trước tiên bạn sẽ thử class `BookClient` với một mock web server đóng vai Catalog Service để đảm bảo client đúng. Sau đó bạn sẽ test data persistence layer bằng sliced test dùng annotation `@DataR2dbcTest` và Testcontainers, giống như đã làm ở Chương 5 với `@DataJdbcTest`. Cuối cùng, bạn sẽ viết sliced test cho web layer dùng annotation `@WebFluxTest`, hoạt động tương tự `@WebMvcTest` nhưng cho ứng dụng reactive.

Bạn đã có các dependency cần thiết cho library test của Spring Boot và Testcontainers. Còn thiếu dependency `com.squareup.okhttp3:mockwebserver`, cung cấp tiện ích để chạy mock web server. Mở file build.gradle của dự án Order Service và thêm dependency còn thiếu.

**Listing 8.27 Thêm test dependency cho OkHttp `MockWebServer`**

```groovy
dependencies {
  ...
  testImplementation 'com.squareup.okhttp3:mockwebserver'
}
```

Hãy bắt đầu bằng việc test class `BookClient`.

#### 8.5.1 Test REST client bằng mock web server

Dự án OkHttp cung cấp một mock web server mà bạn có thể dùng để test tương tác request/response dựa trên HTTP với service downstream. `BookClient` trả về object `Mono<Book>`, nên bạn có thể dùng các tiện ích của Project Reactor để test ứng dụng reactive. Object `StepVerifier` cho phép xử lý reactive stream và viết assertion theo từng bước qua fluent API.

Trước tiên, hãy thiết lập mock web server và cấu hình `WebClient` để dùng nó trong class `BookClientTests` mới.

**Listing 8.28 Chuẩn bị thiết lập test với mock web server**

```java
package com.polarbookshop.orderservice.book;

import java.io.IOException;
import okhttp3.mockwebserver.MockWebServer;
import org.junit.jupiter.api.*;
import org.springframework.web.reactive.function.client.WebClient;

class BookClientTests {
  private MockWebServer mockWebServer;
  private BookClient bookClient;

  @BeforeEach
  void setup() throws IOException {
    this.mockWebServer = new MockWebServer();
    this.mockWebServer.start();  ❶
    var webClient = WebClient.builder()  ❷
      .baseUrl(mockWebServer.url("/").uri().toString())
      .build();
    this.bookClient = new BookClient(webClient);
  }

  @AfterEach
  void clean() throws IOException {
    this.mockWebServer.shutdown();  ❸
  }
}
```

❶ Khởi động mock server trước khi chạy một test case

❷ Dùng URL của mock server làm base URL cho WebClient

❸ Tắt mock server sau khi hoàn thành một test case

Tiếp theo, trong class `BookClientTests`, bạn có thể định nghĩa một số test case để kiểm chứng chức năng của client trong Order Service.

**Listing 8.29 Test tương tác với ứng dụng Catalog Service**

```java
package com.polarbookshop.orderservice.book;

...
import okhttp3.mockwebserver.MockResponse;
import reactor.core.publisher.Mono;
import reactor.test.StepVerifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

class BookClientTests {
  private MockWebServer mockWebServer;
  private BookClient bookClient;

  ...

  @Test
  void whenBookExistsThenReturnBook() {
    var bookIsbn = "1234567890";

    var mockResponse = new MockResponse()  ❶
      .addHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
      .setBody("""
        {
          "isbn": %s,
          "title": "Title",
          "author": "Author",
          "price": 9.90,
          "publisher": "Polarsophia"
        }
        """.formatted(bookIsbn));

    mockWebServer.enqueue(mockResponse);  ❷

    Mono<Book> book = bookClient.getBookByIsbn(bookIsbn);

    StepVerifier.create(book)  ❸
      .expectNextMatches(
        b -> b.isbn().equals(bookIsbn))  ❹
      .verifyComplete();  ❺
  }
}
```

❶ Định nghĩa phản hồi mà mock server sẽ trả về

❷ Thêm mock response vào queue được mock server xử lý

❸ Khởi tạo object StepVerifier với object do BookClient trả về

❹ Assert rằng Book trả về có đúng ISBN được yêu cầu

❺ Xác nhận reactive stream đã hoàn thành thành công

Hãy chạy các test và đảm bảo chúng thành công. Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Order Service và chạy lệnh sau:

```bash
$ ./gradlew test --tests BookClientTests
```

> **Lưu ý**
>
> Khi dùng mock, có thể có tình huống kết quả test phụ thuộc vào thứ tự thực thi các test case, thứ tự này thường giống nhau trên cùng hệ điều hành. Để tránh các phụ thuộc thực thi ngoài ý muốn, bạn có thể gắn annotation `@TestMethodOrder(MethodOrderer.Random.class)` lên test class để đảm bảo dùng thứ tự giả ngẫu nhiên ở mỗi lần thực thi.

Sau khi test phần REST client, bạn có thể tiếp tục kiểm chứng data persistence layer của Order Service.

#### 8.5.2 Test data persistence với @DataR2dbcTest và Testcontainers

Như bạn có thể nhớ từ các chương trước, Spring Boot cho phép chạy integration test bằng cách chỉ nạp các Spring component được một application slice cụ thể sử dụng. Với REST API, bạn sẽ tạo test cho WebFlux slice. Ở đây tôi sẽ chỉ cách viết test cho R2DBC slice bằng annotation `@DataR2dbcTest`.

Cách tiếp cận giống như bạn đã dùng ở Chương 5 để test data layer trong Catalog Service, nhưng có hai khác biệt chính. Thứ nhất, bạn sẽ dùng tiện ích `StepVerifier` để test hành vi của `OrderRepository` theo kiểu reactive. Thứ hai, bạn sẽ định nghĩa một instance PostgreSQL test container một cách tường minh.

Với ứng dụng Catalog Service, ta dựa vào auto-configuration của test container. Trong trường hợp này, ta sẽ định nghĩa test container trong test class và đánh dấu nó là `@Container`. Sau đó annotation `@Testcontainers` trên class sẽ kích hoạt việc tự động khởi động và dọn dẹp test container. Cuối cùng, ta dùng annotation `@DynamicProperties` do Spring Boot cung cấp để truyền credential và URL của database test cho ứng dụng. Cách định nghĩa test container và ghi đè property này mang tính tổng quát và có thể áp dụng cho các kịch bản khác.

Giờ đến phần code. Tạo class `OrderRepositoryR2dbcTests` và hiện thực autotest để kiểm chứng data persistence layer của ứng dụng.

**Listing 8.30 Integration test cho Data R2DBC slice**

```java
package com.polarbookshop.orderservice.order.domain;

import com.polarbookshop.orderservice.config.DataConfig;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;
import reactor.test.StepVerifier;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.data.r2dbc.DataR2dbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@DataR2dbcTest  ❶
@Import(DataConfig.class)  ❷
@Testcontainers  ❸
class OrderRepositoryR2dbcTests {

  @Container  ❹
  static PostgreSQLContainer<?> postgresql =
    new PostgreSQLContainer<>(DockerImageName.parse("postgres:14.4"));

  @Autowired
  private OrderRepository orderRepository;

  @DynamicPropertySource  ❺
  static void postgresqlProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.r2dbc.url", OrderRepositoryR2dbcTests::r2dbcUrl);
    registry.add("spring.r2dbc.username", postgresql::getUsername);
    registry.add("spring.r2dbc.password", postgresql::getPassword);
    registry.add("spring.flyway.url", postgresql::getJdbcUrl);
  }

  private static String r2dbcUrl() {  ❻
    return String.format("r2dbc:postgresql://%s:%s/%s",
      postgresql.getContainerIpAddress(),
      postgresql.getMappedPort(PostgreSQLContainer.POSTGRESQL_PORT),
      postgresql.getDatabaseName());
  }

  @Test
  void createRejectedOrder() {
    var rejectedOrder = OrderService.buildRejectedOrder("1234567890", 3);
    StepVerifier
      .create(orderRepository.save(rejectedOrder))  ❼
      .expectNextMatches(  ❽
        order -> order.status().equals(OrderStatus.REJECTED))
      .verifyComplete();  ❾
  }
}
```

❶ Xác định một test class tập trung vào các component R2DBC

❷ Import cấu hình R2DBC cần để bật auditing

❸ Kích hoạt việc tự động khởi động và dọn dẹp test container

❹ Xác định một container PostgreSQL để test

❺ Ghi đè cấu hình R2DBC và Flyway để trỏ đến instance PostgreSQL test

❻ Dựng chuỗi kết nối R2DBC, vì Testcontainers không cung cấp sẵn như với JDBC

❼ Khởi tạo object StepVerifier với object do OrderRepository trả về

❽ Assert rằng Order trả về có status đúng

❾ Xác nhận reactive stream đã hoàn thành thành công

Vì các slice test này dựa trên Testcontainers, hãy đảm bảo Docker Engine đang chạy trên môi trường cục bộ. Sau đó chạy test:

```bash
$ ./gradlew test --tests OrderRepositoryR2dbcTests
```

Ở mục tiếp theo, bạn sẽ viết test cho web slice.

#### 8.5.3 Test REST controller với @WebFluxTest

WebFlux slice có thể được test tương tự cách bạn test MVC layer ở Chương 3 và dùng cùng tiện ích `WebTestClient` bạn đã dùng cho integration test. Đó là phiên bản nâng cao của object `WebClient` tiêu chuẩn, có thêm các tính năng giúp đơn giản hóa việc test.

Tạo class `OrderControllerWebFluxTests` và gắn annotation `@WebFluxTest(OrderController.class)` để tập hợp các slice test cho `OrderController`. Như bạn đã học ở Chương 3, bạn có thể dùng annotation Spring `@MockBean` để mock class `OrderService` và để Spring thêm nó vào Spring context dùng trong test. Đó là điều khiến nó có thể được inject.

**Listing 8.31 Integration test cho WebFlux slice**

```java
package com.polarbookshop.orderservice.order.web;

import com.polarbookshop.orderservice.order.domain.Order;
import com.polarbookshop.orderservice.order.domain.OrderService;
import com.polarbookshop.orderservice.order.domain.OrderStatus;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Mono;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.WebFluxTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.reactive.server.WebTestClient;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebFluxTest(OrderController.class)  ❶
class OrderControllerWebFluxTests {

  @Autowired
  private WebTestClient webClient;  ❷

  @MockBean  ❸
  private OrderService orderService;

  @Test
  void whenBookNotAvailableThenRejectOrder() {
    var orderRequest = new OrderRequest("1234567890", 3);
    var expectedOrder = OrderService.buildRejectedOrder(
     orderRequest.isbn(), orderRequest.quantity());
    given(orderService.submitOrder(
     orderRequest.isbn(), orderRequest.quantity())
    ).willReturn(Mono.just(expectedOrder));  ❹

    webClient
      .post()
      .uri("/orders/")
      .bodyValue(orderRequest)
      .exchange()
      .expectStatus().is2xxSuccessful()  ❺
      .expectBody(Order.class).value(actualOrder -> {
        assertThat(actualOrder).isNotNull();
        assertThat(actualOrder.status()).isEqualTo(OrderStatus.REJECTED);
      });
  }
}
```

❶ Xác định một test class tập trung vào các component Spring WebFlux, nhắm tới OrderController

❷ Một biến thể WebClient có thêm tính năng giúp test RESTful service dễ hơn

❸ Thêm mock của OrderService vào Spring application context

❹ Định nghĩa hành vi kỳ vọng của mock bean OrderService

❺ Kỳ vọng đơn được tạo thành công

Tiếp theo, chạy các slice test cho web layer để đảm bảo chúng pass:

```bash
$ ./gradlew test --tests OrderControllerWebFluxTests
```

Làm tốt lắm! Bạn đã xây dựng và test thành công một ứng dụng reactive, tối đa hóa scalability, resilience và hiệu quả chi phí. Trong mã nguồn đi kèm sách, bạn có thể tìm thêm ví dụ test, gồm integration test đầy đủ dùng annotation `@SpringBootTest` và slice test cho JSON layer dùng `@JsonTest`, như bạn đã học ở Chương 3.

> **Polar Labs**
>
> Hãy áp dụng những gì bạn học ở các chương trước và chuẩn bị ứng dụng Order Service để deploy.
>
> 1. Thêm Spring Cloud Config Client vào Order Service để nó lấy dữ liệu cấu hình từ Config Service.
> 2. Cấu hình tích hợp Cloud Native Buildpacks, container hóa ứng dụng và định nghĩa commit stage của deployment pipeline.
> 3. Viết Deployment manifest và Service manifest để deploy Order Service lên cluster Kubernetes.
> 4. Cấu hình Tilt để tự động hóa việc deploy Order Service vào cluster Kubernetes cục bộ được khởi tạo bằng minikube.
>
> Bạn có thể xem thư mục Chapter08/08-end trong repository code đi kèm sách để kiểm tra kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action). Bạn có thể deploy các backing service từ các manifest có trong thư mục Chapter08/08-end/polar-deployment/kubernetes/platform/development bằng `kubectl apply -f services`.

Chương sau sẽ tiếp tục phần bàn về resilience và giới thiệu thêm các pattern, như circuit breaker và rate limiter, dùng Spring Cloud Gateway, Spring Cloud Circuit Breaker và Resilience4J.

### Tóm tắt

- Khi bạn kỳ vọng lưu lượng và concurrency cao với ít tài nguyên tính toán hơn, mô hình reactive có thể cải thiện scalability, resilience và hiệu quả chi phí của ứng dụng, đổi lại đường cong học tập ban đầu dốc hơn.
- Chọn giữa stack không reactive và reactive tùy theo yêu cầu của bạn.
- Spring WebFlux dựa trên Project Reactor và là cốt lõi của reactive stack trong Spring. Nó hỗ trợ I/O asynchronous, non-blocking.
- RESTful service reactive có thể được hiện thực qua class `@RestController` hoặc router function.
- Spring WebFlux slice có thể được test qua annotation `@WebFluxTest`.
- Spring Data R2DBC hỗ trợ lưu dữ liệu reactive bằng R2DBC driver. Cách tiếp cận giống như mọi dự án Spring Data: database driver, entity và repository.
- Database schema có thể được quản lý bằng Flyway.
- Persistence slice của ứng dụng reactive có thể được test bằng annotation `@DataR2dbcTest` và Testcontainers.
- Một hệ thống là resilient nếu nó tiếp tục cung cấp dịch vụ khi có lỗi mà người dùng không nhận ra. Đôi khi điều đó không khả thi, nên ít nhất bạn có thể làm là đảm bảo dịch vụ suy giảm nhẹ nhàng (graceful degradation).
- WebClient dựa trên Project Reactor và làm việc với các publisher `Mono` và `Flux`.
- Bạn có thể dùng các Reactor operator để cấu hình timeout, retry, fallback và xử lý lỗi, giúp tương tác resilient hơn trước mọi sự cố ở service downstream hoặc do mạng.
