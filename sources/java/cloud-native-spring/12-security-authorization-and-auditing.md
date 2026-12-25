# Chương 12. Security: Authorization và auditing

Chương này gồm các nội dung

- Authorization và role với Spring Cloud Gateway và OAuth2
- Bảo vệ API bằng Spring Security và OAuth2 (imperative)
- Bảo vệ API bằng Spring Security và OAuth2 (reactive)
- Bảo vệ và audit dữ liệu với Spring Security và Spring Data

Ở chương trước, tôi đã giới thiệu các hệ thống access control cho ứng dụng cloud native. Bạn đã thấy cách thêm authentication vào Edge Service bằng Spring Security và OpenID Connect, quản lý vòng đời session của người dùng, và xử lý các vấn đề CORS và CSRF khi tích hợp frontend Angular với Spring Boot.

Nhờ ủy quyền bước xác thực cho Keycloak, Edge Service không bị ảnh hưởng bởi chiến lược authentication cụ thể. Chẳng hạn, ta đã dùng tính năng form đăng nhập do Keycloak cung cấp, nhưng ta cũng có thể bật social login qua GitHub hoặc dựa vào một Active Directory có sẵn để xác thực người dùng. Edge Service chỉ cần hỗ trợ OIDC để kiểm chứng rằng việc xác thực đã diễn ra đúng và lấy thông tin người dùng qua ID Token.

Vẫn còn vài vấn đề ta chưa giải quyết. Polar Bookshop là một hệ thống phân tán, và sau khi người dùng xác thực thành công với Keycloak, Edge Service phải tương tác với Catalog Service và Order Service thay mặt người dùng. Làm sao truyền authentication context đến các ứng dụng khác trong hệ thống một cách an toàn? Chương này sẽ giúp bạn giải quyết bài toán đó bằng OAuth2 và Access Token.

Sau khi xử lý authentication, ta sẽ bàn đến bước authorization. Hiện tại, cả khách hàng lẫn nhân viên của Polar Bookshop đều thực hiện được mọi hành động trên hệ thống. Chương này sẽ đưa bạn qua vài kịch bản authorization được xử lý bằng OAuth2, Spring Security và Spring Data:

- Ta sẽ dùng chiến lược role-based access control (RBAC) để bảo vệ các REST endpoint mà Spring Boot expose, tùy theo người dùng là khách hàng hay nhân viên của nhà sách.
- Ta sẽ cấu hình data auditing để theo dõi người dùng nào đã thực hiện những thay đổi nào.
- Ta sẽ áp đặt các quy tắc bảo vệ dữ liệu để chỉ chủ sở hữu mới truy cập được.

Cuối cùng, bạn sẽ khám phá cách test những thay đổi đó bằng Spring Boot, Spring Security và Testcontainers.

> **Lưu ý**
>
> Mã nguồn các ví dụ trong chương này nằm trong thư mục Chapter12/12-begin và Chapter12/12-end, chứa trạng thái ban đầu và trạng thái cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 12.1 Authorization và role với Spring Cloud Gateway và OAuth2

Ở chương trước, ta đã thêm tính năng xác thực người dùng vào Polar Bookshop. Edge Service là điểm truy cập vào hệ thống, nên là ứng viên tuyệt vời để xử lý các cross-cutting concern như security. Vì lý do đó, ta giao cho nó trách nhiệm xác thực người dùng. Edge Service khởi tạo luồng xác thực nhưng ủy quyền bước xác thực thực sự cho Keycloak bằng giao thức OpenID Connect.

Khi người dùng xác thực thành công với Keycloak, Edge Service nhận từ Keycloak một ID Token chứa thông tin về sự kiện xác thực và khởi tạo một session đã xác thực với trình duyệt của người dùng. Đồng thời, Keycloak cũng cấp một *Access Token*, dùng để cho Edge Service quyền truy cập các ứng dụng downstream thay mặt người dùng theo OAuth2.

OAuth2 là authorization framework cho phép một ứng dụng (gọi là *Client*) có được quyền truy cập giới hạn vào một tài nguyên được bảo vệ do ứng dụng khác (gọi là *Resource Server*) cung cấp, thay mặt một người dùng. Khi người dùng xác thực với Edge Service và yêu cầu xem các đơn đặt sách của mình, OAuth2 cung cấp giải pháp để Edge Service lấy đơn hàng từ Order Service thay mặt người dùng đó. Giải pháp này dựa trên một bên đáng tin cậy (gọi là *Authorization Server*), bên này cấp một *Access Token* cho Edge Service và cho phép truy cập các đơn đặt sách của người dùng từ Order Service.

Bạn có thể nhận ra một số role này từ luồng xác thực OIDC ta áp dụng ở chương trước. Như đã nói trước, OIDC là identity layer xây trên OAuth2 và dựa trên cùng những khái niệm cơ bản:

- *Authorization Server*: Thực thể chịu trách nhiệm xác thực người dùng và cấp, làm mới, thu hồi Access Token. Trong Polar Bookshop, đó là Keycloak.
- *User*: Còn gọi là *Resource Owner*, là con người đăng nhập với Authorization Server để được truy cập đã xác thực vào ứng dụng Client. Đó cũng là con người hoặc service cấp cho Client quyền truy cập các tài nguyên được bảo vệ do Resource Server cung cấp. Trong Polar Bookshop, đó là khách hàng hoặc nhân viên.
- *Client*: Ứng dụng yêu cầu người dùng phải được xác thực và xin người dùng cấp quyền truy cập tài nguyên được bảo vệ thay mặt họ. Đó có thể là ứng dụng di động, ứng dụng chạy trên trình duyệt, ứng dụng server-side, hay thậm chí ứng dụng smart TV. Trong Polar Bookshop, đó là Edge Service.
- *Resource Server*: Là ứng dụng lưu giữ các tài nguyên được bảo vệ mà Client muốn truy cập thay mặt người dùng. Trong Polar Bookshop, Catalog Service và Order Service là các Resource Server. Dispatcher Service được tách rời khỏi các ứng dụng khác và không bị truy cập thay mặt người dùng. Do đó, nó không tham gia thiết lập OAuth2.

Hình 12.1 cho thấy cách ánh xạ bốn actor này vào kiến trúc Polar Bookshop.

![Hình 12.1. Cách các role của OIDC/OAuth2 được gán cho các thực thể trong kiến trúc Polar Bookshop](images/12-security-authorization-and-auditing/fig-01.png)

*Hình 12.1. Cách các role của OIDC/OAuth2 được gán cho các thực thể trong kiến trúc Polar Bookshop*

Edge Service có thể truy cập các ứng dụng downstream thay mặt người dùng thông qua Access Token do Keycloak cấp trong giai đoạn xác thực OIDC. Trong phần này, bạn sẽ thấy cách cấu hình Spring Cloud Gateway trong Edge Service để dùng Access Token mỗi khi một request được route đến Catalog Service và Order Service.

Ở chương trước, ta đã định nghĩa hai người dùng: Isabelle có cả role employee và customer, còn Bjorn chỉ có role customer. Trong phần này, bạn cũng sẽ học cách đưa thông tin đó vào cả ID Token lẫn Access Token để Spring Security đọc được và thiết lập cơ chế role-based access control (RBAC).

> **Lưu ý**
>
> Trong Polar Bookshop, OAuth2 Client (Edge Service) và các OAuth2 Resource Server (Catalog Service và Order Service) thuộc cùng một hệ thống, nhưng framework này cũng dùng được khi OAuth2 Client là ứng dụng của bên thứ ba. Thực ra, đó là use case ban đầu của OAuth2 và là lý do nó trở nên phổ biến đến vậy. Nhờ OAuth2, các dịch vụ như GitHub hay Twitter cho phép bạn cấp cho ứng dụng bên thứ ba quyền truy cập giới hạn vào tài khoản của mình. Chẳng hạn, bạn có thể ủy quyền cho một ứng dụng lên lịch đăng tweet thay bạn mà không để lộ thông tin đăng nhập Twitter.

#### 12.1.1 Token relay từ Spring Cloud Gateway đến các service khác

Sau khi người dùng xác thực thành công với Keycloak, Edge Service (OAuth2 Client) nhận một ID Token và một Access Token:

- *ID Token*: Biểu thị một sự kiện xác thực thành công và chứa thông tin về người dùng đã xác thực.
- *Access Token*: Biểu thị sự cho phép mà OAuth2 Client được cấp để truy cập dữ liệu được bảo vệ do OAuth2 Resource Server cung cấp, thay mặt người dùng.

Trong Edge Service, Spring Security dùng ID Token để trích thông tin về người dùng đã xác thực, thiết lập context cho session hiện tại của người dùng và cung cấp dữ liệu qua đối tượng `OidcUser`. Đó là điều bạn đã thấy ở chương trước.

Access Token cho Edge Service quyền truy cập Catalog Service và Order Service (các OAuth2 Resource Server) thay mặt người dùng. Sau khi ta bảo vệ cả hai ứng dụng, Edge Service sẽ phải đưa Access Token vào mọi request route đến chúng dưới dạng HTTP header `Authorization`. Khác với ID Token, Edge Service không đọc nội dung Access Token vì nó không phải audience dự định. Nó lưu Access Token nhận từ Keycloak rồi đưa nguyên vẹn vào mọi request đến endpoint được bảo vệ ở downstream.

Pattern này gọi là *token relay*, và được Spring Cloud Gateway hỗ trợ sẵn dưới dạng filter, nên bạn không cần tự hiện thực gì. Khi filter được bật, Access Token được tự động đưa vào mọi request gửi đến một trong các ứng dụng downstream. Hình 12.2 minh họa cách pattern token relay hoạt động.

![Hình 12.2. Sau khi người dùng được xác thực, Edge Service relay Access Token đến Order Service để gọi các endpoint được bảo vệ thay mặt người dùng.](images/12-security-authorization-and-auditing/fig-02.png)

*Hình 12.2. Sau khi người dùng được xác thực, Edge Service relay Access Token đến Order Service để gọi các endpoint được bảo vệ thay mặt người dùng.*

Hãy xem cách cấu hình Access Token relay trong Edge Service.

> **Lưu ý**
>
> Access Token có thời hạn hiệu lực được cấu hình trong Keycloak, và nên ngắn nhất có thể để thu hẹp cửa sổ thời gian bị khai thác nếu token bị lộ. Độ dài chấp nhận được là 5 phút. Khi token hết hạn, OAuth2 Client có thể xin Authorization Server một token mới bằng một loại token thứ ba gọi là *Refresh Token* (cũng có thời hạn hiệu lực). Cơ chế refresh được Spring Security xử lý trong suốt, và tôi sẽ không mô tả thêm.

*ÁP DỤNG PATTERN TOKEN RELAY TRONG SPRING CLOUD GATEWAY*

Spring Cloud Gateway hiện thực pattern token relay dưới dạng filter. Trong dự án Edge Service (edge-service), mở file application.yml và thêm `TokenRelay` làm default filter, vì ta muốn áp dụng nó cho mọi route.

**Listing 12.1 Bật pattern token relay trong Spring Cloud Gateway**

```yaml
spring:
  cloud:
    gateway:
      default-filters:
        - SaveSession
        - TokenRelay  ❶
```

❶ Bật việc truyền Access Token khi gọi một service downstream

Khi filter được bật, Spring Cloud Gateway lo việc truyền đúng Access Token dưới dạng header `Authorization` trong mọi request gửi đi đến Catalog Service và Order Service. Ví dụ:

```text
GET /orders
Authorization: Bearer <access_token>
```

> **Lưu ý**
>
> Khác với ID Token vốn là JWT, framework OAuth2 không bắt buộc định dạng dữ liệu cho Access Token. Chúng có thể ở bất kỳ dạng nào dựa trên String. Tuy vậy, định dạng phổ biến nhất là JWT, nên đó là cách ta sẽ parse Access Token ở phía tiêu thụ (Catalog Service và Order Service).

