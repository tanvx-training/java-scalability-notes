# Chương 5. Client-Server Architecture

Chương này bàn về client-server architecture (kiến trúc client-server) trong phát triển phần mềm, gồm định nghĩa, các component chính, ưu điểm và nhược điểm. Nó nêu bật các nguyên tắc thiết kế cho ứng dụng theo mô hình này và các giao thức giao tiếp phổ biến, gồm các nguyên tắc **Representational State Transfer** (**REST**) và best practice để phát triển RESTful API.

Chương này cũng đề cập cách hiện thực một ứng dụng client-server bằng Spring framework, tập trung vào token-based authentication với **JSON Web Token** (**JWT**). Nó bao gồm tài liệu hóa API bằng OpenAPI và kiểm thử code coverage bằng thư viện JaCoCo. Những kỹ năng thực tế này thiết yếu để xây dựng các giải pháp phần mềm hiện đại vững chắc và an toàn.

Chương này sẽ đề cập chủ đề sau:

- Giới thiệu client-server architecture
- Khám phá các loại client-server architecture
- Các giao thức giao tiếp client-server
- Hiện thực một ứng dụng client-server
- Kiểm thử code coverage

Đến cuối chương, bạn sẽ hiểu client-server architecture, các component và giao thức giao tiếp của nó. Bạn sẽ học cách hiện thực các ứng dụng an toàn và nắm được best practice cho việc tài liệu hóa API và kiểm thử code coverage, bảo đảm ứng dụng của mình đáng tin cậy và bảo trì được.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch5**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Giới thiệu client-server architecture

Hãy đi sâu hơn vào định nghĩa client-server architecture và tìm hiểu các component chính, ưu điểm, nhược điểm, cũng như cách tiếp cận việc thiết kế ứng dụng theo kiến trúc này. Hãy bắt đầu với việc nó là gì.

### Client-server architecture là gì?

Client-server architecture là xương sống của điện toán phân tán hiện đại. Nó phân chia công việc một cách tinh tế giữa hai thực thể riêng biệt: **client** và **server**. Client (các ứng dụng hướng người dùng trên máy tính cá nhân, điện thoại thông minh hay trình duyệt web) khởi tạo request và tương tác với hệ thống. Trong khi đó, server (thường là những máy mạnh) gánh phần việc nặng. Chúng quản lý database, lưu trữ và phục vụ file, và chạy các ứng dụng phức tạp. Sự phân công này giúp client giữ được sự nhẹ nhàng và phản hồi nhanh, còn server tập trung vào quản lý dữ liệu và tính toán chuyên sâu. Cái hay của kiến trúc này là kết nối nhiều client đến một server duy nhất, trên mạng cục bộ hoặc qua không gian rộng lớn của internet. Việc truy cập tài nguyên tập trung như vậy bảo đảm quản lý dữ liệu hiệu quả và đơn giản hóa cập nhật phần mềm, vì thay đổi được deploy trên server và tự động tác động đến mọi client đang kết nối. *Hình 5.1* trình bày một client-server architecture điển hình.

![Hình 5.1: Client-server architecture](images/05-client-server-architecture/fig-01.jpg)

*Hình 5.1: Client-server architecture*

Hình này trình bày các component thiết yếu của client-server architecture: client, server và mạng kết nối chúng. Để hiểu thêm, bạn có thể xem phần sau:

- **Client**: Client đóng vai trò giao diện người dùng, gửi request và trình bày response của server ở dạng dễ tiếp cận. Client có độ phức tạp khác nhau, gồm thick client và thin client:
  - **Thick client**: Trong client-server architecture, thick client (hay fat client) thực hiện phần lớn việc xử lý độc lập với server. Thick client thực thi business logic, quản lý dữ liệu cục bộ và có thể hoạt động ở chế độ ngắt kết nối. Ví dụ gồm các ứng dụng desktop và các phần mềm cài đặt truyền thống như Salesforce Classic, một ứng dụng desktop.
  - **Thin client**: Trong client-server architecture, thin client phụ thuộc nhiều vào server để xử lý và lưu trữ dữ liệu. Server thực hiện phần lớn tác vụ xử lý, còn client làm giao diện cho đầu vào và đầu ra. Dữ liệu chủ yếu lưu trên server, chỉ lưu tối thiểu ở client. Thin client cần kết nối mạng liên tục đến server. Ví dụ về thin client là trình duyệt web truy cập các ứng dụng như Salesforce Sales Cloud, Zoho CRM và HubSpot CRM. Nhiều thiết bị **Internet of Things** (**IoT**) cũng hoạt động như thin client, thu thập dữ liệu và gửi đến server tập trung để xử lý.

Việc chọn thiết lập thick client hay thin client trong client-server architecture phụ thuộc vào nhiều yếu tố, gồm yêu cầu của ứng dụng, độ tin cậy của mạng, cân nhắc bảo mật, và nhu cầu di động cùng truy cập từ xa:

- **Server**: Server xử lý request của client và thực hiện các tác vụ xử lý, lưu trữ và quản lý dữ liệu. Nó được thiết kế vững chắc và scale được, quản lý tài nguyên hiệu quả để phục vụ nhiều client đồng thời.
- **Network**: Mạng là môi trường giúp client và server giao tiếp. Nó có thể là **local area network** (**LAN**), **wide area network** (**WAN**) hoặc internet. Mạng bảo đảm request và response được truyền giữa client và server một cách hiệu quả và an toàn. Nó có thể gồm các thành phần phần cứng như router, switch, cùng các giao thức giao tiếp chi phối tương tác giữa client và server.

Client-server architecture là xương sống của điện toán phân tán hiện đại và đáng được chú ý đặc biệt. Vì vậy, hãy khám phá thêm và thiết kế kiến trúc cho một ứng dụng client-server.

### Thiết kế kiến trúc của một ứng dụng client-server

Client-server architecture tách presentation layer khỏi ứng dụng lõi, tạo ra các ứng dụng client riêng biệt. Các client này có thể là trang web HTML, ứng dụng di động, phần mềm desktop, hay bất kỳ giao diện nào khác giao tiếp với server qua mạng. Do đó, ứng dụng phía server sẽ chứa business logic và các data access service trong mô hình thin client, hoặc chỉ chứa data access service trong mô hình fat client. *Hình 5.2* minh họa thiết kế kiến trúc của một ứng dụng client-server.

![Hình 5.2: Thiết kế kiến trúc của ứng dụng client-server](images/05-client-server-architecture/fig-02.jpg)

*Hình 5.2: Thiết kế kiến trúc của ứng dụng client-server*

Trong client-server architecture, quy trình diễn ra theo một trình tự có cấu trúc:

1. Client gửi request đến server.
2. Server chuyển request đến business logic layer, tầng này xử lý request bằng các quy tắc và logic nghiệp vụ cần thiết.
3. Nếu cần, nó giao tiếp với data access layer để truy xuất hoặc sửa thông tin trong database.
4. Database thực thi thao tác và trả kết quả về data access layer, tầng này gửi dữ liệu ngược lại cho business logic layer.
5. Business logic layer chuẩn bị response, server gửi nó về cho client.
6. Client trình bày thông tin cho người dùng qua giao diện.

