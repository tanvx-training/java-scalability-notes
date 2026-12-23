// Đáp án mẫu cho câu tự kiểm — track Đọc Effective Java (ấn bản 3) (ej).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "ej-w1-1": {
    a: "`Boolean.valueOf(boolean)` chỉ trả về một trong hai instance đã tạo sẵn, `Boolean.TRUE` hoặc `Boolean.FALSE`, vì static factory method không bắt buộc phải tạo đối tượng mới mỗi lần được gọi như constructor. Nhờ trả về cùng một đối tượng qua nhiều lần gọi, class kiểm soát chặt những instance nào tồn tại (**instance-controlled**): nó có thể đảm bảo mình là singleton hoặc không thể khởi tạo, và một immutable value class đảm bảo được `a.equals(b)` khi và chỉ khi `a == b`. Trong `Pizza.Builder<T extends Builder<T>>`, method abstract `self()` được mỗi subclass override để trả về `this` với đúng kiểu của mình, nên `addTopping` trả về `T` và việc nối chuỗi method chạy đúng trong subclass mà không cần ép kiểu. Đây là idiom **simulated self-type**, bù cho việc Java thiếu self type.",
    k: [
      "`valueOf` trả lại `Boolean.TRUE`/`Boolean.FALSE` có sẵn vì static factory không buộc phải tạo đối tượng mới",
      "Class thành instance-controlled: đảm bảo singleton, không khởi tạo được, hoặc `a.equals(b)` khi và chỉ khi `a == b`",
      "`self()` trả `this` đúng kiểu subclass để nối chuỗi method không cần ép kiểu (simulated self-type)",
    ],
  },
  "ej-w1-2": {
    a: "Client có đặc quyền có thể gọi private constructor bằng reflection, với sự trợ giúp của method `AccessibleObject.setAccessible`, và nhờ đó tạo ra instance `Elvis` thứ hai. Cách phòng thủ sách đề xuất là sửa constructor để nó ném exception khi bị yêu cầu tạo instance thứ hai. Enum một phần tử thường là cách tốt nhất để cài đặt singleton vì có sẵn cơ chế serialization và đứng vững cả trước tấn công reflection lẫn serialization, nhưng không dùng được khi singleton phải kế thừa một superclass khác ngoài `Enum`; enum thì vẫn implement interface được.",
    k: [
      "Phá bằng reflection: gọi private constructor qua `AccessibleObject.setAccessible`",
      "Phòng thủ: constructor ném exception khi bị yêu cầu tạo instance thứ hai",
      "Không dùng được enum singleton khi phải kế thừa superclass khác ngoài `Enum` (implement interface thì vẫn được)",
    ],
  },
  "ej-w1-3": {
    a: "`WeakHashMap` chỉ giữ weak reference tới khóa, nên một entry tự động bị xóa khi bên ngoài cache không còn tham chiếu nào tới khóa của nó; giá trị còn được ai tham chiếu hay không chẳng quyết định gì. Vì vậy nó chỉ hợp với cache mà entry chỉ có ý nghĩa chừng nào khóa còn được dùng ở bên ngoài; nếu vòng đời mong muốn gắn với giá trị thì cơ chế này không giúp được. Trong ví dụ `Long sum`, biến `sum` được khai báo là `Long` thay vì `long` (lệch đúng một ký tự), nên gần như mỗi lần `sum += i` lại autobox ra một instance `Long` mới: khoảng 2^31 instance thừa cho vòng lặp chạy tới `Integer.MAX_VALUE`. Đổi sang `long` giảm thời gian chạy từ 6,3 giây xuống 0,59 giây trên máy của tác giả.",
    k: [
      "`WeakHashMap` tham chiếu yếu tới khóa: entry tự bị xóa khi bên ngoài không còn tham chiếu tới khóa",
      "Tham chiếu tới giá trị không quyết định việc entry bị xóa",
      "Khoảng 2^31 instance `Long` thừa",
      "Nguyên nhân: `sum` khai báo `Long` thay vì `long` nên mỗi phép cộng autobox ra một `Long` mới",
    ],
  },
  "ej-w1-4": {
    a: "Để bảo vệ class không phải final khỏi finalizer attack, viết một method `finalize` khai báo `final` và không làm gì cả; khi đó subclass độc hại không thể override finalizer để chạy trên đối tượng dựng dở dang (constructor đã ném exception) rồi cất tham chiếu tới nó vào một static field. Final class thì vốn miễn nhiễm vì không ai viết được subclass của nó. Trong `try`-with-resources, khi cả `readLine` lẫn lời gọi `close` vô hình đều ném exception, exception của `readLine` (cái xảy ra trước) được ném ra, còn exception của `close` bị **suppressed** để giữ lại cái đầu. Nó không bị vứt bỏ: nó được in trong stack trace kèm ghi chú đã bị triệt tiêu, và lấy lại được bằng method `getSuppressed` của `Throwable`, có từ Java 7.",
    k: [
      "Viết method `finalize` final không làm gì cả để subclass không override được",
      "Exception từ `readLine` được ném ra; exception từ `close` bị suppressed",
      "Exception bị suppressed vẫn in trong stack trace và lấy được bằng `Throwable.getSuppressed`",
    ],
  },
  "ej-w2-1": {
    a: "Trước khi ép kiểu đối số để truy cập các trường, `equals` đằng nào cũng phải dùng toán tử `instanceof` để kiểm tra đối số có đúng kiểu hay không, và `instanceof` được đặc tả là trả về `false` khi toán hạng thứ nhất là `null`, bất kể kiểu ở toán hạng thứ hai. Do đó `if (!(o instanceof MyType)) return false;` đã ngầm xử lý luôn trường hợp `null`, một phép kiểm tra `o == null` riêng là thừa. Các trường `float` và `double` cần xử lý đặc biệt vì sự tồn tại của `Float.NaN`, `-0.0f` và các giá trị `double` tương tự: với `==`, `NaN` không bằng chính nó còn `0.0f` lại bằng `-0.0f`, trong khi `Float.compare` và `Double.compare` xử lý nhất quán các giá trị này. Không nên dùng `Float.equals` hay `Double.equals` thay thế, vì chúng kéo theo autoboxing ở mỗi lần so sánh, làm hiệu năng kém.",
    k: [
      "`instanceof` trả `false` khi đối số là `null`, nên phép kiểm tra kiểu bắt buộc đã bao luôn kiểm tra null",
      "`float`/`double` có các giá trị đặc biệt `NaN` và `-0.0` mà `==` không so sánh đúng",
      "Dùng `Float.compare`/`Double.compare`; tránh `Float.equals`/`Double.equals` vì autoboxing mỗi lần so",
    ],
  },
  "ej-w2-2": {
    a: "Có, `hashCode` luôn trả `42` là hợp lệ, vì nó bảo đảm các đối tượng bằng nhau có cùng hash code, đúng điều hợp đồng đòi hỏi. Nhưng nó tệ hại vì bảo đảm *mọi* đối tượng đều có cùng hash code: tất cả băm vào cùng một bucket, bảng băm thoái hóa thành danh sách liên kết, và chương trình lẽ ra chạy trong thời gian tuyến tính lại chạy trong thời gian bậc hai; với bảng băm lớn, đó là khác biệt giữa hoạt động được và không hoạt động được. Về `toString`: nếu không có accessor, lập trình viên cần thông tin buộc phải phân tích chuỗi, vừa giảm hiệu năng, vừa dễ lỗi, và hệ thống của họ hỏng khi định dạng thay đổi. Khi đó định dạng chuỗi trở thành một API trên thực tế (de facto), kể cả khi tài liệu đã ghi rõ rằng nó có thể thay đổi.",
    k: [
      "Hợp lệ vì đối tượng bằng nhau vẫn có cùng hash code",
      "Mọi đối tượng rơi vào một bucket, bảng băm thành danh sách liên kết, thời gian tuyến tính thành bậc hai",
      "Thiếu accessor thì client phải phân tích chuỗi, nên định dạng `toString` thành API de facto dù đã ghi là có thể đổi",
    ],
  },
  "ej-w2-3": {
    a: "Class immutable không bao giờ nên cung cấp `clone` vì nó chỉ khuyến khích việc sao chép lãng phí: đối tượng immutable không thể bị sửa, nên bản sao không đem lại gì so với việc dùng chung bản gốc. Còn `clone` đóng vai trò như một constructor khác: nếu nó gọi một phương thức bị override trong subclass trên bản sao đang được dựng, phương thức đó sẽ chạy trước khi subclass có cơ hội sửa trạng thái của mình trong bản sao, rất có thể làm hỏng cả bản sao lẫn bản gốc. Vì vậy các phương thức mà `clone` gọi, như `put(key, value)` trong ví dụ `HashTable`, nên là final hoặc private.",
    k: [
      "`clone` trên class immutable chỉ khuyến khích sao chép lãng phí",
      "Phương thức bị override sẽ chạy trước khi subclass kịp sửa trạng thái của nó trong bản sao",
      "Hậu quả có thể hỏng cả bản sao lẫn bản gốc, nên phương thức được `clone` gọi phải là final hoặc private",
    ],
  },
  "ej-w2-4": {
    a: "Ở `comparingInt((PhoneNumber pn) -> pn.areaCode)`, cơ chế suy luận kiểu (type inference) của Java không đủ mạnh để tự tìm ra kiểu tham số của lambda truyền cho phương thức static này, nên phải ghi rõ `PhoneNumber pn` thì chương trình mới biên dịch được. `thenComparingInt` là phương thức instance gọi trên `Comparator<PhoneNumber>` vừa tạo ra, nên Java tự suy được kiểu và không cần ghi. Một class có `compareTo` không nhất quán với `equals` vẫn hoạt động, nhưng collection có sắp xếp như `TreeSet` có thể không tuân thủ general contract của `Collection` và `Set` (hay `Map`, với `TreeMap`): contract của các interface này được định nghĩa theo `equals`, trong khi collection có sắp xếp lại dùng phép kiểm tra bằng nhau do `compareTo` áp đặt. Ví dụ, thêm `new BigDecimal(\"1.0\")` và `new BigDecimal(\"1.00\")` thì `HashSet` chứa hai phần tử còn `TreeSet` chỉ chứa một.",
    k: [
      "Type inference không đủ mạnh để suy ra kiểu tham số lambda ở `comparingInt` nên phải ghi `PhoneNumber pn`",
      "`thenComparingInt` gọi trên comparator đã có kiểu nên Java tự suy ra được",
      "`TreeSet` có thể vi phạm contract của `Collection`/`Set`",
      "Lý do: contract định nghĩa theo `equals` còn collection có sắp xếp so bằng nhau bằng `compareTo`",
    ],
  },
  "ej-w3-1": {
    a: "Thành viên private và package-private đều là một phần cài đặt của class và thường không ảnh hưởng đến API được xuất ra, còn thành viên protected của class public thì truy cập được từ mọi subclass lẫn mọi class cùng package. Nó trở thành một phần của API được xuất ra, phải được hỗ trợ mãi mãi, và là một cam kết công khai về một chi tiết cài đặt; vì thế nhu cầu dùng protected nên tương đối hiếm. `Point` và `Dimension` trong `java.awt` vi phạm lời khuyên rằng class public không nên công khai field trực tiếp: một khi đã công khai thì không đổi được cách biểu diễn mà không đổi API, không thực thi được bất biến, không làm được hành động phụ trợ khi field được truy cập. Hậu quả cụ thể là quyết định công khai phần bên trong của `Dimension` đã dẫn đến một vấn đề hiệu năng nghiêm trọng còn tồn tại đến nay: `Component.getSize` phải cấp phát một `Dimension` mới ở mỗi lần gọi.",
    k: [
      "Thành viên protected của class public thành một phần API được xuất ra, phải hỗ trợ mãi mãi",
      "Đó là cam kết công khai về một chi tiết cài đặt, trong khi package-private vẫn chỉ là phần cài đặt",
      "`Point`/`Dimension` là class public công khai field trực tiếp, mất lợi ích của encapsulation",
      "Việc công khai phần bên trong của `Dimension` gây vấn đề hiệu năng nghiêm trọng còn tồn tại đến nay",
    ],
  },
  "ej-w3-2": {
    a: "Tên method là giới từ (`plus`) thay vì động từ (`add`) để nhấn mạnh rằng method không thay đổi giá trị của object mà tạo và trả về một instance `Complex` mới, theo cách tiếp cận hàm (functional). `BigInteger` và `BigDecimal` đã không theo quy ước đặt tên này, và điều đó dẫn đến nhiều lỗi sử dụng. Ngoài khai báo `final`, có thể ngăn kế thừa bằng cách cho mọi constructor là private hoặc package-private rồi thêm static factory public như `valueOf`. Sách coi đây thường là phương án tốt nhất vì linh hoạt nhất: nó cho phép dùng nhiều class cài đặt package-private, trong khi với client ngoài package thì class về thực chất vẫn là final, do không thể kế thừa một class ở package khác mà không có constructor public hoặc protected. Nó còn cho phép tinh chỉnh hiệu năng ở các phiên bản sau bằng cách cải thiện việc cache object của static factory.",
    k: [
      "Giới từ `plus` thay vì động từ `add` nhấn mạnh method không đổi giá trị của object mà trả về instance mới",
      "`BigInteger` và `BigDecimal` không theo quy ước này, dẫn đến nhiều lỗi sử dụng",
      "Cách khác: mọi constructor private hoặc package-private, thêm static factory public",
      "Linh hoạt hơn: dùng được nhiều class cài đặt package-private và cải thiện cache object về sau",
    ],
  },
  "ej-w3-3": {
    a: "Wrapper class không phù hợp với các **callback framework**, nơi object truyền tham chiếu đến chính mình cho object khác để được gọi lại sau đó. Object được bao bọc không biết về wrapper của nó, nên nó truyền tham chiếu đến chính nó (`this`) và các callback thoát khỏi wrapper, tức bỏ qua phần hành vi mà wrapper thêm vào; sách gọi đây là **vấn đề SELF**. Về class thiết kế cho kế thừa: cách duy nhất để kiểm nghiệm là viết các subclass, và kinh nghiệm cho thấy ba subclass thường là đủ. Một hoặc nhiều subclass trong số đó nên do người không phải là tác giả của superclass viết. Việc viết subclass làm lộ ra thành viên protected còn thiếu, và ngược lại, thành viên protected mà không subclass nào dùng thì có lẽ nên là private.",
    k: [
      "Không hợp với callback framework: object được bọc truyền `this` của nó nên callback thoát khỏi wrapper",
      "Sách gọi đó là vấn đề SELF",
      "Ba subclass thường là đủ để kiểm nghiệm",
      "Ít nhất một subclass nên do người không phải tác giả superclass viết",
    ],
  },
  "ej-w3-4": {
    a: "Default method không được phép override các method của `Object` như `equals`, `hashCode` và `toString`, trong khi `Map.Entry` quy định hành vi của `equals` và `hashCode`, và có một cài đặt `toString` hiển nhiên dựa trên các method nguyên thủy `getKey`, `getValue`. Vì thế mọi cài đặt này phải nằm trong skeletal implementation class `AbstractMapEntry`, không thể đặt trong interface hay một subinterface. Với hai file cùng định nghĩa `Utensil` và `Dessert`, biên dịch bằng `javac Dessert.java Main.java` thì chương trình in ra `potpie` thay vì `pancake`: compiler gặp `Dessert.java` trước nên lấy cả hai định nghĩa trong đó (`pot` và `pie`), đến `Main.java` thì không cần tìm trong `Utensil.java` nữa. Hành vi chương trình phụ thuộc thứ tự file truyền cho compiler, điều không thể chấp nhận, nên mỗi file nguồn chỉ được chứa một class top-level.",
    k: [
      "Default method không được override method của `Object` như `equals`, `hashCode`, `toString`",
      "`Map.Entry` quy định `equals`/`hashCode` nên cài đặt phải nằm trong class `AbstractMapEntry`",
      "Chương trình in `potpie` vì compiler lấy cả hai class từ `Dessert.java`, file đứng trước trên dòng lệnh",
      "Kết quả phụ thuộc thứ tự file nguồn truyền cho compiler",
    ],
  },
  "ej-w4-1": {
    a: "Hai ngoại lệ là class literal và toán tử `instanceof`. Trong class literal phải dùng raw type vì đặc tả ngôn ngữ không cho dùng parameterized type ở đó: `List.class`, `String[].class`, `int.class` hợp lệ, còn `List<String>.class` và `List<?>.class` thì không. Với `instanceof`, thông tin generic type bị xóa lúc runtime nên không được dùng parameterized type nào ngoài unbounded wildcard type, mà `<?>` ở đây chỉ là thứ thừa thãi; do đó viết `o instanceof Set`, rồi ép sang `Set<?>` chứ không ép sang raw type. `@SuppressWarnings` không đặt được lên câu lệnh `return` vì đó không phải là một khai báo. Sách không đẩy annotation lên toàn bộ method mà khai báo một biến cục bộ giữ giá trị trả về (`result` trong `toArray`) và đặt annotation lên khai báo đó, kèm comment giải thích vì sao phép ép kiểu an toàn.",
    k: [
      "Class literal: phải dùng raw type vì `List<String>.class` và `List<?>.class` không hợp lệ",
      "`instanceof`: generic type bị xóa lúc runtime nên dùng raw type, sau đó ép sang `Set<?>`",
      "Câu lệnh `return` không phải là một khai báo nên không gắn được annotation",
      "Khai báo biến cục bộ giữ giá trị trả về và đặt `@SuppressWarnings` lên đó, không đặt lên cả method",
    ],
  },
  "ej-w4-2": {
    a: "Các parameterized type duy nhất reifiable là unbounded wildcard type như `List<?>` và `Map<?,?>`. Lý do là erasure: generics chỉ thực thi ràng buộc kiểu lúc biên dịch rồi xóa thông tin kiểu phần tử lúc runtime, nên `E`, `List<E>` hay `List<String>` có biểu diễn lúc runtime chứa ít thông tin hơn biểu diễn lúc biên dịch, tức là non-reifiable; `List<?>` thì vốn không nêu kiểu phần tử cụ thể nào nên không mất gì. `ArrayList` vẫn dựa trên mảng vì không phải lúc nào cũng có thể hoặc nên dùng list bên trong một generic type: Java không hỗ trợ list một cách tự nhiên (natively), nên một số generic type như `ArrayList` buộc phải được cài đặt dựa trên mảng. Một số khác, như `HashMap`, dùng mảng vì lý do hiệu năng.",
    k: [
      "Chỉ unbounded wildcard type như `List<?>`, `Map<?,?>` là reifiable",
      "Vì erasure: kiểu non-reifiable có biểu diễn runtime ít thông tin hơn lúc biên dịch",
      "Java không hỗ trợ list natively nên `ArrayList` buộc phải cài đặt trên mảng",
      "`HashMap` dùng mảng vì lý do hiệu năng",
    ],
  },
  "ej-w4-3": {
    a: "Tham số vừa là producer vừa là consumer thì không dùng wildcard nào: wildcard không giúp gì, cần kiểu khớp chính xác, và đó là thứ có được khi khai báo không có wildcard. Khi một type parameter chỉ xuất hiện đúng một lần trong khai báo method, sách khuyên thay nó bằng wildcard: unbounded type parameter thành unbounded wildcard, bounded type parameter thành bounded wildcard; vì thế API public nên là `swap(List<?> list, int i, int j)`. Cài đặt trực tiếp khai báo này không biên dịch được, vì không thể đặt giá trị nào ngoài `null` vào một `List<?>`. Lối ra là viết một private helper method generic, `swapHelper(List<E> list, int i, int j)`, để **capture** wildcard type: trong helper, list là `List<E>` nên mọi giá trị lấy ra có kiểu `E` và đặt lại vào list là an toàn, không cần ép kiểu không an toàn hay raw type.",
    k: [
      "Vừa producer vừa consumer: không dùng wildcard, cần kiểu khớp chính xác",
      "Type parameter chỉ xuất hiện một lần thì thay bằng wildcard (unbounded hoặc bounded tương ứng)",
      "Không đặt được gì ngoài `null` vào `List<?>` nên cài đặt trực tiếp `swap` không biên dịch",
      "Dùng private generic helper `swapHelper(List<E> ...)` để capture wildcard",
    ],
  },
  "ej-w4-4": {
    a: "`@SafeVarargs` chỉ hợp lệ trên các method không thể bị override, vì không thể đảm bảo rằng mọi method override khả dĩ đều an toàn. Ở Java 8 đó là static method và final instance method; Java 9 cho phép thêm private instance method. Với `Favorites`, client ác ý phá an toàn kiểu bằng cách dùng một object `Class` ở dạng raw, nhờ đó đưa được một instance sai kiểu vào dưới một khóa; code client đó sinh cảnh báo unchecked khi biên dịch, không khác gì bỏ một `String` vào `HashSet<Integer>` qua raw type `HashSet`. `putFavorite` phòng thủ bằng một phép ép kiểu động: lưu `type.cast(instance)` thay vì `instance`, nên một instance không thuộc kiểu mà `type` đại diện sẽ gây `ClassCastException` ngay lúc đưa vào. Các wrapper `checkedSet`, `checkedList`, `checkedMap` trong `java.util.Collections` dùng cùng thủ thuật này.",
    k: [
      "Java 8: static method và final instance method; Java 9 thêm private instance method",
      "Chỉ method không thể bị override mới hợp lệ vì không đảm bảo được mọi bản override đều an toàn",
      "Client ác ý dùng object `Class` ở dạng raw để đưa instance sai kiểu vào",
      "`putFavorite` lưu `type.cast(instance)` để kiểm tra kiểu lúc runtime",
    ],
  },
  "ej-w5-1": {
    a: "Hằng trong `int` enum pattern là **constant variable**, nên giá trị `int` của nó được biên dịch thẳng vào các client sử dụng nó. Nếu đổi giá trị mà không biên dịch lại, client vẫn chạy được nhưng với giá trị cũ, nên hành vi sẽ sai. Với enum type, giá trị hằng không bị biên dịch vào client: các field xuất ra các hằng tạo thành một lớp cách ly giữa enum type và client của nó, nên có thể thêm hoặc sắp xếp lại các hằng mà không cần biên dịch lại client. Về `ordinal`, đặc tả của `Enum` nói hầu hết lập trình viên sẽ không có nhu cầu dùng method này; nó được thiết kế để dùng bởi các cấu trúc dữ liệu tổng quát dựa trên enum như `EnumSet` và `EnumMap`. Ngoài loại code đó, tốt nhất là tránh hoàn toàn `ordinal` và lưu giá trị gắn với hằng trong một instance field.",
    k: [
      "Hằng `int` là constant variable, giá trị được biên dịch thẳng vào client",
      "Enum type: các field xuất ra hằng là lớp cách ly, giá trị hằng không bị biên dịch vào client",
      "`ordinal` được thiết kế cho cấu trúc dữ liệu tổng quát dựa trên enum như `EnumSet` và `EnumMap`",
    ],
  },
  "ej-w5-2": {
    a: "Bên trong, mỗi `EnumSet` được biểu diễn dưới dạng một vector bit. Khi enum type nền có từ sáu mươi tư phần tử trở xuống, toàn bộ `EnumSet` nằm trong một `long` duy nhất, và các phép toán hàng loạt như `removeAll`, `retainAll` được cài đặt bằng số học theo bit, đúng như cách làm thủ công với bit field. Vì vậy hiệu năng tương đương bit field, trong khi vẫn có an toàn kiểu và toàn bộ sự phong phú của interface `Set`. Nhược điểm thực sự duy nhất, tính đến Java 9, là chưa thể tạo một `EnumSet` immutable. Trong lúc chờ nền tảng khắc phục, có thể bọc `EnumSet` bằng `Collections.unmodifiableSet`, nhưng sự ngắn gọn và hiệu năng sẽ bị ảnh hưởng.",
    k: [
      "`EnumSet` là vector bit; với enum từ 64 phần tử trở xuống thì nằm trong một `long` duy nhất",
      "Phép toán hàng loạt như `removeAll`, `retainAll` dùng số học theo bit",
      "Nhược điểm duy nhất tính đến Java 9: chưa tạo được `EnumSet` immutable",
      "Tạm bọc bằng `Collections.unmodifiableSet`, đổi lại kém ngắn gọn và kém hiệu năng",
    ],
  },
  "ej-w5-3": {
    a: "Nhận `Collection<? extends Operation>`, một bounded wildcard type, khiến code bớt phức tạp hơn một chút so với bounded type token `<T extends Enum<T> & Operation> Class<T>`, và method `test` linh hoạt hơn một chút: bên gọi kết hợp được các phép toán từ nhiều kiểu cài đặt khác nhau, ví dụ truyền `Arrays.asList(ExtendedOperation.values())`. Cái mất là khả năng dùng `EnumSet` và `EnumMap` trên các phép toán được chỉ định, vì tham số không còn bảo đảm các phần tử thuộc cùng một enum type. Trong thư viện Java, enum type `java.nio.file.LinkOption` dùng đúng mẫu này: nó implement hai interface `CopyOption` và `OpenOption`.",
    k: [
      "Được: code bớt phức tạp, bên gọi kết hợp được phép toán từ nhiều kiểu cài đặt khác nhau",
      "Mất: không dùng được `EnumSet` và `EnumMap` trên các phép toán được chỉ định",
      "`java.nio.file.LinkOption` implement `CopyOption` và `OpenOption`",
    ],
  },
  "ej-w5-4": {
    a: "Thiếu `@Retention(RetentionPolicy.RUNTIME)` thì các annotation `Test` không được giữ lại lúc chạy, nên chúng vô hình với công cụ kiểm thử: bộ chạy dùng reflection để hỏi `isAnnotationPresent(Test.class)` sẽ không thấy method nào được đánh dấu, và vì thế không chạy test nào. Về `@Override`, ngoại lệ nhỏ mà sách nêu là khi viết một class không khai báo abstract có method override một method abstract của superclass: không cần đặt annotation, vì nếu không override được method abstract thì compiler đằng nào cũng báo lỗi. Ngoài ra, nếu biết một interface không có default method thì có thể bỏ `@Override` trên các cài đặt cụ thể của method interface cho bớt rườm rà. Ngược lại, trong abstract class hoặc interface thì nên chú thích tất cả method được tin là override.",
    k: [
      "Không có retention `RUNTIME` thì annotation `Test` vô hình với công cụ kiểm thử lúc chạy",
      "Ngoại lệ: class không abstract override method abstract của superclass",
      "Lý do: compiler tự báo lỗi nếu class không abstract không override method abstract",
    ],
  },
  "ej-w6-1": {
    a: "Trong lambda, `this` tham chiếu đến instance bao quanh; trong anonymous class, `this` tham chiếu đến chính instance của anonymous class. Lambda vì thế không lấy được tham chiếu đến chính nó, nên khi cần truy cập function object từ bên trong thân của nó thì phải dùng anonymous class, ví dụ một observer truyền chính mình cho `removeObserver` để tự gỡ. Về `submit`: hai overload nhận `Callable<T>` và `Runnable` là hai functional interface khác nhau ở cùng một vị trí đối số, gây mơ hồ ở phía client, đến mức có chương trình phải ép kiểu để chỉ ra overload đúng; chẳng hạn `exec.submit(System.out::println)` không biên dịch được. Sách khuyên không viết các overload nhận functional interface khác nhau ở cùng một vị trí đối số, một trường hợp riêng của lời khuyên dùng overloading thận trọng.",
    k: [
      "`this` trong lambda là instance bao quanh; trong anonymous class là chính instance anonymous class",
      "Cần function object tham chiếu chính nó từ trong thân thì phải dùng anonymous class",
      "`submit` overload `Callable<T>` và `Runnable` ở cùng vị trí đối số, gây mơ hồ và buộc client ép kiểu",
    ],
  },
  "ej-w6-2": {
    a: "Dạng hai đối số `toMap(keyMapper, valueMapper)` chỉ hợp khi mỗi phần tử ánh xạ đến một khóa duy nhất; nếu nhiều phần tử stream ánh xạ đến cùng một khóa, pipeline kết thúc bằng `IllegalStateException`. Để xử lý xung đột, dùng dạng ba đối số với một **merge function** kiểu `BinaryOperator<V>`, hàm này kết hợp giá trị bổ sung với giá trị hiện có của khóa: ví dụ `(oldVal, newVal) -> newVal` cho chính sách last-write-wins, hoặc `maxBy(...)` để giữ phần tử lớn nhất; cũng có thể dùng `groupingBy` để gom các phần tử cùng khóa. Còn collector do `counting()` trả về được thiết kế chỉ để làm downstream collector, như trong `groupingBy(String::toLowerCase, counting())`. Chức năng tương tự đã có trực tiếp trên `Stream` qua method `count`, nên không bao giờ có lý do để viết `collect(counting())`.",
    k: [
      "Hai phần tử trùng khóa thì `toMap` hai đối số ném `IllegalStateException`",
      "Xử lý bằng `toMap` ba đối số với merge function (`BinaryOperator<V>`), hoặc dùng `groupingBy`",
      "`counting()` chỉ để làm downstream collector",
      "`Stream` đã có sẵn method `count` nên `collect(counting())` là thừa",
    ],
  },
  "ej-w6-3": {
    a: "Ở vị trí biểu thức của for-each, compiler không chấp nhận method reference `ProcessHandle.allProcesses()::iterator` và báo lỗi `method reference not expected here`; sách quy nguyên nhân cho giới hạn của type inference trong Java. Muốn biên dịch được thì phải ép method reference sang `Iterable<ProcessHandle>`, một cách viết quá ồn ào để dùng thực tế. Trong `iterableOf`, kiểu trả về khai báo là `Iterable<E>` cho compiler ngữ cảnh cần thiết, nên `return stream::iterator;` biên dịch được mà không cần ép kiểu. Còn `PowerSet.of`: `Collection` có method `size` trả về `int`, giới hạn độ dài chuỗi trả về ở `Integer.MAX_VALUE`, tức 2^31 − 1. Tập lũy thừa của tập n phần tử có 2^n phần tử, nên quá 30 phần tử thì `size` không biểu diễn nổi; `Stream` hay `Iterable` không có giới hạn này.",
    k: [
      "Trong for-each, method reference không được chấp nhận do giới hạn type inference, phải ép sang `Iterable<ProcessHandle>`",
      "Trong `iterableOf`, kiểu trả về `Iterable<E>` cho đủ ngữ cảnh để suy luận kiểu, không cần ép",
      "`Collection.size` trả `int` nên chuỗi dài tối đa `Integer.MAX_VALUE` (2^31 − 1)",
      "Tập lũy thừa có 2^n phần tử nên đầu vào chỉ được tối đa 30 phần tử",
    ],
  },
  "ej-w6-4": {
    a: "Thay terminal operation `forEach` bằng `forEachOrdered`, thao tác được đảm bảo duyệt các stream song song theo **encounter order**; `forEach` trên stream song song không giữ thứ tự hiển thị của bản tuần tự. Với stream số ngẫu nhiên, `SplittableRandom` được thiết kế chính xác cho việc song song hoá và có tiềm năng tăng tốc tuyến tính. Một instance `Random` thì đồng bộ hóa trên mọi thao tác, nên dẫn đến tranh chấp quá mức và giết chết tính song song; sách còn coi `Random` về cơ bản đã lỗi thời. `ThreadLocalRandom` cũng không phải điểm bắt đầu tốt: nó được thiết kế để dùng bởi một thread duy nhất, tuy tự thích nghi được để làm nguồn của stream song song nhưng không nhanh bằng `SplittableRandom`.",
    k: [
      "Dùng `forEachOrdered` để duyệt stream song song theo encounter order",
      "`SplittableRandom` được thiết kế cho stream song song, có tiềm năng tăng tốc tuyến tính",
      "`Random` đồng bộ hóa trên mọi thao tác, gây tranh chấp quá mức và giết tính song song",
    ],
  },
  "ej-w7-1": {
    a: "`mod` đúng là ném `NullPointerException` khi `m` là null, như một hệ quả phụ của lời gọi `m.signum()`, nhưng exception này đã được ghi trong doc comment ở cấp class của `BigInteger`. Comment cấp class áp dụng cho mọi tham số của mọi phương thức public trong class, nên không phải lặp lại `NullPointerException` ở từng phương thức. Về `clone`: trong constructor, tham số `Date` đến từ client, mà `Date` không phải final nên `clone` có thể trả về một thể hiện của subclass không đáng tin cậy được viết để phá hoại, chẳng hạn ghi lại tham chiếu tới mọi thể hiện để kẻ tấn công thao túng về sau; vì thế phải sao chép bằng `new Date(start.getTime())`. Trong accessor, thứ được sao chép là trường nội bộ mà `Period` biết chắc có class `java.util.Date`, nên `clone` chấp nhận được, dù nhìn chung vẫn nên dùng constructor hoặc static factory để sao chép.",
    k: [
      "`NullPointerException` được ghi ở doc comment cấp class của `BigInteger`, áp dụng cho mọi tham số của mọi phương thức public",
      "Constructor: `Date` không final nên `clone` của tham số có thể trả về subclass không đáng tin cậy",
      "Accessor: trường nội bộ chắc chắn là `java.util.Date` nên `clone` an toàn",
    ],
  },
  "ej-w7-2": {
    a: "Chính sách an toàn và thận trọng là không bao giờ export hai overloading có cùng số lượng tham số; nếu phương thức dùng varargs thì không overload nó chút nào, trừ mẫu dành cho code nhạy hiệu năng. Hạn chế này không nặng nề vì luôn có thể đặt tên khác cho phương thức thay vì overload: `ObjectOutputStream` không overload `write` mà có `writeBoolean(boolean)`, `writeInt(int)`, `writeLong(long)`, nhờ đó `ObjectInputStream` còn có được các phương thức đọc với tên tương ứng như `readBoolean()`, `readInt()`. Với `min(int... args)`, kiểm tra `args.length == 0` có nghĩa là lời gọi không có đối số chỉ thất bại tại thời gian chạy thay vì tại thời điểm biên dịch; code cũng xấu vì phải kiểm tra tường minh và không dùng được for-each nếu không khởi tạo `min` bằng `Integer.MAX_VALUE`. Cách đúng là khai báo `min(int firstArg, int... remainingArgs)`.",
    k: [
      "Không bao giờ export hai overloading có cùng số lượng tham số; không overload phương thức varargs",
      "`ObjectOutputStream` đặt tên khác nhau: `writeBoolean`, `writeInt`, `writeLong` thay vì overload `write`",
      "Kiểm tra `args.length == 0` chỉ báo lỗi lúc chạy thay vì lúc biên dịch",
      "Cách đúng: một tham số thường cộng varargs, `min(int firstArg, int... remainingArgs)`",
    ],
  },
  "ej-w7-3": {
    a: "Về `toArray`, sách chỉ nêu kết luận từ đo đạc chứ không giải thích cơ chế: các nghiên cứu (Shipilëv) cho thấy cấp phát trước mảng đúng kích thước, kiểu `toArray(new Cheese[cheesesInStock.size()])`, làm hại hiệu năng chứ không cải thiện. Cách nên dùng là truyền một mảng độ dài 0, chỉ để chỉ ra kiểu trả về `Cheese[]`, và có thể dùng chung một hằng mảng rỗng cho mọi lời gọi. Về optional: nó tương tự về tinh thần với **checked exception**, ở chỗ cả hai buộc người dùng API phải đối mặt với khả năng không có giá trị nào được trả về, trong khi unchecked exception hay `null` cho phép bỏ qua khả năng đó. Dùng optional làm giá trị trong map là ý tồi vì khi đó có hai cách biểu đạt sự vắng mặt về mặt logic của một khóa: khóa không có trong map, hoặc có nhưng ánh xạ đến một optional rỗng; đó là sự phức tạp không cần thiết, dễ gây nhầm lẫn và lỗi.",
    k: [
      "Nghiên cứu đo đạc cho thấy cấp phát trước mảng cho `toArray` làm hại hiệu năng; nên truyền mảng độ dài 0",
      "Optional giống checked exception về tinh thần: buộc người dùng API đối mặt với khả năng không có giá trị",
      "Optional làm giá trị map tạo hai cách biểu đạt khóa vắng mặt: không có khóa, hoặc khóa trỏ tới optional rỗng",
    ],
  },
  "ej-w7-4": {
    a: "Class public không nên dùng constructor mặc định vì không có cách nào cung cấp doc comment cho nó, trong khi mọi class, interface, constructor, phương thức và trường được export đều phải có doc comment đứng trước khai báo; muốn viết tài liệu thì phải khai báo constructor tường minh. Hai overload không được dùng chung một mô tả tóm tắt: để tránh nhầm lẫn, không hai thành viên hoặc constructor nào trong cùng một class hay interface được có cùng mô tả tóm tắt, vì mô tả tóm tắt, tức câu đầu tiên của doc comment, phải tự nó đứng vững để mô tả chức năng của phần tử. Sách dặn đặc biệt chú ý tới các overloading, vì với chúng việc dùng cùng một câu đầu tiên thường là điều tự nhiên nhưng không chấp nhận được trong doc comment.",
    k: [
      "Constructor mặc định không có chỗ để đặt doc comment",
      "Mọi phần tử API được export, kể cả constructor, phải có doc comment",
      "Không hai thành viên hay constructor nào trong một class được trùng mô tả tóm tắt, kể cả các overload",
    ],
  },
  "ej-w8-1": {
    a: "Lời gọi `i.next()` trên iterator của collection bên ngoài (`suits`) bị đặt trong vòng lặp trong, nên nó chạy một lần cho mỗi lá bài thay vì một lần cho mỗi suit. Triệu chứng: sau khi hết suit, vòng lặp ném `NoSuchElementException`. Tệ hơn, nếu kích thước collection ngoài là bội số của kích thước collection trong, như khi gieo hai xúc xắc trên cùng một collection, vòng lặp kết thúc bình thường nhưng sai: chỉ in sáu cặp đôi thay vì ba mươi sáu tổ hợp. Với tiền, khi hiệu năng là thiết yếu và chấp nhận tự theo dõi dấu thập phân, dùng `int` nếu đại lượng không vượt quá chín chữ số thập phân, dùng `long` nếu không vượt quá mười tám chữ số. Nếu đại lượng có thể vượt quá mười tám chữ số thì phải dùng `BigDecimal`; `BigDecimal` cũng hợp khi muốn hệ thống theo dõi dấu thập phân và kiểm soát việc làm tròn.",
    k: [
      "`i.next()` của `suits` bị gọi trong vòng lặp trong, một lần mỗi lá bài thay vì một lần mỗi suit",
      "Triệu chứng: `NoSuchElementException` khi hết suit, hoặc âm thầm sai (sáu cặp thay vì ba mươi sáu)",
      "`int` đến chín chữ số thập phân, `long` đến mười tám chữ số",
      "Có thể vượt quá mười tám chữ số thì buộc dùng `BigDecimal`",
    ],
  },
  "ej-w8-2": {
    a: "Trường `static Integer i` là trường tham chiếu đối tượng không được khởi tạo tường minh, nên giá trị khởi tạo của nó là `null` chứ không phải `0`. Biểu thức `i == 42` so một `Integer` với một `int`, và khi trộn kiểu nguyên thủy với boxed primitive trong một phép toán thì boxed primitive bị auto-unbox; auto-unbox một tham chiếu null thì ném `NullPointerException`. Cách sửa là khai báo `i` là `int` thay vì `Integer`. Nối `n` chuỗi bằng toán tử `+` lặp đi lặp lại đòi hỏi thời gian bậc hai theo `n`: chuỗi là immutable nên mỗi khi hai chuỗi được nối, nội dung của cả hai đều bị sao chép sang chuỗi mới, khiến phần đã tích lũy bị chép lại ở mỗi bước. Dùng `StringBuilder` thì thời gian là tuyến tính.",
    k: [
      "`Integer i` chưa khởi tạo có giá trị `null`",
      "So `Integer` với `int` làm boxed primitive bị auto-unbox, unbox `null` ném `NullPointerException`",
      "Nối `n` chuỗi bằng `+` tốn thời gian bậc hai theo `n`",
      "Vì chuỗi immutable: mỗi lần nối sao chép nội dung của cả hai chuỗi",
    ],
  },
  "ej-w8-3": {
    a: "Ba cái giá của reflection: một, mất mọi lợi ích của việc kiểm tra kiểu lúc biên dịch, kể cả kiểm tra exception, nên gọi một method không tồn tại hoặc không truy cập được sẽ thất bại lúc chạy; hai, code truy cập reflective vụng về và dài dòng, tẻ nhạt khi viết và khó đọc; ba, hiệu năng bị ảnh hưởng, vì lời gọi method bằng reflection chậm hơn nhiều so với lời gọi thông thường (trên máy tác giả, chậm hơn mười một lần với một method không tham số trả về `int`). Vì vậy sách khuyên chỉ dùng reflection ở dạng rất hạn chế: tạo instance bằng reflection rồi truy cập nó qua một interface hoặc superclass đã biết lúc biên dịch. Khi không có interface phù hợp để làm kiểu tham chiếu, dùng class ít cụ thể nhất trong hệ thống phân cấp class mà vẫn cung cấp chức năng cần thiết.",
    k: [
      "Mất kiểm tra kiểu lúc biên dịch, kể cả kiểm tra exception",
      "Code reflective vụng về, dài dòng, khó đọc",
      "Hiệu năng giảm: lời gọi method bằng reflection chậm hơn nhiều so với lời gọi thường",
      "Không có interface phù hợp thì dùng class ít cụ thể nhất mà vẫn cung cấp chức năng cần thiết",
    ],
  },
  "ej-w8-4": {
    a: "Nếu chỉ viết hoa chữ cái đầu của acronym thì ngay cả khi nhiều acronym đứng liên tiếp vẫn thấy được một từ bắt đầu ở đâu và kết thúc ở đâu: `HttpUrl` tách rõ thành hai từ, còn `HTTPURL` thì không. Dấu gạch dưới chỉ được khuyến nghị ở đúng một chỗ: tên **constant field**, gồm một hoặc nhiều từ viết hoa phân tách bằng gạch dưới như `VALUES` hay `NEGATIVE_INFINITY`. Constant field là static final field có giá trị immutable: field có kiểu nguyên thủy hoặc kiểu tham chiếu immutable thì là constant field, ví dụ các hằng enum. Một `static final` field có kiểu tham chiếu mutable vẫn có thể là constant field, với điều kiện đối tượng được tham chiếu là immutable; nếu đối tượng đó sửa được thì field không phải là hằng.",
    k: [
      "Chỉ viết hoa chữ đầu của acronym thì vẫn thấy ranh giới giữa các từ khi nhiều acronym đứng liền nhau",
      "Gạch dưới chỉ được khuyến nghị trong tên constant field, ví dụ `NEGATIVE_INFINITY`",
      "Field kiểu tham chiếu mutable vẫn là constant field nếu đối tượng được tham chiếu là immutable",
    ],
  },
  "ej-w9-1": {
    a: "Phải dùng optional hoặc giá trị trả về đặc biệt khi object sẽ được truy cập đồng thời mà không có đồng bộ hóa bên ngoài, hoặc chịu các chuyển đổi trạng thái do bên ngoài gây ra: trạng thái của nó có thể thay đổi trong khoảng giữa lời gọi method kiểm tra trạng thái và lời gọi method phụ thuộc trạng thái. Hiệu năng cũng có thể đòi hỏi cách này nếu method kiểm tra trạng thái lặp lại công việc của method phụ thuộc trạng thái; còn lại thì method kiểm tra trạng thái được ưa hơn một chút. Về checked exception: nếu method đã ném exception khác thì nó vốn phải nằm trong khối `try`, thêm một exception chỉ tốn nhiều nhất một khối `catch` nữa. Nếu đó là checked exception duy nhất, nó là lý do duy nhất buộc method phải nằm trong `try` và khiến method không dùng trực tiếp được trong stream, nên đáng tự hỏi có cách nào tránh được nó không.",
    k: [
      "Khi object bị truy cập đồng thời không có đồng bộ hóa bên ngoài, hoặc trạng thái bị bên ngoài thay đổi",
      "Vì trạng thái có thể đổi giữa lời gọi kiểm tra trạng thái và lời gọi phụ thuộc trạng thái",
      "Checked exception duy nhất là lý do duy nhất buộc method nằm trong khối `try`",
      "Method ném checked exception không dùng trực tiếp được trong stream",
    ],
  },
  "ej-w9-2": {
    a: "Nếu bỏ phép kiểm tra `size == 0`, `pop` trên stack rỗng vẫn ném exception khi truy cập `elements[--size]`, nhưng `size` đã bị giảm trước đó nên trường này nằm lại ở trạng thái không nhất quán (âm), khiến mọi lời gọi method về sau trên object đều thất bại; method không còn failure-atomic. Exception ném ra cũng sai: đó là `ArrayIndexOutOfBoundsException`, không phù hợp với mức trừu tượng của stack, thay vì `EmptyStackException`. Kiểm tra trước khi sửa đổi khiến exception được ném ra trước khi object bị đụng tới. Còn mật khẩu, khóa mã hóa và những thứ tương tự không được đưa vào detail message vì detail message nằm trong stack trace, mà stack trace có thể được nhiều người xem trong quá trình chẩn đoán và sửa các vấn đề phần mềm.",
    k: [
      "Trường `size` bị để ở trạng thái không nhất quán (âm), mọi lời gọi sau đó trên object đều thất bại",
      "Exception là `ArrayIndexOutOfBoundsException`, không phù hợp mức trừu tượng (đúng ra là `EmptyStackException`)",
      "Stack trace chứa detail message và có thể được nhiều người xem khi chẩn đoán lỗi",
    ],
  },
  "ej-w9-3": {
    a: "Hoisting biến `while (!stopRequested) i++;` thành `if (!stopRequested) while (true) i++;`, tức chỉ đọc field một lần rồi lặp mãi; kết quả là một liveness failure. VM hoàn toàn được phép làm vậy vì khi không có đồng bộ hóa, không có gì bảo đảm về thời điểm thread nền nhìn thấy thay đổi do thread chính thực hiện, thậm chí không bảo đảm nó sẽ nhìn thấy; cách sửa là đồng bộ hóa cả đọc lẫn ghi, hoặc khai báo field `volatile`. Về reentrant lock: thread đang giữ lock mà gọi alien method, rồi alien method quay lại vùng synchronized của cùng lock, thì thread đó lấy lại lock thành công thay vì bị deadlock. Nếu lúc đó bất biến mà lock bảo vệ đang tạm thời không hợp lệ, một thao tác khác về mặt khái niệm không liên quan sẽ chạy trên dữ liệu dở dang: lẽ ra chương trình bị treo (liveness failure) thì nay hỏng dữ liệu (safety failure).",
    k: [
      "Thành `if (!stopRequested) while (true) i++;`, gây liveness failure",
      "Không đồng bộ hóa thì không có bảo đảm thread nền sẽ thấy thay đổi, nên VM được phép biến đổi như vậy",
      "Lock reentrant: thread đang giữ lock lấy lại được lock nên alien method không gây deadlock",
      "Nếu bất biến đang tạm thời không hợp lệ thì thao tác chen vào làm hỏng dữ liệu: safety failure",
    ],
  },
  "ej-w9-4": {
    a: "Kiểm tra điều kiện trước khi chờ, và bỏ qua việc chờ nếu điều kiện đã thỏa mãn, là để bảo đảm liveness: nếu `notify` hoặc `notifyAll` đã được gọi trước khi thread bắt đầu chờ thì không có gì bảo đảm thread đó sẽ thức dậy. Kiểm tra lại sau khi chờ, và chờ tiếp nếu điều kiện chưa thỏa mãn, là để bảo đảm safety, vì thread có thể thức dậy khi điều kiện không thỏa mãn: thread khác đã lấy lock và đổi trạng thái giữa lúc `notify` và lúc thức dậy, có thread gọi `notify` vô tình hay ác ý, bên thông báo dùng `notifyAll` quá hào phóng, hoặc gặp spurious wakeup. Idiom private lock object chỉ dùng được cho class thread-safe vô điều kiện. Class thread-safe có điều kiện phải tài liệu hóa lock nào client cần lấy khi thực hiện những chuỗi lời gọi method nhất định, mà private lock thì client không truy cập được.",
    k: [
      "Kiểm tra trước khi chờ bảo đảm liveness: thông báo có thể đã xảy ra trước khi bắt đầu chờ",
      "Kiểm tra sau khi chờ bảo đảm safety: thread có thể thức dậy khi điều kiện chưa thỏa (kể cả spurious wakeup)",
      "Class thread-safe có điều kiện phải cho client biết lock cần lấy, còn private lock thì client không truy cập được",
    ],
  },
  "ej-w10-1": {
    a: "Deserialize một instance `HashSet` đòi hỏi tính hash code của các phần tử của nó. Trong đồ thị của `bomb()`, hai phần tử của hash set gốc lại là hai hash set, mỗi cái chứa hai hash set nữa, và cứ thế sâu 100 tầng; hash code của một set tính từ hash code các phần tử, nên số lời gọi nhân đôi ở mỗi tầng, thành hơn 2^100 lần. Trong khi đó luồng chỉ gồm 201 instance `HashSet`, dài 5.744 byte, ít đối tượng được tạo và độ sâu stack hữu hạn, nên trình deserialize không thấy dấu hiệu bất thường nào. Về `serialVersionUID`: nếu không khai báo, hệ thống tự sinh nó lúc chạy bằng hàm băm SHA-1 trên cấu trúc class, gồm tên class, các interface nó implement và hầu hết thành viên. Thêm một method tiện ích làm UID tự sinh thay đổi, phá vỡ tính tương thích: deserialize instance của phiên bản cũ ném `InvalidClassException` lúc chạy.",
    k: [
      "Deserialize `HashSet` phải tính hash code của các phần tử",
      "Mỗi set chứa hai set con, sâu 100 tầng, nên số lời gọi `hashCode` nhân đôi mỗi tầng",
      "UID tự sinh phụ thuộc cấu trúc class (tên, interface, hầu hết thành viên) nên thêm method là UID đổi",
      "Tính tương thích bị phá vỡ: `InvalidClassException` lúc chạy",
    ],
  },
  "ej-w10-2": {
    a: "Phép thử: có thấy thoải mái khi thêm một constructor public nhận làm tham số giá trị của từng field không transient và lưu thẳng các giá trị đó vào field mà không kiểm tra gì cả không? Nếu không, phải tự viết `readObject` thực hiện mọi kiểm tra tính hợp lệ và sao chép phòng thủ mà một constructor cần làm, hoặc dùng serialization proxy pattern. Lý do là `readObject` thực chất là một constructor public khác. Với `Period`, `readObject` phòng thủ gọi `defaultReadObject` rồi gán lại `start = new Date(start.getTime())` và `end` tương tự, trước khi kiểm tra bất biến; không thể sao chép phòng thủ các field final, vì phép gán lại này diễn ra ngoài constructor. Vì vậy buộc phải gỡ `final` khỏi `start` và `end`; sách thừa nhận điều này đáng tiếc nhưng là cái xấu ít hơn trong hai cái xấu.",
    k: [
      "Phép thử: có chấp nhận một constructor public nhận giá trị mọi field không transient và lưu mà không kiểm tra không",
      "Nếu không thì `readObject` phải kiểm tra hợp lệ và sao chép phòng thủ, hoặc dùng serialization proxy",
      "Sao chép phòng thủ trong `readObject` phải gán lại `start`, `end`, mà field final không gán lại được",
    ],
  },
  "ej-w10-3": {
    a: "Buộc phải dùng `readResolve` khi cần viết một class serializable có kiểm soát instance mà các instance của nó không được biết tại thời điểm biên dịch: khi đó không thể biểu diễn class dưới dạng enum type. Lúc ấy mọi instance field phải là kiểu nguyên thủy hoặc `transient`, nếu không kẻ tấn công lấy được tham chiếu tới instance đã deserialize trước khi `readResolve` chạy. Với `Period`, serialization proxy cho phép giữ các field `start` và `end` là `final`, điều cần thiết để class thực sự immutable, trong khi cách sao chép phòng thủ trong `readObject` buộc phải gỡ `final`. Proxy cũng không đòi hỏi tự tìm ra field nào có thể bị tấn công hay kiểm tra tính hợp lệ tường minh lúc deserialize. Cái giá sách đo được: serialize và deserialize `Period` bằng serialization proxy tốn kém hơn 14 phần trăm so với dùng sao chép phòng thủ, trên máy của tác giả.",
    k: [
      "Dùng `readResolve` khi các instance của class kiểm soát instance không được biết tại thời điểm biên dịch",
      "Serialization proxy cho phép field của `Period` là `final`, tức class thực sự immutable",
      "Chi phí: tốn kém hơn 14 phần trăm so với sao chép phòng thủ",
    ],
  },
  "ej-w10-4": {
    a: "Câu này không có một đáp án chung: câu trả lời đạt khi gọi đúng tên sáu Item, nêu lý do hoặc bằng chứng cụ thể (tên file), và kèm ngoại lệ mà thân Item nêu chứ không chỉ tiêu đề. Một mẫu cho vế đầu: Item 17 (giảm thiểu tính mutable), Item 49 (kiểm tra tham số ngay đầu thân method) và Item 9 (`try`-with-resources), vì chúng áp dụng cho gần như mọi class, mọi method public và mọi chỗ dùng tài nguyên phải đóng. Một mẫu cho vế sau, mỗi vi phạm ghi kèm file: override `equals` mà thiếu `hashCode` thì thêm `hashCode` tính trên cùng các trường quan trọng (Item 11); khối `catch` rỗng thì xử lý exception, hoặc ghi comment giải thích và đặt tên biến là `ignored` (Item 77); `String.matches` trong đoạn code nóng thì biên dịch `Pattern` một lần vào field `static final` rồi tái sử dụng (Item 6).",
    k: [
      "Nêu đúng tên ba Item dùng thường nhất kèm lý do chúng xuất hiện nhiều trong code hằng ngày",
      "Nêu ba vi phạm cụ thể, mỗi cái có tên file và Item tương ứng",
      "Bản sửa theo đúng cách sách hướng dẫn cho Item đó",
      "Mỗi Item kèm ngoại lệ hoặc điều kiện mà thân Item nêu, không chỉ nhắc tiêu đề",
    ],
  },
};
