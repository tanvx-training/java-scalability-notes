# Chương 8. Architectural Pattern

Các tactical pattern bàn đến nay trong sách đã xác định những cách khác nhau để mô hình hóa và hiện thực business logic. Trong chương này, ta sẽ khảo sát các quyết định thiết kế tactical trong bối cảnh rộng hơn: những cách khác nhau để điều phối tương tác và phụ thuộc giữa các thành phần của hệ thống.

## Business logic và architectural pattern

Business logic là phần quan trọng nhất của phần mềm; tuy nhiên, nó không phải phần duy nhất của một hệ thống phần mềm. Để hiện thực các yêu cầu chức năng và phi chức năng, codebase phải đảm nhận thêm nhiều trách nhiệm. Nó phải tương tác với người dùng để thu nhận đầu vào và cung cấp đầu ra, và phải dùng nhiều cơ chế lưu trữ khác nhau để lưu trạng thái, tích hợp với các hệ thống bên ngoài và nhà cung cấp thông tin.

Sự đa dạng của các mối quan tâm mà codebase phải lo khiến business logic dễ bị phân tán giữa các thành phần: nghĩa là một phần logic được hiện thực trong giao diện người dùng hoặc database, hoặc bị lặp ở nhiều thành phần. Thiếu tổ chức chặt chẽ trong các mối quan tâm hiện thực khiến codebase khó thay đổi. Khi business logic phải thay đổi, có thể không rõ những phần nào của codebase bị thay đổi đó ảnh hưởng. Thay đổi có thể gây ra tác động bất ngờ lên những phần tưởng chừng không liên quan của hệ thống. Ngược lại, cũng dễ bỏ sót code cần sửa. Tất cả những vấn đề này làm chi phí bảo trì codebase tăng vọt.

Architectural pattern đưa ra các nguyên tắc tổ chức cho những khía cạnh khác nhau của codebase và vạch ra ranh giới rõ ràng giữa chúng: business logic được nối với đầu vào, đầu ra và các thành phần hạ tầng khác của hệ thống ra sao. Điều này ảnh hưởng đến cách các thành phần tương tác: chúng chia sẻ kiến thức gì và tham chiếu lẫn nhau thế nào.

Chọn cách tổ chức codebase phù hợp, hay đúng architectural pattern, là điều then chốt để hỗ trợ hiện thực business logic trong ngắn hạn và giảm nhẹ việc bảo trì trong dài hạn. Hãy khảo sát ba application architecture pattern phổ biến và use case của chúng: layered architecture, ports & adapters và CQRS.

## Layered architecture

Layered architecture (kiến trúc phân tầng) là một trong những architectural pattern phổ biến nhất. Nó tổ chức codebase thành các layer nằm ngang, mỗi layer giải quyết một trong các mối quan tâm kỹ thuật sau: tương tác với consumer, hiện thực business logic và lưu trữ dữ liệu. Bạn có thể thấy điều này trong Hình 8-1.

![Hình 8-1. Layered architecture](images/08-architectural-patterns/fig-01.png)

*Hình 8-1. Layered architecture*

Ở dạng cổ điển, layered architecture gồm ba layer: presentation layer (PL), business logic layer (BLL) và data access layer (DAL).

### Presentation layer

Presentation layer, thể hiện trong Hình 8-2, hiện thực giao diện người dùng của chương trình để tương tác với consumer. Ở dạng nguyên bản của pattern, layer này chỉ một giao diện đồ họa, chẳng hạn giao diện web hoặc ứng dụng desktop.

Tuy nhiên, trong các hệ thống hiện đại, presentation layer có phạm vi rộng hơn: tức là mọi phương tiện kích hoạt hành vi của chương trình, cả đồng bộ lẫn bất đồng bộ. Ví dụ:

- Giao diện người dùng đồ họa (GUI)
- Giao diện dòng lệnh (CLI)
- API để tích hợp bằng lập trình với hệ thống khác
- Đăng ký nhận event trong message broker
- Message topic để publish các event gửi ra ngoài

Tất cả đều là phương tiện để hệ thống nhận request từ môi trường bên ngoài và truyền đạt đầu ra. Nói chặt chẽ, presentation layer là public interface của chương trình.

![Hình 8-2. Presentation layer](images/08-architectural-patterns/fig-02.png)

*Hình 8-2. Presentation layer*

### Business logic layer