Sau khi đã giải thích quy trình của client-server architecture, hãy xem xét các lợi ích của nó.

#### Lợi ích của client-server architecture

Client-server architecture là khung điện toán được áp dụng rộng rãi, mang lại nhiều lợi ích, phù hợp với nhiều ứng dụng và môi trường. Hãy khám phá một số lợi ích quan trọng:

- **Quản lý tập trung**: Một lợi ích đáng kể của client-server architecture là quản lý tập trung. Trong mô hình này, tài nguyên, dữ liệu và service được tập trung trên server, đơn giản hóa việc quản trị và bảo trì. Quản trị viên hệ thống có thể cập nhật, vá bảo mật và sao lưu ở phía server, giảm nhu cầu quản lý từng thiết bị client. Sự tập trung này cũng giúp kiểm soát tốt hơn bảo mật và tính toàn vẹn dữ liệu, vì thông tin nhạy cảm được lưu và quản lý ở một nơi duy nhất, cho phép hiện thực hiệu quả các biện pháp bảo mật và kiểm soát truy cập vững chắc.
- **Tính nhất quán và toàn vẹn dữ liệu**: Trong client-server architecture, một database server tập trung thường quản lý mọi giao dịch dữ liệu. Sự tập trung này bảo đảm mọi thao tác dữ liệu được kiểm soát và quản lý nhất quán, giữ gìn tính toàn vẹn dữ liệu.
- **Scalability**: Scalability là một ưu điểm quan trọng khác của client-server architecture. Server có thể được nâng cấp phần cứng mạnh hơn hoặc thêm vào cluster có load balancing để xử lý tải tăng. Sự linh hoạt này cho phép hệ thống lớn lên theo nhu cầu người dùng, bảo đảm hiệu năng vẫn tối ưu ngay cả khi số client hay lượng dữ liệu tăng.
- **Tối ưu hiệu năng**: Về hiệu năng, client-server architecture cho phép cấu hình phần cứng và phần mềm chuyên dụng ở phía server để xử lý tác vụ nặng và khối lượng dữ liệu lớn. Khả năng này giúp server xử lý request nhanh và hiệu quả, trả về phản hồi nhanh và đáng tin cậy cho client. Sự phân công, trong đó client lo giao diện người dùng còn server quản lý xử lý dữ liệu, bảo đảm tác vụ được thực hiện bởi component phù hợp nhất của hệ thống.
- **Chia sẻ tài nguyên**: Việc chia sẻ tài nguyên được quản lý hiệu quả trong mô hình client-server. Nhiều client có thể truy cập tài nguyên dùng chung trên server, như file, ứng dụng và database. Thiết lập này giảm sự dư thừa, vì tài nguyên không cần nhân bản trên nhiều thiết bị, giảm chi phí tổng thể. Nó cũng bảo đảm mọi client truy cập được thông tin và service mới nhất, vì server thực hiện cập nhật và thay đổi một cách tập trung.
- **Độ tin cậy**: Mô hình client-server cũng tăng độ tin cậy và uptime. Server có thể được cấu hình với cơ chế redundancy và failover để bảo đảm vận hành liên tục ngay cả khi phần cứng hỏng. Việc bảo trì và giám sát định kỳ có thể thực hiện mà không ảnh hưởng đáng kể đến client, vì server có thể được đưa ngoại tuyến để sửa chữa hay nâng cấp trong khi server dự phòng tiếp quản.

Tóm lại, client-server architecture cung cấp quản lý tập trung, bảo đảm tính nhất quán và toàn vẹn dữ liệu, scalability, chia sẻ tài nguyên và hiệu năng tốt hơn. Nó phù hợp nhất với các ứng dụng cần kiểm soát tập trung và truy cập dữ liệu an toàn, nhất quán. Dù có những lợi ích này, client-server architecture cũng có nhược điểm, mà chúng ta sẽ bàn tiếp theo.

#### Nhược điểm của client-server architecture

Tuy rất có lợi trong nhiều bối cảnh, client-server architecture có những nhược điểm khiến nó kém phù hợp với một số ứng dụng. Nhận ra các hạn chế này là điều thiết yếu để đưa ra quyết định kiến trúc có cơ sở và tránh cạm bẫy.

- **Single point of failure**: Một nhược điểm lớn của client-server architecture là nguy cơ single point of failure. Vì server là trung tâm của tài nguyên và service, toàn hệ thống có thể trở nên không truy cập được với mọi client nếu server sập. Sự phụ thuộc vào availability của server đòi hỏi cơ chế failover và redundancy vững chắc, vốn có thể phức tạp và tốn kém khi hiện thực và bảo trì. Trong môi trường mà high availability là yếu tố sống còn, rủi ro server ngừng hoạt động có thể là thách thức đáng kể.
- **Performance bottleneck**: Server có thể trở thành nút thắt hiệu năng nếu quá nhiều client truy cập cùng lúc, dẫn đến thời gian phản hồi chậm và hiệu năng giảm.
- **Scalability hạn chế**: Tuy server có thể được scale để phục vụ nhiều client hơn, khả năng này có giới hạn vật lý và thực tiễn. Khi số client tăng, server có thể trở thành nút thắt, khiến hiệu năng suy giảm. Load balancing và horizontal scaling có thể giảm thiểu, nhưng các giải pháp này làm tăng độ phức tạp và chi phí. Mô hình client-server có thể không phải lựa chọn tốt cho các ứng dụng có tải biến động mạnh hoặc khó đoán, như nền tảng mạng xã hội hay dịch vụ streaming quy mô lớn.
- **Latency**: Latency là một mối lo khác trong client-server architecture. Khoảng cách vật lý giữa client và server có thể sinh latency, ảnh hưởng đến hiệu năng ứng dụng. Ngay cả độ trễ nhỏ cũng có thể không chấp nhận được trong các ứng dụng thời gian thực như nền tảng giao dịch tài chính hay game trực tuyến. Để bảo đảm kết nối latency thấp có thể cần server phân tán và giải pháp edge computing, làm tăng thêm độ phức tạp và chi phí.
- **Lỗ hổng bảo mật**: Server tập trung là mục tiêu hấp dẫn của tấn công mạng. Nếu server bị xâm nhập, dữ liệu nhạy cảm có thể bị lộ và dịch vụ bị gián đoạn với mọi client.
- **Bảo trì**: Bảo trì và cập nhật có thể trở nên rườm rà trong thiết lập client-server. Quản lý tập trung đơn giản hóa một số khía cạnh, nhưng cũng đồng nghĩa mọi lần bảo trì hay ngừng server đều ảnh hưởng đến tất cả client. Thời gian ngừng theo kế hoạch phải được lên lịch cẩn thận để giảm thiểu gián đoạn, điều này có thể khó trong môi trường toàn cầu nơi client hoạt động ở các múi giờ khác nhau.

Đánh giá cẩn thận các ưu và nhược điểm này, ta có thể kết luận client-server architecture có phải là phù hợp nhất với ứng dụng của mình hay không. Để bổ sung thêm kiến thức cho việc đánh giá, chúng ta sẽ khám phá và so sánh ba loại client-architecture khác.

## Khám phá các loại client-server architecture

