# Chương 10. Ứng dụng event-driven và function

Chương này gồm các nội dung

- Hiểu kiến trúc event-driven
- Dùng RabbitMQ làm message broker
- Triển khai function bằng Spring Cloud Function
- Xử lý event bằng Spring Cloud Stream
- Produce và consume event bằng Spring Cloud Stream

Ở các chương trước, chúng ta đã làm việc trên một hệ thống gồm các ứng dụng phân tán tương tác theo pattern request/response, một kiểu giao tiếp đồng bộ. Bạn đã thấy cách thiết kế tương tác theo cả hai lối imperative và reactive. Trong trường hợp đầu, thread xử lý sẽ bị block, chờ response từ một thao tác I/O. Trong trường hợp sau, thread không phải chờ. Response, khi nhận được, sẽ được bất kỳ thread nào đang rảnh xử lý bất đồng bộ.

Dù mô hình lập trình reactive cho phép bạn subscribe vào producer và xử lý dữ liệu đến một cách bất đồng bộ, tương tác giữa hai ứng dụng vẫn là đồng bộ. Ứng dụng thứ nhất (client) gửi request đến ứng dụng thứ hai (server) và mong nhận được response trong thời gian ngắn. Client xử lý response thế nào (imperative hay reactive) là chi tiết implementation, không ảnh hưởng đến bản thân tương tác. Dù sao đi nữa, vẫn có một response được mong đợi sẽ đến.

Ứng dụng cloud native nên được loosely coupled. Chuyên gia microservices Sam Newman chỉ ra một số loại coupling khác nhau, gồm coupling về *implementation*, *deployment* và *temporal* (thời gian). Hãy xét[1] hệ thống Polar Bookshop mà chúng ta đã xây dựng đến nay.

Ta có thể thay đổi implementation của bất kỳ ứng dụng nào mà không phải sửa các ứng dụng khác. Ví dụ, có thể viết lại Catalog Service theo mô hình reactive mà không ảnh hưởng đến Order Service. Bằng cách dùng service interface như REST API, ta giấu đi các chi tiết implementation, cải thiện loose coupling. Mọi ứng dụng đều deploy độc lập được. Chúng không bị ràng buộc, giúp giảm rủi ro và tăng sự linh hoạt. Tuy nhiên, nếu nghĩ về cách các ứng dụng đã xây dựng tương tác với nhau, bạn sẽ nhận ra chúng cần các thành phần khác của hệ thống phải khả dụng. Order Service cần Catalog Service để bảo đảm người dùng đặt sách thành công. Chúng ta biết lỗi xảy ra liên tục, nên đã áp dụng nhiều chiến lược để bảo đảm resilience ngay cả khi gặp nghịch cảnh, hoặc ít nhất bảo đảm chức năng suy giảm một cách nhẹ nhàng (graceful degradation). Đó là hệ quả của *temporal coupling*: Order Service và Catalog Service cần khả dụng cùng lúc để đáp ứng yêu cầu của hệ thống.

Kiến trúc event-driven mô tả các hệ thống phân tán tương tác bằng cách *produce* và *consume* event. Tương tác là bất đồng bộ, giải quyết vấn đề temporal coupling. Chương này trình bày những điều cơ bản về kiến trúc event-driven và event broker. Sau đó bạn sẽ học cách triển khai business logic theo mô hình lập trình functional với Spring Cloud Function. Cuối cùng, bạn sẽ dùng Spring Cloud Stream để expose các function thành message channel qua RabbitMQ, xây dựng ứng dụng event-driven theo mô hình publisher/subscriber (pub/sub).

> **Lưu ý**
>
> Mã nguồn các ví dụ trong chương này nằm trong thư mục Chapter10/10-begin, Chapter10/10-intermediate và Chapter10/10-end, chứa trạng thái ban đầu, trung gian và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 10.1 Kiến trúc event-driven

Event (sự kiện) là một điều đã xảy ra. Đó là việc đáng quan tâm diễn ra trong hệ thống, như một thay đổi state, và event có thể đến từ nhiều nguồn. Chương này tập trung vào ứng dụng, nhưng event hoàn toàn có thể xảy ra ở thiết bị IoT, cảm biến hay mạng. Khi một event xảy ra, các bên quan tâm có thể được thông báo. Việc thông báo event thường được thực hiện qua message, là biểu diễn dữ liệu của event.

Trong kiến trúc event-driven, ta xác định *event producer* và *event consumer*. Producer là thành phần phát hiện event và gửi thông báo. Consumer là thành phần được thông báo khi một event cụ thể xảy ra. Producer và consumer không biết nhau và hoạt động độc lập. Producer gửi thông báo event bằng cách publish một message vào channel do event broker vận hành; broker chịu trách nhiệm thu thập và định tuyến message đến consumer. Consumer được broker thông báo khi event xảy ra và có thể hành động dựa trên nó.

Producer và consumer có coupling tối thiểu khi dùng một broker tự đảm nhận việc xử lý và phân phối event. Đặc biệt, chúng được tách rời về thời gian, vì tương tác là bất đồng bộ. Consumer có thể lấy và xử lý message bất kỳ lúc nào mà không ảnh hưởng gì đến producer.

Trong mục này, bạn sẽ học những điều căn bản về các mô hình event-driven và cách chúng giúp xây dựng ứng dụng resilient hơn, loosely coupled hơn trên cloud.

#### 10.1.1 Hiểu các mô hình event-driven

Kiến trúc event-driven có thể dựa trên hai mô hình chính:

- *Publisher/subscriber (pub/sub)*: Mô hình này dựa trên subscription. Producer publish event, và event được gửi đến mọi subscriber để consume. Event không thể phát lại sau khi đã được nhận, nên consumer mới tham gia sẽ không lấy được các event trong quá khứ.
- *Event streaming*: Trong mô hình này, event được ghi vào log. Producer publish event khi chúng xảy ra, và tất cả được lưu theo thứ tự. Consumer không subscribe vào chúng, mà có thể đọc từ bất kỳ vị trí nào trong event stream. Ở mô hình này, event có thể phát lại. Client có thể tham gia bất kỳ lúc nào và nhận mọi event trong quá khứ.

Trong kịch bản cơ bản, consumer nhận và xử lý event khi chúng đến. Với các use case đặc thù như pattern matching, chúng cũng có thể xử lý một chuỗi event trong một time window. Trong mô hình event streaming, consumer còn có thêm khả năng xử lý các event stream. Cốt lõi của kiến trúc event-driven là các platform có thể xử lý và định tuyến event. Ví dụ, RabbitMQ là lựa chọn phổ biến cho mô hình pub/sub. Apache Kafka là platform mạnh mẽ cho xử lý event stream.

Mô hình event streaming rất hấp dẫn và ngày càng phổ biến, nhờ nhiều công nghệ phát triển trong vài năm qua cho phép bạn xây dựng các data pipeline thời gian thực. Tuy nhiên, đó là một mô hình phức tạp, xứng đáng có riêng một cuốn sách mới dạy được hiệu quả. Trong chương này, tôi sẽ trình bày mô hình pub/sub.

Trước khi phân tích mô hình này kỹ hơn, tôi sẽ định nghĩa một số yêu cầu cho hệ thống Polar Bookshop, và chúng ta sẽ dùng chúng làm phương tiện để khám phá kiến trúc event-driven với mô hình pub/sub.

#### 10.1.2 Dùng mô hình pub/sub

Trong hệ thống Polar Bookshop, chúng ta cần triển khai một giải pháp event-driven để các ứng dụng khác nhau giao tiếp bất đồng bộ với nhau đồng thời giảm coupling giữa chúng. Yêu cầu như sau:

- Khi một đơn hàng được chấp nhận:
  - Order Service phải thông báo event này cho các consumer quan tâm.
  - Dispatcher Service phải thực thi logic nào đó để điều phối gửi đơn hàng (dispatch).
- Khi một đơn hàng đã được dispatch:
  - Dispatcher Service phải thông báo cho các consumer quan tâm đến event đó.
  - Order Service phải cập nhật trạng thái đơn hàng trong cơ sở dữ liệu.

Nếu để ý, có lẽ bạn đã thấy yêu cầu không chỉ rõ Order Service phải thông báo cho ứng dụng nào khi đơn hàng được tạo. Trong ví dụ của chúng ta, chỉ ứng dụng mới Dispatcher Service quan tâm đến các event đó. Tuy vậy, sau này có thể thêm nhiều ứng dụng subscribe vào event tạo đơn hàng. Cái hay của thiết kế này là bạn có thể phát triển hệ thống phần mềm và thêm ứng dụng mới mà hoàn toàn không ảnh hưởng đến các ứng dụng hiện có. Ví dụ, bạn có thể thêm một Mail Service gửi email cho người dùng mỗi khi đơn hàng của họ được chấp nhận, mà Order Service thậm chí không hề biết đến nó.

Loại tương tác này nên là bất đồng bộ và có thể được mô hình hóa bằng mô hình pub/sub. Hình 10.1 minh họa tương tác và mô tả ba luồng: chấp nhận, dispatch và cập nhật đơn hàng. Chúng được tách rời về thời gian và thực thi bất đồng bộ. Có lẽ bạn sẽ nhận thấy các thao tác lưu dữ liệu vào cơ sở dữ liệu và produce event có cùng số thứ tự bước. Đó là vì chúng thuộc cùng một unit of work (một *transaction*), như tôi sẽ giải thích sau trong chương.

![Hình 10.1. Order Service và Dispatcher Service giao tiếp bất đồng bộ qua event do RabbitMQ thu thập và phân phối](images/10-event-driven-applications-and-functions/fig-01.png)

*Hình 10.1. Order Service và Dispatcher Service giao tiếp bất đồng bộ và gián tiếp bằng cách produce và consume event được một event broker (RabbitMQ) thu thập và phân phối.*

Trong phần còn lại của chương, bạn sẽ học một số công nghệ và pattern có thể dùng để triển khai thiết kế event-driven này cho Polar Bookshop. RabbitMQ sẽ là event-processing platform chịu trách nhiệm thu thập, định tuyến và phân phối message đến consumer. Hình 10.2 làm nổi bật phần event-driven của hệ thống Polar Bookshop sau khi đưa vào ứng dụng Dispatcher Service và RabbitMQ.

![Hình 10.2. Order Service và Dispatcher Service giao tiếp bất đồng bộ dựa trên event do RabbitMQ phân phối](images/10-event-driven-applications-and-functions/fig-02.png)

*Hình 10.2. Trong hệ thống Polar Bookshop, Order Service và Dispatcher Service giao tiếp bất đồng bộ dựa trên event do RabbitMQ phân phối.*

Mục tiếp theo sẽ giới thiệu các khái niệm cơ bản của RabbitMQ, giao thức của nó, và cách chạy nó trong môi trường local.

### 10.2 Message broker với RabbitMQ

Một hệ thống messaging cần hai thứ chính: message broker và giao thức. Advanced Message Queuing Protocol (AMQP) bảo đảm khả năng tương tác giữa các platform và việc giao message đáng tin cậy. Nó đã được dùng rộng rãi trong các kiến trúc hiện đại, và phù hợp với cloud, nơi ta cần resilience, loose coupling và scalability. RabbitMQ là message broker mã nguồn mở phổ biến, dựa trên AMQP và cung cấp messaging bất đồng bộ linh hoạt, deployment phân tán và monitoring. Các phiên bản RabbitMQ gần đây còn bổ sung tính năng event streaming.

