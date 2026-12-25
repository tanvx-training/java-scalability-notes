# Chương 6. Xử lý Business Logic phức tạp

Chương trước đã bàn hai pattern cho các trường hợp business logic tương đối đơn giản: transaction script và active record. Chương này tiếp tục chủ đề hiện thực business logic và giới thiệu một pattern hướng đến business logic phức tạp: pattern domain model.

## Lịch sử

Cũng như hai pattern transaction script và active record, pattern domain model ban đầu được giới thiệu trong cuốn *Patterns of Enterprise Application Architecture* của Martin Fowler. Fowler kết thúc phần bàn về pattern bằng câu: “Eric Evans hiện đang viết một cuốn sách về việc xây dựng Domain Model.” Cuốn sách được nhắc đến là tác phẩm kinh điển của Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software.*

Trong sách của mình, Evans trình bày một bộ pattern nhằm gắn kết chặt chẽ code với mô hình nền tảng của business domain: aggregate, value object, repository và những thứ khác. Các pattern này nối tiếp sát chỗ Fowler dừng lại trong sách của ông, và giống như một bộ công cụ hiệu quả để hiện thực pattern domain model.

Những pattern mà Evans giới thiệu thường được gọi là *tactical domain-driven design*. Để tránh hiểu lầm rằng hiện thực domain-driven design nhất thiết phải dùng các pattern này để hiện thực business logic, tôi thích giữ nguyên thuật ngữ gốc của Fowler. Pattern là “domain model”, còn aggregate và value object là các khối xây dựng của nó.

## Domain Model

Pattern domain model được dùng để đối phó với các trường hợp business logic phức tạp. Ở đây, thay vì giao diện CRUD, chúng ta làm việc với các chuyển trạng thái rắc rối, business rule và invariant: những quy tắc phải được bảo vệ mọi lúc.

Giả sử chúng ta đang hiện thực một hệ thống help desk. Xét đoạn trích sau từ bản yêu cầu mô tả logic điều khiển vòng đời của support ticket:

- Khách hàng mở support ticket mô tả vấn đề họ gặp phải.
- Cả khách hàng lẫn nhân viên hỗ trợ (agent) đều thêm message, và toàn bộ trao đổi được support ticket theo dõi.
- Mỗi ticket có một mức ưu tiên: low, medium, high hoặc urgent.
- Agent phải đưa ra giải pháp trong một giới hạn thời gian định trước (SLA) dựa trên mức ưu tiên của ticket.
- Nếu agent không trả lời trong SLA, khách hàng có thể escalate ticket lên quản lý của agent.
- Escalation làm giảm giới hạn thời gian phản hồi của agent 33%.
- Nếu agent không mở một ticket đã escalate trong vòng 50% giới hạn thời gian phản hồi, ticket được tự động gán lại cho agent khác.
- Ticket tự động đóng nếu khách hàng không trả lời câu hỏi của agent trong vòng bảy ngày.
- Ticket đã escalate không thể bị đóng tự động hoặc bởi agent, chỉ khách hàng hoặc quản lý của agent mới đóng được.
- Khách hàng chỉ có thể mở lại một ticket đã đóng nếu nó được đóng trong bảy ngày qua.

Những yêu cầu này tạo thành một mạng lưới phụ thuộc chằng chịt giữa các quy tắc khác nhau, tất cả đều ảnh hưởng đến logic quản lý vòng đời của support ticket. Đây không phải màn hình nhập liệu CRUD như đã bàn ở chương trước. Cố hiện thực logic này bằng các object active record sẽ dễ dẫn đến lặp logic và làm hỏng trạng thái hệ thống do hiện thực sai một số business rule.

### Cách hiện thực

Domain model là một mô hình object của domain, kết hợp cả hành vi lẫn dữ liệu.[1] Các tactical pattern của DDD (aggregate, value object, domain event và domain service) là các khối xây dựng của một mô hình object như vậy.[2]

Tất cả các pattern này có chung một chủ đề: chúng đặt business logic lên hàng đầu. Hãy xem domain model giải quyết các mối quan tâm thiết kế khác nhau ra sao.

#### Độ phức tạp

Bản thân business logic của domain đã phức tạp, nên các object dùng để mô hình hóa nó không nên đưa thêm bất kỳ accidental complexity nào. Mô hình phải không có các mối quan tâm về hạ tầng hay công nghệ, chẳng hạn việc hiện thực lời gọi đến database hoặc các thành phần bên ngoài khác của hệ thống. Hạn chế này đòi hỏi các object của mô hình phải là *plain old object*, tức object hiện thực business logic mà không dựa vào hay trực tiếp chứa bất kỳ thành phần hạ tầng hoặc framework nào.[3]

#### Ubiquitous language

Việc nhấn mạnh business logic thay vì các mối quan tâm kỹ thuật giúp các object của domain model dễ đi theo thuật ngữ trong ubiquitous language của bounded context hơn. Nói cách khác, pattern này cho phép code “nói” ubiquitous language và đi theo mental model của domain expert.

### Các khối xây dựng

Hãy xem các khối xây dựng trung tâm của domain model, tức các tactical pattern, mà DDD cung cấp: value object, aggregate và domain service.

#### Value object

Value object là một object được nhận diện bằng tổ hợp các giá trị của nó. Ví dụ, xét một object màu:

```csharp
class Color
{
    int _red;
    int _green;
    int _blue;
}
```

Tổ hợp giá trị của ba field red, green và blue xác định một màu. Thay đổi giá trị của một trong các field sẽ cho ra một màu mới. Không có hai màu nào có cùng các giá trị. Đồng thời, hai instance của cùng một màu phải có cùng giá trị. Do đó, không cần một field định danh tường minh để nhận diện màu.

Field `ColorId` trong Hình 6-1 không chỉ thừa mà thực ra còn mở đường cho bug. Bạn có thể tạo hai dòng có cùng giá trị `red`, `green` và `blue`, nhưng so sánh giá trị `ColorId` sẽ không phản ánh rằng đây là cùng một màu.

