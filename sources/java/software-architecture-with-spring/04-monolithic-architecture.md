# Chương 4. Monolithic Architecture

Chương này đi sâu vào monolithic architecture (kiến trúc nguyên khối) trong phát triển phần mềm, trình bày định nghĩa, ưu nhược điểm và các pattern thường dùng trong đó, chẳng hạn **layered architecture** (kiến trúc phân tầng), còn gọi là **N-layer**, và pattern **Model-View-Controller** (**MVC**). Chương cũng đề cập các thao tác stateful và stateless, cùng thời điểm nên dùng từng cách tiếp cận.

Chúng ta sẽ minh họa việc hiện thực một monolithic application bằng Spring Framework. Một hệ thống đấu giá trực tuyến được dùng làm case study để giới thiệu những architectural style và công nghệ phù hợp. Chúng ta sẽ đề cập cách thiết lập dự án bằng **Spring Boot**, tích hợp **Spring Web MVC** với **Thymeleaf** cho các view, và triển khai các biện pháp bảo mật bằng **Spring Security**.

Chương này đề cập automated testing (kiểm thử tự động), gồm unit test, integration test và security test. Nó hướng dẫn thiết lập integration test để xác minh chức năng của các component được tích hợp trong một monolithic architecture.

Chương này sẽ đề cập các chủ đề sau:

- Giới thiệu về monolithic architecture
- Mổ xẻ các pattern thường gặp trong monolithic architecture
- Hiện thực một monolithic application
- Automated testing

Đến cuối chương, bạn sẽ hiểu vai trò và cấu hình của monolithic architecture, cách vận dụng hiệu quả các architectural pattern phổ biến, và cách hiện thực những ứng dụng vững chắc, an toàn. Ngoài ra, bạn sẽ nắm được các best practice cho automated testing, bảo đảm monolithic application của mình đáng tin cậy và bảo trì được. Sự hiểu biết toàn diện này sẽ trang bị cho bạn khả năng tạo ra những monolithic application vững chắc.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch4**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Giới thiệu monolithic architecture

Ở ***Chương 1***, *Đi sâu vào Software Architecture*, chúng ta đã giới thiệu tổng quan về monolithic architecture. Chương này sẽ đi sâu hơn vào cách tiếp cận này, ưu nhược điểm của nó, và cách hiện thực một dự án theo monolithic architecture.

### Monolithic architecture là gì?

Monolithic architecture là phương pháp truyền thống để tạo ứng dụng phần mềm. Nó xây dựng ứng dụng thành một đơn vị duy nhất, trong đó mọi component và chức năng được tích hợp chặt chẽ và được deploy lên máy chủ dưới dạng một artifact duy nhất. Ví dụ, một ứng dụng điển hình gồm các component như frontend, ứng dụng lõi, các service và database. Khi tất cả những phần tử này được tích hợp và cài đặt trên một máy chủ, đó được gọi là monolithic architecture, đặc trưng bởi các service đan xen chặt chẽ.

Trong monolithic architecture, các component như giao diện người dùng, business logic và thao tác truy cập dữ liệu đều nằm trong một code base duy nhất. Phong cách kiến trúc này thường có các template và tuân theo **design pattern MVC** hoặc **N-layer**. *Hình 4.1* trình bày deployment của một monolithic web application truyền thống.

![Hình 4.1: Deployment của monolithic web application](images/04-monolithic-architecture/fig-01.jpg)

*Hình 4.1: Deployment của monolithic web application*

Sơ đồ mô tả kiến trúc deployment chuẩn của một monolithic web application dùng Apache Tomcat làm application server. Nó phác thảo đường đi của request từ người dùng qua các component khác nhau của hệ thống. Người dùng cuối tương tác với ứng dụng qua trình duyệt web hoặc client app, kết nối thông qua một web server (Apache hoặc Nginx) đóng vai trò trung gian, chuyển tiếp request đến application server và có thể xử lý nội dung tĩnh, load balancing và SSL termination. Trong môi trường máy chủ trung tâm, ứng dụng được deploy và quản lý dưới dạng file **Web Application Archive** (**WAR**) trên Tomcat, gồm đầy đủ các class, thư viện và file cần thiết. Ứng dụng tương tác trực tiếp với database để truy xuất và quản lý dữ liệu.

#### Lợi ích của monolithic architecture

Monolithic architecture mang lại nhiều lợi ích đáng kể, khiến nó là lựa chọn phù hợp trong nhiều tình huống, đặc biệt với các ứng dụng cỡ nhỏ đến trung bình. Dưới đây là những ưu điểm chính:

- **Phát triển đơn giản**: Trong monolithic application, mọi component đều thuộc một đơn vị phần mềm duy nhất, giúp đơn giản hóa quá trình phát triển. Lập trình viên dễ dàng quản lý ứng dụng vì mọi thứ nằm ở một chỗ, nên việc viết code, kiểm thử và deploy đều thuận tiện.
- **Dễ deploy**: Deploy một monolithic application thường đơn giản vì chỉ liên quan đến một file thực thi hay một đơn vị deployment. Sự đơn giản này giảm độ phức tạp của việc quản lý nhiều service cùng các dependency của chúng như trong kiến trúc microservices.
- **Hiệu năng**: Vì mọi component của monolithic application chạy trong cùng một process, việc giao tiếp giữa các component, chẳng hạn lời gọi hàm, thường nhanh và hiệu quả hơn các lời gọi qua mạng mà microservices đòi hỏi. Điều này có thể mang lại hiệu năng tốt hơn cho những ứng dụng mà latency là yếu tố then chốt.
- **Debug và kiểm thử đơn giản hơn**: Kiểm thử một monolithic application có thể ít phức tạp hơn kiểm thử một hệ thống phân tán. Vì mọi component hoạt động trong cùng một ứng dụng, việc thiết lập integration test và môi trường end-to-end testing thường dễ dàng hơn.
- **Độ tin cậy**: Monolithic architecture có thể tin cậy hơn trong những tình huống mà mọi phần của ứng dụng phải gắn kết chặt chẽ, ví dụ ứng dụng xử lý dữ liệu thời gian thực. Thay đổi ở một module ít có khả năng ảnh hưởng khó lường đến module khác vì tất cả các module được gắn kết chặt và kiểm thử cùng nhau.
- **Quản lý transaction đơn giản**: Xử lý transaction trải trên nhiều database hoặc service trong kiến trúc phân tán có thể phức tạp. Monolithic application thường truy cập một database duy nhất, giúp đơn giản hóa quản lý transaction và bảo đảm tính nhất quán dữ liệu một cách dễ dàng hơn.
- **Tiết kiệm chi phí với ứng dụng nhỏ**: Với ứng dụng quy mô nhỏ, monolithic architecture tiết kiệm hơn về nguồn lực phát triển và bảo trì. Chi phí phụ trội của việc quản lý nhiều deployment, service và database vốn thường đi kèm microservices có thể không đáng với các dự án nhỏ.
- **Dễ scale**: Việc scale monolithic application có thể đơn giản nếu tải tăng một cách dự đoán được và đồng đều. Vertical scaling có thể được tận dụng hiệu quả mà không phải quản lý thêm độ phức tạp.
- **Ít cross-cutting concern hơn**: Trong monolithic architecture, các cross-cutting concern (mối quan tâm xuyên suốt) như logging, rate limiting và bảo mật được hiện thực nhất quán trong toàn ứng dụng. Sự đồng đều này giúp duy trì tính nhất quán khi xử lý các mối quan tâm đó ở mọi phần của ứng dụng.

