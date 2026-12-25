// Đáp án mẫu cho câu tự kiểm — roadmap Spring trên cloud (cloudspring).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cloudspring/cnmodel": {
    a: "Cloud native là cách thiết kế và vận hành để tận dụng cloud, không phải danh sách công cụ. Container chỉ giải quyết việc đóng gói. Ứng dụng còn phải **scalable** theo chiều ngang (state không nằm trong process), **loosely coupled** (deploy được từng phần), **resilient** (một fault không thành failure người dùng thấy), **observable** (suy ra trạng thái bên trong từ đầu ra) và **manageable** (đổi hành vi từ bên ngoài, không build lại). Đi kèm là tự động hóa, continuous delivery và DevOps. Trước khi migrate, hỏi mục tiêu là tốc độ, resilience, quy mô hay chi phí: hệ thống ổn định, ít thay đổi có thể không đáng chuyển.",
    k: ["Năm thuộc tính: scalability, loose coupling, resilience, observability, manageability", "Container và microservices là phương tiện, không phải định nghĩa", "Quyết định theo mục tiêu và chi phí"],
  },
  "cloudspring/factors": {
    a: "Build một lần thì thứ đã qua test chính là thứ chạy ở production; build lại cho từng môi trường có thể cho ra dependency hay base image khác. 15-Factor tách **build**, **release** (artifact cộng cấu hình) và **run**; build và release là immutable nên rollback chỉ là chạy lại release cũ. Điều này đòi cấu hình và credential nằm ngoài code, process stateless và disposable, backing service gắn qua resource binding, và environment parity: cùng loại, cùng phiên bản database ở mọi môi trường. Phép thử cho cấu hình: công khai codebase ngay lúc này có lộ gì không.",
    k: ["Artifact đã test là artifact được chạy", "Release = build + cấu hình, bất biến", "Cấu hình và state nằm ngoài artifact và process"],
  },
  "cloudspring/service": {
    a: "Constraint chỉ là khai báo. Spring MVC chỉ chạy Bean Validation khi tham số `@RequestBody` được đánh dấu `@Valid`; thiếu nó thì object rỗng đi thẳng vào service. Lỗi validation nên được ánh xạ tập trung trong `@RestControllerAdvice` thành 400, cùng 404 và 422 cho lỗi nghiệp vụ. Giữ hành vi bằng `@WebMvcTest` với service được mock, unit test cho domain và vài `@SpringBootTest`. Sách dùng Boot 2.7; bản hiện hành dùng `jakarta.validation` thay `javax.validation` và từ 3.4 dùng `@MockitoBean` thay `@MockBean`.",
    k: ["Cần `@Valid` trên tham số", "Ánh xạ exception sang status tại một chỗ", "Slice test cho tầng web"],
  },
  "cloudspring/config": {
    a: "Tham số dòng lệnh thắng, rồi tới JVM system property, environment variable, cuối cùng là file. Giữa các file, file ngoài JAR thắng file trong JAR; trong cùng vị trí, file theo profile thắng file chung. Spring Cloud Config Server thêm một nguồn tập trung có version trong Git. Nó phải resilient: nhiều replica, `clone-on-start`, client bật `fail-fast` kèm retry, và không dùng `optional:` trên production. Push vào Git không tự đổi ứng dụng đang chạy: cần `/actuator/refresh`, Spring Cloud Bus hoặc khởi động lại.",
    k: ["Dòng lệnh > system property > environment variable > file", "Ngoài JAR thắng trong JAR", "Config Server cần fail-fast, retry và refresh chủ động"],
  },
  "cloudspring/persist": {
    a: "Trong rolling update, phiên bản cũ và mới cùng chạy trên một schema. Bản cũ không biết cột mới nên insert của nó vi phạm ràng buộc; dữ liệu có sẵn cũng không hợp lệ. Làm theo nhiều release: thêm cột nullable, code mới ghi nó, backfill, rồi mới đặt `NOT NULL`. Migration đã chạy không được sửa vì Flyway kiểm checksum trong `flyway_schema_history`. Test bằng đúng loại database qua Testcontainers, và dùng `@Version` để hai người sửa cùng lúc không đè nhau. Từ Flyway 10 cần thêm module `flyway-database-postgresql`.",
    k: ["Hai phiên bản chung một schema", "Thay đổi theo bước, backward compatible", "Không sửa migration đã áp dụng"],
  },
  "cloudspring/k8sconfig": {
    a: "Secret tách dữ liệu nhạy cảm thành object riêng để giới hạn quyền đọc, nhưng nội dung mặc định chỉ là Base64, không phải mã hóa; bật encryption at rest cũng không cho phép đưa manifest vào Git. Muốn version trong Git thì dùng Sealed Secrets, hoặc lấy từ secret manager qua External Secrets Operator. ConfigMap dùng cho dữ liệu không nhạy cảm; mount thành volume để Spring Boot đọc property file hoặc config tree. Kustomize quản lý base và overlay, `configMapGenerator` thêm hậu tố hash để mỗi thay đổi kích hoạt rolling restart. Overlay mới nên dùng `patches` thay `patchesStrategicMerge`.",
    k: ["Base64 không phải mã hóa", "Không commit Secret thô vào Git", "Base/overlay và hậu tố hash gây rollout"],
  },
  "cloudspring/image": {
    a: "Nếu chép fat JAR thành một layer thì cả JAR, gồm mọi dependency, phải đẩy lại. Với layered JAR, dependency, loader, snapshot dependency và application nằm riêng nên chỉ layer application đổi. Cloud Native Buildpacks (`bootBuildImage`) làm việc này sẵn; Dockerfile cho nhiều quyền hơn nhưng bạn phải tự làm multi-stage, user không phải root và cập nhật base image. Không để secret trong layer nào, vì xoá ở layer sau vẫn còn. Từ Boot 3.2, `-Djarmode=tools` thay `layertools` và `JarLauncher` đổi package.",
    k: ["Layer theo tần suất thay đổi", "Buildpacks hay Dockerfile là đánh đổi công sức và quyền kiểm soát", "Không chạy root, không để secret trong layer"],
  },
  "cloudspring/deploy": {
    a: "Tên Service được DNS của cluster phân giải thành IP cố định của Service, không phải IP Pod. kube-proxy chuyển kết nối tới một trong các Pod khớp selector đang sẵn sàng, nên Pod bị thay mà client không cần biết. Deployment khai báo desired state; controller giữ đủ số replica và `selector.matchLabels` phải khớp label của template. `port` là port Service công bố, `targetPort` là port của container. `ClusterIP` chỉ truy cập được trong cluster: khi phát triển dùng `kubectl port-forward`, từ ngoài thì qua Ingress.",
    k: ["DNS trả IP Service, kube-proxy chọn Pod", "Deployment duy trì desired state", "ClusterIP chỉ trong cluster"],
  },
  "cloudspring/dispose": {
    a: "Kubernetes gửi `SIGTERM` song song với việc gỡ Pod khỏi endpoint, nên trong một khoảng ngắn request mới vẫn tới Pod đang tắt. Thêm hook `preStop` chờ vài giây để thông tin định tuyến lan xong. Grace period của Spring cộng thời gian `preStop` phải nhỏ hơn grace period của Pod (mặc định 30 giây), nếu không sẽ bị `SIGKILL`. Chiều khởi động cần readiness probe và nhiều hơn một replica. Muốn scale in an toàn, ứng dụng phải stateless. Spring Boot 3.4 bật graceful shutdown mặc định.",
    k: ["`SIGTERM` và gỡ endpoint chạy song song", "`preStop` cộng shutdown phải vừa grace period", "Stateless và readiness probe"],
  },
  "cloudspring/devloop": {
    a: "Cài sẵn JDK, Docker, cluster local như minikube và các công cụ dòng lệnh theo phụ lục. Sau đó để Tilt theo dõi code: Tiltfile khai cách build image, manifest cần apply và port-forward, `tilt up` chạy cả chuỗi và cập nhật mỗi khi bạn sửa. Với minikube, image build ở máy phải được nạp bằng `minikube image load`. Kiểm manifest theo schema ngay ở commit stage; sách dùng Kubeval, nay thay bằng kubeconform, còn Octant đã archive.",
    k: ["Tilt: build, deploy và port-forward tự động", "Cluster local không thấy image ở máy nếu chưa nạp", "Kiểm manifest sớm bằng kubeconform"],
  },
  "cloudspring/reactive": {
    a: "Đặt `timeout` trước `retryWhen` để mỗi lần thử có giới hạn riêng, và để nó phát lỗi: fallback `Mono.empty()` ngay trong `timeout` làm stream hoàn tất rỗng nên không retry, đúng bẫy trong Listing 8.26. Câu trả lời hợp lệ như 404 được xử lý trước `retryWhen`. Retry có giới hạn, backoff tăng dần, chỉ cho thao tác idempotent. Fallback chung đặt cuối. WebFlux giúp scalability và hiệu quả tài nguyên chứ không làm một request nhanh hơn, và một lời gọi blocking trên event loop làm đứng nhiều request.",
    k: ["timeout, xử lý 404, retryWhen, fallback", "Chỉ retry thao tác idempotent", "Không block event loop"],
  },
  "cloudspring/gateway": {
    a: "Ở closed, breaker ghi kết quả trong một sliding window; tỷ lệ lỗi vượt ngưỡng thì chuyển open và trả fallback hoặc lỗi ngay, không gọi downstream. Sau thời gian chờ, nó sang half-open, cho một số lời gọi thăm dò: ổn thì đóng, không thì mở lại. Ở gateway còn có retry cho GET lỗi 5xx, time limiter và rate limiter token bucket trên Redis để giới hạn dùng chung giữa các replica; Redis chết thì request vẫn đi qua. Sách dùng Ingress NGINX, nay đã ngừng bảo trì, nên chọn controller khác; property Redis nay là `spring.data.redis.*`.",
    k: ["Ngưỡng lỗi trên sliding window", "Half-open thăm dò trước khi đóng", "Retry, time limiter, rate limit phối hợp"],
  },
  "cloudspring/events": {
    a: "RabbitMQ giao at-least-once, nên một message có thể đến lại sau lỗi; xử lý hai lần phải cho cùng kết quả, ví dụ đặt trạng thái `DISPATCHED` thay vì cộng dồn. Khai consumer `group` để mỗi message chỉ do một instance xử lý, cấu hình retry và dead-letter queue. Ghi database và gửi broker là hai thao tác riêng: publish thất bại sau khi commit thì event mất. `@Transactional` cùng transacted producer không làm R2DBC và RabbitMQ atomic; nếu không được mất event thì dùng transactional outbox.",
    k: ["At-least-once nên cần idempotency", "Group và dead-letter queue", "Outbox cho dual write"],
  },
  "cloudspring/authn": {
    a: "Code chạy trong trình duyệt không giữ được bí mật, nên để Edge Service làm Client: nó chuyển người dùng sang Keycloak, nhận authorization code, đổi lấy token qua kênh backend và giữ token phía server. SPA chỉ có session cookie. Vì cookie được gửi tự động, phải bật CSRF; request chưa đăng nhập trả 401 thay vì 302; đăng xuất phải gửi tiếp tới Keycloak bằng RP-Initiated Logout. Trên Spring Security 6, CSRF cho SPA còn cần `CsrfTokenRequestHandler`.",
    k: ["Token không ra trình duyệt", "Session cookie kéo theo CSRF", "401 cho Ajax và đăng xuất cả ở Keycloak"],
  },
  "cloudspring/authz": {
    a: "Keycloak đưa claim `roles` vào token; Edge Service dùng `TokenRelay` gắn Access Token vào request downstream. Resource Server kiểm chữ ký bằng khóa công khai từ JWK Set cùng thời hạn, rồi `JwtAuthenticationConverter` đọc `roles` thành authority `ROLE_...` để `hasRole` so khớp. Không cấu hình thì chỉ có `SCOPE_...` từ claim `scope`/`scp`. Thiếu token là 401, thiếu quyền là 403. Slice test với `jwt()` bỏ qua converter nên cần integration test với Keycloak thật; trên Security 6 dùng `requestMatchers`.",
    k: ["TokenRelay chuyển Access Token", "Converter đổi claim thành `ROLE_`", "401 khác 403, test cả token thật"],
  },
  "cloudspring/ownership": {
    a: "Role không đủ; phải lọc theo chủ sở hữu, lấy danh tính từ security context chứ không từ tham số client gửi. `ReactiveAuditorAware` hoặc `AuditorAware` cấp giá trị cho `@CreatedBy` và `@LastModifiedBy`, rồi query như `findAllByCreatedBy` chỉ trả dữ liệu của người gọi. Bộ lọc chỉ bảo vệ đường dùng nó, nên rà mọi method đọc khác và viết test với hai người dùng. Với Keycloak, `sub` là UUID. Cột audit thêm vào bảng đang chạy cần đi qua hai release mới đặt `NOT NULL`.",
    k: ["Lọc theo danh tính từ token", "Mọi đường đọc đều phải được bảo vệ", "Auditing qua `AuditorAware`"],
  },
  "cloudspring/observe": {
    a: "Metric trong Prometheus cho biết service và route nào chậm, từ lúc nào. Trace trong Tempo cho thấy span nào chiếm thời gian. Trace ID trong log dẫn sang đúng các dòng log trong Loki. Ứng dụng ghi log ra stdout, công bố metric qua Actuator và Micrometer, tạo trace bằng OpenTelemetry Java Agent hoặc Micrometer Tracing trên Boot 3. Health tách làm hai: liveness không phụ thuộc hệ thống ngoài, readiness chỉ gồm phụ thuộc mà thiếu nó thì không phục vụ được. Không để lộ `env` hay `heapdump`.",
    k: ["Metric, trace, log nối bằng trace ID", "Liveness khác readiness", "Bảo vệ endpoint Actuator"],
  },
  "cloudspring/deliver": {
    a: "Commit stage build, test, quét và publish image gắn Git commit hash. Acceptance stage deploy đúng image đó vào môi trường giống production để kiểm chức năng và phi chức năng, chỉ quan tâm bản mới nhất nhờ concurrency control. Production stage cập nhật manifest với version đó. Overlay production đặt memory request bằng limit vì vượt limit là `OOMKilled`, còn CPU chỉ bị throttle. Chọn rolling, blue/green hay canary theo rủi ro và khả năng rollback.",
    k: ["Cùng một image qua mọi stage", "Commit hash để truy vết", "Request/limit bộ nhớ khác CPU"],
  },
  "cloudspring/gitops": {
    a: "Agent trong cluster như Argo CD tự pull desired state từ Git và reconcile liên tục, nên pipeline không cần credential vào cluster, thay đổi tay bị phát hiện là drift, và rollback là revert commit. Bốn nguyên tắc: declarative, có version và immutable, pull tự động, reconcile liên tục. Manifest phải ghim image và base theo commit hash; `latest` hay `ref=main` làm mất truy vết. Secret không nằm thô trong repository. Lệnh `sed` in trong sách bị sai, hãy kiểm kết quả thay thế.",
    k: ["Cluster kéo, pipeline không đẩy", "Git là nguồn sự thật, reconcile liên tục", "Ghim version, không dùng `latest`"],
  },
  "cloudspring/production": {
    a: "Cluster, database và cache chuyển sang dịch vụ được quản lý, nên bạn không chạy PostgreSQL hay Redis trong Pod nữa mà cấp thông tin kết nối qua Secret. Image kéo từ registry thật, cần quyền truy cập. Ingress controller tạo load balancer công khai, kèm việc lo DNS, TLS và giới hạn endpoint như `/actuator`. Phải theo dõi chi phí và xoá tài nguyên khi thử xong. Phụ lục dùng DigitalOcean; vài tên và đường dẫn trong đó in sai, property Redis nay là `spring.data.redis.*`.",
    k: ["Dùng data service được quản lý", "Secret, registry và ingress thật", "Chi phí và dọn tài nguyên"],
  },
  "cloudspring/serverless": {
    a: "Khi traffic thưa hoặc đột biến và việc giữ replica nhàn rỗi tốn kém, khởi động phải gần tức thì. Native image biên dịch AOT, khởi động nhanh và ít bộ nhớ, đổi lại build lâu, phải cấu hình cho reflection và proxy động, và không có tối ưu JIT lúc chạy. Knative Service thay Deployment, Service và autoscaling bằng một object, có revision và chia traffic; `minScale` giữ replica khi không chịu được cold start. Spring Native đã ngừng: dùng hỗ trợ native của Spring Boot 3 với `nativeCompile`.",
    k: ["Đổi thời gian build và tương thích lấy khởi động nhanh", "Cold start quyết định `minScale`", "Spring Boot 3 thay Spring Native"],
  },
};
