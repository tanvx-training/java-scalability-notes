# Chương 10. Heuristic thiết kế

“Còn tùy” là câu trả lời đúng cho hầu hết mọi câu hỏi trong kỹ thuật phần mềm, nhưng không thực sự thiết thực. Trong chương này, ta sẽ khám phá “còn tùy” vào điều gì.

Ở Phần I của cuốn sách, bạn đã học các công cụ domain-driven design để phân tích business domain và đưa ra quyết định thiết kế strategic. Ở Phần II, ta đã khảo sát các tactical design pattern: những cách khác nhau để hiện thực business logic, tổ chức kiến trúc hệ thống và thiết lập giao tiếp giữa các thành phần của hệ thống. Chương này bắc cầu giữa Phần I và Phần II. Bạn sẽ học các heuristic để áp dụng công cụ phân tích nhằm dẫn dắt các quyết định thiết kế phần mềm khác nhau: tức là thiết kế (phần mềm) được dẫn dắt bởi (business) domain.

Nhưng trước hết, vì chương này nói về heuristic thiết kế, hãy bắt đầu bằng việc định nghĩa thuật ngữ *heuristic*.

## Heuristic

Heuristic không phải quy tắc cứng nhắc được đảm bảo và chứng minh toán học là đúng trong 100% trường hợp. Đúng hơn, nó là quy tắc kinh nghiệm: không đảm bảo hoàn hảo, nhưng đủ cho mục tiêu trước mắt. Nói cách khác, dùng heuristic là một cách giải quyết vấn đề hiệu quả, bỏ qua nhiễu vốn có trong nhiều tín hiệu, thay vào đó tập trung vào các “lực áp đảo” được phản ánh trong những tín hiệu quan trọng nhất.[1]

Các heuristic trình bày trong chương này tập trung vào những đặc tính thiết yếu của các business domain khác nhau và vào bản chất của các vấn đề mà các quyết định thiết kế giải quyết.

## Bounded context

Như bạn còn nhớ ở Chương 3, cả ranh giới rộng lẫn hẹp đều có thể khớp với định nghĩa một bounded context hợp lệ bao chứa một ubiquitous language nhất quán. Nhưng kích thước tối ưu của một bounded context là gì? Câu hỏi này đặc biệt quan trọng khi người ta thường đánh đồng bounded context với microservice.[2]

Ta có nên luôn cố đạt bounded context nhỏ nhất có thể không? Như bạn tôi Nick Tune nói:

*Có nhiều heuristic hữu ích và giàu gợi mở để xác định ranh giới của một service. Kích thước là một trong những heuristic ít hữu ích nhất.*

Thay vì biến mô hình thành hàm của kích thước mong muốn (tối ưu cho bounded context nhỏ), làm ngược lại hiệu quả hơn nhiều: coi kích thước của bounded context là hàm của mô hình mà nó bao chứa.

Những thay đổi phần mềm ảnh hưởng đến nhiều bounded context rất tốn kém và đòi hỏi nhiều phối hợp, đặc biệt khi các bounded context bị ảnh hưởng do các đội khác nhau hiện thực. Những thay đổi không được đóng gói trong một bounded context duy nhất như vậy cho thấy thiết kế ranh giới context kém hiệu quả. Đáng tiếc, refactor ranh giới bounded context là việc tốn kém, và trong nhiều trường hợp, các ranh giới kém hiệu quả bị bỏ mặc và rốt cuộc tích tụ technical debt (xem Hình 10-1).

![Hình 10-1. Một thay đổi ảnh hưởng đến nhiều bounded context](images/10-design-heuristics/fig-01.png)

*Hình 10-1. Một thay đổi ảnh hưởng đến nhiều bounded context*

Những thay đổi làm mất hiệu lực ranh giới bounded context thường xảy ra khi business domain chưa được hiểu rõ hoặc yêu cầu nghiệp vụ thay đổi thường xuyên. Như đã học ở Chương 1, cả tính biến động lẫn sự bất định đều là đặc tính của core subdomain, nhất là ở giai đoạn đầu hiện thực. Ta có thể dùng điều này làm heuristic để thiết kế ranh giới bounded context.

