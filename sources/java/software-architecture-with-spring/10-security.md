# Chương 10. Security

Chương này tập trung vào những thực hành security thiết yếu trong phát triển phần mềm, nhấn mạnh tầm quan trọng của việc tích hợp security ngay từ khi hình thành ý tưởng. Chương khám phá các nguyên tắc như encryption, authentication và authorization, cùng những kỹ thuật bảo vệ dữ liệu at rest (khi lưu trữ) và in transit (khi truyền). Chương cũng làm rõ các mối đe dọa phổ biến như tấn công denial-of-service (DoS), input injection, output encoding, cross-site request forgery (CSRF) và cross-site scripting (XSS), đồng thời bàn về các cơ chế phòng thủ để tránh chúng.

Chương này cũng giới thiệu các security framework, gồm Zero Trust Architecture (ZTA), threat modeling và Open Worldwide Application Security Project (OWASP).

Ngoài ra, chương còn bàn sâu về Open Authorization 2.0 (OAuth2) và OpenID Connect (OIDC) để bảo vệ authentication và authorization cho người dùng, kèm một phần hiện thực thực tế dùng Spring Authorization Server.

Chương này đề cập các nội dung sau:

- Điểm lại các chủ đề security then chốt
- Tìm hiểu OAuth2 và OIDC
- Hiện thực OAuth2 với Spring Authorization

Đến cuối chương, bạn đọc sẽ có thể hiện thực các biện pháp security vững chắc trong ứng dụng, phòng thủ trước các mối đe dọa hiện đại, và quản lý authentication cũng như authorization của người dùng bằng các giao thức chuẩn ngành với OAuth2 và OIDC. Kiến thức này sẽ trang bị cho lập trình viên khả năng thiết kế và hiện thực những ứng dụng vững chắc và an toàn.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch10**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Điểm lại các chủ đề security then chốt

Security trong phát triển phần mềm không nên là chuyện nghĩ đến sau cùng, mà phải là một khía cạnh nền tảng được tích hợp ngay từ đầu dự án. Đưa security vào dự án từ khi hình thành ý tưởng bảo đảm hệ thống được thiết kế với các cơ chế bảo vệ vững chắc, tạo nền móng tốt để bảo vệ dữ liệu, duy trì tính toàn vẹn của hệ thống và giảm thiểu rủi ro. Khi security được coi là thành phần cốt lõi của software development life cycle (SDLC), việc quản lý nó trở nên đơn giản hơn đáng kể, giảm khả năng xảy ra và tác động của các lỗ hổng ở giai đoạn sau của dự án. Hãy cùng tìm hiểu và khám phá một số biện pháp cốt yếu phải áp dụng để bảo đảm security cho dự án, bắt đầu với việc bảo vệ dữ liệu.

### Bảo vệ dữ liệu

Trong software architecture, việc bảo đảm confidentiality (tính bí mật), integrity (tính toàn vẹn) và availability (tính sẵn sàng) của dữ liệu nhạy cảm là điều cốt yếu. Encryption có vai trò tối quan trọng trong việc bảo vệ dữ liệu at rest và in transit. Nhưng chính xác thì dữ liệu at rest và in transit là gì?

- **At rest** chỉ dữ liệu hoặc file chứa thông tin nhạy cảm được lưu trên thiết bị vật lý hoặc ảo, chẳng hạn database, bảng tính, flat file, filesystem và bản backup. Encryption at rest bảo vệ dữ liệu và bảo đảm các file này cùng thông tin nhạy cảm trong đó vẫn được bảo vệ và không đọc được nếu không có encryption key. Kiểu encryption này thường dùng các thuật toán symmetric encryption như **Advanced Encryption Standard** (**AES**), trong đó cùng một key được dùng để mã hóa và giải mã.
- **In transit** chỉ dữ liệu được truyền qua mạng, chẳng hạn giữa client và server hoặc giữa các microservice. Là giao thức kế nhiệm **Secure Sockets Layer** (**SSL**), **Transport Layer Security** (**TLS**) là giao thức được dùng nhiều nhất để mã hóa dữ liệu trong lúc truyền. TLS dựa trên public key cryptography, trong đó các public key được trao đổi để thiết lập session một cách an toàn.

Spring cung cấp nhiều công cụ để bảo vệ dữ liệu at rest, chẳng hạn Java Cryptography Extension (JCE) để mã hóa AES và BCrypt để hash mật khẩu. Về quản lý key, nó tích hợp với Amazon Web Services Key Management Service (AWS KMS) và HashiCorp Vault. Với dữ liệu in transit, nó dựa trên TLS và hỗ trợ giao tiếp an toàn giữa các service thông qua các công nghệ như Istio và Linkerd.

Giờ là lúc tìm hiểu các mối đe dọa phổ biến và cách bảo vệ ứng dụng trước chúng. Hãy bắt đầu với tấn công DoS.

### Phòng thủ trước tấn công DoS

Tấn công DoS xảy ra khi một kẻ xấu làm quá tải hệ thống, mạng hoặc ứng dụng web bằng quá nhiều request, khiến nó chậm lại hoặc không còn phục vụ được người dùng hợp lệ. Trong tấn công distributed DoS (DDoS), nhiều máy được dùng để gửi một trận lũ request, khiến việc phòng thủ khó hơn. Các cuộc tấn công này có thể nhắm vào băng thông mạng, tài nguyên server, thậm chí các ứng dụng cụ thể bằng cách khai thác điểm yếu của chúng.

Để ngăn tấn công DoS trong một ứng dụng web hoặc API Spring, bạn có thể hiện thực các chiến lược như sau:

- **Rate limiting**: Kỹ thuật xác định số request mà một người dùng hoặc IP được phép gửi đến ứng dụng của bạn trong một khoảng thời gian. Nó thiết yếu trong việc ngăn tấn công DoS vì hạn chế kẻ xấu làm ngập hệ thống bằng request.
- **Circuit breaker pattern**: Circuit breaker ngăn hệ thống bị quá tải bằng cách tạm dừng request đến các service đang chật vật hoặc đang lỗi do quá tải. Pattern này có thể chặn request khi vượt ngưỡng lỗi và tự phục hồi khi hệ thống ổn định lại.
- **Request throttling**: Giới hạn tốc độ xử lý request, làm chậm thời gian phản hồi khi tiến gần đến giới hạn. Điều này giảm rủi ro cạn kiệt tài nguyên trong tình huống lưu lượng cao. Bạn có thể áp dụng cho những endpoint cụ thể để chống lạm dụng.
- **CAPTCHA**: Ngăn các hệ thống tự động gửi request trong tấn công DoS. Tích hợp reCAPTCHA của Google vào form đăng nhập, đăng ký hoặc đặt lại mật khẩu có thể giảm thiểu các nỗ lực DoS tự động.
- **IP blocklisting và allowlisting**: Bạn có thể chỉ cho phép các IP tin cậy (allowlisting) hoặc chặn những địa chỉ IP có hành vi độc hại (blocklisting). Cách này đặc biệt hữu ích để bảo vệ các khu vực nhạy cảm như endpoint quản trị. Trong Spring Security, bạn có thể giới hạn truy cập dựa trên địa chỉ IP:

```java
http.authorizeRequests()
  .antMatchers("/adm/**").hasIpAddress("192.1.1.1")
  .anyRequest().authenticated();
```

Biểu thức `.antMatchers("/adm/**").hasIpAddress("192.1.1.1")` là một phần cấu hình trong Spring Security, giới hạn việc truy cập mọi URL dưới `/admin/` chỉ cho client đến từ địa chỉ IP 192.1.1.1.

