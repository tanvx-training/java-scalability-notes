# Chương 2. Quy trình ra quyết định trong Software Architecture

Chương này xem xét kỹ việc ra quyết định trong software architecture, coi đó là nền tảng của việc phát triển phần mềm thành công. Nội dung bao gồm bản chất của các quyết định kiến trúc, các loại quyết định thường gặp và quy trình để đưa ra chúng. Chương trình bày các yếu tố và trade-off ảnh hưởng đến quyết định kiến trúc, đánh giá trade-off bằng **architecture trade-offs analysis method** (**ATAM**, phương pháp phân tích trade-off kiến trúc) cùng các case study minh họa ứng dụng thực tế. Chương nhấn mạnh sự cần thiết phải gắn quyết định kiến trúc với mục tiêu kinh doanh, nêu chi tiết các chiến lược để đạt sự gắn kết này, và ghi lại quyết định bằng **Architectural Decision Record** (**ADR**) để bảo đảm sự rõ ràng và tính liên tục. Nhìn chung, chương đóng vai trò cẩm nang giúp architect đưa ra quyết định có cơ sở, phù hợp cả mục tiêu kỹ thuật lẫn kinh doanh, hướng đến những giải pháp phần mềm vững chắc và mở rộng được.

Chương này sẽ đề cập các chủ đề sau:

- Làm sáng tỏ quy trình ra quyết định
- Xem xét kỹ các yếu tố kiến trúc
- Trade-off khi ra quyết định kiến trúc
- Gắn quyết định kiến trúc với mục tiêu kinh doanh

Đến cuối chương, bạn sẽ hiểu về việc ra quyết định trong software architecture, gồm cách định nghĩa quyết định, các loại quyết định kiến trúc, quy trình, trade-off và cách đánh giá chúng bằng ATAM. Chương cũng nêu bật ý nghĩa của việc gắn quyết định với mục tiêu kinh doanh và ghi lại chúng bằng ADR. Chương này chuẩn bị cho bạn tự tin xử lý những phức tạp của việc ra quyết định kiến trúc và bàn giao những giải pháp phần mềm vững chắc, phù hợp với mục tiêu kinh doanh.

## Làm sáng tỏ quy trình ra quyết định

Ra quyết định là quá trình lựa chọn về những vấn đề quan trọng, đặc biệt trong bối cảnh tập thể hay tổ chức.

Quy trình này đóng vai trò cẩm nang để đưa ra các quyết định có cân nhắc kỹ một cách có hệ thống. Điều này rất quan trọng vì một quyết định sai có thể dẫn đến tình huống thảm họa, tức là mất thời gian, tiền bạc và công việc kinh doanh. Vậy quyết định là gì?

Trước khi đọc tiếp, hãy suy nghĩ và thử trả lời câu hỏi này.

### Quyết định là gì?

Nếu tra từ điển, bạn sẽ thấy các câu trả lời nói rằng quyết định là một kết luận hay giải pháp đạt được sau khi cân nhắc phương án tốt nhất hoặc phù hợp nhất. Để quyết định, ta phải có nhiều phương án và một vấn đề hay nhu cầu. Nếu chỉ có một phương án, ta không phải quyết định gì; ta chỉ có đúng một phương án đó. Tuy nhiên, khi có nhiều phương án, việc lựa chọn trở nên phức tạp hơn, và ta cần thứ gì đó hỗ trợ chọn ra phương án tốt nhất hay phù hợp nhất. Đây là lúc quy trình ra quyết định phát huy tác dụng. Giờ đã làm rõ thế nào là một quyết định, hãy cùng khám phá một số quyết định software architecture phổ biến.

### Các quyết định software architecture

**Quyết định software architecture** là những lựa chọn trọng yếu định hình cấu trúc và chức năng của một hệ thống phần mềm. Chúng liên quan đến việc chọn chiến lược và công nghệ phù hợp để hỗ trợ việc thiết kế và phát triển phần mềm nói chung, và ảnh hưởng đáng kể đến chất lượng, hiệu năng, khả năng bảo trì cũng như sự phát triển tương lai của phần mềm. Các quyết định này được đưa ra trong bối cảnh yêu cầu, ràng buộc và mục tiêu cụ thể, thường thuộc các lĩnh vực sau:

- **Tổ chức cấu trúc**: Khi thiết kế phần mềm, điều thiết yếu là xác định cách bố trí mức cao của các component và sự tương tác giữa chúng. Việc này có thể bao gồm chọn giữa các phong cách kiến trúc như microservices, monolithic, event-driven và service-oriented architecture.
- **Technology stack**: Chọn ngôn ngữ lập trình, framework, database và công cụ phù hợp với nhu cầu của dự án.
- **Quản lý dữ liệu**: Gồm các quyết định về lưu trữ, truy cập và thao tác dữ liệu, bao gồm chọn giữa SQL và NoSQL database, mô hình hóa dữ liệu và chiến lược phân phối dữ liệu.
- **Giao tiếp giữa các component**: Gồm việc quyết định giao thức giao tiếp giữa các component của hệ thống, như REST API, message queue và service bus.
- **Thuộc tính định lượng**: Scalability, hiệu năng, availability, độ tin cậy và mức sử dụng tài nguyên là những yêu cầu phổ biến đòi hỏi phải ra quyết định. Chúng đo được và biểu diễn được bằng con số, nên mang tính khách quan, nhờ đó dễ lượng hóa, so sánh và phân tích thống kê hơn. Ví dụ, về scalability và hiệu năng, ta cần xác định chiến lược xử lý sự tăng trưởng người dùng, khối lượng dữ liệu và tần suất transaction mà không hy sinh hiệu năng. Việc này bao gồm quyết định về load balancing, caching và distributed computing.
- **Thuộc tính chất lượng**: Các yêu cầu như maintainability, usability, tính linh hoạt, portability, bảo mật và testability cần được đáp ứng bằng cách chọn chiến lược và công cụ testing, monitoring và logging phù hợp. Về bảo mật, muốn bảo đảm an toàn hệ thống cần quyết định về các khía cạnh như authentication, authorization, mã hóa dữ liệu và tuân thủ các tiêu chuẩn, quy định bảo mật.
- **Deployment và hạ tầng**: Các quyết định về việc deploy phần mềm, gồm hosting trên cloud hay on-premises, containerization và công cụ orchestration.
- **Nguyên tắc và pattern thiết kế**: Bằng việc áp dụng các nguyên tắc và pattern thiết kế chuẩn hóa, như SOLID, **model-view-controller** (**MVC**), Factory và Singleton, ta có thể nâng cao chất lượng code và khả năng tái sử dụng nhờ giải quyết các vấn đề chung một cách nhất quán.

Các quyết định liên quan đến software architecture rất quan trọng vì chúng có thể để lại hệ quả lâu dài, thường tốn kém, và một khi đã hiện thực thì khó thay đổi. Chúng có thể ảnh hưởng đáng kể đến thành bại của một dự án phần mềm. Những quyết định này thường có sự tham gia của nhiều stakeholder, như architect, lập trình viên, quản lý dự án và đôi khi cả khách hàng. Điều này bảo đảm quyết định khớp với mục tiêu kinh doanh, yêu cầu kỹ thuật và các ràng buộc. Tiếp theo, chúng ta sẽ đi sâu vào quy trình ra quyết định và bàn cách áp dụng nó vào software architecture.

### Khám phá các quy trình ra quyết định

