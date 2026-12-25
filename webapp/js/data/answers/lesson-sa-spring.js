// Đáp án mẫu cho câu tự kiểm — track Software Architecture with Spring (Packt).
// Khoá = id mục bài học. a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "sa-w1-1": {
    a: "Bản đầu tự tạo `CreditCardPayment` và `DebitCardPayment` bằng `new` và rẽ nhánh theo `typePayment`, nên đổi method signature hoặc thêm phương thức thanh toán đều phải sửa `ShoppingCart`. Bản sửa nhận interface `Payment` qua constructor và chỉ gọi `processPayment`. Muốn thêm `BankTransferPayment`, chỉ cần viết class mới hiện thực `Payment` và để client truyền nó vào; `ShoppingCart` không đổi dòng nào.",
    k: [
      "Coupling cao vì tự `new` class cụ thể và rẽ nhánh theo loại thanh toán",
      "Low coupling đạt nhờ interface `Payment` inject qua constructor",
      "Thêm cách thanh toán mới không phải sửa `ShoppingCart`",
    ],
  },
  "sa-w1-2": {
    a: "Vertical scaling nâng CPU, RAM, đĩa của server: dễ làm nhưng có giới hạn vật lý, đắt khi vượt một ngưỡng, và dựa vào một hay vài server mạnh dễ tạo single point of failure. Horizontal scaling thêm server hoặc node: tăng fault tolerance và giảm rủi ro single point of failure, nhưng phải quản lý phức tạp hơn, cần load balancing và sửa ứng dụng để phân tán công việc.",
    k: [
      "Vertical scaling dễ làm nhưng có trần và dễ thành single point of failure",
      "Horizontal scaling chịu lỗi tốt hơn",
      "Horizontal scaling đòi load balancing, quản lý phức tạp và sửa ứng dụng",
    ],
  },
  "sa-w1-3": {
    a: "Hệ CP ưu tiên consistency: khi mạng gặp sự cố nó có thể chặn thao tác để giữ dữ liệu nhất quán giữa các partition. Hệ AP ưu tiên availability: vẫn phản hồi, nhưng dữ liệu có thể không nhất quán giữa các node và được hàn gắn sau khi partition hết. Satisficing chọn phương án đầu tiên đạt tiêu chí tối thiểu thay vì tìm phương án tốt nhất, hợp khi gấp, chẳng hạn xử lý bug trên production.",
    k: [
      "CP có thể chặn thao tác để giữ nhất quán",
      "AP vẫn sẵn sàng nhưng dữ liệu có thể lệch giữa các node",
      "Satisficing chọn phương án đầu tiên đủ tốt",
    ],
  },
  "sa-w1-4": {
    a: "Utility tree nối các yêu cầu kinh doanh và kỹ thuật với thuộc tính chất lượng, mỗi yêu cầu được minh họa bằng scenario. Đội dùng các scenario đã xếp ưu tiên để đánh giá chiến lược kiến trúc, tìm trade-off, sensitivity point và risk. Với ADR đã Accepted, không sửa nội dung vì nó bất biến; đề xuất và chấp nhận một ADR mới thay thế, còn bản cũ chuyển sang trạng thái Superseded.",
    k: [
      "Utility tree gắn yêu cầu với thuộc tính chất lượng qua scenario",
      "Scenario dùng để đánh giá chiến lược, lộ trade-off và rủi ro",
      "ADR đã Accepted là bất biến, thay bằng ADR mới",
    ],
  },
  "sa-w2-1": {
    a: "Lo ngại hiệu năng khi tải nặng thuộc yêu cầu hiệu năng trong nhóm yếu tố vận hành: hành vi mong đợi ở tải trung bình và đỉnh, gồm response time, throughput, availability. Kiến trúc có thể được chỉnh, ví dụ dùng các microservice mở rộng được để xử lý lưu lượng tăng, hoặc lên kế hoạch load balancing, caching từ đầu. Stakeholder gián tiếp: đội hỗ trợ IT, đối tác bên ngoài phụ thuộc vào dữ liệu của hệ thống.",
    k: [
      "Hiệu năng ở tải đỉnh thuộc yếu tố vận hành",
      "Phản ứng bằng thiết kế mở rộng được, load balancing, caching",
      "Gián tiếp: đội hỗ trợ IT, đối tác phụ thuộc dữ liệu",
    ],
  },
  "sa-w2-2": {
    a: "Ví dụ của chương: hệ thống nên tải dashboard người dùng trong vòng hai giây, tức có con số kiểm chứng được qua testing và metric vận hành. Context diagram chỉ cho ranh giới hệ thống, người dùng và hệ thống bên ngoài. Container diagram phóng to vào trong: hệ thống chia thành các ứng dụng, data store, microservice nào, lựa chọn công nghệ mức cao và chúng giao tiếp với nhau ra sao.",
    k: [
      "NFR định lượng: dashboard tải trong vòng hai giây",
      "Context diagram: ranh giới, người dùng, hệ thống ngoài",
      "Container diagram: ứng dụng, data store, công nghệ, giao tiếp",
    ],
  },
  "sa-w2-3": {
    a: "Theo sách, đổi database schema chủ yếu ảnh hưởng data access layer (tầng persistence), các phần khác giữ nguyên nhờ mỗi tầng chỉ giao tiếp với tầng liền kề và tách bạch mối quan tâm. Hệ stateless không giữ thông tin giữa các request, mỗi request mang đủ thông tin, nên instance nào cũng xử lý được, thuận cho load balancing và redundancy; hệ stateful phải giữ state nhất quán giữa các instance.",
    k: [
      "Data access layer chịu ảnh hưởng chính",
      "Stateless: instance nào cũng xử lý được mỗi request",
      "Stateful phải đồng bộ state giữa các instance",
    ],
  },
  "sa-w2-4": {
    a: "Lưu plain text thì khi rò rỉ dữ liệu kẻ tấn công dùng được password ngay; `BCryptPasswordEncoder` hash password trước khi lưu, và nhờ salting nên hai người dùng cùng password vẫn có hash khác nhau. `@WithMockUser` mô phỏng test chạy trong security context của một người dùng có username, role chỉ định, không cần authentication thật, dùng để kiểm endpoint giới hạn theo role như `/admin`.",
    k: [
      "BCrypt hash kèm salt, rò rỉ không lộ password gốc",
      "WithMockUser giả lập người dùng có role cho test",
      "Không cần đăng nhập thật để kiểm phân quyền",
    ],
  },
  "sa-w3-1": {
    a: "Layer là phân tách logic của các component, còn tier tách vật lý một layer ra máy chạy khác nhau. `/api/products/123` dễ đọc, dùng danh từ số nhiều và định danh tài nguyên ngay trong URI, còn hành động do HTTP method (GET, POST, PUT, DELETE, PATCH) thể hiện; `/api/getProduct?id=123` nhét động từ vào đường dẫn nên trùng vai trò của method và lệch uniform interface.",
    k: [
      "Layer là tách logic, tier là tách vật lý",
      "URI chỉ tài nguyên bằng danh từ số nhiều",
      "Hành động do HTTP method thể hiện, không nằm trong URI",
    ],
  },
  "sa-w3-2": {
    a: "Ứng dụng stateless: không dùng session, client gửi token trong header `Authorization` ở mỗi request, nên sách coi là không cần CSRF protection. `JwtAuthenticationFilter` được thêm trước `UsernamePasswordAuthenticationFilter`; khi token hợp lệ, nó trích username, tìm người dùng trong database và đặt thông tin vào authentication context để các layer khác dùng. Token không hợp lệ thì request bị từ chối.",
    k: [
      "API stateless dùng bearer token nên tắt CSRF",
      "Filter đứng trước UsernamePasswordAuthenticationFilter",
      "Token hợp lệ: nạp user và đặt vào authentication context",
    ],
  },
  "sa-w3-3": {
    a: "Khi dữ liệu chia ra nhiều service, giữ nhất quán trở nên khó và thường cần distributed transaction; sách nêu eventual consistency cùng các pattern như SAGA và Two-Phase Commit, ngoài ra báo cáo tổng hợp dữ liệu cũng phức tạp. Authentication service cần luôn sẵn sàng để người dùng đăng nhập được, ghi ít đến vừa, đọc nhiều, và chấp nhận eventual consistency ở một số khía cạnh như đăng xuất, nên chọn AP.",
    k: [
      "Khó giữ nhất quán dữ liệu giữa các service",
      "Eventual consistency, SAGA, Two-Phase Commit",
      "Authentication phải luôn đăng nhập được, chấp nhận eventual consistency",
    ],
  },
  "sa-w3-4": {
    a: "Use case chỉ phụ thuộc interface `UserRepository` nằm ở vòng trong; data source `UserRestApi` ở vòng ngoài hiện thực interface đó và được inject trong class cấu hình, nên mọi dependency hướng vào trong theo dependency inversion. Temporal coupling là khi một service phụ thuộc vào sự sẵn sàng và thời điểm của service khác: A phải chờ B phản hồi mới tiếp tục được, dễ gây độ trễ và cascading failure.",
    k: [
      "Use case phụ thuộc interface, data source bên ngoài hiện thực nó",
      "Dependency inversion giữ dependency hướng vào trong",
      "Temporal coupling: phải chờ service khác mới đi tiếp",
    ],
  },
  "sa-w4-1": {
    a: "`get(0)` luôn lấy instance đầu tiên nên các instance còn lại không nhận tải, và service gọi phải tự lo việc chọn instance cùng failover. Với `@LoadBalanced` trên `RestClient.Builder`, lời gọi dùng virtual hostname `USER-SERVICES`; Spring Cloud LoadBalancer lấy danh sách instance từ Eureka, cache tại client, làm mới định kỳ và phân phối request theo round-robin giữa các instance.",
    k: [
      "`get(0)` dồn lời gọi vào một instance, failover phải tự viết",
      "`@LoadBalanced` cho phép gọi theo virtual hostname",
      "LoadBalancer cache danh sách từ Eureka và chia round-robin",
    ],
  },
  "sa-w4-2": {
    a: "Predicate `Path` khớp request có đường dẫn bắt đầu bằng `/authentication/`, filter `RewritePath` bỏ tiền tố nên đường dẫn còn `/v1/api/auth`, và `uri: lb://authentication-services` gửi nó tới một instance của service đó qua load balancer. Trong `CustomGlobalFilter`, phần thêm header vào request trước `chain.filter` là pre-filter; phần nằm trong `then(Mono.fromRunnable(...))`, thêm `x-correlation-id` vào response, là post-filter.",
    k: [
      "Đường dẫn được viết lại thành `/v1/api/auth`",
      "`lb://` định tuyến tới service có load balancing",
      "Post-filter là phần trong `then(Mono.fromRunnable(...))` sau `chain.filter`",
    ],
  },
  "sa-w4-3": {
    a: "Tiền tố `optional:` cho phép ứng dụng vẫn khởi động khi configuration services không khả dụng, khi đó nó chỉ có cấu hình cục bộ. Sau khi sửa trên Git, config server phục vụ giá trị mới nhưng ứng dụng đang chạy chưa đổi: phải restart, hoặc dùng `@RefreshScope` ở bean đọc property rồi gửi POST tới `/actuator/refresh` để lấy giá trị mới nhất.",
    k: [
      "`optional:` giúp ứng dụng khởi động dù config server chết",
      "Ứng dụng đang chạy không tự cập nhật property",
      "Cần restart hoặc `@RefreshScope` kèm POST `/actuator/refresh`",
    ],
  },
  "sa-w4-4": {
    a: "Rate limiter giới hạn tổng số lời gọi trong một khung thời gian, còn bulkhead giới hạn số lời gọi đồng thời để lỗi hay tải của một chỗ không lan sang chỗ khác. Circuit breaker ở open chặn request; sau thời gian chờ nó sang half-open và chỉ cho một số ít lời gọi thử. Nếu thử thành công nó về closed, nếu thất bại thì quay lại open.",
    k: [
      "Rate limiter giới hạn theo khung thời gian, bulkhead theo số lời gọi đồng thời",
      "Open chuyển sang half-open sau thời gian chờ",
      "Half-open thử giới hạn: thành công thì closed, lỗi thì open",
    ],
  },
  "sa-w5-1": {
    a: "Trong orchestration, message thường là command: orchestrator ra chỉ thị cho service làm bước tiếp theo. Trong choreography, message là event, tức sự thật đã xảy ra, và mỗi service tự quyết phản ứng. Kafka theo mô hình pull: consumer tự kéo message theo nhịp của mình nên kiểm soát được tốc độ xử lý và batch, đổi lại có thể thêm latency do khoảng cách giữa các lần polling.",
    k: [
      "Orchestration dùng command từ bộ điều khiển trung tâm",
      "Choreography dùng event, service tự quyết định",
      "Kafka là pull: kiểm soát tốc độ tốt, có thể thêm latency",
    ],
  },
  "sa-w5-2": {
    a: "Event notification chỉ mang ID và rất ít dữ liệu, nên consumer thường phải gọi thêm sang service khác để lấy chi tiết, sinh phụ thuộc và latency; có thể giảm bằng shared cache hoặc event-carried state transfer. Outbox ngăn mất event khi service crash sau lúc commit database nhưng trước lúc gửi: event được ghi vào bảng outbox trong cùng transaction với dữ liệu, rồi tiến trình nền publish sau.",
    k: [
      "Consumer phải gọi ngược để lấy thêm dữ liệu",
      "Outbox ghi event cùng transaction với dữ liệu nghiệp vụ",
      "Tiến trình nền publish nên không mất event khi crash sau commit",
    ],
  },
  "sa-w5-3": {
    a: "Mỗi partition chỉ được cấp cho đúng một consumer trong group, nên ba instance xử lý ba partition, instance thứ tư ngồi rảnh cho đến khi một instance khác chết và partition được gán lại. Muốn giữ thứ tự thì gửi các message liên quan với cùng một key để chúng vào cùng partition. Thứ tự chỉ được bảo đảm trong một partition, theo offset, không phải trên toàn topic.",
    k: [
      "Instance thứ tư rảnh vì mỗi partition chỉ có một consumer trong group",
      "Cùng key thì cùng partition",
      "Thứ tự chỉ bảo đảm trong một partition",
    ],
  },
  "sa-w5-4": {
    a: "Người dùng có 1,000.00; sau bid đầu, 600.00 đã được giữ chỗ, nên tổng đã giữ cộng bid mới là 1,200.00, lớn hơn số dư, escrow service trả `REJECTED`. Vì điều kiện kiểm tra tính theo từng người dùng, nên dùng `userId` làm key: các bid của cùng người vào cùng partition và được xử lý tuần tự, còn người khác nhau được chia sang các partition khác để chạy song song.",
    k: [
      "Tổng giữ chỗ cộng bid mới là 1,200.00 vượt số dư 1,000.00",
      "Key `userId` giữ tuần tự theo người dùng",
      "Người dùng khác nhau xử lý song song trên nhiều partition",
    ],
  },
  "sa-w6-1": {
    a: "Nên tránh ở hệ thời gian thực cần latency thấp, ứng dụng có component tightly coupled hoặc dùng chung state, ứng dụng tương tác với người dùng, workflow phức tạp và tính toán liên tục chạy dài. `JobRepository` lưu metadata thực thi trong database: job, step, trạng thái, parameter và lịch sử. Nhờ đó có thể tiếp tục job từ chỗ lỗi, retry, giám sát và giữ tính toàn vẹn của batch.",
    k: [
      "Tránh khi cần latency thấp, tương tác người dùng hoặc dùng chung state",
      "Tránh với workflow phức tạp hoặc tính toán chạy dài",
      "`JobRepository` lưu metadata để restart, retry và giám sát",
    ],
  },
  "sa-w6-2": {
    a: "`@StepScope` làm bean được tạo cho mỗi lần thực thi step, nhờ đó constructor nhận được job parameter muộn (late binding) qua `#{jobParameters['usersFile']}`, giá trị chỉ có khi job được khởi chạy. Với chunk 100, reader và processor xử lý từng item đến đủ 100 rồi `ItemWriter` nhận cả chunk và ghi một lượt bằng `batchUpdate`, mỗi chunk nằm trong một transaction.",
    k: [
      "`@StepScope` cho late binding job parameter mỗi lần chạy step",
      "Writer nhận cả chunk 100 item và ghi theo batch",
      "Mỗi chunk được xử lý trong một transaction",
    ],
  },
  "sa-w6-3": {
    a: "`Consumer` nhận input và không trả gì; `Supplier` không nhận input, chỉ tạo output, ở đây gửi message hardcode và trả về một `String`; `Function` nhận input và trả kết quả. Cảnh báo hợp với FaaS vì batch chỉ chạy mỗi ngày một lần, giữ một ứng dụng chạy liên tục là phí tài nguyên và tiền, còn FaaS chỉ tính tiền cho thời gian function thực sự chạy.",
    k: [
      "`Consumer` chỉ nhận, `Supplier` chỉ trả, `Function` cả hai",
      "Batch chạy thưa nên không cần ứng dụng thường trực",
      "FaaS chỉ tính tiền thời gian chạy",
    ],
  },
  "sa-w6-4": {
    a: "Property `spring.cloud.function.definition=alertSlackChannelFunction` chỉ định function được gọi khi Lambda được kích hoạt; nó cần thiết khi có nhiều function và nên khai báo cả khi chỉ có một. Handler trong Runtime settings được đặt là `org.springframework.cloud.function.adapter.aws.FunctionInvoker::handleRequest`, adapter này che chi tiết của Lambda và chuyển lời gọi tới đúng Spring function.",
    k: [
      "`spring.cloud.function.definition` chọn function được gọi",
      "Handler là `FunctionInvoker::handleRequest` của adapter AWS",
    ],
  },
  "sa-w7-1": {
    a: "Input validation làm việc ở đầu vào: kiểm tra kiểu, độ dài, mẫu (regex) và cùng với parameterized query để chặn SQL Injection. Output encoding làm việc ở đầu ra: ký tự như `<`, `>`, `&` được escape để trình duyệt coi là nội dung chứ không phải code, ngăn XSS; Thymeleaf `th:text` làm điều này mặc định. CSRF protection không cần cho stateless microservice dùng token-based authentication, nhưng nên giữ cho giao diện web stateful dựa vào cookie.",
    k: [
      "Input validation cùng prepared statement chặn SQL Injection ở đầu vào",
      "Output encoding vô hiệu script ở đầu ra, ngăn XSS",
      "Chỉ tắt CSRF cho API stateless dùng token; web dựa cookie thì giữ",
    ],
  },
  "sa-w7-2": {
    a: "Người dùng thường thực hiện được hành động của quản trị viên là Elevation of privilege trong STRIDE, và ứng với Broken access control, mục đầu tiên của OWASP Top 10 2021, do access control không được thực thi đúng. Repudiation là việc người dùng chối bỏ hành động đã làm; sách cho biết thiếu logging và cơ chế quy trách nhiệm thì khó chứng minh, nên biện pháp là logging đầy đủ để truy được ai làm gì.",
    k: [
      "Elevation of privilege trong STRIDE",
      "Broken access control trong OWASP Top 10",
      "Repudiation giảm thiểu bằng logging và cơ chế quy trách nhiệm",
    ],
  },
  "sa-w7-3": {
    a: "Ứng dụng di động là public client, không giữ được secret, nên dùng authorization code với PKCE: code challenge và verifier sinh động ngăn việc đánh cắp authorization code. Để biết người dùng là ai cần OIDC, tức xin scope `openid` để nhận ID token chứa các claim danh tính ở dạng JSON; thêm scope `profile` hoặc `email` khi cần thông tin hồ sơ. Access token dùng để gọi resource server.",
    k: [
      "Authorization code với PKCE cho public client",
      "Scope openid để nhận ID token",
      "Thêm profile hoặc email để lấy thông tin hồ sơ",
    ],
  },
  "sa-w7-4": {
    a: "`redirect-uri` của client phải khớp với `redirectUri` đã đăng ký trong `RegisteredClient` (`/login/oauth2/code/client-server-oidc`, trong đó `client-server-oidc` là registration ID); lệch thì authorization server không gửi code về đó được. Resource server chỉ cần public key của cặp khóa RSA, lấy từ authorization server qua `issuer-uri`, để xác minh chữ ký số của JWT; private key chỉ dùng để ký ở authorization server.",
    k: [
      "redirectUri hai phía phải khớp, gồm cả registration ID",
      "Resource server xác minh bằng public key lấy qua issuer-uri",
      "Private key chỉ nằm ở authorization server để ký token",
    ],
  },
  "sa-w8-1": {
    a: "Metric cho biết thời gian phản hồi là bao nhiêu và, khi theo dõi theo thời gian, giá trị đó là bình thường, nhanh hay chậm, là outlier hay nhất quán. Trace cho bản đồ hành trình của request qua các service và component, nên chỉ ra thời gian bị tiêu ở đâu, ví dụ một lời gọi database, API ngoài hay service khác. Log bổ sung chi tiết sự kiện: request gửi lúc nào, đã làm những gì, bắt đầu và kết thúc khi nào.",
    k: [
      "Metric định lượng và so với mức thường thấy",
      "Trace chỉ ra thời gian bị tiêu ở service hay component nào",
      "Log ghi chi tiết từng sự kiện",
    ],
  },
  "sa-w8-2": {
    a: "Một request có một trace ID theo nó suốt vòng đời, còn mỗi tương tác với service tạo một span riêng với span ID riêng; hai bước như Hình 11.7 là một trace ID và các span 1, 2 được correlate dưới nó. Chọn New Relic khi muốn giải pháp tất cả trong một, dễ thiết lập, ít bảo trì và chấp nhận trả phí SaaS. Bộ ELK, Micrometer, OpenTelemetry, Zipkin linh hoạt và kiểm soát nhiều hơn nhưng phải tự cấu hình, quản lý.",
    k: [
      "Một trace ID cho cả request, mỗi bước một span ID",
      "New Relic dễ dùng, ít bảo trì nhưng tốn phí",
      "Bộ mã nguồn mở linh hoạt nhưng cần nhiều công cấu hình",
    ],
  },
  "sa-w8-3": {
    a: "Testcontainers cung cấp đúng loại database dùng ở production, nên kiểm được cả procedure, function và tính năng H2 không có, mà vẫn cô lập, dùng một lần. `@DataJpaTest` chỉ nạp phần liên quan đến persistence như repository, entity mapping và `EntityManager`, nên nhanh và tập trung. `@SpringBootTest` dựng toàn bộ application context, gồm cả web, security và các component không liên quan đến persistence.",
    k: [
      "Testcontainers dùng đúng database như production",
      "DataJpaTest chỉ nạp phần persistence",
      "SpringBootTest nạp toàn bộ application context",
    ],
  },
  "sa-w8-4": {
    a: "100 thread, mỗi thread lặp 10 lần nên có 1.000 request, khớp cột # Samples; ramp-up 10 giây chỉ quyết định thời gian khởi tạo đủ các thread, không làm đổi tổng số. Trong TDD, bước Refactor cải thiện cấu trúc và hiệu quả của code khi test đã pass mà không thay đổi hành vi; trước đó là Red viết test sẽ fail và Green viết lượng code tối thiểu để test pass.",
    k: [
      "100 thread nhân 10 vòng lặp là 1.000 request",
      "Ramp-up chỉ là thời gian khởi tạo thread",
      "Refactor đổi cấu trúc khi test đã pass, giữ nguyên hành vi",
    ],
  },
  "sa-w9-1": {
    a: "Theo sách, Minor GC thường xuyên có thể cho thấy Young Generation không đủ chỗ; còn Major GC dừng kéo dài thường do quá nhiều object được promote lên Old Generation. Có thể chỉnh tỉ lệ hai vùng bằng `-XX:NewRatio` và chỉnh Survivor space bằng `-XX:SurvivorRatio`. Trong container, heap chỉ là một phần bộ nhớ của JVM: Metaspace, thread stack và direct buffer cũng tốn chỗ, và OS cũng cần phần của nó. Vì vậy sách nêu khuyến nghị phổ biến là cấp 50-70% bộ nhớ khả dụng cho heap, đặt bằng `-XX:MaxRAMPercentage`.",
    k: [
      "Minor GC thường xuyên: Young Generation có thể quá nhỏ",
      "Major GC dừng lâu: quá nhiều object bị promote lên Old Generation",
      "Phải chừa chỗ cho Metaspace, thread stack, direct buffer và OS; heap khoảng 50-70%",
    ],
  },
  "sa-w9-2": {
    a: "Case 1 cần giảm thời gian dừng Major GC làm nghẽn request lúc cao điểm nên chọn G1, vốn được thiết kế để giảm thiểu khoảng dừng, kèm `-XX:MaxGCPauseMillis`. Case 2 có heap lớn với nhiều object lớn sống lâu nên chọn ZGC vì tạm dừng ngắn và scale tốt. Case 3 chạy trong Kubernetes, bộ nhớ bị giới hạn, nên chọn Shenandoah để thu gom đồng thời kèm nén bộ nhớ, cùng heap theo phần trăm và giới hạn Metaspace. Theo dõi liên tục trên production dùng JFR (overhead thấp) rồi phân tích bằng JMC; tìm memory leak trong heap dump dùng Eclipse MAT.",
    k: [
      "G1 để giảm khoảng dừng cho web latency; ZGC cho heap lớn cần dừng ngắn",
      "Shenandoah: thu gom đồng thời và nén bộ nhớ trong container bị giới hạn",
      "JFR/JMC để profiling liên tục; Eclipse MAT để tìm memory leak",
    ],
  },
  "sa-w9-3": {
    a: "`@CacheEvict` chỉ xóa cache cục bộ của instance A, thay đổi không lan sang instance khác. Instance B vẫn có thể trả danh sách cũ đã cache cho đến khi entry hết hạn (cấu hình trong sách là 10 phút sau khi ghi) hoặc bị loại. Redis là cache tập trung mà mọi instance cùng truy cập, nên chúng chia sẻ một bản dữ liệu: khi thêm sản phẩm, entry bị xóa trong Redis thì instance nào đọc sau đó cũng gặp cache miss và lấy lại từ database. Vì code dùng annotation của Spring Cache nên chỉ cần đổi dependency và cấu hình.",
    k: [
      "Instance B vẫn có thể trả dữ liệu cũ cho tới khi hết TTL",
      "Cache cục bộ không lan truyền eviction giữa các instance",
      "Redis là cache tập trung, mọi instance cùng đọc và xóa một bản",
    ],
  },
  "sa-w9-4": {
    a: "Chọn virtual threads. Theo Bảng 13.1, virtual threads giữ mô hình blocking, imperative, hoạt động trơn tru với thư viện hiện có kể cả thư viện blocking, đường cong học tập thấp và code đơn giản. Reactive thì cần thư viện và framework reactive như Reactor, WebFlux, phải nối chuỗi lời gọi bất đồng bộ và có thể buộc phải refactor. Từ Spring Boot 3.2 và Spring Framework 6.1, bật bằng `spring.threads.virtual.enabled=true` để Spring MVC xử lý request trên virtual thread; kiểm tra bằng `/actuator/threaddump`.",
    k: [
      "Chọn virtual threads vì chạy được với thư viện blocking và code vẫn kiểu đồng bộ",
      "WebFlux cần non-blocking từ đầu đến cuối và thường phải refactor",
      "Bật bằng `spring.threads.virtual.enabled=true` (Spring Boot 3.2 trở lên)",
    ],
  },
  "sa-w10-1": {
    a: "Kubernetes phát hiện và restart hoặc thay container để duy trì desired state. Trên mỗi worker node, kubelet nhận chỉ thị từ control plane, liên tục giám sát trạng thái container và restart khi cần; ở mức cluster, control plane bảo đảm đủ số replica đang chạy. Sách khuyên tránh Kubernetes cho ứng dụng đơn giản ít cần scale, vì độ phức tạp có thể lớn hơn lợi ích, và cho đội nhỏ thiếu chuyên môn để vận hành, bảo trì. Ngoài ra còn đường cong học tập dốc và overhead tài nguyên, chi phí.",
    k: [
      "Container lỗi được restart hoặc thay thế để về desired state",
      "kubelet giám sát container trên worker node",
      "Không nên dùng cho ứng dụng đơn giản ít scale hoặc đội nhỏ thiếu chuyên môn",
    ],
  },
  "sa-w10-2": {
    a: "File `/etc/hosts` trỏ `authentication-services.com` về 127.0.0.1, minikube tunnel đưa traffic vào cluster tới Ingress controller NGINX. Rule của Ingress khớp host và path prefix `/v1/api/auth`, chuyển tới Service `authentication-services` cổng 80; Service (ClusterIP) chọn Pod có label `app: authentication-services` và chuyển tới `targetPort` 8080 của container. Để gọi user service, Pod dùng DNS nội bộ `http://user-services.default.svc.cluster.local`, truyền qua biến môi trường `USER-SERVICES`.",
    k: [
      "Ingress khớp host và path rồi chuyển tới Service cổng 80",
      "Service chọn Pod theo label và chuyển tới `targetPort` 8080",
      "Gọi nội bộ bằng DNS `user-services.default.svc.cluster.local`",
    ],
  },
  "sa-w10-3": {
    a: "Đó là continuous delivery: build thành công được tự động deploy lên staging, còn việc đưa lên production phải kích hoạt thủ công sau khi xác nhận phần mềm hoạt động đúng. Để thành continuous deployment thì bỏ bước phê duyệt thủ công, để khi test ở staging pass thì build tự động được deploy lên production. Muốn làm an toàn cần các nguyên tắc sách nêu: test tự động khiến build fail khi có lỗi, môi trường test mô phỏng production, deployment nhỏ, tăng dần để giảm rủi ro và dễ rollback.",
    k: [
      "Có bước phê duyệt thủ công trước production là continuous delivery",
      "Continuous deployment bỏ bước đó, test ở staging pass là tự lên production",
      "Cần test tự động chặn được build lỗi và deployment nhỏ dễ rollback",
    ],
  },
  "sa-w10-4": {
    a: "Các stage: `Checkout`, `Build` (`mvn clean package -DskipTests`), `Test` (`mvn test`), `Build Docker Image`, `Push Docker Image`, `Deploy to Minikube`; sau đó block `post` báo thành công hoặc thất bại. Mật khẩu được lưu trong Credentials của Jenkins với ID `dockerhub-credentials`. Stage push dùng `withCredentials` và `usernamePassword` để đưa vào hai biến `DOCKER_USERNAME`, `DOCKER_PASSWORD`, rồi chuyển mật khẩu cho `docker login` qua `--password-stdin`.",
    k: [
      "Checkout, Build, Test, Build Docker Image, Push Docker Image, Deploy to Minikube",
      "Credential lưu trong Jenkins với ID `dockerhub-credentials`",
      "`withCredentials` cấp biến môi trường, đăng nhập bằng `--password-stdin`",
    ],
  },
};
