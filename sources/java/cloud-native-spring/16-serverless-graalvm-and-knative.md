# Chương 16. Serverless, GraalVM và Knative

Chương này gồm các nội dung

- Tạo native image bằng Spring Native và GraalVM
- Xây dựng ứng dụng serverless bằng Spring Cloud Function
- Deploy ứng dụng serverless bằng Knative và Kubernetes

Ở chương trước, bạn đã hoàn thành một hành trình dài từ phát triển đến production. Bạn đã xây dựng ứng dụng cloud native bằng Spring và deploy chúng lên một Kubernetes cluster trên public cloud. Chương cuối này nhằm cung cấp thêm cho bạn một số công cụ để khai thác được nhiều hơn nữa từ ứng dụng cloud native.

Một lợi ích đáng kể của hạ tầng cloud là bạn có thể tăng giảm tài nguyên theo nhu cầu và chỉ trả tiền cho những gì mình dùng. Ứng dụng Java theo truyền thống rất ngốn tài nguyên, tiêu thụ CPU và bộ nhớ cao hơn các stack khác như Go. Giờ thì không còn nữa. Với GraalVM và Spring Native, bạn có thể compile ứng dụng Spring Boot thành native executable, hiệu năng và hiệu quả hơn so với bản chạy trên JVM. Phần đầu của chương sẽ hướng dẫn bạn tận dụng công nghệ mới này.