Ta đã thấy ra quyết định là quá trình quyết định về một điều quan trọng, đặc biệt trong một nhóm người hay một tổ chức. Trong software architecture, quy trình ra quyết định là khung dẫn đường, lèo lái dự án từ ý tưởng đến khi hoàn thành. Các quy trình này không phải những lựa chọn tùy tiện mà là các cách tiếp cận có hệ thống để vượt qua địa hình phức tạp gồm các cân nhắc kỹ thuật, mục tiêu kinh doanh và động lực giữa các stakeholder. Nó bao gồm một cách tiếp cận có cấu trúc để chọn, đánh giá và hiện thực các lựa chọn thiết kế trọng yếu định nghĩa nên hệ thống. Chúng bao hàm việc khảo sát kỹ các phương án sẵn có, đánh giá hệ quả và cam kết có ý thức với con đường đã chọn.

Chất lượng của việc ra quyết định trong software architecture ảnh hưởng sâu sắc đến thành công của dự án phần mềm.

#### Nhận diện các cách tiếp cận ra quyết định

Điều thiết yếu là biết các cách tiếp cận khác nhau để ra quyết định. Ra quyết định trong software architecture có thể bao gồm chọn giữa một hay nhiều phương án. Tùy tình huống và nguồn lực sẵn có, có thể dùng nhiều hơn một cách tiếp cận.

*Hình 2.1* trình bày các cách tiếp cận ra quyết định.

![Hình 2.1. Các cách tiếp cận ra quyết định](images/02-decision-making-processes-in-software-architecture/fig-01.jpg)

*Hình 2.1. Các cách tiếp cận ra quyết định*

Mỗi cách tiếp cận có đặc điểm và ứng dụng riêng. Hãy đi sâu vào từng cách:

- **Rational (duy lý)**: Ra quyết định duy lý là quá trình có hệ thống và phân tích. Nó gồm xác định yêu cầu, đưa ra các phương án, đánh giá chúng theo tiêu chí và chọn giải pháp tốt nhất. Cách này giả định người ra quyết định có thông tin đầy đủ và đánh giá khách quan được từng phương án.
- **Incremental (tăng dần)**: Ra quyết định tăng dần là đi từng bước nhỏ, vừa sức. Cách này đặc biệt có lợi trong các dự án phức tạp, nơi khó dự đoán trước mọi yêu cầu và thách thức. Quyết định được đưa ra khi dự án tiến triển, cho phép linh hoạt và thích ứng với hoàn cảnh thay đổi.
- **Satisficing (chấp nhận đủ tốt)**: Ra quyết định satisficing là chọn phương án đầu tiên đáp ứng yêu cầu hay tiêu chí tối thiểu, thay vì tìm giải pháp tốt nhất có thể. Cách này hữu ích khi thời gian hạn chế hoặc một giải pháp đủ tốt là đủ cho nhu cầu dự án. Một ví dụ điển hình là khi ta phát hiện bug trên môi trường production và phải xử lý gấp.
- **Intuitive (trực giác)**: Kiểu ra quyết định này dựa trên kinh nghiệm, bản năng và hiểu biết cá nhân của architect hoặc team ra quyết định. Nó thường được dùng khi cần quyết định nhanh, hoặc khi dữ liệu chưa đầy đủ hay quá phức tạp để phân tích bằng phương pháp duy lý.
- **Collaborative (cộng tác)**: Cách này đưa nhiều stakeholder vào quá trình ra quyết định. Nó thừa nhận giá trị của những góc nhìn và kiến thức đa dạng, hướng đến đạt đồng thuận, hoặc ít nhất một quyết định có tính đến quan điểm của mọi stakeholder quan trọng.
- **Evidence-based (dựa trên bằng chứng)**: Cách này dẫn dắt quyết định bằng dữ liệu, metric và bằng chứng thực nghiệm. Nó gồm thu thập dữ liệu liên quan, phân tích để rút ra kết luận và đặt quyết định trên những hiểu biết đó. Nó đặc biệt hiệu quả trong việc giảm thiên kiến và giả định khi ra quyết định.
- **Strategic (chiến lược)**: Kiểu này tập trung vào tác động dài hạn và sự phù hợp với mục tiêu chung của doanh nghiệp hay dự án. Nó cân nhắc hệ quả rộng hơn của quyết định kiến trúc và đòi hỏi hiểu sâu tầm nhìn dự án, bối cảnh cạnh tranh và xu hướng tương lai.

Quả thực, tất cả chúng ta đều từng gặp những tình huống ra quyết định như vậy trong dự án, và có lẽ đã dùng hơn một cách tiếp cận để đi đến quyết định. Giờ hãy khám phá các bước có hệ thống và phân tích liên quan.

### Phác thảo tiến trình các bước ra quyết định

Lèo lái qua độ phức tạp của các lựa chọn kiến trúc trong hệ thống phần mềm tinh vi có thể ví như tìm đường qua mê cung các phương án, mỗi phương án dẫn đến những hệ quả khác nhau. Một cách tiếp cận có hệ thống, từng bước một, hỗ trợ chuyên gia trong hành trình này, bảo đảm quyết định của họ có chủ đích và nhất quán với mục tiêu kinh doanh lẫn kỹ thuật.

*Hình 2.2* minh họa các bước của quy trình ra quyết định.

![Hình 2.2. Các bước của quy trình ra quyết định](images/02-decision-making-processes-in-software-architecture/fig-02.jpg)

*Hình 2.2. Các bước của quy trình ra quyết định*

Giờ hãy tìm hiểu kỹ từng bước.

1. **Discovery (khám phá)**: Bước đầu tiên rất quan trọng, là nhận ra nhu cầu hay cơ hội đòi hỏi phải quyết định. Đó có thể là nhu cầu về một kiến trúc hệ thống mới, cập nhật technology stack, hay phản ứng trước yêu cầu kinh doanh thay đổi. Để làm vậy, bạn cần đặt đúng câu hỏi nhằm xác định các vấn đề cần giải quyết, mục tiêu kinh doanh cần đạt và giới hạn kỹ thuật cần tính đến. Chỉ khi đó bạn mới hiểu đúng sự cần thiết và đi tiếp.
2. **Thu thập thông tin**: Thu thập và phân tích dữ liệu sẽ ảnh hưởng đến quyết định và tác động của nó lên giải pháp.
3. **Xác định và đánh giá các phương án**: Trong giai đoạn thu thập thông tin, bạn có thể sẽ phát hiện nhiều hướng hành động hay lựa chọn. Ở bước này, mục tiêu là xếp ưu tiên mọi phương án khả thi và hấp dẫn, rồi đánh giá từng phương án theo yêu cầu dự án, xét tính khả thi, rủi ro, tác động lên hệ thống hiện có, thuộc tính định lượng và định tính, và sự phù hợp với mục tiêu kinh doanh. Việc này có thể gồm làm prototype, thảo luận với các team kỹ thuật hoặc tham vấn stakeholder. Giai đoạn này thường bao gồm phân tích trade-off, và kỹ thuật ATAM có thể giúp ta đánh giá trade-off và các quyết định trong kiến trúc của hệ thống phần mềm. Chúng ta sẽ bàn về ATAM sau, trong mục *Trade-off khi ra quyết định kiến trúc*.
4. **Ra quyết định và truyền đạt**: Sau khi cân nhắc mọi thông tin, bạn đã sẵn sàng chọn phương án phù hợp nhất với nhu cầu. Cũng có thể kết hợp nhiều lựa chọn khác nhau. Quyết định này nên cân bằng giữa cân nhắc kỹ thuật, nhu cầu kinh doanh và yêu cầu tương lai tiềm năng. Software architect thường phải biện giải quyết định với stakeholder, nêu bật lý do và lợi ích kỳ vọng. Hãy bảo đảm ghi chép quyết định đầy đủ để hiểu rõ và dùng về sau, đồng thời duy trì giao tiếp cởi mở, hiệu quả với mọi người liên quan. Về ghi chép, ta có thể dùng ADR, một loại tài liệu được chấp nhận rộng rãi, ghi lại một quyết định kiến trúc quan trọng cùng bối cảnh và hệ quả của nó. Ta sẽ tìm hiểu về ADR ở phần sau của chương, trong mục *Gắn quyết định kiến trúc với mục tiêu kinh doanh*.
5. **Thực thi quyết định**: Lúc này, bạn đã sẵn sàng khởi động các bước tích cực bằng cách hiện thực chúng. Hãy cùng team phát triển hiện thực quyết định kiến trúc. Việc này gồm lập kế hoạch chi tiết, định nghĩa architectural guideline và bảo đảm team hiểu và tuân theo con đường đã chọn.
6. **Rà soát và điều chỉnh**: Ở giai đoạn kết thúc này, hãy nhìn lại kết quả quyết định để xác định nó có giải quyết được yêu cầu bạn đã chỉ ra ở bước nhận diện nhu cầu không. Nếu quyết định không đáp ứng được nhu cầu đó, quay lại một số giai đoạn của quy trình để đi đến quyết định mới có thể sẽ có ích. Việc này có thể gồm thu thập thông tin toàn diện hơn hoặc đa dạng hơn, hay cân nhắc thêm phương án. Ví dụ, sau khi hiện thực, hãy rà soát kết quả quyết định trong bối cảnh hiệu năng hệ thống, phản hồi người dùng và yêu cầu dự án đang thay đổi. Hãy sẵn sàng điều chỉnh kiến trúc khi có thông tin mới hoặc dự án cần thay đổi.

