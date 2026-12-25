# Chương 11. Security: Authentication và SPA

Chương này gồm các nội dung

- Hiểu những nền tảng của Spring Security
- Quản lý tài khoản người dùng bằng Keycloak
- Làm việc với OpenID Connect, JWT và Keycloak
- Xác thực người dùng bằng Spring Security và OpenID Connect
- Test Spring Security và OpenID Connect

Security là một trong những khía cạnh quan trọng nhất của ứng dụng web, và có lẽ cũng là khía cạnh gây hậu quả thảm khốc nhất khi làm sai. Vì mục đích giảng dạy, đến giờ tôi mới giới thiệu chủ đề này. Trong thực tế, tôi khuyên bạn cân nhắc security ngay từ đầu mỗi dự án hay tính năng mới và không bao giờ buông lỏng nó cho đến khi ứng dụng bị khai tử.

Các hệ thống access control chỉ cho phép người dùng truy cập tài nguyên khi danh tính của họ đã được chứng minh và họ có đủ quyền cần thiết. Để làm được điều đó, ta cần thực hiện ba bước then chốt: identification, authentication và authorization.

1. *Identification* (định danh) diễn ra khi một người dùng (người hoặc máy) tuyên bố một danh tính. Trong thế giới thực, đó là lúc tôi tự giới thiệu bằng cách nói tên mình. Trong thế giới số, tôi làm việc đó bằng cách cung cấp username hoặc địa chỉ email.
2. *Authentication* (xác thực) là việc kiểm chứng danh tính mà người dùng tuyên bố thông qua các yếu tố như hộ chiếu, giấy phép lái xe, mật khẩu, chứng chỉ (certificate) hoặc token. Khi dùng nhiều yếu tố để kiểm chứng danh tính người dùng, ta gọi là *multi-factor authentication*.
3. *Authorization* (phân quyền) luôn diễn ra sau authentication, và kiểm tra xem người dùng được phép làm gì trong một ngữ cảnh nhất định.

Chương này và chương tiếp theo đề cập việc triển khai hệ thống access control trong ứng dụng cloud native. Bạn sẽ thấy cách thêm authentication vào một hệ thống như Polar Bookshop và dùng một giải pháp identity and access management chuyên dụng như Keycloak. Tôi sẽ chỉ cho bạn cách dùng Spring Security để bảo vệ ứng dụng và áp dụng các chuẩn như JWT, OAuth2 và OpenID Connect. Trong quá trình đó, bạn cũng sẽ thêm một frontend Angular vào hệ thống và học các best practice về security khi có single-page application (SPA).

> **Lưu ý**
>
> Mã nguồn các ví dụ trong chương này nằm trong thư mục Chapter11/11-begin và Chapter11/11-end, chứa trạng thái ban đầu và trạng thái cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 11.1 Hiểu những nền tảng của Spring Security

Spring Security (https://spring.io/projects/spring-security) là chuẩn mặc định trên thực tế để bảo vệ ứng dụng Spring, hỗ trợ cả stack imperative lẫn reactive. Nó cung cấp các tính năng authentication và authorization cũng như khả năng chống lại những kiểu tấn công phổ biến nhất.

Framework này cung cấp chức năng chính dựa trên các *filter*. Hãy xét một yêu cầu có thể gặp: thêm authentication vào một ứng dụng Spring Boot. Người dùng phải xác thực được bằng username và mật khẩu qua một form đăng nhập. Khi ta cấu hình Spring Security để bật tính năng như vậy, framework thêm một filter chặn mọi HTTP request đến. Nếu người dùng đã được xác thực, filter cho request đi tiếp để một web handler nào đó xử lý, chẳng hạn một class `@RestController`. Nếu người dùng chưa được xác thực, nó chuyển họ đến trang đăng nhập và yêu cầu nhập username và mật khẩu.

> **Lưu ý**
>
> Trong ứng dụng Spring imperative, filter được hiện thực dưới dạng class Servlet `Filter`. Trong ứng dụng reactive, class `WebFilter` được dùng.

Hầu hết tính năng của Spring Security, khi được bật, được xử lý qua filter. Framework thiết lập một chuỗi filter được thực thi theo một thứ tự xác định và hợp lý. Chẳng hạn, filter xử lý authentication chạy trước filter kiểm tra authorization, vì ta không thể kiểm chứng quyền hạn của người dùng trước khi biết họ là ai.

Hãy bắt đầu bằng một ví dụ cơ bản để hiểu rõ hơn cách Spring Security hoạt động. Ta muốn thêm authentication cho hệ thống Polar Bookshop. Vì Edge Service là điểm vào, việc xử lý các cross-cutting concern như security ở đó là hợp lý. Người dùng phải xác thực được bằng username và mật khẩu qua một form đăng nhập.

Trước hết, thêm một dependency mới cho Spring Security vào file build.gradle của dự án Edge Service (edge-service). Nhớ refresh hoặc reimport các dependency Gradle sau khi thêm.

**Listing 11.1 Thêm dependency cho Spring Security trong Edge Service**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-security'
}
```

Nơi trung tâm để định nghĩa và cấu hình chính sách security trong Spring Security là một bean `SecurityWebFilterChain`. Đối tượng đó cho framework biết những filter nào cần được bật. Bạn có thể dựng bean `SecurityWebFilterChain` qua DSL do `ServerHttpSecurity` cung cấp.

Hiện tại, ta muốn đáp ứng các yêu cầu sau:

- Mọi endpoint mà Edge Service expose đều phải yêu cầu xác thực người dùng.
- Authentication phải diễn ra qua một trang form đăng nhập.

Để gom mọi cấu hình liên quan đến security, hãy tạo một bean `SecurityWebFilterChain` trong class mới `SecurityConfig` (package `com.polarbookshop.edgeservice.config`):

```java
@Bean  ❶
SecurityWebFilterChain springSecurityFilterChain(
  ServerHttpSecurity http
) {}
```

❶ Bean SecurityWebFilterChain dùng để định nghĩa và cấu hình chính sách security cho ứng dụng.

Đối tượng `ServerHttpSecurity`, được Spring autowire, cung cấp một DSL tiện lợi để cấu hình Spring Security và dựng bean `SecurityWebFilterChain`. Với `authorizeExchange()`, bạn có thể định nghĩa chính sách truy cập cho bất kỳ request nào (trong Spring reactive gọi là *exchange*). Trường hợp này, ta muốn mọi request đều yêu cầu authentication (`authenticated()`):

```java
@Bean
SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http, ReactiveClientRegistrationRepository clientRegistrationRepository) {
  return http
    .authorizeExchange(exchange ->
      exchange.anyExchange().authenticated())  ❶
    .build();
}
```

❶ Mọi request đều yêu cầu authentication.

Spring Security cung cấp nhiều chiến lược authentication, gồm HTTP Basic, form đăng nhập, SAML và OpenID Connect. Trong ví dụ này, ta muốn dùng chiến lược form đăng nhập, có thể bật qua phương thức `formLogin()` của đối tượng `ServerHttpSecurity`. Ta sẽ dùng cấu hình mặc định (có sẵn qua interface `Customizer` của Spring Security), gồm một trang đăng nhập do framework cung cấp sẵn và tự động redirect đến trang đó mỗi khi request chưa được xác thực:

```java
@Bean
SecurityWebFilterChain springSecurityFilterChain(ServerHttpSecurity http, ReactiveClientRegistrationRepository clientRegistrationRepository) {
  return http
    .authorizeExchange(exchange -> exchange.anyExchange().authenticated())
    .formLogin(Customizer.withDefaults())  ❶
    .build();
}
```

❶ Bật xác thực người dùng qua form đăng nhập

Tiếp theo, gắn annotation `@EnableWebFluxSecurity` cho class `SecurityConfig` để bật hỗ trợ Spring Security WebFlux. Cấu hình security cuối cùng được trình bày trong listing sau.

**Listing 11.2 Yêu cầu authentication cho mọi endpoint qua form đăng nhập**

```java
package com.polarbookshop.edgeservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;

@EnableWebFluxSecurity
public class SecurityConfig {

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
    ServerHttpSecurity http
  ) {
    return http
      .authorizeExchange(exchange ->
        exchange.anyExchange().authenticated())  ❶
      .formLogin(Customizer.withDefaults())  ❷
      .build();
  }
}
```

❶ Mọi request đều yêu cầu authentication.

❷ Bật xác thực người dùng qua form đăng nhập

Hãy kiểm chứng rằng nó hoạt động đúng. Trước hết, khởi động container Redis mà Edge Service cần. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker/docker-compose.yml) và chạy lệnh sau:

```bash
$ docker-compose up -d polar-redis
```

Sau đó chạy ứng dụng Edge Service (`./gradlew bootRun`), mở trình duyệt và truy cập http://localhost:9000/books. Bạn sẽ được redirect đến trang đăng nhập do Spring Security phục vụ, nơi bạn có thể xác thực.

Khoan đã! Làm sao xác thực được khi chưa định nghĩa người dùng nào trong hệ thống? Mặc định, Spring Security định nghĩa một tài khoản người dùng trong bộ nhớ với username `user` và một mật khẩu được sinh ngẫu nhiên rồi in ra log ứng dụng. Bạn nên tìm một dòng log như sau:

```text
Using generated security password: ee60bdf6-fb82-439a-8ed0-8eb9d47bae08…
```

Bạn có thể xác thực bằng tài khoản người dùng định nghĩa sẵn do Spring Security tạo. Sau khi xác thực thành công, bạn sẽ được redirect đến endpoint `/books`. Vì Catalog Service đang tắt và Edge Service có phương thức fallback trả về danh sách rỗng khi truy vấn sách (đã hiện thực ở Chương 9), bạn sẽ thấy một trang trống. Đó là điều được mong đợi.

> **Lưu ý**
>
> Từ giờ, tôi khuyên bạn mở một cửa sổ trình duyệt ẩn danh mới mỗi khi test ứng dụng. Vì bạn sẽ thử nhiều kịch bản security khác nhau, chế độ ẩn danh giúp tránh các vấn đề do cache và cookie của trình duyệt từ những session trước.

Điểm cốt yếu của bài test này là một người dùng đã cố truy cập một endpoint được bảo vệ do Edge Service expose. Ứng dụng redirect người dùng đến trang đăng nhập, hiển thị form đăng nhập và yêu cầu nhập username cùng mật khẩu. Sau đó Edge Service kiểm tra thông tin đăng nhập với cơ sở dữ liệu người dùng nội bộ của nó (tự sinh trong bộ nhớ) và, khi thấy hợp lệ, bắt đầu một session đã xác thực với trình duyệt. Vì HTTP là giao thức stateless, session người dùng được duy trì qua một cookie mà trình duyệt gửi kèm giá trị trong mỗi HTTP request (một *session cookie*). Bên trong, Edge Service duy trì ánh xạ giữa session identifier và user identifier, như minh họa ở hình 11.1.

![Hình 11.1. Sau bước đăng nhập, session người dùng được duy trì qua một session cookie.](images/11-security-authentication-and-spa/fig-01.png)

*Hình 11.1. Sau bước đăng nhập, session người dùng được duy trì qua một session cookie.*

Khi test xong ứng dụng, dừng process bằng Ctrl-C. Sau đó chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker/docker-compose.yml) và chạy lệnh sau để dừng container Redis:

```bash
$ docker-compose down
```

Cách tiếp cận vừa rồi có vài vấn đề khi áp dụng vào một hệ thống cloud native. Trong phần còn lại của chương, ta sẽ phân tích các vấn đề đó, xác định những giải pháp khả thi cho ứng dụng cloud native và dùng chúng trên nền những gì vừa triển khai.

### 11.2 Quản lý tài khoản người dùng bằng Keycloak

Ở phần trước, ta đã thêm xác thực người dùng vào Edge Service dựa trên form đăng nhập. Bạn đã thử đăng nhập bằng một tài khoản được tự sinh trong bộ nhớ lúc khởi động. Cách đó ổn khi lần đầu thử nghiệm Spring Security, nhưng bạn sẽ không muốn làm vậy trong production.

Yêu cầu tối thiểu là phải có lưu trữ bền vững cho tài khoản người dùng và khả năng đăng ký người dùng mới. Cần đặc biệt chú trọng lưu mật khẩu bằng một thuật toán mã hóa mạnh và ngăn truy cập trái phép vào cơ sở dữ liệu. Vì tính năng này rất hệ trọng, giao nó cho một ứng dụng chuyên dụng là hợp lý.

Keycloak ([www.keycloak.org](http://www.keycloak.org/)) là giải pháp identity and access management mã nguồn mở do cộng đồng Red Hat phát triển và duy trì. Nó cung cấp bộ tính năng rộng, gồm single sign-on (SSO), social login, user federation, multi-factor authentication và quản lý người dùng tập trung. Keycloak dựa trên các chuẩn như OAuth2, OpenID Connect và SAML 2.0. Hiện tại, ta sẽ dùng Keycloak để quản lý tài khoản người dùng trong Polar Bookshop. Sau đó tôi sẽ chỉ cho bạn cách dùng các tính năng OpenID Connect và OAuth2 của nó.

> **Lưu ý**
>
> Spring Security cung cấp đủ mọi tính năng cần thiết để hiện thực một service quản lý người dùng. Nếu muốn tìm hiểu thêm về chủ đề này, bạn có thể xem Chương 3 và 4 của cuốn *Spring Security in Action* của Laurențiu Spilcă (Manning, 2020).

Bạn có thể chạy Keycloak cục bộ dưới dạng ứng dụng Java độc lập hoặc container. Với production, có vài giải pháp để chạy Keycloak trên Kubernetes. Keycloak cũng cần một cơ sở dữ liệu quan hệ để lưu trữ. Nó đi kèm cơ sở dữ liệu H2 nhúng, nhưng trong production bạn sẽ muốn thay bằng một cơ sở dữ liệu bên ngoài.

Với Polar Bookshop, ta sẽ chạy Keycloak cục bộ dưới dạng Docker container, dựa trên cơ sở dữ liệu H2 nhúng. Trong production ta sẽ dùng PostgreSQL. Điều này có vẻ mâu thuẫn với nguyên tắc environment parity, nhưng vì đây là ứng dụng của bên thứ ba, việc test tương tác của nó với data source không phải trách nhiệm của bạn.

Phần này sẽ hướng dẫn từng bước cấu hình Keycloak cho use case của Polar Bookshop. Trước tiên, mở repository `polar-deployment`. Sau đó định nghĩa một container mới `polar-keycloak` trong docker/docker-compose.yml.

**Listing 11.3 Định nghĩa container Keycloak trong Docker Compose**

```yaml
version: "3.8"
services:
  ...

  polar-keycloak:  ❶
    image: quay.io/keycloak/keycloak:19.0
    container_name: "polar-keycloak"
    command: start-dev  ❷
    environment:  ❸
      - KEYCLOAK_ADMIN=user
      - KEYCLOAK_ADMIN_PASSWORD=password
    ports:
      - 8080:8080