Có nhiều loại client-server architecture được thiết kế để đáp ứng các yêu cầu và ràng buộc khác nhau. Chúng ta sẽ bàn các loại chính, gồm kiến trúc two-tier, three-tier và n-tier. Tuy không hẳn là một client-server architecture, n-tier mở rộng khái niệm three-tier bằng cách thêm nhiều tier hơn. Mỗi loại khác nhau về độ phức tạp, scalability, hiệu năng, bảo mật, khả năng bảo trì, khả năng tái sử dụng và trường hợp sử dụng.

> **Lưu ý**
>
> *Cần hiểu rõ sự khác biệt giữa tier và layer. Layer biểu thị sự phân tách logic của các component, còn tier tách vật lý một layer ra các máy chạy khác nhau.*

### Two-tier architecture

Two-tier architecture là mô hình client-server trong đó client tương tác trực tiếp với server để yêu cầu dịch vụ và truy xuất dữ liệu. *Hình 5.3* trình bày một two-tier architecture.

![Hình 5.3: Two-tier architecture](images/05-client-server-architecture/fig-03.jpg)

*Hình 5.3: Two-tier architecture*

Two-tier architecture thường gồm các tier sau:

- **Client tier**: Còn gọi là application tier, chứa giao diện người dùng hoặc ứng dụng client nơi người dùng tương tác với ứng dụng. Nó có thể là web application, ứng dụng di động hoặc ứng dụng desktop. Client tier xử lý đầu vào, đầu ra của người dùng và giao tiếp trực tiếp với data tier.
- **Data tier**: Data tier, hay database tier, là tầng lưu trữ dữ liệu, thường gồm một **database management system** (**DBMS**) như MySQL. Nó quản lý việc lưu trữ, truy xuất và quản lý dữ liệu. Client tier tương tác trực tiếp với tier này để thực hiện các thao tác database.

Các layer client và server có thể được điều chỉnh để tạo thiết lập fat client hoặc thin client. Trong kiến trúc fat client, client tier chịu trách nhiệm giao diện người dùng và business logic, còn data tier chủ yếu lo lưu trữ dữ liệu. Ngược lại, trong kiến trúc thin client, client tier chỉ tập trung vào giao diện người dùng, còn server tier quản lý business logic và lưu trữ dữ liệu.

### Three-tier architecture

Three-tier architecture là mô hình client-server nâng cao, đưa thêm một layer giữa client và server. Tầng giữa này, hay application server, quản lý business logic của ứng dụng, cho phép tổ chức, scale và bảo trì tốt hơn. *Hình 5.4* trình bày three-tier architecture.

![Hình 5.4: Three-tier architecture](images/05-client-server-architecture/fig-04.jpg)

*Hình 5.4: Three-tier architecture*

Three-tier architecture thường gồm các tier sau:

- **Client tier (presentation layer)**: Tier này trình bày thông tin cho người dùng và thu thập đầu vào của họ. Nó có thể là ứng dụng desktop, trình duyệt web hoặc ứng dụng di động. Client tier tương tác với application server để yêu cầu dịch vụ và hiển thị dữ liệu.
- **Application tier (business/logic layer)**: Tier giữa này xử lý chức năng cốt lõi của ứng dụng, xử lý request của client, tính toán và đưa ra quyết định logic. Application server đóng vai trò trung gian, nhận request từ client tier, xử lý, rồi tương tác với database tier để truy xuất hoặc cập nhật dữ liệu.
- **Data tier (data layer)**: Tier này chịu trách nhiệm lưu trữ, truy xuất và quản lý dữ liệu bằng DBMS.

Three-tier architecture thường được dùng trong web application, ứng dụng doanh nghiệp và các hệ thống quy mô lớn khác nơi scalability và khả năng bảo trì là yếu tố then chốt.

### N-tier architecture

N-tier architecture, còn gọi là multi-tier architecture, mở rộng khái niệm three-tier bằng cách thêm nhiều tier hơn. Mỗi tier có một trách nhiệm cụ thể, có thể phân tán trên nhiều server. Ngoài client tier, application tier và data tier đã thấy trong three-tier architecture, nó có thể gồm thêm các server như sau:

- **Web services tier**: Quản lý việc tích hợp dịch vụ bên ngoài, như API hoặc dịch vụ bên thứ ba.
- **Security tier**: Hiện thực các giao thức bảo mật và kiểm soát truy cập để bảo vệ ứng dụng và dữ liệu.
- **Caching tier**: Cải thiện hiệu năng bằng cách lưu tạm dữ liệu được truy cập thường xuyên.

N-tier architecture là giải pháp linh hoạt và vững chắc, chia ứng dụng thành nhiều layer, mỗi layer chịu trách nhiệm một chức năng cụ thể. Cách tiếp cận này tăng scalability, khả năng bảo trì và bảo mật, phù hợp với các ứng dụng phức tạp, quy mô lớn, dù độ phức tạp và chi phí cao hơn.

### So sánh two-tier, three-tier và n-tier architecture

Giờ đã biết về two-tier, three-tier và N-tier architecture, hãy so sánh chúng theo scalability, hiệu năng, khả năng bảo trì, khả năng tái sử dụng và bảo mật:

- **Scalability**: Two-tier architecture bị hạn chế, phù hợp với ứng dụng cỡ nhỏ đến trung bình. Trong khi đó, three-tier architecture scale tốt hơn vì tier giữa có thể xử lý business logic, giảm tải cho client và database. N-tier architecture có scalability cao, vì mỗi tier có thể được scale độc lập theo tải và yêu cầu cụ thể.
- **Hiệu năng**: Two-tier architecture thường cho hiệu năng nhanh hơn với ứng dụng quy mô nhỏ nhờ ít tier hơn và truy cập dữ liệu trực tiếp. Three-tier architecture cho hiệu năng cân bằng nhờ phân tách mối quan tâm và cho phép tối ưu tier giữa, có thể cải thiện hiệu năng tổng thể. N-tier architecture có thể tối ưu hiệu năng ở từng tier, nhưng việc thêm tier cũng có thể sinh latency.
- **Khả năng bảo trì**: Ban đầu, two-tier architecture rất dễ bảo trì. Tuy nhiên, khi ứng dụng lớn lên, sự dễ dàng giảm đi và kiến trúc có thể trở thành vật cản. Three-tier architecture, với separation of concerns, làm tốt hơn, giúp cập nhật và quản lý nhẹ nhàng hơn, ngay cả khi ứng dụng mở rộng. Với sự phân tách trách nhiệm rõ ràng, N-tier architecture có khả năng bảo trì cao, bảo đảm cập nhật và thay đổi đơn giản, bất kể kích thước ứng dụng.
- **Khả năng tái sử dụng**: Trong two-tier architecture, khả năng tái sử dụng hạn chế vì business logic thường nhúng trong client. Three-tier architecture cải thiện điều này bằng cách đóng gói business logic ở tier giữa, cho phép nhiều client dùng lại. N-tier architecture cho mức tái sử dụng cao nhất, vì service và component ở mỗi layer có thể được dùng lại ở các phần khác của ứng dụng hoặc cả ứng dụng khác.
- **Bảo mật**: Bảo mật trong two-tier architecture là điều thiết yếu, vì việc client truy cập trực tiếp database có thể gây rủi ro đáng kể. Trong three-tier architecture, bảo mật được cải thiện vì tier giữa có thể thực thi chính sách bảo mật và hạn chế truy cập trực tiếp database. N-tier architecture cho mức bảo mật cao nhất, với nhiều layer hiện thực các biện pháp bảo mật vững chắc, gồm authentication, authorization và mã hóa dữ liệu.