Quy trình này nhấn mạnh cách tiếp cận ra quyết định thấu đáo, có cơ sở. Nó kết hợp chuyên môn kỹ thuật với tư duy chiến lược để dẫn dắt dự án phần mềm đến kết quả thành công. Tiếp theo, chúng ta sẽ đi sâu vào các yếu tố ảnh hưởng đến quyết định kiến trúc trong phát triển phần mềm.

## Xem xét kỹ các yếu tố kiến trúc

Nhiều yếu tố ảnh hưởng đến quyết định kiến trúc, gồm khía cạnh kỹ thuật, kinh doanh và tổ chức. Hiểu các yếu tố này là điều thiết yếu để tạo ra kiến trúc đáp ứng yêu cầu hiện tại và có thể tiến hóa theo thời gian. Hãy bắt đầu với các yếu tố kỹ thuật.

### Yếu tố kỹ thuật

**Yếu tố kỹ thuật** nằm ở trung tâm của các quyết định kiến trúc. Chúng gồm hiện trạng bức tranh công nghệ, yêu cầu cụ thể của dự án, cùng năng lực và hạn chế của các công nghệ, kiến trúc khác nhau. Các yếu tố kỹ thuật chính có thể gồm:

- **Functional requirement (yêu cầu chức năng)**: Xác định các hành vi, tính năng và chức năng mà hệ thống phần mềm phải cung cấp để đáp ứng nhu cầu người dùng, trực tiếp định hình kiến trúc hệ thống. Ví dụ, với một hiệu sách trực tuyến, functional requirement có thể gồm cho phép người dùng tìm sách theo tên, tác giả hoặc thể loại; cung cấp thông tin chi tiết về sách như giá, tình trạng còn hàng và đánh giá; cho phép người dùng tạo tài khoản cá nhân để quản lý mua hàng và lịch sử đơn hàng; và hỗ trợ xử lý thanh toán an toàn. Mỗi yêu cầu định hướng những lựa chọn kiến trúc trọng yếu, như xây dựng một database vững chắc cho chức năng tìm kiếm và tích hợp các service authentication an toàn cho việc quản lý tài khoản người dùng, bảo đảm kiến trúc hỗ trợ đầy đủ các đòi hỏi chức năng của hệ thống.
- **Hiệu năng**: Hiệu năng là yếu tố then chốt khi ra quyết định kiến trúc. Mọi thứ từ chọn thuật toán đến cấu hình phần cứng đều phải ưu tiên tối ưu hiệu năng hệ thống. Các yếu tố như cơ chế caching, đánh index dữ liệu và kỹ thuật xử lý song song trở nên thiết yếu để đạt các benchmark hiệu năng mong muốn.
- **Scalability**: Scalability là khía cạnh trọng yếu của kiến trúc hệ thống phần mềm. Nó quyết định hệ thống quản lý khối lượng dữ liệu và lưu lượng người dùng ngày càng tăng tốt đến đâu mà vẫn giữ được chuẩn hiệu năng. Các quyết định quan trọng ảnh hưởng đến scalability gồm thiết kế database, load balancing và kiến trúc phân tán.
- **Độ tin cậy và availability**: Hệ thống nên được thiết kế để hoạt động tin cậy trong nhiều điều kiện, với downtime tối thiểu và khả năng chịu lỗi.
- **Bảo mật**: Trong thế giới số, điều tối quan trọng là bảo đảm dữ liệu được bảo vệ đúng cách và tuân thủ luật lệ, quy định liên quan. Để chống các mối đe dọa mạng, phải tích hợp các biện pháp bảo mật vững chắc vào kiến trúc hệ thống. Các quyết định về phương pháp mã hóa, cơ chế authentication và access control ảnh hưởng đáng kể đến khả năng hệ thống chống chịu tấn công mạng.
- **Maintainability**: Maintainability là khía cạnh sống còn cần cân nhắc khi phát triển hệ thống. Nhiều yếu tố, như thiết kế module, cấu trúc code và tài liệu, ảnh hưởng đến độ dễ dàng khi bảo trì và tiến hóa hệ thống theo thời gian. Các quyết định ưu tiên maintainability dài hạn gồm chọn những design pattern đã được kiểm chứng và tuân theo coding standard.
- **Interoperability và tích hợp**: Việc tích hợp với hệ thống bên thứ ba hoặc hệ thống doanh nghiệp hiện có có thể ảnh hưởng đến kiến trúc, đặc biệt về interface, định dạng trao đổi dữ liệu và giao thức. Do đó, điều thiết yếu là bảo đảm hệ thống giao tiếp và vận hành được với các component khác.
- **Ràng buộc công nghệ**: Lựa chọn kiến trúc có thể bị ảnh hưởng bởi technology stack hiện có, tính tương thích với hệ thống bên ngoài và chuyên môn công nghệ sẵn có trong team.

Các yếu tố kỹ thuật kể trên đều là những cân nhắc thiết yếu khi quyết định về software architecture. Trong mục tiếp theo, chúng ta sẽ bàn cách tiếp cận trade-off liên quan đến các yếu tố này. Còn bây giờ, hãy xem xét các yếu tố kinh doanh cũng có thể tác động đến software architecture.

### Yếu tố kinh doanh

Yếu tố kinh doanh liên quan đến mục tiêu chiến lược, định vị thị trường và cân nhắc tài chính của tổ chức mà phần mềm phục vụ. Các yếu tố này dẫn dắt mục đích và phạm vi của phần mềm để bảo đảm phù hợp với mục tiêu kinh doanh. Các yếu tố kinh doanh chính gồm:

- **Ràng buộc ngân sách**: Quyết định kiến trúc chịu tác động đáng kể của kinh phí hạn hẹp, khiến giải pháp tiết kiệm chi phí, ưu tiên tính năng thiết yếu, công nghệ open source, tối ưu sử dụng tài nguyên và dịch vụ cloud trở thành những cân nhắc quan trọng.
- **Ràng buộc thời gian**: Hạn chế về thời gian có thể ảnh hưởng đáng kể đến việc ra quyết định. Làm prototype nhanh, automated testing và phát triển theo module có thể giúp kịp các deadline gấp.
- **Yêu cầu pháp lý**: Tuân thủ tiêu chuẩn pháp lý là điều không thể thương lượng ở nhiều ngành. Các quyết định về lưu trữ dữ liệu, biện pháp bảo vệ quyền riêng tư và audit trail là then chốt để bảo đảm tuân thủ.
- **Mục tiêu và ràng buộc kinh doanh**: Việc ưu tiên một số thuộc tính kiến trúc chịu ảnh hưởng bởi mục tiêu chung của tổ chức, ràng buộc chi phí, yêu cầu time-to-market và chiến lược kinh doanh.
- **Tiến hóa**: Khi đưa ra quyết định kiến trúc bền vững, điều quan trọng là xét xem hệ thống có thể cần tiến hóa ra sao để đáp ứng yêu cầu tương lai, thay đổi công nghệ và chuyển dịch kinh doanh.
- **Vendor lock-in**: Vendor lock-in xảy ra khi khách hàng phụ thuộc nặng vào công nghệ của một nhà cung cấp duy nhất. Nó đặt ra các thách thức như khó di chuyển, vừa phức tạp kỹ thuật vừa tốn kém; chi phí dài hạn tăng do công nghệ độc quyền và khả năng nhà cung cấp tăng giá; cùng các hạn chế đổi mới khi khó tiếp cận tiến bộ từ nhà cung cấp khác, cản trở tăng trưởng và khả năng thích ứng. Vì thế, nhiều tổ chức chọn open standard, công nghệ open source hoặc chiến lược multi-cloud để tránh sự phụ thuộc đó, nhằm giành thêm quyền kiểm soát và sự linh hoạt trong khung công nghệ của mình.
- **Internationalization và localization**: Khi quyết định kiến trúc cho phần mềm toàn cầu, điều thiết yếu là xét các yêu cầu **internationalization** (**i18n**) và **localization** (**l10n**). Internationalization là thiết kế phần mềm hỗ trợ nhiều ngôn ngữ và khu vực, giải quyết các thách thức như character encoding, định dạng ngày giờ và các sắc thái văn hóa. Localization điều chỉnh phần mềm cho từng locale cụ thể bằng cách dịch nội dung và điều chỉnh tính năng theo sở thích vùng miền. Chiến lược hiệu quả để quản lý các yếu tố này gồm dùng Unicode để mã hóa ký tự, tách chuỗi văn bản ra ngoài để dễ dịch, và thiết kế giao diện linh hoạt chứa được văn bản có độ dài và định dạng khác nhau. Những cân nhắc này bảo đảm phần mềm tiếp cận được và thân thiện với người dùng toàn cầu, tăng tính dễ dùng và độ phủ thị trường.
- **Accessibility**: Yêu cầu về khả năng tiếp cận (accessibility) của phần mềm có thể định hình lựa chọn kiến trúc, đặc biệt trong thiết kế giao diện và tương tác người dùng. Ví dụ, thêm alt-text cho hình ảnh giúp người khiếm thị hiểu nội dung trực quan qua screen reader. Ngoài ra, duy trì độ tương phản màu đầy đủ giúp người khiếm khuyết thị giác màu điều hướng và dùng phần mềm hiệu quả. Các tính năng accessibility này là cân nhắc quan trọng có thể ảnh hưởng đến quyết định trong phát triển phần mềm, nhằm nâng cao tính dễ dùng cho mọi người dùng.

Sau cùng nhưng không kém phần quan trọng, cần xét các yếu tố tổ chức khi quyết định về software architecture.

### Yếu tố tổ chức

Yếu tố tổ chức tập trung vào bối cảnh nội bộ của tổ chức khi phát triển hay triển khai phần mềm, gồm văn hóa, cấu trúc và nguồn lực. Các yếu tố này ảnh hưởng đến cách quản lý và thực hiện dự án phần mềm. Các yếu tố tổ chức quan trọng gồm:

- **Kỹ năng và kinh nghiệm của team**: Chuyên môn và kiến thức của team phát triển có thể ảnh hưởng đến việc chọn công nghệ và pattern trong kiến trúc.
- **Mối bận tâm của stakeholder**: Cân bằng các mối bận tâm và ưu tiên khác nhau của các stakeholder là điều quan trọng khi ra quyết định kiến trúc. Ví dụ, lập trình viên có thể ưu tiên sự dễ hiện thực, còn team marketing có thể nhấn mạnh trải nghiệm người dùng và tính năng thiết kế. Xung đột có thể nảy sinh khi các ưu tiên này va chạm, ảnh hưởng đến quyết định nhằm bảo đảm mọi góc nhìn đều được cân nhắc và kiến trúc hỗ trợ hiệu quả các yêu cầu đa dạng. Quá trình này nhấn mạnh tầm quan trọng của việc tích hợp phản hồi của stakeholder để tạo ra một chiến lược kiến trúc toàn diện.
- **Nguyên tắc và guideline kiến trúc**: Các nguyên tắc và thủ tục đã thiết lập trong tổ chức hay dự án có thể định hình quá trình ra quyết định, thúc đẩy tính nhất quán và sự phù hợp với mục tiêu kiến trúc rộng hơn.
- **Động lực văn hóa và tổ chức**: Văn hóa của tổ chức và động lực của team phát triển, gồm pattern giao tiếp và quy trình ra quyết định, có thể ảnh hưởng đến định hướng kiến trúc.
- **Thực hành DevOps và continuous delivery**: Áp dụng các thực hành DevOps và nhu cầu **continuous integration/continuous delivery** (**CI/CD**) có thể ảnh hưởng đến kiến trúc, đặc biệt về chiến lược automation, monitoring và deployment.

Hiểu sự khác biệt giữa yếu tố kỹ thuật, kinh doanh và tổ chức là điều cốt yếu khi ra quyết định software architecture. Ta đã biết yếu tố kỹ thuật tập trung vào việc xây dựng và vận hành hệ thống, yếu tố kinh doanh xoay quanh thị trường bên ngoài và mục tiêu chiến lược, còn yếu tố tổ chức liên quan đến năng lực nội bộ để phát triển và bảo trì. Cân bằng thành công các yếu tố này bảo đảm quyết định khớp với mục tiêu chiến lược và thực tế tổ chức, dẫn đến giải pháp phần mềm hiệu quả và bền vững.

Giờ hãy khám phá các trade-off khi ra quyết định kiến trúc.

## Trade-off khi ra quyết định kiến trúc

Ra quyết định trong software architecture rất phức tạp và đòi hỏi cân bằng khéo léo giữa các yếu tố đã bàn, trong đó trade-off trở thành đơn vị tiền tệ để đo các lựa chọn. Giờ chúng ta sẽ khám phá khái niệm tinh tế về trade-off trong software architecture, cung cấp hiểu biết về định nghĩa, ví dụ điển hình và chiến lược để đánh giá, quản lý trong thực tế.

### Hiểu về trade-off trong software architecture

Trade-off trong software architecture là những thỏa hiệp vốn có khi chọn một phương án kiến trúc thay vì phương án khác. Các thỏa hiệp này nảy sinh từ những mục tiêu, ràng buộc và yêu cầu xung đột nhau. Về bản chất, một quyết định có lợi ở khía cạnh này thường phải trả giá ở khía cạnh khác. Nhận ra và lèo lái các trade-off này là phần không thể thiếu của việc ra quyết định chiến lược trong software architecture.

Chẳng hạn, hãy xét trade-off kinh điển giữa hai yếu tố kỹ thuật: hiệu năng và maintainability. Chọn giải pháp tối ưu cao độ, chạy theo hiệu năng có thể dẫn đến code rối rắm, khó bảo trì. Ngược lại, ưu tiên maintainability có thể đòi hỏi abstraction và thiết kế module, có khả năng ảnh hưởng đến hiệu năng. Thách thức nằm ở việc xác định điểm cân bằng phù hợp với mục tiêu dự án. Hãy khám phá các trade-off phổ biến khác trong quyết định kiến trúc:

- **Hiệu năng so với scalability**: Một trade-off thường gặp là giữa tối ưu cho hiệu năng trước mắt và thiết kế cho scalability. Hiện thực một kiến trúc monolithic hiệu năng cao có thể phải hy sinh scalability. Ngược lại, chọn kiến trúc microservices mở rộng được có thể gây thêm latency, ảnh hưởng đến hiệu năng trước mắt.
- **Scalability so với độ phức tạp**: Scalability là khả năng hệ thống quản lý khối lượng công việc tăng lên, hay năng lực mở rộng để đáp ứng khối lượng đó. Đạt scalability có thể phải đưa vào load balancer, microservices hoặc distributed database, làm tăng độ phức tạp của kiến trúc hệ thống và khiến việc hiện thực, test, quản lý khó hơn.
- **Bảo mật so với usability**: Cân bằng các biện pháp bảo mật với giao diện thân thiện là một trade-off phổ biến khác. Các giao thức bảo mật nghiêm ngặt, như multi-factor authentication, có thể tăng bảo mật nhưng làm giảm sự tiện dụng cho người dùng cuối.
- **Tính linh hoạt so với tính chuyên biệt**: Quyết định kiến trúc có thể phải đánh đổi giữa việc xây một hệ thống rất linh hoạt, đáp ứng nhiều yêu cầu đa dạng, và việc chế tác giải pháp may đo cho nhu cầu cụ thể. Giải pháp tổng quát, linh hoạt có thể gây thêm phức tạp, còn giải pháp chuyên biệt có thể kém thích ứng hơn với thay đổi tương lai.
- **Maintainability so với tốc độ phát triển ban đầu**: Maintainability là mức độ dễ cập nhật, sửa đổi và mở rộng hệ thống theo thời gian. Ưu tiên maintainability có thể gồm áp dụng design pattern đã được kiểm chứng, đầu tư vào tài liệu và chọn công nghệ chú trọng hỗ trợ dài hạn. Mặt khác, bắt đầu phát triển với mục tiêu ra tính năng hay sản phẩm nhanh nhất có thể lại dẫn đến việc chọn framework phát triển nhanh, hoặc hy sinh chất lượng code hay scalability, điều có thể ảnh hưởng đến maintainability.
- **Dư thừa dữ liệu so với toàn vẹn dữ liệu**: Data redundancy tăng fault tolerance và khả năng truy cập bằng cách nhân bản dữ liệu ở nhiều nơi. Tuy có thể cải thiện hiệu năng và availability, nó có thể gây khó khăn cho việc duy trì toàn vẹn dữ liệu và bảo đảm mọi bản sao đều nhất quán, cập nhật.
- **Chi phí so với đổi mới**: Theo đuổi công nghệ tiên tiến và giải pháp đổi mới có thể va chạm với ràng buộc ngân sách. Áp dụng công nghệ mới nhất có thể phát sinh chi phí ban đầu cao hơn, ảnh hưởng đến ngân sách chung của dự án.
- **Đổi mới so với chuẩn hóa**: Đổi mới khuyến khích khám phá công nghệ, kiến trúc hay phương pháp mới để giải quyết vấn đề theo cách mới lạ, có thể mang lại lợi thế cạnh tranh. Tuy nhiên, nó đi kèm rủi ro từ các công nghệ hay cách tiếp cận chưa được kiểm chứng.
- **Chuẩn hóa**: Tập trung dùng các công nghệ và thực hành được áp dụng rộng rãi, giảm rủi ro và bảo đảm tương thích, nhưng có thể phải trả giá bằng việc bỏ lỡ các giải pháp đổi mới cho kết quả tốt hơn.

Trên đây là một số trade-off phổ biến trong quyết định kiến trúc; tuy nhiên, architect phải xử lý nhiều trade-off khác, như interoperability so với sử dụng công nghệ tối ưu, consistency so với availability, modularity so với hiệu năng, v.v. Không có câu trả lời sẵn; mọi thứ tùy thuộc yêu cầu và nhu cầu của dự án, và architect phải cân bằng các yếu tố này để đạt giải pháp tốt nhất có thể. Giờ chúng ta sẽ tìm hiểu ATAM, một kỹ thuật có cấu trúc, được chấp nhận rộng rãi để đánh giá và quản lý trade-off hiệu quả.

### Đánh giá các trade-off

ATAM là kỹ thuật có cấu trúc để đánh giá trade-off và các quyết định trong kiến trúc của một hệ thống phần mềm. Được **Software Engineering Institute** (**SEI**) tại Carnegie Mellon University phát triển, nó được thiết kế để giúp đánh giá hệ quả của các lựa chọn kiến trúc so với các yêu cầu về thuộc tính chất lượng, như hiệu năng, maintainability và bảo mật. Nó cung cấp một khung để nhận diện điểm mạnh và điểm yếu của một kiến trúc phần mềm trong việc hỗ trợ các mục tiêu và yêu cầu kinh doanh mong muốn.

Mục tiêu chính của ATAM là nhận diện sớm rủi ro kiến trúc, phát hiện những rủi ro và lỗ hổng tiềm ẩn trong kiến trúc phần mềm có thể đe dọa khả năng đáp ứng yêu cầu của hệ thống. Đánh giá các quyết định kiến trúc, cung cấp cách tiếp cận có hệ thống để xét tác động của chúng đến việc đạt các thuộc tính chất lượng. Cải thiện giao tiếp với stakeholder: thông qua quy trình đánh giá có cấu trúc, ATAM tăng cường giao tiếp giữa các stakeholder bằng cách làm rõ những trade-off trong quyết định kiến trúc.

### Hiểu quy trình ATAM

ATAM đưa các stakeholder lại cùng nhau để xem xét kỹ động lực kinh doanh đằng sau hệ thống, gồm chức năng, mục tiêu, hạn chế và các phẩm chất non-functional mong muốn. Từ những động lực này, các thuộc tính chất lượng được xác định và dùng để xây dựng scenario (kịch bản). Kết hợp với các chiến lược và quyết định kiến trúc, các scenario này giúp đánh giá các thỏa hiệp, sensitivity point cùng các risk hoặc non-risk tiềm ẩn. Kết quả đánh giá sau đó có thể được chuyển thành các chủ đề rủi ro và hệ quả của chúng, cho phép tinh chỉnh lặp đi lặp lại. Mỗi chu kỳ phân tích đi sâu hơn, chuyển từ câu hỏi rộng sang câu hỏi chi tiết hơn dựa trên phát hiện của chu kỳ trước. Quá trình lặp này tiếp diễn cho đến khi kiến trúc được tối ưu và mọi chủ đề rủi ro đã nhận diện được xử lý thỏa đáng.

*Hình 2.3* minh họa quy trình ATAM, gồm chín bước.

![Hình 2.3. Quy trình ATAM](images/02-decision-making-processes-in-software-architecture/fig-03.jpg)

*Hình 2.3. Quy trình ATAM*

Hãy tìm hiểu chi tiết hơn chín bước của ATAM:

1. **Present ATAM (giới thiệu ATAM)**: Giải thích phương pháp ATAM cho stakeholder, làm rõ các khía cạnh của quy trình khi cần.
2. **Present business objectives (trình bày mục tiêu kinh doanh)**: Mọi người tham gia chia sẻ và đánh giá các mục tiêu kinh doanh thúc đẩy việc phát triển hệ thống.
3. **Present the architecture (trình bày kiến trúc)**: Architect chia sẻ kiến trúc tổng thể với team, bảo đảm bài trình bày đủ chi tiết để hiểu rõ.
4. **Identify architectural strategies (xác định chiến lược kiến trúc)**: Team trình bày và thảo luận các phương án kiến trúc khác nhau cho hệ thống.
5. **Create a quality attribute utility tree (tạo cây tiện ích thuộc tính chất lượng)**: Phác thảo các yêu cầu kinh doanh và kỹ thuật chính, liên kết chúng với phẩm chất kiến trúc liên quan. Với mỗi yêu cầu, minh họa mối liên hệ này bằng các scenario.
6. **Evaluate architectural strategies (đánh giá chiến lược kiến trúc)**: Đánh giá từng scenario theo mức độ quan trọng. Sau đó, xem xét hiệu quả của kiến trúc dựa trên các scenario này.
7. **Brainstorm and prioritize scenarios (động não và xếp ưu tiên scenario)**: Với nhóm stakeholder rộng hơn, chia sẻ các scenario hiện có để mở rộng và xếp ưu tiên.
8. **Reassess architectural strategies (đánh giá lại chiến lược kiến trúc)**: Áp dụng lại các bước đánh giá chiến lược kiến trúc, tận dụng hiểu biết thu được từ thảo luận với nhóm stakeholder rộng hơn.
9. **Present outcomes (trình bày kết quả)**: Phân phát mọi tài liệu và phát hiện liên quan cho stakeholder.

Chín bước này của ATAM có thể giúp ta tối ưu và xác định xem mọi rủi ro đã được xử lý chưa. Tiếp theo, hãy xem lợi ích của ATAM.

#### Lợi ích của ATAM

Cách quản lý rủi ro chủ động của ATAM giúp team nhận diện rủi ro sớm, cho phép giải quyết vấn đề tiềm ẩn trước khi chúng leo thang thành vấn đề tốn kém. Cách tiếp cận này dẫn đến quyết định có cơ sở, vì stakeholder hiểu sâu hơn về kết quả bắt nguồn từ các quyết định kiến trúc, nhờ đó lựa chọn sáng suốt hơn. Hơn nữa, ATAM thúc đẩy sự đồng thuận của stakeholder bằng cách nuôi dưỡng hiểu biết chung về trade-off trong quyết định kiến trúc, bảo đảm mục tiêu kinh doanh hài hòa với giải pháp kỹ thuật. Ngoài ra, việc nhấn mạnh các thuộc tính chất lượng bảo đảm kiến trúc gắn sát hơn với mục tiêu chất lượng và hiệu năng dài hạn của hệ thống.

### Hệ thống giám sát: một case study

Một công ty công nghệ đang phát triển **health monitoring system** (**HMS**, hệ thống giám sát sức khỏe) để theo dõi sức khỏe thời gian thực cho bệnh nhân mắc bệnh mạn tính. Hệ thống sẽ thu thập dữ liệu từ thiết bị đeo, cho phép nhân viên y tế theo dõi sức khỏe bệnh nhân từ xa, và cho bệnh nhân truy cập thông tin sức khỏe của mình qua web portal.

Bước đầu tiên để thực hiện phương pháp phân tích trade-off kiến trúc là giới thiệu ATAM cho stakeholder. Mục đích là đánh giá kiến trúc HMS để bảo đảm nó đáp ứng mục tiêu của hệ thống. Tiếp đó, theo phương pháp, ta phải trình bày và thảo luận các mục tiêu kinh doanh, chẳng hạn:

- **Mục tiêu 1**: Bảo đảm dữ liệu bệnh nhân được an toàn và riêng tư.
- **Mục tiêu 2**: Cung cấp giám sát và cảnh báo sức khỏe thời gian thực.
- **Mục tiêu 3**: Scale để đáp ứng số người dùng ngày càng tăng.

Bước tiếp theo là trình bày kiến trúc đề xuất, tập trung vào mã hóa dữ liệu cho bảo mật, kiến trúc microservices cho scalability, và giải pháp trên cloud cho độ tin cậy và hiệu năng. Sau đó, ta khảo sát các chiến lược kiến trúc, ví dụ:

- Dùng mã hóa và các giao thức dữ liệu an toàn cho dữ liệu bệnh nhân.
- Áp dụng kiến trúc microservices để dễ scale.
- Sử dụng dịch vụ cloud cho lưu trữ dữ liệu và năng lực tính toán.

Giờ ta phải tạo quality attribute utility tree. Nó có thể là một tài liệu hay thậm chí một sơ đồ. *Hình 2.4* trình bày một tài liệu quality attribute utility tree.

![Hình 2.4. Tài liệu quality attribute utility tree](images/02-decision-making-processes-in-software-architecture/fig-04.jpg)

*Hình 2.4. Tài liệu quality attribute utility tree*

Sau khi tạo tài liệu quality attribute utility tree, các chiến lược kiến trúc được đánh giá. Mỗi scenario trong utility tree được thảo luận và chấm mức ưu tiên. Kiến trúc được đánh giá để xác định nó đáp ứng các scenario này tốt đến đâu, tập trung vào trade-off giữa bảo mật, hiệu năng, scalability, độ tin cậy và usability.

Ta chuyển sang động não và xếp ưu tiên scenario, nơi stakeholder nghĩ thêm các scenario khác và xếp ưu tiên chúng theo mục tiêu hệ thống cùng rủi ro tiềm ẩn. Sau đó, các chiến lược kiến trúc được đánh giá lại dựa trên thông tin và scenario mới, điều chỉnh khi cần.

Cuối cùng, tài liệu hoàn chỉnh, gồm quality attribute utility tree và các đánh giá, được chia sẻ với mọi stakeholder.

#### Kết quả của use case

Qua quy trình ATAM và việc xây dựng quality attribute utility tree, stakeholder hiểu được các trade-off trong kiến trúc HMS. Quy trình này bảo đảm kiến trúc khớp với mục tiêu kinh doanh và mục tiêu chất lượng, chủ yếu tập trung vào các mối bận tâm về bảo mật và quyền riêng tư, khả năng giám sát thời gian thực và khả năng scale của hệ thống. Việc đánh giá có cấu trúc này dẫn dắt quá trình ra quyết định, làm nổi bật những chỗ cần cải thiện và xác nhận định hướng kiến trúc của hệ thống.

Tóm lại, trade-off là phần không thể tách rời của việc ra quyết định trong software architecture. Thừa nhận sự tồn tại của chúng, hiểu hệ quả và dùng các chiến lược đánh giá là điều thiết yếu để vượt qua những phức tạp của việc ra quyết định kiến trúc. Mục này đã đi sâu vào các chiến lược đó, hướng dẫn cách tìm điểm cân bằng phù hợp trước những cân nhắc cạnh tranh nhau.

Giờ hãy chuyển sang tìm hiểu mục tiêu kinh doanh là gì và cách đồng bộ kỳ vọng giữa quyết định kiến trúc và mục tiêu kinh doanh.

## Gắn quyết định kiến trúc với mục tiêu kinh doanh

Gắn kết quyết định kiến trúc là điều thiết yếu ở mọi cấp, kể cả mục tiêu kinh doanh. Do đó, trước hết ta phải trả lời câu hỏi: mục tiêu kinh doanh là gì?

### Mục tiêu kinh doanh là gì?

Các tổ chức có những mục tiêu kinh doanh cụ thể để bảo đảm tăng trưởng, bền vững và lợi thế cạnh tranh. Các mục tiêu này có thể gồm tăng doanh thu, nâng cao sự hài lòng của khách hàng, mở rộng thị phần hay bảo đảm tuân thủ pháp lý. Giờ đã biết mục tiêu kinh doanh là gì, hãy khám phá vai trò của kiến trúc trong việc đạt được chúng.

### Vai trò của kiến trúc trong việc đạt mục tiêu kinh doanh