![Hình 6-1. Field ColorId thừa, khiến có thể tồn tại hai dòng có cùng giá trị](images/06-tackling-complex-business-logic/fig-01.png)

*Hình 6-1. Field `ColorId` thừa, khiến có thể tồn tại hai dòng có cùng giá trị*

**Ubiquitous language**

Chỉ dựa vào các kiểu dữ liệu nguyên thủy của thư viện chuẩn ngôn ngữ (chuỗi, số nguyên, hay dictionary) để biểu diễn các khái niệm của business domain được gọi là code smell primitive obsession (ám ảnh kiểu nguyên thủy).[4] Ví dụ, xét class sau:

```csharp
class Person
{
    private int    _id;
    private string _firstName;
    private string _lastName;
    private string _landlinePhone;
    private string _mobilePhone;
    private string _email;
    private int    _heightMetric;
    private string _countryCode;

    public Person(...) {...}
}

static void Main(string[] args)
{
    var dave = new Person(
        id: 30217,
        firstName: "Dave",
        lastName: "Ancelovici",
        landlinePhone: "023745001",
        mobilePhone: "0873712503",
        email: "dave@learning-ddd.com",
        heightMetric: 180,
        countryCode: "BG");
}
```

Trong bản hiện thực class `Person` ở trên, hầu hết giá trị có kiểu `String` và được gán dựa trên quy ước. Ví dụ, đầu vào của `landlinePhone` phải là số điện thoại cố định hợp lệ, và `countryCode` phải là mã quốc gia hợp lệ gồm hai chữ cái viết hoa. Dĩ nhiên, hệ thống không thể tin người dùng luôn cung cấp giá trị đúng, nên class phải kiểm tra tính hợp lệ của mọi field đầu vào.

Cách làm này tạo ra nhiều rủi ro thiết kế. Thứ nhất, logic kiểm tra hợp lệ dễ bị lặp. Thứ hai, khó buộc phải gọi logic kiểm tra trước khi giá trị được sử dụng. Điều đó sẽ càng khó trong tương lai, khi codebase được các kỹ sư khác phát triển tiếp.

Hãy so sánh với thiết kế khác sau đây của cùng object, lần này tận dụng value object:

```csharp
class Person {
    private PersonId     _id;
    private Name         _name;
    private PhoneNumber  _landline;
    private PhoneNumber  _mobile;
    private EmailAddress _email;
    private Height       _height;
    private CountryCode  _country;

    public Person(...) { ... }
}

static void Main(string[] args)
{
    var dave = new Person(
        id:       new PersonId(30217),
        name:     new Name("Dave", "Ancelovici"),
        landline: PhoneNumber.Parse("023745001"),
        mobile:   PhoneNumber.Parse("0873712503"),
        email:    EmailAddress.Parse("dave@learning-ddd.com”),
        height:   Height.FromMetric(180),
        country:  CountryCode.Parse("BG"));
}
```

Trước hết, hãy để ý độ rõ ràng tăng lên. Lấy biến `country` làm ví dụ. Không cần phải dài dòng gọi nó là “countryCode” để truyền đạt ý định rằng nó chứa mã quốc gia chứ không phải, chẳng hạn, tên đầy đủ của quốc gia. Value object làm ý định rõ ràng, ngay cả với tên biến ngắn hơn.

Thứ hai, không cần kiểm tra giá trị trước khi gán, vì logic kiểm tra nằm ngay trong chính các value object. Tuy nhiên, hành vi của value object không chỉ giới hạn ở việc kiểm tra hợp lệ. Value object tỏa sáng nhất khi chúng tập trung hóa business logic thao tác trên các giá trị. Logic gắn kết được hiện thực ở một chỗ và dễ test. Quan trọng nhất, value object thể hiện các khái niệm của business domain: chúng khiến code nói ubiquitous language.

Hãy xem việc biểu diễn các khái niệm chiều cao, số điện thoại và màu sắc dưới dạng value object làm cho hệ thống kiểu thu được phong phú và trực quan khi dùng ra sao.

So với một giá trị dạng số nguyên, value object `Height` vừa làm rõ ý định, vừa tách phép đo khỏi một đơn vị đo cụ thể. Ví dụ, value object `Height` có thể được khởi tạo bằng cả đơn vị mét lẫn đơn vị Anh, giúp dễ dàng chuyển đổi giữa các đơn vị, tạo biểu diễn chuỗi, và so sánh các giá trị khác đơn vị:

```csharp
var heightMetric = Height.Metric(180);
var heightImperial = Height.Imperial(5, 3);

var string1 = heightMetric.ToString();              // "180cm"
var string2 = heightImperial.ToString();            // "5 feet 3 inches"
var string3 = heightMetric.ToImperial().ToString(); // "5 feet 11 inches"

var firstIsHigher = heightMetric > heightImperial; // true
```

Value object `PhoneNumber` có thể đóng gói logic phân tích một giá trị chuỗi, kiểm tra tính hợp lệ, và trích các thuộc tính khác nhau của số điện thoại; ví dụ, quốc gia của số đó và loại số điện thoại (cố định hay di động):

```csharp
var phone = PhoneNumber.Parse("+359877123503");
var country = phone.Country;                        // "BG"
var phoneType = phone.PhoneType;                    // "MOBILE"
var isValid = PhoneNumber.IsValid("+972120266680"); // false
```

Ví dụ sau cho thấy sức mạnh của value object khi nó đóng gói toàn bộ business logic thao tác trên dữ liệu và tạo ra các instance mới của value object:

```csharp
var red = Color.FromRGB(255, 0, 0);
var green = Color.Green;
var yellow = red.MixWith(green);
var yellowString = yellow.ToString();                // "#FFFF00"
```

