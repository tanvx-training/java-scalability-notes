# Chương 3. Quản lý độ phức tạp của Domain

Như bạn đã thấy ở chương trước, để bảo đảm dự án thành công, điều then chốt là phải phát triển một ubiquitous language mà mọi stakeholder, từ kỹ sư phần mềm đến domain expert, có thể dùng để giao tiếp. Ngôn ngữ đó nên phản ánh mental model của domain expert về cách vận hành bên trong và các nguyên lý nền tảng của business domain.

Vì mục tiêu của chúng ta là dùng ubiquitous language để dẫn dắt các quyết định thiết kế phần mềm, ngôn ngữ phải rõ ràng và nhất quán. Nó phải không có sự mơ hồ, giả định ngầm và chi tiết thừa. Tuy nhiên, ở quy mô tổ chức, bản thân mental model của các domain expert có thể không nhất quán. Những domain expert khác nhau có thể dùng những mô hình khác nhau cho cùng một business domain. Hãy xem một ví dụ.

## Các mô hình không nhất quán

Trở lại ví dụ công ty telemarketing ở Chương 2. Phòng marketing của công ty tạo ra các lead thông qua quảng cáo trực tuyến. Phòng kinh doanh (sales) phụ trách chào mời khách hàng tiềm năng mua sản phẩm hoặc dịch vụ; chuỗi này được thể hiện trong Hình 3-1.

![Hình 3-1. Business domain ví dụ: công ty telemarketing](images/03-managing-domain-complexity/fig-01.png)

*Hình 3-1. Business domain ví dụ: công ty telemarketing*

Xem xét ngôn ngữ của các domain expert cho thấy một điều kỳ lạ. Thuật ngữ *lead* có nghĩa khác nhau ở phòng marketing và phòng kinh doanh:

- **Phòng marketing**: Với người làm marketing, một lead là một thông báo rằng có ai đó quan tâm đến một trong các sản phẩm. Sự kiện nhận được thông tin liên hệ của khách hàng tiềm năng được xem là một lead.
- **Phòng kinh doanh**: Trong ngữ cảnh của phòng kinh doanh, lead là một entity phức tạp hơn nhiều. Nó đại diện cho toàn bộ vòng đời của quy trình bán hàng. Nó không chỉ là một sự kiện đơn thuần mà là một quy trình kéo dài (long-running process).

Vậy chúng ta hình thành ubiquitous language thế nào trong trường hợp công ty telemarketing này?

Một mặt, ta biết ubiquitous language phải nhất quán: mỗi thuật ngữ nên có một nghĩa. Mặt khác, ta biết ubiquitous language phải phản ánh mental model của domain expert. Trong trường hợp này, mental model về “lead” không nhất quán giữa các domain expert ở phòng kinh doanh và phòng marketing.

Sự mơ hồ này không gây nhiều khó khăn trong giao tiếp giữa người với người. Quả thật, giao tiếp giữa những người thuộc các phòng ban khác nhau có thể khó hơn, nhưng con người đủ dễ dàng suy ra nghĩa chính xác từ ngữ cảnh của cuộc trao đổi.

Tuy nhiên, biểu diễn một mô hình business domain phân kỳ như vậy trong phần mềm thì khó hơn. Mã nguồn không xử lý tốt sự mơ hồ. Nếu mang mô hình phức tạp của phòng kinh doanh vào marketing, nó sẽ đưa độ phức tạp vào chỗ không cần thiết, với nhiều chi tiết và hành vi hơn hẳn những gì người làm marketing cần để tối ưu chiến dịch quảng cáo. Còn nếu cố đơn giản hóa mô hình bán hàng theo thế giới quan của marketing, nó sẽ không đáp ứng được nhu cầu của subdomain bán hàng, vì quá đơn sơ để quản lý và tối ưu quy trình bán hàng. Trường hợp đầu ta có giải pháp bị overengineering, trường hợp sau là under-engineering.

Làm sao giải thế tiến thoái lưỡng nan (catch-22) này?

