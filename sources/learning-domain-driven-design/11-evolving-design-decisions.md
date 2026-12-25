# Chương 11. Phát triển các quyết định thiết kế theo thời gian

Trong thế giới hiện đại, nhịp độ nhanh mà chúng ta đang sống, các công ty không thể cho phép mình trì trệ. Để theo kịp đối thủ, họ phải liên tục thay đổi, tiến hóa, thậm chí tái tạo chính mình theo thời gian. Ta không thể bỏ qua thực tế này khi thiết kế hệ thống, nhất là khi muốn thiết kế phần mềm thích nghi tốt với yêu cầu của business domain. Khi thay đổi không được quản lý đúng cách, ngay cả thiết kế tinh vi và chu đáo nhất rốt cuộc cũng trở thành cơn ác mộng khi bảo trì và phát triển. Chương này bàn về việc những thay đổi trong môi trường của một dự án phần mềm có thể ảnh hưởng đến quyết định thiết kế ra sao và cách tiến hóa thiết kế tương ứng. Ta sẽ xem xét bốn hướng thay đổi phổ biến nhất: business domain, cơ cấu tổ chức, domain knowledge và sự tăng trưởng.

## Thay đổi trong domain

Ở Chương 2, bạn đã học ba loại business subdomain và chúng khác nhau thế nào:

- **Core**: Các hoạt động mà công ty thực hiện khác với đối thủ để giành lợi thế cạnh tranh
- **Supporting**: Những việc công ty làm khác đối thủ, nhưng không đem lại lợi thế cạnh tranh
- **Generic**: Những việc mọi công ty đều làm theo cùng một cách

Ở các chương trước, bạn đã thấy loại subdomain ảnh hưởng đến các quyết định thiết kế strategic và tactical:

- Cách thiết kế ranh giới của các bounded context
- Cách điều phối tích hợp giữa các context
- Dùng design pattern nào để đáp ứng độ phức tạp của business logic

Để thiết kế phần mềm được dẫn dắt bởi nhu cầu của business domain, điều then chốt là xác định các business subdomain và loại của chúng. Tuy nhiên, đó chưa phải toàn bộ câu chuyện. Cảnh giác với sự tiến hóa của các subdomain cũng quan trọng không kém. Khi một tổ chức phát triển và tiến hóa, việc một số subdomain chuyển từ loại này sang loại khác không phải chuyện hiếm. Hãy xem một số ví dụ về những thay đổi như vậy.

### Từ core sang generic

Hãy hình dung một công ty bán lẻ trực tuyến tên BuyIT đang tự hiện thực giải pháp giao đơn hàng của mình. Họ phát triển một thuật toán đột phá để tối ưu lộ trình giao hàng của shipper, nhờ đó thu phí giao hàng thấp hơn đối thủ.

Một ngày nọ, một công ty khác, DeliverIT, làm đảo lộn ngành giao hàng. Họ tuyên bố đã giải được bài toán “người bán hàng rong” (traveling salesman) và cung cấp tối ưu lộ trình dưới dạng dịch vụ. Khả năng tối ưu của DeliverIT không chỉ tiên tiến hơn mà còn được cung cấp với giá chỉ bằng một phần nhỏ chi phí BuyIT bỏ ra để làm cùng việc đó.

Từ góc nhìn của BuyIT, một khi giải pháp của DeliverIT trở thành sản phẩm có sẵn, core subdomain của họ đã biến thành generic subdomain. Kết quả là giải pháp tối ưu đến tay mọi đối thủ của BuyIT. Nếu không đầu tư ồ ạt vào nghiên cứu và phát triển, BuyIT không còn giành được lợi thế cạnh tranh ở subdomain tối ưu lộ trình nữa. Điều trước đây được coi là lợi thế cạnh tranh của BuyIT đã trở thành hàng hóa phổ thông mà mọi đối thủ đều có.

### Từ generic sang core

Từ khi thành lập, BuyIT dùng một giải pháp có sẵn để quản lý tồn kho. Tuy nhiên, các báo cáo business intelligence liên tục cho thấy dự báo nhu cầu khách hàng không đạt. Do đó, BuyIT không bổ sung kịp hàng cho các sản phẩm bán chạy nhất và đang lãng phí diện tích kho cho các sản phẩm ế. Sau khi đánh giá vài giải pháp quản lý tồn kho thay thế, ban lãnh đạo BuyIT đưa ra quyết định chiến lược: đầu tư thiết kế và xây dựng một hệ thống nội bộ. Giải pháp nội bộ này sẽ tính đến những đặc thù phức tạp của sản phẩm BuyIT bán và dự báo nhu cầu khách hàng tốt hơn.