Như bạn thấy trong các ví dụ trên, value object loại bỏ nhu cầu dùng quy ước, chẳng hạn phải nhớ rằng chuỗi này là email còn chuỗi kia là số điện thoại, và nhờ đó khiến việc dùng mô hình object ít sai sót hơn và trực quan hơn.

**Cách hiện thực**

Vì thay đổi bất kỳ field nào của value object đều cho ra một giá trị khác, value object được hiện thực như các object bất biến (immutable). Thay đổi một field của value object về mặt khái niệm tạo ra một giá trị khác, tức một instance value object khác. Do đó, khi một hành động được thực thi cho ra giá trị mới, như trường hợp dùng method `MixWith` sau, nó không sửa instance gốc mà tạo và trả về một instance mới:

```csharp
public class Color
{
    public readonly byte Red;
    public readonly byte Green;
    public readonly byte Blue;

    public Color(byte r, byte g, byte b)
    {
        this.Red = r;
        this.Green = g;
        this.Blue = b;
    }

    public Color MixWith(Color other)
    {
        return new Color(
            r: (byte) Math.Min(this.Red + other.Red, 255),
            g: (byte) Math.Min(this.Green + other.Green, 255),
            b: (byte) Math.Min(this.Blue + other.Blue, 255)
        );
    }

    ...
}
```

Vì sự bằng nhau của value object dựa trên giá trị chứ không dựa trên field `id` hay tham chiếu, điều quan trọng là override và hiện thực đúng các phép kiểm tra bằng nhau. Ví dụ, trong C#:[5]

```csharp
public class Color
{
    ...

    public override bool Equals(object obj)
    {
        var other = obj as Color;
        return other != null &&
            this.Red == other.Red &&
            this.Green == other.Green &&
            this.Blue == other.Blue;
    }

    public static bool operator == (Color lhs, Color rhs)
    {
        if (Object.ReferenceEquals(lhs, null)) {
            return Object.ReferenceEquals(rhs, null);
        }
        return lhs.Equals(rhs);
    }

    public static bool operator != (Color lhs, Color rhs)
    {
        return !(lhs == rhs);
    }

    public override int GetHashCode()
    {
        return ToString().GetHashCode();
    }

    ...
}
```

Mặc dù dùng `String` của thư viện lõi để biểu diễn các giá trị đặc thù của domain là trái với ý niệm value object, trong .NET, Java và các ngôn ngữ khác, kiểu string được hiện thực đúng như một value object. String là immutable, vì mọi thao tác đều cho ra một instance mới. Hơn nữa, kiểu string đóng gói một hành vi phong phú, tạo instance mới bằng cách thao tác trên giá trị của một hay nhiều chuỗi: trim, nối nhiều chuỗi, thay ký tự, lấy chuỗi con và các method khác.

**Khi nào dùng value object**

Câu trả lời đơn giản là: bất cứ khi nào có thể. Value object không chỉ khiến code diễn đạt tốt hơn và đóng gói business logic vốn hay bị phân tán, mà pattern này còn làm code an toàn hơn. Vì value object immutable, hành vi của chúng không có side effect và là thread safe.

Từ góc nhìn business domain, một quy tắc kinh nghiệm hữu ích là dùng value object cho những phần tử của domain mô tả thuộc tính của các object khác. Điều này đặc biệt áp dụng cho thuộc tính của entity, sẽ được bàn ở mục tiếp theo. Các ví dụ bạn thấy ở trên dùng value object để mô tả một người, gồm ID, tên, số điện thoại, email, v.v. Những ví dụ khác dùng value object gồm các loại trạng thái, mật khẩu, và nhiều khái niệm đặc thù của business domain khác có thể được nhận diện bằng giá trị, nên không cần field định danh tường minh. Một cơ hội đặc biệt quan trọng để đưa vào value object là khi mô hình hóa tiền và các giá trị tiền tệ khác. Dựa vào kiểu nguyên thủy để biểu diễn tiền không chỉ hạn chế khả năng đóng gói mọi business logic liên quan đến tiền vào một chỗ, mà còn thường dẫn đến các bug nguy hiểm, như lỗi làm tròn và các vấn đề khác liên quan đến độ chính xác.

#### Entity

*Entity* là đối lập của value object. Nó cần một field định danh tường minh để phân biệt các instance khác nhau của entity. Một ví dụ đơn giản về entity là một con người. Xét class sau:

```csharp
class Person
{
    public Name Name { get; set; }

    public Person(Name name)
    {
        this.Name = name;
    }
}
```

Class chỉ chứa một field: `name` (một value object). Tuy nhiên, thiết kế này chưa tối ưu vì những người khác nhau có thể trùng tên và có tên giống hệt nhau. Dĩ nhiên điều đó không khiến họ là cùng một người. Do đó, cần một field định danh để nhận diện con người cho đúng:

```csharp
class Person
{
    public readonly PersonId Id;
    public Name Name { get; set; }

    public Person(PersonId id, Name name)
    {
        this.Id = id;
        this.Name = name;
    }
}
```

Trong đoạn code trên, ta đã đưa vào field định danh `Id` kiểu `PersonId`. `PersonId` là một value object, và nó có thể dùng bất kỳ kiểu dữ liệu nền nào phù hợp với nhu cầu của business domain. Ví dụ, `Id` có thể là một GUID, một số, một chuỗi, hoặc một giá trị đặc thù của domain như số an sinh xã hội (Social Security number).

Yêu cầu trọng tâm đối với field định danh là nó phải duy nhất cho mỗi instance của entity: cho mỗi người, trong trường hợp của ta (Hình 6-2). Hơn nữa, trừ những ngoại lệ rất hiếm, giá trị field định danh của entity nên giữ bất biến suốt vòng đời của entity. Điều này dẫn ta đến khác biệt khái niệm thứ hai giữa value object và entity.

