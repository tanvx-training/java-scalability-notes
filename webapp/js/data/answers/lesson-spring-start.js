// Đáp án mẫu cho câu tự kiểm — track Đọc Spring Start Here (spring-start).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "sh-w1-1": {
    a: "Chương 15 dùng lại ví dụ của chương 9 và chương 14, trong đó chương 9 (web scope) là tiền đề cho ví dụ unit test. Vì chương 14 viết lại chương 13 bằng Spring Data, còn chương 13 dùng lại code của chương 12, nên muốn tới được chương 15 thì không được bỏ chương 9 và phải học liên tiếp cả ba chương 12, 13, 14. Khi quỹ thời gian bị cắt, chỉ rút gọn nửa sau của lộ trình, tức tuần 4 đến 7, bằng cách chỉ chạy project mẫu thay vì gõ lại toàn bộ; tuần 1 đến 3 phải giữ nguyên tuyệt đối, vì các tuần này chứa chương 2 đến 5, nơi mỗi chương xây trực tiếp trên chương trước và không được nhảy cóc.",
    k: [
      "Chương 15 dùng lại ví dụ của chương 9 và chương 14",
      "Không bỏ được chương 9, và 12, 13, 14 phải học liên tiếp (13 dùng code của 12, 14 viết lại 13)",
      "Chỉ rút gọn tuần 4 đến 7 bằng cách chạy project mẫu thay vì gõ lại",
      "Giữ nguyên tuyệt đối tuần 1 đến 3",
    ],
  },
  "sh-w1-2": {
    a: "Với chương 2, bước 4 gợi ý hai cách phá: xóa `@Configuration` khỏi class cấu hình, hoặc khai báo hai bean cùng kiểu rồi gọi `getBean(Parrot.class)`. Cách thứ hai làm lộ ra `NoUniqueBeanDefinitionException`, vì Spring không thể đoán cần trả về bean nào khi context có nhiều bean cùng kiểu; thông báo của exception này cần được tự đọc kỹ trước khi tra cứu ở nơi khác. Trong mục 8, bẫy là hệ quả của cơ chế proxy ở chương 6 là bẫy số 5: gọi một method `@Transactional` từ chính class chứa nó. Lời gọi nội bộ như vậy không đi qua proxy nên transaction không có tác dụng; cách sửa là tách method đó sang một bean khác.",
    k: [
      "Hai cách: xóa `@Configuration`, hoặc khai báo hai bean cùng kiểu rồi `getBean(Parrot.class)`",
      "Exception cần đọc: `NoUniqueBeanDefinitionException`",
      "Bẫy do proxy: gọi method `@Transactional` từ chính class đó thì transaction không có tác dụng",
      "Cách sửa: tách method sang bean khác để lời gọi đi qua proxy",
    ],
  },
  "sh-w1-3": {
    a: "Thứ bị đảo ngược là **quyền kiểm soát việc thực thi**. Trong Java thuần, ứng dụng tự kiểm soát việc thực thi bằng code của chính nó và gọi tới các dependency; với inversion of control, quyền đó được trao cho framework, tức là chính dependency (Spring) quay lại kiểm soát ứng dụng và code của nó theo cấu hình đã viết. Chữ kiểm soát ở đây chỉ những hành động cụ thể như tạo một instance hoặc gọi một method. Bốn mảnh của Spring framework là Spring Core, Spring MVC, Spring Data Access và Spring testing; tuần 2 dùng Spring Core, cụ thể là Spring context, tức IoC container cho phép Spring quản lý các instance của ứng dụng.",
    k: [
      "Java thuần: ứng dụng tự điều khiển việc thực thi và gọi dependency; IoC: framework điều khiển ứng dụng",
      "Kiểm soát nghĩa là tạo instance và gọi method",
      "Tuần 2 dùng Spring Core, cụ thể là Spring context (IoC container)",
    ],
  },
  "sh-w1-4": {
    a: "Đó là kịch bản thứ ba: phải tùy chỉnh các thành phần của framework nhiều đến mức viết nhiều code hơn so với khi không dùng nó. Mục 1.4.3 kết luận rằng khi rơi vào cảnh này thì có lẽ đã chọn sai framework và nên tìm lựa chọn thay thế, hoặc không nên dùng framework nào cả. Với server-less function, lập luận của mục 1.4.1 xoay quanh **footprint**, tức dung lượng lưu trữ mà các file của ứng dụng chiếm: ứng dụng deploy trong container phải dễ bị hủy và tạo lại nhanh nhất có thể, nên làm nó nhỏ hơn giúp tiết kiệm thời gian khởi tạo. Server-less function là ứng dụng nhỏ xíu deploy trong container nên cần tránh thêm framework nhiều nhất có thể, và chính vì nhỏ như vậy nên nhiều khả năng nó cũng không cần framework.",
    k: [
      "Kịch bản 3 (tùy chỉnh quá nhiều): có thể đã chọn sai framework, nên tìm lựa chọn thay thế",
      "Footprint là dung lượng các file ứng dụng chiếm; container cần hủy và tạo lại nhanh",
      "Server-less function nhỏ xíu nên tránh thêm framework, và nhiều khả năng cũng không cần framework",
    ],
  },
  "sh-w2-1": {
    a: "Instance `Parrot` được tạo bằng `new` ngay trong `main`, còn context ở Listing 2.6 là một `AnnotationConfigApplicationContext` rỗng; hai thứ chưa liên quan gì đến nhau. Spring chỉ nhìn thấy những instance được thêm vào context của nó, và ở thời điểm này chưa có chỉ thị nào (method `@Bean`, stereotype annotation hay `registerBean()`) bảo Spring thêm `Parrot` vào. Nếu xóa dependency `spring-context` khỏi `pom.xml`, lỗi xuất hiện ngay ở bước biên dịch: class `AnnotationConfigApplicationContext` nằm trong các file jar mà Maven kéo về nhờ dependency đó, nên khi thiếu nó trình biên dịch không tìm thấy class này và chương trình chưa kịp chạy.",
    k: [
      "`new Parrot()` chỉ tạo đối tượng Java thường; context đang rỗng và không biết gì về nó",
      "Spring chỉ thấy những instance được thêm vào context",
      "Thiếu `spring-context` thì lỗi ở bước biên dịch vì không tìm thấy class `AnnotationConfigApplicationContext`",
    ],
  },
  "sh-w2-2": {
    a: "Tên bean mặc định lấy từ tên method `@Bean`, nên đổi `parrot2()` thành `getParrot2()` là đổi luôn tên bean thành `getParrot2`. Mọi chỗ tham chiếu bean theo tên cũ sẽ hỏng, trước hết là lời gọi `context.getBean(\"parrot2\", Parrot.class)` ở Listing 2.15 vì context không còn bean nào tên `parrot2`; tên bean chỉ là một chuỗi nên lỗi chỉ lộ ra khi chạy. Đây cũng là lý do sách đặt tên method `@Bean` bằng danh từ chứ không dùng động từ. `@Bean` thêm được bean kiểu `String` vì instance được tạo trong thân method và class của nó không cần thuộc về ứng dụng; stereotype annotation thì phải gắn lên chính class, mà `String` không phải class do ứng dụng sở hữu nên không sửa được để gắn annotation.",
    k: [
      "Tên bean bằng tên method `@Bean`, nên bean đổi tên thành `getParrot2`",
      "Mọi chỗ lấy bean theo tên `parrot2` hỏng, ví dụ `getBean(\"parrot2\", Parrot.class)`",
      "`@Bean` trả về instance bất kỳ tạo trong thân method, kể cả của class không thuộc ứng dụng",
      "Stereotype annotation phải gắn lên class, mà không sửa được class `String`",
    ],
  },
  "sh-w2-3": {
    a: "Stereotype annotation được gắn lên class, và Spring tạo đúng một instance của class được đánh dấu rồi thêm vào context, nên với cách này chỉ thêm được một instance của mỗi class; còn ở mục trước mỗi method `@Bean` là một bean riêng với tên riêng nên có thể có ba bean `Parrot`. `@ComponentScan` cần biết **nơi tìm** các class được đánh dấu, tức các package khai qua thuộc tính `basePackages`, vì mặc định Spring không tìm kiếm class mang stereotype annotation. `@Bean` không cần điều đó vì method nằm ngay trong class cấu hình đã được truyền cho context. Thiếu `@ComponentScan`, hoặc `basePackages` trỏ sai package, thì bean không bao giờ vào context.",
    k: [
      "Annotation gắn trên class và Spring chỉ tạo một instance cho mỗi class được đánh dấu",
      "`@Bean` thì mỗi method là một bean có tên riêng nên thêm được nhiều instance cùng kiểu",
      "`@ComponentScan` cần `basePackages`: package chứa các class được đánh dấu",
      "Mặc định Spring không quét stereotype annotation; `@Bean` nằm sẵn trong class cấu hình",
    ],
  },
  "sh-w2-4": {
    a: "Cách thêm bean theo lập trình bằng `registerBean()` là cách cho phép quyết định lúc chạy: đó là một lời gọi method trên instance context, nên có thể đặt trong nhánh `if/else` để đăng ký bean này hay bean khác tùy cấu hình, điều mà `@Bean` và stereotype annotation không diễn đạt được. Cách này chỉ có từ Spring 5 và chỉ nên dùng khi hai cách kia không đáp ứng được nhu cầu. Với bean `DataSource` lấy từ library bên ngoài thì dùng `@Bean`: class đó không thuộc ứng dụng nên không thể sửa để gắn stereotype annotation, trong khi method `@Bean` cho toàn quyền tạo và cấu hình instance rồi Spring thêm nguyên trạng vào context. Quy tắc chung của sách là dùng stereotype annotation cho class của chính ứng dụng, và dùng `@Bean` khi không thể thêm bean bằng cách khác.",
    k: [
      "`registerBean()` gọi trên instance context lúc runtime, đặt được trong `if/else`; có từ Spring 5",
      "`DataSource` của library: dùng `@Bean` vì không sửa được class để gắn stereotype annotation",
      "`@Bean` cho toàn quyền tạo và cấu hình instance trong thân method",
      "`registerBean()` không phải mặc định: chỉ dùng khi hai cách annotation không đủ",
    ],
  },
  "sh-w3-1": {
    a: "Dòng \"Parrot created\" chỉ in ra đúng một lần. Con số đó bác bỏ suy nghĩ rằng gọi trực tiếp `parrot()` từ trong `person()` sẽ tạo thêm một instance `Parrot` thứ hai: Spring quản lý việc tạo bean, nên nếu bean đã tồn tại trong context thì nó trả về chính bean đó mà không chuyển tiếp lời gọi tới method `@Bean`, còn nếu chưa có thì mới tạo rồi trả về tham chiếu. Kết quả là `Person` trỏ tới đúng bean parrot đang nằm trong context, và method `parrot()` chỉ thực sự chạy một lần. Từ Spring phiên bản 4.3, một class chỉ có một constructor được phép bỏ hẳn annotation `@Autowired` trên constructor đó.",
    k: [
      "In đúng một lần",
      "Bác bỏ việc gọi `parrot()` trong `person()` tạo ra instance `Parrot` thứ hai",
      "Bean đã có trong context thì Spring trả về bean đó, không gọi lại method `@Bean`",
      "Bỏ được `@Autowired` khi chỉ có một constructor từ Spring 4.3",
    ],
  },
  "sh-w3-2": {
    a: "Ứng dụng thất bại khi định danh của tham số không khớp tên bean nào trong context, đồng thời không bean nào là primary và cũng không dùng `@Qualifier`; exception khi đó phàn nàn rằng context chứa nhiều bean cùng kiểu và Spring không biết chọn bean nào. Hai lối ra đứng trước nó là đánh dấu một bean bằng `@Primary` làm lựa chọn mặc định, hoặc chỉ định tường minh bằng `@Qualifier`. Circular dependency ném `BeanCurrentlyInCreationException`, kết thúc bằng câu \"Is there an unresolvable circular reference?\". `NoUniqueBeanDefinitionException` của tuần 2 là chuyện có quá nhiều ứng viên và gỡ được bằng tên bean, `@Primary` hay `@Qualifier`; còn exception này báo Spring không thể tạo bean vì hai bean chờ nhau, và không annotation nào gỡ được: phải viết lại code để loại bỏ vòng phụ thuộc.",
    k: [
      "Thất bại khi tên tham số không khớp bean nào, không có bean primary và không dùng `@Qualifier`",
      "Hai lối ra: `@Primary` (mặc định) và `@Qualifier` (chỉ định tường minh)",
      "Circular dependency: `BeanCurrentlyInCreationException`, hỏi về unresolvable circular reference",
      "`NoUniqueBeanDefinitionException` là thừa ứng viên; vòng phụ thuộc thì phải viết lại code",
    ],
  },
  "sh-w3-3": {
    a: "Đối tượng không được đưa vào Spring context là `Comment`, class model của thiết kế. Tiêu chí là câu hỏi đối tượng này có cần được framework quản lý không; vì ở đây tính năng Spring duy nhất được dùng là DI, một đối tượng chỉ cần vào context khi nó có dependency cần inject từ context hoặc chính nó là một dependency, mà `Comment` không thuộc trường hợp nào. Thêm nó vào chỉ làm ứng dụng khó bảo trì và kém hiệu năng hơn, tức là over-engineer. Về hai lối ra của mục 4.2.2: `@Primary` đánh dấu một implementation làm mặc định nên Spring luôn inject đúng cái đó, còn `@Qualifier` đặt tên cho từng implementation rồi chỉ định theo tên tại từng điểm inject. Vì vậy `@Qualifier` mới hợp khi các đối tượng khác nhau cần các implementation khác nhau của cùng một contract.",
    k: [
      "`Comment` không vào context",
      "Tiêu chí: có cần framework quản lý không; ở đây là có dependency cần inject hoặc là một dependency",
      "`@Primary` chọn một implementation mặc định cho mọi nơi",
      "`@Qualifier` đặt tên và chọn theo từng điểm inject, hợp khi mỗi đối tượng cần implementation khác",
    ],
  },
  "sh-w3-4": {
    a: "Đầu ra của ứng dụng không đổi một chữ nào. `@Component`, `@Service` và `@Repository` đều là stereotype annotation và đều chỉ thị Spring làm đúng một việc: tạo một instance của class được chú thích rồi thêm vào context, nên với framework thì việc đổi annotation không tạo ra khác biệt nào lúc chạy. Thứ nhận được là giá trị cho người đọc code: trách nhiệm của đối tượng được đánh dấu tường minh, ở đây là repository, tức đối tượng quản lý việc lưu trữ bền vững dữ liệu, nhờ đó thiết kế class dễ hiểu hơn. Với một class không phải service (triển khai use case) cũng không phải repository, tức là nơi Spring không cung cấp annotation riêng cho trách nhiệm đó, thì tiếp tục dùng `@Component`.",
    k: [
      "Đầu ra không đổi",
      "Cả ba đều là stereotype annotation: Spring tạo instance và thêm vào context như nhau",
      "Khác biệt chỉ là đánh dấu tường minh trách nhiệm cho người đọc code",
      "Class không phải service hay repository thì tiếp tục dùng `@Component`",
    ],
  },
  "sh-w4-1": {
    a: "Bằng chứng là dòng \"CommentService instance created!\" in ra từ constructor của `CommentService`: class `Main` chỉ khởi tạo Spring context và không dùng bean ở đâu cả, vậy mà dòng này vẫn xuất hiện, vì mặc định Spring tạo mọi singleton bean ngay khi khởi tạo context (eager). Mục 5.1.3 nêu hai ưu điểm của eager. Thứ nhất là hiệu năng: các instance đã có sẵn trong context nên framework khỏi phải kiểm tra instance đã tồn tại chưa rồi mới tạo mỗi khi một bean ủy quyền cho bean khác, như lazy buộc phải làm. Thứ hai là phát hiện lỗi sớm: nếu framework không tạo được một bean thì vấn đề lộ ra ngay khi khởi động ứng dụng, còn với lazy chỉ lộ ra lúc ứng dụng đang chạy và đi tới đúng điểm cần tạo bean đó.",
    k: [
      "Dòng \"CommentService instance created!\" từ constructor vẫn in dù `Main` chỉ tạo context",
      "Eager: hiệu năng tốt hơn vì không phải kiểm tra và tạo instance khi bean ủy quyền cho nhau",
      "Eager: lỗi tạo bean lộ ngay lúc khởi động, lazy thì chỉ lộ khi đang chạy",
    ],
  },
  "sh-w4-2": {
    a: "Đó là dòng 3 của Bảng 5.1, nói về thời điểm tạo instance: với singleton có thể cấu hình Spring tạo instance khi context được nạp hoặc khi bean được tham chiếu lần đầu (eager hay lazy), còn với prototype framework luôn tạo instance vào lúc bean được tham chiếu. Ở Listing 5.9, `getBean()` phải nằm trong `sendComment()` vì mỗi lời gọi method cần một instance `CommentProcessor` riêng. `CommentService` là singleton nên Spring chỉ inject dependency của nó đúng một lần lúc tạo bean; nếu `@Autowired` thẳng `CommentProcessor` vào một field thì chỉ có một instance dùng chung cho mọi lời gọi, và với nhiều thread sẽ quay lại đúng race condition của singleton. Thứ được inject vào field là `ApplicationContext`, để mỗi lần gọi lấy ra một instance mới.",
    k: [
      "Dòng 3: singleton chọn được tạo lúc nạp context hay lúc tham chiếu lần đầu; prototype luôn tạo khi tham chiếu",
      "Mỗi lời gọi `sendComment()` cần một instance `CommentProcessor` mới",
      "Singleton chỉ được inject dependency một lần, nên field sẽ giữ mãi một instance và gây race condition",
    ],
  },
  "sh-w4-3": {
    a: "`proceed()` được thiết kế để ném ra một `Throwable`, tức bất kỳ exception nào đến từ method bị chặn. Vì vậy method của aspect phải khai `throws Throwable` trong chữ ký nếu muốn lan truyền tiếp, hoặc tự xử lý bằng khối try-catch-finally. Ở Listing 6.9, `main()` in ra \"FAILED\" trong khi `publishComment()` thật sự trả về \"SUCCESS\": aspect gọi `proceed()` với một mảng tham số khác, ghi log giá trị \"SUCCESS\" mà method thật trả về, rồi trả cho bên gọi một giá trị khác. Bên gọi không hề biết điều này, và đó là lý do sách dặn cẩn thận: aspect đủ mạnh để che giấu mã quan trọng và làm ứng dụng khó bảo trì hơn.",
    k: [
      "`proceed()` ném `Throwable`: mọi exception từ method bị chặn",
      "Method aspect phải khai `throws Throwable` (hoặc tự bắt bằng try-catch)",
      "`main()` in \"FAILED\" trong khi `publishComment()` trả về \"SUCCESS\"",
      "Aspect thay được cả tham số lẫn giá trị trả về mà bên gọi không biết",
    ],
  },
  "sh-w4-4": {
    a: "`@AfterReturning` không được gọi khi method bị chặn ném exception, vì nó chỉ chạy sau khi method trả về thành công. `@After` thì vẫn được gọi, bất kể method trả về thành công hay ném exception; `@AfterThrowing` được gọi đúng trong trường hợp có exception và nhận instance exception làm tham số; còn `@Before` đã chạy xong trước khi method thực thi. Khi `SecurityAspect` mang `@Order(1)` và `LoggingAspect` mang `@Order(2)`, dòng đầu tiên là \"Security Aspect: Calling the intercepted method\" và dòng cuối cùng là \"Security Aspect: Method executed and returned SUCCESS\". Số nhỏ hơn thực thi sớm hơn nên `SecurityAspect` chặn lời gọi trước, ủy quyền cho `LoggingAspect` rồi tới method thật, và là aspect cuối cùng trả về cho `main()`.",
    k: [
      "`@AfterReturning` không chạy khi có exception",
      "`@After` chạy trong mọi trường hợp; `@AfterThrowing` chạy khi có exception",
      "Dòng đầu: \"Security Aspect: Calling the intercepted method\"",
      "Dòng cuối: \"Security Aspect: Method executed and returned SUCCESS\" vì nó bọc ngoài cùng",
    ],
  },
  "sh-w5-1": {
    a: "Cách thứ hai, tách biệt frontend-backend, để phía trình duyệt quyết định cách hiển thị: backend chỉ gửi dữ liệu thô, thường ở định dạng dễ phân tích như JSON hoặc XML, còn ứng dụng frontend chạy trong trình duyệt nhận response đó, diễn giải và quyết định hiển thị ra sao. Ở cách thứ nhất thì ngược lại, backend trả về view đã chuẩn bị đầy đủ (HTML, CSS) và trình duyệt hiển thị đúng thứ nó nhận được. Nếu bỏ servlet container, ứng dụng Java phải tự triển khai **tầng giao tiếp**: tự hiểu các thông điệp HTTP, dịch HTTP request cho code Java và dịch kết quả ngược lại thành HTTP response. Servlet container chính là trình phiên dịch làm việc đó thay ứng dụng; Tomcat chỉ là một implementation mà sách chọn, bên cạnh Jetty, JBoss, Payara.",
    k: [
      "Cách tách biệt frontend-backend: backend chỉ gửi dữ liệu thô (JSON, XML)",
      "Ứng dụng frontend chạy trong trình duyệt diễn giải dữ liệu và quyết định cách hiển thị",
      "Không có servlet container thì ứng dụng phải tự triển khai tầng giao tiếp: dịch HTTP request và response",
    ],
  },
  "sh-w5-2": {
    a: "Node parent `spring-boot-starter-parent` chịu trách nhiệm chọn phiên bản: nó cung cấp các phiên bản tương thích cho những dependency được thêm vào, nên dependency starter không khai `<version>` và sách khuyến nghị cứ để Spring Boot chọn. Thứ kéo Tomcat về là dependency starter `spring-boot-starter-web`: chỉ khai một starter mà JAR của Spring context, AOP và Tomcat đều có mặt trong External Libraries. Khi bỏ dependency này, dòng \"Tomcat started on port(s): 8080 (http)\" biến mất khỏi console, vì autoconfiguration dựa trên các dependency có mặt: Spring Boot chỉ cấu hình và khởi động một instance Tomcat khi thấy dependency web, tức khi nó hiểu ứng dụng cần một servlet container.",
    k: [
      "`spring-boot-starter-parent` cung cấp phiên bản tương thích, nên starter không khai `<version>`",
      "`spring-boot-starter-web` kéo về Tomcat cùng Spring context và AOP",
      "Mất dòng \"Tomcat started on port(s): 8080\" vì autoconfiguration dựa trên dependency web",
    ],
  },
  "sh-w5-3": {
    a: "Handler mapping trả lời câu hỏi gọi action nào: dispatcher servlet ủy quyền cho nó tìm action controller đã gắn với request bằng `@RequestMapping`, không tìm thấy thì client nhận \"404 Not Found\". View resolver trả lời câu hỏi lấy nội dung view ở đâu: sau khi controller trả về tên view, dispatcher servlet ủy quyền cho view resolver lấy nội dung để gửi trong response. Trong các thành phần đó chỉ controller là do lập trình viên viết. `Model` là thứ mang dữ liệu từ controller sang view, nên nếu bỏ tham số này thì không còn `addAttribute()` cho \"username\" và \"color\"; hai chỗ trong \"home.html\" dùng tiền tố `th`, là `th:text` với `${username}` và `th:style` với `${color}`, không còn giá trị để dùng, tức trang mất tên người dùng và màu chữ.",
    k: [
      "Handler mapping tìm action controller gắn với request",
      "View resolver lấy nội dung view theo tên mà controller trả về",
      "Bỏ `Model` thì view không nhận được `username` và `color`",
      "Hỏng ở các biểu thức `th:text` và `th:style` dùng `${username}`, `${color}`",
    ],
  },
  "sh-w5-4": {
    a: "Giá trị tùy chọn thì gửi bằng request parameter: đó là cặp key-value nối vào URI, nên server đoán trước được việc không nhận giá trị cho một key nào đó. Path variable không hợp vì nó không có key, giá trị được lấy từ một vị trí chính xác trong đường dẫn, nên sách khuyên chỉ dùng nó cho tham số bắt buộc. Cần nhớ rằng mặc định request parameter cũng là bắt buộc, thiếu thì server trả \"400 Bad Request\"; muốn tùy chọn phải khai tường minh `@RequestParam(required = false)` như code trong listing. Ở Listing 8.11, hai action cùng ánh xạ vào `/products` mà không xung đột nhờ khác **HTTP method**: `@GetMapping` nhận request GET để xem danh sách, `@PostMapping` nhận request POST để thêm sản phẩm, vì một request được xác định bởi cả đường dẫn lẫn HTTP method.",
    k: [
      "Giá trị tùy chọn gửi bằng request parameter (key-value, server chấp nhận thiếu)",
      "Path variable lấy theo vị trí trong đường dẫn, không có key, nên chỉ dùng cho giá trị bắt buộc",
      "Muốn tùy chọn phải khai `@RequestParam(required = false)`, mặc định thiếu là 400",
      "Hai action phân biệt bằng HTTP method: `@GetMapping` và `@PostMapping`",
    ],
  },
  "sh-w6-1": {
    a: "Bean có scope request được Spring tạo một instance mới cho mỗi HTTP request, và chỉ một thread, là thread của request đó, truy cập được instance ấy. Không có gì dùng chung giữa các thread nên đồng bộ hóa là thừa thãi và chỉ làm giảm hiệu năng; cũng vì thế được phép dùng thuộc tính của bean để lưu dữ liệu của request. Singleton thì ngược lại: một instance dùng chung cho mọi request và mọi thread, nên thuộc tính khả biến mới gây race condition. `LoginController` vẫn là singleton vì nó không lưu chi tiết nào trong thuộc tính của mình nên không cần đổi scope; thứ cần sống ngắn và tách riêng theo từng request là thông tin đăng nhập, vốn nhạy cảm và có thể đến đồng thời từ nhiều người dùng, nên phần đó nằm trong bean `LoginProcessor` mang `@RequestScope`.",
    k: [
      "Mỗi request một instance mới và chỉ thread của request đó truy cập",
      "Không chia sẻ giữa các thread nên đồng bộ hóa thừa và chỉ hại hiệu năng",
      "Singleton dùng chung cho mọi thread nên thuộc tính khả biến mới gây race condition",
      "`LoginController` không lưu gì trong thuộc tính; trạng thái nằm ở `LoginProcessor` scope request",
    ],
  },
  "sh-w6-2": {
    a: "Thao tác thực sự đăng xuất là `loggedUserManagementService.setUsername(null)`, chạy khi action của `/main` nhận được request parameter `logout`. Chỉ cần chừng đó vì trong ví dụ này trạng thái đã đăng nhập chính là giá trị username giữ trong bean `LoggedUserManagementService` có scope session: `MainController` lấy username ra, thấy `null` thì trả về \"redirect:/\" để đưa người dùng về trang đăng nhập. Xóa username khỏi session bean nghĩa là các request sau đó trong cùng HTTP session đều bị coi là chưa đăng nhập. Với bean có scope application, nếu đã làm các thuộc tính bất biến thì sách nói có thể dùng trực tiếp một singleton bean thay thế; còn nói chung tác giả khuyên tránh application scope và dùng thẳng một tầng lưu trữ như database.",
    k: [
      "Đăng xuất là đặt username trong `LoggedUserManagementService` thành `null`",
      "Trạng thái đăng nhập chỉ là username trong session bean; `null` thì `MainController` trả \"redirect:/\"",
      "Thuộc tính bất biến thì dùng thẳng singleton bean thay cho application scope",
    ],
  },
  "sh-w6-3": {
    a: "Thành phần biến mất là view resolver. Với REST endpoint, client cần trực tiếp dữ liệu mà action của controller trả về, nên không còn việc tìm và render view: khi action hoàn thành, dispatcher servlet gửi thẳng giá trị trả về trong HTTP response. Điều này có được nhờ `@ResponseBody` hoặc `@RestController`, hai annotation báo cho dispatcher servlet rằng method không trả về tên view; thiếu chúng, dispatcher servlet vẫn coi chuỗi trả về là tên view và đi tìm view đó. Trong ba lệnh cURL, cờ `-v` cho thấy HTTP status, cùng các header và lượng dữ liệu được truyền, ở dòng dạng `< HTTP/1.1 200`. Lệnh `curl` trần chỉ in response body, còn `-X` chỉ dùng để chỉ định HTTP method.",
    k: [
      "View resolver biến mất khỏi luồng Spring MVC",
      "Dispatcher servlet trả thẳng giá trị action trả về trong HTTP response, không render view",
      "Cần `@ResponseBody` hoặc `@RestController` để báo method không trả về tên view",
      "Cờ `-v` của cURL hiện status; lệnh trần chỉ in body, `-X` chỉ định HTTP method",
    ],
  },
  "sh-w6-4": {
    a: "Ở Listing 10.9, action `makePayment()` chỉ còn lo happy flow: gọi `paymentService.processPayment()` rồi trả về `ResponseEntity` với status `HttpStatus.ACCEPTED` và body là `PaymentDetails`. Việc xử lý trường hợp exception được giao cho class `ExceptionControllerAdvice` mang `@RestControllerAdvice`, một aspect chặn exception do action của controller ném ra: method đánh dấu `@ExceptionHandler(NotEnoughMoneyException.class)` trong đó trả về \"400 Bad Request\" kèm một `ErrorDetails`. Nhờ vậy logic exception nằm ở một nơi và không bị lặp lại ở từng endpoint. Khi client gửi một chuỗi JSON mà Spring không giải mã được thành kiểu của tham số đánh dấu `@RequestBody`, ứng dụng cũng trả về status \"400 Bad Request\".",
    k: [
      "Action chỉ lo happy flow: gọi service và trả `ResponseEntity` status Accepted kèm `PaymentDetails`",
      "Exception giao cho `ExceptionControllerAdvice` (`@RestControllerAdvice`) với method `@ExceptionHandler`",
      "JSON không giải mã được thành kiểu tham số `@RequestBody` thì trả 400 Bad Request",
    ],
  },
  "sh-w7-1": {
    a: "Thuộc tính `name` định danh duy nhất client trong ứng dụng; đó là tên gán cho proxy và được OpenFeign dùng nội bộ. Thuộc tính `url` chỉ ra URI gốc của request, và trong Listing 11.2 nó được viết là `${name.service.url}` để lấy giá trị từ properties file chứ không hardcode, vì URI có thể khác nhau giữa các môi trường. Theo Hình 11.5, thứ được inject vào controller do **OpenFeign** triển khai: lập trình viên chỉ định nghĩa interface `PaymentsProxy` như một hợp đồng, còn OpenFeign triển khai interface đó và cung cấp phần triển khai dưới dạng một bean trong Spring context. Để nó tìm ra interface, cần `@EnableFeignClients` trên một class cấu hình với `basePackages` trỏ đúng package.",
    k: [
      "`name` định danh duy nhất client, được OpenFeign dùng nội bộ",
      "`url` là URI gốc, lấy từ properties file chứ không hardcode",
      "OpenFeign triển khai interface và đưa phần triển khai vào Spring context thành bean",
      "Phải bật bằng `@EnableFeignClients` trỏ `basePackages` tới package chứa interface",
    ],
  },
  "sh-w7-2": {
    a: "Theo sách, `Mono` là class định nghĩa một **producer**. Method của proxy không trả về giá trị trực tiếp mà trả về một `Mono` để chức năng khác đăng ký (subscribe) vào và tiêu thụ kết quả khi tác vụ kết thúc; request body cũng được gửi dưới dạng `Mono`, và WebClient đăng ký vào tác vụ cung cấp body đó. Nhờ vậy luồng được dựng bằng cách liên kết phụ thuộc giữa các tác vụ chứ không xâu chuỗi chúng trên một thread. Phần Tóm tắt nói không nên dùng `RestTemplate` trong các triển khai mới; có thể chọn giữa OpenFeign và WebClient, trong đó ứng dụng theo cách tiêu chuẩn, không reactive, nên dùng OpenFeign, còn WebClient dành cho ứng dụng reactive. Dù vậy `RestTemplate` vẫn đáng học vì rất nhiều dự án hiện có còn dùng nó.",
    k: [
      "`Mono` định nghĩa một producer",
      "Bên khác đăng ký (subscribe) vào `Mono` để nhận kết quả khi tác vụ xong",
      "Không dùng `RestTemplate` cho triển khai mới",
      "Không reactive thì chọn OpenFeign; WebClient dành cho ứng dụng reactive",
    ],
  },
  "sh-w7-3": {
    a: "Trong lambda của `RowMapper`, tham số r là `ResultSet`, tức dữ liệu nhận về từ database, còn tham số i là một `int` đại diện cho số thứ tự hàng; `JdbcTemplate` gọi `RowMapper` cho từng hàng để ánh xạ hàng đó thành một đối tượng `Purchase`. Nếu không có đối tượng đảm nhận trách nhiệm data source, ứng dụng phải yêu cầu một kết nối mới, kèm xác thực lại, cho mỗi thao tác với dữ liệu. Việc giao tiếp qua mạng để thiết lập kết nối mỗi lần như vậy làm chậm ứng dụng đáng kể nên không thực tế trong production. Data source quản lý các kết nối tới DBMS, cho phép tái sử dụng chúng, chỉ yêu cầu kết nối mới khi thật sự cần và đảm bảo đóng kết nối khi giải phóng; implementation mặc định của Spring Boot là HikariCP.",
    k: [
      "r là `ResultSet` (dữ liệu từ database), i là `int` số thứ tự hàng",
      "Không có data source: phải xin kết nối mới cho mỗi thao tác với dữ liệu",
      "Thiết lập kết nối qua mạng mỗi lần làm chậm ứng dụng; data source cho tái sử dụng kết nối",
    ],
  },
  "sh-w7-4": {
    a: "Theo chú thích của Listing 12.6, nếu Spring Boot thấy đã có một `DataSource` tồn tại trong Spring context thì nó không cấu hình thêm cái nào; bean do method `@Bean` trả về, ở đây là một `HikariDataSource`, chính là data source mà ứng dụng dùng. Ba property mang tiền tố \"custom\" vì tác giả cố ý nhấn mạnh rằng đây là tên tự chọn, không phải property của Spring Boot, và có thể đặt tên bất kỳ. Spring Boot không tự dùng chúng để tạo data source: class cấu hình lấy giá trị bằng `@Value` với khóa như `${custom.datasource.url}`, rồi tự đặt lên data source bằng `setJdbcUrl()`, `setUsername()`, `setPassword()`. Chi tiết kết nối vẫn để ngoài mã nguồn, trong \"application.properties\", vì chúng là thứ cấu hình được.",
    k: [
      "Đã có bean `DataSource` trong context thì Spring Boot không cấu hình thêm cái nào",
      "Tiền tố \"custom\" nhấn mạnh đây là tên tự chọn, không phải property của Spring Boot",
      "Giá trị được đọc bằng `@Value` và tự đặt lên `HikariDataSource` trong method `@Bean`",
    ],
  },
  "sh-w8-1": {
    a: "Lập luận của sidebar là checked exception luôn lộ diện từ trước: muốn ném nó thì phải thêm mệnh đề `throws` vào chữ ký method, nếu không code không biên dịch được, nên lập trình viên luôn biết khi nào logic của mình có thể ném ra exception như vậy. Vì thế tình huống được biểu diễn bằng checked exception không phải vấn đề có thể gây không nhất quán dữ liệu, mà là một kịch bản có kiểm soát cần được quản lý bằng logic do lập trình viên triển khai; mặc định Spring chỉ rollback khi gặp runtime exception. Ở Hình 13.5, aspect kết thúc transaction bằng **commit**: runtime exception xảy ra bên trong method nhưng method tự xử lý và không ném lại cho bên gọi, nên aspect không thể thấy exception và không rollback.",
    k: [
      "Checked exception buộc khai `throws` nên lập trình viên luôn biết trước",
      "Đó là kịch bản có kiểm soát do logic của lập trình viên quản lý; mặc định chỉ rollback với runtime exception",
      "Hình 13.5: aspect commit vì method tự bắt exception, không ném ra ngoài",
    ],
  },
  "sh-w8-2": {
    a: "Dòng duy nhất được thêm là `throw new RuntimeException(\"Oh no! Something went wrong!\")`, đặt ở cuối method `transferMoney()`, tức sau khi cả hai lời gọi `changeAmount()` đã thực thi. Sau khi chạy lệnh chuyển $100, `/accounts` vẫn trả về 1000 cho Helen, và 1000 cho Peter: aspect transaction nhận được runtime exception nên rollback, dữ liệu được khôi phục về trạng thái lúc bắt đầu transaction dù cả hai bước ghi đã chạy. Theo sidebar, ứng dụng thực tế thường gắn `@Transactional` lên class vì các method của một class service định nghĩa các use case và nhìn chung mọi use case đều cần transactional, nên đánh dấu class một lần đơn giản hơn lặp lại annotation trên từng method; khi dùng trên cả hai, cấu hình ở cấp method ghi đè cấu hình trên class.",
    k: [
      "Dòng `throw new RuntimeException(...)` ở cuối `transferMoney()`, sau hai lời gọi `changeAmount()`",
      "Helen vẫn 1000 (Peter cũng 1000) vì transaction bị rollback",
      "Gắn trên class vì mọi method của service là use case cần transactional, tránh lặp annotation",
      "Cấu hình ở cấp method ghi đè cấu hình trên class",
    ],
  },
  "sh-w8-3": {
    a: "Tên tham số trong câu truy vấn phải giống tên tham số của method: `:name` trong `SELECT * FROM account WHERE name = :name` ứng với tham số `String name` của `findAccountsByName`, và không được có khoảng trắng giữa dấu hai chấm với tên tham số. Theo phần Tóm tắt, khi một method không được chỉ định truy vấn bằng `@Query`, Spring Data sẽ dịch tên method thành truy vấn SQL theo các quy tắc đặt tên của nó; nếu không giải quyết được tên method thì ứng dụng không khởi động được và ném ra exception, tức lỗi lộ ra ngay lúc khởi động chứ không đợi tới khi method được gọi. Sách khuyên dùng `@Query` thay vì dựa vào việc dịch tên method, và với truy vấn thay đổi dữ liệu thì phải thêm `@Modifying`.",
    k: [
      "Tên tham số trong truy vấn phải giống tên tham số của method (`:name` và `name`)",
      "Không có khoảng trắng giữa dấu hai chấm và tên tham số",
      "Không dịch được tên method thì ứng dụng không khởi động được và ném exception",
    ],
  },
  "sh-w8-4": {
    a: "Lệnh khẳng định exception được ném ra là `assertThrows(AccountNotFoundException.class, () -> transferService.transferMoney(1, 2, new BigDecimal(100)))`: nó gọi method được kiểm thử và xác nhận method ném đúng exception mong đợi, trong kịch bản mock trả về một `Optional` rỗng cho tài khoản đích. Lệnh khẳng định `changeAmount()` chưa hề được gọi là `verify(accountRepository, never()).changeAmount(anyLong(), any())`, tức `verify()` với điều kiện `never()`. Theo khối LƯU Ý, `@MockBean` là annotation của Spring Boot nên một ứng dụng Spring thuần, không phải Spring Boot, không dùng được nó; cách thay thế là đánh dấu class cấu hình bằng `@ExtendWith(SpringExtension.class)` (bản in viết nhầm thành `@ExtendsWith`), và ví dụ nằm trong project \"sq-ch3-ex1\".",
    k: [
      "`assertThrows(AccountNotFoundException.class, ...)` khẳng định exception được ném",
      "`verify(accountRepository, never()).changeAmount(...)` khẳng định method chưa được gọi",
      "`@MockBean` là của Spring Boot, ứng dụng Spring thuần không dùng được",
      "Thay bằng `@ExtendWith(SpringExtension.class)`; ví dụ ở project \"sq-ch3-ex1\"",
    ],
  },
};