Mặc định, Spring Security lưu Access Token của những người dùng đang được xác thực trong bộ nhớ. Khi bạn chạy nhiều instance của Edge Service (điều luôn đúng trong môi trường cloud production để đảm bảo high availability), bạn sẽ gặp vấn đề do ứng dụng có state. Ứng dụng cloud native nên stateless. Hãy khắc phục điều đó.

*LƯU ACCESS TOKEN TRONG REDIS*

Spring Security lưu Access Token trong một đối tượng `OAuth2AuthorizedClient` truy cập được qua bean `ServerOAuth2AuthorizedClientRepository`. Bản hiện thực mặc định của repository này lưu trữ theo chiến lược in-memory. Đó là điều khiến Edge Service thành một ứng dụng stateful. Làm sao giữ nó stateless và scalable?

Một cách đơn giản là lưu các đối tượng `OAuth2AuthorizedClient` trong web session thay vì trong bộ nhớ, để Spring Session tự động nhận lấy và lưu chúng vào Redis, giống như nó làm với ID Token. May mắn là framework đã cung cấp sẵn một bản hiện thực của interface `ServerOAuth2AuthorizedClientRepository` để lưu dữ liệu trong web session: `WebSessionServerOAuth2AuthorizedClientRepository`. Hình 12.3 minh họa mối liên hệ giữa tất cả các đối tượng vừa nêu.

![Hình 12.3. Các class chính tham gia việc lưu Access Token cho người dùng đang được xác thực trong Spring Security](images/12-security-authorization-and-auditing/fig-03.png)

*Hình 12.3. Các class chính tham gia việc lưu Access Token cho người dùng đang được xác thực trong Spring Security*

Trong dự án Edge Service, mở class `SecurityConfig` và định nghĩa một bean kiểu `ServerOAuth2AuthorizedClientRepository` bằng bản hiện thực lưu Access Token trong web session.

**Listing 12.2 Lưu các đối tượng `OAuth2AuthorizedClient` trong web session**

```java
@EnableWebFluxSecurity
public class SecurityConfig {

  @Bean  ❶
  ServerOAuth2AuthorizedClientRepository authorizedClientRepository() {
    return new WebSessionServerOAuth2AuthorizedClientRepository();
  }

  ...
}
```

❶ Định nghĩa một repository để lưu Access Token trong web session

> **Cảnh báo**
>
> Access Token được định nghĩa dưới dạng JWT cần được xử lý cẩn thận. Chúng là *bearer token*, nghĩa là bất kỳ ứng dụng nào cũng có thể dùng chúng trong HTTP request và được truy cập một OAuth2 Resource Server. Xử lý luồng OIDC/OAuth2 ở backend thay vì trong SPA mang lại security tốt hơn vì ta không để lộ token nào ra trình duyệt. Tuy nhiên, có thể còn những rủi ro khác phải quản lý, nên hãy cân nhắc kỹ các *trust boundary* (ranh giới tin cậy) của hệ thống.

Ở phần sau, bạn sẽ thấy cách bổ sung cho ID Token và Access Token để truyền thông tin về role của người dùng.

#### 12.1.2 Tùy chỉnh token và truyền role của người dùng

Cả ID Token lẫn Access Token đều có thể chứa các thông tin khác nhau về người dùng, được định dạng thành các *claim* trong JWT. Claim là các cặp key/value đơn giản ở định dạng JSON. Chẳng hạn, OpenID Connect định nghĩa một số claim chuẩn để mang thông tin về người dùng, như `given_name`, `family_name`, `preferred_username` và `email`. Việc truy cập các claim đó được kiểm soát qua *scope*, một cơ chế OAuth2 cung cấp để giới hạn dữ liệu mà OAuth2 Client được truy cập. Bạn có thể xem scope như role được gán cho ứng dụng thay vì cho người dùng. Ở chương trước, ta đã dùng Spring Security để biến Edge Service thành OAuth2 Client và cấu hình nó với scope `openid`. Scope đó cho Edge Service quyền truy cập danh tính của người dùng đã xác thực (được cung cấp trong claim `sub`).

Có lẽ bạn từng đăng nhập vào một website bên thứ ba bằng GitHub hoặc Google (social login dựa trên OAuth2). Nếu vậy, có thể bạn để ý rằng ngay sau bước xác thực, dịch vụ hiện yêu cầu thứ hai hỏi bạn đồng ý cho bên thứ ba truy cập những thông tin nào từ tài khoản GitHub hoặc Google của bạn. Chức năng đồng ý (consent) đó dựa trên scope, cấp cho bên thứ ba (OAuth2 Client) những quyền cụ thể tùy theo scope được gán.

Với Edge Service, ta có thể quyết định trước nó được cấp những scope nào. Phần này sẽ chỉ cách cấu hình một claim `roles` chứa danh sách role được gán cho người dùng đã xác thực. Sau đó bạn sẽ dùng scope `roles` để cho Edge Service truy cập claim đó và chỉ thị Keycloak đưa nó vào cả ID Token lẫn Access Token.

Trước khi đi tiếp, bạn cần có một container Keycloak đang chạy. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose và chạy lệnh sau:

```bash
$ docker-compose up -d polar-keycloak
```

Nếu bạn chưa làm theo từ đầu, có thể tham khảo Chapter12/12-begin/polar-deployment/docker/docker-compose.yml trong repository đi kèm.

> **Lưu ý**
>
> Sau này tôi sẽ cung cấp một file JSON để bạn nạp toàn bộ cấu hình khi khởi động container Keycloak mà không phải bận tâm về việc lưu trữ bền vững (như tôi đã làm ở chương trước). Nếu muốn đi thẳng theo cách thứ hai này, tôi vẫn mời bạn đọc hết phần này, vì nó cung cấp những thông tin thiết yếu bạn sẽ cần khi chuyển sang phần Spring Security của chương.

*CẤU HÌNH QUYỀN TRUY CẬP ROLE CỦA NGƯỜI DÙNG TRONG KEYCLOAK*

Keycloak được cấu hình sẵn một scope `roles` mà bạn có thể dùng để cho ứng dụng truy cập các role của người dùng nằm trong claim `roles`. Tuy nhiên, cách biểu diễn mặc định của danh sách role không tiện dùng lắm vì nó được định nghĩa là một đối tượng lồng nhau. Hãy thay đổi điều đó.

Khi Keycloak đã chạy, mở trình duyệt, truy cập http://localhost:8080, đăng nhập vào administration console bằng cùng thông tin đăng nhập định nghĩa trong file Docker Compose (`user`/`password`), và chọn realm `PolarBookshop`. Sau đó chọn Client Scopes ở menu bên trái. Trên trang mới (hình 12.4), bạn sẽ thấy danh sách mọi scope được cấu hình sẵn trong Keycloak, và có tùy chọn tạo scope mới. Trường hợp của ta, ta muốn tùy chỉnh scope `roles` có sẵn, nên hãy nhấn vào nó để mở phần cài đặt.

![Hình 12.4. Tạo và quản lý client scope](images/12-security-authorization-and-auditing/fig-04.png)

*Hình 12.4. Tạo và quản lý client scope*

Trên trang scope `roles`, mở tab Mappers. Đó là nơi bạn định nghĩa tập claim mà scope đang xét cho phép truy cập (tức *mapping*). Mặc định, Keycloak đã định nghĩa sẵn một số mapper để ánh xạ claim vào scope `roles`. Ta quan tâm đến mapper *realm roles*, ánh xạ các realm role của người dùng (gồm `employee` và `customer`) vào một claim JWT. Chọn mapper đó.

Trang cài đặt của mapper *realm roles* cung cấp vài tùy chọn để tùy chỉnh. Ta muốn thay đổi hai thứ:

- Tên claim trong token phải là `roles` thay vì `realm_access.roles` (tức là ta sẽ bỏ đối tượng lồng nhau).
- Claim `roles` phải được đưa vào cả ID Token lẫn Access Token, nên ta phải đảm bảo cả hai tùy chọn đều được bật. Ta cần cả hai vì Edge Service đọc claim từ ID Token, còn Catalog Service và Order Service đọc claim từ Access Token. Edge Service không phải audience dự định của Access Token, vốn được chuyển tiếp nguyên vẹn đến các ứng dụng downstream.

Hình 12.5 cho thấy cài đặt cuối cùng. Khi xong, nhấn Save.

![Hình 12.5. Cấu hình mapper để đưa các realm role của người dùng vào claim JWT roles](images/12-security-authorization-and-auditing/fig-05.png)

*Hình 12.5. Cấu hình mapper để đưa các realm role của người dùng vào claim JWT `roles`*

> **Lưu ý**
>
> Trong repository mã nguồn đi kèm sách, tôi đã đưa vào một file JSON để bạn nạp toàn bộ cấu hình khi khởi động container Keycloak về sau, gồm cả những thay đổi mới nhất liên quan đến role (Chapter12/12-end/polar-deployment/docker/keycloak/full-realm-config.json). Tôi khuyên bạn cập nhật định nghĩa container `polar-keycloak` trong Docker Compose để dùng file JSON mới này.

Trước khi sang phần tiếp theo, dừng mọi container đang chạy (`docker-compose down`).

*CẤU HÌNH QUYỀN TRUY CẬP ROLE CỦA NGƯỜI DÙNG TRONG SPRING SECURITY*

Keycloak giờ đã được cấu hình để trả về role của người dùng đã xác thực trong claim `roles` nằm trong cả ID Token lẫn Access Token. Tuy nhiên, claim `roles` chỉ được trả về nếu OAuth2 Client (Edge Service) yêu cầu scope `roles`.

Trong dự án Edge Service, mở file application.yml và cập nhật cấu hình Client Registration để thêm scope `roles`.

**Listing 12.3 Gán scope `roles` cho Edge Service**

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          keycloak:
            client-id: edge-service
            client-secret: polar-keycloak-secret
            scope: openid,roles  ❶
        provider:
          keycloak:
            issuer-uri: http://localhost:8080/realms/PolarBookshop
```

❶ Thêm “roles” vào danh sách scope để Edge Service truy cập được role của người dùng

Tiếp theo, bạn sẽ thấy cách trích role của người dùng đang được xác thực từ ID Token.

*TRÍCH ROLE CỦA NGƯỜI DÙNG TỪ ID TOKEN*

Ở chương trước, ta đã hardcode danh sách role của người dùng trong class `UserController` của dự án Edge Service vì chưa có chúng trong ID Token. Giờ đã có, hãy refactor phần hiện thực để lấy role của người dùng đang được xác thực từ class `OidcUser`, class cho ta truy cập các claim trong ID Token, gồm cả claim `roles` mới tinh.

**Listing 12.4 Trích danh sách role của người dùng từ ID Token qua `OidcUser`**

```java
@RestController
public class UserController {

  @GetMapping("user")
  public Mono<User> getUser(@AuthenticationPrincipal OidcUser oidcUser) {
    var user = new User(
      oidcUser.getPreferredUsername(),
      oidcUser.getGivenName(),
      oidcUser.getFamilyName(),
      oidcUser.getClaimAsStringList("roles")  ❶
    );
    return Mono.just(user);
  }
}
```

❶ Lấy claim “roles” và trích nó thành danh sách chuỗi

Cuối cùng, nhớ cập nhật phần thiết lập test trong `UserControllerTests` để ID Token giả chứa claim `roles`.

**Listing 12.5 Thêm danh sách `roles` vào ID Token giả**

```java
@WebFluxTest(UserController.class)
@Import(SecurityConfig.class)
class UserControllerTests {

  ...