Quyết định thay giải pháp có sẵn bằng bản tự hiện thực của BuyIT đã biến quản lý tồn kho từ generic subdomain thành core subdomain: hiện thực thành công chức năng này sẽ đem lại cho BuyIT thêm lợi thế cạnh tranh trước đối thủ, vì đối thủ vẫn “kẹt” với giải pháp generic và không thể dùng các thuật toán dự báo nhu cầu tiên tiến do BuyIT sáng tạo và phát triển.

Một ví dụ kinh điển ngoài đời về công ty biến generic subdomain thành core subdomain là Amazon. Như mọi nhà cung cấp dịch vụ, Amazon cần hạ tầng để chạy dịch vụ của mình. Công ty đã có thể “tái phát minh” cách quản lý hạ tầng vật lý, và sau đó thậm chí biến nó thành một mảng kinh doanh sinh lời: Amazon Web Services.

### Từ supporting sang generic

Phòng marketing của BuyIT hiện thực một hệ thống quản lý các vendor mà họ làm việc cùng và hợp đồng của họ. Hệ thống không có gì đặc biệt hay phức tạp, chỉ là vài giao diện CRUD để nhập dữ liệu. Nói cách khác, đây là một supporting subdomain điển hình.

Tuy nhiên, vài năm sau khi BuyIT bắt đầu hiện thực giải pháp nội bộ, một giải pháp quản lý hợp đồng open source ra đời. Dự án open source này có cùng chức năng với giải pháp hiện có và có thêm các tính năng nâng cao hơn, như OCR và full-text search. Những tính năng bổ sung này đã nằm trong backlog của BuyIT từ lâu nhưng chưa bao giờ được ưu tiên vì tác động kinh doanh thấp. Do đó, công ty quyết định bỏ giải pháp nội bộ để chuyển sang tích hợp giải pháp open source. Qua đó, subdomain quản lý tài liệu chuyển từ supporting thành generic subdomain.

### Từ supporting sang core

Một supporting subdomain cũng có thể biến thành core subdomain, ví dụ khi một công ty tìm ra cách tối ưu logic hỗ trợ sao cho nó giảm được chi phí hoặc tạo thêm lợi nhuận.

Dấu hiệu điển hình của sự chuyển đổi này là độ phức tạp của business logic trong supporting subdomain ngày càng tăng. Supporting subdomain, theo định nghĩa, là đơn giản, chủ yếu giống giao diện CRUD hoặc quy trình ETL. Tuy nhiên, nếu business logic trở nên phức tạp hơn theo thời gian, hẳn phải có lý do cho độ phức tạp tăng thêm. Nếu nó không ảnh hưởng đến lợi nhuận công ty, vì sao nó lại phức tạp hơn? Đó là accidental business complexity. Ngược lại, nếu nó nâng cao khả năng sinh lời của công ty, đó là dấu hiệu một supporting subdomain đang trở thành core subdomain.

### Từ core sang supporting

Theo thời gian, core subdomain có thể trở thành supporting subdomain. Điều này có thể xảy ra khi độ phức tạp của subdomain không còn được biện minh. Nói cách khác, nó không sinh lời. Trong những trường hợp như vậy, tổ chức có thể quyết định cắt bỏ độ phức tạp thừa, chỉ để lại logic tối thiểu cần thiết để hỗ trợ việc hiện thực các subdomain khác.

### Từ generic sang supporting

Cuối cùng, vì cùng lý do như với core subdomain, một generic subdomain có thể biến thành supporting subdomain. Quay lại ví dụ hệ thống quản lý tài liệu của BuyIT, giả sử công ty đã quyết định rằng độ phức tạp khi tích hợp giải pháp open source không xứng với lợi ích và quay về hệ thống nội bộ. Kết quả là generic subdomain đã biến thành supporting subdomain.

Những thay đổi subdomain ta vừa bàn được minh họa trong Hình 11-1.

![Hình 11-1. Các yếu tố làm thay đổi loại subdomain](images/11-evolving-design-decisions/fig-01.png)

*Hình 11-1. Các yếu tố làm thay đổi loại subdomain*

## Các mối quan tâm thiết kế strategic

Thay đổi loại của một subdomain ảnh hưởng trực tiếp đến bounded context của nó và, do đó, đến các quyết định thiết kế strategic tương ứng. Như đã học ở Chương 4, các pattern tích hợp bounded context khác nhau phù hợp với các loại subdomain khác nhau. Core subdomain phải bảo vệ mô hình của mình bằng anticorruption layer, và phải bảo vệ consumer khỏi những thay đổi thường xuyên trong implementation model bằng cách dùng published language (OHS).

