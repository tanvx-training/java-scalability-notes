# Chương 9. Communication Pattern

Chương 5–8 đã trình bày các tactical design pattern xác định những cách khác nhau để hiện thực các thành phần của hệ thống: cách mô hình hóa business logic và cách tổ chức bên trong một bounded context về mặt kiến trúc. Trong chương này, ta sẽ bước ra ngoài ranh giới của một thành phần đơn lẻ và bàn về các pattern tổ chức luồng giao tiếp giữa các phần tử của hệ thống.

Các pattern bạn sẽ học trong chương này hỗ trợ giao tiếp giữa các bounded context, giải quyết các hạn chế do nguyên tắc thiết kế aggregate áp đặt, và điều phối các business process trải trên nhiều thành phần hệ thống.

## Model translation

Bounded context là ranh giới của một mô hình, tức một ubiquitous language. Như đã học ở Chương 3, có nhiều pattern khác nhau để thiết kế giao tiếp giữa các bounded context. Giả sử các đội hiện thực hai bounded context giao tiếp hiệu quả và sẵn lòng hợp tác. Trong trường hợp này, hai bounded context có thể được tích hợp theo kiểu partnership: các protocol có thể được phối hợp theo tình huống, và mọi vấn đề tích hợp có thể được giải quyết hiệu quả bằng trao đổi giữa các đội. Một phương thức tích hợp khác dựa trên hợp tác là *shared kernel*: các đội tách ra và cùng phát triển một phần giới hạn của mô hình; ví dụ, tách các integration contract của các bounded context vào một repository cùng sở hữu.

Trong quan hệ customer–supplier, cán cân quyền lực nghiêng về bounded context upstream (supplier) hoặc downstream (consumer). Giả sử bounded context downstream không thể tuân theo (conform) mô hình của bounded context upstream. Trong trường hợp này, cần một giải pháp kỹ thuật công phu hơn có thể hỗ trợ giao tiếp bằng cách dịch (translate) mô hình của các bounded context.

Việc dịch này có thể do một bên, đôi khi cả hai bên, đảm nhận: bounded context downstream có thể thích ứng mô hình của bounded context upstream theo nhu cầu của mình bằng anticorruption layer (ACL), còn bounded context upstream có thể đóng vai trò open-host service (OHS) và bảo vệ consumer khỏi các thay đổi ở implementation model của mình bằng cách dùng một published language dành riêng cho tích hợp. Vì logic dịch của anticorruption layer và open-host service tương tự nhau, chương này trình bày các lựa chọn hiện thực mà không phân biệt hai pattern, chỉ nhắc đến khác biệt trong những trường hợp đặc biệt.

Logic dịch mô hình có thể là stateless hoặc stateful. *Stateless translation* diễn ra ngay tại chỗ, khi các request đến (OHS) hoặc đi (ACL) được phát ra, còn *stateful translation* liên quan đến logic dịch phức tạp hơn, đòi hỏi database. Hãy xem các design pattern để hiện thực cả hai loại model translation.

### Stateless model translation

