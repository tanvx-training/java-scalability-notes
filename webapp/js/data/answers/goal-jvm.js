// Đáp án mẫu cho câu tự kiểm — roadmap JVM và hiệu năng (jvm).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "jvm/exception": {
    a: "Phần đắt không phải lệnh `throw` mà là chụp stack: constructor của `Throwable` gọi `fillInStackTrace()`, đi dọc toàn bộ stack của thread nên chi phí tỉ lệ với độ sâu, khoảng 5,8 µs ở độ sâu 150 trên JDK 25. Biến stack thành chữ qua `getStackTrace()` hay `printStackTrace()` còn đắt gấp 5–10 lần, và ném rồi bắt qua nhiều frame tốn thêm phần unwind; một exception không ghi stack (`writableStackTrace = false`) chỉ khoảng 20 ns. JIT bỏ được chi phí này trong một trường hợp: exception **ngầm** do JVM ném (NPE, chia cho 0, vượt chỉ số mảng, ép kiểu sai, lưu sai kiểu vào mảng) lặp lại ở code nóng đã được C2 biên dịch; khi đó C2 ném một instance dựng sẵn không stack trace, không message (`OmitStackTraceInFastThrow`, bật mặc định). Exception tạo bằng `throw new` thì không bao giờ được tối ưu như vậy.",
    k: [
      "Đắt ở chụp stack (`fillInStackTrace`), tỉ lệ với độ sâu stack; lệnh `throw` tự nó rẻ",
      "Định dạng stack trace (`getStackTrace`, `printStackTrace`, ghi log) đắt gấp 5–10 lần việc chụp",
      "C2 thay exception ngầm lặp lại ở code nóng bằng instance dựng sẵn không stack trace (`OmitStackTraceInFastThrow`)",
      "`throw new` tường minh luôn chụp đủ stack; muốn rẻ phải tạo exception với `writableStackTrace = false`",
    ],
  },
  "jvm/gcdrill": {
    a: "Đạt khi lấy được log của chính ứng dụng bằng `-Xlog:gc*:file=gc.log:time,uptime` và đọc trọn một dòng, ví dụ `GC(2) Pause Young (Normal) (G1 Evacuation Pause) 56M->1M(96M) 0.770ms`: `GC(2)` là số thứ tự lần GC, `Pause Young` là pha dừng ứng dụng để dọn vùng Young, phần trong ngoặc là loại và nguyên nhân, `56M->1M(96M)` là heap đã dùng trước và sau trên tổng đang committed, số cuối là thời gian ứng dụng bị dừng. Cần chỉ ra được pause dài nhất trong log và nó thuộc loại nào (Young, Mixed, Remark hay Full). Con số trong log GC chỉ tính từ lúc mọi thread đã dừng; thời gian chờ các thread tới safepoint nằm ở `-Xlog:safepoint`, nên độ trễ ứng dụng thật sự chịu có thể dài hơn.",
    k: [
      "Bật `-Xlog:gc*` trên ứng dụng của mình, tìm các dòng `Pause` và chỉ ra pause dài nhất",
      "Đọc được từng phần: loại pause và nguyên nhân, heap trước -> sau (tổng committed), thời gian dừng ở cuối dòng",
      "Thời gian trong log GC chưa gồm thời gian chờ tới safepoint (xem `-Xlog:safepoint`)",
    ],
  },
  "jvm/hw": {
    a: "**False sharing** là sụt giảm hiệu năng khi hai thread đọc ghi hai biến khác nhau nhưng nằm trên cùng một cache line. CPU nạp và quản lý cache theo từng dòng (thường 64 byte) chứ không theo từng biến, nên khi thread thứ nhất ghi biến của nó, cả cache line bị làm mất hiệu lực ở phía thread thứ hai, buộc thread đó đọc lại từ bộ nhớ; đến lượt thread thứ hai ghi thì cache line phía thread thứ nhất lại mất hiệu lực. Hai bên cứ giành nhau cache line như đánh bóng bàn dù về logic không chia sẻ dữ liệu gì. Trong Java, bố cục các field trong một object không được đảm bảo nên hai biến rất dễ rơi vào chung một cache line; cách vòng tránh là thêm padding quanh biến để buộc chúng sang những cache line khác nhau, sau khi đã xác nhận hiện tượng đang thật sự xảy ra.",
    k: [
      "Hai biến khác nhau nằm chung một cache line và bị hai thread truy cập, có ghi",
      "Cache làm việc theo cache line (thường 64 byte): ghi một biến làm mất hiệu lực cả dòng ở phía thread kia",
      "Cache line bị ném qua lại giữa hai thread dù về logic không chia sẻ dữ liệu",
      "Khắc phục bằng padding để tách biến sang cache line khác",
    ],
  },
  "jvm/safepoint": {
    a: "Các thao tác stop-the-world như GC, heap dump, thread dump chỉ được bắt đầu khi **mọi** thread Java đã dừng ở safepoint: GC phải dời object và sửa mọi tham chiếu, kể cả tham chiếu nằm trong thanh ghi và trên stack, và chỉ tại safepoint JIT mới ghi lại oop map cho biết ô nào chứa tham chiếu. JVM không dừng được thread từ bên ngoài: nó gài trang poll, rồi mỗi thread tự dừng khi chạm lệnh poll mà JIT rải ở cuối method và ở cạnh quay lại của vòng lặp. Thread nào tới sớm thì đứng yên chờ; thao tác chỉ khởi động khi thread chậm nhất tới nơi, ví dụ một thread đang ở giữa vòng lặp đếm không có poll hay một lần `arraycopy` lớn. Khoảng chờ này không nằm trong thời gian pause của log GC mà hiện ở dòng `Reaching safepoint` của `-Xlog:safepoint`.",
    k: [
      "Thao tác stop-the-world cần mọi thread dừng ở safepoint, nơi có oop map để tìm và sửa tham chiếu",
      "Thread tự dừng khi chạm poll (cuối method, cạnh quay lại vòng lặp); JVM không dừng được từ ngoài",
      "Thread tới sớm đứng chờ thread chậm nhất, ví dụ vòng lặp đếm không poll hoặc `arraycopy` lớn",
      "Thời gian chờ không có trong log GC, chỉ thấy ở `-Xlog:safepoint` (Reaching safepoint)",
    ],
  },
  "jvm/stack": {
    a: "Tính từ code đi xuống có JVM, container, guest OS, hypervisor rồi mới tới hệ điều hành host và phần cứng của nhà cung cấp cloud. JVM trừu tượng hoá phần cứng nên che cách code thật sự dùng CPU và cache. Container cô lập tiến trình bằng hai cấu trúc của nhân Linux: namespace kiểm soát tầm nhìn tới tài nguyên của host, cgroup áp giới hạn CPU và bộ nhớ, nên tiến trình không thấy cả cỗ máy và chỉ được dùng phần được cấp. Hypervisor trung gian mọi truy cập tới phần cứng và guest OS bị cấm chạm trực tiếp, nên gần như không còn cái nhìn vào nền tảng vật lý, một phần hiệu năng nằm ngoài tầm kiểm soát. Tầng mạng dùng tính toán tạm thời: workload không ở cố định một host hay một địa chỉ IP. Vì thế kiểu SSH vào máy rồi nhìn quanh không còn dùng được, phải đo và quản lý từ xa.",
    k: [
      "Thứ tự tầng: code, JVM, container, guest OS, hypervisor, host OS và phần cứng",
      "Container: namespace giới hạn tầm nhìn tới tài nguyên host, cgroup áp trần CPU và bộ nhớ",
      "Hypervisor trung gian mọi truy cập phần cứng, che nền tảng vật lý và phần hiệu năng do nhà cung cấp quyết định",
      "Tính toán tạm thời: workload không có host hay địa chỉ IP cố định",
    ],
  },
  "jvm/future": {
    a: "Loom nhắm vào chi phí của mô hình mỗi tác vụ chặn chiếm một platform thread: virtual thread cho phép rất nhiều tác vụ I/O chạy đồng thời, kéo theo structured concurrency (quản lý một nhóm subtask như một đơn vị) và scoped values (thay thế bất biến cho thread-local); chúng hợp với việc chờ I/O, ít ích lợi cho tính toán thuần trên dữ liệu in-memory. Valhalla nhắm vào bố cục bộ nhớ: mọi kiểu hợp thành hiện phải truy cập qua tham chiếu và mang object header đầy đủ, nên xử lý mảng object dính các phép gián tiếp và cache miss; value class không có danh tính cho phép đặt dữ liệu phẳng kiểu struct. Leyden nhắm vào thời gian khởi động, thời gian đạt hiệu năng đỉnh (warmup) và footprint, bằng cách dời các tối ưu hoá của HotSpot ra trước lúc ứng dụng chạy, qua condenser và premain archive xây trên CDS với training run.",
    k: [
      "Loom: chi phí thread cho tác vụ chặn I/O; virtual thread, structured concurrency, scoped values",
      "Valhalla: gián tiếp qua tham chiếu, object header và cache miss; value class cho bố cục phẳng",
      "Leyden: thời gian khởi động, warmup tới hiệu năng đỉnh và footprint; dời tối ưu hoá ra trước lúc chạy",
    ],
  },
};