![Hình 6-2. Đưa vào một field định danh tường minh, cho phép phân biệt các instance của object ngay cả khi giá trị của tất cả field khác giống hệt nhau](images/06-tackling-complex-business-logic/fig-02.png)

*Hình 6-2. Đưa vào một field định danh tường minh, cho phép phân biệt các instance của object ngay cả khi giá trị của tất cả field khác giống hệt nhau*

Trái với value object, entity không immutable và được kỳ vọng sẽ thay đổi. Một khác biệt khác giữa entity và value object là value object mô tả thuộc tính của entity. Ở phần trước của chương, bạn đã thấy ví dụ về entity `Person` có hai value object mô tả mỗi instance: `PersonId` và `Name`.

Entity là khối xây dựng thiết yếu của mọi business domain. Dù vậy, bạn có thể đã nhận thấy rằng ở phần trước của chương tôi không đưa “entity” vào danh sách khối xây dựng của domain model. Đó không phải nhầm lẫn. Lý do “entity” bị bỏ ra là chúng ta không hiện thực entity một cách độc lập, mà chỉ trong ngữ cảnh của pattern aggregate.

#### Aggregate

Aggregate là một *entity*: nó cần field định danh tường minh và trạng thái của nó được kỳ vọng thay đổi trong vòng đời của một instance. Tuy nhiên, nó còn hơn nhiều so với một entity. Mục tiêu của pattern là bảo vệ tính nhất quán của dữ liệu. Vì dữ liệu của aggregate là mutable, có những hệ quả và thách thức mà pattern phải giải quyết để giữ trạng thái của nó nhất quán mọi lúc.

**Cưỡng chế tính nhất quán**

Vì trạng thái của aggregate có thể thay đổi, điều này mở ra nhiều cách khiến dữ liệu của nó bị hỏng. Để cưỡng chế tính nhất quán của dữ liệu, pattern aggregate vạch một ranh giới rõ ràng giữa aggregate và phạm vi bên ngoài: aggregate là một ranh giới cưỡng chế nhất quán (consistency enforcement boundary). Logic của aggregate phải kiểm tra mọi sửa đổi đến và bảo đảm các thay đổi không mâu thuẫn với business rule của nó.

Từ góc độ hiện thực, tính nhất quán được cưỡng chế bằng cách chỉ cho phép business logic của chính aggregate sửa trạng thái của nó. Mọi tiến trình hay object bên ngoài aggregate chỉ được phép đọc trạng thái của aggregate. Trạng thái chỉ có thể thay đổi bằng cách thực thi các method tương ứng trong public interface của aggregate.

Các method sửa trạng thái được công bố trong public interface của aggregate thường được gọi là *command*, như trong “một mệnh lệnh để làm gì đó”. Command có thể được hiện thực theo hai cách. Thứ nhất, nó có thể được hiện thực như một public method thông thường của object aggregate:

```csharp
public class Ticket
{
    ...

    public void AddMessage(UserId from, string body)
    {
        var message = new Message(from, body);
        _messages.Append(message);
    }

    ...
}
```

