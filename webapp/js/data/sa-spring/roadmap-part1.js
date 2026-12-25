// Lộ trình đọc Software Architecture with Spring (Packt) — tuần 1–5, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const saspringWeeksPart1 = [
  {
    id: "sa-w1",
    week: "Tuần 1",
    title: "Kiến trúc là gì, và ra một quyết định kiến trúc thế nào",
    goal: "Phân biệt được quyết định kiến trúc với quyết định thiết kế, so sánh được các architectural style và viết được một ADR có nêu trade-off.",
    practice: "Chọn một quyết định kiến trúc đã có trong hệ thống bạn đang làm (ví dụ chọn database hay kiểu giao tiếp giữa service) và viết lại thành một ADR đủ Title, Date, Status, Context, Decision, Consequences. Trong Consequences, nêu ít nhất hai trade-off và một phương án bị loại kèm lý do.",
    resources: [
      { label: "Chương 1 — Đi sâu vào Software Architecture", href: "#/docs/saspring-01" },
      { label: "Chương 2 — Quy trình ra quyết định trong Software Architecture", href: "#/docs/saspring-02" },
      { label: "GitHub — mã nguồn chương 1", href: "https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch1" },
    ],
    items: [
      {
        id: "sa-w1-1",
        text: "Architecture khác design ở đâu; coupling, cohesion và SOLID",
        lesson: `**Mục tiêu.** Xếp được một quyết định bất kỳ vào architecture hay design, và chỉ ra được chỗ vi phạm coupling, cohesion hoặc SOLID trong một class.

**Đọc.** [Phân định hai lĩnh vực software architecture và software design](#/docs/saspring-01) — bảy tiêu chí khác nhau; nhớ ví dụ REST (architecture) so với gọi đồng bộ hay reactive (design). Rồi [Tìm hiểu coupling và cohesion](#/docs/saspring-01) và ví dụ \`ShoppingCart\` đến Hình 1.1. [Hiện thực các nguyên tắc SOLID](#/docs/saspring-01): với mỗi nguyên tắc, tự nói lại ví dụ thư viện sách. [Thấm nhuần KISS, DRY, YAGNI và Law of Demeter](#/docs/saspring-01) đọc lướt, dừng ở bốn đối tượng mà một method được gọi theo Law of Demeter.

**Bẫy.** Đừng chép code SOLID rồi chạy: \`BookPersistence\` khai báo \`save()\` nhưng implementation và client dùng \`saveBook()\`, nên không compile. Mục DIP nhắc interface \`BookFormat\`, đúng ra là \`BookSaveFormat\`. Ví dụ LSP dùng \`instanceof\`, chính sách cũng nói thiết kế tốt nên tránh.

**Tự kiểm tra.** Trong \`ShoppingCart\` ban đầu, điều gì làm nó tight coupling, và khi thêm \`BankTransferPayment\` vào bản đã sửa thì phải đổi những gì?`,
      },
      {
        id: "sa-w1-2",
        text: "Các architectural style và hai hướng scale",
        lesson: `**Mục tiêu.** Nêu được một lợi ích và một cái giá của mỗi style: monolith, client-server, microservices, event-driven, serverless, pipe and filter.

**Đọc.** [Tổng quan về các phong cách kiến trúc phổ biến nhất](#/docs/saspring-01) — bắt đầu với danh sách mối bận tâm khi chọn style (chi phí, maintainability, testability, scalability, bảo mật, linh hoạt, độ tin cậy). Ở [Scalability: vertical scaling so với horizontal scaling](#/docs/saspring-01), xem Hình 1.3. Sau đó đọc từng style, mỗi style ghi ra giấy một dòng lợi và một dòng hại; chú ý Hình 1.6 (API gateway và BFF), bốn component cốt lõi của EDA và cặp filter/pipe ở Hình 1.9.

**Bẫy.** Đọc monolith như thứ lỗi thời. Sách kể rõ cái được: debug và test đơn giản, transaction toàn vẹn, không có độ trễ mạng, và vẫn nhân bản được trên nhiều server. Chú thích Hình 1.9 ghi "pipe and server", đúng là pipe and filter; "in traffic" trong mục bảo mật nghĩa là in transit.

**Tự kiểm tra.** Vertical scaling và horizontal scaling khác nhau ở rủi ro single point of failure và độ phức tạp như thế nào?`,
      },
      {
        id: "sa-w1-3",
        text: "Định lý CAP, chọn database, rồi quy trình ra quyết định",
        lesson: `**Mục tiêu.** Giải thích được vì sao CA không thực tế trong hệ phân tán, và đi được sáu bước ra quyết định cho một lựa chọn database.

**Đọc.** [Khám phá định lý CAP](#/docs/saspring-01) — định nghĩa C, A, P và ba cặp CP, AP, CA ở Hình 1.10. [Chọn database theo phong cách kiến trúc](#/docs/saspring-01) đọc lướt, đây chỉ là điểm xuất phát. Sang chương 2: [Khám phá các quy trình ra quyết định](#/docs/saspring-02) với bảy cách tiếp cận (Hình 2.1), rồi [Phác thảo tiến trình các bước ra quyết định](#/docs/saspring-02) (Hình 2.2): Discovery, thu thập thông tin, đánh giá phương án, quyết định và truyền đạt, thực thi, rà soát. Lướt [Xem xét kỹ các yếu tố kiến trúc](#/docs/saspring-02), nhớ ba nhóm: kỹ thuật, kinh doanh, tổ chức.

**Bẫy.** Hiểu CAP thành "chọn hai trong ba lúc nào cũng được". Chính chương nói trade-off xảy ra khi có network partition, và hệ phân tán thực tế buộc phải tính đến P. Gợi ý kiểu "microservices thì NoSQL" cũng không phải luật; sách khuyên làm proof of concept trước khi chốt.

**Tự kiểm tra.** Khi mạng bị partition, hệ CP và hệ AP hành xử khác nhau thế nào? Và cách tiếp cận satisficing chọn phương án nào?`,
      },
      {
        id: "sa-w1-4",
        text: "Trade-off, ATAM, mục tiêu kinh doanh và ADR",
        lesson: `**Mục tiêu.** Kể được chín bước ATAM ở mức ý chính và viết được một ADR đúng cấu trúc, biết khi nào phải supersede.

**Đọc.** [Hiểu về trade-off trong software architecture](#/docs/saspring-02) — ghép mỗi cặp trade-off với một ví dụ của bạn. [Hiểu quy trình ATAM](#/docs/saspring-02) và Hình 2.3: dừng ở quality attribute utility tree, sensitivity point, risk và non-risk. [Hệ thống giám sát: một case study](#/docs/saspring-02) cho ba mục tiêu của HMS và Hình 2.4. [Gắn quyết định kiến trúc với mục tiêu kinh doanh](#/docs/saspring-02) đọc hai case study. Kết bằng [Ghi lại các quyết định kiến trúc](#/docs/saspring-02): vòng đời trạng thái, năm mục cấu trúc, Hình 2.5 và chuyện lưu ADR ở đâu.

**Bẫy.** Mục [Không có chuẩn chung](#/docs/saspring-02) dễ khiến bạn tưởng phải tự nghĩ định dạng. Thực tế có các template phổ biến như của Nygard hoặc MADR. Bẫy thứ hai: sửa ADR đã Accepted. Sách nói nó bất biến; muốn đổi thì viết ADR mới để thay thế (supersede).

**Tự kiểm tra.** ATAM dùng quality attribute utility tree và scenario để làm gì? Một ADR đã được chấp nhận mà hoàn cảnh đổi thì xử lý ra sao?`,
      },
    ],
  },
  {
    id: "sa-w2",
    week: "Tuần 2",
    title: "Hiểu system context và dựng monolith đầu tiên",
    goal: "Vẽ được context diagram và container diagram của một hệ thống kèm FR, NFR đo được, và nói được khi nào monolith là lựa chọn hợp lý.",
    practice: "Chọn một hệ thống bạn đang làm. Liệt kê stakeholder theo mức quan tâm và ảnh hưởng, viết ba NFR có con số đo được, rồi vẽ C4 context và container diagram trên một trang. Ghi thêm một đoạn: nếu làm lại, bạn có chọn monolith không và nhược điểm nào sẽ chạm trước.",
    resources: [
      { label: "Chương 3 — Hiểu về System Context", href: "#/docs/saspring-03" },
      { label: "Chương 4 — Monolithic Architecture", href: "#/docs/saspring-04" },
      { label: "c4model.com — C4 model", href: "https://c4model.com/" },
      { label: "Spring Initializr", href: "https://start.spring.io/" },
    ],
    items: [
      {
        id: "sa-w2-1",
        text: "System context và các stakeholder của hệ thống",
        lesson: `**Mục tiêu.** Phân biệt system context với software architecture và lập được danh sách stakeholder có xếp ưu tiên cho một dự án.

**Đọc.** [System context so với software architecture](#/docs/saspring-03) — một đoạn, nắm cặp nhìn ra ngoài và nhìn vào trong. [Hiểu system context](#/docs/saspring-03): bốn nhóm yếu tố ở Hình 3.1, đọc lấy tên nhóm và vài ví dụ. [Tích hợp system context vào thiết kế kiến trúc](#/docs/saspring-03) lướt. Rồi đọc [Nhận diện stakeholder của hệ thống](#/docs/saspring-03) (Hình 3.2, RACI) và [Phân loại stakeholder](#/docs/saspring-03): với mỗi loại, ghi mối quan tâm chính và cách architect làm việc với họ. Hai mục về chiến lược tham gia và công cụ giao tiếp đọc lướt.

**Bẫy.** Chỉ kể người dùng và khách hàng. Sách yêu cầu xét cả stakeholder gián tiếp như đội hỗ trợ IT, đối tác phụ thuộc dữ liệu, cơ quan quản lý. Bẫy thứ hai: coi danh sách stakeholder làm một lần là xong; sách nói đây là quá trình liên tục, phải cập nhật khi dự án tiến triển, và tích hợp system context cũng vậy.

**Tự kiểm tra.** Một stakeholder lo hệ thống chậm khi tải cao: đó là yếu tố thuộc nhóm nào, và kiến trúc có thể phản ứng thế nào? Nêu hai stakeholder gián tiếp.`,
      },
      {
        id: "sa-w2-2",
        text: "FR, NFR, quản lý yêu cầu và C4 model",
        lesson: `**Mục tiêu.** Viết được NFR đo được, xếp ưu tiên yêu cầu và biết mỗi mức C4 trả lời câu hỏi gì.

**Đọc.** [Hiểu về FR](#/docs/saspring-03) và [Hiểu về NFR](#/docs/saspring-03): so ví dụ, chú ý NFR định tính khác định lượng. [Thách thức khi thu thập và quản lý yêu cầu](#/docs/saspring-03) — nhớ gold plating và scope creep. [Phương pháp agile](#/docs/saspring-03) lướt. [Ghi chép và quản lý yêu cầu](#/docs/saspring-03): năm bước, ba cách xếp ưu tiên. Trọng tâm cuối là [Các abstraction](#/docs/saspring-03), [Các mức của C4 model](#/docs/saspring-03) và [Một case study dùng C4 model](#/docs/saspring-03) với Hình 3.5, 3.6.

**Bẫy.** Phương pháp xếp ưu tiên sách viết "Moscow" là MoSCoW: must, should, could, will-not. Chữ *container* trong C4 không chỉ Docker container mà là ứng dụng hoặc data store phải chạy để hệ thống hoạt động. Cũng đừng vẽ đủ bốn mức cho mọi dự án: sách nói nhiều đội chỉ cần context và container diagram, và case study cũng dừng ở hai mức đó.

**Tự kiểm tra.** "Dashboard tải nhanh" sửa thành NFR đo được thế nào theo ví dụ của chương? Container diagram cho biết thêm gì so với context diagram?`,
      },
      {
        id: "sa-w2-3",
        text: "Monolithic architecture: ưu nhược, layered, MVC, stateful và stateless",
        lesson: `**Mục tiêu.** Cân được ưu nhược của monolith cho một bài toán cụ thể, và phân biệt N-layer với MVC.

**Đọc.** [Monolithic architecture là gì?](#/docs/saspring-04) với Hình 4.1. [Lợi ích của monolithic architecture](#/docs/saspring-04) và [Nhược điểm của monolithic architecture](#/docs/saspring-04) — đọc song song, ghép từng cặp (dễ deploy đối lại redeploy cả khối, transaction đơn giản đối lại single point of failure). [Layered architecture là gì?](#/docs/saspring-04), Hình 4.2. [MVC so với N-layer](#/docs/saspring-04), Hình 4.4. [Stateful so với stateless](#/docs/saspring-04).

**Bẫy.** Coi MVC và layered là một. Sách nói MVC lo phía giao diện và thường nằm trong presentation layer của N-layer. Bẫy thứ hai: tưởng monolith không scale được. Sách xếp "dễ scale" vào lợi ích khi tải tăng dự đoán được và đồng đều (vertical scaling); cái khó là scale riêng từng component. Và đừng suy ra monolith buộc phải stateful: sách chỉ nói nhìn chung chúng được làm theo cách đó.

**Tự kiểm tra.** Đổi database schema thì tầng nào chịu ảnh hưởng chính? Vì sao hệ stateless dễ scale ngang hơn?`,
      },
      {
        id: "sa-w2-4",
        text: "Hiện thực đấu giá trực tuyến: Spring MVC, Security và integration test",
        lesson: `**Mục tiêu.** Lần được một request qua DispatcherServlet đến view, và viết được cấu hình Spring Security 6 kèm một integration test cho đăng nhập.

**Đọc.** [Chọn architectural style và công nghệ](#/docs/saspring-04): lý do chọn monolith cho MVP. [Hiểu và hiện thực MVC](#/docs/saspring-04): Hình 4.6, \`@ModelAttribute\`; phần Thymeleaf và layout lướt. [Cấu hình Spring Security](#/docs/saspring-04): đọc từng lời gọi trong \`filterChain\`. [Hiện thực quy trình authentication](#/docs/saspring-04): BCrypt và \`UserDetailsService\`. [Triển khai bảo mật khi truyền (security in transit)](#/docs/saspring-04) và [Hiện thực integration test](#/docs/saspring-04).

**Bẫy.** Chạy test mẫu có thể fail: cấu hình đặt \`defaultSuccessUrl("/products", true)\` nhưng test mong chuyển hướng về \`/home\`. Sách nói lưu CSRF token trong cookie hợp cho SPA, nhưng mã dùng \`new CookieCsrfTokenRepository()\`, cookie mặc định là HttpOnly nên JavaScript không đọc được. Lệnh \`keytool\` tạo \`mykeystore.jks\` alias \`myappkey\`, còn properties trỏ \`keystore.jks\` alias \`tomcat\`; hãy sửa cho khớp. Base64 chỉ là encode, nên basic authentication bắt buộc HTTPS.

**Tự kiểm tra.** Vì sao password được lưu bằng BCrypt? \`@WithMockUser\` dùng để làm gì?`,
      },
    ],
  },
  {
    id: "sa-w3",
    week: "Tuần 3",
    title: "Từ client-server sang microservices",
    goal: "Giải thích được vì sao case study đi từ monolith sang client-server rồi microservices, và chỉ ra ranh giới service, database, kiểu coupling của một thiết kế cụ thể.",
    practice: "Lấy một ứng dụng bạn biết rõ và vẽ bounded context của nó. Với hai context, ghi bảng dữ liệu mỗi bên sở hữu, lời gọi đồng bộ giữa chúng, chuyện gì xảy ra khi bên được gọi chết, và loại coupling đang có. Kết bằng một đoạn: tách ra có đáng chi phí không.",
    resources: [
      { label: "Chương 5 — Client-Server Architecture", href: "#/docs/saspring-05" },
      { label: "Chương 6 — Microservices Architecture", href: "#/docs/saspring-06" },
    ],
    items: [
      {
        id: "sa-w3-1",
        text: "Client-server, two-tier, three-tier, n-tier và REST",
        lesson: `**Mục tiêu.** Phân biệt được tier với layer, chọn số tier cho một ứng dụng và đánh giá một API theo nguyên tắc REST.

**Đọc.** [Client-server architecture là gì?](#/docs/saspring-05): thick client và thin client. [Lợi ích của client-server architecture](#/docs/saspring-05) và [Nhược điểm của client-server architecture](#/docs/saspring-05). [So sánh two-tier, three-tier và n-tier architecture](#/docs/saspring-05) sau khi lướt ba mục trước nó (Hình 5.3, 5.4); dừng ở khung Lưu ý về tier và layer. [Các giao thức giao tiếp client-server](#/docs/saspring-05): HTTP, WebSocket, AMQP, SOAP. Đọc kỹ [REST](#/docs/saspring-05) và [Thiết kế RESTful API](#/docs/saspring-05).

**Bẫy.** Gọi mọi API trả JSON qua HTTP là RESTful. REST có năm ràng buộc, trong đó statelessness, cacheability và uniform interface hay bị bỏ; Richardson Maturity Model chỉ được sách nhắc tên, hãy tự tra. Sách ghi HTTPS dùng SSL và TLS; thực tế SSL đã bị thay bởi TLS. Đừng nghĩ thêm tier luôn nhanh hơn: sách nói n-tier có thể sinh thêm latency.

**Tự kiểm tra.** Layer khác tier ở đâu? Vì sao \`/api/products/123\` tốt hơn \`/api/getProduct?id=123\`?`,
      },
      {
        id: "sa-w3-2",
        text: "Server đấu giá: RestController, JWT, OpenAPI và JaCoCo",
        lesson: `**Mục tiêu.** Vẽ được luồng token-based authentication và chỉ ra filter chain làm việc gì với mỗi request.

**Đọc.** [Định nghĩa và sứ mệnh của hệ thống](#/docs/saspring-05): vì sao chọn client-server với React và React Native. [Refactor các controller](#/docs/saspring-05): \`@RestController\` và \`ResponseEntity\`. [Bảo mật API bằng token-based authentication](#/docs/saspring-05): Hình 5.6 bốn bước, ba phần của JWT. [Hiện thực JWT](#/docs/saspring-05): \`JwtService\`, \`JwtAuthenticationFilter\`, \`SessionCreationPolicy.STATELESS\`. [Tài liệu hóa Spring REST API với OpenAPI](#/docs/saspring-05) lướt; [Hiện thực kiểm thử code coverage](#/docs/saspring-05) đọc sáu metric của báo cáo.

**Bẫy.** Payload của JWT chỉ được ký, không được mã hóa: ai cầm token cũng đọc được claim, nên đừng bỏ bí mật vào đó. Mã mẫu dùng \`setClaims\` và \`signWith(SignatureAlgorithm.HS256, ...)\`, đã deprecated ở chính jjwt 0.12. Tên property trong lời giải thích (\`spring.security.jwt.expiration\`) lệch với file (\`security.jwt.expiration-time\`). Token sai trả 403 trong ví dụ, trong khi quy ước thường là 401. Coverage cao cũng không chứng minh test đúng: sách nhắc phải kiểm cả edge case và xử lý lỗi.

**Tự kiểm tra.** Vì sao được tắt CSRF ở đây? \`JwtAuthenticationFilter\` đặt trước filter nào và làm gì khi token hợp lệ?`,
      },
      {
        id: "sa-w3-3",
        text: "Microservices: đặc điểm, cái giá, bounded context và database",
        lesson: `**Mục tiêu.** Cân được lợi và hại của việc tách service, và suy ra ranh giới service cùng loại database từ business capability.

**Đọc.** [Xây dựng microservices tự chủ và chuyên biệt](#/docs/saspring-06), rồi [Nhược điểm của microservices architecture](#/docs/saspring-06) — đọc kỹ hơn phần lợi ích. [Bắt đầu quá trình chuyển đổi](#/docs/saspring-06) và [Nắm những điều cơ bản về domain-driven design](#/docs/saspring-06). [Thiết kế bounded context cho ứng dụng đấu giá trực tuyến](#/docs/saspring-06): Hình 6.2 ba context. [Chọn database phù hợp](#/docs/saspring-06): user và product chọn CP, authentication chọn AP. [Cách tiếp cận vertical team trong microservices architecture](#/docs/saspring-06) lướt.

**Bẫy.** Coi microservices là đích mặc định. Khung Chú ý của sách kể những dự án đơn giản làm bằng microservices trên Kubernetes gánh độ phức tạp không cần thiết, và case study chỉ để học. Việc chuyển một lần toàn bộ cũng chỉ vì mục đích học; ngoài đời hãy cân Strangler Fig. Nhãn CP/AP là lối nói gọn: CAP chỉ bàn lựa chọn khi có network partition, không đủ để chọn database một mình.

**Tự kiểm tra.** Mỗi service một database kéo theo thách thức dữ liệu nào, và sách nêu pattern nào để xử lý? Vì sao authentication service ưu tiên availability?`,
      },
      {
        id: "sa-w3-4",
        text: "Clean architecture, gọi đồng bộ, coupling, Actuator và Docker",
        lesson: `**Mục tiêu.** Áp được dependency rule, gọi tên ba kiểu coupling, và đóng gói một service thành image gọn.

**Đọc.** [Clean architecture](#/docs/saspring-06) và [Luồng không vi phạm dependency rule](#/docs/saspring-06): lần theo \`GenerateTokenUseCase\`, interface \`UserRepository\`, \`UserRestApi\`. [Thách thức của giao tiếp đồng bộ](#/docs/saspring-06), [Coupling giữa các microservice](#/docs/saspring-06), [Giảm coupling trong microservices](#/docs/saspring-06). [Dùng RestClient cho giao tiếp đồng bộ](#/docs/saspring-06): \`onStatus\`. [Bảo mật các endpoint của Spring Boot Actuator](#/docs/saspring-06). [Multi-stage build](#/docs/saspring-06) và [Quản lý ứng dụng nhiều container](#/docs/saspring-06).

**Bẫy.** Cấu hình đầu tiên \`permitAll()\` cho \`/actuator/**\`; dùng bản sau với \`hasRole("ADMIN")\`. Câu "thêm đường dẫn này sẽ bật mọi endpoint" cũng nhầm: security chỉ cho truy cập, expose do \`management.endpoints.web.exposure.include\`. \`/actuator/httptrace\` đã đổi thành \`httpexchanges\` ở Spring Boot 3. Image \`openjdk:21-jdk-slim\` đã bị deprecated; runtime nên dùng image như \`eclipse-temurin\` bản JRE.

**Tự kiểm tra.** Use case lấy role từ user service mà không biết đó là REST API bằng cách nào? Temporal coupling là gì?`,
      },
    ],
  },
  {
    id: "sa-w4",
    week: "Tuần 4",
    title: "Microservices patterns với Spring Cloud",
    goal: "Dựng được đường đi của một request qua gateway, service discovery và load balancer, và chọn đúng resilience pattern cho từng kiểu lỗi.",
    practice: "Vẽ sơ đồ một request đăng nhập đi từ client qua gateway-services tới authentication-services rồi user-services, ghi rõ chỗ nào tra Eureka, chỗ nào cache. Sau đó chạy mã chương 7, tắt user-services và ghi lại điều gì xảy ra khi có và không có fallback, trạng thái circuit breaker lấy từ endpoint actuator.",
    resources: [
      { label: "Chương 7 — Microservices Patterns với Spring Cloud", href: "#/docs/saspring-07" },
      { label: "GitHub — mã nguồn chương 7", href: "https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch7" },
    ],
    items: [
      {
        id: "sa-w4-1",
        text: "Service discovery với Eureka và client-side load balancing",
        lesson: `**Mục tiêu.** Nói được vì sao URI hardcode không đủ, và \`DiscoveryClient\` khác \`@LoadBalanced\` ở chỗ nào.

**Đọc.** [Discovery và đăng ký service với Eureka](#/docs/saspring-07) — Hình 7.1, lợi ích và hạn chế. [Hiện thực service discovery với Eureka](#/docs/saspring-07) và [Đăng ký các service](#/docs/saspring-07): port 8761, hai property \`false\` của server standalone, \`defaultZone\`, \`preferIpAddress\`. Dừng ở lệnh \`getInstances("USER-SERVICES").get(0)\`. Rồi [Client-side load balancing](#/docs/saspring-07) (Hình 7.5, cache địa chỉ) và [Hiện thực client-side load balancing](#/docs/saspring-07): virtual hostname \`USER-SERVICES\`, round-robin, rồi đối chiếu số port luân phiên trong log ở Hình 7.7.

**Bẫy.** URL \`http//:localhost:8761\` trong sách sai, đúng là \`http://localhost:8761\`. Cũng đừng coi registry là luôn đúng: sách nêu nó có thể trễ hoặc lệch do replication lag, và là single point of failure nếu không replicate, nên vẫn cần retry và health check.

**Tự kiểm tra.** Gọi \`get(0)\` trên \`DiscoveryClient\` có vấn đề gì khi user-services chạy năm instance, và \`@LoadBalanced\` giải quyết thế nào?`,
      },
      {
        id: "sa-w4-2",
        text: "Spring Cloud Gateway: route, predicate, filter",
        lesson: `**Mục tiêu.** Viết được một route có predicate \`Path\`, filter \`RewritePath\` và một global filter có cả pre và post.

**Đọc.** [Routing với Spring Cloud Gateway](#/docs/saspring-07) — năm lợi ích và hai mối lo (bottleneck hay single point of failure, thêm một hop latency). [Kết nối gateway với discovery services](#/docs/saspring-07): cổng 8072 và endpoint \`/actuator/gateway/routes\`. [Predicate và filter](#/docs/saspring-07), rồi [Dùng predicate và filter để sửa URL](#/docs/saspring-07) — đọc kỹ \`lb://authentication-services\` và regex. [Custom filter](#/docs/saspring-07): \`GlobalFilter\` và header \`x-correlation-id\`, xác định đoạn nào chạy trước, đoạn nào sau khi gọi downstream.

**Bẫy.** Property đúng là \`discovery.locator.enabled\` như khối YAML; câu văn ghi \`enable\` là sai. Và không phải mọi lời gọi đều qua gateway: sách nói client bắt buộc đi qua, còn giữa các service phía sau thì gọi thẳng nhau, không qua gateway.

**Tự kiểm tra.** Route \`auth\` biến \`/authentication/v1/api/auth\` thành gì và gửi đi đâu? Trong \`CustomGlobalFilter\`, phần nào là post-filter?`,
      },
      {
        id: "sa-w4-3",
        text: "Cấu hình tập trung với Spring Cloud Config",
        lesson: `**Mục tiêu.** Mô tả được đường đi của một property từ Git repository vào ứng dụng và cách nạp lại khi nó đổi.

**Đọc.** [Quản lý cấu hình với Spring Cloud Config](#/docs/saspring-07) — Hình 7.13. [Hiện thực quản lý cấu hình với Spring Cloud Config](#/docs/saspring-07): mẫu tên \`applicationname-profile.properties\`, \`@EnableConfigServer\`, \`default-label\`, cổng 8888. [Điều chỉnh các service để kết nối tới configuration server](#/docs/saspring-07): \`spring.config.import\` và ý nghĩa của tiền tố \`optional:\`. Kết bằng [Chuyện gì xảy ra khi giá trị property thay đổi?](#/docs/saspring-07) với \`/actuator/refresh\`.

**Bẫy.** Sách viết thay đổi "tự động được nhận mà không cần restart", rồi ngay mục sau lại nói Spring Boot không tự cập nhật: phải restart hoặc gọi refresh. Đặt \`@RefreshScope\` trên class application cũng không làm mới \`@Value\` ở bean khác; đặt nó trên chính bean đọc giá trị. Với \`spring.config.import\`, starter \`bootstrap\` thường không còn cần (kiến thức ngoài sách).

**Tự kiểm tra.** Vì tiền tố \`optional:\`, chuyện gì xảy ra khi config server không chạy? Và sau khi sửa property trên Git, cần làm gì để ứng dụng đang chạy thấy giá trị mới?`,
      },
      {
        id: "sa-w4-4",
        text: "Năm resilience pattern với Resilience4J",
        lesson: `**Mục tiêu.** Chọn được circuit breaker, fallback, retry, rate limiter hay bulkhead cho một tình huống lỗi và đọc đúng cấu hình của nó.

**Đọc.** [Circuit breaker](#/docs/saspring-07): ba trạng thái ở Hình 7.17 và từng property (\`failure-rate-threshold\` 10, \`minimum-number-of-calls\` 5, \`wait-duration-in-open-state\` 10s), rồi [Kiểm thử circuit breaker](#/docs/saspring-07) (Hình 7.18). [Fallback](#/docs/saspring-07): chữ ký thêm \`Throwable\`. [Retry](#/docs/saspring-07): 3 lần, cách 1s. [Rate limiter](#/docs/saspring-07): 5 lời gọi mỗi 60s. [Bulkhead](#/docs/saspring-07): \`SEMAPHORE\` và thread pool, tối đa 3 lời gọi đồng thời.

**Bẫy.** \`slow-call-duration-threshold: 1s\` nghĩa là lời gọi lâu hơn 1 giây mới bị coi là chậm, không phải "tối đa 1 giây" như sách viết. Khối XML circuit breaker thiếu thẻ mở \`<dependency>\` cho \`spring-boot-starter-aop\`; \`TREADPOOL\` đúng là \`THREADPOOL\`. \`max-attempts: 3\` tính cả lần gọi đầu (ngoài sách). Khi ghép retry và circuit breaker cùng fallback, hãy tự kiểm chứng số lần gọi vì fallback ở lớp trong có thể nuốt lỗi.

**Tự kiểm tra.** Rate limiter khác bulkhead ở đâu? Circuit breaker đi từ open về closed qua những bước nào?`,
      },
    ],
  },
  {
    id: "sa-w5",
    week: "Tuần 5",
    title: "Event-driven architecture và Kafka",
    goal: "Chọn được pattern cho một luồng bất đồng bộ (notification, state transfer, outbox, inbox, saga) và giải thích được thứ tự, trùng lặp message trong Kafka.",
    practice: "Lấy luồng đặt giá của chương 8 và viết một trang phân tích ba sự cố: auction service chết sau khi lưu bid nhưng trước khi gửi event; escrow service nhận cùng một event hai lần; hai bid của cùng người dùng được hai consumer xử lý song song. Với mỗi sự cố, nêu hậu quả và cách sửa (outbox, inbox, chọn key).",
    resources: [
      { label: "Chương 8 — Event-Driven Architecture", href: "#/docs/saspring-08" },
      { label: "GitHub — mã nguồn chương 8", href: "https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch8" },
      { label: "Offset Explorer — công cụ xem Kafka topic", href: "https://kafkatool.com/download.html" },
    ],
    items: [
      {
        id: "sa-w5-1",
        text: "Event, loại event, push/pull và hai cách điều phối",
        lesson: `**Mục tiêu.** Phân biệt được event với command, push với pull, orchestration với choreography.

**Đọc.** [Giới thiệu event-driven architecture](#/docs/saspring-08) — đọc kỹ lợi ích và thách thức, nhất là ý service vẫn couple logic qua cấu trúc event, và vì sao 2PC kém hợp. [Đặc tính của event](#/docs/saspring-08), [Nhận biết các loại event](#/docs/saspring-08) (simple, composite, domain, system) và [Event schema và contract](#/docs/saspring-08). [Các mô hình lấy dữ liệu](#/docs/saspring-08): Hình 8.2, 8.3. [Quản lý tương tác và workflow](#/docs/saspring-08): Hình 8.4, 8.5 và đoạn so command với event.

**Bẫy.** Coi event-driven là đã hết coupling. Sách nói thẳng producer và consumer vẫn bị couple qua cấu trúc và ngữ nghĩa event, đổi định dạng là phải phối hợp. Cũng đừng coi orchestration và choreography là loại trừ nhau: sách cho phép kết hợp.

**Tự kiểm tra.** Message trong orchestration và choreography khác nhau thế nào? Kafka theo mô hình push hay pull, được lợi gì và mất gì?`,
      },
      {
        id: "sa-w5-2",
        text: "Pub-sub, notification, state transfer, outbox, inbox, saga",
        lesson: `**Mục tiêu.** Với một yêu cầu cho trước, chọn được pattern và nêu cái giá đi kèm.

**Đọc.** [Publish-subscribe](#/docs/saspring-08) và durable subscription. So [Event notification](#/docs/saspring-08) với [Event-carried state transfer](#/docs/saspring-08) qua hai khối JSON đặt giá và Hình 8.6. [Message outbox pattern](#/docs/saspring-08) và [Message inbox pattern](#/docs/saspring-08): tự vẽ thứ tự ghi database và gửi message, đánh dấu điểm crash mỗi pattern che được. [Saga pattern](#/docs/saspring-08): Hình 8.7 và compensating action trong ví dụ đặt chuyến du lịch.

**Bẫy.** Tưởng outbox cho exactly-once. Outbox chỉ bảo đảm event đã lưu cuối cùng được publish; tiến trình gửi có thể gửi lại, nên phía nhận vẫn cần inbox hoặc handler idempotent. Saga cũng không phải rollback: mỗi bước đã commit được bù bằng một hành động mới, và giữa chừng dữ liệu chỉ eventual consistency.

**Tự kiểm tra.** Vì sao event notification có thể làm tăng coupling? Outbox ngăn được sự cố nào?`,
      },
      {
        id: "sa-w5-3",
        text: "Kafka: partition, offset, consumer group",
        lesson: `**Mục tiêu.** Tính được instance nào đọc partition nào, và nói đúng về thứ tự cùng bảo đảm giao message.

**Đọc.** [Giới thiệu Kafka](#/docs/saspring-08) rồi [Các đặc tính chính của Kafka](#/docs/saspring-08): tự làm ví dụ 3 partition với 1, 2, 3, 4 instance; offset và commit; consumer group; commit log. Xem Hình 8.8, đoạn về key và rebalance khi một instance chết. [Khám phá Spring for Apache Kafka](#/docs/saspring-08): \`KafkaTemplate\` và \`@KafkaListener\`.

**Bẫy.** Hai chỗ sách nói quá. Kafka mặc định là at-least-once, không phải tự động exactly-once; muốn mạnh hơn phải bật idempotence hoặc transaction, và hiệu ứng ngoài Kafka (ghi database) vẫn cần idempotent. Từ Kafka 2.4, message không có key dùng sticky partitioner, không còn round-robin từng message.

**Tự kiểm tra.** Topic ba partition, consumer group có bốn instance thì sao? Muốn giữ thứ tự cho các message liên quan thì làm gì, và thứ tự được bảo đảm trong phạm vi nào?`,
      },
      {
        id: "sa-w5-4",
        text: "Case study đặt giá: auction và escrow qua Kafka",
        lesson: `**Mục tiêu.** Lần được chín bước đặt giá qua \`bids-topic\`, \`escrows-topic\` và chỉ ra điểm yếu của bản hiện thực.

**Đọc.** [Case study đấu giá trực tuyến](#/docs/saspring-08) và [Thiết kế các chức năng mới](#/docs/saspring-08): Hình 8.9, 8.10, trạng thái \`PENDING\`. [Hiện thực auction services](#/docs/saspring-08): \`BidDatasource\`, \`BidProducer\`, serializer. [Hiện thực escrow services](#/docs/saspring-08): điều kiện số dư, \`ErrorHandlingDeserializer\`. [Thực hiện kiểm thử việc đặt giá](#/docs/saspring-08): số dư 1,000.00, hai bid 600.00.

**Bẫy.** Key cố định \`key-bids\` dồn mọi bid vào một partition, nên thêm instance escrow không tăng throughput. \`trusted.packages=*\` là rủi ro bảo mật, chỉ nên liệt kê package của mình. \`save\` rồi gửi Kafka ngay là ghi kép, chưa có outbox. File compose nằm ở \`docker-resources/databases\`. Sách gọi đây là Saga orchestration, nhưng message trao đổi là event, hãy đối chiếu với định nghĩa ở đầu chương.

**Tự kiểm tra.** Vì sao bid 600.00 thứ hai bị từ chối? Nếu đổi key để tăng song song mà vẫn an toàn, nên chọn key gì?`,
      },
    ],
  },
];