Một pattern tích hợp khác chịu ảnh hưởng từ những thay đổi này là pattern separate ways. Như đã thấy ở trên, các đội có thể dùng pattern này cho supporting và generic subdomain. Nếu subdomain biến thành core subdomain, việc nhiều đội lặp lại chức năng của nó không còn chấp nhận được. Do đó, các đội không còn cách nào khác ngoài việc tích hợp các bản hiện thực của mình. Quan hệ customer–supplier sẽ hợp lý nhất trong trường hợp này, vì core subdomain chỉ được một đội hiện thực.

Xét về chiến lược hiện thực, core và supporting subdomain khác nhau ở cách chúng có thể được hiện thực. Supporting subdomain có thể được outsource hoặc dùng làm “bánh phụ tập xe” cho người mới. Core subdomain phải được hiện thực nội bộ, càng gần nguồn domain knowledge càng tốt. Vì vậy, khi một supporting subdomain biến thành core subdomain, việc hiện thực nó nên được đưa về nội bộ. Logic tương tự áp dụng theo chiều ngược lại. Nếu core subdomain biến thành supporting subdomain, có thể outsource việc hiện thực để các đội R&D nội bộ tập trung vào core subdomain.

## Các mối quan tâm thiết kế tactical

Chỉ báo chính của việc thay đổi loại subdomain là thiết kế kỹ thuật hiện có không còn đáp ứng được nhu cầu kinh doanh hiện tại.

Hãy quay lại ví dụ supporting subdomain trở thành core subdomain. Supporting subdomain được hiện thực bằng các design pattern tương đối đơn giản để mô hình hóa business logic: cụ thể là pattern transaction script hoặc active record. Như đã thấy ở Chương 5, các pattern này không phù hợp với business logic chứa quy tắc và invariant phức tạp.

Nếu các quy tắc và invariant rắc rối được thêm vào business logic theo thời gian, codebase cũng sẽ ngày càng phức tạp. Việc thêm chức năng mới sẽ đau đớn, vì thiết kế không đỡ nổi mức độ phức tạp mới. “Cơn đau” này là một tín hiệu quan trọng. Hãy coi nó là lời kêu gọi đánh giá lại business domain và các lựa chọn thiết kế.

Không việc gì phải sợ nhu cầu thay đổi chiến lược hiện thực. Đó là chuyện bình thường. Ta không thể lường trước doanh nghiệp sẽ tiến hóa thế nào về sau. Ta cũng không thể áp dụng các design pattern công phu nhất cho mọi loại subdomain; làm vậy vừa lãng phí vừa kém hiệu quả. Ta phải chọn thiết kế phù hợp nhất và tiến hóa nó khi cần.

Nếu quyết định cách mô hình hóa business logic được đưa ra có ý thức, và bạn biết mọi lựa chọn thiết kế khả dĩ cùng khác biệt giữa chúng, thì chuyển từ design pattern này sang pattern khác không quá phiền toái. Các mục con sau đây nêu vài ví dụ.

### Từ transaction script sang active record

Về cốt lõi, cả hai pattern transaction script và active record đều dựa trên cùng một nguyên tắc: business logic được hiện thực dưới dạng một script thủ tục. Khác biệt giữa chúng là cách mô hình hóa cấu trúc dữ liệu: pattern active record đưa vào các cấu trúc dữ liệu để đóng gói độ phức tạp của việc ánh xạ chúng sang cơ chế lưu trữ.

Do đó, khi làm việc với dữ liệu trong transaction script trở nên khó khăn, hãy refactor nó thành pattern active record. Tìm các cấu trúc dữ liệu phức tạp và đóng gói chúng trong các object active record. Thay vì truy cập database trực tiếp, hãy dùng active record để trừu tượng hóa mô hình và cấu trúc của nó.

### Từ active record sang domain model

Nếu business logic thao tác trên các active record trở nên phức tạp và bạn nhận thấy ngày càng nhiều trường hợp không nhất quán và lặp lại, hãy refactor bản hiện thực sang pattern domain model.

Bắt đầu bằng việc nhận diện value object. Cấu trúc dữ liệu nào có thể được mô hình hóa thành object immutable? Tìm business logic liên quan và đưa nó vào luôn value object.

Tiếp theo, phân tích các cấu trúc dữ liệu và tìm ranh giới transaction. Để đảm bảo mọi logic sửa trạng thái đều tường minh, hãy đặt tất cả setter của active record thành private để chúng chỉ sửa được từ bên trong chính active record. Dĩ nhiên, hãy chuẩn bị tinh thần là code không compile được; tuy nhiên, lỗi compile sẽ cho thấy rõ logic sửa trạng thái nằm ở đâu. Refactor nó vào trong ranh giới của active record. Ví dụ:

```csharp
public class Player
{
    public Guid Id { get; set; }
    public int Points { get; set; }
}

public class ApplyBonus
{
    ...

    public void Execute(Guid playerId, byte percentage)
    {
        var player = _repository.Load(playerId);
        player.Points *= 1 + percentage/100.0;
        _repository.Save(player);
    }
}
```

Trong code sau, bạn thấy những bước đầu của việc chuyển đổi. Code chưa compile được, nhưng lỗi sẽ chỉ rõ các thành phần bên ngoài đang điều khiển trạng thái của object ở đâu:

```csharp
public class Player
{
    public Guid Id { get; private set; }
    public int Points { get; private set; }
}

public class ApplyBonus
{
    ...

    public void Execute(Guid playerId, byte percentage)
    {
        var player = _repository.Load(playerId);
        player.Points *= 1 + percentage/100.0;
        _repository.Save(player);
    }
}
```

Ở lần lặp tiếp theo, ta có thể chuyển logic đó vào trong ranh giới của active record:

```csharp
public class Player
{
    public Guid Id { get; private set; }
    public int Points { get; private set; }

    public void ApplyBonus(int percentage)
    {
        this.Points *= 1 + percentage/100.0;
    }
}
```

Khi toàn bộ business logic sửa trạng thái đã được chuyển vào trong ranh giới của các object tương ứng, hãy xem cần những hệ phân cấp nào để đảm bảo kiểm tra business rule và invariant một cách strongly consistent. Đó là những ứng viên tốt cho aggregate. Ghi nhớ các nguyên tắc thiết kế aggregate đã bàn ở Chương 6, hãy tìm ranh giới transaction nhỏ nhất, tức lượng dữ liệu nhỏ nhất mà bạn cần giữ strongly consistent. Phân rã hệ phân cấp theo các ranh giới đó. Đảm bảo các aggregate bên ngoài chỉ được tham chiếu bằng ID.

Cuối cùng, với mỗi aggregate, xác định root của nó, hay điểm vào cho public interface. Đặt method của tất cả object bên trong khác trong aggregate thành private, chỉ gọi được từ bên trong aggregate.

### Từ domain model sang event-sourced domain model

Khi đã có domain model với ranh giới aggregate được thiết kế đúng, bạn có thể chuyển nó sang mô hình event-sourced. Thay vì sửa trực tiếp dữ liệu của aggregate, hãy mô hình hóa các domain event cần thiết để biểu diễn vòng đời của aggregate.

Khía cạnh khó nhất khi refactor domain model thành event-sourced domain model là lịch sử của các aggregate hiện có: migrate trạng thái “không có thời gian” sang mô hình dựa trên event. Vì dữ liệu mịn biểu diễn mọi thay đổi trạng thái trong quá khứ không tồn tại, bạn phải sinh ra các event quá khứ theo kiểu cố gắng hết mức có thể, hoặc mô hình hóa các migration event.

### Sinh lại các chuyển đổi trong quá khứ

Cách tiếp cận này là sinh một stream event xấp xỉ cho mỗi aggregate sao cho stream đó có thể được project thành cùng biểu diễn trạng thái như trong bản hiện thực ban đầu. Xét ví dụ bạn đã thấy ở Chương 7, được biểu diễn trong Bảng 11-1.

**Bảng 11-1. Biểu diễn dữ liệu của aggregate dựa trên trạng thái**

| **lead-id** | **first-name** | **last-name** | **phone_number** | **status** | **last-contacted-on** | **order-placed-on** | **converted-on** |
|---|---|---|---|---|---|---|---|
| 12 | Shauna | Mercia | 555-4753 | converted | 2020-05-27T12:02:12.51Z | 2020-05-27T12:02:12.51Z | 2020-05-2… |

Xét từ góc độ business logic, ta có thể giả định instance của aggregate đã được khởi tạo; sau đó người này đã được liên hệ, một đơn hàng đã được đặt, và cuối cùng, vì trạng thái là “converted”, khoản thanh toán cho đơn hàng đã được xác nhận. Tập event sau có thể biểu diễn tất cả các giả định đó:

```json
{
    "lead-id": 12,
    "event-id": 0,
    "event-type": "lead-initialized",
    "first-name": "Shauna",
    "last-name": "Mercia",
    "phone-number": "555-4753"
},
{
    "lead-id": 12,
    "event-id": 1,
    "event-type": "contacted",
    "timestamp": "2020-05-27T12:02:12.51Z"
},
{
    "lead-id": 12,
    "event-id": 2,
    "event-type": "order-submitted",
    "payment-deadline": "2020-05-30T12:02:12.51Z",
    "timestamp": "2020-05-27T12:02:12.51Z"
},
{
    "lead-id": 12,
    "event-id": 3,
    "event-type": "payment-confirmed",
    "status": "converted",
    "timestamp": "2020-05-27T12:38:44.12Z"
}
```

