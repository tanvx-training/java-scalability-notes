# Chương 6. Microservices Architecture

Chương này khám phá microservices architecture (kiến trúc microservices), nêu bật các đặc điểm chính như autonomy (tính tự chủ) và specialization (tính chuyên biệt), đồng thời trình bày lợi ích và thách thức của nó.

Chương này chuyển dự án client-server đấu giá trực tuyến sang microservices architecture, dùng nó làm case study. Chương bàn về các chiến lược xác định ranh giới các domain thông qua bounded context của **domain-driven design** (**DDD**), refactoring, và chọn database phù hợp dựa trên **định lý CAP**.

Ngoài ra, chương này bàn về việc hiện thực clean architecture trong bối cảnh microservices. Chương đưa ra hướng dẫn chi tiết về thiết kế và hiện thực microservices, gồm giao tiếp đồng bộ bằng **RestClient** và giám sát, quản lý bằng **Spring Boot Actuator**.

Chương kết thúc bằng các bước thực hành container hóa microservices bằng **Docker** và **Docker Compose**, nhấn mạnh lợi ích của containerization cho phát triển và deployment.

Chương này sẽ đề cập các chủ đề sau:

- Giới thiệu microservices architecture
- Chuyển ứng dụng sang microservices
- Giao tiếp đồng bộ
- Giám sát và quản lý microservices
- Đưa microservices vào container

Đến cuối chương, bạn sẽ hiểu vững microservices architecture và cách áp dụng các hướng dẫn của clean architecture, đồng thời có được chỉ dẫn thực tế về việc chuyển một dự án sang microservices. Kiến thức này giúp bạn phát triển các ứng dụng dựa trên microservices có khả năng chống chịu, thích ứng và dễ bảo trì.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch6**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Giới thiệu microservices architecture

Microservices architecture là cách tiếp cận trong đó ứng dụng được cấu thành từ các service nhỏ, tự chủ. Mỗi service được thiết kế để đáp ứng một business capability (năng lực nghiệp vụ) cụ thể, cho phép phát triển, deploy và scale độc lập. Kiến trúc này đối lập với monolithic architecture truyền thống, nơi mọi component đều liên kết với nhau và chạy như một đơn vị duy nhất. *Hình 6.1* minh họa một microservices architecture.

![Hình 6.1: Microservices architecture](images/06-microservices-architecture/fig-01.jpg)

*Hình 6.1: Microservices architecture*

Microservices architecture gồm các service riêng lẻ phục vụ những chức năng nghiệp vụ cụ thể, như quản lý người dùng, xử lý đơn hàng, xử lý thanh toán và vận chuyển. Các service này phải độc lập, có ranh giới rõ ràng và database riêng. Microservices nên che giấu cách hoạt động bên trong và cung cấp endpoint cho các thao tác. Consumer có thể tương tác với microservices qua RESTful API hoặc bằng cách tiêu thụ message qua message queue. Ranh giới rõ ràng giữa các microservice góp phần tạo nên hệ thống có low coupling và high cohesion. Hai component thiết yếu khác trong microservices architecture là **API gateway** và **backend for frontend** (**BFF**).

API gateway là máy chủ đóng vai trò frontend cho API, nhận request từ client và chuyển chúng đến backend service phù hợp. BFF là service phục vụ riêng cho một ứng dụng frontend hay trải nghiệm người dùng cụ thể. Giờ hãy khám phá hai đặc điểm cốt yếu của microservices.

### Khám phá các đặc điểm cốt yếu của microservices

Khi phát triển microservices, hãy ghi nhớ hai từ này: *autonomy* (tự chủ) và *specialization* (chuyên biệt). Viết chúng lên giấy note và dán ở nơi bạn luôn nhìn thấy.

**Autonomy** trong bối cảnh microservices là khả năng một microservice hoạt động độc lập với các service khác. Một microservice chuyên biệt được thiết kế để đảm nhận một business capability hay chức năng cụ thể. **Specialization** bảo đảm mỗi microservice tập trung cao độ vào một khía cạnh cụ thể của ứng dụng.

Nhưng làm thế nào để xây dựng microservices tự chủ và chuyên biệt? Hãy tìm hiểu.

### Xây dựng microservices tự chủ và chuyên biệt

Hãy xem xét các kỹ thuật chính để xây dựng microservices tự chủ và chuyên biệt:

- **Single responsibility principle (SRP)**: SRP phát biểu rằng một class hay module chỉ nên có một lý do để thay đổi, tức chỉ nên có một công việc hay trách nhiệm. Khi áp dụng cho microservices, SRP bảo đảm mỗi service tập trung vào một business capability hay chức năng cụ thể, giúp việc phát triển đơn giản hơn và hệ thống dễ bảo trì, tin cậy và scale hơn.
- **Domain-driven design (DDD)**: DDD giúp ta xác định các bounded context (ngữ cảnh giới hạn) trong business domain và thiết kế microservices xoay quanh các context đó. Mỗi service nên đảm nhận một khía cạnh cụ thể của nghiệp vụ, bám sát các quy trình nghiệp vụ.
- **Code base riêng**: Duy trì code base riêng cho mỗi microservice để bảo đảm phát triển và deploy độc lập.
- **Data store riêng**: Gán cho mỗi microservice database riêng để bảo đảm độc lập dữ liệu. Điều này ngăn truy cập dữ liệu trực tiếp giữa các service và tránh tight coupling.
- **Thao tác chuyên biệt**: Tạo các API coarse-grained với thao tác chuyên biệt khớp với trách nhiệm của từng service, xử lý mọi quy tắc nghiệp vụ liên quan đến chức năng của nó. Tuy nhìn chung nên tránh các microservice thin-grained chỉ tập trung vào thao tác CRUD, các service nhẹ dựa trên CRUD có thể có ích cho hệ thống đơn giản hơn. Chúng cung cấp giải pháp đơn giản, dễ bảo trì mà không thêm độ phức tạp. Hãy chọn cách tiếp cận dựa trên kích thước và nhu cầu cụ thể của hệ thống, cân bằng giữa sự đơn giản và khả năng bảo trì.
- **Continuous integration và deployment**: Dùng pipeline CI/CD cho mọi microservice với công cụ như Jenkins để tự động hóa kiểm thử và deployment. Container hóa microservices để bảo đảm nhất quán giữa các môi trường và quản lý deployment.

### Lợi ích của microservices architecture

Microservices architecture mang lại rất nhiều lợi ích. Hãy xem các lợi ích chính:

- **Độc lập công nghệ**: Một lợi ích của microservice architecture là linh hoạt chọn công nghệ phù hợp nhất cho từng service. Điều này cho phép các team chọn ngôn ngữ, framework và công cụ phù hợp nhất với từng tác vụ hay yêu cầu hiệu năng, tối ưu hiệu quả phát triển, nâng cao hiệu năng service và thúc đẩy đổi mới. Ngoài ra, nó cho phép áp dụng dần công nghệ mới mà không cần đại tu toàn bộ hệ thống.
- **Khả năng bảo trì**: Microservices architecture cải thiện khả năng bảo trì bằng cách chia một hệ thống phức tạp thành các service nhỏ hơn, khép kín, cho phép cập nhật độc lập và nhiều team phát triển song song, tăng hiệu quả và sự linh hoạt.
- **Tính vững chắc**: Mỗi service được cô lập và deploy độc lập. Điều này giảm thiểu tác động của lỗi ở một service lên các service khác, cải thiện resilience tổng thể của hệ thống.
- **Scalability**: Microservices cho phép scale độc lập các service theo nhu cầu, phân bổ tài nguyên hiệu quả và cải thiện khả năng xử lý tải biến động của hệ thống.
- **Deploy dễ dàng**: Trong microservices architecture, deployment đơn giản hơn vì mỗi service khép kín và deploy được độc lập. Điều này cho phép cập nhật, sửa lỗi và thêm tính năng mới mà không cần deploy lại toàn hệ thống. Các công cụ như Docker và Kubernetes tự động hóa việc deploy, scale và quản lý service, giảm downtime và cho phép continuous delivery.
- **Thêm service mới**: Microservices architecture cho phép dễ dàng thêm service mới vì mỗi service hoạt động độc lập với API được định nghĩa rõ. Điều này giúp tích hợp trơn tru component mới vào hệ thống, đồng thời hỗ trợ lặp nhanh và scale khi nhu cầu nghiệp vụ thay đổi.
- **Time-to-market nhanh hơn**: Các team nhỏ, độc lập có thể làm việc trên những service khác nhau cùng lúc, đẩy nhanh quá trình phát triển và deployment.