Giải pháp truyền thống là thiết kế một mô hình duy nhất có thể dùng cho mọi loại vấn đề. Những mô hình như vậy dẫn đến các sơ đồ quan hệ thực thể (ERD) khổng lồ trải kín cả bức tường văn phòng. Hình 3-2 có phải một mô hình hiệu quả không?

![Hình 3-2. Sơ đồ quan hệ thực thể ở quy mô toàn doanh nghiệp](images/03-managing-domain-complexity/fig-02.png)

*Hình 3-2. Sơ đồ quan hệ thực thể ở quy mô toàn doanh nghiệp*

Như người ta vẫn nói, “cái gì cũng biết nhưng chẳng tinh cái gì”. Những mô hình như vậy được kỳ vọng phù hợp cho mọi thứ nhưng rốt cuộc chẳng hiệu quả cho việc gì. Dù làm gì, bạn cũng luôn đối mặt với độ phức tạp: độ phức tạp của việc lọc bỏ chi tiết thừa, độ phức tạp của việc tìm ra cái bạn thực sự cần, và quan trọng nhất, độ phức tạp của việc giữ dữ liệu ở trạng thái nhất quán.

Một giải pháp khác là thêm tiền tố định nghĩa ngữ cảnh vào thuật ngữ gây vấn đề: “marketing lead” và “sales lead”. Cách này cho phép hiện thực cả hai mô hình trong code. Tuy nhiên, nó có hai nhược điểm chính. Thứ nhất, nó tạo tải nhận thức (cognitive load). Khi nào dùng mô hình nào? Bản triển khai của các mô hình xung đột càng gần nhau thì càng dễ nhầm. Thứ hai, bản triển khai của mô hình sẽ không khớp với ubiquitous language. Không ai dùng các tiền tố đó khi trò chuyện. Con người không cần thông tin thừa này; họ có thể dựa vào ngữ cảnh cuộc trò chuyện.

Hãy chuyển sang pattern của domain-driven design để xử lý những kịch bản như thế: pattern bounded context.

## Bounded Context là gì?

Giải pháp trong domain-driven design rất đơn giản: chia ubiquitous language thành nhiều ngôn ngữ nhỏ hơn, rồi gán mỗi ngôn ngữ vào ngữ cảnh tường minh mà nó được áp dụng: *bounded context* (ngữ cảnh giới hạn) của nó.

Trong ví dụ trên, ta có thể xác định hai bounded context: marketing và sales. Thuật ngữ *lead* tồn tại trong cả hai bounded context, như Hình 3-3. Chừng nào nó chỉ mang một nghĩa trong mỗi bounded context, thì mỗi ubiquitous language ở mức mịn đó nhất quán và đi theo mental model của domain expert.

![Hình 3-3. Xử lý sự không nhất quán trong ubiquitous language bằng cách chia nó thành các bounded context](images/03-managing-domain-complexity/fig-03.png)

*Hình 3-3. Xử lý sự không nhất quán trong ubiquitous language bằng cách chia nó thành các bounded context*

Theo một nghĩa nào đó, xung đột thuật ngữ và các ngữ cảnh ngầm là phần cố hữu của bất kỳ doanh nghiệp đủ lớn nào. Với pattern bounded context, các ngữ cảnh được mô hình hóa thành một phần tường minh và không thể tách rời của business domain.

### Ranh giới mô hình

Như đã bàn ở chương trước, mô hình không phải bản sao của thế giới thực mà là một cấu trúc giúp ta hiểu một hệ thống phức tạp. Vấn đề mà nó được kỳ vọng giải quyết là phần cố hữu của mô hình: mục đích của nó. Mô hình không thể tồn tại mà không có ranh giới; nó sẽ phình ra thành bản sao của thế giới thực. Điều đó khiến việc xác định ranh giới của mô hình, tức các bounded context của nó, là phần nội tại của quá trình mô hình hóa.