Khi áp dụng lần lượt, các event này có thể được project thành đúng biểu diễn trạng thái như trong hệ thống ban đầu. Các event “khôi phục” có thể được test dễ dàng bằng cách project trạng thái và so sánh với dữ liệu gốc.

Tuy nhiên, cần ghi nhớ nhược điểm của cách này. Mục tiêu của event sourcing là có một lịch sử domain event của aggregate đáng tin cậy và strongly consistent. Khi dùng cách này, không thể khôi phục lịch sử đầy đủ của các chuyển trạng thái. Trong ví dụ trên, ta không biết nhân viên bán hàng đã liên hệ người này bao nhiêu lần, và do đó đã bỏ lỡ bao nhiêu event “contacted”.

### Mô hình hóa migration event

Cách thay thế là thừa nhận việc thiếu hiểu biết về các event quá khứ và mô hình hóa điều đó thành một event tường minh. Thay vì khôi phục các event có thể đã dẫn đến trạng thái hiện tại, hãy định nghĩa một migration event và dùng nó để khởi tạo event stream của các instance aggregate hiện có:

```json
{
    "lead-id": 12,
    "event-id": 0,
    "event-type": "migrated-from-legacy",
    "first-name": "Shauna",
    "last-name": "Mercia",
    "phone-number": "555-4753",
    "status": "converted",
    "last-contacted-on": "2020-05-27T12:02:12.51Z",
    "order-placed-on": "2020-05-27T12:02:12.51Z",
    "converted-on": "2020-05-27T12:38:44.12Z",
    "followup-on": null
}
```

Ưu điểm của cách này là nó làm cho việc thiếu dữ liệu quá khứ trở nên tường minh. Không ai, ở bất kỳ giai đoạn nào, có thể lầm tưởng rằng event stream ghi lại toàn bộ domain event đã xảy ra trong vòng đời của instance aggregate. Nhược điểm là dấu vết của hệ thống legacy sẽ còn mãi trong event store. Ví dụ, nếu bạn dùng pattern CQRS (và với event-sourced domain model thì gần như chắc chắn), các projection sẽ luôn phải tính đến migration event.

## Thay đổi tổ chức

Một loại thay đổi khác có thể ảnh hưởng đến thiết kế hệ thống là thay đổi trong chính tổ chức. Chương 4 đã xem xét các pattern tích hợp bounded context khác nhau: partnership, shared kernel, conformist, anticorruption layer, open-host service và separate ways. Thay đổi trong cơ cấu tổ chức có thể ảnh hưởng đến mức độ giao tiếp và hợp tác giữa các đội, và do đó đến cách các bounded context nên được tích hợp.

Một ví dụ đơn giản của thay đổi như vậy là các trung tâm phát triển ngày càng mở rộng, như trong Hình 11-2. Vì một bounded context chỉ có thể do một đội hiện thực, việc thêm đội phát triển mới có thể khiến các ranh giới bounded context rộng hiện có bị tách thành các ranh giới nhỏ hơn để mỗi đội làm việc trên bounded context riêng.

![Hình 11-2. Tách một bounded context rộng để phù hợp với các đội kỹ thuật ngày càng tăng](images/11-evolving-design-decisions/fig-02.png)

*Hình 11-2. Tách một bounded context rộng để phù hợp với các đội kỹ thuật ngày càng tăng*

Hơn nữa, các trung tâm phát triển của tổ chức thường nằm ở những vị trí địa lý khác nhau. Khi công việc trên các bounded context hiện có được chuyển sang địa điểm khác, sự hợp tác giữa các đội có thể bị ảnh hưởng tiêu cực. Do đó, các pattern tích hợp bounded context phải tiến hóa tương ứng, như mô tả trong các kịch bản sau.

### Từ partnership sang customer–supplier

Pattern partnership giả định có sự giao tiếp và hợp tác mạnh mẽ giữa các đội. Theo thời gian, điều đó có thể không còn đúng; chẳng hạn khi công việc trên một trong các bounded context được chuyển đến một trung tâm phát triển ở xa. Thay đổi như vậy sẽ ảnh hưởng tiêu cực đến giao tiếp giữa các đội, và có thể hợp lý khi rời bỏ pattern partnership để chuyển sang quan hệ customer–supplier.

### Từ customer–supplier sang separate ways

