# Chương 8. Event-Driven Architecture

Chương này đề cập event-driven architecture (kiến trúc hướng sự kiện), yếu tố cốt yếu cho phát triển phần mềm hiện đại, đặc biệt với microservices. Chương giải thích bản chất bất đồng bộ của kiến trúc này và các lợi ích của nó, chẳng hạn scalability của hệ thống và khả năng xử lý theo thời gian thực. Chương cũng bàn về các component cốt lõi, ưu điểm và thách thức khi hiện thực event-driven architecture.

Chương cũng giới thiệu các khái niệm căn bản về event, bàn về tương tác giữa các service và workflow, đồng thời đề cập các event-driven pattern phổ biến như publish-subscribe, event notification, event-carried state transfer, message inbox và outbox, và Saga pattern.

Chương kết thúc bằng việc khám phá và hiện thực một event-driven architecture trong ứng dụng đấu giá trực tuyến bằng **Spring for Apache Kafka** với **Apache Kafka**.

Chương này sẽ đề cập các chủ đề sau:

- Giới thiệu event-driven architecture
- Hiểu các nguyên lý căn bản về event
- Khám phá các pattern của event-driven architecture
- Xây dựng các service hướng event với Apache Kafka

Đến cuối chương, bạn sẽ nắm vững các nguyên tắc, pattern và cách hiện thực thực tiễn của event-driven architecture, giúp bạn thiết kế và xây dựng các hệ thống hướng event mở rộng được, có resilience và hiệu quả bằng Spring Kafka với Apache Kafka.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch8**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ, và code đầy đủ có trên GitHub.

## Giới thiệu event-driven architecture

Event-driven architecture là một paradigm dựa vào event để khởi tạo và hỗ trợ giao tiếp giữa các service loosely coupled. Đây là cách tiếp cận phổ biến trong các ứng dụng được phát triển theo microservices.

Nhờ đặc tính bất đồng bộ, event-driven architecture tách rời việc tạo event khỏi việc tiêu thụ event và xử lý vững chắc các luồng dữ liệu bất đồng bộ.

Event là một thay đổi đáng kể về trạng thái hoặc một sự việc đòi hỏi các phần khác của hệ thống phải biết và phản hồi.

### Giao tiếp bất đồng bộ

Trong bối cảnh event-driven architecture, giao tiếp bất đồng bộ là phương thức tương tác trong đó các microservice trao đổi thông tin mà không đòi hỏi cả hai bên cùng khả dụng và hoạt động đồng thời. Giao tiếp bất đồng bộ có thể decouple các service và cho phép chúng giao tiếp bằng cách gửi message được xử lý sau, thay vì chờ response ngay như trong giao tiếp request-response đồng bộ. Điều này thường đạt được bằng các event broker, queue hoặc stream, đóng vai trò trung gian lưu trữ và chuyển tiếp message giữa các service.

### Các component cốt lõi của event-driven architecture

Các component cốt lõi của event-driven architecture là producer, event, event broker (channel) và consumer. Hãy xem chi tiết từng component:

- **Producer**: Producer là nguồn sinh ra event. Đó có thể là ứng dụng, service, thiết bị, hoặc bất kỳ component nào của hệ thống phát hiện thay đổi trạng thái và phát ra event để báo hiệu thay đổi đó. Ví dụ gồm hành động của người dùng như bấm nút, cảnh báo hệ thống, cập nhật dữ liệu và tín hiệu từ thiết bị IoT.
- **Event**: Phần tử trung tâm của event-driven architecture, biểu diễn một thay đổi đáng chú ý trong hệ thống hoặc một sự việc kích hoạt phản hồi.
- **Event broker (channel)**: Event broker hay channel là phương tiện giao tiếp truyền event từ producer đến consumer. Nó có thể được hiện thực bằng nhiều công nghệ messaging, gồm message broker như Apache Kafka và RabbitMQ, service bus hoặc nền tảng streaming.
- **Consumer**: Consumer là component nhận và xử lý event. Chúng thực hiện hành động dựa trên event nhận được, chẳng hạn cập nhật database, kích hoạt quy trình khác hoặc giao tiếp với hệ thống khác. Consumer có thể là ứng dụng, microservice, hoặc thậm chí là event producer khác.

*Hình 8.1* trình bày một event-driven architecture với các component của nó: producer, event, event broker và consumer.

![Hình 8.1. Event-driven architecture](images/08-event-driven-architecture/fig-01.jpg)

*Hình 8.1. Event-driven architecture*

Hình này minh họa giao tiếp bất đồng bộ giữa producer và consumer qua event broker. Producer sinh ra event, còn event broker đóng vai trò trung gian nhận event từ producer và gửi tới consumer. Sơ đồ cho thấy cách event broker cho phép giao tiếp bất đồng bộ, decouple producer và consumer, để chúng hoạt động độc lập.

Khi thiết kế và hiện thực các hệ thống như vậy, điều quan trọng là hiểu các ưu điểm, chẳng hạn scalability, tính linh hoạt và resilience của hệ thống được nâng cao, đồng thời ý thức được các thách thức, chẳng hạn bảo đảm việc giao message đáng tin cậy và quản lý eventual consistency. Nhận biết những yếu tố này giúp bạn quyết định sáng suốt khi áp dụng kiến trúc này. Giờ hãy tìm hiểu chi tiết hơn về lợi ích và thách thức của event-driven architecture.

### Lợi ích của event-driven architecture

Phát triển phần mềm hiện đại dùng rộng rãi event-driven architecture để xây dựng các hệ thống mở rộng được và phản hồi nhanh. Sau đây là một số lợi ích và thách thức khi dùng nó:

- **Scalability**: Event-driven architecture cho phép hệ thống xử lý nhiều event đồng thời. Nó đặc biệt hiệu quả với hệ thống phân tán, nơi các component phải hoạt động độc lập và scale horizontally.
- **Loose coupling**: Trong hệ thống event-driven architecture, các component được decouple, cho phép phát triển, deploy và scale độc lập. Các component hay service này giao tiếp qua event thay vì dựa vào tương tác trực tiếp, như trong các lời gọi RESTful API. Việc decouple này tạo ra hệ thống vững chắc hơn, thích ứng tốt hơn và dễ bảo trì hơn. Tuy nhiên, cần lưu ý rằng các service vẫn bị couple về mặt logic qua cấu trúc và ngữ nghĩa của event. Nghĩa là mọi thay đổi về định dạng hay ý nghĩa của event đều cần sự phối hợp giữa producer và consumer.
- **Xử lý thời gian thực và khả năng phản hồi**: Event-driven architecture cho phép xử lý dữ liệu thời gian thực hoặc gần thời gian thực bằng cách để các component giao tiếp qua event, nắm bắt và phản ứng với thay đổi ngay lập tức. Event broker định tuyến event từ producer đến consumer, bảo đảm tương tác bất đồng bộ, latency thấp. Các công nghệ như message queue và event stream hỗ trợ xử lý event hiệu quả và scalability, khiến kiến trúc này lý tưởng cho ứng dụng cần phản hồi tức thì, chẳng hạn hệ thống giao dịch tài chính, hệ thống giám sát và ứng dụng IoT.
- **Resilience**: Event-driven architecture có thể tăng resilience của hệ thống bằng cách cô lập lỗi của từng component. Nếu một component lỗi, các component khác vẫn tiếp tục hoạt động, giảm rủi ro toàn hệ thống sụp đổ.
- **Tích hợp đơn giản hơn**: Event-driven architecture tạo thuận lợi cho việc tích hợp giữa các hệ thống và service không đồng nhất qua event bus hoặc hệ thống messaging, giúp tích hợp service mới dễ hơn mà không phải thay đổi nhiều các service hiện có.

Vì mọi thứ đều có trade-off, hãy xem các thách thức khi dùng event-driven architecture.

### Thách thức của event-driven architecture

