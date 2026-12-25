# Chương 3. Bắt đầu phát triển cloud native

Chương này gồm các nội dung

- Bootstrap một dự án cloud native
- Làm việc với embedded server và Tomcat
- Xây dựng ứng dụng RESTful với Spring MVC
- Test ứng dụng RESTful với Spring Test
- Tự động hóa build và test bằng GitHub Actions

Bức tranh cloud native rộng đến mức việc bắt đầu có thể khiến bạn choáng ngợp. Trong phần 1 của sách, bạn đã được giới thiệu về mặt lý thuyết các ứng dụng cloud native và những quy trình hỗ trợ chúng, đồng thời đã có trải nghiệm thực hành đầu tiên khi xây dựng một ứng dụng Spring Boot tối giản và deploy nó lên Kubernetes dưới dạng container. Tất cả những điều đó sẽ giúp bạn hiểu rõ hơn bức tranh cloud native tổng thể và đặt đúng chỗ các chủ đề tôi sẽ trình bày trong phần còn lại của sách.

Cloud đã mở ra vô vàn khả năng cho những gì ta có thể làm được với nhiều loại ứng dụng. Trong chương này, tôi sẽ bắt đầu với một trong những loại phổ biến nhất: ứng dụng web cung cấp chức năng qua HTTP thông qua REST API. Tôi sẽ hướng dẫn bạn đi qua quy trình phát triển mà bạn sẽ theo trong tất cả các chương sau, đề cập đến những khác biệt đáng kể giữa ứng dụng web truyền thống và cloud native, củng cố một số khía cạnh cần thiết của Spring Boot và Spring MVC, và làm nổi bật những cân nhắc thiết yếu về testing và production. Tôi cũng sẽ giải thích một số hướng dẫn mà phương pháp luận 15-Factor khuyến nghị, gồm quản lý dependency, concurrency và API first.

Trong quá trình đó, bạn sẽ hiện thực ứng dụng Catalog Service mà bạn đã khởi tạo ở chương trước. Nó chịu trách nhiệm quản lý catalog sách trong hệ thống Polar Bookshop.

> **Lưu ý**
>
> Mã nguồn của các ví dụ trong chương này nằm trong các thư mục Chapter03/03-begin và Chapter03/03-end, chứa trạng thái ban đầu và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 3.1 Bootstrap một dự án cloud native

Bắt đầu một dự án phát triển mới lúc nào cũng thú vị. Phương pháp luận 15-Factor có một số hướng dẫn thực tế cho việc bootstrap một ứng dụng cloud native.

- *Một codebase, một ứng dụng*: Ứng dụng cloud native nên gồm một codebase duy nhất được theo dõi trong version control system.
- *Quản lý dependency*: Ứng dụng cloud native nên dùng công cụ quản lý dependency một cách tường minh và không nên dựa vào dependency ngầm từ môi trường nơi chúng được deploy.

Trong mục này, tôi sẽ cung cấp thêm vài chi tiết về hai nguyên tắc đó và giải thích cách áp dụng chúng cho Catalog Service, ứng dụng cloud native đầu tiên trong hệ thống Polar Bookshop.

#### 3.1.1 Một codebase, một ứng dụng

Một ứng dụng cloud native nên gồm một codebase duy nhất được theo dõi trong version control system như Git. Mỗi codebase phải tạo ra các artifact immutable, gọi là *build*, có thể deploy lên nhiều môi trường. Hình 3.1 cho thấy mối quan hệ giữa codebase, build và deployment.

![Hình 3.1. Mỗi ứng dụng có codebase riêng, từ đó tạo ra các build immutable rồi deploy vào các môi trường phù hợp mà không thay đổi code](images/03-getting-started-with-cloud-native-development/fig-01.png)

*Hình 3.1. Mỗi ứng dụng có codebase riêng, từ đó tạo ra các build immutable rồi deploy vào các môi trường phù hợp mà không thay đổi code.*

Như bạn sẽ thấy ở chương sau, mọi thứ đặc thù cho từng môi trường, như cấu hình, phải nằm ngoài codebase của ứng dụng. Trong trường hợp có code mà nhiều ứng dụng cùng cần, bạn nên biến nó thành một service độc lập hoặc thành một library có thể import vào dự án làm dependency. Bạn nên cân nhắc kỹ lựa chọn thứ hai để tránh hệ thống trở thành *distributed monolith*.

> **Lưu ý**
>
> Suy nghĩ về cách code được tổ chức thành các codebase và repository có thể giúp bạn tập trung hơn vào kiến trúc hệ thống và nhận ra những phần thực sự có thể đứng riêng như các service độc lập. Nếu làm đúng, cách tổ chức codebase có thể thúc đẩy tính module và loose coupling.

Theo phương pháp luận 15-Factor, mỗi codebase nên được ánh xạ tới một ứng dụng, nhưng không nói gì về repository. Bạn có thể quyết định theo dõi mỗi codebase trong một repository riêng hoặc trong cùng một repository. Cả hai lựa chọn đều được dùng trong giới cloud native. Xuyên suốt cuốn sách, bạn sẽ xây dựng nhiều ứng dụng, và tôi khuyên bạn theo dõi mỗi codebase trong Git repository riêng vì như vậy sẽ cải thiện khả năng bảo trì và deploy.

Ở chương trước, bạn đã khởi tạo ứng dụng đầu tiên trong hệ thống Polar Bookshop, Catalog Service, và đặt nó trong Git repository `catalog-service`. Tôi khuyên bạn dùng GitHub để lưu các repository vì về sau chúng ta sẽ dùng GitHub Actions làm workflow engine để định nghĩa các deployment pipeline hỗ trợ continuous delivery.

#### 3.1.2 Quản lý dependency với Gradle và Maven

Cách bạn quản lý dependency cho ứng dụng là điều quan trọng vì nó ảnh hưởng đến độ tin cậy và tính portable của ứng dụng. Trong hệ sinh thái Java, hai công cụ quản lý dependency được dùng nhiều nhất là Gradle và Maven. Cả hai đều cho phép khai báo dependency trong một manifest và tải chúng từ một repository trung tâm. Lý do phải liệt kê tất cả dependency mà dự án cần là để bảo đảm bạn không phụ thuộc vào bất kỳ library ngầm nào rò rỉ từ môi trường xung quanh.

> **Lưu ý**
>
> Ngoài quản lý dependency, Gradle và Maven còn cung cấp các tính năng build, test và cấu hình dự án Java, là những điều căn bản cho việc phát triển ứng dụng. Tất cả ví dụ trong sách đều dùng Gradle, nhưng bạn cứ thoải mái dùng Maven thay thế.

Dù đã có dependency manifest, bạn vẫn cần cung cấp chính dependency manager. Cả Gradle và Maven đều cho phép chạy công cụ từ một *wrapper script* tên `gradlew` hoặc `mvnw` mà bạn có thể đưa vào codebase. Chẳng hạn, thay vì chạy lệnh Gradle như `gradle build` (vốn giả định máy bạn đã cài Gradle), bạn có thể chạy `./gradlew build`. Script này gọi đúng phiên bản build tool đã định nghĩa trong dự án. Nếu build tool chưa có, wrapper script sẽ tải về trước rồi mới chạy lệnh. Nhờ wrapper, bạn bảo đảm được mọi thành viên trong team và các công cụ tự động build dự án đều dùng cùng một phiên bản Gradle hoặc Maven. Khi tạo dự án mới từ Spring Initializr, bạn cũng được nhận sẵn một wrapper script dùng được ngay, nên không phải tải về hay cấu hình gì.

> **Lưu ý**
>
> Dù thế nào đi nữa, thường bạn vẫn có ít nhất một dependency bên ngoài: runtime. Trong trường hợp của chúng ta, đó là Java Runtime Environment (JRE). Nếu bạn đóng gói ứng dụng thành container image, Java runtime sẽ nằm ngay trong image, cho bạn nhiều quyền kiểm soát hơn. Mặt khác, artifact ứng dụng cuối cùng sẽ phụ thuộc vào container runtime cần để chạy image. Bạn sẽ tìm hiểu thêm về quá trình container hóa ở Chương 6.

Giờ đến phần code. Hệ thống Polar Bookshop có một ứng dụng Catalog Service chịu trách nhiệm quản lý sách có trong catalog. Ở chương trước, chúng ta đã khởi tạo dự án. Kiến trúc của hệ thống được trình bày lại trong hình 3.2.

![Hình 3.2. Kiến trúc của hệ thống Polar Bookshop, hiện chỉ gồm một service ứng dụng](images/03-getting-started-with-cloud-native-development/fig-02.png)

*Hình 3.2. Kiến trúc của hệ thống Polar Bookshop, hiện chỉ gồm một service ứng dụng*

Mọi dependency mà ứng dụng cần đều được liệt kê trong file build.gradle tự sinh (catalog-service/build.gradle).

```groovy
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter-web'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
```

Đây là các dependency chính:

- Spring Web (`org.springframework.boot:spring-boot-starter-web`) cung cấp các library cần thiết để xây dựng ứng dụng web với Spring MVC và có sẵn Tomcat làm embedded server mặc định.
- Spring Boot Test (`org.springframework.boot:spring-boot-starter-test`) cung cấp nhiều library và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được đưa sẵn vào mọi dự án Spring Boot.

Một trong những tính năng tuyệt vời của Spring Boot là cách nó xử lý quản lý dependency. Các starter dependency như `spring-boot-starter-web` giúp bạn khỏi phải quản lý rất nhiều dependency khác cũng như kiểm tra xem các phiên bản bạn import có tương thích với nhau không. Đây lại là một tính năng nữa của Spring Boot giúp bạn khởi đầu đơn giản và hiệu quả.

Ở mục tiếp theo, bạn sẽ tìm hiểu thêm cách server nhúng trong Spring Boot hoạt động và cách cấu hình nó.

### 3.2 Làm việc với embedded server

Với Spring Boot, bạn có thể xây dựng nhiều loại ứng dụng (ví dụ ứng dụng web, event-driven, serverless, batch và task) với những use case và pattern khác nhau. Trong bối cảnh cloud native, tất cả đều có chung một số khía cạnh:

- Chúng hoàn toàn self-contained, không có dependency bên ngoài nào ngoài runtime.
- Chúng được đóng gói thành artifact chuẩn, chạy được.

Hãy xét một ứng dụng web. Theo truyền thống, bạn sẽ đóng gói nó thành file WAR hoặc EAR (các định dạng archive dùng để đóng gói ứng dụng Java) rồi deploy lên web server như Tomcat hoặc application server như WildFly. Dependency bên ngoài vào server sẽ hạn chế tính portable và khả năng tiến hóa của chính ứng dụng, đồng thời làm tăng chi phí bảo trì.

Trong mục này, bạn sẽ thấy cách giải quyết những vấn đề đó trong một ứng dụng web cloud native với Spring Boot, Spring MVC và embedded server, nhưng các nguyên tắc tương tự cũng áp dụng cho các loại ứng dụng khác. Bạn sẽ tìm hiểu sự khác biệt giữa ứng dụng truyền thống và cloud native, cách một embedded server như Tomcat hoạt động và cách cấu hình nó. Tôi cũng sẽ nói thêm về một vài hướng dẫn trong phương pháp luận 15-Factor liên quan đến server, port binding và concurrency:

- *Port binding*: Khác với ứng dụng truyền thống phụ thuộc vào một server bên ngoài có sẵn trong môi trường thực thi, ứng dụng cloud native là self-contained và export service của mình bằng cách bind vào một port có thể cấu hình tùy môi trường.
- *Concurrency*: Trong ứng dụng JVM, ta xử lý concurrency bằng nhiều thread được cung cấp dưới dạng thread pool. Khi chạm giới hạn concurrency, ta ưu tiên horizontal scaling hơn vertical scaling. Thay vì thêm tài nguyên tính toán cho ứng dụng, ta muốn deploy thêm instance và phân chia workload giữa chúng.

Theo các nguyên tắc đó, ta sẽ tiếp tục làm việc trên Catalog Service để bảo đảm nó self-contained và được đóng gói thành executable JAR.

