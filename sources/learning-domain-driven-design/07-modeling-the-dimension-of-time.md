# Chương 7. Mô hình hóa chiều thời gian

Ở chương trước, bạn đã tìm hiểu về pattern domain model: các khối xây dựng, mục đích và bối cảnh áp dụng. Pattern event-sourced domain model dựa trên cùng tiền đề với pattern domain model. Vẫn là business logic phức tạp và thuộc về core subdomain. Hơn nữa, nó dùng cùng các tactical pattern như domain model: value object, aggregate và domain event.

Khác biệt giữa hai pattern hiện thực này nằm ở cách trạng thái của aggregate được lưu trữ. Event-sourced domain model dùng pattern event sourcing để quản lý trạng thái của aggregate: thay vì lưu trạng thái của aggregate, mô hình sinh ra các domain event mô tả từng thay đổi và dùng chúng làm source of truth cho dữ liệu của aggregate.

Chương này mở đầu bằng việc giới thiệu khái niệm event sourcing. Sau đó, chương trình bày cách kết hợp event sourcing với pattern domain model, tạo thành event-sourced domain model.

## Event Sourcing

*Hãy cho tôi xem flowchart và giấu các bảng của bạn đi, tôi sẽ vẫn tiếp tục mơ hồ. Hãy cho tôi xem các bảng, và thường tôi sẽ không cần flowchart của bạn nữa; nó đã hiển nhiên.*

—Fred Brooks[1]

Hãy dùng lập luận của Fred Brooks để định nghĩa pattern event sourcing và hiểu nó khác cách mô hình hóa và lưu trữ dữ liệu truyền thống ra sao. Xem Bảng 7-1 và phân tích xem bạn có thể học được gì từ dữ liệu này về hệ thống chứa nó.

**Bảng 7-1. Mô hình dựa trên trạng thái**

| **lead-id** | **first-name** | **last-name** | **status** | **phone-number** | **followup-on** | **created-on** | **updated-on** |
|---|---|---|---|---|---|---|---|
| 1 | Sean | Callahan | CONVERTED | 555-1246 |  | 2019-01-31T10:02:40.32Z | … |
| 2 | Sarah | Estrada | CLOSED | 555-4395 |  | 2019-03-29T22:01:41.44Z | … |
| 3 | Stephanie | Brown | CLOSED | 555-1176 |  | 2019-04-15T23:08:45.59Z | … |
| 4 | Sami | Calhoun | CLOSED | 555-1850 |  | 2019-04-25T05:42:17.07Z | … |
| 5 | William | Smith | CONVERTED | 555-3013 |  | 2019-05-14T04:43:57.51Z | … |
| 6 | Sabri | Chan | NEW_LEAD | 555-2900 |  | 2019-06-19T15:01:49.68Z | … |
| 7 | Samantha | Espinosa | NEW_LEAD | 555-8861 |  | 2019-07-17T13:09:59.32Z | … |
| 8 | Hani | Cronin | CLOSED | 555-3018 |  | 2019-10-09T11:40:17.13Z | … |
| 9 | Sian | Espinoza | FOLLOWUP_SET | 555-6461 | 2019-12-04T01:49:08.05Z | 2019-12-04T01:49:08.05Z | … |
| 10 | Sophia | Escamilla | CLOSED | 555-4090 |  | 2019-12-06T09:12:32.56Z | … |
| 11 | William | White | FOLLOWUP_SET | 555-1187 | 2020-01-23T00:33:13.88Z | 2020-01-23T00:33:13.88Z | … |
| 12 | Casey | Davis | CONVERTED | 555-8101 |  | 2020-05-20T09:52:55.95Z | … |
| 13 | Walter | Connor | NEW_LEAD | 555-4753 |  | 2020-04-20T06:52:55.95Z | … |
| 14 | Sophie | Garcia | CONVERTED | 555-1284 |  | 2020-05-06T18:47:04.70Z | … |
| 15 | Sally | Evans | PAYMENT_FAILED | 555-3230 |  | 2020-06-04T14:51:06.15Z | … |
| 16 | Scott | Chatman | NEW_LEAD | 555-6953 |  | 2020-06-09T09:07:05.23Z | … |
| 17 | Stephen | Pinkman | CONVERTED | 555-2326 |  | 2020-07-20T00:56:59.94Z | … |
| 18 | Sara | Elliott | PENDING_PAYMENT | 555-2620 |  | 2020-08-12T17:39:43.25Z | … |
| 19 | Sadie | Edwards | FOLLOWUP_SET | 555-8163 | 2020-10-22T12:40:03.98Z | 2020-10-22T12:40:03.98Z | … |
| 20 | William | Smith | PENDING_PAYMENT | 555-9273 |  | 2020-11-13T08:14:07.17Z | … |