Song song với các ưu điểm của event-driven architecture, có những thách thức chúng ta phải lưu ý:

- **Độ phức tạp**: Thiết kế và hiện thực hệ thống hướng event đòi hỏi lập kế hoạch cẩn thận để quản lý luồng event, phụ thuộc giữa các service và các race condition tiềm ẩn, khi nhiều service xử lý event song song và kết quả phụ thuộc vào thứ tự xử lý các event đó. Quản lý luồng event đúng cách là thiết yếu để bảo đảm thứ tự xử lý chính xác và tránh mất hoặc trùng message.
- **Debugging và monitoring**: Hệ thống hướng event có thể đặt ra thách thức quản lý đáng kể do bản chất bất đồng bộ. Lần theo luồng event và xác định nguồn gốc sự cố đòi hỏi công cụ monitoring và logging nâng cao. Để giải quyết thách thức debugging và monitoring trong event-driven architecture, hãy dùng các công cụ monitoring nâng cao như Prometheus và Grafana để có thông tin thời gian thực, cùng giải pháp logging tập trung như stack **Elasticsearch, Logstash, and Kibana** (**ELK**) để gom log. Dùng công cụ distributed tracing như Zipkin và Jaeger để trực quan hóa luồng event và thiết lập hệ thống cảnh báo để phát hiện sự cố theo thời gian thực. Duy trì tài liệu chi tiết và dùng công cụ trực quan hóa để vẽ luồng event, hỗ trợ việc hiểu và debug hệ thống.
- **Tính nhất quán**: Duy trì data consistency trong event-driven architecture có thể khó do event đến sai thứ tự hoặc thời gian xử lý khác nhau. Có thể đạt được consistency qua event sourcing, các distributed transaction pattern như message inbox và outbox pattern và Saga pattern, cùng việc thiết kế cho eventual consistency, bảo đảm rằng dữ liệu tuy có thể tạm thời không nhất quán nhưng cuối cùng sẽ hội tụ về trạng thái đúng. Ngoài ra, các event handler idempotent ngăn tác dụng phụ ngoài ý muốn bằng cách bảo đảm xử lý lại cùng một event nhiều lần cho kết quả giống xử lý một lần.
- **Quá tải event**: Sinh event quá mức có thể gây áp lực lên event broker, làm tăng nhu cầu lưu trữ và độ trễ xử lý. Lọc và ưu tiên event hiệu quả giúp bảo đảm chỉ những event có ý nghĩa được tạo ra và được tiêu thụ hiệu quả.
- **Trùng lặp dữ liệu**: Trong event-driven architecture, dữ liệu bị nhân bản giữa các service có thể gây khó khăn về đồng bộ. Để xử lý, hãy dùng định danh event duy nhất, các thao tác idempotent và mô hình eventual consistency. Một event store tập trung cũng giúp đồng bộ dữ liệu và giảm sự không nhất quán.
- **Latency**: Trong event-driven architecture, quản lý latency là cốt yếu. Các chiến lược gồm tối ưu giao tiếp mạng, xử lý event hiệu quả, dùng xử lý bất đồng bộ, và hiện thực load balancing cùng scaling để phân phối workload.
- **Quản lý transaction**: Hiện thực transaction trải qua nhiều service trong hệ thống hướng event có thể phức tạp. Giao thức **two-phase commit** (**2PC**) truyền thống bảo đảm atomicity bằng cách buộc mọi bên tham gia đồng ý commit hoặc rollback thay đổi. Tuy nhiên, 2PC tạo ra tight coupling, hành vi blocking và chi phí điều phối, khiến nó kém phù hợp với kiến trúc phân tán, scalability cao, nơi các service phải độc lập và loosely coupled. Thay vào đó, các pattern khác như Saga pattern được ưa chuộng. Saga pattern chia một transaction thành các bước nhỏ, độc lập, có hành động bù trừ (compensating action) khi thất bại, bảo đảm eventual consistency thay vì consistency tức thời. Điều này khiến Saga phù hợp với các business process chạy dài, không đòi hỏi atomicity nghiêm ngặt. Các lựa chọn khác gồm xử lý event idempotent, trong đó event trùng không gây tác dụng phụ ngoài ý muốn, và transactional outbox pattern, bảo đảm event được publish đáng tin cậy cùng với thay đổi database mà không cần distributed transaction.

Event-driven architecture mang lại lợi ích đáng kể về scalability, xử lý thời gian thực, khả năng phản hồi, resilience, tính linh hoạt và tích hợp đơn giản. Tuy nhiên, nó cũng kéo theo độ phức tạp, vấn đề consistency, khó khăn trong debugging và monitoring, cùng thách thức quản lý transaction. Đã xem xét event-driven architecture, giờ hãy khám phá event.

## Hiểu các nguyên lý căn bản về event

Event-driven architecture xoay quanh event. Hiểu các nguyên lý căn bản về event là cốt yếu để thiết kế và hiện thực các hệ thống event-driven architecture vững chắc. Mục này khám phá những khía cạnh cốt lõi, đặc tính, loại event và cách chúng khớp vào kiến trúc tổng thể.

### Event là gì?

Event là một thay đổi đáng kể về trạng thái hoặc một sự việc trong hệ thống mà các component khác quan tâm. Nó biểu diễn một hành động hoặc điều kiện kích hoạt phản hồi hay xử lý ở các phần khác của hệ thống. Event là đơn vị giao tiếp căn bản trong event-driven architecture, cho phép hệ thống phản ứng với thay đổi theo thời gian thực.

### Đặc tính của event

Event có những đặc tính định nghĩa bản chất và cách chúng được xử lý trong hệ thống event-driven architecture:

- **Immutable**: Event phải immutable, nghĩa là không thể sửa sau khi đã publish. Điều này bảo đảm consistency giữa các hệ thống phân tán. Nếu cần đính chính, nên phát ra một compensating event mới thay vì cập nhật event đã có.
- **Gắn với thời gian**: Event xảy ra tại một thời điểm cụ thể. Chúng thường có timestamp cho biết sự việc diễn ra lúc nào.
- **Mang tính mô tả**: Event mang thông tin về điều đã xảy ra và có thể kèm dữ liệu hoặc metadata liên quan. Dữ liệu này giúp consumer hiểu và xử lý event.
- **Bất đồng bộ**: Event thường được xử lý bất đồng bộ, cho phép producer và consumer hoạt động tách rời và độc lập.

Event có thể được phân thành một số loại; hãy tìm hiểu.

### Nhận biết các loại event

Event có thể được phân loại theo bản chất và mục đích:

- **Simple event**: Những sự việc cơ bản không kèm logic phức tạp hay nhiều điều kiện được gọi là simple event. Chúng thường gồm một hành động hoặc thay đổi trạng thái đơn giản và mang rất ít thông tin. Loại event này thường dùng trong hệ thống mà xử lý thời gian thực là cốt yếu. Ví dụ, cảm biến nhiệt độ trong hệ thống IoT có thể sinh simple event mỗi khi có số đo mới.
- **Composite event**: Composite event là event phức hợp gồm nhiều simple event, thường biểu diễn một điều kiện hoặc pattern ở mức cao hơn. Chúng liên quan đến việc tương quan nhiều simple event và được dùng để phát hiện pattern hoặc tổng hợp thông tin từ các event. Ví dụ, trong hệ thống giám sát bảo mật, phát hiện một vụ xâm phạm có thể cần kết hợp nhiều event, như các lần đăng nhập thất bại và pattern truy cập đáng ngờ.
- **Domain event**: Domain event là sự việc quan trọng trong business domain, phản ánh một thay đổi trạng thái hoặc điều kiện mà domain expert quan tâm. Chúng biểu diễn các cột mốc thiết yếu trong domain, chẳng hạn *Order Placed* hoặc *Customer Registered*. Domain event thường mang dữ liệu đặc thù nghiệp vụ và thông báo cho các phần khác của hệ thống về những thay đổi có thể ảnh hưởng đến hành vi của chúng. Ví dụ, trong hệ thống e-commerce, khi khách đặt đơn hàng, một domain event có thể được sinh ra để khởi động các quy trình như kiểm tra thanh toán và tồn kho.
- **System event**: System event liên quan đến hoạt động bên trong hoặc hạ tầng của hệ thống, chẳng hạn tình trạng tài nguyên, metric hiệu năng hoặc lỗi hệ thống. Chúng thường do hệ thống sinh ra và được dùng cho monitoring, quản lý hoặc bảo trì. Ví dụ, event cho biết CPU của một server đã vượt ngưỡng nhất định là một system event có thể kích hoạt thao tác scaling.