  private SecurityMockServerConfigurers.OidcLoginMutator
    configureMockOidcLogin(User expectedUser)
  {
    return mockOidcLogin().idToken(builder -> {
      builder.claim(StandardClaimNames.PREFERRED_USERNAME,
        expectedUser.username());
      builder.claim(StandardClaimNames.GIVEN_NAME,
        expectedUser.firstName());
      builder.claim(StandardClaimNames.FAMILY_NAME,
        expectedUser.lastName());
      builder.claim("roles", expectedUser.roles());  ❶
    });
  }
}
```

❶ Thêm claim “roles” vào ID Token giả

Bạn có thể kiểm chứng các thay đổi là đúng bằng cách chạy lệnh sau:

```bash
$ ./gradlew test --tests UserControllerTests
```

> **Lưu ý**
>
> Claim `roles` cấu hình trong Keycloak sẽ chứa các role tùy chỉnh của ta (`employee` và `customer`) cùng với vài role khác do chính Keycloak quản lý và gán.

Đến giờ, ta đã cấu hình Keycloak đưa role của người dùng vào token và cập nhật Edge Service để relay Access Token đến các ứng dụng downstream. Giờ ta đã sẵn sàng bắt đầu bảo vệ Catalog Service và Order Service bằng Spring Security và OAuth2.

### 12.2 Bảo vệ API bằng Spring Security và OAuth2 (imperative)

Khi người dùng truy cập ứng dụng Polar Bookshop, Edge Service khởi tạo luồng xác thực OpenID Connect qua Keycloak và cuối cùng nhận một Access Token cho nó quyền truy cập các service downstream thay mặt người dùng đó.

Trong phần này và phần sau, bạn sẽ thấy cách bảo vệ Catalog Service và Order Service bằng việc yêu cầu Access Token hợp lệ mới được truy cập các endpoint được bảo vệ. Trong authorization framework OAuth2, chúng đóng vai OAuth2 Resource Server: các ứng dụng lưu giữ dữ liệu được bảo vệ mà người dùng có thể truy cập thông qua một bên thứ ba (Edge Service, trong ví dụ của ta).

OAuth2 Resource Server không xử lý xác thực người dùng. Chúng nhận một Access Token trong header `Authorization` của mỗi HTTP request. Sau đó chúng xác minh chữ ký và cấp quyền cho request theo nội dung của token. Ta đã cấu hình Edge Service gửi kèm Access Token khi route request xuống downstream. Giờ bạn sẽ thấy cách dùng token đó ở phía nhận. Phần này hướng dẫn bạn bảo vệ Catalog Service, được xây trên stack Spring imperative. Phần sau sẽ chỉ cách đạt kết quả tương tự trong Order Service, được xây trên stack Spring reactive.

#### 12.2.1 Bảo vệ Spring Boot với vai trò OAuth2 Resource Server

Bước đầu tiên để bảo vệ một ứng dụng Spring Boot dựa trên OAuth2 là thêm dependency vào Spring Boot starter chuyên dụng, bao gồm Spring Security và hỗ trợ OAuth2 cho Resource Server.

Trong dự án Catalog Service (catalog-service), mở file build.gradle và thêm dependency mới. Nhớ refresh hoặc reimport các dependency Gradle sau khi thêm.

**Listing 12.6 Thêm dependency cho Spring Security OAuth2 Resource Server**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-oauth2-resource-server'
}
```

Tiếp theo, hãy cấu hình việc tích hợp giữa Spring Security và Keycloak.

*CẤU HÌNH TÍCH HỢP GIỮA SPRING SECURITY VÀ KEYCLOAK*

Spring Security hỗ trợ bảo vệ endpoint bằng hai định dạng dữ liệu cho Access Token: JWT và opaque token. Ta sẽ làm việc với Access Token được định nghĩa dưới dạng JWT, tương tự như đã làm với ID Token. Bằng Access Token, Keycloak cấp cho Edge Service quyền truy cập các ứng dụng downstream thay mặt người dùng. Khi Access Token là JWT, ta còn có thể đưa thông tin liên quan về người dùng đã xác thực vào dưới dạng claim và dễ dàng truyền context này đến Catalog Service và Order Service. Ngược lại, opaque token sẽ buộc ứng dụng downstream phải liên hệ Keycloak mỗi lần để lấy thông tin gắn với token.

Cấu hình Spring Security để tích hợp với Keycloak làm OAuth2 Resource Server đơn giản hơn so với kịch bản OAuth2 Client. Khi làm việc với JWT, ứng dụng sẽ liên hệ Keycloak chủ yếu để lấy các public key cần thiết để xác minh chữ ký của token. Dùng property `issuer-uri`, tương tự như ta làm cho Edge Service, ta để ứng dụng tự khám phá endpoint của Keycloak nơi có thể tìm thấy các public key.

Hành vi mặc định là ứng dụng lấy public key theo kiểu lazy khi nhận HTTP request đầu tiên thay vì lúc khởi động, vì cả lý do hiệu năng lẫn coupling (bạn không cần Keycloak đang chạy khi khởi động ứng dụng). OAuth2 Authorization Server cung cấp public key của mình ở định dạng JSON Web Key (JWK). Tập hợp các public key gọi là *JWK Set*. Endpoint mà Keycloak dùng để expose các public key gọi là *JWK Set URI*. Spring Security sẽ tự động xoay vòng public key mỗi khi Keycloak cung cấp key mới.

Với mỗi request đến có Access Token trong header `Authorization`, Spring Security sẽ tự động kiểm tra chữ ký của token bằng các public key do Keycloak cung cấp và decode các claim của nó qua một đối tượng `JwtDecoder`, được auto-configure ở hậu trường.

Trong dự án Catalog Service (catalog-service), mở file application.yml và thêm cấu hình sau.

**Listing 12.7 Cấu hình Catalog Service làm OAuth2 Resource Server**

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:  ❶
          issuer-uri: http://localhost:8080/realms/PolarBookshop  ❷
```

❶ OAuth2 không bắt buộc định dạng dữ liệu cho Access Token, nên ta phải nói rõ lựa chọn của mình. Trường hợp này, ta muốn dùng JWT.

❷ URL Keycloak cung cấp thông tin về mọi endpoint OAuth2 liên quan của realm cụ thể

> **Lưu ý**
>
> Giải thích thuật toán mật mã dùng để ký Access Token nằm ngoài phạm vi sách này. Nếu muốn tìm hiểu thêm về mật mã học, bạn có thể tìm đọc *Real-World Cryptography* của David Wong (Manning, 2021).

Việc tích hợp giữa Catalog Service và Keycloak đã được thiết lập. Tiếp theo, bạn sẽ định nghĩa vài chính sách security cơ bản để bảo vệ các endpoint của ứng dụng.

*ĐỊNH NGHĨA CHÍNH SÁCH SECURITY CHO JWT AUTHENTICATION*

Với ứng dụng Catalog Service, ta muốn áp đặt các chính sách security sau:

- Request `GET` để lấy sách phải được cho phép mà không cần xác thực.
- Mọi request khác phải yêu cầu authentication.
- Ứng dụng phải được cấu hình làm OAuth2 Resource Server và dùng JWT authentication.
- Luồng xử lý JWT authentication phải stateless.

Hãy nói rõ hơn về chính sách cuối. Edge Service kích hoạt luồng xác thực người dùng và dựa vào web session để lưu những dữ liệu như ID Token và Access Token, vốn nếu không sẽ bị mất khi mỗi HTTP request kết thúc, buộc người dùng phải xác thực ở mỗi request. Để ứng dụng có thể scale, ta đã dùng Spring Session để lưu dữ liệu web session trong Redis và giữ ứng dụng stateless.

Khác với Edge Service, Catalog Service chỉ cần một Access Token để xác thực request. Vì token luôn được cung cấp trong mỗi HTTP request đến endpoint được bảo vệ, Catalog Service không cần lưu dữ liệu gì giữa các request. Ta gọi chiến lược này là *stateless authentication* hoặc *token-based authentication*. Ta dùng JWT làm Access Token, nên cũng có thể gọi là *JWT authentication*.

Giờ đến phần code. Trong dự án Catalog Service, tạo class mới `SecurityConfig` trong package `com.polarbookshop.catalogservice.config`. Tương tự như đã làm cho Edge Service, ta có thể dùng DSL do `HttpSecurity` cung cấp để dựng một `SecurityFilterChain` được cấu hình với các chính sách security cần thiết.

**Listing 12.8 Cấu hình chính sách security và JWT authentication**

```java
@EnableWebSecurity  ❶
public class SecurityConfig {

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    return http
      .authorizeHttpRequests(authorize -> authorize
        .mvcMatchers(HttpMethod.GET, "/", "/books/**")
          .permitAll()  ❷
        .anyRequest().authenticated()  ❸
      )
      .oauth2ResourceServer(
       OAuth2ResourceServerConfigurer::jwt  ❹
      )
      .sessionManagement(sessionManagement ->  ❺
        sessionManagement
          .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      .csrf(AbstractHttpConfigurer::disable)  ❻
      .build();
  }
}
```

❶ Bật hỗ trợ Spring MVC cho Spring Security

❷ Cho phép người dùng lấy lời chào và sách mà không cần xác thực

❸ Mọi request khác đều yêu cầu authentication.

❹ Bật hỗ trợ OAuth2 Resource Server với cấu hình mặc định dựa trên JWT (JWT authentication)

❺ Mỗi request phải kèm Access Token, nên không cần giữ session người dùng giữa các request. Ta muốn nó stateless.

❻ Vì chiến lược authentication là stateless và không liên quan đến client chạy trên trình duyệt, ta có thể an toàn tắt bảo vệ CSRF.

Hãy kiểm tra xem nó có hoạt động không. Trước tiên, cần khởi động các container Polar UI, Keycloak, Redis và PostgreSQL. Mở cửa sổ Terminal, chuyển đến thư mục chứa cấu hình Docker Compose (polar-deployment/docker) và chạy lệnh sau:

```bash
$ docker-compose up -d polar-ui polar-keycloak polar-redis polar-postgres
```

Sau đó chạy cả Edge Service lẫn Catalog Service (`./gradlew bootRun` ở mỗi dự án). Cuối cùng, mở trình duyệt và truy cập `http://localhost:9000`.

Đảm bảo bạn xem được danh sách sách trong catalog khi chưa xác thực, nhưng không thêm, cập nhật hay xóa được. Sau đó đăng nhập với tư cách Isabelle (`isabelle`/`password`). Cô ấy là nhân viên của nhà sách, nên phải được phép sửa sách trong catalog. Tiếp theo, đăng nhập với tư cách Bjorn (`bjorn`/`password`). Anh ấy là khách hàng, nên không được thay đổi gì trong catalog.

Bên dưới, ứng dụng Angular lấy role của người dùng từ endpoint `/user` do Edge Service expose và dùng chúng để chặn một số chức năng. Điều đó cải thiện trải nghiệm người dùng, nhưng không an toàn. Các endpoint thực sự do Catalog Service expose không xét đến role. Ta cần áp đặt role-based authorization. Đó là chủ đề của phần tiếp theo.

#### 12.2.2 Role-based access control với Spring Security và JWT

Đến giờ, khi nói về authorization, ta muốn nói đến việc cấp cho một OAuth2 Client (Edge Service) quyền truy cập một OAuth2 Resource Server (như Catalog Service) thay mặt người dùng. Giờ ta chuyển từ application authorization sang user authorization. Một người dùng đã xác thực được làm gì trong hệ thống?

Spring Security gắn mỗi người dùng đã xác thực với một danh sách đối tượng `GrantedAuthority` mô hình hóa các quyền hạn mà người dùng được cấp. Granted authority có thể dùng để biểu diễn permission chi tiết, role, hay thậm chí scope, và đến từ các nguồn khác nhau tùy chiến lược authentication. Các authority có sẵn qua đối tượng `Authentication` đại diện cho người dùng đã xác thực, được lưu trong `SecurityContext`.

Vì Catalog Service được cấu hình làm OAuth2 Resource Server và dùng JWT authentication, Spring Security tự động trích danh sách scope từ claim `scopes` của Access Token và dùng chúng làm granted authority cho người dùng tương ứng. Mỗi đối tượng `GrantedAuthority` dựng theo cách này sẽ có tên gồm tiền tố `SCOPE_` và giá trị scope.

