// Đáp án mẫu cho câu tự kiểm — roadmap Master Java (java).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "java/lambda": {
    a: "`javac` không sinh class mới cho lambda: thân lambda được chép thành một method `private static` ngay trong class chứa nó (kiểu `lambda$demo$0`), còn chỗ viết lambda trở thành một lệnh `invokedynamic`. Lần đầu lệnh đó chạy, bootstrap method `LambdaMetafactory.metafactory` sinh bytecode của một class nhỏ implement functional interface và định nghĩa nó thành **hidden class**; mỗi call site chỉ có đúng một class như vậy, dùng mãi về sau. Anonymous class thì khác: nó là một file `.class` có thật từ lúc biên dịch (kiểu `Ident$1.class`), tìm được bằng `Class.forName`, hiện trong stack trace và tạo object mới mỗi lần chạy. Lambda không bắt biến lại dùng chung một object duy nhất; chỉ lambda bắt biến mới tạo object mỗi lần được đánh giá.",
    k: [
      "Thân lambda thành method `private static` trong class chứa, chỗ viết lambda là lệnh `invokedynamic`",
      "`LambdaMetafactory` sinh một hidden class lúc chạy, một lần cho mỗi call site",
      "Anonymous class là file `.class` có sẵn từ lúc biên dịch; lambda không có file `.class` nào",
      "Lambda không bắt biến dùng chung một object; lambda bắt biến tạo object mỗi lần đánh giá",
    ],
  },
  "java/streams": {
    a: "Stream lười ở các intermediate operation: `filter`, `map`, `sorted`, `limit` chỉ trả về một stream khác và không xử lý gì cho tới khi một terminal operation (`collect`, `count`, `forEach`) được gọi trên pipeline. Nhờ vậy thư viện gộp nhiều thao tác vào một lượt duyệt (loop fusion) và dừng sớm khi đã đủ kết quả (short-circuiting, ví dụ với `limit`). Parallel stream chậm hơn vòng `for` khi chi phí song song hoá lớn hơn phần lợi thu được: dữ liệu ít phần tử, nguồn khó phân rã như `Stream.iterate` hay `LinkedList` (trái với `ArrayList` hoặc `LongStream.rangeClosed`), phần tử phải boxing và unboxing, hoặc pipeline có thao tác phụ thuộc thứ tự như `limit` và `findFirst`. Ví dụ tính tổng bằng `Stream.iterate` chạy song song còn chậm hơn bản tuần tự khoảng năm lần.",
    k: [
      "Intermediate operation không chạy cho tới khi có terminal operation",
      "Tính lười cho phép gộp thao tác vào một lượt duyệt (loop fusion) và short-circuiting",
      "Parallel thua khi dữ liệu nhỏ, nguồn khó phân rã (`Stream.iterate`, `LinkedList`) hoặc phải boxing",
      "Thao tác phụ thuộc thứ tự như `limit`, `findFirst` rất đắt trên parallel stream",
    ],
  },
  "java/daily": {
    a: "Optional nên xuất hiện ở **kiểu trả về** của phương thức có thể không có kết quả: đó là mục đích thiết kế của nó (thành ngữ optional-return), và chỉ cần đọc chữ ký là người gọi biết giá trị có thể vắng mặt, buộc phải chủ động mở bọc. Nó không được thiết kế để làm kiểu của field nên không cài đặt `Serializable`; đặt Optional làm field trong domain model có thể làm hỏng những công cụ, framework đòi mô hình serializable, khi đó nên giữ field kiểu thường và thêm getter trả về `Optional.ofNullable(field)`. Với API cũ trả `null` như `Map.get`, bọc kết quả bằng `Optional.ofNullable` thay vì cố sửa chữ ký. Cũng không nên bọc collection, map, stream hay mảng trong Optional, vì trả về container rỗng là đủ.",
    k: [
      "Nên: kiểu trả về của phương thức có thể không có kết quả (optional-return)",
      "Không hợp làm field: Optional không cài đặt `Serializable`",
      "Cần mô hình serializable thì giữ field thường, thêm getter trả `Optional.ofNullable(...)`",
      "Không bọc collection, map, stream, mảng trong Optional; trả container rỗng",
    ],
  },
  "java/records": {
    a: "Kết hợp lại, chúng cho Java một dạng **algebraic data type**: record là kiểu chỉ để mang dữ liệu (named tuple, compiler tự sinh phần boilerplate), còn sealed interface với `permits` liệt kê đóng tập các kiểu hiện thực, diễn đạt quan hệ “X hoặc là Y hoặc là Z” (sum type) mà trước đó Java không mô hình hoá được. Vì tập subtype hữu hạn và mã client không thể thêm kiểu mới, compiler biết mọi khả năng: một `switch` theo pattern phủ hết các kiểu được phép là toàn phần và không cần `default`. Class thường không cho điều này: hệ phân cấp mở thì ai cũng kế thừa được nên không có tính vét cạn, còn `final` thì chặn hẳn kế thừa. Dùng một field để ghi “kiểu thực” thì lại phải dồn mọi phương thức lên base type hoặc downcast, trong khi mỗi record vẫn là class thực thụ với hành vi riêng.",
    k: [
      "Record + sealed = một dạng algebraic data type (record mang dữ liệu, sealed là sum type “hoặc Y hoặc Z”)",
      "`permits` đóng tập kiểu hiện thực, mã client không thêm được kiểu mới",
      "Compiler kiểm được tính vét cạn: `switch` phủ hết subtype thì không cần `default`",
    ],
  },
  "java/modules": {
    a: "Module chặn được việc mã bên ngoài chạm vào phần nội bộ. Trên classpath, mọi phương thức public của mọi class public trong bất kỳ package nào đều gọi được (“shotgun privacy”), nên thư viện tha hồ dựa vào package nội bộ như `sun.net`; ranh giới API công khai chỉ là quy ước, không VM hay class loader nào cưỡng chế. Với module, chỉ package được khai báo `exports` mới nhìn thấy được từ ngoài: đoạn mã dùng `sun.net.URLCanonicalizer` ở Java 8 chỉ bị cảnh báo, sang Java 11 thì lỗi biên dịch `package sun.net is not visible`. Rào này áp dụng cả cho reflection: mặc định chỉ package được export mới truy cập được, muốn mở riêng cho reflection phải khai báo `opens`. Module còn cấm split package (một package chỉ thuộc một module) và buộc khai báo phụ thuộc tường minh thành đồ thị không chu trình.",
    k: [
      "Classpath: mọi class public gọi được từ mọi nơi, phần nội bộ chỉ được bảo vệ bằng quy ước",
      "Module: chỉ package được `exports` mới truy cập được, compiler và runtime cùng cưỡng chế",
      "Reflection cũng bị chặn theo mặc định, muốn cho phép phải `opens` tường minh",
      "Cấm split package và phụ thuộc vòng giữa các module",
    ],
  },
  "java/fp": {
    a: "Hàm thuần khiết (pure, không có side effect) không sửa trạng thái của class bao quanh hay của đối tượng nào khác và trả toàn bộ kết quả qua `return`; với cùng đối số nó luôn cho cùng kết quả, bất kể được gọi ở đâu và khi nào (referential transparency). Vì không có dữ liệu mutable dùng chung, các lời gọi không thể can thiệp lẫn nhau, nên có thể chạy song song trên nhiều lõi mà không cần khoá; đó cũng là điều kiện để stream chạy song song an toàn: các hàm trong pipeline phải stateless. Đối tượng immutable đi kèm thì thread-safe và chia sẻ được mà không cần sao chép. Cần để ý rằng một side effect tưởng như vô hình trong chương trình một luồng, ví dụ tăng rồi giảm một field, sẽ lộ ra khi thread khác đọc field đó hoặc gọi phương thức đồng thời, và khi ấy phương thức không còn mang tính hàm.",
    k: [
      "Hàm thuần không sửa trạng thái dùng chung, chỉ trả kết quả qua `return`",
      "Không có trạng thái mutable chia sẻ nên các lời gọi không can thiệp nhau, song song hoá không cần khoá",
      "Cùng đầu vào luôn cho cùng kết quả (referential transparency), không phụ thuộc lúc nào hay ở đâu",
    ],
  },
  "java/create": {
    a: "Static factory hơn constructor ở năm điểm: nó có tên nên mã client dễ đọc hơn (ví dụ `BigInteger.probablePrime`); không buộc phải tạo đối tượng mới mỗi lần gọi nên có thể cache hoặc dùng lại instance như `Boolean.valueOf`; có thể trả về đối tượng thuộc bất kỳ subtype nào của kiểu trả về; class của đối tượng trả về có thể đổi theo tham số đầu vào hoặc theo phiên bản; và class đó thậm chí chưa cần tồn tại lúc viết factory, nền tảng của các service provider framework như JDBC. Hạn chế chính là class chỉ có static factory, không có constructor public hay protected, thì không kế thừa được. Builder đáng công khi constructor hoặc static factory sẽ có nhiều tham số, cỡ bốn tham số trở lên, nhất là khi nhiều tham số là tuỳ chọn hoặc cùng kiểu: mã client dễ đọc hơn telescoping constructor và an toàn hơn JavaBeans.",
    k: [
      "Có tên; không bắt buộc tạo đối tượng mới mỗi lần gọi (cache, dùng lại instance)",
      "Trả về được subtype bất kỳ; class trả về có thể đổi theo tham số và chưa cần tồn tại lúc viết",
      "Builder khi có nhiều tham số (khoảng bốn trở lên), nhất là nhiều tham số tuỳ chọn hoặc cùng kiểu",
      "Hạn chế: class không có constructor public/protected thì không kế thừa được",
    ],
  },
  "java/equals": {
    a: "Lỗi điển hình là override `equals` mà không override `hashCode`: hai instance bằng nhau theo `equals` lại có hash code khác nhau, vi phạm điều khoản “đối tượng bằng nhau phải có hash code bằng nhau”. Khi đó `put` cất entry vào một bucket còn `get` với một khoá bằng nó lại tìm ở bucket khác và trả về `null`, như ví dụ `m.get(new PhoneNumber(707, 867, 5309))` không lấy ra được “Jenny”. Ngay cả khi tình cờ rơi cùng bucket, `get` gần như chắc chắn vẫn trả `null`, vì `HashMap` lưu đệm hash code của mỗi entry và không kiểm tra `equals` nếu hash code không khớp. Ngược lại, một `hashCode` hợp lệ nhưng tồi như `return 42` không làm sai kết quả mà làm hỏng hiệu năng: mọi khoá dồn vào một bucket, bảng băm thoái hoá thành danh sách liên kết và thời gian tuyến tính thành bậc hai.",
    k: [
      "Override `equals` mà không override `hashCode`: hai khoá bằng nhau có hash code khác nhau",
      "`get` tìm ở bucket khác với `put` nên trả `null` dù khoá bằng nhau",
      "`HashMap` so hash code đã lưu trước, không khớp thì không gọi `equals`",
      "`hashCode` hằng số vẫn đúng hợp đồng nhưng bảng băm thoái hoá thành danh sách liên kết",
    ],
  },
  "java/classes": {
    a: "Kế thừa vi phạm encapsulation: subclass phụ thuộc vào chi tiết cài đặt của superclass, nên khi superclass đổi cài đặt giữa các phiên bản, subclass có thể hỏng dù code của nó không hề bị đụng tới. Ví dụ `InstrumentedHashSet` đếm số phần tử được thêm: `addAll` của `HashSet` bên trong gọi lại `add` (self-use không được tài liệu hoá), nên thêm ba phần tử mà bộ đếm ra sáu. Superclass còn có thể có thêm method mới ở bản sau, mở ra một đường thêm phần tử mà subclass chưa override. Composition tránh được các vấn đề này: class mới giữ một field private tham chiếu tới instance của class hiện có và forwarding từng lời gọi tới nó, nên chỉ phụ thuộc vào API công khai chứ không phụ thuộc cài đặt. Kế thừa chỉ hợp khi thật sự có quan hệ “is-a”, hoặc với class được thiết kế và tài liệu hoá cho việc kế thừa.",
    k: [
      "Kế thừa vi phạm encapsulation: subclass phụ thuộc chi tiết cài đặt của superclass",
      "Ví dụ `InstrumentedHashSet`: `addAll` tự gọi `add` nên đếm ra sáu thay vì ba",
      "Composition: field private cộng forwarding, chỉ phụ thuộc API công khai của class được bọc",
      "Chỉ kế thừa khi có quan hệ “is-a” thật sự hoặc class được thiết kế cho kế thừa",
    ],
  },
  "java/generics": {
    a: "PECS là viết tắt của producer-`extends`, consumer-`super`: tham số đóng vai nguồn sản xuất ra `T` thì khai báo `<? extends T>`, tham số tiêu thụ `T` thì khai báo `<? super T>`. Trong ví dụ `Stack`, `pushAll` nhận `Iterable<? extends E>` vì `src` sản xuất phần tử cho stack, còn `popAll` nhận `Collection<? super E>` vì `dst` tiêu thụ phần tử; mọi comparable và comparator đều là consumer. Type erasure nghĩa là thông tin kiểu generic bị xoá lúc runtime: `List<Integer>` và `List<String>` đều chỉ là `List`. Hệ quả là không dùng được `instanceof` với parameterized type (trừ unbounded wildcard), không tạo được mảng generic, và an toàn kiểu chỉ được kiểm lúc biên dịch: nếu dùng raw type hoặc bỏ qua cảnh báo unchecked, lỗi chỉ lộ ra thành `ClassCastException` ở phép ép kiểu do compiler chèn, thường cách xa chỗ gây lỗi.",
    k: [
      "Producer dùng `<? extends T>`, consumer dùng `<? super T>`",
      "Kiểu generic bị xoá lúc runtime: `List<String>` và `List<Integer>` cùng là `List`",
      "Không `instanceof` với parameterized type, không tạo được mảng generic",
      "Sai kiểu chỉ lộ ra lúc chạy dưới dạng `ClassCastException` nếu bỏ qua cảnh báo unchecked",
    ],
  },
  "java/enums": {
    a: "Enum cho **an toàn kiểu lúc biên dịch**: với hằng `int`, compiler không phàn nàn khi truyền hằng táo vào method mong đợi cam hay so sánh chúng bằng `==`, còn tham số kiểu enum `Apple` chỉ nhận đúng các giá trị `Apple` hợp lệ. Mỗi enum type có namespace riêng nên không cần tiền tố kiểu `APPLE_`, `ORANGE_`. Giá trị hằng `int` bị biên dịch thẳng vào client, nên đổi giá trị mà không biên dịch lại client thì chương trình vẫn chạy nhưng sai; hằng enum được truy cập qua field nên thêm hoặc sắp xếp lại hằng không cần biên dịch lại. Enum in ra được tên qua `toString` và duyệt được toàn bộ bằng `values()`, trong khi hằng `int` chỉ hiện một con số. Ngoài ra enum là class thật: thêm được field, method, implement interface và gắn hành vi riêng cho từng hằng.",
    k: [
      "An toàn kiểu lúc biên dịch: truyền sai nhóm hằng là lỗi biên dịch",
      "Namespace riêng cho mỗi enum type, không cần tiền tố tên",
      "Hằng `int` bị biên dịch vào client; enum đổi hằng không cần biên dịch lại client",
      "In được tên, duyệt được bằng `values()`, thêm được field, method và hành vi riêng từng hằng",
    ],
  },
  "java/methods": {
    a: "Kiểm tra ngay ở đầu thân phương thức, trước khi làm bất kỳ tính toán nào, để thất bại nhanh và gọn; nếu không, phương thức có thể chết giữa chừng với một exception khó hiểu, âm thầm trả kết quả sai, hoặc để lại đối tượng ở trạng thái hỏng. Phương thức public và protected báo lỗi bằng exception được ghi trong Javadoc `@throws`, thường là `IllegalArgumentException`, `IndexOutOfBoundsException` hoặc `NullPointerException`; kiểm tra null thì dùng `Objects.requireNonNull`. Phương thức không public, nơi tác giả kiểm soát mọi lời gọi, dùng `assert`: nó ném `AssertionError` và chỉ có hiệu lực khi bật `-ea`. Việc kiểm tra đặc biệt quan trọng với tham số được cất lại để dùng sau, nhất là ở constructor, vì lỗi sẽ nổ ra ở nơi rất xa nguồn gốc. Ngoại lệ là khi kiểm tra tốn kém và phép tính đã tự kiểm tra ngầm, như `Collections.sort`.",
    k: [
      "Kiểm tra ở đầu thân phương thức, trước mọi tính toán, để thất bại sớm",
      "Phương thức public/protected: ném `IllegalArgumentException`, `IndexOutOfBoundsException`, `NullPointerException` và ghi `@throws`",
      "Phương thức không public: dùng `assert`",
      "Đặc biệt quan trọng với tham số được lưu lại dùng sau, như tham số constructor",
    ],
  },
  "java/exceptions": {
    a: "Checked exception dành cho tình huống mà người gọi được kỳ vọng một cách hợp lý là khôi phục được: ném nó ra là buộc người gọi phải `catch` hoặc lan truyền tiếp, tức báo rằng đây là một kết quả có thể xảy ra khi gọi method. Runtime exception (unchecked) dành cho **lỗi lập trình**, phần lớn là vi phạm tiền điều kiện, khi client không tuân thủ hợp đồng của API, ví dụ `ArrayIndexOutOfBoundsException`; loại này nói chung không nên bắt vì khôi phục thường bất khả thi và chạy tiếp gây hại nhiều hơn lợi. `Error` theo quy ước dành riêng cho JVM, nên mọi unchecked throwable tự viết đều nên là subclass của `RuntimeException`. Cũng đừng lạm dụng checked exception: nó chỉ đáng khi tình huống không thể ngăn bằng cách dùng API đúng và người gọi làm được điều gì đó hữu ích khi gặp nó.",
    k: [
      "Checked: tình huống người gọi có thể khôi phục, buộc phải bắt hoặc lan truyền",
      "Unchecked (runtime): lỗi lập trình, chủ yếu là vi phạm tiền điều kiện của API",
      "Unchecked tự viết kế thừa `RuntimeException`, không kế thừa `Error`",
    ],
  },
  "java/serial": {
    a: "Nguy hiểm vì attack surface quá lớn để bảo vệ: `readObject` của `ObjectInputStream` thực chất là một constructor “ma thuật” có thể khởi tạo đối tượng của gần như mọi kiểu `Serializable` trên class path và chạy mã của các kiểu đó trong lúc deserialize. Kẻ tấn công ghép những method nguy hiểm có sẵn trong thư viện (gadget) thành gadget chain để thực thi mã từ xa chỉ bằng một luồng byte chế tác sẵn, hoặc gây từ chối dịch vụ bằng deserialization bomb: một luồng 5.744 byte gồm các `HashSet` lồng nhau khiến `hashCode` bị gọi hơn 2^100 lần. Cách tốt nhất là không deserialize gì cả: hệ thống mới nên dùng biểu diễn dữ liệu có cấu trúc đa nền tảng như JSON hoặc protobuf. Nếu buộc phải dùng thì không bao giờ deserialize dữ liệu không đáng tin cậy và lọc bằng `java.io.ObjectInputFilter`, ưu tiên whitelisting hơn blacklisting.",
    k: [
      "`readObject` khởi tạo và chạy mã của mọi kiểu `Serializable` trên class path: attack surface khổng lồ",
      "Gadget chain dẫn tới thực thi mã từ xa; deserialization bomb gây từ chối dịch vụ",
      "Thay bằng JSON hoặc protobuf; không deserialize dữ liệu không đáng tin cậy",
      "Nếu buộc phải dùng: lọc bằng `ObjectInputFilter`, ưu tiên whitelisting",
    ],
  },
  "java/overview": {
    a: "Lệnh `java` chỉ là launcher, một chương trình C nhỏ: nó đọc tham số dòng lệnh và `JDK_JAVA_OPTIONS`, nạp `libjvm.so` bằng `dlopen`, tạo một thread mới rồi gọi `JNI_CreateJavaVM`. Bên trong hàm đó, JVM chạy **ergonomics** (đo CPU và RAM, có tính giới hạn cgroup, để tự chọn GC, kích thước heap, số thread JIT), xin bộ nhớ ảo cho heap (reserve cả dải, commit dần), ánh xạ CDS archive chứa hàng trăm class lõi đã phân tích sẵn, khởi tạo các class lõi, khởi động các thread hệ thống (GC, JIT, Reference Handler), dựng module system và application class loader. Cuối cùng launcher nạp main class qua application class loader, tìm method `main` và gọi nó qua JNI; từ đây code mới chạy, ban đầu bằng interpreter. Trong chương trình mẫu, khoảng 441 class của JDK đã được nạp trước class đầu tiên của ứng dụng.",
    k: [
      "`java` là launcher: đọc tham số, nạp `libjvm.so`, tạo thread mới, gọi `JNI_CreateJavaVM`",
      "Ergonomics tự chọn GC, kích thước heap, số thread JIT theo CPU và RAM (kể cả giới hạn cgroup)",
      "Reserve/commit heap, ánh xạ CDS archive, khởi tạo class lõi, khởi động thread hệ thống",
      "Nạp main class qua application class loader rồi gọi `main` qua JNI",
    ],
  },
  "java/bytecode": {
    a: "Ba pha xảy ra ở ba thời điểm khác nhau, thường cách xa nhau. **Nạp** là lười: class chỉ được nạp khi lần đầu cần tới, và chỉ cần biết kiểu cũng đủ kích hoạt, ví dụ `new Child[3]` nạp `Child` (kéo theo lớp cha) mà không khởi tạo nó. **Liên kết** bị HotSpot trì hoãn tới phút cuối: verification diễn ra ngay trước khi khởi tạo chứ không phải lúc nạp. **Khởi tạo** (chạy `<clinit>`) chỉ xảy ra một lần, có khoá, khi `new` một instance, gọi static method, đọc hoặc ghi static field không phải hằng compile-time, gọi `Class.forName` một tham số, hoặc khi class con được khởi tạo. Những cách chạm không gây khởi tạo gồm đọc hằng compile-time (đã được chép sẵn vào class gọi), `Child.class`, `loadClass` và `Class.forName(n, false, l)`; đọc static field thừa kế chỉ khởi tạo lớp khai báo field đó.",
    k: [
      "Nạp lười khi lần đầu cần tới class; nạp không có nghĩa là khởi tạo (ví dụ `new Child[3]`)",
      "HotSpot trì hoãn linking: verify ngay trước khi khởi tạo, không phải lúc nạp",
      "Khởi tạo một lần khi `new`, gọi static method, truy cập static field không phải hằng, `Class.forName` một tham số",
      "Đọc hằng compile-time, `Child.class`, `loadClass` không gây khởi tạo",
    ],
  },
  "java/memory": {
    a: "Trên HotSpot 64 bit với header truyền thống (JDK 21), `new Object()` chiếm 16 byte: 12 byte header cộng 4 byte padding, vì kích thước mọi object được làm tròn lên bội số của 8. Header gồm 8 byte **mark word** và 4 byte class pointer đã nén. Mark word không cố định: JVM ghi vào đó hash code khi `hashCode()` được gọi lần đầu, trạng thái khoá khi `synchronized`, và tuổi của object sau mỗi lần GC (trường `age` chỉ 4 bit, nên `MaxTenuringThreshold` không vượt quá 15). Với Compact Object Headers (bật bằng `-XX:+UseCompactObjectHeaders` ở JDK 25, mặc định từ JDK 27), class pointer được nén còn 22 bit và nhét vào chính mark word, header còn 8 byte và object rỗng chỉ còn 8 byte.",
    k: [
      "16 byte trên JDK 21: header 12 byte cộng 4 byte padding (làm tròn lên bội số 8)",
      "Header gồm mark word 8 byte và class pointer nén 4 byte",
      "Mark word chứa hash code, trạng thái khoá và tuổi GC",
      "Compact Object Headers (JDK 25) rút header còn 8 byte, object rỗng còn 8 byte",
    ],
  },
  "java/jit": {
    a: "HotSpot có 5 tầng: tầng 0 là interpreter, tầng 1 đến 3 là C1, tầng 4 là C2. Mọi method bắt đầu ở interpreter, nơi JVM đếm số lần gọi và số lần vòng lặp quay ngược (back-edge); vượt ngưỡng (mặc định `Tier3InvocationThreshold` = 200) thì method vào hàng đợi C1 và chạy ở tầng 3, tầng có cài mã ghi profile. Nóng hơn nữa (`Tier4InvocationThreshold` = 5000) thì C2 dùng profile đó để tối ưu mạnh tay dựa trên giả định, và mã bị huỷ khi giả định sai; việc biên dịch chạy trên thread nền nên không chặn request. **Escape analysis** của C2 xác định một object có thoát khỏi đơn vị biên dịch hay không: nếu không, scalar replacement xoá hẳn việc cấp phát và thay các field bằng biến cục bộ nằm trong thanh ghi, còn lock elision xoá khoá trên object mà thread khác không thể thấy. Interpreter và C1 không làm EA, nên trong lúc warm-up mọi `new` đều cấp phát thật.",
    k: [
      "Tầng 0 interpreter, tầng 1–3 là C1 (tầng 3 ghi profile), tầng 4 là C2",
      "Lên tầng theo bộ đếm số lần gọi và back-edge; C2 tối ưu theo profile, giả định sai thì huỷ mã",
      "Object không thoát thì scalar replacement xoá việc cấp phát, field thành biến cục bộ",
      "Escape analysis còn cho phép lock elision; chỉ C2 làm, interpreter và C1 thì không",
    ],
  },
  "java/magic": {
    a: "Spring dùng hai cơ chế. Thứ nhất là **JDK dynamic proxy** (`java.lang.reflect.Proxy`): lúc chạy JDK sinh một class `$ProxyN extends Proxy` implement các interface của bean, mọi method chuyển về một `InvocationHandler` rồi gọi target bằng `Method.invoke`; vì nó kế thừa `Proxy` nên chỉ mang kiểu interface chứ không phải class của bean, inject theo kiểu class sẽ hỏng. Thứ hai là **proxy lớp con** kiểu CGLIB: sinh bytecode một lớp con `X$$SpringCGLIB$$0 extends X`, ghi đè các method không `final` để chuyển qua interceptor, tạo instance bằng Objenesis nên không chạy constructor nào, rồi uỷ quyền cho bean target thật chứ không gọi `super`. Spring Boot bật `proxyTargetClass` mặc định nên gần như mọi bean `@Transactional` là proxy lớp con, kể cả khi có interface. Hệ quả là method `final`, `private`, `static` và self-invocation không bị chặn.",
    k: [
      "JDK dynamic proxy: class `$ProxyN extends Proxy` sinh lúc chạy, implement interface, gọi qua `InvocationHandler`",
      "Proxy lớp con (CGLIB): sinh lớp con ghi đè method, tạo bằng Objenesis không qua constructor, uỷ quyền cho target",
      "Spring Boot mặc định `proxyTargetClass = true` nên hầu hết là proxy lớp con",
      "Method `final`, `private`, `static` và self-invocation không được chặn",
    ],
  },
  "java/startup": {
    a: "**CDS/AppCDS** lưu class đã phân tích sẵn vào archive để ánh xạ thẳng vào bộ nhớ: chỉ giảm chi phí nạp class (AppCDS đo được khoảng −24% thời gian khởi động), không đổi warm-up, và archive gắn với đúng JDK và classpath. **AOT cache** của Project Leyden (JDK 24+) lưu thêm class đã liên kết, một số object và profile nên giảm khởi động 29–34% và rút ngắn warm-up; đổi lại cần một lượt huấn luyện giống tải thật, file cache 40–130 MB, và nó mất tác dụng âm thầm (mặc định chỉ cảnh báo) khi môi trường chạy lệch với lúc tạo cache. **Native Image** biên dịch trước toàn bộ thành một file thực thi gốc, không JVM, không JIT: khởi động cỡ 80 ms và không cần warm-up, nhưng build lâu, phải theo giả định thế giới đóng (cần metadata cho reflection, code nạp động không dùng được), hiệu năng đỉnh thường thấp hơn C2 và ít công cụ hơn.",
    k: [
      "CDS/AppCDS: chỉ cache class đã phân tích; giảm nạp class, không đổi warm-up; gắn với đúng JDK và classpath",
      "AOT cache: thêm class đã liên kết và profile; cần lượt huấn luyện, mất tác dụng âm thầm khi lệch môi trường",
      "Native Image: khởi động cỡ 80 ms, không warm-up; đổi lại thế giới đóng, build lâu, đỉnh thấp hơn C2",
    ],
  },
  "java/gcbase": {
    a: "**Giả thuyết thế hệ yếu** nói rằng phần lớn object chết rất sớm sau khi được tạo, còn số ít sống sót qua vài lần GC thường sống rất lâu; chẳng hạn object của một request chết khi request xong, trong khi bean, cache, pool kết nối sống cả đời ứng dụng. Vì vậy heap được chia thế hệ để young GC dọn một vùng gần như toàn rác với giá rẻ, do truy vết và copying chỉ tốn công cho object còn sống. GC của HotSpot không đếm tham chiếu mà **truy vết**: xuất phát từ GC roots, đi theo mọi tham chiếu, object nào tới được là sống, còn lại là rác, nên vòng tham chiếu bị bỏ rơi cũng được dọn. GC roots gồm biến cục bộ và tham số trên stack của mọi thread, class đã nạp cùng field static, tham chiếu JNI, object `Thread` và cấu trúc nội bộ của JVM. Để young GC khỏi quét cả thế hệ già, write barrier đánh dấu card table mỗi khi object già trỏ sang object trẻ.",
    k: [
      "Phần lớn object chết trẻ, số ít sống sót thì sống rất lâu, nên chia heap theo thế hệ",
      "Truy vết từ GC roots: tới được là sống, không đếm tham chiếu",
      "Roots: stack của thread, class và field static, tham chiếu JNI, thread, cấu trúc nội bộ JVM",
      "Card table (qua write barrier) ghi nhớ tham chiếu từ già sang trẻ cho young GC",
    ],
  },
  "java/collectors": {
    a: "G1 đánh dấu thế hệ già đồng thời nhưng vẫn **dừng ứng dụng để chép object sống** sang region mới và sửa tham chiếu: mỗi lần young GC và mixed GC là một pause, và pause tỉ lệ với lượng object sống phải chép. G1 chọn số region dọn mỗi lần theo mô hình dự đoán nhắm tới `MaxGCPauseMillis` (mặc định 200 ms), nhưng đó là mục tiêu chứ không phải lời hứa; khi hết chỗ sơ tán nó rơi về Full GC dài hơn nhiều. ZGC dời cả việc chép object ra khỏi pause nhờ colored pointer và load barrier trên mỗi lần đọc tham chiếu, nên chỉ còn vài pause ngắn để đồng bộ (`Pause Mark Start`, `Pause Mark End`, `Pause Relocate Start`), dưới 1 ms và gần như không phụ thuộc kích thước heap hay lượng dữ liệu sống. Cái giá của ZGC là CPU, bộ nhớ dự phòng (mất compressed oops) và allocation stall: thread bị chặn mà không hiện trong số liệu pause.",
    k: [
      "G1 dừng ứng dụng ở young/mixed GC để chép object sống; pause tỉ lệ với lượng object sống",
      "`MaxGCPauseMillis` chỉ là mục tiêu của G1; khi thất bại thì Full GC",
      "ZGC chép object đồng thời nhờ load barrier; pause chỉ để đồng bộ, dưới 1 ms, không phụ thuộc heap",
      "ZGC trả giá bằng CPU, bộ nhớ dự phòng và allocation stall",
    ],
  },
  "java/container": {
    a: "JVM tự đo máy qua cgroup: CPU limit thành số CPU bằng quota chia chu kỳ rồi làm tròn lên (1,5 thành 2), còn CPU request (shares) bị bỏ qua; memory limit được coi là RAM của máy. Không đặt CPU limit thì JVM thấy cả node và tạo số thread GC, JIT theo đó. Từ hai con số này ergonomics chọn GC: từ 2 CPU và 1792 MB trở lên là G1, ngược lại là Serial (từ JDK 27 luôn là G1), nên một pod `limits.cpu: 1` âm thầm chạy Serial GC; heap tối đa mặc định chỉ 25% memory limit, ví dụ pod 1 GB cho heap 256 MB. Vì vậy nên chỉ định GC tường minh và tính heap từ phần còn lại sau khi đã đo phần ngoài heap, bởi memory limit tính cả phần đó: heap đặt quá tay biến `OutOfMemoryError` thành `OOMKilled`. CPU limit còn là throttling theo chu kỳ 100 ms, có thể nâng p99 lên gấp 7 dù pod dùng chưa tới nửa lõi.",
    k: [
      "Số CPU JVM thấy = quota ÷ chu kỳ, làm tròn lên; request bị bỏ qua; memory limit là RAM",
      "Dưới 2 CPU hoặc dưới 1792 MB thì Serial GC, ngược lại G1 (JDK 27 luôn G1)",
      "Heap mặc định 25% memory limit; phần ngoài heap cũng tính vào limit nên dễ `OOMKilled`",
      "Nên chỉ định GC tường minh và đặt heap theo phần còn lại sau khi trừ ngoài heap",
    ],
  },
  "java/leak": {
    a: "Thứ cần nhìn là heap **ngay sau GC** (con số thứ hai trong `181M->113M(194M)`), không phải heap đang dùng, vì đường răng cưa trước GC lúc nào cũng đi lên. Memory leak hiện ra ở đáy răng cưa tăng mãi không chững, như ví dụ tăng tuyến tính khoảng 25 MB mỗi phút. Nếu heap chỉ quá nhỏ so với dữ liệu sống thì heap sau GC nằm ngang hoặc chững lại ở một mức (giống cache có giới hạn), chỉ là mức đó sát `-Xmx`. Giai đoạn cuối của hai trường hợp trông giống nhau: `Evacuation Failure`, rồi `Pause Full` với “sau” gần bằng “trước”, rồi `OutOfMemoryError`, nên chính xu hướng của heap sau GC theo thời gian mới là dấu hiệu phân biệt. Trên dashboard, nên theo dõi `jvm.gc.live.data.size` thay vì `jvm.memory.used`.",
    k: [
      "Nhìn heap sau GC theo thời gian, không nhìn heap đang dùng (răng cưa luôn đi lên)",
      "Leak: đáy răng cưa (heap sau GC) tăng mãi, không chững",
      "Heap nhỏ hoặc cache có giới hạn: heap sau GC phẳng hoặc chững lại, chỉ là sát `-Xmx`",
      "`Evacuation Failure` và `Pause Full` “sau ≈ trước” là giai đoạn cuối, không tự phân biệt được hai trường hợp",
    ],
  },
  "java/safety": {
    a: "Một class thread-safe bảo đảm với mã gọi nó rằng nó **tiếp tục hoạt động đúng** khi được truy cập từ nhiều thread, bất kể runtime lập lịch hay xen kẽ việc thực thi của các thread ra sao, và phía gọi không cần thêm bất kỳ synchronization hay điều phối nào. “Đúng” ở đây là tuân theo specification của class: không chuỗi operation nào trên method và field public, dù thực hiện tuần tự hay concurrent, có thể vi phạm invariant hay postcondition và đẩy instance vào invalid state. Vì thế class thread-safe tự encapsulate mọi synchronization cần thiết để client khỏi phải tự lo. Bảo đảm này chỉ phủ từng operation riêng lẻ: một compound action do client ghép từ nhiều lời gọi, như check-then-act hay duyệt collection, vẫn có thể cần thêm locking ở phía client.",
    k: [
      "Hoạt động đúng (giữ invariant, postcondition) khi nhiều thread cùng truy cập",
      "Bất kể các thread được lập lịch hay xen kẽ thế nào",
      "Bảo đảm cho mã gọi: client không cần thêm synchronization hay điều phối",
      "Compound action ghép từ nhiều lời gọi vẫn có thể cần thêm locking",
    ],
  },
  "java/compose": {
    a: "Vì mỗi lời gọi `get`, `containsKey`, `put` tự nó atomic, nhưng chuỗi “kiểm tra rồi mới hành động” ghép từ hai lời gọi thì không: giữa lúc kiểm tra và lúc ghi, thread khác có thể chen vào, nên hai thread cùng thấy key chưa có rồi cùng ghi hoặc cùng tính một giá trị hai lần, như cửa sổ tổn thương của ví dụ `Memoizer`. Với `ConcurrentHashMap` còn không thể chữa bằng client-side locking như với `Vector`, vì nó dùng lock striping và không có lock nào để khoá cả map cho truy cập độc quyền. Cách đúng là dùng các compound operation đã được hiện thực sẵn thành atomic operation trong interface `ConcurrentMap`: put-if-absent (`putIfAbsent`), remove-if-equal và replace-if-equal.",
    k: [
      "Từng thao tác atomic nhưng chuỗi kiểm tra rồi hành động thì không; thread khác chen vào giữa",
      "Hậu quả: hai thread cùng thấy chưa có rồi cùng ghi hoặc cùng tính",
      "Không khoá được cả `ConcurrentHashMap` nên client-side locking không dùng được",
      "Dùng thao tác atomic có sẵn của `ConcurrentMap` như `putIfAbsent`, remove-if-equal, replace-if-equal",
    ],
  },
  "java/executors": {
    a: "Java không có cách an toàn nào để ép một thread dừng; chỉ có cơ chế **hợp tác**. Cơ chế chính là interruption: `Thread.interrupt`, hoặc `Future.cancel(true)` khi task chạy trong một `Executor` chuẩn, chỉ *yêu cầu* dừng; task tự dừng ở cancellation point kế tiếp, khi một blocking method như `sleep`, `wait`, `join` ném `InterruptedException` hoặc khi nó tự poll interrupted status. Cũng có thể dùng một cờ `volatile` mà task kiểm tra định kỳ, nhưng cờ không cứu được task đang kẹt trong một lời gọi blocking. Nuốt `InterruptedException` (bắt rồi không làm gì) là lỗi vì yêu cầu huỷ biến mất: code ở cao hơn trên call stack không còn biết thread đã được yêu cầu dừng. Phải lan truyền exception lên, hoặc khôi phục trạng thái bằng `Thread.currentThread().interrupt()`; chỉ code hiện thực interruption policy của thread mới được nuốt.",
    k: [
      "Không có cách ép dừng an toàn; huỷ là cơ chế hợp tác qua interruption (hoặc cờ `volatile`)",
      "`interrupt` hay `Future.cancel(true)` chỉ yêu cầu; task dừng ở blocking method ném `InterruptedException` hoặc khi tự kiểm tra",
      "Nuốt exception làm mất yêu cầu huỷ, code phía trên call stack không biết",
      "Phải ném tiếp hoặc gọi `Thread.currentThread().interrupt()` để khôi phục trạng thái",
    ],
  },
  "java/liveness": {
    a: "Deadlock chỉ xảy ra khi có đủ bốn điều kiện: loại trừ lẫn nhau (lock mỗi lúc chỉ một thread giữ), giữ và chờ (thread giữ một lock trong khi chờ lock khác), không thu hồi (không lấy lại được lock từ thread đang giữ) và chờ vòng (một chu trình các thread chờ lẫn nhau, như A giữ L chờ M còn B giữ M chờ L). Phá một điều kiện là hết deadlock: mọi thread acquire lock theo một thứ tự toàn cục cố định thì không còn chu trình; open call tránh việc giữ lock khi gọi ra ngoài; `tryLock` có timeout cho phép nhả lock, lùi lại rồi thử lại. Định luật Amdahl: nếu F là phần phải chạy tuần tự thì với N processor mức tăng tốc tối đa là 1/(F + (1 − F)/N), tiến về 1/F khi N lớn. Với 10% tuần tự, không bao giờ nhanh hơn 10 lần, 10 processor chỉ đạt 5,3 lần và 100 processor chỉ 9,2 lần; mà mọi cấu trúc dùng chung như work queue hay bước gộp kết quả đều là một nguồn serialization.",
    k: [
      "Bốn điều kiện: loại trừ lẫn nhau, giữ và chờ, không thu hồi, chờ vòng",
      "Phá chờ vòng bằng thứ tự acquire lock toàn cục cố định; thêm open call, `tryLock` có timeout",
      "Amdahl: tăng tốc tối đa 1/(F + (1 − F)/N), giới hạn trên là 1/F",
      "10% tuần tự thì tối đa 10 lần; 10 processor chỉ đạt 5,3 lần",
    ],
  },
  "java/locks": {
    a: "CAS (compare-and-swap) là một lệnh atomic của processor với ba toán hạng: vị trí bộ nhớ V, giá trị cũ kỳ vọng A và giá trị mới B; nó đổi V thành B chỉ khi V đang bằng A, nếu không thì không làm gì, và cho biết kết quả. Cách dùng là lạc quan: đọc A từ V, tính B từ A, rồi CAS; nếu thread khác đã chen vào thì CAS thất bại và thread thua không bị treo mà chỉ thử lại, như `compareAndSet` của `AtomicInteger`. Nhờ không block và không cần tới JVM, lời gọi hệ thống hay lập lịch, CAS thắng lock khi không có tranh chấp và ở mức tranh chấp thực tế. Nó thua ở **mức tranh chấp cao**: lock phản ứng bằng cách treo thread, giảm tải CPU và lưu lượng đồng bộ trên bus bộ nhớ, còn thuật toán CAS thử lại ngay lập tức nên chỉ tạo thêm tranh chấp, cực đoan thì có nguy cơ livelock. Nhược điểm lớn còn lại là thuật toán quanh CAS rất khó viết cho đúng.",
    k: [
      "Ba toán hạng V, A, B: đổi V thành B chỉ khi V đang bằng A, một cách atomic",
      "Lạc quan: đọc, tính, CAS; thất bại thì thử lại, thread thua không bị treo",
      "Thua lock khi tranh chấp cao: thử lại liên tục tạo thêm tranh chấp, còn lock treo thread để giảm tải",
      "Ở mức tranh chấp thực tế, atomic variable mở rộng tốt hơn lock",
    ],
  },
  "java/jmm": {
    a: "**happens-before** là quan hệ thứ tự bộ phận trên các action (đọc và ghi biến, lock, unlock, start, join): nếu A happens-before B thì thread thực thi B bảo đảm thấy kết quả của A, kể cả khi hai action nằm ở hai thread khác nhau. Khi giữa hai operation không có quan hệ này, JVM được tự do reorder chúng; đọc và ghi cùng một biến từ nhiều thread mà không được sắp thứ tự như vậy là data race. Các quy tắc tạo ra nó gồm thứ tự chương trình trong một thread, unlock trước lần lock tiếp theo trên cùng monitor, `Thread.start`, `join`, và tính bắc cầu. `volatile` cho đúng một quy tắc: một lần ghi vào field `volatile` happens-before mọi lần đọc tiếp theo của chính field đó, và nhờ bắc cầu, mọi thứ thread ghi đã thấy trước lần ghi cũng nhìn thấy được với thread đọc. Nó chỉ bảo đảm **visibility**, không bảo đảm atomicity: `count++` trên biến `volatile` vẫn không atomic, muốn cả hai phải dùng locking.",
    k: [
      "A happens-before B thì B bảo đảm thấy kết quả của A; không có quan hệ đó thì JVM được reorder",
      "Ghi một field `volatile` happens-before mọi lần đọc tiếp theo của chính field đó",
      "`volatile` chỉ cho visibility, không cho atomicity (`count++` vẫn không atomic)",
      "Locking bảo đảm cả visibility lẫn atomicity",
    ],
  },
  "java/os": {
    a: "Mỗi platform thread của Java ánh xạ **1:1** sang một thread của hệ điều hành, trên Linux là một `pthread` có stack riêng (mặc định 1 MB) do kernel lập lịch. Ở tầng dưới, thư viện pthread cấp phát vùng stack rồi dùng lời gọi `clone` để khởi động thread; các thread của một process dùng chung một address space (heap, biến toàn cục, mã chương trình) và chỉ khác nhau ở stack. Khi số thread chạy được nhiều hơn số CPU, kernel preempt thread này để chạy thread khác, tức một **context switch**: lưu ngữ cảnh thực thi của thread cũ và khôi phục của thread mới. Nó tốn khoảng 5.000 đến 10.000 chu kỳ đồng hồ, tức vài micro giây, cộng chi phí gián tiếp là một loạt cache miss vì dữ liệu thread mới cần không còn nằm trong cache của processor. Chương trình block nhiều (blocking I/O, chờ lock bị tranh chấp) chịu nhiều context switch hơn chương trình CPU-bound.",
    k: [
      "Platform thread ánh xạ 1:1 sang thread hệ điều hành (pthread trên Linux), stack riêng, kernel lập lịch",
      "Các thread cùng process dùng chung address space, mỗi thread một stack; pthread tạo thread bằng `clone`",
      "Context switch: lưu và khôi phục ngữ cảnh thực thi, khoảng 5.000–10.000 chu kỳ (vài micro giây)",
      "Chi phí gián tiếp: cache miss sau khi chuyển thread",
    ],
  },
  "java/states": {
    a: "Nó hiện **RUNNABLE**, không phải BLOCKED hay WAITING. Khi code gọi `stmt.executeQuery(...)`, thread đi xuống native code rồi gọi syscall `read` trên socket blocking; kernel thấy chưa có dữ liệu nên gạt OS thread khỏi CPU và cho ngủ (trạng thái S, interruptible sleep, trong `top -H`) cho tới khi gói tin từ DB về. Thread bị block thật, nhưng ở tầng kernel chứ không phải ở monitor hay cơ chế park của JVM, mà `Thread.State` chỉ là trạng thái của máy ảo: JVM không có cách portable nào để biết thread đang chờ trong syscall, nên mọi thứ native như I/O socket, đọc file, JNI đều bị gom vào RUNNABLE. Vì vậy RUNNABLE không có nghĩa là đang dùng CPU; nhận ra thread chờ DB nhờ đỉnh stack là `socketRead` và %CPU gần 0. BLOCKED chỉ dành cho chờ vào `synchronized`, còn WAITING và TIMED_WAITING cho `wait`, `sleep`.",
    k: [
      "Thread dump ghi RUNNABLE, không phải BLOCKED hay WAITING",
      "Thread ngủ trong syscall `read` ở tầng kernel (trạng thái S), ngoài tầm quan sát của JVM",
      "`Thread.State` là trạng thái của máy ảo; RUNNABLE không có nghĩa là đang dùng CPU",
      "Nhận diện bằng đỉnh stack là `socketRead` và %CPU gần 0",
    ],
  },
  "java/cf": {
    a: "`thenApply` nhận một `Function` để biến đổi đồng bộ giá trị khi future hoàn tất, ví dụ `thenApply(Quote::parse)` đổi `CompletableFuture<String>` thành `CompletableFuture<Quote>`; nó hợp với bước nhanh, không I/O. `thenCompose` nối hai thao tác bất đồng bộ **phụ thuộc** nhau: hàm truyền vào nhận kết quả của future thứ nhất và trả về một `CompletableFuture` thứ hai dùng kết quả đó làm đầu vào. `thenCombine` ghép hai future **độc lập**, không chờ cái này xong mới bắt đầu cái kia: nó nhận future thứ hai và một `BiFunction` để kết hợp hai kết quả khi cả hai sẵn sàng, như nhân giá với tỷ giá. Về thread, phương thức không có hậu tố `Async` chạy task trên cùng thread với task trước đó, còn biến thể có hậu tố `Async` luôn gửi task kế tiếp tới thread pool nên có thể chạy trên thread khác. `supplyAsync` mặc định chạy trên common pool của `ForkJoinPool` trừ khi được truyền một `Executor` riêng.",
    k: [
      "`thenApply`: biến đổi đồng bộ giá trị bằng một `Function`",
      "`thenCompose`: nối hai thao tác bất đồng bộ phụ thuộc nhau, hàm trả về một `CompletableFuture`",
      "`thenCombine`: ghép kết quả hai future độc lập bằng một `BiFunction`",
      "Không hậu tố `Async` thì chạy trên cùng thread với task trước; có `Async` thì gửi tới thread pool",
    ],
  },
  "java/vt": {
    a: "Để chạy code của một virtual thread, Java runtime **mount** nó lên một platform thread gọi là carrier thread (thuộc một `ForkJoinPool` chuyên biệt), bằng cách chép tạm các stack frame cần thiết từ heap sang stack của carrier. Khi virtual thread gặp một thao tác blocking, chẳng hạn chờ I/O, nó được **unmount**: stack frame được chép ngược về heap và carrier được giải phóng để chạy virtual thread khác; lúc chạy tiếp nó được mount lại, có thể lên một carrier khác. **Pinning** là khi virtual thread bị gắn chặt vào carrier nên không unmount được dù đang block, tức độc chiếm carrier đó; vì số carrier có hạn, nhiều thread bị pin lâu sẽ chặn các virtual thread khác. Nó xảy ra bên trong khối hoặc phương thức `synchronized` (trên JDK 23 trở về trước; từ JDK 24 không còn) và khi chạy phương thức native hoặc foreign function. Cách tránh là thay `synchronized` bằng `ReentrantLock`.",
    k: [
      "Mount: chạy trên một carrier thread (platform thread của `ForkJoinPool`), stack frame chép từ heap sang",
      "Unmount khi gặp thao tác blocking: stack về heap, carrier được giải phóng cho thread khác",
      "Pinning: virtual thread không unmount được khi block nên độc chiếm carrier",
      "Bị pin trong `synchronized` (đến JDK 23) và trong phương thức native hoặc foreign function",
    ],
  },
  "java/structured": {
    a: "Nó sửa lỗi rò rỉ thread sinh ra do `ExecutorService` coi các task là những thực thể độc lập, không có quan hệ cha con. Ví dụ `fetchProductInfo()` chạy song song `fetchProduct()` và `fetchReviews()`: nếu `fetchProduct()` ném ngoại lệ thì `fetchReviews()` không hay biết và vẫn chạy tiếp trên thread của nó; nếu request bị huỷ bằng interrupt thì cả hai subtask vẫn chạy, thành thread mồ côi tốn CPU và bộ nhớ cho một request không còn ý nghĩa. Structured concurrency buộc mọi subtask quay về cùng một điểm trong code của tác vụ cha: với `StructuredTaskScope.open()`, gọi `fork()` cho từng subtask rồi `join()`, một subtask thất bại thì scope tự huỷ các subtask anh em và `join()` ném `FailedException`. Khi scope đóng (try-with-resources), nó chờ mọi thread subtask kết thúc, nên không subtask nào sống lâu hơn scope. Thread dump nhờ đó cũng thể hiện được quan hệ giữa tác vụ và subtask.",
    k: [
      "`ExecutorService` coi các task độc lập: một task lỗi hoặc cha bị huỷ thì task còn lại vẫn chạy (thread mồ côi)",
      "Scope áp vòng đời cha con: subtask không sống lâu hơn scope",
      "Một subtask thất bại thì các subtask anh em tự bị huỷ, lỗi lan lên qua `join()`",
      "Đóng scope (try-with-resources) chờ mọi subtask kết thúc",
    ],
  },
  "java/reactive": {
    a: "Với bài toán I/O-bound nhiều request đồng thời, virtual thread là lựa chọn nên nghiêng về: nó cho khả năng mở rộng tương tự mà vẫn viết code blocking, imperative quen thuộc, không phải viết lại sang API non-blocking. Reactive còn đáng dùng ở ba chỗ: nơi cần kiểm soát **backpressure** chi tiết, nơi có các phép biến đổi dữ liệu phức tạp trên luồng, và các microservice event-driven. Lý do là reactive streams có sẵn backpressure (subscriber báo cho publisher số phần tử mình xử lý kịp, kèm các chiến lược như buffer, drop, latest) cùng các operator khai báo như `window`, `groupBy`; virtual thread không có cách tích hợp sẵn, phải tự dựng bằng `BlockingQueue` và đồng bộ hoá thủ công. Cái giá của reactive vẫn còn nguyên: đường cong học tập dốc, khó debug vì stack trace đầy lời gọi nội bộ của thư viện. Cả hai đều không phải lựa chọn lý tưởng cho tác vụ CPU-bound.",
    k: [
      "I/O-bound nhiều request đồng thời: nghiêng về virtual thread, code blocking đơn giản",
      "Reactive còn hợp khi cần kiểm soát backpressure chi tiết",
      "Hợp cho biến đổi dữ liệu phức tạp trên luồng và microservice event-driven",
      "Virtual thread không có backpressure tích hợp sẵn, phải tự dựng (ví dụ `BlockingQueue`)",
    ],
  },
  "java/method": {
    a: "Một vòng `for` tự viết với `System.nanoTime()` gần như luôn sai vì JIT thay đổi code ngay trong lúc đo. Kết quả không ai dùng bị xoá như dead code rồi cả vòng lặp trống bị xoá theo (ví dụ hàm `mix` đo ra 0,079 rồi 0,000 ns/op); đầu vào là hằng số thì được gấp sẵn; phần đầu phép đo thực ra là thời gian chờ JIT; và JIT quyết định khác nhau giữa các lần chạy, đến mức cùng một benchmark cho ba mức chênh nhau 13 lần giữa các fork. **JMH** sinh code bao quanh method `@Benchmark` và điều phối việc chạy: có warmup trước khi đo, chạy nhiều fork JVM tách biệt (mặc định 5) để profile không nhiễm sang nhau và lộ ra độ dao động, tự lo việc lặp, và cung cấp `Blackhole` để kết quả không bị xoá. JMH vẫn không cứu được nếu tự tay vứt kết quả hay đưa hằng số vào: phải `return` kết quả, lấy đầu vào từ field `@State` không `final`, và luôn so với baseline.",
    k: [
      "JIT xoá code có kết quả không dùng (dead code) và gấp sẵn đầu vào là hằng số",
      "Đo lẫn cả giai đoạn warm-up; quyết định của JIT khác nhau giữa các lần chạy",
      "JMH: warmup, nhiều fork JVM tách biệt, tự lo việc lặp, `Blackhole` để giữ kết quả",
      "Vẫn phải dùng kết quả, lấy đầu vào từ `@State` không `final` và so với baseline",
    ],
  },
  "java/observe": {
    a: "**Metric** là những con số đo một hoạt động theo chu kỳ đều đặn, thường là counter hoặc gauge, tức dữ liệu chuỗi thời gian đã được tổng hợp: nó trả lời hệ thống đang ở mức nào và xu hướng ra sao, hợp để đặt SLO, cảnh báo và so sánh trước với sau một thay đổi; khối lượng của nó không tăng theo lưu lượng request, nhưng các chiều nên có cardinality thấp. **Log** là bản ghi của một sự kiện rời rạc tại một thời điểm cụ thể, dạng văn bản phi cấu trúc kèm mức nghiêm trọng: nó trả lời chính xác chuyện gì đã xảy ra ở chỗ đó, lúc đó, và có thể `grep`. **Trace** là bản ghi của một lời gọi service cấp cao nhất, thường ứng với một request của người dùng, gồm một cây các span nối với nhau qua `trace_id`, `span_id`, `parent_id`: nó trả lời request ấy đã đi qua những instance và method nào, phần nào chậm hay lỗi. Khối lượng trace tăng tuyến tính theo lưu lượng request.",
    k: [
      "Metric: số liệu tổng hợp theo chu kỳ đều (counter, gauge), cho biết mức và xu hướng của hệ thống",
      "Log: bản ghi một sự kiện rời rạc tại một thời điểm, cho biết chính xác chuyện gì đã xảy ra",
      "Trace: cây span của một request qua các service, cho biết request đi đâu, chậm hay lỗi ở đâu",
    ],
  },
  "java/profile": {
    a: "Nhiều profiler lấy mẫu chỉ chụp được stack tại JVM safepoint, gọi là **safepoint bias**. Hệ quả thứ nhất là mọi thread phải tới safepoint trước khi lấy được một mẫu, làm tăng chi phí; hệ quả thứ hai là mẫu chỉ phản ánh trạng thái ứng dụng lúc đã ở safepoint, nên phân phối điểm mẫu bị lệch so với nơi code thật sự chạy. Ví dụ một counted loop đủ nhỏ bị JIT unroll thì thread không safepoint cho tới khi vòng lặp xong, nên kết quả lệch tuỳ theo kích thước vòng lặp và thao tác bên trong. **Async Profiler** tránh được điều này: nó dùng tín hiệu `SIGPROF` của hệ điều hành để ngắt thread đang chạy rồi lấy call stack qua API riêng tư `AsyncGetCallTrace` của HotSpot; JFR ở nhiều khía cạnh tương tự Async Profiler. Vẫn còn một dạng bias ẩn khi phân giải frame cuối, vì thông tin debug mặc định chỉ có tại safepoint; bật `-XX:+DebugNonSafepoints` để chính xác hơn.",
    k: [
      "Profiler chỉ lấy mẫu tại safepoint: mẫu lệch về nơi có safepoint chứ không phải nơi code thật sự chạy",
      "Mọi thread phải tới safepoint mới lấy được mẫu, tốn thêm chi phí",
      "Async Profiler tránh được nhờ `AsyncGetCallTrace` và tín hiệu `SIGPROF`",
      "Bật `-XX:+DebugNonSafepoints` để phân giải frame chính xác hơn",
    ],
  },
  "java/concperf": {
    a: "Trong profile CPU, lock contention gần như vô hình: profile lấy mẫu chỉ hiển thị code đang chạy, mà thread chờ khoá thì không chạy, nên thời gian chờ không hiện trong flame graph CPU. Nó lộ ra ở những chỗ khác. Trong thread dump, nhiều thread cùng ở trạng thái `BLOCKED (on object monitor)` với dòng `waiting to lock` trỏ về cùng một object. Trong JFR, sự kiện `jdk.JavaMonitorEnter` được gom theo vị trí bằng `jfr view contention-by-site`, cho số lần chờ, thời gian chờ trung bình và tối đa tại từng method (ví dụ `Shop.stock()` 661 lần, trung bình 16,3 ms); async-profiler thì có chế độ `lock`. Cái bẫy là ngưỡng: cấu hình `profile` của JFR chỉ ghi lần chờ từ 10 ms trở lên, nên “No events found” không có nghĩa là không có tranh chấp, phải hạ ngưỡng bằng `jdk.JavaMonitorEnter#threshold=1ms`.",
    k: [
      "Profile CPU chỉ thấy code đang chạy, không thấy thread đang chờ khoá",
      "Thread dump: nhiều thread `BLOCKED`, cùng `waiting to lock` một object",
      "JFR: sự kiện `jdk.JavaMonitorEnter`, xem bằng `jfr view contention-by-site` (số lần, thời gian chờ)",
      "Ngưỡng mặc định 10 ms che mất các lần chờ ngắn; hạ `threshold` mới thấy",
    ],
  },
  "java/capstone": {
    a: "Bắt đầu từ biểu đồ chứ không phải từ code. Trước hết giảm ảnh hưởng cho người dùng, nhưng giữ một pod đang bị ảnh hưởng để chụp bằng chứng trước khi restart, vì restart xoá đúng trạng thái cần nhìn. Kế đó đặt CPU, p99, bộ nhớ và số thread cạnh mốc thời gian deploy để phân loại theo hình dạng: bậc thang tại một mốc là do thứ vừa thay đổi, răng cưa đều là thứ chạy định kỳ, còn dốc lên mãi sau mỗi lần deploy là dấu hiệu rò rỉ (bộ nhớ, thread, pool không bao giờ đóng). Sau đó mới tới công cụ, đi từ rẻ, không dừng JVM, tới đắt: `top -H` xem thread nào ăn CPU, thread dump JSON chụp vài lần, JFR cho cả một khoảng thời gian, rồi hai lần `GC.class_histogram` cách nhau để thấy cái gì lớn lên, cuối cùng mới heap dump. Kết thúc bằng một phép thử xác nhận cơ chế và kiểm tra lại trên chính biểu đồ ban đầu sau khi sửa hoặc rollback.",
    k: [
      "Giảm ảnh hưởng trước, nhưng chụp bằng chứng trên một pod trước khi restart",
      "Xem hình dạng biểu đồ (CPU, p99, bộ nhớ, số thread) so với mốc deploy: bậc thang, răng cưa, dốc lên mãi",
      "Công cụ từ rẻ đến đắt: thread dump, JFR, rồi histogram hai lần, cuối cùng heap dump",
      "Xác nhận nguyên nhân bằng một phép thử trên chính biểu đồ ban đầu",
    ],
  },
  "java/build": {
    a: "Khi cây phụ thuộc bắc cầu yêu cầu hai phiên bản khác nhau của cùng một thư viện, **Maven** chọn phiên bản nằm gần gốc dự án nhất (“gần gốc nhất thắng”), bất kể nó mới hay cũ hơn; vì thế có thể ép phiên bản bằng cách khai báo nó làm phụ thuộc trực tiếp trong `pom.xml`, hoặc loại bản không mong muốn bằng `<exclusions>`. **Gradle** thì duyệt toàn bộ cây để gom mọi phiên bản được yêu cầu của một package rồi mặc định chọn phiên bản cao nhất; muốn can thiệp thì dùng `constraints`, đặt `strictly` để ghi đè mọi phân giải khác, hoặc `exclude` như biện pháp quyết liệt hơn. Cả hai cách đều có thể để lọt một phiên bản thiếu API mà thư viện khác cần và chỉ lộ ra thành lỗi runtime. Vì vậy cần xem cây bằng `mvn dependency:tree` hay `./gradlew dependencyInsight`, và `maven-enforcer-plugin` có thể làm hỏng build khi phát hiện phụ thuộc không khớp.",
    k: [
      "Maven: phiên bản gần gốc cây phụ thuộc nhất thắng, không xét mới hay cũ",
      "Gradle: duyệt toàn bộ cây, mặc định chọn phiên bản cao nhất được yêu cầu",
      "Maven sửa bằng khai báo trực tiếp hoặc `<exclusions>`; Gradle bằng `constraints`, `strictly`, `exclude`",
      "Xem cây bằng `mvn dependency:tree` hoặc `dependencyInsight` của Gradle",
    ],
  },
  "java/test": {
    a: "Theo phân loại của Meszaros có bốn loại test double. **Dummy** là đối tượng được truyền quanh nhưng không bao giờ được dùng, chỉ để lấp đầy danh sách tham số; **stub** luôn trả về cùng một phản hồi đóng hộp; **fake** là một bản hiện thực hoạt động thật nhưng không đạt chất lượng hay cấu hình production, dùng thay bản thật; **mock** biểu diễn một chuỗi kỳ vọng và cung cấp các phản hồi đóng hộp. Property-based test lật ngược cách làm: thay vì dựng ví dụ, ta định nghĩa các thuộc tính phải luôn đúng của hàm rồi đưa dữ liệu sinh ngẫu nhiên vào để kiểm. Nhờ vậy nó tìm ra các trường hợp biên mà dữ liệu chọn thủ công bỏ lỡ, tức những chỗ hiểu biết của ta về hệ thống là sai, nhất là khi dữ liệu đầu vào biến động nhiều. Khi thất bại, công cụ còn shrinking để thu về đầu vào nhỏ nhất gây lỗi và cho seed để chạy lại; nó bổ sung chứ không thay thế unit test theo ví dụ.",
    k: [
      "Bốn loại: dummy (không được dùng), stub (phản hồi cố định), fake (chạy thật nhưng không phải production), mock (chuỗi kỳ vọng)",
      "Property-based: định nghĩa thuộc tính luôn đúng rồi kiểm bằng dữ liệu sinh ngẫu nhiên",
      "Bắt được trường hợp biên mà ví dụ chọn tay bỏ sót",
      "Shrinking thu về đầu vào nhỏ nhất gây lỗi, có seed để chạy lại",
    ],
  },
};