Đúng như tên gọi, layer này chịu trách nhiệm hiện thực và đóng gói business logic của chương trình. Đây là nơi các quyết định nghiệp vụ được hiện thực. Như Eric Evans nói,[1] layer này là trái tim của phần mềm.

Layer này là nơi hiện thực các pattern business logic mô tả ở Chương 5–7, ví dụ active record hoặc domain model (xem Hình 8-3).

![Hình 8-3. Business logic layer](images/08-architectural-patterns/fig-03.png)

*Hình 8-3. Business logic layer*

### Data access layer

Data access layer cung cấp quyền truy cập tới các cơ chế lưu trữ. Ở dạng nguyên bản của pattern, đây là database của hệ thống. Tuy nhiên, cũng như presentation layer, trách nhiệm của layer này rộng hơn trong các hệ thống hiện đại.

Thứ nhất, từ khi cuộc cách mạng NoSQL nổ ra, việc một hệ thống làm việc với nhiều database là chuyện thường. Ví dụ, một document store làm operational database, một search index cho truy vấn động, và một in-memory database cho các thao tác tối ưu hiệu năng.

Thứ hai, database truyền thống không phải phương tiện duy nhất để lưu thông tin. Ví dụ, object storage trên cloud[2] có thể dùng để lưu file của hệ thống, hoặc message bus có thể dùng để điều phối giao tiếp giữa các chức năng khác nhau của chương trình.[3]

Cuối cùng, layer này cũng bao gồm việc tích hợp với các nhà cung cấp thông tin bên ngoài cần thiết để hiện thực chức năng của chương trình: API do hệ thống bên ngoài cung cấp, hoặc managed service của nhà cung cấp cloud, như dịch ngôn ngữ, dữ liệu thị trường chứng khoán và chuyển âm thanh thành văn bản (xem Hình 8-4).

![Hình 8-4. Data access layer](images/08-architectural-patterns/fig-04.png)

*Hình 8-4. Data access layer*

### Giao tiếp giữa các layer

Các layer được tích hợp theo mô hình giao tiếp từ trên xuống: mỗi layer chỉ được phụ thuộc vào layer ngay bên dưới nó, như trong Hình 8-5. Điều này buộc tách rời các mối quan tâm hiện thực và giảm lượng kiến thức chia sẻ giữa các layer. Trong Hình 8-5, presentation layer chỉ tham chiếu business logic layer. Nó không biết gì về các quyết định thiết kế được đưa ra trong data access layer.

![Hình 8-5. Layered architecture](images/08-architectural-patterns/fig-05.png)

*Hình 8-5. Layered architecture*

### Biến thể

Pattern layered architecture thường được mở rộng thêm một layer nữa: service layer.

#### Service layer

*Xác định ranh giới của ứng dụng bằng một layer gồm các service, thiết lập tập thao tác khả dụng và điều phối phản hồi của ứng dụng trong mỗi thao tác.*

*—Patterns of Enterprise Application Architecture*[4]

Service layer đóng vai trò trung gian giữa presentation layer và business logic layer của chương trình. Xét đoạn code sau:

```csharp
namespace MvcApplication.Controllers
{
    public class UserController: Controller
    {
        ...

        [AcceptVerbs(HttpVerbs.Post)]
        public ActionResult Create(ContactDetails contactDetails)
        {
            OperationResult result = null;

            try
            {
                _db.StartTransaction();

                var user = new User();
                user.SetContactDetails(contactDetails);
                user.Save();

                _db.Commit();
                result = OperationResult.Success;
            } catch (Exception ex) {
                _db.Rollback();
                result = OperationResult.Exception(ex);
            }

            return View(result);
        }
    }
}
```

MVC controller trong ví dụ này thuộc presentation layer. Nó phơi ra một endpoint tạo người dùng mới. Endpoint dùng object active record User để tạo một instance mới và lưu nó. Hơn nữa, nó điều phối một database transaction để đảm bảo sinh ra phản hồi đúng khi có lỗi.

Để tách presentation layer khỏi business logic bên dưới hơn nữa, logic điều phối như vậy có thể được chuyển vào service layer, như trong Hình 8-6.

![Hình 8-6. Service layer](images/08-architectural-patterns/fig-06.png)

*Hình 8-6. Service layer*

Cần lưu ý rằng trong bối cảnh của architectural pattern, service layer là ranh giới logic. Nó không phải một service vật lý.

Service layer đóng vai trò façade cho business logic layer: nó phơi ra một interface tương ứng với các method của public interface, đóng gói việc điều phối cần thiết đối với các layer bên dưới. Ví dụ:

```csharp
interface CampaignManagementService
{
  OperationResult CreateCampaign(CampaignDetails details);
  OperationResult Publish(CampaignId id, PublishingSchedule schedule);
  OperationResult Deactivate(CampaignId id);
  OperationResult AddDisplayLocation(CampaignId id, DisplayLocation newLocation);
  ...
}
```

Tất cả các method trên tương ứng với public interface của hệ thống. Tuy nhiên, chúng không chứa các chi tiết hiện thực liên quan đến trình bày. Trách nhiệm của presentation layer chỉ còn là cung cấp đầu vào cần thiết cho service layer và truyền phản hồi của nó về cho bên gọi.

Hãy refactor ví dụ trước và tách logic điều phối ra một service layer:

```csharp
namespace ServiceLayer
{
    public class UserService
    {
        ...

        public OperationResult Create(ContactDetails contactDetails)
        {
            OperationResult result = null;

            try
            {
                _db.StartTransaction();

                var user = new User();
                user.SetContactDetails(contactDetails);
                user.Save();

                _db.Commit();
                result = OperationResult.Success;
            } catch (Exception ex) {
                _db.Rollback();
                result = OperationResult.Exception(ex);
            }

            return result;
        }

        ...
    }
}

namespace MvcApplication.Controllers
{
    public class UserController: Controller
    {
        ...

        [AcceptVerbs(HttpVerbs.Post)]
        public ActionResult Create(ContactDetails contactDetails)
        {
            var result = _userService.Create(contactDetails);
            return View(result);
        }
    }
}
```

Có một service layer tường minh đem lại một số lợi ích:

- Ta có thể tái sử dụng cùng một service layer để phục vụ nhiều public interface; chẳng hạn giao diện đồ họa và API. Không cần lặp lại logic điều phối.
- Nó cải thiện tính module bằng cách gom mọi method liên quan vào một chỗ.
- Nó tách presentation layer và business logic layer ra khỏi nhau hơn nữa.
- Nó giúp test chức năng nghiệp vụ dễ hơn.

Dù vậy, service layer không phải lúc nào cũng cần thiết. Ví dụ, khi business logic được hiện thực bằng transaction script, về bản chất đó đã là một service layer, vì nó đã phơi ra một tập method tạo thành public interface của hệ thống. Trong trường hợp đó, API của service layer chỉ lặp lại public interface của các transaction script mà không trừu tượng hóa hay đóng gói được độ phức tạp nào. Do đó, chỉ cần service layer hoặc business logic layer là đủ.

Mặt khác, service layer là bắt buộc nếu pattern business logic cần điều phối từ bên ngoài, như trường hợp pattern active record. Khi đó, service layer hiện thực pattern transaction script, còn các active record mà nó thao tác nằm ở business logic layer.

#### Thuật ngữ

Ở nơi khác, bạn có thể gặp các thuật ngữ khác dùng cho layered architecture:

- Presentation layer = user interface layer
- Service layer = application layer
- Business logic layer = domain layer = model layer
- Data access layer = infrastructure layer

Để tránh nhầm lẫn, tôi trình bày pattern bằng thuật ngữ gốc. Dù vậy, tôi thích “user interface layer” và “infrastructure layer” hơn vì các thuật ngữ này phản ánh đúng hơn trách nhiệm của hệ thống hiện đại, và thích application layer để tránh nhầm với ranh giới vật lý của các service.

### Khi nào dùng layered architecture

Sự phụ thuộc giữa business logic layer và data access layer khiến architectural pattern này phù hợp với hệ thống có business logic được hiện thực bằng pattern transaction script hoặc active record.

Tuy nhiên, pattern này khiến việc hiện thực domain model trở nên khó khăn. Trong domain model, các business entity (aggregate và value object) không được phụ thuộc và không được biết gì về hạ tầng bên dưới. Phụ thuộc từ trên xuống của layered architecture buộc phải xoay xở vất vả để đáp ứng yêu cầu này. Vẫn có thể hiện thực domain model trong layered architecture, nhưng pattern ta sẽ bàn tiếp theo phù hợp hơn nhiều.

> **Tùy chọn: layer và tier**
>
> Layered architecture thường bị nhầm với kiến trúc N-Tier, và ngược lại. Dù hai pattern giống nhau, layer và tier khác nhau về khái niệm: layer là ranh giới logic, còn tier là ranh giới vật lý. Tất cả layer trong layered architecture gắn với cùng một vòng đời: chúng được hiện thực, phát triển và triển khai như một đơn vị duy nhất. Trái lại, một tier là một service, server hoặc hệ thống có thể triển khai độc lập. Ví dụ, xét hệ thống N-Tier trong Hình 8-7.