Hành vi mặc định chấp nhận được trong nhiều tình huống mà scope được dùng để mô hình hóa permission, nhưng không hợp với trường hợp của ta, khi ta dựa vào role của người dùng để biết mỗi người có những đặc quyền gì. Ta muốn thiết lập chiến lược role-based access control (RBAC) dùng các role của người dùng được cung cấp trong claim `roles` của Access Token (xem hình 12.6). Trong phần này, tôi sẽ chỉ cách định nghĩa một converter tùy chỉnh cho Access Token để dựng danh sách đối tượng `GrantedAuthority` từ các giá trị trong claim `roles` và tiền tố `ROLE_`. Sau đó ta dùng các authority đó để định nghĩa quy tắc authorization cho các endpoint của Catalog Service.

![Hình 12.6. Cách các role của người dùng liệt kê trong Access Token (JWT) được chuyển thành các đối tượng GrantedAuthority mà Spring Security dùng cho RBAC](images/12-security-authorization-and-auditing/fig-06.png)

*Hình 12.6. Cách các role của người dùng liệt kê trong Access Token (JWT) được chuyển thành các đối tượng `GrantedAuthority` mà Spring Security dùng cho RBAC*

> **Lưu ý**
>
> Có thể bạn thắc mắc vì sao ta dùng tiền tố `SCOPE_` hay `ROLE_`. Vì granted authority có thể dùng để biểu diễn nhiều loại khác nhau (role, scope, permission), Spring Security dùng tiền tố để nhóm chúng. Ta sẽ dựa vào quy ước đặt tên mặc định này cho ví dụ Polar Bookshop, nhưng bạn có thể dùng tiền tố khác hoặc thậm chí không dùng tiền tố nào. Để biết thêm, hãy tham khảo tài liệu Spring Security (https://spring.io/projects/spring-security).

*TRÍCH ROLE CỦA NGƯỜI DÙNG TỪ ACCESS TOKEN*

Spring Security cung cấp class `JwtAuthenticationConverter` để ta định nghĩa chiến lược tùy chỉnh trích thông tin từ JWT. Trong trường hợp của ta, JWT là Access Token, và ta muốn cấu hình cách dựng các đối tượng `GrantedAuthority` từ các giá trị trong claim `roles`. Trong dự án Catalog Service (catalog-service), mở class `SecurityConfig` và định nghĩa một bean `JwtAuthenticationConverter` mới.

**Listing 12.9 Ánh xạ role từ JWT thành granted authority**

```java
@EnableWebSecurity
public class SecurityConfig {
  ...

  @Bean
  public JwtAuthenticationConverter jwtAuthenticationConverter() {
    var jwtGrantedAuthoritiesConverter =
      new JwtGrantedAuthoritiesConverter();  ❶
    jwtGrantedAuthoritiesConverter
      .setAuthorityPrefix("ROLE_");  ❷
    jwtGrantedAuthoritiesConverter
      .setAuthoritiesClaimName("roles");  ❸

    var jwtAuthenticationConverter =
      new JwtAuthenticationConverter();  ❹
    jwtAuthenticationConverter
      .setJwtGrantedAuthoritiesConverter(jwtGrantedAuthoritiesConverter);
    return jwtAuthenticationConverter;
  }
}
```

❶ Định nghĩa một converter để ánh xạ claim thành các đối tượng GrantedAuthority

❷ Áp tiền tố “ROLE_” cho mỗi role của người dùng

❸ Trích danh sách role từ claim roles

❹ Định nghĩa chiến lược để convert một JWT. Ta chỉ tùy chỉnh cách dựng granted authority từ nó.

Với bean này, Spring Security sẽ gắn một danh sách đối tượng `GrantedAuthority` với mỗi người dùng đã xác thực, và ta có thể dùng chúng để định nghĩa chính sách authorization.

*ĐỊNH NGHĨA CHÍNH SÁCH AUTHORIZATION DỰA TRÊN ROLE CỦA NGƯỜI DÙNG*

Các endpoint của Catalog Service phải được bảo vệ theo các chính sách sau:

- Mọi request `GET` gửi đến các endpoint `/`, `/books` hoặc `/books/{isbn}` phải được cho phép, kể cả không xác thực.
- Mọi request khác phải yêu cầu cả xác thực người dùng lẫn role `employee`.

Spring Security cung cấp một DSL dựa trên expression để định nghĩa chính sách authorization. Dạng tổng quát nhất là `hasAuthority("ROLE_employee")`, dùng để kiểm tra bất kỳ loại authority nào. Trong trường hợp của ta, authority là role, nên ta có thể dùng dạng mô tả rõ nhất là `hasRole("employee")` và bỏ tiền tố (được Spring Security thêm vào ở bên trong).

**Listing 12.10 Áp dụng RBAC để giới hạn quyền ghi cho người dùng có role `employee`**

```java
@EnableWebSecurity
public class SecurityConfig {

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    return http
      .authorizeHttpRequests(authorize -> authorize
        .mvcMatchers(HttpMethod.GET, "/", "/books/**")
          .permitAll()  ❶
          .anyRequest().hasRole("employee")  ❷
      )
      .oauth2ResourceServer(OAuth2ResourceServerConfigurer::jwt)
      .sessionManagement(sessionManagement -> sessionManagement
        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      .csrf(AbstractHttpConfigurer::disable)
      .build();
  }
  ...
}
```

❶ Cho phép người dùng lấy lời chào và sách mà không cần xác thực

❷ Mọi request khác không chỉ yêu cầu authentication mà còn cần role employee (tương đương authority ROLE_employee).

Giờ bạn có thể build lại và chạy Catalog Service (`./gradlew bootRun`) và thực hiện các luồng như trước. Lần này Catalog Service sẽ đảm bảo chỉ nhân viên nhà sách mới được thêm, cập nhật và xóa sách.

Cuối cùng, dừng các ứng dụng đang chạy (Ctrl-C) và container (`docker-compose down`).

> **Lưu ý**
>
> Để tìm hiểu thêm về kiến trúc authorization trong Spring Security và các chiến lược access control có sẵn, bạn có thể tham khảo Chương 7 và 8 của cuốn *Spring Security in Action* của Laurenţiu Spilcǎ (Manning, 2020), nơi chúng được giải thích rất chi tiết.

Tiếp theo, tôi sẽ hướng dẫn bạn vài kỹ thuật test security trong một ứng dụng Spring Boot imperative được cấu hình làm OAuth2 Resource Server.

#### 12.2.3 Test OAuth2 với Spring Security và Testcontainers

Khi nói đến security, viết autotest thường rất khó. May mắn là Spring Security cung cấp các tiện ích thuận tiện để kiểm chứng thiết lập security trong slice test.

Phần này sẽ chỉ cách viết slice test cho web slice dùng Access Token giả và integration test đầy đủ dựa trên một container Keycloak thật chạy qua Testcontainers.

Trước khi bắt đầu, ta cần thêm dependency mới cho Spring Security Test và Testcontainers Keycloak. Mở file build.gradle của dự án Catalog Service (catalog-service) và cập nhật như sau. Nhớ refresh hoặc reimport các dependency Gradle sau khi thêm.

**Listing 12.11 Thêm dependency để test Spring Security và Keycloak**

```groovy
ext {
  ...
  set('testKeycloakVersion', "2.3.0")  ❶
}

dependencies {
  ...
  testImplementation 'org.springframework.security:spring-security-test'
  testImplementation 'org.testcontainers:junit-jupiter'
  testImplementation "com.github.dasniko:testcontainers-keycloak:${testKeycloakVersion}"  ❷
}
```

❶ Phiên bản của Testcontainers Keycloak

❷ Cung cấp các tiện ích test Keycloak trên nền Testcontainers

*TEST REST CONTROLLER ĐƯỢC BẢO VỆ BẰNG @WEBMVCTEST VÀ SPRING SECURITY*

Trước hết, hãy cập nhật class `BookControllerMvcTests` để bao phủ các kịch bản mới, tùy theo authentication và authorization của người dùng. Chẳng hạn, ta có thể viết test case cho thao tác `DELETE` trong các tình huống sau:

- Người dùng đã xác thực và có role `employee`.
- Người dùng đã xác thực nhưng không có role `employee`.
- Người dùng chưa được xác thực.

Thao tác xóa chỉ cho phép nhân viên nhà sách, nên chỉ request đầu tiên trả về kết quả thành công.

Trong quá trình kiểm tra OAuth2 Access Token, Spring Security dựa vào các public key do Keycloak cung cấp để xác minh chữ ký JWT. Bên trong, framework cấu hình một bean `JwtDecoder` để decode và xác minh JWT bằng các key đó. Trong ngữ cảnh web slice test, ta có thể cung cấp một bean `JwtDecoder` giả (mock) để Spring Security bỏ qua việc tương tác với Keycloak (việc này ta sẽ kiểm chứng sau trong integration test đầy đủ).

**Listing 12.12 Kiểm chứng chính sách security ở web layer bằng slice test**

```java
@WebMvcTest(BookController.class)
@Import(SecurityConfig.class)  ❶
class BookControllerMvcTests {

  @Autowired
  MockMvc mockMvc;

  @MockBean
  JwtDecoder jwtDecoder;  ❷

  ...

  @Test
  void whenDeleteBookWithEmployeeRoleThenShouldReturn204()
    throws Exception
  {
    var isbn = "7373731394";
    mockMvc  ❸
      .perform(MockMvcRequestBuilders.delete("/books/" + isbn)
        .with(SecurityMockMvcRequestPostProcessors.jwt()
           .authorities(new SimpleGrantedAuthority("ROLE_employee"))))
      .andExpect(MockMvcResultMatchers.status().isNoContent());
  }

  @Test
  void whenDeleteBookWithCustomerRoleThenShouldReturn403()
    throws Exception
  {
    var isbn = "7373731394";
    mockMvc  ❹
      .perform(MockMvcRequestBuilders.delete("/books/" + isbn)
        .with(SecurityMockMvcRequestPostProcessors.jwt()
          .authorities(new SimpleGrantedAuthority("ROLE_customer"))))
      .andExpect(MockMvcResultMatchers.status().isForbidden());
  }

  @Test
  void whenDeleteBookNotAuthenticatedThenShouldReturn401()
    throws Exception
  {
    var isbn = "7373731394";
    mockMvc
      .perform(MockMvcRequestBuilders.delete("/books/" + isbn))
      .andExpect(MockMvcResultMatchers.status().isUnauthorized());
  }
}
```

❶ Import cấu hình security của ứng dụng

❷ Mock JwtDecoder để ứng dụng không cố gọi Keycloak lấy public key dùng để decode Access Token

❸ Thay đổi HTTP request bằng một Access Token giả định dạng JWT cho người dùng có role “employee”

❹ Thay đổi HTTP request bằng một Access Token giả định dạng JWT cho người dùng có role “customer”

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service và chạy các test mới thêm như sau:

```bash
$ ./gradlew test --tests BookControllerMvcTests
```

Cứ thoải mái thêm các web slice autotest để bao phủ request `GET`, `POST` và `PUT`. Để lấy ý tưởng, bạn có thể tham khảo mã nguồn đi kèm sách (Chapter12/12-end/catalog-service).

*INTEGRATION TEST VỚI @SPRINGBOOTTEST, SPRING SECURITY VÀ TESTCONTAINERS*

Các integration test ta viết ở những chương trước sẽ không còn chạy được vì hai lý do. Thứ nhất, mọi request `POST`, `PUT` và `DELETE` sẽ thất bại vì ta không cung cấp OAuth2 Access Token hợp lệ nào. Kể cả có cung cấp, cũng không có Keycloak nào đang chạy, thứ Spring Security cần để lấy các public key dùng để kiểm tra Access Token.

Bạn có thể kiểm chứng sự thất bại bằng cách chạy lệnh sau từ thư mục gốc của Catalog Service:

```bash
$ ./gradlew test --tests CatalogServiceApplicationTests
```

Ta đã thấy cách dùng Testcontainers để viết integration test với các data service như cơ sở dữ liệu PostgreSQL, giúp test đáng tin cậy hơn và đảm bảo environment parity. Trong phần này, ta làm tương tự cho Keycloak.

Hãy bắt đầu bằng việc cấu hình một container Keycloak qua Testcontainers. Mở class `CatalogServiceApplicationTests` và thêm thiết lập sau.

**Listing 12.13 Thiết lập cho một Keycloak test container**

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("integration")
@Testcontainers  ❶
class CatalogServiceApplicationTests {

  @Autowired
  private WebTestClient webTestClient;

  @Container  ❷
  private static final KeycloakContainer keycloakContainer =
    new KeycloakContainer("quay.io/keycloak/keycloak:19.0")
      .withRealmImportFile("test-realm-config.json");

  @DynamicPropertySource  ❸
  static void dynamicProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.security.oauth2.resourceserver.jwt.issuer-uri",
      () -> keycloakContainer.getAuthServerUrl() + "realms/PolarBookshop");
  }

  ...
}
```

❶ Bật việc tự động khởi động và dọn dẹp các test container

❷ Định nghĩa một container Keycloak cho việc test

❸ Ghi đè cấu hình Keycloak Issuer URI để trỏ đến instance Keycloak dùng cho test

Keycloak test container được khởi tạo bằng một file cấu hình tôi đã đưa vào repository đi kèm sách (Chapter12/12-end/catalog-service/src/test/resources/test-realm-config.json). Hãy sao chép nó vào thư mục src/test/resources của dự án Catalog Service (catalog-service).

Trong production, ta sẽ gọi Catalog Service qua Edge Service, service chịu trách nhiệm xác thực người dùng và relay Access Token đến các ứng dụng downstream. Giờ ta muốn test Catalog Service một cách cô lập và kiểm chứng các kịch bản authorization khác nhau. Vì vậy, trước tiên ta cần sinh vài Access Token để dùng khi gọi các endpoint Catalog Service đang được test.

Cấu hình Keycloak tôi cung cấp trong file JSON có định nghĩa một Client test (`polar-test`) để ta xác thực người dùng trực tiếp bằng username và mật khẩu, thay vì đi qua luồng dựa trên trình duyệt ta đã hiện thực trong Edge Service. Trong OAuth2, luồng như vậy gọi là *Password Grant*, và không được khuyến nghị dùng trong production. Trong phần sau, ta chỉ dùng nó cho mục đích test.

Hãy thiết lập `CatalogServiceApplicationTests` để xác thực với Keycloak với tư cách Isabelle và Bjorn, nhờ đó lấy được các Access Token cần để gọi các endpoint được bảo vệ của Catalog Service. Nhớ rằng Isabelle vừa là khách hàng vừa là nhân viên, còn Bjorn chỉ là khách hàng.

**Listing 12.14 Thiết lập để lấy Access Token cho test**

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("integration")
@Testcontainers
class CatalogServiceApplicationTests {
  private static KeycloakToken bjornTokens;
  private static KeycloakToken isabelleTokens;
  ...

  @BeforeAll
  static void generateAccessTokens() {
    WebClient webClient = WebClient.builder()  ❶
      .baseUrl(keycloakContainer.getAuthServerUrl()
        + "realms/PolarBookshop/protocol/openid-connect/token")
      .defaultHeader(HttpHeaders.CONTENT_TYPE,
        MediaType.APPLICATION_FORM_URLENCODED_VALUE)
      .build();

      isabelleTokens = authenticateWith(  ❷
        "isabelle", "password", webClient);
      bjornTokens = authenticateWith(  ❸
        "bjorn", "password", webClient);
  }

  private static KeycloakToken authenticateWith(
    String username, String password, WebClient webClient
  ) {
    return webClient
      .post()
      .body(  ❹
        BodyInserters.fromFormData("grant_type", "password")
        .with("client_id", "polar-test")
        .with("username", username)
        .with("password", password)
      )
      .retrieve()
      .bodyToMono(KeycloakToken.class)
      .block();  ❺
  }

  private record KeycloakToken(String accessToken) {
    @JsonCreator  ❻
    private KeycloakToken(
      @JsonProperty("access_token") final String accessToken
    ) {
      this.accessToken = accessToken;
    }
  }
}
```

