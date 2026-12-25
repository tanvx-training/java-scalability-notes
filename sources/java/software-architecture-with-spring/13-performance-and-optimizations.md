# Chương 13. Hiệu năng và Tối ưu hóa

Chương này trình bày các kỹ thuật tối ưu **Java Virtual Machine** (**JVM**) và **Garbage Collector** (**GC**) nhằm cải thiện hiệu quả và khả năng mở rộng (scalability) của ứng dụng. Chương mở đầu bằng việc xem lại kiến trúc JVM để xây nền hiểu biết về các component của nó và cách chúng quản lý bộ nhớ và tài nguyên. Chương cũng giới thiệu các chiến lược tinh chỉnh GC và khám phá những cách thực tế để xác định kích thước và cấu hình heap, bảo đảm latency tối thiểu và throughput được cải thiện.

Chương này còn khám phá các chiến lược caching để cải thiện hiệu năng ứng dụng, giảm thiểu thời gian phản hồi và giảm tải cho máy chủ. Chương tiếp cận **virtual threads** và **reactive programming** với **Spring WebFlux**, trình bày một cách tiếp cận non-blocking, event-driven để phát triển các ứng dụng có scalability cao và phản hồi nhanh.

Chương này đề cập các chủ đề sau:

- Tối ưu JVM và GC
- Caching để cải thiện hiệu năng
- Giới thiệu reactive programming với WebFlux

Đến cuối chương, bạn sẽ có được kiến thức thực hành lẫn lý thuyết để tối ưu hiệu năng JVM, hiện thực các chiến lược caching hiệu quả và áp dụng reactive programming cho các ứng dụng Java hiện đại.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch13**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Tối ưu JVM và GC

JVM là môi trường runtime cốt lõi để thực thi ứng dụng Java, và hiệu năng của nó ảnh hưởng trực tiếp đến hiệu quả cũng như scalability của ứng dụng. Chúng ta sẽ khám phá các chiến lược tối ưu JVM và cấu hình GC để giảm thiểu latency, cải thiện throughput và giảm chi phí bộ nhớ. Nhưng trước hết, hãy lùi lại một bước và xem lại JVM và GC.

### Xem lại JVM

JVM giữ vai trò then chốt trong hệ sinh thái Java, cung cấp một môi trường thực thi nhất quán trên nhiều loại phần cứng và **hệ điều hành** (**operating system**, **OS**). Hiểu cách JVM quản lý tài nguyên bộ nhớ và CPU là điều thiết yếu đối với các ứng dụng đòi hỏi cao về hiệu năng. Kiến trúc JVM được minh họa trong *Hình 13.1*.

![Hình 13.1. Kiến trúc JVM](images/13-performance-and-optimizations/fig-01.jpg)

*Hình 13.1. Kiến trúc JVM*

Sơ đồ thể hiện kiến trúc của JVM. Các file class chứa bytecode đã biên dịch, và subsystem Class Loader chịu trách nhiệm nạp chúng vào bộ nhớ. Các runtime data area quản lý nhiều vùng bộ nhớ khác nhau, gồm Method Area, Heap, Stack, **Program Counter Registers** (**PC Registers**) và Native Method Stacks. Mỗi vùng phục vụ một mục đích riêng trong quá trình thực thi chương trình.

Execution engine gồm interpreter, **Just-In-Time (JIT) compiler** và GC, đảm nhiệm việc thực thi bytecode và quản lý bộ nhớ.

Native Method interface hỗ trợ tích hợp các thư viện native, cho phép code Java tương tác với các tính năng đặc thù của nền tảng. Nền tảng này mở đường cho việc xem xét kỹ hơn một trong những component thiết yếu của JVM: GC, thành phần giữ vai trò then chốt trong việc quản lý bộ nhớ hiệu quả và bảo đảm ứng dụng đạt hiệu năng tối ưu.

### Làm sáng tỏ GC

GC tự động quản lý bộ nhớ trong ứng dụng Java, thu hồi không gian từ các đối tượng không còn được dùng. Tuy việc này đơn giản hóa quá trình phát triển, GC có thể ảnh hưởng đến hiệu năng do các khoảng tạm dừng trong lúc thu gom. *Hình 13.2* thể hiện Java memory heap và các generation của nó.

![Hình 13.2. Java memory heap và các generation](images/13-performance-and-optimizations/fig-02.jpg)

*Hình 13.2. Java memory heap và các generation*

Sơ đồ minh họa cấu trúc bộ nhớ của Java heap do GC quản lý. Heap được chia thành Young Generation, Old Generation (Tenured) và Metaspace.

Các đối tượng trước tiên được cấp phát vào Young Generation, cụ thể là vùng Eden. Nếu sống sót qua quá trình thu gom rác Minor GC trong vùng Eden, chúng được chuyển sang các survivor space (S0 hoặc S1). Các survivor space này đóng vai trò nơi lưu tạm cho những đối tượng vẫn đang được dùng. Đối tượng được chuyển qua lại giữa S0 và S1 trong các lần Minor GC tiếp theo. Nếu một đối tượng tiếp tục sống sót qua nhiều chu kỳ GC trong survivor space, nó được promote (thăng cấp) lên Old Generation, nơi các đối tượng sống lâu cư trú.

Minor GC diễn ra thường xuyên trong Young Generation để thu hồi không gian bằng cách loại bỏ các đối tượng sống ngắn, nên nó tương đối nhanh. Major GC, quá trình thu gom rác, hoạt động trong Old Generation để dọn các đối tượng sống lâu, nhưng nó chậm hơn và có thể khiến ứng dụng tạm dừng.

Metaspace, được đưa vào từ Java 8, lưu metadata của class trong native memory và không do GC trực tiếp quản lý. GC bảo đảm việc dùng bộ nhớ hiệu quả và ngăn memory leak bằng cách tự động thu hồi không gian không dùng đến trong các vùng này, trong đó mô hình generation tối ưu quá trình cho cả đối tượng sống ngắn lẫn sống lâu.

Dựa trên hiểu biết này về Java heap và cách GC quản lý nó, bước tiếp theo là khám phá các chiến lược tinh chỉnh GC để giảm khoảng tạm dừng, nâng cao hiệu quả và điều chỉnh hành vi của nó cho đúng nhu cầu hiệu năng cụ thể của ứng dụng.

### Khám phá các GC của JVM

GC quản lý bộ nhớ nhưng có thể gây vấn đề hiệu năng do các khoảng dừng stop-the-world, đặc biệt trong Major GC ở Old Generation. Stop-the-world là một sự kiện của JVM, trong đó mọi thread của ứng dụng bị tạm dừng để GC thực hiện những tác vụ cụ thể, chẳng hạn dọn dẹp bộ nhớ.

Các JVM hiện đại cung cấp những collector tiên tiến để giảm thiểu khoảng tạm dừng và nâng cao hiệu quả. Hãy điểm qua một số GC:

- **G1 GC**: Được thiết kế cho các ứng dụng lớn, nó giảm thiểu khoảng tạm dừng và thích ứng động theo tình trạng hệ thống. Ta có thể bật nó bằng tham số JVM `-XX:+UseG1GC`.
- **Shenandoah GC**: Collector này thu gom rác đồng thời (concurrent) kèm nén bộ nhớ (memory compaction), giảm thời gian tạm dừng. Ta có thể bật nó bằng tham số JVM `-XX:+UseShenandoahGC`.
- **Z GC (ZGC)**: ZGC tập trung đạt thời gian tạm dừng cực thấp, rất lý tưởng cho các ứng dụng đòi hỏi khả năng phản hồi cao. Nó scale hiệu quả từ heap nhỏ đến rất lớn và có thể bật bằng tham số JVM `-XX:+UseZGC`.
- **C4 GC (Azul Platform Prime)**: **C4** là viết tắt của **Continuously Concurrent Compacting Collector**, một GC không tạm dừng (pause-free) được thiết kế cho latency cực thấp và scalability rất cao. Nó loại bỏ các khoảng dừng stop-the-world, rất phù hợp cho heap lớn và hệ thống thời gian thực. Nó yêu cầu JVM của Azul.