Việc chọn two-tier, three-tier hay N-tier architecture tùy thuộc yêu cầu cụ thể của ứng dụng. Two-tier architecture phù hợp nhất với ứng dụng nhỏ, độ phức tạp thấp và nhu cầu scale hạn chế. Three-tier architecture phù hợp với ứng dụng cỡ trung cần cân bằng hiệu năng, khả năng bảo trì và scalability. N-tier architecture phù hợp nhất với ứng dụng phức tạp, quy mô lớn đòi hỏi scalability, khả năng bảo trì, tái sử dụng và bảo mật cao. Giờ hãy đến với các giao thức giao tiếp client-server.

## Các giao thức giao tiếp client-server

Các giao thức giao tiếp client-server cho phép trao đổi dữ liệu hiệu quả và an toàn giữa client và server. Các giao thức này đặt ra quy tắc và quy ước giao tiếp, bảo đảm request và response được truyền đáng tin cậy và chính xác. Nhận biết và áp dụng giao thức phù hợp đòi hỏi hiểu yêu cầu của ứng dụng, gồm nhu cầu về hiệu năng, bảo mật và toàn vẹn dữ liệu. Dưới đây là một số giao thức phổ biến:

- **Hypertext Transfer Protocol** (**HTTP**): Đây là giao thức cấp cao, chủ yếu dùng để truyền tài liệu hypertext trên World Wide Web. Nó hoạt động theo mô hình request-response; client bắt đầu bằng việc gửi request đến server, và server trả về tài nguyên được yêu cầu hoặc thông báo lỗi. HTTP là stateless, nghĩa là mỗi request được xử lý độc lập và không giữ thông tin từ các tương tác trước. Phiên bản an toàn của nó là **Hypertext Transfer Protocol Secure** (**HTTPS**), dùng **Secure Sockets Layer** (**SSL**) và **Transport Layer Security** (**TLS**) để mã hóa dữ liệu truyền giữa client và server, bảo đảm tính bí mật và toàn vẹn.
- **WebSocket**: Đây là giao thức chuyên dụng cho các kênh giao tiếp full-duplex trên một kết nối **Transmission Control Protocol** (**TCP**) duy nhất. Nó cho phép giao tiếp full-duplex, duy trì kết nối lâu dài để tương tác thời gian thực. Giao thức này giảm overhead của HTTP header, hiệu quả hơn khi trao đổi dữ liệu thường xuyên. Ngoài ra, hầu hết trình duyệt web và server hiện đại đều hỗ trợ nó. WebSocket đặc biệt hữu ích cho web application cần trao đổi dữ liệu thời gian thực.
- **Advanced Message Queuing Protocol** (**AMQP**): Giao thức này cho phép các ứng dụng giao tiếp thông qua message broker. Ứng dụng gửi và nhận message qua message broker như RabbitMQ và Apache ActiveMQ. AMQP hỗ trợ giao tiếp đáng tin cậy, bất đồng bộ và tách rời giữa các hệ thống phân tán. Nó bảo đảm message được giao an toàn và kịp thời, ngay cả khi mạng gặp sự cố.
- **Simple Object Access Protocol** (**SOAP**): Đây là giao thức trao đổi thông tin giữa các ứng dụng trong môi trường phân tán. Nó dùng **Extensible Markup Language** (**XML**) để định dạng message và dựa vào HTTP để truyền. SOAP bảo đảm khả năng tương tác giữa các hệ thống và nền tảng khác nhau. SOAP message là tài liệu XML gồm bốn phần: envelope, header, body và fault. Dù mang lại tính độc lập nền tảng, khả năng mở rộng, độ tin cậy và bảo mật, SOAP message có thể phức tạp và lớn, ảnh hưởng đến hiệu năng. SOAP thường gặp trong các hệ thống legacy nhưng đang dần được thay bằng RESTful API. RESTful API đơn giản hơn, nhẹ, dễ phát triển và sử dụng, và phù hợp hơn với web application hiện đại và thiết bị di động.

Các giao thức này bảo đảm giao tiếp đáng tin cậy, an toàn và hiệu quả giữa client và server, làm nền cho vô số ứng dụng và dịch vụ internet. Dù còn nhiều giao thức giao tiếp khác, chúng ta tập trung vào những giao thức phổ biến nhất khi phát triển ứng dụng. Giờ hãy khám phá một phương thức chuẩn khác để giao tiếp qua mạng giữa client và server: REST.

### REST

REST là architectural style để thiết kế ứng dụng giao tiếp qua mạng. Nó dựa trên giao thức giao tiếp stateless, client-server và cacheable, thường là HTTP. REST là một tập hướng dẫn và nguyên tắc chứ không phải một tiêu chuẩn hay giao thức chính thức. Trong *Architectural Styles and the Design of Network-based Software Architectures*, luận án tiến sĩ của Roy Fielding, REST cùng các nguyên tắc của nó được giới thiệu và định nghĩa như sau:

- **Statelessness**: Request từ client đến server phải chứa đầy đủ thông tin server cần để xử lý và hoàn thành request. Server không được lưu bất kỳ state nào của client session.
- **Client-server architecture**: Cả client và server phải có khả năng tiến hóa độc lập. Server cung cấp tài nguyên, client truy cập và thao tác các tài nguyên đó.
- **Cacheability**: Response phải được đánh dấu ngầm định hoặc tường minh là cacheable hay non-cacheable để ngăn client dùng lại dữ liệu cũ hoặc không phù hợp.
- **Layered system**: Client thường không thể biết nó đang kết nối trực tiếp đến server cuối hay thông qua trung gian.
- **Uniform interface**: REST dựa vào giao diện đồng nhất giữa các component để đơn giản hóa và tách rời kiến trúc, cho phép từng phần tiến hóa độc lập. Giao diện này thường dựa trên HTTP.

REST là một tập nguyên tắc kiến trúc, nên hãy tìm hiểu nó được hiện thực thế nào.

### RESTful API

RESTful chỉ các web service hiện thực các nguyên tắc REST. Nếu một web service tuân thủ nguyên tắc REST, nó thường được gọi là RESTful. Dưới đây là các đặc điểm chính của RESTful web service:

- **Resource và URI**: Tài nguyên được định danh bằng **uniform resource identifier** (**URI**). Ví dụ, trong URI như https://my-app-services/products/123, products xác định một tài nguyên product, và `123` là định danh của tài nguyên.
- **HTTP method**: RESTful service dùng các HTTP method chuẩn như `GET`, `POST`, `PUT`, `DELETE` và `PATCH` để thực hiện thao tác biểu diễn trên tài nguyên:
  - `GET`: Truy xuất một tài nguyên
  - `POST`: Tạo tài nguyên mới
  - `PUT`: Cập nhật tài nguyên đã có
  - `DELETE`: Xóa một tài nguyên
  - `PATCH`: Cập nhật một phần tài nguyên đã có
