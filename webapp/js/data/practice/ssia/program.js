// Chương trình thực hành Spring Security in Action (ấn bản 2) — meta, project, chặng. Chỉ có nội dung (env.tool "none").
// Buổi nằm ở stage-NN.js (NN là số chương của sách), kỹ năng ở skills.js; ráp lại ở data/practice/index.js.
// `project.pieces[].sinceSession` KHÔNG khai ở đây: index.js suy ra từ `session.pieces`.
// Không có đề thi và không có mock: chương trình theo chủ đề, học theo thứ tự các chương sách.
// Mã nguồn bản gốc của ứng dụng shop và phiên bản đã đo (Spring Boot 4.1.2, Spring Security 7.1.2, Java 21) nằm ở
// tài liệu phụ lục sources/java/spring-security/A-ung-dung-shop-khoi-dau.md (#/docs/springsec-A): người học tự dựng project từ đó.

export const program = {
  id: "ssia",
  field: "spring-security",
  label: "Spring Security in Action",
  icon: "🔐",
  name: "Thực hành Spring Security in Action: bảo mật hệ shop Spring Boot theo từng chương của sách",
  skillAreas: [
    { id: "config", label: "Cấu hình", prefix: "cfg-" },
    { id: "internals", label: "Bên trong", prefix: "int-" },
    { id: "protocol", label: "Giao thức", prefix: "pro-" },
    { id: "diagnose", label: "Chẩn đoán", prefix: "dx-" },
    { id: "testing", label: "Kiểm thử", prefix: "tst-" },
  ],
  // Chỉ có nội dung: không dựng lab, không lệnh, không chấm tự động. Người học làm trên project shop của riêng họ
  // (JDK, Maven, git trên máy), tự kiểm bằng curl / mvn test / log theo mục "Kết quả mong muốn" của từng buổi.
  env: { tool: "none" },
  labels: {
    workBlock: "Trong công việc",
  },
  book: { label: "Spring Security in Action, ấn bản 2", docPrefix: "springsec-" },
  rules: { diagram: true, dissect: true },
  project: {
    summary:
      "Hệ \"shop\" gồm ba service Spring Boot viết sẵn — `gateway` (cửa vào), `catalog` và `order` — chưa có bảo mật. " +
      "Bạn làm lại ví dụ của sách trên miền của shop: các chương 2–12 bảo mật service `order` (đăng nhập, user trong DB, mật khẩu, filter, " +
      "authorization theo role và theo chủ đơn hàng, CSRF, CORS, method security); các chương 13–16 thêm module `auth` " +
      "(authorization server), biến `order` và `catalog` thành resource server và `gateway` thành OAuth 2 client chuyển tiếp token; " +
      "chương 17 thêm một service reactive có bảo mật; chương 18 là bộ test bảo mật do bạn tự viết. " +
      "Chương trình chỉ có nội dung: bạn tự dựng project theo tài liệu **Ứng dụng shop khởi đầu** (phụ lục A của lĩnh vực Spring Security, " +
      "`#/docs/springsec-A`, có liên kết ở mục Kiến trúc bên dưới) và tự kiểm từng buổi bằng `curl`, `mvn test` và log.",
    architectureMd: [
      "```mermaid",
      "flowchart LR",
      "  user[Người dùng: trình duyệt / curl] --> gw[gateway<br/>OAuth 2 client]",
      "  gw --> ord[order<br/>resource server]",
      "  gw --> cat[catalog<br/>resource server]",
      "  ord --> cat",
      "  gw -. đăng nhập .-> auth[auth<br/>authorization server]",
      "  ord -. kiểm token .-> auth",
      "  cat -. kiểm token .-> auth",
      "  rx[service reactive<br/>resource server] -. kiểm token .-> auth",
      "```",
      "",
      "Tất cả chạy trên máy bạn bằng JDK và Maven (cổng mặc định: gateway 8080, catalog 8081, order 8082), dùng H2 trong bộ nhớ " +
        "khi chương không cần cơ sở dữ liệu thật.",
      "",
      "**Trước buổi đầu tiên.** Chương trình không kèm kho mã hay công cụ chấm. Dựng project `shop/` trên máy bạn theo tài liệu " +
        "[Ứng dụng shop khởi đầu](#/docs/springsec-A): mã nguồn đầy đủ của bản gốc chưa có bảo mật, yêu cầu máy, phiên bản đã đo, lệnh build và chạy. " +
        "Cũng tài liệu đó (mục A.6) nêu quy ước dùng suốt chương trình: mỗi buổi kết thúc bằng một commit và một tag git mang id buổi, " +
        "quay lui bằng git khi lệch trạng thái, và ghi đáp án các nhiệm vụ mổ xẻ vào sổ tay rồi đối chiếu với lời giải.",
    ].join("\n"),
    pieces: [
      { id: "order-secured", label: "order có bảo mật mặc định" },
      { id: "users-db", label: "User trong DB" },
      { id: "password-encoding", label: "Mật khẩu mã hoá và chuyển đổi được" },
      { id: "custom-filters", label: "Filter tự viết" },
      { id: "custom-auth", label: "AuthenticationProvider tự viết" },
      { id: "login-flows", label: "HTTP Basic và form login" },
      { id: "order-login", label: "Đăng nhập tự dựng" },
      { id: "endpoint-authz", label: "Phân quyền endpoint theo role" },
      { id: "matcher-rules", label: "Matcher và nhiều filter chain" },
      { id: "csrf", label: "CSRF" },
      { id: "cors", label: "CORS" },
      { id: "method-authz", label: "Method authorization" },
      { id: "permission-evaluator", label: "Permission cho method" },
      { id: "order-owner", label: "Chỉ chủ đơn thấy đơn" },
      { id: "auth-server", label: "Authorization server (module auth)" },
      { id: "resource-servers", label: "order và catalog là resource server" },
      { id: "login-oauth2", label: "OAuth 2 login bằng auth" },
      { id: "gateway-client", label: "gateway là OAuth 2 client" },
      { id: "token-relay", label: "Chuyển tiếp token qua gateway" },
      { id: "service-to-service", label: "Gọi giữa service bằng client credentials" },
      { id: "reactive-service", label: "Service reactive có bảo mật" },
      { id: "security-tests", label: "Bộ test bảo mật" },
    ],
  },
  // `num` là số hiển thị của chặng (ở đây: số chương của sách).
  stages: [
    {
      id: "st02",
      num: 2,
      title: "Chương 2 — Hello Spring Security",
      goal: "Thêm Spring Security vào service order, thấy auto-configuration sinh ra gì, lần theo một request qua các lớp chính và biết ghi đè từng mặc định.",
      projectMilestone: "order có bảo mật mặc định rồi tới cấu hình tự viết",
      sessions: ["s01","s02","s03"],
    },
    {
      id: "st03",
      num: 3,
      title: "Chương 3 — Quản lý user",
      goal: "Hiểu UserDetails, GrantedAuthority, UserDetailsService và UserDetailsManager, rồi lưu user của order trong cơ sở dữ liệu.",
      projectMilestone: "User của order nằm trong DB",
      sessions: ["s04","s05","s06"],
    },
    {
      id: "st04",
      num: 4,
      title: "Chương 4 — Quản lý mật khẩu",
      goal: "Hiểu PasswordEncoder và DelegatingPasswordEncoder, đổi thuật toán mã hóa mà không làm hỏng user cũ, biết dùng crypto module.",
      projectMilestone: "Mật khẩu của order được mã hóa và nâng cấp được",
      sessions: ["s07","s08"],
    },
    {
      id: "st05",
      num: 5,
      title: "Chương 5 — Mọi thứ bắt đầu từ filter",
      goal: "Nắm kiến trúc filter của Spring Security: chuỗi filter, thứ tự, và cách thêm filter trước, sau hoặc tại vị trí của một filter có sẵn.",
      projectMilestone: "order có filter tự viết trong chuỗi",
      sessions: ["s09","s10","s11"],
    },
    {
      id: "st06",
      num: 6,
      title: "Chương 6 — Hiện thực authentication",
      goal: "Viết AuthenticationProvider, hiểu SecurityContext và cách nó đi qua các luồng, dùng HTTP Basic và form login, rồi tự dựng đăng nhập cho order từ đầu.",
      projectMilestone: "order đăng nhập bằng Basic và form, có provider tự viết",
      sessions: ["s12","s13","s14","s15","s16"],
    },
    {
      id: "st07",
      num: 7,
      title: "Chương 7 — Authorization ở endpoint: hạn chế truy cập",
      goal: "Phân quyền endpoint theo authority và role, nắm luồng một request bị từ chối, và chặn hẳn một nhóm endpoint.",
      projectMilestone: "Endpoint order phân quyền theo role",
      sessions: ["s17","s18"],
    },
    {
      id: "st08",
      num: 8,
      title: "Chương 8 — Authorization ở endpoint: áp dụng hạn chế",
      goal: "Chọn đúng request để áp luật bằng requestMatchers và các loại matcher, hiểu thứ tự luật và nhiều SecurityFilterChain.",
      projectMilestone: "Luật endpoint của order chọn đúng request",
      sessions: ["s19","s20"],
    },
    {
      id: "st09",
      num: 9,
      title: "Chương 9 — Cấu hình bảo vệ CSRF",
      goal: "Hiểu CSRF hoạt động thế nào trong Spring Security, dùng nó trong tình huống thực, rồi tùy chỉnh theo nhu cầu.",
      projectMilestone: "order bật CSRF đúng cho client web",
      sessions: ["s21","s22","s23"],
    },
    {
      id: "st10",
      num: 10,
      title: "Chương 10 — Cấu hình CORS",
      goal: "Hiểu CORS và preflight, áp chính sách bằng @CrossOrigin hoặc CorsConfigurer, và biết ai trả header.",
      projectMilestone: "order có CORS đúng cho client web",
      sessions: ["s24","s25"],
    },
    {
      id: "st11",
      num: 11,
      title: "Chương 11 — Method-level authorization",
      goal: "Bật method security, áp quy tắc pre/post authorization, và hiện thực permission riêng cho các method của order.",
      projectMilestone: "Method của order có phân quyền",
      sessions: ["s26","s27","s28"],
    },
    {
      id: "st12",
      num: 12,
      title: "Chương 12 — Method-level filtering",
      goal: "Lọc tham số và kết quả của method bằng pre/post filter, lọc trong Spring Data, và tự làm lại một tính năng lọc từ đầu.",
      projectMilestone: "Mỗi người chỉ thấy đơn của mình",
      sessions: ["s29","s30","s31"],
    },
    {
      id: "st13",
      num: 13,
      title: "Chương 13 — OAuth 2 và OpenID Connect",
      goal: "Nắm vai trò, token và grant type của OAuth 2, thêm OpenID Connect, thực hành bằng curl với một authorization server dựng sẵn và mổ JWT.",
      projectMilestone: "Hiểu luồng OAuth 2 trước khi dựng auth server",
      sessions: ["s32","s33","s34"],
    },
    {
      id: "st14",
      num: 14,
      title: "Chương 14 — Authorization server",
      goal: "Dựng module auth cấp JWT, chạy authorization code và client credentials, dùng opaque token với introspection, và thu hồi token.",
      projectMilestone: "Module auth cấp token cho shop",
      sessions: ["s35","s36","s37","s38"],
    },
    {
      id: "st15",
      num: 15,
      title: "Chương 15 — Resource server",
      goal: "Biến order và catalog thành resource server kiểm JWT và introspection, dùng claim tùy chỉnh và hiểu multitenant.",
      projectMilestone: "order và catalog là resource server",
      sessions: ["s39","s40","s41","s42"],
    },
    {
      id: "st16",
      num: 16,
      title: "Chương 16 — OAuth 2 client",
      goal: "Dùng OAuth 2 login, dựng gateway thành OAuth 2 client chuyển tiếp token, và gọi giữa các service.",
      projectMilestone: "gateway là OAuth 2 client, token đi tới order",
      sessions: ["s43","s44","s45","s46","s47"],
    },
    {
      id: "st17",
      num: 17,
      title: "Chương 17 — Bảo mật cho ứng dụng reactive",
      goal: "Thấy Spring Security khác gì trong ứng dụng reactive: quản lý user, authorization ở endpoint và method, và resource server reactive.",
      projectMilestone: "Một service reactive có bảo mật",
      sessions: ["s48","s49","s50"],
    },
    {
      id: "st18",
      num: 18,
      title: "Chương 18 — Test cấu hình bảo mật",
      goal: "Viết test bảo mật cho những gì đã dựng: mock user, user từ UserDetailsService, Authentication tùy chỉnh, method security, authentication, CSRF, CORS và reactive.",
      projectMilestone: "Bộ test bảo mật cho cả hệ",
      sessions: ["s51","s52","s53"],
    },
  ],
};