```

❶ Phần mô tả container Keycloak

❷ Khởi động Keycloak ở chế độ development (dùng cơ sở dữ liệu nhúng)

❸ Định nghĩa thông tin đăng nhập admin bằng biến môi trường

> **Lưu ý**
>
> Sau này tôi sẽ cung cấp một file JSON để bạn nạp toàn bộ cấu hình khi khởi động container Keycloak, nên bạn không cần bận tâm về việc lưu trữ bền vững của container.

Bạn có thể khởi động container Keycloak bằng cách mở cửa sổ Terminal, chuyển đến thư mục chứa file docker-compose.yml và chạy lệnh này:

```bash
$ docker-compose up -d polar-keycloak
```

Trước khi bắt đầu quản lý tài khoản người dùng, ta cần định nghĩa một security realm. Đó là việc tiếp theo.

#### 11.2.1 Định nghĩa security realm

Trong Keycloak, mọi khía cạnh security của một ứng dụng hay hệ thống được định nghĩa trong ngữ cảnh của một *realm*, tức một miền logic mà trong đó ta áp dụng các chính sách security cụ thể. Mặc định, Keycloak được cấu hình sẵn một realm *Master*, nhưng có lẽ bạn sẽ muốn tạo một realm riêng cho mỗi sản phẩm mình xây dựng. Hãy tạo realm mới *PolarBookshop* để chứa mọi khía cạnh liên quan đến security của hệ thống Polar Bookshop.

Đảm bảo container Keycloak bạn khởi động trước đó vẫn đang chạy. Sau đó mở cửa sổ Terminal và vào bash console bên trong container Keycloak:

```bash
$ docker exec -it polar-keycloak bash
```

> **Mẹo**
>
> Keycloak có thể mất vài giây để khởi động. Nếu truy cập ngay sau khi khởi động container, bạn có thể gặp lỗi vì nó chưa sẵn sàng nhận kết nối. Khi đó, đợi vài giây rồi thử lại. Bạn có thể xem log của Keycloak bằng `docker logs -f polar-keycloak`. Sau khi thông báo “Running the server in development mode” được in ra, Keycloak đã sẵn sàng để dùng.

Ta sẽ cấu hình Keycloak qua Admin CLI của nó, nhưng bạn có thể đạt kết quả tương tự bằng GUI tại http://localhost:8080. Trước tiên, chuyển đến thư mục chứa các script Keycloak Admin CLI:

```bash
$ cd /opt/keycloak/bin
```

Admin CLI được bảo vệ bằng username và mật khẩu mà ta đã định nghĩa trong Docker Compose cho container Keycloak. Ta cần bắt đầu một session đã xác thực trước khi chạy bất kỳ lệnh nào khác:

```bash
$ ./kcadm.sh config credentials \
    --server http://localhost:8080 \  ❶
    --realm master \  ❷
    --user user \  ❸
    --password password  ❹
```

❶ Keycloak chạy trên port 8080 bên trong container.

❷ Realm mặc định được cấu hình trong Keycloak

❸ Username ta đã định nghĩa trong Docker Compose

❹ Mật khẩu ta đã định nghĩa trong Docker Compose

> **Mẹo**
>
> Bạn nên giữ cửa sổ Terminal hiện tại mở cho đến khi cấu hình xong Keycloak. Nếu tại bất kỳ thời điểm nào session đã xác thực hết hạn, bạn luôn có thể bắt đầu session mới bằng cách chạy lại lệnh trên.

Đến đây, bạn có thể tạo một security realm mới, nơi lưu mọi chính sách gắn với Polar Bookshop:

```bash
$ ./kcadm.sh create realms -s realm=PolarBookshop -s enabled=true
```

#### 11.2.2 Quản lý user và role

Ta sẽ cần vài người dùng để test các kịch bản authentication khác nhau. Như đã nói trước ở Chương 2, Polar Bookshop có hai loại người dùng: khách hàng và nhân viên.

- *Khách hàng* (customer) có thể duyệt sách và mua sách.
- *Nhân viên* (employee) còn có thể thêm sách mới vào catalog, sửa sách hiện có và xóa sách.

Để quản lý các quyền khác nhau gắn với mỗi loại người dùng, hãy tạo hai role: *customer* và *employee*. Sau này bạn sẽ bảo vệ các endpoint của ứng dụng dựa trên những role đó. Đây là một chiến lược authorization gọi là *role-based access control* (RBAC).

Trước tiên, tạo hai role trong realm Polar Bookshop từ console Keycloak Admin CLI mà bạn đang dùng:

```bash
$ ./kcadm.sh create roles -r PolarBookshop -s name=employee
$ ./kcadm.sh create roles -r PolarBookshop -s name=customer
```

Sau đó tạo hai người dùng. *Isabelle Dahl* sẽ vừa là nhân viên vừa là khách hàng của nhà sách (username: `isabelle`). Bạn có thể tạo tài khoản cho cô ấy như sau:

```bash
$ ./kcadm.sh create users -r PolarBookshop \
    -s username=isabelle \  ❶
    -s firstName=Isabelle \
    -s lastName=Dahl \
    -s enabled=true  ❷

$ ./kcadm.sh add-roles -r PolarBookshop \
    --uusername isabelle \  ❸
    --rolename employee \
    --rolename customer
```

❶ Username của người dùng mới, dùng để đăng nhập.

❷ Người dùng phải ở trạng thái active.

❸ Isabelle vừa là nhân viên vừa là khách hàng.

Sau đó làm tương tự cho *Bjorn Vinterberg* (username: `bjorn`), một khách hàng của nhà sách:

```bash
$ ./kcadm.sh create users -r PolarBookshop \
    -s username=bjorn \  ❶
    -s firstName=Bjorn \
    -s lastName=Vinterberg \
    -s enabled=true  ❷

$ ./kcadm.sh add-roles -r PolarBookshop \
    --uusername bjorn \  ❸
    --rolename customer
```

❶ Username của người dùng mới, dùng để đăng nhập.

❷ Người dùng phải ở trạng thái active.

❸ Bjorn là khách hàng.

Trong tình huống thực tế, người dùng tự chọn mật khẩu và tốt nhất là bật two-factor authentication. Isabelle và Bjorn là người dùng test, nên gán mật khẩu tường minh (`password`) là chấp nhận được. Bạn có thể làm việc đó từ Keycloak Admin CLI như sau:

```bash
$ ./kcadm.sh set-password -r PolarBookshop \
    --username isabelle --new-password password
$ ./kcadm.sh set-password -r PolarBookshop \
    --username bjorn --new-password password
