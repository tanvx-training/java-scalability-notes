// Lộ trình đọc Cloud Native Spring in Action (Thomas Vitale, Manning) — tuần 8–14, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const cnspringWeeksPart2 = [
  {
    id: "cn-w8",
    week: "Tuần 8",
    title: "Reactive Spring: WebFlux, R2DBC và tích hợp chịu lỗi với WebClient",
    goal: "Viết được một service WebFlux gọi service khác với timeout, retry, fallback có chủ đích, và chứng minh bằng test hành vi khi service kia chậm hoặc trả lỗi.",
    practice: "Viết một `WebClient` gọi một endpoint của bạn, rồi dùng `MockWebServer` và `StepVerifier` viết bốn test: trả 200, trả 404, trả 503 liên tục, trả chậm hơn timeout. Với mỗi test đếm số request mock server nhận được. Đổi vị trí và kiểu fallback của `timeout()` rồi ghi lại con số thay đổi thế nào.",
    resources: [
      { label: "Chương 8 — Reactive Spring: Resilience và scalability", href: "#/docs/cnspring-08" },
      { label: "reactive-streams.org — Reactive Streams", href: "https://www.reactive-streams.org/" },
    ],
    items: [
      {
        id: "cn-w8-1",
        text: "Thread-per-request so với event loop, Mono, Flux và Spring reactive stack",
        lesson: `**Mục tiêu.** Nói được reactive giải quyết vấn đề gì, không giải quyết gì, và khi nào không đáng dùng.

**Đọc.** [8.1.1 Từ thread-per-request đến event loop](#/docs/cnspring-08) — so Hình 8.1 với Hình 8.2, ghi lại hai ý: mặc định một thread cho mỗi CPU core, và backpressure. [8.1.2 Project Reactor: Reactive stream với Mono và Flux](#/docs/cnspring-08) cho \`Mono\` (0..1), \`Flux\` (0..N), pull so với push, và stream chỉ chạy khi có subscriber. Kết bằng [8.1.3 Hiểu về Spring reactive stack](#/docs/cnspring-08), đối chiếu hai cột ở Hình 8.3: Servlet và Tomcat, Reactive Streams và Netty.

**Bẫy.** Tin rằng reactive làm ứng dụng nhanh hơn. Sách viết thẳng: reactive là để cải thiện scalability và resilience, không phải tốc độ; đổi lại code khó debug hơn và phải đổi tư duy. Đừng vội viết lại cả ứng dụng. Một lỗi chữ trong sách: \`Mono<T>\` và \`Flux<T>\` hiện thực \`Publisher<T>\`, không phải \`Producer<T>\`.

**Tự kiểm tra.** Trong mô hình event loop, khi một request đang chờ database thì thread làm gì và ai xử lý kết quả? Backpressure bảo vệ bên nào khỏi điều gì?`,
      },
      {
        id: "cn-w8-2",
        text: "Order Service: R2DBC, Flyway và REST API trả về publisher",
        lesson: `**Mục tiêu.** Dựng được một lát cắt CRUD reactive từ database tới controller.

**Đọc.** [8.2.1 Bootstrap ứng dụng reactive với Spring Boot](#/docs/cnspring-08) lướt, chỉ xem Listing 8.1. Ở [8.2.2 Lưu dữ liệu theo kiểu reactive với Spring Data R2DBC](#/docs/cnspring-08), chú ý record \`Order\` ánh xạ sang bảng \`orders\`, \`ReactiveCrudRepository\`, và vì sao Flyway vẫn cần JDBC driver (Listing 8.9 đến 8.11). [8.2.3 Hiện thực business logic với reactive stream](#/docs/cnspring-08) — đọc kỹ khung \`map\` so với \`flatMap\`. [8.2.4 Expose REST API với Spring WebFlux](#/docs/cnspring-08) cho Bảng 8-1 và ràng buộc số lượng từ 1 đến 5.

**Bẫy.** Thấy có \`jdbc:\` trong cấu hình rồi cho rằng ứng dụng bị blocking: migration chỉ chạy lúc khởi động trên một thread duy nhất, không ảnh hưởng scalability. Code sách dùng \`javax.validation\`; từ Spring Boot 3 là \`jakarta.validation\`. Với Flyway 10 trở lên còn cần thêm \`flyway-database-postgresql\`. Image \`postgres:14.4\` thuộc dòng 14 đã hết hỗ trợ.

**Tự kiểm tra.** Vì sao trong \`submitOrder()\` phải dùng \`flatMap()\` chứ không phải \`map()\` để gọi \`save\`? \`map()\` sẽ cho ra kiểu gì?`,
      },
      {
        id: "cn-w8-3",
        text: "WebClient, timeout, retry với exponential backoff và fallback",
        lesson: `**Mục tiêu.** Lắp được chuỗi operator chịu lỗi và giải thích thứ tự của chúng ảnh hưởng gì.

**Đọc.** [8.3.2 Hiểu cách trao đổi dữ liệu](#/docs/cnspring-08) cho lựa chọn shared library hay nhân bản class, rồi [8.3.3 Hiện thực REST client với WebClient](#/docs/cnspring-08) (Listing 8.21, 8.22: \`defaultIfEmpty\` biến kết quả rỗng thành đơn bị từ chối). Trọng tâm là [8.4.1 Timeout](#/docs/cnspring-08), [8.4.2 Retry](#/docs/cnspring-08) và [8.4.3 Fallback và xử lý lỗi](#/docs/cnspring-08): dừng ở Hình 8.7, Hình 8.8 và Listing 8.26. Ghi lại quy tắc: \`retryWhen()\` sau \`timeout()\` thì timeout áp cho từng lần thử.

**Bẫy.** Listing 8.25 và 8.26 dùng \`timeout(..., Mono.empty())\`: hết giờ thì stream hoàn tất rỗng, không phát lỗi, nên \`retryWhen()\` không hề retry khi timeout, trái với lời mô tả. Muốn retry thì để \`timeout()\` ném lỗi. \`Retry.backoff\` tăng độ trễ theo cấp số nhân, không phải số lần thử nhân 100 ms như sách tả. Câu "retry không có giới hạn" cũng sai: giới hạn là 3, cái thiếu là phân biệt 404. Và đừng retry thao tác không idempotent.

**Tự kiểm tra.** Vì sao \`onErrorResume\` cho 404 phải đứng trước \`retryWhen()\`? Vì sao timeout ở lệnh ghi nguy hiểm hơn ở lệnh đọc?`,
      },
      {
        id: "cn-w8-4",
        text: "Test reactive: MockWebServer, StepVerifier, @DataR2dbcTest và @WebFluxTest",
        lesson: `**Mục tiêu.** Chọn đúng loại test cho client, tầng dữ liệu và tầng web của một ứng dụng reactive.

**Đọc.** [8.5.1 Test REST client bằng mock web server](#/docs/cnspring-08) — Listing 8.28, 8.29: khởi động và tắt mock server quanh mỗi test, \`enqueue\` phản hồi, \`StepVerifier\` kết thúc bằng \`verifyComplete()\`. [8.5.2 Test data persistence với @DataR2dbcTest và Testcontainers](#/docs/cnspring-08) — Listing 8.30: phải \`@Import(DataConfig.class)\` để có auditing và tự dựng chuỗi R2DBC vì Testcontainers không cung cấp sẵn. [8.5.3 Test REST controller với @WebFluxTest](#/docs/cnspring-08) — \`WebTestClient\` và mock \`OrderService\`.

**Bẫy.** Trong lời văn sách ghi annotation \`@DynamicProperties\`; tên đúng là \`@DynamicPropertySource\` như trong code. \`@MockBean\` từ Spring Boot 3.4 được thay bằng \`@MockitoBean\`. Một test happy path không nói gì về timeout hay retry: tự thêm ca 404, 5xx và phản hồi chậm, vì đó là chỗ Listing 8.26 dễ làm bạn hiểu lầm.

**Tự kiểm tra.** Test \`@DataR2dbcTest\` ghi đè những property nào, và vì sao có cả \`spring.flyway.url\`?`,
      },
    ],
  },
  {
    id: "cn-w9",
    week: "Tuần 9",
    title: "Edge Service: API gateway, circuit breaker, rate limiter, session và Ingress",
    goal: "Cấu hình được một Spring Cloud Gateway có retry, circuit breaker, fallback và rate limit, rồi đo được trạng thái mạch và các response 429 bằng tải thử.",
    practice: "Dựng gateway trước một service của bạn, tắt service đó rồi chạy `ab -n 21 -c 1` cho một route có fallback và một route không có; ghi lại số response lỗi và dòng log chuyển trạng thái mạch. Bật lại service, gửi hơn 20 request trong một giây và đếm số 429. Viết một đoạn giải thích từng con số.",
    resources: [
      { label: "Chương 9 — API gateway và circuit breaker", href: "#/docs/cnspring-09" },
      { label: "resilience4j.readme.io — Resilience4j", href: "https://resilience4j.readme.io/" },
      { label: "stripe.com — Scaling your API with rate limiters", href: "https://stripe.com/blog/rate-limiters" },
    ],
    items: [
      {
        id: "cn-w9-1",
        text: "Spring Cloud Gateway: route, predicate, filter, timeout và retry",
        lesson: `**Mục tiêu.** Khai báo được route tới hai service và nói được một request đi qua gateway theo trình tự nào.

**Đọc.** [9.1 Edge server và Spring Cloud Gateway](#/docs/cnspring-09) — ghi lại lợi ích và ba cái giá: thêm thành phần, thêm network hop, nguy cơ single point of failure. [9.1.2 Định nghĩa route và predicate](#/docs/cnspring-09) với Hình 9.3 và Listing 9.2; chú ý cú pháp giá trị mặc định \`\${CATALOG_SERVICE_URL:http://localhost:9001}\`. Listing 9.3, 9.4 cho timeout và connection pool. [9.1.3 Xử lý request và response qua filter](#/docs/cnspring-09) — đọc kỹ Listing 9.5 và công thức \`firstBackoff * (factor ^ n)\`.

**Bẫy.** Để retry cho mọi method hoặc cho cả 4xx. Sách giới hạn ở \`GET\` và series \`SERVER_ERROR\`: retry một 404 vô nghĩa, còn \`POST\` không chắc idempotent. Predicate viết trong file cấu hình chỉ kết hợp được bằng AND; cần OR hay NOT thì dùng Java/Kotlin DSL.

**Tự kiểm tra.** Với Listing 9.5, lần retry đầu cách bao lâu và trần độ trễ là bao nhiêu? Vì sao nên deploy ít nhất hai replica của edge server?`,
      },
      {
        id: "cn-w9-2",
        text: "Circuit breaker với Resilience4J: ba trạng thái, time limiter và fallback",
        lesson: `**Mục tiêu.** Đọc được cấu hình circuit breaker và dự đoán lúc nào mạch mở, đóng.

**Đọc.** [9.2 Fault tolerance với Spring Cloud Circuit Breaker và Resilience4J](#/docs/cnspring-09) với Hình 9.4 về closed, open, half-open. [9.2.2 Cấu hình circuit breaker với Resilience4J](#/docs/cnspring-09) — học thuộc Listing 9.8: window 20, ngưỡng 50%, chờ 15 giây, 5 lời gọi thăm dò, time limiter 5 giây. [9.2.3 Định nghĩa fallback REST API với Spring WebFlux](#/docs/cnspring-09) (Listing 9.9). Kết bằng [9.2.4 Kết hợp circuit breaker, retry và time limiter](#/docs/cnspring-09): Hình 9.5 và hai thí nghiệm với \`ab\`.

**Bẫy.** Time limiter của Resilience4J được ưu tiên hơn \`response-timeout\` của Netty, nên chỉnh cái sau có thể không thấy gì đổi. Sách giải thích GET không bị retry vì exception là \`ConnectException\` chứ không phải \`IOException\`; trong Java \`ConnectException\` là lớp con của \`IOException\`, nên đừng tin lời giải thích này, hãy bật log mà kiểm. Fallback trả 200 với chuỗi rỗng còn che mất lỗi khỏi client.

**Tự kiểm tra.** 21 request POST tới \`/orders\` khi Order Service tắt: request thứ 20 và 21 sinh ra event gì? Half-open quyết định đóng hay mở lại thế nào?`,
      },
      {
        id: "cn-w9-3",
        text: "Rate limiter và session phân tán trên Redis",
        lesson: `**Mục tiêu.** Giải thích được token bucket bằng ba tham số và vì sao state phải nằm ngoài instance.

**Đọc.** [9.3 Request rate limiting với Spring Cloud Gateway và Redis](#/docs/cnspring-09) — phân biệt client-side, server-side, bulkhead và status 429. [9.3.3 Cấu hình request rate limiter](#/docs/cnspring-09): \`replenishRate\` 10, \`burstCapacity\` 20, \`requestedTokens\` 1, bean \`KeyResolver\` và các header \`X-RateLimit-*\`; chú ý chuyện gì xảy ra khi Redis chết. [9.4.1 Xử lý session với Spring Session Data Redis](#/docs/cnspring-09): Listing 9.17, filter \`SaveSession\` và test với container Redis.

**Bẫy.** Listing 9.14 thiếu dấu \`- \` trước \`name: RequestRateLimiter\` nên YAML sai; \`default-filters\` là một danh sách. Property \`spring.redis.*\` nay là \`spring.data.redis.*\`. Key hằng \`anonymous\` nghĩa là mọi người dùng chung một bucket, chỉ tạm chấp nhận tới khi có security. Khi Redis không khả dụng, request vẫn đi qua vì rate limiter bị vô hiệu, đừng coi nó là hàng rào duy nhất.

**Tự kiểm tra.** Giữ bộ đếm trong bộ nhớ của ba instance thì giới hạn 10 request mỗi giây thành ra sao? Hai đợt 20 request liên tiếp nhau bị xử lý thế nào?`,
      },
      {
        id: "cn-w9-4",
        text: "Kubernetes Ingress: đưa Edge Service ra ngoài cluster",
        lesson: `**Mục tiêu.** Phân biệt ClusterIP, LoadBalancer, Ingress và ingress controller, rồi viết được một manifest Ingress.

**Đọc.** [9.5.1 Hiểu về Ingress API và Ingress Controller](#/docs/cnspring-09) — vì sao một Service \`LoadBalancer\` cho mỗi ứng dụng tốn IP và không cho TLS termination chung; bật add-on bằng \`minikube addons enable ingress\`; khái niệm namespace. [9.5.2 Làm việc với object Ingress](#/docs/cnspring-09) — Listing 9.20: \`ingressClassName\`, \`pathType: Prefix\`, backend \`edge-service\` port 80; Hình 9.6 cho phân công giữa developer và platform team. Trên macOS nhớ \`minikube tunnel\` rồi gọi \`127.0.0.1\`.

**Bẫy.** Apply object Ingress mà chưa có ingress controller thì không có gì xảy ra: nó chỉ khai báo desired state, và Kubernetes không kèm controller mặc định. Sách dùng Ingress NGINX, dự án này nay đã ngừng bảo trì; học Ingress API thì vẫn được, nhưng đừng chọn controller đó cho hệ thống mới. Ingress cũng không thay gateway: circuit breaker, rate limit, session vẫn ở Edge Service.

**Tự kiểm tra.** Khi Catalog Service không chạy, \`http 127.0.0.1/books\` qua Ingress trả gì, và điều đó chứng minh được gì?`,
      },
    ],
  },
  {
    id: "cn-w10",
    week: "Tuần 10",
    title: "Event-driven với RabbitMQ, Spring Cloud Function và Spring Cloud Stream",
    goal: "Dựng được một luồng pub/sub hai chiều giữa hai service và chỉ ra được chỗ nào có thể mất, trùng hoặc lệch message so với database.",
    practice: "Cho hai service nhỏ trao đổi một event qua RabbitMQ bằng function và consumer group, chạy hai instance consumer để thấy message được chia ra. Gửi lại cùng một message hai lần và kiểm chứng kết quả không đổi. Sau đó vẽ sơ đồ liệt kê các điểm crash giữa ghi database và publish, rồi phác bảng outbox để lấp chúng.",
    resources: [
      { label: "Chương 10 — Ứng dụng event-driven và function", href: "#/docs/cnspring-10" },
      { label: "rabbitmq.com — RabbitMQ", href: "https://www.rabbitmq.com/" },
      { label: "martinfowler.com — What do you mean by Event-Driven?", href: "https://martinfowler.com/articles/201701-event-driven.html" },
    ],
    items: [
      {
        id: "cn-w10-1",
        text: "Temporal coupling, pub/sub so với event streaming và mô hình AMQP",
        lesson: `**Mục tiêu.** Nói được event-driven gỡ loại coupling nào và mô tả đường đi của một message trong AMQP.

**Đọc.** [10.1 Kiến trúc event-driven](#/docs/cnspring-10) — đoạn mở chương trước đó nêu ba loại coupling: implementation, deployment, temporal. [10.1.1 Hiểu các mô hình event-driven](#/docs/cnspring-10) để tách pub/sub khỏi event streaming; [10.1.2 Dùng mô hình pub/sub](#/docs/cnspring-10) cho yêu cầu và ba luồng ở Hình 10.1. [10.2.1 Hiểu AMQP cho hệ thống messaging](#/docs/cnspring-10): exchange, queue, attribute, payload (Hình 10.4, 10.5). [10.2.2 Dùng RabbitMQ cho giao tiếp publish/subscribe](#/docs/cnspring-10) thì làm theo Listing 10.1, 10.2 rồi mở console ở port 15672.

**Bẫy.** Cho rằng reactive đã đủ để hai service độc lập. Sách nói rõ: code reactive xử lý bất đồng bộ, nhưng tương tác request/response giữa hai ứng dụng vẫn là đồng bộ và vẫn mong có response. Bẫy nữa: tưởng consumer mới trong pub/sub đọc lại được event cũ; chỉ event streaming mới phát lại được.

**Tự kiểm tra.** Vì sao thêm một Mail Service sau này không phải sửa Order Service? Producer AMQP gửi message vào đâu, và ai quyết định queue nào nhận?`,
      },
      {
        id: "cn-w10-2",
        text: "Business logic là function: Spring Cloud Function và composition",
        lesson: `**Mục tiêu.** Viết được logic bằng \`Function\` thuần Java, ghép chúng bằng cấu hình và test hàm ghép.

**Đọc.** [10.3.1 Dùng mô hình functional trong Spring Cloud Function](#/docs/cnspring-10) — ba interface \`Supplier\`, \`Function\`, \`Consumer\`; theo Listing 10.4 đến 10.8, chú ý \`pack()\` imperative còn \`label()\` nhận và trả \`Flux\`. [10.3.2 Kết hợp và tích hợp function: REST, serverless và data stream](#/docs/cnspring-10): Listing 10.9 \`pack|label\` và Hình 10.8; liệt kê các cách expose function. [10.3.3 Viết integration test với @FunctionalSpringBootTest](#/docs/cnspring-10): lấy hàm ghép từ \`FunctionCatalog\`.

**Bẫy.** Lẫn \`|\` với \`;\` trong \`spring.cloud.function.definition\`: \`|\` ghép thành một data flow, \`;\` khai báo nhiều function riêng. Và đừng tưởng \`andThen()\` của Java làm được y như vậy: nó đòi kiểu đầu ra khớp kiểu đầu vào, còn framework tự chuyển đổi kiểu, kể cả giữa imperative và reactive. Phần chú giải dưới Listing 10.8 có ba dòng nhưng code không in số đánh dấu tương ứng, cứ đọc theo signature.

**Tự kiểm tra.** Vì sao unit test cho \`pack()\` không cần Spring, còn test cho \`pack|label\` thì cần \`FunctionCatalog\`?`,
      },
      {
        id: "cn-w10-3",
        text: "Spring Cloud Stream: binder, binding, consumer group và test binder",
        lesson: `**Mục tiêu.** Suy ra được tên binding, exchange và queue từ cấu hình, và biết consumer group để làm gì.

**Đọc.** [10.4.1 Cấu hình tích hợp với RabbitMQ](#/docs/cnspring-10): Hình 10.9 và việc đổi một dependency (Listing 10.12). Đọc kỹ [10.4.2 Bind function vào message channel](#/docs/cnspring-10): quy ước \`-in-0\`, \`-out-0\`, Listing 10.14, Hình 10.11 và lưu ý vì sao chưa có queue cho output. [10.4.3 Viết integration test với test binder](#/docs/cnspring-10): \`InputDestination\`, \`OutputDestination\`, payload là \`byte[]\`. [10.4.4 Làm cho messaging resilient trước lỗi](#/docs/cnspring-10): retry mặc định, dead-letter queue.

**Bẫy.** Tên \`packlabel-in-0\` chỉ là tên logic trong Spring Cloud Stream, RabbitMQ không biết. Quên \`group\` thì khi chạy nhiều instance bạn có nguy cơ một đơn bị dispatch nhiều lần. Test binder không kiểm broker thật; muốn kiểm RabbitMQ phải dùng Testcontainers. Bất đồng bộ không xóa lỗi: thêm một broker phải vận hành, và message vẫn có thể đến hai lần.

**Tự kiểm tra.** Với Listing 10.14, RabbitMQ có những exchange và queue nào khi chỉ Dispatcher Service chạy?`,
      },
      {
        id: "cn-w10-4",
        text: "Consumer, StreamBridge, idempotency và bài toán atomicity",
        lesson: `**Mục tiêu.** Viết được consumer chịu được bản trùng và chỉ ra lỗ hổng khi vừa ghi database vừa publish.

**Đọc.** [10.5.1 Triển khai event consumer và vấn đề idempotency](#/docs/cnspring-10): Listing 10.19, 10.20, vì sao phải gọi \`subscribe()\` và vì sao đặt trạng thái \`DISPATCHED\` là idempotent. [10.5.2 Triển khai event producer và vấn đề atomicity](#/docs/cnspring-10): \`StreamBridge\` với binding \`acceptOrder-out-0\` (Listing 10.23, 10.24), rồi \`@Transactional\` và \`transacted: true\` (Listing 10.25, 10.26). Cuối mục, chạy trọn luồng tới khi đơn có status \`DISPATCHED\`.

**Bẫy.** Tin rằng \`@Transactional\` cộng \`transacted: true\` làm cho database và broker atomic. Với R2DBC và RabbitMQ thì không bảo đảm; cách đúng là transactional outbox. Listing 10.21 thiếu \`$\` trước \`{spring.application.name}\`, khiến group không nhận tên ứng dụng. "At-least-one" trong sách nghĩa là at-least-once. Kết quả \`streamBridge.send\` chỉ được ghi log, không được xử lý.

**Tự kiểm tra.** Vì sao \`OrderService\` cần \`StreamBridge\` thay vì một bean \`Supplier\`? Chuyện gì xảy ra nếu ghi database xong mà publish thất bại?`,
      },
    ],
  },
  {
    id: "cn-w11",
    week: "Tuần 11",
    title: "Authentication với Keycloak, OpenID Connect và SPA",
    goal: "Vẽ lại được luồng Authorization Code giữa trình duyệt, Edge Service và Keycloak, và giải thích được vì sao backend giữ token còn SPA cần thêm cấu hình 401 và CSRF.",
    practice: "Chạy Keycloak bằng Docker, tạo một realm, một confidential client và một user, rồi cấu hình một ứng dụng Spring Boot nhỏ dùng `oauth2Login()`. Mở DevTools và ghi lại chuỗi redirect từ lúc gọi endpoint được bảo vệ đến lúc nhận response: URL, status code, cookie được đặt. Sau đó kiểm tra rằng không có token nào xuất hiện ở trình duyệt.",
    resources: [
      { label: "Chương 11 — Security: Authentication và SPA", href: "#/docs/cnspring-11" },
      { label: "OpenID Connect Core 1.0", href: "https://openid.net/specs/openid-connect-core-1_0.html" },
      { label: "Keycloak", href: "https://www.keycloak.org/" },
    ],
    items: [
      {
        id: "cn-w11-1",
        text: "Spring Security, filter chain và vì sao giao tài khoản cho Keycloak",
        lesson: `**Mục tiêu.** Phân biệt được identification, authentication, authorization, và chỉ ra được \`SecurityWebFilterChain\` quyết định điều gì trong một ứng dụng reactive.

**Đọc.** [11.1 Hiểu những nền tảng của Spring Security](#/docs/cnspring-11): đọc kỹ đoạn về filter và thứ tự filter, rồi tự gõ Listing 11.2. Dừng ở Hình 11.1 để hiểu session cookie duy trì đăng nhập trên một giao thức stateless. Tiếp theo đọc [11.2 Quản lý tài khoản người dùng bằng Keycloak](#/docs/cnspring-11), chú ý Listing 11.3 và lý do dùng H2 ở local. [11.2.1 Định nghĩa security realm](#/docs/cnspring-11) và [11.2.2 Quản lý user và role](#/docs/cnspring-11) lướt nhanh các lệnh \`kcadm.sh\`, nhưng nhớ hai user: Isabelle (employee và customer) và Bjorn (customer).

**Bẫy.** Form đăng nhập mặc định với user \`user\` và mật khẩu sinh trong log chỉ để thử; sách nói bạn không muốn làm vậy trong production. Đoạn code đứng trước Listing 11.2 đã khai báo tham số \`ReactiveClientRegistrationRepository\` dù lúc đó chưa có client nào; hãy theo Listing 11.2. Image \`keycloak:19.0\` với biến \`KEYCLOAK_ADMIN\` là bản cũ: Keycloak 26 dùng \`KC_BOOTSTRAP_ADMIN_USERNAME\` và \`KC_BOOTSTRAP_ADMIN_PASSWORD\`.

**Tự kiểm tra.** Vì sao filter authentication phải chạy trước filter authorization? Và cách dùng tài khoản trong bộ nhớ thiếu những gì so với yêu cầu tối thiểu mà sách nêu?`,
      },
      {
        id: "cn-w11-2",
        text: "OIDC, JWT và đăng ký Edge Service làm confidential Client",
        lesson: `**Mục tiêu.** Kể được bốn bước của luồng xác thực OIDC, đọc được ba phần của một JWT, và phân biệt public với confidential Client.

**Đọc.** [11.3.1 Xác thực người dùng bằng OpenID Connect](#/docs/cnspring-11): ghi ra ba actor (Authorization Server, User, Client), đối chiếu Hình 11.2 và Hình 11.3. [11.3.2 Trao đổi thông tin người dùng bằng JWT](#/docs/cnspring-11): đọc header, payload với \`iss\`, \`sub\`, \`exp\`, và signature. [11.3.3 Đăng ký ứng dụng trong Keycloak](#/docs/cnspring-11): đọc kỹ khung "Thế lưỡng nan về Client trong OAuth2" và lệnh tạo client \`edge-service\`, nhất là \`redirectUris\`. Listing 11.4 (import realm) chỉ cần lướt.

**Bẫy.** OAuth2 là authorization framework và không tự xử lý authentication; phần kiểm chứng danh tính là của OIDC nằm trên nó. JWT trong sách chỉ là JWS, tức được ký để chống can thiệp, không được mã hóa; muốn giữ bí mật nội dung phải dùng thêm JWE. Base64 không che được gì. Ví dụ \`"sub": "isabelle"\` cũng dễ gây hiểu lầm: với Keycloak thật, \`sub\` là một UUID chứ không phải username.

**Tự kiểm tra.** Vì sao Keycloak trả về Authorization Code rồi Edge Service mới đổi lấy ID Token, thay vì trả token ngay? Và vì sao ứng dụng web như Polar Bookshop nên để backend làm Client?`,
      },
      {
        id: "cn-w11-3",
        text: "oauth2Login, principal OidcUser và đăng xuất hai phía",
        lesson: `**Mục tiêu.** Cấu hình được Edge Service đăng nhập qua Keycloak, lấy được người dùng hiện tại, và đăng xuất ở cả ứng dụng lẫn Authorization Server.

**Đọc.** [11.4.2 Cấu hình tích hợp giữa Spring Security và Keycloak](#/docs/cnspring-11): phân tích từng dòng Listing 11.6, chú ý \`registrationId\`, scope \`openid\`, \`issuer-uri\`. [11.4.3 Cấu hình Spring Security cơ bản](#/docs/cnspring-11): \`oauth2Login()\` khác \`oauth2Client()\` ở đâu. [11.4.4 Xem xét context của người dùng đã xác thực](#/docs/cnspring-11): Hình 11.5, Listing 11.9 với \`@AuthenticationPrincipal\`, và Listing 11.10 rate limit theo từng người dùng. [11.4.5 Cấu hình đăng xuất trong Spring Security và Keycloak](#/docs/cnspring-11): Hình 11.6 và Listing 11.11.

**Bẫy.** Đăng xuất khỏi ứng dụng mặc định không đụng đến Keycloak: session bên đó vẫn sống, nên cần \`OidcClientInitiatedServerLogoutSuccessHandler\`. \`{baseUrl}\` được Spring tính lúc chạy, nhưng Keycloak vẫn đòi URL chính xác trong danh sách redirect, lên production phải cập nhật. Danh sách \`roles\` ở Listing 11.9 đang hardcode, chương 12 mới sửa.

**Tự kiểm tra.** Chuỗi đối tượng nào dẫn từ \`SecurityContext\` đến ID Token? Và vì sao chạy nhiều instance Edge Service vẫn không mất context đăng nhập?`,
      },
      {
        id: "cn-w11-4",
        text: "SPA: trả 401 thay vì redirect, CSRF bằng cookie và test security",
        lesson: `**Mục tiêu.** Giải thích được vì sao request AJAX chưa xác thực phải nhận \`401\`, vì sao phải giữ CSRF bật, và viết được slice test cho hai việc này.

**Đọc.** [11.5.1 Chạy ứng dụng Angular](#/docs/cnspring-11): route \`spa-route\` ở Listing 11.13. [11.5.2 Điều khiển luồng xác thực](#/docs/cnspring-11): Listing 11.14 với \`HttpStatusServerEntryPoint\`, Listing 11.15 với \`permitAll()\`. [11.5.3 Chống Cross-Site Request Forgery](#/docs/cnspring-11): Listing 11.16, nhất là \`WebFilter\` để subscribe vào \`CsrfToken\`. Sau đó đọc [11.6.1 Test OIDC authentication](#/docs/cnspring-11) và [11.6.2 Test CSRF](#/docs/cnspring-11), với \`mockOidcLogin()\` và \`csrf()\`.

**Bẫy.** Đừng tắt CSRF cho xong: sách cảnh báo ứng dụng đối diện trình duyệt như Edge Service phải giữ nó. Listing 11.13 ghi \`spring.gateway.routes\`, đường dẫn đúng là \`spring.cloud.gateway.routes\`. CORS là Cross-Origin Resource Sharing, và annotation đúng là \`@WebFluxTest\` chứ không phải \`@SpringWebFlux\`. Với Spring Security 6, CSRF cho SPA còn cần \`CsrfTokenRequestHandler\`, nên Listing 11.16 không đủ.

**Tự kiểm tra.** Vì sao lời gọi đăng nhập dùng \`window.open\` chứ không dùng \`HttpClient\`? Và request \`POST /logout\` trong test cần những gì để nhận \`302\`?`,
      },
    ],
  },
  {
    id: "cn-w12",
    week: "Tuần 12",
    title: "Token relay, RBAC, auditing và bảo vệ dữ liệu",
    goal: "Cấu hình được hai Resource Server nhận Access Token do gateway relay, giới hạn quyền ghi theo role, ghi lại người tạo dữ liệu và chỉ trả cho mỗi người dữ liệu của chính họ.",
    practice: "Lấy một REST API của bạn, lập bảng mỗi endpoint: ai được gọi, cần role nào, có giới hạn theo chủ sở hữu không. Cài nó thành Resource Server với converter cho claim `roles`, rồi viết test cho ba trường hợp 401, 403 và thành công, cộng một test chứng minh người dùng A không đọc được dữ liệu của người dùng B.",
    resources: [
      { label: "Chương 12 — Security: Authorization và auditing", href: "#/docs/cnspring-12" },
      { label: "Spring Security", href: "https://spring.io/projects/spring-security" },
    ],
    items: [
      {
        id: "cn-w12-1",
        text: "Access Token, token relay và đưa role vào token",
        lesson: `**Mục tiêu.** Phân biệt được ID Token với Access Token, gọi đúng tên bốn actor OAuth2 trong Polar Bookshop, và biết token được relay và lưu ở đâu.

**Đọc.** [12.1 Authorization và role với Spring Cloud Gateway và OAuth2](#/docs/cnspring-12): bốn actor và Hình 12.1. [12.1.1 Token relay từ Spring Cloud Gateway đến các service khác](#/docs/cnspring-12): Listing 12.1 với \`SaveSession\` và \`TokenRelay\`, Listing 12.2 với \`WebSessionServerOAuth2AuthorizedClientRepository\`, Hình 12.2 và 12.3. [12.1.2 Tùy chỉnh token và truyền role của người dùng](#/docs/cnspring-12): đổi claim \`realm_access.roles\` thành \`roles\`, thêm scope ở Listing 12.3, đọc claim ở Listing 12.4.

**Bẫy.** Access Token không dành cho Edge Service đọc: nó không phải audience, chỉ lưu rồi chuyển nguyên vẹn. Mặc định token nằm trong bộ nhớ, nên chạy nhiều instance sẽ hỏng nếu không chuyển vào web session. Đây là bearer token: ai cầm được cũng dùng được, vì thế thời hạn nên ngắn, sách gợi ý 5 phút. Claim \`roles\` chỉ được trả khi client xin scope \`roles\`.

**Tự kiểm tra.** Vì sao mapper của Keycloak phải đưa \`roles\` vào cả ID Token lẫn Access Token? Bên nào đọc token nào?`,
      },
      {
        id: "cn-w12-2",
        text: "Resource Server imperative và reactive, RBAC từ claim roles",
        lesson: `**Mục tiêu.** Viết được chính sách stateless JWT authentication cho cả hai stack và giải thích được \`hasRole("employee")\` khớp với authority nào.

**Đọc.** [12.2.1 Bảo vệ Spring Boot với vai trò OAuth2 Resource Server](#/docs/cnspring-12): Listing 12.7 và 12.8, đoạn về JWK Set và việc lấy public key kiểu lazy. [12.2.2 Role-based access control với Spring Security và JWT](#/docs/cnspring-12): Hình 12.6, Listing 12.9 và 12.10. Rồi [12.3.1 Bảo vệ Spring Boot với vai trò OAuth2 Resource Server](#/docs/cnspring-12): so Listing 12.18 với bản imperative, chú ý \`NoOpServerRequestCache\`.

**Bẫy.** Sách viết Spring Security lấy scope từ claim \`scopes\`; thực tế nó đọc \`scope\` hoặc \`scp\`, rồi thêm tiền tố \`SCOPE_\`. Chặn nút trên Angular theo role chỉ là trải nghiệm, không phải bảo vệ. CSRF được tắt ở đây vì API stateless và không phục vụ trình duyệt, đừng chép sang Edge Service. Với Spring Security 6, \`mvcMatchers\` thành \`requestMatchers\` và cấu hình JWT viết là \`oauth2ResourceServer(o -> o.jwt(...))\`.

**Tự kiểm tra.** Vì sao chọn JWT thay vì opaque token? Và thiếu bean \`JwtAuthenticationConverter\` thì request \`DELETE\` của Isabelle ra sao?`,
      },
      {
        id: "cn-w12-3",
        text: "Test security: JWT giả trong slice test, Keycloak thật trong integration test",
        lesson: `**Mục tiêu.** Chọn được loại test cho từng câu hỏi security và viết đủ ba kịch bản: được phép, bị cấm, chưa xác thực.

**Đọc.** [12.2.3 Test OAuth2 với Spring Security và Testcontainers](#/docs/cnspring-12): Listing 12.12 với \`jwt()\` và \`JwtDecoder\` mock; Listing 12.13 đến 12.15 với \`KeycloakContainer\`, \`@DynamicPropertySource\` và việc lấy token cho Isabelle, Bjorn. Sau đó [12.3.2 Test OAuth2 với Spring Security và Testcontainers](#/docs/cnspring-12): Listing 12.20 với \`mockJwt()\` và \`ReactiveJwtDecoder\`. Dừng ở lý do các integration test cũ bắt đầu thất bại.

**Bẫy.** Password Grant qua client \`polar-test\` chỉ dùng để test; sách không khuyến nghị cho production, và OAuth 2.1 đã loại nó. Slice test gán thẳng authority \`ROLE_employee\`, nên không chạy qua \`JwtAuthenticationConverter\`: converter sai tên claim thì test vẫn xanh, chỉ integration test với token thật mới lộ. Tên method \`whenPostRequestUnauthorizedThen403\` là trường hợp đã xác thực nhưng thiếu quyền, đừng lẫn với \`401\`.

**Tự kiểm tra.** Vì sao các integration test viết ở chương trước không còn chạy được? Mock \`JwtDecoder\` bỏ qua phần nào?`,
      },
      {
        id: "cn-w12-4",
        text: "Data auditing và chỉ trả đơn hàng cho chủ sở hữu",
        lesson: `**Mục tiêu.** Ghi được ai tạo và ai sửa cuối một entity ở cả JDBC lẫn R2DBC, và chặn người dùng xem đơn hàng của người khác.

**Đọc.** [12.4.1 Audit dữ liệu với Spring Security và Spring Data JDBC](#/docs/cnspring-12): Listing 12.21 đến 12.24, đặc biệt đoạn về migration backward compatible qua hai bản release. [12.4.2 Test data auditing với Spring Data và @WithMockUser](#/docs/cnspring-12): Listing 12.25. [12.4.3 Bảo vệ dữ liệu người dùng với Spring Security và Spring Data R2DBC](#/docs/cnspring-12): \`ReactiveAuditorAware\` ở Listing 12.26, rồi Listing 12.30 đến 12.32. [12.4.4 Test data auditing và bảo vệ dữ liệu với @WithMockUser và Spring Data R2DBC](#/docs/cnspring-12): Listing 12.33.

**Bẫy.** Với Keycloak, \`sub\` là UUID, nên \`createdBy\` thực tế lưu UUID chứ không phải username như sách mô tả. Lọc ở \`findAllByCreatedBy\` chỉ bảo vệ đường \`GET /orders\`; sách cảnh báo lập trình viên sau vẫn có thể gọi phương thức khác của repository và làm lộ dữ liệu. Sách bảo chạy \`OrderRepositoryR2dbcTests\` từ thư mục Catalog Service, đúng ra là Order Service.

**Tự kiểm tra.** Vì sao hai cột audit mới chưa được đặt \`NOT NULL\` ngay? Cần hai bản release nào để đạt được điều đó?`,
      },
    ],
  },
  {
    id: "cn-w13",
    week: "Tuần 13",
    title: "Observability, rồi configuration và Secret trên Kubernetes",
    goal: "Lần được một request từ log sang trace và metric, và dựng được cấu hình nhiều môi trường bằng ConfigMap, Secret và Kustomize mà không đưa bí mật vào Git.",
    practice: "Lấy một dịch vụ Spring Boot của bạn, bật liveness, readiness và endpoint prometheus qua Actuator, rồi ghi ra readiness group gồm gì và vì sao. Sau đó viết Kustomize base và overlay staging sinh ConfigMap từ application.yml, đổi một property, apply lại và ghi tên ConfigMap trước và sau cùng việc Pod có được thay hay không.",
    resources: [
      { label: "Chương 13 — Observability và monitoring", href: "#/docs/cnspring-13" },
      { label: "Chương 14 — Quản lý configuration và secret", href: "#/docs/cnspring-14" },
      { label: "opentelemetry.io — OpenTelemetry", href: "https://opentelemetry.io/" },
      { label: "kustomize.io — Kustomize", href: "https://kustomize.io/" },
    ],
    items: [
      {
        id: "cn-w13-1",
        text: "Log, metric, trace: ba loại telemetry và cách đi từ cái này sang cái kia",
        lesson: `**Mục tiêu.** Phân biệt được monitoring với observability, và nói được mỗi loại telemetry do ai thu, lưu ở đâu, theo kiểu push hay pull.

**Đọc.** [13.1.1 Logging với Spring Boot](#/docs/cnspring-13): log group, log ra standard output. [13.1.2 Quản lý log với Loki, Fluent Bit và Grafana](#/docs/cnspring-13): Hình 13.2, lướt YAML. [13.3 Metric và monitoring với Spring Boot Actuator, Prometheus và Grafana](#/docs/cnspring-13): Micrometer, \`/actuator/prometheus\`, common tag, annotation \`prometheus.io/*\` (Listing 13.18). Đọc kỹ [13.4 Distributed tracing với OpenTelemetry và Tempo](#/docs/cnspring-13): trace, span, tag; rồi [13.4.2 Cấu hình tracing trong Spring Boot với OpenTelemetry](#/docs/cnspring-13): Java Agent, ba biến môi trường, Listing 13.21, Hình 13.9.

**Bẫy.** Tin câu trong phần Tóm tắt rằng Tempo lưu metric: Tempo lưu trace, metric thuộc Prometheus. Sách dùng thẳng OTel agent và báo trước Spring Cloud Sleuth dừng ở Spring Boot 3, thay bằng Micrometer Tracing.

**Tự kiểm tra.** Prometheus và Tempo nhận dữ liệu khác nhau thế nào, và nhờ đâu bạn đi được từ một dòng log sang trace?`,
      },
      {
        id: "cn-w13-2",
        text: "Liveness, readiness và các endpoint quản lý của Actuator",
        lesson: `**Mục tiêu.** Cấu hình được hai probe cho một ứng dụng Spring Boot và quyết định được backing service nào nằm trong readiness.

**Đọc.** [13.2 Health probe với Spring Boot Actuator và Kubernetes](#/docs/cnspring-13): mở quyền \`/actuator/**\` và lời cảnh báo đi kèm, Listing 13.6–13.8. Đọc kỹ [13.2.2 Cấu hình health probe trong Spring Boot và Kubernetes](#/docs/cnspring-13): Hình 13.4, hai ví dụ Catalog Service và Redis, Listing 13.10–13.11. [13.5 Quản lý và monitoring ứng dụng với Spring Boot Actuator](#/docs/cnspring-13): Bảng 13.1. Sau đó lướt [13.5.1 Monitor các Flyway migration trong Spring Boot](#/docs/cnspring-13), [13.5.2 Công bố thông tin ứng dụng](#/docs/cnspring-13) và [13.5.3 Tạo và phân tích heap dump](#/docs/cnspring-13).

**Bẫy.** Đưa database hay service khác vào liveness cho "chắc". Sách nói liveness không phụ thuộc component ngoài, nếu không Kubernetes restart hàng loạt và gây cascading failure. Đừng công bố \`heapdump\` hay \`env\` ở nơi người ngoài gọi được: sách chỉ tạm mở trong cluster và khuyên production phải bảo vệ. \`mvcMatchers\` trong Listing 13.6 không còn ở Spring Security 6, nay là \`requestMatchers\`.

**Tự kiểm tra.** Vì sao Redis nên vào readiness của Edge Service, còn Catalog Service không nên vào readiness của Order Service?`,
      },
      {
        id: "cn-w13-3",
        text: "ConfigMap, Secret và chỗ đứng của Spring Cloud Config trên Kubernetes",
        lesson: `**Mục tiêu.** Chọn được cách đưa cấu hình vào Pod, và giải thích được vì sao Secret không tự bảo vệ được bạn.

**Đọc.** [14.1 Cấu hình ứng dụng trên Kubernetes](#/docs/cnspring-14): ba chiến lược đã dùng và ConfigMap/Secret là chiến lược thứ tư. [14.1.2 Refresh configuration lúc runtime bằng Spring Cloud Bus](#/docs/cnspring-14) và [14.1.3 Quản lý secret với Spring Cloud Config](#/docs/cnspring-14) lướt lấy ý. Đọc kỹ [14.2.1 Cấu hình Spring Boot với ConfigMap](#/docs/cnspring-14): property file so với config tree ở Hình 14.2, Listing 14.2–14.3. Đọc kỹ [14.2.2 Lưu thông tin nhạy cảm bằng Secret (hoặc không)](#/docs/cnspring-14): Sealed Secrets, External Secrets. Trong [14.2 Dùng ConfigMap và Secret trong Kubernetes](#/docs/cnspring-14), đọc thêm ba lựa chọn refresh.

**Bẫy.** Coi Base64 là mã hóa. Sách viết thẳng: Secret không hề bí mật; mã hóa trong etcd chỉ giúp lúc lưu trữ, không cho phép đưa manifest vào Git. Bẫy nữa: ConfigMap mount thành volume đổi thì Spring Boot tự nạp lại; mặc định nó chỉ đọc lúc khởi động. Repo \`kubernetes-external-secrets\` sách dẫn nay đã ngừng, dự án kế thừa là External Secrets Operator.

**Tự kiểm tra.** Vì sao sách ưu tiên mount volume hơn environment variable, và sách chọn cách refresh nào cho Polar Bookshop?`,
      },
      {
        id: "cn-w13-4",
        text: "Kustomize: generator, base và overlay cho nhiều môi trường",
        lesson: `**Mục tiêu.** Viết được một base và một overlay đổi profile, ConfigMap, image và số replica mà không chép lại manifest.

**Đọc.** [14.3 Quản lý configuration bằng Kustomize](#/docs/cnspring-14). Đọc kỹ [14.3.1 Dùng Kustomize để quản lý và cấu hình ứng dụng Spring Boot](#/docs/cnspring-14): \`configMapGenerator\`, hậu tố hash, Listing 14.4–14.9. [14.3.3 Định nghĩa configuration overlay cho staging](#/docs/cnspring-14): remote base, lý do tách repository \`polar-deployment\`. Sau đó [14.3.4 Tùy biến environment variable](#/docs/cnspring-14), [14.3.5 Tùy biến ConfigMap](#/docs/cnspring-14) với \`behavior: merge\`, [14.3.6 Tùy biến tên và phiên bản image](#/docs/cnspring-14), [14.3.7 Tùy biến số replica](#/docs/cnspring-14) (Listing 14.16 là bản đầy đủ).

**Bẫy.** Chép Listing 14.11 nguyên xi: overlay staging mà lại đặt \`SPRING_PROFILES_ACTIVE\` là \`prod\`; phải là \`staging\` thì \`application-staging.yml\` mới có tác dụng. \`patchesStrategicMerge\` nay deprecated, dùng \`patches\`; Kubeval ở Listing 14.9 không còn được bảo trì. \`ref=main\` chỉ là tạm, chương 15 thay bằng commit hash.

**Tự kiểm tra.** Base có biết gì về overlay không, và hậu tố hash trên tên ConfigMap mang lại điều gì?`,
      },
    ],
  },
  {
    id: "cn-w14",
    week: "Tuần 14",
    title: "Continuous delivery, GitOps, rồi native image và serverless với Knative",
    goal: "Vẽ được đường đi từ một commit đến Pod production qua Argo CD, và nói được khi nào nên đóng một ứng dụng Spring thành native image rồi chạy scale-to-zero trên Knative.",
    practice: "Chọn một dịch vụ Spring Boot của bạn và viết production overlay Kustomize cho nó (image tag là commit hash, hai replica, CPU/memory request và limit), chạy `kubectl kustomize .` và đọc lại YAML sinh ra. Sau đó viết một Knative Service cho cùng image đó, apply lên cluster local, chờ quá 30 giây và ghi lại Pod có biến mất không, request đầu tiên sau đó mất bao lâu.",
    resources: [
      { label: "Chương 15 — Continuous delivery và GitOps", href: "#/docs/cnspring-15" },
      { label: "Chương 16 — Serverless, GraalVM và Knative", href: "#/docs/cnspring-16" },
      { label: "opengitops.dev — bốn nguyên tắc GitOps", href: "https://opengitops.dev/" },
      { label: "knative.dev — tài liệu Knative", href: "https://knative.dev/" },
    ],
    items: [
      {
        id: "cn-w14-1",
        text: "Release candidate, acceptance stage và cấu hình production cho container Spring Boot",
        lesson: `**Mục tiêu.** Giải thích được vì sao dùng Git commit hash làm version, và đặt được CPU, bộ nhớ cho một container Spring Boot có lý do.

**Đọc.** [15.1.1 Đánh version release candidate cho continuous delivery](#/docs/cnspring-15): vì sao semantic versioning và \`0.0.1-SNAPSHOT\` không truy vết được, Listing 15.1. [15.1.3 Hiện thực acceptance stage bằng GitHub Actions](#/docs/cnspring-15): \`workflow_run\` và \`concurrency\` (Listing 15.2–15.4). [15.2.1 Định nghĩa configuration overlay cho production](#/docs/cnspring-15): lướt YAML, dừng ở remote base, config tree và \`behavior: merge\` (Listing 15.10–15.11). Đọc kỹ [15.2.2 Cấu hình CPU và bộ nhớ cho container Spring Boot](#/docs/cnspring-15): Listing 15.14, Java Memory Calculator, \`BPL_JVM_THREAD_COUNT\`. [15.2.3 Deploy Spring Boot trên production](#/docs/cnspring-15): rolling update, blue/green, canary.

**Bẫy.** Đối xử với CPU và bộ nhớ như nhau. CPU là compressible, chạm limit thì bị throttle. Bộ nhớ thì không: chạm limit là process bị \`OOMKilled\`, nên sách khuyên đặt request bằng limit. Ngoài ra \`patchesStrategicMerge\` trong các listing nay đã deprecated, dự án mới dùng \`patches\`.

**Tự kiểm tra.** Vì sao acceptance stage cần \`concurrency\`, và vì sao trong Listing 15.14 memory request bằng limit còn CPU thì không?`,
      },
      {
        id: "cn-w14-2",
        text: "Production stage và GitOps với Argo CD: platform pull thay vì pipeline push",
        lesson: `**Mục tiêu.** Mô tả được chuỗi acceptance stage, production stage, Argo CD, và phân biệt continuous delivery với continuous deployment.

**Đọc.** [15.3 Deployment pipeline: Production stage](#/docs/cnspring-15) và [15.3.2 Hiện thực production stage bằng GitHub Actions](#/docs/cnspring-15): event \`app_delivery\`, \`DISPATCH_TOKEN\`, Listing 15.17–15.18, Hình 15.7. Chú ý cảnh báo về việc giao token cho action bên thứ ba. Đọc kỹ [15.4 Continuous deployment với GitOps](#/docs/cnspring-15): bốn nguyên tắc của GitOps Working Group và Hình 15.8. Rồi [15.4.1 Hiện thực GitOps với Argo CD](#/docs/cnspring-15): lệnh \`argocd app create\` với \`--sync-policy auto\`, \`--auto-prune\`. [15.4.2 Ghép tất cả lại](#/docs/cnspring-15) lướt, giữ ý chặn \`/actuator/**\` ở Ingress (NGINX trả 403).

**Bẫy.** Chép nguyên lệnh \`sed\` ở Listing 15.18. Biểu thức \`ref=[\\w+]\` chỉ khớp một ký tự và phần thay thế làm mất \`ref=\`; nên viết dạng \`s/ref=[a-zA-Z0-9]*/ref=<version>/\`. Đường dẫn Argo CD ở 15.4.1 có chỗ thiếu \`kubernetes/\`, và menu GitHub nay là "Secrets and variables > Actions".

**Tự kiểm tra.** Continuous delivery khác continuous deployment ở đâu, và GitOps thay bước push deployment bằng gì?`,
      },
      {
        id: "cn-w14-3",
        text: "Native image với GraalVM, và business logic dưới dạng function",
        lesson: `**Mục tiêu.** Nêu được native image được và mất gì so với chạy trên JVM, và expose được một \`Supplier\` hay \`Function\` thành HTTP endpoint.

**Đọc.** Đọc kỹ [16.1.1 Hiểu về GraalVM và native image](#/docs/cnspring-16): AOT so với JIT, và các tính năng cần cấu hình thêm. [16.1.3 Compile ứng dụng Spring Boot thành native image](#/docs/cnspring-16): hai cách, \`nativeCompile\` và \`bootBuildImage\` với \`BP_NATIVE_IMAGE\` (Listing 16.7), khởi động thường dưới 100 ms. [16.2.1 Xây dựng ứng dụng serverless với Spring Cloud Function](#/docs/cnspring-16): Listing 16.9–16.11, quy ước GET/POST, CloudEvents. [16.2.2 Deployment pipeline: Build và publish](#/docs/cnspring-16): job native ở Listing 16.12.

**Bẫy.** Code trong sách đã cũ và có lỗi. Spring Native đã ngừng, Spring Boot 3 hỗ trợ native sẵn; task \`nativeBuild\` trong Listing 16.12 nay là \`nativeCompile\`. Listing 16.3 gọi \`nextInt(size() - 1)\` nên không bao giờ trả phần tử cuối, đúng là \`nextInt(size())\`. Listing 16.9 thiếu bean \`genreQuote\` và sai kiểu trả về; lấy bản trong repository. "AMPQ" là AMQP.

**Tự kiểm tra.** Vì sao build native lâu hơn, và khi có nhiều function thì endpoint gốc được gán cho function nào?`,
      },
      {
        id: "cn-w14-4",
        text: "Serverless và Knative: scale to zero, Knative Service, đánh đổi vendor lock-in",
        lesson: `**Mục tiêu.** Viết được một Knative Service tối thiểu, và quyết định được ứng dụng nào nên scale về không.

**Đọc.** [16.2 Ứng dụng serverless với Spring Cloud Function](#/docs/cnspring-16): phần mở đầu về scaling to zero và đánh đổi quyền kiểm soát, tính portable. [16.2.3 Deploy ứng dụng serverless lên cloud](#/docs/cnspring-16): container, native image, adapter cho FaaS. [16.3 Deploy ứng dụng serverless với Knative](#/docs/cnspring-16): Serving so với Eventing. [16.3.1 Thiết lập platform Knative local](#/docs/cnspring-16) lướt. [16.3.2 Deploy ứng dụng bằng Knative CLI](#/docs/cnspring-16): \`kn service create\`, Hình 16.3, mặc định 30 giây. Đọc kỹ [16.3.3 Deploy ứng dụng bằng manifest Knative](#/docs/cnspring-16): Listing 16.13, những resource Knative tạo bên dưới, annotation \`minScale\`.

**Bẫy.** Nghĩ Knative chỉ dành cho function hoặc native image. Sách nói nó chạy được mọi loại workload, kể cả cả hệ thống Polar Bookshop; chỉ scale-to-zero là nên dành cho ứng dụng kịp khởi động nhanh. Cũng đừng lẫn Knative Service với \`Service\` của Kubernetes. Chi tiết cài đặt và vị trí annotation thay đổi theo phiên bản, hãy đối chiếu knative.dev trước khi áp dụng.

**Tự kiểm tra.** Knative Service thay cho những resource nào, và làm sao giữ Catalog Service không bị scale về không?`,
      },
    ],
  },
];
