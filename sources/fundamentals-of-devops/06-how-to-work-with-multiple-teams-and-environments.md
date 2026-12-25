# Chương 6. Cách làm việc với nhiều team và environment

Ở Chương 5, bạn đã học cách thiết lập CI/CD để developer làm việc cùng nhau hiệu quả và an toàn. Điều này đưa bạn đi khá xa, nhưng khi công ty lớn lên, bạn sẽ bắt đầu gặp những vấn đề mà chỉ CI/CD thì không giải quyết được. Một số vấn đề đến từ áp lực của thế giới bên ngoài: nhiều người dùng hơn, nhiều traffic hơn, nhiều dữ liệu hơn, và nhiều luật lệ, quy định địa phương hơn. Một số đến từ áp lực bên trong: nhiều developer hơn, nhiều team hơn, nhiều sản phẩm hơn. Tất cả khiến việc code, test và deploy mà không gặp đầy bug, sự cố và nút thắt trở nên khó hơn.

Tất cả đều là vấn đề về *quy mô*, và phần lớn là những vấn đề đáng mừng, vì chúng thường là dấu hiệu công việc kinh doanh của bạn đang thành công hơn. Nhưng diễn giải lại lời của triết gia The Notorious B.I.G., nhiều tiền thì nhiều rắc rối. Cách phổ biến nhất các công ty dùng để giải quyết vấn đề quy mô là *chia để trị*. Bạn chia mọi thứ thành nhiều mảnh nhỏ để mỗi mảnh dễ quản lý riêng hơn, thường bằng các cách sau:

- **Chia nhỏ deployment**: Bạn deploy phần mềm vào nhiều environment riêng biệt, cô lập nhau.
- **Chia nhỏ codebase**: Bạn tách codebase thành nhiều library và/hoặc service.

Trong chương này, bạn sẽ tìm hiểu ưu điểm và nhược điểm của các cách tiếp cận này cùng cách hiện thực chúng. Bạn cũng sẽ làm vài ví dụ thực hành, gồm thiết lập nhiều tài khoản AWS và chạy microservices trong Kubernetes. Hãy bắt đầu với cách bạn có khả năng thấy ở gần như mọi công ty, đó là chia nhỏ deployment.

## Chia nhỏ deployment

Xuyên suốt sách này, bạn đã deploy gần như mọi thứ—server, cluster Kubernetes, serverless function, v.v.—vào một tài khoản AWS duy nhất. Làm vậy ổn cho việc học và thử nghiệm, nhưng trong thực tế, phổ biến hơn là có nhiều *environment* deployment, mỗi cái có hạ tầng riêng cô lập. Trong mục này, bạn sẽ tìm hiểu vì sao có thể muốn deploy qua nhiều environment, cách thiết lập nhiều environment deployment, một số thách thức khi có nhiều environment, và cuối cùng làm một ví dụ thiết lập nhiều environment trên AWS.

### Vì sao deploy qua nhiều environment

Những lý do phổ biến nhất để deploy vào nhiều environment là:

- Cô lập việc test
- Cô lập sản phẩm và team
- Giảm latency
- Tuân thủ luật và quy định địa phương
- Tăng resiliency

Hãy đi sâu vào từng lý do, bắt đầu với testing.

#### Cô lập việc test

Bạn thường cần cách để test các thay đổi phần mềm (a) trước khi đưa các thay đổi đó tới người dùng và (b) theo cách giới hạn blast radius, để nếu có gì sai trong lúc test, thiệt hại được khoanh lại và không ảnh hưởng người dùng.

Ở chừng mực nào đó, ngay khi deploy ứng dụng lên một server (ở Chương 1), bạn đã có hai environment: *local development environment* (LDE), tức máy của bạn, và *production*, tức server. Thường thì khác biệt giữa LDE và production đủ lớn để chỉ test trong LDE là không đủ. Cái bạn cần là một hoặc nhiều environment giống production nhất có thể nhưng cô lập hoàn toàn. Một thiết lập phổ biến ở nhiều công ty là có ba environment sau:

- **Production**: Đây là environment đưa tới người dùng.
- **Staging**: Environment này gần như giống hệt production, dù thường thu nhỏ để tiết kiệm tiền. Bạn có cùng kiến trúc ở staging và production, nhưng staging dùng ít server hơn và nhỏ hơn. Environment staging chỉ cho nhân viên công ty truy cập (đôi khi thêm một ít đối tác và khách hàng tin cậy), để họ test phiên bản mới của phần mềm trước khi phiên bản đó được deploy lên production. Bạn “stage” (tổng duyệt) các release ở environment này, như chạy thử trước khi deploy lên production.
- **Development**: Environment này cũng là bản sao thu nhỏ của production và chỉ cho team dev truy cập, dùng để test thay đổi trong quá trình phát triển, trước khi đẩy các thay đổi đó sang staging. Deployment vào dev diễn ra thường xuyên hơn; ví dụ, bạn có thể tự động deploy mọi PR đã merge vào dev.

Bộ ba development, staging và production, thường gọi tắt là *dev*, *stage* và *prod*, xuất hiện ở hầu hết công ty, dù đôi khi tên hơi khác. Stage đôi khi gọi là *QA*, vì đó là nơi team quality assurance (QA) test, hoặc *UAT* (user acceptance testing), vì đó là nơi end user và stakeholder test ứng dụng để bảo đảm nó đáp ứng kỳ vọng.

#### Cô lập sản phẩm và team

Các công ty lớn thường có nhiều sản phẩm và nhiều team sản phẩm. Ở một quy mô nhất định, để tất cả làm việc trên cùng một environment hay thậm chí cùng một bộ environment có thể gây vấn đề, vì các sản phẩm khác nhau có thể có yêu cầu khác nhau về bảo mật, compliance, uptime và tần suất deployment. Vì vậy, ở các công ty lớn, mỗi team hoặc sản phẩm thường có bộ environment cô lập riêng.

Ví dụ, team search có thể deploy phần mềm trong các environment search-dev, search-stage và search-prod, còn team profile có thể deploy trong profile-dev, profile-stage và profile-prod. Nhờ vậy các team tùy chỉnh được environment theo nhu cầu riêng, giới hạn blast radius nếu một team hay sản phẩm gặp vấn đề, và cho phép các team làm việc phần lớn độc lập với nhau.

> **Điểm cốt lõi 1**
>
> Chia deployment thành nhiều environment cho phép bạn cô lập việc test khỏi production và cô lập các team với nhau.

#### Giảm latency

Nếu người dùng của bạn ở nhiều nơi trên thế giới, bạn có thể muốn chạy phần mềm ở các data center gần họ về địa lý. Một trong những lý do lớn là *latency*, thời gian cần để gửi dữ liệu giữa data center và thiết bị của người dùng. Thông tin này truyền gần bằng tốc độ ánh sáng, nhưng khi xây phần mềm dùng khắp toàn cầu, tốc độ ánh sáng cũng có thể quá chậm! Bảng 6-1 cho thấy latency của các thao tác máy tính phổ biến.

**Bảng 6-1. Số liệu latency điển hình của các thao tác máy tính phổ biến (a)**

| **Thao tác** | **Thời gian (ns)** |
|---|---|
| Đọc ngẫu nhiên từ CPU cache (L1) | 1 |
| Đọc ngẫu nhiên từ bộ nhớ chính (DRAM) | 100 |
| Nén 1 KB bằng Zippy | 2.000 |
| Đọc tuần tự 1 MB từ DRAM | 3.000 |
| Đọc ngẫu nhiên từ ổ thể rắn (SSD) | 16.000 |
| Đọc tuần tự 1 MB từ SSD | 49.000 |
| Một vòng đi về của TCP packet trong cùng data center | 500.000 |
| Đọc ngẫu nhiên từ ổ đĩa quay | 2.000.000 |
| Đọc tuần tự 1 MB từ ổ đĩa quay | 5.000.000 |
| Một vòng đi về của TCP packet từ California tới New York | 40.000.000 |
| Một vòng đi về của TCP packet từ California tới Australia | 183.000.000 |