Rõ ràng bảng này được dùng để quản lý khách hàng tiềm năng, hay lead, trong một hệ thống telemarketing. Với mỗi lead, bạn thấy được ID, tên và họ, thời điểm bản ghi được tạo và cập nhật, số điện thoại và trạng thái hiện tại của lead.

Xem xét các trạng thái khác nhau, ta cũng có thể suy ra chu trình xử lý mà mỗi khách hàng tiềm năng trải qua:

- Luồng bán hàng bắt đầu với khách hàng tiềm năng ở trạng thái `NEW_LEAD`.
- Một cuộc gọi bán hàng có thể kết thúc với việc người đó không quan tâm đến lời chào hàng (lead bị `CLOSED`), hẹn một cuộc gọi follow-up (`FOLLOWUP_SET`), hoặc chấp nhận lời chào hàng (`PENDING_PAYMENT`).
- Nếu thanh toán thành công, lead được `CONVERTED` thành khách hàng. Ngược lại, thanh toán có thể thất bại: `PAYMENT_FAILED`.

Chỉ cần phân tích schema của một bảng và dữ liệu trong đó mà ta đã thu thập được khá nhiều thông tin. Ta thậm chí có thể đoán ubiquitous language nào đã được dùng khi mô hình hóa dữ liệu. Nhưng bảng đó thiếu thông tin gì?

Dữ liệu trong bảng ghi lại trạng thái hiện tại của các lead, nhưng thiếu câu chuyện về việc mỗi lead đã đi đến trạng thái hiện tại như thế nào. Ta không thể phân tích những gì đã xảy ra trong vòng đời của lead. Ta không biết đã có bao nhiêu cuộc gọi trước khi một lead trở thành `CONVERTED`. Khách mua ngay, hay đã có một hành trình bán hàng dài? Dựa trên dữ liệu lịch sử, có đáng cố liên hệ một người sau nhiều lần follow-up không, hay hiệu quả hơn là đóng lead và chuyển sang một khách hàng triển vọng hơn? Không có thông tin nào như vậy ở đó. Tất cả những gì ta biết là trạng thái hiện tại của các lead.

Những câu hỏi này phản ánh các mối quan tâm nghiệp vụ thiết yếu để tối ưu quy trình bán hàng. Từ góc độ kinh doanh, việc phân tích dữ liệu và tối ưu quy trình dựa trên kinh nghiệm là rất quan trọng. Một trong những cách bổ sung thông tin còn thiếu là dùng event sourcing.

Pattern event sourcing đưa chiều thời gian vào mô hình dữ liệu. Thay vì schema phản ánh trạng thái hiện tại của aggregate, một hệ thống dựa trên event sourcing lưu các event ghi lại mọi thay đổi trong vòng đời của aggregate.

Xét khách hàng `CONVERTED` ở dòng 12 trong Bảng 7-1. Listing sau minh họa dữ liệu của người này sẽ được biểu diễn thế nào trong một hệ thống event-sourced:

```json
{
    "lead-id": 12,
    "event-id": 0,
    "event-type": "lead-initialized",
    "first-name": "Casey",
    "last-name": "David",
    "phone-number": "555-2951",
    "timestamp": "2020-05-20T09:52:55.95Z"
},
{
    "lead-id": 12,
    "event-id": 1,
    "event-type": "contacted",
    "timestamp": "2020-05-20T12:32:08.24Z"
},
{
    "lead-id": 12,
    "event-id": 2,
    "event-type": "followup-set",
    "followup-on": "2020-05-27T12:00:00.00Z",
    "timestamp": "2020-05-20T12:32:08.24Z"
},
{
    "lead-id": 12,
    "event-id": 3,
    "event-type": "contact-details-updated",
    "first-name": "Casey",
    "last-name": "Davis",
    "phone-number": "555-8101",
    "timestamp": "2020-05-20T12:32:08.24Z"
},
{
    "lead-id": 12,
    "event-id": 4,
    "event-type": "contacted",
    "timestamp": "2020-05-27T12:02:12.51Z"
},
{
    "lead-id": 12,
    "event-id": 5,
    "event-type": "order-submitted",
    "payment-deadline": "2020-05-30T12:02:12.51Z",
    "timestamp": "2020-05-27T12:02:12.51Z"
},
{
    "lead-id": 12,
    "event-id": 6,
    "event-type": "payment-confirmed",
    "status": "converted",
    "timestamp": "2020-05-27T12:38:44.12Z"
}
```