```

Vậy là xong phần quản lý người dùng. Bạn có thể thoát khỏi bash console bên trong container Keycloak bằng lệnh `exit`, nhưng hãy để Keycloak tiếp tục chạy.

Tiếp theo, hãy xem ta có thể cải thiện chiến lược authentication trong Edge Service thế nào.

### 11.3 Authentication với OpenID Connect, JWT và Keycloak

Hiện tại, người dùng phải đăng nhập qua trình duyệt bằng username và mật khẩu. Vì Keycloak giờ quản lý tài khoản người dùng, ta có thể cập nhật Edge Service để kiểm tra thông tin đăng nhập với chính Keycloak, thay vì dùng kho lưu trữ nội bộ của nó. Nhưng điều gì xảy ra nếu ta đưa thêm các client khác vào hệ thống Polar Bookshop, như ứng dụng di động và thiết bị IoT? Khi đó người dùng xác thực bằng cách nào? Nếu nhân viên nhà sách đã được đăng ký trong Active Directory (AD) của công ty và muốn đăng nhập qua SAML thì sao? Ta có thể mang lại trải nghiệm single sign-on (SSO) xuyên suốt nhiều ứng dụng không? Người dùng có đăng nhập được bằng tài khoản GitHub hay Twitter của họ (*social login*) không?

Ta có thể nghĩ đến việc hỗ trợ tất cả các chiến lược authentication đó ngay trong Edge Service mỗi khi có yêu cầu mới. Tuy nhiên, đó không phải cách làm scalable. Giải pháp tốt hơn là giao cho một *identity provider* chuyên dụng xác thực người dùng theo bất kỳ chiến lược nào được hỗ trợ. Edge Service khi đó dùng service này để kiểm chứng danh tính người dùng mà không phải bận tâm đến việc thực hiện bước xác thực. Service chuyên dụng có thể cho người dùng xác thực theo nhiều cách, như dùng thông tin đăng nhập đã đăng ký trong hệ thống, qua social login, hoặc qua SAML để dựa vào danh tính định nghĩa trong AD của công ty.

Dùng một service chuyên dụng để xác thực người dùng dẫn đến hai khía cạnh ta cần giải quyết để hệ thống hoạt động. Thứ nhất, ta cần thiết lập một giao thức để Edge Service ủy quyền việc xác thực người dùng cho identity provider, và để identity provider cung cấp thông tin về kết quả xác thực. Thứ hai, ta cần định nghĩa một định dạng dữ liệu mà identity provider có thể dùng để thông báo một cách an toàn cho Edge Service về danh tính người dùng sau khi họ được xác thực thành công. Phần này giải quyết cả hai vấn đề bằng OpenID Connect và JSON Web Token.

#### 11.3.1 Xác thực người dùng bằng OpenID Connect

OpenID Connect (OIDC) là giao thức cho phép một ứng dụng (gọi là *Client*) kiểm chứng danh tính người dùng dựa trên việc xác thực do một bên đáng tin cậy (gọi là *Authorization Server*) thực hiện, và lấy thông tin profile của người dùng. Authorization server thông báo cho ứng dụng Client về kết quả của bước xác thực qua một *ID Token*.

OIDC là một identity layer nằm trên OAuth2, một authorization framework giải quyết bài toán ủy quyền truy cập bằng token cho authorization nhưng không xử lý authentication. Như bạn biết, authorization chỉ diễn ra được sau authentication. Đó là lý do tôi quyết định trình bày OIDC trước; OAuth2 sẽ được khám phá thêm ở chương sau. Đây không phải trình tự thường gặp khi trình bày các chủ đề này, nhưng tôi nghĩ nó hợp lý khi thiết kế một hệ thống access control như ta đang làm cho Polar Bookshop.

> **Lưu ý**
>
> Cuốn sách này chỉ đề cập một số khía cạnh thiết yếu của OAuth2 và OIDC. Nếu muốn tìm hiểu thêm, Manning có vài cuốn về chủ đề này: *OAuth 2 in Action* của Justin Richer và Antonio Sanso (Manning, 2017) và *OpenID Connect in Action* của Prabath Siriwardena (Manning, 2022).

Khi xử lý xác thực người dùng, ta có thể xác định ba actor chính trong framework OAuth2 được giao thức OIDC sử dụng:

- *Authorization Server*: Thực thể chịu trách nhiệm xác thực người dùng và cấp token. Trong Polar Bookshop, đó là Keycloak.
- *User*: Còn gọi là *Resource Owner*, là con người đăng nhập với Authorization Server để được truy cập đã xác thực vào ứng dụng Client. Trong Polar Bookshop, đó là khách hàng hoặc nhân viên.
- *Client*: Ứng dụng yêu cầu người dùng phải được xác thực. Đó có thể là ứng dụng di động, ứng dụng chạy trên trình duyệt, ứng dụng server-side, hay thậm chí ứng dụng smart TV. Trong Polar Bookshop, đó là Edge Service.

Hình 11.2 cho thấy cách ánh xạ ba actor này vào kiến trúc Polar Bookshop.

![Hình 11.2. Cách các role của OIDC/OAuth2 được gán cho các thực thể trong kiến trúc Polar Bookshop để xác thực người dùng](images/11-security-authentication-and-spa/fig-02.png)

*Hình 11.2. Cách các role của OIDC/OAuth2 được gán cho các thực thể trong kiến trúc Polar Bookshop để xác thực người dùng*

> **Lưu ý**
>
> Các role do framework OAuth2 định nghĩa còn được gọi bằng tên khác khi dùng trong ngữ cảnh OpenID Connect. OAuth2 Authorization Server còn gọi là *OIDC Provider*. OAuth2 Client, vốn dựa vào Authorization Server để xác thực và cấp token, còn gọi là *Relying Party* (RP). OAuth2 User còn gọi là *End-User*. Để nhất quán ta sẽ giữ cách đặt tên của OAuth2, nhưng biết thuật ngữ thay thế dùng trong OIDC cũng hữu ích.

Trong Polar Bookshop, Edge Service sẽ khởi tạo luồng đăng nhập của người dùng, rồi ủy quyền bước xác thực thực sự cho Keycloak qua giao thức OIDC (được Spring Security hỗ trợ sẵn). Keycloak cung cấp nhiều chiến lược authentication, gồm form đăng nhập truyền thống, social login qua các provider như GitHub hay Twitter, và SAML. Nó cũng hỗ trợ two-factor authentication (2FA). Trong các phần sau, ta dùng chiến lược form đăng nhập làm ví dụ. Vì người dùng tương tác trực tiếp với Keycloak để đăng nhập, thông tin đăng nhập của họ không bao giờ bị lộ cho bất kỳ thành phần nào của hệ thống ngoài Keycloak, và đó là một trong những lợi ích của việc áp dụng giải pháp như vậy.

Khi một người dùng chưa xác thực gọi một endpoint được bảo vệ do Edge Service expose, những việc sau diễn ra:

1. Edge Service (Client) redirect trình duyệt đến Keycloak (Authorization Server) để xác thực.
2. Keycloak xác thực người dùng (ví dụ, bằng cách yêu cầu username và mật khẩu qua form đăng nhập) rồi redirect trình duyệt trở lại Edge Service, kèm theo một *Authorization Code*.
3. Edge Service gọi Keycloak để đổi Authorization Code lấy một ID Token, chứa thông tin về người dùng đã xác thực.
4. Edge Service khởi tạo một session người dùng đã xác thực với trình duyệt dựa trên session cookie. Bên trong, Edge Service duy trì ánh xạ giữa session identifier và ID Token (danh tính người dùng).

> **Lưu ý**
>
> Luồng xác thực được OIDC hỗ trợ dựa trên *Authorization Code flow* của OAuth2. Bước thứ hai có vẻ thừa, nhưng Authorization Code là thiết yếu để đảm bảo chỉ Client hợp lệ mới đổi được nó lấy token.

Hình 11.3 mô tả các phần thiết yếu của luồng xác thực được giao thức OIDC hỗ trợ. Dù Spring Security hỗ trợ sẵn và bạn không cần tự hiện thực phần nào, việc nắm tổng quan luồng này vẫn có ích.

![Hình 11.3. Luồng xác thực được giao thức OIDC hỗ trợ](images/11-security-authentication-and-spa/fig-03.png)

*Hình 11.3. Luồng xác thực được giao thức OIDC hỗ trợ*

Khi áp dụng luồng xác thực minh họa ở hình 11.3, Edge Service không bị ảnh hưởng bởi chiến lược authentication cụ thể. Ta có thể cấu hình Keycloak dùng Active Directory hoặc thực hiện social login qua GitHub, và Edge Service không cần thay đổi gì. Nó chỉ cần hỗ trợ OIDC để kiểm chứng rằng việc xác thực đã diễn ra đúng và lấy thông tin người dùng qua ID Token. ID Token là gì? Đó là một *JSON Web Token* (JWT) chứa thông tin về sự kiện xác thực người dùng. Ta sẽ xem xét kỹ hơn về JWT ở phần tiếp theo.

> **Lưu ý**
>
> Mỗi khi nhắc đến OIDC, tôi muốn nói đến đặc tả OpenID Connect Core 1.0 (https://openid.net/specs/openid-connect-core-1_0.html). Mỗi khi nhắc đến OAuth2, trừ khi nói khác, tôi muốn nói đến đặc tả OAuth 2.1 hiện đang được chuẩn hóa (https://oauth.net/2.1), dự kiến thay thế chuẩn OAuth 2.0 mô tả trong RFC 6749 (https://tools.ietf.org/html/rfc6749).

#### 11.3.2 Trao đổi thông tin người dùng bằng JWT

Trong các hệ thống phân tán, gồm microservices và ứng dụng cloud native, chiến lược được dùng nhiều nhất để trao đổi thông tin về người dùng đã xác thực và quyền của họ là thông qua token.

JSON Web Token (JWT) là chuẩn công nghiệp để biểu diễn các *claim* được chuyển giữa hai bên. Đây là định dạng được dùng rộng rãi để truyền một cách an toàn thông tin về người dùng đã xác thực và quyền của họ giữa các bên khác nhau trong hệ thống phân tán. JWT không được dùng riêng lẻ, mà được đặt trong một cấu trúc lớn hơn là JSON Web Signature (JWS), đảm bảo tính toàn vẹn của các claim bằng cách ký số đối tượng JWT.

Một JWT được ký số (JWS) là một chuỗi gồm ba phần được encode bằng Base64 và ngăn cách nhau bằng ký tự dấu chấm (`.`):

```text
<header>.<payload>.<signature>
```

> **Lưu ý**
>
> Để debug, bạn có thể dùng công cụ tại [https://jwt.io](https://jwt.io/) để encode và decode token.

Như bạn thấy, một JWT được ký số có ba phần:

- *Header*: Một đối tượng JSON (gọi là *JOSE Header*) chứa thông tin về các phép mật mã thực hiện trên payload. Các phép này tuân theo chuẩn của framework Javascript Object Signing and Encryption (JOSE). Một header đã decode trông như sau:

```json
{
  "alg": "HS256",  ❶
  "typ": "JWT"  ❷
}
```

❶ Thuật toán dùng để ký số token

❷ Loại token

- *Payload*: Một đối tượng JSON (gọi là *Claims Set*) chứa các claim mà token truyền tải. Đặc tả JWT định nghĩa một số tên claim chuẩn, nhưng bạn cũng có thể tự định nghĩa. Một payload đã decode trông như sau:

```json
{
  "iss": "https://sso.polarbookshop.com",  ❶
  "sub": "isabelle",  ❷
  "exp": 1626439022  ❸
}
```

❶ Thực thể đã cấp JWT (issuer)

❷ Thực thể là chủ thể (subject) của JWT (end-user)

❸ Thời điểm JWT hết hạn (một timestamp)

- *Signature*: Chữ ký của JWT, đảm bảo các claim không bị can thiệp. Điều kiện tiên quyết khi dùng cấu trúc JWS là ta tin cậy thực thể cấp token (*issuer*), và có cách kiểm tra tính hợp lệ của nó.

Khi một JWT cần cả tính toàn vẹn lẫn tính bí mật, trước tiên nó được ký thành JWS rồi mã hóa bằng JSON Web Encryption (JWE). Trong sách này, ta chỉ dùng JWS.

> **Lưu ý**
>
> Nếu muốn tìm hiểu thêm về JWT và các khía cạnh liên quan, bạn có thể tham khảo các đặc tả chuẩn của IETF. JSON Web Token (JWT) được mô tả trong RFC 7519 (https://tools.ietf.org/html/rfc7519), JSON Web Signature (JWS) trong RFC 7515 (https://tools.ietf.org/html/rfc7515), và JSON Web Encryption (JWE) trong RFC 7516 (https://tools.ietf.org/html/rfc7516). Bạn cũng có thể quan tâm đến JSON Web Algorithms (JWA), định nghĩa các phép mật mã dùng được cho JWT và được trình bày chi tiết trong RFC 7518 ([https://tools.ietf.org/html/rfc7518](https://tools.ietf.org/html/rfc7518)).

Trong trường hợp của Polar Bookshop, Edge Service có thể ủy quyền bước xác thực cho Keycloak. Sau khi xác thực người dùng thành công, Keycloak sẽ gửi cho Edge Service một JWT chứa thông tin về người dùng vừa được xác thực (ID Token). Edge Service sẽ kiểm tra tính hợp lệ của JWT qua chữ ký và đọc nó để lấy dữ liệu (claim) về người dùng. Cuối cùng, nó thiết lập một session đã xác thực với trình duyệt của người dùng dựa trên session cookie, có identifier được ánh xạ với JWT.

Để ủy quyền authentication và lấy token một cách an toàn, Edge Service phải được đăng ký làm OAuth2 Client trong Keycloak. Hãy xem cách làm.

#### 11.3.3 Đăng ký ứng dụng trong Keycloak

Như bạn đã biết ở các phần trước, OAuth2 Client là ứng dụng có thể yêu cầu xác thực người dùng và cuối cùng nhận token từ Authorization Server. Trong kiến trúc Polar Bookshop, vai trò này do Edge Service đảm nhận. Khi dùng OIDC/OAuth2, bạn cần đăng ký mỗi OAuth2 Client với Authorization Server trước khi dùng nó để xác thực người dùng.

Client có thể là *public* hoặc *confidential*. Ta đăng ký ứng dụng làm public Client nếu nó không giữ được bí mật. Chẳng hạn, ứng dụng di động sẽ được đăng ký làm public Client. Ngược lại, confidential Client là những ứng dụng giữ được bí mật, và thường là ứng dụng backend như Edge Service. Quy trình đăng ký của hai loại tương tự nhau. Khác biệt chính là confidential Client bắt buộc phải tự xác thực với Authorization Server, chẳng hạn dựa vào một shared secret. Đó là một lớp bảo vệ bổ sung mà ta không dùng được cho public Client, vì chúng không có cách nào lưu shared secret an toàn.

> **Thế lưỡng nan về Client trong OAuth2**
>
> Vai trò Client có thể được gán cho ứng dụng frontend hoặc backend. Khác biệt chính là mức độ security của giải pháp. Client là thực thể nhận token từ Authorization Server. Client sẽ phải lưu chúng ở đâu đó để dùng trong các request tiếp theo của cùng người dùng. Token là dữ liệu nhạy cảm cần được bảo vệ, và không nơi nào tốt hơn một ứng dụng backend để làm việc đó. Nhưng không phải lúc nào cũng làm được vậy.
>
> Đây là quy tắc kinh nghiệm của tôi. Nếu frontend là ứng dụng di động hoặc desktop như iOS hay Android, thì đó sẽ là OAuth2 Client, và được xếp loại *public* Client. Bạn có thể dùng các library như AppAuth ([https://appauth.io](https://appauth.io/)) để thêm hỗ trợ OIDC/OAuth2 và lưu token an toàn nhất có thể trên thiết bị. Nếu frontend là ứng dụng web (như trong Polar Bookshop), thì một service backend nên làm Client. Trong trường hợp này, nó được xếp loại *confidential* Client.
>
> Lý do của sự phân biệt này là dù bạn cố giấu token OIDC/OAuth2 trong trình duyệt đến đâu (cookie, local storage, session storage), chúng vẫn luôn có nguy cơ bị lộ và bị lạm dụng. “Từ góc độ security, gần như không thể bảo vệ token trong một ứng dụng web frontend.” Đó là điều chuyên gia application security Philippe De Ryck viết **a**, khuyến nghị các kỹ sư dựa vào pattern backend-for-frontend và để một ứng dụng backend xử lý token.
>
> Tôi khuyên bạn đặt tương tác giữa trình duyệt và backend trên nền session cookie (như bạn làm với monolith) và để ứng dụng backend chịu trách nhiệm điều khiển luồng xác thực cũng như sử dụng token do Authorization Server cấp, kể cả với SPA. Đó là best practice hiện tại được các chuyên gia security khuyến nghị.
>
> **a** P. De Ryck, “A Critical Analysis of Refresh Token Rotation in Single-page Applications,” blog *Ping Identity*, ngày 18 tháng 3 năm 2021, http://mng.bz/QWG6.

Vì Edge Service sẽ là OAuth2 Client trong hệ thống Polar Bookshop, hãy đăng ký nó với Keycloak. Ta có thể dựa vào Keycloak Admin CLI thêm một lần nữa.

Đảm bảo container Keycloak bạn khởi động trước đó vẫn đang chạy. Sau đó mở cửa sổ Terminal và vào bash console bên trong container Keycloak:

```bash
$ docker exec -it polar-keycloak bash
```

Tiếp theo, chuyển đến thư mục chứa các script Keycloak Admin CLI:

```bash
$ cd /opt/keycloak/bin
```

Như bạn đã biết, Admin CLI được bảo vệ bằng username và mật khẩu ta đã định nghĩa trong Docker Compose cho container Keycloak, nên ta cần bắt đầu một session đã xác thực trước khi chạy bất kỳ lệnh nào khác:

```bash
$ ./kcadm.sh config credentials --server http://localhost:8080 \
    --realm master --user user --password password
```

Cuối cùng, đăng ký Edge Service làm OAuth2 Client trong realm `PolarBookshop`:

```bash
$ ./kcadm.sh create clients -r PolarBookshop \
    -s clientId=edge-service \  ❶
    -s enabled=true \  ❷
    -s publicClient=false \  ❸
    -s secret=polar-keycloak-secret \  ❹
    -s 'redirectUris=["http://localhost:9000","http://localhost:9000/login/oauth2/code/*"]'  ❺
