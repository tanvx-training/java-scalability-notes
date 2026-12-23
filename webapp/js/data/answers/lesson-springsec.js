// Đáp án mẫu cho câu tự kiểm — track Đọc Spring Security in Action (ấn bản 2) (springsec).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "ss-w1-1": {
    a: "Spring Boot tự đăng ký một user mặc định tên `user`, kèm password là một UUID sinh ngẫu nhiên mỗi lần khởi động và được in ra console, nên không thể chép cứng nó vào script. Gọi `/hello` không kèm credential thì nhận **401 Unauthorized**, và không riêng gì `/hello`: mặc định mọi endpoint đều bị bảo vệ. Header `WWW-Authenticate` (dạng `Basic realm=...`) chỉ xuất hiện trong response 401 và báo cho client biết endpoint đòi HTTP Basic authentication trong realm nào, tức phải gửi lại request với header `Authorization: Basic` chứa `username:password` đã encode Base64, đúng thứ mà cờ `-u` của `curl` dựng giúp.",
    k: [
      "User mặc định tên `user`, password là UUID sinh lại mỗi lần khởi động và in ra console",
      "Không kèm credential thì nhận 401 Unauthorized; mặc định mọi endpoint đều bị chặn",
      "`WWW-Authenticate: Basic realm=...` báo client phải xác thực bằng HTTP Basic, chỉ có trong response 401",
    ],
  },
  "ss-w1-2": {
    a: "Component cần viết lại là `AuthenticationProvider`, vì đây là nơi hiện thực logic authentication; `AuthenticationManager` không tự xác thực gì mà chỉ chọn và gọi provider phù hợp. Provider mới kiểm mã một lần thay cho việc so khớp mật khẩu bằng `PasswordEncoder`, và vẫn có thể ủy quyền việc tìm user cho `UserDetailsService`. Sau khi xác thực thành công, authentication filter cất đối tượng `Authentication` vào **security context** (`SecurityContext`), nơi giữ nó cho tới khi request được xử lý xong. Controller lấy ra bằng `SecurityContextHolder.getContext().getAuthentication()`, hoặc gọn hơn là khai báo một tham số kiểu `Authentication` để Spring inject.",
    k: [
      "Viết `AuthenticationProvider` mới vì nó chứa logic authentication",
      "`AuthenticationManager` chỉ chọn và gọi provider, không tự xác thực",
      "`Authentication` được authentication filter cất vào `SecurityContext` cho tới hết request",
      "Controller đọc qua `SecurityContextHolder` hoặc tham số `Authentication` được inject",
    ],
  },
  "ss-w1-3": {
    a: "`InMemoryUserDetailsManager` hợp với ví dụ, demo hoặc proof of concept, khi chỉ cần có vài user để chạy thử mà không muốn tốn công hiện thực phần quản lý user. Nó không dành cho production vì credential chỉ nằm trong bộ nhớ của ứng dụng, không được lưu bền. Khi khai một bean `UserDetailsService` của riêng mình thì mật khẩu tự sinh không còn xuất hiện trên console, vì Spring Boot dùng bean đó thay cho hiện thực mặc định được autoconfigure, tức user `user` mặc định cũng biến mất. Kéo theo đó phải tự thêm user và tự khai một `PasswordEncoder` (cái mặc định chỉ đi kèm `UserDetailsService` mặc định), nếu không authentication thất bại với 401.",
    k: [
      "Chỉ hợp với ví dụ, demo, proof of concept",
      "Không dùng ở production vì credential chỉ nằm trong bộ nhớ, không được lưu bền",
      "Khai bean `UserDetailsService` riêng thì hết mật khẩu tự sinh vì bean autoconfigure mặc định bị thay thế",
      "Ghi đè `UserDetailsService` thì phải tự khai thêm `PasswordEncoder`",
    ],
  },
  "ss-w2-1": {
    a: "Cách gộp chỉ được ở chỗ có một class duy nhất cho user; sách đánh giá kết quả là một mớ hỗn độn vì class phải gánh hai trách nhiệm: annotation JPA, getter/setter trộn với các phương thức ghi đè của contract `UserDetails` (ví dụ `getAuthority()` trả `String` nằm cạnh `getAuthorities()` trả `Collection`), và càng rối khi entity có thêm quan hệ. Cách sách đề xuất là tách đôi: entity `User` chỉ lo persistence, còn class `SecurityUser` bọc entity đó làm adapter hiện thực `UserDetails`. Builder `User.withUsername(...)` dùng khi ứng dụng đơn giản, không cần hiện thực `UserDetails` tùy chỉnh: nó tạo nhanh một instance bất biến mà không phải khai thêm class, chỉ cần tối thiểu username (không rỗng) và password.",
    k: [
      "Gộp thì chỉ có một class, nhưng class đó gánh hai trách nhiệm: persistence và contract `UserDetails`",
      "Hại: code rối, khó đọc, khó bảo trì, nhất là khi entity có thêm quan hệ",
      "Sách khuyên tách: entity `User` thuần JPA và adapter `SecurityUser` hiện thực `UserDetails`",
      "Builder `User.withUsername(...)` dùng cho ứng dụng đơn giản, không cần class `UserDetails` riêng",
    ],
  },
  "ss-w2-2": {
    a: "Lợi thế của `JdbcUserDetailsManager` là nó kết nối tới database SQL trực tiếp qua JDBC, nên độc lập với mọi framework hay đặc tả truy cập dữ liệu khác và không khóa ứng dụng vào chúng; chỉ cần đưa cho nó một `DataSource`. Mặc định nó làm việc với hai bảng `users` (các cột username, password, enabled) và `authorities`, nhưng có thể ghi đè các câu truy vấn, ví dụ bằng `setUsersByUsernameQuery()` và `setAuthoritiesByUsernameQuery()`, để dùng schema riêng. Ba hiện thực `UserDetailsManager` có sẵn là `InMemoryUserDetailsManager`, `JdbcUserDetailsManager` và `LdapUserDetailsManager`.",
    k: [
      "Dùng trực tiếp JDBC nên không phụ thuộc, không khóa ứng dụng vào framework hay đặc tả khác",
      "Bảng mặc định `users` và `authorities`, đổi được bằng cách ghi đè các câu truy vấn",
      "Ba hiện thực có sẵn: `InMemoryUserDetailsManager`, `JdbcUserDetailsManager`, `LdapUserDetailsManager`",
    ],
  },
  "ss-w2-3": {
    a: "`DelegatingPasswordEncoder` nhìn vào **prefix** đứng đầu giá trị hash, là key của thuật toán đặt trong ngoặc nhọn như `{bcrypt}` hay `{noop}`, rồi tra key đó trong map các `PasswordEncoder` để ủy quyền cho đúng hiện thực; hash không có prefix thì dùng encoder mặc định, tức tham số đầu tiên của constructor. Để chuyển dần sang `bcrypt`, khai một `DelegatingPasswordEncoder` có cả encoder cũ lẫn `BCryptPasswordEncoder` trong map và đặt `bcrypt` làm mặc định. Hash cũ trong database được gắn prefix của thuật toán cũ nên vẫn so khớp được bằng encoder cũ, còn mọi mật khẩu encode mới đều ra `{bcrypt}`, nhờ vậy không ai phải đặt lại mật khẩu. Đổi thẳng encoder mà không qua lớp ủy quyền này thì toàn bộ hash cũ lập tức không khớp nữa.",
    k: [
      "Nhận biết qua prefix trong ngoặc nhọn ở đầu hash, ví dụ `{bcrypt}`, `{noop}`",
      "Prefix là key tra trong map encoder; không có prefix thì dùng encoder mặc định",
      "Khai `DelegatingPasswordEncoder` có cả encoder cũ và `bcrypt`, đặt `bcrypt` làm mặc định cho mật khẩu mới",
      "Hash cũ mang prefix thuật toán cũ nên vẫn so khớp được, không cần đặt lại mật khẩu",
    ],
  },
  "ss-w2-4": {
    a: "Hai contract khác nhau ở kiểu key trả về. `StringKeyGenerator` chỉ có một phương thức `generateKey()` trả key dạng chuỗi (bản tạo bằng `KeyGenerators.string()` sinh key 8 byte rồi encode thành chuỗi hex), thường dùng làm salt. `BytesKeyGenerator` trả key dạng `byte[]` và có thêm `getKeyLength()` cho biết độ dài key tính theo byte; mặc định là 8 byte, đổi được bằng `KeyGenerators.secureRandom(16)`, còn `KeyGenerators.shared(length)` trả cùng một key cho mọi lần gọi. Với encryptor cũng tương tự: `TextEncryptor` nhận chuỗi và trả chuỗi ở cả `encrypt()` lẫn `decrypt()`, trong khi `BytesEncryptor` tổng quát hơn, nhận mảng byte và trả mảng byte.",
    k: [
      "`StringKeyGenerator` trả key dạng chuỗi (hex), thường dùng làm salt",
      "`BytesKeyGenerator` trả `byte[]` và có thêm `getKeyLength()`; mặc định key dài 8 byte",
      "`TextEncryptor`: vào chuỗi, ra chuỗi; `BytesEncryptor`: vào mảng byte, ra mảng byte",
    ],
  },
  "ss-w3-1": {
    a: "Filter đặt sau `BasicAuthenticationFilter` chỉ chạy với những request đã vượt qua authentication, nên trong đó có thể coi request là đã xác thực thành công và đọc được kết quả xác thực (user hiện tại trong security context), ví dụ để ghi log hay báo cho hệ thống khác. Filter đặt trước thì chưa có thông tin đó: nó chỉ thấy request thô, hợp với việc kiểm tra và từ chối sớm (như bắt buộc có header `Request-Id`) trước khi tốn tài nguyên cho authentication. Thêm filter **tại vị trí của** một filter khác không thay thế filter cũ: Spring Security không giả định mỗi vị trí chỉ có một filter, hai filter cùng vị trí sẽ cùng tồn tại và thứ tự chạy giữa chúng là không xác định. Muốn thay thật thì phải tự đảm bảo filter cũ không được thêm vào chuỗi.",
    k: [
      "Đặt sau: request đã qua authentication nên đọc được kết quả xác thực (user trong security context)",
      "Đặt trước: chưa có thông tin xác thực, hợp để kiểm tra và từ chối request sớm",
      "Tại vị trí của không có nghĩa là thay thế; filter cũ vẫn còn nếu nó đã được cấu hình",
      "Nhiều filter cùng một vị trí thì thứ tự thực thi không xác định",
    ],
  },
  "ss-w3-2": {
    a: "Với Spring Security 6 ở cấu hình mặc định, danh sách filter in ra lúc khởi động mở đầu bằng `DisableEncodeUrlFilter` và kết thúc bằng `AuthorizationFilter`: authorization nằm cuối vì phải chạy sau khi các filter authentication như `BasicAuthenticationFilter` đã xong. Danh sách dài hay ngắn tùy cấu hình, vì mỗi lời gọi như `httpBasic()` thêm filter tương ứng vào chuỗi. `OncePerRequestFilter` đáng dùng vì framework không đảm bảo một filter chỉ được gọi một lần cho mỗi request, còn lớp này bảo đảm logic trong `doFilterInternal()` chạy đúng một lần. Nó còn ép kiểu sẵn sang `HttpServletRequest` và `HttpServletResponse`, cho phép bỏ qua filter với một số request qua `shouldNotFilter()`. Nếu không cần những tính năng đó thì sách khuyên hiện thực thẳng interface `Filter` cho đơn giản.",
    k: [
      "Đầu chuỗi là `DisableEncodeUrlFilter`, cuối chuỗi là `AuthorizationFilter` (Spring Security 6 mặc định)",
      "Framework không đảm bảo filter chỉ chạy một lần mỗi request; `OncePerRequestFilter` bảo đảm điều đó",
      "Ghi đè `doFilterInternal()`, nhận sẵn `HttpServletRequest` và `HttpServletResponse`",
      "Có `shouldNotFilter()` để bỏ qua filter với một số request",
    ],
  },
  "ss-w3-3": {
    a: "Khi `supports()` trả `false` cho kiểu `Authentication` đó, `AuthenticationManager` bỏ qua provider này và hỏi các provider khác; nếu không provider nào nhận kiểu đó thì kết quả là một `AuthenticationException` và client nhận 401 Unauthorized. Khi authentication thất bại, tức provider hiểu request nhưng xác định là sai (không tìm thấy user, mật khẩu không khớp), phải ném `AuthenticationException`, ví dụ `BadCredentialsException`; tiến trình dừng và response là 401. Trả `null` mang nghĩa khác: provider này không hỗ trợ hoặc không tự quyết được object đó dù `supports()` trả `true`, nên manager còn cơ hội chuyển cho provider khác. Còn khi thành công thì trả về một `Authentication` có `isAuthenticated()` là `true` và đã bỏ mật khẩu.",
    k: [
      "`supports()` trả `false`: manager bỏ qua provider này, thử provider khác; không ai nhận thì thành 401",
      "Xác thực thất bại thì ném `AuthenticationException` (ví dụ `BadCredentialsException`), kết thúc bằng 401",
      "Trả `null` nghĩa là provider không xử lý được object này, nhường cho provider khác quyết định",
    ],
  },
  "ss-w3-4": {
    a: "`MODE_THREADLOCAL` (mặc định) cho mỗi thread một security context riêng, nên mỗi request chỉ thấy context của chính nó và thread mới sinh ra không được sao chép gì. `MODE_INHERITABLETHREADLOCAL` giống vậy nhưng context được sao chép sang thread mới của phương thức `@Async`; điều này chỉ đúng với thread do framework tạo, còn thread tự tạo bằng code vẫn rỗng và cần `DelegatingSecurityContextRunnable`, `DelegatingSecurityContextCallable` hoặc `DelegatingSecurityContextExecutorService`. `MODE_GLOBAL` cho mọi thread dùng chung một context, chỉ hợp với ứng dụng standalone và phải tự lo race condition. Dùng chung `formLogin()` và `httpBasic()` là được; khi đó request không kèm credential từ trình duyệt bị chuyển hướng (302) tới trang đăng nhập, còn client như `curl` nhận 401 Unauthorized.",
    k: [
      "`MODE_THREADLOCAL`: mỗi thread một context riêng, là chế độ mặc định",
      "`MODE_INHERITABLETHREADLOCAL`: sao chép context sang thread `@Async` do framework tạo, không áp dụng cho thread tự tạo",
      "`MODE_GLOBAL`: mọi thread chung một context, dành cho ứng dụng standalone",
      "Dùng chung `formLogin()` và `httpBasic()` được; thiếu credential thì trình duyệt bị chuyển tới trang login, client khác nhận 401",
    ],
  },
  "ss-w4-1": {
    a: "Hai cách viết tương đương. Bên dưới, role cũng chỉ là một `GrantedAuthority` có tên mang prefix `ROLE_`; `hasRole(\"ADMIN\")` tự thêm prefix đó khi kiểm tra nên thực chất tìm authority `ROLE_ADMIN`, đúng thứ mà `hasAuthority(\"ROLE_ADMIN\")` tìm. Quy tắc cần nhớ là prefix chỉ viết ra khi khai báo role bằng `authorities()`; còn với `roles()` và `hasRole()` thì chỉ ghi tên `ADMIN`, không kèm prefix. Role là phù hiệu thô gom một nhóm hành động, hợp khi ứng dụng luôn cấp cùng một nhóm quyền cho từng loại user, như READER hay ADMIN. Nên mô hình bằng authority mịn (`read`, `write`, `delete`) khi cần hạn chế theo từng hành động và các user có những tổ hợp quyền khác nhau không gom gọn được thành vài role.",
    k: [
      "Tương đương: role là `GrantedAuthority` có prefix `ROLE_`, `hasRole()` tự thêm prefix khi kiểm tra",
      "Prefix `ROLE_` chỉ ghi khi khai báo bằng `authorities()`; với `roles()` và `hasRole()` thì bỏ prefix",
      "Role thô, gom nhóm quyền cố định; authority mịn dùng khi cần hạn chế theo từng hành động riêng lẻ",
    ],
  },
  "ss-w4-2": {
    a: "Nhận **401 Unauthorized**. `permitAll()` chỉ là quy tắc authorization, mà authentication filter luôn chạy trước authorization filter: request có kèm credential thì Spring Security vẫn đánh giá chúng, credential sai làm authentication thất bại và request bị trả về ngay, không bao giờ tới được quy tắc `permitAll()`. Nếu gọi endpoint đó mà không kèm credential nào thì không có bước authentication và request được cho qua. 401 nghĩa là authentication thất bại, tức thiếu hoặc sai credential nên server chưa biết người gọi là ai; 403 Forbidden nghĩa là server đã định danh được người gọi nhưng người đó không đủ đặc quyền cho lời gọi này, tức thất bại ở authorization.",
    k: [
      "Nhận 401 vì authentication chạy trước authorization, credential sai thì dừng trước khi tới `permitAll()`",
      "Không kèm credential thì endpoint `permitAll()` vẫn gọi được",
      "401: authentication thất bại (thiếu hoặc sai credential)",
      "403: đã biết người gọi là ai nhưng không đủ quyền (authorization thất bại)",
    ],
  },
  "ss-w4-3": {
    a: "Dùng dạng `requestMatchers(HttpMethod method, String... patterns)` để gắn quy tắc theo cả method lẫn path: `requestMatchers(HttpMethod.GET, \"/product\").authenticated()` rồi `requestMatchers(HttpMethod.DELETE, \"/product\").hasRole(\"ADMIN\")`. Nếu chỉ viết `requestMatchers(\"/product\")` thì quy tắc áp cho mọi HTTP method của path đó. Các quy tắc phải xếp từ cụ thể tới tổng quát vì quy tắc khớp đầu tiên thắng, nên `anyRequest()` luôn nằm cuối. Theo sách, nếu không có dòng `anyRequest()` nào thì request không khớp quy tắc nào mặc định vẫn truy cập được bởi bất kỳ ai, kể cả chưa authentication (với `authorizeHttpRequests` của Spring Security 6 thực tế, request như vậy lại bị từ chối). Vì hành vi ngầm này dễ gây nhầm nên luôn kết thúc bằng một dòng tường minh như `anyRequest().authenticated()` hoặc `anyRequest().denyAll()`.",
    k: [
      "Dùng `requestMatchers(HttpMethod.GET, path).authenticated()` và `requestMatchers(HttpMethod.DELETE, path).hasRole(...)`",
      "Matcher chỉ có path thì áp cho mọi HTTP method",
      "Theo sách, request không khớp quy tắc nào được truy cập tự do (Spring Security 6 thực tế từ chối)",
      "Nên khép cấu hình bằng `anyRequest()` tường minh, đặt cuối vì quy tắc khớp đầu tiên thắng",
    ],
  },
  "ss-w4-4": {
    a: "Ví dụ của sách: endpoint `/video/{country}/{language}` chỉ đòi authentication với một số quốc gia và ngôn ngữ nhất định, còn lại đòi authority `premium`. Điều kiện trên giá trị của hai path variable như vậy, hay yêu cầu kiểu từ chối mọi path chứa một ký tự cụ thể, vượt quá khả năng của path expression và phải viết bằng regex, chẳng hạn `.*/(us|uk|ca)+/(en|fr).*` đặt trong một `RegexRequestMatcher`. Cái giá là regex khó đọc và dễ dài, nên chỉ dùng khi không còn cách nào khác. Để kiểm chứng, thử biểu thức trong một công cụ như regexr.com, rồi gọi endpoint với cả path phải khớp lẫn path không được khớp cho từng loại user và đối chiếu status, ví dụ user thường gọi `/video/us/en` được 200 còn `/video/fr/fr` nhận 403; tốt nhất là đưa các ca này thành test tự động.",
    k: [
      "Ví dụ: quy tắc phụ thuộc giá trị của hai path variable (`/video/{country}/{language}`) hoặc path chứa ký tự cụ thể",
      "Regex khó đọc nên là lựa chọn cuối cùng, chỉ dùng khi path expression không giải quyết được",
      "Kiểm chứng bằng cách thử cả path khớp và path không khớp với từng loại user, đối chiếu 200 và 403",
    ],
  },
  "ss-w5-1": {
    a: "Tấn công CSRF lợi dụng việc user đã đăng nhập: trang giả mạo khiến trình duyệt gửi request tới ứng dụng thay mặt user, nên thứ kẻ tấn công nhắm tới là một hành động có hậu quả như thêm, sửa, xóa dữ liệu. Theo quy ước, `GET`, `HEAD`, `TRACE` và `OPTIONS` không biến đổi dữ liệu nên ép user gửi chúng không đem lại gì cho kẻ tấn công, và Spring Security cho các method này đi qua mà không đòi token. Điểm vào của logic bảo vệ là một HTTP filter trong filter chain, `CsrfFilter`: với mọi method khác nó đòi request mang CSRF token trong header, thiếu hoặc sai thì trả 403 Forbidden. Filter này dùng `CsrfTokenRepository` để sinh, lưu và nạp token, mặc định lưu trong HTTP session.",
    k: [
      "Kẻ tấn công mượn phiên đăng nhập để thực hiện hành động thay đổi dữ liệu thay mặt user",
      "`GET`, `HEAD`, `TRACE`, `OPTIONS` theo quy ước không biến đổi dữ liệu nên không bị đòi token",
      "Điểm vào là `CsrfFilter` trong filter chain; thiếu hoặc sai token thì trả 403",
      "`CsrfFilter` dùng `CsrfTokenRepository` để quản lý token, mặc định lưu trong HTTP session",
    ],
  },
  "ss-w5-2": {
    a: "Vì SPA dùng cookie session nên trình duyệt tự đính kèm thông tin xác thực, tức vẫn phải giữ bảo vệ CSRF; thứ cần thay là `CsrfTokenRepository`, contract quyết định token được tạo, lưu và nạp thế nào, để token nằm ở nơi hợp với kiến trúc (ví dụ database dùng chung cho mọi instance thay vì HTTP session mặc định). Hai contract còn lại thường dùng hiện thực có sẵn: `DefaultCsrfToken` cho `CsrfToken` và `CsrfTokenRequestAttributeHandler` cho `CsrfTokenRequestHandler`, cắm vào bằng `csrfTokenRepository()` và `csrfTokenRequestHandler()` của `CsrfConfigurer`. Token được sinh ra ở request `GET` (lúc trang được nạp) và đặt lên request dưới thuộc tính `_csrf`; nó được kiểm ở mọi request biến đổi dữ liệu sau đó (`POST`, `PUT`, `DELETE`), khi `CsrfFilter` so giá trị trong header `X-CSRF-TOKEN` với token đã lưu và trả 403 nếu thiếu hoặc sai.",
    k: [
      "Vẫn phải bật CSRF vì cookie session được trình duyệt tự gửi kèm",
      "Thay `CsrfTokenRepository` để đổi nơi và cách tạo, lưu, nạp token",
      "Token sinh ở request `GET`, gắn vào thuộc tính request `_csrf`",
      "Token được kiểm ở các request biến đổi dữ liệu (`POST`, `PUT`, `DELETE`) qua header `X-CSRF-TOKEN`",
    ],
  },
  "ss-w5-3": {
    a: "`@CrossOrigin` đặt ngay trên từng endpoint thì minh bạch tại chỗ, nhưng dài dòng, phải lặp lại nhiều lần và dễ bị quên trên endpoint mới, khiến khó nắm được chính sách chung của hệ thống. Cấu hình tập trung bằng `cors()` của `HttpSecurity` gom mọi thứ về một nơi: một `CorsConfigurationSource` trả về `CorsConfiguration` nêu origin, method và header được phép (phải khai ít nhất origin và method, vì mặc định không method nào được cho phép). Preflight là request `OPTIONS` do trình duyệt tự gửi trước request cross-origin thật để hỏi server có cho phép không; nếu preflight thất bại thì request gốc không được gửi. Theo sách, trình duyệt bỏ qua preflight với request đơn giản, tức method `GET`, `POST` hoặc `OPTIONS` và chỉ có vài header cơ bản (chuẩn Fetch quy định là `GET`, `HEAD`, `POST`). CORS là quy ước của trình duyệt để nới lỏng có kiểm soát, không phải lớp bảo vệ phía server.",
    k: [
      "`@CrossOrigin` rải rác thì lặp code và dễ quên trên endpoint mới",
      "`cors()` với `CorsConfigurationSource` gom chính sách về một nơi; phải khai cả origin lẫn method",
      "Preflight là request `OPTIONS` trình duyệt tự gửi trước request cross-origin không thuộc loại đơn giản",
      "Preflight thất bại thì trình duyệt không gửi request gốc",
    ],
  },
  "ss-w6-1": {
    a: "Tham số của method được tham chiếu bằng dấu `#` kèm tên tham số, ví dụ `@PreAuthorize(\"#name == authentication.principal.username\")` chỉ cho gọi khi tham số `name` trùng username của user hiện tại; object `authentication` có sẵn trong biểu thức SpEL. Method security hoạt động nhờ một Spring aspect được bật bằng `@EnableMethodSecurity`: aspect chặn lời gọi đi vào bean, đánh giá quy tắc rồi mới quyết định có chuyển tiếp tới method hay không. Aspect chỉ chặn được lời gọi đi qua proxy của bean, còn lời gọi nội bộ kiểu `this.method()` trong cùng class đi thẳng tới object thật, không qua proxy, nên quy tắc bị bỏ qua mà không có lỗi nào báo. Muốn quy tắc có hiệu lực thì lời gọi phải đến từ một bean khác, chẳng hạn tách method được bảo vệ sang bean riêng.",
    k: [
      "Tham chiếu tham số bằng `#` kèm tên tham số, ví dụ `#name == authentication.principal.username`",
      "Method security là một aspect (Spring AOP) chặn lời gọi, bật bằng `@EnableMethodSecurity`",
      "Lời gọi nội bộ `this.method()` không đi qua proxy nên aspect không chặn, quy tắc bị bỏ qua im lặng",
    ],
  },
  "ss-w6-2": {
    a: "Giá trị trả về được tham chiếu bằng `returnObject`, ví dụ `@PostAuthorize(\"returnObject.roles.contains('reader')\")`, hoặc truyền vào `hasPermission(returnObject, 'ROLE_admin')` để đẩy logic phức tạp sang một `PermissionEvaluator`. Vì quy tắc chỉ được kiểm sau khi method đã chạy xong (aspect ném exception thay vì trả kết quả), `@PostAuthorize` chỉ an toàn với method chỉ đọc; tác dụng phụ như ghi database thì đã xảy ra rồi. Về `@Secured` và `@RolesAllowed` (JSR 250), sách coi đây là các annotation cũ được hỗ trợ để tương thích, bật bằng thuộc tính `securedEnabled` và `jsr250Enabled` của `@EnableMethodSecurity`. Chúng chỉ nêu được role hoặc authority cần có nên kém mạnh hơn `@PreAuthorize` và `@PostAuthorize`, và khả năng gặp chúng trong dự án thực tế là thấp.",
    k: [
      "Dùng `returnObject` để tham chiếu giá trị method trả về",
      "`@PostAuthorize` kiểm sau khi method đã chạy, nên chỉ hợp với method không có tác dụng phụ",
      "`@Secured` và `@RolesAllowed` kém mạnh hơn, hiếm gặp, chỉ nêu role hoặc authority",
      "Bật bằng `securedEnabled` và `jsr250Enabled` của `@EnableMethodSecurity`",
    ],
  },
  "ss-w6-3": {
    a: "Cả hai annotation đều dùng tên `filterObject` trong biểu thức SpEL: với `@PreFilter` nó là từng phần tử của collection hoặc array truyền vào làm tham số, với `@PostFilter` là từng phần tử của collection hoặc array trả về, ví dụ `filterObject.owner == authentication.name`. `@PreFilter` hợp lý khi một use case được gọi từ nhiều nơi nhưng luôn chỉ được xử lý dữ liệu của user đang đăng nhập, như method `sellProducts()` chỉ được bán sản phẩm do chính user sở hữu: quy tắc nằm ngay trên method nên không phụ thuộc người gọi có lọc đúng hay không, và logic authorization tách khỏi business logic, dễ đọc và bảo trì hơn. Cần nhớ aspect sửa chính collection được truyền vào, nên collection đó không được bất biến (truyền `List.of()` sẽ ném exception), và tham số không phải collection hay array thì không lọc được.",
    k: [
      "Phần tử được tham chiếu bằng `filterObject` ở cả `@PreFilter` lẫn `@PostFilter`",
      "`@PreFilter` hợp khi use case gọi từ nhiều nơi nhưng chỉ được xử lý phần tử thuộc về user hiện tại",
      "Lợi ích: tách quy tắc authorization khỏi business logic, không phụ thuộc người gọi",
      "Tham số phải là collection hoặc array và không được bất biến",
    ],
  },
  "ss-w7-1": {
    a: "Opaque token không mang dữ liệu nào, nên mỗi khi nhận request resource server phải gọi **token introspection** tới authorization server để hỏi token có hợp lệ không và lấy chi tiết về user, client nhằm áp quy tắc authorization. Cái giá là thêm một lời gọi mạng cho mỗi request, ảnh hưởng tới hiệu năng và khiến resource server phụ thuộc vào authorization server. Non-opaque token (thường là JWT) tự chứa các chi tiết đó cùng chữ ký, nên resource server tự kiểm chứng mà không cần introspection. Đổi lại, dữ liệu trong token chỉ được ký chứ không được mã hoá: ai lấy được token cũng đọc được, nên không nên nhét nhiều dữ liệu hay dữ liệu nhạy cảm; và token đã cấp không thu hồi được nếu không quay lại dùng introspection. Sách khuyên cân nhắc non-opaque trước, chỉ dùng opaque khi dữ liệu quá lớn hoặc quá nhạy cảm.",
    k: [
      "Opaque: mỗi request resource server phải gọi introspection tới authorization server",
      "Giá của opaque: thêm lời gọi mạng mỗi request, ảnh hưởng hiệu năng",
      "Non-opaque (JWT): tự kiểm chứng bằng chữ ký, không cần introspection",
      "Giá của non-opaque: dữ liệu chỉ được ký, ai cầm token cũng đọc được; khó thu hồi",
    ],
  },
  "ss-w7-2": {
    a: "PKCE chặn kịch bản kẻ xấu lấy được authorization code (hoặc đánh cắp được credential của client) rồi tự đem đi đổi lấy access token. Client sinh một giá trị ngẫu nhiên gọi là **verifier**, băm nó thành **challenge**, gửi challenge ở bước đưa user đi đăng nhập và chỉ gửi verifier ở bước đổi code lấy token; authorization server chỉ cấp token khi verifier khớp với challenge đã giữ. Kẻ chặn bắt không có verifier vì trước đó nó chưa từng đi qua đường truyền, và cũng không suy ngược được từ challenge vì hàm hash là một chiều. OpenID Connect là một giao thức xây trên đặc tả OAuth 2 và thu hẹp bớt sự tự do của nó: quy định các giá trị scope cụ thể như `openid`, `profile`, và thêm một token nữa là **ID token** mang chi tiết danh tính của user và client. Trong ngữ cảnh OIDC, authorization server thường được gọi là identity provider (IdP) và grant type gọi là flow.",
    k: [
      "PKCE chống việc kẻ xấu có authorization code hoặc credential của client đem đổi lấy access token",
      "Client gửi challenge = hash(verifier) lúc đăng nhập, gửi verifier lúc đổi code lấy token",
      "OIDC thêm ID token chứa thông tin danh tính của user và client",
      "OIDC quy định scope cụ thể như `openid`, `profile`; là giao thức xây trên OAuth 2",
    ],
  },
  "ss-w8-1": {
    a: "Authorization server cần `UserDetailsService` (cùng `PasswordEncoder`) để xác thực **user**, tức người đăng nhập trong luồng authorization code, y như mọi ứng dụng Spring Security khác. `RegisteredClientRepository` thì quản lý **client**, tức các ứng dụng được phép xin token: mỗi `RegisteredClient` mô tả client ID, client secret, client authentication method, grant type, redirect URI và scope. Hai contract đối xứng nhau: `RegisteredClient` với client cũng như `UserDetails` với user, `RegisteredClientRepository` cũng như `UserDetailsService`. Resource server lấy public key từ key-set endpoint do authorization server expose, địa chỉ nằm ở trường `jwks_uri` của cấu hình `/.well-known/openid-configuration` (mặc định là `/oauth2/jwks`). Phía authorization server, `JWKSource` giữ cặp khóa: private key dùng để ký token, phần public được công bố qua endpoint này.",
    k: [
      "`UserDetailsService` để xác thực user đăng nhập ở authorization server",
      "`RegisteredClientRepository` quản lý client: ID, secret, grant type, redirect URI, scope",
      "Resource server lấy public key từ key-set endpoint (`jwks_uri`, mặc định `/oauth2/jwks`)",
      "`JWKSource` giữ cặp khóa; private key ký token, public key để kiểm chứng",
    ],
  },
  "ss-w8-2": {
    a: "Ngoài cờ `active` cho biết token còn hiệu lực hay không, response của introspection với token hợp lệ còn chứa mọi chi tiết authorization server biết về token: `sub`, `aud`, `scope`, `iss`, `client_id`, `token_type`, mã `jti` và các mốc thời gian `iat`, `nbf`, `exp`; resource server dùng chúng để áp quy tắc authorization. Với token không tồn tại, hết hạn hoặc đã bị thu hồi, response chỉ còn `active` bằng `false`. Introspection endpoint đòi người gọi authentication bằng client credential qua HTTP Basic, và khi gọi nó resource server đóng vai một client của authorization server, nên phải được đăng ký trong `RegisteredClientRepository` với client ID và secret riêng. Khi bật revocation, resource server phải introspect ở mọi lời gọi, kể cả với JWT, vì chữ ký của token đã thu hồi vẫn hợp lệ và chỉ authorization server biết nó đã bị vô hiệu.",
    k: [
      "Trả `active` kèm chi tiết token: `sub`, `aud`, `scope`, `iss`, `exp`, `iat`, `client_id`, `token_type`",
      "Token không tồn tại, hết hạn hoặc bị thu hồi thì chỉ trả `active` là `false`",
      "Introspection endpoint yêu cầu authentication; resource server lúc đó là một client của authorization server",
      "Resource server phải được đăng ký client ID và secret riêng ở authorization server",
    ],
  },
  "ss-w8-3": {
    a: "Với `jwt()`, resource server cấu hình **public key set URI** bằng `jwkSetUri()`: đó là URI authorization server expose để resource server tải phần public của cặp khóa và tự kiểm chứng chữ ký của JWT. Với `opaqueToken()`, nó cấu hình **introspection URI** bằng `introspectionUri()`, kèm client ID và secret của chính resource server qua `introspectionClientCredentials()`, vì mỗi token phải được gửi tới authorization server để hỏi tính hợp lệ; cách này cũng bắt buộc khi muốn thu hồi được token. Để chọn cách authentication theo từng tenant, cắm một **authentication manager resolver** (`AuthenticationManagerResolver`) bằng `authenticationManagerResolver()`: nó quyết định mỗi request được ủy quyền cho authentication manager nào. Nếu mọi authorization server đều dùng JWT thì dùng luôn `JwtIssuerAuthenticationManagerResolver` có sẵn, khởi tạo với danh sách địa chỉ issuer.",
    k: [
      "`jwt()`: cấu hình public key set URI bằng `jwkSetUri()` để kiểm chứng chữ ký",
      "`opaqueToken()`: cấu hình introspection URI kèm client credential của resource server",
      "Multitenancy: dùng `AuthenticationManagerResolver` để chọn authentication manager theo request",
      "Có sẵn `JwtIssuerAuthenticationManagerResolver` khi mọi authorization server đều dùng JWT",
    ],
  },
  "ss-w8-4": {
    a: "Ba URI phải khai tường minh là **authorization URI** (nơi chuyển hướng user tới đăng nhập), **token URI** (nơi lấy access token) và **key set URI** (nơi lấy public key để kiểm chứng token). Với các nhà cung cấp phổ biến như GitHub, Google, Facebook, Okta, Spring Security đã biết sẵn những chi tiết này nên chỉ cần khai client credential. Trong luồng service gọi service, client manager (`OAuth2AuthorizedClientManager`) là component kết nối tới authorization server và thực thi đúng grant type, thường là client credentials, để lấy access token. Nhờ đó phần còn lại của ứng dụng, lý tưởng là một tầng proxy gọi sang service khác, chỉ việc xin token từ client manager rồi gắn vào request, không phải tự viết logic lấy token. Dù đăng nhập qua hệ thống ngoài, chi tiết user vẫn nằm trong security context nên authorization cấu hình như thường lệ.",
    k: [
      "Ba URI: authorization URI, token URI, key set URI",
      "Nhà cung cấp phổ biến (GitHub, Google, Facebook, Okta) chỉ cần khai client credential",
      "Client manager (`OAuth2AuthorizedClientManager`) thực thi grant type và lấy access token từ authorization server",
      "Tầng proxy dùng client manager để có token gắn vào request gửi sang service khác",
    ],
  },
  "ss-w9-1": {
    a: "Bên reactive, `authorizeHttpRequests()` tương ứng với `authorizeExchange()`; kéo theo đó `requestMatchers()` thành `pathMatchers()` và `anyRequest()` thành `anyExchange()`, vì trong thuật ngữ reactive hai component trao đổi (exchange) dữ liệu chứ không gửi một request nguyên khối. Bean cấu hình là `SecurityWebFilterChain` thay cho `SecurityFilterChain`, và nó được tạo bằng builder `ServerHttpSecurity` mà Spring inject vào tham số của method, kết thúc bằng `build()`. Các method còn lại như `httpBasic()`, `formLogin()`, `csrf()`, `cors()` giữ nguyên tên. Việc quản lý user dùng `ReactiveUserDetailsService`, và muốn lấy user hiện tại phải dùng `ReactiveSecurityContextHolder` (trả về một `Mono<SecurityContext>`) chứ không dùng `SecurityContextHolder` dựa trên `ThreadLocal`.",
    k: [
      "`authorizeHttpRequests()` tương ứng với `authorizeExchange()`",
      "`requestMatchers()` thành `pathMatchers()`, `anyRequest()` thành `anyExchange()`",
      "`SecurityWebFilterChain` được tạo bằng builder `ServerHttpSecurity`",
    ],
  },
  "ss-w9-2": {
    a: "Khác ở lớp vỏ cấu hình: bean là `SecurityWebFilterChain` thay cho `SecurityFilterChain`, builder được inject là `ServerHttpSecurity` thay cho `HttpSecurity`, quy tắc authorization viết bằng `authorizeExchange()` và `anyExchange()` thay cho `authorizeHttpRequests()` và `anyRequest()`, và project dùng `spring-boot-starter-webflux` (nếu có cả `spring-boot-starter-web` thì ứng dụng chạy theo stack servlet và cấu hình reactive không có tác dụng). Phần OAuth 2 thì không đổi tên: vẫn gọi `oauth2ResourceServer()`, chọn loại token bằng `jwt()` và khai public key set URI bằng `jwkSetUri()`. Khái niệm cũng giữ nguyên: resource server tải public key từ URI mà authorization server expose để kiểm chứng chữ ký của JWT, client vẫn gửi token trong header `Authorization: Bearer`, và các quy tắc authorization được áp sau khi token đã được kiểm chứng.",
    k: [
      "Đổi: `SecurityWebFilterChain`, `ServerHttpSecurity`, `authorizeExchange()`, `anyExchange()`",
      "Giữ nguyên tên: `oauth2ResourceServer()`, `jwt()`, `jwkSetUri()`",
      "Khái niệm không đổi: kiểm chứng chữ ký JWT bằng public key lấy từ key set URI của authorization server",
    ],
  },
  "ss-w9-3": {
    a: "`MockMvc` dùng để test endpoint của app non-reactive (stack servlet); app reactive không dùng được `MockMvc` mà dùng `WebTestClient`, bật bằng `@AutoConfigureWebTestClient`, còn `@WithMockUser` hoạt động như nhau ở cả hai. Ba bước để có `Authentication` tùy chỉnh: một, viết annotation riêng để đặt trên test (ví dụ `@WithCustomUser`), nhớ `@Retention(RetentionPolicy.RUNTIME)`; hai, viết class hiện thực `WithSecurityContextFactory`, trong `createSecurityContext()` dựng `SecurityContext` giả chứa object `Authentication` thuộc kiểu mong muốn; ba, nối annotation với factory bằng `@WithSecurityContext(factory = ...)`. Cách này, cũng như `@WithMockUser` và `@WithUserDetails`, bỏ qua bước authentication nên chỉ dùng để test authorization trở về sau; luồng authentication thật phải có test riêng, với số lượng ít hơn.",
    k: [
      "`MockMvc` cho app non-reactive (servlet), `WebTestClient` cho app reactive",
      "Bước 1: viết annotation tùy chỉnh cho test, retention là runtime",
      "Bước 2: hiện thực `WithSecurityContextFactory`, `createSecurityContext()` trả `SecurityContext` giả",
      "Bước 3: liên kết annotation với factory bằng `@WithSecurityContext`",
    ],
  },
};