Bên cạnh những lợi ích này, microservices architecture có một số nhược điểm mà ta sẽ khám phá tiếp theo.

### Nhược điểm của microservices architecture

Tuy rất có lợi trong nhiều tình huống, microservices architecture có những nhược điểm khiến nó kém phù hợp với một số ứng dụng. Nhận ra các hạn chế này là điều thiết yếu để đưa ra quyết định kiến trúc có cơ sở và tránh cạm bẫy:

- **Quản lý dữ liệu**: Duy trì tính nhất quán dữ liệu giữa các service phân tán có thể khó và thường đòi hỏi các chiến lược phức tạp như distributed transaction. Lập trình viên thường phải hiện thực eventual consistency và các pattern khác, như **SAGA** và **Two-Phase Commit** (**2PC**), để quản lý tính toàn vẹn dữ liệu hiệu quả.
- **Độ phức tạp của deployment**: Quản lý việc deploy và bảo trì nhiều service độc lập có thể khó. Mỗi service cần deploy, giám sát và bảo trì riêng, làm tăng khối lượng vận hành và đòi hỏi thực hành DevOps vững để vận hành trơn tru, hiệu quả.
- **Giao tiếp giữa các service**: Network latency và độ tin cậy trở nên then chốt khi các service giao tiếp qua mạng, có thể tạo ra nút thắt hiệu năng. Việc hiện thực các chiến lược như circuit breaker, retry và timeout là thiết yếu để xử lý hiệu quả những thách thức này. Các phương thức giao tiếp bất đồng bộ như message queue giúp tách rời service và cải thiện resilience của hệ thống.
- **Chi phí**: Xây dựng microservices architecture có những thách thức về chi phí, gồm nhu cầu tài nguyên tăng, độ phức tạp vận hành, overhead mạng cao hơn, công sức phát triển và bảo trì lớn hơn, chi phí quản lý dữ liệu, bảo mật, tuân thủ và đào tạo thêm. Dù microservices mang lại lợi ích về scalability, linh hoạt và resilience, chúng cũng kèm theo chi phí. Cần cân nhắc kỹ các yếu tố này và triển khai chiến lược quản lý chi phí để bảo đảm lợi ích của việc áp dụng microservices architecture lớn hơn chi phí bỏ ra.
- **Báo cáo**: Tạo báo cáo trong microservices architecture đặt ra nhiều thách thức, gồm vấn đề nhất quán dữ liệu, tổng hợp dữ liệu phức tạp, khả năng chậm hiệu năng, và bảo đảm độ chính xác cùng bảo mật của báo cáo. Điều này đòi hỏi xử lý lỗi vững chắc, chính sách bảo mật nhất quán, logging toàn diện, công cụ nâng cao và lập kế hoạch quản lý hiệu quả.
- **Monitoring, logging và tracing**: Monitoring, logging và tracing trong microservices architecture gây khó khăn do phải quản lý và liên kết dữ liệu giữa nhiều service độc lập, xử lý khối lượng dữ liệu tăng, và dùng công cụ tinh vi để tổng hợp, phân tích, trực quan hóa dữ liệu hiệu quả. Vượt qua những thách thức này cần lập kế hoạch cẩn thận, công cụ đúng và tuân thủ các best practice về observability.
- **Debug và troubleshooting**: Debug microservices khó vì kiến trúc phân tán, nơi nhiều service độc lập tương tác qua mạng. Sự phức tạp này khiến khó truy vết vấn đề xuyên ranh giới service, quản lý log không nhất quán và liên kết sự kiện hiệu quả. Ngoài ra, mỗi service có thể được phát triển bằng ngôn ngữ khác nhau và chạy trên môi trường riêng, làm việc debug thêm phức tạp.

Hiểu được ưu và nhược điểm của microservices, lập trình viên và kiến trúc sư có thể thiết kế hệ thống vững chắc, hiệu quả, phù hợp với thực hành phát triển phần mềm hiện đại. Đã hiểu lợi ích và nhược điểm của microservices, hãy chuyển ứng dụng client-server của chúng ta sang microservices architecture.

## Chuyển ứng dụng sang microservices

**Microservices** là cách tiếp cận hiện đại trong phát triển phần mềm mà nhiều công ty đang áp dụng. Tuy nhiên, chuyển đổi một hệ thống hiện có tốn nhiều công sức hơn. Có nhiều biến số, như việc phát triển microservices song song và bảo trì hệ thống hiện tại. Ta phải quyết định đại tu toàn bộ hệ thống hay thay thế, viết lại dần bằng hệ thống mới (*Strangler Fig pattern* của Martin Fowler). Nên bắt đầu chuyển code hay database trước? Đó là quyết định khó với nhiều lựa chọn. Ta cần chọn phương án tốt nhất, phù hợp với nhu cầu và hoàn cảnh. Để tìm hiểu thêm, tôi khuyên bạn đọc *Monolith to Microservices: Evolutionary Patterns to Transform Your Monolith* của Sam Newman.

Vì mục đích học tập, chúng ta sẽ chuyển toàn bộ hệ thống một lần. Điều này cho ta cái nhìn thoáng qua về quá trình chuyển đổi. Giờ hãy đến với case study. Các stakeholder muốn nói chuyện với chúng ta; chúng ta đang trở nên nổi tiếng và quan trọng đối với thành công của công ty.

### Case study đấu giá trực tuyến

Công ty WX-Auction hiện đang hưởng thành công của ứng dụng đấu giá trực tuyến. Phiên bản client-server đã tăng đáng kể lượng người dùng, nhất là nhờ thành công của ứng dụng di động. Người dùng tích cực giao dịch nhiều hơn, đánh dấu cột mốc quan trọng trong hành trình của chúng ta.

Với dòng vốn đầu tư mới, các stakeholder giờ rất muốn chuẩn bị hệ thống để ra mắt toàn cầu. Điều này thiết yếu để bảo đảm hiệu năng hệ thống không bị ảnh hưởng, ngay cả khi lượng người dùng tăng. Họ muốn hệ thống dễ dàng thêm service mới trong tương lai, như giao dịch mua bán trực tuyến, thanh toán và vận chuyển.

### Định nghĩa và sứ mệnh của hệ thống

Sau nhiều thảo luận, team kết luận rằng microservice architecture là phù hợp vì nó cho phép scale theo nhu cầu và đơn giản hóa việc ghép thêm service mới.

> **Chú ý**
>
> *Việc áp dụng microservices phải được phân tích kỹ, gồm ưu nhược điểm và liệu nó có thiết yếu cho trường hợp của bạn hay không. Với nhiều khách hàng, tôi đã thấy những dự án đơn giản được xây dựng dưới dạng microservices dùng Kubernetes: độ phức tạp không cần thiết và chi phí bảo trì đắt đỏ. Case study trình bày ở đây là trường hợp đơn giản để chúng ta theo dõi cho mục đích học tập.*

### Bắt đầu quá trình chuyển đổi

Chia ứng dụng hiện tại thành các business capability hay domain riêng biệt là điểm khởi đầu tốt. Việc này giúp bạn hiểu các khu vực chức năng và ranh giới của chúng trong ứng dụng. Làm sao xác định các business capability? DDD có thể giúp ta hoàn thành bước này. Nó hỗ trợ đáng kể việc chuyển từ monolithic hoặc client-server application sang microservices architecture bằng cách cung cấp cách tiếp cận có cấu trúc để phân rã hệ thống thành các service rõ ràng, bám sát nghiệp vụ. Hãy tìm hiểu các khái niệm chính của DDD.

### Nắm những điều cơ bản về domain-driven design

Ở đây, tôi sẽ giới thiệu những điều cơ bản của DDD, đủ để tiếp tục việc chuyển đổi. Để hiểu DDD sâu hơn, tôi đề xuất cuốn *Domain-Driven Design: Tackling Complexity in the Heart of Software* của Eric Evans:

- **Bounded context**: Bounded context định ra ranh giới rõ ràng trong đó một model cụ thể được mô tả và áp dụng. Mỗi bounded context khớp với một business capability cụ thể và có thể ánh xạ thành một microservice. Xác định bounded context giúp chia monolith thành các phần nhỏ, dễ quản lý, phản ánh các business domain.
- **Entity và value object**: Entity là đối tượng có định danh duy nhất tồn tại theo thời gian, còn value object là bất biến và không có định danh riêng. Bằng cách mô hình hóa entity và value object, bạn hiểu được các cấu trúc dữ liệu cốt lõi và mối quan hệ trong từng bounded context, tạo thuận lợi cho việc chuyển sang microservices.
- **Aggregate**: Aggregate là nhóm các entity và value object liên quan được coi là một đơn vị duy nhất khi thay đổi dữ liệu. Mỗi aggregate có một entity gốc gọi là aggregate root. Xác định aggregate giúp duy trì tính nhất quán dữ liệu trong mỗi microservice và quản lý transaction hiệu quả.
- **Domain event**: Domain event biểu diễn các sự kiện nghiệp vụ quan trọng trong một bounded context. Chúng có thể truyền đạt thay đổi và điều phối hoạt động giữa các microservice, hỗ trợ eventual consistency và tách rời các microservice.
- **Repository**: Repository cho phép truy cập aggregate và các entity khác từ data store. Thiết kế repository xoay quanh aggregate bảo đảm microservices xử lý dữ liệu của mình một cách độc lập và duy trì tính toàn vẹn dữ liệu.

### Thiết kế bounded context cho ứng dụng đấu giá trực tuyến

Ta phải xác định các business context và domain event của ứng dụng (mối quan hệ giữa chúng). Xác định bounded context sẽ giúp chia ứng dụng thành các phần nhỏ, dễ quản lý, phản ánh các business domain. *Hình 6.2* trình bày bounded context của ứng dụng đấu giá trực tuyến hiện tại.

![Hình 6.2: Bounded context của ứng dụng đấu giá trực tuyến hiện tại](images/06-microservices-architecture/fig-02.jpg)

*Hình 6.2: Bounded context của ứng dụng đấu giá trực tuyến hiện tại*

Hình này trình bày các bounded context của ứng dụng đấu giá trực tuyến mà ta phải phát triển thành microservices. Hãy xem từng context:

- **User context**: Quản lý người dùng và dữ liệu liên quan, tương tác với authentication context để xác minh thông tin đăng nhập và xử lý authentication.
- **Authentication context**: Xử lý authentication và authorization của người dùng, tương tác với user context để quản lý chi tiết authentication và quyền quản trị.
- **Products context**: Quản lý danh mục sản phẩm và các thao tác liên quan.

Xác định bounded context giúp chia monolith thành các phần nhỏ, dễ quản lý, phản ánh các business domain. Giờ đã có các bounded context, hãy xem mô hình database hiện tại. Ta phải chia database thành nhiều database, mỗi microservice một cái.

### Database của ứng dụng đấu giá trực tuyến

Ta cần phân tích database vì đang phát triển dự án client-server hiện tại thành microservices. *Hình 6.3* trình bày mô hình database hiện tại mà ta sẽ phải refactor.

![Hình 6.3: Mô hình database của client-server hiện tại](images/06-microservices-architecture/fig-03.jpg)

*Hình 6.3: Mô hình database của client-server hiện tại*

Mô hình database gồm năm bảng: authentication, users, user_role, role và product. Một người dùng có thể có nhiều role, và mỗi người dùng có thể gắn với nhiều sản phẩm. Mỗi người dùng có một bản ghi authentication trong bảng authentication. Mô hình này hỗ trợ hệ thống trong đó người dùng có thể có các role khác nhau, authenticate bằng nhiều cách và có nhiều sản phẩm gắn với tài khoản. *Hình 6.4* minh họa các microservice cùng bảng của chúng sau refactoring.

![Hình 6.4: Các microservice và bảng của chúng](images/06-microservices-architecture/fig-04.jpg)

*Hình 6.4: Các microservice và bảng của chúng*

Chuyển sang microservices làm mô hình database bị chia tách; mỗi microservice sẽ có database riêng. Vì luôn quan tâm đến hiệu năng, scalability và ứng dụng vững chắc, giờ là lúc cân nhắc loại database nên dùng trong các microservice.

### Chọn database phù hợp

Để chọn database phù hợp, ta cần phân tích điều được kỳ vọng ở nó, các business capability của nó, và định lý **Consistency, Availability, and Partition** (**CAP**) để làm cơ sở cho quyết định.

Chọn database phù hợp cho mỗi microservice dựa trên định lý CAP đòi hỏi cân bằng consistency, availability và partition tolerance theo nhu cầu và đặc điểm cụ thể của từng service. Hãy phân tích từng microservice: authorization, user và product.

#### User service

User service thường cần strong consistency để bảo đảm dữ liệu hồ sơ người dùng chính xác. High availability cũng được mong muốn để xử lý hiệu quả các truy vấn người dùng. Dù có lưu lượng đọc và ghi vừa phải, consistency vẫn là ưu tiên hàng đầu.

Theo định lý CAP, user microservice ưu tiên **consistency và partition tolerance** (**CP**) làm mục tiêu chính. Relational database là loại database được khuyến nghị cho user microservices, vì cung cấp strong consistency và hỗ trợ tính toàn vẹn transaction, cả hai đều thiết yếu để quản lý hồ sơ người dùng hiệu quả. NewSQL database cũng là lựa chọn khả thi, kết hợp scalability của NoSQL với các tính chất **Atomicity, Consistency, Isolation, and Durability** (**ACID**) của relational database truyền thống.

#### Authentication service

Authentication service cần high availability để bảo đảm người dùng luôn authenticate được. Consistency là thiết yếu, nhưng có thể eventual consistency ở một số khía cạnh, chẳng hạn đăng xuất người dùng. Nó thường có lưu lượng ghi thấp đến vừa và lưu lượng đọc cao. Do đó, theo định lý CAP, ưu tiên của authentication microservice là **availability và partition tolerance** (**AP**).

NoSQL database là loại database được khuyến nghị cho authentication microservices. Các database này cung cấp high availability và partition tolerance, vốn thiết yếu để xử lý authentication và quản lý token một cách đáng tin cậy trên các hệ thống phân tán. In-memory database có thể giúp lưu dữ liệu session và token, cho high availability và latency thấp.

#### Product service

Product microservice cần consistency để bảo đảm thông tin sản phẩm chính xác được hiển thị cho người dùng. Tuy high availability được mong muốn để xử lý lưu lượng có thể cao từ người dùng duyệt sản phẩm, consistency phải được ưu tiên để giữ tính toàn vẹn dữ liệu. Service này thường có lưu lượng đọc vừa đến cao và lưu lượng ghi vừa phải.

Theo định lý CAP, product microservice ưu tiên consistency và partition tolerance (CP) làm nguyên tắc cốt lõi. Relational database là loại database được khuyến nghị cho product microservices, vì cung cấp strong consistency và hỗ trợ các truy vấn phức tạp cần cho thông tin sản phẩm chính xác. Cũng như user service, NewSQL database cũng là lựa chọn khả thi trong bối cảnh này.

*Hình 6.5* trình bày loại database của từng microservice trong hệ thống.

![Hình 6.5: Các microservice và loại database của chúng](images/06-microservices-architecture/fig-05.jpg)

*Hình 6.5: Các microservice và loại database của chúng*

Chọn loại database phù hợp dựa trên định lý CAP và yêu cầu cụ thể của từng microservice giúp bảo đảm hệ thống được tối ưu tốt về hiệu năng, độ tin cậy và scalability. Việc chuyển hệ thống sang microservices, theo một cách nào đó, sẽ buộc ta thay đổi cách làm việc, tức cơ cấu team và cách tiếp cận. Hãy khám phá cách tiếp cận vertical team.

### Cách tiếp cận vertical team trong microservices architecture

Các tổ chức truyền thống thường dùng cơ cấu team theo chiều ngang (horizontal). Cơ cấu này chia trách nhiệm theo tầng kỹ thuật, với các team riêng quản lý frontend, backend và database. *Hình 6.6* minh họa cơ cấu team horizontal này.

![Hình 6.6: Cơ cấu team horizontal](images/06-microservices-architecture/fig-06.jpg)

*Hình 6.6: Cơ cấu team horizontal*

Nhược điểm chính của kiến trúc horizontal là nhiều team phải tham gia lập kế hoạch và hiện thực mỗi tính năng. Điều này có thể dẫn đến tight coupling giữa các team, gây ma sát về lịch trình và deadline. Một số thách thức cụ thể gồm việc lập kế hoạch và phối hợp phức tạp giữa các team, quy trình làm việc gắn chặt, va chạm lịch do tiến độ và ưu tiên khác nhau, ưu tiên không nhất quán và chi phí giao tiếp tăng. Những thách thức này có thể cản trở tiến độ và dẫn đến hiểu lầm, xung đột giữa các thành viên, làm phức tạp cả quy trình.

