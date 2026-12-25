# Cloud Native Spring in Action — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Cloud Native Spring in Action* (Thomas Vitale, Manning, 2022). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/java/cloud-native-spring/` (không vào bản deploy). Code mẫu chính thức: [ThomasVitale/cloud-native-spring-in-action](https://github.com/ThomasVitale/cloud-native-spring-in-action).

## Chỗ sách in sai hoặc đã lỗi thời

Bản dịch giữ nguyên nội dung gốc; lộ trình đọc trong app nhắc nhiều chỗ dưới đây ở phần **Bẫy**. Danh sách soạn tháng 12/2026 trong lúc dịch, phần lớn chưa chạy thử lại; hãy kiểm tài liệu chính thức trước khi dựa vào.

- **Ch.1-2** Spring Boot 2.7 đã hết hỗ trợ OSS; Spring Native nay là hỗ trợ native image có sẵn trong Spring Boot 3; Paketo đã hỗ trợ ARM64 nên builder thomasvitale/java-builder-arm64 không còn cần.
- **Ch.2** tóm tắt nói Service expose ra ngoài cluster: ClusterIP mặc định chỉ trong cluster.
- **Ch.3** văn bản nói PUT tạo mới trả 201 nhưng Listing 3.10 trả 200; Listing 3.21 chú thích 2 và 3 bị đảo (2 là tên job, 3 là runs-on); field injection không bị deprecated, chỉ không được khuyến khích; javax.validation → jakarta.validation từ Boot 3; @MockBean → @MockitoBean từ Boot 3.4; các GitHub Action trong workflow đã cũ.
- **Ch.4** rebind @ConfigurationProperties do EnvironmentChangeEvent kích hoạt, không phải RefreshScopeRefreshedEvent.
- **Ch.5** Listing 5.21 ghi "Spring Boot JDBC", đúng là Spring Data JDBC; `NON NULL` đúng là NOT NULL; javax.* → jakarta.* ở Boot 3; Flyway 10+ cần thêm flyway-database-postgresql; PostgreSQL 14 đã hết hỗ trợ (11/2026).
- **Ch.6** eclipse-temurin:17 là image JDK (JRE là 17-jre); image chính thức tên postgres; từ Boot 3.2 JarLauncher ở org.springframework.boot.loader.launch và jarmode=tools thay layertools; docker-compose → docker compose, khoá version: đã bỏ.
- **Ch.7** Listing 7.2 chú thích 5 ghi "tên của Pod", đúng là tên container; output có AGE 3m94s không thể có; Boot 3.4 bật graceful shutdown mặc định; Kubeval → kubeconform; Octant archive.
- **Ch.8** Mono/Flux hiện thực Publisher&lt;T> chứ không phải Producer&lt;T>; Listing 8.25-8.26 timeout(..., Mono.empty()) hoàn tất rỗng nên retryWhen() không retry khi timeout; Retry.backoff tăng theo cấp số nhân; @DynamicProperties đúng là @DynamicPropertySource.
- **Ch.9** ConnectException là lớp con của IOException nên liệt kê cả hai là thừa; Listing 9.14 thiếu "- " trước name: RequestRateLimiter (YAML sai, repo đúng); spring.redis.* → spring.data.redis.*; Ingress NGINX đã ngừng bảo trì.
- **Ch.10** Listing 10.21 thiếu $ ở {spring.application.name}; "at-least-one" = at-least-once; @Transactional cùng transacted: true không bảo đảm atomic giữa R2DBC và RabbitMQ, cần transactional outbox.
- **Ch.11** Listing 11.13 đường dẫn đúng là spring.cloud.gateway.routes; CORS là Cross-Origin Resource Sharing; annotation đúng là @WebFluxTest; code trước Listing 11.2 đã dùng ReactiveClientRegistrationRepository khi chưa có client. Boot 3/Security 6: mvcMatchers → requestMatchers, oauth2ResourceServer(o -> o.jwt(...)), CSRF cho SPA cần CsrfTokenRequestHandler; Keycloak 26 đổi biến admin thành KC_BOOTSTRAP_ADMIN_USERNAME/PASSWORD.
- **Ch.12** Spring Security đọc claim scope/scp chứ không phải scopes; với Keycloak claim sub là UUID nên createdBy lưu UUID, không phải username; Password Grant bị loại khỏi OAuth 2.1; OrderRepositoryR2dbcTests chạy ở Order Service.
- **Ch.13** Listing 13.21 dòng level thiếu dấu " đóng (bản dịch đã thêm); tóm tắt ghi Tempo lưu metrics, đúng là traces; mvcMatchers → requestMatchers (Spring Security 6); Spring Cloud Sleuth → Micrometer Tracing (Boot 3).
- **Ch.14** Listing 14.11 SPRING_PROFILES_ACTIVE ghi prod, đúng là staging; `-- watch` đúng là `--watch`; muốn Kustomize đọc remote base thì repository phải public (sách ghi package); kubernetes-external-secrets → External Secrets Operator.
- **Ch.15** Listing 15.18 `sed -i 's/ref=[\w+]/.../'` sai: chỉ khớp một ký tự và làm mất `ref=` (nên là s/ref=[a-zA-Z0-9]*/ref=&lt;version>/); đường dẫn argocd ở 15.4.1 thiếu kubernetes/; patchesStrategicMerge đã deprecated, dùng patches; menu GitHub nay là "Secrets and variables > Actions".
- **Ch.16** Listing 16.3 nextInt(size() - 1) không bao giờ trả phần tử cuối, đúng là nextInt(size()); Listing 16.9 thiếu bean genreQuote và sai kiểu trả về (bản trong repo đúng); Spring Native đã ngừng, Spring Boot 3 hỗ trợ native sẵn, nativeBuild thay bằng nativeCompile; "AMPQ" = AMQP.
- **Phụ lục A** bảng A.2 `kubectl port-forward svc <service>` sai, đúng là svc/&lt;service>; Octant đã archive, Kubeval thay bằng kubeconform.
- **Phụ lục B** tên server polar-postgres trong văn bản nhưng lệnh tạo polar-db; đường dẫn thiếu kubernetes/; spring.redis.* → spring.data.redis.*.

