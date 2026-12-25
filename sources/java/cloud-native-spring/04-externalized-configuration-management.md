# Chương 4. Quản lý externalized configuration

Chương này gồm các nội dung

- Cấu hình Spring bằng property và profile
- Áp dụng cấu hình bên ngoài với Spring Boot
- Hiện thực configuration server với Spring Cloud Config Server
- Cấu hình ứng dụng với Spring Cloud Config Client

Ở chương trước, chúng ta đã xây dựng một ứng dụng RESTful để quản lý catalog sách. Trong quá trình hiện thực, ta đã định nghĩa một số dữ liệu để cấu hình vài khía cạnh của ứng dụng (trong file application.yml), như thread pool và connection timeout của Tomcat. Bước tiếp theo có thể là deploy ứng dụng vào các môi trường khác nhau: trước là môi trường test, rồi staging, cuối cùng là production. Nếu bạn cần cấu hình Tomcat khác nhau cho từng môi trường thì sao? Bạn làm điều đó thế nào?

Ứng dụng truyền thống thường được đóng gói thành một bundle, gồm mã nguồn và một loạt file cấu hình chứa dữ liệu cho các môi trường khác nhau, cấu hình phù hợp được chọn qua một cờ lúc runtime. Hệ quả là bạn phải tạo một bản build ứng dụng mới mỗi khi cần cập nhật dữ liệu cấu hình cho một môi trường cụ thể. Một biến thể của quy trình này là tạo bản build khác nhau cho từng môi trường, nghĩa là bạn không có gì bảo đảm thứ bạn chạy ở môi trường staging sẽ hoạt động y như vậy trong production, vì chúng là các artifact khác nhau.

*Cấu hình* (configuration) được định nghĩa là mọi thứ có khả năng thay đổi giữa các deployment (theo phương pháp luận 15-Factor), như credential, resource handle và URL đến các backing service. Một ứng dụng được deploy ở nhiều nơi nhiều khả năng sẽ có nhu cầu khác nhau ở mỗi nơi và đòi hỏi cấu hình khác nhau. Một khía cạnh then chốt của ứng dụng cloud native là artifact ứng dụng sẽ giữ immutable qua các môi trường. Dù bạn deploy vào môi trường nào, bản build ứng dụng cũng không bị thay đổi.

Mỗi release bạn deploy là sự kết hợp của build và cấu hình. Cùng một build có thể được deploy vào các môi trường khác nhau với dữ liệu cấu hình khác nhau, như hình 4.1.

![Hình 4.1. Mỗi release bạn deploy là sự kết hợp của build và cấu hình, vốn khác nhau cho từng môi trường](images/04-externalized-configuration-management/fig-01.png)

*Hình 4.1. Mỗi release bạn deploy là sự kết hợp của build và cấu hình, vốn khác nhau cho từng môi trường.*

Bất cứ thứ gì có thể cần thay đổi giữa các deployment đều nên cấu hình được. Ví dụ, có lẽ bạn muốn thay đổi feature flag, credential để truy cập backing service, resource handle cho database hay URL đến API bên ngoài, tất cả tùy vào môi trường bạn deploy ứng dụng. Ứng dụng cloud native ưu tiên externalized configuration để bạn có thể thay thế nó mà không phải build lại code. Về credential, việc không lưu chúng cùng code ứng dụng còn quan trọng hơn nữa. Đã có vô số vụ rò rỉ dữ liệu vì các công ty đưa credential vào một repository vô tình bị public. Hãy bảo đảm bạn không là một trong số đó.

Trong Spring, dữ liệu cấu hình được trừu tượng hóa thành property (các cặp key/value) định nghĩa ở những nguồn khác nhau, như property file, JVM system property và system environment variable. Chương này trình bày nhiều khía cạnh của việc cấu hình ứng dụng Spring có liên quan trong bối cảnh cloud native. Trước tiên tôi sẽ giới thiệu các khái niệm chính đằng sau cách Spring xử lý cấu hình, gồm property và profile, cùng cách áp dụng externalized configuration với Spring Boot. Sau đó tôi sẽ chỉ cho bạn cách thiết lập một configuration server bằng Spring Cloud Config Server, dùng Git repository làm backend lưu dữ liệu cấu hình. Cuối cùng, bạn sẽ học cách dùng config server để cấu hình một ứng dụng Spring Boot bằng Spring Cloud Config Client.

Đến cuối chương này, bạn sẽ có thể cấu hình ứng dụng Spring cloud native theo nhiều cách, tùy nhu cầu và loại dữ liệu cấu hình bạn có. Bảng 4.1 tóm tắt ba chiến lược chính để định nghĩa dữ liệu cấu hình cho ứng dụng cloud native được trình bày trong chương này. Chương 14 sẽ mở rộng thêm các chủ đề ở đây, gồm quản lý secret và cách dùng ConfigMap và Secret trong Kubernetes.

> **Lưu ý**
>
> Mã nguồn của các ví dụ trong chương này nằm trong các thư mục `Chapter04/04-begin` và `Chapter04/04-end`, chứa trạng thái ban đầu và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

**Bảng 4.1. Ứng dụng cloud native có thể được cấu hình theo các chiến lược khác nhau. Nhiều khả năng bạn sẽ dùng tất cả, tùy loại dữ liệu cấu hình và yêu cầu của ứng dụng.**

| Chiến lược cấu hình | Đặc điểm |
|---|---|
| Property file đóng gói cùng ứng dụng | Các file này có thể đóng vai trò đặc tả những dữ liệu cấu hình mà ứng dụng hỗ trợ. Chúng hữu ích để định nghĩa các giá trị mặc định hợp lý, chủ yếu hướng đến môi trường development. |
| Environment variable | Environment variable được mọi hệ điều hành hỗ trợ, nên rất tốt cho tính portable. Hầu hết ngôn ngữ lập trình cho phép bạn truy cập environment variable. Trong Java bạn có thể truy cập bằng method `System.getenv()`. Trong Spring bạn cũng có thể dựa vào abstraction `Environment`. Chúng hữu ích để định nghĩa dữ liệu cấu hình phụ thuộc vào hạ tầng và platform nơi ứng dụng được deploy, như active profile, hostname, tên service và số port. |
| Configuration service | Cung cấp khả năng lưu bền dữ liệu cấu hình, auditing và truy vết trách nhiệm. Cho phép quản lý secret bằng mã hóa hoặc secret vault chuyên dụng. Hữu ích để định nghĩa dữ liệu cấu hình đặc thù của ứng dụng, như connection pool, credential, feature flag, thread pool và URL đến service của bên thứ ba. |

### 4.1 Cấu hình trong Spring: Property và profile

Thuật ngữ *configuration* có thể mang nghĩa khác nhau tùy ngữ cảnh. Khi bàn về các tính năng cốt lõi của Spring Framework và `ApplicationContext`, configuration chỉ việc những bean nào (Java object đăng ký trong Spring) đã được định nghĩa để Spring container quản lý và được inject vào nơi cần. Ví dụ, bạn có thể định nghĩa bean trong file XML (XML configuration), trong class `@Configuration` (Java configuration), hoặc dựa vào các annotation như `@Component` (annotation-driven configuration).

Trong sách này, trừ khi nói khác, mỗi khi tôi nhắc đến *configuration*, tôi không có ý nói khái niệm trên mà là mọi thứ có khả năng thay đổi giữa các deployment, như phương pháp luận 15-Factor định nghĩa.

Spring cung cấp cho bạn abstraction tiện lợi `Environment`, cho phép truy cập mọi dữ liệu cấu hình, bất kể nguồn. Hai khía cạnh then chốt của một Spring application environment là *property* và *profile*. Bạn đã làm việc với property ở chương trước. Profile là công cụ để gắn nhãn các nhóm logic gồm bean hoặc dữ liệu cấu hình chỉ nên được load lúc runtime nếu một profile nhất định được bật. Hình 4.2 cho thấy các khía cạnh chính của một Spring application environment.

![Hình 4.2. Interface Environment cho phép truy cập hai khía cạnh then chốt của cấu hình mọi ứng dụng Spring: property và profile](images/04-externalized-configuration-management/fig-02.png)

*Hình 4.2. Interface `Environment` cho phép truy cập hai khía cạnh then chốt của cấu hình mọi ứng dụng Spring: property và profile.*

Mục này sẽ trình bày những khía cạnh cơ bản của property và profile cho ứng dụng cloud native, gồm cách định nghĩa custom property và khi nào nên dùng profile.

#### 4.1.1 Property: Cặp key/value cho cấu hình

Property là các cặp key/value được Java hỗ trợ như thành phần hạng nhất qua `java.util.Properties`. Chúng đóng vai trò thiết yếu trong nhiều ứng dụng để lưu tham số cấu hình bên ngoài code Java đã compile. Spring Boot tự động load chúng từ nhiều nguồn. Khi cùng một property được định nghĩa ở nhiều nguồn, có các quy tắc xác định cái nào được ưu tiên. Ví dụ, nếu bạn chỉ định giá trị cho property `server.port` cả trong property file lẫn tham số dòng lệnh, cái sau được ưu tiên hơn cái trước. Sau đây là danh sách theo thứ tự ưu tiên của một số nguồn property phổ biến nhất, bắt đầu từ ưu tiên cao nhất:

1. Annotation `@TestPropertySource` trên test class
2. Tham số dòng lệnh
3. JVM System property từ `System.getProperties()`
4. Environment variable của hệ điều hành từ `System.getenv()`
5. Các file dữ liệu cấu hình
6. Annotation `@PropertySource` trên class `@Configuration`
7. Property mặc định từ

```java
SpringApplication.setDefaultProperties
```

