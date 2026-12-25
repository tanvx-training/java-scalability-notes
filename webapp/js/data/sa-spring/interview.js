// Ngân hàng câu hỏi phỏng vấn Software Architecture with Spring — 24 câu, 6 chủ đề × 4 cấp độ.
//
// Nguồn: bản dịch tiếng Việt Software Architecture with Spring (Wanderson Xesquevixos — Packt).
// Code trong câu hỏi viết theo Spring Boot 3 / Spring Security 6, không chép chỗ sách in sai.
//
// GIỮ NGUYÊN id — tiến độ lưu theo id.

export const saSpringInterview = [
  // ===== saspring-decide =====
  {
    id: "saspring-iq01",
    field: "sa-spring",
    topic: "saspring-decide",
    level: 1,
    minutes: 5,
    question: "Đồng nghiệp nói: \"chọn thư viện mapping hay chia package đều là quyết định kiến trúc\". Bạn phân biệt software architecture với software design bằng gì, và vì sao phân biệt đó ảnh hưởng đến cách ra quyết định?",
    mustCover: [
      "Architecture là cấu trúc **mức cao**: component lớn, quan hệ và giao tiếp giữa chúng; design đi vào cách hiện thực bên trong",
      "Quyết định kiến trúc đến **sớm** và **tốn kém khi đảo ngược** vì ảnh hưởng toàn hệ thống",
      "Kiến trúc gắn với thuộc tính chất lượng (scalability, bảo mật, availability) và mục tiêu kinh doanh, nên có stakeholder ngoài team dev",
    ],
    model: "Tiêu chí thực dụng nhất là phạm vi tác động và giá phải trả khi đổi ý. Kiến trúc trả lời hệ thống gồm những component lớn nào, chúng nói chuyện ra sao, dữ liệu nằm ở đâu, deploy thế nào. Design trả lời bên trong một component thì class, interface và pattern được tổ chức ra sao. Chọn monolith hay microservices, chọn database, chọn giao tiếp đồng bộ hay qua event là kiến trúc: đổi sau này kéo theo nhiều team, dữ liệu phải di chuyển, hợp đồng phải sửa. Đổi thư viện mapping trong một service thường chỉ là design. Ranh giới không tuyệt đối: một lựa chọn nhỏ mà lan ra mọi service (ví dụ format của event dùng chung) thì đã thành kiến trúc. Phân biệt này quyết định quy trình: quyết định kiến trúc đáng được thu thập thông tin, so sánh phương án, đánh giá trade-off theo thuộc tính chất lượng, ghi lại bằng ADR và có người ngoài team tham gia vì nó chạm chi phí, thời hạn và tuân thủ. Quyết định design thì nên để team tự làm và sửa nhanh, áp quy trình nặng chỉ làm chậm.",
    redFlags: [
      "Cho rằng kiến trúc là việc vẽ sơ đồ của một người, còn code thì không liên quan",
      "Lấy độ khó kỹ thuật làm tiêu chí: việc khó chưa chắc là việc kiến trúc",
    ],
    probes: [
      "Kể một quyết định bạn tưởng là design nhưng hoá ra khó đảo ngược.",
      "Coupling và cohesion giúp bạn đặt ranh giới component thế nào?",
    ],
    refs: ["saspring-01", "saspring-02"],
  },
  {
    id: "saspring-iq02",
    field: "sa-spring",
    topic: "saspring-decide",
    level: 2,
    minutes: 8,
    code: {
      lang: "markdown",
      text: `# ADR-007: Dùng Kafka

Date: 2026-03-02
Status: Accepted

## Context
Hệ thống cần hiện đại hơn.

## Decision
Chúng ta sẽ dùng Kafka.

## Consequences
Hệ thống sẽ scale tốt hơn.`,
    },
    question: "Bạn review ADR này trong pull request. Nó thiếu gì để sáu tháng nữa vẫn còn giá trị? Viết lại phần Context và Consequences theo tình huống: auction service gọi đồng bộ sang escrow service và bị treo khi escrow chậm.",
    mustCover: [
      "Context phải nêu **vấn đề và ràng buộc cụ thể** đã dẫn tới quyết định, đủ để người sau biết khi nào tiền đề không còn đúng",
      "Consequences phải ghi **cả mặt giá phải trả**: eventual consistency, xử lý message trùng, vận hành thêm broker",
      "Ghi các phương án đã cân nhắc (ví dụ giữ REST kèm timeout và circuit breaker) và lý do loại",
      "Tiêu đề, Decision nêu phạm vi rõ bằng câu chủ động; khi đổi ý thì viết ADR mới thay thế, cập nhật status",
    ],
    model: "ADR trên chỉ ghi kết luận, không ghi lý do, nên người đến sau không thể biết có còn nên giữ nó không. Context nên viết: auction service gọi đồng bộ escrow service để kiểm tra số dư khi đặt giá; escrow chậm thì thread của auction bị giữ, lỗi lan sang cả các thao tác không liên quan; người đặt giá chấp nhận thấy trạng thái `PENDING` trong vài giây. Decision thu hẹp phạm vi: luồng đặt giá giữa hai service chuyển sang event qua Kafka, các lời gọi truy vấn vẫn dùng REST. Nên có mục phương án đã loại: giữ REST với timeout, circuit breaker (đơn giản hơn nhưng vẫn ràng buộc escrow phải sống lúc đặt giá). Consequences phải trung thực hai chiều: được tách rời về thời gian, escrow tạm dừng thì bid vẫn nhận; mất câu trả lời tức thì, phải có trạng thái trung gian, consumer phải idempotent, cần outbox để không mất event, thêm broker phải vận hành và giám sát consumer lag. Sách lưu ý không có chuẩn ADR bắt buộc, nhưng các template phổ biến như Nygard hay MADR đủ dùng; lưu cạnh code trong Git.",
    redFlags: [
      "Sửa thẳng nội dung ADR cũ khi đổi quyết định, làm mất lịch sử lý do",
      "Consequences chỉ liệt kê lợi ích, giống bài quảng cáo công nghệ",
      "Biến ADR thành tài liệu thiết kế dài nhiều trang khiến không ai viết và bảo trì",
    ],
    probes: [
      "Quyết định nào thì không đáng viết ADR?",
      "Stakeholder phản đối ADR đã Accepted thì bạn xử lý theo quy trình nào?",
    ],
    refs: ["saspring-02"],
  },
  {
    id: "saspring-iq03",
    field: "sa-spring",
    topic: "saspring-decide",
    level: 3,
    minutes: 10,
    question: "Team tranh cãi giữa ba hướng cho một hệ thống giám sát sức khoẻ: dữ liệu nhạy cảm, cần cảnh báo gần thời gian thực, số người dùng sẽ tăng. Bạn tổ chức việc đánh giá trade-off thế nào thay vì để người nói to nhất thắng?",
    mustCover: [
      "Bắt đầu từ **mục tiêu kinh doanh**, rồi mới tới thuộc tính chất lượng và kiến trúc đề xuất",
      "Cụ thể hoá thuộc tính chất lượng thành **scenario đo được** và xếp ưu tiên (utility tree)",
      "Đối chiếu từng phương án với scenario để lộ ra **rủi ro và điểm đánh đổi**",
      "Stakeholder ngoài team phát triển tham gia và kết quả được ghi lại",
    ],
    tradeoffs: [
      { option: "ATAM đầy đủ", when: "Quyết định lớn, khó đảo ngược, nhiều stakeholder có mục tiêu xung đột, đủ thời gian tổ chức nhiều buổi" },
      { option: "Rút gọn: vài scenario ưu tiên + ADR", when: "Quyết định phạm vi một team, rủi ro vừa phải, cần chốt trong vài ngày" },
      { option: "Prototype hoặc spike có đo đạc", when: "Tranh cãi xoay quanh giả định kỹ thuật chưa ai kiểm chứng, ví dụ latency của đường cảnh báo" },
    ],
    model: "Tôi đổi câu hỏi từ \"kiến trúc nào hay hơn\" sang \"kiến trúc nào đáp ứng được những tình huống ta quan tâm nhất\". Theo tinh thần ATAM: stakeholder trình bày mục tiêu kinh doanh (bảo vệ dữ liệu bệnh nhân, cảnh báo kịp thời, mở rộng người dùng), architect trình bày các phương án, sau đó cùng dựng utility tree biến từng thuộc tính thành scenario cụ thể, ví dụ chỉ số vượt ngưỡng phải tới bác sĩ trong vài giây khi một node chết. Mỗi scenario được chấm mức quan trọng và rủi ro. Đối chiếu phương án với scenario cho thấy chỗ đánh đổi thật: mã hoá và kiểm tra quyền thêm latency, tách microservices giúp scale nhưng thêm lời gọi mạng và vận hành. Nhóm stakeholder rộng hơn bổ sung scenario rồi đánh giá lại, cuối cùng phát báo cáo rủi ro. Không phải lúc nào cũng cần đủ chín bước: quyết định nhỏ thì vài scenario và một ADR là đủ; còn nếu bất đồng nằm ở một giả định chưa đo thì làm prototype rẻ hơn họp.",
    redFlags: [
      "So sánh công nghệ theo độ phổ biến hoặc kinh nghiệm cá nhân mà không nêu yêu cầu nào",
      "Ghi thuộc tính chất lượng kiểu \"phải nhanh, phải an toàn\" không đo được",
    ],
    probes: [
      "Hai scenario ưu tiên cao mâu thuẫn nhau thì ai quyết?",
      "Sau khi chọn, bạn rà soát lại quyết định bằng tín hiệu gì?",
    ],
    refs: ["saspring-02", "saspring-03"],
  },
  {
    id: "saspring-iq04",
    field: "sa-spring",
    topic: "saspring-decide",
    level: 4,
    minutes: 15,
    question: "Bạn nhận vai architect giữa chừng một dự án đấu giá trực tuyến sắp go-live. Chạy thử tải thì không đạt, và mỗi bên hiểu yêu cầu một kiểu. Bạn làm gì trong hai tuần đầu?",
    incident: {
      symptom: "Trang đặt giá phản hồi 6–8 giây ở load test; business nói đã yêu cầu \"chịu được cao điểm\", dev nói không có con số nào; không có sơ đồ hệ thống",
      scale: "Dự kiến 5.000 người dùng đồng thời trong 10 phút cuối mỗi phiên; test hiện mới 800",
      constraints: "Go-live sau 8 tuần, team 6 người, không được viết lại toàn bộ",
    },
    mustCover: [
      "Xác định **stakeholder** và biến yêu cầu mơ hồ thành **NFR đo được**, có người xác nhận",
      "Dựng nhanh bức tranh **system context và container** (C4) để mọi bên nói cùng một thứ",
      "Đo để tìm nút thắt trước khi đề xuất đổi kiến trúc",
      "Đưa ra phương án kèm trade-off trong ràng buộc thời gian, ghi quyết định và kế hoạch kiểm chứng lại",
    ],
    model: "Tuần đầu tôi làm rõ bài toán. Liệt kê stakeholder trực tiếp và gián tiếp, rồi chốt NFR thành con số: bao nhiêu người đồng thời, p95 của thao tác đặt giá, tỉ lệ lỗi chấp nhận được, availability trong giờ đấu giá. Business ký xác nhận, vì \"chịu được cao điểm\" không kiểm chứng được. Song song vẽ context diagram và container diagram của C4: ai dùng, hệ thống ngoài nào, ứng dụng và data store nào đang chạy. Sơ đồ đơn giản bằng ô và đường là đủ, mục đích là lộ ra các lời gọi nối chuỗi và phụ thuộc ít ai biết. Sau đó đo: profile, log truy vấn, trace, xem thời gian nằm ở database, ở lời gọi giữa service hay ở khoá trên bản ghi phiên đấu giá. Tuần thứ hai đưa vài phương án vừa sức trong 8 tuần, ví dụ index và sửa truy vấn, cache dữ liệu đọc nhiều, tách phần không cần đồng bộ ra khỏi đường đặt giá, scale ngang phần stateless. Mỗi phương án ghi chi phí, rủi ro và scenario nó phục vụ, chốt bằng ADR, chạy lại load test với đúng 5.000 người. Gold plating và scope creep phải chặn lại trong giai đoạn này.",
    redFlags: [
      "Đề xuất ngay chuyển sang microservices hoặc thêm công nghệ khi chưa đo được nút thắt",
      "Tự đặt con số NFR thay cho stakeholder rồi coi là đã thống nhất",
    ],
    probes: [
      "Nếu đo ra không thể đạt 5.000 trước ngày go-live, bạn trình bày lựa chọn nào cho business?",
      "Tài liệu nào bạn giữ lại sau go-live và ai cập nhật?",
    ],
    refs: ["saspring-03", "saspring-02"],
  },

  // ===== saspring-mono =====
  {
    id: "saspring-iq05",
    field: "sa-spring",
    topic: "saspring-mono",
    level: 1,
    minutes: 5,
    question: "Một startup có 4 lập trình viên muốn bắt đầu bằng microservices \"cho sau này đỡ phải tách\". Bạn khuyên gì?",
    mustCover: [
      "Monolith cho phát triển, deploy, debug đơn giản và **transaction cục bộ**; gọi nhau trong process nhanh hơn qua mạng",
      "Giá của monolith: khó scale riêng từng phần, mọi thay đổi phải redeploy cả khối, lỗi một phần có thể kéo sập tất cả",
      "Giữ ranh giới rõ bên trong (layer, module) để còn đường tách khi có lý do thật",
    ],
    model: "Tôi khuyên bắt đầu bằng monolith có kỷ luật. Với 4 người, một code base, một đơn vị deploy và một database cho phép đổi mô hình nghiệp vụ nhanh, debug trong một process, dùng transaction của database thay vì tự xử lý nhất quán giữa các service. Microservices đòi hỏi thêm CI/CD cho từng service, giám sát phân tán, xử lý lỗi mạng, hợp đồng API, tất cả là chi phí trả ngay trong khi lợi ích scale và tự chủ team chưa dùng đến. Lúc ranh giới nghiệp vụ còn chưa ổn định, tách sai rất đắt để sửa. Đổi lại, phải nói rõ nhược điểm của monolith: scale là scale cả khối, build và deploy chậm dần, khó đổi công nghệ, một lỗi rò bộ nhớ ảnh hưởng toàn hệ thống. Vì vậy chia theo layer và theo miền nghiệp vụ, không để module này đọc thẳng bảng của module kia, viết integration test. Dấu hiệu nên tách: một phần có tải khác hẳn, nhiều team giẫm chân nhau khi release, hoặc một phần cần yêu cầu availability riêng.",
    redFlags: [
      "Cho rằng monolith đồng nghĩa với code rối và không scale được",
      "Tin rằng tách sớm thì chắc chắn rẻ hơn tách muộn",
    ],
    probes: [
      "Một monolith stateless có scale ngang được không, và cần gì?",
      "Bạn đặt luật gì để module không dính vào nhau?",
    ],
    refs: ["saspring-04"],
  },
  {
    id: "saspring-iq06",
    field: "sa-spring",
    topic: "saspring-mono",
    level: 2,
    minutes: 9,
    code: {
      lang: "java",
      text: `@Bean
SecurityFilterChain api(HttpSecurity http, JwtAuthenticationFilter jwtFilter)
        throws Exception {
    return http
        .csrf(csrf -> csrf.disable())
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/auth").permitAll()
            .requestMatchers("/admin/**").hasRole("ADMIN")
            .anyRequest().authenticated())
        .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
        .build();
}`,
    },
    question: "Đây là cấu hình của một REST API dùng JWT trong header `Authorization`. Giải thích từng lựa chọn, chỉ ra còn thiếu gì, và khi nào việc tắt CSRF trở thành lỗ hổng.",
    mustCover: [
      "Tắt CSRF hợp lý vì token gửi qua header, **trình duyệt không tự đính kèm**; đổi sang cookie thì phải bật lại",
      "Thiếu `sessionCreationPolicy(SessionCreationPolicy.STATELESS)` nếu muốn API không tạo session",
      "Filter JWT phải xác thực chữ ký, hạn dùng rồi đặt `Authentication` vào `SecurityContext` trước bước authorization",
      "`hasRole(\"ADMIN\")` đòi authority `ROLE_ADMIN`; thứ tự matcher quan trọng vì rule khớp đầu tiên thắng",
    ],
    model: "CSRF khai thác việc trình duyệt tự gửi cookie (hoặc basic auth) kèm request tới site đã đăng nhập. Ở đây client phải tự thêm `Authorization: Bearer`, trang độc hại không làm được, nên tắt CSRF là hợp lý. Nếu sau này đặt JWT vào cookie cho SPA thì tiền đề đó mất: phải bật lại, dùng `CookieCsrfTokenRepository.withHttpOnlyFalse()` để JavaScript đọc được token và cấu hình request handler cho phù hợp. Cấu hình nên thêm `sessionManagement` với `STATELESS`, nếu không Spring Security vẫn có thể tạo session. `/api/auth` mở để lấy token; `/admin/**` cần authority `ROLE_ADMIN`; phần còn lại cần đăng nhập. Matcher được xét theo thứ tự khai báo nên rule hẹp đứng trước. Filter thường kế thừa `OncePerRequestFilter`: đọc header, kiểm chữ ký và hạn, nạp user, đặt vào `SecurityContextHolder`; token sai thì không đặt và trả 401. Muốn phân biệt 401 với 403 phải khai `authenticationEntryPoint`. Nếu token do authorization server cấp, nên dùng `oauth2ResourceServer` có sẵn thay vì tự viết filter.",
    redFlags: [
      "Tắt CSRF \"vì dùng JWT\" mà không xét token nằm ở cookie hay header",
      "Decode payload JWT mà không kiểm chữ ký rồi tin role bên trong",
      "Dùng `antMatchers`/`authorizeRequests`, vốn đã bị bỏ ở Spring Security 6",
    ],
    probes: [
      "JWT bị lộ trước khi hết hạn thì bạn thu hồi thế nào?",
      "Filter JWT khai báo là `@Component` có thể gây hiệu ứng phụ gì?",
    ],
    refs: ["saspring-05", "saspring-04"],
  },
  {
    id: "saspring-iq07",
    field: "sa-spring",
    topic: "saspring-mono",
    level: 3,
    minutes: 9,
    question: "Monolith Spring MVC + Thymeleaf đang chạy tốt, giờ cần thêm ứng dụng mobile. Bạn cân nhắc những đường đi nào?",
    mustCover: [
      "Tách presentation khỏi server: `@Controller` render view thành `@RestController` trả dữ liệu, giữ business và data layer",
      "Xác thực đổi theo: session/form login hợp với web render phía server, client mobile cần **token**",
      "API trở thành **hợp đồng** phải versioning, tài liệu OpenAPI, không lộ entity",
    ],
    tradeoffs: [
      { option: "Thêm REST API cạnh giao diện Thymeleaf", when: "Ngân sách và thời gian gấp, web hiện tại ổn, chỉ mobile cần API" },
      { option: "Chuyển hẳn sang client-server: SPA + mobile dùng chung API", when: "Web cũng cần trải nghiệm mới và muốn một hợp đồng duy nhất cho mọi client" },
      { option: "Chỉ làm web responsive, chưa làm app", when: "Người dùng mobile không cần tính năng thiết bị và mục tiêu chỉ là dùng được trên điện thoại" },
    ],
    model: "Điểm may là nếu monolith đã chia layer tốt thì business và data layer gần như không đổi; việc phải làm nằm ở presentation và bảo mật. Đường rẻ nhất là thêm `@RestController` cạnh các controller cũ, cùng gọi một service layer. Đường sạch hơn là chuyển hẳn sang client-server, web viết lại bằng SPA, dùng chung API với mobile; đổi lại tốn công gấp nhiều lần và phải xử lý CORS, quản lý token ở trình duyệt. Trong cả hai trường hợp, `/api/**` cần một `SecurityFilterChain` riêng: stateless, xác thực bằng bearer token, còn web giữ form login và CSRF. API phải coi như hợp đồng công khai: DTO thay vì trả entity, version trong URI, status code đúng, phân trang, tài liệu sinh bằng springdoc. App đã phát hành không ép người dùng cập nhật ngay được, nên tương thích ngược quan trọng hơn hẳn so với view render cùng server. Đây vẫn là một đơn vị deploy; client-server không đồng nghĩa phải tách microservices.",
    redFlags: [
      "Viết lại toàn bộ backend thành microservices chỉ vì thêm một loại client",
      "Cho mobile app đăng nhập bằng cách giả lập form và giữ cookie session mà không xét hệ quả",
    ],
    probes: [
      "Hai `SecurityFilterChain` được Spring chọn theo cơ chế nào?",
      "Bạn đổi một trường trong response mà app cũ vẫn chạy bằng cách nào?",
    ],
    refs: ["saspring-05", "saspring-04"],
  },
  {
    id: "saspring-iq08",
    field: "sa-spring",
    topic: "saspring-mono",
    level: 4,
    minutes: 15,
    question: "Sau khi scale monolith từ 1 lên 3 instance sau load balancer, người dùng liên tục bị đăng xuất và thỉnh thoảng gửi form bị 403. Chẩn đoán và đề xuất hướng sửa.",
    incident: {
      symptom: "Bị đá về /login giữa phiên; POST form thỉnh thoảng trả 403; chạy 1 instance thì hết",
      scale: "3 instance, khoảng 2.000 session đồng thời, deploy 2 lần mỗi tuần",
      constraints: "Web render phía server bằng Thymeleaf, dùng form login; chưa có hạ tầng cache dùng chung",
    },
    mustCover: [
      "Nguyên nhân: **session và CSRF token nằm trong bộ nhớ** của từng instance (ứng dụng stateful)",
      "Sticky session là giải pháp tạm, vẫn mất phiên khi instance chết hoặc deploy",
      "Giải pháp bền: session store dùng chung (ví dụ Spring Session với Redis) hoặc chuyển sang stateless có chủ đích",
      "Không tắt CSRF để che lỗi 403",
    ],
    model: "Đây là hệ quả của stateful: form login lưu `SecurityContext` trong HTTP session, CSRF token mặc định cũng nằm trong session, mà session ở bộ nhớ của instance đã xử lý request đăng nhập. Request kế tiếp rơi sang instance khác thì không thấy session nên bị đá về login, còn POST mang token không khớp nên 403. Xác nhận bằng cách log instance id cùng session id. Cầm máu: bật sticky session ở load balancer, rẻ và làm được ngay, nhưng tải lệch và mỗi lần deploy vẫn mất phiên của một phần ba người dùng. Sửa bền: đưa session ra ngoài bằng Spring Session với Redis, gần như không đổi code, instance thành thay thế được; phải tính Redis thành thành phần cần HA, object trong session phải serialize được và đổi class cần tương thích khi rolling deploy. Chuyển sang JWT stateless không phải thuốc đúng cho web render phía server: nếu để token trong cookie thì vẫn cần CSRF và việc thu hồi phiên khó hơn. Sau khi sửa, test bằng cách tắt một instance giữa phiên và chạy rolling deploy.",
    redFlags: [
      "Tắt CSRF để hết 403, mở lỗ hổng cho ứng dụng dùng cookie session",
      "Dừng ở sticky session mà không nói gì về mất phiên khi instance chết",
    ],
    probes: [
      "Ngoài session, còn state cục bộ nào thường làm hỏng việc scale ngang?",
      "Redis chứa session bị chậm thì ứng dụng biểu hiện ra sao?",
    ],
    refs: ["saspring-04", "saspring-05"],
  },

  // ===== saspring-micro =====
  {
    id: "saspring-iq09",
    field: "sa-spring",
    topic: "saspring-micro",
    level: 1,
    minutes: 6,
    question: "Vì sao \"mỗi microservice một database\" được coi là điều kiện của tự chủ, và bạn mất gì khi tuân theo nó?",
    mustCover: [
      "Dùng chung schema tạo **coupling**: đổi bảng là phải phối hợp nhiều service, không deploy độc lập được",
      "Service sở hữu dữ liệu của mình, bên khác truy cập qua API hoặc event",
      "Mất join và transaction cục bộ; phải chấp nhận eventual consistency, saga, khó làm báo cáo",
    ],
    model: "Tự chủ nghĩa là một team đổi và deploy service của mình mà không phải xin phép ai. Nếu hai service cùng đọc ghi một schema, mỗi lần đổi cột là một cuộc họp, một đợt release đồng bộ, và quy tắc nghiệp vụ của dữ liệu bị cài rải rác ở nhiều nơi; thêm nữa, truy vấn nặng của service này làm chậm service kia. Tách database buộc mọi truy cập đi qua hợp đồng (API hoặc event), service đổi mô hình nội bộ tuỳ ý miễn giữ hợp đồng, và được chọn loại database hợp nhu cầu. Giá phải trả đáng kể: không còn join qua miền, không còn một transaction ACID bao trọn nghiệp vụ, nên phải dùng saga với bước bù trừ, outbox để publish tin cậy, nhân bản một phần dữ liệu và chịu độ trễ đồng bộ. Báo cáo tổng hợp phải gom dữ liệu về một kho riêng, ví dụ bằng batch hoặc event. Nếu nghiệp vụ liên tục cần transaction giữa hai service, đó là tín hiệu ranh giới đặt sai và nên gộp lại.",
    redFlags: [
      "Hiểu là mỗi service phải có một server database vật lý riêng",
      "Cho rằng chỉ đọc bảng của service khác thì không tạo coupling",
    ],
    probes: [
      "Bounded context giúp bạn chọn ranh giới dữ liệu thế nào?",
      "Product service cần tên người bán của user service thì bạn làm gì?",
    ],
    refs: ["saspring-06"],
  },
  {
    id: "saspring-iq10",
    field: "sa-spring",
    topic: "saspring-micro",
    level: 2,
    minutes: 9,
    code: {
      lang: "java",
      text: `@Component
class UserRestApi {
    private final RestClient restClient; // từ @LoadBalanced RestClient.Builder

    @Retry(name = "users")
    @CircuitBreaker(name = "users", fallbackMethod = "cachedRoles")
    public List<String> roles(String username) {
        return restClient.get()
            .uri("http://USER-SERVICES/v1/users/{u}/roles", username)
            .retrieve()
            .body(new ParameterizedTypeReference<List<String>>() {});
    }

    private List<String> cachedRoles(String username, Throwable t) {
        return List.of("ROLE_GUEST");
    }
}`,
    },
    question: "Khi user service lỗi, team thấy `retry` không hề chạy lại lời gọi. Vì sao, và ngoài chỗ đó bạn còn kiểm tra gì trong đoạn này?",
    mustCover: [
      "Thứ tự aspect mặc định: **Retry bọc ngoài CircuitBreaker**; fallback ở lớp trong nuốt exception nên Retry thấy thành công",
      "Sửa bằng cách chuyển `fallbackMethod` lên `@Retry` (lớp ngoài cùng)",
      "Phải cấu hình **timeout** cho RestClient, nếu không lời gọi treo giữ thread",
      "Retry chỉ cho lỗi tạm thời và thao tác idempotent, có giới hạn và backoff; fallback phải an toàn về nghiệp vụ",
    ],
    model: "Trong tích hợp Spring Boot của Resilience4j, thứ tự mặc định từ ngoài vào là Retry, CircuitBreaker, RateLimiter, TimeLimiter, Bulkhead. Lời gọi lỗi, CircuitBreaker ghi nhận rồi gọi `cachedRoles`, trả về danh sách bình thường; Retry ở ngoài không thấy exception nên chẳng có gì để thử lại. Đặt `fallbackMethod` trên `@Retry` thì mỗi lần thử đều đi qua breaker, hết lượt mới rơi vào fallback. Ngoài ra phải đặt connect timeout và read timeout cho `RestClient`, vì breaker chỉ đếm lời gọi đã kết thúc; slow call là lời gọi lâu hơn `slow-call-duration-threshold`, nó không tự cắt lời gọi. Retry nên giới hạn số lần, có backoff, bỏ qua lỗi 4xx và `CallNotPermittedException` khi mạch đang mở. Fallback `ROLE_GUEST` cần xem lại: admin bị hạ quyền âm thầm khi user service sập, và tên method nói là cache nhưng không đọc cache nào. Nên log và đếm số lần fallback để sự cố không bị che. Cuối cùng, `@LoadBalanced` phải đặt trên bean `RestClient.Builder` thì tên service mới được phân giải.",
    redFlags: [
      "Tăng số lần retry mà không nhìn vào việc fallback đang nuốt lỗi",
      "Gọi `this.roles()` từ trong cùng bean và mong annotation có tác dụng",
    ],
    probes: [
      "Retry ở cả gateway lẫn service thì số lời gọi nhân lên ra sao?",
      "Khi nào fallback nên trả lỗi thay vì giá trị mặc định?",
    ],
    refs: ["saspring-07"],
  },
  {
    id: "saspring-iq11",
    field: "sa-spring",
    topic: "saspring-micro",
    level: 3,
    minutes: 10,
    question: "Hệ thống Spring của bạn sắp chạy trên Kubernetes. Bạn giữ hay bỏ Eureka, Config Server và Spring Cloud LoadBalancer?",
    mustCover: [
      "Kubernetes đã có **service discovery qua DNS** và load balancing bằng Service",
      "ConfigMap/Secret thay được phần lớn việc của Config Server, nhưng khác về lịch sử, refresh lúc chạy",
      "Tiêu chí: có chạy ngoài Kubernetes không, có cần tính năng riêng của thư viện không, chi phí vận hành thêm thành phần",
    ],
    tradeoffs: [
      { option: "Dùng tính năng Kubernetes-native", when: "Mọi service chạy trong cluster, muốn bớt thành phần phải vận hành và code không phụ thuộc Spring Cloud" },
      { option: "Giữ Eureka, Config Server", when: "Đang trong giai đoạn chuyển tiếp, còn service chạy ngoài cluster hoặc nhiều nền tảng" },
      { option: "Spring Cloud Kubernetes", when: "Muốn giữ pattern và API Spring Cloud nhưng lấy dữ liệu từ tài nguyên của cluster" },
    ],
    model: "Trong cluster, một Service cho tên DNS ổn định và phân phối kết nối tới các pod đã sẵn sàng, nên Eureka cộng client-side load balancing gần như lặp lại việc đó. Bỏ chúng thì URL là `http://user-services` lấy từ cấu hình, bớt một registry phải chạy HA và bớt một nguồn thông tin lệch nhau. ConfigMap và Secret thay được Config Server cho cấu hình thông thường; mất đi phần lịch sử trong Git (trừ khi manifest nằm trong Git) và cơ chế refresh không restart, thường thay bằng rolling restart. Một điểm cần nhớ: Service cân bằng theo kết nối, nên HTTP/2 hoặc gRPC giữ kết nối lâu có thể dồn tải vào một pod. Giữ bộ Spring Cloud có lý khi hệ thống còn lai giữa VM và cluster, hoặc cần discovery theo metadata. Resilience4j và gateway là chuyện khác: Kubernetes không tự làm circuit breaker hay fallback nghiệp vụ, vẫn phải giữ ở ứng dụng hoặc dùng service mesh. Chuyển từng phần, không đổi tất cả một lần.",
    redFlags: [
      "Cho rằng lên Kubernetes thì không cần xử lý lỗi ở phía client nữa",
      "Để song song hai cơ chế discovery mà không biết service nào đang dùng cái nào",
    ],
    probes: [
      "Readiness probe liên quan gì tới việc Service chọn pod?",
      "Đổi một giá trị trong ConfigMap thì pod đang chạy thấy khi nào?",
    ],
    refs: ["saspring-07", "saspring-06"],
  },
  {
    id: "saspring-iq12",
    field: "sa-spring",
    topic: "saspring-micro",
    level: 4,
    minutes: 18,
    question: "User service chậm đi vì một truy vấn thiếu index, và vài phút sau cả đăng nhập, xem sản phẩm đều lỗi ở gateway. Bạn dập sự cố và thiết kế lại để không lan như vậy nữa.",
    incident: {
      symptom: "Gateway trả 503/504 cho mọi route; authentication service cạn thread request; log đầy lời gọi lặp tới user service",
      scale: "6 service, khoảng 400 request/giây, lời gọi lấy role bình thường 50 ms nay 8 giây",
      constraints: "Lời gọi đồng bộ, chưa đặt timeout, client retry 3 lần; không thể dừng đăng nhập quá 15 phút",
    },
    mustCover: [
      "Giải thích **cascading failure**: thread bị giữ chờ, retry nhân tải lên service đang yếu",
      "Cầm máu: đặt timeout ngắn, tắt hoặc giảm retry, mở circuit breaker, sửa truy vấn",
      "Cô lập bằng **bulkhead** và rate limit theo phụ thuộc",
      "Giảm coupling về thời gian (cache role, đưa vào token, event) và kiểm chứng bằng metric, trace",
    ],
    model: "Chuỗi nhân quả: user service từ 50 ms lên 8 giây, authentication giữ thread chờ, pool cạn nên cả request không cần user service cũng xếp hàng; retry 3 lần biến 1 yêu cầu thành tới 3 lần tải lên đúng chỗ đang nghẽn; gateway chờ theo và lan sang route khác. Cầm máu: đặt read timeout cỡ vài trăm ms, tắt retry tạm thời, bật circuit breaker để trả lỗi nhanh, thêm index hoặc rollback thay đổi gây chậm. Sau đó làm cho bền: timeout ở mọi lời gọi ra ngoài; breaker có cả ngưỡng lỗi lẫn slow call; bulkhead giới hạn số lời gọi đồng thời tới user service để phần còn lại của ứng dụng vẫn có tài nguyên; retry chỉ cho lỗi tạm thời, có backoff và jitter, chỉ ở một tầng. Về thiết kế, đăng nhập đang phụ thuộc đồng bộ vào user service: có thể cache role với TTL ngắn hoặc giữ bản sao cập nhật qua event. Fallback cấp quyền tối thiểu phải được cân nhắc về bảo mật. Cuối cùng cảnh báo trên p99, trạng thái breaker, và diễn tập làm chậm một phụ thuộc.",
    redFlags: [
      "Chỉ scale thêm instance authentication hoặc tăng thread pool, tức là đẩy thêm tải vào user service",
      "Tăng timeout cho \"đỡ lỗi\"",
      "Fallback cấp quyền rộng khi không xác minh được role",
    ],
    probes: [
      "Virtual threads có giải quyết được sự cố này không?",
      "Breaker mở ở một instance còn instance khác đóng thì có vấn đề gì?",
    ],
    refs: ["saspring-07", "saspring-06"],
  },

  // ===== saspring-event =====
  {
    id: "saspring-iq13",
    field: "sa-spring",
    topic: "saspring-event",
    level: 1,
    minutes: 6,
    question: "Trong luồng nhiều bước qua nhiều service, orchestration và choreography khác nhau thế nào, và hậu quả thực tế khi vận hành là gì?",
    mustCover: [
      "Orchestration có **bộ điều phối trung tâm** gửi command; choreography để service tự phản ứng với event",
      "Orchestration dễ theo dõi và xử lý bù trừ nhưng điều phối viên là điểm tập trung logic",
      "Choreography lỏng hơn, dễ thêm consumer nhưng luồng tổng thể **ẩn**, khó debug",
    ],
    model: "Orchestration: một orchestrator biết toàn bộ quy trình, gửi command kiểu \"giữ tiền\", \"xác nhận giá\" và chờ kết quả. Muốn biết một đơn đang kẹt ở đâu thì hỏi một chỗ; logic bù trừ cũng nằm ở đó. Đổi lại orchestrator phải sửa mỗi khi quy trình đổi, dễ phình thành nơi chứa hết nghiệp vụ, và phải bền vững trước crash. Choreography: auction service phát \"đã đặt giá\", escrow tự nghe, tự phát \"chấp nhận\" hay \"từ chối\". Không ai cầm kịch bản, nên thêm một consumer (thông báo, thống kê) không phải sửa producer. Nhưng quy trình chỉ tồn tại trong đầu người đọc nhiều code base: muốn trả lời \"vì sao bid này vẫn PENDING\" cần correlation id, tracing và giám sát theo trạng thái; dễ sinh vòng lặp event và phụ thuộc ngầm vào schema. Kinh nghiệm chọn: luồng ngắn, ít nhánh, nhiều bên chỉ cần được báo thì choreography; quy trình dài, có nhiều bước bù trừ và yêu cầu theo dõi chặt thì orchestration. Hai kiểu có thể cùng tồn tại trong một hệ thống.",
    redFlags: [
      "Cho rằng choreography thì không có coupling nào",
      "Gọi mọi hệ thống có message broker là choreography",
    ],
    probes: [
      "Command và event khác nhau ở ý định ra sao?",
      "Bạn phát hiện một saga bị kẹt giữa chừng bằng cách nào?",
    ],
    refs: ["saspring-08"],
  },
  {
    id: "saspring-iq14",
    field: "sa-spring",
    topic: "saspring-event",
    level: 2,
    minutes: 10,
    code: {
      lang: "java",
      text: `@Service
class PlaceBidService {
    private final BidRepository bids;
    private final KafkaTemplate<String, BidEvent> kafka;

    @Transactional
    public void place(Bid bid) {
        bid.setStatus(BidStatus.PENDING);
        bids.save(bid);
        kafka.send("bids-topic", "key-bids", BidEvent.from(bid));
    }
}`,
    },
    question: "Đoạn publish event này có những vấn đề gì về độ tin cậy, thứ tự và khả năng scale? Bạn sửa thế nào?",
    mustCover: [
      "Ghi database và gửi Kafka là **hai hệ thống**, `@Transactional` của database không bao cả hai; có thể mất event hoặc có event cho bản ghi bị rollback",
      "Sửa bằng **outbox**: ghi event cùng transaction, tiến trình nền publish",
      "Key cố định dồn mọi message vào **một partition**, chỉ một consumer trong group làm việc; nên dùng key theo auction",
      "Kafka mặc định at-least-once nên consumer phải **idempotent**",
    ],
    model: "`send` là bất đồng bộ và không thuộc transaction của database. Nếu commit thất bại sau khi đã gửi, escrow xử lý một bid không tồn tại; nếu commit xong mà broker không nhận được (crash, timeout), bid kẹt `PENDING` mãi vì kết quả trả về của `send` bị bỏ qua. Cách sửa chuẩn là outbox: trong cùng transaction lưu bid và một dòng vào bảng outbox; một relay (poll định kỳ hoặc CDC) đọc bảng, publish, đánh dấu đã gửi sau khi broker xác nhận. Relay có thể gửi lại sau crash, nên phía nhận vẫn có thể thấy trùng. Về key: `key-bids` làm toàn bộ bid vào một partition, thêm partition hay instance không tăng thông lượng. Dùng `auctionId` làm key thì bid của cùng phiên giữ thứ tự, các phiên khác nhau xử lý song song. Lưu ý quy tắc tiền của một người trải trên nhiều phiên, nên escrow phải khoá hoặc dùng version trên số dư. Consumer lưu `eventId` đã xử lý (inbox) trong cùng transaction với thay đổi, và có retry kèm dead-letter topic cho message hỏng.",
    redFlags: [
      "Nói \"Kafka bảo đảm exactly-once nên không lo trùng\"",
      "Chỉ thêm `.get()` sau `send` rồi coi là đã nguyên tử",
      "Bỏ key hẳn mà không nhận ra mất thứ tự theo phiên đấu giá",
    ],
    probes: [
      "Idempotent producer chống được loại trùng nào và không chống được loại nào?",
      "Bảng outbox phình to thì bạn dọn ra sao?",
    ],
    refs: ["saspring-08"],
  },
  {
    id: "saspring-iq15",
    field: "sa-spring",
    topic: "saspring-event",
    level: 3,
    minutes: 10,
    question: "Bạn cần gom dữ liệu từ bốn service vào kho báo cáo. Nên dùng batch job, luồng event hay serverless function? Phân tích.",
    mustCover: [
      "Quyết định bắt đầu từ **độ tươi dữ liệu** mà người dùng báo cáo thật sự cần",
      "Batch (Spring Batch) cho chunk, restart, skip/retry; phù hợp khối lượng lớn theo lịch",
      "Event cho gần thời gian thực nhưng thêm xử lý trùng, thứ tự, schema",
      "FaaS rẻ khi việc ngắn, thưa, stateless; vướng cold start, giới hạn thời gian chạy, lock-in",
    ],
    tradeoffs: [
      { option: "Spring Batch theo lịch", when: "Báo cáo theo ngày hoặc giờ, khối lượng lớn, cần chạy lại được từ điểm lỗi" },
      { option: "Tiêu thụ event và cập nhật dần kho báo cáo", when: "Cần số liệu sau vài giây và các service đã publish event tin cậy" },
      { option: "Serverless function", when: "Tác vụ nhỏ, kích hoạt thưa theo sự kiện, ví dụ gửi cảnh báo khi batch chạy xong" },
    ],
    model: "Câu đầu tiên tôi hỏi là báo cáo được phép cũ bao lâu. Nếu sáng hôm sau mới xem, batch là rẻ nhất: mỗi team xuất dữ liệu của mình (file hoặc API, không đọc thẳng database của nhau), job Spring Batch gồm các step reader, processor, writer theo chunk, mỗi chunk một transaction, lỗi thì restart từ chỗ dở, record hỏng thì skip và ghi lại. Đó chính là pipe-and-filter. Writer phải upsert để chạy lại không nhân đôi. Nếu cần gần thời gian thực thì tiêu thụ event, đổi lại phải idempotent, xử lý event sai thứ tự, tiến hoá schema và vẫn cần đường nạp lại lịch sử. FaaS không hợp để làm ETL lớn vì thời gian chạy có giới hạn và không giữ state, nhưng hợp với việc phụ như cảnh báo Slack mỗi ngày một lần: không phải nuôi server chạy suốt. Spring Cloud Function giữ business logic ở dạng `Function`, giảm phần dính vào một cloud, dù trigger, IAM và deploy vẫn đặc thù nhà cung cấp.",
    redFlags: [
      "Chọn streaming chỉ vì nghe hiện đại khi báo cáo xem một lần mỗi ngày",
      "Cho job đọc trực tiếp database của cả bốn service mà không nói gì về coupling",
    ],
    probes: [
      "Job chết ở chunk thứ 500, điều gì giúp nó chạy tiếp đúng chỗ?",
      "Cold start của Java trên FaaS bạn giảm bằng cách nào?",
    ],
    refs: ["saspring-09", "saspring-08"],
  },
  {
    id: "saspring-iq16",
    field: "sa-spring",
    topic: "saspring-event",
    level: 4,
    minutes: 18,
    question: "Trong phiên đấu giá lớn, bid chuyển sang trạng thái chấp nhận rất chậm và một số người bị giữ tiền hai lần. Điều tra và khắc phục.",
    incident: {
      symptom: "Consumer lag của escrow tăng liên tục; vài bid bị trừ reservation hai lần; thêm instance escrow không giúp",
      scale: "Cao điểm 1.500 bid/giây, topic 3 partition, escrow chạy 6 instance, mọi message cùng một key",
      constraints: "Không được mất bid; thứ tự trong một phiên phải giữ",
    },
    mustCover: [
      "Một key nên chỉ **một partition** có tải; và tối đa số instance hữu ích bằng số partition",
      "Trùng do **at-least-once**: xử lý xong nhưng chưa commit offset khi rebalance hoặc crash",
      "Đổi key, tăng partition có kế hoạch vì ánh xạ key sang partition thay đổi",
      "Consumer idempotent bằng khoá duy nhất trong cùng transaction; theo dõi lag và DLT",
    ],
    model: "Hai triệu chứng có hai nguyên nhân. Chậm: mọi message cùng key nên vào một partition, chỉ một trong 6 instance làm việc; kể cả sửa key, với 3 partition cũng chỉ 3 consumer trong group hoạt động. Trùng: Kafka mặc định at-least-once, listener xử lý xong rồi crash hoặc bị rebalance trước khi commit offset (thường do xử lý quá lâu, vượt `max.poll.interval.ms`) thì message được giao lại, và code cộng reservation lần nữa. Sửa theo thứ tự: trước hết làm consumer idempotent, lưu `bidId` với unique constraint trong cùng transaction tạo reservation, rồi đối soát và hoàn các khoản giữ đôi. Sau đó đổi key thành `auctionId` và tăng partition lên đủ cho đỉnh tải; vì tăng partition làm key đổi chỗ nên đổi lúc không có phiên mở, hoặc tạo topic mới và chuyển sang sau khi drain topic cũ. Nếu một phiên nóng chiếm phần lớn tải thì key theo phiên vẫn nghẽn: phải tối ưu thời gian xử lý từng message (index, giảm truy vấn, batch). Thêm retry có giới hạn, dead-letter topic và cảnh báo trên lag.",
    redFlags: [
      "Chỉ thêm instance consumer khi số partition là giới hạn",
      "Tắt commit offset hoặc commit trước khi xử lý để hết trùng, đổi trùng thành mất",
      "Khử trùng bằng một `Set` trong bộ nhớ của từng instance",
    ],
    probes: [
      "Số dư của một người bị hai partition cùng trừ thì bạn chặn thế nào?",
      "Message làm listener ném exception mãi sẽ gây gì cho partition?",
    ],
    refs: ["saspring-08"],
  },

  // ===== saspring-quality =====
  {
    id: "saspring-iq17",
    field: "sa-spring",
    topic: "saspring-quality",
    level: 1,
    minutes: 6,
    question: "Log, metric và trace trả lời những câu hỏi khác nhau nào khi production chậm? Kể cách bạn đi từ cảnh báo tới nguyên nhân.",
    mustCover: [
      "Metric cho biết **có gì bất thường và từ lúc nào**, rẻ để tổng hợp và cảnh báo",
      "Trace cho biết **thời gian nằm ở service nào** nhờ trace id xuyên suốt các span",
      "Log cho chi tiết **vì sao** tại một điểm; nối với trace bằng trace id",
    ],
    model: "Metric là con số theo thời gian: tỉ lệ lỗi, p95, mức dùng pool. Nó rẻ, giữ được lâu, hợp để đặt cảnh báo, nhưng không nói request nào hỏng vì sao. Trace theo một request qua các service: mỗi công đoạn là một span, tất cả chung trace id, nên thấy ngay 900 ms trong 1 giây nằm ở lời gọi từ authentication sang user service, hay ở mười lời gọi tuần tự. Log là sự kiện chi tiết tại một chỗ: exception, tham số, quyết định nghiệp vụ. Quy trình tôi dùng: cảnh báo metric báo p95 của một route tăng; xem từ lúc nào, trùng deploy không; mở vài trace chậm để khoanh service và span; lọc log theo đúng trace id ở service đó. Muốn đi được chuỗi này thì phải chuẩn bị trước: log có cấu trúc, gom tập trung (ELK), Micrometer Tracing truyền context qua HTTP, và sampling đủ để còn thấy request hỏng. Sample 100% tiện khi học nhưng tốn kém ở production.",
    redFlags: [
      "Coi observability là gom thật nhiều log",
      "Đưa user id hoặc request id vào tag của metric",
    ],
    probes: [
      "Vì sao tag có cardinality cao làm hỏng hệ thống metric?",
      "Trace bị đứt ở một service thì bạn nghi gì?",
    ],
    refs: ["saspring-11"],
  },
  {
    id: "saspring-iq18",
    field: "sa-spring",
    topic: "saspring-quality",
    level: 2,
    minutes: 10,
    code: {
      lang: "java",
      text: `@SpringBootTest
@Testcontainers
@ActiveProfiles("test")
class GetUserRolesIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres =
        new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired GetUserRolesUseCase useCase;

    @Test
    @Sql("/init.sql")
    void givenExistingUser_whenExecute_thenReturnsRoles() {
        assertThat(useCase.execute("admin@wxauction.com"))
            .contains("ROLE_ADMIN");
    }
}`,
    },
    question: "Giải thích test này dựng môi trường ra sao. Test này không thay được loại test nào, và bạn sẽ viết thêm gì?",
    mustCover: [
      "Testcontainers chạy **PostgreSQL thật** trong Docker; `static` nên container dùng chung cho cả class",
      "`@ServiceConnection` tự cấu hình datasource từ container, không cần khai URL",
      "Vẫn cần **unit test** nhanh cho nhánh nghiệp vụ và test lát web/bảo mật (`@WebMvcTest`) hoặc full HTTP",
      "Dữ liệu test phải cô lập, lặp lại được giữa các test",
    ],
    model: "`@Testcontainers` khởi động container khai bằng `@Container` trước các test và dừng sau đó; vì field `static` nên chỉ khởi động một lần cho class. `@ServiceConnection` (từ Boot 3.1) cấp URL, user, password cho auto-configuration nên file `application-test.properties` chỉ còn lo tắt Eureka, export metric, tracing. `@Sql` nạp dữ liệu trước khi test chạy; script phải tự dọn hoặc idempotent, nếu không test thứ hai trong cùng container sẽ đụng khoá. Lợi thế so với H2 là cùng dialect, kiểu dữ liệu và constraint như production. Test này đi qua use case, datasource, JPA và database, nhưng không đi qua HTTP nên không kiểm mapping, serialization hay quyền truy cập, và quá chậm để phủ mọi nhánh. Tôi thêm unit test với Mockito cho use case, gồm trường hợp không tìm thấy user; `@WebMvcTest` cho controller, mock use case bằng `@MockitoBean` và kiểm cả 401/403; `@DataJpaTest` cho query riêng; và chỉ vài test E2E cho luồng sống còn, đúng hình test pyramid.",
    redFlags: [
      "Dựa vào dữ liệu test trước để lại, hoặc vào thứ tự chạy test",
      "Cho rằng có `@SpringBootTest` rồi thì không cần unit test",
    ],
    probes: [
      "Nhiều class test cùng dùng container thì làm sao khỏi khởi động lại mỗi lần?",
      "`@MockitoBean` ảnh hưởng thế nào tới việc cache application context?",
    ],
    refs: ["saspring-12"],
  },
  {
    id: "saspring-iq19",
    field: "sa-spring",
    topic: "saspring-quality",
    level: 3,
    minutes: 11,
    question: "Product API cần mở cho ứng dụng bên thứ ba, SPA của bạn và một job nội bộ. Bạn chọn luồng cấp token cho từng loại client và cách resource server kiểm tra token thế nào?",
    mustCover: [
      "Ứng dụng có người dùng: **authorization code**, public client (SPA, mobile) kèm **PKCE**",
      "Máy với máy: **client credentials**; tránh implicit và password grant",
      "Resource server xác minh JWT bằng public key (JWKS), kiểm issuer, hạn, scope/audience",
      "Phân biệt OAuth2 (uỷ quyền) với OIDC (xác thực danh tính bằng ID token)",
    ],
    tradeoffs: [
      { option: "Authorization code + PKCE", when: "Client hành động thay người dùng: SPA, mobile, web bên thứ ba" },
      { option: "Client credentials", when: "Job hoặc service tự gọi bằng danh tính của nó, không có người dùng" },
      { option: "JWT tự chứa so với token mờ và introspection", when: "JWT khi cần kiểm tra cục bộ, ít tải lên authorization server; introspection khi cần thu hồi có hiệu lực ngay" },
    ],
    model: "Đăng ký mỗi ứng dụng là một client riêng với redirect URI khớp chính xác và scope tối thiểu. SPA và mobile không giữ được secret nên dùng authorization code với PKCE; web bên thứ ba có backend dùng authorization code, vừa secret vừa PKCE; job nội bộ dùng client credentials. Implicit và password grant không dùng cho hệ thống mới: một cái đưa token qua URL, cái kia bắt người dùng đưa mật khẩu cho client. OIDC chỉ cần khi client phải biết người dùng là ai; access token dành cho API, ID token dành cho client. Ở product service, `spring-boot-starter-oauth2-resource-server` với `issuer-uri` tải JWKS rồi kiểm chữ ký và hạn cục bộ, không gọi authorization server mỗi request. Nên kiểm thêm audience, và nhớ Spring mặc định ánh xạ claim scope thành authority `SCOPE_...`. Đánh đổi của JWT là thu hồi chậm, nên access token ngắn hạn kèm refresh token. Khoá ký phải bền và xoay vòng được, không sinh ngẫu nhiên mỗi lần khởi động.",
    redFlags: [
      "Gửi ID token cho API để authorization",
      "Nhúng client secret vào SPA hoặc app mobile",
      "Chỉ decode JWT mà không xác minh chữ ký và issuer",
    ],
    probes: [
      "PKCE chặn được tấn công nào?",
      "Gateway đã kiểm token thì service phía sau có cần kiểm lại không?",
    ],
    refs: ["saspring-10"],
  },
  {
    id: "saspring-iq20",
    field: "sa-spring",
    topic: "saspring-quality",
    level: 4,
    minutes: 15,
    question: "Sau một lần deploy authorization server, người dùng đang đăng nhập bị 401 hàng loạt; khi chạy 2 instance thì lỗi xuất hiện ngẫu nhiên. Chẩn đoán và sửa.",
    incident: {
      symptom: "Resource server log lỗi xác minh chữ ký JWT; đăng nhập lại thì được, lúc được lúc không khi có 2 instance",
      scale: "2 instance authorization server, 4 resource server, access token sống 30 phút",
      constraints: "Cấu hình lấy từ ví dụ mẫu: khoá RSA, client và user đều in-memory",
    },
    mustCover: [
      "Khoá ký được **sinh ngẫu nhiên lúc khởi động** nên restart làm token cũ hết hợp lệ",
      "Mỗi instance có khoá và trạng thái riêng nên token và authorization code không dùng chéo được",
      "Nạp khoá từ **keystore/secret store** dùng chung, có `kid` và xoay vòng chồng lấn",
      "Đưa client, authorization, consent và user vào database; thêm test và giám sát tỉ lệ 401",
    ],
    model: "`JWKSource` trong ví dụ sinh cặp RSA mới mỗi lần process khởi động. Deploy xong, token đã cấp được ký bằng khoá không còn tồn tại, resource server tải JWKS mới và từ chối. Với 2 instance, mỗi bên một khoá: token cấp ở A được kiểm bằng JWKS lấy từ B thì hỏng, tuỳ load balancer nên trông như ngẫu nhiên. Thêm nữa, authorization code, refresh token và session đăng nhập nằm trong bộ nhớ từng instance, nên đổi code lấy token có thể thất bại. Cầm máu: chạy 1 instance, chấp nhận người dùng đăng nhập lại một lần. Sửa: nạp khoá từ keystore hoặc secret manager, mọi instance như nhau; xoay khoá bằng cách công bố khoá mới trong JWKS trước, chuyển sang ký bằng nó, giữ khoá cũ ít nhất bằng tuổi token. Dùng `JdbcRegisteredClientRepository`, `JdbcOAuth2AuthorizationService`, consent service JDBC, user trong database với password băm, và session dùng chung. Viết test restart rồi dùng token cũ, và cảnh báo khi 401 tăng đột ngột.",
    redFlags: [
      "Tắt xác minh chữ ký ở resource server để hết 401",
      "Kéo dài thời gian sống token mà không sửa nguồn khoá",
      "Commit private key vào repository",
    ],
    probes: [
      "Resource server cache JWKS ảnh hưởng thế nào tới việc xoay khoá?",
      "Lộ private key thì quy trình xử lý ra sao?",
    ],
    refs: ["saspring-10", "saspring-11"],
  },

  // ===== saspring-ship =====
  {
    id: "saspring-iq21",
    field: "sa-spring",
    topic: "saspring-ship",
    level: 1,
    minutes: 5,
    question: "Continuous delivery và continuous deployment khác nhau ở đâu, và điều kiện nào phải có trước khi bạn dám bỏ bước phê duyệt thủ công?",
    mustCover: [
      "Delivery: luôn sẵn sàng release, lên production **cần người bấm**; deployment: tự động lên production",
      "Cần bộ **automated test** đáng tin và môi trường test sát production",
      "Cần thay đổi nhỏ, quan sát được và **rollback** nhanh",
    ],
    model: "Cả hai dựa trên continuous integration: merge nhỏ và thường xuyên vào nhánh chính, mỗi lần đều build và test tự động. Continuous delivery đẩy artifact tới staging và giữ nó ở trạng thái release được bất cứ lúc nào, nhưng việc lên production do người quyết. Continuous deployment bỏ cổng đó: pipeline xanh là lên production. Trước khi bỏ, tôi muốn có: test tự động phủ các luồng quan trọng và không flaky; artifact build một lần, gắn tag bất biến, đem đúng nó qua các môi trường; deploy rolling hoặc canary có readiness probe; metric và cảnh báo đủ để biết trong vài phút rằng bản mới hỏng; rollback một thao tác; migration database tương thích ngược để quay lại được. Thiếu những thứ này, bỏ phê duyệt chỉ đưa lỗi lên production nhanh hơn. Ngược lại, nếu bước duyệt chỉ là bấm nút mà không ai kiểm gì thì nó không bảo vệ được gì. Miền có quy định tách nhiệm vụ có thể vẫn bắt buộc giữ cổng duyệt.",
    redFlags: [
      "Coi có Jenkins là đã có CI/CD dù mỗi nhánh sống hàng tuần",
      "Tin rằng phê duyệt thủ công thay được test tự động",
    ],
    probes: [
      "Pipeline chạy 40 phút thì hành vi của team đổi ra sao?",
      "Thay đổi schema nào làm rollback ứng dụng không còn an toàn?",
    ],
    refs: ["saspring-15"],
  },
  {
    id: "saspring-iq22",
    field: "sa-spring",
    topic: "saspring-ship",
    level: 2,
    minutes: 9,
    code: {
      lang: "yaml",
      text: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: authentication-services
spec:
  replicas: 2
  selector:
    matchLabels: { app: authentication-services }
  template:
    metadata:
      labels: { app: authentication-services }
    spec:
      containers:
        - name: authentication-services
          image: acme/authentication-services:latest
          ports: [{ containerPort: 8080 }]
          env:
            - name: MONGODB_URL
              value: mongodb://root:s3cret@mongodb-service:27017/auth`,
    },
    question: "Manifest này chạy được trên minikube. Bạn sửa những gì trước khi cho lên production?",
    mustCover: [
      "Mật khẩu chuyển sang **Secret** (và nhớ base64 không phải mã hoá)",
      "Tag image **bất biến** thay cho `latest` để rollout và rollback xác định được",
      "Thêm **resource requests/limits** và cấu hình heap theo phần trăm bộ nhớ",
      "Thêm **readiness/liveness probe** (Actuator health)",
    ],
    model: "Thứ nhất, connection string chứa mật khẩu đang nằm trong manifest và sẽ vào Git: đưa vào Secret, tham chiếu bằng `valueFrom.secretKeyRef`; Secret mặc định chỉ base64 nên còn cần bật mã hoá at rest, giới hạn RBAC hoặc dùng secret manager ngoài. Thứ hai, `latest` làm mỗi lần apply không có gì khác nên không rollout, hai pod có thể chạy hai bản khác nhau và không rollback được về bản cụ thể: tag bằng commit hoặc số build. Thứ ba, khai `resources.requests` để scheduler xếp chỗ và HPA tính phần trăm, `limits.memory` cùng `-XX:MaxRAMPercentage` chừa phần non-heap để tránh OOMKilled. Thứ tư, readiness probe vào `/actuator/health/readiness` để Service chỉ gửi traffic khi app sẵn sàng và rolling update không gây lỗi; liveness riêng, không phụ thuộc database, kèm startup probe nếu JVM khởi động chậm. Thêm bật graceful shutdown, chạy non-root, và rải replica trên nhiều node.",
    redFlags: [
      "Coi Secret là đã mã hoá nên commit file Secret vào Git",
      "Cho liveness probe kiểm database, khiến database chậm làm mọi pod bị restart",
    ],
    probes: [
      "Request bộ nhớ thấp hơn mức dùng thật dẫn tới điều gì?",
      "`ExternalName` có nhận địa chỉ IP làm đích được không?",
    ],
    refs: ["saspring-14"],
  },
  {
    id: "saspring-iq23",
    field: "sa-spring",
    topic: "saspring-ship",
    level: 3,
    minutes: 10,
    question: "API chủ yếu chờ I/O (database, gọi service khác) bị giới hạn thông lượng bởi thread. Virtual threads, WebFlux hay scale ngang?",
    mustCover: [
      "Xác nhận nút thắt thật là thread, không phải **connection pool** hay database",
      "Virtual threads giữ code blocking, đổi ít; WebFlux cần non-blocking **từ đầu đến cuối**",
      "WebFlux có backpressure và hợp streaming nhưng khó học, khó debug",
      "So sánh bằng load test với số đo, không theo cảm giác",
    ],
    tradeoffs: [
      { option: "Virtual threads (Spring Boot 3.2+)", when: "Ứng dụng Spring MVC với thư viện blocking, muốn tăng đồng thời mà gần như không đổi code" },
      { option: "Spring WebFlux", when: "Cần streaming, backpressure, đồng thời rất cao và toàn bộ driver đã reactive" },
      { option: "Scale ngang, giữ nguyên code", when: "Tải tăng vừa phải, service stateless, và phía sau còn dư công suất" },
    ],
    model: "Trước hết đo: thread dump và metric cho thấy thread đang chờ gì. Nếu chờ connection từ pool hay database đã bão hoà thì thêm thread theo cách nào cũng chỉ đổi chỗ xếp hàng. Nếu đúng là cạn request thread trong khi CPU rảnh, virtual threads là bước rẻ nhất: bật `spring.threads.virtual.enabled=true`, giữ lập trình tuần tự, JDBC và RestClient vẫn dùng được; nhưng phải đặt giới hạn cho tài nguyên phía sau (pool, bulkhead) vì không còn thread pool vô tình làm van, và để ý chỗ pin carrier thread. WebFlux đổi cả mô hình: `Mono`/`Flux`, WebClient, repository reactive, security reactive; chỉ một lời gọi blocking trên event loop là làm đứng nhiều request. Đổi lại có backpressure và xử lý luồng dữ liệu tốt. Chuyển cả code base sang reactive là chi phí lớn, chỉ đáng khi có số đo cho thấy cách rẻ hơn không đủ. Scale ngang thường là việc làm ngay được trong lúc đánh giá.",
    redFlags: [
      "Khẳng định reactive làm mỗi request nhanh hơn",
      "Bọc JDBC trong `Mono.just` và coi là non-blocking",
    ],
    probes: [
      "Với 10.000 virtual threads và pool 20 connection thì chuyện gì xảy ra?",
      "Việc nặng CPU có hưởng lợi từ hai mô hình này không?",
    ],
    refs: ["saspring-13"],
  },
  {
    id: "saspring-iq24",
    field: "sa-spring",
    topic: "saspring-ship",
    level: 4,
    minutes: 16,
    question: "Sau khi thêm Redis cache cho product service, một đợt khuyến mãi làm database quá tải theo chu kỳ 10 phút và người bán phàn nàn thấy giá cũ. Xử lý thế nào?",
    incident: {
      symptom: "CPU database vọt lên đúng mỗi 10 phút; giá đã sửa vẫn hiện cũ; lúc Redis restart thì API lỗi hẳn",
      scale: "8 instance product service, 3.000 request đọc/giây, TTL 10 phút, danh sách sản phẩm cache dưới một key",
      constraints: "Giá hiển thị được phép trễ tối đa 30 giây; không tăng cấu hình database",
    },
    mustCover: [
      "Một key nóng hết hạn gây **cache stampede**: nhiều request cùng xuống database",
      "Giảm bằng nạp có khoá (`sync = true`, chỉ trong một instance), TTL lệch ngẫu nhiên hoặc làm ấm trước",
      "**Invalidate khi ghi** (`@CacheEvict`/`@CachePut`, hoặc event) và TTL ngắn làm lưới an toàn cho yêu cầu 30 giây",
      "Cache chết không được làm API chết; đo hit ratio và giới hạn tải rơi xuống database",
    ],
    model: "Chu kỳ 10 phút trùng TTL: key duy nhất hết hạn, hàng trăm request cùng miss, cùng chạy truy vấn lớn trước khi ai kịp ghi lại cache. Giá cũ vì đường sửa giá không chạm cache. Redis restart làm lỗi vì exception từ cache lan thẳng ra request. Cách sửa: chia key theo trang hoặc theo sản phẩm để một lần hết hạn không kéo cả danh mục; `@Cacheable(sync = true)` để mỗi instance chỉ một luồng nạp (8 instance thì tối đa 8 truy vấn), thêm jitter cho TTL hoặc job làm mới key nóng trước khi hết hạn. Khi cập nhật giá, evict đúng key sau khi transaction commit; TTL 30 giây làm chốt chặn khi việc evict thất bại hoặc bị race. Khai `CacheErrorHandler` để lỗi đọc cache coi như miss, đặt timeout Redis ngắn, và dùng circuit breaker hay bulkhead để database không nhận toàn bộ 3.000 request khi cache mất. Theo dõi hit ratio, số truy vấn mỗi lần miss, latency Redis.",
    redFlags: [
      "Tăng TTL để đỡ tải, làm giá càng cũ",
      "Tin `sync = true` bảo đảm chỉ một truy vấn trên toàn cụm",
      "Chuyển sang cache cục bộ từng instance mà không giải quyết việc invalidate",
    ],
    probes: [
      "Evict trước hay sau commit, sai thứ tự thì ra sao?",
      "Vì sao `@Cacheable` không có tác dụng khi gọi method trong cùng class?",
    ],
    refs: ["saspring-13"],
  },
];