Dù thuộc loại nào, event đều định nghĩa schema và contract giữa producer và consumer. Hãy tìm hiểu event schema và contract là gì.

### Event schema và contract

Event được định nghĩa bằng schema hoặc contract để bảo đảm giao tiếp nhất quán giữa producer và consumer. Event schema quy định cấu trúc và định dạng của dữ liệu event, gồm các trường bắt buộc, kiểu dữ liệu và metadata tùy chọn. Các định dạng điển hình để định nghĩa event schema gồm JSON, Avro và Protocol Buffers.

Event contract là thỏa thuận giữa producer và consumer về cấu trúc và hành vi mong đợi của event. Chúng cung cấp hiểu biết chung về cách event được tạo, truyền và xử lý, giảm rủi ro hiểu sai và lỗi.

### Các mô hình lấy dữ liệu

Trong event-driven architecture, mô hình push và pull là hai cách tiếp cận căn bản để quản lý việc phân phối và xử lý event.

#### Mô hình push

Trong mô hình push, event được nguồn phát hoặc một trung gian, chẳng hạn event broker, chủ động gửi (đẩy) tới consumer. *Hình 8.2* minh họa mô hình push.

![Hình 8.2. Mô hình push](images/08-event-driven-architecture/fig-02.jpg)

*Hình 8.2. Mô hình push*

Khi một event xảy ra, nó được phát ngay tới mọi consumer đã subscribe, rồi họ xử lý theo thời gian thực. Mô hình này thường dùng khi latency thấp là cốt yếu và event phải được xử lý ngay khi xảy ra. Ví dụ, mô hình push bảo đảm người dùng nhận cập nhật tức thì trong hệ thống thông báo thời gian thực.

Các message broker và cloud service hiện thực mô hình push gồm RabbitMQ và AWS **Simple Notification Service** (**SNS**).

#### Mô hình pull

Trong mô hình pull, consumer chủ động yêu cầu (kéo) event từ nguồn phát hoặc trung gian theo nhịp của mình. *Hình 8.3* minh họa mô hình pull.

![Hình 8.3. Mô hình pull](images/08-event-driven-architecture/fig-03.jpg)

*Hình 8.3. Mô hình pull*

Thay vì được đẩy tới consumer, event được lưu trong queue hoặc topic, và consumer định kỳ poll kho lưu này để lấy và xử lý event. Mô hình này hữu ích khi consumer phải kiểm soát tốc độ xử lý event hoặc batch. Chẳng hạn, một data analytics pipeline có thể dùng mô hình pull để lấy và xử lý dữ liệu theo từng khối vừa sức.

Các message broker hiện thực mô hình pull gồm Apache Kafka và **AWS Simple Queue Service** (**SQS**).

Chọn push hay pull tùy vào yêu cầu của hệ thống. Mô hình push lý tưởng cho ứng dụng cần xử lý event ngay và latency thấp, nhưng có thể gây vấn đề nếu consumer không theo kịp tốc độ event. Ngược lại, mô hình pull linh hoạt hơn và kiểm soát tốc độ xử lý event tốt hơn, nhưng có thể thêm latency do khoảng cách giữa các lần polling.

Trong hệ thống event-driven architecture, có thể kết hợp cả hai mô hình để cân bằng nhu cầu xử lý thời gian thực với khả năng xử lý hiệu quả các workload biến động. Giờ hãy tìm hiểu hai architectural style phổ biến để quản lý tương tác và điều khiển luồng giữa các service.

### Quản lý tương tác và workflow

Event-driven architecture thường dùng hai architectural style phổ biến để quản lý và điều khiển workflow giữa các service: orchestration và choreography. Đây là hai cách tiếp cận khác biệt để quản lý tương tác và workflow trong hệ thống phân tán. Cả hai đều nhằm điều phối hoạt động của nhiều service để đạt một mục tiêu nghiệp vụ cụ thể, nhưng khác nhau đáng kể về cơ chế điều khiển và triết lý thiết kế.

#### Orchestration

Orchestration là cách tiếp cận tập trung, trong đó một bộ điều khiển trung tâm, thường gọi là **orchestrator**, quản lý và chỉ đạo tương tác giữa các service. Orchestrator điều phối trình tự gọi service và bảo đảm workflow tổng thể tiến triển theo kế hoạch định sẵn. Các đặc tính chính của orchestration như sau:

- **Điều khiển tập trung**: Một orchestrator duy nhất điều khiển luồng thao tác, quyết định gọi service nào và theo thứ tự nào
- **Định nghĩa workflow tường minh**: Logic workflow được định nghĩa tường minh bên trong orchestrator
- **Dễ quản lý**: Điều khiển tập trung giúp quản lý và monitor workflow tổng thể dễ hơn, vì orchestrator điều phối mọi tương tác
- **Xử lý lỗi**: Orchestrator có thể hiện thực logic xử lý lỗi và bù trừ phức tạp, bảo đảm workflow phục hồi được sau lỗi

*Hình 8.4* trình bày luồng e-commerce dùng orchestrator architectural style.

![Hình 8.4. Orchestration architectural style](images/08-event-driven-architecture/fig-04.jpg)

*Hình 8.4. Orchestration architectural style*

Trong orchestration architectural style, một orchestrator service trung tâm điều khiển trình tự thao tác và tương tác giữa các service qua message broker. Khi khách đặt đơn, order service xử lý đơn và gửi một event tới orchestrator qua event broker. Sau đó orchestrator gửi event tới payment service qua event broker. Khi payment service hoàn tất thanh toán, nó gửi event ngược về orchestrator qua event broker, rồi orchestrator gửi event tới shipping service. Orchestrator quản lý giao tiếp giữa các service để bảo đảm mỗi bước được thực hiện đúng thứ tự.

Giờ hãy tìm hiểu một architectural style khác để quản lý và điều khiển workflow giữa các service: choreography.

#### Choreography

**Choreography** là cách tiếp cận phi tập trung, trong đó mỗi service tự quyết định khi nào và tương tác với service khác ra sao dựa trên event. Không có bộ điều khiển trung tâm; thay vào đó, các service giao tiếp trực tiếp với nhau, phản ứng với event và tự đưa ra quyết định. Các đặc tính chính của choreography như sau:

- **Điều khiển phi tập trung**: Mỗi service có quyền tự chủ và quyết định dựa trên event nhận được, tạo ra hệ thống loosely coupled hơn
- **Định nghĩa workflow ngầm**: Workflow hình thành từ tương tác giữa các service thay vì được định nghĩa tường minh ở một nơi trung tâm
- **Scalability và linh hoạt**: Bản chất phi tập trung của choreography có thể mang lại scalability và tính linh hoạt tốt hơn, vì có thể thêm hoặc sửa service mà không phải đổi bộ điều khiển trung tâm
- **Phức tạp trong điều phối**: Quản lý workflow tổng thể có thể trở nên phức tạp, vì không có điểm điều khiển duy nhất nào giám sát toàn bộ quy trình

*Hình 8.5* trình bày luồng e-commerce dùng choreography architectural style.

![Hình 8.5. Choreography architectural style](images/08-event-driven-architecture/fig-05.jpg)

