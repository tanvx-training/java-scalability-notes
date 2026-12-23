// Đáp án mẫu cho câu tự kiểm — track Đọc Java Persistence with Spring Data and Hibernate (jpa).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "jp-w1-1": {
    a: "SQL đóng vai trò **DDL** (data definition language) để tạo, sửa và xóa các đối tượng như table và constraint trong catalog của DBMS; **DML** (data manipulation language) để thao tác dữ liệu bằng insert, update và delete; **DQL** (data query language) để truy xuất dữ liệu với restriction, projection và tích Descartes; và **DCL** (data control language) để cấp và thu hồi quyền truy cập cơ sở dữ liệu. Không phải ứng dụng Java nào cũng nên thiết kế theo domain model: với ứng dụng đơn giản, việc gọi stored procedure sẵn có, các thủ tục sửa đổi tập dữ liệu lớn ngay sát dữ liệu, hay chức năng báo cáo bằng SQL thuần hiển thị thẳng lên màn hình thì nên làm việc trực tiếp với `ResultSet` của JDBC (và `RowSet` cho CRUD), vì SQL và JDBC vốn hợp với dữ liệu dạng bảng.",
    k: [
      "DDL định nghĩa schema (table, constraint); DML là insert, update, delete",
      "DQL truy xuất dữ liệu; DCL cấp và thu hồi quyền truy cập",
      "Ứng dụng đơn giản, báo cáo bằng SQL thuần, sửa dữ liệu hàng loạt nên dùng thẳng `ResultSet`/JDBC thay vì domain model",
    ],
  },
  "jp-w1-2": {
    a: "Năm vấn đề là **granularity**, **inheritance**, **identity**, **association** và **data navigation**. Về sự giống nhau, Java có hai khái niệm: instance identity (cùng vị trí bộ nhớ, kiểm tra bằng `a == b`) và instance equality (bằng nhau theo giá trị, do hiện thực `equals()` quyết định); còn SQL database có database identity, tức so sánh giá trị primary key của dòng. Cả `==` lẫn `equals()` đều không phải lúc nào cũng tương đương với so sánh primary key, vì nhiều instance Java không đồng nhất có thể cùng lúc biểu diễn một dòng (chẳng hạn ở các luồng chạy đồng thời), và việc hiện thực `equals()` cho đúng trên một persistent class có những khó khăn tinh vi; ba khái niệm chỉ phối hợp được với nhau khi có thêm trợ giúp.",
    k: [
      "Năm vấn đề: granularity, inheritance, identity, association, data navigation",
      "Instance identity là `==`; instance equality là `equals()`; database identity là so sánh giá trị primary key",
      "Nhiều instance không đồng nhất có thể cùng biểu diễn một dòng, nên `==`/`equals()` không luôn khớp với so sánh primary key",
    ],
  },
  "jp-w1-3": {
    a: "Lệnh `INSERT` được thực thi lúc commit transaction, không phải lúc gọi `persist()`. `persist()` chỉ đưa instance transient vào persistence context và làm nó thành persistent: Hibernate biết cần lưu dữ liệu đó nhưng không nhất thiết gọi tới cơ sở dữ liệu ngay; khi commit, Hibernate tự kiểm tra persistence context rồi mới thực thi câu `INSERT` cần thiết. File cấu hình chuẩn của một persistence unit là `persistence.xml`, nằm trên classpath tại `META-INF/persistence.xml` (trong dự án Maven là `src/main/resources/META-INF/persistence.xml`).",
    k: [
      "`INSERT` chạy lúc commit transaction, không phải ngay khi gọi `persist()`",
      "`persist()` chỉ đưa instance vào persistence context, làm nó thành persistent",
      "File cấu hình là `META-INF/persistence.xml` trên classpath",
    ],
  },
  "jp-w1-4": {
    a: "Chỉ cần gọi `entityManagerFactory.unwrap(SessionFactory.class)`: từ JPA 2.0, `EntityManagerFactory` và `EntityManager` đều khai báo `unwrap()` để lấy object của hiện thực bên dưới (`SessionFactory`, `Session`), nên không phải viết lại ứng dụng bằng API native khi cần một tính năng riêng của Hibernate. Cách đòi hỏi ít mã nhất là Spring Data JPA, vì phần cấu hình gánh phần lớn công việc và repository chỉ cần khai báo interface. Đánh đổi là overhead đáng kể: thời gian insert của nó khoảng 2 lần Hibernate/JPA ở 1.000 bản ghi và khoảng 3,5 lần ở 50.000 bản ghi; update và delete còn lâu hơn insert, select tăng mạnh theo số dòng, trong khi Hibernate và JPA gần như ngang nhau.",
    k: [
      "Gọi `unwrap(SessionFactory.class)` trên `EntityManagerFactory` (tương tự lấy `Session` từ `EntityManager`)",
      "Spring Data JPA cần ít mã nhất: chỉ khai báo repository interface, cấu hình lo phần còn lại",
      "Đánh đổi là hiệu năng: insert chậm khoảng 2 lần ở 1.000 bản ghi, khoảng 3,5 lần ở 50.000 bản ghi",
    ],
  },
  "jp-w2-1": {
    a: "Phải làm đủ hai hành động: thêm `Bid` vào collection `bids` của `Item` (`bids.add(bid)`) và gán `Item` cho `Bid` (`bid.setItem(this)`), vì JPA không quản lý các persistent association và Hibernate không thay đổi ngữ nghĩa Java thông thường; bỏ sót một bước là để lại trạng thái không nhất quán. Sách khuyên gom hai bước vào một phương thức tiện ích như `addBid()`, kèm kiểm tra `bid` khác `null` và chưa thuộc `Item` nào. Domain model không nên gọi cơ sở dữ liệu, dù trực tiếp hay qua một tầng trừu tượng trung gian, vì đó là **rò rỉ mối quan tâm**: phần mã quan trọng này không nên phụ thuộc vào những API trực giao với nó. Nhờ vậy các class tái sử dụng được gần như ở bất cứ đâu và viết unit test được mà không cần container hay mock các service phụ thuộc.",
    k: [
      "Hai bước: thêm `Bid` vào `Item#bids` và gán `item` cho `Bid`, nên gom trong `addBid()`",
      "JPA không quản lý association; bỏ sót một phía là trạng thái không nhất quán",
      "Domain model không phụ thuộc API persistence để tái sử dụng được mọi nơi và unit test không cần container hay mock",
    ],
  },
  "jp-w2-2": {
    a: "Khi dùng phương thức truy cập thì gắn constraint lên **getter**, không gắn lên setter, vì annotation kiểm định trên setter không được hỗ trợ; còn nếu gắn lên field thì engine kiểm định truy cập thẳng field. Gắn trên getter còn khiến constraint thành một phần API của class và xuất hiện trong Javadoc. Metamodel API động tra thuộc tính theo tên bằng chuỗi (như `getSingularAttribute` với chuỗi tên property), nên không an toàn về kiểu: đổi tên property mà quên sửa chuỗi thì mã vẫn biên dịch được và chỉ hỏng lúc chạy, vì chuỗi không nằm trong thao tác refactor của IDE. Static metamodel dùng class được sinh tự động như `Item_`, liệt kê mọi thuộc tính của entity (ví dụ `Item_.name`), nên an toàn khi refactor và phát hiện sai khớp ngay lúc biên dịch.",
    k: [
      "Gắn lên field hoặc getter; annotation kiểm định trên setter không được hỗ trợ",
      "Metamodel động tra thuộc tính bằng chuỗi, sai tên chỉ lộ ra lúc chạy",
      "Static metamodel (class sinh tự động `Item_`) phát hiện sai khớp ngay lúc biên dịch",
    ],
  },
  "jp-w2-3": {
    a: "Lỗi xuất hiện khi application context được nạp, tức lúc ứng dụng khởi động: không phải lúc biên dịch, và cũng không đợi tới khi phương thức được gọi, vì tên phương thức phải theo đúng quy tắc để Spring Data JPA chuyển nó thành truy vấn. Một kết quả kiểu `Stream` lấy từ repository phải được đóng vì nó giữ kết nối bên dưới tới cơ sở dữ liệu cho tới khi bị đóng; cách làm là đưa stream vào làm tài nguyên của khối try-with-resources để nó tự đóng, hoặc gọi tường minh `close()`.",
    k: [
      "Lỗi tên query method lộ ra khi application context được nạp, không phải lúc biên dịch",
      "Stream chưa đóng sẽ giữ kết nối bên dưới tới cơ sở dữ liệu",
      "Đóng bằng try-with-resources hoặc gọi `close()` tường minh",
    ],
  },
  "jp-w2-4": {
    a: "Query method sinh từ tên mà sai (property không khớp entity) thì báo lỗi ngay khi application context được nạp; còn truy vấn viết sai trong `@Query` chỉ lộ ra lúc chạy, khi phương thức đó được thực thi, nên `@Query` linh hoạt hơn nhưng kém an toàn hơn. Với Query by Example, `ExampleMatcher` chỉ tự bỏ qua các property mang giá trị `null`. Property kiểu nguyên thủy như `level` (`int`) và `active` (`boolean`) không thể là `null` nên luôn mang giá trị mặc định (0 và `false`); nếu không gọi `withIgnorePaths` cho chúng, các giá trị này bị đưa vào matcher và thành điều kiện thừa trong mệnh đề `WHERE`, làm thay đổi truy vấn sinh ra và sai lệch kết quả.",
    k: [
      "Sai tên query method: lỗi khi nạp application context; sai truy vấn trong `@Query`: lỗi lúc chạy khi gọi phương thức",
      "Matcher chỉ tự bỏ qua property `null`; kiểu nguyên thủy luôn có giá trị mặc định (0, `false`)",
      "Không `withIgnorePaths` thì giá trị mặc định lọt vào điều kiện `WHERE`, làm sai kết quả",
    ],
  },
  "jp-w3-1": {
    a: "Phép thử là **tham chiếu dùng chung** lúc chạy: nếu hai `User` (John và Jane) cùng tham chiếu một instance `Address` thì `Address` là entity, có vòng đời riêng và không thể bị xóa khi John xóa tài khoản; nếu mỗi `User` giữ `Address` riêng thì `Address` phụ thuộc vào `User`, là value type và được xóa an toàn cùng `User`. `Bid` được xếp là value type vì identity của nó được định nghĩa bởi `Item` và `User`, và nguyên tắc là biến mọi thứ thành value type trước, chỉ nâng lên entity khi thực sự cần; composition chỉ nói lên phụ thuộc vòng đời chứ không đòi identity riêng. `Bid` sẽ phải thành entity nếu một mở rộng tương lai cần collection `User#bids` (association hai chiều với `User`), vì khi đó có tham chiếu dùng chung tới `Bid` và nó cần identity riêng dù vòng đời vẫn phụ thuộc.",
    k: [
      "Cần tham chiếu dùng chung lúc chạy thì là entity; mỗi chủ sở hữu giữ instance riêng thì là value type",
      "`Bid` là value type vì identity của nó do `Item` và `User` định nghĩa; mặc định chọn value type trước",
      "`Bid` thành entity nếu cần collection `User#bids` hai chiều, tức có tham chiếu dùng chung",
    ],
  },
  "jp-w3-2": {
    a: "Object identity là việc hai tham chiếu trỏ tới cùng vị trí bộ nhớ trong JVM, kiểm tra bằng `a == b`. Object equality là hai instance có cùng trạng thái theo định nghĩa của `a.equals(b)`; class không ghi đè `equals()` thì kế thừa hiện thực của `java.lang.Object`, vốn so sánh bằng `==`. Database identity là hai object dùng chung table và giá trị primary key, nên được kiểm tra bằng cách so sánh giá trị property định danh (ánh xạ bằng `@Id`) của hai instance cùng entity class; hai instance khác nhau (`a != b`) vẫn có thể biểu diễn cùng một dòng. Entity không nên có setter public cho `id` vì giá trị primary key không bao giờ thay đổi: Hibernate (và Spring Data JPA dùng Hibernate) không cập nhật cột primary key, nên không được cho phép sửa giá trị định danh.",
    k: [
      "Object identity: cùng vị trí bộ nhớ, kiểm tra bằng `==`",
      "Object equality: cùng trạng thái theo `equals()` (mặc định của `Object` là so `==`)",
      "Database identity: cùng table và cùng giá trị primary key, so qua giá trị định danh",
      "Primary key không bao giờ đổi và Hibernate không cập nhật cột đó, nên không phơi setter public cho `id`",
    ],
  },
  "jp-w3-3": {
    a: "Một candidate key muốn làm primary key phải không bao giờ null, duy nhất với mọi dòng, và không bao giờ thay đổi (bất biến). Natural key mang ý nghĩa nghiệp vụ thường gây rắc rối về sau: ít thuộc tính thỏa cả ba yêu cầu, và natural key thường phải ghép nhiều cột thành composite key khiến bảo trì, truy vấn tùy ứng và tiến hóa schema khó hơn; vì vậy sách mạnh mẽ khuyến nghị surrogate key không mang ý nghĩa nghiệp vụ. Chiến lược trước-insert (như `enhanced-sequence`, gọi database sequence) tạo giá trị định danh độc lập trước `INSERT`; chiến lược sau-insert (cột auto-increment, giá trị mặc định của cột, khóa do trigger sinh) chỉ có giá trị sau `INSERT`. Vì `persist()` chỉ xếp hàng thao tác chèn để thực thi muộn, `getId()` gọi ngay sau đó có thể trả về `null` nếu engine không sinh được định danh trước `INSERT`.",
    k: [
      "Ba yêu cầu: không bao giờ null, duy nhất, bất biến",
      "Natural key hiếm khi thỏa cả ba và hay phải ghép thành composite key khó bảo trì, nên dùng surrogate key",
      "Trước-insert sinh định danh trước `INSERT` (sequence); sau-insert như auto-increment chỉ có sau `INSERT`",
      "`persist()` chỉ xếp hàng lệnh chèn, nên `getId()` có thể là `null` với chiến lược sau-insert",
    ],
  },
  "jp-w3-4": {
    a: "Theo mặc định Hibernate sinh và cache sẵn các câu lệnh CRUD cho mỗi persistent class khi persistence unit được tạo lúc khởi động, lúc chưa biết cột nào sẽ đổi; vì thế câu `UPDATE` sinh sẵn cập nhật tất cả cột, cột nào không đổi thì được đặt lại giá trị cũ. `@org.hibernate.annotations.DynamicUpdate` (cùng `@DynamicInsert` cho `INSERT`) tắt việc sinh sẵn và chuyển sang SQL động sinh lúc chạy. `@Synchronize` liệt kê các table mà câu `SELECT` của `@Subselect` tham chiếu (ở ví dụ là `ITEM` và `BID`), để framework biết phải flush các sửa đổi trên `Item` và `Bid` trước khi chạy truy vấn trên `ItemBidSummary`. Thiếu nó, vì class không có `@Table`, framework không biết khi nào cần auto-flush và truy vấn có thể trả về trạng thái cũ (stale).",
    k: [
      "SQL CRUD được sinh sẵn lúc khởi động khi chưa biết cột nào đổi, nên `UPDATE` ghi mọi cột",
      "`@DynamicUpdate` chuyển sang sinh `UPDATE` động lúc chạy",
      "`@Synchronize` khai các table nguồn để Hibernate auto-flush trước khi truy vấn entity subselect",
      "Quên `@Synchronize` thì truy vấn có thể đọc dữ liệu cũ (stale) do thay đổi chưa flush",
    ],
  },
  "jp-w4-1": {
    a: "Từ khóa `transient` của Java loại field khỏi cả Java serialization lẫn persistence, vì các JPA provider cũng nhận diện nó; annotation `@Transient` của JPA (đặt trên field hoặc getter) chỉ loại property khỏi việc lưu trữ, không ảnh hưởng tới serialization. Property ánh xạ bằng `@Formula` là derived property: giá trị của nó do một công thức SQL tính ra trong cơ sở dữ liệu, được nhúng vào mệnh đề `SELECT` mỗi lần entity được truy xuất, chứ không phải một giá trị để ghi xuống. Do đó nó chỉ xuất hiện trong `SELECT`, không bao giờ trong `INSERT` hay `UPDATE`, và giá trị trong bộ nhớ có thể lỗi thời nếu các property khác bị sửa sau khi nạp.",
    k: [
      "`transient` loại field khỏi cả serialization lẫn persistence; `@Transient` chỉ loại khỏi persistence",
      "`@Formula` là công thức SQL được nhúng vào `SELECT` khi nạp entity, tính trong cơ sở dữ liệu",
      "Derived property chỉ đọc, không có trong `INSERT`/`UPDATE` và có thể lỗi thời sau khi nạp",
    ],
  },
  "jp-w4-2": {
    a: "Với `GenerationTime.ALWAYS`, Hibernate làm mới instance entity sau mỗi lệnh SQL `INSERT` lẫn `UPDATE`; với `GenerationTime.INSERT`, việc làm mới chỉ diễn ra sau lệnh `INSERT`, để lấy về giá trị mặc định do cơ sở dữ liệu cung cấp. Thiếu `@Enumerated`, Hibernate lưu vị trí `ORDINAL` của giá trị enum; đây là mặc định mong manh vì chỉ cần thay đổi enum, chẳng hạn thêm một hằng mới, các giá trị đã lưu có thể không còn ánh xạ tới cùng vị trí và làm hỏng ứng dụng. `@Enumerated(EnumType.STRING)` lưu nguyên nhãn (tên) của giá trị enum, nên dữ liệu đã lưu không phụ thuộc vào vị trí khai báo của các hằng.",
    k: [
      "`ALWAYS`: làm mới instance sau mỗi `INSERT` và `UPDATE`; `INSERT`: chỉ làm mới sau `INSERT`",
      "Mặc định lưu vị trí `ORDINAL`, thêm hằng mới vào enum có thể làm lệch các giá trị đã lưu",
      "`EnumType.STRING` lưu nhãn của hằng enum nên không phụ thuộc vị trí khai báo",
    ],
  },
  "jp-w4-3": {
    a: "Đó là một lỗi chưa khắc phục của Hibernate Validator (mã HVAL-3): Hibernate không ánh xạ `@NotNull` trên property của embeddable component thành constraint `NOT NULL` khi sinh schema, mà chỉ dùng nó lúc chạy cho Bean Validation; muốn có constraint trong DDL phải khai `@Column(nullable = false)`. Còn mỗi `@AttributeOverride` là trọn vẹn: mọi annotation JPA hay Hibernate trên property bị ghi đè đều bị bỏ qua, nên các `@Column` của `Address` không còn tác dụng và nếu không tự khai lại `nullable = false` thì tất cả cột `BILLING_*` đều cho phép `NULL`. Riêng Bean Validation vẫn nhận diện `@NotNull` trên property của component, vì chỉ các annotation persistence bị ghi đè.",
    k: [
      "HVAL-3: `@NotNull` trên property của embeddable chỉ có hiệu lực lúc chạy, không sinh `NOT NULL` trong schema",
      "Phải khai `@Column(nullable = false)` tường minh để có constraint trong DDL",
      "`@AttributeOverride` thay trọn ánh xạ: annotation JPA/Hibernate gốc bị bỏ qua, cột `BILLING_*` cho phép `NULL` nếu không khai lại",
    ],
  },
  "jp-w4-4": {
    a: "Hibernate không trả về đúng `java.util.Date` mà trả về một subclass của JDBC là `java.sql.Date`, `java.sql.Time` hoặc `java.sql.Timestamp`, vì kiểu của cơ sở dữ liệu có độ chính xác cao hơn (`Timestamp` có nano-giây, `java.util.Date` chỉ tới mili-giây) và Hibernate không cắt bỏ thông tin đó. `equals()` giữa `java.util.Date` và `java.sql.Timestamp` không đối xứng, nên phải so sánh bằng `getTime()` (mili-giây Unix time) thay vì `equals()`, và không trộn hai loại trong một `HashSet`. `AttributeConverter` chuẩn JPA có hai hạn chế: không biến đổi được giá trị từ hoặc tới nhiều cột, và không tích hợp với engine truy vấn, nên không viết được `i.buyNowPrice.amount > 100` vì Hibernate không biết `MonetaryAmount` có thuộc tính `amount`; `CompositeUserType` của Hibernate giải quyết cả hai.",
    k: [
      "Trả về subclass JDBC (`java.sql.Date`/`Time`/`Timestamp`) vì độ chính xác của cơ sở dữ liệu cao hơn",
      "So sánh bằng `getTime()`, vì `equals()` giữa `java.util.Date` và `Timestamp` không đối xứng",
      "JPA converter không chuyển đổi được từ hoặc tới nhiều cột",
      "JPA converter không tích hợp engine truy vấn, không dùng được ký pháp dấu chấm tới thuộc tính bên trong",
    ],
  },
  "jp-w5-1": {
    a: "Trong SQL, association được biểu diễn bằng foreign key tham chiếu tới một table. Với đa hình ngầm định, mỗi concrete class (`CreditCard`, `BankAccount`) nằm ở table riêng và superclass `BillingDetails` chỉ là `@MappedSuperclass`, nên không có table `BILLINGDETAILS` nào để foreign key trỏ tới; một polymorphic association tới superclass vì thế không biểu diễn được bằng một quan hệ foreign key đơn giản. Với `TABLE_PER_CLASS`, truy vấn đa hình dùng một subquery trong mệnh đề `FROM` kết hợp các table concrete class bằng toán tử `UNION` (`union all` trong SQL sinh ra), kèm một hằng số để Hibernate biết dòng thuộc class nào. Phép union đòi các truy vấn được kết hợp phải chiếu lên cùng những cột, nên cột không tồn tại ở một subclass phải được bù bằng `NULL`.",
    k: [
      "Không có table `BILLINGDETAILS`, nên foreign key không có đích duy nhất để tham chiếu",
      "`TABLE_PER_CLASS` kết hợp các table concrete class bằng `UNION` trong một subquery ở mệnh đề `FROM`",
      "Union đòi các nhánh chiếu cùng tập cột, nên cột thiếu ở một subclass được điền `NULL`",
    ],
  },
  "jp-w5-2": {
    a: "Trong `SINGLE_TABLE`, mọi subclass dùng chung một table, nên dòng của subclass này không có giá trị cho các cột của subclass khác: một `BankAccount` không có `expMonth`, cột `EXPMONTH` của dòng đó buộc phải là `NULL`. Vì vậy không thể đặt constraint `NOT NULL` lên cột do subclass khai báo, và Hibernate bỏ qua `@NotNull` khi sinh DDL. Tuy nhiên Hibernate vẫn tuân thủ `@NotNull` lúc chạy, kiểm tra trước khi chèn một dòng, nên ràng buộc chỉ được thực thi ở phía ứng dụng chứ schema không bảo vệ được; đây là cái giá về toàn vẹn dữ liệu của chiến lược này. Với `JOINED`, Hibernate không cần cột discriminator: câu `SELECT` đa hình `left outer join` các table subclass và dùng mệnh đề `CASE ... WHEN` phát hiện dòng có tồn tại ở table subclass nào để xác định concrete subclass.",
    k: [
      "Dòng của subclass khác không có giá trị cho các cột đó, nên cột của subclass buộc phải cho phép `NULL`",
      "`@NotNull` bị bỏ qua khi sinh DDL nhưng vẫn được kiểm tra lúc chạy trước khi chèn dòng",
      "`JOINED` dùng outer join và mệnh đề `CASE ... WHEN` để xác định concrete subclass, không cần discriminator",
    ],
  },
  "jp-w5-3": {
    a: "`@SecondaryTable` trên subclass (ví dụ `CreditCard`), kết hợp tham số `table` của `@Column` trên từng property, chuyển các property đó sang table riêng `CREDITCARD`; cột primary key của table này (`CREDITCARD_ID`, khai bằng `pkJoinColumns = @PrimaryKeyJoinColumn`) đồng thời có foreign key constraint tham chiếu tới `ID` của table cây phân cấp chung, và nhờ đó các cột của nó có thể là `NOT NULL`. Ba quy tắc kinh nghiệm: không cần polymorphic association hay truy vấn đa hình thì nghiêng về table-per-concrete-class, ưu tiên bản `UNION` với `TABLE_PER_CLASS`; có cần chúng và subclass khai báo tương đối ít property (khác nhau chủ yếu ở hành vi) thì nghiêng về `SINGLE_TABLE`; có cần chúng và subclass khai báo nhiều property không tùy chọn (khác nhau chủ yếu ở dữ liệu) thì nghiêng về `JOINED`.",
    k: [
      "`@SecondaryTable` cùng `@Column(table = ...)` tách property của subclass sang table riêng",
      "Primary key của secondary table cũng là foreign key tham chiếu `ID` của table chung",
      "Không cần đa hình: table-per-concrete-class; cần đa hình và ít property: `SINGLE_TABLE`",
      "Cần đa hình và subclass có nhiều property không tùy chọn: `JOINED`",
    ],
  },
  "jp-w5-4": {
    a: "Không cần thêm gì đặc biệt: nếu class đích của association được ánh xạ bằng `@Entity` và `@Inheritance` thì association tự nhiên là đa hình, nên `User#defaultBilling` chỉ cần `@ManyToOne` trỏ tới abstract class `BillingDetails` và Hibernate tự phân giải concrete class lúc chạy. `BillingDetails` không thể là `@MappedSuperclass` khi ánh xạ polymorphic collection `User#billingDetails` vì một mapped superclass không phải entity: property của nó bị làm phẳng vào table của từng subclass, không có cây inheritance được ánh xạ nào để Hibernate nạp phần tử một cách đa hình bằng `JOIN` hay `UNION`. Nó phải được ánh xạ bằng `@Entity` và `@Inheritance`, với chiến lược `TABLE_PER_CLASS`, `SINGLE_TABLE` hoặc `JOINED` đều được.",
    k: [
      "Không cần cấu hình thêm: class đích có `@Entity` và `@Inheritance` thì association tự đa hình",
      "`@MappedSuperclass` không phải entity, không có cây inheritance được ánh xạ để làm đích cho collection",
      "`BillingDetails` phải là `@Entity` kèm `@Inheritance`, chiến lược nào trong ba cũng được",
    ],
  },
  "jp-w6-1": {
    a: "Persistent collection luôn là tùy chọn: không ánh xạ `Item#images` thì vẫn lấy được ảnh bằng truy vấn như `select img from Image img where img.item = :itemParameter`; ánh xạ chỉ mang thêm tiện lợi (truy vấn tự động khi duyệt, lưu bắc cầu, vòng đời phụ thuộc) và đổi lại là thêm độ phức tạp. Không cần mở rộng gì, Hibernate hỗ trợ: `Set` với `HashSet`, `SortedSet` với `TreeSet`, `List` với `ArrayList`, `Collection` với `ArrayList` (ngữ nghĩa bag), `Map` với `HashMap`, `SortedMap` với `TreeMap`, và mảng persistent. Mảng nên tránh vì JPA không hỗ trợ, hiếm khi được dùng, và Hibernate không thể bọc property mảng nên nhiều lợi ích của collection như lazy loading theo yêu cầu không hoạt động; chỉ dùng khi chắc chắn không cần lazy loading.",
    k: [
      "Collection là tùy chọn; luôn có thể viết truy vấn lấy `Image` theo `item` thay cho ánh xạ",
      "Sáu cặp: `Set`/`HashSet`, `SortedSet`/`TreeSet`, `List`/`ArrayList`, `Collection`/`ArrayList`, `Map`/`HashMap`, `SortedMap`/`TreeMap`",
      "Lựa chọn thứ bảy là mảng persistent, chỉ Hibernate hỗ trợ, JPA thì không",
      "Hibernate không bọc được mảng nên mất lazy loading, vì vậy nên tránh",
    ],
  },
  "jp-w6-2": {
    a: "Quy tắc là một lệnh `DELETE` cho dòng bị xóa, cộng một lệnh `UPDATE` riêng cho mỗi phần tử nằm bên phải nó để dịch vị trí sang trái, lấp khoảng trống trong chỉ số. Ví dụ của sách: xóa A khỏi list `[A, B, C]` thì Hibernate thực thi ba câu lệnh, một `DELETE` và hai `UPDATE` cho B và C (nếu phần tử bị xóa là B thì còn một `DELETE` và một `UPDATE` cho C), dù viết SQL tay chỉ cần một `UPDATE` duy nhất; chèn vào giữa cũng dịch từng phần tử sang phải theo cách đó. Ordered collection không còn bảo đảm thứ tự đã khai sau khi thêm phần tử: `@org.hibernate.annotations.OrderBy` chỉ sắp xếp lúc nạp từ cơ sở dữ liệu, còn sau đó `LinkedHashSet` hành xử như một set liên kết thông thường, nên thứ tự duyệt có thể khác với tiêu chí đã khai.",
    k: [
      "Một `DELETE` cho phần tử bị xóa, cộng một `UPDATE` riêng cho mỗi phần tử đứng sau nó",
      "Ví dụ của sách: xóa A khỏi `[A, B, C]` là một `DELETE` và hai `UPDATE`",
      "Thứ tự của ordered collection chỉ đúng lúc nạp; sau khi thêm hay xóa nó hành xử như set thông thường",
    ],
  },
  "jp-w6-3": {
    a: "Kích thước là 4, không phải 3: khi không ghi đè, `equals()` kế thừa từ `java.lang.Object` so sánh instance bằng `a == b`, tức theo identity, nên hai `Image` có cùng `filename`, `width`, `height` vẫn bị `HashSet` coi là hai phần tử khác nhau. Phải ghi đè cả `equals()` và `hashCode()` để so sánh theo giá trị thì set mới còn 3 phần tử; sách khuyên làm vậy trên mọi class `@Embeddable`. Về schema, chỉ `@Column(nullable = false)` mới sinh constraint `NOT NULL` cho cột của collection table và đưa cột đó vào composite primary key; nếu chỉ dùng `@NotNull` thì Bean Validation vẫn kiểm tra đúng lúc chạy nhưng schema thiếu quy tắc toàn vẹn.",
    k: [
      "Set có 4 phần tử vì `equals()` mặc định so theo identity (`==`)",
      "Ghi đè `equals()` và `hashCode()` theo giá trị thì mới còn 3",
      "`@Column(nullable = false)` mới sinh `NOT NULL` trong collection table; `@NotNull` chỉ có tác dụng lúc chạy",
    ],
  },
  "jp-w6-4": {
    a: "Mặc định `fetch` của `@ManyToOne` là `EAGER`, nghĩa là `Item` liên quan được nạp mỗi khi một `Bid` được nạp, kể cả lúc không cần tới. Sách ưa lazy loading làm chiến lược mặc định để dữ liệu chỉ được nạp theo yêu cầu, nên phải tự ghi `@ManyToOne(fetch = FetchType.LAZY)`. Khi xóa một `Bid` khỏi `Item#bids` có `orphanRemoval = true`, Hibernate coi `Bid` đó là mồ côi và tự xóa dòng của nó trong cơ sở dữ liệu lúc commit; trạng thái cơ sở dữ liệu ổn, nhưng collection `User#bids` trong bộ nhớ vẫn giữ tham chiếu tới `Bid` đã bị xóa, tạo ra sự không nhất quán vì orphan removal xung đột với tham chiếu dùng chung. Sách khuyên cân nhắc ánh xạ đơn giản hơn, chẳng hạn biến `Bid` thành `@Embeddable` trong một `@ElementCollection` và bỏ `User#bids`.",
    k: [
      "`@ManyToOne` mặc định `EAGER`: nạp `Bid` là nạp luôn `Item`, nên cần ghi `FetchType.LAZY`",
      "Orphan removal xóa dòng `Bid` trong cơ sở dữ liệu khi nó bị gỡ khỏi `Item#bids`",
      "`User#bids` trong bộ nhớ vẫn giữ tham chiếu tới `Bid` đã xóa: không nhất quán trong bộ nhớ",
    ],
  },
  "jp-w7-1": {
    a: "Lazy loading với proxy chỉ có ý nghĩa khi Hibernate biết chắc có một instance liên kết. Nếu association cho phép null (`optional = true`), Hibernate phải truy vấn table đích để biết giá trị có phải `NULL` hay không, mà đã truy vấn thì nạp luôn giá trị, dùng proxy không còn lợi ích gì; muốn lazy cho `@OneToOne` cho phép null phải dùng bytecode instrumentation. Mặc định `fetch` của `@OneToOne` là `FetchType.EAGER`, còn `LAZY` chỉ là gợi ý cho provider. Với chiến lược dùng chung primary key, phải lưu `Address` trước, lấy giá trị định danh vừa được sinh của nó, rồi mới gán thủ công giá trị đó làm định danh cho `User`. Điều này đòi `Address` có identifier generator sinh giá trị trước lệnh `INSERT`, nếu không `someAddress.getId()` trả về `null`.",
    k: [
      "Association cho phép null buộc Hibernate truy vấn để biết có đích hay không, nên proxy vô ích",
      "Mặc định `fetch` của `@OneToOne` là `EAGER`",
      "Lưu `Address` trước, lấy định danh của nó rồi mới gán cho `User`",
      "Cần generator sinh định danh trước `INSERT`, nếu không `getId()` trả về `null`",
    ],
  },
  "jp-w7-2": {
    a: "Không thể eager-fetch hai collection kiểu bag đồng thời vì các truy vấn `SELECT` được sinh ra cho chúng không liên quan với nhau và cần được giữ riêng; sách coi đây không phải mất mát lớn vì nạp hai collection cùng lúc luôn dẫn tới tích Descartes. Về `mappedBy`: chỉ `@OneToMany` có thuộc tính này, còn `@ManyToOne` không có `mappedBy` và luôn là phía sở hữu. Riêng với `List` hai chiều, collection phải ghi chỉ số phần tử nên phía `@OneToMany` giữ `@JoinColumn` cùng `@OrderColumn`, còn phía `@ManyToOne` lặp lại `@JoinColumn` với `updatable = false, insertable = false` để thành chỉ đọc, như thể nó có `mappedBy`. Bộ sinh schema của Hibernate luôn dựa vào `@JoinColumn` của phía `@ManyToOne` và bỏ qua phía `@OneToMany`, nên `nullable = false` (hoặc `@NotNull`) phải đặt ở phía `@ManyToOne`.",
    k: [
      "Hai bag không eager-fetch cùng lúc được vì các `SELECT` sinh ra không liên quan nhau, phải giữ riêng",
      "Chỉ `@OneToMany` có `mappedBy`; `@ManyToOne` không có và luôn là phía sở hữu",
      "Với `List` hai chiều, `@ManyToOne` khai `@JoinColumn` với `updatable = false, insertable = false`",
      "Schema được sinh theo `@JoinColumn` của phía `@ManyToOne`, nên `nullable = false` đặt ở đó",
    ],
  },
  "jp-w7-3": {
    a: "Trong association nhiều-nhiều, một entity ở phía này có thể được nhiều entity ở phía kia tham chiếu, tức là có tham chiếu dùng chung. Nếu xóa một `Category` mà cascade `REMOVE` xóa luôn các `Item` của nó, hoặc orphan removal xóa một `Item` vừa bị gỡ khỏi một collection, thì những `Category` khác vẫn đang tham chiếu tới `Item` đó sẽ trỏ vào dữ liệu đã mất; các kiểu cascade này chỉ hợp với quan hệ có vòng đời phụ thuộc. Với `CategorizedItem` trong `@ElementCollection`, mọi property có `nullable = false` đều thành một phần của composite primary key; dùng `@NotNull` của Bean Validation trên `addedBy`/`addedOn` là mẹo để chúng không lọt vào primary key (chỉ còn `CATEGORY_ID` và `ITEM_ID`), vì Hibernate bỏ qua annotation này khi xác định primary key và sinh schema. Cái giá là schema sinh ra thiếu constraint `NOT NULL` trên `USER_ID` và `ADDEDON`, phải sửa thủ công.",
    k: [
      "Nhiều-nhiều có tham chiếu dùng chung: xóa bắc cầu sẽ xóa entity mà entity khác vẫn đang tham chiếu",
      "Trong `@ElementCollection` embeddable, property `nullable = false` trở thành một phần composite primary key",
      "`@NotNull` giữ `addedBy`/`addedOn` ngoài primary key vì Hibernate bỏ qua nó khi sinh schema",
      "Cái giá: thiếu `NOT NULL` trên `USER_ID` và `ADDEDON`, phải sửa schema thủ công",
    ],
  },
  "jp-w7-4": {
    a: "Trách nhiệm thuộc về người viết ánh xạ: Hibernate, hay Spring Data JPA dùng Hibernate, không kiểm tra tính duy nhất của property được chọn làm `@MapKey`. Khóa của một map tạo thành một set nên giá trị phải duy nhất trong từng map; điều đó chắc chắn đúng với property định danh (mặc định khi bỏ qua thuộc tính `name`) nhưng nhiều khả năng không đúng với property khác của `Bid`. Ánh xạ `Map<Item, User>` che giấu một link table chỉ có ba cột, nên mất chỗ chứa thông tin bổ sung về liên kết: cột `ADDEDON` ghi timestamp lúc liên kết được tạo, vốn có trong `CategorizedItem`, phải bỏ đi. Link table trong thực tế thường mọc thêm cột, và khi đã phụ thuộc vào API `Map` thì việc đổi toàn bộ mã Java sau này rất tốn kém.",
    k: [
      "Người lập trình tự bảo đảm khóa duy nhất; Hibernate và Spring Data JPA không kiểm tra",
      "Chỉ property định danh (mặc định của `@MapKey`) mới chắc chắn duy nhất",
      "`Map<Item, User>` không có chỗ cho cột bổ sung, nên mất timestamp `ADDEDON`",
    ],
  },
  "jp-w8-1": {
    a: "Bốn trạng thái là transient, persistent, removed và detached. Một instance transient thành persistent khi gọi `EntityManager#persist()`, hoặc khi một instance đã persistent tham chiếu tới nó qua association có bật cascade. Persistence context sống từ lúc gọi `EntityManagerFactory#createEntityManager()` tới khi gọi `EntityManager#close()`; khi nó đóng, các instance đang được quản lý trở thành detached và dữ liệu của chúng bắt đầu cũ đi. Cơ chế là **dirty checking** tự động: persistence context giữ snapshot của mỗi instance lúc nạp, khi flush so instance với snapshot và sinh `UPDATE` nếu khác. Instance detached không còn được persistence context nào giám sát nên sửa nó không sinh SQL nào; muốn lưu phải gọi `merge()` trong một đơn vị công việc mới.",
    k: [
      "Bốn trạng thái: transient, persistent, removed, detached; `persist()` (hoặc cascade) đưa transient sang persistent",
      "Persistence context sống từ `createEntityManager()` tới `close()`; đóng lại thì instance thành detached",
      "Dirty checking so instance với snapshot lúc flush rồi tự sinh `UPDATE`",
      "Instance detached không được persistence context giám sát, phải `merge()` mới lưu được",
    ],
  },
  "jp-w8-2": {
    a: "Proxy chỉ nạp dữ liệu theo yêu cầu khi persistence context của nó còn mở. Sau khi context đóng, instance ở trạng thái detached; nếu proxy chưa được khởi tạo thì lời gọi `getName()` cần nạp dữ liệu mà không còn context nào để thực hiện, nên Hibernate ném `LazyInitializationException`. Cách khắc phục đơn giản là nạp dữ liệu (khởi tạo proxy) trước khi đóng persistence context. Khi một lệnh `INSERT` hay `UPDATE` thất bại lúc flush, Hibernate gây rollback các thay đổi của transaction đó ở cấp cơ sở dữ liệu, nhưng không rollback thay đổi trong bộ nhớ trên các instance persistent: nếu đã đổi `Item#name` sau `persist()`, lỗi commit không đưa tên về giá trị cũ. Vì transaction thất bại thường không khôi phục được, phải bỏ ngay persistence context và `EntityManager` đó.",
    k: [
      "Proxy chưa khởi tạo không thể nạp dữ liệu khi persistence context đã đóng",
      "Khắc phục: nạp dữ liệu, khởi tạo proxy trước khi đóng persistence context",
      "Lỗi flush làm rollback thay đổi của transaction ở cấp cơ sở dữ liệu",
      "Thay đổi trong bộ nhớ trên instance persistent không được hoàn tác",
    ],
  },
  "jp-w8-3": {
    a: "Persistence context là cache giữ mọi instance persistent, và với mỗi instance Hibernate còn tạo một snapshot để dirty checking, kể cả khi không hề định sửa chúng; cache này không bao giờ tự thu nhỏ, nên nạp hàng nghìn entity trong một đơn vị công việc có thể làm cạn bộ nhớ. Để gỡ instance ra, gọi `EntityManager#detach(i)` cho từng instance hoặc `EntityManager#clear()` để detach tất cả; API `Session` còn cho đặt context ở chế độ chỉ đọc bằng `setDefaultReadOnly(true)` để tắt snapshot. Với `FlushModeType.AUTO`, Hibernate đồng bộ các thay đổi trong bộ nhớ xuống cơ sở dữ liệu trước khi thực thi truy vấn; đây là mặc định khi `EntityManager` tham gia một transaction. Với `FlushModeType.COMMIT`, việc flush trước truy vấn bị tắt, chỉ đồng bộ khi transaction commit, nên truy vấn có thể trả về dữ liệu khác với dữ liệu trong bộ nhớ.",
    k: [
      "Mỗi instance trong persistence context kèm một snapshot, và cache không bao giờ tự thu nhỏ",
      "Gỡ instance bằng `detach()` (từng cái) hoặc `clear()` (tất cả)",
      "`AUTO` flush trước khi thực thi truy vấn và là mặc định khi tham gia transaction",
      "`COMMIT` chỉ flush lúc commit, truy vấn có thể thấy dữ liệu khác với trong bộ nhớ",
    ],
  },
  "jp-w8-4": {
    a: "Giá trị định danh chỉ được Hibernate gán khi instance trở thành persistent. Nếu `equals()`/`hashCode()` dựa trên nó và một instance transient được thêm vào một `Set` trước khi lưu, thì lúc lưu giá trị băm của nó thay đổi trong khi nó vẫn nằm trong `Set`; điều này trái với hợp đồng của `java.util.Set`, làm hỏng collection và khiến việc cascade trạng thái persistent qua association dựa trên set trở nên vô dụng. Sách khuyên dùng business key (ví dụ `username` của `User`) thay vào đó. Sau `em.merge(detachedUser)` phải làm việc với instance mà `merge()` trả về (`mergedUser`): `merge()` sao chép trạng thái của instance detached lên một instance persistent rồi trả về instance đó, còn `detachedUser` vẫn detached, đã cũ và không được persistence context theo dõi. Mọi thành phần còn giữ `detachedUser` đều phải chuyển sang `mergedUser`.",
    k: [
      "Định danh chỉ được gán khi instance thành persistent, nên giá trị băm đổi khi instance đang nằm trong `Set`",
      "Điều đó trái hợp đồng của `Set`; nên dùng business key cho `equals()`/`hashCode()`",
      "`merge()` sao chép trạng thái sang instance persistent và trả về instance đó",
      "Bỏ `detachedUser`, từ đó chỉ dùng `mergedUser`",
    ],
  },
  "jp-w9-1": {
    a: "Tính nhất quán (consistency) là trách nhiệm của cơ sở dữ liệu: dữ liệu luôn phải thỏa các quy tắc toàn vẹn của cơ sở dữ liệu. Tính đúng đắn (correctness) là trách nhiệm của ứng dụng, vì có những quy tắc nghiệp vụ như chỉ tính phí người bán một lần chứ không phải hai lần mà có thể không diễn đạt được bằng ràng buộc cơ sở dữ liệu. Một database transaction gói một lô thao tác trên một cơ sở dữ liệu và phải ngắn, vì transaction đang mở tiêu tốn tài nguyên và có thể chặn truy cập đồng thời do khóa. System transaction là đơn vị công việc có thể trải qua nhiều hệ thống, phối hợp các transaction con trên nhiều tài nguyên, ví dụ đánh dấu bid thắng trong cơ sở dữ liệu rồi gọi bộ xử lý thanh toán bên ngoài để tính phí thẻ. Chương này tập trung vào các transaction trải qua một hệ thống và một cơ sở dữ liệu.",
    k: [
      "Consistency là trách nhiệm của cơ sở dữ liệu; correctness là trách nhiệm của ứng dụng",
      "Quy tắc nghiệp vụ như tính phí người bán đúng một lần có thể không diễn đạt được bằng ràng buộc cơ sở dữ liệu",
      "System transaction có thể phối hợp nhiều tài nguyên; database transaction nằm trong một cơ sở dữ liệu",
      "Chương tập trung vào transaction trải qua một hệ thống và một cơ sở dữ liệu",
    ],
  },
  "jp-w9-2": {
    a: "Mức cần loại bỏ là **read uncommitted**: cho một transaction dùng thay đổi chưa commit của transaction khác là cực kỳ nguy hiểm, vì khi transaction đầu rollback hay thất bại, các transaction đồng thời đã đọc dữ liệu đó có thể bị kéo theo hoặc để lại cơ sở dữ liệu ở trạng thái không đúng (người bán bị tính phí hai lần), thậm chí thay đổi đã bị rollback vẫn được commit qua một transaction khác. Khi đặt bid, thủ tục đọc `Bid` cao nhất rồi đặt một `Bid` mới, còn `Item` không hề bị sửa, nên phiên bản của `Item` không tăng và hai người cùng đặt bid không va chạm ở `@Version`; xung đột này không nhìn thấy được. Giải pháp là nạp `Item` bằng `find()` với `LockModeType.OPTIMISTIC_FORCE_INCREMENT`, buộc Hibernate tăng phiên bản của `Item` dù nó không bị sửa, khiến xung đột trở nên phát hiện được.",
    k: [
      "Loại bỏ read uncommitted vì đọc thay đổi chưa commit, rollback của transaction khác làm dữ liệu sai",
      "Đặt bid chỉ thêm `Bid` mới, `Item` không bị sửa nên phiên bản của nó không tăng",
      "`LockModeType.OPTIMISTIC_FORCE_INCREMENT` buộc tăng phiên bản `Item`, làm xung đột phát hiện được",
    ],
  },
  "jp-w9-3": {
    a: "Khóa bi quan chỉ khóa những dòng ứng với trạng thái của chính instance entity, tức dòng của `Item` trong table `ITEM`. Vì cả dòng bị khóa, quan hệ nào có foreign key nằm trong dòng đó cũng bị khóa theo: association `Item#seller` bị khóa nếu cột `SELLER_ID` nằm trong `ITEM`, nhưng instance `Seller` thực tế (dòng của nó ở table khác) thì không bị khóa, và các collection hay association có foreign key nằm ở table khác cũng vậy. Trong ví dụ deadlock, một transaction cập nhật dòng `Item` 1 rồi dòng 2, còn transaction đồng thời cập nhật theo thứ tự ngược lại, dòng 2 rồi dòng 1; mỗi bên giữ khóa một dòng và chờ dòng kia. Property `hibernate.order_updates` khiến Hibernate sắp mọi lệnh `UPDATE` theo thứ tự tăng dần của primary key, giảm đáng kể xác suất deadlock.",
    k: [
      "Chỉ dòng của `Item` bị khóa; `Item#seller` bị khóa theo vì `SELLER_ID` nằm trong dòng đó",
      "Instance `Seller` thực tế và các association có foreign key ở table khác không bị khóa",
      "Deadlock: hai transaction cập nhật hai dòng `Item` theo thứ tự ngược nhau (1 rồi 2, và 2 rồi 1)",
      "`hibernate.order_updates` sắp các `UPDATE` theo primary key tăng dần",
    ],
  },
  "jp-w9-4": {
    a: "Không. Với persistence context unsynchronized, `persist()` chỉ khiến Hibernate lấy một giá trị định danh mới (thường bằng cách gọi database sequence, nên cần generator kiểu pre-insert) và gán cho instance; instance ở trạng thái persistent trong context nhưng lệnh `INSERT` chưa xảy ra, thao tác chỉ được xếp hàng. Lệnh chỉ được thực thi khi persistence context tham gia một transaction (`getTransaction().begin()`, `joinTransaction()`) và transaction đó commit, lúc việc đồng bộ và flush diễn ra; cố `flush()` thủ công khi chưa có transaction sẽ ném `TransactionRequiredException`. Còn phương thức mang `Propagation.NEVER` mà được gọi khi đang có transaction thì Spring ném `IllegalTransactionStateException` (thông điệp: Existing transaction found for transaction marked with propagation 'never'); nếu không có transaction thì nó chạy bình thường.",
    k: [
      "`persist()` chưa sinh `INSERT`: chỉ lấy định danh và đưa instance vào trạng thái persistent",
      "`INSERT` chỉ chạy khi context tham gia transaction và transaction commit",
      "`Propagation.NEVER` gặp transaction đang diễn ra thì ném `IllegalTransactionStateException`",
    ],
  },
  "jp-w10-1": {
    a: "Proxy đã mang sẵn giá trị định danh nên gọi getter của định danh không cần truy cập cơ sở dữ liệu; mọi phương thức khác như `getName()` cần dữ liệu thật nên kích hoạt khởi tạo proxy và một lệnh `SELECT`. Điều này chỉ đúng khi `@Id` đặt trên phương thức `getId()`; nếu `@Id` nằm trên field thì gọi `getId()` cũng khởi tạo proxy như mọi phương thức khác. Mặc định JPA cho `@ManyToOne` là `FetchType.EAGER`, nên cần ghi đè thành `LAZY` để có fetch plan lazy. Với vòng lặp, một `SELECT` nạp n `Item`, rồi mỗi lần gọi `getSeller().getUsername()` cần thêm một `SELECT` nạp `User`, tổng cộng n+1 câu (ít hơn nếu một `User` bán nhiều `Item`); đó là vấn đề **n+1 selects**.",
    k: [
      "Getter của định danh không khởi tạo proxy; phương thức khác như `getName()` kích hoạt `SELECT`",
      "Mặc định của `@ManyToOne` là `FetchType.EAGER`, cần ghi đè thành `LAZY`",
      "Một `SELECT` cho danh sách `Item` cộng n `SELECT` cho các seller: n+1 câu",
    ],
  },
  "jp-w10-2": {
    a: "Kích thước của tích Descartes phụ thuộc vào kích thước các collection được truy xuất trong cùng một `JOIN`: số dòng là tích số phần tử của chúng, ví dụ 3 bid × 3 image cho 9 dòng, còn 50 bid và 5 image có thể tới 250 dòng. Số table được join khi eager-load các association `@ManyToOne`/`@OneToOne` do property `hibernate.max_fetch_depth` giới hạn; mặc định không có giới hạn (`MySQLDialect` đặt sẵn là 2), đặt 0 thì tắt hẳn `JOIN` fetch, và khi chạm giới hạn Hibernate nạp phần còn lại bằng các `SELECT` bổ sung. Với `javax.persistence.loadgraph`, thuộc tính trong đồ thị được coi là `EAGER`, còn thuộc tính ngoài đồ thị giữ `FetchType` đã khai hoặc mặc định trong ánh xạ. Với `javax.persistence.fetchgraph`, mọi thuộc tính và collection ngoài đồ thị trở thành `LAZY`, tức bỏ qua mọi thiết lập `FetchType` của ánh xạ.",
    k: [
      "Số dòng là tích kích thước các collection được join cùng lúc (3 × 3 = 9; 50 × 5 = 250)",
      "`hibernate.max_fetch_depth` giới hạn số table được join, mặc định không giới hạn",
      "Load graph: thuộc tính ngoài đồ thị giữ `FetchType` của ánh xạ",
      "Fetch graph: thuộc tính ngoài đồ thị thành `LAZY`, bỏ qua `FetchType` của ánh xạ",
    ],
  },
  "jp-w10-3": {
    a: "Khi `CascadeType.MERGE` được bật cho một association, Hibernate luôn nạp association đó một cách eager bằng `JOIN` lúc merge, vì nó cần các entity được tham chiếu để sao chép trạng thái của instance detached và phát hiện phần tử mới; `CascadeType.MERGE` thực chất ghi đè ánh xạ `FetchType.LAZY`. Với `bids` đã khởi tạo và sửa đổi thì điều này là cần thiết và tối ưu, nhưng Hibernate cũng làm vậy cả khi collection hay proxy chưa hề được khởi tạo. Còn `refresh()` một `User` có 2 `BillingDetails` chạy 3 câu `SELECT`: mỗi `BillingDetails` đang được quản lý một câu riêng, rồi một câu refresh `User` và nạp lại eager toàn bộ collection để tìm phần tử mới. Sách coi đây là chỗ Hibernate chưa thông minh, vì rõ ràng chỉ cần một lệnh `SELECT` là đủ.",
    k: [
      "`CascadeType.MERGE` khiến Hibernate luôn nạp association bằng `JOIN` khi merge, ghi đè `FetchType.LAZY`",
      "Refresh: một `SELECT` cho mỗi `BillingDetails` được quản lý, cộng một câu nạp lại `User` cùng collection (3 câu)",
      "Chưa tối ưu vì toàn bộ việc này làm được bằng một `SELECT` duy nhất",
    ],
  },
  "jp-w10-4": {
    a: "Hibernate không áp dụng data filter cho thao tác truy xuất theo định danh: điều kiện của filter là một đoạn SQL, trong khi `em.find()` có thể được phân giải hoàn toàn trong bộ nhớ từ cache persistence context cấp một. Cùng lập luận, association nhiều-một và một-một cũng không bị lọc, vì nếu lọc thì bội số của association thay đổi và không còn biết item không có seller hay chỉ là không được phép thấy. Collection `Category#items` thì được nạp bằng SQL và có `@Filter` khai trên chính nó, nên điều kiện `limitByUserRanking` áp dụng được. Về Envers: nó không bao giờ tự xóa lịch sử, nên sau khi `remove()` một `Item` có `@Audited`, các phiên bản trước vẫn nằm trong `ITEM_AUD`. Instance do `AuditReader#find()` trả về không ở trạng thái persistent, sửa nó thì Hibernate không cập nhật gì trong cơ sở dữ liệu; nên coi nó là detached hoặc chỉ đọc.",
    k: [
      "Filter là điều kiện SQL, còn tra cứu theo định danh có thể được phân giải từ cache persistence context",
      "Filter không áp dụng cho `find()` và association nhiều-một, một-một; có áp dụng cho collection được khai filter",
      "Envers giữ nguyên lịch sử trong `ITEM_AUD` sau khi entity bị `remove()`",
      "Instance từ `AuditReader` không persistent, sửa nó không làm cơ sở dữ liệu thay đổi",
    ],
  },
  "jp-w11-1": {
    a: "Với kiểu mặc định `PersistenceContextType.TRANSACTION`, object trả về trở thành detached khi việc thực thi transaction kết thúc; truyền nó vào `delete()` gây ngoại lệ `IllegalArgumentException: Removing a detached instance`. Kiểu `EXTENDED` giữ persistence context suốt vòng đời của bean nên instance vẫn được quản lý giữa các lời gọi. `GenericDao<T>` gom các thao tác chung: `getById`, `getAll`, `insert`, `delete`, cùng `update(id, propertyName, propertyValue)` và `findByProperty(propertyName, propertyValue)` thay cho các phương thức gắn với từng property như `findByName`; `AbstractGenericDao<T>` hiện thực chung phần này. `ItemDaoImpl` vẫn ghi đè `insert()` và `delete()` vì một `Item` kéo theo các `Bid`: lưu `Item` phải `persist` cả từng `Bid` của nó, xóa `Item` phải `remove` từng `Bid` trước; `BidDaoImpl` thì kế thừa nguyên vẹn.",
    k: [
      "Kiểu `TRANSACTION`: object thành detached sau khi transaction kết thúc",
      "`delete()` với instance detached ném `IllegalArgumentException: Removing a detached instance`",
      "`GenericDao<T>` gom `getById`, `getAll`, `insert`, `delete`, `update` và `findByProperty` theo tên property",
      "`ItemDaoImpl` ghi đè `insert()`/`delete()` để lưu và xóa kèm các `Bid` của `Item`",
    ],
  },
  "jp-w11-2": {
    a: "`getCurrentSession()` trả về session hiện có trong context của Hibernate (hoặc tạo mới nếu chưa có), tự flush và đóng khi transaction kết thúc; dùng một session duy nhất như vậy là lý tưởng và tăng hiệu năng cho ứng dụng đơn luồng. Nhưng `Session` không an toàn với đa luồng, nên trong ứng dụng đa luồng sách khuyên dùng `sessionFactory.openSession()` và đóng session tường minh, hoặc đặt nó trong try-with-resources vì `Session` hiện thực `AutoCloseable`. `ItemDaoImpl` bản Hibernate xóa bằng hai câu HQL bulk: `delete from Bid b where b.item.id = :id` rồi `delete from Item i where i.id = :id`. Bản JPA thì lặp qua `item.getBids()`, gọi `em.remove(bid)` cho từng `Bid` rồi `em.remove(item)`, tức xóa từng instance qua vòng đời entity; hai câu bulk chạy thẳng trên cơ sở dữ liệu nên không tự cascade theo association nào khác.",
    k: [
      "`Session` không an toàn với đa luồng, nên dùng `openSession()` và tự đóng (hoặc try-with-resources)",
      "`getCurrentSession()` dùng chung session hiện có, hợp với ứng dụng đơn luồng",
      "Bản Hibernate xóa bằng hai câu HQL bulk: xóa `Bid` theo `item.id` rồi xóa `Item` theo `id`",
      "Bản JPA lặp `remove()` từng `Bid` rồi `remove()` `Item`; lệnh bulk không cascade",
    ],
  },
  "jp-w11-3": {
    a: "Spring Boot theo mặc định chỉ thực thi script khởi tạo (`schema.sql`, `data.sql` trên classpath) cho các cơ sở dữ liệu nhúng. MySQL không phải cơ sở dữ liệu nhúng, nên phải ép việc thực thi script bằng `spring.sql.init.mode=always`; thiếu nó, script tạo table `USERS` không chạy, trong khi với Spring Data JDBC lập trình viên tự chịu trách nhiệm về các lệnh DDL. Một `Stream<User>` trả về từ query method giữ kết nối bên dưới tới cơ sở dữ liệu cho tới khi được đóng; nếu không đưa nó vào khối try-with-resources hay gọi `close()` tường minh, kết nối đó tiếp tục bị giữ.",
    k: [
      "Script khởi tạo mặc định chỉ chạy cho cơ sở dữ liệu nhúng; MySQL thì không",
      "`spring.sql.init.mode=always` ép chạy script khởi tạo với MySQL",
      "Stream không đóng sẽ tiếp tục giữ kết nối bên dưới tới cơ sở dữ liệu",
    ],
  },
  "jp-w11-4": {
    a: "Cơ chế query builder tạo truy vấn từ tên phương thức dựa trên các property của entity class, mà `userId` không tồn tại trong class `Address` (ở repository một-nhiều) hay `UserAddress` (ở repository nhiều-nhiều): `USER_ID` chỉ là cột foreign key trong table, không được ánh xạ thành field. Vì vậy dù tên `countByUserId` đúng mẫu, phương thức vẫn phải mang `@Query` với câu SQL tường minh và tham số `@Param`. Còn với `@MappedCollection` có `idColumn` là `USER_ID`, thứ quyết định loại quan hệ là kiểu của field chứ không phải annotation: một tham chiếu đơn `Address address` cho quan hệ một-một, còn một collection `Set<Address> addresses` cho quan hệ một-nhiều.",
    k: [
      "`userId` không phải property của `Address` hay `UserAddress`, nên không tạo được truy vấn từ tên",
      "Phải khai `@Query` với SQL tường minh dù tên phương thức đúng quy ước",
      "Field tham chiếu đơn `Address` là một-một; field `Set<Address>` là một-nhiều",
    ],
  },
  "jp-w12-1": {
    a: "Sáu ràng buộc là client-server, stateless, uniform interface, layered systems, cacheable và code on demand (tùy chọn). Stateless nghĩa là server không giữ bất kỳ thông tin nào về client giữa các yêu cầu: mỗi yêu cầu từ client phải chứa toàn bộ thông tin cần thiết để đáp ứng nó, còn trạng thái do client giữ ở phía mình. Field `@Version` trên `User` vẫn tăng mỗi khi một instance đã sửa đổi được lưu như ở chương 11, nhưng ở mục 16.3 giá trị phiên bản này còn được trả về làm header **ETag**, cho phép client gửi yêu cầu REST có điều kiện (ví dụ `GET` kèm `If-None-Match`) và nhận mã 304 với body rỗng nếu dữ liệu chưa đổi, tránh truyền lại thông tin không thay đổi.",
    k: [
      "Sáu ràng buộc: client-server, stateless, uniform interface, layered systems, cacheable, code on demand (tùy chọn)",
      "Stateless: server không giữ thông tin client; mỗi yêu cầu tự chứa đủ thông tin",
      "`@Version` được dùng làm ETag cho các yêu cầu REST có điều kiện",
    ],
  },
  "jp-w12-2": {
    a: "`PATCH` chỉ cập nhật những field có trong yêu cầu, còn `PUT` thay thế toàn bộ entity bằng một entity mới; vì chỉ muốn sửa `name` và `isRegistered` nên chương dùng `PATCH`. Nếu dùng `PUT`, cả entity bị thay bằng nội dung của yêu cầu, nên các field không được gửi kèm không được giữ nguyên. Hai cách xử lý sự kiện xử lý cùng những loại sự kiện: before/after create (`POST`), before/after save (`PUT` và `PATCH`), before/after delete (`DELETE`), cùng link save và link delete cho object được liên kết. `AnnotatedHandler` là một POJO mang `@RepositoryEventHandler` với các phương thức đánh dấu `@HandleBeforeCreate` và tương tự, tức chỉ làm việc ở mức khai báo; `ApplicationListener` phải mở rộng abstract class `AbstractRepositoryEventListener` và ghi đè các phương thức như `onBeforeCreate`, nên nằm trong một cây phân cấp có sẵn và ít tự do thiết kế hơn.",
    k: [
      "`PATCH` chỉ cập nhật field có trong yêu cầu; `PUT` thay toàn bộ entity bằng entity mới",
      "Cả hai xử lý cùng loại sự kiện: create, save, delete, link save, link delete (trước và sau)",
      "Handler là POJO khai báo bằng annotation; listener phải kế thừa `AbstractRepositoryEventListener`",
    ],
  },
  "jp-w12-3": {
    a: "Lỗi xuất hiện khi application context được nạp, tức ngay lúc ứng dụng khởi động, chứ không đợi tới khi phương thức được gọi: tên query method phải theo quy tắc để Spring Data MongoDB xác định truy vấn, và property không khớp với entity bị phát hiện ngay lúc đó. Property `spring.data.mongodb.auto-index-creation` phải đặt là `true` để Spring Data MongoDB tự tạo các index đã khai trên entity (bằng `@Indexed`, `@CompoundIndexes`); việc tạo index bị tắt theo mặc định, nên nếu không bật thì các annotation đó không sinh index nào trong cơ sở dữ liệu.",
    k: [
      "Lỗi tên query method lộ ra lúc application context được nạp, không phải lúc gọi phương thức",
      "`auto-index-creation=true` bật việc tự tạo index khai bằng annotation trên entity",
      "Mặc định việc tạo index bị tắt trong Spring Data MongoDB",
    ],
  },
  "jp-w12-4": {
    a: "Không: document `Address` vẫn còn nguyên, vì các thao tác `save` và `delete` không được cascade giữa các document MongoDB. `@DBRef` chỉ lưu một tham chiếu (`$ref` và `$id`) tới document kia chứ không gắn vòng đời của hai document với nhau, nên khi lưu hay xóa một document phải tự lưu hoặc xóa tường minh những document được tham chiếu. Với Query by Example, matcher chỉ tự bỏ qua property mang giá trị `null`; `level` (`int`) và `active` (`boolean`) không thể `null` nên nếu không nằm trong `withIgnorePaths()` chúng được đưa vào matcher với giá trị mặc định (0 và `false`). Truy vấn sinh ra vì thế có thêm điều kiện trên hai property này và trả về kết quả khác với ý định.",
    k: [
      "`Address` không bị xóa theo: `save` và `delete` không cascade giữa các document",
      "Phải lưu hoặc xóa tường minh document được tham chiếu bằng `@DBRef`",
      "Property nguyên thủy không bị bỏ qua sẽ vào matcher với giá trị mặc định (0, `false`), làm đổi truy vấn",
    ],
  },
  "jp-w13-1": {
    a: "Vì các thao tác với JPA cần mang tính transaction, kể cả thao tác chỉ đọc: mọi test trong `HibernateOGMTest`, dù chỉ gọi `entityManager.find()` hay chạy một truy vấn JPQL `SELECT`, đều bắt đầu bằng `entityManager.getTransaction().begin()` và kết thúc bằng `commit()`; Hibernate OGM cũng vì thế cần một hiện thực JTA (`jbossjta`) để hỗ trợ transaction. Khi chuyển từ MongoDB sang Neo4j phải đổi đúng hai thứ ở mức cấu hình: thay dependency Hibernate OGM MongoDB bằng Hibernate OGM Neo4j, và đổi cấu hình persistence unit trong `persistence.xml` từ MongoDB sang Neo4j. Mã Java định nghĩa entity và mã JPA/JPQL tương tác với cơ sở dữ liệu giữ nguyên không đổi, đó chính là hiệu quả của Hibernate OGM.",
    k: [
      "Thao tác JPA cần mang tính transaction, kể cả `find()` và truy vấn JPQL chỉ đọc",
      "Đổi dependency Hibernate OGM MongoDB sang Hibernate OGM Neo4j",
      "Đổi cấu hình persistence unit (`persistence.xml`) từ MongoDB sang Neo4j",
      "Mã entity và JPA/JPQL giữ nguyên không đổi",
    ],
  },
  "jp-w13-2": {
    a: "`querydsl-apt` chỉ cần lúc build, khi Maven sinh ra các Q-type từ entity bằng annotation processor; sau đó nó không còn cần nữa. Scope `provided` thể hiện đúng điều đó: dependency có mặt khi build nhưng không được đưa vào artifact của ứng dụng, nên artifact cuối cùng không mang theo thư viện thừa. `fetchOne()` cố lấy một phần tử duy nhất từ cơ sở dữ liệu: nó trả về `null` nếu không có phần tử nào thỏa điều kiện, và ném `NonUniqueResultException` nếu có nhiều hơn một phần tử thỏa; khi truy vấn có thể khớp nhiều bản ghi thì dùng `fetch()` để lấy danh sách.",
    k: [
      "`querydsl-apt` chỉ cần lúc build để sinh Q-type",
      "Scope `provided` nên dependency không được đóng gói vào artifact của ứng dụng",
      "`fetchOne()` trả về `null` khi không có kết quả",
      "`fetchOne()` ném `NonUniqueResultException` khi có nhiều hơn một kết quả",
    ],
  },
  "jp-w13-3": {
    a: "Mệnh đề DML của Querydsl trong JPA không tính tới các quy tắc cascade ở mức JPA (và cũng không tương tác chi tiết với second-level cache), nên thuộc tính `cascade` của `@OneToMany` trên `bids` trong `User` bị bỏ qua khi xóa bằng `queryFactory.delete(...)`. Vì vậy phải chọn user rồi xóa thủ công các `Bid` của họ bằng một truy vấn `delete` trên `QBid.bid` trước, sau đó mới xóa `User`; nếu xóa bằng `userRepository.delete(...)` thì cascade lại được tính đến đúng cách. Kim tự tháp kiểm thử từ thấp lên cao gồm unit testing, integration testing, system testing và acceptance testing. Kiểm thử ứng dụng persistence thuộc mức integration, vì nó kết hợp mã của ứng dụng với tương tác cơ sở dữ liệu và phụ thuộc vào cách cơ sở dữ liệu hoạt động, không còn là kiểm thử một phương thức hay class tách biệt.",
    k: [
      "Mệnh đề DML của Querydsl bỏ qua quy tắc cascade của JPA",
      "Phải xóa thủ công các `Bid` của user trước rồi mới xóa `User`",
      "Bốn mức: unit, integration, system, acceptance testing",
      "Test persistence thuộc mức integration vì phụ thuộc vào tương tác với cơ sở dữ liệu",
    ],
  },
  "jp-w13-4": {
    a: "Không bị rollback theo. `Propagation.REQUIRES_NEW` tạm dừng transaction đang chạy của test, bắt đầu một transaction mới và commit nó độc lập; sau đó chỉ transaction của test bị rollback (mặc định, nhờ `TransactionalTestExecutionListener`), còn dữ liệu của phương thức kia đã nằm lại trong cơ sở dữ liệu. Hệ quả là ở lần chạy thứ hai của `@RepeatedTest`, test gặp bản ghi đã tồn tại từ lần trước và thất bại. Với `@TestExecutionListeners`, một khi khai listener riêng mà không có `mergeMode = MergeMode.MERGE_WITH_DEFAULTS`, các listener mặc định không còn được đăng ký tự động; mất `DependencyInjectionTestExecutionListener` nên không có dependency injection cho instance test, các field `@Autowired` như `userRepository` là `null` và test thất bại với `NullPointerException`.",
    k: [
      "`REQUIRES_NEW` tạm dừng transaction của test và commit transaction riêng, không bị rollback theo",
      "Lần lặp thứ hai gặp dữ liệu đã commit từ lần trước nên thất bại",
      "Thiếu `MERGE_WITH_DEFAULTS` thì các listener mặc định không còn được đăng ký",
      "Mất `DependencyInjectionTestExecutionListener` nên field `@Autowired` là `null`, gây `NullPointerException`",
    ],
  },
};
