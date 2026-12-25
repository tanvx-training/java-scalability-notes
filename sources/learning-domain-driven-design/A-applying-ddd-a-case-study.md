# Phụ lục A. Áp dụng DDD: Một nghiên cứu tình huống

Trong phụ lục này, tôi sẽ chia sẻ hành trình domain-driven design của mình đã bắt đầu thế nào: câu chuyện về một công ty khởi nghiệp mà, trong khuôn khổ ví dụ này, chúng ta sẽ gọi là “Marketnovus”. Ở Marketnovus, chúng tôi đã áp dụng phương pháp luận DDD từ ngày công ty được thành lập. Qua nhiều năm, chúng tôi không chỉ phạm mọi sai lầm DDD có thể có, mà còn có cơ hội học hỏi từ những sai lầm đó và sửa chúng. Tôi sẽ dùng câu chuyện này và những sai lầm chúng tôi mắc phải để minh họa vai trò của các pattern và practice DDD đối với thành công của một dự án phần mềm.

Nghiên cứu tình huống này gồm hai phần. Ở phần I, tôi sẽ dẫn bạn qua câu chuyện về năm bounded context của Marketnovus, những quyết định thiết kế nào đã được đưa ra, và kết quả ra sao. Ở phần thứ hai, tôi sẽ bàn xem các câu chuyện này phản ánh nội dung bạn đã học trong cuốn sách này thế nào.

Trước khi bắt đầu, tôi cần nhấn mạnh rằng Marketnovus không còn tồn tại. Do đó, phụ lục này hoàn toàn không mang tính quảng bá. Hơn nữa, vì đây là công ty đã ngừng hoạt động, tôi được tự do nói thật về những trải nghiệm của chúng tôi.

## Năm bounded context

Trước khi đi sâu vào các bounded context và cách chúng được thiết kế, là những người thực hành DDD ngoan ngoãn, ta phải bắt đầu bằng việc định nghĩa business domain của Marketnovus.

### Business domain

Hãy tưởng tượng bạn đang sản xuất một sản phẩm hoặc dịch vụ. Marketnovus cho phép bạn thuê ngoài mọi việc vặt liên quan đến marketing. Các chuyên gia của Marketnovus sẽ nghĩ ra chiến lược marketing cho sản phẩm của bạn. Copywriter và graphic designer của họ sẽ tạo ra hàng tấn tài liệu sáng tạo, như banner và landing page, dùng để chạy các chiến dịch quảng cáo quảng bá sản phẩm. Mọi lead mà các chiến dịch này tạo ra sẽ do các sales agent của Marketnovus xử lý: họ gọi điện và bán sản phẩm của bạn. Quy trình này được mô tả trong Hình A-1.

![Hình A-1. Quy trình marketing](images/A-applying-ddd-a-case-study/fig-01.png)

*Hình A-1. Quy trình marketing*

Quan trọng nhất, quy trình marketing này mang lại nhiều cơ hội tối ưu, và đó chính là phần việc của bộ phận phân tích. Họ phân tích mọi dữ liệu để đảm bảo Marketnovus và khách hàng nhận được nhiều nhất từ đồng tiền bỏ ra, dù là bằng cách chỉ ra các chiến dịch thành công nhất, tôn vinh các mẫu sáng tạo hiệu quả nhất, hay đảm bảo các sales agent đang làm việc với những lead triển vọng nhất.

Vì là công ty tự bỏ vốn, chúng tôi phải vận hành nhanh nhất có thể. Do đó, ngay sau khi công ty được thành lập, phiên bản đầu tiên của hệ thống phần mềm phải hiện thực một phần ba đầu tiên của chuỗi giá trị:

- Một hệ thống quản lý hợp đồng và tích hợp với các publisher bên ngoài
- Một catalog để designer của chúng tôi quản lý tài liệu sáng tạo
- Một giải pháp quản lý chiến dịch để chạy các chiến dịch quảng cáo

Tôi bị choáng ngợp và phải tìm cách nắm được mọi độ phức tạp của business domain. May mắn thay, không lâu trước khi bắt đầu làm, tôi đã đọc một cuốn sách hứa hẹn đúng điều đó. Dĩ nhiên, tôi đang nói đến tác phẩm kinh điển của Eric Evans, *Domain-Driven Design: Tackling Complexity at the Heart of Software.*

Nếu bạn đã đọc Lời nói đầu của cuốn sách này, bạn biết sách của Evans đã cho tôi những câu trả lời tôi tìm kiếm khá lâu: cách thiết kế và hiện thực business logic. Dẫu vậy, với tôi đó không phải cuốn dễ hiểu ở lần đọc đầu. Tuy thế, tôi cảm thấy mình đã nắm chắc DDD chỉ nhờ đọc các chương về thiết kế chiến thuật.