Các event trong listing kể lại câu chuyện của khách hàng. Lead được tạo trong hệ thống (event 0) và được một nhân viên bán hàng liên hệ khoảng hai giờ sau đó (event 1). Trong cuộc gọi, hai bên thống nhất nhân viên bán hàng sẽ gọi lại một tuần sau (event 2), nhưng tới một số điện thoại khác (event 3). Nhân viên bán hàng cũng sửa một lỗi chính tả trong họ của khách (event 3). Lead được liên hệ đúng ngày giờ đã hẹn (event 4) và đặt một đơn hàng (event 5). Đơn hàng phải được thanh toán trong ba ngày (event 5), nhưng khoản thanh toán được nhận sau đó khoảng nửa giờ (event 6), và lead được chuyển thành khách hàng mới.

Như đã thấy ở trên, trạng thái của khách hàng có thể dễ dàng được project (chiếu) ra từ các domain event này. Tất cả những gì cần làm là lần lượt áp dụng logic biến đổi đơn giản lên từng event:

```csharp
public class LeadStateProjection
{
    public long LeadId { get; private set; }
    public string FirstName { get; private set; }
    public string LastName { get; private set; }
    public LeadStatus Status { get; private set; }
    public PhoneNumber PhoneNumber { get; private set; }
    public DateTime? FollowupOn { get; private set; }
    public DateTime CreatedOn { get; private set; }
    public DateTime UpdatedOn { get; private set; }
    public int Version { get; private set; }

    public void Apply(LeadInitialized @event)
    {
        LeadId = @event.LeadId;
        Status = LeadStatus.NEW_LEAD;
        FirstName = @event.FirstName;
        LastName = @event.LastName;
        PhoneNumber = @event.PhoneNumber;
        CreatedOn = @event.Timestamp;
        UpdatedOn = @event.Timestamp;
        FollowupOn = null;
        Version = 0;
    }

    public void Apply(Contacted @event)
    {
        UpdatedOn = @event.Timestamp;
        FollowupOn = null;
        Version += 1;
    }

    public void Apply(FollowupSet @event)
    {
        UpdatedOn = @event.Timestamp;
        FollowupOn = @event.FollowupOn;
        Status = LeadStatus.FOLLOWUP_SET;
        Version += 1;
    }

    public void Apply(ContactDetailsChanged @event)
    {
        FirstName = @event.FirstName;
        LastName = @event.LastName;
        PhoneNumber = @event.PhoneNumber;
        UpdatedOn = @event.Timestamp;
        Version += 1;
    }

    public void Apply(OrderSubmitted @event)
    {
        UpdatedOn = @event.Timestamp;
        Status = LeadStatus.PENDING_PAYMENT;
        Version += 1;
    }

    public void Apply(PaymentConfirmed @event)
    {
        UpdatedOn = @event.Timestamp;
        Status = LeadStatus.CONVERTED;
        Version += 1;
    }
}
```

Duyệt qua các event của một aggregate và lần lượt đưa chúng vào các overload tương ứng của method `Apply` sẽ cho ra đúng biểu diễn trạng thái được mô hình hóa trong Bảng 7-1.

Hãy chú ý field `Version` được tăng lên sau khi áp dụng mỗi event. Giá trị của nó thể hiện tổng số lần business entity đã bị sửa đổi. Hơn nữa, giả sử ta áp dụng một tập con các event. Khi đó, ta có thể “du hành thời gian”: ta có thể project trạng thái của entity tại bất kỳ thời điểm nào trong vòng đời của nó bằng cách chỉ áp dụng các event liên quan. Ví dụ, nếu cần trạng thái của entity ở version 5, ta chỉ áp dụng năm event đầu tiên.

Cuối cùng, ta không bị giới hạn ở việc chỉ project một biểu diễn trạng thái duy nhất từ các event! Hãy xét các kịch bản sau.

### Tìm kiếm

Bạn phải hiện thực chức năng tìm kiếm. Tuy nhiên, vì thông tin liên hệ của lead (tên, họ và số điện thoại) có thể được cập nhật, các nhân viên bán hàng có thể không biết những thay đổi do đồng nghiệp thực hiện và muốn tìm lead bằng thông tin liên hệ, kể cả các giá trị cũ. Ta có thể dễ dàng project thông tin lịch sử:

```csharp
public class LeadSearchModelProjection
{
    public long LeadId { get; private set; }
    public HashSet<string> FirstNames { get; private set; }
    public HashSet<string> LastNames { get; private set; }
    public HashSet<PhoneNumber> PhoneNumbers { get; private set; }
    public int Version { get; private set; }
    public void Apply(LeadInitialized @event)
    {
        LeadId = @event.LeadId;
        FirstNames = new HashSet<string>();
        LastNames = new HashSet<string>();
        PhoneNumbers = new HashSet<PhoneNumber>();

        FirstNames.Add(@event.FirstName);
        LastNames.Add(@event.LastName);
        PhoneNumbers.Add(@event.PhoneNumber);

        Version = 0;
    }

    public void Apply(ContactDetailsChanged @event)
    {
        FirstNames.Add(@event.FirstName);
        LastNames.Add(@event.LastName);
        PhoneNumbers.Add(@event.PhoneNumber);

        Version += 1;
    }

    public void Apply(Contacted @event) {
        Version += 1;
    }
    public void Apply(FollowupSet @event) {
        Version += 1;
    }
    public void Apply(OrderSubmitted @event) {
        Version += 1;
    }
    public void Apply(PaymentConfirmed @event) {
        Version += 1;
    }
}
```