Ngăn tấn công DoS bằng code trong ứng dụng web hoặc API Spring đòi hỏi cách tiếp cận nhiều lớp, kết hợp rate limiting, kiểm tra request, circuit breaker và các thực hành security tốt như lọc IP. Tận dụng các công cụ như Spring Cloud Gateway, Resilience4j và tích hợp CAPTCHA có thể bảo vệ vững chắc trước các cuộc tấn công này. Ngoài ra, giám sát chủ động, load balancing và web application firewall (WAF) là thiết yếu để phát hiện và giảm thiểu mối đe dọa trước khi chúng gây thiệt hại đáng kể.

### Bảo đảm security bằng input validation và output encoding

Làm sạch đầu vào bằng input validation và encode đầu ra là những kỹ thuật thiết yếu để ngăn các cuộc tấn công injection như SQL Injection và XSS, vốn xảy ra khi người dùng ác ý thao túng đầu vào để thực thi code độc hại. Hãy cùng xem cách làm sạch đầu vào và encode đầu ra.

#### Làm sạch đầu vào

Input validation bảo đảm dữ liệu người dùng nhập vào đúng định dạng và giá trị mong đợi. Bước này rất quan trọng vì kẻ tấn công thường khai thác các trường nhập không được kiểm tra bằng cách chèn dữ liệu độc hại. Kiểm tra đúng cách gồm việc xem xét kiểu, độ dài và mẫu của dữ liệu thông qua regular expression (regex) để áp đặt mẫu chặt chẽ cho các đầu vào như email và số điện thoại.

Một cuộc tấn công điển hình liên quan đến input validation là SQL Injection, xảy ra khi kẻ tấn công thao túng các câu truy vấn SQL của ứng dụng bằng cách chèn code SQL độc hại vào trường nhập, cho phép chúng truy xuất, sửa đổi và thực thi các thao tác trên database.

Trường hợp SQL Injection phổ biến nhất xảy ra khi code nối chuỗi các câu lệnh SQL. Nếu ứng dụng không làm sạch đầu vào, kẻ tấn công có thể nhập chuỗi như ‘ OR ‘1’ = ’ vào trường username, và câu truy vấn thu được sẽ như sau:

```sql
SELECT * FROM users WHERE username = '' OR '1' = '1' AND password = 'password';
```

Câu truy vấn này sẽ luôn trả về true (‘1’ = ‘1’ luôn đúng), có thể cho kẻ tấn công truy cập ứng dụng mà không cần username và password hợp lệ.

Chúng ta có thể ngăn những cuộc tấn công như vậy bằng input validation đúng cách và prepared statement (parameterized query). Đoạn code sau trình bày một instance `JdbcTemplate` với parameterized query, biểu diễn bằng `?`, giúp tránh SQL Injection:

```java
String sql = "SELECT * FROM users WHERE id = ?";
jdbcTemplate.query(sql, new Object[]{userId}, rowMapper);
```

Khi đó, instance `userId` được truyền an toàn dưới dạng tham số mà không bị nối trực tiếp vào chuỗi SQL.

Giờ hãy xem một mục quan trọng khác của security: output encoding.

#### Encode đầu ra

Output encoding bảo đảm dữ liệu hiển thị trên trang web được định dạng đúng và được hiểu là nội dung chứ không phải code thực thi được. Điều này rất quan trọng để ngăn tấn công XSS, trong đó kẻ tấn công chèn script JavaScript độc hại vào ứng dụng web, khiến script ngoài ý muốn chạy trong trình duyệt của người dùng.

Ví dụ, nếu đầu vào của người dùng được hiển thị trực tiếp mà không encode, kẻ tấn công có thể chèn một thẻ `<script>` vào trường bình luận, thẻ này có thể được trình duyệt thực thi khi hiển thị. Để ngăn code bị thực thi, đầu vào của người dùng cần được encode trước khi hiển thị trong ngữ cảnh HTML, CSS hoặc JavaScript.

Trong Spring, chúng ta có thể dùng các thư viện như Thymeleaf, vốn mặc định escape các ký tự nguy hiểm như `<`, `>` và `&`, bảo đảm mọi đầu vào được xử lý như văn bản thuần chứ không phải code thực thi. Đoạn code sau dùng text component của Thymeleaf:

```xml
<p th:text="${userComment}"></p>
```

Khi dùng component này của Thymeleaf, th:text tự động escape mọi ký tự đặc biệt trong userComment, ngăn lỗ hổng XSS.

Kết hợp input validation để lọc đầu vào độc hại với output encoding để vô hiệu hóa code có khả năng thực thi sẽ giảm rủi ro tấn công SQL Injection và XSS. Các kỹ thuật này là nền tảng của web security và nên được áp dụng nhất quán cho mọi xử lý đầu vào, đầu ra trong ứng dụng web.

Giờ hãy tìm hiểu CSRF là gì.

### Ngăn chặn CSRF

Tấn công CSRF xảy ra khi một trang độc hại lừa người dùng thực hiện những hành động ngoài ý muốn trên một website khác mà họ đã được xác thực. Kẻ tấn công khai thác session đã xác thực của người dùng để thực hiện hành động mà không có sự đồng ý của họ. CSRF protection là không cần thiết với các stateless microservice dùng token-based authentication, nhưng được khuyến nghị cho các giao diện web stateful dựa vào cookie.

CSRF protection được bật mặc định trong Spring Security. Tuy nhiên, như đoạn code sau cho thấy, chúng ta có thể tắt nó nếu cần:

```java
@Bean
public SecurityFilterChain filterChain(HttpSecurity http)
       throws Exception {
  http.csrf(csrf -> csrf.disable())
…
```

Câu lệnh `http.csrf(csrf -> csrf.disable())` sẽ tắt CSRF protection cho ứng dụng.

Khi CSRF protection được bật trong Spring, một CSRF token được sinh ra cho mỗi session và đưa vào form dưới dạng trường ẩn. Server kiểm tra token này trong các request để bảo đảm request là hợp lệ.

Đoạn code sau trình bày thẻ có sẵn của Spring Security, `<input type="hidden" name="${_csrf.parameterName}" value="${_csrf.token}"/>`, để tự động thêm CSRF token vào form, bảo đảm chống được tấn công CSRF:

```xml
<form th:action="@{/submit}" method="post">
  <input type="hidden" th:name="${_csrf.parameterName}"
         th:value="${_csrf.token}" />
…
```

Làm theo các thực hành này, Spring Security bảo đảm ứng dụng của bạn được bảo vệ trước tấn công CSRF, che chắn mọi thao tác thay đổi trạng thái khỏi các request trái phép.

### Giới thiệu các biện pháp security quan trọng

Ở đây, chúng tôi sẽ trình bày các security framework và tổ chức thiết yếu, những nơi cung cấp các biện pháp security quan trọng để bảo vệ ứng dụng. Chúng ta phải theo dõi chúng liên tục để bảo đảm an toàn. Chúng tôi sẽ giới thiệu ZTA, threat modeling với Spoofing, Tampering, Repudiation, Information disclosure, Denial of service và Elevation of privilege (**STRIDE**), tổ chức OWASP cùng danh sách Top 10 các rủi ro web security nghiêm trọng nhất, và tầm quan trọng của việc quản lý lỗ hổng và patching.

#### Giới thiệu ZTA

**Zero Trust Architecture** (**ZTA**) là một security framework xây dựng trên nguyên tắc *never trust, always verify* (không bao giờ tin, luôn kiểm chứng). Nó giả định rằng mối đe dọa có thể tồn tại cả trong lẫn ngoài mạng; do đó, không người dùng, thiết bị hay hệ thống nào được tin cậy mặc định. Các yêu cầu truy cập phải được xác thực, phân quyền và kiểm tra liên tục dựa trên **principle of least privilege** (**PoLP**, nguyên tắc đặc quyền tối thiểu). ZTA bao gồm continuous verification, least privilege access, microsegmentation, xác minh danh tính mạnh, encryption và truy cập an toàn. Nó có ích cho cloud security, làm việc từ xa và ngăn rò rỉ dữ liệu, khiến nó trở nên thiết yếu để duy trì security vững chắc trong môi trường số ngày nay.

