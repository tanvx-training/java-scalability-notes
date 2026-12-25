# Chương 15. Event-Driven Architecture

Giống microservices, event-driven architecture (EDA) hiện diện khắp nơi trong các hệ thống phân tán hiện đại. Nhiều người khuyên dùng giao tiếp event-driven làm cơ chế tích hợp mặc định khi thiết kế các hệ thống phân tán loosely coupled, có khả năng scale và chịu lỗi.

Event-driven architecture thường được liên hệ với domain-driven design. Suy cho cùng, EDA dựa trên event, và event rất nổi bật trong DDD: ta có domain event, và khi cần, thậm chí dùng event làm source of truth của hệ thống. Có thể bạn sẽ muốn tận dụng event của DDD làm cơ sở để dùng event-driven architecture. Nhưng đó có phải ý hay?

Event không phải thứ nước sốt bí truyền mà bạn chỉ cần rưới lên một hệ thống legacy là biến nó thành hệ thống phân tán loosely coupled. Hoàn toàn ngược lại: áp dụng EDA cẩu thả có thể biến một modular monolith thành distributed big ball of mud.

Trong chương này, chúng ta sẽ khám phá sự tương tác giữa EDA và DDD. Bạn sẽ học các khối xây dựng thiết yếu của event-driven architecture, nguyên nhân phổ biến khiến các dự án EDA thất bại, và cách tận dụng công cụ của DDD để thiết kế các hệ thống tích hợp bất đồng bộ hiệu quả.

## Event-Driven Architecture

Nói đơn giản, *event-driven architecture* là phong cách kiến trúc trong đó các thành phần của hệ thống giao tiếp bất đồng bộ với nhau bằng cách trao đổi event message (xem Hình 15-1). Thay vì gọi đồng bộ các endpoint của service, các thành phần publish event để thông báo cho các phần khác của hệ thống về những thay đổi trong domain của hệ thống. Các thành phần có thể subscribe các event được phát ra trong hệ thống và phản ứng tương ứng. Một ví dụ điển hình của luồng thực thi event-driven là pattern saga đã mô tả ở Chương 9.

![Hình 15-1. Giao tiếp bất đồng bộ](images/15-event-driven-architecture/fig-01.png)

*Hình 15-1. Giao tiếp bất đồng bộ*

Cần nhấn mạnh sự khác biệt giữa event-driven architecture và event sourcing. Như đã bàn ở Chương 7, event sourcing là phương pháp ghi lại các thay đổi state dưới dạng một chuỗi event.

Mặc dù cả event-driven architecture lẫn event sourcing đều dựa trên event, hai pattern này khác nhau về khái niệm. EDA nói về giao tiếp giữa các service, còn event sourcing diễn ra bên trong một service. Các event được thiết kế cho event sourcing biểu diễn các chuyển trạng thái (của aggregate trong event-sourced domain model) được hiện thực trong service. Chúng nhằm nắm bắt những điều tinh vi của business domain và không nhằm mục đích tích hợp service với các thành phần khác của hệ thống.

Như bạn sẽ thấy ở phần sau của chương, có ba loại event, và một số loại phù hợp cho tích hợp hơn các loại khác.

## Event

Trong hệ thống EDA, việc trao đổi event là cơ chế giao tiếp then chốt để tích hợp các thành phần và biến chúng thành một hệ thống. Hãy xem xét event kỹ hơn và xem chúng khác message thế nào.

### Event, command và message

Cho đến đây, định nghĩa của event giống định nghĩa của pattern message.[1] Tuy nhiên, hai thứ khác nhau. Event là một message, nhưng message không nhất thiết là event. Có hai loại message:

- **Event**: Message mô tả một thay đổi đã xảy ra
- **Command**: Message mô tả một thao tác cần được thực hiện