Đáng tiếc, việc các đội gặp vấn đề giao tiếp nghiêm trọng không hiếm. Vấn đề có thể do khoảng cách địa lý hoặc chính trị trong tổ chức. Những đội như vậy có thể ngày càng gặp nhiều vấn đề tích hợp theo thời gian. Đến một lúc nào đó, việc lặp lại chức năng có thể tiết kiệm chi phí hơn là cứ liên tục đuổi theo nhau.

## Domain knowledge

Như bạn còn nhớ, nguyên lý cốt lõi của domain-driven design là domain knowledge thiết yếu để thiết kế một hệ thống phần mềm thành công. Thu thập domain knowledge là một trong những khía cạnh khó nhất của kỹ thuật phần mềm, đặc biệt với core subdomain. Logic của core subdomain không chỉ phức tạp mà còn được dự kiến sẽ thay đổi thường xuyên. Hơn nữa, mô hình hóa là một quá trình liên tục. Mô hình phải được cải thiện khi tích lũy thêm kiến thức về business domain.

Nhiều khi, độ phức tạp của business domain là ngầm ẩn. Ban đầu, mọi thứ có vẻ đơn giản và dễ hiểu. Sự đơn giản ban đầu thường đánh lừa và nhanh chóng biến thành phức tạp. Khi thêm nhiều chức năng, ngày càng phát hiện nhiều edge case, invariant và quy tắc. Những hiểu biết đó thường gây xáo trộn, đòi hỏi xây lại mô hình từ đầu, kể cả ranh giới của bounded context, aggregate và các chi tiết hiện thực khác.

Từ góc độ thiết kế strategic, một heuristic hữu ích là thiết kế ranh giới bounded context theo mức độ domain knowledge. Cái giá của việc phân rã hệ thống thành các bounded context mà theo thời gian hóa ra sai có thể rất cao. Do đó, khi domain logic chưa rõ ràng và thay đổi thường xuyên, hợp lý là thiết kế bounded context với ranh giới rộng hơn. Sau đó, khi domain knowledge được khám phá dần và các thay đổi của business logic ổn định, những bounded context rộng đó có thể được phân rã thành các context có ranh giới hẹp hơn, hay *microservice*. Ta sẽ bàn chi tiết hơn về sự tương tác giữa bounded context và microservice ở Chương 14.

Khi phát hiện domain knowledge mới, nên tận dụng nó để tiến hóa thiết kế và làm thiết kế bền bỉ hơn. Đáng tiếc, thay đổi về domain knowledge không phải lúc nào cũng tích cực: domain knowledge có thể bị mất. Theo thời gian, tài liệu thường trở nên lỗi thời, những người làm thiết kế ban đầu rời công ty, và chức năng mới được thêm theo kiểu chắp vá cho đến một lúc codebase mang cái danh đáng ngờ là hệ thống legacy. Chủ động ngăn chặn sự thoái hóa domain knowledge như vậy là rất quan trọng. Một công cụ hiệu quả để khôi phục domain knowledge là workshop EventStorming, chủ đề của chương sau.

## Sự tăng trưởng

Tăng trưởng là dấu hiệu của một hệ thống khỏe mạnh. Khi chức năng mới liên tục được thêm vào, đó là dấu hiệu hệ thống thành công: nó đem lại giá trị cho người dùng và được mở rộng để đáp ứng thêm nhu cầu của người dùng và theo kịp các sản phẩm cạnh tranh. Nhưng tăng trưởng cũng có mặt tối. Khi dự án phần mềm lớn lên, codebase của nó có thể phình thành một big ball of mud:

*Big ball of mud là một khu rừng code có cấu trúc tùy tiện, lan tràn, cẩu thả, chằng chịt băng keo và dây buộc tạm, rối như mì spaghetti. Những hệ thống này có dấu hiệu không thể nhầm lẫn của sự tăng trưởng không kiểm soát và việc vá víu tạm bợ lặp đi lặp lại.*

—Brian Foote và Joseph Yoder[1]

Sự tăng trưởng không kiểm soát dẫn đến big ball of mud là kết quả của việc mở rộng chức năng hệ thống phần mềm mà không đánh giá lại các quyết định thiết kế. Tăng trưởng làm phình ranh giới của các thành phần, khiến chức năng của chúng ngày càng mở rộng. Điều then chốt là xem xét tác động của tăng trưởng lên các quyết định thiết kế, nhất là khi nhiều công cụ domain-driven design xoay quanh việc đặt ranh giới: các khối xây dựng nghiệp vụ (subdomain), mô hình (bounded context), tính immutable (value object) hay tính nhất quán (aggregate).

Nguyên tắc dẫn đường để đối phó với độ phức tạp do tăng trưởng là nhận diện và loại bỏ accidental complexity: độ phức tạp do các quyết định thiết kế lỗi thời gây ra. Essential complexity, tức độ phức tạp vốn có của business domain, nên được quản lý bằng các công cụ và thực hành domain-driven design.