Bạn có thể xem ấn phẩm chính thức và thông tin chi tiết trên website của National Institute of Standards and Technology (**NIST**) tại **https://www.nist.gov/publications/zero-trust-architecture**.

Giờ hãy tìm hiểu threat modeling.

#### Tìm hiểu threat modeling

Threat modeling là cách tiếp cận security chủ động, gồm việc nhận diện các rủi ro tiềm ẩn trong kiến trúc của hệ thống trước khi chúng bị khai thác. Nó giúp hình dung cách kẻ tấn công có thể khai thác lỗ hổng. Quy trình gồm xác định các tài sản trọng yếu như dữ liệu nhạy cảm, đánh giá các attack vector, phân tích các tác nhân đe dọa tiềm năng và định ra chiến lược giảm thiểu cho từng rủi ro.

Một framework phổ biến cho threat modeling là STRIDE, do Microsoft phát triển, định nghĩa các loại sau:

- **Spoofing**: Khi kẻ tấn công giả mạo người dùng hoặc hệ thống khác để truy cập trái phép, thường bằng cách đánh cắp credential hoặc làm giả authentication token.
- **Tampering**: Sửa đổi dữ liệu trái phép, có thể là thay đổi dữ liệu in transit hoặc sửa dữ liệu đã lưu.
- **Repudiation**: Xảy ra khi người dùng chối bỏ một hành động, khiến khó chứng minh họ có liên quan nếu không có logging và cơ chế quy trách nhiệm phù hợp.
- **Information disclosure**: Chỉ việc để lộ dữ liệu nhạy cảm cho người dùng không được phép. Có thể là rò rỉ vô ý, data breach hoặc access control cấu hình sai.
- **Tấn công DoS**: Nhằm làm cho hệ thống hoặc service không còn truy cập được đối với người dùng hợp lệ bằng cách dội vào nó quá nhiều request hoặc tiêu thụ tài nguyên, qua đó làm suy giảm service hoặc khiến hệ thống sập.
- **Elevation of privilege**: Xảy ra khi kẻ tấn công giành được quyền cao hơn mức được phép, cho phép chúng hành động như người dùng hoặc quản trị viên có đặc quyền hơn.

Framework STRIDE cho phép architect phân tích một cách có hệ thống các mối đe dọa trên nhiều attack surface. Để biết thêm, bạn có thể xem tài liệu chính thức của Microsoft tại **https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats**[.](https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats)

### OWASP

OWASP là một tổ chức phi lợi nhuận tập trung nâng cao security cho ứng dụng web bằng cách cung cấp công cụ, tài liệu và hướng dẫn miễn phí cho lập trình viên và chuyên gia security. Đóng góp đáng chú ý nhất của họ là OWASP Top 10, một danh sách được cập nhật định kỳ, nêu bật các rủi ro web security nghiêm trọng nhất, thường được sửa đổi mỗi 3 đến 4 năm. Dưới đây là tổng quan 10 rủi ro hàng đầu từ phiên bản mới nhất công bố năm 2021:

1. **Broken access control**: Vấn đề phát sinh khi người dùng có thể truy cập tài nguyên hoặc thực hiện hành động vượt quá quyền hạn, chẳng hạn truy cập trái phép vào dữ liệu hoặc chức năng nhạy cảm, thường do access control không được thực thi đúng.
2. **Cryptographic failures**: Vấn đề liên quan đến encryption hoặc các quy trình mật mã có thể dẫn đến lộ dữ liệu nhạy cảm. Gồm các thực hành mật mã yếu hoặc sai, chẳng hạn dùng thuật toán lỗi thời hoặc quản lý encryption key kém.
3. **Injection**: Chèn dữ liệu độc hại, chẳng hạn qua SQL Injection và XSS, vào ứng dụng web, thường qua các trường nhập.
4. **Insecure design**: Lỗi thiết kế trong ứng dụng, như thiếu các secure design pattern, kiến trúc yếu, hoặc không đưa các biện pháp security vào giai đoạn thiết kế, dẫn đến lỗ hổng khai thác được.
5. **Security misconfiguration**: Các thiết lập security không được cấu hình đúng, như credential mặc định, thiết lập quá dễ dãi, hoặc thiếu bản vá security.
6. **Vulnerable and outdated components**: Phần mềm, thư viện hoặc component lỗi thời có lỗ hổng đã biết thường khó theo dõi, và việc không cập nhật chúng có thể dẫn đến những rủi ro security dễ bị khai thác.
7. **Identification and authentication failures**: Trước đây gọi là broken authentication, gồm các sai sót trong cơ chế nhận diện và xác thực người dùng. Các vấn đề phổ biến gồm mật khẩu yếu, quản lý session không đúng, hoặc thiếu **multi-factor authentication** (**MFA**), có thể dẫn đến truy cập trái phép.
8. **Software and data integrity failures**: Liên quan đến cập nhật phần mềm, dữ liệu trọng yếu, hoặc pipeline continuous integration và continuous development (CI/CD) mà không kiểm tra tính toàn vẹn. Insecure deserialization và vấn đề tin cậy với phần mềm hoặc bản cập nhật của bên thứ ba cũng thuộc nhóm này.
9. **Security logging and monitoring failures**: Logging và monitoring không đầy đủ khiến việc phát hiện xâm nhập và các sự cố security khác trở nên khó khăn. Nhóm này nhấn mạnh tầm quan trọng của logging và monitoring toàn diện để bảo đảm **incident response** (**IR**) đúng cách.
10. **Server-side request forgery (SSRF)**: SSRF xảy ra khi ứng dụng có thể bị lừa gửi request đến các hệ thống nội bộ hoặc bên ngoài ngoài ý muốn.

Những rủi ro này làm nổi bật các lỗ hổng nghiêm trọng trong ứng dụng web mà lập trình viên và chuyên gia security nên ưu tiên để bảo vệ trước các mối đe dọa hiện đại.

Vulnerability management (quản lý lỗ hổng) trong phát triển phần mềm là một quá trình liên tục, gồm việc nhận diện, đánh giá, xử lý và báo cáo các lỗ hổng security trong phần mềm và phần cứng. Quá trình này gồm việc thường xuyên thực hiện vulnerability assessment và penetration testing để phát hiện và khắc phục lỗ hổng. Nó cũng đòi hỏi vá kịp thời thư viện, dependency và nền tảng, nhất là khi phát hiện lỗ hổng mới.

Các công cụ như Dependabot, WhiteSource và Clair có thể tự động hóa việc theo dõi và vá lỗ hổng. Cập nhật thường xuyên các framework và thư viện, như Spring, là thiết yếu để bảo đảm áp dụng các bản vá security mới nhất, giảm thiểu rủi ro từ những lỗ hổng đã biết.

Giờ đã hiểu tầm quan trọng của security và nhận ra các mối đe dọa chính, hãy cùng khám phá OAuth2 và OIDC, hai thứ cốt yếu đối với application security.

## Tìm hiểu OAuth2 và OIDC

OAuth2 và OIDC là hai framework quan trọng: cái trước dành cho authorization, cái sau dành cho authentication. Tuy nhiên, trước khi giải thích chúng, ta phải hiểu khái niệm và sự khác nhau giữa entity và identity, cũng như khác biệt giữa authentication và authorization. Vậy hãy bắt đầu bằng việc làm sáng tỏ entity và identity.

### Làm rõ entity và identity

Hãy cùng tìm hiểu entity và identity, hai thuật ngữ thường bị hiểu sai và dùng sai.

