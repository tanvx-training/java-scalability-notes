// Lộ trình đọc Software Architecture with Spring (Packt) — tuần 6–10, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const saspringWeeksPart2 = [
  {
    id: "sa-w6",
    week: "Tuần 6",
    title: "Pipe and filter với Spring Batch, serverless với Spring Cloud Function",
    goal: "Dựng được một batch job chunk-oriented chạy lại được và một function deploy được cả cục bộ lẫn trên AWS Lambda, biết khi nào không nên dùng hai style này.",
    practice: "Viết một job Spring Batch đọc Users.csv vào PostgreSQL theo chunk 100, rồi chạy nó hai lần liên tiếp. Ghi lại lỗi hoặc dữ liệu trùng xảy ra, nội dung các bảng batch_, và sửa writer để chạy lại nhiều lần vẫn cho kết quả đúng.",
    resources: [
      { label: "Chương 9 — Pipe-and-Filter và Serverless Architecture", href: "#/docs/saspring-09" },
      { label: "GitHub — mã nguồn chương 9", href: "https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch9" },
      { label: "Slack — Incoming webhooks", href: "https://api.slack.com/messaging/webhooks" },
    ],
    items: [
      {
        id: "sa-w6-1",
        text: "Khi nào dùng pipe and filter, và domain language của Spring Batch",
        lesson: `**Mục tiêu.** Quyết định được một bài toán có hợp pipe and filter không, và nối đúng các khái niệm \`Job\`, \`Step\`, \`JobRepository\`.

**Đọc.** [Nên dùng pipe and filter architecture ở đâu](#/docs/saspring-09) — ví dụ lệnh \`cat | grep | sort | uniq\`, ETL, CI/CD, batch. [Nên tránh pipe and filter architecture ở đâu](#/docs/saspring-09), ghi đủ năm trường hợp. [Khám phá Spring Batch](#/docs/saspring-09): chunk-oriented processing, restart, các khái niệm \`JobLauncher\` đến \`JobRepository\` và Hình 9.2. [Spring Batch khớp với pipe and filter architecture như thế nào?](#/docs/saspring-09).

**Bẫy.** Coi mỗi \`Step\` luôn là một filter nhận output của step trước. Trong ví dụ của chương, mỗi step đọc một file CSV riêng; luồng filter rõ nhất nằm bên trong step: reader, processor, writer. Cũng đừng dùng H2 cho \`JobRepository\` ở production, sách khuyên relational database bền vững.

**Tự kiểm tra.** Năm trường hợp nào nên tránh pipe and filter? \`JobRepository\` lưu gì và nhờ đó làm được gì?`,
      },
      {
        id: "sa-w6-2",
        text: "Hiện thực job ETL: reader, processor, writer, step, job",
        lesson: `**Mục tiêu.** Viết được một chunk step 100 item và giải thích vai trò của \`@StepScope\` cùng job parameter.

**Đọc.** [Case study đấu giá trực tuyến](#/docs/saspring-09): Hình 9.3, vì sao không truy vấn thẳng database của microservice. [Hiện thực ItemReader](#/docs/saspring-09): \`FlatFileItemReader\`, \`DelimitedLineTokenizer\`, \`@StepScope\`, \`jobParameters['usersFile']\`. [Hiện thực ItemProcessor](#/docs/saspring-09), [Hiện thực ItemWriter](#/docs/saspring-09) (\`batchUpdate\` của \`JdbcTemplate\`), [Hiện thực Step](#/docs/saspring-09), [Hiện thực Job](#/docs/saspring-09), [Hiện thực JobLauncher](#/docs/saspring-09): \`@Scheduled\` mỗi 60 giây, timestamp làm parameter, và các bảng tiền tố \`batch_\` ở Hình 9.6.

**Bẫy.** Lệnh \`docker-compose up –d\` in bằng en-dash; gõ \`-d\`. Job chạy mỗi 60 giây với timestamp mới nên mỗi lần là một lần chạy mới, nạp lại cùng file; writer chỉ \`INSERT\`, nên dễ lỗi khóa hoặc trùng dữ liệu. Đoạn sau của chương lại nói quy trình batch chạy mỗi ngày một lần.

**Tự kiểm tra.** Vì sao reader cần \`@StepScope\`? Với \`chunk(100, transactionManager)\`, dữ liệu được ghi thế nào?`,
      },
      {
        id: "sa-w6-3",
        text: "FaaS và Spring Cloud Function",
        lesson: `**Mục tiêu.** Nêu được hai thách thức của FaaS và viết cùng một logic dưới dạng \`Consumer\`, \`Supplier\`, \`Function\`.

**Đọc.** [Khám phá serverless architecture với FaaS](#/docs/saspring-09) và [Thách thức của FaaS](#/docs/saspring-09): cold start, provisioned concurrency, vendor lock-in. [Khám phá Spring Cloud Function](#/docs/saspring-09): năm tính năng. [Hiện thực cảnh báo với Spring Cloud Function](#/docs/saspring-09): lý do chọn FaaS cho cảnh báo sau batch, class \`SlackAlertFunction\` và ba kiểu function \`Consumer\`, \`Supplier\`, \`Function\`. [Kiểm thử ứng dụng](#/docs/saspring-09): gọi bằng Postman, xem Hình 9.8, 9.9.

**Bẫy.** Code gọi \`.retrieve()\` rồi dừng, thiếu thao tác kết thúc như \`.toBodilessEntity()\`. Request không được gửi mà chương trình, dù chẳng làm gì, vẫn in "Message sent!". Portability của Spring Cloud Function cũng không xóa hết lock-in: deploy AWS vẫn cần adapter, plugin đóng gói và handler riêng.

**Tự kiểm tra.** \`Consumer\`, \`Supplier\`, \`Function\` khác nhau về input và output ra sao? Vì sao cảnh báo sau batch hợp với FaaS?`,
      },
      {
        id: "sa-w6-4",
        text: "Deploy function lên AWS Lambda",
        lesson: `**Mục tiêu.** Liệt kê được những thay đổi cần có để cùng function đó chạy trên Lambda.

**Đọc.** [Deploy ứng dụng lên AWS](#/docs/saspring-09): ba dependency (\`aws-lambda-java-core\`, \`spring-cloud-function-adapter-aws\`, \`aws-lambda-java-events\`), \`maven-shade-plugin\` với thin layout, property \`spring.cloud.function.definition\`. Rồi [Thực hiện deployment ứng dụng lên AWS](#/docs/saspring-09): Java 21, upload file jar đuôi \`-aws.jar\`, sửa Handler (Hình 9.13), chạy tab Test và xem log (Hình 9.15). Đối chiếu lại [Thách thức của FaaS](#/docs/saspring-09) khi nhìn thời gian chạy trong log.

**Bẫy.** Giữ nguyên Handler mặc định của Lambda thì function Spring không được gọi; handler phải là \`FunctionInvoker::handleRequest\` của adapter. Log báo thành công chưa chắc Slack nhận message: với code thiếu \`.toBodilessEntity()\`, hãy kiểm tra ngay trên kênh. Đừng để webhook URL nằm trong code hay Git, vì ai có URL là đăng được message vào kênh.

**Tự kiểm tra.** Khi ứng dụng có ba function, Lambda biết gọi function nào? Handler được đặt là gì?`,
      },
    ],
  },
  {
    id: "sa-w7",
    week: "Tuần 7",
    title: "Security: phòng thủ ứng dụng và OAuth2/OIDC",
    goal: "Phân loại được mối đe dọa của một API theo STRIDE, chọn đúng OAuth2 grant type và vẽ lại được luồng authorization code giữa client, authorization server và resource server.",
    practice: "Chọn một API bạn đang bảo trì và lập bảng STRIDE sáu dòng: mỗi loại ghi một kịch bản cụ thể, biện pháp đang có và khoảng trống. Sau đó vẽ luồng lấy token của client chính gọi API đó, ghi grant type đang dùng và nói vì sao nó phù hợp hay không.",
    resources: [
      { label: "Chương 10 — Security", href: "#/docs/saspring-10" },
      { label: "RFC 6749 — The OAuth 2.0 Authorization Framework", href: "https://datatracker.ietf.org/doc/html/rfc6749" },
      { label: "NIST — Zero Trust Architecture", href: "https://www.nist.gov/publications/zero-trust-architecture" },
    ],
    items: [
      {
        id: "sa-w7-1",
        text: "Phòng thủ cơ bản: encryption, chống DoS, injection, XSS và CSRF",
        lesson: `**Mục tiêu.** Với mỗi mối đe dọa trong danh sách dữ liệu lộ, DoS, SQL Injection, XSS, CSRF, nêu được cơ chế phòng thủ và chỗ đặt nó trong một ứng dụng Spring.

**Đọc.** [Bảo vệ dữ liệu](#/docs/saspring-10) — nhớ cặp at rest (AES, symmetric) và in transit (TLS), cùng công cụ Spring nối vào: JCE, BCrypt, AWS KMS, Vault. [Phòng thủ trước tấn công DoS](#/docs/saspring-10) có năm chiến lược; phân biệt rate limiting với request throttling. [Làm sạch đầu vào](#/docs/saspring-10) và [Encode đầu ra](#/docs/saspring-10): dừng ở đoạn \`JdbcTemplate\` dùng \`?\` và \`th:text\` của Thymeleaf. [Ngăn chặn CSRF](#/docs/saspring-10) ngắn, đọc hết.

**Bẫy.** Đoạn \`antMatchers("/adm/**").hasIpAddress(...)\` được giải thích là bảo vệ \`/admin/\`, nhưng matcher thực tế là \`/adm/**\`. Ngoài ra \`authorizeRequests\` và \`antMatchers\` đã bị bỏ ở Spring Security 6, nay dùng \`authorizeHttpRequests\` và \`requestMatchers\`. Câu SQL injection mẫu cũng không "luôn đúng" như sách nói: \`AND\` ưu tiên hơn \`OR\`, nên điều kiện password vẫn còn tác dụng; kẻ tấn công cần thêm comment để cắt phần sau. Cuối cùng, đừng tắt CSRF theo thói quen: sách chỉ coi là không cần với microservice stateless dùng token.

**Tự kiểm tra.** Input validation và output encoding chặn những tấn công nào ở hai đầu khác nhau? Khi nào tắt CSRF protection là chấp nhận được?`,
      },
      {
        id: "sa-w7-2",
        text: "ZTA, STRIDE, OWASP Top 10 và quản lý lỗ hổng",
        lesson: `**Mục tiêu.** Dùng được STRIDE để rà một thiết kế và biết OWASP Top 10, ZTA đóng vai trò gì bên cạnh nó.

**Đọc.** [Giới thiệu ZTA](#/docs/saspring-10) — nắm câu "never trust, always verify", principle of least privilege và các thành phần như microsegmentation, xác minh danh tính mạnh. [Tìm hiểu threat modeling](#/docs/saspring-10) là phần trọng tâm: học thuộc sáu chữ STRIDE và quy trình xác định tài sản, attack vector, tác nhân đe dọa, chiến lược giảm thiểu. Mỗi loại hãy tự gắn một ví dụ từ hệ đấu giá. [OWASP](#/docs/saspring-10) liệt kê mười rủi ro của bản 2021; đọc kỹ mục 1, 4, 6 và 10, đồng thời đọc đoạn cuối về vulnerability management với Dependabot, WhiteSource, Clair.

**Bẫy.** Sách gọi bản 2021 là phiên bản mới nhất; điều này đã cũ, OWASP đã có bản mới hơn, nên coi danh sách ở đây là mốc để học rồi đối chiếu với trang OWASP hiện hành. Đừng coi Top 10 là checklist đầy đủ: nó chỉ nêu các rủi ro nghiêm trọng nhất. Đừng nghĩ ZTA là một sản phẩm: sách mô tả nó là security framework giả định mối đe dọa có cả trong lẫn ngoài mạng.

**Tự kiểm tra.** Một người dùng thường gọi được API quản trị và xóa sản phẩm: tình huống này ứng với loại nào trong STRIDE và mục nào của OWASP Top 10? Repudiation được giảm thiểu bằng gì?`,
      },
      {
        id: "sa-w7-3",
        text: "Authentication, authorization và các grant type của OAuth2, OIDC",
        lesson: `**Mục tiêu.** Phân biệt rõ authentication với authorization, và chọn được grant type cho bốn loại client: web phía server, SPA, job máy-với-máy, smart TV.

**Đọc.** [Làm rõ entity và identity](#/docs/saspring-10) lướt, chỉ cần Bảng 10.1. [Tìm hiểu authentication và authorization](#/docs/saspring-10) — để ý khác nhau giữa basic, digest và token-based. [Khám phá framework OAuth2](#/docs/saspring-10): tự vẽ lại Hình 10.1 với bốn tác nhân, rồi nối access token với refresh token. [Tìm hiểu các grant type](#/docs/saspring-10) là phần đáng đọc chậm nhất: sáu loại, nhất là authorization code với PKCE. Kết bằng [OIDC liên quan đến OAuth2 như thế nào?](#/docs/saspring-10): scope \`openid\` và ID token là khác biệt chính.

**Bẫy.** Gọi OAuth2 là giao thức đăng nhập. Sách nói OAuth2 là framework cho authorization; authentication là phần OIDC bổ sung bằng ID token. Đừng dùng implicit grant: sách nói nó đã deprecated, thay bằng authorization code với PKCE. ROPC cũng không được khuyến khích. Base64 trong basic authentication chỉ là encode, không phải mã hóa, nên bắt buộc đi kèm HTTPS.

**Tự kiểm tra.** Ứng dụng di động cần đọc hồ sơ người dùng và biết người đó là ai: bạn chọn grant type nào, và phải xin thêm scope gì để có ID token?`,
      },
      {
        id: "sa-w7-4",
        text: "Dựng ba thành phần: authorization server, client và resource server",
        lesson: `**Mục tiêu.** Chỉ ra được cấu hình nào ở authorization server phải khớp với cấu hình nào ở client, và resource server kiểm tra JWT bằng gì.

**Đọc.** [Định nghĩa và mục tiêu của hệ thống](#/docs/saspring-10) cho Hình 10.2 và ba bước luồng. [Hiện thực authorization server](#/docs/saspring-10) — đọc sáu bước, rồi soi hai \`SecurityFilterChain\` (\`@Order(1)\` và \`@Order(2)\`), \`RegisteredClient\` và cặp khóa RSA trong \`JwtTokenConfig\`. [Hiện thực ứng dụng client](#/docs/saspring-10): so \`application.yaml\` với client đã đăng ký. [Hiện thực resource server](#/docs/saspring-10): chỉ cần \`issuer-uri\`. Chạy thử theo [Kiểm thử luồng authentication và authorization](#/docs/saspring-10).

**Bẫy.** Luồng ở Hình 10.2 nói resource server kiểm tra token với authorization server, dễ hiểu là gọi hỏi mỗi request. Phần hiện thực cho thấy resource server lấy public key qua \`issuer-uri\` rồi tự xác minh chữ ký; private key không rời authorization server. Đoạn mã đặt class là \`RegisteredClientConfig\` nhưng lời giải thích gọi \`ClientManagementConfig\`. Bước kiểm thử trỏ tới thư mục \`ch11\` dù đang ở chương 10. Mẫu dùng client in-memory và secret \`secret\`, chỉ hợp để học.

**Tự kiểm tra.** Nếu đổi \`redirect-uri\` ở client mà không đổi ở authorization server thì phần nào không khớp? Resource server cần khóa nào để tin một token?`,
      },
    ],
  },
  {
    id: "sa-w8",
    week: "Tuần 8",
    title: "Observability và testing",
    goal: "Lần được một request chậm qua log, metric và trace, và xếp được mỗi test của một service vào đúng tầng test pyramid kèm lý do chọn công cụ.",
    practice: "Chọn một endpoint của dịch vụ bạn đang làm. Ghi ra log, metric và trace hiện có cho nó và câu hỏi nào chưa trả lời được. Sau đó viết một integration test bằng Testcontainers cho một custom query đi qua endpoint đó, đặt tên theo given-when-then và chạy cho pass.",
    resources: [
      { label: "Chương 11 — Observability", href: "#/docs/saspring-11" },
      { label: "Chương 12 — Testing", href: "#/docs/saspring-12" },
      { label: "Apache JMeter — tải về", href: "https://jmeter.apache.org/download_jmeter.cgi" },
    ],
    items: [
      {
        id: "sa-w8-1",
        text: "Ba pillar của observability và centralized logging với ELK",
        lesson: `**Mục tiêu.** Phân biệt observability với monitoring truyền thống, và vẽ được đường đi của một log message từ service đến màn hình Kibana.

**Đọc.** [Observability là gì?](#/docs/saspring-11) — đọc kỹ ví dụ request 50 mili giây, vì nó cho thấy log, metric và trace trả lời ba câu khác nhau; xem Hình 11.1. [Quản lý log với ELK](#/docs/saspring-11): vai trò của Elasticsearch, Logstash, Kibana (danh sách tính năng dài, lướt), rồi Hình 11.2. Trong phần thiết lập, dừng ở \`logstash.conf\` (TCP port \`5000\`, \`json_lines\`, index theo ngày) và \`logback-spring.xml\` dùng \`LogstashTcpSocketAppender\`.

**Bẫy.** Nghĩ observability chỉ là monitoring đổi tên. Sách nói monitoring theo dõi các metric định sẵn theo ngưỡng, còn observability cho phép truy nguyên nhân gốc từ đầu ra bên ngoài mà không phải viết thêm code. Cũng đừng nghĩ có ELK là xong: log mẫu chỉ là hai dòng START và END, chưa mang ID của người dùng hay request, nên muốn lần theo một request qua nhiều service cần trace ở mục sau. Người dùng macOS phải tắt AirPlay Receiver vì nó chiếm port \`5000\`.

**Tự kiểm tra.** Request đột nhiên chậm: pillar nào cho biết chậm so với bình thường, và pillar nào cho biết thời gian mất ở service nào?`,
      },
      {
        id: "sa-w8-2",
        text: "Metric, distributed tracing và lựa chọn APM",
        lesson: `**Mục tiêu.** Mô tả được pipeline receiver, processor, exporter của OpenTelemetry Collector, giải thích trace ID khác span ID, và cân được giải pháp mã nguồn mở với APM.

**Đọc.** [Quản lý metric với Micrometer và OpenTelemetry](#/docs/saspring-11): dừng ở file \`otel-collector-config.yml\` (\`cumulativetodelta\`, filter bỏ \`jvm.gc.pause\`) và bốn property \`management.otlp.metrics.export\`. [Quản lý trace với OpenTelemetry và Zipkin](#/docs/saspring-11): Hình 11.7 cho trace ID và span ID, hai dependency tracing, và \`sampling.probability=1.0\`; trace mẫu ở Hình 11.9 có 13 span. [Giới thiệu application performance monitoring](#/docs/saspring-11): đọc đoạn so sánh cuối, lướt các bước New Relic.

**Bẫy.** Cấu hình trace mẫu liệt kê exporter \`otlp\` trong pipeline nhưng không khai báo nó ở khối \`exporters\`; chép nguyên thì collector không khởi động (repo của sách có khai báo). Câu KQL ở phần metric được giải thích là lọc authentication services có CPU trên 0.3, nhưng thực ra lọc \`gateway-services\` với status 503. Đừng mang sampling 100% lên production mà không cân chi phí.

**Tự kiểm tra.** Một request đi qua hai service sinh ra mấy trace ID và span ID theo mô hình Hình 11.7? Khi nào bạn chọn New Relic thay cho bộ công cụ mã nguồn mở?`,
      },
      {
        id: "sa-w8-3",
        text: "Test pyramid: unit, integration với Testcontainers, E2E",
        lesson: `**Mục tiêu.** Chọn được tầng và công cụ cho một hành vi cần kiểm thử, và nói được mock khác spy thế nào.

**Đọc.** [Tìm hiểu và hiện thực test pyramid](#/docs/saspring-12): Hình 12.1 và anti-pattern ice cream cone ở Hình 12.2. [Khám phá unit testing](#/docs/saspring-12): solitary so với sociable, \`mock()\` so với \`spy()\` trên \`AuctionBid\`, \`MockMvc\` với \`@WebMvcTest\`. [Khám phá integration testing](#/docs/saspring-12) là phần dài nhất: vì sao tránh component thật, \`@ServiceConnection\` với \`PostgreSQLContainer\`, rồi \`@DataJpaTest\` và full stack bằng RestAssured. [Khám phá E2E testing](#/docs/saspring-12) đọc nhanh.

**Bẫy.** \`@MockBean\` trong ví dụ đã bị thay bằng \`@MockitoBean\` ở các bản Spring Boot mới. Sách so sánh với \`UserJpaDatasourceIntegrationTest\` như đã trình bày, nhưng chương không có class đó. Header \`traceparent\` trong ví dụ RestAssured bị cụt, đừng chép làm mẫu. Và đừng hiểu "tránh component thật" là tránh database: ý sách là tránh hạ tầng dùng chung; Testcontainers vẫn chạy PostgreSQL thật trong container riêng.

**Tự kiểm tra.** Vì sao chọn Testcontainers thay vì H2? \`@DataJpaTest\` nạp những gì mà \`@SpringBootTest\` nạp thêm những gì?`,
      },
      {
        id: "sa-w8-4",
        text: "Load test bằng JMeter, rồi TDD, BDD và given-when-then",
        lesson: `**Mục tiêu.** Đọc được một summary report của load test và viết được một test theo pattern given-when-then.

**Đọc.** [Cải thiện ứng dụng bằng performance testing](#/docs/saspring-12): bốn loại load, stress, scalability, endurance. [Hiện thực load testing với JMeter](#/docs/saspring-12): cấu hình 100 thread, ramp-up 10 giây, loop 10, assertion mã 200. [Phân tích kết quả load testing](#/docs/saspring-12): tự đối chiếu 1.000 sample, average 1.244 ms, max 4.571 ms, std. dev. 654,45 ms, throughput 44,6 request/giây. [Khám phá Test-Driven Development](#/docs/saspring-12) nắm Red, Green, Refactor; [Giới thiệu Behavior-Driven Development](#/docs/saspring-12) và ví dụ đổi tên test.

**Bẫy.** Ở bước 5 sách ghi "HTTP Request Manager", đúng ra là HTTP Header Manager. Đừng chỉ nhìn Error % bằng 0 rồi kết luận đạt: chính sách nêu std. dev. cao và đuôi chậm 4,5 giây. Summary report mẫu không cho percentile, nên khi đặt mục tiêu latency hãy đo thêm p95, p99. BDD cũng không đồng nghĩa với given-when-then: GWT chỉ là định dạng, dùng được cả cho unit test.

**Tự kiểm tra.** Cấu hình trên sinh bao nhiêu request và vì sao? Trong TDD, bước nào được đổi cấu trúc code mà không đổi hành vi?`,
      },
    ],
  },
  {
    id: "sa-w9",
    week: "Tuần 9",
    title: "Hiệu năng: JVM, GC, cache, WebFlux và virtual threads",
    goal: "Chọn được GC, cách đặt heap, tầng cache và mô hình đồng thời cho một service, kèm lý do và chỉ số dùng để kiểm chứng.",
    practice: "Chọn một service Spring Boot bạn chạy được ở máy, bật `-Xlog:gc*`, bắn tải và ghi lại GC đang dùng, số lần dừng và độ trễ. Sau đó đổi đúng một thứ (tham số heap, `@Cacheable` cho một API đọc nhiều, hoặc `spring.threads.virtual.enabled=true`), đo lại cùng kịch bản và viết nửa trang so sánh trước và sau.",
    resources: [
      { label: "Chương 13 — Hiệu năng và Tối ưu hóa", href: "#/docs/saspring-13" },
      { label: "reactive-streams.org — đặc tả Reactive Streams", href: "https://www.reactive-streams.org/" },
    ],
    items: [
      {
        id: "sa-w9-1",
        text: "JVM, các generation của heap, chọn GC và đặt kích thước heap",
        lesson: `**Mục tiêu.** Vẽ lại được đường đi của một object qua heap, kể được đặc điểm của bốn collector sách nêu và viết được bộ tham số heap cho một ứng dụng chạy trong container.

**Đọc.** [Xem lại JVM](#/docs/saspring-13) lướt Hình 13.1. [Làm sáng tỏ GC](#/docs/saspring-13) đọc kỹ cùng Hình 13.2: Eden, S0/S1, promote lên Old Generation, và Metaspace nằm trong native memory. [Khám phá các GC của JVM](#/docs/saspring-13) lập bảng G1, Shenandoah, ZGC, C4: mục tiêu của từng cái và cờ bật. Trọng tâm là [Xác định giá trị phù hợp cho kích thước heap](#/docs/saspring-13): \`-Xms\`/\`-Xmx\`, \`-XX:MaxRAMPercentage\`, khuyến nghị 50-70% bộ nhớ cho heap, và bộ nhớ non-heap.

**Bẫy.** Đặt heap sát limit của container. Sách nhắc heap chỉ là một phần bộ nhớ JVM tiêu thụ: Metaspace, thread stack và direct buffer cũng cần chỗ. Bẫy thứ hai: nghĩ Metaspace thuộc phần GC trực tiếp quản lý; sách viết nó lưu metadata của class và không do GC trực tiếp quản lý.

**Tự kiểm tra.** Minor GC thường xuyên và Major GC dừng lâu gợi ý hai vấn đề gì khác nhau? Vì sao trong container không nên dành toàn bộ bộ nhớ cho heap?`,
      },
      {
        id: "sa-w9-2",
        text: "Ba case study tinh chỉnh JVM và công cụ để chẩn đoán",
        lesson: `**Mục tiêu.** Đi được từ triệu chứng đến nguyên nhân gốc rồi đến cấu hình JVM, và chọn đúng công cụ để có bằng chứng trước khi chỉnh.

**Đọc.** Đọc ba case theo cùng khuôn triệu chứng, nguyên nhân, cách xử lý: [Cải thiện latency trong ứng dụng web có traffic cao (Case Study 1)](#/docs/saspring-13) chuyển sang G1 với \`-XX:MaxGCPauseMillis\`; [Scale một nền tảng phân tích data-intensive (Case Study 2)](#/docs/saspring-13) dùng ZGC và GC log \`-Xlog:gc*\`; [Tối ưu việc sử dụng bộ nhớ trong kiến trúc microservices (Case Study 3)](#/docs/saspring-13) xử lý Pod bị restart vì vượt giới hạn bộ nhớ. Rồi [Khám phá các công cụ profiling JVM và phân tích GC](#/docs/saspring-13): VisualVM, JFR kèm JMC, Eclipse MAT, mỗi cái hợp việc gì.

**Bẫy.** Case 1 viết ứng dụng "dùng Parallel GC mặc định". Điều này không còn đúng: từ Java 9, trên máy server-class mặc định đã là G1. Hãy kiểm tra collector đang chạy thay vì giả định. Ở case 2, gạch đầu dòng ghi "thời lượng dừng tối thiểu" cho \`MaxGCPauseMillis\`; đây là mục tiêu thời gian dừng tối đa. Cũng đừng coi ba case là công thức: sách gọi đó là một hướng tiếp cận khả dĩ, không đưa số đo trước và sau.

**Tự kiểm tra.** Vì sao case 1, 2, 3 lần lượt chọn G1, ZGC và Shenandoah? Bạn dùng công cụ nào để theo dõi liên tục trên production và công cụ nào để tìm memory leak?`,
      },
      {
        id: "sa-w9-3",
        text: "Caching: chiến lược, cache cục bộ với Caffeine và distributed cache với Redis",
        lesson: `**Mục tiêu.** Chọn được giữa cache cục bộ và cache phân tán, và nói rõ dữ liệu cũ bị loại bằng cơ chế nào.

**Đọc.** [Caching là gì?](#/docs/saspring-13) cùng Hình 13.3. [Làm sáng tỏ các chiến lược cache invalidation](#/docs/saspring-13): phân biệt LRU, FIFO, LFU, TTL và write-through. Lướt [Nhận biết các loại caching](#/docs/saspring-13). Đọc kỹ code ở [Hiện thực cache ở tầng ứng dụng](#/docs/saspring-13): \`@EnableCaching\`, TTL 10 phút, tối đa 100 entry, \`@Cacheable\`, \`@CacheEvict\`, rồi hạn chế khi chạy nhiều instance. [Hiện thực distributed cache với Redis](#/docs/saspring-13): TTL, serializer JSON, key \`products::SimpleKey []\` ở Hình 13.4.

**Bẫy.** Chép nguyên cấu hình trong sách. Với Spring Boot 3, các property \`spring.redis.*\` đã chuyển thành \`spring.data.redis.*\`. Ở class \`CacheConfig\` bản Redis, sách in thiếu dấu chấm trước \`fromSerializer\`. Bản Caffeine thiếu một dấu đóng ngoặc nhọn. Một bẫy thiết kế: nghĩ \`@CacheEvict\` của Caffeine xóa cache ở mọi instance; nó chỉ tác động instance đang xử lý.

**Tự kiểm tra.** Hai instance product service dùng Caffeine, thêm sản phẩm ở instance A thì instance B trả gì? Redis giải quyết được điều này nhờ đâu?`,
      },
      {
        id: "sa-w9-4",
        text: "Reactive với WebFlux so với Spring MVC và virtual threads",
        lesson: `**Mục tiêu.** Quyết định được giữa Spring MVC, WebFlux và virtual threads cho một workload nặng I/O, và kể được những phần phải đổi khi chuyển sang reactive.

**Đọc.** [Vì sao dùng reactive programming?](#/docs/saspring-13) và [Tuân theo đặc tả Reactive Streams](#/docs/saspring-13) với Hình 13.5: bốn interface và backpressure. [Spring WebFlux là gì?](#/docs/saspring-13): \`Mono\` khác \`Flux\`. Theo bảy bước của [Chuyển authentication service sang reactive](#/docs/saspring-13): dependency, repository, \`WebClient\`, security. Xem Hình 13.6 ở [So sánh Spring MVC và Spring WebFlux](#/docs/saspring-13), rồi Bảng 13.1 ở [So sánh reactive programming với virtual threads](#/docs/saspring-13). Kết bằng [Bật virtual threads trong ứng dụng Spring Boot](#/docs/saspring-13).

**Bẫy.** Đổi sang \`spring-boot-starter-webflux\` nhưng giữ một thư viện blocking trong luồng xử lý. Sách yêu cầu non-blocking từ đầu đến cuối, kể cả database driver (R2DBC, reactive MongoDB). Bẫy thứ hai: so sánh ở Hình 13.6 chỉ là số thread trong VisualVM, không phải số đo throughput hay latency.

**Tự kiểm tra.** Ứng dụng của bạn bắt buộc dùng một thư viện blocking và cần độ đồng thời cao: chọn gì theo Bảng 13.1, và bật bằng property nào?`,
      },
    ],
  },
  {
    id: "sa-w10",
    week: "Tuần 10",
    title: "Đưa lên Kubernetes và tự động hóa bằng CI/CD",
    goal: "Deploy được một service vào minikube bằng Deployment, Service, Ingress và dựng được pipeline Jenkins đưa một commit lên cluster đó.",
    practice: "Đóng gói một service của bạn thành image, viết Deployment (2 replica, mật khẩu để trong Secret), Service và route từ ngoài vào, rồi deploy lên minikube. Sau đó viết Jenkinsfile có các stage build, test, build image, deploy, gắn tag image theo commit; sửa một dòng code và chụp lại bằng chứng Pod mới đang chạy bản đó.",
    resources: [
      { label: "Chương 14 — Orchestration với Kubernetes", href: "#/docs/saspring-14" },
      { label: "Chương 15 — Continuous Integration và Continuous Deployment", href: "#/docs/saspring-15" },
      { label: "minikube — hướng dẫn cài đặt", href: "https://minikube.sigs.k8s.io/docs/start" },
      { label: "jenkins.io — tải và cài Jenkins", href: "https://www.jenkins.io/download/" },
    ],
    items: [
      {
        id: "sa-w10-1",
        text: "Kiến trúc cluster, các nhóm component, và khi nào không nên dùng Kubernetes",
        lesson: `**Mục tiêu.** Kể được thành phần của control plane và worker node, xếp đúng resource vào nhóm, và lập luận được dự án của mình có cần Kubernetes hay không.

**Đọc.** [Kubernetes cluster là gì?](#/docs/saspring-14) đọc kỹ cùng Hình 14.1: \`kube-apiserver\`, \`etcd\`, scheduler, controller manager, kubelet, kube-proxy, container runtime, và khung "desired state". [Phân loại các component của Kubernetes](#/docs/saspring-14) lướt theo nhóm, dừng ở Deployment so với StatefulSet, Service so với Ingress, ConfigMap so với Secret. Rồi [Vì sao Kubernetes thiết yếu?](#/docs/saspring-14), [Kubernetes có những hạn chế gì?](#/docs/saspring-14) và [Phân tích khi nào nên và không nên dùng Kubernetes](#/docs/saspring-14).

**Bẫy.** Tin câu "Secret mã hóa dữ liệu at rest". Mặc định Secret chỉ được encode base64, không mã hóa; muốn mã hóa at rest trong etcd phải tự cấu hình. Đừng coi việc có file Secret là đã an toàn, và đừng commit nó lên Git. Bẫy thứ hai: chuyển từ Docker Compose sang Kubernetes chỉ vì nó là chuẩn production. Sách khuyên tránh với ứng dụng đơn giản ít cần scale và đội nhỏ thiếu chuyên môn.

**Tự kiểm tra.** Một container crash thì Kubernetes làm gì, và thành phần nào trên node theo dõi việc này? Nêu hai trường hợp không nên dùng Kubernetes.`,
      },
      {
        id: "sa-w10-2",
        text: "Từ image đến Ingress: viết manifest và deploy lên minikube",
        lesson: `**Mục tiêu.** Viết được Deployment, Service, Ingress cho một service và lần được đường đi của request từ host tới container.

**Đọc.** [Tạo và push image lên Docker Hub](#/docs/saspring-14), chú ý \`--platform linux/amd64,linux/arm64\`. Đọc kỹ từng trường trong [Manifest Deployment](#/docs/saspring-14), [Manifest Service](#/docs/saspring-14), [Manifest Ingress](#/docs/saspring-14) và [Manifest Service bên ngoài cho MongoDB](#/docs/saspring-14). [Refactor ứng dụng](#/docs/saspring-14) cho biết vì sao bỏ Eureka, LoadBalancer, Config client. Rồi theo [Deploy ứng dụng trong Kubernetes](#/docs/saspring-14) và Bảng 14.1.

**Bẫy.** Sách in database \`autentication_db\`, repo dùng \`authentication_db\`. \`externalName\` phải là DNS name, không phải địa chỉ IP như \`192.168.100.89\`. ingress-nginx v1.11.3 dính CVE-2025-1974 và dự án đã ngừng bảo trì: chỉ dùng để học trên máy cục bộ. Trong các bước, "IP ở bước 3" đúng ra là bước 4; bước 11 apply Ingress chứ không phải Service. Mật khẩu nằm thẳng trong \`env\`; sách cũng cảnh báo nên chuyển vào Secret.

**Tự kiểm tra.** Request tới \`authentication-services.com/v1/api/auth\` đi qua những resource nào, đổi cổng ra sao? Authentication service gọi user service bằng địa chỉ gì?`,
      },
      {
        id: "sa-w10-3",
        text: "Nguyên tắc CI/CD, delivery khác deployment, và chọn công cụ",
        lesson: `**Mục tiêu.** Phân biệt được continuous integration, continuous delivery và continuous deployment, và dùng sáu nguyên tắc của sách để chấm pipeline hiện có của đội bạn.

**Đọc.** [Tìm hiểu CI/CD](#/docs/saspring-15) lướt phần lịch sử, từ waterfall và integration hell. [Khám phá CI/CD](#/docs/saspring-15) đọc kỹ cùng Hình 15.1: kịch bản GitHub webhook, Jenkins, SonarQube, staging, production. Ghi ra sáu nguyên tắc ở [Xem xét các nguyên tắc cốt lõi của CI/CD](#/docs/saspring-15). [Nhận biết lợi ích và thách thức của CI/CD](#/docs/saspring-15) đọc nhanh, nhớ phần thách thức. [Giới thiệu các công cụ tự động hóa CI/CD phổ biến](#/docs/saspring-15): so Jenkins, GitHub Actions, GitLab CI/CD, CircleCI.

**Bẫy.** Coi hai chữ CD là một. Sách nói khác biệt chính nằm ở cách thay đổi lên production: continuous delivery cần phê duyệt thủ công, continuous deployment thì không. Bẫy thứ hai: có Jenkins chạy build là có CI. Nguyên tắc của sách đòi merge thường xuyên từng phần nhỏ, test tự động làm build fail, và môi trường test mô phỏng production; thiếu những thứ đó thì công cụ không bù được.

**Tự kiểm tra.** Pipeline của đội bạn tự deploy lên staging, còn production chờ người bấm nút: đó là delivery hay deployment? Cần đổi gì để thành cái còn lại?`,
      },
      {
        id: "sa-w10-4",
        text: "Jenkinsfile, webhook và chạy pipeline từ push đến minikube",
        lesson: `**Mục tiêu.** Đọc và sửa được một declarative Jenkinsfile, và giải thích được chuỗi từ push trên GitHub đến Pod chạy trong minikube.

**Đọc.** [Tạo webhook để kích hoạt pipeline](#/docs/saspring-15), kèm ngrok và đường dẫn \`/github-webhook\`. Bảng 15.1 ở [Hiểu về Jenkinsfile](#/docs/saspring-15): block nào bắt buộc. Đọc kỹ từng stage trong [Soạn Jenkinsfile](#/docs/saspring-15). Lướt [Thiết lập Jenkins](#/docs/saspring-15); ở [Thiết lập pipeline](#/docs/saspring-15) chú ý *Pipeline script from SCM* và trigger GitHub hook. Rồi [Thiết lập credential Docker Hub](#/docs/saspring-15) và [Tự động khởi chạy pipeline sau khi push thay đổi lên GitHub](#/docs/saspring-15).

**Bẫy.** Chép code từ sách: lệnh \`docker build\` và \`kubectl apply\` bị ngắt dòng, file ingress còn mất dấu gạch nối; hãy chép theo Jenkinsfile trong repo. Hai chỗ ghi "Chapter 15" về Kubernetes thực ra là Chương 14. Ngoài những gì sách nói: với tag cố định \`latest\`, \`kubectl apply\` trên manifest không đổi sẽ không tạo rollout mới, nên pipeline xanh mà Pod vẫn chạy image cũ.

**Tự kiểm tra.** Liệt kê các stage theo thứ tự. Mật khẩu Docker Hub đi vào pipeline bằng cách nào mà không nằm trong Jenkinsfile?`,
      },
    ],
  },
];