Event là điều đã xảy ra, còn command là chỉ thị làm một việc gì đó. Cả event lẫn command đều có thể được truyền bất đồng bộ dưới dạng message. Tuy nhiên, command có thể bị từ chối: đích của command có thể từ chối thực thi, ví dụ nếu command không hợp lệ hoặc trái với business rule của hệ thống. Ngược lại, bên nhận event không thể hủy event. Event mô tả điều đã xảy ra. Cách duy nhất để đảo ngược một event là phát ra một compensating action (hành động bù), tức một command, như cách làm trong pattern saga.

Vì event mô tả điều đã xảy ra, tên event nên được đặt ở thì quá khứ: ví dụ DeliveryScheduled, ShipmentCompleted, hoặc DeliveryConfirmed.

### Cấu trúc

Event là một bản ghi dữ liệu có thể được serialize và truyền bằng nền tảng messaging được chọn. Một event schema điển hình gồm metadata của event và payload của nó, tức thông tin mà event truyền đạt:

```json
{
    "type": "delivery-confirmed",
    "event-id": "14101928-4d79-4da6-9486-dbc4837bc612",
    "correlation-id": "08011958-6066-4815-8dbe-dee6d9e5ebac",
    "delivery-id": "05011927-a328-4860-a106-737b2929db4e",
    "timestamp": 1615718833,
    "payload": {
        "confirmed-by": "17bc9223-bdd6-4382-954d-f1410fd286bd",
        "delivery-time": 1615701406
    }
}
```

Payload của event không chỉ mô tả thông tin mà event chuyển tải, mà còn định nghĩa loại của event. Hãy bàn chi tiết ba loại event và sự khác nhau giữa chúng.

### Các loại event

Event có thể được phân vào một trong ba loại:[2] event notification, event-carried state transfer, hoặc domain event.

#### Event notification

Event notification là message về một thay đổi trong business domain mà các thành phần khác sẽ phản ứng. Ví dụ gồm PaycheckGenerated và CampaignPublished, cùng nhiều cái khác.

Event notification không nên dài dòng: mục tiêu là thông báo cho các bên quan tâm về event, nhưng thông báo không nên mang mọi thông tin cần thiết để subscriber phản ứng với event. Ví dụ:

```json
{
    "type": "paycheck-generated",
    "event-id": "537ec7c2-d1a1-2005-8654-96aee1116b72",
    "delivery-id": "05011927-a328-4860-a106-737b2929db4e",
    "timestamp": 1615726445,
    "payload": {
        "employee-id": "456123",
        "link": "/paychecks/456123/2021/01"
    }
}
```

Trong code trên, event thông báo cho các thành phần bên ngoài về một phiếu lương (paycheck) đã được tạo. Nó không mang mọi thông tin liên quan đến phiếu lương. Thay vào đó, bên nhận có thể dùng link để lấy thông tin chi tiết hơn. Luồng thông báo này được thể hiện trong Hình 15-2.

![Hình 15-2. Luồng event notification](images/15-event-driven-architecture/fig-02.png)

*Hình 15-2. Luồng event notification*

Theo một nghĩa nào đó, tích hợp qua message event notification giống hệ thống Wireless Emergency Alert (WEA) ở Mỹ và EU-Alert ở châu Âu (xem Hình 15-3). Các hệ thống này dùng trạm phát sóng di động để phát các tin nhắn ngắn, thông báo cho người dân về các mối lo y tế công cộng, đe dọa an toàn và các tình huống khẩn cấp khác. Hệ thống bị giới hạn gửi tin nhắn dài tối đa 360 ký tự. Tin ngắn này đủ để báo cho bạn về tình huống khẩn cấp, nhưng bạn phải chủ động dùng các nguồn thông tin khác để biết thêm chi tiết.

![Hình 15-3. Hệ thống cảnh báo khẩn cấp](images/15-event-driven-architecture/fig-03.png)

*Hình 15-3. Hệ thống cảnh báo khẩn cấp*

Event notification ngắn gọn có thể được ưu tiên trong nhiều kịch bản. Hãy xem kỹ hai trường hợp: bảo mật và concurrency.

**Bảo mật**