Đoán xem hệ thống ban đầu được thiết kế thế nào? Chắc chắn nó sẽ khiến một nhân vật nổi tiếng[1] trong cộng đồng DDD rất tự hào.

### Bounded context #1: Marketing

Phong cách kiến trúc của giải pháp đầu tiên có thể tóm gọn là “aggregate khắp mọi nơi”. Agency, campaign, placement, funnel, publisher: mỗi và mọi danh từ trong yêu cầu đều được tuyên bố là aggregate.

Tất cả những cái gọi là aggregate đó nằm trong một bounded context khổng lồ, đơn độc. Đúng vậy, một monolith to đùng đáng sợ, loại mà ngày nay ai cũng cảnh báo bạn.

Và dĩ nhiên, chúng chẳng phải aggregate. Chúng không cung cấp ranh giới transaction nào, và gần như không có hành vi. Toàn bộ business logic được hiện thực trong một service layer đồ sộ.

Khi bạn nhắm tới hiện thực domain model nhưng rốt cuộc lại ra pattern active record, người ta thường gọi đó là antipattern “anemic domain model” (domain model thiếu máu). Nhìn lại, thiết kế này là ví dụ đúng sách vở về cách không nên hiện thực domain model. Tuy nhiên, mọi thứ trông khá khác từ góc độ kinh doanh.

Từ góc nhìn của business, dự án này được coi là thành công vang dội! Bất chấp kiến trúc lỗi, chúng tôi đã giao được phần mềm chạy được với time to market rất gấp. Chúng tôi làm thế nào?

#### Một loại phép màu

Bằng cách nào đó, chúng tôi đã xây được một ubiquitous language vững chắc. Không ai trong chúng tôi có kinh nghiệm về online marketing, nhưng vẫn trò chuyện được với domain expert. Chúng tôi hiểu họ, họ hiểu chúng tôi, và thật kinh ngạc, domain expert hóa ra là những người rất dễ mến! Họ thực sự trân trọng việc chúng tôi sẵn lòng học hỏi từ họ và kinh nghiệm của họ.

Giao tiếp suôn sẻ với domain expert cho phép chúng tôi nắm business domain trong chớp mắt và hiện thực business logic của nó. Đúng, đó là một monolith khá lớn, nhưng với hai developer trong một gara thì thế là đủ tốt. Một lần nữa, chúng tôi đã tạo ra phần mềm chạy được với time to market rất gấp.

#### Hiểu biết ban đầu của chúng tôi về domain-driven design

Hiểu biết của chúng tôi về domain-driven design ở giai đoạn này có thể được biểu diễn bằng sơ đồ đơn giản trong Hình A-2.

![Hình A-2. Hiểu biết ban đầu của chúng tôi về domain-driven design](images/A-applying-ddd-a-case-study/fig-02.png)

*Hình A-2. Hiểu biết ban đầu của chúng tôi về domain-driven design*

### Bounded context #2: CRM

Không lâu sau khi deploy giải pháp quản lý chiến dịch, lead bắt đầu đổ về, và chúng tôi vội vã. Các sales agent cần một hệ thống customer relationship management (CRM) vững chắc để quản lý lead và lifecycle của chúng.

CRM phải gom mọi lead đến, nhóm chúng theo nhiều tham số, và phân phối cho nhiều sales desk trên khắp thế giới. Nó cũng phải tích hợp với hệ thống nội bộ của khách hàng, vừa để thông báo cho khách hàng về thay đổi trong lifecycle của lead, vừa để bổ sung thông tin cho lead. Và dĩ nhiên, CRM phải mang lại càng nhiều cơ hội tối ưu càng tốt. Ví dụ, chúng tôi cần đảm bảo agent đang làm với những lead triển vọng nhất, gán lead cho agent dựa trên năng lực và thành tích trước đó, và cho phép một giải pháp rất linh hoạt để tính hoa hồng cho agent.

Vì không sản phẩm mua sẵn nào đáp ứng yêu cầu, chúng tôi quyết định tự làm hệ thống CRM.

#### Thêm “aggregate”!

Cách hiện thực ban đầu là tiếp tục tập trung vào các tactical pattern. Một lần nữa, chúng tôi phong mọi danh từ là aggregate và nhồi chúng vào cùng một monolith. Tuy nhiên, lần này có gì đó không ổn ngay từ đầu.

Chúng tôi nhận thấy mình quá thường xuyên phải thêm tiền tố gượng gạo vào tên các “aggregate” đó: ví dụ CRMLead và MarketingLead, MarketingCampaign và CRMCampaign. Điều thú vị là chúng tôi chưa bao giờ dùng các tiền tố đó khi trò chuyện với domain expert. Bằng cách nào đó, họ luôn hiểu nghĩa từ ngữ cảnh.