Những lợi ích này khiến monolithic architecture là lựa chọn tốt cho các dự án mà sự đơn giản, dễ quản lý và tốc độ phát triển ban đầu quan trọng hơn tính linh hoạt và scalability. Nó thường được dùng hiệu quả trong các ứng dụng cỡ nhỏ đến trung bình, rapid prototyping, và các doanh nghiệp có yêu cầu công nghệ rõ ràng, ít thay đổi.

#### Nhược điểm của monolithic architecture

Tuy monolithic architecture có nhiều ưu điểm, nhất là với ứng dụng nhỏ hoặc dự án có yêu cầu đơn giản, nó cũng có những hạn chế đáng kể, đặc biệt khi ứng dụng tiến hóa. Dưới đây là các nhược điểm then chốt của monolithic architecture:

- **Scalability hạn chế**: Khi ứng dụng tăng về kích thước và độ phức tạp, việc scale monolithic architecture một cách hiệu quả có thể ngày càng khó. Vertical scaling thì đơn giản, nhưng horizontal scaling có thể phức tạp vì phải nhân bản toàn bộ ứng dụng trên mỗi máy chủ thay vì chỉ scale những component cần thêm tài nguyên.
- **Khó quản lý code base lớn**: Một monolithic application đồ sộ có thể trở nên khó hiểu và khó quản lý. Khi thêm nhiều tính năng, code base phình ra và ngày càng phức tạp, làm chậm việc phát triển và khiến thành viên mới khó bắt nhịp.
- **Tốc độ phát triển bị cản trở**: Trong monolithic application, mọi thay đổi, dù nhỏ, thường đòi hỏi build và redeploy lại toàn bộ ứng dụng. Điều này làm chu kỳ phát triển chậm lại và khiến continuous delivery khó khăn hơn.
- **Nguy cơ bị khóa chặt vào công nghệ (technology lock-in)**: Monolithic application thường khiến việc áp dụng công nghệ hay framework mới trở nên khó vì thay đổi có thể ảnh hưởng đến toàn hệ thống. Điều này có thể dẫn đến technology lock-in, khi ứng dụng buộc phải tiếp tục dùng công nghệ lỗi thời vì chuyển sang lựa chọn mới hơn quá xáo trộn hoặc tốn kém.
- **Vấn đề về availability**: Trong monolithic architecture, toàn hệ thống có thể sập nếu một phần của ứng dụng gặp lỗi. Single point of failure này khiến khó bảo đảm high availability và có thể gây downtime đáng kể.
- **Khó scale từng component riêng lẻ**: Nếu chỉ một số component của ứng dụng có nhu cầu cao, vẫn phải scale toàn bộ ứng dụng, vốn không hiệu quả về tài nguyên. Điều này lãng phí tài nguyên và tăng chi phí vận hành.
- **Thách thức với continuous integration**: Continuous integration có thể trở nên nan giải, vì mỗi thay đổi nhỏ ở bất kỳ phần nào của ứng dụng cũng có thể đòi hỏi build và redeploy toàn bộ. Điều này có thể làm tăng nguy cơ đưa bug vào và đơn giản hóa quá trình tích hợp.
- **Refactoring phức tạp**: Refactor một monolithic application có thể rủi ro và phức tạp. Thay đổi ở một phần ứng dụng có thể gây tác động bất ngờ lên phần khác, khiến việc cải tiến hay cập nhật các đoạn code trở nên rủi ro.
- **IDE và công cụ phát triển bị quá tải**: Khi ứng dụng lớn lên, môi trường phát triển có thể chậm và kém phản hồi hơn. Các **Integrated Development Environment** (**IDE**) và công cụ khác có thể cần được hỗ trợ để xử lý code base lớn một cách hiệu quả, ảnh hưởng đến năng suất lập trình viên.

Những hạn chế này thường thúc đẩy các tổ chức, nhất là những nơi có ứng dụng quy mô lớn và phức tạp, cân nhắc các cách tiếp cận kiến trúc khác, chẳng hạn microservices, vốn có thể mang lại tính linh hoạt, scalability và resilience cao hơn. Giờ chúng ta đã tìm hiểu monolithic architecture cùng ưu nhược điểm của nó, hãy mổ xẻ các pattern thường gặp trong monolithic architecture để nâng cao khả năng bảo trì, scalability và hiệu quả phát triển.

## Mổ xẻ các pattern thường gặp trong monolithic architecture

Chúng ta hãy đi sâu vào những pattern phổ biến được dùng trong monolithic application. Khám phá các pattern này giúp ta hiểu sâu cách những ứng dụng đó được thiết kế và cấu trúc. Hiểu chúng giúp ta đưa ra quyết định có cơ sở khi thiết kế monolithic application của mình, khiến chúng hiệu quả hơn. Vì vậy, hãy dành thời gian tìm hiểu chủ đề này và xem ta học được gì.

### Layered architecture là gì?

**Layered architecture**, hay **N-layer architecture**, là một software design pattern tổ chức các component của ứng dụng thành một loạt tầng nằm ngang, mỗi tầng có vai trò và trách nhiệm riêng. Đây là architecture pattern điển hình nhất trong kỹ nghệ phần mềm. Trong kiến trúc này, mỗi tầng chỉ giao tiếp với tầng liền kề, với sự phân tách mối quan tâm (separation of concerns) rõ ràng. Cấu trúc này thường có ít nhất ba tầng, như trong *Hình 4.2*:

![Hình 4.2: Layered (N-layer) architecture](images/04-monolithic-architecture/fig-02.jpg)

*Hình 4.2: Layered (N-layer) architecture*

*Hình 4.2* minh họa các tầng presentation, business và data access. Hãy xem xét các tầng này:

1. **Presentation layer**: Còn gọi là tầng UI, tầng này xử lý giao diện và trải nghiệm người dùng, gồm cả đầu vào và đầu ra.
2. **Business logic layer**: Còn gọi là tầng service hay domain, chứa các quy tắc nghiệp vụ và logic đặc thù của ứng dụng.
3. **Data access layer**: Còn gọi là tầng persistence, quản lý việc lưu trữ và truy xuất dữ liệu từ database hoặc các hệ thống lưu trữ khác.

Có thể thêm các tầng khác vào monolithic application để xử lý những phần xử lý hoặc business logic chuyên biệt hơn.

### Vai trò của layered architecture trong monolithic application

Layered architecture là một cách tiếp cận có hệ thống giúp cải thiện việc tổ chức và cấu trúc của monolithic application. Nó nâng cao khả năng bảo trì, scalability và hiệu quả phát triển. Dù các component của những ứng dụng này được tích hợp chặt chẽ, việc có các tầng riêng biệt giúp phân chia trách nhiệm, tinh gọn việc phát triển và bảo trì.

Kiến trúc này chia monolithic application thành các phân đoạn logic, chẳng hạn các tầng presentation, business logic và data access. Sự phân chia này vạch rõ vai trò của từng phần, giúp lập trình viên xác định và xử lý các chức năng hay vấn đề cụ thể trong code base hiệu quả hơn.

Bằng cách cô lập các sửa đổi trong từng tầng, kiến trúc này giảm thiểu tác động của chúng lên toàn ứng dụng. Ví dụ, thay đổi database schema chủ yếu chỉ ảnh hưởng đến data access layer, để nguyên các phần khác của ứng dụng. Sự khoanh vùng này kiểm soát độ phức tạp của ứng dụng khi nó tiến hóa, bảo đảm việc cập nhật hay điều chỉnh dễ quản lý hơn.

