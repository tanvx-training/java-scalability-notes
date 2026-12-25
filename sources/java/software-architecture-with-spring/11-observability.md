# Chương 11. Observability

Chương này khám phá các thành phần thiết yếu của observability (khả năng quan sát) trong các hệ thống phần mềm hiện đại, đặc biệt trong microservices và kiến trúc phân tán. Chương bàn về ba pillar (trụ cột) của observability: **log**, **metric** và **trace**. Chương làm nổi bật ý nghĩa của các pillar này trong việc hiểu sâu hơn về độ tin cậy và hiệu năng của hệ thống, vượt xa các phương pháp monitoring truyền thống.

Chương này tích hợp ứng dụng đấu giá trực tuyến của chúng ta với các công cụ observability như **Elasticsearch**, **Logstash**, **Kibana**, **Micrometer**, **OpenTelemetry** và **Zipkin**.

Ngoài ra, chương đi sâu vào **Application Performance Monitoring** (**APM**) và khám phá cách tích hợp ứng dụng đấu giá trực tuyến với **New Relic**. Chương cũng so sánh cách tiếp cận observability ban đầu với một công cụ APM như New Relic.

Chương này đề cập các nội dung sau:

- Giải mã observability
- Hiện thực ba pillar của observability
- Giới thiệu application performance monitoring

Đến cuối chương, bạn sẽ có thể hiện thực observability toàn diện trong ứng dụng; giám sát hiệu năng hệ thống bằng log, metric và trace; và troubleshoot sự cố hiệu quả bằng các công cụ như ELK, OpenTelemetry và Zipkin, cũng như các công cụ APM như New Relic. Kiến thức này sẽ giúp bạn bảo đảm độ tin cậy của hệ thống, phát hiện và troubleshoot sự cố, và tối ưu hiệu năng trong kiến trúc phân tán.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch11**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Giải mã observability

Sự trỗi dậy của microservices, kiến trúc phân tán và công nghệ cloud-native đã khiến hệ thống phức tạp hơn. Các service giờ hoạt động trên nhiều node và hạ tầng đa dạng, khiến phương pháp quản lý truyền thống không còn đủ và việc troubleshoot trong môi trường phân tán khó khăn hơn nhiều.

Để duy trì độ tin cậy và hiệu năng của hệ thống trong bối cảnh luôn biến đổi này, chỉ giám sát một số metric định sẵn là chưa đủ. Khi sự cố lan dây chuyền giữa các service hoặc latency tăng vọt bất ngờ, bạn cần tầm nhìn sâu hơn, và đó là lúc observability trở nên thiết yếu. Hãy cùng tìm hiểu observability là gì.

### Observability là gì?

**Observability** là khả năng đánh giá trạng thái bên trong của một hệ thống bằng cách phân tích các đầu ra bên ngoài của nó, như log, metric và trace. Hệ thống càng quan sát được, ta càng truy ra nguyên nhân gốc của một vấn đề hiệu năng nhanh và chính xác hơn mà không cần kiểm thử thêm hay viết thêm code.

Observability gồm việc thu thập và phân tích dữ liệu một cách toàn diện để hiểu sâu hiệu năng của hệ thống. Nó vượt xa khả năng của monitoring truyền thống, vốn tập trung theo dõi các metric định sẵn như mức dùng CPU, bộ nhớ và uptime, để đánh giá sức khỏe hệ thống và phát hiện sự cố dựa trên ngưỡng đặt trước.

Như đã đề cập, observability dựa trên ba pillar: log, metric và trace. Ba pillar này cho cái nhìn toàn cảnh về hệ thống và hỗ trợ troubleshoot cũng như tối ưu hiệu năng hiệu quả. Hãy xem xét chúng để hiểu đầy đủ:

- **Log** là bản ghi các sự kiện trong một hệ thống hoặc mạng. Chúng cho thấy ứng dụng hoạt động ra sao và có thể dùng để chẩn đoán sự cố, xác định nút thắt hiệu năng và nhận diện các rủi ro security tiềm ẩn.
- **Metric** là các tập dữ liệu dạng số được tạo ra bằng cách đo các sự kiện, như hiệu năng và hành vi. Thông thường, metric được thu thập bằng cách giám sát các tham số cụ thể của hệ thống, như mức dùng CPU, mức sử dụng bộ nhớ, tỷ lệ lỗi, latency và thời gian phản hồi. Metric cung cấp thông tin định lượng để đánh giá và tối ưu hiệu năng của mạng hoặc hệ thống.
- **Trace** ghi lại các sự kiện theo thứ tự nhân quả, cho thấy sự kiện này kích hoạt hay dẫn đến sự kiện khác như thế nào. Bằng cách quan sát trình tự các sự kiện và quan hệ giữa chúng, hệ thống tracing giúp hiểu luồng đi của một request qua hệ thống, cho phép phát hiện độ trễ, lỗi hoặc nút thắt. Tracing là thiết yếu trong hệ thống phân tán, vì cần phân tích trình tự sự kiện qua nhiều service để xác định nguyên nhân gốc của bất kỳ sự cố nào.

Log, metric và trace cho cái nhìn toàn diện về hiệu năng của hệ thống. *Hình 11.1* trình bày vai trò của ba pillar observability.

![Hình 11.1: Ba pillar của observability](images/11-observability/fig-01.jpg)

*Hình 11.1: Ba pillar của observability*

Log, metric và trace là các pillar liên kết với nhau của observability, xoay quanh các sự kiện. Log ghi lại từng sự kiện riêng lẻ; metric được suy ra từ việc đo hành vi hệ thống theo thời gian, thường liên quan đến các sự kiện; còn trace biểu diễn luồng sự kiện cùng quan hệ nhân quả của chúng trên toàn hệ thống.

Hãy lấy thời gian phản hồi làm ví dụ để minh họa cách log, metric và trace cho tầm nhìn đầy đủ vào trạng thái bên trong của hệ thống.

Khi một sự kiện xảy ra, log ghi lại chi tiết sự kiện, như request được gửi lúc nào và những hành động nào đã được thực hiện. Ví dụ, nếu một request mất 50 mili giây để hoàn tất, log entry sẽ ghi nhận sự kiện này đã xảy ra, bắt đầu và kết thúc khi nào.

Metric gắn với sự kiện này, ở đây là thời gian phản hồi, sẽ định lượng con số 50 mili giây và đánh giá giá trị đó là bình thường, nhanh hay chậm so với hiệu năng thường thấy của hệ thống. Nó cho phép theo dõi theo thời gian để nhận ra quy luật, chẳng hạn thời gian phản hồi 50 mili giây là outlier hay nhất quán với các sự kiện khác.

