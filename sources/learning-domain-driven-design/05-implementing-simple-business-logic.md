# Chương 5. Hiện thực Business Logic đơn giản

Business logic là phần quan trọng nhất của phần mềm. Nó là lý do ngay từ đầu phần mềm được xây dựng. Giao diện người dùng của hệ thống có thể hấp dẫn, database của nó có thể nhanh như chớp và scale tốt. Nhưng nếu phần mềm không hữu ích cho nghiệp vụ, nó chẳng là gì ngoài một bản demo công nghệ đắt tiền.

Như ta đã thấy ở Chương 2, không phải mọi business subdomain đều như nhau. Các subdomain khác nhau có mức độ quan trọng chiến lược và độ phức tạp khác nhau. Chương này bắt đầu cuộc khám phá các cách khác nhau để mô hình hóa và hiện thực code business logic. Chúng ta sẽ bắt đầu với hai pattern phù hợp cho business logic khá đơn giản: transaction script và active record.

## Transaction Script

*Tổ chức business logic theo các thủ tục (procedure), trong đó mỗi thủ tục xử lý một request từ tầng presentation.*

—Martin Fowler[1]

Public interface của một hệ thống có thể được xem là một tập các business transaction mà consumer có thể thực thi, như Hình 5-1. Các transaction này có thể truy xuất thông tin do hệ thống quản lý, sửa đổi thông tin đó, hoặc cả hai. Pattern này tổ chức business logic của hệ thống dựa trên các thủ tục, trong đó mỗi thủ tục hiện thực một thao tác được consumer của hệ thống thực thi qua public interface. Trên thực tế, các thao tác công khai của hệ thống được dùng làm ranh giới đóng gói (encapsulation boundary).

![Hình 5-1. Giao diện của transaction script](images/05-implementing-simple-business-logic/fig-01.png)

*Hình 5-1. Giao diện của transaction script*

### Cách hiện thực

Mỗi thủ tục được hiện thực như một script thủ tục đơn giản, trực tiếp. Nó có thể dùng một lớp trừu tượng mỏng để tích hợp với cơ chế lưu trữ, nhưng cũng được tự do truy cập trực tiếp vào database.

Yêu cầu duy nhất mà các thủ tục phải đáp ứng là hành vi mang tính transaction. *Mỗi thao tác phải hoặc thành công hoặc thất bại, nhưng không bao giờ được dẫn đến một trạng thái không hợp lệ*. Ngay cả khi việc thực thi một transaction script thất bại đúng vào lúc bất tiện nhất, hệ thống vẫn phải nhất quán, bằng cách rollback mọi thay đổi đã thực hiện cho đến lúc lỗi, hoặc bằng cách thực hiện các hành động bù trừ (compensating action). Hành vi transaction được phản ánh ngay trong tên pattern: transaction script.

Đây là ví dụ về một transaction script chuyển đổi các lô file JSON thành file XML:

```csharp
DB.StartTransaction();

var job = DB.LoadNextJob();
var json = LoadFile(job.Source);
var xml = ConvertJsonToXml(json);
WriteFile(job.Destination, xml.ToString();
DB.MarkJobAsCompleted(job);

DB.Commit()
```

### Không dễ đến thế đâu!

Khi tôi giới thiệu pattern transaction script trong các lớp domain-driven design, học viên thường nhướng mày, có người còn hỏi: “Cái này có đáng để mất thời gian không? Chẳng phải chúng ta đến đây để học các pattern và kỹ thuật nâng cao hơn sao?”

Vấn đề là pattern transaction script là *nền tảng* cho các pattern hiện thực business logic nâng cao hơn mà bạn sẽ học trong những chương sắp tới. Hơn nữa, dù trông có vẻ đơn giản, nó lại là pattern dễ làm sai nhất. Một phần đáng kể các sự cố production mà tôi từng giúp debug và sửa, theo cách này hay cách khác, rốt cuộc thường quy về việc hiện thực sai hành vi transaction của business logic trong hệ thống.

Hãy xem ba ví dụ phổ biến, có thật về việc dữ liệu bị hỏng do không hiện thực đúng một transaction script.