Entity là bất kỳ đối tượng nào, chẳng hạn người dùng, thiết bị hoặc ứng dụng, có thể được biểu diễn và tham chiếu trong ngữ cảnh security. Về bản chất, nó chỉ một thứ tồn tại và tương tác với hệ thống.

Identity là các thuộc tính định danh duy nhất một entity trong một ngữ cảnh cụ thể. Các thuộc tính này có thể là credential, như username và password, hoặc token đại diện cho entity trong hệ thống.

Bảng sau so sánh hai thuật ngữ:

**Bảng 10.1. So sánh entity và identity**

| **Entity** | **Identity** |
|---|---|
| Đại diện cho một đối tượng vật lý hoặc ảo như người dùng, hệ thống, ứng dụng, v.v. | Đại diện cho thông tin định danh một entity. |
| Có thể là người dùng, ứng dụng hoặc hệ thống. | Được định nghĩa bằng các thuộc tính hoặc credential mô tả entity, như username hoặc email. |
| Bản thân nó không mang thông tin nào về authentication. | Tham gia trực tiếp vào quá trình authentication và identification. |

Sau khi đã phân biệt và hiểu entity và identity là gì, chúng ta sẽ phân tích khái niệm authentication và authorization cùng sự khác nhau giữa chúng.

### Tìm hiểu authentication và authorization

Authentication và authorization thường cần được làm rõ, dù chúng là trái tim của application security. Hãy làm rõ từng cái.

Authentication là quá trình xác minh danh tính của người dùng. Ví dụ, khi đi thi tại một trung tâm cấp chứng chỉ, bạn phải chứng minh mình đúng là người như đã khai bằng cách xuất trình giấy tờ tùy thân. Nhân viên sẽ kiểm tra ảnh và thông tin để xác nhận danh tính của bạn. Trong một hệ thống, ta dùng các credential như username và password để authentication.

Có nhiều phương pháp authentication được dùng trong API và ứng dụng web; các loại phổ biến gồm:

- **Credential-based authentication**: Loại này gồm basic authentication và digest authentication. Người dùng cung cấp credential, như username và password, trong mỗi request. Basic authentication gửi credential được encode bằng Base64, còn digest authentication thêm một lớp bảo vệ bằng cách hash password cùng một nonce để ngăn replay attack. Cả hai phương pháp đều đơn giản nhưng cần HTTPS để bảo đảm an toàn khi truyền.
- **Token-based authentication**: Gồm bearer token authentication, **JSON Web Token** (**JWT**) và OAuth2. Trong các hệ thống dựa trên token, một token được cấp sau lần authentication đầu tiên và được dùng cho các request tiếp theo. Bearer token là chuỗi đơn giản đóng vai trò chìa khóa truy cập, còn JWT mang thông tin người dùng và các claim ở dạng được ký, tự chứa đủ thông tin, cho phép stateless authentication. OAuth2 là một framework rộng hơn mà ta sẽ tiếp cận ngay sau đây trong mục *Khám phá framework OAuth2*.

Ngược lại, authorization là quá trình xác minh người dùng được phép làm gì. Nó chỉ quan tâm đến quyền của người dùng chứ không phải danh tính. Ví dụ, sau khi vào địa điểm tổ chức một buổi hòa nhạc, bạn có thể đi vào khu VIP. Nhân viên sẽ dùng vé để kiểm tra authorization của bạn, xem vé có cho phép vào khu VIP hay không, bất kể bạn là ai. Một hệ thống sẽ kiểm tra bạn có được phép thực thi một lệnh cụ thể hay không, chẳng hạn thực hiện giao dịch tài chính hoặc chỉ truy cập lịch sử giao dịch.

Giờ đã hiểu các khái niệm entity, identity, authentication và authorization, hãy cùng khám phá OAuth2.

### Khám phá framework OAuth2

OAuth2 là một framework cho authorization được đặc tả trong RFC 6749, có tại **https://datatracker.ietf.org/doc/html/rfc6749**. Nó cho phép ứng dụng bên thứ ba truy cập tài nguyên của người dùng trên các service khác mà không làm lộ credential của họ. Nó thường được dùng cho delegated access (truy cập được ủy quyền), nghĩa là người dùng có thể cấp cho client quyền hạn chế để hành động thay mình. Chuyện này hơi rối, nên hãy giải thích theo cách khác bằng một ví dụ.

Hãy hình dung bạn muốn dùng một ứng dụng bên thứ ba mà không tạo tài khoản mới. Bạn muốn nó lấy dữ liệu từ tài khoản Google của mình. Trong kịch bản này, theo ngữ cảnh OAuth2, ứng dụng bên thứ ba (client) yêu cầu dữ liệu người dùng của bạn qua Google API (resource server) thay mặt bạn, người là resource owner. Ở đây, Google cũng sẽ là authorization server. Hãy xem xét kỹ từng tác nhân trong framework OAuth2:

- **Resource owner**: Người hoặc entity sở hữu tài nguyên.
- **Client**: Ứng dụng yêu cầu truy cập tài nguyên thay mặt resource owner.
- **Authorization server**: Xác thực resource owner và cấp access token cho client. Nó có thể là nhà cung cấp bên thứ ba, như Google hoặc GitHub, vốn cung cấp authentication dựa trên OAuth2, hoặc một authorization server tự xây do đội ngũ phát triển, cho toàn quyền kiểm soát security policy và quản lý token.
- **Resource server**: Server nắm giữ các tài nguyên được bảo vệ, như web service hoặc API, và kiểm tra access token.

Hình 10.1 minh họa các tác nhân tham gia luồng OAuth2 cơ bản.

![Hình 10.1: Luồng OAuth2](images/10-security/fig-01.jpg)

*Hình 10.1: Luồng OAuth2*

**Resource owner** khởi động quy trình bằng cách kích hoạt một hành động trên ứng dụng, chẳng hạn bấm một nút của ứng dụng để authentication thông qua một authorization provider. **Client** sau đó yêu cầu authorization hay sự đồng ý (consent) từ resource owner. Khi **resource owner** cấp quyền cho **client**, client chuyển tiếp **authorization grant** này đến **authorization server**, server trả về một access token mà **client** có thể dùng để yêu cầu **protected resource**.

**Access token** là một credential cho phép client yêu cầu protected resource từ resource server thay mặt người dùng. Vì lý do an toàn, nó thường có thời gian sống ngắn, bảo đảm tác động được giảm thiểu ngay cả khi token bị lộ. Để truy cập lâu dài hơn, authorization server cũng có thể cung cấp refresh token, dùng để yêu cầu access token mới mà không cần người dùng tương tác thêm.

OAuth2 dựa rất nhiều vào việc truyền và lưu trữ access token an toàn. Cần dùng HTTPS để mã hóa dữ liệu in transit và bảo đảm token được lưu trữ an toàn ở client. OAuth2 cũng giảm thiểu rủi ro bằng cách đặt thời hạn hết hạn cho token và hạn chế thiệt hại từ token bị lộ.

Giờ hãy tìm hiểu scope là gì.

#### Scope là gì?

**Scope** trong OAuth2 định nghĩa những hành động hoặc tài nguyên cụ thể mà client được truy cập thay mặt người dùng. Ví dụ, một scope có thể giới hạn client chỉ có quyền đọc hồ sơ người dùng, hoặc cho phép sửa đổi toàn bộ dữ liệu. Thiết lập scope đúng cách bảo đảm client chỉ có thể truy cập ở mức quyền tối thiểu cần thiết.

#### Tìm hiểu các grant type

*Grant type* chỉ các phương thức hay luồng khác nhau để client lấy access token từ authorization server. Các grant type này định nghĩa cách ứng dụng yêu cầu truy cập protected resource của resource owner, tùy theo use case và yêu cầu security. Mỗi grant type xử lý việc trao đổi dữ liệu authorization khác nhau dựa trên kiểu tương tác cụ thể giữa client, resource owner, authorization server và resource server. Dưới đây là những OAuth2 grant type phổ biến nhất:

- **Authorization code**: Phương thức authorization này phù hợp nhất cho các ứng dụng phía server. Trong quy trình này, client đổi authorization code (nhận được sau khi người dùng đăng nhập) lấy access token. Cách này an toàn cao vì bảo đảm token được giữ bí mật và không lưu trong trình duyệt.
- **Implicit**: Implicit grant chủ yếu được dùng cho *single-page application* (*SPA*) hoặc ứng dụng di động. Trong luồng này, client nhận access token trực tiếp từ authorization server mà không có bước trao đổi code giữa server với server. Tuy nhiên, phương thức này bị coi là kém an toàn hơn và hiện đã bị deprecated, nhường chỗ cho authorization code grant với **Proof Key for Code Exchange** (**PKCE**).
- **Client credentials**: Phương thức này dùng cho tương tác machine-to-machine. Để lấy token, client xác thực trực tiếp với authorization server bằng credential riêng, như client ID và secret. Quá trình authentication này không cần người dùng tương tác.
- **Resource Owner Password Credentials (ROPC)**: ROPC cho phép client đổi trực tiếp credential của người dùng lấy access token. Dù phương thức này thường không được khuyến khích do các lỗ hổng security, nó vẫn có thể được cân nhắc cho các client tin cậy, cụ thể là ứng dụng nội bộ.
- **Authorization code với PKCE**: Đây là phiên bản tăng cường và an toàn hơn của authorization code. Nó được thiết kế riêng cho public client, như ứng dụng di động và SPA. PKCE thêm một lớp bảo vệ bằng cách dùng code challenge và verifier sinh động để ngăn chặn việc đánh cắp authorization code. Nó giảm rủi ro truy cập trái phép và tăng cường security cho quá trình authorization.
- **Device code grant**: Được thiết kế riêng cho các thiết bị có khả năng nhập liệu hạn chế, như thiết bị **Internet of Things** (**IoT**) hoặc smart TV. Trong quy trình này, thiết bị hiển thị một mã duy nhất cho người dùng, người dùng sau đó cấp quyền cho nó trên một thiết bị khác có khả năng nhập liệu tốt hơn, như điện thoại hoặc máy tính. Phương thức này cho phép cấp quyền an toàn và tiện lợi cho các thiết bị có khả năng nhập liệu khác nhau.

Grant type trong OAuth2 định nghĩa cách client lấy access token từ authorization server để truy cập protected resource. Các grant type khác nhau được dùng tùy theo ứng dụng và việc có người dùng tham gia hay không. Mỗi grant type có luồng và lưu ý security riêng, và việc chọn grant type phụ thuộc vào yêu cầu security và tương tác người dùng của hệ thống.

OAuth 2.0 thường xuyên được dùng để bảo vệ API và là phần không thể thiếu của token-based authentication. Như chúng ta sẽ khám phá tiếp theo, nó hoạt động cùng các giao thức khác như OIDC cho **identity management** (**IdM**).

### Khám phá OIDC

**OpenID Connect** (**OIDC**) là một identity layer xây dựng trên framework OAuth 2.0. Nó cho phép ứng dụng client, như ứng dụng web hoặc di động, xác minh danh tính người dùng và lấy thông tin hồ sơ cơ bản từ một **identity provider** (**IdP**), như Google, Facebook hoặc các OIDC provider khác. OIDC bổ sung một cách chuẩn hóa để thực hiện authentication người dùng, cho phép ứng dụng xác thực người dùng và lấy dữ liệu hồ sơ một cách đồng nhất và an toàn. Quá trình này dựa vào một ID token chứa các claim liên quan đến danh tính (như tên, email và các thuộc tính khác của người dùng) ở định dạng JSON.

OIDC đơn giản hóa việc xác minh danh tính người dùng bằng cách tận dụng authentication của authorization server và cho phép lấy thông tin hồ sơ theo cách tương hợp (interoperable) và kiểu REST. Ngoài ra, lập trình viên có thể yêu cầu các claim khác nhau, như email hoặc profile, bằng các scope cụ thể, gồm openid cho authentication, profile hoặc email, tùy theo nhu cầu của ứng dụng.

### OIDC liên quan đến OAuth2 như thế nào?

OAuth 2.0 chủ yếu được thiết kế cho authorization, cho phép ứng dụng truy cập dữ liệu người dùng khi được họ cho phép. Trong khi đó, OIDC mở rộng OAuth 2.0 để bổ sung authentication người dùng. Một khác biệt chính là việc thêm scope `openid` và ID token, thứ mang thông tin liên quan đến danh tính ở định dạng JSON, cho phép client xác nhận danh tính người dùng.

OIDC đưa ra khái niệm *flow* để hỗ trợ nhiều kiểu tương tác người dùng, còn OAuth 2.0 dùng thuật ngữ *grant* để biểu diễn quy trình authorization. Ví dụ, Authorization Code Flow của OIDC thường được dùng trong các kịch bản cần cả authentication lẫn truy cập tài nguyên. Những tính năng bổ sung này khiến OIDC trở thành một phần mở rộng tự nhiên của OAuth 2.0, cho phép xác minh danh tính người dùng an toàn và cung cấp truy cập tài nguyên có kiểm soát.

Trong nhiều trường hợp, cả hai giao thức hoạt động cùng nhau, chẳng hạn trong các hiện thực *single sign-on* (*SSO*), nơi người dùng đăng nhập vào service bên thứ ba bằng các provider như Google hoặc Facebook. Điều này cho phép ứng dụng lấy dữ liệu hồ sơ người dùng và truy cập các tài nguyên khác một cách an toàn mà không để lộ credential cho ứng dụng client. Giờ hãy hiện thực cả hai giao thức trong ứng dụng của chúng ta.

## Hiện thực OAuth2 với Spring Authorization

Đã đến lúc đưa kiến thức vào thực hành. Chúng ta sẽ dùng Spring Authorization Server, một framework cung cấp khả năng authentication và authorization theo OAuth2 và OIDC cho ứng dụng Spring. Nó cấp access token, refresh token và ID token cho client theo các luồng OAuth2.

### Case study đấu giá trực tuyến

Khi ứng dụng đấu giá trực tuyến của chúng ta lớn lên, ta đối mặt với một thách thức mới: các client bên thứ ba và ứng dụng bên ngoài đang yêu cầu truy cập danh mục sản phẩm của chúng ta qua API. Công khai product API đòi hỏi phải cân nhắc kỹ các biện pháp security. Chỉ dựa vào API key truyền thống hoặc basic authentication không còn đủ nữa.

#### Định nghĩa và mục tiêu của hệ thống

Chúng ta sẽ hiện thực một cơ chế authentication và authorization vững chắc để công khai product API cho client bên ngoài một cách an toàn. Ta sẽ thêm một component mới để thực thi access control: authorization server.

Authorization server bảo đảm mọi client bên ngoài yêu cầu dữ liệu sản phẩm thay mặt người dùng đều được đăng ký hợp lệ và được phép truy cập API. *Hình 10.2* phác thảo những component thiết yếu mà ta sẽ tập trung vào để hiện thực luồng OAuth2.

![Hình 10.2: Các component để hiện thực luồng OAuth2](images/10-security/fig-02.jpg)

*Hình 10.2: Các component để hiện thực luồng OAuth2*

Hãy giải thích luồng giữa các component:

1. Client yêu cầu authorization server xác minh danh tính người dùng và lấy access token.
2. Authorization server sinh access token khi authentication thành công, cho phép ứng dụng client truy cập protected resource.
3. Ứng dụng client gửi access token đến resource server (product services) để truy cập tài nguyên được yêu cầu. Resource server kiểm tra token với authorization server trước khi cho phép truy cập.

