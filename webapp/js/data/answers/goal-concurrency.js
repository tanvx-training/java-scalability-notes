// Đáp án mẫu cho câu tự kiểm — roadmap Java Concurrency (concurrency).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "concurrency/why": {
    a: "**Race condition** là lỗi về tính đúng: kết quả của một phép tính phụ thuộc vào timing hay thứ tự xen kẽ của các thread, điển hình là check-then-act hoặc đọc-sửa-ghi như Lost Update, khi hai thread cùng đọc `balance`, cùng cộng rồi ghi đè lên nhau. **Data race** là khái niệm ở mức truy cập bộ nhớ: một biến được nhiều thread truy cập, ít nhất một thread ghi, mà các truy cập đó không được sắp thứ tự bởi happens-before (không khoá, không `volatile`); khi đó Java Memory Model không đảm bảo thread đọc thấy giá trị nào. Hai thứ không trùng nhau: có thể hết data race mà vẫn còn race condition, ví dụ từng phương thức đều `synchronized` nhưng chuỗi kiểm tra rồi hành động không nằm trong cùng một lần giữ khoá.",
    k: [
      "Race condition: tính đúng phụ thuộc vào timing hoặc thứ tự xen kẽ của các thread (check-then-act, đọc-sửa-ghi)",
      "Data race: nhiều thread truy cập một biến, có ít nhất một phép ghi, không được sắp thứ tự bởi happens-before",
      "Hai khái niệm không trùng nhau: đồng bộ từng truy cập vẫn có thể còn race condition ở thao tác ghép",
    ],
  },
  "concurrency/monitor": {
    a: "Trên JDK 25, khoá đi từ không khoá sang khoá nhanh rồi phình thành monitor. Khi không tranh chấp, **lightweight locking** chỉ lật hai bit khoá trong mark word từ `01` sang `00` bằng một CAS và ghi object vào lock-stack tám ô của thread; vào và ra tốn hai lệnh `lock cmpxchg`, khoảng 28 ns, không system call, không cấp phát. Khi thread khác tranh khoá, nó thử CAS lại vài lần rồi khoá **phình** thành `ObjectMonitor` (bit `10`), một struct C++ ngoài heap có entry list và wait set; `wait()` hay lock-stack đầy cũng gây phình. Từ đây thread thua phải spin thích ứng rồi park, nên chi phí thêm là xếp hàng, đánh thức và chuyển ngữ cảnh, cỡ micro giây. Monitor không xẹp ngay khi hết tranh chấp mà chờ thread nền thu hồi, nhưng monitor không tranh chấp vẫn chỉ tốn một CAS.",
    k: [
      "Không tranh chấp: một CAS lật hai bit khoá trong mark word và ghi object vào lock-stack, khoảng 28 ns cho cả vào lẫn ra",
      "Có tranh chấp (hoặc `wait()`, lock-stack đầy): khoá phình thành `ObjectMonitor` có entry list và wait set",
      "Thread thua spin thích ứng rồi park: chi phí thêm là xếp hàng, đánh thức, chuyển ngữ cảnh",
      "Monitor chỉ xẹp khi thread nền thu hồi, không xẹp ngay khi hết tranh chấp",
    ],
  },
  "concurrency/annot": {
    a: "`@GuardedBy(lock)` ghi ngay tại field hoặc method rằng nó chỉ được truy cập khi đang giữ đúng một lock cụ thể: `this` là intrinsic lock của object chứa nó, tên field là lock gắn với object mà field đó tham chiếu, ngoài ra còn các dạng `ClassName.fieldName`, `methodName()` và `ClassName.class`. Comment thường hay chỉ nói chung chung rằng class thread-safe mà bỏ sót đúng hai điều người bảo trì cần: state variable nào cần lock, và lock nào bảo vệ nó. Thiếu thông tin đó, người sửa sau dễ thêm state variable mới không được lock bảo vệ đầy đủ, hoặc thêm method đụng vào state cũ mà không lấy đúng lock. Đây là tài liệu cho người bảo trì chứ không thuộc tài liệu công khai của class, và vì có cấu trúc nên công cụ phân tích tĩnh cũng kiểm được.",
    k: [
      "Field hay method chỉ được truy cập khi đang giữ một lock cụ thể, và chỉ rõ đó là lock nào",
      "Ngăn hai lỗi khi sửa code: thêm state không được lock bảo vệ, thêm method không lấy đúng lock",
      "Dành cho người bảo trì và công cụ phân tích tĩnh, không thuộc tài liệu công khai của class",
    ],
  },
  "concurrency/juc": {
    a: "`AbstractQueuedSynchronizer` (AQS) là khung dựng sẵn cho các khoá và bộ đồng bộ của `java.util.concurrent`, gồm một `int state` và một hàng đợi các thread đang chờ. AQS làm phần chung: xếp hàng thread, park, unpark, xử lý ngắt và timeout. Lớp con chỉ định nghĩa phần riêng, tức câu hỏi có được đi qua hay không, bằng cách đọc và CAS `state` trong `tryAcquire`, `tryRelease`. `ReentrantLock` coi `state` là số lần khoá lồng, `Semaphore` coi là số giấy phép còn lại, `CountDownLatch` coi là số đếm ngược. Vì cùng một nền, thread dump của các khoá này trông giống nhau: `WAITING (parking)` kèm tên lớp có đuôi `$Sync`, và chúng hỏng theo cùng một kiểu là hàng đợi thread park dài.",
    k: [
      "AQS là khung cho khoá và bộ đồng bộ: một `int state` cộng một hàng đợi thread chờ",
      "AQS lo xếp hàng, park/unpark, ngắt, timeout; lớp con chỉ định nghĩa điều kiện đi qua bằng CAS trên `state`",
      "Xây trên AQS: `ReentrantLock` (số lần khoá lồng), `Semaphore` (số giấy phép), `CountDownLatch` (số đếm ngược)",
    ],
  },
  "concurrency/forkjoin": {
    a: "Mỗi worker thread của `ForkJoinPool` giữ một hàng đợi liên kết đôi chứa các task được gán cho nó; xong một task thì nó lấy task kế từ đầu hàng đợi của chính mình. Khi hàng đợi rỗng, thay vì nhàn rỗi nó chọn ngẫu nhiên hàng đợi của một thread khác và **steal** một task từ đuôi; nhờ vậy việc được cân lại giữa các worker, và chia thành nhiều task nhỏ thì cân bằng tốt hơn vài task lớn. Cái bẫy là mọi parallel stream đều chạy trên ForkJoinPool mặc định dùng chung, có số thread tính theo số bộ xử lý; cấu hình `java.util.concurrent.ForkJoinPool.common.parallelism` là toàn cục, không đặt được cho riêng một stream. Một stream chạy việc chậm hoặc chặn I/O sẽ chiếm các worker đó, khiến mọi parallel stream khác trong ứng dụng phải xếp hàng phía sau.",
    k: [
      "Mỗi worker có hàng đợi riêng và lấy việc của mình từ đầu hàng đợi",
      "Worker hết việc chọn ngẫu nhiên hàng đợi của worker khác và lấy task từ đuôi",
      "Mọi parallel stream dùng chung ForkJoinPool mặc định, cỡ theo số bộ xử lý, chỉ cấu hình được toàn cục",
      "Một stream chậm hoặc chặn I/O chiếm worker, làm các parallel stream khác phải chờ",
    ],
  },
  "concurrency/vtinside": {
    a: "Khi virtual thread gọi một thao tác chặn mà JDK biết cách xử lý, như đọc socket, `Thread.sleep`, `LockSupport.park`, chờ `Lock` hay từ JDK 24 là `synchronized`, nó **unmount**: các frame trên stack được chép thành một object stack chunk nằm trên heap. Carrier thread, vốn là một platform thread của một `ForkJoinPool` riêng với số lượng mặc định bằng số CPU, được rảnh tay và chạy ngay virtual thread khác. Khi I/O xong, virtual thread được xếp lại vào hàng, **mount** lên một carrier bất kỳ, không nhất thiết là carrier cũ, rồi chạy tiếp. Ngoại lệ là các thao tác chặn mà JDK không viết lại, như lời gọi native hay file I/O chặn: virtual thread không unmount được và ghim luôn carrier đứng chờ cùng nó.",
    k: [
      "Các frame của stack được chép thành object stack chunk trên heap (unmount)",
      "Carrier là platform thread của một ForkJoinPool riêng, rảnh ra và chạy virtual thread khác",
      "I/O xong thì virtual thread được xếp hàng lại và mount lên một carrier bất kỳ",
      "Chặn ở chỗ JDK không hỗ trợ (native, file I/O) thì không unmount được, ghim carrier",
    ],
  },
  "concurrency/vtframework": {
    a: "Bật `spring.threads.virtual.enabled=true` chỉ xoá trần số thread xử lý request, từ pool 200 thread của Tomcat thành một virtual thread cho mỗi request; nó không thêm kết nối nào và không làm database trả lời nhanh hơn. Pool kết nối vẫn giữ nguyên trần thông lượng: 10 kết nối, mỗi lần giữ 20 ms thì tối đa 10 / 0,02 s = 500 rps, bất kể mô hình thread. Khi tải vượt mức đó, hàng đợi vốn nằm ở pool thread dời sang chỗ chờ lấy kết nối; vì không còn gì chặn request ở cửa vào, rất nhiều virtual thread cùng chờ rồi hết hạn chờ pool, biến chậm dần thành lỗi nhanh. Cách xử lý là định cỡ lại pool kết nối và đặt giới hạn đồng thời có chủ đích bằng `Semaphore` hay `setConcurrencyLimit`, không phải bọc virtual thread vào một thread pool.",
    k: [
      "Virtual thread chỉ bỏ giới hạn số thread, không tăng số kết nối và không làm DB nhanh hơn",
      "Thông lượng tối đa vẫn là số kết nối chia cho thời gian giữ kết nối (10 kết nối, 20 ms: 500 rps)",
      "Hàng đợi dời từ thread pool sang chỗ chờ lấy kết nối; quá tải thành lỗi hết hạn chờ pool",
      "Đặt lại giới hạn bằng `Semaphore` hoặc `setConcurrencyLimit`, không pool virtual thread",
    ],
  },
  "concurrency/drill": {
    a: "Câu trả lời đạt khi với từng bài nói được ba thứ: trạng thái chia sẻ là gì, thao tác nào không nguyên tử hoặc không được nhìn thấy, và cơ chế sửa kèm lý do nó đủ. Với bài `Counter`, `count++` là đọc, cộng, ghi nên hai thread ghi đè lên nhau, tổng nhỏ hơn 2 triệu và mỗi lần chạy ra một số khác; sửa bằng `synchronized`, `AtomicInteger` hoặc `LongAdder`, trong đó `LongAdder` thắng khi tranh chấp cao. Với bài cờ `stop`, lỗi là visibility: thread lặp `while(!stop)` có thể không bao giờ thấy giá trị mới, sửa bằng `volatile`. Phải giải thích được vì sao `volatile` đủ cho cờ dừng nhưng không đủ cho bộ đếm: nó cho visibility chứ không cho atomicity. Mỗi cách sửa nên chỉ ra được quan hệ happens-before mà nó tạo ra.",
    k: [
      "Mỗi bài nêu được: trạng thái chia sẻ, thao tác bị xen kẽ hoặc không được nhìn thấy, cơ chế sửa và lý do",
      "`count++` mất cập nhật vì là đọc-cộng-ghi; sửa bằng `synchronized`, `AtomicInteger` hoặc `LongAdder`",
      "Cờ dừng không `volatile` là lỗi visibility; `volatile` cho visibility chứ không cho atomicity",
    ],
  },
  "concurrency/fsorder": {
    a: "Chặn bán vượt bằng **optimistic locking** trên dòng `inventory`: `Inventory.reserve` đọc `available`, thiếu hàng thì ném `SoldOutException`, đủ thì trừ rồi `save()`; nhờ `@Version`, JPA thêm `WHERE version = ?` vào UPDATE nên trong các transaction cùng đọc một version chỉ một bên ghi được. Bên thua nhận `ObjectOptimisticLockingFailureException`, rollback và retry tối đa 3 lần, hết lượt thì trả 409 `sold-out`; `CHECK (available >= 0)` và unique index một đơn mỗi user là lưới an toàn cuối ở DB. Chứng minh bằng test đồng thời qua HTTP trên app thật: mọi request chờ chung một `CountDownLatch` rồi bắn cùng lúc, sau đó khẳng định số 201 đúng bằng tồn kho (500), số còn lại nhận 409, tồn kho về 0 và số đơn CREATED bằng 500; test phải xanh 10 lần liên tiếp và xanh cả khi tắt `CHECK`.",
    k: [
      "Optimistic locking: `@Version` trên `inventory`, UPDATE kèm `WHERE version = ?`, bên thua rollback và retry có giới hạn",
      "Lưới an toàn ở DB: `CHECK (available >= 0)` và unique index một đơn mỗi user",
      "Test đồng thời bắn cùng lúc bằng `CountDownLatch`, khẳng định số đơn thành công bằng tồn kho, còn lại 409, tồn kho 0",
      "Lặp test nhiều lần liên tiếp và chạy lại khi tắt `CHECK` để chứng minh lớp ứng dụng tự giữ bất biến",
    ],
  },
};