Tuy nhiên, cơ cấu vertical team trở nên có lợi hơn khi tổ chức áp dụng microservices architecture. Cách tiếp cận này tổ chức các team xoay quanh business capability cụ thể, như quản lý người dùng, thanh toán, đơn hàng và vận chuyển, mỗi team chịu trách nhiệm mọi tầng kỹ thuật trong domain của mình. *Hình 6.7* trình bày cơ cấu vertical team.

![Hình 6.7: Cơ cấu vertical team](images/06-microservices-architecture/fig-07.jpg)

*Hình 6.7: Cơ cấu vertical team*

Lý do chính để áp dụng cơ cấu vertical team trong microservices architecture là gắn các team sát hơn với mục tiêu và kết quả kinh doanh. Mỗi team trở thành đơn vị cross-functional có thể tự phát triển, deploy và bảo trì một service hoàn chỉnh. Sự gắn kết này thúc đẩy tính agile, giao hàng nhanh hơn, và tăng tinh thần làm chủ cùng trách nhiệm.

Vertical team thiết yếu để tăng tính agile và tốc độ. Họ giám sát service của mình từ đầu đến cuối, cho phép ra quyết định và thực hiện thay đổi nhanh hơn, đồng thời giảm dependency và loại bỏ nút thắt. Vertical team tích lũy hiểu biết và chuyên môn sâu khi tập trung vào một business capability cụ thể, dẫn đến phát triển tính năng và đổi mới tốt hơn. Nhờ gắn các team với business capability, nỗ lực kỹ thuật trực tiếp hỗ trợ mục tiêu của tổ chức, tăng tác động chiến lược của hoạt động phát triển. Vertical team chịu trách nhiệm toàn bộ vòng đời service của họ, từ phát triển đến deploy và bảo trì, tạo tinh thần trách nhiệm mạnh mẽ và khuyến khích kết quả chất lượng cao hơn. Khi nhu cầu nghiệp vụ thay đổi, vertical team mang lại khả năng mở rộng và linh hoạt, cho phép tổ chức điều chỉnh thành phần hay số lượng team theo business capability cụ thể mà không làm xáo trộn toàn hệ thống.

Cách tiếp cận vertical team trong microservices architecture mang lại lợi ích đáng kể về tính agile, sự tập trung, sự gắn kết, tinh thần làm chủ và khả năng mở rộng. Tuy nhiên, nó cũng đưa đến các thách thức như trùng lặp nguồn lực, knowledge silo, độ phức tạp tích hợp, tiêu chuẩn không đồng đều và overhead quản lý. Tổ chức phải cân nhắc kỹ các ưu nhược điểm này và triển khai chiến lược giảm thiểu thách thức đồng thời tối đa hóa lợi ích. Nhờ đó, họ có thể tận dụng hiệu quả tiềm năng của microservices architecture để thúc đẩy thành công kinh doanh. Giờ đã có bức tranh về ứng dụng được xây dựng bằng microservices architecture, hãy khám phá thêm một chủ đề trước khi hiện thực authorization service: clean architecture.

### Clean architecture

Cho đến nay, trong các dự án, ta đã dùng N-layer architecture, vốn tuy modular nhưng không phải lúc nào cũng đạt mức phân tách như clean architecture. Điều này có thể làm phức tạp việc kiểm thử, và nó thường bị gắn chặt với framework và công cụ mà nó dùng, khiến việc thay đổi khó hơn.

Với suy nghĩ đó, clean architecture là một hướng dẫn để tạo ra code có khả năng bảo trì cao, tập trung vào nghiệp vụ và độc lập với công nghệ như framework và database.

Clean Architecture kết hợp nhiều nguyên tắc và design pattern, chẳng hạn các nguyên tắc SOLID. Ý tưởng cốt lõi của nó là tổ chức hệ thống thành các layer dựa trên giá trị nghiệp vụ. *Hình 6.8* trình bày các layer của clean architecture.

![Hình 6.8: Các layer của clean architecture](images/06-microservices-architecture/fig-08.jpg)

*Hình 6.8: Các layer của clean architecture*

Layer cao nhất (**Entities**) chứa các quy tắc nghiệp vụ, còn mỗi layer tiếp theo tiến gần hơn đến thiết bị.

Trong cách tiếp cận phân tầng này, các layer bên trong tương ứng với mức trừu tượng cao hơn, gồm business logic và các quy tắc. Ngược lại, các layer bên ngoài xử lý những thao tác cụ thể hơn, như giao diện người dùng và truy cập dữ liệu.

Cấu trúc này cho phép linh hoạt và scale, vì ta có thể định nghĩa bao nhiêu layer tùy nhu cầu nghiệp vụ. Tuy nhiên, tuân thủ dependency rule (quy tắc phụ thuộc) là điều cốt yếu: layer cấp cao không bao giờ được phụ thuộc vào layer cấp thấp. Điều này bảo đảm business logic cốt lõi được cô lập khỏi thay đổi bên ngoài, tăng khả năng thích ứng và bảo trì của hệ thống.

Clean architecture thể hiện các đặc điểm thiết yếu sau:

- **Khả năng kiểm thử**: Các quy tắc nghiệp vụ có thể được kiểm thử chặt chẽ một cách cô lập; nghĩa là ta có thể test quy tắc nghiệp vụ độc lập với công nghệ.
- **Độc lập với các phần tử bên ngoài**: Clean architecture bảo đảm quy tắc nghiệp vụ và logic cốt lõi được tách rời khỏi framework, giao diện người dùng, công nghệ database và mọi component bên ngoài. Điều này cho phép linh hoạt và dễ sửa đổi mà không ảnh hưởng đến chức năng cốt lõi.

Clean architecture nhấn mạnh separation of concerns, bảo đảm các khía cạnh khác nhau của hệ thống được cô lập và độc lập.

Tuy clean architecture mang lại nhiều lợi ích, cần thừa nhận rằng việc áp dụng nó có thể đem đến thách thức. Một trong những phức tạp chính là overhead tăng khi thiết lập các layer khác nhau, đặc biệt ở dự án nhỏ, nơi mức trừu tượng này có vẻ quá mức. Ngoài ra, các team chưa quen cách tiếp cận này thường có đường cong học tập, đòi hỏi hiểu sâu hơn về nguyên tắc thiết kế và kỷ luật trong việc tuân thủ ranh giới kiến trúc. Những yếu tố này ban đầu có thể làm chậm phát triển, nhưng lợi ích dài hạn về khả năng bảo trì và linh hoạt thường lớn hơn khoản đầu tư ban đầu.

> **Dependency rule**
>
> *Hãy nhớ rằng layer cấp cao không bao giờ được phụ thuộc vào layer cấp thấp. Layer entity không được biết đến use case, và use case không được biết đến controller, v.v.*

Hãy tìm hiểu clean architecture bằng cách phân tích và hiện thực authentication service.

### Hiện thực authentication service

Hãy hiện thực authentication service, được phát triển bằng clean architecture. Trước khi đi vào code và trách nhiệm của từng class, *Hình 6.9* minh họa cấu trúc mới của authentication service theo clean architecture.

![Hình 6.9: Cấu trúc của dự án](images/06-microservices-architecture/fig-09.jpg)

*Hình 6.9: Cấu trúc của dự án*

Trong authentication service, các thư mục chính là `internal`, `adapter` và `config`.

#### Khám phá thư mục internal

Thư mục `internal` chịu trách nhiệm về quy tắc nghiệp vụ và đóng gói các layer entity và use case. Ở đây không được phép dùng annotation của framework, thư viện database và tham chiếu đến đối tượng bên ngoài. Bên trong thư mục `internal` có ba thư mục: `entities`, `usecases` và `repositories`.

- `entities`: Entity là các quy tắc nghiệp vụ cốt lõi áp dụng trên toàn doanh nghiệp. Chúng có thể được hiện thực dưới dạng đối tượng có method, hoặc tập hợp cấu trúc dữ liệu và hàm. Entity là `plain old Java objects` (`POJOs`). Framework và thư viện như Lombok hay annotation JPA bị cấm ở đây.
- `usecases`: Use case là các quy tắc nghiệp vụ chủ động quản lý luồng dữ liệu giữa entity và interface bên ngoài, biểu diễn các tương tác giữa người dùng và hệ thống. Chúng định nghĩa phản ứng của hệ thống với đầu vào cụ thể, bảo đảm thao tác được kiểm soát. Là trung gian giữa business logic cốt lõi (entity) và các layer ngoài (như interface và framework), use case bảo đảm quy tắc nghiệp vụ được áp dụng nhất quán và cô lập khỏi chi tiết hiện thực.
- `repositories`: Repository là các interface để truy cập và quản lý entity. Chúng cung cấp method tương tác với data source, cho phép truy xuất một entity hay danh sách entity. Bằng cách trừu tượng hóa logic truy cập dữ liệu, repository bảo đảm API nhất quán và tách business logic khỏi cơ chế lưu trữ dữ liệu.

