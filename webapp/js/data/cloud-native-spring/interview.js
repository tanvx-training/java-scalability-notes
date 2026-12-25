// Câu hỏi phỏng vấn Cloud Native — 24 câu, 6 chủ đề × 4 cấp độ.
// Nguồn: bản dịch tiếng Việt Cloud Native Spring in Action (Thomas Vitale — Manning).
// GIỮ NGUYÊN id — tiến độ lưu theo id.

export const cloudNativeSpringInterview = [
  {
    "id": "cnspring-iq01",
    "field": "cloud-native-spring",
    "topic": "cnspring-base",
    "level": 1,
    "minutes": 5,
    "question": "Sếp nói: \"Đóng monolith vào Docker rồi đẩy lên Kubernetes là chúng ta đã cloud native\". Bạn phản biện thế nào, và bạn dùng tiêu chí gì để đánh giá một ứng dụng có cloud native hay không?",
    "mustCover": [
      "Cloud native là cách **thiết kế để tận dụng cloud**, không phải tên một bộ công nghệ; container và Kubernetes chỉ là phương tiện",
      "Đánh giá bằng thuộc tính: scalability, loose coupling, resilience, observability, manageability",
      "Lift and shift giữ nguyên các giả định cũ, ví dụ state nằm trong process, nên không scale ngang được",
      "Việc có đáng đi theo cloud native phụ thuộc mục tiêu: tốc độ giao hàng, resilience, quy mô, chi phí"
    ],
    "model": "Chuyển chỗ chạy không làm thay đổi tính chất của ứng dụng. Tôi sẽ hỏi: chạy thêm ba instance thì có đúng không, hay session và file tạm đang nằm trong process; một instance chết thì người dùng có thấy lỗi không; đổi cấu hình có phải build lại không; khi có sự cố ta suy ra được gì từ log, metric và trace. Đó chính là năm thuộc tính: scalability, loose coupling, resilience, observability, manageability. Công nghệ như container hay microservices chỉ là ví dụ về cách đạt chúng, và một monolith có module rõ ràng vẫn có thể đáp ứng khá nhiều. Ngược lại, tách một monolith tightly coupled thành nhiều service thường cho ra distributed monolith, khó hơn bản cũ. Cuối cùng tôi hỏi lại mục tiêu kinh doanh: cần giao nhanh hơn, chịu lỗi tốt hơn, co giãn theo tải hay tối ưu chi phí. Một hệ thống ổn định, ít thay đổi, tải đều có thể không đáng bỏ công migrate, và chi phí chuyển đổi cùng kỹ năng vận hành mới phải được tính vào quyết định.",
    "redFlags": [
      "Định nghĩa cloud native bằng danh sách công cụ: Docker, Kubernetes, microservices",
      "Cho rằng mọi ứng dụng đều nên migrate, không cần biết mục tiêu và chi phí"
    ],
    "probes": [
      "Thuộc tính nào khó đạt nhất nếu ứng dụng giữ HTTP session trong bộ nhớ?",
      "Manageability khác maintainability ở đâu?"
    ],
    "refs": [
      "cnspring-01"
    ]
  },
  {
    "id": "cnspring-iq02",
    "field": "cloud-native-spring",
    "topic": "cnspring-base",
    "level": 2,
    "minutes": 8,
    "code": {
      "lang": "java",
      "text": "record Book(@NotBlank String isbn, @NotBlank String title) {}\n\n@PostMapping\n@ResponseStatus(HttpStatus.CREATED)\nBook add(@RequestBody Book book) {\n  return bookService.addBookToCatalog(book);\n}"
    },
    "question": "Một đồng nghiệp viết REST API thêm sách như dưới đây. Test thủ công thấy gửi `title` rỗng vẫn lưu được. Bạn sửa gì, và bạn viết những tầng test nào để giữ hành vi đó?",
    "mustCover": [
      "Constraint chỉ được thực thi khi tham số `@RequestBody` có `@Valid`",
      "Gom ánh xạ exception sang status trong `@RestControllerAdvice`: lỗi validation 400, trùng dữ liệu 422, không thấy 404",
      "`@WebMvcTest` cho tầng web với service được mock, unit test cho domain không cần Spring",
      "Trên Spring Boot 3 package là `jakarta.validation`, và từ 3.4 dùng `@MockitoBean`"
    ],
    "model": "Record có `@NotBlank` chỉ là khai báo; Spring MVC chỉ chạy Bean Validation khi tham số được đánh dấu `@Valid`, nên phải viết `add(@Valid @RequestBody Book book)`. Khi vi phạm, Spring ném `MethodArgumentNotValidException`; tôi xử lý nó cùng các exception nghiệp vụ trong một `@RestControllerAdvice` để trả 400 với thông báo theo từng field, 422 khi ISBN đã tồn tại, 404 khi không tìm thấy. Controller nhờ vậy không lẫn code xử lý lỗi. Về test: unit test thuần JUnit cho domain service vì nhanh và không cần context; `@WebMvcTest(BookController.class)` kiểm routing, validation và status với service được mock; `@JsonTest` nếu định dạng JSON là một phần contract; vài `@SpringBootTest` với `WebTestClient` để chắc các mảnh ráp lại được. Sách viết trên Boot 2.7 với `javax.validation` và `@MockBean`; bản hiện hành là `jakarta.validation` và `@MockitoBean`.",
    "redFlags": [
      "Tự viết `if` kiểm từng field trong controller thay vì bật validation đã khai báo",
      "Chỉ có test `contextLoads` và coi đó là đã kiểm endpoint"
    ],
    "probes": [
      "`@WebMvcTest` load những gì và bỏ qua những gì?",
      "Đổi tên một field trong response ảnh hưởng gì tới client, và bạn tiến hóa API ra sao?"
    ],
    "refs": [
      "cnspring-03"
    ]
  },
  {
    "id": "cnspring-iq03",
    "field": "cloud-native-spring",
    "topic": "cnspring-base",
    "level": 3,
    "minutes": 9,
    "tradeoffs": [
      {
        "option": "Modular monolith",
        "when": "Team nhỏ, domain chưa ổn định, chưa có nhu cầu scale hay deploy riêng từng phần"
      },
      {
        "option": "Service-based",
        "when": "Đã có ranh giới rõ và cần scale, phát hành hoặc cô lập lỗi độc lập"
      },
      {
        "option": "Serverless function",
        "when": "Việc kích hoạt theo event hoặc request thưa, tải thất thường, chấp nhận ràng buộc của platform"
      }
    ],
    "question": "Team bạn khởi động một sản phẩm mới, 6 người. Chọn modular monolith, service-based hay serverless function? Nói rõ bạn sẽ đổi ý khi nào.",
    "mustCover": [
      "Cloud native không đòi microservices; kích thước service do nhu cầu quyết định",
      "Phân tách tạo ra chi phí của hệ phân tán: network, dữ liệu, triển khai, quan sát",
      "Ranh giới module phải loosely coupled trước khi tách, nếu không sẽ thành distributed monolith",
      "Serverless đổi quyền kiểm soát và tính portable lấy scale to zero và ít việc vận hành"
    ],
    "model": "Với team nhỏ và domain còn đang tìm hiểu, tôi bắt đầu bằng một modular monolith theo đúng các nguyên tắc cloud native: stateless, cấu hình ở ngoài, đóng gói thành container, có health và telemetry. Module giao tiếp qua interface rõ ràng và không đọc bảng của nhau, nên tách sau này là việc cơ học hơn. Tôi chuyển sang service-based khi có lý do cụ thể: một phần cần scale khác hẳn phần còn lại, cần deploy độc lập vì nhịp thay đổi khác nhau, hoặc cần cô lập lỗi. Mỗi lần tách là trả thêm chi phí network, nhất quán dữ liệu, pipeline và quan sát. Serverless hợp với phần việc kích hoạt theo event, tải thất thường, chấp nhận phụ thuộc platform; không hợp nếu cần kiểm soát sâu runtime hoặc ứng dụng khởi động chậm. Sách dùng phong cách service-based, service to nhỏ tùy việc, và nhấn mạnh không có viên đạn bạc.",
    "redFlags": [
      "Chọn microservices vì đó là điều kiện để được gọi là cloud native",
      "Tách service theo tầng kỹ thuật controller, service, repository"
    ],
    "probes": [
      "Dấu hiệu nào cho thấy bạn đang có distributed monolith?",
      "Chia sẻ code giữa các service qua library có rủi ro gì?"
    ],
    "refs": [
      "cnspring-01",
      "cnspring-03"
    ]
  },
  {
    "id": "cnspring-iq04",
    "field": "cloud-native-spring",
    "topic": "cnspring-base",
    "level": 4,
    "minutes": 15,
    "incident": {
      "symptom": "Sau đợt nâng cấp thủ công, khoảng một phần tư request thanh toán trả 500, tất cả đến từ cùng một server",
      "scale": "4 server ứng dụng sau load balancer, khoảng 200 request mỗi giây giờ cao điểm",
      "constraints": "Không được dừng toàn hệ thống; không có tài liệu ghi lại các thay đổi đã làm tay trên từng máy"
    },
    "question": "Hệ thống bán hàng của bạn vẫn deploy thủ công. Sau đợt nâng cấp, chỉ một trong các server trả lỗi, và không ai biết nó khác những máy còn lại ở đâu. Bạn xử lý sự cố trước mắt và thay đổi cách làm thế nào?",
    "mustCover": [
      "Cô lập máy lỗi khỏi load balancer trước, khôi phục dịch vụ rồi mới điều tra",
      "Nguyên nhân gốc là **snowflake server**: sửa tay tích lũy nên môi trường không tái tạo được",
      "Chuyển sang infrastructure và configuration as code, immutable server: thay mới thay vì sửa tại chỗ",
      "Một deployment pipeline là đường duy nhất lên production, artifact build một lần"
    ],
    "model": "Trước mắt tôi rút máy lỗi khỏi load balancer, kiểm chứng các máy còn lại đủ sức gánh tải, giữ máy đó lại để lấy log và so cấu hình, phiên bản package, biến môi trường. Sau khi dịch vụ ổn, vấn đề phải sửa là cách làm: mỗi lần SSH vào sửa tay làm máy trôi xa bản mô tả, thành snowflake. Tôi đưa hạ tầng và cấu hình vào Git, dựng máy hoặc container từ định nghĩa đó, và không vá máy đang chạy mà tạo bản mới rồi thay, tức immutable server. Ứng dụng được build một lần thành một artifact có version, đi qua pipeline với test tự động; cùng artifact đó chạy ở mọi môi trường, khác nhau chỉ ở cấu hình bên ngoài. Rollback là triển khai lại version trước. Có công cụ chưa đủ: continuous delivery đòi giữ main luôn release được và DevOps đòi người viết cùng chịu trách nhiệm vận hành.",
    "redFlags": [
      "SSH vào sửa máy lỗi cho giống máy khác rồi đóng ticket",
      "Nghĩ rằng cài một công cụ CI là đã có continuous delivery"
    ],
    "probes": [
      "Immutable server thì nâng cấp hệ điều hành bằng cách nào?",
      "Phần nào của hệ thống không thể coi là immutable, và bạn xử lý nó ra sao?"
    ],
    "refs": [
      "cnspring-01",
      "cnspring-02"
    ]
  },
  {
    "id": "cnspring-iq05",
    "field": "cloud-native-spring",
    "topic": "cnspring-data",
    "level": 1,
    "minutes": 5,
    "question": "Cùng một image phải chạy ở dev, staging và production. Bạn đưa cấu hình vào bằng cách nào, Spring Boot chọn giá trị nào khi trùng key, và bạn không đặt gì trong image?",
    "mustCover": [
      "Build một lần, cấu hình đến từ bên ngoài artifact",
      "Thứ tự ưu tiên: tham số dòng lệnh, JVM system property, environment variable, rồi file cấu hình",
      "File nằm ngoài JAR thắng file trong JAR; trong cùng nhóm, file theo profile thắng file chung",
      "Không đóng gói credential hay cấu hình riêng từng môi trường; trong artifact chỉ giữ default"
    ],
    "model": "Artifact giữ nguyên qua các môi trường, thứ thay đổi là cấu hình được cấp lúc chạy. Spring gộp nhiều nguồn property vào `Environment`; khi trùng key, tham số dòng lệnh đứng trên JVM system property, rồi environment variable, rồi file. Với file còn hai chiều: ngoài JAR hơn trong JAR, và trong mỗi nhóm `application-{profile}` hơn `application`. Vì vậy `application.yml` đặt bên ngoài vẫn thắng file theo profile nằm trong JAR, điều nhiều người đoán ngược. Trên container tôi thường dùng environment variable hoặc mount file, trong đó `polar.greeting` thành `POLAR_GREETING`. Trong image tôi chỉ để giá trị mặc định phục vụ development; password, token và URL của production không bao giờ nằm trong đó, vì ai lấy được image là đọc được. Phép thử đơn giản: công khai codebase ngay bây giờ có lộ gì không.",
    "redFlags": [
      "Build một JAR riêng cho mỗi môi trường",
      "Cho rằng file theo profile luôn thắng mọi nguồn khác"
    ],
    "probes": [
      "Đặt profile `prod` để nạp bean có vấn đề gì khi thêm môi trường staging?",
      "Vì sao `@ConfigurationProperties` dễ quản lý hơn nhiều `@Value`?"
    ],
    "refs": [
      "cnspring-04",
      "cnspring-02"
    ]
  },
  {
    "id": "cnspring-iq06",
    "field": "cloud-native-spring",
    "topic": "cnspring-data",
    "level": 2,
    "minutes": 8,
    "code": {
      "lang": "java",
      "text": "public Book edit(String isbn, Book input) {\n  var updated = Book.of(isbn, input.title(),\n      input.author(), input.price());\n  return bookRepository.save(updated);\n}"
    },
    "question": "Đoạn code cập nhật một đơn hàng dùng Spring Data JDBC dưới đây chạy lại hai lần thì bảng có thêm dòng mới thay vì cập nhật. Giải thích và sửa; hai người cùng sửa một lúc thì chuyện gì xảy ra?",
    "mustCover": [
      "Spring Data JDBC coi entity có `id` null và `version` 0 là mới nên insert",
      "Phải giữ `id`, `version` và metadata tạo (`createdDate`) từ bản ghi hiện có",
      "`@Version` cho optimistic locking: bản cập nhật dựa trên version cũ bị từ chối",
      "Thao tác ghi tự định nghĩa cần nằm trong `@Transactional` khi gồm nhiều bước"
    ],
    "model": "Entity là record immutable, nên cập nhật nghĩa là tạo object mới rồi `save`. Factory `Book.of` để `id` null và `version` 0, đúng dấu hiệu mà Spring Data JDBC dùng để quyết định insert. Sửa bằng cách đọc bản ghi hiện có, rồi tạo object mới giữ nguyên `id`, `createdDate`, `version` và chỉ đổi các field nghiệp vụ. Nhờ có `@Version`, câu `UPDATE` kèm điều kiện version; nếu người khác đã ghi trước thì không dòng nào khớp và framework ném `OptimisticLockingFailureException`, thay vì âm thầm đè mất thay đổi. Ở API tôi trả lỗi conflict để client đọc lại rồi quyết định, không retry mù vì có thể ghi đè ý định của người kia. Nếu thao tác gồm đọc rồi ghi nhiều bản ghi, tôi đặt `@Transactional` ở service: method sẵn có của `CrudRepository` đã transactional riêng lẻ, còn chuỗi nhiều lời gọi hay query tự khai báo thì không tự thành một unit of work.",
    "redFlags": [
      "Xoá `@Version` để hết lỗi conflict",
      "Nghĩ rằng `save` tự tìm bản ghi trùng theo ISBN để cập nhật"
    ],
    "probes": [
      "Client nên nhận status gì khi bị optimistic locking từ chối?",
      "Khi nào bạn cần pessimistic locking thay thế?"
    ],
    "refs": [
      "cnspring-05"
    ]
  },
  {
    "id": "cnspring-iq07",
    "field": "cloud-native-spring",
    "topic": "cnspring-data",
    "level": 3,
    "minutes": 9,
    "tradeoffs": [
      {
        "option": "Spring Cloud Config Server",
        "when": "Nhiều ứng dụng Spring trên nhiều môi trường chạy, cần một nguồn cấu hình có version"
      },
      {
        "option": "ConfigMap/Secret với Kustomize",
        "when": "Toàn bộ workload trên Kubernetes, muốn ít thành phần và đổi cấu hình qua rollout"
      },
      {
        "option": "Secret manager chuyên dụng",
        "when": "Cần kiểm soát truy cập chi tiết, audit và xoay vòng secret"
      }
    ],
    "question": "Cấu hình của 8 service đang nằm rải rác. Bạn chọn Spring Cloud Config Server, ConfigMap/Secret của Kubernetes, hay một secret manager? Trả lời kèm cách cấu hình mới đến được ứng dụng đang chạy.",
    "mustCover": [
      "Config Server cho một nguồn tập trung có lịch sử Git, nhưng thêm một service phải vận hành và làm cho resilient",
      "ConfigMap và Secret là cơ chế native, không cần service riêng; Secret mặc định không được mã hóa",
      "Secret manager (Vault, dịch vụ cloud) phù hợp khi cần kiểm soát truy cập và xoay vòng secret",
      "Đổi cấu hình không tự tới ứng dụng: cần `/actuator/refresh`, Spring Cloud Bus, hoặc tạo lại Pod"
    ],
    "model": "Config Server hợp khi có nhiều ứng dụng, cả ngoài Kubernetes, và muốn cấu hình có version trong Git; đổi lại nó là phụ thuộc lúc khởi động, cần ít nhất hai replica, `fail-fast` kèm retry ở client và `clone-on-start` ở server. Nếu mọi thứ chạy trên Kubernetes, ConfigMap cộng Kustomize đơn giản hơn; mount thành volume tiện hơn environment variable. Secret chỉ là Base64, không commit manifest thật vào Git; dùng Sealed Secrets hoặc External Secrets Operator, hay secret manager khi cần audit và rotation. Về việc áp dụng: Spring mặc định đọc cấu hình lúc khởi động. Với Config Client, `POST /actuator/refresh` phát event làm bean `@ConfigurationProperties` rebind, Spring Cloud Bus lan truyền cho nhiều instance. Với Kubernetes, sách chọn hậu tố hash của `configMapGenerator` để mỗi thay đổi gây rolling restart, rõ ràng và rollback được.",
    "redFlags": [
      "Coi Secret của Kubernetes là đã mã hóa và commit thẳng vào Git",
      "Cho rằng push vào config repository là client tự đổi giá trị"
    ],
    "probes": [
      "Config Server chết thì service đang chạy và service đang khởi động khác nhau thế nào?",
      "`optional:configserver:` trên production nguy hiểm ra sao?"
    ],
    "refs": [
      "cnspring-04",
      "cnspring-14"
    ]
  },
  {
    "id": "cnspring-iq08",
    "field": "cloud-native-spring",
    "topic": "cnspring-data",
    "level": 4,
    "minutes": 14,
    "incident": {
      "symptom": "Khoảng một nửa request tạo sách trả 500 với lỗi vi phạm not-null ngay khi rollout bắt đầu",
      "scale": "3 replica Catalog Service, bảng book khoảng 2 triệu dòng",
      "constraints": "Không được dừng dịch vụ; migration V3 đã chạy thành công trên production"
    },
    "question": "Bản release thêm cột `publisher` bắt buộc cho bảng `book` làm rolling update hỏng: Pod phiên bản cũ liên tục lỗi khi insert. Bạn xử lý ngay và thiết kế lại thay đổi schema thế nào?",
    "mustCover": [
      "Trong rolling update hai phiên bản cùng chạy trên một schema, nên migration phải backward compatible",
      "Cột `NOT NULL` không có default làm insert của bản cũ thất bại",
      "Tách nhiều release: thêm cột nullable, code mới ghi giá trị, backfill, rồi mới thêm ràng buộc",
      "Không sửa migration đã chạy; viết migration mới và để Flyway ghi vào `flyway_schema_history`"
    ],
    "model": "Xử lý ngay: dừng rollout, rồi gỡ ràng buộc bằng một migration mới (`ALTER TABLE book ALTER COLUMN publisher DROP NOT NULL`) để cả hai phiên bản ghi được; chỉ rollback ứng dụng thì chưa đủ vì schema đã đổi và Flyway không tự hoàn tác. Nguyên nhân là migration giả định chỉ còn code mới, trong khi rolling update luôn có giai đoạn hai phiên bản chung một database. Thiết kế lại theo từng bước: release đầu thêm cột nullable, code mới ghi nó và đọc được cả khi trống; sau khi không còn instance cũ, backfill dữ liệu; release sau mới đặt `NOT NULL`. Mỗi bước phải chạy đúng với phiên bản ngay trước. File đã áp dụng thì không sửa, vì checksum lệch sẽ làm khởi động thất bại. Trên bản hiện hành nhớ thêm `flyway-database-postgresql` từ Flyway 10, và thử migration trên đúng loại database bằng Testcontainers.",
    "redFlags": [
      "Sửa file migration cũ rồi deploy lại",
      "Cho rằng rollback image là database cũng quay về"
    ],
    "probes": [
      "Đổi tên một cột theo cách không downtime gồm những bước nào?",
      "Bảng rất lớn thì backfill trong migration lúc khởi động có rủi ro gì?"
    ],
    "refs": [
      "cnspring-05",
      "cnspring-12"
    ]
  },
  {
    "id": "cnspring-iq09",
    "field": "cloud-native-spring",
    "topic": "cnspring-k8s",
    "level": 1,
    "minutes": 5,
    "question": "Bạn đóng gói một service Spring Boot thành container image. Dockerfile viết tay và Cloud Native Buildpacks khác nhau thế nào, và một image tốt cho production cần gì?",
    "mustCover": [
      "Buildpacks dựng image OCI từ source mà không cần Dockerfile, lo sẵn base image, JVM và layer",
      "Dockerfile cho kiểm soát tối đa nhưng bạn tự chịu trách nhiệm cập nhật và bảo mật",
      "Tách layer theo tần suất thay đổi để tận dụng cache: dependency tách khỏi code ứng dụng",
      "Không chạy bằng root, không để secret trong bất kỳ layer nào, gắn tag version rõ ràng và quét lỗ hổng"
    ],
    "model": "Với `bootBuildImage`, Paketo Buildpacks nhận diện ứng dụng, chọn JRE, chia layer, cấu hình user không đặc quyền và memory calculator; tôi gần như không phải bảo trì gì, đổi lại ít quyền tinh chỉnh và phụ thuộc builder. Dockerfile cho tôi chọn từng thứ, phù hợp khi có yêu cầu đặc biệt, nhưng phải tự làm multi-stage, layered JAR, tạo user và theo dõi bản vá base image. Dù chọn cách nào: JAR tách thành layer dependency, loader, snapshot và application để mỗi lần sửa code chỉ đẩy phần nhỏ; secret đã nằm trong layer thì xoá ở layer sau vẫn còn; image được tag theo commit và quét trong pipeline. Lưu ý bản hiện hành: từ Boot 3.2 dùng `-Djarmode=tools` thay `layertools` và `JarLauncher` đổi package, nên Dockerfile trong sách cần sửa; Paketo cũng đã hỗ trợ ARM64.",
    "redFlags": [
      "Copy nguyên fat JAR thành một layer và chạy bằng root",
      "Tin rằng xoá file chứa token ở instruction sau là token đã biến mất"
    ],
    "probes": [
      "Đổi một dòng code thì layer nào bị build lại?",
      "`localhost` trong URL database bên trong container trỏ vào đâu?"
    ],
    "refs": [
      "cnspring-06"
    ]
  },
  {
    "id": "cnspring-iq10",
    "field": "cloud-native-spring",
    "topic": "cnspring-k8s",
    "level": 2,
    "minutes": 8,
    "code": {
      "lang": "yaml",
      "text": "spec:\n  replicas: 1\n  selector:\n    matchLabels: { app: catalog-service }\n  template:\n    metadata:\n      labels: { app: catalog-service }\n    spec:\n      containers:\n        - name: catalog-service\n          image: catalog-service"
    },
    "question": "Manifest dưới đây deploy Catalog Service. Mỗi lần rolling update vẫn có vài request lỗi. Bạn bổ sung gì, và vì sao?",
    "mustCover": [
      "Cần `server.shutdown: graceful` và `timeout-per-shutdown-phase` nhỏ hơn grace period của Kubernetes",
      "`SIGTERM` và việc gỡ Pod khỏi Service diễn ra song song, nên thêm `preStop` chờ vài giây",
      "Cần readiness probe để Pod mới chỉ nhận traffic khi đã sẵn sàng",
      "Nhiều hơn một replica; thời gian `preStop` tính vào grace period của Pod"
    ],
    "model": "Có hai khe hở. Lúc lên, không có readiness probe thì container vừa chạy đã bị coi là sẵn sàng, request tới khi Spring context chưa xong; thêm probe trỏ `/actuator/health/readiness`. Lúc xuống, Kubernetes gửi `SIGTERM` trong khi thông tin gỡ endpoint còn đang lan tới kube-proxy và ingress, nên request mới vẫn đến Pod đang tắt. `preStop` chạy `sleep 5` trì hoãn `SIGTERM`, sau đó Spring từ chối request mới và xử lý nốt request dở. Grace period của Spring đặt ví dụ 15 giây, cộng 5 giây ngủ vẫn dưới 30 giây mặc định của Pod, nếu không sẽ bị `SIGKILL`. Cuối cùng cần `replicas` từ 2 để luôn có Pod phục vụ. Trên Spring Boot 3.4 trở lên graceful shutdown đã bật sẵn, nhưng khe `preStop` và probe vẫn phải tự cấu hình.",
    "redFlags": [
      "Chỉ tăng số replica và coi là đủ",
      "Đặt grace period của Spring dài hơn của Kubernetes"
    ],
    "probes": [
      "Image không tag thì `imagePullPolicy` và rollback ra sao?",
      "Container không có `sh` thì làm `preStop` thế nào?"
    ],
    "refs": [
      "cnspring-07",
      "cnspring-13"
    ]
  },
  {
    "id": "cnspring-iq11",
    "field": "cloud-native-spring",
    "topic": "cnspring-k8s",
    "level": 3,
    "minutes": 8,
    "tradeoffs": [
      {
        "option": "Server-side qua Kubernetes Service",
        "when": "Mặc định trong cluster, muốn đơn giản và không phụ thuộc ngôn ngữ"
      },
      {
        "option": "Client-side với service registry",
        "when": "Cần chiến lược chọn instance riêng hoặc đang di chuyển hệ thống đã dùng registry"
      }
    ],
    "question": "Service A cần gọi service B đang chạy nhiều replica trong cùng cluster. Bạn chọn load balancing phía server bằng Kubernetes Service hay phía client qua service registry?",
    "mustCover": [
      "Kubernetes Service cho một DNS name và IP ổn định; kube-proxy chuyển tiếp tới Pod sẵn sàng",
      "Client-side cần registry và logic chọn instance trong ứng dụng, đổi lại kiểm soát được chiến lược",
      "Phân giải DNS trả IP Pod rồi cache lại sẽ làm lệch tải khi topology đổi",
      "`ClusterIP` chỉ truy cập được trong cluster"
    ],
    "model": "Mặc định tôi dùng Service: A gọi `http://b-service`, không thêm library, không cần registry, hoạt động như nhau cho mọi ngôn ngữ, và Pod chết hay mới được cập nhật tự động. Điểm cần biết là cân bằng diễn ra theo connection, nên với connection giữ lâu hoặc HTTP/2 tải có thể dồn vào vài Pod. Client-side qua registry như Eureka cho phép chọn instance theo ý mình, ví dụ theo độ trễ hay gửi hedged request, nhưng phải vận hành registry, mọi client phải tích hợp và xử lý danh sách cũ. Tôi chỉ chọn nó khi có yêu cầu định tuyến mà server-side không đáp ứng được, hoặc đang chuyển dần hệ cũ; sách khuyên tiến về discovery native. Tự phân giải DNS để round-robin là cách tệ nhất vì cache DNS không theo kịp Pod thay đổi.",
    "redFlags": [
      "Gọi thẳng IP của Pod lấy từ `kubectl get pods`",
      "Cho rằng `ClusterIP` mở service ra Internet"
    ],
    "probes": [
      "`port` và `targetPort` của Service khác nhau thế nào?",
      "Vì sao phải stateless thì load balancing mới an toàn?"
    ],
    "refs": [
      "cnspring-07"
    ]
  },
  {
    "id": "cnspring-iq12",
    "field": "cloud-native-spring",
    "topic": "cnspring-k8s",
    "level": 4,
    "minutes": 15,
    "incident": {
      "symptom": "Pod Catalog Service restart với lý do OOMKilled, exit code 137, mỗi lần kéo theo một đợt lỗi 502",
      "scale": "3 replica, limit 756Mi, thread pool Tomcat tối đa 200, khoảng 300 request mỗi giây",
      "constraints": "Node còn ít bộ nhớ dư; phải giữ dịch vụ chạy trong lúc điều chỉnh"
    },
    "question": "Sau khi đặt memory limit, Pod Spring Boot bị `OOMKilled` và restart liên tục vào giờ cao điểm, trong khi heap trên dashboard trông vẫn còn chỗ. Bạn điều tra và chỉnh gì?",
    "mustCover": [
      "Bộ nhớ container gồm cả heap lẫn non-heap: metaspace, thread stack, code cache, direct memory",
      "CPU là compressible nên bị throttle; bộ nhớ thì không, chạm limit là bị kill",
      "Đặt memory request bằng limit; Buildpacks có Java Memory Calculator tính theo limit và số thread",
      "Đo mức dùng thật rồi điều chỉnh, ví dụ `BPL_JVM_THREAD_COUNT`, thay vì chỉ tăng limit"
    ],
    "model": "`OOMKilled` là kernel kill process vì tổng bộ nhớ vượt limit của cgroup, không phải `OutOfMemoryError` của JVM, nên heap còn chỗ không nói lên gì. Tôi xem exit code và event của Pod, so working set với limit, rồi nhìn các vùng ngoài heap: mỗi thread có stack riêng, nhiều class làm metaspace lớn, Netty dùng direct memory. Image dựng bằng Paketo tính kích thước heap từ limit trừ phần non-heap ước tính theo số thread; nếu khai số thread thấp hơn thực tế thì heap được cấp quá tay. Chỉnh `BPL_JVM_THREAD_COUNT` cho khớp pool, giới hạn pool, hoặc tăng limit dựa trên số đo. Đặt request bằng limit để scheduler xếp chỗ đúng và tránh bị evict. CPU thì khác: thiếu chỉ bị chậm, nên request thấp và limit rộng hơn là chấp nhận được, nhất là lúc JVM khởi động.",
    "redFlags": [
      "Đặt `-Xmx` bằng đúng memory limit",
      "Coi `OOMKilled` là leak trong heap và chỉ lấy heap dump"
    ],
    "probes": [
      "Liveness probe quá ngặt kết hợp CPU throttling gây ra gì?",
      "Reactive stack thay đổi phép tính bộ nhớ thread thế nào?"
    ],
    "refs": [
      "cnspring-15",
      "cnspring-06"
    ]
  },
  {
    "id": "cnspring-iq13",
    "field": "cloud-native-spring",
    "topic": "cnspring-reactive",
    "level": 1,
    "minutes": 5,
    "question": "Khi nào bạn chọn Spring WebFlux thay vì Spring MVC? Giải thích event loop và backpressure mang lại gì, và cái giá là gì.",
    "mustCover": [
      "Thread-per-request giữ một thread bị block suốt lúc chờ I/O, nên số thread giới hạn concurrency",
      "Event loop dùng ít thread, đăng ký callback và xử lý tiếp khi dữ liệu sẵn sàng",
      "Backpressure để consumer điều tiết lượng dữ liệu producer đẩy tới",
      "Lợi ích là scalability và hiệu quả tài nguyên, không phải tốc độ từng request; code khó debug và cả chuỗi phải non-blocking"
    ],
    "model": "MVC đơn giản: mỗi request một thread, code tuần tự, stack trace đọc được. Khi nhiều request chủ yếu ngồi chờ database hay service khác, thread bị giữ mà không làm gì, tốn bộ nhớ và chạm trần pool. WebFlux trên Netty dùng số event loop gần bằng số core; thao tác I/O được khởi phát rồi thread đi làm việc khác, kết quả về thì chuỗi `Mono` hoặc `Flux` chạy tiếp. Backpressure cho bên nhận yêu cầu đúng số phần tử nó xử lý kịp, tránh bị ngập. Tôi chọn nó cho gateway, service fan-out nhiều lời gọi, streaming, hoặc concurrency cao với tài nguyên ít. Cái giá là tư duy khác, khó debug, và một lời gọi blocking như JDBC trên event loop làm đứng mọi request, nên cần R2DBC và client non-blocking. Với ứng dụng CRUD tải vừa, MVC thường là lựa chọn hợp lý; trên Java 21 virtual threads là một phương án nữa nằm ngoài sách.",
    "redFlags": [
      "Cho rằng reactive làm mỗi request nhanh hơn",
      "Dùng WebFlux nhưng vẫn gọi JDBC trong chuỗi xử lý"
    ],
    "probes": [
      "Vì sao gọi `save` trong chuỗi phải dùng `flatMap` thay vì `map`?",
      "Không có subscriber thì chuyện gì xảy ra?"
    ],
    "refs": [
      "cnspring-08"
    ]
  },
  {
    "id": "cnspring-iq14",
    "field": "cloud-native-spring",
    "topic": "cnspring-reactive",
    "level": 2,
    "minutes": 9,
    "code": {
      "lang": "java",
      "text": "return webClient.get().uri(\"/books/\" + isbn)\n    .retrieve()\n    .bodyToMono(Book.class)\n    .timeout(Duration.ofSeconds(3), Mono.empty())\n    .retryWhen(Retry.backoff(3, Duration.ofMillis(100)))\n    .onErrorResume(Exception.class, e -> Mono.empty());"
    },
    "question": "Order Service gọi Catalog Service như dưới đây. Catalog chậm thì đơn hàng bị từ chối ngay mà không hề retry. Vì sao, và bạn sắp lại chuỗi operator thế nào?",
    "mustCover": [
      "`timeout` với fallback `Mono.empty()` làm stream hoàn tất rỗng, không phát lỗi nên `retryWhen` không chạy",
      "Để `timeout` ném lỗi; đặt trước `retryWhen` thì timeout tính cho từng lần thử",
      "Xử lý 404 trước `retryWhen` để không retry lỗi vô ích",
      "Chỉ retry thao tác idempotent, với backoff tăng dần và số lần giới hạn"
    ],
    "model": "`retryWhen` chỉ phản ứng với tín hiệu lỗi. Ở đây khi hết giờ, `timeout` chuyển sang publisher rỗng, nên phía sau thấy một hoàn tất bình thường; lớp gọi hiểu là không có sách và từ chối đơn. Đây đúng là chỗ Listing 8.26 của sách dễ gây hiểu lầm. Sửa: dùng `timeout(Duration.ofSeconds(3))` không fallback để phát `TimeoutException`; tiếp theo `onErrorResume` riêng cho `NotFound` trả rỗng vì đó là câu trả lời hợp lệ; rồi `retryWhen(Retry.backoff(3, Duration.ofMillis(100)))`, độ trễ tăng theo cấp số nhân có jitter; cuối cùng mới fallback. Cũng nên lọc để chỉ retry lỗi tạm thời, không retry 4xx khác. Tổng thời gian xấu nhất là nhiều lần timeout cộng backoff, phải nằm trong ngân sách của người gọi. GET retry được; POST tạo dữ liệu thì không, nếu không có idempotency key.",
    "redFlags": [
      "Thêm số lần retry mà không nhìn loại tín hiệu nào đi tới `retryWhen`",
      "Retry mọi exception, kể cả 404 và lệnh ghi"
    ],
    "probes": [
      "Test nào sẽ phát hiện lỗi này?",
      "Retry ở cả client và gateway thì số lời gọi nhân lên thế nào?"
    ],
    "refs": [
      "cnspring-08"
    ]
  },
  {
    "id": "cnspring-iq15",
    "field": "cloud-native-spring",
    "topic": "cnspring-reactive",
    "level": 3,
    "minutes": 10,
    "tradeoffs": [
      {
        "option": "Gọi HTTP đồng bộ",
        "when": "Người gọi cần kết quả ngay để quyết định, chuỗi phụ thuộc ngắn"
      },
      {
        "option": "Publish event qua broker",
        "when": "Công việc làm sau được, nhiều bên quan tâm, cần chịu được việc consumer tạm ngừng"
      }
    ],
    "question": "Sau khi nhận đơn, hệ thống phải đóng gói, dán nhãn và sau này gửi email. Bạn để Order Service gọi HTTP hay publish event qua RabbitMQ?",
    "mustCover": [
      "HTTP đồng bộ tạo temporal coupling: bên nhận phải sống lúc gọi",
      "Pub/sub cho thêm consumer mà producer không đổi, đổi lại eventual consistency",
      "Consumer group để một message chỉ do một instance của mỗi ứng dụng xử lý",
      "Giao at-least-once nên consumer phải idempotent; lỗi cần retry và dead-letter queue"
    ],
    "model": "Nếu người dùng cần kết quả ngay để quyết định, ví dụ kiểm tra sách còn tồn tại, tôi gọi request/response với timeout và fallback. Đóng gói, dán nhãn, gửi email không cần trả lời ngay: Order Service lưu đơn rồi publish event order-accepted; Dispatcher và Mail Service mỗi bên có queue riêng theo consumer group. Dispatcher tạm chết thì message đợi trong queue thay vì làm hỏng việc đặt hàng, và thêm Mail Service không sửa producer. Đổi lại, trạng thái đơn chỉ đúng sau một lúc, phải vận hành broker, khó lần theo luồng nếu không có tracing, và message có thể đến hai lần hoặc lỗi mãi, cần xử lý idempotent cùng dead-letter queue. Ghi database và publish không atomic; `@Transactional` với transacted producer không giải quyết được giữa R2DBC và RabbitMQ, nên cần transactional outbox nếu không được phép mất event.",
    "redFlags": [
      "Nghĩ rằng code reactive đã loại bỏ coupling giữa hai service",
      "Cho rằng consumer mới đăng ký sẽ đọc lại được mọi event cũ trên RabbitMQ pub/sub"
    ],
    "probes": [
      "Quên khai `group` khi chạy 3 instance thì sao?",
      "Khi nào bạn cần event streaming thay vì pub/sub?"
    ],
    "refs": [
      "cnspring-10"
    ]
  },
  {
    "id": "cnspring-iq16",
    "field": "cloud-native-spring",
    "topic": "cnspring-reactive",
    "level": 4,
    "minutes": 15,
    "incident": {
      "symptom": "p99 của trang danh sách sách tăng từ 200 ms lên trên 30 giây, sau đó cả API đặt hàng cũng timeout",
      "scale": "Edge Service 2 replica, khoảng 500 request mỗi giây; Catalog Service 3 replica đang dùng hết connection pool",
      "constraints": "Chưa sửa được query chậm ngay; đặt hàng phải tiếp tục hoạt động ở mức có thể"
    },
    "question": "Catalog Service chậm làm Edge Service và Order Service cùng treo, rồi toàn bộ trang bán hàng trả timeout. Bạn cầm máu và thiết kế lớp bảo vệ thế nào?",
    "mustCover": [
      "Timeout ở mọi lời gọi ra ngoài, ngắn hơn timeout của người gọi",
      "Circuit breaker mở khi tỷ lệ lỗi vượt ngưỡng, trả fallback ngay, half-open để thăm dò",
      "Retry có giới hạn, có backoff, chỉ cho thao tác idempotent; tránh retry chồng nhiều tầng",
      "Rate limiter ở gateway bảo vệ hệ thống; fallback phải trung thực về việc dữ liệu thiếu"
    ],
    "model": "Cầm máu: bật timeout ngắn và circuit breaker trên route tới Catalog, tạm giảm retry, hạn chế traffic đầu vào, rồi mới tìm vì sao Catalog chậm (query, pool, CPU throttling) qua metric và trace. Thiết kế lâu dài theo lớp: mỗi lời gọi có connect và response timeout, có time limiter; circuit breaker Resilience4J với sliding window và ngưỡng lỗi, khi open thì trả lời ngay để không giữ tài nguyên, half-open cho vài lời gọi thử. Retry chỉ cho GET, backoff, và chỉ đặt ở một tầng, vì ba tầng mỗi tầng retry ba lần nhân tải lên nhiều lần đúng lúc service yếu nhất. Fallback cho đọc có thể là dữ liệu cache hay trang rút gọn; cho ghi thì báo lỗi rõ, đừng trả 200 rỗng. Rate limiter với Redis chặn quá tải, nhớ rằng Redis chết thì giới hạn không còn hiệu lực.",
    "redFlags": [
      "Tăng thread pool và timeout để request có thêm thời gian",
      "Retry vô hạn cho đến khi Catalog trả lời"
    ],
    "probes": [
      "Time limiter và `response-timeout` cùng cấu hình thì cái nào có hiệu lực trước?",
      "Bạn kiểm chứng circuit breaker mở đúng bằng cách nào?"
    ],
    "refs": [
      "cnspring-09",
      "cnspring-08"
    ]
  },
  {
    "id": "cnspring-iq17",
    "field": "cloud-native-spring",
    "topic": "cnspring-sec",
    "level": 1,
    "minutes": 5,
    "question": "Giải thích OAuth2, OpenID Connect và JWT đóng vai trò gì khi người dùng đăng nhập qua Keycloak. ID Token và Access Token khác nhau ở đâu?",
    "mustCover": [
      "OAuth2 là authorization framework; OIDC thêm lớp authentication trên nó",
      "Authorization Code flow: trình duyệt nhận code, backend đổi code lấy token",
      "ID Token dành cho Client để biết ai đã đăng nhập; Access Token dành cho Resource Server",
      "JWT trong luồng này được ký chứ không mã hóa, ai cũng đọc được payload"
    ],
    "model": "OAuth2 giải bài toán cho phép một ứng dụng truy cập tài nguyên thay mặt người dùng, không tự nói người đó là ai. OpenID Connect bổ sung việc đó bằng ID Token. Khi đăng nhập, Edge Service chuyển trình duyệt sang Keycloak, người dùng nhập mật khẩu tại đó, Keycloak trả về một authorization code; Edge Service dùng code cùng credential của client đổi lấy token qua kênh backend, nên token không lộ trên URL. ID Token mang thông tin về lần xác thực và người dùng, do Client tiêu thụ. Access Token được Client chuyển cho Catalog hay Order Service, và chính chúng kiểm chữ ký, thời hạn, quyền. JWT là định dạng gồm header, payload, signature; Base64 không che giấu gì nên không nhét dữ liệu bí mật. Đây là bearer token, ai cầm được là dùng được, nên thời hạn ngắn và chỉ đi qua HTTPS.",
    "redFlags": [
      "Nói OAuth2 là giao thức đăng nhập",
      "Để Edge Service đọc Access Token để lấy thông tin người dùng thay cho ID Token"
    ],
    "probes": [
      "Vì sao SPA không giữ token mà để backend làm Client?",
      "Đăng xuất chỉ ở ứng dụng thì còn lại gì?"
    ],
    "refs": [
      "cnspring-11",
      "cnspring-12"
    ]
  },
  {
    "id": "cnspring-iq18",
    "field": "cloud-native-spring",
    "topic": "cnspring-sec",
    "level": 2,
    "minutes": 9,
    "code": {
      "lang": "java",
      "text": "http.authorizeHttpRequests(a -> a\n      .requestMatchers(HttpMethod.GET, \"/books/**\").permitAll()\n      .anyRequest().hasRole(\"employee\"))\n    .oauth2ResourceServer(o -> o.jwt(withDefaults()));"
    },
    "question": "Keycloak trả JWT có claim `roles`. Người dùng có role `employee` vẫn bị 403 khi `DELETE /books/{isbn}` với cấu hình dưới đây. Bạn sửa thế nào và test ra sao?",
    "mustCover": [
      "Mặc định Spring Security lấy authority từ claim `scope`/`scp` với tiền tố `SCOPE_`",
      "Cần `JwtAuthenticationConverter` đọc claim `roles` và thêm tiền tố `ROLE_`",
      "`hasRole` so với authority có tiền tố `ROLE_`",
      "Slice test gán authority bằng `jwt()` không đi qua converter; cần integration test với token thật"
    ],
    "model": "Token hợp lệ nên không phải 401, nhưng authority sinh ra chỉ là các `SCOPE_...`, còn `hasRole(\"employee\")` đòi `ROLE_employee`. Tôi khai báo bean `JwtGrantedAuthoritiesConverter` với `setAuthoritiesClaimName(\"roles\")`, `setAuthorityPrefix(\"ROLE_\")`, bọc trong `JwtAuthenticationConverter`. Cũng phải kiểm phía Keycloak: mapper đã đưa `roles` vào Access Token và client xin scope `roles` chưa. Test hai tầng: `@WebMvcTest` với `jwt().authorities(new SimpleGrantedAuthority(\"ROLE_employee\"))` kiểm quy tắc truy cập, nhưng nó bỏ qua converter; vì vậy cần một integration test dùng Keycloak trong Testcontainers, lấy token thật rồi gọi API. Trên Spring Security 6, `mvcMatchers` đã thành `requestMatchers` và viết `oauth2ResourceServer(o -> o.jwt(withDefaults()))`.",
    "redFlags": [
      "Đổi thành `permitAll()` hoặc tắt security để qua lỗi",
      "Chỉ ẩn nút xoá trên giao diện và coi là đã phân quyền"
    ],
    "probes": [
      "401 và 403 khác nhau thế nào ở đây?",
      "Resource Server kiểm chữ ký JWT bằng khoá lấy từ đâu?"
    ],
    "refs": [
      "cnspring-12"
    ]
  },
  {
    "id": "cnspring-iq19",
    "field": "cloud-native-spring",
    "topic": "cnspring-sec",
    "level": 3,
    "minutes": 10,
    "tradeoffs": [
      {
        "option": "Session cookie và CSRF ở edge",
        "when": "Client là trình duyệt, backend đóng vai OAuth2 Client"
      },
      {
        "option": "Bearer token stateless",
        "when": "Caller là service hoặc client không dùng cookie, API là Resource Server"
      }
    ],
    "question": "Edge Service phục vụ một SPA, Order Service phục vụ API cho service khác. Cấu hình session, CSRF và phản hồi khi chưa đăng nhập của hai bên khác nhau thế nào?",
    "mustCover": [
      "Edge Service dùng session cookie, trình duyệt tự gửi cookie nên phải giữ bảo vệ CSRF",
      "SPA cần nhận 401 thay vì 302 redirect sang Authorization Server cho lời gọi Ajax",
      "Resource Server stateless, xác thực bằng header `Authorization`, có thể tắt CSRF và không tạo session",
      "Token relay chuyển Access Token từ session của Edge sang service phía sau"
    ],
    "model": "Ở biên, trình duyệt chỉ giữ session cookie còn token nằm phía server, giúp JavaScript không chạm được token. Vì cookie được gửi tự động, một trang khác có thể khiến trình duyệt gửi request giả, nên phải bật CSRF: token đặt trong cookie mà SPA đọc được và gửi lại qua header. Request chưa xác thực trả 401 để SPA chủ động điều hướng. Order Service không dựa vào cookie: mỗi request mang bearer token, không cần session và CSRF không áp dụng, tắt đi là hợp lý. Sai lầm phổ biến là chép cấu hình tắt CSRF sang Edge. Edge lưu authorized client trong web session, đặt trong Redis khi chạy nhiều instance, rồi filter `TokenRelay` gắn token. Với Spring Security 6, CSRF cho SPA còn cần `CsrfTokenRequestHandler` phù hợp vì token được nạp trì hoãn và che BREACH.",
    "redFlags": [
      "Tắt CSRF ở mọi service cho đỡ lỗi 403",
      "Lưu Access Token trong localStorage của SPA trong khi đã có backend làm Client"
    ],
    "probes": [
      "Vì sao cần đưa session ra Redis?",
      "CORS liên quan gì ở đây, và vì sao serve SPA cùng origin giúp đơn giản hơn?"
    ],
    "refs": [
      "cnspring-11",
      "cnspring-12"
    ]
  },
  {
    "id": "cnspring-iq20",
    "field": "cloud-native-spring",
    "topic": "cnspring-sec",
    "level": 4,
    "minutes": 14,
    "incident": {
      "symptom": "Sau bản release mới, `GET /orders` trả về đơn của nhiều khách khác nhau cho bất kỳ ai đã đăng nhập",
      "scale": "Khoảng 20 nghìn khách, bản lỗi đã chạy 6 giờ",
      "constraints": "Phải giữ chức năng đặt hàng; cần bằng chứng về phạm vi lộ dữ liệu"
    },
    "question": "Khách hàng báo mở trang đơn hàng và thấy đơn của người khác. Bạn khoanh vùng, sửa và ngăn tái diễn thế nào?",
    "mustCover": [
      "Chặn đường lộ ngay, giữ log, xác định phạm vi người bị ảnh hưởng và báo đúng quy trình",
      "Xác thực và role không đủ: cần phân quyền theo chủ sở hữu dữ liệu",
      "Lọc theo danh tính lấy từ token, ví dụ `findAllByCreatedBy`, không nhận user id từ client; audit bằng `@CreatedBy`",
      "Viết test với hai người dùng và rà mọi đường đọc khác của repository"
    ],
    "model": "Việc đầu là tắt endpoint hoặc rollback bản gây lỗi, giữ log và trace để biết ai đã thấy dữ liệu nào từ lúc nào, rồi báo bộ phận chịu trách nhiệm vì đây là sự cố dữ liệu cá nhân. Kiểm ba khả năng: query không lọc theo người dùng, user id lấy từ tham số request, hoặc cache/session dùng chung khoá. Sửa bằng cách lấy danh tính từ Access Token đã kiểm chứng: `ReactiveAuditorAware` điền `@CreatedBy` khi tạo, và đọc chỉ qua method lọc theo chủ sở hữu, đặt ở service chứ đừng tin controller. Lọc ở một query chỉ bảo vệ đúng đường đó; lập trình viên sau gọi `findById` hay `findAll` là lộ lại, nên cần test hai user chéo nhau cho từng endpoint. Với Keycloak `sub` là UUID, ổn định hơn username; dữ liệu cũ chưa có `created_by` phải quyết định rõ ai được xem.",
    "redFlags": [
      "Ẩn đơn của người khác ở phía giao diện",
      "Kiểm có role `customer` là cho đọc mọi đơn"
    ],
    "probes": [
      "Vì sao thêm cột audit vào bảng đang chạy phải đi qua hai release?",
      "Nhân viên hỗ trợ cần xem mọi đơn thì bạn thiết kế quyền ra sao?"
    ],
    "refs": [
      "cnspring-12"
    ]
  },
  {
    "id": "cnspring-iq21",
    "field": "cloud-native-spring",
    "topic": "cnspring-prod",
    "level": 1,
    "minutes": 6,
    "question": "Liveness và readiness probe khác nhau thế nào với một ứng dụng Spring Boot? Bạn đưa gì vào mỗi cái?",
    "mustCover": [
      "Liveness lỗi nghĩa là trạng thái không tự phục hồi được, Kubernetes restart container",
      "Readiness lỗi chỉ ngừng gửi traffic tới Pod",
      "Liveness không phụ thuộc hệ thống ngoài để tránh restart dây chuyền",
      "Readiness chỉ thêm phụ thuộc mà thiếu nó thì không phục vụ được, ví dụ Redis của Edge Service"
    ],
    "model": "Actuator cung cấp `/actuator/health/liveness` và `/actuator/health/readiness`. Liveness trả lời câu hỏi process này còn cứu được không; hỏng thì restart. Nếu đưa database vào đó, database chậm vài phút sẽ làm Kubernetes restart toàn bộ replica, mất cache, dồn kết nối mới vào database đang yếu, tức cascading failure mà restart không chữa được gì. Readiness trả lời có nên gửi request lúc này không; trong lúc khởi động hay graceful shutdown là không. Phụ thuộc ngoài chỉ đưa vào khi không có nó thì mọi request đều hỏng: Edge Service không làm được gì khi mất Redis nên có thể thêm; Order Service vẫn chạy suy giảm khi Catalog chết nhờ fallback, nên không thêm, nếu không lỗi của một service sẽ rút cả những service khác khỏi phục vụ.",
    "redFlags": [
      "Trỏ cả hai probe vào `/actuator/health` tổng gồm mọi dependency",
      "Cho rằng readiness lỗi cũng làm Pod bị restart"
    ],
    "probes": [
      "Ứng dụng khởi động chậm thì liveness probe nên cấu hình ra sao?",
      "Công khai mọi endpoint Actuator có rủi ro gì?"
    ],
    "refs": [
      "cnspring-13"
    ]
  },
  {
    "id": "cnspring-iq22",
    "field": "cloud-native-spring",
    "topic": "cnspring-prod",
    "level": 2,
    "minutes": 9,
    "code": {
      "lang": "yaml",
      "text": "resources:\n  - github.com/acme/catalog-service/k8s?ref=main\nimages:\n  - name: catalog-service\n    newName: ghcr.io/acme/catalog-service\n    newTag: latest"
    },
    "question": "Đoạn manifest dưới đây là overlay production. Vì sao nó làm việc truy vết và rollback khó, và bạn đổi gì trong pipeline để có GitOps đúng nghĩa?",
    "mustCover": [
      "Tag `latest` và `ref=main` là mục tiêu di động, không biết đang chạy gì và không rollback được",
      "Định danh release candidate bằng Git commit hash, ghim cả image lẫn base",
      "Production stage cập nhật manifest trong repository cấu hình; agent như Argo CD tự pull và reconcile",
      "Rollback bằng cách revert commit cấu hình"
    ],
    "model": "Cùng một commit cấu hình hôm nay và tuần sau có thể cho ra hai hệ thống khác nhau: base lấy từ nhánh đang đổi, image `latest` bị ghi đè, và Kubernetes không thấy manifest đổi nên có khi không rollout. Commit stage nên publish image gắn commit hash; acceptance stage kiểm đúng image đó; production stage sửa `newTag` và `ref` thành hash trong repository deployment. Argo CD theo dõi repository, pull desired state và liên tục reconcile, kể cả khi có người sửa tay trên cluster. Pipeline không cần quyền ghi vào cluster, lịch sử Git là nhật ký deploy, rollback là `git revert`. Sách còn dùng `patchesStrategicMerge` đã deprecated, nay viết `patches`, và lệnh `sed` in trong sách bị sai nên phải kiểm kết quả thay thế.",
    "redFlags": [
      "Giải quyết bằng `kubectl rollout restart` sau mỗi lần push `latest`",
      "Cho pipeline `kubectl apply` thẳng rồi gọi đó là GitOps"
    ],
    "probes": [
      "Bốn nguyên tắc GitOps là gì?",
      "Secret đặt ở đâu khi mọi thứ đều ở trong Git?"
    ],
    "refs": [
      "cnspring-15",
      "cnspring-14"
    ]
  },
  {
    "id": "cnspring-iq23",
    "field": "cloud-native-spring",
    "topic": "cnspring-prod",
    "level": 3,
    "minutes": 10,
    "tradeoffs": [
      {
        "option": "JVM với ít nhất một replica",
        "when": "Traffic đều, cần throughput lâu dài, thư viện dùng nhiều reflection"
      },
      {
        "option": "Native image trên Knative scale-to-zero",
        "when": "Traffic thưa hoặc đột biến, cần khởi động tức thì, đã kiểm tương thích native"
      }
    ],
    "question": "Một service ít được gọi, khởi động JVM mất vài giây. Bạn giữ nó trên JVM, biên dịch native, hay đưa lên Knative scale-to-zero?",
    "mustCover": [
      "Native image khởi động rất nhanh và ít bộ nhớ, đổi lại build lâu và ràng buộc với reflection, proxy, resource động",
      "JIT trên JVM có thể đạt throughput cao hơn khi chạy lâu",
      "Scale-to-zero chỉ hợp khi khởi động đủ nhanh để request đầu không chờ quá lâu",
      "Spring Boot 3 hỗ trợ native sẵn, thay cho Spring Native đã ngừng"
    ],
    "model": "Tôi hỏi trước request đầu tiên được phép chờ bao lâu và chi phí giữ một replica nhàn rỗi là bao nhiêu. Nếu vài trăm mili giây là giới hạn và muốn scale về không, native image là ứng viên: biên dịch AOT ra file thực thi, khởi động thường dưới 100 ms, bộ nhớ thấp. Cái giá là build lâu, tốn tài nguyên CI, một số thư viện cần hint cho reflection, phải test chính bản native, và không có lợi thế tối ưu lúc chạy của JIT. Nếu chấp nhận một replica luôn chạy, giữ JVM là đơn giản nhất; Knative vẫn dùng được với `minScale` bằng 1 để lấy revision và chia traffic. Knative kèm phụ thuộc platform và thêm thứ phải vận hành. Theo bản hiện hành, dùng GraalVM support của Spring Boot 3 với `nativeCompile` hoặc `bootBuildImage`, không dùng Spring Native.",
    "redFlags": [
      "Chọn native cho mọi service vì \"nhanh hơn\"",
      "Bật scale-to-zero cho ứng dụng JVM khởi động chậm đứng trên đường đồng bộ của người dùng"
    ],
    "probes": [
      "Knative Service thay cho những object Kubernetes nào?",
      "Vì sao test trên JVM chưa đủ cho bản native?"
    ],
    "refs": [
      "cnspring-16"
    ]
  },
  {
    "id": "cnspring-iq24",
    "field": "cloud-native-spring",
    "topic": "cnspring-prod",
    "level": 4,
    "minutes": 15,
    "incident": {
      "symptom": "p50 đặt hàng 150 ms nhưng p99 trên 5 giây, không có lỗi 5xx tăng",
      "scale": "4 service, khoảng 80 đơn mỗi giây giờ cao điểm",
      "constraints": "Chỉ có log rời rạc theo từng service; không được gắn debugger vào production"
    },
    "question": "Người dùng báo đặt hàng thỉnh thoảng mất hơn 5 giây. Request đi qua Edge, Order, Catalog và database. Bạn tìm nút thắt thế nào, và nếu hệ thống chưa đủ telemetry thì bổ sung gì?",
    "mustCover": [
      "Metric cho biết có vấn đề ở đâu và từ bao giờ; theo dõi phân vị cao, không chỉ trung bình",
      "Distributed tracing: trace ID chung, mỗi bước là span, thấy thời gian nằm ở đâu",
      "Log ra stdout có trace ID để nhảy từ trace sang log",
      "Gắn OpenTelemetry Java Agent hoặc dùng Micrometer Tracing trên Boot 3; Prometheus giữ metric, Tempo giữ trace, Loki giữ log"
    ],
    "model": "Tôi bắt đầu từ metric: p95, p99 theo service và route, so với thời điểm triển khai gần nhất, rồi nhìn connection pool, GC, CPU throttling. Sau đó lấy vài trace chậm: nếu span Order gọi Catalog chiếm phần lớn và lặp lại nhiều lần thì có retry sau timeout; nếu khoảng trống nằm trước query thì đang chờ connection. Từ trace ID lọc log tương ứng để thấy exception bị fallback nuốt. Nếu chưa có telemetry: Actuator với Micrometer cho `/actuator/prometheus`, gắn OpenTelemetry Java Agent để có trace không sửa code, in trace và span ID vào log, thu log từ stdout bằng Fluent Bit sang Loki, rồi xem chung trong Grafana. Sách báo trước Sleuth dừng ở Boot 3; bản hiện hành là Micrometer Tracing hoặc agent OTel. Đặt alert theo triệu chứng người dùng cảm nhận, và bảo vệ các endpoint Actuator.",
    "redFlags": [
      "Đoán là database rồi tăng cấu hình máy",
      "Chỉ xem thời gian trung bình và kết luận hệ thống bình thường"
    ],
    "probes": [
      "Trace bị đứt ở ranh giới RabbitMQ thì cần gì?",
      "Sampling ảnh hưởng gì khi lỗi hiếm?"
    ],
    "refs": [
      "cnspring-13"
    ]
  },
];