> **Server! Server ở khắp nơi!**
>
> Đến giờ tôi đã dùng các thuật ngữ *application server* và *web server*. Về sau, tôi cũng sẽ nhắc đến *Servlet container*. Chúng khác nhau thế nào?
>
> - *Web server*: Server xử lý các HTTP request đến từ client và trả lời bằng HTTP response, chẳng hạn Apache HTTPD.
> - *Servlet container*: Một component, là một phần của web server, cung cấp execution context cho các ứng dụng web dùng Java Servlet API (như ứng dụng Spring MVC). Tomcat (Catalina) là một ví dụ.
> - *Application server*: Server cung cấp một môi trường thực thi đầy đủ (như Jakarta EE) cho nhiều loại ứng dụng và hỗ trợ nhiều protocol, chẳng hạn WildFly.

#### 3.2.1 Executable JAR và embedded server

Một trong những khác biệt giữa cách tiếp cận truyền thống và cloud native là cách bạn đóng gói và deploy ứng dụng. Theo truyền thống, ta từng có application server hoặc web server độc lập. Chúng tốn kém để thiết lập và bảo trì trong production, nên được dùng để deploy nhiều ứng dụng, đóng gói thành artifact EAR hoặc WAR cho hiệu quả. Kịch bản đó tạo ra coupling giữa các ứng dụng. Nếu một ứng dụng muốn thay đổi gì đó ở cấp server, thay đổi ấy phải được phối hợp với các team khác và áp dụng cho tất cả ứng dụng, hạn chế sự linh hoạt và tiến hóa của ứng dụng. Ngoài ra, việc deploy một ứng dụng phụ thuộc vào việc máy có sẵn server, làm hạn chế tính portable của ứng dụng giữa các môi trường.

Khi chuyển sang cloud native, mọi thứ khác đi. Ứng dụng cloud native nên self-contained và không phụ thuộc vào việc môi trường thực thi có sẵn server. Thay vào đó, các năng lực server cần thiết được đưa vào ngay trong ứng dụng. Spring Boot cung cấp chức năng server tích hợp sẵn, giúp bạn loại bỏ dependency bên ngoài và biến ứng dụng thành standalone. Spring Boot đi kèm một Tomcat server được cấu hình sẵn, nhưng có thể thay bằng Undertow, Jetty hoặc Netty.

Sau khi giải quyết được vấn đề dependency vào server, ta cần thay đổi cách đóng gói ứng dụng cho phù hợp. Trong hệ sinh thái JVM, ứng dụng cloud native được đóng gói thành artifact JAR. Vì self-contained, chúng có thể chạy như ứng dụng Java standalone mà không có dependency bên ngoài nào ngoài JVM. Spring Boot đủ linh hoạt để cho phép cả hai kiểu đóng gói JAR và WAR. Tuy vậy, với ứng dụng cloud native, bạn sẽ muốn dùng JAR self-contained, còn gọi là *fat-JAR* hay *uber-JAR*, vì chúng chứa chính ứng dụng, các dependency và embedded server. Hình 3.3 so sánh cách đóng gói và chạy ứng dụng web theo kiểu truyền thống và cloud native.

![Hình 3.3. Theo truyền thống, ứng dụng được đóng gói thành WAR và cần có server trong môi trường thực thi; ứng dụng cloud native được đóng gói thành JAR, self-contained và dùng embedded server](images/03-getting-started-with-cloud-native-development/fig-03.png)

*Hình 3.3. Theo truyền thống, ứng dụng được đóng gói thành WAR và cần có server trong môi trường thực thi để chạy. Ứng dụng cloud native được đóng gói thành JAR, self-contained và dùng embedded server.*

Embedded server dùng cho ứng dụng cloud native thường gồm một component web server và một execution context để ứng dụng web Java tương tác với web server. Ví dụ, Tomcat có component web server (Coyote) và execution context dựa trên Java Servlet API, thường gọi là Servlet container (Catalina). Tôi sẽ dùng *web server* và *Servlet container* thay thế cho nhau. Ngược lại, application server không được khuyến nghị cho ứng dụng cloud native.

Ở chương trước, khi sinh dự án Catalog Service, ta đã chọn kiểu đóng gói JAR. Sau đó ta chạy ứng dụng bằng Gradle task `bootRun`. Đó là cách tiện để build dự án và chạy nó như ứng dụng standalone trong lúc phát triển. Nhưng giờ khi bạn đã biết thêm về embedded server và đóng gói JAR, tôi sẽ chỉ cho bạn một cách khác.

Trước hết, hãy đóng gói ứng dụng thành file JAR. Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service (catalog-service) và chạy lệnh sau.

```bash
$ ./gradlew bootJar
```

Gradle task `bootJar` compile code và đóng gói ứng dụng thành file JAR. Theo mặc định, JAR được sinh trong thư mục build/libs. Bạn sẽ nhận được một file executable JAR tên catalog-service-0.0.1-SNAPSHOT.jar. Khi đã có artifact JAR, bạn có thể chạy nó như bất kỳ ứng dụng Java chuẩn nào.

```bash
$ java -jar build/libs/catalog-service-0.0.1-SNAPSHOT.jar
```

> **Lưu ý**
>
> Một Gradle task thiết thực khác là `build`, kết hợp công việc của hai task `bootJar` và `test`.

Vì dự án có dependency `spring-boot-starter-web`, Spring Boot tự động cấu hình một embedded Tomcat server. Nhìn vào log trong hình 3.4, bạn có thể thấy một trong những bước thực thi đầu tiên là khởi tạo một instance Tomcat server nhúng trong chính ứng dụng.

![Hình 3.4. Log khởi động của ứng dụng Catalog Service](images/03-getting-started-with-cloud-native-development/fig-04.png)

*Hình 3.4. Log khởi động của ứng dụng Catalog Service*

Ở mục tiếp theo, bạn sẽ tìm hiểu thêm cách embedded server hoạt động trong Spring Boot. Tuy nhiên, trước khi tiếp tục, bạn có thể dừng ứng dụng bằng Ctrl-C.

#### 3.2.2 Hiểu mô hình thread-per-request

Hãy xét pattern request/response thường dùng trong ứng dụng web để thiết lập tương tác đồng bộ qua HTTP. Client gửi một HTTP request đến server, server thực hiện một số tính toán rồi trả lời bằng HTTP response.

Trong các ứng dụng web chạy trong Servlet container như Tomcat, request được xử lý theo mô hình gọi là *thread-per-request*. Với mỗi request, ứng dụng dành riêng một thread chỉ để xử lý request đó; thread sẽ không được dùng cho việc gì khác cho đến khi response được trả về client. Khi việc xử lý request có các thao tác nặng như I/O, thread sẽ block cho đến khi các thao tác hoàn tất. Ví dụ, nếu cần đọc database, thread sẽ chờ đến khi dữ liệu được database trả về. Đó là lý do ta nói kiểu xử lý này là *synchronous* và *blocking*.

Tomcat được khởi tạo với một thread pool dùng để quản lý mọi HTTP request đến. Request mới sẽ được xếp hàng khi tất cả thread đang bận, chờ một thread rảnh. Nói cách khác, số thread trong Tomcat xác định giới hạn trên cho số request được hỗ trợ đồng thời. Điều này rất nên nhớ khi debug vấn đề hiệu năng. Nếu giới hạn concurrency của thread liên tục bị chạm, bạn luôn có thể tinh chỉnh cấu hình thread pool để nhận thêm workload. Với ứng dụng truyền thống, ta sẽ thêm tài nguyên tính toán cho một instance cụ thể. Với ứng dụng cloud native, ta dựa vào horizontal scaling và deploy thêm replica.

> **Lưu ý**
>
> Trong một số ứng dụng phải đáp ứng nhu cầu cao, mô hình thread-per-request có thể không lý tưởng, vì do blocking nên nó không dùng tài nguyên tính toán sẵn có một cách hiệu quả nhất. Ở Chương 8, tôi sẽ giới thiệu một phương án thay thế *asynchronous* và *non-blocking* với Spring WebFlux và Project Reactor, áp dụng paradigm lập trình reactive.

Spring MVC là library trong Spring Framework để hiện thực ứng dụng web, dù là MVC đầy đủ hay dựa trên REST. Theo cách nào thì chức năng cũng dựa trên một server như Tomcat cung cấp Servlet container tuân theo Java Servlet API. Hình 3.5 cho thấy tương tác request/response dựa trên REST diễn ra thế nào trong một ứng dụng web Spring.

![Hình 3.5. Component DispatcherServlet là điểm vào của Servlet container (Tomcat)](images/03-getting-started-with-cloud-native-development/fig-05.png)

*Hình 3.5. Component `DispatcherServlet` là điểm vào của Servlet container (Tomcat). Nó ủy quyền việc xử lý HTTP request thực sự cho một controller mà `HandlerMapping` xác định là chịu trách nhiệm cho endpoint đó.*

Component `DispatcherServlet` cung cấp một điểm vào trung tâm cho việc xử lý request. Khi client gửi một HTTP request mới đến một URL pattern cụ thể, `DispatcherServlet` hỏi component `HandlerMapping` xem controller nào chịu trách nhiệm cho endpoint đó, rồi cuối cùng ủy quyền việc xử lý request cho controller được chỉ định. Controller xử lý request, có thể bằng cách gọi một số service khác, rồi trả response về cho `DispatcherServlet`, và `DispatcherServlet` sau cùng trả lời client bằng một HTTP response.

Hãy chú ý Tomcat server được nhúng trong ứng dụng Spring Boot. Spring MVC dựa vào web server để hoàn thành chức năng của mình. Điều đó cũng đúng với bất kỳ web server nào hiện thực Servlet API, nhưng vì ta đang dùng Tomcat một cách tường minh, hãy tiếp tục khám phá vài tùy chọn cấu hình nó.

#### 3.2.3 Cấu hình embedded Tomcat

Tomcat là server mặc định được cấu hình sẵn trong mọi ứng dụng web Spring Boot. Đôi khi cấu hình mặc định là đủ, nhưng với ứng dụng trong production, nhiều khả năng bạn cần tùy chỉnh hành vi của nó để đáp ứng yêu cầu cụ thể.

> **Lưu ý**
>
> Trong ứng dụng Spring truyền thống, bạn sẽ cấu hình server như Tomcat trong các file riêng như server.xml và context.xml. Với Spring Boot, bạn có thể cấu hình embedded web server theo hai cách: qua property hoặc trong một bean `WebServerFactoryCustomizer`.

Mục này sẽ chỉ cho bạn cách cấu hình Tomcat qua property. Bạn sẽ tìm hiểu thêm về cấu hình ứng dụng ở chương sau. Hiện tại, chỉ cần biết rằng bạn có thể định nghĩa property trong file application.properties hoặc application.yml nằm trong thư mục src/main/resources của dự án. Bạn được tự do chọn định dạng: file .properties dựa trên các cặp key/value, còn file .yml dùng định dạng YAML. Trong sách này, tôi sẽ định nghĩa property bằng YAML. Spring Initializr mặc định sinh ra một file application.properties rỗng, nên nhớ đổi phần mở rộng từ .properties sang .yml trước khi tiếp tục.

Hãy cấu hình embedded server cho ứng dụng Catalog Service (catalog-service). Mọi configuration property sẽ nằm trong file application.yml.

*HTTP PORT*

Theo mặc định, embedded server lắng nghe ở port 8080. Như vậy là ổn khi bạn chỉ làm việc với một ứng dụng. Nếu bạn chạy nhiều ứng dụng Spring trong lúc phát triển, điều thường gặp với hệ thống cloud native, bạn sẽ muốn chỉ định port khác nhau cho từng ứng dụng bằng property `server.port`.

**Listing 3.1 Cấu hình port của web server**

```yaml
server:
  port: 9001
```

*CONNECTION TIMEOUT*

Property `server.tomcat.connection-timeout` định ra giới hạn thời gian Tomcat chờ giữa lúc chấp nhận kết nối TCP từ client và lúc thực sự nhận được HTTP request. Nó giúp ngăn các cuộc tấn công denial-of-service (DoS), trong đó kết nối được thiết lập, Tomcat giữ một thread để xử lý request, còn request thì không bao giờ đến. Timeout này cũng được dùng để giới hạn thời gian đọc body của HTTP request khi có body.