Tuy monolithic application thường được scale như một thực thể duy nhất, layered architecture mở ra khả năng áp dụng các chiến lược tối ưu tinh hơn. Ví dụ, presentation layer có thể được scale độc lập với business logic layer bằng các kỹ thuật như caching và load balancing, quản lý riêng độ phản hồi của giao diện người dùng và các tác vụ tính toán.

Layered architecture cũng đơn giản hóa việc kiểm thử và debug bằng cách cho phép kiểm thử độc lập từng tầng. Lập trình viên có thể chạy unit test trên từng tầng mà không cần khởi động toàn bộ ứng dụng, giúp phát hiện và sửa lỗi nhanh hơn, nhờ đó nâng cao chất lượng ứng dụng.

Mô hình kiến trúc này hỗ trợ sự linh hoạt trong phát triển, cho phép các team làm việc trên những tầng khác nhau cùng lúc mà không cản trở nhau đáng kể. Hơn nữa, các biện pháp bảo mật có thể được điều chỉnh và hiện thực ở những tầng khác nhau, tạo thành cơ chế phòng thủ vững chắc. Ví dụ, các giao thức bảo mật ở presentation layer có thể quản lý thao tác session, còn ở data access layer có thể giám sát việc kiểm tra dữ liệu và kiểm soát truy cập database.

Tóm lại, layered architecture đóng vai trò then chốt cho sự thành công của monolithic application, cung cấp một phương pháp có cấu trúc giúp cải thiện sự rõ ràng, khả năng bảo trì, scalability và hiệu quả tổng thể. Phong cách kiến trúc này tạo điều kiện cho ứng dụng phát triển và thích ứng một cách có hệ thống trong khuôn khổ monolithic.

### Pattern Model-View-Controller

Design pattern MVC chia ứng dụng thành ba component: **model**, **view** và **controller**. Pattern này chủ yếu tập trung vào phía giao diện người dùng của ứng dụng, tách dữ liệu và business logic khỏi phần nhập liệu và trình bày. Pattern MVC thường được dùng trong presentation layer của N-layer architecture.

*Hình 4.3* là sơ đồ pattern MVC.

![Hình 4.3: Sơ đồ pattern MVC](images/04-monolithic-architecture/fig-03.jpg)

*Hình 4.3: Sơ đồ pattern MVC*

Hình này minh họa ba component và sự tương tác giữa chúng. Model xử lý dữ liệu và business logic của ứng dụng. Nó đáp ứng các yêu cầu về trạng thái từ view và các chỉ thị thay đổi trạng thái từ controller. View trình bày dữ liệu của model qua một giao diện thân thiện và diễn giải thao tác người dùng cho controller. Controller quản lý toàn bộ business logic, thao tác dữ liệu thông qua model, và tương tác với các view để render đầu ra. Nguyên tắc separation of concerns là lý do thuyết phục để dùng MVC. Kiến trúc MVC giúp chia code frontend và backend thành các component riêng biệt. Sự tách biệt này đơn giản hóa việc quản lý và giúp sửa một phía dễ hơn mà không làm xáo trộn phía kia.

### MVC so với N-layer

Kiến trúc MVC chủ yếu tập trung vào khía cạnh giao diện người dùng của ứng dụng. Nó tách dữ liệu và business logic khỏi phần nhập liệu và trình bày. Trong khi đó, N-layer architecture phân tách mối quan tâm trên toàn ứng dụng, gồm các tầng dữ liệu, business và presentation. MVC có thể được dùng trong presentation layer của N-layer architecture. Sự kết hợp này cho phép lập trình viên tổ chức presentation layer hiệu quả, đồng thời giữ ranh giới rõ ràng giữa business logic layer và data access layer. Tận dụng điểm mạnh của cả hai architectural pattern, cách tiếp cận lai này thúc đẩy việc tổ chức code gọn gàng và scalability, là giải pháp thực tế cho nhiều ứng dụng. *Hình 4.4* minh họa việc dùng pattern MVC trong N-layer architecture.

![Hình 4.4: MVC bên trong N-layer](images/04-monolithic-architecture/fig-04.jpg)

*Hình 4.4: MVC bên trong N-layer*

Trong *Hình 4.4*, ta thấy pattern MVC được dùng bên trong presentation layer của N-layer architecture.

### Stateful so với stateless

Hiểu sự khác biệt giữa kiến trúc stateful và stateless là điều thiết yếu để thiết kế và hiện thực hệ thống phần mềm, đặc biệt trong bối cảnh web service, ứng dụng và giao thức mạng.

#### Stateful

**Hệ thống stateful** là hệ thống giữ lại thông tin qua nhiều tương tác hoặc session. Nó lưu và tham chiếu dữ liệu ở mọi tương tác hay transaction của người dùng, nhờ đó nhớ được các hành động trước và điều chỉnh hành vi dựa trên các tương tác trước đó. Phương pháp quản lý state phổ biến nhất là thông qua *HTTP session*, tạo ra một session ID duy nhất lưu trong cookie trên trình duyệt của client. Các phương pháp quản lý state khác gồm *local storage*, *session storage* và *cookie*. Để lưu trữ an toàn hơn, dữ liệu session có thể được lưu trong database. Các application server Java EE có sẵn hỗ trợ quản lý session và clustering.

Tuy nhiên, duy trì state này đòi hỏi tài nguyên đáng kể, gồm thêm dung lượng lưu trữ và công bảo trì. Hơn nữa, việc scale hệ thống stateful có thể khó khăn vì phải bảo đảm state nhất quán giữa các instance hay component khác nhau của hệ thống.

Hệ thống monolithic nhìn chung được hiện thực theo cách stateful. Nhiều hệ thống ngân hàng truyền thống được thiết kế dưới dạng monolithic application, trong đó mọi chức năng cốt lõi như quản lý tài khoản, xử lý giao dịch, chăm sóc khách hàng và báo cáo đều được tích hợp vào một code base duy nhất. Các hệ thống này thường duy trì thông tin stateful về session và transaction của người dùng.

#### Stateless

**Hệ thống stateless** không giữ lại ký ức nào về các tương tác trước. Nó xử lý mỗi request như một sự kiện biệt lập, không xét đến các request trước đó. Hệ thống stateless coi mỗi transaction là một sự việc độc lập, không tham chiếu các hoạt động trong quá khứ.

Đặc điểm chính của hệ thống stateless là đơn giản và dễ dự đoán. Các tương tác trước không ảnh hưởng đến chúng, nên kết quả nhất quán hơn. Chúng cũng dễ scale hơn vì bất kỳ phần nào của hệ thống cũng có thể xử lý từng request một cách độc lập mà không cần ngữ cảnh trước đó. Ngoài ra, hệ thống stateless dùng tài nguyên hiệu quả hơn vì không phải duy trì thông tin state giữa các transaction.

Kiến trúc stateless đặc biệt phù hợp với những ứng dụng phục vụ số lượng người dùng lớn, chẳng hạn public API. Chúng cũng phát huy tốt ở các service mà mỗi request đều độc lập. Các kiến trúc này tạo điều kiện cho load balancing và redundancy, tăng cường sức mạnh tổng thể của hệ thống. Ví dụ tiêu biểu là *RESTful service stateless*, trong đó mỗi lời gọi API chứa đầy đủ thông tin cần thiết để máy chủ xử lý.