❶ Một WebClient dùng để gọi Keycloak

❷ Xác thực với tư cách Isabelle và lấy một Access Token

❸ Xác thực với tư cách Bjorn và lấy một Access Token

❹ Dùng luồng Password Grant để xác thực trực tiếp với Keycloak

❺ Block cho đến khi có kết quả. Đây là cách ta dùng WebClient theo kiểu imperative thay vì reactive.

❻ Chỉ thị Jackson dùng constructor này khi deserialize JSON thành đối tượng KeycloakToken

Cuối cùng, ta có thể cập nhật các test case trong `CatalogServiceApplicationTests` để bao phủ vài kịch bản authentication và authorization. Chẳng hạn, ta có thể viết test case cho thao tác `POST` trong các tình huống sau:

- Người dùng đã xác thực và có role `employee` (mở rộng test case hiện có).
- Người dùng đã xác thực nhưng không có role `employee` (test case mới).
- Người dùng chưa được xác thực (test case mới).

> **Lưu ý**
>
> Trong ngữ cảnh OAuth2 Resource Server, authentication nghĩa là token authentication. Ở đây, nó diễn ra bằng việc cung cấp Access Token trong header `Authorization` của mỗi HTTP request.

Thao tác tạo chỉ cho phép nhân viên nhà sách, nên chỉ request đầu tiên trả về kết quả thành công.

**Listing 12.15 Kiểm chứng các kịch bản security trong integration test**

```java
@Test
void whenPostRequestThenBookCreated() {
  var expectedBook = Book.of("1231231231", "Title", "Author",
    9.90, "Polarsophia");

  webTestClient.post().uri("/books")
    .headers(headers ->  ❶
      headers.setBearerAuth(isabelleTokens.accessToken()))
    .bodyValue(expectedBook)
    .exchange()
    .expectStatus().isCreated()  ❷
    .expectBody(Book.class).value(actualBook -> {
      assertThat(actualBook).isNotNull();
      assertThat(actualBook.isbn()).isEqualTo(expectedBook.isbn());
    });
}

 @Test
 void whenPostRequestUnauthorizedThen403() {
  var expectedBook = Book.of("1231231231", "Title", "Author",
    9.90, "Polarsophia");

  webTestClient.post().uri("/books")
    .headers(headers ->  ❸
      headers.setBearerAuth(bjornTokens.accessToken()))
    .bodyValue(expectedBook)
    .exchange()
    .expectStatus().isForbidden();  ❹
}

@Test
void whenPostRequestUnauthenticatedThen401() {
  var expectedBook = Book.of("1231231231", "Title", "Author",
    9.90, "Polarsophia");

  webTestClient.post().uri("/books")  ❺
    .bodyValue(expectedBook)
    .exchange()
    .expectStatus().isUnauthorized();  ❻
}
```

❶ Gửi request thêm sách vào catalog với tư cách người dùng nhân viên đã xác thực (Isabelle)

❷ Sách đã được tạo thành công (201).

❸ Gửi request thêm sách vào catalog với tư cách người dùng khách hàng đã xác thực (Bjorn)

❹ Sách không được tạo vì người dùng không có đúng quyền, không có role “employee” (403).

❺ Gửi request thêm sách vào catalog với tư cách người dùng chưa xác thực

❻ Sách không được tạo vì người dùng chưa được xác thực (401).

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service và chạy các test mới thêm như sau:

```bash
$ ./gradlew test --tests CatalogServiceApplicationTests
```

Vẫn còn test thất bại. Hãy cập nhật chúng bằng cách đưa đúng Access Token (của Isabelle hoặc Bjorn) vào mọi request `POST`, `PUT` hoặc `DELETE`, như bạn đã học ở ví dụ trước. Khi xong, chạy lại test và kiểm chứng tất cả đều thành công. Để lấy ý tưởng, bạn có thể tham khảo mã nguồn đi kèm sách (Chapter12/12-end/catalog-service).

### 12.3 Bảo vệ API bằng Spring Security và OAuth2 (reactive)

Bảo vệ các ứng dụng Spring Boot reactive như Order Service tương tự như ta đã làm cho Catalog Service. Spring Security cung cấp các abstraction trực quan và nhất quán trên cả hai stack, giúp dễ dàng chuyển từ stack này sang stack kia.

Trong phần này, tôi sẽ hướng dẫn bạn cấu hình Order Service làm OAuth2 Resource Server, bật JWT authentication và định nghĩa chính sách security cho các web endpoint.

#### 12.3.1 Bảo vệ Spring Boot với vai trò OAuth2 Resource Server

Dependency Spring Boot starter bao gồm Spring Security và hỗ trợ OAuth2 cho Resource Server là như nhau cho cả ứng dụng imperative lẫn reactive. Trong dự án Order Service (order-service), mở file build.gradle và thêm dependency mới. Nhớ refresh hoặc reimport các dependency Gradle sau khi thêm.

**Listing 12.16 Thêm dependency cho Spring Security OAuth2 Resource Server**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-oauth2-resource-server'
}
```

Tiếp theo, ta sẽ cấu hình việc tích hợp giữa Spring Security và Keycloak.

*CẤU HÌNH TÍCH HỢP GIỮA SPRING SECURITY VÀ KEYCLOAK*

Chiến lược tích hợp Spring Security với Keycloak sẽ tương tự như ta đã làm trong Catalog Service. Mở dự án Order Service (order-service) và cập nhật file application.yml với cấu hình sau.

**Listing 12.17 Cấu hình Order Service làm OAuth2 Resource Server**

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:  ❶
          issuer-uri: http://localhost:8080/realms/PolarBookshop  ❷
```

❶ OAuth2 không bắt buộc định dạng dữ liệu cho Access Token, nên ta phải nói rõ lựa chọn của mình. Trường hợp này, ta muốn dùng JWT.

❷ URL Keycloak cung cấp thông tin về mọi endpoint OAuth2 liên quan của realm cụ thể

Việc tích hợp giữa Order Service và Keycloak đã được thiết lập. Tiếp theo, ta sẽ định nghĩa các chính sách security cần thiết để bảo vệ các endpoint của ứng dụng.

*ĐỊNH NGHĨA CHÍNH SÁCH SECURITY CHO JWT AUTHENTICATION*

Với ứng dụng Order Service, ta muốn áp đặt các chính sách security sau:

- Mọi request đều phải yêu cầu authentication.
- Ứng dụng phải được cấu hình làm OAuth2 Resource Server và dùng JWT authentication.
- Luồng xử lý JWT authentication phải stateless.

Có hai khác biệt chính so với những gì ta làm trong Catalog Service:

- Cú pháp reactive hơi khác so với bản imperative tương ứng, nhất là phần áp đặt JWT authentication (stateless).
- Ta không trích role của người dùng từ Access Token vì các endpoint không có yêu cầu đặc biệt tùy theo role.

Trong dự án Order Service, tạo class `SecurityConfig` trong package mới `com.polarbookshop.orderservice.config`. Sau đó dùng DSL do `ServerHttpSecurity` cung cấp để dựng một `SecurityWebFilterChain` được cấu hình với các chính sách security cần thiết.

**Listing 12.18 Cấu hình chính sách security và JWT authentication cho Order Service**

```java
@EnableWebFluxSecurity  ❶
public class SecurityConfig {

  @Bean
  SecurityWebFilterChain filterChain(ServerHttpSecurity http) {
    return http
      .authorizeExchange(exchange -> exchange
        .anyExchange().authenticated()  ❷
      )
      .oauth2ResourceServer(  ❸
        ServerHttpSecurity.OAuth2ResourceServerSpec::jwt)
      .requestCache(requestCacheSpec ->  ❹
        requestCacheSpec.requestCache(NoOpServerRequestCache.getInstance()))
      .csrf(ServerHttpSecurity.CsrfSpec::disable)  ❺
      .build();
  }
}
```

❶ Bật hỗ trợ Spring WebFlux cho Spring Security

❷ Mọi request đều yêu cầu authentication.