Khi bàn về DDD ở các chương trước, ta đi theo quy trình: trước tiên phân tích business domain và các thành phần strategic của nó, thiết kế các mô hình liên quan của business domain, rồi thiết kế và hiện thực mô hình trong code. Hãy đi theo cùng kịch bản đó để đối phó với độ phức tạp do tăng trưởng.

### Subdomain

Như đã bàn ở Chương 1, ranh giới subdomain có thể khó xác định, và do đó, thay vì cố đạt ranh giới hoàn hảo, ta phải cố đạt ranh giới hữu ích. Nghĩa là subdomain phải cho phép ta nhận diện các thành phần có giá trị kinh doanh khác nhau và dùng công cụ phù hợp để thiết kế và hiện thực giải pháp. Khi business domain lớn lên, ranh giới subdomain có thể càng mờ hơn, khiến khó nhận ra trường hợp một subdomain trải trên nhiều subdomain mịn hơn. Vì vậy, cần xem lại các subdomain đã xác định và đi theo heuristic về coherent use case (các tập use case cùng làm việc trên một tập dữ liệu) để tìm chỗ tách subdomain (xem Hình 11-3).

![Hình 11-3. Tối ưu ranh giới subdomain để thích ứng với tăng trưởng](images/11-evolving-design-decisions/fig-03.png)

*Hình 11-3. Tối ưu ranh giới subdomain để thích ứng với tăng trưởng*

Nếu bạn nhận diện được các subdomain mịn hơn thuộc các loại khác nhau, đây là hiểu biết quan trọng cho phép bạn quản lý essential complexity của business domain. Thông tin về các subdomain và loại của chúng càng chính xác, bạn càng chọn giải pháp kỹ thuật cho từng subdomain hiệu quả hơn.

Nhận diện các subdomain bên trong có thể được tách ra và làm tường minh đặc biệt quan trọng với core subdomain. Ta nên luôn nhắm đến việc chưng cất core subdomain khỏi mọi thứ khác nhiều nhất có thể, để đầu tư công sức vào chỗ quan trọng nhất xét theo chiến lược kinh doanh.

### Bounded context

Ở Chương 3, bạn đã học rằng pattern bounded context cho phép ta dùng các mô hình khác nhau của business domain. Thay vì xây một mô hình “việc gì cũng biết, chẳng việc gì giỏi”, ta có thể xây nhiều mô hình, mỗi mô hình tập trung giải quyết một vấn đề cụ thể.

Khi dự án tiến hóa và lớn lên, việc các bounded context mất trọng tâm và tích tụ logic liên quan đến các vấn đề khác nhau không phải hiếm. Đó là accidental complexity. Cũng như với subdomain, việc thỉnh thoảng xem lại ranh giới của bounded context là rất quan trọng. Luôn tìm cơ hội đơn giản hóa mô hình bằng cách tách ra các bounded context tập trung cao độ vào giải quyết vấn đề cụ thể.

Tăng trưởng cũng có thể làm lộ rõ các vấn đề thiết kế ngầm ẩn sẵn có. Ví dụ, bạn có thể nhận thấy một số bounded context ngày càng “lắm lời” theo thời gian, không thể hoàn thành thao tác nào mà không gọi bounded context khác. Đó có thể là tín hiệu mạnh của một mô hình kém hiệu quả và cần được giải quyết bằng cách thiết kế lại ranh giới bounded context để tăng tính tự chủ của chúng.

### Aggregate

Khi bàn về pattern domain model ở Chương 6, ta đã dùng nguyên tắc dẫn đường sau để thiết kế ranh giới aggregate:

*Quy tắc kinh nghiệm là giữ aggregate nhỏ nhất có thể và chỉ đưa vào những object mà business domain yêu cầu phải ở trạng thái strongly consistent.*

Khi yêu cầu nghiệp vụ của hệ thống tăng lên, có thể “tiện” khi phân phối chức năng mới vào các aggregate hiện có mà không xem lại nguyên tắc giữ aggregate nhỏ. Nếu một aggregate phình ra chứa dữ liệu mà không phải toàn bộ business logic của nó cần strongly consistent, thì một lần nữa, đó là accidental complexity phải loại bỏ.

Tách chức năng nghiệp vụ vào một aggregate riêng không chỉ đơn giản hóa aggregate ban đầu mà còn có thể đơn giản hóa bounded context chứa nó. Thường việc refactor như vậy phát hiện thêm một mô hình ẩn mà một khi được làm tường minh, nên được tách sang một bounded context khác.

