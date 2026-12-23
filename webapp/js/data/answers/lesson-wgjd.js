// Đáp án mẫu cho câu tự kiểm — track Đọc The Well-Grounded Java Developer (ấn bản 2) (wgjd).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "wg-w1-1": {
    a: "Mã nguồn Java được `javac` chuyển thành bytecode trong class file, bytecode ban đầu được JVM thông dịch rồi tới một lúc nào đó mới được biên dịch JIT thành mã máy, nên câu trả lời đúng là \"cả hai\". Bytecode chỉ là ngôn ngữ trung gian chứ không phải mã máy, vì vậy `javac` thực chất là một **trình sinh class file** chứ không phải compiler theo nghĩa của `gcc`; compiler thực sự là JIT compiler chạy tại runtime. Với Oracle JDK, kể từ JDK 11 Oracle chỉ cung cấp hỗ trợ và cập nhật trong sáu tháng cho mỗi phiên bản, nên sau mốc đó còn hai lựa chọn: trả tiền cho Oracle để tiếp tục có hỗ trợ và cập nhật, hoặc chuyển sang một bản phân phối OpenJDK khác như Eclipse Adoptium hay Amazon Corretto.",
    k: [
      "Bytecode được thông dịch trước rồi mới được biên dịch JIT, nên Java là \"cả hai\"",
      "`javac` chỉ là trình sinh class file; compiler thực sự là JIT compiler chạy tại runtime",
      "Sau sáu tháng: trả tiền cho Oracle, hoặc chuyển sang bản phân phối OpenJDK khác (Adoptium, Corretto...)",
    ],
  },
  "wg-w1-2": {
    a: "Java chỉ dùng phần khai báo để suy diễn kiểu của `var`. Với `var names = new ArrayList<String>();` vế phải cho biết chính xác kiểu, còn `null` có thể gán cho biến thuộc bất kỳ kiểu tham chiếu nào nên không có thông tin gì về kiểu của `n`. \"Thiếu xác định\" (underdetermined) là thuật ngữ toán học liên hệ số phương trình với số biến: hệ phương trình ràng buộc kiểu mà bộ suy diễn phải giải không đủ ràng buộc để ra một nghiệm. Về tính năng preview, lý do phản đối là nó được hiện thực sâu trong chính ngôn ngữ (cần hỗ trợ từ `javac`, định dạng bytecode, class file và class loading), chỉ chạy khi bật flag ở cả compile time lẫn runtime, và được biểu diễn bằng một phiên bản định dạng class file chưa hoàn thiện, có thể không bao giờ được Java production nào hỗ trợ; vì vậy nó chỉ hợp cho thử nghiệm, khác với tính năng incubating vốn chỉ là một API trong module riêng.",
    k: [
      "`null` gán được cho mọi kiểu tham chiếu nên không có thông tin kiểu; chỉ phần khai báo được dùng để suy diễn",
      "\"Thiếu xác định\": hệ ràng buộc kiểu không đủ ràng buộc để giải ra một kiểu duy nhất",
      "Preview cần flag ở cả compile time và runtime, dùng định dạng class file chưa chốt nên không dùng được trong production",
    ],
  },
  "wg-w1-3": {
    a: "Tên module được hệ thống module tự sinh, dẫn xuất từ tên của tệp JAR. So với module thật, một automatic module export mọi package nó chứa và tự động phụ thuộc vào mọi module khác trên module path, vì nó không khai báo tường minh phụ thuộc cũng không quảng bá API của mình; do đó không có đóng gói thật sự lẫn thông tin phụ thuộc đáng tin, và sách gọi nó là không phải công dân hạng nhất. Về vế sau, mọi class và JAR trên classpath đều bị gom vào **unnamed module**, mà mã modular không thể phụ thuộc vào unnamed module, nên một module không thể tham chiếu bất cứ thứ gì trên classpath. Muốn dùng JAR chưa module hóa thì phải chuyển nó sang module path (bỏ khỏi classpath) để nó thành automatic module rồi `requires` theo tên đó.",
    k: [
      "Tên automatic module được tự sinh từ tên tệp JAR",
      "Automatic module export mọi package và phụ thuộc mọi module trên module path, nên không có đảm bảo như module thật",
      "Classpath nằm trong unnamed module, mã modular không thể phụ thuộc vào unnamed module",
      "Cầu nối là đưa JAR sang module path để thành automatic module",
    ],
  },
  "wg-w1-4": {
    a: "Có tên module chưa đủ, vì `jlink` cần một `module-info.class` thật cho từng phụ thuộc: nó dựa vào thông tin khai báo mạnh trong module graph để chắc chắn tuyệt đối rằng mọi phần cần thiết của JRE được đưa vào bundle. Automatic module không khai báo nó cần gì, nên dựng một runtime rút gọn từ đó rất có khả năng không an toàn; sách nói thẳng `jlink` chỉ hoạt động khi mọi phụ thuộc đã module hóa hoàn toàn và \"ngay cả automatic module cũng không đủ\". Còn migrate thẳng 8 lên 17 đau đầu hơn vì ngữ nghĩa đóng gói đối với reflection đã đổi: `--illegal-access` mặc định thành `deny` ở Java 16 và mất hoàn toàn tác dụng ở Java 17, chỉ còn `--add-opens` cho từng package. Đi qua Java 11 thì truy cập reflection trái phép mới chỉ bị cảnh báo, đội có một chặng để sửa trước khi bị chặn hẳn.",
    k: [
      "`jlink` cần `module-info.class` thật của từng phụ thuộc để tính đúng phần JRE phải đưa vào bundle",
      "Automatic module không khai báo phụ thuộc nên không đủ, dù đã có tên",
      "`--illegal-access` mặc định `deny` từ Java 16 và bị loại bỏ tác dụng ở Java 17, chỉ còn `--add-opens` theo từng package",
      "Đi thẳng 8 lên 17 là gặp đóng gói reflection chặt ngay, không có chặng cảnh báo để sửa dần",
    ],
  },
  "wg-w2-1": {
    a: "Trước khi ghi hằng vào class file, `javac` lần lượt chuyển các ký tự kết thúc dòng thành LF, loại bỏ khoảng trắng thừa bao quanh block (phần thụt lề chỉ để mã nguồn đẹp), rồi mới diễn giải các escape sequence. Escape được diễn giải sau cùng để block có thể chứa escape sequence dạng literal như `\\n` mà không bị hai bước trước sửa đổi hay xóa bỏ; nếu làm sớm hơn, ký tự sinh ra từ escape sẽ bị chuẩn hóa dòng hoặc bị cắt như khoảng trắng thụt lề. Với switch expression, khi mọi hằng enum khả dĩ đều có mặt thì phép khớp là toàn phần và compiler dùng được tính vét cạn của enum nên không cần `default`. Với `int` có khoảng bốn tỷ giá trị khả dĩ, không thể liệt kê hết, nên luôn phải có `default`; thiếu nó là lỗi biên dịch \"the switch expression does not cover all possible input values\".",
    k: [
      "Thứ tự: chuẩn hóa kết thúc dòng thành LF, xóa khoảng trắng thụt lề bao quanh, rồi diễn giải escape sequence",
      "Diễn giải escape sau cùng để escape literal như `\\n` không bị hai bước trước sửa hay xóa",
      "Enum: đủ mọi hằng thì phép khớp toàn phần, compiler biết tính vét cạn nên bỏ được `default`",
      "`int` có khoảng bốn tỷ giá trị nên bắt buộc có `default`, thiếu là lỗi biên dịch",
    ],
  },
  "wg-w2-2": {
    a: "Không cần `default`: compiler khảo sát được mọi subtype được phép của sealed interface (danh sách trong `permits`), nên khi các case đã phủ cả `MarketOrder` lẫn `LimitOrder` nó kết luận phép khớp là toàn phần và `default` chỉ là mã chết. Toàn phần không bao gồm `null`, nên ví dụ của sách vẫn viết tường minh `case null` để tránh `NullPointerException`. Với compact constructor, danh sách tham số không được viết ra mà được khai báo ngầm định theo các component của record, và thân chỉ chứa mã kiểm tra hợp lệ hoặc chuẩn hóa (ví dụ ném `IllegalArgumentException` khi `units < 1`); phần mã khởi tạo còn lại, tức gán tham số vào field, do compiler cung cấp. Với canonical constructor tường minh, đầy đủ thì phải tự viết danh sách tham số và tự gán từng field, và chỉ nên dùng khi cần làm việc thật như tạo bản sao phòng vệ.",
    k: [
      "Không cần `default` vì compiler biết mọi subtype được phép qua `permits` và thấy phép khớp toàn phần",
      "Vẫn nên có `case null` tường minh, nếu không giá trị null gây `NullPointerException`",
      "Compact constructor: tham số ngầm định, thân chỉ kiểm tra hợp lệ hoặc chuẩn hóa, compiler tự sinh phần gán field",
      "Canonical constructor tường minh phải tự khai báo tham số và tự gán mọi field",
    ],
  },
  "wg-w2-3": {
    a: "Lần chạm thứ hai JVM ném `NoClassDefFoundError` (thông báo dạng \"Could not initialize class ...\"), không phải `ExceptionInInitializerError` của lần đầu. Lý do là JVM hiện thực **negative caching** cho lần nạp thất bại: bảng metadata nội bộ ghi nhận class này đã từng được gặp nhưng không có class hợp lệ nào được nạp, nên việc nạp không được thử lại và exception gốc không xảy ra lần nữa. Vì vậy bắt rồi nuốt lỗi lần đầu không cứu được chương trình. Để phân giải một `Fieldref` cần lần theo hai mục nó trỏ tới: một mục `Class` (mục này trỏ tới một `Utf8` giữ tên class chứa field) và một mục `NameAndType` (trỏ tới hai `Utf8` giữ tên field và type descriptor). Trong ví dụ của sách, #10 là #1.#11, #11 là #5:#6, cho ra field `inst` kiểu `ScratchImpl` trong chính class `ScratchImpl`.",
    k: [
      "Lần sau ném `NoClassDefFoundError`, không phải `ExceptionInInitializerError` ban đầu",
      "JVM negative caching lần nạp thất bại: không thử nạp hay khởi tạo lại class",
      "`Fieldref` trỏ tới `Class` (rồi `Utf8` tên class) và `NameAndType` (rồi `Utf8` tên field và type descriptor)",
    ],
  },
  "wg-w2-4": {
    a: "Với một method static như `static int add(int a, int b)`, bytecode là `iload_0`, `iload_1`, `iadd`, `ireturn` (method instance thì là `iload_1`, `iload_2` vì ô 0 giữ `this`). Mỗi lệnh load đẩy một biến cục bộ lên evaluation stack của method; `iadd` lấy hai giá trị trên đỉnh stack ra, cộng lại rồi đẩy kết quả lên; `ireturn` lấy giá trị `int` trên đỉnh stack và trả nó về operand stack của caller. JVM không có thanh ghi, mọi phép tính đều đi qua stack này. Gọi qua reflection chậm hơn vì không phải một lệnh `invoke` trực tiếp mà đi vòng qua đối tượng `Method`: đối số bị gom vào mảng, kiểu nguyên thủy phải boxing và unboxing, kiểm soát truy cập bị kiểm tra lúc gọi, và theo sách cơ chế này không thân thiện với trình biên dịch JIT nên khó được tối ưu như lời gọi thường.",
    k: [
      "Dãy lệnh: hai lệnh `iload` rồi `iadd` rồi `ireturn`",
      "Load đẩy giá trị lên stack; `iadd` lấy hai giá trị ra và đẩy tổng lên; `ireturn` lấy đỉnh stack trả về caller",
      "Reflection chậm vì gọi gián tiếp qua `Method`: boxing/unboxing, mảng đối số, kiểm tra truy cập, không thân thiện với JIT",
    ],
  },
  "wg-w3-1": {
    a: "Tăng tốc tối đa là `1 / s` = 1 / 0,1 = 10 lần, dù có thêm bao nhiêu lõi: phần tuần tự luôn tốn ít nhất `s * T1`, nên khi N tăng thì `T(N) = s + (1/N) * (T1 - s)` chỉ hội tụ về phần tuần tự đó chứ không về 0. Với `StringStack`, điểm nguy hiểm trong `push()` nằm ngay sau dòng `values[current] = s;` và trước dòng `current = current + 1;`. Nếu context switch xảy ra ở đó, luồng khác nhìn vào sẽ thấy mảng `values` đã được cập nhật còn chỉ số `current` thì chưa, tức đối tượng ở trạng thái không nhất quán; một `push()` khác lúc này sẽ ghi đè lên đúng ô vừa ghi. Đây là lý do sách đưa ra chiến lược không bao giờ trả về hay gọi phương thức không private khi đối tượng đang không nhất quán, và phải bảo vệ nó bằng khóa trong lúc đó.",
    k: [
      "Tăng tốc tối đa là `1 / s`, với `s` = 0,1 là 10 lần",
      "Context switch giữa `values[current] = s` và `current = current + 1`",
      "`values` đã được cập nhật nhưng `current` chưa tăng nên đối tượng không nhất quán",
    ],
  },
  "wg-w3-2": {
    a: "`balance++` tương đương `balance = balance + 1`, tức một lần đọc rồi một lần ghi mà giá trị ghi phụ thuộc vào giá trị vừa đọc. `volatile` không khóa gì cả; nó chỉ đảm bảo cho một thao tác đơn lẻ, hoặc một lần đọc (luôn đọc lại từ bộ nhớ chính) hoặc một lần ghi (luôn được đẩy ngay tới bộ nhớ chính), chứ không gộp cả hai thành một đơn vị. Vì thế luồng khác có thể chen vào giữa lần đọc và lần ghi, và sách nêu quy tắc: chỉ dùng `volatile` khi phép ghi không phụ thuộc trạng thái hiện tại của biến. Trong `FSOMain`, luồng tA gọi `a.transferTo(b, 1)` nên giữ khóa A rồi cần khóa B cho `other.deposit()`, còn tB gọi `b.transferTo(a, 1)` nên giữ B rồi cần A; hai thứ tự A, B và B, A ngược nhau khiến mỗi luồng chờ khóa luồng kia đang giữ. Kỹ thuật sách đề xuất là mọi luồng luôn lấy khóa theo cùng một thứ tự.",
    k: [
      "`++` là đọc rồi ghi, một cập nhật phụ thuộc trạng thái hiện tại",
      "`volatile` chỉ đảm bảo một lần đọc hoặc một lần ghi đơn lẻ, không khóa, không gộp hai thao tác",
      "Deadlock: tA lấy khóa A rồi B, tB lấy khóa B rồi A",
      "Cách tránh: mọi luồng luôn lấy khóa theo cùng một thứ tự",
    ],
  },
  "wg-w3-3": {
    a: "Phép ghi của A Happens-Before phép đọc của B. Điều này ghép từ hai quy tắc chính: \"một phép ghi vào một biến volatile Synchronizes-With các phép đọc sau đó từ biến đó\", và \"nếu hành động A Synchronizes-With hành động B thì A Happens-Before B\". Hệ quả là B chắc chắn thấy giá trị A đã ghi, miễn là không có phép ghi nào khác chen vào. Còn chuyện mã chạy đúng nhiều lần trên một máy thì không chứng minh được gì, vì các quy tắc JMM chỉ là những đảm bảo **tối thiểu**: một JVM thực có thể hành xử tốt hơn nhiều so với mức đặc tả yêu cầu. Hành vi tốt đó có thể chỉ là điều kỳ quặc của đúng JVM ấy đang che một lỗi concurrency, tạo cảm giác an toàn giả; mã chỉ đúng khi lập luận được bằng chuỗi Happens-Before, không phải khi chạy thử không thấy lỗi.",
    k: [
      "Ghi volatile Synchronizes-With các lần đọc sau đó của cùng biến",
      "A Synchronizes-With B thì A Happens-Before B, nên phép ghi Happens-Before phép đọc và B thấy giá trị đã ghi",
      "Quy tắc JMM là đảm bảo tối thiểu; JVM cụ thể có thể hành xử tốt hơn và che lỗi concurrency",
    ],
  },
  "wg-w3-4": {
    a: "Với khối `synchronized (this)`, compiler chèn thẳng vào bytecode lệnh `monitorenter` và các lệnh `monitorexit` (kể cả trên đường thoát do exception), nên việc lấy và nhả khóa nằm ngay trong dãy lệnh. Với modifier `synchronized` trên phương thức thì không có lệnh monitor nào; modifier chỉ hiện diện trong flag của phương thức dưới dạng `ACC_SYNCHRONIZED`, và trình thông dịch bytecode khi thực thi lệnh `invoke` sẽ kiểm tra flag đó để lấy khóa trước khi chạy thân phương thức. Trong ví dụ phí ATM, luồng A chạy `safeWithdraw(amount, true)` đã thực hiện `putfield` thứ nhất (trừ số tiền rút) nhưng chưa tới `putfield` thứ hai (trừ phí); đúng lúc đó luồng B chạy `getfield` rồi `dreturn` của `getRawBalance()`, vốn không kiểm tra khóa nào. B nhận về số dư đã trừ tiền nhưng chưa trừ phí, một nonrepeatable read không ứng với trạng thái thực nào.",
    k: [
      "Khối: compiler sinh `monitorenter`/`monitorexit` trong bytecode",
      "Phương thức: chỉ có flag `ACC_SYNCHRONIZED`, trình thông dịch kiểm tra ở lệnh `invoke` rồi lấy khóa",
      "Lần đọc `getfield` của `getRawBalance()` chen giữa hai `putfield` của `safeWithdraw()`",
      "Giá trị đọc được đã trừ tiền rút nhưng chưa trừ phí (nonrepeatable read)",
    ],
  },
  "wg-w4-1": {
    a: "`AtomicInteger` cung cấp các phương thức atomic (được ăn cả, ngã về không) cho cập nhật phụ thuộc trạng thái: `getAndIncrement()` vừa trả về giá trị hiện tại vừa tăng biến trong một thao tác không thể bị chen ngang, nên không thể có hai đối tượng nhận cùng một `accountId`. Với `volatile int`, phép `nextAccountId++` vẫn là đọc rồi ghi; `volatile` chỉ đảm bảo từng lần đọc hoặc ghi đơn lẻ, nên hai luồng có thể cùng đọc một giá trị và sinh trùng số. Đó là điều sách nói không thể làm với biến volatile nếu không dùng khóa, trong khi atomic làm được mà thường vẫn lock-free. Còn `AtomicBoolean` không dùng được ở chỗ đang khai báo `Boolean` vì các class atomic không kế thừa từ những class có tên tương tự: `AtomicBoolean` không phải một `Boolean`, cũng như `AtomicInteger` không phải `Integer` dù nó có kế thừa `Number`, nên phải đổi kiểu khai báo và đọc ghi qua phương thức của nó.",
    k: [
      "`getAndIncrement()` đọc và tăng trong một thao tác atomic nên không có hai luồng nhận cùng một số",
      "`++` trên `volatile` là đọc rồi ghi, `volatile` không bảo vệ được cập nhật phụ thuộc trạng thái nếu không có khóa",
      "Class atomic không kế thừa class cùng tên: `AtomicBoolean` không phải `Boolean` nên không thế chỗ được",
    ],
  },
  "wg-w4-2": {
    a: "Tiêu chí là ID tài khoản: `firstLock` luôn là khóa của đối tượng có `accountId` nhỏ hơn, `secondLock` là khóa của đối tượng có ID lớn hơn. Tiêu chí này tạo ra một thứ tự lấy khóa giống nhau ở mọi luồng, không phụ thuộc ai gọi ai: dù là `a.transferTo(b)` hay `b.transferTo(a)`, cả hai đều lấy khóa của tài khoản ID nhỏ trước, nên không thể có chuyện mỗi luồng giữ một khóa và chờ khóa kia. Nếu lấy theo thứ tự lời gọi (khóa của mình trước, của `other` sau) thì hai lời gọi ngược chiều lại cho hai thứ tự ngược nhau như ở chương 5. Cả hai khóa đều phải được nhả trong `finally`, vì `Lock` không tự nhả khi có exception. Về `CountDownLatch`, count chỉ giảm chứ không đặt lại được; khi đã về 0 thì latch mở vĩnh viễn và `await()` không làm gì nữa mà trả về ngay, nên lượt chờ thứ hai sẽ không chặn. Mỗi lượt nạp cache cần một latch mới.",
    k: [
      "Khóa của tài khoản có `accountId` nhỏ hơn luôn được lấy trước",
      "Thứ tự theo ID là cố định cho mọi luồng, còn thứ tự theo lời gọi đảo chiều khi hai luồng chuyển ngược nhau",
      "`unlock()` phải nằm trong `finally` vì `Lock` không tự nhả khi có exception",
      "`CountDownLatch` không đặt lại được: count về 0 thì `await()` trả về ngay, lượt sau cần latch mới",
    ],
  },
  "wg-w4-3": {
    a: "Lock striping chuyển khóa từ toàn bộ cấu trúc xuống từng hash chain (bucket) riêng lẻ: khi thay đổi hoặc đọc chỉ cần khóa đúng chain đang đụng tới. Hai luồng thao tác trên hai chain khác nhau vì thế giữ hai khóa khác nhau và không phải chờ nhau, còn nếu cùng chạm một chain thì chúng tranh cùng một khóa nên vẫn loại trừ nhau; nhìn chung thông lượng tốt hơn hẳn so với synchronize cả map. Về queue, chỉ `ArrayBlockingQueue` thực sự buộc producer chậm lại: kích thước của nó cố định bằng mảng đứng sau, nên khi producer nhanh hơn consumer thì queue đầy, `put()` chặn, và producer phải giảm tốc độ tạo tác vụ, đó là **back pressure**. `LinkedBlockingQueue` thường được tạo không giới hạn, kích thước là `Integer.MAX_VALUE`, nên về lý thuyết `put()` có thể chặn nhưng thực tế không bao giờ chặn và producer cứ ghi với tốc độ không giới hạn.",
    k: [
      "Lock striping: khóa nằm ở từng hash chain (bucket) chứ không phải cả map",
      "Khác chain thì khác khóa nên chạy song song; cùng chain thì vẫn loại trừ nhau",
      "`ArrayBlockingQueue` có kích thước cố định, đầy thì `put()` chặn và producer phải chậm lại (back pressure)",
      "`LinkedBlockingQueue` mặc định cỡ `Integer.MAX_VALUE` nên `put()` thực tế không bao giờ chặn",
    ],
  },
  "wg-w4-4": {
    a: "Dung lượng của pool giảm vĩnh viễn: theo sách, luồng executor trong fixed-thread pool đã chết thì không được thay thế, và một tác vụ lặp vô hạn cũng \"đánh cắp\" luôn luồng đang chạy nó. Pool hai luồng vì thế chỉ còn một luồng nhận việc, các tác vụ mới dồn lại trong queue, và nếu chuyện lặp lại thì pool bị bỏ đói, không còn luồng nào xử lý việc tiếp theo. (Trên JDK thật, `ThreadPoolExecutor` tạo luồng mới thay cho luồng chết vì exception; luồng kẹt trong vòng lặp vô hạn thì mất hẳn.) Về `getNthPrime()`, mã như đã viết không có cơ chế nào để hủy: `cancel(true)` chỉ gửi yêu cầu ngắt tới luồng đang chạy tác vụ chứ không tự dừng phép tính. `findPrime()` phải chủ động hợp tác, tức trong vòng lặp tính toán định kỳ kiểm tra trạng thái interrupt của luồng hiện tại (hoặc để `InterruptedException` thoát ra) rồi dừng sớm khi thấy mình đã bị hủy.",
    k: [
      "Theo sách, luồng executor chết trong fixed-thread pool không được thay thế, tác vụ lặp vô hạn chiếm luôn một luồng",
      "Pool mất dần dung lượng, cuối cùng bị bỏ đói và không xử lý được việc mới",
      "`cancel(true)` chỉ là yêu cầu ngắt, không tự dừng được phép tính",
      "`findPrime()` phải tự kiểm tra trạng thái interrupt trong vòng lặp và thoát sớm",
    ],
  },
  "wg-w5-1": {
    a: "Đại lượng mô tả hiện tượng này là **scalability**: sự thay đổi của throughput (hoặc latency) khi tài nguyên được thêm vào hệ thống. Hệ thống A không đạt mở rộng tuyến tính hoàn hảo, vì theo sách tuyến tính hoàn hảo nghĩa là throughput tăng gấp đôi khi số server tăng gấp đôi, còn ở đây chỉ được 1,5 lần. Điều đó cũng bình thường: sách nói mở rộng tuyến tính hoàn hảo rất, rất khó đạt trong hầu hết hoàn cảnh và nhắc tới định luật Amdahl; scalability cũng không phải hằng số, hệ thống có thể mở rộng gần tuyến tính tới một điểm rồi suy giảm. Về câu trích của Knuth, phần đầu nói lập trình viên phí thời gian lo về tốc độ của những phần không quan trọng, và sách đọc đó là lời nhắc ngầm về nhu cầu **đo lường**: không có phép đo thì không thể xác định phần nào của chương trình là quan trọng. Phải đo trước rồi mới được kết luận một phần là không quan trọng.",
    k: [
      "Đó là scalability: throughput hoặc latency thay đổi ra sao khi thêm tài nguyên",
      "Tuyến tính hoàn hảo là gấp đôi server cho gấp đôi throughput; 1,5 lần thì chưa đạt",
      "Phải có phép đo trước: không đo thì không xác định được phần nào của chương trình quan trọng",
    ],
  },
  "wg-w5-2": {
    a: "Định luật Moore chỉ nói về số transistor trên một chip (xấp xỉ gấp đôi sau mỗi hai năm), không nói gì về tốc độ xung nhịp hay hiệu năng mà mã nhận được; sách còn gọi ý tưởng xung nhịp cao hơn nghĩa là hiệu năng tốt hơn là một sự đơn giản hóa thô thiển. Tốc độ bộ nhớ cải thiện với số mũ nhỏ hơn số transistor, nên lõi xử lý dễ nhàn rỗi vì chờ dữ liệu; transistor dư được dùng cho cache và nhiều lõi hơn, những thứ mã không tự động hưởng lợi. Trong Listing 7.1, một cache line L1 dài 64 byte và một `int` rộng 4 byte, nên `touchEveryLine()` chạm một trong mỗi 16 phần tử cũng đã chạm mọi cache line của mảng 2 MiB. `touchEveryItem()` ghi nhiều gấp 16 lần nhưng đọc đúng bằng ấy cache line, và chính thời gian chuyển dữ liệu từ bộ nhớ chính vào cache CPU chi phối hồ sơ hiệu năng, vượt xa số chu kỳ dùng để sửa dữ liệu, nên hai hàm chạy gần như ngang nhau.",
    k: [
      "Định luật Moore nói về số transistor, không phải tốc độ xung nhịp hay hiệu năng",
      "Tốc độ bộ nhớ tăng chậm hơn số transistor nên CPU phải chờ dữ liệu",
      "Hai hàm chạm cùng số cache line (64 byte, tức 16 `int` mỗi line)",
      "Thời gian nạp dữ liệu từ bộ nhớ chính vào cache chi phối, không phải số phép ghi",
    ],
  },
  "wg-w5-3": {
    a: "Không có survivor space thì đối tượng vừa tạo ngay trước lần young collection, dù đời ngắn, sẽ bị GC đánh dấu là \"sống\" và được thăng cấp thẳng vào Tenured. Nó chết gần như ngay sau đó nhưng vẫn chiếm chỗ ở Tenured cho tới lần Tenured được thu gom tiếp theo, vì Tenured không được dọn trong young collection. Hệ quả là Tenured đầy lên nhanh bởi rác đời ngắn, nên lần thu gom Tenured tiếp theo xảy ra sớm hơn cần thiết. Còn đặt `-Xms` bằng `-Xmx` làm heap chạy đúng một kích thước và không đổi trong lúc thực thi, đem lại cho lập trình viên ảo giác về sự kiểm soát. Sách gọi đây là antipattern: GC hiện đại có thuật toán định cỡ động tốt, và ràng buộc chúng một cách nhân tạo hầu như luôn gây hại nhiều hơn lợi. Thực hành tốt nhất năm 2022 cho hầu hết workload, khi không có bằng chứng nào khác, là chỉ đặt `Xmx` và hoàn toàn không đặt `Xms`.",
    k: [
      "Đối tượng đời ngắn bị đánh dấu sống và thăng cấp nhầm vào Tenured, chết ngay nhưng vẫn chiếm chỗ",
      "Lần thu gom Tenured tiếp theo xảy ra sớm hơn cần thiết",
      "`-Xms` bằng `-Xmx` chỉ cho ảo giác kiểm soát; GC hiện đại tự định cỡ động tốt hơn",
      "Khuyến nghị: chỉ đặt `Xmx`, không đặt `Xms`",
    ],
  },
  "wg-w5-4": {
    a: "HotSpot có thể và sẽ bỏ qua kiểm soát truy cập khi biên dịch phương thức thành mã máy, thay lời gọi getter bằng truy cập trực tiếp tới field private. Điều này không phá mô hình bảo mật vì mọi kiểm soát truy cập đã được kiểm tra xong khi class được nạp hoặc link; `private` là ràng buộc được kiểm ở giai đoạn đó, không phải hàng rào cho mã máy đã sinh. Với call site monomorphic, C2 chỉ áp dụng tối ưu khi đúng một kiểu được thấy mỗi lần cho tới ngưỡng biên dịch, thay việc tra cứu phương thức bằng lời gọi trực tiếp tới mã đã biên dịch, và chèn kèm một kiểm tra runtime về kiểu của `obj`. Khi một subclass khác xuất hiện, kiểm tra đó thất bại và runtime rút lại tối ưu, quay về cách gọi thông thường, mà chương trình không hề nhận ra hay làm gì sai. Tối ưu táo bạo này chỉ server compiler (C2) thực hiện, client compiler thì không.",
    k: [
      "HotSpot bỏ qua kiểm soát truy cập khi sinh mã máy và thay getter bằng truy cập trực tiếp field",
      "An toàn vì kiểm soát truy cập đã được kiểm tra lúc class được nạp hoặc link",
      "Mã đã biên dịch có kiểm tra kiểu lúc runtime; gặp kiểu khác thì runtime rút lại tối ưu, chương trình vẫn chạy đúng",
      "Tối ưu monomorphic chỉ do C2 (server compiler) thực hiện",
    ],
  },
  "wg-w6-1": {
    a: "Tiêu chí sách dùng là ngôn ngữ có tạo ra class file từ mã nguồn rồi thực thi class file đó hay không. Nếu có thì coi là biên dịch; nếu không thì một trình thông dịch (có thể viết bằng Java) thực thi mã nguồn từng dòng một, và ngôn ngữ được coi là thông dịch. Ranh giới này không tuyệt đối: có ngôn ngữ cung cấp cả hai, và bytecode vốn không phải thứ con người đọc được nhưng cũng không phải mã máy. Về kim tự tháp, mã sống càng lâu thì càng nên nằm gần **tầng ổn định** ở đáy. Lý do là các mảnh mã có tuổi thọ khác nhau (engine tính rủi ro của ngân hàng sống năm năm trở lên, trang JSP vài tháng, mã của startup có khi vài ngày), và tầng ổn định chứa API cùng trừu tượng cốt lõi, nơi an toàn kiểu, kiểm thử kỹ và hiệu năng là tối quan trọng; mã đời ngắn thì hợp với tầng động và tầng đặc thù miền, nơi cần tốc độ phát triển và sự linh hoạt.",
    k: [
      "Biên dịch: ngôn ngữ sinh class file từ mã nguồn rồi thực thi class file đó",
      "Thông dịch: một trình thông dịch thực thi mã nguồn từng dòng, không sinh class file",
      "Mã sống càng lâu càng gần tầng ổn định",
      "Tầng ổn định giữ API và trừu tượng cốt lõi, cần an toàn kiểu, kiểm thử kỹ và hiệu năng",
    ],
  },
  "wg-w6-2": {
    a: "Tiêu chí loại nó là tiêu chí đầu tiên: mảng dự án có rủi ro thấp không. Lõi engine thanh toán xử lý hàng triệu giao dịch mỗi ngày, đang chạy thành công, nhưng thiếu độ phủ test, có nhiều góc tối và thiếu người hiểu nó đầy đủ, nên sách gọi đây rõ ràng là một mảng rủi ro cao để đưa ngôn ngữ mới vào. Thay vào đó, sách gợi ý các mảng rủi ro thấp quanh nó: viết test tốt hơn cho chính hệ thống (Spek hay Kotest của Kotlin, property testing với `test.check` của Clojure), hoặc dựng web console quản trị dữ liệu tĩnh không quan trọng, nơi Spring Boot với Kotlin là lựa chọn hiển nhiên và luôn còn đường lui. Data class của Kotlin và inner class của Java giống nhau ở chỗ đều là tính năng do trình biên dịch tổng hợp ra chứ không tồn tại trong JVM bên dưới: inner class bị chuyển thành class cấp cao nhất có `$` trong tên, data class cũng chỉ là mã do compiler sinh.",
    k: [
      "Tiêu chí rủi ro: lõi thanh toán đang chạy tốt nhưng thiếu test và người hiểu rõ nên là mảng rủi ro cao",
      "Mảng nên thử: test (Spek, Kotest, `test.check`) hoặc web console quản trị dữ liệu tĩnh với Spring Boot và Kotlin",
      "Compiler fiction: tính năng do compiler tổng hợp, JVM bên dưới không có khái niệm đó",
      "Inner class thành class cấp cao nhất có `$` trong tên; data class cũng do compiler sinh mã",
    ],
  },
  "wg-w6-3": {
    a: "Hàm bậc cao có thể viết là `fun loc(ds: List<Int>, dk: (Int) -> Boolean): List<Int> = ds.filter(dk)`, và lời gọi lọc số dương là `loc(listOf(-2, 3, 5)) { it > 0 }`, trả về `[3, 5]`. Lambda là đối số cuối nên được đặt ngoài cặp ngoặc tròn, và vì nó chỉ có một tham số nên không cần khai báo tên mà dùng tên ngầm định `it`. Với `val ten: String? = null`, kiểu `String?` là kiểu nullable, và trình biên dịch Kotlin không cho truy cập thành viên trực tiếp trên một giá trị có thể null, nên `ten.length` bị từ chối ngay lúc biên dịch thay vì để `NullPointerException` xảy ra lúc chạy. `ten?.length` là safe call: nó chỉ đọc `length` khi `ten` khác null, ngược lại cả biểu thức cho `null` (kiểu `Int?`). Toán tử Elvis `?:` trả về vế phải khi vế trái là null, nên `ten?.length ?: 0` trả về `0`.",
    k: [
      "Lời gọi dạng `loc(ds) { it > 0 }`: lambda cuối đặt ngoài ngoặc, `it` là tên ngầm định của tham số duy nhất",
      "`String?` là kiểu nullable nên compiler cấm `ten.length`",
      "`?.` trả về `null` khi đối tượng nhận là null thay vì ném exception",
      "`ten?.length ?: 0` trả về `0` vì Elvis lấy vế phải khi vế trái null",
    ],
  },
  "wg-w6-4": {
    a: "Trong `(defn square [x] (* x x))`, `square` là tên hàm, vector `[x]` là danh sách tham số, còn `(* x x)` là thân hàm; `defn` thực chất là viết tắt của `def` cộng `fn`, tức gắn một hàm vào một tên. Khi Clojure đánh giá một list trong ngoặc tròn, nó coi đó là một lời gọi: phần tử đầu tiên đứng ở vị trí hàm, các phần tử còn lại được đánh giá rồi truyền vào làm đối số. Vì vậy `(* x x)` nghĩa là gọi hàm `*` với hai đối số đều là giá trị của `x`, và `(square 3)` cho `9`. Lời gọi `(filter even? [1 2 3 4 5])` trả về `(2 4)`, một seq mới chỉ gồm các phần tử mà `even?` trả về true. Vector `[1 2 3 4 5]` giữ nguyên vì cấu trúc dữ liệu của Clojure là bất biến: `filter`, cũng như `map`, nhận một seq và trả về một seq mới chứ không sửa collection đầu vào.",
    k: [
      "`square` là tên hàm, `[x]` là vector tham số, `(* x x)` là thân hàm",
      "List trong ngoặc tròn là lời gọi: phần tử đầu là hàm, phần còn lại là đối số",
      "`(filter even? [1 2 3 4 5])` trả về seq `(2 4)`",
      "Cấu trúc dữ liệu Clojure bất biến nên `filter` trả về seq mới, không sửa vector gốc",
    ],
  },
  "wg-w7-1": {
    a: "Loại dễ gây `NoSuchMethodError` nhất là API thay đổi, mà trường hợp phổ biến là chữ ký phương thức đổi giữa các phiên bản; API bị loại bỏ cũng cho cùng lỗi, vì ở mức bytecode đổi tên một phương thức không khác gì bỏ nó đi rồi thêm cái mới. Cơ chế là công cụ build chỉ đưa một phiên bản của thư viện vào: nếu dự án yêu cầu `lib-a` 2.0 còn `lib-b` cần 1.0, và 2.0 đã đổi chữ ký của phương thức mà `lib-b` dựa vào, thì lúc `lib-b` gọi phương thức đó nó không còn tồn tại và lỗi chỉ lộ ra ở runtime. Hai loại còn lại (chỉ đổi hành vi, chỉ thêm API) thường trôi qua mà không ai nhận ra. Về vế sau, test chạy qua chỉ nói về phần mã mà test chạm tới; phải có công cụ code coverage mới biết mã nào được test chạm và mã nào không, nhờ đầu ra ở mức dòng mà tránh bỏ sót test cho một điều kiện đặc biệt.",
    k: [
      "API thay đổi chữ ký (và cả API bị loại bỏ) gây `NoSuchMethodError`",
      "Chỉ một phiên bản thư viện được chọn, nên mã dựa vào chữ ký cũ gọi phương thức không còn tồn tại lúc runtime",
      "Test pass chỉ nói về mã mà test chạm tới; cần code coverage để biết mã nào chưa được chạm",
    ],
  },
  "wg-w7-2": {
    a: "`target/classes` chỉ chứa class dịch từ mã dưới thư mục `main` (tức `src/main/java`); không có class nào của mã test, vì `mvn compile` không biên dịch test. Muốn có cả class test thì phải chạy phase `test-compile`, hoặc một phase đứng sau nó trong lifecycle như `test`. Tọa độ GAV gồm ba trường `groupId` (công ty, tổ chức hay dự án chịu trách nhiệm cho thư viện), `artifactId` (tên thư viện cụ thể) và `version`; kết hợp lại chúng định danh duy nhất, toàn cục một bản phát hành, thường viết cách nhau bằng dấu hai chấm. Còn `Automatic-Module-Name` trong cấu hình `maven-jar-plugin` ghi vào manifest một tên automatic module tường minh, để các ứng dụng modular dùng JAR chưa modular này dễ hơn với một cái tên ổn định thay vì tên suy ra từ tên tệp. Nó khác với `mainClass`, thứ mới làm cho JAR chạy được bằng `java -jar`.",
    k: [
      "`mvn compile` chỉ dịch mã dưới `main` vào `target/classes`, không có class test",
      "Chạy phase `test-compile` để biên dịch mã test",
      "GAV gồm `groupId`, `artifactId`, `version`",
      "`Automatic-Module-Name` đặt tên automatic module tường minh để ứng dụng modular dùng được JAR chưa modular",
    ],
  },
  "wg-w7-3": {
    a: "Nguyên nhân là `maven-surefire-plugin` được cài đặt mặc định (bản 2.12.4, ngay cả ở Maven 3.8.4) vì lý do tương thích không biết về JUnit 5, nên nó không tìm ra test nào và báo \"Tests run: 0\" thay vì báo lỗi rõ ràng. Cách sửa là khai báo tường minh `maven-surefire-plugin` trong `pom.xml` với một phiên bản sau 2.12 (sách dùng `3.0.0-M5`), vì các bản mới hiểu JUnit 5 trực tiếp. Về vế sau, package `hidden` không còn bị chặn: khi ứng dụng không có `module-info.java`, thư viện dù modular vẫn được đưa vào qua classpath, tức rơi vào unnamed module cùng mã của ứng dụng, và mọi hạn chế truy cập định nghĩa trong thư viện thực sự bị bỏ qua. Module là tính năng opt-in; chỉ khi ứng dụng cũng là module thì `javac` và hệ thống module mới từ chối với lỗi \"package ... is not visible\".",
    k: [
      "`maven-surefire-plugin` mặc định (2.12.4) không biết JUnit 5 nên chạy 0 test",
      "Sửa bằng cách nâng phiên bản `maven-surefire-plugin` trong `pom.xml` lên sau 2.12",
      "Ứng dụng không có `module-info.java` thì thư viện vào classpath, nằm trong unnamed module",
      "Khi đó mọi hạn chế `exports` của thư viện bị bỏ qua, package `hidden` truy cập được",
    ],
  },
  "wg-w7-4": {
    a: "`java -jar` không chạy được. Plugin `application` chỉ cần `mainClass` để task `run` tự nạp và thực thi main class, nhưng thông tin đó không tự đi vào manifest của JAR; thiếu khối `tasks.jar { manifest { ... } }` gán thuộc tính `Main-Class` thì trình khởi chạy `java` không biết bắt đầu từ class nào. Sách cảnh báo đây là cấu hình \"chắc chắn không khuyến nghị\" vì hai cách chạy tưởng tương đương lại không tương đương. Về phụ thuộc, Gradle chọn `lib-a` 2.0: nó duyệt toàn bộ cây phụ thuộc, gom mọi phiên bản được yêu cầu rồi mặc định lấy phiên bản cao nhất, bất kể nằm ở độ sâu nào. Maven thì ưu tiên phiên bản gần gốc nhất chứ không xét cao thấp; ở ví dụ này Maven cũng ra 2.0 vì nó được khai báo trực tiếp, nhưng nếu phiên bản gần gốc là bản cũ thì Maven giữ bản cũ còn Gradle vẫn lấy bản cao hơn.",
    k: [
      "`java -jar` thất bại vì manifest của JAR thiếu `Main-Class`; `mainClass` chỉ phục vụ `./gradlew run`",
      "Cần cấu hình `tasks.jar` với manifest để JAR tự chạy được",
      "Gradle duyệt cả cây và mặc định chọn phiên bản cao nhất được yêu cầu, ở đây là 2.0",
      "Maven chọn phiên bản gần gốc nhất, không xét phiên bản nào cao hơn",
    ],
  },
  "wg-w8-1": {
    a: "Tài nguyên luôn hữu hạn: bên dưới hệ điều hành host, máy ảo hay container bao giờ cũng là một mảnh bare metal với lượng CPU, RAM, ổ đĩa và mạng có giới hạn, và mỗi tầng trừu tượng chỉ chia lại phần đó chứ không tạo thêm. Khung NOTE của sách cảnh báo rằng lập trình viên quá thường bị lừa nghĩ container cho mình tài nguyên vô hạn kỳ diệu; vì vậy cần biết môi trường đích thực sự được cấp bao nhiêu ở mỗi tầng. Về Docker, mỗi lệnh trong `Dockerfile` tạo một layer được cache. Khi chỉ sửa tệp được `COPY`, các layer `FROM` và `RUN` đứng trước không đổi nên vẫn báo `CACHED`; layer `COPY` bị vô hiệu vì nội dung tệp đã khác và phải chạy lại, kéo theo mọi lệnh đứng sau nó, ở đây là `CMD`, cũng được dựng lại. Vì thế thứ gì hay thay đổi nên đặt càng về cuối `Dockerfile` càng tốt.",
    k: [
      "Dưới mọi tầng trừu tượng là bare metal với tài nguyên hữu hạn; container không cho tài nguyên vô hạn",
      "`FROM` và `RUN` đứng trước `COPY` vẫn dùng cache",
      "Layer `COPY` bị vô hiệu khi tệp thay đổi, và mọi lệnh sau nó phải chạy lại",
    ],
  },
  "wg-w8-2": {
    a: "Không gọi được. `EXPOSE 8080` chỉ khai báo rằng image có port đó; Docker không mặc định làm các port `EXPOSE` khả dụng. Phải yêu cầu lúc chạy: `docker run -p 8080:8080 hello` (giá trị đầu là port bên ngoài container, giá trị sau là port phần mềm trong container lắng nghe), hoặc `-P` để Docker gán mỗi port `EXPOSE` vào một port ephemeral ngẫu nhiên rồi tra bằng `docker ps`. Về multistage build, mỗi lệnh Docker tạo một layer được cache, nhưng bất kỳ thay đổi tệp nào cũng vô hiệu dòng `COPY . .` và mọi thứ sau nó; mà container build khởi động không có cache Gradle cục bộ, nên nếu lần chạy `./gradlew` đầu tiên nằm sau `COPY . .` thì bản phân phối bị tải lại mỗi lần. Tách `COPY ./gradle ./gradle` và `RUN ./gradlew` lên trước tạo một layer riêng chứa bản phân phối đã tải; cache của layer này chỉ hỏng khi Gradle wrapper thay đổi, còn sửa mã nguồn thì không ảnh hưởng.",
    k: [
      "`EXPOSE` không tự mở port ra host; không có `-p` hay `-P` thì không gọi được",
      "`-p host:container` gán port cố định, `-P` gán port ephemeral và tra bằng `docker ps`",
      "Thay đổi tệp bất kỳ vô hiệu `COPY . .` và mọi layer sau nó; container build không có cache Gradle",
      "Layer `RUN ./gradlew` đặt trước chỉ mất cache khi Gradle wrapper đổi nên không phải tải lại bản phân phối",
    ],
  },
  "wg-w8-3": {
    a: "Còn thiếu một đối tượng **Service**: theo mặc định hoàn toàn không thể nói chuyện với các pod trong cluster, kể cả khi pod đã `Running`, vì không port nào được phơi bày. Sách tạo loại service đơn giản nhất, `NodePort`, bằng `kubectl expose deployment echoes --type=NodePort --port=8080`, khiến port 8080 khả dụng trên mọi node và chuyển tiếp traffic tới pod. Để gọi được từ máy host bên ngoài cluster còn cần thêm `kubectl port-forward service/echoes 7080:8080`. Về replicas, cơ chế phát hiện chênh lệch là các **controller**: chúng chạy liên tục, theo dõi trạng thái thực tế của hệ thống và áp dụng thay đổi để trạng thái thực tế khớp với trạng thái mong muốn. Khi `spec.replicas` thành 3 trong lúc `status` mới quan sát thấy 1 replica đang chạy, Kubernetes thấy sự không khớp và tự khởi động thêm pod cho đủ ba.",
    k: [
      "Thiếu đối tượng Service; mặc định không gọi được vào pod dù đã `Running`",
      "Tạo bằng `kubectl expose deployment echoes --type=NodePort --port=8080`, rồi `kubectl port-forward` để gọi từ ngoài cluster",
      "Controller chạy liên tục, so trạng thái thực tế với trạng thái mong muốn và sửa cho khớp",
      "`spec.replicas` là mong muốn, `status.replicas` là thực tế đang quan sát được",
    ],
  },
  "wg-w8-4": {
    a: "JVM sẽ chọn Serial. Khi không có collector nào được chỉ định tường minh, JVM quyết định theo kiểu ergonomic: máy là \"server class\" thì dùng G1 (Parallel với Java 8), không phải thì dùng Serial. Ngưỡng server class là từ hai CPU vật lý trở lên và từ 2 GB bộ nhớ trở lên; container 1 CPU và 1 GB nằm dưới cả hai ngưỡng nên nhận Serial, điều thường không phải thứ các đội mong muốn. Đây là mặt trái của việc cố chọn container nhỏ nhất để tiết kiệm chi phí, và sách khuyên luôn chạy ứng dụng Java trong container có ít nhất hai CPU và 2 GB bộ nhớ. Ba trụ cột dữ liệu của observability là **distributed trace** (bản ghi của một lần gọi dịch vụ, ứng với một request duy nhất của người dùng), **metric** (giá trị đo hoạt động cụ thể trong một khoảng thời gian) và **log** (bản ghi bất biến của các sự kiện rời rạc xảy ra theo thời gian).",
    k: [
      "Dưới ngưỡng server class nên JVM chọn Serial thay vì G1",
      "Server class: ít nhất hai CPU vật lý và ít nhất 2 GB bộ nhớ",
      "Ba trụ cột: distributed trace, metric, log",
    ],
  },
  "wg-w9-1": {
    a: "Điều phân biệt là cách mã đang được test liên hệ với các phụ thuộc bên ngoài, không phải công cụ: dùng JUnit không tự biến một test thành unit test. Unit test kiểm chứng đúng một khía cạnh và không đụng tới cơ sở dữ liệu, dịch vụ mạng hay tệp (thường nhờ test double); khi test cần một instance cơ sở dữ liệu, khởi động một HTTP server trong tiến trình, hoặc thực sự gọi một dịch vụ khác thì nó đã bước sang integration test. Với `TicketRevenueTest`, sau khi test xanh thì bước bắt buộc tiếp theo là **refactor**, chứ không phải tuyên bố xong. Bước green chỉ nhằm làm test pass nhanh nhất có thể nên mã chưa sạch: bản hiện thực chỉ xử lý đúng một vé và dùng magic number 30, thứ sách đổi thành hằng `TICKET_PRICE`. Bỏ qua refactor là để lại mã tồi ngay lúc việc dọn dẹp an toàn nhất, vì test đang pass cho phép sửa mà không sợ làm mất logic đã có.",
    k: [
      "Tiêu chí là quan hệ với phụ thuộc bên ngoài (cơ sở dữ liệu, mạng, tệp), không phải công cụ kiểm thử",
      "Unit test chỉ kiểm một khía cạnh, không gọi phụ thuộc thật; integration test thì dùng phụ thuộc thật",
      "Sau green phải refactor: loại bỏ trùng lặp và magic number 30 thành hằng `TICKET_PRICE`",
      "Test đang pass là lưới an toàn để refactor không sợ; bỏ qua là để lại mã chỉ vừa đủ pass",
    ],
  },
  "wg-w9-2": {
    a: "Dùng stub cho `TicketDatabase` thì phải stub cả `count()` lẫn `insert()`, những phương thức không hề hiện ra trong test, làm test lộn xộn chi tiết mức thấp, và mỗi test còn phải tự giữ cho giá trị `count` ăn khớp với số lần `insert`. Tệ nhất là lời gọi `findByName()` ở cuối, vốn để xác nhận dữ liệu đã được lưu, cũng phải được stub; khi đó assertion trở nên vô dụng vì nó pass dù mã hiện thực đúng hay sai. `FakeTicketDatabase` là một bản hiện thực thật nhưng đơn giản hóa, bọc một `HashMap`, nên `insert`, `count` và `findByName` tự nhất quán với nhau và assertion kiểm được hành vi thật. Về JUnit, bộ test nhiều khả năng vẫn báo pass, nhưng xem kỹ báo cáo thì không test nào thực sự chạy: JUnit 5 có annotation `@Test` riêng trong `org.junit.jupiter.api` và mặc định không nhận diện `@Test` cũ của `org.junit`. Phải đổi import sang annotation mới hoặc thêm `junit-vintage-engine`.",
    k: [
      "Stub buộc phải stub cả `count()`, `insert()` và giữ chúng ăn khớp trong từng test",
      "Stub luôn `findByName()` làm assertion vô dụng: pass dù mã đúng hay sai",
      "Fake là bản hiện thực thật nhưng đơn giản (bọc `HashMap`) nên các phương thức tự nhất quán",
      "JUnit 5 không nhận `@Test` của `org.junit`: build pass nhưng không test nào chạy",
    ],
  },
  "wg-w9-3": {
    a: "Vì host và port thật do Testcontainers quyết định lúc chạy, không phải hằng số. Sách nói rõ `redis.getHost()` thường là `localhost` nhưng điều đó không được đảm bảo trong mọi môi trường, còn 6379 chỉ là port bên trong container được khai bằng `withExposedPorts(6379)`; port phía host mà test phải kết nối là port được ánh xạ, lấy qua `redis.getFirstMappedPort()`. Hỏi thẳng đối tượng container giúp test không gãy khi các giá trị này thay đổi. Về vòng đời, `@Container` trên field static khởi động container một lần cho suốt thời gian thực thi của class test, còn trên field instance thì mỗi test riêng lẻ tự khởi động và dừng container của nó. Với `BrowserWebDriverContainer`, điều đó nghĩa là mỗi test phải chờ một container trình duyệt mới khởi động xong, nên thời gian chạy cả bộ test tăng theo số test; đổi lại mỗi test có một container sạch, không dính trạng thái của test trước.",
    k: [
      "`getHost()` không đảm bảo là `localhost` trong mọi môi trường",
      "6379 là port trong container; port phía host là port được ánh xạ, lấy bằng `getFirstMappedPort()`",
      "Field static: container khởi động một lần cho cả class test",
      "Field instance: mỗi test khởi động và dừng container riêng nên bộ test chạy chậm hơn",
    ],
  },
  "wg-w9-4": {
    a: "Spek chạy đặc tả theo hai pha: ở pha discovery, lambda cấp cao nhất và các lambda `group` được đánh giá ngay, còn các lời gọi `test` chỉ được ghi nhận lại; sang pha execution thì thân các lambda `test` mới chạy. Khai báo `by memoized` được đăng ký ở pha discovery, nhưng lambda cung cấp giá trị cho `stubbedPrice` và `cachedPrice` chỉ chạy ở pha execution, cùng pha với thân `test`, giống `beforeEachTest` mà nó thay thế; giá trị được tính một lần rồi cache để dùng lại. Vì thế chỉ dùng nó để dựng fixture, còn hành động đang được test phải nằm trong lambda `test`. Với `test.check`, khi thuộc tính thất bại `quick-check` trả về một map gồm `:fail` (giá trị sinh ra đã làm hỏng thuộc tính), `:seed` (truyền lại để tái tạo đúng lần chạy), `:num-tests`, `:failed-after-ms` và `:shrunk`. Shrinking thử các biến thể nhỏ hơn của dữ liệu thất bại để tìm một trường hợp tối thiểu, ghi ở `:smallest`.",
    k: [
      "Discovery đánh giá các lambda `group` và ghi nhận `test`; execution mới chạy thân `test`",
      "Giá trị của fixture `by memoized` được tạo ở pha execution, tính một lần rồi cache",
      "Kết quả thất bại có `:fail`, `:seed`, `:num-tests` và `:shrunk`",
      "Shrinking thu nhỏ dữ liệu thất bại tới trường hợp tối thiểu, ghi ở `:smallest`",
    ],
  },
  "wg-w10-1": {
    a: "Có cho cả hai chiều: mọi pure function hiển nhiên đều referentially transparent, và cũng có thể tồn tại hàm không thuần khiết mà vẫn referentially transparent, dù để coi một hàm không thuần khiết là như vậy cần một chứng minh hình thức dựa trên phân tích mã. Referential transparency nghĩa là một lời gọi hàm có thể được thay bằng kết quả của bất kỳ lời gọi trước nào tới cùng hàm với cùng đối số; hai khái niệm vì thế không trùng nhau, và sách chốt rằng tính thuần khiết là về mã còn tính bất biến là về dữ liệu. Về tính bất biến, cách duy nhất để đổi trạng thái là dựng một giá trị hoàn toàn mới gần giống giá trị cũ với vài field khác đi, như `LocalDate.withMonth(12)`. Các thành phần của giá trị cũ phải được sao chép khi tạo giá trị mới, nên hệ thống con bộ nhớ có khả năng chịu tác động lớn, và thay đổi tại chỗ thường rẻ hơn nhiều xét về hiệu năng: tính bất biến không miễn phí.",
    k: [
      "Mọi pure function đều referentially transparent",
      "Hàm không thuần khiết vẫn có thể referentially transparent, nhưng cần chứng minh hình thức từ phân tích mã",
      "Giá trị bất biến muốn đổi thì phải tạo giá trị mới, sao chép các thành phần của giá trị cũ",
      "Việc sao chép tác động lớn tới bộ nhớ nên sửa tại chỗ thường rẻ hơn nhiều",
    ],
  },
  "wg-w10-2": {
    a: "Không tránh được: với input đủ lớn vẫn có `StackOverflowError`. Trong bytecode `javac` sinh cho `helpFact()`, lời gọi đệ quy ở vị trí đuôi vẫn là một lệnh `invokestatic`, và mỗi lần gọi lại đặt thêm một frame lên stack. Sách chỉ ra hoàn toàn có thể biên dịch nó thành dạng đặt lại các biến cục bộ rồi `goto 0` về đầu phương thức để không còn lời gọi nào, nhưng `javac` không tự làm thao tác này dù khả thi; đây là khiếm khuyết của ngôn ngữ Java chứ không phải của JVM. Về closure, bytecode cho thấy `lambda$main$0(int, String)` nhận giá trị của `i` như một tham số: Java closure chứa **bản sao của giá trị** tại thời điểm tạo (42), không phải chính biến. Vì bản sao không thể phản ánh lần gán sau, Java chỉ cho bắt các biến effectively final; dòng `i = 37;` làm `i` hết effectively final nên mã không biên dịch. Muốn đổi trạng thái đã bắt phải dùng đối tượng khả biến như `AtomicInteger`.",
    k: [
      "Vẫn `StackOverflowError`: `javac` phát `invokestatic` cho lời gọi đuôi, mỗi lần gọi thêm một stack frame",
      "Dạng tối ưu dùng `goto` về đầu phương thức là khả thi nhưng `javac` không tự sinh",
      "Java closure bắt bản sao của giá trị, không bắt biến (giá trị được truyền như tham số của `lambda$main$0`)",
      "Biến bị bắt phải effectively final nên gán lại `i` gây lỗi biên dịch",
    ],
  },
  "wg-w10-3": {
    a: "`shown` trên đối tượng mới là `false`. `copy()` được sinh chỉ từ constructor của class, nên nó chỉ biết `x` và `y`; field `var shown` khai báo trong thân class nằm ngoài constructor, `copy()` không biết tới và field đó luôn nhận giá trị mặc định trên mọi bản sao, dù trên đối tượng gốc đã được gán `true`. Cùng với việc `copy()` chỉ là bản sao nông, đây là hai lưu ý khiến data class không tự động cho một bản sao bất biến an toàn. Với `listOf(1, 2, 3)`, mã ép kiểu `list as MutableList<Int>` rồi gọi `add(4)` biên dịch không một lời phàn nàn, vì kết quả của `listOf` được hiện thực bằng collection của JDK và ép được sang interface khả biến. Lúc runtime lời gọi ném `java.lang.UnsupportedOperationException`, do bản hiện thực list bên dưới không thể thêm phần tử. Vậy `listOf` chỉ cho interface chỉ đọc chứ không phải đảm bảo bất biến; muốn bất biến thật phải dùng `kotlinx.collections.immutable`.",
    k: [
      "`shown` là `false` trên bản sao",
      "`copy()` chỉ sinh từ constructor nên field `var` ngoài constructor nhận giá trị mặc định",
      "Ép `listOf(...)` sang `MutableList` vẫn biên dịch được",
      "Gọi `add(4)` lúc runtime ném `UnsupportedOperationException`; `listOf` chỉ là chỉ đọc, không phải bất biến",
    ],
  },
  "wg-w10-4": {
    a: "Kết quả là `(0 2 4 6)`. Trong form `(for)`, vector `[x (range 8)]` cho `x` lần lượt nhận từng giá trị từ 0 tới 7, còn `:when` là một bổ ngữ đóng vai trò hạn chế, cho hiệu ứng của filter: chỉ những `x` thỏa `(even? x)` mới được đưa vào thân để sinh phần tử kết quả. Đoạn mã giả `infinite-seq` nổ stack vì Clojure đánh giá eager: để gọi `(cons new-val (infinite-seq ...))` nó phải tính đối số `(infinite-seq ...)` trước, lời gọi đó lại gọi chính nó, và đệ quy không có điểm dừng này chồng frame cho tới khi tràn. Listing 15.1 bọc phần đệ quy trong macro `(lazy-seq)`, đánh dấu chỗ đệ quy vô hạn có thể xảy ra và bảo Clojure chỉ tiến hành khi cần, tức thân chỉ được tính khi có người đòi phần tử tiếp theo; `(concat)` nối phần tử đầu với phần lười đó một cách an toàn. Nhờ vậy `(take 10 (natural-k 3))` chỉ kéo đúng mười phần tử, từ 3 tới 12.",
    k: [
      "Kết quả là `(0 2 4 6)`",
      "`:when` là bổ ngữ lọc: chỉ giá trị thỏa điều kiện mới sinh phần tử",
      "Đệ quy trần được đánh giá ngay, lời gọi lồng nhau vô hạn nên tràn stack",
      "`(lazy-seq)` hoãn đệ quy tới khi phần tử được yêu cầu, `(concat)` xử lý nó an toàn",
    ],
  },
  "wg-w11-1": {
    a: "Nếu các câu hỏi của checklist (tác vụ con có độc lập, có phải hàm thuần khiết, chia để trị có tự nhiên không) chỉ nhận được \"Có thể\" hoặc \"Không hẳn\", thì F/J rất có thể hoạt động kém và nên chọn cách tiếp cận khác, nhiều khả năng là tự xây giải pháp trên hộp công cụ `java.util.concurrent`. Còn `parallelStream()` quá tốt để là thật trước hết vì định luật Amdahl: chia tác vụ thành khối song song rồi tái kết hợp tốn thời gian tính toán, và không có cách tổng quát nào ước lượng chi phí đó so với chạy tuần tự, nên gánh nặng quyết định bị đẩy lại cho lập trình viên. Thêm nữa, việc chia và ghép của mọi parallel stream trong JVM mặc định đều chạy trên một pool chia sẻ duy nhất, `ForkJoinPool.commonPool()`, gây tranh chấp trên tài nguyên chung. Sách kết luận không có lớp bài toán tổng quát nào chắc chắn được lợi; phải đo và chứng minh bằng dữ liệu.",
    k: [
      "Trả lời \"Có thể\" hoặc \"Không hẳn\" thì F/J dễ hoạt động kém, nên dùng cách khác trên `java.util.concurrent`",
      "Định luật Amdahl: chia và tái kết hợp có chi phí, không ước lượng tổng quát được",
      "Mọi parallel stream dùng chung `ForkJoinPool.commonPool()` nên tranh chấp tài nguyên chia sẻ",
      "Chỉ tin có tăng tốc khi đã đo và chứng minh bằng dữ liệu",
    ],
  },
  "wg-w11-2": {
    a: "Kotlin biến coroutine thành một máy trạng thái, và field `label` ghi lại bước sẽ chạy tiếp theo. Mỗi lần `invokeSuspend` được gọi, bytecode nạp `label` rồi `tableswitch` dựa vào giá trị đó nhảy tới khối mã của bước tương ứng. Trước mỗi điểm tạm dừng, mã cập nhật `label` sang bước kế, gọi hàm `suspend` rồi trả về; sau đó Kotlin gọi lại `invokeSuspend` trên cùng instance và `tableswitch` nhảy thẳng tới phần sau điểm dừng. Với `PersistentVector`, các phần tử được lưu theo khối 32: thêm một phần tử chỉ phải sao chép `tail` hiện tại, còn các `Node` dưới `root` được dùng chung giữa bản cũ và bản mới nhờ **structural sharing**. Vì mọi thao tác luôn cho ra một đối tượng mới và không thay đổi cấu trúc mà reader hiện có đang thấy, có thể chuyền vector giữa các luồng mà không cần khóa; `ArrayList` thì sửa tại chỗ một mảng nền duy nhất nên luồng khác có thể thấy trạng thái dở dang.",
    k: [
      "`label` lưu bước hiện tại của máy trạng thái; `tableswitch` nhảy tới khối mã ứng với giá trị đó",
      "Trước khi tạm dừng mã cập nhật `label`, lần gọi lại `invokeSuspend` tiếp tục từ bước kế",
      "Thêm phần tử chỉ sao chép `tail` 32 phần tử, phần còn lại chia sẻ cấu trúc với bản cũ",
      "Bản cũ không bao giờ bị sửa nên thread-safe không cần khóa, khác `ArrayList` sửa tại chỗ",
    ],
  },
  "wg-w11-3": {
    a: "JVM lần theo klass word trong object header tới klass của `Cat` trong metaspace và tra vtable ở đó; vì `Cat` không ghi đè `feed()`, nó đi tiếp theo con trỏ superclass tới klass của `Pet`, nơi có cài đặt của `feed()`, và gọi đoạn mã đó. Cách này chạy đúng và nhanh nhờ quy tắc bố trí vtable: mỗi klass xếp các phương thức do kiểu cha định nghĩa lên đầu, đúng thứ tự của kiểu cha, phương thức mới nằm ở cuối, còn phương thức ghi đè nằm ở cùng offset với bản bị ghi đè. Offset của `feed` vì thế giống nhau ở lớp cha và lớp con. Với `MethodHandle`, kiểm soát truy cập được kiểm tra một lần khi phương thức được tìm thấy qua lookup context (các lời gọi `find*()`), không phải khi handle được thực thi, và không có mánh `setAccessible()` nào để lách. Do đó một handle lấy được ở nơi có quyền, khi chuyền sang ngữ cảnh không có quyền, vẫn thực thi được; trao handle là trao luôn quyền gọi.",
    k: [
      "Từ klass của `Cat`, JVM theo con trỏ superclass tới klass của `Pet` để tìm `feed()`",
      "Vtable xếp phương thức của lớp cha lên đầu, đúng thứ tự; bản ghi đè nằm cùng offset với bản gốc",
      "`MethodHandle` kiểm tra truy cập lúc tra cứu, không phải lúc gọi",
      "Handle chuyền sang ngữ cảnh không có quyền vẫn gọi được, không có kiểm tra lại",
    ],
  },
  "wg-w11-4": {
    a: "Lệnh `invokedynamic` trong `main()` trỏ tới bootstrap method là static factory `LambdaMetafactory.metafactory()`. Ba static argument được truyền cho nó là chữ ký của lambda, method handle tới đích gọi thực sự tức thân lambda (`REF_invokeStatic LambdaExample.lambda$main$0:()V`), và dạng đã xóa kiểu của chữ ký. Kết quả là một call site trả về instance của lớp hiện thực `Runnable` được tạo động lúc runtime. Về `Unsafe`, `deposit()` dùng được `getAndAddInt()`, API mức cao lặp CAS cho tới khi thành công, vì tiền luôn gửi vào được bất kể trạng thái tài khoản. `withdraw()` phải giữ ràng buộc số dư không âm nên dùng trực tiếp `compareAndSwapInt()` sau khi kiểm tra `newBal`; nếu cũng lặp tới khi thành công, nó có thể quay vòng vô hạn khi không đủ tiền. Vì vậy nó thử một lần và chấp nhận thất bại, kể cả thất bại giả tạo do một lệnh gửi tiền chen vào.",
    k: [
      "Bootstrap method là `LambdaMetafactory.metafactory()`",
      "Ba static argument: chữ ký lambda, method handle tới thân lambda `lambda$main$0`, dạng xóa kiểu của chữ ký",
      "`deposit()` lặp CAS tới khi thành công vì gửi tiền luôn hợp lệ",
      "`withdraw()` phải giữ số dư không âm; lặp tới khi thành công có thể quay vòng vô hạn nên chỉ thử CAS một lần",
    ],
  },
  "wg-w12-1": {
    a: "Mục tiêu còn dang dở là Pattern Matching; bốn mục kia (local variable type inference, switch expressions, records, sealed types) đã được bàn giao. Deconstruction pattern của record khả thi vì record được định nghĩa bởi ngữ nghĩa của nó: nó không gì khác hơn là tổng của các phần cấu thành. Một record chỉ có thể được dựng bằng cách ghép các thành phần lại, nên cũng có thể được rã ra thành các thành phần mà không có hệ quả ngữ nghĩa nào; một class bất kỳ thì có thể che giấu trạng thái sau lớp đóng gói. Cú pháp trong sách mới là dự kiến, chưa có trong JDK lúc viết. Với Panama, `ResourceScope` dùng qua `try`-with-resources dọn dẹp một cách **xác định**: khi scope đóng, bộ nhớ native được giải phóng ngay. Cách còn lại để bộ nhớ native được dọn khi `MemorySegment` bị thu gom rác thì không xác định, tùy lúc GC chạy, nên sách khuyên dùng scope tường minh.",
    k: [
      "Pattern Matching là mục tiêu còn dang dở của Amber",
      "Record chỉ là tổng các thành phần: dựng bằng cách ghép thì cũng rã ra được mà không có hệ quả ngữ nghĩa",
      "`ResourceScope` với `try`-with-resources giải phóng bộ nhớ native một cách xác định khi scope đóng",
      "Dựa vào GC thu gom `MemorySegment` thì thời điểm dọn dẹp không xác định",
    ],
  },
  "wg-w12-2": {
    a: "`CrashTheVM` cho thấy thread đắt hơn nhiều so với ta nghĩ: khi mỗi Java thread là đúng một thread hệ điều hành, số thread tạo được bị giới hạn bởi tài nguyên của OS, và đó là nút thắt cổ chai về khả năng mở rộng. Theo sách, khởi động 20.000 platform thread thì chương trình thường chết hoặc khóa cứng máy từ rất lâu trước khi đạt trạng thái ổn định. Đó cũng là thất bại của kiến trúc thread-per-connection ở mức 20.000 kết nối đồng thời. Virtual thread thì không cần lập trình viên gọi hàm yield nào: nó tự động nhường carrier thread khi thực hiện một lời gọi blocking, chẳng hạn I/O, và việc này do thư viện cùng runtime xử lý. Platform thread thì bị hệ điều hành preempt theo timeslice: hết lát thời gian, một ngắt phần cứng xảy ra và kernel giành lại quyền điều khiển để thay thread khác vào. Không bộ lập lịch virtual thread hiện có nào dùng timeslice như vậy.",
    k: [
      "Một Java thread bằng một OS thread nên thread đắt và là nút thắt mở rộng",
      "Chạy 20.000 platform thread thường làm chương trình chết hoặc khóa cứng máy",
      "Virtual thread tự động nhường carrier thread khi gặp lời gọi blocking, do runtime xử lý, không cần yield tường minh",
      "Platform thread bị OS preempt bằng timeslice và ngắt phần cứng; virtual thread không bị preempt kiểu đó",
    ],
  },
  "wg-w12-3": {
    a: "Với mảng `Point3D` thông thường, mỗi phần tử chỉ là một tham chiếu trỏ tới một đối tượng nằm riêng trên heap, có object header của nó. Heap flattening loại bỏ bước gián tiếp qua con trỏ đó: ba giá trị `double` của từng điểm được đặt liền ngay trong mảng, nên mật độ bộ nhớ cao hơn và các bộ thu gom rác cũng nhẹ việc hơn. Để tránh \"thuế header\" cần hai điều kiện: đối tượng không cần khái niệm định danh (loại bỏ nhu cầu về mark word), và lớp là `final` để mọi đích của lời gọi phương thức được biết tại thời điểm nạp lớp (giảm mạnh nhu cầu về klass word). Về giá trị mặc định, **primitive value type** là loại chấp nhận các bit 0 làm mặc định và có nguy cơ value tearing khi cập nhật có data race, đổi lại được flatten trên heap. Value object không định danh luôn được xử lý qua tham chiếu, mặc định là `null`, nên không bị tearing nhưng từ bỏ cải thiện bộ nhớ trên heap.",
    k: [
      "Flattening bỏ bước gián tiếp qua con trỏ: các trường nằm liền trong mảng thay vì mảng tham chiếu tới đối tượng",
      "Hai điều kiện: đối tượng không cần định danh và lớp là `final`",
      "Primitive value type nhận mặc định toàn bit 0 và có nguy cơ tearing",
      "Value object không định danh dùng tham chiếu, mặc định `null`, không tearing",
    ],
  },
  "wg-w12-4": {
    a: "Khi nhiều luồng cùng sửa một trạng thái, một luồng có thể thấy đối tượng ở trạng thái trung gian, không nhất quán trong lúc luồng khác sửa dở, hoặc ghi đè làm mất cập nhật. Khóa vẫn giữ trạng thái chia sẻ nhưng che nó lại trong lúc không nhất quán, đổi lấy nguy cơ deadlock. Bất biến bỏ phần \"khả biến\": đối tượng không đổi nên không bao giờ không nhất quán, và hàm thuần khiết chạy trên luồng nào cũng cho cùng kết quả. Cô lập bỏ phần \"chia sẻ\": agent của Clojure nhận thông điệp bất đồng bộ và từ ngoài chỉ thấy trạng thái trước hoặc sau. Giao dịch (ref với `dosync`) cho sửa trên in-transaction value chỉ luồng đang sửa thấy cho tới khi thoát transaction. Trong bốn dự án, Loom đổi cách viết code đồng thời nhiều nhất: virtual thread phá quy tắc một Java thread bằng một OS thread, nên có thể viết mã blocking tuần tự với một thread cho mỗi tác vụ, không cần gộp pool hay callback.",
    k: [
      "Trạng thái khả biến chia sẻ để lộ trạng thái trung gian, không nhất quán cho luồng khác và gây mất cập nhật",
      "Khóa che trạng thái lúc không nhất quán; bất biến loại bỏ việc thay đổi",
      "Cô lập (agent) loại bỏ việc chia sẻ; giao dịch (ref, `dosync`) giấu giá trị đang sửa tới khi commit",
      "Loom: virtual thread rẻ, cho phép mỗi tác vụ một thread với mã blocking tuần tự, không cần pool",
    ],
  },
};
