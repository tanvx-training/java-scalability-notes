# Chương 13. Domain-Driven Design trong thực tế

Chúng ta đã đề cập các công cụ domain-driven design để phân tích business domain, chia sẻ kiến thức, và đưa ra các quyết định thiết kế chiến lược và chiến thuật. Cứ tưởng tượng xem áp dụng kiến thức này vào thực tế sẽ vui thế nào. Hãy xét một kịch bản bạn đang làm một dự án greenfield. Mọi đồng nghiệp đều nắm vững domain-driven design, ngay từ đầu ai cũng cố hết sức để thiết kế các mô hình hiệu quả và, dĩ nhiên, tận tâm dùng ubiquitous language. Khi dự án tiến triển, ranh giới các bounded context rõ ràng và bảo vệ hiệu quả các mô hình của business domain. Cuối cùng, vì mọi quyết định thiết kế chiến thuật đều khớp với chiến lược kinh doanh, codebase luôn ở trạng thái tuyệt vời: nó nói ubiquitous language và hiện thực các design pattern phù hợp với độ phức tạp của mô hình. Giờ thì tỉnh dậy đi.

Cơ hội để bạn trải nghiệm điều kiện phòng thí nghiệm tôi vừa mô tả cũng chỉ ngang với trúng số. Dĩ nhiên, có thể xảy ra, nhưng khó. Đáng tiếc, nhiều người lầm tưởng rằng domain-driven design chỉ áp dụng được cho dự án greenfield và trong điều kiện lý tưởng khi mọi người trong đội đều đai đen DDD. Trớ trêu thay, những dự án có thể hưởng lợi nhiều nhất từ DDD lại là dự án brownfield: những dự án đã chứng minh được khả năng tồn tại về kinh doanh và cần một cú hích để chống lại technical debt tích tụ và design entropy. Trùng hợp là, làm việc trên những codebase brownfield, legacy, big ball of mud như vậy chính là nơi chúng ta dành phần lớn sự nghiệp kỹ sư phần mềm.

Một quan niệm sai phổ biến khác về DDD là nó kiểu được ăn cả, ngã về không: hoặc bạn áp dụng mọi công cụ mà phương pháp luận cung cấp, hoặc đó không phải domain-driven design. Điều đó không đúng. Việc nắm hết các khái niệm này, chưa nói đến hiện thực chúng trong thực tế, có vẻ choáng ngợp. May thay, bạn không cần áp dụng tất cả pattern và practice mới thu được giá trị từ domain-driven design. Điều này đặc biệt đúng với dự án brownfield, nơi việc đưa mọi pattern và practice vào trong một khung thời gian hợp lý gần như là bất khả thi.

Trong chương này, bạn sẽ học các chiến lược áp dụng công cụ và pattern của domain-driven design trong thực tế, kể cả trên dự án brownfield và trong môi trường chưa lý tưởng.

## Phân tích chiến lược

Theo đúng thứ tự chúng ta đã khám phá các pattern và practice của domain-driven design, điểm khởi đầu tốt nhất để đưa DDD vào một tổ chức là dành thời gian tìm hiểu chiến lược kinh doanh của tổ chức và trạng thái hiện tại của kiến trúc các hệ thống.

### Hiểu business domain

Trước hết, xác định business domain của công ty:

- (Các) business domain của tổ chức là gì?
- Khách hàng của tổ chức là ai?
- Tổ chức cung cấp dịch vụ, hay giá trị, gì cho khách hàng?
- Tổ chức đang cạnh tranh với những công ty hoặc sản phẩm nào?

Trả lời các câu hỏi này sẽ cho bạn cái nhìn từ trên cao về các mục tiêu cấp cao của công ty. Tiếp theo, hãy “phóng to” vào domain và tìm các khối xây dựng nghiệp vụ mà tổ chức sử dụng để đạt các mục tiêu cấp cao đó: các subdomain.

Một heuristic ban đầu tốt là sơ đồ tổ chức của công ty: các phòng ban và đơn vị tổ chức khác. Hãy xem các đơn vị này phối hợp ra sao để công ty cạnh tranh trong business domain của mình.

Ngoài ra, hãy tìm dấu hiệu của các loại subdomain cụ thể.

#### Core subdomain

Để xác định core subdomain của công ty, hãy tìm điều làm công ty khác biệt với đối thủ:

- Công ty có “bí quyết” nào mà đối thủ không có? Chẳng hạn sở hữu trí tuệ, như bằng sáng chế và thuật toán tự thiết kế?
- Nhớ rằng lợi thế cạnh tranh, và do đó các core subdomain, không nhất thiết mang tính kỹ thuật. Công ty có lợi thế cạnh tranh phi kỹ thuật không? Ví dụ, khả năng tuyển được nhân sự hàng đầu, tạo ra thiết kế nghệ thuật độc đáo, v.v.?

Một heuristic mạnh mẽ nhưng đáng buồn khác cho core subdomain là tìm ra các thành phần phần mềm được thiết kế tệ nhất: những big ball of mud mà mọi kỹ sư đều ghét nhưng business không muốn viết lại từ đầu vì rủi ro kinh doanh đi kèm. Mấu chốt ở đây là hệ thống legacy không thể được thay bằng một hệ thống làm sẵn (vì như thế nó đã là generic subdomain), và mọi sửa đổi đối với nó đều kéo theo rủi ro kinh doanh.

#### Generic subdomain

Để xác định generic subdomain, hãy tìm các giải pháp mua sẵn, dịch vụ thuê bao, hoặc việc tích hợp phần mềm open source. Như bạn đã học ở Chương 1, cùng những giải pháp làm sẵn đó hẳn cũng có sẵn cho các công ty cạnh tranh, và việc họ dùng chung giải pháp đó không gây tác động kinh doanh nào đến công ty bạn.

#### Supporting subdomain

Với supporting subdomain, hãy tìm các thành phần phần mềm còn lại, không thể thay bằng giải pháp làm sẵn nhưng cũng không trực tiếp mang lại lợi thế cạnh tranh. Nếu code ở tình trạng tệ, nó gây ít phản ứng cảm xúc hơn từ kỹ sư vì hiếm khi thay đổi. Do đó, tác động của thiết kế phần mềm chưa tối ưu không nghiêm trọng bằng ở core subdomain.

Bạn không cần xác định tất cả core subdomain. Làm vậy không thực tế, thậm chí không thể, ngay cả với công ty cỡ vừa. Thay vào đó, hãy xác định cấu trúc tổng thể, nhưng chú ý kỹ hơn đến những subdomain liên quan nhất đến các hệ thống phần mềm bạn đang làm.

### Khám phá thiết kế hiện tại

Khi đã quen với problem domain, bạn có thể tiếp tục tìm hiểu giải pháp và các quyết định thiết kế của nó. Đầu tiên, bắt đầu với các thành phần cấp cao. Chúng không nhất thiết là bounded context theo nghĩa DDD, mà là các ranh giới được dùng để phân rã business domain thành các subsystem.

Đặc tính cần tìm là lifecycle tách rời của các thành phần. Ngay cả khi các subsystem được quản lý trong cùng một repository source control (mono-repo), hay mọi thành phần nằm trong một codebase monolithic, hãy kiểm tra cái nào có thể được phát triển, test và deploy độc lập với những cái khác.

#### Đánh giá thiết kế chiến thuật

Với mỗi thành phần cấp cao, hãy kiểm tra nó chứa những business subdomain nào và đã có những quyết định thiết kế kỹ thuật nào: pattern nào được dùng để hiện thực business logic và định nghĩa kiến trúc của thành phần?

Giải pháp có phù hợp với độ phức tạp của vấn đề không? Có chỗ nào cần design pattern công phu hơn không? Ngược lại, có subdomain nào có thể đi đường tắt hoặc dùng giải pháp mua sẵn hiện có không? Hãy dùng thông tin này để đưa ra quyết định chiến lược và chiến thuật khôn ngoan hơn.

#### Đánh giá thiết kế chiến lược

Dùng hiểu biết về các thành phần cấp cao để vẽ context map của thiết kế hiện tại, như thể các thành phần cấp cao này là bounded context. Xác định và theo dõi quan hệ giữa các thành phần theo các pattern tích hợp bounded context.

Cuối cùng, phân tích context map thu được và đánh giá kiến trúc từ góc nhìn domain-driven design. Có quyết định thiết kế chiến lược nào chưa tối ưu không? Ví dụ:

- Nhiều đội cùng làm trên một thành phần cấp cao
- Core subdomain bị hiện thực trùng lặp
- Core subdomain được một công ty thuê ngoài hiện thực
- Ma sát do việc tích hợp thường xuyên thất bại
- Các mô hình gượng gạo lan ra từ dịch vụ bên ngoài và hệ thống legacy

Những hiểu biết này là điểm khởi đầu tốt để lập kế hoạch hiện đại hóa thiết kế. Nhưng trước hết, với hiểu biết sâu hơn về cả problem space (business domain) lẫn solution space (thiết kế hiện tại), hãy tìm domain knowledge đã bị mất. Như đã bàn ở Chương 11, kiến thức về business domain có thể mất vì nhiều lý do. Vấn đề này phổ biến và nghiêm trọng ở core subdomain, nơi business logic vừa phức tạp vừa tối quan trọng với business. Nếu gặp trường hợp như vậy, hãy điều phối các phiên EventStorming để cố khôi phục kiến thức. Đồng thời, dùng phiên EventStorming làm nền tảng để nuôi dưỡng ubiquitous language.

## Chiến lược hiện đại hóa

Những nỗ lực “viết lại toàn bộ”, trong đó các kỹ sư cố viết lại hệ thống từ đầu, lần này thiết kế và hiện thực cả hệ thống cho đúng, hiếm khi thành công. Ban lãnh đạo ủng hộ những cuộc đại tu kiến trúc như vậy còn hiếm hơn.

Cách an toàn hơn để cải thiện thiết kế của hệ thống hiện có là nghĩ lớn nhưng bắt đầu nhỏ. Như Eric Evans nói, không phải toàn bộ một hệ thống lớn đều sẽ được thiết kế tốt. Đó là sự thật ta phải chấp nhận, và do đó phải quyết định một cách chiến lược nên đầu tư nỗ lực hiện đại hóa vào đâu. Điều kiện tiên quyết để quyết định là có ranh giới phân chia các subdomain của hệ thống. Ranh giới không nhất thiết phải là vật lý, biến mỗi subdomain thành một bounded context đầy đủ. Thay vào đó, hãy bắt đầu bằng việc đảm bảo ít nhất các ranh giới logic (namespace, module và package, tùy technology stack) khớp với ranh giới của các subdomain, như trong Hình 13-1.

![Hình 13-1. Tổ chức lại các module của bounded context để phản ánh ranh giới của các business subdomain thay vì các pattern hiện thực kỹ thuật](images/13-domain-driven-design-in-the-real-world/fig-01.png)

*Hình 13-1. Tổ chức lại các module của bounded context để phản ánh ranh giới của các business subdomain thay vì các pattern hiện thực kỹ thuật*

Điều chỉnh các module của hệ thống là một dạng refactoring tương đối an toàn. Bạn không sửa business logic, chỉ đặt lại các type vào một cấu trúc ngăn nắp hơn. Tuy vậy, hãy đảm bảo các tham chiếu theo tên type đầy đủ, chẳng hạn việc nạp thư viện động, reflection, v.v., không bị hỏng.

Ngoài ra, hãy theo dõi business logic của các subdomain được hiện thực ở các codebase khác: stored procedure trong database, serverless function, v.v. Hãy đảm bảo đưa ranh giới mới vào cả những nền tảng đó. Ví dụ, nếu một phần logic được xử lý trong stored procedure của database, hãy đổi tên các procedure để phản ánh module chúng thuộc về, hoặc tạo một database schema riêng và chuyển các stored procedure sang.

### Hiện đại hóa chiến lược

Như đã bàn ở Chương 10, việc vội vàng phân rã hệ thống thành các bounded context nhỏ nhất có thể là rủi ro. Chúng ta sẽ bàn chi tiết hơn về bounded context và microservices ở chương sau. Lúc này, hãy tìm chỗ thu được nhiều giá trị nhất khi biến ranh giới logic thành ranh giới vật lý. Quá trình tách một (hoặc nhiều) bounded context bằng cách biến ranh giới logic thành vật lý được thể hiện trong Hình 13-2.

Các câu hỏi nên tự đặt:

- Có nhiều đội cùng làm trên một codebase không? Nếu có, tách rời lifecycle phát triển bằng cách định nghĩa bounded context cho từng đội.
- Các thành phần khác nhau có đang dùng những mô hình mâu thuẫn không? Nếu có, chuyển các mô hình mâu thuẫn vào các bounded context riêng.