*Hình 8.5. Choreography architectural style*

Trong kiến trúc choreography, các service giao tiếp bằng cách phản ứng với event từ service khác mà không có bộ điều phối trung tâm. Khi khách đặt đơn, order service xử lý đơn và thông báo cho payment service. Payment service xử lý thanh toán và thông báo cho shipping service. Mỗi service hoạt động độc lập, tăng scalability và cho phép tiến hóa độc lập.

Một khác biệt căn bản nữa nằm ở loại message trao đổi trong mỗi style. Trong orchestration, message thường là command, tức chỉ thị tường minh do orchestrator gửi để bảo service thực hiện hành động tiếp theo nào. Orchestrator quyết định luồng và chủ động chỉ đạo các service liên quan. Ngược lại, choreography dựa vào event, biểu diễn sự thật về những điều đã xảy ra. Các service phản ứng với event này và tự quyết định hành động đáp lại. Sự phân biệt này củng cố bản chất tập trung của orchestration, nơi quyền điều khiển chảy qua các command message, và bản chất phi tập trung của choreography, nơi quyền điều khiển nảy sinh từ event stream.

Cả orchestration và choreography đều có ưu điểm và trường hợp sử dụng riêng. Orchestration phù hợp khi điều khiển trung tâm và định nghĩa workflow tường minh có lợi, giúp quản lý và monitor các workflow phức tạp dễ hơn. Ngược lại, choreography lý tưởng cho hệ thống cần scalability và linh hoạt cao, nơi các service phải tự chủ và phản ứng động với event.

Chọn giữa orchestration và choreography tùy vào yêu cầu của hệ thống, gồm độ phức tạp của workflow, tính linh hoạt và mức kiểm soát mong muốn đối với tương tác giữa các service. Trong nhiều trường hợp, kết hợp cả orchestration và choreography có thể mang lại cân bằng tốt nhất, tận dụng ưu điểm của mỗi kỹ thuật để đạt hành vi hệ thống mong muốn.

Chúng ta đã khám phá và nắm được event-driven architecture. Tiếp theo, hãy khám phá các event-driven pattern quan trọng và thường dùng trong event-driven architecture.

## Khám phá các pattern của event-driven architecture

Event-driven architecture tận dụng nhiều design pattern để xử lý event hiệu quả và bảo đảm hệ thống vững chắc, mở rộng được, bảo trì được. Các pattern này giúp quản lý độ phức tạp của việc sinh, truyền, xử lý và lưu trữ event. Chúng ta sẽ trình bày một số pattern thường dùng trong event-driven architecture.

### Publish-subscribe

**Publish-subscribe pattern** trong event-driven architecture gồm producer gửi event tới broker, broker phân phối event tới nhiều consumer. Message được đẩy tới consumer, và có thể thêm hoặc bớt consumer mà không ảnh hưởng đến producer. Durable subscription cho phép consumer không hoạt động nhận lại các event đã lỡ khi kết nối lại.

Ví dụ là nền tảng mạng xã hội, nơi người dùng subscribe cập nhật từ người dùng khác. Khi một người dùng đăng cập nhật mới, nó được publish tới mọi subscriber.

### Event notification

**Event notification** là pattern đơn giản, trong đó producer phát ra event để báo cho consumer rằng có thay đổi hoặc hành động đã xảy ra. Các event này mang rất ít thông tin, nên consumer có thể phải lấy thêm dữ liệu nếu cần. Cách này giảm kích thước event và dễ hiện thực, nhưng có thể làm tăng latency và tạo coupling chặt hơn do phải gửi thêm request.

Đoạn JSON sau minh họa ví dụ người dùng đặt giá cho một món hàng trong hệ thống đấu giá:

```text
{
    "userId": "1",
    "productId": "2",
    "bidAmount": 150.00
}
WITH:
{
    "eventType": "BidAdded",
    "userId": "1",
    "productId": "2",
    "bidAmount": 150.00
}
```

Lưu ý rằng event notification pattern chỉ gồm ID của người dùng và sản phẩm, nên event chứa rất ít thông tin cho các service khác. *Hình 8.6* minh họa tương tác giữa các service khi dùng event notification pattern.

![Hình 8.6. Tương tác giữa các service khi dùng event notification pattern](images/08-event-driven-architecture/fig-06.jpg)

*Hình 8.6. Tương tác giữa các service khi dùng event notification pattern*

Nếu consumer cần thêm dữ liệu người dùng hoặc sản phẩm, phải gửi thêm request tới service, tạo coupling giữa các service. Điều này có thể gây trễ, giảm hiệu năng hệ thống và sinh ra phụ thuộc khiến hệ thống khó quản lý, khó bảo trì hơn. Các giải pháp khả dĩ để giảm tight coupling giữa các service là hiện thực shared cache hoặc dùng pattern event-carried state transfer.

### Event-carried state transfer

Trong **event-carried state transfer pattern**, event chứa mọi thông tin consumer cần để xử lý, không còn phải lấy thêm dữ liệu.

Đoạn code sau trình bày ví dụ của JSON trước đó với dữ liệu người dùng và món hàng đầy đủ:

```json
{
  "user": {
    "id": "112233",
    "name": "Wanderson Xesquevixos"
  },
  "product": {
    "id": "98765",
    "description": "Sport Car 1977"
  },
  "bidAmount": 150.00
}
```

Cách này giảm latency nhờ cung cấp mọi dữ liệu cần thiết ngay trong event và đơn giản hóa logic của consumer. Tuy nhiên, event có thể trở nên lớn và chứa thông tin thừa.

### Message outbox pattern

Message outbox pattern bảo đảm publish event đáng tin cậy trong hệ thống phân tán đồng thời giữ data consistency. Trước khi gửi message, service lưu nó vào bảng outbox trong database, trong cùng transaction cập nhật dữ liệu nghiệp vụ. Sau đó một tiến trình nền đọc bảng này và publish event tới broker. Cách này ngăn mất message nếu service crash sau khi commit transaction nhưng trước khi gửi event, bảo đảm mọi thay đổi đã lưu cuối cùng đều được phản ánh trong event stream. Ví dụ là ứng dụng e-commerce lưu đơn hàng vào database đồng thời ghi event `OrderPlaced` vào bảng outbox. Event này sau đó được publish để thông báo cho các service khác, giữ góc nhìn nhất quán giữa trạng thái dữ liệu nội bộ và các event consumer bên ngoài.

### Message inbox pattern

Message inbox pattern tiêu thụ và xử lý message đáng tin cậy trong hệ thống phân tán đồng thời giữ data consistency. Khi service nhận một event, trước hết nó lưu message vào một bảng inbox chuyên dụng rồi mới thực thi business logic. Cách này giúp ngăn xử lý trùng và cho phép thực thi exactly-once hoặc idempotent, ngay cả khi crash hay retry. Nhờ lưu message trước khi xử lý, hệ thống bảo đảm thao tác chỉ được áp dụng một lần, giữ consistency giữa event stream và trạng thái nội bộ của service. Ví dụ, billing service nhận event `PaymentConfirmed` sẽ ghi message vào bảng inbox và kiểm tra xem nó đã được xử lý chưa. Chỉ khi đó nó mới áp dụng logic thanh toán, tránh tính tiền hai lần và bảo đảm kết quả transaction nhất quán.

### Saga pattern

**Saga pattern** quản lý các transaction chạy dài và bảo đảm data consistency giữa nhiều service bằng cách chia transaction thành các bước nhỏ hơn, mỗi bước có thể được bù trừ nếu thất bại. Nó biểu diễn một business process duy nhất, như minh họa trong *Hình 8.7*.

![Hình 8.7. Quy trình của Saga pattern](images/08-event-driven-architecture/fig-07.jpg)

*Hình 8.7. Quy trình của Saga pattern*