Software architecture giữ vai trò then chốt trong việc đạt mục tiêu kinh doanh bằng cách đặt khung nền tảng cho phép công ty nhanh chóng thích ứng với biến động thị trường, giảm chi phí vận hành, thúc đẩy đổi mới và giành lợi thế cạnh tranh. Sự gắn kết chiến lược giữa quyết định kiến trúc và mục tiêu kinh doanh là điều tối quan trọng để bảo đảm khoản đầu tư công nghệ mang lại kết quả kinh doanh hữu hình và hỗ trợ tầm nhìn dài hạn của tổ chức.

Dưới đây là một số mục tiêu kinh doanh chính mà kiến trúc giúp đạt được:

- **Sự linh hoạt trước thị trường**: Trong môi trường kinh doanh nhịp độ nhanh ngày nay, thích ứng nhanh với nhu cầu thị trường và khách hàng là điều cốt yếu. Kiến trúc được thiết kế tốt cho phép triển khai tính năng mới nhanh hơn, dễ thích ứng hơn với nhu cầu kinh doanh thay đổi và tích hợp liền mạch với công nghệ hiện có cũng như mới nổi.
- **Giảm chi phí**: Một kiến trúc chiến lược có thể giảm **capital expenditure** (**CapEx**, chi phí đầu tư) và **operational expenditure** (**OpEx**, chi phí vận hành). Tối ưu thiết kế hệ thống về hiệu quả và scalability để giảm thiểu chi phí phần cứng, hạ tầng. Ưu tiên maintainability và modularity để hạ chi phí phát triển, bảo trì dài hạn.
- **Đổi mới**: Kiến trúc hỗ trợ thử nghiệm và lặp sẽ nuôi dưỡng văn hóa đổi mới. Kiến trúc trao đổi và phân tích dữ liệu cung cấp hiểu biết để thúc đẩy đổi mới sản phẩm, dịch vụ và vượt kỳ vọng khách hàng.
- **Lợi thế cạnh tranh**: Kiến trúc linh hoạt là lợi thế cạnh tranh cho phép công ty mang đến trải nghiệm khách hàng xuất sắc, đơn giản hóa vận hành và ra mắt sản phẩm nhanh hơn. Bằng cách dùng kiến trúc để hỗ trợ mục tiêu kinh doanh chiến lược, công ty có thể nổi bật trong ngành, thu hút và giữ chân khách hàng, và xây dựng bản sắc thương hiệu vững mạnh hơn.

Để đạt những lợi ích này, architect và các stakeholder kinh doanh phải cộng tác chặt chẽ, bảo đảm kiến trúc liên tục khớp với mục tiêu và chiến lược đang tiến hóa của doanh nghiệp. Việc này gồm giao tiếp thường xuyên, hiểu chung về mục tiêu và cam kết gắn quyết định công nghệ với ưu tiên kinh doanh.

### Tác động của các quyết định được gắn kết

Khi quyết định kiến trúc khớp chặt với mục tiêu kinh doanh, chúng có thể tác động tích cực sâu sắc đến tổ chức. Sự gắn kết này tạo ra tình thế trong đó công nghệ hỗ trợ doanh nghiệp và chủ động đẩy nó tiến lên. Những quyết định kiến trúc được gắn kết như vậy có thể cải thiện hiệu quả, năng suất và khả năng phản ứng với thị trường, thúc đẩy đổi mới và tăng trưởng. Sự gắn kết chiến lược này tăng cường quản lý rủi ro, giảm chi phí và nâng cao sự hài lòng của khách hàng. Nó cũng củng cố business continuity và bảo đảm hoạt động chịu được nhiều thách thức.

### Tác động của các quyết định lệch hướng

Sự lệch hướng giữa quyết định kiến trúc và mục tiêu kinh doanh có thể làm tăng chi phí, giảm hiệu quả và cản trở scalability, ảnh hưởng đến năng lực cạnh tranh của tổ chức. Nó có thể khiến hệ thống đối mặt với lỗ hổng bảo mật, vấn đề tuân thủ pháp lý và khách hàng không hài lòng. Ngoài ra, nó có thể dẫn đến bỏ lỡ cơ hội thị trường và việc ra quyết định bị suy yếu, đòi hỏi lãnh đạo kinh doanh và IT liên tục trao đổi và linh hoạt để tái đồng bộ chiến lược và vận hành.

### Case study về quyết định gắn kết và lệch hướng

Hãy xem hai case study minh họa sâu sắc tác động hữu hình của quyết định kiến trúc gắn kết hay lệch hướng lên kết quả kinh doanh. Xem xét những trường hợp đạt được hoặc đánh mất sự gắn kết chiến lược cho ta hiểu biết vô giá về mối tương quan giữa kiến trúc và thành công.

#### Case study 1: tích hợp liền mạch để nâng cao trải nghiệm khách hàng

Trong một kịch bản gắn kết thành công, một nền tảng e-commerce toàn cầu đã thiết kế lại kiến trúc một cách chiến lược để tích hợp liền mạch dữ liệu khách hàng trên các kênh. Sự gắn kết này cải thiện đáng kể trải nghiệm khách hàng tổng thể, dẫn đến tăng sự hài lòng, giữ chân khách hàng và cải thiện nguồn doanh thu.

#### Case study 2: ngược lại, lệch hướng gây ma sát vận hành

Một tổ chức tài chính gặp khó khăn vận hành do các quyết định kiến trúc lệch hướng. Tuy hợp lý về kỹ thuật, việc triển khai hệ thống mới đáng lẽ phải tính đến những điểm phức tạp của quy trình vận hành hiện có. Sự lệch hướng này gây ma sát vận hành, chậm trễ và tăng chi phí, cho thấy tầm quan trọng của đồng bộ chiến lược.

Các case study cho thấy gắn quyết định kiến trúc với mục tiêu kinh doanh là điều cốt yếu để thành công. Kết nối chiến lược giữa công nghệ và tầm nhìn kinh doanh có thể dẫn đến thành công, còn lệch hướng có thể dẫn đến cạm bẫy.

#### Chiến lược gắn kết quyết định kiến trúc

Điều thiết yếu là tiếp cận một cách chiến lược để bảo đảm quyết định kiến trúc khớp với mục tiêu kinh doanh. Việc này nên gồm hiểu toàn diện mục tiêu của tổ chức bằng cách làm việc với stakeholder, hiểu diễn biến thị trường và theo dõi xu hướng ngành. Bạn cũng nên thiết lập các vòng phản hồi lặp để bảo đảm gắn kết liên tục, và dùng các framework xếp ưu tiên để tập trung vào những kết quả kinh doanh trọng yếu. Thúc đẩy cộng tác liên chức năng là điều thiết yếu để quyết định của bạn hỗ trợ tầm nhìn chung. Cuối cùng, áp dụng phương pháp agile sẽ giúp bạn đáp ứng nhu cầu kinh doanh đang thay đổi. Giờ hãy bàn về ý nghĩa của việc ghi lại quyết định kiến trúc và cách ghi hiệu quả.

### Ghi lại các quyết định kiến trúc

Ghi lại quyết định kiến trúc là việc quan trọng và mang tính chiến lược vì nó cung cấp bản ghi rõ ràng về lý do đằng sau mỗi quyết định. Điều này bảo đảm phù hợp với mục tiêu kinh doanh, hỗ trợ giao tiếp với stakeholder và dẫn dắt công việc phát triển về sau. Nó cũng giúp duy trì tính nhất quán, tuân thủ và hiệu quả của hệ thống theo thời gian.

#### Architecture decision record

Hãy bắt đầu bằng định nghĩa **architectural decision record** (**ADR**). ADR là tài liệu ghi lại một **architectural decision** (**AD**, quyết định kiến trúc) quan trọng, bối cảnh và hệ quả của nó.

