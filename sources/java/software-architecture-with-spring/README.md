# Software Architecture with Spring — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Software Architecture with Spring* (Wanderson Xesquevixos, Packt). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/java/software-architecture-with-spring/` (không vào bản deploy). Code mẫu chính thức: [PacktPublishing/Software-Architecture-with-Spring](https://github.com/PacktPublishing/Software-Architecture-with-Spring).

## Chỗ sách in sai hoặc đã lỗi thời

Bản dịch giữ nguyên nội dung gốc; lộ trình đọc trong app nhắc nhiều chỗ dưới đây ở phần **Bẫy**. Danh sách soạn tháng 12/2026 trong lúc dịch, phần lớn chưa chạy thử lại; hãy kiểm tài liệu chính thức trước khi dựa vào.

- **Ch.1** BookPersistence khai báo save() nhưng implementation và client dùng saveBook(), code không compile; mục DIP gọi BookFormat, đúng là BookSaveFormat; chú thích Hình 1.9 "Pipe and server", đúng là pipe and filter; "in traffic" = "in transit".
- **Ch.2** nói không có chuẩn ADR, nhưng có template phổ biến Nygard, MADR.
- **Ch.3** "Moscow" = MoSCoW.
- **Ch.4** test đăng nhập mong redirect /home nhưng cấu hình defaultSuccessUrl("/products"); `@{...}` là link expression của Thymeleaf, không phải SpEL; SPA đọc CSRF token từ cookie cần CookieCsrfTokenRepository.withHttpOnlyFalse(); "simplify the integration" đúng là làm phức tạp.
- **Ch.5** CODE 11 OpenApiConfiguration có đoạn bị lặp (bản đúng trong repo); JwtService dùng jwtExpiration không khai báo và API jjwt cũ; tên property viết lẫn.
- **Ch.6** /actuator/httptrace → /actuator/httpexchanges từ Boot 3; permitAll không tự expose endpoint; openjdk:21-jdk-slim deprecated, dùng eclipse-temurin; docker build không build jar, phải mvn package trước; depends_on dạng đơn giản không chờ database sẵn sàng; số hình trong bài lệch một so với chú thích (6.12–6.15 và 6.11–6.14).
- **Ch.7** URL "http//:localhost:8761" sai (http://localhost:8761); property ...discovery.locator.enable đúng là enabled; slow call là lời gọi LÂU HƠN 1 giây chứ không phải tối đa 1 giây; CODE 24 thiếu thẻ &lt;dependency>; đổi property không tự nhận, phải refresh; @RefreshScope trên class application không refresh @Value ở bean khác.
- **Ch.8** Kafka mặc định là at-least-once, không phải đúng một lần; từ Kafka 2.4 message không key dùng sticky partitioner; key cố định key-bids dồn mọi message vào một partition; trusted.packages=* là rủi ro bảo mật; docker-compose nằm ở docker-resources/databases.
- **Ch.9** `docker-compose up –d` in bằng en-dash, gõ -d; SlackAlertFunction gọi .retrieve() thiếu thao tác kết thúc (.toBodilessEntity()).
- **Ch.10** tên class và thư mục code không khớp repo (RegisteredClientConfig/ClientManagementConfig, thư mục ch11); ví dụ SQL injection không "luôn true" như sách nói vì AND ưu tiên hơn OR; matcher là /adm/** nhưng giải thích ghi /admin/; authorizeRequests/antMatchers đã bị bỏ ở Spring Security 6 (authorizeHttpRequests/requestMatchers); OWASP Top 10 2021 không còn là bản mới nhất.
- **Ch.11** CODE 8 dùng exporter otlp mà không khai báo, collector không khởi động (repo có khai báo); giải thích KQL nói lọc authentication services có CPU > 0.3 nhưng câu query lọc gateway-services status 503.
- **Ch.12** sách nhắc UserJpaDatasourceIntegrationTest như đã trình bày nhưng không có; "HTTP Request Manager" của JMeter đúng là HTTP Header Manager; header traceparent bị cụt; @MockBean → @MockitoBean.
- **Ch.13** spring.redis.* → spring.data.redis.* ở Boot 3; CODE 7 thiếu dấu chấm trước fromSerializer; Parallel GC không còn là mặc định (G1 từ Java 9 trên máy server-class).
- **Ch.14** Secret mặc định chỉ base64, không mã hoá at rest; ExternalName phải là DNS name, không phải IP; ingress-nginx v1.11.3 dính CVE-2025-1974 và dự án đã ngừng bảo trì; Deployment MongoDB sách in autentication_db, repo dùng authentication_db; "IP ở bước 3" đúng là bước 4.
- **Ch.15** hai chỗ ghi Chapter 15 về Kubernetes, đúng là Chương 14; CODE 4, 5 có lệnh bị ngắt dòng, chép theo Jenkinsfile trong repo.

## Ghi chú về khối code

- Dòng code bị ngắt hoặc cắt do dàn trang được nối lại, đối chiếu với repo chính thức.
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép.

## Mục lục

- [Chương 1. Đi sâu vào Software Architecture](01-diving-into-software-architecture.md)
- [Chương 2. Quy trình ra quyết định trong Software Architecture](02-decision-making-processes-in-software-architecture.md)
- [Chương 3. Hiểu về System Context](03-understanding-the-system-context.md)
- [Chương 4. Monolithic Architecture](04-monolithic-architecture.md)
- [Chương 5. Client-Server Architecture](05-client-server-architecture.md)
- [Chương 6. Microservices Architecture](06-microservices-architecture.md)
- [Chương 7. Microservices Patterns với Spring Cloud](07-microservices-patterns-with-spring-cloud.md)
- [Chương 8. Event-Driven Architecture](08-event-driven-architecture.md)
- [Chương 9. Pipe-and-Filter và Serverless Architecture](09-pipe-and-filter-and-serverless-architecture.md)
- [Chương 10. Security](10-security.md)
- [Chương 11. Observability](11-observability.md)
- [Chương 12. Testing](12-testing.md)
- [Chương 13. Hiệu năng và Tối ưu hóa](13-performance-and-optimizations.md)
- [Chương 14. Orchestration với Kubernetes](14-orchestration-with-kubernetes.md)
- [Chương 15. Continuous Integration và Continuous Deployment](15-continuous-integration-and-continuous-deployment.md)