#### Thiếu hành vi transaction

Một ví dụ tầm thường về việc không hiện thực hành vi transaction là phát nhiều lệnh cập nhật mà không có một transaction bao trùm. Xét method sau, nó cập nhật một bản ghi trong bảng Users và chèn một bản ghi vào bảng VisitsLog:

```csharp
01  public class LogVisit
02  {
03      ...
04
05      public void Execute(Guid userId, DataTime visitedOn)
06      {
07          _db.Execute("UPDATE Users SET last_visit=@p1 WHERE user_id=@p2",
08              visitedOn, userId);
09          _db.Execute(@"INSERT INTO VisitsLog(user_id, visit_date)
10                       VALUES(@p1, @p2)", userId, visitedOn);
11      }
12  }
```

Nếu có bất kỳ sự cố nào xảy ra sau khi bản ghi trong bảng Users đã được cập nhật (dòng 7) nhưng trước khi việc thêm bản ghi log ở dòng 9 thành công, hệ thống sẽ rơi vào trạng thái không nhất quán. Bảng Users đã được cập nhật nhưng không có bản ghi tương ứng nào được ghi vào bảng VisitsLog. Sự cố có thể do bất cứ thứ gì, từ mạng gián đoạn đến database timeout hay deadlock, hoặc thậm chí server đang chạy tiến trình bị sập.

Có thể sửa bằng cách đưa vào một transaction đúng đắn bao trùm cả hai thay đổi dữ liệu:

```csharp
public class LogVisit
{
    ...

    public void Execute(Guid userId, DataTime visitedOn)
    {
        try
        {
            _db.StartTransaction();
            _db.Execute(@"UPDATE Users SET last_visit=@p1
                       WHERE user_id=@p2",
                       visitedOn, userId);

            _db.Execute(@"INSERT INTO VisitsLog(user_id, visit_date)
                       VALUES(@p1, @p2)",
                       userId, visitedOn);

            _db.Commit();
        } catch {
            _db.Rollback();
            throw;
        }
    }
}
```

Cách sửa dễ hiện thực nhờ relational database hỗ trợ sẵn transaction trải trên nhiều bản ghi. Mọi thứ phức tạp hơn khi bạn phải phát nhiều lệnh cập nhật trong một database không hỗ trợ multirecord transaction, hoặc khi bạn làm việc với nhiều cơ chế lưu trữ không thể gộp vào một distributed transaction. Hãy xem ví dụ cho trường hợp sau.

#### Distributed transaction

Trong các hệ thống phân tán hiện đại, một thực hành phổ biến là thay đổi dữ liệu trong database rồi thông báo cho các thành phần khác của hệ thống về thay đổi đó bằng cách publish message vào một message bus. Giả sử trong ví dụ trên, thay vì ghi lượt truy cập vào bảng, ta phải publish nó vào message bus:

```csharp
01  public class LogVisit
02  {
03      ...
04
05      public void Execute(Guid userId, DataTime visitedOn)
06      {
07          _db.Execute("UPDATE Users SET last_visit=@p1 WHERE user_id=@p2",
08                     visitedOn,userId);
09          _messageBus.Publish("VISITS_TOPIC",
10                             new { UserId = userId, VisitDate = visitedOn });
11      }
12  }
```

Như ở ví dụ trước, mọi lỗi xảy ra sau dòng 7 nhưng trước khi dòng 9 thành công đều làm hỏng trạng thái hệ thống. Bảng Users được cập nhật nhưng các thành phần khác không được thông báo vì việc publish vào message bus đã thất bại.

Đáng tiếc là sửa lỗi này không dễ như ở ví dụ trước. Distributed transaction trải trên nhiều cơ chế lưu trữ thì phức tạp, khó scale, dễ sai, và vì thế thường được tránh. Ở Chương 8, bạn sẽ học cách dùng architectural pattern CQRS để đổ dữ liệu vào nhiều cơ chế lưu trữ. Ngoài ra, Chương 9 sẽ giới thiệu outbox pattern, cho phép publish message một cách tin cậy sau khi đã commit thay đổi vào một database khác.