Logic projection dùng các event `LeadInitialized` và `ContactDetailsChanged` để điền vào các tập tương ứng chứa thông tin cá nhân của lead. Các event khác bị bỏ qua vì chúng không ảnh hưởng đến trạng thái của mô hình cụ thể này.

Áp dụng logic projection này lên các event của Casey Davis trong ví dụ trước sẽ cho ra trạng thái sau:

```text
LeadId: 12
FirstNames: ['Casey']
LastNames: ['David', 'Davis']
PhoneNumbers: ['555-2951', '555-8101']
Version: 6
```

### Phân tích

Bộ phận business intelligence yêu cầu bạn cung cấp một biểu diễn dữ liệu lead thuận tiện hơn cho việc phân tích. Trong nghiên cứu hiện tại, họ muốn lấy số cuộc gọi follow-up đã được hẹn cho từng lead. Sau đó họ sẽ lọc dữ liệu các lead đã chuyển đổi và đã đóng, rồi dùng mô hình để tối ưu quy trình bán hàng. Hãy project dữ liệu mà họ yêu cầu:

```csharp
public class AnalysisModelProjection
{
    public long LeadId { get; private set; }
    public int Followups { get; private set; }
    public LeadStatus Status { get; private set; }
    public int Version { get; private set; }

    public void Apply(LeadInitialized @event)
    {
        LeadId = @event.LeadId;
        Followups = 0;
        Status = LeadStatus.NEW_LEAD;
        Version = 0;
    }

    public void Apply(Contacted @event)
    {
        Version += 1;
    }

    public void Apply(FollowupSet @event)
    {
        Status = LeadStatus.FOLLOWUP_SET;
        Followups += 1;
        Version += 1;
    }

    public void Apply(ContactDetailsChanged @event)
    {
        Version += 1;
    }

    public void Apply(OrderSubmitted @event)
    {
        Status = LeadStatus.PENDING_PAYMENT;
        Version += 1;
    }

    public void Apply(PaymentConfirmed @event)
    {
        Status = LeadStatus.CONVERTED;
        Version += 1;
    }
}
```

Logic trên duy trì một bộ đếm số lần các event follow-up xuất hiện trong các event của lead. Nếu áp dụng projection này lên các event của aggregate trong ví dụ, nó sẽ sinh ra trạng thái sau:

```text
LeadId: 12
Followups: 1
Status: Converted
Version: 6
```

Logic hiện thực trong các ví dụ trên project các mô hình tối ưu cho tìm kiếm và tối ưu cho phân tích ngay trong bộ nhớ. Tuy nhiên, để thực sự hiện thực chức năng được yêu cầu, ta phải lưu các mô hình đã project vào database. Ở Chương 8, bạn sẽ tìm hiểu một pattern cho phép làm điều đó: command-query responsibility segregation (CQRS).

### Source of truth

Để pattern event sourcing hoạt động, mọi thay đổi trạng thái của một object phải được biểu diễn và lưu dưới dạng event. Các event này trở thành source of truth (nguồn sự thật) của hệ thống (do đó có tên pattern). Quá trình này được thể hiện trong Hình 7-1.

![Hình 7-1. Event-sourced aggregate](images/07-modeling-the-dimension-of-time/fig-01.png)

*Hình 7-1. Event-sourced aggregate*

Database lưu các event của hệ thống là nơi lưu trữ duy nhất có strong consistency: source of truth của hệ thống. Tên gọi được chấp nhận cho database dùng để lưu event là *event store*.

### Event store

Event store không được cho phép sửa hay xóa event[2] vì nó là kho lưu trữ chỉ ghi thêm (append-only). Để hỗ trợ hiện thực pattern event sourcing, tối thiểu event store phải hỗ trợ các chức năng sau: lấy tất cả event thuộc về một business entity cụ thể và ghi thêm event. Ví dụ:

```csharp
interface IEventStore
{
    IEnumerable<Event> Fetch(Guid instanceId);
    void Append(Guid instanceId, Event[] newEvents, int expectedVersion);
}
```

Tham số `expectedVersion` trong method `Append` cần thiết để hiện thực optimistic concurrency management: khi ghi thêm event mới, bạn cũng chỉ định version của entity mà bạn dựa vào để ra quyết định. Nếu nó đã *cũ (stale)*, tức là có event mới được thêm sau version mong đợi, event store phải phát ra một concurrency exception.