Ranh giới bounded context rộng, hay ranh giới bao chứa nhiều subdomain, khiến việc sai về ranh giới hoặc mô hình của các subdomain bên trong an toàn hơn. Refactor ranh giới logic rẻ hơn đáng kể so với refactor ranh giới vật lý. Do đó, khi thiết kế bounded context, hãy bắt đầu với ranh giới rộng. Nếu cần, phân rã ranh giới rộng thành các ranh giới nhỏ hơn khi bạn tích lũy thêm domain knowledge.

Heuristic này áp dụng chủ yếu cho các bounded context bao chứa core subdomain, vì cả generic lẫn supporting subdomain đều được công thức hóa nhiều hơn và ít biến động hơn nhiều. Khi tạo một bounded context chứa core subdomain, bạn có thể tự bảo vệ trước những thay đổi không lường trước bằng cách đưa vào cả các subdomain khác mà core subdomain tương tác nhiều nhất. Đó có thể là các core subdomain khác, hay thậm chí supporting và generic subdomain, như trong Hình 10-2.

![Hình 10-2. Ranh giới bounded context rộng](images/10-design-heuristics/fig-02.png)

*Hình 10-2. Ranh giới bounded context rộng*

## Các pattern hiện thực business logic

Ở Chương 5–7, nơi ta bàn chi tiết về business logic, bạn đã học bốn cách khác nhau để mô hình hóa business logic: các pattern transaction script, active record, domain model và event-sourced domain model.

Cả transaction script lẫn active record đều phù hợp hơn với các subdomain có business logic đơn giản: ví dụ supporting subdomain, hoặc tích hợp giải pháp của bên thứ ba cho một generic subdomain. Khác biệt giữa hai pattern là độ phức tạp của cấu trúc dữ liệu. Pattern transaction script có thể dùng cho cấu trúc dữ liệu đơn giản, còn pattern active record giúp đóng gói việc ánh xạ cấu trúc dữ liệu phức tạp sang database bên dưới.

Domain model và biến thể của nó, event-sourced domain model, phù hợp với các subdomain có business logic phức tạp: core subdomain. Những core subdomain xử lý giao dịch tiền tệ, bị pháp luật bắt buộc cung cấp audit log, hoặc đòi hỏi phân tích sâu hành vi của hệ thống thì nên dùng event-sourced domain model.

Với tất cả những điều trên, một heuristic hiệu quả để chọn pattern hiện thực business logic phù hợp là đặt các câu hỏi sau:

- Subdomain có theo dõi tiền hoặc giao dịch tiền tệ khác, hay phải cung cấp audit log nhất quán, hay doanh nghiệp yêu cầu phân tích sâu hành vi của nó không? Nếu có, dùng event-sourced domain model. Nếu không...
- Business logic của subdomain có phức tạp không? Nếu có, hiện thực domain model. Nếu không...
- Subdomain có cấu trúc dữ liệu phức tạp không? Nếu có, dùng pattern active record. Nếu không...
- Hiện thực transaction script.

Vì có quan hệ chặt giữa độ phức tạp của subdomain và loại của nó, ta có thể trực quan hóa các heuristic bằng một decision tree dẫn dắt bởi domain, như trong Hình 10-3.

![Hình 10-3. Decision tree chọn pattern hiện thực business logic](images/10-design-heuristics/fig-03.png)

*Hình 10-3. Decision tree chọn pattern hiện thực business logic*

Ta có thể dùng một heuristic khác để định nghĩa khác biệt giữa business logic phức tạp và đơn giản. Đường phân chia giữa hai loại này không quá sắc nét, nhưng hữu ích. Nhìn chung, business logic phức tạp bao gồm các business rule, invariant và thuật toán rắc rối. Cách tiếp cận đơn giản chủ yếu xoay quanh việc kiểm tra hợp lệ đầu vào. Một heuristic khác để đánh giá độ phức tạp liên quan đến độ phức tạp của chính ubiquitous language. Nó chủ yếu mô tả các thao tác CRUD, hay mô tả các business process và quy tắc phức tạp hơn?

Quyết định pattern hiện thực business logic theo độ phức tạp của business logic và cấu trúc dữ liệu của nó là một cách kiểm chứng giả định của bạn về loại subdomain. Giả sử bạn coi nó là core subdomain, nhưng pattern tốt nhất lại là active record hoặc transaction script. Hoặc giả sử cái bạn tin là supporting subdomain lại cần domain model hay event-sourced domain model; khi đó, đây là cơ hội tuyệt vời để xem lại giả định về subdomain và business domain nói chung. Hãy nhớ, lợi thế cạnh tranh của core subdomain không nhất thiết mang tính kỹ thuật.