Hãy xem một ví dụ rắc rối hơn về việc hiện thực hành vi transaction không đúng.

#### Distributed transaction ngầm

Xét method trông đơn giản đến đánh lừa sau:

```csharp
public class LogVisit
{
    ...

    public void Execute(Guid userId)
    {
        _db.Execute("UPDATE Users SET visits=visits+1 WHERE user_id=@p1",
                    userId);
    }
}
```

Thay vì theo dõi ngày truy cập cuối như các ví dụ trước, method này duy trì một bộ đếm lượt truy cập cho mỗi người dùng. Gọi method sẽ tăng giá trị bộ đếm tương ứng thêm 1. Toàn bộ việc method làm là cập nhật một giá trị, trong một bảng, nằm trong một database. Thế nhưng đây vẫn là một distributed transaction có khả năng dẫn đến trạng thái không nhất quán.

Ví dụ này cấu thành một distributed transaction vì nó truyền thông tin tới cả database lẫn tiến trình bên ngoài đã gọi method, như Hình 5-2.

![Hình 5-2. Thao tác LogVisit cập nhật dữ liệu và thông báo cho bên gọi về sự thành công hay thất bại của thao tác](images/05-implementing-simple-business-logic/fig-02.png)

*Hình 5-2. Thao tác `LogVisit` cập nhật dữ liệu và thông báo cho bên gọi về sự thành công hay thất bại của thao tác*

Mặc dù method `execute` có kiểu `void`, tức không trả về dữ liệu nào, nó vẫn truyền đạt thao tác đã thành công hay thất bại: nếu thất bại, bên gọi sẽ nhận exception. Sẽ ra sao nếu method thành công, nhưng việc truyền kết quả về cho bên gọi thất bại? Ví dụ:

- Nếu `LogVisit` là một phần của REST service và mạng bị gián đoạn; hoặc
- Nếu cả `LogVisit` và bên gọi chạy trong cùng một tiến trình, nhưng tiến trình chết trước khi bên gọi kịp ghi nhận việc thực thi thành công của hành động `LogVisit`?

Trong cả hai trường hợp, consumer sẽ cho là thất bại và thử gọi lại `LogVisit`. Thực thi lại logic `LogVisit` sẽ khiến giá trị bộ đếm bị tăng sai. Tổng cộng, nó sẽ tăng 2 thay vì 1. Như hai ví dụ trước, code không hiện thực đúng pattern transaction script, và vô tình làm hỏng trạng thái hệ thống.

Như ở ví dụ trước, không có cách sửa đơn giản cho vấn đề này. Tất cả phụ thuộc vào business domain và nhu cầu của nó. Trong ví dụ cụ thể này, một cách bảo đảm hành vi transaction là làm cho thao tác *idempotent*: tức là cho cùng một kết quả dù thao tác được lặp lại nhiều lần.

Ví dụ, ta có thể yêu cầu consumer truyền vào giá trị của bộ đếm. Để cung cấp giá trị bộ đếm, bên gọi sẽ phải đọc giá trị hiện tại trước, tăng nó cục bộ, rồi truyền giá trị đã cập nhật làm tham số. Dù thao tác được thực thi nhiều lần, kết quả cuối cùng cũng không đổi:

```csharp
public class LogVisit
{
    ...

    public void Execute(Guid userId, long visits)
    {
        _db.Execute("UPDATE Users SET visits = @p1 WHERE user_id=@p2",
                   visits, userId);
    }
}
```

Một cách khác để giải quyết vấn đề như vậy là dùng optimistic concurrency control: trước khi gọi thao tác `LogVisit`, bên gọi đã đọc giá trị hiện tại của bộ đếm và truyền nó vào `LogVisit` làm tham số. `LogVisit` chỉ cập nhật bộ đếm nếu giá trị đó bằng giá trị bên gọi đã đọc ban đầu:

```csharp
public class LogVisit
{
...

    public void Execute(Guid userId, long expectedVisits)
      {
        _db.Execute(@"UPDATE Users SET visits=visits+1
                      WHERE user_id=@p1 and visits = @p2",
                      userId, visits);
    }
}
```

