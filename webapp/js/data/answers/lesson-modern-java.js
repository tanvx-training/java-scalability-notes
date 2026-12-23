// Đáp án mẫu cho câu tự kiểm — track Đọc Modern Java in Action (modern-java).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "mj-w1-1": {
    a: "Trong Unix các lệnh `cat`, `tr`, `sort` và `tail` được thực thi đồng thời: mỗi lệnh nhận một stream các dòng làm đầu vào và tạo ra một stream khác làm đầu ra, nên `sort` có thể đang xử lý vài dòng đầu tiên ngay khi chúng tới, trước cả khi `cat` hay `tr` kết thúc, giống các trạm nối tiếp trên một dây chuyền lắp ráp ô tô. Những thay đổi chính của Java 8 phản ánh một bước dịch chuyển khỏi hướng đối tượng cổ điển, vốn thường tập trung vào việc biến đổi các giá trị sẵn có, để hướng về phía functional-style programming, nơi điều muốn làm ở mức tổng quát được coi là ưu tiên hàng đầu và được tách khỏi cách đạt được điều đó. Ý tưởng không phải là bỏ hẳn một bên mà là lấy những gì tốt nhất của cả hai hệ hình.",
    k: [
      "Các lệnh trong pipe chạy đồng thời, mỗi lệnh đọc stream đầu ra của lệnh trước ngay khi có dữ liệu",
      "Java 8 rời khỏi hướng đối tượng cổ điển vốn tập trung vào biến đổi các giá trị sẵn có",
      "Hướng về functional-style programming: tách điều muốn làm khỏi cách thực hiện",
    ],
  },
  "mj-w1-2": {
    a: "Giá trị hạng nhất là thứ chương trình thao tác và truyền đi được trong lúc chạy: giá trị primitive như `42` và tham chiếu tới đối tượng, mà mảng cũng là đối tượng nên thuộc nhóm này. Phương thức và class chỉ giúp diễn đạt cấu trúc của giá trị (phương thức dùng để định nghĩa class, class được khởi tạo để tạo ra giá trị) nhưng bản thân chúng không phải giá trị và không truyền đi được lúc runtime, nên là công dân hạng hai. Trong bản lọc file ẩn bằng `new FileFilter() {...}` chỉ có ba dòng thực sự có ý nghĩa, và sách gọi đó là ba dòng tối nghĩa vì phương thức `isHidden` đã có sẵn mà vẫn phải bọc nó vào một class `FileFilter` dài dòng rồi khởi tạo class đó, chỉ bởi trước Java 8 không có cách nào truyền thẳng phương thức.",
    k: [
      "Hạng nhất là thứ truyền đi được lúc chương trình chạy: primitive và tham chiếu đối tượng, kể cả mảng",
      "Phương thức và class không phải giá trị, không truyền đi được lúc runtime nên là hạng hai",
      "Đúng ba dòng có ý nghĩa trong bản dùng `FileFilter`",
      "Tối nghĩa vì phải bọc `isHidden` có sẵn vào một class rồi khởi tạo nó",
    ],
  },
  "mj-w1-3": {
    a: "Thêm `stream` vào interface `Collection` như một phương thức thường nghĩa là mọi class cụ thể cài đặt interface đó đều phải cung cấp phần cài đặt cho nó, trong khi nhiều framework collection thay thế ngoài JDK cũng cài đặt các interface của Collections API và người thiết kế ngôn ngữ không kiểm soát được chúng. Chỉ sửa `ArrayList` thì mọi phần cài đặt `Collection` còn lại đều thiếu phương thức bắt buộc, và sách gọi đó là cơn ác mộng cho người dùng; **default method** ra đời để tiến hoá interface đã công bố mà không phá vỡ các phần cài đặt hiện có. Câu \"sai lầm tỷ đô\" là của Tony Hoare, nói tại QCon London 2009 về việc ông phát minh ra tham chiếu null năm 1965, thứ ông đưa vào đơn giản vì nó quá dễ cài đặt.",
    k: [
      "Thêm phương thức vào interface buộc mọi class cài đặt nó phải cung cấp phần cài đặt",
      "Các framework collection thay thế nằm ngoài tầm kiểm soát của người thiết kế Java nên sẽ bị phá vỡ",
      "Default method là lối thoát để tiến hoá interface đã công bố",
      "Tony Hoare, nói về việc phát minh tham chiếu null năm 1965",
    ],
  },
  "mj-w1-4": {
    a: "Nỗ lực thứ hai vi phạm nguyên tắc **DRY** (don't repeat yourself): khi thêm bộ lọc theo trọng lượng bên cạnh bộ lọc theo màu, phần lớn phần cài đặt duyệt qua kho hàng và áp tiêu chí lên từng quả táo bị nhân bản, nên muốn đổi cách duyệt để cải thiện hiệu năng thì phải sửa tất cả các phương thức thay vì chỉ một. Ở nỗ lực thứ tư, phần code duy nhất thực sự quan trọng là phần cài đặt của phương thức `test` trong đối tượng `ApplePredicate`, vì chính nó định nghĩa hành vi mới cho `filterApples`. Do `filterApples` chỉ nhận được đối tượng nên biểu thức boolean ấy vẫn phải bọc trong một đối tượng, và đó là sự dài dòng mà anonymous class rồi lambda sẽ gỡ dần.",
    k: [
      "Vi phạm DRY: code duyệt kho hàng và áp tiêu chí bị nhân bản giữa các phương thức lọc",
      "Đổi cách duyệt thì phải sửa mọi phương thức thay vì một chỗ",
      "Phần quan trọng duy nhất là thân phương thức `test` của `ApplePredicate`",
      "Vẫn phải bọc biểu thức boolean trong một đối tượng vì `filterApples` chỉ nhận đối tượng",
    ],
  },
  "mj-w2-1": {
    a: "`() -> {}` hợp lệ: lambda không tham số, thân rỗng, trả về `void`. `(String s) -> { \"Iron Man\"; }` không hợp lệ vì `\"Iron Man\"` là một biểu thức chứ không phải câu lệnh nên không thể đứng một mình trong khối; sửa bằng cách bỏ cặp ngoặc nhọn và dấu chấm phẩy thành `(String s) -> \"Iron Man\"`, hoặc thêm `return` tường minh thành `(String s) -> { return \"Iron Man\"; }`. Nhà thiết kế đã cân nhắc thêm function type nhưng chọn functional interface vì nó ăn khớp tự nhiên mà không làm tăng độ phức tạp của ngôn ngữ, vì lập trình viên Java vốn quen với interface chỉ có một phương thức trừu tượng, và quan trọng nhất là các functional interface như `Comparator`, `Runnable` đã được dùng rộng rãi từ trước Java 8 nên code cũ dùng được lambda mà không phải đổi API.",
    k: [
      "`() -> {}` hợp lệ; lambda `{ \"Iron Man\"; }` sai vì thân khối chứa biểu thức chứ không phải câu lệnh",
      "Sửa: bỏ ngoặc nhọn và chấm phẩy, hoặc thêm `return` trong khối",
      "Functional interface không làm ngôn ngữ phức tạp thêm và đã quen thuộc với lập trình viên",
      "Lý do chính: interface một phương thức trừu tượng đã dùng rộng rãi từ trước, không cần đổi API",
    ],
  },
  "mj-w2-2": {
    a: "Lambda truyền cho `processFile` gọi `br.readLine()`, thứ có thể ném `IOException` là một checked exception, trong khi phương thức `apply` của `Function<BufferedReader, String>` không khai báo `throws` nào; không functional interface có sẵn nào cho phép ném checked exception. Vì thế phải tự khai `BufferedReaderProcessor` với phương thức `String process(BufferedReader b) throws IOException`, vừa khớp chữ ký `BufferedReader -> String` vừa cho phép ném `IOException`; lựa chọn còn lại là bọc thân lambda trong một khối `try/catch`. Function descriptor `(int, int) -> int` ứng với `IntBinaryOperator`, bản chuyên biệt hoá cho primitive của `BinaryOperator<T>`, có phương thức trừu tượng duy nhất là `applyAsInt`.",
    k: [
      "`readLine` ném checked exception `IOException`, mà `Function.apply` không khai báo `throws`",
      "Không functional interface có sẵn nào cho ném checked exception: tự khai interface có `throws` hoặc bọc `try/catch`",
      "`(int, int) -> int` là `IntBinaryOperator` với phương thức `applyAsInt`",
    ],
  },
  "mj-w2-3": {
    a: "Có một quy tắc đặc biệt về tính tương thích với `void`: nếu thân lambda là một biểu thức-câu lệnh (statement expression) như lời gọi `list.add(s)` thì nó tương thích với function descriptor trả về `void`, miễn danh sách tham số cũng tương thích. Vì vậy cùng lambda đó vừa khớp `Predicate<String>` (`String -> boolean`, dùng giá trị `boolean` mà `add` trả về) vừa khớp `Consumer<String>` (`String -> void`, giá trị trả về bị bỏ qua). Khi hai overload nhận hai functional interface có cùng function descriptor, ví dụ `execute(Runnable)` và `execute(Action)`, lời gọi `execute(() -> {})` là mơ hồ; khử bằng cách ép kiểu lambda để cung cấp target type tường minh, chẳng hạn `execute((Action) () -> {});`.",
    k: [
      "Quy tắc tương thích với void: thân là biểu thức-câu lệnh thì khớp cả descriptor trả về `void`",
      "Với `Predicate` giá trị `boolean` của `add` được dùng, với `Consumer` nó bị bỏ qua",
      "Khử mơ hồ overload bằng ép kiểu lambda sang functional interface mong muốn, ví dụ `(Action) () -> {}`",
    ],
  },
  "mj-w2-4": {
    a: "`String::substring` thuộc loại thứ hai: method reference tới một phương thức thể hiện của một kiểu bất kỳ, trong đó đối tượng nhận lời gọi (`str`) được cung cấp dưới dạng một tham số của lambda, tham số còn lại (`i`) thành đối số của phương thức. Loại 3 chỉ dùng khi lambda gọi phương thức trên một đối tượng bên ngoài đã tồn tại sẵn, như `expensiveTransaction::getValue` hay `this::isValidName`; ở đây không có đối tượng `String` có sẵn nào đứng trước dấu `::` nên không phải loại 3. `thenComparing` cung cấp một `Comparator` thứ hai và nó chỉ có tác dụng khi hai đối tượng được xem là bằng nhau theo `Comparator` ban đầu, ví dụ hai quả táo cùng cân nặng thì mới xét tiếp tới quốc gia xuất xứ.",
    k: [
      "Loại 2: phương thức thể hiện của một kiểu bất kỳ, đối tượng nhận lời gọi là tham số của lambda",
      "Loại 3 cần một đối tượng bên ngoài đã tồn tại, như `expensiveTransaction::getValue`",
      "`thenComparing` chỉ được dùng tới khi Comparator đầu coi hai đối tượng là bằng nhau",
    ],
  },
  "mj-w3-1": {
    a: "Trình phát video có thể không đủ bộ nhớ để đệm toàn bộ stream vào bộ nhớ dưới dạng một collection, và thời gian khởi động sẽ tệ khủng khiếp nếu phải đợi tới khi khung hình cuối cùng xuất hiện mới bắt đầu chiếu. Đó chính là khác biệt về thời điểm tính toán: collection (đĩa DVD) chứa sẵn toàn bộ dữ liệu, còn stream chỉ cần tải trước vài khung hình so với vị trí đang xem, giá trị được tính theo yêu cầu. Một khi đã chọn external iteration bằng cách viết for-each thì người viết đã tự cam kết sẽ tự mình quản lý mọi thứ liên quan tới song song hoá, trên thực tế nghĩa là hoặc hẹn một ngày nào đó sẽ song song hoá, hoặc lao vào một trận chiến dài với task và `synchronized`; internal iteration thì để thư viện xử lý song song hoặc theo thứ tự tối ưu hơn một cách trong suốt.",
    k: [
      "Không đủ bộ nhớ để đệm toàn bộ stream thành một collection",
      "Thời gian khởi động quá tệ nếu phải chờ tới khung hình cuối mới chiếu",
      "Viết for-each là tự cam kết tự quản lý mọi việc song song hoá",
    ],
  },
  "mj-w3-2": {
    a: "Không in ra gì cả. Các intermediate operation như `filter` và `map` là lười (lazy): chúng chỉ trả về một stream khác và không thực hiện bất kỳ xử lý nào cho tới khi một terminal operation được gọi trên pipeline, nên các lambda chứa `System.out.println` không hề được gọi. Sở dĩ như vậy là vì các intermediate operation thường có thể được gộp lại và xử lý trong một lượt duy nhất bởi terminal operation. Trong quiz 4.2, tiêu chí phân loại là kiểu trả về: `count` trả về một `long`, tức một giá trị không phải stream, nên nó là terminal operation và khởi động việc xử lý pipeline; `limit` (cũng như `filter`, `distinct`) trả về một stream khác để nối tiếp, nên là intermediate operation.",
    k: [
      "Không in gì vì intermediate operation lười, chưa xử lý cho tới khi có terminal operation",
      "Lười để các thao tác trung gian được gộp và xử lý trong một lượt bởi thao tác kết thúc",
      "`count` trả về `long` (không phải stream) nên là terminal; `limit` trả về stream nên là intermediate",
    ],
  },
  "mj-w3-3": {
    a: "`dropWhile` là phần bù của `takeWhile`: nó vứt bỏ các phần tử ở đầu stream chừng nào predicate còn đúng, rồi ngừng vứt ngay tại phần tử đầu tiên mà predicate sai và trả về toàn bộ các phần tử còn lại, kể cả khi phần còn lại là vô hạn. Với `specialMenu` đã sắp theo calo, `dropWhile(dish -> dish.getCalories() < 320)` bỏ seasonal fruit và prawns, giữ lại rice, chicken, french fries (câu mô tả bằng lời trong sách ghi ngược hai chữ true/false so với chính ví dụ này). Còn `limit` vẫn hoạt động trên stream không có thứ tự, nhưng khi source là một `Set` thì các phần tử không có thứ tự xác định nào để cắt theo, nên `limit(n)` chỉ bảo đảm trả về không quá n phần tử chứ không cho phép giả định đó là những phần tử nào hay chúng xếp theo thứ tự nào.",
    k: [
      "Vứt các phần tử ở đầu stream chừng nào predicate còn đúng",
      "Ngừng ở phần tử đầu tiên predicate sai và trả về toàn bộ phần còn lại, kể cả vô hạn",
      "Source là `Set` không có thứ tự xác định nên kết quả của `limit` không mang thứ tự nào để dựa vào",
    ],
  },
  "mj-w3-4": {
    a: "Khi không có giá trị khởi tạo, `reduce` không có gì để trả về nếu stream không chứa phần tử nào: `reduce((a, b) -> a + b)` trên stream rỗng không thể cho ra một tổng. Vì thế kết quả được bọc trong `Optional<Integer>` để chỉ ra rằng giá trị có thể vắng mặt; bản có giá trị khởi tạo như `reduce(0, Integer::sum)` thì luôn trả về được ít nhất chính giá trị đó. Có cả `findFirst` lẫn `findAny` là vì tính song song: tìm phần tử đầu tiên theo encounter order bị ràng buộc nhiều hơn khi chạy song song, còn `findAny` được phép trả về một phần tử tuỳ ý nên ít ràng buộc hơn với parallel stream. Do đó khi không quan tâm phần tử nào được trả về thì nên dùng `findAny`.",
    k: [
      "Stream rỗng mà không có giá trị khởi tạo thì không có kết quả để trả về, nên bọc trong `Optional`",
      "`findFirst` phải tôn trọng encounter order nên bị ràng buộc nhiều hơn khi chạy song song",
      "`findAny` trả về phần tử tuỳ ý, ít ràng buộc hơn; dùng khi không quan tâm phần tử nào",
    ],
  },
  "mj-w3-5": {
    a: "`sum` có một giá trị mặc định tự nhiên là 0, nhưng với `max` thì 0 là một kết quả sai: nếu trả về 0 sẽ không phân biệt được giữa stream không có phần tử nào và stream có giá trị lớn nhất thực sự bằng 0. Vì vậy `max` của `IntStream` trả về `OptionalInt`, bản chuyên biệt hoá cho primitive của `Optional`, và nơi gọi tự quyết định giá trị mặc định, ví dụ bằng `orElse(1)`. Trong bộ ba Pythagore, mỗi giá trị `b` phải được biến thành một mảng `int[]{a, b, c}`, mà phương thức `map` của `IntStream` chỉ mong đợi một `int` khác được trả về cho mỗi phần tử. Muốn sinh ra đối tượng thì hoặc gọi `boxed()` rồi `map` trên `Stream<Integer>`, hoặc gọn hơn là dùng `mapToObj`, thứ trả về một stream có giá trị là đối tượng, ở đây là `Stream<int[]>`.",
    k: [
      "0 là kết quả sai cho `max`: không phân biệt được stream rỗng với giá trị lớn nhất bằng 0",
      "`OptionalInt` buộc nơi gọi xử lý tường minh trường hợp không có giá trị",
      "`map` của `IntStream` chỉ cho ra `int`; bộ ba là mảng `int[]` nên cần `mapToObj` (hoặc `boxed` rồi `map`)",
    ],
  },
  "mj-w4-1": {
    a: "`reducing` một đối số là trường hợp riêng của bản ba đối số: nó lấy phần tử đầu tiên của stream làm điểm khởi đầu và dùng hàm đồng nhất làm hàm biến đổi. Trên một stream rỗng nó không có điểm khởi đầu nào nên không có gì để trả về, vì thế kết quả là một `Optional` (ví dụ `Optional<Dish>`). Bản ba đối số nhận sẵn giá trị khởi đầu, hàm biến đổi và phép kết hợp, nên với stream rỗng nó trả về được một giá trị có ý nghĩa là chính giá trị khởi đầu, không cần `Optional`. `counting()` được cài đặt bằng đúng bản ba đối số ấy: `reducing(0L, e -> 1L, Long::sum)`, tức biến mỗi phần tử thành một `Long` có giá trị 1 rồi cộng tất cả lại.",
    k: [
      "Bản một đối số dùng phần tử đầu tiên làm điểm khởi đầu, stream rỗng thì không có nên trả về `Optional`",
      "Bản ba đối số có giá trị khởi đầu để trả về khi stream rỗng",
      "`counting()` là `reducing(0L, e -> 1L, Long::sum)`",
    ],
  },
  "mj-w4-2": {
    a: "`groupingBy(f)` một đối số chỉ là cách viết tắt của `groupingBy(f, toList())`: hàm phân loại `f` cộng với downstream collector gom các phần tử cùng khoá vào một `List`. Trong Listing 6.3, `collectingAndThen(maxBy(...), Optional::get)` mở bọc kết quả của `maxBy` trong từng nhóm, và việc gọi `get` là an toàn vì collector reducing ở đây không bao giờ trả về `Optional.empty()`. Lý do là `groupingBy` chỉ thêm một khoá vào `Map` một cách lười biếng, đúng vào lần đầu tiên gặp một phần tử sinh ra khoá đó, nên nhóm nào đã tồn tại thì chắc chắn có ít nhất một phần tử để `maxBy` chọn. Một kiểu không có món nào sẽ không xuất hiện như một khoá, chứ không mang giá trị `Optional.empty()`.",
    k: [
      "`groupingBy(f)` tương đương `groupingBy(f, toList())`",
      "Khoá chỉ được thêm lười biếng khi gặp phần tử đầu tiên của nhóm, nên nhóm nào cũng có ít nhất một phần tử",
      "Vì thế `maxBy` trong nhóm không bao giờ cho `Optional.empty()` và `Optional::get` an toàn",
    ],
  },
  "mj-w4-3": {
    a: "`partitioningBy` giữ lại cả hai danh sách trong cùng một `Map` khoá `Boolean`: nhóm thoả predicate nằm dưới khoá `true`, nhóm còn lại dưới khoá `false`, chỉ cần `get(false)` là có danh sách món không chay. Thay bằng `filter` thì mất chính điều đó: phải dùng hai phép lọc riêng biệt, một với predicate và một với phủ định của nó, và cũng mất khả năng truyền collector thứ hai để xử lý tiếp từng phân hoạch. Quiz 6.2 câu 1 lồng `partitioningBy(d -> d.getCalories() > 500)` vào trong `partitioningBy(Dish::isVegetarian)`, cho ra một `Map` hai tầng đều mang khoá `Boolean`: `{false={false=[chicken, prawns, salmon], true=[pork, beef]}, true={false=[rice, season fruit], true=[french fries, pizza]}}`.",
    k: [
      "Mất việc có sẵn cả hai danh sách (`true` và `false`) trong một `Map` từ một lần collect",
      "Phải tự viết hai phép lọc: một với predicate, một với phủ định của nó",
      "Quiz 6.2 câu 1 cho `Map` hai tầng khoá `Boolean`: chay hay không, rồi trên 500 calo hay không",
    ],
  },
  "mj-w4-4": {
    a: "`ToListCollector` mang cờ `CONCURRENT` (và `IDENTITY_FINISH`) nhưng không mang `UNORDERED`, mà một collector `CONCURRENT` không đồng thời là `UNORDERED` thì chỉ thực hiện reduction song song được khi áp lên một nguồn dữ liệu không có thứ tự. Vì thế stream chỉ thật sự được xử lý song song khi nguồn dữ liệu bên dưới của nó là unordered; với stream có thứ tự, thứ tự phải được giữ nguyên trong `List` kết quả. Về hiệu năng, bản dùng `partitioningBy` chạy nhanh nhất 4716 mili giây còn collector tuỳ biến 3201 mili giây, tức cải thiện khoảng 32%. Có được là nhờ collector tuỳ biến truy cập được kết quả từng phần của quá trình thu thập, tức danh sách các số nguyên tố đã tìm được trong accumulator, để chỉ chia thử số ứng viên cho các số nguyên tố; collector định nghĩa sẵn không cho quyền truy cập đó.",
    k: [
      "Chỉ song song thật khi nguồn dữ liệu bên dưới không có thứ tự, vì collector không phải `UNORDERED`",
      "Nhanh hơn khoảng 32% (4716 so với 3201 mili giây)",
      "Nhờ truy cập được kết quả từng phần: danh sách số nguyên tố đã tìm thấy trong accumulator",
    ],
  },
  "mj-w5-1": {
    a: "Lời gọi `parallel` hoặc `sequential` cuối cùng trong chuỗi là lời gọi thắng thế, và nó ảnh hưởng tới toàn bộ pipeline chứ không riêng đoạn đứng gần nó: không thể cho một phần pipeline chạy song song còn phần khác chạy tuần tự bằng cách xen kẽ hai lời gọi này, vì chúng không biến đổi stream mà chỉ đặt một cờ boolean bên trong. `LongStream.rangeClosed` hơn `Stream.iterate` ở hai điểm. Thứ nhất, nó làm việc trực tiếp trên các số primitive `long` nên không có overhead boxing và unboxing. Thứ hai, nó tạo ra các khoảng số vốn dễ dàng được chia thành các khối độc lập, ví dụ 1–20 thành 1–5, 6–10, 11–15 và 16–20, trong khi `iterate` về bản chất là tuần tự vì đầu vào của mỗi lần áp dụng hàm phụ thuộc kết quả lần trước.",
    k: [
      "Lời gọi `parallel`/`sequential` cuối cùng thắng và áp cho toàn bộ pipeline",
      "`rangeClosed` làm việc trên primitive `long`, không tốn boxing và unboxing",
      "`rangeClosed` sinh khoảng số dễ chia thành các khối độc lập, `iterate` thì tuần tự về bản chất",
    ],
  },
  "mj-w5-2": {
    a: "`invoke` của `ForkJoinPool` là điểm khởi động dành cho code tuần tự: chỉ code tuần tự mới nên dùng nó để bắt đầu quá trình tính toán song song, còn bên trong một `RecursiveTask` thì nên luôn gọi trực tiếp `compute` hoặc `fork`. Với mảng 10 triệu phần tử và ngưỡng ngừng chia là 10.000 phần tử, `ForkJoinSumCalculator` fork ít nhất 1.000 subtask, nghe có vẻ lãng phí trên máy chỉ có bốn nhân. Nhưng fork nhiều task chi tiết nói chung lại là lựa chọn thắng lợi, vì trong thực tế thời gian mỗi subtask tiêu tốn có thể chênh nhau rất lớn (phân hoạch kém, đĩa chậm, phải phối hợp với dịch vụ ngoài). Nhờ **work stealing**, thread nào hết việc sẽ lấy task từ đuôi hàng đợi của thread khác, nên có nhiều task nhỏ thay vì vài task lớn giúp cân bằng khối lượng công việc giữa các worker thread và giữ mọi nhân đều bận.",
    k: [
      "`invoke` chỉ để code tuần tự khởi động tính toán song song; trong task gọi thẳng `compute` hoặc `fork`",
      "10 triệu phần tử với ngưỡng 10.000 cho ít nhất 1.000 subtask",
      "Thời gian các subtask thực tế chênh lệch lớn nên cần nhiều task nhỏ để chia lại",
      "Work stealing: thread rảnh lấy task từ đuôi hàng đợi của thread khác, giúp cân bằng tải",
    ],
  },
  "mj-w5-3": {
    a: "`trySplit` trả về `null` khi `Spliterator` thấy phần dữ liệu nó đang giữ không cần hoặc không thể chia tiếp; trong `WordCounterSpliterator` đó là lúc số `Character` còn lại nằm dưới giới hạn 10. Framework cứ gọi `trySplit` đệ quy trên từng `Spliterator` cho tới khi nhận về `null`, và hiểu đó là tín hiệu cấu trúc dữ liệu này không còn chia được nữa; quá trình chia kết thúc khi mọi `Spliterator` đều đã trả về `null` cho một lời gọi `trySplit`. `WordCounter` được cố ý viết thành class immutable để việc tích luỹ trạng thái có thể được song song hoá ở bước tiếp theo: `accumulate` không sửa đối tượng hiện tại mà tạo ra một `WordCounter` mới với trạng thái mới cho mỗi `Character`, còn `combine` gộp hai kết quả bộ phận thành một đối tượng mới, nên các thread không cùng sửa một trạng thái dùng chung.",
    k: [
      "Trả về `null` khi phần dữ liệu đã đủ nhỏ hoặc không chia tiếp được (ví dụ dưới 10 `Character`)",
      "Framework hiểu `null` là hết chia được và ngừng gọi `trySplit` trên Spliterator đó",
      "`WordCounter` immutable có chủ đích để việc tích luỹ có thể song song hoá",
      "`accumulate` và `combine` trả về `WordCounter` mới thay vì sửa trạng thái cũ",
    ],
  },
  "mj-w5-4": {
    a: "`Set.of` ném `IllegalArgumentException` (thông báo `duplicate element: Olivia`) vì ngoại lệ này phản ánh đúng bản hợp đồng mà các set thực thi: tính duy nhất của các phần tử chúng chứa. Một phần tử trùng vi phạm hợp đồng đó nên bị từ chối thẳng ngay lúc tạo, thay vì bị âm thầm bỏ đi. Với `computeIfPresent`, hàm chỉ được gọi khi khoá có mặt trong `Map` và giá trị hiện tại khác `null`; nếu hàm sinh ra giá trị lại trả về `null` thì ánh xạ hiện tại bị xoá khỏi `Map`. Sách coi đây là một điểm tinh tế cần biết chứ không phải cách nên dùng để xoá: khi cần xoá một ánh xạ thì phiên bản overload của `remove` phù hợp hơn.",
    k: [
      "Ngoại lệ phản ánh hợp đồng của set: các phần tử phải duy nhất",
      "Hàm của `computeIfPresent` trả về `null` thì ánh xạ hiện tại bị xoá khỏi `Map`",
      "Muốn xoá ánh xạ thì nên dùng overload của `remove`",
    ],
  },
  "mj-w6-1": {
    a: "So với bản có `isLoggable`, bản `logger.log(Level.FINER, \"Problem: \" + generateDiagnostic())` sửa được hai điều: code không còn bị rối bởi các phép kiểm tra `if` trước mỗi lần ghi log, và trạng thái của logger (nó hỗ trợ mức nào) không còn bị phơi bày ra code phía client, vì `log` tự kiểm tra mức bên trong. Vấn đề còn sót là thông điệp log luôn luôn được tính toán, kể cả khi logger không bật cho mức đó; cách chữa là overload nhận `Supplier<String>` để trì hoãn việc dựng thông điệp: `logger.log(Level.FINER, () -> \"Problem: \" + generateDiagnostic())`. Bản Factory dùng `Map<String, Supplier<Product>>` không mở rộng tốt khi constructor cần nhiều đối số: `Supplier` không nhận đối số nào, nên với ba đối số phải tự tạo một functional interface đặc biệt như `TriFunction<T, U, V, R>` và chữ ký của `Map` trở nên phức tạp hơn.",
    k: [
      "Hết các phép kiểm tra `if` và không còn phơi bày trạng thái logger cho client",
      "Còn sót: thông điệp luôn được tính dù mức log không bật; chữa bằng overload nhận `Supplier<String>`",
      "Factory bằng `Supplier` không nhận đối số; ba đối số cần tự khai `TriFunction`, chữ ký `Map` phức tạp hơn",
    ],
  },
  "mj-w6-2": {
    a: "Lambda expression không có tên, nên compiler phải tự bịa ra một cái tên để tham chiếu tới nó, và cái tên đó hiện ra trong stack trace; ở ví dụ là `lambda$main$0`. Tên này không hề trực quan, và sẽ gây rắc rối với những class lớn chứa nhiều lambda expression, vì nhìn stack trace khó biết lỗi phát sinh từ lambda nào. Về soi pipeline: `forEach` là thao tác kết thúc, sau khi gọi nó toàn bộ stream đã bị tiêu thụ nên chỉ thấy được kết quả cuối. `peek` thì thực thi một hành động lên từng phần tử khi phần tử đó được tiêu thụ nhưng không tiêu thụ toàn bộ stream; nó chuyển tiếp phần tử sang phép toán kế tiếp, nên có thể chèn nhiều `peek` vào giữa `map`, `filter`, `limit` để in giá trị trung gian trước và sau mỗi phép toán.",
    k: [
      "Lambda không có tên nên compiler tự sinh tên như `lambda$main$0` để tham chiếu",
      "Tên không trực quan, khó lần ra lambda nào khi class lớn chứa nhiều lambda",
      "`forEach` tiêu thụ toàn bộ stream; `peek` chuyển tiếp phần tử sang phép toán kế tiếp",
    ],
  },
  "mj-w6-3": {
    a: "Trong Listing 10.1, code đọc file theo từng dòng nằm rải ở ba chỗ: nơi `FileReader` được tạo ra, điều kiện thứ hai của vòng lặp `while` (`line != null`, kiểm tra file đã kết thúc hay chưa), và cuối vòng lặp `while`, nơi đọc dòng tiếp theo. Sách dùng điều đó để chỉ ra sự thiếu phân tách mối quan tâm của phong cách mệnh lệnh. Viết internal DSL bằng Java thuần vẫn đáng chọn vì: công sức học các pattern để dựng DSL Java là khiêm tốn so với học một ngôn ngữ mới; DSL được biên dịch cùng phần code còn lại nên không phát sinh chi phí build để tích hợp trình biên dịch thứ hai; đội không phải làm quen ngôn ngữ hay công cụ lạ; người dùng DSL có đầy đủ hỗ trợ của IDE Java như tự động hoàn thành code và refactoring; và nhiều DSL viết bằng Java thuần kết hợp được với nhau mà không gặp vấn đề gì.",
    k: [
      "Ba chỗ: tạo `FileReader`, điều kiện thứ hai của `while`, lệnh đọc dòng kế ở cuối vòng lặp",
      "Java thuần: ít công học, biên dịch cùng code còn lại, không thêm chi phí build hay ngôn ngữ mới cho đội",
      "Được IDE Java hỗ trợ đầy đủ và dễ kết hợp nhiều DSL với nhau",
    ],
  },
  "mj-w6-4": {
    a: "Hai trade builder khác nhau (`TradeBuilder` do `buy()`/`sell()` trả về, và `TradeBuilderWithStock` chỉ có phương thức `at()`, với `StockBuilder` nằm giữa) nhằm buộc người dùng DSL gọi các phương thức của fluent API theo một trình tự định trước, bảo đảm một trade đã được cấu hình đúng trước khi bắt đầu tạo trade tiếp theo. Mỗi builder chỉ lộ ra bước kế tiếp hợp lệ, nên không thể đặt giá khi chưa chọn cổ phiếu và thị trường. Ở Listing 10.16, `TaxCalculator` chỉ còn một trường là `taxFunction` kiểu `DoubleUnaryOperator`: hàm áp lên giá trị ròng của order để cộng gộp mọi loại thuế đã cấu hình. Giá trị khởi đầu của nó là hàm đồng nhất `d -> d`, tức chưa có thuế nào nên giá trị cuối bằng đúng giá trị ròng; mỗi lời gọi `with(f)` ghép thêm thuế mới bằng `taxFunction.andThen(f)`.",
    k: [
      "Hai trade builder buộc người dùng gọi fluent API theo trình tự định trước",
      "Bảo đảm một trade được cấu hình đúng trước khi bắt đầu trade tiếp theo",
      "Trường duy nhất là `taxFunction` kiểu `DoubleUnaryOperator`",
      "Khởi đầu là hàm đồng nhất `d -> d`, ghép thuế mới bằng `andThen`",
    ],
  },
  "mj-w7-1": {
    a: "Tên công ty bảo hiểm được miễn kiểm tra null vì theo kiến thức nghiệp vụ, công ty bảo hiểm cũng như mọi công ty khác bắt buộc phải có tên. Nhưng việc bỏ được phép kiểm tra cuối cùng này chỉ dựa vào hiểu biết về business domain của người viết; thực tế đó không hề được phản ánh trong các class Java mô hình hoá dữ liệu, nơi mọi trường đều là tham chiếu thường và không cho biết trường nào được phép vắng mặt. Bản dùng `Optional` sau đó sửa đúng chỗ này: trường có thể vắng mặt khai là `Optional`, còn `name` vẫn là `String`. Trong năm vấn đề của null, vấn đề cuối cùng nói về lỗ hổng trong hệ thống kiểu: null không mang theo kiểu hay bất kỳ thông tin nào nên có thể được gán cho bất kỳ kiểu tham chiếu nào, và khi nó lan sang phần khác của hệ thống thì không còn manh mối gì về việc ban đầu nó đáng lẽ phải là cái gì.",
    k: [
      "Miễn kiểm tra vì nghiệp vụ quy định công ty nào cũng bắt buộc có tên",
      "Kiến thức đó chỉ nằm trong đầu người viết, không được phản ánh trong các class mô hình dữ liệu",
      "Lỗ hổng hệ thống kiểu: null không mang kiểu nên gán được cho mọi kiểu tham chiếu",
      "Khi null lan đi thì mất dấu nó vốn đáng lẽ là gì",
    ],
  },
  "mj-w7-2": {
    a: "`Optional` không cài đặt `Serializable` vì nó không được thiết kế để dùng làm kiểu của trường: theo Brian Goetz, mục đích của nó chỉ là hỗ trợ thành ngữ optional-return. Hệ quả là dùng `Optional` làm trường trong domain model có thể làm hỏng những công cụ hay framework đòi hỏi một mô hình serializable. Khi vẫn cần domain model serializable, sách gợi ý giữ trường ở kiểu thường và ít nhất cung cấp một phương thức truy cập giá trị có thể vắng mặt dưới dạng optional, ví dụ `getCarAsOptional()` trả về `Optional.ofNullable(car)`. `orElseGet` là bản lười của `orElse` vì supplier chỉ được gọi khi optional rỗng, nên nó hơn ở hai tình huống: khi việc tạo giá trị mặc định tốn nhiều thời gian (dùng để hiệu quả hơn), và khi cần bảo đảm supplier chỉ chạy nếu optional rỗng (lúc đó dùng `orElseGet` là thiết yếu).",
    k: [
      "`Optional` không được thiết kế làm kiểu của trường, chỉ nhằm hỗ trợ thành ngữ optional-return",
      "Giữ trường kiểu thường và thêm getter trả về `Optional.ofNullable(...)`",
      "`orElseGet` lười: dùng khi giá trị mặc định tốn thời gian tạo",
      "Và khi supplier chỉ được phép chạy nếu optional rỗng",
    ],
  },
  "mj-w7-3": {
    a: "Đối số thứ hai của `ofEpochSecond` là phần điều chỉnh nanosecond cho số giây đã truyền, và factory này điều chỉnh nó sao cho phần nanosecond được lưu luôn nằm trong khoảng từ 0 đến 999.999.999. Một tỷ nanosecond đúng bằng một giây, nên `ofEpochSecond(2, 1_000_000_000)` là một giây sau mốc 2 giây, còn `ofEpochSecond(4, -1_000_000_000)` là một giây trước mốc 4 giây: cả hai đều thành 3 giây và 0 nanosecond, trùng với `Instant.ofEpochSecond(3)`. `Period.of(2, 6, 1)` mô hình hoá một lượng thời gian theo năm, tháng và ngày, ở đây là hai năm, sáu tháng, một ngày, và hiệu giữa hai `LocalDate` được tính bằng `Period.between`. `Duration` thì biểu diễn lượng thời gian đo bằng giây và nanosecond, dùng cho `LocalTime`, `LocalDateTime` hay `Instant`, và không nhận `LocalDate`.",
    k: [
      "Đối số thứ hai là phần điều chỉnh nanosecond, được chuẩn hoá về khoảng 0 đến 999.999.999",
      "Cả hai lời gọi đều thành 3 giây 0 nanosecond, bằng `Instant.ofEpochSecond(3)`",
      "`Period` tính theo năm, tháng, ngày: hai năm, sáu tháng, một ngày",
      "`Duration` đo bằng giây và nanosecond, không dùng được với `LocalDate`",
    ],
  },
  "mj-w7-4": {
    a: "`TemporalAdjuster` là functional interface với phương thức `adjustInto(Temporal)`, nên lambda viết trực tiếp phải làm việc trên kiểu tổng quát `Temporal`, giống một `UnaryOperator<Temporal>`. `TemporalAdjusters.ofDateAdjuster` nhận một `UnaryOperator<LocalDate>` và trả về `TemporalAdjuster`, nhờ đó quy tắc được viết theo `LocalDate` và gán vào một biến có tên để dùng lại với `date.with(nextWorkingDay)`; sách chỉ nói làm vậy là tốt hơn, và khuyên đóng gói các adjuster hay dùng để cả nhóm tái sử dụng. Về hệ lịch, nên dùng `LocalDate` thay vì `ChronoLocalDate` vì lập trình viên hay đưa vào code những giả định không đúng trong một hệ đa lịch: rằng giá trị của ngày hoặc tháng không bao giờ lớn hơn 31, rằng một năm có 12 tháng, hay rằng một năm có số tháng cố định. `ChronoLocalDate` chỉ nên dùng khi cần bản địa hoá đầu vào hoặc đầu ra.",
    k: [
      "`ofDateAdjuster` nhận `UnaryOperator<LocalDate>` và trả về một `TemporalAdjuster`",
      "Lambda được viết theo `LocalDate` thay vì kiểu tổng quát `Temporal`, và dùng lại được",
      "Giả định sai: ngày hay tháng không quá 31, năm có 12 tháng, số tháng trong năm cố định",
      "`ChronoLocalDate` chỉ dùng khi bản địa hoá đầu vào hoặc đầu ra",
    ],
  },
  "mj-w8-1": {
    a: "Thêm một phương thức trừu tượng vào interface đã phát hành phá **tương thích mã nguồn**: các class cài đặt hiện có sẽ không biên dịch lại được vì thiếu phần cài đặt cho phương thức mới. Nó vẫn giữ tương thích nhị phân, vì các file class đang có vẫn liên kết và chạy được chừng nào phương thức mới không được gọi, và giữ tương thích hành vi, vì chương trình cũ không bao giờ gọi phương thức đó nên với cùng đầu vào vẫn cho cùng hành vi. Cái bẫy là hễ ai gọi phương thức mới trên một class cũ thì nhận `AbstractMethodError` lúc chạy. Ở quiz 13.1, copy-paste `removeIf` vào từng class cụ thể của Collections API là cách gây xáo trộn nhất: cùng một đoạn code bị nhân bản khắp nơi mà class của người dùng nằm ngoài API vẫn không có nó; trong khi mọi collection đều implement `java.util.Collection`, nên một default method ở đó cho tất cả dùng chung theo cách tương thích mã nguồn.",
    k: [
      "Phá tương thích mã nguồn: class cài đặt cũ không biên dịch lại được",
      "Giữ tương thích nhị phân và tương thích hành vi chừng nào phương thức mới không được gọi",
      "Copy-paste là nhân bản code vào mọi class mà vẫn bỏ sót class của người dùng",
      "Một default method trong `Collection` cho mọi class cài đặt dùng chung, tương thích mã nguồn",
    ],
  },
  "mj-w8-2": {
    a: "Khi `D` là abstract class khai lại `hello` thành phương thức trừu tượng, khai báo trong superclass được ưu tiên theo quy tắc 1 (class hoặc superclass thắng interface), mà khai báo đó lại không có thân. Vì vậy `C extends D implements B, A` buộc phải tự mình cài đặt `hello`, ngay cả khi các phần cài đặt mặc định vẫn tồn tại ở `A` và `B` trong cây phân cấp. Để chọn tường minh phần cài đặt của `B`, trong `C` override `hello` và ở thân của nó viết `B.super.hello();`, theo cú pháp `X.super.m(...)` mà Java 8 đưa vào, trong đó `X` là super-interface có phương thức muốn gọi. Cũng cú pháp này dùng để khử nhập nhằng khi `C implements B, A` mà hai interface không cái nào cụ thể hơn, trường hợp compiler báo lỗi `inherits unrelated defaults`.",
    k: [
      "`C` buộc phải tự cài đặt `hello` vì khai báo trừu tượng ở superclass `D` được ưu tiên hơn default method",
      "Default method ở `A` hay `B` không cứu được dù vẫn còn trong cây phân cấp",
      "Viết `B.super.hello();` trong thân `hello` của `C`, theo cú pháp `X.super.m(...)`",
    ],
  },
  "mj-w8-3": {
    a: "`--module-path` chỉ định những module nào khả dụng để nạp, còn đối số `--classpath` làm cho các file class trở nên khả dụng: đơn vị của bên này là module có khai báo trong `module-info`, của bên kia là một túi class phẳng không có khai báo phụ thuộc. `sun.misc.Unsafe` là API nội bộ của JDK, chưa bao giờ được dự định để lộ ra bên ngoài, nhưng do khả năng encapsulation yếu kém của ngôn ngữ, không gì ngăn code bên ngoài dùng nó, và nó được rất nhiều thư viện sử dụng, trong đó có Spring, Netty và Mockito. Hệ quả là việc phát triển tiếp những API nội bộ như vậy mà không tạo ra thay đổi gây mất tương thích trở nên cực kỳ khó khăn, và đó là một động lực để thiết kế Java Module System với encapsulation mạnh hơn.",
    k: [
      "`--module-path` khai các module khả dụng để nạp; `--classpath` khai các file class",
      "`Unsafe` là API nội bộ không dành cho bên ngoài nhưng vẫn bị Spring, Netty, Mockito dùng",
      "Encapsulation yếu nên không ngăn được, khiến JDK khó đổi API nội bộ mà không phá tương thích",
    ],
  },
  "mj-w8-4": {
    a: "Khi module được require (ví dụ `com.iteratrlearning.ui`) trả về các kiểu thuộc một module khác mà chính nó require (`com.iteratrlearning.core`), module dùng nó sẽ phải khai lại `requires com.iteratrlearning.core` thì mới dùng được các kiểu đó, rất phiền toái. Sửa thành `requires transitive com.iteratrlearning.core` trong khai báo của `ui` thì bất kỳ module nào phụ thuộc vào `ui` cũng tự động đọc được `core`. Từ Java 9, reflection vào trạng thái private không còn được cho phép theo mặc định, nên muốn công cụ ORM như Hibernate soi được thì phải mở module cho reflection: khai bổ từ `open` trên cả module (`open module ... { }`), hoặc dùng mệnh đề `opens` để mở từng package riêng lẻ, có thể kèm `to` để giới hạn những module được phép truy cập bằng reflection.",
    k: [
      "Không phải khai lại `requires` tới module mà module trung gian trả kiểu về",
      "`requires transitive` cho mọi module phụ thuộc tự động đọc được module được kéo theo",
      "Reflection bị chặn mặc định từ Java 9; mở bằng `open module` hoặc `opens` từng package (có thể `opens ... to`)",
    ],
  },
  "mj-w9-1": {
    a: "Thread của Java truy cập trực tiếp thread của hệ điều hành, vốn tốn kém để tạo và huỷ và có số lượng giới hạn, trong khi chỉ các hardware thread mới thực sự thực thi code. Số thread Java có thể vượt số hardware thread để mọi hardware thread vẫn có việc khi một số thread đang bị chặn hoặc ngủ, nhưng con số tối ưu cho một chương trình vẫn tuỳ vào số hardware core của máy đang chạy, nên chương trình khả chuyển không được giả định trước con số đó. Intel Core i7-6900K có tám core, mỗi core hai hardware thread, tức 16 hardware thread. Với strict fork/join, việc tạo thread và lời `join()` tương ứng lồng nhau đúng đắn bên trong cấu trúc gọi-trả về: lời gọi phương thức khởi động tác vụ sẽ chờ nó xong rồi mới trả về. Phương thức asynchronous thì tạo ra thread hay tác vụ sống lâu hơn chính lời gọi đó, tiếp tục chạy đồng thời với code phía sau lời gọi.",
    k: [
      "Thread hệ điều hành đắt và có hạn, còn số việc chạy thật cùng lúc bị giới hạn bởi phần cứng",
      "i7-6900K: tám core, mỗi core hai hardware thread, tổng 16",
      "Strict fork/join: fork và `join()` lồng trong cùng lời gọi, phương thức chờ tác vụ xong mới trả về",
      "Asynchronous: tác vụ được sinh ra sống lâu hơn lời gọi phương thức đã tạo ra nó",
    ],
  },
  "mj-w9-2": {
    a: "Biểu thức `p.thenBoth(q1, q2).thenCombine(r)` diễn đạt Hình 15.7 rất súc tích, nhưng `thenBoth` và `thenCombine` không phải là một phần của các class `Function` và `BiFunction` của Java theo đúng dạng này; trên `Function` chỉ có những combinator như `compose` và `andThen`. Ý tưởng combinator đó được hiện thực với `CompletableFuture`, nơi `thenCombine` tồn tại thật. Nếu đổi ví dụ thành `r(q1(t), q2(t)) + s(x)` thì phải bọc cả năm hàm `p`, `q1`, `q2`, `r` và `s` vào Future để tối đa hoá tính đồng thời, vì giờ nhánh `p` rồi `r` có thể chạy đồng thời với `s`. Trước đó `p` và `r` không cần bọc là do hình dạng của sơ đồ box-and-channel: `p` phải được thực hiện trước mọi thứ khác còn `r` sau mọi thứ khác, nên không có gì để chạy song song với chúng.",
    k: [
      "`thenBoth` và `thenCombine` không tồn tại trên `Function` và `BiFunction` theo dạng đó",
      "Ví dụ mới phải bọc cả năm hàm `p`, `q1`, `q2`, `r`, `s` vào Future",
      "Trước đó `p` chạy trước mọi thứ và `r` sau mọi thứ nên không có gì chạy song song với chúng",
    ],
  },
  "mj-w9-3": {
    a: "Backpressure được cài đặt bằng phương thức `request(long n)` của interface `Subscription`, đối tượng mà subscriber nhận qua `onSubscribe`. Thay vì publisher gửi các mục tới với tốc độ không giới hạn qua `onNext` (mô hình push), subscriber gọi `request` để mời publisher gửi mục tiếp theo, tức chính bên nhận kéo dữ liệu về theo nhịp nó xử lý được; vì thế sách gọi đây là mô hình pull, hay reactive pull-based backpressure. Trong bốn tính chất của Reactive Manifesto, thiết kế của các interface `java.util.concurrent.Flow` phản ánh trực tiếp tính chất thứ tư: **message-driven**. Các hệ thống message-driven có API nội bộ dựa trên mô hình box-and-channel: các thành phần (hộp) chờ đầu vào để xử lý, rồi gửi kết quả dưới dạng message qua kênh tới thành phần khác, nhờ đó hệ thống trở nên responsive.",
    k: [
      "Phương thức `request()` của interface `Subscription`",
      "Subscriber chủ động yêu cầu mục tiếp theo thay vì publisher gửi không giới hạn, nên là pull",
      "`Flow` phản ánh tính chất thứ tư: message-driven",
      "Message-driven dựa trên box-and-channel: thành phần chờ đầu vào rồi gửi kết quả dưới dạng message",
    ],
  },
  "mj-w10-1": {
    a: "Thao tác chạy lâu có thể không bao giờ trả về, và phiên bản không đối số của `get` sẽ chờ vô hạn, khiến thread gọi bị block mãi. Phiên bản hai đối số nhận một timeout cùng đơn vị thời gian, chỉ định khoảng tối đa mà thread sẵn lòng chờ kết quả của Future, hết hạn thì ném `TimeoutException`; vì thế sách nói hầu như luôn nên dùng nó. Timeout chỉ cứu khỏi chờ vô hạn chứ không cho biết nguyên nhân thất bại; muốn client biết lý do thì phía cài đặt phải gọi `completeExceptionally`. Theo mặc định `supplyAsync` chạy Supplier bằng một trong các Executor trong `ForkJoinPool` và trả về một CompletableFuture được hoàn tất bất đồng bộ với giá trị của Supplier. Đổi executor bằng cách truyền một `Executor` làm đối số thứ hai cho phiên bản nạp chồng của `supplyAsync`.",
    k: [
      "`get()` không đối số chờ vô hạn nếu thao tác không bao giờ trả về",
      "`get` hai đối số nhận timeout và đơn vị thời gian, hết hạn ném `TimeoutException`",
      "`supplyAsync` mặc định chạy Supplier trên `ForkJoinPool`",
      "Đổi bằng cách truyền `Executor` làm đối số thứ hai",
    ],
  },
  "mj-w10-2": {
    a: "Pool ở Listing 16.12 dùng daemon thread vì một chương trình Java không thể kết thúc trong khi còn một thread bình thường đang thực thi: chỉ cần một thread sót lại đang chờ một sự kiện không bao giờ được thoả mãn là có vấn đề. Thread được đánh dấu daemon bằng `setDaemon(true)` thì có thể bị giết khi chương trình kết thúc, nên không cản việc thoát. Lựa chọn này không phải trả giá gì về tốc độ: sách nói rõ không có khác biệt về hiệu năng. Về chọn công cụ: nếu công việc nặng về tính toán và không có I/O thì interface Stream là phần cài đặt đơn giản nhất và nhiều khả năng cũng hiệu quả nhất, vì khi mọi thread đều compute-bound thì có nhiều thread hơn số nhân chẳng ích gì. Nếu các đơn vị công việc phải chờ I/O, kể cả kết nối mạng, thì CompletableFuture thắng vì linh hoạt hơn, cho phép khớp số thread với tỷ lệ chờ/tính toán W/C.",
    k: [
      "Thread thường còn chạy thì chương trình không thoát được; daemon thread bị giết khi chương trình kết thúc",
      "Không có khác biệt về hiệu năng giữa daemon và thread thường",
      "Tính toán thuần, không I/O: Stream đơn giản và hiệu quả nhất",
      "Có chờ I/O hay mạng: CompletableFuture, vì chỉnh được số thread theo tỷ lệ W/C",
    ],
  },
  "mj-w10-3": {
    a: "`join` của `CompletableFuture` có cùng ý nghĩa với `get` của interface `Future`, khác biệt duy nhất là `join` không ném ra bất kỳ checked exception nào. Nhờ vậy lambda hay method reference truyền cho `map`, chẳng hạn `map(CompletableFuture::join)`, không phải phình ra vì một khối `try/catch`. Khi một dịch vụ hết giờ, `orTimeout` hoàn tất CompletableFuture bằng một `TimeoutException` sau khoảng timeout đã chỉ định, tức làm phép tính thất bại; có thể nối tiếp pipeline để xử lý ngoại lệ đó, ví dụ trả về một thông điệp thân thiện. `completeOnTimeout` thì hoàn tất Future bằng một giá trị định trước, như `DEFAULT_RATE` cho tỷ giá sau 1 giây, nên phép tính vẫn đi tiếp với giá trị dự phòng thay vì thất bại. Cả hai đều có từ Java 9 và đều trả về một CompletableFuture để nối chuỗi tiếp.",
    k: [
      "`join` giống `get` nhưng không ném checked exception",
      "Lambda truyền cho `map` không cần khối `try/catch`",
      "`orTimeout`: hoàn tất bằng `TimeoutException`, phép tính thất bại",
      "`completeOnTimeout`: hoàn tất bằng giá trị mặc định, phép tính đi tiếp",
    ],
  },
  "mj-w10-4": {
    a: "`allOf` nhận một mảng CompletableFuture và trả về `CompletableFuture<Void>`, chỉ hoàn tất khi tất cả các CompletableFuture truyền vào đã hoàn tất; gọi `join` trên nó là cách dễ để chờ mọi kết quả về, ví dụ trước khi in `All shops returned results or timed out`. `anyOf` cũng nhận một mảng nhưng trả về `CompletableFuture<Object>`, hoàn tất ngay khi cái đầu tiên trong mảng hoàn tất và mang cùng giá trị với cái đó; nó hợp khi hỏi hai máy chủ tỷ giá và lấy kết quả của máy nào phản hồi trước. Về hướng tổng quát hoá: CompletableFuture là phép tính một lần duy nhất, hoặc đang tính hoặc đã kết thúc với một giá trị, còn Flow API của Java 9 cho phép phép tính tạo ra một chuỗi các giá trị trước khi tuỳ chọn kết thúc.",
    k: [
      "`allOf` trả về `CompletableFuture<Void>`, hoàn tất khi tất cả đã xong",
      "`anyOf` trả về `CompletableFuture<Object>`, hoàn tất với giá trị của cái xong đầu tiên",
      "Flow API: từ một giá trị một lần sang một chuỗi giá trị trước khi tuỳ chọn kết thúc",
    ],
  },
  "mj-w11-1": {
    a: "Fault-tolerance chỉ giúp hệ thống suy giảm dần một cách nhẹ nhàng; tính kiên cường theo nghĩa reactive đi xa hơn: hệ thống phục hồi hoàn toàn khỏi sự cố bằng cách cô lập sự cố ngay tại component nơi nó xảy ra, không cho trục trặc lan theo dạng thác đổ sang các component lân cận, rồi đưa hệ thống trở lại trạng thái lành mạnh. Lỗi được khoanh vùng và vật thể hoá (reify) thành các message gửi tới những component khác đóng vai trò giám sát (supervisor), nhờ đó vấn đề được quản lý từ một ngữ cảnh an toàn nằm ngoài component đang gặp sự cố. Location transparency cho phép bất kỳ component nào giao tiếp với bất kỳ dịch vụ nào bất kể bên nhận nằm ở đâu, và chính điều đó cho phép hệ thống nhân bản và tự động mở rộng quy mô ứng dụng theo khối lượng công việc hiện tại. Vì thế nó là yếu tố chính tạo điều kiện cho tính co giãn chứ không chỉ là tiện nghi triển khai.",
    k: [
      "Hơn fault-tolerance ở chỗ phục hồi hoàn toàn bằng cách cô lập sự cố, không chỉ suy giảm nhẹ nhàng",
      "Lỗi được vật thể hoá thành message gửi tới component giám sát (supervisor)",
      "Location transparency: giao tiếp không phụ thuộc bên nhận nằm ở đâu",
      "Nhờ đó mới nhân bản và tự động mở rộng quy mô theo tải được",
    ],
  },
  "mj-w11-2": {
    a: "Khi một trạng thái kết thúc đã đạt tới, tức đã có `onComplete` hoặc `onError`, Publisher không được gửi thêm bất kỳ tín hiệu nào tới các Subscriber của nó và Subscription phải được xem là đã bị huỷ. Về phía mình, khi xử lý các tín hiệu `onComplete` hoặc `onError`, Subscriber không được phép gọi bất kỳ phương thức nào trên Publisher hay Subscription và cũng phải xem Subscription là đã bị huỷ. Chuẩn đòi hỏi phần cài đặt của `Subscription.cancel()` phải **idempotent**, nghĩa là gọi nhiều lần cũng cho cùng kết quả như gọi một lần, và **thread-safe**, sao cho sau lần gọi đầu tiên mọi lời gọi bổ sung trên Subscription đều không có tác dụng. Lời gọi này còn yêu cầu Publisher rốt cuộc phải bỏ mọi tham chiếu tới Subscriber tương ứng.",
    k: [
      "Publisher không được gửi thêm tín hiệu nào sau `onComplete` hoặc `onError`",
      "Subscriber không được gọi phương thức nào trên Publisher hay Subscription khi xử lý tín hiệu kết thúc",
      "`cancel` phải idempotent và thread-safe",
    ],
  },
  "mj-w11-3": {
    a: "`Observer` của RxJava khai báo cùng những phương thức như `Subscriber` của Java 9, nhưng khác ở hai chỗ gắn liền nhau: `onSubscribe` nhận một đối số `Disposable` thay vì `Subscription`, và vì thế không có phương thức `request` vốn là một phần của `Subscription`. Lý do là `Observable` không hỗ trợ backpressure, nên Observer không cần gọi `request()` để yêu cầu thêm phần tử sau khi xử lý xong những phần tử đã được phát. Trong Listing 17.12, hàm đăng ký vào `onePerSec` kiểm tra `emitter.isDisposed()` trước mỗi lần phát để biết Observer đang được tiêu thụ đã bị dispose hay chưa; chỉ khi chưa thì mới phát nhiệt độ hoặc hoàn tất luồng. Tình huống đã bị dispose có thể xảy ra nếu một lỗi đã xảy ra ở một vòng lặp trước đó, trong khi `onePerSec` vẫn tiếp tục phát một giá trị mỗi giây.",
    k: [
      "`onSubscribe` nhận `Disposable` thay vì `Subscription`",
      "Không có `request` vì `Observable` không hỗ trợ backpressure",
      "`isDisposed` phòng trường hợp Observer đã bị dispose, ví dụ do lỗi ở một vòng lặp trước",
    ],
  },
  "mj-w11-4": {
    a: "Một hàm hay phương thức theo phong cách hàm chỉ được phép mutate các biến cục bộ; các đối tượng nó tham chiếu tới nên immutable, tức mọi field là `final` và các field kiểu tham chiếu trỏ một cách bắc cầu tới đối tượng immutable khác (có thể nới cho đối tượng vừa tạo ngay trong phương thức vì bên ngoài không thấy). Ràng buộc đi kèm là không nên ném ra bất kỳ ngoại lệ nào, bởi ném ngoại lệ là báo hiệu kết quả theo cách khác với việc trả về giá trị, phá mô hình hộp đen truyền đối số vào, trả kết quả ra; có thể dùng `Optional<T>` thay thế. Với hai lời gọi trả về hai `List` khác nhau trong bộ nhớ nhưng cùng phần tử: nếu coi chúng là giá trị hướng đối tượng mutable, không đồng nhất, thì phương thức không referentially transparent; nếu dùng chúng như giá trị immutable thì coi là bằng nhau và phương thức là referentially transparent. Code theo phong cách hàm chọn cách nhìn thứ hai.",
    k: [
      "Chỉ được mutate biến cục bộ (và đối tượng vừa tạo bên trong, không lộ ra ngoài)",
      "Không nên ném ngoại lệ vì đó là kênh kết quả thứ hai ngoài giá trị trả về",
      "Hai `List` khác định danh nhưng cùng phần tử: coi là mutable thì không referentially transparent",
      "Phong cách hàm chọn coi chúng là giá trị immutable bằng nhau, nên hàm vẫn transparent",
    ],
  },
  "mj-w12-1": {
    a: "`fupdate` chỉ tạo một node mới cho cặp khoá-giá trị mới cùng các node mới nằm trên đường đi từ gốc của cây tới node đó; mọi cây con còn lại được chia sẻ với cây cũ, và cây cũ không hề bị sửa. Sách nói chi phí này không hề tốn kém vì một cây độ sâu `d` tương đối cân bằng có thể chứa khoảng 2^d mục, trong khi đường đi từ gốc xuống chỉ dài cỡ `d` node, nên chỉ một phần nhỏ của cây bị tạo lại. Đổi lại, người dùng kết quả phải giữ thoả thuận không sửa cấu trúc đã chia sẻ. Theo định nghĩa hình thức của currying, một hàm được gọi là đã áp dụng một phần (partially applied) khi một số đối số, nhưng ít hơn toàn bộ số đối số, đã được truyền vào; ví dụ `curriedConverter(f, b)` đã nhận hệ số chuyển đổi và mốc gốc, còn chờ `x`.",
    k: [
      "Chỉ tạo mới node chứa cặp khoá-giá trị và các node trên đường đi từ gốc tới nó",
      "Phần còn lại của cây được chia sẻ với cây cũ, cây cũ không đổi",
      "Cây cân bằng sâu `d` chứa khoảng 2^d mục nên phần tạo lại rất nhỏ",
      "Áp dụng một phần: đã truyền một số nhưng chưa đủ toàn bộ đối số",
    ],
  },
  "mj-w12-2": {
    a: "`computeNumberOfNodesUsingCache` luôn trả về cùng kết quả cho cùng đối số nên có referential transparency, nhưng nó sửa một `HashMap` dùng chung không được đồng bộ hoá nên không thread-safe. Race condition nằm giữa lúc phát hiện `range` không có trong map và lúc chèn cặp (đối số, kết quả) trở lại map: trong khoảng đó nhiều tiến trình có thể cùng tính ra cùng một giá trị để thêm vào map. Đổi sang `Hashtable` hay `ConcurrentHashMap` cũng có thể không cho hiệu năng mong đợi khi gọi song song từ nhiều core. Về pattern matching, pattern của Scala là đa tầng: `BinOp(\"+\", e, Number(0))` vừa kiểm tra đó là một `BinOp`, vừa khớp toán tử với chuỗi `+`, vừa khớp toán hạng phải với pattern lồng `Number(0)`. Phần mô phỏng bằng lambda của Java 8 chỉ là pattern matching một tầng: diễn đạt được `BinOp(op, l, r)` hay `Number(n)` nhưng không diễn đạt được pattern lồng như trên.",
    k: [
      "Race giữa lúc thấy `range` chưa có trong map và lúc chèn kết quả vào map",
      "Nhiều luồng có thể cùng tính một giá trị; `HashMap` dùng chung không đồng bộ hoá",
      "Mô phỏng bằng lambda chỉ khớp một tầng, Scala khớp đa tầng",
      "Viết được `BinOp(op, l, r)` nhưng không viết được `BinOp(\"+\", e, Number(0))`",
    ],
  },
  "mj-w12-3": {
    a: "Điểm thứ nhất: trait có thể chứa các trường giống abstract class, nên Scala cho phép kế thừa bội cả về trạng thái; interface của Java 8 với default method chỉ thêm kế thừa bội về hành vi, vẫn không có trạng thái. Điểm thứ hai: trait có thể được kết hợp ngay tại thời điểm khởi tạo đối tượng, như `new Box() with Sized`, để riêng một instance có thêm các thao tác của trait (thao tác này vẫn diễn ra lúc biên dịch), còn Java chỉ gắn interface ở khai báo class. Scala viết được `2 to 6` vì trong Scala mọi thứ đều là object, không có kiểu primitive: `2` là một object kiểu `Int` có phương thức `to` nhận một `Int` khác và trả về một range, tức `2.to(6)`, và phương thức nhận một đối số được phép viết ở dạng trung tố. Trong Java `2` là giá trị primitive không có phương thức, và ngôn ngữ cũng không có ký pháp trung tố cho lời gọi phương thức.",
    k: [
      "Trait chứa được trường: kế thừa bội cả trạng thái, interface Java thì không",
      "Trait kết hợp được lúc khởi tạo đối tượng, ví dụ `new Box() with Sized`",
      "Trong Scala `2` là object `Int` có phương thức `to`, không có kiểu primitive",
      "Phương thức một đối số viết được dạng trung tố: `2 to 6` là `2.to(6)`",
    ],
  },
  "mj-w12-4": {
    a: "Với mô hình erasure, `ArrayList<String>` và `ArrayList<Integer>` có cùng biểu diễn ở runtime, nên nếu cho phép `ArrayList<int>` thì container không mang chỉ dấu nào cho biết phần tử là tham chiếu hay giá trị primitive. Garbage collection khi đó không xác định được một phần tử là tham chiếu, thứ phải đi theo và đánh dấu là đang dùng, hay là một `int`, thứ chắc chắn không được đi theo; reified generic giữ đủ thông tin kiểu ở runtime để phân biệt. Thứ chặn nó ở Java là tương thích ngược, cả ở JVM lẫn ở các chương trình hiện có dùng reflection và trông đợi generic bị xoá bỏ. Về chu kỳ sáu tháng: để các tổ chức cập nhật chậm vẫn theo được, cứ ba năm mới có một bản hỗ trợ dài hạn (LTS), được hỗ trợ trong ba năm tiếp theo. Java 9 và Java 10 không phải bản LTS nên kết thúc vòng đời khi bản kế tiếp ra mắt; Java 11 (tháng 9 năm 2018) là bản LTS, hỗ trợ đến tháng 9 năm 2021.",
    k: [
      "Erasure khiến runtime không biết phần tử là tham chiếu hay primitive, GC không biết có nên đi theo không",
      "Bị chặn bởi tương thích ngược của JVM và của code dùng reflection trông đợi generic bị xoá",
      "LTS chỉ có ba năm một lần; Java 9 và 10 hết vòng đời khi bản kế tiếp ra",
      "Java 11 là bản LTS, hỗ trợ ba năm (đến tháng 9 năm 2021)",
    ],
  },
};