Buộc bên nhận phải truy vấn tường minh để lấy thông tin chi tiết giúp tránh chia sẻ thông tin nhạy cảm qua hạ tầng messaging, và đòi hỏi subscriber phải được authorization thêm để truy cập dữ liệu.

**Concurrency**

Do bản chất bất đồng bộ của tích hợp event-driven, thông tin có thể đã cũ khi đến tay subscriber. Nếu bản chất của thông tin nhạy cảm với race condition, truy vấn nó tường minh cho phép lấy state mới nhất.

Hơn nữa, trong trường hợp có các consumer đồng thời mà chỉ một subscriber được xử lý event, quá trình truy vấn có thể được tích hợp với pessimistic locking. Điều này đảm bảo ở phía producer rằng không consumer nào khác xử lý được message.

#### Event-carried state transfer

Message event-carried state transfer (ECST) thông báo cho subscriber về các thay đổi trong state nội bộ của producer. Trái với message event notification, message ECST chứa toàn bộ dữ liệu phản ánh thay đổi trong state.

Message ECST có thể có hai dạng. Dạng thứ nhất là snapshot đầy đủ của state của entity bị sửa:

```json
{
    "type": "customer-updated",
    "event-id": "6b7ce6c6-8587-4e4f-924a-cec028000ce6",
    "customer-id": "01b18d56-b79a-4873-ac99-3d9f767dbe61",
    "timestamp": 1615728520,
    "payload": {
        "first-name": "Carolyn",
        "last-name": "Hayes",
        "phone": "555-1022",
        "status": "follow-up-set",
        "follow-up-date": "2021/05/08",
        "birthday": "1982/04/05",
        "version": 7
    }
}
```

Message ECST trong ví dụ trên chứa snapshot đầy đủ state đã cập nhật của một khách hàng. Khi làm việc với cấu trúc dữ liệu lớn, có thể hợp lý khi chỉ đưa vào message ECST những field thực sự bị sửa:

```json
{
    "type": "customer-updated",
    "event-id": "6b7ce6c6-8587-4e4f-924a-cec028000ce6",
    "customer-id": "01b18d56-b79a-4873-ac99-3d9f767dbe61",
    "timestamp": 1615728520,
    "payload": {
        "status": "follow-up-set",
        "follow-up-date": "2021/05/10",
        "version": 8
    }
}
```

Dù message ECST chứa snapshot đầy đủ hay chỉ các field đã cập nhật, một stream các event như vậy cho phép consumer giữ một cache cục bộ về state của các entity và làm việc với nó. Về khái niệm, dùng message event-carried state transfer là một cơ chế replication dữ liệu bất đồng bộ. Cách tiếp cận này làm hệ thống chịu lỗi tốt hơn, nghĩa là consumer có thể tiếp tục hoạt động ngay cả khi producer không khả dụng. Nó cũng là cách cải thiện hiệu năng của các thành phần phải xử lý dữ liệu từ nhiều nguồn. Thay vì truy vấn các nguồn dữ liệu mỗi lần cần, toàn bộ dữ liệu có thể được cache cục bộ, như trong Hình 15-4.

![Hình 15-4. Backend for frontend](images/15-event-driven-architecture/fig-04.png)

*Hình 15-4. Backend for frontend*

#### Domain event

Loại event message thứ ba là domain event mà ta đã mô tả ở Chương 6. Theo một cách nào đó, domain event nằm đâu đó giữa event notification và message ECST: cả hai đều mô tả một sự kiện quan trọng trong business domain, và chứa toàn bộ dữ liệu mô tả event. Bất chấp những điểm giống nhau, các loại message này khác nhau về khái niệm.

#### Domain event so với event notification

Cả domain event lẫn event notification đều mô tả thay đổi trong business domain của producer. Dẫu vậy, có hai khác biệt về khái niệm.

Thứ nhất, domain event chứa mọi thông tin mô tả event. Consumer không cần làm thêm gì để có bức tranh đầy đủ.

