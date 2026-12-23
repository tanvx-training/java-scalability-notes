// Đáp án mẫu cho câu tự kiểm — track Đọc Java Under the Hood (uh).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "uh-w1-1": {
    a: "Phần lý thuyết bám theo **JDK 25 LTS và JDK 27**, còn mọi output thí nghiệm được chạy thật trên OpenJDK 21.0.12 (Linux x86-64, 2 vCPU); chỗ nào hành vi khác giữa các phiên bản đều được ghi chú. Vì vậy số đo trên máy khác sẽ lệch, và thứ cần so là hình dạng của kết quả chứ không phải từng con số. Trong quy ước màu được dùng lại ở mọi hình minh hoạ, màu tím ứng với execution engine/JIT (phần thực thi), màu xanh lá ứng với GC.",
    k: [
      "Lý thuyết bám JDK 25 LTS và JDK 27, thí nghiệm chạy trên OpenJDK 21.0.12",
      "Màu tím là execution engine/JIT (thực thi)",
      "Màu xanh lá là GC",
      "So hình dạng kết quả, không so từng con số với máy mình",
    ],
  },
  "uh-w1-2": {
    a: "Major version 69 là class file của Java 25, nên chỉ chạy được trên JVM 25 trở lên: mỗi bản Java tăng số này lên 1 (Java 8 = 52, 17 = 61, 21 = 65, 25 = 69) và JVM từ chối class có version cao hơn mức nó hiểu, báo `UnsupportedClassVersionError`. Với một field `int count`, `count++` được dịch thành `getfield` → `iconst_1` → `iadd` → `putfield`: đọc field lên operand stack, cộng 1, rồi ghi lại là ba bước tách rời, không có lệnh bytecode nào làm cả ba một cách nguyên tử. Hai thread có thể cùng đọc giá trị 5 rồi cùng ghi 6, nên một lần tăng bị mất.",
    k: [
      "Major 69 = Java 25, cần JVM 25 trở lên; JVM cũ hơn ném `UnsupportedClassVersionError`",
      "`count++` thành `getfield`, `iconst_1`, `iadd`, `putfield`: đọc, cộng, ghi tách rời",
      "Hai thread chen giữa các bước nên cùng đọc 5, cùng ghi 6 (mất cập nhật)",
    ],
  },
  "uh-w1-3": {
    a: "`new Order[1_000]` chỉ buộc JVM **nạp** class `Order` (để biết kiểu phần tử của mảng) chứ chưa **khởi tạo** nó; khối static của `Order` chỉ chạy ở `new Order(...)` đầu tiên — nói chung là khi `new`, gọi static method, đọc/ghi static field không phải hằng compile-time, `Class.forName` hoặc khởi tạo class con. Đặt `-Xmx` bằng đúng `limits.memory` dẫn tới `OOMKilled` vì kernel đếm toàn bộ RAM của tiến trình chứ không riêng heap: ngoài heap còn Metaspace (thường 100–200 MB với Spring Boot), code cache, stack của hàng trăm thread, buffer của driver/HTTP client và chi phí của GC. Heap chưa đầy thì tổng tiến trình đã vượt limit; điểm khởi đầu hợp lý là `-XX:MaxRAMPercentage` khoảng 50–75% rồi đo bằng NMT.",
    k: [
      "Tạo mảng chỉ nạp `Order`, chưa khởi tạo",
      "Khối static chạy ở `new Order(...)` đầu tiên (hoặc gọi static method, truy cập static field, `Class.forName`)",
      "Kernel đếm toàn bộ RAM tiến trình: heap cộng Metaspace, code cache, stack thread, buffer, GC",
      "Nên để heap theo `MaxRAMPercentage` khoảng 50–75% và đo bằng NMT",
    ],
  },
  "uh-w1-4": {
    a: "Chương trình không thoát: thread tạo bằng `new Thread(...)` mặc định là **non-daemon**, và chừng nào còn một thread non-daemon đang chạy (ở đây nó `park` mãi) thì JVM không tắt dù `main` đã return. Muốn thoát thì đánh dấu thread là daemon (`setDaemon(true)` trước khi `start()`), vì JVM tắt khi chỉ còn thread daemon. Với ENTRYPOINT là shell script không dùng `exec java …`, SIGTERM của kubelet đến shell chứ không đến JVM, nên Signal Dispatcher không nhận được gì và shutdown hook của Spring Boot không chạy: server không ngừng nhận request mới, không chờ request đang xử lý. Hết `terminationGracePeriodSeconds` (mặc định 30 giây) kubelet gửi SIGKILL và mọi thứ dừng ngang.",
    k: [
      "Không thoát vì thread mới mặc định là non-daemon và vẫn đang sống",
      "Đánh dấu thread là daemon thì JVM thoát khi `main` xong",
      "Không `exec` thì SIGTERM đến shell, không đến JVM, shutdown hook không chạy",
      "Hết grace period kubelet gửi SIGKILL, request bị cắt ngang",
    ],
  },
  "uh-w2-1": {
    a: "Descriptor là `(JLjava/lang/String;)Z`: trong ngoặc là kiểu tham số theo thứ tự — `J` cho `long` (vì `L` đã dành cho tham chiếu), `Ljava/lang/String;` cho `String` — và sau ngoặc là kiểu trả về, `Z` cho `boolean` (vì `B` đã là `byte`). Thông báo `NoSuchMethodError: 'java.util.List com.x.Y.items()'` cho biết chính xác chữ ký mà code đã biên dịch kỳ vọng, gồm cả kiểu trả về `List`: class file ghi cứng descriptor đó, nên khi classpath lúc chạy có một bản thư viện khác (ví dụ đã đổi sang trả về `Collection`) thì JVM không tìm thấy method khớp. Bước tiếp theo luôn là chạy `./mvnw dependency:tree` (hoặc `gradle dependencies`) để tìm phiên bản thư viện nào đang thắng trên classpath; có thể đối chiếu descriptor trong thông báo với `javap -s` của class thật.",
    k: [
      "Descriptor: `(JLjava/lang/String;)Z`",
      "`J` là long, `Z` là boolean, tham chiếu viết `L…;`, kiểu trả về đứng sau ngoặc",
      "Lỗi cho biết chữ ký (cả kiểu trả về) mà code biên dịch kỳ vọng nhưng lúc chạy không có",
      "Bước tiếp: `./mvnw dependency:tree` hoặc `gradle dependencies` để tìm bản thư viện đang thắng",
    ],
  },
  "uh-w2-2": {
    a: "Bytecode là mã của một máy ngăn xếp: mọi phép tính phải nạp toán hạng từ biến cục bộ lên operand stack rồi cất kết quả về, nên gần một nửa số lệnh (load/store cộng dup/pop) chỉ để chuyển dữ liệu qua lại — việc mà một CPU thật làm bằng thanh ghi, gần như miễn phí. Interpreter phải thực thi từng lệnh đó, còn JIT phân bổ thanh ghi và xoá sạch chúng; đây là một lý do cụ thể cho khoảng cách 6,5 lần giữa `-Xint` và JIT. Dòng đầu tiên trong bytecode của mọi constructor là `aload_0; invokespecial` tới `<init>` của lớp cha, tức `super(…)` kể cả khi không viết ra, nên lớp cha luôn được khởi tạo trước khi code constructor của lớp con chạy.",
    k: [
      "Máy ngăn xếp: load/store và dup/pop chỉ chuyển dữ liệu giữa biến cục bộ và operand stack",
      "Interpreter chạy từng lệnh, JIT dùng thanh ghi và xoá chúng: một lý do của khoảng cách 6,5 lần",
      "Dòng đầu mọi constructor: `aload_0; invokespecial` tới `<init>` lớp cha",
      "Lớp cha luôn được khởi tạo trước",
    ],
  },
  "uh-w2-3": {
    a: "`FileReader` không được đóng. Với `try (BufferedReader r = new BufferedReader(new FileReader(f)))`, vùng được bảo vệ trong exception table chỉ bắt đầu sau khi cả hai constructor đã chạy xong, và chỉ `r` là resource của câu lệnh try; nếu constructor `BufferedReader` ném exception thì `FileReader` chưa bao giờ là resource nên không ai gọi `close()` cho nó. Cách tránh là khai báo riêng từng resource: `try (var fr = new FileReader(f); var r = new BufferedReader(fr))`. Còn `switch (s)` trên String được biên dịch thành switch trên `s.hashCode()` rồi mới gọi `equals` để loại trùng hash, nên với `s == null` nó ném `NullPointerException` ngay ở bước gọi `hashCode()` — trước cả khi xét tới `default`.",
    k: [
      "`FileReader` không được đóng vì chưa bao giờ là resource của câu lệnh try",
      "Vùng bảo vệ chỉ bắt đầu sau khi cả hai constructor chạy xong",
      "Sửa bằng cách khai báo riêng từng resource trong try",
      "`switch (s)` ném NPE ở bước `hashCode()`, trước khi xét `default`",
    ],
  },
  "uh-w2-4": {
    a: "Không còn đủ: tới JDK 22 chỉ cần processor nằm trên classpath là `javac` tự chạy, nhưng từ JDK 23 mặc định tương đương `-proc:none`, nên phải khai báo processor tường minh (Maven: `annotationProcessorPaths` của `maven-compiler-plugin`; Gradle: cấu hình `annotationProcessor`) hoặc thêm `-proc:full`. Thiếu cấu hình, Lombok không chạy và build báo hàng loạt lỗi “cannot find symbol getXxx()”. Còn lỗi `Unsupported class file major version` lúc quét classpath không đến từ JVM: khi `@ComponentScan`, Spring không nạp class mà đọc bytes của file `.class` bằng bản ASM đóng gói sẵn (`org.springframework.asm`) để xem annotation. ASM của một bản Spring quá cũ chưa biết class file version của JDK mới, nên chính thư viện đọc class file đó ném lỗi.",
    k: [
      "Từ JDK 23 mặc định tương đương `-proc:none`: phải khai báo processor tường minh hoặc `-proc:full`",
      "Lombok: hàng loạt lỗi “cannot find symbol getXxx()”",
      "Spring quét classpath bằng ASM đọc file `.class`, không nạp class",
      "ASM quá cũ không hiểu class file version mới nên ném lỗi, không phải JVM từ chối",
    ],
  },
  "uh-w3-1": {
    a: "Vì mô hình uỷ quyền “hỏi cha trước”: mỗi class loader hỏi loader cha trước khi tự tìm, nên với `java.lang.String` bootstrap loader trả lời trước bằng bản thật trong `java.base` và bản trên classpath không bao giờ được dùng; ngay cả thêm class mới vào package `java.lang` cũng bị chặn ở `defineClass` với `SecurityException: Prohibited package name`. Holder idiom an toàn vì JVM tự khoá việc khởi tạo class và bảo đảm `<clinit>` chạy đúng một lần: `static final Registry I = new Registry()` nằm trong class lồng `Holder`, và `Holder` chỉ được khởi tạo khi `get()` đọc `Holder.I` lần đầu. Tính lười đến từ quy tắc khởi tạo khi dùng lần đầu, tính an toàn đa luồng đến từ khoá khởi tạo của JVM, nên không cần `synchronized` hay `volatile`.",
    k: [
      "Uỷ quyền “hỏi cha trước”: bootstrap trả lời `java.lang.String` trước classpath",
      "Thêm class vào `java.lang` bị chặn: `Prohibited package name`",
      "`Holder` chỉ được khởi tạo khi `get()` chạm tới nó lần đầu (lười)",
      "JVM khoá và chạy `<clinit>` đúng một lần nên an toàn đa luồng",
    ],
  },
  "uh-w3-2": {
    a: "Với kiểu deploy mỗi container một ứng dụng, deploy bằng cách thay container, loader của ứng dụng sống bằng tuổi tiến trình: không có loader cũ nào bị bỏ lại nên không có gì để rò. DevTools tạo restart loader mới mỗi lần sửa code, còn Tomcat dùng chung tạo loader mới mỗi lần redeploy WAR; chỉ cần một tham chiếu còn sót tới loader cũ (ví dụ object tự đăng ký vào một registry static của host) là toàn bộ class của nó không được gỡ, vì class chỉ được unload khi loader không còn ai tham chiếu và GC chạy — Metaspace tăng dần qua mỗi lần restart. Luôn đặt `-XX:MaxMetaspaceSize` để một lỗi như vậy kết thúc bằng một `OutOfMemoryError: Metaspace` rõ ràng mà JVM thấy được, thay vì Metaspace phình tới khi kernel giết container vì tổng bộ nhớ.",
    k: [
      "Mỗi container một ứng dụng: loader sống bằng tuổi tiến trình, không có loader cũ bị bỏ lại",
      "DevTools, WAR trên Tomcat chung tạo loader mới mỗi lần restart/redeploy; loader cũ còn bị tham chiếu thì rò",
      "Class chỉ được gỡ khi loader không còn ai tham chiếu và GC chạy",
      "`MaxMetaspaceSize` biến rò rỉ thành OOM rõ ràng thay vì bị kernel giết",
    ],
  },
  "uh-w3-3": {
    a: "Pod 1 GiB không đặt cờ nhận heap tối đa 256 MB (mặc định `MaxRAMPercentage=25`) và chạy **Serial GC**, vì dưới 1.792 MB (hoặc dưới 2 CPU) JDK 21/25 không coi máy là server-class; JDK 27 mới đổi mặc định thành G1 ở mọi môi trường. Stack trace của `StackOverflowError` bị cắt ở 1.024 frame (`MaxJavaStackTraceDepth`) nên chỉ còn phần đáy là một mẫu lặp lại, không thấy nơi vòng lặp bắt đầu. Cách đọc là tìm chu kỳ lặp trong các frame, ví dụ `Order.toString → AbstractCollection.toString → OrderItem.toString → Order.toString`: chu kỳ đó chính là cạnh vòng trong đồ thị object (quan hệ hai chiều), và cần sửa ở đó chứ không phải tăng `-Xss`.",
    k: [
      "Heap tối đa 256 MB (25% của 1 GiB)",
      "Serial GC, vì dưới 1.792 MB hoặc dưới 2 CPU (JDK 21/25)",
      "Stack trace chỉ giữ 1.024 frame nên chỉ thấy mẫu lặp ở đáy",
      "Tìm chu kỳ lặp trong các frame: đó là cạnh vòng của đồ thị object",
    ],
  },
  "uh-w3-4": {
    a: "Workload cần 500 MB heap + 300 thread + 160 MB direct, nhiều hơn cgroup 768 MB chứa nổi, nên đằng nào cũng hết bộ nhớ; khác nhau là hết ở đâu. Với 75% (heap tối đa 576 MB) heap vừa đủ cho dữ liệu nên Java không báo gì, nhưng tổng tiến trình vượt container và bị kernel giết im lặng, exit 137. Với 50% (heap tối đa 384 MB) heap đầy trước khi tiến trình chạm giới hạn: JVM ném `OutOfMemoryError: Java heap space` có stack trace và ghi heap dump, exit 1 — mục tiêu của ngân sách là “nếu hết thì hết ở chỗ JVM thấy được”. Khi RSS vượt NMT committed hơn 100 MB và tăng dần, cần nhìn vào những thứ NMT không thấy: thư viện native tự `malloc` (zstd/lz4/snappy, RocksDB, một số driver), file map bằng `MappedByteBuffer` và phân mảnh arena của glibc; biến môi trường nên thử là `MALLOC_ARENA_MAX=2`.",
    k: [
      "75%: heap đủ nên tổng tiến trình vượt cgroup, bị kernel giết, exit 137, không để lại gì",
      "50%: heap đầy trước, JVM ném `OutOfMemoryError` có stack trace và heap dump",
      "Mục tiêu: nếu hết bộ nhớ thì hết ở chỗ JVM thấy được",
      "RSS vượt NMT: thư viện native, file map, arena glibc; thử `MALLOC_ARENA_MAX=2`",
    ],
  },
  "uh-w4-1": {
    a: "Vì căn lề chứ không phải vì dữ liệu. Trên JDK 21 header dài 12 byte, mỗi field phải nằm ở offset thẳng hàng với kích thước của nó, và cả object được làm tròn lên bội số 8. `Integer` đặt 4 byte `int` ngay sau header: 12 + 4 = 16 byte, không phí gì. `Long` có field `long` 8 byte phải bắt đầu ở offset chia hết cho 8, tức 16 chứ không phải 12, nên thành 12 + 4 trống + 8 = 24 byte. Cùng lý do đó ở `Order(long id, double amount)`: cả hai field đều 8 byte, không field nào chen được vào 4 byte trống ở offset 12–15 ngay sau header, nên 4 byte đó bị bỏ phí và object dài 32 byte. Nếu class có một field `int`, JVM sẽ tự xếp nó vào chỗ trống ấy.",
    k: [
      "Header 12 byte, object làm tròn lên bội số 8",
      "`Integer`: 12 + 4 = 16, không phí byte nào",
      "`Long`: field 8 byte phải nằm ở offset 16 nên 12 + 4 trống + 8 = 24",
      "`Order`: `long` và `double` không chen được vào 4 byte sau header nên bị bỏ phí",
    ],
  },
  "uh-w4-2": {
    a: "Hai hướng: hoặc nhảy hẳn lên khoảng 48 GB trở lên để bù phần footprint tăng 15–35% do mất compressed oops, hoặc dùng `-XX:ObjectAlignmentInBytes=16` để vẫn nén được tham chiếu tới 64 GB, đổi lại mỗi object làm tròn lên bội số 16. Nhẩm theo quy tắc “12 + tổng field, làm tròn lên bội số 8, tham chiếu = 4”: `Point(int x, int y)` trên JDK 21 là 12 + 4 + 4 = 20 → 24 byte, với compact header là 8 + 4 + 4 = 16 byte. `Pair(Long a, Long b)` chỉ chứa hai tham chiếu 4 byte nên bản thân nó cũng 24 → 16 byte, nhưng phải cộng hai object `Long` (24 byte mỗi cái trên JDK 21, 16 với compact header): cả đồ thị là 72 → 48 byte. Kiểm chứng bằng JOL: `ClassLayout.parseClass(...)` cho bố cục một class, `GraphLayout.parseInstance(...).toFootprint()` cho tổng cả đồ thị.",
    k: [
      "Nhảy hẳn lên khoảng 48 GB trở lên, hoặc `-XX:ObjectAlignmentInBytes=16` (nén tới 64 GB)",
      "`Point`: 24 byte trên JDK 21, 16 byte với compact header",
      "`Pair`: bản thân 24 → 16 byte; tính cả hai `Long` là 72 → 48 byte",
      "Quy tắc: 12 (hoặc 8) + field, tham chiếu 4 byte, làm tròn lên bội số 8",
    ],
  },
  "uh-w4-3": {
    a: "Quy tắc then chốt của vtable là một method luôn giữ cùng chỉ số ở lớp cha và mọi lớp con (override thì ghi đè ô đó, method mới thì nối vào cuối), nên chỉ số được tính một lần lúc resolve và mỗi lời gọi chỉ còn hai lần đọc bộ nhớ và một lệnh nhảy. Mẹo này không dùng được cho interface vì một class có thể cài đặt nhiều interface, và cùng một interface được cài đặt bởi những class không hề liên quan, với vtable khác nhau hoàn toàn — không có chỉ số chung nào. Vì thế mỗi class có thêm **itable**: phải tìm đúng interface trong danh sách rồi mới tới bảng method của nó. Khi JIT biên dịch xong, JVM chỉ cần trỏ hai con trỏ mà mỗi `Method` giữ, *from_interpreted_entry* và *from_compiled_entry*, sang mã máy mới: mọi lời gọi sau, từ interpreter hay từ mã đã biên dịch, tự đi vào bản nhanh.",
    k: [
      "Một method giữ cùng chỉ số vtable ở lớp cha và mọi lớp con",
      "Interface: một class cài nhiều interface, class không liên quan cùng cài một interface nên không có chỉ số chung",
      "itable phải tìm interface trước rồi mới tới method",
      "JIT xong: trỏ `from_interpreted_entry` và `from_compiled_entry` của `Method` sang mã máy mới",
    ],
  },
  "uh-w4-4": {
    a: "Có: khi call site megamorphic nhưng một kiểu chiếm ít nhất 90% profile (`TypeProfileMajorReceiverPercent`), C2 vẫn inline kiểu đó sau một guard so sánh class, phần còn lại đi đường gọi ảo. `S0` chiếm 95% nên được inline và kết quả gần trường hợp một kiểu hơn là bốn kiểu; kiểm chứng bằng `-XX:+PrintInlining`. Với `Deopt`, mã của `sum` vẫn bị vô hiệu dù không có object `S1` nào: CHA cho C2 gọi thẳng vì lúc biên dịch chỉ có một lớp con đã được liên kết cài đặt method, kèm một dependency “chưa có lớp con nào khác”. Dependency đó gắn với hệ class chứ không gắn với object; `Class.forName` nạp, liên kết và khởi tạo `S1`, và ngay khi `S1` được liên kết thì mã C2 bị `made not entrant` — log của thí nghiệm gốc cũng cho thấy việc này xảy ra trước cả khi có object `S1` nào.",
    k: [
      "Có inline `S0`: 95% vượt ngưỡng 90% của `TypeProfileMajorReceiverPercent`",
      "`S0` được inline sau một guard, các kiểu còn lại đi đường gọi ảo",
      "Mã của `sum` bị vô hiệu (`made not entrant`) dù chưa có object `S1`",
      "CHA phụ thuộc vào các class đã liên kết, không phụ thuộc vào object",
    ],
  },
  "uh-w5-1": {
    a: "Với 2 vCPU, ergonomics đặt `CICompilerCount = 2`: một luồng C1 và một luồng C2, chạy nền nên request không bị chặn để chờ biên dịch nhưng bị lấy mất CPU. Với `limits.cpu: 500m`, quota 0,5 CPU được làm tròn lên nên JVM thấy `Effective CPU Count: 1`; dưới 2 CPU thì máy không phải server-class và JDK 21/25 tự chọn Serial GC. Số luồng biên dịch thì không giảm theo: `CICompilerCount` vẫn là 2 khi JVM thấy 1 CPU, nên một luồng C1 và một luồng C2 tranh nhau đúng nửa CPU đó với các thread xử lý request. Đó là bẫy kép của CPU limit nhỏ: JIT bị bỏ đói nên warm-up kéo dài (thí nghiệm: nửa giây đầu chỉ 18 req/s, chưa đạt 90% tốc độ đỉnh sau 30 giây), còn throttling của CFS giữ p99 kẹt quanh 48 ms.",
    k: [
      "2 vCPU: 1 luồng C1 và 1 luồng C2 (`CICompilerCount = 2`)",
      "500m: JVM thấy 1 CPU, không phải server-class nên chọn Serial GC",
      "Số luồng biên dịch vẫn là 2, tranh nửa CPU với request",
      "Hệ quả: JIT bị bỏ đói, warm-up kéo dài, p99 kẹt vì throttling",
    ],
  },
  "uh-w5-2": {
    a: "`ThreadPoolExecutor.runWorker` là vòng lặp của luồng worker: nó được gọi đúng một lần khi thread khởi động rồi không bao giờ return, nên bộ đếm lời gọi mãi bằng 1 và không bao giờ vượt ngưỡng biên dịch theo lời gọi. Cách duy nhất để nó lên C2 là **OSR**: khi bộ đếm back-edge của vòng lặp vượt ngưỡng (40.000 với C2), JVM biên dịch và chuyển vòng lặp đang chạy sang mã máy mà không cần method return; vì mỗi request chỉ thêm một vòng, những vòng lặp “sống mãi” như vậy được tối ưu sau cùng. Spring Boot chỉ chuyển sang `ReadinessState.ACCEPTING_TRAFFIC` khi các `ApplicationRunner`/`CommandLineRunner` đã chạy xong, trong khi web server đã lắng nghe từ trước đó. Nhờ khoảng hở này một runner có thể tự gọi HTTP vào chính ứng dụng để warm-up trong lúc readiness probe vẫn báo chưa sẵn sàng.",
    k: [
      "`runWorker` chỉ được gọi một lần và không bao giờ return nên bộ đếm lời gọi mãi bằng 1",
      "Chỉ lên C2 bằng OSR khi bộ đếm back-edge vượt ngưỡng (40.000)",
      "`ACCEPTING_TRAFFIC` chỉ sau khi các `ApplicationRunner`/`CommandLineRunner` chạy xong",
      "Web server đã lắng nghe từ trước đó, nên runner có thể tự gọi HTTP để warm-up",
    ],
  },
  "uh-w5-3": {
    a: "Lý do `class_check` nghĩa là guard so sánh class đã thất bại: C2 đã inline theo type profile và canh giả định đó bằng một phép so sánh class, rồi một kiểu receiver chưa từng thấy xuất hiện tại call site (`trap_bci` trỏ đúng lệnh `invokeinterface`). Hành động `maybe_recompile` báo JVM rằng profile đã thay đổi: mã máy cũ bị huỷ, thread quay về interpreter và method được biên dịch lại theo profile mới — cả chu trình mất khoảng một mili-giây. Với một trên một triệu object thoát ra field static, C2 không scalar-replace được phần còn lại: escape analysis của C2 quyết định theo từng điểm cấp phát theo kiểu “tất cả hoặc không”, mà điểm `new` này có một nhánh lưu object ra static nên bị coi là thoát, và mọi lần lặp đều cấp phát thật trên heap. Phải là partial escape analysis của trình biên dịch Graal mới xử lý được đúng trường hợp này.",
    k: [
      "`class_check`: guard so sánh class thất bại vì gặp kiểu receiver mới",
      "`maybe_recompile`: profile đã đổi, huỷ mã máy, về interpreter rồi biên dịch lại",
      "C2 không scalar-replace nữa: escape analysis là “tất cả hoặc không” theo điểm cấp phát",
      "Partial escape analysis chỉ có ở Graal",
    ],
  },
  "uh-w5-4": {
    a: "Java yêu cầu cộng số thực đúng thứ tự từ trái sang phải, mà đổi thứ tự cộng `float`/`double` thì đổi kết quả làm tròn; vector hoá phép cộng dồn nghĩa là cộng nhiều nhóm song song rồi gộp lại, tức đổi thứ tự, nên C2 không được làm — mã máy của vòng `sumF` chỉ gồm các lệnh `vaddss` vô hướng. Nhân hai mảng thì mỗi phần tử kết quả độc lập với phần tử khác, không có ràng buộc thứ tự, nên với AVX-512 một lệnh xử lý được 16 `float`. Ngoài `static final`, C2 tin field của `record` và của hidden class là hằng số. Field instance `final` thông thường thì không (`TrustFinalNonStaticFields = false`), vì reflection và deserialization vẫn có thể ghi đè chúng; cấu hình muốn được gấp hằng số nên nằm ở `static final`.",
    k: [
      "Cộng số thực phải đúng thứ tự trái sang phải; đổi thứ tự là đổi kết quả làm tròn",
      "Nhân từng phần tử độc lập nên vector hoá được (16 `float` mỗi lệnh với AVX-512)",
      "Field của `record` và hidden class được tin là hằng số",
      "Field instance `final` thường thì không: reflection, deserialization có thể ghi đè",
    ],
  },
  "uh-w6-1": {
    a: "CDS chỉ lưu được class do các loader có sẵn của JDK nạp từ jar hoặc thư mục thông thường. Trong fat jar, class nằm ở `BOOT-INF/classes` và trong các jar lồng ở `BOOT-INF/lib`, được nạp bởi class loader riêng do `JarLauncher` của Spring Boot dựng lên, nên CDS không đọc được. Vì vậy phải giải nén trước bằng `java -Djarmode=tools -jar my-app.jar extract --destination application` rồi mới chạy lượt huấn luyện trên bố cục jar thường. `spring.context.exit=onRefresh` dừng ứng dụng ngay sau khi context refresh xong, nên archive chỉ ghi lại giai đoạn khởi động: các bean `@Lazy` và mọi code chỉ chạy khi có request (như đường xử lý HTTP → Spring MVC → Jackson của request đầu tiên) không vào được archive.",
    k: [
      "CDS chỉ lưu class do loader có sẵn của JDK nạp từ jar/thư mục thường",
      "Class trong jar lồng do loader riêng của Spring Boot nạp nên không vào archive được",
      "Giải nén bằng `-Djarmode=tools … extract` trước khi huấn luyện",
      "`onRefresh` dừng ngay sau refresh: bean `@Lazy` và code chỉ chạy khi có request không vào archive",
    ],
  },
  "uh-w6-2": {
    a: "Cột đó đo thời gian từ lúc READY tới khi xong response đầu tiên. Khi cache chỉ ghi lại giai đoạn khởi động (AppCDS, hoặc AOT cache huấn luyện tới READY), request đầu vẫn mất hơn 120 ms để nạp và liên kết toàn bộ đường xử lý HTTP → Spring MVC → Jackson; khi lượt huấn luyện có thêm 3 000 request đi qua đường đó thì chỉ còn 35 ms — cache chỉ giúp cho những gì lượt huấn luyện đã thật sự chạy qua. Với AOT cache, nạp class chỉ còn 6% số mẫu, nhưng thread main vẫn bận gần 0,9 giây vì phần còn lại là code thật sự phải chạy: Tomcat 45%, Spring tạo bean 31%, CGLIB 10%. Số code đó chạy lần đầu nên chạy bằng interpreter (70% số mẫu); cache chứa class đã liên kết và profile chứ không chứa mã máy, nên không bỏ qua được việc này — chỉ có thể dời nó sang lúc build bằng Spring AOT.",
    k: [
      "Huấn luyện chỉ tới READY: request đầu vẫn hơn 120 ms; có tải 3 000 request: còn 35 ms",
      "Cache chỉ giúp phần code mà lượt huấn luyện đã đi qua",
      "Phần còn lại là code framework thật sự phải chạy (Tomcat, tạo bean, CGLIB)",
      "Code đó chạy lần đầu nên bằng interpreter; cache không chứa mã máy",
    ],
  },
  "uh-w6-3": {
    a: "Ảnh CRaC là bản chụp toàn bộ heap của tiến trình đã chạy, nên chứa nguyên mật khẩu DB, token và khoá đang nằm trong bộ nhớ; ai đọc được file ảnh là đọc được secret, vì vậy ảnh phải được bảo vệ như chính secret. Mọi pod khôi phục từ cùng một ảnh có cùng nội dung heap, nên những trạng thái lẽ ra là duy nhất cho từng tiến trình bị nhân bản: ID sinh sẵn, seed ngẫu nhiên, cache theo hostname — code phải làm mới chúng trong `afterRestore`. Còn mọi archive và cache (CDS, AOT) chỉ đúng với chính xác môi trường đã tạo ra chúng: cùng bản JDK, cùng jar, cùng tuỳ chọn JVM, lệch một thứ là cache âm thầm mất tác dụng. Tạo cache bên trong image cuối cùng, sau khi jar đã được chép vào và không bao giờ bị sửa nữa, bảo đảm lượt huấn luyện và lúc chạy thật dùng đúng cùng JDK và cùng file.",
    k: [
      "Ảnh chứa toàn bộ heap: mật khẩu DB, token, khoá",
      "Bị nhân bản: ID sinh sẵn, seed ngẫu nhiên, cache theo hostname; phải làm mới trong `afterRestore`",
      "Cache chỉ đúng với chính xác môi trường đã tạo ra nó (JDK, jar, tuỳ chọn JVM)",
      "Tạo trong image cuối sau khi jar đã chép vào và không bị sửa nữa thì luôn khớp",
    ],
  },
  "uh-w6-4": {
    a: "`Order` tạm không chiếm byte heap nào khi method đã lên C2, mọi chỗ dùng nó được inline vào cùng một đơn vị biên dịch và escape analysis chứng minh nó không thoát (không gán vào field, static hay collection, không bị return ra ngoài vùng đó): C2 scalar-replace, giữ hai field trong thanh ghi. Khi điều kiện không thoả — kể cả lúc còn chạy ở interpreter hay C1 — mỗi `Order(long id, double amount)` tốn 32 byte trên JDK 21: 12 byte header, 4 byte trống căn lề và hai field 8 byte. Pod `limits.cpu: 500m` vừa deploy chịu ít nhất ba hiệu ứng: JVM thấy 1 CPU nên ergonomics tự chọn Serial GC (bài 01, 04); JIT bị bỏ đói vì hai luồng biên dịch tranh nửa CPU với request, giây đầu chậm 26 lần, warm-up hơn 30 giây, p99 kẹt khoảng 48 ms do throttling (bài 07); và khởi động kéo dài, vì service mẫu cần 3,2 giây CPU cho 1,76 giây đồng hồ khi có 2 vCPU (bài 09).",
    k: [
      "0 byte heap khi đã lên C2, chỗ dùng được inline và object không thoát (scalar replacement)",
      "Không thoả thì 32 byte trên JDK 21: 12 header + 4 căn lề + 8 + 8",
      "500m: JVM thấy 1 CPU nên chọn Serial GC",
      "500m: JIT bị bỏ đói, warm-up dài, p99 kẹt vì throttling; khởi động cần nhiều CPU hơn quota",
    ],
  },
  "uh-w7-1": {
    a: "Thread của Tomcat thuộc thread pool nên không bao giờ chết, và stack của một thread đang sống là GC root. Giá trị đặt vào `ThreadLocal` gắn với chính thread đó, nên chừng nào không `remove()` thì vẫn còn một đường từ root tới nó và GC truy vết không được phép thu gom — đây không phải “GC không dọn” mà là “vẫn còn đường đi từ root”, và giá trị sống tiếp qua mọi request sau trên thread ấy. Về vế hai: chi phí truy vết và copying tỉ lệ với lượng object sống chứ không phải lượng rác (full GC trên 173 MB object sống mất 116,9 ms, trên 173 MB rác chỉ 4,4 ms), nên nếu mỗi lần dọn chỉ nhìn vào một vùng mà phần lớn đã là rác thì GC rất rẻ. Đó là ý tưởng **thu gom theo thế hệ**, dựa trên giả thuyết thế hệ yếu: phần lớn object chết trẻ, nên young GC dọn một vùng gần như toàn rác.",
    k: [
      "Thread Tomcat không bao giờ chết, stack của nó là GC root",
      "Không `remove()` thì vẫn còn đường từ root tới giá trị nên không được thu gom",
      "GC tốn công theo object sống, vùng toàn rác thì dọn rất rẻ",
      "Đó là thu gom theo thế hệ (giả thuyết: phần lớn object chết trẻ)",
    ],
  },
  "uh-w7-2": {
    a: "Bật `-Xlog:safepoint` (rẻ, dùng được trên production) hoặc xem sự kiện `jdk.SafepointBegin` trong JFR, rồi so hai con số “Reaching safepoint” và “At safepoint” của mỗi lần dừng. “Reaching safepoint” là time-to-safepoint, tức thời gian chờ mọi thread chạy tới điểm an toàn; “At safepoint” là phần việc thật trong lúc dừng. Log GC chỉ ghi phần sau, nên một pause ghi vài ms có thể đi kèm thời gian chờ dài hơn nhiều lần — trong thí nghiệm bỏ poll ở vòng lặp đếm, JVM chờ 2,3 giây cho một lần dừng chỉ làm việc vài ms. Safepoint cũng không chỉ dành cho GC: deoptimization, một số lệnh `jcmd` và việc chụp thread dump đều cần nó.",
    k: [
      "Bật `-Xlog:safepoint` (hoặc sự kiện JFR `jdk.SafepointBegin`)",
      "So “Reaching safepoint” (thời gian chờ mọi thread dừng) với “At safepoint” (việc thật)",
      "Log GC chỉ ghi phần ở safepoint, không ghi thời gian chờ",
      "Ngoài GC: deoptimization, một số lệnh `jcmd`, chụp thread dump",
    ],
  },
  "uh-w7-3": {
    a: "Không: remembered set của từng region, card table và bitmap đánh dấu cho marking đồng thời đều nằm ngoài heap. NMT mục “GC” (committed) đo được 42 MB ở heap 256 MB và 78 MB ở heap 2 GB (Parallel chỉ 11 MB và 45 MB); với heap nhỏ, phần này có thể bằng 16% chính heap và phải được cộng vào khi tính `limits.memory`. Một pause đơn lẻ dài bất thường — như GC(47) mất 5,2 ms, trong đó pha “Pre Evacuate Collection Set” chiếm 4,03 ms so với trung vị 0,08 ms — chưa chắc là lỗi của GC: trên máy 2 vCPU mà `wrk` cũng đang chạy, worker của GC phải chờ hệ điều hành cho chạy. Trước khi tinh chỉnh, cần nhìn phân bố của cả lần chạy (p90 là 4,08 ms) và các chỉ số CPU của container.",
    k: [
      "Không: remembered set, card table, bitmap marking nằm ngoài heap",
      "NMT mục “GC”: 42 MB ở heap 256 MB, 78 MB ở heap 2 GB",
      "Pause lẻ dài có thể do worker GC phải chờ hệ điều hành cho CPU, chưa chắc lỗi GC",
      "Nhìn phân bố pause (p90) và chỉ số CPU của container trước khi tinh chỉnh",
    ],
  },
  "uh-w7-4": {
    a: "Object từ nửa region trở lên là humongous, nên với region 1 MB ngưỡng là 524 288 byte. G1 không đặt nó vào Eden mà cấp nguyên một hoặc nhiều region liền nhau thẳng ở thế hệ già; vì mỗi lần cấp phát như vậy làm thế hệ già tăng ngay, đó cũng là một lần G1 kiểm tra ngưỡng IHOP, và khi vượt thì GC thành “Concurrent Start”, mở một chu kỳ marking — thí nghiệm payload 547 KB có 624 chu kỳ marking trong 8 giây. Khi evacuation failure, young GC không tìm được region trống để chép object sống sang; những object chưa chép được bị giữ nguyên tại chỗ nên region chứa chúng không được giải phóng, cộng với phần đã chép sang chỗ mới, heap sau GC có thể đầy hơn trước (248M → 255M). Lặp lại là G1 hết cách và rơi về Full GC.",
    k: [
      "Humongous từ nửa region: 524 288 byte với region 1 MB",
      "Humongous đi thẳng vào thế hệ già nên mỗi lần cấp phát là một lần kiểm tra IHOP, dễ mở chu kỳ marking",
      "Evacuation failure: không còn region trống để chép object sống",
      "Object chưa chép được bị giữ tại chỗ nên heap sau GC đầy hơn (248M → 255M)",
    ],
  },
  "uh-w8-1": {
    a: "Shenandoah không đụng vào con trỏ: khi chép object A sang A′, nó ghi địa chỉ bản mới (forwarding) vào mark word của bản cũ và để load-reference barrier dẫn thread tới bản mới, nên tham chiếu trong heap vẫn nén được còn 4 byte. ZGC thì giấu trạng thái ngay trong con trỏ — colored pointer cần đủ 64 bit, với màu nằm ở 16 bit thấp — nên không dùng được compressed oops và mọi tham chiếu dài 8 byte. Dòng “Alloc Tax Rate 9.9x” là thuế cấp phát của pacer: trong pha update references heap chỉ còn 107 MB trống trong khi GC còn phải đi qua 868 MB, nên mỗi MB một thread muốn cấp phát phải được “trả” bằng 9,9 MB việc GC đã xong; nếu chưa đủ, thread đó bị bắt chờ. Đó là **pacing**, và nó không xuất hiện trong bất kỳ con số pause nào.",
    k: [
      "Shenandoah để forwarding trong mark word của object cũ, không đụng vào con trỏ",
      "ZGC dùng colored pointer cần 64 bit nên mất compressed oops",
      "Tax 9.9x: muốn cấp phát 1 MB thì GC phải làm xong 9,9 MB việc, chưa đủ thì thread bị bắt chờ",
      "Pacing không hiện trong số liệu pause",
    ],
  },
  "uh-w8-2": {
    a: "Không có `AlwaysPreTouch`, mỗi TLAB mới của Epsilon là bộ nhớ chưa từng được chạm, kéo theo page fault của hệ điều hành và cache miss: nó dùng 0,65 lõi — nhiều hơn mọi GC — và p50 chậm gấp 2,5 lần. GC thật tái sử dụng cùng vùng Eden đang “nóng” trong cache, nên thu gom còn giữ cho vùng cấp phát nhỏ và nóng. Ở heap 440 MB: G1 có p99 104 ms vì một Full GC 236 ms; ZGC có p99 134 ms vì allocation stall (423 lần, cộng 3,7 giây trong 20 giây, pause dài nhất chỉ 1,4 ms); Shenandoah thế hệ có p99 124 ms vì pacing cộng 2 lần degenerated GC (10 và 31 ms). Trong `jvm.gc.pause` chỉ hiện những thứ là pause thật: Full GC của G1 và degenerated GC của Shenandoah. Allocation stall và pacing chặn từng thread chứ không dừng JVM nên không hiện; phải xem `jdk.ZAllocationStall` trong JFR hoặc `-Xlog:gc+stats`.",
    k: [
      "Epsilon: TLAB mới luôn là bộ nhớ lạnh, gây page fault và cache miss; GC thật giữ Eden nóng",
      "G1: Full GC 236 ms; ZGC: allocation stall; Shenandoah thế hệ: pacing và degenerated GC",
      "Hiện trong `jvm.gc.pause`: Full GC của G1, degenerated GC của Shenandoah",
      "Allocation stall và pacing không phải pause nên không hiện",
    ],
  },
  "uh-w8-3": {
    a: "Pod `cpu=1, memory=1Gi` trên JDK 25 chạy **Serial GC** (dưới 2 CPU nên không phải server-class), heap tối đa 256 MB (`MaxRAMPercentage` 25%) và heap ban đầu 16 MB (`InitialRAMPercentage`, tức 1/64). Trên Actuator, tag `gc` của `jvm.gc.pause` có giá trị `Copy` hoặc `MarkSweepCompact` là Serial (`G1 Young Generation` là G1, `PS Scavenge` là Parallel). Hai lần chạy cùng `-Xmx256m` khác nhau ở heap khởi đầu: JVM không giới hạn thấy 5 979 MB nên bắt đầu với 94 MB và có 43 lần GC trong 30 giây, còn trong pod 1 GB heap bắt đầu ở 16 MB và Serial nới heap rất chậm, nên thế hệ trẻ nhỏ đầy liên tục — 158 lần GC. Để tránh, đặt `-Xms` (hoặc `-XX:InitialRAMPercentage`) bằng heap tối đa: bộ nhớ đó đằng nào cũng phải có trong limit.",
    k: [
      "Serial GC, heap tối đa 256 MB, heap ban đầu 16 MB",
      "Tag `gc` là `Copy` hoặc `MarkSweepCompact` nghĩa là Serial",
      "Pod 1 GB khởi đầu 16 MB (so với 94 MB) và Serial nới heap rất chậm nên GC dày hơn",
      "Đặt `-Xms` hoặc `InitialRAMPercentage` bằng heap tối đa",
    ],
  },
  "uh-w8-4": {
    a: "`limits.cpu: 1` không phải một lõi mà là quota 100 ms thời gian CPU trong mỗi chu kỳ 100 ms, dùng trên bao nhiêu lõi tuỳ ý; đốt hết sớm thì mọi thread của pod bị đóng băng tới chu kỳ sau. Thủ phạm là các cụm CPU xảy ra cùng lúc: Tomcat xử lý nhiều request song song, JIT biên dịch, GC chạy — đủ để đốt quota sớm trong 21% số chu kỳ, nên p99 lên 15,6 ms dù trung bình chỉ dùng 0,42 lõi và pause GC dài nhất chỉ 2,47 ms. Về bộ nhớ, quy tắc là đo phần ngoài heap của chính service, cộng 20–30% dự phòng, phần còn lại mới là heap: 512 MB − 114 MB (G1) − dự phòng ≈ 360 MB, tức `MaxRAMPercentage` khoảng 70%. Đặt 85–90% trong pod này là bị OOMKilled (exit 137).",
    k: [
      "CPU limit là quota 100 ms mỗi chu kỳ 100 ms, hết quota thì mọi thread bị đóng băng",
      "Cụm CPU: Tomcat xử lý nhiều request cùng lúc, JIT biên dịch, GC chạy",
      "Quy tắc: đo phần ngoài heap, cộng 20–30% dự phòng, còn lại mới là heap",
      "512 − 114 − dự phòng ≈ 360 MB, tức `MaxRAMPercentage` khoảng 70%",
    ],
  },
  "uh-w9-1": {
    a: "Với `-Xlog:gc*:file=…`, log GC chỉ nằm trong file bên trong container; mặc định ra stdout chỉ có mức warning trở lên, nên hệ thống chỉ thu stdout thực tế không có log GC nào. Khi có `file=`, JVM tự xoay vòng mặc định 5 file × 20 MB; với mức đo được là 11–13 MB log mỗi giờ (10 file × 20 MB giữ khoảng 15 giờ) thì mặc định chỉ giữ được chừng 7–8 giờ gần nhất, phần cũ hơn bị ghi đè. Nếu chỉ thu được stdout thì dùng `-Xlog:gc:stdout` và chấp nhận ít chi tiết hơn. Ba dấu hiệu theo thứ tự trước `OutOfMemoryError`: (1) heap sau GC tiến dần tới `-Xmx`; (2) `Evacuation Failure` — G1 không còn chỗ để chép object; (3) `Pause Full` mà “sau” gần bằng “trước”, tức Full GC không lấy lại được gì.",
    k: [
      "Log chỉ nằm trong file trong container, stdout mặc định chỉ có warning trở lên",
      "Mặc định xoay vòng 5 file × 20 MB, chỉ giữ được vài giờ gần nhất",
      "Thứ tự: heap sau GC tiến gần `-Xmx`, rồi `Evacuation Failure`, rồi `Pause Full` “sau ≈ trước”",
    ],
  },
  "uh-w9-2": {
    a: "Shallow size chỉ tính chính object: `QuoteService` có header và vài field tham chiếu nên chỉ 32 byte. Retained size là lượng bộ nhớ được giải phóng nếu object biến mất — chính nó cộng mọi object chỉ còn sống nhờ nó; map `cache` của `QuoteService` cùng 180 318 mục `Quote` (khoảng 552 byte mỗi mục) đều bị nó thống trị trong dominator tree, nên retained là 95,9 MB, tức 87% heap. Đọc đường tới GC root từ dưới lên: `Quote` nằm trong `ConcurrentHashMap` ở field `QuoteService.cache`; `QuoteService` là singleton nằm trong map `singletonObjects` của Spring; context Spring (`AnnotationConfigWebApplicationContext`) là biến cục bộ của thread `main`, được giữ suốt đời ứng dụng. Leak trong ứng dụng Spring gần như luôn có hình dạng này: một singleton bean sống mãi, giữ một collection lớn dần.",
    k: [
      "Shallow chỉ tính chính object; retained gồm mọi thứ chỉ còn sống nhờ nó",
      "`QuoteService` thống trị map `cache` và khoảng 180 nghìn mục `Quote`",
      "Đường: `Quote` → `QuoteService.cache` → `singletonObjects` → context Spring → thread `main`",
      "Hình dạng leak Spring: singleton bean sống mãi giữ một collection lớn dần",
    ],
  },
  "uh-w9-3": {
    a: "`MaxDirectMemorySize` mặc định bằng `-Xmx`, nên đặt heap 2 GB là ngầm cho phép thêm 2 GB bộ nhớ native cho direct buffer; trong container nên đặt cờ này tường minh. Soft cache trúng 68,3% so với 18,5% của LRU 5 000 mục vì nó dùng mọi chỗ trống trong heap làm cache. Cái giá là heap luôn gần đầy, và việc đuổi mục khỏi cache được làm theo lô trong 17 lần Full GC (LRU: 0 lần), mỗi lần xoá hàng loạt thay vì từng mục cũ nhất, với pause dài nhất 42,9 ms so với 15,4 ms. Kích thước cache khi đó phụ thuộc vào kích thước heap, lượng rác của các request khác và chính sách nội bộ của GC, không còn là thứ cấu hình hay dự đoán được; một cache có `maximumSize` rõ ràng như Caffeine là lựa chọn kiểm soát được hơn.",
    k: [
      "`MaxDirectMemorySize` mặc định bằng `-Xmx`: heap 2 GB cho phép thêm 2 GB native",
      "Soft cache trúng nhiều hơn vì dùng mọi chỗ trống của heap làm cache",
      "Cái giá: heap luôn gần đầy, đuổi mục theo lô trong 17 lần Full GC",
      "Kích thước cache do GC quyết định, không cấu hình hay dự đoán được",
    ],
  },
  "uh-w9-4": {
    a: "Thứ tự: (1) xác nhận kiểu chết — exit 137 và `OOMKilled` là kernel giết, khác `OutOfMemoryError` của JVM (bài 13), nên heap xanh nghĩa là thủ phạm ở ngoài heap; (2) so `jcmd VM.native_memory summary` với RSS để biết Metaspace, code cache, stack thread, cấu trúc GC chiếm bao nhiêu (bài 13, 15); (3) direct buffer: `MaxDirectMemorySize` mặc định bằng `-Xmx`, xem `jvm.buffer.memory.used` (bài 15); (4) buffer tạm NIO: không có trần, metric direct báo 0, chỉ NMT và RSS thấy (bài 15); (5) nếu RSS vẫn vượt xa NMT thì glibc đang giữ bộ nhớ đã free — thử `System.trim_native_heap` hoặc `MALLOC_ARENA_MAX=2` (bài 15). Với pod 1 lõi, mọi GC đều cho p99 16–26 ms, còn thêm lõi thứ hai đưa tất cả về khoảng 2,4 ms; khi tỉ lệ chu kỳ bị throttle vượt vài phần trăm mà `jvm.gc.pause` vẫn nhỏ thì p99 đang bị quota cắt, đổi GC không cứu được.",
    k: [
      "Exit 137/OOMKilled là kernel giết vì tổng bộ nhớ, không phải heap đầy (bài 13)",
      "So NMT với RSS, rồi direct buffer, buffer tạm NIO, cuối cùng glibc (bài 15)",
      "`-Xmx` chỉ là trần của heap; direct memory mặc định thêm một lượng bằng `-Xmx`",
      "1 lõi: p99 16–26 ms với mọi GC do throttling; thêm lõi mới giảm, đổi GC thì không",
    ],
  },
  "uh-w10-1": {
    a: "Thủ phạm là JIT chứ không phải CPU: C2 biên dịch vòng lặp của thread B, unroll thành hai lần lặp mỗi vòng rồi lập lịch lại các lệnh, và ở bản sao thứ nhất `data` được đọc trước `flag`. Nếu thread A chạy xong cả hai lệnh ghi đúng vào khoảng giữa hai lệnh đọc đó, B thấy `data` cũ (0) và `flag` mới (1) — một tối ưu hợp lệ, vì với một thread đọc hai field độc lập theo thứ tự nào cũng như nhau. Con số 20 815 trên 193 triệu (khoảng 1/9 000) đáng lo vì nó khác 0: ở 5 000 request/giây, tức 300 000 request mỗi phút, tính thô ra tới khoảng 33 lần mỗi phút nếu mọi request đều đi qua khe đó, nên ít nhất cũng vài lần mỗi phút. Trên x86, `volatile` chỉ thêm một lệnh có tiền tố `lock` (`lock addl $0x0,-0x40(%rsp)`) ngay sau mỗi lần ghi, buộc store buffer xả hết trước khi lõi đọc tiếp; chỉ cần một vì mô hình TSO của x86 chỉ cho đảo đúng một kiểu, ghi rồi đọc ô khác.",
    k: [
      "MP: JIT (C2) unroll rồi lập lịch lại, đọc `data` trước `flag` ở một bản sao của vòng lặp",
      "Tần suất khác 0 là đủ: 5 000 req/s chạm khe đó vài lần mỗi phút",
      "`volatile` trên x86 thêm một lệnh `lock addl` sau mỗi lần ghi để xả store buffer",
      "Chỉ cần một lệnh vì TSO chỉ cho đảo kiểu ghi rồi đọc",
    ],
  },
  "uh-w10-2": {
    a: "`v++` là ba bước đọc, cộng, ghi; `volatile` làm mỗi bước nhìn thấy được ngay nhưng không ngăn thread kia chen vào giữa, nên hai thread cùng đọc một giá trị rồi ghi đè lên nhau: thí nghiệm ra 64 964 861 thay vì 100 000 000, mất khoảng 35 triệu. Cần nguyên tử thì đổi sang `AtomicInteger`/`AtomicLong` (lệnh `lock xadd`) hoặc `LongAdder` khi nhiều thread cùng tăng. Với `@Scheduled` gọi `clear()` rồi `putAll()` trên field `HashMap`, ba lỗi chồng nhau là: reader thấy bảng trống giữa `clear()` và `putAll()`; không có happens-before nên có thể thấy một `HashMap` đang sửa dở (bảng băm đang resize); và nếu field không `final` thì thậm chí không chắc thấy object map mới. Cách sửa là dựng bảng mới thành snapshot bất biến rồi công bố bằng đúng một lần ghi vào field `volatile` (hoặc `AtomicReference`), ví dụ `table = Map.copyOf(repo.loadAll())`.",
    k: [
      "`volatile` chỉ lo việc nhìn thấy; đọc–cộng–ghi vẫn là ba bước nên thread khác chen vào được",
      "Đổi sang `AtomicInteger`/`AtomicLong` hoặc `LongAdder`",
      "Ba lỗi: thấy bảng trống giữa `clear()` và `putAll()`; thấy `HashMap` sửa dở; không chắc thấy map mới",
      "Sửa: snapshot bất biến (`Map.copyOf`) công bố qua một lần ghi `volatile`",
    ],
  },
  "uh-w10-3": {
    a: "Trên JDK 25, ba thứ làm khoá nhanh phình thành `ObjectMonitor`: có thread khác tranh khoá (thử CAS lại 13 lần với khoảng chờ tăng dần rồi mới phình), gọi `wait()`/`notify()` vì cần wait set (gọi `wait()` là chắc chắn phình), và lock-stack đầy khi quá 8 khoá nhanh lồng nhau (phình object cũ nhất). Gọi `hashCode()` khi đang giữ khoá chỉ gây phình trên JDK ≤ 21. Biased locking nhanh hơn 12 lần khi chỉ một thread dùng khoá, nhưng cái giá nằm ở lúc thread khác chạm vào: thu hồi bias phải dừng thread đang được thiên vị bằng handshake hoặc safepoint để sửa header an toàn, và khi một class bị thu hồi quá nhiều JVM thu hồi/thiên vị lại hàng loạt ở safepoint. Lý do gỡ bỏ theo JEP 374 vẫn không phải “biased chậm”, mà là lợi ích chủ yếu rơi vào code cũ (`Vector`, `Hashtable`, `StringBuffer`) và khối mã quá phức tạp cản việc thiết kế lại hệ thống đồng bộ hoá.",
    k: [
      "Phình khi: thread khác tranh khoá, gọi `wait()`/`notify()`, lock-stack đầy (quá 8 khoá lồng)",
      "Giá của biased locking nằm ở lúc thread khác chạm vào khoá: phải thu hồi bias",
      "Thu hồi bias cần dừng thread đang được thiên vị bằng handshake hoặc safepoint",
      "Bị gỡ vì phức tạp và chủ yếu lợi cho code cũ, không phải vì chậm",
    ],
  },
  "uh-w10-4": {
    a: "`synchronized` một khoá chung cho 12 316 req/s, `ReentrantLock` 12 705 req/s — chênh 3%, nằm trong sai số giữa các lần chạy; giới hạn thật là chỉ một thread được ở trong vùng găng 50 µs (tối đa 20 000 req/s, thực tế khoảng 12 500 vì mỗi lần trao khoá phải đánh thức một thread đang ngủ). Thứ thật sự tăng thông lượng là bỏ khoá chung hoặc chia thành 16 khoá theo khoá dữ liệu: 30 586 req/s, gấp 2,5 lần mà không đổi dòng logic nào. Trong thread dump, thread chờ `synchronized` hiện `BLOCKED (on object monitor)`, còn chờ `ReentrantLock` hiện `WAITING (parking)`, nên script cảnh báo đếm thread BLOCKED sẽ không thấy gì nếu code dùng `ReentrantLock`. `jdk.JavaMonitorEnter` chỉ ghi lần chờ dài hơn ngưỡng mặc định 20 ms, nên vô số lần chờ ngắn hơn bị che mất; hạ ngưỡng bằng `jdk.JavaMonitorEnter#threshold=1ms` thì mới thấy.",
    k: [
      "Khoảng 12,3 nghìn so với 12,7 nghìn req/s: loại khoá gần như không khác",
      "Tăng thật là rút/chia vùng găng: 16 khoá cho 30 586 req/s (gấp 2,5 lần)",
      "`synchronized` hiện `BLOCKED`, `ReentrantLock` hiện `WAITING (parking)`",
      "Ngưỡng mặc định 20 ms của `jdk.JavaMonitorEnter` che mất các lần chờ ngắn hơn",
    ],
  },
  "uh-w11-1": {
    a: "Dấu hiệu là cộng các pha trong `gc+phases` chỉ được khoảng 102 ms trong khi dòng `Pause` ghi 907 ms, và dấu thời gian giữa các dòng log nhảy 200–400 ms một lần: đó là lúc VM thread đứng chờ ghi log đồng bộ từ bên trong safepoint. `-Xlog:async` (JDK 17) chuyển việc ghi sang một thread riêng với buffer trong bộ nhớ (mặc định 2 MB, `AsyncLogBufferSize`); khi buffer đầy thì dòng log bị bỏ và JVM ghi lại “N messages dropped due to async logging” thay vì bắt GC chờ — pause dài nhất từ 911 ms còn 7,9 ms. Ba công cụ lần lượt trả lời: `-Xlog:safepoint` cho biết có vấn đề không; `-XX:+SafepointTimeout -XX:SafepointTimeoutDelay=200` cho biết thread nào (in tên thread chưa tới poll sau 200 ms); sự kiện JFR `jdk.SafepointLatency` của JDK 25 cho biết dòng code nào, vì nó đo khoảng chờ kèm stack trace.",
    k: [
      "Tổng các pha `gc+phases` (khoảng 102 ms) nhỏ hơn nhiều so với `Pause` (907 ms), dấu thời gian nhảy quãng",
      "`-Xlog:async`: ghi qua thread riêng và buffer; đầy thì bỏ dòng log chứ không bắt GC chờ",
      "`-Xlog:safepoint`: có vấn đề không; `SafepointTimeout`: thread nào",
      "JFR `jdk.SafepointLatency` (JDK 25): dòng code nào",
    ],
  },
  "uh-w11-2": {
    a: "Trần lý thuyết là 200 / 0,05 s = **4 000 rps**, bất kể CPU còn rảnh bao nhiêu: mỗi thread bị một request giữ trọn 50 ms chờ downstream, vượt mức đó thì request phải xếp hàng chờ thread (định luật Little: số thread cần = rps × thời gian chờ). `/fast` chậm đi vì bộ lập lịch virtual thread không chia lượt thời gian: một virtual thread đang tính toán giữ carrier tới khi tự chặn hoặc xong. Với 2 carrier và 2 tác vụ `/cpu` khoảng 800 ms chạy chồng nhau, có những khoảng cả hai carrier đều bận, và request `/fast` đến lúc đó phải xếp hàng tới khi một tác vụ CPU xong — p99 từ 5,7 ms lên 364 ms. Chính vì không bị chia lượt nên tác vụ CPU ít chuyển ngữ cảnh và xong nhanh hơn (835 so với 872 ms): bộ lập lịch FIFO tối ưu thông lượng, đánh đổi bằng độ trễ của việc ngắn. Cách sửa là đẩy phần tính toán sang một pool platform thread riêng.",
    k: [
      "Trần = 200 thread / 0,05 s = 4 000 rps",
      "Virtual thread không được chia lượt: việc CPU giữ carrier tới khi xong",
      "Cả 2 carrier bận thì `/fast` phải xếp hàng chờ một tác vụ CPU xong",
      "Tác vụ CPU xong nhanh hơn vì ít chuyển ngữ cảnh; nên đẩy nó sang pool platform thread riêng",
    ],
  },
  "uh-w11-3": {
    a: "Khi bật virtual thread, metric số thread mất ý nghĩa: `jvm.threads.live` chỉ thấy thread hệ điều hành, mà virtual thread phần lớn thời gian không gắn với thread nào, còn metric thread pool của Tomcat thì biến mất. Thay vào đó cần theo dõi số request đang xử lý ở tầng HTTP, độ trễ, và độ dài hàng đợi của các tài nguyên phía sau; muốn biết request kẹt ở đâu thì dùng `jcmd Thread.dump_to_file -format=json` chứ không phải `Thread.print`. Trong ví dụ gọi ba downstream (200 ms, 1 000 ms và một nhánh lỗi sau 50 ms), với `Future.get()` lần lượt code phải chờ nhánh 1 000 ms xong rồi mới thấy lỗi — sau 1 038 ms — và nếu không cẩn thận nhánh đó còn chạy tiếp sau khi request đã trả lỗi. Với `StructuredTaskScope`, lỗi được thấy sau 65 ms: lỗi đầu tiên huỷ (ngắt) các nhánh còn lại, và khối chỉ thoát khi mọi nhánh đã dừng.",
    k: [
      "Theo dõi số request đang xử lý ở tầng HTTP, độ trễ, độ dài hàng đợi của tài nguyên phía sau",
      "`Future.get()` lần lượt: thấy lỗi sau 1 038 ms, nhánh chậm có thể vẫn chạy tiếp",
      "Scope: thấy lỗi sau 65 ms, các nhánh còn lại bị huỷ",
      "Khối scope chỉ thoát khi mọi nhánh đã dừng",
    ],
  },
  "uh-w11-4": {
    a: "Pod `limits.cpu: 2` có đúng **một** worker: commonPool là pool tĩnh cỡ số CPU JVM thấy trừ 1, mà CPU JVM thấy trong container là CPU limit làm tròn lên. Đặt `-Djava.util.concurrent.ForkJoinPool.common.parallelism=16` chỉ dời ngưỡng sụp chứ không xoá nó: pool vẫn dùng chung cho cả JVM (parallel stream, `supplyAsync` không truyền executor, Caffeine…), worker bị chặn trong `Thread.sleep`, socket hay JDBC vẫn không được bù thread, và theo định luật Little hễ tốc độ gọi × thời gian chờ vượt 16 là hàng đợi lại phình vô hạn. Nó còn nhồi 16 thread vào một pool vốn dành cho việc CPU thuần trên pod chỉ có 2 CPU. Sửa đúng là tách việc chặn khỏi commonPool bằng cách truyền executor riêng làm tham số thứ hai: `CompletableFuture.supplyAsync(() -> client.get(id), taskExecutor)`, chẳng hạn executor của Spring hoặc một executor virtual thread có giới hạn đồng thời.",
    k: [
      "Pod 2 CPU: commonPool có CPU − 1 = 1 worker",
      "`parallelism=16` chỉ dời ngưỡng: pool vẫn dùng chung cả JVM và không bù thread khi worker bị chặn",
      "Tải chặn vượt số worker là hàng đợi lại phình (định luật Little)",
      "Sửa đúng: truyền executor riêng làm tham số thứ hai của `supplyAsync`",
    ],
  },
  "uh-w12-1": {
    a: "Lambda bắt biến tạo một object nhỏ mỗi lần biểu thức được đánh giá: header 12 byte cộng một `int`, tức 16 byte mỗi lần khi còn thông dịch (và cả khi tắt escape analysis hoặc `apply()` không inline được). Sau khi C2 inline được lời gọi, nó thấy object lambda không thoát khỏi vòng lặp và xoá hẳn lệnh cấp phát nhờ escape analysis cộng scalar replacement, còn 0 byte; object chỉ thật sự xuất hiện khi lambda thoát (truyền vào method không inline được, lưu vào field hay collection, trả về). `-XDstringConcat=inline` quay về `StringBuilder` nên không có chi phí liên kết lúc khởi động, nhưng đổi chi phí một lần đó lấy chi phí mỗi lần chạy: sau khi liên kết, indy nối chuỗi nhanh hơn và ít rác hơn (JDK 25: 43 ns và 120 byte/op so với 103 ns và 336 byte/op). Cách hợp lý để bớt phí khởi động là AOT cache của JDK 25, thứ lưu sẵn class lambda và class nối chuỗi đã liên kết.",
    k: [
      "16 byte mỗi lần khi thông dịch (header 12 byte + một `int`)",
      "0 byte sau khi C2 inline được, nhờ escape analysis và scalar replacement",
      "`-XDstringConcat=inline` đổi chi phí một lần lúc khởi động lấy chi phí mỗi lần chạy",
      "Thay thế: AOT cache (JDK 25) trả trước chi phí liên kết",
    ],
  },
  "uh-w12-2": {
    a: "Generic bị xoá khỏi descriptor, bytecode thực thi và object, nhưng vẫn sống trong attribute `Signature` của các khai báo. `List<Order>` ở đây là kiểu tham số của một method, nên kiểu đầy đủ nằm trong Signature của method controller và Spring MVC đọc được nguyên `List<Order>` qua `getGenericParameterTypes()` — không cần `TypeReference`. Method `compareTo` thứ hai là **bridge method** do javac tự sinh: sau erasure `Comparable` chỉ có `compareTo(Object)`, khác chữ ký với `compareTo(Name)`, nên javac thêm `compareTo(Object)` mang cờ `ACC_BRIDGE | ACC_SYNTHETIC`, bên trong `checkcast` sang `Name` rồi gọi method thật. Javac còn chép annotation sang bridge, nên code quét annotation phải lọc bằng `Method.isBridge()` (hoặc dùng `BridgeMethodResolver.findBridgedMethod` của Spring), nếu không sẽ xử lý một method hai lần.",
    k: [
      "Kiểu tham số method được giữ trong attribute `Signature`",
      "Spring MVC đọc `List<Order>` bằng `getGenericParameterTypes()` của method controller",
      "Method thứ hai là bridge `compareTo(Object)` do javac sinh, `checkcast` rồi gọi method thật",
      "Lọc bằng `Method.isBridge()` hoặc `BridgeMethodResolver`, nếu không xử lý một method hai lần",
    ],
  },
  "uh-w12-3": {
    a: "Trên JDK 25, `Method.invoke` với `Method` giữ trong field `static final` tốn khoảng 1,68 ns mỗi lần và không cấp phát gì, còn `Method` trong field thường tốn khoảng 9,21 ns và 32 byte mỗi lần. Lý do: reflection mới (JEP 416) đứng trên `MethodHandle`, và JIT chỉ inline xuyên qua được khi object đó là hằng số; field `static final` được JIT coi là hằng, field thường thì không — khi đó JDK 25 còn chậm hơn JDK 17 hơn hai lần. Với `@Configuration` mặc định, instance cấu hình chính là lớp con CGLIB nên `this.repo()` trong `orderSvc()` rơi vào method đã ghi đè, hỏi bean factory và trả về bean singleton. Đặt `proxyBeanMethods = false` thì không còn lớp con chặn lời gọi: `repo()` chỉ là một lời gọi Java bình thường trên `this`, chạy `new Repo()` mỗi lần, nên `orderSvc` và `paymentSvc` nhận hai `Repo` khác nhau chứ không phải bean dùng chung.",
    k: [
      "`static final`: khoảng 1,68 ns, 0 byte; field thường: khoảng 9,21 ns, 32 byte (JDK 25)",
      "Reflection mới dựa trên `MethodHandle`: JIT chỉ inline xuyên qua khi `Method` là hằng số",
      "Mặc định: lớp con CGLIB chặn `repo()` và trả về bean singleton",
      "`proxyBeanMethods = false`: `repo()` là lời gọi thường, mỗi lần một `new Repo()`",
    ],
  },
  "uh-w12-4": {
    a: "Với một triệu chuỗi mà một nửa không hợp lệ, `Integer.parseInt` trong `try`/`catch` chậm khoảng 40 lần ở độ sâu stack 10 và 250 lần ở độ sâu 150 so với kiểm tra trước. Mỗi `NumberFormatException` được tạo bằng `throw new` nên lần nào cũng chụp đủ stack, mà chi phí chụp stack tỉ lệ với độ sâu; unit test gọi hàm ở stack nông nên trông nhanh, còn bên trong một request Spring stack sâu thì cùng hàm đó trở nên đắt. `%L`/`%M` (và `%F`, `%C`) buộc logger chụp stack ở mỗi dòng log chỉ để biết vị trí gọi, trong khi tên logger thường đã đủ. `Thread.currentThread().getStackTrace()` dựng toàn bộ mảng `StackTraceElement` nên chi phí tăng theo độ sâu (khoảng 27 µs ở 150 frame, 175 µs ở 1 000 frame trên JDK 25), còn `StackWalker` duyệt lười và dừng sớm, chỉ đọc vài frame đầu: khoảng 1,1 µs và không đổi theo độ sâu.",
    k: [
      "Chậm khoảng 40 lần ở độ sâu 10, 250 lần ở độ sâu 150",
      "Mỗi exception chụp đủ stack, chi phí tỉ lệ độ sâu; unit test có stack nông nên không lộ",
      "`%L`/`%M` buộc logger chụp stack ở mỗi dòng log",
      "`getStackTrace()` tăng theo độ sâu; `StackWalker` duyệt lười, khoảng 1,1 µs bất kể độ sâu",
    ],
  },
  "uh-w13-1": {
    a: "Ba điều kiện: container tạm phải chung PID namespace với container ứng dụng (`kubectl debug --target=app`), `jcmd` phải chạy với cùng user như JVM (hoặc root) vì client kiểm tra chủ sở hữu socket attach, và JVM không được chạy với `-XX:+DisableAttachMechanism`; khi đó `jcmd` tìm socket qua `/proc/<pid>/root/tmp`. Con số +12–25% là tính theo phần trăm trên một service thí nghiệm rất nhẹ, chỉ dùng khoảng 10% một lõi. Tính theo tuyệt đối, JFR `profile` tiêu thêm 1–2,5% một lõi, gần như cố định (lấy mẫu thread mỗi 10–20 ms, sự kiện định kỳ) và không tăng theo tải, nên trên service bận thật phần trăm nhỏ hơn nhiều. Thứ tự khi đang có tải: thread dump JSON (`Thread.dump_to_file -format=json`, không dừng gì) → JFR → `GC.class_histogram` (duyệt cả heap trong safepoint) → `GC.heap_dump` (đắt nhất, dừng tỉ lệ với heap và cần đĩa bằng kích thước heap).",
    k: [
      "Chung PID namespace (`--target`), cùng user hoặc root, JVM không bật `DisableAttachMechanism`",
      "+12–25% là phần trăm trên service chỉ dùng khoảng 10% một lõi",
      "Tuyệt đối: thêm 1–2,5% một lõi, gần như cố định, không tăng theo tải",
      "Thứ tự: thread dump JSON → JFR → histogram → heap dump",
    ],
  },
  "uh-w13-2": {
    a: "Phép tính là tốc độ request × lượng rò mỗi request × khoảng thời gian: endpoint rò nhận 30 rps, mỗi request rò 20 KB, hai histogram cách nhau 33 giây, tức 30 × 20 KB × 33 s ≈ 19,8 MB — khớp với +20,6 MB `byte[]` đo được. Histogram chỉ cho biết kiểu object đang lớn lên; muốn biết ai giữ thì cần đường tới GC root (heap dump, hoặc `jdk.OldObjectSample` của JFR). Hai thứ không làm được nếu không restart: Native Memory Tracking, vì nó không bật được lúc đang chạy mà phải có `-XX:NativeMemoryTracking=summary` từ lúc khởi động; và các cờ không manageable như `-Xmx`, lựa chọn GC, `OmitStackTraceInFastThrow`, vì `VM.set_flag` chỉ đổi được 14 cờ manageable trên JDK 25 (cờ khác báo “only 'writeable' flags can be set”). Thread dump, histogram, heap dump, JFR (kể cả khi JVM khởi động không có JFR) và log GC qua `VM.log` đều làm được lúc đang chạy.",
    k: [
      "30 rps × 20 KB × 33 s ≈ 19,8 MB, khớp +20,6 MB",
      "NMT: phải có `-XX:NativeMemoryTracking=summary` từ lúc khởi động",
      "`-Xmx`, GC, `OmitStackTraceInFastThrow`: cờ không manageable nên `VM.set_flag` không đổi được",
      "Thread dump, histogram, heap dump, JFR, log GC (`VM.log`) đều làm được không cần restart",
    ],
  },
  "uh-w13-3": {
    a: "`pool-N-thread-M` là tên mặc định của `Executors.defaultThreadFactory()`, và N tăng mỗi khi có ai tạo một pool mới; 300 pool trong 15 giây ở 20 rps nghĩa là mỗi request tạo một pool (mỗi pool 4 thread) rồi không bao giờ `shutdown`, nên thread chỉ tồn tại mà không làm gì và tích luỹ mãi. Cách sửa là dùng một pool chung dưới dạng bean được quản lý vòng đời, hoặc `try (var pool = Executors.newFixedThreadPool(4)) { … }`: từ JDK 19 `ExecutorService` là `AutoCloseable`, `close()` chờ việc xong rồi shutdown. p99 của bản lỗi vẫn chỉ 15,2 ms vì các thread thừa không làm chậm request: độ trễ trông bình thường cho tới tận lúc pod bị giết, nên alert chỉ dựa trên latency hay error rate im lặng suốt 90 giây. Nên cảnh báo trên số thread hoặc bộ nhớ cgroup (`container_memory_working_set_bytes`), những thứ kêu ngay từ phút đầu.",
    k: [
      "N tăng mỗi lần tạo pool mới: 300 pool / 15 s ở 20 rps là một pool mỗi request, không bao giờ shutdown",
      "Từ JDK 19 `ExecutorService` là `AutoCloseable`: dùng try-with-resources, hoặc một pool chung là bean",
      "Độ trễ vẫn bình thường tới lúc chết nên alert theo latency/error rate im lặng",
      "Cảnh báo trên số thread hoặc `container_memory_working_set_bytes`",
    ],
  },
  "uh-w13-4": {
    a: "Kịch bản 1 (CPU cao sau deploy) thuộc Chặng II: regex `(.*?,){11}` là code nóng duy nhất. Kịch bản 2 (spike định kỳ) thuộc Chặng IV vì khoá của job định kỳ, cộng Chặng III vì pod nhỏ tự chọn SerialGC và có Full GC trong lúc refresh. Kịch bản 3 (OOMKilled) thuộc Chặng I vì RSS và cgroup lớn hơn heap nhiều, Chặng III vì heap không phải thủ phạm, và Chặng IV vì pool không bao giờ đóng; Chặng VI cấp công cụ cho cả ba. Runbook cần ghi tên pod cụ thể, lệnh mượn công cụ `kubectl debug -it <pod> --image=eclipse-temurin:25-jdk --target=<container> -- bash` (chạy `jcmd` cùng user với app), nơi lưu file JFR như `filename=/tmp/incident.jfr` kèm lệnh `kubectl cp` để lấy ra, và thứ tự đi từ bằng chứng rẻ tới đắt trước khi restart. Bốn đường phải có sẵn trên dashboard cho bước ②: CPU, p99, bộ nhớ (RSS và heap) và số thread.",
    k: [
      "Kịch bản 1: Chặng II (regex là code nóng); kịch bản 2: Chặng IV (khoá) và III (SerialGC, Full GC)",
      "Kịch bản 3: Chặng I (RSS/cgroup ≫ heap), III (heap không phải thủ phạm), IV (pool không đóng)",
      "Runbook: tên pod, lệnh `kubectl debug … --target`, chỗ lưu file JFR, giữ bằng chứng trước khi restart",
      "Bốn đường: CPU, p99, bộ nhớ (RSS và heap), số thread",
    ],
  },
};