## Architectural pattern

Ở Chương 8, bạn đã học ba architectural pattern: layered architecture, ports & adapters và CQRS.

Biết pattern hiện thực business logic dự định dùng thì việc chọn architectural pattern trở nên đơn giản:

- Event-sourced domain model đòi hỏi CQRS. Nếu không, hệ thống sẽ cực kỳ hạn chế về lựa chọn truy vấn dữ liệu, chỉ lấy được một instance theo ID của nó.
- Domain model đòi hỏi kiến trúc ports & adapters. Nếu không, layered architecture khiến khó làm cho aggregate và value object không biết gì về persistence.
- Pattern active record đi kèm tốt nhất với layered architecture có thêm application (service) layer. Layer này dành cho logic điều khiển các active record.
- Pattern transaction script có thể được hiện thực với layered architecture tối giản, chỉ gồm ba layer.

Ngoại lệ duy nhất của các heuristic trên là pattern CQRS. CQRS có thể có lợi không chỉ cho event-sourced domain model mà cho mọi pattern khác nếu subdomain đòi hỏi biểu diễn dữ liệu của nó bằng nhiều mô hình lưu trữ.

Hình 10-4 cho thấy decision tree chọn architectural pattern dựa trên các heuristic này.

![Hình 10-4. Decision tree chọn architectural pattern](images/10-design-heuristics/fig-04.png)

*Hình 10-4. Decision tree chọn architectural pattern*

## Testing strategy

Hiểu biết về cả pattern hiện thực business logic lẫn architectural pattern có thể dùng làm heuristic để chọn testing strategy cho codebase. Hãy xem ba testing strategy trong Hình 10-5.

![Hình 10-5. Các testing strategy](images/10-design-heuristics/fig-05.png)

*Hình 10-5. Các testing strategy*

Khác biệt giữa các testing strategy trong hình là mức độ nhấn mạnh vào các loại test: unit, integration và end-to-end. Hãy phân tích từng chiến lược và bối cảnh nên dùng mỗi pattern.

### Testing pyramid

Testing pyramid cổ điển nhấn mạnh unit test, ít integration test hơn và ít end-to-end test hơn nữa. Cả hai biến thể của pattern domain model phù hợp nhất với testing pyramid. Aggregate và value object là những unit hoàn hảo để test business logic hiệu quả.

### Testing diamond

Testing diamond tập trung nhiều nhất vào integration test. Khi dùng pattern active record, theo định nghĩa, business logic của hệ thống trải trên cả service layer lẫn business logic layer. Do đó, để tập trung vào việc tích hợp hai layer, testing diamond là lựa chọn hiệu quả hơn.

### Testing pyramid đảo ngược

Testing pyramid đảo ngược dành sự chú ý nhiều nhất cho end-to-end test: kiểm chứng workflow của ứng dụng từ đầu đến cuối. Cách tiếp cận này phù hợp nhất với các codebase hiện thực pattern transaction script: business logic đơn giản và số layer tối thiểu, khiến việc kiểm chứng luồng end-to-end của hệ thống hiệu quả hơn.

Hình 10-6 cho thấy decision tree chọn testing strategy.

![Hình 10-6. Decision tree chọn testing strategy](images/10-design-heuristics/fig-06.png)

*Hình 10-6. Decision tree chọn testing strategy*

## Tactical design decision tree

Các heuristic về business logic pattern, architectural pattern và testing strategy có thể được hợp nhất và tóm tắt bằng một tactical design decision tree, như mô tả trong Hình 10-7.

![Hình 10-7. Tactical design decision tree](images/10-design-heuristics/fig-07.png)

*Hình 10-7. Tactical design decision tree*

Như bạn thấy, xác định loại subdomain và đi theo decision tree cho bạn điểm khởi đầu vững chắc để đưa ra các quyết định thiết kế thiết yếu. Dù vậy, cần nhắc lại đây là các heuristic, không phải quy tắc cứng nhắc. Mọi quy tắc đều có ngoại lệ, huống hồ heuristic, vốn theo định nghĩa không nhằm đúng trong 100% trường hợp.