![Hình 8-7. Hệ thống N-Tier](images/08-architectural-patterns/fig-07.png)

*Hình 8-7. Hệ thống N-Tier*

Hệ thống này mô tả sự tích hợp giữa các service vật lý tham gia vào một hệ thống chạy trên web. Consumer dùng trình duyệt, có thể chạy trên máy tính để bàn hoặc thiết bị di động. Trình duyệt tương tác với một reverse proxy chuyển tiếp request đến ứng dụng web thực sự. Ứng dụng web chạy trên web server và giao tiếp với database server. Tất cả các thành phần này có thể chạy trên cùng một máy chủ vật lý, chẳng hạn dưới dạng container, hoặc phân tán trên nhiều máy chủ. Tuy nhiên, vì mỗi thành phần có thể được triển khai và quản lý độc lập với phần còn lại, chúng là tier chứ không phải layer.

Còn layer là các ranh giới logic bên trong ứng dụng web.

## Ports & adapters

Kiến trúc ports & adapters khắc phục các hạn chế của layered architecture và phù hợp hơn để hiện thực business logic phức tạp. Thú vị là hai pattern khá giống nhau. Hãy “refactor” layered architecture thành ports & adapters.

### Thuật ngữ

Về bản chất, cả presentation layer lẫn data access layer đều biểu diễn việc tích hợp với các thành phần bên ngoài: database, service bên ngoài và framework giao diện người dùng. Các chi tiết hiện thực kỹ thuật này không phản ánh business logic của hệ thống; vậy nên hãy gộp mọi mối quan tâm hạ tầng đó vào một “infrastructure layer” duy nhất, như trong Hình 8-8.

![Hình 8-8. Presentation layer và data access layer được gộp thành infrastructure layer](images/08-architectural-patterns/fig-08.png)

*Hình 8-8. Presentation layer và data access layer được gộp thành infrastructure layer*

### Dependency inversion principle

Dependency inversion principle (DIP) phát biểu rằng các module cấp cao, nơi hiện thực business logic, không nên phụ thuộc vào các module cấp thấp. Thế nhưng đó chính là điều xảy ra trong layered architecture truyền thống. Business logic layer phụ thuộc vào infrastructure layer. Để tuân theo DIP, hãy đảo ngược quan hệ này, như trong Hình 8-9.

![Hình 8-9. Phụ thuộc được đảo ngược](images/08-architectural-patterns/fig-09.png)

*Hình 8-9. Phụ thuộc được đảo ngược*

Thay vì bị kẹp giữa các mối quan tâm công nghệ, giờ đây business logic layer đóng vai trò trung tâm. Nó không phụ thuộc vào bất kỳ thành phần hạ tầng nào của hệ thống.

Cuối cùng, hãy thêm một application[5] layer làm façade cho public interface của hệ thống. Cũng như service layer trong layered architecture, nó mô tả mọi thao tác mà hệ thống phơi ra và điều phối business logic của hệ thống để thực thi chúng. Kiến trúc thu được được mô tả trong Hình 8-10.

![Hình 8-10. Các layer truyền thống của kiến trúc ports & adapters](images/08-architectural-patterns/fig-10.png)

*Hình 8-10. Các layer truyền thống của kiến trúc ports & adapters*

Kiến trúc trong Hình 8-10 chính là architectural pattern ports & adapters. Business logic không phụ thuộc vào bất kỳ layer nào bên dưới, đúng như yêu cầu để hiện thực pattern domain model và event-sourced domain model.

Vì sao pattern này được gọi là ports & adapters? Để trả lời, hãy xem các thành phần hạ tầng được tích hợp với business logic như thế nào.

### Tích hợp các thành phần hạ tầng

Mục tiêu cốt lõi của kiến trúc ports & adapters là tách business logic của hệ thống khỏi các thành phần hạ tầng.

Thay vì tham chiếu và gọi trực tiếp các thành phần hạ tầng, business logic layer định nghĩa các “port” mà infrastructure layer phải hiện thực. Infrastructure layer hiện thực các “adapter”: những bản hiện thực cụ thể của interface port để làm việc với các công nghệ khác nhau (xem Hình 8-11).

![Hình 8-11. Kiến trúc ports & adapters](images/08-architectural-patterns/fig-11.png)