❸ Bật hỗ trợ OAuth2 Resource Server với cấu hình mặc định dựa trên JWT (JWT authentication)

❹ Mỗi request phải kèm Access Token, nên không cần giữ session cache giữa các request. Ta muốn nó stateless.

❺ Vì chiến lược authentication là stateless và không liên quan đến client chạy trên trình duyệt, ta có thể an toàn tắt bảo vệ CSRF.

Hãy kiểm tra xem nó có hoạt động không. Trước tiên, ta cần chạy các backing service (Polar UI, Keycloak, Redis, RabbitMQ và PostgreSQL). Mở cửa sổ Terminal, chuyển đến thư mục chứa cấu hình Docker Compose (polar-deployment/docker) và chạy lệnh sau:

```bash
$ docker-compose up -d polar-ui polar-keycloak polar-redis \
    polar-rabbitmq polar-postgres
```

Sau đó chạy Edge Service, Catalog Service và Order Service trên JVM (`./gradlew bootRun` ở mỗi dự án). Cuối cùng, mở trình duyệt và truy cập http://localhost:9000.

Vì Order Service không có yêu cầu đặc biệt tùy theo role người dùng, bạn có thể đăng nhập bằng Isabelle (`isabelle`/`password`) hoặc Bjorn (`bjorn`/`password`). Sau đó chọn một cuốn sách trong catalog và gửi đơn đặt nó. Vì đã xác thực, bạn được phép tạo đơn hàng. Khi xong, bạn có thể vào trang Orders để xem tất cả đơn hàng đã gửi.

“Khoan đã! Ý anh là sao, tất cả đơn hàng đã gửi?” Tôi mừng là bạn hỏi. Hiện tại, mỗi người đều xem được đơn hàng của mọi người dùng. Đừng lo! Ta sẽ sửa điều đó ở phần sau của chương.

Tuy nhiên, trước khi làm vậy, ta cần bàn cách test các chính sách security mới của Order Service. Dừng các ứng dụng đang chạy (Ctrl-C) và container (`docker-compose down`). Phần sau sẽ chỉ cách test security trong một ứng dụng reactive.

#### 12.3.2 Test OAuth2 với Spring Security và Testcontainers

Test các ứng dụng Spring Boot reactive được bảo vệ tương tự như test ứng dụng imperative. Trước khi bắt đầu, ta cần thêm dependency mới cho Spring Security Test và Testcontainers Keycloak. Dependency bổ sung hỗ trợ JUnit5 cho Testcontainers đã có sẵn. Mở file build.gradle và cập nhật như sau. Nhớ refresh và reimport các dependency Gradle sau khi thêm.

**Listing 12.19 Thêm dependency để test Spring Security và Keycloak**

```groovy
ext {
  ...
  set('testKeycloakVersion', "2.3.0")  ❶
}

dependencies {
  ...
  testImplementation 'org.springframework.security:spring-security-test'
  testImplementation 'org.testcontainers:junit-jupiter'
  testImplementation "com.github.dasniko:testcontainers-keycloak:${testKeycloakVersion}"  ❷
}
```

❶ Phiên bản của Testcontainers Keycloak

❷ Cung cấp các tiện ích test Keycloak trên nền Testcontainers

Ta có thể hiện thực integration test đầy đủ bằng `@SpringBootTest` và Testcontainers Keycloak. Vì thiết lập giống như với Catalog Service, tôi sẽ không trình bày các test đó ở đây, nhưng bạn có thể tìm thấy chúng trong repository đi kèm sách (Chapter12/12-end/order-service/src/test). Hãy đảm bảo bạn cập nhật các integration test đó, nếu không build ứng dụng sẽ thất bại.

Trong phần này, ta sẽ test web slice của một ứng dụng reactive khi các endpoint được bảo vệ, tương tự như đã làm với Catalog Service.

*TEST REST CONTROLLER ĐƯỢC BẢO VỆ BẰNG @WEBFLUXTEST VÀ SPRING SECURITY*

Ta đã viết autotest trong `OrderControllerWebFluxTests` cho web slice bằng `@WebFluxTest`. Giờ hãy xem cách cập nhật chúng để tính đến security.

Trong quá trình kiểm tra OAuth2 Access Token, Spring Security dựa vào các public key do Keycloak cung cấp để xác minh chữ ký JWT. Bên trong, framework cấu hình một bean `ReactiveJwtDecoder` để decode và xác minh JWT bằng các key đó. Trong ngữ cảnh web slice test, ta có thể cung cấp một bean `ReactiveJwtDecoder` giả để Spring Security bỏ qua việc tương tác với Keycloak (việc này sẽ được kiểm chứng bằng integration test đầy đủ).

**Listing 12.20 Kiểm chứng chính sách security ở web layer bằng slice test**

```java
@WebFluxTest(OrderController.class)
@Import(SecurityConfig.class)  ❶
class OrderControllerWebFluxTests {

  @Autowired
  WebTestClient webClient;

  @MockBean
  OrderService orderService;

  @MockBean
  ReactiveJwtDecoder reactiveJwtDecoder;  ❷

  @Test
  void whenBookNotAvailableThenRejectOrder() {
    var orderRequest = new OrderRequest("1234567890", 3);
    var expectedOrder = OrderService.buildRejectedOrder(
     orderRequest.isbn(), orderRequest.quantity());
    given(orderService.submitOrder(
     orderRequest.isbn(), orderRequest.quantity()))
        .willReturn(Mono.just(expectedOrder));

    webClient
      .mutateWith(SecurityMockServerConfigurers
        .mockJwt()  ❸
        .authorities(new SimpleGrantedAuthority("ROLE_customer")))
      .post()
      .uri("/orders/")
      .bodyValue(orderRequest)
      .exchange()
      .expectStatus().is2xxSuccessful()
      .expectBody(Order.class).value(actualOrder -> {
        assertThat(actualOrder).isNotNull();
        assertThat(actualOrder.status()).isEqualTo(OrderStatus.REJECTED);
      });
   }
}
```

❶ Import cấu hình security của ứng dụng

❷ Mock ReactiveJwtDecoder để ứng dụng không cố gọi Keycloak lấy public key dùng để decode Access Token

❸ Thay đổi HTTP request bằng một Access Token giả định dạng JWT cho người dùng có role “customer”

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Order Service và chạy các test mới thêm như sau:

```bash
$ ./gradlew test --tests OrderControllerWebFluxTests
```

Như mọi khi, bạn có thể tìm thêm ví dụ test trong repository mã nguồn đi kèm sách (Chapter12/12-end/order-service).

### 12.4 Bảo vệ và audit dữ liệu với Spring Security và Spring Data

Đến giờ, ta đã xem cách bảo vệ các API do ứng dụng Spring Boot expose và xử lý các vấn đề như authentication và authorization. Còn dữ liệu thì sao? Khi đã có Spring Security, bạn cũng có thể bảo vệ business layer và data layer.

Về business logic, bạn có thể bật tính năng method security để kiểm tra authentication hoặc authorization của người dùng trực tiếp trên các business method, dùng các annotation như `@PreAuthorize`. Trong hệ thống Polar Bookshop, business layer không phức tạp đến mức cần thêm chính sách security, nên tôi sẽ không mô tả phần đó.

> **Lưu ý**
>
> Để tìm hiểu thêm cách dùng method authentication và authorization, hãy tham khảo Chương 8 của cuốn *Spring Security in Action* của Laurenţiu Spilcǎ (Manning, 2020), nơi các chủ đề đó được giải thích rất chi tiết.

Mặt khác, data layer cần thêm một số việc để giải quyết hai vấn đề chính:

- Làm sao biết người dùng nào đã tạo dữ liệu nào? Ai sửa nó lần cuối?
- Làm sao đảm bảo mỗi người dùng chỉ truy cập được đơn đặt sách của chính mình?

Phần này sẽ giải quyết cả hai vấn đề. Trước tiên, tôi giải thích cách bật auditing cho thao tác của người dùng trên dữ liệu ở cả Catalog Service lẫn Order Service. Sau đó tôi đưa bạn qua những thay đổi cần thiết trong Order Service để giữ dữ liệu riêng tư.

#### 12.4.1 Audit dữ liệu với Spring Security và Spring Data JDBC

Hãy bắt đầu với Catalog Service, nơi data layer được hiện thực bằng Spring Data JDBC. Ở Chương 5, bạn đã học cách bật JDBC data auditing, và đã cấu hình nó để lưu cả ngày tạo lẫn ngày sửa lần cuối cho mỗi data entity. Trên nền đó, giờ ta có thể mở rộng phạm vi audit để gồm cả username của người tạo entity và người sửa nó lần cuối.

Trước hết, ta cần cho Spring Data biết lấy thông tin về người dùng đang được xác thực ở đâu. Ở chương trước, bạn đã biết Spring Security lưu thông tin về người dùng đã xác thực trong một đối tượng `Authentication`, đối tượng này nằm trong `SecurityContext` truy cập được qua `SecurityContextHolder`. Ta có thể dùng hệ phân cấp đối tượng đó để chỉ định cách trích principal cho Spring Data.

*ĐỊNH NGHĨA AUDITOR ĐỂ GHI LẠI AI ĐÃ TẠO HOẶC CẬP NHẬT MỘT JDBC DATA ENTITY*

Trong dự án Catalog Service (catalog-service), mở class `DataConfig`. Đó là nơi ta đã dùng annotation `@EnableJdbcAuditing` để bật data auditing. Giờ ta cũng sẽ định nghĩa một bean `AuditorAware` trả về principal, tức người dùng đang được xác thực.

**Listing 12.21 Cấu hình user auditing trong Spring Data JDBC**

```java
@Configuration
@EnableJdbcAuditing  ❶
public class DataConfig {

  @Bean
  AuditorAware<String> auditorAware() {  ❷
    return () -> Optional
      .ofNullable(SecurityContextHolder.getContext())  ❸
      .map(SecurityContext::getAuthentication)  ❹
      .filter(Authentication::isAuthenticated)  ❺
      .map(Authentication::getName);  ❻
  }
}
```

❶ Bật entity auditing trong Spring Data JDBC

❷ Trả về người dùng đang được xác thực cho mục đích auditing

❸ Trích đối tượng SecurityContext của người dùng đang được xác thực từ SecurityContextHolder

❹ Trích đối tượng Authentication của người dùng đang được xác thực từ SecurityContext

❺ Xử lý trường hợp người dùng chưa được xác thực nhưng đang thao tác dữ liệu. Vì ta đã bảo vệ mọi endpoint, trường hợp này không bao giờ xảy ra, nhưng ta vẫn đưa vào cho đầy đủ.

❻ Trích username của người dùng đang được xác thực từ đối tượng Authentication

*THÊM AUDIT METADATA VỀ NGƯỜI DÙNG ĐÃ TẠO HOẶC CẬP NHẬT MỘT JDBC DATA ENTITY*

Khi một bean `AuditorAware` được định nghĩa và auditing được bật, Spring Data sẽ dùng nó để trích principal. Trong trường hợp của ta, đó là username của người dùng đang được xác thực, biểu diễn dưới dạng `String`. Sau đó ta có thể dùng `@CreatedBy` và `@LastModifiedBy` để gắn annotation cho hai field mới trong record `Book`. Spring Data sẽ tự động điền chúng mỗi khi thao tác tạo hoặc cập nhật được thực hiện trên entity.

**Listing 12.22 Các field để ghi audit metadata về người dùng trong một JDBC entity**

```java
public record Book (
  ...

  @CreatedBy  ❶
  String createdBy,

  @LastModifiedBy  ❷
  String lastModifiedBy,

){
  public static Book of(String isbn, String title, String author,
    Double price, String publisher
  ) {
    return new Book(null, isbn, title, author, price, publisher,
      null, null, null, null, 0);
  }
}
```

❶ Ai đã tạo entity

❷ Ai sửa entity lần cuối

Sau khi thêm các field mới, ta cần cập nhật một số class dùng all-args constructor của `Book`, giờ đòi hỏi truyền giá trị cho `createdBy` và `lastModifiedBy`.