## Kết luận

Như Heraclitus nói câu nổi tiếng, điều duy nhất bất biến trong đời là sự thay đổi. Doanh nghiệp cũng không ngoại lệ. Để giữ sức cạnh tranh, các công ty không ngừng cố tiến hóa và tái tạo chính mình. Những thay đổi đó nên được coi là thành phần hạng nhất của quá trình thiết kế.

Khi business domain tiến hóa, phải nhận diện các thay đổi của subdomain và hành động theo trong thiết kế hệ thống. Hãy đảm bảo các quyết định thiết kế trước đây của bạn phù hợp với trạng thái hiện tại của business domain và các subdomain. Khi cần, hãy tiến hóa thiết kế để khớp tốt hơn với chiến lược và nhu cầu kinh doanh hiện tại.

Cũng cần nhận ra rằng thay đổi trong cơ cấu tổ chức có thể ảnh hưởng đến giao tiếp và hợp tác giữa các đội và đến cách các bounded context của họ được tích hợp. Tìm hiểu business domain là quá trình liên tục. Khi khám phá thêm domain knowledge theo thời gian, phải tận dụng nó để tiến hóa các quyết định thiết kế strategic và tactical.

Cuối cùng, tăng trưởng phần mềm là loại thay đổi mong muốn, nhưng khi không được quản lý đúng, nó có thể gây tác động tai hại lên thiết kế và kiến trúc hệ thống. Do đó:

- Khi chức năng của một subdomain được mở rộng, hãy cố nhận diện thêm các ranh giới subdomain mịn hơn để có thể đưa ra quyết định thiết kế tốt hơn.
- Đừng để bounded context trở thành thứ “việc gì cũng biết”. Đảm bảo các mô hình được bounded context bao chứa tập trung vào giải quyết vấn đề cụ thể.
- Đảm bảo ranh giới aggregate nhỏ nhất có thể. Dùng heuristic về dữ liệu strongly consistent để phát hiện khả năng tách business logic vào các aggregate mới.

Lời khuyên cuối cùng của tôi về chủ đề này là liên tục kiểm tra các ranh giới để tìm dấu hiệu của độ phức tạp do tăng trưởng. Hãy hành động để loại bỏ accidental complexity, và dùng công cụ domain-driven design để quản lý essential complexity của business domain.

## Bài tập

1. Loại thay đổi nào trong tích hợp bounded context thường do tổ chức tăng trưởng gây ra?
  - a. Partnership sang customer–supplier (conformist, anticorruption layer hoặc open-host service)
  - b. Anticorruption layer sang open-host service
  - c. Conformist sang shared kernel
  - d. Open-host service sang shared kernel
2. Giả sử việc tích hợp bounded context chuyển từ quan hệ conformist sang separate ways. Dựa trên thay đổi này, bạn suy ra được thông tin gì? Chọn tất cả đáp án đúng.
  - a. Các đội phát triển gặp khó khăn trong hợp tác.
  - b. Chức năng bị lặp là supporting hoặc generic subdomain.
  - c. Chức năng bị lặp là core subdomain.
3. Những dấu hiệu nào cho thấy một supporting subdomain nên trở thành core subdomain? Chọn tất cả đáp án đúng.
  - a. Việc tiến hóa mô hình hiện có và hiện thực yêu cầu mới trở nên dễ hơn.
  - b. Việc tiến hóa mô hình hiện có trở nên đau đớn.
  - c. Subdomain thay đổi với tần suất cao hơn.
4. Thay đổi nào là kết quả của việc phát hiện một cơ hội kinh doanh mới? Chọn tất cả đáp án đúng.
  - a. Supporting subdomain biến thành core subdomain.
  - b. Supporting subdomain biến thành generic subdomain.
  - c. Generic subdomain biến thành core subdomain.
  - d. Generic subdomain biến thành supporting subdomain.
5. Thay đổi nào trong chiến lược kinh doanh có thể biến một generic subdomain của WolfDesk (công ty hư cấu được mô tả trong Lời nói đầu) thành core subdomain?
  - a. Chuyển sang dùng managed service để phát hiện các hành vi gian lận, thay vì dùng giải pháp tự phát triển.
  - b. Khi đạt đến một mức tăng trưởng nhất định, WolfDesk có thể theo bước Amazon và tự hiện thực compute platform để tối ưu hơn khả năng scale elastic và tối ưu chi phí hạ tầng.
  - c. Thuê agent hỗ trợ outsource.

**Chú thích**

[1] Brian Foote and Joseph Yoder. Big Ball of Mud. Fourth Conference on Patterns Languages of Programs (PLoP ’97/EuroPLoP ’97), Monticello, Illinois, September 1997.