*Hình 8-11. Kiến trúc ports & adapters*

Các port trừu tượng được phân giải thành các adapter cụ thể trong infrastructure layer, thông qua dependency injection hoặc bootstrapping.

Ví dụ, đây là một định nghĩa port và một adapter cụ thể khả dĩ cho message bus:

```csharp
namespace App.BusinessLogicLayer
{
    public interface IMessaging
    {
        void Publish(Message payload);
        void Subscribe(Message type, Action callback);
    }
}

namespace App.Infrastructure.Adapters
{
    public class SQSBus: IMessaging { ... }
}
```

### Các biến thể

Kiến trúc ports & adapters còn được gọi là hexagonal architecture, onion architecture và clean architecture. Tất cả các pattern này dựa trên cùng nguyên tắc thiết kế, có cùng các thành phần và cùng quan hệ giữa chúng, nhưng cũng như layered architecture, thuật ngữ có thể khác nhau:

- Application layer = service layer = use case layer
- Business logic layer = domain layer = core layer

Dù vậy, các pattern này có thể bị hiểu nhầm là khác nhau về khái niệm. Đó lại là một ví dụ nữa cho thấy tầm quan trọng của ubiquitous language.

### Khi nào dùng ports & adapters

Việc tách business logic khỏi mọi mối quan tâm công nghệ khiến kiến trúc ports & adapters hoàn toàn phù hợp với business logic được hiện thực bằng pattern domain model.

## Command-Query Responsibility Segregation

Pattern command-query responsibility segregation (CQRS) dựa trên cùng nguyên tắc tổ chức business logic và các mối quan tâm hạ tầng như ports & adapters. Tuy nhiên, nó khác ở cách quản lý dữ liệu của hệ thống. Pattern này cho phép biểu diễn dữ liệu của hệ thống bằng nhiều mô hình lưu trữ.

Hãy xem vì sao ta có thể cần giải pháp như vậy và cách hiện thực nó.

### Polyglot modeling

Trong nhiều trường hợp, dùng một mô hình duy nhất của business domain để đáp ứng mọi nhu cầu của hệ thống có thể khó, nếu không nói là bất khả thi. Ví dụ, như đã bàn ở Chương 7, online transaction processing (OLTP) và online analytical processing (OLAP) có thể đòi hỏi các biểu diễn dữ liệu khác nhau.

Một lý do khác để làm việc với nhiều mô hình có thể liên quan đến khái niệm polyglot persistence. Không có database nào hoàn hảo. Hay như Greg Young[6] nói, mọi database đều có khiếm khuyết, mỗi cái một kiểu: ta thường phải cân đối giữa nhu cầu về scale, tính nhất quán hay các mô hình truy vấn được hỗ trợ. Một lựa chọn thay cho việc tìm database hoàn hảo là mô hình polyglot persistence: dùng nhiều database để hiện thực các yêu cầu khác nhau liên quan đến dữ liệu. Ví dụ, một hệ thống có thể dùng document store làm operational database, column store cho phân tích/báo cáo, và search engine để hiện thực khả năng tìm kiếm mạnh mẽ.

Cuối cùng, pattern CQRS có liên hệ chặt chẽ với event sourcing. Ban đầu, CQRS được định nghĩa để giải quyết khả năng truy vấn hạn chế của mô hình event-sourced: chỉ có thể truy vấn event của một instance aggregate mỗi lần. Pattern CQRS cung cấp khả năng vật chất hóa (materialize) các mô hình đã project vào những database vật lý có thể dùng cho các lựa chọn truy vấn linh hoạt.

Dù vậy, chương này “tách” CQRS khỏi event sourcing. Tôi muốn cho thấy CQRS vẫn hữu ích ngay cả khi business logic được hiện thực bằng bất kỳ pattern hiện thực business logic nào khác.

Hãy xem CQRS cho phép dùng nhiều cơ chế lưu trữ để biểu diễn các mô hình khác nhau của dữ liệu hệ thống ra sao.

### Cách hiện thực

Đúng như tên gọi, pattern phân tách trách nhiệm của các mô hình trong hệ thống. Có hai loại mô hình: command execution model và read model.

#### Command execution model

CQRS dành một mô hình duy nhất cho việc thực thi các thao tác làm thay đổi trạng thái hệ thống (system command). Mô hình này dùng để hiện thực business logic, kiểm tra các quy tắc và bảo đảm invariant.