Trong hầu hết hệ thống, cần thêm các endpoint để hiện thực pattern CQRS, như ta sẽ bàn ở chương sau.

> **Lưu ý**
>
> Về bản chất, pattern event sourcing không có gì mới. Ngành tài chính dùng event để biểu diễn các thay đổi trong sổ cái (ledger). Ledger là một log chỉ ghi thêm, ghi lại các giao dịch. Trạng thái hiện tại (ví dụ số dư tài khoản) luôn có thể được suy ra bằng cách “project” các bản ghi trong ledger.

## Event-sourced domain model

Domain model nguyên bản duy trì một biểu diễn trạng thái của các aggregate và phát ra một số domain event chọn lọc. Event-sourced domain model chỉ dùng domain event để mô hình hóa vòng đời của aggregate. Mọi thay đổi trạng thái của aggregate đều phải được thể hiện dưới dạng domain event.

Mỗi thao tác trên một event-sourced aggregate đi theo kịch bản sau:

- Tải các domain event của aggregate.
- Tái tạo một biểu diễn trạng thái: project các event thành biểu diễn trạng thái có thể dùng để ra quyết định nghiệp vụ.
- Thực thi command của aggregate để chạy business logic, và do đó sinh ra các domain event mới.
- Commit các domain event mới vào event store.

Quay lại ví dụ aggregate `Ticket` ở Chương 6, hãy xem nó được hiện thực dưới dạng event-sourced aggregate như thế nào.

Application service đi theo kịch bản mô tả ở trên: nó tải các event của ticket liên quan, rehydrate instance của aggregate, gọi command tương ứng và lưu thay đổi trở lại database:

```csharp
01  public class TicketAPI
02  {
03      private ITicketsRepository _ticketsRepository;
04      ...
05
06      public void RequestEscalation(TicketId id, EscalationReason reason)
07      {
08          var events = _ticketsRepository.LoadEvents(id);
09          var ticket = new Ticket(events);
10          var originalVersion = ticket.Version;
11          var cmd = new RequestEscalation(reason);
12          ticket.Execute(cmd);
13          _ticketsRepository.CommitChanges(ticket, originalVersion);
14      }
15
16      ...
17  }
```

Logic rehydration của aggregate `Ticket` trong constructor (dòng 27 đến 31) khởi tạo một instance của class state projector, `TicketState`, rồi lần lượt gọi method `AppendEvent` của nó cho từng event của ticket:

```csharp
18  public class Ticket
19  {
20      ...
21      private List<DomainEvent> _domainEvents = new List<DomainEvent>();
22      private TicketState _state;
23      ...
24
25      public Ticket(IEnumerable<IDomainEvents> events)
26      {
27          _state = new TicketState();
28          foreach (var e in events)
29          {
30              AppendEvent(e);
31          }
32      }
```

`AppendEvent` chuyển các event đến cho logic projection của `TicketState`, từ đó tạo ra biểu diễn trong bộ nhớ của trạng thái hiện tại của ticket:

```csharp
33      private void AppendEvent(IDomainEvent @event)
34      {
35          _domainEvents.Append(@event);
36          // Dynamically call the correct overload of the "Apply" method.
37          ((dynamic)state).Apply((dynamic)@event);
38      }
```

Trái với bản hiện thực ta thấy ở chương trước, method `RequestEscalation` của event-sourced aggregate không gán tường minh cờ `IsEscalated` thành `true`. Thay vào đó, nó khởi tạo event tương ứng và truyền cho method `AppendEvent` (dòng 43 và 44):

```csharp
39      public void Execute(RequestEscalation cmd)
40      {
41          if (!_state.IsEscalated && _state.RemainingTimePercentage <= 0)
42          {
43              var escalatedEvent = new TicketEscalated(_id, cmd.Reason);
44              AppendEvent(escalatedEvent);
45          }
46      }
47
48      ...
49  }
```

Tất cả event được thêm vào tập event của aggregate đều được chuyển cho logic state projection trong class `TicketState`, nơi giá trị của các field liên quan được thay đổi theo dữ liệu của event:

```csharp
50  public class TicketState
51  {
52      public TicketId Id { get; private set; }
53      public int Version { get; private set; }
54      public bool IsEscalated { get; private set; }
55      ...
56      public void Apply(TicketInitialized @event)
57      {
58          Id = @event.Id;
59          Version = 0;
60          IsEscalated = false;
61          ....
62      }
63
64      public void Apply(TicketEscalated @event)
65      {
66          IsEscalated = true;
67          Version += 1;
68      }
69
70      ...
71  }
```

Giờ hãy xem một số ưu điểm của việc tận dụng event sourcing khi hiện thực business logic phức tạp.