Sau đó, ta sẽ phát triển hai component mới là authorization server và ứng dụng client, đồng thời điều chỉnh product services để hoạt động như resource server. Hãy bắt đầu bằng việc hiện thực authorization server.

#### Hiện thực authorization server

Chúng ta sẽ dùng framework Spring Authorization Server để đơn giản hóa việc hiện thực authorization server, tận dụng OAuth2 và OIDC. Tuy nhiên, hiểu các quy trình bên dưới để thiết lập nó an toàn và hiệu quả là điều cốt yếu khi tạo authorization server. Ta sẽ làm theo các bước sau:

1. Tạo project authorization server và thêm các dependency cần thiết.
2. Hiện thực các security filter để xử lý authentication, authorization và các OIDC endpoint.
3. Thiết lập quản lý người dùng để định nghĩa cơ chế authentication cho người dùng và credential của họ.
4. Đăng ký OAuth2 client để bảo đảm chỉ ứng dụng được phép mới yêu cầu được token.
5. Quản lý token bằng cách hiện thực việc encode, decode và kiểm tra access token.
6. Cấu hình các thiết lập của authorization server để thực thi security và tuân thủ đặc tả OAuth 2.0.

Đã vạch ra các bước, hãy bắt đầu hiện thực authorization server.

**Tạo authorization server**

Hãy thiết lập authorization server, đặt tên là `authorization-server`.