Thứ hai, ý định mô hình hóa khác nhau. Event notification được thiết kế với ý định làm nhẹ việc tích hợp với các thành phần khác. Domain event thì nhằm mô hình hóa và mô tả business domain. Domain event có thể hữu ích ngay cả khi không consumer bên ngoài nào quan tâm đến chúng. Điều đó đặc biệt đúng trong các hệ thống event-sourced, nơi domain event được dùng để mô hình hóa mọi chuyển trạng thái có thể. Để consumer bên ngoài quan tâm đến mọi domain event hiện có sẽ dẫn đến thiết kế chưa tối ưu. Ta sẽ bàn chi tiết hơn ở phần sau của chương.

#### Domain event so với event-carried state transfer

Dữ liệu chứa trong domain event khác về khái niệm so với schema của một message ECST điển hình.

Message ECST cung cấp đủ thông tin để giữ cache cục bộ dữ liệu của producer. Không domain event đơn lẻ nào được cho là để lộ một mô hình phong phú đến vậy. Ngay cả dữ liệu trong một domain event cụ thể cũng không đủ để cache state của aggregate, vì những domain event khác mà consumer không subscribe có thể ảnh hưởng đến cùng các field.

Hơn nữa, cũng như với event notification, ý định mô hình hóa của hai loại message khác nhau. Dữ liệu trong domain event không nhằm mô tả state của aggregate. Thay vào đó, nó mô tả một business event đã xảy ra trong lifecycle của aggregate.

#### Các loại event: Ví dụ

Đây là ví dụ minh họa sự khác biệt giữa ba loại event. Xét ba cách sau để biểu diễn event kết hôn:

```javascript
eventNotification = {
    "type": "marriage-recorded",
    "person-id": "01b9a761",
    "payload": {
        "person-id": "126a7b61",
        "details": "/01b9a761/marriage-data"
    }
};

ecst = {
    "type": "personal-details-changed",
    "person-id": "01b9a761",
    "payload": {
        "new-last-name": "Williams"
    }
};
domainEvent = {
    "type": "married",
    "person-id": "01b9a761",
    "payload": {
        "person-id": "126a7b61",
        "assumed-partner-last-name": true
    }
};
```

`marriage-recorded` là message event notification. Nó không chứa thông tin gì ngoài việc người có ID được chỉ định đã kết hôn. Nó chứa thông tin tối thiểu về event, và consumer muốn biết thêm chi tiết sẽ phải đi theo link trong field `details`.

`personal-details-changed` là message event-carried state transfer. Nó mô tả các thay đổi trong thông tin cá nhân của người đó, cụ thể là họ của họ đã đổi. Message không giải thích lý do đổi. Người đó kết hôn hay ly hôn?

Cuối cùng, `married` là domain event. Nó được mô hình hóa sát nhất có thể với bản chất của event trong business domain. Nó gồm ID của người đó và một cờ cho biết người đó có lấy họ của bạn đời hay không.

## Thiết kế tích hợp Event-Driven

Như đã bàn ở Chương 3, thiết kế phần mềm chủ yếu là chuyện ranh giới. Ranh giới định nghĩa cái gì thuộc bên trong, cái gì nằm ngoài, và quan trọng nhất, cái gì đi qua ranh giới, về cơ bản là cách các thành phần được tích hợp với nhau. Event trong hệ thống dựa trên EDA là thành phần thiết kế hạng nhất, ảnh hưởng đến cả cách các thành phần được tích hợp lẫn chính ranh giới của các thành phần. Chọn đúng loại event message là thứ làm nên (tách rời) hoặc phá vỡ (ràng buộc) một hệ thống phân tán.

Trong phần này, bạn sẽ học các heuristic để áp dụng các loại event khác nhau. Nhưng trước hết, hãy xem cách dùng event để thiết kế một distributed big ball of mud ràng buộc chặt chẽ.

### Distributed Big Ball of Mud

Xét hệ thống trong Hình 15-5.