Cuối cùng, trace cung cấp một bản đồ hay cây trực quan về hành trình của request qua hệ thống, làm nổi bật từng service hoặc component mà nó tương tác. Nếu request mất 50 mili giây, trace sẽ giúp xác định phần nào của hệ thống góp vào khoảng thời gian đó, dù là một lời gọi database, một API bên ngoài hay một service khác. Nhờ vậy bạn chỉ ra chính xác thời gian bị tiêu tốn ở đâu và hiểu nguyên nhân gốc của độ trễ, giúp việc tối ưu hoặc troubleshoot hệ thống dễ dàng hơn.

Log, metric và trace cho hiểu biết toàn diện về điều gì đã xảy ra và vì sao. Giờ hãy hiện thực chúng trong ứng dụng đấu giá trực tuyến.

## Hiện thực ba pillar của observability

Giờ ta sẽ hiện thực ba pillar của observability trong ứng dụng đấu giá trực tuyến. Hãy bắt đầu với pillar đầu tiên: log.

Chúng ta sẽ dùng stack nổi tiếng **Elasticsearch, Logstash và Kibana** (**ELK**) để quản lý log của ứng dụng.

### Quản lý log với ELK

ELK là một stack mã nguồn mở mạnh mẽ được dùng rộng rãi cho centralized logging, phân tích log và trực quan hóa dữ liệu. Mỗi component đóng một vai trò riêng, hãy cùng khám phá:

- **Elasticsearch**: Đây là một engine tìm kiếm và phân tích phân tán, có khả năng mở rộng cao, được thiết kế để lưu trữ, đánh index và truy vấn lượng dữ liệu khổng lồ gần như theo thời gian thực. Nó được xây trên **Apache Lucene**, cung cấp khả năng full-text search nâng cao và hỗ trợ các truy vấn và aggregation phức tạp. Mục đích chính của nó là cung cấp cách nhanh và hiệu quả để tìm kiếm, phân tích và trực quan hóa các tập dữ liệu lớn, giúp doanh nghiệp rút ra những hiểu biết có thể hành động được. Nó phổ biến trong phân tích log, monitoring và các ứng dụng dựa trên tìm kiếm. Các tính năng chính của nó như sau:
  - **Kiến trúc phân tán**: Bảo đảm high availability và scalability bằng cách phân tán dữ liệu trên nhiều node, giúp hệ thống chống chịu được trục trặc
  - **Xử lý dữ liệu thời gian thực**: Đánh index dữ liệu gần như tức thì, cho phép truy vấn trên dữ liệu mới nhất
  - **Full-text search**: Hỗ trợ tokenization, stemming, relevance scoring và các tính năng tìm kiếm nâng cao khác để bảo đảm kết quả chính xác và có ý nghĩa
  - **Aggregation và analytics**: Cho phép các aggregation mạnh mẽ để tóm tắt dữ liệu và phân tích thống kê, hữu ích cho dashboard và báo cáo
  - **RESTful API**: Cung cấp API đơn giản dựa trên HTTP để tích hợp trơn tru với nhiều ứng dụng
  - **Tốc độ và hiệu năng**: Được tối ưu để tìm kiếm và truy xuất nhanh, ngay cả trên tập dữ liệu lớn
- **Logstash**: Đây là một pipeline xử lý dữ liệu mạnh mẽ. Nó thu thập, lọc, biến đổi và làm giàu dữ liệu từ nhiều nguồn trước khi gửi đến các đích như Elasticsearch để đánh index. Logstash hỗ trợ nhiều loại input và có thể nạp thông tin từ file, database, message broker, API và syslog. Nó xử lý dữ liệu theo thời gian thực, bảo đảm streaming latency thấp, và có thể chuyển tiếp dữ liệu đã xử lý sang hệ thống khác. Logstash xử lý được cả dữ liệu có cấu trúc lẫn phi cấu trúc, có fault tolerance và thiết kế dạng module với plugin tùy biến được. Nó thường được dùng để gom log, thu thập metric, và xử lý các sự kiện ứng dụng và security để phát hiện mối đe dọa theo thời gian thực.
- **Kibana**: Kibana là công cụ chạy trên web hoạt động cùng Elasticsearch, cho phép người dùng trực quan hóa và khám phá dữ liệu. Nó cho phép tạo dashboard tương tác, rất có giá trị cho giám sát thời gian thực, phân tích log và theo dõi hiệu năng hệ thống. Với khả năng truy vấn linh hoạt, người dùng có thể khám phá dữ liệu, đặt cảnh báo và chia sẻ báo cáo, hỗ trợ theo dõi xu hướng và phát hiện bất thường.

ELK cung cấp công cụ quản lý và phân tích log, cho phép người dùng giám sát sức khỏe và hiệu năng ứng dụng một cách hiệu quả. *Hình 11.2* cho thấy ELK hoạt động cùng các service như thế nào.

![Hình 11.2: ELK hoạt động cùng các service](images/11-observability/fig-02.jpg)

*Hình 11.2: ELK hoạt động cùng các service*

*Hình 11.2* minh họa luồng dữ liệu log qua stack ELK, bắt đầu từ các service sinh ra log. Các log này được gửi đến Logstash, nơi dữ liệu được biến đổi và làm giàu, bảo đảm sẵn sàng để đánh index và lưu trữ. Tiếp theo, dữ liệu đã làm giàu được chuyển đến Elasticsearch, cho phép truy vấn và aggregation nhanh, giúp tìm kiếm thời gian thực trên các tập dữ liệu lớn. Cuối cùng, dữ liệu được trực quan hóa và phân tích qua Kibana, công cụ kết nối với Elasticsearch, hoàn tất pipeline cho observability và phân tích hiệu quả.

Kibana cung cấp giao diện trực quan để tạo dashboard, đồ thị và biểu đồ giúp người dùng giám sát sức khỏe ứng dụng, phát hiện bất thường và troubleshoot sự cố hiệu quả. Pipeline này bảo đảm quy trình liền mạch từ sinh log đến trực quan hóa dữ liệu, mang lại observability toàn diện và hiểu biết thời gian thực về hiệu năng hệ thống. Hãy bắt đầu bằng việc thiết lập stack ELK để tập trung log và trực quan hóa chúng trong Kibana.

#### Thiết lập stack ELK

File `docker-compose` để chạy ELK nằm trong thư mục `ch11/docker/observability` trên GitHub. Vì đó chỉ là thiết lập Docker thông thường, ta sẽ không bàn chi tiết về file này. Thay vào đó, ta sẽ bàn về các file cấu hình thiết lập những công cụ này.

Hãy bắt đầu với file `logstash.conf`, file chỉ dẫn Logstash xử lý log đến từ các ứng dụng Spring Boot và gửi chúng đến Elasticsearch. Đoạn cấu hình sau cho thấy nó trông thế nào:

```text
input {
  tcp {
    port => 5000
    codec => json_lines
  }
}
filter {
  json {
    source => "message"
  }
}
output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "online-auction-logs-%{+YYYY.MM.dd}"
  }
  stdout { codec => rubydebug }
}
```

Cấu hình Logstash định nghĩa cách log được nhận, xử lý và xuất ra. Các phần sau nêu các component của nó và chức năng của chúng:

- **Khối input**: Khối `input` chỉ định cách Logstash nhận dữ liệu từ ứng dụng. Trong cấu hình trên, nó lắng nghe kết nối đến qua TCP trên port `5000` ở định dạng JSON.
- **Khối filter**: Khối `filter` xử lý log đến. Ở đây, filter `json` được dùng để parse nội dung JSON bên trong trường message của mỗi log. Nếu log được gói trong trường message, filter này trích từng phần tử JSON và chuyển thành các trường có cấu trúc để dễ truy vấn và phân tích trong Elasticsearch.
- **Khối output**: Khối `output` gửi log đã xử lý đến Elasticsearch trên port `9200` và ra standard output. Log được lưu trong `online-auction-logs-YYYY.MM.dd`, tạo index mới mỗi ngày để phục vụ việc lưu giữ log và hiệu năng truy vấn. Ngoài ra, log được gửi ra standard output bằng codec `rubydebug` để dễ debug. Codec rubydebug xuất log event dưới dạng hash kiểu Ruby, về bản chất là biểu diễn key-value của dữ liệu log có cấu trúc. Mỗi event được in kèm các trường, gồm cả metadata, giúp việc kiểm tra và xác nhận nội dung log dễ dàng.

> **Chú ý**
>
> Nếu dùng macOS, bạn phải tắt AirPlay Receiver để chạy Logstash trên port `5000`. Để làm vậy, gõ `AirPlay Receiver` vào Spotlight search và tắt nó.

Khi Logstash đã được thiết lập, ta có thể refactor ứng dụng để gửi log đến Logstash nhằm trực quan hóa trong Kibana.

#### Refactor ứng dụng để hỗ trợ log

Logstash là thứ duy nhất cần cấu hình, nên giờ ta sẽ cấu hình các service để gửi log đến Logstash. Ta sẽ dùng Logback để tích hợp việc logging với Logstash. Framework logging mặc định của Spring Boot là Logback, giúp đơn giản hóa cấu hình và tích hợp với ứng dụng Spring. Nó cho logging hiệu năng cao với thời gian khởi động nhanh hơn và dùng ít bộ nhớ hơn. Logback cung cấp nhiều appender cho các nhu cầu khác nhau, gồm khả năng tương thích với các công cụ gom log như Logstash.

Cần thêm dependency sau vào file `pom.xml` của project:

```xml
<dependency>
    <groupId>net.logstash.logback</groupId>
    <artifactId>logstash-logback-encoder</artifactId>
    <version>8.0</version>
</dependency>
```

Dependency `logstash-logback-encoder` cho phép ứng dụng dùng Logback sinh log ở định dạng JSON, giúp tích hợp trơn tru với Logstash và đánh index hiệu quả trong Elasticsearch để dễ trực quan hóa bằng các công cụ như Kibana.

Đoạn cấu hình sau cho thấy file `logback-spring.xml` trong thư mục `src/main/resources` của ứng dụng. Nó cấu hình Logback để gửi log đến Logstash:

```xml
<configuration>
  <appender name="LOGSTASH"
      class="net.logstash.logback.appender.LogstashTcpSocketAppender">
    <destination>localhost:5000</destination>
    <encoder class="net.logstash.logback.encoder.LoggingEventCompositeJsonEncoder">
      <providers>
    …
  <root level="info">
    <appender-ref ref="LOGSTASH" />
  </root>
</configuration>
```

Cấu hình Logback này được thiết kế để gửi log đến Logstash qua kết nối TCP trên port `5000` của localhost. Nó dùng `LogstashTcpSocketAppender` để bảo đảm log được truyền ở định dạng tương thích với Logstash.

Encoder được chỉ định là `LoggingEventCompositeJsonEncoder`, định dạng các log event thành JSON. Định dạng JSON có cấu trúc này giúp Logstash dễ xử lý log và chuyển tiếp đến Elasticsearch để đánh index và phân tích.

Phần tử `root` đặt log level mặc định là `INFO`, bảo đảm mọi log ở level `INFO` trở lên được gửi đến `appender` LOGSTASH để xử lý.

Ở bước cuối, ta sẽ bổ sung cho controller để gửi log. Đoạn code sau trình bày class `AuthenticationController` đã refactor, gồm method `createAuthenticationToken` được sửa để gửi log.

```java
@Slf4j
public class AuthenticationController {
  @PostMapping
  public ResponseEntity<AuthenticationResponse>
      createAuthenticationToken(@RequestBody
      AuthenticationRequest authenticationRequest,
      @RequestHeader HttpHeaders headers)
      throws Exception {
    log.info("START PROCESS OF AUTHENTICATION");
    final Optional<String> token = generateTokenUseCase
        .execute(
            authenticationRequest.getUsername(),
            authenticationRequest.getPassword());
    log.info("END PROCESS OF AUTHENTICATION");
    return ResponseEntity.ok(
        new AuthenticationResponse(token.get()));
  }
```

`@Slf4j` là annotation của Lombok giúp đơn giản hóa logging trong ứng dụng Java bằng cách loại bỏ việc khai báo thủ công một instance logger. Câu lệnh `log.info` là method của SLF4J API, được bật qua `@Slf4j`, để ghi log message. Vì Logback được cấu hình với Logstash appender, các message này sẽ được gửi đến Logstash.

Đó là điều kỳ diệu khi làm việc với ELK qua ứng dụng Spring Boot: sự đơn giản. Không cần dòng code nào, ta đã thiết lập ứng dụng gửi log đến Logstash. Giờ hãy chạy ứng dụng, thực hiện vài thử nghiệm và trực quan hóa log trong Kibana.

#### Trực quan hóa log trong Kibana

Khi stack ELK và ứng dụng đấu giá trực tuyến đã chạy, hãy bắt đầu bằng việc gửi request để sinh token. Các service lúc này đã gửi log đến Logstash, Logstash chuyển tiếp chúng đến Elasticsearch. Giờ hãy truy cập console Kibana để điều chỉnh và trực quan hóa log:

1. Truy cập Kibana qua URL: http://localhost:5601.
2. Ở menu bên trái, bấm link **Stack Management** hoặc truy cập qua URL http://localhost:5601/app/management.
3. Bấm **Index Management** để xem index `online-auction-logs-% {+YYYY.MM.dd}` mà ta đã thiết lập trong khối output của file `logstash.conf`.
4. Ở menu bên trái, bấm **Data Views**, rồi bấm nút **Create data view** và điền các trường như trong *Hình 11.3*. Để kết thúc, bấm nút **Save data view to Kibana**.

![Hình 11.3: Thông tin của data view](images/11-observability/fig-03.jpg)

*Hình 11.3: Thông tin của data view*

5. Để xem log, bấm menu hamburger rồi bấm link **Discover**, như trong *Hình 11.4*.

![Hình 11.4: Màn hình Kibana Discover](images/11-observability/fig-04.jpg)

*Hình 11.4: Màn hình Kibana Discover*

Hãy xem kỹ hơn màn hình **Discover** của Kibana để hiểu cách tận dụng nó:

- Ô 1 cho phép chọn index mà log được gửi đến.
- Ô 2 chứa các trường có thể dùng để lọc.
- Ô 3 cho phép nhập bộ lọc bằng cú pháp **Kibana Query Language** (**KQL**). Trong trường hợp này, ta dùng cú pháp KQL `"message: "* PROCESS OF AUTHENTICATION"` để tìm các message mà authentication services đã ghi.
- Ô 4 hiển thị kết quả của bộ lọc.
- Ô 5 trực quan hóa dữ liệu theo thời gian.

Ứng dụng giờ đã có centralized logging, gom log event từ nhiều component về một nền tảng duy nhất. Điều này cải thiện khả năng quan sát, giúp troubleshoot nhanh hơn, và cho phép correlation, phân tích, phát hiện bất thường và giám sát thời gian thực. Log JSON có cấu trúc cũng tăng khả năng lọc và truy vấn trong Elasticsearch để chủ động giám sát và cảnh báo trong Kibana. Giờ hãy hiện thực pillar thứ hai của observability trong ứng dụng: metric.

### Quản lý metric với Micrometer và OpenTelemetry

Trước đó ta đã hiện thực log bằng ELK như một phần của chiến lược observability. Giờ ta sẽ tập trung vào một pillar quan trọng khác: metric. Để làm điều này, ta dùng hai công cụ thiết yếu: **Micrometer** để thu thập metric của ứng dụng và **OpenTelemetry** để export các metric này đến một nền tảng observability tập trung. Hãy bắt đầu bằng việc tìm hiểu hai công cụ này.

#### Giới thiệu Micrometer

Micrometer là framework thu thập metric của ứng dụng, làm việc được với nhiều hệ thống monitoring, như Prometheus và Elasticsearch. Nó cung cấp một interface instrumentation thống nhất, cho phép bạn dùng counter, gauge, timer và distribution summary có thể gửi đến nhiều nền tảng monitoring. Micrometer đặc biệt hiệu quả với ứng dụng Spring Boot, vì được tích hợp mặc định với Spring Boot Actuator, giúp thu thập metric của JVM, dữ liệu hiệu năng HTTP request và metric tùy chỉnh của ứng dụng.

#### Giới thiệu OpenTelemetry

OpenTelemetry là một framework observability mã nguồn mở được thiết kế để thu thập, xử lý và export telemetry data từ ứng dụng và hạ tầng, gồm metric, log và trace. Nó cung cấp một chuẩn thống nhất để thu thập dữ liệu observability, giúp lập trình viên và team vận hành giám sát hiệu năng và sức khỏe của hệ thống phân tán, microservices và ứng dụng cloud-native.

Các component cốt lõi của OpenTelemetry gồm:

- **Software Development Kit (SDK) và API**: Các thư viện cho từng ngôn ngữ như Java, Python và Go để instrument ứng dụng nhằm sinh telemetry data. Instrumentation là việc tích hợp code, dùng các thư viện có thể tự động thu telemetry, như HTTP request, hoặc cho phép instrument thủ công trong code.
- **OpenTelemetry Collector**: Một data pipeline trung lập với vendor, thu thập, xử lý và export telemetry data đến nhiều backend, như Elasticsearch, Prometheus, Zipkin và Jaeger. Nó đóng vai trò trung tâm trong hệ sinh thái OpenTelemetry, giúp dễ dàng thu thập telemetry data từ nhiều nguồn và chuyển tiếp đến các nền tảng observability khác nhau. OpenTelemetry Collector hoạt động bằng cách định nghĩa ba component chính:
  - **Receiver**: Thu thập dữ liệu từ nhiều nguồn, như **OpenTelemetry Protocol** (**OTLP**) và Prometheus
  - **Processor**: Xử lý dữ liệu bằng batching, lọc và bổ sung trước khi chuyển tiếp đến exporter
  - **Exporter**: Gửi dữ liệu đến hệ thống monitoring hoặc backend như Zipkin, Elasticsearch và Prometheus
- **Instrumentation library**: Các công cụ như Micrometer cho ứng dụng Java tự động instrument các framework như Spring Boot, sinh telemetry data mà chỉ cần thay đổi code tối thiểu.
- **OpenTelemetry Protocol**: OTLP truyền telemetry data hiệu quả giữa các service, collector và backend.

OpenTelemetry giải quyết thách thức quan sát các hệ thống phân tán phức tạp bằng một giải pháp trung lập với vendor, tránh lock-in, hỗ trợ nhiều backend như Zipkin, Jaeger, Prometheus và ELK. Nó bảo đảm instrumentation chuẩn hóa, cho phép thu thập dữ liệu nhất quán giữa nhiều ngôn ngữ lập trình và framework. Ngoài ra, nó cung cấp observability đầy đủ bằng cách hỗ trợ log, metric và trace trong một framework thống nhất.

> **Vì sao nên tích hợp Micrometer và OpenTelemetry?**
>
> Tích hợp Micrometer và OpenTelemetry trong ứng dụng Spring Boot là chiến lược mạnh mẽ để đạt observability toàn diện. Micrometer thu các metric quan trọng, như HTTP request và hiệu năng JVM, với cấu hình tối thiểu. OpenTelemetry là data pipeline thống nhất, export các metric, trace và log này đến nhiều backend. Việc tích hợp này bảo đảm tầm nhìn đầy đủ bằng cách correlate metric với trace và log, giúp nhận diện và troubleshoot vấn đề hiệu năng hiệu quả. Ngoài ra, nó tránh vendor lock-in nhờ hỗ trợ nhiều nền tảng như Zipkin, Jaeger, Prometheus và ELK. Kết hợp sự dễ dùng của Micrometer với tính linh hoạt của OpenTelemetry tạo ra một giải pháp observability mở rộng được, bền vững trong tương lai, được thiết kế riêng cho các hệ thống phân tán hiện đại.