Để xem danh sách đầy đủ, bạn có thể tham khảo tài liệu Spring Boot (https://spring.io/projects/spring-boot).

Các file dữ liệu cấu hình còn được xếp ưu tiên tiếp, bắt đầu từ ưu tiên cao nhất:

1. Application property đặc thù theo profile từ file application-{profile}.properties và application-{profile}.yml đóng gói bên ngoài JAR
2. Application property từ file application.properties và application.yml đóng gói bên ngoài JAR
3. Application property đặc thù theo profile từ file application-{profile}.properties và application-{profile}.yml đóng gói bên trong JAR
4. Application property từ file application.properties và application.yml đóng gói bên trong JAR

Cái hay của việc xử lý property trong Spring là bạn không cần biết nguồn property cụ thể để lấy giá trị: abstraction `Environment` cho phép truy cập mọi property định nghĩa ở bất kỳ nguồn nào qua một interface thống nhất. Và nếu cùng một property được định nghĩa ở nhiều nguồn, nó trả về cái có ưu tiên cao nhất. Bạn thậm chí có thể thêm nguồn tùy chỉnh của riêng mình và gán ưu tiên cho chúng.

> **Lưu ý**
>
> Spring Framework có hỗ trợ sẵn cho property định nghĩa theo định dạng `Properties`. Thêm vào đó, Spring Boot bổ sung hỗ trợ định nghĩa property bằng định dạng YAML. YAML là superset của JSON, linh hoạt hơn định dạng `Properties` đơn giản. Trang web chính thức mô tả YAML là “một ngôn ngữ data serialization thân thiện với con người cho mọi ngôn ngữ lập trình” ([https://yaml.org](https://yaml.org/)). Bạn cứ chọn cách nào tùy ý cho ứng dụng của mình. Tất cả ví dụ trong sách đều dùng YAML.

*DÙNG APPLICATION PROPERTY*

Có vài cách truy cập property từ một class Java, như hình 4.3. Cách tổng quát nhất dựa trên interface `Environment`, bạn có thể autowire ở bất cứ đâu cần truy cập application property. Ví dụ, bạn có thể dùng nó để lấy giá trị của property `server.port` như sau:

```java
@Autowired
private Environment environment;

public String getServerPort() {
  return environment.getProperty("server.port");
}
```

![Hình 4.3. Bạn có thể truy cập Spring property theo nhiều cách](images/04-externalized-configuration-management/fig-03.png)

*Hình 4.3. Bạn có thể truy cập Spring property theo nhiều cách.*

Property cũng có thể được inject mà không cần gọi tường minh object `Environment`. Giống như bạn dùng annotation `@Autowired` để inject Spring bean, bạn có thể áp dụng annotation `@Value` để inject giá trị property:

```java
@Value("${server.port}")
private String serverPort;

public String getServerPort() {
  return serverPort;
}
```

Bạn có thể cấu hình ứng dụng bằng property mà không hardcode giá trị trong code, đó là một trong những mục tiêu của chúng ta. Nhưng khi dùng object Environment hoặc annotation `@Value`, bạn vẫn còn một giá trị bị hardcode có thể trở nên khó quản lý: property key. Một lựa chọn vững chắc và dễ bảo trì hơn, cũng là lựa chọn được team Spring khuyến nghị, là dùng các bean đặc biệt được đánh dấu bằng annotation `@ConfigurationProperties` để giữ dữ liệu cấu hình. Ta sẽ khám phá tính năng này ở mục tiếp theo khi bạn học cách định nghĩa custom property.

*ĐỊNH NGHĨA CUSTOM PROPERTY*

Spring Boot đi kèm vô số property để cấu hình mọi khía cạnh của ứng dụng, tùy starter dependency bạn import vào dự án. Tuy nhiên, sớm muộn bạn cũng sẽ thấy cần định nghĩa property của riêng mình.

Hãy xét ứng dụng Catalog Service ta đang làm. Ở Chương 2, ta đã định nghĩa một HTTP endpoint trả về thông điệp chào mừng cho người dùng. Giờ ta có yêu cầu mới cần hiện thực: thông điệp chào mừng phải cấu hình được. Đây có lẽ không phải chức năng hữu ích nhất, nhưng nó giúp tôi minh họa các tùy chọn cấu hình khác nhau.

Việc đầu tiên cần làm là bảo Spring Boot scan application context tìm các configuration data bean. Ta làm được điều đó bằng cách thêm annotation `@ConfigurationPropertiesScan` vào class `CatalogServiceApplication` trong dự án Catalog Service (catalog-service).

**Listing 4.1 Bật việc scan các configuration data bean**

```java
package com.polarbookshop.catalogservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan  ❶
public class CatalogServiceApplication {
  public static void main(String[] args) {
    SpringApplication.run(CatalogServiceApplication.class, args);
  }
}
```

❶ Load các configuration data bean vào Spring context

> **Lưu ý**
>
> Thay vì để Spring scan application context tìm configuration data bean, bạn có thể chỉ định trực tiếp những bean nào Spring cần xét bằng annotation `@EnableConfigurationProperties`.

Tiếp theo, bạn định nghĩa một package mới `com.polarbookshop.catalogservice.config`, và tạo class `PolarProperties` được annotate `@ConfigurationProperties` để đánh dấu nó là nơi giữ dữ liệu cấu hình. Annotation `@ConfigurationProperties` nhận tham số `prefix`, kết hợp với tên field để tạo ra property key cuối cùng. Spring Boot sẽ cố ánh xạ mọi property có prefix đó vào các field trong class. Trong trường hợp này, chỉ có một property ánh xạ vào bean: `polar.greeting`. Tùy chọn, bạn có thể thêm mô tả cho từng property bằng JavaDoc comment, comment này có thể được chuyển thành metadata, như tôi sẽ trình bày ngay sau đây.

**Listing 4.2 Định nghĩa custom property trong một Spring bean**

```java
package com.polarbookshop.catalogservice.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "polar")  ❶
public class PolarProperties {
  /**
   * A message to welcome users.
   */
  private String greeting;  ❷

  public String getGreeting() {
    return greeting;
  }

  public void setGreeting(String greeting) {
    this.greeting = greeting;
  }
}
```

❶ Đánh dấu class là nguồn cho các configuration property bắt đầu bằng prefix “polar”

❷ Field cho custom property polar.greeting (prefix + tên field), được parse thành String

Tùy chọn, bạn có thể thêm dependency mới vào Spring Boot Configuration Processor trong file build.gradle. Nó sẽ tự động sinh metadata cho các property mới và lưu vào META-INF/spring-configuration-metadata.json khi build dự án. IDE có thể đọc chúng, hiển thị mô tả cho từng property và hỗ trợ autocompletion cùng kiểm tra kiểu. Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 4.3 Thêm dependency cho Spring Boot Configuration Processor**

```groovy
configurations {  ❶
  compileOnly {
    extendsFrom annotationProcessor
  }
 }

dependencies {
  ...
  annotationProcessor 'org.springframework.boot:spring-boot-configuration-processor'
}
```

❶ Cấu hình Gradle để dùng Configuration Processor khi build dự án

Giờ bạn có thể kích hoạt việc sinh metadata bằng cách build dự án (`./gradlew clean build`). Lúc này bạn có thể định nghĩa giá trị mặc định cho property `polar.greeting` trong file application.yml. Khi bạn chèn property mới, IDE sẽ cung cấp autocompletion và kiểm tra kiểu, như hình 4.4.

**Listing 4.4 Định nghĩa giá trị cho custom property trong Catalog Service**

```yaml
polar:
  greeting: Welcome to the local book catalog!
```

![Hình 4.4. Dùng Spring Boot Configuration Processor, JavaDoc comment trên custom property bean được chuyển thành metadata để IDE cung cấp thông tin hữu ích, autocompletion và kiểm tra kiểu](images/04-externalized-configuration-management/fig-04.png)

*Hình 4.4. Dùng Spring Boot Configuration Processor, JavaDoc comment trên custom property bean của bạn được chuyển thành metadata để IDE cung cấp thông tin hữu ích, autocompletion và kiểm tra kiểu.*

Trong listing 4.2, field `greeting` sẽ được ánh xạ tới property `polar.greeting`, property mà bạn vừa định nghĩa giá trị trong application.yml.

*DÙNG CUSTOM PROPERTY*

Class hoặc record được annotate `@ConfigurationProperties` là Spring bean chuẩn, nên bạn có thể inject chúng ở bất cứ đâu cần. Spring Boot khởi tạo tất cả configuration bean lúc khởi động và nạp vào chúng dữ liệu được cung cấp qua bất kỳ nguồn dữ liệu cấu hình nào được hỗ trợ. Với Catalog Service, dữ liệu sẽ được nạp từ file application.yml.

Yêu cầu mới cho Catalog Service là làm cho thông điệp chào mừng mà root endpoint trả về cấu hình được qua property `polar.greeting`. Mở class `HomeController` và cập nhật method handler để lấy thông điệp từ custom property thay vì dùng giá trị cố định.

**Listing 4.5 Dùng custom property từ một configuration properties bean**

```java
package com.polarbookshop.catalogservice;

import com.polarbookshop.catalogservice.config.PolarProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {
  private final PolarProperties polarProperties;  ❶

  public HomeController(PolarProperties polarProperties) {
    this.polarProperties = polarProperties;
  }

  @GetMapping("/")
  public String getGreeting() {
    return polarProperties.getGreeting();  ❷
  }
}
```

❶ Bean để truy cập custom property, được inject qua constructor autowiring

❷ Dùng thông điệp chào mừng từ configuration data bean

Giờ bạn có thể build và chạy ứng dụng để kiểm tra nó hoạt động đúng như dự định (`./gradlew bootRun`). Sau đó mở cửa sổ Terminal và gửi một request `GET` đến root endpoint mà Catalog Service cung cấp. Kết quả phải là thông điệp bạn đã cấu hình trong application.yml cho property `polar.greeting`:

```text
$ http :9001/
Welcome to the local book catalog!
```

> **Lưu ý**
>
> Property file đóng gói cùng code ứng dụng hữu ích để định nghĩa giá trị mặc định hợp lý cho dữ liệu cấu hình. Chúng cũng có thể đóng vai trò đặc tả những configuration property mà ứng dụng hỗ trợ.

Mục sau sẽ trình bày khía cạnh then chốt còn lại được abstraction `Environment` của Spring mô hình hóa: profile, và cách dùng chúng cho ứng dụng cloud native. Trước khi tiếp tục, bạn có thể dừng ứng dụng bằng Ctrl-C.

#### 4.1.2 Profile: Feature flag và nhóm cấu hình

Đôi khi bạn có thể muốn load một bean vào Spring context chỉ trong những điều kiện nhất định. Ví dụ, bạn có thể muốn định nghĩa một bean chịu trách nhiệm sinh dữ liệu test chỉ khi bạn làm việc ở local hoặc đang test ứng dụng. Profile là các nhóm bean logic chỉ được load vào Spring context nếu profile được chỉ định đang active. Spring Boot còn mở rộng khái niệm này sang property file, cho phép bạn định nghĩa các nhóm dữ liệu cấu hình chỉ được load khi một profile cụ thể active.

Bạn có thể kích hoạt không, một hoặc nhiều profile cùng lúc. Mọi bean không được gán vào profile nào sẽ luôn được kích hoạt. Bean gán vào profile `default` chỉ được kích hoạt khi không có profile nào khác active.

Mục này trình bày Spring profile trong bối cảnh hai use case khác nhau: feature flag và nhóm cấu hình.

*DÙNG PROFILE LÀM FEATURE FLAG*

Use case đầu tiên của profile là load các nhóm bean chỉ khi profile được chỉ định đang active. Môi trường deployment không nên ảnh hưởng quá nhiều đến lý do phân nhóm. Một sai lầm phổ biến là dùng các profile như `dev` hay `prod` để load bean có điều kiện. Nếu làm vậy, ứng dụng sẽ bị coupling với môi trường, thường không phải điều ta muốn ở một ứng dụng cloud native.

Hãy xét trường hợp bạn deploy ứng dụng vào ba môi trường khác nhau (development, test và production) và định nghĩa ba profile để load một số bean có điều kiện (`dev`, `test` và `prod`). Đến một lúc nào đó, bạn quyết định thêm môi trường staging, nơi bạn cũng muốn bật các bean được đánh dấu bằng profile `prod`. Bạn làm gì? Bạn có hai lựa chọn. Hoặc bạn kích hoạt profile `prod` trong môi trường staging (khá vô lý), hoặc bạn cập nhật mã nguồn để thêm profile `staging` và gán nó cho các bean được đánh dấu `prod` (khiến ứng dụng không còn immutable và không deploy được vào mọi môi trường mà không phải đổi mã nguồn). Thay vào đó, tôi khuyên dùng profile làm feature flag khi chúng gắn với các nhóm bean cần load có điều kiện. Hãy xem một profile cung cấp chức năng gì và đặt tên theo đó, thay vì nghĩ xem nó sẽ được bật ở đâu.

Bạn vẫn có thể gặp trường hợp một bean xử lý các mối quan tâm về hạ tầng chỉ cần ở những platform cụ thể. Ví dụ, bạn có thể có một số bean chỉ nên được load khi ứng dụng được deploy vào môi trường Kubernetes (bất kể là cho staging hay production). Khi đó, bạn có thể định nghĩa profile `kubernetes`.

Ở Chương 3 ta đã xây dựng ứng dụng Catalog Service để quản lý sách. Mỗi khi bạn chạy nó ở local, trong catalog chưa có cuốn sách nào, và bạn cần tự thêm vài cuốn nếu muốn làm việc với ứng dụng. Lựa chọn tốt hơn là để ứng dụng tự sinh một số dữ liệu test lúc khởi động, nhưng chỉ khi cần (ví dụ trong môi trường development hoặc test). Việc load dữ liệu test có thể được mô hình hóa thành một tính năng mà bạn bật hoặc tắt qua cấu hình. Bạn có thể định nghĩa profile `testdata` để bật tắt việc load dữ liệu test này. Như vậy, bạn giữ profile độc lập với môi trường deployment và có thể dùng chúng làm feature flag mà không bị ràng buộc gì về môi trường deployment. Hãy làm vậy.

Trước hết, thêm package mới `com.polarbookshop.catalogservice.demo` vào dự án Catalog Service, và tạo class `BookDataLoader`. Bạn có thể yêu cầu Spring chỉ load class này khi profile `testdata` active bằng cách áp dụng annotation `@Profile`. Sau đó bạn có thể dùng `BookRepository` đã hiện thực ở Chương 3 để lưu dữ liệu. Cuối cùng, annotation `@EventListener(ApplicationReadyEvent.class)` sẽ kích hoạt việc sinh dữ liệu test sau khi ứng dụng hoàn tất giai đoạn khởi động.

**Listing 4.6 Load dữ liệu sách để test khi profile testdata active**

```java
package com.polarbookshop.catalogservice.demo;

import com.polarbookshop.catalogservice.domain.Book;
import com.polarbookshop.catalogservice.domain.BookRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
@Profile("testdata")  ❶
public class BookDataLoader {
  private final BookRepository bookRepository;
  public BookDataLoader(BookRepository bookRepository) {
    this.bookRepository = bookRepository;
  }

  @EventListener(ApplicationReadyEvent.class)  ❷
  public void loadBookTestData() {
    var book1 = new Book("1234567891", "Northern Lights",
      "Lyra Silverstar", 9.90);
    var book2 = new Book("1234567892", "Polar Journey",
      "Iorek Polarson", 12.90);
    bookRepository.save(book1);
    bookRepository.save(book2);
  }
}
```

❶ Gán class vào profile testdata. Nó chỉ được đăng ký khi profile testdata active.

❷ Việc sinh dữ liệu test được kích hoạt khi một ApplicationReadyEvent được gửi, tức là khi giai đoạn khởi động ứng dụng đã hoàn tất.

Trong môi trường development, bạn có thể dùng property `spring.profiles.active` để đặt profile testdata là active. Bạn có thể đặt nó trong file application.yml của dự án Catalog Service, nhưng bật tính năng dữ liệu test theo mặc định thì không lý tưởng. Nếu bạn quên ghi đè nó trong production thì sao? Lựa chọn tốt hơn là cấu hình riêng cho môi trường development local khi chạy task bootRun. Bạn làm được điều đó bằng cách thêm code sau vào file build.gradle.

**Listing 4.7 Định nghĩa active profile cho môi trường development**

```groovy
bootRun {
  systemProperty 'spring.profiles.active', 'testdata'
}
```

Hãy kiểm tra xem nó hoạt động. Build và chạy ứng dụng (`./gradlew bootRun`). Bạn sẽ thấy một thông báo trong log ứng dụng liệt kê tất cả profile đang active (trong trường hợp này chỉ có `testdata`, nhưng có thể nhiều hơn), như hình 4.5.

![Hình 4.5. Log của Catalog Service khi profile testdata đang active](images/04-externalized-configuration-management/fig-05.png)

*Hình 4.5. Log của Catalog Service khi profile “testdata” đang active*

Sau đó bạn có thể gửi request đến ứng dụng để lấy tất cả sách trong catalog:

```bash
$ http :9001/books
```

Nó sẽ trả về dữ liệu test ta đã tạo trong listing 4.6. Khi xong, dừng ứng dụng bằng Ctrl-C.

> **Lưu ý**
>
> Thay vì dùng profile làm feature flag, một cách tiếp cận scalable và có cấu trúc hơn là định nghĩa custom property để cấu hình chức năng, và dựa vào các annotation như `@ConditionalOnProperty` và `@ConditionalOnCloudPlatform` để điều khiển khi nào một số bean được load vào Spring application context. Đó là một trong những nền tảng của Spring Boot auto-configuration. Ví dụ, bạn có thể định nghĩa custom property `polar.testdata.enabled` và dùng annotation `@ConditionalOnProperty(name = "polar.testdata.enabled", havingValue = "true")` trên class `BookDataLoader`.

Tiếp theo, tôi sẽ chỉ cho bạn cách dùng profile để nhóm dữ liệu cấu hình.

*DÙNG PROFILE LÀM NHÓM CẤU HÌNH*

Chức năng profile của Spring Framework cho phép bạn đăng ký một số bean chỉ khi một profile nhất định active. Tương tự, Spring Boot cho phép bạn định nghĩa dữ liệu cấu hình chỉ được load khi một profile cụ thể active. Cách phổ biến là đặt trong một property file có tên mang profile làm hậu tố. Với Catalog Service, bạn có thể tạo file mới application-dev.yml và định nghĩa giá trị cho property `polar.greeting`, giá trị này chỉ được Spring Boot dùng nếu profile `dev` active. Property file đặc thù theo profile được ưu tiên hơn property file không đặc thù, nên giá trị định nghĩa trong application-dev.yml sẽ được ưu tiên hơn giá trị trong application.yml.

Trong bối cảnh property file, profile được dùng để nhóm dữ liệu cấu hình, và chúng có thể được ánh xạ tới các môi trường deployment mà không gặp những vấn đề đã phân tích ở mục trước khi dùng profile làm feature flag. Nhưng điều đó chỉ đúng khi bạn không đóng gói các property file đặc thù theo profile cùng ứng dụng. Phương pháp luận 15-Factor khuyến nghị không gộp các giá trị cấu hình thành nhóm đặt tên theo môi trường rồi đóng gói cùng mã nguồn ứng dụng vì cách đó không scale được. Khi dự án lớn lên, các môi trường mới có thể được tạo cho những stage khác nhau; lập trình viên có thể tạo môi trường riêng để thử chức năng mới. Bạn có thể nhanh chóng kết thúc với quá nhiều nhóm cấu hình, được hiện thực như Spring profile và đòi hỏi bản build mới. Thay vào đó, bạn sẽ muốn giữ chúng bên ngoài ứng dụng, chẳng hạn trong một repository chuyên dụng được configuration server phục vụ, như bạn sẽ thấy ở phần sau của chương. Ngoại lệ duy nhất là cho giá trị mặc định và cấu hình hướng đến development.

Mục sau sẽ trình bày cách Spring Boot xử lý externalized configuration. Bạn sẽ học cách dùng tham số dòng lệnh, JVM system property và environment variable để cung cấp dữ liệu cấu hình từ bên ngoài trong khi vẫn dùng cùng một bản build ứng dụng.

### 4.2 Externalized configuration: Một build, nhiều cấu hình

Property file đóng gói cùng mã nguồn ứng dụng hữu ích để định nghĩa một số giá trị mặc định hợp lý. Tuy vậy, nếu cần cung cấp các giá trị khác nhau tùy môi trường, bạn sẽ cần thứ khác. Externalized configuration cho phép bạn cấu hình ứng dụng tùy nơi nó được deploy trong khi vẫn nhất quán dùng cùng một bản build immutable cho code ứng dụng. Khía cạnh then chốt là bạn không thay đổi ứng dụng sau khi đã build và đóng gói nó. Nếu cần thay đổi cấu hình (ví dụ credential hay database handle khác), việc đó được làm từ bên ngoài.

Phương pháp luận 15-Factor cổ vũ việc lưu cấu hình trong environment, và Spring Boot cung cấp nhiều cách để làm điều đó. Bạn có thể dùng một trong các nguồn property có ưu tiên cao hơn để ghi đè giá trị mặc định, tùy nơi ứng dụng được deploy. Trong mục này bạn sẽ thấy cách dùng tham số dòng lệnh, JVM property và environment variable để cấu hình một ứng dụng cloud native mà không phải build lại. Hình 4.6 minh họa cách các quy tắc ưu tiên hoạt động khi ghi đè một Spring property.

![Hình 4.6. Spring Boot đánh giá mọi nguồn property theo một danh sách ưu tiên; cuối cùng mỗi property mang giá trị từ nguồn có ưu tiên cao nhất](images/04-externalized-configuration-management/fig-06.png)

*Hình 4.6. Spring Boot đánh giá mọi nguồn property theo một danh sách ưu tiên. Cuối cùng, mỗi property sẽ có giá trị được định nghĩa từ nguồn có ưu tiên cao nhất.*

Hãy xét ứng dụng Catalog Service. Trước hết, bạn cần đóng gói ứng dụng thành artifact JAR. Bạn có thể làm từ cửa sổ Terminal, chuyển đến thư mục gốc của dự án và chạy lệnh sau:

```bash
$ ./gradlew bootJar
```

Lần này ta không dựa vào Gradle để chạy ứng dụng, vì tôi muốn minh họa cách bạn thay đổi cấu hình ứng dụng trong khi vẫn dùng cùng một artifact JAR immutable (tức là đổi cấu hình mà không build lại ứng dụng). Bạn có thể chạy nó như một ứng dụng Java chuẩn:

```bash
$ java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar
```

Bạn chưa ghi đè property nào, nên root endpoint sẽ trả về giá trị `polar.greeting` định nghĩa trong file application.yml:

```text
$ http :9001/
Welcome to the local book catalog!
```

Trong các mục sau, bạn sẽ thấy cách cung cấp giá trị khác cho property `polar.greeting`. Nhớ kết thúc tiến trình Java (Ctrl-C) trước khi chuyển sang ví dụ mới.

#### 4.2.1 Cấu hình ứng dụng qua tham số dòng lệnh

Theo mặc định, Spring Boot chuyển mọi tham số dòng lệnh thành cặp property key/value và đưa vào object `Environment`. Trong ứng dụng production, đó là nguồn property có ưu tiên cao nhất. Dùng cùng JAR đã build trước đó, bạn có thể chỉ định một tham số dòng lệnh để tùy chỉnh cấu hình ứng dụng:

```bash
$ java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar \
    --polar.greeting="Welcome to the catalog from CLI"
```

Tham số dòng lệnh có cùng tên với Spring property, thêm tiền tố `--` quen thuộc của tham số CLI. Lần này ứng dụng sẽ dùng thông điệp định nghĩa trong tham số dòng lệnh, vì nó được ưu tiên hơn property file:

```text
$ http :9001/
Welcome to the catalog from CLI
```

#### 4.2.2 Cấu hình ứng dụng qua JVM system property

JVM system property có thể ghi đè Spring property gần giống tham số dòng lệnh, nhưng có ưu tiên thấp hơn. Tất cả đều thuộc việc externalize cấu hình, nên bạn không cần build artifact JAR mới: vẫn dùng được cái đã đóng gói trước đó. Kết thúc tiến trình Java từ ví dụ trước (Ctrl-C) và chạy lệnh sau:

```bash
$ java -Dpolar.greeting="Welcome to the catalog from JVM" \
    -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar
```

JVM system property có cùng tên với Spring property, thêm tiền tố `-D` thông thường của tham số JVM. Lần này ứng dụng sẽ dùng thông điệp định nghĩa dưới dạng JVM system property, vì nó được ưu tiên hơn property file:

```text
$ http :9001/
Welcome to the catalog from JVM
```

Nếu bạn chỉ định cả JVM system property lẫn tham số CLI thì sao? Các quy tắc ưu tiên bảo đảm Spring dùng giá trị chỉ định bằng tham số dòng lệnh, vì nó được ưu tiên hơn JVM property.

Một lần nữa, kết thúc tiến trình Java trước đó (Ctrl-C) và chạy lệnh sau:

```bash
$ java -Dpolar.greeting="Welcome to the catalog from JVM" \
    -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar \
    --polar.greeting="Welcome to the catalog from CLI"
```

Kết quả, như bạn đoán được, sẽ như sau:

```text
$ http :9001/
Welcome to the catalog from CLI
```

Cả tham số CLI lẫn JVM property đều cho phép bạn externalize cấu hình và giữ bản build ứng dụng immutable. Tuy nhiên, chúng đòi hỏi các lệnh khác nhau để chạy ứng dụng, có thể dẫn đến lỗi lúc deploy. Cách tốt hơn là dùng environment variable, như phương pháp luận 15-Factor khuyến nghị. Trước khi sang mục tiếp theo, kết thúc tiến trình Java hiện tại (Ctrl-C).

#### 4.2.3 Cấu hình ứng dụng qua environment variable

Environment variable định nghĩa trong hệ điều hành thường được dùng cho externalized configuration, và là lựa chọn được khuyến nghị theo phương pháp luận 15-Factor. Một ưu điểm của environment variable là mọi hệ điều hành đều hỗ trợ, khiến chúng portable qua mọi môi trường. Hơn nữa, hầu hết ngôn ngữ lập trình đều cung cấp tính năng truy cập environment variable. Ví dụ, trong Java, bạn làm điều đó bằng cách gọi method `System.getenv()`.

Trong Spring, bạn không cần đọc tường minh environment variable từ hệ thống xung quanh. Spring tự động đọc chúng trong giai đoạn khởi động và thêm vào object Spring `Environment`, giúp truy cập được giống như mọi property khác. Ví dụ, nếu bạn chạy ứng dụng Spring trong môi trường có định nghĩa biến `MY_ENV_VAR`, bạn có thể lấy giá trị của nó từ interface `Environment` hoặc bằng annotation `@Value`.

Thêm vào đó, Spring Boot mở rộng chức năng của Spring Framework bằng cách cho phép bạn dùng environment variable để tự động ghi đè Spring property. Với tham số dòng lệnh và JVM system property, bạn dùng cùng quy ước đặt tên như Spring property. Tuy nhiên, environment variable có một số ràng buộc đặt tên do hệ điều hành quy định. Ví dụ, trên Linux, cú pháp thông dụng là viết hoa toàn bộ và phân cách các từ bằng dấu gạch dưới.

Bạn có thể chuyển một Spring property key thành environment variable bằng cách viết hoa toàn bộ chữ cái và thay mọi dấu chấm hoặc dấu gạch ngang bằng dấu gạch dưới. Spring Boot sẽ ánh xạ đúng sang cú pháp nội bộ. Ví dụ, environment variable `POLAR_GREETING` được nhận diện là property `polar.greeting`. Tính năng này gọi là *relaxed binding*.

Trong ứng dụng Catalog Service, bạn có thể ghi đè property `polar.greeting` bằng lệnh sau:

```bash
$ POLAR_GREETING="Welcome to the catalog from ENV" \
    java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar
```

> **Mẹo**
>
> Trên Windows, bạn có thể đạt cùng kết quả bằng cách chạy `$env:POLAR_GREETING="Welcome to the catalog from ENV"; java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar` từ console PowerShell.

Trong giai đoạn khởi động của Catalog Service, Spring Boot sẽ đọc các biến định nghĩa trong môi trường xung quanh, nhận ra `POLAR_GREETING` có thể ánh xạ tới property `polar.greeting`, và lưu giá trị của nó vào object Spring `Environment`, ghi đè giá trị định nghĩa trong application.yml. Kết quả sẽ như sau:

```text
$ http :9001/
Welcome to the catalog from ENV
```

Sau khi test ứng dụng, dừng tiến trình bằng Ctrl-C. Nếu bạn chạy ứng dụng từ Windows PowerShell, nhớ unset environment variable bằng `Remove-Item Env:\POLAR_GREETING`.

Khi dùng environment variable để lưu dữ liệu cấu hình, bạn không phải thay đổi lệnh chạy ứng dụng (như đã làm với tham số CLI và JVM property). Spring sẽ tự động đọc environment variable từ ngữ cảnh nơi nó được deploy. Cách này ít dễ lỗi và ít mong manh hơn dùng tham số CLI hay JVM system property.

> **Lưu ý**
>
> Bạn có thể dùng environment variable để định nghĩa các giá trị cấu hình phụ thuộc vào hạ tầng hoặc platform nơi ứng dụng được deploy, như profile, số port, địa chỉ IP và URL.

Environment variable hoạt động liền mạch trên virtual machine, OCI container và Kubernetes cluster. Tuy nhiên, chúng có thể chưa đủ. Ở mục tiếp theo, tôi sẽ điểm qua một số vấn đề ảnh hưởng đến environment variable và cách Spring Cloud Config giúp giải quyết.

### 4.3 Quản lý cấu hình tập trung với Spring Cloud Config Server

Với environment variable, bạn có thể externalize cấu hình ứng dụng và tuân theo phương pháp luận 15-Factor. Tuy nhiên, có một số vấn đề chúng không xử lý được:

- Dữ liệu cấu hình quan trọng không kém code ứng dụng, nên phải được xử lý cẩn thận và chú tâm như vậy, bắt đầu từ việc lưu bền nó. Bạn nên lưu dữ liệu cấu hình ở đâu?
- Environment variable không cung cấp tính năng kiểm soát truy cập chi tiết. Làm sao bạn kiểm soát quyền truy cập dữ liệu cấu hình?
- Dữ liệu cấu hình sẽ tiến hóa và cần thay đổi, giống như code ứng dụng. Bạn theo dõi các revision của dữ liệu cấu hình thế nào? Bạn audit cấu hình dùng trong một release thế nào?
- Sau khi thay đổi dữ liệu cấu hình, làm sao để ứng dụng đọc nó lúc runtime mà không cần khởi động lại hoàn toàn?
- Khi số instance ứng dụng tăng lên, việc xử lý cấu hình theo kiểu phân tán cho từng instance có thể trở nên khó khăn. Làm sao vượt qua những thách thức đó?
- Cả Spring Boot property lẫn environment variable đều không hỗ trợ mã hóa cấu hình, nên bạn không thể lưu password an toàn. Bạn nên quản lý secret thế nào?

Hệ sinh thái Spring cung cấp nhiều lựa chọn để giải quyết các vấn đề đó. Ta có thể phân chúng thành ba nhóm.

- *Configuration service*: Dự án Spring Cloud cung cấp các module bạn có thể dùng để chạy configuration service của riêng mình và cấu hình các ứng dụng Spring Boot.
  - Spring Cloud Alibaba cung cấp configuration service dùng Alibaba Nacos làm data store.
  - Spring Cloud Config cung cấp configuration service dựa trên nguồn dữ liệu có thể thay thế, như Git repository, data store hoặc HashiCorp Vault.
  - Spring Cloud Consul cung cấp configuration service dùng HashiCorp Consul làm data store.
  - Spring Cloud Vault cung cấp configuration service dùng HashiCorp Vault làm data store.
  - Spring Cloud Zookeeper cung cấp configuration service dùng Apache Zookeeper làm data store.
- *Dịch vụ của cloud vendor*: Nếu chạy ứng dụng trên platform do một cloud vendor cung cấp, bạn có thể cân nhắc dùng một trong các configuration service của họ. Spring Cloud cung cấp tích hợp với các configuration service của những cloud vendor chính mà bạn có thể dùng để cấu hình ứng dụng Spring Boot.
  - Spring Cloud AWS cung cấp tích hợp với AWS Parameter Store và AWS Secrets Manager.
  - Spring Cloud Azure cung cấp tích hợp với Azure Key Vault.
  - Spring Cloud GCP cung cấp tích hợp với GCP Secret Manager.
- *Dịch vụ của cloud platform*: Khi chạy ứng dụng trên platform Kubernetes, bạn có thể dùng ConfigMap và Secret một cách liền mạch để cấu hình Spring Boot.

Mục này sẽ chỉ cho bạn cách thiết lập một configuration server tập trung với Spring Cloud Config, chịu trách nhiệm cung cấp dữ liệu cấu hình lưu trong Git repository cho tất cả ứng dụng. Chương 14 sẽ trình bày các chủ đề cấu hình nâng cao hơn, gồm quản lý secret và các tính năng Kubernetes như ConfigMap và Secret. Nhiều tính năng và pattern bạn sẽ dùng với Spring Cloud Config dễ dàng áp dụng cho các giải pháp khác liên quan đến configuration service và dịch vụ của cloud vendor.

> **Lưu ý**
>
> Việc chọn configuration service sẽ phụ thuộc vào hạ tầng và yêu cầu của bạn. Ví dụ, giả sử bạn đã chạy workload trên Azure và cần GUI để quản lý dữ liệu cấu hình. Khi đó, dùng Azure Key Vault có thể hợp lý hơn là tự chạy một configuration service. Nếu muốn version-control dữ liệu cấu hình bằng Git, Spring Cloud Config hoặc ConfigMap và Secret của Kubernetes sẽ là lựa chọn tốt hơn. Bạn thậm chí có thể dung hòa và dùng dịch vụ Spring Cloud Config managed do các vendor như Azure hay VMware Tanzu cung cấp.

Ý tưởng cấu hình tập trung được xây dựng quanh hai thành phần chính:

- Một data store cho dữ liệu cấu hình, cung cấp khả năng lưu bền, versioning và có thể cả kiểm soát truy cập
- Một server nằm trên data store để quản lý dữ liệu cấu hình và phục vụ nó cho nhiều ứng dụng

Hãy hình dung có nhiều ứng dụng được deploy ở các môi trường khác nhau. Một configuration server có thể quản lý dữ liệu cấu hình cho tất cả chúng từ một nơi tập trung, và dữ liệu cấu hình đó có thể được lưu theo nhiều cách. Ví dụ, bạn có thể dùng một Git repository riêng để lưu dữ liệu không nhạy cảm và dùng HashiCorp Vault để lưu secret. Dù dữ liệu được lưu thế nào, configuration server cũng sẽ cung cấp nó cho các ứng dụng khác nhau qua một interface thống nhất. Hình 4.7 cho thấy cấu hình tập trung hoạt động ra sao.

![Hình 4.7. Một configuration server tập trung quản lý external property cho nhiều ứng dụng trên mọi môi trường](images/04-externalized-configuration-management/fig-07.png)

*Hình 4.7. Một configuration server tập trung quản lý external property cho nhiều ứng dụng trên mọi môi trường.*

Hình 4.7 cho thấy rõ rằng configuration server trở thành backing service cho mọi ứng dụng, nghĩa là nó có nguy cơ thành single point of failure. Nếu nó đột nhiên không khả dụng, có lẽ mọi ứng dụng đều không khởi động được. Rủi ro này dễ dàng được giảm thiểu bằng cách scale config server, như bạn làm với các ứng dụng khác đòi hỏi high availability. Khi dùng configuration server, điều căn bản là deploy ít nhất hai replica.

> **Lưu ý**
>
> Bạn có thể dùng configuration server tập trung cho dữ liệu cấu hình không phụ thuộc vào hạ tầng hay deployment platform cụ thể, như credential, feature flag, URL đến service của bên thứ ba, thread pool và timeout.

Ta sẽ dùng Spring Cloud Config Server để thiết lập một configuration server tập trung cho hệ thống Polar Bookshop. Dự án này cũng cung cấp một client library (Spring Cloud Config Client) mà bạn có thể dùng để tích hợp ứng dụng Spring Boot với config server.

Hãy bắt đầu bằng việc định nghĩa một repository để lưu dữ liệu cấu hình.

#### 4.3.1 Dùng Git để lưu dữ liệu cấu hình

Config server chịu trách nhiệm cung cấp dữ liệu cấu hình cho các ứng dụng Spring. Tuy nhiên, trước khi thiết lập nó, ta cần một cách lưu và theo dõi dữ liệu đó. Spring Cloud Config Server tích hợp với nhiều giải pháp backend khác nhau để lưu dữ liệu cấu hình. Một trong những lựa chọn phổ biến nhất là Git repository.

Trước hết, tạo một Git repository mới tên `config-repo` (về kết quả cuối cùng, bạn có thể tham khảo Chapter04/04-end/config-repo). Repository có thể là local hoặc remote, nhưng cho ví dụ này tôi khuyên khởi tạo một remote repository trên GitHub, giống như bạn đã làm với các repository ứng dụng. Tôi dùng `main` làm tên branch mặc định.

Bên trong config repo, bạn có thể lưu property trực tiếp theo định dạng Spring dưới dạng file *.properties hoặc *.yml.

Tiếp tục với ví dụ Catalog Service, hãy định nghĩa một external property cho thông điệp chào mừng. Chuyển đến thư mục config-repo và tạo file catalog-service.yml. Sau đó định nghĩa giá trị cho property `polar.greeting` mà Catalog Service dùng.

**Listing 4.8 Định nghĩa thông điệp mới dùng khi có config server**

```yaml
polar:
  greeting: "Welcome to the catalog from the config server"
```

Tiếp theo, tạo file catalog-service-prod.yml, và định nghĩa giá trị khác cho property `polar.greeting` chỉ dùng khi profile `prod` active.

**Listing 4.9 Định nghĩa thông điệp mới khi profile `prod` active**

```yaml
polar:
  greeting: "Welcome to the production catalog from the config server"
```

Cuối cùng, commit và push các thay đổi lên remote repository.

Spring Cloud Config xác định đúng dữ liệu cấu hình cho từng ứng dụng bằng cách nào? Bạn nên tổ chức repository thế nào để chứa property cho nhiều ứng dụng? Library này dựa vào ba tham số để xác định dùng property file nào để cấu hình một ứng dụng cụ thể:

- `{application}`: Tên ứng dụng được định nghĩa bởi property `spring.application.name`.
- `{profile}`: Một trong các active profile được định nghĩa bởi property `spring.profiles.active`.
- `{label}`: Một yếu tố phân biệt do repository dữ liệu cấu hình cụ thể định nghĩa. Với Git, nó có thể là tag, tên branch hoặc commit ID. Nó hữu ích để xác định một tập file cấu hình theo version.

Tùy nhu cầu, bạn có thể tổ chức cấu trúc thư mục theo những cách kết hợp khác nhau, chẳng hạn:

```text
/{application}/application-{profile}.yml
/{application}/application.yml
/{application}-{profile}.yml
/{application}.yml
/application-{profile}.yml
/application.yml
```

Với mỗi ứng dụng, bạn có thể dùng property file đặt tên theo chính ứng dụng và đặt ở thư mục gốc (ví dụ /catalog-service.yml hoặc /catalog-service-prod.yml), hoặc dùng tên mặc định và đặt chúng trong thư mục con đặt tên theo ứng dụng (ví dụ /catalog-service/application.yml hoặc /catalog-service/application-prod.yml).

Bạn cũng có thể đặt file application.yml hoặc application-{profile}.yml ở thư mục gốc để định nghĩa giá trị mặc định cho mọi ứng dụng. Chúng có thể dùng làm fallback khi không có nguồn property cụ thể hơn. Spring Cloud Config Server luôn trả về property từ đường dẫn cụ thể nhất, dựa trên tên ứng dụng, active profile và Git label.

Khái niệm *label* đặc biệt thú vị khi dùng Git làm backend cho config server. Ví dụ, bạn có thể tạo các branch sống lâu trong config repo cho các môi trường khác nhau hoặc các branch sống ngắn khi test những tính năng cụ thể. Spring Cloud Config Server có thể dùng thông tin label để trả về đúng dữ liệu cấu hình từ đúng Git branch, tag hoặc commit ID.

Giờ bạn đã có Git repository cho dữ liệu cấu hình, đã đến lúc thiết lập config server để quản lý chúng.

#### 4.3.2 Thiết lập configuration server

Spring Cloud Config Server là dự án cho phép bạn thiết lập một configuration server với công sức tối thiểu. Nó là một ứng dụng Spring Boot chuẩn với các property cụ thể bật chức năng configuration server và dùng Git repository làm backend dữ liệu cấu hình. Hệ thống Polar Bookshop sẽ dùng server này để cung cấp cấu hình cho ứng dụng Catalog Service. Hình 4.8 minh họa kiến trúc của giải pháp.

![Hình 4.8. Một configuration server tập trung, dựa trên Git repository, cung cấp cấu hình cho ứng dụng Catalog Service](images/04-externalized-configuration-management/fig-08.png)

*Hình 4.8. Một configuration server tập trung, dựa trên Git repository, cung cấp cấu hình cho ứng dụng Catalog Service.*

Giờ đến phần code.

*BOOTSTRAP DỰ ÁN*

Hệ thống Polar Bookshop cần một ứng dụng Config Service để cung cấp cấu hình tập trung. Bạn có thể khởi tạo dự án từ Spring Initializr (https://start.spring.io/) và lưu kết quả vào Git repository mới tên `config-service`. Các tham số khởi tạo được trình bày trong hình 4.9.

![Hình 4.9. Các tham số khởi tạo dự án Config Service từ Spring Initializr](images/04-externalized-configuration-management/fig-09.png)

*Hình 4.9. Các tham số khởi tạo dự án Config Service từ Spring Initializr*

> **Mẹo**
>
> Có thể bạn muốn tránh sinh dự án thủ công qua trang web Spring Initializr. Trong thư mục `begin` của chương này, bạn có thể tìm thấy một lệnh `curl` chạy được trong cửa sổ Terminal để tải về file zip chứa toàn bộ code cần để bắt đầu.

Trong file build.gradle được sinh ra, bạn có thể thấy việc quản lý dependency của Spring Cloud hoạt động khác với Spring Boot. Mọi dự án Spring Cloud theo một release train độc lập dựa vào bill of materials (BOM) để quản lý tất cả dependency. Release train của Spring Cloud được đặt tên theo năm (ví dụ 2021.0.3) thay vì theo chiến lược semantic version (ví dụ phiên bản Spring Boot là 2.7.3).

**Listing 4.10 Cấu hình Gradle cho Config Service**

```groovy
plugins {
  id 'org.springframework.boot' version '2.7.3'
  id 'io.spring.dependency-management' version '1.0.13.RELEASE'
  id 'java'
}
group = 'com.polarbookshop'
version = '0.0.1-SNAPSHOT'
sourceCompatibility = '17'

repositories {
  mavenCentral()
}

ext {
  set('springCloudVersion', "2021.0.3")  ❶
}

dependencies {
  implementation 'org.springframework.cloud:spring-cloud-config-server'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
}

dependencyManagement {
  imports {
    mavenBom "org.springframework.cloud:spring-cloud-dependencies:${springCloudVersion}"  ❷
  }
}

tasks.named('test') {
  useJUnitPlatform()
}
```

❶ Định nghĩa phiên bản Spring Cloud cần dùng

❷ BOM để quản lý dependency của Spring Cloud

Đây là các dependency chính:

- *Spring Cloud Config Server* (`org.springframework.cloud:spring-cloud-config-server`): Cung cấp library và tiện ích để xây dựng configuration server trên Spring Web.
- *Spring Boot Test* (`org.springframework.boot:spring-boot-starter-test`): Cung cấp nhiều library và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được đưa sẵn vào mọi dự án Spring Boot.

*BẬT CONFIGURATION SERVER*

Biến dự án bạn khởi tạo lúc nãy thành một configuration server hoạt động được không cần nhiều bước. Việc duy nhất bạn cần làm bằng Java là thêm annotation `@EnableConfigServer` vào một configuration class, như `ConfigServiceApplication`.

**Listing 4.11 Bật configuration server trong Spring Boot**

```java
package com.polarbookshop.configservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.config.server.EnableConfigServer;

@SpringBootApplication
@EnableConfigServer  ❶
public class ConfigServiceApplication {
  public static void main(String[] args) {
    SpringApplication.run(ConfigServiceApplication.class, args);
  }
}
```

❶ Kích hoạt implementation của configuration server trong ứng dụng Spring Boot

Phía Java chỉ có vậy.

*CẤU HÌNH CONFIGURATION SERVER*

Bước tiếp theo là cấu hình hành vi của config server. Đúng vậy. Ngay cả configuration server cũng cần cấu hình! Trước hết, Spring Cloud Config Server chạy trên embedded Tomcat server, nên bạn có thể cấu hình connection timeout và thread pool như đã làm với Catalog Service.

Trước đó bạn đã khởi tạo một Git repository để chứa dữ liệu cấu hình, nên giờ bạn cần chỉ cho Spring Cloud Config Server nơi tìm nó. Bạn có thể làm vậy trong file application.yml nằm ở đường dẫn src/main/resources của dự án Config Service (đổi tên file application.properties tự sinh thành application.yml).

Property `spring.cloud.config.server.git.uri` phải trỏ đến nơi bạn định nghĩa config repo. Nếu bạn làm theo đúng như tôi, nó sẽ ở trên GitHub, và branch mặc định sẽ tên là `main`. Bạn có thể cấu hình branch nào config server xét đến mặc định bằng cách đặt property `spring.cloud.config.server.git.default-label`. Hãy nhớ rằng khi dùng Git repository, khái niệm label là một abstraction trên Git branch, tag hoặc commit ID.

**Listing 4.12 Cấu hình tích hợp giữa config server và config repo**

```yaml
server:
  port: 8888  ❶
  tomcat:
    connection-timeout: 2s
    keep-alive-timeout: 15s
    threads:
      max: 50
      min-spare: 5

spring:
  application:
    name: config-service  ❷
  cloud:
    config:
      server:
        git:
          uri: <your-config-repo-github-url>  ❸
          default-label: main  ❹
```

❶ Port mà ứng dụng Config Service sẽ lắng nghe

❷ Tên cho ứng dụng hiện tại

❸ URL đến remote Git repository dùng làm backend dữ liệu cấu hình. Ví dụ, [https://github.com/](https://github.com/)PolarBookshop/config-repo.

❹ Theo mặc định, server sẽ trả về dữ liệu cấu hình từ branch “main”.

> **Cảnh báo**
>
> Cấu hình tôi dùng cho Config Service giả định config repo được công khai trên GitHub. Khi dùng private repository (thường đúng với ứng dụng thực tế), bạn cần chỉ định cách xác thực với nhà cung cấp code repository bằng các configuration property bổ sung. Để biết thêm, xem tài liệu chính thức của Spring Cloud Config (https://spring.io/projects/spring-cloud-config). Tôi sẽ bàn thêm về xử lý credential ở Chương 14.

#### 4.3.3 Làm cho configuration server resilient

Config Service có thể trở thành single point of failure trong hệ thống của bạn. Nếu mọi ứng dụng dựa vào nó để lấy dữ liệu cấu hình, bạn cần bảo đảm nó highly available. Bước đầu tiên hướng tới mục tiêu đó là deploy nhiều instance Config Service trong môi trường production. Nếu một instance ngừng hoạt động vì lý do nào đó, replica khác có thể cung cấp cấu hình cần thiết. Ở Chương 7, bạn sẽ tìm hiểu thêm về scale ứng dụng và cách làm điều đó trong Kubernetes.

Tuy nhiên, scale Config Service là chưa đủ. Vì nó dùng một remote Git repository làm backend dữ liệu cấu hình, bạn cần làm cho tương tác đó resilient hơn nữa. Trước hết, bạn có thể định nghĩa timeout để config server không chờ quá lâu khi thiết lập kết nối với remote repository. Bạn làm vậy bằng property `spring.cloud.config.server.git.timeout`.

Spring Cloud Config được hiện thực để clone remote repository về local khi có request lấy dữ liệu cấu hình đầu tiên. Tôi khuyên dùng property `spring.cloud.config.server.git.clone-on-start` để việc clone repo diễn ra lúc khởi động. Dù làm giai đoạn khởi động chậm hơn một chút, nó khiến deployment thất bại sớm hơn nếu có khó khăn khi giao tiếp với remote repository, thay vì chờ đến request đầu tiên mới phát hiện có gì đó sai. Nó cũng làm request đầu tiên từ client nhanh hơn.

Bản sao local của repository cải thiện khả năng fault tolerance của config server vì bảo đảm nó có thể trả dữ liệu cấu hình cho các ứng dụng client ngay cả khi giao tiếp với remote repository đang tạm thời lỗi (ví dụ GitHub sập hoặc có vấn đề mạng). Tuy nhiên, nếu config server chưa clone repository về local thì không có fallback nào. Vì thế, tốt hơn là fail fast lúc khởi động và điều tra vấn đề ngay.

Khi bản sao local của repository được tạo thành công, có khả năng repo local bị thay đổi độc lập với remote repo. Bạn có thể bảo đảm config server luôn dùng đúng dữ liệu định nghĩa trong remote repository bằng cách đặt property `spring.cloud.config.server.git.force-pull` để một bản mới được pull mỗi khi bản local bị hỏng, và mọi thay đổi local bị loại bỏ. Theo mặc định, repository local được clone vào một thư mục tên ngẫu nhiên. Nếu cần, bạn có thể điều khiển nơi nó được clone qua property `spring.cloud.config.server.git.basedir`. Với Config Service, ta dựa vào hành vi mặc định.

Bạn có thể cập nhật file application.yml của ứng dụng Config Service như sau để nó resilient hơn trước các lỗi ảnh hưởng đến tương tác với dịch vụ code repository (ở đây là GitHub).

**Listing 4.13 Làm cho Config Service resilient hơn**

```yaml
spring:
  application:
    name: config-service
  cloud:
    config:
      server:
        git:
          uri: <your-config-repo-github-url>
          default-label: main
          timeout: 5  ❶
          clone-on-start: true  ❷
          force-pull: true  ❸
```

❶ Giới hạn thời gian để thiết lập kết nối với remote repository

❷ Clone remote repository về local lúc khởi động

❸ Ép pull remote repository và loại bỏ mọi thay đổi local

Ở mục tiếp theo ta sẽ kiểm tra Config Service hoạt động đúng.

#### 4.3.4 Hiểu REST API của configuration server

Spring Cloud Config Server hoạt động liền mạch với ứng dụng Spring Boot, cung cấp property ở định dạng gốc của chúng qua REST API. Bạn có thể thử khá dễ. Build và chạy Config Service (`./gradlew bootRun`), mở cửa sổ Terminal và thực hiện HTTP request `GET` đến /catalog-service/default:

```bash
$ http :8888/catalog-service/default
```

Kết quả là cấu hình được trả về khi không có Spring profile nào active. Bạn có thể thử lấy cấu hình cho kịch bản profile `prod` đang active như sau:

```bash
$ http :8888/catalog-service/prod
```

Như hình 4.10, kết quả là cấu hình định nghĩa cho ứng dụng Catalog Service trong catalog-service.yml và catalog-service-prod.yml, trong đó file sau được ưu tiên hơn file trước vì profile `prod` được chỉ định.

![Hình 4.10. Configuration server cung cấp REST API để lấy dữ liệu cấu hình theo tên ứng dụng, profile và label; hình cho thấy kết quả của endpoint /catalog-service/prod](images/04-externalized-configuration-management/fig-10.png)

*Hình 4.10. Configuration server cung cấp REST API để lấy dữ liệu cấu hình dựa trên tên ứng dụng, profile và label. Hình này cho thấy kết quả của endpoint `/catalog-service/prod`.*

Khi test ứng dụng xong, dừng nó bằng Ctrl-C.

Spring Cloud Config Server cung cấp property qua một loạt endpoint với những cách kết hợp khác nhau của các tham số `{application}`, `{profile}` và `{label}`:

```text
/{application}/{profile}[/{label}]
/{application}-{profile}.yml
/{label}/{application}-{profile}.yml
/{application}-{profile}.properties
/{label}/{application}-{profile}.properties
```

Bạn sẽ không cần gọi các endpoint này từ ứng dụng khi dùng Spring Cloud Config Client (nó làm việc đó cho bạn), nhưng biết cách server cung cấp dữ liệu cấu hình cũng hữu ích. Một configuration server xây bằng Spring Cloud Config Server cung cấp REST API chuẩn mà ứng dụng nào cũng truy cập được qua mạng. Bạn có thể dùng cùng server đó cho các ứng dụng xây bằng ngôn ngữ và framework khác và dùng trực tiếp REST API.

Ở Chương 14, tôi sẽ đề cập thêm nhiều khía cạnh của việc xử lý cấu hình. Ví dụ, Spring Cloud Config có vài tính năng để mã hóa các property chứa secret trước khi lưu vào Git repository. Ngoài ra, có thể dùng nhiều giải pháp backend làm repository dữ liệu cấu hình, nghĩa là bạn có thể lưu mọi property không nhạy cảm trong Git và dùng HashiCorp Vault để lưu secret. Hơn nữa, bản thân REST API cũng cần được bảo vệ, và tôi cũng sẽ nói về điều đó. Tôi sẽ đề cập tất cả các khía cạnh then chốt ấy từ góc độ bảo mật: cần cân nhắc những vấn đề này trước khi deploy lên production.

Hiện tại, hãy hoàn thiện giải pháp và cập nhật Catalog Service để tích hợp với ứng dụng Config Service.

### 4.4 Dùng configuration server với Spring Cloud Config Client

Ứng dụng Config Service xây ở mục trước là một server cung cấp cấu hình qua REST API. Nói chung, các ứng dụng sẽ tương tác với API này, nhưng với ứng dụng Spring bạn có thể dùng Spring Cloud Config Client.

Mục này sẽ dạy bạn cách dùng Spring Cloud Config Client và tích hợp Catalog Service với config server. Bạn sẽ thấy cách làm cho tương tác vững chắc hơn và cách refresh cấu hình của client khi có thay đổi mới được push lên config repo.

#### 4.4.1 Thiết lập configuration client

Việc đầu tiên cần làm để tích hợp ứng dụng Spring Boot với config server là thêm dependency mới vào Spring Cloud Config Client. Cập nhật file build.gradle của dự án Catalog Service (catalog-service) như sau. Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 4.14 Thêm dependency cho Spring Cloud Config Client**

```groovy
ext {
  set('springCloudVersion', "2021.0.3")
}

dependencies {
  ...
  implementation 'org.springframework.cloud:spring-cloud-starter-config'
}

dependencyManagement {
  imports {
    mavenBom "org.springframework.cloud:spring-cloud-dependencies:${springCloudVersion}"
  }
}
```

Giờ ta cần chỉ cho Catalog Service lấy cấu hình từ Config Service. Bạn làm được việc đó qua property `spring.config.import` bằng cách truyền `configserver:` làm giá trị property. Có lẽ bạn không muốn config server chạy trong môi trường local khi làm việc với các ứng dụng client như Catalog Service, và trong trường hợp đó bạn có thể làm cho tương tác trở thành tùy chọn bằng tiền tố `optional:` (`optional:configserver:`). Nếu config server không chạy khi bạn khởi động Catalog Service, ứng dụng sẽ log một cảnh báo nhưng không ngừng hoạt động. Hãy cẩn thận đừng để nó tùy chọn trong production, nếu không bạn có nguy cơ dùng sai cấu hình.

Tiếp theo, Catalog Service cần biết URL để liên lạc với Config Service. Bạn có hai lựa chọn. Hoặc thêm nó vào property `spring.config.import` (`optional:configserver:http://localhost:8888`), hoặc dựa vào property cụ thể hơn là `spring.cloud.config.uri`. Ta sẽ dùng lựa chọn thứ hai để chỉ cần thay đổi giá trị URL khi deploy ứng dụng vào các môi trường khác nhau.

Vì config server dùng tên ứng dụng để trả về đúng dữ liệu cấu hình, bạn cũng cần đặt property `spring.application.name` thành `catalog-service`. Còn nhớ tham số `{application}` không? Đó là nơi giá trị `spring.application.name` được dùng.

Mở file application.yml của dự án Catalog Service và áp dụng cấu hình sau.

**Listing 4.15 Chỉ cho Catalog Service lấy cấu hình từ Config Service**

```yaml
spring:
  application:
    name: catalog-service  ❶
  config:
    import: "optional:configserver:"  ❷
  cloud:
    config:
      uri: http://localhost:8888  ❸
```

❶ Tên ứng dụng, được config server dùng để lọc cấu hình

❷ Import dữ liệu cấu hình từ config server khi có

❸ URL của configuration server

Hãy kiểm tra xem nó hoạt động đúng. Ứng dụng Catalog Service có property `polar.greeting` với giá trị “Welcome to the local book catalog!” Khi dùng configuration server, các property tập trung được ưu tiên hơn property local, nên giá trị bạn định nghĩa trong repository `config-repo` sẽ được dùng thay thế.

Trước hết, chạy Config Service (`./gradlew bootRun`). Sau đó đóng gói Catalog Service thành artifact JAR (`./gradlew bootJar`) và chạy như sau:

```bash
$ java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar
```

Sau đó, trong một cửa sổ Terminal khác, gửi request `GET` đến root endpoint:

```text
$ http :9001/
Welcome to the catalog from the config server!
```

Đúng như mong đợi, thông điệp chào mừng mà ứng dụng trả về là thông điệp định nghĩa trong repository `config-repo`, cụ thể là trong file catalog-service.yml.

Bạn cũng có thể thử chạy ứng dụng với profile `prod` được bật. Dừng Catalog Service bằng Ctrl-C, rồi khởi động lại ứng dụng với `prod` là active profile:

```bash
$ java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar \
    --spring.profiles.active=prod
```

Kết quả mong đợi giờ là thông điệp định nghĩa trong file catalog-service-prod.yml trong repository `config-repo`:

```text
$ http :9001/
Welcome to the production catalog from the config server
```

Một lần nữa, dừng ứng dụng trước đó bằng Ctrl-C.

Mục sau sẽ trình bày cách làm cho tương tác giữa ứng dụng và config server fault-tolerant hơn.

#### 4.4.2 Làm cho configuration client resilient

Khi việc tích hợp với config server không phải tùy chọn, ứng dụng sẽ không khởi động được nếu không liên lạc được với config server. Nếu server đang chạy, bạn vẫn có thể gặp vấn đề do bản chất phân tán của tương tác. Vì vậy nên định nghĩa một số timeout để ứng dụng thất bại nhanh hơn. Bạn có thể dùng property `spring.cloud.config.request-connect-timeout` để điều khiển giới hạn thời gian thiết lập kết nối với config server. Property `spring.cloud.config.request-read-timeout` cho phép bạn giới hạn thời gian đọc dữ liệu cấu hình từ server.

Mở file application.yml của dự án Catalog Service và áp dụng cấu hình sau để tương tác với Config Service resilient hơn. Một lần nữa, không có quy tắc chung nào để đặt timeout. Tùy đặc điểm kiến trúc và hạ tầng, bạn có thể cần điều chỉnh các giá trị này.

**Listing 4.16 Làm cho Spring Cloud Config Client resilient hơn**

```yaml
spring:
  application:
    name: catalog-service
  config:
    import: "optional:configserver:"
  cloud:
    config:
      uri: http://localhost:8888
      request-connect-timeout: 5000  ❶
      request-read-timeout: 5000  ❷
```

❶ Timeout khi chờ kết nối đến config server (ms)

❷ Timeout khi chờ đọc dữ liệu cấu hình từ config server (ms)

Ngay cả khi Config Service được replicate, vẫn có khả năng nó tạm thời không khả dụng khi một ứng dụng client như Catalog Service khởi động. Trong kịch bản đó, bạn có thể tận dụng pattern *retry* và cấu hình ứng dụng thử kết nối lại với config server trước khi bỏ cuộc và thất bại. Implementation retry của Spring Cloud Config Client dựa trên Spring Retry, nên bạn cần thêm dependency mới vào file build.gradle của dự án Catalog Service. Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 4.17 Thêm dependency cho Spring Retry trong Catalog Service**

```groovy
dependencies {
  ...
  implementation 'org.springframework.retry:spring-retry'
}
```

Ở Chương 8, tôi sẽ giải thích chi tiết pattern retry. Hiện tại, tôi sẽ chỉ cho bạn cách cấu hình Catalog Service để nó thử kết nối lại với Config Service vài lần trước khi thất bại (`spring.cloud.config.retry.max-attempts`). Mỗi lần thử kết nối được trì hoãn theo chiến lược exponential backoff, tính bằng delay hiện tại nhân với giá trị của property `spring.cloud.config.retry.multiplier`. Delay ban đầu được cấu hình bởi `spring.cloud.config.retry.initial-interval`, và mỗi delay không thể vượt quá giá trị của `spring.cloud.config.retry.max-interval`.

Bạn có thể thêm cấu hình retry vào file application.yml của dự án Catalog Service.

**Listing 4.18 Áp dụng pattern retry cho Spring Cloud Config Client**

```yaml
spring:
  application:
    name: catalog-service
  config:
    import: "optional:configserver:"
  cloud:
    config:
      uri: http://localhost:8888
      request-connect-timeout: 5000
      request-read-timeout: 5000
      fail-fast: true  ❶
      retry:
        max-attempts: 6  ❷
        initial-interval: 1000  ❸
        max-interval: 2000  ❹
        multiplier: 1.1  ❺
```

❶ Coi việc không kết nối được config server là lỗi nghiêm trọng (fatal)

❷ Số lần thử tối đa

❸ Khoảng retry ban đầu cho backoff (ms)

❹ Khoảng retry tối đa cho backoff (ms)

❺ Hệ số nhân để tính khoảng tiếp theo

Hành vi retry chỉ được bật khi property `spring.cloud.config.fail-fast` được đặt thành `true`. Có lẽ bạn không muốn retry trong môi trường local nếu config server đang tắt, nhất là khi ta đã để nó là backing service tùy chọn. Bạn cứ thử hành vi của ứng dụng khi retry kết nối trong lúc config server tắt, nhưng nhớ đặt property `fail-fast` về lại `false` nếu muốn giữ nó tùy chọn trong môi trường local. Trong production, bạn có thể đặt nó thành `true` bằng một trong các chiến lược đã trình bày trong chương này. Khi test xong, dừng cả hai ứng dụng bằng Ctrl-C.

Giờ bạn đã sẵn sàng dùng Config Service để cấu hình bất kỳ ứng dụng nào bạn muốn. Tuy nhiên, vẫn còn một khía cạnh tôi chưa đề cập. Làm sao thay đổi cấu hình lúc runtime?

#### 4.4.3 Refresh cấu hình lúc runtime

Chuyện gì xảy ra khi có thay đổi mới được push lên Git repository đứng sau Config Service? Với ứng dụng Spring Boot chuẩn, bạn phải khởi động lại khi thay đổi một property (dù trong property file hay environment variable). Tuy nhiên, Spring Cloud Config cho bạn khả năng refresh cấu hình trong các ứng dụng client lúc runtime. Mỗi khi có thay đổi mới được push lên configuration repository, bạn có thể báo cho mọi ứng dụng tích hợp với config server, và chúng sẽ load lại những phần bị ảnh hưởng bởi thay đổi cấu hình. Spring Cloud Config cung cấp nhiều tùy chọn để làm việc đó.

Trong mục này, tôi sẽ chỉ cho bạn một tùy chọn refresh đơn giản gồm việc gửi một request `POST` đặc biệt đến instance Catalog Service đang chạy để kích hoạt việc load lại dữ liệu cấu hình đã thay đổi (*hot reload*). Hình 4.11 cho thấy cách nó hoạt động.

![Hình 4.11. Sau khi thay đổi cấu hình trong Git repository đứng sau Config Service, một tín hiệu được gửi đến Catalog Service để refresh các phần ứng dụng dùng cấu hình đó](images/04-externalized-configuration-management/fig-11.png)

*Hình 4.11. Sau khi thay đổi cấu hình trong Git repository đứng sau Config Service, một tín hiệu được gửi đến Catalog Service để refresh các phần ứng dụng dùng cấu hình đó.*

Chức năng này là một trong các *administrative process* được phương pháp luận 15-Factor giới thiệu ở Chương 2 mô tả. Trong trường hợp này, chiến lược được chọn để quản lý process là nhúng nó vào chính ứng dụng, với khả năng kích hoạt bằng cách gọi một HTTP endpoint cụ thể.

> **Lưu ý**
>
> Trong production, có lẽ bạn muốn một cách refresh cấu hình tự động và hiệu quả hơn là kích hoạt tường minh từng instance ứng dụng. Khi một remote Git repository đứng sau config server, bạn có thể cấu hình một webhook tự động thông báo cho config server mỗi khi có thay đổi mới được push lên repository. Đến lượt mình, config server có thể thông báo cho mọi ứng dụng client qua message broker như RabbitMQ, dùng Spring Cloud Bus. Chương 14 sẽ trình bày thêm các kịch bản refresh cấu hình trong production.

*BẬT REFRESH CẤU HÌNH*

Sau khi commit và push các thay đổi cấu hình mới lên remote Git repository, bạn có thể gửi request `POST` đến một ứng dụng client qua một endpoint cụ thể, nó sẽ kích hoạt một `RefreshScopeRefreshedEvent` bên trong application context. Bạn có thể dựa vào dự án Spring Boot Actuator để expose endpoint refresh bằng cách thêm dependency mới vào file build.gradle của dự án Catalog Service. Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 4.19 Thêm dependency cho Spring Boot Actuator trong Catalog Service**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-actuator'
}
```

Library Spring Boot Actuator cấu hình một endpoint `/actuator/refresh` kích hoạt refresh event. Theo mặc định, endpoint này không được expose, nên bạn phải bật tường minh trong file application.yml của dự án Catalog Service (catalog-service).

**Listing 4.20 Cho Spring Boot Actuator expose endpoint `refresh`**

```yaml
management:
  endpoints:
    web:
      exposure:
        include: refresh  ❶
```

❶ Expose endpoint /actuator/refresh qua HTTP

> **Lưu ý**
>
> Tôi sẽ bàn kỹ về Spring Boot Actuator ở Chương 13, nên đừng lo nếu bạn chưa hiểu hết cấu hình trên. Hiện tại, chỉ cần biết Spring Boot Actuator cung cấp nhiều endpoint hữu ích để monitoring và quản lý ứng dụng trong production.

Refresh event, `RefreshScopeRefreshedEvent`, sẽ không có tác dụng gì nếu không có component nào lắng nghe. Bạn có thể dùng annotation `@RefreshScope` trên bất kỳ bean nào muốn được load lại mỗi khi refresh được kích hoạt. Điểm hay là: vì bạn đã định nghĩa custom property qua bean `@ConfigurationProperties`, nó đã lắng nghe `RefreshScopeRefreshedEvent` theo mặc định, nên bạn không cần thay đổi gì trong code. Khi refresh được kích hoạt, bean `PolarProperties` sẽ được load lại với cấu hình mới nhất hiện có. Hãy xem nó có hoạt động không.

*THAY ĐỔI CẤU HÌNH LÚC RUNTIME*

Trong mục cuối này, tôi sẽ chỉ cho bạn cách thay đổi cấu hình lúc runtime. Trước hết, bảo đảm cả Config Service lẫn Catalog Service đang chạy (`./gradlew bootRun`). Sau đó mở repository `config-repo` chứa dữ liệu cấu hình và đổi giá trị property `polar.greeting` trong file config-repo/catalog-service.yml.

**Listing 4.21 Cập nhật giá trị thông điệp chào mừng trong config repo**

```yaml
polar:
  greeting: "Welcome to the catalog from a fresh config server"
```

Tiếp theo, commit và push các thay đổi.

Config Service giờ sẽ trả về giá trị property mới. Bạn có thể kiểm tra bằng cách chạy lệnh `http :8888/catalog-service/default`. Tuy nhiên, chưa có tín hiệu nào được gửi đến Catalog Service. Nếu thử chạy lệnh `http :9001/`, bạn vẫn nhận thông điệp cũ “Welcome to the catalog from the config server”. Hãy kích hoạt refresh.

Gửi request `POST` đến ứng dụng Catalog Service tại endpoint `/actuator/refresh`:

```bash
$ http POST :9001/actuator/refresh
```

Request này sẽ kích hoạt event `RefreshScopeRefreshedEvent`. Bean `PolarProperties`, vì được annotate `@ConfigurationProperties`, sẽ phản ứng với event và đọc dữ liệu cấu hình mới. Hãy kiểm tra:

```text
$ http :9001/
Welcome to the catalog from a fresh config server
```

Cuối cùng, dừng cả hai ứng dụng bằng Ctrl-C.

Làm tốt lắm! Bạn vừa cập nhật cấu hình của một ứng dụng lúc runtime mà không khởi động lại, không build lại ứng dụng, và vẫn bảo đảm truy vết được thay đổi. Thật hoàn hảo cho cloud. Ở Chương 14, bạn sẽ học các kỹ thuật quản lý cấu hình nâng cao hơn mà bạn cần trong production, gồm quản lý secret, ConfigMap và Secret.

### Tóm tắt

- Abstraction `Environment` của Spring cung cấp một interface thống nhất để truy cập property và profile.
- Property là các cặp key/value dùng để lưu cấu hình.
- Profile là các nhóm bean logic chỉ được đăng ký khi một profile cụ thể active.
- Spring Boot thu thập property từ nhiều nguồn theo quy tắc ưu tiên. Từ ưu tiên cao nhất đến thấp nhất, property có thể được định nghĩa trong tham số dòng lệnh, biến hệ thống JVM, environment variable của hệ điều hành, property file đặc thù theo profile và property file chung.
- Spring bean có thể truy cập property từ object `Environment`, bằng cách inject giá trị với annotation `@Value`, hoặc từ một bean ánh xạ tới một tập property bằng annotation `@ConfigurationProperties`.
- Active profile có thể được định nghĩa bằng property `spring.profiles.active`.
- Annotation `@Profile` đánh dấu các bean hoặc configuration class chỉ được xét khi profile được chỉ định active.
- Property, theo cách Spring Boot quản lý, cung cấp externalized configuration như phương pháp luận 15-Factor định nghĩa, nhưng như vậy chưa đủ.
- Configuration server xử lý các khía cạnh như mã hóa secret, truy vết cấu hình, versioning và refresh context lúc runtime mà không cần khởi động lại.
- Configuration server có thể được thiết lập bằng library Spring Cloud Config Server.
- Bản thân cấu hình có thể được lưu theo nhiều chiến lược, chẳng hạn trong một Git repository riêng.
- Config server dùng tên ứng dụng, active profile và label đặc thù của Git để xác định cấu hình nào cần cung cấp cho ứng dụng nào.
- Ứng dụng Spring Boot có thể được cấu hình qua config server bằng library Spring Cloud Config Client.
- Bean `@ConfigurationProperties` được cấu hình để lắng nghe event `RefreshScopeRefreshedEvent`.
- Event `RefreshScopeRefreshedEvent` có thể được kích hoạt sau khi có thay đổi mới được push lên configuration repository, để ứng dụng client load lại context với dữ liệu cấu hình mới nhất.
- Spring Boot Actuator định nghĩa endpoint `/actuator/refresh` mà bạn có thể dùng để kích hoạt event thủ công.