Các lần thực thi `LogVisit` tiếp theo với cùng tham số đầu vào sẽ không thay đổi dữ liệu, vì điều kiện `WHERE...visits = @p2` không được thỏa.

### Khi nào dùng Transaction Script

Pattern transaction script thích nghi tốt với các problem domain đơn giản nhất, nơi business logic giống các thao tác thủ tục đơn giản. Ví dụ, trong các thao tác extract-transform-load (ETL), mỗi thao tác trích xuất dữ liệu từ một nguồn, áp logic biến đổi để chuyển sang dạng khác, rồi nạp kết quả vào kho đích. Quy trình này được thể hiện trong Hình 5-3.

![Hình 5-3. Luồng dữ liệu extract-transform-load](images/05-implementing-simple-business-logic/fig-03.png)

*Hình 5-3. Luồng dữ liệu extract-transform-load*

Pattern transaction script phù hợp một cách tự nhiên với supporting subdomain, nơi theo định nghĩa business logic là đơn giản. Nó cũng có thể được dùng làm adapter để tích hợp với các hệ thống bên ngoài, ví dụ generic subdomain, hoặc làm một phần của anticorruption layer (bàn thêm ở Chương 9).

Ưu điểm chính của pattern transaction script là sự đơn giản. Nó đưa vào ít trừu tượng nhất và giảm thiểu overhead cả về hiệu năng lúc chạy lẫn việc hiểu business logic. Dù vậy, sự đơn giản này cũng là nhược điểm của pattern. Business logic càng phức tạp thì càng dễ bị lặp business logic giữa các transaction, và hệ quả là dẫn đến hành vi không nhất quán khi code bị lặp mất đồng bộ. Vì thế, tuyệt đối không nên dùng transaction script cho core subdomain, vì pattern này không kham nổi độ phức tạp cao của business logic trong core subdomain.

Chính sự đơn giản này khiến transaction script mang tiếng mơ hồ. Đôi khi pattern này thậm chí bị coi là antipattern. Suy cho cùng, nếu business logic phức tạp được hiện thực dưới dạng transaction script, sớm muộn gì nó cũng biến thành một big ball of mud (mớ bùn khổng lồ) không thể bảo trì. Tuy nhiên, cần lưu ý rằng dù đơn giản, pattern transaction script hiện diện khắp nơi trong phát triển phần mềm. Mọi pattern hiện thực business logic mà chúng ta bàn trong chương này và các chương sau, theo cách này hay cách khác, đều dựa trên pattern transaction script.

## Active Record

*Một object bọc một dòng trong bảng hoặc view của database, đóng gói việc truy cập database, và thêm domain logic trên dữ liệu đó.*

—Martin Fowler[2]

Giống pattern transaction script, active record hỗ trợ các trường hợp business logic đơn giản. Tuy nhiên, ở đây business logic có thể thao tác trên các cấu trúc dữ liệu phức tạp hơn. Ví dụ, thay vì các bản ghi phẳng, ta có thể có các cây object và hệ phân cấp phức tạp hơn, như Hình 5-4.

![Hình 5-4. Một mô hình dữ liệu phức tạp hơn với các quan hệ một-nhiều và nhiều-nhiều](images/05-implementing-simple-business-logic/fig-04.png)

*Hình 5-4. Một mô hình dữ liệu phức tạp hơn với các quan hệ một-nhiều và nhiều-nhiều*

Thao tác trên những cấu trúc dữ liệu như vậy bằng một transaction script đơn giản sẽ dẫn đến rất nhiều code lặp. Việc ánh xạ dữ liệu sang biểu diễn trong bộ nhớ sẽ bị lặp ở khắp nơi.

### Cách hiện thực

Do đó, pattern này dùng các object chuyên dụng, gọi là active record, để biểu diễn các cấu trúc dữ liệu phức tạp. Ngoài cấu trúc dữ liệu, các object này còn hiện thực các method truy cập dữ liệu để tạo, đọc, cập nhật và xóa bản ghi, tức các thao tác CRUD. Kết quả là các object active record bị gắn chặt (couple) với một object-relational mapping (ORM) hoặc một framework truy cập dữ liệu nào đó. Tên pattern bắt nguồn từ việc mỗi cấu trúc dữ liệu là “active” (chủ động); nghĩa là nó hiện thực logic truy cập dữ liệu.