Trở lại ví dụ bản đồ như là mô hình. Ta thấy mỗi bản đồ có ngữ cảnh cụ thể riêng: hàng không, hàng hải, địa hình, tàu điện ngầm, v.v. Bản đồ chỉ hữu ích và nhất quán trong phạm vi mục đích cụ thể của nó.

Cũng như bản đồ tàu điện ngầm vô dụng cho hàng hải, ubiquitous language trong một bounded context có thể hoàn toàn không liên quan đến phạm vi của bounded context khác. Bounded context xác định phạm vi áp dụng của một ubiquitous language và của mô hình mà nó đại diện. Chúng cho phép định nghĩa những mô hình riêng biệt theo các problem domain khác nhau. Nói cách khác, bounded context là ranh giới nhất quán (consistency boundary) của ubiquitous language. Thuật ngữ, nguyên tắc và business rule của một ngôn ngữ chỉ nhất quán bên trong bounded context của nó.

### Ubiquitous Language được tinh chỉnh

Bounded context cho phép ta hoàn thiện định nghĩa về ubiquitous language. Ubiquitous language *không* “phổ quát” (ubiquitous) theo nghĩa phải được dùng và áp dụng ở “khắp nơi” trong tổ chức. Ubiquitous language *không* phải là ngôn ngữ toàn cầu.

Thay vào đó, ubiquitous language chỉ phổ quát trong ranh giới bounded context của nó. Ngôn ngữ tập trung vào việc mô tả chỉ mô hình nằm trong bounded context đó. Cũng như mô hình không thể tồn tại nếu không có vấn đề mà nó cần giải, ubiquitous language không thể được định nghĩa hay sử dụng nếu thiếu ngữ cảnh áp dụng tường minh.

### Phạm vi của một Bounded Context

Ví dụ ở đầu chương đã cho thấy một ranh giới cố hữu của business domain. Các domain expert khác nhau có những mental model xung đột về cùng một business entity. Để mô hình hóa business domain, ta phải chia mô hình và định nghĩa một ngữ cảnh áp dụng chặt chẽ cho mỗi mô hình mịn: bounded context của nó.

Tính nhất quán của ubiquitous language chỉ giúp xác định ranh giới rộng nhất của ngôn ngữ đó. Nó không thể lớn hơn nữa, vì khi đó sẽ có các mô hình và thuật ngữ không nhất quán. Tuy nhiên, ta vẫn có thể phân rã tiếp các mô hình thành những bounded context còn nhỏ hơn, như Hình 3-4.

![Hình 3-4. Các bounded context nhỏ hơn](images/03-managing-domain-complexity/fig-04.png)

*Hình 3-4. Các bounded context nhỏ hơn*

Xác định phạm vi của một ubiquitous language, tức bounded context của nó, là một quyết định thiết kế chiến lược. Ranh giới có thể rộng, đi theo các ngữ cảnh cố hữu của business domain, hoặc hẹp, chia business domain thành các problem domain nhỏ hơn nữa.

Kích thước của bounded context, tự nó, không phải yếu tố quyết định. Mô hình không nhất thiết phải lớn hay nhỏ. Mô hình cần phải hữu ích. Ranh giới của ubiquitous language càng rộng thì càng khó giữ nó nhất quán. Chia một ubiquitous language lớn thành các problem domain nhỏ hơn, dễ quản lý hơn có thể có lợi, nhưng cố làm bounded context thật nhỏ cũng có thể phản tác dụng. Chúng càng nhỏ thì thiết kế càng phát sinh nhiều chi phí tích hợp.

Vì vậy, quyết định bounded context nên lớn đến đâu cần dựa vào problem domain cụ thể. Đôi khi dùng ranh giới rộng sẽ rõ ràng hơn, lúc khác phân rã tiếp lại hợp lý hơn.

Các lý do để tách những bounded context mịn hơn ra khỏi một context lớn gồm việc thành lập các đội kỹ thuật phần mềm mới hoặc đáp ứng một số yêu cầu phi chức năng của hệ thống; ví dụ, khi bạn cần tách vòng đời phát triển của một số thành phần vốn nằm trong cùng một bounded context. Một lý do phổ biến khác để tách một chức năng là khả năng scale nó độc lập với phần chức năng còn lại của bounded context.