> **Lưu ý**
>
> *Với lập trình viên và kiến trúc sư, nắm được sự khác biệt giữa hệ thống stateful và stateless là điều cốt yếu. Sự hiểu biết này mang tính quyết định để chọn đúng design pattern khớp với yêu cầu vận hành và thách thức của hệ thống. Quyết định như vậy có thể ảnh hưởng sâu sắc đến hiệu năng, scalability và độ phức tạp của hệ thống.*

Trước đó chúng ta đã khám phá các pattern monolithic, N-layer và MVC, giờ ta sẽ áp dụng kiến thức đó với Spring để viết một monolith application.

## Hiện thực một monolithic application

Đã đến lúc viết code, phần hấp dẫn nhất với những người mê giải pháp như chúng ta. Thật thú vị khi code ra giải pháp, nhìn mọi thứ dần thành hình khi dự án tiến triển, và học một công nghệ mới hay một cách khác để giải quyết vấn đề. Vậy nên, để tiết kiệm thời gian, hãy bàn về lý do chúng ta nên dùng **Spring**.

### Vì sao nên dùng Spring

Spring là framework thân thiện cho việc phát triển ứng dụng Java, đơn giản hóa các tác vụ hằng ngày như tích hợp database, quản lý transaction, bảo mật và messaging. Tính năng cốt lõi của nó là **dependency injection**, giúp việc quản lý dependency và separation of concerns dễ dàng hơn, đồng thời cải thiện khả năng bảo trì và kiểm thử.

**Spring Boot**, công cụ tiết kiệm thời gian đáng quý, đơn giản hóa việc quản lý dependency của Spring bằng cách cung cấp auto-configuration cho Spring và các thư viện bên thứ ba mỗi khi có thể. Điều này giảm thời gian phát triển và hỗ trợ embedded server để deploy và kiểm thử dễ hơn, khiến các software engineer hào hứng vì quy trình phát triển của họ hiệu quả hơn.

**Spring MVC**, một web framework đa năng, hỗ trợ REST API và xoay quanh DispatcherServlet. Nó quản lý các tương tác HTTP và tạo điều kiện phân tách rõ model, view và controller. Trong khi đó, **Spring Security** cung cấp framework tùy biến được cho authentication và access control, bảo vệ trước các mối đe dọa như session fixation và **cross-site request forgery** (**CSRF**). Còn nhiều component khác, chẳng hạn **Spring Cloud** giúp đơn giản hóa việc phát triển hệ thống phân tán, **Spring Batch** để xây dựng ứng dụng batch, và nhiều thứ nữa.

Được thiết kế cho scalability và tích hợp với các công nghệ **J2EE**, Spring hỗ trợ nhiều môi trường deployment khác nhau, là lựa chọn lý tưởng cho doanh nghiệp mọi quy mô. Tóm lại, Spring Framework là một giải pháp đầy đủ, modular và cấu hình được, có thể đáp ứng nhu cầu của gần như mọi dự án phát triển ứng dụng.

### Case study đấu giá trực tuyến

Do ngân sách hạn hẹp, *WX-Auction*, một công ty giả định, muốn phát triển một hệ thống đấu giá trực tuyến nhanh và tiết kiệm. Công ty muốn nhanh chóng deploy hệ thống này để đánh giá khả năng tồn tại trên thị trường và thu thập phản hồi sớm từ người dùng mà không phải đầu tư tài chính lớn.

#### Định nghĩa và sứ mệnh của hệ thống

Hệ thống đấu giá trực tuyến hỗ trợ các phiên đấu giá trên mạng giữa người bán và người đặt giá. Các stakeholder muốn một hệ thống truy cập được trực tuyến, tức qua trình duyệt web, có trang đăng nhập để xác định ai đang đăng nhập. Người dùng đã đăng nhập có thể đăng ký và đăng sản phẩm của mình.

#### Chọn architectural style và công nghệ

Sau khi đánh giá các functional và non-functional requirement cùng các stakeholder, chúng tôi xác định monolithic architectural style phù hợp với ứng dụng này. Chúng tôi chọn cách tiếp cận này chủ yếu vì nó giúp phát triển, kiểm thử và deploy nhanh hơn cho một **minimum viable product** (**MVP**) tương đối nhỏ. Ngoài ra, monolithic architecture giúp giảm chi phí tài nguyên cloud hoặc on-premises và giảm số chuyên gia cần cho bảo trì. Hơn nữa, nó giúp việc nâng cấp năng lực máy chủ đơn giản hơn nếu nhu cầu người dùng vượt kỳ vọng ban đầu.

Khi ứng dụng lớn lên hoặc cần scale chi tiết hơn, các hạn chế của monolithic architecture có thể lấn át lợi ích, khiến những kiến trúc khác hấp dẫn hơn.

Về technology stack, chúng ta sẽ dùng Java 21, Maven và các component của Spring Framework như Spring Boot, Spring Security, Spring Web MVC và Spring Data, đồng thời tận dụng các tiện ích của chúng.

### Tạo dự án bằng Spring Boot

Spring Boot đơn giản hóa việc tạo các ứng dụng độc lập đạt chuẩn production với thiết lập tối thiểu. Nó cung cấp auto-configuration, starter dependency, monitoring tích hợp sẵn và embedded server, cho phép lập trình viên tập trung vào logic ứng dụng. Công cụ **Spring Initializr** tạo nhanh một dự án Spring Boot mới bằng cách chọn loại dự án, ngôn ngữ lập trình, phiên bản Spring Boot và metadata. Công cụ này truy cập tại **https://start.spring.io/**. *Hình 4.5* trình bày cấu hình dự án ban đầu của chúng ta.

![Hình 4.5: Spring Initializr](images/04-monolithic-architecture/fig-05.jpg)

*Hình 4.5: Spring Initializr*

Spring Initializr tạo ra cấu trúc dự án gồm build file cho Maven hoặc Gradle, class ứng dụng Spring Boot và các file cần thiết khác trong một file ZIP.

### Hiểu và hiện thực MVC

Hãy hiện thực pattern MVC trong dự án bằng Spring MVC và template phía server Thymeleaf.

*Hình 4.6* minh họa các component và luồng xử lý của một ứng dụng Spring MVC điển hình.

![Hình 4.6: Các component và luồng của Spring Web MVC](images/04-monolithic-architecture/fig-06.jpg)

*Hình 4.6: Các component và luồng của Spring Web MVC*

Luồng thường bắt đầu bằng một request đến dispatcher servlet, bộ điều phối trung tâm của Spring MVC, sau đó nó dùng handler mapping để chuyển request đến controller phù hợp. Controller xử lý request, điền dữ liệu vào model, rồi trả nó cùng tên view về dispatcher servlet. View resolver sau đó nhận tên view và phân giải thành một view template cụ thể, rồi view render response gửi lại cho client. Kiến trúc này phân tách hiệu quả vai trò và trách nhiệm trong ứng dụng, giúp dễ quản lý và scale hơn.

Để dùng Spring MVC, ta phải thêm dependency sau:

```xml
<dependency>
   <groupId>org.springframework.boot</groupId>
   <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```

Ta có thể tạo controller bằng Spring với annotation `@Controller` đặt trên tên class. Annotation `@RequestMapping` là tùy chọn, chỉ định đường dẫn URL gốc (`/products`) cho mọi method xử lý request trong controller. Nó đóng vai trò tiền tố cho tất cả request mapping trong controller này. Vì vậy, mọi request đến đường dẫn bắt đầu bằng `/products` sẽ được định tuyến đến controller này:

```java
@Controller
@RequestMapping("products")
public class ProductController {
…
```

Đoạn code sau định nghĩa một method xử lý request GET đến endpoint `/login` bằng annotation `@GetMapping(value="/login")`. Method trả về chuỗi `"login"` làm tên view logic cần render. View resolver phân giải tên này bằng cách tìm file view template tương ứng tên `login.html`:

```java
@GetMapping(value="/login")
public String login() {
   return "login";
…
```

Đối tượng model cùng `ViewResolvers` của Spring hỗ trợ truyền dữ liệu từ controller sang view và ngược lại. Nó cho phép dùng dữ liệu trong view theo nhiều cách và thu nhận đầu vào người dùng để controller thực thi logic cần thiết.

Đoạn code sau minh họa một method xử lý request để truyền dữ liệu từ controller sang view:

```java
@GetMapping("/{id}")
public String listProducts(Model model, @PathVariable("id") Integer id) {
  model.addAttribute("product",
                     productService.getProductById(id));
  return "product-item";
}
```

Method `addAttribute` của đối tượng `Model` nhận hai tham số: tên attribute dạng chuỗi và một đối tượng cần truyền sang view. View template có thể truy cập các attribute do controller cung cấp bằng cú pháp expression language `${...}`:

```html
<body> ${product.name} </body>
```

Tên sản phẩm được in ra bằng code `${product.name}`, truyền qua attribute product trong view `product-list`.

Đoạn code sau là ví dụ về view để truyền dữ liệu từ view sang controller:

```html
<form th:action="@{/products/add}" th:object="${product}" method="post">
<input type="text" id="name" th:field="*{name}">
```

Attribute Thymeleaf `th:action="@{/products/add"` đặt action của form thành `/products/add`. Ký hiệu `@` biểu thị một expression của **spring expression language** (**SpEL**), và `@{...}` là URL expression của Thymeleaf dùng để sinh URL.

Attribute `th:object="${product}"` gắn form với đối tượng `product`. Nếu có giá trị, Thymeleaf sẽ tự động điền các trường của form bằng giá trị từ đối tượng `product`.

Attribute `th:field="*{name}"` gắn trường input với thuộc tính `name` của đối tượng `product`. Cú pháp `"*{...}"` là expression Thymeleaf để gắn trường form với thuộc tính của đối tượng.

Đoạn code của controller như sau:

```java
@PostMapping("/add")
public String saveProduct(@ModelAttribute Product product) {
  productService.saveProduct(product);
  …
```

Annotation `@ModelAttribute` gắn dữ liệu form vào đối tượng `Product`, cho phép truy cập dữ liệu đã gửi.

#### Hiện thực view bằng Thymeleaf

Chúng ta đã đề cập cách hiện thực controller và Thymeleaf. Thymeleaf thường được dùng cùng Spring và được Spring Boot hỗ trợ sẵn, giúp phát triển dễ dàng hơn. Nó cho phép chèn dữ liệu động vào nội dung tĩnh để tạo view, với cú pháp rõ ràng kiểu HTML và expression language mạnh mẽ. Sự kết hợp này tinh gọn việc tạo ứng dụng web động theo các thực hành phát triển Java tích hợp.

Để thêm Thymeleaf vào dự án, ta cần thêm dependency sau:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-thymeleaf</artifactId>
</dependency>
```

Hãy thêm Thymeleaf Layout Dialect làm dependency. Dialect này cho phép tạo layout và template tái sử dụng được để tăng khả năng dùng lại code:

```xml
<dependency>
  <groupId>nz.net.ultraq.thymeleaf</groupId>
  <artifactId>thymeleaf-layout-dialect</artifactId>
</dependency>
```

Sau khi thêm dependency, hãy tìm hiểu nên đặt template ở đâu.

#### Nên đặt template ở đâu trong dự án?

Dự án có thư mục `resources` chứa hai thư mục chính do Spring Boot tạo mặc định: `templates` và `static`. Thư mục `templates` là nơi ta thêm các template, còn thư mục `static` là nơi ta thêm tài nguyên tĩnh như ảnh và file CSS. Bạn có thể xem *Hình 4.7* để thấy cấu trúc thư mục dự án.

![Hình 4.7: Cấu trúc thư mục dự án](images/04-monolithic-architecture/fig-07.jpg)

*Hình 4.7: Cấu trúc thư mục dự án*

Template đầu tiên là `layout.html`, làm nền để các template khác thêm code vào:

```html
<html xmlns:layout="http://www.ultraq.net.nz/web/thymeleaf/layout">
..
 <section layout:fragment="content"> </section>
```

Layout dialect của Thymeleaf dùng `xmlns:layout="`**http://www.ultraq.net.nz/web/thymeleaf/layout**" để định nghĩa các attribute layout. Phần tử thẻ `<section>` được đánh dấu bằng `layout:fragment="content"`, xác định nó là một fragment tái sử dụng được. Các template khác có thể đưa nó vào bằng cách tham chiếu đến nó dưới tên content.

Đoạn code sau là nội dung `home.html`:

```html
<html xmlns:layout="http://www.ultraq.net.nz/thymeleaf/layout" layout:decorate="~{layout.html}">
<body>
  <section layout:fragment="content">
…
```

Attribute `layout:decorate="~{layout.html}"` yêu cầu Thymeleaf áp dụng một layout template cho trang hiện tại. `~{layout.html}` cho biết file template tên `layout.html` sẽ được dùng làm layout nền.

*Hình 4.8* cho thấy nội dung `home.html` dùng layout; phần header nằm trong `layout.html`.

![Hình 4.8: Layout với nội dung home.html](images/04-monolithic-architecture/fig-08.jpg)

*Hình 4.8: Layout với nội dung home.html*

*Hình 4.9* cho thấy nội dung `products.html` dùng cùng layout đó; phần header nằm trong `layout.html`.

![Hình 4.9: Layout với nội dung products.html](images/04-monolithic-architecture/fig-09.jpg)

*Hình 4.9: Layout với nội dung products.html*

Layout của trang web dựa trên `layout.html`, vốn chứa phần header. Nội dung của `layout.html` được thay bằng `home.html` rồi sau đó bằng `products.html`, nhưng ta vẫn tái sử dụng phần header. Sau khi hiện thực xong mô hình MVC, giờ ta tập trung vào bảo mật.

### Triển khai bảo mật với Spring Security

Bảo mật là yếu tố sống còn trong mọi dự án để bảo vệ dữ liệu, bảo đảm tuân thủ và ngăn tổn thất tài chính. **Spring Security** là framework vững chắc cho ứng dụng Java, cung cấp authentication, authorization, quản lý session, security header và bảo vệ CSRF. Nó tích hợp với nhiều cơ chế authentication, gồm LDAP, OAuth và kho người dùng dựa trên JDBC, và hoạt động trơn tru với Spring Boot.

#### Tổng quan về basic authentication

Basic authentication là phương pháp đơn giản để xác minh danh tính người dùng khi truy cập web server. Nó gửi thông tin đăng nhập của người dùng, chẳng hạn username và password, được mã hóa theo định dạng base64 như một phần của HTTP request header. Tuy dễ hiện thực, basic authentication không an toàn trên kết nối không mã hóa như HTTP vì thông tin đăng nhập có thể dễ dàng bị chặn và giải mã. Đó là lý do nhất thiết phải dùng nó cùng HTTPS, vốn mã hóa kết nối, bảo đảm thông tin đăng nhập được giữ bí mật và an toàn khi truyền.