Đã hiểu rõ thế mạnh của Micrometer và OpenTelemetry, bước tiếp theo là thiết lập OpenTelemetry Collector.

#### Thiết lập OpenTelemetry Collector

**OpenTelemetry Collector** có sẵn qua file `docker-compose` trong thư mục `ch11/docker/observability`. Ở đây, ta sẽ phân tích cấu hình của nó.

Đoạn cấu hình sau là file `otel-collector-config.yml` dùng để cấu hình OpenTelemetry Collector:

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: "0.0.0.0:4318"
processors:
  cumulativetodelta: {}
  filter:
    metrics:
      exclude:
        match_type: regexp
        metric_names:
          - "jvm.gc.pause"
exporters:
  elasticsearch:
    endpoints: ["http://elasticsearch:9200"]
service:
  pipelines:
    metrics:
      receivers: [otlp]
      processors: [cumulativetodelta, filter]
      exporters: [elasticsearch]
```

OpenTelemetry Collector đóng vai trò pipeline trung tâm để thu thập, xử lý và export telemetry data đến các nền tảng observability đã chọn. Các phần sau nêu các component của nó và chức năng:

- **Khối receivers**: Khối `receivers` thu telemetry data gửi đến từ các nguồn. OTLP receiver lắng nghe telemetry data đến bằng giao thức HTTP trên port `4318` và chấp nhận request từ mọi network interface.
- **Khối processors**: Khối `processors` sửa đổi hoặc lọc telemetry data trước khi export. Processor `cumulativetodelta` chuyển các cumulative metric, như counter cứ tăng mãi, thành delta metric, chỉ theo dõi phần thay đổi giữa các lần export. Điều này hữu ích khi backend cần giá trị delta, tức giá trị thay đổi của một metric cụ thể, chẳng hạn mức dùng bộ nhớ trong một khoảng thời gian nhất định, thay vì giá trị tích lũy. Processor filter loại bỏ các metric cụ thể bằng cách khớp regular expression. Ở đây, các metric tên `jvm.gc.pause` bị loại khỏi export. Việc này thường để giảm nhiễu hoặc loại dữ liệu không liên quan.
- **Khối exporters**: Khối `exporters` gửi telemetry data đến các backend bên ngoài. Exporter `elasticsearch` gửi metric đến một instance Elasticsearch chạy tại http://elasticsearch:9200. Nhờ đó metric được lưu, tìm kiếm và trực quan hóa bằng các công cụ như Kibana.
- **Khối pipelines**: Một pipeline trong khối service định nghĩa cách dữ liệu chảy từ receiver qua processor đến exporter. Pipeline metrics này nhận telemetry data qua OTLP receiver, xử lý bằng processor `cumulativetodelta` và filter, rồi export kết quả đến Elasticsearch.

Khi OpenTelemetry Collector đã được cấu hình và sẵn sàng xử lý, export telemetry data, bước tiếp theo là refactor ứng dụng để hỗ trợ thu thập metric, cho phép tích hợp trơn tru với pipeline observability.

#### Refactor ứng dụng để hỗ trợ metric

Khi OpenTelemetry Collector đã được cấu hình và đang chạy, ta phải refactor một số chỗ trong ứng dụng để hỗ trợ metric. Cần thêm dependency `micrometer-registry-otlp` sau vào project:

```xml
<dependency>
  <groupId>io.micrometer</groupId>
  <artifactId>micrometer-registry-otlp</artifactId>
  <scope>runtime</scope>