Do đó, hãy giữ các mô hình hữu ích và căn kích thước bounded context theo nhu cầu kinh doanh và các ràng buộc tổ chức của bạn. Một điều cần dè chừng là tách một chức năng gắn kết thành nhiều bounded context. Sự chia cắt như vậy sẽ cản trở khả năng phát triển mỗi context một cách độc lập. Thay vào đó, cùng những yêu cầu nghiệp vụ và thay đổi sẽ đồng thời ảnh hưởng đến các bounded context và đòi hỏi deploy đồng thời các thay đổi. Để tránh kiểu phân rã kém hiệu quả này, hãy dùng quy tắc kinh nghiệm ta đã bàn ở Chương 1 để tìm subdomain: xác định các tập use case gắn kết thao tác trên cùng dữ liệu, và tránh phân rã chúng thành nhiều bounded context.

Chúng ta sẽ bàn tiếp chủ đề liên tục tối ưu ranh giới bounded context ở Chương 8 và 10.

## Bounded Context so với Subdomain

Ở Chương 2, ta đã thấy business domain gồm nhiều subdomain. Cho đến giờ trong chương này, ta khám phá ý niệm phân rã business domain thành một tập các problem domain mịn, tức bounded context. Thoạt nhìn, hai phương pháp phân rã business domain này có vẻ thừa nhau. Tuy nhiên không phải vậy. Hãy xem vì sao ta cần cả hai loại ranh giới.

### Subdomain

Để hiểu chiến lược kinh doanh của công ty, ta phải phân tích business domain của nó. Theo phương pháp luận domain-driven design, giai đoạn phân tích bao gồm việc xác định các subdomain khác nhau (core, supporting và generic). Đó là cách tổ chức vận hành và hoạch định chiến lược cạnh tranh.

Như đã học ở Chương 1, một subdomain giống như một tập use case liên quan lẫn nhau. Các use case được xác định bởi business domain và các yêu cầu của hệ thống. Là kỹ sư phần mềm, chúng ta không định nghĩa yêu cầu; đó là trách nhiệm của phía kinh doanh. Thay vào đó, chúng ta phân tích business domain để xác định các subdomain.

### Bounded Context

Bounded context thì ngược lại, là thứ được thiết kế. Chọn ranh giới mô hình là một quyết định thiết kế chiến lược. Chúng ta quyết định cách chia business domain thành các problem domain nhỏ hơn, dễ quản lý hơn.

### Sự tương tác giữa Subdomain và Bounded Context

Về lý thuyết, dù không thực tế, một mô hình duy nhất có thể trải khắp toàn bộ business domain. Chiến lược này có thể ổn với một hệ thống nhỏ, như Hình 3-5.

![Hình 3-5. Bounded context nguyên khối](images/03-managing-domain-complexity/fig-05.png)

*Hình 3-5. Bounded context nguyên khối*

Khi các mô hình xung đột xuất hiện, ta có thể đi theo mental model của domain expert và phân rã hệ thống thành các bounded context, như Hình 3-6.

![Hình 3-6. Bounded context được dẫn dắt bởi tính nhất quán của ubiquitous language](images/03-managing-domain-complexity/fig-06.png)

*Hình 3-6. Bounded context được dẫn dắt bởi tính nhất quán của ubiquitous language*

Nếu các mô hình vẫn lớn và khó bảo trì, ta có thể phân rã tiếp thành các bounded context nhỏ hơn; ví dụ, mỗi subdomain một bounded context, như Hình 3-7.

![Hình 3-7. Bounded context khớp với ranh giới subdomain](images/03-managing-domain-complexity/fig-07.png)

*Hình 3-7. Bounded context khớp với ranh giới subdomain*

Dù theo cách nào, đây cũng là một quyết định thiết kế. Chúng ta thiết kế các ranh giới đó như một phần của giải pháp.