## Ghi chú về khối code

- Dòng code bị cắt ở mép PDF được đối chiếu với repo chính thức; dòng dài bị sách ngắt bằng ➥ được nối lại thành một dòng.
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép.

## Mục lục

- [Chương 1. Giới thiệu về cloud native](01-introduction-to-cloud-native.md)
- [Chương 2. Pattern và công nghệ cloud native](02-cloud-native-patterns-and-technologies.md)
- [Chương 3. Bắt đầu phát triển cloud native](03-getting-started-with-cloud-native-development.md)
- [Chương 4. Quản lý externalized configuration](04-externalized-configuration-management.md)
- [Chương 5. Lưu trữ và quản lý dữ liệu trên cloud](05-persisting-and-managing-data-in-the-cloud.md)
- [Chương 6. Container hóa Spring Boot](06-containerizing-spring-boot.md)
- [Chương 7. Kiến thức nền tảng Kubernetes cho Spring Boot](07-kubernetes-fundamentals-for-spring-boot.md)
- [Chương 8. Reactive Spring: Resilience và scalability](08-reactive-spring-resilience-and-scalability.md)
- [Chương 9. API gateway và circuit breaker](09-api-gateway-and-circuit-breakers.md)
- [Chương 10. Ứng dụng event-driven và function](10-event-driven-applications-and-functions.md)
- [Chương 11. Security: Authentication và SPA](11-security-authentication-and-spa.md)
- [Chương 12. Security: Authorization và auditing](12-security-authorization-and-auditing.md)
- [Chương 13. Observability và monitoring](13-observability-and-monitoring.md)
- [Chương 14. Quản lý configuration và secret](14-configuration-and-secrets-management.md)
- [Chương 15. Continuous delivery và GitOps](15-continuous-delivery-and-gitops.md)
- [Chương 16. Serverless, GraalVM và Knative](16-serverless-graalvm-and-knative.md)
- [Phụ lục A. Thiết lập môi trường development](A-setting-up-your-development-environment.md)
- [Phụ lục B. Kubernetes trong production với DigitalOcean](B-kubernetes-in-production-with-digitalocean.md)