Chọn đúng GC đòi hỏi bạn hiểu nhu cầu về throughput, latency và scalability của ứng dụng. Ta có thể cấu hình JVM để tối ưu hiệu năng bằng cách đánh giá trade-off của từng GC. Bây giờ, hãy tìm hiểu cách xác định giá trị phù hợp cho kích thước heap.

### Xác định giá trị phù hợp cho kích thước heap

Tuy JVM cung cấp các thiết lập heap mặc định, chúng thường không đủ hoặc không hiệu quả cho những workload cụ thể. Xác định giá trị phù hợp cho các tham số kích thước heap đòi hỏi kết hợp profiling ứng dụng, phân tích workload và các ràng buộc của hệ thống. Dưới đây là một số cách tiếp cận và gợi ý để đặt giá trị đúng cho ứng dụng:

- **Phân tích hành vi ứng dụng**: Profile ứng dụng bằng các công cụ như VisualVM để hiểu các mẫu sử dụng bộ nhớ của nó. Phân tích xu hướng cấp phát bộ nhớ, vòng đời đối tượng và khả năng có memory leak. Xác định ứng dụng của bạn thiên về dùng nhiều bộ nhớ (memory-intensive) hay nhiều CPU (CPU-intensive), vì điều này ảnh hưởng trực tiếp đến việc cấp phát kích thước heap tối ưu.
- **Giám sát hiệu năng GC**: Phân tích các sự kiện GC để xác định chính xác vấn đề. Minor GC thường xuyên có thể cho thấy không gian Young Generation không đủ, còn các khoảng dừng Major GC kéo dài thường do có quá nhiều đối tượng được promote lên Old Generation. Tối ưu các vùng heap bằng cách điều chỉnh tỉ lệ kích thước giữa Young và Old Generation với `-XX:NewRatio=<value>` và tinh chỉnh Survivor space bên trong Young Generation bằng `-XX:SurvivorRatio=<value>`.
- **Load testing và tinh chỉnh**: Thực hiện load testing để tái hiện các kịch bản production và giám sát các metric hiệu năng như latency, throughput và thời gian dừng do GC. Dựa trên các metric này, điều chỉnh kích thước heap từng bước. Đánh giá mức sử dụng bộ nhớ ở cả trạng thái ổn định lẫn tải đỉnh để bảo đảm còn đủ khoảng dự phòng cho những đợt bộ nhớ tăng vọt bất ngờ.
- **Đặt kích thước heap ban đầu và tối đa**: Dùng `-Xms<size>` để đặt kích thước heap ban đầu và `-Xmx<size>` để đặt kích thước heap tối đa. Với ứng dụng có nhu cầu bộ nhớ ổn định, đặt `-Xms` bằng `-Xmx` để giảm thiểu chi phí thay đổi kích thước heap khi đang chạy.
- **Tận dụng tỉ lệ random access memory (RAM)**: Với môi trường bị giới hạn bộ nhớ như container, ta có thể cấu hình kích thước heap theo phần trăm tổng RAM khả dụng, bằng `-XX:InitialRAMPercentage=<value>` cho heap ban đầu và `-XX:MaxRAMPercentage=<value>` cho heap tối đa. Một khuyến nghị phổ biến là cấp 50-70% bộ nhớ khả dụng cho heap, phần còn lại dành cho OS và các nhu cầu bộ nhớ ngoài heap như Metaspace hay native thread stack.
- **Tính đến bộ nhớ non-heap**: Hãy nhớ rằng bộ nhớ heap chỉ là một phần trong tổng bộ nhớ JVM tiêu thụ. Bộ nhớ non-heap như Metaspace, thread stack và direct buffer cũng cần được cân nhắc cẩn thận, đặc biệt trong môi trường bị giới hạn bộ nhớ như Docker hay Kubernetes. Nếu cần, điều chỉnh kích thước Metaspace bằng `-XX:MetaspaceSize=<size>` và `-XX:MaxMetaspaceSize=<size>` để ngăn nó tăng không kiểm soát khi ứng dụng dùng nhiều class hoặc dynamic proxy.

Liên tục profiling và tinh chỉnh tham số heap giúp đạt một cấu hình cân bằng, giảm chi phí GC và nâng cao hiệu năng. Khi đã quen với các cách xác định kích thước heap, hãy phân tích các case study, chúng có thể cho ta những hiểu biết thực tế về cách tinh chỉnh JVM giải quyết thách thức.

### Phân tích các case study tinh chỉnh JVM

Để nắm trọn tác động của việc tinh chỉnh JVM, sẽ rất hữu ích khi thấy các cấu hình và tối ưu cụ thể có thể được áp dụng thế nào trong một kịch bản. Hãy xem các case study tinh chỉnh JVM để xử lý những thách thức về hiệu năng.

#### Cải thiện latency trong ứng dụng web có traffic cao (Case Study 1)

Một ứng dụng thương mại điện tử quy mô lớn gặp latency đáng kể trong các giai đoạn traffic cao điểm. Người dùng phản ánh thời gian phản hồi chậm, đặc biệt trong các đợt flash sale khi ứng dụng phải xử lý lượng lớn request đồng thời.

Nguyên nhân gốc được xác định là các khoảng dừng GC dài trong Major GC ở Old Generation. Ứng dụng dùng Parallel GC mặc định, vốn tập trung vào throughput nhưng gây ra các sự kiện stop-the-world làm nghẽn việc xử lý request.

Một hướng tiếp cận khả dĩ để giải quyết vấn đề có thể như sau:

- **Chọn GC**: Chuyển sang G1 GC bằng `-XX:+UseG1GC`, vốn được thiết kế để giảm thiểu thời gian dừng do GC.
- **Mục tiêu thời gian dừng**: Đặt tùy chọn `-XX:MaxGCPauseMillis` để nhắm tới một thời lượng dừng GC tối đa.
- **Kích thước heap**: Điều chỉnh thiết lập heap ban đầu và tối đa bằng `-Xms<Value>` và `-Xmx<Value>` để bảo đảm kích thước heap nhất quán và tránh chi phí của việc thay đổi kích thước.
- **Kích thước region**: Trong G1 GC, heap được chia thành các region có kích thước bằng nhau, mỗi region là một đơn vị linh hoạt cho việc cấp phát bộ nhớ và thu gom rác. Kích thước các region này có thể ảnh hưởng đáng kể đến hiệu năng: region nhỏ hơn cải thiện độ mịn khi cấp phát bộ nhớ nhưng có thể làm tăng chi phí quản lý, còn region lớn hơn giảm chi phí nhưng có thể khiến việc dùng bộ nhớ kém hiệu quả. Ta có thể cấu hình kích thước region bằng tham số JVM `-XX:G1HeapRegionSize=<value>`. Chọn kích thước region tối ưu phụ thuộc vào memory footprint và hành vi của ứng dụng.

Sau khi đã xử lý các thách thức latency của ứng dụng web traffic cao, hãy chuyển sang một bối cảnh khác: tối ưu hiệu năng cho một nền tảng phân tích xử lý dữ liệu lớn.

#### Scale một nền tảng phân tích data-intensive (Case Study 2)

Một nền tảng phân tích big data gặp bottleneck hiệu năng nghiêm trọng khi xử lý các tập dữ liệu khổng lồ. Ứng dụng thường xuyên hết bộ nhớ và gặp các khoảng dừng thu gom rác dài, làm gián đoạn workflow và trì hoãn các tác vụ phân tích quan trọng.

Nguyên nhân gốc được xác định là Old Generation bị quá tải do tích tụ các đối tượng lớn, sống lâu. Các thao tác ngốn bộ nhớ của nền tảng cần một GC có khả năng xử lý heap lớn mà ảnh hưởng tối thiểu đến việc thực thi.

Một hướng tiếp cận khả dĩ để giải quyết vấn đề có thể như sau:

- **Chọn GC**: Áp dụng ZGC nhờ đặc tính tạm dừng ngắn và scalability của nó
- **Scale heap**: Đặt kích thước heap động bằng `-XX:InitialRAMPercentage=<value>` và `-XX:MaxRAMPercentage=<value>` để cấp phát bộ nhớ dựa trên tài nguyên hệ thống sẵn có
- **GC logging**: Bật GC log chi tiết với `-Xlog:gc*` để giám sát thời gian thực và tinh chỉnh
- **Thời gian dừng tối đa**: Cấu hình thời lượng dừng tối thiểu bằng `-XX:MaxGCPauseMillis`

Sau khi scale một nền tảng data-intensive, hãy khám phá cách tinh chỉnh JVM xử lý các ràng buộc bộ nhớ trong kiến trúc microservices được container hóa.

#### Tối ưu việc sử dụng bộ nhớ trong kiến trúc microservices (Case Study 3)

Một hệ thống xử lý thanh toán dựa trên microservices, được deploy trong một Kubernetes cluster, thường xuyên vượt giới hạn bộ nhớ của container, dẫn đến pod bị restart và dịch vụ bị gián đoạn. Vấn đề này ảnh hưởng đến độ tin cậy của việc xử lý thanh toán trong các đợt tải giao dịch cao điểm.

Vấn đề được truy ra là do cấu hình kích thước heap không hiệu quả và việc thu gom rác chưa tối ưu trong môi trường bộ nhớ bị giới hạn của container.

Một hướng tiếp cận khả dĩ để giải quyết vấn đề có thể như sau:

- **Chọn GC**: Chuyển sang Shenandoah GC bằng `-XX:+UseShenandoahGC` để thu gom rác đồng thời và nén bộ nhớ
- **Quản lý kích thước heap**: Cấu hình kích thước heap theo phần trăm bộ nhớ của container bằng `-XX:InitialRAMPercentage=<value>` và `-XX:MaxRAMPercentage=<value>`
- **Tinh chỉnh Metaspace**: Ngăn tăng trưởng không kiểm soát bằng cách đặt `-XX:MetaspaceSize=<value>` và `-XX:MaxMetaspaceSize=<value>`

Các case study này cho thấy tinh chỉnh JVM có thể giải quyết bottleneck hiệu năng và nâng cao độ tin cậy của ứng dụng như thế nào. Bằng cách chọn GC cẩn thận, tối ưu cấu hình heap và khám phá các tùy chọn JVM nâng cao, hệ thống có thể đạt scalability tốt hơn, latency thấp hơn và dùng tài nguyên hiệu quả. Tiếp theo, chúng ta sẽ khám phá các công cụ profiling JVM và phân tích GC.

### Khám phá các công cụ profiling JVM và phân tích GC

Để tối ưu hiệu năng JVM một cách hiệu quả, điều cốt yếu là hiểu thấu đáo việc sử dụng bộ nhớ, hành vi GC và các bottleneck tiềm ẩn của ứng dụng. Có nhiều công cụ mạnh cung cấp khả năng phân tích chuyên sâu và tính năng nâng cao. Dưới đây là một số công cụ được khuyến nghị để profiling và phân tích thu gom rác:

- **VisualVM**: Công cụ nhẹ, miễn phí để giám sát CPU, bộ nhớ và thread theo thời gian thực. Các tính năng gồm thông tin về GC, phân tích heap dump và profiling ứng dụng đang chạy.
- **Java Flight Recorder (JFR) và Java Mission Control (JMC)**: Các công cụ overhead thấp để profiling liên tục, lý tưởng cho việc giám sát production. JFR thu thập dữ liệu runtime một cách hiệu quả, còn JMC phân tích các bản ghi để tìm khoảng dừng GC, hoạt động của thread và mức sử dụng CPU.
- **Eclipse Memory Analyzer Tool (MAT)**: Công cụ mã nguồn mở để phát hiện memory leak và tối ưu việc dùng bộ nhớ. Nó cung cấp tham chiếu đối tượng, đồ thị phụ thuộc và báo cáo chi tiết, đáp ứng tốt cả với heap dump lớn.

Tận dụng các công cụ này là điều thiết yếu để chẩn đoán vấn đề, tối ưu bộ nhớ và nâng cao hiệu quả của ứng dụng Java. Trong khi thu gom rác và memory profiling giúp quản lý hành vi runtime, một khía cạnh quan trọng khác của hiệu năng nằm ở việc giảm các phép tính và truy cập database dư thừa. Trong bối cảnh đó, giờ chúng ta chuyển sang các kỹ thuật caching, vốn giữ vai trò quan trọng trong việc tăng khả năng phản hồi và giảm latency.

## Caching để cải thiện hiệu năng

Hãy hình dung một thư viện có một cuốn sách mà gần như thành viên nào cũng háo hức muốn đọc. Mỗi lần có độc giả hỏi mượn, thủ thư lại phải vào kho lấy, một quãng đường khá xa. Một ngày nọ, thủ thư quyết định để sẵn cuốn sách ở quầy. Giờ khi độc giả hỏi, họ đưa ngay, tiết kiệm thời gian và công sức. Cache hoạt động tương tự: lưu dữ liệu được truy cập thường xuyên ở một nơi nhanh, dễ lấy, cải thiện hiệu năng hệ thống và giảm nhu cầu lặp lại các thao tác tốn thời gian. Để hiểu rõ hơn về cache, hãy trả lời câu hỏi: Cache là gì?

### Caching là gì?

**Caching** là quá trình lưu các bản sao dữ liệu ở một nơi lưu trữ tạm, thường gọi là cache, để truy cập nhanh hơn. Thay vì liên tục lấy dữ liệu từ database hay một API bên ngoài, cache cho phép truy cập nhanh các thông tin được yêu cầu thường xuyên. *Hình 13.3* minh họa luồng caching được áp dụng trong product service của chúng ta.

![Hình 13.3. Luồng của một product service có cache](images/13-performance-and-optimizations/fig-03.jpg)

*Hình 13.3. Luồng của một product service có cache*

Sơ đồ mô tả luồng của một product service dùng cache để tối ưu hiệu năng:

1. Client gửi request đến product service để lấy danh sách sản phẩm.
2. Trước khi truy vấn database, product service kiểm tra cache xem dữ liệu được yêu cầu đã được cache chưa. Bước này nhằm tránh truy cập database không cần thiết.
3. Bước này chỉ xảy ra nếu dữ liệu không có trong cache, khi đó một request được gửi đến database để lấy dữ liệu.
4. Product service trả dữ liệu được yêu cầu cho người dùng. Đồng thời, nó có thể lưu dữ liệu vừa lấy vào cache để xử lý các request sau cho cùng dữ liệu hiệu quả hơn, giảm số truy vấn database.

Hãy khám phá các lợi ích của việc áp dụng caching trong hệ thống, từ tăng tốc thời gian phản hồi đến giảm tải máy chủ và nâng cao scalability tổng thể.

#### Lợi ích của caching

Caching nâng cao hiệu năng hệ thống bằng cách giảm tải database, giảm thiểu latency và trả phản hồi cho client nhanh hơn. Nó đặc biệt có lợi cho các hệ thống có nhiều thao tác đọc hoặc ứng dụng đòi hỏi phản hồi latency thấp. Các lợi ích chính gồm:

- **Cải thiện hiệu năng**: Caching có thể tăng tốc ứng dụng đáng kể bằng cách giảm thời gian tốn cho các thao tác đắt đỏ như truy vấn database hay gọi qua mạng
- **Giảm tải**: Chuyển các request thường xuyên sang cache giúp giảm tối đa tải lên database và API, để chúng xử lý được nhiều request hơn hoặc tập trung vào các tác vụ quan trọng
- **Hiệu quả chi phí**: Caching có thể giảm mức dùng tài nguyên và hạ chi phí xử lý dữ liệu hoặc scale database đối với các ứng dụng chạy trên cloud
- **Nâng cao scalability**: Một chiến lược caching được hiện thực tốt cho phép ứng dụng scale hiệu quả, phục vụ nhiều người dùng đồng thời hơn mà hiệu năng không suy giảm đáng kể