Decision tree này dựa trên sở thích của tôi là dùng công cụ đơn giản, và chỉ viện đến các pattern nâng cao (domain model, event-sourced domain model, CQRS, v.v.) khi thật sự cần thiết. Mặt khác, tôi đã gặp những đội có nhiều kinh nghiệm hiện thực event-sourced domain model và do đó dùng nó cho mọi subdomain. Với họ, cách đó đơn giản hơn dùng các pattern khác nhau. Tôi có thể khuyên cách này cho tất cả mọi người không? Dĩ nhiên là không. Ở những công ty tôi từng làm việc hoặc tư vấn, cách tiếp cận dựa trên heuristic hiệu quả hơn dùng cùng một giải pháp cho mọi vấn đề.

Rốt cuộc, nó tùy vào bối cảnh cụ thể của bạn. Hãy dùng decision tree trong Hình 10-7, cùng các heuristic thiết kế làm nền cho nó, làm nguyên tắc dẫn đường, nhưng không thay thế tư duy phản biện. Nếu bạn thấy các heuristic khác phù hợp hơn, cứ thoải mái thay đổi các nguyên tắc dẫn đường hoặc xây decision tree của riêng mình.

## Kết luận

Chương này kết nối Phần I và II của cuốn sách thành một khung ra quyết định dựa trên heuristic. Bạn đã học cách áp dụng hiểu biết về business domain và các subdomain của nó để dẫn dắt quyết định kỹ thuật: chọn ranh giới bounded context an toàn, mô hình hóa business logic của ứng dụng, và xác định architectural pattern cần thiết để điều phối tương tác giữa các thành phần bên trong mỗi bounded context. Cuối cùng, ta rẽ sang một chủ đề khác vốn thường gây tranh cãi sôi nổi (loại test nào quan trọng hơn) và dùng cùng khung đó để ưu tiên các loại test theo business domain.

Đưa ra quyết định thiết kế là quan trọng, nhưng còn quan trọng hơn là kiểm chứng tính đúng đắn của các quyết định theo thời gian. Ở chương sau, ta sẽ chuyển sang giai đoạn kế tiếp của vòng đời thiết kế phần mềm: sự tiến hóa của các quyết định thiết kế.

## Bài tập

1. Giả sử bạn đang hiện thực hệ thống quản lý vòng đời ticket của WolfDesk (xem Lời nói đầu). Đó là core subdomain đòi hỏi phân tích sâu hành vi để thuật toán có thể được tối ưu thêm theo thời gian. Chiến lược ban đầu của bạn để hiện thực business logic và kiến trúc của thành phần là gì? Testing strategy của bạn là gì?
  - a. Domain model, kiến trúc CQRS và testing strategy tập trung vào unit test.
  - b. Active record, layered architecture và testing strategy tập trung vào integration test.
  - c. Domain model, ports & adapters và testing strategy tập trung vào unit test.
  - d. Event-sourced domain model, kiến trúc CQRS và testing strategy tập trung vào unit test.
2. Quyết định thiết kế của bạn cho module quản lý ca làm việc của agent hỗ trợ ở WolfDesk (supporting subdomain) là gì?
  - a. Active record, layered architecture, integration test.
  - b. Domain model, ports & adapters, unit test.
  - c. Domain model, CQRS, unit test.
  - d. Event-sourced domain model, CQRS, unit test.
3. Để đơn giản hóa việc quản lý ca làm của agent, bạn muốn dùng một nhà cung cấp bên ngoài về ngày lễ của các khu vực địa lý khác nhau. Quy trình hoạt động bằng cách định kỳ gọi nhà cung cấp bên ngoài và lấy ngày, tên của các ngày lễ sắp tới. Bạn sẽ dùng business logic pattern và architectural pattern nào để hiện thực việc tích hợp? Bạn sẽ test nó thế nào?
  - a. Domain model, ports & adapters, integration test.
  - b. Domain model, CQRS, unit test.
  - c. Event-sourced domain model, CQRS, unit test.
  - d. Transaction script, layered architecture, end-to-end test.
4. Dựa trên kinh nghiệm của bạn, những khía cạnh nào khác của quy trình phát triển phần mềm có thể được đưa vào decision tree dựa trên heuristic trình bày trong chương này?

**Chú thích**

[1] Gigerenzer, G., Todd, P. M., & ABC Research Group (Research Group, Max Planck Institute, Germany). (1999). *Simple Heuristics That Make Us Smart*. New York: Oxford University Press.

[2] Chương 11 dành riêng cho sự tương tác giữa bounded context và microservice.