#### Hiện thực basic authentication với Spring Security

Spring Security hỗ trợ mạnh mẽ việc hiện thực basic authentication trong ứng dụng Spring Boot. Trước tiên, ta cần thêm các dependency cần thiết vào dự án:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-security</artifactId>
</dependency>
```

Khi đã thêm dependency, ta có thể cấu hình Spring Security.

#### Cấu hình Spring Security

Spring Security 6 có một số thay đổi và cải tiến so với các phiên bản trước. Một thay đổi đáng kể là cách thiết lập cấu hình bảo mật mới. Việc cấu hình bảo mật bằng `WebSecurityConfigurerAdapter` đã bị deprecated, thay bằng cấu hình bảo mật dựa trên component. Thay đổi này khuyến khích cách cấu hình bảo mật modular và linh hoạt hơn.

Ngoài ra, Spring Boot 3 cũng mang đến thay đổi trong cách diễn đạt cấu hình bảo mật, nhất là khi áp dụng Spring Security 6. Nếu bạn gặp lỗi không nhận ra method `antMatchers()`, có thể là do phong cách mới hướng lambda. Hãy đi sâu vào cách hiện thực cấu hình Spring Security 6:

```java
@Bean
public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
  http
   .authorizeHttpRequests(authorize -> authorize
     .requestMatchers("/home", "/login",
     "/register").permitAll().anyRequest().authenticated())
  .formLogin(form -> form.loginPage("/login")
                    .defaultSuccessUrl("/products", true))
  .logout(logout -> logout.logoutSuccessUrl("/home"))
  .csrf(csrf -> csrf.csrfTokenRepository(new
                     CookieCsrfTokenRepository()))
  .httpBasic(Customizer.withDefaults());
  return http.build();
}
```

Cấu hình bảo mật HTTP bằng bean `SecurityFilterChain` thay cho `WebSecurityConfigurerAdapter` đã deprecated. Method `authorizeHttpRequests()` giờ nhận một lambda expression để phân quyền request và làm việc cùng `requestMatchers()` để đặt chính sách authorization cụ thể cho từng đường dẫn. Method `.formLogin(…)` hỗ trợ authentication dựa trên form và đổi URL đăng nhập thành `/login`, thay cho trang đăng nhập mặc định của Spring Security và đưa người dùng đến `/products` sau khi đăng nhập thành công. Method `.logout(…)` quản lý tính năng đăng xuất và đặt trang `/home` làm điểm chuyển hướng sau khi đăng xuất. Method `.csrf(…)` kích hoạt và cấu hình bảo vệ CSRF, vốn thiết yếu để chặn các lệnh trái phép từ người dùng được tin cậy, và lưu CSRF token trong cookie, lý tưởng cho single-page application cần CSRF token ở phía client cho các request tiếp theo. Cuối cùng, method `.httpBasic(…)` khởi tạo `HTTP Basic Authentication`, một cơ chế đơn giản được giao thức HTTP hỗ trợ, với `Customizer.withDefaults()` thiết lập cấu hình mặc định để yêu cầu client cung cấp thông tin đăng nhập qua HTTP header chuẩn.

#### Hiện thực quy trình authentication

Lưu password trong database, tức dữ liệu **at rest** (đang lưu trữ), dưới dạng plain text là cực kỳ không an toàn. Khi xảy ra rò rỉ dữ liệu, kẻ tấn công có thể dùng ngay các password dạng plain text. Khi dùng `BCryptPasswordEncoder`, password được hash trước khi lưu. Mỗi password đã hash là duy nhất nhờ quá trình salting, kể cả khi hai người dùng có cùng password. Đoạn code sau trả về một instance của `BCryptPasswordEncoder`, một hiện thực của `PasswordEncoder` dùng hàm hash mạnh BCrypt:

```java
@Bean
public PasswordEncoder passwordEncoder() {
  return new BCryptPasswordEncoder();
}
```

Sau đó, đoạn code sau dùng method `passwordEncoder` trong method `filterChain` để hash password:

```java
public SecurityFilterChain filterChain(HttpSecurity http)
                                         throws Exception {
 AuthenticationManagerBuilder builder =
  http.getSharedObject(AuthenticationManagerBuilder.class);
 builder.userDetailsService(userDetailsService())
                       .passwordEncoder(passwordEncoder());
…
```

`AuthenticationManagerBuilder` là đối tượng builder thiết yếu để dựng `AuthenticationManager`, component chính của Spring Security chịu trách nhiệm quản lý authentication. Nó được cấu hình với `UserDetailsService` để nạp dữ liệu người dùng và `PasswordEncoder` để hash và xác minh password.

Spring Security framework dùng interface `UserDetailsService` để lấy dữ liệu người dùng riêng trong quá trình authentication. Interface này mang lại sự linh hoạt khi tích hợp nhiều nguồn dữ liệu và tuân theo single responsibility principle bằng cách tách việc truy xuất dữ liệu người dùng khỏi cơ chế authentication. Bằng cách tự hiện thực `UserDetailsService`, bạn có thể tùy biến và mở rộng quá trình nạp người dùng để bao gồm thêm các thuộc tính. Một trường hợp dùng phổ biến là tạo hiện thực riêng với **Spring Data JPA** để tương tác với database. Đoạn code sau trình bày class `UserDetailsCustomService` hiện thực `UserDetailsService`:

```java
@Service
public class UserDetailsCustomService implements UserDetailsService {
  @Autowired
  private UserRepository userRepository;
  @Override
  public UserDetails loadUserByUsername(String username)
      throws UsernameNotFoundException {
    User user = userRepository.findByUsername(username)
        .orElseThrow(() -> new UsernameNotFoundException(
            "User not found with username: " + username));
    return new UserDetailsCustom(
        user.getUsername(),
        user.getPassword(),
        user.getRoles().stream()
            .map(r -> new SimpleGrantedAuthority(r.getName()))
            .collect(Collectors.toList()),
        user.isEnabled()
  …
```

Class `CustomUserDetailsService` hiện thực interface `UserDetailsService` và override method `UserDetails loadUserByUsername(String username)`. `UserRepository` là JPA repository xử lý thao tác dữ liệu trên entity người dùng. Khi `loadUserByUsername` được gọi, nó cố lấy người dùng theo username đã cho. Nếu thành công, nó chuyển entity người dùng thành đối tượng `UserDetails` của Spring Security, gồm các role hoặc authority. `UserDetails` là interface cung cấp thông tin người dùng và được class `UserDetailsCustom` hiện thực. `SimpleGrantedAuthority` là hiện thực cụ thể cơ bản của `GrantedAuthority`. Nó lưu biểu diễn dạng chuỗi của một authority được cấp cho đối tượng `Authentication`; trong trường hợp này, nó lấy role của người dùng qua thuộc tính `r.getName()` từ entity `Role`.

Bằng cách tích hợp `UserDetailsService` như vậy, Spring Security xử lý được nhiều tình huống authentication, là lựa chọn mạnh mẽ và linh hoạt để bảo mật ứng dụng Spring.

*Hình 4.10* là trang đăng nhập của chúng ta. Giờ ta có thể thử đăng nhập vào ứng dụng.

![Hình 4.10: Trang đăng nhập](images/04-monolithic-architecture/fig-10.jpg)

*Hình 4.10: Trang đăng nhập*

Nếu đăng nhập thành công, ta có thể truy cập trang sản phẩm. Còn nếu cố truy cập trang sản phẩm khi chưa đăng nhập, ta sẽ bị chuyển hướng về trang đăng nhập. *Hình 4.11* trình bày trang **Products**.

![Hình 4.11: Trang Products](images/04-monolithic-architecture/fig-11.jpg)

*Hình 4.11: Trang Products*

Chỉ người dùng đã đăng nhập mới truy cập được trang **Products**. Giờ hãy học một số expression cho phép view thích ứng theo security context của ứng dụng. Đoạn code sau cho thấy dependency của các module tích hợp Spring Security cần thêm vào dự án:

```xml
<dependency>
  <groupId>org.thymeleaf.extras</groupId>
  <artifactId>thymeleaf-extras-springsecurity6</artifactId>
</dependency>
```

Đoạn code sau cho thấy namespace cần thêm vào `layout.html`:

```html
<html …
      xmlns:sec="http://www.thymeleaf.org/thymeleaf-extras-springsecurity6"
```

Có thể giới hạn quyền truy cập menu admin cho người dùng có role `ROLE_ADMIN`:

```html
<li sec:authorize="hasRole('ROLE_ADMIN')">
```

Attribute `sec:authorize` cho phép bạn dùng expression của Spring Security trực tiếp trong template Thymeleaf, chẳng hạn `hasRole`.

Ta có thể dùng cách tương tự để kiểm tra người dùng đã đăng nhập:

```html
<li sec:authorize="isAuthenticated()">
```

Attribute `sec:authorize` cho phép bạn dùng expression `isAuthenticated()` của Spring Security để chỉ hiển thị nội dung khi người dùng đã đăng nhập.

Giờ hãy bàn về bảo mật khi truyền dữ liệu.

#### Triển khai bảo mật khi truyền (security in transit)

Bảo đảm an toàn khi truyền dữ liệu là điều tối quan trọng. **Secure Sockets Layer** (**SSL**) là giao thức bảo mật được chấp nhận rộng rãi, giúp thiết lập liên kết mã hóa giữa web server và trình duyệt trong giao tiếp trực tuyến. Công nghệ SSL bảo đảm mọi dữ liệu truyền giữa trình duyệt và máy chủ đều được mã hóa và an toàn.

Để triển khai SSL trong ứng dụng Spring Boot 3 dùng Spring Security 6, hãy làm theo các bước sau:

1. **Lấy SSL certificate**: Mua certificate từ một **certificate authority** (**CA**), hoặc tạo self-signed certificate cho mục đích phát triển bằng công cụ như OpenSSL.
2. **Cấu hình HTTPS trong ứng dụng**: Đặt SSL certificate vào ứng dụng Spring Boot, thường là trong thư mục `the src/main/resources`, và thêm các thuộc tính sau vào file `application.properties` hoặc `application.yml`:

```properties
server.port=8443
server.ssl.key-store=classpath:keystore.jks
server.ssl.key-store-password=yourpassword
server.ssl.keyStoreType=JKS
server.ssl.keyAlias=tomcat
```

Ở đây, `server.port` chỉ định port `8443`, lựa chọn phổ biến cho HTTPS để tránh xung đột với port HTTP mặc định `8080` và port HTTPS mặc định `443`. `server.ssl.key-store` là đường dẫn đến file keystore chứa server certificate và private key. `key-store-password` là mật khẩu, còn `server.ssl.keyStoreType` chỉ định loại key store chứa SSL certificate của máy chủ. JKS là Java Key Store, nhưng còn có các loại khác như PKCS12, JCEKS và BKS. Cuối cùng, `server.ssl.keyAlias` là alias của digital certificate.

Bảo đảm dữ liệu truyền giữa máy chủ và client được an toàn là điều thiết yếu để bảo vệ dữ liệu nhạy cảm và giữ lòng tin của người dùng.

#### Tạo JKS certificate

Tạo JKS certificate cần dùng tiện ích **keytool**, đi kèm **Java Development Kit** (**JDK**). Đây là ví dụ tạo nó bằng dòng lệnh trong terminal:

```bash
keytool -genkeypair -alias myappkey -keyalg RSA -keysize 2048 -keystore mykeystore.jks
```

Bạn sẽ được yêu cầu nhập một số thông tin, sau đó file `mykeystone.jks` được tạo. Giờ hãy khám phá một chủ đề quan trọng khác trong phát triển phần mềm: automated testing.

## Automated testing

**Automated testing** (kiểm thử tự động) đóng vai trò quan trọng trong phát triển phần mềm. Nó bảo đảm phần mềm đáp ứng các yêu cầu dự định và hoạt động đúng trong nhiều tình huống. Test tự động đóng vai trò như hàng rào bảo vệ, ngăn các thay đổi mới làm hỏng chức năng hiện có. Chúng cũng giúp phát hiện vấn đề sớm, giảm chi phí và thời gian xử lý những bug có thể chỉ lộ ra sau khi release. Khi ứng dụng thay đổi, có thể chạy lại test tự động để xác nhận không phát sinh lỗi mới và các vấn đề đã giải quyết không tái xuất.

Test tự động chạy nhanh và có thể chạy thường xuyên hơn test thủ công. Điều này thiết yếu trong monolithic architecture, nơi thay đổi ở một phần hệ thống có thể ảnh hưởng đến phần khác. Hơn nữa, test tự động cung cấp bằng chứng được ghi lại về hành vi dự định của hệ thống, cực kỳ hữu ích để định hướng cho thành viên mới hoặc xem lại các tính năng đã phát triển trước đó.

Nhìn chung, một bộ test tự động vững chắc giúp lập trình viên và đội ngũ tự tin rằng phần mềm hoạt động như dự định và đáp ứng các yêu cầu đã đặc tả.

### Các loại test tự động

Một số loại test tự động hàng đầu như sau:

- **Unit test**: Các framework Java như JUnit và Mockito thường được dùng cho unit testing, tức kiểm thử từng component hay hàm riêng lẻ, cô lập khỏi phần còn lại của ứng dụng.
- **Integration test**: Các test này nhằm xác minh các component khác nhau trong ứng dụng tương tác đúng như mong đợi, chẳng hạn tương tác giữa tầng database và business logic layer.
- **Functional test**: Các test này chạy trên hệ thống đã tích hợp đầy đủ để bảo đảm ứng dụng hoạt động đúng như mong đợi từ góc nhìn người dùng cuối. Có thể dùng công cụ tự động hóa như Selenium hoặc TestComplete để kiểm thử giao diện người dùng.
- **Performance test**: Các công cụ như JMeter và Gatling được dùng để mô phỏng nhiều người dùng hoặc tải cao, thiết yếu để bảo đảm ứng dụng có hiệu năng tốt dưới mức tải dự kiến.
- **Security test**: Các công cụ kiểm thử bảo mật tự động như ZAP (trước đây là OWASP ZAP) và Fortify có thể quét lỗ hổng và bảo đảm hiệu quả của các biện pháp bảo mật.
- **End-to-end test**: Các test này bảo đảm toàn bộ ứng dụng hoạt động đúng trong môi trường thực tế mô phỏng kịch bản người dùng.

Chúng ta sẽ bàn từng loại ở ***Chương 12***, *Testing*; còn bây giờ, hãy hiện thực một integration test trong monolithic application.

### Hiện thực integration test

Khi tạo integration test cho trang đăng nhập trong ứng dụng Spring Boot 3 dùng Spring Security 6, cần thiết lập môi trường test mô phỏng hành vi thực tế của cơ chế đăng nhập. Bước đầu tiên là thiết lập dependency:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-test</artifactId>
  <scope>test</scope>
</dependency>
```

`spring-boot-starter-test` gồm các thư viện JUnit, MockMvc, AssertJ, Mockito, Hamcrest và JsonPath để kiểm thử ứng dụng. JUnit là framework Java xuất sắc cho unit testing với annotation và assertion. Spring Test và Spring Boot Test cung cấp khả năng integration testing nâng cao. AssertJ cung cấp thư viện với các method assertion kiểu fluent. Mockito sinh mock object và xác minh tương tác giữa các đối tượng. Hamcrest tạo matcher object, cho phép logic assertion tinh vi. MockMvc kiểm thử controller mà không cần khởi chạy cả HTTP server. JsonPath thực hiện assertion và trích phần tử từ tài liệu JSON trong khi test.

#### Tạo class integration test

Annotation `@SpringBootTest` được dùng trong Spring Boot framework, chủ yếu khi viết integration test. Nó đóng vai trò thiết yếu trong giai đoạn kiểm thử của phát triển ứng dụng bằng cách cung cấp môi trường toàn diện mô phỏng runtime của ứng dụng. Hãy tạo một class integration test để kiểm thử chức năng đăng nhập của ứng dụng:

```java
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
public class LoginIntegrationTests {
    @Autowired
    private MockMvc mockMvc;
…
```

Annotation `@SpringBootTest` nạp toàn bộ application context cho integration testing với Spring Boot. Khi kiểm thử tầng web, tham số `webEnvironment` được đặt là `SpringBootTest.WebEnvironment.RANDOM_PORT`. Điều này dựng embedded web server trên một port ngẫu nhiên, tránh xung đột port và cho phép giao tiếp HTTP với ứng dụng.

Annotation `@AutoConfigureMockMvc` thiết lập `MockMvc`, một framework của Spring MVC cho phép gửi HTTP request đến DispatcherServlet và đánh giá response mà không cần khởi chạy HTTP server. Annotation này hữu ích để kiểm thử controller và component Spring MVC, tinh gọn cấu hình và tăng tính bền vững của test.

#### Viết test case

Giờ ta sẽ viết một test case dùng MockMvc để gửi request đến endpoint đăng nhập và kiểm tra kết quả:

```java
@Test
public void testSuccessfulLogin() throws Exception {
   mockMvc.perform(formLogin("/login")
     .user("user").password("test123"))
     .andExpect(redirectedUrl("/home"));
…
```

Chỉ thị `mockMvc.perform(formLogin("/login"))` gửi một request bằng MockMvc để mô phỏng đăng nhập bằng form tại URL chỉ định, `/login`. `.user("user").password("test123")` đặt username và password gửi cùng form, còn `.andExpect(redirectedUrl("/home"))` kiểm tra response có chuyển hướng đến URL cụ thể, `/home`, khi đăng nhập thành công hay không.

#### Kiểm thử bảo mật

Với các tình huống phức tạp hơn, chẳng hạn kiểm thử các role và đặc quyền khác nhau, ta có thể dùng annotation `@WithMockUser` để mô phỏng đăng nhập bằng những người dùng khác nhau. Tuy nhiên, trước tiên ta cần thêm dependency `spring-security-test`:

```xml
<dependency>
  <groupId>org.springframework.security</groupId>
  <artifactId>spring-security-test</artifactId>
  <scope>test</scope>
</dependency>
```

`spring-security-test` là phần mở rộng của Spring Security framework, hỗ trợ kiểm thử cấu hình và component bảo mật trong ứng dụng Spring. Nó cung cấp tiện ích để kiểm thử các endpoint được bảo vệ, dựng mock request có nhận biết bảo mật, và mô phỏng người dùng đã authenticate với các role và authority chỉ định. Đoạn code sau là một method của controller chỉ được thực thi nếu người dùng có role `ADMIN`:

```java
@PreAuthorize("hasRole('ADMIN')")
@GetMapping("/admin")
public String admin() {
  return "admin";
}
```

Để kiểm thử controller chỉ cho phép người dùng có role cụ thể truy cập, ta phải thêm annotation `@WithMockUser` vào test:

```java
@Test
@WithMockUser(username="admin", roles={"USER", "ADMIN"})
public void testAdminAccess() throws Exception {
 mockMvc.perform(get("/admin")).andExpect(status().isOk());
…
```

Annotation `@WithMockUser` trong Spring Security Test framework cho phép mô phỏng một test trong security context của người dùng có các thuộc tính chỉ định, loại bỏ nhu cầu authentication người dùng thật. Trong code, thuộc tính `username` được đặt là `admin`, thuộc tính `roles` là `USER` và `ADMIN`, cấp quyền truy cập các phần khác nhau của ứng dụng theo cấp độ thẩm quyền của người dùng đã authenticate.

## Tóm tắt

Chương này đã khám phá monolithic architecture, một mô hình phát triển phần mềm hợp nhất, trong đó các component như giao diện người dùng, business logic và truy cập dữ liệu được tích hợp vào một chương trình duy nhất. Chúng ta đã xem xét các lợi ích, gồm dễ phát triển, kiểm thử và deploy, cùng các thách thức như vấn đề scalability.

Chúng ta đã bàn về các pattern phổ biến trong hệ thống monolithic, chẳng hạn layered architecture và pattern MVC. Chúng ta nêu bật vai trò của chúng trong việc tổ chức hệ thống phức tạp, và phân biệt thao tác stateful với stateless để định hướng việc sử dụng phù hợp.

Một case study về hệ thống đấu giá trực tuyến giả định đã trình bày chi tiết cách hiện thực monolithic application bằng Spring Framework, cụ thể là Spring Boot, Spring MVC và Spring Security, đồng thời tích hợp với template phía server Thymeleaf. Ví dụ này cho thấy hiệu quả của việc chọn architectural style và công nghệ, cũng như đưa vào các tính năng bảo mật.

Chương kết thúc bằng tổng quan về test tự động, tập trung vào integration test vốn thiết yếu để xác minh chức năng của các component được tích hợp trong monolithic architecture.

Chương này đã cung cấp hiểu biết toàn diện về monolithic architecture, gồm các architectural pattern, ví dụ hiện thực thực tế bằng Java và Spring, cùng thảo luận về bảo mật và kiểm thử. Nó đã chuẩn bị cho bạn đối mặt với các thách thức phát triển phần mềm trong thực tế.

Ở ***Chương 5***, *Client-Server Architecture*, chúng ta sẽ khám phá client-server architecture và tìm hiểu các khái niệm nền tảng, component, giao thức giao tiếp và mô hình của nó. Sau đó chúng ta sẽ hiện thực một ứng dụng bằng Java và Spring theo client-server architecture, áp dụng các cross-cutting concern chính của phong cách kiến trúc này.

## Câu hỏi

1. Monolithic architecture là gì?
2. Layered architecture thường được tổ chức như thế nào trong một monolithic application?
3. Pattern **model-view-controller** (**MVC**) là gì, và nó được dùng thế nào trong monolithic architecture?
4. Sự khác biệt giữa hệ thống stateful và stateless trong bối cảnh monolithic architecture là gì?
5. Spring Framework hỗ trợ việc phát triển monolithic application như thế nào?
6. Spring Security đóng vai trò gì trong một monolithic application?
7. Vì sao automated testing quan trọng trong monolithic architecture, và thường gồm những loại test nào?