Bounded context CRM được hiện thực dưới dạng event-sourced domain model. Khi hệ thống CRM phải được tích hợp với bounded context Marketing, các đội quyết định tận dụng sự linh hoạt của mô hình dữ liệu event-sourced và cho consumer (ở đây là Marketing) subscribe domain event của CRM, rồi dùng chúng để project ra mô hình phù hợp với nhu cầu của mình.

Khi bounded context AdsOptimization được đưa vào, nó cũng phải xử lý thông tin do bounded context CRM tạo ra. Một lần nữa, các đội quyết định cho AdsOptimization subscribe toàn bộ domain event do CRM phát ra và project ra mô hình phù hợp với nhu cầu của AdsOptimization.

![Hình 15-5. Hệ thống phân tán ràng buộc chặt](images/15-event-driven-architecture/fig-05.png)

*Hình 15-5. Hệ thống phân tán ràng buộc chặt*

Điều thú vị là cả bounded context Marketing lẫn AdsOptimization đều phải trình bày thông tin khách hàng theo cùng một định dạng, và do đó rốt cuộc project ra cùng một mô hình từ domain event của CRM: một snapshot phẳng của state từng khách hàng.

Bounded context Reporting chỉ subscribe một tập con domain event do CRM publish và dùng chúng như message event notification để lấy các tính toán thực hiện trong context AdsOptimization. Tuy nhiên, vì cả AdsOptimization lẫn Reporting dùng cùng các event để kích hoạt tính toán của mình, để đảm bảo mô hình Reporting được cập nhật, context AdsOptimization đã đưa vào một độ trễ. Nó xử lý message năm phút sau khi nhận.

Thiết kế này tồi tệ. Hãy phân tích các loại coupling trong hệ thống này.

### Temporal coupling

Các bounded context AdsOptimization và Reporting bị temporal coupling (ràng buộc về thời gian): chúng phụ thuộc vào một thứ tự thực thi nghiêm ngặt. Thành phần AdsOptimization phải xử lý xong trước khi module Reporting được kích hoạt. Nếu thứ tự bị đảo, hệ thống Reporting sẽ sinh ra dữ liệu không nhất quán.

Để ép thứ tự thực thi cần thiết, các kỹ sư đã đưa độ trễ xử lý vào hệ thống Reporting. Độ trễ năm phút này để thành phần AdsOptimization hoàn tất các tính toán cần thiết. Hiển nhiên, nó không ngăn được thứ tự thực thi sai:

- AdsOptimization có thể bị quá tải và không xử lý xong trong năm phút.
- Sự cố mạng có thể làm trễ việc chuyển các message đến service AdsOptimization.
- Thành phần AdsOptimization có thể gặp sự cố và ngừng xử lý message đến.

### Functional coupling

Cả bounded context Marketing lẫn AdsOptimization đều subscribe domain event của CRM và rốt cuộc hiện thực cùng một projection dữ liệu khách hàng. Nói cách khác, business logic biến đổi domain event đến thành biểu diễn dựa trên state bị lặp ở cả hai bounded context, và nó có cùng lý do thay đổi: chúng phải trình bày dữ liệu khách hàng theo cùng định dạng. Do đó, nếu projection bị thay đổi ở một thành phần, thay đổi phải được sao lại ở bounded context thứ hai.

Đó là ví dụ về functional coupling (ràng buộc chức năng): nhiều thành phần hiện thực cùng một chức năng nghiệp vụ, và nếu nó thay đổi, cả hai thành phần phải thay đổi đồng thời.

### Implementation coupling

Loại coupling này tinh vi hơn. Các bounded context Marketing và AdsOptimization subscribe toàn bộ domain event do mô hình event-sourced của CRM sinh ra. Hệ quả là một thay đổi trong phần hiện thực của CRM, chẳng hạn thêm domain event mới hoặc đổi schema của event hiện có, phải được phản ánh ở cả hai bounded context đang subscribe! Không làm vậy có thể dẫn đến dữ liệu không nhất quán. Ví dụ, nếu schema của một event thay đổi, logic projection của subscriber sẽ lỗi. Mặt khác, nếu một domain event mới được thêm vào mô hình của CRM, nó có thể ảnh hưởng đến các mô hình được project, và do đó, bỏ qua nó sẽ dẫn đến project ra state không nhất quán.