Quan hệ một-một giữa bounded context và subdomain có thể hoàn toàn hợp lý trong một số kịch bản. Tuy nhiên, trong những kịch bản khác, các chiến lược phân rã khác có thể phù hợp hơn.

Điều then chốt cần nhớ là subdomain được khám phá, còn bounded context được thiết kế.[1] Subdomain được xác định bởi chiến lược kinh doanh. Trong khi đó, ta có thể thiết kế giải pháp phần mềm và các bounded context của nó để đáp ứng bối cảnh và ràng buộc của dự án cụ thể.

Cuối cùng, như đã học ở Chương 1, mô hình được tạo ra để giải một vấn đề cụ thể. Trong một số trường hợp, dùng đồng thời nhiều mô hình của cùng một khái niệm để giải các vấn đề khác nhau có thể có lợi. Cũng như các loại bản đồ khác nhau cung cấp các loại thông tin khác nhau về hành tinh chúng ta, việc dùng các mô hình khác nhau của cùng một subdomain để giải các vấn đề khác nhau có thể là hợp lý. Giới hạn thiết kế ở quan hệ một-một giữa bounded context và subdomain sẽ kìm hãm sự linh hoạt này và buộc ta dùng một mô hình duy nhất của subdomain trong bounded context của nó.

## Ranh giới

Như Ruth Malan nói, thiết kế kiến trúc về bản chất là chuyện ranh giới:

*Thiết kế kiến trúc là thiết kế hệ thống. Thiết kế hệ thống là thiết kế theo ngữ cảnh: về bản chất nó là chuyện ranh giới (cái gì ở trong, cái gì ở ngoài, cái gì trải qua, cái gì di chuyển giữa), và chuyện trade-off. Nó định hình lại cái bên ngoài, cũng như định hình cái bên trong.*[2]

Pattern bounded context là công cụ của domain-driven design để xác định ranh giới vật lý và ranh giới sở hữu.

### Ranh giới vật lý

Bounded context không chỉ là ranh giới mô hình mà còn là ranh giới vật lý của các hệ thống hiện thực chúng. Mỗi bounded context nên được hiện thực thành một service/dự án riêng, nghĩa là nó được triển khai, phát triển và đánh phiên bản độc lập với các bounded context khác.

Ranh giới vật lý rõ ràng giữa các bounded context cho phép ta hiện thực mỗi bounded context bằng technology stack phù hợp nhất với nhu cầu của nó.

Như đã bàn ở trên, một bounded context có thể chứa nhiều subdomain. Trong trường hợp đó, bounded context là ranh giới vật lý, còn mỗi subdomain của nó là một ranh giới logic. Ranh giới logic mang những tên khác nhau trong các ngôn ngữ lập trình khác nhau: namespace, module hoặc package.

### Ranh giới sở hữu

Các nghiên cứu cho thấy hàng rào tốt quả thực làm nên láng giềng tốt. Trong dự án phần mềm, ta có thể tận dụng ranh giới mô hình, tức bounded context, để các đội cùng tồn tại hòa bình. Việc phân chia công việc giữa các đội là một quyết định chiến lược khác có thể được đưa ra bằng pattern bounded context.

Một bounded context nên được triển khai, phát triển và bảo trì bởi chỉ một đội. Không có hai đội nào được cùng làm trên một bounded context. Sự tách biệt này loại bỏ các giả định ngầm mà các đội có thể đặt ra về mô hình của nhau. Thay vào đó, họ phải định nghĩa tường minh các giao thức giao tiếp để tích hợp mô hình và hệ thống của mình.

Điều quan trọng cần lưu ý là quan hệ giữa đội và bounded context mang tính một chiều: một bounded context chỉ nên thuộc sở hữu của một đội. Tuy nhiên, một đội có thể sở hữu nhiều bounded context, như Hình 3-8 minh họa.

![Hình 3-8. Đội 1 làm việc trên các bounded context Marketing và Optimization, còn Đội 2 làm việc trên bounded context Sales](images/03-managing-domain-complexity/fig-08.png)

