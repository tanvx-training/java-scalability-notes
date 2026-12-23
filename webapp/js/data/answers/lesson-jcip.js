// Đáp án mẫu cho câu tự kiểm — track Đọc Java Concurrency in Practice (jcip).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "jc-w1-1": {
    a: "Thread safety gắn với việc **chạy đúng** (correctness): một class là thread-safe nếu nó hoạt động đúng khi được truy cập từ nhiều thread, bất kể runtime lập lịch hay xen kẽ (interleave) các thread đó thế nào, và không cần thêm synchronization hay điều phối nào từ phía calling code. Chạy đúng nghĩa là tuân theo specification, tức giữ được các invariant và postcondition, chứ không phải không ném exception hay chạy lâu nay chưa hỏng. `StatelessFactorizer` an toàn vì nó stateless: không có field nào và không tham chiếu field của class khác, state tạm thời của mỗi lần tính chỉ nằm trong local variable trên stack của thread đang chạy. Hai thread không share state nào nên không thể ảnh hưởng kết quả của nhau, vì vậy không có gì cần `synchronized`.",
    k: [
      "Thread-safe là hoạt động đúng bất kể runtime lập lịch hay interleave các thread ra sao, không cần calling code tự synchronize",
      "Đúng nghĩa là giữ được invariant và postcondition theo specification, không phải chỉ là không ném exception",
      "`StatelessFactorizer` không có field; state tạm chỉ nằm trên stack riêng của từng thread nên không có gì bị share",
    ],
  },
  "jc-w1-2": {
    a: "Thao tác không atomic là `++count` trên field `long`: cú pháp gọn khiến nó trông như một hành động, nhưng thực chất là chuỗi **ba operation rời rạc** kiểu read-modify-write: đọc giá trị hiện tại, cộng một, rồi ghi giá trị mới trở lại. Hai thread xen kẽ nhau giữa các bước này có thể cùng đọc một giá trị và làm mất một lần tăng (lost update). `LazyInitRace` thì dính race condition dạng check-then-act: `getInstance` kiểm tra `instance` có `null` không rồi mới tạo và gán. Nếu thread B kiểm tra khi thread A đã thấy `null` nhưng chưa kịp gán xong `instance`, B cũng thấy `null` và tạo thêm một `ExpensiveObject` nữa, nên hai caller nhận về hai instance khác nhau dù lẽ ra luôn phải là một.",
    k: [
      "`++count` không atomic: gồm ba bước đọc giá trị hiện tại, cộng một, ghi lại (read-modify-write)",
      "Hai thread xen kẽ giữa các bước làm mất lần tăng (lost update)",
      "`LazyInitRace` là check-then-act: cả hai thread cùng thấy `instance` là `null` trước khi bên kia gán xong nên mỗi bên tạo một object",
    ],
  },
  "jc-w1-3": {
    a: "Sách nêu một invariant: tích các thừa số cache trong `lastFactors` phải bằng số cache trong `lastNumber`, và nó bị phá theo hai cách khi dùng hai atomic reference riêng lẻ. Khi ghi, không thể cập nhật cả hai cùng lúc dù mỗi lời gọi `set` đều atomic, nên có một cửa sổ tổn thương mà một biến đã đổi còn biến kia chưa. Khi đọc, giữa hai lần đọc của thread A thì thread B có thể đã đổi cả hai, nên A thấy cặp giá trị không khớp. Các biến cùng tham gia một invariant phải được đọc và ghi trong cùng một atomic operation. Nếu intrinsic lock không reentrant, lời gọi `super.doSomething` từ method `synchronized` của lớp con sẽ **deadlock**: thread đã giữ lock của object, lời gọi sang superclass lại xin đúng lock đó, bị coi là đã có người giữ, và thread chờ vĩnh viễn một lock mà chính nó đang cầm.",
    k: [
      "Invariant: tích các thừa số trong `lastFactors` phải bằng `lastNumber`",
      "Bị phá cả khi ghi (cửa sổ giữa hai lời gọi `set`) lẫn khi đọc (hai lần đọc không đồng thời), dù từng biến atomic",
      "Không reentrant thì `super.doSomething` deadlock: thread chờ mãi lock của chính object mà nó đang giữ",
    ],
  },
  "jc-w1-4": {
    a: "Mỗi method `contains` và `add` của `Vector` chỉ atomic riêng lẻ: lock được lấy rồi nhả trong từng lời gọi, nên giữa lúc `contains` trả về và lúc `add` chạy, một thread khác có thể chen vào thêm đúng phần tử đó. Put-if-absent là một compound action kiểu check-then-act, muốn atomic thì phải có thêm locking bao quanh cả chuỗi hai lời gọi. Về annotation, `@GuardedBy(\"this\")` nghĩa là field hay method được bảo vệ bởi intrinsic lock của chính object chứa nó. Còn `@GuardedBy(\"fieldName\")` chỉ lock gắn với object mà field mang tên đó tham chiếu tới: là intrinsic lock của object ấy nếu field không tham chiếu tới một `Lock`, hoặc là `Lock` tường minh nếu field tham chiếu tới một `Lock`.",
    k: [
      "`contains` và `add` chỉ atomic từng cái; thread khác chen được vào giữa hai lời gọi",
      "Put-if-absent là compound action check-then-act, cần thêm locking bao cả chuỗi",
      "`@GuardedBy(\"this\")`: intrinsic lock của object chứa field hay method đó",
      "`@GuardedBy(\"fieldName\")`: lock của object mà field đó tham chiếu, intrinsic lock hoặc một `Lock` tường minh",
    ],
  },
  "jc-w2-1": {
    a: "Vì không có synchronization, không có bảo đảm nào rằng giá trị `ready` do main thread ghi sẽ nhìn thấy được từ reader thread: reader có thể mãi thấy giá trị stale `false` nên quay vòng không dừng. In ra số không là một hậu quả khác, do reordering: phép ghi vào `ready` có thể hiện ra với reader trước phép ghi vào `number`. Chỉ được dùng `volatile` thay cho lock khi cả ba điều kiện cùng đúng: thao tác ghi vào biến không phụ thuộc giá trị hiện tại của nó (hoặc bảo đảm chỉ một thread duy nhất từng cập nhật biến); biến không tham gia invariant nào với các state variable khác; và không cần locking vì bất kỳ lý do nào khác khi truy cập biến. `volatile` chỉ bảo đảm visibility, không làm `count++` thành atomic.",
    k: [
      "Thiếu synchronization nên phép ghi `ready` có thể không bao giờ nhìn thấy được từ reader thread, nó lặp mãi với giá trị stale",
      "Ghi không phụ thuộc giá trị hiện tại của biến, hoặc chỉ một thread duy nhất từng cập nhật",
      "Biến không tham gia invariant với state variable khác",
      "Không cần locking vì lý do nào khác khi truy cập biến",
    ],
  },
  "jc-w2-2": {
    a: "Alien method là method mà hành vi không được class của mình đặc tả đầy đủ: method của class khác, hoặc method có thể override (không `private`, không `final`) trong chính class đó. Vì không biết code nào thực sự sẽ chạy, không thể chắc nó không publish object ấy hay giữ lại một tham chiếu để sau này dùng từ thread khác, nên truyền object cho nó phải coi là đã publish. `ConnectionHolder` giải quyết việc một JDBC connection có thể không thread-safe: một `Connection` toàn cục dùng chung trong ứng dụng multithreaded mà không điều phối thêm thì không thread-safe. Lưu connection trong `ThreadLocal` khiến mỗi thread có connection của riêng mình, nên không còn share giữa các thread mà vẫn khỏi phải truyền `Connection` vào mọi method.",
    k: [
      "Alien method: hành vi không do class mình đặc tả (method của class khác hoặc method override được)",
      "Không kiểm soát được nó có publish hay giữ lại tham chiếu để dùng từ thread khác, nên phải coi là đã publish",
      "`Connection` toàn cục dùng chung không thread-safe vì JDBC connection có thể không thread-safe",
      "`ThreadLocal` cho mỗi thread một connection riêng, không còn share",
    ],
  },
  "jc-w2-3": {
    a: "`ThreeStooges` immutable vì thỏa đủ ba điều kiện dù `Set` bên trong là mutable: thiết kế của class khiến `Set` đó không thể bị sửa sau khi construct vì nó không bao giờ bị để lộ ra ngoài; tham chiếu `stooges` là `final` nên toàn bộ state được tiếp cận qua một field `final`; và object được construct đúng cách vì constructor không để `this` escape. `OneValueCache` gộp số và mảng thừa số vào **một immutable holder object**, rồi `VolatileCachedFactorizer` giữ nó qua một field `volatile` duy nhất. Muốn đổi cache thì tạo holder mới và gán một tham chiếu; mỗi code path chỉ đọc field `cache` đúng một lần nên luôn thấy một cặp số và thừa số khớp nhau. Hai `AtomicReference` riêng lẻ thì có cửa sổ mà một biến đã đổi còn biến kia chưa.",
    k: [
      "`Set` không thể bị sửa sau khi construct và không bị lộ ra ngoài; `stooges` là `final`; `this` không escape",
      "`OneValueCache` gộp số và các thừa số vào một immutable holder object",
      "Chỉ còn một tham chiếu `volatile` để đọc hoặc gán, thay cho hai biến rời rạc phải cập nhật cùng lúc",
    ],
  },
  "jc-w2-4": {
    a: "Một object được construct đúng cách có thể publish an toàn bằng bốn cách: khởi tạo tham chiếu tới nó từ một static initializer; lưu tham chiếu vào một field `volatile` hoặc một `AtomicReference`; lưu tham chiếu vào một field `final` của một object được construct đúng cách; hoặc lưu tham chiếu vào một field được một lock bảo vệ đúng cách (đặt vào thread-safe collection như `Vector` hay `synchronizedList` thỏa cách cuối). `Date` về kỹ thuật là mutable, nhưng nếu không bị sửa sau khi đưa vào `Map` thì nó là **effectively immutable**: chỉ cần được publish an toàn, sau đó mọi thread dùng được mà không cần synchronization bổ sung. Với `synchronizedMap`, synchronization của map đã đủ để publish các `Date` an toàn. Nếu `Date` còn bị sửa thì nó là mutable: phải publish an toàn và thêm nữa phải thread-safe hoặc được lock bảo vệ.",
    k: [
      "Bốn idiom: static initializer; field `volatile` hoặc `AtomicReference`; field `final` của object construct đúng cách; field được lock bảo vệ",
      "`Date` không bị sửa sau khi publish là effectively immutable",
      "Effectively immutable chỉ cần safe publication, sau đó không cần synchronization bổ sung",
      "Mutable object cần safe publication cộng thread-safe hoặc được lock bảo vệ",
    ],
  },
  "jc-w3-1": {
    a: "Ba việc là: xác định các biến tạo nên state của object; xác định các invariant ràng buộc những state variable đó; và thiết lập một policy quản lý truy cập concurrent vào state của object (synchronization policy). `ServletContext` minh họa split ownership vì nó là dịch vụ chứa object giống `Map`: servlet container sở hữu state của hạ tầng chứa, nên object `ServletContext` do container hiện thực phải thread-safe và servlet không cần synchronization khi gọi `setAttribute` hay `getAttribute`. Còn những object được lưu vào đó thuộc sở hữu của ứng dụng, container chỉ giữ hộ; ứng dụng phải tự bảo đảm chúng được share an toàn, tức thread-safe, effectively immutable, hoặc được một lock bảo vệ tường minh.",
    k: [
      "Xác định biến tạo nên state, xác định invariant ràng buộc chúng, thiết lập policy quản lý truy cập concurrent",
      "Container sở hữu hạ tầng chứa: `ServletContext` phải thread-safe, gọi `setAttribute`/`getAttribute` không cần synchronize",
      "Object lưu bằng `setAttribute` thuộc sở hữu ứng dụng, ứng dụng tự lo share an toàn",
    ],
  },
  "jc-w3-2": {
    a: "`PersonSet` thread-safe nhờ kết hợp instance confinement với locking: `mySet` là `private` và không bao giờ escape nên `HashSet` bị confine trong `PersonSet`; code path duy nhất chạm tới nó là `addPerson` và `containsPerson`, cả hai đều acquire lock trên `PersonSet`. Toàn bộ state vì thế được một intrinsic lock bảo vệ nhất quán. Trong vehicle tracker bản monitor, `unmodifiableMap` chỉ bảo vệ **collection** khỏi bị sửa chứ không ngăn caller sửa các `MutablePoint` mutable, không thread-safe nằm bên trong, tức state sẽ bị truy cập ngoài lock của tracker. Điền `HashMap` mới bằng copy constructor cũng không được vì chỉ sao chép tham chiếu tới point. `deepCopy` phải tạo bản sao của từng `MutablePoint` để cả `Map` lẫn các point gốc không bao giờ được publish.",
    k: [
      "`HashSet` là `private`, không escape, nên bị confine trong `PersonSet`",
      "Chỉ `addPerson` và `containsPerson` chạm tới nó, đều giữ intrinsic lock của `PersonSet`",
      "`unmodifiableMap` chỉ chặn sửa collection, không chặn caller sửa các `MutablePoint` bên trong",
      "Phải sao chép từng point để `Map` và các point gốc không bao giờ bị publish",
    ],
  },
  "jc-w3-3": {
    a: "`lower` và `upper` **không độc lập**: chúng bị ràng buộc bởi invariant `lower <= upper`, còn `setLower` và `setUpper` là các chuỗi check-then-act không được lock nào làm cho atomic. Với range (0, 10), một thread gọi `setLower(5)` và thread khác gọi `setUpper(4)` có thể cùng qua được phép kiểm tra rồi cùng ghi, để lại (5, 4) là trạng thái không hợp lệ; delegation cho `AtomicInteger` vì thế không đủ, cần một lock chung bảo vệ cả hai biến. Một state variable thread-safe chỉ được publish an toàn khi thêm hai điều: nó không tham gia bất kỳ invariant nào ràng buộc giá trị của nó, và không có chuyển đổi state bị cấm ở bất kỳ operation nào của nó. Danh sách listener của `VisualComponent` publish được, còn field `value` của `Counter` thì không.",
    k: [
      "Hai biến bị ràng buộc bởi invariant `lower <= upper` nên không độc lập",
      "`setLower`/`setUpper` là check-then-act không atomic: (0, 10) có thể thành (5, 4)",
      "Điều kiện publish: không tham gia invariant nào ràng buộc giá trị của nó",
      "Và không có chuyển đổi state bị cấm ở bất kỳ operation nào của nó",
    ],
  },
  "jc-w3-4": {
    a: "`putIfAbsent` của `ListHelper` synchronize trên **sai lock**: method `synchronized` dùng intrinsic lock của object `ListHelper`, trong khi `List` nền tảng bảo vệ state của nó bằng một lock khác, chắc chắn không phải lock của `ListHelper`. Các operation khác trên list vì thế vẫn chen được vào giữa bước kiểm tra và bước thêm, nên `putIfAbsent` không atomic so với chúng và chỉ tạo ảo giác về synchronization. Bản đúng dùng client-side locking trên chính object `list`, tức đúng lock mà list dùng để bảo vệ state. Về tài liệu, những bảo đảm thread safety của class viết cho **client** của nó, còn synchronization policy (chẳng hạn biến nào được lock nào bảo vệ, ghi bằng `@GuardedBy`) viết cho **người bảo trì**.",
    k: [
      "Method `synchronized` khóa trên `ListHelper`, không phải lock mà `List` nền tảng dùng",
      "Operation khác trên list vẫn chen vào được nên `putIfAbsent` không atomic so với chúng",
      "Bảo đảm thread safety: viết cho client của class",
      "Synchronization policy: viết cho người bảo trì",
    ],
  },
  "jc-w4-1": {
    a: "Trong `getLast`, lời gọi `size` (bước check, tính chỉ số phần tử cuối) và lời gọi `get` ngay sau (bước act) tạo thành chuỗi check-then-act. Mỗi lời gọi atomic riêng lẻ, nhưng nếu thread khác chạy `deleteLast` chen vào giữa thì `Vector` co lại, chỉ số vừa tính hết hợp lệ và `get` ném `ArrayIndexOutOfBoundsException`. Synchronized collection bảo vệ mọi method bằng lock trên chính object collection, nên giữ lock của `Vector` bao quanh cả hai lời gọi (client-side locking) bảo đảm kích thước không đổi giữa `size` và `get`. Còn phép nối chuỗi với một collection bị compiler biến thành `StringBuilder.append(Object)`, gọi `toString` của collection, và `toString` của collection chuẩn tự **duyệt** qua các phần tử. Nếu thread khác sửa collection lúc đó mà code in log không giữ lock, iterator ẩn này ném `ConcurrentModificationException`.",
    k: [
      "`size` rồi `get` là check-then-act; `deleteLast` chen giữa làm chỉ số hết hợp lệ",
      "`Vector` tự khóa trên chính nó, nên giữ lock của `Vector` quanh cả hai lời gọi làm chuỗi này atomic",
      "Nối chuỗi gọi `toString` của collection, và `toString` duyệt collection bằng iterator ẩn",
      "Collection bị sửa đồng thời trong lúc duyệt không giữ lock thì ném `ConcurrentModificationException`",
    ],
  },
  "jc-w4-2": {
    a: "`ConcurrentHashMap` dùng **lock striping**, một cơ chế locking mịn hơn thay cho một lock chung trên mọi method: vô số thread đọc truy cập đồng thời, thread đọc chạy đồng thời với thread ghi, và một số giới hạn thread ghi sửa map đồng thời. Cái giá là semantics của các method thao tác trên toàn bộ map, cụ thể `size` và `isEmpty`, bị làm yếu đi: kết quả chỉ là ước lượng vì có thể lỗi thời ngay khi tính xong; ngoài ra không thể lock map để truy cập độc quyền. `CopyOnWriteArrayList` chỉ hợp lý khi duyệt phổ biến hơn nhiều so với sửa đổi, như danh sách listener của hệ thống thông báo sự kiện. Mỗi lần sửa nó tạo và republish một bản sao mới của mảng nền tảng nên ghi đắt, bù lại việc duyệt không cần lock hay copy và không ném `ConcurrentModificationException`.",
    k: [
      "Lock striping thay cho một lock chung: nhiều thread đọc và một số thread ghi chạy đồng thời",
      "Đánh đổi ở `size` và `isEmpty`: chỉ trả về ước lượng",
      "`CopyOnWriteArrayList` hợp khi duyệt phổ biến hơn nhiều so với sửa đổi",
      "Mỗi lần sửa phải sao chép cả mảng nền tảng; duyệt thì không cần lock và không ném `ConcurrentModificationException`",
    ],
  },
  "jc-w4-3": {
    a: "Bounded queue điều tiết những hoạt động có nguy cơ tạo ra nhiều công việc hơn mức xử lý được: khi queue đầy, `put` block producer, cho consumer thời gian bắt kịp vì producer đang block không thể tạo thêm việc, nhờ đó chương trình bền hơn trước quá tải. Với unbounded queue, `put` không bao giờ block; nếu producer liên tục nhanh hơn consumer thì work item chất đống không giới hạn và cuối cùng ứng dụng hết bộ nhớ, nên giả định consumer luôn theo kịp là công thức để phải kiến trúc lại hệ thống sau này. Trong một `Runnable` không thể ném tiếp `InterruptedException`, phải bắt nó rồi **khôi phục interrupted status** bằng cách gọi `interrupt` trên thread hiện tại (`Thread.currentThread().interrupt()`), để code cao hơn trên call stack còn thấy interrupt đã xảy ra.",
    k: [
      "Queue đầy thì `put` block producer, điều tiết lượng việc và cho consumer bắt kịp",
      "Unbounded queue với producer nhanh hơn: work item chất đống, ứng dụng hết bộ nhớ",
      "Bắt `InterruptedException` rồi gọi `interrupt` trên thread hiện tại để khôi phục interrupted status",
      "Mục đích: code cao hơn trên call stack vẫn biết interrupt đã xảy ra",
    ],
  },
  "jc-w4-4": {
    a: "Latch là để chờ **sự kiện**, barrier là để chờ **các thread khác**: với barrier, tất cả thread phải cùng tới điểm barrier thì mới được đi tiếp; latch đã tới trạng thái kết thúc thì không reset được, còn `CyclicBarrier` dùng lại được cho vòng sau. `Memoizer3` lưu `Future<V>` trong `ConcurrentHashMap` nên thread đến sau chờ phép tính đang chạy, nhưng khối `if` trong `compute` vẫn là chuỗi check-then-act không atomic: hai thread gọi `compute` với cùng đối số gần như cùng lúc có thể cùng thấy cache chưa có, cùng tạo `FutureTask` và cùng tính. Cửa sổ này nhỏ hơn nhiều so với ở `Memoizer2` nhưng chưa đóng, vì put-if-absent trên map nền tảng không thể làm cho atomic bằng locking. Bản `Memoizer` cuối đóng nó bằng method atomic `putIfAbsent` của `ConcurrentMap`.",
    k: [
      "Latch chờ sự kiện; barrier chờ các thread khác cùng tới điểm barrier",
      "`Memoizer3`: khối `if` trong `compute` là check-then-act không atomic, hai thread vẫn có thể cùng bắt đầu tính một giá trị",
      "Bản cuối dùng `putIfAbsent` của `ConcurrentMap` để đóng cửa sổ",
    ],
  },
  "jc-w5-1": {
    a: "`SingleThreadWebServer` chỉ có một thread, nên khi thread đó block chờ socket I/O, file I/O hay database của một request thì không còn thread nào khác dùng CPU: CPU nằm không trong lúc các request khác vẫn phải chờ, tức mức sử dụng tài nguyên rất kém và server tỏ ra không phản hồi. Với thread-per-task, số thread chỉ bị chặn bởi tốc độ người dùng ở xa ném HTTP request vào server. Thread tốn chi phí tạo và hủy, tốn bộ nhớ, và nền tảng có giới hạn số thread; chạm giới hạn đó thường là `OutOfMemoryError`, rất rủi ro khi cố khôi phục. Một người dùng độc hại, hoặc đủ nhiều người dùng bình thường, có thể đẩy tải qua ngưỡng và làm server crash thay vì chậm dần, trong khi lỗi này trông ổn lúc prototype và chỉ lộ ra khi chịu tải nặng. Cách tránh là đặt giới hạn số thread được tạo.",
    k: [
      "Thread duy nhất block chờ I/O thì CPU nằm không, các request khác không được xử lý",
      "Số thread chỉ bị giới hạn bởi tốc độ request từ bên ngoài, ứng dụng không tự kiểm soát",
      "Chạm giới hạn thread của nền tảng thì `OutOfMemoryError`, server crash thay vì suy giảm êm ái",
      "Người dùng độc hại hoặc đủ nhiều người dùng bình thường đều gây ra được",
    ],
  },
  "jc-w5-2": {
    a: "Một hiện thực `Executor` thường tạo thread để xử lý task, mà JVM không thể thoát cho đến khi mọi thread không phải daemon đã kết thúc; không tắt executor thì các thread của nó vẫn sống và giữ JVM lại. Với `Timer`, thread duy nhất của nó không bắt exception, nên một unchecked exception từ một `TimerTask` kết thúc luôn timer thread; `Timer` không hồi sinh thread mà nhầm tưởng toàn bộ `Timer` đã bị hủy. Các `TimerTask` đã lập lịch nhưng chưa chạy sẽ không bao giờ chạy, task mới không lập lịch được: caller kế tiếp nhận `IllegalStateException` với nội dung Timer already cancelled. Về `ScheduledThreadPoolExecutor`, sách chỉ nói nó xử lý đúng cách những task hư hỏng, và cho cung cấp nhiều thread thay vì một, nên là thứ thay thế `Timer` từ Java 5.0.",
    k: [
      "JVM chỉ thoát khi mọi thread không phải daemon kết thúc; thread của executor chưa tắt giữ JVM lại",
      "Unchecked exception giết timer thread, `Timer` tưởng nhầm mình đã bị hủy",
      "`TimerTask` đã lập lịch không bao giờ chạy; gửi task mới nhận `IllegalStateException`",
      "`ScheduledThreadPoolExecutor` xử lý đúng cách task hư hỏng và dùng được nhiều thread",
    ],
  },
  "jc-w5-3": {
    a: "Nếu task kết thúc bằng cách ném exception, `Future.get` ném lại exception đó bọc trong một `ExecutionException`, và exception gốc lấy ra bằng `getCause`; nếu task bị hủy, `get` ném `CancellationException`. Còn khi task chưa xong thì `get` block cho đến khi nó hoàn tất. Với hai task A và B chia cho hai worker mà A mất gấp mười lần thời gian của B, toàn bộ quá trình chỉ nhanh hơn **9%**: chạy tuần tự mất 11 phần thời gian, chạy song song vẫn mất 10 phần vì phải chờ A. Song song hóa các task không đồng nhất, kích thước chênh lệch vì thế thu được rất ít, lại còn phải trả chi phí điều phối giữa các worker; với hai thread thì mức tăng tốc tối đa cũng chỉ là gấp đôi.",
    k: [
      "Task ném exception: `get` ném `ExecutionException` bọc exception gốc (lấy bằng `getCause`)",
      "Task bị hủy: `get` ném `CancellationException`",
      "A lâu gấp mười B, chia hai worker: chỉ tăng tốc 9%",
    ],
  },
  "jc-w5-4": {
    a: "`CompletionService` kết hợp chức năng của một `Executor` và một `BlockingQueue`: gửi các task `Callable` vào để thực thi, rồi dùng `take` và `poll` kiểu queue để lấy kết quả đã hoàn tất, đóng gói dưới dạng `Future`, ngay khi chúng sẵn sàng. `ExecutorCompletionService` bọc mỗi task được gửi bằng một `QueueingFuture`, subclass của `FutureTask` override method `done` (được gọi khi phép tính hoàn tất) để đặt kết quả lên `BlockingQueue` nội bộ. Phiên bản có timeout của `invokeAll` trả về khi một trong ba điều xảy ra: tất cả task đã hoàn tất, thread gọi bị interrupt, hoặc timeout hết hạn. Task nào chưa hoàn tất khi timeout hết hạn đều bị hủy, nên lúc `invokeAll` trả về mỗi task hoặc đã hoàn tất bình thường hoặc đã bị hủy; client phân biệt bằng `get` hoặc `isCancelled`.",
    k: [
      "`CompletionService` kết hợp một `Executor` với một `BlockingQueue`",
      "`QueueingFuture` override `done` của `FutureTask` để đặt kết quả lên queue",
      "`invokeAll` có timeout trả về khi mọi task xong, thread gọi bị interrupt, hoặc hết timeout",
      "Task chưa hoàn tất khi hết timeout thì bị hủy",
    ],
  },
  "jc-w6-1": {
    a: "Chỉ code **hiện thực interruption policy của một thread** mới được nuốt một yêu cầu interruption. `PrimeProducer` làm vậy vì biết thread của nó sắp kết thúc, không còn code nào cao hơn trên call stack cần biết về interruption. Hầu hết code task và thư viện không biết mình chạy trong thread nào và không sở hữu thread đó; nuốt interrupt là tước mất bằng chứng mà code phía trên cần, nên phải lan truyền `InterruptedException` hoặc khôi phục interrupted status bằng cách gọi lại `interrupt`. `timedRun` bản đầu chạy task trong calling thread và lập lịch một task hủy để interrupt thread đó, trong khi nó có thể được gọi từ thread bất kỳ nên không thể biết interruption policy của thread ấy. Nếu task xong trước timeout, task hủy vẫn có thể nổ sau khi `timedRun` đã trả về và interrupt một đoạn code không ai biết trước.",
    k: [
      "Chỉ code hiện thực interruption policy của thread mới được nuốt, như `PrimeProducer` biết thread sắp kết thúc",
      "Code khác không sở hữu thread: nuốt là làm mất bằng chứng interrupt của code cao hơn trên call stack",
      "`timedRun` interrupt calling thread mà không biết interruption policy của nó",
      "Task hủy có thể nổ sau khi `timedRun` đã trả về, interrupt code không liên quan",
    ],
  },
  "jc-w6-2": {
    a: "Các thread thực thi task do những hiện thực `Executor` chuẩn tạo ra hiện thực sẵn một interruption policy cho phép task bị hủy bằng interruption, nên gọi `cancel(true)` qua `Future` của task là an toàn. Interrupt trực tiếp một thread của pool thì không nên, vì không biết task nào đang chạy trong thread đó vào lúc yêu cầu interrupt được gửi đi. Interruption không có tác dụng gì ngoài việc đặt interrupted status khi thread đang block trong **socket I/O đồng bộ** (`read`, `write` của `java.io`) hoặc đang **chờ acquire một intrinsic lock**. `ReaderThread` override `interrupt` để vừa gửi interrupt chuẩn vừa **đóng socket nền tảng**; đóng socket khiến thread đang block trong `read` hay `write` ném `SocketException` và dừng lại. Với intrinsic lock thì không làm gì được, chỉ có `lockInterruptibly` của `Lock` tường minh mới chờ lock mà vẫn phản ứng với interrupt.",
    k: [
      "Thread của `Executor` chuẩn có sẵn interruption policy cho phép hủy task bằng interrupt",
      "Interrupt thẳng thread của pool thì không biết task nào đang chạy trong đó; chỉ hủy qua `Future`",
      "Interrupt vô tác dụng với socket I/O đồng bộ và với việc chờ intrinsic lock",
      "`ReaderThread` override `interrupt` để đóng socket nền tảng, khiến `read`/`write` ném `SocketException`",
    ],
  },
  "jc-w6-3": {
    a: "Interrupt để logger thread thoát chỉ hủy được phía consumer và là một shutdown đột ngột: các thông điệp còn chờ trong queue bị bỏ mất, và quan trọng hơn, những producer đang block trong `log` vì queue đầy sẽ không bao giờ được bỏ block. Hủy một hoạt động producer-consumer đòi hỏi hủy cả producer lẫn consumer, mà producer ở đây không phải thread chuyên dụng. Vá bằng cờ shutdown vẫn có race condition check-then-act: producer thấy service chưa tắt rồi vẫn đưa thông điệp vào queue sau khi shutdown. Poison pill chỉ hoạt động khi **số producer và consumer đã biết trước** (nhiều producer thì mỗi producer đặt một viên và consumer dừng khi nhận đủ số viên; nhiều consumer thì mỗi producer đặt số viên bằng số consumer), và chỉ đáng tin cậy với **queue không giới hạn** (unbounded).",
    k: [
      "Thông điệp còn chờ trong queue bị mất",
      "Producer đang block trong `log` vì queue đầy không bao giờ được bỏ block",
      "Poison pill cần biết trước số producer và consumer",
      "Poison pill chỉ đáng tin cậy với queue unbounded",
    ],
  },
  "jc-w6-4": {
    a: "Exception ném ra từ task chỉ tới được uncaught exception handler khi task được gửi bằng `execute`. Với `submit`, mọi exception task ném ra, checked hay không, được coi là một phần **trạng thái trả về** của task: nó được giữ lại cùng `Future` và chỉ lộ ra khi gọi `Future.get`, lúc đó được ném lại bọc trong `ExecutionException`; không ai gọi `get` thì lỗi trôi qua âm thầm. Khi JVM dừng, mọi daemon thread còn lại bị bỏ mặc: khối `finally` không được thực thi, stack không được unwind, JVM chỉ đơn giản thoát. Vì rất ít hoạt động có thể bị bỏ dở bất kỳ lúc nào mà không cần dọn dẹp, daemon thread phải dùng dè dặt và đặc biệt nguy hiểm với task có I/O; nó hợp với việc dọn dẹp nền như xóa entry hết hạn khỏi cache trong bộ nhớ, và không thay được việc quản lý vòng đời service đúng đắn.",
    k: [
      "Chỉ exception của task gửi bằng `execute` mới tới uncaught exception handler",
      "Với `submit`, exception là một phần trạng thái trả về, `Future.get` ném lại bọc trong `ExecutionException`",
      "JVM dừng thì daemon thread bị bỏ mặc: `finally` không chạy, stack không unwind",
      "Dùng dè dặt vì ít việc bỏ dở được mà không cần dọn dẹp; rất nguy hiểm với task có I/O",
    ],
  },
  "jc-w7-1": {
    a: "`RenderPageTask` gửi thêm hai task lấy header và footer tới **cùng executor** rồi chờ kết quả của chúng. Executor single-threaded chỉ có một thread, và thread đó đang chạy chính `RenderPageTask`: hai task con nằm trên work queue cho đến khi task thứ nhất hoàn tất, nhưng task thứ nhất không bao giờ hoàn tất vì đang block chờ hai task con. Đó là **thread starvation deadlock**, cũng có thể xảy ra ở pool lớn hơn khi mọi thread đều đang chờ task còn nằm trên queue. Với JDBC connection pool mười connection mà mỗi task cần một connection, thread pool thực chất chỉ có **mười** thread dù cấu hình lớn hơn, vì các task vượt quá mười sẽ block chờ connection. Đây là giới hạn ngầm do ràng buộc về tài nguyên khác, nằm ngoài kích thước pool khai báo tường minh.",
    k: [
      "Task cha gửi task con tới cùng executor rồi block chờ kết quả",
      "Thread duy nhất bị task cha chiếm, task con nằm mãi trên work queue: thread starvation deadlock",
      "Kích thước hiệu dụng chỉ còn mười thread, vì task thứ mười một trở đi block chờ connection",
    ],
  },
  "jc-w7-2": {
    a: "Các task đó nằm chờ trong queue và **không được thực thi cho đến khi queue đầy**. Khi pool đã ở core size (ở đây là không), `ThreadPoolExecutor` chỉ tạo thread mới nếu work queue đầy; với core size bằng không và queue có sức chứa bất kỳ thì chưa có thread nào được tạo để chạy task. Policy caller-runs không loại bỏ task cũng không ném exception mà chạy task vừa gửi ngay trong thread gọi `execute`. Thread đó bận chạy task nên chưa gửi thêm được task mới, worker có thời gian xử lý phần tồn đọng; trong web server, main thread cũng không gọi `accept` nên request xếp hàng ở tầng TCP. Quá tải nhờ vậy được đẩy dần ra ngoài, từ thread của pool sang work queue, sang ứng dụng, sang tầng TCP rồi tới client, nên hệ thống suy giảm êm ái hơn dưới tải.",
    k: [
      "Task không chạy cho đến khi queue đầy",
      "Vì khi đã ở core size, `ThreadPoolExecutor` chỉ tạo thread mới lúc work queue đầy",
      "Caller-runs chạy task ngay trong thread gọi `execute`, khiến thread đó tạm không gửi thêm task",
      "Quá tải bị đẩy dần ra ngoài: pool, work queue, ứng dụng, tầng TCP, client",
    ],
  },
  "jc-w7-3": {
    a: "Trông như mọi thread đều acquire lock theo cùng thứ tự, nhưng thứ tự lock thực tế **phụ thuộc thứ tự đối số** truyền vào `transferMoney`, mà đối số lại có thể phụ thuộc đầu vào bên ngoài. Nếu thread A chuyển từ X sang Y đúng lúc thread B chuyển từ Y sang X, A giữ lock của X và chờ lock của Y, B giữ lock của Y và chờ lock của X: một lock-ordering deadlock do thứ tự lock động. Cách sửa là áp đặt một thứ tự cố định, ví dụ theo `System.identityHashCode`, kèm một lock phá hòa cho trường hợp trùng hash. Với `Taxi`/`Dispatcher`, dấu hiệu cảnh báo là **một alien method được gọi trong khi đang giữ lock**: `setLocation` giữ lock của `Taxi` rồi gọi `notifyAvailable` cần lock của `Dispatcher`, còn `getImage` giữ lock của `Dispatcher` rồi lấy lock của từng `Taxi`, tức hai thứ tự ngược nhau.",
    k: [
      "Thứ tự lock phụ thuộc thứ tự đối số truyền vào `transferMoney`",
      "Hai thread chuyển tiền ngược chiều nhau (X sang Y và Y sang X) lấy hai lock theo thứ tự ngược nhau",
      "Dấu hiệu cảnh báo: gọi alien method trong khi đang giữ lock",
      "`setLocation` lấy lock `Taxi` rồi `Dispatcher`; `getImage` lấy lock `Dispatcher` rồi `Taxi`",
    ],
  },
  "jc-w7-4": {
    a: "Lùi lại rồi thử lại chỉ dùng được khi **hai lock được acquire cùng nhau**: nếu một lần acquire có timeout thất bại thì release các lock đang giữ, chờ một lúc rồi thử lại, có thể xóa được điều kiện deadlock. Nếu nhiều lock được acquire qua các lời gọi method lồng nhau thì không thể chỉ release lock bên ngoài, kể cả khi biết mình đang giữ nó. Trong ví dụ poison message, hạ tầng nhắn tin rollback transaction khi handler có bug thất bại và đặt thông điệp trở lại đầu hàng đợi, nên handler bị gọi lặp đi lặp lại với cùng kết quả: thread vẫn chạy, không hề bị block, nhưng không bao giờ tiến triển. Nguyên nhân là code khôi phục lỗi quá hăng hái, coi lỗi không thể khôi phục là khôi phục được. Giải pháp sách nêu cho livelock là đưa yếu tố ngẫu nhiên vào cơ chế thử lại: thử lại sau thời gian chờ ngẫu nhiên kèm backoff.",
    k: [
      "Chỉ hoạt động khi hai lock được acquire cùng nhau; lock lấy qua lời gọi method lồng nhau thì không release lock ngoài được",
      "Thông điệp lỗi bị rollback về đầu hàng đợi nên handler chạy lặp mãi: không block nhưng không tiến triển",
      "Gốc rễ: code khôi phục lỗi coi lỗi không thể khôi phục là khôi phục được",
      "Giải pháp cho livelock: thử lại với thời gian chờ ngẫu nhiên và backoff",
    ],
  },
  "jc-w8-1": {
    a: "Ứng dụng nguyên khối, nơi presentation, business logic và persistence đan xen nhau, không chịu độ trễ mạng khi chuyển giao task giữa các tầng, cũng không trả chi phí tách phép tính thành các tầng trừu tượng (overhead xếp hàng, điều phối, sao chép dữ liệu), nên đơn vị công việc đầu tiên chạy nhanh hơn. Nhưng khi nó chạm giới hạn năng lực xử lý thì cực kỳ khó tăng năng lực đáng kể, còn kiến trúc phân tầng mở rộng được bằng cách thêm tài nguyên. Năm câu hỏi: nhanh hơn nghĩa là gì; trong điều kiện nào (tải nhẹ hay nặng, dữ liệu lớn hay nhỏ) cách này thực sự nhanh hơn và có đo để chứng minh không; những điều kiện đó xuất hiện thường xuyên đến đâu; code có khả năng được dùng ở tình huống khác với điều kiện khác không; và đang đánh đổi chi phí ẩn nào, như rủi ro phát triển hay bảo trì.",
    k: [
      "Nguyên khối không có độ trễ mạng giữa các tầng và không tốn overhead xếp hàng, điều phối, sao chép dữ liệu",
      "Chạm giới hạn năng lực thì rất khó tăng thêm; phân tầng mở rộng được bằng cách thêm tài nguyên",
      "Hỏi: nhanh hơn nghĩa là gì, trong điều kiện nào, điều kiện đó thường gặp đến đâu, và có đo được không",
      "Hỏi: code có dùng ở tình huống khác không, và đang đánh đổi chi phí ẩn nào",
    ],
  },
  "jc-w8-2": {
    a: "Với 10% serialization, mức tăng tốc tối đa là **5,3** ở 10 processor (53% mức sử dụng) và **9,2** ở 100 processor (9% mức sử dụng); giới hạn khi số processor tiến tới vô cùng là 1/F, tức gấp mười, và không bao giờ đạt tới. Con số này đến từ định luật Amdahl: tăng tốc tối đa bằng 1/(F + (1−F)/N), với F là phần phải chạy tuần tự và N là số processor. Trong Figure 11.2, `LinkedList` bọc `synchronizedList` bảo vệ toàn bộ state của queue bằng một lock duy nhất, giữ suốt lời gọi `offer` hay `remove`, nên toàn bộ việc chèn hay xóa bị serialize và throughput tụt khi tranh chấp tăng. `ConcurrentLinkedQueue` dùng thuật toán queue nonblocking, cập nhật từng con trỏ liên kết bằng atomic reference, nên chỉ các cập nhật con trỏ riêng lẻ bị serialize; throughput vì thế tăng tiếp tới khi chạm số processor rồi giữ gần như không đổi.",
    k: [
      "10 processor: tăng tốc tối đa 5,3; 100 processor: tối đa 9,2 (giới hạn 1/F là gấp mười)",
      "`LinkedList` đã synchronize: một lock cho toàn bộ state, cả thao tác chèn hay xóa bị serialize",
      "`ConcurrentLinkedQueue`: nonblocking, chỉ cập nhật từng con trỏ liên kết riêng lẻ bị serialize",
    ],
  },
  "jc-w8-3": {
    a: "Trong `getStoogeNames`, tham chiếu duy nhất tới `List` là local variable `stooges`; biến bị stack-confine tự động là thread-local, nên không thread nào khác chạm tới được `Vector` đó. Nhờ escape analysis, JVM xác định tham chiếu này không bao giờ được publish ra heap; sau khi inline các lời gọi, runtime compiler thấy `stooges` và state nội bộ của nó không escape nên loại bỏ được cả bốn lần acquire lock (ba lần `add` và một lần `toString`). Treo một thread vì không lấy được lock kéo theo **hai context switch bổ sung** cùng hoạt động OS và cache đi kèm: lần đầu, thread bị block bị chuyển ra trước khi lượng thời gian của nó hết hạn; lần hai, nó được chuyển vào lại sau khi lock khả dụng. Thread giữ lock cũng chịu phí: khi release, nó phải yêu cầu OS đánh thức thread bị block.",
    k: [
      "`stooges` là local variable, không bao giờ publish ra heap nên `Vector` thực chất là thread-local",
      "Escape analysis cho JVM bỏ cả bốn lần acquire lock (lock elision)",
      "Treo thread tốn hai context switch bổ sung",
      "Một lần bị chuyển ra trước khi hết lượng thời gian, một lần được chuyển vào lại khi lock khả dụng",
    ],
  },
  "jc-w8-4": {
    a: "Cách đơn giản giữ một biến đếm toàn cục, cập nhật ở mỗi `put` và `remove`, để `size` còn O(1); biến đó thành **hot field** vì mọi operation sửa map đều phải truy cập nó, và synchronize truy cập vào counter tái đưa vào vấn đề scalability của exclusive locking dù các chuỗi hash đã dùng lock striping. `ConcurrentHashMap` không giữ biến đếm toàn cục: nó duy trì một field đếm riêng cho mỗi stripe, được lock của stripe đó bảo vệ, và `size` liệt kê các stripe rồi cộng lại. Về pooling, khi thread cấp phát object mới thì cần rất ít điều phối giữa các thread, vì allocator dùng khối cấp phát thread-local. Lấy object từ pool lại cần synchronization trên cấu trúc dữ liệu của pool, tức thread có thể block; block do tranh chấp lock đắt gấp hàng trăm lần một lần cấp phát, nên chỉ một ít tranh chấp do pool cũng thành nút thắt scalability.",
    k: [
      "Biến đếm toàn cục là hot field: mọi operation sửa map phải cập nhật nó, tái đưa vào exclusive locking",
      "`ConcurrentHashMap` giữ field đếm riêng cho mỗi stripe, do lock của stripe bảo vệ; `size` cộng các stripe lại",
      "Cấp phát mới gần như không cần điều phối giữa thread; lấy từ pool cần synchronization nên có thể block",
      "Block do tranh chấp lock đắt gấp hàng trăm lần một lần cấp phát",
    ],
  },
  "jc-w9-1": {
    a: "Nếu code được bảo vệ ném exception mà `unlock()` không nằm trong `finally`, lock **không bao giờ được release**, và mọi thread cần lock đó về sau sẽ chờ mãi. Sách gọi đây là quả bom hẹn giờ: code vẫn trông như chạy đúng cho tới khi nổ, và lúc nổ thì rất khó truy nguồn gốc vì không có ghi chép nào về nơi hay lúc `Lock` lẽ ra phải được release; khác intrinsic lock, `ReentrantLock` không tự dọn lock khi luồng điều khiển rời khối được bảo vệ. Chờ một intrinsic lock không phản ứng với interruption: interrupt chỉ đặt interrupted status, thread vẫn chờ, nên task dùng intrinsic lock khó hủy. `lockInterruptibly` cho thử acquire lock mà vẫn phản ứng với interruption, tức ném `InterruptedException` nếu bị interrupt trong lúc chờ; cấu trúc chuẩn vì thế cần hai khối `try`, trừ khi method được phép ném tiếp `InterruptedException`.",
    k: [
      "Code được bảo vệ ném exception thì lock không bao giờ được release",
      "Khó phát hiện: code trông vẫn chạy đúng, và không có ghi chép nơi hay lúc lock lẽ ra phải được release",
      "Chờ intrinsic lock không phản ứng với interrupt, chỉ bị đặt interrupted status",
      "`lockInterruptibly` chờ lock mà vẫn phản ứng với interruption",
    ],
  },
  "jc-w9-2": {
    a: "Figure 13.2 cho thấy phần phạt do fairness gần **hai bậc độ lớn**, tức gần 100 lần, và sách kết luận đừng trả giá cho fairness nếu không cần. Chi phí đến từ overhead treo và đánh thức thread: có một độ trễ đáng kể giữa lúc thread bị treo được đánh thức và lúc nó thực sự chạy. Với nonfair lock cho phép barging, khi A release lock và B đang thức dậy, thread C vừa tới có thể acquire, dùng và release lock trước khi B kịp thức hẳn, nên B không bị muộn hơn mà throughput tăng; fair lock bắt C xếp hàng sau B nên bỏ lỡ khoảng thời gian đó. Hầu hết hiện thực read-write lock không hỗ trợ upgrade vì nếu không có operation upgrade tường minh thì dễ **deadlock**: hai reader cùng cố nâng lên write lock thì không ai release read lock của mình. `ReentrantReadWriteLock` cho downgrade từ writer sang reader, không cho upgrade.",
    k: [
      "Phần phạt do fairness gần hai bậc độ lớn, khoảng 100 lần",
      "Có độ trễ giữa lúc thread bị treo được đánh thức và lúc nó thực sự chạy",
      "Barging cho thread khác dùng xong lock trong khoảng trễ đó; fair lock bắt xếp hàng nên mất throughput",
      "Hai reader cùng upgrade thì không ai release read lock: deadlock",
    ],
  },
  "jc-w9-3": {
    a: "`wait` trả về không có nghĩa condition predicate đã đúng. Một condition queue có thể phục vụ nhiều predicate nên `notifyAll` dành cho predicate khác vẫn đánh thức thread; `wait` còn được phép trả về giả (spuriously); và giữa lúc được đánh thức với lúc acquire lại lock, thread khác có thể đã làm predicate sai trở lại. Vì vậy phải kiểm tra predicate trong vòng lặp `while`, trước khi chờ và sau mỗi lần `wait` trả về, trong khi giữ lock; dùng `if` thì thread đi tiếp với điều kiện chưa đúng. `notify` đơn chỉ an toàn khi đủ cả hai: **uniform waiters** (chỉ một condition predicate gắn với condition queue và mọi thread chạy cùng logic khi trả về từ `wait`) và **one-in, one-out** (một notification cho tối đa một thread tiến hành). `BoundedBuffer` thỏa one-in, one-out nhưng không thỏa uniform waiters, vì thread có thể đang chờ không đầy hoặc không rỗng trên cùng queue.",
    k: [
      "`wait` có thể trả về khi predicate chưa đúng: notification cho predicate khác, spurious wakeup, hoặc predicate sai lại trước khi lấy lại lock",
      "Uniform waiters: một condition predicate duy nhất, mọi thread chạy cùng logic sau `wait`",
      "One-in, one-out: một notification cho tối đa một thread tiến hành",
      "`BoundedBuffer` không thỏa uniform waiters vì có hai predicate không đầy và không rỗng trên một queue",
    ],
  },
  "jc-w9-4": {
    a: "`SemaphoreOnLock` xây semaphore trên nền một synchronizer khác, nên acquire một permit có hai chỗ có thể block: một lần ở lock bảo vệ state của semaphore, và lần nữa nếu không còn permit khả dụng. `Semaphore` thật, như mọi synchronizer xây trực tiếp trên AQS, chỉ có **một điểm duy nhất** có thể block, nên giảm overhead context switch và cải thiện throughput. Trong `tryAcquire` của `ReentrantLock`, synchronization state giữ số lần acquire lock; khi thấy lock chưa ai giữ, nó dùng `compareAndSetState` để atomically cập nhật state thành đang được giữ, đồng thời xác nhận state chưa đổi kể từ lúc vừa kiểm tra. Field `owner` giữ danh tính thread sở hữu, giúp phân biệt acquisition **reentrant** (thread hiện tại là chủ sở hữu thì tăng biến đếm) với nỗ lực acquisition bị tranh chấp (thread khác đang giữ thì thất bại).",
    k: [
      "`SemaphoreOnLock` block được ở lock bảo vệ state và lần nữa khi hết permit",
      "Synchronizer xây trực tiếp trên AQS chỉ có một điểm block duy nhất",
      "`compareAndSetState` chuyển atomically state từ chưa ai giữ sang đang giữ, đồng thời xác nhận state chưa đổi",
      "`owner` phân biệt acquisition reentrant với nỗ lực acquisition bị tranh chấp",
    ],
  },
  "jc-w10-1": {
    a: "CAS có ba toán hạng: vị trí bộ nhớ **V** cần thao tác, giá trị cũ kỳ vọng **A**, và giá trị mới **B**. Nó atomically cập nhật V thành B chỉ khi giá trị trong V khớp với A; nếu không khớp thì **không làm gì cả** với V, và trong cả hai trường hợp đều trả về giá trị hiện có trong V (biến thể compare-and-set trả về thành công hay thất bại). Thread thua cuộc đua không bị treo mà chỉ được báo là đã sai, rồi tự quyết định thử lại, backoff hay bỏ cuộc. Đường đi nhanh để acquire một lock không tranh chấp thường cần **ít nhất một CAS** cộng thêm công việc dọn dẹp liên quan tới lock, nên trường hợp tốt nhất của counter dựa trên lock vẫn tốn nhiều việc hơn trường hợp bình thường của `CasCounter`. Dùng lock chỉ đẩy CAS ra khỏi tầm mắt chứ không tiết kiệm chi phí thực thi nào.",
    k: [
      "Ba toán hạng: vị trí bộ nhớ V, giá trị cũ kỳ vọng A, giá trị mới B",
      "V không khớp A thì không thay đổi gì; CAS trả về giá trị hiện có trong V để caller biết đã thua",
      "Đường đi nhanh của lock không tranh chấp cũng cần ít nhất một CAS cộng công việc dọn dẹp của lock",
    ],
  },
  "jc-w10-2": {
    a: "Trong `ConcurrentStack`, mọi thay đổi được giới hạn vào một `AtomicReference` duy nhất là `top`. `push` tạo node mới có `next` trỏ tới `top` hiện tại rồi dùng CAS để cài node đó lên đỉnh. Nếu đỉnh đã đổi vì thread khác vừa thêm hoặc xóa phần tử, CAS thất bại, `push` cập nhật node mới theo state hiện tại của stack rồi **thử lại**; dù thành công hay thất bại, stack vẫn ở trạng thái nhất quán. Vấn đề ABA phát sinh khi dùng CAS ngây thơ trong thuật toán có tái chế node: CAS chỉ hỏi V có còn là A không, nên nếu V đổi từ A sang B rồi lại về A thì CAS vẫn thành công dù thuật toán cần biết đã có thay đổi. `AtomicStampedReference` giải quyết bằng cách cập nhật atomic một cặp **object reference và số nguyên** đóng vai số phiên bản; giá trị quay về A thì số phiên bản vẫn khác.",
    k: [
      "Chỉ `top` (một `AtomicReference`) được cập nhật bằng CAS",
      "CAS thất bại thì `push` trỏ lại `next` theo `top` hiện tại và thử lại; stack vẫn nhất quán",
      "ABA: V đổi A sang B rồi về A, CAS vẫn thành công dù đã có thay đổi (thuật toán tái chế node)",
      "`AtomicStampedReference` cập nhật atomic cặp object reference và số nguyên phiên bản",
    ],
  },
  "jc-w10-3": {
    a: "`PossibleReordering` có thể in ra **(0, 0)**, ngoài ba kết quả dễ đoán (1, 0), (0, 1) và (1, 1). Các hành động trong mỗi thread không có phụ thuộc dòng dữ liệu vào nhau nên được phép thực thi không theo thứ tự; kể cả khi chạy đúng thứ tự, thời điểm cache được flush ra bộ nhớ chính cũng có thể khiến thread kia thấy các phép gán như xảy ra theo thứ tự ngược lại. Trong `FutureTask`, **quy tắc thứ tự chương trình** kết hợp với **quy tắc biến volatile**: `innerSet` ghi `result` trước khi gọi `releaseShared` (gọi `tryReleaseShared`, luôn ghi một biến volatile), còn `innerGet` đọc `result` sau khi gọi `acquireShared` (gọi `tryAcquireShared`, đọc biến volatile đó). Chuỗi này khiến phép ghi `result` happens-before phép đọc dù `result` không `volatile`; sách gọi kỹ thuật này là piggybacking và cảnh báo nó mong manh.",
    k: [
      "Có thể in ra (0, 0)",
      "Các hành động trong mỗi thread không phụ thuộc dòng dữ liệu vào nhau nên có thể bị reorder",
      "Quy tắc thứ tự chương trình kết hợp quy tắc biến volatile",
      "`result` được ghi trước `releaseShared` (ghi volatile) và đọc sau `acquireShared` (đọc volatile)",
    ],
  },
  "jc-w10-4": {
    a: "DCL giả định sai rằng điều tệ nhất khi đọc một object reference được share mà không synchronize chỉ là thấy một giá trị stale, ở đây là `null`, và nó bù rủi ro đó bằng cách thử lại trong khi giữ lock. Trường hợp tệ nhất thực ra tệ hơn nhiều: thread có thể thấy **giá trị hiện tại của tham chiếu** (đã khác `null`) nhưng thấy **giá trị stale cho state của object**, tức dùng một object ở trạng thái không hợp lệ, như construct dở dang, mà không có gì phát hiện. Initialization safety bảo đảm với object được construct đúng cách, mọi thread thấy giá trị đúng của các field `final` do constructor đặt, cùng mọi biến tiếp cận được qua field `final`, bất kể object được publish thế nào. Bảo đảm này mất khi field không còn `final`, khi một method ngoài constructor sửa nội dung của nó, hoặc khi object bị để escape trong lúc construct.",
    k: [
      "DCL tưởng tệ nhất chỉ là thấy `null` stale, trong khi có thể thấy tham chiếu hiện tại nhưng state của object lại stale",
      "Initialization safety: field `final` (và biến tiếp cận được qua chúng) của object construct đúng cách",
      "Mất bảo đảm khi field không `final`, hoặc method ngoài constructor sửa nội dung của nó",
      "Mất bảo đảm khi object escape trong lúc construct",
    ],
  },
};