Trong hệ thống đặt chuyến du lịch, một saga điều phối việc đặt vé máy bay, khách sạn và thuê xe. Nếu bất kỳ bước nào thất bại, saga kích hoạt các hành động bù trừ để hủy những đặt chỗ đã hoàn tất.

Saga pattern bảo đảm data consistency và xử lý được các transaction chạy dài. Tuy nhiên, hiện thực và quản lý các compensating transaction rất phức tạp.

Chúng ta đã học nhiều khái niệm mới; giờ hãy sang mục tiếp theo và áp dụng chúng bằng cách hiện thực các service hướng event trong ứng dụng đấu giá trực tuyến.

## Xây dựng các service hướng event với Apache Kafka

Giờ là lúc bắt đầu viết code và đưa những gì đã học vào thực hành. Tôi hào hứng với event-driven architecture vì nó mở rộng được, linh hoạt, phản hồi nhanh, và mang đến các kỹ thuật, công cụ nâng cao hiệu năng và resilience. Hãy khám phá những khả năng mạnh mẽ mà event-driven architecture đem lại trong case study đấu giá trực tuyến.

### Case study đấu giá trực tuyến

Kể từ khi chuyển hệ thống đấu giá trực tuyến sang kiến trúc microservices và bổ sung các tính năng như gateway, load balancing, cấu hình phân tán và áp dụng resilience, hệ thống đã đáng tin cậy và hiệu quả hơn. Người dùng giờ được hưởng hiệu năng cải thiện, và ứng dụng rất ít gặp sự cố.

Các stakeholder đã yêu cầu một tính năng mới quan trọng cho hệ thống: cho phép người dùng đặt giá cho sản phẩm trong các phiên đấu giá. Một yêu cầu thiết yếu là người dùng phải có tài khoản đủ tiền thì giá đặt trong phiên đấu giá mới được chấp thuận.

#### Định nghĩa hệ thống và sứ mệnh

Team kỹ thuật của chúng ta cam kết mang đến trải nghiệm đặt giá đáng tin cậy. Chúng ta sẽ dùng event-driven architecture để kết nối auction service và escrow service nhằm đạt mục tiêu này. Cách tiếp cận này cho phép auction service khởi tạo lượt đặt giá trong khi escrow service xác minh khả năng đủ tiền, để cả hai hệ thống hoạt động độc lập và scale khi cần.

Ngoài ra, chúng ta sẽ dùng Kafka làm xương sống cho việc chuyển event, hỗ trợ điều phối đáng tin cậy giữa các service và cho phép các pattern như Saga để duy trì eventual consistency trong distributed transaction.

Hãy bắt đầu bằng cách thiết lập môi trường hướng event, tìm hiểu và cấu hình Apache Kafka, còn gọi là Kafka.

### Giới thiệu Kafka

Apache Kafka là nền tảng phân tán được thiết kế cho event streaming và có thể xử lý hàng nghìn tỉ event mỗi ngày. Ban đầu do LinkedIn phát triển, Kafka đã trở thành thành phần trọng yếu của các kiến trúc dữ liệu hiện đại, làm xương sống cho các ứng dụng streaming dữ liệu thời gian thực.

Vai trò chính của Kafka là cung cấp cơ chế đáng tin cậy, mở rộng được và bền vững (durable) để trao đổi message bất đồng bộ giữa các component của ứng dụng. Nó hoạt động như hệ thống messaging publish-subscribe, trong đó producer publish event vào topic, còn consumer subscribe các topic này để tiêu thụ event theo thời gian thực.

Khả năng xử lý và truyền dữ liệu với throughput cao khiến Kafka là lựa chọn phổ biến cho nhiều trường hợp, từ logging và monitoring đến data pipeline phức tạp, stream processing và kiến trúc microservices.

#### Các đặc tính chính của Kafka

Apache Kafka có một số đặc tính khiến nó nổi bật như một nền tảng event streaming vững chắc và đa dụng:

- **Kiến trúc phân tán**: Kiến trúc của Kafka gồm broker, producer, consumer và topic. Nhờ kiến trúc phân tán, Kafka quản lý được lượng dữ liệu khổng lồ trên nhiều node, mang lại high availability và fault tolerance.
- **Tổ chức theo topic**: Dữ liệu trong Kafka được tổ chức thành các topic. Mỗi topic có thể có nhiều partition được tiêu thụ độc lập. Điều này cho phép xử lý đồng thời và load balancing. Ví dụ một topic có ba partition:
  - Nếu chỉ có một instance service, nó sẽ xử lý cả ba partition
  - Nếu có hai instance, một instance xử lý hai partition, instance kia xử lý partition còn lại
  - Nếu có ba instance, mỗi partition được cấp cho một instance service
  - Nếu có bốn instance, ba instance mỗi cái xử lý một partition, còn một instance rảnh
- **Offset**: Trong Kafka, vị trí của consumer trong một partition được theo dõi bằng offset. Mỗi message trong partition có offset duy nhất, và consumer phải commit offset hiện tại vào Kafka. Nhờ đó consumer có thể tiếp tục từ chỗ đã dừng khi gặp lỗi, bảo đảm xử lý message đáng tin cậy. Nó cũng cho phép linh hoạt phát lại message bằng cách reset offset.
- **Consumer group**: Kafka cho phép tổ chức consumer thành các group. Mỗi consumer trong group xử lý message từ một tập con partition, cho phép tiêu thụ song song và phân phối tải. Trong group, mỗi message của một partition chỉ được một consumer xử lý.
- **Lưu trữ dạng commit log**: Mô hình lưu trữ của Kafka dựa trên commit log, trong đó message được lưu theo thứ tự được tạo ra. Log immutable này bảo đảm toàn vẹn dữ liệu và cung cấp audit trail đáng tin cậy của các event.
- **Exactly once semantics**: Kafka bảo đảm message được giao đúng một lần, ngăn mất mát hoặc trùng lặp. Điều này cốt yếu để giữ độ chính xác và consistency của dữ liệu trong các kịch bản xử lý phức tạp.

*Hình 8.8* minh họa kiến trúc đơn giản hóa của Apache Kafka.

![Hình 8.8. Kiến trúc Apache Kafka đơn giản hóa](images/08-event-driven-architecture/fig-08.jpg)

*Hình 8.8. Kiến trúc Apache Kafka đơn giản hóa*

Sơ đồ cho cái nhìn tổng quan đơn giản về kiến trúc Apache Kafka, làm nổi bật tương tác giữa producer, topic, partition và các consumer instance. Topic có ba partition: partition 0, 1 và 2. Mỗi partition duy trì một chuỗi message có thứ tự, với offset bắt đầu từ không.

Khi producer gửi message mà không chỉ định partition, Kafka tự động xác định partition bằng chiến lược dựng sẵn. Nếu có key, Kafka gán các message cùng key vào cùng partition, giữ được thứ tự. Nếu không có key, Kafka dùng cách round-robin để phân phối message đều giữa các partition. Ngoài ra, Kafka cho phép logic partitioning tùy chỉnh khi cần. Cách này bảo đảm load balancing và nhất quán thứ tự message ở nơi cần thiết.

Consumer group là tập các instance service cùng chung một group ID. Trong một consumer group, mỗi partition của topic được cấp cho đúng một consumer instance. Nếu có ba instance service trong cùng consumer group và ba partition, mỗi instance được gán một partition, bảo đảm mỗi message trong partition chỉ được một instance tiêu thụ. Nếu một instance bị down, Kafka tự động gán lại các partition của instance đó cho các instance còn hoạt động trong group, bảo đảm tiếp tục xử lý mà không trùng lặp.

Giờ đã hiểu Kafka là gì, hãy khám phá Spring for Apache Kafka.

### Khám phá Spring for Apache Kafka

