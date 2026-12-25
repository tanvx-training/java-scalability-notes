// Đáp án mẫu cho câu tự kiểm — track Cloud Native Spring in Action (Thomas Vitale, Manning).
// Khoá = id mục bài học. a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cn-w1-1": {
    a: "Ba chữ P là platforms (chạy trên các cloud phân tán, động), properties (scalable, loosely coupled, chịu lỗi, quản trị được, quan sát được) và practices (tự động hóa, continuous delivery, DevOps). Ở IaaS người dùng trực tiếp cấp phát và quản lý máy chủ ảo, lưu trữ, mạng và tự cài OS, thư viện. Ở CaaS họ không kiểm soát tài nguyên virtualization mà cấp phát và quản lý container, còn cloud provider lo tài nguyên bên dưới.",
    k: [
      "Platforms, properties, practices",
      "IaaS: người dùng quản lý virtual machine và phần mềm trên đó",
      "CaaS: người dùng quản lý container, provider lo tài nguyên bên dưới",
    ],
  },
  "cn-w1-2": {
    a: "Fault là khiếm khuyết: method trả về null dù đặc tả yêu cầu khác null. Error là sai lệch hành vi do fault gây ra: `NullPointerException` bị ném. Failure là khi exception không được bắt khiến hệ thống trả 500 cho mọi request. Observability là suy ra trạng thái bên trong từ đầu ra bên ngoài (metric, log, trace); manageability là thay đổi trạng thái hay hành vi bằng đầu vào bên ngoài như cấu hình. Cả hai đều không sửa artifact.",
    k: [
      "Fault: null trái đặc tả; error: NullPointerException; failure: 500",
      "Observability đọc trạng thái từ đầu ra bên ngoài",
      "Manageability đổi hành vi từ bên ngoài mà không sửa code",
    ],
  },
  "cn-w1-3": {
    a: "Continuous delivery bảo đảm sau mỗi thay đổi phần mềm ở trạng thái deploy được lên production, còn lúc nào release là quyết định kinh doanh. Continuous deployment thêm bước cuối vào pipeline: tự động deploy bản mới lên production sau mỗi thay đổi. Immutable server không bị sửa sau lần cấu hình đầu: thay đổi được định nghĩa thành code, một server mới được cấp phát và cấu hình từ code đó, còn server cũ bị hủy.",
    k: [
      "Delivery: luôn release được, release là quyết định kinh doanh",
      "Deployment: tự động đưa lên production sau mỗi thay đổi",
      "Immutable server: dựng máy mới từ code mới rồi hủy máy cũ",
    ],
  },
  "cn-w1-4": {
    a: "Application service là stateless, triển khai logic. Data service là stateful, lưu mọi loại state, tức những gì phải giữ lại khi tắt service hay khởi chạy instance mới, ví dụ PostgreSQL, Redis, RabbitMQ; có thể tự quản lý hoặc dùng managed service của cloud provider. Cách giao tiếp ảnh hưởng tới thuộc tính tổng thể của hệ thống: request/response đồng bộ và cách dựa trên event cho mức resilience khác nhau.",
    k: [
      "Application service stateless, data service stateful",
      "State là thứ phải còn khi tắt service hoặc thêm instance",
      "Loại interaction quyết định mức resilience của ứng dụng",
    ],
  },
  "cn-w2-1": {
    a: "Build là artifact immutable gồm codebase đã compile cùng dependency. Release là build kết hợp với một cấu hình cụ thể cho deployment, cũng immutable và định danh duy nhất (semantic version hoặc timestamp), nên rollback được. Khi nhận tín hiệu terminate, web process ngừng nhận request mới, xử lý nốt request đang dở rồi thoát; worker process phải trả các job đang phụ trách lại work queue rồi mới thoát.",
    k: [
      "Release = build + cấu hình của deployment, immutable, có định danh riêng",
      "Web process hoàn tất request đang xử lý rồi mới thoát",
      "Worker process trả job về work queue trước khi thoát",
    ],
  },
  "cn-w2-2": {
    a: "Nó gộp `@Configuration` (class là nguồn định nghĩa bean), `@ComponentScan` (tự tìm và đăng ký bean) và `@EnableAutoConfiguration` (bật auto-configuration). Auto-configuration kích hoạt theo điều kiện như class có trong classpath, bean đã tồn tại hay giá trị property. Vì dự án phụ thuộc `spring-boot-starter-web`, Spring Boot khởi tạo một Tomcat embedded, mặc định nghe port 8080, với cấu hình tối thiểu.",
    k: [
      "@Configuration, @ComponentScan, @EnableAutoConfiguration",
      "Auto-configuration dựa trên classpath, bean và property",
      "spring-boot-starter-web kéo theo Tomcat embedded ở port 8080",
    ],
  },
  "cn-w2-3": {
    a: "Docker Desktop for Mac chỉ cài Docker client trên macOS; Docker server (daemon) nằm trong một virtual machine Linux nhẹ, nên container chạy trên máy ảo đó (`docker version` cho thấy client là darwin, server là linux). Container mặc định bị cô lập với host; `-p 8080:8080` là port mapping, chuyển traffic từ port 8080 của máy bạn vào port 8080 trong container để truy cập được `localhost:8080`.",
    k: [
      "Server Docker chạy trong VM Linux, máy Mac chỉ có client",
      "Container mặc định cô lập với host",
      "-p ánh xạ port của host vào port của container",
    ],
  },
  "cn-w2-4": {
    a: "Mặc định minikube pull image từ Docker Hub và không truy cập được image local, nên phải import `catalog-service:0.0.1-SNAPSHOT` vào cluster bằng tay. Pod là instance ephemeral của ứng dụng; Deployment khai báo trạng thái mong muốn, tạo Pod cho mỗi instance, giữ chúng khỏe và thay Pod chết bằng Pod mới, đồng thời quản lý chúng như một tập. Nhờ vậy platform lo việc khởi tạo thay bạn.",
    k: [
      "minikube không thấy image local, chỉ pull từ registry",
      "Pod là ephemeral, có thể chết bất cứ lúc nào",
      "Deployment duy trì trạng thái mong muốn và thay Pod chết",
    ],
  },
  "cn-w3-1": {
    a: "Trên server dùng chung, nhiều ứng dụng nằm trong cùng một application server hoặc web server, nên một thay đổi ở cấp server phải được phối hợp với các team khác và áp dụng cho tất cả, hạn chế sự tiến hóa của từng ứng dụng. Việc deploy còn phụ thuộc vào máy có sẵn server, làm giảm tính portable. Fat-JAR (uber-JAR) chứa chính ứng dụng, các dependency và embedded server, nên chỉ cần JVM là chạy được.",
    k: [
      "Server dùng chung tạo coupling: đổi cấu hình server phải phối hợp mọi team",
      "Deploy phụ thuộc server có sẵn nên kém portable",
      "Fat-JAR gồm ứng dụng, dependency và embedded server, chỉ cần JVM",
    ],
  },
  "cn-w3-2": {
    a: "Property `server.tomcat.connection-timeout` giới hạn thời gian Tomcat chờ từ lúc chấp nhận kết nối TCP đến lúc thực sự nhận được HTTP request, và cũng giới hạn thời gian đọc body khi có body. Nó giúp chống DoS kiểu mở kết nối rồi không gửi gì, khiến thread bị giữ. Trong hệ phân tán cao, chờ quá vài giây dễ dẫn đến cascading failure do instance bị treo lâu, nên sách gợi ý khoảng `2s`.",
    k: [
      "Chờ từ khi nhận kết nối TCP đến khi nhận HTTP request, gồm cả đọc body",
      "Chống DoS giữ thread bằng kết nối không gửi request",
      "Chờ lâu dễ gây cascading failure; gợi ý khoảng `2s`",
    ],
  },
  "cn-w3-3": {
    a: "`BookNotFoundException` ánh xạ sang 404 Not Found, `BookAlreadyExistsException` sang 422 Unprocessable Entity, còn `MethodArgumentNotValidException` (vi phạm ràng buộc validation) sang 400 Bad Request, kèm map tên trường và thông báo lỗi. Gom vào một class `@RestControllerAdvice` giúp xử lý lỗi tập trung, tách khỏi code ném exception, nên domain không phải biết gì về HTTP.",
    k: [
      "Không tìm thấy là 404, sách trùng là 422",
      "Vi phạm validation là 400 kèm thông báo theo từng trường",
      "`@RestControllerAdvice` tách xử lý lỗi HTTP khỏi code ném exception",
    ],
  },
  "cn-w3-4": {
    a: "`@WebMvcTest` load một application context trong môi trường web mock, không có server đang chạy, cấu hình hạ tầng Spring MVC và chỉ đưa vào các bean mà tầng MVC dùng như `@RestController` và `@RestControllerAdvice`; có thể giới hạn ở một controller. `@MockBean` không chỉ mock class mà còn đưa mock vào application context, nên mỗi khi autowire bean đó, Spring inject mock thay cho implementation thật.",
    k: [
      "Chỉ load slice Spring MVC trong môi trường web mock, không có server",
      "Test controller bằng `MockMvc`, cộng tác viên ngoài slice phải mock",
      "`@MockBean` đưa mock vào application context và được inject thay bean thật",
    ],
  },
  "cn-w4-1": {
    a: "Với `@Value` hay `Environment` bạn vẫn hardcode property key trong code, khó quản lý khi nhiều lên; bean `@ConfigurationProperties` gom dữ liệu cấu hình theo prefix, dễ bảo trì, có kiểu và được team Spring khuyến nghị. Profile `testdata` không đặt trong application.yml vì bật theo mặc định thì nếu quên ghi đè, production sẽ nạp dữ liệu test; thay vào đó chỉ đặt cho task `bootRun` trong build.gradle.",
    k: [
      "`@Value` vẫn hardcode key; bean theo prefix dễ bảo trì hơn",
      "Bật `testdata` mặc định có nguy cơ lọt dữ liệu test vào production",
      "Profile được đặt riêng cho `bootRun` ở môi trường local",
    ],
  },
  "cn-w4-2": {
    a: "Tham số dòng lệnh `--polar.greeting` thắng, kế đến là JVM system property `-D`, rồi mới đến environment variable `POLAR_GREETING`; tất cả đều trên file cấu hình. Sách vẫn khuyên environment variable vì mọi hệ điều hành đều hỗ trợ nên portable, và Spring tự đọc chúng từ môi trường, không phải đổi lệnh chạy ứng dụng như với tham số CLI hay JVM property, nhờ đó ít lỗi hơn.",
    k: [
      "Thứ tự: tham số dòng lệnh, JVM system property, environment variable, file",
      "Environment variable portable trên mọi hệ điều hành",
      "Không phải đổi lệnh chạy nên ít lỗi lúc deploy",
    ],
  },
  "cn-w4-3": {
    a: "`{label}` là yếu tố phân biệt do backend định nghĩa; với Git nó có thể là tag, tên branch hoặc commit ID, dùng để lấy một tập file cấu hình theo version, và `default-label` chọn branch mặc định như `main`. `force-pull` khiến server pull bản mới từ remote mỗi khi bản clone local bị hỏng, loại bỏ mọi thay đổi local, nhờ đó luôn phục vụ đúng dữ liệu trong remote repository.",
    k: [
      "Label với Git là tag, branch hoặc commit ID",
      "`force-pull` pull lại khi bản local bị hỏng và bỏ thay đổi local",
      "Mục đích là phục vụ đúng dữ liệu trong remote repository",
    ],
  },
  "cn-w4-4": {
    a: "Sau khi commit và push, Config Service đã trả giá trị mới (kiểm bằng `/catalog-service/default` trên port 8888), nhưng Catalog Service vẫn trả thông điệp cũ vì chưa nhận tín hiệu nào. Cần gửi `POST` tới `/actuator/refresh` trên chính instance Catalog Service ở port 9001, endpoint này do Spring Boot Actuator cung cấp và phải được expose tường minh; sau đó bean `PolarProperties` nạp lại giá trị mới mà không restart.",
    k: [
      "Config server trả giá trị mới, client vẫn giữ giá trị cũ",
      "`POST /actuator/refresh` gửi tới instance client, phải expose tường minh",
      "Bean cấu hình được nạp lại mà không restart hay build lại",
    ],
  },
  "cn-w5-1": {
    a: "Application service được thiết kế stateless: không giữ gì cần sống sót khi tắt đi và khởi động instance mới, nên chỉ dùng tài nguyên compute và network. Data service là thành phần stateful (database, message broker), phải giữ state nên cần thêm storage. Tổ chức xử lý dữ liệu rất nhạy cảm, như cơ sở y tế và ngân hàng, có thể chọn cloud native storage on premises vì thách thức compliance: họ cần kiểm soát việc quản lý dữ liệu tốt hơn và bảo đảm tuân thủ các luật, quy định liên quan như GDPR hay HIPAA.",
    k: [
      "Application service stateless nên chỉ cần compute và network",
      "Data service stateful phải giữ state nên cần storage",
      "On premises khi dữ liệu nhạy cảm và cần kiểm soát để tuân thủ quy định",
    ],
  },
  "cn-w5-2": {
    a: "Khi field `@Id` là `null` và field `@Version` là `0`, Spring Data JDBC coi đó là object mới, insert và để database sinh định danh; khi các giá trị đã được cung cấp, nó coi object đã có và update. Với optimistic locking, người dùng được đọc đồng thời; lúc update, ứng dụng kiểm tra xem có thay đổi nào kể từ lần đọc cuối không, dựa trên số phiên bản tự tăng sau mỗi lần update. Nếu có, thao tác không được thực hiện và một exception được ném ra.",
    k: [
      "`@Id` null và `@Version` 0 là object mới nên insert, ngược lại update",
      "Số phiên bản tự tăng sau mỗi lần update thành công",
      "Update dựa trên dữ liệu đã bị người khác đổi thì bị từ chối bằng exception",
    ],
  },
  "cn-w5-3": {
    a: "`@DataJdbcTest` cho mỗi test method chạy trong một transaction và rollback khi method kết thúc, nên cuốn sách tạo trong test không còn lại trong database. Dữ liệu được chuẩn bị bằng `JdbcAggregateTemplate`, một object cấp thấp hơn repository, vì repository chính là đối tượng đang được test: dùng nó đi đường khác để dựng context thì test không phụ thuộc vào thứ mình đang kiểm tra. Bản thân database là một container PostgreSQL mà Testcontainers tạo trước khi test chạy và xóa sau khi xong.",
    k: [
      "Mỗi test method chạy trong transaction và được rollback khi kết thúc",
      "Repository là đối tượng đang được test nên không dùng nó để dựng dữ liệu",
      "`JdbcAggregateTemplate` là object cấp thấp hơn để chuẩn bị context",
    ],
  },
  "cn-w5-4": {
    a: "Flyway đối chiếu với bảng `flyway_schema_history`: V1 đã được áp dụng nên bị bỏ qua, chỉ V2 được thực thi, thêm cột `publisher` tùy chọn để dữ liệu cũ vẫn hợp lệ. Muốn bắt buộc, làm tiếp ở phiên bản thứ ba: một SQL migration ép cột thành NOT NULL, cùng một Java migration thêm nhà xuất bản cho mọi cuốn sách hiện có còn thiếu (về thứ tự, dữ liệu phải được điền trước khi ràng buộc có hiệu lực). Chia hai bước như vậy giữ backward compatibility, vì trong lúc rolling upgrade instance cũ và mới cùng chạy.",
    k: [
      "Flyway bỏ qua V1 đã áp dụng và chỉ chạy V2",
      "Bước đầu thêm `publisher` dạng tùy chọn",
      "Phiên bản sau điền dữ liệu thiếu và ép NOT NULL",
      "Instance cũ phải vẫn chạy đúng trong lúc rolling upgrade",
    ],
  },
  "cn-w6-1": {
    a: "Mỗi instruction tạo ra một layer là delta so với layer trước, và Docker cache tất cả. Khi chỉ đổi một instruction rồi build lại, các layer nằm dưới nó được lấy từ cache; chỉ layer đó và các layer sau nó được tạo lại. Vì vậy nên đặt những instruction thay đổi thường xuyên về cuối Dockerfile. Lợi ích cũng có khi phân phối: chạy phiên bản mới của một image trong registry thì chỉ các layer mới phải tải về.",
    k: [
      "Docker cache từng layer, layer phía dưới chỗ đổi được tái sử dụng",
      "Layer bị đổi và mọi layer sau nó được tạo lại",
      "Instruction hay thay đổi nên đặt cuối Dockerfile",
    ],
  },
  "cn-w6-2": {
    a: "Chỉ layer `application`, chứa class và resource của ứng dụng, phải build lại; các layer dependency không đổi được lấy từ cache và khi nâng cấp production cũng chỉ layer mới phải tải về node. Cần multi-stage build vì phải giải nén file JAR thành bốn layer nhưng không muốn giữ JAR gốc trong image cuối, nếu giữ thì việc tối ưu vô nghĩa. Stage đầu trích layer, stage thứ hai copy từng layer thành image layer riêng, còn kết quả stage đầu bị loại bỏ.",
    k: [
      "Chỉ layer `application` phải build và tải lại",
      "Stage đầu giải nén JAR thành các layer",
      "Stage hai copy từng layer, bỏ JAR gốc khỏi image cuối",
    ],
  },
  "cn-w6-3": {
    a: "Copy Dockerfile sang nhiều repository khiến khó giữ các team thống nhất, khó kiểm tra họ có theo đúng Dockerfile đã phê duyệt, khó đồng bộ thay đổi trong toàn tổ chức và khó biết ai chịu trách nhiệm gì, tức là khó kiểm soát và bảo vệ supply chain. Buildpacks tự build OCI image sẵn sàng cho production từ mã nguồn, tập trung vào tính nhất quán, bảo mật, hiệu năng và governance, đồng thời cho người vận hành một công cụ kiểm soát artifact toàn tổ chức. Sách khuyên dùng Buildpacks trừ khi có lý do hợp lý để không dùng.",
    k: [
      "Copy Dockerfile khó giữ thống nhất, khó kiểm tra và đồng bộ, mơ hồ trách nhiệm",
      "Buildpacks cho tính nhất quán, bảo mật, hiệu năng, governance",
      "Sách khuyên Buildpacks trừ khi có lý do hợp lý để không dùng",
    ],
  },
  "cn-w6-4": {
    a: "Vì muốn quét lỗ hổng image bằng grype trước khi publish: image chứa cả system library, thứ chưa được phân tích khi quét codebase. Vì vậy job build image, quét, upload báo cáo SARIF, đăng nhập registry rồi mới `docker push`. Job “Package and Publish” chỉ chạy trên branch `main` và chỉ khi job `build` (Build and Test) đã thành công. Lưu ý Listing 6.11 không làm build thất bại khi có lỗ hổng.",
    k: [
      "Quét lỗ hổng image trước khi publish",
      "Image có system library chưa được phân tích ở bước quét codebase",
      "Chỉ chạy trên branch `main` và sau khi job `build` thành công",
    ],
  },
  "cn-w7-1": {
    a: "Deployment quản lý replication qua một ReplicaSet; ReplicaSet so số Pod đang chạy với desired state, thấy thiếu thì tạo Pod mới. Manifest là declarative vì bạn chỉ khai báo trạng thái muốn đạt (ví dụ ba replica, image nào) rồi `apply`, còn Kubernetes tự tìm cách đạt tới và liên tục reconcile actual state với nó. Lệnh imperative thì bạn ra lệnh từng thao tác tạo, xóa, lại thiếu version control và khả năng tái lập.",
    k: [
      "ReplicaSet (do Deployment quản lý) tạo Pod thay thế",
      "Declarative: khai báo desired state, Kubernetes tự reconcile",
      "Manifest version control được và tái lập được",
    ],
  },
  "cn-w7-2": {
    a: "`polar-postgres` là tên của object Service expose Pod PostgreSQL. DNS server cục bộ trong Control Plane phân giải tên đó thành cluster IP của chính Service, địa chỉ cố định suốt vòng đời Service, chứ không phải IP của Pod. Sau đó kube-proxy chặn kết nối tới Service và chuyển tiếp tới một trong các Pod đang sẵn sàng mà Service nhắm tới bằng label selector, theo chiến lược load balancing tùy loại Service và cấu hình proxy.",
    k: [
      "Tên phân giải thành cluster IP cố định của Service, không phải IP Pod",
      "kube-proxy chọn một Pod sẵn sàng theo chiến lược load balancing",
      "Service chọn Pod đích bằng label selector",
    ],
  },
  "cn-w7-3": {
    a: "Nếu hết grace period của Kubernetes (mặc định 30 giây) mà Pod chưa kết thúc, Kubernetes gửi `SIGKILL` và cắt ngang request đang xử lý. Đặt grace period của Spring nhỏ hơn (sách dùng 15 giây) để chính ứng dụng quyết định khi nào kết thúc. Còn stateless vì instance bị tắt là mất mọi state giữ trong nó; state cần lâu dài phải nằm ở data service như PostgreSQL, khi đó thêm bớt replica không làm mất dữ liệu.",
    k: [
      "Quá grace period thì Kubernetes gửi `SIGKILL`",
      "Spring nhỏ hơn để ứng dụng tự quyết định lúc kết thúc",
      "State để ở data service, tắt instance không mất gì",
    ],
  },
  "cn-w7-4": {
    a: "Tilt đóng gói ứng dụng thành image bằng Cloud Native Buildpacks, đưa image lên cluster cục bộ, apply các YAML manifest, bật port forwarding và cho xem log; nó còn theo dõi `build.gradle` và `src` để build lại khi code đổi. `kubeval --strict` kiểm manifest theo schema của Kubernetes API và không cho phép property không được định nghĩa trong schema, ví dụ một field gõ sai tên.",
    k: [
      "Build image, nạp vào cluster, apply manifest, port forward, log",
      "Tự build lại khi mã nguồn thay đổi",
      "`--strict` từ chối property không có trong schema",
    ],
  },
  "cn-w8-1": {
    a: "Thread không chờ: nó đăng ký một callback rồi đi xử lý request khác; khi dữ liệu sẵn sàng, một thông báo được gửi và một thread đang rảnh thực thi callback, không nhất thiết là thread ban đầu. Backpressure cho consumer kiểm soát lượng dữ liệu nhận mỗi lần, bảo vệ nó khỏi bị producer gửi nhiều hơn khả năng xử lý, vốn làm ứng dụng chậm, mất phản hồi, lan truyền sự cố hoặc sập cả hệ thống.",
    k: [
      "Thread được giải phóng, callback chạy trên một thread rảnh bất kỳ",
      "Consumer quyết định lượng dữ liệu nhận mỗi lần",
      "Tránh consumer bị quá tải và lan truyền sự cố",
    ],
  },
  "cn-w8-2": {
    a: "`orderRepository::save` không trả về một object Java thường mà trả về một publisher `Mono<Order>`. `map()` dành cho ánh xạ giữa hai kiểu thường nên sẽ bọc kết quả thêm một lớp, cho ra `Mono<Mono<Order>>`. `flatMap()` kỳ vọng hàm ánh xạ trả về một reactive stream, nên nó xử lý publisher đó và trả về đúng `Mono<Order>`.",
    k: [
      "`save` trả về publisher chứ không phải object thường",
      "`map()` cho ra `Mono<Mono<Order>>`",
      "`flatMap()` làm phẳng thành `Mono<Order>`",
    ],
  },
  "cn-w8-3": {
    a: "404 là kết quả có nghĩa (sách không có trong catalog), retry cũng vô ích. Đặt `onErrorResume(NotFound)` trước `retryWhen()` biến lỗi đó thành `Mono.empty()` nên retry không bị kích hoạt. Với lệnh ghi, hết timeout không có nghĩa phía server chưa xử lý: request có thể đã được thực hiện nhưng phản hồi đến trễ, nên phải xử lý đúng và báo cho người dùng trạng thái thật; retry mù có thể ghi hai lần. Lệnh đọc idempotent nên không sao.",
    k: [
      "404 được đổi thành rỗng trước khi tới `retryWhen()` nên không retry",
      "Timeout không chứng minh server chưa xử lý lệnh ghi",
      "Chỉ retry request idempotent",
    ],
  },
  "cn-w8-4": {
    a: "Test ghi đè `spring.r2dbc.url`, `spring.r2dbc.username`, `spring.r2dbc.password` và `spring.flyway.url` để trỏ tới PostgreSQL trong test container. Cần cả URL của Flyway vì Flyway chưa hỗ trợ R2DBC: nó migrate schema qua JDBC driver bằng một URL riêng (`getJdbcUrl`), còn ứng dụng truy cập dữ liệu qua URL R2DBC tự dựng từ host, port đã ánh xạ và tên database.",
    k: [
      "Ghi đè URL, username, password của R2DBC và URL của Flyway",
      "Flyway chạy qua JDBC nên cần URL riêng",
      "Chuỗi R2DBC phải tự dựng từ container",
    ],
  },
  "cn-w9-1": {
    a: "`firstBackoff` là 50 ms, hệ số 2 và `basedOnPreviousValue` bằng false, nên độ trễ tính theo `firstBackoff * (factor ^ n)`, bắt đầu từ cỡ 50 ms, tăng gấp đôi và bị chặn ở `maxBackOff` 500 ms, tối đa ba lần retry. Edge server là điểm vào của cả hệ thống nên có nguy cơ thành single point of failure; hai replica là mức giảm thiểu cơ bản, giống cách làm với config server.",
    k: [
      "Bắt đầu 50 ms, hệ số 2, trần 500 ms",
      "Tối đa 3 lần, chỉ `GET` lỗi 5xx hoặc exception đã liệt kê",
      "Điểm vào duy nhất dễ thành single point of failure",
    ],
  },
  "cn-w9-2": {
    a: "Đến request thứ 20 window đầy, tỉ lệ lỗi vượt ngưỡng nên ghi event `FAILURE_RATE_EXCEEDED` rồi `STATE_TRANSITION` từ CLOSED sang OPEN. Request 21 không được gửi tới Order Service và ghi `NOT_PERMITTED`. Sau 15 giây mạch được sang half-open, cho 5 lời gọi đi qua; nếu ít nhất 50% trong số đó lỗi thì mở lại, ngược lại circuit breaker trở về closed.",
    k: [
      "Request 20: `FAILURE_RATE_EXCEEDED` và chuyển CLOSED sang OPEN",
      "Request 21: `NOT_PERMITTED`, không tới service",
      "Half-open: 5 lời gọi, lỗi từ 50% thì mở lại, không thì đóng",
    ],
  },
  "cn-w9-3": {
    a: "Mỗi instance chỉ đếm request đến nó, nên người dùng được 10 request mỗi giây trên từng instance, tức tổng có thể tới 30; Redis làm nơi giữ state chung để giới hạn đúng. Với replenish rate 10 và burst capacity 20, đợt đầu dùng hết 20 token và thành công, còn đợt ngay sau đó bucket chưa được nạp đủ nên một số request bị từ chối với `429 Too Many Requests`.",
    k: [
      "Giới hạn nhân theo số instance, ứng dụng thành stateful",
      "State chung nằm ở Redis",
      "Đợt burst thứ hai liền kề có request bị 429",
    ],
  },
  "cn-w9-4": {
    a: "Trả về `200 OK` với body rỗng. Request đi từ ngoài cluster qua ingress controller theo rule tới Service `edge-service` rồi tới Edge Service; vì Catalog Service không chạy, gateway thực thi fallback đã cấu hình cho `catalog-route`. Kết quả chứng minh cấu hình Ingress định tuyến đúng tới Edge Service và fallback hoạt động, chứ không chứng minh Catalog Service khỏe.",
    k: [
      "`200 OK` body rỗng do fallback của gateway",
      "Chứng minh Ingress định tuyến tới Edge Service",
      "Không nói gì về sức khỏe của Catalog Service",
    ],
  },
  "cn-w10-1": {
    a: "Producer và consumer không biết nhau: Order Service chỉ publish event đơn hàng được chấp nhận, Mail Service tự subscribe qua broker, nên thêm nó không đụng tới ứng dụng hiện có. Trong AMQP, producer publish message vào một exchange chứ không gửi thẳng vào queue; RabbitMQ tính toán queue nào nhận một bản sao theo quy tắc routing, và consumer đọc từ queue.",
    k: [
      "Producer không biết consumer, broker lo phân phối",
      "Producer publish vào exchange",
      "Broker định tuyến sang queue theo quy tắc routing",
    ],
  },
  "cn-w10-2": {
    a: "`pack()` là code Java chuẩn dùng interface `Function`, không biết gì về framework, nên gọi thẳng bằng JUnit là đủ. Còn `pack|label` không phải thứ bạn viết: Spring Cloud Function tạo ra nó từ cấu hình, kèm chuyển đổi kiểu trong suốt giữa function imperative và reactive. Muốn kiểm hành vi đó phải lấy function do framework quản lý từ `FunctionCatalog` trong context của `@FunctionalSpringBootTest`.",
    k: [
      "`pack()` là Java thuần, không phụ thuộc framework",
      "Hàm ghép do framework tạo, có chuyển đổi kiểu",
      "Lấy từ `FunctionCatalog` trong integration test",
    ],
  },
  "cn-w10-3": {
    a: "Có hai topic exchange durable là `order-accepted` (cho `packlabel-in-0`) và `order-dispatched` (cho `packlabel-out-0`). Chỉ có một queue durable là `order-accepted.dispatcher-service`, đặt theo mẫu destination và consumer group, được bind vào exchange đầu vào. Chưa có queue nào cho đầu ra vì chưa có consumer subscribe, nên message gửi vào `order-dispatched` lúc này không được định tuyến tới đâu.",
    k: [
      "Hai exchange: `order-accepted` và `order-dispatched`",
      "Một queue: `order-accepted.dispatcher-service`",
      "Đầu ra chưa có queue nên message không được định tuyến",
    ],
  },
  "cn-w10-4": {
    a: "Nguồn event là REST endpoint chứ không phải thứ framework tự kích hoạt, trong khi supplier cần được gọi; `StreamBridge` cho phép gửi theo lối imperative đúng lúc đơn được chấp nhận, và binding `acceptOrder-out-0` được tạo tự động. Nếu ghi xong mà publish thất bại, đơn nằm ở trạng thái `ACCEPTED` nhưng Dispatcher Service không hề biết, nên hệ thống không nhất quán. Outbox ghi message cùng transaction với đơn rồi gửi sau.",
    k: [
      "Event phát sinh từ REST request nên phải gửi tường minh",
      "Mất message thì đơn kẹt ở `ACCEPTED`",
      "Transactional outbox là cách khắc phục",
    ],
  },
  "cn-w11-1": {
    a: "Vì không thể kiểm chứng quyền hạn của người dùng trước khi biết họ là ai, nên chuỗi filter được thực thi theo thứ tự: authentication trước, authorization sau. Tài khoản tự sinh trong bộ nhớ không đáp ứng yêu cầu tối thiểu: cần lưu trữ bền vững tài khoản, đăng ký được người dùng mới, lưu mật khẩu bằng thuật toán mã hóa mạnh và ngăn truy cập trái phép vào cơ sở dữ liệu. Vì tính năng này hệ trọng nên sách giao nó cho một ứng dụng chuyên dụng là Keycloak.",
    k: [
      "Phải biết danh tính trước khi kiểm tra được quyền",
      "Cần lưu trữ bền vững và đăng ký được người dùng mới",
      "Mật khẩu phải được bảo vệ mạnh, nên giao cho Keycloak",
    ],
  },
  "cn-w11-2": {
    a: "Authorization Code bảo đảm chỉ Client hợp lệ mới đổi được nó lấy token; Edge Service là confidential Client nên phải tự xác thực với Keycloak bằng shared secret. Backend nên làm Client vì token là dữ liệu nhạy cảm: giấu kiểu gì trong trình duyệt (cookie, local storage, session storage) vẫn có nguy cơ bị lộ và bị lạm dụng. Trình duyệt chỉ giữ session cookie, còn ứng dụng backend điều khiển luồng xác thực và giữ token.",
    k: [
      "Code bảo đảm chỉ Client hợp lệ đổi được lấy token",
      "Confidential Client tự xác thực bằng shared secret",
      "Token trong trình duyệt luôn có nguy cơ bị lộ",
      "Trình duyệt chỉ dùng session cookie, backend giữ token",
    ],
  },
  "cn-w11-3": {
    a: "`SecurityContext` chứa `Authentication`, từ đó lấy principal, với OIDC có kiểu `OidcUser`, và `OidcUser` giữ ID Token cùng các claim. Các đối tượng `SecurityContext` nằm trong dữ liệu web session, mà ở chương 9 Edge Service đã dùng Spring Session để lưu session vào Redis. Vì vậy mọi instance đọc chung một chỗ, ứng dụng vẫn stateless và scale out được; trình duyệt chỉ gửi session cookie.",
    k: [
      "SecurityContext, Authentication, principal OidcUser, ID Token",
      "Spring Session lưu session kèm SecurityContext vào Redis",
      "Instance stateless nên scale out được",
    ],
  },
  "cn-w11-4": {
    a: "Đăng nhập cần trình duyệt đi theo redirect sang Keycloak, một origin khác; request AJAX không được redirect khác origin nên bị chặn vì CORS. Vì vậy trình duyệt gọi trực tiếp `/oauth2/authorization/keycloak` bằng một HTTP call chuẩn. Để `POST /logout` trả `302`, test cần người dùng đã xác thực giả bằng `mockOidcLogin()`, CSRF token hợp lệ bằng `csrf()`, và một `ClientRegistration` giả để Spring Security lấy URL của Keycloak. Response `302` là redirect để truyền đăng xuất.",
    k: [
      "AJAX không redirect sang origin khác được",
      "Trình duyệt gọi thẳng /oauth2/authorization/keycloak",
      "Cần mockOidcLogin() và csrf()",
      "Cần ClientRegistration giả cho redirect đăng xuất",
    ],
  },
  "cn-w12-1": {
    a: "Vì hai loại token có hai người đọc khác nhau. Edge Service đọc claim `roles` từ ID Token qua `OidcUser` để trả về ở endpoint `/user`. Catalog Service và Order Service là Resource Server, chỉ nhận Access Token trong header `Authorization`, nên chúng đọc role từ đó. Edge Service không phải audience của Access Token và chỉ chuyển tiếp nguyên vẹn đến downstream.",
    k: [
      "Edge Service đọc role từ ID Token qua OidcUser",
      "Resource Server đọc role từ Access Token",
      "Edge Service chỉ relay Access Token, không đọc",
    ],
  },
  "cn-w12-2": {
    a: "Access Token dạng JWT mang được claim về người dùng và được Resource Server tự kiểm chữ ký bằng public key của Keycloak, còn opaque token buộc downstream hỏi Keycloak mỗi lần. Nếu thiếu converter, Spring Security chỉ dựng authority từ scope với tiền tố `SCOPE_`, không có `ROLE_employee`, nên quy tắc `hasRole(\"employee\")` không khớp và `DELETE` của Isabelle bị từ chối với `403`, dù cô ấy đã xác thực và là employee.",
    k: [
      "JWT tự mang claim, opaque token phải hỏi Keycloak",
      "Mặc định chỉ có authority SCOPE_ từ scope",
      "hasRole cần ROLE_employee nên Isabelle nhận 403",
    ],
  },
  "cn-w12-3": {
    a: "Có hai lý do: mọi request `POST`, `PUT`, `DELETE` không kèm Access Token hợp lệ nên bị từ chối, và kể cả có token thì cũng không có Keycloak đang chạy để Spring Security lấy public key kiểm tra nó. Mock `JwtDecoder` trong slice test giúp ứng dụng không gọi Keycloak lấy public key để decode và xác minh token; phần tương tác đó được kiểm chứng sau trong integration test đầy đủ với container Keycloak.",
    k: [
      "Request ghi thiếu Access Token hợp lệ",
      "Không có Keycloak để lấy public key",
      "Mock bỏ qua việc decode và gọi Keycloak",
      "Integration test dùng Keycloak thật qua Testcontainers",
    ],
  },
  "cn-w12-4": {
    a: "Migration phải backward compatible để hỗ trợ rolling upgrade, blue/green hay canary: instance của bản cũ vẫn chạy trên schema mới và chỉ bỏ qua cột mới, điều này đòi hỏi các cột không bắt buộc. Release thứ nhất thêm cột tùy chọn và chạy data migration điền giá trị quy ước như `unknown` cho dữ liệu cũ. Release thứ hai tạo migration mới đặt các cột thành bắt buộc.",
    k: [
      "Bản cũ phải chạy được trên schema mới",
      "Release 1: cột tùy chọn kèm data migration",
      "Release 2: migration đặt cột thành bắt buộc",
    ],
  },
  "cn-w13-1": {
    a: "Prometheus theo kiểu pull: nó định kỳ scrape endpoint `/actuator/prometheus` của từng ứng dụng. Tempo theo kiểu push: chính ứng dụng, qua OpenTelemetry Java Agent, đẩy trace đến backend bằng OTLP (cổng 4317, gRPC). Agent còn đưa `trace_id` và `span_id` vào MDC của SLF4J, nên khi thêm chúng vào pattern của log level thì mỗi dòng log mang định danh trace; trong Grafana, từ log ở Loki bấm vào trace ID để mở trace ở Tempo.",
    k: [
      "Prometheus pull, scrape `/actuator/prometheus` theo chu kỳ",
      "Ứng dụng push trace sang Tempo bằng OTLP",
      "Agent đưa `trace_id`, `span_id` vào MDC nên log in kèm, Grafana nối log với trace",
    ],
  },
  "cn-w13-2": {
    a: "Readiness cho Kubernetes biết instance có xử lý được request mới không; không ready thì tạm ngừng gửi traffic. Edge Service lưu web session trong Redis, mất Redis thì không xử lý được request nào, nên đưa Redis vào group `readiness` là hợp lý (`readinessState,redis`). Order Service thì đã áp dụng resilience pattern cho lời gọi sang Catalog Service: Catalog Service hỏng, nó vẫn chạy với chức năng suy giảm êm (graceful degradation), nên không đáng bị rút khỏi load balancer.",
    k: [
      "Không ready nghĩa là Kubernetes ngừng gửi traffic tới instance đó",
      "Edge Service không có Redis thì không phục vụ được request nào",
      "Order Service chịu được Catalog Service hỏng nhờ graceful degradation",
    ],
  },
  "cn-w13-3": {
    a: "Truyền bằng environment variable hay tham số dòng lệnh thì thêm property nào cũng phải sửa Deployment manifest, và khi ConfigMap đổi Pod không được báo, giá trị cũng không được thay, phải tạo lại Pod. Mount thành volume thì Kubernetes đưa bản mới vào container, Spring Boot đọc được cả property file lẫn config tree. Với Polar Bookshop, sách chọn rolling restart: Kustomize sinh ConfigMap có hậu tố hash, đầu vào đổi thì tên đổi và Pod được thay lần lượt, vẫn giữ Pod immutable.",
    k: [
      "Env var không tự cập nhật và mỗi property mới phải sửa Deployment",
      "Volume được Kubernetes cập nhật, đọc dạng property file hoặc config tree",
      "Chọn rolling restart do Kustomize kích hoạt qua hậu tố hash, Pod vẫn immutable",
    ],
  },
  "cn-w13-4": {
    a: "Base không biết gì về overlay: nó chỉ ghép Deployment, Service và ConfigMap sinh ra, nên hoàn toàn độc lập. Overlay là một thư mục có `kustomization.yml` riêng, dùng một hay nhiều base rồi áp thêm patch cho từng môi trường, có thể nằm ở repository khác. Hậu tố hash tính theo đầu vào của generator: đổi property thì ConfigMap có tên mới, kéo theo rolling restart các container đang mount nó, tức là refresh cấu hình tự động, zero downtime khi có nhiều replica, không cần thêm component.",
    k: [
      "Base độc lập, không biết đến overlay",
      "Overlay dùng base và thêm patch theo môi trường, có thể ở repository riêng",
      "Đầu vào đổi thì hash đổi, kích hoạt rolling restart để nạp cấu hình mới",
    ],
  },
  "cn-w14-1": {
    a: "Commit stage nhanh hơn acceptance stage nhiều nên release candidate dễ xếp hàng gây nút thắt cổ chai; `concurrency` bảo đảm mỗi lúc chỉ một workflow chạy và chỉ cần kiểm chứng bản mới nhất. Bộ nhớ là tài nguyên không nén được và JVM cấp heap theo bộ nhớ của container, nên request bằng limit cho một lượng cố định, hiệu năng tốt hơn và Java Memory Calculator tính hiệu quả nhất. CPU nén được: request đặt theo mức dùng bình thường, limit cao hơn (2 so với 0.1) để khởi động nhanh, chạm limit chỉ bị throttle.",
    k: [
      "`concurrency` giữ một lần chạy tại một thời điểm, chỉ kiểm chứng release candidate mới nhất",
      "Bộ nhớ không nén được, heap cấp theo bộ nhớ container nên đặt request bằng limit",
      "CPU nén được: request theo mức thường, limit cao để tăng tốc khởi động, vượt thì throttle",
    ],
  },
  "cn-w14-2": {
    a: "Continuous delivery là xây phần mềm sao cho lúc nào cũng có thể release lên production, nhưng không bắt buộc release; nếu release candidate mới nhất được tự động deploy lên production thì đó là continuous deployment. Theo cách truyền thống, pipeline authenticate vào cluster rồi push bản mới. Với GitOps, một agent chạy trong cluster như Argo CD tự pull desired state declarative, có version, từ Git repository (`polar-deployment`) và reconcile liên tục với actual state, nên công cụ CI không cần toàn quyền truy cập cluster.",
    k: [
      "Delivery: có thể release bất cứ lúc nào; deployment: tự động đưa lên production",
      "Agent trong cluster pull desired state từ Git thay vì pipeline push vào platform",
      "Reconcile liên tục desired state với actual state, CI không cần toàn quyền cluster",
    ],
  },
  "cn-w14-3": {
    a: "Với native image, phần lớn việc JVM làm lúc runtime chuyển sang lúc build: AOT compiler phân tích tĩnh mọi class và method chạm tới được từ `main()`, gồm cả dependency, rồi compile thành một binary, nên tốn thời gian và tài nguyên hơn; reflection, dynamic proxy, serialization, dynamic class loading cần cấu hình thêm. Đổi lại khởi động nhanh, ít bộ nhớ, đạt hiệu năng đỉnh ngay. Khi chỉ có một function bean, nó tự lên endpoint gốc; có nhiều thì chọn bằng `spring.cloud.function.definition`, còn mỗi function vẫn có endpoint theo tên.",
    k: [
      "AOT phân tích tĩnh và compile từ `main()` lúc build thay cho JIT lúc runtime",
      "Đổi lại: khởi động nhanh, ít bộ nhớ, hiệu năng đỉnh ngay lập tức",
      "Nhiều function thì chọn cho endpoint gốc bằng `spring.cloud.function.definition`",
    ],
  },
  "cn-w14-4": {
    a: "Một Knative Service khai báo cả ứng dụng, nên bạn không phải tự viết Deployment, Service và Ingress; bên dưới Knative vẫn tạo và quản lý Deployment, ReplicaSet, Pod, Service, Ingress, và mặc định còn expose ứng dụng ra ngoài cluster kèm URL. Instance nhàn rỗi quá khoảng 30 giây mặc định sẽ bị tắt, có request mới thì dựng lại. Để Catalog Service không về không, đặt annotation `autoscaling.knative.dev/minScale` bằng \"1\" trong manifest.",
    k: [
      "Thay cho việc tự viết Deployment, Service, Ingress; Knative tạo chúng bên dưới",
      "Mặc định nhàn rỗi 30 giây thì tắt instance, request mới dựng lại",
      "Đặt `autoscaling.knative.dev/minScale: \"1\"` để luôn có ít nhất một instance",
    ],
  },
};