Như ở pattern trước, business logic của hệ thống được tổ chức trong một transaction script. Khác biệt giữa hai pattern là trong trường hợp này, thay vì truy cập trực tiếp database, transaction script thao tác trên các object active record. Khi chạy xong, thao tác phải hoặc hoàn tất hoặc thất bại như một transaction nguyên tử:

```csharp
public class CreateUser
{
    ...

    public void Execute(userDetails)
    {
        try
        {
            _db.StartTransaction();

            var user = new User();
            user.Name = userDetails.Name;
            user.Email = userDetails.Email;
            user.Save();

            _db.Commit();
        } catch {
            _db.Rollback();
            throw;
        }
    }
}
```

Mục tiêu của pattern là đóng gói sự phức tạp của việc ánh xạ object trong bộ nhớ sang schema của database. Ngoài việc chịu trách nhiệm về persistence, các object active record có thể chứa business logic; ví dụ, kiểm tra tính hợp lệ của giá trị mới gán cho các field, hoặc thậm chí hiện thực các thủ tục nghiệp vụ thao tác trên dữ liệu của object. Dù vậy, đặc điểm phân biệt của object active record là sự tách rời giữa cấu trúc dữ liệu và hành vi (business logic). Thường thì các field của active record có public getter và setter, cho phép các thủ tục bên ngoài sửa trạng thái của nó.

### Khi nào dùng Active Record

Vì active record về bản chất là một transaction script tối ưu việc truy cập database, pattern này chỉ có thể hỗ trợ business logic tương đối đơn giản, chẳng hạn các thao tác CRUD mà cùng lắm là kiểm tra đầu vào của người dùng.

Theo đó, cũng như pattern transaction script, pattern active record phù hợp với supporting subdomain, việc tích hợp giải pháp bên ngoài cho generic subdomain, hoặc các tác vụ biến đổi mô hình. Khác biệt giữa hai pattern là active record xử lý độ phức tạp của việc ánh xạ các cấu trúc dữ liệu phức tạp sang schema của database.

Pattern active record còn được biết đến là *anemic domain model antipattern*; nói cách khác, một domain model được thiết kế không đúng. Tôi muốn tránh sắc thái tiêu cực của các từ *anemic* (thiếu máu) và *antipattern*. Pattern này là một công cụ. Như mọi công cụ, nó giải được vấn đề, nhưng cũng có thể gây hại nhiều hơn lợi khi dùng sai ngữ cảnh. Chẳng có gì sai khi dùng active record lúc business logic đơn giản. Hơn nữa, dùng một pattern cầu kỳ hơn để hiện thực business logic đơn giản cũng gây hại do đưa vào accidental complexity. Ở chương sau, bạn sẽ học domain model là gì và nó khác pattern active record ra sao.

> **Lưu ý**
>
> Điều quan trọng cần nhấn mạnh là trong ngữ cảnh này, *active record* chỉ design pattern, không phải framework Active Record. Tên pattern được Martin Fowler đặt ra trong *Patterns of Enterprise Application Architecture*. Framework ra đời sau, là một cách để hiện thực pattern. Trong ngữ cảnh của chúng ta, ta đang nói về design pattern và các khái niệm đằng sau nó, không phải một bản hiện thực cụ thể.

## Hãy thực dụng

Mặc dù dữ liệu nghiệp vụ quan trọng và code ta thiết kế, xây dựng nên bảo vệ tính toàn vẹn của nó, vẫn có những trường hợp cách tiếp cận thực dụng được ưa chuộng hơn.

Đặc biệt ở quy mô lớn, có những trường hợp các bảo đảm về tính nhất quán dữ liệu có thể được nới lỏng. Hãy kiểm tra xem việc hỏng trạng thái của một bản ghi trong 1 triệu có thực sự là chuyện chí mạng đối với nghiệp vụ không, và liệu nó có ảnh hưởng xấu đến hiệu quả và lợi nhuận của doanh nghiệp không. Ví dụ, giả sử bạn đang xây một hệ thống nhận hàng tỷ event mỗi ngày từ các thiết bị IoT. Việc 0,001% số event bị trùng hoặc mất có phải chuyện lớn không?

