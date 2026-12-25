# Chương 2. Pattern và công nghệ cloud native

Chương này gồm các nội dung

- Hiểu các nguyên tắc phát triển cho ứng dụng cloud native
- Xây dựng ứng dụng cloud native bằng Spring Boot
- Container hóa ứng dụng bằng Docker và Buildpacks
- Deploy ứng dụng lên cloud bằng Kubernetes
- Giới thiệu các pattern và công nghệ được dùng trong sách

Cách chúng ta thiết kế ứng dụng cho cloud khác với các cách tiếp cận truyền thống. Phương pháp luận 12-Factor, gồm các best practice và pattern phát triển, là điểm khởi đầu tốt để xây dựng những ứng dụng có thể được xem là cloud native. Tôi sẽ giải thích phương pháp này trong phần đầu của chương, và sẽ mở rộng nó xuyên suốt cuốn sách.

Ở phần sau của chương, chúng ta sẽ xây dựng một ứng dụng Spring Boot đơn giản và chạy nó bằng Java, Docker và Kubernetes, như minh họa ở hình 2.1. Xuyên suốt cuốn sách, tôi sẽ đi sâu hơn vào từng chủ đề này, nên đừng lo nếu có điều gì chưa thật rõ. Chương này nhằm cung cấp cho bạn một bản đồ tư duy về hành trình từ code đến production trong môi trường cloud, đồng thời giúp bạn làm quen với các pattern và công nghệ sẽ dùng trong phần còn lại của sách.

![Hình 2.1. Hành trình của một ứng dụng Spring từ Java đến container rồi đến Kubernetes](images/02-cloud-native-patterns-and-technologies/fig-01.png)

*Hình 2.1. Hành trình của một ứng dụng Spring từ Java đến container rồi đến Kubernetes*

Cuối cùng, tôi sẽ giới thiệu dự án cloud native mà chúng ta sẽ xây dựng xuyên suốt cuốn sách bằng Spring và Kubernetes. Ta sẽ áp dụng tất cả thuộc tính và pattern cho ứng dụng cloud native đã giới thiệu trong phần đầu của sách.

### 2.1 Nguyên tắc phát triển cloud native: 12 Factors và xa hơn

Các kỹ sư làm việc trên cloud platform Heroku đã đề xuất phương pháp luận 12-Factor như một tập hợp nguyên tắc phát triển để thiết kế và xây dựng ứng dụng cloud native. Họ đã chắt lọc[1] kinh nghiệm của mình thành các best practice để xây dựng ứng dụng web có những đặc điểm sau:

- Phù hợp để deploy lên cloud platform
- Scalable ngay từ thiết kế
- Portable giữa các hệ thống
- Tạo điều kiện cho continuous deployment và sự linh hoạt

Mục tiêu là giúp lập trình viên xây dựng ứng dụng cho cloud, làm nổi bật những yếu tố quan trọng cần cân nhắc để đạt kết quả tốt nhất.

Sau đó, phương pháp luận này được Kevin Hoffman sửa đổi và mở rộng trong cuốn *Beyond the Twelve-Factor App*, làm mới nội dung các factor gốc và thêm ba factor. Từ đây trở đi, tôi sẽ gọi[2] bộ nguyên tắc mở rộng này là *phương pháp luận 15-Factor*.

15 factor này sẽ dẫn đường cho bạn xuyên suốt cuốn sách, vì chúng là điểm khởi đầu tốt để phát triển ứng dụng cloud native. Dù bạn đang xây dựng ứng dụng mới từ đầu hay migrate một hệ thống truyền thống lên cloud, các nguyên tắc này đều có thể giúp bạn trên hành trình đó. Tôi sẽ diễn giải thêm khi phù hợp và minh họa cách áp dụng chúng cho ứng dụng Spring. Điều thiết yếu là bạn phải quen thuộc với chúng.

Hãy đi sâu vào từng factor.

#### 2.1.1 Một codebase, một ứng dụng

Phương pháp luận 15-Factor thiết lập ánh xạ một-một giữa ứng dụng và codebase của nó, tức là mỗi ứng dụng có một codebase. Mọi code dùng chung nên được quản lý trong codebase riêng, dưới dạng library có thể đưa vào làm dependency, hoặc service có thể chạy ở chế độ độc lập, đóng vai trò backing service cho các ứng dụng khác. Mỗi codebase có thể (tùy chọn) được quản lý trong repository riêng.

Một *deployment* là một instance đang chạy của ứng dụng. Có thể có nhiều deployment ở các môi trường khác nhau, tất cả dùng chung một artifact ứng dụng. Không cần build lại codebase để deploy ứng dụng vào một môi trường cụ thể: mọi khía cạnh thay đổi giữa các deployment (như cấu hình) phải nằm ngoài codebase của ứng dụng.

#### 2.1.2 API first

Một hệ thống cloud native thường gồm nhiều service giao tiếp qua API. Dùng cách tiếp cận *API first* khi thiết kế ứng dụng cloud native khuyến khích bạn nghĩ đến việc đặt nó vào một hệ thống phân tán và thuận lợi cho việc chia công việc giữa các team. Khi thiết kế API trước, một team khác dùng ứng dụng đó làm backing service có thể xây dựng giải pháp của họ dựa trên API đó. Khi thiết kế contract ngay từ đầu, việc tích hợp với các hệ thống khác sẽ vững chắc hơn và có thể test như một phần của deployment pipeline. Bên trong, implementation của API có thể thay đổi mà không ảnh hưởng đến các ứng dụng (và team) khác phụ thuộc vào nó.

#### 2.1.3 Quản lý dependency

Mọi dependency của ứng dụng phải được khai báo tường minh trong một manifest và có thể được dependency manager tải về từ một repository trung tâm. Với ứng dụng Java, chúng ta thường có đủ công cụ để tuân theo nguyên tắc này, như Maven hay Gradle. Dependency ngầm duy nhất mà ứng dụng được phép có với môi trường xung quanh là language runtime và công cụ quản lý dependency. Điều này nghĩa là các dependency riêng (private) cũng phải được resolve qua dependency manager.

#### 2.1.4 Design, build, release, run

Một codebase đi qua các giai đoạn khác nhau trên hành trình từ thiết kế đến deploy lên production:

- *Design stage*: Quyết định công nghệ, dependency và công cụ cần cho một tính năng cụ thể của ứng dụng.
- *Build stage*: Codebase được compile và đóng gói cùng dependency thành một artifact immutable gọi là *build*. Build artifact phải được định danh duy nhất.
- *Release stage*: Build được kết hợp với một cấu hình cụ thể cho deployment. Mỗi release là immutable và phải định danh duy nhất được, chẳng hạn bằng semantic versioning (ví dụ `3.9.4`) hoặc timestamp (ví dụ `2022-07-07_17:21`). Release nên được lưu trong một repository trung tâm để dễ truy cập, như khi cần rollback về phiên bản trước.
- *Run stage*: Ứng dụng chạy trong môi trường thực thi từ một release cụ thể.

Phương pháp luận 15-Factor đòi hỏi tách bạch nghiêm ngặt các giai đoạn này và không cho phép thay đổi code lúc runtime, vì như vậy sẽ lệch với build stage. Build artifact và release artifact phải immutable và được gắn định danh duy nhất để bảo đảm tái tạo được.

#### 2.1.5 Cấu hình, credential và code

Phương pháp luận 15-Factor định nghĩa cấu hình là mọi thứ có khả năng thay đổi giữa các deployment. Mỗi khi cần thay đổi cấu hình của ứng dụng, bạn phải làm được mà không sửa code và không build lại ứng dụng.

Cấu hình có thể gồm resource handle đến backing service như database hay hệ thống messaging, credential để truy cập API bên thứ ba, và feature flag. Hãy tự hỏi: nếu codebase bỗng nhiên bị công khai, có credential hay thông tin riêng của môi trường nào bị lộ không? Câu trả lời cho biết bạn đã externalize cấu hình đúng hay chưa.

Để tuân thủ factor này, cấu hình không được nằm trong code hay được quản lý trong cùng codebase. Ngoại lệ duy nhất là cấu hình mặc định, có thể đóng gói cùng codebase ứng dụng. Bạn vẫn có thể dùng file cấu hình cho các loại cấu hình khác, nhưng nên lưu chúng ở repository riêng.

Phương pháp luận khuyến nghị lưu cấu hình dưới dạng environment variable. Làm vậy, bạn có thể deploy cùng một ứng dụng ở các môi trường khác nhau mà có hành vi khác nhau tùy cấu hình của môi trường.

#### 2.1.6 Log

Ứng dụng cloud native không bận tâm đến việc định tuyến và lưu trữ log. Ứng dụng nên ghi log ra standard output, coi log là các sự kiện được phát ra theo chuỗi sắp theo thời gian. Lưu trữ và xoay vòng (rotation) log không còn là trách nhiệm của ứng dụng. Một công cụ bên ngoài (*log aggregator*) sẽ lấy, thu thập log và đưa ra để tra cứu.

#### 2.1.7 Disposability

Trong môi trường truyền thống, bạn sẽ chăm sóc ứng dụng rất kỹ, bảo đảm chúng luôn chạy và không bao giờ dừng. Trong môi trường cloud, bạn không cần lo đến vậy: ứng dụng là ephemeral (tạm thời). Nếu sự cố xảy ra và ứng dụng không phản hồi nữa, bạn terminate nó và khởi chạy instance mới. Nếu gặp đỉnh tải cao, bạn có thể khởi chạy thêm instance để gánh workload tăng. Ta nói một ứng dụng là disposable nếu nó có thể được khởi động hoặc dừng bất cứ lúc nào.

Để xử lý instance ứng dụng linh động như vậy, bạn nên thiết kế chúng khởi động nhanh khi cần instance mới và shutdown một cách graceful khi không cần nữa. Khởi động nhanh cho phép hệ thống elastic, bảo đảm độ vững chắc và resilience. Không khởi động nhanh, bạn sẽ gặp vấn đề về hiệu năng và availability.

*Graceful shutdown* là khi ứng dụng, nhận được tín hiệu terminate, ngừng nhận request mới, hoàn tất các request đang xử lý rồi mới thoát. Với web process, việc này đơn giản. Ở các trường hợp khác, như worker process, các job chúng phụ trách phải được trả lại work queue, và chỉ sau đó chúng mới được thoát.

#### 2.1.8 Backing service