Rồi tôi nhớ ra domain-driven design có khái niệm bounded context mà chúng tôi đã bỏ qua cho đến lúc đó. Sau khi xem lại các chương liên quan trong sách của Evans, tôi biết rằng bounded context giải quyết đúng vấn đề chúng tôi đang gặp: chúng bảo vệ tính nhất quán của ubiquitous language. Hơn nữa, lúc ấy Vaughn Vernon đã công bố [bài viết “Effective Aggregate Design”](https://oreil.ly/tJ0pb). Bài viết chỉ rõ mọi sai lầm chúng tôi mắc khi thiết kế aggregate. Chúng tôi đang coi aggregate là cấu trúc dữ liệu, nhưng chúng đóng vai trò lớn hơn nhiều: bảo vệ tính nhất quán của dữ liệu hệ thống.

Chúng tôi lùi một bước và thiết kế lại giải pháp CRM để phản ánh những phát hiện này.

#### Thiết kế giải pháp: Lần thứ hai

Chúng tôi bắt đầu bằng việc chia monolith thành hai bounded context riêng: marketing và CRM. Dĩ nhiên, chúng tôi không đi đến tận microservices; chỉ làm mức tối thiểu để bảo vệ ubiquitous language.

Tuy nhiên, trong bounded context mới, CRM, chúng tôi sẽ không lặp lại những sai lầm đã mắc ở hệ thống marketing. Không còn anemic domain model! Ở đây chúng tôi sẽ hiện thực một domain model thực thụ với các aggregate thực thụ, đúng sách vở. Cụ thể, chúng tôi thề rằng:

- Mỗi transaction chỉ ảnh hưởng đến một instance của aggregate.
- Thay vì ORM, chính mỗi aggregate sẽ định nghĩa phạm vi transaction.
- Service layer sẽ ăn kiêng rất nghiêm ngặt, và toàn bộ business logic sẽ được refactor vào các aggregate tương ứng.

Chúng tôi hào hứng muốn làm mọi thứ cho đúng. Nhưng chẳng bao lâu, rõ ra là mô hình hóa một domain model đúng nghĩa rất khó!

So với hệ thống marketing, mọi thứ tốn nhiều thời gian hơn hẳn! Gần như không thể đặt ranh giới transaction đúng ngay lần đầu. Chúng tôi phải đánh giá ít nhất vài mô hình và thử chúng, chỉ để sau đó nhận ra cái mình chưa nghĩ tới mới là cái đúng. Cái giá của việc làm “đúng” cách rất cao: rất nhiều thời gian.

Chẳng mấy chốc ai cũng thấy rõ không đời nào chúng tôi kịp deadline! Để giúp chúng tôi, ban lãnh đạo quyết định chuyển việc hiện thực một số tính năng cho… đội quản trị database.

Đúng thế, để hiện thực business logic trong stored procedure.

Chính một quyết định này gây ra nhiều thiệt hại về sau. Không phải vì SQL không phải ngôn ngữ tốt nhất để mô tả business logic. Không, vấn đề thực sự tinh vi và căn bản hơn một chút.

#### Tháp Babel 2.0

Tình huống này sinh ra một bounded context ngầm có ranh giới cắt ngang một trong những business entity phức tạp nhất của chúng tôi: Lead.

Kết quả là hai đội làm trên cùng một thành phần nghiệp vụ và hiện thực các tính năng liên quan chặt chẽ, nhưng tương tác giữa họ rất ít. Ubiquitous language ư? Thôi đi! Đúng nghĩa đen, mỗi đội có từ vựng riêng để mô tả business domain và các quy tắc của nó.

Các mô hình không nhất quán. Không có hiểu biết chung. Kiến thức bị trùng lặp, và cùng một quy tắc được hiện thực hai lần. Cứ yên tâm, khi logic phải thay đổi, các bản hiện thực lập tức lệch nhau.

Khỏi phải nói, dự án không được giao đúng hạn chút nào, và đầy bug. Những sự cố production khó chịu lọt lưới nhiều năm đã làm hỏng tài sản quý nhất của chúng tôi: dữ liệu.

Cách duy nhất thoát khỏi mớ hỗn độn này là viết lại hoàn toàn aggregate Lead, lần này với ranh giới đúng đắn, điều chúng tôi làm vài năm sau. Không dễ, nhưng mớ hỗn độn tệ đến mức không còn cách nào khác.

#### Hiểu biết rộng hơn về domain-driven design

Dù dự án này thất bại khá thảm hại theo tiêu chuẩn kinh doanh, hiểu biết của chúng tôi về domain-driven design đã tiến thêm một chút: xây ubiquitous language, bảo vệ tính toàn vẹn của nó bằng bounded context, và thay vì hiện thực anemic domain model khắp nơi, hãy hiện thực domain model đúng nghĩa khắp nơi. Mô hình này được thể hiện trong Hình A-3.

![Hình A-3. Đưa các khái niệm thiết kế chiến lược vào hiểu biết của chúng tôi về domain-driven design](images/A-applying-ddd-a-case-study/fig-03.png)

*Hình A-3. Đưa các khái niệm thiết kế chiến lược vào hiểu biết của chúng tôi về domain-driven design*

Dĩ nhiên, ở đây còn thiếu một phần tối quan trọng của domain-driven design: subdomain, các loại của chúng, và cách chúng ảnh hưởng đến thiết kế hệ thống.

Ban đầu chúng tôi muốn làm tốt nhất có thể, nhưng rốt cuộc lại phí thời gian và công sức xây domain model cho các supporting subdomain. Như Eric Evans nói, không phải toàn bộ một hệ thống lớn đều sẽ được thiết kế tốt. Chúng tôi học điều đó theo cách đau đớn, và muốn dùng kiến thức thu được cho dự án tiếp theo.

### Bounded context #3: Event Crunchers

Sau khi hệ thống CRM được triển khai, chúng tôi ngờ rằng có một subdomain ngầm trải ra giữa marketing và CRM. Mỗi khi quy trình xử lý event khách hàng đến phải được sửa, chúng tôi phải thay đổi ở cả bounded context marketing lẫn CRM.

Vì về khái niệm quy trình này không thuộc bên nào, chúng tôi quyết định tách logic này thành một bounded context riêng gọi là “event crunchers”, như trong Hình A-4.

![Hình A-4. Bounded context event crunchers xử lý các event khách hàng đến](images/A-applying-ddd-a-case-study/fig-04.png)

*Hình A-4. Bounded context event crunchers xử lý các event khách hàng đến*

Vì chúng tôi không kiếm được đồng nào từ cách di chuyển dữ liệu, và không có giải pháp mua sẵn nào dùng được, event crunchers giống một supporting subdomain. Chúng tôi thiết kế nó theo đúng như vậy.

Lần này không có gì cầu kỳ: chỉ layered architecture và vài transaction script đơn giản. Giải pháp này chạy rất tốt, nhưng chỉ được một thời gian.

Khi business phát triển, chúng tôi hiện thực ngày càng nhiều tính năng trong event crunchers. Bắt đầu là những người làm business intelligence (BI) xin vài cờ: một cờ đánh dấu liên hệ mới, cờ khác để đánh dấu các event lần đầu khác nhau, thêm vài cờ để chỉ một số business invariant, v.v.

Rốt cuộc, những cờ đơn giản đó tiến hóa thành business logic thực sự, với các quy tắc và invariant phức tạp. Thứ khởi đầu là transaction script đã tiến hóa thành một core business subdomain chính hiệu.

Đáng tiếc, chẳng có gì tốt đẹp khi bạn hiện thực business logic phức tạp dưới dạng transaction script. Vì không điều chỉnh thiết kế để đối phó với business logic phức tạp, chúng tôi nhận về một big ball of mud to tướng. Mỗi sửa đổi vào codebase ngày càng tốn kém, chất lượng đi xuống, và chúng tôi buộc phải nghĩ lại thiết kế event crunchers. Chúng tôi làm việc đó một năm sau. Lúc ấy, business logic đã phức tạp đến mức chỉ có thể giải quyết bằng event sourcing. Chúng tôi refactor logic của event crunchers thành event-sourced domain model, với các bounded context khác subscribe event của nó.

### Bounded context #4: Bonuses

Một hôm, các quản lý sales desk yêu cầu chúng tôi tự động hóa một thủ tục đơn giản nhưng tẻ nhạt họ vẫn làm thủ công: tính hoa hồng cho các sales agent.

Một lần nữa, khởi đầu đơn giản: mỗi tháng một lần, chỉ tính một tỷ lệ phần trăm doanh số của từng agent và gửi báo cáo cho quản lý. Như trước, chúng tôi cân nhắc đây có phải core subdomain không. Câu trả lời là không. Chúng tôi không phát minh gì mới, không kiếm tiền từ quy trình này, và nếu có thể mua một bản hiện thực sẵn thì chắc chắn chúng tôi sẽ mua. Không phải core, không phải generic, mà lại là một supporting subdomain. Chúng tôi thiết kế giải pháp tương ứng: các object active record, được điều phối bởi một service layer “thông minh”, như trong Hình A-5.

![Hình A-5. Bounded context bonuses được hiện thực bằng pattern active record và layered architecture](images/A-applying-ddd-a-case-study/fig-05.png)

*Hình A-5. Bounded context bonuses được hiện thực bằng pattern active record và layered architecture*

Một khi quy trình được tự động hóa, ôi chao, cả công ty trở nên đầy sáng tạo với nó. Các analyst muốn tối ưu quy trình này đến tận cùng. Họ muốn thử các tỷ lệ khác nhau, gắn tỷ lệ với doanh số và giá bán, mở khóa thêm hoa hồng khi đạt các mục tiêu khác nhau, cứ thế mãi. Đoán xem thiết kế ban đầu sụp khi nào?

Một lần nữa, codebase bắt đầu biến thành một đống bùn không quản nổi. Thêm tính năng mới ngày càng tốn kém, bug bắt đầu xuất hiện, và khi bạn đụng đến tiền, ngay cả bug nhỏ nhất cũng có thể gây hậu quả LỚN.

#### Thiết kế: Lần thứ hai

Như với dự án event crunchers, đến một lúc nào đó chúng tôi không chịu nổi nữa. Chúng tôi phải vứt code cũ và viết lại giải pháp từ đầu, lần này dưới dạng event-sourced domain model.

Và cũng như dự án event crunchers, business domain ban đầu được phân loại là supporting. Khi hệ thống phát triển, nó dần biến đổi thành core subdomain: chúng tôi tìm ra cách kiếm tiền từ các quy trình này. Tuy nhiên, có một khác biệt nổi bật giữa hai bounded context này.

#### Ubiquitous language

Với dự án bonuses, chúng tôi có ubiquitous language. Dù bản hiện thực ban đầu dựa trên active record, chúng tôi vẫn có thể có một ubiquitous language.

Khi độ phức tạp của domain tăng, ngôn ngữ mà domain expert dùng cũng ngày càng phức tạp. Đến một lúc nào đó, nó không còn mô hình hóa được bằng active record nữa! Nhận ra điều này giúp chúng tôi thấy nhu cầu thay đổi thiết kế sớm hơn nhiều so với ở dự án event crunchers. Nhờ ubiquitous language, chúng tôi tiết kiệm được rất nhiều thời gian và công sức vì không cố nhét cọc vuông vào lỗ tròn.

#### Hiểu biết kinh điển về domain-driven design

Đến đây, hiểu biết của chúng tôi về domain-driven design cuối cùng đã tiến hóa thành dạng kinh điển: ubiquitous language, bounded context, và các loại subdomain khác nhau, mỗi loại được thiết kế theo nhu cầu của nó, như trong Hình A-6.

![Hình A-6. Mô hình kinh điển của domain-driven design](images/A-applying-ddd-a-case-study/fig-06.png)

*Hình A-6. Mô hình kinh điển của domain-driven design*

Tuy nhiên, mọi việc rẽ sang hướng khá bất ngờ ở dự án tiếp theo.

### Bounded context #5: Marketing Hub

Ban lãnh đạo đang tìm một ngành dọc mới sinh lời. Họ quyết định thử tận dụng khả năng tạo ra lượng lead khổng lồ của chúng tôi và bán chúng cho các khách hàng nhỏ hơn, những khách mà chúng tôi chưa từng làm việc. Dự án này được gọi là “marketing hub”.

Vì ban lãnh đạo đã định nghĩa business domain này là cơ hội lợi nhuận mới, rõ ràng nó là core business domain. Do đó, về thiết kế, chúng tôi lôi pháo hạng nặng ra: event-sourced domain model và CQRS. Đồng thời, hồi đó một từ thời thượng mới, *microservices*, bắt đầu được chú ý nhiều. Chúng tôi quyết định thử.

Giải pháp của chúng tôi trông như bản hiện thực trong Hình A-7.

![Hình A-7. Bản hiện thực dựa trên microservices của bounded context marketing hub](images/A-applying-ddd-a-case-study/fig-07.png)

*Hình A-7. Bản hiện thực dựa trên microservices của bounded context marketing hub*

Các service nhỏ, mỗi cái có database riêng, giao tiếp với nhau cả đồng bộ lẫn bất đồng bộ: trên giấy, trông như một thiết kế giải pháp hoàn hảo. Trong thực tế thì không hẳn.

#### Micro cái gì?

Chúng tôi tiếp cận microservices một cách ngây thơ, cho rằng service càng nhỏ càng tốt. Vì vậy chúng tôi vạch ranh giới service quanh các aggregate. Theo thuật ngữ DDD, mỗi aggregate tự trở thành một bounded context.

Một lần nữa, ban đầu thiết kế này trông tuyệt. Nó cho phép chúng tôi hiện thực mỗi service theo nhu cầu riêng. Chỉ một service dùng event sourcing, còn lại là state-based aggregate. Hơn nữa, tất cả đều có thể được bảo trì và phát triển độc lập.

Tuy nhiên, khi hệ thống lớn lên, các service đó ngày càng “lắm lời”. Rốt cuộc, gần như service nào cũng cần dữ liệu từ mọi service khác để hoàn thành một số thao tác. Kết quả? Thứ được dự định là hệ thống tách rời lại thành distributed monolith: một cơn ác mộng tuyệt đối để bảo trì.

Đáng tiếc, chúng tôi còn gặp một vấn đề khác, căn bản hơn nhiều, với kiến trúc này. Để hiện thực marketing hub, chúng tôi dùng những pattern phức tạp nhất để mô hình hóa business domain: domain model và event-sourced domain model. Chúng tôi chế tác các service đó cẩn thận. Nhưng tất cả đều vô ích.

#### Vấn đề thực sự

Dù business coi marketing hub là core subdomain, nó không có độ phức tạp kỹ thuật. Đằng sau kiến trúc phức tạp đó là business logic rất đơn giản, đơn giản đến mức có thể hiện thực bằng active record thuần.

Hóa ra, giới kinh doanh muốn kiếm lời bằng cách tận dụng các mối quan hệ sẵn có với các công ty khác, chứ không phải nhờ dùng thuật toán thông minh.

Độ phức tạp kỹ thuật rốt cuộc cao hơn nhiều so với độ phức tạp nghiệp vụ. Để mô tả sự chênh lệch như vậy, ta dùng thuật ngữ *accidental complexity*, và thiết kế ban đầu của chúng tôi đúng là như thế. Hệ thống đã bị over-engineer.

## Thảo luận

Đó là năm bounded context tôi muốn kể cho bạn: marketing, CRM, event crunchers, bonuses, và marketing hub. Dĩ nhiên, một business domain rộng như Marketnovus còn kéo theo nhiều bounded context khác, nhưng tôi muốn chia sẻ những bounded context mà chúng tôi học được nhiều nhất.

Giờ đã đi qua năm bounded context, hãy nhìn từ một góc khác. Việc áp dụng đúng hay sai các yếu tố cốt lõi của domain-driven design đã ảnh hưởng thế nào đến kết quả của chúng tôi? Hãy xem.

### Ubiquitous language

Theo kinh nghiệm của tôi, ubiquitous language là “core subdomain” của domain-driven design. Khả năng nói cùng ngôn ngữ với domain expert là không thể thiếu đối với chúng tôi. Nó hóa ra là cách chia sẻ kiến thức hiệu quả hơn nhiều so với test hay tài liệu.

Hơn nữa, sự hiện diện của ubiquitous language là chỉ báo quan trọng cho thành công của dự án với chúng tôi:

- Khi mới bắt đầu, bản hiện thực hệ thống marketing của chúng tôi còn xa mới hoàn hảo. Tuy nhiên, ubiquitous language vững chắc đã bù đắp các thiếu sót kiến trúc và cho phép chúng tôi đạt mục tiêu dự án.
- Ở context CRM, chúng tôi làm hỏng. Vô tình, chúng tôi có hai ngôn ngữ mô tả cùng một business domain. Chúng tôi cố có thiết kế đúng đắn, nhưng vì vấn đề giao tiếp, rốt cuộc nhận về một mớ hỗn độn to.
- Dự án event crunchers khởi đầu là một supporting subdomain đơn giản, và chúng tôi không đầu tư vào ubiquitous language. Chúng tôi hối hận vô cùng khi độ phức tạp bắt đầu tăng. Nếu bắt đầu bằng ubiquitous language, chúng tôi đã tốn ít thời gian hơn nhiều.
- Ở dự án bonuses, business logic phức tạp lên gấp nhiều bậc, nhưng ubiquitous language giúp chúng tôi nhận ra nhu cầu thay đổi chiến lược hiện thực sớm hơn nhiều.

Vì vậy, ubiquitous language không phải tùy chọn, bất kể bạn đang làm core, supporting hay generic subdomain.

Chúng tôi đã học được tầm quan trọng của việc đầu tư vào ubiquitous language càng sớm càng tốt. “Sửa” một ngôn ngữ đã được nói trong công ty một thời gian (như trường hợp hệ thống CRM của chúng tôi) đòi hỏi nỗ lực và kiên nhẫn to lớn. Chúng tôi sửa được phần hiện thực. Không dễ, nhưng cuối cùng làm được. Tuy nhiên, với ngôn ngữ thì không như vậy. Nhiều năm sau, một số người vẫn dùng các thuật ngữ mâu thuẫn được định ra trong bản hiện thực ban đầu.

### Subdomain

Như bạn đã học ở Chương 1, có ba loại subdomain (core, supporting và generic), và điều quan trọng là xác định các subdomain liên quan khi thiết kế giải pháp.

Xác định loại của một subdomain có thể khó. Như đã bàn ở Chương 1, điều quan trọng là xác định subdomain ở mức độ mịn liên quan đến hệ thống phần mềm bạn đang xây. Ví dụ, sáng kiến marketing hub của chúng tôi được dự định là nguồn lợi nhuận bổ sung của công ty. Tuy nhiên, khía cạnh phần mềm của chức năng này là supporting subdomain, còn việc tận dụng quan hệ và hợp đồng với các công ty khác mới là lợi thế cạnh tranh thực sự, là core subdomain thật.

Hơn nữa, như bạn đã học ở Chương 11, xác định loại subdomain là chưa đủ. Bạn còn phải ý thức về khả năng subdomain tiến hóa sang loại khác. Ở Marketnovus, chúng tôi chứng kiến gần như mọi tổ hợp thay đổi loại subdomain có thể có:

- Cả event crunchers lẫn bonuses đều khởi đầu là supporting subdomain, nhưng khi tìm được cách kiếm tiền từ các quy trình này, chúng trở thành core subdomain của chúng tôi.
- Ở context marketing, chúng tôi tự hiện thực catalog mẫu sáng tạo. Nó chẳng có gì đặc biệt hay phức tạp. Tuy nhiên, vài năm sau, một dự án open source ra đời, cung cấp còn nhiều tính năng hơn bản ban đầu của chúng tôi. Khi thay bản hiện thực bằng sản phẩm này, supporting subdomain trở thành generic.
- Ở context CRM, chúng tôi có một thuật toán xác định lead triển vọng nhất. Chúng tôi tinh chỉnh nó theo thời gian và thử nhiều bản hiện thực, nhưng cuối cùng nó được thay bằng một mô hình machine learning chạy trên managed service của một cloud vendor. Về kỹ thuật, một core subdomain đã thành generic.
- Như đã thấy, hệ thống marketing hub khởi đầu là core nhưng rốt cuộc là supporting subdomain, vì lợi thế cạnh tranh nằm ở một chiều hoàn toàn khác.

Như bạn đã học xuyên suốt cuốn sách, loại subdomain ảnh hưởng đến hàng loạt quyết định thiết kế. Không xác định đúng subdomain có thể là sai lầm đắt giá, như trường hợp event crunchers và marketing hub.

#### Ánh xạ quyết định thiết kế với subdomain

Đây là một mẹo tôi nghĩ ra ở Marketnovus để việc xác định subdomain không thể sai: đảo ngược quan hệ giữa subdomain và quyết định thiết kế chiến thuật. Chọn pattern hiện thực business logic. Không suy đoán, không mạ vàng; chỉ chọn pattern phù hợp với yêu cầu trước mắt. Tiếp theo, ánh xạ pattern đã chọn sang loại subdomain phù hợp. Cuối cùng, kiểm chứng loại subdomain xác định được với tầm nhìn kinh doanh.

Đảo ngược quan hệ giữa subdomain và quyết định thiết kế chiến thuật tạo thêm một cuộc đối thoại giữa bạn và business. Đôi khi giới kinh doanh cần chúng ta nhiều như ta cần họ.

Nếu họ cho rằng thứ gì đó là core business, nhưng bạn có thể làm xong trong một ngày, thì đó là dấu hiệu bạn cần tìm các subdomain mịn hơn, hoặc nên đặt câu hỏi về khả năng tồn tại của mảng kinh doanh đó.

Mặt khác, mọi chuyện thú vị khi một subdomain được business coi là supporting nhưng chỉ có thể hiện thực bằng kỹ thuật mô hình hóa nâng cao: domain model hoặc event-sourced domain model.

Thứ nhất, có thể giới kinh doanh đã sáng tạo quá đà với yêu cầu và sinh ra accidental business complexity. Chuyện đó vẫn xảy ra. Khi ấy, yêu cầu có thể, và có lẽ nên, được đơn giản hóa.

Thứ hai, có thể giới kinh doanh chưa nhận ra họ đang dùng subdomain này để giành thêm lợi thế cạnh tranh. Điều này đã xảy ra với dự án bonuses. Bằng cách phát hiện sự lệch pha này, bạn giúp business nhận ra các nguồn lợi nhuận mới nhanh hơn.

#### Đừng phớt lờ nỗi đau

Quan trọng nhất, đừng bao giờ phớt lờ “nỗi đau” khi hiện thực business logic của hệ thống. Đó là tín hiệu tối quan trọng để phát triển và cải tiến mô hình của business domain hoặc các quyết định thiết kế chiến thuật. Ở trường hợp sau, nó nghĩa là subdomain đã tiến hóa, và đã đến lúc quay lại suy nghĩ lại về loại của nó và chiến lược hiện thực. Nếu loại đã thay đổi, hãy trao đổi với domain expert để hiểu bối cảnh nghiệp vụ. Nếu cần thiết kế lại phần hiện thực để đáp ứng thực tế kinh doanh mới, đừng sợ loại thay đổi này. Một khi quyết định về cách mô hình hóa business logic được đưa ra có ý thức và bạn biết mọi phương án khả dĩ, việc phản ứng với thay đổi như vậy và refactor phần hiện thực sang pattern công phu hơn sẽ dễ hơn nhiều.

### Ranh giới của bounded context

Ở Marketnovus, chúng tôi đã thử khá nhiều chiến lược đặt ranh giới cho bounded context:

- Ranh giới ngôn ngữ: Chúng tôi tách monolith ban đầu thành context marketing và CRM để bảo vệ ubiquitous language của chúng.
- Ranh giới dựa trên subdomain: Nhiều subdomain của chúng tôi được hiện thực trong bounded context riêng; ví dụ event crunchers và bonuses.
- Ranh giới dựa trên entity: Như đã bàn, cách này thành công hạn chế ở dự án marketing hub, nhưng hiệu quả ở những dự án khác.
- Ranh giới tự sát: Như bạn có thể nhớ, ở bản hiện thực CRM ban đầu, chúng tôi đã cắt một aggregate thành hai bounded context khác nhau. Đừng bao giờ thử ở nhà, nhé?

Chiến lược nào được khuyên dùng? Không cái nào phù hợp cho mọi trường hợp. Theo kinh nghiệm của chúng tôi, tách một service ra khỏi service lớn hơn an toàn hơn nhiều so với bắt đầu bằng các service quá nhỏ. Do đó, chúng tôi thích bắt đầu với ranh giới lớn hơn và phân rã sau, khi đã thu được thêm kiến thức về business. Ranh giới ban đầu rộng đến đâu? Như đã bàn ở Chương 11, mọi thứ quay về business domain: bạn biết về business domain càng ít, ranh giới ban đầu càng rộng.

Heuristic này đã giúp chúng tôi nhiều. Ví dụ, trong trường hợp bounded context marketing và CRM, mỗi cái bao gồm nhiều subdomain. Theo thời gian, chúng tôi dần phân rã các ranh giới rộng ban đầu thành microservices. Như đã định nghĩa ở Chương 14, trong suốt quá trình tiến hóa của các bounded context, chúng tôi ở trong phạm vi các ranh giới an toàn. Chúng tôi tránh được việc vượt quá ranh giới an toàn bằng cách chỉ refactor sau khi đã có đủ kiến thức về business domain.

## Kết luận

Qua câu chuyện về các bounded context của Marketnovus, tôi đã cho thấy hiểu biết của chúng tôi về domain-driven design tiến hóa qua thời gian ra sao (xem lại Hình A-6 để ôn):

- Chúng tôi luôn bắt đầu bằng việc xây ubiquitous language cùng domain expert để học được nhiều nhất về business domain.
- Trong trường hợp có mô hình mâu thuẫn, chúng tôi phân rã giải pháp thành các bounded context, theo ranh giới ngôn ngữ của ubiquitous language.
- Chúng tôi xác định ranh giới và loại của các subdomain trong mỗi bounded context.
- Với mỗi subdomain, chúng tôi chọn chiến lược hiện thực bằng các heuristic thiết kế chiến thuật.
- Chúng tôi kiểm chứng loại subdomain ban đầu với loại suy ra từ thiết kế chiến thuật. Khi các loại không khớp, chúng tôi bàn với business. Đôi khi cuộc đối thoại này dẫn đến thay đổi yêu cầu, vì chúng tôi có thể mang đến cho product owner một góc nhìn mới về dự án.
- Khi thu được thêm domain knowledge, và nếu cần, chúng tôi phân rã tiếp các bounded context thành các context có ranh giới hẹp hơn.

Nếu so tầm nhìn này về domain-driven design với cái chúng tôi khởi đầu, tôi cho rằng khác biệt chính là chúng tôi đã đi từ “aggregate khắp mọi nơi” đến “ubiquitous language khắp mọi nơi”.

Để chia tay, vì đã kể cho bạn Marketnovus bắt đầu thế nào, tôi muốn chia sẻ nó kết thúc ra sao.

Công ty có lãi rất nhanh, và cuối cùng được khách hàng lớn nhất mua lại. Dĩ nhiên, tôi không thể quy thành công của nó chỉ cho domain-driven design. Tuy nhiên, suốt những năm đó, chúng tôi liên tục ở trong “chế độ start-up”.

Cái mà ở Israel chúng tôi gọi là “chế độ start-up” thì phần còn lại của thế giới gọi là “hỗn loạn”: yêu cầu và ưu tiên nghiệp vụ liên tục thay đổi, khung thời gian gấp gáp, và một đội R&D tí hon. DDD cho phép chúng tôi xử lý mọi độ phức tạp đó và tiếp tục giao phần mềm chạy được. Vì vậy, khi nhìn lại, canh bạc chúng tôi đặt vào domain-driven design đã sinh lời trọn vẹn.

**Chú thích**

[1] @DDDBorat là một tài khoản Twitter nhại, nổi tiếng với việc chia sẻ những lời khuyên tồi về domain-driven design.