```

❶ Identifier của OAuth2 Client

❷ Client phải được bật.

❸ Edge Service là confidential client, không phải public.

❹ Vì là confidential client, nó cần một secret để xác thực với Keycloak.

❺ Các URL của ứng dụng mà Keycloak được phép redirect request đến sau khi người dùng đăng nhập hoặc đăng xuất

Các redirect URL hợp lệ là những endpoint do ứng dụng OAuth2 Client (Edge Service) expose, nơi Keycloak sẽ redirect các request xác thực đến. Vì Keycloak có thể đưa thông tin nhạy cảm vào request redirect, ta muốn giới hạn những ứng dụng và endpoint nào được phép nhận thông tin đó. Như bạn sẽ thấy sau này, redirect URL cho request xác thực sẽ là `http://localhost:9000/login/oauth2/code/*`, theo định dạng mặc định của Spring Security. Để hỗ trợ redirect sau thao tác đăng xuất, ta cũng cần thêm `http://localhost:9000` làm redirect URL hợp lệ.

Phần này đến đây là xong. Trong repository mã nguồn đi kèm sách, tôi đã đưa vào một file JSON để bạn nạp toàn bộ cấu hình khi khởi động container Keycloak về sau (Chapter11/11-end/polar-deployment/docker/keycloak/realm-config.json). Giờ bạn đã quen với Keycloak, bạn có thể cập nhật định nghĩa container để đảm bảo luôn có cấu hình cần thiết khi khởi động. Sao chép file JSON vào đúng đường dẫn đó trong dự án của bạn, và cập nhật service `polar-keycloak` trong file docker-compose.yml như sau.

**Listing 11.4 Import cấu hình realm vào container Keycloak**

```yaml
version: "3.8"
services:
  ...

  polar-keycloak:
    image: quay.io/keycloak/keycloak:19.0
    container_name: "polar-keycloak"
    command: start-dev --import-realm  ❶
    volumes:  ❷
      - ./keycloak:/opt/keycloak/data/import
    environment:
      - KEYCLOAK_ADMIN=user
      - KEYCLOAK_ADMIN_PASSWORD=password
    ports:
      - 8080:8080
```

❶ Import cấu hình được cung cấp lúc khởi động

❷ Cấu hình một volume để nạp file cấu hình vào container

> **Vì sao chọn Keycloak**
>
> Tôi quyết định dùng Keycloak vì nó là giải pháp mã nguồn mở đã trưởng thành để tự vận hành một Authorization Server. Sau nhu cầu ngày càng tăng từ cộng đồng, Spring đã khởi động một dự án mới là Spring Authorization Server (https://github.com/spring-projects/spring-authorization-server). Từ phiên bản 0.2.0, nó đã là giải pháp sẵn sàng cho production để thiết lập một OAuth2 Authorization Server. Tại thời điểm viết sách, dự án đã hiện thực những tính năng OAuth2 phổ biến nhất, và đang tiếp tục mở rộng hỗ trợ cho các tính năng riêng của OIDC. Bạn có thể theo dõi tiến độ và đóng góp cho dự án trên GitHub.
>
> Một lựa chọn khác là dùng giải pháp SaaS như Okta ([www.okta.com](http://www.okta.com/)) hoặc Auth0 ([https://auth0.com](https://auth0.com/)). Cả hai đều là giải pháp xuất sắc để có OIDC/OAuth2 dưới dạng managed service, và tôi khuyến khích bạn thử. Với cuốn sách này, tôi muốn dùng một giải pháp mà bạn có thể chạy và tái hiện một cách tin cậy trong môi trường cục bộ, không phụ thuộc vào service khác vốn có thể thay đổi theo thời gian và làm các hướng dẫn của tôi ở đây không còn đúng.

Trước khi đi tiếp, hãy dừng mọi container đang chạy. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker/docker-compose.yml) và chạy lệnh sau:

```bash
$ docker-compose down
```

Giờ ta đã có đủ mọi mảnh ghép để refactor Edge Service sao cho nó dùng chiến lược authentication dựa trên OIDC/OAuth2, JWT và Keycloak. Điều tuyệt nhất là chiến lược này dựa trên các chuẩn và được mọi ngôn ngữ cùng framework lớn hỗ trợ (frontend, backend, mobile, IoT), kể cả Spring Security.

### 11.4 Xác thực người dùng bằng Spring Security và OpenID Connect

Như đã đề cập, Spring Security hỗ trợ nhiều chiến lược authentication. Thiết lập security hiện tại của Edge Service xử lý tài khoản người dùng và authentication qua form đăng nhập do chính ứng dụng cung cấp. Giờ bạn đã biết về OpenID Connect, ta có thể refactor ứng dụng để ủy quyền xác thực người dùng cho Keycloak qua giao thức OIDC.

Trước đây, phần hỗ trợ OAuth2 nằm trong một dự án riêng tên là Spring Security OAuth, mà bạn dùng như một phần của Spring Cloud Security để áp dụng OAuth2 trong ứng dụng cloud native. Cả hai dự án đó nay đã bị deprecate, nhường chỗ cho phần hỗ trợ OAuth2 và OpenID Connect native, toàn diện hơn, được đưa vào dự án Spring Security chính từ phiên bản 5. Chương này tập trung vào việc dùng phần hỗ trợ OIDC/OAuth2 mới trong Spring Security 5 để xác thực người dùng của Polar Bookshop.

> **Lưu ý**
>
> Nếu đang làm một dự án dùng các dự án đã deprecate là Spring Security OAuth và Spring Cloud Security, bạn có thể xem các Chương 12 đến 15 của cuốn *Spring Security in Action* của Laurenţiu Spilcǎ (Manning, 2020), nơi chúng được giải thích rất chi tiết.

Với Spring Security và phần hỗ trợ OAuth2/OIDC của nó, phần này sẽ chỉ cho bạn cách làm những việc sau cho Edge Service:

- Dùng OpenID Connect để xác thực người dùng.
- Cấu hình đăng xuất cho người dùng.
- Trích xuất thông tin về người dùng đã xác thực.

Bắt đầu nào!

#### 11.4.1 Thêm các dependency mới

Trước hết, ta cần cập nhật dependency cho Edge Service. Ta có thể thay dependency Spring Security starter hiện có bằng starter cụ thể hơn là OAuth2 Client, bổ sung hỗ trợ các tính năng client OIDC/OAuth2. Ngoài ra, ta có thể thêm dependency Spring Security Test, cung cấp thêm hỗ trợ để test các kịch bản security trong Spring.

Mở file build.gradle của dự án Edge Service (edge-service) và thêm các dependency mới. Nhớ refresh hoặc reimport các dependency Gradle sau khi thêm.

**Listing 11.5 Thêm dependency cho Spring Security OAuth2 Client**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-oauth2-client'
  testImplementation 'org.springframework.security:spring-security-test'
}
```

> **Tích hợp Spring với Keycloak**
>
> Khi chọn Keycloak làm Authorization Server, một phương án thay cho hỗ trợ OpenID Connect/OAuth2 native của Spring Security là Keycloak Spring Adapter. Đó là library do chính dự án Keycloak cung cấp để tích hợp với Spring Boot và Spring Security, nhưng nó đã bị khai tử sau khi Keycloak 17 phát hành.
>
> Nếu đang làm một dự án dùng Keycloak Spring Adapter, bạn có thể xem các bài viết của tôi về chủ đề này ([www.thomasvitale.com/tag/keycloak](http://www.thomasvitale.com/tag/keycloak)) hoặc Chương 9 của cuốn *Spring Microservices in Action*, ấn bản thứ hai, của John Carnell và Illary Huaylupo Sánchez (Manning, 2021).

#### 11.4.2 Cấu hình tích hợp giữa Spring Security và Keycloak

Sau khi thêm các dependency Spring Security liên quan, ta cần cấu hình việc tích hợp với Keycloak. Ở phần trước, ta đã đăng ký Edge Service trong Keycloak làm OAuth2 Client, định nghĩa cả client identifier (`edge-service`) lẫn shared secret (`polar-keycloak-secret`). Giờ ta sẽ dùng thông tin đó để cho Spring Security biết cách tương tác với Keycloak.

Mở file application.yml trong dự án Edge Service và thêm cấu hình sau.

**Listing 11.6 Cấu hình Edge Service làm OAuth2 Client**

```yaml
spring:
  security:
    oauth2:
      client:
        registration:
          keycloak:  ❶
            client-id: edge-service  ❷
            client-secret: polar-keycloak-secret  ❸
            scope: openid  ❹
        provider:
          keycloak:  ❺
            issuer-uri: http://localhost:8080/realms/PolarBookshop  ❻
```

❶ Tên định danh Client registration trong Spring Security (gọi là “registrationId”). Có thể là chuỗi bất kỳ.

❷ Identifier của OAuth2 Client như đã định nghĩa trong Keycloak

❸ Shared secret mà Client dùng để xác thực với Keycloak

❹ Danh sách các scope mà Client muốn được truy cập. Scope openid kích hoạt OIDC authentication trên nền OAuth2.

❺ Cùng tên đã dùng làm “registrationId” vài dòng phía trên

❻ URL Keycloak cung cấp thông tin về mọi endpoint OAuth2 và OIDC liên quan của realm cụ thể

Mỗi Client registration trong Spring Security phải có một identifier (*registrationId*). Trong ví dụ này, đó là `keycloak`. Registration identifier được dùng để dựng URL nơi Spring Security nhận Authorization Code từ Keycloak. Template URL mặc định là /login/oauth2/code/{registrationId}. Với Edge Service, URL đầy đủ là http://localhost:9000/login/oauth2/code/keycloak, mà ta đã cấu hình trong Keycloak là redirect URL hợp lệ.

Scope là khái niệm của OAuth2 để giới hạn quyền truy cập của ứng dụng vào tài nguyên người dùng. Bạn có thể xem chúng như role, nhưng dành cho ứng dụng thay vì người dùng. Khi dùng phần mở rộng OpenID Connect trên nền OAuth2 để kiểm chứng danh tính người dùng, ta cần đưa vào scope `openid` để báo cho Authorization Server và nhận một ID Token chứa dữ liệu về việc xác thực người dùng. Chương sau sẽ giải thích thêm về scope trong ngữ cảnh authorization.

Giờ ta đã định nghĩa việc tích hợp với Keycloak, hãy cấu hình Spring Security để áp dụng các chính sách security mong muốn.

#### 11.4.3 Cấu hình Spring Security cơ bản

Nơi trung tâm để định nghĩa và cấu hình chính sách security trong Spring Security là một class `SecurityWebFilterChain`. Edge Service hiện được cấu hình yêu cầu xác thực người dùng cho mọi endpoint, và dùng chiến lược authentication dựa trên form đăng nhập. Hãy đổi sang dùng OIDC authentication.

Đối tượng `ServerHttpSecurity` cung cấp hai cách cấu hình OAuth2 Client trong Spring Security. Với `oauth2Login()`, bạn có thể cấu hình ứng dụng hoạt động như một OAuth2 Client và đồng thời xác thực người dùng qua OpenID Connect. Với `oauth2Client()`, ứng dụng sẽ không xác thực người dùng, nên bạn phải tự định nghĩa một cơ chế authentication khác. Ta muốn dùng OIDC authentication, nên sẽ dùng `oauth2Login()` với cấu hình mặc định. Cập nhật class `SecurityConfig` như sau.

**Listing 11.7 Yêu cầu authentication cho mọi endpoint thông qua OIDC**

```java
@EnableWebFluxSecurity
public class SecurityConfig {

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
   ServerHttpSecurity http
  ) {
    return http
      .authorizeExchange(exchange ->
        exchange.anyExchange().authenticated())
      .oauth2Login(Customizer.withDefaults())  ❶
      .build();
  }
}
```

❶ Bật xác thực người dùng bằng OAuth2/OpenID Connect

Hãy kiểm chứng rằng nó hoạt động đúng. Trước hết, khởi động các container Redis và Keycloak. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker/docker-compose.yml) và chạy lệnh sau:

```bash
$ docker-compose up -d polar-redis polar-keycloak
```

Sau đó chạy ứng dụng Edge Service (`./gradlew bootRun`), mở trình duyệt và truy cập http://localhost:9000. Bạn sẽ được redirect đến trang đăng nhập do Keycloak phục vụ, nơi bạn có thể xác thực bằng một trong các người dùng ta đã tạo trước đó (hình 11.4).

![Hình 11.4. Trang đăng nhập Keycloak của realm Polar Bookshop, hiển thị sau khi Edge Service kích hoạt luồng xác thực OIDC](images/11-security-authentication-and-spa/fig-04.png)

*Hình 11.4. Trang đăng nhập Keycloak của realm Polar Bookshop, hiển thị sau khi Edge Service kích hoạt luồng xác thực OIDC*

Ví dụ, đăng nhập với tư cách Isabelle (`isabelle`/`password`) và chú ý cách Keycloak redirect bạn trở lại Edge Service sau khi kiểm tra thông tin đăng nhập đã nhập. Vì Edge Service không expose nội dung nào qua root endpoint, bạn sẽ thấy một thông báo lỗi (“Whitelabel Error Page”). Nhưng đừng lo! Đó là nơi sau này ta sẽ tích hợp frontend Angular. Điểm cốt yếu của bài test này là Edge Service yêu cầu bạn phải được xác thực trước khi truy cập bất kỳ endpoint nào của nó, và nó đã kích hoạt luồng xác thực OIDC.

Khi thử xong luồng xác thực OIDC, dừng ứng dụng bằng Ctrl-C.

Nếu xác thực thành công, Spring Security sẽ bắt đầu một session đã xác thực với trình duyệt và lưu thông tin về người dùng. Ở phần sau, bạn sẽ thấy cách lấy và sử dụng thông tin đó.

#### 11.4.4 Xem xét context của người dùng đã xác thực

Trong quá trình xác thực, Spring Security định nghĩa một context để giữ thông tin về người dùng và ánh xạ session người dùng với một ID Token. Trong phần này, bạn sẽ tìm hiểu thêm về context này, các class liên quan, cách lấy dữ liệu và mở nó ra qua endpoint mới `/user` trong Edge Service.

Trước hết, hãy định nghĩa model `User` để gom username, tên, họ và các role của một người dùng đã xác thực. Đó là những thông tin ta đã cung cấp khi đăng ký hai người dùng trong Keycloak, và cũng là thông tin được trả về trong ID Token. Trong package mới `com.polarbookshop.edgeservice.user`, tạo record `User` như sau.

**Listing 11.8 Tạo record `User` để giữ thông tin về người dùng đã xác thực**

```java
package com.polarbookshop.edgeservice.user;