**Spring for Apache Kafka** là một dự án Spring tích hợp liền mạch ứng dụng Spring với Apache Kafka. Nó xây trên mô hình lập trình Spring quen thuộc, cung cấp các abstraction và cấu hình giúp đơn giản hóa việc phát triển Kafka producer và consumer. Với Spring for Apache Kafka, chúng ta dễ dàng tạo, cấu hình và quản lý messaging dựa trên Kafka trong ứng dụng Spring Boot, dùng các annotation như `@KafkaListener` để tiêu thụ message và `KafkaTemplate` để tạo message.

Framework này cũng tích hợp với các module Spring khác như Spring Retry, Spring Transaction và Spring Boot Actuator, mang lại các tính năng mạnh như xử lý lỗi, retry, chuyển đổi message và thu thập metric. Nhờ dependency injection, cấu hình khai báo và API nhất quán, Spring for Apache Kafka giúp chúng ta tập trung vào business logic, giảm boilerplate code và bảo đảm separation of concerns rõ ràng trong kiến trúc hướng event.

### Thiết kế các chức năng mới

Trước khi hiện thực các tính năng mới, hãy thiết kế kiến trúc cho ứng dụng đấu giá trực tuyến. *Hình 8.9* minh họa kiến trúc ứng dụng đấu giá trực tuyến, gồm auction service và escrow service mới được thêm.

![Hình 8.9. Kiến trúc đấu giá trực tuyến](images/08-event-driven-architecture/fig-09.jpg)

*Hình 8.9. Kiến trúc đấu giá trực tuyến*

Hãy phác thảo kiến trúc ứng dụng đấu giá trực tuyến:

- Client chỉ tương tác với gateway services, là điểm vào duy nhất và định tuyến request đến tới downstream service phù hợp
- Khi khởi động, các service được đăng ký vào discovery services (Eureka)
- Các service lấy cấu hình từ configuration services
- Auction services xử lý các lượt đặt giá và giao tiếp với escrow services bằng message qua Kafka, message broker

Khi kiến trúc ứng dụng đã được xác định, giờ chúng ta chuyển sang luồng đặt giá. *Hình 8.10* minh họa quy trình end-to-end khi người dùng đặt giá.

![Hình 8.10. Quy trình đặt giá end-to-end](images/08-event-driven-architecture/fig-10.jpg)

*Hình 8.10. Quy trình đặt giá end-to-end*

Hãy xem lại quy trình đặt giá từ đầu đến cuối:

1. Người dùng thêm một giá đặt trong phiên đấu giá qua API của auction services.
2. API của auction services lưu giá đặt với trạng thái `PENDING` vào database.
3. API của auction services publish một event vào Kafka topic tên `bids-topic`. Message này chứa `bidId`, `userId`, `auctionId`, `amount` và `createdAt`.
4. API của auction services trả về cho người dùng, báo rằng giá của họ đã được đặt.
5. API của escrow services lắng nghe Kafka topic `bids-topic`. Khi có message mới, nó kiểm tra xem người dùng có đủ tiền trong tài khoản escrow không.
6. API của escrow services xem xét số dư của người dùng cùng tổng số tiền các giá đặt họ đang giữ chỗ (reserved). Giá đặt được chấp nhận nếu tổng tiền các giá đã giữ chỗ cộng giá hiện tại nhỏ hơn hoặc bằng số dư của người dùng. Ngược lại, nó bị từ chối.
7. Sau đó API của escrow services phát một event mới vào Kafka topic `escrows-topic`. Event này gồm trạng thái cho biết giá đặt được chấp nhận hay bị từ chối.
8. API của auction services lắng nghe Kafka topic `escrows-topic`. Khi nhận message, trạng thái giá đặt được cập nhật trong bảng bid.
9. API của auction services thông báo cho người dùng.

Với thiết kế chi tiết này, chúng ta đã sẵn sàng chuyển từ lập kế hoạch sang thực thi. Đã đến lúc viết code cho các service mới, bảo đảm tuân theo các hướng dẫn kiến trúc và tận dụng best practice để xây dựng giải pháp mở rộng được, đáng tin cậy và hiệu quả. Giai đoạn code này sẽ biến kiến trúc thành hiện thực, cho phép các tính năng nâng cao mang giá trị đến người dùng và hỗ trợ thành công lâu dài của nền tảng.

#### Hiện thực auction services

Để tạo auction services, ta có thể dùng **Spring Initializr**. Các dependency cho API của auction services giống các dự án khác, chẳng hạn API của user services. Khác biệt duy nhất là phải thêm dependency Spring for Apache Kafka, như đoạn code sau:

```xml
<dependency>
  <groupId>org.springframework.kafka</groupId>
  <artifactId>spring-kafka</artifactId>
</dependency>
```

Dependency `spring-kafka` cho phép tích hợp liền mạch giữa ứng dụng Spring và Apache Kafka. Nó hỗ trợ tạo và tiêu thụ Kafka message, cùng các tính năng như serialization, deserialization, listener container và xử lý lỗi, khiến nó thiết yếu để hiện thực giao tiếp hướng event giữa các service trong ứng dụng đấu giá trực tuyến.

Đoạn code sau trình bày controller xử lý việc đặt giá:

```java
@RequestMapping("/v1/bids")
public class BidController {
  @PostMapping
  public BidResponse create(
      @RequestBody BidRequest bidRequest) {
    Bid bid = BidMapper.INSTANCE.map(bidRequest);
    bidRequest.setCreatedAt(bidRequest.getCreatedAt());
    Bid bid1 = createBidUseCase.execute(bid);
    return BidMapper.INSTANCE.map(bid1);
  }
```

Để nhận request đặt giá, class `BidController` công bố một REST endpoint tại `/v1/bids` qua thao tác `POST`. Đây là điểm vào để người dùng đặt giá. Method này ủy quyền logic tạo giá đặt cho `createBidUseCase.execute`, khởi động quy trình đặt giá.

Đoạn code sau định nghĩa class `BidDatasource`, hiện thực interface `BidRepository`:

```java
public class BidDatasource implements BidRepository {
  private final BidProducer bidProducer;
  @Override
  public Bid save(Bid bid) {
    BidEntity bidentity = BidMapper.INSTANCE.toEntity(bid);
    bidentity.setStatus(BidStatus.PENDING.name());
    Bid bidSaved = BidMapper.INSTANCE.map(
      bidJpaRepository.save(bidentity));
    bidProducer.placeBid(bidSaved);
    return bidSaved;
  }
}
```

Method `save` của class `BidDatasource` điều phối business logic liên quan đến giá đặt. Nó lưu giá đặt với trạng thái `PENDING` và publish event qua `BidProducer`, khởi động luồng đặt giá bất đồng bộ. Đoạn code sau trình bày class `BidProducer`:

```java
@Slf4j
@Component
public class BidProducer {
  private final KafkaTemplate<String, Bid> kafkaTemplate;
  private static final String BIDS_TOPIC = "bids-topic";
  private static final String KEY_BIDS_TOPIC = "key-bids";
  …
  public void placeBid(Bid bid) {
    log.info("Place bid: {}", bid);
    kafkaTemplate.send(BIDS_TOPIC, KEY_BIDS_TOPIC, bid);
    log.info("Bid {} sent to bids topic to validate user funds!", bid.getId());
  }
}
```

Class `BidProducer` chịu trách nhiệm publish các event liên quan đến giá đặt vào Kafka, cho phép các service khác, chẳng hạn escrow service, xử lý bất đồng bộ. Nó đóng vai trò event producer trong auction service, gửi message giá đặt vào Kafka topic `bids-topic`.

`KafkaTemplate<K, V>` là abstraction mức cao để tương tác với Kafka, trong đó `K` là kiểu key của message và `V` là kiểu value của message, ở đây là `String` cho key và đối tượng `Bid` cho payload. Nó lo serialization, partitioning, retry và xử lý lỗi, đơn giản hóa các thao tác Kafka.