Như thường lệ, không có quy luật phổ quát nào. Tất cả phụ thuộc vào business domain bạn đang làm. Được phép “đi tắt” ở chỗ có thể; chỉ cần bảo đảm bạn đã đánh giá rủi ro và hệ quả đối với nghiệp vụ.

## Kết luận

Trong chương này, chúng ta đã tìm hiểu hai pattern để hiện thực business logic:

- **Transaction script**: Pattern này tổ chức các thao tác của hệ thống thành các script thủ tục đơn giản, trực tiếp. Các thủ tục bảo đảm mỗi thao tác mang tính transaction: hoặc thành công hoặc thất bại. Pattern transaction script phù hợp với supporting subdomain, có business logic giống các thao tác đơn giản kiểu ETL.
- **Active record**: Khi business logic đơn giản nhưng thao tác trên các cấu trúc dữ liệu phức tạp, bạn có thể hiện thực các cấu trúc đó dưới dạng active record. Một object active record là một cấu trúc dữ liệu cung cấp các method truy cập dữ liệu CRUD đơn giản.

Hai pattern bàn trong chương này hướng đến các trường hợp business logic khá đơn giản. Ở chương tiếp theo, chúng ta sẽ chuyển sang business logic phức tạp hơn và bàn cách xử lý độ phức tạp bằng pattern domain model.

## Bài tập

1. Nên dùng pattern nào đã bàn để hiện thực business logic của core subdomain?
  - a. Transaction script
  - b. Active record
  - c. Cả transaction script lẫn active record đều không thể dùng để hiện thực core subdomain.
  - d. Cả transaction script lẫn active record đều có thể dùng để hiện thực core subdomain.
2. Nên dùng pattern nào đã bàn để hiện thực business logic của supporting subdomain?
  - a. Transaction script.
  - b. Active record.
  - c. Cả transaction script lẫn active record đều không thể dùng để hiện thực core subdomain.
  - d. Cả transaction script lẫn active record đều có thể dùng để hiện thực supporting subdomain.
3. Xét đoạn code sau:

```csharp
01. public void CreateTicket(TicketData data)
02. {
03.     var agent = FindLeastBusyAgent();
04.
05.     agent.ActiveTickets = agent.ActiveTickets + 1;
06.     agent.Save();
07.
08.     var ticket = new Ticket();
09.     ticket.Id = Guid.New();
10.     ticket.Data = data;
11.     ticket.AssignedAgent = agent;
12.     ticket.Save();
13.
14.     _alerts.Send(agent, "You have a new ticket!");
15. }
```

Giả sử không có cơ chế transaction mức cao nào, bạn phát hiện được những vấn đề nhất quán dữ liệu tiềm tàng nào ở đây? Chọn tất cả đáp án đúng.

- a. Khi nhận ticket mới, bộ đếm ticket đang xử lý của agent được gán có thể tăng nhiều hơn 1.
- b. Bộ đếm ticket đang xử lý của agent có thể tăng 1 nhưng agent không được gán ticket mới nào.
- c. Agent có thể nhận ticket mới nhưng không được thông báo.
- d. Tất cả các vấn đề trên đều có thể xảy ra.

4. Xét đoạn code sau:

```csharp
01. public void CreateTicket(TicketData data)
02. {
03.     var agent = FindLeastBusyAgent();
04.
05.     agent.ActiveTickets = agent.ActiveTickets + 1;
06.     agent.Save();
07.
08.     var ticket = new Ticket();
09.     ticket.Id = Guid.New();
10.     ticket.Data = data;
11.     ticket.AssignedAgent = agent;
12.     ticket.Save();
13.
14.     _alerts.Send(agent, "You have a new ticket!");
15. }
```

Còn ít nhất một edge case nào nữa có thể làm hỏng trạng thái hệ thống không?

- a. Không
- b. Có

**Chú thích**

[1] Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Boston: Addison-Wesley.

[2] Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Boston: Addison-Wesley.
