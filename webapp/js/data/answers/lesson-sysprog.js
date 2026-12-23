// Đáp án mẫu cho câu tự kiểm — track Lập trình hệ thống (UIUC CS 241) (sysprog).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "sp-w1-1": {
    a: "Chi phí nằm ở số lần gọi chứ không phải số byte: `write` là **system call**, mỗi lần gọi chương trình phải chuyển sang kernel để kernel thực hiện một thao tác đặc quyền rồi quay lại, và sách nhấn mạnh system call rất tốn kém về thời gian lẫn chu kỳ CPU. Gọi 1000 lần với 1 byte là trả cái giá cố định ấy 1000 lần, còn gọi 1 lần với 1000 byte chỉ trả một lần, trong khi phần sao chép dữ liệu thì như nhau. Đó cũng là lý do `printf`, vốn chỉ là hàm thư viện C chạy trong user space, gom dữ liệu vào bộ đệm và chỉ gọi `write` bên dưới khi bộ đệm đầy hoặc gặp ký tự xuống dòng.",
    k: [
      "`write` là system call: mỗi lần gọi đều phải vào kernel, chi phí cố định cao",
      "1000 lần gọi trả chi phí đó 1000 lần, 1 lần gọi chỉ trả một lần dù cùng số byte",
      "`printf` là hàm thư viện có bộ đệm, gom dữ liệu rồi mới gọi `write` để giảm số system call",
    ],
  },
  "sp-w1-2": {
    a: "Hai loại lỗi phát sinh ở hai giai đoạn khác nhau. Ở bước liên kết tĩnh, trình liên kết phải phân giải mọi tham chiếu hàm và biến giữa các object file và thư viện tĩnh ngay lúc build, nên tên nào không tìm thấy định nghĩa sẽ bị báo \"undefined reference\" tại chỗ. Với hàm thuộc thư viện động, trình liên kết chỉ nhận ra hàm đó sẽ được liên kết động và để lại trong file thực thi một section báo cho hệ điều hành rằng hàm cần được cấp địa chỉ ngay trước khi chạy; mã của thư viện không được đóng gói vào chương trình. Việc điền địa chỉ thật chỉ diễn ra khi hệ điều hành nạp chương trình và tìm các thư viện nó cần, nên nếu máy chạy thiếu file `.so` thì lỗi lộ ra lúc chạy chứ không phải lúc `gcc` chạy xong.",
    k: [
      "Liên kết tĩnh phân giải mọi tham chiếu ngay lúc build nên thiếu định nghĩa là báo lỗi liền",
      "Hàm thư viện động chỉ được ghi chú lại trong file thực thi, mã không được đóng gói kèm",
      "Địa chỉ hàm động được điền khi hệ điều hành nạp chương trình, thiếu `.so` thì hỏng lúc chạy",
    ],
  },
  "sp-w1-3": {
    a: "Hai lỗi thuộc hai loại khác nhau nên bị phát hiện ở hai thời điểm khác nhau. Invalid write là một **hành động**: Memcheck kiểm tra từng lần truy cập bộ nhớ khi chương trình chạy, và `x[10] = 0` ghi 4 byte (một `int`) vào địa chỉ nằm ngay sau khối 40 byte đã `malloc` (chỉ số hợp lệ là 0 đến 9), nên nó chỉ đúng được lệnh vi phạm kèm stack trace. Memory leak là một **trạng thái**: không có lệnh nào \"làm rò\" cả, chỉ là khi `dummy_function` kết thúc, con trỏ `x` biến mất mà khối nhớ chưa từng được `free`. Valgrind chỉ kết luận được điều đó khi chương trình thoát, lúc tổng kết heap thấy 1 lần cấp phát, 0 lần giải phóng và 40 byte \"definitely lost\". Cả hai lỗi đều không làm chương trình crash, nên phải chủ động chạy Valgrind mới thấy.",
    k: [
      "Invalid write bị bắt ngay tại lệnh ghi vì Memcheck kiểm tra từng lần truy cập bộ nhớ",
      "`x[10]` nằm ngay sau khối 40 byte (10 `int`); size 4 là kích thước một `int`",
      "Leak là trạng thái: khối chưa `free` bị mất con trỏ khi hàm kết thúc, chỉ tổng kết được lúc chương trình thoát",
      "Chương trình vẫn chạy không crash; Valgrind bắt các vi phạm chưa gây sập",
    ],
  },
  "sp-w1-4": {
    a: "Công thức sai vì C tính toàn bộ biểu thức bằng **phép chia số nguyên**. `31415 / 1000` là chia hai số nguyên nên cho 31 chứ không phải 31.415, phần thập phân bị cắt bỏ; sau đó `31 * deg / 180` vẫn là phép tính nguyên, bị cắt thêm lần nữa rồi mới đổi sang `double` khi trả về, nên kết quả in ra toàn số tròn như 60.000000, 61.000000. Ngoài ra hằng số cũng sai bậc: muốn có π thì phải là 31415 chia 10000 (3.1415), còn chia 1000 thì dù dùng số thực cũng ra 31.415. Cách sửa là dùng hằng số thực, ví dụ `31415.0 / 10000.0`, để cả biểu thức được tính bằng số thực; trong gdb có thể kiểm chứng bằng cách `print` từng biểu thức con.",
    k: [
      "`31415 / 1000` là chia số nguyên, cho 31, mất phần thập phân",
      "Cả biểu thức tính bằng số nguyên rồi mới đổi sang `double`, nên kết quả luôn tròn",
      "Hằng số còn sai bậc: π phải là `31415.0 / 10000.0`, không phải chia 1000",
    ],
  },
  "sp-w2-1": {
    a: "Kết quả đúng là 100, nhưng không phải vì `min` hoạt động đúng. Với `#define min(a,b) a < b ? a : b`, bộ tiền xử lý chỉ thay thế văn bản nên `10 + min(99, 100)` thành `10 + 99 < 100 ? 99 : 100`. Phép `+` có độ ưu tiên cao hơn `<`, còn `?:` thấp hơn cả hai, nên trình biên dịch hiểu là `(10 + 99) < 100 ? 99 : 100`, tức `109 < 100` sai và biểu thức nhận nhánh sau là 100. Giá trị mong đợi nếu `min` là hàm thật là 10 + 99 = 109; con số 100 chỉ là nhánh sai của toán tử ba ngôi, còn số 10 đã bị nuốt vào điều kiện so sánh. Cách phòng là bọc ngoặc từng tham số lẫn toàn bộ thân macro, và luôn nhớ macro là phép thay thế văn bản chứ không phải hàm.",
    k: [
      "Khai triển: `10 + 99 < 100 ? 99 : 100`, được hiểu là `(10 + 99) < 100 ? 99 : 100`",
      "Kết quả là 100, trong khi giá trị mong đợi của phép tính là 109",
      "Nguyên nhân: macro là thay thế văn bản, `+` ưu tiên hơn `<` và `?:` nên số 10 lọt vào điều kiện",
    ],
  },
  "sp-w2-2": {
    a: "Không: mảng độ dài không `char c_str[0]` không chiếm byte nào, nó chỉ đánh dấu vị trí ngay sau phần tử cuối của struct, nên `sizeof(string)` chỉ tính trường `int length` (4 byte trên máy trong ví dụ). Muốn chứa chuỗi \"person\" phải tự xin thêm chỗ: `malloc(sizeof(string) + length + 1)` với `length` là 6, tức 4 + 6 + 1 = 11 byte, trong đó 1 byte dành cho ký tự NUL kết thúc chuỗi. Vì struct là vùng nhớ liên tục, phần dư ngay sau struct được dùng qua `person->c_str` như một mảng ký tự bình thường. Lợi ích là chỉ cần một lần cấp phát cho cả độ dài lẫn nội dung chuỗi, thay vì hai lần `malloc`.",
    k: [
      "`sizeof` struct không tính `c_str`: mảng độ dài không chiếm 0 byte",
      "Cần `malloc(sizeof(string) + 6 + 1)`, tức 4 + 6 + 1 = 11 byte",
      "Byte cộng thêm 1 là cho ký tự NUL kết thúc chuỗi",
      "Phần nhớ dư liền sau struct được truy cập qua `c_str`, chỉ tốn một lần cấp phát",
    ],
  },
  "sp-w2-3": {
    a: "Đáp án lần lượt là 4, 56, -12, -16, 0, -16 và 72 byte (coi `short_` trỏ tới kiểu 2 byte như chú thích của đề). Sai câu 1–3 là chưa thuộc quy tắc gốc: con trỏ dịch đi bằng số được cộng nhân với `sizeof` kiểu được trỏ tới (1×4, 7×8, -6×2). Sai câu 4 là quên rằng `sizeof(long)` chỉ là số 8 và vẫn bị nhân tiếp với kích thước phần tử (8×2 = 16). Sai câu 5–6 là nhầm thứ tự tính hoặc nhầm `sizeof` của con trỏ: câu 5 lùi 8 phần tử rồi tiến `sizeof(int_)` là 8 phần tử (kích thước một con trỏ, không phải một `int`) nên về 0; câu 6 phép chia làm trước (8/4 = 2) rồi mới lùi 2 phần tử `long`, tức 16 byte. Sai câu 7 là chưa thấy ép kiểu làm đổi đơn vị: `int_ptr + 8` dịch 8×8 = 64 byte vì mỗi phần tử là một con trỏ, sau khi ép sang `char*` thì cộng 8 chỉ thêm đúng 8 byte, tổng 72.",
    k: [
      "Đáp án: 4, 56, -12, -16, 0, -16, 72",
      "Số cộng vào con trỏ luôn được nhân với `sizeof` kiểu được trỏ tới",
      "`sizeof(...)` trong biểu thức chỉ là một số và vẫn bị nhân; `sizeof` của một con trỏ là 8",
      "Ép sang `char*` đổi đơn vị về 1 byte: câu 7 là 8×8 + 8 = 72",
    ],
  },
  "sp-w2-4": {
    a: "Kết quả vẫn là 4 token: `strtok`, `is`, `tricky` và `!!`, y như khi chỉ có một dấu phẩy. `strtok` coi một dãy ký tự phân cách liền nhau như một dấu phân cách duy nhất: khi tìm token kế tiếp nó bỏ qua mọi dấu phân cách đứng đầu, nên không bao giờ trả về token rỗng cho đoạn `,,,`. Đây chính là chỗ \"khó nhằn\" mà sách gợi ý: nếu dữ liệu có trường rỗng (kiểu CSV) thì các trường đó biến mất âm thầm và không còn biết vị trí cột. Cần nhớ thêm rằng `strtok` sửa trực tiếp chuỗi đầu vào bằng cách chèn byte NUL vào chỗ dấu phân cách và giữ trạng thái ẩn giữa các lần gọi `strtok(NULL, ...)`, nên ví dụ phải làm việc trên bản sao do `strdup` tạo ra.",
    k: [
      "4 token: strtok, is, tricky, !! và không có token rỗng nào",
      "Các dấu phân cách liền nhau được gộp làm một; `strtok` bỏ qua dấu phân cách đứng đầu",
      "Hệ quả: trường rỗng trong dữ liệu bị mất âm thầm",
      "`strtok` ghi byte NUL vào chuỗi gốc và giữ trạng thái ẩn giữa các lần gọi",
    ],
  },
  "sp-w2-5": {
    a: "`printf` chỉ chạy đúng một lần, không phải 5 lần. Dấu `;` đứng ngay sau `for(...)` là một câu lệnh rỗng và chính nó trở thành thân vòng lặp, nên vòng `for` quay đủ 5 lần mà không làm gì; `printf` phía sau là câu lệnh độc lập, được thực thi một lần sau khi vòng lặp kết thúc (đúng như chuỗi \"Printed once\" trong ví dụ). Lỗi này nguy hiểm vì hoàn toàn hợp lệ về cú pháp: C dùng `;` để phân tách câu lệnh nên trình biên dịch không báo gì, chương trình chạy bình thường nhưng sai logic. Biến thể `while(x < 10); x++;` còn tệ hơn vì `x` không bao giờ được tăng bên trong vòng lặp. Thói quen luôn dùng dấu ngoặc nhọn cho thân vòng lặp giúp tránh lỗi này.",
    k: [
      "`printf` chạy đúng 1 lần, sau khi vòng lặp kết thúc",
      "Dấu `;` là câu lệnh rỗng và trở thành thân của vòng `for`",
      "Cú pháp hợp lệ nên trình biên dịch không báo lỗi; nên luôn dùng ngoặc nhọn",
    ],
  },
  "sp-w3-1": {
    a: "Bản an toàn gán kết quả vào một con trỏ tạm rồi mới kiểm tra: `void *tmp = realloc(array, 3 * sizeof(int));`, nếu `tmp == NULL` thì giữ nguyên `array` và xử lý lỗi, ngược lại mới gán `array = tmp` rồi dùng phần tử mới. Khi `realloc` trả về `NULL`, khối nhớ gốc **không bị giải phóng**, con trỏ cũ vẫn hợp lệ và dữ liệu vẫn còn. Vì thế viết `array = realloc(array, ...)` là mong manh: lúc thất bại `array` bị ghi đè bằng `NULL`, địa chỉ khối cũ mất hẳn nên rò rỉ bộ nhớ, và lệnh ghi tiếp theo như `array[2] = 30` sẽ ghi qua con trỏ `NULL`. Cũng cần nhớ `realloc` có thể trả về một địa chỉ mới, nên sau khi thành công phải dùng con trỏ mới chứ không dùng tiếp con trỏ cũ.",
    k: [
      "Gán kết quả `realloc` vào con trỏ tạm, chỉ gán lại con trỏ gốc khi khác `NULL`",
      "`realloc` thất bại thì khối gốc vẫn còn nguyên, chưa bị giải phóng",
      "Gán thẳng `array = realloc(array, ...)` làm mất địa chỉ khối cũ khi lỗi, gây rò rỉ bộ nhớ",
      "`realloc` có thể trả về địa chỉ mới khác địa chỉ cũ",
    ],
  },
  "sp-w3-2": {
    a: "Trong ví dụ, **first-fit** chọn khoảng trống 16KiB vì đó là khoảng đầu tiên đủ lớn gặp được; nó tách khoảng này thành phần 2KiB được cấp và phần 14KiB còn trống, và không cần duyệt hết heap. **Best-fit** chọn khoảng trống 2KiB ở cuối vì đó là khoảng nhỏ nhất còn đủ chỗ, ở đây vừa khít hoàn toàn. Worst-fit thì chọn khoảng lớn nhất là 30KiB. Hai chiến lược không phải lúc nào cũng chọn khác nhau: kết quả của first-fit phụ thuộc vào thứ tự các khoảng trống, nên nếu khoảng nhỏ nhất đủ lớn lại tình cờ đứng đầu danh sách, chẳng hạn khoảng 2KiB nằm trước, thì cả hai cùng chọn một khối. Cũng vì thế không có chiến lược nào thắng tuyệt đối; khảo sát thực nghiệm cho thấy best-fit và first-fit sắp theo địa chỉ hoạt động gần như ngang nhau.",
    k: [
      "First-fit chọn khoảng 16KiB: khoảng đầu tiên đủ lớn, không cần duyệt hết heap",
      "Best-fit chọn khoảng 2KiB: khoảng nhỏ nhất còn đủ, ở đây vừa khít",
      "Không luôn khác nhau: nếu khoảng nhỏ nhất đủ lớn đứng đầu thì hai chiến lược chọn trùng",
    ],
  },
  "sp-w3-3": {
    a: "Không gộp lùi được một cách hiệu quả. Với implicit list chỉ có size ở header, từ một khối chỉ tính được địa chỉ khối **kế tiếp** bằng cách cộng kích thước của chính nó, nên gộp tiến vẫn làm được; còn khối liền trước thì không biết bắt đầu ở đâu vì không biết nó dài bao nhiêu. Muốn tìm nó chỉ còn cách duyệt lại danh sách từ đầu heap, khiến `free` không còn là thao tác thời gian hằng số. **Boundary tag** (lời giải của Knuth) lưu thêm kích thước ở cuối mỗi khối: vì các khối nằm sát nhau, khối hiện tại chỉ cần nhìn lùi vài byte là đọc được kích thước khối liền trước và nhảy ngược về đầu khối đó. Nhờ vậy `free` gộp được cả hai phía, và không bao giờ phải gộp quá 3 khối thành một.",
    k: [
      "Chỉ có size ở đầu khối thì chỉ nhảy tiến được, không biết khối liền trước bắt đầu ở đâu",
      "Không có boundary tag thì phải duyệt từ đầu heap mới tìm được khối trước",
      "Boundary tag lưu size ở cuối khối, khối sau nhìn lùi vài byte là nhảy ngược được",
    ],
  },
  "sp-w3-4": {
    a: "Buddy allocator nhanh ở khâu gộp nhờ kích thước khối luôn là lũy thừa của 2: khối láng giềng để gộp tính được trực tiếp từ địa chỉ của khối vừa giải phóng, không phải duyệt qua các thẻ kích thước. Cái giá là phân mảnh trong, ví dụ yêu cầu 68 byte phải nhận khối 128 byte. SLUB chọn hướng ngược lại: các segregated list bám theo những kích thước cấp phát thực tế, mỗi yêu cầu được làm tròn lên kích thước khối nhỏ nhất thỏa mãn nó nên lãng phí ít hơn và giữ lượng bộ nhớ chiếm dụng thấp. Đổi lại, SLUB không còn cấu trúc lũy thừa của 2 để suy ra khối liền kề bằng phép tính địa chỉ; nó không cố gộp cho nhanh mà được thiết kế để có rất ít tách khối và gộp khối.",
    k: [
      "Buddy: kích thước lũy thừa của 2 nên tính được khối liền kề từ địa chỉ, gộp nhanh",
      "Giá của buddy là phân mảnh trong (68 byte phải dùng khối 128 byte)",
      "SLUB dùng kích thước sát thực tế nên ít lãng phí, nhưng mất phép tính buddy theo địa chỉ",
      "SLUB bù lại bằng cách có rất ít tách khối và gộp khối",
    ],
  },
  "sp-w4-1": {
    a: "Thứ bị cạn ở đây là **địa chỉ ảo**, không phải RAM. Sách nêu hai nguyên nhân hết heap: hệ thống bị hạn chế tài nguyên, hoặc chương trình hết địa chỉ, và trường hợp sau phổ biến hơn trên hệ 32-bit. Con trỏ 32 bit chỉ đánh được 2^32 địa chỉ, tức 4GB cho toàn bộ không gian địa chỉ của một process, trong đó còn phải chứa text, data, stack và các vùng khác. Heap là một vùng liên tục lớn dần lên từ phía trên text segment, nên khi không còn dải địa chỉ trống để đẩy program break lên thì `malloc` thất bại, dù máy vẫn còn RAM vật lý. Trên hệ 64-bit không gian địa chỉ lớn hơn rất nhiều lần nên giới hạn này hầu như không chạm tới; khi đó hết heap thường là do thiếu tài nguyên thật.",
    k: [
      "Thứ bị cạn là không gian địa chỉ ảo của process, không phải RAM vật lý",
      "32-bit chỉ có 2^32 địa chỉ (4GB) chia cho heap, stack, text, data",
      "Heap là vùng liên tục cần dải địa chỉ trống để lớn lên; hết địa chỉ thì `malloc` thất bại",
      "64-bit có không gian địa chỉ khổng lồ nên hiếm khi hết địa chỉ",
    ],
  },
  "sp-w4-2": {
    a: "Giá trị trả về phải làm hai việc mà `getpid()` không làm thay được. Thứ nhất, sau `fork()` cả cha lẫn con cùng chạy tiếp một đoạn mã từ cùng một dòng, nên cần một giá trị khác nhau ở hai bên để rẽ nhánh: 0 nghĩa là đang ở process con, số dương là ở process cha, -1 là lỗi. Thứ hai, thông tin còn thiếu nằm ở phía cha chứ không phải phía con: process con chỉ có đúng một cha và luôn hỏi được bằng `getppid()` (còn PID của chính nó thì có `getpid()`), nên không cần nhận thêm gì. Ngược lại, cha có thể có nhiều con và không có lời gọi nào cho biết PID của đứa con vừa tạo; giá trị trả về của `fork()` là nơi duy nhất cha biết được PID đó để sau này `waitpid` hay gửi signal.",
    k: [
      "Giá trị trả về dùng để phân biệt nhánh: 0 ở con, PID dương ở cha, -1 khi lỗi",
      "Con không cần thêm thông tin: có `getpid()` cho mình và `getppid()` cho cha duy nhất",
      "Cha có thể có nhiều con và chỉ biết PID con mới qua giá trị trả về của `fork()`",
    ],
  },
  "sp-w4-3": {
    a: "Mỗi process con kết thúc mà không được `wait` sẽ thành **zombie**: nó không còn chạy nhưng vẫn chiếm một chỗ trong bảng process của kernel, nơi lưu PID, trạng thái và cách nó kết thúc, để chờ cha đọc exit status. Cách duy nhất để xoá zombie là cha gọi `wait` hoặc `waitpid`. Một process cha chạy lâu mà không bao giờ wait sẽ tích luỹ zombie dần cho tới khi mất khả năng `fork`. Triệu chứng đầu tiên thấy được là số process ở trạng thái zombie cứ tăng dần trong danh sách process dù các con đã xong việc từ lâu, rồi sau đó `fork()` bắt đầu thất bại. Zombie chỉ tự được dọn khi chính process cha chết: các con được gán cho `init` (PID 1) và `init` tự động wait chúng.",
    k: [
      "Con đã chết nhưng chưa được wait thành zombie, vẫn chiếm một chỗ trong bảng process",
      "Zombie tích luỹ dần, về lâu dài process cha mất khả năng `fork`",
      "Triệu chứng: số zombie tăng dần, sau đó `fork()` bắt đầu thất bại",
      "Chỉ `wait`/`waitpid` xoá được zombie; cha chết thì `init` wait hộ",
    ],
  },
  "sp-w4-4": {
    a: "`system()` không chạy thẳng chương trình mà tạo một shell rồi đưa cả chuỗi cho shell đó diễn giải qua `/bin/sh -c`. Vì vậy mọi ký tự đặc biệt trong dữ liệu người dùng đều được shell hiểu là cú pháp lệnh: khi chương trình ghép `argv[1]` vào chuỗi `ls %s` rồi gọi `system`, người dùng truyền `; sudo su` là chèn được một lệnh thứ hai chạy dưới quyền của chương trình, tức rủi ro leo thang đặc quyền. Khi gọi `execlp(\"ls\", \"ls\", argv[1], NULL)` thì không có shell nào tham gia: mỗi đối số được chuyển nguyên văn thành một phần tử `argv` của chương trình mới, nên `; sudo su` chỉ là một tên tệp kỳ lạ mà `ls` không tìm thấy. Ngoài ra `system` còn tốn kém hơn vì phải khởi động thêm một shell, và nó che mất cơ chế fork-exec-wait.",
    k: [
      "`system()` chạy chuỗi qua một shell (`/bin/sh -c`), shell diễn giải ký tự đặc biệt",
      "Đầu vào kiểu `; sudo su` chèn được lệnh thứ hai: leo thang đặc quyền",
      "`execlp` không qua shell, mỗi đối số là một phần tử `argv` nguyên văn",
    ],
  },
  "sp-w4-5": {
    a: "Ngay sau lời gọi `exec*` trong nhánh con phải có một lệnh `exit` (ví dụ `exit(1)`), vì `exec` chỉ trở về khi nó thất bại. Thiếu lệnh này, process con không dừng lại mà rơi tiếp xuống phần mã phía sau, tức quay lại chính vòng lặp `for` của cha và tự gọi `fork()` cho các vòng còn lại; các con của nó cũng làm y như vậy. Số process vì thế tăng theo cấp số nhân: trong ví dụ gõ nhầm `ehco` của sách, vòng lặp định tạo 10 con lại sinh ra 1024 process, thành một **fork bomb** tự gây ra. Nó nguy hiểm hơn lỗi logic thông thường vì hậu quả không dừng ở kết quả sai của một chương trình mà làm cả máy gần như đứng im do phải chia CPU và bộ nhớ cho vô số process, lại chỉ lộ ra khi `exec` hỏng nên chạy thử bình thường không phát hiện được.",
    k: [
      "Phải có `exit` ngay sau `exec*` trong nhánh con, vì `exec` chỉ trở về khi thất bại",
      "Thiếu `exit`, con rơi tiếp vào vòng lặp của cha và tự `fork` tiếp",
      "Số process tăng theo cấp số nhân: vòng lặp 10 lần thành 1024 process (fork bomb)",
      "Hậu quả là cả hệ thống gần như đứng im, không chỉ sai kết quả",
    ],
  },
  "sp-w5-1": {
    a: "Đúng như vậy: **signal mask** quyết định một signal có được chuyển giao hay chưa, còn **signal disposition** quyết định làm gì sau khi nó được chuyển giao. Disposition giống một bảng các cặp signal–hành động của process, với các hành động như `TERM`, `IGN`, `CORE`, `STOP`, `CONT` hoặc chạy một hàm handler tuỳ chỉnh. Mask là tập các signal đang bị chặn: signal bị chặn không mất đi mà nằm ở trạng thái pending cho tới khi được bỏ chặn, lúc đó kernel mới tra bảng disposition để thực thi hành động. Vì vậy chặn khác với bỏ qua: `IGN` là một hành động vứt bỏ signal, còn chặn chỉ hoãn nó lại. Hai thứ cũng khác phạm vi: mỗi thread có mask riêng, còn disposition dùng chung cho cả process; riêng `SIGKILL` và `SIGSTOP` thì không bắt được.",
    k: [
      "Mask quyết định signal có được chuyển giao hay bị chặn (hoãn lại ở trạng thái pending)",
      "Disposition là bảng signal–hành động: TERM, IGN, CORE, STOP, CONT hoặc handler tuỳ chỉnh",
      "Chặn chỉ hoãn signal, khác với bỏ qua (`IGN`) là vứt bỏ",
      "Mask là của từng thread, disposition là của cả process",
    ],
  },
  "sp-w5-2": {
    a: "`SIGTERM` (15) là lời yêu cầu kết thúc mà process có thể bắt được, nên nó có cơ hội chạy mã dọn dẹp trước khi thoát; `SIGKILL` (9) thì không thể bắt, process bị kết thúc ngay và không dọn dẹp được gì. Theo đoạn trích mà sách dẫn lại, `kill -9` khiến process không kịp đóng các kết nối socket, không xoá file tạm, không báo cho các process con rằng nó sắp biến mất và không khôi phục thiết lập terminal. Vì vậy trình tự khuyến nghị là gửi 15 trước, chờ một hai giây, nếu chưa được thì thử tiếp 2 rồi 1, và chỉ giữ `kill -9` cho tình huống cực đoan khi process nhất định phải biến mất. Dùng `SIGKILL` ngay từ đầu là đổi sự \"chắc chắn\" lấy rủi ro để lại tài nguyên và trạng thái dở dang.",
    k: [
      "`SIGTERM` bắt được nên process kịp dọn dẹp; `SIGKILL` không bắt được, chết ngay",
      "`kill -9` bỏ qua việc đóng socket, xoá file tạm, báo process con, khôi phục terminal",
      "Trình tự: gửi 15, chờ một hai giây, thử tiếp các signal khác; `SIGKILL` chỉ là biện pháp cuối",
    ],
  },
  "sp-w5-3": {
    a: "Trình biên dịch tối ưu dựa trên những gì nó thấy trong mã của vòng lặp: thân `while (!pleaseStop)` không hề sửa `pleaseStop`, và nó không biết một signal handler có thể chen ngang để ghi biến này. Do đó một số trình biên dịch coi điều kiện là không đổi và thay nó bằng hằng đúng, hoặc đọc biến một lần rồi giữ giá trị trong thanh ghi CPU thay vì đọc lại từ bộ nhớ. Khi handler đặt `pleaseStop = 1` trong bộ nhớ, vòng lặp không bao giờ nhìn thấy và chạy vô hạn. Từ khoá `volatile` ngăn tối ưu này, buộc mọi lần đọc ghi biến phải đi qua bộ nhớ chính. Còn `sig_atomic_t` bảo đảm toàn bộ các bit của biến được đọc hoặc ghi như một thao tác nguyên tử, không thể đọc phải giá trị nửa cũ nửa mới.",
    k: [
      "Thân vòng lặp không sửa `pleaseStop` nên trình biên dịch có thể coi điều kiện là hằng",
      "Giá trị có thể bị giữ trong thanh ghi, nên thay đổi do handler ghi vào bộ nhớ không được thấy",
      "`volatile` buộc luôn đọc/ghi biến qua bộ nhớ chính",
      "`sig_atomic_t` bảo đảm đọc/ghi toàn bộ các bit là nguyên tử",
    ],
  },
  "sp-w5-4": {
    a: "Sau `fork()`, process con nhận một **bản sao** của cả signal disposition lẫn signal mask của cha. Nếu cha đã cài handler cho `SIGINT` trước khi fork thì con cũng gọi handler đó khi `SIGINT` được chuyển giao tới nó, và nếu `SIGINT` đang bị chặn ở cha thì cũng bị chặn ở con; vì là bản sao nên con có thể thay đổi sau đó mà không ảnh hưởng tới cha. Riêng các signal đang **pending thì không được kế thừa**: signal chờ sẵn ở cha không tự xuất hiện ở con, con chỉ nhận nếu có process gửi signal đó cho chính nó. Đừng nhầm với `exec`: sau exec thì signal mask và các signal pending được mang theo, còn các handler bị đặt lại về hành động ban đầu vì mã của handler cũ không còn trong chương trình mới.",
    k: [
      "Con kế thừa bản sao signal mask và signal disposition (kể cả handler đã cài) của cha",
      "Signal đang pending ở cha không được kế thừa sang con",
      "Khác với exec: exec giữ mask và pending nhưng đặt lại handler về mặc định",
    ],
  },
  "sp-w6-1": {
    a: "Không có gì bảo đảm. Các thread dùng chung một address space nên thread B có thể đọc được biến toàn cục mà thread A ghi, nhưng khi không đồng bộ hoá thì thứ tự thực thi do bộ lập lịch quyết định và không đơn định: B có thể đọc trước, sau hoặc xen giữa thao tác ghi của A. Một câu lệnh C như `x += 1` thực ra gồm nhiều bước nạp, tính, ghi lại, và giá trị có thể đang nằm tạm trong thanh ghi hay cache của một CPU, nên hai thread chạy song song có thể cùng đọc giá trị cũ rồi ghi đè lên nhau, làm mất cập nhật. \"Chia sẻ được\" chỉ nói rằng các thread nhìn cùng một vùng nhớ (không có bản sao riêng như sau `fork`), còn \"an toàn\" đòi hỏi tại mỗi thời điểm chỉ một thread được chạy đoạn mã đụng tới dữ liệu đó, tức phải có mutex hoặc thao tác nguyên tử.",
    k: [
      "Không bảo đảm: thứ tự đọc/ghi giữa các thread do bộ lập lịch quyết định, không đơn định",
      "Một phép cập nhật gồm nhiều bước (nạp, tính, ghi) nên có thể xen kẽ và mất cập nhật",
      "Thread chung một address space, không có bản sao riêng như process con sau `fork`",
      "Muốn an toàn phải đồng bộ hoá (mutex hoặc thao tác nguyên tử)",
    ],
  },
  "sp-w6-2": {
    a: "Zombie process chỉ biến mất khi process cha gọi `wait` hoặc `waitpid` cho nó; nếu cha kết thúc mà chưa wait thì con được gán cho `init` (PID 1), và `init` tự động wait nên zombie được dọn. Thread cũng vậy: một thread đã kết thúc mà chưa được `pthread_join` vẫn tiếp tục tiêu tốn tài nguyên, và join chính là cách thu hồi, kèm lấy giá trị trả về. Điều tương ứng với \"cha chết thì init dọn\" là: khi cả process thoát hoàn toàn, mọi tài nguyên của các thread, kể cả thread chưa join, được tự động giải phóng. Vì thế quên join trông vô hại ở chương trình ngắn, nhưng với process chạy lâu liên tục tạo thread mới thì tài nguyên tích luỹ dần cho tới khi `pthread_create` thất bại.",
    k: [
      "Zombie được dọn khi cha `wait`; nếu cha chết thì `init` nhận nuôi và wait hộ",
      "Thread chưa join vẫn giữ tài nguyên; `pthread_join` thu hồi và lấy giá trị trả về",
      "Khi process thoát, mọi tài nguyên của thread chưa join được tự động giải phóng",
      "Process chạy lâu mà không join thì cuối cùng `pthread_create` thất bại",
    ],
  },
  "sp-w6-3": {
    a: "Số lệnh assembly không quyết định tính nguyên tử. Lệnh `shl dword ptr [rdi]` tuy chỉ là một lệnh nhưng bên trong phần cứng vẫn gồm các bước đọc giá trị từ bộ nhớ, tính, rồi ghi lại; hai bộ xử lý chạy hai thread có thể cùng đọc giá trị cũ rồi cùng ghi, nên vẫn mất một lần cập nhật. Gộp 3 lệnh `mov`, `add`, `mov` thành 1 chỉ thu hẹp chỗ có thể bị xen kẽ ở mức lệnh, không ngăn được bộ xử lý khác chen vào giữa các bước trung gian. Tiền tố `lock` (ví dụ `lock add`) là lời yêu cầu tường minh với phần cứng: tại mỗi thời điểm chỉ một bộ xử lý được thực hiện các bước trung gian của lệnh đó, nên cả chuỗi đọc–sửa–ghi trở thành atomic. Nó không được dùng mặc định vì làm lệnh chậm đi, nên lập trình viên phải chủ động yêu cầu.",
    k: [
      "Một lệnh assembly vẫn gồm các bước đọc–tính–ghi ở mức phần cứng, không tự động nguyên tử",
      "Hai bộ xử lý có thể cùng đọc giá trị cũ rồi cùng ghi, mất cập nhật dù chỉ có một lệnh",
      "`lock` buộc phần cứng chỉ cho một bộ xử lý thực hiện các bước trung gian tại một thời điểm",
      "`lock` làm lệnh chậm hơn nên không phải mặc định",
    ],
  },
  "sp-w6-4": {
    a: "Không có loại trừ lẫn nhau nào xảy ra, cấu trúc dữ liệu vẫn bị race condition y như khi không khoá. Mutex trong C không khoá biến hay cấu trúc dữ liệu, nó làm việc với mã: một thread chỉ phải chờ khi nó cố `lock` đúng cái mutex đang bị thread khác giữ. Nếu hàm thứ nhất khoá `m1` còn hàm thứ hai khoá `m2`, hai lời gọi `lock` đều thành công ngay nên hai thread cùng ở trong critical section và cùng sửa một dữ liệu. Sách gọi đây là tạo ra một mutex \"thực chất chẳng làm gì cả\". Lỗi này khó thấy vì chương trình biên dịch được, không deadlock, chạy thử thường vẫn ra kết quả đúng và chỉ thỉnh thoảng hỏng dữ liệu. Thiết kế \"một khoá cho mỗi cấu trúc dữ liệu\" chỉ đúng khi **mọi** đoạn mã đụng tới cấu trúc ấy cùng dùng đúng một biến mutex.",
    k: [
      "Hai mutex khác nhau không loại trừ nhau: hai thread vẫn vào critical section cùng lúc",
      "Mutex không khoá dữ liệu, chỉ chặn thread cố lock chính mutex đó",
      "Chương trình vẫn biên dịch, không deadlock nhưng còn race condition",
      "Mọi đoạn mã đụng tới cùng một cấu trúc phải dùng chung một mutex",
    ],
  },
  "sp-w6-5": {
    a: "Yêu cầu của ứng dụng nhạy cảm về thời gian là thread đang chờ có **ưu tiên cao nhất** phải được tiếp tục trước, và để thoả mãn yêu cầu đó thì mutex phải được khoá trước khi gọi `pthread_cond_signal` hoặc `pthread_cond_broadcast`. Nếu ứng dụng signal mà không giữ mutex, bảo đảm này không còn: thread được chạy tiếp sau lời gọi signal có thể không phải thread có ưu tiên cao nhất, tức thứ tự đánh thức không còn đoán trước được theo độ ưu tiên. Sách chỉ phác thảo ý này chứ không đi vào cơ chế chi tiết. Cùng mục đó còn nêu một hệ quả khác của việc thiếu mutex: các lệnh được phép đan xen, nên signal có thể xảy ra giữa lúc thread kia kiểm tra điều kiện và lúc nó gọi `pthread_cond_wait`, khiến lời đánh thức bị lỡ dù API vẫn được thoả mãn về mặt kỹ thuật.",
    k: [
      "Thời gian thực đòi thread chờ có ưu tiên cao nhất phải được tiếp tục trước",
      "Muốn bảo đảm điều đó phải khoá mutex trước khi gọi `pthread_cond_signal`/`broadcast`",
      "Không giữ mutex thì thứ tự đánh thức theo ưu tiên không còn được bảo đảm",
      "Thiếu mutex còn cho phép đan xen khiến signal đến trước khi thread kịp wait",
    ],
  },
  "sp-w6-6": {
    a: "Ở thời điểm 3 và 4 của bảng. Kịch bản là thread #1 đã chạy đoạn mã một lần trước đó nên biến `turn` đang bằng 2, rồi nó vào lần thứ hai: thời điểm 1 nó giương cờ, thời điểm 2 nó kiểm tra thấy cờ của thread #2 chưa giương nên đi thẳng vào critical section, đúng lúc thread #2 giương cờ. Thời điểm 3, thread #2 thấy cờ của thread #1 đang giương nên xét điều kiện \"chờ đến lượt tôi\", nhưng `turn` đã là 2 nên nó không phải chờ; thời điểm 4 nó vào critical section trong khi thread #1 vẫn ở trong đó. Lúc này **cả hai cờ đều đang giương**. Lỗi của candidate #4 là một thread chỉ chờ theo biến lượt chứ không chờ thread kia hạ cờ, nên vi phạm Mutual Exclusion.",
    k: [
      "Thread #2 qua được phép kiểm tra ở thời điểm 3 và vào critical section ở thời điểm 4",
      "`turn` đã bằng 2 từ lần chạy trước của thread #1 nên thread #2 không phải chờ",
      "Cả hai cờ cùng đang giương khi hai thread cùng ở trong critical section",
      "Candidate #4 không chờ thread kia hạ cờ nên vi phạm Mutual Exclusion",
    ],
  },
  "sp-w7-1": {
    a: "`sem_post` thuộc số ít hàm dùng được đúng đắn trong signal handler, còn `pthread_mutex_unlock` thì không. Khác biệt gốc là quyền sở hữu: mutex phải được mở khoá bởi chính thread đã khoá nó, trong khi semaphore không có chủ, `sem_wait` và `sem_post` có thể đến từ các thread khác nhau, một thread có thể \"mở khoá\" hộ thread khác. Signal handler chen ngang vào một thread bất kỳ ở một thời điểm bất kỳ, nên nó không thể bảo đảm mình đang chạy trên đúng thread giữ mutex; với semaphore điều đó không thành vấn đề vì `sem_post` chỉ tăng bộ đếm và đánh thức một thread đang chờ. Mẫu dùng trong sách là handler chỉ gọi `sem_post`, còn một thread thường đang `sem_wait` sẽ thức dậy và làm những việc handler không được phép làm, chẳng hạn `printf`.",
    k: [
      "`sem_post` dùng được trong signal handler, `pthread_mutex_unlock` thì không",
      "Mutex có chủ sở hữu: chỉ thread đã lock mới được unlock",
      "Semaphore không có chủ: wait và post có thể gọi từ các thread khác nhau",
      "Handler chỉ `sem_post` để đánh thức một thread khác làm phần việc không an toàn như `printf`",
    ],
  },
  "sp-w7-2": {
    a: "Vấn đề là biến `remain` bị dùng cho hai việc cùng lúc: vừa là điều kiện để thread của vòng trước thoát khỏi `while (b->remain != 0)`, vừa là bộ đếm của vòng mới. Khi thread cuối cùng broadcast, `remain` bằng 0, nhưng các thread đang ngủ còn phải giành lại mutex rồi mới kiểm tra lại điều kiện. Nếu một thread \"tham vọng\" thoát ra trước, tính xong phần của nó và gọi lại `barrier_wait` trước khi những thread kia kịp tỉnh, dòng `if (b->remain == 0) b->remain = NUM_THREADS;` đặt lại bộ đếm, rồi nó giảm đi 1 và đi ngủ. Các thread còn lại khi tỉnh dậy thấy `remain` khác 0 nên ngủ tiếp, trong khi thread tham vọng lại chờ chính chúng đến barrier: không ai được đánh thức nữa, tức deadlock. Dùng đúng một lần thì không ai đặt lại `remain` nên lỗi không lộ ra.",
    k: [
      "Dòng đặt lại `remain = NUM_THREADS` chạy trước khi các thread vòng trước kịp thấy `remain == 0`",
      "Thread tỉnh dậy sau broadcast thấy `remain` khác 0 nên quay lại ngủ",
      "Thread tham vọng chờ các thread đang ngủ, các thread ngủ chờ broadcast: deadlock",
      "Một biến `remain` vừa làm điều kiện thoát vòng trước vừa làm bộ đếm vòng sau",
    ],
  },
  "sp-w7-3": {
    a: "Vì `sem_post` là lời thông báo rằng tài nguyên đã sẵn sàng, mà ở Sketch #2 nó được phát đi trước khi tài nguyên thật sự sẵn sàng. Trong `pop`, lệnh `sem_post(&sremain)` báo có thêm một ô trống ngay sau `sem_wait(&sitems)`, trước khi phần tử kịp được lấy ra khỏi mảng `values`; một thread đang chờ trong `push` được đánh thức và có thể ghi vào stack lúc nó vẫn còn đầy. Đối xứng, `push` gọi `sem_post(&sitems)` trước khi ghi giá trị vào mảng, nên một thread đang chờ trong `pop` được chạy tiếp quá sớm và lấy ra một phần tử chưa hề được ghi. Thứ tự đúng là `sem_wait` trên semaphore của mình, làm xong thao tác trên bộ đệm (bọc trong mutex), rồi mới `sem_post` semaphore của phía bên kia; cài đặt ring buffer đúng cũng theo trình tự này với `spacesem` và `countsem`.",
    k: [
      "`sem_post` báo có ô trống hoặc có phần tử trước khi thao tác đọc/ghi thật sự diễn ra",
      "Thread `push` bị đánh thức sớm có thể ghi vào stack còn đầy; `pop` sớm đọc phần tử chưa ghi",
      "Thứ tự đúng: `sem_wait`, khoá mutex, thao tác, mở khoá, rồi mới `sem_post` semaphore phía bên kia",
    ],
  },
  "sp-w7-4": {
    a: "Vì hai mutex khác nhau không loại trừ lẫn nhau. Khoá `m1` chỉ bảo đảm tại một thời điểm có một thread ở trong `push` (và `is_empty`), khoá `m2` chỉ bảo đảm có một thread ở trong `pop`; nhưng một thread giữ `m1` không hề cản thread khác lấy `m2`. Do đó một `push` và một `pop` vẫn chạy đồng thời, cùng đọc và sửa `count` và mảng `values`, làm stack rơi vào trạng thái không nhất quán. Mutex không biết gì về dữ liệu nó \"bảo vệ\", nó chỉ chặn các thread cùng khoá chính nó. Cách sửa là dùng **cùng một mutex** cho `push`, `pop` và `is_empty`, vì cả ba đều là critical section trên cùng vùng nhớ. Phiên bản 2 còn lỗi thứ hai: `is_empty` trả về trước khi mở khoá `m1`, khiến lời gọi `push` kế tiếp bị treo.",
    k: [
      "`m1` chỉ loại trừ các `push` với nhau, `m2` chỉ loại trừ các `pop` với nhau",
      "Thread giữ `m1` không cản thread khác lấy `m2`, nên `push` và `pop` chạy đồng thời",
      "Cả hai cùng sửa `count` và `values` nên stack không nhất quán",
      "Cách sửa: dùng chung một mutex cho mọi hàm thao tác trên stack",
    ],
  },
  "sp-w7-5": {
    a: "Có chu trình: R1 → P1 (P1 đang giữ R1), P1 → R2 (P1 chờ R2), R2 → P2 (P2 giữ R2), P2 → R1 (P2 chờ R1). Nhưng chu trình này **không chắc chắn** là deadlock. Theo sách, chu trình trong đồ thị cấp phát tài nguyên chỉ suy ra deadlock khi mỗi tài nguyên trong chu trình chỉ có đúng một instance. Ở đây R2 có 1 instance nhưng R1 có 2: nếu instance còn lại của R1 đang rảnh, hoặc do một process ngoài chu trình giữ và sẽ trả lại, thì P2 lấy được nó, chạy xong, trả R2 và P1 đi tiếp, tức circular wait bị phá vỡ trên thực tế. Hệ thống chỉ deadlock nếu không còn instance nào của R1 có thể được cấp cho P2, chẳng hạn khi P1 giữ cả hai. Vì vậy với tài nguyên nhiều instance, thấy chu trình mới chỉ là dấu hiệu cần kiểm tra thêm.",
    k: [
      "Có chu trình: R1 → P1 → R2 → P2 → R1",
      "Chu trình chỉ chắc chắn là deadlock khi mọi tài nguyên trong chu trình có đúng một instance",
      "R1 có 2 instance nên P2 có thể lấy instance còn lại và phá vỡ circular wait",
    ],
  },
  "sp-w7-6": {
    a: "Lời giải của Dijkstra phá vỡ điều kiện **Circular Wait**; ba điều kiện còn lại (Mutual Exclusion, Hold and Wait, No Pre-emption) vẫn có mặt. Các nĩa được đánh số 1..n và mọi triết gia phải nhặt nĩa có số nhỏ hơn trước. Với hầu hết triết gia, quy tắc này trùng với thứ tự quen thuộc là nĩa bên này trước, nĩa bên kia sau, nhưng triết gia cuối cùng ngồi giữa nĩa n và nĩa 1, nên với anh ta nĩa nhỏ hơn là nĩa 1 nằm ở phía ngược lại. Anh ta không được đối xử riêng, chỉ là cùng một quy tắc thứ tự lại cho ra chiều ngược. Trong kịch bản xấu nhất, các triết gia 1 đến n-1 mỗi người cầm nĩa mang số của mình; triết gia n cần nĩa 1 trước nhưng nó đã bị cầm, nên anh ta chờ mà không nhặt nĩa n. Nĩa n còn rảnh, triết gia n-1 lấy được và ăn, vòng chờ không khép kín được.",
    k: [
      "Phá vỡ Circular Wait; ba điều kiện Coffman còn lại vẫn tồn tại",
      "Quy tắc: đánh số nĩa, ai cũng nhặt nĩa số nhỏ hơn trước (thứ tự bộ phận)",
      "Triết gia cuối ngồi giữa nĩa n và nĩa 1 nên phải lấy nĩa 1 trước, ngược chiều người khác",
      "Nĩa 1 đã bị cầm thì anh ta không nhặt nĩa n; nĩa n rảnh nên chu trình không khép kín",
    ],
  },
  "sp-w8-1": {
    a: "Tổng cộng là 10KiB. Với page table hai cấp trên máy 32-bit, bảng cấp cao nhất có 2^10 mục, mỗi mục làm tròn 2 byte nên tốn 2KiB; mỗi bảng con có 2^10 mục 4 byte nên tốn 4KiB. Một process nhỏ chỉ cần hai bảng con: một cho vùng địa chỉ thấp (mã chương trình, hằng số, heap nhỏ) và một cho vùng địa chỉ cao (môi trường và stack), các bảng con ở giữa không được cấp phát. Vậy chi phí là 2KiB + 2 × 4KiB = 10KiB, so với 4MiB (2^20 mục × 4 byte) của page table một cấp, tức nhỏ hơn khoảng 400 lần. Chương trình thật sẽ cần nhiều bảng con hơn vì mỗi bảng con chỉ phủ 1024 × 4KiB = 4MiB không gian địa chỉ, nhưng điểm chính vẫn đúng: chỉ tốn bộ nhớ cho những vùng địa chỉ thực sự được dùng.",
    k: [
      "Tổng 10KiB = 2KiB bảng cấp cao nhất + 2 bảng con × 4KiB",
      "Hai bảng con: một cho vùng địa chỉ thấp (mã, heap), một cho vùng cao (stack)",
      "So với 4MiB của bảng một cấp 32-bit, nhỏ hơn khoảng 400 lần",
      "Các bảng con cho vùng địa chỉ không dùng thì không cần cấp phát",
    ],
  },
  "sp-w8-2": {
    a: "Kết quả đúng vì thứ tự duyệt không đổi phép tính, nhưng nó đổi hoàn toàn **mẫu truy cập bộ nhớ**. Mảng lưu row-major nên các phần tử cùng hàng nằm liền nhau; duyệt theo hàng thì các lần truy cập liên tiếp rơi vào cùng một page và cùng vùng cache. Duyệt theo cột thì mỗi bước nhảy xa cả một hàng, với mảng lớn là sang một page khác, nên bản dịch địa chỉ thường không có sẵn trong TLB. Mỗi **TLB miss** buộc MMU phải tra page table, chậm hơn nhiều vì tốn thêm một lần truy cập bộ nhớ cho mỗi cấp bảng, cộng thêm cache miss của CPU. Đây là hiện tượng liên quan trực tiếp, không phải page fault: dữ liệu vẫn nằm trong RAM. Chỉ khi mảng lớn tới mức các page bị đẩy ra đĩa thì mới thêm major page fault, chậm hơn nữa nhiều bậc vì phải đọc từ đĩa.",
    k: [
      "Duyệt theo cột phá locality: mỗi bước nhảy sang vùng nhớ khác, thậm chí page khác",
      "Liên quan trực tiếp là TLB miss (và cache miss): phải tra page table chậm hơn nhiều",
      "Không phải page fault khi dữ liệu vẫn nằm trong RAM",
      "Major page fault chỉ xuất hiện khi page nằm trên đĩa, chậm hơn nhiều bậc",
    ],
  },
  "sp-w8-3": {
    a: "Vì ở đây chỉ cần một vùng nhớ chung, không cần tệp nào đứng sau. `MAP_ANONYMOUS` yêu cầu kernel cấp một vùng nhớ không gắn với file, nên tham số file descriptor không có ý nghĩa và được truyền `-1`. Kết hợp với `MAP_SHARED`, vùng nhớ tạo trước `fork()` được cha và con dùng chung: hai process cùng ánh xạ tới một frame vật lý, cha ghi `shared[0]`, `shared[1]` là con đọc được. Theo sách, chia sẻ bộ nhớ ẩn danh hiệu quả vì không tốn chi phí sao chép, system call hay truy cập đĩa. Nếu mmap một file thật thì phải tạo, mở rồi dọn dẹp file, và dữ liệu tạm còn bị đồng bộ xuống đĩa một cách vô ích. Lưu ý phải là `MAP_SHARED`, vì `MAP_PRIVATE` chỉ hiển thị với chính process đó; và vẫn cần đồng bộ hoá để tránh data race.",
    k: [
      "`MAP_ANONYMOUS` tạo vùng nhớ không gắn với file nên fd không dùng, truyền `-1`",
      "Kèm `MAP_SHARED` và tạo trước `fork()` thì cha và con dùng chung một frame vật lý",
      "Không tốn chi phí sao chép, system call hay truy cập đĩa như khi dùng file thật",
      "`MAP_PRIVATE` sẽ không chia sẻ được; vẫn cần đồng bộ hoá để tránh data race",
    ],
  },
  "sp-w8-4": {
    a: "Có, cha phải đóng đầu ghi của mình. Sau `fork()` cả cha lẫn con đều có bản sao của cả hai đầu pipe, và `read` chỉ trả về 0 (EOF) khi **mọi** file descriptor tham chiếu tới đầu ghi đã đóng, không phải chỉ đầu ghi của process đang ghi. Nếu cha quên đóng đầu ghi, thì dù con ghi xong và đóng đầu ghi của nó, pipe vẫn còn một bên ghi là chính process cha. Cha sẽ đọc hết dữ liệu con gửi, rồi lần `read` tiếp theo block vĩnh viễn để chờ thêm dữ liệu mà chỉ chính nó mới có thể ghi, tức không bao giờ nhận được EOF. Vì vậy thông lệ là ngay sau `fork` mỗi bên đóng đầu mình không dùng: con đóng đầu đọc, cha đóng đầu ghi. Việc đóng đầu đọc thừa cũng cần thiết để bên ghi nhận được `SIGPIPE` khi không còn ai đọc.",
    k: [
      "Cha phải đóng đầu ghi của mình ngay sau `fork`",
      "`read` chỉ trả về 0 khi mọi fd trỏ tới đầu ghi đã đóng, kể cả bản sao ở process đọc",
      "Cha quên đóng thì không nhận được EOF: đọc hết dữ liệu rồi block vĩnh viễn",
    ],
  },
  "sp-w8-5": {
    a: "Chuỗi thao tác là: ở Time 1, Program 1 gọi `open(O_RDWR)` rồi `write()` luôn; ở Time 2 nó `close()` và `exit()`; đến Time 3 Program 2 mới gọi `open(O_RDONLY)` và bị block vô hạn. Bình thường `open` trên named pipe bị kernel giữ lại cho tới khi có process khác mở theo chiều ngược lại, nên bên ghi tự động chờ bên đọc. Nhưng Program 1 mở bằng `O_RDWR`, tức tự nhận vừa là bên đọc vừa là bên ghi, nên `open` của nó không chờ ai và nó ghi rồi thoát ngay. Khi Program 2 đến, pipe không còn bên ghi nào đang mở, lời gọi `open(O_RDONLY)` chờ một bên ghi không bao giờ xuất hiện; nó treo ngay ở `open`, chưa tới `read`, và không in ra được gì. Nếu Program 2 kịp mở trước khi Program 1 đóng thì mọi thứ lại chạy đúng, nên lỗi rất khó tái hiện.",
    k: [
      "Thứ tự gây lỗi: Program 1 open + write, rồi close + exit, sau đó Program 2 mới open",
      "`O_RDWR` khiến `open` của Program 1 không chờ bên đọc vì nó tự là bên đọc",
      "Program 2 block ngay tại `open(O_RDONLY)` vì không còn bên ghi nào mở pipe",
      "Nếu Program 2 mở trước khi Program 1 đóng thì chạy đúng: lỗi kiểu race condition",
    ],
  },
  "sp-w9-1": {
    a: "Theo bất kỳ thứ tự nào, và cũng có thể thiếu gói: IP không đảm bảo gì về thứ tự các gói tin được nhận hay chuyện gì xảy ra khi một gói bị mất. Tầng 3 (tầng mạng, IP) chỉ lo định tuyến từng datagram từ đầu cuối này tới đầu cuối kia; các gói có thể được định tuyến khác nhau nên gói gửi sau có thể đến trước. Việc sắp xếp lại thuộc **tầng 4 (tầng giao vận)**, cụ thể là TCP: nó dùng số thứ tự (sequence number) để phát hiện gói đến sai thứ tự và xếp lại, phân biệt gói trùng, và truyền lại gói bị mất. UDP tuy cũng ở tầng 4 nhưng không làm việc này, gói vẫn có thể mất, trùng hoặc sai thứ tự, nên ứng dụng dùng UDP hay IP thuần phải tự xử lý nếu cần đúng thứ tự.",
    k: [
      "Ba gói có thể đến theo thứ tự bất kỳ và có thể bị mất",
      "Tầng 3 (IP) chỉ định tuyến datagram, không đảm bảo thứ tự hay việc giao gói",
      "Sắp xếp lại là việc của tầng 4, cụ thể TCP với sequence number",
      "UDP không sắp xếp lại: ứng dụng phải tự lo",
    ],
  },
  "sp-w9-2": {
    a: "`getaddrinfo` trả về danh sách vì một tên có thể ứng với nhiều kết nối khả dĩ: nhiều địa chỉ, cả IPv4 lẫn IPv6. Mã trong sách thu hẹp danh sách trước bằng `hints` (`ai_family = AF_INET`, `ai_socktype = SOCK_STREAM`), nên phần tử đầu tiên đã đúng loại cần dùng và ví dụ lấy luôn `result->ai_addr`, `result->ai_addrlen` để `connect` cho gọn. Cách đó không phải lúc nào cũng an toàn: `getaddrinfo` có thể thất bại (giá trị trả về khác 0, đọc lỗi bằng `gai_strerror` chứ không qua `errno`) và khi đó `result` không dùng được; địa chỉ đầu tiên cũng có thể không kết nối được trong khi địa chỉ khác thì được. Mã vững chắc kiểm tra giá trị trả về của mọi lời gọi mạng, duyệt danh sách qua `ai_next` cho tới khi `connect` thành công, rồi gọi `freeaddrinfo`.",
    k: [
      "Danh sách chứa nhiều kết nối khả dĩ (IPv4/IPv6, nhiều địa chỉ) cho cùng một tên",
      "Ví dụ dùng `hints` thu hẹp kết quả nên lấy phần tử đầu cho gọn",
      "Không luôn an toàn: `getaddrinfo` có thể lỗi, địa chỉ đầu có thể không kết nối được",
      "Mã vững chắc kiểm tra giá trị trả về và duyệt `ai_next` tới khi `connect` thành công",
    ],
  },
  "sp-w9-3": {
    a: "`sock_fd` là server socket thụ động: nó không mang dữ liệu của client nào mà chỉ dùng để nhận kết nối mới, và nó vẫn mở khi client ngắt kết nối. Mỗi lần `accept(sock_fd, ...)` trả về một file descriptor **mới** (`client_fd`), gắn với đúng một bộ (client IP, client port, server IP, server port), và mọi `read`, `write` với client đó phải đi qua `client_fd`. Vì vậy trong vòng lặp chính, server quay lại gọi `accept` trên `sock_fd` để lấy client kế tiếp, không bao giờ gọi `accept` trên `client_fd`. Với một port server có một socket thụ động nhưng nhiều socket chủ động, mỗi socket cho một kết nối đang mở. Lỗi kinh điển là đem `sock_fd` ra đọc ghi dữ liệu rồi thắc mắc vì sao mã mạng thất bại; khi xong với một client thì đóng `client_fd`, còn `sock_fd` giữ nguyên.",
    k: [
      "`sock_fd` là socket thụ động, chỉ dùng để `accept` kết nối mới",
      "`accept` trả về fd mới riêng cho từng client; `read`/`write` chỉ trên `client_fd`",
      "Muốn phục vụ nhiều client thì gọi lại `accept` trên `sock_fd`, không phải trên `client_fd`",
    ],
  },
  "sp-w9-4": {
    a: "Bản thân UDP không cho biết: `sendto` thành công chỉ nghĩa là datagram đã được gửi đi, sau đó nó có thể mất, trùng hoặc đến sai thứ tự, và client trong sách đúng nghĩa là \"bắn rồi quên\", không chờ xác nhận. Muốn biết server có nhận hay không thì **ứng dụng phải tự xây cơ chế đó ở tầng trên**: server gửi lại một gói phản hồi hoặc xác nhận, client chờ bằng `recvfrom`, nếu quá thời hạn mà không thấy thì gửi lại, và đánh số gói để nhận ra gói trùng hay sai thứ tự. Sách nêu Trivial File Transfer Protocol là ví dụ truyền file tin cậy chỉ bằng UDP. Nếu không muốn tự làm thì dùng TCP, vốn đã có sẵn truyền lại và sắp thứ tự. Cũng đừng tin kết quả test trên localhost, vì ở đó gói tin hiếm khi bị mất.",
    k: [
      "`sendto` thành công không chứng minh gói đến nơi; UDP không có xác nhận",
      "Ứng dụng tự xây xác nhận ở tầng trên: phản hồi, timeout, gửi lại, đánh số gói",
      "Ví dụ: TFTP truyền file tin cậy trên UDP; hoặc dùng TCP nếu cần sẵn độ tin cậy",
    ],
  },
  "sp-w9-5": {
    a: "6KB còn lại vẫn nằm trong bộ đệm của kernel nhưng sẽ không được báo lại cho tới khi có dữ liệu **mới** đến trên file descriptor đó, và nếu client không gửi gì thêm (ví dụ đang chờ phản hồi) thì là không bao giờ. Ở chế độ edge-triggered, `epoll_wait` chỉ trả về một file descriptor khi nó chuyển từ không có sự kiện sang có sự kiện; việc dữ liệu vẫn còn đó sau lần `read` đầu không tạo ra \"cạnh\" mới nào. Sách gọi tình trạng này là file descriptor bị bỏ rơi. Quy tắc bắt buộc với `EPOLLET` là mỗi lần được báo phải `read` (hay `write`, `accept`) lặp lại cho tới khi nhận `EWOULDBLOCK`, tức đã vét sạch bộ đệm. Ở level-triggered thì khác: chừng nào còn sự kiện, file descriptor tiếp tục được trả về ở lần `epoll_wait` kế tiếp.",
    k: [
      "6KB còn lại không được báo lại cho tới khi có dữ liệu mới; có thể là không bao giờ",
      "Edge-triggered chỉ báo khi fd chuyển từ không có sự kiện sang có sự kiện",
      "Phải đọc lặp cho tới khi gặp `EWOULDBLOCK` mỗi lần được báo",
      "Level-triggered thì tiếp tục báo chừng nào còn dữ liệu",
    ],
  },
  "sp-w10-1": {
    a: "Còn đọc được bình thường. Tên tệp không phải là tệp; tệp thật là inode, còn `file1.txt` và `blip.txt` chỉ là hai mục trong thư mục cùng trỏ tới một số inode. `rm file1.txt` chỉ xoá một tham chiếu tới inode và giảm bộ đếm tham chiếu (reference count) từ 2 xuống 1; dữ liệu chỉ bị thu hồi khi bộ đếm về 0, nên `blip.txt` vẫn mở ra đúng nội dung cũ. Với symbolic link thì không: symlink là một tệp riêng, có inode riêng, chỉ lưu **đường dẫn** tới tệp đích và không được tính vào reference count. Nếu `file2.txt` là symlink tới `file1.txt` và `file1.txt` là tên cuối cùng của inode, thì sau khi xoá, symlink trỏ tới một đường dẫn không còn tồn tại và đọc qua nó sẽ lỗi. Có thể phân biệt bằng `ls -i`: hard link cùng số inode, symlink khác số.",
    k: [
      "`blip.txt` vẫn đọc được: `rm` chỉ xoá một tên và giảm reference count của inode",
      "Dữ liệu chỉ mất khi reference count về 0",
      "Symlink là tệp riêng chứa đường dẫn, không được tính vào reference count",
      "Xoá tệp đích thì symlink gãy; `ls -i` cho thấy symlink có số inode khác",
    ],
  },
  "sp-w10-2": {
    a: "Quyền thực tế là 0644, tức `rw-r--r--`: chủ sở hữu đọc và ghi, group và other chỉ đọc. umask là mặt nạ các bit quyền bị **gỡ đi** khi tạo tệp, công thức là `0666 & ~022`. Viết theo từng nhóm: user 6 (rw-) giữ nguyên vì phần umask của user là 0; group 6 (rw-) bị gỡ bit 2 là quyền ghi nên còn 4 (r--); other cũng từ 6 còn 4 (r--). umask chỉ có thể bỏ bớt quyền chứ không thêm quyền: tệp không có bit thực thi vì mode yêu cầu là 666 chứ không phải 777. Nên nghĩ theo phép AND với phần bù thay vì phép trừ số học, vì hai cách chỉ trùng nhau khi các bit bị gỡ vốn đang bật. Mỗi process có umask riêng và process con kế thừa umask của cha khi fork.",
    k: [
      "Kết quả 0644, dạng `rw-r--r--`",
      "Công thức: `0666 & ~022`, umask gỡ bit ghi của group và other",
      "umask chỉ bỏ bớt quyền, không thêm; mode 666 nên không có bit thực thi",
    ],
  },
  "sp-w10-3": {
    a: "Hai cách chỉ cho cùng kết quả cuối, còn đường đi thì khác: `mkdir dir; chmod 700 dir` là hai thao tác riêng, giữa chúng có một khoảng thời gian thư mục đã tồn tại nhưng chưa mang quyền 700. Đó là một race condition: trong khoảng sơ hở ấy người dùng khác có thể kịp can thiệp, ví dụ sách nêu kịch bản thay `mystuff` bằng một hard link tới thứ thuộc sở hữu của họ, để rồi đọc và kiểm soát được nội dung mà ta tưởng là riêng tư. `mkdir -m 700 dir` tạo thư mục **một cách nguyên tử** với quyền đúng ngay từ đầu, nên không có thời điểm nào thư mục tồn tại với quyền lỏng. Trong `/tmp` sticky bit tình cờ chặn được kịch bản đơn giản trên, nhưng sách nhấn mạnh điều đó không làm cho kiểu \"tạo trước, siết quyền sau\" trở nên an toàn.",
    k: [
      "`mkdir` rồi `chmod` là hai bước, giữa chúng thư mục tồn tại với quyền chưa siết",
      "Khoảng hở đó là race condition mà người dùng khác có thể khai thác",
      "`mkdir -m 700` tạo thư mục nguyên tử với quyền đúng ngay từ đầu",
    ],
  },
  "sp-w10-4": {
    a: "Wait time là 5000ms, tính bằng `end_time - arrival_time - run_time` = 8000 − 0 − 3000. Không cần biết process bị preempt ở những thời điểm nào: turnaround time là 8000ms, trong đó nó chỉ thực sự dùng CPU 3000ms, nên 5000ms còn lại là tổng thời gian nó nằm trên ready queue, bất kể bị chia thành mấy đoạn. Bẫy cần tránh là coi wait time chỉ là khoảng chờ ban đầu trước khi được chạy lần đầu; khoảng đó là response time (`start_time - arrival_time`). Wait time cộng dồn **mọi** lần process sẵn sàng chạy mà không được cấp CPU, gồm cả những lần quay lại hàng đợi sau khi bị preempt. Cách tính này ứng với process thuần tính toán, không có I/O, như ví dụ 7 phút CPU trong 9 phút thực tế của sách.",
    k: [
      "Wait time = 8000 − 0 − 3000 = 5000ms",
      "Công thức `end_time - arrival_time - run_time`, không cần biết các thời điểm bị preempt",
      "Wait time là tổng mọi lần nằm trên ready queue, không chỉ lần chờ đầu tiên",
      "Khoảng chờ trước lần chạy đầu là response time, không phải wait time",
    ],
  },
  "sp-w10-5": {
    a: "Chưa suy biến thành FCFS, vì quantum 10 giây vẫn rất nhỏ so với 9000 giây. Dưới FCFS, mọi process đến sau phải chờ process CPU-bound chạy hết hoặc tới khi nó tự block, tức có thể tới 9000 giây: đó là Convoy Effect điển hình. Dưới Round Robin, cứ sau 10 giây nó bị buộc rời CPU và trở lại ready queue, nên mỗi process khác được chạy sau tối đa khoảng 10 giây cho mỗi process đứng trước nó trong vòng; job dài không thể bỏ đói các job khác. Round Robin chỉ tương đương FCFS khi quantum tiến tới vô cùng, tức dài hơn cả job. Tuy vậy 10 giây vẫn là quantum dài nếu các process còn lại thiên về I/O và chỉ cần một lượng CPU rất nhỏ: chúng vẫn phải xếp hàng sau mỗi lát 10 giây, nên Convoy Effect vẫn xuất hiện ở quy mô nhỏ hơn.",
    k: [
      "RR vẫn hơn FCFS: job 9000 giây bị preempt mỗi 10 giây, process khác không phải chờ nó xong",
      "FCFS bắt các process đến sau chờ tới 9000 giây (Convoy Effect)",
      "RR chỉ tương đương FCFS khi quantum tiến tới vô cùng (dài hơn job)",
      "Quantum 10 giây vẫn dài với job I/O ngắn nên vẫn còn Convoy Effect ở mức nhỏ hơn",
    ],
  },
  "sp-w10-6": {
    a: "`buf[32]` nằm ở địa chỉ **thấp hơn**, địa chỉ trả về của `greeting` nằm ở địa chỉ cao hơn nó trên stack. Stack lớn dần xuống phía địa chỉ nhỏ: khi `main` gọi `greeting`, địa chỉ trả về được đặt lên stack trước, rồi biến tự động `buf` mới được cấp ở vùng địa chỉ thấp hơn; phụ lục của sách đo trên một máy 32-bit cụ thể thấy địa chỉ trả về cao hơn biến tự động hai con trỏ (8 byte). Trong khi đó `strcpy` ghi từ `buf[0]` theo chiều địa chỉ **tăng dần** và không kiểm tra giới hạn, nên chuỗi dài hơn 32 byte tràn qua cuối `buf` và đi tiếp lên phía trên, đè lên các giá trị khác rồi tới đúng địa chỉ trả về. Nếu địa chỉ trả về nằm thấp hơn `buf` thì phần tràn sẽ đi ra xa nó. Kẻ tấn công chọn nội dung phần tràn để khi hàm trả về, chương trình nhảy tới mã của họ.",
    k: [
      "`buf` ở địa chỉ thấp hơn, địa chỉ trả về ở địa chỉ cao hơn trên stack",
      "Stack lớn xuống địa chỉ nhỏ, nhưng `strcpy` ghi theo chiều địa chỉ tăng",
      "Tràn `buf` đi lên phía địa chỉ cao nên chạm được địa chỉ trả về",
      "`strcpy` không kiểm tra giới hạn nên chuỗi dài hơn 32 byte ghi đè được",
    ],
  },
};