Trong method `placeBid`, hàm `kafkaTemplate.send` được dùng để gửi message `bid` vào Kafka topic `bids-topic` với key `key-bids`. Nó bất đồng bộ, nghĩa là message được gửi tới Kafka broker theo kiểu non-blocking. Nó không chờ consumer nào xử lý message. Cách messaging tách rời này cho phép các service giữ được sự cô lập và scale độc lập trong khi vẫn tham gia một workflow hướng event lớn hơn.

Đoạn code sau là cấu hình Kafka cho producer trong `application.properties`:

```properties
spring.kafka.bootstrap-servers = localhost:9092
spring.kafka.producer.key-serializer = org.apache.kafka.common.serialization.StringSerializer
spring.kafka.producer.value-serializer = org.springframework.kafka.support.serializer.JsonSerializer
spring.kafka.producer.properties.spring.json.add.type.headers = false
```

Property `spring.kafka.bootstrap-servers` chỉ định (các) Kafka broker mà producer sẽ kết nối.

Property `spring.kafka.producer.key-serializer` định nghĩa class serializer cho key của message. Vì Kafka message gồm key và value, thiết lập này bảo đảm key được serialize thành chuỗi mã hóa UTF-8. Điều này cần thiết vì Kafka nhận byte, và property này cho producer biết cách chuyển key kiểu `String` sang dạng byte.

Property `spring.kafka.producer.value-serializer` chỉ định class serializer cho value của message. Ở đây, `JsonSerializer` do Spring for Apache Kafka cung cấp chuyển đối tượng Java sang định dạng JSON trước khi gửi tới Kafka. Điều này tạo khả năng tương tác và giúp service khác dễ tiêu thụ hơn.

Property `spring.kafka.producer.properties.spring.json.add.type.headers` tắt việc thêm thông tin kiểu class Java (`__TypeId__`) vào header của Kafka message. Mặc định, `JsonSerializer` đính kèm metadata này để giúp consumer deserialize đối tượng. Tuy nhiên, đặt nó thành `false` tránh được các vấn đề deserialization tiềm ẩn ở consumer, khiến định dạng message gọn hơn và dễ tương tác hơn.

Giờ hãy hiện thực API của escrow services, tập trung vào việc xử lý các message đến từ Kafka với vai trò consumer.

#### Hiện thực escrow services

Để thiết lập dự án escrow services, ta có thể dùng Spring Initializr. Cấu trúc và dependency của nó giống API của auction services, gồm cả dependency `spring-Kafka` để tiêu thụ message.

Đoạn code sau là class `BidConsumer`, chịu trách nhiệm lắng nghe `Bid`:

```java
@Component
public class BidConsumer {
  private final EscrowProducer escrowProducer;
  private final GetUserEscrowBalanceUseCase
    getUserEscrowBalanceUseCase;
  private final GetUserEscrowReservationsUseCase
    getUserEscrowReservationsUseCase;
  private final CreateEscrowTransationUseCase
    createEscrowTransationUseCase;
  @KafkaListener(topics = "bids-topic", groupId = "escrow-group")
  public void bidConsumer(BidEvent bidEvent) {
    BigDecimal balance =
      getUserEscrowBalanceUseCase.execute(
        bidEvent.getUserId());
    BigDecimal totalFundReserved =
      getUserEscrowReservationsUseCase.execute(
        bidEvent.getUserId());
    EscrowTransaction escrowTransaction = new
      EscrowTransaction( null, bidEvent.getAuctionId(),
        bidEvent.getId(),bidEvent.getUserId(),
        bidEvent.getAmount(), null,
        bidEvent.getCreatedAt());
    if(balance.compareTo(totalFundReserved.add(
        bidEvent.getAmount())) >= 0){
      bidEvent.setStatus(BidStatus.ACCEPTED.name());
      escrowTransaction.setStatus(
        EscrowStatus.RESERVED.name());
    } else{
      bidEvent.setStatus(BidStatus.REJECTED.name());
      escrowTransaction.setStatus(
        EscrowStatus.REJECTED.name());
    }
    createEscrowTransationUseCase.execute(
      EscrowTransactionMapper.INSTANCE.map(escrowEvent));
    escrowProducer.placeEscrow(escrowEvent);
  }
}
```

Class `BidConsumer` chịu trách nhiệm xử lý các Kafka message đến liên quan đến event đặt giá. Nó tận dụng annotation `@KafkaListener` của Spring for Apache Kafka để định nghĩa method consumer, cho phép tích hợp liền mạch với Kafka topic.

Annotation `@KafkaListener` đăng ký method `bidConsumer` vào Kafka topic `bids-topic` dưới consumer group `escrow-group`. Consumer group cho phép nhiều instance của escrow service tiêu thụ message từ topic song song, đồng thời bảo đảm mỗi message chỉ được một instance xử lý một lần. Kafka quản lý việc phân phối message giữa các consumer trong cùng group, cho phép horizontal scalability và fault tolerance. Nếu một consumer instance bị down, Kafka tự động gán lại partition của nó cho các consumer còn hoạt động trong group, duy trì việc xử lý liên tục. Mỗi khi có message được publish vào topic này, Spring for Apache Kafka tự động deserialize payload thành đối tượng `BidEvent` và gọi method.

Khi nhận đối tượng `BidEvent`, method trước hết lấy dữ liệu tài chính của người dùng bằng cách gọi `GetUserEscrowBalanceUseCase` để lấy số dư khả dụng và `GetUserEscrowReservationsUseCase` để tính tổng số tiền đã giữ chỗ trong escrow. Sau đó nó thực hiện logic kiểm tra tiền bằng cách so số dư khả dụng với tổng của các khoản giữ chỗ hiện tại và giá đặt mới. Nếu người dùng đủ tiền, giá đặt được chấp nhận; ngược lại, nó bị từ chối. Kết quả kiểm tra, `ACCEPTED` hoặc `REJECTED`, được đóng gói trong `EscrowEvent`, rồi được map sang domain entity `EscrowTransaction` và lưu bằng `CreateEscrowTransationUseCase`. Cuối cùng, method dùng `EscrowProducer` để publish `EscrowEvent` ngược vào Kafka topic `escrows-topic`, cho phép auction service xử lý kết quả tương ứng.

Giờ hãy xem cấu hình cần thiết cho Kafka consumer. Đoạn sau nêu các thiết lập bắt buộc trong `application.properties`:

```properties
spring.kafka.consumer.group-id = escrow-group
spring.kafka.consumer.key-deserializer = org.apache.kafka.common.serialization.StringDeserializer
spring.kafka.consumer.value-deserializer = org.springframework.kafka.support.serializer.ErrorHandlingDeserializer
spring.kafka.consumer.properties.spring.deserializer.value.delegate.class = org.springframework.kafka.support.serializer.JsonDeserializer
spring.kafka.consumer.properties.spring.json.value.default.type = com.packtpub.escrowservices.adapter.transportlayers.restapi.dto.event.BidEvent
spring.kafka.consumer.properties.spring.json.trusted.packages = *
```

Khối cấu hình này dùng Spring for Apache Kafka để thiết lập Kafka consumer trong API của escrow services.

Property `spring.kafka.consumer.group-id` định nghĩa ID của consumer group. Mọi instance cùng ID này tạo thành một group và phối hợp tiêu thụ message, bảo đảm mỗi message chỉ được xử lý một lần trong mỗi group.

Property `spring.kafka.consumer.key-deserializer` chỉ định key của Kafka message sẽ được deserialize thành kiểu `String`.

Property `spring.kafka.consumer.value-deserializer` định nghĩa một deserializer bọc ngoài (wrapper) để xử lý lỗi tốt hơn. Nó bắt các exception deserialization và chuyển chúng sang cơ chế có thể phục hồi thay vì làm hỏng toàn bộ listener container.

Property `spring.kafka.consumer.properties.spring.deserializer.value.delegate.class` cho biết việc deserialize thực sự được ủy quyền cho `JsonDeserializer`, thành phần chuyển payload JSON thành đối tượng Java.