Backing service có thể được định nghĩa là các tài nguyên bên ngoài mà ứng dụng dùng để cung cấp chức năng của mình. Ví dụ về backing service là database, message broker, hệ thống caching, SMTP server, FTP server hay RESTful web service. Coi chúng là tài nguyên được gắn kèm (attached resource) nghĩa là bạn có thể dễ dàng thay đổi chúng mà không sửa code ứng dụng.

Hãy xem cách bạn dùng database trong suốt vòng đời phát triển phần mềm. Rất có thể bạn dùng database khác nhau tùy giai đoạn: development, testing hay production. Nếu coi database là attached resource, bạn có thể dùng service khác nhau tùy môi trường. Việc gắn kèm được thực hiện qua resource binding. Ví dụ, resource binding cho database có thể gồm URL, username và password.

#### 2.1.9 Environment parity

Environment parity là giữ mọi môi trường giống nhau nhất có thể. Thực tế có ba khoảng cách mà factor này cố giải quyết:

- *Time gap* (khoảng cách thời gian): Thời gian từ lúc thay đổi code đến lúc deploy có thể khá dài. Phương pháp luận cố thúc đẩy tự động hóa và continuous deployment để rút ngắn khoảng thời gian từ lúc lập trình viên viết code đến lúc nó được deploy lên production.
- *People gap* (khoảng cách con người): Lập trình viên xây dựng ứng dụng, người vận hành quản lý việc deploy chúng lên production. Khoảng cách này có thể được giải quyết bằng cách đón nhận văn hóa DevOps, cải thiện cộng tác giữa lập trình viên và người vận hành, và theo triết lý “you build it, you run it”.
- *Tools gap* (khoảng cách công cụ): Một trong những khác biệt chính giữa các môi trường là cách xử lý backing service. Ví dụ, lập trình viên có thể dùng database H2 ở local nhưng PostgreSQL ở production. Nói chung, mọi môi trường nên dùng cùng loại và cùng phiên bản backing service.

#### 2.1.10 Tiến trình quản trị

Thường cần một số tác vụ quản lý để hỗ trợ ứng dụng. Các tác vụ như database migration, batch job hay maintenance job nên được coi là process chạy một lần (one-off). Giống như process của ứng dụng, code cho tác vụ quản trị phải được quản lý trong revision control, được giao cùng ứng dụng mà chúng hỗ trợ và chạy trong cùng môi trường với ứng dụng.

Thường nên tổ chức tác vụ quản trị thành các service độc lập nhỏ chạy một lần rồi bỏ, hoặc thành function cấu hình trên một stateless platform để được kích hoạt khi có sự kiện nhất định, hoặc bạn có thể nhúng chúng vào chính ứng dụng và kích hoạt bằng cách gọi một endpoint cụ thể.

#### 2.1.11 Port binding

Ứng dụng theo phương pháp luận 15-Factor nên tự chứa (self-contained) và export service của mình qua port binding. Trong production, có thể có một số service định tuyến chuyển request từ endpoint công khai đến các service nội bộ gắn với port.

Một ứng dụng là self-contained nếu nó không phụ thuộc vào server bên ngoài trong môi trường thực thi. Một ứng dụng web Java có lẽ sẽ chạy bên trong một server container như Tomcat, Jetty hay Undertow. Trái lại, ứng dụng cloud native không đòi hỏi môi trường phải có sẵn server Tomcat; nó tự quản lý Tomcat như mọi dependency khác. Spring Boot, chẳng hạn, cho phép bạn dùng embedded server: ứng dụng chứa server thay vì phụ thuộc vào một server có sẵn trong môi trường thực thi. Một hệ quả của cách này là luôn có ánh xạ một-một giữa ứng dụng và server, khác với cách truyền thống deploy nhiều ứng dụng lên cùng một server.

Các service do ứng dụng cung cấp sau đó được export qua port binding. Một ứng dụng web sẽ bind các service HTTP vào một port cụ thể và có thể trở thành backing service cho ứng dụng khác. Đó là điều thường xảy ra trong hệ thống cloud native.

#### 2.1.12 Stateless process

Ở chương trước, bạn đã thấy high scalability là một lý do ta chuyển lên cloud. Để bảo đảm scalability, ta thiết kế ứng dụng thành các stateless process và áp dụng *share-nothing architecture* (kiến trúc không chia sẻ gì): không state nào được dùng chung giữa các instance ứng dụng khác nhau. Hãy tự hỏi: nếu một instance của ứng dụng bị hủy và tạo lại, có dữ liệu nào bị mất không? Nếu có, ứng dụng của bạn không stateless.

Dù thế nào, ta vẫn luôn cần lưu một số state, nếu không ứng dụng sẽ vô dụng trong phần lớn trường hợp. Do đó, ta thiết kế ứng dụng stateless rồi chỉ xử lý state trong các stateful service chuyên dụng như data store. Nói cách khác, ứng dụng stateless ủy thác việc quản lý và lưu trữ state cho backing service.

#### 2.1.13 Concurrency

Tạo ứng dụng stateless là chưa đủ để bảo đảm scalability. Nếu cần scale, nghĩa là bạn cần phục vụ nhiều người dùng hơn. Vì vậy, ứng dụng của bạn phải cho phép xử lý đồng thời để phục vụ nhiều người dùng cùng lúc.

Phương pháp luận 15-Factor coi process là công dân hạng nhất. Các process đó phải scale được theo chiều ngang, phân phối workload trên nhiều process ở các máy khác nhau, và việc xử lý đồng thời này chỉ khả thi nếu ứng dụng stateless. Trong ứng dụng JVM, ta xử lý concurrency bằng nhiều thread lấy từ thread pool.

Process có thể được phân loại theo kiểu. Ví dụ, bạn có thể có web process xử lý HTTP request và worker process chạy các job theo lịch ở background.

#### 2.1.14 Telemetry

Observability là một trong các thuộc tính của ứng dụng cloud native. Quản lý một hệ thống phân tán trên cloud rất phức tạp, và cách duy nhất để quản lý độ phức tạp đó là bảo đảm mọi thành phần của hệ thống cung cấp đúng dữ liệu để theo dõi hành vi hệ thống từ xa. Ví dụ về dữ liệu telemetry là log, metric, trace, health status và event. Hoffman dùng một hình ảnh rất dễ nhớ để nhấn mạnh tầm quan trọng của telemetry: hãy đối xử với ứng dụng của bạn như tàu thăm dò vũ trụ. Bạn cần loại telemetry nào để theo dõi và điều khiển ứng dụng từ xa?

#### 2.1.15 Authentication và authorization

Bảo mật là một trong những phẩm chất thiết yếu của hệ thống phần mềm, nhưng thường không được quan tâm đúng mức. Theo cách tiếp cận *zero-trust*, ta phải bảo vệ mọi tương tác trong hệ thống ở mọi tầng kiến trúc và hạ tầng. Chắc chắn bảo mật không chỉ có authentication và authorization, nhưng đó là điểm khởi đầu tốt.

Với authentication, ta biết được ai đang dùng ứng dụng. Biết điều đó, ta có thể kiểm tra quyền của người dùng để xác minh họ có được phép thực hiện hành động cụ thể hay không. Có một số chuẩn để triển khai quản lý danh tính và truy cập, gồm OAuth 2.1 và OpenID Connect, những chuẩn chúng ta sẽ dùng trong sách.

### 2.2 Xây dựng ứng dụng cloud native bằng Spring

Đã đến lúc cụ thể hơn và nói về công nghệ. Đến đây, bạn đã tìm hiểu cách tiếp cận cloud native và các thực hành phát triển chính mà ta sẽ theo. Giờ hãy xem Spring. Nếu đang đọc cuốn sách này, có lẽ bạn đã có chút kinh nghiệm với Spring và muốn học cách dùng nó để xây dựng ứng dụng cloud native.

Hệ sinh thái Spring cung cấp các tính năng xử lý gần như mọi yêu cầu mà ứng dụng của bạn có thể có, kể cả ứng dụng cloud native. Spring cho đến nay là framework Java được dùng nhiều nhất. Nó đã tồn tại nhiều năm, vững chắc và đáng tin cậy. Cộng đồng đứng sau Spring rất tuyệt và sẵn lòng đưa nó tiến lên, ngày càng tốt hơn. Công nghệ và thực hành phát triển không ngừng tiến hóa, và Spring rất giỏi theo kịp chúng. Vì vậy, dùng Spring cho dự án cloud native tiếp theo của bạn là lựa chọn tuyệt vời.

Mục này sẽ điểm qua một số tính năng thú vị của Spring. Sau đó ta sẽ bắt đầu tạo một ứng dụng Spring Boot.

#### 2.2.1 Tổng quan về hệ sinh thái Spring

Spring gồm nhiều dự án giải quyết nhiều khía cạnh khác nhau của phát triển phần mềm: ứng dụng web, bảo mật, truy cập dữ liệu, tích hợp, batch processing, cấu hình, messaging, big data và nhiều nữa. Cái hay của nền tảng Spring là nó được thiết kế theo module, nên bạn chỉ cần dùng và kết hợp những dự án mình cần. Bạn cần xây dựng loại ứng dụng nào không quan trọng. Rất có thể Spring giúp được bạn.

*Spring Framework* là lõi của nền tảng Spring, dự án khởi nguồn tất cả. Nó hỗ trợ dependency injection, quản lý transaction, truy cập dữ liệu, messaging, ứng dụng web và nhiều nữa. Framework này dựng “hệ thống đường ống” cho ứng dụng doanh nghiệp để bạn có thể tập trung vào business logic.

Spring Framework cung cấp một execution context (gọi là *Spring context* hay *container*), nơi bean, property và resource được quản lý trong suốt vòng đời ứng dụng. Tôi giả định bạn đã quen với các tính năng lõi của framework, nên sẽ không dành nhiều thời gian cho chúng. Cụ thể, bạn nên biết vai trò của Spring context và thoải mái làm việc với Spring bean, cấu hình bằng annotation và dependency injection. Chúng ta sẽ dựa vào những tính năng đó, nên bạn cần nắm chắc.

Dựa trên framework này, *Spring Boot* cho phép xây dựng nhanh các ứng dụng độc lập, sẵn sàng cho production. Spring Boot có quan điểm định sẵn (opinionated) về Spring và các thư viện bên thứ ba, đi kèm cấu hình mặc định hợp lý, giúp lập trình viên bắt đầu với công việc chuẩn bị tối thiểu mà vẫn có đầy đủ khả năng tùy biến.

Xuyên suốt cuốn sách, bạn sẽ có dịp dùng nhiều dự án Spring để triển khai pattern và best practice cho ứng dụng cloud native, gồm Spring Boot, Spring Cloud, Spring Data, Spring Security, Spring Session và Spring Native.