Command execution model cũng là mô hình duy nhất biểu diễn dữ liệu strongly consistent: source of truth của hệ thống. Phải có thể đọc được trạng thái strongly consistent của một business entity và có hỗ trợ optimistic concurrency khi cập nhật nó.

#### Read model (projection)

Hệ thống có thể định nghĩa bao nhiêu mô hình tùy cần để trình bày dữ liệu cho người dùng hoặc cung cấp thông tin cho hệ thống khác.

Read model là một projection được cache sẵn. Nó có thể nằm trong database bền vững, file phẳng hoặc in-memory cache. Hiện thực CQRS đúng cách cho phép xóa sạch toàn bộ dữ liệu của một projection rồi sinh lại từ đầu. Điều này cũng cho phép mở rộng hệ thống bằng các projection bổ sung trong tương lai, những mô hình mà ban đầu không thể lường trước.

Cuối cùng, read model là chỉ đọc. Không thao tác nào của hệ thống được sửa trực tiếp dữ liệu của read model.

### Project các read model

Để read model hoạt động, hệ thống phải project các thay đổi từ command execution model sang tất cả read model. Khái niệm này được minh họa trong Hình 8-12.

![Hình 8-12. Kiến trúc CQRS](images/08-architectural-patterns/fig-12.png)

*Hình 8-12. Kiến trúc CQRS*

Việc project read model tương tự khái niệm materialized view trong relational database: mỗi khi bảng nguồn được cập nhật, thay đổi phải được phản ánh vào các view đã cache sẵn.

Tiếp theo, hãy xem hai cách sinh projection: đồng bộ và bất đồng bộ.

#### Synchronous projection

Synchronous projection lấy các thay đổi của dữ liệu OLTP thông qua mô hình catch-up subscription:

- Projection engine truy vấn database OLTP để tìm các bản ghi được thêm hoặc cập nhật sau checkpoint đã xử lý gần nhất.
- Projection engine dùng dữ liệu đã cập nhật để sinh lại/cập nhật các read model của hệ thống.
- Projection engine lưu checkpoint của bản ghi được xử lý gần nhất. Giá trị này sẽ được dùng trong lần lặp sau để lấy các bản ghi được thêm hoặc sửa sau bản ghi đã xử lý gần nhất.

Quá trình này được minh họa trong Hình 8-13 và thể hiện dưới dạng sequence diagram trong Hình 8-14.

![Hình 8-13. Mô hình synchronous projection](images/08-architectural-patterns/fig-13.png)

*Hình 8-13. Mô hình synchronous projection*

![Hình 8-14. Synchronous projection của read model qua catch-up subscription](images/08-architectural-patterns/fig-14.png)

*Hình 8-14. Synchronous projection của read model qua catch-up subscription*

Để catch-up subscription hoạt động, command execution model phải đánh checkpoint cho mọi bản ghi database được thêm hoặc cập nhật. Cơ chế lưu trữ cũng phải hỗ trợ truy vấn bản ghi dựa trên checkpoint.

Checkpoint có thể được hiện thực bằng các tính năng của database. Ví dụ, cột “rowversion” của SQL Server có thể dùng để sinh các số duy nhất, tăng dần khi chèn hoặc cập nhật một dòng, như minh họa trong Hình 8-15. Ở các database không có chức năng này, có thể hiện thực giải pháp tự chế tăng một bộ đếm và gắn nó vào mỗi bản ghi được sửa. Điều quan trọng là truy vấn dựa trên checkpoint phải trả về kết quả nhất quán. Nếu bản ghi trả về cuối cùng có giá trị checkpoint là 10, thì ở lần thực thi tiếp theo không request mới nào được có giá trị nhỏ hơn 10. Nếu không, các bản ghi đó sẽ bị projection engine bỏ qua, dẫn đến các mô hình không nhất quán.

![Hình 8-15. Cột checkpoint tự sinh trong relational database](images/08-architectural-patterns/fig-15.png)

*Hình 8-15. Cột checkpoint tự sinh trong relational database*

Phương pháp synchronous projection khiến việc thêm projection mới và sinh lại projection hiện có từ đầu trở nên rất đơn giản. Trong trường hợp sau, bạn chỉ cần đặt lại checkpoint về 0; projection engine sẽ quét các bản ghi và xây lại projection từ đầu.

#### Asynchronous projection

Trong kịch bản asynchronous projection, command execution model publish mọi thay đổi đã commit lên message bus. Các projection engine của hệ thống có thể subscribe các message được publish và dùng chúng để cập nhật read model, như trong Hình 8-16.