Cách khác, command có thể được biểu diễn dưới dạng [parameter object](https://oreil.ly/4hNtn) đóng gói mọi đầu vào cần thiết để thực thi command:

```csharp
public class Ticket
{
    ...

    public void Execute(AddMessage cmd)
    {
        var message = new Message(cmd.from, cmd.body);
        _messages.Append(message);
    }

    ...
}
```

Cách biểu diễn command trong code của aggregate là tùy sở thích. Tôi thích cách tường minh hơn: định nghĩa các cấu trúc command và truyền chúng theo kiểu đa hình vào method `Execute` tương ứng.

Public interface của aggregate chịu trách nhiệm kiểm tra đầu vào và cưỡng chế mọi business rule và invariant liên quan. Ranh giới chặt chẽ này cũng bảo đảm mọi business logic liên quan đến aggregate được hiện thực ở một chỗ: chính aggregate. [6]

Điều này khiến application layer, lớp điều phối các thao tác trên aggregate [7], khá đơn giản: tất cả việc nó phải làm là nạp trạng thái hiện tại của aggregate, thực thi hành động cần thiết, lưu trạng thái đã sửa, và trả kết quả thao tác cho bên gọi:

```csharp
01  public ExecutionResult Escalate(TicketId id, EscalationReason reason)
02  {
03      try
04      {
05          var ticket = _ticketRepository.Load(id);
06          var cmd = new Escalate(reason);
07          ticket.Execute(cmd);
08          _ticketRepository.Save(ticket);
09          return ExecutionResult.Success();
10      }
11      catch (ConcurrencyException ex)
12      {
13          return ExecutionResult.Error(ex);
14      }
15  }
```

Hãy chú ý đến phần kiểm tra đồng thời trong đoạn code trên (dòng 11). Nó tối quan trọng để bảo vệ tính nhất quán của trạng thái aggregate.[8] Nếu nhiều tiến trình đang cập nhật đồng thời cùng một aggregate, ta phải ngăn transaction đến sau ghi đè mù quáng lên các thay đổi mà transaction đầu đã commit. Trong trường hợp đó, tiến trình thứ hai phải được báo rằng trạng thái mà nó dựa vào để ra quyết định đã lỗi thời, và nó phải thử lại thao tác.

Vì vậy, database dùng để lưu aggregate phải hỗ trợ quản lý đồng thời (concurrency management). Ở dạng đơn giản nhất, aggregate nên giữ một field version được tăng sau mỗi lần cập nhật:

```csharp
class Ticket
{
    TicketId _id;
    int      _version;

    ...
}
```

Khi commit một thay đổi vào database, ta phải bảo đảm version đang bị ghi đè khớp với version đã đọc ban đầu. Ví dụ, trong SQL:

```sql
01  UPDATE tickets
02  SET ticket_status = @new_status,
03  agg_version = agg_version + 1
04  WHERE ticket_id=@id and agg_version=@expected_version;
```

Câu lệnh SQL này áp các thay đổi đã thực hiện trên trạng thái của instance aggregate (dòng 2), và tăng bộ đếm version (dòng 3), nhưng chỉ khi version hiện tại bằng version đã đọc trước khi áp thay đổi vào trạng thái aggregate (dòng 4).

Dĩ nhiên, quản lý đồng thời có thể được hiện thực ở nơi khác ngoài relational database. Hơn nữa, document database vốn phù hợp hơn để làm việc với aggregate. Dù vậy, điều then chốt là bảo đảm database dùng để lưu dữ liệu của aggregate hỗ trợ quản lý đồng thời.

**Ranh giới transaction**

Vì trạng thái của aggregate chỉ có thể được sửa bởi business logic của chính nó, aggregate cũng đóng vai trò một ranh giới transaction. Mọi thay đổi với trạng thái aggregate phải được commit theo kiểu transaction như một thao tác nguyên tử. Nếu trạng thái aggregate bị sửa, thì hoặc mọi thay đổi được commit, hoặc không thay đổi nào được commit.

Hơn nữa, không thao tác hệ thống nào được giả định có transaction trải trên nhiều aggregate. Thay đổi với trạng thái của aggregate chỉ có thể được commit riêng lẻ, mỗi database transaction một aggregate.

Quy tắc mỗi transaction một instance aggregate buộc ta phải thiết kế cẩn thận ranh giới của aggregate, bảo đảm thiết kế đáp ứng các invariant và quy tắc của business domain. Nhu cầu commit thay đổi trên nhiều aggregate là dấu hiệu ranh giới transaction sai, và do đó ranh giới aggregate sai.

Điều này có vẻ áp đặt một hạn chế mô hình hóa. Nếu ta cần sửa nhiều object trong cùng một transaction thì sao? Hãy xem pattern giải quyết tình huống như vậy thế nào.

**Hệ phân cấp entity**

Như đã bàn ở phần trước của chương, ta không dùng entity như một pattern độc lập, mà chỉ như một phần của aggregate. Hãy xem khác biệt cơ bản giữa entity và aggregate, và vì sao entity là khối xây dựng của aggregate chứ không phải của domain model bao trùm.

Có những kịch bản nghiệp vụ trong đó nhiều object cần chia sẻ một ranh giới transaction; ví dụ, khi cả hai có thể bị sửa đồng thời, hoặc business rule của object này phụ thuộc vào trạng thái của object kia.

DDD quy định rằng thiết kế hệ thống nên được dẫn dắt bởi business domain của nó. Aggregate cũng không ngoại lệ. Để hỗ trợ các thay đổi trên nhiều object phải được áp trong một transaction nguyên tử, pattern aggregate giống như một hệ phân cấp entity, tất cả cùng chia sẻ tính nhất quán transaction, như Hình 6-3.

![Hình 6-3. Aggregate như một hệ phân cấp entity](images/06-tackling-complex-business-logic/fig-03.png)

*Hình 6-3. Aggregate như một hệ phân cấp entity*

Hệ phân cấp chứa cả entity lẫn value object, và tất cả đều thuộc cùng một aggregate nếu chúng bị ràng buộc bởi business logic của domain.

Đó là lý do pattern có tên “aggregate” (tập hợp): nó tập hợp các business entity và value object thuộc cùng một ranh giới transaction.

Đoạn code sau minh họa một business rule trải trên nhiều entity thuộc ranh giới của aggregate: “Nếu agent không mở một ticket đã escalate trong vòng 50% giới hạn thời gian phản hồi, ticket được tự động gán lại cho agent khác”:

```csharp
01  public class Ticket
02  {
03      ...
04      List<Message> _messages;
05      ...
06
07      public void Execute(EvaluateAutomaticActions cmd)
08      {
09          if (this.IsEscalated && this.RemainingTimePercentage < 0.5 &&
10              GetUnreadMessagesCount(for: AssignedAgent) > 0)
11          {
12              _agent = AssignNewAgent();
13          }
14      }
15
16      public int GetUnreadMessagesCount(UserId id)
17      {
18          return _messages.Where(x => x.To == id && !x.WasRead).Count();
19      }
20
21      ...
22  }
```

Method này kiểm tra các giá trị của ticket để xem nó đã được escalate chưa và thời gian xử lý còn lại có thấp hơn ngưỡng 50% đã định không (dòng 9). Ngoài ra, nó kiểm tra các message chưa được agent hiện tại đọc (dòng 10). Nếu mọi điều kiện thỏa, ticket được yêu cầu gán lại cho agent khác.

Aggregate bảo đảm mọi điều kiện được kiểm tra trên dữ liệu nhất quán mạnh (strongly consistent), và dữ liệu sẽ không đổi sau khi kiểm tra xong, bằng cách bảo đảm mọi thay đổi với dữ liệu của aggregate được thực hiện như một transaction nguyên tử.

**Tham chiếu đến aggregate khác**

Vì mọi object nằm trong một aggregate chia sẻ cùng ranh giới transaction, có thể nảy sinh vấn đề hiệu năng và khả năng scale nếu aggregate phình quá lớn.

Tính nhất quán của dữ liệu có thể là một nguyên tắc dẫn đường thuận tiện để thiết kế ranh giới của aggregate. Chỉ những thông tin mà business logic của aggregate cần phải strongly consistent mới nên là một phần của aggregate. Mọi thông tin có thể eventually consistent (nhất quán sau cùng) nên nằm ngoài ranh giới aggregate; ví dụ, như một phần của aggregate khác, như Hình 6-4.

![Hình 6-4. Aggregate như ranh giới nhất quán](images/06-tackling-complex-business-logic/fig-04.png)

*Hình 6-4. Aggregate như ranh giới nhất quán*

Quy tắc kinh nghiệm là giữ aggregate càng nhỏ càng tốt và chỉ gồm những object mà business logic của aggregate đòi hỏi phải ở trạng thái strongly consistent:

```csharp
public class Ticket
{
    private UserId          _customer;
    private List<ProductId> _products;
    private UserId          _assignedAgent;
    private List<Message>   _messages;

    ...
}
```

Trong ví dụ trên, aggregate `Ticket` tham chiếu đến một tập message, thuộc ranh giới của aggregate. Ngược lại, khách hàng, tập sản phẩm liên quan đến ticket, và agent được gán không thuộc aggregate, nên được tham chiếu bằng ID.

Lý do đằng sau việc tham chiếu aggregate bên ngoài bằng ID là để hiện thực hóa rằng các object này không thuộc ranh giới của aggregate, và bảo đảm mỗi aggregate có ranh giới transaction riêng.

Để quyết định một entity có thuộc aggregate hay không, hãy xét xem aggregate có chứa business logic nào có thể dẫn đến trạng thái hệ thống không hợp lệ nếu nó làm việc trên dữ liệu eventually consistent hay không. Quay lại ví dụ gán lại ticket nếu agent hiện tại không đọc message mới trong vòng 50% giới hạn thời gian phản hồi. Sẽ ra sao nếu thông tin message đã đọc/chưa đọc là eventually consistent? Nói cách khác, việc nhận xác nhận đã đọc sau một độ trễ nhất định là điều hợp lý. Trong trường hợp đó, có thể chắc rằng một số đáng kể ticket sẽ bị gán lại không cần thiết. Dĩ nhiên điều đó sẽ làm hỏng trạng thái hệ thống. Do đó, dữ liệu trong message thuộc ranh giới của aggregate.

**Aggregate root**

Ta đã thấy ở trên rằng trạng thái của aggregate chỉ có thể được sửa bằng cách thực thi một trong các command của nó. Vì aggregate đại diện cho một hệ phân cấp entity, chỉ một trong số đó nên được chỉ định làm public interface của aggregate: aggregate root, như Hình 6-5.

![Hình 6-5. Aggregate root](images/06-tackling-complex-business-logic/fig-05.png)

*Hình 6-5. Aggregate root*

Xét đoạn trích sau của aggregate `Ticket`:

```csharp
public class Ticket
{
   ...
   List<Message> _messages;
   ...

   public void Execute(AcknowledgeMessage cmd)
   {
      var message = _messages.Where(x => x.Id == cmd.id).First();
      message.WasRead = true;
   }
   ...
}
```

Trong ví dụ này, aggregate công bố một command cho phép đánh dấu một message cụ thể là đã đọc. Dù thao tác sửa một instance của entity `Message`, nó chỉ truy cập được qua aggregate root: `Ticket`.

Ngoài public interface của aggregate root, còn một cơ chế khác để thế giới bên ngoài giao tiếp với aggregate: domain event.

**Domain event**

Domain event là một message mô tả một sự kiện đáng kể đã xảy ra trong business domain. Ví dụ:

- Ticket đã được gán
- Ticket đã được escalate
- Đã nhận message

Vì domain event mô tả điều đã xảy ra, tên của chúng nên được đặt ở thì quá khứ.

Mục tiêu của domain event là mô tả điều đã xảy ra trong business domain và cung cấp mọi dữ liệu cần thiết liên quan đến sự kiện. Ví dụ, domain event sau cho biết ticket cụ thể đã được escalate, vào lúc nào và vì lý do gì:

```json
{
    "ticket-id": "c9d286ff-3bca-4f57-94d4-4d4e490867d1",
    "event-id": 146,
    "event-type": "ticket-escalated",
    "escalation-reason": "missed-sla",
    "escalation-time": 1628970815
}
```

Như hầu hết mọi thứ trong kỹ thuật phần mềm, đặt tên là quan trọng. Hãy bảo đảm tên của domain event phản ánh cô đọng đúng điều đã xảy ra trong business domain.

Domain event là một phần của public interface của aggregate. Aggregate publish domain event của nó. Các tiến trình khác, aggregate khác, hoặc thậm chí hệ thống bên ngoài có thể subscribe và thực thi logic riêng để đáp lại domain event, như Hình 6-6.

![Hình 6-6. Luồng publish domain event](images/06-tackling-complex-business-logic/fig-06.png)

*Hình 6-6. Luồng publish domain event*

Trong đoạn trích sau của aggregate `Ticket`, một domain event mới được khởi tạo (dòng 12) và thêm vào tập domain event của ticket (dòng 13):

```csharp
01  public class Ticket
02  {
03      ...
04      private List<DomainEvent> _domainEvents;
05      ...
06
07      public void Execute(RequestEscalation cmd)
08      {
09          if (!this.IsEscalated && this.RemainingTimePercentage <= 0)
10          {
11              this.IsEscalated = true;
12              var escalatedEvent = new TicketEscalated(_id, cmd.Reason);
13              _domainEvents.Append(escalatedEvent);
14          }
15      }
16
17      ...
18  }
```

Ở Chương 9, chúng ta sẽ bàn cách publish domain event một cách tin cậy đến các subscriber quan tâm.

**Ubiquitous language**

Cuối cùng nhưng không kém phần quan trọng, aggregate nên phản ánh ubiquitous language. Thuật ngữ dùng cho tên aggregate, các data member, các hành động và domain event của nó đều phải được diễn đạt bằng ubiquitous language của bounded context. Như Eric Evans nói, code phải dựa trên cùng ngôn ngữ mà lập trình viên dùng khi nói chuyện với nhau và với domain expert. Điều này đặc biệt quan trọng khi hiện thực business logic phức tạp.

Giờ hãy xem khối xây dựng thứ ba và cuối cùng của domain model.

#### Domain service

Sớm muộn gì bạn cũng có thể gặp business logic không thuộc aggregate hay value object nào, hoặc có vẻ liên quan đến nhiều aggregate. Trong những trường hợp đó, domain-driven design đề xuất hiện thực logic này dưới dạng một *domain service*.

*Domain service* là một object stateless hiện thực business logic. Trong đại đa số trường hợp, logic như vậy điều phối các lời gọi đến nhiều thành phần của hệ thống để thực hiện một phép tính hoặc phân tích.

Quay lại ví dụ aggregate ticket. Nhớ rằng agent được gán có khung thời gian hạn chế để đề xuất giải pháp cho khách hàng. Khung thời gian này không chỉ phụ thuộc vào dữ liệu của ticket (mức ưu tiên và trạng thái escalation), mà còn phụ thuộc vào chính sách của phòng ban của agent về SLA cho mỗi mức ưu tiên, và lịch làm việc (ca trực) của agent: ta không thể kỳ vọng agent phản hồi ngoài giờ làm.

Logic tính khung thời gian phản hồi cần thông tin từ nhiều nguồn: ticket, phòng ban của agent được gán, và lịch làm việc. Điều đó khiến nó là ứng viên lý tưởng để hiện thực thành domain service:

```csharp
public class ResponseTimeFrameCalculationService
{
    ...

    public ResponseTimeframe CalculateAgentResponseDeadline(UserId agentId,
        Priority priority, bool escalated, DateTime startTime)
    {
        var policy = _departmentRepository.GetDepartmentPolicy(agentId);
        var maxProcTime = policy.GetMaxResponseTimeFor(priority);

        if (escalated) {
            maxProcTime = maxProcTime * policy.EscalationFactor;
        }

        var shifts = _departmentRepository.GetUpcomingShifts(agentId,
            startTime, startTime.Add(policy.MaxAgentResponseTime));

        return CalculateTargetTime(maxProcTime, shifts);
    }

    ...
}
```

Domain service giúp dễ dàng điều phối công việc của nhiều aggregate. Tuy nhiên, điều quan trọng là luôn nhớ hạn chế của pattern aggregate: mỗi database transaction chỉ sửa một instance aggregate. Domain service không phải kẽ hở để lách hạn chế này. Quy tắc mỗi transaction một instance vẫn còn nguyên. Thay vào đó, domain service phù hợp để hiện thực logic tính toán đòi hỏi *đọc* dữ liệu của nhiều aggregate.

Cũng cần chỉ ra rằng domain service không liên quan gì đến microservice, service-oriented architecture, hay gần như bất kỳ cách dùng nào khác của từ *service* trong kỹ thuật phần mềm. Nó chỉ là một object stateless dùng để chứa business logic.

### Quản lý độ phức tạp

Như đã nêu ở phần mở đầu chương, pattern aggregate và value object được đưa ra như phương tiện để xử lý độ phức tạp trong việc hiện thực business logic. Hãy xem lý lẽ đằng sau điều này.

Trong cuốn *The Choice*, bậc thầy quản trị kinh doanh Eliyahu M. Goldratt đưa ra một định nghĩa cô đọng mà mạnh mẽ về độ phức tạp của hệ thống. Theo Goldratt, khi bàn về độ phức tạp của một hệ thống, điều ta quan tâm là đánh giá mức khó khăn trong việc điều khiển và dự đoán hành vi của hệ thống. Hai khía cạnh này được phản ánh qua bậc tự do (degrees of freedom) của hệ thống.

Bậc tự do của một hệ thống là các điểm dữ liệu cần để mô tả trạng thái của nó. Xét hai class sau:

```csharp
public class ClassA
{
    public int A { get; set; }
    public int B { get; set; }
    public int C { get; set; }
    public int D { get; set; }
    public int E { get; set; }
}

public class ClassB
{
    private int _a, _d;

    public int A
    {
        get => _a;
        set {
            _a = value;
            B = value / 2;
            C = value / 3;
        }
    }

    public int B { get; private set; }

    public int C { get; private set; }

    public int D
    {
        get => _d;
        set {
            _d = value;
            E = value * 2
        }
    }

    public int E { get; private set; }
}
```

Thoạt nhìn, `ClassB` có vẻ phức tạp hơn `ClassA` nhiều. Nó có cùng số biến, nhưng trên đó còn hiện thực thêm các phép tính. Nó có phức tạp hơn `ClassA` không?

Hãy phân tích cả hai class từ góc độ bậc tự do. Bạn cần bao nhiêu phần tử dữ liệu để mô tả trạng thái của `ClassA`? Câu trả lời là năm: năm biến của nó. Vậy `ClassA` có năm bậc tự do.

Bạn cần bao nhiêu phần tử dữ liệu để mô tả trạng thái của `ClassB`? Nếu nhìn logic gán của các property `A` và `D`, bạn sẽ thấy giá trị của `B`, `C` và `E` là hàm của giá trị `A` và `D`. Nếu biết `A` và `D` là gì, bạn suy ra được giá trị các biến còn lại. Do đó, `ClassB` chỉ có hai bậc tự do. Bạn chỉ cần hai giá trị để mô tả trạng thái của nó.

Quay lại câu hỏi ban đầu, class nào khó điều khiển và dự đoán hành vi hơn? Câu trả lời là class có nhiều bậc tự do hơn, tức `ClassA`. Các invariant được đưa vào `ClassB` làm giảm độ phức tạp của nó. Đó chính là điều mà cả pattern aggregate và value object làm: đóng gói invariant và nhờ đó giảm độ phức tạp.

Toàn bộ business logic liên quan đến trạng thái của một value object nằm trong ranh giới của nó. Với aggregate cũng vậy. Aggregate chỉ có thể bị sửa bởi các method của chính nó. Business logic của nó đóng gói và bảo vệ các invariant nghiệp vụ, nhờ đó giảm bậc tự do.

Vì pattern domain model chỉ áp dụng cho các subdomain có business logic phức tạp, có thể yên tâm giả định đó là các core subdomain, trái tim của phần mềm.

## Kết luận

Pattern domain model nhắm đến các trường hợp business logic phức tạp. Nó gồm ba khối xây dựng chính:

- **Value object**: Các khái niệm của business domain được nhận diện hoàn toàn bằng giá trị của chúng, nên không cần field ID tường minh. Vì thay đổi một field về ngữ nghĩa tạo ra một giá trị mới, value object là immutable. Value object không chỉ mô hình hóa dữ liệu mà cả hành vi: các method thao tác trên giá trị và do đó khởi tạo value object mới.
- **Aggregate**: Một hệ phân cấp entity cùng chia sẻ một ranh giới transaction. Mọi dữ liệu nằm trong ranh giới của aggregate phải strongly consistent để hiện thực business logic của nó. Trạng thái của aggregate và các object bên trong chỉ có thể được sửa qua public interface, bằng cách thực thi các command của aggregate. Các field dữ liệu là read-only đối với thành phần bên ngoài, nhằm bảo đảm mọi business logic liên quan đến aggregate nằm trong ranh giới của nó. Aggregate đóng vai trò ranh giới transaction. Toàn bộ dữ liệu của nó, gồm cả các object bên trong, phải được commit vào database như một transaction nguyên tử. Aggregate có thể giao tiếp với các entity bên ngoài bằng cách publish domain event, là các message mô tả những sự kiện nghiệp vụ quan trọng trong vòng đời của aggregate. Các thành phần khác có thể subscribe các event và dùng chúng để kích hoạt việc thực thi business logic.
- **Domain service**: Một object stateless chứa business logic vốn không thuộc một cách tự nhiên về bất kỳ aggregate hay value object nào của domain model.

Các khối xây dựng của domain model xử lý độ phức tạp của business logic bằng cách đóng gói nó trong ranh giới của value object và aggregate. Việc không thể sửa trạng thái object từ bên ngoài bảo đảm mọi business logic liên quan được hiện thực trong ranh giới của aggregate và value object, và không bị lặp ở application layer.

Ở chương tiếp theo, bạn sẽ học cách nâng cao để hiện thực pattern domain model, lần này biến chiều thời gian thành một phần cố hữu của mô hình.

## Bài tập

1. Phát biểu nào sau đây đúng?
  - a. Value object chỉ có thể chứa dữ liệu.
  - b. Value object chỉ có thể chứa hành vi.
  - c. Value object là immutable.
  - d. Trạng thái của value object có thể thay đổi.
2. Nguyên tắc dẫn đường chung khi thiết kế ranh giới của aggregate là gì?
  - a. Aggregate chỉ có thể chứa một entity vì một database transaction chỉ có thể bao gồm một instance aggregate.
  - b. Aggregate nên được thiết kế càng nhỏ càng tốt, miễn là các yêu cầu nhất quán dữ liệu của business domain được giữ nguyên vẹn.
  - c. Aggregate đại diện cho một hệ phân cấp entity. Do đó, để tối đa hóa tính nhất quán dữ liệu hệ thống, aggregate nên được thiết kế càng rộng càng tốt.
  - d. Tùy trường hợp: với một số business domain, aggregate nhỏ là tốt nhất, còn với số khác, làm việc với aggregate lớn hết mức lại hiệu quả hơn.
3. Vì sao mỗi transaction chỉ có thể commit một instance aggregate?
  - a. Để bảo đảm mô hình chạy được dưới tải cao.
  - b. Để bảo đảm ranh giới transaction đúng.
  - c. Không có yêu cầu như vậy; nó phụ thuộc vào business domain.
  - d. Để có thể làm việc với các database không hỗ trợ multirecord transaction, chẳng hạn key–value store và document store.
4. Phát biểu nào sau đây mô tả đúng nhất quan hệ giữa các khối xây dựng của domain model? Chọn tất cả đáp án đúng.
  - a. Value object mô tả thuộc tính của entity.
  - b. Value object có thể phát domain event.
  - c. Một aggregate chứa một hoặc nhiều entity.
5. Phát biểu nào sau đây đúng về khác biệt giữa active record và aggregate?
  - a. Active record chỉ chứa dữ liệu, còn aggregate chứa cả hành vi.
  - b. Aggregate đóng gói toàn bộ business logic của nó, còn business logic thao tác trên active record có thể nằm ngoài ranh giới của nó.
  - c. Aggregate chỉ chứa dữ liệu, còn active record chứa cả dữ liệu lẫn hành vi.
  - d. Một aggregate chứa một tập active record.

**Chú thích**

[1] Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Boston: Addison-Wesley.

[2] Mọi ví dụ code trong chương này dùng một ngôn ngữ lập trình hướng đối tượng. Tuy nhiên, các khái niệm được bàn không giới hạn ở OOP và cũng phù hợp không kém với mô hình lập trình hàm.

[3] POCO trong .NET, POJO trong Java, POPO trong Python, v.v.

[4] “Primitive Obsession.” (n.d.) Truy cập ngày 13 tháng 6 năm 2021, từ *https://wiki.c2.com/? PrimitiveObsession*.

[5] Trong C# 9.0, kiểu mới `record` hiện thực sự bằng nhau theo giá trị nên không cần override các toán tử bằng nhau.

[6] Còn được gọi là service layer, phần của hệ thống chuyển tiếp các hành động public API đến domain model.

[7] Về bản chất, các thao tác của application layer hiện thực pattern transaction script. Nó phải điều phối thao tác như một transaction nguyên tử. Các thay đổi với toàn bộ aggregate hoặc thành công hoặc thất bại, nhưng không bao giờ commit một trạng thái cập nhật dở dang.

[8] Nhớ rằng application layer là tập hợp các transaction script, và như đã bàn ở Chương 5, quản lý đồng thời là thiết yếu để ngăn các cập nhật cạnh tranh làm hỏng dữ liệu hệ thống.