Đoạn code sau trình bày các dependency cần để hiện thực một authorization server bằng Spring Authorization Server:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-oauth2-authorization-server</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-security</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```

Dependency `spring-boot-starter-oauth2-authorization-server` là một Spring Boot starter giúp đơn giản hóa việc hiện thực OAuth2 authorization server trong ứng dụng Spring. Nó cho phép ứng dụng đóng vai authorization server, cấp access token, refresh token và ID token, đồng thời hỗ trợ các luồng OAuth2 và OIDC. Nó tích hợp trơn tru với Spring Security, tức dependency `spring-boot-starter-security`, cung cấp sẵn hỗ trợ cho authentication, quản lý token và đăng ký client.

Dependency `spring-boot-starter-web` cho phép tạo các RESTful endpoint để xử lý luồng authorization của OAuth2 và quản lý token.

Giờ hãy hiện thực các security filter.

**Hiện thực security filter chain để bật OAuth2 và OIDC**

Ta phải tạo class cấu hình `SecurityFilterConfig` để cấu hình security filter chain cho authorization server. Đoạn code sau trình bày class `SecurityFilterConfig` và security filter chain đầu tiên, method `authorizationServerSecurityFilterChain`. Nó cấu hình các thiết lập security cho framework Spring Authorization Server và áp dụng cấu hình security mặc định của OAuth2 authorization server:

```java
@Configuration
public class SecurityFilterConfig {
  @Order(1)
  @Bean
  SecurityFilterChain authorizationServerSecurityFilterChain
      (HttpSecurity http) throws Exception {
    OAuth2AuthorizationServerConfiguration
      .applyDefaultSecurity(http);
    http.getConfigurer
      (OAuth2AuthorizationServerConfigurer.class)
      .oidc(withDefaults());
    http.exceptionHandling((exceptions) -> exceptions
      .authenticationEntryPoint(
        new LoginUrlAuthenticationEntryPoint("/login")))
      .oauth2ResourceServer(conf ->
        conf.jwt(withDefaults()));
    return http.build();
  }
```

Lệnh `OAuth2AuthorizationServerConfiguration.applyDefaultSecurity(http)` áp dụng các thiết lập security mặc định để xử lý HTTP request trong OAuth2 authorization server, thực thi chính sách authentication và bảo vệ token.

Lệnh `http.getConfigurer(OAuth2AuthorizationServerConfigurer.class).oidc(Customizer.withDefaults())` bật hỗ trợ OIDC với giá trị mặc định thông qua một customizer, cho phép authentication qua các IdP tuân thủ OIDC và bật các tính năng như user info endpoint và ID token.

Lệnh `http.exceptionHandling((exceptions) -> exceptions.authenticationEntryPoint(new LoginUrlAuthenticationEntryPoint("/login")))` cấu hình xử lý exception bằng cách chuyển hướng người dùng chưa xác thực đến màn hình `/login` khi họ cố truy cập protected resource.

Lệnh `oauth2ResourceServer(conf -> conf.jwt(Customizer .withDefaults()))` bật khả năng OAuth2 resource server, cho phép authorization server kiểm tra JWT token.

Đoạn code sau định nghĩa cấu hình `SecurityFilterChain` mặc định trong `SecurityFilterConfig`, thực thi authentication cho mọi request và chỉ cho người dùng đã xác thực truy cập. Nó cũng bật form-based login làm cơ chế authentication:

```java
@Order(2)
@Bean
SecurityFilterChain defaultSecurityFilterChain
    (HttpSecurity http)throws Exception {
  http.authorizeHttpRequests((authorize) -> authorize
      .anyRequest().authenticated())
    .formLogin(Customizer.withDefaults());
  return http.build();
}
```

Cấu hình `SecurityFilterChain` bảo đảm mọi request đều cần authentication. Nếu người dùng chưa xác thực cố truy cập protected resource, một exception được ném ra, kích hoạt authentication entry point định nghĩa trong cấu hình `SecurityFilterChain` đầu tiên (`authorizationServerSecurityFilterChain`). Người dùng được chuyển hướng đến màn hình `/login` như đã cấu hình trước đó.

Các cấu hình `SecurityFilterChain` của chúng ta đã sẵn sàng để thực thi security OAuth2 và OIDC, xử lý exception authentication bằng cách chuyển hướng người dùng chưa xác thực đến màn hình `/login`, và bật hỗ trợ resource server dựa trên JWT. Ngoài ra, chúng bảo đảm mọi request đều cần authentication. Giờ hãy viết code quản lý authentication người dùng.

**Hiện thực cấu hình quản lý người dùng**

Bây giờ ta làm phần quản lý authentication người dùng. Đoạn code sau định nghĩa class cấu hình `UserManagementConfig`, cấu hình authentication và security cho người dùng bằng cách cung cấp bean `UserDetailsService`. Nó lấy thông tin người dùng từ datasource MongoDB:

```java
@Configuration
public class UserManagementConfig {
  private final AuthenticationMongoDatasource
      authenticationRepository;
  …
  @Bean
  public UserDetailsService userDetailsService() {
    return this::loadUserByUsername;
  }
  private UserDetails loadUserByUsername(String username)
      throws UsernameNotFoundException {
    AuthenticationEntity authentication =
      authenticationRepository.findByUsername(username)
        .orElseThrow(() -> new
          UsernameNotFoundException("User not found with username: " + username));
  …
  }
  @Bean
  public BCryptPasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();}
```

Class `UserManagementConfig` chịu trách nhiệm authentication người dùng. Method `userDetailsService` cung cấp bean `UserDetailsService` để lấy thông tin người dùng trong quá trình authentication. Nó ủy quyền việc tra cứu người dùng cho method `loadUserByUsername`, method này lấy thông tin người dùng từ database MongoDB, gán role và trả về đối tượng `UserDetails` phục vụ authentication và authorization. Ngoài ra, `BCryptPasswordEncoder passwordEncoder()` cung cấp cơ chế mã hóa mật khẩu bằng BCrypt. Giờ hãy viết code đăng ký và quản lý OAuth2 client.

**Hiện thực cấu hình registered client**

Hãy viết code đăng ký và quản lý OAuth2 client, bảo đảm chúng có thể xác thực an toàn và lấy access token từ authorization server.

Đoạn code sau cho thấy class cấu hình `RegisteredClientConfig` để quản lý các OAuth2 client đã đăng ký:

```java
@Configuration
public class RegisteredClientConfig {
  @Bean
  RegisteredClientRepository registeredClientRepository() {
    RegisteredClient registeredClient =
      RegisteredClient.withId(UUID.randomUUID().toString())
        .clientId("client-application")
        .clientSecret("$2a$10$...")
        .clientAuthenticationMethod(
          ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
        .authorizationGrantType(
          AuthorizationGrantType.AUTHORIZATION_CODE)
        .authorizationGrantType(
          AuthorizationGrantType.REFRESH_TOKEN)
        .redirectUri(
          "http://127.0.0.1:8080/login/oauth2/code/client-server-oidc")
        .scope(OidcScopes.OPENID)
        .scope(OidcScopes.PROFILE)
        .clientSettings(ClientSettings.builder()
          .requireAuthorizationConsent(true).build())
        .build();
    return new
      InMemoryRegisteredClientRepository(registeredClient);
  }
}
```

Class `ClientManagementConfig` đăng ký và quản lý OAuth2 client trong authorization server. Nó định nghĩa bean `RegisteredClientRepository` lưu thông tin và cấu hình của client.

Method `registeredClientRepository` đăng ký một OAuth2 client với các thuộc tính sau:

- `withId`: Định nghĩa **unique identifier** (**UID**) cho client.
- `clientId`: Chỉ định UID của OAuth2 client dùng để xác thực với authorization server.
- `clientSecret`: Đặt secret key cho client authentication.
- `clientAuthenticationMethod`: Định nghĩa cách client xác thực. Khi dùng `CLIENT_SECRET_BASIC`, client ID và secret sẽ được kiểm tra.
- `authorizationGrantType`: Chỉ định luồng authorization của OAuth2.
  - Authorization code flow (`AUTHORIZATION_CODE`) gồm các bước sau:
    1. **Người dùng yêu cầu đăng nhập**: Client chuyển hướng người dùng đến trang đăng nhập của authorization server.
    2. **Người dùng xác thực và đồng ý cấp quyền**: Người dùng đăng nhập và chấp thuận các quyền (scope) được yêu cầu.
    3. **Cấp authorization code**: Authorization server chuyển hướng người dùng về client kèm một authorization code.
    4. **Client đổi code lấy token**: Client gửi authorization code và credential đến token endpoint của authorization server.
    5. **Cấp access token**: Authorization server kiểm tra code và phản hồi bằng access token, kèm refresh token nếu có.
  - Refresh token flow (`REFRESH_TOKEN`) gồm các bước sau:
    1. **Cấp access token**: Khi người dùng xác thực qua authorization code flow, authorization server cấp cả access token lẫn refresh token.
    2. **Access token hết hạn**: Access token có thời gian sống giới hạn và cuối cùng sẽ hết hạn.
    3. **Client yêu cầu token mới**: Thay vì yêu cầu người dùng đăng nhập lại, client gửi refresh token đến token endpoint của authorization server.
    4. **Authorization server kiểm tra refresh token**: Nó xác minh refresh token còn hợp lệ, chưa hết hạn và gắn với đúng client.
    5. **Cấp access token mới**: Nếu hợp lệ, authorization server trả về access token mới và, tùy chọn, refresh token mới.
- `redirectUri`: Định nghĩa URI mà authorization server gửi code và token đến. Phân tích redirect URI, ta có:
  - `http://127.0.0.1:8080`: URL ứng dụng nơi OAuth2 client đang chạy.
  - `/login/oauth2/code`: Endpoint mặc định nơi Spring Security chờ nhận authorization code.
  - `client-server-oidc`: Client registration ID, phải khớp với `registrationId` định nghĩa trong cấu hình OAuth2 client của Spring. Lưu ý `client-server` là tên của client.
- `scope`: Chỉ định các quyền cấp cho client.
- `requireAuthorizationConsent`: Xác định có cần người dùng đồng ý trước khi authorization hay không.

Hiện tại, thông tin client được lưu trong repository in-memory, nhưng cũng giống như quản lý người dùng, chúng có thể được lưu trong database. Giờ hãy hiện thực việc quản lý JWT token.

**Hiện thực việc quản lý JWT token**

Đoạn code sau trình bày class `JwtTokenConfig`. Nó cấu hình việc ký và kiểm tra token trong Spring Authorization Server. Nó định nghĩa cách JWT token được ký, lưu và decode, bảo đảm token được cấp và xác minh an toàn:

```java
@Configuration
public class JwtTokenConfig {
  @Bean
  JWKSource<SecurityContext> jwkSource() {
    KeyPair keyPair = generateRsaKey();
    …
  }
  @Bean
  JwtDecoder jwtDecoder(JWKSource<SecurityContext>
        jwkSource) {
    return OAuth2AuthorizationServerConfiguration
        .jwtDecoder(jwkSource);
  }
  …
}
```

Method `JWKSource<SecurityContext> jwkSource()` sinh và lưu các khóa mật mã dùng để ký và xác minh JWT token do authorization server cấp. Khi người dùng đăng nhập và nhận token, method này bảo đảm token được ký an toàn bằng cặp khóa RSA (public key và private key). Private key dùng để ký token, còn public key cho phép các service xác minh tính xác thực của nó.

Method `JwtDecoder jwtDecoder(JWKSource<SecurityContext> jwkSource)` kiểm tra và decode các JWT token do authorization server cấp. Khi người dùng gửi request kèm JWT token, method này bảo đảm token là thật và không bị can thiệp bằng cách xác minh chữ ký số với public key lấy từ `JWKSource`.

Bước cuối để hoàn tất authorization server là viết code cho phần cấu hình đã định nghĩa cho nó.

**Hiện thực các thiết lập cho authorization server**

Hãy viết code áp dụng cấu hình đã định nghĩa vào authorization server. Đoạn code sau cho thấy class `AuthorizationServerConfig`:

```java
@Configuration
public class AuthorizationServerConfig {
  @Bean
  AuthorizationServerSettings
         authorizationServerSettings(){
    return AuthorizationServerSettings.builder().build();
  }
}
```

Class `AuthorizationServerConfig` cấu hình các thiết lập OAuth2 Authorization Server trong ứng dụng Spring Authorization Server của chúng ta. Method `authorizationServerSettings` cung cấp bean `AuthorizationServerSettings` định nghĩa cấu hình mặc định của authorization server. Class này quản lý các OAuth2 endpoint, security policy và việc tuân thủ giao thức.

Hiện thực authorization server đã xong, hãy chuyển sang ứng dụng client.

#### Hiện thực ứng dụng client

Giờ ta sẽ hiện thực ứng dụng client, ứng dụng này yêu cầu authorization thay mặt người dùng để truy cập resource server. Tên ứng dụng client là `client-application`, và đoạn code sau cho thấy dependency cần để hiện thực nó:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-oauth2-client</artifactId>
</dependency>
```

Dependency `spring-boot-starter-oauth2-client` bật khả năng OAuth2 client. Nó cho phép ứng dụng xác thực người dùng qua các IdP bên ngoài như Google, GitHub hoặc một authorization server tự xây.

Đoạn cấu hình sau định nghĩa việc đăng ký OAuth2 client trong file `application.yaml`, cho phép ứng dụng authentication qua một authorization server tuân thủ OIDC:

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          client-server-oidc:
            provider: spring
            client-id: client-application
            client-secret: secret
            authorization-grant-type: authorization_code
            redirect-uri: "http://127.0.0.1:8080/login/oauth2/code/{registrationId}"
            scope: openid, profile
            client-name: client-application-oidc
        provider:
          spring:
            issuer-uri: http://localhost:9000
```

Cấu hình đăng ký client này phải khớp với các thông tin đã cấu hình trước đó trong registered client configuration bên authorization server, như sau:

- `client-server-oidc`: Đây là registration định danh cấu hình OAuth2 client trong Spring Security.
- `provider`: Chỉ định tên tùy chỉnh cho IdP.
- `clientId`: Chỉ định UID của OAuth2 client dùng để xác thực với authorization server.
- `clientSecret`: Đặt secret key cho client authentication.
- `authorization-grant-type`: Chỉ định luồng authorization của OAuth2.
- `redirectUri`: Định nghĩa URI mà authorization server gửi code và token đến. Phân tích redirect URI, ta có:
  - `http://127.0.0.1:8080`: URL ứng dụng nơi OAuth2 client đang chạy.
  - `/login/oauth2/code`: Endpoint mặc định nơi Spring Security chờ nhận authorization code.
  - `{registrationId}`: Placeholder cho client registration ID, được thay động bằng `client-server-oidc` trong luồng authentication OAuth2.
- `scope`: Chỉ định các quyền yêu cầu từ authorization server.
- `client-name`: Đặt tên thân thiện cho cấu hình client này.
- `issuer-uri`: Chỉ định issuer URL của authorization server, dùng để khám phá (discover) các endpoint cho authentication và quản lý token.

Trong project client-application, ta cũng định nghĩa class `ProductController`, là một controller, được trình bày trong đoạn code sau:

```java
@RestController
public class ProductController {
  public RestClient webClient;
  @GetMapping("products")
  public ProductResponse getProducts(
    @RegisteredOAuth2AuthorizedClient(
      "client-server-oidc") OAuth2AuthorizedClient client) {
    return webClient
      .get()
      .uri("http://127.0.0.1:8082/v1/products")
      .header("Authorization", "Bearer %s"
        .formatted(client.getAccessToken()
        .getTokenValue()))
      .retrieve()
      .body(ProductResponse.class);
  }
}
```

Method `getProducts` yêu cầu resource server (product services) lấy dữ liệu sản phẩm. Nó đưa bearer token lấy được từ authorization server vào header của request để xác thực request.

Giờ hãy hiện thực resource server, bảo đảm nó thực thi security OAuth2 và kiểm tra access token trước khi phục vụ protected resource.

#### Hiện thực resource server

Ta sẽ hiện thực resource server bằng cách điều chỉnh product services để dùng security OAuth2. Điều này bảo đảm chỉ client đã xác thực có access token hợp lệ mới truy cập được dữ liệu sản phẩm được bảo vệ.

Đoạn code sau cho thấy các dependency cần để cấu hình product services thành OAuth2 resource server:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.security</groupId>
  <artifactId>spring-security-oauth2-jose</artifactId>
</dependency>
```

Dependency `spring-boot-starter-oauth2-resource-server` cho phép ứng dụng kiểm tra và xử lý OAuth2 access token.

Dependency `spring-security-oauth2-jose` hỗ trợ xử lý JWT token, gồm xác minh chữ ký và decode token, cho phép resource server xác thực request an toàn.

Đoạn cấu hình sau được thêm vào file `properties.yaml` để cấu hình resource server cho authentication OAuth2:

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: http://localhost:9000
```

Cấu hình này chỉ định thông tin authorization server, thành phần chịu trách nhiệm cấp JWT token và công khai public key cần để kiểm tra token. Resource server phải kiểm tra và decode JWT token gửi đến bằng cách xác minh chữ ký số. Thay vì dùng trực tiếp private key, nó lấy public key từ authorization server, được xác định bởi thuộc tính `issuer-uri`. Điều này bảo đảm chỉ token do authorization server tin cậy cấp mới được chấp nhận, cho phép resource server xác thực request an toàn.

Phần hiện thực đã hoàn tất. Authorization server, ứng dụng client và resource server đã được cấu hình đầy đủ. Hãy tiến hành kiểm thử để bảo đảm chúng phối hợp đúng.

#### Kiểm thử luồng authentication và authorization

Giờ authorization server, ứng dụng client và resource server đã được hiện thực đầy đủ, ta phải xác minh chúng phối hợp đúng như mong đợi. Quá trình kiểm thử sẽ bảo đảm token được cấp, kiểm tra và dùng đúng cách để bảo vệ truy cập vào protected resource:

1. Thiết lập database bằng file Docker Compose trong thư mục `ch11/docker-resources`.
2. Khởi động authorization server, ứng dụng client và resource server nằm trong thư mục `ch11`.
3. Mở trình duyệt và truy cập URL sau: http://localhost:8080/products. Bạn sẽ được chuyển hướng đến trang đăng nhập mặc định của authorization server tại http://localhost:9000/login, như trong *Hình 10.3*.

![Hình 10.3: Trang đăng nhập](images/10-security/fig-03.jpg)

*Hình 10.3: Trang đăng nhập*

4. Đăng nhập với username `admin@wxauction.com` và password `test123`. Sau đó bấm nút **Sign In**.
5. Vì cấu hình của chúng ta yêu cầu consent, một màn hình consent sẽ xuất hiện, như trong *Hình 10.4*. Hãy tích vào ô **profile** rồi bấm nút **Submit Consent**.

![Hình 10.4: Màn hình consent](images/10-security/fig-04.jpg)

*Hình 10.4: Màn hình consent*

6. Sau khi đồng ý, dữ liệu được trả về từ resource server và hiển thị trong *Hình 10.5*.

![Hình 10.5: Danh sách sản phẩm trả về từ resource server](images/10-security/fig-05.jpg)

*Hình 10.5: Danh sách sản phẩm trả về từ resource server*

Chúng ta đã hiện thực và kiểm thử thành công authorization server, ứng dụng client và resource server, bảo đảm security qua OAuth2 và OIDC. Luồng authentication hoạt động như dự định, cấp access token, refresh token và ID token để giao tiếp an toàn giữa các service. Phần hiện thực này đặt nền móng vững chắc để mở rộng security policy và tăng cường cơ chế access control.

## Tóm tắt

Chương này đã khám phá toàn diện security trong phát triển phần mềm, nhấn mạnh tầm quan trọng của việc tích hợp security ngay từ đầu dự án. Bạn đọc đã học các khái niệm security cốt lõi, gồm encryption để bảo vệ dữ liệu at rest và in transit. Chương cũng giải thích các kỹ thuật phòng thủ như input validation và output encoding để chống SQL Injection và XSS, cùng các chiến lược ngăn tấn công CSRF và DoS.

Ngoài ra, chương đã giới thiệu các framework nâng cao như ZTA và OWASP, tập trung vào những lỗ hổng web security nghiêm trọng nhất. Chương còn trình bày cách hiện thực OAuth2 và OIDC cho authentication và authorization bằng Spring Authorization Server.

Chương này đã đề cập cả khái niệm lý thuyết lẫn chiến lược hiện thực thực tế để bảo vệ dữ liệu và ứng dụng, phòng thủ trước các mối đe dọa security phổ biến.

Trong ***Chương 11***, *Observability*, chúng ta sẽ xem xét observability và các pillar (trụ cột) của nó, làm rõ nó khác monitoring truyền thống ra sao. Ta sẽ hiện thực observability trong ứng dụng bằng các công cụ như **Elasticsearch, Logstash, Kibana** (**ELK**), Micrometer, OpenTelemetry, Zipkin và **application performance monitoring** (**APM**).

## Câu hỏi

1. Vì sao việc tích hợp security ngay từ đầu dự án lại quan trọng?
2. Encryption là gì, và nó bảo vệ dữ liệu at rest và in transit như thế nào?
3. Output encoding là gì, và nó ngăn tấn công XSS ra sao?
4. OWASP Top 10 là gì, và vì sao nó quan trọng?
5. OAuth2 và OIDC là gì, và chúng tăng cường authentication và authorization như thế nào?
6. Framework nào đơn giản hóa việc hiện thực OAuth2 và OIDC trong các ứng dụng Spring Boot của chúng ta?