> **Vì sao gọi là “event-sourced domain model”?**
>
> Tôi thấy cần giải thích vì sao tôi dùng thuật ngữ *event-sourced domain model* thay vì chỉ *event sourcing*. Việc dùng event để biểu diễn các chuyển trạng thái (pattern event sourcing) có thể thực hiện dù có hay không có các khối xây dựng của domain model. Vì vậy, tôi thích thuật ngữ dài hơn để nói rõ rằng ta đang dùng event sourcing để biểu diễn các thay đổi trong vòng đời của các aggregate thuộc domain model.

### Ưu điểm

So với mô hình truyền thống hơn, trong đó trạng thái hiện tại của aggregate được lưu trong database, event-sourced domain model đòi hỏi nhiều công sức hơn để mô hình hóa aggregate. Tuy nhiên, cách tiếp cận này mang lại những ưu điểm đáng kể khiến pattern đáng được cân nhắc trong nhiều kịch bản:

- **Du hành thời gian**: Cũng như domain event có thể dùng để tái tạo trạng thái hiện tại của aggregate, chúng cũng có thể dùng để khôi phục mọi trạng thái trong quá khứ của aggregate. Nói cách khác, bạn luôn có thể tái tạo tất cả trạng thái quá khứ của một aggregate.<br>Điều này thường được thực hiện khi phân tích hành vi hệ thống, kiểm tra các quyết định của hệ thống và tối ưu business logic.<br>Một use case phổ biến khác của việc tái tạo trạng thái quá khứ là retroactive debugging (debug hồi cứu): bạn có thể đưa aggregate về đúng trạng thái của nó tại thời điểm phát hiện bug.
- **Hiểu biết sâu**: Ở Phần I của cuốn sách, ta đã thấy tối ưu core subdomain có tầm quan trọng chiến lược đối với doanh nghiệp. Event sourcing mang lại cái nhìn sâu về trạng thái và hành vi của hệ thống. Như đã học ở đầu chương, event sourcing cung cấp một mô hình linh hoạt cho phép biến đổi các event thành nhiều biểu diễn trạng thái khác nhau: bạn luôn có thể thêm projection mới tận dụng dữ liệu của các event đã có để đem lại thêm hiểu biết.
- **Audit log**: Các domain event được lưu lại chính là một audit log có strong consistency về mọi thứ đã xảy ra với trạng thái của aggregate. Pháp luật bắt buộc một số business domain phải triển khai audit log như vậy, và event sourcing cung cấp sẵn điều này.<br>Mô hình này đặc biệt thuận tiện cho các hệ thống quản lý tiền hoặc giao dịch tiền tệ. Nó cho phép ta dễ dàng lần theo các quyết định của hệ thống và dòng tiền giữa các tài khoản.
- **Optimistic concurrency management nâng cao**: Mô hình optimistic concurrency cổ điển phát ra exception khi dữ liệu đã đọc trở nên cũ (bị một process khác ghi đè) trong lúc đang được ghi.<br>Khi dùng event sourcing, ta có thể hiểu rõ hơn chính xác điều gì đã xảy ra giữa lúc đọc các event hiện có và lúc ghi event mới. Bạn có thể truy vấn đúng những event đã được ghi thêm đồng thời vào event store, rồi dựa trên business domain để quyết định xem event mới có xung đột với thao tác đang thực hiện không, hay các event thêm vào không liên quan và có thể an toàn tiếp tục.

### Nhược điểm

Đến đây có vẻ event-sourced domain model là pattern tối thượng để hiện thực business logic và do đó nên được dùng càng nhiều càng tốt. Dĩ nhiên, điều đó trái với nguyên tắc để nhu cầu của business domain dẫn dắt các quyết định thiết kế. Vậy nên, hãy bàn một số thách thức mà pattern đặt ra:

- **Đường cong học tập**: Nhược điểm hiển nhiên của pattern là nó khác biệt rõ rệt so với các kỹ thuật quản lý dữ liệu truyền thống. Để hiện thực pattern thành công, đội ngũ cần được đào tạo và cần thời gian làm quen với cách tư duy mới. Trừ khi đội đã có kinh nghiệm hiện thực hệ thống event-sourced, cần tính đến đường cong học tập.
- **Phát triển mô hình theo thời gian**: Việc tiến hóa một mô hình event-sourced có thể khó khăn. Định nghĩa chặt chẽ của event sourcing nói rằng event là immutable. Nhưng nếu bạn cần điều chỉnh schema của event thì sao? Quá trình này không đơn giản như đổi schema của một bảng. Thực tế, đã có cả một cuốn sách chỉ viết về chủ đề này: [*Versioning in an Event Sourced System*](https://leanpub.com/esversioning) của Greg Young.
- **Độ phức tạp kiến trúc**: Việc hiện thực event sourcing đưa vào nhiều thành phần phải phối hợp về mặt kiến trúc, khiến thiết kế tổng thể phức tạp hơn. Chủ đề này sẽ được trình bày chi tiết hơn ở chương sau, khi bàn về kiến trúc CQRS.

Tất cả các thách thức này càng gay gắt hơn nếu bài toán không đủ lý do để dùng pattern mà có thể giải quyết bằng thiết kế đơn giản hơn. Ở Chương 10, bạn sẽ học các quy tắc kinh nghiệm đơn giản giúp quyết định dùng pattern hiện thực business logic nào.

## Câu hỏi thường gặp

Khi được giới thiệu về pattern event sourcing, các kỹ sư thường hỏi vài câu phổ biến, nên tôi thấy cần giải đáp chúng trong chương này.

### Hiệu năng

*Tái tạo trạng thái của aggregate từ các event sẽ ảnh hưởng xấu đến hiệu năng hệ thống. Hiệu năng sẽ giảm dần khi event được thêm vào. Làm sao cách này hoạt động được?*

Việc project event thành biểu diễn trạng thái quả thực cần năng lực tính toán, và nhu cầu đó sẽ tăng khi có thêm event trong danh sách của aggregate.

Điều quan trọng là phải benchmark tác động của projection lên hiệu năng: ảnh hưởng khi làm việc với hàng trăm hay hàng nghìn event. Kết quả nên được so với tuổi thọ dự kiến của aggregate, tức số event dự kiến được ghi lại trong một vòng đời trung bình.

Trong hầu hết hệ thống, hiệu năng chỉ bị ảnh hưởng rõ rệt sau hơn 10.000 event mỗi aggregate. Trong khi đó, ở đại đa số hệ thống, vòng đời trung bình của aggregate không vượt quá 100 event.

Trong những trường hợp hiếm hoi khi việc project trạng thái thực sự trở thành vấn đề hiệu năng, có thể triển khai một pattern khác: snapshot. Pattern này, thể hiện trong Hình 7-2, gồm các bước sau:

- Một process liên tục duyệt các event mới trong event store, sinh ra các projection tương ứng và lưu chúng vào cache.
- Cần một projection trong bộ nhớ để thực thi một hành động trên aggregate. Trong trường hợp này:
  - Process lấy projection trạng thái hiện tại từ cache.
  - Process lấy từ event store các event xảy ra sau version của snapshot.
  - Các event bổ sung được áp dụng trong bộ nhớ lên snapshot.

![Hình 7-2. Snapshot các event của một aggregate](images/07-modeling-the-dimension-of-time/fig-02.png)

*Hình 7-2. Snapshot các event của một aggregate*

Cần nhắc lại rằng pattern snapshot là một tối ưu phải có lý do chính đáng. Nếu các aggregate trong hệ thống của bạn không lưu đến hơn 10.000 event, hiện thực pattern snapshot chỉ là accidental complexity. Nhưng trước khi tiến hành hiện thực pattern snapshot, tôi khuyên bạn lùi một bước và kiểm tra lại ranh giới của aggregate.

*Mô hình này sinh ra lượng dữ liệu khổng lồ. Nó có scale được không?*

Mô hình event-sourced rất dễ scale. Vì mọi thao tác liên quan đến aggregate được thực hiện trong ngữ cảnh của một aggregate duy nhất, event store có thể được shard theo ID của aggregate: tất cả event thuộc về một instance của aggregate nên nằm trong cùng một shard (xem Hình 7-3).

![Hình 7-3. Sharding event store](images/07-modeling-the-dimension-of-time/fig-03.png)

*Hình 7-3. Sharding event store*

### Xóa dữ liệu

*Event store là database chỉ ghi thêm, nhưng nếu tôi cần xóa dữ liệu về mặt vật lý thì sao; chẳng hạn để tuân thủ GDPR?*[3]

Nhu cầu này có thể được giải quyết bằng pattern forgettable payload: mọi thông tin nhạy cảm được đưa vào event ở dạng đã mã hóa. Khóa mã hóa được lưu trong một key–value store bên ngoài: kho khóa, trong đó key là ID của một aggregate cụ thể và value là khóa mã hóa. Khi cần xóa dữ liệu nhạy cảm, khóa mã hóa bị xóa khỏi kho khóa. Kết quả là thông tin nhạy cảm chứa trong các event không còn truy cập được nữa.

### Sao tôi không thể chỉ…?

*Sao tôi không thể chỉ ghi log vào một file text và dùng nó làm audit log?*

Ghi dữ liệu vừa vào operational database vừa vào file log là thao tác dễ sai. Về bản chất, đó là một transaction trên hai cơ chế lưu trữ: database và file. Nếu cái thứ nhất thất bại, cái thứ hai phải được rollback. Ví dụ, nếu một database transaction thất bại, chẳng ai bận tâm xóa các thông điệp log đã ghi trước đó. Do đó, log kiểu này không nhất quán, mà đúng hơn là eventually inconsistent (rốt cuộc sẽ không nhất quán).

*Sao tôi không thể tiếp tục làm việc với mô hình dựa trên trạng thái, nhưng trong cùng database transaction ghi thêm log vào một bảng log?*

Xét về hạ tầng, cách này đúng là đảm bảo đồng bộ nhất quán giữa trạng thái và các bản ghi log. Tuy nhiên, nó vẫn dễ sai. Nếu kỹ sư làm việc trên codebase sau này quên ghi thêm bản ghi log phù hợp thì sao?

Hơn nữa, khi biểu diễn dựa trên trạng thái được dùng làm source of truth, schema của bảng log bổ sung thường nhanh chóng thoái hóa thành mớ hỗn độn. Không có cách nào buộc mọi thông tin cần thiết phải được ghi và được ghi đúng định dạng.

*Sao tôi không thể tiếp tục làm việc với mô hình dựa trên trạng thái nhưng thêm một database trigger chụp lại bản ghi và sao chép vào một bảng “history” riêng?*

Cách này khắc phục được hạn chế của cách trước: không cần lời gọi thủ công tường minh để ghi bản ghi vào bảng log. Dù vậy, lịch sử thu được chỉ gồm những sự kiện khô khan: field nào đã thay đổi. Nó thiếu ngữ cảnh nghiệp vụ: vì sao field đó thay đổi. Việc thiếu “vì sao” hạn chế nghiêm trọng khả năng project các mô hình bổ sung.

## Kết luận

Chương này đã giải thích pattern event sourcing và ứng dụng của nó để mô hình hóa chiều thời gian trong các aggregate của domain model.

Trong event-sourced domain model, mọi thay đổi trạng thái của aggregate được thể hiện thành một chuỗi domain event. Điều này trái với các cách tiếp cận truyền thống hơn, trong đó một thay đổi trạng thái chỉ cập nhật một bản ghi trong database. Các domain event thu được có thể dùng để project trạng thái hiện tại của aggregate. Hơn nữa, mô hình dựa trên event cho ta sự linh hoạt để project các event thành nhiều mô hình biểu diễn, mỗi mô hình được tối ưu cho một tác vụ cụ thể.

Pattern này phù hợp với những trường hợp mà việc có hiểu biết sâu về dữ liệu của hệ thống là rất quan trọng, dù là để phân tích và tối ưu hay vì pháp luật yêu cầu audit log.

Chương này hoàn tất việc khảo sát các cách khác nhau để mô hình hóa và hiện thực business logic. Ở chương sau, ta sẽ chuyển sự chú ý sang các pattern ở tầm cao hơn: architectural pattern.

## Bài tập

1. Phát biểu nào sau đây đúng về quan hệ giữa domain event và value object?
  - a. Domain event dùng value object để mô tả điều đã xảy ra trong business domain.
  - b. Khi hiện thực event-sourced domain model, value object nên được refactor thành event-sourced aggregate.
  - c. Value object phù hợp với pattern domain model, và được thay bằng domain event trong event-sourced domain model.
2. Phát biểu nào sau đây đúng về các lựa chọn project trạng thái từ một chuỗi event?
  - a. Chỉ có thể project một biểu diễn trạng thái duy nhất từ các event của một aggregate.
  - b. Có thể project nhiều biểu diễn trạng thái, nhưng domain event phải được mô hình hóa theo cách hỗ trợ nhiều projection.
  - c. Có thể project nhiều biểu diễn trạng thái và bạn luôn có thể thêm projection mới trong tương lai.
3. Phát biểu nào sau đây đúng về sự khác biệt giữa aggregate dựa trên trạng thái và event-sourced aggregate? Chọn tất cả đáp án đúng.
  - a. Event-sourced aggregate có thể sinh ra domain event, còn aggregate dựa trên trạng thái thì không thể.
  - b. Cả hai biến thể của pattern aggregate đều sinh ra domain event, nhưng chỉ event-sourced aggregate dùng domain event làm source of truth.
  - c. Event-sourced aggregate đảm bảo domain event được sinh ra cho mọi chuyển trạng thái.
4. Quay lại công ty WolfDesk được mô tả trong phần Lời nói đầu, chức năng nào của hệ thống phù hợp để hiện thực dưới dạng event-sourced domain model?
  - a. Thuật toán vòng đời ticket
  - b. Giao diện quản trị
  - c. Quản lý lịch làm việc của agent

**Chú thích**

[1] Brooks, F. P. Jr. (1974). *The Mythical Man-Month: Essays on Software Engineering*. Reading, MA: Addison-Wesley.

[2] Ngoại trừ các trường hợp đặc biệt, chẳng hạn data migration.

[3] General Data Protection Regulation. (n.d.) Retrieved June 14, 2021, from [Wikipedia](https://oreil.ly/08px7).
