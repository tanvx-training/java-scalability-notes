# Chương 14. Microservices

Giữa thập niên 2010, microservices làm ngành kỹ nghệ phần mềm dậy sóng. Mục đích là đáp ứng nhu cầu của các hệ thống hiện đại: thay đổi nhanh, scale, và phù hợp tự nhiên với bản chất phân tán của cloud computing. Nhiều công ty đã quyết định mang tính chiến lược là phân rã codebase monolithic để đổi lấy sự linh hoạt mà kiến trúc dựa trên microservices mang lại. Đáng tiếc, nhiều nỗ lực như vậy không có kết cục tốt. Thay vì kiến trúc linh hoạt, các công ty này nhận về distributed big ball of mud: những thiết kế mong manh, cồng kềnh và tốn kém hơn nhiều so với monolith mà họ muốn chia nhỏ.

Về lịch sử, microservices thường được gắn với DDD, đặc biệt là với pattern bounded context. Nhiều người thậm chí dùng hai thuật ngữ *bounded context* và *microservices* thay thế cho nhau. Nhưng chúng có thực sự là một không? Chương này khám phá quan hệ giữa phương pháp luận domain-driven design và pattern kiến trúc microservices. Bạn sẽ học sự tương tác giữa các pattern, và quan trọng hơn, cách tận dụng DDD để thiết kế các hệ thống dựa trên microservices hiệu quả.

Hãy bắt đầu từ cơ bản và định nghĩa chính xác service và microservices là gì.

## Service là gì?

Theo OASIS, service là một cơ chế cho phép truy cập một hoặc nhiều capability, trong đó việc truy cập được cung cấp qua một interface quy định sẵn.[1] *Interface quy định sẵn* là bất kỳ cơ chế nào để đưa dữ liệu vào hoặc ra khỏi service. Nó có thể đồng bộ, như mô hình request/response, hoặc bất đồng bộ, như mô hình sản xuất và tiêu thụ event. Đây là public interface của service, như trong Hình 14-1, cung cấp phương tiện để giao tiếp và tích hợp với các thành phần khác của hệ thống.

![Hình 14-1. Giao tiếp giữa các service](images/14-microservices/fig-01.png)

*Hình 14-1. Giao tiếp giữa các service*