import java.util.List;

public record User(  ❶
  String username,
  String firstName,
  String lastName,
  List<String> roles
){}
```

❶ Data class immutable giữ dữ liệu người dùng

Bất kể chiến lược authentication nào được áp dụng (username/password, OpenID Connect/OAuth2 hay SAML2), Spring Security giữ thông tin về người dùng đã xác thực (còn gọi là *principal*) trong một đối tượng `Authentication`. Với OIDC, đối tượng principal có kiểu `OidcUser`, và đó là nơi Spring Security lưu ID Token. Đến lượt mình, `Authentication` được lưu trong một đối tượng `SecurityContext`.

Một cách truy cập đối tượng `Authentication` của người dùng đang đăng nhập là trích nó từ `SecurityContext` tương ứng, lấy được từ `ReactiveSecurityContextHolder` (hoặc `SecurityContextHolder` với ứng dụng imperative). Hình 11.5 minh họa mối liên hệ giữa tất cả các đối tượng này.

![Hình 11.5. Các class chính dùng để lưu thông tin về người dùng đang được xác thực](images/11-security-authentication-and-spa/fig-05.png)

*Hình 11.5. Các class chính dùng để lưu thông tin về người dùng đang được xác thực*

Bạn có thể làm việc đó theo các bước sau:

1. Tạo class `UserController` gắn annotation `@RestController` trong package `com.polarbookshop.edgeservice.user`.
2. Định nghĩa một phương thức xử lý request `GET` đến endpoint mới `/user`.
3. Trả về một đối tượng `User` cho người dùng đang được xác thực, lấy thông tin cần thiết từ `OidcUser`. Để lấy đúng dữ liệu, ta có thể dùng chuỗi lời gọi như ở hình 11.5.

Phương thức thu được trong class `UserController` sẽ như sau:

```java
@GetMapping("user")
public Mono<User> getUser() {
  return ReactiveSecurityContextHolder.getContext()  ❶
    .map(SecurityContext::getAuthentication)  ❷
    .map(authentication ->
      (OidcUser) authentication.getPrincipal())  ❸
    .map(oidcUser ->  ❹
      new User(
        oidcUser.getPreferredUsername(),
        oidcUser.getGivenName(),
        oidcUser.getFamilyName(),
        List.of("employee", "customer")
      )
  );
}
```

❶ Lấy SecurityContext của người dùng đang được xác thực từ ReactiveSecurityContextHolder

❷ Lấy Authentication từ SecurityContext

❸ Lấy principal từ Authentication. Với OIDC, nó có kiểu OidcUser.

❹ Dựng đối tượng User bằng dữ liệu từ OidcUser (trích từ ID Token)

Trong chương tiếp theo, tập trung vào chiến lược authorization, ta sẽ cấu hình Keycloak để đưa một claim `roles` tùy chỉnh vào ID Token và dùng giá trị đó để dựng đối tượng `User` trong class `UserController`. Cho đến lúc đó, ta dùng một danh sách giá trị cố định.

Với controller của Spring Web MVC và WebFlux, ngoài việc dùng trực tiếp `ReactiveSecurityContextHolder`, ta có thể dùng annotation `@CurrentSecurityContext` và `@AuthenticationPrincipal` để inject lần lượt `SecurityContext` và principal (trong trường hợp này là `OidcUser`).

Hãy đơn giản hóa phần hiện thực của phương thức `getUser()` bằng cách inject trực tiếp đối tượng `OidcUser` làm đối số. Kết quả cuối cùng của class `UserController` được trình bày trong listing sau.

**Listing 11.9 Trả về thông tin về người dùng đang được xác thực**

```java
package com.polarbookshop.edgeservice.user;

import java.util.List;
import reactor.core.publisher.Mono;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class UserController {

  @GetMapping("user")
  public Mono<User> getUser(
   @AuthenticationPrincipal OidcUser oidcUser  ❶
  ) {
    var user = new User(  ❷
      oidcUser.getPreferredUsername(),
      oidcUser.getGivenName(),
      oidcUser.getFamilyName(),
      List.of("employee", "customer")
    );
    return Mono.just(user);  ❸
  }
}
```

❶ Inject đối tượng OidcUser chứa thông tin về người dùng đang được xác thực

❷ Dựng đối tượng User từ các claim liên quan có trong OidcUser

❸ Bọc đối tượng User trong một reactive publisher, vì Edge Service là ứng dụng reactive

Đảm bảo Keycloak và Redis từ phần trước vẫn đang chạy, chạy ứng dụng Edge Service (`./gradlew bootRun`), mở cửa sổ trình duyệt ẩn danh và truy cập http://localhost:9000/user. Spring Security sẽ redirect bạn đến Keycloak, nơi yêu cầu bạn đăng nhập bằng username và mật khẩu. Ví dụ, xác thực với tư cách Bjorn (`bjorn/password`). Sau khi xác thực thành công, bạn sẽ được redirect trở lại endpoint `/user`. Kết quả như sau:

```json
{
  "username": "bjorn",
  "firstName": "Bjorn",
  "lastName": "Vinterberg",
  "roles": [
    "employee",
    "customer"
  ]
}
```

> **Lưu ý**
>
> Danh sách `roles` chứa các giá trị hardcode. Ở chương sau, ta sẽ sửa để nó trả về các role thực sự được gán cho mỗi người dùng trong Keycloak.

Khi thử xong endpoint mới, dừng ứng dụng bằng Ctrl-C và dừng các container bằng `docker-compose down`.

Hãy xem điều gì đã diễn ra khi bạn cố truy cập endpoint `/user` và bị redirect đến Keycloak. Sau khi kiểm tra thành công thông tin đăng nhập của người dùng, Keycloak gọi ngược lại Edge Service và gửi ID Token của người dùng vừa được xác thực. Sau đó Edge Service lưu token và redirect trình duyệt đến endpoint được yêu cầu, kèm một session cookie. Từ đó trở đi, mọi giao tiếp giữa trình duyệt và Edge Service dùng session cookie đó để nhận ra context đã xác thực của người dùng ấy. Không token nào bị lộ ra trình duyệt.

ID Token được lưu trong `OidcUser`, là một phần của `Authentication` và cuối cùng nằm trong `SecurityContext`. Ở Chương 9, ta đã dùng dự án Spring Session để Edge Service lưu dữ liệu session trong một data service bên ngoài (Redis), nhờ đó nó vẫn stateless và scale out được. Các đối tượng `SecurityContext` nằm trong dữ liệu session nên được tự động lưu vào Redis, giúp Edge Service scale out mà không gặp vấn đề gì.

Một cách khác để lấy người dùng đang được xác thực (*principal*) là từ context gắn với một HTTP request cụ thể (gọi là *exchange*). Ta sẽ dùng cách này để cập nhật cấu hình rate limiter. Ở Chương 9, ta đã hiện thực rate limiting bằng Spring Cloud Gateway và Redis. Hiện tại, việc giới hạn được tính dựa trên tổng số request nhận được mỗi giây. Ta nên cập nhật để áp dụng rate limit độc lập cho từng người dùng.

Mở class `RateLimiterConfig` và cấu hình cách trích username của principal đang được xác thực từ request. Nếu không xác định được người dùng nào (tức request chưa được xác thực, *anonymous*), ta dùng một key mặc định để áp dụng rate limiting chung cho tất cả request chưa xác thực.

**Listing 11.10 Cấu hình rate limiting cho từng người dùng**

```java
@Configuration
public class RateLimiterConfig {

  @Bean
  KeyResolver keyResolver() {
    return exchange -> exchange.getPrincipal()  ❶
      .map(Principal::getName)  ❷
      .defaultIfEmpty("anonymous");  ❸
  }
}
```

❶ Lấy người dùng đang được xác thực (principal) từ request hiện tại (exchange)

❷ Trích username từ principal

❸ Nếu request chưa được xác thực, dùng “anonymous” làm key mặc định để áp dụng rate limiting.

Đến đây là xong phần cấu hình cơ bản để xác thực người dùng Polar Bookshop bằng OpenID Connect. Phần sau sẽ trình bày cách đăng xuất hoạt động trong Spring Security và cách tùy chỉnh nó cho kịch bản OAuth2/OIDC.

#### 11.4.5 Cấu hình đăng xuất trong Spring Security và Keycloak

Đến giờ, ta đã giải quyết các thách thức và giải pháp để xác thực người dùng trong hệ thống phân tán. Tuy vậy, ta vẫn cần cân nhắc điều gì xảy ra khi người dùng đăng xuất.

Trong Spring Security, đăng xuất dẫn đến việc mọi dữ liệu session gắn với người dùng bị xóa. Khi dùng OpenID Connect/OAuth2, các token mà Spring Security lưu cho người dùng đó cũng bị xóa. Tuy nhiên, người dùng vẫn còn một session đang hoạt động trong Keycloak. Cũng như quá trình xác thực có sự tham gia của cả Keycloak lẫn Edge Service, đăng xuất hoàn toàn một người dùng đòi hỏi phải truyền request đăng xuất đến cả hai thành phần.

Mặc định, việc đăng xuất khỏi một ứng dụng được Spring Security bảo vệ sẽ không ảnh hưởng đến Keycloak. May mắn là Spring Security cung cấp bản hiện thực đặc tả “OpenID Connect RP-Initiated Logout”, định nghĩa cách một request đăng xuất được truyền từ OAuth2 Client (Relying Party) đến Authorization Server. Bạn sẽ sớm thấy cách cấu hình nó cho Edge Service.

> **Lưu ý**
>
> Đặc tả OpenID Connect bao gồm vài kịch bản khác nhau cho quản lý session và đăng xuất. Nếu muốn tìm hiểu thêm, tôi khuyên bạn xem các tài liệu chính thức về OIDC Session Management (https://openid.net/specs/openid-connect-session-1_0.html), OIDC Front-Channel Logout (https://openid.net/specs/openid-connect-frontchannel-1_0.html), OIDC Back-Channel Logout (https://openid.net/specs/openid-connect-backchannel-1_0.html) và OIDC RP-Initiated Logout (https://openid.net/specs/openid-connect-rpinitiated-1_0.html).

Spring Security hỗ trợ đăng xuất bằng cách gửi request `POST` đến endpoint `/logout` mà framework hiện thực và expose theo mặc định. Ta muốn bật kịch bản RP-Initiated Logout để khi người dùng đăng xuất khỏi ứng dụng, họ cũng được đăng xuất khỏi Authorization Server. Spring Security hỗ trợ đầy đủ kịch bản này và cung cấp đối tượng `OidcClientInitiatedServerLogoutSuccessHandler` để bạn cấu hình cách truyền request đăng xuất đến Keycloak.

Giả sử tính năng RP-Initiated Logout được bật. Khi đó, sau khi người dùng đã đăng xuất thành công khỏi Spring Security, Edge Service sẽ gửi request đăng xuất đến Keycloak thông qua trình duyệt (bằng redirect). Tiếp theo, có lẽ bạn muốn người dùng được redirect trở lại ứng dụng sau khi thao tác đăng xuất cũng đã được thực hiện trên Authorization Server.

Bạn có thể cấu hình nơi người dùng được redirect đến sau khi đăng xuất bằng phương thức `setPostLogoutRedirectUri()` của class `OidcClientInitiatedServerLogoutSuccessHandler`. Bạn có thể chỉ định một URL trực tiếp, nhưng cách đó không ổn trong môi trường cloud do có nhiều biến số như hostname, tên service và giao thức (`http` hay `https`). Team Spring Security biết điều đó, và họ đã thêm hỗ trợ các placeholder được resolve động lúc runtime. Thay vì hardcode giá trị URL, bạn có thể dùng placeholder `{baseUrl}`. Khi chạy Edge Service cục bộ, placeholder sẽ được resolve thành `http://localhost:9000`. Nếu bạn chạy nó trên cloud phía sau một proxy có TLS termination và truy cập được qua tên DNS `polarbookshop.com`, nó sẽ tự động được thay bằng `https://polarbookshop.com`.