![Hình 8-16. Asynchronous projection của read model](images/08-architectural-patterns/fig-16.png)

*Hình 8-16. Asynchronous projection của read model*

### Thách thức

Dù phương pháp asynchronous projection có lợi thế rõ rệt về scale và hiệu năng, nó dễ vấp phải các thách thức của distributed computing hơn. Nếu message được xử lý sai thứ tự hoặc bị lặp, dữ liệu không nhất quán sẽ được project vào read model.

Phương pháp này cũng khiến việc thêm projection mới hoặc sinh lại projection hiện có khó khăn hơn.

Vì những lý do này, nên luôn hiện thực synchronous projection và, tùy chọn, thêm một asynchronous projection bên trên nó.

### Phân tách mô hình

Trong kiến trúc CQRS, trách nhiệm của các mô hình được phân tách theo loại. Command chỉ được thao tác trên command execution model strongly consistent. Query không được sửa trực tiếp bất kỳ trạng thái được lưu nào của hệ thống, cả read model lẫn command execution model.

Một hiểu lầm phổ biến về các hệ thống dựa trên CQRS là command chỉ được sửa dữ liệu, và dữ liệu chỉ được lấy ra để hiển thị qua read model. Nói cách khác, command thực thi các method thì không bao giờ được trả về dữ liệu. Điều này sai. Cách làm đó sinh ra accidental complexity và dẫn đến trải nghiệm người dùng tệ.

Command phải luôn cho bên gọi biết nó thành công hay thất bại. Nếu thất bại, vì sao thất bại? Có vấn đề về kiểm tra hợp lệ hay kỹ thuật không? Bên gọi phải biết cách sửa command. *Do đó, command có thể, và trong nhiều trường hợp nên, trả về dữ liệu;* ví dụ, khi giao diện người dùng của hệ thống phải phản ánh các thay đổi do command gây ra. Điều này không chỉ giúp consumer làm việc với hệ thống dễ hơn vì họ nhận được phản hồi ngay cho hành động của mình, mà các giá trị trả về còn có thể được dùng tiếp trong quy trình của consumer, loại bỏ nhu cầu round trip dữ liệu không cần thiết.

Giới hạn duy nhất ở đây là dữ liệu trả về phải bắt nguồn từ mô hình strongly consistent, tức command execution model, vì ta không thể kỳ vọng các projection, vốn là eventually consistent, được làm mới ngay lập tức.

### Khi nào dùng CQRS

Pattern CQRS có thể hữu ích cho các ứng dụng cần làm việc với cùng một dữ liệu trong nhiều mô hình, có thể được lưu trong các loại database khác nhau. Xét về vận hành, pattern hỗ trợ giá trị cốt lõi của domain-driven design: làm việc với các mô hình hiệu quả nhất cho công việc trước mắt, và liên tục cải thiện mô hình của business domain. Xét về hạ tầng, CQRS cho phép tận dụng thế mạnh của các loại database khác nhau; ví dụ, dùng relational database để lưu command execution model, search index cho full text search, và các file phẳng render sẵn để truy xuất dữ liệu nhanh, với mọi cơ chế lưu trữ được đồng bộ một cách đáng tin cậy. Hơn nữa, CQRS phù hợp tự nhiên với event-sourced domain model. Mô hình event sourcing khiến không thể truy vấn bản ghi dựa trên trạng thái của aggregate, nhưng CQRS cho phép điều đó bằng cách project các trạng thái vào những database truy vấn được.

## Phạm vi áp dụng

Các pattern ta đã bàn (layered architecture, kiến trúc ports & adapters và CQRS) không nên được coi là nguyên tắc tổ chức áp dụng cho toàn hệ thống. Chúng cũng không nhất thiết là architecture pattern cấp cao cho cả một bounded context.

Xét một bounded context bao trùm nhiều subdomain, như trong Hình 8-17. Các subdomain có thể thuộc nhiều loại: core, supporting hoặc generic. Ngay cả các subdomain cùng loại cũng có thể cần business logic và architectural pattern khác nhau (đó là chủ đề của Chương 10). Áp đặt một kiến trúc duy nhất cho toàn bộ bounded context sẽ vô tình dẫn đến accidental complexity.

![Hình 8-17. Bounded context trải trên nhiều subdomain](images/08-architectural-patterns/fig-17.png)

*Hình 8-17. Bounded context trải trên nhiều subdomain*

