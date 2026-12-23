// Đáp án mẫu cho câu tự kiểm — track Đọc Optimizing Cloud Native Java (ấn bản 2) (ocnj).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "oc-w1-1": {
    a: "Sáu bước là: định nghĩa kết quả mong muốn, đo lường hệ thống hiện tại, xác định những gì cần làm để đạt yêu cầu, tiến hành một đợt cải tiến, kiểm thử lại, rồi xác định xem mục tiêu đã đạt hay chưa. Bước phải xong trước khi đo là bước đầu tiên, định nghĩa kết quả mong muốn: chính nó tạo ra tập mục tiêu định lượng (các yêu cầu phi chức năng) cho biết phải đo cái gì, và một phép đo không được định nghĩa rõ ràng còn tệ hơn vô dụng. Mã Java cũ có thể nhanh hơn trên JVM mới vì tốc độ thực thi của mã Java mang tính động rất cao và về cơ bản phụ thuộc vào JVM nằm bên dưới: tối ưu hóa diễn ra lúc runtime trong chính VM, và gần như mỗi bản phát hành HotSpot lại thêm tối ưu hóa mới, nên cùng một bytecode vẫn được hưởng lợi mà không cần biên dịch lại.",
    k: [
      "Sáu bước: định nghĩa kết quả mong muốn, đo hệ thống hiện tại, xác định việc cần làm, cải tiến, kiểm thử lại, xác định mục tiêu đã đạt chưa",
      "Phải định nghĩa kết quả mong muốn (mục tiêu định lượng) trước khi đo",
      "Tốc độ mã Java phụ thuộc vào JVM bên dưới, tối ưu hóa xảy ra lúc runtime nên JVM mới chạy cùng bytecode nhanh hơn",
    ],
  },
  "oc-w1-2": {
    a: "Với thuật toán song song hóa được 95% (5% tuần tự), cần tới 32 bộ xử lý để đạt mức tăng tốc 12 lần, và dù dùng bao nhiêu core thì mức tăng tốc tối đa cũng chỉ là 20 lần; trục x của đồ thị là thang logarit nên giới hạn này chặt hơn vẻ ngoài. Hai đại lượng được phân biệt bằng thứ đang thay đổi: **scalability** là sự thay đổi của throughput khi **tài nguyên được bổ sung** (gấp đôi cluster mà xử lý được gấp đôi giao dịch là scale tuyến tính hoàn hảo), còn **degradation** là sự thay đổi của latency và/hoặc throughput khi **tải tăng thêm** trên hệ thống sẵn có. Degradation còn phụ thuộc vào utilization: hệ chưa dùng hết tài nguyên thì còn một khoảng dư trước khi các đại lượng thay đổi, còn khi tài nguyên đã chạy hết công suất thì throughput ngừng tăng hoặc latency tăng lên.",
    k: [
      "Cần 32 bộ xử lý để tăng tốc 12 lần; trần tăng tốc là 20 lần với 5% tuần tự",
      "Scalability: throughput thay đổi thế nào khi bổ sung tài nguyên",
      "Degradation: latency/throughput thay đổi thế nào khi tăng tải, và phụ thuộc vào utilization",
    ],
  },
  "oc-w1-3": {
    a: "Stress test trả lời câu hỏi hệ thống **hiện tại** chịu được đến đâu, tức còn bao nhiêu headroom: đưa hệ vào trạng thái ổn định rồi tăng dần số giao dịch đồng thời cho tới khi các đại lượng quan sát được bắt đầu suy giảm, giá trị ngay trước đó là throughput tối đa. Capacity planning test hướng tới tương lai: một hệ thống **đã nâng cấp** sẽ xử lý được mức tải nào, nên nó thường nằm trong hoạt động hoạch định theo lịch chứ không phản ứng với một sự kiện cụ thể. Endurance test (soak test) phát hiện những vấn đề chỉ lộ ra sau thời gian dài, thường tính bằng ngày: rò rỉ bộ nhớ chậm, ô nhiễm cache và phân mảnh bộ nhớ (có thể dẫn tới concurrent mode failure). Nó ít được chạy vì mất nhiều thời gian và rất tốn kém mà không có đường tắt, lại khó duy trì dữ liệu và mẫu sử dụng thực tế trong thời gian dài.",
    k: [
      "Stress test: hệ thống hiện tại chịu được đến đâu (headroom, throughput tối đa trước khi suy giảm)",
      "Capacity planning test: hệ thống đã nâng cấp xử lý được mức tải nào, mang tính hoạch định tương lai",
      "Endurance test bắt rò rỉ bộ nhớ chậm, ô nhiễm cache, phân mảnh bộ nhớ, những thứ chỉ lộ sau nhiều ngày",
      "Hiếm chạy đủ vì tốn thời gian và chi phí, khó giữ dữ liệu và mẫu sử dụng thực tế trong thời gian dài",
    ],
  },
  "oc-w1-4": {
    a: "Dữ liệu JVM có phân phối phi chuẩn, **đuôi dài**: phần lớn lời gọi đi theo hot path đã JIT-compile, không gặp GC nên dồn ở phía nhanh, còn các outlier nằm rất xa mới là giao dịch chậm và khách hàng không hài lòng. Lấy mẫu ở các khoảng đều nhau chỉ hợp với dữ liệu phân phối chuẩn; bắt đầu từ mean, tới phân vị 90 rồi mở rộng theo thang logarit (99%, 99,9%, 99,99%…) là lấy mẫu theo mẫu hình khớp với hình dạng dữ liệu, cho thấy rõ phần đuôi thay vì làm loãng nó. Histogram thời gian phản hồi HTTP trông phức tạp là ghép từ ba tiểu quần thể: lỗi phía client 4xx được trả lời gần như ngay lập tức nên dồn ở vùng rất nhanh; lỗi phía server 5xx thường xảy ra sau khi đã tốn nhiều thời gian xử lý (backend quá tải, timeout) nên nằm ở vùng chậm; request thành công 2xx có đuôi dài và thường đa đỉnh, với nhiều cực đại địa phương ứng với các đường thực thi khác nhau.",
    k: [
      "Dữ liệu JVM phi chuẩn, đuôi dài, và outlier là thứ quan trọng; khoảng đều nhau chỉ hợp phân phối chuẩn",
      "Thang logarit lấy mẫu khớp hình dạng dữ liệu, cho thấy rõ phần đuôi (99%, 99,9%, 99,99%…)",
      "Ba tiểu quần thể: 2xx thành công, 4xx lỗi client, 5xx lỗi server",
      "4xx trả lời gần như tức thì; 5xx chậm sau nhiều xử lý; 2xx đuôi dài và đa đỉnh",
    ],
  },
  "oc-w2-1": {
    a: "Chuỗi theo thứ tự cha–con là Bootstrap class loader (nạp `java.base` cùng vài module hỗ trợ), rồi Platform class loader (phần còn lại của hệ thống cơ sở), rồi Application class loader (class người dùng từ classpath). Khi một loader không tìm thấy class, nó ủy quyền việc tra cứu lên loader cha; nếu chuỗi tra cứu đi tới Bootstrap class loader mà vẫn không thấy thì một `ClassNotFoundException` được ném ra, vì vậy nên build với đúng classpath sẽ dùng trên production. Class file của `HelloWorld` có hai method vì `javac` tự động thêm một constructor mặc định vào class: trong đầu ra `javap -c`, constructor này chỉ làm `aload_0` để đặt `this` lên stack rồi `invokespecial` gọi constructor của `Object`.",
    k: [
      "Thứ tự: Bootstrap, rồi Platform, rồi Application class loader",
      "Tra cứu được ủy quyền lên loader cha; tới Bootstrap vẫn không thấy thì ném `ClassNotFoundException`",
      "Method thứ hai là constructor mặc định do `javac` tự thêm, gọi constructor của `Object` bằng `invokespecial`",
    ],
  },
  "oc-w2-2": {
    a: "Đơn vị biên dịch của HotSpot là **method** và **vòng lặp**. Khi ứng dụng còn chạy ở chế độ thông dịch, HotSpot giám sát phần mã nào được thực thi thường xuyên nhất và thu thập thông tin trace (profile) của chương trình; khi một method vượt ngưỡng thực thi, nó được biên dịch và các quyết định tối ưu hóa dựa trên chính thông tin trace đó, đây là profile-guided optimization. Nguyên tắc zero-overhead đòi hỏi mọi người dùng ngôn ngữ phải đối mặt với thực tế mức thấp về cách hệ điều hành và máy tính hoạt động, một gánh nặng nhận thức lớn, và buộc mã phải được biên dịch ahead-of-time ra mã máy đặc thù nền tảng. Java chưa bao giờ theo triết lý đó: nó từ bỏ trừu tượng zero-overhead để đổi lấy việc viết Java theo lối tự nhiên, đúng nguyên tắc thiết kế tốt, còn VM phân tích hành vi runtime và tối ưu hóa ở nơi có lợi nhất.",
    k: [
      "Đơn vị biên dịch là method và vòng lặp",
      "Quyết định tối ưu hóa dựa trên thông tin trace/profile thu thập khi method còn được thông dịch (mã nào chạy nhiều, vượt ngưỡng)",
      "Zero-overhead buộc mọi người dùng đối mặt với thực tế mức thấp của OS và máy, và đòi biên dịch AOT",
      "Java đổi lấy năng suất: viết mã tự nhiên, để HotSpot tối ưu hóa lúc runtime",
    ],
  },
  "oc-w2-3": {
    a: "Ba nguyên tắc là: mọi thread trong một tiến trình Java chia sẻ một heap chung duy nhất được garbage-collect; bất kỳ object nào do một thread tạo ra đều có thể được truy cập bởi mọi thread khác có tham chiếu tới nó; và object mặc định là mutable. Nguyên tắc thứ ba giải thích tầm quan trọng của `final`: giá trị trong field có thể bị thay đổi trừ khi lập trình viên dùng `final` một cách tường minh để đánh dấu nó là immutable. Câu hỏi thread B thấy gì khó hơn vẻ ngoài vì bộ lập lịch của hệ điều hành có thể cưỡng bức đẩy một platform thread ra khỏi core CPU giữa chừng, khiến thread khác bắt đầu chạy và truy cập object trước khi thread ban đầu xử lý xong, nên có thể thấy object ở trạng thái trước đó hoặc thậm chí không hợp lệ. Phòng tuyến duy nhất mà lõi Java cung cấp chống lại điều này là **mutual exclusion lock** (khóa loại trừ tương hỗ).",
    k: [
      "Ba nguyên tắc: một heap chung cho mọi thread; object truy cập được từ mọi thread có tham chiếu; object mặc định mutable",
      "`final` quan trọng vì mutable là mặc định, phải đánh dấu tường minh mới có immutable",
      "Bộ lập lịch OS có thể đẩy thread khỏi core giữa chừng, thread khác thấy object ở trạng thái cũ hoặc không hợp lệ",
      "Phòng tuyến duy nhất của lõi Java là mutual exclusion lock",
    ],
  },
  "oc-w2-4": {
    a: "Bốn công nghệ là Java Management Extensions (JMX), Java agent, JVM Tool Interface (JVMTI) và Serviceability Agent (SA). Thứ không cần mã nào chạy trong VM đích là **Serviceability Agent**: nó dùng các nguyên thủy như tra cứu symbol và đọc thẳng bộ nhớ tiến trình, nên debug được cả tiến trình Java đang sống lẫn file core; ngược lại Java agent (nạp bằng `-javaagent:`) và agent JVMTI viết bằng mã native đều chạy bên trong VM. Hệ sinh thái bám vào LTS vì các đội dự án và quản lý kỹ thuật đơn giản là không có hứng thú nâng cấp JDK mỗi sáu tháng, nên đã áp đảo bác bỏ khuyến nghị đó của Oracle; họ đi từ bản LTS này sang bản LTS kế tiếp, nơi các dự án update release vẫn hoạt động và cung cấp bản vá bảo mật cùng một số ít bản sửa lỗi và backport. Bốn bản có update release tới nay là Java 8, 11, 17 và 21 (các dự án 8u, 11u, 17u, 21u).",
    k: [
      "Bốn công nghệ: JMX, Java agent, JVMTI, Serviceability Agent",
      "Serviceability Agent không cần mã chạy trong VM đích vì đọc thẳng bộ nhớ tiến trình (debug được cả file core)",
      "Các đội không muốn nâng cấp mỗi sáu tháng, nên đi từ LTS sang LTS, nơi còn bản vá bảo mật và backport",
      "Update release có ở Java 8, 11, 17 và 21",
    ],
  },
  "oc-w3-1": {
    a: "Bốn bước là: lặp qua allocated object list và xóa bit mark; bắt đầu từ mọi con trỏ trỏ vào heap, tìm tất cả object có thể tìm được; đặt bit mark trên mỗi object tiếp cận được; rồi lặp lại qua allocated list, với mỗi object chưa có bit mark thì thu hồi bộ nhớ về free list và loại nó khỏi allocated list. Vậy bit mark bị xóa ở bước 1 và được đặt lại ở bước 3. **Compacting** collector sắp các object sống sót thành một vùng liên tục duy nhất ngay trong vùng đang thu gom (thường ở đầu vùng), kèm một con trỏ chỉ chỗ bắt đầu của không gian trống. **Evacuating** collector thì di chuyển mọi object còn sống sang một vùng bộ nhớ khác, để vùng vừa thu gom hoàn toàn trống rỗng. Cả hai đều di dời object nên sau chu kỳ thu gom không gian trống là một khối liền, không bị xen kẽ lỗ hổng giữa các object sống, và nhờ vậy tránh được phân mảnh bộ nhớ.",
    k: [
      "Bốn bước: xóa bit mark, truy vết từ các con trỏ vào heap, đặt bit mark cho object tiếp cận được, thu hồi object chưa được mark",
      "Bit mark bị xóa ở bước 1, được đặt ở bước 3",
      "Compacting dồn object sống thành một vùng liên tục trong chính vùng đó; evacuating chuyển object sống sang vùng khác, vùng cũ trống hẳn",
      "Cả hai để lại không gian trống liền khối nên không phân mảnh",
    ],
  },
  "oc-w3-2": {
    a: "Với compressed oops bật, object header của HotSpot gồm: mark word ở kích thước native đầy đủ, klass word (có thể được nén), 32 bit cho biết chiều dài nếu object là mảng, và một khoảng trống 32 bit nếu quy tắc căn chỉnh yêu cầu. arrayOop có thêm một từ metadata thứ ba bên cạnh mark word và klass word vì mảng cũng là object và phải mang theo **chiều dài** của chính nó; đây cũng là lý do chỉ số mảng trong Java bị giới hạn ở giá trị 32-bit. GC root là **con trỏ ngoài**: nó bắt nguồn từ bên ngoài memory pool đang quan tâm và trỏ vào trong pool đó, còn con trỏ trong bắt nguồn bên trong pool và trỏ tới một vị trí khác cũng trong pool ấy. Sáu loại GC root được liệt kê là stack frame, JNI, register, code root từ code cache của JVM, global, và metadata class từ các class đã nạp; ví dụ đơn giản nhất là một biến cục bộ kiểu tham chiếu khác `null`.",
    k: [
      "Header: mark word kích thước native, klass word (có thể nén), 32 bit chiều dài nếu là mảng, khoảng trống 32 bit nếu cần căn chỉnh",
      "arrayOop cần thêm một từ để lưu chiều dài mảng",
      "GC root là con trỏ ngoài: từ bên ngoài memory pool trỏ vào; con trỏ trong nằm và trỏ trong cùng pool",
      "Sáu loại: stack frame, JNI, register, code root, global, metadata class đã nạp",
    ],
  },
  "oc-w3-3": {
    a: "Giả thuyết thế hệ yếu nói rằng phân phối vòng đời object có dạng **lưỡng đỉnh**: đại đa số object có vòng đời rất ngắn, cộng thêm một quần thể thứ cấp có kỳ vọng sống dài hơn nhiều. Đây là quy tắc thực nghiệm chứ không phải định luật, và nó biện minh cho heap **generational** của HotSpot: tách vùng vòng đời ngắn (Eden, nơi object mới được tạo) khỏi vùng vòng đời dài và thu gom riêng rẽ bằng các đợt young và full, nhờ đó việc thu gom object chết sớm gần như không tốn gì vì collector chỉ quan tâm tới object còn sống. Với một vùng cấp phát dùng chung, mỗi thread phải tính tới khả năng thread khác đang cấp phát cùng chỗ nên phải phối hợp với nhau ở mỗi lần tạo object. TLAB chia Eden thành các buffer riêng cho từng application thread; thread có quyền độc quyền trên buffer của mình nên cấp phát là O(1), chỉ là một phép pointer bump.",
    k: [
      "Vòng đời object lưỡng đỉnh: đa số chết rất sớm, một nhóm nhỏ sống lâu hơn nhiều",
      "Biện minh cho heap generational: vùng young và old tách riêng, thu gom riêng (young và full)",
      "TLAB cho mỗi thread một buffer riêng trong Eden, không phải lo thread khác cấp phát cùng chỗ",
      "Cấp phát trong TLAB là O(1), chỉ là pointer bump",
    ],
  },
  "oc-w3-4": {
    a: "Ở trạng thái ổn định, Eden 400 MB với allocation rate 100 MB/s đầy sau mỗi 4 giây, mà object chỉ sống 200 ms, nên mỗi young GC chỉ còn khoảng 20 MB object tạo trong 200 ms cuối là sống; chúng vừa trong survivor space 50 MB và đã chết hết trước đợt GC kế tiếp, nên không object nào đủ tuổi lên thế hệ old. Ở kịch bản bùng nổ 1 GB/s, 200 MB Eden còn lại đầy chỉ trong 200 ms và 100 MB trong số đó vẫn còn sống; nhóm sống sót này lớn hơn survivor space nên JVM buộc phải thăng cấp thẳng lên tenured, dù chúng ngắn hạn và sẽ nằm chết ở đó tới đợt full collection, tức **premature promotion**. Thu gom young dừng ngắn vì object chết không bao giờ bị chạm tới: thời gian marking tỷ lệ với số ít object sống sót, và vùng young lại nhỏ. Thế hệ old mặc định lớn gấp bảy lần young và chứa nhiều object sống lâu, nên thời gian STW của ParallelOld tăng gần như tuyến tính theo kích thước heap.",
    k: [
      "Ổn định: chỉ 20 MB (object của 200 ms cuối) sống sót, vừa survivor space 50 MB và chết trước GC kế tiếp nên không bao giờ được thăng cấp",
      "Bùng nổ: 100 MB còn sống lớn hơn survivor space nên bị đẩy thẳng lên tenured (premature promotion)",
      "Young GC nhanh vì thời gian marking tỷ lệ với số ít object sống, object chết không bị chạm tới",
      "Old gen lớn gấp 7 lần young và nhiều object sống, nên STW của ParallelOld tăng gần tuyến tính theo heap",
    ],
  },
  "oc-w4-1": {
    a: "Hai quy tắc là: JVM **không thể ép** một thread vào trạng thái safepoint, nhưng **có thể ngăn** một thread rời khỏi trạng thái đó. GC thread không nhờ được OS cưỡng chế việc dừng, nên application thread phải hợp tác: tự poll cờ toàn cục \"time to safepoint\" rồi tạm dừng. Vì thế trình thông dịch phải chứa mã nhường quyền (kiểm tra giữa hai bytecode bất kỳ), còn trình biên dịch JIT phải chèn poll vào mã máy, phổ biến nhất khi thoát method và khi vòng lặp nhảy ngược. Bất biến ba màu: trong lúc đánh dấu đồng thời, không node đen nào được giữ tham chiếu tới một node trắng. Cách thứ nhất dùng write barrier đổi object đen về xám; cách này giữ được bất biến nhưng phá tính đơn điệu cần cho chứng minh rằng thuật toán kết thúc. Cách thứ hai xếp hàng các thay đổi có thể vi phạm rồi sửa trong một pha fixup về sau; cái giá là pha đó phải STW, dù thường rất ngắn, chính là pha remark của G1.",
    k: [
      "JVM không ép được thread vào safepoint, chỉ ngăn được thread rời safepoint",
      "Thread phải tự hợp tác bằng cách poll cờ, nên trình thông dịch và mã JIT đều phải có điểm kiểm tra/nhường quyền",
      "Bất biến: không object đen nào giữ tham chiếu tới object trắng khi đánh dấu đồng thời",
      "Write barrier đen về xám làm mất tính đơn điệu (chứng minh kết thúc); xếp hàng rồi fixup thì phải trả bằng một pha STW ngắn (remark)",
    ],
  },
  "oc-w4-2": {
    a: "Bốn pha là Concurrent Start (bao gồm một đợt young GC dừng ứng dụng), Concurrent Mark, Remark và Cleanup. Chỉ **Concurrent Mark** chạy đồng thời với application thread và nó thường dài hơn hẳn các pha kia; ba pha còn lại đều phải dừng ứng dụng, nên một lần dừng STW dài của ParallelOld được thay bằng ba lần dừng thường rất ngắn. Một young GC rơi vào giữa mixed collection lâu hơn bình thường vì một phần core đang bận chạy pha đồng thời, young GC chỉ còn số core bị giảm bớt để làm việc. Remembered Set là các mục theo từng region ghi lại những tham chiếu từ bên ngoài trỏ vào region đó, nhờ vậy G1 không phải truy vết toàn bộ heap để tìm tham chiếu vào một region mà chỉ cần kiểm tra RSet rồi quét các region liên quan. Đổi lại RSet góp phần gây ra **floating garbage**: object đã chết vẫn được giữ sống bởi tham chiếu từ những object chết nằm ngoài tập thu gom hiện tại.",
    k: [
      "Bốn pha: Concurrent Start, Concurrent Mark, Remark, Cleanup",
      "Chỉ Concurrent Mark chạy đồng thời; ba pha kia dừng ứng dụng nhưng ngắn",
      "Young GC giữa mixed collection chậm hơn vì chỉ còn số core bị giảm bớt (phần còn lại chạy pha đồng thời)",
      "RSet ghi tham chiếu ngoài trỏ vào region nên khỏi truy vết toàn heap, nhưng làm tăng floating garbage",
    ],
  },
  "oc-w4-3": {
    a: "Thread thua cuộc đua CAS hoàn tác bản sao suy đoán mà nó vừa chép vào TLAB, rồi đi theo Brooks pointer do thread thắng để lại. Cơ chế cần forwarding pointer vì việc sơ tán diễn ra đồng thời với application thread, nhiều thread có thể cùng chép một object: phải có đúng một chỗ được cập nhật nguyên tử bằng CAS để quyết định bản sao nào là bản chính và để mọi truy cập về sau tới bản cũ được dẫn sang vị trí mới. Brooks pointer là một từ bộ nhớ bổ sung gắn với **mỗi object** trong heap, còn colored pointer của ZGC lưu metadata về vòng đời object ngay trong **chính con trỏ/oop** (các bit màu trong con trỏ 64 bit) và được kiểm tra tại load barrier. Generational ZGC khắc phục điểm yếu của bản không generational là dễ bị **allocation stall**, vì không thể chạy một young GC nhanh để thu hồi không gian; thêm thế hệ làm giảm tác động của allocation rate biến động cao.",
    k: [
      "Thread thua hoàn tác bản sao suy đoán và đi theo Brooks pointer của thread thắng",
      "Forwarding pointer cập nhật nguyên tử bằng CAS để chọn một bản sao duy nhất và dẫn mọi truy cập sang vị trí mới",
      "Brooks pointer là một từ thêm trên mỗi object; colored pointer đặt metadata ngay trong bit của con trỏ",
      "Generational ZGC giảm allocation stall nhờ có đợt thu gom young (minor) nhanh",
    ],
  },
  "oc-w4-4": {
    a: "Ba loại thao tác là **partial garbage collection** (PGC), thao tác STW thu gom mọi region Eden và có thể thêm các region tuổi cao hơn, tương tự mixed collection của G1; **global mark phase** (GMP), thao tác một phần đồng thời quét toàn bộ Java heap để đánh dấu object đã chết; và **global garbage collection** (GGC), đợt full STW nén heap. PGC chỉ nhìn thấy các region mà nó chọn thu gom nên chịu floating garbage; sau khi GMP hoàn tất, PGC kế tiếp hành động dựa trên dữ liệu đó, nên lượng floating garbage bị giới hạn ở số object chết kể từ khi GMP gần nhất bắt đầu. Với CMS, allocation rate rất cao (có thể kèm premature promotion) khiến đợt thu gom young có quá nhiều object cần thăng cấp so với chỗ trống trong tenured: CMS không kịp xử lý xong thế hệ old trước khi phần dư địa bị lấp đầy. Đó là concurrent mode failure, và JVM buộc phải quay về một đợt thu gom bằng ParallelOld, hoàn toàn STW.",
    k: [
      "Ba thao tác: PGC (STW, Eden cộng một số region già), GMP (một phần đồng thời, quét toàn heap), GGC (full STW, nén heap)",
      "GMP giới hạn floating garbage mà PGC mắc phải vì PGC chỉ thấy các region nó chọn",
      "CMS hỏng khi young GC cần thăng cấp nhiều object hơn chỗ trống trong tenured, do CMS không kịp dọn old",
      "Khi đó JVM quay về ParallelOld, hoàn toàn STW",
    ],
  },
  "oc-w5-1": {
    a: "Lúc khởi động, sau khi phân tích cờ dòng lệnh, tiến trình JVM dò xét cỗ máy: có bao nhiêu core CPU, bao nhiêu bộ nhớ, và chính xác tập chỉ thị CPU nào sẵn có. Nó dùng thông tin này để tự cấu hình, ví dụ lấy số core để quyết định số thread khi garbage collection chạy và để định cỡ pool thread chung; vì thế hành vi này ảnh hưởng tới cách Java chạy trong container. Lời gọi tới method `final` vẫn phải là `invokevirtual` vì JLS 13.4.17 quy định việc bỏ `final` khỏi một method không phá vỡ tương thích với các binary đã tồn tại: nếu bytecode đã cứng hóa `invokespecial`, rồi method bị bỏ `final` và được override trong lớp con, thì triển khai sai sẽ được gọi, vi phạm nguyên lý thay thế Liskov. HotSpot bù lại bằng một **bytecode riêng tư** của trình thông dịch dành cho việc dispatch method `final`: JVM biết method đó không thể bị override nên gắn kết lời gọi tĩnh thay vì tra cứu động lúc runtime.",
    k: [
      "JVM dò số core CPU, lượng bộ nhớ và tập chỉ thị CPU sẵn có",
      "Dùng để tự cấu hình: số thread GC, kích thước pool thread chung",
      "Bỏ `final` không phá tương thích binary (JLS 13.4.17), nên `invokespecial` cứng hóa sẽ gọi sai triển khai khi method bị override sau này",
      "HotSpot dùng bytecode riêng tư để dispatch method `final` theo kiểu gắn kết tĩnh",
    ],
  },
  "oc-w5-2": {
    a: "Năm mức là: Level 0 là interpreter; Level 1 là C1 với tối ưu hóa đầy đủ, không profiling; Level 2 là C1 với bộ đếm invocation và backedge; Level 3 là C1 với profiling đầy đủ; Level 4 là C2. Lộ trình 0-3-1 mô tả **method tầm thường**: method bắt đầu ở chế độ thông dịch, rồi C1 với profiling đầy đủ xác định nó tầm thường, tức C2 sẽ không tạo ra mã tốt hơn C1, nên việc biên dịch kết thúc ở bản C1 không profiling thay vì đi tiếp lên C2. HotSpot vứt bỏ profile khi VM tắt vì tối ưu hóa tốt nhất phụ thuộc vào hành vi thực của lần chạy hiện tại. Ví dụ NFP: ngày công bố số liệu nonfarm payroll tạo ra lưu lượng rất bất thường trong hệ thống giao dịch, không giống phần còn lại của tháng; tối ưu hóa lưu từ một ngày khác đem chạy vào ngày NFP sẽ kém hiệu quả hơn tối ưu hóa được tính mới, nên hệ thống dùng tối ưu hóa tính trước lại kém cạnh tranh hơn hệ thống dùng PGO.",
    k: [
      "Level 0 interpreter; 1 C1 tối ưu đầy đủ không profiling; 2 C1 với bộ đếm invocation/backedge; 3 C1 profiling đầy đủ; 4 C2",
      "0-3-1 là method tầm thường: C1 thấy C2 không làm tốt hơn nên dừng ở C1",
      "Profile cũ có thể không khớp hành vi của lần chạy này, nên tối ưu hóa lưu sẵn kém hơn tối ưu hóa tính mới",
      "Ngày NFP có lưu lượng bất thường, hệ thống dùng tối ưu hóa của ngày khác sẽ thua hệ thống dùng PGO",
    ],
  },
  "oc-w5-3": {
    a: "Code cache có kích thước tối đa cố định đặt lúc VM khởi động; khi nó đầy thì không thể biên dịch JIT thêm nữa, mọi mã chưa biên dịch còn lại chỉ chạy trong trình thông dịch, nên hiệu năng có thể thấp hơn đáng kể so với tiềm năng. Mã native bị loại khỏi code cache trong ba trường hợp: bị de-optimize vì một giả định làm nền cho tối ưu hóa suy đoán hóa ra sai; được thay bằng một phiên bản đã biên dịch khác trong tiered compilation; hoặc class chứa method bị gỡ bỏ. Trong checklist, sau khi tăng `ReservedCodeCacheSize` và chạy lại với `PrintCompilation`, nếu số method được biên dịch **không tăng** (với mẫu tải đại diện) thì code cache chưa bị dùng hết, tức trình biên dịch JIT không thiếu tài nguyên. Bước tiếp theo là xác nhận mọi method thuộc các hot path giao dịch đều có trong log biên dịch; method nào vắng mặt thì phải tìm nguyên nhân gốc vì sao nó không được biên dịch.",
    k: [
      "Code cache đầy thì ngừng biên dịch JIT, mã chưa biên dịch chỉ chạy trong trình thông dịch",
      "Ba trường hợp loại bỏ: bị de-optimize, bị thay bằng phiên bản biên dịch khác (tiered), class bị unload",
      "Tăng code cache mà số method biên dịch không tăng thì JIT không thiếu tài nguyên",
      "Tiếp theo: kiểm tra mọi method trên hot path có trong log biên dịch, thiếu thì tìm nguyên nhân gốc",
    ],
  },
  "oc-w5-4": {
    a: "Khác biệt nằm ở thời điểm biết về phần cứng. Binary AOT hầu như luôn được tạo ra mà không biết nền tảng cụ thể nó sẽ chạy, lại chỉ có một cơ hội duy nhất để tối ưu; nếu nó giả định một tính năng bộ xử lý mà máy thật không có thì binary không chạy được, nên trình biên dịch phải chọn bảo thủ. HotSpot thì dò xét CPU lúc khởi động để biết chính xác những chỉ thị nào sẵn có rồi bật các tối ưu hóa đặc thù bộ xử lý, gọi là **compiler intrinsics**. Pha build của Quarkus dịch chuyển càng nhiều càng tốt phần việc vốn làm lúc khởi động: dependency injection (dựa trên ArC) cùng việc xây đồ thị phụ thuộc object, quét annotation trên classpath (nhờ chỉ mục Jandex), và sinh bytecode bằng Gizmo để giảm hoặc bỏ reflection. Điều này hợp lý vì triển khai container là bất biến, phụ thuộc mới không xuất hiện lúc runtime nên khai báo hết được lúc build; mã ít động hơn còn giúp JIT C2 làm việc dễ hơn.",
    k: [
      "AOT không biết CPU đích lúc build nên phải chọn bảo thủ về tính năng bộ xử lý (giả định sai thì binary không chạy)",
      "HotSpot dò CPU lúc khởi động và bật tối ưu hóa đặc thù bộ xử lý (compiler intrinsics)",
      "Quarkus chuyển sang build time: dependency injection/đồ thị phụ thuộc, quét annotation classpath, sinh bytecode thay reflection",
      "Container bất biến nên không có phụ thuộc mới lúc runtime, mọi thứ khai báo được lúc build",
    ],
  },
  "oc-w6-1": {
    a: "Bốn trạng thái của một dòng cache trong MESI là **Modified** (đã sửa đổi), **Exclusive** (độc quyền), **Shared** (chia sẻ) và **Invalid** (không hợp lệ). Nhiều bộ xử lý có thể cùng giữ một dòng ở trạng thái Shared, nhưng khi một bộ xử lý chuyển sang Exclusive hoặc Modified thì tất cả các bộ xử lý khác bị buộc vào trạng thái Invalid cho dòng đó. Hai hàm tốn thời gian gần bằng nhau vì `touchEveryLine()` nhảy mỗi lần 16 phần tử `int`, tức đúng một dòng cache 64 byte, nên cả hai hàm đều chạm vào mọi dòng cache của mảng. Hiệu ứng chi phối do đó không phải số phép cộng mà là việc chuyển toàn bộ nội dung mảng từ bộ nhớ chính vào cache qua bus bộ nhớ, và chi phí này như nhau ở cả hai hàm; một khi dòng cache đã được nạp thì cập nhật thêm 15 phần tử còn lại gần như không tốn gì. Kỳ vọng trực giác \"nhiều việc gấp 16 lần\" vì thế là sai.",
    k: [
      "Bốn trạng thái: Modified, Exclusive, Shared, Invalid",
      "Một bộ xử lý sang Exclusive hoặc Modified thì các bộ xử lý khác bị đẩy vào Invalid",
      "Cả hai hàm đều chạm mọi dòng cache (16 `int` là một dòng 64 byte)",
      "Chi phí chi phối là chuyển dữ liệu từ bộ nhớ chính vào cache, không phải số phép cập nhật",
    ],
  },
  "oc-w6-2": {
    a: "TLB là cache phần cứng cho các bảng trang, tăng tốc một thao tác rất thường xuyên: tìm địa chỉ vật lý nằm dưới một địa chỉ ảo mà mã ứng dụng nhìn thấy. Con số biện minh là **16 chu kỳ**: không có TLB thì mọi lần tra cứu địa chỉ ảo mất 16 chu kỳ ngay cả khi bảng trang đã nằm trong cache L1. Ba tác nhân được phép đổi thứ tự mã thực thi là `javac`, trình biên dịch JIT và CPU, với điều kiện thay đổi đó không ảnh hưởng tới kết quả mà **thread hiện tại** quan sát được; một thread khác thì có thể thấy thứ tự khác. JMM cố tình là mô hình yếu để tính đến khác biệt về tính nhất quán truy cập bộ nhớ giữa các loại bộ xử lý: kiểu sắp xếp lại store sau store không xảy ra trên x86 nhưng xảy ra thật trên ARMv7 hay POWER. Vì vậy tính đúng của mã đa luồng phải đến từ việc dùng đúng lock và `volatile`, không phải từ việc nó chạy đúng trên một kiến trúc.",
    k: [
      "TLB cache bảng trang, tăng tốc dịch địa chỉ ảo sang địa chỉ vật lý",
      "Không có TLB, mỗi lần tra cứu mất 16 chu kỳ dù bảng trang nằm trong L1",
      "`javac`, trình biên dịch JIT và CPU được đổi thứ tự, miễn kết quả thread hiện tại quan sát không đổi",
      "JMM yếu để dung nạp khác biệt giữa các kiến trúc bộ xử lý; tính đúng dựa vào lock và `volatile`",
    ],
  },
  "oc-w6-3": {
    a: "Một platform thread rời CPU theo ba cách: hết lượng tử thời gian nên bị bộ lập lịch chuyển về cuối run queue; tự nguyện từ bỏ lượng tử bằng `sleep()` hoặc `wait()`; hoặc bị block trên I/O hay một khóa phần mềm. Chi phí lập lịch là nguồn nhiễu chính vì hệ điều hành tạo ra những khoảng mà mã đang được đo không chạy trên CPU: mã chờ nhiều hơn chạy, và kết quả đo bị chi phối bởi hành vi của các tiến trình khác. Chi phí thật của system call lớn hơn thời gian lời gọi vì việc chuyển sang chế độ kernel làm mất hiệu lực TLB và có thể cả các cache khác; khi lời gọi trả về, cache phải được lấp đầy lại, nên hiệu năng vẫn giảm sau khi đã về user space. vDSO của Linux là một vùng bộ nhớ trong user space: dữ liệu của kernel (như đồng hồ cho `gettimeofday()`) được ánh xạ vào không gian địa chỉ của tiến trình, nên syscall không cần đặc quyền khỏi phải chuyển sang chế độ kernel.",
    k: [
      "Ba cách: hết lượng tử thời gian; tự nhường bằng `sleep()`/`wait()`; bị block trên I/O hoặc khóa",
      "Mã chờ nhiều hơn chạy và bị ảnh hưởng bởi tiến trình khác, nên jitter và chi phí lập lịch gây nhiễu kết quả đo",
      "Chuyển sang kernel làm mất hiệu lực TLB và cache, phải lấp đầy lại sau khi trở về user space",
      "vDSO ánh xạ dữ liệu kernel vào user space nên không cần chuyển chế độ (ví dụ `gettimeofday()`)",
    ],
  },
  "oc-w6-4": {
    a: "Ba khả năng là tiến trình đang bị block trên I/O, đang gặp tranh chấp lock giữa các thread, hoặc được viết theo cách gây ra context switch không cần thiết. `vmstat` một mình không phân biệt được vì nó chỉ cho góc nhìn thô sơ về các thao tác I/O, nhiều lắm chỉ gợi ý được vấn đề I/O; chẩn đoán chi tiết hơn cần JMC hoặc Java Flight Recorder. CPU ở không gian kernel cao gần như loại trừ GC vì HotSpot cấp phát bộ nhớ lúc khởi động và quản lý nó từ user space, không cần system call như `sbrk()`; hoạt động GC đốt chu kỳ CPU ở user space và hầu như không chuyển sang kernel. False sharing xảy ra khi hai thread đọc ghi các biến nằm trên cùng một cache line và liên tục làm mất hiệu lực cache line của nhau; cách khắc phục là thêm **padding** quanh các biến để buộc chúng nằm trên những cache line khác nhau, vì Java không đảm bảo bố cục field trong object.",
    k: [
      "Ba khả năng: block trên I/O, tranh chấp lock, mã gây context switch không cần thiết",
      "`vmstat` chỉ cho góc nhìn thô về I/O nên không tách được các trường hợp; cần JMC/JFR",
      "GC chạy ở user space (heap cấp phát sẵn, không cần system call), nên kernel time cao không phải do GC",
      "False sharing sửa bằng padding để đưa các biến sang cache line khác nhau",
    ],
  },
  "oc-w7-1": {
    a: "Ba mức trưởng thành là **Sandbox**, **Incubating** và **Graduated**. Sandbox là các dự án đổi mới sớm, đang ở giai đoạn phát triển ban đầu và có thể chưa đạt chuẩn production; Incubating là mức đầu tiên được mô tả là đã sẵn sàng cho production và được chứng minh bằng việc áp dụng tích cực; Graduated là dự án đã có thành tích dùng trong production ở nhiều ngành. Ảo hóa được định nghĩa bởi ba điều kiện: chương trình chạy trên OS được ảo hóa phải hành xử về cơ bản giống như khi chạy trên bare metal; một thành phần gọi là hypervisor phải trung gian hóa mọi truy cập tới tài nguyên phần cứng; và chi phí phụ trội của ảo hóa phải nhỏ nhất có thể, không chiếm phần đáng kể trong thời gian thực thi. Hypervisor là cốt lõi của ảo hóa: nó là tầng gián tiếp giữa hệ điều hành host và guest OS, vì guest OS bị cấm truy cập trực tiếp phần cứng.",
    k: [
      "Ba mức: Sandbox, Incubating, Graduated",
      "Incubating là mức đầu tiên sẵn sàng production; Sandbox có thể chưa đạt chuẩn",
      "Ba điều kiện: hành xử như trên bare metal; hypervisor trung gian mọi truy cập phần cứng; chi phí phụ trội nhỏ nhất có thể",
      "Hypervisor là tầng gián tiếp giữa host và guest OS, guest không chạm trực tiếp phần cứng",
    ],
  },
  "oc-w7-2": {
    a: "Container được điều khiển bằng hai cấu trúc của nhân Linux là **namespace** và **cgroup**. Namespace kiểm soát quyền truy cập và tầm nhìn tới các tài nguyên trên máy host, tức container thấy được gì; cgroup thực thi các giới hạn đối với tài nguyên máy, đặc biệt là mức sử dụng CPU và bộ nhớ, tức container dùng được bao nhiêu. Khác với máy ảo, container không có hypervisor mà chạy thẳng trên nhân của host. Jib chạy như một phần của hệ thống build Java (ví dụ Maven) nên biết cấu trúc ứng dụng, và nó tổ chức image thành các layer riêng cho phụ thuộc, tài nguyên và class, rồi chỉ sửa đổi những layer đã thay đổi. Lý thuyết đằng sau là các thư viện phụ thuộc và tài nguyên của dự án thay đổi ít thường xuyên hơn nhiều so với các class trong mã ứng dụng; tách như vậy thì các layer ít biến động được tái dùng, giảm thời gian build và khởi động trong quá trình phát triển.",
    k: [
      "Hai cấu trúc: namespace và cgroup",
      "Namespace kiểm soát truy cập và tầm nhìn tới tài nguyên host; cgroup áp giới hạn CPU và bộ nhớ",
      "Jib tách layer: phụ thuộc, tài nguyên, class, và chỉ sửa layer đã thay đổi",
      "Lý thuyết: phụ thuộc và tài nguyên đổi ít hơn class ứng dụng, nên layer ổn định được tái dùng, build nhanh hơn",
    ],
  },
  "oc-w7-3": {
    a: "Tên service trong *docker-compose.yml* chỉ tạo một mục DNS nhẹ mà các container khác địa chỉ hóa được; bên ngoài các container thì service có tên không nhìn thấy được, nên từ máy host phải gọi qua cổng đã phơi ra, ví dụ `curl localhost:8081/getAnimal`. Kubernetes tái lập lớp trừu tượng này bằng tài nguyên `Service`: nó nằm trên các Pod và là cơ sở để quảng bá một mục DNS nhẹ ở mức cluster cùng việc định tuyến. Ba giá trị của `imagePullPolicy` là `IfNotPresent` (chỉ pull khi image chưa có trên node), `Always` (luôn pull bản mới hơn từ registry từ xa) và `Never` (không bao giờ nhìn tới registry từ xa). Tag có phiên bản bảo đảm nhận đúng một phiên bản được ghim, còn `IfNotPresent` giảm rủi ro pull image mới ngoài dự kiến; ngược lại `:latest` về cơ bản đặt policy thành `Always`, gây lưu lượng mạng thừa và, quan trọng hơn, để thay đổi không kiểm soát lọt vào production.",
    k: [
      "Service có tên chỉ là mục DNS nhìn thấy giữa các container; từ ngoài phải gọi qua `localhost` và cổng đã phơi",
      "Kubernetes dùng tài nguyên `Service` để tạo mục DNS mức cluster và định tuyến tới Pod",
      "Ba giá trị: `IfNotPresent`, `Always`, `Never`",
      "Tag có phiên bản ghim đúng phiên bản, `IfNotPresent` tránh pull bất ngờ; `:latest` cho thay đổi không kiểm soát vào production",
    ],
  },
  "oc-w7-4": {
    a: "**Deployment** là việc thay đổi các thành phần ứng dụng (mã và/hoặc cấu hình) hoặc hạ tầng, còn **release** chỉ xảy ra khi một tính năng hay thay đổi được cung cấp cho người dùng cuối. Hai hệ quả: deployment có thể thay đổi hệ thống production mà không phát hành tính năng nào, nên có thể deploy thường xuyên hơn; và release thay đổi hành vi người dùng thấy được, còn một lần deploy thì có thể có hoặc không. Với container một CPU: lúc khởi động JVM tự dò xét máy và đặt động cấu hình GC; G1 là collector một phần concurrent, cần nhiều CPU, nên trên một máy trông như chỉ có một CPU, ergonomics của JVM kết luận G1 không hoạt động hiệu quả và chọn Serial cùng SerialOld thay thế. GC khi đó chạy tuần tự, cho thời gian dừng lớn hơn, nhiều gián đoạn hơn và throughput thấp hơn. Giả định mặc định, là triển khai ứng dụng Java trong container có **hai core hoặc nhiều hơn**.",
    k: [
      "Deployment: thay đổi mã, cấu hình hoặc hạ tầng; release: đưa tính năng tới người dùng cuối",
      "Hệ quả: deploy được thường xuyên mà không phát hành tính năng; release đổi hành vi người dùng thấy, deploy thì chưa chắc",
      "Một CPU thì ergonomics của JVM thấy G1 (concurrent) không chạy hiệu quả nên chọn Serial/SerialOld",
      "Mặc định nên cho container Java từ hai core trở lên",
    ],
  },
  "oc-w8-1": {
    a: "Ba bước là: đo đạc (instrument) các hệ thống và ứng dụng production để thu thập dữ liệu observability; gửi dữ liệu đó tới một hệ thống bên ngoài có thể lưu trữ nó; và cung cấp công cụ phân tích để rút ra hiểu biết về hành vi hệ thống. Bước thứ hai đòi hỏi một hệ thống observability hoàn toàn riêng, chạy trên cluster khác và nên nằm trên phần cứng tách biệt về vật lý, vì dữ liệu này dùng để giải quyết sự cố: nếu nó nằm trong chính hệ thống đang gặp sự cố thì có thể không dùng được đúng lúc cần. Ba mạch tư duy là lý thuyết điều khiển hệ thống (trạng thái nội tại suy ra được từ bên ngoài tốt đến đâu), sự thừa nhận rằng \"cloud thì khác\", và application performance monitoring (APM). Mạch \"cloud thì khác\" gắn với immutable infrastructure: triển khai không được nâng cấp tại chỗ hay sống lâu, nên kỹ thuật truyền thống là SSH vào hệ thống để debug tương tác và khám phá không còn dùng được.",
    k: [
      "Ba bước: instrument để thu thập dữ liệu; gửi ra hệ thống bên ngoài lưu trữ; cung cấp công cụ phân tích",
      "Phải tách biệt vì dữ liệu nằm trong chính hệ thống đang sập thì không dùng được để gỡ sự cố",
      "Ba mạch: lý thuyết điều khiển, \"cloud thì khác\", APM",
      "Hạ tầng bất biến làm mất kỹ thuật SSH vào máy để debug tương tác",
    ],
  },
  "oc-w8-2": {
    a: "Một metric thường có bốn phần: timestamp, name, value và dimensions (nếu có). Một thuộc tính chỉ xứng làm chiều khi các giá trị của metric **tổng hợp được qua chiều đó** một cách có nghĩa, ví dụ cộng phần trăm CPU của `system` và `user` ra tổng mức sử dụng; chiều cũng không được có lực lượng quá lớn, nên `user_id` với một triệu người dùng không phù hợp. Khi lưu lượng request tăng, khối lượng metric không tăng theo vì chúng được tạo ra ở các khoảng thời gian cố định; khối lượng log không có quan hệ đơn giản với tốc độ request và có thể tăng siêu tuyến tính khi kỷ luật logging kém hoặc có nhiều lỗi; khối lượng trace tăng tuyến tính với lưu lượng request, kể cả khi lấy mẫu. Cộng với việc dữ liệu của mỗi trụ cột có cấu trúc rất khác nhau, những khác biệt này khiến các dự án mã nguồn mở có xu hướng chỉ chuyên về một trụ cột, gây khó cho tổ chức muốn có observability OSS tích hợp.",
    k: [
      "Bốn phần: timestamp, name, value, dimensions",
      "Chiều hợp lệ khi giá trị metric tổng hợp được qua chiều đó (và lực lượng không quá lớn, ví dụ không dùng `user_id`)",
      "Metric không tăng theo request; log không có quan hệ đơn giản, có thể siêu tuyến tính; trace tăng tuyến tính",
      "Cấu trúc và khối lượng khác nhau nên dự án OSS thường chỉ tập trung một trụ cột",
    ],
  },
  "oc-w8-3": {
    a: "Ba trục là: có hỗ trợ **chiều** hay không (dimensional, hay phải nhét thông tin chiều vào hậu tố của tên metric); **kỷ luật tổng hợp**, tức việc tổng hợp diễn ra phía client trước khi xuất bản hay phía server; và cách metric tới hệ thống observability, **server poll** hay **client push**. Prometheus có chiều (gọi là metric label); nó ưa tổng hợp phía server trong khi hầu hết công nghệ khác tổng hợp phía client; và nó dùng server poll, gọi là scraping. Instrumentation thủ công cho tracing có hai nhược điểm lớn: nó gắn mã trực tiếp với thư viện observability (ít nhất là một API), và dễ mắc lỗi con người vì giả định lập trình viên đã biết trước cần trace những gì, từ đó tạo ra điểm mù. Logging cũng làm thủ công và có thể thiếu sự kiện hoặc sai mức nghiêm trọng, nhưng đó chỉ là phiền toái nhỏ vì các đội đã quen thêm log hoặc đổi mức nghiêm trọng khi có sự cố.",
    k: [
      "Ba trục: có chiều hay không; tổng hợp phía client hay server; server poll hay client push",
      "Prometheus: có chiều (label), tổng hợp phía server, server poll (scraping)",
      "Tracing thủ công: gắn chặt với thư viện/API observability, và dễ tạo điểm mù do con người phải đoán trước cần trace gì",
      "Log thiếu thì dễ bổ sung hoặc đổi mức nghiêm trọng khi có sự cố, nên chỉ là phiền toái nhỏ",
    ],
  },
  "oc-w8-4": {
    a: "Để phát hiện thundering herd có thể dùng metric như **số kết nối đang hoạt động** và lấy **đạo hàm** (tốc độ thay đổi) của nó, để thấy đợt tăng vọt đột ngột. Chiến lược giảm nhẹ là đặt một hàng đợi request đệm trước tài nguyên backend bị tranh chấp; nếu hàng đợi có giới hạn (dạng `BoundedQueue`) thì nó buộc bên gửi phải block, tức điều tiết số request và áp **backpressure**. Phép ẩn dụ lưới điện không hoàn toàn đúng vì hai lẽ: hệ thống điện có thể hư hại vĩnh viễn khi quá tải, còn phần mềm chỉ cần thời gian hạ nhiệt; và trong lưới điện tín hiệu điều khiển lan truyền cùng tốc độ với tải gây hại nên không chạy trước được chuỗi lỗi, còn một control plane tốt vẫn hoạt động khi data plane bị ngập. Vì vậy hạ tầng điều khiển và observability phải **tách biệt khỏi data plane**: observability mà sập theo thì rất khó biết cần làm gì để chặn lỗi dây chuyền.",
    k: [
      "Dùng số kết nối đang hoạt động và lấy đạo hàm (tốc độ thay đổi) để thấy đợt tăng vọt",
      "Giảm nhẹ bằng hàng đợi request có giới hạn: bên gửi bị block, tạo backpressure",
      "Khác lưới điện: phần mềm không hỏng vĩnh viễn, và control plane vẫn chạy khi data plane bị ngập",
      "Hạ tầng điều khiển và observability phải tách khỏi data plane để còn dùng được khi có lỗi dây chuyền",
    ],
  },
  "oc-w9-1": {
    a: "Meter filter cung cấp ba chức năng cơ bản: từ chối hoặc chấp nhận việc đăng ký meter; biến đổi meter (đổi tên metric, tag, đơn vị…); và cấu hình thống kê phân phối. Chức năng cuối, **cấu hình thống kê phân phối**, chỉ áp dụng cho timer và distribution summary, qua method `configure()` của `MeterFilter` (ví dụ để xuất bản phân vị tính trước, SLO, histogram). Gauge phải đi lên xuống được nên cần một vật mang giá trị `double` **thay đổi được** mà thư viện có thể quay lại đọc; một `double` truyền thẳng chỉ là bản sao giá trị tại một thời điểm, JDK lại không có `AtomicDouble`, nên ví dụ tự tạo class `FelinePercent` kế thừa `java.lang.Number`. Khi object này được truyền cho `gauge()`, Micrometer tạo một watcher theo dõi trạng thái của nó; watcher chỉ lấy giá trị **theo yêu cầu**, tức giá trị hiện tại tại thời điểm cần cập nhật, nên không phải mọi thay đổi trạng thái đều được quan sát.",
    k: [
      "Ba chức năng: từ chối/chấp nhận đăng ký meter; biến đổi meter; cấu hình thống kê phân phối",
      "Cấu hình thống kê phân phối chỉ dành cho timer và distribution summary",
      "Gauge cần một object mang giá trị thay đổi được để đọc lại về sau (JDK không có `AtomicDouble`), nên dùng class kế thừa `Number`",
      "Watcher đọc giá trị theo yêu cầu, chỉ thấy giá trị hiện tại lúc cập nhật, không thấy mọi thay đổi",
    ],
  },
  "oc-w9-2": {
    a: "Count và sum là các phép cộng dồn nên cộng lại qua các chiều, thậm chí qua các instance, vẫn cho kết quả đúng. Phân vị thì đặc thù cho từng tập dữ liệu: phân vị chính xác của cả tập chỉ tính được bằng cách gộp các tập dữ liệu **gốc** rồi mới tính; một khi phân vị đã được tính trước thì dữ liệu gốc đã mất, nên lấy trung bình hay gộp các phân vị lại sẽ không ra kết quả đúng, trừ vài trường hợp đặc biệt bệnh lý. Trên trục đưa metric tới hệ thống observability, Prometheus dùng **server poll**, mà nó gọi là scraping, thay vì client push: mỗi service muốn được giám sát phải phơi một HTTP endpoint để scraper tới thu thập, và Prometheus phải biết hoặc khám phá được service đó. Job vòng đời ngắn thành vấn đề vì nó có thể khởi động rồi kết thúc trước khi được khám phá và scrape; lối thoát là khả năng remote write của Prometheus.",
    k: [
      "Count và sum cộng dồn được qua chiều và instance",
      "Phân vị phải tính từ dữ liệu gốc đã gộp; phân vị tính trước đã mất dữ liệu nên không tổng hợp lại được",
      "Prometheus dùng server poll (scraping): service phải phơi HTTP endpoint và phải được biết hoặc khám phá được",
      "Job vòng đời ngắn có thể kết thúc trước khi được scrape; lối thoát là remote write",
    ],
  },
  "oc-w9-3": {
    a: "Năm phần cấu hình chính của Collector là `receivers` (nguồn mà Collector lắng nghe dữ liệu), `processors` (các phép biến đổi dữ liệu), `connectors` (thành phần tùy chọn biến một loại telemetry sang loại khác), `exporters` (nơi gửi dữ liệu sau khi biến đổi) và `extensions` (thành phần tùy chọn khác như health-checking). Năm phần đó chỉ khai báo thành phần; phần `service` mới nối chúng thành các **pipeline**, mỗi tín hiệu một mục riêng, ví dụ pipeline `traces` nhận từ receiver `otlp`, qua processor `batch` rồi ra exporter `otlphttp`. Chính sách lấy mẫu là luôn ghi lại 100% lỗi (cả 4xx lẫn 5xx) và chỉ lấy mẫu một phần trace thành công, có thể thấp tới 1% với service khối lượng cao. Lập luận: trace thành công ít thông tin, trace chậm hoặc lỗi mới đáng xem; và với khối lượng cao thì 1% vẫn là một mẫu có ý nghĩa thống kê, nên suy giảm hiệu năng vẫn thấy được.",
    k: [
      "Năm phần: receivers, processors, connectors, exporters, extensions",
      "`service` nối các thành phần thành pipeline cho từng tín hiệu (trace, metric, log)",
      "Giữ 100% lỗi (4xx, 5xx); trace thành công có thể chỉ lấy 1% ở service khối lượng cao",
      "Khối lượng cao nên mẫu vẫn có ý nghĩa thống kê, suy giảm hiệu năng vẫn hiện ra; trace thành công ít thông tin",
    ],
  },
  "oc-w9-4": {
    a: "`spring-boot-starter-actuator` kéo theo Micrometer đi kèm Spring Boot, nên nhánh dùng API metric thô của OTel phải bỏ phụ thuộc này để tránh xung đột; bean cung cấp `MeterRegistry` cũng bị gỡ và mã dựa vào bean `OpenTelemetry`. Bài học là hai thư viện metric không nên cùng sống trong một ứng dụng: phải chọn một đường, hoặc facade Micrometer hoặc API OTel. Với log, API Logs Bridge tuy có nhưng hầu hết các đội không nên tự dùng trực tiếp; hai lựa chọn kiến trúc là: ghi log ra file bằng appender dựa trên file rồi để OpenTelemetry Collector scrape và chuyển tiếp tới backend qua OTLP; hoặc dùng một thư viện instrumentation của OTel để export log từ framework logging tới collector, thường cùng với trace và metric. Đánh đổi: cách đầu có vẻ giữ được tính trung lập kiến trúc nhưng thực tế thiếu linh hoạt; cách sau tốn nhiều nỗ lực ban đầu hơn nhưng có vẻ cần ít công bảo trì hơn về trung hạn.",
    k: [
      "Actuator mang theo Micrometer của Spring Boot, gây xung đột với API metric thô của OTel",
      "Không trộn hai thư viện metric trong một ứng dụng: chọn Micrometer hoặc OTel",
      "Hai lựa chọn log: ghi file rồi cho Collector scrape, hoặc dùng thư viện instrumentation OTel export thẳng từ framework logging",
      "Ghi file: trung lập kiến trúc nhưng kém linh hoạt; thư viện instrumentation: tốn công ban đầu, ít bảo trì hơn về sau",
    ],
  },
  "oc-w10-1": {
    a: "Ba loại công cụ là công cụ **monitoring**, có mục tiêu chính là quan sát hệ thống và trạng thái hiện tại của nó; hệ thống **alerting**, để phát hiện hành vi bất thường; và **profiler**, cung cấp thông tin đào sâu về ứng dụng đang chạy. Profiler khác hai loại kia ở chỗ nó không theo dõi hay báo động mà nhằm xác định đoạn mã do người dùng viết là mục tiêu để refactoring và tối ưu hiệu năng; vì nó luôn cho ra một con số, phải xác định được một vấn đề hiệu năng trước rồi mới profiling. Khi CPU gần 100% ở chế độ user, nguyên nhân phải loại trừ trước là **garbage collection**, vì GC cũng đốt CPU ở user space. Cách kiểm tra là đối chiếu GC log với log ứng dụng của máy: GC log phải yên lặng còn log ứng dụng cho thấy hoạt động thì mới chuyển sang execution profiling; nếu chính GC log là cái đang hoạt động thì bước tiếp theo là tinh chỉnh GC chứ không phải profiling.",
    k: [
      "Ba loại: monitoring (quan sát trạng thái), alerting (phát hiện bất thường), profiler (đào sâu ứng dụng đang chạy)",
      "Profiler nhằm tìm mã người dùng cần refactor/tối ưu, và chỉ dùng sau khi đã xác định có vấn đề hiệu năng",
      "Phải loại trừ garbage collection trước khi profiling",
      "Kiểm tra: GC log yên lặng còn log ứng dụng có hoạt động; nếu GC log hoạt động thì tinh chỉnh GC trước",
    ],
  },
  "oc-w10-2": {
    a: "Thiên lệch safepoint có hai hệ quả chính: mọi thread phải đạt tới safepoint trước khi một mẫu có thể được lấy, và mẫu chỉ có thể là của một trạng thái ứng dụng đang ở safepoint. Hệ quả thứ nhất chỉ áp thêm chi phí phụ trội cho việc tạo mẫu; hệ quả **thứ hai** mới làm lệch phân phối các điểm mẫu, vì chỉ những trạng thái đã ở safepoint mới được nhìn thấy, nên có những đoạn mã dài (chẳng hạn vòng lặp đã bị unroll) không bao giờ có mẫu nào dù vẫn tốn thời gian. Trục x của flame graph biểu diễn quần thể các stack mẫu trong profile, được sắp xếp theo bảng chữ cái và hợp nhất các frame khi có thể; nó **không phải** dòng chảy thời gian. Biến thể đặt thời gian lên trục x là **flame chart**; nó thấy được mẫu hình theo thời gian nhưng phải trả giá là chỉ hiển thị hợp lý cho một thread duy nhất, nên hợp với JavaScript đơn luồng hơn nhiều so với ứng dụng Java.",
    k: [
      "Hai hệ quả: mọi thread phải tới safepoint mới lấy được mẫu; mẫu chỉ thấy trạng thái đang ở safepoint",
      "Hệ quả thứ hai làm lệch phân phối điểm mẫu; hệ quả thứ nhất chỉ thêm chi phí phụ trội",
      "Trục x flame graph là quần thể stack mẫu xếp theo bảng chữ cái, không phải thời gian",
      "Flame chart đặt thời gian lên trục x, đổi lại chỉ hiển thị hợp lý cho một thread",
    ],
  },
  "oc-w10-3": {
    a: "JFR đi kèm hai profile là **Continuous** (hay Default, *default.jfc*) và **Profiling** (*profile.jfc*). Continuous dành cho profiling luôn bật nhưng có thể thiếu chi tiết, đặc biệt cho allocation profiling; Profiling có nhiều chi tiết hơn nhưng chi phí phụ trội runtime cao hơn. Theo Oracle, tác động khoảng 1% ở trạng thái ổn định với profile Continuous, còn các tác giả thường quan sát thấy khoảng 3% với một profile có cả allocation profiling. Với ring buffer trong container, `maxage` cố định cửa sổ thời gian nhìn lại nhưng không giới hạn dung lượng: JFR dựa trên sự kiện nên lượng dữ liệu phụ thuộc hoạt động của JVM, một đợt bùng nổ có thể đẩy buffer vượt giới hạn bộ nhớ container và khiến tiến trình bị giết. `maxsize` thì chặn cứng dung lượng nên bảo đảm JFR không làm container bị giết, đổi lại không còn chắc ring buffer giữ được bao nhiêu thời gian nhìn lại.",
    k: [
      "Hai profile: Continuous/Default (*default.jfc*) và Profiling (*profile.jfc*)",
      "Continuous có thể thiếu chi tiết cho allocation profiling",
      "Chi phí khoảng 1% với Continuous, khoảng 3% với profile có allocation profiling",
      "`maxage` chắc cửa sổ thời gian nhưng bộ nhớ không có trần (có thể bị OOM-kill); `maxsize` chặn bộ nhớ nhưng không chắc cửa sổ thời gian",
    ],
  },
  "oc-w10-4": {
    a: "Hai sự kiện là `jdk.ObjectAllocationInNewTLAB`, phát ra khi object được cấp phát trong một TLAB, và `jdk.ObjectAllocationOutsideTLAB`, khi object được cấp phát ngoài TLAB theo đường chậm. Nhờ nhận thông báo từ hai sự kiện này, JFR tính được bộ nhớ đang được cấp phát nhanh đến mức nào, tức **allocation rate**, và khung nhìn Allocations của JMC hiển thị được chi tiết cấp phát theo TLAB, trong khi GC log chỉ cho phép suy ra một con số allocation rate tổng của cả ứng dụng. Một heap dump thường lớn cỡ **300%–400%** kích thước bộ nhớ đang được dump. Việc tạo dump có cùng đánh đổi như heap histogram: hoặc rác lẫn bên cạnh object sống, hoặc tiến trình phải stop-the-world trong lúc heap được duyệt và ghi ra. Trên hệ thống cloud, lần dừng STW dài trên một heap lớn khiến tiến trình JVM trông như đã sập, và điều đó có thể dẫn tới việc pod bị giết.",
    k: [
      "Hai sự kiện: `jdk.ObjectAllocationInNewTLAB` và `jdk.ObjectAllocationOutsideTLAB` (đường chậm)",
      "Chúng cho phép JFR tính tốc độ cấp phát bộ nhớ (allocation rate) kèm chi tiết, thay vì chỉ một con số tổng",
      "Heap dump thường bằng 300%–400% kích thước bộ nhớ được dump",
      "Tạo dump cần dừng STW dài; JVM trông như đã sập nên pod có thể bị giết",
    ],
  },
  "oc-w11-1": {
    a: "Mua thêm bộ xử lý chỉ làm tăng `N`, tức chỉ thu nhỏ số hạng song song `(1 / N) * (T - S)`; phần tuần tự `S` giữ nguyên, chỉ lõi nhanh hơn (hiệu năng đơn luồng) mới giảm được nó. Với 5% tuần tự, mức tăng tốc không bao giờ vượt quá **20 lần**. Bốn khái niệm cơ bản của JMM là **happens-before** (một sự kiện chắc chắn xảy ra trước sự kiện khác), **synchronizes-with** (góc nhìn về object được đồng bộ với bộ nhớ chính), **as-if-serial** (chỉ thị có vẻ thực thi theo thứ tự khi nhìn từ ngoài thread đang chạy) và **release-before-acquire** (lock được một thread giải phóng trước khi thread khác giành lấy). Ba hạn chế của `synchronized`: mọi thao tác trên object bị khóa được đối xử như nhau, không phân biệt đọc với ghi hay đặt ưu tiên; lock chỉ giành và giải phóng được ở mức method hoặc khối trong một method; và thread hoặc giành được lock hoặc bị block, không có cách thử lấy lock.",
    k: [
      "Thêm bộ xử lý chỉ giảm phần song song `(T - S)/N`; `S` chỉ giảm nhờ lõi nhanh hơn (hiệu năng đơn luồng)",
      "5% tuần tự thì trần tăng tốc là 20 lần",
      "Bốn khái niệm: happens-before, synchronizes-with, as-if-serial, release-before-acquire",
      "`synchronized`: không phân biệt đọc/ghi hay ưu tiên; phạm vi lock bó trong method/khối; không có cách thử lấy lock mà không block",
    ],
  },
  "oc-w11-2": {
    a: "Reflection đẩy mọi thứ về lời gọi sang runtime, và về kiểm soát truy cập nó chỉ có công cụ thô bạo `setAccessible()`, thứ lật đổ hoàn toàn các tính năng an toàn truy cập của Java. Method handle giải quyết bằng **lookup context**: `MethodHandles.lookup()` chỉ thấy những method truy cập được tại nơi nó được tạo, truy cập ngoài phạm vi đó ném `IllegalAccessException` và lập trình viên không thể tắt lượt kiểm tra này. Signature polymorphism cho phép `javac` phát ra lời gọi `invoke()` mang đúng **chữ ký kỳ vọng** của method đích, nên bytecode chứa thông tin kiểu tĩnh về call site và không phải đóng hộp tham số vào mảng. Một CAS gồm hai thao tác thực hiện như một đơn vị atomic: so sánh giá trị hiện tại kỳ vọng với nội dung vị trí bộ nhớ, và nếu khớp thì hoán đổi sang giá trị mới. Khi tranh chấp tăng, vòng lặp thử lại phải lặp nhiều hơn và hiệu năng suy giảm tuyến tính.",
    k: [
      "Reflection chỉ có `setAccessible()` phá bỏ kiểm soát truy cập; method handle kiểm tra truy cập qua lookup context, không tắt được",
      "Signature polymorphism: bytecode lời gọi mang chữ ký kiểu tĩnh kỳ vọng của method đích (không đóng hộp varargs)",
      "CAS: so sánh giá trị kỳ vọng với ô nhớ, nếu khớp thì hoán đổi sang giá trị mới, như một đơn vị atomic",
      "Tranh chấp cao thì vòng thử lại lặp nhiều, hiệu năng suy giảm tuyến tính",
    ],
  },
  "oc-w11-3": {
    a: "`AgeCache` dùng `ReentrantReadWriteLock` đã tốt hơn lock đơn vì nhiều thread đọc không block nhau, nhưng nó vẫn là một cặp lock bọc quanh cả `HashMap`: mỗi lượt ghi chặn mọi lượt đọc. Một concurrent collection là lớp trừu tượng hợp lý hơn: `ConcurrentHashMap` chia thành các bucket hay segment có lock riêng, lượt ghi chỉ giữ lock trên đúng segment đó, còn người đọc nhìn chung không khóa và chồng lấn an toàn với `put()` hay `remove()`, nên cho lợi ích thread hot lớn hơn. **Thread hot** là profile đồng thời trong đó các thread dành phần lớn thời gian để thực thi chứ không tranh chấp với thread khác trên cùng cấu trúc. Semaphore một permit tương đương một mutex nhưng khác ở quyền giải phóng: mutex chỉ được giải phóng bởi chính thread đang giữ nó, còn semaphore có thể được giải phóng bởi một thread không phải chủ sở hữu. Khác biệt này dùng được để buộc giải quyết một deadlock.",
    k: [
      "Concurrent collection (như `ConcurrentHashMap`) khóa theo segment, người đọc gần như không khóa, tốt hơn một read/write lock bọc cả map",
      "Thread hot: thread dành phần lớn thời gian thực thi thay vì tranh chấp trên cùng cấu trúc",
      "Mutex chỉ thread giữ nó mới giải phóng được; semaphore có thể được giải phóng bởi thread khác",
      "Khác biệt đó dùng để buộc gỡ một deadlock",
    ],
  },
  "oc-w11-4": {
    a: "`ForkJoinPool` là một pool thread có hai tính năng đặc biệt: nó xử lý hiệu quả một task được chia nhỏ (qua `ForkJoinTask`), và nó triển khai thuật toán **work-stealing**, trong đó thread đã hết việc lấy bớt việc từ hàng đợi của thread đang bận. Common pool được định cỡ bằng `Runtime.getRuntime().availableProcessors() - 1`, nhưng VM không tự biết bộ xử lý là gì: nó hỏi OS một con số, OS hỏi phần cứng, và ai cũng tin câu trả lời. Ví dụ của Heinz Kabutz là máy 16 socket × 4 lõi × 2 hyperthread lại trả về 16 thay vì 128, nên common pool trên Java 8 chỉ có mức song song 15. Hai thứ ghim vthread vào carrier là lời gọi **JNI** và từ khóa **`synchronized`** (lock của `java.util.concurrent` thì không), ngăn việc unmount. Vthread không có preemption, chỉ nhường carrier khi gặp lời gọi I/O blocking; task compute-bound không bao giờ block nên chiếm carrier suốt.",
    k: [
      "Hai tính năng: xử lý task chia nhỏ (`ForkJoinTask`) và work-stealing",
      "Common pool = `availableProcessors() - 1`; VM chỉ tin con số OS/phần cứng báo, có thể thấp bất ngờ (ví dụ 16 thay vì 128)",
      "JNI và `synchronized` ghim vthread vào carrier, không unmount được",
      "Vthread chỉ nhường khi có lời gọi blocking, không preemption, nên task compute-bound giữ chặt carrier",
    ],
  },
  "oc-w12-1": {
    a: "Ba nhược điểm là: nó cần promise và acknowledgment từ mọi node nên chi phí scale tuyến tính theo kích thước cluster; chỉ một lỗi hay xung đột từ bất kỳ node nào cũng khiến giao dịch bị hủy và thử lại từ đầu; và leader chờ mọi thành viên trả lời nên độ trễ tổng thể ít nhất bằng độ trễ của node chậm nhất. Giao thức còn có hành vi blocking: trong pha prepare các node phải cấp phát sẵn tài nguyên cho giao dịch, nên cả cluster chờ với một promise chưa được xác nhận, và cho tới khi giao dịch commit hoặc rollback thì không nhận được cập nhật mới trên các tài nguyên bị ảnh hưởng. Định lý CAP liên quan tới hai ngộ nhận \"Mạng là đáng tin cậy\" và \"Topology không thay đổi\", vì network partition chính là một thay đổi topology. Nhiều người coi CAP chỉ áp dụng trên mạng diện rộng vì network partition, tức mất hoàn toàn thông điệp, rất hiếm trên các LAN hiện đại hay trong một trung tâm dữ liệu.",
    k: [
      "Cần promise và ACK từ mọi node (scale tuyến tính); một node lỗi là hủy và thử lại cả giao dịch; độ trễ bằng node chậm nhất",
      "Pha prepare giữ tài nguyên: cluster chờ promise chưa xác nhận, không nhận cập nhật mới trên tài nguyên đó tới khi commit/rollback",
      "CAP gắn với hai ngộ nhận: mạng đáng tin cậy và topology không thay đổi",
      "Partition (mất hẳn thông điệp) rất hiếm trên LAN/trong một trung tâm dữ liệu, nên CAP chủ yếu là chuyện mạng diện rộng",
    ],
  },
  "oc-w12-2": {
    a: "Kết quả bất khả thi FLP nói rằng trong một hệ thống bất đồng bộ, thuật toán đồng thuận chỉ có thể cung cấp hai trong ba tính chất: safety, liveness và fault tolerance. Để giảm khả năng thất bại về liveness, tức một dạng LiveLock phân tán, Paxos đưa vào một độ trễ ngẫu nhiên ngắn giữa các giá trị được đề xuất, còn Raft dùng timeout bầu cử ngẫu nhiên. Cả hai chỉ làm giảm xác suất chứ không chứng minh được LiveLock là bất khả thi. Với Kafka, mỗi partition được tiêu thụ bởi đúng một consumer, còn một consumer có thể tiêu thụ nhiều partition; consumer vượt quá số partition sẽ không có gì để đọc, nên số consumer đang hoạt động phải nhỏ hơn hoặc bằng số partition. Kafka chỉ đảm bảo thứ tự sự kiện **trong cùng một partition**, không đảm bảo thứ tự tổng thể trên mọi partition; thông điệp cùng key giữ được thứ tự vì partition được tính từ hash của key.",
    k: [
      "FLP: hệ bất đồng bộ chỉ đạt hai trong ba tính chất safety, liveness, fault tolerance",
      "Paxos thêm độ trễ ngẫu nhiên giữa các đề xuất; Raft dùng timeout bầu cử ngẫu nhiên; chỉ giảm xác suất, không loại trừ",
      "Mỗi partition chỉ có đúng một consumer (một consumer đọc được nhiều partition), nên số consumer hoạt động không vượt số partition",
      "Kafka chỉ đảm bảo thứ tự trong một partition, không đảm bảo thứ tự toàn cục",
    ],
  },
  "oc-w12-3": {
    a: "Ba mảnh phải xây là: hạ tầng Kafka dưới dạng một cluster các Kafka broker; service bệnh viện `VeterinaryHospital`; và phần sửa đổi ở từng microservice lá hiện có (Feline, Fish, Mustelid) để chúng publish một thông điệp Kafka cho biết con vật nào vừa được trả về, mỗi service một topic riêng. Service bệnh viện vẫn là một microservice nhưng khác mọi service trước đó vì nó không giao tiếp qua HTTP mà lắng nghe thông điệp trên các topic Kafka. Kiến trúc cuối cùng là bất đồng bộ một phần, nên buộc phải trả lời câu hỏi về **khả dụng một phần**: nếu bệnh viện không khả dụng thì các service animal có nên tiếp tục không. Lập luận là request vốn có thể đến nhanh tới mức một con vật đang nằm viện vẫn được chọn, tức hệ thống đã chấp nhận thông tin bệnh viện chậm trễ; vì vậy bệnh viện thất bại không nên gây sự cố toàn phần, và điều tương tự nên đúng với Kafka và Infinispan.",
    k: [
      "Ba mảnh: cluster Kafka broker, service bệnh viện, sửa các microservice lá (Feline, Fish, Mustelid) để publish thông điệp",
      "Bệnh viện không giao tiếp qua HTTP mà lắng nghe các topic Kafka",
      "Câu hỏi khả dụng một phần: bệnh viện sập thì các service animal có tiếp tục không",
      "Vì con vật đang nằm viện vốn vẫn có thể được chọn khi request đến nhanh, bệnh viện sập không nên kéo sập toàn hệ thống",
    ],
  },
  "oc-w12-4": {
    a: "`fork()` trả về `Subtask` vì structured concurrency coi nhiều subtask như một đơn vị công việc duy nhất và kết quả chỉ được truy vấn sau `join()`; khi đó cả lời gọi blocking tới `get()` lẫn các checked exception của `Future` đều không còn ích gì, còn `Subtask` là interface không có checked exception. Structured concurrency chủ yếu hữu ích cho task có I/O, nhất là gọi dịch vụ từ xa; nó ít hữu ích hơn nhiều với thao tác chỉ hoặc chủ yếu tác động lên dữ liệu in-memory, vì các virtual thread sẽ tranh nhau thời gian CPU. Leyden premain coi warmup là nỗ lực tối ưu hóa của JVM để đạt hiệu năng đỉnh; do JVM có nhiễu khoảng 3%–5% nên **thời gian warmup là thời gian cần để đạt throughput 95%**. Vào những ngày bất thường, bản AOT hoàn toàn tĩnh không thể rút lại các giả định về đường mã thực thi đã suy ra từ training run, trong khi Leyden vẫn có VM động nên có thể de-optimize và biên dịch lại.",
    k: [
      "Kết quả chỉ đọc sau `join()` vì các subtask là một đơn vị, nên `get()` blocking và checked exception của `Future` thừa; `Subtask` không có checked exception",
      "Ít hữu ích với task chỉ hoặc chủ yếu xử lý dữ liệu in-memory (CPU-bound), vì virtual thread tranh CPU",
      "Thời gian warmup là thời gian để đạt 95% throughput đỉnh (nhiễu JVM 3%–5%)",
      "AOT tĩnh không rút lại được giả định từ training run; Leyden de-optimize và biên dịch lại được",
    ],
  },
};