Có thể có các thư mục khác bên trong `internal`, miễn là chúng không vi phạm clean architecture bằng code chứa component bên ngoài.

#### Khám phá thư mục adapter

Thư mục `adapter` đại diện cho layer interface adapter. Nó chứa các adapter chuyển đổi định dạng dữ liệu giữa use case, entity và hệ thống bên ngoài như database hay giao diện web. Nó có hai thư mục chính: `datasources` và `transportlayers`:

- `datasources`: Data source đóng vai trò adapter cho các hệ thống lưu trữ khác nhau, giao tiếp với SQL database, REST API và Elasticsearch. Chúng hiện thực các interface repository để xử lý truy xuất và lưu trữ dữ liệu, tách business logic khỏi chi tiết lưu trữ.
- `transportlayers`: Transport layer là cơ chế đầu vào kích hoạt use case để thực thi business logic. Đó có thể là RESTful API với controller xử lý request đến, event, cron job, v.v. Cô lập business logic trong use case giúp hệ thống tách rời khỏi mọi transport layer hay hiện thực controller cụ thể.

### Khám phá thư mục config

Thư mục config chứa cấu hình bảo mật, OpenAPI và các thiết lập khác. Trọng tâm chính đối với clean architecture là thư mục `usecases`, gồm class `UsecasesConfiguration` chịu trách nhiệm inject các data source hiện thực repository vào use case theo dependency inversion principle.

Giờ hãy khám phá từng layer của clean architecture và các đối tượng của nó qua luồng sinh token để hiểu clean architecture.

#### Entity layer

Đoạn code sau là class `Authentication` trong layer entities, được thể hiện bằng thư mục `internal.entities`:

```java
public class Authentication {
    private Long id;
    private String username;
    private String password;
   …
```

Đó là một POJO đơn giản không có annotation bên ngoài, như Lombok.

#### Use case layer

Đoạn code sau trình bày class `GenerateTokenUseCase` trong layer use case, nằm trong package `internal.usecases`:

```java
package com.packtpub.authenticationservices.internal.usecase;
public class GenerateTokenUseCase {
 private final AuthenticationManagerRepository
                       authenticationManagerRepository;
 private final UserRepository userRepository;
 private final TokenRepository tokenRepository;
 public GenerateTokenUseCase(
      AuthenticationManagerRepository
           authenticationManagerRepository,
      UserRepository userRepository,
       TokenRepository tokenRepository) {
```

Các interface `AuthenticationManagerRepository`, `UserRepository` và `TokenRepository` là các repository được các class data source hiện thực. Repository tách quy tắc nghiệp vụ bên trong khỏi các đối tượng bên ngoài.

Class `GenerateTokenUseCase` chỉ có một method: `execute`. Mỗi class một method có ưu điểm như tập trung vào một trách nhiệm, đơn giản và tái sử dụng được, và nhược điểm như số class tăng nhanh.

Đoạn code sau trình bày method `execute` của class `GenerateTokenUseCase`:

```java
public Optional<String> execute(String username, String
                                password) {
…
  if (authentication.isPresent()) {
      authentication.get().setRoles(
          userRepository.getRolesByUsername(username));
```

Thủ tục `userRepository.getRolesByUsername(username)` thực hiện một lời gọi đến user service để lấy role của người dùng. Trong ngữ cảnh internal, nó không biết đó là RESTful API hay database; điều đó không quan trọng với quy tắc nghiệp vụ. Nó chỉ cần biết sẽ lấy được role của người dùng để sinh token.

#### Luồng không vi phạm dependency rule

Xét tình huống một use case cần tương tác với data source, như JPA repository hay RESTful API. Ta phải tránh gọi trực tiếp đến data source để tuân thủ dependency rule, theo đó không vòng trong nào (ở đây là use case layer) được biết về vòng ngoài (interface adapter). Thay vào đó, ta dùng một interface (`repositories`) trong vòng trong. Các data source nằm ở vòng ngoài hiện thực interface `repositories`. Cách tiếp cận này bảo đảm mọi dependency hướng vào trong, giữ sự độc lập của các layer bên trong. Ta dùng dynamic polymorphism để đảo ngược dependency, cho phép giữ dependency rule bất kể hướng của luồng điều khiển.

Đoạn code sau trình bày class `UseCaseConfiguration` nằm trong package `config.usecases`. Nó có một bean inject các data source `UserRestApi`, `AuthenticationManager` và `TokenJwt` vào class `GenerateTokenUseCase`:

```java
package com.packtpub.authenticationservices.config.usecases;
@Configuration
public class UseCaseConfiguration {
  @Bean
  public GenerateTokenUseCase generateTokenUseCase
            (UserRestApi userRestApiGateway,
             AuthenticationManager authenticationManager,
             TokenJwt tokenJwt) {
```

Đoạn code sau trình bày `UserRestApi`, data source hiện thực interface `UserRepository`:

```java
@Service
public class UserRestApi implements UserRepository {
```

Nhờ nguyên tắc **dependency inversion**, nó không vi phạm dependency rule. Giờ hãy khám phá các interface adapter.

#### Interface adapter

Phần mềm ở layer này gồm các adapter chuyển đổi dữ liệu giữa định dạng ưa dùng cho use case, entity và định dạng cần cho hệ thống bên ngoài như database, web service hay message queue. Nó cũng quản lý việc chuyển dữ liệu từ định dạng mà entity và use case dùng sang định dạng mà persistence framework yêu cầu, chẳng hạn database. Nó xử lý mọi tương tác dữ liệu bên ngoài, giữ logic ứng dụng cốt lõi tách khỏi dependency bên ngoài.

Đoạn code sau trình bày class `AuthenticationController`. Nó khởi đầu luồng bằng cách gọi `generateTokenUseCase.execute`:

```java
public class AuthenticationController {
  private final GenerateTokenUseCase generateTokenUseCase;
  @PostMapping
  public ResponseEntity<AuthenticationResponse>
        createAuthenticationToken(@RequestBody
        AuthenticationRequest authenticationRequest) throws
        Exception {
        final Optional<String> token =
               generateTokenUseCase.execute
               (authenticationRequest.getUsername(),
                authenticationRequest.getPassword());
```

Các adapter chịu trách nhiệm cô lập framework và thư viện khỏi ứng dụng nghiệp vụ cốt lõi, chẳng hạn những thứ chuyển đổi request và response từ API, hay dùng **object-relational mapping** (**ORM**) để ánh xạ entity từ và đến database.

#### Layer Frameworks and Drivers

Ta không viết code ở đây; layer này chứa chi tiết về lưu trữ dữ liệu, như database driver và các thông tin kỹ thuật khác. Nó ở tầng ngoài cùng và phải phụ thuộc vào các layer bên trong, không phải ngược lại.

Giờ đã tìm hiểu về clean architecture và hiện thực authorization service bằng clean architecture, hãy đi sâu vào giao tiếp giữa các microservice.

## Giao tiếp đồng bộ

Microservices giao tiếp theo nhiều cách, mỗi cách phục vụ nhu cầu khác nhau tùy kiến trúc và yêu cầu của hệ thống. Ở đây, ta sẽ khám phá giao tiếp đồng bộ, một khía cạnh nền tảng của microservices architecture, trong đó các service tương tác trực tiếp và mong đợi phản hồi ngay. Nó mang tính request-response, phù hợp với tình huống cần phản hồi tức thì và trao đổi dữ liệu **thời gian thực**.

Giao tiếp đồng bộ thường dẫn đến coupling chặt hơn giữa các service. Mỗi service cần biết endpoint của service nó giao tiếp, tạo ra dependency trực tiếp.

Một lợi thế then chốt của giao tiếp đồng bộ là khả năng phản hồi ngay. Điều này thiết yếu với những thao tác cần xác nhận hoặc truy xuất dữ liệu thời gian thực.

RESTful API và GraphQL là ví dụ điển hình về giao tiếp đồng bộ trong microservices. GraphQL cho phép client yêu cầu dữ liệu cụ thể, phù hợp khi lập trình viên frontend cần truy xuất dữ liệu linh hoạt hơn.

### Lợi ích của giao tiếp đồng bộ

Lợi ích chính của giao tiếp đồng bộ là sự đơn giản, tương tác thời gian thực và quy trình dễ dự đoán giữa các microservice:

- **Đơn giản**: Giao tiếp đồng bộ rất dễ hiện thực và dễ hiểu, đặc biệt với lập trình viên thành thạo tương tác client-server trên web
- **Tương tác thời gian thực**: Phản hồi tức thì khiến giao tiếp đồng bộ lý tưởng cho use case cần tương tác thời gian thực, như authentication người dùng
- **Quy trình dễ dự đoán**: Mô hình request-response cho quy trình dễ dự đoán, giúp xử lý lỗi và quản lý dependency giữa các service dễ hơn.

### Thách thức của giao tiếp đồng bộ

Thách thức chính của giao tiếp đồng bộ là latency, scalability và fault tolerance:

- **Latency**: Network latency có thể ảnh hưởng đáng kể đến hiệu năng, đặc biệt trong môi trường tải cao hoặc khi service phân tán ở các vị trí địa lý khác nhau.
- **Scalability**: Giao tiếp đồng bộ có thể thành nút thắt khi số service và tương tác tăng. Mỗi request chiếm giữ tài nguyên đến khi nhận được phản hồi, có thể khiến tiêu thụ tài nguyên cao hơn.
- **Fault tolerance**: Nếu một service lỗi hoặc không khả dụng, nó có thể làm gián đoạn cả chuỗi request, dẫn đến cascading failure (lỗi lan truyền). Điều này đòi hỏi cơ chế xử lý lỗi và fallback vững chắc.

Giao tiếp đồng bộ cho phép tương tác thời gian thực nhưng kèm các thách thức như latency và scalability. Khi microservices architecture tiến hóa, điều cốt yếu là cân bằng lợi ích của nó với nhu cầu về hệ thống hiệu quả và resilient.

### Coupling giữa các microservice

Coupling mô tả mức độ phụ thuộc lẫn nhau giữa các microservice. Trong giao tiếp microservices, các loại coupling khác nhau có thể tác động đáng kể đến tính linh hoạt, khả năng bảo trì và scalability của hệ thống. Dưới đây là các loại coupling chính:

- **Temporal coupling**: Temporal coupling xảy ra khi microservices phụ thuộc vào sự sẵn sàng và thời điểm của service khác. Nó thường nảy sinh trong giao tiếp đồng bộ nhưng cũng có thể xảy ra ở hệ thống bất đồng bộ nếu thời điểm là yếu tố then chốt. Nếu service A phải chờ phản hồi từ service B mới tiếp tục được, chúng bị temporal coupling. Dependency này có thể gây cascading failure hoặc độ trễ. Distributed transaction đòi hỏi nhiều service hoàn thành thao tác một cách phối hợp, dẫn đến temporal coupling.
- **Coupling do dùng chung database**: Khi nhiều microservice trực tiếp truy cập và thao tác cùng một schema, chúng bị gắn chặt. Thay đổi cấu trúc database có thể buộc mọi service phụ thuộc phải thay đổi theo.
- **Deployment coupling**: Xảy ra khi microservices phải được deploy hoặc scale cùng nhau do phụ thuộc lẫn nhau. Các service được deploy cùng vì tích hợp chặt, khiến khó deploy hay scale độc lập.

Là một tư vấn viên, tôi đã gặp cả ba loại coupling, và nếu không xử lý ngay từ đầu dự án thì về sau rất khó xử lý. Vì dự án đã lên production, liên quan đến nhiều team, và refactoring không đơn giản vì ta cần phối hợp mọi mảnh ghép. Như vài người bạn hay nói, là vừa lái xe vừa thay lốp. Giờ hãy tìm hiểu cách giảm coupling giữa các microservice.

### Giảm coupling trong microservices

Để đạt được microservices architecture loosely coupled, hãy cân nhắc các chiến lược sau:

- **Áp dụng domain-driven design**: Áp dụng DDD là điều cốt yếu, vì nó gắn microservices với bounded context để giảm thiểu phụ thuộc lẫn nhau và thúc đẩy tính tự chủ.
- **Định nghĩa contract rõ ràng**: Định nghĩa contract rõ ràng với đặc tả API chuẩn và versioning là thiết yếu để giảm tác động của thay đổi và duy trì nhất quán giữa các service. Ví dụ, xét API của một user service. Versioning có thể được hiện thực bằng cách đưa số phiên bản vào API endpoint, như `/api/v1/users` cho phiên bản 1 và `/api/v2/users` cho phiên bản 2. Contract được định nghĩa rõ có thể chỉ định định dạng request và response, gồm trường bắt buộc, kiểu dữ liệu và các mã lỗi có thể có. Nếu phiên bản 2 thêm trường mới vào dữ liệu người dùng, phiên bản cũ vẫn có thể được duy trì để bảo đảm backward compatibility.
- **Dùng giao tiếp bất đồng bộ**: Giao tiếp bất đồng bộ rất hiệu quả trong việc tách rời các service về mặt thời gian. Message queue, như RabbitMQ hay Apache Kafka, có thể đệm và chuyển tiếp message giữa các service, bảo đảm mỗi service hoạt động độc lập và xử lý message theo nhịp riêng.
- **Hiện thực service discovery**: Dùng service registry để khám phá service một cách động, tránh dependency hard-code. Service discovery dùng registry tập trung để theo dõi và định vị service một cách động, tránh dependency hard-code. Điều này giảm coupling bằng cách cho phép service kết nối dựa trên thông tin registry theo thời gian thực, mang lại linh hoạt, scalability và fault tolerance vì service có thể được cập nhật hay scale mà không làm gián đoạn consumer. Chi tiết được bàn ở ***Chương 7***, *Microservices Patterns with Spring Cloud*.
- **Bảo đảm độc lập dữ liệu**: Service nên được thiết kế để sở hữu dữ liệu của mình, ngăn service khác truy cập trực tiếp. Data replication có thể chia sẻ dữ liệu cần thiết giữa các service mà không gắn chặt chúng.

Loại giao tiếp microservices còn lại là giao tiếp bất đồng bộ, mà ta sẽ bàn và đi sâu ở ***Chương 8***, *Event-Driven Architecture*. Giờ hãy hiện thực giao tiếp đồng bộ giữa các microservice bằng RestClient.

### Dùng RestClient cho giao tiếp đồng bộ

Khi hiện thực lời gọi bằng giao tiếp đồng bộ, ta có một số lựa chọn, như RestTemplate, Spring Cloud OpenFeign và RestClient. Vào thời điểm viết sách, team Spring Framework khuyên trên trang của họ nên dùng RestClient vì nó cung cấp API hiện đại hơn cho truy cập HTTP đồng bộ.

RestClient được khởi tạo qua một trong các static method create, hoặc ta có thể dùng `builder()` để lấy builder cung cấp thêm tùy chọn cấu hình. Khi đã tạo hoặc build, RestClient là thread-safe và nhiều thread có thể dùng đồng thời. Đoạn code sau trình bày cách tạo một instance `RestClient`:

```java
RestClient restClient = RestClient.create();
```

Sau khi tạo instance, ta dùng nó để thực hiện lời gọi. Đoạn code sau gọi user service để lấy role của người dùng:

```java
RoleResponse result = restClient
  .get()
  .uri(userServiceUrl + "/v1/users/{username}/roles",
                                                  username)
  .retrieve()
  .body(RoleResponse.class);
```

Method `get` thiết lập một request và chỉ định URL qua method `uri`. `{username}` cho biết dữ liệu của tham số `username` sẽ thay vào đó. Method `retrieve` lấy response, và body chuyển response thành class `RoleResponse`.

Thực hiện post bằng RestClient rất đơn giản; đoạn code sau trình bày điều đó:

```java
ResponseEntity<Void> response = restClient.post()
  .uri("/v1/users")
  .contentType(APPLICATION_JSON)
  .body(user)
  .retrieve()
  .toBodilessEntity();
```

Method `post` thiết lập một request, và `contentType` đặt header content-type là application/JSON. Sau đó, đối tượng `user` được truyền làm tham số `body`, và `toBodilessEntity` chuyển response thành response entity không có body.

Xử lý exception với RestClient cũng đơn giản, như trong đoạn code sau:

```java
Boolean result = restClient.get()
    .uri(authenticationServiceUrl +
           "/v1/api/auth/validate?token={token}", token)
    .retrieve()
    .onStatus(HttpStatusCode::is5xxServerError, (request,
           response) -> {
               throw new MyCustomException(
                  response.getStatusCode().toString(),
                  response.getStatusText());
    })
    .body(Boolean.class);
```