Phần thứ hai của chương sẽ mở rộng về kiến trúc serverless. So với hạ tầng CaaS và PaaS, kiến trúc serverless chuyển phần lớn công việc vận hành sang platform và để lập trình viên tập trung vào ứng dụng. Một số ứng dụng về bản chất là event-driven và không phải lúc nào cũng bận xử lý request. Hoặc chúng có thể có những đỉnh tải đột ngột cần nhiều tài nguyên tính toán hơn. Serverless platform cung cấp tính năng auto-scaling được quản lý hoàn toàn và có thể scale số instance ứng dụng về không, để bạn không phải trả gì nếu không có gì cần xử lý. Bạn sẽ tìm hiểu thêm về mô hình serverless, và sẽ xây dựng một ứng dụng serverless bằng Spring Native và Spring Cloud Function. Cuối cùng, bạn sẽ thấy cách deploy ứng dụng bằng Knative, một serverless platform dựa trên Kubernetes.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter16/16-begin và Chapter16/16-end, chứa trạng thái ban đầu và trạng thái cuối của project (**https://github.com/ThomasVitale/cloud-native-spring-in-action**).

### 16.1 Native image với Spring Native và GraalVM

Một trong những lý do khiến ứng dụng Java trở nên phổ biến rộng rãi là nền tảng chung (Java Runtime Environment, hay JRE), cho phép lập trình viên “viết một lần, chạy mọi nơi”, bất kể hệ điều hành. Điều đó bắt nguồn từ cách ứng dụng được compile. Thay vì compile code ứng dụng trực tiếp thành machine code (code mà hệ điều hành hiểu được), Java compiler tạo ra bytecode để một thành phần chuyên trách (Java Virtual Machine, hay JVM) chạy. Trong lúc thực thi, JRE thông dịch bytecode thành machine code một cách động, cho phép cùng một file thực thi chạy trên mọi máy và hệ điều hành có JVM. Đây gọi là *just-in-time (JIT) compilation*.

Ứng dụng chạy trên JVM phải chịu chi phí khởi động và footprint. Giai đoạn khởi động từng khá dài với các ứng dụng truyền thống, có thể mất đến vài phút. Ứng dụng cloud native tiêu chuẩn khởi động nhanh hơn nhiều: vài giây thay vì vài phút. Như vậy là đủ tốt cho hầu hết trường hợp, nhưng có thể thành vấn đề nghiêm trọng với các workload serverless đòi hỏi khởi động gần như tức thì.

Ứng dụng Java tiêu chuẩn cũng có chi phí footprint cao hơn các stack khác như Go. Dịch vụ cloud thường dựa trên mô hình pay-per-use, nên giảm footprint CPU và bộ nhớ nghĩa là cắt giảm chi phí. Phần này sẽ chỉ cách giải quyết vấn đề đó bằng GraalVM và Spring Native.

#### 16.1.1 Hiểu về GraalVM và native image

Cho đến nay, bạn đã dùng JVM và công cụ do OpenJDK cung cấp, vốn có nhiều distribution như Eclipse Adoptium (trước đây là AdoptOpenJDK), BellSoft Liberica JDK và Microsoft OpenJDK. GraalVM là một distribution mới hơn của Oracle dựa trên OpenJDK, được “thiết kế để tăng tốc việc thực thi các ứng dụng viết bằng Java và các ngôn ngữ JVM khác” ([**www.graalvm.org**](http://www.graalvm.org/)).

Bằng cách thay distribution OpenJDK tiêu chuẩn bằng GraalVM làm runtime environment cho ứng dụng Java, bạn có thể tăng hiệu năng và hiệu quả của chúng, nhờ một công nghệ tối ưu mới để thực hiện JIT compilation (GraalVM compiler). GraalVM cũng cung cấp runtime để thực thi code viết bằng các ngôn ngữ khác như JavaScript, Python và R. Bạn thậm chí có thể viết ứng dụng đa ngôn ngữ (polyglot), ví dụ đưa script Python vào code Java.

GraalVM có hai chế độ hoạt động chính. Chế độ *JVM Runtime* cho phép bạn chạy ứng dụng Java như bất kỳ distribution OpenJDK nào khác, đồng thời cải thiện hiệu năng và hiệu quả nhờ GraalVM compiler. Điều khiến GraalVM đột phá và phổ biến trong bối cảnh serverless là chế độ *Native Image*. Thay vì compile code Java thành bytecode rồi dựa vào JVM để thông dịch và chuyển thành machine code, GraalVM đưa ra công nghệ mới (Native Image builder) compile ứng dụng Java trực tiếp thành machine code, thu được một *native executable* hay *native image* chứa toàn bộ machine code cần thiết để chạy.

Ứng dụng Java compile thành native image có thời gian khởi động nhanh hơn, mức tiêu thụ bộ nhớ tối ưu và đạt hiệu năng đỉnh ngay lập tức so với các lựa chọn JVM. GraalVM tạo ra chúng bằng cách thay đổi cách compile ứng dụng. Thay vì JIT compiler tối ưu và sinh machine code lúc runtime, chế độ *Native Image* dựa trên *Ahead-Of-Time (AOT) compilation*. Bắt đầu từ method `main()`, mọi class và method có thể chạm tới trong quá trình thực thi ứng dụng được phân tích tĩnh lúc build và compile thành một binary thực thi độc lập, gồm cả dependency và library. File thực thi như vậy không chạy trên JVM mà chạy trực tiếp trên máy, giống như ứng dụng C hay C++.

Khi dùng native image, phần lớn công việc trước đây JVM làm lúc runtime nay được làm lúc build. Vì vậy, build ứng dụng thành native executable mất lâu hơn và cần nhiều tài nguyên tính toán hơn so với lựa chọn JVM. GraalVM AOT compiler không hỗ trợ sẵn một số tính năng của Java. Ví dụ, reflection, dynamic proxy, serialization và dynamic class loading cần cấu hình thêm để giúp AOT compiler hiểu cách phân tích tĩnh chúng.

Làm sao điều chỉnh các ứng dụng Java hiện có để chạy dưới dạng native image? Cần bao nhiêu cấu hình để hỗ trợ framework và library? Làm sao cung cấp cấu hình cần thiết cho AOT compiler? Đó là lúc Spring Native xuất hiện.

#### 16.1.2 Giới thiệu hỗ trợ GraalVM cho Spring Boot với Spring Native

Spring Native là một project mới ra đời để hỗ trợ compile ứng dụng Spring Boot bằng GraalVM. Mục tiêu chính của Spring Native là giúp compile bất kỳ ứng dụng Spring nào thành native executable bằng GraalVM mà không cần thay đổi code. Để đạt mục tiêu đó, project cung cấp một hạ tầng AOT (được gọi từ một Gradle/Maven plugin chuyên trách) đóng góp mọi cấu hình cần thiết để GraalVM AOT-compile các class của Spring. Đây là một trong những bổ sung mới nhất của hệ sinh thái Spring và hiện đang ở giai đoạn beta. Tại thời điểm viết, hầu hết library của Spring đã được hỗ trợ, cũng như các library phổ biến như Hibernate, Lombok và gRPC.

Với các library Spring chưa được hỗ trợ, hoặc với code của riêng bạn, Spring Native cung cấp công cụ hữu ích để cấu hình GraalVM compiler. Ví dụ, nếu bạn dùng reflection hay dynamic proxy trong code, GraalVM sẽ cần cấu hình chuyên biệt để biết cách AOT-compile nó. Spring Native cung cấp các annotation tiện lợi như `@NativeHints` và `@TypedHint` để chỉ dẫn GraalVM compiler trực tiếp từ code Java, tận dụng tính năng auto-completion và kiểm tra kiểu của IDE.

> **Lưu ý**
>
> Spring Native sẽ ra khỏi giai đoạn beta và trở thành một phần của các library Spring cốt lõi bắt đầu từ Spring Framework 6 và Spring Boot 3, dự kiến phát hành vào tháng 12 năm 2022.

Trong phần này, chúng ta sẽ khám phá các tính năng của Spring Native bằng cách xây dựng Quote Service, một ứng dụng web expose một API để lấy các câu trích từ sách.

*KHỞI TẠO PROJECT MỚI VỚI SPRING NATIVE VÀ SPRING REACTIVE WEB*

Bạn có thể khởi tạo project Quote Service từ Spring Initializr ([**https://start.spring.io**](https://start.spring.io/)), lưu kết quả vào một Git repository mới `quote-service`, và push lên GitHub. Các tham số khởi tạo được cho ở hình 16.1.

![Hình 16.1. Các tham số khởi tạo project Quote Service](images/16-serverless-graalvm-and-knative/fig-01.png)

*Hình 16.1. Các tham số khởi tạo project Quote Service*

Project chứa các dependency chính sau:

- *Spring Reactive Web* cung cấp các library cần thiết để xây dựng ứng dụng web reactive bằng Spring WebFlux, và có Netty làm embedded server mặc định.
- *Spring Native* hỗ trợ compile ứng dụng Spring thành native executable bằng GraalVM native-image compiler.

Phần `dependencies` thu được trong file build.gradle như sau:

```groovy
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter-webflux'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
  testImplementation 'io.projectreactor:reactor-test'
}
```

Lúc này, bạn có thể hỏi: dependency Spring Native đâu? Không có dependency nào cả. Vậy Spring Native ở đâu? Câu trả lời nằm trong phần `plugins` của file build.gradle:

```groovy
plugins {
   id 'org.springframework.boot' version '2.7.3'
   id 'io.spring.dependency-management' version '1.0.13.RELEASE'
   id 'java'
   id 'org.springframework.experimental.aot' version '0.12.1'  ❶
}
```

❶ Spring AOT plugin do Spring Native cung cấp

Khi thêm Spring Native vào project, bạn sẽ có Spring AOT plugin, cung cấp cấu hình cần thiết để GraalVM compile các class của Spring cũng như chức năng tiện lợi để build native executable từ Gradle (hoặc Maven).

Nếu khởi tạo project mới từ Spring Initializr, bạn cũng sẽ nhận được thông tin bổ sung trong file HELP.md về cách dùng Spring Native. Nếu bạn chọn dependency nào chưa được hỗ trợ, bạn sẽ thấy thông điệp cảnh báo. Ví dụ, Spring Cloud Stream chưa được hỗ trợ đầy đủ tại thời điểm viết. Nếu khởi tạo project với Spring Native và Spring Cloud Stream, file HELP.md sẽ hiển thị thông điệp như sau:

The following dependency is not known to work with Spring Native: `'Cloud Stream'`. As a result, your application may not work as expected. (Dependency sau chưa được biết là hoạt động với Spring Native: 'Cloud Stream'. Do đó, ứng dụng của bạn có thể không hoạt động như mong đợi.)

> **Lưu ý**
>
> Bạn có thể theo dõi các library Spring nào được hỗ trợ trong tài liệu chính thức của Spring Native (**https://docs.spring.io/spring-native/docs/current/reference/htmlsingle**).

Tiếp theo, hãy hiện thực business logic cho Quote Service.

*HIỆN THỰC BUSINESS LOGIC*

Quote Service sẽ trả về các câu trích sách ngẫu nhiên qua REST API. Trước tiên, tạo package mới `com.polarbookshop.quoteservice.domain` và định nghĩa record `Quote` để mô hình hóa domain entity.

**Listing 16.1 Định nghĩa domain entity biểu diễn câu trích sách**

```java
public record Quote (
  String content,
  String author,
  Genre genre
){}
```

Các câu trích được phân loại theo thể loại của cuốn sách chứa chúng. Thêm enum `Genre` để mô hình hóa cách phân loại này.

**Listing 16.2 Định nghĩa enumeration biểu diễn thể loại sách**

```java
public enum Genre {
  ADVENTURE,
  FANTASY,
  SCIENCE_FICTION
}
```

Cuối cùng, hiện thực business logic lấy câu trích sách trong một class mới `QuoteService`. Các câu trích sẽ được định nghĩa và lưu trong một danh sách static trong bộ nhớ.

**Listing 16.3 Business logic truy vấn câu trích sách**

```java
@Service
public class QuoteService {
  private static final Random random = new Random();
  private static final List<Quote> quotes = List.of(  ❶
    new Quote("Content A", "Abigail", Genre.ADVENTURE),
    new Quote("Content B", "Beatrix", Genre.ADVENTURE),
    new Quote("Content C", "Casper", Genre.FANTASY),
    new Quote("Content D", "Dobby", Genre.FANTASY),
    new Quote("Content E", "Eileen", Genre.SCIENCE_FICTION),
    new Quote("Content F", "Flora", Genre.SCIENCE_FICTION)
  );

  public Flux<Quote> getAllQuotes() {
    return Flux.fromIterable(quotes);  ❷
  }

  public Mono<Quote> getRandomQuote() {
    return Mono.just(quotes.get(random.nextInt(quotes.size() - 1)));
  }

  public Mono<Quote> getRandomQuoteByGenre(Genre genre) {
    var quotesForGenre = quotes.stream()
      .filter(q -> q.genre().equals(genre))
      .toList();
    return Mono.just(quotesForGenre.get(
     random.nextInt(quotesForGenre.size() - 1)));
  }
}
```

❶ Lưu danh sách câu trích trong bộ nhớ

❷ Trả về mọi câu trích dưới dạng reactive data stream

> **Lưu ý**
>
> Vì trọng tâm của ví dụ này là compile native image với GraalVM và Spring Native, ta sẽ giữ nó đơn giản và bỏ qua persistence layer. Bạn cứ tự mở rộng thêm. Ví dụ, bạn có thể thêm Spring Data R2DBC và Spring Security, cả hai đều được Spring Native hỗ trợ.

Vậy là xong phần business logic. Tiếp theo ta sẽ expose chức năng này qua HTTP API.

*HIỆN THỰC WEB CONTROLLER*

Tạo package mới `com.polarbookshop.quoteservice.web` và thêm class `QuoteController` để expose ba endpoint cho các việc sau:

- Trả về tất cả câu trích
- Trả về một câu trích ngẫu nhiên
- Trả về một câu trích ngẫu nhiên thuộc thể loại cho trước

**Listing 16.4 Định nghĩa handler cho các HTTP endpoint**

```java
@RestController
public class QuoteController {
  private final QuoteService quoteService;

  public QuoteController(QuoteService quoteService) {
    this.quoteService = quoteService;
  }

  @GetMapping("/quotes")
  public Flux<Quote> getAllQuotes() {
    return quoteService.getAllQuotes();
  }

  @GetMapping("/quotes/random")
  public Mono<Quote> getRandomQuote() {
    return quoteService.getRandomQuote();
  }

  @GetMapping("/quotes/random/{genre}")
  public Mono<Quote> getRandomQuote(@PathVariable Genre genre) {
    return quoteService.getRandomQuoteByGenre(genre);
  }
}
```

Sau đó cấu hình embedded server Netty lắng nghe ở port 9101, và định nghĩa tên ứng dụng. Mở file application.yml và thêm cấu hình sau.

**Listing 16.5 Cấu hình port của Netty server và tên ứng dụng**

```yaml
server:
  port: 9101

spring:
  application:
    name: quote-service
```

Cuối cùng, hãy viết một số integration test bằng các kỹ thuật bạn đã học ở Chương 8.

*VIẾT INTEGRATION TEST*

Khi khởi tạo project từ Spring Initializr, ta đã có một class `QuoteServiceApplicationTests` tự sinh. Hãy cập nhật nó với vài integration test để kiểm tra REST API do Quote Service expose.

**Listing 16.6 Integration test cho Quote Service**

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class QuoteServiceApplicationTests {

  @Autowired
  WebTestClient webTestClient;

  @Test
  void whenAllQuotesThenReturn() {
    webTestClient.get().uri("/quotes")
      .exchange()
      .expectStatus().is2xxSuccessful()
      .expectBodyList(Quote.class);
  }

  @Test
  void whenRandomQuoteThenReturn() {
    webTestClient.get().uri("/quotes/random")
      .exchange()
      .expectStatus().is2xxSuccessful()
      .expectBody(Quote.class);
  }

  @Test
  void whenRandomQuoteByGenreThenReturn() {
    webTestClient.get().uri("/quotes/random/FANTASY")
      .exchange()
      .expectStatus().is2xxSuccessful()
      .expectBody(Quote.class)
      .value(quote -> assertThat(quote.genre()).isEqualTo(Genre.FANTASY));
  }
}
```

Vậy là xong phần hiện thực. Tiếp theo ta sẽ chạy autotest và chạy ứng dụng trên JVM.

*CHẠY VÀ TEST TRÊN JVM*

Cho đến đây, Quote Service là một ứng dụng Spring Boot tiêu chuẩn, không khác gì những ứng dụng ta đã xây dựng ở các chương trước. Ví dụ, ta có thể chạy autotest bằng Gradle và đảm bảo nó hoạt động đúng. Mở cửa sổ Terminal, vào thư mục gốc của project, và chạy lệnh sau:

```bash
$ ./gradlew test
```

Ta cũng có thể chạy nó trên JVM hoặc đóng gói thành artifact JAR. Trong cùng cửa sổ Terminal, chạy lệnh sau để khởi chạy ứng dụng:

```bash
$ ./gradlew bootRun
```

Bạn cứ kiểm tra ứng dụng hoạt động đúng bằng cách gọi các endpoint do Quote Service expose:

```bash
$ http :9101/quotes
$ http :9101/quotes/random
$ http :9101/quotes/random/FANTASY
```

Khi test xong, dừng process bằng Ctrl-C.

Làm sao compile nó thành native executable và tận dụng thời gian khởi động tức thì, hiệu năng đỉnh tức thì và mức tiêu thụ bộ nhớ giảm? Đó là chủ đề của phần tiếp theo.

#### 16.1.3 Compile ứng dụng Spring Boot thành native image

Có hai cách compile ứng dụng Spring Boot thành native executable. Cách thứ nhất dùng GraalVM một cách tường minh và tạo ra file thực thi đặc thù cho hệ điều hành, chạy trực tiếp trên máy. Cách thứ hai dựa vào Cloud Native Buildpacks để container hóa native executable và chạy nó trên container runtime như Docker. Ta sẽ dùng cả hai.

*COMPILE NATIVE EXECUTABLE VỚI GRAALVM*

Cách thứ nhất yêu cầu máy bạn có GraalVM runtime. Bạn có thể cài trực tiếp từ website ([**www.graalvm.org**](http://www.graalvm.org/)) hoặc dùng công cụ như sdkman. Hướng dẫn cài sdkman có ở mục A.1 của phụ lục A.

Với các ví dụ trong chương này, tôi sẽ dùng distribution GraalVM 22.1 mới nhất tại thời điểm viết, dựa trên OpenJDK 17. Dùng sdkman, bạn có thể cài GraalVM như sau:

```bash
$ sdk install java 22.2.r17-grl
```

Cuối quá trình cài đặt, sdkman sẽ hỏi bạn có muốn đặt distribution đó làm mặc định không. Tôi khuyên bạn trả lời `no`, vì ta sẽ chỉ định tường minh mỗi khi cần dùng GraalVM thay cho OpenJDK tiêu chuẩn.

Sau đó mở cửa sổ Terminal, vào project Quote Service (quote-service), cấu hình shell dùng GraalVM, và cài component `native-image` của GraalVM như sau:

```bash
$ sdk use java 22.2.r17-grl  ❶
$ gu install native-image  ❷
```

❶ Cấu hình shell hiện tại dùng Java runtime được chỉ định

❷ Dùng tiện ích gu của GraalVM để cài component native-image

Khi bạn khởi tạo project Quote Service, plugin Gradle/Maven chính thức của GraalVM đã được đưa vào tự động. Chính nó cung cấp chức năng compile ứng dụng bằng chế độ Native Image của GraalVM.

> **Lưu ý**
>
> Các Gradle task sau yêu cầu GraalVM là Java runtime hiện tại. Khi dùng sdkman, bạn làm việc đó bằng cách chạy `sdk use java 22.2.r17-grl` trong cửa sổ Terminal mà bạn muốn dùng GraalVM.

Lưu ý rằng bước compile cho ứng dụng GraalVM kéo dài hơn, mất vài phút tùy tài nguyên tính toán của máy. Đó là một trong những nhược điểm khi làm việc với native image. Ngoài ra, vì Spring Native vẫn đang ở giai đoạn thử nghiệm, bạn có thể thấy nhiều debug log và warning, nhưng nếu quá trình hoàn tất thành công thì không sao.

Trong cùng cửa sổ Terminal đã chuyển Java runtime hiện tại sang GraalVM, chạy lệnh sau để compile ứng dụng thành native image:

```bash
$ ./gradlew nativeCompile
```

Kết quả của lệnh là một binary độc lập. Vì là native executable, nó sẽ khác nhau giữa macOS, Linux và Windows. Bạn có thể chạy nó trực tiếp trên máy, không cần JVM. Với Gradle, native executable được sinh trong thư mục build/native/nativeCompile. Hãy chạy thử.

```bash
$ build/native/nativeCompile/quote-service
```

Điều đầu tiên cần chú ý là thời gian khởi động, với Spring Native thường dưới 100 ms. Đó là cải thiện ấn tượng so với lựa chọn JVM, vốn mất vài giây. Điều hay nhất là ta không phải viết dòng code nào để có được điều đó! Hãy gửi một request để đảm bảo ứng dụng chạy đúng:

```bash
$ http :9101/quotes/random
```

Khi test xong, dừng process bằng Ctrl-C. Bạn cũng có thể chạy autotest dưới dạng native executable để chúng đáng tin cậy hơn nữa, vì chúng sẽ dùng đúng runtime environment dùng ở production. Tuy nhiên, bước compile vẫn lâu hơn so với khi chạy trên JVM:

```bash
$ ./gradlew nativeTest
```

Cuối cùng, bạn có thể chạy ứng dụng Spring Boot dưới dạng native image trực tiếp từ Gradle/Maven:

```bash
$ ./gradlew nativeRun
```

Nhớ dừng process ứng dụng bằng Ctrl-C trước khi sang phần tiếp theo, phần này sẽ chỉ cho bạn một cách khác để compile ứng dụng Spring Boot thành native executable. Cách này không cần cài GraalVM trên máy, và sẽ tạo ra native executable được container hóa bằng Cloud Native Buildpacks.

*CONTAINER HÓA NATIVE IMAGE VỚI BUILDPACKS*

Cách thứ hai để compile ứng dụng Spring Boot thành native executable dựa vào Cloud Native Buildpacks. Tương tự cách ta đóng gói ứng dụng Spring Boot thành container image ở Chương 6, ta có thể dùng Buildpacks để build một container image từ native executable của ứng dụng do GraalVM compile. Cách này có lợi là không cần cài GraalVM trên máy.

Spring Initializr không chỉ đưa vào Spring AOT plugin khi bạn khởi tạo project Quote Service; nó còn cung cấp cấu hình bổ sung cho tích hợp Buildpacks có trong Spring Boot. Nếu xem lại file build.gradle, bạn sẽ thấy task `bootBuildImage` được cấu hình để tạo native image container hóa thông qua biến môi trường `BP_NATIVE_IMAGE`. Nhân tiện, hãy cấu hình tên image và authentication cho container registry như ta đã làm với các ứng dụng Polar Bookshop khác.

**Listing 16.7 Cấu hình container hóa Quote Service**

```groovy
tasks.named('bootBuildImage') {
  builder = 'paketobuildpacks/builder:tiny'  ❶
  environment = ['BP_NATIVE_IMAGE': 'true']  ❷
  imageName = "${project.name}"

  docker {
   publishRegistry {
     username = project.findProperty("registryUsername")
     password = project.findProperty("registryToken")
     url = project.findProperty("registryUrl")
   }
  }
}
```

❶ Dùng bản “tiny” của Paketo Buildpacks để giảm tối đa kích thước container image

❷ Bật hỗ trợ GraalVM và tạo native image container hóa

> **Lưu ý**
>
> Như có lẽ bạn đã thấy khi chạy compile native image trên máy, việc đó không chỉ tốn thời gian mà còn tốn nhiều tài nguyên tính toán hơn bình thường. Khi dùng Buildpacks, hãy đảm bảo máy có ít nhất 16 GB RAM. Nếu dùng Docker Desktop, hãy cấu hình máy ảo Docker với ít nhất 8 GB RAM. Trên Windows, nên dùng Docker Desktop trên WSL2 thay vì Hyper-V. Để có thêm khuyến nghị về thiết lập, xem tài liệu Spring Native (**https://docs.spring.io/spring-native/docs/current/reference/htmlsingle**).

Lệnh dùng Buildpacks để tạo native image container hóa cũng giống lệnh bạn dùng cho image JVM. Mở cửa sổ Terminal, vào project Quote Service (quote-service), và chạy lệnh sau:

```bash
$ ./gradlew bootBuildImage
```

Khi xong, thử chạy container image thu được:

```bash
$ docker run --rm -p 9101:9101 quote-service
```

Thời gian khởi động lại phải dưới 100 ms. Hãy gửi vài request để test ứng dụng có hoạt động đúng không:

```bash
$ http :9101/quotes/random
```

Khi test xong, dừng process container bằng Ctrl-C.

### 16.2 Ứng dụng serverless với Spring Cloud Function

Như đã giới thiệu ở Chương 1, serverless là một lớp trừu tượng nữa nằm trên máy ảo và container, chuyển thêm nhiều trách nhiệm từ team sản phẩm sang platform. Theo mô hình serverless computing, lập trình viên tập trung hiện thực business logic cho ứng dụng. Dùng orchestrator như Kubernetes vẫn đòi hỏi provisioning hạ tầng, capacity planning và scaling. Ngược lại, serverless platform lo việc thiết lập hạ tầng bên dưới mà ứng dụng cần để chạy, gồm máy ảo, container và dynamic scaling.

Ứng dụng serverless thường chỉ chạy khi có event cần xử lý, như một HTTP request (*request-driven*) hay một message (*event-driven*). Event có thể đến từ bên ngoài hoặc do một function khác sinh ra. Ví dụ, mỗi khi một message được thêm vào queue, một function có thể được kích hoạt, xử lý message rồi kết thúc. Khi không có gì cần xử lý, platform tắt mọi tài nguyên liên quan đến function, nên bạn thực sự chỉ trả tiền cho mức sử dụng thực tế.

Trong các topology cloud native khác như CaaS hay PaaS, luôn có một server chạy 24/7. So với hệ thống truyền thống, bạn có lợi thế dynamic scalability, giảm lượng tài nguyên được cấp phát tại mọi thời điểm. Tuy vậy, vẫn luôn có thứ gì đó đang chạy và tốn chi phí. Còn trong mô hình serverless, tài nguyên chỉ được cấp phát khi cần. Nếu không có gì cần xử lý, mọi thứ đều tắt. Ta gọi đó là *scaling to zero*, và đó là một trong những tính năng chính của serverless platform.

Hệ quả của việc scale ứng dụng về không là khi rốt cuộc có request cần xử lý, một instance ứng dụng mới được khởi động, và nó phải sẵn sàng xử lý request rất nhanh. Ứng dụng JVM tiêu chuẩn không phù hợp làm ứng dụng serverless, vì khó đạt thời gian khởi động dưới vài giây. Đó là lý do native image của GraalVM trở nên phổ biến. Thời gian khởi động tức thì và mức tiêu thụ bộ nhớ giảm khiến chúng hoàn hảo cho mô hình serverless. *Thời gian khởi động tức thì* là điều bắt buộc để scale. *Mức tiêu thụ bộ nhớ giảm* giúp giảm chi phí, một trong những mục tiêu của serverless và cloud native nói chung.

Ngoài tối ưu chi phí, công nghệ serverless còn chuyển thêm một số trách nhiệm từ ứng dụng sang platform. Đó có thể là lợi thế, vì nó cho phép lập trình viên chỉ tập trung vào business logic. Nhưng cũng cần cân nhắc bạn muốn mức độ kiểm soát nào và sẽ đối phó với vendor lock-in ra sao. Mỗi serverless platform có tính năng và API riêng. Một khi đã viết function cho một platform cụ thể, bạn không thể dễ dàng chuyển chúng sang platform khác như với container. So với mọi cách tiếp cận khác, bạn có thể đạt được nhiều hơn về trách nhiệm và phạm vi nhưng đánh đổi nhiều hơn về quyền kiểm soát và tính portable. Đó là lý do *Knative* nhanh chóng được ưa chuộng: nó được xây trên Kubernetes, nghĩa là bạn có thể dễ dàng chuyển workload serverless giữa các platform và nhà cung cấp.

Phần này sẽ hướng dẫn bạn phát triển và deploy một ứng dụng serverless. Bạn sẽ dùng Spring Native để compile nó thành native image GraalVM và dùng Spring Cloud Function để hiện thực business logic dưới dạng function, một lựa chọn tuyệt vời vì ứng dụng serverless là event-driven.

#### 16.2.1 Xây dựng ứng dụng serverless với Spring Cloud Function

Bạn đã làm việc với Spring Cloud Function ở Chương 10. Như đã học ở đó, đây là project nhằm khuyến khích hiện thực business logic bằng function dựa trên các interface chuẩn được Java 8 giới thiệu: `Supplier`, `Function` và `Consumer`.

Spring Cloud Function rất linh hoạt. Bạn đã thấy nó tích hợp trong suốt với các hệ thống messaging bên ngoài như RabbitMQ và Kafka, một tính năng tiện dụng để xây dựng ứng dụng serverless được kích hoạt bởi message. Trong phần này tôi muốn chỉ cho bạn thêm một tính năng của Spring Cloud Function: cho phép expose function thành endpoint được kích hoạt bởi HTTP request và CloudEvents, một đặc tả chuẩn hóa định dạng và cách phân phối event trong kiến trúc cloud.

Ta sẽ dùng cùng yêu cầu như của ứng dụng Quote Service đã xây dựng ở trên, nhưng lần này sẽ hiện thực business logic dưới dạng function và để framework lo việc expose chúng thành HTTP endpoint.

*KHỞI TẠO PROJECT MỚI VỚI SPRING NATIVE VÀ SPRING CLOUD FUNCTION*

Bạn có thể khởi tạo project Quote Function từ Spring Initializr ([**https://start.spring.io**](https://start.spring.io/)), lưu kết quả vào một Git repository mới `quote-function`, và push lên GitHub. Các tham số khởi tạo được cho ở hình 16.2.

![Hình 16.2. Các tham số khởi tạo project Quote Function](images/16-serverless-graalvm-and-knative/fig-02.png)

*Hình 16.2. Các tham số khởi tạo project Quote Function*

Project chứa các dependency sau:

- *Spring Reactive Web* cung cấp các library cần thiết để xây dựng ứng dụng web reactive bằng Spring WebFlux, và có Netty làm embedded server mặc định.
- *Spring Cloud Function* cung cấp các library cần thiết để hỗ trợ hiện thực business logic bằng function, export chúng qua nhiều kênh giao tiếp, và tích hợp với serverless platform.
- *Spring Native* hỗ trợ compile ứng dụng Spring thành native executable bằng GraalVM native-image compiler.

Phần dependencies thu được trong file build.gradle trông như sau.

```groovy
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter-webflux'
  implementation 'org.springframework.cloud:spring-cloud-starter-function-web'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
  testImplementation 'io.projectreactor:reactor-test'
}
```

Sau đó bạn có thể cập nhật cấu hình Cloud Native Buildpacks trong build.gradle tương tự như đã làm với Quote Service.

**Listing 16.8 Cấu hình container hóa Quote Function**

```groovy
tasks.named('bootBuildImage') {
  builder = 'paketobuildpacks/builder:tiny'  ❶
  environment = ['BP_NATIVE_IMAGE': 'true']  ❷
  imageName = "${project.name}"

  docker {
   publishRegistry {
     username = project.findProperty("registryUsername")
     password = project.findProperty("registryToken")
     url = project.findProperty("registryUrl")
   }
  }
}
```

❶ Dùng bản “tiny” của Paketo Buildpacks để giảm tối đa kích thước container image

❷ Bật hỗ trợ GraalVM và tạo native image container hóa

Tiếp theo, sao chép mọi class từ package `com.polarbookshop.quoteservice.domain` trong Quote Service sang package mới `com.polarbookshop.quotefunction.domain` trong Quote Function. Ở phần tiếp theo ta sẽ hiện thực business logic dưới dạng function.

*HIỆN THỰC BUSINESS LOGIC DƯỚI DẠNG FUNCTION*

Như đã học ở Chương 10, Spring Cloud Function tăng cường các function Java chuẩn khi chúng được đăng ký làm bean. Hãy bắt đầu bằng việc thêm class `QuoteFunctions` trong package mới `com.polarbookshop.quotefunction.functions` cho project Quote Function.

Ứng dụng cần expose chức năng tương tự Quote Service:

- Trả về tất cả câu trích có thể biểu diễn bằng `Supplier`, vì không nhận đầu vào.
- Trả về một câu trích ngẫu nhiên cũng có thể biểu diễn bằng `Supplier`, vì không nhận đầu vào.
- Trả về một câu trích ngẫu nhiên theo thể loại cho trước có thể biểu diễn bằng `Function`, vì có cả đầu vào lẫn đầu ra.
- Ghi log một câu trích ra standard output có thể biểu diễn bằng `Consumer`, vì có đầu vào nhưng không có đầu ra.

**Listing 16.9 Hiện thực business logic dưới dạng function**

```java
@Configuration  ❶
public class QuoteFunctions {
  private static final Logger log =
    LoggerFactory.getLogger(QuoteFunctions.class);  ❷

  @Bean  ❸
  Supplier<Flux<Quote>> allQuotes(QuoteService quoteService) {
    return () -> {
      log.info("Getting all quotes");
      return Flux.fromIterable(quoteService.getAllQuotes())
        .delaySequence(Duration.ofSeconds(1));  ❹
    };
  }

  @Bean  ❺
  Supplier<Quote> randomQuote(QuoteService quoteService) {
    return () -> {
      log.info("Getting random quote");
      return quoteService.getRandomQuote();
    };
  }

  @Bean  ❻
  Consumer<Quote> logQuote() {
    return quote -> log.info("Quote: '{}' by {}",
      quote.content(), quote.author());
  }
}
```

❶ Function được khai báo làm bean trong một Spring configuration class.

❷ Logger dùng bởi các function

❸ Supplier sinh ra tất cả câu trích

❹ Các câu trích được stream từng cái một, cách nhau 1 giây.

❺ Supplier sinh ra một câu trích ngẫu nhiên

❻ Function ghi log câu trích nhận được làm đầu vào

Spring Cloud Function sẽ tự động expose mọi function đã đăng ký thành HTTP endpoint khi classpath có các dependency web của Spring. Mỗi endpoint dùng cùng tên với function. Nhìn chung, supplier được gọi bằng request `GET`, còn function và consumer bằng request `POST`.

Quote Function chứa dependency Spring Reactive Web, nên Netty sẽ là server xử lý HTTP request. Hãy cho nó lắng nghe ở port 9102 và cấu hình tên ứng dụng. Mở file application.yml và thêm cấu hình sau.

**Listing 16.10 Cấu hình port của Netty server và tên ứng dụng**

```yaml
server:
  port: 9102

spring:
  application:
    name: quote-function
```

Sau đó chạy ứng dụng Quote Function (`./gradlew bootRun`) và mở cửa sổ Terminal. Trước hết, bạn có thể test hai supplier bằng cách gửi request `GET`:

```bash
$ http :9102/allQuotes
$ http :9102/randomQuote
```

Để lấy một câu trích ngẫu nhiên theo thể loại, bạn cần cung cấp chuỗi thể loại trong body của request `POST`:

```bash
$ echo 'FANTASY' | http :9102/genreQuote
```

Khi chỉ có một function được đăng ký làm bean, Spring Cloud Function sẽ tự động expose nó qua endpoint gốc. Trong trường hợp có nhiều function, bạn có thể chọn function qua configuration property `spring.cloud.function.definition`.

Ví dụ, ta có thể expose function `allQuotes` qua endpoint gốc. Trong project Quote Function, mở file application.yml và cập nhật như sau.

**Listing 16.11 Định nghĩa function chính do Spring Cloud Function quản lý**

```yaml
server:
  port: 9102

spring:
  application:
    name: quote-function
  cloud:
    function:
      definition: allQuotes
```

Chạy lại ứng dụng và gửi request `GET` đến endpoint gốc. Vì function `allQuotes` là một `Supplier` trả về `Flux` các `Quote`, bạn có thể tận dụng khả năng streaming của Project Reactor và yêu cầu ứng dụng trả về các câu trích ngay khi chúng sẵn có. Việc đó được thực hiện tự động khi dùng header `Accept:text/event-stream` (ví dụ `curl -H 'Accept:text/event-stream' localhost:9102`). Khi dùng tiện ích `httpie`, bạn còn cần tham số `--stream` để bật data streaming:

```bash
$ http :9102 Accept:text/event-stream --stream
```

Tương tự cách làm ở Chương 10, bạn có thể dựng pipeline bằng cách kết hợp các function. Khi function được expose thành HTTP endpoint, bạn có thể dùng ký tự dấu phẩy (`,`) để compose function ngay lúc gọi. Ví dụ, bạn có thể kết hợp function `genreQuote` với `logQuote` như sau:

```bash
$ echo 'FANTASY' | http :9102/genreQuote,logQuote
```

Vì `logQuote` là consumer, HTTP response có status 202 và không có body. Nếu xem log ứng dụng, bạn sẽ thấy câu trích ngẫu nhiên theo thể loại đã được in ra ở đó.

Spring Cloud Function tích hợp với nhiều kênh giao tiếp. Bạn đã thấy cách expose function qua exchange và queue nhờ Spring Cloud Stream và cách expose chúng thành HTTP endpoint. Framework cũng hỗ trợ RSocket, một giao thức reactive dạng binary, và CloudEvents, đặc tả chuẩn hóa định dạng và cách phân phối event trong kiến trúc cloud ([**https://cloudevents.io**](https://cloudevents.io/)).

*CloudEvents* có thể được tiêu thụ qua HTTP, các kênh messaging như AMPQ (RabbitMQ), và RSocket. Chúng bảo đảm một cách mô tả event chuẩn, nhờ đó event portable qua rất nhiều công nghệ, gồm ứng dụng, hệ thống messaging, build tool và platform.

Vì Quote Function đã được cấu hình expose function thành HTTP endpoint, bạn có thể cho nó tiêu thụ CloudEvents mà không cần đổi code. Đảm bảo ứng dụng đang chạy, rồi gửi một HTTP request kèm các header bổ sung do đặc tả CloudEvents định nghĩa:

```bash
$ echo 'FANTASY' | http :9102/genreQuote \
    ce-specversion:1.0 \  ❶
    ce-type:quote \  ❷
    ce-id:394  ❸
```

❶ Phiên bản đặc tả CloudEvents

❷ Loại event (đặc thù theo domain)

❸ ID của event

Khi test xong, dừng process bằng Ctrl-C.

> **Lưu ý**
>
> Bạn có thể xem tài liệu chính thức của Spring Cloud Function để biết thêm chi tiết về cách hỗ trợ HTTP, CloudEvents và RSocket (**https://spring.io/projects/spring-cloud-function**).

#### 16.2.2 Deployment pipeline: Build và publish

Theo các nguyên tắc và kỹ thuật continuous delivery đã trình bày xuyên suốt cuốn sách, ta có thể hiện thực một deployment pipeline cho Quote Service và Quote Function. Vì release candidate của các project đó là container image, hầu hết thao tác sẽ giống như với ứng dụng JVM tiêu chuẩn.

Khi làm việc local, chạy và test ứng dụng serverless trên JVM thay vì dùng GraalVM sẽ tiện hơn vì thời gian build ngắn hơn và quá trình ít ngốn tài nguyên hơn. Tuy nhiên, để đạt chất lượng tốt hơn và bắt lỗi sớm hơn, ta nên chạy và kiểm chứng ứng dụng ở chế độ native càng sớm càng tốt trong quy trình bàn giao. Commit stage là nơi ta compile và test ứng dụng, nên có thể là chỗ phù hợp để thêm các bước đó.

Trong project Quote Function (quote-function), thêm thư mục mới .github/workflows và tạo file commit-stage.yml. Để bắt đầu, bạn có thể sao chép bản hiện thực commit stage từ một trong các ứng dụng khác đã xây dựng ở các chương trước, như Catalog Service. Commit stage workflow ta dùng cho đến nay gồm hai job: “Build & Test” và “Package and Publish.” Ta sẽ tái sử dụng bản hiện thực từ các ứng dụng khác, nhưng thêm một job trung gian chịu trách nhiệm test chế độ native.

**Listing 16.12 Job build và test ứng dụng ở chế độ native**

```yaml
name: Commit Stage
on: push

env:
  REGISTRY: ghcr.io  ❶
  IMAGE_NAME: <your_github_username>/quote-function  ❷
  VERSION: ${{ github.sha }}  ❸

jobs:
  build:
    name: Build and Test
    ...

  native:  ❹
    name: Build and Test (Native)  ❺
    runs-on: ubuntu-22.04  ❻
    permissions:  ❼
      contents: read  ❽
    steps:
      - name: Checkout source code
        uses: actions/checkout@v3  ❾
      - name: Set up GraalVM
        uses: graalvm/setup-graalvm@v1  ❿
        with:
          version: '22.1.0'
          java-version: '17'
          components: 'native-image'
          github-token: ${{ secrets.GITHUB_TOKEN }}
      - name: Build, unit tests and integration tests (native)
        run: |
          chmod +x gradlew
          ./gradlew nativeBuild  ⓫

package:
    name: Package and Publish
    if: ${{ github.ref == 'refs/heads/main' }}
    needs: [ build, native ]  ⓬
    ...
```

❶ Dùng GitHub Container Registry

❷ Tên của image. Nhớ thêm username GitHub của bạn, viết thường toàn bộ.

❸ Để đơn giản, mọi image mới sẽ được gắn tag “latest.”

❹ Định danh duy nhất của job

❺ Tên thân thiện với con người của job

❻ Loại máy job sẽ chạy trên đó

❼ Các quyền cấp cho job

❽ Quyền check out Git repository hiện tại

❾ Check out Git repository hiện tại (quote-function)

❿ Cài và cấu hình GraalVM với Java 17 và component native image

⓫ Compile ứng dụng thành native executable và chạy unit test, integration test

⓬ Job “Package and Publish” chỉ chạy nếu cả hai job trước đó hoàn tất thành công.

> **Lưu ý**
>
> Trong repository mã nguồn đi kèm sách, bạn có thể xem kết quả cuối cùng trong thư mục Chapter16/16-end/quote-function.

Khi xong, commit mọi thay đổi và push lên repository GitHub `quote-function` của bạn để kích hoạt commit stage workflow. Ta sẽ dùng container image do workflow đó publish ở phần sau của chương, nên hãy đảm bảo nó chạy thành công.

Bạn sẽ thấy commit stage của Quote Function chạy lâu hơn khá nhiều so với các ứng dụng khác trong sách. Ở Chương 3 tôi đã viết rằng commit stage nên nhanh, tốt nhất dưới năm phút, để lập trình viên nhận phản hồi nhanh về thay đổi của mình và có thể chuyển sang việc tiếp theo, đúng tinh thần continuous integration. Các bước dùng GraalVM mà ta vừa thêm có thể làm workflow chậm đi quá nhiều. Khi đó, bạn có thể cân nhắc chuyển bước kiểm tra này sang acceptance stage, nơi ta cho phép toàn bộ quy trình lâu hơn.

Phần tiếp theo sẽ trình bày một số lựa chọn để deploy các ứng dụng serverless hiện thực bằng Spring Cloud Function.

#### 16.2.3 Deploy ứng dụng serverless lên cloud

Ứng dụng dùng Spring Cloud Function có thể được deploy theo vài cách khác nhau. Trước hết, vì chúng vẫn là ứng dụng Spring Boot, bạn có thể đóng gói thành artifact JAR hoặc container image rồi deploy tương ứng lên server hoặc container runtime như Docker hay Kubernetes, giống như đã làm ở các chương trước.

Tiếp nữa, khi có Spring Native, bạn còn có lựa chọn compile chúng thành native image và chạy trên server hoặc container runtime. Nhờ thời gian khởi động tức thì và mức tiêu thụ bộ nhớ giảm, bạn cũng có thể deploy các ứng dụng đó lên serverless platform một cách liền mạch. Phần tiếp theo trình bày cách dùng Knative để chạy workload serverless trên Kubernetes.

Spring Cloud Function cũng hỗ trợ deploy ứng dụng lên các FaaS platform đặc thù của nhà cung cấp như AWS Lambda, Azure Functions và Google Cloud Functions. Khi đã chọn platform, bạn có thể thêm adapter tương ứng do framework cung cấp để thực hiện tích hợp. Mỗi adapter hoạt động hơi khác nhau, tùy platform cụ thể và cấu hình cần thiết để tích hợp function với hạ tầng bên dưới. Các adapter của Spring Cloud Function không yêu cầu thay đổi business logic, nhưng có thể cần thêm một ít code để cấu hình tích hợp.

Khi dùng một trong các adapter đó, bạn phải chọn function nào sẽ tích hợp với platform. Nếu chỉ có một function được đăng ký làm bean thì đó là function được dùng. Nếu có nhiều hơn (như trong Quote Function), bạn cần dùng property `spring.cloud .function.definition` để khai báo function nào FaaS platform sẽ quản lý.

> **Lưu ý**
>
> Bạn có thể xem tài liệu chính thức của Spring Cloud Function để biết thêm chi tiết về các adapter Spring Cloud Function cho AWS Lambda, Azure Functions và Google Cloud Functions (**https://spring.io/projects/spring-cloud-function**).

Phần sau sẽ trình bày việc deploy một ứng dụng serverless như Quote Function trên platform dựa trên Kubernetes bằng Knative.

### 16.3 Deploy ứng dụng serverless với Knative

Ở các phần trước, bạn đã tìm hiểu Spring Native và cách dùng nó với Spring Cloud Function để xây dựng ứng dụng serverless. Phần này sẽ hướng dẫn bạn deploy Quote Function lên một serverless platform trên Kubernetes bằng project Knative.

Knative là một “platform dựa trên Kubernetes để deploy và quản lý các workload serverless hiện đại” ([**https://knative.dev**](https://knative.dev/)). Đây là project của CNCF mà bạn có thể dùng để deploy workload container hóa tiêu chuẩn và ứng dụng event-driven. Project mang đến trải nghiệm vượt trội cho lập trình viên và các abstraction cấp cao hơn, giúp việc deploy ứng dụng trên Kubernetes đơn giản hơn.

Bạn có thể quyết định tự vận hành platform Knative trên một Kubernetes cluster hoặc chọn một managed service do nhà cung cấp cloud đưa ra, như VMware Tanzu Application Platform, Google Cloud Run hay Red Hat OpenShift Serverless. Vì tất cả đều dựa trên phần mềm open source và chuẩn mở, bạn có thể chuyển từ Google Cloud Run sang VMware Tanzu Application Platform mà không cần đổi code ứng dụng và chỉ cần thay đổi tối thiểu ở deployment pipeline.

Project Knative gồm hai thành phần chính: Serving và Eventing.

- *Knative Serving* dùng để chạy workload serverless trên Kubernetes. Nó lo autoscaling, networking, revision và deployment strategy, để kỹ sư tập trung vào business logic của ứng dụng.
- *Knative Eventing* cung cấp khả năng quản lý việc tích hợp ứng dụng với event source và sink dựa trên đặc tả CloudEvents, trừu tượng hóa các backend như RabbitMQ hay Kafka.

Trọng tâm của ta là dùng Knative Serving để chạy workload serverless mà vẫn tránh vendor lock-in.

> **Lưu ý**
>
> Ban đầu, Knative còn có thành phần thứ ba tên là “Build”, về sau trở thành một sản phẩm độc lập, đổi tên thành Tekton ([**https://tekton.dev**](https://tekton.dev/)) và được tặng cho Continuous Delivery Foundation ([**https://cd.foundation**](https://cd.foundation/)). Tekton là framework Kubernetes-native để xây dựng deployment pipeline hỗ trợ continuous delivery. Ví dụ, bạn có thể dùng Tekton thay cho GitHub Actions.

Phần này sẽ chỉ cách thiết lập môi trường phát triển local gồm cả Kubernetes và Knative. Sau đó tôi sẽ giới thiệu manifest Knative, dùng để khai báo desired state cho ứng dụng serverless, và chỉ cách apply chúng vào Kubernetes cluster.

#### 16.3.1 Thiết lập platform Knative local

Vì Knative chạy trên Kubernetes, trước tiên ta cần một cluster. Hãy tạo một cluster bằng minikube theo cùng cách đã dùng xuyên suốt sách. Mở cửa sổ Terminal và chạy lệnh sau:

```bash
$ minikube start --profile knative
```

Tiếp theo, ta có thể cài Knative. Để đơn giản, tôi đã gom các lệnh cần thiết vào một script có trong repository mã nguồn đi kèm sách. Từ thư mục Chapter16/16-end/polar-deployment/kubernetes/development, sao chép file install-knative.sh vào đúng đường dẫn đó trong repository Polar Deployment của bạn (`polar-deployment`).

Sau đó mở cửa sổ Terminal, vào thư mục vừa sao chép script đến, và chạy lệnh sau để cài Knative lên Kubernetes cluster local:

```bash
$ ./install-knative.sh
```

Bạn cứ mở file và xem các chỉ dẫn trước khi chạy. Bạn có thể tìm thêm thông tin về việc cài Knative trên website của project (**https://knative.dev/docs/install**).

> **Lưu ý**
>
> Trên macOS và Linux, bạn có thể cần cấp quyền thực thi cho script bằng lệnh `chmod +x install-knative.sh`.

Project Knative cung cấp một CLI tiện lợi để tương tác với các resource Knative trong Kubernetes cluster. Hướng dẫn cài đặt có ở mục A.4 của phụ lục A. Ở phần tiếp theo tôi sẽ chỉ cách deploy Quote Function bằng Knative CLI.

#### 16.3.2 Deploy ứng dụng bằng Knative CLI

Knative cung cấp vài lựa chọn khác nhau để deploy ứng dụng. Ở production, ta sẽ muốn bám theo cấu hình declarative như đã làm với deployment Kubernetes tiêu chuẩn và dựa vào luồng GitOps để reconcile desired state (trong Git repository) với actual state (trong Kubernetes cluster).

Khi thử nghiệm hoặc làm việc local, ta cũng có thể tận dụng Knative CLI để deploy ứng dụng theo kiểu imperative. Từ cửa sổ Terminal, chạy lệnh sau để deploy Quote Function. Container image là image do commit stage workflow định nghĩa ở trên publish. Nhớ thay `<your_ github_username>` bằng username GitHub của bạn viết thường:

```bash
$ kn service create quote-function \
    --image ghcr.io/<your_github_username>/quote-function \
    --port 9102
```

Bạn có thể xem hình 16.3 để biết mô tả của lệnh.

![Hình 16.3. Lệnh Knative tạo Service từ container image. Knative sẽ lo tạo mọi resource cần thiết để deploy ứng dụng trên Kubernetes.](images/16-serverless-graalvm-and-knative/fig-03.png)

*Hình 16.3. Lệnh Knative tạo Service từ container image. Knative sẽ lo tạo mọi resource cần thiết để deploy ứng dụng trên Kubernetes.*

Lệnh này sẽ khởi tạo service mới `quote-function` trong namespace `default` trên Kubernetes. Nó trả về URL công khai mà qua đó ứng dụng được expose, trong một thông điệp như sau:

```text
Creating service 'quote-function' in namespace 'default':

  0.045s The Route is still working to reflect the latest desired specification.
  0.096s Configuration "quote-function" is waiting for a Revision to become ready.
  3.337s ...
  3.377s Ingress has not yet been reconciled.
  3.480s Waiting for load balancer to be ready
  3.660s Ready to serve.

Service 'quote-function' created to latest revision 'quote-function-00001' is available at URL:
http://quote-function.default.127.0.0.1.sslip.io
```

Hãy thử nghiệm! Trước tiên ta cần mở một tunnel vào cluster bằng minikube. Lần đầu chạy lệnh này, bạn có thể được yêu cầu nhập mật khẩu máy để cho phép tạo tunnel vào cluster:

```bash
$ minikube tunnel --profile knative
```

Sau đó mở cửa sổ Terminal mới và gọi ứng dụng ở endpoint gốc để lấy danh sách đầy đủ các câu trích. URL cần gọi chính là URL do lệnh trước trả về (`http:/ /quote-function.default.127.0.0.1.sslip.io`), có định dạng `<service-name>.<namespace>.<domain>`:

```bash
$ http http://quote-function.default.127.0.0.1.sslip.io
```

Vì đang làm việc local, tôi đã cấu hình Knative dùng sslip.io, một dịch vụ DNS mà “khi được truy vấn bằng một hostname có nhúng địa chỉ IP, sẽ trả về địa chỉ IP đó.” Ví dụ, hostname `127.0.0.1.sslip.io` sẽ được phân giải thành địa chỉ IP `127.0.0.1`. Vì ta đã mở tunnel vào cluster, các request đến `127.0.0.1` sẽ được cluster xử lý, tại đó Knative định tuyến chúng đến đúng service.

Knative lo việc scale ứng dụng mà không cần cấu hình gì thêm. Với mỗi request, nó xác định có cần thêm instance hay không. Khi một instance nhàn rỗi trong một khoảng thời gian nhất định (mặc định 30 giây), Knative sẽ tắt nó. Nếu không nhận được request nào trong hơn 30 giây, Knative sẽ scale ứng dụng về không, nghĩa là không còn instance Quote Function nào đang chạy.

Khi rốt cuộc có request mới, Knative khởi động một instance mới và dùng nó xử lý request. Nhờ Spring Native, thời gian khởi động của Quote Function gần như tức thì, nên người dùng và client không phải chờ lâu như với ứng dụng JVM tiêu chuẩn. Tính năng mạnh mẽ này cho phép bạn tối ưu chi phí và chỉ trả cho những gì mình dùng và cần.

Dùng platform open source như Knative có lợi thế là cho phép chuyển ứng dụng sang nhà cung cấp cloud khác mà không cần đổi code. Chưa hết! Bạn thậm chí có thể dùng nguyên deployment pipeline đó, hoặc chỉ sửa đổi chút ít. Phần tiếp theo sẽ chỉ cách định nghĩa Knative Service theo kiểu declarative qua manifest YAML, đây là cách được khuyến nghị cho production.

Trước khi đi tiếp, đảm bảo bạn đã xóa instance Quote Function đã tạo trước đó:

```bash
$ kn service delete quote-function
```

#### 16.3.3 Deploy ứng dụng bằng manifest Knative

Kubernetes là hệ thống mở rộng được. Ngoài các object dựng sẵn như Deployment và Pod, ta có thể định nghĩa object riêng qua Custom Resource Definition (CRD). Đó là chiến lược mà nhiều công cụ xây trên Kubernetes sử dụng, trong đó có Knative.

Một trong những lợi ích của Knative là developer experience tốt hơn và khả năng khai báo desired state cho ứng dụng theo cách đơn giản, ít dài dòng hơn. Thay vì phải làm việc với Deployment, Service và Ingress, ta có thể làm việc với một loại resource duy nhất: Knative Service.

> **Lưu ý**
>
> Xuyên suốt sách, tôi gọi các ứng dụng là *service*. Knative cung cấp cách mô hình hóa một ứng dụng trong một khai báo resource duy nhất: Knative Service. Thoạt đầu, cách đặt tên có thể không rõ ràng lắm, vì đã có kiểu Service dựng sẵn của Kubernetes. Thực ra, lựa chọn của Knative rất trực quan vì nó ánh xạ một-một khái niệm kiến trúc với khái niệm deployment.

Hãy xem Knative Service trông thế nào. Mở project Quote Function (quote-function), tạo thư mục mới “knative”. Sau đó, tạo file mới kservice.yml bên trong để khai báo desired state của Knative Service cho Quote Function. Nhớ thay `<your_github_username>` bằng username GitHub của bạn viết thường.

**Listing 16.13 Manifest Knative Service cho Quote Function**

```yaml
apiVersion: serving.knative.dev/v1  ❶
kind: Service  ❷
metadata:
  name: quote-function  ❸
spec:
  template:
    spec:
      containers:
        - name: quote-function  ❹
          image: ghcr.io/<your_github_username>/quote-function  ❺
          ports:
            - containerPort: 9102  ❻
          resources:  ❼
            requests:
              cpu: '0.1'
              memory: '128Mi'
            limits:
              cpu: '2'
              memory: '512Mi'
```

❶ Phiên bản API cho các object Knative Serving

❷ Loại object cần tạo

❸ Tên của Service

❹ Tên container

❺ Image dùng để chạy container. Nhớ điền username GitHub của bạn.

❻ Port do container expose

❼ Cấu hình CPU và bộ nhớ cho container

Giống mọi resource Kubernetes khác, bạn có thể apply manifest Knative Service vào cluster bằng `kubectl apply -f <manifest-file>` hoặc qua luồng tự động như ta đã làm với Argo CD ở chương trước. Trong ví dụ này, ta sẽ dùng Kubernetes CLI.

Mở cửa sổ Terminal, vào project Quote Function (quote-function), và chạy lệnh sau để deploy Quote Function từ manifest Knative Service:

```bash
$ kubectl apply -f knative/kservice.yml
```

Dùng Kubernetes CLI, bạn có thể lấy thông tin về mọi Knative Service đã tạo và URL của chúng bằng lệnh sau (kết quả hiển thị chỉ là một phần, cho vừa trang):

```text
$ kubectl get ksvc

NAME             URL                                                READY
quote-function   http://quote-function.default.127.0.0.1.sslip.io   True
```

Hãy kiểm tra ứng dụng đã được deploy đúng bằng cách gửi HTTP request đến endpoint gốc. Nếu tunnel mở trước đó không còn hoạt động, chạy `minikube tunnel --profile knative` trước khi gọi ứng dụng:

```bash
$ http http://quote-function.default.127.0.0.1.sslip.io
```

Knative cung cấp một lớp trừu tượng trên Kubernetes. Tuy nhiên, bên dưới nó vẫn chạy Deployment, ReplicaSet, Pod, Service và Ingress. Nghĩa là bạn có thể dùng mọi kỹ thuật đã học ở các chương trước. Ví dụ, bạn có thể cấu hình Quote Function qua ConfigMap và Secret:

```text
$ kubectl get pod

NAME                                                  READY   STATUS
pod/quote-function-00001-deployment-c6978b588-llf9w   2/2     Running
```

Nếu chờ 30 giây rồi kiểm tra các Pod đang chạy trong Kubernetes cluster local, bạn sẽ thấy không còn Pod nào, vì Knative đã scale ứng dụng về không do không hoạt động:

```text
$ kubectl get pod
No resources found in default namespace.
```

Giờ thử gửi request mới đến ứng dụng bằng `http http://quote-function.default.127.0.0.1.sslip.io`. Knative sẽ lập tức dựng một Pod mới cho Quote Function để trả lời request:

```text
$ kubectl get pod

NAME                                              READY   STATUS
quote-function-00001-deployment-c6978b588-f49x8   2/2     Running
```

Khi test xong, bạn có thể gỡ ứng dụng bằng `kubectl delete -f knative/kservice.yml`. Cuối cùng, bạn có thể dừng và xóa cluster local bằng lệnh sau:

```bash
$ minikube stop --profile knative
$ minikube delete --profile knative
```

Resource Knative Service đại diện cho toàn bộ một service ứng dụng. Nhờ abstraction này, ta không còn phải làm việc trực tiếp với Deployment, Service và Ingress. Knative lo tất cả. Nó tạo và quản lý chúng ở bên trong, giải phóng ta khỏi việc xử lý các resource cấp thấp của Kubernetes. Theo mặc định, Knative thậm chí có thể expose ứng dụng ra ngoài cluster mà không cần cấu hình resource Ingress, cung cấp trực tiếp cho bạn URL để gọi ứng dụng.

Nhờ các tính năng tập trung vào developer experience và năng suất, Knative có thể dùng để chạy và quản lý mọi loại workload trên Kubernetes, chỉ giới hạn chức năng scale-to-zero cho những ứng dụng có hỗ trợ (ví dụ dùng Spring Native). Ta hoàn toàn có thể chạy cả hệ thống Polar Bookshop trên Knative. Ta có thể dùng annotation `autoscaling.knative.dev/minScale` để đánh dấu những ứng dụng không muốn bị scale về không:

```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: catalog-service
  annotations:
    autoscaling.knative.dev/minScale: "1"  ❶
...
```

❶ Đảm bảo Service này không bao giờ bị scale về không

Knative mang lại developer experience tốt đến mức nó đang trở thành abstraction de facto khi deploy workload trên Kubernetes, không chỉ cho serverless mà cả các ứng dụng container hóa tiêu chuẩn. Mỗi khi cấp phát một Kubernetes cluster mới, Knative là thứ đầu tiên tôi cài. Nó cũng là phần nền tảng của các platform như Tanzu Community Edition, Tanzu Application Platform, Red Hat OpenShift và Google Cloud Run.

> **Lưu ý**
>
> Tanzu Community Edition ([**https://tanzucommunityedition.io**](https://tanzucommunityedition.io/)) là một Kubernetes platform mang lại developer experience tuyệt vời trên nền Knative. Nó open source và dùng miễn phí.

Một tính năng tuyệt vời khác của Knative là lựa chọn trực quan, thân thiện với lập trình viên để áp dụng các deployment strategy như blue/green deployment, canary deployment hay A/B deployment, tất cả qua cùng một resource Knative Service. Hiện thực các chiến lược đó bằng Kubernetes thuần sẽ tốn rất nhiều công việc thủ công. Còn Knative hỗ trợ sẵn chúng.

> **Lưu ý**
>
> Để biết thêm về ứng dụng serverless và Knative, bạn có thể xem tài liệu chính thức ([**https://knative.dev**](https://knative.dev/)). Ngoài ra, tôi khuyên bạn xem vài cuốn sách trong danh mục Manning về chủ đề này: *Knative in Action* của Jacques Chester (Manning, 2021; [**https://www.manning .com/books/knative-in-action**](https://www.manning.com/books/knative-in-action)) và *Continuous Delivery for Kubernetes* của Mauricio Salatino ([**www.manning.com/books/continuous-delivery-for-kubernetes**](http://www.manning.com/books/continuous-delivery-for-kubernetes)).

Polar Labs

Bạn cứ áp dụng những gì đã học trong các phần cuối cho Quote Service.

1. Định nghĩa commit stage workflow, gồm các bước compile và test ứng dụng dưới dạng native executable.
2. Push thay đổi lên GitHub, và đảm bảo workflow hoàn tất thành công, publish container image cho ứng dụng của bạn.
3. Deploy Quote Service lên Kubernetes qua Knative CLI.
4. Deploy Quote Service lên Kubernetes qua Kubernetes CLI từ manifest Knative Service.

Bạn có thể xem thư mục Chapter16/16-end trong code repository đi kèm sách để kiểm tra kết quả cuối cùng (**https://github.com/ThomasVitale/cloud-native-spring-in-action**).

### Tóm tắt

- Bằng cách thay distribution OpenJDK tiêu chuẩn bằng GraalVM làm runtime environment cho ứng dụng Java, bạn có thể tăng hiệu năng và hiệu quả của chúng, nhờ công nghệ tối ưu mới để thực hiện JIT compilation (GraalVM compiler).
- Điều khiến GraalVM đột phá và phổ biến trong bối cảnh serverless là chế độ Native Image.
- Thay vì compile code Java thành bytecode và dựa vào JVM để thông dịch, chuyển thành machine code lúc runtime, GraalVM đưa ra công nghệ mới (Native Image builder) để compile ứng dụng Java trực tiếp thành machine code, thu được native executable hay native image.
- Ứng dụng Java compile thành native image có thời gian khởi động nhanh hơn, mức tiêu thụ bộ nhớ tối ưu và hiệu năng đỉnh tức thì, khác với các lựa chọn JVM.
- Mục tiêu chính của Spring Native là giúp compile bất kỳ ứng dụng Spring nào thành native executable bằng GraalVM mà không cần đổi code.
- Spring Native cung cấp hạ tầng AOT (được gọi từ một Gradle/ Maven plugin chuyên trách) để đóng góp mọi cấu hình cần thiết cho GraalVM AOT-compile các class của Spring.
- Có hai cách compile ứng dụng Spring Boot thành native executable. Cách thứ nhất tạo ra file thực thi đặc thù cho hệ điều hành và chạy ứng dụng trực tiếp trên máy. Cách thứ hai dựa vào Buildpacks để container hóa native executable và chạy trên container runtime như Docker.
- Serverless là một lớp trừu tượng nữa nằm trên máy ảo và container, chuyển thêm nhiều trách nhiệm từ team sản phẩm sang platform.
- Theo mô hình serverless computing, lập trình viên tập trung hiện thực business logic cho ứng dụng.
- Ứng dụng serverless được kích hoạt bởi một request đến hoặc một event cụ thể. Ta gọi các ứng dụng đó là request-driven hoặc event-driven.
- Ứng dụng dùng Spring Cloud Function có thể được deploy theo vài cách khác nhau.
- Khi có Spring Native, bạn còn có thể compile ứng dụng thành native image và chạy trên server hoặc container runtime. Nhờ thời gian khởi động tức thì và mức tiêu thụ bộ nhớ giảm, bạn có thể deploy các ứng dụng đó lên Knative một cách liền mạch.
- Knative là một “platform dựa trên Kubernetes để deploy và quản lý các workload serverless hiện đại” ([**https://knative.dev**](https://knative.dev/)). Bạn có thể dùng nó để deploy workload container hóa tiêu chuẩn và ứng dụng event-driven.
- Project Knative mang đến trải nghiệm vượt trội cho lập trình viên và các abstraction cấp cao hơn, giúp việc deploy ứng dụng trên Kubernetes đơn giản hơn.
- Knative mang lại developer experience tốt đến mức nó đang trở thành abstraction de facto khi deploy workload trên Kubernetes, không chỉ cho serverless mà cả các ứng dụng container hóa tiêu chuẩn.
