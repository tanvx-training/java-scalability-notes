// Đáp án mẫu cho câu tự kiểm — roadmap Kiến trúc và thiết kế (architecture).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "architecture/subdomain": {
    a: "Ba loại khác nhau ở lợi thế cạnh tranh, độ phức tạp và tính biến động. **Core** là thứ công ty làm khác đối thủ: phức tạp, đổi liên tục, nên tự làm bằng người giỏi nhất, không mua và không thuê ngoài. **Generic** phức tạp nhưng ai cũng làm như nhau, lời giải đã được kiểm chứng: mua hoặc dùng open source. **Supporting** đơn giản, kiểu CRUD và ETL, không tạo lợi thế nhưng không có sản phẩm sẵn: làm gọn, có thể thuê ngoài. Khi phân vân, hỏi xem có ai trả tiền riêng cho mảng đó không và tự viết có rẻ hơn tích hợp không. Nhãn không cố định: subdomain đổi loại khi thị trường hay chiến lược đổi, nên phải xem lại.",
    k: ["Core tự làm, generic mua, supporting làm đơn giản hoặc thuê ngoài", "Lợi thế cạnh tranh mới quyết định core, không phải độ khó kỹ thuật", "Loại subdomain có thể thay đổi theo thời gian"],
  },
  "architecture/language": {
    a: "Tri thức đi qua analyst rồi tài liệu rồi thiết kế sẽ méo dần như trò truyền tin. Thay vào đó, kỹ sư và domain expert nói chung một **ubiquitous language** gồm toàn khái niệm nghiệp vụ, mỗi từ một nghĩa, và dùng nó trong trò chuyện, test, tài liệu lẫn code. Glossary ghi được danh từ; hành vi và invariant cần thêm use case hoặc test Gherkin. Muốn làm nhanh cho một quy trình, chạy **EventStorming**: nhiều vai trò cùng dán domain event lên dòng thời gian, đánh dấu pain point và pivotal event, rồi thêm command, policy, aggregate. Giá trị chính là các mâu thuẫn và chỗ hổng lộ ra khi mọi người còn ở cùng phòng để giải quyết.",
    k: ["Nói chung một ngôn ngữ nghiệp vụ, không qua phiên dịch", "Một từ một nghĩa và dùng đúng từ đó trong code", "EventStorming để khám phá và đồng bộ mental model"],
  },
  "architecture/boundary": {
    a: "Tách khi cùng một thuật ngữ mang nghĩa khác nhau với các domain expert, ví dụ lead của marketing và lead của sales: mỗi context giữ một mô hình nhất quán. Lý do khác để tách là có đội mới, cần vòng đời phát hành riêng hoặc scale riêng. Gộp, hoặc đừng tách, khi một tập use case gắn kết dùng chung dữ liệu bị chia đôi khiến mọi thay đổi phải deploy cùng lúc, hay khi các context phải gọi nhau liên tục mới làm xong việc. Domain còn mù mờ thì để ranh giới rộng và chia module bên trong, vì sửa ranh giới logic rẻ hơn ranh giới vật lý. Mỗi context chỉ một đội sở hữu.",
    k: ["Mô hình và thuật ngữ xung đột là dấu hiệu tách", "Không chia một khối use case gắn kết trên cùng dữ liệu", "Chưa rõ domain thì bắt đầu rộng; một context một đội"],
  },
  "architecture/contextmap": {
    a: "Nhìn vào khả năng hợp tác và cán cân quyền lực. Hai đội giao tiếp tốt thì dùng partnership, hoặc shared kernel thật nhỏ. Quan hệ customer–supplier mà upstream áp đặt: nếu mô hình của họ đủ tốt hoặc là chuẩn ngành thì **conformist** là rẻ nhất; nếu context của mình là core, mô hình họ lộn xộn hay đổi liên tục thì dựng **anticorruption layer** để dịch. Khi mình là upstream và muốn chiều consumer, dùng **open-host service** với published language tách khỏi mô hình nội bộ, có thể phát hành nhiều version. Không hợp tác được và phần đó không phải core thì separate ways. Vẽ tất cả lên context map để thấy cả vấn đề tổ chức.",
    k: ["Conformist khi mô hình upstream đủ tốt", "ACL bảo vệ core ở downstream", "Open-host tách mô hình nội bộ khỏi contract công bố", "Separate ways không dùng cho core"],
  },
  "architecture/principles": {
    a: "**Coupling** là mức phụ thuộc giữa các module, **cohesion** là mức các phần trong một module phục vụ cùng một việc; mục tiêu thường là coupling thấp đi cùng cohesion cao, ví dụ phụ thuộc vào interface thay vì tự `new` class cụ thể. Các phong cách đổi thứ này lấy thứ khác: monolith dễ phát triển và deploy nhưng phải scale cả khối; client-server tập trung quản lý nhưng server có thể thành điểm nghẽn; microservices cho phát hành và scale độc lập, đổi lấy độ phức tạp phân tán; event-driven tách rời theo thời gian nhưng khó theo dõi và nhất quán chậm; serverless giảm việc vận hành, chịu cold start và khoá nhà cung cấp.",
    k: ["Coupling thấp và cohesion cao", "Mỗi phong cách đều có giá phải trả", "Chọn theo mối bận tâm của hệ thống, không theo trào lưu"],
  },
  "architecture/context": {
    a: "Trước khi vẽ kiến trúc, xác định stakeholder, functional requirement (hệ thống làm gì) và non-functional requirement (làm tốt tới mức nào). NFR thường mới là thứ định hình kiến trúc: tải, thời gian phản hồi, availability, bảo mật, tuân thủ. Một NFR chỉ dùng để quyết định được khi có con số và cách đo, ví dụ dashboard tải trong hai giây hoặc sẵn sàng 99,9%. Ràng buộc ngân sách, con người và môi trường cũng thuộc system context. Ghi lại bằng **C4 model**: context cho thấy ranh giới và hệ thống ngoài, container cho thấy ứng dụng và kho dữ liệu, component và code chỉ vẽ khi cần.",
    k: ["NFR quyết định kiến trúc nhiều hơn danh sách chức năng", "Mỗi NFR có số đo kiểm chứng được", "C4: context, container, component, code"],
  },
  "architecture/adr": {
    a: "**ADR** là tài liệu ngắn cho một quyết định kiến trúc quan trọng: bối cảnh và ràng buộc, quyết định, các phương án đã cân nhắc và vì sao loại, hệ quả cả tốt lẫn xấu, trạng thái, và điều kiện khiến nên xem lại. Trade-off cần được viết thẳng, vì lợi ở khía cạnh này thường trả bằng khía cạnh khác, ví dụ scalability đổi lấy độ phức tạp. Khi rủi ro lớn, **ATAM** giúp đánh giá có cấu trúc: từ mục tiêu kinh doanh ra các kịch bản chất lượng, rồi soi phương án để tìm sensitivity point, trade-off và rủi ro. Sau khi hiện thực, rà lại kết quả; quyết định không đạt thì viết ADR mới thay thế.",
    k: ["Bối cảnh, phương án, quyết định, hệ quả", "Trade-off viết tường minh và gắn mục tiêu kinh doanh", "Rà soát lại sau hiện thực"],
  },
  "architecture/simplelogic": {
    a: "**Transaction script** tổ chức mỗi thao tác thành một thủ tục; **active record** vẫn là script nhưng làm việc qua object bọc dòng dữ liệu, hợp khi cấu trúc phức tạp mà luật đơn giản. Đủ dùng cho supporting subdomain, adapter tích hợp, ETL; không dùng cho core vì luật bị lặp và lệch nhau. Yêu cầu bắt buộc là mỗi thao tác thành công hoặc thất bại trọn vẹn, và thường hỏng theo ba cách: nhiều lệnh ghi không có transaction bao; ghi database rồi publish ra message bus là hai hệ thống không chung transaction; và commit xong nhưng phản hồi mất nên bên gọi thử lại, cần idempotency hoặc optimistic concurrency.",
    k: ["Hợp logic đơn giản, không dùng cho core", "Thiếu transaction, ghi hai nơi, retry là ba bẫy", "Idempotency hoặc so giá trị cũ để chống lặp"],
  },
  "architecture/model": {
    a: "Đặt vào một **aggregate** những dữ liệu mà business rule cần strongly consistent thì mới đúng; thứ gì chấp nhận nhất quán chậm thì để ngoài và tham chiếu bằng ID. Giữ aggregate nhỏ nhất có thể, chỉ sửa qua command của aggregate root, và có version để chống ghi đè đồng thời. Mỗi transaction một instance vì aggregate chính là ranh giới transaction: nếu cần sửa hai cái cùng lúc thì ranh giới đang sai, còn nếu không cần cùng lúc thì dùng domain event để phản ứng sau. Value object nên dùng nhiều nhất có thể để gom kiểm tra và phép tính, domain service chỉ cho tính toán đọc từ nhiều aggregate.",
    k: ["Ranh giới theo nhu cầu nhất quán mạnh", "Sửa qua root, tham chiếu ngoài bằng ID", "Một transaction một aggregate"],
  },
  "architecture/timedim": {
    a: "Event sourcing lưu mọi thay đổi của aggregate thành domain event trong event store chỉ ghi thêm, trạng thái là kết quả project. Đổi lại được: dựng lại trạng thái ở bất kỳ thời điểm nào, audit log nhất quán, thêm projection mới từ dữ liệu cũ, và hiểu rõ hơn khi xảy ra xung đột ghi. Giá: đội phải học cách nghĩ mới, đổi schema của event bất biến khó hơn đổi bảng, và gần như phải kèm CQRS mới truy vấn được. Nên dùng khi subdomain liên quan tiền, bị buộc audit hoặc doanh nghiệp cần phân tích hành vi theo thời gian. Không có nhu cầu đó thì domain model lưu trạng thái đơn giản hơn nhiều.",
    k: ["Event là source of truth, trạng thái là projection", "Đáng khi cần audit, tiền hoặc phân tích lịch sử", "Giá là tiến hoá schema, CQRS và đường cong học"],
  },
  "architecture/layers": {
    a: "Đi theo pattern business logic. **Transaction script** hợp layered tối giản, test theo pyramid đảo ngược (nhiều end-to-end). **Active record** hợp layered có service layer, test theo diamond (nhiều integration) vì logic trải trên hai tầng. **Domain model** cần ports and adapters để aggregate không biết persistence, test theo pyramid cổ điển. **Event-sourced domain model** bắt buộc CQRS để truy vấn được. CQRS cũng dùng được với pattern khác khi cần nhiều mô hình lưu trữ. Đây là heuristic, và áp theo từng module chứ không nhất thiết một kiểu cho cả bounded context, vì một context có thể chứa nhiều subdomain khác loại.",
    k: ["Kiến trúc đi theo pattern business logic", "Testing strategy cũng đi theo pattern đó", "Có thể khác nhau giữa các module trong một context"],
  },
  "architecture/monolith": {
    a: "Monolith gói giao diện, nghiệp vụ và truy cập dữ liệu thành một đơn vị: dễ phát triển, test và deploy, hợp ứng dụng nhỏ, đội nhỏ, giai đoạn đầu. Client-server tách client khỏi server, từ hai tầng tới ba hay nhiều tầng, giao tiếp qua API như REST với xác thực bằng token. Lý do rời monolith phải cụ thể và đo được: một phần tải lệch hẳn nên scale cả khối quá lãng phí, nhiều đội giẫm lên nhau khi phát hành, mô hình xung đột không còn giữ được trong một codebase. Trước khi tách vật lý, thử chia module theo subdomain; một monolith có module rõ không phải là big ball of mud.",
    k: ["Monolith hợp khi đơn giản và tốc độ quan trọng", "Cần lý do đo được trước khi tách", "Modular hoá trước, tách vật lý sau"],
  },
  "architecture/micro": {
    a: "Cả hai đều là ranh giới vật lý do một đội sở hữu và không chứa mô hình xung đột, nên microservice là bounded context. Nhưng bounded context chỉ đòi mô hình nhất quán, nó có thể rộng và chứa nhiều subdomain, trong khi microservice còn đòi public interface nhỏ che phần logic đủ sâu. Cắt nhỏ quá, theo từng method hay từng aggregate, làm service nông, phải gọi nhau liên tục và thành distributed big ball of mud: local complexity giảm mà global complexity tăng. Lấy subdomain làm ranh giới là điểm xuất phát an toàn; open-host service và anticorruption layer giúp interface gọn thêm. Mỗi service giữ database riêng.",
    k: ["Context là ranh giới rộng nhất, microservice là hẹp nhất", "Ưu tiên module sâu, cân local với global", "Subdomain là heuristic an toàn; không dùng chung database"],
  },
  "architecture/cloud": {
    a: "Với Spring Cloud, Eureka cho service đăng ký và tìm nhau, LoadBalancer chọn instance ở phía client, Gateway định tuyến và lọc request ở cửa vào, Config Server giữ cấu hình tập trung. Chống lỗi lan do Resilience4j đảm nhận tại phía gọi: **circuit breaker** ngừng gọi service đang lỗi qua ba trạng thái closed, open, half-open; fallback trả phương án thay thế; retry chỉ cho lỗi tạm thời và thao tác gọi lại được an toàn; rate limiter chặn tốc độ; bulkhead cô lập tài nguyên để một phía chậm không chiếm hết thread. Ngưỡng và thời gian chờ đặt trong cấu hình, cần chỉnh theo số đo thật.",
    k: ["Discovery, load balancing, gateway, config tập trung", "Circuit breaker cùng fallback, retry, rate limiter, bulkhead", "Retry chỉ an toàn với thao tác idempotent"],
  },
  "architecture/events": {
    a: "**Event notification** chỉ báo có chuyện, consumer truy vấn lại: hợp khi dữ liệu nhạy cảm, cần trạng thái mới nhất hoặc chỉ một consumer được xử lý. **Event-carried state transfer** mang dữ liệu để consumer giữ bản sao, chạy được khi producer sập, chấp nhận trễ. **Domain event** mô tả nghiệp vụ, không nhằm tái tạo state, nên chỉ công bố có chọn lọc. Đừng để consumer đọc mọi event nội bộ: đó là implementation coupling. Coi event là public interface có schema và version, giả định message sẽ trễ, trùng và sai thứ tự. Kafka là broker thường dùng, mặc định giao ít nhất một lần.",
    k: ["Chọn loại event theo yêu cầu consistency", "Tách public event khỏi private event", "Consumer phải chịu được trùng và sai thứ tự"],
  },
  "architecture/delivery": {
    a: "Ghi database rồi gọi broker là hai hệ thống, chết giữa chừng là lệch. Dùng **outbox**: trong một transaction lưu cả trạng thái aggregate lẫn event, một relay đọc event chưa gửi, publish rồi đánh dấu. Kết quả là at-least-once nên consumer phải khử trùng lặp. Quy trình trải nhiều aggregate dùng **saga** khi chỉ khớp event với command theo đường thẳng, và **process manager** khi có rẽ nhánh và trạng thái; cả hai dùng compensating action và chỉ cho eventual consistency. Khi mô hình hai bên khác nhau, dịch ở lớp proxy stateless, hoặc stateful nếu phải gom và hợp nhất dữ liệu.",
    k: ["Outbox gộp trạng thái và event trong một transaction", "At-least-once nên cần idempotent", "Saga cho luồng thẳng, process manager cho luồng rẽ nhánh"],
  },
  "architecture/pipes": {
    a: "**Pipe and filter** chia việc thành chuỗi bước độc lập, đầu ra bước này là đầu vào bước sau; hợp xử lý dữ liệu theo lô như đọc file, biến đổi, ghi database. Spring Batch hiện thực bằng job gồm các step với reader, processor, writer, xử lý theo chunk trong transaction, có retry và skip. **Serverless FaaS** hợp việc ngắn kích hoạt theo sự kiện như gửi cảnh báo: không quản server, tự scale, trả theo mức dùng; Spring Cloud Function giúp viết hàm ít dính nền tảng. Đổi lại phải chịu cold start, khoá nhà cung cấp và khó theo dõi khi nhiều function nối nhau. Đừng dùng cho tương tác cần phản hồi độ trễ thấp ổn định.",
    k: ["Batch nhiều bước hợp pipe and filter", "Function hợp việc ngắn theo sự kiện", "Giá là cold start, lock-in và khó quan sát"],
  },
  "architecture/security": {
    a: "Xác thực trả lời bạn là ai, phân quyền trả lời bạn được làm gì. Với **OAuth2**, authorization server xác thực resource owner và cấp access token cho client, resource server kiểm token trước khi trả tài nguyên; **OIDC** thêm lớp danh tính bằng ID token. Access token nên sống ngắn, refresh token để lấy token mới. Theo tư duy Zero Trust, không tin mặc định cả lời gọi nội bộ, nên mỗi service kiểm token chứ không chỉ dựa vào gateway. Xác thực là generic subdomain: dùng giải pháp đã kiểm chứng. Ngoài ra vẫn phải mã hoá dữ liệu khi truyền và khi lưu, kiểm tra đầu vào và đối chiếu OWASP Top 10.",
    k: ["Authorization server cấp token, resource server kiểm", "OIDC cho danh tính, OAuth2 cho uỷ quyền", "Không tin mạng nội bộ mặc định"],
  },
  "architecture/verify": {
    a: "Ba pillar: **log** cho biết chuyện gì xảy ra, **metric** cho biết mức độ và xu hướng, **trace** nối các chặng của một request qua nhiều service. Cần một định danh trace đi theo mọi lời gọi và có trong log; công cụ thường gặp là ELK cho log, Micrometer và OpenTelemetry cho metric và trace, Zipkin để xem trace. Phía kiểm thử theo test pyramid: nhiều unit test cho luật nghiệp vụ, integration test cho database và lời gọi giữa thành phần, ít E2E test cho luồng chính; thêm load test để kiểm chứng yêu cầu phi chức năng. Lỗi tích hợp lọt ra nghĩa là tầng integration đang thiếu.",
    k: ["Log, metric, trace nối bằng trace ID", "Test pyramid: unit, integration, E2E", "Load test để kiểm NFR"],
  },
  "architecture/speed": {
    a: "Đo trước: mục tiêu latency và throughput từ NFR, rồi metric, trace và profiler để biết thời gian đi đâu. Nếu dừng do GC thì xem GC log và kích thước heap rồi mới chọn collector hay đổi tham số; nếu đọc lặp dữ liệu ít đổi thì cache, trong tiến trình hoặc phân tán bằng Redis, và phải quyết định cách vô hiệu hoá; nếu nhiều request đang chờ I/O thì cân nhắc virtual threads hoặc WebFlux, trong đó WebFlux đòi cả chuỗi non-blocking và đổi cách viết code. Mỗi thay đổi đo lại cùng một tải. Tối ưu không có số trước và sau thì không biết có lợi hay không.",
    k: ["Đo và đặt mục tiêu trước khi chỉnh", "Cache cần chiến lược vô hiệu hoá", "Virtual threads và WebFlux giải bài toán chờ I/O"],
  },
  "architecture/ship": {
    a: "Độc lập phát hành đòi mỗi phần có pipeline, artifact, cấu hình và dữ liệu riêng, contract có version; nếu vẫn phải deploy theo thứ tự thì ranh giới hoặc contract đang sai. CI build và test tự động mỗi lần tích hợp nhỏ; continuous delivery luôn sẵn sàng release, continuous deployment tự đẩy lên production. Kubernetes cho self-healing, rollout, service discovery và scale ngang qua manifest khai báo desired state. Nó đáng khi cần availability cao, tải biến động, nhiều service. Ứng dụng đơn giản ít phải scale hoặc đội nhỏ không đủ người vận hành thì độ phức tạp lớn hơn lợi ích.",
    k: ["Pipeline và contract riêng cho từng phần", "Phân biệt continuous delivery và deployment", "Kubernetes thừa khi hệ đơn giản và đội nhỏ"],
  },
  "architecture/change": {
    a: "Dấu hiệu là nỗi đau lặp lại: thêm tính năng ngày càng đắt, một thay đổi phải sửa nhiều context, aggregate phình, service phải gọi nhau liên tục, đội đổi cơ cấu, hoặc subdomain đã đổi loại. Đi theo trình tự: phân tích lại subdomain và context map, khôi phục tri thức bằng EventStorming, chỉnh module cho khớp subdomain trước, rồi mới đổi pattern từng bước (active record sang domain model, rồi mới tới event sourcing) hoặc dùng strangler với façade cho phần không cứu được. Ưu tiên nơi lệch nhất giữa giá trị nghiệp vụ và cách làm. Tránh viết lại toàn bộ; đặt ACL giữa code mới và cũ.",
    k: ["Nỗi đau khi sửa là tín hiệu xem lại quyết định", "Ranh giới logic trước, pattern và tách vật lý sau", "Strangler hoặc refactor dần, không viết lại hết"],
  },
  "architecture/mesh": {
    a: "Đọc thẳng database vận hành là phụ thuộc vào chi tiết hiện thực: đổi schema nhỏ làm hỏng ETL, và đội dữ liệu không đủ domain knowledge để hiểu đúng. **Data mesh** phân rã mô hình phân tích theo bounded context: đội sở hữu context cũng sở hữu dữ liệu phân tích của nó, công bố qua output port như một sản phẩm có schema, version, SLA. Một nền tảng tự phục vụ tránh mỗi đội tự dựng, và federated governance giữ cho các sản phẩm ghép được với nhau. CQRS giúp sinh mô hình phân tích và nhiều version. Tổ chức nhỏ có thể chưa cần đủ mesh, nhưng vẫn nên đi qua contract công bố.",
    k: ["Đọc schema nội bộ gây coupling", "Đội sở hữu context sở hữu dữ liệu phân tích", "Dữ liệu là sản phẩm có schema, version, SLA"],
  },
  "architecture/defense": {
    a: "Bảo vệ thiết kế là nói được điều kiện làm nó sai. Ở Marketnovus, aggregate khắp nơi thực chất là anemic model, chia một Lead cho hai đội gây hỏng dữ liệu, supporting làm bằng transaction script phải viết lại khi thành core, còn marketing hub dùng microservices và event sourcing cho logic rất đơn giản. Soi thiết kế của bạn bằng các câu đó: pattern có khớp độ phức tạp thật không, ranh giới có cắt ngang một khối nhất quán không, ngôn ngữ có thống nhất không. Ghi giả định vào ADR kèm tín hiệu đo được, ví dụ tỷ lệ thay đổi chạm nhiều context, để biết lúc nào phải quyết định lại.",
    k: ["Đối chiếu pattern với độ phức tạp thật", "Kiểm ranh giới và ngôn ngữ", "Nêu tín hiệu đo được để xem lại quyết định"],
  },
};