Tuy caching mang lại nhiều lợi ích, nó cũng đặt ra thách thức, chẳng hạn cache invalidation để giữ dữ liệu nhất quán và cache eviction để quản lý giới hạn không gian cùng độ tươi mới của dữ liệu. Các chiến lược như cơ chế cache invalidation có thể giải quyết hiệu quả những vấn đề này. Hãy tìm hiểu sâu hơn các chiến lược đó.

#### Làm sáng tỏ các chiến lược cache invalidation

Hệ thống caching phải được giữ cho tươi mới và chính xác. Cache invalidation là quá trình xóa dữ liệu lỗi thời khỏi cache. Các chiến lược phổ biến gồm:

- **Cache eviction policy**: Đây là các chiến lược quản lý không gian cache có hạn bằng cách quyết định loại dữ liệu nào khi cache đầy. Một số policy phổ biến gồm:
  - **Least recently used (LRU)**: LRU loại dữ liệu đã lâu nhất không được truy cập.
  - **First-in-first-out (FIFO)**: FIFO loại dữ liệu được đưa vào cache sớm nhất, bất kể nó được truy cập thường xuyên đến đâu.
  - **Least frequently used (LFU)**: LFU loại dữ liệu được truy cập ít lần nhất.
- **Hết hạn theo thời gian**: Đây là chiến lược caching trong đó dữ liệu tự động bị vô hiệu sau một khoảng thời gian định trước, gọi là **time-to-live** (**TTL**). Cách này bảo đảm dữ liệu trong cache luôn mới và còn phù hợp.
- **Write-through cache**: Write-through cache là chiến lược cập nhật cache ngay mỗi khi có thay đổi ở backend, bảo đảm dữ liệu nhất quán và loại bỏ dữ liệu cũ (stale). Phương pháp này có lợi cho các tình huống đòi hỏi strong consistency ở cả thao tác đọc và ghi, nhưng bước cập nhật thêm có thể làm latency của thao tác ghi cao hơn một chút.

Bây giờ, hãy xem các best practice khi áp dụng caching trong hệ thống.

#### Áp dụng các best practice cho caching

Best practice cho caching là điều thiết yếu để bảo đảm cải thiện hiệu năng hiệu quả mà vẫn tránh được các cạm bẫy thường gặp. Dưới đây là một số cách làm được khuyến nghị:

- **Chọn đúng dữ liệu để cache**: Việc chọn đúng dữ liệu để cache là rất quan trọng. Hãy tập trung cache những thông tin được truy cập thường xuyên nhưng ít thay đổi, chẳng hạn chi tiết sản phẩm hay hồ sơ người dùng. Cách này bảo đảm cache luôn hữu ích mà không trở thành bottleneck khi cập nhật.
- **Đặt thời gian hết hạn phù hợp**: Dựa trên mức độ biến động của dữ liệu được cache, hãy xác định giá trị TTL thực tế để đặt thời gian hết hạn phù hợp. Điều này ngăn dữ liệu cũ bị trả cho người dùng và giữ cache được cập nhật.
- **Tránh cache quá mức**: Caching quá nhiều có thể dẫn đến lạm dụng bộ nhớ, tăng độ phức tạp khi bảo trì và gây vấn đề dữ liệu cũ. Cân bằng giữa caching và tài nguyên hệ thống là điều cốt yếu.
- **Bảo đảm fault tolerance (FT)**: Thiết kế hệ thống để xử lý cache miss hiệu quả. Việc này gồm hiện thực một cơ chế fallback đáng tin cậy để lấy dữ liệu từ nguồn mỗi khi cache không khả dụng hoặc đã lỗi thời.

Tuân theo các thực hành này, ta có thể hiện thực những giải pháp caching nâng cao hiệu năng, giữ dữ liệu chính xác và đem lại trải nghiệm người dùng liền mạch. Bây giờ, hãy xem các loại caching có thể áp dụng cho hệ thống.

#### Nhận biết các loại caching

Tùy nhu cầu cụ thể và kiến trúc của hệ thống, có nhiều loại caching, mỗi loại hợp với những use case khác nhau. Hãy xem xét một số loại caching phổ biến nhất và ứng dụng của chúng:

- **In-memory caching**: Là việc lưu dữ liệu trong RAM để truy cập nhanh. Các công cụ như Redis và Memcached thường được dùng cho in-memory caching. Các use case điển hình gồm quản lý session và lưu các hàng database được truy cập thường xuyên.
- **API caching**: Là việc lưu phản hồi của các API endpoint được truy cập thường xuyên để giảm thiểu các phép tính và truy vấn database dư thừa. Nó có thể được hiện thực ở nhiều tầng, gồm ở client, server hoặc qua các bên trung gian như API gateway hay reverse proxy như NGINX hoặc AWS API Gateway.
- **Database caching**: Là việc lưu kết quả truy vấn hoặc đối tượng để giảm tần suất tra cứu database. Để hiện thực hiệu quả có thể dùng các tính năng như query caching và materialized view.
- **Content delivery network (CDN)**: CDN là việc lưu các static asset như file HTML, hình ảnh, CSS và JavaScript trên các máy chủ phân bố ở nhiều vị trí địa lý. Ví dụ về nhà cung cấp CDN caching là Cloudflare, Akamai và AWS CloudFront.

- **Browser caching**: Browser caching cho phép trình duyệt web lưu tài nguyên cục bộ trên thiết bị người dùng, giảm tải máy chủ và cải thiện thời gian tải trang. Được cấu hình bằng các HTTP header như Cache-Control cho caching policy và ETag cho độ tươi mới của tài nguyên, browser caching cải thiện trải nghiệm người dùng tổng thể bằng cách làm cho ứng dụng web hiệu quả và phản hồi nhanh hơn.

Caching rất quan trọng để nâng cao hiệu năng phần mềm. Chọn đúng cách tiếp cận dựa trên use case bảo đảm hệ thống hiệu quả, scale được, nâng cao trải nghiệm người dùng đồng thời tối ưu việc dùng tài nguyên. Bây giờ, hãy hiện thực cache trong ứng dụng đấu giá trực tuyến của chúng ta.

### Hiện thực cache ở tầng ứng dụng

Cache ở tầng ứng dụng (application-level cache, hay local cache) lưu dữ liệu được truy cập thường xuyên hoặc tốn kém để tính toán ngay bên trong ứng dụng, nhờ các thư viện hoặc framework chuyên dụng. Trong bài thực hành này, chúng ta sẽ tìm hiểu cách tích hợp **Spring Cache**, một abstraction tiện dụng để quản lý cache, với **Caffeine**, thư viện in-memory caching hiệu năng cao.

Sự kết hợp này tận dụng tính đơn giản của Spring Cache và các tính năng nâng cao của Caffeine, chẳng hạn hết hạn theo thời gian, eviction theo kích thước và nạp cache bất đồng bộ. Chúng ta sẽ dùng product service để áp dụng caching khi lấy danh sách sản phẩm. Bắt đầu thôi!

1. Thêm dependency `Caffeine` sau vào file `pom.xml` của product services API. Spring Cache là một phần của Spring Framework và chạy được ngay với Spring Boot:

```xml
<dependency>
  <groupId>com.github.ben-manes.caffeine</groupId>
  <artifactId>caffeine</artifactId>
</dependency>
```

2. Thêm annotation `@EnableCaching` vào class `ProductServicesApplication` để bật cache trong ứng dụng, như đoạn code sau:

```java
@EnableCaching
public class ProductServicesApplication {
```

3. Đoạn code sau trình bày class cấu hình để thiết lập `CaffeineCacheManager`:

```java
@Configuration
public class CacheConfig {
  @Bean
  public CacheManager cacheManager() {
    CaffeineCacheManager cacheManager =
      new CaffeineCacheManager("products");
    cacheManager.setCaffeine(Caffeine.newBuilder()
      .expireAfterWrite(10, TimeUnit.MINUTES)
      .maximumSize(100));
    return cacheManager;
  }
```

Class `CacheConfig` cấu hình caching cho ứng dụng, dùng Caffeine làm caching provider. Bean `cacheManager` tạo một instance `CaffeineCacheManager` với tên cache là `products`. Sau đó, nó đặt thời gian hết hạn là 10 phút sau khi một cache entry được ghi và giới hạn kích thước cache tối đa 100 entry. Các thiết lập này bảo đảm dùng bộ nhớ hiệu quả và tự động loại bỏ dữ liệu cũ hoặc ít được dùng nhất.