[Randy Shoup](https://oreil.ly/IU6xJ) ví interface của service như cửa trước. Mọi dữ liệu vào hay ra khỏi service đều phải đi qua cửa trước. Hơn nữa, public interface của service định nghĩa chính service đó: chức năng mà service cung cấp ra ngoài. Một interface được diễn đạt tốt là đủ để mô tả chức năng mà service hiện thực. Ví dụ, public interface minh họa trong Hình 14-2 mô tả tường minh chức năng của service.

![Hình 14-2. Public interface của một service](images/14-microservices/fig-02.png)

*Hình 14-2. Public interface của một service*

Điều này dẫn ta đến định nghĩa của microservice.

## Microservice là gì?

Định nghĩa của microservice đơn giản đến bất ngờ. Vì service được định nghĩa bởi public interface của nó, microservice là service có một micro-public interface: một cửa trước siêu nhỏ.

Có micro-public interface giúp dễ hiểu hơn cả chức năng của một service đơn lẻ lẫn việc nó tích hợp với các thành phần khác của hệ thống. Thu hẹp chức năng của service cũng hạn chế các lý do khiến nó phải thay đổi và làm service tự chủ hơn về phát triển, quản lý và scale.

Ngoài ra, nó giải thích cho practice microservices không để lộ database của mình. Để lộ database, biến nó thành một phần của cửa trước service, sẽ làm public interface trở nên khổng lồ. Ví dụ, bạn có thể thực thi bao nhiêu câu truy vấn SQL khác nhau trên một relational database? Vì SQL là ngôn ngữ khá linh hoạt, ước lượng hợp lý có lẽ là vô hạn. Do đó, microservices đóng gói database của mình. Dữ liệu chỉ có thể được truy cập qua một public interface gọn hơn nhiều, hướng đến tích hợp.

### Mỗi method là một service: microservices hoàn hảo?

Nói rằng microservice là một micro-public interface nghe đơn giản một cách đánh lừa. Có vẻ như giới hạn interface của service còn một method duy nhất sẽ cho ra microservices hoàn hảo. Hãy xem chuyện gì xảy ra nếu ta áp dụng cách phân rã kiểu naive này vào thực tế.

Xét service quản lý backlog trong Hình 14-3. Public interface của nó gồm tám public method, và ta muốn áp dụng quy tắc “một method mỗi service”.

![Hình 14-3. Phân rã kiểu naive](images/14-microservices/fig-03.png)

*Hình 14-3. Phân rã kiểu naive*

Vì đây là những microservices ngoan ngoãn, mỗi cái đóng gói database của mình. Không service nào được truy cập trực tiếp database của service khác; chỉ qua public interface của nó. Nhưng hiện tại chưa có public interface cho việc đó. Các service phải làm việc cùng nhau và đồng bộ những thay đổi mà mỗi service áp dụng. Kết quả là ta cần mở rộng interface của các service để đáp ứng những mối quan tâm liên quan đến tích hợp này. Hơn nữa, khi được vẽ ra, các tích hợp và luồng dữ liệu giữa các service thu được giống một distributed big ball of mud điển hình, như trong Hình 14-4.

![Hình 14-4. Độ phức tạp của tích hợp](images/14-microservices/fig-04.png)

*Hình 14-4. Độ phức tạp của tích hợp*

Diễn lại phép ẩn dụ của Randy Shoup, bằng cách phân rã hệ thống thành các service mịn như vậy, chắc chắn ta đã thu nhỏ tối đa cửa trước của các service. Tuy nhiên, để hiện thực chức năng tổng thể của hệ thống, ta đã phải thêm vào mỗi service những lối vào “chỉ dành cho nhân viên” khổng lồ. Hãy xem ta học được gì từ ví dụ này.

### Mục tiêu thiết kế

Làm theo heuristic phân rã giản đơn là mỗi service chỉ cung cấp một method tỏ ra chưa tối ưu vì nhiều lý do. Thứ nhất, đơn giản là không thể. Vì các service phải làm việc cùng nhau, ta buộc phải mở rộng public interface của chúng bằng các public method liên quan đến tích hợp. Thứ hai, ta thắng trận đánh nhưng thua cả cuộc chiến. Mỗi service cuối cùng đơn giản hơn nhiều so với thiết kế ban đầu, nhưng hệ thống thu được lại phức tạp hơn gấp nhiều bậc.

Mục tiêu của kiến trúc microservices là tạo ra một hệ thống linh hoạt. Dồn nỗ lực thiết kế vào một thành phần đơn lẻ mà bỏ qua tương tác của nó với phần còn lại của hệ thống là đi ngược lại chính định nghĩa của hệ thống:

- Một tập hợp các vật hoặc thiết bị được kết nối, hoạt động cùng nhau
- Một tập hợp thiết bị máy tính và chương trình được dùng cùng nhau cho một mục đích cụ thể

Do đó, không thể xây một hệ thống từ các thành phần độc lập. Trong một hệ thống dựa trên microservices đúng nghĩa, dù tách rời đến đâu, các service vẫn phải được tích hợp và giao tiếp với nhau. Hãy xem sự tương tác giữa độ phức tạp của từng microservice và độ phức tạp của cả hệ thống.

### Độ phức tạp của hệ thống

Bốn mươi năm trước, chưa có cloud computing, chưa có yêu cầu quy mô toàn cầu, và không cần deploy một hệ thống cứ 11,7 giây một lần. Nhưng các kỹ sư vẫn phải chế ngự độ phức tạp của hệ thống. Dù công cụ thời đó khác, các thách thức, và quan trọng hơn là lời giải, vẫn còn thời sự và có thể áp dụng vào việc thiết kế các hệ thống dựa trên microservices.

Trong cuốn *Composite/Structured Design*, Glenford J. Myers bàn cách cấu trúc code thủ tục để giảm độ phức tạp của nó. Ngay trang đầu, ông viết:

> *Chủ đề độ phức tạp không chỉ đơn thuần là cố giảm thiểu độ phức tạp cục bộ của từng phần trong chương trình. Một loại độ phức tạp quan trọng hơn nhiều là độ phức tạp toàn cục: độ phức tạp của cấu trúc tổng thể của chương trình hoặc hệ thống (tức mức độ liên kết hoặc phụ thuộc lẫn nhau giữa các phần chính của chương trình).*

Trong bối cảnh của ta, *local complexity* là độ phức tạp của từng microservice, còn *global complexity* là độ phức tạp của cả hệ thống. Local complexity phụ thuộc vào phần hiện thực của service; global complexity được định nghĩa bởi các tương tác và dependency giữa các service. Khi thiết kế hệ thống dựa trên microservices, tối ưu độ phức tạp nào quan trọng hơn? Hãy phân tích cả hai thái cực.

Giảm global complexity xuống mức tối thiểu dễ đến bất ngờ. Ta chỉ cần loại bỏ mọi tương tác giữa các thành phần của hệ thống, tức hiện thực mọi chức năng trong một service monolithic duy nhất. Như đã thấy, chiến lược này có thể hiệu quả trong một số kịch bản. Ở những trường hợp khác, nó có thể dẫn đến big ball of mud đáng sợ: có lẽ là mức local complexity cao nhất có thể.

Mặt khác, ta biết điều gì xảy ra khi chỉ tối ưu local complexity mà bỏ bê global complexity của hệ thống: distributed big ball of mud còn đáng sợ hơn. Quan hệ này được thể hiện trong Hình 14-5.

![Hình 14-5. Độ mịn của service và các độ phức tạp của hệ thống](images/14-microservices/fig-05.png)

*Hình 14-5. Độ mịn của service và các độ phức tạp của hệ thống*

Để thiết kế một hệ thống dựa trên microservices đúng nghĩa, ta phải tối ưu cả global lẫn local complexity. Đặt mục tiêu thiết kế là tối ưu riêng một trong hai chỉ đạt tối ưu cục bộ. Tối ưu toàn cục cân bằng cả hai độ phức tạp. Hãy xem khái niệm micro-public interface giúp cân bằng global và local complexity ra sao.

### Microservices là các deep service

Một module trong hệ thống phần mềm, hay trong bất kỳ hệ thống nào, được định nghĩa bởi chức năng và logic của nó. *Function (chức năng)* là việc module được cho là phải làm, tức chức năng nghiệp vụ của nó. *Logic* là business logic của module, tức cách module hiện thực chức năng nghiệp vụ.

Trong cuốn *The Philosophy of Software Design,* John Ousterhout bàn về khái niệm modularity và đề xuất một heuristic trực quan đơn giản nhưng mạnh mẽ để đánh giá thiết kế của module: độ sâu (depth).

Ousterhout đề xuất hình dung module như một hình chữ nhật, như trong Hình 14-6. Cạnh trên của hình chữ nhật biểu diễn function của module, hay độ phức tạp của public interface. Hình chữ nhật rộng hơn biểu diễn chức năng rộng hơn, còn hình hẹp hơn có chức năng hạn chế hơn và do đó public interface đơn giản hơn. Diện tích hình chữ nhật biểu diễn logic của module, tức phần hiện thực chức năng.

![Hình 14-6. Deep module](images/14-microservices/fig-06.png)

*Hình 14-6. Deep module*

Theo mô hình này, module hiệu quả thì sâu (deep): một public interface đơn giản đóng gói logic phức tạp. Module kém hiệu quả thì nông (shallow): public interface của shallow module đóng gói ít độ phức tạp hơn nhiều so với deep module. Xét method trong listing sau:

```csharp
int AddTwoNumbers(int a, int b)
{
  return a + b;
}
```

Đây là trường hợp cực đoan của shallow module: public interface (chữ ký của method) và logic của nó (phần thân method) giống hệt nhau. Có một module như vậy là đưa thêm những thành phần phải phối hợp thừa thãi, và do đó, thay vì đóng gói độ phức tạp, nó thêm accidental complexity vào hệ thống tổng thể.

### Microservices là các deep module

Ngoài chuyện thuật ngữ khác nhau, khái niệm deep module khác pattern microservices ở chỗ module có thể chỉ cả ranh giới logic lẫn vật lý, còn microservices hoàn toàn là vật lý. Ngoài điểm đó, hai khái niệm và các nguyên lý thiết kế nền tảng của chúng là như nhau.

Các service hiện thực một business method duy nhất, như trong Hình 14-3, là shallow module. Vì ta phải đưa thêm các public method liên quan đến tích hợp, interface thu được “rộng” hơn mức đáng có.

Xét về độ phức tạp hệ thống, deep module làm giảm global complexity của hệ thống, còn shallow module làm tăng nó bằng cách đưa vào một thành phần không đóng gói được local complexity của mình.

Shallow service cũng là lý do khiến rất nhiều dự án hướng microservices thất bại. Những định nghĩa sai lầm coi microservice là service không quá *X* dòng code, hoặc là service mà viết lại phải dễ hơn sửa, đều tập trung vào từng service đơn lẻ mà bỏ lỡ khía cạnh quan trọng nhất của kiến trúc: hệ thống.

Ngưỡng mà đến đó một hệ thống có thể được phân rã thành microservices được xác định bởi các use case của hệ thống mà microservices là một phần. Nếu ta phân rã một monolith thành các service, chi phí đưa vào một thay đổi giảm xuống. Nó đạt tối thiểu khi hệ thống được phân rã thành microservices. Tuy nhiên, nếu tiếp tục phân rã quá ngưỡng microservices, các deep service sẽ ngày càng nông. Interface của chúng sẽ phình trở lại. Lần này, do nhu cầu tích hợp, chi phí đưa vào thay đổi cũng sẽ tăng, và kiến trúc tổng thể của hệ thống sẽ biến thành distributed big ball of mud đáng sợ. Điều này được thể hiện trong Hình 14-7.

![Hình 14-7. Độ mịn và chi phí thay đổi](images/14-microservices/fig-07.png)

*Hình 14-7. Độ mịn và chi phí thay đổi*

Giờ đã biết microservices là gì, hãy xem domain-driven design giúp ta tìm ranh giới của các deep service như thế nào.

## Domain-Driven Design và ranh giới của microservices

Giống microservices, nhiều pattern domain-driven design bàn ở các chương trước xoay quanh ranh giới: bounded context là ranh giới của một mô hình, subdomain khoanh một business capability, còn aggregate và value object là các ranh giới transaction. Hãy xem ranh giới nào trong số này phù hợp với khái niệm microservices.

### Bounded context

Pattern microservices và bounded context có rất nhiều điểm chung, đến mức hai pattern thường được dùng thay thế cho nhau. Hãy xem có thực sự như vậy không: ranh giới của bounded context có tương quan với ranh giới của microservices hiệu quả không?

Cả microservices lẫn bounded context đều là ranh giới vật lý. Microservices, cũng như bounded context, do một đội duy nhất sở hữu. Cũng như trong bounded context, không thể hiện thực các mô hình mâu thuẫn trong một microservice, vì sẽ dẫn đến interface phức tạp. Microservices đúng là bounded context. Nhưng quan hệ này có đúng theo chiều ngược lại không? Ta có thể nói bounded context là microservices không?

Như bạn đã học ở Chương 3, bounded context bảo vệ tính nhất quán của ubiquitous language và mô hình. Không thể hiện thực các mô hình mâu thuẫn trong cùng một bounded context. Giả sử bạn đang làm một hệ thống quản lý quảng cáo. Trong business domain của hệ thống, business entity Lead được biểu diễn bằng các mô hình khác nhau trong context Promotions và Sales. Do đó, Promotions và Sales là các bounded context, mỗi cái định nghĩa một và chỉ một mô hình của entity Lead, hợp lệ trong ranh giới của nó, như trong Hình 14-8.

![Hình 14-8. Bounded context](images/14-microservices/fig-08.png)

*Hình 14-8. Bounded context*

Để đơn giản, giả sử trong hệ thống không có mô hình mâu thuẫn nào khác ngoài Lead. Điều này khiến các bounded context thu được tự nhiên là rộng: mỗi bounded context có thể chứa nhiều subdomain. Các subdomain có thể được chuyển từ bounded context này sang bounded context khác. Miễn là các subdomain không hàm ý mô hình mâu thuẫn, mọi phương án phân rã trong Hình 14-9 đều là bounded context hoàn toàn hợp lệ.

![Hình 14-9. Các phương án phân rã thành bounded context](images/14-microservices/fig-09.png)

*Hình 14-9. Các phương án phân rã thành bounded context*

Các cách phân rã thành bounded context khác nhau tương ứng với các yêu cầu khác nhau, chẳng hạn quy mô và cấu trúc đội khác nhau, dependency về lifecycle, v.v. Nhưng ta có thể nói mọi bounded context hợp lệ trong ví dụ này nhất thiết là microservices không? Không. Đặc biệt khi xét đến chức năng tương đối rộng của hai bounded context trong phương án phân rã 1.

Vì vậy, quan hệ giữa microservices và bounded context không đối xứng. Mặc dù microservices là bounded context, không phải bounded context nào cũng là microservice. Mặt khác, bounded context chỉ ranh giới của monolith hợp lệ lớn nhất. Không nên nhầm monolith như vậy với big ball of mud; đó là một phương án thiết kế khả thi, bảo vệ tính nhất quán của ubiquitous language, hay mô hình của business domain. Như sẽ bàn ở Chương 15, trong một số trường hợp, ranh giới rộng như vậy hiệu quả hơn microservices.

Hình 14-10 minh họa trực quan quan hệ giữa bounded context và microservices. Vùng nằm giữa bounded context và microservices là vùng an toàn. Đó là các phương án thiết kế hợp lệ. Tuy nhiên, nếu hệ thống không được phân rã thành các bounded context đúng đắn, hoặc bị phân rã quá ngưỡng microservices, nó sẽ lần lượt trở thành big ball of mud hoặc distributed big ball of mud.

![Hình 14-10. Độ mịn và tính modular](images/14-microservices/fig-10.png)

*Hình 14-10. Độ mịn và tính modular*

Tiếp theo, hãy xét thái cực còn lại: liệu aggregate có giúp tìm ranh giới của microservices không.

### Aggregate

Trong khi bounded context đặt giới hạn cho ranh giới hợp lệ rộng nhất, pattern aggregate làm điều ngược lại. Ranh giới của aggregate là ranh giới hẹp nhất có thể. Phân rã một aggregate thành nhiều service vật lý, hay nhiều bounded context, không chỉ là chưa tối ưu mà, như bạn sẽ học ở Phụ lục A, còn dẫn đến những hậu quả không mong muốn, nói nhẹ là vậy.

Cũng như bounded context, ranh giới của aggregate cũng thường được cho là thứ định hướng ranh giới của microservices. Aggregate là một đơn vị chức năng nghiệp vụ không thể chia cắt, đóng gói độ phức tạp của các business rule, invariant và logic bên trong nó. Dẫu vậy, như bạn đã học ở phần trước của chương, microservices không phải chuyện về từng service riêng lẻ. Một service riêng lẻ phải được xét trong bối cảnh tương tác của nó với các thành phần khác của hệ thống:

Aggregate đang xét có giao tiếp với các aggregate khác trong subdomain của nó không?

- Nó có chia sẻ value object với các aggregate khác không?
- Khả năng thay đổi business logic của aggregate ảnh hưởng đến các thành phần khác của subdomain, và ngược lại, lớn đến đâu?

Quan hệ của aggregate với các business entity khác trong subdomain càng chặt, nó sẽ càng nông khi là một service riêng.

Sẽ có trường hợp để một aggregate làm một service cho ra thiết kế modular. Tuy nhiên, thường hơn nhiều là các service mịn như vậy sẽ làm tăng global complexity của hệ thống tổng thể.

### Subdomain

Một heuristic cân bằng hơn để thiết kế microservices là cho các service khớp với ranh giới của business subdomain. Như bạn đã học ở Chương 1, subdomain tương quan với các business capability mịn. Đó là các khối xây dựng nghiệp vụ cần để công ty cạnh tranh trong (các) business domain của mình. Từ góc nhìn business domain, subdomain mô tả các capability (business làm gì) mà không giải thích các capability được hiện thực ra sao. Từ góc nhìn kỹ thuật, subdomain biểu diễn các tập use case gắn kết: dùng cùng một mô hình của business domain, làm việc trên cùng dữ liệu hoặc dữ liệu liên quan chặt chẽ, và có quan hệ chức năng mạnh. Thay đổi yêu cầu nghiệp vụ của một use case nhiều khả năng ảnh hưởng đến các use case khác, như trong Hình 14-11.

![Hình 14-11. Subdomain](images/14-microservices/fig-11.png)

*Hình 14-11. Subdomain*

Độ mịn của subdomain và trọng tâm vào chức năng (cái gì, thay vì như thế nào) khiến subdomain tự nhiên là các deep module. Mô tả của subdomain (function) đóng gói các chi tiết hiện thực phức tạp hơn (logic). Bản chất gắn kết của các use case trong một subdomain cũng đảm bảo độ sâu của module thu được. Trong nhiều trường hợp, tách chúng ra sẽ cho public interface phức tạp hơn và do đó module nông hơn. Tất cả những điều này khiến subdomain là ranh giới an toàn để thiết kế microservices.

Cho microservices khớp với subdomain là một heuristic an toàn, cho ra giải pháp tối ưu với đa số microservices. Dẫu vậy, sẽ có trường hợp các ranh giới khác hiệu quả hơn; ví dụ, giữ ở ranh giới ngôn ngữ rộng hơn của bounded context, hoặc, do các yêu cầu phi chức năng, chọn một aggregate làm microservice. Giải pháp không chỉ phụ thuộc vào business domain mà còn vào cơ cấu tổ chức, chiến lược kinh doanh và yêu cầu phi chức năng. Như đã bàn ở Chương 11, điều tối quan trọng là liên tục điều chỉnh kiến trúc và thiết kế phần mềm theo những thay đổi của môi trường.

## Thu gọn public interface của microservices

Ngoài việc tìm ranh giới service, domain-driven design còn giúp làm service sâu hơn. Phần này trình bày cách pattern open-host service và anticorruption layer có thể đơn giản hóa public interface của microservices.

### Open-host service

Open-host service tách mô hình business domain của bounded context khỏi mô hình dùng để tích hợp với các thành phần khác của hệ thống, như trong Hình 14-12.

Đưa vào mô hình hướng tích hợp, tức published language, làm giảm global complexity của hệ thống. Thứ nhất, nó cho phép ta phát triển phần hiện thực của service mà không ảnh hưởng đến consumer: mô hình hiện thực mới có thể được dịch sang published language hiện có. Thứ hai, published language để lộ một mô hình tiết chế hơn. Nó được thiết kế xoay quanh nhu cầu tích hợp. Nó đóng gói độ phức tạp của phần hiện thực vốn không liên quan đến consumer của service. Ví dụ, nó có thể để lộ ít dữ liệu hơn và theo một mô hình tiện lợi hơn cho consumer.

Có public interface (function) đơn giản hơn trên cùng phần hiện thực (logic) làm service “sâu” hơn và góp phần tạo nên thiết kế microservice hiệu quả hơn.

![Hình 14-12. Tích hợp các service qua published language](images/14-microservices/fig-12.png)

*Hình 14-12. Tích hợp các service qua published language*

### Anticorruption layer

Pattern anticorruption layer (ACL) hoạt động theo chiều ngược lại. Nó giảm độ phức tạp của việc tích hợp service với các bounded context khác. Theo truyền thống, anticorruption layer thuộc về bounded context mà nó bảo vệ. Tuy nhiên, như đã bàn ở Chương 9, ý tưởng này có thể được đẩy xa hơn và hiện thực thành một service độc lập.

ACL service trong Hình 14-13 làm giảm cả local complexity của bounded context tiêu thụ lẫn global complexity của hệ thống. Độ phức tạp nghiệp vụ của bounded context tiêu thụ được tách khỏi độ phức tạp tích hợp. Phần sau được chuyển sang ACL service. Vì bounded context tiêu thụ làm việc với một mô hình tiện lợi hơn, hướng tích hợp, public interface của nó được thu gọn: nó không phản ánh độ phức tạp tích hợp mà service sản xuất để lộ ra.

![Hình 14-13. Anticorruption layer dưới dạng một service độc lập](images/14-microservices/fig-13.png)

*Hình 14-13. Anticorruption layer dưới dạng một service độc lập*

## Kết luận

Về lịch sử, phong cách kiến trúc dựa trên microservice gắn bó sâu sắc với domain-driven design, đến mức thuật ngữ *microservice* và *bounded context* thường được dùng thay thế cho nhau. Trong chương này, ta đã phân tích mối liên hệ giữa hai khái niệm và thấy rằng chúng không phải là một.

Mọi microservices đều là bounded context, nhưng không phải mọi bounded context đều nhất thiết là microservices. Về bản chất, microservice định nghĩa ranh giới hợp lệ nhỏ nhất của một service, còn bounded context bảo vệ tính nhất quán của mô hình bên trong và biểu diễn ranh giới hợp lệ rộng nhất. Định nghĩa ranh giới rộng hơn bounded context sẽ cho ra big ball of mud, còn ranh giới nhỏ hơn microservices sẽ dẫn đến distributed big ball of mud.

Tuy vậy, mối liên hệ giữa microservices và domain-driven design rất chặt chẽ. Ta đã thấy cách dùng công cụ domain-driven design để thiết kế ranh giới microservice hiệu quả.

Ở Chương 15, ta sẽ tiếp tục bàn về kiến trúc hệ thống cấp cao nhưng từ một góc nhìn khác: tích hợp bất đồng bộ qua event-driven architecture. Bạn sẽ học cách tận dụng các loại event message khác nhau để tối ưu thêm ranh giới của microservices.

## Bài tập

1. Quan hệ giữa bounded context và microservices là gì?
  - a. Mọi microservices đều là bounded context.
  - b. Mọi bounded context đều là microservices.
  - c. Microservices và bounded context là hai thuật ngữ khác nhau cho cùng một khái niệm.
  - d. Microservices và bounded context là hai khái niệm hoàn toàn khác nhau và không thể so sánh.
2. Phần nào của microservice nên “micro”?
  - a. Số pizza cần để nuôi đội hiện thực microservices; tức dùng nguyên tắc “two pizza” để thiết kế ranh giới service.
  - b. Số dòng code cần để hiện thực chức năng của service. Vì metric này không quan tâm độ rộng của dòng, nên ưu tiên hiện thực microservices trên màn hình siêu rộng.
  - c. Khía cạnh quan trọng nhất khi thiết kế hệ thống dựa trên microservices là có middleware và các thành phần hạ tầng khác thân thiện với microservices, tốt nhất là từ các vendor được chứng nhận microservices.
  - d. Kiến thức về business domain và những điều tinh vi của nó được để lộ qua ranh giới service và phản ánh bởi public interface của nó.
3. Ranh giới thành phần an toàn là gì?
  - a. Ranh giới rộng hơn bounded context.
  - b. Ranh giới hẹp hơn microservices.
  - c. Ranh giới nằm giữa bounded context (rộng nhất) và microservices (hẹp nhất).
4. Cho microservices khớp với ranh giới của aggregate có phải quyết định thiết kế tốt không?
  - a. Có, aggregate luôn tạo nên microservices đúng đắn.
  - b. Không, không bao giờ nên để aggregate lộ ra thành microservice riêng.
  - c. Không thể tạo microservice từ một aggregate duy nhất.
  - d. Quyết định phụ thuộc vào business domain.

**Chú thích**

[1] Reference model for service-oriented architecture v1.0. (n.d.). Retrieved June 14, 2021, from [OASIS](https://oreil.ly/IXhpG).