Với stateless model translation, bounded context sở hữu việc dịch (OHS cho upstream, ACL cho downstream) hiện thực [proxy design pattern](https://oreil.ly/A1nb2) để chen vào các request đến và đi, ánh xạ mô hình nguồn sang mô hình đích của bounded context. Điều này được mô tả trong Hình 9-1.

![Hình 9-1. Model translation bằng proxy](images/09-communication-patterns/fig-01.png)

*Hình 9-1. Model translation bằng proxy*

Cách hiện thực proxy phụ thuộc vào việc các bounded context giao tiếp đồng bộ hay bất đồng bộ.

#### Đồng bộ

Cách điển hình để dịch các mô hình dùng trong giao tiếp đồng bộ là nhúng logic biến đổi vào codebase của bounded context, như trong Hình 9-2. Trong open-host service, việc dịch sang public language diễn ra khi xử lý request đến, còn trong anticorruption layer, nó diễn ra khi gọi bounded context upstream.

![Hình 9-2. Giao tiếp đồng bộ](images/09-communication-patterns/fig-02.png)

*Hình 9-2. Giao tiếp đồng bộ*

Trong một số trường hợp, việc chuyển logic dịch ra một thành phần bên ngoài như API gateway pattern có thể tiết kiệm chi phí và thuận tiện hơn. Thành phần API gateway có thể là giải pháp phần mềm open source như Kong hay KrakenD, hoặc managed service của nhà cung cấp cloud như AWS API Gateway, Google Apigee hay Azure API Management.

Với các bounded context hiện thực pattern open-host, API gateway chịu trách nhiệm chuyển mô hình nội bộ thành published language được tối ưu cho tích hợp. Hơn nữa, có một API gateway tường minh có thể giảm nhẹ việc quản lý và phục vụ nhiều version của API của bounded context, như mô tả trong Hình 9-3.

![Hình 9-3. Phơi ra các version khác nhau của published language](images/09-communication-patterns/fig-03.png)

*Hình 9-3. Phơi ra các version khác nhau của published language*

Anticorruption layer hiện thực bằng API gateway có thể được nhiều bounded context downstream sử dụng. Trong những trường hợp đó, anticorruption layer đóng vai trò một bounded context dành riêng cho tích hợp, như trong Hình 9-4.

![Hình 9-4. Anticorruption layer dùng chung](images/09-communication-patterns/fig-04.png)

*Hình 9-4. Anticorruption layer dùng chung*

Những bounded context như vậy, chủ yếu phụ trách biến đổi mô hình để các thành phần khác sử dụng thuận tiện hơn, thường được gọi là *interchange context*.

#### Bất đồng bộ

Để dịch các mô hình dùng trong giao tiếp bất đồng bộ, bạn có thể hiện thực một *message proxy*: thành phần trung gian subscribe các message đến từ bounded context nguồn. Proxy sẽ áp dụng các biến đổi mô hình cần thiết và chuyển tiếp message kết quả đến subscriber đích (xem Hình 9-5).

![Hình 9-5. Dịch mô hình trong giao tiếp bất đồng bộ](images/09-communication-patterns/fig-05.png)

*Hình 9-5. Dịch mô hình trong giao tiếp bất đồng bộ*

Ngoài việc dịch mô hình của message, thành phần chặn giữa còn có thể giảm nhiễu cho bounded context đích bằng cách lọc bỏ các message không liên quan.

Asynchronous model translation là thiết yếu khi hiện thực open-host service. Một lỗi phổ biến là thiết kế và phơi ra published language cho các object của mô hình, rồi vẫn để domain event được publish nguyên trạng, do đó làm lộ implementation model của bounded context. Asynchronous translation có thể dùng để chặn các domain event và chuyển chúng thành published language, nhờ đó đóng gói tốt hơn các chi tiết hiện thực của bounded context (xem Hình 9-6).

Hơn nữa, việc dịch message sang published language cho phép phân biệt giữa private event dành cho nhu cầu nội bộ của bounded context và public event được thiết kế để tích hợp với các bounded context khác. Chúng ta sẽ trở lại và mở rộng chủ đề private/public event ở Chương 15, khi bàn về quan hệ giữa domain-driven design và event-driven architecture.

![Hình 9-6. Domain event trong published language](images/09-communication-patterns/fig-06.png)

*Hình 9-6. Domain event trong published language*

### Stateful model translation

Với những biến đổi mô hình đáng kể hơn, ví dụ khi cơ chế dịch phải tổng hợp dữ liệu nguồn hoặc hợp nhất dữ liệu từ nhiều nguồn vào một mô hình duy nhất, có thể cần stateful translation. Hãy bàn chi tiết từng use case này.

#### Tổng hợp dữ liệu đến

Giả sử một bounded context muốn gom các request đến và xử lý chúng theo batch để tối ưu hiệu năng. Trong trường hợp này, có thể cần gom cả với request đồng bộ lẫn bất đồng bộ (xem Hình 9-7).

![Hình 9-7. Gom request theo batch](images/09-communication-patterns/fig-07.png)

*Hình 9-7. Gom request theo batch*

Một use case phổ biến khác của việc tổng hợp dữ liệu nguồn là kết hợp nhiều message mịn thành một message duy nhất chứa dữ liệu hợp nhất, như mô tả trong Hình 9-8.

![Hình 9-8. Hợp nhất các event đến](images/09-communication-patterns/fig-08.png)

*Hình 9-8. Hợp nhất các event đến*

Biến đổi mô hình có tổng hợp dữ liệu đến không thể hiện thực bằng API gateway, nên đòi hỏi xử lý stateful công phu hơn. Để theo dõi dữ liệu đến và xử lý tương ứng, logic dịch cần có kho lưu trữ bền vững riêng (xem Hình 9-9).

![Hình 9-9. Stateful model transformation](images/09-communication-patterns/fig-09.png)

*Hình 9-9. Stateful model transformation*

Trong một số use case, bạn có thể tránh tự hiện thực giải pháp stateful translation bằng cách dùng sản phẩm có sẵn; ví dụ, nền tảng stream processing (Kafka, AWS Kinesis, v.v.) hoặc giải pháp batch (Apache NiFi, AWS Glue, Spark, v.v.).

#### Hợp nhất nhiều nguồn

Một bounded context có thể cần xử lý dữ liệu tổng hợp từ nhiều nguồn, kể cả các bounded context khác. Ví dụ điển hình là pattern backend-for-frontend,[1] trong đó giao diện người dùng phải kết hợp dữ liệu đến từ nhiều service.

Một ví dụ khác là bounded context phải xử lý dữ liệu từ nhiều context khác và hiện thực business logic phức tạp để xử lý toàn bộ dữ liệu. Trong trường hợp này, có thể có lợi khi tách độ phức tạp của tích hợp và của business logic bằng cách đặt phía trước bounded context một anticorruption layer tổng hợp dữ liệu từ tất cả các bounded context khác, như trong Hình 9-10.

![Hình 9-10. Đơn giản hóa mô hình tích hợp bằng pattern anticorruption layer](images/09-communication-patterns/fig-10.png)

*Hình 9-10. Đơn giản hóa mô hình tích hợp bằng pattern anticorruption layer*

## Tích hợp các aggregate

Ở Chương 6, ta đã bàn rằng một trong những cách aggregate giao tiếp với phần còn lại của hệ thống là publish domain event. Các thành phần bên ngoài có thể subscribe các domain event này và thực thi logic của mình. Nhưng domain event được publish lên message bus như thế nào?

Trước khi đến giải pháp, hãy xem xét vài lỗi phổ biến trong quá trình publish event và hậu quả của mỗi cách làm. Xét đoạn code sau:

```csharp
01  public class Campaign
02  {
03      ...
04      List<DomainEvent> _events;
05      IMessageBus _messageBus;
06      ...
07
08      public void Deactivate(string reason)
09      {
10          for (l in _locations.Values())
11          {
12              l.Deactivate();
13          }
14
15          IsActive = false;
16
17          var newEvent = new CampaignDeactivated(_id, reason);
18          _events.Append(newEvent);
19          _messageBus.Publish(newEvent);
20      }
21  }
```

Ở dòng 17, một event mới được khởi tạo. Ở hai dòng tiếp theo, nó được thêm vào danh sách domain event nội bộ của aggregate (dòng 18), và event được publish lên message bus (dòng 19). Cách publish domain event này đơn giản nhưng sai. Publish domain event ngay từ aggregate là tệ vì hai lý do. Thứ nhất, event sẽ được gửi đi trước khi trạng thái mới của aggregate được commit vào database. Subscriber có thể nhận thông báo rằng chiến dịch đã bị vô hiệu hóa, nhưng điều đó lại mâu thuẫn với trạng thái của chiến dịch. Thứ hai, điều gì xảy ra nếu database transaction commit thất bại do race condition, do logic aggregate phía sau khiến thao tác không hợp lệ, hoặc đơn giản do sự cố kỹ thuật ở database? Dù database transaction bị rollback, event đã được publish và đẩy đến subscriber, và không có cách nào thu hồi.

Hãy thử cách khác:

```csharp
01  public class ManagementAPI
02  {
03      ...
04      private readonly IMessageBus _messageBus;
05      private readonly ICampaignRepository _repository;
06      ...
07      public ExecutionResult DeactivateCampaign(CampaignId id, string reason)
08      {
09          try
10          {
11              var campaign = repository.Load(id);
12              campaign.Deactivate(reason);
13              _repository.CommitChanges(campaign);
14
15              var events = campaign.GetUnpublishedEvents();
16              for (IDomainEvent e in events)
17              {
18                  _messageBus.publish(e);
19              }
20              campaign.ClearUnpublishedEvents();
21          }
22          catch(Exception ex)
23          {
24              ...
25          }
26      }
27  }
```

Trong listing trên, trách nhiệm publish các domain event mới được chuyển sang application layer. Ở dòng 11 đến 13, instance liên quan của aggregate `Campaign` được tải, command `Deactivate` của nó được thực thi, và chỉ sau khi trạng thái cập nhật được commit thành công vào database, ở dòng 15 đến 20, các domain event mới mới được publish lên message bus. Ta có thể tin đoạn code này không? Không.

Trong trường hợp này, process chạy logic vì lý do nào đó không publish được domain event. Có thể message bus bị sập. Hoặc server chạy code gặp sự cố ngay sau khi commit database transaction nhưng trước khi publish event, hệ thống vẫn sẽ rơi vào trạng thái không nhất quán, nghĩa là database transaction đã được commit nhưng domain event sẽ không bao giờ được publish.

Những edge case này có thể giải quyết bằng outbox pattern.

### Outbox

Outbox pattern (Hình 9-11) đảm bảo publish domain event một cách tin cậy bằng thuật toán sau:

- Cả trạng thái aggregate đã cập nhật lẫn các domain event mới được commit trong cùng một atomic transaction.
- Một message relay lấy các domain event mới được commit từ database.
- Relay publish các domain event lên message bus.
- Khi publish thành công, relay đánh dấu event là `published` trong database hoặc xóa hẳn chúng.

![Hình 9-11. Outbox pattern](images/09-communication-patterns/fig-11.png)

*Hình 9-11. Outbox pattern*

Khi dùng relational database, thuận tiện là tận dụng khả năng commit nguyên tử vào hai bảng của database và dùng một bảng riêng để lưu message, như trong Hình 9-12.

![Hình 9-12. Bảng outbox](images/09-communication-patterns/fig-12.png)

*Hình 9-12. Bảng outbox*

Khi dùng NoSQL database không hỗ trợ transaction trên nhiều document, các domain event gửi đi phải được nhúng vào bản ghi của aggregate. Ví dụ:

```json
{
    "campaign-id": "364b33c3-2171-446d-b652-8e5a7b2be1af",
    "state": {
        "name": "Autumn 2017",
        "publishing-state": "DEACTIVATED",
        "ad-locations": [
            ...
        ]
        ...
    },
    "outbox": [
        {
            "campaign-id": "364b33c3-2171-446d-b652-8e5a7b2be1af",
            "type": "campaign-deactivated",
            "reason": "Goals met",
            "published": false
        }
    ]
}
```

Trong mẫu này, bạn thấy property bổ sung `outbox` của JSON document, chứa danh sách các domain event phải được publish.

#### Lấy các event chưa publish

Publishing relay có thể lấy các domain event mới theo kiểu pull hoặc push:

- **Pull: polling publisher**: Relay có thể liên tục truy vấn database để tìm event chưa publish. Phải có index phù hợp để giảm thiểu tải lên database do việc polling liên tục gây ra.
- **Push: transaction log tailing**: Ở đây ta có thể tận dụng các tính năng của database để chủ động gọi publishing relay khi có event mới được ghi thêm. Ví dụ, một số relational database cho phép nhận thông báo về các bản ghi được cập nhật/chèn bằng cách tail transaction log của database. Một số NoSQL database phơi ra các thay đổi đã commit dưới dạng stream các event (ví dụ AWS DynamoDB Streams).

Cần lưu ý rằng outbox pattern đảm bảo message được gửi ít nhất một lần (at least once): nếu relay gặp sự cố ngay sau khi publish message nhưng trước khi đánh dấu nó đã publish trong database, message đó sẽ được publish lại ở lần lặp sau.

Tiếp theo, ta sẽ xem cách tận dụng việc publish domain event tin cậy để vượt qua một số hạn chế do nguyên tắc thiết kế aggregate áp đặt.

### Saga

Một trong những nguyên tắc thiết kế aggregate cốt lõi là giới hạn mỗi transaction trong một instance aggregate duy nhất. Điều này đảm bảo ranh giới của aggregate được cân nhắc kỹ và đóng gói một tập chức năng nghiệp vụ gắn kết. Nhưng có những trường hợp bạn phải hiện thực một business process trải trên nhiều aggregate.

Xét ví dụ sau: khi một chiến dịch quảng cáo được kích hoạt, nó cần tự động gửi tài liệu quảng cáo của chiến dịch cho nhà xuất bản (publisher). Khi nhận được xác nhận từ publisher, trạng thái xuất bản của chiến dịch phải chuyển thành `Published`. Trường hợp publisher từ chối, chiến dịch phải được đánh dấu là `Rejected`.

Luồng này trải trên hai business entity: chiến dịch quảng cáo và publisher. Đặt hai entity vào cùng một ranh giới aggregate chắc chắn là quá mức cần thiết, vì rõ ràng đây là các business entity khác nhau, có trách nhiệm khác nhau và có thể thuộc các bounded context khác nhau. Thay vào đó, luồng này có thể được hiện thực dưới dạng saga.

Saga là một business process chạy dài. Nó chạy dài không nhất thiết xét về thời gian, vì saga có thể chạy từ vài giây đến nhiều năm, mà đúng hơn là xét về transaction: một business process trải trên nhiều transaction. Các transaction có thể được xử lý không chỉ bởi aggregate mà bởi bất kỳ thành phần nào phát domain event và phản hồi command. Saga lắng nghe các event do các thành phần liên quan phát ra và phát các command tiếp theo đến các thành phần khác. Nếu một bước thực thi thất bại, saga chịu trách nhiệm phát các hành động bù trừ (compensating action) tương ứng để đảm bảo trạng thái hệ thống vẫn nhất quán.

Hãy xem luồng xuất bản chiến dịch quảng cáo trong ví dụ trên có thể được hiện thực dưới dạng saga ra sao, như trong Hình 9-13.

![Hình 9-13. Saga](images/09-communication-patterns/fig-13.png)

*Hình 9-13. Saga*

Để hiện thực quy trình xuất bản, saga phải lắng nghe event `CampaignActivated` từ aggregate `Campaign` và các event `PublishingConfirmed`, `PublishingRejected` từ bounded context `AdPublishing`. Saga phải thực thi command `SubmitAdvertisement` trên `AdPublishing`, và các command `TrackPublishingConfirmation`, `TrackPublishingRejection` trên aggregate `Campaign`. Trong ví dụ này, command `TrackPublishingRejection` đóng vai trò hành động bù trừ, đảm bảo chiến dịch quảng cáo không được liệt kê là đang hoạt động. Đây là code:

```csharp
public class CampaignPublishingSaga
{
    private readonly ICampaignRepository _repository;
    private readonly IPublishingServiceClient _publishingService;
    ...

    public void Process(CampaignActivated @event)
    {
        var campaign = _repository.Load(@event.CampaignId);
        var advertisingMaterials = campaign.GenerateAdvertisingMaterials();
        _publishingService.SubmitAdvertisement(@event.CampaignId,
                                              advertisingMaterials);
    }

    public void Process(PublishingConfirmed @event)
    {
        var campaign = _repository.Load(@event.CampaignId);
        campaign.TrackPublishingConfirmation(@event.ConfirmationId);
        _repository.CommitChanges(campaign);
    }

    public void Process(PublishingRejected @event)
    {
        var campaign = _repository.Load(@event.CampaignId);
        campaign.TrackPublishingRejection(@event.RejectionReason);
        _repository.CommitChanges(campaign);
    }
}
```

Ví dụ trên dựa vào hạ tầng messaging để chuyển giao các event liên quan, và nó phản ứng với event bằng cách thực thi các command tương ứng. Đây là ví dụ về một saga tương đối đơn giản: nó không có state. Bạn sẽ gặp những saga đòi hỏi quản lý state; ví dụ, để theo dõi các thao tác đã thực thi nhằm có thể phát hành động bù trừ tương ứng khi có lỗi. Trong tình huống đó, saga có thể được hiện thực dưới dạng event-sourced aggregate, lưu toàn bộ lịch sử các event đã nhận và command đã phát. Tuy nhiên, logic thực thi command nên được đưa ra khỏi bản thân saga và thực thi bất đồng bộ, tương tự cách domain event được gửi đi trong outbox pattern:

```csharp
public class CampaignPublishingSaga
{
    private readonly ICampaignRepository _repository;
    private readonly IList<IDomainEvent> _events;
    ...

    public void Process(CampaignActivated activated)
    {
        var campaign = _repository.Load(activated.CampaignId);
        var advertisingMaterials = campaign.GenerateAdvertisingMaterials();
        var commandIssuedEvent = new CommandIssuedEvent(
            target: Target.PublishingService,
            command: new SubmitAdvertisementCommand(activated.CampaignId,
            advertisingMaterials));

        _events.Append(activated);
        _events.Append(commandIssuedEvent);
    }

    public void Process(PublishingConfirmed confirmed)
    {
        var commandIssuedEvent = new CommandIssuedEvent(
            target: Target.CampaignAggregate,
            command: new TrackConfirmation(confirmed.CampaignId,
                                           confirmed.ConfirmationId));

        _events.Append(confirmed);
        _events.Append(commandIssuedEvent);
    }

    public void Process(PublishingRejected rejected)
    {
        var commandIssuedEvent = new CommandIssuedEvent(
            target: Target.CampaignAggregate,
            command: new TrackRejection(rejected.CampaignId,
                                        rejected.RejectionReason));

        _events.Append(rejected);
        _events.Append(commandIssuedEvent);
    }
}
```

Trong ví dụ này, outbox relay sẽ phải thực thi các command trên các endpoint liên quan cho từng instance của `CommandIssuedEvent`. Cũng như khi publish domain event, việc tách chuyển trạng thái của saga khỏi việc thực thi command đảm bảo command sẽ được thực thi tin cậy, ngay cả khi process gặp sự cố ở bất kỳ giai đoạn nào.

#### Tính nhất quán

Dù saga pattern điều phối một transaction đa thành phần, trạng thái của các thành phần liên quan là eventually consistent. Và dù saga rốt cuộc sẽ thực thi các command liên quan, không hai transaction nào có thể được coi là atomic. Điều này liên hệ với một nguyên tắc thiết kế aggregate khác:

*Chỉ dữ liệu bên trong ranh giới của một aggregate mới được coi là strongly consistent. Mọi thứ bên ngoài đều là eventually consistent.*

Hãy dùng nó làm nguyên tắc dẫn đường để đảm bảo bạn không lạm dụng saga nhằm bù đắp cho ranh giới aggregate sai. Các business operation phải thuộc cùng một aggregate đòi hỏi dữ liệu strongly consistent.

Saga pattern thường bị nhầm với một pattern khác: process manager. Dù cách hiện thực tương tự, đây là hai pattern khác nhau. Trong mục tiếp theo, ta sẽ bàn mục đích của pattern process manager và nó khác saga pattern ra sao.

### Process manager

Saga pattern quản lý luồng đơn giản, tuyến tính. Nói chặt chẽ, saga khớp event với command tương ứng. Trong các ví dụ dùng để minh họa hiện thực saga, thực chất ta đã hiện thực việc khớp đơn giản giữa event và command:

- Event `CampaignActivated` với command `PublishingService.SubmitAdvertisement`
- Event `PublishingConfirmed` với command `Campaign.TrackConfirmation`
- Event `PublishingRejected` với command `Campaign.TrackRejection`

Pattern process manager, thể hiện trong Hình 9-14, nhằm hiện thực một process dựa trên business logic. Nó được định nghĩa là một đơn vị xử lý trung tâm duy trì trạng thái của chuỗi và quyết định các bước xử lý tiếp theo.[2]

![Hình 9-14. Process manager](images/09-communication-patterns/fig-14.png)

*Hình 9-14. Process manager*

Theo một quy tắc kinh nghiệm đơn giản, nếu saga chứa các câu lệnh if-else để chọn hướng hành động đúng thì có lẽ nó là process manager.

Một khác biệt nữa giữa process manager và saga là saga được khởi tạo ngầm định khi một event cụ thể được quan sát thấy, như `CampaignActivated` trong các ví dụ trên. Trái lại, process manager không thể bị gắn với một event nguồn duy nhất. Thay vào đó, nó là một business process gắn kết gồm nhiều bước. Do đó, process manager phải được khởi tạo tường minh. Xét ví dụ sau:

Đặt một chuyến công tác bắt đầu với thuật toán định tuyến chọn đường bay tiết kiệm nhất và yêu cầu nhân viên phê duyệt. Nếu nhân viên thích đường bay khác, quản lý trực tiếp của họ phải phê duyệt. Sau khi đặt chuyến bay, phải đặt một trong các khách sạn được duyệt trước cho đúng ngày. Nếu không còn khách sạn nào, phải hủy vé máy bay.

Trong ví dụ này, không có entity trung tâm nào kích hoạt quy trình đặt chuyến đi. Việc đặt chuyến đi chính là process và nó phải được hiện thực dưới dạng process manager (xem Hình 9-15).

![Hình 9-15. Process manager đặt chuyến đi](images/09-communication-patterns/fig-15.png)

*Hình 9-15. Process manager đặt chuyến đi*

Xét về hiện thực, process manager thường được hiện thực dưới dạng aggregate, dựa trên trạng thái hoặc event-sourced. Ví dụ:

```csharp
public class BookingProcessManager
{
    private readonly IList<IDomainEvent> _events;
    private BookingId _id;
    private Destination _destination;
    private TripDefinition _parameters;
    private EmployeeId _traveler;
    private Route _route;
    private IList<Route> _rejectedRoutes;
    private IRoutingService _routing;
    ...

    public void Initialize(Destination destination,
                           TripDefinition parameters,
                           EmployeeId traveler)
    {
        _destination = destination;
        _parameters = parameters;
        _traveler = traveler;
        _route = _routing.Calculate(destination, parameters);

        var routeGenerated = new RouteGeneratedEvent(
            BookingId: _id,
            Route: _route);
        var commandIssuedEvent = new CommandIssuedEvent(
            command: new RequestEmployeeApproval(_traveler, _route)
        );

        _events.Append(routeGenerated);
        _events.Append(commandIssuedEvent);
    }

    public void Process(RouteConfirmed confirmed)
    {
        var commandIssuedEvent = new CommandIssuedEvent(
            command: new BookFlights(_route, _parameters)
        );

        _events.Append(confirmed);
        _events.Append(commandIssuedEvent);
    }

    public void Process(RouteRejected rejected)
    {
        var commandIssuedEvent = new CommandIssuedEvent(
            command: new RequestRerouting(_traveler, _route)
        );

        _events.Append(rejected);
        _events.Append(commandIssuedEvent);
    }

    public void Process(ReroutingConfirmed confirmed)
    {
        _rejectedRoutes.Append(route);
        _route = _routing.CalculateAltRoute(destination,
                                            parameters, rejectedRoutes);
        var routeGenerated = new RouteGeneratedEvent(
            BookingId: _id,
            Route: _route);

        var commandIssuedEvent = new CommandIssuedEvent(
            command: new RequestEmployeeApproval(_traveler, _route)
        );

        _events.Append(confirmed);
        _events.Append(routeGenerated);
        _events.Append(commandIssuedEvent);
    }

    public void Process(FlightBooked booked)
    {
        var commandIssuedEvent = new CommandIssuedEvent(
            command: new BookHotel(_destination, _parameters)
        );

        _events.Append(booked);
        _events.Append(commandIssuedEvent);
    }

    ...
}
```

Trong ví dụ này, process manager có ID tường minh và trạng thái được lưu bền vững, mô tả chuyến đi cần đặt. Như ví dụ trước về saga pattern, process manager subscribe các event điều khiển workflow (`RouteConfirmed`, `RouteRejected`, `ReroutingConfirmed`, v.v.), và khởi tạo các event kiểu `CommandIssuedEvent` sẽ được outbox relay xử lý để thực thi các command thực sự.

## Kết luận

Trong chương này, bạn đã học các pattern khác nhau để tích hợp các thành phần của hệ thống. Chương mở đầu bằng việc khảo sát các pattern model translation có thể dùng để hiện thực anticorruption layer hoặc open-host service. Ta đã thấy việc dịch có thể được xử lý ngay tại chỗ hoặc theo logic phức tạp hơn, đòi hỏi theo dõi state.

Outbox pattern là cách tin cậy để publish domain event của aggregate. Nó đảm bảo domain event luôn được publish, ngay cả khi có các sự cố process khác nhau.

Saga pattern có thể dùng để hiện thực các business process đơn giản xuyên nhiều thành phần. Các business process phức tạp hơn có thể hiện thực bằng pattern process manager. Cả hai pattern đều dựa vào việc phản ứng bất đồng bộ với domain event và phát command.

## Bài tập

1. Pattern tích hợp bounded context nào đòi hỏi hiện thực logic biến đổi mô hình? Chọn tất cả đáp án đúng.
  - a. Conformist
  - b. Anticorruption layer
  - c. Open-host service
2. Mục tiêu của outbox pattern là gì?
  - a. Tách hạ tầng messaging khỏi business logic layer của hệ thống
  - b. Publish message một cách tin cậy
  - c. Hỗ trợ hiện thực pattern event-sourced domain model
3. Ngoài việc publish message lên message bus, outbox pattern còn có use case khả dĩ nào khác không?
  - a. Có
  - b. Không
4. Saga pattern và process manager pattern khác nhau thế nào? Chọn tất cả đáp án đúng.
  - a. Process manager đòi hỏi khởi tạo tường minh, còn saga được thực thi khi một domain event liên quan được publish.
  - b. Trái với saga, process manager không bao giờ cần lưu trạng thái thực thi của nó.
  - c. Saga đòi hỏi các thành phần mà nó thao tác phải hiện thực pattern event sourcing, còn process manager thì không.
  - d. Pattern process manager phù hợp với các business workflow phức tạp.

**Chú thích**

[1] Richardson, C. (2019). *Microservice Patterns: With Examples in Java*. New York: Manning Publications.

[2] Hohpe, G., & Woolf, B. (2003). *Enterprise Integration Patterns: Designing, Building, and Deploying Messaging Solutions*. Boston: Addison-Wesley.