ADR thiết yếu với mọi dự án, vì giúp ghi chép và theo dõi các quyết định được đưa ra trong vòng đời dự án. Từ khi tạo đến khi được chấp nhận, một ADR đi qua nhiều trạng thái và, một khi đã được chấp nhận, trở thành bất biến (immutable). Nếu hiểu biết mới đòi hỏi quyết định khác, phải đề xuất và chấp nhận một ADR mới để thay thế (supersede) cái trước.

Quy trình ADR tạo ra một tập bản ghi hợp thành decision log. Log này cung cấp bối cảnh dự án quý giá và thông tin chi tiết về các lựa chọn thiết kế, hiện thực.

Thành viên dự án thường lướt qua tiêu đề của từng ADR để nắm tổng quan bối cảnh dự án. Tuy nhiên, họ cũng có thể đọc kỹ ADR để hiểu rõ hơn các quyết định hiện thực và thiết kế cụ thể.

Quy trình ADR có thể gặp các thách thức như quyết định bị tranh cãi, đòi hỏi cơ chế giải quyết xung đột rõ ràng như hội đồng ra quyết định hoặc người hòa giải. Tuy ADR tạo sự ổn định, chúng có thể trở nên cứng nhắc, nên điều quan trọng là giữ khả năng thích ứng bằng việc rà soát định kỳ và có quy trình cập nhật quyết định. Sự tham gia hiệu quả của stakeholder bảo đảm quyết định toàn diện và được chấp nhận rộng rãi.

### Không có chuẩn chung

Không có chuẩn nào được thiết lập cho việc đưa ra loại quyết định này. Một ADR phù hợp nên dễ viết và dễ bảo trì; nếu không, nó có nguy cơ trở nên lỗi thời. Nó nên được thiết kế mang tính chiến lược, thực tế và đo lường được để thúc đẩy tính bền vững và tránh công việc không cần thiết. Sự rõ ràng và khách quan cũng thiết yếu để bảo đảm ADR truyền đạt hiệu quả mục đích và lý do của nó.

#### Cấu trúc

Thông thường, một tài liệu ADR nên gồm các mục sau:

- **Title (tiêu đề)**: Một câu khẳng định nêu mục đích của bạn.
- **Date (ngày)**: Ngày lập tài liệu.
- **Status (trạng thái)**: Trạng thái của tài liệu ADR thay đổi theo giai đoạn ra quyết định và thực thi. Các trạng thái trải từ *Proposed*, cho biết quyết định đang được xem xét hay thảo luận, đến *Accepted*, khi quyết định đã chốt để thực thi. Trạng thái *Rejected* nghĩa là quyết định sẽ không được tiến hành, còn *Deprecated* cho biết một quyết định từng được chấp nhận đã lỗi thời. Nếu quyết định được đánh dấu *Superseded*, nó đã được thay bằng một quyết định mới hơn do hoàn cảnh mới hoặc phương án tốt hơn. Cuối cùng, *Implemented* nghĩa là quyết định đã được thực thi đầy đủ và đang vận hành. Các trạng thái này thiết yếu để giám sát tiến trình các quyết định trong suốt dự án, bảo đảm mọi thành viên được thông báo và đồng bộ.
- **Context (bối cảnh)**: Giải thích sự việc và bối cảnh một cách phong phú, đơn giản và trực tiếp.
- **Decision (quyết định)**: Kết luận được đưa ra dựa trên bối cảnh. Nó được viết thành câu đầy đủ, dùng thể chủ động.
- **Consequences (hệ quả)**: Ta phải cân nhắc kỹ các trade-off khi ra quyết định. Nêu chi tiết thấu đáo mọi hệ quả là điều tối quan trọng, vì quyết định kiến trúc dựa trên nghiên cứu và phân tích chuyên sâu. Cần nhấn mạnh các nghiên cứu trước đó.

*Hình 2.5* minh họa một tài liệu ADR.

![Hình 2.5. Tài liệu ADR](images/02-decision-making-processes-in-software-architecture/fig-05.jpg)

*Hình 2.5. Tài liệu ADR*

Đây chỉ là một ví dụ về ADR. Bạn có thể thêm bớt mục theo nhu cầu của tổ chức. Một điểm nữa là lưu ADR ở đâu; tôi từng thấy một số team lưu chúng trong Git repository. Tuy nhiên, một số stakeholder, như stakeholder kinh doanh, không có quyền truy cập Git repository, nên tôi gợi ý lưu chúng trong một công cụ hoặc thư mục mạng mà mọi stakeholder đều truy cập được.

## Tóm tắt

Trong chương này, chúng ta đã tìm hiểu tầm quan trọng của việc ra quyết định trong software architecture. Chúng ta bàn luận và xem xét kỹ quyết định là gì cùng các loại quyết định software architecture. Chúng ta cũng khám phá các quy trình ra quyết định, nhận diện các cách tiếp cận và phác thảo tiến trình ra quyết định.

Chúng ta đi sâu vào các yếu tố kiến trúc và tìm hiểu cách phân loại chúng: kỹ thuật, kinh doanh và tổ chức.

Sau đó, chúng ta tìm hiểu về trade-off khi ra quyết định kiến trúc, cách hiểu chúng và cách đánh giá chúng bằng ATAM. Chúng ta cũng trình bày quy trình ATAM, lợi ích của nó và một case study.

Chúng ta tiếp cận tầm quan trọng của việc gắn quyết định kiến trúc với mục tiêu kinh doanh, làm rõ mục tiêu kinh doanh, vai trò của kiến trúc trong việc đạt mục tiêu đó và tác động của quyết định gắn kết hay lệch hướng. Chúng ta xem case study cho cả hai, đồng thời trình bày các chiến lược gắn kết quyết định kiến trúc.

Cuối cùng, chúng ta trình bày tầm quan trọng của việc ghi lại quyết định kiến trúc và cách thực hiện qua tài liệu ADR.

Chương này đã đưa ra hướng dẫn thiết yếu, trang bị cho bạn công cụ cần thiết để xử lý hiệu quả việc ra quyết định trong software architecture. Nó trình bày cách tiếp cận chi tiết để hiểu và thực hiện các quy trình này, nhấn mạnh tầm quan trọng của việc hài hòa lựa chọn kiến trúc với mục tiêu kinh doanh. Ngoài ra, nó giới thiệu các kỹ thuật như ATAM để đánh giá trade-off và tài liệu ADR để ghi lại quyết định kiến trúc, qua đó nâng cao khả năng đưa ra quyết định sáng suốt, góp phần phát triển những hệ thống phần mềm vững chắc và mở rộng được.

Trong ***Chương 3***, *Understanding the System Context*, chúng ta sẽ khám phá việc thu thập yêu cầu hệ thống, nhấn mạnh việc hiểu system context, sự tham gia và giao tiếp của stakeholder. Chúng ta sẽ đi sâu vào functional requirement, non-functional requirement và các kỹ thuật elicit, ghi lại yêu cầu.

## Câu hỏi

1. Các loại yếu tố kiến trúc chính là gì?
2. Bạn có thể giải thích khái niệm trade-off khi ra quyết định kiến trúc không?
3. ATAM là gì?
4. Việc gắn quyết định kiến trúc với mục tiêu kinh doanh tác động đến dự án ra sao?
5. Mô tả một case study minh họa tác động của việc gắn quyết định kiến trúc với mục tiêu kinh doanh.
6. Vì sao việc ghi lại quyết định kiến trúc quan trọng, và phương pháp nào được khuyến nghị?
7. Những chiến lược nào được khuyến nghị để gắn quyết định kiến trúc với mục tiêu kinh doanh?