> **Lưu ý**
>
> Nếu bạn muốn tìm hiểu thêm về các tính năng lõi của Spring, có thể tìm vài cuốn sách về chủ đề này trong danh mục của Manning, gồm *Spring Start Here* của Laurențiu Spilcă (Manning, 2021) và *Spring in Action*, ấn bản thứ sáu, của Craig Walls (Manning, 2022). Bạn cũng có thể tham khảo *Spring Boot: Up & Running* của Mark Heckler (O’Reilly, 2021).

#### 2.2.2 Xây dựng một ứng dụng Spring Boot

Hãy tưởng tượng bạn được thuê để xây dựng ứng dụng Polar Bookshop cho Polarsophia. Tổ chức này quản lý một hiệu sách chuyên ngành và muốn bán trực tuyến sách về Bắc Cực và vùng Arctic. Họ đang cân nhắc cách tiếp cận cloud native.

Làm dự án thí điểm, sếp giao bạn trình diễn cho đồng nghiệp cách đi từ implementation đến production trên cloud. Ứng dụng web bạn được yêu cầu xây là Catalog Service, hiện chỉ có một trách nhiệm: chào mừng người dùng đến với danh mục sách. Dự án thí điểm này sẽ là nền móng cho các sản phẩm thật được xây dựng dưới dạng ứng dụng cloud native, nếu nó thành công và được đón nhận.

Xét mục tiêu của nhiệm vụ, bạn có thể quyết định triển khai ứng dụng thành một RESTful service có một HTTP endpoint duy nhất chịu trách nhiệm trả về thông điệp chào mừng. Thật bất ngờ, bạn chọn Spring làm technology stack chính cho service duy nhất (Catalog Service) cấu thành ứng dụng. Kiến trúc hệ thống được minh họa ở hình 2.2, và bạn sẽ tự tay build và deploy ứng dụng trong các mục tiếp theo.

![Hình 2.2. Sơ đồ kiến trúc của ứng dụng Polar Bookshop, theo mô hình C4](images/02-cloud-native-patterns-and-technologies/fig-02.png)

*Hình 2.2. Sơ đồ kiến trúc của ứng dụng Polar Bookshop, theo mô hình C4*