*Hình 3-8. Đội 1 làm việc trên các bounded context Marketing và Optimization, còn Đội 2 làm việc trên bounded context Sales*

## Bounded Context trong đời thực

Trong một lớp domain-driven design của tôi, có lần một học viên nhận xét: “Anh nói DDD là về việc căn chỉnh thiết kế phần mềm theo business domain. Nhưng bounded context ở đâu trong đời thực? Trong business domain làm gì có bounded context.”

Quả thật, bounded context không hiển nhiên như business domain và subdomain, nhưng chúng vẫn ở đó, cũng như mental model của domain expert vậy. Bạn chỉ cần ý thức về cách domain expert suy nghĩ về các business entity và quy trình khác nhau.

Tôi muốn khép lại chương này bằng việc bàn về những ví dụ cho thấy bounded context không chỉ hiện diện khi ta mô hình hóa business domain trong phần mềm, mà ý niệm dùng các mô hình khác nhau trong các ngữ cảnh khác nhau còn phổ biến trong đời sống nói chung.

### Trường ngữ nghĩa (Semantic Domain)

Có thể nói bounded context của domain-driven design dựa trên khái niệm từ vựng học về [trường ngữ nghĩa (semantic domain)](https://oreil.ly/ugv75). *Semantic domain* được định nghĩa là một vùng nghĩa cùng các từ dùng để nói về nó. Ví dụ, các từ *monitor*, *port* và *processor* có nghĩa khác nhau trong semantic domain của kỹ thuật phần mềm và kỹ thuật phần cứng.

Một ví dụ khá đặc biệt về các semantic domain khác nhau là nghĩa của từ *cà chua*.

Theo định nghĩa thực vật học, quả là cách cây phát tán hạt. Quả phải phát triển từ hoa của cây và mang ít nhất một hạt. Rau (vegetable) thì là thuật ngữ chung bao gồm mọi phần ăn được khác của cây: rễ, thân và lá. Dựa trên định nghĩa này, *cà chua là quả*.

Tuy nhiên, định nghĩa đó ít hữu dụng trong ngữ cảnh ẩm thực. Trong ngữ cảnh này, quả và rau được định nghĩa dựa trên hương vị. Quả có kết cấu mềm, ngọt hoặc chua, và có thể ăn sống, còn rau có kết cấu cứng hơn, vị nhạt hơn và thường cần nấu. Theo định nghĩa này, *cà chua là rau*.

Do đó, trong *bounded context của thực vật học*, cà chua là quả, còn trong *bounded context của ẩm thực*, nó là rau. Nhưng chưa hết.

Năm 1883, Hoa Kỳ áp thuế 10% đối với rau nhập khẩu, nhưng không áp với quả. Định nghĩa thực vật học coi cà chua là quả cho phép nhập cà chua vào Hoa Kỳ mà không phải nộp thuế nhập khẩu. Để bịt kẽ hở, năm 1893 Tòa án Tối cao Hoa Kỳ phán quyết phân loại cà chua là rau. Vì vậy, trong *bounded context của thuế*, cà chua là rau.

Hơn nữa, như bạn tôi Romeu Moura nói, *trong bounded context của biểu diễn sân khấu*, cà chua là một cơ chế phản hồi.

### Khoa học

Như sử gia Yuval Noah Harari viết, “Các nhà khoa học nhìn chung đồng ý rằng không lý thuyết nào đúng 100 phần trăm. Vì thế, phép thử thực sự của tri thức không phải là chân lý mà là tính hữu dụng.” Nói cách khác, không lý thuyết khoa học nào đúng trong mọi trường hợp. Các lý thuyết khác nhau hữu dụng trong các ngữ cảnh khác nhau.

Ý niệm này có thể được minh họa bằng các mô hình hấp dẫn khác nhau do Ngài Isaac Newton và Albert Einstein đưa ra. Theo các định luật chuyển động của Newton, không gian và thời gian là tuyệt đối. Chúng là sân khấu nơi chuyển động của vật thể diễn ra. Trong thuyết tương đối của Einstein, không gian và thời gian không còn tuyệt đối mà khác nhau đối với những người quan sát khác nhau.

Dù hai mô hình có thể bị xem là mâu thuẫn, cả hai đều hữu dụng trong các ngữ cảnh (bounded) phù hợp của chúng.

### Mua tủ lạnh

Cuối cùng, hãy xem một ví dụ đời thường hơn về bounded context. Bạn thấy gì trong Hình 3-9?

![Hình 3-9. Một miếng bìa các-tông](images/03-managing-domain-complexity/fig-09.png)

*Hình 3-9. Một miếng bìa các-tông*

Đó chỉ là một miếng bìa các-tông thôi sao? Không, đó là một mô hình. Nó là mô hình của tủ lạnh Siemens KG86NAI31L. Nếu tra cứu, bạn có thể nói miếng bìa chẳng giống cái tủ lạnh đó chút nào. Nó không có cửa, thậm chí màu cũng khác.

Đúng vậy, nhưng điều đó không liên quan. Như đã bàn, mô hình không nhằm sao chép một vật thể ngoài đời. Thay vào đó, nó nên có một mục đích: một vấn đề mà nó cần giải. Do đó, câu hỏi đúng cần đặt về miếng bìa là: mô hình này giải vấn đề gì?

Trong căn hộ của chúng tôi, lối vào bếp không theo kích thước tiêu chuẩn. Miếng bìa được cắt chính xác theo chiều rộng và chiều sâu của tủ lạnh. Vấn đề nó giải là kiểm tra xem tủ lạnh có lọt qua cửa bếp không (xem Hình 3-10).

![Hình 3-10. Mô hình bìa các-tông ở khung cửa bếp](images/03-managing-domain-complexity/fig-10.png)

*Hình 3-10. Mô hình bìa các-tông ở khung cửa bếp*

Dù miếng bìa chẳng giống tủ lạnh, nó tỏ ra cực kỳ hữu dụng khi chúng tôi phải quyết định mua mẫu này hay chọn mẫu nhỏ hơn. Một lần nữa, mọi mô hình đều sai, nhưng một số thì hữu ích. Dựng mô hình 3D của tủ lạnh chắc chắn sẽ là một dự án thú vị. Nhưng nó có giải vấn đề hiệu quả hơn miếng bìa không? Không. Nếu miếng bìa lọt thì mô hình 3D cũng lọt, và ngược lại. Theo thuật ngữ kỹ thuật phần mềm, dựng mô hình 3D của tủ lạnh sẽ là overengineering trắng trợn.

Nhưng còn chiều cao của tủ lạnh thì sao? Nếu đế vừa nhưng tủ quá cao không lọt qua cửa thì sao? Điều đó có biện minh cho việc dán ghép một mô hình 3D của tủ lạnh không? Không. Vấn đề có thể giải nhanh và dễ hơn nhiều bằng cách dùng thước dây đơn giản để đo chiều cao khung cửa. Thước dây trong trường hợp này là gì? Một mô hình đơn giản khác.

Vậy là chúng tôi có hai mô hình của cùng một chiếc tủ lạnh. Dùng hai mô hình, mỗi cái được tối ưu cho nhiệm vụ riêng, phản ánh cách tiếp cận của DDD trong mô hình hóa business domain. Mỗi mô hình có bounded context chặt chẽ của nó: miếng bìa kiểm chứng rằng đế tủ lạnh có thể qua được lối vào bếp, và thước dây kiểm chứng rằng tủ không quá cao. *Mô hình nên lược bỏ thông tin thừa không liên quan đến nhiệm vụ đang làm.* Ngoài ra, không cần thiết kế một mô hình phức tạp kiểu “cái gì cũng làm” nếu nhiều mô hình đơn giản hơn nhiều có thể giải riêng từng vấn đề một cách hiệu quả.

Vài ngày sau khi tôi đăng [câu chuyện này lên Twitter](https://oreil.ly/rqnEy), tôi nhận được một phản hồi nói rằng thay vì loay hoay với bìa các-tông, tôi đã có thể dùng điện thoại có máy quét LiDAR và ứng dụng augmented reality (AR). Hãy phân tích đề xuất này dưới góc nhìn domain-driven design.

Tác giả bình luận nói rằng đây là vấn đề người khác đã giải rồi, và giải pháp có sẵn. Không cần phải nói, cả công nghệ quét lẫn ứng dụng AR đều phức tạp. Theo ngôn ngữ DDD, điều đó khiến bài toán kiểm tra xem tủ lạnh có lọt qua cửa không trở thành một generic subdomain.

## Kết luận

Mỗi khi gặp xung đột cố hữu trong mental model của domain expert, chúng ta phải phân rã ubiquitous language thành nhiều bounded context. Ubiquitous language nên nhất quán trong phạm vi bounded context của nó. Tuy nhiên, giữa các bounded context, cùng một thuật ngữ có thể mang nghĩa khác nhau.

Trong khi subdomain được khám phá, bounded context được thiết kế. Việc chia domain thành các bounded context là một quyết định thiết kế chiến lược.

Một bounded context và ubiquitous language của nó có thể được một đội triển khai và bảo trì. Không có hai đội nào chia nhau công việc trên cùng một bounded context. Tuy nhiên, một đội có thể làm trên nhiều bounded context.

Bounded context phân rã hệ thống thành các thành phần vật lý: service, subsystem, v.v. Vòng đời của mỗi bounded context được tách rời khỏi phần còn lại. Mỗi bounded context có thể tiến hóa độc lập với phần còn lại của hệ thống. Tuy nhiên, các bounded context phải làm việc cùng nhau để tạo thành một hệ thống. Một số thay đổi sẽ vô tình ảnh hưởng đến bounded context khác. Ở chương tiếp theo, chúng ta sẽ nói về các pattern khác nhau để tích hợp bounded context, có thể dùng để bảo vệ chúng khỏi những thay đổi lan truyền dây chuyền.

## Bài tập

1. Sự khác biệt giữa subdomain và bounded context là gì?
  - a. Subdomain được thiết kế, còn bounded context được khám phá.
  - b. Bounded context được thiết kế, còn subdomain được khám phá.
  - c. Bounded context và subdomain về bản chất là giống nhau.
2. Bounded context là ranh giới của [chọn tất cả đáp án đúng]:
  - a. Một mô hình
  - b. Một vòng đời
  - c. Quyền sở hữu
  - d. Tất cả các đáp án trên
3. Phát biểu nào sau đây đúng về kích thước của bounded context?
  - a. Bounded context càng nhỏ, hệ thống càng linh hoạt.
  - b. Bounded context nên luôn khớp với ranh giới của subdomain.
  - c. Bounded context càng rộng càng tốt.
  - d. Tùy thuộc vào bối cảnh của dự án.
4. Phát biểu nào sau đây đúng về việc đội sở hữu bounded context? Chọn tất cả đáp án đúng.
  - a. Nhiều đội có thể cùng làm trên một bounded context.
  - b. Một đội có thể sở hữu nhiều bounded context.
  - c. Một bounded context chỉ có thể thuộc sở hữu của một đội.
  - d. Cả B và C
  - e. Cả A và B
5. Cố gắng tìm các ví dụ về bounded context trong đời thực, ngoài những ví dụ được mô tả trong chương này.

**Chú thích**

[1] Có một ngoại lệ đáng nhắc đến. Tùy tổ chức bạn làm việc, bạn có thể phải đội hai chiếc mũ và phụ trách cả kỹ thuật phần mềm lẫn phát triển kinh doanh. Khi đó, bạn có khả năng tác động đến cả thiết kế phần mềm (bounded context) lẫn chiến lược kinh doanh (subdomain). Vì thế, trong (bounded) context của cuộc bàn luận ở đây, chúng ta chỉ tập trung vào kỹ thuật phần mềm.

[2] Bredemeyer Consulting, “What Is Software Architecture.” Truy cập ngày 22 tháng 9 năm 2021, *https://www.bredemeyer.com/who.htm*