Giá trị mặc định là `20s` (20 giây), có lẽ là quá nhiều với một ứng dụng cloud native thông thường. Trong bối cảnh các hệ thống phân tán cao trên cloud, có lẽ ta không muốn chờ quá vài giây và chịu rủi ro cascading failure do một instance Tomcat bị treo quá lâu. Cỡ `2s` sẽ tốt hơn. Bạn cũng có thể dùng property `server.tomcat.keep-alive-timeout` để cấu hình giữ kết nối mở bao lâu trong khi chờ HTTP request mới.

**Listing 3.2 Cấu hình timeout cho Tomcat**

```yaml
server:
  port: 9001
  tomcat:
    connection-timeout: 2s
    keep-alive-timeout: 15s
```

*THREAD POOL*

Tomcat có một pool các thread xử lý request theo mô hình thread-per-request. Số thread sẵn có quyết định bao nhiêu request có thể được xử lý đồng thời. Bạn có thể cấu hình số thread xử lý request tối đa qua property `server.tomcat.threads.max`. Bạn cũng có thể định số thread tối thiểu luôn được giữ chạy (`server.tomcat.threads.min-spare`), đây cũng là số thread được tạo khi khởi động.

Xác định cấu hình tốt nhất cho thread pool là việc phức tạp, không có công thức thần kỳ để tính. Thường cần phân tích tài nguyên, monitoring và nhiều lần thử để tìm ra cấu hình phù hợp. Thread pool mặc định có thể tăng tới `200` thread và luôn có `10` worker thread đang chạy, là những giá trị khởi đầu tốt cho production. Ở môi trường local, bạn có thể muốn hạ các giá trị này để tối ưu mức tiêu thụ tài nguyên, vì nó tăng tuyến tính theo số thread.

**Listing 3.3 Cấu hình thread pool của Tomcat**

```yaml
server:
  port: 9001
  tomcat:
    connection-timeout: 2s
    keep-alive-timeout: 15s
    threads:
      max: 50
      min-spare: 5
```

Đến đây, bạn đã thấy ứng dụng cloud native với Spring Boot được đóng gói thành file JAR và dựa vào embedded server để loại bỏ các dependency thừa vào môi trường thực thi và đem lại sự linh hoạt. Bạn đã học cách mô hình thread-per-request hoạt động, làm quen với luồng xử lý request của Tomcat và Spring MVC, và cấu hình Tomcat. Ở mục tiếp theo, ta sẽ chuyển sang business logic của Catalog Service và việc hiện thực REST API với Spring MVC.

### 3.3 Xây dựng ứng dụng RESTful với Spring MVC

Nếu bạn đang xây dựng ứng dụng cloud native, nhiều khả năng bạn đang làm việc trên một hệ thống phân tán gồm nhiều service, như microservices, tương tác với nhau để hoàn thành chức năng tổng thể của sản phẩm. Ứng dụng của bạn có thể được một service do team khác trong tổ chức phát triển sử dụng, hoặc bạn có thể đang cung cấp chức năng của nó cho bên thứ ba. Dù thế nào, có một yếu tố thiết yếu trong mọi giao tiếp giữa các service: API.

Phương pháp luận 15-Factor cổ vũ pattern *API first*. Nó khuyến khích bạn xác lập interface của service trước và làm implementation sau. API là một contract công khai giữa ứng dụng của bạn và các consumer, và định nghĩa nó ngay từ đầu là vì lợi ích của chính bạn.

Giả sử bạn thống nhất một contract và định nghĩa API trước. Khi đó, các team khác có thể bắt đầu làm giải pháp của họ và phát triển dựa trên API của bạn để hiện thực việc tích hợp với ứng dụng của bạn. Nếu bạn không phát triển API trước, sẽ có nút thắt cổ chai, và các team khác phải chờ đến khi bạn làm xong ứng dụng. Bàn về API ngay từ đầu cũng tạo điều kiện cho các cuộc thảo luận hữu ích với stakeholder, từ đó bạn có thể làm rõ phạm vi của ứng dụng và thậm chí định nghĩa các user story cần hiện thực.

Trên cloud, bất kỳ ứng dụng nào cũng có thể là backing service cho ứng dụng khác. Tiếp nhận tư duy API first sẽ giúp bạn tiến hóa ứng dụng và điều chỉnh chúng cho các yêu cầu tương lai.

Mục này sẽ hướng dẫn bạn định nghĩa một contract cho Catalog Service dưới dạng REST API, mô hình service interface được dùng nhiều nhất cho ứng dụng cloud native. Bạn sẽ dùng Spring MVC để hiện thực REST API, validate và test nó. Tôi cũng sẽ nêu một số cân nhắc khi tiến hóa API cho các yêu cầu tương lai, một vấn đề phổ biến trong các hệ thống phân tán cao như ứng dụng cloud native.

#### 3.3.1 REST API trước, business logic sau

Thiết kế API trước giả định rằng bạn đã định nghĩa các yêu cầu, nên hãy bắt đầu từ đó. Catalog Service chịu trách nhiệm hỗ trợ các use case sau:

- Xem danh sách sách trong catalog.
- Tìm sách theo International Standard Book Number (ISBN).
- Thêm sách mới vào catalog.
- Sửa thông tin của một cuốn sách đã có.
- Xóa một cuốn sách khỏi catalog.

Nói cách khác, ta có thể nói ứng dụng nên cung cấp API để thực hiện các thao tác CRUD trên sách. Định dạng sẽ theo phong cách REST áp dụng cho HTTP. Có nhiều cách thiết kế API để đáp ứng các use case đó. Trong chương này, ta dùng cách được mô tả trong bảng 3.1.

**Bảng 3.1. Đặc tả REST API mà Catalog Service sẽ cung cấp**

| Endpoint | HTTP method | Request body | Status | Response body | Mô tả |
|---|---|---|---|---|---|
| `/books` | `GET` |  | `200` | `Book[]` | Lấy tất cả sách trong catalog. |
| `/books` | `POST` | `Book` | `201` | `Book` | Thêm sách mới vào catalog. |
|  |  |  | `422` |  | Đã tồn tại sách có cùng ISBN. |
| `/books/{isbn}` | `GET` |  | `200` | `Book` | Lấy sách có ISBN đã cho. |
|  |  |  | `404` |  | Không có sách nào có ISBN đã cho. |
| `/books/{isbn}` | `PUT` | `Book` | `200` | `Book` | Cập nhật sách có ISBN đã cho. |
|  |  |  | `201` | `Book` | Tạo sách với ISBN đã cho. |
| `/books/{isbn}` | `DELETE` |  | `204` |  | Xóa sách có ISBN đã cho. |