### Refactoring việc tích hợp Event-Driven

Như bạn thấy, rải event vào hệ thống một cách mù quáng không làm nó tách rời hay resilient. Bạn có thể cho rằng đây là ví dụ phi thực tế, nhưng đáng tiếc, ví dụ này dựa trên chuyện có thật. Hãy xem có thể điều chỉnh các event thế nào để cải thiện đáng kể thiết kế.

Để lộ toàn bộ domain event cấu thành mô hình dữ liệu của CRM là ràng buộc subscriber vào chi tiết hiện thực của producer. Implementation coupling có thể được giải quyết bằng cách để lộ một tập event tiết chế hơn nhiều hoặc một loại event khác.

Các subscriber Marketing và AdsOptimization bị functional coupling với nhau do hiện thực cùng một chức năng nghiệp vụ.

Cả implementation coupling lẫn functional coupling đều có thể được xử lý bằng cách đóng gói logic projection ở producer: bounded context CRM. Thay vì để lộ chi tiết hiện thực, CRM có thể theo pattern consumer-driven contract: project ra mô hình mà consumer cần và biến nó thành một phần của published language của bounded context, tức một mô hình dành riêng cho tích hợp, tách khỏi mô hình hiện thực nội bộ. Kết quả là consumer nhận được mọi dữ liệu cần thiết mà không biết đến mô hình hiện thực của CRM.

Để xử lý temporal coupling giữa các bounded context AdsOptimization và Reporting, thành phần AdsOptimization có thể publish một message event notification, kích hoạt thành phần Reporting lấy dữ liệu nó cần. Hệ thống sau refactoring được thể hiện trong Hình 15-6.

![Hình 15-6. Hệ thống sau refactoring](images/15-event-driven-architecture/fig-06.png)

*Hình 15-6. Hệ thống sau refactoring*

### Heuristic thiết kế Event-Driven

Chọn loại event khớp với công việc trước mắt làm thiết kế thu được ít coupling hơn, linh hoạt hơn và chịu lỗi tốt hơn gấp nhiều bậc. Hãy phát biểu các heuristic thiết kế đằng sau những thay đổi đã áp dụng.

#### Giả định điều tệ nhất

Như Andrew Grove nói, chỉ kẻ hoang tưởng mới sống sót.[3] Hãy lấy đó làm nguyên tắc chỉ đạo khi thiết kế hệ thống event-driven:

- Mạng sẽ chậm.
- Server sẽ hỏng vào lúc bất tiện nhất.
- Event sẽ đến sai thứ tự.
- Event sẽ bị trùng lặp.

Quan trọng nhất, những chuyện này sẽ xảy ra thường xuyên nhất vào cuối tuần và ngày lễ.

Chữ *driven* trong event-driven architecture nghĩa là cả hệ thống của bạn phụ thuộc vào việc chuyển message thành công. Do đó, hãy tránh tư duy “rồi mọi thứ sẽ ổn thôi” như tránh dịch hạch. Đảm bảo event luôn được chuyển giao nhất quán, bất kể chuyện gì:

- Dùng pattern outbox để publish message một cách đáng tin cậy.
- Khi publish message, đảm bảo subscriber có thể khử trùng lặp message, cũng như nhận biết và sắp xếp lại các message sai thứ tự.
- Tận dụng pattern saga và process manager khi điều phối các quy trình xuyên bounded context đòi hỏi phát ra compensating action.

#### Dùng public event và private event

Hãy cảnh giác với việc để lộ chi tiết hiện thực khi publish domain event, đặc biệt ở event-sourced aggregate. Coi event là một phần cố hữu của public interface của bounded context. Do đó, khi hiện thực pattern open-host service, đảm bảo các event được phản ánh trong published language của bounded context. Các pattern biến đổi mô hình dựa trên event được bàn ở Chương 9.