![Hình 13-2. Tách một bounded context bằng cách biến ranh giới logic thành ranh giới vật lý](images/13-domain-driven-design-in-the-real-world/fig-02.png)

*Hình 13-2. Tách một bounded context bằng cách biến ranh giới logic thành ranh giới vật lý*

Khi đã có số bounded context tối thiểu cần thiết, hãy xem xét quan hệ và các pattern tích hợp giữa chúng. Xem các đội làm trên những bounded context khác nhau giao tiếp và cộng tác ra sao. Đặc biệt khi họ giao tiếp qua kiểu tích hợp ad hoc hoặc giống shared kernel, các đội có mục tiêu chung và mức độ cộng tác đủ không?

Chú ý đến những vấn đề mà các pattern tích hợp context có thể giải quyết:

- **Quan hệ customer–supplier**: Như đã bàn ở Chương 11, sự phát triển của tổ chức có thể làm các pattern giao tiếp và cộng tác trước đó không còn hiệu lực. Hãy tìm các thành phần được thiết kế cho quan hệ *partnership* giữa nhiều đội kỹ sư, nhưng quan hệ partnership đó không còn duy trì được. Refactor sang kiểu quan hệ customer–supplier phù hợp (conformist, anticorruption layer, hoặc open-host service).
- **Anticorruption layer**: Anticorruption layer có thể hữu ích để bảo vệ bounded context khỏi các hệ thống legacy, đặc biệt khi hệ thống legacy dùng những mô hình kém hiệu quả có xu hướng lan sang các thành phần downstream. Một trường hợp phổ biến khác để hiện thực anticorruption layer là bảo vệ bounded context khỏi những thay đổi thường xuyên trong public interface của một service upstream mà nó sử dụng.
- **Open-host service**: Nếu thay đổi trong chi tiết hiện thực của một thành phần thường lan ra khắp hệ thống và ảnh hưởng đến các consumer của nó, hãy cân nhắc biến nó thành open-host service: tách mô hình hiện thực của nó khỏi public API mà nó công bố.
- **Separate ways**: Đặc biệt ở tổ chức lớn, bạn có thể gặp ma sát giữa các đội kỹ sư do phải cộng tác và cùng phát triển một chức năng dùng chung. Nếu chức năng “gây bất hòa” đó không tối quan trọng với business, tức không phải core subdomain, các đội có thể đi *separate ways* và tự hiện thực giải pháp riêng, loại bỏ nguồn gây ma sát.

### Hiện đại hóa chiến thuật

Trước tiên và quan trọng nhất, từ góc độ chiến thuật, hãy tìm những chỗ lệch “đau đớn” nhất giữa giá trị kinh doanh và chiến lược hiện thực, chẳng hạn core subdomain hiện thực bằng các pattern không tương xứng với độ phức tạp của mô hình, như transaction script hoặc active record. Những thành phần hệ thống tác động trực tiếp đến thành công của business này phải thay đổi thường xuyên nhất, nhưng lại khổ sở khi bảo trì và phát triển do thiết kế kém.

### Nuôi dưỡng ubiquitous language

Điều kiện tiên quyết để hiện đại hóa một thiết kế thành công là domain knowledge và mô hình hiệu quả của business domain. Như tôi đã nhắc nhiều lần trong cuốn sách này, ubiquitous language của domain-driven design là thiết yếu để đạt được kiến thức và xây dựng một mô hình giải pháp hiệu quả.

Đừng quên lối tắt của domain-driven design để thu thập domain knowledge: EventStorming. Dùng EventStorming để cùng domain expert xây dựng ubiquitous language và khám phá codebase legacy, đặc biệt khi codebase là một mớ hỗn độn không tài liệu mà chẳng ai thực sự hiểu. Tập hợp mọi người liên quan đến chức năng của nó và khám phá business domain. EventStorming là công cụ tuyệt vời để khôi phục domain knowledge.

Khi đã được trang bị domain knowledge và (các) mô hình của nó, hãy quyết định pattern hiện thực business logic nào phù hợp nhất với chức năng nghiệp vụ đang xét. Để bắt đầu, dùng các design heuristic mô tả ở Chương 10. Quyết định tiếp theo là về chiến lược hiện đại hóa: thay dần cả các thành phần của hệ thống (pattern strangler), hay refactor dần giải pháp hiện có.