</dependency>
```

Thư viện `micrometer-registry-otlp` cho phép Micrometer export metric bằng OTLP, tích hợp việc thu thập metric của Micrometer với hệ sinh thái OpenTelemetry. Nó cho phép gửi metric từ ứng dụng Spring Boot đến OpenTelemetry Collector, rồi collector chuyển tiếp dữ liệu đến các nền tảng monitoring như Elasticsearch, Prometheus hoặc Grafana.

Đoạn cấu hình sau là file `application.properties` với các thuộc tính liên quan đến việc export metric:

```properties
management.endpoints.web.exposure.include=*
management.otlp.metrics.export.enabled=true
management.otlp.metrics.export.url=http://localhost:4318/v1/metrics
management.otlp.metrics.export.step=10s
```

Hãy phân tích mục đích của từng thuộc tính:

- Thuộc tính `management.endpoints.web.exposure.include` bảo đảm mọi actuator endpoint được expose
- Thuộc tính `management.otlp.metrics.export.enabled` bật export metric qua OTLP. Nó bảo đảm ứng dụng được cấu hình để gửi dữ liệu metric đến backend tương thích OTLP
- Thuộc tính `management.otlp.metrics.export.url` chỉ định URL của OpenTelemetry Collector, nơi metric sẽ được gửi đến
- Thuộc tính `management.otlp.metrics.export.step` định nghĩa khoảng thời gian thu thập và gửi metric đến OTLP endpoint

Giờ hãy thiết lập cấu hình để trực quan hóa metric trong Kibana.

#### Cấu hình và trực quan hóa metric trong Kibana

Khi OpenTelemetry Collector và ứng dụng đấu giá trực tuyến đã hoạt động, hãy bắt đầu gửi request để sinh token. Giờ ta truy cập console Kibana để điều chỉnh và trực quan hóa metric của ứng dụng.

1. Truy cập Kibana qua URL http://localhost:5601.
2. Ở menu bên trái, bấm link **Stack Management** hoặc truy cập qua URL http://localhost:5601/app/management.
3. Ở menu bên trái, bấm **Data Views**, rồi bấm nút **Create data view** và điền các trường như trong *Hình 11.5*. Để kết thúc, bấm nút **Save data view to Kibana**.

![Hình 11.5: Thông tin data view](images/11-observability/fig-05.jpg)

*Hình 11.5: Thông tin data view*

4. Để xem metric, bấm menu hamburger và chọn link **Discover**. Màn hình Discover trong *Hình 11.6* hiển thị log đã lọc, chỉ cho thấy log của gateway services có HTTP status code 503.

![Hình 11.6: Kibana hiển thị log đã lọc](images/11-observability/fig-06.jpg)

*Hình 11.6: Kibana hiển thị log đã lọc*

Hãy phân tích màn hình **Discover** của Kibana để hiểu cách tận dụng nó:

- Ô 1 cho phép chọn index mà metric được cấu hình gửi đến.
- Ô 2 chứa các trường có thể dùng để lọc dữ liệu metric.
- Ô 3 là nơi bạn nhập bộ lọc bằng cú pháp KQL. Trong trường hợp này, ta dùng cú pháp KQL `resource.attributes.service.name : "gateway-services" and attributes.httpStatusCode : 503` để lọc các metric liên quan đến authentication services có system CPU usage vượt quá 0.3.
- Ô 4 hiển thị kết quả của bộ lọc.
- Ô 5 trực quan hóa dữ liệu theo thời gian.

Ứng dụng giờ đã có centralized logging và metric, cung cấp thông tin giá trị về sự kiện hệ thống và xu hướng hiệu năng. Với Kibana, ta có thể tạo dashboard tương tác cho thông tin thời gian thực về dữ liệu metric, giúp dễ trực quan hóa xu hướng, giám sát sức khỏe hệ thống và phát hiện bất thường. Khả năng truy vấn mạnh cùng các kiểu trực quan hóa tùy biến như biểu đồ, đồ thị và gauge giúp ta theo dõi **key performance indicator** (**KPI**) hiệu quả. Ngoài ra, Kibana hỗ trợ alerting, bảo đảm các team được thông báo khi metric vượt ngưỡng định sẵn, giúp chủ động xử lý sự cố. Tiếp theo, ta sẽ tập trung hiện thực pillar thứ ba của observability: trace.

### Quản lý trace với OpenTelemetry và Zipkin

Trong ứng dụng monolithic, mọi component kết nối chặt chẽ và thường chạy trong cùng một không gian bộ nhớ. Điều này giúp dễ hiểu, troubleshoot và theo dõi chuỗi hành động bằng log và metric. Có thể nhận diện vấn đề hiệu năng, lỗi hay sự cố bằng cách xem log hoặc phân tích metric trong cùng một hệ thống. Do đó, trace có ích nhưng không quá thiết yếu vì kết nối giữa các component đơn giản hơn.

Tracing là yếu tố cốt yếu để giám sát và chẩn đoán sự cố trong microservices. Do bản chất phân tán, một request thường tương tác với nhiều component. Tracing giúp nhận diện nút thắt hiệu năng, theo dõi lỗi và đóng góp vào observability của hệ thống. Nó cho phép các team thu được hiểu biết và bảo đảm độ tin cậy khi service mở rộng hoặc tiến hóa.

#### Tìm hiểu distributed tracing

Distributed tracing là phương pháp giám sát cách một request cụ thể di chuyển qua các component của hệ thống phân tán. Nó cho phép theo dõi hành trình của request giữa các hệ thống, giúp bảo đảm yêu cầu của người dùng được đáp ứng hiệu quả.

Distributed tracing được xây trên hai khái niệm cốt lõi:

- **Span ID**: Theo dõi từng request riêng lẻ. Mỗi request đến một service có một span ID duy nhất. Khi đi qua nhiều component, nhiều span ID hơn được sinh ra.
- **Trace ID**: Correlate các span và theo dõi một request đến khi nó đi qua các service tham gia xử lý nó.

*Hình 11.7* minh họa một request, làm nổi bật trace ID và các span liên quan.

![Hình 11.7: Luồng request giữa các service với trace ID và span ID](images/11-observability/fig-07.jpg)

*Hình 11.7: Luồng request giữa các service với trace ID và span ID*

Như minh họa trong *Hình 11.7*, khi một request được khởi tạo trong hệ thống phân tán, một trace ID được sinh ra để theo dõi toàn bộ vòng đời của request qua các service. Trong trace này, các span riêng được tạo cho mỗi tương tác với service, chẳng hạn bước chuyển từ service A sang service B, mỗi span đại diện cho một đơn vị công việc. Các span này, được định danh duy nhất là span ID = 1 và span ID = 2, được correlate dưới cùng một trace ID, cho cái nhìn toàn diện về luồng và thời gian của request trên toàn hệ thống. Giờ hãy tìm hiểu Zipkin, một hệ thống giúp ta làm distributed tracing.

#### Zipkin là gì?

**Zipkin** là một hệ thống distributed tracing thu thập và hiển thị dữ liệu trace. Nó ghi lại thông tin thời gian để troubleshoot vấn đề latency, giám sát luồng request và hiểu tương tác giữa các service. Zipkin cho cái nhìn toàn diện về cách request đi qua các service, giúp nhận diện nút thắt hoặc lỗi. Nó cũng chỉ ra latency bằng cách hiển thị thời gian xử lý và cho phép truyền tracing context trơn tru qua trace ID và span ID.

Nó còn có dependency diagram trực quan hóa luồng request được trace giữa các ứng dụng. Tính năng này hữu ích để nhận ra các mẫu, đường lỗi hoặc tương tác với các service lỗi thời.

Ứng dụng phải được instrument bằng tracer hoặc instrumentation library, như OpenTelemetry, để gửi dữ liệu đến Zipkin. Dữ liệu có thể được gửi qua HTTP hoặc message và lưu trong bộ nhớ hoặc trên một backend bền vững, như Elasticsearch.

Giờ hãy áp dụng kiến thức mới và thêm tracing vào ứng dụng đấu giá trực tuyến.

**Thiết lập Zipkin**

Giờ ta sẽ thêm pillar thứ ba và cuối cùng của observability: tracing. Hãy bắt đầu bằng việc cấu hình OpenTelemetry Collector. Đoạn cấu hình sau trình bày file `otel-collector-config.yml`:

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: "0.0.0.0:4318"
exporters:
  zipkin:
    endpoint: "http://zipkin:9411/api/v2/spans"
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp, zipkin]
```

Exporter `zipkin` được cấu hình để gửi dữ liệu trace đến Zipkin server. Khi một hệ thống distributed tracing thu thập dữ liệu trace, nó gửi dữ liệu đến Zipkin qua endpoint `/api/v2/spans`.

Pipeline `traces` định nghĩa cách xử lý trace. Nó chỉ định pipeline nhận dữ liệu trace từ receiver `otlp` rồi export đến các exporter `otlp` và `zipkin`. Nghĩa là dữ liệu trace sẽ được gửi đến một service khác qua giao thức OTLP và đến Zipkin server để trực quan hóa thêm.

Cấu hình này cho phép OpenTelemetry Collector nhận dữ liệu trace qua HTTP và export đến một OTLP endpoint và Zipkin. Điểm chính là Zipkin đóng vai trò exporter, cho phép dữ liệu trace được trực quan hóa qua giao diện của nó, hỗ trợ distributed tracing.

Zipkin đã được thêm vào file `docker-compose` để bật distributed tracing. Vì việc thiết lập đơn giản, ta sẽ không đi sâu vào chi tiết cấu hình, do chúng rất ít và không cần giải thích nhiều. Giờ hãy refactor các service để bật distributed tracing và ghi lại tương tác giữa chúng.

**Refactor ứng dụng để hỗ trợ trace**