> **Viết tài liệu cho API**
>
> Viết tài liệu cho API là việc thiết yếu khi bạn theo cách tiếp cận API-first. Trong hệ sinh thái Spring, có hai lựa chọn chính:
>
> - Spring cung cấp dự án Spring REST Docs (https://spring.io/projects/spring-restdocs) giúp bạn viết tài liệu cho REST API thông qua test-driven development (TDD), cho ra tài liệu chất lượng cao và dễ bảo trì. Tài liệu tạo ra hướng đến con người, dựa trên các định dạng như Asciidoc hay Markdown. Nếu muốn có cả dạng biểu diễn OpenAPI, bạn có thể xem dự án restdocs-api-spec do cộng đồng phát triển để thêm hỗ trợ OpenAPI cho Spring REST Docs (https://github.com/ePages-de/restdocs-api-spec).
> - Dự án springdoc-openapi do cộng đồng phát triển giúp tự động hóa việc sinh tài liệu API theo định dạng OpenAPI 3 ([springdoc.org](https://springdoc.org/)).

Contract được xác lập qua REST API, vậy hãy chuyển sang xem business logic. Giải pháp xoay quanh ba khái niệm:

- *Entity*: Một entity đại diện cho danh từ trong một domain, chẳng hạn “sách”.
- *Service*: Một service định nghĩa các use case cho domain. Ví dụ, “thêm một cuốn sách vào catalog”.
- *Repository*: Repository là một abstraction cho phép domain layer truy cập dữ liệu độc lập với nguồn của dữ liệu.

Hãy bắt đầu với domain entity.

*ĐỊNH NGHĨA DOMAIN ENTITY*

REST API định nghĩa trong bảng 3.1 phải cho phép thao tác trên sách. Đó là *domain entity*. Trong dự án Catalog Service, tạo package mới `com.polarbookshop.catalogservice.domain` cho business logic, và tạo một Java record `Book` để biểu diễn domain entity.

```java
package com.polarbookshop.catalogservice.domain;

public record Book (  ❶
  String isbn,  ❷
  String title,
  String author,
  Double price
){}
```

❶ Domain model được hiện thực thành record, một object immutable.

❷ Định danh duy nhất một cuốn sách

*HIỆN THỰC CÁC USE CASE*

Các use case mà yêu cầu ứng dụng liệt kê có thể được hiện thực trong một class `@Service`. Trong package `com.polarbookshop.catalogservice.domain`, tạo class `BookService` như trong listing sau. Service này dựa vào một số class mà bạn sẽ tạo ngay sau đây.

**Listing 3.5 Hiện thực các use case cho ứng dụng**

```java
package com.polarbookshop.catalogservice.domain;

import org.springframework.stereotype.Service;

@Service  ❶
public class BookService {
  private final BookRepository bookRepository;

  public BookService(BookRepository bookRepository) {
    this.bookRepository = bookRepository;  ❷
  }

  public Iterable<Book> viewBookList() {
    return bookRepository.findAll();
  }

  public Book viewBookDetails(String isbn) {
    return bookRepository.findByIsbn(isbn)  ❸
      .orElseThrow(() -> new BookNotFoundException(isbn));
  }

  public Book addBookToCatalog(Book book) {
    if (bookRepository.existsByIsbn(book.isbn())) {  ❹
     throw new BookAlreadyExistsException(book.isbn());
    }
    return bookRepository.save(book);
  }

  public void removeBookFromCatalog(String isbn) {
    bookRepository.deleteByIsbn(isbn);
  }

  public Book editBookDetails(String isbn, Book book) {
    return bookRepository.findByIsbn(isbn)
      .map(existingBook -> {
        var bookToUpdate = new Book(  ❺
          existingBook.isbn(),
          book.title(),
          book.author(),
          book.price());
        return bookRepository.save(bookToUpdate);
      })
      .orElseGet(() -> addBookToCatalog(book));  ❻
  }
}
```

❶ Stereotype annotation đánh dấu một class là service do Spring quản lý

❷ BookRepository được cung cấp qua constructor autowiring.

❸ Khi cố xem một cuốn sách không tồn tại, một exception chuyên biệt được ném ra.

❹ Khi thêm cùng một cuốn sách vào catalog nhiều lần, một exception chuyên biệt được ném ra.

❺ Khi sửa sách, mọi trường của Book đều có thể được cập nhật trừ mã ISBN, vì đó là định danh của entity.

❻ Khi thay đổi thông tin của một cuốn sách chưa có trong catalog, tạo một cuốn sách mới.

> **Lưu ý**
>
> Spring Framework cung cấp hai kiểu dependency injection: *dựa trên constructor* và *dựa trên setter*. Ta sẽ dùng dependency injection dựa trên constructor trong mọi code production, đúng như team Spring khuyến nghị, vì nó bảo đảm các dependency bắt buộc luôn được trả về ở trạng thái khởi tạo đầy đủ và không bao giờ `null`. Hơn nữa, nó khuyến khích xây dựng object immutable và cải thiện khả năng test của chúng. Để biết thêm, xem tài liệu Spring Framework (https://spring.io/projects/spring-framework).

*DÙNG REPOSITORY ABSTRACTION ĐỂ TRUY CẬP DỮ LIỆU*

Class `BookService` dựa vào một object `BookRepository` để lấy và lưu sách. Domain layer không nên biết dữ liệu được lưu bền thế nào, nên `BookRepository` phải là một interface để tách abstraction khỏi implementation thực tế. Tạo interface `BookRepository` trong package `com.polarbookshop.catalogservice.domain` để định nghĩa abstraction cho việc truy cập dữ liệu sách.

**Listing 3.6 Abstraction mà domain layer dùng để truy cập dữ liệu**

```java
package com.polarbookshop.catalogservice.domain;

import java.util.Optional;

public interface BookRepository {
  Iterable<Book> findAll();
  Optional<Book> findByIsbn(String isbn);
  boolean existsByIsbn(String isbn);
  Book save(Book book);
  void deleteByIsbn(String isbn);
}
```

Trong khi repository interface thuộc về domain, implementation của nó là một phần của persistence layer. Ta sẽ thêm một persistence layer dùng relational database ở Chương 5. Hiện tại, chỉ cần thêm một map in-memory đơn giản để lấy và lưu sách. Bạn có thể định nghĩa implementation trong class `InMemoryBookRepository`, nằm trong package mới `com.polarbookshop.catalogservice.persistence`.

**Listing 3.7 Implementation in-memory của interface BookRepository**

```java
package com.polarbookshop.catalogservice.persistence;

import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import com.polarbookshop.catalogservice.domain.Book;
import com.polarbookshop.catalogservice.domain.BookRepository;
import org.springframework.stereotype.Repository;

@Repository  ❶
public class InMemoryBookRepository implements BookRepository {
  private static final Map<String, Book> books =  ❷
    new ConcurrentHashMap<>();

  @Override
  public Iterable<Book> findAll() {
    return books.values();
  }

  @Override
  public Optional<Book> findByIsbn(String isbn) {
    return existsByIsbn(isbn) ? Optional.of(books.get(isbn)) :
      Optional.empty();
  }

  @Override
  public boolean existsByIsbn(String isbn) {
    return books.get(isbn) != null;
  }

  @Override
  public Book save(Book book) {
    books.put(book.isbn(), book);
    return book;
  }

  @Override
  public void deleteByIsbn(String isbn) {
    books.remove(isbn);
  }
}
```

❶ Stereotype annotation đánh dấu một class là repository do Spring quản lý

❷ Map in-memory để lưu sách cho mục đích testing

*DÙNG EXCEPTION ĐỂ BÁO LỖI TRONG DOMAIN*

Hãy hoàn thiện business logic cho Catalog Service bằng cách hiện thực hai exception đã dùng trong listing 3.5.

`BookAlreadyExistsException` là một runtime exception được ném khi ta cố thêm vào catalog một cuốn sách đã có. Nó ngăn các mục trùng lặp trong catalog.

**Listing 3.8 Exception được ném khi thêm một cuốn sách đã tồn tại**

```java
package com.polarbookshop.catalogservice.domain;

public class BookAlreadyExistsException extends RuntimeException {
  public BookAlreadyExistsException(String isbn) {
    super("A book with ISBN " + isbn + " already exists.");
  }
}
```

`BookNotFoundException` là một runtime exception được ném khi ta cố lấy một cuốn sách không có trong catalog.

**Listing 3.9 Exception được ném khi không tìm thấy sách**

```java
package com.polarbookshop.catalogservice.domain;

public class BookNotFoundException extends RuntimeException {
  public BookNotFoundException(String isbn) {
    super("The book with ISBN " + isbn + " was not found.");
  }
}
```

Vậy là xong business logic cho Catalog Service. Nó khá đơn giản, nhưng khuyến nghị là đừng để nó bị ảnh hưởng bởi cách dữ liệu được lưu bền hay trao đổi với client. Business logic nên độc lập với mọi thứ khác, kể cả API. Nếu quan tâm đến chủ đề này, tôi gợi ý bạn tìm hiểu các khái niệm *domain-driven design* và *hexagonal architecture*.

#### 3.3.2 Hiện thực REST API với Spring MVC

Sau khi hiện thực business logic, ta có thể cung cấp các use case qua REST API. Spring MVC cung cấp các class `@RestController` để định nghĩa những method xử lý các HTTP request đến theo HTTP method và resource endpoint cụ thể.

Như bạn đã thấy ở mục trước, component `DispatcherServlet` sẽ gọi đúng controller cho mỗi request. Hình 3.6 cho thấy kịch bản client gửi một HTTP request `GET` để xem chi tiết một cuốn sách cụ thể.

![Hình 3.6. Luồng xử lý một HTTP request GET đến endpoint /books/isbn](images/03-getting-started-with-cloud-native-development/fig-06.png)

*Hình 3.6. Luồng xử lý một HTTP request `GET` đến endpoint `/books/<isbn>`*

Ta muốn hiện thực một method handler cho mỗi use case đã định nghĩa trong yêu cầu ứng dụng, vì ta muốn cung cấp tất cả chúng cho client. Tạo một package cho web layer (`com.polarbookshop.catalogservice.web`) và thêm class `BookController` chịu trách nhiệm xử lý các HTTP request gửi đến base endpoint `/books`.

**Listing 3.10 Định nghĩa handler cho các REST endpoint**

```java
package com.polarbookshop.catalogservice.web;

import com.polarbookshop.catalogservice.domain.Book;
import com.polarbookshop.catalogservice.domain.BookService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController  ❶
@RequestMapping("books")  ❷
public class BookController {
  private final BookService bookService;

  public BookController(BookService bookService) {
    this.bookService = bookService;
  }

  @GetMapping  ❸
  public Iterable<Book> get() {
    return bookService.viewBookList();
  }

  @GetMapping("{isbn}")  ❹
  public Book getByIsbn(@PathVariable String isbn) {  ❺
    return bookService.viewBookDetails(isbn);
  }

  @PostMapping  ❻
  @ResponseStatus(HttpStatus.CREATED)  ❼
  public Book post(@RequestBody Book book) {  ❽
    return bookService.addBookToCatalog(book);
  }

  @DeleteMapping("{isbn}")  ❾
  @ResponseStatus(HttpStatus.NO_CONTENT)  ❿
  public void delete(@PathVariable String isbn) {
    bookService.removeBookFromCatalog(isbn);
  }

  @PutMapping("{isbn}")  ⓫
  public Book put(@PathVariable String isbn, @RequestBody Book book) {
    return bookService.editBookDetails(isbn, book);
  }
}
```

❶ Stereotype annotation đánh dấu class là một Spring component và là nguồn handler cho các REST endpoint

❷ Xác định URI ánh xạ đường dẫn gốc mà class cung cấp handler ("/books")

❸ Ánh xạ HTTP GET request đến method handler cụ thể

❹ Một URI template variable được nối vào URI ánh xạ đường dẫn gốc ("/books/{isbn}")

❺ @PathVariable bind một tham số method với một URI template variable ({isbn}).

❻ Ánh xạ HTTP POST request đến method handler cụ thể

❼ Trả về status 201 nếu sách được tạo thành công

❽ @RequestBody bind một tham số method với body của web request.

❾ Ánh xạ HTTP DELETE request đến method handler cụ thể

❿ Trả về status 204 nếu sách được xóa thành công

⓫ Ánh xạ HTTP PUT request đến method handler cụ thể

Hãy chạy ứng dụng (`./gradlew bootRun`). Khi kiểm tra các tương tác HTTP với ứng dụng, bạn có thể dùng công cụ dòng lệnh như `curl` hoặc phần mềm có giao diện đồ họa như Insomnia. Tôi sẽ dùng một công cụ dòng lệnh tiện lợi tên HTTPie ([https://httpie.org](https://httpie.org/)). Bạn có thể xem cách cài đặt ở mục A.4 của phụ lục A.

Mở cửa sổ Terminal và thực hiện một HTTP request `POST` để thêm một cuốn sách vào catalog:

```bash
$ http POST :9001/books author="Lyra Silverstar" \
    title="Northern Lights" isbn="1234567891" price=9.90
```

Kết quả phải là một HTTP response với mã `201`, nghĩa là sách đã được tạo thành công. Hãy kiểm tra lại bằng cách gửi một HTTP request `GET` để lấy cuốn sách theo mã ISBN đã dùng khi tạo.

```text
$ http :9001/books/1234567891

HTTP/1.1 200
Content-Type: application/json

{
  "author": "Lyra Silverstar",
  "isbn": "1234567891",
  "price": 9.9,
  "title": "Northern Lights"
}
```

Khi thử ứng dụng xong, dừng nó bằng Ctrl-C.

> **Về content negotiation**
>
> Mọi method handler trong `BookController` đều làm việc với các Java object `Book`. Vậy mà khi thực hiện request, bạn lại nhận về một JSON object. Sao có thể như vậy?
>
> Spring MVC dựa vào một bean `HttpMessageConverter` để chuyển object trả về thành một dạng biểu diễn cụ thể mà client hỗ trợ. Quyết định về content type được dẫn dắt bởi một quá trình gọi là *content negotiation*, trong đó client và server thống nhất một dạng biểu diễn mà cả hai đều hiểu. Client có thể báo cho server biết nó hỗ trợ những content type nào qua header `Accept` trong HTTP request.
>
> Theo mặc định, Spring Boot cấu hình một tập bean `HttpMessageConverter` để trả object biểu diễn dưới dạng JSON, còn công cụ HTTPie được cấu hình mặc định là chấp nhận mọi content type. Kết quả là cả client lẫn server đều hỗ trợ content type JSON, nên chúng thống nhất dùng nó để giao tiếp.

Ứng dụng ta đã hiện thực đến giờ vẫn chưa hoàn chỉnh. Ví dụ, không có gì ngăn bạn gửi một cuốn sách mới với ISBN sai định dạng hoặc không có tên sách. Ta cần validate dữ liệu đầu vào.

#### 3.3.3 Validate dữ liệu và xử lý lỗi

Theo quy tắc chung, trước khi lưu bất kỳ dữ liệu nào, bạn nên luôn validate nội dung, cả vì tính nhất quán dữ liệu lẫn vì bảo mật. Một cuốn sách không có tên sẽ vô dụng trong ứng dụng của chúng ta, và có lẽ còn khiến nó lỗi.

Với class `Book`, ta có thể nghĩ đến việc dùng các ràng buộc validation sau:

- ISBN phải được định nghĩa và đúng định dạng (ISBN-10 hoặc ISBN-13).
- Tên sách phải được định nghĩa.
- Tác giả phải được định nghĩa.
- Giá phải được định nghĩa và lớn hơn 0.

Java Bean Validation là một specification phổ biến để biểu diễn ràng buộc và quy tắc validation trên Java object bằng annotation. Spring Boot cung cấp một starter dependency tiện lợi chứa Java Bean Validation API và implementation của nó. Thêm dependency mới vào file build.gradle của dự án Catalog Service. Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 3.11 Thêm dependency cho Spring Boot Validation**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-validation'
}
```

Giờ bạn có thể dùng Java Bean Validation API để định nghĩa các ràng buộc validation dưới dạng annotation ngay trên các trường của record `Book`.

**Listing 3.12 Ràng buộc validation định nghĩa cho từng trường**

```java
package com.polarbookshop.catalogservice.domain;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Positive;

public record Book (

  @NotBlank(message = "The book ISBN must be defined.")
  @Pattern(  ❶
    regexp = "^([0-9]{10}|[0-9]{13})$",
    message = "The ISBN format must be valid."
  )
  String isbn,

  @NotBlank(  ❷
    message = "The book title must be defined."
  )
  String title,

  @NotBlank(message = "The book author must be defined.")
  String author,

  @NotNull(message = "The book price must be defined.")
  @Positive(  ❸
    message = "The book price must be greater than zero."
  )
  Double price
){}
```

❶ Phần tử được annotate phải khớp regular expression đã chỉ định (định dạng ISBN chuẩn).

❷ Phần tử được annotate không được null và phải chứa ít nhất một ký tự không phải khoảng trắng.

❸ Phần tử được annotate không được null và phải lớn hơn 0.

> **Lưu ý**
>
> Sách được định danh duy nhất bằng ISBN (International Standard Book Number). ISBN trước đây gồm 10 chữ số, nhưng nay gồm 13 chữ số. Để đơn giản, ta chỉ kiểm tra độ dài và việc mọi ký tự đều là chữ số bằng một regular expression.

Các annotation của Java Bean Validation API định nghĩa ràng buộc, nhưng chúng chưa được thực thi. Ta có thể yêu cầu Spring validate object `Book` trong class `BookController` bằng cách dùng annotation `@Valid` mỗi khi một `@RequestBody` được khai báo làm tham số method. Nhờ vậy, mỗi khi tạo hoặc cập nhật sách, Spring sẽ chạy validation và ném lỗi nếu có ràng buộc bị vi phạm. Ta có thể cập nhật các method `post()` và `put()` trong class `BookController` như sau.

**Listing 3.13 Validate sách được truyền trong request body**

```java
...
@PostMapping
@ResponseStatus(HttpStatus.CREATED)
public Book post(@Valid @RequestBody Book book) {
  return bookService.addBookToCatalog(book);
}
@PutMapping("{isbn}")
public Book put(@PathVariable String isbn, @Valid @RequestBody Book book) {
  return bookService.editBookDetails(isbn, book);
}
...
```

Spring cho phép bạn xử lý thông báo lỗi theo nhiều cách. Khi xây dựng API, nên cân nhắc nó có thể ném ra những loại lỗi nào, vì chúng quan trọng chẳng kém dữ liệu domain. Với REST API, bạn cần bảo đảm HTTP response dùng status code phù hợp nhất với mục đích và kèm một thông báo có ý nghĩa để giúp client xác định vấn đề.

Khi các ràng buộc validation vừa định nghĩa không được thỏa mãn, một `MethodArgumentNotValidException` được ném ra. Còn nếu ta cố lấy một cuốn sách không tồn tại thì sao? Business logic ta hiện thực trước đó ném ra các exception chuyên biệt (`BookAlreadyExistsException` và `BookNotFoundException`). Tất cả exception đó cần được xử lý trong ngữ cảnh REST API để trả về các mã lỗi đã định nghĩa trong đặc tả ban đầu.

Để xử lý lỗi cho REST API, ta có thể dùng các exception Java chuẩn và dựa vào một class `@RestControllerAdvice` để định nghĩa phải làm gì khi một exception nào đó được ném. Đây là cách tiếp cận tập trung cho phép ta tách việc xử lý exception khỏi code ném exception. Trong package `com.polarbookshop.catalogservice.web`, tạo class `BookControllerAdvice` như sau.

**Listing 3.14 Advice class định nghĩa cách xử lý exception**

```java
package com.polarbookshop.catalogservice.web;

import java.util.HashMap;
import java.util.Map;
import com.polarbookshop.catalogservice.domain.BookAlreadyExistsException;
import com.polarbookshop.catalogservice.domain.BookNotFoundException;
import org.springframework.http.HttpStatus;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice  ❶
public class BookControllerAdvice {

  @ExceptionHandler(BookNotFoundException.class)  ❷
  @ResponseStatus(HttpStatus.NOT_FOUND)
  String bookNotFoundHandler(BookNotFoundException ex) {
    return ex.getMessage();  ❸
  }

  @ExceptionHandler(BookAlreadyExistsException.class)
  @ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)  ❹
  String bookAlreadyExistsHandler(BookAlreadyExistsException ex) {
    return ex.getMessage();
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public Map<String, String> handleValidationExceptions(
   MethodArgumentNotValidException ex  ❺
  ) {
    var errors = new HashMap<String, String>();
    ex.getBindingResult().getAllErrors().forEach(error -> {
      String fieldName = ((FieldError) error).getField();
      String errorMessage = error.getDefaultMessage();
      errors.put(fieldName, errorMessage);  ❻
    });
    return errors;
  }
}
```

❶ Đánh dấu class là exception handler tập trung

❷ Định nghĩa exception mà handler phải được thực thi

❸ Thông báo sẽ được đưa vào body của HTTP response

❹ Định nghĩa status code cho HTTP response được tạo khi exception bị ném

❺ Xử lý exception được ném khi validation của Book thất bại

❻ Thu thập các thông báo lỗi có ý nghĩa về những trường nào của Book không hợp lệ thay vì trả về thông báo rỗng

Ánh xạ trong class `@RestControllerAdvice` cho phép nhận HTTP response với status 422 (unprocessable entity) khi ta cố tạo một cuốn sách đã có trong catalog, response với status 404 (not found) khi ta cố đọc một cuốn sách không tồn tại, và response với status 400 (bad request) khi một hoặc nhiều trường trong object `Book` không hợp lệ. Mỗi response chứa một thông báo có ý nghĩa mà ta đã định nghĩa trong ràng buộc validation hoặc exception tùy chỉnh.

Build và chạy lại ứng dụng (`./gradlew bootRun`): nếu bây giờ bạn thử tạo một cuốn sách không có tên và có ISBN sai định dạng, request sẽ thất bại.

```bash
$ http POST :9001/books author="Jon Snow" title="" isbn="123ABC456Z" \
    price=9.90
```

Kết quả sẽ là một thông báo lỗi với status “400 Bad Request”, nghĩa là server không thể xử lý HTTP request vì nó không đúng. Response body chứa thông báo chi tiết về phần nào của request sai và cách sửa, đúng như ta đã định nghĩa trong listing 3.12.

```text
HTTP/1.1 400
Content-Type: application/json

{
  "isbn": "The ISBN format must be valid.",
  "title": "The book title must be defined."
}
```

Khi thử ứng dụng xong, dừng nó bằng Ctrl-C.

Vậy là xong phần hiện thực REST API cung cấp chức năng quản lý sách của Catalog Service. Tiếp theo, tôi sẽ bàn về vài khía cạnh của việc tiến hóa API để thích ứng với các yêu cầu mới.

#### 3.3.4 Tiến hóa API cho các yêu cầu tương lai

Trong hệ thống phân tán, ta cần một kế hoạch tiến hóa API để không làm hỏng chức năng của các ứng dụng khác. Đây là việc khó, vì ta muốn các ứng dụng độc lập, nhưng chúng tồn tại có lẽ là để cung cấp service cho ứng dụng khác, nên số thay đổi ta có thể thực hiện độc lập với client phần nào bị giới hạn.

Cách tốt nhất là thực hiện các thay đổi tương thích ngược (backward-compatible) cho API. Ví dụ, ta có thể thêm một trường tùy chọn vào object `Book` mà không ảnh hưởng đến các client của ứng dụng Catalog Service.

Đôi khi breaking change là cần thiết. Khi đó, bạn có thể dùng *API versioning*. Ví dụ, nếu quyết định tạo một breaking change cho REST API của ứng dụng Catalog Service, bạn có thể đưa vào một hệ thống đánh version cho các endpoint. Version có thể là một phần của chính endpoint, như `/v2/books`. Hoặc nó có thể được chỉ định dưới dạng HTTP header. Hệ thống này giúp tránh làm hỏng các client hiện có, nhưng sớm muộn họ cũng phải cập nhật interface để khớp với version API mới, nghĩa là cần có sự phối hợp.

Một cách tiếp cận khác tập trung vào việc làm cho client của REST API chịu đựng được thay đổi API tốt nhất có thể. Giải pháp là dùng khía cạnh *hypermedia* của kiến trúc REST, như Tiến sĩ Roy Fielding mô tả trong luận án tiến sĩ “Architectural Styles and the Design of Network-based Software Architectures” của ông ([www.ics.uci.edu/~fielding/pubs/dissertation/top.htm](http://www.ics.uci.edu/~fielding/pubs/dissertation/top.htm)). REST API có thể trả về object được yêu cầu kèm thông tin về việc đi *đâu* tiếp theo và các *link* để thực hiện những thao tác liên quan. Cái hay của tính năng này là link chỉ được hiển thị khi việc đi theo chúng có ý nghĩa, cung cấp thông tin về việc đi *khi nào*.

Khía cạnh hypermedia này còn được gọi là *HATEOAS* (Hypermedia as the Engine of Application State), và nó đại diện cho mức độ trưởng thành API cao nhất theo Richardson’s Maturity Model. Spring cung cấp dự án Spring HATEOAS để thêm hỗ trợ hypermedia cho REST API. Tôi sẽ không dùng nó trong sách này, nhưng khuyến khích bạn xem tài liệu trực tuyến của dự án tại https://spring.io/projects/spring-hateoas.

Những cân nhắc này khép lại phần bàn về việc xây dựng ứng dụng RESTful với Spring. Ở mục tiếp theo, bạn sẽ thấy cách viết automated test để kiểm chứng hành vi của ứng dụng.

### 3.4 Test ứng dụng RESTful với Spring

Automated test là điều tối quan trọng để tạo ra phần mềm chất lượng cao. Một trong những mục tiêu khi áp dụng cách tiếp cận cloud native là tốc độ. Không thể đi nhanh nếu code không được test tự động đầy đủ, càng không thể hiện thực một quy trình continuous delivery.

Là lập trình viên, bạn thường hiện thực một tính năng, giao nó, rồi chuyển sang tính năng mới, có thể kèm refactor code hiện có. Refactor code có rủi ro, vì bạn có thể làm hỏng một chức năng đang có. Automated test giảm rủi ro và khuyến khích refactor, vì bạn biết sẽ có test thất bại nếu bạn làm hỏng thứ gì. Bạn có lẽ cũng muốn rút ngắn vòng phản hồi để biết sớm nhất có thể mình có mắc lỗi không. Điều đó sẽ dẫn bạn đến việc thiết kế test sao cho tối đa hóa tính hữu ích và hiệu quả của chúng. Bạn không nên nhắm đến test coverage tối đa mà nên viết những test có ý nghĩa. Ví dụ, viết test cho getter và setter chuẩn là vô nghĩa.

Một thực hành thiết yếu của continuous delivery là *test-driven development* (TDD), giúp đạt mục tiêu giao phần mềm nhanh, tin cậy và an toàn. Ý tưởng là dẫn dắt việc phát triển phần mềm bằng cách viết test trước khi viết code production. Tôi khuyên bạn áp dụng TDD trong các tình huống thực tế. Tuy nhiên, nó không thật phù hợp khi dạy công nghệ và framework mới trong một cuốn sách, nên ở đây tôi sẽ không theo các nguyên tắc của nó.

Automated test khẳng định rằng tính năng mới hoạt động đúng như dự định và bạn không làm hỏng chức năng hiện có. Nghĩa là automated test đóng vai trò *regression test*. Bạn nên viết test để bảo vệ đồng nghiệp và chính mình khỏi sai sót. Test cái gì và test sâu đến đâu được quyết định bởi rủi ro gắn với đoạn code cụ thể. Viết test cũng là trải nghiệm học tập và sẽ nâng cao kỹ năng của bạn, nhất là khi bạn mới bắt đầu hành trình phát triển phần mềm.

Một cách phân loại test phần mềm được định nghĩa bởi mô hình Agile Testing Quadrants, do Brian Marick giới thiệu đầu tiên, sau đó được Lisa Crispin và Janet Gregory mô tả và mở rộng trong các cuốn *Agile Testing* (Addison-Wesley Professional, 2008), *More Agile Testing* (Addison-Wesley Professional, 2014) và *Agile Testing Condensed* (Library and Archives Canada, 2019). Mô hình của họ cũng được Jez Humble và Dave Farley đón nhận trong *Continuous Delivery* (Addison-Wesley Professional, 2010). Các góc phần tư phân loại test phần mềm dựa trên việc chúng hướng về công nghệ hay nghiệp vụ, và chúng hỗ trợ team phát triển hay được dùng để đánh giá sản phẩm. Hình 3.7 cho thấy một số ví dụ về các loại testing mà tôi sẽ nhắc đến xuyên suốt sách, dựa trên mô hình trình bày trong *Agile Testing Condensed*.

![Hình 3.7. Mô hình Agile Testing Quadrants hữu ích khi lập chiến lược testing phần mềm](images/03-getting-started-with-cloud-native-development/fig-07.png)

*Hình 3.7. Mô hình Agile Testing Quadrants hữu ích khi lập chiến lược testing phần mềm.*

Theo các thực hành continuous delivery, ta nên nhắm đến test tự động hoàn toàn ở ba trong bốn góc phần tư, như hình 3.7. Xuyên suốt sách, ta chủ yếu tập trung vào góc dưới bên trái. Trong mục này, ta làm việc với unit test và integration test (đôi khi gọi là *component test*). Ta viết *unit test* để kiểm chứng hành vi của từng component ứng dụng một cách cô lập, còn *integration test* khẳng định sự hoạt động tổng thể của các phần khác nhau trong ứng dụng khi tương tác với nhau.

Trong dự án Gradle hoặc Maven, các test class thường được đặt trong thư mục src/test/java. Trong Spring, unit test không bắt buộc phải load Spring application context và không dựa vào library Spring nào. Ngược lại, integration test cần một Spring application context để chạy. Mục này sẽ chỉ cho bạn cách test một ứng dụng RESTful như Catalog Service bằng unit test và integration test.

#### 3.4.1 Unit test với JUnit 5

Unit test không biết gì về Spring và không dựa vào library Spring nào. Chúng nhằm test hành vi của từng component như những đơn vị cô lập. Mọi dependency ở ranh giới của đơn vị đều được mock để test được che chắn khỏi các component bên ngoài.

Viết unit test cho ứng dụng Spring không khác gì viết cho bất kỳ ứng dụng Java nào, nên tôi sẽ không đi vào chi tiết. Theo mặc định, mọi dự án Spring tạo từ Spring Initializr đều chứa dependency `spring-boot-starter-test`, đưa vào dự án các library testing như JUnit 5, Mockito và AssertJ. Vậy là ta đã sẵn sàng để viết unit test.

Business logic của ứng dụng thường là vùng hợp lý để phủ bằng unit test. Trong ứng dụng Catalog Service, một ứng viên tốt cho unit test có thể là logic validation của class `Book`. Các ràng buộc validation được định nghĩa bằng annotation của Java Validation API, và ta quan tâm đến việc test rằng chúng được áp dụng đúng cho class `Book`. Ta có thể kiểm tra điều đó trong một class mới `BookValidationTests`, như trong listing sau.

**Listing 3.15 Unit test kiểm chứng các ràng buộc validation của sách**

```java
package com.polarbookshop.catalogservice.domain;

import java.util.Set;
import javax.validation.ConstraintViolation;
import javax.validation.Validation;
import javax.validation.Validator;
import javax.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class BookValidationTests {
  private static Validator validator;

  @BeforeAll  ❶
  static void setUp() {
    ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
    validator = factory.getValidator();
  }

  @Test  ❷
  void whenAllFieldsCorrectThenValidationSucceeds() {
    var book =  ❸
      new Book("1234567890", "Title", "Author", 9.90);
    Set<ConstraintViolation<Book>> violations = validator.validate(book);
    assertThat(violations).isEmpty();  ❹
  }

  @Test
  void whenIsbnDefinedButIncorrectThenValidationFails() {
    var book =  ❺
      new Book("a234567890", "Title", "Author", 9.90);
    Set<ConstraintViolation<Book>> violations = validator.validate(book);
    assertThat(violations).hasSize(1);
    assertThat(violations.iterator().next().getMessage())
      .isEqualTo("The ISBN format must be valid.");  ❻
  }
}
```

❶ Xác định một khối code được thực thi trước tất cả test trong class

❷ Xác định một test case

❸ Tạo một cuốn sách có ISBN hợp lệ

❹ Khẳng định không có lỗi validation nào

❺ Tạo một cuốn sách có mã ISBN không hợp lệ

❻ Khẳng định ràng buộc validation bị vi phạm là về ISBN sai

Sau đó ta có thể chạy test bằng lệnh sau:

```bash
$ ./gradlew test --tests BookValidationTests
```

#### 3.4.2 Integration test với @SpringBootTest

Integration test bao phủ các tương tác giữa các component phần mềm, và trong Spring chúng cần một application context được định nghĩa. Dependency `spring-boot-starter-test` cũng đưa vào các tiện ích test từ Spring Framework và Spring Boot.

Spring Boot cung cấp annotation mạnh mẽ `@SpringBootTest` mà bạn có thể dùng trên test class để tự động bootstrap một application context khi chạy test. Cấu hình dùng để tạo context có thể tùy chỉnh nếu cần. Nếu không, class được annotate `@SpringBootApplication` sẽ trở thành nguồn cấu hình cho component scanning và property, kể cả auto-configuration thông thường mà Spring Boot cung cấp.

Khi làm việc với ứng dụng web, bạn có thể chạy test trên môi trường web mock hoặc trên một server đang chạy. Bạn cấu hình điều đó bằng cách định giá trị cho thuộc tính `webEnvironment` mà annotation `@SpringBootTest` cung cấp, như trong bảng 3.2.

Khi dùng môi trường web mock, bạn có thể dựa vào object `MockMvc` để gửi HTTP request đến ứng dụng và kiểm tra kết quả. Với môi trường có server đang chạy, tiện ích `TestRestTemplate` cho phép bạn thực hiện các lời gọi REST đến một ứng dụng chạy trên server thật. Bằng cách xem xét HTTP response, bạn có thể kiểm chứng API hoạt động đúng như dự định.

**Bảng 3.2. Integration test của Spring Boot có thể được khởi tạo với môi trường web mock hoặc một server đang chạy.**

| Tùy chọn web environment | Mô tả |
|---|---|
| `MOCK` | Tạo web application context với mock Servlet container. Đây là tùy chọn mặc định. |
| `RANDOM_PORT` | Tạo web application context với Servlet container lắng nghe trên một port ngẫu nhiên. |
| `DEFINED_PORT` | Tạo web application context với Servlet container lắng nghe trên port được định nghĩa qua property `server.port`. |
| `NONE` | Tạo application context không có Servlet container. |

Các phiên bản gần đây của Spring Framework và Spring Boot đã mở rộng tính năng test ứng dụng web. Giờ bạn có thể dùng class `WebTestClient` để test REST API cả trên môi trường mock lẫn server đang chạy. So với `MockMvc` và `TestRestTemplate`, `WebTestClient` cung cấp API hiện đại, fluent cùng các tính năng bổ sung. Hơn nữa, bạn có thể dùng nó cho cả ứng dụng imperative (như Catalog Service) lẫn reactive, tối ưu việc học và năng suất.

Vì `WebTestClient` thuộc dự án Spring WebFlux, bạn cần thêm một dependency mới vào dự án Catalog Service (`build.gradle`). Nhớ refresh hoặc import lại các Gradle dependency sau khi thêm.

**Listing 3.16 Thêm test dependency cho Spring Reactive Web**

```groovy
dependencies {
  ...
  testImplementation 'org.springframework.boot:spring-boot-starter-webflux'
}
```

Chương 8 sẽ trình bày Spring WebFlux và ứng dụng reactive. Hiện tại ta chỉ quan tâm đến việc dùng object `WebTestClient` để test API mà Catalog Service cung cấp.

Ở chương trước bạn đã thấy Spring Initializr sinh ra một class `CatalogServiceApplicationTests` rỗng. Hãy điền integration test vào đó. Với thiết lập này, ta dùng annotation `@SpringBootTest` được cấu hình để cung cấp một Spring application context đầy đủ, gồm cả một server đang chạy cung cấp service qua một port ngẫu nhiên (vì port nào cũng được).

**Listing 3.17 Integration test cho Catalog Service**

```java
package com.polarbookshop.catalogservice;

import com.polarbookshop.catalogservice.domain.Book;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.reactive.server.WebTestClient;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(  ❶
  webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT
)
class CatalogServiceApplicationTests {

  @Autowired
  private WebTestClient webTestClient;  ❷

  @Test
  void whenPostRequestThenBookCreated() {
    var expectedBook = new Book("1231231231", "Title", "Author", 9.90);

    webTestClient
      .post()  ❸
      .uri("/books")  ❹
      .bodyValue(expectedBook)  ❺
      .exchange()  ❻
      .expectStatus().isCreated()  ❼
      .expectBody(Book.class).value(actualBook -> {
        assertThat(actualBook).isNotNull();  ❽
        assertThat(actualBook.isbn())
          .isEqualTo(expectedBook.isbn());  ❾
      });
  }
}
```

❶ Load một Spring web application context đầy đủ và một Servlet container lắng nghe trên port ngẫu nhiên

❷ Tiện ích thực hiện các lời gọi REST để test

❸ Gửi một HTTP POST request

❹ Gửi request đến endpoint "/books"

❺ Thêm sách vào request body

❻ Gửi request

❼ Kiểm tra HTTP response có status “201 Created”

❽ Kiểm tra HTTP response có body khác null

❾ Kiểm tra object được tạo đúng như mong đợi

> **Lưu ý**
>
> Có thể bạn thắc mắc sao tôi không dùng dependency injection dựa trên constructor trong listing 3.17, khi mà trước đó tôi đã nói đó là lựa chọn được khuyến nghị. Dùng dependency injection dựa trên field trong code production đã bị coi là lỗi thời và rất không được khuyến khích, nhưng autowire dependency trong test class thì vẫn chấp nhận được. Trong mọi tình huống khác, tôi khuyên bạn bám theo dependency injection dựa trên constructor vì những lý do đã giải thích trước đó. Để biết thêm, bạn có thể xem tài liệu chính thức của Spring Framework (https://spring.io/projects/spring-framework).

Sau đó bạn có thể chạy test bằng lệnh sau:

```bash
$ ./gradlew test --tests CatalogServiceApplicationTests
```

Tùy kích thước ứng dụng, việc load một application context đầy đủ kèm auto-configuration cho mọi integration test có thể là quá mức. Spring Boot có một tính năng tiện lợi (bật mặc định) là cache context, để nó được dùng lại trong mọi test class được annotate `@SpringBootTest` với cùng cấu hình. Đôi khi như vậy vẫn chưa đủ.

Thời gian chạy test là điều quan trọng, nên Spring Boot được trang bị đầy đủ để chạy integration test bằng cách chỉ load những phần cần thiết của ứng dụng. Hãy xem nó hoạt động thế nào.

#### 3.4.3 Test REST controller với @WebMvcTest

Một số integration test có thể không cần application context khởi tạo đầy đủ. Ví dụ, không cần load các web component khi bạn test data persistence layer. Nếu bạn test web component, bạn không cần load data persistence layer.

Spring Boot cho phép bạn dùng context chỉ được khởi tạo với một nhóm con component (bean), nhắm đến một application slice cụ thể. *Slice test* không dùng annotation `@SpringBootTest` mà dùng một trong một bộ annotation dành riêng cho từng phần của ứng dụng: Web MVC, Web Flux, REST client, JDBC, JPA, Mongo, Redis, JSON và các loại khác. Mỗi annotation đó khởi tạo một application context, lọc bỏ tất cả bean nằm ngoài slice.

Ta có thể test rằng các Spring MVC controller hoạt động đúng như dự định bằng annotation `@WebMvcTest`, annotation này load một Spring application context trong môi trường web mock (không có server đang chạy), cấu hình hạ tầng Spring MVC và chỉ đưa vào các bean mà MVC layer dùng, như `@RestController` và `@RestControllerAdvice`. Cũng nên giới hạn context ở những bean mà controller cụ thể đang test sử dụng. Ta làm được điều đó bằng cách cung cấp class controller làm đối số cho annotation `@WebMvcTest` trong một class mới `BookControllerMvcTests`.

**Listing 3.18 Integration test cho web MVC slice**

```java
package com.polarbookshop.catalogservice.web;

import com.polarbookshop.catalogservice.domain.BookNotFoundException;
import com.polarbookshop.catalogservice.domain.BookService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BookController.class)  ❶
class BookControllerMvcTests {

  @Autowired
  private MockMvc mockMvc;  ❷

  @MockBean  ❸
  private BookService bookService;

  @Test
  void whenGetBookNotExistingThenShouldReturn404() throws Exception {
    String isbn = "73737313940";
    given(bookService.viewBookDetails(isbn))
      .willThrow(BookNotFoundException.class);  ❹
    mockMvc
      .perform(get("/books/" + isbn))  ❺
      .andExpect(status().isNotFound());  ❻
  }
}
```

❶ Xác định một test class tập trung vào các component Spring MVC, nhắm tường minh vào BookController

❷ Class tiện ích để test web layer trong môi trường mock

❸ Thêm một mock của BookService vào Spring application context

❹ Định nghĩa hành vi mong đợi cho mock bean BookService

❺ MockMvc được dùng để thực hiện một HTTP GET request và kiểm tra kết quả.

❻ Mong đợi response có status “404 Not Found”

> **Cảnh báo**
>
> Nếu dùng IntelliJ IDEA, bạn có thể gặp cảnh báo rằng không autowire được `MockMvc`. Đừng lo. Đó là false positive. Bạn có thể loại cảnh báo bằng cách annotate field với `@SuppressWarnings("SpringJavaInjectionPointsAutowiringInspection")`.

Sau đó bạn có thể chạy test bằng lệnh sau:

```bash
$ ./gradlew test --tests BookControllerMvcTests
```

`MockMvc` là class tiện ích cho phép bạn test web endpoint mà không cần load server như Tomcat. Test như vậy đương nhiên nhẹ hơn test ta viết ở mục trước, nơi cần một embedded server để chạy test.

Slice test chạy trên một application context chỉ chứa những phần cấu hình mà application slice đó yêu cầu. Với các bean cộng tác nằm ngoài slice, như class `BookService`, ta dùng mock.

Mock được tạo bằng annotation `@MockBean` khác với mock thông thường (ví dụ mock tạo bằng Mockito), vì không chỉ class được mock mà mock còn được đưa vào application context. Mỗi khi context được yêu cầu autowire bean đó, nó tự động inject mock thay vì implementation thực.

#### 3.4.4 Test JSON serialization với @JsonTest

Các object `Book` mà method trong `BookController` trả về được chuyển thành JSON object. Theo mặc định, Spring Boot tự động cấu hình library Jackson để chuyển Java object thành JSON (*serialization*) và ngược lại (*deserialization*).

Dùng annotation `@JsonTest`, bạn có thể test JSON serialization và deserialization cho các domain object. `@JsonTest` load một Spring application context và auto-configure các JSON mapper cho library đang dùng (mặc định là Jackson). Ngoài ra, nó cấu hình tiện ích `JacksonTester`, bạn có thể dùng để kiểm tra ánh xạ JSON hoạt động đúng như mong đợi, dựa trên các library JsonPath và JSONAssert.

> **Lưu ý**
>
> JsonPath cung cấp các expression để bạn duyệt một JSON object và trích dữ liệu từ đó. Ví dụ, nếu muốn lấy trường `isbn` từ dạng JSON của object `Book`, tôi có thể dùng JsonPath expression sau: `@.isbn`. Để biết thêm về library JsonPath, bạn có thể xem tài liệu dự án: https://github.com/json-path/JsonPath.

Listing sau cho thấy ví dụ cả test serialization lẫn deserialization được hiện thực trong class mới `BookJsonTests`.

**Listing 3.19 Integration test cho JSON slice**

```java
package com.polarbookshop.catalogservice.web;

import com.polarbookshop.catalogservice.domain.Book;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.json.JsonTest;
import org.springframework.boot.test.json.JacksonTester;
import static org.assertj.core.api.Assertions.assertThat;

@JsonTest  ❶
class BookJsonTests {

  @Autowired
  private JacksonTester<Book> json;  ❷

  @Test
  void testSerialize() throws Exception {
    var book = new Book("1234567890", "Title", "Author", 9.90);
    var jsonContent = json.write(book);  ❸
    assertThat(jsonContent).extractingJsonPathStringValue("@.isbn")
      .isEqualTo(book.isbn());
    assertThat(jsonContent).extractingJsonPathStringValue("@.title")
      .isEqualTo(book.title());
    assertThat(jsonContent).extractingJsonPathStringValue("@.author")
      .isEqualTo(book.author());
    assertThat(jsonContent).extractingJsonPathNumberValue("@.price")
      .isEqualTo(book.price());
  }

  @Test
  void testDeserialize() throws Exception {
    var content = """  ❹
      {
        "isbn": "1234567890",
        "title": "Title",
        "author": "Author",
        "price": 9.90
      }
      """;
    assertThat(json.parse(content))  ❺
      .usingRecursiveComparison()
      .isEqualTo(new Book("1234567890", "Title", "Author", 9.90));
  }
}
```

❶ Xác định một test class tập trung vào JSON serialization

❷ Class tiện ích để assert JSON serialization và deserialization

❸ Kiểm tra việc chuyển từ Java sang JSON, dùng định dạng JsonPath để duyệt JSON object

❹ Định nghĩa một JSON object bằng tính năng text block của Java

❺ Kiểm tra việc chuyển từ JSON sang Java

> **Cảnh báo**
>
> Nếu dùng IntelliJ IDEA, bạn có thể gặp cảnh báo rằng không autowire được `JacksonTester`. Đừng lo. Đó là false positive. Bạn có thể loại cảnh báo bằng cách annotate field với `@SuppressWarnings("SpringJavaInjectionPointsAutowiringInspection")`.

Bạn có thể chạy test bằng lệnh sau:

```bash
$ ./gradlew test --tests BookJsonTests
```

Trong code repository đi kèm sách, bạn có thể tìm thêm ví dụ về unit test và integration test cho dự án Catalog Service.

Sau khi tự động hóa test cho ứng dụng, đã đến lúc tự động hóa việc chạy chúng mỗi khi một tính năng mới hoặc bản sửa lỗi được giao. Mục sau sẽ giới thiệu pattern then chốt của continuous delivery: deployment pipeline.

### 3.5 Deployment pipeline: Build và test

Continuous delivery là cách tiếp cận toàn diện để giao phần mềm chất lượng cao một cách nhanh, tin cậy và an toàn, như tôi đã giải thích ở Chương 1. Pattern chính để áp dụng cách tiếp cận này là deployment pipeline, đi từ code commit đến phần mềm sẵn sàng release. Nó nên được tự động hóa nhiều nhất có thể, và nên là con đường duy nhất đến production.

Dựa trên các khái niệm mà Jez Humble và Dave Farley mô tả trong cuốn *Continuous Delivery* (Addison-Wesley Professional, 2010) và Dave Farley mô tả trong cuốn *Continuous Delivery Pipelines* (2021), ta có thể xác định vài stage then chốt trong một deployment pipeline:

- *Commit stage*: Sau khi lập trình viên commit code mới vào mainline, stage này đi qua build, unit test, integration test, static code analysis và đóng gói. Cuối stage này, một artifact ứng dụng chạy được sẽ được publish lên artifact repository. Đó là một *release candidate*. Ví dụ, nó có thể là artifact JAR được publish lên Maven repository hoặc container image được publish lên container registry. Stage này hỗ trợ thực hành continuous integration. Nó phải nhanh, có thể dưới năm phút, để cung cấp cho lập trình viên phản hồi nhanh về thay đổi của họ và cho phép họ chuyển sang việc tiếp theo.
- *Acceptance stage*: Việc publish một release candidate mới lên artifact repository sẽ kích hoạt stage này, gồm deploy ứng dụng vào các môi trường giống production và chạy thêm test để tăng mức tin tưởng về khả năng release của nó. Các test chạy trong acceptance stage thường chậm, nhưng ta nên cố giữ toàn bộ thời gian chạy của deployment pipeline dưới một giờ. Ví dụ về test trong stage này là functional acceptance test và non-functional acceptance test, như performance test, security test và compliance test. Nếu cần, stage này cũng có thể gồm các công việc thủ công như exploratory test và usability test. Cuối stage này, release candidate sẵn sàng được deploy lên production bất cứ lúc nào. Nếu ta vẫn chưa tự tin về nó thì stage này đang thiếu một số test.
- *Production stage*: Sau khi một release candidate đã đi qua commit stage và acceptance stage, ta đủ tự tin để deploy nó lên production. Stage này được kích hoạt thủ công hoặc tự động, tùy tổ chức có quyết định áp dụng thực hành continuous deployment hay không. Release candidate mới được deploy vào môi trường production bằng chính các deployment script đã dùng (và đã test) trong acceptance stage. Tùy chọn, có thể chạy thêm vài automated test cuối để xác nhận deployment thành công.

Mục này sẽ hướng dẫn bạn bootstrap một deployment pipeline cho Catalog Service và định nghĩa những bước đầu tiên trong commit stage. Sau đó tôi sẽ chỉ cho bạn cách tự động hóa các bước đó bằng GitHub Actions.

#### 3.5.1 Hiểu commit stage của deployment pipeline

Continuous integration là thực hành nền tảng của continuous delivery. Khi áp dụng thành công, lập trình viên làm việc theo từng bước nhỏ và commit vào mainline (branch chính) nhiều lần trong ngày. Sau mỗi lần commit code, commit stage của deployment pipeline lo việc build và test ứng dụng với các thay đổi mới.

Stage này cần nhanh, vì lập trình viên sẽ chờ đến khi nó hoàn thành thành công rồi mới chuyển sang việc tiếp theo. Đó là điểm then chốt. Nếu commit stage thất bại, lập trình viên chịu trách nhiệm phải lập tức đưa ra bản sửa hoặc revert thay đổi của mình để không để mainline ở trạng thái hỏng và cản trở mọi lập trình viên khác tích hợp code của họ.

Hãy bắt đầu thiết kế deployment pipeline cho một ứng dụng cloud native như Catalog Service. Hiện tại, ta tập trung vào vài bước đầu tiên trong commit stage (hình 3.8).

![Hình 3.8. Phần đầu của commit stage trong deployment pipeline](images/03-getting-started-with-cloud-native-development/fig-08.png)

*Hình 3.8. Phần đầu của commit stage trong deployment pipeline*

Sau khi lập trình viên push code mới vào mainline, commit stage bắt đầu bằng việc checkout mã nguồn từ repository. Điểm khởi đầu luôn là một commit vào main branch. Theo các thực hành continuous integration, ta nhắm đến làm việc theo từng bước nhỏ và tích hợp thay đổi với main branch nhiều lần trong ngày (*liên tục*).

Tiếp theo, pipeline có thể thực hiện nhiều loại static code analysis. Trong ví dụ này, ta tập trung vào vulnerability scanning. Trong dự án thực tế, có lẽ bạn muốn thêm các bước khác, chẳng hạn chạy static code analysis để phát hiện vấn đề bảo mật và kiểm tra việc tuân thủ các chuẩn code cụ thể (*code linting*).

Cuối cùng, pipeline build ứng dụng và chạy automated test. Trong commit stage, ta đưa vào các test thiên về kỹ thuật không đòi hỏi deploy toàn bộ ứng dụng. Đó là unit test và thường cả integration test. Nếu integration test chạy quá lâu, tốt hơn nên chuyển chúng sang acceptance stage để giữ commit stage nhanh.

Vulnerability scanner ta sẽ dùng trong dự án Polar Bookshop là `grype` (https://github.com/anchore/grype), một công cụ open source mạnh mẽ ngày càng được dùng nhiều trong thế giới cloud native. Ví dụ, nó là một phần của giải pháp bảo mật supply chain do VMware Tanzu Application Platform cung cấp. Bạn có thể xem hướng dẫn cài đặt ở mục A.4 của phụ lục A.

Hãy xem grype hoạt động thế nào. Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service (catalog-service) và build ứng dụng bằng `./gradlew build`. Sau đó dùng `grype` để scan codebase Java tìm lỗ hổng. Công cụ sẽ tải về danh sách các lỗ hổng đã biết (một *vulnerability database*) và scan dự án của bạn theo đó. Việc scan diễn ra cục bộ trên máy bạn, nghĩa là không file hay artifact nào của bạn bị gửi đến dịch vụ bên ngoài. Nhờ vậy nó phù hợp với các môi trường bị quản lý chặt hơn hoặc kịch bản air-gapped.

```text
$ grype .
✔ Vulnerability DB        [updated]
✔ Indexed .
✔ Cataloged packages      [35 packages]
✔ Scanned image           [0 vulnerabilities]

No vulnerabilities found
```

> **Lưu ý**
>
> Hãy nhớ rằng bảo mật không phải thuộc tính tĩnh của hệ thống. Tại thời điểm viết sách, các dependency mà Catalog Service dùng không có lỗ hổng nào đã biết, nhưng không có nghĩa điều đó đúng mãi. Bạn nên scan dự án liên tục và áp dụng security patch ngay khi chúng được phát hành, để sửa các lỗ hổng mới phát hiện.

Chương 6 và 7 sẽ trình bày các bước còn lại của commit stage. Hiện tại, hãy xem cách tự động hóa deployment pipeline bằng GitHub Actions. Đó là chủ đề của mục sau.

#### 3.5.2 Hiện thực commit stage với GitHub Actions

Khi nói đến tự động hóa deployment pipeline, bạn có rất nhiều giải pháp để chọn. Trong sách này, tôi sẽ dùng GitHub Actions (https://github.com/features/actions). Đây là giải pháp managed, cung cấp mọi tính năng dự án cần, và tiện ở chỗ đã được cấu hình sẵn cho mọi GitHub repository. Tôi giới thiệu chủ đề này sớm để bạn có thể dùng deployment pipeline để kiểm chứng các thay đổi của mình khi làm dự án xuyên suốt sách.

> **Lưu ý**
>
> Trong hệ sinh thái cloud native, Tekton ([https://tekton.dev](https://tekton.dev/)) là lựa chọn phổ biến để định nghĩa deployment pipeline và các workflow phần mềm khác. Đây là giải pháp open source, Kubernetes-native, được host tại Continuous Delivery Foundation ([https://cd.foundation](https://cd.foundation/)). Nó chạy trực tiếp trên cluster và cho phép bạn khai báo pipeline và task dưới dạng Kubernetes custom resource.

GitHub Actions là nền tảng tích hợp trong GitHub cho phép bạn tự động hóa workflow phần mềm trực tiếp từ code repository. Một *workflow* là một quy trình tự động. Ta sẽ dùng workflow để mô hình hóa commit stage của deployment pipeline. Mỗi workflow lắng nghe những *event* cụ thể kích hoạt việc chạy nó.

Workflow phải được định nghĩa trong thư mục .github/workflows ở gốc của GitHub repository, và được mô tả theo định dạng YAML mà GitHub Actions cung cấp. Trong dự án Catalog Service (catalog-service), tạo file commit-stage.yml trong thư mục mới .github/workflows. Workflow này sẽ được kích hoạt mỗi khi code mới được push lên repository.

**Listing 3.20 Định nghĩa tên và trigger của workflow**

```yaml
name: Commit Stage  ❶
on: push  ❷
```

❶ Tên của workflow

❷ Workflow được kích hoạt khi code mới được push lên repository.

Mỗi workflow được tổ chức thành các *job* chạy song song. Hiện tại, ta định nghĩa một job duy nhất gom các bước đã mô tả trong hình 3.8. Mỗi job được thực thi trên một instance *runner*, là server do GitHub cung cấp. Bạn có thể chọn giữa Ubuntu, Windows và macOS. Với Catalog Service, ta chạy mọi thứ trên runner Ubuntu do GitHub cung cấp. Ta cũng muốn chỉ rõ mỗi job nên có những *permission* nào. Job “Build and Test” cần quyền đọc Git repository và quyền ghi security event khi gửi báo cáo lỗ hổng lên GitHub.

**Listing 3.21 Cấu hình job build và test ứng dụng**

```yaml
name: Commit Stage
on: push

jobs:
  build:  ❶
    name: Build and Test  ❷
    runs-on: ubuntu-22.04  ❸
    permissions:  ❹
      contents: read  ❺
      security-events: write  ❻
```

❶ Định danh duy nhất của job

❷ Loại máy mà job sẽ chạy trên đó

❸ Tên thân thiện với con người của job

❹ Các permission cấp cho job

❺ Quyền checkout Git repository hiện tại

❻ Quyền gửi security event lên GitHub

Mỗi job gồm các *step*, được thực thi tuần tự. Một step có thể là một lệnh shell hoặc một *action*. Action là ứng dụng tùy chỉnh dùng để thực hiện các công việc phức tạp theo cách có cấu trúc và tái lập được hơn. Ví dụ, bạn có thể có action để đóng gói ứng dụng thành file chạy được, chạy test, tạo container image hoặc push image lên container registry. Tổ chức GitHub cung cấp một bộ action cơ bản, nhưng cũng có marketplace với nhiều action khác do cộng đồng phát triển.

> **Cảnh báo**
>
> Khi dùng action từ GitHub marketplace, hãy đối xử với chúng như mọi ứng dụng bên thứ ba và quản lý rủi ro bảo mật tương ứng. Ưu tiên dùng các action đáng tin cậy do GitHub hoặc các tổ chức đã xác minh cung cấp hơn các lựa chọn bên thứ ba khác.

Hãy hoàn thiện phần đầu này của commit stage bằng cách mô tả những step mà job “Build and Test” cần chạy. Kết quả cuối cùng được trình bày trong listing sau.

**Listing 3.22 Hiện thực các step để build và test ứng dụng**

```yaml
name: Commit Stage
on: push

jobs:
  build:
    name: Build and Test
    runs-on: ubuntu-22.04
    permissions:
      contents: read
      security-events: write
    steps:
      - name: Checkout source code
        uses: actions/checkout@v3  ❶
      - name: Set up JDK
        uses: actions/setup-java@v3  ❷
        with:  ❸
          distribution: temurin
          java-version: 17
          cache: gradle
      - name: Code vulnerability scanning
        uses: anchore/scan-action@v3  ❹
        id: scan  ❺
        with:
          path: "${{ github.workspace }}"  ❻
          fail-build: false  ❼
          severity-cutoff: high  ❽
          acs-report-enable: true  ❾
      - name: Upload vulnerability report
        uses: github/codeql-action/upload-sarif@v2  ❿
        if: success() || failure()  ⓫
        with:
          sarif_file: ${{ steps.scan.outputs.sarif }}  ⓬
      - name: Build, unit tests and integration tests
        run: |
          chmod +x gradlew  ⓭
          ./gradlew build  ⓮
```

❶ Checkout Git repository hiện tại (catalog-service)

❷ Cài đặt và cấu hình một Java runtime

❸ Định nghĩa version, distribution và loại cache cần dùng

❹ Scan codebase tìm lỗ hổng bằng grype

❺ Gán định danh cho step hiện tại để các step sau có thể tham chiếu

❻ Đường dẫn đến repository đã checkout

❼ Có cho build thất bại khi có lỗ hổng bảo mật hay không

❽ Mức bảo mật tối thiểu được coi là lỗi (low, medium, high, critical)

❾ Có bật việc sinh báo cáo sau khi scan xong hay không

❿ Upload báo cáo lỗ hổng bảo mật lên GitHub (định dạng SARIF)

⓫ Upload báo cáo ngay cả khi step trước thất bại

⓬ Lấy báo cáo từ output của step trước

⓭ Bảo đảm Gradle wrapper có quyền thực thi, giải quyết sự không tương thích với Windows

⓮ Chạy Gradle build task, compile codebase và chạy unit test cùng integration test

> **Cảnh báo**
>
> Action upload báo cáo lỗ hổng yêu cầu GitHub repository phải public. Nó chỉ hoạt động với repository private nếu bạn có gói enterprise. Nếu muốn giữ repository private, bạn cần bỏ step “Upload vulnerability report”. Xuyên suốt sách, tôi giả định mọi repository ta tạo trên GitHub cho dự án Polar Bookshop đều public.

Sau khi khai báo xong commit stage ban đầu cho deployment pipeline, hãy commit các thay đổi và push lên GitHub repository từ xa. Workflow mới tạo sẽ được kích hoạt ngay. Bạn có thể xem kết quả thực thi trên trang GitHub repository ở tab Actions. Hình 3.9 cho thấy ví dụ kết quả sau khi chạy workflow trong listing 3.22. Bằng cách giữ kết quả commit stage luôn xanh, bạn có thể khá chắc mình chưa làm hỏng gì hay đưa vào regression mới (giả sử bạn có test phù hợp).

![Hình 3.9. Workflow commit stage được thực thi sau khi bạn push thay đổi mới lên repository từ xa](images/03-getting-started-with-cloud-native-development/fig-09.png)

*Hình 3.9. Workflow commit stage được thực thi sau khi bạn push thay đổi mới lên repository từ xa.*

Step chạy vulnerability scan dựa trên một action do Anchore, công ty đứng sau grype, cung cấp. Trong listing 3.22, ta không cho workflow thất bại nếu phát hiện lỗ hổng nghiêm trọng. Tuy nhiên, bạn có thể xem kết quả scan ở mục Security của GitHub repository catalog-service.

Tại thời điểm viết sách, dự án Catalog Service không có lỗ hổng high hay critical nào, nhưng tương lai có thể khác. Nếu vậy, hãy cân nhắc dùng các security patch mới nhất hiện có cho những dependency bị ảnh hưởng. Vì mục đích ví dụ, và vì tôi không muốn làm gián đoạn hành trình học của bạn, tôi quyết định không cho build thất bại khi phát hiện lỗ hổng. Tuy nhiên, trong tình huống thực tế, tôi khuyên bạn cấu hình và tinh chỉnh grype cẩn thận theo chính sách của công ty về bảo mật supply chain, và cho workflow thất bại nếu kết quả không đạt tuân thủ (đặt property `fail-build` thành `true`). Để biết thêm, xem tài liệu chính thức của grype (https://github.com/anchore/grype).

Sau khi scan dự án Java tìm lỗ hổng, ta còn đưa vào một step lấy báo cáo bảo mật do grype sinh ra và upload lên GitHub, bất kể build thành công hay không. Nếu phát hiện lỗ hổng bảo mật nào, bạn có thể xem kết quả ở tab Security trên trang GitHub repository (hình 3.10).

![Hình 3.10. Báo cáo lỗ hổng bảo mật do grype sinh ra và publish lên GitHub](images/03-getting-started-with-cloud-native-development/fig-10.png)

*Hình 3.10. Báo cáo lỗ hổng bảo mật do grype sinh ra và publish lên GitHub*

> **Lưu ý**
>
> Tại thời điểm viết sách, grype không tìm thấy lỗ hổng nào trong codebase đi kèm sách này. Để cho bạn thấy ví dụ về báo cáo lỗ hổng, hình 3.10 trình bày kết quả grype scan một phiên bản khác của dự án, cố ý đầy những lỗ hổng đã biết.

Vậy là hết chương này. Tiếp theo, tôi sẽ trình bày một trong những thực hành phát triển cloud native chủ chốt: externalized configuration.

### Tóm tắt

- Mỗi ứng dụng cloud native nên được theo dõi trong codebase riêng, và mọi dependency của nó nên được khai báo trong manifest bằng công cụ như Gradle hay Maven.
- Ứng dụng cloud native không phụ thuộc vào server được đưa vào từ môi trường. Thay vào đó, chúng dùng embedded server và self-contained.
- Tomcat là embedded server mặc định cho ứng dụng Spring Boot, và có thể cấu hình qua property để tùy chỉnh port lắng nghe, kết nối, timeout và thread.
- Tương tác request/response mà Servlet container như Tomcat cung cấp vừa đồng bộ vừa blocking. Mỗi thread xử lý một HTTP request cho đến khi response được trả về.
- Nguyên tắc API first khuyến nghị thiết kế API trước khi hiện thực business logic để xác lập contract. Nhờ vậy, các team khác có thể phát triển service của họ sử dụng ứng dụng của bạn dựa trên chính contract đó, không cần chờ ứng dụng hoàn thành.
- Trong Spring MVC, REST API được hiện thực trong các class `@RestController`.
- Mỗi method của REST controller xử lý một request đến theo một method (`GET`, `POST`, `PUT`, `DELETE`) và endpoint cụ thể (ví dụ `/books`).
- Method của controller có thể khai báo endpoint và thao tác nó xử lý qua các annotation `@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping` và `@RequestMapping`.
- Method của class `@RestController` có thể validate body của HTTP request trước khi xử lý bằng cách áp dụng annotation `@Valid`.
- Ràng buộc validation cho một Java object được định nghĩa bằng annotation của Java Bean Validation API trên các trường (ví dụ `@NotBlank`, `@Pattern`, `@Positive`).
- Exception Java ném ra trong khi xử lý HTTP request có thể được ánh xạ tới HTTP status code và body trong một class `@RestControllerAdvice` tập trung, tách việc xử lý exception của REST API khỏi code ném exception.
- Unit test không biết về cấu hình Spring mà có thể viết như test Java chuẩn bằng các công cụ quen thuộc như JUnit, Mockito và AssertJ.
- Integration test cần một Spring application context để chạy. Có thể khởi tạo application context đầy đủ, gồm cả embedded server tùy chọn, để test bằng annotation `@SpringBootTest`.
- Khi test chỉ tập trung vào một “slice” của ứng dụng và chỉ cần một phần cấu hình, Spring Boot cung cấp nhiều annotation cho integration test có mục tiêu hơn. Khi dùng các annotation đó, một Spring application context được khởi tạo, nhưng chỉ những component và phần cấu hình mà slice chức năng đó dùng mới được load.
- `@WebMvcTest` dùng để test các component Spring MVC.
- `@JsonTest` dùng để test JSON serialization và deserialization.
- GitHub Actions là công cụ do GitHub cung cấp để khai báo pipeline (hay workflow) nhằm tự động hóa công việc. Nó có thể dùng để xây dựng deployment pipeline.