- **Representation**: Tài nguyên có thể được biểu diễn ở nhiều định dạng, như JSON, XML, text hoặc HTML. Client tương tác với các representation này chứ không phải bản thân tài nguyên.
- **Giao tiếp stateless**: Theo nguyên tắc REST, mỗi tương tác client-server phải stateless, nghĩa là server không lưu ngữ cảnh của client giữa các request.
- **Status code**: RESTful API dùng HTTP status code chuẩn để thông báo kết quả của một API request. Ví dụ, status `200 (OK)` cho biết request thành công, `404 (Not Found)` cho biết không tìm thấy tài nguyên, và `500 (Internal Server Error)` cho biết lỗi phía server.

Đó là các đặc điểm của RESTful. Giờ hãy xem các best practice để thiết kế một RESTful API.

### Thiết kế RESTful API

Thiết kế RESTful API gồm một số best practice; hãy xem những điều chính:

- **Dùng URI có ý nghĩa**: URI nên dễ đọc, thể hiện được định danh của tài nguyên và ở dạng số nhiều. Ví dụ, `/api/products/123` tốt hơn `/api/getProduct?id=123`.
- **Versioning**: Đưa phiên bản vào URI để duy trì backward compatibility khi API tiến hóa, ví dụ `/api/v1/products`.
- **Statelessness**: Bảo đảm mỗi request từ client đến server chứa đầy đủ thông tin cần để hiểu và xử lý request. Tránh session phía server.
- **Dùng HTTP method đúng cách**: Tuân theo cách dùng chuẩn của HTTP method. Ví dụ, dùng `GET` để đọc dữ liệu, `POST` để tạo, `PUT` để cập nhật, `DELETE` để xóa, và `PATCH` để cập nhật một phần dữ liệu.
- **Cung cấp response hữu ích**: Luôn trả về response hữu ích và giàu thông tin. Kèm status code và thông báo lỗi phù hợp để client hiểu kết quả request.
- **Bảo mật API**: Hiện thực cơ chế authentication và authorization để bảo vệ API khỏi truy cập trái phép. Mã hóa dữ liệu khi truyền giữa client và server bằng HTTPS.

Tóm lại, REST là một khái niệm hay kiến trúc, còn RESTful chỉ các web service tuân thủ nguyên tắc của nó. **Richardson Maturity Model** là cách phân loại và đánh giá RESTful API dựa trên mức độ tuân thủ nguyên tắc REST. Nó được Leonard Richardson, một người dẫn dắt tư tưởng trong lĩnh vực API, giới thiệu, cung cấp cách tiếp cận có cấu trúc để đánh giá độ trưởng thành và chất lượng của một RESTful API. Tôi khuyên bạn tra cứu trên internet và tìm hiểu nó. Giờ hãy tiến hành hiện thực ứng dụng client-server của chúng ta.

## Hiện thực một ứng dụng client-server

Giờ là lúc viết code. Khi học điều mới, đây luôn là phần được mong đợi nhất của cuốn sách. Ta muốn thấy những gì đã học được áp dụng ra sao, hoạt động thế nào trong code, và dùng nó để cung cấp giải pháp thế nào. Vậy hãy xem tình hình hiện tại của case study: hãy hình dung bạn đang ngồi ở một bàn tròn lớn với các stakeholder. Họ sẽ trình bày cho bạn và team của bạn kết quả của dự án đã đưa ra thị trường. Ngoài đời thực, vào lúc này, đôi khi ta thấy bồn chồn và nóng lòng nghe họ nói.

### Case study đấu giá trực tuyến

Các stakeholder bắt đầu phần trình bày. Công ty giả định *WX-Auction* hài lòng với thành công của ứng dụng đấu giá trực tuyến. Đó là thành công vang dội; số người dùng đăng ký và số giao dịch thực hiện trên ứng dụng vượt kỳ vọng của công ty. Các stakeholder muốn tăng những con số này; họ tin rằng số người dùng sẽ tăng gấp đôi nếu có phiên bản ứng dụng di động vì ai cũng có điện thoại. Họ cảnh báo rằng ngân sách là rào cản và time to market để ra mắt ứng dụng di động là yếu tố sống còn.

#### Định nghĩa và sứ mệnh của hệ thống

Team kỹ thuật đang bàn về sứ mệnh: tạo phiên bản ứng dụng di động cho hệ thống đấu giá trực tuyến. Chúng ta đối mặt với hai ràng buộc đáng kể: ngân sách hạn hẹp và tiến độ gấp.

Sau nhiều thảo luận, team kết luận rằng phát triển một web application và ứng dụng di động mới sẽ hiệu quả hơn refactor web application hiện tại để chạy trên thiết bị di động. Refactor giao diện người dùng nhiều khả năng sẽ cho trải nghiệm người dùng kém. Team đồng ý tận dụng monolithic application hiện có nhiều nhất có thể, cung cấp giao diện web và ứng dụng di động để truy cập business logic đã được thiết lập. Client-server architecture được xem là phù hợp với ràng buộc ngân sách. Tuy nhiên, tạo các ứng dụng di động riêng cho Android và iOS cùng một web application sẽ tốn thêm thời gian và công sức.

Vì vậy, team quyết định phát triển web application bằng **React** và ứng dụng di động bằng **React Native**. Cách tiếp cận này cho phép một quy trình phát triển duy nhất hoạt động trơn tru trên mọi thiết bị, tối ưu thời gian và nguồn lực.

Client-server architecture cũng sẽ scale tốt hơn monolithic application nếu cần, vì số người dùng được kỳ vọng tăng.