4. Đoạn code sau là một service layer mà ta phải thêm vào package `datasources`. Việc bổ sung này là cần thiết để tránh vi phạm clean architecture của dự án do thêm annotation của Spring ở tầng cao hơn, trong trường hợp này là các class use-case. Trước đây, ta gọi trực tiếp các class use-case từ controller; giờ controller sẽ gọi service layer trước, rồi service layer mới tương tác với các class use-case:

```java
@Service
public class ProductServiceImpl implements ProductService {
  @Cacheable("products")
  public List<ProductResponse> getAllProducts() {
    List<Product> products = getProductsUseCase.execute();
    return products.stream().map …
  }
  @CacheEvict(value = "products", allEntries = true)
  public ProductResponse addProduct(
    ProductRequest productRequest) {
  …
```

Annotation `@Cacheable("products")` cache kết quả của method `getAllProducts` vào cache `products`. Nếu cache đã chứa dữ liệu, method được bỏ qua và dữ liệu trong cache được trả về, cải thiện hiệu năng nhờ tránh các phép tính lặp lại. Annotation `@CacheEvict(value = "products", allEntries = true)` xóa toàn bộ entry trong cache `products` khi method `addProduct` được gọi, bảo đảm cache luôn nhất quán và không trả dữ liệu lỗi thời sau khi thêm sản phẩm mới. Các annotation này cho phép caching và quản lý tính nhất quán một cách liền mạch trong ứng dụng.

Khi bạn chạy dự án và gửi request lấy danh sách sản phẩm, bạn sẽ thấy một dòng log SQL của Hibernate xuất hiện trên console ở lần đầu tiên. Log này sẽ không hiển thị với các request tiếp theo vì dữ liệu được lấy từ cache thay vì truy vấn database. Nếu bạn thêm một sản phẩm mới, cache sẽ bị xóa. Do đó, lần tiếp theo bạn yêu cầu danh sách sản phẩm, nó lại truy vấn database.

Trong kiến trúc microservices, caching ở tầng ứng dụng có một hạn chế đáng kể. Khi nhiều instance của một service, chẳng hạn product service, đang chạy, các thay đổi trên cache của một instance (như thêm hoặc xóa sản phẩm) không được lan truyền sang các instance khác. Việc thiếu đồng bộ này có thể dẫn đến dữ liệu cache không nhất quán giữa các instance, làm suy giảm độ tin cậy của hệ thống. Để giải quyết vấn đề này và bảo đảm tính nhất quán trong môi trường phân tán, ta có thể hiện thực distributed cache bằng một giải pháp như Redis, vốn cung cấp caching tập trung và đồng bộ giữa mọi instance.

### Hiện thực distributed cache với Redis

Hiện thực distributed cache với Redis bảo đảm tính nhất quán và scalability trong kiến trúc microservices. Khác với caching ở tầng ứng dụng, Redis đóng vai trò giải pháp caching tập trung mà mọi instance của service đều truy cập được, cho phép chúng chia sẻ và đồng bộ dữ liệu hiệu quả. Để tích hợp Redis với Spring Boot một cách đơn giản và đúng chuẩn, chúng ta sẽ dùng hỗ trợ sẵn có của dependency `spring-boot-starter-data-redis`. Starter này tận dụng Lettuce, Redis client mặc định, và tích hợp trơn tru với abstraction Spring Cache. Nó nhẹ, được dùng rộng rãi và rất hợp với các use case tập trung vào caching. Hãy áp dụng distributed cache trong product services API bằng **Spring Data Redis**, xây tiếp trên phần hiện thực cache ở tầng ứng dụng trước đó:

1. Tận dụng code trước đó của product services API, bỏ dependency Caffeine và class `CacheConfig`, rồi thêm dependency Spring Data Redis sau vào file `pom.xml`:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
```

2. Trong thư mục `resources`, cấu hình Redis trong file `application.properties`:

```properties
spring.cache.type=redis
spring.redis.host=localhost
spring.redis.port=6379
spring.redis.timeout=60000
spring.redis.lettuce.pool.max-active=10
spring.redis.lettuce.pool.min-idle=2
```

Cấu hình này kết nối tới Redis server chạy tại `localhost:6379` và đặt connection timeout là 60 giây. Connection pool được cấu hình cho phép tối đa 10 kết nối hoạt động, với ít nhất 2 kết nối được giữ ở trạng thái rỗi để bảo đảm khả năng phản hồi khi tải cao.

3. Đoạn code sau trình bày class cấu hình `CacheConfig` để thiết lập class `CacheManager` dựa trên Redis:

```java
@Configuration
public class CacheConfig {
  @Bean
  public CacheManager cacheManager(
      RedisConnectionFactory redisConnectionFactory) {
    RedisCacheConfiguration config =
      RedisCacheConfiguration.defaultCacheConfig()
        .entryTtl(Duration.ofMinutes(10))
        .serializeValuesWith(
          RedisSerializationContext.SerializationPair
            .fromSerializer(
              new GenericJackson2JsonRedisSerializer()));
    return
      RedisCacheManager.builder(redisConnectionFactory)
        .cacheDefaults(config).build();
  }
}
```

Class `CacheConfig` thiết lập caching trong ứng dụng bằng Spring Data Redis, vốn tích hợp trơn tru với Spring Cache thông qua annotation `@EnableCaching`. Bean `cacheManager` tạo một class `RedisCacheManager` dựa trên class `RedisConnectionFactory`, được truyền vào làm tham số của method để thiết lập kết nối tới Redis server. Cấu hình định nghĩa TTL mặc định cho các entry được cache bằng `.entryTtl(Duration.ofMinutes(10))` và chỉ định serialization dạng JSON cho giá trị cache với `.serializeValuesWith(SerializationPair.fromSerializer(new GenericJackson2JsonRedisSerializer()))`, bảo đảm dữ liệu lưu trong Redis vừa có cấu trúc vừa đọc được. Thiết lập này cho phép ứng dụng dùng Redis làm backend cache tập trung, phân tán, giúp quản lý cache nhất quán và hiệu quả trên nhiều instance của service. Việc chuyển từ cache tầng ứng dụng sang distributed cache đã hoàn tất. Vì ta đang dùng các annotation của Spring Cache nên không cần thay đổi gì thêm.

4. Khi bạn yêu cầu danh sách sản phẩm, nó được lưu vào Redis, như minh họa trong *Hình 13.4*.

![Hình 13.4. Sản phẩm được cache trong Redis](images/13-performance-and-optimizations/fig-04.jpg)

*Hình 13.4. Sản phẩm được cache trong Redis*

Hình trên thể hiện client **Redis Insight** đang kết nối tới Redis server. Bạn có thể tải nó tại **https://redis.io/insight/**. Ta thấy một key tên `products::SimpleKey []` đã được tạo. Key này đại diện cho một kết quả được cache do Spring Cache quản lý, dùng class `SimpleKey` mặc định cho các method không có tham số. Giá trị được lưu là danh sách các đối tượng `ProductResponse` được serialize ở định dạng JSON. Entry này cũng hiển thị TTL, cho biết dữ liệu cache sẽ tồn tại trong Redis bao lâu trước khi hết hạn. Bây giờ, hãy chuyển sang một mô hình lập trình khác: reactive programming.

## Giới thiệu reactive programming với WebFlux

Reactive programming là một mô hình được thiết kế để xử lý các luồng dữ liệu bất đồng bộ, tập trung vào những hệ thống non-blocking, event-driven. Khác với các mô hình lập trình imperative truyền thống, reactive programming cho phép hệ thống phản ứng với thay đổi của dữ liệu hoặc sự kiện theo thời gian thực, nên đặc biệt phù hợp với các ứng dụng hiện đại đòi hỏi hiệu năng và scalability cao.

### Vì sao dùng reactive programming?

Theo truyền thống, web server xử lý request bằng một thread pool, trong đó mỗi thread được dành riêng cho một request. Ví dụ, nếu server có ba thread, nó xử lý được ba request cùng lúc, còn request thứ tư phải đợi đến khi có thread rảnh. Tuy nhiên, mô hình này có thể kém hiệu quả, vì thread có thể nằm không trong lúc chờ các thao tác bên ngoài, chẳng hạn phản hồi từ database. Thời gian nhàn rỗi này tiêu tốn bộ nhớ và CPU mà không làm được việc gì có ý nghĩa, có thể gây giới hạn tài nguyên khi số thread tăng lên. Reactive programming giải quyết các thách thức này bằng cách cung cấp:

- **Non-blocking I/O**: Các thao tác không block thread trong lúc chờ tài nguyên bên ngoài, giúp tận dụng tài nguyên tốt hơn
- **Xử lý bất đồng bộ**: Các tác vụ được thực thi độc lập, nâng cao khả năng phản hồi của hệ thống
- **Xử lý backpressure**: Bảo đảm producer và consumer làm việc ở tốc độ tương thích để tránh làm quá tải tài nguyên

Reactive programming cho phép xử lý tác vụ bất đồng bộ, non-blocking. Thread có thể chuyển sang tác vụ khác trong khi chờ thao tác hoàn tất, nhờ đó tối ưu việc dùng tài nguyên. Phương pháp này nâng cao scalability và hiệu năng mà không phải thêm thread hay tài nguyên vô tận.

#### Tuân theo đặc tả Reactive Streams

Reactive programming được xây trên **đặc tả Reactive Streams**, một chuẩn định nghĩa sự tương tác giữa các component bất đồng bộ. Bạn có thể xem thêm thông tin tại **https://www.reactive-streams.org/**. Các interface cốt lõi của nó gồm:

- **Publisher**: Component chính tạo ra dữ liệu một cách bất đồng bộ và phát các item cho subscriber khi được yêu cầu, bảo đảm luồng dữ liệu non-blocking.
- **Subscription**: Quản lý giao kèo giữa publisher và subscriber. Nó cho phép subscriber yêu cầu dữ liệu theo nhịp của mình và cung cấp cơ chế backpressure để tránh làm hệ thống ngập dữ liệu.
- **Subscriber**: Tiêu thụ dữ liệu do publisher phát ra. Nó định nghĩa bốn method, `onSubscribe`, `onNext`, `onError` và `onComplete`, để xử lý các sự kiện như nhận dữ liệu, lỗi hoặc tín hiệu hoàn tất.
- **Processor**: Một component lai, vừa đóng vai trò subscriber vừa là publisher. Nó tiêu thụ dữ liệu từ một nguồn, xử lý hoặc biến đổi, rồi tạo dữ liệu cho một subscriber khác, tạo nên một pipeline mô-đun cho các phép biến đổi reactive.

*Hình 13.5* minh họa trực quan sự tương tác giữa các component cốt lõi của đặc tả Reactive Streams.

![Hình 13.5. Các component của đặc tả Reactive Streams](images/13-performance-and-optimizations/fig-05.jpg)

*Hình 13.5. Các component của đặc tả Reactive Streams*

Client yêu cầu publisher bắt đầu gửi dữ liệu bằng cách subscribe vào nó. Publisher sau đó tạo một subscription, liên kết publisher với subscriber, bên sẽ nhận dữ liệu. Subscription được gửi tới subscriber, cho phép nó kiểm soát muốn nhận bao nhiêu dữ liệu và khi nào. Cách thiết lập này bảo đảm dữ liệu chảy trơn tru mà không làm quá tải hệ thống. Bây giờ, hãy tìm hiểu về Spring WebFlux.

### Spring WebFlux là gì?

Spring WebFlux, ra mắt trong Spring 5, hiện thực Reactive Streams API, cung cấp một framework vững chắc để xây dựng ứng dụng reactive. Nó là bản reactive tương ứng của framework Spring MVC truyền thống và được xây trên **Project Reactor**, một thư viện tuân thủ Reactive Streams. Spring WebFlux cung cấp hai mô hình lập trình:

- **Lập trình dựa trên annotation**: Spring WebFlux hỗ trợ xử lý request dựa trên annotation giống Spring MVC, dùng các annotation như `@Controller`, `@RequestMapping` và `@GetMapping`. Cách tiếp cận có cấu trúc này đơn giản hóa việc chuyển từ Spring MVC, giúp lập trình viên áp dụng reactive programming với đường cong học tập tối thiểu.
- **Lập trình hàm**: Spring WebFlux cũng đưa ra phong cách lập trình hàm, khai báo, thông qua các routing function và handler function. Thay vì annotation, lập trình viên định nghĩa route bằng code với các API `RouterFunction` và `HandlerFunction`. Cách này khuyến khích thiết kế gọn hơn, mô-đun hơn và dễ test hơn, cho phép xử lý HTTP request linh hoạt hơn, đặc biệt trong các ứng dụng reactive, event-driven. Phong cách hàm đặc biệt có lợi khi xây dựng các microservice nhẹ và scale được.

Các khái niệm cốt lõi của Spring WebFlux gồm việc xử lý luồng dữ liệu bằng Mono và Flux. Mono đại diện cho một luồng bất đồng bộ có một giá trị hoặc rỗng, lý tưởng cho các thao tác chỉ mong đợi một kết quả hoặc không có kết quả nào. Trong khi đó, Flux xử lý một chuỗi từ 0 đến *N* phần tử bất đồng bộ, phù hợp để stream nhiều item. Các kiểu reactive này, do Project Reactor cung cấp, tạo nên nền tảng cho mô hình reactive programming của WebFlux. Bây giờ, hãy chuyển các authentication service sang mô hình reactive bằng WebFlux.

### Chuyển authentication service sang reactive

Chuyển authentication service sang mô hình reactive có thể cải thiện đáng kể scalability và khả năng phản hồi nhờ tận dụng non-blocking I/O và xử lý bất đồng bộ. Sự chuyển đổi này cho phép hệ thống xử lý nhiều request đồng thời hơn với ít tài nguyên hơn, rất lý tưởng cho môi trường traffic cao và chịu được workload nặng. Trong các bước sau, chúng ta sẽ chuyển các authentication service sang mô hình reactive bằng Spring WebFlux:

1. Bỏ dependency Spring MVC `spring-boot-starter-web` và thêm dependency `spring-boot-starter-webflux`, như đoạn cấu hình sau:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-webflux</artifactId>
</dependency>
```

2. Bỏ dependency `spring-boot-starter-data-mongodb` và thêm dependency `spring-boot-starter-data-mongodb-reactive`, như đoạn cấu hình sau. Cần thay thế vì dependency cũ dùng các thao tác blocking không tương thích với mô hình reactive, trái với dependency mới dùng non-blocking I/O:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-mongodb-reactive
  </artifactId>