Dùng `onStatus`, ta có thể định nghĩa exception riêng, `MyCustomException`, theo `HttpStatusCode`.

RestClient cung cấp nhiều tính năng nâng cao và hiện đại, là lựa chọn mạnh cho giao tiếp đồng bộ. Nó cung cấp một lớp trừu tượng trên các thư viện HTTP, cho phép chuyển đổi trơn tru đối tượng Java thành HTTP request và tạo đối tượng Java từ HTTP response. Team Spring Framework khuyến nghị nó hơn các lựa chọn khác. Lần tới khi bạn cần thư viện giao tiếp đồng bộ, RestClient là lựa chọn đúng. Giờ hãy khám phá một chủ đề quan trọng khác khi làm việc với microservices architecture: monitoring.

## Giám sát và quản lý microservices

Việc chuyển sang microservices architecture mang đến thách thức mới, khiến monitoring trở nên thiết yếu cho độ tin cậy, hiệu năng và bảo mật của hệ thống. Monitoring giúp phát hiện vấn đề, tối ưu hiệu năng, hỗ trợ debug, tăng cường bảo mật, scale tài nguyên hiệu quả, cải tiến quy trình phát triển và thu được insight kinh doanh. Đầu tư vào giải pháp monitoring vững chắc là không thể thiếu để đạt vận hành xuất sắc và bàn giao phần mềm chất lượng cao trong môi trường microservices. Thuận lợi cho ta là có Spring Boot Actuator hỗ trợ giám sát và quản lý microservices.

### Spring Boot Actuator là gì?

Spring Boot Actuator là phần không thể tách rời của Spring Boot framework. Nó cung cấp công cụ để giám sát và quản lý ứng dụng. Các endpoint tích hợp sẵn cho biết tình trạng sức khỏe, performance metric và dữ liệu môi trường của ứng dụng. Tùy nhu cầu giám sát và quản lý, các endpoint này có thể được truy cập qua HTTP, JMX hoặc giao thức tùy chỉnh.

### Thêm Spring Boot Actuator vào microservices

Để thêm Spring Boot Actuator vào dự án, ta phải thêm dependency sau:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```

Vì dự án được bảo mật bằng Spring Security, ta cũng phải cho phép truy cập các actuator endpoint trong class `SecurityConfiguration`:

```java
.authorizeHttpRequests(authorize -> authorize
    .requestMatchers("/api/auth", "/swagger-ui/**",
    "/v3/apidocs/**", "/actuator/**").permitAll()
```

Thêm `"/actuator/**"` sẽ bật mọi endpoint của Spring Boot Actuator. *Hình 6.10* cho thấy endpoint health của Spring Boot Actuator được thực thi.

![Hình 6.10: Health endpoint của Spring Boot Actuator](images/06-microservices-architecture/fig-10.jpg)

*Hình 6.10: Health endpoint của Spring Boot Actuator*

Sau khi gọi endpoint **/actuator/health**, trạng thái ứng dụng được trả về; nó đang up. Spring Boot Actuator cung cấp nhiều endpoint tích hợp sẵn để giám sát và quản lý ứng dụng. Dưới đây là các endpoint chính và công dụng của chúng:

- **/actuator/health**: Cung cấp thông tin sức khỏe của ứng dụng. Thường cho biết ứng dụng có đang up không, và có thể gồm thêm các health indicator như trạng thái database nếu được cấu hình.
- **/actuator/info**: Hiển thị thông tin tùy ý về ứng dụng. Có thể cấu hình để gồm tên ứng dụng, mô tả, phiên bản và nhiều hơn.
- **/actuator/metrics**: Cung cấp metric về trạng thái hiện tại của ứng dụng, gồm mức dùng bộ nhớ, garbage collection và các metric hiệu năng khác.
- **/actuator/loggers**: Cho phép xem và cấu hình mức logging của ứng dụng lúc runtime.
- **/actuator/threaddump**: Cung cấp thread dump của JVM, giúp chẩn đoán các vấn đề liên quan đến thread.
- **/actuator/httptrace**: Endpoint này hiển thị thông tin trace của HTTP request. Nó giúp debug và giám sát lưu lượng HTTP.
- **/actuator/env**: Hiển thị các property từ Spring Environment, gồm system property, biến môi trường và configuration property.
- **/actuator/beans**: Lệnh này liệt kê mọi Spring bean trong application context, kèm dependency của chúng.
- **/actuator/mappings**: Cung cấp cái nhìn chi tiết về mọi đường dẫn `@RequestMapping`.
- **/actuator/auditevents**: Hiển thị audit event như các sự kiện authentication và authorization.
- **/actuator/scheduledtasks**: Hiển thị các scheduled task trong ứng dụng.
- **/actuator/caches**: Cung cấp thông tin về các cache hiện có và trạng thái của chúng.
- **/actuator/configprops**: Hiển thị danh sách mọi `@ConfigurationProperties`.

Tôi khuyên bạn thử nghịch các endpoint này để tìm hiểu từng cái và cách chúng hữu ích cho ứng dụng của bạn.

Trong file `application.properties`, bạn có thể cấu hình endpoint nào được expose bằng property `management.endpoints.web.exposure.include`. Đoạn code sau bật `health` và `metrics`:

```properties
management.endpoints.web.exposure.include = health,metrics
```

Bạn có thể expose mọi endpoint bằng ký tự `*` thay cho tên endpoint.

### Bảo mật các endpoint của Spring Boot Actuator

Về bảo mật, không nên để mọi endpoint của Spring Boot Actuator mở cho tất cả. Như trong đoạn code sau, hãy sửa class `SecurityConfiguration` để chỉ người dùng có role `ADMIN` mới truy cập được các endpoint:

```java
.authorizeHttpRequests(authorize -> authorize
   .requestMatchers("/api/auth", "/swagger-ui/**",
                      "/v3/api-docs/**").permitAll()
   .requestMatchers("/actuator/**").hasRole("ADMIN")
   .anyRequest().authenticated())
```

Một `requestMatchers` mới được thêm cho đường dẫn `"/actuator/**"`. Chỉ thị `.hasRole("ADMIN")` bảo đảm chỉ người có role `ADMIN` mới truy cập được các endpoint của Spring Boot Actuator.

Spring Boot Actuator là component giá trị, cung cấp các công cụ thiết yếu để bảo trì, giám sát và quản lý ứng dụng Spring Boot hiệu quả. Giờ hãy chuyển sang một chủ đề quan trọng khác: đưa microservices vào container.

## Đưa microservices vào container

Containerization là đổi mới then chốt trong hành trình chuyển mình của phát triển phần mềm đương đại. Hãy khám phá các bước thực hành và hiểu biết chiến lược cần để container hóa microservices hiệu quả.

### Giới thiệu về container

Container, đặc biệt là container do Docker quản lý, mang lại nhiều lợi thế trong microservices architecture. Chúng cung cấp môi trường cô lập cho mỗi microservice, bảo đảm hành vi nhất quán qua các giai đoạn phát triển và deployment. Sự cô lập này tăng cường bảo mật và giúp scale từng service dễ dàng.

Để container hóa microservices, bạn cần cài Docker trên máy phát triển. Nếu chưa cài, hãy làm theo hướng dẫn trên trang web chính thức của Docker.

### Container hóa authentication microservice

Để container hóa authentication microservice, ta phải tạo một Dockerfile trong dự án. Đoạn code sau là nội dung Dockerfile:

```dockerfile
FROM openjdk:21-jdk-slim
COPY target/authorization-service.jar authorization-service.jar
ENTRYPOINT ["java", "-jar", "authorization-service.jar"]
```

Để chạy authentication-service, thực hiện các bước sau:

1. Trong thư mục gốc của dự án, ta có thể build dự án bằng lệnh sau:

```bash
docker build -t auth-service:latest .
```

2. Chạy container:

```bash
docker run -d -p 8080:8080 auth-service:latest
```

Với các service khác, làm tương tự nhưng đổi số port. Dù các bước này đơn giản, chúng tẻ nhạt và tốn công. Tin tốt là ta có thể thiết lập và chạy đồng thời bằng Docker Compose, nhưng trước tiên hãy tìm hiểu multi-stage build là gì.

### Multi-stage build

Multi-stage build là tính năng của Docker cho phép dùng nhiều câu lệnh `FROM` trong Dockerfile, mỗi câu đại diện cho một giai đoạn của quá trình build. Tính năng này tiện để tạo Docker image gọn nhẹ, sẵn sàng cho production bằng cách tách môi trường build và runtime. Dưới đây là các lợi ích chính của multi-stage build:

- **Giảm kích thước image**: Với multi-stage build, bạn có thể đưa mọi công cụ build và dependency cần thiết vào giai đoạn build nhưng loại chúng khỏi image cuối. Kết quả là Docker image nhỏ hơn, hiệu quả hơn.
- **Tăng cường bảo mật**: Image nhỏ hơn, ít công cụ và dependency hơn sẽ thu hẹp attack surface, tăng bảo mật.
- **Tối ưu layer caching**: Multi-stage build giúp tối ưu Docker layer caching, làm quá trình build nhanh và hiệu quả hơn nhờ dùng lại các layer không đổi.

Đoạn code sau trình bày một Dockerfile dùng multi-stage build:

```dockerfile
# Stage 1: Build Stage
FROM maven:3.9.7-eclipse-temurin-21-alpine AS builder
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package
## Stage 2: Runtime Stage
FROM openjdk:21-jdk-slim
WORKDIR /app
COPY --from=builder /app/target/authentication-services*.jar ./authentication-services.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "authentication-services.jar"]
```

Trong Dockerfile multi-stage này, ta bắt đầu với giai đoạn build. Dòng `FROM maven:3.9.7-eclipse-temurin-21-alpine AS builder` chỉ định base image của giai đoạn này là image Maven với Java 21. Giai đoạn này sẽ compile và sinh file jar của ứng dụng thông qua Maven.

Bước tiếp theo là giai đoạn runtime. Nó bắt đầu bằng `FROM openjdk:21-jdk-slim`, chỉ định base image nhỏ hơn chỉ chứa JDK runtime, giúp nhẹ hơn. Lệnh `COPY --from=builder` sao chép file JAR đã build từ giai đoạn builder vào thư mục làm việc hiện tại của container runtime. Cách tiếp cận này bảo đảm Docker image cuối là tối thiểu, chỉ chứa những gì cần để chạy ứng dụng.

Cách tiếp cận này cải thiện hiệu quả và bảo mật, khiến image cuối phù hợp hơn cho deployment production.

### Quản lý ứng dụng nhiều container

Docker Compose đơn giản hóa việc quản lý ứng dụng nhiều container bằng một file `docker-compose.yml` duy nhất. Nó tự động tạo network để tăng bảo mật và giảm overhead cấu hình. Công cụ này hữu ích cho phát triển, kiểm thử, pipeline CI/CD và microservices architecture, đặc biệt cho việc phát triển ứng dụng phân tán trên máy cục bộ. Đây là ví dụ một file `docker-compose.yml`:

```yaml
version: "3.8"
services:
  authentication-services:
    build: ../authentication-services
    ports:
      - "8080:8080"
    environment:
      DATABASE_URL: PATH_TO_DATABASE
      USER_SERVICE_URL: http://user-services:8081
    depends_on:
      - postgresql
  user-services:
   …
  product-services:
   …
  postgresql:
   …