Mục tiêu của chúng ta là dẫn dắt quyết định thiết kế theo nhu cầu thực tế và chiến lược kinh doanh. Ngoài các layer chia hệ thống theo chiều ngang, ta có thể đưa thêm cách phân chia theo chiều dọc. Điều then chốt là định nghĩa ranh giới logic cho các module đóng gói từng business subdomain riêng biệt và dùng công cụ phù hợp cho mỗi cái, như minh họa trong Hình 8-18.

Các ranh giới dọc phù hợp biến một bounded context monolithic thành một bounded context dạng module và giúp ngăn nó trở thành big ball of mud. Như sẽ bàn ở Chương 11, các ranh giới logic này sau đó có thể được refactor thành ranh giới vật lý của các bounded context mịn hơn.

![Hình 8-18. Các lát cắt kiến trúc](images/08-architectural-patterns/fig-18.png)

*Hình 8-18. Các lát cắt kiến trúc*

## Kết luận

Layered architecture phân rã codebase dựa trên các mối quan tâm công nghệ. Vì pattern này ghép business logic với phần hiện thực truy cập dữ liệu, nó phù hợp với hệ thống dựa trên active record.

Kiến trúc ports & adapters đảo ngược quan hệ: nó đặt business logic vào trung tâm và tách nó khỏi mọi phụ thuộc hạ tầng. Pattern này phù hợp với business logic được hiện thực bằng pattern domain model.

Pattern CQRS biểu diễn cùng một dữ liệu trong nhiều mô hình. Dù pattern này là bắt buộc với hệ thống dựa trên event-sourced domain model, nó cũng có thể dùng trong bất kỳ hệ thống nào cần một cách làm việc với nhiều mô hình lưu trữ.

Các pattern ta sẽ bàn ở chương sau giải quyết các mối quan tâm kiến trúc từ góc nhìn khác: cách hiện thực tương tác tin cậy giữa các thành phần của hệ thống.

## Bài tập

1. Architectural pattern nào có thể dùng với business logic được hiện thực theo pattern active record? Chọn tất cả đáp án đúng.
  - a. Layered architecture
  - b. Ports & adapters
  - c. CQRS
2. Architectural pattern nào tách business logic khỏi các mối quan tâm hạ tầng? Chọn tất cả đáp án đúng.
  - a. Layered architecture
  - b. Ports & adapters
  - c. CQRS
3. Giả sử bạn đang hiện thực pattern ports & adapters và cần tích hợp một managed message bus của nhà cung cấp cloud. Việc tích hợp nên được hiện thực ở layer nào?
  - a. Business logic layer
  - b. Application layer
  - c. Infrastructure layer
4. Phát biểu nào sau đây đúng về pattern CQRS? Chọn tất cả đáp án đúng.
  - a. Asynchronous projection dễ scale hơn.
  - b. Có thể dùng synchronous hoặc asynchronous projection, nhưng không dùng cả hai cùng lúc.
  - c. Command không thể trả về bất kỳ thông tin nào cho bên gọi. Bên gọi phải luôn dùng read model để lấy kết quả của các hành động đã thực thi.
  - d. Command có thể trả về thông tin, miễn là thông tin đó bắt nguồn từ một mô hình strongly consistent.
5. Pattern CQRS cho phép biểu diễn cùng các business object trong nhiều mô hình lưu trữ. Kết quả là nó cho phép làm việc với nhiều mô hình trong cùng một bounded context. Điều này có mâu thuẫn với quan niệm bounded context là ranh giới của mô hình không?
  - a. Có
  - b. Không

**Chú thích**

[1] Evans, E. (2003). *Domain-Driven Design: Tackling Complexity in the Heart of Software*. Boston: Addison-Wesley.

[2] Chẳng hạn AWS S3 hoặc Google Cloud Storage.

[3] Trong ngữ cảnh này, message bus được dùng cho nhu cầu nội bộ của hệ thống. Nếu nó được phơi ra công khai, nó sẽ thuộc về presentation layer.

[4] Fowler, M. (2002). *Patterns of Enterprise Application Architecture*. Boston: Addison-Wesley.

[5] Vì không còn trong bối cảnh layered architecture, tôi mạn phép dùng thuật ngữ *application layer* thay cho *service layer*, vì nó phản ánh mục đích tốt hơn.

[6] *Polyglot data by Greg Young*. (n.d.). Retrieved June 14, 2021, from [YouTube](https://oreil.ly/3CdMw).