Khi thiết kế public interface của bounded context, hãy tận dụng các loại event khác nhau. Message event-carried state transfer nén mô hình hiện thực thành một mô hình gọn hơn, chỉ truyền đạt thông tin consumer cần.

Message event notification có thể được dùng để thu nhỏ public interface hơn nữa.

Cuối cùng, hãy dùng domain event một cách dè sẻn để giao tiếp với các bounded context bên ngoài. Cân nhắc thiết kế một tập public domain event chuyên dụng.

#### Đánh giá yêu cầu về consistency

Khi thiết kế giao tiếp event-driven, hãy đánh giá yêu cầu consistency của các bounded context như một heuristic bổ sung để chọn loại event:

- Nếu các thành phần chấp nhận được dữ liệu eventually consistent, dùng message event-carried state transfer.
- Nếu consumer cần đọc được lần ghi cuối trong state của producer, phát message event notification, kèm một truy vấn tiếp theo để lấy state mới nhất của producer.

## Kết luận

Chương này trình bày event-driven architecture như một khía cạnh cố hữu của việc thiết kế public interface của bounded context. Bạn đã học ba loại event có thể dùng để giao tiếp giữa các bounded context:

- **Event notification**: Thông báo rằng có điều quan trọng đã xảy ra, nhưng đòi hỏi consumer phải truy vấn producer một cách tường minh để lấy thêm thông tin.
- **Event-carried state transfer**: Cơ chế replication dữ liệu dựa trên message. Mỗi event chứa snapshot của một state có thể dùng để duy trì cache cục bộ dữ liệu của producer.
- **Domain event**: Message mô tả một event trong business domain của producer.

Dùng loại event không phù hợp sẽ làm hệ thống dựa trên EDA trật bánh, vô tình biến nó thành big ball of mud. Để chọn đúng loại event cho tích hợp, hãy đánh giá yêu cầu consistency của các bounded context và cảnh giác với việc để lộ chi tiết hiện thực. Thiết kế một tập public event và private event tường minh. Cuối cùng, đảm bảo hệ thống chuyển được message, ngay cả khi gặp sự cố kỹ thuật và outage.

## Bài tập

1. Phát biểu nào sau đây đúng? Chọn tất cả đáp án đúng.
  - a. Event-driven architecture định nghĩa các event dùng để đi qua ranh giới giữa các thành phần.
  - b. Event sourcing định nghĩa các event được dự định ở lại trong ranh giới của bounded context.
  - c. Event-driven architecture (EDA) và event sourcing là hai thuật ngữ khác nhau cho cùng một pattern.
2. Loại event nào phù hợp nhất để truyền đạt thay đổi state?
  - a. Event notification
  - b. Event-carried state transfer
  - c. Domain event
  - d. Mọi loại event đều tốt như nhau để truyền đạt thay đổi state.
3. Pattern tích hợp bounded context nào đòi hỏi định nghĩa public event một cách tường minh?
  - a. Open-host service
  - b. Anticorruption layer
  - c. Shared kernel
  - d. Conformist
4. Các service S1 và S2 được tích hợp bất đồng bộ. S1 phải truyền dữ liệu và S2 cần đọc được dữ liệu ghi sau cùng trong S1. Loại event nào phù hợp với kịch bản tích hợp này?
  - a. S1 nên publish event-carried state transfer event.
  - b. S1 nên publish public event notification, tín hiệu để S2 gửi request đồng bộ lấy thông tin mới nhất.
  - c. S1 nên publish domain event.

**Chú thích**

[1] Hohpe, G., & Woolf, B. (2003). *Enterprise Integration Patterns: Designing, Building, and Deploying Messaging Solutions*. Boston: Addison-Wesley.

[2] Fowler, M. (n.d.). *What do you mean by “Event-Driven”?* Retrieved August 12, 2021, from [Martin Fowler (blog)](https://oreil.ly/aSK5l).

[3] Grove, A. S. (1998). *Only the Paranoid Survive*. London: HarperCollins Business.