> **Lưu ý**
>
> *Trình bày code phía client và giải thích React, React Native nằm ngoài phạm vi cuốn sách. Tuy nhiên, mã nguồn và hướng dẫn chạy được cung cấp trong GitHub repository. Để tìm hiểu thêm về React, hãy truy cập trang web chính thức:* [**https://react.dev**](https://react.dev/)*.*

Tiếp theo, hãy bắt đầu hiện thực ứng dụng server.

### Hiện thực server

Monolithic application trước đó được phát triển tốt bằng MVC và N-tier architecture, nên sẽ dễ refactor thành ứng dụng client-server. *Hình 5.5* trình bày kiến trúc mới của ứng dụng.

![Hình 5.5: Kiến trúc hệ thống](images/05-client-server-architecture/fig-05.jpg)

*Hình 5.5: Kiến trúc hệ thống*

Hãy tạo ứng dụng mới theo client-server architecture và mô hình three-tier. Giao tiếp sẽ dùng RESTful web service.

#### Loại bỏ các artifact Thymeleaf

Vì sẽ bỏ phần presentation khỏi phía server, ta phải loại bỏ các artifact và thư viện Thymeleaf khỏi dự án. Ta xóa thư mục *templates* và *static* cùng nội dung, rồi gỡ các thư viện Thymeleaf sau: `spring-boot-starter-thymeleaf`, `thymeleaf-layout-dialect` và `thymeleaf-extras-springsecurity6`.

#### Refactor các controller

Khi chuyển dự án sang client-server architecture, ta phải thay `@Controller` bằng annotation `@RestController` trong các controller. Annotation `@RestController` là phiên bản chuyên biệt của `@Controller` dùng để tạo RESTful web service. Nó được dùng khi các method của controller cần trả về dữ liệu như JSON và XML thay vì view. Về xử lý response, nó kết hợp `@Controller` và `@ResponseBody`. Nghĩa là giá trị trả về của method trong `@RestController` được ghi thẳng vào HTTP response body dưới dạng JSON hoặc XML, không cần `@ResponseBody` trên từng method.

Đoạn code sau là class `ProductController` đã dùng trước đó, nhưng giờ thay annotation `@Controller` bằng `@RestController`:

```java
@RestController
@RequestMapping("products")
public class ProductController{
```

Method `listProducts` đã được cập nhật. Ta bỏ đối tượng `Model` trước đây dùng để truyền dữ liệu sang view. Giờ ta dùng đối tượng `ResponseEntity` để đóng gói danh sách sản phẩm, giúp RESTful web service dựa trên Spring rõ ràng và dễ thích ứng hơn. Nó cho phép bạn định nghĩa HTTP status code tùy ý, thêm header tùy ý và quản lý response body, linh hoạt trong xử lý lỗi và duy trì response nhất quán, chuẩn hóa. Method trả về `HttpStatus.OK`, tức status code `200`, khi có sản phẩm. Nếu không có sản phẩm nào để trả về, `HttpStatus.NOT_FOUND` (status code `404`) được trả về. Đoạn code sau trình bày method `listProducts`:

```java
@GetMapping
public ResponseEntity<List<Product>> listProducts() {
  Optional<List<Product>> products = productService.getAllProducts();
  return products.isPresent() ? new
        ResponseEntity<>(products.get(), HttpStatus.OK) :
        new ResponseEntity<>(HttpStatus.NOT_FOUND);
```

Vì ta đã tạo dự án monolithic với MVC và N-tier architecture được thiết kế tốt, ta không cần refactor tầng business và data. Giờ hãy bảo mật REST API bằng token-based authentication.

### Bảo mật API bằng token-based authentication

Trong dự án monolithic trước, ta dùng basic authentication, một phương pháp đơn giản của giao thức HTTP. Tuy nhiên, nó bảo mật hạn chế vì thông tin đăng nhập không được mã hóa và phải gửi theo mọi request. Token-based authentication phù hợp hơn với dự án client-server architecture mới. Luồng chi tiết của token-based authentication được minh họa trong *Hình 5.6*.

![Hình 5.6: Luồng của token-based authentication](images/05-client-server-architecture/fig-06.jpg)

*Hình 5.6: Luồng của token-based authentication*

Hãy đi vào chi tiết các bước:

1. Client gọi authorization server qua một endpoint, chẳng hạn `/api/auth`, truyền thông tin đăng nhập cho authorization server.
2. Khi được authorize, server cấp access token cho ứng dụng client.
3. Ứng dụng client gọi các tài nguyên được bảo vệ bằng cách thêm cặp key-value `Authorization: Bearer <access token>` vào header.
4. Resource server xác thực token; nếu hợp lệ, nó cấp quyền truy cập tài nguyên được yêu cầu.

Chúng ta sẽ dùng JWT, một chuẩn mở (*RFC 7519*), để hiện thực token-based authentication. Một JWT gồm ba phần: header, payload và signature. Nó nhỏ gọn và an toàn khi đặt trong URL. *Hình 5.7* trình bày ví dụ một JWT sinh ra trong ứng dụng được giải mã bằng trang web **https://jwt.io/**.

![Hình 5.7: JWT](images/05-client-server-architecture/fig-07.jpg)

*Hình 5.7: JWT*

JWT do authorization server sinh ra nằm ở khung bên trái. Còn phía bên phải chứa khung **HEADER** với loại token (JWT) và thuật toán ký, chẳng hạn HS256. Khung **PAYLOAD** chứa các claim, là những khẳng định về người dùng, như user ID, role và thời điểm hết hạn. Khung **VERIFY SIGNATURE** dùng để xác minh tính toàn vẹn của token và bảo đảm nó không bị sửa đổi. Giờ hãy viết code sinh token.

#### Hiện thực JWT

Phải thêm dependency sau vào dự án để tạo và xác thực JWT:

```xml
<dependency>
  <groupId>io.jsonwebtoken</groupId>
  <artifactId>jjwt</artifactId>
  <version>0.12.5</version>
</dependency>
```

File `application.properties` chứa `security.jwt.secret-key`, dùng để tính **hash-based message authentication code** (**HMAC**) và có thể sinh bằng công cụ trực tuyến tại **https://appdevtools.com/hmac-generator**. Nó cũng chứa `spring.security.jwt.expiration`, chỉ thời gian hết hạn của token tính bằng mili giây:

```properties
security.jwt.secret-key= replace_with_jwt_secret_generated
security.jwt.expiration-time=86400000
```

Đoạn code sau là class `JwtService` xử lý mọi việc liên quan đến token, như tạo và xác thực:

```java
@Service
public class JwtService {
  @Value("${security.jwt.secret-key}")
  private String secretKey;
  public String generateToken(UserDetails userDetails) {
    Map<String, Object> claims = new HashMap<>();
    List<String> roles = new ArrayList<>();
    userDetails.getAuthorities().forEach(n ->
        roles.add(n.getAuthority()));
    claims.put("roles", roles);
    return createToken(claims, userDetails.getUsername());
  }
  private String createToken(Map<String, Object> claims,
      String subject) {
    return Jwts.builder()
        .setClaims(claims).setSubject(subject)
        .setIssuedAt(new Date(System.currentTimeMillis()))
        .setExpiration(new Date(System.currentTimeMillis() +
            jwtExpiration))
        .signWith(SignatureAlgorithm.HS256,
            secretKey).compact();
```

Thuộc tính `secretKey` được gán giá trị `security.jwt.secret-key` đã định nghĩa trong file `application.properties`.

Trong method `generateToken`, một map claims được khởi tạo để lưu các claim của JWT, chẳng hạn các role trích từ đối tượng `userDetails`. Khi map claims đã được điền, method `createToken` dùng nó cùng username để sinh JWT.

Trong method `createToken`, tham số là một map các claim và một subject (ở đây là username). `Jwt.builder()` được dùng để cấu hình claim, subject, ngày phát hành và ngày hết hạn của token. Method này ký token bằng thuật toán HS256 và secret key. Cuối cùng, `createToken` trả về JWT dạng compact.

Đoạn code sau là class `JwtAuthenticationFilter`:

```java
public class JwtAuthenticationFilter extends OncePerRequestFilter {
```

`JwtAuthenticationFilter` là filter chịu trách nhiệm lấy JWT từ header `Authorization` và authenticate nó cho mọi request đến. Nếu token không hợp lệ, request bị từ chối. Còn nếu token được coi là hợp lệ, quy trình gồm trích username từ token, tìm người dùng tương ứng trong database, và đặt thông tin người dùng vào authentication context. Nhờ đó thông tin người dùng truy cập được ở các layer khác nhau của ứng dụng.

Tiếp theo, đoạn code sau là class `SecurityConfiguration`, cấu hình các thiết lập bảo mật:

```java
@Configuration
public class SecurityConfiguration {
  @Bean
  public SecurityFilterChain securityFilterChain
      (HttpSecurity http) throws Exception{
    http
      .csrf(csrf -> csrf.disable())
      .cors(cors -> corsFilter())
      .authorizeHttpRequests(authorize -> authorize
          .requestMatchers("/api/auth").permitAll()
          .anyRequest().authenticated())
      .sessionManagement(session -> session
          .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
      .authenticationProvider(authenticationProvider())
      .addFilterBefore(jwtAuthenticationFilter,
          UsernamePasswordAuthenticationFilter.class);
    return http.build();
```

Bảo vệ CSRF được tắt bằng cách gọi `csrf().disable()` vì ứng dụng stateless không cần nó. Thiết lập cấu hình CORS cho cross-origin resource sharing được thực hiện bằng cách gọi `cors().addFilter(corsFilter)`.

Đoạn code `authorize.requestMatchers("/api/auth").permitAll()` cấp quyền cho mọi người dùng, không cần authentication, đối với request đến endpoint `"/api/auth"`.

Method `authenticationProvider` cấu hình authentication provider, vốn phải trả về một hiện thực của interface `AuthenticationProvider` để xử lý request authentication.

Để bảo đảm việc xác thực JWT diễn ra trước quá trình authentication mặc định, thêm `JwtAuthenticationFilter` vào security filter chain bằng cách gọi `addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)`.

Đoạn code sau minh họa method `authenticationProvider` trong class `SecurityConfiguration`:

```java
@Bean
public AuthenticationProvider authenticationProvider() {
  DaoAuthenticationProvider authProvider = new
      DaoAuthenticationProvider();
  authProvider.setUserDetailsService(userDetailsService);
  authProvider.setPasswordEncoder(passwordEncoder());
  return authProvider;
```

`DaoAuthenticationProvider` là hiện thực có sẵn của `AuthenticationProvider`. Nó lấy thông tin người dùng từ `UserDetailsService` và kiểm tra password bằng `PasswordEncoder`. Để đặt `UserDetailsService`, bạn cần gọi `authProvider.setUserDetailsService(userDetailsService)`, trong đó `userDetailsService` là hiện thực riêng của `UserDetailsService` chịu trách nhiệm nạp dữ liệu người dùng. Sau đó, bạn đặt password encoder cho `authProvider` bằng cách gọi `authProvider.setPasswordEncoder(passwordEncoder())`. Method `passwordEncoder` trả về một instance của `PasswordEncoder` dùng để mã hóa và giải mã password. Cuối cùng, method trả về `authProvider` đã cấu hình. Spring Security framework sau đó dùng provider này để authenticate người dùng bằng cách so sánh thông tin đăng nhập được cung cấp với thông tin lưu trong database. `DaoAuthenticationProvider` bảo đảm ứng dụng xử lý authentication người dùng an toàn nhờ tận dụng user details service và password encoder đã cấu hình.

Đoạn code sau là hiện thực của authentication controller:

```java
@RestController
@RequestMapping("/api/auth")
public class AuthenticationController {
  @PostMapping
  public AuthenticationResponse createAuthenticationToken(
        @RequestBody AuthenticationRequest
        authenticationRequest) throws Exception {
   authenticationManager.authenticate(new
      UsernamePasswordAuthenticationToken(
          authenticationRequest.getUsername(),
          authenticationRequest.getPassword()));
   final UserDetails userDetails =
       userDetailsService.loadUserByUsername(
          authenticationRequest.getUsername());
   final String token = jwtService.generateToken
       (userDetails);
   return new AuthenticationResponse(token);
```

Class `AuthenticationController` là một controller, và method `createAuthenticationToken` sinh token. Nó dùng `authenticationManager` để xác minh thông tin đăng nhập của người dùng, bằng cách tạo một token `UsernamePasswordAuthenticationToken` với username và password trong `AuthenticationRequest`.

Khi authentication thành công, method lấy thông tin người dùng qua `userDetailsService` bằng cách gọi `userDetailsService.loadUserByUsername(authenticationRequest.getUsername())`. Lời gọi này trả về đối tượng `UserDetails` của người dùng đã authenticate.

Sau đó, method sinh JWT cho người dùng đã authenticate bằng cách gọi `jwtService.generateToken(userDetails)`. Token này được tạo dựa trên thông tin người dùng.

Cuối cùng, method trả về đối tượng `AuthenticationResponse` chứa token đã sinh. Response này được gửi về client, cung cấp JWT sẽ dùng cho các request đã authenticate tiếp theo.

#### Gọi authentication service

Hãy gọi authentication service để tạo token. *Hình 5.8* minh họa việc truy cập authentication endpoint bằng công cụ Postman.

![Hình 5.8: Authentication service](images/05-client-server-architecture/fig-08.jpg)

*Hình 5.8: Authentication service*

Khi cung cấp thông tin đăng nhập gồm username và password trong body và chúng được xác thực, ta nhận được token hợp lệ. Lúc này, ta có thể gọi endpoint `/products` kèm access token nhận từ authorization endpoint. *Hình 5.9* mô tả quá trình gọi endpoint `/products`.

![Hình 5.9: Gọi endpoint /products với token hợp lệ](images/05-client-server-architecture/fig-09.jpg)

*Hình 5.9: Gọi endpoint /products với token hợp lệ*

Ta thấy service trả về danh sách sản phẩm và status code `200` khi dùng token hợp lệ. *Hình 5.10* trình bày việc gọi endpoint `/products` không có token.

![Hình 5.10: Gọi endpoint không có token hợp lệ](images/05-client-server-architecture/fig-10.jpg)

*Hình 5.10: Gọi endpoint không có token hợp lệ*

Khi dùng token không hợp lệ, service không trả về danh sách sản phẩm mà trả về status code `403` thay vì `200`. *Hình 5.11* cho thấy người dùng admin truy cập được endpoint `/admin` vì có role admin bên trong token.

![Hình 5.11: Gọi endpoint /admin](images/05-client-server-architecture/fig-11.jpg)

*Hình 5.11: Gọi endpoint /admin*

Nếu người dùng không có role `ROLE_ADMIN`, họ sẽ nhận lỗi và không thể thực thi endpoint `/admin`. Giờ ta đã hiện thực thành công bảo mật cho ứng dụng server, hãy đến với việc tài liệu hóa API, một chủ đề đáng kể khác.

### Tài liệu hóa Spring REST API với OpenAPI

Tài liệu là yếu tố cốt yếu khi phát triển REST API. Để tài liệu hóa API bằng OpenAPI trong ứng dụng Spring, bạn có thể dùng thư viện SpringDoc OpenAPI, tích hợp trơn tru với Spring Boot. Nhân tiện, OpenAPI là đặc tả để định nghĩa API. Nó thiết lập một giao diện chuẩn, độc lập ngôn ngữ cho RESTful API, cho phép con người và máy tính khám phá và hiểu khả năng của một service mà không cần truy cập mã nguồn, tài liệu hay kiểm tra lưu lượng mạng.

Cần thêm dependency `springdoc-openapi-starter-webmvc-ui` sau vào dự án:

```xml
<dependency>
  <groupId>org.springdoc</groupId>
  <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
  <version>2.5.0</version>
</dependency>
```

Đoạn code sau trình bày class `OpenApiConfiguration`:

```java
@Configuration
@OpenAPIDefinition(info = @Info(title = "API Documentation - Online Auction", version = "1.0"),
    security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfiguration {
```

Class `OpenApiConfiguration` cấu hình tài liệu OpenAPI cho ứng dụng Spring Boot. Nó dùng annotation `@OpenAPIDefinition` để đặt tiêu đề và phiên bản của tài liệu API. Các annotation `@SecurityRequirement` và `@SecurityScheme` định nghĩa bảo mật của API, theo đó để gọi endpoint, người dùng cần truyền JWT. *Hình 5.12* trình bày tài liệu Swagger truy cập qua **http://localhost:8080/swagger-ui/index.html**.

![Hình 5.12: Tài liệu Swagger](images/05-client-server-architecture/fig-12.jpg)

*Hình 5.12: Tài liệu Swagger*

Tài liệu trình bày các endpoint được tách theo controller. Phần Schema mô tả cấu trúc request và response. Ta có thể cấu hình tên controller, thêm mô tả cho endpoint, thực thi endpoint và nhiều việc khác. Để đi sâu hơn vào tài liệu hóa, thư viện cung cấp nhiều annotation, như `@Operation` và `@Responses`, để tài liệu hóa request, response và lỗi của endpoint. Chúng ta sẽ không bàn ở đây, nhưng tôi khuyên bạn xem tài liệu trực tuyến tại [**https://springdoc.org**](https://springdoc.org/). Giờ chúng ta chuyển sang kiểm thử code coverage để bảo đảm code được kiểm thử kỹ lưỡng bằng cách xác định những phần chưa được test trong code base, từ đó nâng cao độ tin cậy của ứng dụng.

## Kiểm thử code coverage

Trước đó ta đã hiện thực integration test trong dự án, nhưng cần biết chúng đã đủ chưa, hay chúng kiểm thử được bao nhiêu code. Giờ ta sẽ tìm hiểu về kiểm thử code coverage.

### Kiểm thử code coverage là gì?

**Code coverage testing** là một metric dùng trong kiểm thử phần mềm để đo lượng mã nguồn được thực thi khi test. Mục đích của nó là xác định những phần chưa được test trong code base và bảo đảm test bao phủ được càng nhiều code càng tốt.

### Hiện thực kiểm thử code coverage

Ta có thể dùng thư viện như JaCoCo để hiện thực kiểm thử code coverage trong dự án. JaCoCo tích hợp tốt với các công cụ build như Maven. Hãy thêm JaCoCo plugin vào file `pom.xml`:

```xml
<plugin>
  <groupId>org.jacoco</groupId>
  <artifactId>jacoco-maven-plugin</artifactId>
  <version>0.8.12</version>
  <executions>
    <execution>
      <goals>
        <goal>prepare-agent</goal>
      </goals>
    </execution>
    <execution>
      <id>report</id>
      <phase>verify</phase>
      <goals>
        <goal>report</goal>
      </goals>
    </execution>
  </executions>
</plugin>
```

Sau khi thêm plugin, ta có thể chạy lệnh Maven:

```bash
mvn clean verify
```

Khi đó, báo cáo code coverage được sinh ra trong `target/site/jacoco`. *Hình 5.13* trình bày báo cáo code coverage của dự án.

![Hình 5.13: Báo cáo coverage của dự án](images/05-client-server-architecture/fig-13.jpg)

*Hình 5.13: Báo cáo coverage của dự án*

Báo cáo là tài liệu `index.html`, hiển thị thống kê code coverage của dự án, thể hiện rõ các metric cho từng package và class. Nó gồm các metric chính sau:

- **Missed Instructions**: Số instruction của các khối code cơ bản chưa được test bao phủ và tỉ lệ instruction được test bao phủ
- **Missed Branches**: Số branch, tức các điểm quyết định như `if`/`else`, chưa được test bao phủ, và tỉ lệ branch được test bao phủ
- **Missed Cxty**: Độ phức tạp (cyclomatic complexity) của phần code chưa được test bao phủ
- **Missed Lines**: Số dòng code chưa được test bao phủ
- **Missed Methods**: Số method chưa được test bao phủ
- **Missed Classes**: Số class chưa được test bao phủ

Để đạt coverage có ý nghĩa, điều cốt yếu là test phải kiểm tra toàn diện hành vi của code, gồm cả edge case và xử lý lỗi. Code coverage nên được tích hợp vào một chiến lược kiểm thử rộng hơn, gồm unit test, integration test, functional test và test thủ công. Thường xuyên xem xét và phân tích báo cáo coverage giúp phát hiện lỗ hổng và cải thiện hiệu quả của test.

## Tóm tắt

Chương này đã khám phá client-server architecture trong phát triển phần mềm, trình bày chi tiết các component (client, server và network) và nêu bật các ưu điểm như quản lý tập trung, tính nhất quán dữ liệu, scalability, tối ưu hiệu năng, chia sẻ tài nguyên và độ tin cậy. Chương cũng thừa nhận các nhược điểm, gồm single point of failure, nút thắt hiệu năng, hạn chế scalability, vấn đề latency và lỗ hổng bảo mật. Chương giới thiệu nhiều client-server architecture, gồm mô hình two-tier, three-tier và n-tier, so sánh scalability, hiệu năng, khả năng bảo trì, tái sử dụng và bảo mật để hiểu rõ ý nghĩa thực tế của chúng.

Chương cũng đề cập một loạt giao thức giao tiếp client-server, như HTTP, WebSocket, AMQP và SOAP, và đi sâu vào các nguyên tắc cùng best practice để thiết kế RESTful API. Một case study chi tiết về hệ thống đấu giá trực tuyến minh họa việc áp dụng thực tế các khái niệm này, nhấn mạnh tầm quan trọng của việc bám sát ràng buộc ngân sách và bảo đảm scalability bằng client-server architecture. Case study này gồm việc hiện thực một ứng dụng client-server bằng Spring framework, thay Thymeleaf bằng RESTful web service, và bảo mật API bằng token-based authentication với JWT. Ngoài ra, chương bàn về tài liệu hóa API bằng OpenAPI và kiểm thử code coverage bằng thư viện JaCoCo để bảo đảm code base được kiểm thử kỹ, trang bị cho bạn kiến thức tạo ra ứng dụng client-server vững chắc, scale được và an toàn.

Ở ***Chương 6***, *Microservices Architecture*, chúng ta sẽ khám phá microservices architecture, tìm hiểu các khái niệm nền tảng, giao tiếp đồng bộ, giám sát và quản lý bằng Spring Actuator, đồng thời đưa các microservice vào container.

## Câu hỏi

1. Client-server architecture là gì?
2. Thick client và thin client khác nhau thế nào trong client-server architecture?
3. Trong những tình huống nào two-tier architecture có thể được ưu tiên hơn các mô hình phức tạp hơn?
4. Token-based authentication đã được hiện thực thế nào trong case study?
5. Công cụ nào được khuyến nghị để tài liệu hóa API?
6. Vì sao kiểm thử code coverage quan trọng?
7. REST là gì, và vì sao nó quan trọng trong giao tiếp client-server?