</dependency>
```

3. Đoạn code sau thể hiện các sửa đổi áp dụng cho method `createAuthenticationToken` trong class `AuthenticationController` để xử lý việc tạo token theo mô hình reactive:

```java
@PostMapping
public Mono<AuthenticationResponse>
    createAuthenticationToken(@RequestBody
    Mono<AuthenticationRequest> authenticationRequestMono){
  return authenticationRequestMono
    .flatMap(authenticationRequest ->
      generateTokenUseCase.execute(
        authenticationRequest.getUsername(),
        authenticationRequest.getPassword())
    .map(AuthenticationResponse::new)
    );
}
```

Kiểu trả về của method, được bọc trong đối tượng `Mono`, bảo đảm phản hồi được gửi bất đồng bộ khi toàn bộ pipeline reactive hoàn tất. Nhờ đó server tiếp tục xử lý đồng thời các tác vụ khác trong khi việc tạo token và tạo response đang được hoàn thành. Tham số `@RequestBody Mono<AuthenticationRequest>` được nhận dưới dạng đối tượng `Mono`, một reactive publisher đại diện cho một phép tính hoặc giá trị bất đồng bộ đơn lẻ. Khác với cách blocking truyền thống, body không được dựng đầy đủ ngay từ đầu; thay vào đó, nó được xử lý khi sẵn sàng. Operator `flatMap` xử lý tính bất đồng bộ của thao tác. Nó xử lý đối tượng `AuthenticationRequest` gửi đến ngay khi `Mono` phát ra đối tượng đó. Bước `.map(AuthenticationResponse::new)` biến đổi token, khi được phát ra, thành đối tượng `AuthenticationResponse`. Toàn bộ chuỗi thao tác vẫn non-blocking và reactive, nghĩa là không có thread nào phải chờ kết quả tại bất kỳ điểm nào. Ngoài ra, pipeline `Mono` là lazy, tức chỉ thực thi khi được subscribe, bảo đảm dùng tài nguyên hiệu quả trong khi vẫn giữ luồng non-blocking, reactive.

4. Đoạn code sau thể hiện các thay đổi trong method `execute` của class `GenerateTokenUseCase`:

```java
public Mono<String> execute(String username, String password) {
  return authenticationManagerRepository.authenticate(
      username, password)
    .flatMap(authentication ->
      userRepository.getRolesByUsername(username)
        .collectList()
        .doOnNext(authentication::setRoles)
        .thenReturn(authentication)
    )
    .flatMap(authentication ->
      Mono.just(tokenRepository.generate(authentication))
    );
}
```

Kiểu trả về của method được bọc trong đối tượng `Mono` bảo đảm phản hồi được gửi bất đồng bộ. Method bắt đầu bằng việc gọi `authenticationManagerRepository.authenticate`, trả về đối tượng `Mono` đại diện cho kết quả của quá trình authentication bất đồng bộ. Khi authentication thành công, operator `flatMap` nối chuỗi bước bất đồng bộ tiếp theo. Bước này lấy các role của người dùng từ `userRepository.getRolesByUsername`, vốn phát ra một `Flux<String>` đại diện cho các role. Operator `.collectList()` chuyển các role được phát ra thành `Mono<List<String>>`. Khi đã gom đủ role, `doOnNext` gán chúng vào đối tượng authentication mà không làm thay đổi luồng. Bước `thenReturn(authentication)` bảo đảm đối tượng authentication đã sửa được chuyển sang giai đoạn tiếp theo của pipeline reactive. Cuối cùng, một operator `flatMap` nữa tạo token cho người dùng đã xác thực. Method `tokenRepository.generate(authentication)` được gọi, và kết quả của nó được bọc trong `Mono<String>` để trả về làm đầu ra cuối cùng của method. Toàn bộ pipeline là lazy và chỉ thực thi khi được subscribe, giữ một luồng hoàn toàn reactive, non-blocking từ authentication đến tạo token.

5. Đoạn code sau thể hiện các thay đổi trong interface `AuthenticationJpaDatasource`:

```java
@Repository
public interface AuthenticationJpaDatasource
    extends ReactiveCrudRepository<AuthenticationEntity, Long> {
  Mono<AuthenticationEntity> findByUsername(String username);
}
```

Ta phải chuyển từ `MongoRepository` sang interface `ReactiveCrudRepository` vì interface sau hỗ trợ các tương tác non-blocking, bất đồng bộ vốn thiết yếu với ứng dụng reactive. Interface `ReactiveCrudRepository` hoạt động tốt với stack reactive, cho phép non-blocking I/O với MongoDB, cải thiện scalability và hiệu quả dùng tài nguyên.

6. Đoạn code sau thể hiện các thay đổi trong method `getRolesByUsername` của class `UserRestApi`:

```java
public class UserRestApi implements UserRepository {
  private final WebClient webClient;
  public Flux<String> getRolesByUsername(String username) {
    return webClient.get()
      .uri("http://USER-SERVICES/v1/users/{username}/roles", username)
      .retrieve()
      .onStatus(status -> status != HttpStatus.OK,
        clientResponse ->
          clientResponse.bodyToMono(String.class)
            .flatMap(errorBody -> Mono.error(new
              RuntimeException("Error: " + errorBody))))
      .bodyToFlux(String.class);
  }
…
```

Để phù hợp với mô hình reactive, ta nên thay `RestClient` bằng `WebClient`. Class `WebClient` là non-blocking, cải thiện hiệu quả và scalability cho các ứng dụng có độ đồng thời cao. Method trả về một `Flux<String>`, một luồng role non-blocking. Method `webClient.get()` khởi tạo một request non-blocking, bất đồng bộ tới endpoint của user service để lấy các role của người dùng. Method `retrieve()` được dùng để trích phản hồi, còn `onStatus` xử lý các tình huống lỗi bằng cách kiểm tra status của phản hồi có khác 200 hay không. Khi có lỗi, body của phản hồi được ánh xạ thành đối tượng `Mono` chứa thông báo lỗi và được ném lại dưới dạng exception `RuntimeException`. Method `bodyToFlux(String.class)` trích các role từ body phản hồi dưới dạng stream (`Flux`), bảo đảm toàn bộ quá trình là bất đồng bộ và non-blocking.

7. Đoạn code sau thể hiện các thay đổi trong class `SecurityConfiguration`:

```java
@EnableWebFluxSecurity
public class SecurityConfiguration {
  private final ReactiveUserDetailsService
      reactiveUserDetailsService;
  @Bean
  public SecurityWebFilterChain
      securityWebFilterChain(ServerHttpSecurity http) {…
  @Bean
  public ReactiveUserDetailsService
      reactiveAuthenticationManager() {…
  @Bean
  public ReactiveOAuth2UserService<OAuth2UserRequest,
      OAuth2User>
      reactiveOAuth2UserService() {
    return new CustomOAuth2UserService();
  }
```

Annotation `@EnableWebFluxSecurity` bật và cấu hình bảo mật trong các ứng dụng Spring WebFlux reactive.

Method `securityWebFilterChain` được dùng cho Spring WebFlux, cung cấp cấu hình bảo mật reactive, stateless bằng `ServerHttpSecurity`. Trước đây, ứng dụng dựa trên Spring MVC và dùng `UserDetailsService`, `OAuth2UserService` và `AuthenticationManager`. Giờ ta đã chuyển sang phiên bản reactive dùng `ReactiveUserDetailsService`, `DefaultReactiveOAuth2UserService` và `ReactiveAuthenticationManager`.

Việc chuyển sang mô hình reactive bằng Spring WebFlux đã hoàn tất. Bây giờ, hãy so sánh Spring MVC và Spring WebFlux.

### So sánh Spring MVC và Spring WebFlux

Để so sánh hiệu năng của authentication service dùng Spring MVC và Spring WebFlux, hãy phân tích hành vi của chúng khi nhận dồn dập các request lấy token. *Hình 13.6* thể hiện tab threads của VisualVM cho cả hai bản hiện thực.

![Hình 13.6. Authentication service dùng Spring MVC và Spring WebFlux](images/13-performance-and-optimizations/fig-06.jpg)

*Hình 13.6. Authentication service dùng Spring MVC và Spring WebFlux*

Hình trên trình bày tab threads của VisualVM với kết quả của authentication service dùng Spring MVC và Spring WebFlux. Hãy phân tích kết quả:

- **Số lượng thread**: Spring MVC dùng mô hình thread-per-request (các thread http-nio-*), tạo nhiều thread để xử lý request. Điều này có thể dẫn đến tiêu tốn nhiều tài nguyên, ngay cả cho các thread rỗi hoặc đang chờ, và gặp khó khăn về scalability khi tải nặng. Trái lại, Spring WebFlux dùng mô hình event-driven, non-blocking (các thread `reactor-http-*`), cần ít thread hơn và scale hiệu quả hơn.
- **Hoạt động của thread và việc dùng tài nguyên**: Trong Spring MVC, nhiều thread nằm ở trạng thái chờ hoặc bị block do kiến trúc blocking, dẫn đến thời gian nhàn rỗi đáng kể và dùng tài nguyên kém hiệu quả. Ngược lại, cách tiếp cận non-blocking của Spring WebFlux bảo đảm các thread luôn chủ động xử lý tác vụ bất đồng bộ, giảm thiểu thời gian nhàn rỗi và nâng cao hiệu quả tài nguyên.

Mô hình blocking thread-per-request của Spring MVC có thể giới hạn scalability trong các kịch bản đồng thời cao do dùng tài nguyên kém hiệu quả. Mô hình reactive programming của Spring WebFlux tận dụng tài nguyên và scale tốt hơn, nên phù hợp hơn với workload nặng. Với những khác biệt này, ta nên dùng Spring MVC hay Spring WebFlux?

*SPRING MVC HAY SPRING WEBFLUX?*

*Lựa chọn phụ thuộc vào use case và workload cụ thể. Spring MVC phù hợp nhất với các ứng dụng nhỏ có độ đồng thời từ thấp đến vừa. Tinh chỉnh thread pool đúng cách, giám sát và tránh các thao tác blocking kéo dài trong request handler là điều thiết yếu để ngăn quá tải. Ngược lại, Spring WebFlux lý tưởng cho các ứng dụng đồng thời cao, đặc biệt là ứng dụng xử lý API thời gian thực, streaming hoặc reactive. Để tận dụng trọn vẹn lợi ích của nó, hãy bảo đảm ứng dụng non-blocking từ đầu đến cuối (end-to-end), dùng các database driver reactive như R2DBC hoặc MongoDB.*

### So sánh reactive programming với virtual threads

Virtual threads, được đưa vào trong Project Loom của Java, là một mô hình threading nhẹ được thiết kế để khắc phục các hạn chế của platform thread truyền thống. Khác với platform thread vốn dựa vào tài nguyên ở tầng OS, virtual thread do JVM quản lý và tốn ít tài nguyên hơn nhiều. Điều này cho phép tạo ra số lượng thread cực lớn mà không có chi phí thường đi kèm platform thread. Các đặc điểm chính của virtual threads gồm:

- **Mô hình thread-per-task**: Lập trình viên có thể dùng phong cách lập trình blocking truyền thống mà không lo giới hạn tài nguyên, vì mỗi tác vụ có thể có thread riêng
- **Tích hợp liền mạch**: Virtual thread hoạt động trong suốt với code, thư viện và framework Java hiện có, chỉ cần thay đổi code tối thiểu
- **Hỗ trợ lời gọi blocking**: Chúng xử lý blocking I/O hiệu quả bằng cách tạm ngưng và tiếp tục thread mà không tiêu tốn tài nguyên tầng OS

Reactive programming và virtual threads cùng hướng đến cải thiện scalability và việc dùng tài nguyên, nhưng đạt mục tiêu theo những cách khác nhau và phục vụ các use case riêng, như trong *Bảng 13.1*.

**Bảng 13.1. So sánh reactive programming và virtual threads**

| **Khía cạnh** | **Reactive Programming** | **Virtual Threads** |
|---|---|---|
| **Mô hình lập trình** | Non-blocking, event-driven; dựa vào callback và stream. | Blocking, imperative; theo mô hình thread-per-task truyền thống. |
| **Đường cong học tập** | Dốc hơn vì cần hiểu các khái niệm bất đồng bộ như Mono và Flux. | Tối thiểu với lập trình viên Java đã quen code blocking. |
| **Sử dụng tài nguyên** | Được tối ưu nhờ dùng ít thread hơn với việc chuyển tác vụ bất đồng bộ. | Thread nhẹ giảm tiêu thụ tài nguyên ngay cả với lời gọi blocking. |
| **Độ phức tạp code** | Cao hơn, vì phải nối chuỗi và kết hợp các lời gọi bất đồng bộ. | Thấp hơn, code giống lập trình đồng bộ truyền thống. |
| **Hỗ trợ từ hệ sinh thái** | Cần thư viện và framework reactive như Reactor và WebFlux. | Hoạt động trơn tru với thư viện hiện có, kể cả thư viện blocking. |
| **Use case** | Tốt nhất cho ứng dụng đồng thời cao với workload streaming hoặc event-driven. | Phù hợp cho ứng dụng cần đồng thời cao nhưng muốn code đơn giản hơn. |

Reactive programming lý tưởng cho các hệ thống đòi hỏi hành vi non-blocking từ đầu đến cuối, chẳng hạn luồng dữ liệu thời gian thực hoặc API có scalability cao. Tuy nhiên, nó làm tăng độ phức tạp và có thể buộc phải refactor.

Virtual threads rất phù hợp với các ứng dụng cần độ đồng thời cao mà không muốn độ phức tạp của reactive programming, hoặc khi bắt buộc phải tích hợp với thư viện blocking. Rốt cuộc, lựa chọn phụ thuộc vào yêu cầu của ứng dụng, chuyên môn của đội ngũ và sự cân bằng mong muốn giữa hiệu năng và tính đơn giản.

### Bật virtual threads trong ứng dụng Spring Boot

Từ Spring Boot 3.2 và Spring Framework 6.1, có thể dùng virtual threads với Spring MVC, nâng cao khả năng đồng thời và scalability trong khi vẫn giữ mô hình lập trình blocking quen thuộc. Hãy bật virtual threads trong user services API.

Ta phải thêm property sau vào file `application.properties` để bật virtual threads:

```properties
spring.threads.virtual.enabled=true
```

Property `spring.threads.virtual.enabled=true` bật virtual threads cho Tomcat server nhúng. Nó cho phép việc xử lý request trong Spring MVC chạy trên virtual thread, tăng đáng kể scalability cho các ứng dụng nặng về I/O mà không cần chuyển sang stack reactive.

Để kiểm tra virtual threads đã được bật trong user services API hay chưa, hãy tận dụng Spring Actuator. Mở trình duyệt và nhập URL sau: http://localhost:8081/actuator/threaddump. *Hình 13.7* thể hiện JSON thread dump của user services API:

![Hình 13.7. JSON thread dump của user services API](images/13-performance-and-optimizations/fig-07.jpg)

*Hình 13.7. JSON thread dump của user services API*

Như trong hình, sự xuất hiện của các mục `filename: VirtualThread.java` và `className: java.lang.VirtualThread` xác nhận virtual threads đang được sử dụng.

## Tóm tắt

Chương này đã khám phá các chiến lược nâng cao hiệu năng ứng dụng Java bằng cách tối ưu JVM và GC, tập trung vào việc giảm latency, cải thiện throughput và điều chỉnh cấu hình theo nhu cầu cụ thể của ứng dụng. Bạn đọc đã có được hiểu biết về kiến trúc JVM, quản lý bộ nhớ và các kỹ thuật tinh chỉnh nâng cao như xác định kích thước heap và chọn GC.

Chương cũng giới thiệu caching như một công cụ quan trọng để cải thiện khả năng phản hồi và scalability, với các bản hiện thực thực tế dùng Spring Cache và Redis. Chương khám phá reactive programming với Spring WebFlux, cho thấy mô hình non-blocking, event-driven giúp xây dựng các ứng dụng hiệu năng cao, scale được như thế nào. Cuối cùng, chương bàn về virtual threads và cách bật chúng trong các dự án Spring Boot.

Bằng cách kết hợp kiến thức lý thuyết với kỹ thuật thực hành, chương này cung cấp một nền tảng toàn diện để tối ưu hiệu năng JVM, hiện thực các chiến lược caching hiệu quả và áp dụng reactive programming cho các hệ thống Java hiện đại.

Trong ***Chương 14***, *Orchestration với Kubernetes*, chúng ta sẽ khám phá sức mạnh của Kubernetes, xem xét các khái niệm nền tảng của nó và có trải nghiệm thực hành cài đặt, deploy ứng dụng bằng MiniKube.

## Câu hỏi

1. GC có vai trò gì trong JVM, và vì sao việc tinh chỉnh nó lại quan trọng?
2. Một số tham số chính để tinh chỉnh bộ nhớ heap của JVM là gì?
3. Caching cải thiện hiệu năng ứng dụng như thế nào?
4. Caching ở tầng ứng dụng và distributed caching khác nhau thế nào?
5. Lợi ích chính của reactive programming so với các mô hình lập trình truyền thống là gì?
6. Spring WebFlux khác Spring MVC ở điểm nào?
