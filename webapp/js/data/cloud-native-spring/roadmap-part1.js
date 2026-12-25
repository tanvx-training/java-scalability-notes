// Lộ trình đọc Cloud Native Spring in Action (Thomas Vitale, Manning) — tuần 1–7, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const cnspringWeeksPart1 = [
  {
    id: "cn-w1",
    week: "Tuần 1",
    title: "Cloud native là gì: platform, thuộc tính, thực hành",
    goal: "Định nghĩa được cloud native qua ba chữ P và đánh giá được một hệ thống cụ thể có đáng đi theo hướng đó hay không.",
    practice: "Chọn một ứng dụng bạn đang bảo trì và lập bảng năm thuộc tính (scalability, loose coupling, resilience, observability, manageability): mỗi dòng ghi một bằng chứng đang đạt hoặc đang thiếu. Kết bằng ba câu trả lời: nó có cần cloud native không, dựa trên mục tiêu tốc độ, resilience, quy mô hay chi phí nào.",
    resources: [
      { label: "Chương 1 — Giới thiệu về cloud native", href: "#/docs/cnspring-01" },
      { label: "landscape.cncf.io — CNCF Cloud Native Landscape", href: "https://landscape.cncf.io/" },
      { label: "martinfowler.com — Infrastructure As Code", href: "https://martinfowler.com/bliki/InfrastructureAsCode.html" },
    ],
    items: [
      {
        id: "cn-w1-1",
        text: "Ba chữ P, cloud computing và năm mô hình dịch vụ",
        lesson: `**Mục tiêu.** Nêu được ba chữ P và xếp được một dịch vụ vào IaaS, CaaS, PaaS, FaaS hoặc SaaS.

**Đọc.** [1.1 Cloud native là gì?](#/docs/cnspring-01) rồi [1.1.1 Ba chữ P của Cloud Native](#/docs/cnspring-01): đọc định nghĩa của CNCF và tách ra platforms, properties, practices. Tiếp [1.2 Cloud và mô hình cloud computing](#/docs/cnspring-01): định nghĩa NIST, elasticity, private, public và hybrid cloud, và Hình 1.3 về ai quản lý tầng nào. Năm mục con từ 1.2.1 đến 1.2.5 đọc nhanh, lấy một ví dụ cho mỗi mô hình; [1.2.2 Container as a Service (CaaS)](#/docs/cnspring-01) đáng đọc kỹ hơn vì sách sẽ đi theo Kubernetes.

**Bẫy.** Tin rằng cloud native nghĩa là microservices, container và Kubernetes. Sách nói thẳng đó chỉ là ví dụ: bài viết của Fremantle năm 2010 mô tả ứng dụng cloud native khi những thứ đó chưa tồn tại. Bẫy thứ hai: "lift and shift" lên cloud không biến ứng dụng thành cloud native.

**Tự kiểm tra.** Ba chữ P là gì, và CaaS khác IaaS ở thứ mà người dùng được cấp phát và quản lý thế nào?`,
      },
      {
        id: "cn-w1-2",
        text: "Năm thuộc tính của ứng dụng cloud native",
        lesson: `**Mục tiêu.** Phân biệt được năm thuộc tính, đặc biệt là horizontal với vertical scaling, và fault, error, failure.

**Đọc.** [1.3 Thuộc tính của ứng dụng cloud native](#/docs/cnspring-01) với Hình 1.4. [1.3.1 Scalability](#/docs/cnspring-01): Hình 1.5 và ý application state là trở ngại lớn. [1.3.2 Loose coupling](#/docs/cnspring-01): ba lợi ích của Parnas và modular monolith. [1.3.3 Resilience](#/docs/cnspring-01): đọc kỹ chuỗi fault, error, failure với ví dụ \`NullPointerException\`. [1.3.4 Observability](#/docs/cnspring-01): bốn trụ cột. [1.3.5 Manageability](#/docs/cnspring-01): thay đổi hành vi mà không sửa code.

**Bẫy.** Lẫn manageability với maintainability: cái đầu tác động từ bên ngoài, cái sau là sửa code bên trong. Bẫy thứ hai: nghĩ tách microservices là có loose coupling. Sách cảnh báo monolith tightly coupled khi migrate sẽ thành distributed monolith; phong cách kiến trúc không cứu được thiết kế tồi.

**Tự kiểm tra.** Một method trả về null trái đặc tả rồi mọi request nhận 500: đâu là fault, error, failure? Và observability đối ứng với manageability thế nào?`,
      },
      {
        id: "cn-w1-3",
        text: "Tự động hóa, continuous delivery, DevOps và khi nào nên lên cloud",
        lesson: `**Mục tiêu.** Phân biệt được CI, continuous delivery, continuous deployment và nêu được lý do chính đáng để theo cloud native.

**Đọc.** [1.4.1 Tự động hóa](#/docs/cnspring-01): infrastructure as code, configuration as code, snowflake, phoenix và immutable server với ví dụ nâng Ubuntu 20.04 lên 22.04. [1.4.2 Continuous delivery](#/docs/cnspring-01): CI commit ít nhất mỗi ngày một lần, deployment pipeline là con đường duy nhất lên production. [1.4.3 DevOps](#/docs/cnspring-01): định nghĩa của Mugrage và năm điều DevOps không phải. Rồi [1.5 Cloud có phải lựa chọn tốt nhất cho bạn?](#/docs/cnspring-01) cùng bốn mục con tốc độ, resilience, quy mô, chi phí; đừng bỏ khung chi phí ẩn.

**Bẫy.** Nghĩ rằng có pipeline tự động là đã làm continuous delivery, hay dùng Docker, Kubernetes là thành DevOps. Sách bác cả hai: đó là kỷ luật và văn hóa. Sách cũng nói một monolith ổn định mười năm, chỉ còn bảo trì, có thể không có lý do gì để migrate.

**Tự kiểm tra.** Continuous delivery khác continuous deployment ở bước nào, và immutable server được thay đổi ra sao?`,
      },
      {
        id: "cn-w1-4",
        text: "Container, orchestration, serverless và kiến trúc service-based",
        lesson: `**Mục tiêu.** Chọn được topology phù hợp và mô tả được hệ thống bằng hai yếu tố service và interaction.

**Đọc.** [1.6 Các topology cloud native](#/docs/cnspring-01), rồi [1.6.1 Container](#/docs/cnspring-01): namespaces, cgroups, Hình 1.10 so với virtualization. [1.6.2 Orchestration](#/docs/cnspring-01): danh sách việc orchestrator tự làm và cách khai báo declarative. [1.6.3 Serverless](#/docs/cnspring-01): BaaS, FaaS, scaling to zero và đánh đổi về portability. Cuối cùng [1.7.1 Từ kiến trúc nhiều tầng đến microservices và xa hơn](#/docs/cnspring-01) và [1.7.2 Kiến trúc service-based cho ứng dụng cloud native](#/docs/cnspring-01) với Hình 1.14.

**Bẫy.** Coi "serverless" là không có server; khác biệt chỉ là bạn không phải quản lý nó. Bẫy thứ hai: đánh đồng cloud native với microservices. Sách dùng phong cách service-based: service kích thước bất kỳ, và không có viên đạn bạc.

**Tự kiểm tra.** Application service khác data service ở điểm nào, và chọn HTTP đồng bộ hay event qua RabbitMQ ảnh hưởng tới điều gì?`,
      },
    ],
  },
  {
    id: "cn-w2",
    week: "Tuần 2",
    title: "15-Factor và chuyến đi đầu tiên: Spring Boot, Docker, Kubernetes",
    goal: "Đưa được một ứng dụng Spring Boot từ code lên container rồi lên cluster local, và chỉ ra được nó đang vi phạm factor nào.",
    practice: "Tạo Catalog Service với endpoint GET / như Listing 2.3, chạy ./gradlew test, build image bằng bootBuildImage, chạy bằng docker run, rồi deploy lên minikube với create deployment, expose và port-forward. Lưu output của kubectl get pod và get service, sau đó xóa Service, Deployment và dừng minikube.",
    resources: [
      { label: "Chương 2 — Pattern và công nghệ cloud native", href: "#/docs/cnspring-02" },
      { label: "12factor.net — The Twelve-Factor App", href: "https://12factor.net" },
      { label: "github.com/ThomasVitale — mã nguồn của sách", href: "https://github.com/ThomasVitale/cloud-native-spring-in-action" },
    ],
    items: [
      {
        id: "cn-w2-1",
        text: "Mười lăm factor: từ 12-Factor của Heroku đến bản mở rộng",
        lesson: `**Mục tiêu.** Dùng được 15-Factor như checklist để soát một ứng dụng.

**Đọc.** [2.1 Nguyên tắc phát triển cloud native: 12 Factors và xa hơn](#/docs/cnspring-02) rồi đi hết mười lăm mục con, mỗi factor ghi một dòng bằng lời của bạn. Đọc kỹ [2.1.4 Design, build, release, run](#/docs/cnspring-02) (build và release immutable), [2.1.5 Cấu hình, credential và code](#/docs/cnspring-02) (phép thử codebase bị công khai), [2.1.7 Disposability](#/docs/cnspring-02) (graceful shutdown), [2.1.9 Environment parity](#/docs/cnspring-02) (ba khoảng cách) và [2.1.12 Stateless process](#/docs/cnspring-02).

**Bẫy.** Dùng H2 ở local và PostgreSQL ở production rồi coi như ổn; factor environment parity gọi đó là tools gap, mọi môi trường nên cùng loại và cùng phiên bản backing service. Bẫy thứ hai: nghĩ rằng không được đóng gói cấu hình nào cùng code. Ngoại lệ duy nhất sách cho phép là cấu hình mặc định.

**Tự kiểm tra.** Release khác build ở chỗ nào, và graceful shutdown của web process khác worker process ra sao?`,
      },
      {
        id: "cn-w2-2",
        text: "Spring Boot: dựng Catalog Service đầu tiên",
        lesson: `**Mục tiêu.** Khởi tạo, chạy và test được một service Spring Boot, và nói được auto-configuration kích hoạt theo điều gì.

**Đọc.** [2.2.1 Tổng quan về hệ sinh thái Spring](#/docs/cnspring-02) đọc lướt. Làm theo [2.2.2 Xây dựng một ứng dụng Spring Boot](#/docs/cnspring-02): Bảng 2.1 (JAR, Java 17), Listing 2.1 build.gradle, Listing 2.2 với ba annotation gộp trong \`@SpringBootApplication\`, Listing 2.3 controller, Listing 2.4 test \`contextLoads\`, rồi \`bootRun\` và log khởi động ở Hình 2.6. Chú ý hai bước trong log: Tomcat embedded khởi động, rồi Spring application context.

**Bẫy.** Sách dùng Spring Boot 2.7.3, nhánh 2.7 nay đã hết hỗ trợ OSS. Dự án mới nên dùng bản còn hỗ trợ; khi làm theo sách, hãy để ý khác biệt phiên bản. Bẫy thứ hai: tưởng test rỗng \`contextLoads\` kiểm tra được endpoint. Nó chỉ xác minh Spring context nạp đúng.

**Tự kiểm tra.** \`@SpringBootApplication\` gộp những annotation nào, và vì sao Catalog Service tự có Tomcat?`,
      },
      {
        id: "cn-w2-3",
        text: "Container hóa bằng Docker và Cloud Native Buildpacks",
        lesson: `**Mục tiêu.** Build được image OCI không cần Dockerfile, chạy nó và giải thích được vai trò của daemon, client, registry.

**Đọc.** [2.3 Container hóa ứng dụng bằng Docker](#/docs/cnspring-02): vì sao JAR vẫn chưa đủ (thiếu Java runtime) và ba đặc tả OCI. [2.3.1 Giới thiệu Docker: Image và container](#/docs/cnspring-02): Hình 2.7, tên và tag của image, port mapping, khung Docker trên macOS và Windows. [2.3.2 Chạy ứng dụng Spring dưới dạng container](#/docs/cnspring-02): \`bootBuildImage\` với Paketo Buildpacks, output \`docker images\`, lệnh \`docker run\` ở Hình 2.8. Ghi lại tên image mặc định dạng tên dự án và version, bạn sẽ dùng lại khi deploy.

**Bẫy.** Cảnh báo ARM64 trong sách đã cũ: Paketo nay hỗ trợ ARM64, nên không cần builder \`thomasvitale/java-builder-arm64\` hay \`--platform linux/amd64\`. Image ghi "42 years ago" không phải lỗi: Buildpacks dùng timestamp quy ước để reproducible build.

**Tự kiểm tra.** Trên macOS, container của bạn thật ra chạy ở đâu, và \`-p 8080:8080\` làm gì?`,
      },
      {
        id: "cn-w2-4",
        text: "Deploy lên Kubernetes và bức tranh Polar Bookshop",
        lesson: `**Mục tiêu.** Deploy được image lên minikube và phân biệt Pod, Deployment, Service; nắm kiến trúc dự án xuyên sách.

**Đọc.** [2.4.1 Giới thiệu Kubernetes: Deployment, Pod và Service](#/docs/cnspring-02): control plane, worker node, Hình 2.10. [2.4.2 Chạy ứng dụng Spring trên Kubernetes](#/docs/cnspring-02): gõ lần lượt \`minikube image load\`, \`kubectl create deployment\`, \`kubectl expose\`, \`kubectl port-forward\` (8000 vào 8080), rồi dọn dẹp. Cuối cùng [2.5.1 Hiểu yêu cầu của hệ thống](#/docs/cnspring-02) và [2.5.2 Khám phá các pattern và công nghệ dùng trong dự án](#/docs/cnspring-02): Hình 2.14, đọc lướt làm mục lục cho các tuần sau.

**Bẫy.** Phần Tóm tắt viết Service expose ứng dụng ra ngoài cluster. Với lệnh trong chương, Service là \`ClusterIP\`, mặc định chỉ truy cập được trong cluster; bạn phải port-forward mới gọi được. Sách cũng nhắc Spring Native; nay native image đã có sẵn trong Spring Boot 3.

**Tự kiểm tra.** Vì sao phải \`minikube image load\`, và vì sao tạo Deployment chứ không quản lý Pod trực tiếp?`,
      },
    ],
  },
  {
    id: "cn-w3",
    week: "Tuần 3",
    title: "Dự án cloud native đầu tiên: embedded server, REST API, test và commit stage",
    goal: "Dựng được một REST service Spring Boot chạy bằng executable JAR, có validation, xử lý lỗi, ba tầng test và một workflow build tự động.",
    practice: "Tự viết một REST service CRUD nhỏ theo API first: lập bảng endpoint, method, status code trước, rồi mới code với repository in-memory. Thêm validation, `@RestControllerAdvice`, một test `@WebMvcTest` và một test `@SpringBootTest`, sau đó chạy bằng `java -jar`. Đầu ra là repository cùng bảng đối chiếu status code đã thiết kế với status code đo được bằng HTTPie hoặc curl.",
    resources: [
      { label: "Chương 3 — Bắt đầu phát triển cloud native", href: "#/docs/cnspring-03" },
      { label: "github.com/anchore/grype — Grype", href: "https://github.com/anchore/grype" },
      { label: "springdoc.org — springdoc-openapi", href: "https://springdoc.org/" },
    ],
    items: [
      {
        id: "cn-w3-1",
        text: "Một codebase, dependency tường minh và executable JAR",
        lesson: `**Mục tiêu.** Giải thích được vì sao ứng dụng cloud native mang theo server của chính nó, thay vì được deploy vào một server dùng chung.

**Đọc.** [3.1.1 Một codebase, một ứng dụng](#/docs/cnspring-03): Hình 3.1 cho quan hệ codebase, build, deployment; chú ý lời cảnh báo distributed monolith khi chia sẻ code qua library. [3.1.2 Quản lý dependency với Gradle và Maven](#/docs/cnspring-03): wrapper \`gradlew\`/\`mvnw\` và vai trò của starter. [3.2.1 Executable JAR và embedded server](#/docs/cnspring-03): so sánh ở Hình 3.3, rồi tự chạy \`./gradlew bootJar\` và \`java -jar\`. Khung "Server! Server ở khắp nơi!" ngay trước đó phân biệt web server, Servlet container và application server.

**Bẫy.** Tưởng một codebase một ứng dụng nghĩa là bắt buộc mỗi ứng dụng một repository. Sách nói phương pháp 15-Factor không quy định gì về repository; tác giả chỉ khuyên tách riêng để dễ bảo trì và deploy. Bẫy thứ hai: nghĩ có manifest là hết dependency ngầm. Runtime (JRE) vẫn là một dependency bên ngoài, trừ khi bạn đóng gói nó vào container image. Phiên bản Spring Boot 2.7 trong sách đã hết hỗ trợ OSS, nên khi tự làm hãy dùng bản hiện hành.

**Tự kiểm tra.** Triển khai kiểu WAR trên server dùng chung gây ra coupling gì, và fat-JAR chứa những gì để tránh chuyện đó?`,
      },
      {
        id: "cn-w3-2",
        text: "Thread-per-request và cấu hình embedded Tomcat",
        lesson: `**Mục tiêu.** Mô tả được đường đi của một request qua Tomcat và Spring MVC, và cấu hình được port, timeout, thread pool kèm lý do cho từng giá trị.

**Đọc.** [3.2.2 Hiểu mô hình thread-per-request](#/docs/cnspring-03): Hình 3.5 về \`DispatcherServlet\` và \`HandlerMapping\`; dừng ở ý thread bị block khi chờ I/O, và số thread là trần cho số request đồng thời. [3.2.3 Cấu hình embedded Tomcat](#/docs/cnspring-03): Listing 3.1 đến 3.3. Ghi lại các số: port mặc định 8080 (sách đổi sang 9001), \`connection-timeout\` mặc định \`20s\` và gợi ý \`2s\`, thread pool tối đa \`200\` với \`10\` worker luôn chạy; ví dụ dùng \`max: 50\`, \`min-spare: 5\`.

**Bẫy.** Đi tìm công thức tính số thread. Sách nói không có công thức thần kỳ: cần phân tích tài nguyên, monitoring và nhiều lần thử. Bẫy thứ hai: chạm trần concurrency thì chỉ tăng tài nguyên cho một instance. Bạn có thể tinh chỉnh thread pool, nhưng với cloud native, hướng chính là horizontal scaling bằng thêm replica. Mô hình blocking cũng không phải lựa chọn duy nhất; chương 8 giới thiệu WebFlux.

**Tự kiểm tra.** \`connection-timeout\` giới hạn khoảng chờ nào, và vì sao sách cho rằng để \`20s\` là quá nhiều trong hệ phân tán?`,
      },
      {
        id: "cn-w3-3",
        text: "REST API first: phân tầng, validation, xử lý lỗi và tiến hóa API",
        lesson: `**Mục tiêu.** Đi được từ bảng đặc tả API đến controller, service, repository, và trả đúng status code cho từng loại lỗi.

**Đọc.** [3.3.1 REST API trước, business logic sau](#/docs/cnspring-03): Bảng 3.1 là contract, chép ra giấy; rồi Listing 3.5 đến 3.7 để thấy domain chỉ biết interface \`BookRepository\`, implementation nằm ở persistence. [3.3.2 Hiện thực REST API với Spring MVC](#/docs/cnspring-03): Listing 3.10 và Hình 3.6. [3.3.3 Validate dữ liệu và xử lý lỗi](#/docs/cnspring-03): Listing 3.12 đến 3.14, ánh xạ 400, 404, 422. [3.3.4 Tiến hóa API cho các yêu cầu tương lai](#/docs/cnspring-03): backward-compatible, versioning, HATEOAS.

**Bẫy.** Gắn ràng buộc trên record rồi tưởng đã được kiểm: chúng chỉ được thực thi khi tham số \`@RequestBody\` có \`@Valid\`. Bẫy thứ hai: Bảng 3.1 ghi \`PUT\` trả \`201\` khi tạo sách mới, nhưng method \`put\` trong Listing 3.10 không khai báo status nên vẫn trả \`200\`; hãy tự đo. Từ Spring Boot 3, import \`javax.validation\` đổi thành \`jakarta.validation\`.

**Tự kiểm tra.** Ba loại exception trong \`BookControllerAdvice\` ánh xạ sang status nào, và lợi ích của việc gom xử lý vào một class là gì?`,
      },
      {
        id: "cn-w3-4",
        text: "Ba tầng test và commit stage bằng GitHub Actions",
        lesson: `**Mục tiêu.** Chọn đúng loại test cho từng phần của ứng dụng và đọc hiểu một workflow build, test, scan lỗ hổng.

**Đọc.** [3.4.1 Unit test với JUnit 5](#/docs/cnspring-03): Listing 3.15, không cần Spring. [3.4.2 Integration test với @SpringBootTest](#/docs/cnspring-03): Bảng 3.2 (\`MOCK\`, \`RANDOM_PORT\`, \`DEFINED_PORT\`, \`NONE\`) và \`WebTestClient\`. [3.4.3 Test REST controller với @WebMvcTest](#/docs/cnspring-03) và [3.4.4 Test JSON serialization với @JsonTest](#/docs/cnspring-03): slice test. Sau đó đọc [3.5.1 Hiểu commit stage của deployment pipeline](#/docs/cnspring-03) (Hình 3.8, mục tiêu dưới năm phút) và [3.5.2 Hiện thực commit stage với GitHub Actions](#/docs/cnspring-03), Listing 3.22.

**Bẫy.** Trong Listing 3.21, chú thích 2 và 3 bị đảo: 2 là tên job, 3 là \`runs-on\`. Workflow để \`fail-build: false\`, nên pipeline xanh không có nghĩa là không có lỗ hổng. Các action trong listing đã cũ; \`@MockBean\` được thay bằng \`@MockitoBean\` từ Boot 3.4. Sách gọi field injection là lỗi thời, thực ra nó không bị deprecated, chỉ không được khuyến khích.

**Tự kiểm tra.** \`@WebMvcTest\` load những gì, và mock tạo bằng \`@MockBean\` khác mock Mockito thông thường ở đâu?`,
      },
    ],
  },
  {
    id: "cn-w4",
    week: "Tuần 4",
    title: "Externalized configuration: property, profile và Spring Cloud Config",
    goal: "Dự đoán được giá trị nào thắng khi một property được định nghĩa ở nhiều nguồn, và dựng được config server cấp cấu hình từ Git cho một client, có refresh lúc runtime.",
    practice: "Build một ứng dụng thành JAR đúng một lần, rồi đổi cùng một property lần lượt bằng file trong JAR, environment variable, system property `-D` và tham số dòng lệnh; lập bảng giá trị quan sát được. Sau đó dựng Config Service trỏ vào một Git repository, đổi giá trị, gọi `/actuator/refresh` và ghi lại kết quả trước và sau.",
    resources: [
      { label: "Chương 4 — Quản lý externalized configuration", href: "#/docs/cnspring-04" },
      { label: "spring.io/projects/spring-cloud-config — Spring Cloud Config", href: "https://spring.io/projects/spring-cloud-config" },
      { label: "spring.io/projects/spring-boot — Spring Boot", href: "https://spring.io/projects/spring-boot" },
    ],
    items: [
      {
        id: "cn-w4-1",
        text: "Property, `@ConfigurationProperties` và profile",
        lesson: `**Mục tiêu.** Định nghĩa được custom property có kiểu, và phân biệt hai cách dùng profile: feature flag và nhóm cấu hình.

**Đọc.** Phần mở đầu và Bảng 4.1 ở [4.1 Cấu hình trong Spring: Property và profile](#/docs/cnspring-04): ba chiến lược cấu hình. [4.1.1 Property: Cặp key/value cho cấu hình](#/docs/cnspring-04): danh sách ưu tiên, rồi Listing 4.1 đến 4.5 (\`@ConfigurationPropertiesScan\`, \`PolarProperties\` với prefix \`polar\`, Configuration Processor sinh metadata). [4.1.2 Profile: Feature flag và nhóm cấu hình](#/docs/cnspring-04): \`BookDataLoader\` với \`@Profile("testdata")\` ở Listing 4.6, và Listing 4.7 bật profile chỉ cho task \`bootRun\`.

**Bẫy.** Đặt profile \`dev\`, \`prod\` để load bean. Sách chỉ ra: thêm môi trường staging là bạn phải bật \`prod\` ở đó hoặc sửa code, mất tính immutable. Hãy đặt tên theo chức năng, như \`testdata\` hay \`kubernetes\`. Cũng đừng đóng gói các file cấu hình theo môi trường vào ứng dụng; ngoại lệ duy nhất là giá trị mặc định và cấu hình cho development.

**Tự kiểm tra.** Vì sao \`@ConfigurationProperties\` được ưa hơn \`@Value\`, và vì sao sách không bật \`testdata\` trong application.yml?`,
      },
      {
        id: "cn-w4-2",
        text: "Một build, nhiều cấu hình: thứ tự ưu tiên và environment variable",
        lesson: `**Mục tiêu.** Ghi đè cấu hình của cùng một JAR bằng ba cách và nói được cách nào thắng.

**Đọc.** [4.2 Externalized configuration: Một build, nhiều cấu hình](#/docs/cnspring-04): Hình 4.6. Làm theo [4.2.1 Cấu hình ứng dụng qua tham số dòng lệnh](#/docs/cnspring-04), [4.2.2 Cấu hình ứng dụng qua JVM system property](#/docs/cnspring-04) và [4.2.3 Cấu hình ứng dụng qua environment variable](#/docs/cnspring-04). Quay lại hai danh sách ưu tiên trong [4.1.1 Property: Cặp key/value cho cấu hình](#/docs/cnspring-04), nhất là bốn mức của file dữ liệu cấu hình: file ngoài JAR trước file trong JAR, và trong mỗi nhóm, file theo profile trước file chung.

**Bẫy.** Cho rằng file theo profile luôn thắng file chung: \`application.yml\` nằm ngoài JAR vẫn hơn \`application-{profile}.yml\` nằm trong JAR. Bẫy thứ hai: sách bảo đổi cả dấu chấm lẫn gạch ngang thành gạch dưới; tài liệu Spring Boot hiện hành quy định đổi dấu chấm thành \`_\`, còn gạch ngang thì bỏ hẳn, rồi viết hoa.

**Tự kiểm tra.** Đặt đồng thời \`POLAR_GREETING\`, \`-Dpolar.greeting\` và \`--polar.greeting\` thì giá trị nào được dùng, và vì sao sách vẫn khuyên environment variable cho deployment?`,
      },
      {
        id: "cn-w4-3",
        text: "Config server với Git làm backend",
        lesson: `**Mục tiêu.** Nói được environment variable còn thiếu gì, và dựng được Spring Cloud Config Server đọc từ Git sao cho fail sớm khi backend lỗi.

**Đọc.** Sáu câu hỏi đầu [4.3 Quản lý cấu hình tập trung với Spring Cloud Config Server](#/docs/cnspring-04) và Hình 4.7. [4.3.1 Dùng Git để lưu dữ liệu cấu hình](#/docs/cnspring-04): bộ ba \`{application}\`, \`{profile}\`, \`{label}\`. [4.3.2 Thiết lập configuration server](#/docs/cnspring-04): \`@EnableConfigServer\`, Listing 4.12, port 8888. [4.3.3 Làm cho configuration server resilient](#/docs/cnspring-04): \`timeout\`, \`clone-on-start\`, \`force-pull\` ở Listing 4.13. [4.3.4 Hiểu REST API của configuration server](#/docs/cnspring-04): gọi thử \`/catalog-service/prod\`.

**Bẫy.** Coi bản clone local là đủ an toàn. Nó chỉ cứu khi đã clone xong; chưa clone thì không có fallback, nên sách khuyên \`clone-on-start\` để deployment fail ngay. Server là single point of failure, cần ít nhất hai replica. Cấu hình mẫu giả định repository public; private repository cần thêm property xác thực. Phiên bản Boot 2.7.3 và Spring Cloud 2021.0.3 trong Listing 4.10 đã cũ.

**Tự kiểm tra.** \`{label}\` là gì với backend Git, và \`force-pull\` xử lý tình huống nào?`,
      },
      {
        id: "cn-w4-4",
        text: "Config client: timeout, retry và refresh lúc runtime",
        lesson: `**Mục tiêu.** Nối được ứng dụng vào config server, chọn đúng hành vi khi server không sẵn sàng, và áp cấu hình mới mà không restart.

**Đọc.** [4.4.1 Thiết lập configuration client](#/docs/cnspring-04): Listing 4.14, 4.15 (\`spring.application.name\`, \`optional:configserver:\`, \`spring.cloud.config.uri\`). [4.4.2 Làm cho configuration client resilient](#/docs/cnspring-04): hai timeout 5000 ms; Listing 4.18 với \`fail-fast\`, \`max-attempts: 6\`, \`initial-interval: 1000\`, \`max-interval: 2000\`, \`multiplier: 1.1\`. [4.4.3 Refresh cấu hình lúc runtime](#/docs/cnspring-04): Actuator, Listing 4.19, 4.20, Hình 4.11 và \`POST /actuator/refresh\`.

**Bẫy.** Mang \`optional:\` lên production: ứng dụng chỉ log cảnh báo rồi chạy tiếp với cấu hình sai. Retry chỉ bật khi \`fail-fast\` là \`true\`. Sách nói bean \`@ConfigurationProperties\` nghe \`RefreshScopeRefreshedEvent\`; thực ra việc rebind do \`EnvironmentChangeEvent\` kích hoạt. Ngoài ra, push vào Git không tự làm client đổi; phải refresh từng instance, hoặc dùng webhook với Spring Cloud Bus.

**Tự kiểm tra.** Sau khi push giá trị mới, config server và Catalog Service trả về gì trước khi gọi refresh, và gọi ở đâu?`,
      },
    ],
  },
  {
    id: "cn-w5",
    week: "Tuần 5",
    title: "Lưu dữ liệu trên cloud: Spring Data JDBC, Testcontainers, Flyway",
    goal: "Thêm được tầng persistence PostgreSQL cho một service Spring Boot, test nó trên đúng loại database thật và thay đổi schema bằng migration mà instance cũ vẫn chạy.",
    practice: "Chạy PostgreSQL 14 bằng `docker run`, dựng một service nhỏ có một entity dùng Spring Data JDBC, có `@Version` và hai audit field. Viết migration V1 và V2 (thêm một cột tùy chọn) cùng một test `@DataJdbcTest` chạy trên Testcontainers. Ghi lại nội dung bảng `flyway_schema_history` sau mỗi lần chạy.",
    resources: [
      { label: "Chương 5 — Lưu trữ và quản lý dữ liệu trên cloud", href: "#/docs/cnspring-05" },
      { label: "HikariCP — About Pool Sizing", href: "https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing" },
      { label: "Testcontainers", href: "https://testcontainers.org" },
    ],
    items: [
      {
        id: "cn-w5-1",
        text: "Data service trên cloud: phần stateful của một hệ thống stateless",
        lesson: `**Mục tiêu.** Phân biệt được application service với data service, và cân được hai lựa chọn: dùng managed service hay tự vận hành.

**Đọc.** [5.1 Database cho hệ thống cloud native](#/docs/cnspring-05) để lấy định nghĩa state. Đọc kỹ [5.1.1 Data service trên cloud](#/docs/cnspring-05): Hình 5.1 (compute, network, storage), bốn thách thức scalability, resilience, hiệu năng, compliance, rồi Hình 5.2 về ai quản lý data service. Sau đó làm theo [5.1.2 Chạy PostgreSQL dưới dạng container](#/docs/cnspring-05): đọc lệnh \`docker run\` với ba biến \`POSTGRES_*\` và các lệnh \`docker stop\`, \`docker start\`, \`docker rm -fv\`.

**Bẫy.** Tưởng container PostgreSQL local giữ được dữ liệu. Sách không cấu hình volume, nên xóa container là mất hết; storage trong production được giao cho nhà cung cấp cloud. Đừng suy ra mọi data store resilient đều nhất quán: sách nói một số non-relational database chỉ bảo đảm *eventual consistency*. Ngoài ra, lệnh trong sách dùng \`postgres:14.4\`; dòng PostgreSQL 14 hết hỗ trợ từ 11/2026, dự án mới nên chọn bản còn được hỗ trợ. Các dòng lệnh có chú thích số sau dấu \`\\\` cũng không dán chạy nguyên xi được.

**Tự kiểm tra.** Vì sao application service chỉ cần compute và network còn data service cần thêm storage? Và khi nào một tổ chức có thể chọn storage on premises?`,
      },
      {
        id: "cn-w5-2",
        text: "Spring Data JDBC: connection pool, entity bất biến, optimistic locking và auditing",
        lesson: `**Mục tiêu.** Cấu hình được kết nối JDBC và viết được một entity record có \`@Id\`, \`@Version\`, audit field, kèm repository.

**Đọc.** [5.2 Data persistence với Spring Data JDBC](#/docs/cnspring-05): Hình 5.3 và khung so sánh với Spring Data JPA. [5.2.1 Kết nối database bằng JDBC](#/docs/cnspring-05): resource binding, Listing 5.3 với \`connection-timeout: 2000\` và \`maximum-pool-size: 5\`. [5.2.2 Định nghĩa persistent entity với Spring Data](#/docs/cnspring-05): Listing 5.4, 5.7, 5.8. [5.2.3 Bật và cấu hình JDBC auditing](#/docs/cnspring-05): Bảng 5.1 và Listing 5.11. [5.2.4 Data repository với Spring Data](#/docs/cnspring-05): Bảng 5.2, Listing 5.13 và 5.15.

**Bẫy.** Khi cập nhật, quên chép \`id\`, \`createdDate\`, \`version\` của bản ghi cũ: Spring Data JDBC coi object có \`id\` null và \`version\` 0 là mới và sẽ insert. Đừng tưởng query method tự khai báo cũng transactional sẵn như method của \`CrudRepository\`; bạn phải tự quyết định \`@Transactional\`. Với Boot 3, các package \`javax.*\` trong chương (kể cả \`javax.persistence\`) đổi thành \`jakarta.*\`.

**Tự kiểm tra.** Spring Data JDBC dựa vào đâu để quyết định insert hay update, và optimistic locking xử lý hai người cùng sửa một cuốn sách ra sao?`,
      },
      {
        id: "cn-w5-3",
        text: "Test persistence trên PostgreSQL thật bằng Testcontainers",
        lesson: `**Mục tiêu.** Viết được slice test và integration test chạy trên PostgreSQL thật, và giải thích được vì sao không thay bằng H2.

**Đọc.** [5.3 Test data persistence với Spring và Testcontainers](#/docs/cnspring-05): lập luận về environment parity là phần đáng đọc chậm nhất. [5.3.1 Cấu hình Testcontainers cho PostgreSQL](#/docs/cnspring-05): Listing 5.16 và URL \`jdbc:tc:postgresql:14.4:///\` ở Listing 5.17. Tiếp đến mục 5.3.2 ngay sau đó: Listing 5.18, lưu ý từng annotation \`@DataJdbcTest\`, \`@Import(DataConfig.class)\`, \`@AutoConfigureTestDatabase\`, \`@ActiveProfiles\`. Lướt [5.3.3 Integration test với @SpringBootTest và Testcontainers](#/docs/cnspring-05).

**Bẫy.** Cho rằng SQL và abstraction của Spring Data đủ chung nên H2 thay được PostgreSQL. Sách nói mỗi hãng có dialect và tính năng riêng, test trên database khác có thể bỏ lọt lỗi chỉ xảy ra ở production. Bẫy thứ hai: bỏ \`Replace.NONE\`, khi đó test quay về hành vi mặc định là dùng embedded database. Và quên \`@Import(DataConfig.class)\` thì auditing không được bật.

**Tự kiểm tra.** \`@DataJdbcTest\` giữ database sạch giữa các test bằng cách nào, và vì sao Listing 5.18 chuẩn bị dữ liệu bằng \`JdbcAggregateTemplate\` thay vì repository?`,
      },
      {
        id: "cn-w5-4",
        text: "Flyway: version control cho schema và thay đổi tương thích ngược",
        lesson: `**Mục tiêu.** Đặt tên và viết được versioned migration, và lên được kế hoạch đổi schema khi nhiều phiên bản ứng dụng cùng chạy.

**Đọc.** [5.4 Quản lý database trong production bằng Flyway](#/docs/cnspring-05), rồi [5.4.1 Hiểu về Flyway: version control cho database](#/docs/cnspring-05): versioned và repeatable migration, bảng \`flyway_schema_history\`, Hình 5.6. [5.4.2 Khởi tạo database schema bằng Flyway](#/docs/cnspring-05): bỏ \`schema.sql\` và \`spring.sql.init.mode\`, quy tắc tên file \`V1__Initial_schema.sql\`, Listing 5.21. Đọc kỹ nhất [5.4.3 Phát triển database bằng Flyway](#/docs/cnspring-05): Listing 5.22, 5.23 và chiến lược hai bước.

**Bẫy.** Thêm cột \`NOT NULL\` ngay trong một bước (sách in nhầm là \`NON NULL\`): dữ liệu cũ thành không hợp lệ và instance cũ trong rolling upgrade có thể hỏng. Sách cũng in "Spring Boot JDBC" ở chỗ đúng ra là Spring Data JDBC. Listing 5.20 chỉ thêm \`flyway-core\`; từ Flyway 10 bạn cần thêm \`flyway-database-postgresql\`. Phần undo migration được nhắc tới là tính năng của bản trả phí.

**Tự kiểm tra.** Khi deploy phiên bản có V2 lên database đã chạy V1, Flyway làm gì? Muốn \`publisher\` thành bắt buộc thì đi theo những bước nào?`,
      },
    ],
  },
  {
    id: "cn-w6",
    week: "Tuần 6",
    title: "Container hóa Spring Boot: image, Buildpacks, Docker Compose, commit stage",
    goal: "Đóng gói được một ứng dụng Spring Boot thành image có layer hợp lý và không chạy bằng root, chạy nó cùng PostgreSQL bằng Docker Compose và publish từ pipeline.",
    practice: "Lấy service đã làm ở tuần trước, build image theo hai cách: Dockerfile multi-stage có user riêng và `bootBuildImage`. So kích thước, user đang chạy và kết quả `grype` của hai image. Sau đó viết file Compose chạy service cùng PostgreSQL và ghi lại phải đổi gì trong `spring.datasource.url`.",
    resources: [
      { label: "Chương 6 — Container hóa Spring Boot", href: "#/docs/cnspring-06" },
      { label: "Cloud Native Buildpacks", href: "https://buildpacks.io" },
      { label: "Paketo Buildpacks", href: "https://paketo.io" },
    ],
    items: [
      {
        id: "cn-w6-1",
        text: "Image, layer, Dockerfile và container registry",
        lesson: `**Mục tiêu.** Giải thích được layer chỉ đọc và container layer, viết được Dockerfile nhỏ và đặt đúng tên image để push lên GHCR.

**Đọc.** [6.1.1 Hiểu về container image](#/docs/cnspring-06): copy-on-write, Hình 6.2 và 6.3, khung lưu ý về secret. [6.1.2 Tạo image bằng Dockerfile](#/docs/cnspring-06): Listing 6.1, Bảng 6.1 (chú ý \`ENTRYPOINT\` và \`CMD\`), lệnh \`docker build\` ở Hình 6.5, nguyên tắc đặt instruction hay đổi về cuối. [6.1.3 Publish image lên GitHub Container Registry](#/docs/cnspring-06): PAT với scope \`write:packages\`, quy ước \`<container_registry>/<namespace>/<name>[:<tag>]\`, \`docker tag\` rồi \`docker push\`.

**Bẫy.** Tưởng xóa file ở layer trên là xóa được secret; nó vẫn nằm nguyên ở layer dưới. Tưởng dữ liệu ghi trong container còn mãi: container layer mất khi container bị xóa. Ví dụ \`apt-get install default-jre\` trên Ubuntu 22.04 cho ra Java 11, không phải Java 17 mà sách dùng. Image chính thức của PostgreSQL tên là \`postgres\`, dù có câu trong chương gọi là \`postgresql\`.

**Tự kiểm tra.** Vì sao đổi một instruction giữa Dockerfile không làm mọi layer phải build lại, và layer nào bị tạo lại?`,
      },
      {
        id: "cn-w6-2",
        text: "Dockerfile cho Spring Boot: networking, layered JAR, user không phải root",
        lesson: `**Mục tiêu.** Nâng được Dockerfile một lệnh \`COPY\` thành multi-stage build với layered JAR và user riêng, và nối được hai container bằng tên.

**Đọc.** [6.2.1 Chuẩn bị Spring Boot để container hóa](#/docs/cnspring-06): port mapping và DNS tích hợp, Hình 6.8 đến 6.10. [6.2.2 Container hóa Spring Boot bằng Dockerfile](#/docs/cnspring-06): Listing 6.2 và biến \`SPRING_DATASOURCE_URL\`. [6.2.3 Build container image cho production](#/docs/cnspring-06): bốn layer \`dependencies\`, \`spring-boot-loader\`, \`snapshot-dependencies\`, \`application\`; Listing 6.3, 6.4; \`grype\`.

**Bẫy.** Để \`localhost\` trong URL database: bên trong container nó trỏ vào chính container, phải dùng \`polar-postgres\`. Chú thích Listing 6.2 nói base image có JRE, nhưng \`eclipse-temurin:17\` là image JDK (bản JRE là \`17-jre\`). Từ Boot 3.2, \`jarmode=tools\` thay \`layertools\` và \`JarLauncher\` chuyển sang \`org.springframework.boot.loader.launch\`, nên Listing 6.3 và 6.4 cần sửa trên bản mới.

**Tự kiểm tra.** Thêm một REST endpoint mới thì với layered JAR layer nào phải build lại, và vì sao cần hai stage?`,
      },
      {
        id: "cn-w6-3",
        text: "Cloud Native Buildpacks: image production không cần Dockerfile",
        lesson: `**Mục tiêu.** Quyết định được khi nào dùng Dockerfile, khi nào dùng Buildpacks, và build rồi publish image bằng Spring Boot plugin.

**Đọc.** Đoạn "Dockerfile hay Buildpacks" ở cuối [6.2.3 Build container image cho production](#/docs/cnspring-06): góc nhìn lập trình viên và góc nhìn người vận hành. Sau đó [6.2.4 Container hóa Spring Boot bằng Cloud Native Buildpacks](#/docs/cnspring-06): builder, chuỗi buildpack, Paketo; Listing 6.5 với \`BP_JVM_VERSION\`; Listing 6.6 và các cờ \`--imageName\`, \`--publishImage\`, \`-PregistryToken\`. Bước xóa package tạo thủ công ở cuối mục đọc lướt.

**Bẫy.** Làm theo cảnh báo ARM64 và dùng builder \`thomasvitale/java-builder-arm64\`: đó là bản thử nghiệm, nay Paketo đã hỗ trợ ARM64 nên không còn cần, kể cả \`--platform linux/amd64\`. Cũng đừng đưa token vào \`build.gradle\`; sách truyền nó qua Gradle property và khuyên dùng token thay cho password. Tag ngầm \`latest\` chỉ tạm dùng, không nên dùng trong production.

**Tự kiểm tra.** Buildpacks giải quyết vấn đề gì mà việc copy một Dockerfile "hoàn hảo" sang nhiều repository không giải quyết được? Sách khuyên chọn cách nào?`,
      },
      {
        id: "cn-w6-4",
        text: "Docker Compose, remote debug và publish release candidate bằng GitHub Actions",
        lesson: `**Mục tiêu.** Mô tả được hệ thống local bằng file Compose có debug, và hoàn thiện commit stage tới bước push image đã quét.

**Đọc.** [6.3.1 Dùng Docker Compose để quản lý vòng đời container](#/docs/cnspring-06): Listing 6.7, \`BPL_JVM_THREAD_COUNT=50\` so với mặc định 250, network tự tạo. [6.3.2 Debug container Spring Boot](#/docs/cnspring-06): Listing 6.8, port 8001, Hình 6.13. [6.4.1 Build release candidate trong commit stage](#/docs/cnspring-06): build artifact đúng một lần, ký image, Hình 6.15. [6.4.2 Publish container image bằng GitHub Actions](#/docs/cnspring-06): Listing 6.10, 6.11 và ba quyền của job \`package\`.

**Bẫy.** Tưởng \`depends_on\` đợi PostgreSQL sẵn sàng nhận kết nối; dạng ngắn này chỉ sắp thứ tự khởi động. Tưởng pipeline đỏ khi có lỗ hổng: Listing 6.11 đặt \`fail-build: false\`. Lệnh \`docker-compose\` nay là \`docker compose\` và khóa \`version\` đã bỏ; các action trong workflow cũng đã cũ.

**Tự kiểm tra.** Vì sao job đóng gói không push image ngay lúc \`bootBuildImage\`, và job đó chỉ chạy khi nào?`,
      },
    ],
  },
  {
    id: "cn-w7",
    week: "Tuần 7",
    title: "Kubernetes cho lập trình viên Spring: Pod, Deployment, Service, disposability",
    goal: "Tự viết được Deployment và Service cho một ứng dụng Spring Boot, deploy lên minikube, scale lên hai replica và giải thích được từng bước khi một Pod bị tắt.",
    practice: "Lấy một ứng dụng Spring Boot bất kỳ của bạn, build image, nạp vào minikube và viết `deployment.yml` cùng `service.yml` có graceful shutdown, hook `preStop` và hai replica. Xóa một Pod rồi ghi lại output `kubectl get pods` trước và sau. Chạy `kubeconform -strict` trên thư mục manifest và lưu kết quả.",
    resources: [
      { label: "Chương 7 — Kiến thức nền tảng Kubernetes cho Spring Boot", href: "#/docs/cnspring-07" },
      { label: "minikube.sigs.k8s.io — minikube", href: "https://minikube.sigs.k8s.io/" },
      { label: "tilt.dev — Tilt", href: "https://tilt.dev/" },
    ],
    items: [
      {
        id: "cn-w7-1",
        text: "Từ Docker sang Kubernetes: Control Plane, node, Pod và Deployment",
        lesson: `**Mục tiêu.** Nói được Docker một máy thiếu gì, và quan hệ giữa container, Pod, ReplicaSet, Deployment.

**Đọc.** [7.1 Chuyển từ Docker sang Kubernetes](#/docs/cnspring-07) — so Hình 7.1 với Hình 7.2 rồi ghi ra bốn thành phần Cluster, Control Plane, worker node, Pod. Ở [7.1.1 Làm việc với cluster Kubernetes cục bộ](#/docs/cnspring-07), tự chạy \`minikube start\` với profile \`polar\` và kiểm tra context bằng \`kubectl config current-context\`. [7.1.2 Quản lý data service trong cluster cục bộ](#/docs/cnspring-07) đọc lướt: chỉ cần PostgreSQL chạy được. Dừng kỹ ở [7.2.2 Điều khiển Pod bằng Deployment](#/docs/cnspring-07): Hình 7.4, desired state so với actual state, controller. Kết bằng [7.2.3 Tạo Deployment cho ứng dụng Spring Boot](#/docs/cnspring-07) — bốn phần của manifest (Hình 7.5), rồi Listing 7.2: \`selector\` phải khớp label trong \`template\`.

**Bẫy.** Chú thích số 5 của Listing 7.2 ghi là "Tên của Pod", thực ra đó là tên container; tên Pod do Deployment sinh ra, có hậu tố ngẫu nhiên. Image trong listing không có tag nên \`latest\` được ngầm dùng. Mẹo dùng builder \`thomasvitale/java-builder-arm64\` nay không còn cần vì Paketo đã hỗ trợ ARM64. Và minikube không thấy image cục bộ cho tới khi bạn chạy \`minikube image load\`.

**Tự kiểm tra.** Khi một replica bị crash, object nào phát hiện và tạo Pod thay thế? Vì sao manifest khai báo được coi là declarative, khác với lệnh imperative?`,
      },
      {
        id: "cn-w7-2",
        text: "Service discovery và load balancing: phía client so với phía server",
        lesson: `**Mục tiêu.** Giải thích được vì sao địa chỉ IP và DNS round-robin không đủ trên cloud, chọn giữa hai pattern service discovery và viết được Service ClusterIP.

**Đọc.** [7.3.1 Hiểu về service discovery và load balancing](#/docs/cnspring-07) — chú ý lý do cache DNS làm hỏng cách round-robin, và khái niệm service registry. [7.3.2 Service discovery và load balancing phía client](#/docs/cnspring-07) đọc để biết cái được (toàn quyền chiến lược, ví dụ hedging) và cái mất (thêm registry, code ở mọi ngôn ngữ). Đọc kỹ [7.3.3 Service discovery và load balancing phía server](#/docs/cnspring-07): Hình 7.9, IP của Service cố định, kube-proxy chuyển tiếp mà không phân giải DNS thêm. Ở [7.3.4 Expose ứng dụng Spring Boot bằng Kubernetes Service](#/docs/cnspring-07), chép Listing 7.3 và phân biệt \`port: 80\` với \`targetPort: 9001\`.

**Bẫy.** Đừng nghĩ ClusterIP làm ứng dụng ra được ngoài: loại này chỉ expose trong cluster. Để thử từ máy mình, sách dùng \`kubectl port-forward service/catalog-service 9001:80\`, một công cụ lúc phát triển; truy cập từ ngoài đúng nghĩa là Ingress ở chương 9. Spring Cloud Kubernetes Discovery Server chỉ là đường chuyển tiếp cho ứng dụng cũ, sách khuyên dần dùng discovery native.

**Tự kiểm tra.** Catalog Service gọi \`jdbc:postgresql://polar-postgres/polardb_catalog\`: tên \`polar-postgres\` được phân giải thành địa chỉ của cái gì, và thành phần nào chọn Pod nhận kết nối?`,
      },
      {
        id: "cn-w7-3",
        text: "Disposability: fast startup, graceful shutdown, preStop và scale bằng replica",
        lesson: `**Mục tiêu.** Vẽ được trình tự khi một Pod bị tắt và cấu hình sao cho client không thấy lỗi.

**Đọc.** [7.4.1 Đảm bảo disposability: Fast startup](#/docs/cnspring-07) lướt nhanh. Đọc kỹ [7.4.2 Đảm bảo disposability: Graceful shutdown](#/docs/cnspring-07): \`server.shutdown: graceful\`, \`timeout-per-shutdown-phase\` 15 giây, grace period 30 giây của Kubernetes, \`SIGTERM\` rồi \`SIGKILL\`, và Listing 7.4 với hook \`preStop\` chạy \`sleep 5\`. Sau đó [7.4.3 Scale ứng dụng Spring Boot](#/docs/cnspring-07): thêm \`replicas: 2\` (Listing 7.5), xóa một Pod và quan sát cột AGE.

**Bẫy.** Bật graceful shutdown trong Spring là chưa đủ: Kubernetes gửi \`SIGTERM\` và gỡ Pod khỏi đường định tuyến song song, nên một khoảng ngắn request mới vẫn tới Pod đang tắt. \`preStop\` tồn tại để lấp khe đó. Từ Spring Boot 3.4 graceful shutdown đã bật mặc định, khác với mô tả trong sách. Output mẫu có AGE \`3m94s\` là không thể có. Khi cộng thời gian, nhớ \`sleep\` cũng tiêu vào grace period của Kubernetes.

**Tự kiểm tra.** Vì sao grace period của Spring Boot nên nhỏ hơn của Kubernetes? Và vì sao ứng dụng phải stateless thì mới scale in được an toàn?`,
      },
      {
        id: "cn-w7-4",
        text: "Inner development loop với Tilt và kiểm tra manifest trong commit stage",
        lesson: `**Mục tiêu.** Tự động hóa vòng sửa code, build, deploy ở máy mình, và chặn được manifest sai ngay trong pipeline.

**Đọc.** [7.5.1 Inner development loop với Tilt](#/docs/cnspring-07) — đọc Listing 7.6 và chỉ ra ba khối trong Tiltfile: \`custom_build\`, \`k8s_yaml\`, \`k8s_resource\`; thử \`tilt up\` rồi \`tilt down\`. [7.5.2 Trực quan hóa Kubernetes workload bằng Octant](#/docs/cnspring-07) chỉ lướt. Rồi [7.6.1 Kiểm tra hợp lệ Kubernetes manifest trong commit stage](#/docs/cnspring-07): vì sao kiểm ở commit stage thay vì đợi tới acceptance stage, và cờ \`--strict\` làm gì. [7.6.2 Tự động hóa việc kiểm tra Kubernetes manifest bằng GitHub Actions](#/docs/cnspring-07) cho Listing 7.7.

**Bẫy.** Hai công cụ trong chương đã lỗi thời: Octant đã archive, Kubeval được thay bằng kubeconform; hãy giữ ý tưởng, đổi công cụ. Phiên bản kubectl 1.24.3 trong Listing 7.7 cũng đã cũ. Và đừng tưởng manifest hợp lệ là deploy thành công: bước này chỉ kiểm manifest khớp schema của Kubernetes API, không kiểm image có tồn tại hay ứng dụng khởi động được.

**Tự kiểm tra.** Tilt tự động hóa những bước nào mà trước đó bạn làm tay? \`kubeval --strict\` bắt được loại lỗi nào?`,
      },
    ],
  },
];