Tuy nhiên, cấu hình Client trong Keycloak yêu cầu URL chính xác. Đó là lý do ta đã thêm `http://localhost:9000` vào danh sách redirect URL hợp lệ khi đăng ký Edge Service trong Keycloak. Trong production, bạn sẽ phải cập nhật danh sách redirect URL hợp lệ trong Keycloak cho khớp với các URL thực tế dùng ở đó.

Hình 11.6 minh họa kịch bản đăng xuất tôi vừa mô tả.

![Hình 11.6. Khi người dùng đăng xuất, request được Spring Security xử lý trước, sau đó chuyển tiếp đến Keycloak, và cuối cùng người dùng được redirect về ứng dụng.](images/11-security-authentication-and-spa/fig-06.png)

*Hình 11.6. Khi người dùng đăng xuất, request được Spring Security xử lý trước, sau đó chuyển tiếp đến Keycloak, và cuối cùng người dùng được redirect về ứng dụng.*

Vì chức năng đăng xuất của ứng dụng đã được Spring Security cung cấp sẵn, bạn chỉ cần bật và cấu hình RP-Initiated Logout cho Edge Service:

1. Trong class `SecurityConfig`, định nghĩa phương thức `oidcLogoutSuccessHandler()` để dựng một đối tượng `OidcClientInitiatedServerLogoutSuccessHandler`.
2. Cấu hình URL redirect sau đăng xuất bằng phương thức `setPostLogoutRedirectUri()`.
3. Gọi phương thức `oidcLogoutSuccessHandler()` từ phần cấu hình `logout()` định nghĩa trong bean `SecurityWebFilterChain`.

Cấu hình thu được trong class `SecurityConfig` như sau.

**Listing 11.11 Cấu hình RP-Initiated Logout và redirect khi đăng xuất**

```java
package com.polarbookshop.edgeservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.client.oidc.web.server.logout.OidcClientInitiatedServerLogoutSuccessHandler;
import org.springframework.security.oauth2.client.registration.ReactiveClientRegistrationRepository;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.authentication.logout.ServerLogoutSuccessHandler;

@EnableWebFluxSecurity
public class SecurityConfig {

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
    ServerHttpSecurity http,
    ReactiveClientRegistrationRepository clientRegistrationRepository
  ) {
    return http
      .authorizeExchange(exchange ->
        exchange.anyExchange().authenticated())
      .oauth2Login(Customizer.withDefaults())
      .logout(logout -> logout.logoutSuccessHandler(  ❶
        oidcLogoutSuccessHandler(clientRegistrationRepository)))
      .build();
  }

  private ServerLogoutSuccessHandler oidcLogoutSuccessHandler(
    ReactiveClientRegistrationRepository clientRegistrationRepository
  ) {
    var oidcLogoutSuccessHandler =
        new OidcClientInitiatedServerLogoutSuccessHandler(
          clientRegistrationRepository);
    oidcLogoutSuccessHandler
      .setPostLogoutRedirectUri("{baseUrl}");  ❷
    return oidcLogoutSuccessHandler;
  }
}
```

❶ Định nghĩa một handler tùy chỉnh cho trường hợp thao tác đăng xuất hoàn tất thành công

