// Đáp án mẫu cho câu tự kiểm — roadmap Master Spring (spring).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "spring/context": {
    a: "Spring context chỉ tạo những bean được khai báo cho nó: method đánh dấu `@Bean` trong class cấu hình, class mang stereotype annotation như `@Component` nằm trong package mà `@ComponentScan` chỉ ra, hoặc bean thêm bằng `registerBean()`; object nào không được thêm vào context thì Spring không nhìn thấy. Thứ tự do quan hệ phụ thuộc quyết định: muốn tạo một bean, Spring phải có sẵn các bean cần inject vào nó (qua tham số method `@Bean`, constructor hoặc `@Autowired`), nên dependency được tạo trước; hai bean phụ thuộc vòng nhau thì Spring không tạo được và khởi động thất bại với `BeanCurrentlyInCreationException`. Về thời điểm, singleton bean mặc định được tạo eager ngay khi context khởi tạo, chỉ bean đánh dấu `@Lazy` mới chờ tới lần được tham chiếu đầu tiên.",
    k: [
      "Nguồn khai báo: method `@Bean` trong class cấu hình, stereotype annotation cùng `@ComponentScan`, hoặc `registerBean()`",
      "Dependency được tạo trước bean cần nó; phụ thuộc vòng làm context khởi động thất bại",
      "Singleton mặc định tạo eager lúc context khởi tạo, `@Lazy` thì tạo khi được tham chiếu lần đầu",
    ],
  },
  "spring/scope": {
    a: "Bean singleton chỉ được tạo một lần, nên Spring cũng chỉ inject dependency của nó một lần duy nhất lúc tạo; instance prototype được inject khi đó sẽ bị dùng lại cho mọi lời gọi về sau. Kết quả là prototype mất hẳn ý nghĩa (mỗi lần dùng một instance mới), và nếu nó giữ trạng thái khả biến thì nhiều thread cùng dùng chung một instance sẽ gặp race condition y như với một singleton. Muốn mỗi lời gọi có instance riêng thì phải lấy bean bên trong chính method cần dùng, ví dụ inject `ApplicationContext` vào singleton rồi gọi `context.getBean(CommentProcessor.class)` trong method đó.",
    k: [
      "Singleton chỉ được inject một lần khi tạo nên luôn dùng cùng một instance prototype",
      "Prototype mất tác dụng; trạng thái khả biến dùng chung gây race condition giữa các thread",
      "Cách sửa: lấy bean trong method bằng `getBean()` từ `ApplicationContext` cho mỗi lời gọi",
    ],
  },
  "spring/aop": {
    a: "Spring AOP áp dụng aspect bằng **proxy**: khi một bean là target của aspect, context không trả về bean thật mà trả về một object proxy; proxy chạy logic của aspect rồi mới ủy quyền cho method thật. Aspect vì thế chỉ chạy với lời gọi đi qua proxy, tức lời gọi từ bean khác đã nhận tham chiếu qua DI hoặc `getBean()`. Khi một method gọi method khác trong cùng class, lời gọi đi qua `this`, mà `this` là chính bean thật chứ không phải proxy, nên không có gì chặn lời gọi và aspect bị bỏ qua mà không báo lỗi. Muốn aspect chạy thì lời gọi phải đi qua proxy, ví dụ tách method bị chặn sang một bean khác rồi inject bean đó.",
    k: [
      "Aspect được thực thi bởi proxy bọc ngoài bean; context trả proxy thay cho bean thật",
      "Gọi nội bộ đi qua `this` là bean thật, không qua proxy nên không bị chặn",
      "Aspect bị bỏ qua im lặng; sửa bằng cách cho lời gọi đi qua proxy, ví dụ tách sang bean khác",
    ],
  },
  "spring/mvc": {
    a: "Auto-configuration quyết định dựa trên các dependency có mặt trong project: Spring Boot nhìn những thư viện đã thêm, suy ra ứng dụng cần gì và cấu hình sẵn theo quy ước (convention-over-configuration), tức cách cấu hình được dùng nhiều nhất cho mục đích đó. Ví dụ thêm dependency web thì có ngay một Tomcat chạy ở port 8080 cùng các thành phần Spring MVC; thêm dependency H2 thì có sẵn một `DataSource` (HikariCP) và `JdbcTemplate`. Điều kiện thứ hai là bean đó chưa được tự khai báo: nếu trong context đã có một bean cùng kiểu do lập trình viên định nghĩa, chẳng hạn một `DataSource` riêng, Spring Boot dùng bean đó và không cấu hình thêm cái mặc định. Vì vậy chỉ cần viết cấu hình cho những chỗ khác với quy ước.",
    k: [
      "Dựa trên dependency có trong project để suy ra tính năng cần cấu hình",
      "Cấu hình mặc định theo quy ước, ví dụ dependency web cho Tomcat ở port 8080",
      "Lùi lại khi đã có bean cùng kiểu do lập trình viên khai báo, ví dụ `DataSource` riêng",
    ],
  },
  "spring/rest": {
    a: "Lỗi nên được trả bằng một HTTP status đúng nghĩa kèm một đối tượng lỗi riêng chỉ chứa thông điệp dành cho client, ví dụ class `ErrorDetails` có một thuộc tính `message`, đặt trong `ResponseEntity` với status như `400 Bad Request`; không trả thẳng exception hay stack trace ra ngoài. Việc chuyển exception thành response nên gom vào một class đánh dấu `@RestControllerAdvice` với các method `@ExceptionHandler` cho từng loại exception, để controller chỉ lo happy flow và cách báo lỗi thống nhất ở một chỗ. Nếu không xử lý, exception thoát khỏi controller sẽ thành `500` mặc định, một mã mà client không làm gì được.",
    k: [
      "Trả HTTP status phù hợp cùng một đối tượng lỗi riêng (như `ErrorDetails` chỉ có thông điệp), không trả exception thô",
      "Dùng `ResponseEntity` để đặt status và body của response lỗi",
      "Gom xử lý vào `@RestControllerAdvice` với `@ExceptionHandler`, controller chỉ giữ happy flow",
    ],
  },
  "spring/request": {
    a: "Request lần lượt qua SYN Queue và Accept Queue của kernel, rồi giới hạn connection của Tomcat (LimitLatch của Acceptor, `max-connections` mặc định 8192), sau đó Poller đưa vào TaskQueue đứng trước Worker Thread Pool (`threads.max` mặc định 200). SYN Queue tràn thì kernel drop SYN hoặc bật syncookies; Accept Queue, cỡ `min(accept-count, somaxconn)`, tràn thì kernel lặng lẽ drop nên client thấy `Connect timed out` trong khi log ứng dụng không có dấu vết. Chạm `max-connections` thì Acceptor ngừng accept và connection ứ ngược về Accept Queue. TaskQueue mặc định gần như vô hạn nên không tràn mà request nằm chờ, latency phình và client thấy `Read timed out`; nếu đặt `max-queue-capacity` hữu hạn thì khi đầy Tomcat đóng kết nối ngay, không có status code.",
    k: [
      "Thứ tự: SYN Queue, Accept Queue (kernel), LimitLatch `max-connections`, TaskQueue trước Worker Pool",
      "Accept Queue tràn: kernel drop âm thầm, client `Connect timed out`, log ứng dụng sạch",
      "Chạm `max-connections`: Acceptor ngừng accept, connection dồn ngược về Accept Queue",
      "TaskQueue mặc định vô hạn: request chờ lâu, client `Read timed out`; queue hữu hạn đầy thì bị đóng kết nối",
    ],
  },
  "spring/threads": {
    a: "Thread không miễn phí, còn số core thì cố định. Mỗi platform thread chiếm khoảng 1 MB stack ở native memory ngoài heap, nên `threads.max=10000` tốn cỡ 10 GB và container dễ bị OOM-kill mà heap dump không cho thấy gì. Khi số thread vượt xa số core, OS phải context switch liên tục, CPU cache bị đập vỡ, GC phải quét stack của mọi thread, nên p99 dựng đứng thay vì giảm. Số thread hợp lý tính theo công thức Brian Goetz, số core × (1 + W/C) với W là thời gian chờ và C là thời gian tính: việc CPU-bound (W gần 0) chỉ cần xấp xỉ số core, việc I/O-bound mới đáng thêm thread, và kể cả khi đó vẫn bị chặn bởi mắt xích hẹp nhất phía sau như connection pool của database.",
    k: [
      "Mỗi thread tốn khoảng 1 MB stack ngoài heap, quá nhiều thread dẫn tới OOM-kill",
      "Thread nhiều hơn core gây context switch, vỡ CPU cache, GC quét nhiều stack, p99 tăng",
      "Công thức Goetz: số core × (1 + W/C); CPU-bound thì xấp xỉ số core",
    ],
  },
  "spring/tx": {
    a: "Transaction được mở và đóng bởi một aspect của Spring chặn method đánh dấu `@Transactional`: aspect bắt đầu transaction ngay trước khi method chạy, và ngay sau khi method kết thúc thì commit nếu không có exception, hoặc rollback nếu method ném exception ra ngoài. Mặc định chỉ **runtime exception** gây rollback; checked exception không rollback trừ khi cấu hình thêm bằng thuộc tính của `@Transactional` (như `rollbackFor`). Điểm hay sai là exception phải thực sự thoát ra khỏi method: nếu bị bắt và xử lý ngay bên trong method thì aspect không nhìn thấy nó và vẫn commit.",
    k: [
      "Aspect chặn method `@Transactional`: mở ngay trước khi method chạy, commit hoặc rollback ngay sau khi method kết thúc",
      "Mặc định chỉ rollback với runtime exception, checked exception thì vẫn commit",
      "Exception phải được ném ra khỏi method; bắt và nuốt bên trong thì transaction vẫn commit",
    ],
  },
  "spring/txdeep": {
    a: "Connection lấy từ pool lúc mở transaction được cất vào `TransactionSynchronizationManager`, bên dưới là `ThreadLocal`, tức gắn với thread đang xử lý request; mọi repository gọi trong cùng thread đều lấy lại đúng connection đó nên cả chuỗi dùng chung một transaction mà không cần truyền tham số. Connection bị giữ suốt từ lúc method `@Transactional` bắt đầu tới lúc nó kết thúc, không phải chỉ trong lúc chạy SQL. Vì vậy một lời gọi REST 3000 ms nằm giữa hai câu SQL 5 ms sẽ giam connection khoảng 3010 ms cho 10 ms việc DB thật; dịch vụ kia chậm, nhân với số request đồng thời, là pool cạn, và lỗi báo ra lại chỉ vào database (không lấy được connection) chứ không nhắc gì tới lời gọi REST. Nguyên tắc là giữ transaction ngắn nhất có thể và gọi I/O bên ngoài trước hoặc sau transaction, không gọi ở giữa.",
    k: [
      "Connection nằm trong `TransactionSynchronizationManager` (ThreadLocal), gắn với thread hiện tại",
      "Connection bị giữ suốt phạm vi method `@Transactional`, kể cả lúc không chạy SQL",
      "Gọi REST trong transaction giam connection theo thời gian của dịch vụ kia, tải cao làm cạn pool",
      "Lỗi lộ ra ở pool chứ không ở lời gọi REST; sửa bằng cách đưa I/O bên ngoài ra trước hoặc sau transaction",
    ],
  },
  "spring/pool": {
    a: "Database chỉ chạy song song được một lượng việc có hạn theo số core của nó. Khi số connection đang execute vượt mức đó, phần thừa không tăng throughput mà bắt DB trả thêm chi phí: các backend tranh nhau ít core nên context switch nhiều, tranh chấp tài nguyên chung như lock manager, buffer pool, WAL khiến mỗi query xếp hàng nội bộ lâu hơn, và bộ nhớ tăng vì mỗi connection PostgreSQL là một process riêng. Thí nghiệm của nhóm Oracle Real-World Performance cho thấy thu nhỏ pool kéo response time từ khoảng 100 ms xuống khoảng 2 ms. Vì vậy nên dùng pool nhỏ và bão hoà, để thread xếp hàng chờ connection ở phía ứng dụng; công thức khởi điểm của HikariCP là số core × 2 + effective spindle count.",
    k: [
      "Connection đang execute vượt khả năng song song của DB thì gây context switch trên máy DB",
      "Tăng tranh chấp lock manager, buffer pool, WAL và tốn bộ nhớ (mỗi connection PostgreSQL là một process)",
      "Pool nhỏ, bão hoà cho throughput tốt hơn; Oracle RWP: giảm pool, response time từ ~100 ms còn ~2 ms",
    ],
  },
  "spring/springdata": {
    a: "Khi một method của repository không có `@Query`, Spring Data phân tích chính tên method theo quy ước đặt tên: bỏ tiền tố như `find...By`, `get...By`, `count...By`, rồi đọc phần sau `By` thành điều kiện trên các property, với từ khoá như `And`, `Or`, `Between`, `LessThan`, `Like`, `OrderBy`; ví dụ `findAccountsByName` thành `WHERE name = ?`. Việc dịch diễn ra lúc khởi động, nên tên sai quy tắc hoặc property không tồn tại làm application context không nạp được. Giới hạn nằm ở truy vấn phức tạp: tên method thành dài và khó đọc, đổi tên khi refactor có thể vô tình đổi hành vi, phải học thêm một bộ quy ước riêng, và ứng dụng khởi động chậm hơn vì phải dịch tên. Với truy vấn như vậy nên viết tường minh bằng `@Query`, kèm `@Modifying` nếu truy vấn thay đổi dữ liệu.",
    k: [
      "Phân tích tên method: bỏ tiền tố `find...By`, phần sau `By` thành điều kiện với các từ khoá `And`, `Or`, `Between`",
      "Dịch lúc khởi động; tên sai quy ước làm ứng dụng không khởi động được",
      "Truy vấn phức tạp cho tên dài khó đọc, refactor tên dễ đổi hành vi; khi đó dùng `@Query`",
    ],
  },
  "spring/orm": {
    a: "Năm điểm lệch (paradigm mismatch) là granularity, inheritance, identity, association và data navigation. Về **granularity**, Java có nhiều mức kiểu và tách được kiểu nhỏ như `Address` thành class riêng, còn SQL chỉ có bảng và các kiểu cột dựng sẵn; về **inheritance**, Java có superclass, subclass và đa hình, còn SQL không có kế thừa bảng và một foreign key chỉ trỏ tới đúng một bảng. Về **identity**, Java có hai khái niệm giống nhau là `==` và `equals()`, còn database nhận diện một dòng bằng primary key; về **association**, object nối nhau bằng tham chiếu có hướng, muốn hai chiều phải khai báo hai lần, còn bảng nối bằng foreign key không có hướng. Về **data navigation**, trong Java đi dọc đồ thị object từ instance này sang instance khác, còn truy cập SQL hiệu quả đòi biết trước cần phần nào để join, nếu nạp dần từng phần sẽ sinh n+1 selects.",
    k: [
      "Năm điểm lệch: granularity, inheritance, identity, association, data navigation",
      "Identity: `==` và `equals()` trong Java so với primary key trong database",
      "Association: tham chiếu có hướng trong Java so với foreign key trong bảng",
      "Data navigation: đi dọc đồ thị object so với join; nạp dần gây n+1 selects",
    ],
  },
  "spring/mapping": {
    a: "`TABLE_PER_CLASS` (mỗi concrete class một bảng) giữ truy vấn một subclass đơn giản, nhưng cột của superclass bị lặp ở mọi bảng và truy vấn hay association đa hình phải dựa vào `UNION` trên các bảng. `SINGLE_TABLE` (cả cây vào một bảng, phân biệt bằng cột discriminator) nhanh và đơn giản nhất cho cả truy vấn đa hình lẫn không đa hình vì không cần join hay union, nhưng cột của subclass buộc phải cho phép null nên mất constraint `NOT NULL`, và schema phi chuẩn hoá. `JOINED` (mỗi class một bảng, primary key của bảng con đồng thời là foreign key tới bảng cha) cho schema chuẩn hoá, khai báo ràng buộc toàn vẹn dễ, nhưng đọc dữ liệu phải join và hiệu năng có thể không chấp nhận được với cây phân cấp phức tạp. Lời khuyên là mặc định chỉ chọn `SINGLE_TABLE` cho bài toán đơn giản, còn khi cần `NOT NULL` và chuẩn hoá thì cân nhắc `JOINED`.",
    k: [
      "`TABLE_PER_CLASS`: lặp cột superclass ở mọi bảng, truy vấn và association đa hình phải `UNION`",
      "`SINGLE_TABLE`: truy vấn nhanh nhất, không join; đổi lại cột subclass phải nullable, mất `NOT NULL`",
      "`JOINED`: schema chuẩn hoá, ràng buộc toàn vẹn đầy đủ; đổi lại phải join, chậm với cây phức tạp",
    ],
  },
  "spring/assoc": {
    a: "Phía ánh xạ cột foreign key là phía sở hữu: trong quan hệ một-nhiều hai chiều đó luôn là phía `@ManyToOne` (ví dụ `Bid#item` ánh xạ cột `ITEM_ID`), vì `@ManyToOne` không có thuộc tính `mappedBy`. Phía `@OneToMany` khai báo `mappedBy` chỉ là phía đọc: Hibernate dùng nó để nạp collection theo foreign key đã ánh xạ ở phía kia và bỏ qua nội dung của nó khi đồng bộ xuống database. Nếu quên điều đó và chỉ thêm phần tử vào collection mà không đặt tham chiếu ở phía `@ManyToOne`, sẽ không có câu SQL nào ghi foreign key: liên kết không được lưu dù code chạy không báo lỗi. Vì vậy phải đặt cả hai phía trong bộ nhớ, thường qua một method tiện ích như `addBid()`, và nhớ rằng giá trị ghi xuống cột foreign key được lấy từ phía `@ManyToOne`.",
    k: [
      "Phía `@ManyToOne` (ánh xạ cột foreign key) là phía sở hữu; phía `@OneToMany` có `mappedBy` chỉ để đọc",
      "Hibernate bỏ qua collection phía `mappedBy` khi đồng bộ xuống database",
      "Chỉ thêm vào collection mà không đặt tham chiếu phía `@ManyToOne` thì foreign key không được ghi, không báo lỗi",
      "Phải đặt cả hai phía trong bộ nhớ, ví dụ qua method `addBid()`",
    ],
  },
  "spring/pc": {
    a: "Một instance entity có bốn trạng thái: **transient** (vừa tạo bằng `new`, chưa gắn với persistence context), **persistent** (đang được persistence context quản lý, sau `persist()`, `find()` hoặc một truy vấn), **removed** (đã gọi `remove()`, sẽ bị xoá khi kết thúc đơn vị công việc) và **detached** (persistence context đã đóng, thay đổi không còn được theo dõi cho tới khi `merge()`). Dirty checking chỉ áp dụng cho instance persistent và chạy lúc flush: Hibernate so từng instance với snapshot chụp khi nạp, khác thì sinh `UPDATE`. Mặc định flush xảy ra khi transaction commit, trước khi thực thi một truy vấn (không tính `find()`), và khi gọi `flush()` tường minh. Vì thế không cần gọi lệnh lưu nào cho entity đang persistent, nhưng snapshot tốn bộ nhớ và việc so sánh tốn thời gian khi persistence context lớn.",
    k: [
      "Bốn trạng thái: transient, persistent, removed, detached",
      "Dirty checking so instance persistent với snapshot lúc nạp, khác thì sinh `UPDATE`",
      "Chạy khi flush: lúc commit, trước khi thực thi truy vấn, hoặc khi gọi `flush()`",
      "Instance detached không còn được theo dõi, phải `merge()` mới lưu được thay đổi",
    ],
  },
  "spring/jpatx": {
    a: "Optimistic lock phát hiện xung đột bằng số phiên bản: entity có property đánh dấu `@Version`, Hibernate tăng số này mỗi khi instance dirty lúc flush và thêm điều kiện phiên bản vào câu lệnh, ví dụ `update ITEM set NAME = ?, VERSION = 1 where ID = ? and VERSION = 0`. Nếu transaction khác đã commit trước, không còn dòng nào khớp, JDBC trả về 0 dòng được cập nhật và Hibernate ném `OptimisticLockException`, tức lần commit đầu tiên thắng. Cách này hợp khi sửa đổi đồng thời hiếm và chấp nhận phát hiện xung đột muộn, lúc flush hoặc commit. Pessimistic lock (`PESSIMISTIC_READ`, `PESSIMISTIC_WRITE`, Hibernate thêm `FOR UPDATE` hoặc `FOR SHARE` khi nạp) cần khi phải chắc chắn ngay từ lúc truy vấn rằng dữ liệu vừa đọc không bị transaction khác sửa cho tới khi commit; khoá chỉ giữ trong một database transaction.",
    k: [
      "Cột phiên bản `@Version`: `UPDATE` kèm điều kiện `VERSION` cũ, 0 dòng bị ảnh hưởng thì ném `OptimisticLockException`",
      "Lần commit đầu tiên thắng; xung đột chỉ lộ ra lúc flush hoặc commit",
      "Optimistic hợp khi sửa đổi đồng thời hiếm; pessimistic khi cần bảo đảm ngay lúc đọc rằng dữ liệu không bị sửa",
      "Pessimistic lock khoá dòng bằng `FOR UPDATE` hoặc `FOR SHARE`, chỉ giữ trong một database transaction",
    ],
  },
  "spring/fetch": {
    a: "N+1 sinh ra từ lazy loading: một `SELECT` nạp danh sách n entity, rồi mỗi lần chạm vào association hay collection lazy của từng entity lại phát thêm một `SELECT`, thành n+1 câu. Batch fetching (`@BatchSize`) nạp trước một lô proxy hoặc collection bằng một câu `IN (...)`, giảm số câu theo cỡ lô nhưng phải đoán cỡ lô và có thể nạp thừa dữ liệu, tốn bộ nhớ. Subselect (`@Fetch` với `SUBSELECT`) nạp mọi collection bằng một câu thứ hai nhúng lại truy vấn gốc, nhưng chỉ có tác dụng trong cùng persistence context đã chạy truy vấn đó. Eager fetch bằng `JOIN`, tốt nhất là động theo use case với `join fetch` hoặc entity graph, gom về một câu, nhưng join nhiều collection cùng lúc sẽ ra tích Descartes với result set phình to.",
    k: [
      "Nguồn gốc: lazy loading, 1 câu nạp danh sách cộng n câu nạp association của từng phần tử",
      "Batch fetching: nạp theo lô bằng `IN`, giảm số câu nhưng phải đoán cỡ lô, có thể nạp thừa",
      "Subselect: một câu thứ hai cho mọi collection, chỉ hiệu lực trong cùng persistence context",
      "`join fetch` hoặc eager JOIN: một câu duy nhất nhưng nhiều collection thì ra tích Descartes",
    ],
  },
  "spring/jpaother": {
    a: "JPA đáng dùng khi ứng dụng có domain model với logic nghiệp vụ không tầm thường; nó không còn là lựa chọn đúng khi domain model không mang lại gì. Đó là ứng dụng đơn giản chỉ cần `ResultSet` của JDBC, việc sửa đổi tập dữ liệu lớn nên chạy sát dữ liệu (stored procedure), và báo cáo dạng bảng viết bằng SQL thuần; ORM chỉ nhằm gánh khoảng 95% công việc persistence chứ không phải viên đạn bạc. Khi độ phức tạp của ORM là gánh nặng thì Spring Data JDBC đơn giản hơn: SQL thuần, không cache, không lazy loading, không dirty tracking nên phải lưu entity tường minh. Khi dữ liệu không phải quan hệ thì dùng module khác như Spring Data MongoDB. Riêng nhu cầu truy vấn type safe, gọn hơn Criteria API thì chưa cần bỏ JPA: Querydsl giải quyết ngay trên JPA.",
    k: [
      "Không hợp khi ứng dụng đơn giản, xử lý dữ liệu hàng loạt sát database hoặc báo cáo bằng SQL thuần",
      "Muốn bỏ độ phức tạp của ORM: Spring Data JDBC (SQL thuần, không cache, không lazy loading)",
      "Dữ liệu phi quan hệ thì dùng kho NoSQL với module riêng như Spring Data MongoDB",
      "Chỉ cần truy vấn type safe thì vẫn ở lại JPA và dùng Querydsl",
    ],
  },
  "spring/secbase": {
    a: "Request ẩn danh đi qua các filter xác thực mà không bị chặn, vì không có credential nào để kiểm; `AnonymousAuthenticationFilter` gắn cho nó một authentication ẩn danh, và filter cuối chuỗi là `AuthorizationFilter` mới từ chối vì quy tắc mặc định đòi mọi request phải được xác thực. `ExceptionTranslationFilter` đứng ngay trước đó bắt lỗi từ chối và gọi entry point: trả `401` kèm `WWW-Authenticate: Basic`, hoặc chuyển hướng `302` tới `/login` khi request đòi HTML. `/actuator/health` vẫn mở vì khi có actuator và chưa khai báo `SecurityFilterChain` riêng, Spring Boot dùng chain của `ManagementWebSecurityAutoConfiguration`, trong đó endpoint health được `permitAll` còn mọi thứ khác đòi xác thực. Khi tự khai báo một bean `SecurityFilterChain`, chain mặc định lùi lại hoàn toàn và health chỉ còn mở nếu tự cho phép.",
    k: [
      "`AuthorizationFilter` ở cuối chuỗi từ chối request ẩn danh vì mặc định mọi request phải được xác thực",
      "`ExceptionTranslationFilter` chuyển lỗi từ chối thành 401 (hoặc 302 về `/login` cho trình duyệt)",
      "Có actuator thì Boot dùng chain mặc định `permitAll` cho endpoint health",
      "Tự khai báo `SecurityFilterChain` thì chain mặc định lùi lại, phải tự mở health",
    ],
  },
  "spring/users": {
    a: "`DelegatingPasswordEncoder` không tự băm mà giữ một map các `PasswordEncoder` theo key, và mỗi hash được lưu kèm prefix trong ngoặc nhọn nêu thuật toán đã tạo ra nó, ví dụ `{bcrypt}...` hay `{noop}...`. Khi đối chiếu mật khẩu, nó đọc prefix của hash đã lưu rồi ủy quyền cho đúng encoder tương ứng, nên hash cũ vẫn kiểm được bằng thuật toán cũ. Khi băm mật khẩu mới, nó dùng encoder mặc định, là key truyền ở tham số đầu tiên của constructor. Nhờ vậy chỉ cần đổi encoder mặc định là user mới và mật khẩu mới dùng thuật toán mới, còn credential hiện hữu tiếp tục đăng nhập được mà không phải đặt lại. `PasswordEncoderFactories.createDelegatingPasswordEncoder()` tạo sẵn một instance như vậy với bcrypt làm mặc định.",
    k: [
      "Hash lưu kèm prefix nêu thuật toán, ví dụ `{bcrypt}`, `{noop}`",
      "Khi đối chiếu, chọn encoder theo prefix của hash đã lưu nên hash cũ vẫn hợp lệ",
      "Mật khẩu mới được băm bằng encoder mặc định; đổi mặc định là đổi thuật toán cho hash mới",
    ],
  },
  "spring/authn": {
    a: "Authentication filter chặn request, lấy credential và giao một object `Authentication` cho `AuthenticationManager`. Manager không tự kiểm mà ủy quyền cho các `AuthenticationProvider`: provider nào có `supports()` trả `true` cho kiểu `Authentication` đó thì được gọi `authenticate()`, nơi chứa logic xác thực (hiện thực mặc định dùng `UserDetailsService` để tìm user và `PasswordEncoder` để kiểm mật khẩu). Provider trả về một `Authentication` đã xác thực đầy đủ, ném `AuthenticationException` nếu thất bại, hoặc trả `null` nếu không xử lý được request này. Khi thành công, filter lưu `Authentication` vào `SecurityContext`, do `SecurityContextHolder` quản lý, mặc định theo `MODE_THREADLOCAL` nên gắn với thread của request; từ đó authorization filter và controller đọc lại thông tin user cho tới hết request.",
    k: [
      "Filter giao `Authentication` cho `AuthenticationManager`, manager ủy quyền cho `AuthenticationProvider` phù hợp (`supports()`)",
      "Provider chứa logic xác thực, thường dùng `UserDetailsService` và `PasswordEncoder`",
      "Xác thực thành công thì `Authentication` được lưu vào `SecurityContext` cho phần còn lại của request",
      "`SecurityContextHolder` mặc định dùng `MODE_THREADLOCAL`, mỗi thread một context",
    ],
  },
  "spring/authz": {
    a: "Các quy tắc được xét theo đúng thứ tự khai báo và quy tắc đầu tiên khớp với request sẽ quyết định, các quy tắc sau không được xét nữa. Vì vậy phải viết từ cụ thể tới tổng quát: các `requestMatchers()` cho path và HTTP method cụ thể đứng trước, `anyRequest()` đứng cuối với nghĩa là mọi request còn lại; `anyRequest()` không thể được gọi trước một `requestMatchers()` cụ thể hơn. Đặt một matcher rộng lên trước sẽ che mất quy tắc hẹp phía sau, khiến endpoint cần bảo vệ bị mở hoặc ngược lại. Ngoài ra authentication luôn chạy trước authorization: request tới endpoint `permitAll()` mà mang credential sai vẫn nhận `401`, vì nó bị từ chối ở bước xác thực trước khi tới authorization filter.",
    k: [
      "Quy tắc xét theo thứ tự khai báo, quy tắc khớp đầu tiên quyết định",
      "Viết từ cụ thể tới tổng quát; `anyRequest()` phải đứng cuối",
      "Authentication chạy trước authorization: credential sai vẫn 401 dù endpoint `permitAll()`",
    ],
  },
  "spring/csrf": {
    a: "CSRF khai thác việc trình duyệt tự động gửi kèm thông tin phiên đăng nhập (cookie session) trong mọi request tới ứng dụng, kể cả request do một trang lạ phát ra; vì user đã đăng nhập nên server tin hành động đó đến từ user. Spring Security chống bằng CSRF token: ứng dụng sinh một token duy nhất khi phục vụ trang qua GET và chỉ chấp nhận các request thay đổi dữ liệu (POST, PUT, DELETE) mang đúng token đó, thứ mà trang lạ không có. CORS thì không phải cơ chế bảo vệ server: nó là quy tắc của trình duyệt, và cấu hình CORS chỉ nới lỏng việc trình duyệt cấm lời gọi cross-origin. Với request đơn giản không có preflight, trình duyệt vẫn gửi request và endpoint vẫn được thực thi, trình duyệt chỉ không cho trang đọc response; client không phải trình duyệt như curl thì hoàn toàn không bị CORS ràng buộc.",
    k: [
      "Trình duyệt tự gửi kèm cookie phiên đăng nhập nên request giả mạo từ trang lạ vẫn được server tin",
      "Chống CSRF bằng token riêng mà request thay đổi dữ liệu phải mang theo",
      "CORS do trình duyệt thực thi và chỉ nới lỏng lệnh cấm cross-origin, không phải hạn chế phía server",
      "Request đơn giản vẫn tới và chạy trên server, trình duyệt chỉ chặn việc đọc response",
    ],
  },
  "spring/method": {
    a: "`@PreAuthorize` chạy nhờ AOP: `@EnableMethodSecurity` bật một aspect của Spring, aspect này chặn lời gọi tới method được bảo vệ thông qua proxy bọc ngoài bean, đánh giá quy tắc authorization trước khi method chạy và ném `AccessDeniedException` nếu không thỏa, khi đó method không được gọi. Method security không bật mặc định, thiếu `@EnableMethodSecurity` thì `@PreAuthorize` cũng không có tác dụng. Khi một method trong cùng class gọi method có `@PreAuthorize` qua `this`, lời gọi đi thẳng vào bean thật mà không qua proxy, nên aspect không có cơ hội chặn: quy tắc bị bỏ qua, không exception, không cảnh báo. Lời gọi phải đến từ bean khác, qua tham chiếu được inject, thì quy tắc mới được áp dụng.",
    k: [
      "Aspect (AOP proxy) do `@EnableMethodSecurity` bật, chặn lời gọi và kiểm quy tắc trước khi method chạy",
      "Không thỏa quy tắc thì ném `AccessDeniedException`, method không được thực thi",
      "Gọi nội bộ qua `this` không đi qua proxy nên quy tắc bị bỏ qua, không có lỗi nào báo",
    ],
  },
  "spring/oauth": {
    a: "User giữ credential của mình và chỉ nhập nó trên trang đăng nhập của authorization server, không đưa cho client. Sau khi đăng nhập đúng, authorization server chuyển hướng về client kèm một **authorization code**; client gửi code đó cùng credential của chính client để đổi lấy access token, rồi dùng access token gọi resource server. Code đi qua redirect trên trình duyệt nên có thể bị chặn bắt, vì thế tự nó chưa đủ để lấy token. PKCE bổ sung: client sinh một `verifier` ngẫu nhiên, gửi `challenge` là hash của verifier ở bước đăng nhập và gửi verifier ở bước đổi token; authorization server chỉ cấp token khi hai giá trị khớp. Nhờ đó kẻ chặn được authorization code, kể cả khi có credential của client, vẫn không lấy được token vì verifier chưa từng đi qua đường truyền và không suy ngược được từ challenge.",
    k: [
      "User nhập credential ở authorization server; client chỉ nhận authorization code qua redirect",
      "Client đổi code (kèm credential của client) lấy access token rồi gọi resource server",
      "PKCE: gửi `challenge` là hash của verifier lúc đăng nhập, gửi `verifier` lúc đổi token",
      "PKCE chặn việc dùng authorization code bị chặn bắt hoặc credential client bị đánh cắp để lấy token",
    ],
  },
  "spring/oauthimpl": {
    a: "JWT là non-opaque token: nó tự mang dữ liệu về user và client trong body, kèm một chữ ký do authorization server tạo bằng private key của một cặp khoá bất đối xứng. Resource server được cấu hình public key set URI (`jwks_uri`, đặt qua `jwkSetUri()`), tải tập public key từ endpoint đó rồi tự kiểm chữ ký của từng token ngay tại chỗ; chữ ký hợp lệ chứng minh token do đúng authorization server cấp và nội dung không bị sửa. Vì thế nó không phải hỏi authorization server cho mỗi request, chỉ cần lấy public key. Đổi lại, token đã cấp vẫn hợp lệ cho tới khi hết hạn; muốn thu hồi sớm hoặc dùng opaque token thì phải dùng introspection, tức gọi authorization server để kiểm token.",
    k: [
      "JWT tự chứa dữ liệu và chữ ký tạo bằng private key của authorization server",
      "Resource server lấy public key từ `jwks_uri` rồi tự kiểm chữ ký tại chỗ",
      "Không gọi authorization server cho từng request; đổi lại muốn thu hồi sớm phải dùng introspection",
    ],
  },
  "spring/sectest": {
    a: "Cần cả hai, mỗi loại cho một mục đích. Giả lập user bằng `@WithMockUser`, `@WithUserDetails` hoặc một `SecurityContext` tự dựng bỏ qua toàn bộ tiến trình authentication và đặt thẳng user vào security context; cách này hợp để phủ rất nhiều quy tắc authorization ở endpoint và method, nhưng không phát hiện được lỗi ở logic xác thực: ví dụ `AuthenticationProvider` tùy chỉnh chỉ chấp nhận `john` vẫn cho test với user `mary` chạy qua. Test đi qua luồng thật, trong đó test đóng vai client gửi credential (như `httpBasic()` với `MockMvc`), mới kiểm được filter, `AuthenticationProvider`, `UserDetailsService` và mã `401` khi credential sai; đổi lại tốn thời gian chạy hơn và không nên lặp lại cho từng quy tắc authorization. Cách phối hợp là viết ít test authentication riêng, còn lại dùng mock user cho authorization.",
    k: [
      "Mock user (`@WithMockUser`, `@WithUserDetails`) bỏ qua authentication, chỉ kiểm authorization và phần sau đó",
      "Mock user không bắt được lỗi ở logic xác thực như `AuthenticationProvider` tùy chỉnh",
      "Test qua luồng thật gửi credential như client, kiểm được authentication nhưng chỉ cần số ít",
    ],
  },
  "spring/reactive": {
    a: "Trong ứng dụng reactive một request có thể được xử lý trên nhiều thread, nên `SecurityContext` không thể nằm trong `ThreadLocal` như ở ứng dụng servlet. Thay vào đó nó đi theo chính chuỗi reactive: sau khi `ReactiveAuthenticationManager` xác thực thành công, filter lưu `Authentication` vào `SecurityContext` gắn với pipeline của request đó (context của Reactor), không gắn với thread. Code lấy nó ra qua `ReactiveSecurityContextHolder.getContext()`, trả về một `Mono<SecurityContext>` để nối tiếp trong chuỗi bằng `map`, hoặc để framework inject `Mono<Authentication>` vào tham số của method controller. Vì vậy `SecurityContextHolder.getContext()` kiểu servlet không dùng được ở đây, và code muốn đọc context phải nằm trong cùng chuỗi reactive của request.",
    k: [
      "Một request chạy trên nhiều thread nên không dùng được `ThreadLocal`",
      "Context gắn với chuỗi reactive của request, đọc qua `ReactiveSecurityContextHolder.getContext()` trả `Mono<SecurityContext>`",
      "Có thể để framework inject `Mono<Authentication>` vào tham số method controller",
    ],
  },
  "spring/test": {
    a: "Unit test không dựng Spring context nào: object cần kiểm thử được tạo trực tiếp và mọi dependency được thay bằng mock (như `@Mock` của Mockito), nên chỉ kiểm một đoạn logic cô lập và chạy nhanh. Integration test của Spring (`@SpringBootTest`) để Spring tạo các bean và cấu hình toàn bộ application context như khi chạy ứng dụng, object được lấy bằng `@Autowired`; phần nào không muốn kiểm thì thay bằng `@MockBean`, tức một mock được đưa vào context, còn database thật nên thay bằng database in-memory như H2. Slice test nằm giữa hai loại này: chỉ dựng một lát của context, ví dụ `@WebMvcTest` chỉ nạp tầng web (controller, advice, filter) và `@DataJpaTest` chỉ nạp entity cùng repository, nên nhanh hơn `@SpringBootTest` nhưng các bean ngoài lát đó phải tự mock.",
    k: [
      "Unit test: không có Spring context, dependency đều là mock",
      "Integration test `@SpringBootTest`: dựng toàn bộ context, thay phần không cần bằng `@MockBean`",
      "Slice test: chỉ dựng một lát context, ví dụ `@WebMvcTest` cho tầng web, `@DataJpaTest` cho tầng JPA",
    ],
  },
  "spring/container": {
    a: "JVM tự đặt nhiều tham số lúc khởi động theo CPU và bộ nhớ mà nó quan sát được, và trong container đó chính là các limit của container. Memory limit áp cho toàn bộ tiến trình chứ không riêng heap, nên phải đặt heap tối đa theo phần trăm của limit và chừa chỗ cho phần ngoài heap (metaspace, code cache, bộ nhớ của GC, stack của thread): thường `-XX:MaxRAMPercentage` khoảng 60–75% thay cho mặc định 25%, hoặc `-Xmx` tường minh, sau khi đã đo phần ngoài heap bằng Native Memory Tracking. Đặt heap sát limit (85–90%) thì thay vì `OutOfMemoryError` do JVM ném, cả tiến trình bị kernel giết với exit 137 (`OOMKilled`), không log, không heap dump. Ngoài ra nên cho container ít nhất 2 CPU và 2 GB bộ nhớ, hoặc chỉ định GC tường minh, vì dưới ngưỡng server-class JVM tự chọn Serial GC.",
    k: [
      "Memory limit tính cả tiến trình: heap cộng phần ngoài heap (metaspace, code cache, GC, thread stack)",
      "Đặt heap theo phần trăm limit, `-XX:MaxRAMPercentage` khoảng 60–75% (mặc định 25%) hoặc `-Xmx`",
      "Heap sát limit thì bị kernel giết với exit 137 (`OOMKilled`), khác `OutOfMemoryError`",
      "Ít nhất 2 CPU và 2 GB hoặc chỉ định GC tường minh để tránh rơi về Serial GC",
    ],
  },
  "spring/observe": {
    a: "Ba metric nên theo dõi là: `tomcat_threads_busy_threads` so với trần `threads.max` (`tomcat_threads_config_max`), tiệm cận trần kéo dài là worker pool sắp bão hoà; `hikaricp.connections.pending`, số thread đang xếp hàng chờ mượn connection, thường xuyên lớn hơn 0 là pool đã thành điểm nghẽn (đi kèm đuôi dài của `hikaricp.connections.acquire`); và p99 của `http_server_requests_seconds`, khi p99 tách xa p50 nghĩa là đã có hàng đợi ở đâu đó. Chúng báo sớm vì đo độ bão hoà và hàng chờ, xuất hiện trước khi lỗi lộ ra như `hikaricp.connections.timeout` lớn hơn 0 hay client timeout; latency trung bình thì hay che mất vấn đề. Các metric này được Micrometer xuất sẵn (Tomcat cần `server.tomcat.mbeanregistry.enabled: true`) và thu về Prometheus qua endpoint actuator.",
    k: [
      "`tomcat_threads_busy_threads` tiệm cận `threads.max` kéo dài: worker pool sắp bão hoà",
      "`hikaricp.connections.pending` thường xuyên > 0: thread đang xếp hàng chờ connection",
      "p99 của `http_server_requests_seconds` tách xa p50: đã có hàng đợi; không nhìn trung bình",
    ],
  },
  "spring/project": {
    a: "Ranh giới module trong FlashSale đi theo trách nhiệm nghiệp vụ và quyền sở hữu dữ liệu, không theo tầng kỹ thuật: năm module `catalog`, `inventory`, `order`, `payment`, `notification` cộng `shared`, mỗi module sở hữu bảng của riêng nó và cấm đọc bảng của module khác. Mỗi module chỉ lộ một API public nhỏ ở package gốc, mọi thứ trong `internal` là riêng tư. Phụ thuộc phải một chiều và không vòng: chỉ `order` được gọi trực tiếp `catalog`, `inventory`, `payment`; các module còn lại chỉ nói chuyện qua event đặt trong `shared.events`, nhờ vậy `inventory` và `notification` nghe được event của `order` mà không phụ thuộc ngược vào nó. Các quy tắc này được ép bằng test (`ApplicationModules.verify()` của Spring Modulith và ArchUnit), và cũng là ranh giới để sau này tách `order`, `payment` thành service riêng.",
    k: [
      "Tách theo trách nhiệm nghiệp vụ; mỗi module sở hữu bảng riêng, không đọc bảng của module khác",
      "API public ở package gốc, phần còn lại nằm trong `internal`",
      "Phụ thuộc một chiều, không vòng: chỉ `order` gọi trực tiếp, còn lại giao tiếp qua event trong `shared.events`",
      "Ranh giới được kiểm bằng `ApplicationModules.verify()` và ArchUnit",
    ],
  },
};