Class `BookService` chứa logic cập nhật sách. Mở nó ra và sửa phương thức `editBookDetails()` để đảm bảo audit metadata được truyền đúng khi gọi data layer.

**Listing 12.23 Đưa audit metadata hiện có vào khi cập nhật sách**

```java
@Service
public class BookService {
  ...

  public Book editBookDetails(String isbn, Book book) {
    return bookRepository.findByIsbn(isbn)
      .map(existingBook -> {
        var bookToUpdate = new Book(
          existingBook.id(),
          existingBook.isbn(),
          book.title(),
          book.author(),
          book.price(),
          book.publisher(),
          existingBook.createdDate(),
          existingBook.lastModifiedDate(),
          existingBook.createdBy(),  ❶
          existingBook.lastModifiedBy(),  ❷
          existingBook.version());
          return bookRepository.save(bookToUpdate);
      })
      .orElseGet(() -> addBookToCatalog(book));
  }
}
```

❶ Ai đã tạo entity

❷ Ai cập nhật entity lần cuối

Tôi để bạn tự cập nhật các autotest theo cách tương tự. Bạn cũng có thể mở rộng các test trong `BookJsonTests` để kiểm chứng việc serialize và deserialize các field mới. Để tham khảo, bạn có thể xem Chapter12/12-end/catalog-service trong repository đi kèm sách. Hãy đảm bảo bạn cập nhật các test dùng constructor `Book()`, nếu không build ứng dụng sẽ thất bại.

*VIẾT FLYWAY MIGRATION ĐỂ THÊM AUDIT METADATA MỚI VÀO SCHEMA*

Vì đã thay đổi entity model, ta cần cập nhật database schema tương ứng. Hãy giả sử Catalog Service đã chạy trong production, nên ta cần một Flyway migration để cập nhật schema trong bản release tiếp theo. Ở Chương 5, ta đã giới thiệu Flyway để thêm version control cho cơ sở dữ liệu. Mỗi thay đổi schema phải được đăng ký thành một migration, đảm bảo schema tiến hóa vững chắc và tái lập được.

Mọi thay đổi database schema cũng nên backward compatible để hỗ trợ các chiến lược deployment phổ biến của ứng dụng cloud native, như rolling upgrade, blue/green deployment hay canary release (chủ đề ta sẽ đề cập ở Chương 15). Trong trường hợp này, ta cần thêm cột mới vào bảng `book`. Miễn là không bắt buộc chúng, thay đổi này sẽ backward compatible. Sau khi ta đổi schema, mọi instance đang chạy của bản release trước của Catalog Service vẫn hoạt động không lỗi, chỉ đơn giản bỏ qua các cột mới.

Trong thư mục src/main/resources/db/migration của dự án Catalog Service, tạo script migration mới `V3__Add_user_audit.sql` để thêm hai cột mới vào bảng `book`. Đảm bảo bạn gõ hai dấu gạch dưới sau số phiên bản.

**Listing 12.24 Thêm audit metadata mới vào bảng `book`**

```sql
ALTER TABLE book
  ADD COLUMN created_by varchar(255);  ❶
ALTER TABLE book
  ADD COLUMN last_modified_by varchar(255);  ❷
```

❶ Thêm cột chứa username của người đã tạo hàng.

❷ Thêm cột chứa username của người cập nhật hàng lần cuối.

Trong lúc ứng dụng khởi động, Flyway sẽ tự động duyệt qua mọi script migration và áp dụng những script chưa được áp dụng.

Trade-off của việc bắt buộc thay đổi backward compatible là giờ ta phải coi hai field là tùy chọn, trong khi ta cần chúng luôn được điền và có thể không qua được validation nếu trống. Đó là vấn đề phổ biến, giải quyết được qua hai bản release liên tiếp của ứng dụng:

1. Ở bản release đầu, bạn thêm các cột mới dạng tùy chọn và hiện thực một data migration để điền các cột mới cho toàn bộ dữ liệu hiện có. Với Catalog Service, bạn có thể dùng một giá trị quy ước để biểu thị rằng ta không biết ai đã tạo hay cập nhật entity, như `unknown` hoặc `anonymous`.
2. Ở bản release thứ hai, bạn có thể tạo migration mới để cập nhật schema một cách an toàn và đặt các cột mới thành bắt buộc.