```

Bản đầy đủ của file `docker-compose` có trong repository mã nguồn. Phần `services` định nghĩa các service của chúng ta, như microservices, database và các nền tảng event streaming như Kafka.

`authentication-services`, `user-services` và `product-services` là các microservice của chúng ta, còn `postgresql` là database cho các microservice.

`build` là đường dẫn tương đối đến Dockerfile của dự án, còn `ports` chỉ định port của service và host; trong trường hợp này cả hai đều là `8080`.

`DATABASE_URL` và `USER_SERVICE_URL` là biến môi trường. Biến đầu xác định URL database, biến sau định nghĩa URL kết nối đến user service tại `http://user-services:8081`.

Thiết lập Docker Compose này bảo đảm các service đã định nghĩa được build, cấu hình và liên kết đúng, cho phép giao tiếp trơn tru và quản lý thứ tự khởi động đáng tin cậy.

Giờ hãy chạy và kiểm thử dự án microservices. Giả sử bạn đã clone nó từ GitHub, hãy vào thư mục `ch6/docker`, mở terminal và chạy lệnh này:

```bash
docker-compose up -d
```

Các container database và service sẽ được tạo và chạy. *Hình 6.12* trình bày ảnh chụp màn hình các container được tạo thành công.

![Hình 6.11: Các container đã được tạo](images/06-microservices-architecture/fig-11.jpg)

*Hình 6.11: Các container đã được tạo*

Để xác nhận mọi thứ đã chạy, hãy chạy lệnh này:

```bash
docker ps
```

Kết quả sẽ là ba service và database đang chạy.

Chỉ thị sau trong `docker-compose.yml` cung cấp cho ta một database hoàn chỉnh, mọi bảng được tạo và có dữ liệu:

```yaml
- ./postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
```

Giờ mọi thứ đã chạy, đến lúc kiểm thử các service để xem tất cả có hoạt động không.

### Gọi các service

Hãy gọi authentication microservice đang chạy ở port `8080` để sinh token. Kết quả lời gọi được trình bày trong *Hình 6.13*.

![Hình 6.12: Sinh token qua authentication microservice](images/06-microservices-architecture/fig-12.jpg)

*Hình 6.12: Sinh token qua authentication microservice*

Giờ hãy kiểm tra token hợp lệ hay không. *Hình 6.14* cho thấy token hợp lệ.

![Hình 6.13: Xác thực token](images/06-microservices-architecture/fig-13.jpg)

*Hình 6.13: Xác thực token*

Hãy dùng token để gọi danh sách sản phẩm. *Hình 6.15* minh họa lời gọi thành công.

![Hình 6.14: Gọi product microservice với token hợp lệ](images/06-microservices-architecture/fig-14.jpg)

*Hình 6.14: Gọi product microservice với token hợp lệ*

Docker tăng cường việc phát triển và deploy microservices nhờ cung cấp sự cô lập, scalability và hiệu quả. Nó cho phép deploy nhanh và chuyển tiếp trơn tru giữa môi trường phát triển, kiểm thử và production. Làm theo các bước đã nêu, bạn có thể container hóa microservices hiệu quả, tận dụng trọn vẹn tiềm năng của Docker cho một kiến trúc vững chắc.

## Tóm tắt

Chương này đã khám phá sâu microservices architecture, các đặc điểm cốt lõi như autonomy và specialization, cùng lợi ích và nhược điểm của nó. Chương cũng trình bày việc chuyển ứng dụng client-server trước đó sang microservices architecture bằng các nguyên tắc domain-driven design: xác định bounded context, refactor database và chọn database phù hợp dựa trên định lý CAP. Ngoài ra, việc hiện thực một microservice đã nêu bật tầm quan trọng của clean architecture trong việc duy trì separation of concerns và bảo đảm linh hoạt, kiểm thử được.

Chương cũng đề cập giao tiếp đồng bộ bằng RestClient, minh họa cách hiện thực giao tiếp giữa các service hiệu quả. Chương cũng nhấn mạnh ý nghĩa của việc giám sát và quản lý microservices bằng Spring Boot Actuator, mang lại hiểu biết về monitoring, health check và chẩn đoán.

Cuối cùng, chương trình bày chi tiết quy trình container hóa microservices bằng Docker và Docker Compose, minh họa cách containerization nâng cao hiệu quả phát triển và deployment.

Chương đã trang bị cho bạn kiến thức toàn diện về microservices architecture, gồm chiến lược thực tế để chuyển sang microservices, best practice để thiết kế và hiện thực microservices, công cụ giám sát và quản lý microservices hiệu quả, và hiểu biết về lợi ích của containerization. Những thông tin này vô giá để tạo ra ứng dụng dựa trên microservices vững chắc, scale được và bảo trì được.

Ở ***Chương 7***, *Microservices Patterns with Spring Cloud*, chúng ta sẽ khám phá các microservices pattern thiết yếu được Spring Cloud hỗ trợ, như microservices resilient với Resilience4j, quản lý cấu hình tập trung với Spring Cloud Config, service discovery với Eureka, các chiến lược load balancing hiệu quả với Spring Cloud LoadBalancer, và quản lý, bảo mật microservices với Spring Cloud Gateway.

## Câu hỏi

1. Các nguyên tắc cốt lõi của microservices architecture là gì, và vì sao chúng quan trọng?
2. Domain-driven design hỗ trợ việc chuyển từ monolithic architecture sang microservices như thế nào?
3. Clean architecture mang lại lợi ích gì cho việc phát triển microservices?
4. Spring Actuator đóng vai trò gì trong việc quản lý microservices?
5. Lợi ích và thách thức của việc dùng giao tiếp đồng bộ trong microservices là gì?
6. Lợi ích của việc dùng Docker và Docker Compose cho microservices là gì?