❷ Sau khi đăng xuất khỏi OIDC Provider, Keycloak sẽ redirect người dùng đến base URL của ứng dụng do Spring tính động (cục bộ là http://localhost:9000).

> **Lưu ý**
>
> Bean `ReactiveClientRegistrationRepository` được Spring Boot tự động cấu hình để lưu thông tin về các client đã đăng ký với Keycloak, và được Spring Security dùng cho mục đích authentication/authorization. Trong ví dụ của ta, chỉ có một client: client ta đã cấu hình trước đó trong file application.yml.

Tôi chưa yêu cầu bạn test chức năng đăng xuất ngay. Lý do sẽ rõ sau khi ta đưa frontend Angular vào hệ thống Polar Bookshop.

Tính năng xác thực người dùng dựa trên OpenID Connect/OAuth2 giờ đã hoàn chỉnh, gồm cả đăng xuất và các vấn đề về scalability. Nếu Edge Service dùng một template engine như Thymeleaf để dựng frontend, những gì ta đã làm là đủ. Tuy nhiên, khi tích hợp một ứng dụng backend được bảo vệ với một SPA như Angular, còn vài khía cạnh cần cân nhắc. Đó là trọng tâm của phần tiếp theo.

### 11.5 Tích hợp Spring Security với SPA

Phần frontend web của kiến trúc microservices và các hệ thống phân tán khác thường được xây dựng dưới dạng một hoặc nhiều single-page application bằng các framework như Angular, React hay Vue. Phân tích cách tạo SPA không thuộc phạm vi sách này, nhưng việc xem cần thay đổi gì để hỗ trợ những frontend client như vậy là thiết yếu.

Đến giờ, bạn đã tương tác với các service cấu thành hệ thống Polar Bookshop qua cửa sổ Terminal. Trong phần này, ta sẽ thêm một ứng dụng Angular làm frontend của hệ thống. Nó sẽ được một container NGINX phục vụ và truy cập qua gateway do Edge Service cung cấp. Hỗ trợ một SPA sẽ cần thêm một số cấu hình trong Spring Security để xử lý các vấn đề như Cross-Origin Request Sharing (CORS) và Cross-Site Request Forgery (CSRF). Phần này chỉ ra cách làm.

#### 11.5.1 Chạy ứng dụng Angular

Hệ thống Polar Bookshop sẽ có một ứng dụng Angular làm frontend. Vì sách này không đề cập công nghệ và pattern frontend, tôi đã chuẩn bị sẵn một ứng dụng. Ta chỉ cần quyết định cách đưa nó vào hệ thống Polar Bookshop.

Một phương án là để Edge Service phục vụ các tài nguyên tĩnh của SPA. Ứng dụng Spring Boot phục vụ frontend thường đặt mã nguồn trong src/main/resources. Đó là chiến lược tiện lợi khi dùng template engine như Thymeleaf, nhưng với SPA như Angular, tôi thích giữ code trong một module riêng hơn. SPA có công cụ phát triển, build và release riêng, nên có thư mục riêng thì gọn gàng và dễ bảo trì hơn. Sau đó bạn có thể cấu hình Spring Boot để xử lý tài nguyên tĩnh của SPA lúc build và đưa chúng vào bản release cuối cùng.

Phương án khác là có một service chuyên lo phục vụ tài nguyên tĩnh của Angular. Đó là chiến lược ta sẽ dùng cho Polar Bookshop. Tôi đã đóng gói sẵn ứng dụng Angular trong một container NGINX. NGINX ([https://nginx.org](https://nginx.org/)) cung cấp các tính năng của HTTP server, và rất tiện để phục vụ tài nguyên tĩnh như các file HTML, CSS và JavaScript cấu thành ứng dụng Angular.

Hãy chạy frontend của Polar Bookshop (`polar-ui`) trong Docker. Trước tiên, vào repository `polar-deployment` và mở file Docker Compose (docker/docker-compose.yml). Sau đó thêm cấu hình để chạy `polar-ui` và expose nó qua port 9004.

**Listing 11.12 Chạy ứng dụng Angular dưới dạng container**

```yaml
version: "3.8"
services:
  ...

  polar-ui:
    image: "ghcr.io/polarbookshop/polar-ui:v1"  ❶
    container_name: "polar-ui"
    ports:
      - 9004:9004  ❷
    environment:
      - PORT=9004  ❸
```

❶ Container image tôi đã build để đóng gói ứng dụng Angular

❷ NGINX sẽ phục vụ SPA trên port 9004.

❸ Cấu hình port của NGINX server

Cũng như các ứng dụng khác trong hệ thống Polar Bookshop, ta không muốn ứng dụng Angular bị truy cập trực tiếp từ bên ngoài. Thay vào đó, ta muốn nó truy cập được qua gateway do Edge Service cung cấp. Ta có thể làm vậy bằng cách thêm một route mới cho Spring Cloud Gateway để chuyển tiếp mọi request lấy tài nguyên tĩnh đến ứng dụng Polar UI.

Vào dự án Edge Service (edge-service), mở file application.yml và cấu hình route mới như sau.

**Listing 11.13 Cấu hình route gateway mới cho tài nguyên tĩnh của SPA**

```yaml
spring:
  gateway:
    routes:
      - id: spa-route  ❶
        uri: ${SPA_URL:http://localhost:9004}  ❷
        predicates:  ❸
          - Path=/,/*.css,/*.js,/favicon.ico
```

❶ ID của route

❷ Giá trị URI lấy từ biến môi trường, nếu không có thì dùng giá trị mặc định đã chỉ định.

❸ Predicate là danh sách các path khớp với root endpoint và tài nguyên tĩnh của SPA.

URI của ứng dụng Polar UI được tính từ giá trị của một biến môi trường (`SPA_URL`). Nếu biến đó không được định nghĩa, giá trị mặc định viết sau dấu hai chấm (`:`) đầu tiên sẽ được dùng.

> **Lưu ý**
>
> Khi chạy Edge Service dưới dạng container, nhớ cấu hình biến môi trường `SPA_URL`. Trên Docker, bạn có thể dùng tên container và port làm giá trị, tức là `http://polar-ui:9004`.

Hãy thử. Trước tiên, chạy container Polar UI cùng với Redis và Keycloak. Mở cửa sổ Terminal, chuyển đến thư mục chứa file Docker Compose (polar-deployment/docker/docker-compose.yml) và chạy lệnh sau:

```bash
$ docker-compose up -d polar-ui polar-redis polar-keycloak
```

Sau đó build lại dự án Edge Service và chạy ứng dụng (`./gradlew bootRun`). Cuối cùng, mở cửa sổ trình duyệt ẩn danh và truy cập http://localhost:9000.

Spring Security được cấu hình để bảo vệ mọi endpoint và tài nguyên, nên bạn sẽ tự động được redirect đến trang đăng nhập của Keycloak. Sau khi xác thực với tư cách Isabelle hoặc Bjorn, bạn sẽ được redirect trở lại root endpoint của Edge Service, nơi frontend Angular được phục vụ.

Hiện tại bạn chưa làm được gì nhiều. Luồng xác thực được Spring Security kích hoạt khi nhận một request chưa xác thực, nhưng sẽ không hoạt động nếu đó là request AJAX do vấn đề CORS. Ngoài ra, các request `POST` (kể cả thao tác đăng xuất) sẽ thất bại do cơ chế bảo vệ CSRF được Spring Security bật. Trong các phần sau, tôi sẽ chỉ cách cập nhật cấu hình Spring Security để khắc phục các vấn đề đó.

Trước khi đi tiếp, dừng ứng dụng bằng Ctrl-C (nhưng vẫn để các container chạy, bạn sẽ cần chúng).

#### 11.5.2 Điều khiển luồng xác thực

Ở phần trước, bạn thử truy cập trang chủ của Edge Service và được tự động redirect đến Keycloak để nhập username và mật khẩu. Khi frontend gồm các trang render phía server (như khi dùng Thymeleaf), hành vi đó hoạt động tốt và tiện lợi vì không cần cấu hình gì thêm. Nếu bạn chưa được xác thực, hoặc session đã hết hạn, Spring Security sẽ tự động kích hoạt luồng xác thực và redirect trình duyệt đến Keycloak.

Với single-page application, mọi thứ hơi khác. Ứng dụng Angular được backend trả về khi truy cập root endpoint qua một HTTP request `GET` chuẩn do trình duyệt thực hiện. Sau bước đầu tiên đó, SPA tương tác với backend qua các request AJAX. Khi SPA gửi một request AJAX chưa xác thực đến endpoint được bảo vệ, bạn không muốn Spring Security trả lời bằng HTTP response `302` redirect đến Keycloak. Thay vào đó, bạn muốn nó trả về response có status lỗi như HTTP `401 Unauthorized`.

Lý do chính không dùng redirect với SPA là bạn sẽ gặp vấn đề Cross-Origin Request Sharing (CORS). Hãy xét trường hợp một SPA được phục vụ từ https://client.polarbookshop.com và thực hiện HTTP call qua AJAX đến một backend tại https://server.polarbookshop.com. Giao tiếp bị chặn vì hai URL không cùng origin (cùng giao thức, domain và port). Đó là same-origin policy chuẩn mà mọi trình duyệt web đều áp đặt.

CORS là cơ chế cho phép server chấp nhận HTTP call qua AJAX từ một client chạy trên trình duyệt như SPA, kể cả khi hai bên khác origin. Trong Polar Bookshop, ta phục vụ frontend Angular qua gateway hiện thực trong Edge Service (cùng origin). Vì vậy, giữa hai thành phần này không có vấn đề CORS nào. Tuy nhiên, giả sử Spring Security được cấu hình trả lời một AJAX call chưa xác thực bằng redirect đến Keycloak (có origin khác). Khi đó, request sẽ bị chặn vì không được phép redirect sang origin khác trong request AJAX.

> **Lưu ý**
>
> Để tìm hiểu thêm về CORS trong Spring Security, bạn có thể xem Chương 10 của cuốn *Spring Security in Action* của Laurențiu Spilcă (Manning, 2020), nơi chủ đề này được giải thích rất chi tiết. Để có lời giải thích toàn diện về CORS, xem *CORS in Action* của Monsur Hossain (Manning, 2014).

Khi đổi cấu hình Spring Security để trả HTTP response `401` cho request chưa xác thực, SPA có trách nhiệm xử lý lỗi và gọi backend để khởi tạo luồng xác thực. Redirect chỉ là vấn đề trong các request AJAX. Điểm mấu chốt ở đây là lời gọi đến backend để bắt đầu xác thực người dùng không phải request AJAX do Angular gửi. Thay vào đó, nó là một HTTP call chuẩn gửi từ trình duyệt, như sau:

```javascript
login(): void {
  window.open('/oauth2/authorization/keycloak', '_self');
}
```

Tôi muốn nhấn mạnh rằng lời gọi đăng nhập không phải request AJAX gửi từ `HttpClient` của Angular. Thay vào đó, nó bảo trình duyệt gọi URL đăng nhập. Spring Security expose endpoint `/oauth2/authorization/{registrationId}` để bạn bắt đầu luồng xác thực dựa trên OAuth2/OIDC. Vì client registration identifier của Edge Service là `keycloak`, endpoint đăng nhập sẽ là `/oauth2/authorization/keycloak`.

Để làm được vậy, ta cần định nghĩa một `AuthenticationEntryPoint` tùy chỉnh để chỉ thị Spring Security trả status HTTP `401` khi nhận request chưa xác thực đến một tài nguyên được bảo vệ. Framework đã cung cấp sẵn bản hiện thực `HttpStatusServerEntryPoint` rất hợp với kịch bản này, vì nó cho phép bạn chỉ định HTTP status trả về khi người dùng bắt buộc phải xác thực.

**Listing 11.14 Trả về 401 khi người dùng chưa được xác thực**

```java
@EnableWebFluxSecurity
public class SecurityConfig {
  ...

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
    ServerHttpSecurity http,
    ReactiveClientRegistrationRepository clientRegistrationRepository
  ) {
    return http
      .authorizeExchange(exchange -> exchange.anyExchange().authenticated())
      .exceptionHandling(exceptionHandling ->
        exceptionHandling.authenticationEntryPoint(  ❶
          new HttpStatusServerEntryPoint(HttpStatus.UNAUTHORIZED)))
      .oauth2Login(Customizer.withDefaults())
      .logout(logout -> logout.logoutSuccessHandler(
      oidcLogoutSuccessHandler(clientRegistrationRepository)))
      .build();
  }
}
```

❶ Khi một exception được ném ra do người dùng chưa được xác thực, nó trả về HTTP response 401.

Đến đây, ứng dụng Angular có thể chủ động chặn các HTTP response `401` và kích hoạt luồng xác thực. Tuy nhiên, vì giờ SPA chịu trách nhiệm bắt đầu luồng, ta cần cho phép truy cập không cần xác thực đến các tài nguyên tĩnh của nó. Ta cũng muốn lấy sách trong catalog mà không cần xác thực, nên hãy cho phép cả request `GET` đến các endpoint `/books/**`. Cập nhật bean `SecurityWebFilterChain` trong class `SecurityConfig` như sau.

**Listing 11.15 Cho phép request `GET` chưa xác thực đến SPA và sách**

```java
@EnableWebFluxSecurity
public class SecurityConfig {
  ...

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
    ServerHttpSecurity http,
    ReactiveClientRegistrationRepository clientRegistrationRepository
  ) {
    return http
      .authorizeExchange(exchange -> exchange
        .pathMatchers("/", "/*.css", "/*.js", "/favicon.ico")
          .permitAll()  ❶
        .pathMatchers(HttpMethod.GET, "/books/**")
          .permitAll()  ❷
        .anyExchange().authenticated()  ❸
      )
      .exceptionHandling(exceptionHandling -> exceptionHandling
        .authenticationEntryPoint(
        new HttpStatusServerEntryPoint(HttpStatus.UNAUTHORIZED)))
      .oauth2Login(Customizer.withDefaults())
      .logout(logout -> logout.logoutSuccessHandler(
        oidcLogoutSuccessHandler(clientRegistrationRepository)))
      .build();
  }
}
```

❶ Cho phép truy cập không cần xác thực đến tài nguyên tĩnh của SPA

❷ Cho phép đọc sách trong catalog mà không cần xác thực

❸ Mọi request khác đều yêu cầu xác thực người dùng.

Hãy test xem Edge Service giờ hoạt động thế nào. Đảm bảo các container Polar UI, Redis và Keycloak vẫn đang chạy. Tiếp theo, build và chạy ứng dụng Edge Service (`./gradlew bootRun`), rồi truy cập http://localhost:9000 từ cửa sổ trình duyệt ẩn danh. Điều đầu tiên nhận thấy là bạn không bị redirect đến trang đăng nhập mà thấy ngay ứng dụng frontend Angular. Bạn có thể bắt đầu luồng xác thực bằng cách nhấn nút Login ở menu góc trên bên phải.

Sau khi đăng nhập, menu góc trên bên phải sẽ có nút Logout, chỉ hiển thị khi người dùng hiện tại đã xác thực thành công. Nhấn nút đó để đăng xuất. Nó lẽ ra kích hoạt luồng đăng xuất, nhưng sẽ không hoạt động do vấn đề CSRF. Bạn sẽ học cách khắc phục ở phần sau. Trong lúc đó, dừng ứng dụng bằng Ctrl-C.

#### 11.5.3 Chống Cross-Site Request Forgery

Tương tác giữa frontend và backend dựa trên session cookie. Sau khi người dùng được xác thực thành công theo chiến lược OIDC/OAuth2, Spring sẽ sinh một session identifier khớp với context đã xác thực và gửi nó đến trình duyệt dưới dạng cookie. Mọi request tiếp theo đến backend phải chứa session cookie, từ đó Spring Security có thể lấy các token gắn với người dùng cụ thể và kiểm tra request.

Tuy nhiên, session cookie không đủ để kiểm tra tính hợp lệ của request, vốn dễ bị tấn công Cross-Site Request Forgery (CSRF). CSRF ảnh hưởng đến các HTTP request *làm thay đổi* dữ liệu như `POST`, `PUT` và `DELETE`. Kẻ tấn công có thể dụ người dùng thực hiện những request họ không định làm bằng cách giả mạo một request nhằm gây hại. Request giả mạo có thể làm những việc như chuyển tiền từ tài khoản ngân hàng của bạn hoặc xâm hại dữ liệu quan trọng.

> **Cảnh báo**
>
> Nhiều tutorial và hướng dẫn trên mạng chỉ cách tắt bảo vệ CSRF ngay việc đầu tiên khi cấu hình Spring Security. Làm vậy mà không giải thích lý do hay cân nhắc hậu quả là nguy hiểm. Tôi khuyên giữ cơ chế bảo vệ này bật trừ khi có lý do chính đáng (bạn sẽ thấy một lý do chính đáng ở Chương 12). Theo hướng dẫn chung, các ứng dụng đối diện với trình duyệt như Edge Service nên được bảo vệ chống tấn công CSRF.

May mắn là Spring Security có sẵn cơ chế bảo vệ chống các cuộc tấn công này. Cơ chế dựa trên cái gọi là CSRF token do framework sinh ra, được cung cấp cho client khi bắt đầu session và bắt buộc phải gửi kèm mọi request thay đổi state.

> **Lưu ý**
>
> Để tìm hiểu thêm về bảo vệ CSRF trong Spring Security, bạn có thể xem Chương 10 của cuốn *Spring Security in Action* của Laurențiu Spilcă (Manning, 2020), nơi chủ đề này được giải thích rất chi tiết.

Ở phần trước, bạn thử đăng xuất nhưng request thất bại. Vì thao tác đăng xuất được thực hiện qua request `POST` đến endpoint `/logout`, ứng dụng kỳ vọng nhận được CSRF token mà Spring Security sinh cho session của người dùng đó. Mặc định, CSRF token được gửi đến trình duyệt dưới dạng HTTP header. Tuy nhiên, ứng dụng Angular không làm việc được với cách đó và kỳ vọng nhận giá trị token dưới dạng cookie. Spring Security hỗ trợ yêu cầu đặc thù này, nhưng không bật mặc định.

Bạn có thể chỉ thị Spring Security cung cấp CSRF token dưới dạng cookie qua DSL `csrf()` của `ServerHttpSecurity` và class `CookieServerCsrfTokenRepository`. Với ứng dụng imperative, vậy là đủ. Nhưng với ứng dụng reactive như Edge Service, bạn cần thêm một bước để đảm bảo giá trị `CsrfToken` thực sự được cung cấp.

Ở Chương 8, bạn đã biết reactive stream cần được subscribe thì mới được kích hoạt. Hiện tại, `CookieServerCsrfTokenRepository` không đảm bảo việc subscribe vào `CsrfToken`, nên bạn phải tự cung cấp một workaround trong một bean `WebFilter`. Vấn đề này dự kiến được giải quyết trong các phiên bản Spring Security tương lai (xem issue 5766 trên GitHub: https://mng.bz/XW89). Hiện tại, cập nhật class `SecurityConfig` như sau.

**Listing 11.16 Cấu hình CSRF để hỗ trợ chiến lược dựa trên cookie cho SPA**

```java
@EnableWebFluxSecurity
public class SecurityConfig {
  ...

  @Bean
  SecurityWebFilterChain springSecurityFilterChain(
    ServerHttpSecurity http,
    ReactiveClientRegistrationRepository clientRegistrationRepository
  ) {
    return http
      ...
      .csrf(csrf -> csrf.csrfTokenRepository(  ❶
        CookieServerCsrfTokenRepository.withHttpOnlyFalse()))
      .build();
  }

  @Bean
  WebFilter csrfWebFilter() {  ❷
    return (exchange, chain) -> {
      exchange.getResponse().beforeCommit(() -> Mono.defer(() -> {
        Mono<CsrfToken> csrfToken =
          exchange.getAttribute(CsrfToken.class.getName());
        return csrfToken != null ? csrfToken.then() : Mono.empty();
      }));
      return chain.filter(exchange);
    };
  }
}
```

❶ Dùng chiến lược dựa trên cookie để trao đổi CSRF token với frontend Angular

❷ Filter chỉ có một mục đích là subscribe vào reactive stream CsrfToken và đảm bảo giá trị của nó được lấy ra đúng

Hãy kiểm chứng rằng luồng đăng xuất giờ đã hoạt động. Đảm bảo các container Polar UI, Redis và Keycloak vẫn đang chạy. Tiếp theo, build và chạy ứng dụng (`./gradlew bootRun`), rồi truy cập http://localhost:9000 từ cửa sổ trình duyệt ẩn danh. Bắt đầu luồng xác thực bằng cách nhấn nút Login ở menu góc trên bên phải. Sau đó nhấn nút Logout. Bên dưới, Spring Security giờ sẽ chấp nhận request đăng xuất của bạn (Angular thêm giá trị CSRF token từ cookie vào dưới dạng HTTP header), kết thúc web session của bạn, truyền request đến Keycloak và cuối cùng redirect bạn về trang chủ ở trạng thái chưa xác thực.

Nhờ thay đổi này, bạn cũng có thể thực hiện mọi request `POST`, `PUT` và `DELETE` mà không gặp lỗi CSRF. Cứ thoải mái khám phá ứng dụng Angular. Nếu khởi động Catalog Service và Order Service, bạn có thể thử thêm sách mới vào catalog, sửa chúng hoặc đặt hàng.

Hiện tại cả Isabelle lẫn Bjorn đều thực hiện được mọi hành động, điều ta không muốn, vì khách hàng (như Bjorn) không được phép quản lý catalog sách. Chương sau sẽ đề cập authorization, và bạn sẽ thấy cách bảo vệ từng endpoint bằng các chính sách truy cập khác nhau. Tuy nhiên, trước khi bàn đến authorization, ta cần viết autotest cho chức năng mới. Đó là nội dung của phần tiếp theo.

Trước khi đi tiếp, dừng ứng dụng bằng Ctrl-C và dừng mọi container bằng `docker-compose down` (từ polar-deployment/docker).

### 11.6 Test Spring Security và OpenID Connect

Tầm quan trọng của việc viết autotest thường rõ ràng với lập trình viên. Tuy vậy, mọi thứ có thể trở nên khó khăn khi đụng đến security, và đôi khi phần này không được automated test bao phủ vì độ phức tạp của nó. May mắn là Spring Security cung cấp nhiều tiện ích giúp bạn đưa security vào slice test và integration test một cách đơn giản.

Trong phần này, bạn sẽ học cách dùng phần hỗ trợ `WebTestClient` cho Spring Security để test OIDC authentication và bảo vệ CSRF. Bắt đầu nào.

#### 11.6.1 Test OIDC authentication

Ở Chương 8, ta đã test các REST controller của Spring WebFlux dựa trên annotation `@SpringWebFlux` và `WebTestClient`. Trong chương này, ta đã thêm một controller mới (`UserController`), nên hãy viết vài autotest cho nó với các thiết lập security khác nhau.

Trước hết, mở dự án Edge Service, tạo class `UserControllerTests` gắn annotation `@WebFluxTest(UserController.class)` trong src/test/java, và autowire một bean `WebTestClient`. Đến đây, thiết lập tương tự như ta đã dùng ở Chương 8: một slice test cho web layer. Nhưng ta cần thêm vài thiết lập để bao phủ các kịch bản security, như trong listing sau.

**Listing 11.17 Định nghĩa class để test chính sách security cho `UserController`**

```java
@WebFluxTest(UserController.class)
@Import(SecurityConfig.class)  ❶
class UserControllerTests {

  @Autowired
  WebTestClient webClient;

  @MockBean  ❷
  ReactiveClientRegistrationRepository clientRegistrationRepository;
}
```

❶ Import cấu hình security của ứng dụng

❷ Một mock bean để bỏ qua việc tương tác với Keycloak khi lấy thông tin về Client registration

Vì ta đã cấu hình Edge Service trả HTTP response `401` khi request chưa xác thực, hãy kiểm chứng điều đó xảy ra khi gọi endpoint `/user` mà không xác thực trước:

```java
@Test
void whenNotAuthenticatedThen401() {
  webClient
    .get()
    .uri("/user")
    .exchange()
    .expectStatus().isUnauthorized();
}
```

Để test trường hợp người dùng đã xác thực, ta có thể dùng `mockOidcLogin()`, một đối tượng cấu hình do `SecurityMockServerConfigurers` cung cấp để mock việc đăng nhập OIDC, tổng hợp một ID Token và thay đổi request context trong `WebTestClient` tương ứng.

Endpoint `/user` đọc các claim từ ID Token qua đối tượng `OidcUser`, nên ta cần dựng một ID Token có username, tên và họ (hiện tại các role được hardcode trong controller). Đoạn code sau cho thấy cách làm:

```java
@Test
void whenAuthenticatedThenReturnUser() {
  var expectedUser = new User("jon.snow", "Jon", "Snow",
    List.of("employee", "customer"));  ❶

  webClient
    .mutateWith(configureMockOidcLogin(expectedUser))  ❷
    .get()
    .uri("/user")
    .exchange()
    .expectStatus().is2xxSuccessful()
    .expectBody(User.class)  ❸
    .value(user -> assertThat(user).isEqualTo(expectedUser));
}

private SecurityMockServerConfigurers.OidcLoginMutator configureMockOidcLogin(User expectedUser) {
  return SecurityMockServerConfigurers.mockOidcLogin().idToken(
   builder -> {  ❹
      builder.claim(StandardClaimNames.PREFERRED_USERNAME,
        expectedUser.username());
      builder.claim(StandardClaimNames.GIVEN_NAME,
        expectedUser.firstName());
      builder.claim(StandardClaimNames.FAMILY_NAME,
        expectedUser.lastName());
    });
}
```

❶ Người dùng đã xác thực được kỳ vọng

❷ Định nghĩa một authentication context dựa trên OIDC và dùng người dùng được kỳ vọng

❸ Kỳ vọng một đối tượng User có cùng thông tin với người dùng đang được xác thực

❹ Dựng một ID Token giả (mock)

Cuối cùng, chạy các test như sau:

```bash
$ ./gradlew test --tests UserControllerTests
```

Các tiện ích test do Spring Security cung cấp bao phủ nhiều kịch bản và tích hợp tốt với `WebTestClient`. Ở phần sau, bạn sẽ thấy cách test bảo vệ CSRF theo cách tương tự.

#### 11.6.2 Test CSRF

Trong Spring Security, mặc định bảo vệ CSRF áp dụng cho mọi HTTP request làm thay đổi dữ liệu (như `POST`, `PUT` và `DELETE`). Như bạn đã thấy ở các phần trước, Edge Service chấp nhận request `POST` đến endpoint `/logout` để khởi tạo luồng đăng xuất, và những request như vậy cần CSRF token hợp lệ mới được thực thi. Ngoài ra, ta đã cấu hình tính năng RP-Initiated Logout của OIDC, nên request `POST` đến `/logout` thực tế sẽ trả HTTP response `302`, redirect trình duyệt đến Keycloak để đăng xuất người dùng ở đó nữa.

Tạo class mới `SecurityConfigTests` và dùng đúng chiến lược bạn đã học ở phần trước để thiết lập một Spring WebFlux test có hỗ trợ security, như trong listing sau.

**Listing 11.18 Định nghĩa class để test luồng xác thực**

```java
@WebFluxTest
@Import(SecurityConfig.class)  ❶
class SecurityConfigTests {

  @Autowired
  WebTestClient webClient;

  @MockBean  ❷
  ReactiveClientRegistrationRepository clientRegistrationRepository;
}
```

❶ Import cấu hình security của ứng dụng

❷ Một mock bean để bỏ qua việc tương tác với Keycloak khi lấy thông tin về Client registration

Sau đó thêm một test case để kiểm tra xem ứng dụng có trả HTTP response `302` sau khi gửi HTTP request `POST` đến `/logout` với context đăng nhập OIDC và CSRF đúng hay không.

```java
@Test
void whenLogoutAuthenticatedAndWithCsrfTokenThen302() {
  when(clientRegistrationRepository.findByRegistrationId("test"))
    .thenReturn(Mono.just(testClientRegistration()));

  webClient
    .mutateWith(
     SecurityMockServerConfigurers.mockOidcLogin())  ❶
    .mutateWith(SecurityMockServerConfigurers.csrf())  ❷
    .post()
    .uri("/logout")
    .exchange()
    .expectStatus().isFound();  ❸
}

private ClientRegistration testClientRegistration() {
  return ClientRegistration.withRegistrationId("test")  ❹
    .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
    .clientId("test")
    .authorizationUri("https://sso.polarbookshop.com/auth")
    .tokenUri("https://sso.polarbookshop.com/token")
    .redirectUri("https://polarbookshop.com")
    .build();
}
```

❶ Dùng một ID Token giả để xác thực người dùng

❷ Bổ sung cho request CSRF token bắt buộc

❸ Response là redirect đến Keycloak để truyền thao tác đăng xuất.

❹ Một ClientRegistration giả được Spring Security dùng để lấy các URL liên lạc với Keycloak

Cuối cùng, chạy các test như sau:

```bash
$ ./gradlew test --tests SecurityConfigTests
```

Như mọi khi, bạn có thể tìm thêm ví dụ test trong repository mã nguồn đi kèm sách. Khi nói đến security, unit test và integration test là thiết yếu để đảm bảo tính đúng đắn của ứng dụng, nhưng chưa đủ. Những test này bao phủ cấu hình security mặc định, vốn có thể khác trong production. Đó là lý do ta còn cần các autotest hướng security ở acceptance stage của deployment pipeline (như giải thích ở Chương 3), để test ứng dụng được deploy trong môi trường giống production.

> **Polar Labs**
>
> Đến giờ, ứng dụng duy nhất được người dùng truy cập trực tiếp là Edge Service. Mọi ứng dụng Spring Boot khác tương tác với nhau từ bên trong môi trường mà chúng được deploy.
>
> Tương tác service-to-service trong cùng một Docker network hoặc Kubernetes cluster có thể được cấu hình bằng tên container hoặc tên Service tương ứng. Chẳng hạn, Edge Service chuyển tiếp request đến Polar UI qua URL `http://polar-ui:9004` trên Docker (`<container-name>:<container-port>`) và qua URL `http://polar-ui` trên Kubernetes (tên Service).
>
> Keycloak thì khác vì nó tham gia cả tương tác service-to-service (hiện tại chỉ là tương tác với Edge Service) lẫn tương tác với người dùng cuối qua trình duyệt web. Trong production, Keycloak sẽ truy cập được qua một URL công khai mà cả ứng dụng lẫn người dùng đều dùng, nên không có vấn đề gì. Còn ở môi trường cục bộ thì sao?
>
> Vì khi làm việc cục bộ ta không dùng URL công khai, ta cần cấu hình khác đi. Trên Docker, ta có thể giải quyết bằng URL đặc biệt `http://host.docker.internal` được cấu hình tự động khi cài phần mềm. Nó resolve đến địa chỉ IP localhost của bạn và dùng được cả trong lẫn ngoài Docker network.
>
> Trên Kubernetes, ta không có URL chung nào để Pod trong cluster truy cập máy local của bạn. Nghĩa là Edge Service sẽ tương tác với Keycloak qua tên Service của nó (`http://polar-keycloak`). Khi Spring Security redirect người dùng đến Keycloak để đăng nhập, trình duyệt sẽ báo lỗi vì URL `http://polar-keycloak` không resolve được từ bên ngoài cluster. Để làm được, ta có thể cập nhật cấu hình DNS cục bộ để resolve hostname `polar-keycloak` thành địa chỉ IP của cluster. Sau đó một Ingress chuyên dụng sẽ giúp truy cập được Keycloak khi request hướng đến hostname `polar-keycloak`.
>
> Nếu dùng Linux hoặc macOS, bạn có thể ánh xạ hostname `polar-keycloak` đến địa chỉ IP cục bộ của minikube trong file /etc/hosts. Trên Linux, địa chỉ IP là địa chỉ mà lệnh `minikube ip --profile polar` trả về (như giải thích ở Chương 9). Trên macOS, đó sẽ là `127.0.0.1`. Mở cửa sổ Terminal và chạy lệnh sau (nhớ thay placeholder `<ip-address>` bằng địa chỉ IP của cluster, tùy hệ điều hành của bạn):

```bash
$ echo "<ip-address> polar-keycloak" | sudo tee -a /etc/hosts
```

Trên Windows, bạn phải ánh xạ hostname `polar-keycloak` đến `127.0.0.1` trong file hosts. Mở cửa sổ PowerShell với quyền administrator và chạy lệnh sau:

```text
$ Add-Content C:\Windows\System32\drivers\etc\hosts "127.0.0.1 polar-keycloak"
```

Tôi đã cập nhật các script để deploy mọi backing service của Polar Bookshop, gồm cả Keycloak và Polar UI. Bạn có thể lấy chúng từ thư mục /Chapter11/11-end/polar-deployment/kubernetes/platform/development trong repository đi kèm sách (https://github.com/ThomasVitale/cloud-native-spring-in-action) và sao chép vào cùng đường dẫn trong repository `polar-deployment` của bạn. Deployment này cũng gồm cấu hình một Ingress riêng cho Keycloak, nhận các request hướng đến hostname `polar-keycloak`.

Đến đây, bạn có thể chạy script `./create-cluster.sh` (polar-deployment/kubernetes/platform/development) để khởi động một minikube cluster và deploy mọi backing service của Polar Bookshop. Nếu dùng Linux, bạn truy cập được Keycloak trực tiếp. Nếu dùng macOS hoặc Windows, nhớ chạy lệnh `minikube tunnel --profile polar` trước. Dù thế nào, bạn có thể mở trình duyệt và truy cập Keycloak tại polar-keycloak/ (nhớ dấu gạch chéo cuối).

Cuối cùng, hãy thử chạy toàn bộ hệ thống trên Kubernetes sau khi cập nhật các script deployment của Edge Service để cấu hình URL cho Polar UI và Keycloak. Bạn có thể tham khảo thư mục Chapter11/11-end trong repository đi kèm sách để đối chiếu kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action).

Chương tiếp theo sẽ mở rộng chủ đề security. Nó sẽ trình bày cách truyền authentication context từ Edge Service đến các ứng dụng downstream, và cách cấu hình authorization.

### Tóm tắt

- Các hệ thống access control đòi hỏi identification (bạn là ai?), authentication (bạn có chứng minh được đúng là bạn không?) và authorization (bạn được phép làm gì?).
- Một chiến lược phổ biến để hiện thực authentication và authorization trong ứng dụng cloud native dựa trên JWT làm định dạng dữ liệu, OAuth2 làm authorization framework và OpenID Connect làm authentication protocol.
- Khi dùng OIDC authentication, ứng dụng Client khởi tạo luồng và ủy quyền việc xác thực thực sự cho một Authorization Server. Sau đó Authorization Server cấp một ID Token cho Client.
- ID Token chứa thông tin về việc xác thực người dùng.
- Keycloak là giải pháp identity and access management hỗ trợ OAuth2 và OpenID Connect, có thể dùng làm Authorization Server.
- Spring Security hỗ trợ native OAuth2 và OpenID Connect, và bạn có thể dùng nó để biến ứng dụng Spring Boot thành OAuth2 Client.
- Trong Spring Security, bạn có thể cấu hình cả authentication lẫn authorization trong một bean `SecurityWebFilterChain`. Để bật luồng xác thực OIDC, bạn dùng DSL `oauth2Login()`.
- Mặc định, Spring Security expose endpoint `/logout` để đăng xuất người dùng.
- Trong ngữ cảnh OIDC/OAuth2, ta cũng cần truyền request đăng xuất đến Authorization Server (như Keycloak) để đăng xuất người dùng ở đó. Ta làm được việc này qua luồng RP-Initiated Logout mà Spring Security hỗ trợ bằng class `OidcClientInitiatedServerLogoutSuccessHandler`.
- Khi một ứng dụng Spring Boot được bảo vệ làm backend cho SPA, ta cần cấu hình bảo vệ CSRF qua cookie và hiện thực một authentication entry point trả HTTP response `401` khi request chưa xác thực (thay cho HTTP response `302` mặc định tự động redirect đến Authorization Server).
- Dependency Spring Security Test cung cấp nhiều tiện ích thuận tiện để test security.
- Bean `WebTestClient` có thể được tăng cường bằng cách thay đổi request context của nó qua một cấu hình riêng cho đăng nhập OIDC và bảo vệ CSRF.