Spring hỗ trợ rộng rãi các giải pháp messaging được dùng nhiều nhất. Bản thân Spring Framework có sẵn hỗ trợ cho API Java Message Service (JMS). Dự án Spring AMQP (https://spring.io/projects/spring-amqp) thêm hỗ trợ cho giao thức messaging này và cung cấp tích hợp với RabbitMQ. Apache Kafka là một công nghệ khác ngày càng được dùng nhiều trong vài năm qua, chẳng hạn để triển khai pattern event sourcing hoặc xử lý stream thời gian thực. Dự án Spring for Apache Kafka (https://spring.io/projects/spring-kafka) cung cấp tích hợp đó.

Mục này trình bày các khía cạnh căn bản của giao thức AMQP và RabbitMQ, message broker mà chúng ta sẽ dùng để triển khai messaging trong hệ thống Polar Bookshop. Về phía ứng dụng, ta sẽ dùng Spring Cloud Stream, cung cấp tích hợp thuận tiện và vững chắc với RabbitMQ nhờ dựa vào dự án Spring AMQP.

#### 10.2.1 Hiểu AMQP cho hệ thống messaging

Khi dùng một giải pháp dựa trên AMQP như RabbitMQ, các tác nhân tham gia tương tác có thể được phân loại như sau:

- *Producer*: Thực thể gửi message (publisher)
- *Consumer*: Thực thể nhận message (subscriber)
- *Message broker*: Middleware nhận message từ producer và định tuyến chúng đến consumer

Hình 10.3 minh họa tương tác giữa các tác nhân. Xét về giao thức, ta cũng có thể nói broker là *server*, còn producer và consumer là *client*.

![Hình 10.3. Trong AMQP, broker nhận message từ producer và định tuyến đến consumer](images/10-event-driven-applications-and-functions/fig-03.png)

*Hình 10.3. Trong AMQP, broker nhận message từ producer và định tuyến chúng đến consumer.*

> **Lưu ý**
>
> RabbitMQ ban đầu được phát triển để hỗ trợ AMQP, nhưng nó cũng hỗ trợ các giao thức khác, gồm STOMP, MQTT, và cả WebSockets để giao message qua HTTP. Từ phiên bản 3.9, nó còn hỗ trợ event streaming.

Mô hình messaging của AMQP dựa trên *exchange* và *queue*, như minh họa ở hình 10.4. Producer gửi message đến một exchange. RabbitMQ tính toán queue nào sẽ nhận một bản sao của message theo một quy tắc routing cho trước. Consumer đọc message từ queue.

![Hình 10.4. Producer publish vào exchange, consumer subscribe vào queue](images/10-event-driven-applications-and-functions/fig-04.png)

*Hình 10.4. Producer publish message đến một exchange. Consumer subscribe vào queue. Exchange định tuyến message đến queue theo một thuật toán routing.*

Giao thức quy định rằng một message gồm các attribute và một payload, như ở hình 10.5. AMQP định nghĩa sẵn một số attribute, nhưng bạn có thể thêm attribute riêng để truyền thông tin cần thiết cho việc định tuyến message đúng cách. Payload phải có kiểu binary và ngoài ra không có ràng buộc nào khác.

![Hình 10.5. Một AMQP Message gồm các attribute và payload](images/10-event-driven-applications-and-functions/fig-05.png)

*Hình 10.5. Một AMQP Message gồm các attribute và một payload.*

Giờ bạn đã biết những điều cơ bản về AMQP, hãy đưa RabbitMQ vào hoạt động.

#### 10.2.2 Dùng RabbitMQ cho giao tiếp publish/subscribe

RabbitMQ, trên nền AMQP, cung cấp một giải pháp đơn giản mà hiệu quả để triển khai tương tác publish/subscribe, đúng loại ta muốn thiết lập giữa Order Service và Dispatcher Service. Ngoài bản thân chức năng, điều thiết yếu là phải tìm những thuộc tính tôi đã bàn ở các chương trước cho hệ thống cloud và data service, gồm resilience, high availability và data replication. RabbitMQ cung cấp tất cả. Ví dụ, nó có delivery acknowledgment, clustering, monitoring, queue durability và replication. Hơn nữa, nhiều cloud provider cung cấp tích hợp với các dịch vụ RabbitMQ được quản lý (managed).

Lúc này, bạn sẽ chạy RabbitMQ dưới dạng container trên máy local. Trước tiên, bảo đảm Docker Engine đang chạy. Sau đó mở file docker-compose.yml trong repository `polar-deployment`.

> **Lưu ý**
>
> Nếu chưa làm theo các ví dụ, bạn có thể dùng Chapter10/10-begin/polar-deployment/docker/docker-compose.yml trong mã nguồn đi kèm sách làm điểm khởi đầu.

Trong file docker-compose.yml, thêm một service definition mới dùng image RabbitMQ chính thức (kèm management plugin) và expose nó qua port `5672` (cho AMQP) và `15672` (cho management console). RabbitMQ management plugin tiện cho việc kiểm tra exchange và queue từ giao diện trên trình duyệt.

**Listing 10.1 Định nghĩa container cho RabbitMQ**

```yaml
version: "3.8"
services:
  ...
  polar-rabbitmq:
    image: rabbitmq:3.10-management  ❶
    container_name: polar-rabbitmq
    ports:
      - 5672:5672  ❷
      - 15672:15672  ❸
    volumes:  ❹
      - ./rabbitmq/rabbitmq.conf:/etc/rabbitmq/rabbitmq.conf
```

❶ Image RabbitMQ chính thức có bật management plugin

❷ Port mà RabbitMQ lắng nghe request AMQP

❸ Port expose giao diện quản lý (GUI)

❹ File cấu hình được mount dưới dạng volume

Cấu hình dựa trên một file được mount làm volume, tương tự cách ta đã cấu hình PostgreSQL. Tạo thư mục docker/rabbitmq trong repository `polar-deployment`, và thêm file rabbitmq.conf mới để cấu hình tài khoản mặc định.

**Listing 10.2 Cấu hình tài khoản mặc định của RabbitMQ**

```properties
default_user = user
default_pass = password
```

Tiếp theo, mở cửa sổ Terminal, chuyển đến thư mục chứa file docker-compose.yml, và chạy lệnh sau để khởi động RabbitMQ:

```bash
$ docker-compose up -d polar-rabbitmq
```

Cuối cùng, mở cửa sổ trình duyệt và truy cập http://localhost:15672 để vào RabbitMQ management console. Đăng nhập bằng thông tin đã định nghĩa trong file cấu hình (`user/password`) và khám phá một vòng. Ở các mục sau, bạn sẽ theo dõi được luồng message giữa Order Service và Dispatcher Service trong khu vực Exchanges và Queues của management console.

Khi khám phá xong RabbitMQ management console, bạn có thể tắt nó như sau:

```bash
$ docker-compose down
```

Spring Cloud Stream giúp tích hợp ứng dụng với event broker như RabbitMQ một cách liền mạch. Nhưng trước khi đến đó, ta cần định nghĩa logic xử lý message. Ở mục tiếp theo, bạn sẽ tìm hiểu Spring Cloud Function và cách triển khai business logic của luồng đơn hàng mới theo dạng supplier, function và consumer.

### 10.3 Function với Spring Cloud Function

Oleg Zhurakousky, trưởng dự án Spring Cloud Function và Spring Cloud Stream, thường hỏi khán giả ở các hội nghị câu này: Có tính năng nghiệp vụ nào mà bạn không thể định nghĩa bằng supplier, function và consumer không? Đó là một câu hỏi thú vị và đầy thách thức. Bạn có nghĩ ra cái nào không? Hầu hết yêu cầu phần mềm đều có thể diễn đạt bằng function.

Trước hết, vì sao lại dùng function? Chúng là một mô hình lập trình đơn giản, đồng nhất và portable, hoàn toàn phù hợp với kiến trúc event-driven vốn dựa trên chính các khái niệm này.

Spring Cloud Function khuyến khích triển khai business logic qua function dựa trên các interface chuẩn được Java 8 đưa vào: `Supplier`, `Function` và `Consumer`.

- *Supplier*: Supplier là function chỉ có đầu ra, không có đầu vào. Còn được gọi là *producer*, *publisher* hoặc *source*.
- *Function*: Function có cả đầu vào và đầu ra. Còn được gọi là *processor*.
- *Consumer*: Consumer là function có đầu vào nhưng không có đầu ra. Còn được gọi là *subscriber* hoặc *sink*.

Trong mục này, bạn sẽ học cách Spring Cloud Function hoạt động và cách triển khai business logic qua function.

#### 10.3.1 Dùng mô hình functional trong Spring Cloud Function

Hãy bắt đầu với function bằng cách xét các yêu cầu nghiệp vụ tôi đã liệt kê cho ứng dụng Dispatcher Service. Mỗi khi một đơn hàng được chấp nhận, Dispatcher Service chịu trách nhiệm đóng gói và dán nhãn đơn hàng, rồi thông báo cho các bên quan tâm (ở đây là Order Service) khi đơn hàng đã được dispatch. Để đơn giản, hãy giả sử cả hai hành động *pack* (đóng gói) và *label* (dán nhãn) đều do chính ứng dụng thực hiện, và ta sẽ xem cách triển khai business logic bằng function trước khi nghĩ đến framework.

Hai hành động cần thực hiện khi dispatch một đơn hàng có thể được biểu diễn thành function:

- Function *pack* nhận định danh của một đơn hàng đã được chấp nhận làm đầu vào, đóng gói đơn hàng (trong ví dụ, việc xử lý được biểu diễn bằng một log message), và trả về định danh đơn hàng làm đầu ra, sẵn sàng để dán nhãn.
- Function *label* nhận định danh của một đơn hàng đã đóng gói làm đầu vào, dán nhãn đơn hàng (trong ví dụ, việc xử lý được biểu diễn bằng một log message), và trả về định danh đơn hàng làm đầu ra, hoàn tất việc dispatch.

Kết hợp tuần tự hai function này cho ta implementation đầy đủ của business logic cho Dispatcher Service, như ở hình 10.6.

![Hình 10.6. Business logic của Dispatcher Service là tổ hợp của hai function pack và label](images/10-event-driven-applications-and-functions/fig-06.png)

*Hình 10.6. Business logic của Dispatcher Service được triển khai dưới dạng tổ hợp của hai function: pack và label.*

Hãy xem ta có thể triển khai các function này thế nào và Spring Cloud Function mang lại gì.

*KHỞI TẠO DỰ ÁN SPRING CLOUD FUNCTION*

Bạn có thể khởi tạo dự án Dispatcher Service từ Spring Initializr ([https://start.spring.io](https://start.spring.io/)) và lưu kết quả vào một Git repository mới tên `dispatcher-service`. Các tham số khởi tạo được minh họa ở hình 10.7.

![Hình 10.7. Các tham số để khởi tạo dự án Dispatcher Service](images/10-event-driven-applications-and-functions/fig-07.png)

*Hình 10.7. Các tham số để khởi tạo dự án Dispatcher Service*

> **Mẹo**
>
> Trong thư mục `begin` của chương này, bạn sẽ thấy một lệnh `curl` có thể chạy trong cửa sổ Terminal. Lệnh này tải về một file zip chứa toàn bộ code cần để bắt đầu, không phải tự sinh trên website Spring Initializr.

Phần `dependencies` thu được trong file build.gradle trông như sau:

```groovy
dependencies {
  implementation 'org.springframework.boot:spring-boot-starter'
  implementation 'org.springframework.cloud:spring-cloud-function-context'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
```

Các dependency chính là

- *Spring Boot* (`org.springframework.boot:spring-boot-starter`): Cung cấp các library cơ bản của Spring Boot và auto-configuration.
- *Spring Cloud Function* (`org.springframework.cloud:spring-cloud-function-context`): Cung cấp các library Spring Cloud Function, khuyến khích và hỗ trợ triển khai business logic bằng function.
- *Spring Boot Test* (`org.springframework.boot:spring-boot-starter-test`): Cung cấp nhiều library và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được tự động đưa vào mọi dự án Spring Boot.

Tiếp theo, đổi tên file application.properties được sinh tự động thành application.yml, và cấu hình server port cùng tên ứng dụng. Hiện tại, ứng dụng chưa chứa web server. Dù vậy, ta vẫn cấu hình số port của server vì nó sẽ được dùng khi thêm khả năng monitoring cho ứng dụng ở Chương 13.

**Listing 10.3 Cấu hình server và tên ứng dụng**

```yaml
server:
  port: 9003  ❶
spring:
  application:
    name: dispatcher-service  ❷
```

❶ Port mà embedded web server sẽ dùng

❷ Tên của ứng dụng

Tiếp theo, hãy xem cách triển khai business logic bằng function.

*TRIỂN KHAI BUSINESS LOGIC BẰNG FUNCTION*

Business logic có thể được triển khai theo cách chuẩn bằng interface `Function` của Java. Không cần đến Spring.

Trước hết xét function *pack*. Đầu vào của function cần cung cấp định danh của một đơn hàng đã được chấp nhận trước đó. Ta có thể mô hình hóa dữ liệu này bằng một DTO đơn giản.

Trong package `com.polarbookshop.dispatcherservice`, tạo record `OrderAcceptedMessage` để chứa định danh đơn hàng.

**Listing 10.4 DTO biểu diễn event đơn hàng được chấp nhận**

```java
package com.polarbookshop.dispatcherservice;

public record OrderAcceptedMessage (  ❶
  Long orderId
){}
```

❶ DTO chứa định danh đơn hàng dưới dạng field kiểu Long

> **Lưu ý**
>
> Mô hình hóa event là một chủ đề rất thú vị, vượt ra ngoài Spring và cần vài chương mới trình bày được thấu đáo. Nếu muốn tìm hiểu thêm, tôi khuyên bạn đọc các bài sau của Martin Fowler: “Focusing on Events” (https://martinfowler.com/eaaDev/EventNarrative.html); “Domain Event” (https://martinfowler.com/eaaDev/DomainEvent.html); và “What do you mean by ‘Event-Driven’?” (https://martinfowler.com/articles/201701-event-driven.html), tất cả trên blog [MartinFowler.com](http://martinfowler.com/) của ông.

Đầu ra của function có thể đơn giản là định danh của đơn hàng đã đóng gói, biểu diễn bằng object `Long`.

Giờ đầu vào và đầu ra đã rõ, đến lúc định nghĩa function. Tạo class mới `DispatchingFunctions`, và thêm method `pack()` để triển khai việc đóng gói đơn hàng dưới dạng function.

**Listing 10.5 Triển khai hành động “pack” dưới dạng function**

```java
package com.polarbookshop.dispatcherservice;

import java.util.function.Function;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class DispatchingFunctions {
  private static final Logger log =
    LoggerFactory.getLogger(DispatchingFunctions.class);

  public Function<OrderAcceptedMessage, Long> pack() {  ❶
    return orderAcceptedMessage -> {  ❷
      log.info("The order with id {} is packed.",
        orderAcceptedMessage.orderId());
      return orderAcceptedMessage.orderId();  ❸
    };
  }
}
```

❶ Function triển khai business logic đóng gói đơn hàng

❷ Nhận một object OrderAcceptedMessage làm đầu vào.

❸ Trả về định danh đơn hàng (Long) làm đầu ra

Bạn có thể thấy listing này chỉ có code Java chuẩn. Tôi cố gắng đưa ra các ví dụ thực tế trong sách, nên có thể bạn thắc mắc chuyện gì đang xảy ra ở đây. Trong trường hợp này, tôi quyết định tập trung vào những khía cạnh cốt yếu của việc dùng mô hình lập trình functional trong một ứng dụng event-driven. Bên trong function, bạn có thể thêm bất kỳ logic xử lý nào tùy ý. Điều quan trọng ở đây là contract mà function cung cấp, tức signature của nó: đầu vào và đầu ra. Sau khi định nghĩa điều đó, bạn được tự do triển khai function theo nhu cầu. Tôi có thể đưa ra implementation thực tế hơn cho function này, nhưng xét mục tiêu của chương thì nó không thêm được gì giá trị. Nó thậm chí không cần là code dựa trên Spring. Và trong ví dụ này thì đúng là không: đó là code Java thuần.

Spring Cloud Function có khả năng quản lý các function được định nghĩa theo nhiều cách, miễn là chúng tuân theo các interface Java chuẩn `Function`, `Supplier` và `Consumer`. Bạn có thể làm cho Spring Cloud Function biết đến function của mình bằng cách đăng ký chúng làm bean. Hãy làm vậy cho function `pack()` bằng cách đánh annotation `@Configuration` cho class `DispatchingFunctions` và `@Bean` cho method.

**Listing 10.6 Cấu hình function làm bean**

```java
@Configuration  ❶
public class DispatchingFunctions {
  private static final Logger log =
    LoggerFactory.getLogger(DispatchingFunctions.class);

  @Bean  ❷
  public Function<OrderAcceptedMessage, Long> pack() {
    return orderAcceptedMessage -> {
      log.info("The order with id {} is packed.",
        orderAcceptedMessage.orderId());
      return orderAcceptedMessage.orderId();
    };
  }
}
```

❶ Function được định nghĩa trong một configuration class.

❷ Function được định nghĩa là bean có thể được Spring Cloud Function phát hiện và quản lý.

Như bạn sẽ thấy sau, function đăng ký làm bean được framework Spring Cloud Function bổ sung thêm các tính năng. Cái hay là bản thân business logic không biết gì về framework bao quanh. Bạn có thể phát triển nó độc lập và test nó mà không phải bận tâm đến các vấn đề liên quan đến framework.

*DÙNG FUNCTION IMPERATIVE VÀ REACTIVE*

Spring Cloud Function hỗ trợ cả code imperative lẫn reactive, nên bạn được tự do triển khai function bằng các reactive API như `Mono` và `Flux`. Bạn cũng có thể trộn lẫn. Để làm ví dụ, hãy triển khai function *label* bằng Project Reactor. Đầu vào của function là định danh của một đơn hàng đã được đóng gói, biểu diễn bằng object `Long`. Đầu ra là định danh của đơn hàng đã được dán nhãn, đồng nghĩa quá trình dispatch hoàn tất. Ta có thể mô hình hóa dữ liệu này bằng một DTO đơn giản, như đã làm với `OrderAcceptedMessage`.

Trong package `com.polarbookshop.dispatcherservice`, tạo record `OrderDispatchedMessage` để chứa định danh của đơn hàng đã dispatch.

**Listing 10.7 DTO biểu diễn event đơn hàng đã được dispatch**

```java
package com.polarbookshop.dispatcherservice;

public record OrderDispatchedMessage (  ❶
  Long orderId
){}
```

❶ DTO chứa định danh đơn hàng dưới dạng field kiểu Long

Giờ đầu vào và đầu ra đã rõ, đến lúc định nghĩa function. Mở class `DispatchingFunctions` và thêm method `label()` để triển khai việc dán nhãn đơn hàng dưới dạng function. Vì muốn nó là reactive, cả đầu vào lẫn đầu ra đều được bọc trong publisher `Flux`.

**Listing 10.8 Triển khai hành động “label” dưới dạng function**

```java
package com.polarbookshop.dispatcherservice;

import java.util.function.Function;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import reactor.core.publisher.Flux;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DispatchingFunctions {
  private static final Logger log =
    LoggerFactory.getLogger(DispatchingFunctions.class);

  ...

  @Bean
  public Function<Flux<Long>, Flux<OrderDispatchedMessage>> label() {
    return orderFlux -> orderFlux.map(orderId -> {
      log.info("The order with id {} is labeled.", orderId);
      return new OrderDispatchedMessage(orderId);
    });
  }
}
```

❶ Function triển khai business logic dán nhãn đơn hàng

❷ Nhận định danh đơn hàng (Long) làm đầu vào.

❸ Trả về một OrderDispatchedMessage làm đầu ra

Chúng ta vừa triển khai xong cả hai function, giờ hãy xem cách kết hợp và sử dụng chúng.

#### 10.3.2 Kết hợp và tích hợp function: REST, serverless và data stream

Việc triển khai business logic cho Dispatcher Service gần như đã xong. Ta vẫn cần một cách để kết hợp (compose) hai function. Theo yêu cầu, dispatch một đơn hàng gồm hai bước thực thi tuần tự: `pack()` trước rồi đến `label()`.

Java có sẵn tính năng kết hợp tuần tự các object `Function` bằng toán tử `andThen()` hoặc `compose()`. Vấn đề là bạn chỉ dùng được chúng khi kiểu đầu ra của function thứ nhất trùng với kiểu đầu vào của function thứ hai. Spring Cloud Function đưa ra giải pháp cho vấn đề đó và cho phép bạn kết hợp function liền mạch nhờ chuyển đổi kiểu trong suốt, kể cả giữa function imperative và reactive như những cái ta đã định nghĩa ở trên.

Kết hợp function với Spring Cloud đơn giản chỉ là định nghĩa một property trong file application.yml (hoặc application.properties). Mở file application.yml trong dự án Dispatcher Service, và cấu hình Spring Cloud Function để quản lý và kết hợp function `pack()` và `label()` như sau.

**Listing 10.9 Khai báo các function do Spring Cloud quản lý**

```yaml
spring:
  cloud:
    function:
      definition: pack|label  ❶
```

❶ Định nghĩa function do Spring Cloud Function quản lý

Property `spring.cloud.function.definition` cho phép bạn khai báo những function muốn Spring Cloud Function quản lý và tích hợp, tạo ra một data flow cụ thể. Ở mục trước, ta đã triển khai hai function cơ bản `pack()` và `label()`. Giờ ta có thể chỉ cho Spring Cloud Function dùng chúng làm khối xây dựng và tạo ra một function mới từ sự kết hợp của hai cái đó.

Trong ứng dụng serverless, như loại được thiết kế để deploy lên FaaS platform (chẳng hạn AWS Lambda, Azure Functions, Google Cloud Functions hoặc Knative), thường mỗi ứng dụng chỉ định nghĩa một function. Định nghĩa cloud function có thể ánh xạ một-một đến một function khai báo trong ứng dụng, hoặc bạn có thể dùng toán tử *pipe* (`|`) để kết hợp các function thành một data flow. Nếu cần định nghĩa nhiều function, bạn có thể dùng ký tự chấm phẩy (`;`) làm dấu phân cách thay vì pipe (`|`).

Tóm lại, bạn chỉ cần triển khai các function Java chuẩn, rồi có thể cấu hình Spring Cloud Function dùng chúng nguyên trạng hoặc sau khi kết hợp. Framework sẽ lo phần còn lại, gồm cả việc chuyển đổi trong suốt kiểu đầu vào và đầu ra để có thể kết hợp. Hình 10.8 minh họa việc kết hợp function.

![Hình 10.8. Kết hợp các function có kiểu đầu vào và đầu ra khác nhau, trộn cả kiểu imperative và reactive](images/10-event-driven-applications-and-functions/fig-08.png)

*Hình 10.8. Bạn có thể kết hợp các function có kiểu đầu vào và đầu ra khác nhau, và trộn cả kiểu imperative lẫn reactive. Spring Cloud Function sẽ xử lý trong suốt mọi chuyển đổi kiểu.*

Đến đây hẳn bạn đang thắc mắc dùng các function này thế nào. Đó là phần tôi thích nhất. Một khi bạn đã định nghĩa function, framework có thể expose chúng theo nhiều cách tùy nhu cầu. Ví dụ, Spring Cloud Function có thể tự động expose các function định nghĩa trong `spring.cloud.function.definition` thành REST endpoint. Sau đó bạn có thể đóng gói ứng dụng, deploy lên một FaaS platform như Knative, và thế là xong: bạn đã có ứng dụng Spring Boot serverless đầu tiên. Đó là việc ta sẽ làm ở Chương 16 khi xây dựng ứng dụng serverless. Hoặc bạn có thể dùng một trong các adapter do framework cung cấp để đóng gói ứng dụng và deploy lên AWS Lambda, Azure Functions hoặc Google Cloud Functions. Hoặc bạn có thể kết hợp nó với Spring Cloud Stream và bind function vào message channel trong một event broker như RabbitMQ hay Kafka.

Trước khi khám phá việc tích hợp với RabbitMQ bằng Spring Cloud Stream, tôi muốn chỉ cho bạn cách test riêng các function và tổ hợp của chúng. Một khi business logic đã được triển khai dưới dạng function và được test, ta có thể chắc rằng nó sẽ hoạt động y như nhau, dù được kích hoạt bởi REST endpoint hay event notification.

#### 10.3.3 Viết integration test với @FunctionalSpringBootTest

Với mô hình lập trình functional, ta có thể triển khai business logic bằng Java chuẩn và viết unit test bằng JUnit mà không bị framework ảnh hưởng. Ở tầng đó không có code Spring, chỉ có Java thuần. Khi đã bảo đảm từng function hoạt động, bạn sẽ muốn viết một số integration test để kiểm chứng hành vi tổng thể của ứng dụng khi các function được Spring Cloud Function xử lý và expose theo cách bạn cấu hình.

Spring Cloud Function cung cấp annotation `@FunctionalSpringBootTest` để bạn thiết lập context cho integration test. Khác với unit test, bạn không muốn gọi trực tiếp function mà muốn nhờ framework cung cấp nó cho bạn. Mọi function do framework quản lý đều truy cập được qua `FunctionCatalog`, một object đóng vai trò function registry. Function mà framework đưa ra không chỉ chứa implementation bạn viết; nó được bổ sung các tính năng của Spring Cloud Function, như chuyển đổi kiểu trong suốt và kết hợp function. Hãy xem nó hoạt động thế nào.

Trước tiên, bạn cần thêm test dependency Reactor Test vào file build.gradle, vì một phần business logic được triển khai bằng Reactor. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 10.10 Thêm dependency Reactor Test trong Dispatcher Service**

```groovy
dependencies {
  ...
  testImplementation 'io.projectreactor:reactor-test'
}
```

Sau đó, trong thư mục src/test/java của dự án Dispatcher Service, tạo class mới `DispatchingFunctionsIntegrationTests`. Bạn có thể viết integration test riêng cho từng function, nhưng thú vị hơn là kiểm chứng hành vi của function kết hợp, `pack()` + `label()`, do Spring Cloud Function cung cấp.

**Listing 10.11 Integration test cho một tổ hợp function**

```java
package com.polarbookshop.dispatcherservice;

import java.util.function.Function;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Flux;
import reactor.test.StepVerifier;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.function.context.FunctionCatalog;
import org.springframework.cloud.function.context.test.FunctionalSpringBootTest;

@FunctionalSpringBootTest
class DispatchingFunctionsIntegrationTests {

  @Autowired
  private FunctionCatalog catalog;

  @Test
  void packAndLabelOrder() {
    Function<OrderAcceptedMessage, Flux<OrderDispatchedMessage>>
      packAndLabel = catalog.lookup(
       Function.class,
        "pack|label");  ❶
    long orderId = 121;

    StepVerifier.create(packAndLabel.apply(
       new OrderAcceptedMessage(orderId)  ❷
      ))
      .expectNextMatches(dispatchedOrder ->  ❸
        dispatchedOrder.equals(new OrderDispatchedMessage(orderId)))
      .verifyComplete();
  }
}
```

❶ Lấy function kết hợp từ FunctionCatalog

❷ Định nghĩa một OrderAcceptedMessage, là đầu vào của function

❸ Assert rằng đầu ra của function là object OrderDispatchedMessage như mong đợi

Cuối cùng, mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Dispatcher Service, và chạy test:

```bash
$ ./gradlew test --tests DispatchingFunctionsIntegrationTests
```

Loại integration test này bảo đảm cloud function đã định nghĩa hoạt động đúng, độc lập với cách nó được expose. Trong mã nguồn đi kèm sách, bạn sẽ thấy bộ autotest rộng hơn (Chapter10/10-intermediate/dispatcher-service).

Function là cách đơn giản mà hiệu quả để triển khai business logic và giao các mối quan tâm hạ tầng cho framework. Ở mục tiếp theo, bạn sẽ học cách bind function vào message channel trên RabbitMQ bằng Spring Cloud Stream.

### 10.4 Xử lý message với Spring Cloud Stream

Những nguyên tắc dẫn dắt framework Spring Cloud Function cũng có trong Spring Cloud Stream. Ý tưởng là bạn, với tư cách lập trình viên, chịu trách nhiệm về business logic, còn framework lo các mối quan tâm hạ tầng như cách tích hợp message broker.

Spring Cloud Stream là framework để xây dựng ứng dụng scalable, event-driven và streaming. Nó được xây dựng trên Spring Integration, cung cấp tầng giao tiếp với message broker; Spring Boot, cung cấp auto-configuration cho việc tích hợp middleware; và Spring Cloud Function, để produce, xử lý và consume event. Spring Cloud Stream dựa vào các tính năng native của từng message broker, nhưng cũng cung cấp một abstraction để bảo đảm trải nghiệm liền mạch, độc lập với middleware bên dưới. Ví dụ, các tính năng như consumer group và partition (native trong Apache Kafka) không có trong RabbitMQ, nhưng bạn vẫn dùng được nhờ framework cung cấp chúng.

Tính năng tôi thích nhất của Spring Cloud Stream là bạn chỉ cần thả một dependency vào một dự án như Dispatcher Service là các function được tự động bind vào một message broker bên ngoài. Phần hay nhất? Bạn không phải sửa code nào trong ứng dụng, chỉ sửa cấu hình trong application.yml hoặc application.properties. Ở các phiên bản trước của framework, phải dùng các annotation riêng để khớp business logic với các component của Spring Cloud Stream. Giờ thì hoàn toàn trong suốt.

Framework hỗ trợ tích hợp với RabbitMQ, Apache Kafka, Kafka Streams và Amazon Kinesis. Ngoài ra còn có các tích hợp do đối tác bảo trì cho Google PubSub, Solace PubSub+, Azure Event Hubs và Apache RocketMQ.

Mục này trình bày cách expose function kết hợp mà ta đã định nghĩa trong Dispatcher Service qua các message channel trong RabbitMQ.

#### 10.4.1 Cấu hình tích hợp với RabbitMQ

Spring Cloud Stream dựa trên một vài khái niệm cốt yếu:

- *Destination binder*: Component cung cấp tích hợp với các hệ thống messaging bên ngoài, như RabbitMQ hay Kafka
- *Destination binding*: Cầu nối giữa các thực thể của hệ thống messaging bên ngoài, như queue và topic, với các producer và consumer do ứng dụng cung cấp
- *Message*: Cấu trúc dữ liệu mà producer và consumer của ứng dụng dùng để giao tiếp với destination binder, và qua đó với các hệ thống messaging bên ngoài

Cả ba đều do framework xử lý. Phần lõi của ứng dụng, tức business logic, không biết gì về hệ thống messaging bên ngoài. Destination binder chịu trách nhiệm cho ứng dụng giao tiếp với message broker bên ngoài, gồm mọi vấn đề đặc thù của nhà cung cấp. Các binding được framework tự động cấu hình, nhưng bạn vẫn có thể cung cấp cấu hình riêng cho phù hợp nhu cầu, như ta sẽ làm với Dispatcher Service. Hình 10.9 trình bày mô hình một ứng dụng Spring Boot dùng Spring Cloud Stream.

![Hình 10.9. Destination binder tích hợp với hệ thống messaging bên ngoài và thiết lập message channel](images/10-event-driven-applications-and-functions/fig-09.png)

*Hình 10.9. Trong Spring Cloud Stream, destination binder cung cấp tích hợp với các hệ thống messaging bên ngoài và thiết lập message channel với chúng.*

Một khi đã định nghĩa business logic của ứng dụng dưới dạng function, và đã cấu hình Spring Cloud Function quản lý chúng (như ta làm với Dispatcher Service), bạn có thể expose các function qua message broker bằng cách thêm dependency vào dự án binder Spring Cloud Stream dành riêng cho broker muốn dùng. Tôi sẽ chỉ cách làm việc với RabbitMQ cho cả message channel đầu vào lẫn đầu ra, nhưng bạn cũng có thể bind vào nhiều hệ thống messaging trong cùng một ứng dụng.

*TÍCH HỢP RABBITMQ VỚI SPRING*

Trước tiên, mở file build.gradle của dự án Dispatcher Service (dispatcher-service), và thay dependency Spring Cloud Function bằng RabbitMQ binder cho Spring Cloud Stream. Vì Spring Cloud Function đã nằm sẵn trong Spring Cloud Stream, bạn không cần thêm nó tường minh. Bạn cũng có thể bỏ dependency Spring Boot Starter, vốn cũng đã nằm trong dependency Spring Cloud Stream. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 10.12 Cập nhật dependency trong Dispatcher Service**

```groovy
dependencies {
  implementation 'org.springframework.cloud:spring-cloud-stream-binder-rabbit'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
  testImplementation 'io.projectreactor:reactor-test'
}
```

Tiếp theo, mở file application.yml và thêm cấu hình sau cho việc tích hợp RabbitMQ. Port, username và password là những giá trị ta đã định nghĩa trong Docker Compose (listing 10.1 và 10.2).

**Listing 10.13 Cấu hình tích hợp RabbitMQ**

```yaml
spring:
  rabbitmq:
    host: localhost
    port: 5672
    username: user
    password: password
    connection-timeout: 5s
```

Vậy là xong. Nếu chạy Dispatcher Service, bạn sẽ thấy nó đã hoạt động hoàn hảo mà không cần cấu hình thêm. Spring Cloud Stream sẽ tự sinh và cấu hình các binding đến exchange và queue trong RabbitMQ.

Điều đó rất tuyệt để khởi động nhanh, nhưng có lẽ bạn sẽ muốn thêm cấu hình riêng để tùy biến hành vi cho kịch bản production. Mục sau sẽ chỉ cách làm, vẫn không phải sửa code nào trong business logic. Tuyệt chưa?

#### 10.4.2 Bind function vào message channel

Bắt đầu với Spring Cloud Stream rất đơn giản, nhưng có khả năng bị lẫn lộn giữa các khái niệm có tên giống nhau. Trong ngữ cảnh message broker và Spring Cloud Stream, thuật ngữ *binding* và các biến thể của nó được dùng rất nhiều và có thể gây hiểu nhầm. Hình 10.10 cho thấy tất cả các thực thể liên quan.

![Hình 10.10. Binding thiết lập message channel giữa ứng dụng và message broker](images/10-event-driven-applications-and-functions/fig-10.png)

*Hình 10.10. Trong Spring Cloud Stream, binding thiết lập message channel giữa ứng dụng và message broker.*

Spring Cloud Stream cung cấp cho ứng dụng Spring Boot một *destination binder* tích hợp với hệ thống messaging bên ngoài. Binder cũng chịu trách nhiệm thiết lập các kênh giao tiếp giữa producer và consumer của ứng dụng với các thực thể của hệ thống messaging (exchange và queue đối với RabbitMQ). Các kênh giao tiếp này gọi là *destination binding*, là cầu nối giữa ứng dụng và broker.

*Destination binding* có thể là kênh đầu vào hoặc kênh đầu ra. Mặc định, Spring Cloud Stream ánh xạ mỗi binding (cả đầu vào lẫn đầu ra) đến một exchange trong RabbitMQ (chính xác hơn là *topic exchange*). Hơn nữa, với mỗi input binding, nó bind một queue vào exchange tương ứng. Đó là queue mà consumer nhận và xử lý event. Thiết lập này cung cấp toàn bộ phần đấu nối để triển khai kiến trúc event-driven theo mô hình pub/sub.

Trong các mục sau, tôi sẽ nói thêm về destination binding trong Spring Cloud Stream và mối liên hệ của chúng với exchange và queue trong RabbitMQ.

*HIỂU VỀ DESTINATION BINDING*

Như bạn thấy ở hình 10.10, destination binding là abstraction biểu diễn cầu nối giữa ứng dụng và broker. Khi dùng mô hình lập trình functional, Spring Cloud Stream sinh một input binding cho mỗi function nhận dữ liệu đầu vào, và một output binding cho mỗi function trả dữ liệu đầu ra. Mỗi binding được gán một tên logic theo quy ước sau:

- Input binding: `<functionName>` + `-in-` + `<index>`
- Output binding: `<functionName>` + `-out-` + `<index>`

Trừ khi bạn dùng partition (ví dụ với Kafka), phần `<index>` của tên luôn là `0`. `<functionName>` được tính từ giá trị của property `spring.cloud.function.definition`. Với một function đơn lẻ, ánh xạ là một-một. Ví dụ, nếu trong Dispatcher Service chỉ có một function tên `dispatch`, binding tương ứng sẽ tên là `dispatch-in-0` và `dispatch-out-0`. Thực tế ta dùng function kết hợp (`pack|label`), nên tên binding được sinh bằng cách ghép tên của mọi function tham gia tổ hợp:

- Input binding: `packlabel-in-0`
- Output binding: `packlabel-out-0`

Các tên này chỉ có ý nghĩa khi cấu hình bản thân binding trong ứng dụng. Chúng như định danh duy nhất để bạn tham chiếu đến một binding cụ thể và áp cấu hình tùy biến. Lưu ý rằng các tên này chỉ tồn tại trong Spring Cloud Stream; chúng là tên logic. RabbitMQ không biết gì về chúng.

*CẤU HÌNH DESTINATION BINDING*

Mặc định, Spring Cloud Stream dùng tên binding để sinh tên cho exchange và queue trong RabbitMQ, nhưng trong kịch bản production, có lẽ bạn sẽ muốn quản lý chúng tường minh vì nhiều lý do. Ví dụ, rất có thể cả exchange lẫn queue đã tồn tại sẵn trên production. Bạn cũng sẽ muốn kiểm soát các tùy chọn của exchange và queue, như durability hay thuật toán routing.

Với Dispatcher Service, tôi sẽ chỉ cách cấu hình input binding và output binding. Lúc khởi động, Spring Cloud Stream sẽ kiểm tra các exchange và queue liên quan đã tồn tại trong RabbitMQ chưa. Nếu chưa, nó sẽ tạo chúng theo cấu hình của bạn.

Hãy bắt đầu bằng việc định nghĩa các destination name dùng để đặt tên exchange và queue trong RabbitMQ. Trong dự án Dispatcher Service, cập nhật file application.yml như sau.

**Listing 10.14 Cấu hình binding của Cloud Stream và destination trong RabbitMQ**

```yaml
spring:
  cloud:
    function:
      definition: pack|label
    stream:
      bindings:  ❶
        packlabel-in-0:  ❷
          destination: order-accepted  ❸
          group: ${spring.application.name}  ❹
        packlabel-out-0:  ❺
          destination: order-dispatched  ❻
```

❶ Phần cấu hình destination binding

❷ Input binding

❸ Tên thực tế tại broker mà binder bind vào (exchange trong RabbitMQ)

❹ Consumer group quan tâm đến destination (trùng tên ứng dụng)

❺ Output binding

❻ Tên thực tế tại broker mà binder bind vào (exchange trong RabbitMQ)

Output binding (`packlabel-out-0`) sẽ được ánh xạ đến exchange `order-dispatched` trong RabbitMQ. Input binding (`packlabel-in-0`) sẽ được ánh xạ đến exchange `order-accepted` và queue `order-accepted.dispatcher-service` trong RabbitMQ. Nếu chúng chưa tồn tại trong RabbitMQ, binder sẽ tạo. Chiến lược đặt tên queue (`<destination>`.`<group>`) gồm một tham số gọi là *consumer group*.

Ý tưởng *consumer group* được mượn từ Kafka và rất hữu ích. Trong mô hình pub/sub chuẩn, mọi consumer đều nhận một bản sao của message gửi đến queue mà chúng subscribe. Điều đó tiện khi nhiều ứng dụng khác nhau cần xử lý message. Nhưng trong bối cảnh cloud native, nơi nhiều instance của một ứng dụng chạy đồng thời để scale và resilience, đó lại là vấn đề. Nếu có nhiều instance Dispatcher Service, bạn không muốn một đơn hàng được tất cả chúng dispatch. Điều đó sẽ gây lỗi và state không nhất quán.

Consumer group giải quyết vấn đề. Mọi consumer trong cùng một group dùng chung một subscription. Do đó, mỗi message đến queue mà chúng subscribe chỉ được một consumer xử lý. Giả sử ta có hai ứng dụng (Dispatcher Service và Mail Service) quan tâm đến event đơn hàng được chấp nhận và được deploy nhiều bản sao. Dùng tên ứng dụng để cấu hình consumer group, ta bảo đảm được mỗi event được một instance Dispatcher Service và một instance Mail Service nhận và xử lý, như ở hình 10.11.

![Hình 10.11. Consumer group bảo đảm mỗi message chỉ được một consumer trong group nhận và xử lý](images/10-event-driven-applications-and-functions/fig-11.png)

*Hình 10.11. Consumer group bảo đảm mỗi message chỉ được một consumer trong cùng group nhận và xử lý.*

*KHÁM PHÁ EXCHANGE VÀ QUEUE TRONG RABBITMQ*

Sau khi cấu hình tích hợp với RabbitMQ qua Spring Cloud Stream, đến lúc chạy thử Dispatcher Service.

Trước tiên, khởi động một container RabbitMQ. Mở cửa sổ Terminal, chuyển đến thư mục trong repository `polar-deployment` nơi bạn để file docker-compose.yml (polar-deployment/docker), và chạy lệnh sau:

```bash
$ docker-compose up -d polar-rabbitmq
```

Sau đó mở một cửa sổ Terminal khác, chuyển đến thư mục gốc của dự án Dispatcher Service (dispatcher-service), và chạy ứng dụng như sau:

```bash
$ ./gradlew bootRun
```

Log của ứng dụng đã cho bạn gợi ý về những gì xảy ra, nhưng để hiểu rõ hơn, hãy xem RabbitMQ management console (expose qua port 15672).

Mở cửa sổ trình duyệt và truy cập http://localhost:15672. Thông tin đăng nhập giống như đã định nghĩa trong Docker Compose (`user`/`password`). Sau đó vào phần Exchanges. Hình 10.12 cho thấy danh sách các exchange mặc định do RabbitMQ cung cấp và hai exchange do ứng dụng của ta sinh ra: `order-accepted` và `order-dispatched`. Spring Cloud Stream ánh xạ chúng lần lượt đến binding `packlabel-in-0` và `packlabel-out-0`. Các exchange này là *durable* (ký hiệu bằng biểu tượng `D` trong management console), nghĩa là chúng tồn tại qua lần khởi động lại broker.

![Hình 10.12. Spring Cloud Stream ánh xạ hai destination binding đến hai exchange trong RabbitMQ](images/10-event-driven-applications-and-functions/fig-12.png)

*Hình 10.12. Spring Cloud Stream ánh xạ hai destination binding đến hai exchange trong RabbitMQ.*

Tiếp theo, hãy xem các queue. Trong Dispatcher Service, ta đã cấu hình binding `packlabel-in-0` và một consumer group. Đó là kênh đầu vào duy nhất của ứng dụng, nên kết quả phải là một queue duy nhất. Hãy kiểm chứng. Trong RabbitMQ management console, như minh họa ở hình 10.13, bạn thấy queue durable `order-accepted.dispatcher-service` trong phần Queues.

![Hình 10.13. Spring Cloud Stream ánh xạ mỗi input binding đến một queue, đặt tên theo consumer group](images/10-event-driven-applications-and-functions/fig-13.png)

*Hình 10.13. Spring Cloud Stream ánh xạ mỗi input binding đến một queue, đặt tên theo consumer group đã cấu hình.*

> **Lưu ý**
>
> Không có queue nào được tạo cho binding `packlabel-out-0` vì chưa có consumer nào subscribe vào nó. Sau này bạn sẽ thấy queue được tạo sau khi cấu hình Order Service lắng nghe nó.

Ta có thể kiểm chứng việc tích hợp hoạt động bằng cách gửi thủ công một message đến exchange `order-accepted`. Nếu mọi thứ cấu hình đúng, Dispatcher Service sẽ đọc message từ queue `order-accepted.dispatcher-service`, xử lý nó qua function kết hợp `pack|label`, và cuối cùng gửi đến exchange `order-dispatched`.

Vào lại phần Exchanges, chọn exchange `order-accepted`, và trong panel Publish Message, nhập một object `OrderAcceptedMessage` ở định dạng JSON, như ở hình 10.14. Xong thì bấm nút Publish Message.

![Hình 10.14. Kích hoạt data flow trong Dispatcher Service bằng cách gửi message đến exchange order-accepted](images/10-event-driven-applications-and-functions/fig-14.png)

*Hình 10.14. Bạn có thể kích hoạt data flow trong Dispatcher Service bằng cách gửi một message đến exchange `order-accepted`.*

Trong log của ứng dụng, bạn sẽ thấy các message sau, báo hiệu data flow đã diễn ra đúng:

```text
...c.p.d.DispatchingFunctions: The order with id 394 is packed.
...c.p.d.DispatchingFunctions: The order with id 394 is labeled.
```

Message đầu ra đã được gửi đến exchange `order-dispatched`, nhưng nó không được định tuyến đến queue nào vì chưa có consumer subscribe. Ở phần cuối chương, ta sẽ hoàn thiện luồng bằng cách định nghĩa một supplier trong Order Service để publish message đến exchange `order-accepted` mỗi khi đơn hàng được chấp nhận, và một consumer để đọc message từ queue `order-dispatched` mỗi khi đơn hàng được dispatch. Nhưng trước hết, hãy thêm vài test để kiểm chứng tích hợp với binder của Spring Cloud Stream.

Trước khi tiếp tục, dừng tiến trình ứng dụng bằng Ctrl-C và dừng container RabbitMQ bằng `docker-compose down`.

#### 10.4.3 Viết integration test với test binder

Như tôi đã nhấn mạnh nhiều lần, toàn bộ triết lý của Spring Cloud Function và Spring Cloud Stream là giữ cho business logic của ứng dụng trung lập với hạ tầng và middleware. Sau khi định nghĩa các function `pack()` và `label()` ban đầu, tất cả những gì ta làm chỉ là cập nhật dependency trong Gradle và sửa cấu hình trong application.yml.

Nên có unit test bao phủ business logic, độc lập với framework. Nhưng cũng đáng thêm vài integration test để bao phủ hành vi của ứng dụng trong bối cảnh Spring Cloud Stream. Bạn nên tắt các integration test đã viết trước đó trong class `DispatchingFunctionsIntegrationTests`, vì giờ bạn muốn test việc tích hợp với hệ thống messaging bên ngoài.

Framework cung cấp một binder dành riêng cho việc viết integration test tập trung vào business logic thay vì middleware. Hãy xem nó hoạt động thế nào, lấy Dispatcher Service làm ví dụ.

> **Lưu ý**
>
> Test binder do Spring Cloud Stream cung cấp nhằm kiểm chứng cấu hình và việc tích hợp đúng với một destination binder không phụ thuộc công nghệ. Nếu muốn test ứng dụng với một broker cụ thể (trong trường hợp của ta là RabbitMQ), bạn có thể dựa vào Testcontainers, như đã học ở chương trước. Tôi để phần đó cho bạn làm bài tập.

Trước tiên, thêm dependency đến test binder trong file build.gradle của dự án Dispatcher Service. Khác với các dependency ta đã dùng đến nay, test binder đòi hỏi cú pháp phức tạp hơn để đưa vào. Để biết thêm thông tin, xem tài liệu Spring Cloud Stream (https://spring.io/projects/spring-cloud-stream). Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 10.15 Thêm dependency cho test binder trong Dispatcher Service**

```groovy
dependencies {
  ...
  testImplementation("org.springframework.cloud:spring-cloud-stream") {
    artifact {
      name = "spring-cloud-stream"
      extension = "jar"
      type ="test-jar"
      classifier = "test-binder"
    }
  }
}
```

Tiếp theo, tạo class mới `FunctionsStreamIntegrationTests` để test. Việc thiết lập test gồm ba bước:

1. Import class `TestChannelBinderConfiguration` cung cấp cấu hình cho test binder.
2. Inject một bean `InputDestination` đại diện cho input binding `packlabel-in-0` (mặc định, vì nó là cái duy nhất).
3. Inject một bean `OutputDestination` đại diện cho output binding `packlabel-out-0` (mặc định, vì nó là cái duy nhất).

Data flow dựa trên các object `Message` (từ package `org.springframework.messaging`). Khi chạy ứng dụng, framework lo việc chuyển đổi kiểu một cách trong suốt cho bạn. Tuy nhiên, trong loại test này, bạn cần cung cấp object `Message` tường minh. Bạn có thể dùng `MessageBuilder` để tạo message đầu vào, và dùng tiện ích `ObjectMapper` để chuyển đổi kiểu từ định dạng binary dùng để lưu message payload trong broker.

**Listing 10.16 Test việc tích hợp với hệ thống messaging bên ngoài**

```java
package com.polarbookshop.dispatcherservice;

import java.io.IOException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.stream.binder.test.InputDestination;
import org.springframework.cloud.stream.binder.test.OutputDestination;
import org.springframework.cloud.stream.binder.test.TestChannelBinderConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.integration.support.MessageBuilder;
import org.springframework.messaging.Message;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestChannelBinderConfiguration.class)  ❶
class FunctionsStreamIntegrationTests {

  @Autowired
  private InputDestination input;  ❷

  @Autowired
  private OutputDestination output;  ❸

  @Autowired
  private ObjectMapper objectMapper;  ❹

  @Test
  void whenOrderAcceptedThenDispatched() throws IOException {
    long orderId = 121;
    Message<OrderAcceptedMessage> inputMessage = MessageBuilder
      .withPayload(new OrderAcceptedMessage(orderId)).build();
    Message<OrderDispatchedMessage> expectedOutputMessage = MessageBuilder
      .withPayload(new OrderDispatchedMessage(orderId)).build();

    this.input.send(inputMessage);  ❺
    assertThat(objectMapper.readValue(output.receive().getPayload(),
      OrderDispatchedMessage.class))
      .isEqualTo(expectedOutputMessage.getPayload());  ❻
  }
}
```

❶ Cấu hình test binder

❷ Đại diện cho input binding packlabel-in-0

❸ Đại diện cho output binding packlabel-out-0

❹ Dùng Jackson để deserialize JSON message payload thành object Java

❺ Gửi một message đến input channel

❻ Nhận và assert một message từ output channel

> **Cảnh báo**
>
> Nếu dùng IntelliJ IDEA, có thể bạn nhận được cảnh báo rằng `InputDestination`, `OutputDestination` và `ObjectMapper` không thể được autowire. Đừng lo. Đó là false positive. Bạn có thể bỏ cảnh báo bằng cách đánh annotation `@SuppressWarnings("SpringJavaInjectionPointsAutowiringInspection")` cho field.

Message broker như RabbitMQ làm việc với dữ liệu binary, nên mọi dữ liệu chảy qua chúng được ánh xạ thành `byte[]` trong Java. Việc chuyển đổi giữa byte và DTO được Spring Cloud Stream xử lý trong suốt. Nhưng cũng giống như với message, trong kịch bản test này ta cần xử lý tường minh khi assert nội dung message nhận được từ output channel.

Sau khi viết integration test, mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Dispatcher Service, và chạy test:

```bash
$ ./gradlew test --tests FunctionsStreamIntegrationTests
```

Mục tiếp theo sẽ điểm qua một số điều cần cân nhắc về tích hợp resilient với hệ thống messaging.

#### 10.4.4 Làm cho messaging resilient trước lỗi

Kiến trúc event-driven giải quyết một số vấn đề của tương tác request/response đồng bộ. Ví dụ, nếu loại bỏ temporal coupling giữa các ứng dụng, bạn sẽ không cần áp dụng các pattern như circuit breaker, vì giao tiếp là bất đồng bộ. Nếu consumer tạm thời không khả dụng lúc producer gửi message thì cũng không sao. Consumer sẽ nhận message khi hoạt động trở lại.

Trong kỹ thuật phần mềm không có viên đạn bạc. Mọi thứ đều có giá. Một mặt, các ứng dụng được tách rời có thể hoạt động độc lập hơn. Mặt khác, bạn đã đưa vào hệ thống một thành phần mới cần được deploy và bảo trì: message broker.

Giả sử phần đó đã được platform lo, vẫn còn việc cho bạn, lập trình viên ứng dụng. Khi một event xảy ra và ứng dụng muốn publish một message, có thể có trục trặc. Retry và timeout vẫn hữu ích, nhưng lần này ta dùng chúng để làm cho tương tác giữa ứng dụng và broker resilient hơn. Spring Cloud Stream mặc định dùng pattern retry với chiến lược exponential backoff, dựa vào library Spring Retry cho consumer imperative và toán tử `retryWhen()` của Reactor cho consumer reactive (toán tử bạn đã học ở Chương 8). Như thường lệ, bạn có thể tùy biến nó qua configuration property.

Spring Cloud Stream định nghĩa sẵn nhiều giá trị mặc định để tương tác resilient hơn, gồm error channel và graceful shutdown. Bạn có thể cấu hình các khía cạnh khác nhau của việc xử lý message, gồm dead-letter queue, luồng acknowledgment, và republish message khi lỗi.

Bản thân RabbitMQ có sẵn nhiều tính năng để tăng độ tin cậy và resilience. Trong số đó, nó bảo đảm mỗi message được giao ít nhất một lần. Lưu ý rằng consumer trong ứng dụng có thể nhận cùng một message hai lần, nên business logic của bạn cần biết cách nhận diện và xử lý bản trùng.

Tôi sẽ không đi sâu hơn, vì đây là chủ đề rộng, cần vài chương riêng mới trình bày đầy đủ. Thay vào đó, tôi khuyến khích bạn đọc tài liệu của các dự án tham gia vào kiến trúc event-driven của bạn: RabbitMQ ([https://rabbitmq.com](https://rabbitmq.com/)), Spring AMQP (https://spring.io/projects/spring-amqp) và Spring Cloud Stream (https://spring.io/projects/spring-cloud-stream). Bạn cũng có thể xem các pattern event-driven được mô tả trong *Building Microservices* của Sam Newman (O’Reilly, 2021) và *Microservices Patterns* của Chris Richardson (Manning, 2018).

Trong phần cuối chương, bạn sẽ làm việc với supplier và consumer, và hoàn thiện luồng đơn hàng cho hệ thống Polar Bookshop.

### 10.5 Produce và consume message với Spring Cloud Stream

Ở các mục trước, bạn đã tìm hiểu mô hình lập trình functional và cách nó ăn khớp trong hệ sinh thái Spring, qua Spring Cloud Function và Spring Cloud Stream. Mục cuối này sẽ hướng dẫn bạn triển khai producer và consumer.

Như bạn sẽ thấy, consumer không khác mấy so với các function bạn viết trong Dispatcher Service. Producer thì hơi khác, vì không như function và consumer, chúng không được kích hoạt một cách tự nhiên. Tôi sẽ chỉ cách dùng cả hai trong Order Service khi triển khai phần cuối của luồng đơn hàng cho hệ thống Polar Bookshop.

#### 10.5.1 Triển khai event consumer và vấn đề idempotency

Ứng dụng Dispatcher Service ta xây dựng ở trên produce message khi đơn hàng được dispatch. Order Service nên được thông báo khi điều đó xảy ra để cập nhật trạng thái đơn hàng trong cơ sở dữ liệu.

Trước tiên, mở dự án Order Service (order-service), và thêm dependency Spring Cloud Stream cùng test binder vào file build.gradle. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 10.17 Thêm dependency cho Spring Cloud Stream và test binder**

```groovy
dependencies {
  ...
  implementation 'org.springframework.cloud:spring-cloud-stream-binder-rabbit'
  testImplementation("org.springframework.cloud:spring-cloud-stream") {
    artifact {
      name = "spring-cloud-stream"
      extension = "jar"
      type ="test-jar"
      classifier = "test-binder"
    }
  }
}
```

Tiếp theo, ta cần mô hình hóa event muốn Order Service lắng nghe. Tạo package mới `com.polarbookshop.orderservice.order.event`, và thêm class `OrderDispatchedMessage` để chứa định danh của đơn hàng đã dispatch.

**Listing 10.18 DTO biểu diễn event đơn hàng đã được dispatch**

```java
package com.polarbookshop.orderservice.order.event;

public record OrderDispatchedMessage (
  Long orderId
){}
```

Giờ ta sẽ triển khai business logic theo cách functional. Tạo class `OrderFunctions` (package `com.polarbookshop.orderservice.order.event`), và triển khai một function để consume các message do ứng dụng Dispatcher Service produce khi đơn hàng được dispatch. Function này là một `Consumer` chịu trách nhiệm lắng nghe message đến và cập nhật các entity trong cơ sở dữ liệu tương ứng. Object `Consumer` là function có đầu vào nhưng không có đầu ra. Để function gọn và dễ đọc, ta chuyển việc xử lý object `OrderDispatchedMessage` sang class `OrderService` (sẽ triển khai ngay sau đây).

**Listing 10.19 Consume message từ RabbitMQ**

```java
package com.polarbookshop.orderservice.order.event;

import java.util.function.Consumer;
import com.polarbookshop.orderservice.order.domain.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import reactor.core.publisher.Flux;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OrderFunctions {

  private static final Logger log =
    LoggerFactory.getLogger(OrderFunctions.class);

  @Bean
  public Consumer<Flux<OrderDispatchedMessage>> dispatchOrder(
    OrderService orderService
  ) {
    return flux ->
      orderService.consumeOrderDispatchedEvent(flux)
        .doOnNext(order -> log.info("The order with id {} is dispatched", order.id()))
        .subscribe();
  }
}
```

❶ Với mỗi message đã dispatch, cập nhật đơn hàng tương ứng trong cơ sở dữ liệu.

❷ Với mỗi đơn hàng được cập nhật trong cơ sở dữ liệu, ghi một log message.

❸ Subscribe vào reactive stream để kích hoạt nó. Không có subscriber thì không có dữ liệu nào chảy qua stream.

Order Service là ứng dụng reactive, nên function `dispatchOrder` sẽ consume message dưới dạng reactive stream (một `Flux` các `OrderDispatchedMessage`). Reactive stream chỉ được *kích hoạt* khi có subscriber muốn nhận dữ liệu. Vì vậy, điều tối quan trọng là phải kết thúc reactive stream bằng việc subscribe vào nó, nếu không sẽ chẳng có dữ liệu nào được xử lý. Ở các ví dụ trước, phần subscribe được framework lo một cách trong suốt (ví dụ, khi dùng reactive stream để trả dữ liệu qua REST endpoint hoặc gửi dữ liệu đến backing service). Trong trường hợp này, ta phải làm tường minh bằng mệnh đề `subscribe()`.

Tiếp theo, hãy triển khai method `consumeOrderDispatchedMessageEvent()` trong class `OrderService` để cập nhật trạng thái trong cơ sở dữ liệu cho một đơn hàng hiện có sau khi nó được dispatch.

**Listing 10.20 Triển khai logic cập nhật đơn hàng thành đã dispatch**

```java
@Service
public class OrderService {
  ...

  public Flux<Order> consumeOrderDispatchedEvent(
    Flux<OrderDispatchedMessage> flux
  ) {
    return flux  ❶
      .flatMap(message ->
        orderRepository.findById(message.orderId()))  ❷
      .map(this::buildDispatchedOrder)  ❸
      .flatMap(orderRepository::save);  ❹
  }

  private Order buildDispatchedOrder(Order existingOrder) {
    return new Order(  ❺
      existingOrder.id(),
      existingOrder.bookIsbn(),
      existingOrder.bookName(),
      existingOrder.bookPrice(),
      existingOrder.quantity(),
      OrderStatus.DISPATCHED,
      existingOrder.createdDate(),
      existingOrder.lastModifiedDate(),
      existingOrder.version()
    );
  }
}
```

❶ Nhận một reactive stream các object OrderDispatchedMessage làm đầu vào

❷ Với mỗi object được phát vào stream, đọc đơn hàng tương ứng từ cơ sở dữ liệu.

❸ Cập nhật đơn hàng với trạng thái “dispatched”

❹ Lưu đơn hàng đã cập nhật vào cơ sở dữ liệu

❺ Nhận một đơn hàng, trả về một record mới với trạng thái “dispatched”.

Consumer được kích hoạt khi có message đến queue. RabbitMQ bảo đảm *at-least-one delivered* (giao ít nhất một lần), nên bạn cần lưu ý khả năng có bản trùng. Code ta đã viết cập nhật trạng thái của đơn hàng cụ thể thành `DISPATCHED`, một thao tác có thể thực thi nhiều lần với cùng kết quả. Vì thao tác là idempotent, code resilient trước bản trùng. Có thể tối ưu thêm bằng cách kiểm tra trạng thái và bỏ qua thao tác cập nhật nếu đơn đã được dispatch.

Cuối cùng, ta cần cấu hình Spring Cloud Stream trong file application.yml để binding `dispatchOrder-in-0` (suy ra từ tên function `dispatchOrder`) được ánh xạ đến exchange `order-dispatched` trong RabbitMQ. Ngoài ra, nhớ định nghĩa `dispatchOrder` là function mà Spring Cloud Function quản lý, cùng phần tích hợp với RabbitMQ.

**Listing 10.21 Cấu hình binding của Cloud Stream và tích hợp RabbitMQ**

```yaml
spring:
  cloud:
    function:
      definition: dispatchOrder  ❶
    stream:
      bindings:
        dispatchOrder-in-0:  ❷
          destination: order-dispatched  ❸
          group: {spring.application.name}  ❹
  rabbitmq:  ❺
    host: localhost
    port: 5672
    username: user
    password: password
    connection-timeout: 5s
```

❶ Định nghĩa function do Spring Cloud Function quản lý

❷ Input binding

❸ Tên thực tế tại broker mà binder bind vào (exchange trong RabbitMQ)

❹ Consumer group quan tâm đến destination (trùng tên ứng dụng)

❺ Cấu hình tích hợp với RabbitMQ

Như bạn thấy, nó hoạt động giống như các function trong Dispatcher Service. Các consumer trong Order Service sẽ thuộc consumer group `order-service`, và Spring Cloud Stream sẽ định nghĩa một message channel giữa chúng và queue `order-dispatched.order-service` trong RabbitMQ.

Tiếp theo, ta sẽ hoàn thiện luồng đơn hàng bằng cách định nghĩa một supplier chịu trách nhiệm khởi động toàn bộ quy trình.

#### 10.5.2 Triển khai event producer và vấn đề atomicity

Supplier là nguồn message. Chúng produce message khi một event xảy ra. Trong Order Service, một supplier nên thông báo cho các bên quan tâm (ở đây là Dispatcher Service) mỗi khi một đơn hàng được chấp nhận. Khác với function và consumer, supplier cần được kích hoạt. Chúng chỉ hành động khi được gọi.

Spring Cloud Stream cung cấp vài cách định nghĩa supplier và đáp ứng các kịch bản khác nhau. Trong trường hợp của ta, nguồn event không phải message broker mà là REST endpoint. Khi người dùng gửi request `POST` đến Order Service để mua sách, ta muốn publish một event báo hiệu đơn hàng có được chấp nhận hay không.

Hãy bắt đầu bằng việc mô hình hóa event đó thành DTO. Nó giống record `OrderAcceptedMessage` ta đã dùng trong Dispatcher Service. Thêm record này vào package `com.polarbookshop.orderservice.order.event` trong dự án Order Service (order-service).

**Listing 10.22 DTO biểu diễn event đơn hàng được chấp nhận**

```java
package com.polarbookshop.orderservice.order.event;

public record OrderAcceptedMessage (
  Long orderId
){}
```

Ta có thể nối tầng REST với phần stream của ứng dụng bằng object `StreamBridge`, cho phép gửi dữ liệu đến một destination cụ thể theo lối imperative. Hãy phân tích chức năng mới này. Trước tiên, ta có thể triển khai một method nhận object `Order` làm đầu vào, kiểm tra nó đã được chấp nhận, dựng object `OrderAcceptedMessage`, và gửi nó đến một destination RabbitMQ bằng `StreamBridge`.

Mở class `OrderService`, autowire một object `StreamBridge`, và định nghĩa method mới `publishOrderAcceptedEvent`.

**Listing 10.23 Triển khai logic publish event đến một destination**

```java
package com.polarbookshop.orderservice.order.domain;

import com.polarbookshop.orderservice.book.BookClient;
import com.polarbookshop.orderservice.order.event.OrderAcceptedMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.stream.function.StreamBridge;
import org.springframework.stereotype.Service;
...

@Service
public class OrderService {
  private static final Logger log =
    LoggerFactory.getLogger(OrderService.class);

  private final BookClient bookClient;
  private final OrderRepository orderRepository;
  private final StreamBridge streamBridge;

  public OrderService(BookClient bookClient,
    StreamBridge streamBridge, OrderRepository orderRepository
  ) {
    this.bookClient = bookClient;
    this.orderRepository = orderRepository;
    this.streamBridge = streamBridge;
  }

  ...

  private void publishOrderAcceptedEvent(Order order) {
    if (!order.status().equals(OrderStatus.ACCEPTED)) {
      return;  ❶
    }
    var orderAcceptedMessage =
      new OrderAcceptedMessage(order.id());  ❷
    log.info("Sending order accepted event with id: {}", order.id());
    var result = streamBridge.send("acceptOrder-out-0",
      orderAcceptedMessage);  ❸
    log.info("Result of sending data for order with id {}: {}",
      order.id(), result);
  }
}
```

❶ Nếu đơn hàng không được chấp nhận thì không làm gì.

❷ Dựng một message để thông báo đơn hàng đã được chấp nhận

❸ Gửi tường minh một message đến binding acceptOrder-out-0

Vì nguồn dữ liệu là REST endpoint, không có bean `Supplier` nào để ta đăng ký với Spring Cloud Function, và do đó không có trigger nào để framework tạo các binding cần thiết với RabbitMQ. Vậy mà ở listing 10.23, `StreamBridge` được dùng để gửi dữ liệu đến binding `acceptOrder-out-0`. Nó từ đâu ra? Đâu có function `acceptOrder`!

Lúc khởi động, Spring Cloud Stream sẽ nhận thấy `StreamBridge` muốn publish message qua binding `acceptOrder-out-0`, và nó sẽ tự động tạo binding đó. Tương tự các binding tạo từ function, ta có thể cấu hình destination name trong RabbitMQ. Mở file application.yml và cấu hình binding như sau.

**Listing 10.24 Cấu hình output binding của Cloud Stream**

```yaml
spring:
  cloud:
    function:
      definition: dispatchOrder
    stream:
      bindings:
        dispatchOrder-in-0:
          destination: order-dispatched
          group: ${spring.application.name}
        acceptOrder-out-0:  ❶
          destination: order-accepted  ❷
```

❶ Output binding do StreamBridge tạo và quản lý

❷ Tên thực tế tại broker mà binder bind vào (exchange trong RabbitMQ)

Giờ chỉ còn việc gọi method này mỗi khi một đơn hàng gửi lên được chấp nhận. Đó là điểm then chốt và là một trong các khía cạnh đặc trưng của *saga pattern*, một giải pháp thay thế phổ biến cho distributed transaction trong kiến trúc microservices. Để bảo đảm tính nhất quán trong hệ thống, việc lưu đơn hàng vào cơ sở dữ liệu và gửi message về nó phải được thực hiện một cách atomic. Hoặc cả hai thao tác thành công, hoặc cả hai phải thất bại. Một cách đơn giản mà hiệu quả để bảo đảm atomicity là bọc hai thao tác trong một local transaction. Để làm vậy, ta có thể dựa vào chức năng quản lý transaction có sẵn của Spring.

> **Lưu ý**
>
> Saga pattern được mô tả chi tiết ở Chương 4 cuốn *Microservices Patterns* của Chris Richardson (Manning, 2018; https://livebook.manning.com/book/microservices-patterns/chapter-4). Tôi khuyên bạn xem qua nếu quan tâm đến việc thiết kế các business transaction trải trên nhiều ứng dụng.

Trong class `OrderService`, sửa method `submitOrder()` để gọi method `publishOrderAcceptedEvent`, và đánh annotation `@Transactional` cho nó.

**Listing 10.25 Định nghĩa một saga transaction với cơ sở dữ liệu và event broker**

```java
@Service
public class OrderService {
  ...

  @Transactional  ❶
  public Mono<Order> submitOrder(String isbn, int quantity) {
    return bookClient.getBookByIsbn(isbn)
      .map(book -> buildAcceptedOrder(book, quantity))
      .defaultIfEmpty(buildRejectedOrder(isbn, quantity))
      .flatMap(orderRepository::save)  ❷
      .doOnNext(this::publishOrderAcceptedEvent);  ❸
  }

  private void publishOrderAcceptedEvent(Order order) {
    if (!order.status().equals(OrderStatus.ACCEPTED)) {
      return;
    }
    var orderAcceptedMessage = new OrderAcceptedMessage(order.id());
    log.info("Sending order accepted event with id: {}", order.id());
    var result = streamBridge.send("acceptOrder-out-0",
      orderAcceptedMessage);
    log.info("Result of sending data for order with id {}: {}",
      order.id(), result);
  }
}
```

❶ Thực thi method trong một local transaction

❷ Lưu đơn hàng vào cơ sở dữ liệu

❸ Publish một event nếu đơn hàng được chấp nhận

Spring Boot được cấu hình sẵn chức năng quản lý transaction và có thể xử lý các thao tác transactional liên quan đến cơ sở dữ liệu quan hệ (như bạn đã học ở Chương 5). Tuy nhiên, kênh được thiết lập với RabbitMQ cho message producer mặc định không transactional. Để thao tác publish event tham gia vào transaction hiện có, ta cần bật hỗ trợ transaction của RabbitMQ cho message producer trong file application.yml.

**Listing 10.26 Cấu hình output binding thành transactional**

```yaml
spring:
  cloud:
    function:
      definition: dispatchOrder
    stream:
      bindings:
        dispatchOrder-in-0:
          destination: order-dispatched
          group: ${spring.application.name}
        acceptOrder-out-0:
          destination: order-accepted
      rabbit:  ❶
        bindings:
          acceptOrder-out-0:
            producer:
              transacted: true  ❷
```

❶ Cấu hình riêng cho RabbitMQ của các binding Spring Cloud Stream

❷ Làm cho binding acceptOrder-out-0 trở thành transactional

Giờ bạn có thể viết integration test mới cho supplier và consumer, như ta đã làm cho các function trong Dispatcher Service. Tôi để phần autotest cho bạn, vì bạn đã có đủ công cụ cần thiết. Nếu cần gợi ý, hãy xem mã nguồn đi kèm sách này (Chapter10/10-end/order-service).

Bạn cũng cần import cấu hình cho test binder (`@Import(TestChannelBinderConfiguration.class)`) vào class `OrderServiceApplicationTests` hiện có để nó chạy được.

Chúng ta đã có một hành trình thú vị qua các mô hình event-driven, function và hệ thống messaging. Trước khi khép lại, hãy xem luồng đơn hàng hoạt động. Trước tiên, khởi động RabbitMQ, PostgreSQL (`docker-compose up -d polar-rabbitmq polar-postgres`) và Dispatcher Service (`./gradlew bootRun`). Sau đó chạy Catalog Service và Order Service (`./gradlew bootRun` hoặc từ Docker Compose sau khi build image).

Khi tất cả các service đó đã chạy, thêm một cuốn sách mới vào catalog:

```bash
$ http POST :9001/books author="Jon Snow" \
    title="All I don't know about the Arctic" isbn="1234567897" \
    price=9.90 publisher="Polarsophia"
```

Sau đó đặt ba bản của cuốn sách đó:

```bash
$ http POST :9002/orders isbn=1234567897 quantity=3
```

Nếu bạn đặt một cuốn sách có tồn tại, đơn hàng sẽ được chấp nhận, và Order Service sẽ publish một message `OrderAcceptedEvent`. Dispatcher Service, đã subscribe vào event đó, sẽ xử lý đơn hàng và publish một message `OrderDispatchedEvent`. Order Service sẽ được thông báo và cập nhật trạng thái đơn hàng trong cơ sở dữ liệu.

> **Mẹo**
>
> Bạn có thể theo dõi luồng message bằng cách xem log ứng dụng của Order Service và Dispatcher Service.

Giờ là khoảnh khắc quyết định. Lấy đơn hàng từ Order Service:

```bash
$ http :9002/orders
```

Trạng thái phải là `DISPATCHED`:

```json
{
  "bookIsbn": "1234567897",
  "bookName": "All I don't know about the Arctic - Jon Snow",
  "bookPrice": 9.9,
  "createdDate": "2022-06-06T19:40:33.426610Z",
  "id": 1,
  "lastModifiedDate": "2022-06-06T19:40:33.866588Z",
  "quantity": 3,
  "status": "DISPATCHED",
  "version": 2
}
```

Và đúng vậy. Làm tốt lắm! Khi test xong hệ thống, dừng tất cả ứng dụng (Ctrl-C) và các Docker container (`docker-compose down`).

Đến đây là kết thúc phần triển khai chính của business logic cho hệ thống Polar Bookshop. Chương tiếp theo sẽ trình bày security cho ứng dụng cloud native bằng Spring Security, OAuth 2.1 và OpenID Connect.

> **Polar Labs**
>
> Hãy áp dụng những gì đã học ở các chương trước và chuẩn bị ứng dụng Dispatcher Service để deploy.
>
> 1. Thêm Spring Cloud Config Client vào Dispatcher Service để nó lấy dữ liệu cấu hình từ Config Service.
> 2. Cấu hình tích hợp Cloud Native Buildpacks, container hóa ứng dụng, và định nghĩa commit stage của deployment pipeline.
> 3. Viết manifest Deployment và Service để deploy Dispatcher Service lên Kubernetes cluster.
> 4. Cấu hình Tilt để tự động hóa việc deploy Dispatcher Service lên Kubernetes cluster local được khởi tạo bằng minikube.
>
> Sau đó cập nhật Docker Compose specification và các Kubernetes manifest để cấu hình tích hợp RabbitMQ cho Order Service.
>
> Bạn có thể xem thư mục Chapter10/10-end trong repository mã nguồn đi kèm sách để đối chiếu kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action). Deploy các backing service từ manifest có trong thư mục Chapter10/10-end/polar-deployment/kubernetes/platform/development bằng `kubectl apply -f services`.

### Tóm tắt

- Kiến trúc event-driven là các hệ thống phân tán tương tác với nhau bằng cách produce và consume event.
- Event là một việc đáng quan tâm đã xảy ra trong hệ thống.
- Trong mô hình pub/sub, producer publish event, và event được gửi đến mọi subscriber để consume.
- Các event processing platform như RabbitMQ và Kafka chịu trách nhiệm thu thập event từ producer, định tuyến và phân phối chúng đến các consumer quan tâm.
- Trong giao thức AMQP, producer gửi message đến một exchange trong broker, broker chuyển tiếp chúng đến các queue theo những thuật toán routing cụ thể.
- Trong giao thức AMQP, consumer nhận message từ các queue trong broker.
- Trong giao thức AMQP, message là cấu trúc dữ liệu gồm các attribute dạng key/value và một payload binary.
- RabbitMQ là message broker dựa trên giao thức AMQP, bạn có thể dùng để triển khai kiến trúc event-driven theo mô hình pub/sub.
- RabbitMQ cung cấp high availability, resilience và data replication.
- Spring Cloud Function cho phép bạn triển khai business logic bằng các interface Java chuẩn `Function`, `Supplier` và `Consumer`.
- Spring Cloud Function bọc function của bạn và cung cấp nhiều tính năng hấp dẫn như chuyển đổi kiểu trong suốt và kết hợp function.
- Function được triển khai trong ngữ cảnh Spring Cloud Function có thể được expose và tích hợp với hệ thống bên ngoài theo nhiều cách.
- Function có thể được expose thành REST endpoint, được đóng gói và deploy lên FaaS platform dưới dạng ứng dụng serverless (Knative, AWS Lambda, Azure Function, Google Cloud Functions), hoặc được bind vào message channel.
- Spring Cloud Stream, xây dựng trên Spring Cloud Function, cung cấp toàn bộ phần đấu nối cần thiết để tích hợp function của bạn với các hệ thống messaging bên ngoài như RabbitMQ hay Kafka.
- Một khi đã triển khai function, bạn không phải sửa gì trong code. Bạn chỉ cần thêm dependency Spring Cloud Stream và cấu hình nó cho phù hợp nhu cầu.
- Trong Spring Cloud Stream, destination binder cung cấp tích hợp với các hệ thống messaging bên ngoài.
- Trong Spring Cloud Stream, destination binding (đầu vào và đầu ra) nối producer và consumer trong ứng dụng với exchange và queue trong message broker như RabbitMQ.
- Function và consumer được tự động kích hoạt khi có message mới đến.
- Supplier cần được kích hoạt tường minh, chẳng hạn bằng cách gửi tường minh một message đến destination binding.

**Chú thích**

[1] Xem Sam Newman, *Monolith to Microservices* (O’Reilly, 2019).