Property `spring.kafka.consumer.properties.spring.json.value.default.type` đặt kiểu class đích để deserialize payload JSON. Ở đây, Kafka sẽ deserialize message đến thành class `BidEvent`.

Property `spring.kafka.consumer.properties.spring.json.trusted.packages` cho phép deserialize class từ bất kỳ package nào. Điều này cần thiết vì lý do bảo mật, do Spring for Apache Kafka mặc định hạn chế deserialization. Ký tự đại diện (`*`) nghĩa là mọi package đều được tin cậy.

Các property này cấu hình một Kafka consumer vững chắc, lắng nghe message, xử lý lỗi deserialization êm thấm và bảo đảm tiêu thụ message type-safe với `BidEvent`.

Vì `BidProducer` trong API của auction services và `BidConsumer` trong API của escrow services đã bao quát các khía cạnh cốt lõi của messaging trong kiến trúc này, minh họa cách tạo và tiêu thụ event bằng Spring Kafka, chúng ta sẽ không đi vào chi tiết hiện thực của `EscrowProducer` trong API của escrow services hay `EscrowConsumer` trong API của auction services. Các component này theo cùng nguyên tắc messaging hướng event đã giải thích, và cấu trúc, cấu hình của chúng giống những gì đã trình bày.

Giờ các service mới đã sẵn sàng, đã đến lúc kiểm thử và xác nhận giao tiếp cùng business logic hoạt động đúng như mong đợi.

### Thực hiện kiểm thử việc đặt giá

Khi các tính năng mới của ứng dụng đã sẵn sàng, chúng ta tiến hành các bước kiểm thử:

1. Chạy Dockerfile trong `ch8/docker-resources/database` và `ch8/docker-resources/kafka` để thiết lập database và Kafka.
2. Chạy các service theo thứ tự sau: `service-discovery-services`, `configuration-services`, `gateway-services`, `authentication-services`, `user-services`, `auction-services`, rồi `escrow-services`. Có nhiều service, nhưng đó là vì dự án của chúng ta đang tiến hóa.
3. Import Postman collection trong thư mục `ch8/postman`. Chạy request tên `AUTH - LOGIN ADMIN` để lấy token.
4. Trong request tên `BID – CREATE`, chọn tab **Authorization**, chọn **Bearer Token** cho **Auth Type**, và thêm token đã sinh. Sau đó chạy request hai lần. Đoạn JSON sau là payload của request, cho biết auction ID, user ID và số tiền đặt. Lưu ý rằng chúng ta đang dùng event notification pattern. Event mang thông tin tối thiểu, tức là chỉ có các ID:

```json
{
  "auctionId": "1",
  "userId": 1,
  "amount": 600.00
}
```

Người dùng có ID `1` có số tiền 1,000.00 đã đăng ký trong tài khoản escrow. Do đó, request đầu tiên sẽ chạy hết quy trình, và console của auction service sẽ in `Bid accepted!` Request thứ hai sẽ bị từ chối vì tổng các giá đã giữ chỗ sẽ là 1,200.00, lớn hơn số tiền 1,000.00 của người dùng. *Hình 8.11* cho thấy console của auction service với các request.

![Hình 8.11. Console của API auction services](images/08-event-driven-architecture/fig-11.jpg)

*Hình 8.11. Console của API auction services*

*Hình 8.12* hiển thị output console của escrow services trong quá trình xử lý giá đặt.

![Hình 8.12. Console của API escrow services](images/08-event-driven-architecture/fig-12.jpg)

*Hình 8.12. Console của API escrow services*

Hình này cho thấy luồng đặt giá bên trong escrow service. Sau khi `BidConsumer` tiêu thụ event đặt giá, `EscrowProducer` publish một event chứa kết quả phân tích tiền của người dùng vào một Kafka topic, cho phép auction service tiêu thụ và hành động theo đó.

> **Lưu ý**
>
> *Để xem message trong các Kafka topic, bạn có thể tải công cụ client* **Offset Explorer** *từ* **https://kafkatool.com/download.html***.*
>
> *Kafka cũng cung cấp các công cụ CLI gốc như* `kafka-console-consumer.sh` *và* `kafka-console-producer.sh` *để kiểm thử và debug nhanh ngay từ terminal.*

Khi kết thúc phần hiện thực auction services và escrow services, cần nhấn mạnh architectural pattern dẫn dắt tương tác của chúng. Tuy trông như thiết lập producer-consumer đơn giản, nó thực ra kết hợp publish-subscribe và event notification pattern. Quan trọng nhất, nó tuân theo Saga orchestration pattern.

Trong quy trình này, auction service khởi tạo một distributed transaction mỗi khi người dùng đặt giá. Sau đó escrow service kiểm tra người dùng có đủ tiền không và gửi phản hồi. Dựa trên phản hồi này, auction service chấp nhận hoặc từ chối giá đặt, dẫn dắt toàn bộ luồng transaction. Điều này đặt auction service vào vai orchestrator và escrow service vào vai bên tham gia.

Khác với cách tiếp cận choreography, nơi các service phản ứng độc lập với event, auction service điều phối tương tác này. Nó chờ phản hồi của escrow service trước khi quyết định về giá đặt.

Có thể dễ dàng nâng cấp hệ thống bằng message inbox và outbox pattern để tăng data consistency. Các pattern đã bàn trước đó giúp bảo đảm publish và xử lý event đáng tin cậy, khiến kiến trúc vững chắc và fault-tolerant hơn.

## Tóm tắt

Chương này khám phá event-driven architecture, nhấn mạnh bản chất bất đồng bộ và lợi ích của nó với các hệ thống phần mềm hiện đại, đặc biệt trong môi trường microservices. Chương bàn về các component cốt lõi của event-driven architecture, như producer, event, event broker và consumer, cùng vai trò của chúng trong việc đạt loose coupling và scalability.

Chương cũng đề cập các nguyên lý căn bản về event, gồm các đặc tính như immutability, tính thời gian và tính mô tả. Chương cũng bàn về các loại event khác nhau (simple, composite, domain và system event), thiết yếu để thiết kế hệ thống hướng event hiệu quả. Chương khám phá các pattern trong hệ thống hướng event, như publish-subscribe, event notification, event-carried state transfer, message inbox và outbox, và Saga, giải thích khi nào dùng chúng và các trade-off đi kèm.

Ngoài ra, chương đưa ra một case study thực hành về hệ thống đấu giá trực tuyến dùng Spring for Apache Kafka. Bằng cách hiện thực producer và consumer với Kafka làm broker và áp dụng các pattern như Saga orchestration, chúng ta đã minh họa cách xây dựng các service mở rộng được và có resilience. Bằng cách kết hợp các khái niệm nền tảng với hướng dẫn thực hành hiện thực event-driven architecture, chương này đã trang bị cho bạn kiến thức xây dựng hệ thống mở rộng được, có resilience bằng event-driven architecture.

Trong ***Chương 9***, *Pipe-and-Filter and Serverless Architecture,* chúng ta sẽ khám phá serverless architecture, tập trung vào serverless function và hiện thực một service cảnh báo bằng Spring Cloud Function. Chúng ta cũng sẽ khám phá Pipe and Filter architecture dùng Spring Batch để xử lý batch hiệu quả.

## Câu hỏi

1. Event-driven architecture là gì, và vì sao nó thường được dùng trong ứng dụng hiện đại?
2. Các đặc tính chính của event trong event-driven architecture là gì?
3. Publish-subscribe pattern là gì, và nó hoạt động ra sao trong event-driven architecture?
4. Event-carried state transfer pattern khác event notification pattern như thế nào?
5. Apache Kafka đóng vai trò gì trong việc hiện thực event-driven architecture, đặc biệt trong bối cảnh case study của chương?
6. Các component chính dùng để tạo và tiêu thụ message trong Spring Kafka là gì?