Ở hình 2.2, bạn thấy ký hiệu tôi sẽ dùng để biểu diễn sơ đồ kiến trúc xuyên suốt cuốn sách, theo mô hình C4 do Simon Brown tạo ra ([https://c4model.com](https://c4model.com/)). Để mô tả kiến trúc của dự án Polar Bookshop, tôi dựa vào ba abstraction của mô hình:

- *Person*: Đại diện cho một trong những người dùng của hệ thống phần mềm. Trong ví dụ của chúng ta, đó là khách hàng của hiệu sách.
- *System*: Đại diện cho toàn bộ ứng dụng bạn sẽ xây để mang lại giá trị cho người dùng. Trong ví dụ, đó là hệ thống Polar Bookshop.
- *Container*: Đại diện cho một service, hoặc application hoặc data. Đừng nhầm với Docker. Trong ví dụ, đó là Catalog Service.

Cho nhiệm vụ này, ta sẽ dùng Spring Framework và Spring Boot để làm những việc sau:

- Khai báo các dependency cần để triển khai ứng dụng.
- Bootstrap ứng dụng bằng Spring Boot.
- Triển khai một controller để expose một HTTP endpoint trả về thông điệp chào mừng.
- Chạy và dùng thử ứng dụng.

Mọi ví dụ trong sách đều dựa trên Java 17, bản long-term release mới nhất của Java tại thời điểm viết. Trước khi đi tiếp, hãy làm theo hướng dẫn ở mục A.1 của phụ lục A để cài một bản phân phối OpenJDK 17. Sau đó bảo đảm bạn có IDE hỗ trợ Java, Gradle và Spring. Tôi sẽ dùng IntelliJ IDEA, nhưng bạn cứ chọn IDE khác, như Visual Studio Code. Cuối cùng, hãy tạo tài khoản GitHub miễn phí nếu chưa có ([https://github.com](https://github.com/)). Bạn sẽ dùng nó để lưu code và định nghĩa các continuous delivery pipeline.

*KHỞI TẠO DỰ ÁN*

Xuyên suốt cuốn sách, chúng ta sẽ xây dựng nhiều ứng dụng cloud native. Tôi khuyên bạn tạo một Git repository cho mỗi ứng dụng và dùng GitHub để lưu chúng. Ở chương tiếp theo, tôi sẽ nói thêm về quản lý codebase. Còn bây giờ, hãy tạo một Git repository `catalog-service`.

Tiếp theo, bạn có thể sinh dự án từ Spring Initializr ([https://start.spring.io](https://start.spring.io/)) và lưu vào Git repository `catalog-service` vừa tạo. Spring Initializr là dịch vụ tiện lợi bạn có thể dùng từ trình duyệt hoặc qua REST API để sinh các dự án chạy trên JVM. Nó còn được tích hợp vào các IDE phổ biến như IntelliJ IDEA và Visual Studio Code. Các tham số khởi tạo cho Catalog Service được minh họa ở hình 2.3.

![Hình 2.3. Các tham số để khởi tạo dự án Catalog Service từ Spring Initializr](images/02-cloud-native-patterns-and-technologies/fig-03.png)

*Hình 2.3. Các tham số để khởi tạo dự án Catalog Service từ Spring Initializr*

Khi khởi tạo, bạn có thể cung cấp một vài chi tiết về ứng dụng muốn xây, như ở bảng 2.1.

**Bảng 2.1. Các tham số chính có thể cấu hình để sinh dự án từ Spring Initializr**

| Tham số | Mô tả | Giá trị cho Catalog Service |
|---|---|---|
| Project | Bạn có thể quyết định dùng Gradle hay Maven làm build tool cho dự án. Mọi ví dụ trong sách dùng Gradle. | Gradle |
| Language | Spring hỗ trợ ba ngôn ngữ JVM chính: Java, Kotlin và Groovy. Mọi ví dụ trong sách dùng Java. | Java |
| Spring Boot | Bạn có thể chọn phiên bản Spring Boot muốn dùng. Mọi ví dụ trong sách dùng Spring Boot 2.7.3, nhưng bản patch sau đó nào cũng được. | Spring Boot 2.7.3 |
| Group | Group ID của dự án, như dùng trong Maven repository. | `com.polarbookshop` |
| Artifact | Artifact ID của dự án, như dùng trong Maven repository. | `catalog-service` |
| Name | Tên dự án. | `catalog-service` |
| Package name | Package Java gốc của dự án. | `com.polarbookshop.catalogservice` |
| Packaging | Cách đóng gói dự án: WAR (để deploy lên application server) hoặc JAR (cho ứng dụng độc lập). Ứng dụng cloud native nên được đóng gói thành JAR, nên mọi ví dụ trong sách dùng tùy chọn đó. | JAR |
| Java | Phiên bản Java dùng để build dự án. Mọi ví dụ trong sách dùng Java 17. | 17 |
| Dependencies | Những dependency đưa vào dự án. | Spring Web |

Cấu trúc của dự án vừa sinh được minh họa ở hình 2.4. Tôi sẽ hướng dẫn bạn qua nó trong các mục tiếp theo.

![Hình 2.4. Cấu trúc của một dự án Spring Boot mới sinh từ Spring Initializr](images/02-cloud-native-patterns-and-technologies/fig-04.png)

*Hình 2.4. Cấu trúc của một dự án Spring Boot mới sinh từ Spring Initializr*

Trong code repository đi kèm sách (https://github.com/ThomasVitale/cloud-native-spring-in-action), bạn có thể tìm thấy các thư mục “begin” và “end” cho từng chương, để luôn bắt đầu với cùng thiết lập như tôi và đối chiếu kết quả cuối. Ví dụ, bạn đang đọc Chương 2, nên code liên quan nằm ở Chapter02/02-begin và Chapter02/02-end.

> **Mẹo**
>
> Trong thư mục “begin” của chương này, bạn sẽ thấy một lệnh `curl` có thể chạy trong cửa sổ Terminal để tải file zip chứa toàn bộ code cần để bắt đầu, khỏi phải sinh dự án thủ công trên trang Spring Initializr.

> **Gradle hay Maven?**
>
> Tôi dùng Gradle trong sách này, nhưng bạn cứ dùng Maven nếu muốn. Trong code repository đi kèm, bạn có thể tìm thấy bảng ánh xạ lệnh Gradle sang Maven để dễ theo dõi nếu chọn phương án thứ hai (https://github.com/ThomasVitale/cloud-native-spring-in-action). Mỗi dự án có nhu cầu khác nhau có thể khiến bạn chọn build tool này thay vì cái kia.
>
> Việc tôi chọn Gradle là sở thích cá nhân, vì hai lý do chính. Build và test một dự án Java bằng Gradle tốn ít thời gian hơn Maven, nhờ incremental build, build song song và hệ thống caching. Ngoài ra, tôi thấy ngôn ngữ build của Gradle (Gradle DSL) dễ đọc, biểu đạt và bảo trì hơn XML của Maven. Trong hệ sinh thái Spring, có dự án dùng Gradle và dự án dùng Maven. Cả hai đều là lựa chọn tốt. Tôi khuyên bạn thử cả hai và chọn công cụ giúp bạn làm việc hiệu quả hơn.

*KHÁM PHÁ CẤU HÌNH BUILD*

Mở dự án vừa khởi tạo trong IDE ưa thích và xem cấu hình build Gradle của ứng dụng Catalog Service, được định nghĩa trong file build.gradle. Ở đó có mọi thông tin bạn đã cung cấp cho Spring Initializr.

**Listing 2.1 Cấu hình build của Catalog Service**

```groovy
plugins {
  id 'org.springframework.boot' version '2.7.3'  ❶
  id 'io.spring.dependency-management' version '1.0.13.RELEASE'  ❷
  id 'java'  ❸
}

group = 'com.polarbookshop'  ❹
version = '0.0.1-SNAPSHOT'  ❺
sourceCompatibility = '17'  ❻

repositories {  ❼
  mavenCentral()
}

dependencies {  ❽
  implementation 'org.springframework.boot:spring-boot-starter-web'
  testImplementation 'org.springframework.boot:spring-boot-starter-test'
}

tasks.named('test') {
  useJUnitPlatform()  ❾
}
```

❶ Cung cấp hỗ trợ Spring Boot trong Gradle và khai báo phiên bản sử dụng

❷ Cung cấp tính năng quản lý dependency cho Spring

❸ Cung cấp hỗ trợ Java trong Gradle, thiết lập các task compile, build và test ứng dụng

❹ Group ID của dự án Catalog Service

❺ Phiên bản của ứng dụng. Mặc định là 0.0.1-SNAPSHOT.

❻ Phiên bản Java dùng để build dự án

❼ Các artifact repository để tìm dependency

❽ Các dependency ứng dụng sử dụng

❾ Bật kiểm thử với JUnit Platform do JUnit 5 cung cấp

Dự án có các dependency chính sau:

- *Spring Web* (`org.springframework.boot:spring-boot-starter-web`) cung cấp các thư viện cần thiết để xây ứng dụng web với Spring MVC và bao gồm Tomcat làm embedded server mặc định.
- *Spring Boot Test* (`org.springframework.boot:spring-boot-starter-test`) cung cấp nhiều thư viện và tiện ích để test ứng dụng, gồm Spring Test, JUnit, AssertJ và Mockito. Nó được tự động đưa vào mọi dự án Spring Boot.

> **Lưu ý**
>
> Spring Boot cung cấp các starter dependency tiện lợi, gom sẵn mọi thư viện cần cho một trường hợp sử dụng cụ thể và lo chọn các phiên bản tương thích với nhau. Tính năng này đơn giản hóa đáng kể cấu hình build.

Tên dự án được định nghĩa trong file thứ hai là settings.gradle:

```groovy
rootProject.name = 'catalog-service'
```

*BOOTSTRAP ỨNG DỤNG*

Ở mục trước, bạn đã khởi tạo dự án Catalog Service và chọn đóng gói dạng JAR. Mọi ứng dụng Java đóng gói thành JAR phải có method `public static void main(String[] args)` được thực thi lúc khởi động, và Spring Boot cũng vậy. Trong Catalog Service, class `CatalogServiceApplication` được sinh tự động khi khởi tạo; đó là nơi định nghĩa method `main()`, và cũng là cách ứng dụng Spring Boot được chạy.

**Listing 2.2 Class bootstrap của Catalog Service**

```java
package com.polarbookshop.catalogservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication  ❶
public class CatalogServiceApplication {
  public static void main(String[] args) {  ❷
   SpringApplication.run(CatalogServiceApplication.class, args);
  }
}
```

❶ Định nghĩa một Spring configuration class và kích hoạt component scanning cùng auto-configuration của Spring Boot

❷ Method dùng để khởi chạy ứng dụng. Nó đăng ký class hiện tại để chạy trong giai đoạn bootstrap của ứng dụng.

Annotation `@SpringBootApplication` là lối tắt gồm ba annotation:

- `@Configuration` đánh dấu class là nguồn định nghĩa bean.
- `@ComponentScan` bật component scanning để tự động tìm và đăng ký bean vào Spring context.
- `@EnableAutoConfiguration` bật khả năng auto-configuration của Spring Boot.

Auto-configuration của Spring Boot được kích hoạt bởi nhiều điều kiện, như sự có mặt của class nhất định trong classpath, sự tồn tại của bean cụ thể, hay giá trị của một số property. Vì dự án Catalog Service phụ thuộc vào `spring-boot-starter-web`, Spring Boot sẽ khởi tạo một instance Tomcat embedded và áp cấu hình tối thiểu cần thiết để ứng dụng web chạy được gần như tức thì.

Phần thiết lập ứng dụng thế là xong. Giờ hãy expose một HTTP endpoint từ Catalog Service.

*TRIỂN KHAI CONTROLLER*

Đến đây, ta mới xem dự án như Spring Initializr sinh ra. Đã đến lúc triển khai business logic cho ứng dụng.

Catalog Service sẽ expose một HTTP endpoint `GET` trả về lời chào thân thiện để đón người dùng đến danh mục sách. Bạn có thể định nghĩa handler cho nó trong một controller class. Hình 2.5 cho thấy luồng tương tác.

![Hình 2.5. Tương tác giữa người dùng và ứng dụng để nhận thông điệp chào mừng từ HTTP endpoint do Catalog Service expose](images/02-cloud-native-patterns-and-technologies/fig-05.png)

*Hình 2.5. Tương tác giữa người dùng và ứng dụng để nhận thông điệp chào mừng từ HTTP endpoint do Catalog Service expose*

Trong dự án Catalog Service, tạo class `HomeController` mới và triển khai một method chịu trách nhiệm xử lý request `GET` đến root endpoint (`/`).

**Listing 2.3 Định nghĩa một HTTP endpoint trả về thông điệp chào mừng**

```java
package com.polarbookshop.catalogservice;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController  ❶
public class HomeController {

  @GetMapping("/")  ❷
  public String getGreeting() {
    return "Welcome to the book catalog!";
  }
}
```

❶ Đánh dấu class định nghĩa các handler cho REST/HTTP endpoint

❷ Xử lý request GET đến root endpoint

Annotation `@RestController` xác định một class là controller xử lý các HTTP request đến. Với annotation `@GetMapping`, bạn có thể đánh dấu method `getGreeting()` là handler cho request `GET` đến root endpoint (`/`). Mọi request `GET` đến endpoint đó sẽ được method này xử lý. Ở chương tiếp theo, tôi sẽ trình bày chi tiết hơn cách xây RESTful service với Spring.

*TEST ỨNG DỤNG*

Khi tạo dự án Spring từ Spring Initializr, bạn có sẵn một thiết lập test cơ bản. Trong file build.gradle, bạn tự động có các dependency cần để test ứng dụng Spring. Ngoài ra, một test class được sinh tự động. Hãy xem class `CatalogServiceApplicationTests` trông như thế nào sau khi bạn khởi tạo dự án.

**Listing 2.4 Test class tự sinh kiểm tra Spring context**

```java
package com.polarbookshop.catalogservice;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest  ❶
class CatalogServiceApplicationTests {

  @Test  ❷
  void contextLoads() {  ❸
  }
}
```

❶ Cung cấp thiết lập để test ứng dụng Spring Boot

❷ Đánh dấu một test case

❸ Test rỗng dùng để xác minh application context được nạp đúng

Test class mặc định được đánh dấu bằng annotation `@SpringBootTest`, cung cấp nhiều tính năng hữu ích để test ứng dụng Spring Boot. Tôi sẽ trình bày chúng chi tiết hơn xuyên suốt cuốn sách. Hiện tại, chỉ cần biết nó nạp toàn bộ Spring application context để test chạy trong đó. Hiện chỉ có một test case, và nó rỗng: nó dùng để xác minh Spring context được nạp đúng.

Mở cửa sổ Terminal, chuyển đến thư mục gốc của ứng dụng (`catalog-service`), và chạy Gradle task `test` để thực thi test của ứng dụng.

```bash
$ ./gradlew test
```

Task phải thành công và test màu xanh, nghĩa là ứng dụng Spring khởi động được mà không lỗi. Còn HTTP endpoint thì sao? Hãy cùng xem.

*CHẠY ỨNG DỤNG*

Bạn đã triển khai xong ứng dụng, nên có thể chạy nó. Có nhiều cách làm, và tôi sẽ chỉ một số cách sau. Hiện tại, bạn có thể dùng task do Spring Boot Gradle plugin cung cấp: `bootRun`.

Từ cùng cửa sổ Terminal nơi bạn chạy test, chạy lệnh này:

```bash
$ ./gradlew bootRun
```

Ứng dụng sẽ chạy trong một giây và sẵn sàng nhận request. Ở hình 2.6, bạn thấy log được xuất trong giai đoạn khởi động.

![Hình 2.6. Log khởi động của ứng dụng Catalog Service](images/02-cloud-native-patterns-and-technologies/fig-06.png)

*Hình 2.6. Log khởi động của ứng dụng Catalog Service*

Từ log ở hình 2.6, bạn sẽ thấy giai đoạn khởi động gồm hai bước chính:

- Khởi tạo và chạy server Tomcat embedded (mặc định lắng nghe port 8080 qua HTTP)
- Khởi tạo và chạy Spring application context

Đến lúc này, bạn có thể xác minh HTTP endpoint hoạt động đúng ý chưa. Mở cửa sổ trình duyệt, vào http://localhost:8080/, và sẵn sàng được chào mừng đến danh mục sách của Polar Bookshop.

```text
Welcome to the book catalog!
```

Phần phát triển của ứng dụng Polar Bookshop đã xong: bạn có ứng dụng Catalog Service chào mừng người dùng đến danh mục sách. Nhớ dừng process `bootRun` (Ctrl-C) để ngừng ứng dụng trước khi đi tiếp.

Bước tiếp theo là deploy ứng dụng lên cloud. Để nó portable trên mọi hạ tầng cloud, trước hết bạn nên container hóa nó. Đến lượt Docker.

### 2.3 Container hóa ứng dụng bằng Docker

Ứng dụng Catalog Service đang hoạt động. Tuy nhiên, trước khi deploy lên cloud, bạn nên container hóa nó. Vì sao? Container cung cấp sự cô lập với môi trường xung quanh, và được trang bị mọi dependency ứng dụng cần để chạy.

Trong trường hợp của chúng ta, phần lớn dependency do Gradle quản lý và được đóng gói cùng ứng dụng (artifact JAR). Nhưng Java runtime không nằm trong đó. Không có container, bạn sẽ phải cài Java runtime trên mọi máy muốn deploy ứng dụng. Container hóa ứng dụng nghĩa là nó sẽ self-contained và portable trên mọi môi trường cloud. Với container, bạn có thể quản lý mọi ứng dụng theo một cách chuẩn, bất kể ngôn ngữ hay framework dùng để viết chúng.

*Open Container Initiative* (OCI), một dự án của Linux Foundation, định nghĩa các chuẩn công nghiệp để làm việc với container ([https://opencontainers.org](https://opencontainers.org/)). Cụ thể, OCI Image Specification định nghĩa cách build container image, OCI Runtime Specification định nghĩa cách chạy các image đó, và OCI Distribution Specification định nghĩa cách phân phối chúng. Công cụ ta sẽ dùng để làm việc với container là Docker ([www.docker.com](http://www.docker.com/)), tuân thủ các đặc tả OCI.

Docker là một platform mã nguồn mở “cung cấp khả năng đóng gói và chạy ứng dụng trong một môi trường được cô lập lỏng gọi là container” ([https://docs.docker.com](https://docs.docker.com/)). *Docker* cũng là tên công ty đứng sau công nghệ này, một thành viên sáng lập của OCI. Cùng thuật ngữ đó còn được dùng trong một số sản phẩm thương mại của họ. Khi tôi viết *Docker*, trừ khi ghi chú khác, tôi muốn nói đến platform mã nguồn mở mà ta sẽ dùng để build và chạy container.

Trước khi đi tiếp, hãy làm theo hướng dẫn ở mục A.2 của phụ lục A để cài đặt và cấu hình Docker trên môi trường phát triển.

#### 2.3.1 Giới thiệu Docker: Image và container

Khi cài platform Docker trên máy, bạn có gói Docker Engine với kiến trúc client/server. *Docker server* chứa *Docker daemon*, một process chạy nền chịu trách nhiệm tạo và quản lý các đối tượng Docker như image, container, volume và network. Máy chạy Docker server được gọi là *Docker host*. Mỗi máy bạn muốn chạy container phải là Docker host, nên phải có Docker daemon đang chạy. Tính portable của container có được nhờ chính process daemon này.

Docker daemon expose một API mà bạn có thể dùng để gửi chỉ thị, chẳng hạn chạy container hay tạo volume. *Docker client* nói chuyện với daemon qua API đó. Client dựa trên command line và có thể dùng để tương tác với Docker daemon bằng script (ví dụ Docker Compose) hoặc trực tiếp qua Docker CLI.

Ngoài hai thành phần client và server của Docker Engine, một yếu tố thiết yếu khác của platform là *container registry*, có chức năng tương tự Maven repository. Trong khi Maven repository dùng để lưu trữ và phân phối thư viện Java, container registry làm việc tương tự cho container image, và tuân theo OCI Distribution Specification. Ta phân biệt registry công khai và riêng tư. Công ty Docker cung cấp registry công khai Docker Hub ([https://hub.docker.com](https://hub.docker.com/)), được cấu hình mặc định trong bản cài Docker trên máy và lưu image của nhiều dự án mã nguồn mở phổ biến như Ubuntu, PostgreSQL và OpenJDK.

Dựa trên mô tả kiến trúc trong tài liệu Docker ([https://docs.docker.com](https://docs.docker.com/)), hình 2.7 cho thấy Docker client, Docker server và container registry tương tác thế nào.

![Hình 2.7. Docker Engine có kiến trúc client/server và tương tác với registry.](images/02-cloud-native-patterns-and-technologies/fig-07.png)

*Hình 2.7. Docker Engine có kiến trúc client/server và tương tác với registry.*

Docker daemon quản lý nhiều đối tượng. Hiện ta tập trung vào image và container.

Một *container image* (hay gọi gọn là *image*) là gói thực thi nhẹ chứa mọi thứ cần để chạy ứng dụng bên trong. Định dạng *Docker image* được dùng nhiều nhất để tạo container image, và đã được dự án OCI chuẩn hóa (trong OCI Image Specification). Image OCI có thể được tạo từ đầu bằng cách định nghĩa các chỉ thị trong `Dockerfile`, một file văn bản chứa mọi bước để sinh image. Thông thường, image được tạo dựa trên một image khác. Ví dụ, bạn có thể build image dựa trên image OpenJDK, rồi thêm ứng dụng Java lên trên. Sau khi tạo, image có thể được push lên container registry như Docker Hub. Mỗi image được định danh bằng tên gốc và tag, trong đó tag thường là số phiên bản. Ví dụ, image Ubuntu phiên bản 22.04 tên là `ubuntu:22.04`. Dấu hai chấm ngăn cách tên gốc và phiên bản.

Một *container* là một instance chạy được của container image. Bạn có thể quản lý vòng đời container bằng Docker CLI hoặc Docker Compose: start, stop, update và delete. Container được định nghĩa bởi image nó dựa trên và cấu hình cung cấp lúc khởi động (ví dụ environment variable để tùy biến container). Mặc định, container được cô lập với nhau và với máy host, nhưng bạn có thể cho chúng expose service ra bên ngoài qua các port cụ thể bằng quá trình gọi là *port forwarding* hay *port mapping*. Container có thể có tên bất kỳ. Nếu bạn không đặt, Docker server sẽ gán tên ngẫu nhiên, như `bazinga_schrodinger`. Để chạy image OCI thành container, bạn cần Docker hoặc container runtime nào khác tương thích với đặc tả OCI.

Khi muốn chạy container mới, bạn có thể dùng Docker CLI để tương tác với Docker daemon; daemon kiểm tra xem image chỉ định đã có trên server local chưa. Nếu chưa, nó tìm image trên registry, tải về rồi dùng để chạy container. Workflow này cũng được thể hiện ở hình 2.7.

> **Docker trên macOS và Windows hoạt động thế nào?**
>
> Ở chương trước, bạn đã biết container dùng chung kernel hệ điều hành và dựa vào các tính năng Linux như namespaces và cgroups. Ta sẽ dùng Docker để chạy ứng dụng Spring Boot trong Linux container, nhưng Docker làm sao hoạt động trên máy macOS hay Windows?
>
> Khi cài Docker trên hệ điều hành Linux, bạn có đầy đủ Docker Engine trên máy Linux host. Tuy nhiên, nếu cài *Docker Desktop for Mac* hay *Docker Desktop for Windows*, chỉ Docker client được cài trên máy macOS/Windows host. Bên dưới, một virtual machine nhẹ được cấu hình với Linux, và thành phần Docker server được cài trên máy đó. Là người dùng, bạn có trải nghiệm gần như trên máy Linux; khó nhận ra khác biệt. Nhưng thực tế, mỗi khi dùng Docker CLI để thao tác, bạn đang tương tác với một Docker server trên máy khác (virtual machine chạy Linux).
>
> Bạn có thể tự kiểm chứng bằng cách khởi động Docker và chạy lệnh `docker version`. Bạn sẽ thấy Docker client chạy trên kiến trúc `darwin/amd64` (trên macOS) hoặc `windows/amd64` (trên Windows), trong khi Docker server chạy trên `linux/amd64`.

```text
$ docker version
Client:
 Cloud integration: v1.0.24
 Version:           20.10.14
 API version:       1.41
 Go version:        go1.16.15
 Git commit:        a224086
 Built:             Thu Mar 24 01:49:20 2022
 OS/Arch:           darwin/amd64
 Context:           default
 Experimental:      true

Server:
 Engine:
  Version:          20.10.14
  API version:      1.41 (minimum version 1.12)
  Go version:       go1.16.15
  Git commit:       87a90dc
  Built:            Thu Mar 24 01:45:44 2022
  OS/Arch:          linux/amd64
  Experimental:     false
```

> Docker hỗ trợ cả các kiến trúc khác ngoài AMD64. Ví dụ, nếu dùng MacBook với Apple Silicon (chip dựa trên ARM), bạn sẽ thấy Docker client chạy trên kiến trúc `darwin/arm64` và Docker server trên `linux/arm64`.

#### 2.3.2 Chạy ứng dụng Spring dưới dạng container

Hãy quay lại Catalog Service và xem cách chạy nó thành container. Có nhiều cách, nhưng ở đây bạn sẽ dùng tích hợp sẵn có của Spring Boot với Cloud Native Buildpacks ([https://buildpacks.io](https://buildpacks.io/)), một dự án do Heroku và Pivotal khởi xướng, nay do CNCF quản lý. Nó cung cấp abstraction mức cao để tự động chuyển source code ứng dụng thành container image, thay vì dùng `Dockerfile` ở mức thấp.

Paketo Buildpacks (một implementation của đặc tả Cloud Native Buildpacks) được tích hợp đầy đủ với Spring Boot Plugin, cho cả Gradle lẫn Maven. Nghĩa là bạn có thể container hóa ứng dụng Spring Boot mà không cần tải thêm công cụ, cung cấp thêm dependency hay viết Dockerfile.

Chương 6 sẽ mô tả dự án Cloud Native Buildpacks hoạt động thế nào và cách cấu hình nó để container hóa ứng dụng Spring Boot. Hiện tại, tôi cho bạn xem trước một chút tính năng của nó.

Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service (`catalog-service`), và chạy Gradle task `bootBuildImage`. Đó là tất cả những gì cần làm để đóng gói ứng dụng thành container image, với Cloud Native Buildpacks làm việc bên dưới.

```bash
$ ./gradlew bootBuildImage
```

> **Cảnh báo**
>
> Khi tôi viết sách, dự án Paketo đang làm việc để hỗ trợ image ARM64. Bạn có thể theo dõi tiến độ tính năng này trên dự án Paketo Buildpacks ở GitHub: https://github.com/paketo-buildpacks/stacks/issues/51. Trước khi hoàn tất, bạn vẫn có thể dùng Buildpacks để build container và chạy bằng Docker Desktop trên máy Apple Silicon, nhưng quá trình build và khởi động ứng dụng sẽ chậm hơn bình thường. Cho đến khi có hỗ trợ chính thức, bạn có thể dùng lệnh sau, trỏ đến phiên bản thử nghiệm của Paketo Buildpacks hỗ trợ ARM64: `./gradlew bootBuildImage --builder ghcr.io/thomasvitale/java-builder-arm64`. Lưu ý đây là bản thử nghiệm, chưa sẵn sàng cho production. Để biết thêm, xem tài liệu trên GitHub: https://github.com/ThomasVitale/paketo-arm64.

Lần đầu chạy task, sẽ mất khoảng một phút để tải các package mà Buildpacks dùng để tạo container image. Lần sau chỉ mất vài giây. Image kết quả mặc định được đặt tên `catalog-service:0.0.1-SNAPSHOT` (`<project_name>:<version>`). Bạn có thể chạy lệnh sau để xem chi tiết image vừa tạo:

```text
$ docker images catalog-service:0.0.1-SNAPSHOT
REPOSITORY        TAG              IMAGE ID       CREATED        SIZE
catalog-service   0.0.1-SNAPSHOT   f0247a113eff   42 years ago   275MB
```

> **Lưu ý**
>
> Có thể bạn đã nhận thấy trong output của lệnh trên, image trông như được tạo 42 năm trước. Đó là quy ước Cloud Native Buildpacks dùng để đạt reproducible build. Các lần chạy lệnh build sau phải cho cùng output nếu input không đổi. Dùng timestamp tạo chính xác sẽ khiến điều đó bất khả thi, nên Cloud Native Buildpacks dùng một timestamp quy ước (ngày 1 tháng 1 năm 1980).

Việc cuối cùng là chạy image và xác minh ứng dụng đã container hóa hoạt động đúng. Mở cửa sổ Terminal và chạy lệnh sau:

```bash
$ docker run --rm --name catalog-service -p 8080:8080 \
    catalog-service:0.0.1-SNAPSHOT
```

> **Cảnh báo**
>
> Nếu bạn chạy container trên máy Apple Silicon, lệnh trên có thể trả về thông báo như “WARNING: The requested image’s platform (linux/amd64) does not match the detected host platform (linux/arm64/v8) and no specific platform was requested.” Trong trường hợp đó, bạn cần thêm một tham số vào lệnh trên (trước tên image) cho đến khi Paketo Buildpacks hỗ trợ ARM64: `--platform linux/amd64`.

Bạn có thể xem hình 2.8 để biết mô tả của lệnh.

![Hình 2.8. Lệnh Docker để khởi động một ứng dụng đã container hóa từ image](images/02-cloud-native-patterns-and-technologies/fig-08.png)

*Hình 2.8. Lệnh Docker để khởi động một ứng dụng đã container hóa từ image*

Mở cửa sổ trình duyệt, vào `http://localhost:8080/`, và xác minh bạn vẫn nhận được lời chào như trước.

```text
Welcome to the book catalog!
```

Khi xong, dừng container bằng Ctrl-C.

Ở Chương 6, bạn sẽ tìm hiểu thêm cách Docker hoạt động, cách container image được build từ ứng dụng Spring Boot và cách dùng container registry. Tôi cũng sẽ chỉ cách dùng Docker Compose để quản lý container thay vì dùng Docker CLI.

### 2.4 Quản lý container bằng Kubernetes

Đến đây, bạn đã xây một ứng dụng web bằng Spring Boot (Catalog Service), container hóa nó bằng Cloud Native Buildpacks và chạy bằng Docker. Để hoàn thành dự án thí điểm Polar Bookshop, bạn phải làm bước cuối: deploy ứng dụng lên môi trường cloud. Để làm vậy, bạn sẽ dùng Kubernetes, công cụ đã trở thành chuẩn trên thực tế cho container orchestration. Tôi sẽ cung cấp thêm chi tiết về Kubernetes ở các chương sau, nhưng muốn bạn nếm thử cách nó hoạt động và cách dùng nó để deploy ứng dụng web.

*Kubernetes* (thường viết tắt là *K8s*) là hệ thống mã nguồn mở để tự động hóa việc deploy, scale và quản lý ứng dụng đã container hóa ([https://kubernetes.io](https://kubernetes.io/)). Khi làm việc với container trong Docker, đích deployment của bạn là một máy. Trong ví dụ ở mục trước, đó là máy tính của bạn. Trong kịch bản khác, có thể là một virtual machine (VM). Dù sao đi nữa, đó là deploy container lên một máy cụ thể. Tuy nhiên, khi cần deploy container mà không downtime, scale chúng bằng elasticity của cloud, hay kết nối chúng giữa các host khác nhau, bạn sẽ cần thứ gì đó hơn một container engine. Thay vì deploy lên một máy cụ thể, bạn deploy lên một cluster máy, và Kubernetes, bên cạnh nhiều việc khác, quản lý cluster đó cho bạn. Tôi đã trình bày sự phân biệt này ở chương trước trong phần topology. Hình 2.9 nhắc lại các đích deployment khác nhau trong topology container và topology orchestration.

![Hình 2.9. Đích deployment của container là một máy, còn với orchestrator là một cluster.](images/02-cloud-native-patterns-and-technologies/fig-09.png)

*Hình 2.9. Đích deployment của container là một máy, còn với orchestrator là một cluster.*

Trước khi đi tiếp, hãy làm theo hướng dẫn ở mục A.3 của phụ lục A để cài minikube và dựng Kubernetes cluster trên môi trường phát triển local. Cài xong, bạn có thể khởi động cluster Kubernetes local bằng lệnh sau:

```bash
$ minikube start
```

#### 2.4.1 Giới thiệu Kubernetes: Deployment, Pod và Service

Kubernetes là container orchestrator mã nguồn mở do CNCF quản lý. Chỉ trong vài năm, nó đã trở thành giải pháp được dùng nhiều nhất cho container orchestration, và mọi cloud provider lớn đều có dịch vụ Kubernetes. Kubernetes có thể chạy trên desktop, trong data center on premises, trên cloud, thậm chí trên thiết bị IoT.

Khi dùng topology container, bạn cần một máy có container runtime. Với Kubernetes, bạn chuyển sang topology orchestration, nghĩa là bạn cần một cluster. Một *cluster* Kubernetes là tập hợp các máy worker (*node*) chạy ứng dụng đã container hóa. Mỗi cluster có ít nhất một worker node. Với minikube, bạn có thể dễ dàng tạo cluster một node trên máy local. Trong production, bạn sẽ dùng cluster do cloud provider quản lý.

Một cluster Kubernetes gồm các máy gọi là *worker node*, trên đó các ứng dụng đã container hóa được deploy. Chúng cung cấp năng lực như CPU, bộ nhớ, mạng và lưu trữ để container chạy được và kết nối mạng.

*Control plane* là tầng container orchestration quản lý các worker node. Nó expose API và interface để định nghĩa, deploy và quản lý vòng đời container. Nó cung cấp mọi thành phần thiết yếu triển khai các tính năng điển hình của orchestrator, như quản lý cluster, scheduling và health monitoring.

> **Lưu ý**
>
> Trong ngữ cảnh container orchestration, *scheduling* nghĩa là ghép một container instance với một node nơi nó sẽ chạy. Việc ghép dựa trên một tập tiêu chí, gồm việc node có đủ tài nguyên tính toán để chạy container hay không.

Bạn có thể tương tác với Kubernetes qua CLI client là kubectl, công cụ giao tiếp với control plane để thực hiện thao tác trên các worker node. Client không tương tác trực tiếp với worker node. Hình 2.10 cho thấy các thành phần ở mức cao của kiến trúc Kubernetes.

![Hình 2.10. Các thành phần chính của Kubernetes là API, control plane và worker node.](images/02-cloud-native-patterns-and-technologies/fig-10.png)

*Hình 2.10. Các thành phần chính của Kubernetes là API, control plane và worker node.*

Kubernetes có thể quản lý nhiều đối tượng khác nhau, built-in hoặc custom. Trong mục này, bạn sẽ dùng Pod, Deployment và Service.

- *Pod*: Đơn vị deploy nhỏ nhất, có thể chứa một hoặc nhiều container. Một Pod thường chỉ chứa một ứng dụng của bạn. Nó cũng có thể chứa thêm container hỗ trợ ứng dụng chính (như container cung cấp chức năng bổ sung, ví dụ logging, hay tác vụ quản trị chạy ở bước khởi tạo). Kubernetes quản lý Pod chứ không trực tiếp quản lý container.
- *Deployment*: Deployment cho Kubernetes biết trạng thái deploy mong muốn của ứng dụng. Với mỗi instance, nó tạo một Pod và giữ cho Pod khỏe mạnh. Ngoài những việc khác, Deployment cho phép bạn quản lý các Pod như một tập.
- *Service*: Một Deployment (tập Pod) có thể được expose cho các node khác trong cluster hoặc ra bên ngoài bằng cách định nghĩa Service, đồng thời lo cân bằng tải giữa các Pod instance.

> **Lưu ý**
>
> Xuyên suốt cuốn sách, tôi viết hoa các resource Kubernetes để phân biệt khi cùng thuật ngữ được dùng với nghĩa khác. Ví dụ, tôi dùng *service* khi nói về ứng dụng, còn viết *Service* khi muốn nói đến đối tượng Kubernetes.

Khi muốn chạy ứng dụng mới, bạn có thể định nghĩa một *resource manifest*, file mô tả trạng thái mong muốn của ứng dụng. Ví dụ, bạn có thể chỉ định ứng dụng được nhân bản năm lần và expose ra bên ngoài qua port 8080. Resource manifest thường được viết bằng YAML. Sau đó bạn dùng client kubectl yêu cầu control plane tạo các resource mô tả trong manifest. Cuối cùng, control plane xử lý request bằng các thành phần nội bộ và tạo resource trên các worker node. Control plane vẫn dựa vào container registry để lấy image được định nghĩa trong resource manifest. Workflow này cũng được thể hiện ở hình 2.10.

#### 2.4.2 Chạy ứng dụng Spring trên Kubernetes

Hãy quay lại dự án Polar Bookshop. Ở mục trước, bạn đã container hóa ứng dụng Catalog Service. Giờ là lúc deploy nó lên cluster bằng Kubernetes. Bạn đã có cluster đang chạy trên môi trường local. Cái bạn cần là một resource manifest.

Cách chuẩn để tương tác với Kubernetes là qua các chỉ thị declarative mà bạn định nghĩa trong file YAML hoặc JSON. Tôi sẽ chỉ cách viết resource manifest ở Chương 7. Trước đó, bạn có thể dùng Kubernetes CLI như đã làm với Docker.

Trước hết, bạn cần bảo Kubernetes deploy Catalog Service từ một container image. Bạn đã build một image trước đó (`catalog-service:0.0.1-SNAPSHOT`). Mặc định, minikube dùng registry Docker Hub để pull image, và nó không truy cập được image local của bạn. Do đó nó sẽ không tìm thấy image bạn build cho Catalog Service. Nhưng đừng lo: bạn có thể import thủ công image vào cluster local.

Mở cửa sổ Terminal và chạy lệnh sau:

```bash
$ minikube image load catalog-service:0.0.1-SNAPSHOT
```

Đơn vị deploy sẽ là Pod, nhưng bạn không quản lý Pod trực tiếp. Thay vào đó, bạn để Kubernetes lo. Pod là instance của ứng dụng, và vì vậy chúng là ephemeral. Để đạt mục tiêu cloud native, bạn muốn platform lo việc khởi tạo Pod, sao cho khi một Pod chết, nó được thay bằng Pod khác. Cái bạn cần là resource *Deployment*, khiến Kubernetes tạo instance ứng dụng dưới dạng resource *Pod*.

Từ cửa sổ Terminal, chạy lệnh sau:

```bash
$ kubectl create deployment catalog-service \
    --image=catalog-service:0.0.1-SNAPSHOT
```

Bạn có thể xem hình 2.11 để biết mô tả của lệnh.

![Hình 2.11. Lệnh Kubernetes để tạo một Deployment từ container image. Kubernetes sẽ lo việc tạo Pod cho ứng dụng.](images/02-cloud-native-patterns-and-technologies/fig-11.png)

*Hình 2.11. Lệnh Kubernetes để tạo một Deployment từ container image. Kubernetes sẽ lo việc tạo Pod cho ứng dụng.*

Bạn có thể xác minh việc tạo đối tượng Deployment như sau:

```text
$ kubectl get deployment
NAME              READY   UP-TO-DATE   AVAILABLE   AGE
catalog-service   1/1     1            1           7s
```

Ở hậu trường, Kubernetes đã tạo một Pod cho ứng dụng được định nghĩa trong resource Deployment. Bạn có thể xác minh việc tạo đối tượng Pod như sau:

```text
$ kubectl get pod
NAME                               READY   STATUS    RESTARTS   AGE
catalog-service-5b9c996675-nzbhd   1/1     Running   0          21s
```

> **Mẹo**
>
> Bạn có thể xem log ứng dụng bằng lệnh `kubectl logs deployment/catalog-service`.

Mặc định, ứng dụng chạy trong Kubernetes không truy cập được. Hãy sửa điều đó. Trước hết, bạn có thể expose Catalog Service cho cluster qua resource Service bằng lệnh sau:

```bash
$ kubectl expose deployment catalog-service \
    --name=catalog-service \
    --port=8080
```

Hình 2.12 mô tả lệnh này.

![Hình 2.12. Lệnh Kubernetes để expose một Deployment thành Service. Ứng dụng Catalog Service sẽ được expose cho mạng của cluster qua port 8080.](images/02-cloud-native-patterns-and-technologies/fig-12.png)

*Hình 2.12. Lệnh Kubernetes để expose một Deployment thành Service. Ứng dụng Catalog Service sẽ được expose cho mạng của cluster qua port 8080.*

Đối tượng Service expose ứng dụng cho các thành phần khác bên trong cluster. Bạn có thể xác minh nó được tạo đúng bằng lệnh sau:

```text
$ kubectl get service catalog-service
NAME              TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
catalog-service   ClusterIP   10.96.141.159   <none>        8080/TCP   …
```

Sau đó bạn có thể forward traffic từ một port local trên máy (ví dụ `8000`) đến port mà Service expose trong cluster (`8080`). Nhớ port mapping trong Docker chứ? Cái này hoạt động tương tự. Output của lệnh sẽ cho biết port forwarding đã được cấu hình đúng chưa:

```text
$ kubectl port-forward service/catalog-service 8000:8080
Forwarding from 127.0.0.1:8000 -> 8080
Forwarding from [::1]:8000 -> 8080
```

Bạn có thể xem hình 2.13 để biết mô tả của lệnh.

![Hình 2.13. Lệnh Kubernetes để forward một port từ localhost đến một Service trong cluster. Ứng dụng Catalog Service sẽ được expose cho localhost qua port 8000.](images/02-cloud-native-patterns-and-technologies/fig-13.png)

*Hình 2.13. Lệnh Kubernetes để forward một port từ localhost đến một Service trong cluster. Ứng dụng Catalog Service sẽ được expose cho localhost qua port 8000.*

Giờ mỗi khi bạn truy cập port 8000 trên localhost, bạn sẽ được forward đến Service trong cluster Kubernetes chịu trách nhiệm expose ứng dụng Catalog Service. Mở cửa sổ trình duyệt, vào `http://localhost:8000/` (nhớ dùng `8000` chứ không phải `8080`), và xác minh bạn vẫn nhận được lời chào như trước.

```text
Welcome to the book catalog!
```

Làm tốt lắm! Bạn đã bắt đầu với một ứng dụng Java viết bằng Spring Boot. Rồi bạn container hóa nó bằng Cloud Native Buildpacks và chạy trên Docker. Cuối cùng, bạn dùng Kubernetes để deploy ứng dụng lên cluster. Đúng là cluster local, nhưng nó hoàn toàn có thể là cluster ở xa trên cloud. Cái hay của quy trình này là nó hoạt động giống nhau bất kể môi trường. Bạn có thể dùng đúng cách đó để deploy Catalog Service lên cluster trong hạ tầng public cloud. Tuyệt đúng không?

Ở Chương 7, bạn sẽ làm việc nhiều hơn với Kubernetes. Còn giờ, hãy dừng process port-forwarding bằng Ctrl-C, xóa Service bằng `kubectl delete service catalog-service`, và xóa Deployment bằng `kubectl delete deployment catalog-service`. Cuối cùng, bạn có thể dừng cluster Kubernetes bằng `minikube stop`.

### 2.5 Polar Bookshop: Một ứng dụng cloud native

Trong sách này, tôi muốn cung cấp ví dụ code thực tế thường xuyên nhất có thể. Giờ bạn đã khám phá một số khái niệm chính và tự tay build, container hóa và deploy một ứng dụng Spring, hãy làm một dự án phức tạp hơn chút: một hiệu sách trực tuyến. Trong phần còn lại của sách, tôi sẽ hướng dẫn bạn phát triển một hệ thống cloud native hoàn chỉnh dựa trên các ứng dụng Spring, container hóa nó và deploy bằng Kubernetes trên public cloud.

Với mỗi khái niệm ở các chương sau, tôi sẽ chỉ cách áp dụng nó vào một kịch bản cloud native thực tế để bạn học qua thực hành trọn vẹn. Nhớ rằng mọi code dùng trong sách đều có trên GitHub repository của sách.

Mục này sẽ định nghĩa yêu cầu cho dự án cloud native ta sẽ xây, và mô tả kiến trúc của nó. Sau đó tôi phác thảo các công nghệ và pattern chính sẽ dùng để triển khai.

#### 2.5.1 Hiểu yêu cầu của hệ thống

Polar Bookshop là hiệu sách chuyên ngành có sứ mệnh truyền bá kiến thức và thông tin về Bắc Cực và vùng Arctic, nơi hiệu sách tọa lạc: lịch sử, địa lý, động vật của Arctic, v.v. Tổ chức quản lý hiệu sách, Polarsophia, đã quyết định bắt đầu bán sách trực tuyến để đưa chúng ra khắp thế giới, nhưng đó chỉ là khởi đầu. Dự án rất tham vọng, và tầm nhìn bao gồm một bộ sản phẩm phần mềm để hoàn thành sứ mệnh của Polarsophia. Sau dự án thí điểm thành công ở phần đầu chương này, tổ chức đã quyết định lên đường trên hành trình cloud native.

Xuyên suốt cuốn sách, bạn sẽ xây phần lõi của một hệ thống có vô vàn khả năng về chức năng và tích hợp. Ban quản lý dự định đưa ra tính năng mới theo các iteration ngắn, rút ngắn time to market và nhận phản hồi sớm từ người dùng. Mục tiêu của họ là đưa hiệu sách đến gần mọi người, ở mọi nơi, nên ứng dụng phải scalable cao. Với khán giả toàn cầu, hệ thống như vậy cần high availability, nên resilience là thiết yếu.

Polarsophia là tổ chức nhỏ, và cần tối ưu chi phí, đặc biệt là chi phí hạ tầng. Họ không đủ khả năng tự xây data center, nên đã quyết định thuê phần cứng IT từ bên thứ ba.

Đến đây, có lẽ bạn nhận ra một số lý do các công ty chuyển lên cloud. Đó là việc ta sẽ làm cho ứng dụng Polar Bookshop. Dĩ nhiên, nó sẽ là ứng dụng cloud native.

Sách sẽ được bán qua ứng dụng. Khi khách mua một cuốn sách, họ phải kiểm tra được trạng thái đơn hàng. Hai nhóm người sẽ dùng ứng dụng Polar Bookshop:

- Khách hàng có thể duyệt sách trong danh mục, mua sách và kiểm tra đơn hàng.
- Nhân viên có thể quản lý sách, cập nhật sách hiện có và thêm mục mới vào danh mục.

Hình 2.14 mô tả kiến trúc của hệ thống cloud native Polar Bookshop. Như bạn thấy, nó gồm nhiều service. Một số sẽ triển khai business logic của hệ thống để cung cấp chức năng đã nêu. Các service khác sẽ triển khai những mối quan tâm chung như cấu hình tập trung. Để rõ ràng, hình không thể hiện các service phụ trách bảo mật và observability. Bạn sẽ tìm hiểu về chúng ở phần sau của sách.

Ở các chương tiếp theo, tôi sẽ hướng dẫn bạn qua hình 2.14 chi tiết hơn, bổ sung thông tin về từng service cụ thể và dùng các góc nhìn khác nhau để trực quan hóa hệ thống ở giai đoạn deployment. Còn bây giờ, hãy xem các pattern và công nghệ sẽ dùng trong dự án.

#### 2.5.2 Khám phá các pattern và công nghệ dùng trong dự án

Tôi sẽ chỉ cách áp dụng công nghệ hay pattern cụ thể vào dự án Polar Bookshop khi giới thiệu từng chủ đề mới trong sách. Ở đây tôi cho bạn cái nhìn tổng quan về các mối quan tâm chính sẽ giải quyết cùng công nghệ và pattern dùng để đạt được.

![Hình 2.14. Kiến trúc của Polar Bookshop. Hệ thống cloud native gồm các application service và data service với trách nhiệm khác nhau. Để rõ ràng, các service bảo mật và observability không được thể hiện.](images/02-cloud-native-patterns-and-technologies/fig-14.png)

*Hình 2.14. Kiến trúc của Polar Bookshop. Hệ thống cloud native gồm các application service và data service với trách nhiệm khác nhau. Để rõ ràng, các service bảo mật và observability không được thể hiện.*

*WEB VÀ TƯƠNG TÁC*

Polar Bookshop gồm nhiều service phải giao tiếp với nhau để cung cấp chức năng. Bạn sẽ xây các RESTful service tương tác đồng bộ qua HTTP, cả theo kiểu blocking (dùng servlet truyền thống) lẫn non-blocking (dùng reactive programming). Spring MVC và Spring WebFlux (trên Project Reactor) sẽ là công cụ chính để làm việc đó.

Khi xây ứng dụng cloud native, bạn nên thiết kế các service loosely coupled và cân nhắc cách giữ dữ liệu nhất quán trong ngữ cảnh hệ thống phân tán. Giao tiếp đồng bộ có thể gây vấn đề khi nhiều service cùng tham gia thực hiện một chức năng. Đó là lý do event-driven programming đang rất phổ biến trên cloud: nó giúp bạn vượt qua các vấn đề của giao tiếp đồng bộ.

Tôi sẽ chỉ cách dùng event và hệ thống messaging để tách rời các service và bảo đảm tính nhất quán dữ liệu. Bạn sẽ dùng Spring Cloud Stream để triển khai các luồng dữ liệu giữa service và Spring Cloud Function để định nghĩa message handler dưới dạng function. Cách sau có thể tiến hóa tự nhiên thành ứng dụng serverless deploy lên các platform như Azure Functions, AWS Lambda hay Knative.

*DỮ LIỆU*

Dữ liệu là phần cốt yếu của hệ thống phần mềm. Trong Polar Bookshop, bạn sẽ dùng database quan hệ PostgreSQL để lưu trữ lâu dài dữ liệu ứng dụng xử lý. Tôi sẽ chỉ cách tích hợp ứng dụng với data source bằng Spring Data JDBC (imperative) và Spring Data R2DBC (reactive). Sau đó bạn sẽ học cách tiến hóa data source và quản lý schema migration bằng Flyway.

Ứng dụng cloud native nên stateless, nhưng state cần được lưu ở đâu đó. Trong Polar Bookshop, bạn sẽ dùng Redis để externalize session storage sang data store, giữ ứng dụng stateless và scalable. Spring Session giúp dễ dàng triển khai user session theo cluster. Cụ thể, tôi sẽ chỉ cách dùng Spring Session Data Redis để tích hợp quản lý session của ứng dụng với Redis.

Ngoài dữ liệu lưu trữ lâu dài và dữ liệu session, bạn cũng sẽ làm việc với message để triển khai các pattern event-driven. Spring AMQP và RabbitMQ sẽ là công nghệ bạn dùng.

Ở local, bạn sẽ chạy các data service này trong Docker container. Trong production, bạn dựa vào managed service do cloud provider như DigitalOcean hay Azure cung cấp, họ lo các mối quan tâm quan trọng như high availability, clustering, storage và data replication.

*CẤU HÌNH*

Xuyên suốt cuốn sách, tôi sẽ chỉ cách cấu hình các service trong Polar Bookshop theo nhiều cách. Tôi bắt đầu bằng các tùy chọn mà property và profile của Spring Boot cung cấp, và khi nào dùng chúng. Sau đó bạn sẽ học cách áp dụng external configuration bằng environment variable khi chạy ứng dụng Spring dưới dạng JAR và container. Rồi bạn sẽ thấy cách tập trung quản lý cấu hình qua configuration server với Spring Cloud Config. Cuối cùng, tôi sẽ dạy bạn cách dùng ConfigMap và Secret trong Kubernetes.

*ROUTING*

Polar Bookshop, là hệ thống phân tán, sẽ cần một số cấu hình routing. Kubernetes có tính năng service discovery built-in giúp bạn tách service khỏi địa chỉ vật lý và hostname của chúng. Ứng dụng cloud native là scalable, nên mọi tương tác giữa chúng phải tính đến điều đó: bạn nên gọi instance nào? Một lần nữa, Kubernetes có sẵn tính năng load balancing, nên bạn không cần triển khai gì trong ứng dụng.

Dùng Spring Cloud Gateway, tôi sẽ hướng dẫn bạn triển khai một service đóng vai trò API gateway để che chắn bên ngoài khỏi mọi thay đổi API bên trong. Nó cũng sẽ là edge service mà bạn dùng để xử lý các cross-cutting concern, như bảo mật và resilience, tại một chỗ. Service này là điểm vào của Polar Bookshop, và phải có high availability, hiệu năng tốt và fault-tolerant.

*OBSERVABILITY*

Các service trong hệ thống Polar Bookshop phải quan sát được thì mới được gọi là cloud native. Tôi sẽ chỉ cách dùng Spring Boot Actuator để thiết lập endpoint health và info, expose metric bằng Micrometer để Prometheus lấy và xử lý. Sau đó bạn sẽ dùng Grafana để trực quan hóa các metric quan trọng nhất trong dashboard giàu thông tin.

Một request có thể được xử lý bởi nhiều service, nên bạn sẽ cần chức năng distributed tracing để theo dõi luồng request từ service này sang service khác. Bạn sẽ thiết lập nó bằng OpenTelemetry. Rồi Grafana Tempo sẽ lấy, xử lý và trực quan hóa trace, cho bạn bức tranh đầy đủ về cách hệ thống thực hiện chức năng.

Cuối cùng bạn cần một chiến lược logging. Ta nên xử lý log như luồng event, nên bạn sẽ cho ứng dụng Spring stream log event ra standard output mà không cần quan tâm chúng được xử lý hay lưu thế nào. Fluent Bit lo thu thập log từ mọi service, Loki lưu và xử lý chúng, còn Grafana cho bạn duyệt chúng.

*RESILIENCE*

Ứng dụng cloud native nên có tính resilient. Với dự án Polar Bookshop, tôi sẽ chỉ nhiều kỹ thuật làm ứng dụng resilient bằng Project Reactor, Spring Cloud Circuit Breaker và Resilience4J để triển khai circuit breaker, retry, timeout và các pattern khác.

*BẢO MẬT*

Bảo mật là chủ đề rộng lớn mà tôi không thể trình bày sâu trong sách này. Dù vậy, tôi khuyên bạn tìm hiểu, vì đây là một trong những mối quan tâm phần mềm quan trọng nhất hiện nay. Nó là mối quan tâm xuyên suốt, cần được xử lý liên tục ngay từ đầu dự án.

Với Polar Bookshop, tôi sẽ chỉ cách thêm chức năng authentication và authorization cho ứng dụng cloud native. Bạn sẽ thấy cách bảo vệ giao tiếp giữa các service, và giữa người dùng với ứng dụng. OAuth 2.1 và OpenID Connect sẽ là các chuẩn bạn dựa vào để triển khai chức năng đó. Spring Security hỗ trợ các chuẩn này và tích hợp liền mạch với dịch vụ bên ngoài để cung cấp authentication và authorization. Bạn sẽ dùng Keycloak để quản lý kiểm soát danh tính và truy cập.

Tôi cũng sẽ giới thiệu khái niệm quản lý secret và mã hóa. Tôi không thể đi quá sâu vào các chủ đề này, nhưng sẽ chỉ cách quản lý secret để cấu hình ứng dụng Spring Boot.

*TESTING*

Kiểm thử tự động là tối quan trọng cho sự thành công của ứng dụng cloud native. Một vài tầng test tự động sẽ bao phủ ứng dụng Polar Bookshop. Tôi sẽ chỉ cách dùng JUnit5 để viết unit test. Spring Boot thêm nhiều tiện ích hữu ích giúp integration test tốt hơn, và bạn sẽ dùng chúng để bảo đảm chất lượng service. Bạn sẽ viết test cho nhiều tính năng dùng trong Polar Bookshop, gồm REST endpoint, messaging stream, tích hợp dữ liệu và bảo mật.

Giữ tương đồng giữa các môi trường là thiết yếu để bảo đảm chất lượng ứng dụng. Điều này đặc biệt đúng với backing service. Trong production, bạn sẽ dùng các service như PostgreSQL và Redis. Khi test, bạn nên dùng service tương tự thay vì mock hay công cụ riêng cho test như database in-memory H2. Framework Testcontainers sẽ giúp bạn dùng service thật dưới dạng container trong test tự động.

*BUILD VÀ DEPLOYMENT*

Các service chính của Polar Bookshop sẽ dùng Spring. Bạn sẽ thấy cách đóng gói ứng dụng Spring, chạy nó thành file JAR, container hóa bằng Cloud Native Buildpacks, chạy bằng Docker, và cuối cùng deploy container bằng Kubernetes. Bạn cũng sẽ thấy cách compile ứng dụng Spring thành native image bằng Spring Native và GraalVM, dùng chúng trong kiến trúc serverless, tận dụng thời gian khởi động tức thì, hiệu năng đỉnh tức thì, tiêu thụ bộ nhớ giảm và kích thước image giảm. Sau đó bạn sẽ deploy chúng lên serverless platform xây trên Kubernetes bằng Knative.

Tôi sẽ chỉ cách tự động hóa build stage bằng cách dựng deployment pipeline với GitHub Actions. Pipeline sẽ build ứng dụng ở mỗi commit, chạy test và đóng gói sẵn sàng để deploy. Sự tự động hóa đó hỗ trợ văn hóa continuous delivery để đưa giá trị đến khách hàng nhanh và đáng tin cậy. Cuối cùng, bạn cũng sẽ tự động hóa việc deploy Polar Bookshop lên Kubernetes cluster production bằng thực hành GitOps và Argo CD.

*UI*

Sách này tập trung vào công nghệ backend, nên tôi sẽ không dạy chủ đề frontend nào. Dĩ nhiên ứng dụng của bạn cần frontend để người dùng tương tác. Với Polar Bookshop, bạn sẽ dựa vào một ứng dụng client dùng framework Angular. Tôi không trình bày code ứng dụng UI trong sách vì nằm ngoài phạm vi, nhưng đã đưa nó vào code repository đi kèm sách.

### Tóm tắt

- Phương pháp luận 15-Factor xác định các nguyên tắc phát triển để xây ứng dụng có tính portable tối đa giữa các môi trường thực thi, phù hợp để deploy lên cloud platform, scale được, bảo đảm environment parity giữa development và production, và cho phép continuous delivery.
- Spring là một bộ dự án cung cấp mọi chức năng phổ biến nhất để xây ứng dụng hiện đại bằng Java.
- Spring Framework cung cấp application context, trong đó bean và property được quản lý suốt vòng đời.
- Spring Boot đặt nền móng cho phát triển cloud native bằng cách tăng tốc việc xây ứng dụng sẵn sàng cho production, gồm các tính năng embedded server, auto-configuration, monitoring và container hóa.
- Container image là các gói thực thi nhẹ chứa mọi thứ cần để chạy ứng dụng bên trong.
- Docker là platform tuân thủ OCI để build và chạy container.
- Một ứng dụng Spring Boot có thể được đóng gói thành container image bằng Cloud Native Buildpacks, một dự án CNCF quy định cách chuyển source code ứng dụng thành container image sẵn sàng cho production.
- Khi làm việc với nhiều container, như thường thấy trong hệ thống cloud native, bạn cần quản lý hệ thống phức tạp này. Kubernetes cung cấp chức năng orchestrate, schedule và quản lý container.
- Kubernetes Pod là đơn vị deploy nhỏ nhất.
- Kubernetes Deployment mô tả cách tạo instance ứng dụng dưới dạng Pod, bắt đầu từ container image.
- Kubernetes Service cho phép bạn expose endpoint của ứng dụng ra ngoài cluster.

**Chú thích**

[1] A. Wiggins, “The Twelve-Factor App,” [https://12factor.net](https://12factor.net/).

[2] K. Hoffman, *Beyond the Twelve-Factor App* (O’Reilly, 2016).