Ta đã cấu hình OpenTelemetry Collector để làm việc với Zipkin; khi Zipkin đã chạy, hãy thêm các dependency cần thiết, Micrometer và OpenTelemetry, để bật distributed tracing:

```xml
<dependency>
  <groupId>io.micrometer</groupId>
  <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>
<dependency>
  <groupId>io.opentelemetry</groupId>
  <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>
```

- Dependency `micrometer-tracing-bridge-otel` đóng vai trò cầu nối giữa tracing API của Micrometer và backend của OpenTelemetry. Nó bật các tính năng tracing của Micrometer, như span, đồng thời truyền dữ liệu trace đến OpenTelemetry. Việc tích hợp này kết hợp API trung lập với vendor cho metric và trace của Micrometer với hệ thống theo dõi chuẩn hóa của OpenTelemetry. Nhờ đó, trace từ ứng dụng Spring Boot do Micrometer thu thập được export trơn tru qua các OpenTelemetry collector.
- Dependency `opentelemetry-exporter-otlp` cho phép ứng dụng gửi dữ liệu trace và metric đã thu thập đến một OTLP endpoint. Nó cho phép truyền trơn tru dữ liệu observability, gồm trace, metric và log, đến OpenTelemetry Collector hoặc các service tương thích OTLP khác. Giao thức OTLP bảo đảm giao tiếp nhất quán, hỗ trợ observability toàn diện bằng cách thu dữ liệu từ nhiều service, tập trung lại để xử lý tiếp và chuyển tiếp đến các backend như Zipkin, Prometheus hoặc Elasticsearch.

Đoạn cấu hình sau cho thấy các thuộc tính trong file `application.properties` cần để thiết lập tracing trong ứng dụng:

```properties
management.tracing.enabled=true
management.tracing.sampling.probability=1.0
management.otlp.tracing.endpoint=http://localhost:4318/v1/traces
```

Cấu hình này bật tracing trong ứng dụng qua thuộc tính `management.tracing.enabled`. Thuộc tính `management.tracing.sampling.probability` bảo đảm 100% request được sample và trace. Thuộc tính `management.otlp.tracing.endpoint` chỉ định endpoint mà dữ liệu trace sẽ được gửi đến, ở đây là OpenTelemetry Collector chạy cục bộ trên port `4318`. Thiết lập này bảo đảm mọi trace được ghi nhận và gửi đến tracing endpoint đã chỉ định để phân tích.

Việc cấu hình và refactor để trace các tương tác giữa các service đã hoàn tất. Giờ hãy trực quan hóa trace trong Zipkin.

**Trực quan hóa trace trong Zipkin**

Khi ứng dụng chạy, nó sẽ gửi trace và span, và ta có thể trực quan hóa chúng trong Zipkin. Hãy làm theo các bước sau:

1. Thực thi request **http://localhost:8072/authentication/v1/api/auth** để lấy token. Request đầy đủ có trên GitHub.
2. Truy cập Zipkin tại http://localhost:9411/zipkin. Sau đó bấm **RUN QUERY** để xem các request, như trong *Hình 11.8*.

![Hình 11.8: Zipkin hiển thị các request trong 15 phút gần nhất](images/11-observability/fig-08.jpg)

*Hình 11.8: Zipkin hiển thị các request trong 15 phút gần nhất*

3. Bấm nút **Show** để hiển thị tracing của một request. *Hình 11.9* trình bày màn hình traces với chi tiết của request. Nó bắt đầu từ gateway services, đi qua authentication services để lấy token. Màn hình cũng làm nổi bật tổng thời lượng của request và thời lượng của từng request giữa các service. Ta cũng thấy được trace ID của request gồm 13 span.

![Hình 11.9: Màn hình traces](images/11-observability/fig-09.jpg)

*Hình 11.9: Màn hình traces*

4. Bấm **Dependencies** ở phía trên để vào màn hình dependencies. *Hình 11.10* cho thấy dependency diagram của Zipkin, trực quan hóa tương tác giữa các microservice trong hệ thống. Biểu đồ này giúp bạn hiểu kiến trúc tổng thể và luồng dữ liệu, cho phép xác định cách các service kết nối và lần ra các nút thắt hoặc lỗi tiềm ẩn trong tương tác giữa chúng.

![Hình 11.10: Màn hình dependency giữa các service](images/11-observability/fig-10.jpg)

*Hình 11.10: Màn hình dependency giữa các service*

Giờ ứng dụng đấu giá trực tuyến đã áp dụng ba pillar của observability: log, metric và trace. Ta có thể trực quan hóa log và metric qua ELK, trace qua Zipkin. Giờ hãy xem xét một công cụ quan trọng khác cho observability: APM.

## Giới thiệu application performance monitoring

Trong khi ELK, Micrometer, OpenTelemetry và Zipkin là những công cụ xuất sắc cho logging, metric và tracing, APM là một lựa chọn thay thế cung cấp giải pháp tất cả trong một, toàn diện để giám sát hiệu năng ứng dụng. APM gồm khả năng cho log, metric, trace và thông tin hạ tầng, đòi hỏi ít công sức thủ công hơn và cung cấp chức năng sâu hơn. Nhưng chính xác thì APM là gì?

### APM là gì?

APM là tập hợp công cụ và thực hành để giám sát và quản lý hiệu năng cũng như tính sẵn sàng của ứng dụng phần mềm. Nó cung cấp thông tin thời gian thực về hành vi ứng dụng, theo dõi các metric như thời gian phản hồi, mức dùng tài nguyên (CPU, bộ nhớ và throughput), tỷ lệ lỗi và trải nghiệm người dùng. Bằng cách giám sát các component chính của ứng dụng, gồm server, database và frontend, APM giúp nhận diện nút thắt hiệu năng, chẩn đoán sự cố và bảo đảm trải nghiệm người dùng tối ưu.

Các công cụ APM thường thu metric, trace và log để cho cái nhìn đầy đủ về sức khỏe ứng dụng. Điều này giúp lập trình viên và team vận hành chủ động phát hiện vấn đề, như thời gian phản hồi bị trễ hay lỗi hệ thống, và xử lý trước khi chúng ảnh hưởng đến người dùng cuối. Ví dụ về công cụ APM gồm New Relic, Dynatrace và Datadog, tích hợp với nhiều môi trường để đưa ra phân tích chi tiết về hiệu năng ứng dụng. Ở đây, ta sẽ hiện thực observability bằng công cụ New Relic.

#### Hiện thực và trực quan hóa observability với New Relic

Để làm theo các bước này cần có tài khoản New Relic. Nếu chưa có, hãy tạo tài khoản và làm theo các bước thiết lập:

1. Truy cập URL [**https://one.newrelic.com**](https://one.newrelic.com/)[.](https://one.newrelic.com/)
2. Ở trang chính, bấm **All Entities** bên trái và làm theo các bước để thiết lập full stack observability trong môi trường của bạn.
3. Giờ hãy thiết lập New Relic Java agent. Để tải về, thực thi lệnh `curl` sau. Bạn có thể xem thêm thông tin trong tài liệu tại **https://docs.newrelic.com/install/java**.

```bash
curl -O https://download.newrelic.com/newrelic/java-agent/newrelic-agent/current/newrelic-java.zip
```

4. Giải nén file `newrelic-java.zip` đã tải.
5. Trong thư mục `newrelic` có file cấu hình tên `newrelic.yml`. Tạo sáu bản sao của `newrelic.yml` với các tên sau:
   1. `newrelic-authentication-services.yml`
   2. `newrelic-user-services.yml`
   3. `newrelic-service-discovery-services.yml`
   4. `newrelic-product-services.yml`
   5. `newrelic-gateway-services.yml`
   6. `newrelic-configuration-services.yml`

Trong các file cấu hình này, đổi các key sau: `license_key` và `app_name`. License key lấy được từ website New Relic, sau đó đặt `license_key` bằng license key của bạn. `app_name` phải tương ứng với tên ứng dụng ghi trong file. Ví dụ, với file `newrelic-authentication-services.yml`, `app_name` phải đặt là `authentication-services`.

6. Để chạy ứng dụng, ta phải truyền các tham số sau cho JVM: `javaagent`, chỉ đường dẫn đến New Relic agent, và `newrelic.config.file`, chỉ định file cấu hình cho New Relic agent. Sau đây là ví dụ dòng lệnh dùng để chạy authentication services:

```bash
java -javaagent:/path/to/newrelic/newrelic.jar -Dnewrelic.config.file=/path/to/newrelic/newrelic-authentication-services.yml -jar authentication-services.jar
```

7. Thực thi request `http://localhost:8072/authentication/v1/api/auth` vài lần; việc này sẽ gửi dữ liệu đến New Relic.
8. Khi ứng dụng khởi động, nó hiển thị log sau liên quan đến New Relic trên console, như trong *Hình 11.11*. Điều này nghĩa là New Relic agent đã được kích hoạt cho ứng dụng.

![Hình 11.11: Log về New Relic](images/11-observability/fig-11.jpg)

*Hình 11.11: Log về New Relic*

9. Truy cập website New Relic, bấm **APM & Services**, rồi chọn tên service để xem metric của nó, như minh họa trong *Hình 11.12*.

![Hình 11.12: Màn hình metric](images/11-observability/fig-12.jpg)

*Hình 11.12: Màn hình metric*

10. Bấm **Distributed tracing** rồi bấm vào request để xem tracing, như trong *Hình 11.13*.

![Hình 11.13: Màn hình distributed tracing](images/11-observability/fig-13.jpg)

*Hình 11.13: Màn hình distributed tracing*

11. Để xem log, bấm **Logs**, như trong *Hình 11.14*.

![Hình 11.14: Màn hình log](images/11-observability/fig-14.jpg)

*Hình 11.14: Màn hình log*

Là công cụ APM dạng SaaS hàng đầu, New Relic cung cấp các tính năng như log, metric, trace và giám sát trải nghiệm người dùng, là lựa chọn mạnh để đạt hiệu năng và độ tin cậy tối ưu trong môi trường phân tán.

Tóm lại, cả hai cách tiếp cận đều hợp lệ để hiện thực observability trong ứng dụng. Khi dùng ELK, Micrometer, OpenTelemetry và Zipkin, ta tận dụng các công cụ mã nguồn mở mạnh mẽ giúp nâng cao khả năng observability. Tuy nhiên, các công cụ này đòi hỏi nhiều cấu hình và quản lý thủ công hơn. Chúng linh hoạt và cho nhiều quyền kiểm soát hơn nhưng cũng có thể khiến việc hiện thực và quản lý khó khăn hơn.

Ngược lại, New Relic là giải pháp APM tất cả trong một, dùng được ngay, tích hợp sẵn log, metric và trace. Nó dễ thiết lập và sử dụng với cấu hình tối thiểu. Nó cung cấp observability trơn tru với các tính năng nâng cao và cần ít bảo trì hơn, nhưng tốn phí vì là giải pháp SaaS.

Việc dùng cả hai cách, công cụ APM song song với giải pháp observability mã nguồn mở, là thực hành phổ biến trên toàn cầu, đặc biệt ở các công ty ưu tiên observability vững chắc cho hệ thống. Tuy nhiên, xu hướng áp dụng có thể khác nhau: công cụ mã nguồn mở phổ biến hơn ở các tổ chức tập trung vào hiệu quả chi phí và tính linh hoạt, còn công cụ APM thường được ưa chuộng bởi những nơi coi trọng sự dễ tích hợp và hỗ trợ từ vendor.

## Tóm tắt

Chương này đã khám phá toàn diện observability trong các hệ thống phần mềm hiện đại, nhấn mạnh tầm quan trọng của tầm nhìn sâu trên toàn kiến trúc phân tán. Bạn đã học về ba pillar của observability, gồm log, metric và trace, và cách chúng góp phần giám sát hiệu năng và troubleshoot hệ thống. Chương cũng giải thích cách hiện thực observability bằng các công cụ như ELK cho centralized logging, Micrometer, OpenTelemetry cho metric, và Zipkin cho distributed tracing.

Ngoài ra, chương đã giới thiệu các chủ đề nâng cao như APM với New Relic. Chương trình bày cách tích hợp nó để có cái nhìn đầy đủ về hiệu năng ứng dụng trong môi trường phân tán, từ log đến trace.

Các khái niệm lý thuyết và chiến lược hiện thực thực tế của chương đã cho thấy cách tăng cường observability trong hệ thống phân tán để cải thiện độ tin cậy và hiệu năng của ứng dụng.

Trong ***Chương 12***, *Testing*, chúng tôi sẽ giới thiệu và nhấn mạnh tầm quan trọng của kiểm thử phần mềm. Ta sẽ khám phá testing pyramid, các loại kiểm thử khác nhau, các nguyên tắc của **Test-Driven Development** (**TDD**), cùng các công cụ và framework cho kiểm thử tự động.

## Câu hỏi

1. Observability trong các hệ thống phần mềm hiện đại là gì?
2. Ba pillar của observability là gì?
3. Log đóng góp vào observability như thế nào?
4. Metric đóng vai trò gì trong observability?
5. Vì sao trace thiết yếu trong hệ thống phân tán?
6. Monitoring truyền thống và observability khác nhau ở điểm nào?
