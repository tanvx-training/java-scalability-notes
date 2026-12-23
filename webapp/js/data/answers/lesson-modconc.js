// Đáp án mẫu cho câu tự kiểm — track Đọc Modern Concurrency in Java (modconc).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "mc-w1-1": {
    a: "Con số này khác nhau tuỳ máy vì giới hạn do hệ điều hành và phần cứng quyết định; trên máy tác giả, chương trình tạo được 16.363 thread rồi dừng. Lỗi văng ra là `java.lang.OutOfMemoryError: unable to create native thread` (có thể do hết bộ nhớ hoặc chạm giới hạn process/tài nguyên), được khối `catch` bắt lại để in số đếm. Thread của Java thực chất là một **lớp bao mỏng quanh native thread** do hệ điều hành chủ cung cấp, nên số thread tối đa bị chặn bởi giới hạn tạo native thread của hệ điều hành. Vì vậy chi phí của mỗi platform thread không chỉ là khoảng 2 MiB bộ nhớ ngoài heap mà còn là trần số native thread và chi phí CPU của context switching.",
    k: [
      "Con số tuỳ máy (do hệ điều hành và phần cứng quyết định); máy tác giả dừng ở 16.363 thread",
      "Lỗi là `OutOfMemoryError: unable to create native thread`",
      "Thread Java là lớp bao mỏng quanh native thread của hệ điều hành, nên bị chặn bởi giới hạn tạo native thread của hệ điều hành",
    ],
  },
  "mc-w1-2": {
    a: "Ba hạn chế sách nêu là: `Future.get()` vẫn block, tức việc block chỉ bị dời từ chỗ này sang chỗ khác chứ chưa mất; khả năng phát sinh chi phí do cache coherence và **false sharing** khi các tác vụ chạy trên những nhân CPU khác nhau; và thiếu composability vì framework vẫn mang phong cách mệnh lệnh. Thời gian còn hơn 600 mili giây vì trong năm lời gọi, mỗi lời gọi 200 mili giây, chỉ ba lời gọi độc lập `getAssets()`, `getLiabilities()` và `importantWork()` chạy song song được; `getPerson()` phải chạy trước để có đầu vào, còn `calculateCredits()` phải chờ cả hai kết quả, nên vẫn là ba chặng nối tiếp, khoảng 3 × 200 mili giây. Sách đo được 616 mili giây với thread thủ công và 630 mili giây với `ExecutorService`: executor mang lại quản lý vòng đời và giới hạn số thread, không phải tốc độ.",
    k: [
      "Ba hạn chế: block trên `Future.get()`, chi phí cache coherence và false sharing, thiếu composability",
      "Chỉ `getAssets()`, `getLiabilities()`, `importantWork()` chạy song song; `getPerson()` và `calculateCredits()` vẫn nối tiếp, nên còn khoảng 3 × 200 mili giây",
      "`ExecutorService` cho 630 mili giây, gần bằng 616 của thread thủ công: cái được là quản lý thread, không phải tốc độ",
    ],
  },
  "mc-w1-3": {
    a: "Nhược điểm liên quan tới việc đổi thư viện là **vendor lock-in**: ý tưởng cốt lõi của reactive thì chuyển giao được, nhưng mỗi reactive framework lớn có bộ API riêng, nên chọn một cái là bị khoá vào nó, việc đổi thư viện về sau khó hơn, kèm nguy cơ khó tìm người quen framework đó hoặc framework trì trệ, hết được hỗ trợ. Theo mục cuối, virtual thread chạy trên nền các platform thread (thread cổ điển), vốn được hậu thuẫn bởi Fork/Join Pool; khi gặp thao tác blocking, virtual thread nhường quyền điều khiển lại cho platform thread bên dưới để nó chạy virtual thread khác. Sách không coi reactive là lỗi thời: nó vẫn có tiềm năng lớn cho các kịch bản bất đồng bộ tinh vi, vấn đề là cân nhắc đánh đổi.",
    k: [
      "Vendor lock-in: mỗi reactive framework có API riêng nên đổi thư viện về sau rất khó",
      "Virtual thread chạy trên nền platform thread (thread cổ điển), được hậu thuẫn bởi Fork/Join Pool",
      "Khi blocking, virtual thread nhường platform thread bên dưới cho virtual thread khác",
    ],
  },
  "mc-w2-1": {
    a: "Mặc định mức parallelism của scheduler virtual thread, tức số platform thread sẵn có để lập lịch cho virtual thread, bằng số bộ xử lý khả dụng trên hệ thống. Có thể đổi nó bằng system property `jdk.virtualThreadScheduler.parallelism`, đặt qua tuỳ chọn `-D` khi khởi động hoặc `System.setProperty(...)`, và phải đặt trước khi nó được dùng lần đầu. Virtual thread có mặt trong mô hình concurrency của Java kể từ JDK 21. Scheduler này là một `ForkJoinPool` work-stealing riêng chạy ở chế độ FIFO, tách biệt với common pool (dùng cho parallel stream, chạy LIFO).",
    k: [
      "Mặc định bằng số bộ xử lý khả dụng trên hệ thống",
      "Đổi bằng system property `jdk.virtualThreadScheduler.parallelism`, đặt trước lần dùng đầu tiên",
      "Virtual thread có từ JDK 21",
    ],
  },
  "mc-w2-2": {
    a: "Kết quả chỉ có đúng 1 thread group: chương trình in `Unique thread groups: 1` và tên group là `VirtualThreads` (dòng in ra là `java.lang.ThreadGroup[name=VirtualThreads,maxpri=10]`). Lý do là mọi virtual thread đều thuộc về một thread group duy nhất và không có API nào để tạo virtual thread với thread group khác, nên `getThreadGroup()` luôn trả về cùng một `ThreadGroup`. Phương thức không-final `getId()` đã bị deprecated, và sách khuyến nghị dùng phương thức final `threadId()` thay thế.",
    k: [
      "Chỉ 1 thread group cho cả 100 virtual thread, tên là `VirtualThreads`",
      "Không có API tạo virtual thread với thread group khác",
      "`threadId()` (final) thay cho `getId()` đã deprecated",
    ],
  },
  "mc-w2-3": {
    a: "Khoảng 9 lần: với 10.000 tác vụ có latency 500 mili giây, virtual thread đạt 18.115,94 tác vụ mỗi giây, còn thread pool cố định 1.000 thread chỉ đạt 1.968,50 tác vụ mỗi giây. Hai đặc điểm khiến virtual thread thành bước ngoặt là ứng dụng có **số lượng lớn tác vụ đồng thời** (hơn vài nghìn) và **workload không phải CPU-bound**, tức tác vụ dành nhiều thời gian chờ I/O hơn là tính toán. Lý do nằm ở Little's Law: virtual thread không chạy nhanh hơn mà cho phép N (concurrency) lớn hơn trong khi d (latency) giữ nguyên, nên throughput tăng; ở nơi nút thắt là năng lực tính toán thì chúng không giúp được gì.",
    k: [
      "Khoảng 9 lần: 18.115,94 so với 1.968,50 tác vụ mỗi giây",
      "Đặc điểm 1: số lượng lớn tác vụ đồng thời (hơn vài nghìn)",
      "Đặc điểm 2: workload không phải CPU-bound, tác vụ chủ yếu chờ I/O",
      "Virtual thread tăng N (concurrency) chứ không giảm d (latency), tức không chạy nhanh hơn",
    ],
  },
  "mc-w2-4": {
    a: "Khi gặp thao tác blocking, virtual thread được unmount khỏi carrier thread: các stack frame đã thay đổi của nó được sao chép ngược trở lại heap (nơi stack của virtual thread vốn được lưu), còn carrier thread được giải phóng để đi chạy virtual thread khác; khi thao tác xong, virtual thread lại được mount lên một carrier thread để chạy tiếp. Việc `acquire()` bị block rẻ hơn nhiều vì một virtual thread bị block không tiêu tốn tài nguyên OS như platform thread, nên đồng bộ hoá bằng semaphore mở rộng tốt hơn hẳn. Nhờ đó semaphore là cái phanh hợp lý để đặt lại giới hạn tải xuống hệ thống phía sau, việc mà trước đây kích thước thread pool vô tình đảm nhận.",
    k: [
      "Stack frame đã thay đổi được sao chép ngược về heap, virtual thread unmount khỏi carrier thread",
      "Carrier thread được giải phóng để chạy virtual thread khác",
      "Virtual thread bị block không tiêu tốn tài nguyên OS như platform thread, nên `acquire()` block rẻ và semaphore mở rộng tốt",
    ],
  },
  "mc-w3-1": {
    a: "Chi tiết chứng minh là tên carrier thread: cả hai dòng đều in `VirtualThread[#21]/runnable@ForkJoinPool-1-worker-1`, tức định danh carrier `ForkJoinPool-1-worker-1` giữ nguyên trước và sau khối `synchronized`. Bình thường `Thread.sleep(25)` sẽ làm virtual thread unmount để carrier chạy thread khác; ở đây nó không rời carrier mà độc chiếm carrier đó suốt thời gian sleep, tức đã bị pin (nó vẫn chạy bình thường, không phải deadlock). Sách khuyên thay khối hoặc phương thức `synchronized` bằng `ReentrantLock` trong `java.util.concurrent.locks`, vì nó cho phép virtual thread unmount khi bị block. Từ JDK 24 `synchronized` không còn pin nữa, nhưng với JDK 23 trở về trước, kể cả bản LTS JDK 21, vẫn phải thiết kế có tính tới pinning.",
    k: [
      "Hai dòng in ra cùng một carrier `ForkJoinPool-1-worker-1` trước và sau khối `synchronized`",
      "Virtual thread không unmount trong lúc sleep, độc chiếm carrier thread (không phải deadlock)",
      "Thay `synchronized` bằng `ReentrantLock`, vì nó cho virtual thread unmount khi bị block",
      "Từ JDK 24 `synchronized` hết pin, nhưng JDK 23 trở về trước (gồm JDK 21 LTS) vẫn bị",
    ],
  },
  "mc-w3-2": {
    a: "Hai đoạn đáng lo là ví dụ 2, gọi mạng blocking `httpClient.sendBlockingRequest(request)` bên trong khối `synchronized`, và ví dụ 3, gọi `this.wait()` bên trong khối `synchronized`. Điểm chung là cả hai đều thực hiện thao tác blocking khi đang ở trong khối `synchronized`, nên virtual thread bị pin suốt thời gian chờ (hết request mạng, hoặc tới khi được notify); ví dụ 1 chỉ cộng hai trường, cực ngắn và non-blocking nên rủi ro tối thiểu. Với pinning do lời gọi native, sách gợi ý ba cách: gom thao tác thành batch để giảm tần suất gọi native, dùng API native bất đồng bộ khi có sẵn, hoặc triển khai lại các chức năng native quan trọng bằng Java thuần, đồng thời luôn đo tác động thực tế. `ReentrantLock` không giúp được ở đây vì JVM không kiểm soát được code native.",
    k: [
      "Ví dụ 2 (lời gọi mạng blocking trong `synchronized`) và ví dụ 3 (`this.wait()` trong `synchronized`)",
      "Điểm chung: thao tác blocking bên trong khối `synchronized` nên bị pin suốt thời gian chờ",
      "Ba cách với native: gom batch để giảm số lần gọi, dùng API native bất đồng bộ, viết lại chức năng quan trọng bằng Java thuần",
    ],
  },
  "mc-w3-3": {
    a: "Ba thách thức sách đặt tên là **tiêu thụ bộ nhớ** (mỗi virtual thread giữ một bản sao riêng của biến `ThreadLocal`, dữ liệu lớn thì bộ nhớ tăng nhanh), **chi phí phụ trội** (overhead khởi tạo và dọn dẹp `ThreadLocal` nhân lên theo số thread khổng lồ) và **kế thừa** (virtual thread kế thừa giá trị `ThreadLocal` từ thread cha như thread truyền thống, dễ sinh lỗi tinh vi khó debug). Trong ví dụ đo bằng JConsole, mỗi virtual thread giữ một `LargeObject` 500 KB (`new byte[1024 * 500]`) và có 1.000 virtual thread; bỏ `ThreadLocal` đi thì mức dùng heap giảm ngay dù vẫn 1.000 thread. Chính đặc tính mỗi thread một bản sao, vốn giúp khỏi phải đồng bộ hoá, trở thành vấn đề khi số thread nhân lên rất nhiều.",
    k: [
      "Ba thách thức: tiêu thụ bộ nhớ, chi phí phụ trội (overhead), kế thừa",
      "Ví dụ: 1.000 virtual thread, mỗi thread giữ một `LargeObject` 500 KB trong `ThreadLocal`",
      "Mỗi thread một bản sao là nguồn gốc vấn đề khi số thread rất lớn",
    ],
  },
  "mc-w3-4": {
    a: "Sự kiện `jdk.VirtualThreadPinned` được bật mặc định và báo khi một virtual thread bị pin vào carrier thread lâu hơn ngưỡng; ngưỡng này cấu hình được, mặc định là 20ms. Sự kiện `jdk.VirtualThreadSubmitFailed` cũng bật mặc định nhưng báo thất bại khi khởi động hoặc unpark virtual thread, còn `jdk.VirtualThreadStart` và `jdk.VirtualThreadEnd` thì không bật sẵn. Với `dumpThreads` của `HotSpotDiagnosticMXBean`, sách dặn luôn cung cấp **đường dẫn tuyệt đối** cho `outputFile` để tránh lỗi; đoạn mã mẫu còn tự kiểm tra `isAbsolute()` và ném `IllegalArgumentException` nếu đường dẫn không tuyệt đối. Phương thức nhận thêm định dạng `TEXT_PLAIN` hoặc `JSON` từ enum `ThreadDumpFormat`.",
    k: [
      "`jdk.VirtualThreadPinned` bật mặc định, báo khi virtual thread bị pin lâu",
      "Ngưỡng mặc định 20ms, có thể cấu hình",
      "`dumpThreads` phải nhận đường dẫn tuyệt đối cho tệp đầu ra để tránh lỗi",
    ],
  },
  "mc-w4-1": {
    a: "`volatile` đảm bảo mọi thread thấy thay đổi của cờ `running` ngay lập tức, tránh chuyện các worker bỏ lỡ tín hiệu shutdown và cứ tiếp tục vòng lặp `while (running)`. Để ra hiệu dừng, `shutdown()` đặt `running = false` rồi gọi `threadGroup.interrupt()`: mọi `Worker` được gom dưới một `ThreadGroup` nên chỉ cần interrupt cả nhóm một lần là tín hiệu tới tất cả worker cùng lúc, kể cả những worker đang block ở `queue.take()`, dù bên dưới từng thread vẫn bị interrupt. Trước đó `close()` chờ queue vơi hết rồi mới gọi `shutdown()`, nên không tác vụ đang chờ nào bị mất.",
    k: [
      "`volatile` giúp mọi worker thấy ngay thay đổi của `running`, không bỏ lỡ tín hiệu shutdown",
      "Các worker nằm chung một `ThreadGroup`; `shutdown()` đặt `running = false` rồi gọi `threadGroup.interrupt()`",
      "Interrupt cả nhóm phát tín hiệu tới mọi worker cùng lúc, không phải gọi từng thread",
    ],
  },
  "mc-w4-2": {
    a: "`newFixedThreadPool()` đặt `corePoolSize` và `maximumPoolSize` về cùng một giá trị, tạo ra một pool có số lượng thread cố định luôn tồn tại cho tới khi bị shutdown tường minh; bên dưới nó chỉ là một `ThreadPoolExecutor` được cấu hình sẵn, và khi mọi thread đều bận thì tác vụ mới chờ trong queue. `Callable` cũng là functional interface như `Runnable`, và theo sách chỉ khác ở đúng hai điểm: phương thức `call()` **trả về kết quả** và **có thể ném ra ngoại lệ** (khai báo `throws Exception`), trong khi tác vụ `Runnable` không trả về kết quả nào. Kết quả của `Callable` được lấy lại qua `Future`.",
    k: [
      "`corePoolSize` và `maximumPoolSize` được đặt cùng một giá trị, nên số thread cố định",
      "`Callable.call()` trả về kết quả, `Runnable` thì không",
      "`Callable.call()` có thể ném ngoại lệ (`throws Exception`)",
    ],
  },
  "mc-w4-3": {
    a: "Với pool cố định, mỗi lời gọi `getFibonacci()` gửi hai tác vụ con vào pool rồi block chờ kết quả, giữ luôn thread của mình làm con tin; các tác vụ con lại làm y như vậy, nên 100 thread nhanh chóng bị chiếm hết bởi các tác vụ cha đang chờ, còn tác vụ con nằm trong queue không ai chạy, tất cả chờ nhau mãi. `ForkJoinPool` tránh được vì `fork()` đặt subtask vào deque của chính thread hiện tại, `compute()` chạy một nhánh ngay trên thread đó, và khi `join()` gặp subtask chưa xong thì thread không block mà chạy tác vụ khác trong hàng đợi của nó hoặc đánh cắp tác vụ của worker khác; sách gọi đây là điểm khác biệt độc đáo của nó. Với virtual thread, `ForkJoinPool` được dùng ở **chế độ async**, tức xử lý FIFO, hợp với các tác vụ độc lập kiểu sự kiện không cần join.",
    k: [
      "Pool cố định: tác vụ cha block chờ tác vụ con và giữ thread, pool cạn thread trong khi tác vụ con kẹt trong queue",
      "`ForkJoinPool`: trong lúc chờ `join()`, worker chạy tác vụ khác trong deque của nó hoặc đánh cắp tác vụ, không block",
      "Virtual thread dùng `ForkJoinPool` ở chế độ async (FIFO)",
    ],
  },
  "mc-w4-4": {
    a: "Lazy copy tránh việc sao chép toàn bộ stack frame qua lại mỗi lần tạm ngưng và tiếp tục, một thao tác tốn kém nhất là với call stack sâu. Lần tạm ngưng đầu tiên vẫn sao chép toàn bộ stack sang đối tượng `Continuation`, nhưng khi tiếp tục thì chỉ một hoặc hai frame được sao chép trở lại thread; các frame còn lại chỉ được đưa về khi cần nhờ **return barrier**, đoạn mã nhỏ chèn tại điểm trả về của hàm, nên lần yield sau chỉ phải sao chép những frame đã thật sự được đưa lên. Trên Linux, read poller của JVM dùng `epoll` (macOS dùng `kqueue`, Windows dùng `wepoll`): poller giữ một map từ file descriptor sang virtual thread, và khi dữ liệu về tới socket thì nó tra map rồi unpark đúng virtual thread đang chờ.",
    k: [
      "Tránh sao chép toàn bộ stack mỗi lần yield và tiếp tục, vốn đắt với call stack sâu",
      "Khi tiếp tục chỉ sao chép một hoặc hai frame; phần còn lại đưa về khi cần nhờ return barrier",
      "Trên Linux read poller dùng `epoll` (macOS: `kqueue`, Windows: `wepoll`)",
      "Poller tra map file descriptor sang virtual thread rồi unpark thread đang chờ",
    ],
  },
  "mc-w5-1": {
    a: "Thao tác tốn trọn năm giây vì `fetchProductInfo()` gọi `productTask.get()` trước và block ở đó cho tới khi `fetchProduct()` xong sau năm giây; phải tới lúc gọi `reviewsTask.get()` nó mới nhận được lỗi mà `fetchReviews()` đã ném ra từ giây thứ nhất. `ExecutorService` không có khái niệm scope chung, hai `Future` là độc lập, nên tác vụ đánh giá hỏng không huỷ được tác vụ sản phẩm và cũng không báo sớm cho thread cha; tác vụ sản phẩm cứ chạy hết, ngốn bộ nhớ và chu kỳ CPU cho một kết quả chắc chắn bị bỏ. Thread dump của cách làm này thiếu mọi dấu hiệu về **quan hệ tác vụ–subtask**: mỗi lời gọi hiện ra như stack của những thread không liên quan gì tới nhau, nên rất khó chẩn đoán.",
    k: [
      "Thread cha block ở `productTask.get()` suốt năm giây rồi mới gặp lỗi ở `reviewsTask.get()`",
      "Hai `Future` độc lập, không có scope chung: tác vụ hỏng không huỷ tác vụ còn lại",
      "Thread dump không cho thấy quan hệ tác vụ–subtask, chỉ là stack của các thread rời rạc",
    ],
  },
  "mc-w5-2": {
    a: "`join()` ném ra `StructuredTaskScope.FailedException`, và ngoại lệ gốc của subtask nằm ở phần nguyên nhân (cause) của nó, lấy bằng `getCause()`; trong ví dụ, đó là `ProductServiceException` với thông điệp `Product not found`. Trước khi ném, scope huỷ (interrupt) subtask còn lại đang chạy và chờ nó kết thúc, nên không còn thread mồ côi. Nếu subtask được fork từ một `Runnable` thì nó không tạo ra kết quả, nên `Subtask.get()` trả về `null` khi subtask hoàn thành thành công. Lưu ý `join()` chỉ được chủ sở hữu scope gọi đúng một lần, và trong `try`-with-resources thì không tự gọi `close()`.",
    k: [
      "`join()` ném `StructuredTaskScope.FailedException`",
      "Ngoại lệ gốc của subtask là cause của `FailedException` (lấy bằng `getCause()`)",
      "Subtask fork từ `Runnable`: `Subtask.get()` trả về `null` khi thành công",
      "Khi một subtask hỏng, subtask còn lại bị huỷ trước khi `join()` ném ngoại lệ",
    ],
  },
  "mc-w5-3": {
    a: "Trạng thái cuối cùng mà sách nêu cho một `Subtask` là `SUCCESS`, `FAILED` hoặc `UNAVAILABLE`; handle `Subtask` đã mang trạng thái này khi thread chạy subtask gọi `onComplete()` của joiner. Trong bốn phương thức của `Joiner` (`result()`, `exception()`, `onFork()`, `onComplete()`), nơi logic chính sách cốt lõi thường nằm là `onComplete()`: nó được gọi mỗi khi một subtask kết thúc và kiểm tra xem lần hoàn thành đó đã thoả điều kiện join chung chưa, ví dụ đây có phải thành công đầu tiên không. `onFork()` chỉ là hook để theo dõi subtask mới, còn `result()` và `exception()` là hai outcome method quyết định `scope.join()` trả về gì hoặc ném gì. Kết quả hay ngoại lệ của subtask chỉ lấy được qua handle sau khi scope đã được join.",
    k: [
      "Trạng thái cuối: `SUCCESS`, `FAILED`, `UNAVAILABLE`",
      "Logic chính sách thường nằm ở `onComplete()`, gọi mỗi khi một subtask kết thúc",
      "`onFork()` là hook theo dõi subtask mới; `result()` và `exception()` là outcome method của `join()`",
    ],
  },
  "mc-w5-4": {
    a: "Với chính sách mặc định, kịch bản thất bại kết thúc chỉ trong 7 mili giây: ngay khi `fetchProductThatFails()` ném ngoại lệ, joiner huỷ subtask `fetchReviews()` (vốn cần hai giây) và `scope.join()` lập tức ném `FailedException`. Bản `ExecutorService` mất 2010 mili giây vì nó không có khái niệm scope chung: hai `Future` là độc lập, thất bại ở cái này không ảnh hưởng cái kia, nên tác vụ lấy đánh giá vẫn chạy trọn hai giây và chương trình bị block chờ một kết quả sẽ bị vứt đi. Chính sách không bao giờ huỷ subtask đang chạy khi một tác vụ hỏng là `awaitAll()`: mọi tác vụ đã fork đều được chạy tới cùng, `join()` của nó luôn trả về `null` và không ném `FailedException`, nên kết quả phải tự gom qua side effect.",
    k: [
      "Chính sách mặc định: thất bại sau 7 mili giây vì subtask còn lại bị huỷ ngay và `join()` ném `FailedException`",
      "`ExecutorService` mất 2010 mili giây: không có scope chung, hai `Future` độc lập nên tác vụ đánh giá chạy hết hai giây",
      "`awaitAll()` không bao giờ huỷ subtask khi một tác vụ hỏng; `join()` của nó luôn trả về `null`",
    ],
  },
  "mc-w6-1": {
    a: "Mở scope với joiner `null` thì `open(null)` lập tức ném `NullPointerException`; đây là quy ước chung của API, truyền `null` cho phương thức nào cũng vậy, kể cả `fork()` với callable `null`. Gọi `fork()` trên một scope đã đóng thì ném `IllegalStateException`. Với `allSuccessfulOrThrow()` (cũng như chính sách mặc định `awaitAllSuccessfulOrThrow()`), `join()` ném `StructuredTaskScope.FailedException` mà nguyên nhân (cause) là ngoại lệ của **subtask đầu tiên thất bại**; các subtask còn lại bị huỷ. Không phải chính sách nào cũng vậy: với `awaitAll()`, `join()` không bao giờ ném `FailedException`, muốn biết cái gì hỏng phải tự bắt lỗi trong từng subtask.",
    k: [
      "Joiner `null` khi mở scope: `NullPointerException`",
      "`fork()` trên scope đã đóng: `IllegalStateException`",
      "`allSuccessfulOrThrow()`: `FailedException` mang cause là ngoại lệ của subtask đầu tiên thất bại",
    ],
  },
  "mc-w6-2": {
    a: "Phương thức `join()` ném ngoại lệ: nếu timeout hết hạn khi vẫn còn subtask chưa xong, scope bị huỷ và `join()` ném `TimeoutException` (lớp lồng `StructuredTaskScope.TimeoutException`). Đồng hồ timeout chạy từ lúc scope được mở chứ không phải từ lúc gọi `join()`, nên nó bao trùm toàn bộ vòng đời scope; trong ví dụ, timeout 5 giây bị kích hoạt bởi nguồn mất 8 giây. Tên đặt bằng `withName()` là tên giám sát của scope: nó phục vụ việc giám sát và quản lý, giúp nhận ra scope trong log production, công cụ giám sát và thread dump (mặc định scope ẩn danh). Vì `Configuration` là builder bất biến, phải dùng giá trị trả về của mỗi phương thức cấu hình.",
    k: [
      "`join()` ném `TimeoutException` (`StructuredTaskScope.TimeoutException`) và scope bị huỷ",
      "Timeout tính từ lúc scope được mở, không phải từ lúc gọi `join()`",
      "`withName()` đặt tên giám sát: để nhận diện scope trong log, công cụ giám sát và thread dump",
    ],
  },
  "mc-w6-3": {
    a: "`onFork` được gọi mỗi khi một subtask được fork, **trước khi** thread dùng để chạy subtask đó được tạo ra; vì vậy joiner có thể đếm, theo dõi, thậm chí quyết định subtask có chạy hay không ngay tại đây. Trong ví dụ quorum, cụm gồm năm node (`node-1` tới `node-5`), quorum đặt là 3 trên 5, nên hệ thống chịu được tối đa hai node gặp sự cố. `QuorumJoiner` trả về `false` trong `onFork` để mọi subtask đều được tạo; trong `onComplete`, nó đếm số lần thành công và chỉ khi đủ ba mới trả về `true` để huỷ các tác vụ còn lại và hoàn thành scope sớm, còn chưa đủ thì trả về `false` cho các tác vụ khác chạy tiếp.",
    k: [
      "`onFork` chạy mỗi lần fork, trước khi thread chạy subtask được tạo",
      "Cụm 5 node, quorum 3, chịu được tối đa 2 node hỏng",
      "Trả về `true` ở `onComplete` khi đủ quorum để huỷ phần còn lại; `false` thì các subtask chạy tiếp",
    ],
  },
  "mc-w6-4": {
    a: "Trường `owner` cho biết thread sở hữu scope: trong ví dụ là `owner: 3`, tức main thread (`tid 3`), thiết lập quan hệ cha–con rõ ràng. Scope có tên `doc-gathering-scope` hiện ra như một container riêng với `parent` là `<root>`, và ba subtask `doc-proc1`, `doc-proc2`, `doc-proc3` được nhóm dưới nó. Ngoài `jcmd <pid> Thread.dump_to_file -format=json <output_file>`, sách dùng `HotSpotDiagnosticMXBean`: trong khối `catch` của `StructuredTaskScope.FailedException`, gọi `dumpThreads(...)` với `ThreadDumpFormat.JSON` và đường dẫn tuyệt đối để tự sinh dump ngay khi scope gặp lỗi. Đặt tên scope và dùng thread factory có tên giúp đọc cây này dễ hơn nhiều.",
    k: [
      "Trường `owner` (ví dụ `owner: 3` là tid của main thread) cho biết thread sở hữu scope",
      "`parent` của `doc-gathering-scope` là `<root>`",
      "`HotSpotDiagnosticMXBean.dumpThreads(...)` với định dạng JSON, gọi khi bắt `FailedException`",
    ],
  },
  "mc-w7-1": {
    a: "Framework tạo `JobContext` trong `schedule()`, chuyển cho `runJob()`, rồi `runJob()` truyền xuống mã người dùng qua `job.execute(context)`; trong `execute()`, mã người dùng lại chuyển nó cho phương thức trợ giúp `processJobData(context)`, và cuối cùng `context` quay ngược về framework khi mã người dùng gọi `jobScheduler.getJobMetadata(key, context)`. Phương thức trợ giúp vẫn phải khai báo tham số vì tham số là kênh duy nhất để mang ngữ cảnh: các phương thức của framework đòi `context` mới truy cập được metadata, nên mọi phương thức nằm trên chuỗi lời gọi phải nhận nó để chuyển tiếp, dù bản thân không dùng thông tin nào trong đó. Sách gọi đây là **ô nhiễm tham số**, kéo theo interface mong manh (mở rộng `JobContext` là có thể phải sửa mọi chữ ký) và mã khó kiểm thử vì luôn phải dựng một `JobContext` hợp lệ.",
    k: [
      "Chặng đi: `schedule()` → `runJob()` → `execute(context)` → helper → quay lại framework ở `getJobMetadata(key, context)`",
      "Helper phải nhận `context` để chuyển tiếp cho phương thức framework, dù không tự dùng thông tin nào trong đó",
      "Hệ quả được đặt tên: ô nhiễm tham số, interface mong manh, ràng buộc chặt và khó kiểm thử",
    ],
  },
  "mc-w7-2": {
    a: "Pool chỉ có một thread (`Executors.newFixedThreadPool(1)`) nên cả hai tác vụ chạy trên cùng một thread, mà giá trị `ThreadLocal` sống suốt vòng đời của thread trừ khi được gỡ tường minh; tác vụ thứ nhất đặt `currentUser` là `Alice` rồi quên dọn, nên tác vụ thứ hai gọi `currentUser.get()` thấy luôn giá trị bị rò rỉ. Chặn bằng một dòng `currentUser.remove()` đặt ở cuối tác vụ thứ nhất, tốt nhất trong khối `finally` như bản `JobScheduler` của sách làm với `jobContextHolder.remove()`. Ngoài rò rỉ bộ nhớ (đối tượng bị tham chiếu lâu hơn dự định), sách nêu thêm lỗ hổng bảo mật khi dữ liệu nhạy cảm như token xác thực hay ngữ cảnh người dùng rò giữa các request không liên quan, và hành vi sai lệch khi tác vụ chạy với ngữ cảnh cũ hoặc không chính xác.",
    k: [
      "Pool một thread tái sử dụng cùng thread; giá trị `ThreadLocal` sống theo thread nếu không gỡ",
      "Thêm `currentUser.remove()` ở cuối tác vụ thứ nhất (tốt nhất trong `finally`)",
      "Rủi ro khác: lỗ hổng bảo mật do rò dữ liệu nhạy cảm giữa các request, và hành vi sai vì ngữ cảnh cũ",
    ],
  },
  "mc-w7-3": {
    a: "Gọi `get()` trên một `ScopedValue` chưa gắn thì ném `NoSuchElementException`, nên sơ suất quên thiết lập giá trị bị phát hiện sớm; muốn an toàn thì kiểm tra `isBound()` trước, hoặc dùng `orElse` hay `orElseThrow`. `ThreadLocal` thì khác: `get()` trả về `null` bất kể giá trị được đặt tường minh là `null` hay chưa từng được đặt, dễ sinh lỗi khó phát hiện. Trong ví dụ gắn lại vai trò, scope ngoài gắn `USER_ROLE` là `Admin`, scope lồng bên trong tạm gắn lại thành `Guest`; khi scope trong kết thúc, giá trị ban đầu `Admin` tự động được khôi phục và có hiệu lực trở lại. Cũng cần nhớ binding chỉ thuộc thread hiện tại: thread tự tạo rồi `start` không kế thừa, chỉ thread con trong `StructuredTaskScope` mới kế thừa.",
    k: [
      "`ScopedValue.get()` khi chưa gắn ném `NoSuchElementException`",
      "`ThreadLocal.get()` trả về `null` dù chưa đặt hay đặt là `null`, không phân biệt được",
      "Sau khi scope lồng (`Guest`) kết thúc, giá trị `Admin` của scope ngoài tự động được khôi phục",
    ],
  },
  "mc-w8-1": {
    a: "Máy chủ ở bài đo này là bản đơn luồng blocking, nên ba request gửi liền nhau phải được xử lý tuần tự: request `/slow` ở giữa giữ thread duy nhất trong 30 giây, và request `/fast` thứ ba dù nhanh vẫn phải chờ nó xong. Trong thời gian đó máy chủ không chấp nhận kết nối mới và không xử lý request nào khác, vì vậy tổng thời gian vượt 30 giây dù hai trong ba request là nhanh. Ở bản NIO, `selector.select(100)` chỉ block tối đa 100 mili giây; nếu gọi `select()` không kèm timeout, selector có thể block vô thời hạn khi không có sự kiện I/O, và máy chủ mất khả năng xử lý kịp thời các cập nhật đang chờ do thread bất đồng bộ gửi về (những thay đổi `SelectionKey` được dồn vào queue để vòng lặp chính áp dụng).",
    k: [
      "Máy chủ đơn luồng blocking xử lý request tuần tự; request chậm 30 giây ở giữa chặn request phía sau",
      "Không có timeout, `select()` có thể block vô thời hạn khi không có sự kiện I/O",
      "Mất khả năng xử lý kịp thời các cập nhật đang chờ từ thread bất đồng bộ",
    ],
  },
  "mc-w8-2": {
    a: "`CompletableFuture` gỡ được vấn đề callback không kết hợp được với nhau: khi phải truyền kết quả của lời gọi này sang lời gọi sau, callback lồng nhau thành callback hell khó đọc, khó bảo trì, còn với `CompletableFuture` có thể xâu chuỗi các bước bất đồng bộ bằng `thenCompose(...)` theo cách có cấu trúc và composable. Cái nó còn thiếu so với reactive stream là xử lý **luồng dữ liệu**: nó chỉ hợp với phương thức trả về một giá trị duy nhất, không phải một chuỗi kết quả chảy liên tục. Nếu event handler gọi một truy vấn cơ sở dữ liệu blocking thì chính event loop thread (một I/O thread) bị block, không sự kiện đồng thời nào khác được xử lý, khả năng phản hồi và concurrency của cả máy chủ sụp đổ. Đẩy sang worker thread pool chỉ là giải pháp tình thế, lạm dụng sẽ thêm context switch và làm mất ý nghĩa của hệ thống reactive.",
    k: [
      "Gỡ callback hell: xâu chuỗi các lời gọi bất đồng bộ bằng `thenCompose` thay cho callback lồng nhau",
      "Thiếu: chỉ xử lý một kết quả đơn lẻ, không xử lý được luồng dữ liệu liên tục",
      "Handler chạy trên event loop thread; block nó thì mọi request khác đứng khựng lại",
    ],
  },
  "mc-w8-3": {
    a: "Chỉ dòng đầu tiên của stack trace, `ReactiveErrorExample.lambda$main$0(ReactiveErrorExample.java:8)`, trỏ đúng chỗ lỗi: lambda `number -> 10 / number` trong `map` gặp phần tử 0 nên ném `ArithmeticException: / by zero`. Toàn bộ phần còn lại là các lời gọi nội bộ của thư viện Reactor (`FluxMapFuseable`, `FluxArray`, `LambdaSubscriber`, `Flux.subscribe`...), không nói gì về logic của ứng dụng; vì luồng thực thi thật khác hẳn luồng đọc được trong mã, việc debug reactive khó hơn mã đồng bộ. Với khối lượng công việc CPU-bound, sách nói lập trình reactive tuy xuất sắc với I/O-bound nhưng có thể không phải lựa chọn lý tưởng, giống như virtual thread; các cách tiếp cận đa luồng truyền thống có thể trực quan và dễ quản lý hơn cho một số loại ứng dụng.",
    k: [
      "Dòng đầu tiên, trỏ tới `ReactiveErrorExample.java:8` (lambda chia trong `map`), là chỗ lỗi thật",
      "Phần còn lại là các lời gọi nội bộ của thư viện Reactor, không giúp gì cho việc debug",
      "Reactive không lý tưởng cho tác vụ CPU-bound, giống virtual thread; đa luồng truyền thống có thể hợp hơn",
    ],
  },
  "mc-w9-1": {
    a: "Hỗ trợ chính thức đến từ Spring Boot 3.2 (xây trên Spring Framework 6.1, phát hành tháng 11 năm 2023): bản này hỗ trợ chính thức Java 21 và coi nó là runtime hạng nhất, nhưng JDK cơ sở (baseline) của framework vẫn là Java 17. Khi bật `spring.threads.virtual.enabled=true`, Spring Boot tự dùng `SimpleAsyncTaskExecutor` (bean tên `applicationTaskExecutor`) và `SimpleAsyncTaskScheduler` (bean tên `taskScheduler`) thay cho cặp mặc định `ThreadPoolTaskExecutor` và `ThreadPoolTaskScheduler`. Việc tự động cấu hình `AsyncTaskExecutor` chạy trên virtual thread chỉ xảy ra khi không có bean executor tuỳ chỉnh nào được định nghĩa; nếu đã tự khai một executor riêng thì phải tự cấu hình cho nó dùng virtual thread.",
    k: [
      "Spring Boot 3.2 (Spring Framework 6.1, tháng 11 năm 2023); baseline vẫn là Java 17",
      "Bật virtual thread: `SimpleAsyncTaskExecutor` và `SimpleAsyncTaskScheduler`",
      "Cặp mặc định khi không bật: `ThreadPoolTaskExecutor` và `ThreadPoolTaskScheduler`",
      "Tự động cấu hình chỉ áp dụng khi không có bean executor tuỳ chỉnh",
    ],
  },
  "mc-w9-2": {
    a: "Quarkus chạy trên Vert.x với mô hình event loop, nơi một thao tác blocking sẽ làm event loop mất khả năng phản hồi. `@RunOnVirtualThread` gỡ vấn đề đó bằng cách chuyển riêng phương thức được chú thích ra khỏi event loop của Vert.x sang một virtual thread, nên mã blocking viết theo kiểu mệnh lệnh không còn ảnh hưởng tới event loop; đây là cách bật có chọn lọc theo từng endpoint hoặc service, không phải công tắc toàn cục như Spring Boot. Tại thời điểm sách viết, Open Liberty 24.0.0.6-beta là runtime Jakarta EE đầu tiên hỗ trợ đầy đủ Jakarta Concurrency 3.1 với virtual thread. Lưu ý `virtual = true` không phải là đảm bảo: chạy trên Java 17 thì runtime tự quay về platform thread, và hành vi còn khác nhau giữa các runtime.",
    k: [
      "`@RunOnVirtualThread` chuyển phương thức ra khỏi event loop của Vert.x sang virtual thread, để thao tác blocking không làm nghẽn event loop",
      "Bật có chọn lọc theo từng endpoint hoặc service, không phải công tắc toàn cục",
      "Open Liberty 24.0.0.6-beta là runtime đầu tiên hỗ trợ đầy đủ Jakarta Concurrency 3.1 với virtual thread",
    ],
  },
  "mc-w9-3": {
    a: "Platform thread vẫn giữ giá trị cho các tính toán CPU-bound, cho việc tương tác với phương thức native, và cho mã legacy nơi pinning trên diện rộng là không thể tránh. Reactive có lợi thế ở những kịch bản đòi hỏi các mẫu lập trình bất đồng bộ tường minh, quản lý backpressure hiệu quả, hoặc kiến trúc event-driven; còn virtual thread toả sáng ở ứng dụng throughput cao, nặng về I/O như máy chủ web, hệ thống con xử lý dữ liệu, dịch vụ mạng. Về migrate, sách khuyên bắt đầu từ những phần hoặc dịch vụ **độc lập** trong ứng dụng hiện có, triển khai dần từng bước để quan sát và điều chỉnh, và theo dõi mức sử dụng tài nguyên ngay từ những lần triển khai đầu để sớm thấy điểm nghẽn. Dù bật virtual thread rất dễ, đó không phải việc làm trong một sớm một chiều, nhất là với ứng dụng legacy.",
    k: [
      "Platform thread: tính toán CPU-bound, tương tác phương thức native, mã legacy pinning nhiều không tránh được",
      "Reactive: cần mẫu bất đồng bộ tường minh, quản lý backpressure, hoặc kiến trúc event-driven",
      "Migrate bắt đầu từ các phần hoặc dịch vụ độc lập, triển khai dần và theo dõi tài nguyên từ đầu",
    ],
  },
};
