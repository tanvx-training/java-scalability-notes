// Đáp án mẫu cho câu tự kiểm — roadmap Lập trình hệ thống (sysprog).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "sysprog/intro": {
    a: "**System call** là một thao tác đặc quyền do kernel thực hiện trong kernel space; chương trình user space dùng nó khi cần chạm tới phần cứng hay tài nguyên của hệ điều hành. Để gọi, chương trình đặt đối số và số hiệu system call vào các thanh ghi theo quy ước của kernel rồi chuyển quyền điều khiển vào kernel, trước đây bằng interrupt, ngày nay bằng `SYSENTER` và `SYSEXIT`. Lời gọi hàm thư viện thì chỉ là lời gọi hàm thông thường, chạy ngay trong user space của process; nó có thể không cần tới kernel, hoặc bọc một system call bên dưới, như `printf` là hàm thư viện C còn `write` là system call. Vì phải chuyển vào kernel nên system call tốn kém và nên dùng tiết kiệm. `strace` theo dõi system call, `ltrace` theo dõi lời gọi thư viện; man mục 2 là system call, mục 3 là thư viện C.",
    k: [
      "System call chạy trong kernel với đặc quyền; hàm thư viện chạy trong user space của process",
      "Cách gọi: đối số và số hiệu system call đặt trong thanh ghi, rồi chuyển vào kernel (interrupt hoặc `SYSENTER`)",
      "Hàm thư viện có thể bọc system call: `printf` (thư viện C) gọi `write` (system call)",
      "System call tốn kém hơn lời gọi hàm thường nên cần dùng tiết kiệm",
    ],
  },
  "sysprog/c": {
    a: "Dùng con trỏ sau khi đã `free` là **undefined behavior**: con trỏ trở thành dangling pointer, vẫn giữ nguyên địa chỉ cũ nhưng vùng nhớ đó không còn thuộc về chương trình. `free` chỉ làm cho vùng nhớ sẵn sàng để dùng lại trong các lời gọi cấp phát sau, nó không xoá dữ liệu và cũng không đổi giá trị con trỏ. Vì vậy lỗi không hiện ngay: đọc có thể vẫn ra dữ liệu cũ và chương trình trông như chạy đúng; đến khi một `malloc` khác được cấp lại đúng vùng đó thì ghi qua con trỏ cũ sẽ âm thầm làm hỏng dữ liệu của phần khác hoặc cấu trúc quản lý của bộ cấp phát, và chương trình sập ở một chỗ chẳng liên quan, hoặc dẫn tới double free. Thói quen phòng ngừa là gán con trỏ về `NULL` ngay sau khi `free`, để mọi lần dùng sai làm chương trình sập ngay tại chỗ.",
    k: [
      "Là undefined behavior: con trỏ thành dangling, trỏ vào vùng nhớ không còn sở hữu",
      "`free` chỉ trả vùng nhớ cho bộ cấp phát để dùng lại, không xoá dữ liệu và không đổi con trỏ",
      "Có thể đọc ra dữ liệu cũ hoặc ghi đè lên vùng đã cấp cho chỗ khác, nên lỗi lộ ra muộn và ở nơi khác",
      "Gán con trỏ về `NULL` sau `free` để dùng sai là sập ngay",
    ],
  },
  "sysprog/process": {
    a: "`fork` nhân bản process hiện tại nên process con có address space riêng, là bản sao của process cha; kernel dùng copy-on-write nên một page chỉ thật sự được sao chép khi có bên ghi, còn các page chỉ đọc vẫn dùng chung. Thứ thật sự dùng chung là các file đang mở: process con thừa kế mọi file descriptor của cha, và hai bên cùng trỏ tới một file description nên dùng chung offset, một bên đọc thì offset của bên kia cũng dịch theo. Signal handler, thư mục làm việc và biến môi trường được thừa kế nhưng mỗi bên có thể đổi riêng; pending signal thì không được thừa kế. **Zombie** sinh ra khi process con đã kết thúc mà process cha chưa `wait`: nó vẫn chiếm một chỗ trong bảng process của kernel để giữ PID, trạng thái và cách nó kết thúc. Cách duy nhất để dọn zombie là `wait` process con.",
    k: [
      "Bộ nhớ: process con là bản sao theo copy-on-write, ghi ở bên này không ảnh hưởng bên kia",
      "File descriptor được thừa kế và trỏ chung một file description nên dùng chung offset",
      "Zombie: process con đã kết thúc nhưng cha chưa `wait`, còn chiếm một chỗ trong bảng process",
      "Dọn zombie bằng `wait`; cha chết trước thì con được gán cho `init` và `init` sẽ wait",
    ],
  },
  "sysprog/malloc": {
    a: "Ba chiến lược đặt chỗ chính là **best fit** (chọn khoảng trống nhỏ nhất còn đủ lớn), **worst fit** (chọn khoảng trống lớn nhất) và **first fit** (chọn khoảng trống đầu tiên đủ lớn, không cần duyệt cả heap); ngoài ra có next fit, tức first fit nhưng bắt đầu tìm từ sau khối vừa chọn. Khối được chọn thường bị tách đôi: một phần trả cho chương trình, phần dư thành khoảng trống nhỏ hơn. Phân mảnh sinh ra từ chính quá trình cấp phát và giải phóng xen kẽ này. **Phân mảnh trong** là phần thừa bên trong một khối đã cấp mà cả chương trình lẫn bộ cấp phát không dùng tới, ví dụ khi trả nguyên một khối lớn mà không tách. **Phân mảnh ngoài** là khi tổng bộ nhớ trống đủ nhưng bị chia thành nhiều mảnh không liền nhau nên không có khối liên tục nào đủ cho yêu cầu; gộp các khối trống liền kề (coalescing) giúp giảm loại này.",
    k: [
      "Best fit: khoảng trống nhỏ nhất đủ lớn; worst fit: khoảng trống lớn nhất; first fit: khoảng trống đầu tiên đủ lớn",
      "Phân mảnh trong: phần thừa bên trong khối đã cấp, không ai dùng được",
      "Phân mảnh ngoài: tổng bộ nhớ trống đủ nhưng không có khối liên tục đủ lớn",
      "Nguồn gốc: cấp phát và giải phóng xen kẽ, cùng việc tách khối để lại các mảnh nhỏ",
    ],
  },
  "sysprog/signals": {
    a: "Signal có thể đến ở bất kỳ điểm nào, nên handler chạy chen ngang trong lúc chương trình chính đang dở một hàm bất kỳ. Nếu handler gọi lại chính hàm đó hoặc một hàm dùng chung trạng thái với nó thì trạng thái ấy đang dở dang, không nhất quán. Ví dụ chương trình bị ngắt giữa lúc `malloc` đang sửa cấu trúc bộ nhớ của nó; handler gọi `printf`, vốn dùng `malloc`, sẽ thao tác trên cấu trúc hỏng và gây undefined behavior; hàm dùng buffer `static` cũng bị ghi đè tương tự, còn hàm giữ mutex thì có thể bị khoá hai lần. Hàm **async-signal-safe** là hàm re-entrant: bị đóng băng ở bất kỳ điểm nào rồi được gọi lại từ đầu vẫn không hỏng. Hầu hết hàm thư viện và system call không có tính chất này, nên cách an toàn là handler chỉ đặt một cờ kiểu `volatile sig_atomic_t` rồi để vòng lặp chính xử lý.",
    k: [
      "Handler chạy chen ngang tại điểm bất kỳ, có thể giữa lúc một hàm đang sửa trạng thái dùng chung",
      "Hàm không re-entrant (`printf` dùng `malloc`, hàm có buffer `static`) gặp trạng thái dở dang: undefined behavior",
      "Async-signal-safe nghĩa là re-entrant: bị ngắt giữa chừng rồi gọi lại vẫn đúng",
      "Mẫu an toàn: handler chỉ đặt cờ `volatile sig_atomic_t`",
    ],
  },
  "sysprog/vm": {
    a: "Page fault xảy ra khi process truy cập một địa chỉ mà page tương ứng chưa có frame trong bộ nhớ, hoặc truy cập theo kiểu page đó không cho phép. Có ba loại: **minor** khi địa chỉ hợp lệ nhưng chưa có ánh xạ, hệ điều hành chỉ cần tạo page rồi đi tiếp; **major** khi page chỉ nằm trên đĩa và phải hoán đổi vào; **invalid** khi đọc hoặc ghi vào vùng không được phép, thường kết thúc bằng `SIGSEGV`. Ghi vào page chỉ đọc cũng gây page fault, và copy-on-write dựa vào đúng cơ chế đó. Về chi phí, pipe là giao diện do kernel cung cấp: mỗi lần truyền là system call `write` rồi `read`, dữ liệu được sao chép qua kernel, đổi lại kernel lo việc đồng bộ. Shared memory qua `mmap` để hai process dùng chung một frame vật lý nên không tốn sao chép, system call hay truy cập đĩa, nhưng phải tự đồng bộ, chẳng hạn bằng mutex, để tránh data race.",
    k: [
      "Page fault: truy cập địa chỉ mà page chưa có trong bộ nhớ hoặc vi phạm quyền của page",
      "Ba loại: minor (chưa ánh xạ), major (phải nạp từ đĩa), invalid (dẫn tới `SIGSEGV`)",
      "Pipe: mỗi lần truyền tốn system call và sao chép qua kernel, bù lại kernel lo đồng bộ",
      "Shared memory: không sao chép, không system call, nhưng phải tự đồng bộ để tránh data race",
    ],
  },
  "sysprog/threads": {
    a: "Các thread của một process sống trong cùng một address space nên dùng chung heap, biến toàn cục, mã chương trình và các file descriptor; tạo thread giống `fork` nhưng không có sao chép, tức không có copy-on-write. Cái riêng của mỗi thread là stack của nó, nơi chứa biến tự động, tham số và thông tin để quay về từ các lời gọi hàm, cùng trạng thái thực thi như stack pointer và thanh ghi PC; gọi `pthread_create` hai lần thì process có ba stack. Tuy vậy stack chỉ riêng theo quy ước chứ không được bảo vệ: mọi stack đều nằm trong cùng address space, nên một thread vẫn đọc ghi được biến trên stack của thread khác nếu có con trỏ tới đó. Vì heap và biến toàn cục là chung, mọi truy cập có ghi tới chúng đều phải được đồng bộ để tránh race condition.",
    k: [
      "Dùng chung: address space, heap, biến toàn cục, mã chương trình, file descriptor",
      "Riêng: stack (biến tự động, tham số, thông tin quay về) và trạng thái thực thi của từng thread",
      "Stack riêng nhưng không được cô lập: có con trỏ thì thread khác vẫn truy cập được",
    ],
  },
  "sysprog/sync": {
    a: "Vì lúc `pthread_cond_wait` trả về không có gì đảm bảo điều kiện đang đúng. Thứ nhất là **spurious wakeup**: thread đang chờ đôi khi tỉnh dậy mà không ai signal; đó là đánh đổi vì hiệu năng trên hệ nhiều CPU, kernel thà đánh thức thừa để mã chương trình tự kiểm tra lại còn hơn làm mất một signal. Thứ hai, `pthread_cond_wait` nhả mutex khi ngủ và phải giành lại mutex trước khi trả về; trong khoảng giữa lúc được đánh thức và lúc lấy lại được mutex, một thread khác có thể đã vào trước và làm điều kiện sai trở lại, nhất là khi dùng `pthread_cond_broadcast` đánh thức mọi thread. Dùng `if` thì thread đi tiếp với điều kiện sai, ví dụ lấy phần tử từ hàng đợi rỗng; dùng `while` thì nó kiểm tra lại ngay trong critical section và vào `wait` lần nữa nếu cần.",
    k: [
      "Spurious wakeup: thread có thể tỉnh dậy mà không có signal nào",
      "Giữa lúc được đánh thức và lúc giành lại mutex, thread khác có thể đã làm điều kiện sai trở lại",
      "`while` buộc kiểm tra lại điều kiện khi đang giữ mutex và chờ tiếp nếu chưa đúng; `if` thì đi tiếp với điều kiện sai",
    ],
  },
  "sysprog/deadlock": {
    a: "Bốn điều kiện Coffman là **mutual exclusion** (không hai process nào lấy được cùng một tài nguyên tại cùng một thời điểm), **hold and wait** (đã lấy được tài nguyên thì giữ khoá nó trong lúc chờ tài nguyên khác), **no pre-emption** (không gì buộc được process từ bỏ tài nguyên) và **circular wait** (tồn tại một chu trình trong đó mỗi process chờ tài nguyên do process kế tiếp giữ). Deadlock chỉ xảy ra khi cả bốn cùng thoả, nên phá một điều kiện là đủ. Dễ làm nhất trong thực tế là phá circular wait bằng một thứ tự lấy khoá thống nhất, như lời giải của Dijkstra cho bài toán triết gia: đánh số tài nguyên và luôn lấy số nhỏ trước. Mutual exclusion và no pre-emption thường đã gắn sẵn vào bản chất của tài nguyên; còn phá hold and wait bằng cách thử lấy rồi nhả ra khi không đủ lại sinh ra livelock.",
    k: [
      "Mutual exclusion, hold and wait, no pre-emption, circular wait",
      "Phải đủ cả bốn mới deadlock, phá một điều kiện là hết",
      "Thực tế dễ nhất: phá circular wait bằng thứ tự lấy khoá thống nhất",
      "Phá hold and wait kiểu thử rồi nhả dễ dẫn tới livelock",
    ],
  },
  "sysprog/sched": {
    a: "**Shortest job first** chạy công việc ngắn nhất trước nên tối thiểu hoá tổng wait time: tính trung bình cả wait time lẫn response time đều giảm, và nhiều việc ngắn hoàn thành trong một đơn vị thời gian. Cái giá là nó cần biết trước thời gian chạy (phải ước lượng burst time), và khi không có preemption các công việc dài có thể bị starvation nếu việc ngắn cứ đến liên tục. **Round robin** cho mỗi process chạy tối đa một time quantum rồi đưa trở lại ready queue, nên mọi process đều sớm được dùng CPU, đảm bảo công bằng và không ai bị bỏ đói; nó hợp với môi trường tương tác, nơi nên giảm response time và chấp nhận hy sinh một phần throughput. Phần hy sinh đó là chi phí chuyển đổi: càng nhiều process thì càng nhiều lần chuyển ngữ cảnh. Quantum càng dài thì round robin càng giống FCFS và có thể gặp convoy effect.",
    k: [
      "SJF: tối thiểu tổng wait time, việc ngắn xong sớm; cần biết trước thời gian chạy và có thể bỏ đói việc dài",
      "Round robin: mỗi process một time quantum, công bằng, response time tốt cho hệ tương tác",
      "Round robin trả giá bằng nhiều lần chuyển ngữ cảnh, tức mất một phần throughput",
      "Quantum quá dài thì round robin tiến về FCFS và gặp convoy effect",
    ],
  },
  "sysprog/net": {
    a: "Một TCP server tối thiểu gọi bốn system call theo thứ tự `socket`, `bind`, `listen`, `accept`. `socket` tạo một endpoint và trả về descriptor, lúc này chưa gắn với giao diện mạng hay port nào; `bind` gắn nó với một giao diện và port cụ thể; `listen` đặt kích thước hàng đợi cho các kết nối đến chưa được nhận; `accept` chờ (mặc định sẽ block) rồi trả về một file descriptor **mới** dành riêng cho một client, còn socket thụ động ban đầu vẫn mở để nhận kết nối kế tiếp. Với `select`, mỗi lần gọi nó phải duyệt tuyến tính qua từng descriptor trong tập, ghi đè lên chính các tập đầu vào, rồi bên gọi lại phải lặp qua tất cả để tìm cái sẵn sàng; rất kém khi có nhiều descriptor. `epoll` của Linux đăng ký descriptor một lần bằng `epoll_ctl`, và `epoll_wait` cho biết chính xác descriptor nào đã sẵn sàng kèm dữ liệu đã gắn với nó.",
    k: [
      "Thứ tự: `socket`, `bind`, `listen`, `accept`",
      "`accept` trả về file descriptor mới cho từng client, socket thụ động vẫn dùng để nhận kết nối",
      "`select` duyệt tuyến tính toàn bộ tập descriptor mỗi lần gọi và ghi đè tập đầu vào",
      "`epoll` đăng ký một lần rồi chỉ trả về đúng các descriptor đã sẵn sàng",
    ],
  },
  "sysprog/fs": {
    a: "Inode là cấu trúc đại diện cho một tệp hoặc thư mục: nó chứa metadata gồm kiểu tệp, kích thước, chủ sở hữu, nhóm, quyền, các mốc thời gian truy cập và sửa đổi, bộ đếm hard link, cùng các con trỏ trực tiếp và gián tiếp tới những disk block chứa nội dung. Inode **không** chứa tên tệp; tên nằm trong thư mục, vốn là ánh xạ từ tên sang số inode. **Hard link** là thêm một mục thư mục trỏ tới cùng số inode, nên hai tên là cùng một tệp; nó làm tăng bộ đếm tham chiếu của inode, dữ liệu chỉ bị thu hồi khi bộ đếm về 0, chỉ tạo được trong cùng một hệ thống tệp và không được trỏ tới thư mục. **Symbolic link** là một tệp riêng có inode riêng, nội dung là đường dẫn tới đích: nó trỏ được tới thư mục, sang hệ thống tệp khác, cả tới tệp chưa tồn tại, không được tính vào bộ đếm, và chậm hơn vì phải phân giải thêm một đường dẫn.",
    k: [
      "Inode chứa metadata (kiểu, kích thước, chủ sở hữu, quyền, thời gian, số hard link) và con trỏ tới disk block",
      "Inode không chứa tên tệp; thư mục ánh xạ tên sang số inode",
      "Hard link: thêm một tên cho cùng inode, tăng bộ đếm tham chiếu, chỉ trong cùng hệ thống tệp",
      "Symbolic link: tệp riêng chứa đường dẫn, có thể trỏ tới thư mục, hệ thống tệp khác hoặc đích không tồn tại",
    ],
  },
  "sysprog/security": {
    a: "Buffer cục bộ như `char buf[32]` nằm trên stack, gần dữ liệu điều khiển của lời gọi hàm, trong đó có **địa chỉ trả về**. Các hàm như `strcpy` không kiểm tra giới hạn, nên khi đầu vào dài hơn buffer, phần dư tiếp tục được ghi đè lên vùng nhớ kế bên và tới cả địa chỉ trả về. Đầu vào bất kỳ thường chỉ làm chương trình sập với segmentation fault; kẻ tấn công thì chọn từng byte để thay địa chỉ trả về bằng địa chỉ của mã độc, thường là chính đoạn mã máy gài trong chuỗi, ví dụ lời gọi `execve` mở `/bin/sh`. Khi hàm trả về, CPU nhảy tới đó và chạy mã với quyền của chương trình; nếu chương trình thuộc root thì thành root shell. Phòng chống gồm dùng `strncpy` có giới hạn, stack canary phát hiện ghi đè trước khi hàm trả về, ASLR làm địa chỉ khó đoán, và Write xor Execute không cho thực thi vùng dữ liệu.",
    k: [
      "Ghi quá giới hạn buffer trên stack (ví dụ `strcpy` không kiểm tra độ dài) đè lên địa chỉ trả về",
      "Địa chỉ trả về bị thay bằng địa chỉ mã của kẻ tấn công; khi hàm trả về, CPU nhảy tới đó",
      "Mã chạy với quyền của chương trình bị tấn công, ví dụ mở một shell",
      "Phòng chống: hàm có giới hạn độ dài, stack canary, ASLR, Write xor Execute (DEP)",
    ],
  },
  "sysprog/review": {
    a: "Không có một đáp án chung; câu này đạt khi chỉ ra được cụ thể chương nào còn phải mở sách. Cách làm là tự trả lời từng nhóm câu hỏi của phần ôn tập mà không nhìn tài liệu: C (bộ nhớ và chuỗi, in ấn, phân tích đầu vào), process, bộ nhớ, thread và đồng bộ hoá, deadlock, IPC, hệ thống tệp, mạng, bảo mật, signal. Một chương được coi là đã nắm khi nói được cả cơ chế lẫn lý do, ví dụ zombie là gì và tránh thế nào, vì sao kiểm tra điều kiện bằng `while` khi chờ condition variable, bốn điều kiện Coffman, khác biệt giữa hard link và symbolic link. Chương nào chỉ nhớ được định nghĩa, hoặc phải mở sách mới viết ra được đoạn code hay thứ tự lời gọi, thì ghi tên chương đó lại và đưa vào lượt ôn kế tiếp.",
    k: [
      "Nêu đích danh chương còn yếu sau khi tự trả lời từng nhóm câu hỏi mà không mở sách",
      "Phạm vi ôn tập: C, process, bộ nhớ, thread và đồng bộ hoá, deadlock, IPC, hệ thống tệp, mạng, bảo mật, signal",
      "Tiêu chí nắm chắc: giải thích được cơ chế và lý do, không chỉ đọc lại định nghĩa",
    ],
  },
  "sysprog/postmortem": {
    a: "Về đồng thời có bốn sự cố. **Dirty COW**: nhiều thread cùng tranh truy cập một ánh xạ bộ nhớ chỉ đọc, và nhờ race trong kernel mà ghi được vào page lẽ ra không ghi được, từ đó leo lên quyền root. **Mars Pathfinder**: thread ưu tiên thấp đang giữ mutex của bus thì bị thread ưu tiên trung bình chiếm quyền, thread ưu tiên cao chờ mãi và rover phải tự khởi động lại. **Mất điện Đông Bắc 2003**: một race condition làm hỏng luôn cả hệ thống dự phòng và ghi log. **AppNexus**: hai thread cùng xoá một đối tượng nên nó bị đưa vào danh sách giải phóng hai lần, thành double free. Về bộ nhớ có **Heartbleed**: server tin vào độ dài do bên gửi khai mà không kiểm tra giới hạn buffer nên trả về cả vùng nhớ kế bên, làm lộ mật khẩu. Điểm chung là một giả định ngầm, rằng không ai chạy xen vào hoặc độ dài luôn đúng, đã không được kiểm tra.",
    k: [
      "Dirty COW: race giữa nhiều thread trong kernel cho phép ghi vào page chỉ đọc, dẫn tới quyền root",
      "Mars Pathfinder: thread ưu tiên thấp giữ mutex bị chiếm quyền, thread ưu tiên cao bị chặn, hệ thống tự khởi động lại",
      "AppNexus: hai thread cùng xoá một đối tượng gây double free; mất điện 2003 bắt nguồn từ một race condition",
      "Heartbleed: không kiểm tra giới hạn buffer, tin vào độ dài do bên gửi khai",
    ],
  },
  "sysprog/advanced": {
    a: "Chương nâng cao có hai hướng, và câu trả lời đạt khi chọn một hướng rồi chỉ ra nó dựa trên chương nào đã học. Hướng thứ nhất là nhân Linux: phân biệt monolithic kernel (kernel và toàn bộ dịch vụ gộp thành một chương trình) với micro-kernel (phần lõi tối thiểu, các dịch vụ khác là chương trình riêng tương tác qua IPC), và xem một system call được phục vụ bên trong bằng các kernel call như `kmalloc`, nơi cờ như `GFP_ATOMIC` cho biết lời gọi không được ngủ nên dùng được trong interrupt handler; hướng này nối với phần system call, ngắt, bộ cấp phát bộ nhớ và IPC. Hướng thứ hai là container: một môi trường gọn nhẹ dùng chung kernel với host nhưng tự cô lập, so với máy ảo giống như thread so với process; nó nối với chương process, bộ nhớ ảo và bảo mật, và dẫn tiếp sang Linux namespace mà sách mới chỉ có tiêu đề.",
    k: [
      "Hai chủ đề của chương: bên trong nhân Linux (loại kernel, kernel call) và containerization",
      "Kernel nối với các chương về system call, ngắt, bộ cấp phát bộ nhớ và IPC",
      "Container dùng chung kernel với host, giống thread so với process; nối với process, bộ nhớ ảo, bảo mật",
    ],
  },
};