#### Pattern strangler

*Strangler fig* (đa bóp nghẹt), như trong Hình 13-3, là một họ cây nhiệt đới có chung một kiểu sinh trưởng đặc biệt: strangler mọc đè lên cây khác, gọi là cây chủ. Strangler bắt đầu cuộc đời là một hạt trên các cành cao của cây chủ. Khi lớn lên, nó vươn dần xuống cho đến khi bén rễ vào đất. Cuối cùng, strangler mọc tán lá che lấp cây chủ, khiến cây chủ chết.

![Hình 13-3. Một cây strangler fig mọc trên cây chủ](images/13-domain-driven-design-in-the-real-world/fig-03.png)

*Hình 13-3. Một cây strangler fig mọc trên cây chủ (nguồn: https://unsplash.com/photos/y_l5tep9wxI)*

Pattern migration strangler dựa trên cùng động lực sinh trưởng như loài cây mà pattern được đặt tên theo. Ý tưởng là tạo một bounded context mới (strangler), dùng nó để hiện thực các yêu cầu mới, và dần dần chuyển chức năng của context legacy vào đó. Đồng thời, ngoại trừ hotfix và các trường hợp khẩn cấp khác, việc phát triển bounded context legacy dừng lại. Cuối cùng, mọi chức năng được chuyển sang bounded context mới (strangler), và theo đúng phép so sánh, dẫn đến cái chết của cây chủ: codebase legacy.

Thông thường, pattern strangler được dùng song hành với pattern façade: một lớp abstraction mỏng đóng vai trò public interface và chịu trách nhiệm chuyển tiếp request đến bounded context legacy hoặc bounded context đã hiện đại hóa để xử lý. Khi migration hoàn tất, tức khi cây chủ chết, façade được gỡ bỏ vì không còn cần thiết (xem Hình 13-4).

![Hình 13-4. Lớp façade chuyển tiếp request dựa trên trạng thái chuyển chức năng từ hệ thống legacy sang hệ thống hiện đại hóa; khi migration hoàn tất, cả façade lẫn hệ thống legacy đều bị gỡ bỏ](images/13-domain-driven-design-in-the-real-world/fig-04.png)

*Hình 13-4. Lớp façade chuyển tiếp request dựa trên trạng thái chuyển chức năng từ hệ thống legacy sang hệ thống hiện đại hóa; khi migration hoàn tất, cả façade lẫn hệ thống legacy đều bị gỡ bỏ*

Trái với nguyên tắc mỗi bounded context là một subsystem riêng, và do đó không được dùng chung database với bounded context khác, quy tắc này có thể được nới lỏng khi hiện thực pattern strangler. Cả context hiện đại hóa lẫn context legacy có thể dùng cùng một database để tránh việc tích hợp phức tạp giữa các context, mà trong nhiều trường hợp có thể kéo theo distributed transaction, vì cả hai context phải làm việc trên cùng dữ liệu, như trong Hình 13-5.

Điều kiện để uốn quy tắc một database cho mỗi bounded context là cuối cùng, và càng sớm càng tốt, context legacy sẽ được cho nghỉ hưu, và database sẽ chỉ được bản hiện thực mới sử dụng.

![Hình 13-5. Cả hệ thống legacy lẫn hệ thống hiện đại hóa tạm thời làm việc với cùng một database](images/13-domain-driven-design-in-the-real-world/fig-05.png)

*Hình 13-5. Cả hệ thống legacy lẫn hệ thống hiện đại hóa tạm thời làm việc với cùng một database*

Một phương án thay thế cho migration kiểu strangler là hiện đại hóa codebase legacy ngay tại chỗ, còn gọi là *refactoring*.

#### Refactoring các quyết định thiết kế chiến thuật

Ở Chương 11, bạn đã học các khía cạnh khác nhau của việc migration các quyết định thiết kế chiến thuật. Tuy nhiên, có hai điểm tinh tế cần lưu ý khi hiện đại hóa codebase legacy.

Thứ nhất, các bước tăng dần nhỏ an toàn hơn viết lại toàn bộ. Vì vậy, đừng refactor một transaction script hay active record thẳng sang event-sourced domain model. Thay vào đó, hãy đi qua bước trung gian là thiết kế state-based aggregate. Đầu tư công sức tìm ranh giới aggregate hiệu quả. Đảm bảo mọi business logic liên quan nằm trong các ranh giới đó. Đi từ state-based aggregate sang event-sourced aggregate sẽ an toàn hơn gấp nhiều bậc so với việc phát hiện ranh giới transaction sai trong một event-sourced aggregate.

Thứ hai, theo cùng lý lẽ đi từng bước nhỏ, việc refactor sang domain model không cần là một thay đổi nguyên tử. Thay vào đó, bạn có thể đưa dần các thành phần của pattern domain model vào.

Bắt đầu bằng việc tìm các value object tiềm năng. Object immutable có thể giảm đáng kể độ phức tạp của giải pháp, ngay cả khi bạn không dùng domain model đầy đủ.

Như đã bàn ở Chương 11, refactor active record thành aggregate không cần làm xong trong một đêm. Có thể làm theo từng bước. Bắt đầu bằng việc gom business logic liên quan. Tiếp theo, phân tích ranh giới transaction. Có quyết định nào đòi hỏi strong consistency nhưng lại thao tác trên dữ liệu eventually consistent không? Hay ngược lại, giải pháp có đang áp đặt strong consistency ở chỗ eventual consistency là đủ không? Khi phân tích codebase, đừng quên rằng các quyết định này được dẫn dắt bởi mối quan tâm nghiệp vụ, không phải công nghệ. Chỉ sau khi phân tích kỹ các yêu cầu về transaction, bạn mới nên thiết kế ranh giới của aggregate.

Cuối cùng, khi cần thiết trong lúc refactor hệ thống legacy, hãy bảo vệ codebase mới khỏi các mô hình cũ bằng anticorruption layer, và bảo vệ các consumer khỏi thay đổi trong codebase legacy bằng cách hiện thực open-host service và công bố published language.

## Domain-Driven Design thực dụng

Như đã bàn ở phần mở đầu chương, áp dụng domain-driven design không phải là việc được ăn cả, ngã về không. Bạn không cần áp dụng mọi công cụ DDD cung cấp. Ví dụ, vì lý do nào đó, các tactical pattern có thể không hiệu quả với bạn. Có thể bạn thích dùng design pattern khác vì chúng hợp với domain cụ thể của bạn hơn, hoặc đơn giản vì bạn thấy các pattern khác hiệu quả hơn. Hoàn toàn ổn!

Chỉ cần bạn phân tích business domain và chiến lược của nó, tìm các mô hình hiệu quả để giải các bài toán cụ thể, và quan trọng nhất, đưa ra quyết định thiết kế dựa trên nhu cầu của business domain: đó chính là domain-driven design!

Đáng nhắc lại rằng domain-driven design không phải là chuyện aggregate hay value object. Domain-driven design là để business *domain dẫn dắt* các quyết định *thiết kế* phần mềm.

## Thuyết phục người khác dùng Domain-Driven Design

Khi trình bày chủ đề này ở các hội nghị công nghệ, có một câu hỏi tôi gần như lần nào cũng nhận được: “Nghe hay đấy, nhưng làm sao để tôi ‘bán’ domain-driven design cho đội và ban lãnh đạo?” Đó là một câu hỏi cực kỳ quan trọng.

Bán hàng khó, và cá nhân tôi ghét bán hàng. Dẫu vậy, nghĩ kỹ thì thiết kế phần mềm là bán hàng. Chúng ta đang bán ý tưởng của mình cho đội, cho ban lãnh đạo, hoặc cho khách hàng. Tuy nhiên, một phương pháp luận bao trùm nhiều khía cạnh quyết định thiết kế đến vậy, thậm chí vươn ra ngoài vùng kỹ thuật để lôi kéo các stakeholder khác, có thể cực kỳ khó bán.

Sự ủng hộ của ban lãnh đạo là thiết yếu để tạo ra bất kỳ thay đổi đáng kể nào trong tổ chức. Tuy nhiên, trừ khi các quản lý cấp cao đã quen với domain-driven design hoặc sẵn lòng đầu tư thời gian để hiểu giá trị kinh doanh của phương pháp luận này, nó không phải điều họ ưu tiên nghĩ tới, nhất là vì DDD kéo theo một sự chuyển dịch có vẻ lớn trong quy trình kỹ thuật. May thay, điều đó không có nghĩa là bạn không thể dùng domain-driven design.

### Domain-Driven Design ngầm

Hãy biến domain-driven design thành một phần trong hộp công cụ nghề nghiệp của bạn, chứ không phải chiến lược của tổ chức. Các pattern và practice của DDD là kỹ thuật công nghệ, và vì kỹ nghệ phần mềm là công việc của bạn, hãy dùng chúng!

Hãy xem cách đưa DDD vào công việc hằng ngày mà không làm ầm ĩ.

#### Ubiquitous language

Dùng ubiquitous language là practice nền tảng của domain-driven design. Nó thiết yếu cho việc khám phá domain knowledge, giao tiếp, và mô hình hóa giải pháp hiệu quả.

May mắn là practice này đơn giản đến mức gần như là lẽ thường. Hãy lắng nghe kỹ ngôn ngữ mà các stakeholder dùng khi nói về business domain. Nhẹ nhàng lái thuật ngữ ra khỏi biệt ngữ kỹ thuật và hướng về ý nghĩa nghiệp vụ.

Tìm các thuật ngữ không nhất quán và hỏi cho rõ. Ví dụ, nếu một thứ có nhiều tên, hãy tìm lý do. Có phải các mô hình khác nhau đang đan xen trong cùng một giải pháp? Tìm các context và làm chúng rõ ràng. Nếu nghĩa giống nhau, hãy theo lẽ thường và đề nghị dùng một thuật ngữ.

Ngoài ra, giao tiếp với domain expert càng nhiều càng tốt. Những nỗ lực này không nhất thiết đòi hỏi họp chính thức. Chỗ máy nước uống và giờ giải lao uống cà phê là chất xúc tác giao tiếp tuyệt vời. Hãy trò chuyện với domain expert về business domain. Thử dùng ngôn ngữ của họ. Tìm những chỗ khó hiểu và hỏi cho rõ. Đừng lo, domain expert thường vui vẻ cộng tác với những kỹ sư thật lòng muốn tìm hiểu về problem domain!

Quan trọng nhất, dùng ubiquitous language trong code và mọi giao tiếp liên quan đến dự án. Hãy kiên nhẫn. Thay đổi thuật ngữ đã được dùng trong tổ chức một thời gian sẽ tốn thời gian, nhưng rồi nó sẽ được chấp nhận.

#### Bounded context

Khi khám phá các phương án phân rã khả dĩ, hãy dựa vào các nguyên lý làm nền cho pattern bounded context:

- Vì sao thiết kế các mô hình hướng vấn đề tốt hơn một mô hình duy nhất cho mọi use case? Vì giải pháp “tất cả trong một” hiếm khi hiệu quả cho bất cứ việc gì.
- Vì sao một bounded context không thể chứa các mô hình mâu thuẫn? Vì cognitive load và độ phức tạp của giải pháp tăng lên.
- Vì sao để nhiều đội cùng làm trên một codebase là ý tồi? Vì gây ma sát và cản trở cộng tác giữa các đội.

Dùng cùng kiểu lý luận đó cho các pattern tích hợp bounded context: đảm bảo bạn hiểu vấn đề mà mỗi pattern được cho là sẽ giải quyết.

#### Quyết định thiết kế chiến thuật

Khi bàn về tactical design pattern, đừng viện đến uy quyền: “Dùng aggregate ở đây đi vì sách DDD bảo thế!” Thay vào đó, hãy viện đến logic. Ví dụ:

- Vì sao ranh giới transaction tường minh lại quan trọng? Để bảo vệ tính nhất quán của dữ liệu.
- Vì sao một database transaction không được sửa quá một instance của aggregate? Để đảm bảo các consistency boundary đúng đắn.
- Vì sao thành phần bên ngoài không được sửa trực tiếp state của aggregate? Để đảm bảo mọi business logic liên quan được đặt cùng chỗ và không bị lặp.
- Vì sao không thể chuyển bớt một phần chức năng của aggregate sang stored procedure? Để đảm bảo không có logic bị lặp. Logic bị lặp, đặc biệt ở các thành phần xa nhau về logic và vật lý của hệ thống, có xu hướng lệch nhau và dẫn đến hỏng dữ liệu.
- Vì sao nên cố giữ ranh giới aggregate nhỏ? Vì phạm vi transaction rộng sẽ vừa tăng độ phức tạp của aggregate vừa ảnh hưởng xấu đến hiệu năng.
- Vì sao, thay vì event sourcing, ta không thể chỉ ghi event vào logfile? Vì không có đảm bảo nhất quán dữ liệu dài hạn.

Nói đến event sourcing, khi giải pháp đòi hỏi event-sourced domain model, việc hiện thực pattern này có thể khó thuyết phục. Hãy xem một chiêu điều khiển tâm trí kiểu Jedi có thể giúp ích.

#### Event-sourced domain model

Dù có nhiều ưu điểm, event sourcing nghe quá cực đoan với nhiều người. Cũng như mọi điều đã bàn trong sách, giải pháp là để business domain dẫn dắt quyết định này.

Hãy nói chuyện với domain expert. Cho họ xem mô hình state-based và event-based. Giải thích sự khác biệt và những lợi thế event sourcing mang lại, đặc biệt về chiều thời gian. Thường thì họ sẽ phấn khích với mức độ hiểu biết sâu mà nó cung cấp và tự mình ủng hộ event sourcing.

Và trong lúc tương tác với domain expert, đừng quên trau dồi ubiquitous language!

## Kết luận

Trong chương này, bạn đã học nhiều kỹ thuật tận dụng công cụ domain-driven design trong các tình huống thực tế: khi làm dự án brownfield và codebase legacy, và không nhất thiết với một đội chuyên gia DDD.

Như ở dự án greenfield, luôn bắt đầu bằng việc phân tích business domain. Mục tiêu của công ty và chiến lược để đạt chúng là gì? Dùng cơ cấu tổ chức và các quyết định thiết kế phần mềm hiện có để xác định các subdomain của tổ chức và loại của chúng. Với kiến thức này, lập kế hoạch chiến lược hiện đại hóa. Tìm các pain point. Tìm cách thu được nhiều giá trị kinh doanh nhất. Hiện đại hóa code legacy bằng refactoring hoặc bằng cách thay thế các thành phần liên quan. Cách nào thì cũng làm dần dần. Viết lại toàn bộ mang theo rủi ro nhiều hơn giá trị kinh doanh!

Cuối cùng, bạn có thể dùng công cụ domain-driven design ngay cả khi DDD chưa được áp dụng rộng rãi trong tổ chức. Dùng đúng công cụ, và khi bàn luận với đồng nghiệp, luôn dùng logic và các nguyên lý đằng sau mỗi pattern.

Chương này kết thúc phần bàn về bản thân domain-driven design. Ở Phần IV, bạn sẽ tìm hiểu sự tương tác giữa DDD với các phương pháp luận và pattern khác.

## Bài tập

1. Giả sử bạn muốn đưa công cụ và practice của domain-driven design vào một dự án brownfield. Bước đầu tiên của bạn là gì?
  - a. Refactor toàn bộ business logic sang event-sourced domain model.
  - b. Phân tích business domain của tổ chức và chiến lược của nó.
  - c. Cải thiện các thành phần của hệ thống bằng cách đảm bảo chúng tuân theo các nguyên lý của bounded context đúng nghĩa.
  - d. Không thể dùng domain-driven design trong dự án brownfield.
2. Trong quá trình migration, pattern strangler mâu thuẫn với một số nguyên lý cốt lõi của domain-driven design theo những cách nào? Chọn tất cả đáp án đúng.
  - a. Nhiều bounded context đang dùng một database chung.
  - b. Nếu bounded context được hiện đại hóa là core subdomain, phần hiện thực của nó bị trùng lặp ở bản cũ và bản mới.
  - c. Nhiều đội cùng làm trên một bounded context.
3. Vì sao nhìn chung không nên refactor business logic kiểu active record thẳng sang event-sourced domain model? Chọn tất cả đáp án đúng.
  - a. Mô hình state-based giúp refactor ranh giới của aggregate dễ hơn trong quá trình học hỏi.
  - b. Đưa các thay đổi lớn vào dần dần thì an toàn hơn.
4. Khi bạn đang giới thiệu pattern aggregate, đồng nghiệp hỏi vì sao aggregate không thể tham chiếu đến mọi entity có thể có, để từ một chỗ duy nhất duyệt được toàn bộ business domain. Bạn trả lời thế nào?