**(a)** Dữ liệu này ban đầu do [Peter Norvig](https://oreil.ly/oWWyD) tổng hợp và được [Jeff Dean](https://oreil.ly/7m0KH) phổ biến. Các con số trong bảng dựa trên dữ liệu của [Colin Scott](https://oreil.ly/nFk6q) và cuốn *Systems Performance: Enterprise and the Cloud* (Pearson Education) của Brendan Gregg.

Các con số này hữu ích cho việc tính nhẩm ước lượng. Ví dụ, bạn có thể ước tính rằng đặt data center ở nhiều châu lục thay vì một sẽ giảm latency tới người dùng khoảng 100.000.000 ns (100 ms). Nghe có vẻ không nhiều, nhưng hãy nhớ đây là chi phí cho một TCP packet, thường giới hạn khoảng 1 KB, trong khi phần lớn ứng dụng ngày nay gửi hàng trăm hoặc hàng nghìn kilobyte dữ liệu, nên latency phát sinh có thể cộng dồn thành nhiều giây cho mỗi lần tải trang và bấm nút.

Vì vậy, các công ty có phạm vi toàn cầu thường rốt cuộc deploy phần mềm ở nhiều data center khắp thế giới. Ví dụ, bạn có thể có một environment production ở Ireland (`prod-ie`) để người dùng Liên minh châu Âu (EU) có latency thấp hơn, và một environment production ở Mỹ (`prod-us`) để người dùng Bắc Mỹ có latency thấp hơn.

#### Tuân thủ luật và quy định địa phương

Nếu hoạt động ở một số quốc gia, làm trong một số ngành, hoặc làm việc với một số khách hàng, bạn có thể phải tuân theo luật và quy định yêu cầu thiết lập environment theo những cách cụ thể. Ví dụ, nếu lưu và xử lý thông tin thẻ tín dụng, bạn có thể chịu [*PCI DSS*](https://oreil.ly/MJr-w); nếu lưu và xử lý thông tin y tế, bạn có thể chịu [*HIPAA*](https://oreil.ly/cu-W2) (Health Insurance Portability and Accountability Act) và [*HITRUST*](https://hitrustalliance.net/); nếu xây phần mềm cho chính phủ Mỹ, bạn có thể chịu Federal Risk and Authorization Management Program ([*FedRAMP*](https://fedramp.gov/)); và nếu xây phần mềm ở một số nước, bạn có thể chịu các *luật data residency*, như Global Data Protection Regulation của EU ([*GDPR*](https://gdpr-info.eu/)), yêu cầu doanh nghiệp hoạt động ở một nước EU, hoặc có khách hàng ở một nước EU, phải lưu và xử lý dữ liệu trên server đặt vật lý trong nước đó.

Một mẫu phổ biến là thiết lập environment riêng để tuân thủ luật và quy định. Ví dụ, nếu chịu PCI DSS, bạn có thể có một environment prod đáp ứng mọi yêu cầu PCI DSS và chỉ dùng để chạy phần mềm xử lý thanh toán, và một environment prod khác không khóa chặt bằng để chạy mọi phần mềm còn lại. Thiết lập nhiều environment theo cách này giúp bạn thu nhỏ bề mặt, và do đó cả chi phí lẫn thời gian, của những gì phải quản trị theo yêu cầu nghiêm ngặt hơn của một chuẩn compliance.

#### Tăng resiliency

Ở Chương 3, bạn đã thấy một server đơn lẻ có thể là single point of failure; giải pháp là deploy nhiều server. Tuy nhiên, nếu các server đó nằm trong một data center (một environment), chính data center đó cũng có thể là single point of failure. Mất điện, hỏng làm mát, vấn đề kết nối mạng và nhiều sự cố khác có thể làm gián đoạn hoạt động của cả một data center cùng mọi server bên trong. Các công ty cần mức resiliency cao hơn sẽ deploy qua nhiều data center ở các địa điểm riêng biệt trên thế giới (ví dụ `prod-ie` và `prod-us`, như ở mục trước).

Giờ bạn đã thấy một vài lý do để chia deployment thành nhiều environment, hãy nói về cách làm.

### Cách thiết lập nhiều environment

Bạn có thể định nghĩa một “environment” theo nhiều cách, gồm:

- **Logical environment**: Được định nghĩa hoàn toàn bằng phần mềm (qua đặt tên và phân quyền), còn phần cứng bên dưới (server, mạng, data center) không đổi. Ví dụ, bạn có thể tạo nhiều logical environment trong một cluster Kubernetes bằng *namespace*. Ở Chương 3, vì không chỉ định namespace, mọi thứ bạn deploy vào Kubernetes đều vào namespace `default`, nhưng bạn cũng có thể tạo namespace riêng. Ví dụ, bạn có thể tạo namespace dev bằng `kubectl create namespace dev` và deploy vào namespace đó bằng `kubectl apply --namespace dev`.
- **Server riêng**: Cao hơn logical environment một bậc là thiết lập mỗi environment trên các server riêng. Ví dụ, thay vì một cluster Kubernetes, bạn deploy một cluster cho dev, một cho stage, v.v.
- **Network riêng**: Cao hơn server riêng một bậc là đặt server của mỗi environment trong một network riêng, cô lập (ví dụ một network cho dev, một cho stage, v.v.). Bạn sẽ thấy ví dụ cách thiết lập network riêng ở Chương 7.
- **Tài khoản riêng**: Nếu deploy lên cloud, nhiều cloud provider cho phép bạn tạo nhiều *account* (tài khoản). Lưu ý các cloud provider dùng thuật ngữ khác nhau, như *project* trong Google Cloud và *subscription* trong Azure. Trong sách này tôi sẽ dùng từ “tài khoản”. Mặc định, các tài khoản hoàn toàn cô lập với nhau, gồm cả server, network và quyền bạn cấp trong mỗi cái, nên cách tiếp cận phổ biến là mỗi environment một tài khoản (ví dụ một tài khoản cho dev, một cho stage, v.v.).
- **Data center riêng trong cùng khu vực địa lý**: Bậc tiếp theo là chạy các environment khác nhau ở các data center khác nhau trong cùng khu vực địa lý (ví dụ nhiều data center ở bờ Đông nước Mỹ).
- **Data center riêng ở các khu vực địa lý khác nhau**: Bậc cuối là chạy các environment khác nhau ở các data center thuộc nhiều khu vực địa lý (ví dụ một data center ở bờ Đông nước Mỹ, một ở bờ Tây, một ở châu Âu, v.v.).

Các cách tiếp cận này đều có ưu và nhược điểm. Một khía cạnh cần cân nhắc là các environment cô lập với nhau tới mức nào; ví dụ, với cách này, liệu một bug ở dev có thể bằng cách nào đó ảnh hưởng tới prod không? Một khía cạnh khác là resiliency; ví dụ, cách này chịu được việc một server, network, hay thậm chí cả data center bị sập tốt tới đâu? Danh sách trên được sắp xếp từ cô lập và resilient ít nhất tới nhiều nhất. Logical environment cho mức cô lập và resiliency thấp nhất, còn data center riêng ở nhiều region cho mức cao nhất. Data center riêng ở nhiều region cũng là cách duy nhất có thể giảm latency tới người dùng và cho phép bạn tuân thủ luật và quy định địa phương.

Tuy nhiên, mặt trái của đồng xu là chi phí vận hành: bạn phải thiết lập, bảo trì và trả tiền cho thêm bao nhiêu server, network, tài khoản và data center? Danh sách trên cũng được sắp xếp từ chi phí ít nhất tới nhiều nhất. Logical environment tốn ít nhất, còn data center riêng ở nhiều region tốn thời gian và tiền nhất. Data center riêng ở nhiều region cũng là cách có thể đòi hỏi bạn thiết kế lại kiến trúc, điều bạn sẽ tìm hiểu thêm ở mục tiếp theo.

### Thách thức khi có nhiều environment

Có nhiều environment mang lại nhiều lợi ích, nhưng cũng có thể đem tới một số thách thức mới, gồm:

- Chi phí vận hành tăng
- Lưu trữ dữ liệu phức tạp hơn
- Cấu hình ứng dụng phức tạp hơn

Hãy xem từng cái, bắt đầu với chi phí vận hành tăng.

#### Chi phí vận hành tăng

Có lẽ thách thức rõ ràng nhất của nhiều environment là giờ bạn có nhiều thành phần phải phối hợp hơn để thiết lập và bảo trì. Bạn có thể phải chạy nhiều server hơn, dựng nhiều data center hơn và thuê thêm người khắp thế giới. Dùng cloud cho phép bạn đẩy phần lớn chi phí này sang cloud provider, nhưng quản lý nhiều tài khoản cloud vẫn tốn thêm công, vì mỗi tài khoản cần được cấu hình authentication, authorization, networking và công cụ bảo mật. Nhưng ngay cả chi phí này có thể chỉ như muối bỏ bể so với chi phí phải thay đổi toàn bộ kiến trúc để chạy qua các environment cách xa nhau về địa lý, như bàn tiếp theo.

#### Lưu trữ dữ liệu phức tạp hơn

Có nhiều data center trên thế giới để gần người dùng hơn sẽ giảm latency giữa data center và người dùng, nhưng cũng có thể tăng latency giữa các phần khác nhau của phần mềm chạy ở các data center khác nhau. Điều này có thể buộc bạn nghĩ lại kiến trúc, nhất là về lưu trữ dữ liệu.

Ví dụ, giả sử bạn có web app cần truy vấn database. Nếu database bạn gọi nằm cùng data center với ứng dụng, thì theo Bảng 6-1, chi phí mạng cho truy vấn khoảng 500.000 ns (0.5 ms) cho mỗi vòng đi về của packet, không đáng kể với phần lớn web app. Tuy nhiên, nếu bạn có nhiều data center trên thế giới, và database bạn gọi ở châu lục khác, thì chi phí mạng có thể lên tới 183.000.000 ns (183 ms), tăng 366 lần cho từng packet bạn gửi. Ngay cả một truy vấn database thường cũng cần nhiều packet đi về, nên chi phí phát sinh này cộng dồn rất nhanh và có thể khiến ứng dụng chậm tới mức không dùng được.

Không vấn đề gì, bạn nói, cứ bảo đảm database luôn ở cùng data center với web app. Nhưng giờ bạn cần nhiều database, và điều đó có thể buộc bạn đổi cách lưu và lấy dữ liệu, gồm cách sinh primary key (primary key tự tăng sẽ không hoạt động với nhiều data store), cách xử lý tính nhất quán dữ liệu (ràng buộc duy nhất, foreign key và transaction đều trở nên khó với nhiều database), cách tra cứu dữ liệu (truy vấn và join nhiều database rất phức tạp), v.v. (bạn sẽ tìm hiểu các chủ đề này ở Chương 9).

Một số công ty chọn tránh các thách thức này bằng cách chỉ chạy ở chế độ *active/standby*: một data center *active* phục vụ traffic thật, cái còn lại là *standby* chỉ phục vụ traffic thật khi data center active sập. Như vậy, tại một thời điểm bạn luôn chỉ đọc/ghi dữ liệu ở một nơi. Cách này hữu ích để tăng resiliency, nhưng không giúp gì cho latency hay luật và quy định địa phương. Nếu buộc phải có nhiều data center cùng hoạt động, gọi là *active/active*, thì rất có thể bạn phải thiết kế lại các mẫu lưu trữ dữ liệu để chạy qua nhiều khu vực địa lý.

> **Điểm cốt lõi 2**
>
> Chia deployment thành nhiều region cho phép bạn giảm latency, tăng resiliency và tuân thủ luật, quy định địa phương, nhưng bạn có thể phải làm lại toàn bộ kiến trúc.

#### Cấu hình ứng dụng phức tạp hơn

Với nhiều environment, bạn có thể phải cấu hình ứng dụng khác nhau ở mỗi cái. Những thiết lập có thể khác nhau giữa các environment gồm thiết lập hiệu năng (CPU, bộ nhớ, ổ cứng, garbage collection), bảo mật (password database, API key, TLS certificate), networking (địa chỉ IP, port, domain name), service discovery (địa chỉ IP, port và domain name của các service bạn phụ thuộc) và tính năng (feature toggle cần bật/tắt).

Ở giai đoạn đầu của công ty, khi số ứng dụng và environment còn ít, quản lý các cấu hình này khá đơn giản. Khi công ty lớn lên và thêm ứng dụng, environment và độ phức tạp, số thiết lập cấu hình có thể bùng nổ. Với công ty lớn, có *hàng nghìn* thiết lập cần quản lý không phải chuyện lạ, và đó có thể là thách thức đáng kể. Thực tế, Google nhận thấy thay đổi cấu hình là một trong những nguyên nhân gây sự cố lớn nhất của họ, như Bảng 6-2.

**Bảng 6-2. Các nguyên nhân gây sự cố hàng đầu ở Google, 2010–2017 (a)**

| **Nguyên nhân** | **Tỉ lệ sự cố** |
|---|---|
| Push binary | 37% |
| Push cấu hình | 31% |
| Hành vi người dùng thay đổi | 9% |
| Processing pipeline | 6% |
| Nhà cung cấp dịch vụ thay đổi | 5% |
| Hiệu năng suy giảm | 5% |
| Quản lý capacity | 5% |
| Phần cứng | 2% |

**(a)** *Site Reliability Engineering: How Google Runs Production Systems*, Betsy Beyer và cộng sự biên tập (O’Reilly).

Google nhận thấy việc push thay đổi cấu hình cũng rủi ro như push thay đổi code (push một binary mới), và hệ thống tồn tại càng lâu thì thay đổi cấu hình càng có xu hướng trở thành nguyên nhân gây sự cố chủ đạo.

> **Điểm cốt lõi 3**
>
> Thay đổi cấu hình cũng có khả năng gây sự cố như thay đổi code.

Vậy nên quản lý cấu hình ứng dụng thế nào để giảm các vấn đề này? Nói rộng ra, có hai phương pháp cấu hình ứng dụng:

- **Lúc build: file cấu hình được check vào version control**: Cách phổ biến nhất để xử lý cấu hình là có các *file cấu hình* được check vào version control cùng phần code còn lại của ứng dụng. Các file này có thể cùng ngôn ngữ với ứng dụng; ví dụ, ứng dụng Ruby on Rails dùng file cấu hình viết bằng Ruby. Tuy nhiên, vì file cấu hình thường được chia sẻ giữa phần mềm viết bằng nhiều ngôn ngữ, phổ biến hơn là dùng định dạng không phụ thuộc ngôn ngữ như JSON hay YAML, hoặc thậm chí ngôn ngữ được thiết kế cho cấu hình, như Cue hay Jsonnet ([danh sách đầy đủ](https://oreil.ly/O3WLt)).
- **Lúc runtime: dữ liệu cấu hình đọc từ một data store**: Cách khác là để ứng dụng đọc từ data store lúc runtime. Một lựa chọn là dùng data store đa dụng như MySQL, PostgreSQL hay Redis. Tuy nhiên, phổ biến hơn là dùng data store được thiết kế riêng cho dữ liệu cấu hình, đặc biệt là data store có thể thông báo cho ứng dụng khi giá trị cấu hình thay đổi. Ví dụ, các data store như Consul và etcd ([danh sách đầy đủ](https://oreil.ly/2TSKc)) cho phép bạn *subscribe* thông báo thay đổi, để ứng dụng nhận dữ liệu mới nhất mỗi khi cấu hình đổi.

Tôi khuyên bạn dùng cấu hình lúc build cho càng nhiều cấu hình càng tốt. Như vậy, bạn đối xử với nó như phần code còn lại, bảo đảm mọi thay đổi cấu hình đều vào version control, được code review, và đi qua toàn bộ pipeline CI/CD (gồm mọi automated test). Tôi khuyên chỉ dùng cấu hình lúc runtime khi cấu hình thay đổi thường xuyên, như service discovery và feature toggle, khi việc phải deploy code mới để lấy giá trị cấu hình mới nhất sẽ quá chậm.

Giờ bạn đã thấy lý do deploy vào nhiều environment, các lựa chọn thiết lập nhiều environment và các thách thức đi kèm, hãy thử một ví dụ: thiết lập nhiều tài khoản AWS.

### Ví dụ: Thiết lập nhiều tài khoản AWS

Khi mới dùng AWS, bạn tạo một tài khoản duy nhất và deploy mọi thứ vào đó. Cách này ổn tới một mức, nhưng khi công ty lớn lên, bạn sẽ muốn thiết lập nhiều environment vì các yêu cầu nêu trên: cô lập việc test, cô lập sản phẩm và team, cải thiện resiliency và latency, v.v. Tuy bạn có thể đáp ứng một số yêu cầu này trong một tài khoản AWS (ví dụ dễ dàng dùng nhiều availability zone và region trong một tài khoản AWS để có latency và resiliency tốt hơn), một số yêu cầu khác có thể khó.

Đặc biệt, cô lập việc test, sản phẩm và team khó làm được trong một tài khoản. Lý do là gần như mọi thứ trong tài khoản AWS được quản lý qua lời gọi API, và mặc định, AWS API, hay cụ thể hơn là IAM, *không* có khái niệm environment hạng nhất, nên lời gọi API của bạn có thể ảnh hưởng bất cứ thứ gì trong toàn tài khoản. Ví dụ, nếu bạn cho một team quyền quản lý EC2 instance, team đó có thể vô tình sửa EC2 instance của team khác; hoặc automated test của bạn có quyền bật tắt EC2 instance, nhưng vì một bug trong code test, bạn vô tình tắt EC2 instance ở production.

Đừng hiểu lầm: IAM rất mạnh, và bằng cách dùng các tính năng IAM như tag, condition, permission boundary và service control policy (SCP), bạn có thể tự tạo khái niệm environment và cưỡng chế sự cô lập giữa chúng, ngay cả trong một tài khoản. Tuy nhiên, chính vì IAM mạnh nên rất khó làm đúng (xem [tài liệu logic đánh giá policy của AWS IAM](https://oreil.ly/rx6PJ) để nếm thử chút độ phức tạp của IAM). Nhiều team đã cấu hình sai quyền IAM—nhất là quyền IAM để quản lý quyền IAM—có thể dẫn tới kết quả thảm họa.

Tuy không thể tránh IAM hoàn toàn, có một lựa chọn đơn giản hơn cho use case phổ biến là tạo các environment riêng: dùng tài khoản AWS riêng. Mặc định, cấp quyền cho ai đó trong một tài khoản AWS không cho họ quyền gì ở tài khoản khác. Nói cách khác, dùng nhiều tài khoản AWS cho bạn sự cô lập giữa các environment *ngay từ mặc định*, nên bạn ít khả năng mắc lỗi hơn.

Đó là lý do chính AWS khuyến nghị [chiến lược multi-account](https://oreil.ly/VGd6Q). Với chiến lược này, bạn dùng *AWS Organizations* để tạo và quản lý các tài khoản AWS, với một tài khoản ở gốc của organization, gọi là *management account*, và mọi tài khoản khác (ví dụ dev, stage, prod) là *child account* của tài khoản gốc, như Hình 6-1.

![Hình 6-1. Cấu trúc multi-account của AWS](images/06-how-to-work-with-multiple-teams-and-environments/fig-01.png)

*Hình 6-1. Cấu trúc multi-account của AWS*

Một ưu điểm của cách này là quản lý tập trung, vì bạn có thể truy cập và quản trị mọi child account từ management account. Ưu điểm khác là thanh toán tập trung, vì mọi chi phí của child account được gộp về management account. Hãy thử tạo vài child account.

#### Tạo child account

Có lẽ bạn đã tạo tài khoản AWS đầu tiên bằng cách đăng ký trên website AWS. Để tạo thêm tài khoản, thay vì đăng ký đi đăng ký lại trên website, bạn có thể coi tài khoản ban đầu là management account, và dùng AWS Organizations để tạo mọi tài khoản khác làm child account.

Thông thường, vì management account có quyền rất mạnh, bạn *chỉ* dùng nó để tạo và quản lý các tài khoản AWS khác, và *không* chạy workload nào khác trong đó. Do đó, bước đầu tiên, hãy undeploy mọi thứ bạn đã deploy trong tài khoản AWS ở các chương trước: chạy `tofu destroy` trên mọi module OpenTofu đã deploy và dùng EC2 Console để undeploy thủ công mọi thứ đã deploy qua Ansible, Bash, v.v. (xem thêm [AWS Resource Explorer](https://oreil.ly/bigKC) và [CloudNuke](https://oreil.ly/IVncN)). Xong việc, về cơ bản bạn sẽ có một tài khoản AWS trống.

> **Mã ví dụ**
>
> Nhắc lại, bạn có thể tìm mọi ví dụ code trong [repo GitHub](https://github.com/brikis98/devops-book) của sách.

Tiếp theo, bạn có thể dùng module `aws-organizations`, nằm trong repo code mẫu của sách ở thư mục *ch6/tofu/modules/aws-organizations*, để tạo ba child account (development, staging và production) bằng AWS Organizations. Vào thư mục bạn đang làm việc với code mẫu của sách và bảo đảm bạn đang ở branch `main`, với code mới nhất:

```bash
$ cd fundamentals-of-devops
$ git switch main
$ git pull origin main
```

Giờ tạo thư mục *ch6* mới cho code ví dụ của chương này, và trong *ch6* tạo thư mục *tofu/live/child-accounts*:

```bash
$ mkdir -p ch6/tofu/live/child-accounts
$ cd ch6/tofu/live/child-accounts
```

Trong thư mục đó, tạo *main.tf* với nội dung như Ví dụ 6-1.

**Ví dụ 6-1. Tạo child account (**[***ch6/tofu/live/child-accounts/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/child-accounts/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "child_accounts" {
  source  = "brikis98/devops/book//modules/aws-organizations"
  version = "1.0.0"

  create_organization = true  ❶

  # TODO: fill in your own account emails!
  accounts = {  ❷
    development = "username+dev@email.com"
    staging     = "username+stage@email.com"
    production  = "username+prod@email.com"
  }
}
```

Code trên dùng module `aws-organizations` như sau:

❶ Trước khi dùng được AWS Organizations, bạn phải bật nó trong tài khoản AWS. Nếu đã bật rồi, đặt `create_organization` là `false`. Nếu chưa, đặt là `true`, và module `aws-organizations` sẽ bật giúp bạn.

❷ Cấu hình địa chỉ email dùng cho root user của tài khoản dev, stage và prod. Mỗi tài khoản AWS gắn với một *root user* duy nhất, về cơ bản có quyền không giới hạn trên tài khoản đó. Lưu ý bạn phải điền địa chỉ email của mình vào đây, và mỗi địa chỉ phải khác nhau, vì AWS yêu cầu địa chỉ email duy nhất trên toàn cầu cho root user của mỗi tài khoản AWS.

> **Tạo nhiều alias email bằng email subaddressing**
>
> Một số nhà cung cấp email, như Gmail, hỗ trợ *email subaddressing* ([RFC 5233](https://oreil.ly/wQsAd)); họ bỏ qua mọi ký tự trong địa chỉ email sau dấu cộng, cho phép bạn tạo nhiều alias cho một địa chỉ email. Ví dụ, nếu địa chỉ email của bạn là *username@gmail.com*, bạn có thể dùng *username+dev@gmail.com*, *username+stage@gmail.com* và *username+prod@gmail.com* làm ba địa chỉ email riêng biệt, duy nhất với AWS, nhưng mọi email sẽ về cùng một tài khoản Gmail bên dưới.

Tiếp theo, tạo file *outputs.tf* với các output variable như Ví dụ 6-2.

**Ví dụ 6-2. Output variable (**[***ch6/tofu/live/child-accounts/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/child-accounts/outputs.tf)**)**

```hcl
output "accounts" {
  description = "A map of accounts: {account_name = {id, iam_role_arn}}."
  value       = module.child_accounts.accounts
}
```

Code trên thêm một output variable tên `accounts` sẽ chứa dữ liệu về các tài khoản AWS mới tạo, như bạn sẽ thấy ngay. Deploy module `child-accounts` như thường lệ, xác thực với AWS rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

Sau khi `apply` hoàn tất, bạn sẽ thấy output variable `accounts`, chứa `id` và `iam_role_arn` cho từng child account:

```text
Outputs:

accounts = {
  development = {
    iam_role_arn = "arn:aws:iam::222222222222:role/OrganizationAccountAccessRole"
    id = "222222222222"
  }
  production = {
    iam_role_arn = "arn:aws:iam::444444444444:role/OrganizationAccountAccessRole"
    id = "444444444444"
  }
  staging = {
    iam_role_arn = "arn:aws:iam::333333333333:role/OrganizationAccountAccessRole"
    id = "333333333333"
  }
}
```

`id` là ID của child account. `iam_role_arn` là ARN của một IAM role có quyền admin mà AWS Organizations tự động tạo trong mỗi child account. Như bạn sẽ thấy ở mục tiếp theo, IAM role này là một cách để truy cập child account mới tạo. Chúc mừng, bạn vừa tạo tài khoản AWS mới bằng code!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Khi bạn tạo child account bằng AWS Organizations, nó sẽ cấu hình một root user cho tài khoản với địa chỉ email bạn chỉ định, nhưng root user đó *không* có password. Để truy cập root user, hãy đi qua [quy trình đặt lại password của root user](https://oreil.ly/4c7QH). Ngoài ra, hãy [bật multifactor authentication (MFA) cho root user.](https://oreil.ly/bp8Fg)
> - Ngoài các *workload account* như dev, stage và prod, [AWS khuyến nghị](https://oreil.ly/ihmni) vài *foundational account*, chẳng hạn tài khoản log archive để gom log và tài khoản audit để gom dữ liệu từ các công cụ bảo mật. Cập nhật code của bạn để tạo và cấu hình các foundational account này.

Giờ bạn đã có vài tài khoản AWS mới, nhưng chúng chưa hữu ích cho tới khi bạn deploy hạ tầng vào. Để làm vậy, bạn cần biết cách truy cập chúng.

#### Truy cập child account

Giờ đã tạo child account, bạn có thể truy cập chúng theo nhiều cách. Tôi khuyên dùng AWS IAM Identity Center để cấp cho người dùng quyền truy cập một permission set phù hợp trong các child account mới tạo, rồi dùng *profile* trong AWS CLI để xác thực vào các tài khoản đó trên terminal (xem [“How to Authenticate to AWS with IAM Identity Center”](https://oreil.ly/S1ce7) để biết hướng dẫn). Hoặc nếu bạn có IAM user, bạn có thể tạo profile cho AWS CLI assume các IAM role (dựa trên giá trị `iam_role_arn`) mà AWS organizations đã tạo trong mỗi tài khoản; xem [“Switch to an IAM role (AWS CLI)”](https://oreil.ly/Bi6QH) để biết hướng dẫn.

Tôi giả định rằng, dùng IAM Identity Center hoặc IAM role, bạn đã tạo các profile cho AWS CLI tên `dev-admin`, `stage-admin` và `prod-admin` để truy cập lần lượt tài khoản dev, stage và prod. Phần lớn công cụ giao tiếp với AWS API đều cho bạn cách chỉ định profile cần dùng. Một cách là dùng biến môi trường `AWS_PROFILE`. Ví dụ 6-3 cho thấy cách dùng profile `dev-admin` để truy cập tài khoản dev.

**Ví dụ 6-3. Dùng AWS CLI với profile** `dev-admin`

```bash
$ AWS_PROFILE=dev-admin aws sts get-caller-identity
{
    "UserId": "<USER>",
    "Account": "<ACCOUNT_ID>",
    "Arn": "<ARN>"
}
```

Lệnh `get-caller-identity` trả về thông tin về người dùng đã xác thực, nên nếu bạn cấu hình profile `dev-admin` đúng, `ACCOUNT_ID` phải là ID của tài khoản dev. Tiếp theo, bạn sẽ thấy cách dùng profile để deploy hạ tầng vào tài khoản dev, stage và prod.

#### Deploy vào child account

Giờ hãy thử deploy module `lambda-sample` từ các chương trước vào tài khoản dev, stage và prod. Copy module `lambda-sample` từ Chương 5 vào thư mục *ch6/tofu/* mới:

```bash
$ cd fundamentals-of-devops
$ cp -r ch5/tofu/live/lambda-sample ch6/tofu/live
$ cd ch6/tofu/live/lambda-sample
```

Tiếp theo, thực hiện các thay đổi sau cho module `lambda-sample`:

1. **Thêm input variable mới**. Cập nhật *variables.tf* như Ví dụ 6-4.

**Ví dụ 6-4. Thêm input variable (**[***ch6/tofu/live/lambda-sample/variables.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/variables.tf)**)**

```hcl
variable "environment" {
  description = "The name of the environment to deploy into"
  type        = string
}

variable "memory_size" {
  description = "The amount of memory, in MB, to assign the function"
  type        = number
}
```

Code này thêm hai input variable: `environment`, cho phép chỉ định tên environment hiện tại, và `memory_size`, cho phép cấp dung lượng bộ nhớ khác nhau cho Lambda function ở mỗi environment.

2. **Cập nhật cấu hình** `backend`. Cập nhật *backend.tf* như Ví dụ 6-5.

**Ví dụ 6-5. Dùng** `local` **backend (**[***ch6/tofu/live/lambda-sample/backend.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/backend.tf)**)**

```hcl
terraform {
  backend "local" {  ❶
    path = "${var.environment}.tfstate"  ❷
  }
}
```

Code này thực hiện hai cập nhật cho cấu hình `backend`:

❶ Vì bạn chạy ví dụ này một mình chỉ để học, hãy chuyển lại `local` backend thay vì `s3` backend, để không phải mất thời gian tạo S3 bucket và bảng DynamoDB ở mỗi child account ngay bây giờ (như bạn sẽ làm trong use case thực tế).

❷ Thay vì luôn ghi state file vào *terraform.tfstate*, giờ mỗi environment có state file riêng tên *<ENV>.tfstate*, trong đó *<ENV>* là tên environment hiện tại dựa trên input variable `environment` (ví dụ *development.tfstate*, *production.tfstate*). Lưu ý rằng dùng biến trong cấu hình `backend` hiện chỉ được OpenTofu hỗ trợ. Với Terraform, bạn sẽ cần dùng [cách khác](https://oreil.ly/5XRhE).

3. **Cập nhật Lambda function**. Cập nhật *main.tf* như Ví dụ 6-6.

**Ví dụ 6-6. Dùng các input variable mới (**[***ch6/tofu/live/lambda-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/main.tf)**)**

```hcl
module "function" {
  source  = "brikis98/devops/book//modules/lambda"
  version = "1.0.0"

  # ... (other params omitted) ...

  memory_size = var.memory_size  ❶
  timeout     = 5

  environment_variables = {
    NODE_ENV = "production"
    ENV_NAME = var.environment  ❷
  }

  create_url = true
}
```

Code này thực hiện hai cập nhật cho Lambda function:

❶ Đặt `memory_size` bằng input variable `memory_size`.

❷ Truyền biến môi trường mới `ENV_NAME` vào Lambda function. Bạn sẽ thấy nó được dùng thế nào ngay sau đây.

4. **Cập nhật code JavaScript**. Cập nhật *src/index.js* như Ví dụ 6-7.

**Ví dụ 6-7. Xuất tên environment (**[***ch6/tofu/live/lambda-sample/src/index.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/src/index.js)**)**

```javascript
exports.handler = (event, context, callback) => {
  callback(null, {statusCode: 200, body: `Hello from ${process.env.ENV_NAME}!`});
};
```

Thay đổi duy nhất là đưa tên environment, dựa trên biến môi trường `ENV_NAME` bạn vừa thêm, vào text phản hồi.

Giờ bạn đã sẵn sàng deploy function này qua nhiều environment. Để cấu hình từng environment, bạn sẽ tạo *variable definition file*, là file có đuôi *.tfvars* đặt các input variable cho environment đó. Ví dụ, để cấu hình environment dev, tạo *dev.tfvars* với nội dung như Ví dụ 6-8.

**Ví dụ 6-8. Variable definition file cho dev (**[***ch6/tofu/live/lambda-sample/dev.tfvars***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/dev.tfvars)**)**

```hcl
environment = "development"
memory_size = 128
```

File này đặt tên environment là `development` và cấu hình Lambda function dùng 128 MB bộ nhớ. Tạo file *stage.tfvars* tương tự cho environment staging, như Ví dụ 6-9.

**Ví dụ 6-9. Variable definition file cho stage (**[***ch6/tofu/live/lambda-sample/stage.tfvars***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/stage.tfvars)**)**

```hcl
environment = "staging"
memory_size = 128
```

Và cuối cùng, tạo *prod.tfvars*, như Ví dụ 6-10.

**Ví dụ 6-10. Variable definition file cho prod (**[***ch6/tofu/live/lambda-sample/prod.tfvars***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample/prod.tfvars)**)**

```hcl
environment = "production"
memory_size = 256
```

Lưu ý environment production cấp nhiều bộ nhớ hơn cho Lambda function. Đây là mẫu phổ biến: cấu hình các environment trước production ít resource hơn (để tiết kiệm tiền) và environment production nhiều resource hơn (để chịu tải).

Để deploy environment dev, trước tiên chạy `tofu init`, thêm flag `-var-file` để truyền file định nghĩa biến của dev, và flag `-reconfigure` để bảo OpenTofu cấu hình backend mới, bỏ qua mọi cấu hình backend trước đó:

```bash
$ tofu init -var-file=dev.tfvars -reconfigure
```

Lệnh này cấu hình OpenTofu lưu state vào *development.tfstate*. Tiếp theo, xác thực vào tài khoản dev bằng cách đặt biến môi trường `AWS_PROFILE` thành profile dev bạn đã tạo ở mục trước, rồi chạy `tofu apply`:

```bash
$ AWS_PROFILE=dev-admin tofu apply -var-file=dev.tfvars
```

Bạn sẽ thấy output plan tạo Lambda function, Lambda function URL, v.v. Nếu mọi thứ ổn, gõ `yes` rồi Enter. Khi `apply` hoàn tất, bạn sẽ thấy output variable `function_url`, chứa URL bạn có thể thử để truy cập Lambda function. Hãy thử URL này:

```bash
$ curl <DEV_URL>
Hello from development!
```

Chúc mừng, giờ bạn đã có một serverless web app chạy trong tài khoản dev! Để deploy vào staging, lặp lại quy trình, nhưng dùng variable definition file của staging và xác thực vào tài khoản staging:

```bash
$ tofu init -var-file=stage.tfvars -reconfigure
$ AWS_PROFILE=stage-admin tofu apply -var-file=stage.tfvars
```

Bạn sẽ thấy output plan cho biết OpenTofu sẽ tạo lại từ đầu mọi resource (Lambda function, Lambda function URL, v.v.). Đó là vì bạn dùng state file riêng cho mỗi environment, nên khi ở environment staging (*staging.tfstate*), OpenTofu không nhìn vào hạ tầng nào bạn đã deploy ở environment dev (*development.tfstate*). Nếu plan ổn, gõ `yes` rồi Enter. Khi `apply` hoàn tất, bạn sẽ có một URL khác để thử:

```bash
$ curl <STAGE_URL>
Hello from staging!
```

Và thế là xong; giờ bạn có environment thứ hai chạy trong tài khoản AWS thứ hai! Hoàn thiện bức tranh bằng cách deploy vào environment thứ ba, production:

```bash
$ tofu init -var-file=prod.tfvars -reconfigure
$ AWS_PROFILE=prod-admin tofu apply -var-file=prod.tfvars
```

Xong việc, bạn sẽ thấy `Hello from production!` Lúc này, bạn có ba environment, trên ba tài khoản AWS, mỗi cái có một bản sao riêng của serverless web app, cùng code OpenTofu quản lý tất cả.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Chuyển lại dùng S3 làm backend. Bạn sẽ phải tạo S3 bucket và bảng DynamoDB trong mỗi child account. Bạn có thể muốn dùng cùng tên cơ sở cho mỗi S3 bucket, với tên environment làm hậu tố (ví dụ `my-bucket-dev`, `my-bucket-stage`), để tự động chọn đúng bucket trong cấu hình backend bằng `var.environment`.
> - Cập nhật cấu hình CI/CD từ Chương 5 để chạy với nhiều tài khoản AWS. Bạn sẽ phải tạo OIDC provider và IAM role trong mỗi child account và để cấu hình CI/CD xác thực vào đúng tài khoản tùy theo thay đổi code.

Giờ bạn có ba bản sao của serverless web app, cấu hình giống hệt nhau. Tiếp theo, bạn sẽ thấy cách cấu hình mỗi ứng dụng khác nhau.

#### Dùng cấu hình khác nhau cho các environment khác nhau

Hãy cấu hình Lambda function ở mỗi environment khác nhau. Để code đơn giản, chúng ta sẽ dùng file cấu hình JSON được check vào version control. Trước tiên, tạo thư mục tên *config* cho các file cấu hình:

```bash
$ mkdir -p src/config
```

Trong thư mục *config*, tạo *development.json* như Ví dụ 6-11.

**Ví dụ 6-11. Cấu hình dev (**[***ch6/tofu/live/lambda-sample/src/config/development.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample-with-config/src/config/development.json)**)**

```json
{
  "text": "development config"
}
```

File này chỉ có một mục cấu hình, `text`, là đoạn text web app sẽ trả về ở environment đó. Tạo các file *config/staging.json* và *config/production.json* tương tự, nhưng đổi `text` thành giá trị khác nhau ở mỗi environment.

Tiếp theo, cập nhật *index.js* để load file cấu hình của environment hiện tại và trả về giá trị `text` trong phản hồi, như Ví dụ 6-12.

**Ví dụ 6-12. Load cấu hình (**[***ch6/tofu/live/lambda-sample/src/index.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/tofu/live/lambda-sample-with-config/src/index.js)**)**

```javascript
const config = require(`./config/${process.env.ENV_NAME}.json`)  // ❶

exports.handler = (event, context, callback) => {
  callback(null, {statusCode: 200, body: `Hello from ${config.text}!`});  // ❷
};
```

Code này thực hiện hai cập nhật cho ứng dụng:

❶ Đọc biến môi trường `ENV_NAME` và load file `.json` cùng tên từ thư mục *config*. Ở environment development sẽ dùng *development.json*, ở environment staging dùng *staging.json*, v.v.

❷ Đọc giá trị `text` từ file cấu hình và trả về trong phản hồi HTTP.

Giờ tới lúc deploy thay đổi này ở từng environment. Bắt đầu với environment dev, chạy `init` và `apply` với các thiết lập `-var-file` và `AWS_PROFILE`:

```bash
$ tofu init -var-file=dev.tfvars -reconfigure
$ AWS_PROFILE=dev-admin tofu apply -var-file=dev.tfvars
```

Khi `apply` hoàn tất, mở URL trong output variable `function_url`, và bạn sẽ thấy `Hello from development config!` Chạy các lệnh `init` và `apply` tương tự để deploy thay đổi ở staging và production. Khi test URL của các environment đó, bạn sẽ thấy các giá trị `text` bạn đã đặt trong cấu hình (`Hello from staging config!` và `Hello from production config!`). Chúc mừng, giờ bạn đang load các file cấu hình khác nhau ở các environment khác nhau!

#### Đóng child account

Khi đã test và thử nghiệm xong với nhiều tài khoản AWS, bạn có thể muốn đóng một số hoặc tất cả child account mới. Từ đây về sau, gần như mọi ví dụ trong sách sẽ chỉ deploy vào một tài khoản (để ví dụ đơn giản), nên bạn không cần cả ba chạy. Lưu ý AWS *không* tính thêm phí cho bản thân các tài khoản, nhưng bạn có thể muốn dọn chúng để bề mặt bảo mật nhỏ hơn, và để bảo đảm không vô tình để resource chạy trong các tài khoản đó (ví dụ EC2 instance), vì AWS vẫn tính phí cho chúng như thường.

Trước hết, commit mọi thay đổi code vào Git. Như vậy, nếu sau này muốn khôi phục ba tài khoản, bạn sẽ có đủ code để làm.

Thứ hai, undeploy hạ tầng trong từng tài khoản. Để làm vậy, chạy `tofu init` và `tofu destroy` ở mỗi tài khoản, nhớ đặt đúng giá trị `-var-file` và `AWS_PROFILE`. Ví dụ, đây là cách undeploy hạ tầng ở dev:

```bash
$ tofu init -var-file=dev.tfvars -reconfigure
$ AWS_PROFILE=dev-admin tofu destroy -var-file=dev.tfvars
```

Lặp lại các lệnh tương tự cho environment staging và production.

Thứ ba, chạy `tofu destroy` trên module `child-accounts` để bắt đầu quá trình đóng child account:

```bash
$ cd ../child-accounts
$ tofu destroy
```

Khi bạn chạy `destroy`, ban đầu AWS sẽ đánh dấu child account là `suspended` trong 90 ngày, một cơ chế an toàn cho bạn cơ hội khôi phục thứ gì có thể đã quên trong các tài khoản đó trước khi chúng bị đóng vĩnh viễn. Sau 90 ngày, AWS tự động đóng các tài khoản đó.

> **Destroy có thể tạm thời thất bại nếu bạn đã tạo một AWS Organization mới**
>
> Nếu bạn đặt `create_organization` là `true` trong module `child-accounts`, thao tác `destroy` ban đầu sẽ thất bại, vì bạn không thể tắt AWS Organizations cho tới khi mọi child account trong Organization đã đóng. Dù báo lỗi, các tài khoản vẫn được đánh dấu suspended, và sau 90 ngày, bạn sẽ chạy `destroy` thành công (hoặc bạn có thể bỏ qua, vì AWS Organizations không tính phí, nên để bật cũng được).

## Chia nhỏ codebase

Giờ bạn đã thấy cách chia deployment thành nhiều environment, hãy nói về cách chia nhỏ codebase. Trong mục này, bạn sẽ tìm hiểu vì sao có thể muốn chia codebase và cách làm. Sau đó bạn sẽ khám phá một số thách thức đi kèm. Cuối cùng, bạn sẽ làm một ví dụ deploy vài microservice trong Kubernetes.

### Vì sao chia nhỏ codebase

Sau đây là những lý do phổ biến nhất để chia codebase:

- Quản lý độ phức tạp
- Cô lập sản phẩm và team
- Đáp ứng các yêu cầu scaling khác nhau
- Dùng các ngôn ngữ lập trình khác nhau

Hãy đi sâu vào từng lý do, bắt đầu với quản lý độ phức tạp.

#### Quản lý độ phức tạp

> *Phát triển phần mềm không diễn ra trong một biểu đồ, một IDE hay một công cụ thiết kế; nó diễn ra trong đầu bạn.*
>
> —Venkat Subramaniam và Andy Hunt, *Practices of an Agile Developer* (Pragmatic Programmers)

Khi codebase đủ lớn, không ai hiểu hết được nó. Đơn giản là có quá nhiều phần, quá nhiều tương tác, quá nhiều khái niệm để nắm cho rõ. Nếu phải xử lý tất cả cùng lúc, tốc độ phát triển của bạn sẽ giảm và số bug sẽ tăng vọt. Xem Bảng 6-3, cho thấy số bug trong các dự án phần mềm với nhiều kích cỡ.

**Bảng 6-3. Mật độ bug trong các dự án phần mềm với nhiều kích cỡ (a)**

| **Kích cỡ dự án (số dòng code)** | **Mật độ bug (bug trên 1K dòng code)** |
|---|---|
| < 2K | 0–25 |
| 2K–6K | 0–40 |
| 16K–64K | 0.5–50 |
| 64K–512K | 2–70 |
| > 512K | 4–100 |

**(a)** *Code Complete: A Practical Handbook of Software Construction*, Steve McConnell (Microsoft Press).

Không ngạc nhiên khi dự án phần mềm lớn hơn có nhiều bug hơn, nhưng lưu ý Bảng 6-3 cho thấy dự án lớn hơn còn có *mật độ bug* cao hơn, tức số bug trên 1.000 dòng code. Để dễ hình dung, giả sử một developer thêm 100 dòng code vào một dự án nhỏ (< 2K dòng code); trung bình bạn sẽ thấy code mới không có bug mới nào, hoặc một hai cái. Nếu cùng developer đó thêm 100 dòng code vào một dự án lớn (> 512K dòng code), trung bình bạn sẽ thấy họ đã đưa vào tới *10* bug mới. Cùng developer, cùng số dòng code mới, nhưng bug nhiều gấp 5 đến 10 lần. Đó là cái giá của độ phức tạp.

Lượng phức tạp mà trí óc con người xử lý được là có hạn. Trong cuốn *Code Complete* (nguồn của Bảng 6-3), Steve McConnell định nghĩa quản lý độ phức tạp là “chủ đề kỹ thuật quan trọng nhất trong phát triển phần mềm”. Bạn có thể dùng nhiều kỹ thuật để quản lý độ phức tạp, nhưng hầu hết đều quy về một nguyên tắc cơ bản: chia để trị. Tìm cách tổ chức code để bạn tập trung vào một phần nhỏ tại một thời điểm, trong khi vẫn có thể *an toàn* bỏ qua phần còn lại. Một trong những mục tiêu chính của phần lớn abstraction phần mềm, gồm lập trình hướng đối tượng, lập trình hàm, library và microservices, là chia codebase thành các mảnh rời rạc, để bạn chỉ cần nghĩ về interface đơn giản của mảnh đó thay vì toàn bộ độ phức tạp của chi tiết hiện thực bên dưới.

#### Cô lập sản phẩm và team

Một lý do phổ biến khác để chia codebase là cho phép các team làm việc độc lập hơn. Khi công ty lớn lên, các team khác nhau sẽ bắt đầu có sở thích về các thực hành phát triển sản phẩm khác nhau, như cách thiết kế hệ thống và kiến trúc, cách test và review code, tần suất deploy, và mức chấp nhận bug cùng sự cố.

Nếu làm mọi việc trong một codebase duy nhất, gắn kết chặt, vấn đề ở một team hay sản phẩm có thể ảnh hưởng tới mọi team và sản phẩm khác, và điều đó không phải lúc nào cũng mong muốn. Ví dụ, nếu bạn mở PR, và một automated test fail ở một sản phẩm hoàn toàn không liên quan, có nên chặn bạn merge không? Nếu bạn deploy code mới gồm thay đổi cho mười sản phẩm khác nhau, và một trong số đó có bug, có nên rollback thay đổi của chín sản phẩm còn lại không? Nếu một team muốn deploy hàng chục lần mỗi ngày, nhưng team khác có sản phẩm trong ngành bị quản lý chỉ cho phép deployment mỗi quý một lần, mọi người có phải chịu nhịp deployment chậm hơn không? Những câu hỏi này không có câu trả lời dễ trong một codebase duy nhất, nhưng nếu chia codebase, mỗi team có thể dùng quy trình khác nhau đáp ứng nhu cầu cụ thể.

Lưu ý rằng các team làm việc độc lập hơn không có nghĩa là họ không bao giờ tương tác hay tích hợp công việc. Chỉ là việc tích hợp giờ giới hạn ở các interface được định nghĩa rõ (ví dụ API của một library hay web service). Điều này cho phép bạn hưởng lợi từ *output* công việc của team đó (ví dụ dữ liệu trả về từ API của họ) mà không bị ràng buộc bởi các *input* cụ thể họ cần để làm được việc đó. Thực tế, bạn làm vậy suốt mỗi khi thêm dependency vào bên thứ ba, như một thư viện mã nguồn mở hay API của vendor. Bạn hưởng lợi từ công việc của họ trong khi các thực hành coding của bạn (testing, code review, nhịp deployment) phần lớn vẫn tách biệt.

#### Đáp ứng các yêu cầu scaling khác nhau

Khi lượng người dùng tăng, bạn sẽ gặp ngày càng nhiều thách thức scaling để chịu tải, và có thể thấy một số tính năng có yêu cầu scaling khác các tính năng khác. Ví dụ, một tính năng có thể được lợi khi phân tán công việc trên rất nhiều CPU ở nhiều server, trong khi tính năng khác được lợi từ lượng bộ nhớ lớn trên một server. Nếu mọi thứ nằm trong một codebase—và quan trọng hơn, nếu mọi thứ được deploy cùng nhau—đáp ứng các yêu cầu scaling mâu thuẫn này có thể khó. Vì vậy, nhiều công ty chia codebase để các tính năng khác nhau được deploy và scale độc lập.

#### Dùng các ngôn ngữ lập trình khác nhau

Phần lớn công ty bắt đầu với một ngôn ngữ lập trình duy nhất, nhưng khi lớn lên, bạn có thể rốt cuộc dùng nhiều ngôn ngữ. Đôi khi vì các developer khác nhau trong công ty thích ngôn ngữ khác nhau; đôi khi vì bạn mua lại một công ty dùng ngôn ngữ khác; đôi khi vì các ngôn ngữ khác nhau phù hợp hơn cho một số tác vụ. Mỗi lần đưa vào một ngôn ngữ mới, bạn sẽ có một ứng dụng mới để deploy, cấu hình và cập nhật. Nói cách khác, giờ bạn có nhiều service phải quản lý, như sẽ thấy ngay sau đây.

Giờ bạn đã thấy vì sao có thể muốn chia codebase, hãy nói về cách thực hiện.

### Cách chia nhỏ codebase

Nói rộng ra, có hai cách tiếp cận để chia codebase:

- Tách thành nhiều library
- Tách thành nhiều service

Đây không phải các lựa chọn loại trừ nhau, nhiều công ty chọn làm cả hai. Hãy xem chi tiết.

#### Chia codebase thành nhiều library

Gần như mọi codebase đều được chia thành các abstraction, như function, interface, class và module (tùy ngôn ngữ lập trình bạn dùng). Tuy nhiên, nếu codebase đủ lớn, bạn có thể chọn chia tiếp thành library. Một abstraction là *library* nếu bạn không còn phụ thuộc trực tiếp vào mã nguồn của abstraction đó, mà vào một *versioned artifact* (artifact có đánh phiên bản) bạn publish cho abstraction đó. Loại artifact cụ thể tùy ngôn ngữ; ví dụ, với Java có thể là file JAR; với Ruby có thể là Ruby Gem; và với JavaScript có thể là npm module.

Hãy hình dung bạn bắt đầu với codebase có ba phần: `A`, `B` và `C`. Ban đầu, phần `A` phụ thuộc trực tiếp vào mã nguồn của `B` và `C`, như Hình 6-2.

![Hình 6-2. Phần A phụ thuộc vào mã nguồn của phần B và C](images/06-how-to-work-with-multiple-teams-and-environments/fig-02.png)

*Hình 6-2. Phần `A` phụ thuộc vào mã nguồn của phần `B` và `C`*

Bạn có thể chia codebase này bằng cách biến `B` và `C` thành các library publish artifact (ví dụ nếu là Java, artifact sẽ là *b.jar* và *c.jar*), và cập nhật `A` để phụ thuộc vào phiên bản cụ thể của các artifact này thay vì mã nguồn, như Hình 6-3.

![Hình 6-3. Phần A phụ thuộc vào các artifact do library B và C publish](images/06-how-to-work-with-multiple-teams-and-environments/fig-03.png)

*Hình 6-3. Phần `A` phụ thuộc vào các artifact do library `B` và `C` publish*

Miễn là bạn dùng artifact dependency, `A`, `B` và `C` vẫn có thể cùng sống trong một repo, hoặc bạn tách thành nhiều repo. Dùng nhiều repo thường phổ biến hơn, vì (a) bảo đảm bạn không vô tình quay lại dependency mã nguồn, (b) cho phép đánh phiên bản các repo (ví dụ bằng tag) độc lập, và (c) cho các team độc lập hơn.

Chia code thành library có vài ưu điểm. Thứ nhất, nó cho phép bạn tập trung vào một phần nhỏ của codebase (library) tại một thời điểm và an toàn bỏ qua mọi thứ khác. Thứ hai, mỗi team có thể phát triển phần bên trong library của mình bằng bất kỳ thực hành nào họ muốn (ví dụ cho testing hay code review). Thứ ba, các team làm việc độc lập hơn. Trong khi thay đổi ở dependency mã nguồn ảnh hưởng ngay tới mọi người phụ thuộc code đó, thì thay đổi ở library không ảnh hưởng ai cho tới khi (a) bạn đã publish một versioned artifact mới và (b) người dùng library của bạn chủ động, có chủ đích chọn lấy phiên bản mới đó.

> **Điểm cốt lõi 4**
>
> Chia codebase thành library cho phép developer tập trung vào các phần nhỏ hơn của codebase tại một thời điểm.

Gần như mọi dự án phần mềm đều phụ thuộc vào library—cụ thể là thư viện mã nguồn mở. Ví dụ, ứng dụng Node.js mẫu bạn đã làm xuyên suốt sách này phụ thuộc vào Express, một web framework mã nguồn mở mà bạn lấy về qua versioned artifact (một npm module). Các maintainer của Express có thể phát triển thư viện này hoàn toàn độc lập với mọi dự án phụ thuộc Express, theo coding convention, thực hành testing và nhịp release của riêng họ. Điểm mấu chốt không phải là bạn cần mở mã nguồn code của mình, mà là nếu chia codebase thành library, bạn được lợi từ việc phát triển mỗi library độc lập.

Nếu chia codebase thành library, tôi khuyến nghị các thực hành sau:

- **Semantic versioning**: *Semantic versioning* (SemVer) là tập quy tắc gán số phiên bản cho code. Mục tiêu là cho người dùng biết phiên bản mới của library có *thay đổi không tương thích ngược* (còn gọi là *breaking change*) hay không, tức thay đổi khiến code đang chạy bị fail hoặc hoạt động sai sau khi cập nhật lên phiên bản mới. Thông thường việc này xảy ra khi bạn đổi API; ví dụ, bạn bỏ thứ vốn có trong API, hoặc thêm thứ mới chưa có trong API mà giờ bắt buộc. Với SemVer, bạn dùng số phiên bản dạng `MAJOR.MINOR.PATCH`, tăng như sau:
  - Tăng phiên bản `MAJOR` khi bạn thay đổi API không tương thích.
  - Tăng phiên bản `MINOR` khi bạn thêm chức năng tương thích ngược.
  - Tăng phiên bản `PATCH` khi bạn sửa bug tương thích ngược.

  Ví dụ, nếu library hiện ở phiên bản `1.2.3`, và bạn đã thay đổi API không tương thích ngược, thì để báo cho người dùng, release tiếp theo sẽ là `2.0.0`. Ngược lại, nếu bạn sửa bug tương thích ngược, release tiếp theo sẽ là `1.2.4`. Cũng đáng nhắc rằng `1.0.0` thường được xem là release đầu tiên đưa ra cam kết tương thích, nên nếu bạn mới tạo thứ gì đó, có thể dùng `0.x.y` để cho biết bạn chưa đảm bảo tương thích ngược.
- **Cập nhật tự động**: Bạn nên thiết lập *cập nhật tự động* để giữ dependency luôn mới. Một lợi ích của dependency dạng library là thay đổi ở library đó chỉ ảnh hưởng tới bạn khi bạn chủ động, có chủ đích lấy phiên bản mới. Tuy nhiên, điểm mạnh này cũng là nhược điểm. Rất dễ quên cập nhật một library trong thời gian dài. Đây có thể là vấn đề, vì phiên bản cũ có thể có bug hay lỗ hổng bảo mật, và nếu lâu không cập nhật, việc lên phiên bản mới nhất để lấy bản sửa có thể khó, nhất là khi đã có nhiều breaking change kể từ lần cập nhật trước.

  Đây lại là một chỗ nữa mà nếu việc gì làm bạn đau, bạn cần làm nó thường xuyên hơn. Cụ thể, bạn muốn thiết lập một quy trình tự động cập nhật dependency và rollout các cập nhật đó lên production (đôi khi gọi là *software patching*). Một cách là dùng các công cụ như Dependabot, Renovate hay Patcher ([danh sách đầy đủ](https://oreil.ly/WQpz2)), tự động phát hiện dependency trong code và mở pull request để cập nhật chúng lên phiên bản mới. Như vậy, thay vì phải tự nhớ cập nhật, cập nhật tự tìm đến bạn, và bạn chỉ cần kiểm tra chúng qua bộ test (như Chương 4), nếu qua thì merge PR, và để code deploy tự động (như Chương 5).

#### Chia codebase thành nhiều service

Xét lại các phần `A`, `B` và `C` ở mục trước: dù dùng dependency mã nguồn (Hình 6-2) hay dependency library (Hình 6-3), mọi phần của codebase đều chạy trong một process và giao tiếp với nhau qua lời gọi hàm trong bộ nhớ. Một cách khác để chia codebase là chuyển từ một ứng dụng *monolithic* (nguyên khối) duy nhất sang nhiều *service*. Mỗi service là một phần code mà bạn phát triển độc lập và deploy trong một process riêng, thường trên server riêng, và mọi giao tiếp giữa các service được thực hiện bằng cách gửi message qua mạng, như Hình 6-4.

![Hình 6-4. Service A giao tiếp với service B và C qua message mạng](images/06-how-to-work-with-multiple-teams-and-environments/fig-04.png)

*Hình 6-4. Service `A` giao tiếp với service `B` và `C` qua message mạng*

Qua nhiều năm, đã có nhiều cách tiếp cận để xây service, cùng nhiều buzzword và trào lưu, khiến khó chốt định nghĩa cụ thể. Một cách là *service-oriented architecture* (SOA), thường chỉ việc xây các service tương đối lớn xử lý toàn bộ logic cho cả một mảng kinh doanh hay sản phẩm trong công ty. Cách này đôi khi còn gọi là *Web 2.0*, khi nói đến các service cung cấp giữa các công ty (ví dụ API của Twitter, Facebook, Google). Một cách mới hơn chút, ra đời khoảng cùng thời với DevOps, là *microservices*, thường chỉ các service nhỏ hơn, chi tiết hơn, xử lý một domain trong công ty (ví dụ một microservice xử lý hồ sơ người dùng, một microservice xử lý tìm kiếm, một microservice phát hiện gian lận, v.v.). Một cách nữa là *event-driven architecture*, nơi các service giao tiếp bất đồng bộ (bạn sẽ tìm hiểu thêm ở Chương 9).

Dù chọn mô hình service nào, chia code thành service thường có ba lợi thế chính:

- **Cô lập team**: Một mẫu phổ biến là mỗi service do một team khác nhau sở hữu, cho phép team đó tập trung vào một phần nhỏ của codebase—service của họ—bằng các thực hành (testing, code review, v.v.) phù hợp nhất với nhu cầu của service đó, và an toàn bỏ qua mọi thứ khác.
- **Dùng nhiều ngôn ngữ lập trình**: Vì service chạy trong process riêng, bạn có thể xây chúng bằng các ngôn ngữ khác nhau. Điều này cho phép chọn ngôn ngữ phù hợp nhất cho từng loại bài toán. Cách này cũng thuận lợi cho việc tích hợp codebase từ công ty khác (ví dụ khi mua lại) dùng ngôn ngữ khác, mà không phải viết lại toàn bộ code.
- **Scale service độc lập**: Vì service chạy trong process riêng, bạn có thể chạy chúng trên server riêng và scale độc lập. Ví dụ, bạn có thể scale một service theo *chiều ngang*, deploy nó lên nhiều server hơn khi tải CPU tăng, và một service khác theo *chiều dọc*, deploy trên một server nhiều RAM hơn.

Gần như mọi công ty lớn rốt cuộc đều chuyển sang service vì ba lợi thế này, nhưng đặc biệt vì khả năng cô lập team. Ở chừng mực nào đó, dùng service cho phép mỗi team vận hành như một công ty độc lập, điều thiết yếu để scale.

> **Điểm cốt lõi 5**
>
> Chia codebase thành service cho phép các team khác nhau sở hữu, phát triển và scale từng phần một cách độc lập.

Chuyển sang service có thể là thành phần thiết yếu giúp công ty scale, nhưng hãy cẩn thận: chia codebase, dù thành library hay service, đều đi kèm chi phí và thách thức, nên phần lớn công ty nên tránh cho tới khi lợi ích rõ ràng vượt các chi phí mô tả tiếp theo.

### Thách thức khi chia nhỏ codebase

Những năm gần đây, chia nhỏ codebase, nhất là thành microservices, trở thành mốt, tới mức “monolith” gần như thành từ xấu. Ở một quy mô nhất định, chuyển sang service là tất yếu: mọi công ty lớn đều có câu chuyện phá monolith của mình. Nhưng trước khi đạt quy mô đó, monolith là *điều tốt*. Đó là vì chia codebase đưa tới các thách thức, gồm:

- Thách thức khi quản lý nhiều codebase
- Thách thức về tích hợp
- Thách thức khi quản lý nhiều service

Hãy xem từng cái.

#### Thách thức khi quản lý nhiều codebase

Cả library lẫn service đều gồm hai phần: public API và chi tiết hiện thực bên trong. Chia codebase cho phép bạn thay đổi chi tiết bên trong nhanh hơn, vì mỗi team muốn bảo trì thế nào cũng được. Tuy nhiên, thay đổi public API trở nên chậm và khó hơn, vì giờ bạn phải lo tương thích ngược. Thay đổi không tương thích ngược trong một library hay service có thể gây đau đầu, bug và sự cố cho mọi người phụ thuộc vào nó, nên bạn phải cực kỳ cẩn thận khi đổi public API.

Ví dụ, giả sử trong phần `B` của codebase, bạn có hàm tên `foo` muốn đổi tên thành `bar`. Nếu mọi code phụ thuộc `B` nằm trong một codebase, việc này dễ:

1. Đổi tên `foo` thành `bar` trong `B`.
2. Tìm mọi chỗ tham chiếu `foo` và cập nhật thành `bar`. Nhiều IDE đổi tên tự động được. Nếu có quá nhiều chỗ cần cập nhật trong một commit, dùng branch by abstraction (đã giới thiệu ở Chương 5).
3. Xong.

Nếu `B` là library riêng, quy trình phức tạp hơn:

1. Bàn với team xem bạn có thực sự muốn thay đổi không tương thích ngược. Một số library cam kết tương thích và chỉ hiếm khi được phá; ví dụ, có library gom mọi breaking change vào các release làm mỗi quý hay mỗi năm một lần, nên bạn có thể phải chờ lâu mới đổi tên được.
2. Đổi tên `foo` thành `bar` trong `B`.
3. Tạo release mới của `B`, tăng số phiên bản `MAJOR` để báo có breaking change, và viết hướng dẫn migration.
4. Mỗi team phụ thuộc `B` giờ tự chọn lúc cập nhật lên phiên bản mới. Nếu thấy breaking change, họ có thể chờ lâu hơn mới cập nhật. Và nếu cuối cùng quyết định nâng cấp, họ phải tìm mọi chỗ dùng `foo` và đổi thành `bar`.
5. Xong.

Nếu `B` là service riêng, quy trình còn phức tạp hơn:

1. Bàn với team xem bạn có thực sự muốn thay đổi không tương thích ngược. Đây là thay đổi tốn kém trong một service, nên bạn có thể chọn không làm, hoặc phải chờ lâu mới đổi tên.
2. Thêm một phiên bản API mới và/hoặc endpoint mới có `bar`. Lưu ý lúc này bạn *không* bỏ `foo`. Nếu bỏ, bạn có thể làm hỏng các service phụ thuộc `foo`, gây bug hay sự cố.
3. Deploy phiên bản mới của service có cả endpoint `bar` và `foo`.
4. Thông báo cho mọi người dùng và cập nhật tài liệu để cho biết có endpoint `bar` mới và `foo` đã deprecated.
5. Chờ mọi team chuyển từ `foo` sang `bar` trong code và deploy phiên bản service mới. Bạn thậm chí có thể theo dõi access log của `B` xem endpoint `foo` còn được dùng không, xác định team chịu trách nhiệm, và thương lượng để họ chuyển sang `bar`. Tùy công ty và các ưu tiên cạnh tranh, việc này có thể mất hàng tuần hoặc hàng tháng. Đôi khi, nhất là nếu breaking change đặc biệt tốn kém, bạn có thể phải duy trì nhiều phiên bản API hàng năm trời, vì người dùng phiên bản cũ từ chối cập nhật.
6. Đến một lúc, nếu lượng dùng `foo` về 0, cuối cùng bạn có thể bỏ nó khỏi code và deploy phiên bản service mới. Đôi khi, nhất là với public API, bạn có thể phải giữ endpoint `foo` cũ mãi mãi.
7. Xong.

Phù. Nhiều việc thật. Nếu bạn bảo trì một library hay service đủ lâu, bạn nhanh chóng hiểu làm đúng public API quan trọng thế nào, và rất có thể sẽ tốn nhiều thời gian ám ảnh về thiết kế public API. Nhưng dù tốn bao nhiêu thời gian, bạn không bao giờ làm đúng hoàn toàn, nên hãy tính việc bảo trì public API là một chi phí của việc chia codebase.

Duy trì public API trong library và service khó vì đó là chỗ bạn phải tương tác với nhiều team khác trong công ty. Hóa ra đây chỉ là một loại thay đổi cụ thể trở nên khó hơn khi chia codebase. Vấn đề tổng quát hơn là mọi thay đổi *toàn cục*—thay đổi đòi hỏi cập nhật nhiều library hay service—đều khó hơn đáng kể.

Ví dụ, LinkedIn, giống gần như mọi công ty, bắt đầu với một ứng dụng monolithic duy nhất. Nó tên là Leo, viết bằng Java. Rốt cuộc, Leo trở thành nút thắt cho việc scale, cả về việc xử lý thêm developer lẫn thêm traffic, nên chúng tôi bắt đầu tách nó thành hàng chục library và service. Phần lớn đây là thắng lợi lớn, vì mỗi team có thể lặp nhanh trên tính năng trong library hay service của mình hơn nhiều so với khi các tính năng đó trộn chung với tính năng của mọi người trong Leo. Tuy nhiên, thỉnh thoảng chúng tôi cũng phải làm thay đổi toàn cục.

Đặc biệt đau đớn là thay đổi một library tên *util-security.jar*, chứa các tiện ích bảo mật mà gần như mọi service đều phụ thuộc. Khi phát hiện lỗ hổng trong library đó, rollout phiên bản mới tới mọi service tốn nỗ lực khổng lồ. Trước tiên, chúng tôi phải đào qua hàng chục service, nhiều cái định nghĩa ở các repo khác nhau, để tìm mọi service phụ thuộc *util-security.jar*. Tiếp đó, phải cập nhật từng service lên phiên bản mới. Đôi khi chỉ là tăng số phiên bản đơn giản. Đôi khi service đang ở phiên bản *util-security.jar* cổ lỗ, nên phải nâng cấp qua vô số breaking change. Đôi khi service phụ thuộc *util-security.jar* gián tiếp, qua một chuỗi dependency, nên phải cập nhật từng dependency trong chuỗi trước, rồi mới cập nhật được service. Mỗi cập nhật đòi mở PR, chờ code review, và thương lượng với team sở hữu service để làm deployment.

Việc lẽ ra chỉ cần một commit và một deployment trong monolith lại kéo dài lê thê nhiều tuần khi phải làm với hàng chục microservice. Ở chừng mực nào đó, đây là chủ đích: toàn bộ ý nghĩa của việc chia codebase là làm cho thay đổi ở phần khác của codebase khó ảnh hưởng tới bạn.

> **Điểm cốt lõi 6**
>
> Khi chia codebase, bạn tối ưu cho khả năng thay đổi nhanh hơn *bên trong* từng phần của codebase. Tuy nhiên, cái giá là việc thực hiện và tích hợp thay đổi *xuyên suốt* toàn bộ codebase mất nhiều thời gian hơn.

Thách thức khi chia codebase là biết đặt các *đường nối* (seam) ở đâu. Nếu đặt đúng, phần lớn thay đổi bạn làm sẽ nằm trong phần codebase do team bạn sở hữu, giúp bạn đi nhanh hơn. Nếu đặt sai, bạn sẽ thường phải thay đổi toàn cục qua nhiều phần codebase, khiến bạn đi chậm hơn.

Một chỗ tôi thấy các team hay làm sai là chia codebase quá sớm. Khi đã làm việc với một codebase nhiều năm, bạn thường có thể tìm các mẫu sau để xác định chỗ nào chia được:

- **Các file thay đổi cùng nhau**: Nếu mỗi lần thay đổi loại X bạn cập nhật nhóm file `A`, và mỗi lần thay đổi loại Y bạn cập nhật nhóm file `B`, thì `A` và `B` là ứng viên tốt để tách thành library hay service riêng.
- **Các file mà team tập trung vào**: Nếu 90% thay đổi của team X nằm trong nhóm file `A`, và 90% thay đổi của team Y nằm trong nhóm file `B`, thì `A` và `B` là ứng viên tốt để tách thành library hay service riêng.
- **Các phần có thể mở mã nguồn**: Có phần code nào bạn hình dung được thành dự án mã nguồn mở độc lập không? Hay phần nào có thể expose thành web API độc lập không? Tôi không bảo bạn phải mở mã nguồn hay mở API, chỉ dùng điều này làm phép thử. Thứ gì sẽ hợp làm dự án mã nguồn mở là ứng viên tốt để tách thành library; thứ gì hợp làm web API độc lập là ứng viên tốt để tách thành service.
- **Nút thắt hiệu năng**: Nếu bạn biết 90% thời gian phục vụ một request dành ở phần `A` của code, và nó chủ yếu bị giới hạn bởi RAM, thì đó có thể là ứng viên tốt để tách thành service và scale riêng.

Hiếm khi dự đoán chính xác được trước bất kỳ mục nào trong số này. Điều này càng đúng với nút thắt hiệu năng, vốn nổi tiếng khó đoán nếu không chạy profiler trên code thật và dữ liệu thật. Đó là lý do gần như luôn tốt hơn khi bắt đầu với monolith, phát triển nó xa nhất có thể, và chỉ khi không scale thêm được nữa, và các đường nối đã rõ, mới nên tách nó thành các mảnh nhỏ hơn.

Đây là một trong những lý do tôi lắc đầu khi thấy một startup tí hon với team kỹ thuật ba người ra mắt sản phẩm với 12 microservice. Không chỉ họ sẽ trả giá đắt về chi phí vận hành (bạn sẽ tìm hiểu thêm ngay sau đây), mà gần như chắc chắn họ đã đặt đường nối sai chỗ. Tất yếu, các team này nhận ra mỗi lần muốn thay đổi chút xíu trong sản phẩm, họ phải cập nhật bảy microservice và deploy tất cả theo đúng thứ tự. Trong khi đó, startup xây trên monolith Ruby on Rails bỏ xa họ, đưa thay đổi ra nhanh gấp mười lần.

#### Thách thức về tích hợp

Ở Chương 5, bạn đã biết mọi thứ về CI và vai trò trung tâm của nó trong việc giúp team đi nhanh hơn. Vậy đây là một sự thật thú vị: *chia codebase thành library và service là điều ngược lại với CI*. Có gì khác nhau giữa một feature branch sống lâu mà bạn chỉ merge vào `main` sau tám tháng so với một dependency library mà bạn chỉ cập nhật tám tháng một lần? Không nhiều.

Khi đã chia codebase, thực chất bạn đang làm late integration. Và đó là chủ đích: một trong những lý do chính để chia codebase là cho phép các team làm việc độc lập với nhau hơn, nghĩa là bạn sẽ tích hợp công việc ít thường xuyên hơn.

> **Điểm cốt lõi 7**
>
> Chia codebase thành nhiều phần nghĩa là bạn chọn làm late integration thay vì continuous integration giữa các phần đó, nên chỉ làm khi các phần đó thực sự độc lập.

Đây là trade-off tốt nếu các team thực sự tách rời nhau (ví dụ làm các sản phẩm hoàn toàn riêng trong công ty). Tuy nhiên, nếu các team gắn kết chặt và phải tương tác thường xuyên, chia thành các codebase riêng sẽ dẫn tới vấn đề. Hoặc các team cố làm phần lớn độc lập, và vì thiếu tích hợp cùng test đúng mức nên gặp nhiều conflict, bug và sự cố, hoặc các team cố tích hợp công việc liên tục, và vì thường xuyên cần thay đổi toàn cục qua nhiều phần codebase, họ sẽ thấy việc phát triển chậm như rùa.

Một thách thức tích hợp đặc thù của library đôi khi được gọi là *dependency hell*, khi việc dùng dependency có phiên bản dẫn tới các vấn đề như sau:

- **Quá nhiều dependency**: Nếu bạn phụ thuộc hàng chục library, mỗi library lại phụ thuộc thêm nhiều library, và mỗi cái trong số đó lại phụ thuộc thêm nữa, thì chỉ việc tải dependency đã tốn rất nhiều thời gian, dung lượng đĩa và băng thông.
- **Chuỗi dependency dài**: Đôi khi bạn có chuỗi dependency dài; ví dụ library `A` phụ thuộc `B`, `B` phụ thuộc `C`, `C` phụ thuộc `D`, v.v., cho tới library `Z`. Nếu phải sửa `Z` và muốn áp dụng vào `A`, bạn phải cập nhật `Z` rồi release phiên bản mới, rồi cập nhật `Y` và release, rồi `X`, cứ thế đi ngược lên cả chuỗi cho tới khi về tới `A`.
- **Diamond dependency (dependency hình thoi)**: Hãy hình dung `A` phụ thuộc `B` và `C`, còn `B` và `C` đều phụ thuộc `D`. Mọi thứ ổn trừ khi `B` và `C` phụ thuộc các phiên bản `D` khác nhau, không tương thích; ví dụ, `B` cần `D` phiên bản `1.0.0`, còn `C` cần `D` phiên bản `2.0.0`, như Hình 6-5. Bạn không thể có hai phiên bản xung đột cùng lúc, nên bạn bị kẹt trừ khi `B` hoặc `C` được cập nhật, mà đó có thể là library bạn không kiểm soát.

![Hình 6-5. Diamond dependency](images/06-how-to-work-with-multiple-teams-and-environments/fig-05.png)

*Hình 6-5. Diamond dependency*

Gần như mọi codebase đều thỉnh thoảng gặp các vấn đề này vì phụ thuộc thư viện mã nguồn mở, nhưng nếu bạn chia codebase của mình thành nhiều library, các vấn đề này có thể tệ hơn đáng kể.

#### Thách thức khi quản lý nhiều service

Nếu tách monolith thành service, giờ bạn có nhiều loại ứng dụng phải quản lý thay vì một. Mỗi loại ứng dụng có thể viết bằng ngôn ngữ khác nhau, và có cơ chế testing, deployment, monitoring, cấu hình riêng. Vậy đã là rất nhiều chi phí vận hành, nhưng còn thêm từ các mục sau:

- **Chi phí thứ tự deployment**: Với *n* service, bạn không chỉ có *n* thứ cần deploy và quản lý, mà còn phải xét tương tác giữa các service, vốn tăng theo n² [2]. Ví dụ, giả sử bạn có service `A` phụ thuộc service `B`. Khi phát triển tính năng mới, bạn thêm endpoint mới tên `foo` vào `B`, và cập nhật code trong `A` để gọi endpoint `foo`. Giờ xét điều xảy ra lúc deployment. Nếu bạn deploy phiên bản mới của `A` trước khi phiên bản mới của `B` ra, thì khi `A` cố dùng endpoint `foo`, nó sẽ fail, vì phiên bản cũ của `B` chưa có endpoint đó. Vậy giờ bạn phải cưỡng chế *thứ tự deployment*: `B` phải được deploy trước `A`. Nhưng dĩ nhiên, chính `B` có thể phụ thuộc chức năng mới ở service `C` và `D`, và các service đó lại phụ thuộc chức năng mới ở service khác, v.v. Vậy giờ bạn có một *deployment graph* phải duy trì để bảo đảm đúng service được deploy đúng thứ tự. Và chuyện thực sự rối nếu một trong các service có bug, bạn phải rollback service đó cùng mọi thứ phụ thuộc nó.

  Một cách giảm nhẹ vấn đề này là cấm hẳn thứ tự deployment, yêu cầu viết code sao cho các service deploy được theo bất kỳ thứ tự nào, và rollback bất cứ lúc nào. Bạn có thể làm vậy bằng feature flag, đã thấy ở Chương 5. Ví dụ, bạn bọc chức năng mới trong `A`—phần code gọi endpoint `foo` mới ở `B`—trong câu lệnh `if` mặc định tắt. Như vậy, bạn deploy `A` và `B` bất cứ lúc nào, theo thứ tự nào cũng được, vì chức năng mới chưa hiển thị cho người dùng nào. Khi chắc chắn cả phiên bản mới của `A` và `B` đã deploy, bạn bật feature toggle, và chức năng mới sẽ bắt đầu hoạt động. Nếu gặp vấn đề với chức năng mới hay phải rollback `B`, bạn tắt feature toggle lại.
- **Chi phí debug**: Nếu bạn có một ứng dụng monolithic và người dùng báo bug, bạn biết bug nằm trong ứng dụng. Nếu bạn có hàng chục service và người dùng báo bug, giờ bạn phải điều tra xem service nào có lỗi. Việc này khó hơn đáng kể vì vài lý do. Thứ nhất, mỗi team có xu hướng tự nhiên đổ lỗi ngay cho team khác, nên không ai muốn nhận bug. Thứ hai, khi các service giao tiếp qua mạng thay vì một monolith nơi mọi thứ diễn ra trong một process, bạn sẽ thấy nhiều điều kiện lỗi mới, phức tạp, khó debug (bạn sẽ tìm hiểu thêm ngay sau đây).

  Thứ ba, debug một ứng dụng đã khó, nhưng truy bug qua hàng chục service riêng biệt có thể là ác mộng. Bạn không còn xem được log của một ứng dụng mà phải xem log của hàng chục ứng dụng, mỗi cái có thể ở nơi khác và định dạng khác (bạn sẽ tìm hiểu thêm về logging, gồm cách giảm nhẹ các vấn đề này, ở Chương 10). Bạn không còn tái hiện được lỗi bằng cách chạy một ứng dụng trên máy mà phải khởi động hàng chục service cục bộ. Bạn không còn gắn được debugger vào một process và đi qua toàn bộ code từng bước mà phải dùng đủ loại công cụ tracing (chủ đề khác bạn sẽ học ở Chương 10) để xác định hàng chục service cùng xử lý một request. Một bug mất một giờ để tìm ra trong monolith có thể mất hàng tuần để truy trong kiến trúc microservices.
- **Chi phí hạ tầng**:

> *Bộ máy quan liêu đang phình ra để đáp ứng nhu cầu của bộ máy quan liêu đang phình ra.*
>
> —Oscar Wilde

  Chuyển từ monolith sang nhiều service không chỉ là deploy một loạt service. Bạn thường cũng cần deploy thêm hạ tầng để hỗ trợ các service đó—và càng nhiều service, càng cần nhiều hạ tầng hỗ trợ. Ví dụ, để giúp quản lý deployment của 12 service thay vì 1 monolith, bạn có thể phải deploy công cụ orchestration phức tạp hơn (ví dụ Kubernetes); để các service giao tiếp an toàn, bạn có thể phải deploy công cụ service mesh (ví dụ Istio); để các service giao tiếp bất đồng bộ, bạn có thể phải deploy streaming platform (ví dụ Apache Kafka); và để giúp debug cùng monitoring kiến trúc microservices, bạn có thể phải deploy công cụ distributed tracing (ví dụ Jaeger).
- **Chi phí hiệu năng**: Một lợi ích của service là giúp bạn xử lý nút thắt hiệu năng bằng cách cho scale các phần codebase độc lập. Một nhược điểm của service là ở gần như mọi mặt khác, chúng làm hiệu năng *tệ hơn* đáng kể. Đó là do chi phí networking và chi phí serialization.

  *Chi phí networking* của nhiều service phát sinh vì mọi phần codebase chạy trong process riêng, giao tiếp qua mạng thay vì lời gọi hàm (như trong monolith). Nếu xem lại Bảng 6-1, bạn thấy đọc ngẫu nhiên từ bộ nhớ chính mất khoảng 100 ns, trong khi một vòng đi về của một TCP packet trong data center mất 500.000 ns. Chỉ riêng việc chuyển một phần code sang service riêng đã làm nó chậm đi ít nhất 5.000 lần!

  *Chi phí serialization* tồn tại vì giao tiếp qua mạng không chỉ chậm hơn về thời gian một message đi và về, mà còn về mọi *serialization* bạn phải làm để gửi message qua mạng—mọi việc đóng gói, encode, decode và giải gói. Việc này gồm định dạng message (ví dụ JSON), định dạng giao thức tầng ứng dụng (ví dụ HTTP), định dạng mã hóa (ví dụ TLS) và định dạng nén (ví dụ Zippy). Để dễ hình dung, theo Bảng 6-1, nén 1 KB bằng Zippy mất khoảng 2.000 ns, nên riêng bước nén đã chậm hơn đọc ngẫu nhiên từ bộ nhớ chính ít nhất 20 lần.

  Bạn có thể giảm một phần chi phí networking và serialization bằng cách viết lại code dùng concurrency, caching, batching và de-duping, nhưng làm vậy khiến code phức tạp hơn đáng kể, và vẫn chậm hơn giữ mọi thứ trong một process.
- **Độ phức tạp của distributed system**: Tách monolith thành service biến một ứng dụng thành *distributed system* (hệ phân tán). Distributed system rất khó. Đối mặt với distributed system đem tới các thách thức mới, gồm độ phức tạp lưu trữ dữ liệu, bạn sẽ học ở Chương 9, cùng các failure mode mới và độ phức tạp I/O.

  Các *failure mode* mới phát sinh vì bạn đã chuyển từ một process giao tiếp qua lời gọi hàm với ít loại lỗi khả dĩ (ví dụ hàm có thể trả về lỗi dự kiến, hoặc ném lỗi ngoài dự kiến, hoặc cả process crash) sang nhiều process giao tiếp qua mạng, nơi giờ bạn phải xử lý nhiều loại lỗi mới. Ví dụ, một network request có thể fail vì mạng sập, hoặc vì mạng cấu hình sai và gửi request tới nhầm chỗ, hoặc vì service bạn muốn gọi đã sập, hoặc service phản hồi quá lâu, hoặc bắt đầu phản hồi rồi crash giữa chừng, hoặc gửi nhiều phản hồi, hoặc phản hồi không được serialize theo cách bạn mong đợi.

  *Độ phức tạp I/O* cũng do dùng mạng để giao tiếp. Network request là một loại input/output (I/O), và vì phần lớn loại I/O chậm hơn thao tác trong bộ nhớ nhiều bậc độ lớn (xem Bảng 6-1), bạn thường phải viết lại code để làm việc khác đồng thời trong khi chờ I/O xong. Một cách concurrency phổ biến là dùng *thread pool*: bạn chạy code trên nhiều thread đồng thời, và trong mỗi thread dùng *synchronous I/O* *block* thread đó cho tới khi I/O xong. Cách này giữ cấu trúc code gần như nguyên, nhưng thách thức là chọn đúng kích cỡ thread pool: quá nhiều thread thì CPU dành hết thời gian context switching giữa chúng (*thrashing*); quá ít thread thì bạn dành hết thời gian chờ, làm giảm throughput. Một cách concurrency phổ biến khác là dùng *asynchronous I/O* *nonblocking*, để code tiếp tục thực thi trong khi chờ I/O, và bạn được thông báo khi I/O xong (đây là cách Node.js làm). Cách này tránh được việc vật lộn với kích cỡ thread pool, nhưng đòi hỏi viết lại code để xử lý các thông báo đó qua các cơ chế như callback, promise hoặc async/await.

Giờ bạn đã thấy mọi thách thức khi chia codebase, có lẽ bạn bớt hào hứng với kiến trúc microservices hấp dẫn bạn thấy ở Google hay Netflix. Nếu vậy thì tốt. Có lẽ bạn không làm ở Google hay Netflix, nên đừng mù quáng sao chép kiến trúc của họ, vì phần lớn được thiết kế để giải quyết các vấn đề ở quy mô phi thường. Nếu bạn không có các vấn đề đó, kiến trúc ấy dễ làm bạn chậm lại hơn là giúp.

> **Điểm cốt lõi 8**
>
> Chia codebase thành library và service có chi phí đáng kể. Bạn chỉ nên làm khi lợi ích lớn hơn các chi phí đó, điều thường chỉ xảy ra ở quy mô lớn hơn.

Hãy giả sử bạn ở một công ty đủ lớn để đáng chia codebase, và xem việc chạy nhiều service trong Kubernetes trông ra sao.

### Ví dụ: Deploy microservice trong Kubernetes

Kubernetes là công cụ orchestration phổ biến để quản lý microservices, vậy hãy thử. Bạn sẽ chuyển ứng dụng Node.js mẫu đơn giản đã thấy xuyên suốt sách thành hai ứng dụng, như Hình 6-6.

![Hình 6-6. Một frontend microservice lấy dữ liệu từ backend microservice và hiển thị dữ liệu đó cho người dùng](images/06-how-to-work-with-multiple-teams-and-environments/fig-06.png)

*Hình 6-6. Một frontend microservice lấy dữ liệu từ backend microservice và hiển thị dữ liệu đó cho người dùng*

Hai ứng dụng như sau:

- **Ứng dụng backend mẫu**: Ứng dụng này đại diện cho một *backend* microservice, chịu trách nhiệm *quản lý dữ liệu*, gồm lưu và xử lý dữ liệu cho một domain trong công ty, và expose dữ liệu này qua API (ví dụ JSON qua HTTP) cho các microservice khác trong công ty (nhưng không trực tiếp cho người dùng).
- **Ứng dụng frontend mẫu**: Ứng dụng này đại diện cho một *frontend* microservice, chịu trách nhiệm *trình bày*, gồm thu thập dữ liệu từ các backend và hiển thị cho người dùng trong một dạng UI (ví dụ HTML render trên trình duyệt).

Tiếp theo, chúng ta sẽ đi qua cách tạo các service này và deploy chúng trong Kubernetes, bắt đầu với ứng dụng backend mẫu.

#### Tạo ứng dụng backend mẫu

Bước đầu tiên, copy ứng dụng Node.js mẫu lần cuối bạn thấy ở Chương 5 vào thư mục mới tên *sample-app-backend*:

```bash
$ cd fundamentals-of-devops
$ cp -r ch5/sample-app ch6/sample-app-backend
```

Vì sẽ deploy backend này vào cluster Kubernetes, bạn cũng nên copy các cấu hình Deployment và Service của Kubernetes từ Chương 3 vào *sample-app-backend*:

```bash
$ cp ch3/kubernetes/*.yml ch6/sample-app-backend/
```

Tiếp theo, cập nhật các file trong *sample-app-backend* như sau:

- **app.js**: Backend chỉ nên expose một endpoint, trả lời HTTP request bằng JSON, như Ví dụ 6-13.

**Ví dụ 6-13. Trả về JSON (**[***ch6/sample-app-backend/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-backend/app.js)**)**

```javascript
app.get('/', (req, res) => {
  res.json({text: "backend microservice"});
});
```

Thông thường, backend microservice sẽ tra dữ liệu trong một database nào đó, nhưng để ví dụ đơn giản, ứng dụng mẫu này dùng `res.json` trả về JSON tĩnh, gồm một field tên `text`.

- **package.json**: Đổi tên ứng dụng thành `sample-app-backend`, như Ví dụ 6-14.

**Ví dụ 6-14. Đổi tên ứng dụng (**[***ch6/sample-app-backend/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-backend/package.json)**)**

```json
"name": "sample-app-backend",
"description": "Backend app for 'Fundamentals of DevOps and Software Delivery'",
```

- **sample-app_deployment.yml**: Cập nhật tên ứng dụng như Ví dụ 6-15.

**Ví dụ 6-15. Đổi tên ứng dụng (**[***ch6/sample-app-backend/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-backend/sample-app-deployment.yml)**)**

```yaml
metadata:
  name: sample-app-backend-deployment  ❶
spec:
  replicas: 3
  template:
    metadata:
      labels:
        app: sample-app-backend-pods  ❷
    spec:
      containers:
        - name: sample-app-backend  ❸
          image: sample-app-backend:0.0.1  ❹
          ports:
            - containerPort: 8080
          env:
            - name: NODE_ENV
              value: production
  selector:
    matchLabels:
      app: sample-app-backend-pods  ❺
```

❶ Cập nhật tên Deployment thành `sample-app-backend-deployment`.

❷ Cập nhật label trên các Pod thành `sample-app-backend-pods`.

❸ Cập nhật tên container thành `sample-app-backend`.

❹ Cập nhật Docker image cần deploy thành `sample-app-backend` phiên bản 0.0.1, là Docker image bạn sắp build.

❺ Cập nhật để nhắm tới các Pod `sample-app-backend-pods`.

- **sample-app_service.yml**: Như Ví dụ 6-16, cập nhật tên ứng dụng và chuyển sang Service loại `ClusterIP`, là loại Service chỉ truy cập được từ bên trong cluster Kubernetes, không từ thế giới bên ngoài.

**Ví dụ 6-16. Đổi tên ứng dụng và chuyển sang** `ClusterIP` **(**[***ch6/sample-app-backend/sample-app-service.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-backend/sample-app-service.yml)**)**

```yaml
metadata:
  name: sample-app-backend-service  ❶
spec:
  type: ClusterIP  ❷
  selector:
    app: sample-app-backend-pods  ❸
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8080
```

❶ Cập nhật tên Service thành `sample-app-backend-service`.

❷ Chuyển `type` của Service từ `LoadBalancer` sang `ClusterIP`.

❸ Cập nhật để nhắm tới các Pod `sample-app-backend-pods`.

Build Docker image cho ứng dụng backend bằng lệnh `dockerize` bạn đã thêm ở Chương 4:

```bash
$ cd ch6/sample-app-backend/
$ npm run dockerize
```

Lệnh này tạo một Docker image mới tên `sample-app-backend` phiên bản 0.0.1. Hãy deploy Docker image này vào cluster Kubernetes. Dễ test nhất là Kubernetes chạy cục bộ trong Docker Desktop, giống như ở Chương 3. Bạn có thể xác thực vào cluster Kubernetes trong Docker Desktop như sau:

```bash
$ kubectl config use-context docker-desktop
```

Giờ bạn có thể dùng `kubectl apply` để deploy Deployment và Service:

```bash
$ kubectl apply -f sample-app-deployment.yml
$ kubectl apply -f sample-app-service.yml
```

Nếu chạy `kubectl get services`, bạn sẽ thấy Service của backend:

```text
$ kubectl get services
NAME                          TYPE         CLUSTER-IP       EXTERNAL-IP   PORT(S) …
sample-app-backend-service    ClusterIP    10.99.156.12     <none>        80/TCP …
```

Ghi lại tên Service backend. Bạn sẽ cần nó trong ứng dụng frontend, là trọng tâm của mục tiếp theo.

#### Tạo ứng dụng frontend mẫu

Tạo ứng dụng frontend bằng quy trình tương tự vừa dùng cho backend. Trước tiên, copy ứng dụng Node.js mẫu từ Chương 5 và các cấu hình Deployment, Service của Kubernetes từ Chương 3 vào thư mục mới tên *sample-app-frontend*:

```bash
$ cd fundamentals-of-devops
$ cp -r ch5/sample-app ch6/sample-app-frontend
$ cp ch3/kubernetes/*.yml ch6/sample-app-frontend/
```

Tiếp theo, cập nhật các file trong *sample-app-frontend* như sau:

- **app.js**: Frontend chỉ nên expose một endpoint, gửi HTTP request tới backend và render phản hồi thành HTML, như Ví dụ 6-17.

**Ví dụ 6-17. Gọi backend và render HTML (**[***ch6/sample-app-frontend/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-frontend/app.js)**)**

```javascript
const backendHost = 'http://sample-app-backend-service';  ❶

app.get('/', async (req, res) => {
  const response = await fetch(backendHost);  ❷
  const responseBody = await response.json();  ❸
  res.render('hello', {name: responseBody.text});  ❹
});
```

❶ Thứ bạn thấy ở đây là ví dụ về service discovery trong Kubernetes. Mỗi khi bạn tạo một Service trong Kubernetes tên `foo`, Kubernetes tạo một bản ghi DNS cho Service đó, nên request tới `http://foo` được tự động định tuyến tới Service đó. Code này đặt hostname của backend là tên Service bạn đã tạo ở mục trước. Bạn sẽ tìm hiểu thêm về service discovery và DNS ở Chương 7.

❷ Dùng hàm `fetch` để gửi HTTP request tới backend microservice, dùng hostname ở ❶.

❸ Đọc body phản hồi từ backend và parse thành JSON.

❹ Render template EJS `hello`, truyền cho nó `text` từ JSON của backend.

- **views/hello.ejs**: Cập nhật template EJS `hello` bằng HTML như Ví dụ 6-18.

**Ví dụ 6-18. Thêm HTML markup (**[***ch6/sample-app-frontend/views/hello.ejs***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-frontend/views/hello.ejs)**)**

```text
<p>Hello from <b><%= name %></b>!</p>
```

- **package.json**: Đổi tên ứng dụng thành `sample-app-frontend`, như Ví dụ 6-19.

**Ví dụ 6-19. Đổi tên ứng dụng (**[***ch6/sample-app-frontend/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-frontend/package.json)**)**

```json
"name": "sample-app-frontend",
"description": "Frontend app for 'Fundamentals of DevOps and Software Delivery'",
```

- **sample-app_deployment.yml**: Cập nhật tên ứng dụng như Ví dụ 6-20.

**Ví dụ 6-20. Đổi tên ứng dụng (**[***ch6/sample-app-frontend/sample-app-deployment.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-frontend/sample-app-deployment.yml)**)**

```yaml
metadata:
  name: sample-app-frontend-deployment  ❶
spec:
  replicas: 2  ❷
  template:
    metadata:
      labels:
        app: sample-app-frontend-pods  ❸
    spec:
      containers:
        - name: sample-app-frontend  ❹
          image: sample-app-frontend:0.0.1  ❺
          ports:
            - containerPort: 8080
          env:
            - name: NODE_ENV
              value: production
  selector:
    matchLabels:
      app: sample-app-frontend-pods  ❻
```

❶ Cập nhật tên Deployment thành `sample-app-frontend-deployment`.

❷ Cập nhật số replica thành hai. Đây là ví dụ về việc scale hai Service độc lập (`sample-app-backend` có ba replica).

❸ Cập nhật label trên các Pod thành `sample-app-frontend-pods`.

❹ Cập nhật tên container thành `sample-app-frontend`.

❺ Cập nhật Docker image cần deploy thành `sample-app-frontend` phiên bản 0.0.1, là Docker image bạn sắp build.

❻ Cập nhật để nhắm tới các Pod `sample-app-frontend-pods`.

- **sample-app_service.yml**: Cập nhật tên ứng dụng như Ví dụ 6-21.

**Ví dụ 6-21. Đổi tên ứng dụng (**[***ch6/sample-app-frontend/sample-app-service.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch6/sample-app-frontend/sample-app-service.yml)**)**

```yaml
metadata:
  name: sample-app-frontend-loadbalancer  ❶
spec:
  type: LoadBalancer  ❷
  selector:
    app: sample-app-frontend-pods  ❸
```

❶ Cập nhật tên Service thành `sample-app-frontend-service`.

❷ Giữ `type` của Service là `LoadBalancer` để bạn truy cập Service này từ thế giới bên ngoài, điều thường bạn muốn với frontend.

❸ Cập nhật để nhắm tới các Pod `sample-app-frontend-pods`.

Build Docker image cho ứng dụng frontend bằng lệnh `dockerize`:

```bash
$ cd ch6/sample-app-frontend
$ npm run dockerize
```

Lệnh này tạo một Docker image mới tên `sample-app-frontend` phiên bản 0.0.1. Để deploy Docker image này vào cluster Kubernetes, dùng `kubectl apply`:

```bash
$ kubectl apply -f sample-app-deployment.yml
$ kubectl apply -f sample-app-service.yml
```

Nếu chạy `kubectl get services`, giờ bạn sẽ thấy Service của cả backend và frontend:

```text
$ kubectl get services
NAME                               TYPE           EXTERNAL-IP   PORT(S)
kubernetes                         ClusterIP      <none>        443/TCP
sample-app-backend-service         ClusterIP      <none>        80/TCP
sample-app-frontend-loadbalancer   LoadBalancer   localhost     80:32081/TCP …
```

Lưu ý `EXTERNAL-IP` của frontend được đặt là `localhost` và nó đang lắng nghe ở port 80, nên bạn có thể test bằng cách vào *http://localhost*. Nếu mở URL này trên trình duyệt, bạn sẽ thấy HTML được render, như Hình 6-7.

![Hình 6-7. Phản hồi HTML từ frontend](images/06-how-to-work-with-multiple-teams-and-environments/fig-07.png)

*Hình 6-7. Phản hồi HTML từ frontend*

Chúc mừng, giờ bạn đang chạy hai microservice trong Kubernetes giao tiếp với nhau! Mỗi service có thể do một team riêng sở hữu, phát triển, deploy và scale hoàn toàn độc lập.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Frontend và backend đều lắng nghe ở port 8080. Việc này ổn khi chạy ứng dụng trong Docker container, nhưng nếu muốn test ứng dụng không qua Docker, các port sẽ đụng nhau. Cập nhật một trong hai ứng dụng để lắng nghe ở port khác.
> - Sau tất cả các cập nhật này, automated test trong *app.test.js* của frontend và backend đã hỏng. Hãy sửa chúng.
> - Nếu request của frontend tới backend thất bại, frontend bị crash. Cập nhật để nó xử lý lỗi êm hơn.

Khi test xong, bạn có thể muốn chạy `kubectl delete` trên từng Deployment và Service để undeploy chúng khỏi cluster Kubernetes. Bạn cũng nên commit các thay đổi vào Git, vì bạn sẽ tiếp tục lặp trên code này ở các chương sau.

## Kết luận

Giờ bạn đã thấy cách giải quyết một số vấn đề về quy mô ảnh hưởng tới công ty khi nó lớn lên, gồm chia deployment thành nhiều environment, và chia codebase thành nhiều library và service. Các cách tiếp cận này có lợi ích và chi phí, như bạn đã học qua tám điểm cốt lõi của chương:

- Chia deployment thành nhiều environment cho phép bạn cô lập việc test khỏi production và cô lập các team với nhau.
- Chia deployment thành nhiều region cho phép bạn giảm latency, tăng resiliency và tuân thủ luật, quy định địa phương, nhưng bạn có thể phải làm lại toàn bộ kiến trúc.
- Thay đổi cấu hình cũng có khả năng gây sự cố như thay đổi code.
- Chia codebase thành library cho phép developer tập trung vào các phần nhỏ hơn của codebase tại một thời điểm.
- Chia codebase thành service cho phép các team khác nhau sở hữu, phát triển và scale từng phần một cách độc lập.
- Khi chia codebase, bạn tối ưu cho khả năng thay đổi nhanh hơn *bên trong* từng phần của codebase. Tuy nhiên, cái giá là việc thực hiện và tích hợp thay đổi *xuyên suốt* toàn bộ codebase mất nhiều thời gian hơn.
- Chia codebase thành nhiều phần nghĩa là bạn chọn làm late integration thay vì continuous integration giữa các phần đó, nên chỉ làm khi các phần đó thực sự độc lập.
- Chia codebase thành library và service có chi phí đáng kể. Bạn chỉ nên làm khi lợi ích lớn hơn các chi phí đó, điều thường chỉ xảy ra ở quy mô lớn hơn.

Một chủ đề cứ xuất hiện đi xuất hiện lại khi bạn xem xét nhiều environment và nhiều service là vai trò then chốt của networking, cả trong cách các service giao tiếp lẫn cách bạn định nghĩa environment. Networking cũng đóng vai trò then chốt trong bảo mật. Cho tới giờ, gần như mọi thứ bạn deploy xuyên suốt sách này—mọi EC2 instance, cluster EKS, v.v.—đều truy cập được trực tiếp qua internet công cộng. Điều này tiện cho việc học và test, nhưng bất kỳ sơ suất bảo mật nhỏ nào (ví dụ vô tình để hở một port firewall hay chạy phần mềm lỗi thời có lỗ hổng) đều có thể bị kẻ xấu khai thác ngay lập tức.

Ở Chương 7, bạn sẽ học cách thiết lập mạng để có thêm các lớp bảo vệ, để bạn không bao giờ chỉ cách thảm họa một sai lầm. Bạn cũng sẽ học cách dùng networking để định nghĩa environment, làm service discovery, kết nối tới server để debug, và nhiều nữa.