Tôi để bạn tự làm nếu muốn. Nếu quan tâm đến việc hiện thực data migration, tôi khuyên bạn xem tài liệu chính thức của Flyway ([https://flywaydb.org](https://flywaydb.org/)).

Ở phần sau, bạn sẽ thấy cách test auditing liên quan đến người dùng trong Spring Data JDBC.

#### 12.4.2 Test data auditing với Spring Data và @WithMockUser

Khi test security ở data layer, ta không quan tâm chiến lược authentication nào được áp dụng. Điều duy nhất ta cần biết là thao tác có được thực hiện trong ngữ cảnh một request đã xác thực hay không.

Dự án Spring Security Test cung cấp annotation `@WithMockUser` tiện dụng để ta đặt trên test case, khiến chúng chạy trong một context đã xác thực. Bạn cũng có thể thêm thông tin về người dùng giả. Vì đang test auditing, ta muốn định nghĩa ít nhất một username để dùng làm principal.

Hãy mở rộng class `BookRepositoryJdbcTests` với các test case mới bao phủ data auditing theo người dùng.

**Listing 12.25 Test data auditing khi người dùng được xác thực hoặc không**

```java
@DataJdbcTest
@Import(DataConfig.class)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("integration")
class BookRepositoryJdbcTests {

  ...

  @Test  ❶
  void whenCreateBookNotAuthenticatedThenNoAuditMetadata() {
    var bookToCreate = Book.of("1232343456", "Title",
      "Author", 12.90, "Polarsophia");
    var createdBook = bookRepository.save(bookToCreate);

    assertThat(createdBook.createdBy()).isNull();  ❷
    assertThat(createdBook.lastModifiedBy()).isNull();
  }

  @Test
  @WithMockUser("john")  ❸
  void whenCreateBookAuthenticatedThenAuditMetadata() {
    var bookToCreate = Book.of("1232343457", "Title",
      "Author", 12.90, "Polarsophia");
    var createdBook = bookRepository.save(bookToCreate);

    assertThat(createdBook.createdBy())
      .isEqualTo("john");  ❹
    assertThat(createdBook.lastModifiedBy())
      .isEqualTo("john");
  }
}
```

❶ Test case này được thực thi trong context chưa xác thực.

❷ Không có dữ liệu audit khi không có người dùng đã xác thực

❸ Test case này được thực thi trong context đã xác thực cho người dùng “john”.

❹ Có dữ liệu audit khi có người dùng đã xác thực

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service và chạy các test mới thêm như sau:

```bash
$ ./gradlew test --tests BookRepositoryJdbcTests
```

Nếu gặp lỗi, có thể do bạn chưa cập nhật các test case dùng constructor `Book()`. Ta đã thêm field mới vào domain model, nên nhớ cập nhật cả các test case đó.

#### 12.4.3 Bảo vệ dữ liệu người dùng với Spring Security và Spring Data R2DBC

Tương tự như đã làm trong Catalog Service, phần này sẽ chỉ cách thêm data auditing theo người dùng trong Order Service. Nhờ các abstraction do Spring Data và Spring Security cung cấp, phần hiện thực không khác mấy, dù ta đang dùng Spring Data R2DBC và Spring reactive.

Ngoài data auditing, Order Service còn một yêu cầu quan trọng nữa. Người dùng chỉ được truy cập đơn hàng của chính mình. Ta cần đảm bảo tính riêng tư của toàn bộ dữ liệu đó. Phần này cũng sẽ đưa bạn qua những thay đổi cần thiết để đạt được kết quả ấy.

*ĐỊNH NGHĨA AUDITOR ĐỂ GHI LẠI AI ĐÃ TẠO HOẶC CẬP NHẬT MỘT R2DBC DATA ENTITY*

Trong trường hợp này, ta cũng cần cho Spring Data biết lấy thông tin về người dùng đang được xác thực ở đâu. Vì đây là ứng dụng reactive, lần này ta sẽ lấy đối tượng `SecurityContext` của principal từ `ReactiveSecurityContextHolder`.

Trong dự án Order Service (order-service), mở class `DataConfig` và thêm một bean `ReactiveAuditorAware` trả về username của người dùng đang được xác thực.

**Listing 12.26 Cấu hình user auditing trong Spring Data R2DBC**

```java
@Configuration
@EnableR2dbcAuditing  ❶
public class DataConfig {

  @Bean
  ReactiveAuditorAware<String> auditorAware() {  ❷
    return () ->
      ReactiveSecurityContextHolder.getContext()  ❸
        .map(SecurityContext::getAuthentication)  ❹
        .filter(Authentication::isAuthenticated)  ❺
        .map(Authentication::getName);  ❻
  }
}
```

❶ Bật entity auditing trong Spring Data R2DBC

❷ Trả về người dùng đang được xác thực cho mục đích auditing

❸ Trích đối tượng SecurityContext của người dùng đang được xác thực từ ReactiveSecurityContextHolder

❹ Trích đối tượng Authentication của người dùng đang được xác thực từ SecurityContext

❺ Xử lý trường hợp người dùng chưa được xác thực nhưng đang thao tác dữ liệu. Vì ta đã bảo vệ mọi endpoint, trường hợp này không bao giờ xảy ra, nhưng ta vẫn đưa vào cho đầy đủ.

❻ Trích username của người dùng đang được xác thực từ đối tượng Authentication

*THÊM AUDIT METADATA VỀ NGƯỜI DÙNG ĐÃ TẠO HOẶC CẬP NHẬT MỘT R2DBC DATA ENTITY*

Khi một bean `ReactiveAuditorAware` được định nghĩa và auditing được bật, Spring Data sẽ dùng nó để trích username của người dùng đang được xác thực, biểu diễn dưới dạng `String`. Trong trường hợp này, ta cũng có thể dùng `@CreatedBy` và `@LastModifiedBy` để gắn annotation cho hai field mới trong record `Order`. Spring Data sẽ tự động điền chúng mỗi khi thao tác tạo hoặc cập nhật được thực hiện trên entity.

**Listing 12.27 Các field để ghi audit metadata về người dùng trong một R2DBC entity**

```java
@Table("orders")
public record Order (
  ...

  @CreatedBy  ❶
  String createdBy,

  @LastModifiedBy  ❷
  String lastModifiedBy,

){
  public static Order of(String bookIsbn, String bookName,
    Double bookPrice, Integer quantity, OrderStatus status
  ) {
    return new Order(null, bookIsbn, bookName, bookPrice, quantity, status,
      null, null, null, null, 0);
  }
}
```

❶ Ai đã tạo entity

❷ Ai sửa entity lần cuối

Sau khi thêm các field mới, ta cần cập nhật một số class dùng all-args constructor của `Order`, giờ yêu cầu bạn truyền giá trị cho `createdBy` và `lastModifiedBy`.

Class `OrderService` chứa logic cập nhật các đơn hàng đã dispatch. Mở nó ra và sửa phương thức `buildDispatchedOrder()` để đảm bảo audit metadata được truyền đúng khi gọi data layer.

**Listing 12.28 Đưa audit metadata hiện có vào khi cập nhật đơn hàng**

```java
@Service
public class OrderService {
  ...

  private Order buildDispatchedOrder(Order existingOrder) {
    return new Order(
      existingOrder.id(),
      existingOrder.bookIsbn(),
      existingOrder.bookName(),
      existingOrder.bookPrice(),
      existingOrder.quantity(),
      OrderStatus.DISPATCHED,
      existingOrder.createdDate(),
      existingOrder.lastModifiedDate(),
      existingOrder.createdBy(),  ❶
      existingOrder.lastModifiedBy(),  ❷
      existingOrder.version()
    );
  }
}
```

❶ Ai đã tạo entity

❷ Ai cập nhật entity lần cuối

Tôi để bạn tự cập nhật các autotest theo cách tương tự. Bạn cũng có thể mở rộng các test trong `OrderJsonTests` để kiểm chứng việc serialize các field mới. Để tham khảo, bạn có thể xem Chapter12/12-end/order-service trong repository đi kèm sách. Đảm bảo bạn cập nhật các test dùng constructor `Order()`, nếu không build ứng dụng sẽ thất bại.

*VIẾT FLYWAY MIGRATION ĐỂ THÊM AUDIT METADATA MỚI VÀO SCHEMA*

Tương tự như đã làm cho Catalog Service, ta cần viết một migration để cập nhật database schema với hai field mới chứa username của người tạo entity và người sửa nó lần cuối.

Trong thư mục src/main/resources/db/migration của dự án Order Service, tạo script migration mới V2__Add_user_audit.sql để thêm hai cột mới vào bảng `orders`. Đảm bảo bạn gõ hai dấu gạch dưới sau số phiên bản.

**Listing 12.29 Thêm audit metadata mới vào bảng `orders`**

```sql
ALTER TABLE orders
  ADD COLUMN created_by varchar(255);  ❶
ALTER TABLE orders
  ADD COLUMN last_modified_by varchar(255);  ❷
```

❶ Thêm cột chứa username của người đã tạo hàng.

❷ Thêm cột chứa username của người cập nhật hàng lần cuối.

*ĐẢM BẢO TÍNH RIÊNG TƯ CỦA DỮ LIỆU NGƯỜI DÙNG*

Còn một yêu cầu cuối ta chưa đề cập: đảm bảo dữ liệu đơn hàng chỉ được truy cập bởi người dùng đã tạo đơn. Không người dùng nào được xem đơn hàng của người khác.

Có vài giải pháp khác nhau để hiện thực yêu cầu này trong Spring. Ta sẽ làm theo các bước sau:

1. Thêm một custom query vào `OrderRepository` để lọc đơn hàng theo người dùng đã tạo chúng.
2. Cập nhật `OrderService` để dùng query mới thay cho `findAll()` mặc định.
3. Cập nhật `OrderController` để trích username của người dùng đang được xác thực từ security context và truyền cho `OrderService` khi hỏi đơn hàng.

> **Cảnh báo**
>
> Ta sẽ dựa vào một giải pháp cụ thể đảm bảo mỗi người dùng chỉ truy cập được đơn hàng của mình qua endpoint `/orders`. Tuy nhiên, điều này không ngăn lập trình viên sau này dùng các phương thức khác do `OrderRepository` expose và làm lộ dữ liệu riêng tư. Nếu muốn biết cách cải thiện giải pháp này, hãy tham khảo Chương 17 của cuốn *Spring Security in Action* của Laurențiu Spilcă (Manning, 2020).

Hãy bắt đầu với `OrderRepository`. Dùng các quy ước đã học ở Chương 5, định nghĩa một phương thức tìm mọi đơn hàng do người dùng chỉ định tạo ra. Spring Data sẽ sinh bản hiện thực cho nó lúc runtime.

**Listing 12.30 Định nghĩa phương thức trả về đơn hàng do một người dùng tạo**

```java
public interface OrderRepository
  extends ReactiveCrudRepository<Order,Long>
{
  Flux<Order> findAllByCreatedBy(String userId);  ❶
}
```

❶ Phương thức tùy chỉnh chỉ truy vấn các đơn hàng do người dùng đã cho tạo ra

Tiếp theo, ta cần cập nhật phương thức `getAllOrders()` trong `OrderService` để nhận username làm đầu vào và dùng phương thức query mới do `OrderRepository` cung cấp.

**Listing 12.31 Chỉ trả về đơn hàng của người dùng được chỉ định**

```java
@Service
public class OrderService {
  private final OrderRepository orderRepository;

  public Flux<Order> getAllOrders(String userId) {  ❶
    return orderRepository.findAllByCreatedBy(userId);
  }

  ...
}
```

❶ Khi yêu cầu tất cả đơn hàng, response chỉ gồm những đơn thuộc về người dùng đã cho.

Cuối cùng, hãy cập nhật phương thức `getAllOrders()` trong `OrderController`. Như bạn đã học ở chương trước, bạn có thể autowire một đối tượng đại diện cho người dùng đang được xác thực qua annotation `@AuthenticationPrincipal`. Trong Edge Service, đối tượng đó có kiểu `OidcUser` vì dựa trên OpenID Connect authentication. Vì Order Service được cấu hình với JWT authentication, principal sẽ có kiểu `Jwt`. Ta có thể dùng JWT (một Access Token) để đọc claim `sub` chứa username mà Access Token được sinh cho (subject).

**Listing 12.32 Lấy username và chỉ trả về đơn hàng do người đó tạo**

```java
@RestController
@RequestMapping("orders")
public class OrderController {
  private final OrderService orderService;

  @GetMapping
  public Flux<Order> getAllOrders(
    @AuthenticationPrincipal Jwt jwt  ❶
  ) {
    return orderService.getAllOrders(jwt.getSubject());  ❷
  }

  ...
}
```

❶ Autowire JWT đại diện cho người dùng đang được xác thực

❷ Trích subject của JWT và dùng nó làm định danh người dùng

Đó là tất cả cho Order Service. Ở phần sau, bạn sẽ viết vài autotest để kiểm chứng các yêu cầu về data auditing và bảo vệ dữ liệu.

#### 12.4.4 Test data auditing và bảo vệ dữ liệu với @WithMockUser và Spring Data R2DBC

Ở phần trước, ta đã cấu hình data auditing theo người dùng và áp đặt chính sách chỉ trả về đơn hàng của người dùng đang được xác thực. Phần này sẽ chỉ cách test data auditing dưới dạng slice test. Để kiểm chứng yêu cầu bảo vệ dữ liệu, bạn có thể tham khảo repository đi kèm sách và xem nó được bao phủ thế nào bằng integration test trong class `OrderServiceApplicationTests` (Chapter12/12-end/order-service/src/test/java).

Data auditing được áp dụng ở tầng repository. Ta có thể mở rộng class `OrderRepositoryR2dbcTests` với các test case bổ sung bao phủ tình huống người dùng đã xác thực và chưa xác thực.

Tương tự như đã làm trong Catalog Service, ta có thể dùng annotation `@WithMockUser` của Spring Security để thực thi một test method trong context đã xác thực, dựa trên một biểu diễn người dùng giả.

**Listing 12.33 Test data auditing khi người dùng được xác thực hoặc không**

```java
@DataR2dbcTest
@Import(DataConfig.class)
@Testcontainers
class OrderRepositoryR2dbcTests {
  ...

  @Test
  void whenCreateOrderNotAuthenticatedThenNoAuditMetadata() {
    var rejectedOrder = OrderService.buildRejectedOrder( "1234567890", 3);
    StepVerifier.create(orderRepository.save(rejectedOrder))
      .expectNextMatches(order -> Objects.isNull(order.createdBy()) &&
        Objects.isNull(order.lastModifiedBy()))
      .verifyComplete();
  }

  @Test
  @WithMockUser("marlena")
  void whenCreateOrderAuthenticatedThenAuditMetadata() {
    var rejectedOrder = OrderService.buildRejectedOrder( "1234567890", 3);
    StepVerifier.create(orderRepository.save(rejectedOrder))
      .expectNextMatches(order -> order.createdBy().equals("marlena") &&
        order.lastModifiedBy().equals("marlena"))
      .verifyComplete();
  }
}
```

❶ Khi người dùng chưa được xác thực, không audit metadata nào được lưu.

❷ Khi người dùng đã xác thực, thông tin về người tạo hoặc cập nhật entity được đưa đúng vào dữ liệu.

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service và chạy các test mới thêm như sau:

```bash
$ ./gradlew test --tests OrderRepositoryR2dbcTests
```

Nếu gặp lỗi, có thể do bạn chưa cập nhật các test case dùng constructor `Order()`. Ta đã thêm field mới vào domain model, nên nhớ cập nhật cả các test case đó.

Đến đây kết thúc phần bàn về authentication, authorization và auditing cho cả ứng dụng cloud native imperative lẫn reactive dùng Spring Boot, Spring Security, Spring Data và Keycloak.

> **Polar Labs**
>
> Cứ thoải mái áp dụng những gì đã học ở các chương trước và cập nhật Catalog Service cùng Order Service để deploy.
>
> 1. Cập nhật định nghĩa Docker Compose của cả hai ứng dụng để cấu hình URL của Keycloak. Bạn có thể dùng tên container (`polar-keycloak:8080`), được Docker DNS tích hợp sẵn resolve.
> 2. Cập nhật Kubernetes manifest của cả hai ứng dụng để cấu hình URL của Keycloak. Bạn có thể dùng tên Service của Keycloak (`polar-keycloak`) làm URL, vì mọi tương tác diễn ra bên trong cluster.
>
> Bạn có thể tham khảo thư mục Chapter12/12-end trong repository đi kèm sách để đối chiếu kết quả cuối cùng ([https://github.com/ThomasVitale/cloud-native-spring-in-action](https://github.com/ThomasVitale/cloud-native-spring-in-action)). Bạn có thể deploy các backing service từ các manifest trong thư mục Chapter12/12-end/polar-deployment/kubernetes/platform/development bằng `kubectl apply -f services`, hoặc cả cluster bằng `./create-cluster.sh`.

### Tóm tắt

- Trong thiết lập OIDC/OAuth2, Client (Edge Service) được cấp quyền truy cập Resource Server (Catalog Service và Order Service) thay mặt người dùng thông qua Access Token.
- Spring Cloud Gateway cung cấp filter `TokenRelay` để tự động thêm Access Token vào mọi request được route xuống downstream.
- Theo định dạng JWT, ID Token và Access Token có thể truyền các thông tin liên quan về người dùng đã xác thực dưới dạng claim. Chẳng hạn, bạn có thể thêm claim `roles` và cấu hình Spring Security với chính sách authorization tùy theo role của người dùng.
- Ứng dụng Spring Boot có thể được cấu hình làm OAuth2 Resource Server bằng Spring Security.
- Trong OAuth2 Resource Server, chiến lược xác thực người dùng hoàn toàn dựa trên một Access Token hợp lệ được cung cấp trong header `Authorization` của mỗi request. Ta gọi đó là JWT authentication.
- Trong OAuth2 Resource Server, chính sách security vẫn được áp đặt qua một bean `SecurityFilterChain` (imperative) hoặc `SecurityWebFilterChain` (reactive).
- Spring Security biểu diễn permission, role và scope dưới dạng các đối tượng `GrantedAuthority`.
- Bạn có thể cung cấp bean `JwtAuthenticationConverter` tùy chỉnh để định nghĩa cách trích granted authority từ JWT, ví dụ dùng claim `roles`.
- Granted authority có thể dùng để áp dụng chiến lược RBAC và bảo vệ endpoint tùy theo role của người dùng.
- Các library Spring Data hỗ trợ auditing để theo dõi ai đã tạo entity và ai cập nhật nó lần cuối. Bạn có thể bật tính năng này ở cả Spring Data JDBC lẫn Spring Data R2DBC bằng cách cấu hình một bean `AuditorAware` (hoặc `ReactiveAuditorAware`) trả về username của người dùng đang được xác thực.
- Khi data auditing được bật, bạn có thể dùng annotation `@CreatedBy` và `@LastModifiedBy` để tự động đưa đúng giá trị vào khi có thao tác tạo hoặc cập nhật.
- Test security là việc khó, nhưng Spring Security cung cấp các tiện ích thuận tiện giúp việc đó dễ hơn, gồm các biểu thức thay đổi HTTP request để kèm một JWT Access Token (`.with(jwt())` hoặc `.mutateWith(mockJwt())`) hoặc chạy test case trong một security context cụ thể cho một người dùng nhất định (`@WithMockUser`).
- Testcontainers có thể giúp viết integration test đầy đủ bằng cách dùng một container Keycloak thật để kiểm chứng các tương tác với Spring Security.
