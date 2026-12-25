# Chương 1. Giới thiệu về cloud native

Chương này gồm các nội dung

- Cloud và mô hình cloud computing là gì
- Định nghĩa về cloud native
- Đặc điểm của ứng dụng cloud native
- Văn hóa và thực hành hỗ trợ cloud native
- Khi nào và vì sao bạn có thể cân nhắc cách tiếp cận cloud native
- Topology và kiến trúc cho ứng dụng cloud native

Ứng dụng cloud native là những hệ thống phân tán ở mức độ cao, sống trên cloud và có khả năng chống chịu trước thay đổi. Hệ thống được tạo thành từ nhiều service giao tiếp với nhau qua mạng và được triển khai trong một môi trường động, nơi mọi thứ liên tục thay đổi.

Trước khi đi sâu vào công nghệ, điều cơ bản là phải định nghĩa cloud native là gì. Giống như các từ thời thượng khác trong ngành (chẳng hạn *agile*, *DevOps* hay *microservices*), *cloud native* đôi khi bị hiểu sai và có thể gây nhầm lẫn, vì nó mang những ý nghĩa khác nhau với những người khác nhau.

Trong chương này, tôi sẽ cung cấp cho bạn các công cụ khái niệm cần thiết cho phần còn lại của cuốn sách. Tôi sẽ bắt đầu bằng việc định nghĩa cloud native nghĩa là gì và một ứng dụng cần gì để được xem là cloud native. Tôi sẽ giải thích các thuộc tính của ứng dụng cloud native, xem xét đặc điểm của mô hình cloud computing, và bàn về việc khi nào và vì sao bạn có thể muốn chuyển lên cloud. Tôi cũng sẽ trình bày một số khái niệm cơ bản về topology và kiến trúc cloud native. Hình 1.1 cho cái nhìn tổng quan về các thành phần khác nhau mà tôi sẽ đề cập trong chương này khi định nghĩa và mô tả các hệ thống cloud native. Cuối chương, bạn sẽ sẵn sàng bắt đầu hành trình xây dựng ứng dụng cloud native bằng Spring và deploy chúng lên Kubernetes.

![Hình 1.1. Cloud native là một cách tiếp cận phát triển ứng dụng nhằm tận dụng các công nghệ cloud.](images/01-introduction-to-cloud-native/fig-01.png)

*Hình 1.1. Cloud native là một cách tiếp cận phát triển ứng dụng nhằm tận dụng các công nghệ cloud.*

### 1.1 Cloud native là gì?

Ngày 25 tháng 5 năm 2010, Paul Fremantle, một chuyên gia kỳ cựu của ngành cloud, đã đăng trên blog của mình một bài viết có tựa đề “Cloud Native”. Ông là một trong những người đầu tiên dùng[1] thuật ngữ *cloud native*. Vào thời điểm mà các khái niệm và công nghệ như microservices, Docker, DevOps, Kubernetes và Spring Boot chưa tồn tại, Fremantle đã cùng nhóm của mình tại WSO2 thảo luận về việc cần gì để “ứng dụng và middleware hoạt động tốt trong môi trường cloud”, tức là để trở thành *cloud native*.

Khái niệm then chốt mà Fremantle giải thích là ứng dụng cloud native phải được thiết kế riêng cho cloud và có những thuộc tính giúp tận dụng môi trường cloud cùng mô hình cloud computing. Bạn có thể chuyển một ứng dụng truyền thống (được thiết kế để chạy *dưới mặt đất*) lên cloud, cách làm thường được gọi là “lift and shift”, nhưng điều đó không biến ứng dụng thành *native* với cloud. Hãy xem điều gì mới làm được việc đó.

#### 1.1.1 Ba chữ P của Cloud Native

Ứng dụng được thiết kế riêng cho cloud nghĩa là gì? Cloud Native Computing Foundation (CNCF) trả lời câu hỏi đó trong định nghĩa cloud native của họ:[2]

*Các công nghệ cloud native trao cho tổ chức khả năng xây dựng và vận hành những ứng dụng có thể scale trong các môi trường hiện đại, động như public cloud, private cloud và hybrid cloud. Container, service mesh, microservices, immutable infrastructure và API khai báo (declarative API) là những ví dụ tiêu biểu cho cách tiếp cận này.*

*Những kỹ thuật này tạo nên các hệ thống loosely coupled, có khả năng chống chịu, quản trị được và quan sát được. Khi kết hợp với tự động hóa mạnh mẽ, chúng cho phép kỹ sư thực hiện các thay đổi có tác động lớn một cách thường xuyên và dự đoán được, với lượng công việc thủ công lặp lại (toil) tối thiểu.*

Từ định nghĩa này, tôi rút ra ba điểm mà tôi gọi là *Ba chữ P của Cloud Native*:

- *Platforms* (nền tảng): Ứng dụng cloud native chạy trên các platform dựa trên môi trường phân tán, động: các cloud (public, private hoặc hybrid).
- *Properties* (thuộc tính): Ứng dụng cloud native được thiết kế để có khả năng scale, loosely coupled, chống chịu lỗi, quản trị được và quan sát được.
- *Practices* (thực hành): Các thực hành xoay quanh ứng dụng cloud native (tự động hóa, continuous delivery và DevOps) bao gồm tự động hóa mạnh mẽ kết hợp với những thay đổi thường xuyên và dự đoán được.

> **Cloud Native Computing Foundation là gì?**
>
> Cloud Native Computing Foundation (CNCF) là một phần của Linux Foundation, và tổ chức này “xây dựng các hệ sinh thái bền vững và nuôi dưỡng cộng đồng để hỗ trợ sự phát triển và lành mạnh của phần mềm mã nguồn mở cloud native”. CNCF là nơi quản lý nhiều công nghệ và dự án cloud native nhằm giúp ứng dụng portable trên các cloud mà không bị vendor lock-in. Nếu bạn muốn khám phá rất nhiều dự án giải quyết mọi khía cạnh của cloud native, tôi khuyên bạn xem CNCF Cloud Native Interactive Landscape.**a**
>
> **a** Cloud Native Computing Foundation, “CNCF Cloud Native Interactive Landscape,” https://landscape.cncf.io/.

Trong các mục tiếp theo, tôi sẽ xem xét kỹ hơn những khái niệm này. Tuy nhiên, trước hết tôi muốn bạn lưu ý rằng định nghĩa cloud native không gắn với bất kỳ chi tiết triển khai hay công nghệ cụ thể nào. CNCF có nhắc đến một số thứ trong định nghĩa của mình, như container và microservices, nhưng đó chỉ là ví dụ. Một trong những hiểu lầm phổ biến khi bắt đầu chuyển lên cloud là bạn phải áp dụng kiến trúc microservices, build container và deploy chúng lên Kubernetes. Điều đó không đúng. Bài viết của Fremantle năm 2010 là bằng chứng. Ông không nhắc đến thứ nào trong số đó vì chúng chưa tồn tại. Vậy mà những ứng dụng ông mô tả không chỉ vẫn được xem là cloud native, mà còn đáp ứng định nghĩa do CNCF đưa ra tám năm sau đó.

### 1.2 Cloud và mô hình cloud computing

Trước khi tập trung vào nhân vật chính là ứng dụng cloud native, tôi muốn dựng bối cảnh bằng cách mô tả nơi ứng dụng cloud native chạy: *cloud* (hình 1.2). Trong mục này, tôi sẽ định nghĩa cloud và các đặc điểm chính của nó. Suy cho cùng, nếu ứng dụng cloud native được thiết kế để hoạt động tốt trong môi trường cloud, chúng ta nên biết đó là loại môi trường gì.

![Hình 1.2. Cloud là một hạ tầng IT được đặc trưng bởi các mô hình computing khác nhau và được nhà cung cấp đưa ra dưới dạng dịch vụ, tùy theo mức độ kiểm soát mà người tiêu dùng cần.](images/01-introduction-to-cloud-native/fig-02.png)

*Hình 1.2. Cloud là một hạ tầng IT được đặc trưng bởi các mô hình computing khác nhau và được nhà cung cấp đưa ra dưới dạng dịch vụ, tùy theo mức độ kiểm soát mà người tiêu dùng cần.*

Cloud là một hạ tầng IT hỗ trợ việc cung cấp tài nguyên tính toán cho người tiêu dùng theo mô hình cloud computing. National Institute of Standards and Technology (NIST) định nghĩa cloud computing như sau:[3]

*Cloud computing là một mô hình cho phép truy cập qua mạng, ở khắp nơi, thuận tiện và theo nhu cầu, tới một pool dùng chung gồm các tài nguyên tính toán có thể cấu hình (ví dụ: mạng, máy chủ, lưu trữ, ứng dụng và dịch vụ), những tài nguyên có thể được*

![Hình minh họa đi kèm định nghĩa cloud computing](images/01-introduction-to-cloud-native/fig-03.jpg)

*cấp phát và giải phóng nhanh chóng với nỗ lực quản lý hay tương tác với nhà cung cấp dịch vụ ở mức tối thiểu.*

Cũng như bạn lấy điện từ nhà cung cấp thay vì tự phát điện, với cloud bạn có thể nhận tài nguyên tính toán (như máy chủ, lưu trữ và mạng) như một loại hàng hóa phổ thông.

Cloud provider quản lý hạ tầng cloud bên dưới, nên người tiêu dùng không cần lo về các tài nguyên vật lý như máy móc hay mạng. Các công ty chuyển lên cloud có thể lấy mọi tài nguyên tính toán họ cần qua mạng (thường là internet) thông qua một tập API, cho phép họ cấp phát và scale tài nguyên khi cần theo phương thức on-demand, tự phục vụ.

Elasticity (tính co giãn) là một trong những đặc điểm chính của mô hình này: tài nguyên tính toán có thể được cấp phát và giải phóng một cách động, tùy theo nhu cầu.

*Elasticity là mức độ mà một hệ thống có thể thích ứng với thay đổi của workload bằng cách tự động cấp phát và thu hồi tài nguyên, sao cho tại mỗi thời điểm, tài nguyên sẵn có khớp với nhu cầu hiện tại sát nhất có thể.*[4]

Hạ tầng IT truyền thống không thể cung cấp elasticity. Các công ty phải tính toán năng lực tính toán tối đa cần thiết và dựng một hạ tầng đáp ứng được mức đó, dù phần lớn năng lực ấy chỉ thỉnh thoảng mới dùng đến. Với mô hình cloud computing, việc sử dụng tài nguyên tính toán được theo dõi, và người tiêu dùng chỉ trả tiền cho những gì họ thực sự dùng.

Không có yêu cầu chặt chẽ nào về việc hạ tầng cloud phải đặt ở đâu hay ai quản lý nó. Có một số deployment model để cung cấp dịch vụ cloud. Các mô hình chính là private cloud, public cloud và hybrid cloud.

- *Private cloud*: Hạ tầng cloud được cấp phát cho một tổ chức duy nhất sử dụng. Nó có thể do chính tổ chức đó hoặc một bên thứ ba quản lý, và có thể được đặt on premises hoặc ở bên ngoài. Private cloud thường là lựa chọn ưu tiên của các tổ chức xử lý dữ liệu nhạy cảm hoặc hệ thống cực kỳ quan trọng. Đây cũng là lựa chọn phổ biến khi cần kiểm soát hoàn toàn việc hạ tầng tuân thủ các luật và yêu cầu cụ thể như General Data Protection Regulation (GDPR) hay California Consumer Privacy Act (CCPA). Ví dụ, ngân hàng và đơn vị cung cấp dịch vụ y tế thường tự dựng hạ tầng cloud riêng.
- *Public cloud*: Hạ tầng cloud được cấp phát cho công chúng sử dụng. Nó thường thuộc sở hữu và do một tổ chức quản lý, gọi là *cloud provider*, và đặt tại cơ sở của nhà cung cấp đó. Ví dụ về các public cloud provider là Amazon Web Services (AWS), Microsoft Azure, Google Cloud, Alibaba Cloud và DigitalOcean.
- *Hybrid cloud*: Sự kết hợp của hai hay nhiều hạ tầng cloud riêng biệt thuộc các loại trên, được liên kết với nhau và cung cấp dịch vụ như thể chúng là một môi trường duy nhất.

Hình 1.3 mô tả năm mô hình dịch vụ cloud computing hàng đầu, những gì platform cung cấp trong mỗi mô hình và những abstraction nào được cung cấp cho người tiêu dùng. Ví dụ, với mô hình Infrastructure as a Service (IaaS), platform cung cấp và quản lý tài nguyên tính toán, lưu trữ và mạng, còn người tiêu dùng cấp phát và quản lý virtual machine. Việc chọn mô hình dịch vụ nào nên dựa trên mức độ kiểm soát mà người tiêu dùng cần đối với hạ tầng và loại tài nguyên tính toán họ cần quản lý.

![Hình 1.3. Các mô hình dịch vụ cloud computing khác nhau ở mức abstraction chúng cung cấp và ai chịu trách nhiệm quản lý tầng nào (platform hay người tiêu dùng).](images/01-introduction-to-cloud-native/fig-04.png)

*Hình 1.3. Các mô hình dịch vụ cloud computing khác nhau ở mức abstraction chúng cung cấp và ai chịu trách nhiệm quản lý tầng nào (platform hay người tiêu dùng).*

#### 1.2.1 Infrastructure as a Service (IaaS)

Trong mô hình *Infrastructure as a Service* (IaaS), người tiêu dùng có thể trực tiếp kiểm soát và cấp phát các tài nguyên như máy chủ, lưu trữ và mạng. Ví dụ, họ có thể cấp phát virtual machine và cài phần mềm như hệ điều hành và thư viện. Dù mô hình này đã được dùng từ lâu, phải đến năm 2006 Amazon mới khiến nó trở nên phổ biến và dễ tiếp cận rộng rãi với Amazon Web Services (AWS). Ví dụ về các dịch vụ IaaS là AWS Elastic Compute Cloud (EC2), Azure Virtual Machines, Google Compute Engine, Alibaba Virtual Machines và DigitalOcean Droplets.

#### 1.2.2 Container as a Service (CaaS)

Khi dùng mô hình *Container as a Service* (CaaS), người tiêu dùng không thể kiểm soát các tài nguyên virtualization nguyên thủy. Thay vào đó, họ cấp phát và quản lý container. Cloud provider lo việc cấp phát các tài nguyên bên dưới đáp ứng nhu cầu của những container đó, chẳng hạn khởi động virtual machine mới và cấu hình mạng để chúng truy cập được qua internet. Docker Swarm, Apache Mesos và Kubernetes là ví dụ về các công cụ dùng để xây dựng container platform. Tất cả cloud provider lớn đều cung cấp dịch vụ Kubernetes được quản lý (managed), công nghệ đã trở thành chuẩn trên thực tế cho các dịch vụ CaaS: Amazon Elastic Kubernetes Service (EKS), Azure Kubernetes Service (AKS), Google Kubernetes Engine (GKE), Alibaba Container Service for Kubernetes (ACK) và DigitalOcean Kubernetes.

#### 1.2.3 Platform as a Service (PaaS)

Trong mô hình *Platform as a Service* (PaaS), platform cung cấp hạ tầng, công cụ và API mà lập trình viên có thể dùng để build và deploy ứng dụng. Ví dụ, là lập trình viên, bạn có thể build một ứng dụng Java, đóng gói nó thành file Java Archive (JAR), rồi deploy lên một platform hoạt động theo mô hình PaaS. Platform cung cấp Java runtime và các middleware cần thiết khác, và cũng có thể cung cấp thêm các dịch vụ như database hay hệ thống messaging. Ví dụ về các dịch vụ PaaS là Cloud Foundry, Heroku, AWS Elastic Beanstalk, Azure App Service, Google App Engine, Alibaba Web App Service và DigitalOcean App Platform. Trong vài năm qua, các vendor đang hội tụ về Kubernetes để xây dựng trải nghiệm PaaS mới cho lập trình viên và người vận hành. Ví dụ về thế hệ dịch vụ mới này là VMware Tanzu Application Platform và RedHat OpenShift.

#### 1.2.4 Function as a Service (FaaS)

Mô hình *Function as a Service* (FaaS) dựa trên serverless computing để người tiêu dùng tập trung triển khai business logic cho ứng dụng (thường dưới dạng function), còn platform lo việc cung cấp máy chủ và phần hạ tầng còn lại. Ứng dụng serverless được kích hoạt bởi event, chẳng hạn HTTP request hoặc message. Ví dụ, bạn có thể viết một function phân tích một tập dữ liệu mỗi khi nó xuất hiện trong message queue và tính kết quả theo một số thuật toán. Ví dụ về các dịch vụ FaaS thương mại là Amazon AWS Lambda, Microsoft Azure Functions, Google Cloud Functions và Alibaba Functions Compute. Ví dụ về các giải pháp FaaS mã nguồn mở là Knative và Apache OpenWhisk.

#### 1.2.5 Software as a Service (SaaS)

Dịch vụ có mức abstraction cao nhất là *Software as a Service* (SaaS). Trong mô hình này, người tiêu dùng truy cập ứng dụng với tư cách người dùng, còn cloud provider quản lý toàn bộ stack phần mềm và hạ tầng. Nhiều công ty xây dựng ứng dụng của mình, dùng mô hình CaaS hoặc PaaS để chạy chúng, rồi bán quyền sử dụng cho khách hàng cuối dưới dạng SaaS. Người dùng ứng dụng SaaS thường truy cập qua các thin client như trình duyệt web hoặc thiết bị di động. Ví dụ về các ứng dụng cung cấp dưới dạng SaaS là Proton Mail, GitHub, Plausible Analytics và Microsoft Office 365.

> **Platform và PaaS**
>
> *Platform* là một thuật ngữ có thể gây nhầm lẫn trong các cuộc thảo luận về cloud native, nên hãy làm rõ. Nói chung, platform là môi trường vận hành mà bạn dùng để chạy và quản lý ứng dụng. Google Kubernetes Engine (GKE) là một platform cung cấp dịch vụ cloud theo mô hình CaaS. Microsoft Azure Functions là một platform cung cấp dịch vụ cloud theo mô hình FaaS. Ở tầng thấp hơn, nếu bạn deploy ứng dụng trực tiếp lên một máy Ubuntu, đó sẽ là platform của bạn. Trong phần còn lại của sách, mỗi khi tôi dùng thuật ngữ *platform*, tôi muốn nói đến khái niệm rộng vừa giải thích, trừ khi có ghi chú khác.

### 1.3 Thuộc tính của ứng dụng cloud native

Bối cảnh đã sẵn sàng: bạn đang ở trên cloud. Bạn nên thiết kế ứng dụng thế nào để tận dụng các đặc điểm của nó?

CNCF xác định năm thuộc tính chính mà ứng dụng cloud native nên có: scalability, loose coupling, resilience, observability và manageability. Cloud native là một phương pháp luận để build và chạy những ứng dụng thể hiện các thuộc tính đó. Cornelia Davis đúc kết điều này bằng phát biểu rằng “phần mềm cloud native được định nghĩa bởi cách bạn tính toán, không phải bởi nơi bạn tính toán”. Nói cách khác, cloud là về [5] *ở đâu*, còn cloud native là về *như thế nào*.

Tôi đã trình bày phần *ở đâu*: cloud. Giờ hãy đi tiếp và khám phá phần *như thế nào*. Để tra cứu nhanh, hình 1.4 liệt kê các thuộc tính kèm mô tả ngắn.

![Hình 1.4. Các thuộc tính chính của ứng dụng cloud native](images/01-introduction-to-cloud-native/fig-05.png)

*Hình 1.4. Các thuộc tính chính của ứng dụng cloud native*

#### 1.3.1 Scalability

Ứng dụng cloud native được thiết kế để *scale*, nghĩa là chúng có thể đáp ứng workload tăng lên nếu được cấp thêm tài nguyên. Tùy bản chất của tài nguyên bổ sung đó, ta phân biệt giữa vertical scalability và horizontal scalability:

- *Vertical scalability*: Scale theo chiều dọc, hay scale up/down, nghĩa là thêm hoặc bớt tài nguyên phần cứng của node tính toán, chẳng hạn CPU hay bộ nhớ. Cách này có giới hạn, vì không thể cứ tiếp tục thêm phần cứng mãi. Mặt khác, ứng dụng không cần được thiết kế riêng để có thể scale up hay down.
- *Horizontal scalability*: Scale theo chiều ngang, hay scale out/in, nghĩa là thêm hoặc bớt node tính toán hoặc container trong hệ thống. Cách này không bị giới hạn như vertical scalability, nhưng đòi hỏi ứng dụng phải có khả năng scale.

Các hệ thống truyền thống thường chọn vertical scalability khi workload tăng. Thêm CPU và bộ nhớ là cách phổ biến để ứng dụng phục vụ được nhiều người dùng hơn mà không phải thiết kế lại cho scalability. Đây vẫn là lựa chọn tốt trong những tình huống cụ thể, nhưng với cloud chúng ta cần một thứ khác.

Trên cloud, nơi mọi thứ đều động và liên tục thay đổi, horizontal scalability được ưa chuộng hơn. Nhờ các mức abstraction mà những mô hình cloud computing cung cấp, việc khởi chạy instance mới của ứng dụng rất dễ dàng, thay vì tăng sức mạnh tính toán của các máy đang chạy. Vì cloud có tính elastic, ta có thể scale out và scale in các instance ứng dụng một cách nhanh chóng và linh động. Tôi đã bàn về elasticity như một trong những đặc điểm chính của cloud: tài nguyên tính toán có thể được cấp phát và giải phóng một cách chủ động, tùy theo nhu cầu. Scalability là điều kiện tiên quyết của elasticity.

Hình 1.5 cho thấy sự khác nhau giữa vertical và horizontal scalability. Ở trường hợp đầu, ta scale bằng cách thêm tài nguyên cho virtual machine hiện có. Ở trường hợp sau, ta thêm một virtual machine khác để giúp máy hiện có xử lý phần workload tăng thêm.

![Hình 1.5. Khi cần đáp ứng workload tăng lên, mô hình vertical scalability sẽ thêm tài nguyên phần cứng vào node tính toán, còn mô hình horizontal scalability sẽ thêm node tính toán.](images/01-introduction-to-cloud-native/fig-06.png)

*Hình 1.5. Khi cần đáp ứng workload tăng lên, mô hình vertical scalability sẽ thêm tài nguyên phần cứng vào node tính toán, còn mô hình horizontal scalability sẽ thêm node tính toán.*

Như bạn sẽ thấy khi chúng ta bàn về Kubernetes, platform (dù là CaaS, PaaS hay thứ gì khác) sẽ lo việc scale out và scale in ứng dụng một cách động. Là lập trình viên, trách nhiệm của chúng ta là thiết kế ứng dụng có thể scale được. Trở ngại lớn của scalability là application state, về bản chất là vấn đề ứng dụng stateful hay stateless. Xuyên suốt cuốn sách, tôi sẽ trình bày các kỹ thuật để xây dựng ứng dụng stateless và giúp chúng scale mà không gặp vấn đề. Trong số đó, tôi sẽ chỉ cho bạn cách đẩy application state từ Spring sang các data store như PostgreSQL và Redis.

#### 1.3.2 Loose coupling

*Loose coupling* là một thuộc tính thiết yếu của hệ thống mà các phần hiểu biết về nhau càng ít càng tốt. Mục tiêu là để mỗi phần tiến hóa độc lập, sao cho khi một phần thay đổi, các phần khác không cần thay đổi theo.

*Coupling*, cùng với khái niệm song sinh *cohesion*, đã đóng vai trò thiết yếu trong kỹ thuật phần mềm suốt hàng chục năm. Một thực hành thiết kế tốt là phân rã hệ thống thành các module (*modularization*), mỗi module phụ thuộc tối thiểu vào các phần khác (loose coupling), và đóng gói những đoạn code thay đổi cùng nhau (high cohesion). Tùy phong cách kiến trúc, một module có thể mô hình hóa một thành phần của monolith hoặc một service độc lập (ví dụ một microservice). Dù theo cách nào, ta đều nên hướng tới việc module hóa đúng đắn với loose coupling và high cohesion.

Parnas đã chỉ ra ba lợi ích của modularization:[6]

- *Managerial* (quản lý): Vì mỗi module là loosely coupled, team phụ trách nó không cần tốn nhiều thời gian phối hợp và trao đổi với các team khác.
- *Product flexibility* (độ linh hoạt của sản phẩm): Toàn bộ hệ thống sẽ linh hoạt vì mỗi module được phát triển độc lập với các module khác.
- *Comprehensibility* (khả năng hiểu): Người ta có thể hiểu và làm việc với một module mà không phải nghiên cứu cả hệ thống.

Những lợi ích trên thường được gắn với microservices, nhưng sự thật là bạn không cần microservices mới đạt được chúng. Trong vài năm gần đây, nhiều tổ chức đã quyết định chuyển từ monolith sang microservices. Một số đã thất bại vì thiếu modularization đúng đắn. Một monolith gồm các thành phần tightly coupled, thiếu cohesion, khi được migrate sẽ tạo ra một hệ thống microservice tightly coupled, thiếu cohesion, đôi khi được gọi là *distributed monolith*. Tôi không cho đây là tên hay vì nó ngụ ý rằng monolith, theo định nghĩa, được tạo thành từ các thành phần tightly coupled và thiếu cohesion. Điều đó không đúng. Phong cách kiến trúc không quan trọng: thiết kế tồi là thiết kế tồi. Thật vậy, tôi thích thuật ngữ *modular monolith* do Simon Brown đề xuất, nhằm nâng cao nhận thức rằng monolith cũng có thể thúc đẩy loose coupling và high cohesion, và cả monolith lẫn microservices đều có thể trở thành những “big ball of mud”.

Xuyên suốt cuốn sách, tôi sẽ bàn về một số kỹ thuật để bảo đảm loose coupling trong ứng dụng. Cụ thể, chúng ta sẽ áp dụng kiến trúc service-based và tập trung xây dựng các service có interface rõ ràng để giao tiếp với nhau, phụ thuộc tối thiểu vào service khác và có high cohesion.

#### 1.3.3 Resilience

Một hệ thống có tính resilient nếu nó vẫn cung cấp được dịch vụ ngay cả khi có lỗi hoặc môi trường thay đổi. Resilience là “khả năng của một mạng phần cứng–phần mềm trong việc cung cấp và duy trì mức dịch vụ chấp nhận được khi đối mặt với các lỗi và thách thức đối với hoạt động bình thường”.[7]

Khi xây dựng hệ thống cloud native, mục tiêu của chúng ta là bảo đảm ứng dụng luôn sẵn sàng, dù sự cố xảy ra ở hạ tầng hay ở phần mềm. Ứng dụng cloud native chạy trong một môi trường động nơi mọi thứ liên tục thay đổi, và lỗi có thể và chắc chắn sẽ xảy ra. Không thể ngăn được điều này. Trước đây, chúng ta thường xem thay đổi và lỗi là ngoại lệ, nhưng với các hệ thống phân tán ở mức độ cao như cloud native, thay đổi không phải ngoại lệ: chúng là quy luật.

Khi bàn về resilience, nên định nghĩa ba khái niệm thiết yếu: fault, error và failure:[8]

- *Fault*: Fault là một khiếm khuyết tạo ra trạng thái nội bộ không đúng trong phần mềm hoặc hạ tầng. Ví dụ, một lời gọi method trả về giá trị null, dù đặc tả của nó yêu cầu phải trả về giá trị khác null.
- *Error*: Error là sự sai lệch giữa hành vi mong đợi của hệ thống và hành vi thực tế. Ví dụ, do fault nói trên, một `NullPointerException` bị ném ra.
- *Failure*: Khi một fault bị kích hoạt và dẫn đến error, failure có thể xảy ra, khiến hệ thống không phản hồi và không thể hoạt động đúng đặc tả. Ví dụ, nếu `NullPointerException` không được bắt, error sẽ gây ra failure: hệ thống trả lời mọi request bằng response 500.

Fault có thể trở thành error, rồi error có thể gây ra failure, vì vậy ta nên thiết kế ứng dụng có tính *fault tolerant*. Một phần thiết yếu của resilience là bảo đảm một failure không lan dây chuyền sang các thành phần khác của hệ thống mà được cô lập trong khi đang được khắc phục. Ta cũng muốn hệ thống có khả năng *self-repairing* hay *self-healing* (tự phục hồi), và mô hình cloud có thể giúp làm được điều đó.

Xuyên suốt cuốn sách, tôi sẽ chỉ cho bạn một số kỹ thuật để chịu lỗi và ngăn hậu quả của chúng lan sang các phần khác của hệ thống, làm sự cố lan rộng. Ví dụ, chúng ta sẽ dùng các pattern như circuit breaker, retry, timeout và rate limiter.

#### 1.3.4 Observability

Observability là một thuộc tính đến từ lĩnh vực lý thuyết điều khiển. Xét một hệ thống, observability là thước đo mức độ bạn có thể suy ra trạng thái bên trong của nó từ các đầu ra bên ngoài. Trong ngữ cảnh kỹ thuật phần mềm, hệ thống là một ứng dụng đơn lẻ hoặc cả một hệ thống phân tán. Đầu ra bên ngoài có thể là dữ liệu như metric, log và trace. Hình 1.6 cho thấy observability hoạt động như thế nào.

![Hình 1.6. Observability là suy ra trạng thái bên trong của ứng dụng từ các đầu ra bên ngoài. Manageability là thay đổi trạng thái bên trong và đầu ra thông qua các đầu vào bên ngoài. Trong cả hai trường hợp, artifact của ứng dụng không bao giờ bị thay đổi. Nó là immutable.](images/01-introduction-to-cloud-native/fig-07.png)

*Hình 1.6. Observability là suy ra trạng thái bên trong của ứng dụng từ các đầu ra bên ngoài. Manageability là thay đổi trạng thái bên trong và đầu ra thông qua các đầu vào bên ngoài. Trong cả hai trường hợp, artifact của ứng dụng không bao giờ bị thay đổi. Nó là immutable.*

Nhóm Observability Engineering tại Twitter xác định bốn trụ cột của observability:[9]

- *Monitoring*: Monitoring là đo lường các khía cạnh cụ thể của ứng dụng để lấy thông tin về sức khỏe tổng thể và phát hiện sự cố. Trong sách này, bạn sẽ học về các tính năng monitoring hữu ích của Spring Boot Actuator và tích hợp Prometheus với Spring để export các metric liên quan của ứng dụng.
- *Alerting/visualization* (cảnh báo/trực quan hóa): Thu thập dữ liệu về trạng thái hệ thống chỉ có ích nếu nó được dùng để hành động. Khi phát hiện sự cố trong lúc monitoring ứng dụng, một alert cần được kích hoạt và cần có hành động để xử lý. Các dashboard chuyên dụng được dùng để trực quan hóa dữ liệu thu thập được và vẽ chúng thành các biểu đồ phù hợp, cho bức tranh rõ ràng về hành vi của hệ thống. Sách này sẽ hướng dẫn cách dùng Grafana để trực quan hóa dữ liệu thu thập từ ứng dụng cloud native.
- *Distributed systems tracing infrastructure* (hạ tầng tracing cho hệ thống phân tán): Trong hệ thống phân tán, theo dõi hành vi của từng subsystem riêng lẻ là chưa đủ. Điều thiết yếu là trace được dữ liệu chảy qua các subsystem khác nhau. Trong sách này, bạn sẽ tích hợp Spring với OpenTelemetry và dùng Grafana Tempo để thu thập và trực quan hóa trace.
- *Log aggregation/analytics* (tổng hợp và phân tích log): Ghi lại các sự kiện chính trong ứng dụng là điều cốt yếu để suy ra hành vi của phần mềm và debug khi có vấn đề. Trong hệ thống cloud native, log cần được tổng hợp và thu thập để cho bức tranh rõ hơn về hành vi hệ thống và bảo đảm có thể chạy phân tích nhằm khai thác thông tin từ dữ liệu đó. Xuyên suốt cuốn sách, tôi sẽ nói thêm về log. Bạn sẽ dùng Fluent Bit, Loki và Grafana để thu thập và trực quan hóa log, và sẽ học các best practice về logging trong ngữ cảnh cloud native.

#### 1.3.5 Manageability

Trong lý thuyết điều khiển, khái niệm đối ứng của observability là controllability (tính điều khiển được): khả năng của đầu vào bên ngoài làm thay đổi trạng thái hoặc đầu ra của hệ thống trong một khoảng thời gian hữu hạn. Khái niệm này dẫn ta đến thuộc tính chính cuối cùng của cloud native: manageability.

Lại dựa vào lý thuyết điều khiển, ta có thể nói manageability đo mức độ dễ dàng và hiệu quả mà một đầu vào bên ngoài có thể thay đổi trạng thái hoặc đầu ra của hệ thống. Nói bớt tính toán học hơn, đó là khả năng thay đổi hành vi của ứng dụng mà không cần sửa code. Đừng nhầm nó với *maintainability* (khả năng bảo trì), vốn đo mức độ dễ dàng và hiệu quả khi bạn thay đổi hệ thống từ bên trong bằng cách sửa code. Hình 1.6 cho thấy manageability hoạt động như thế nào.

Một khía cạnh của manageability là deploy và cập nhật ứng dụng trong khi vẫn giữ toàn hệ thống hoạt động. Một yếu tố khác là cấu hình, chủ đề tôi sẽ bàn sâu xuyên suốt cuốn sách. Chúng ta muốn ứng dụng cloud native có thể cấu hình được, để thay đổi hành vi của chúng mà không cần sửa code và build bản release mới. Thông thường người ta để các thiết lập như URL của data source, credential của service và certificate ở dạng cấu hình được. Ví dụ, tùy môi trường, bạn có thể dùng các data source khác nhau: một cho development, một cho testing và một cho production. Các loại cấu hình khác có thể là feature flag, quyết định tính năng cụ thể nào được bật lúc runtime. Tôi sẽ trình bày nhiều chiến lược cấu hình ứng dụng xuyên suốt cuốn sách, bao gồm dùng Spring Cloud Config Server, ConfigMap và Secret của Kubernetes, và Kustomize.

Manageability không chỉ là bản thân những thay đổi cụ thể, mà còn là bạn áp dụng chúng dễ dàng và hiệu quả đến đâu. Hệ thống cloud native rất phức tạp, nên điều thiết yếu là thiết kế ứng dụng có thể thích ứng với yêu cầu thay đổi về chức năng, môi trường và bảo mật. Do độ phức tạp này, ta nên hướng tới quản lý càng nhiều càng tốt bằng tự động hóa, điều dẫn ta đến chữ P cuối cùng trong Ba chữ P của Cloud Native: practices.

### 1.4 Văn hóa và thực hành hỗ trợ cloud native

Mục này tập trung vào câu cuối trong định nghĩa công nghệ cloud native của CNCF: “Khi kết hợp với tự động hóa mạnh mẽ, chúng cho phép kỹ sư thực hiện các thay đổi có tác động lớn một cách thường xuyên và dự đoán được, với lượng toil tối thiểu.” Tôi sẽ bàn về ba khái niệm: tự động hóa, continuous delivery và DevOps (hình 1.7).

![Hình 1.7. Văn hóa và thực hành cho phát triển cloud native](images/01-introduction-to-cloud-native/fig-08.png)

*Hình 1.7. Văn hóa và thực hành cho phát triển cloud native*

#### 1.4.1 Tự động hóa

Tự động hóa là một nguyên lý cốt lõi của cloud native. Ý tưởng là tự động hóa các công việc thủ công lặp đi lặp lại để tăng tốc việc delivery và deployment ứng dụng cloud native. Nhiều công việc có thể tự động hóa, từ build ứng dụng đến deploy chúng, từ cấp phát hạ tầng đến quản lý cấu hình. Lợi ích quan trọng nhất của tự động hóa là nó làm cho quy trình và công việc lặp lại được, và hệ thống tổng thể ổn định, đáng tin cậy hơn. Thực hiện công việc bằng tay dễ sai sót và tốn tiền. Bằng cách tự động hóa, ta thu được kết quả vừa đáng tin cậy hơn vừa hiệu quả hơn.

Trong mô hình cloud computing, tài nguyên tính toán được cấp phát theo mô hình tự động, tự phục vụ, và có thể tăng hoặc giảm một cách elastic. Hai nhóm tự động hóa quan trọng cho cloud là cấp phát hạ tầng và quản lý cấu hình. Chúng ta gọi chúng là *infrastructure as code* và *configuration as code*.

Martin Fowler định nghĩa *infrastructure as code* là “cách tiếp cận định nghĩa hạ tầng tính toán và mạng bằng source code, sau đó có thể được đối xử như bất kỳ hệ thống phần mềm nào”.[10] Cloud provider cung cấp các API tiện lợi để tạo và cấp phát máy chủ, mạng và lưu trữ. Bằng cách tự động hóa những việc đó với công cụ như Terraform, đưa code vào source control và áp dụng cùng các thực hành kiểm thử và delivery như khi phát triển ứng dụng, ta có một hạ tầng đáng tin cậy và dự đoán được hơn, tái tạo được, hiệu quả hơn và ít rủi ro hơn. Một ví dụ đơn giản về công việc tự động hóa là tạo một virtual machine mới với 8 CPU, 64 GB bộ nhớ và hệ điều hành Ubuntu 22.04.

Sau khi đã cấp phát tài nguyên tính toán, ta có thể quản lý chúng và tự động hóa việc cấu hình. Diễn đạt lại định nghĩa trên, *configuration as code* là cách tiếp cận định nghĩa cấu hình của tài nguyên tính toán bằng source code, có thể được đối xử như bất kỳ hệ thống phần mềm nào.

Với các công cụ như Ansible, ta có thể chỉ định máy chủ hay mạng phải được cấu hình ra sao. Ví dụ, sau khi cấp phát máy chủ Ubuntu ở đoạn trước, ta có thể tự động hóa việc cài Java Runtime Environment (JRE) 17 và mở các port 8080 và 8443 trên firewall. Configuration as code cũng áp dụng cho cấu hình ứng dụng.

Bằng cách tự động hóa toàn bộ việc cấp phát hạ tầng và quản lý cấu hình, ta tránh được các *snowflake server* không ổn định, không đáng tin cậy. Khi mỗi máy chủ được cấp phát, quản lý và cấu hình bằng tay, kết quả là một *snowflake*: một máy chủ độc nhất, mong manh, không thể tái tạo và thay đổi thì rủi ro. Tự động hóa giúp tránh snowflake, thay bằng *phoenix server*: mọi tác vụ tác động lên các máy chủ đó đều được tự động hóa, mọi thay đổi có thể truy vết trong source control, giảm rủi ro, và mỗi lần thiết lập đều tái tạo được. Đẩy khái niệm này đến cùng, ta đạt đến cái gọi là *immutable server*, được CNCF nhắc đến trong định nghĩa cloud native với tên immutable infrastructure.

> **Lưu ý**
>
> Có thể bạn đã nghe cách nói “pets vs. cattle” (thú cưng và gia súc) khi so sánh hạ tầng snowflake truyền thống (cần nhiều chăm sóc và chú ý, như thú cưng) với immutable infrastructure hay container (đặc trưng bởi tính dùng xong bỏ và thay thế được, như gia súc). Tôi sẽ không dùng cách nói này trong sách, nhưng đôi khi nó xuất hiện trong các thảo luận về chủ đề này, nên bạn nên biết.

Sau lần cấp phát và cấu hình ban đầu, immutable server không bị thay đổi nữa: chúng bất biến. Nếu cần bất kỳ thay đổi nào, nó được định nghĩa thành code rồi đưa đi. Sau đó một máy chủ mới được cấp phát và cấu hình từ code mới, còn máy chủ cũ bị hủy.

Ví dụ, giả sử hạ tầng hiện tại của bạn gồm các máy chủ Ubuntu 20.04 và bạn muốn nâng lên Ubuntu 22.04, bạn có hai lựa chọn. Lựa chọn thứ nhất là định nghĩa việc nâng cấp bằng code và chạy script tự động hóa để thực hiện trên các máy hiện có (phoenix server). Lựa chọn thứ hai là tự động cấp phát máy mới chạy Ubuntu 22.04 và bắt đầu dùng chúng (immutable server), thay vì nâng cấp trên máy cũ.

Trong mục tiếp theo, tôi sẽ nói về tự động hóa việc build và deploy ứng dụng.

#### 1.4.2 Continuous delivery

Continuous delivery là “một kỷ luật phát triển phần mềm trong đó bạn xây dựng phần mềm sao cho có thể release nó lên production bất cứ lúc nào”.[11] Với continuous delivery, các team triển khai tính năng theo những chu kỳ ngắn, bảo đảm phần mềm có thể được release một cách đáng tin cậy bất cứ lúc nào. Kỷ luật này là chìa khóa để “thực hiện các thay đổi có tác động lớn một cách thường xuyên và dự đoán được với lượng toil tối thiểu”, theo định nghĩa cloud native của CNCF.

*Continuous integration* (CI) là thực hành nền tảng của continuous delivery. Lập trình viên commit thay đổi vào mainline (branch main) liên tục (ít nhất mỗi ngày một lần). Ở mỗi commit, phần mềm được tự động compile, test và đóng gói thành artifact thực thi được (như file JAR hoặc container image). Ý tưởng là nhận phản hồi nhanh về tình trạng phần mềm sau mỗi thay đổi. Nếu phát hiện lỗi, nó phải được sửa ngay để bảo đảm mainline luôn là nền tảng ổn định cho việc phát triển tiếp theo.

*Continuous delivery* (CD) xây dựng trên CI và tập trung giữ cho mainline luôn khỏe mạnh và ở trạng thái release được. Sau khi artifact thực thi được tạo ra trong quá trình tích hợp với mainline, phần mềm được deploy vào một môi trường giống production. Nó trải qua thêm các bài test để đánh giá *releasability* (khả năng release), như user acceptance test, performance test, security test, compliance test và mọi bài test khác có thể tăng độ tin tưởng rằng phần mềm có thể release. Nếu mainline luôn ở trạng thái release được, việc release phiên bản mới trở thành quyết định kinh doanh thay vì quyết định kỹ thuật.

Continuous delivery khuyến khích tự động hóa toàn bộ quy trình thông qua *deployment pipeline* (còn gọi là *continuous delivery pipeline*), như mô tả trong cuốn sách nền tảng *Continuous Delivery* của Jez Humble và David Farley (Addison-Wesley Professional, 2010). Một deployment pipeline đi từ code commit đến kết quả có thể release, và đó là con đường duy nhất lên production. Xuyên suốt cuốn sách, chúng ta sẽ xây dựng một deployment pipeline để giữ branch main của các ứng dụng luôn ở trạng thái release được. Cuối cùng, ta sẽ dùng nó để tự động deploy ứng dụng lên một Kubernetes cluster trong production.

Đôi khi continuous delivery bị nhầm với *continuous deployment*. Cách tiếp cận đầu bảo đảm rằng sau mỗi thay đổi, phần mềm ở trạng thái có thể deploy lên production. Còn khi nào thực sự làm việc đó là quyết định kinh doanh. Với continuous deployment, ta thêm một bước cuối vào deployment pipeline để tự động deploy bản release mới lên production sau mỗi thay đổi.

Continuous delivery không phải chuyện công cụ. Đó là một kỷ luật đòi hỏi thay đổi về văn hóa và cơ cấu trong tổ chức. Dựng một pipeline tự động để test và delivery ứng dụng không có nghĩa là bạn đang làm continuous delivery. Tương tự, dùng CI server để tự động build không có nghĩa là bạn đang làm continuous integration.[12] Điều đó dẫn ta đến chủ đề tiếp theo, cũng thường bị hiểu nhầm là chuyện công cụ.

> **Continuous delivery và CI/CD**
>
> Vì continuous integration là thực hành nền tảng của continuous delivery, sự kết hợp này thường được gọi là CI/CD. Do đó, deployment pipeline thường được gọi là CI/CD pipeline. Tôi có vài dè dặt với thuật ngữ này, vì continuous integration không phải thực hành duy nhất thuộc kỷ luật continuous delivery. Ví dụ, test-driven development (TDD), quản lý cấu hình tự động, acceptance testing và học hỏi liên tục cũng quan trọng không kém.
>
> Thuật ngữ *CI/CD* không được Jez Humble và Dave Farley dùng trong cuốn *Continuous Delivery*, cũng như trong bất kỳ cuốn sách nào khác họ viết về chủ đề này. Nó cũng có thể gây nhầm lẫn. *CD* là *continuous delivery* hay *continuous deployment*? Trong sách này, tôi sẽ gọi cách tiếp cận toàn diện nhằm đưa ra “phần mềm tốt hơn, nhanh hơn” là *continuous delivery* **a** chứ không phải CI/CD.
>
> **a** D. Farley, *Continuous Delivery Pipelines*, 2021.

#### 1.4.3 DevOps

*DevOps* là một trong những từ thời thượng khá phổ biến hiện nay nhưng quá thường bị hiểu sai. Khi chuyển sang cloud native, DevOps là một khái niệm quan trọng cần nắm.

Nguồn gốc của DevOps khá đặc biệt. Một điểm kỳ lạ là những người tạo ra khái niệm này ban đầu không đưa ra định nghĩa. Kết quả là nhiều người dùng cách diễn giải riêng và, dĩ nhiên, chúng ta đi đến chỗ dùng DevOps để chỉ những thứ khác nhau.

> **Lưu ý**
>
> Nếu bạn muốn biết thêm về nguồn gốc của DevOps, tôi gợi ý xem các bài nói chuyện của Ken Mugrage trên YouTube: “DevOps and DevOpsDays—Where it started, where it is, where it’s going” (http://mng.bz/Ooln).

Trong tất cả định nghĩa về DevOps, tôi thấy định nghĩa do Ken Mugrage (principal technologist tại ThoughtWorks) đề xuất đặc biệt giàu thông tin và thú vị. Ông làm nổi bật điều mà tôi tin là ý nghĩa thực sự của DevOps.

*Một văn hóa trong đó mọi người, bất kể chức danh hay xuất thân, cùng làm việc với nhau để hình dung, phát triển, triển khai và vận hành một hệ thống.*[13]

Vậy DevOps là một văn hóa, và tất cả xoay quanh việc cùng làm việc hướng tới mục tiêu chung. Lập trình viên, tester, người vận hành, chuyên gia bảo mật và những người khác, bất kể chức danh hay xuất thân, cùng làm việc để đưa ý tưởng lên production và tạo ra giá trị.

Điều đó nghĩa là chấm dứt các *silo*: không còn bức tường giữa feature team, QA team và operations team. DevOps thường được xem là sự tiếp nối tự nhiên của agile, vốn là yếu tố thúc đẩy DevOps với khái niệm các team nhỏ thường xuyên mang giá trị đến khách hàng. Một cách ngắn gọn để mô tả DevOps là câu nói nổi tiếng mà Werner Vogels, CTO của Amazon, phát biểu năm 2006 khi DevOps còn chưa ra đời: “You build it, you run it” (bạn xây dựng nó, bạn vận hành nó).[14]

Đã định nghĩa DevOps là gì, tôi sẽ nói ngắn gọn nó không phải là gì:

- *DevOps không có nghĩa là NoOps.* Một sai lầm phổ biến là nghĩ rằng lập trình viên đảm nhận việc vận hành và vai trò của người vận hành biến mất. Thực ra, đó là sự cộng tác. Một team sẽ gồm cả hai vai trò, đóng góp vào bộ kỹ năng chung cần thiết để đưa sản phẩm từ ý tưởng ban đầu đến production.
- *DevOps không phải công cụ.* Các công cụ như Docker, Ansible, Kubernetes và Prometheus thường được gọi là công cụ DevOps, nhưng như vậy là sai. DevOps là một văn hóa. Bạn không trở thành tổ chức DevOps nhờ dùng những công cụ cụ thể. Nói cách khác, DevOps không phải sản phẩm, nhưng công cụ là yếu tố hỗ trợ đáng kể.
- *DevOps không phải tự động hóa.* Dù tự động hóa là phần thiết yếu của DevOps, nó không phải định nghĩa của DevOps. DevOps là việc lập trình viên và người vận hành cùng làm việc từ ý tưởng ban đầu đến production, đồng thời có thể tự động hóa một số quy trình, như continuous delivery.
- *DevOps không phải một vai trò.* Nếu xem DevOps là văn hóa hay tư duy, thật khó hiểu được một vai trò DevOps. Thế nhưng nhu cầu tuyển DevOps engineer ngày càng tăng. Thường thì khi nhà tuyển dụng tìm DevOps engineer, họ tìm các kỹ năng như thành thạo công cụ tự động hóa, scripting và hệ thống IT.
- *DevOps không phải một team.* Những tổ chức không hiểu trọn các điểm trên có nguy cơ giữ nguyên các silo như trước, chỉ khác một chỗ: thay silo Ops bằng silo DevOps, hoặc tệ hơn, thêm hẳn một silo DevOps mới.

Sự cộng tác giữa lập trình viên và người vận hành là tối quan trọng khi đi theo cloud native. Như bạn có thể đã nhận thấy, thiết kế và xây dựng ứng dụng cloud native đòi hỏi bạn luôn ghi nhớ nơi mình sẽ deploy chúng: cloud. Làm việc cùng người vận hành giúp lập trình viên thiết kế và xây dựng sản phẩm chất lượng cao hơn.

Nó được gọi là DevOps, nhưng hãy nhớ rằng định nghĩa không chỉ áp dụng cho developer và operator. Trái lại, nó nói chung đến mọi người, bất kể chức danh hay xuất thân. Nghĩa là sự cộng tác cũng bao gồm các vai trò khác như tester và chuyên gia bảo mật (dù có lẽ ta không cần các thuật ngữ mới như DevSecOps, DevTestOps, DevSecTestOps hay DevBizSecTestOps). Cùng nhau, tất cả họ chịu trách nhiệm cho toàn bộ vòng đời sản phẩm và là chìa khóa để đạt được mục tiêu của continuous delivery.

### 1.5 Cloud có phải lựa chọn tốt nhất cho bạn?

Một trong những sai lầm lớn nhất trong ngành chúng ta là quyết định áp dụng một công nghệ hay cách tiếp cận chỉ vì nó mới và ai cũng nói về nó. Có vô số câu chuyện về các công ty migrate monolith sang microservices rồi kết thúc bằng thất bại thảm hại. Tôi đã giải thích các thuộc tính của cloud và của ứng dụng cloud native. Chúng sẽ cho bạn một số định hướng. Nếu hệ thống của bạn không cần những thuộc tính đó vì không gặp các vấn đề mà chúng cố giải quyết, rất có thể “đi theo cloud native” không phải lựa chọn tốt nhất cho dự án của bạn.

Là dân công nghệ, chúng ta dễ bị cuốn vào công nghệ mới nhất, thời thượng nhất, hào nhoáng nhất. Vấn đề là xác định xem một công nghệ hay cách tiếp cận cụ thể có giải quyết được vấn đề *của bạn* không. Chúng ta biến ý tưởng thành phần mềm, giao cho khách hàng và mang lại giá trị cho họ. Đó là đích đến cuối cùng. Nếu một công nghệ hay cách tiếp cận giúp bạn mang lại nhiều giá trị hơn cho khách hàng, bạn nên cân nhắc. Nếu không đáng mà bạn vẫn chọn, rất có thể bạn sẽ chịu chi phí cao hơn và nhiều rắc rối.

Khi nào chuyển lên cloud là ý hay? Vì sao các công ty áp dụng cách tiếp cận cloud native? Những lý do chính để đi theo cloud native, minh họa ở hình 1.8, là tốc độ, quy mô, resilience và chi phí. Nếu tầm nhìn kinh doanh của bạn gồm những mục tiêu đó và đối mặt với cùng những vấn đề mà công nghệ cloud cố giải quyết, thì nên cân nhắc chuyển lên cloud và áp dụng cách tiếp cận cloud native. Nếu không, có lẽ ở lại dưới mặt đất sẽ tốt hơn. Ví dụ, nếu công ty bạn cung cấp dịch vụ qua một ứng dụng monolith đang ở giai đoạn bảo trì, sẽ không được mở rộng thêm tính năng mới, và đã hoạt động tốt suốt mười năm qua, có thể không có lý do chính đáng nào để migrate nó lên cloud, chứ đừng nói biến nó thành ứng dụng cloud native.

![Hình 1.8. Đi theo cloud native có thể giúp bạn đạt nhiều mục tiêu liên quan đến tốc độ, resilience, quy mô và tối ưu chi phí.](images/01-introduction-to-cloud-native/fig-09.png)

*Hình 1.8. Đi theo cloud native có thể giúp bạn đạt nhiều mục tiêu liên quan đến tốc độ, resilience, quy mô và tối ưu chi phí.*

#### 1.5.1 Tốc độ

Khả năng giao phần mềm nhanh hơn là mục tiêu quan trọng của doanh nghiệp ngày nay. Đưa ý tưởng vào production càng nhanh càng tốt, từ đó rút ngắn time to market, là lợi thế cạnh tranh then chốt. Đưa đúng ý tưởng lên production đúng thời điểm có thể tạo nên khác biệt giữa thành công và thất bại.

Khách hàng mong ngày càng có nhiều tính năng được triển khai hay bug được sửa, và họ muốn ngay bây giờ. Họ sẽ không vui khi phải chờ sáu tháng cho bản release tiếp theo của phần mềm. Kỳ vọng của họ không ngừng tăng, và bạn cần cách để theo kịp. Cuối cùng, tất cả là mang giá trị đến khách hàng và bảo đảm họ hài lòng với kết quả. Nếu không, doanh nghiệp của bạn sẽ không sống sót trước sự cạnh tranh khốc liệt ngoài kia.

Giao nhanh và thường xuyên hơn không chỉ liên quan đến cạnh tranh và deadline của khách hàng. Nó còn làm vòng phản hồi ngắn lại. Release nhỏ và thường xuyên nghĩa là bạn nhận được phản hồi của khách hàng sớm hơn. Đổi lại, vòng phản hồi ngắn hơn làm giảm rủi ro gắn với chức năng mới bạn đang release. Thay vì mất hàng tháng cố triển khai tính năng hoàn hảo, bạn có thể đưa nó ra sớm hơn, lấy phản hồi từ khách hàng và điều chỉnh cho khớp kỳ vọng của họ. Ngoài ra, release nhỏ chứa ít thay đổi hơn, nhờ vậy giảm số phần có thể hỏng.

Sự linh hoạt cũng cần thiết, vì khách hàng mong phần mềm của bạn liên tục tiến hóa. Ví dụ, nó phải đủ linh hoạt để hỗ trợ các loại client mới. Ngày nay, ngày càng nhiều vật dụng trong đời sống được kết nối internet, như đủ loại hệ thống di động và IoT. Bạn sẽ muốn sẵn sàng cho mọi phần mở rộng và loại client trong tương lai để cung cấp dịch vụ kinh doanh theo những cách mới.

Cách phát triển phần mềm truyền thống không hỗ trợ mục tiêu này. Nó quá thường đặc trưng bởi các bản release đồ sộ, ít linh hoạt và chu kỳ release kéo dài. Cách tiếp cận cloud native, kết hợp với công việc tự động hóa, workflow continuous delivery và thực hành DevOps, giúp doanh nghiệp đi nhanh hơn và rút ngắn time to market.

#### 1.5.2 Resilience

Mọi thứ đều thay đổi, và sự cố xảy ra liên tục. Đã qua rồi cái thời chúng ta cố dự đoán sự cố và xem chúng là ngoại lệ. Như tôi đã nói, thay đổi không phải ngoại lệ. Chúng là quy luật.

Khách hàng muốn phần mềm sẵn sàng 24/7 và được nâng cấp ngay khi có tính năng mới. Downtime hay sự cố có thể gây mất tiền trực tiếp và làm khách hàng bất mãn. Chúng thậm chí có thể ảnh hưởng đến uy tín, làm tổn hại cơ hội thị trường tương lai của tổ chức.

Dù sự cố xảy ra ở hạ tầng hay phần mềm, mục tiêu của bạn là bảo đảm tính availability và độ tin cậy của hệ thống, dù chỉ ở chế độ hoạt động suy giảm (degraded mode). Để bảo đảm availability, bạn cần có sẵn thứ gì đó để đối mặt với sự cố khi chúng đến, xử lý chúng và bảo đảm toàn hệ thống vẫn cung cấp được dịch vụ cho người dùng. Mọi hành động cần để xử lý sự cố hay công việc như nâng cấp đều phải đạt zero downtime. Khách hàng kỳ vọng điều đó.

Chúng ta muốn ứng dụng cloud native có tính resilient, và công nghệ cloud cung cấp các chiến lược để xây dựng hạ tầng resilient. Nếu luôn sẵn sàng, an toàn và resilient là yêu cầu của doanh nghiệp bạn, cách tiếp cận cloud native là lựa chọn tốt. Đến lượt mình, resilience của hệ thống phần mềm cho phép tốc độ: hệ thống càng ổn định, bạn càng có thể release tính năng mới thường xuyên một cách an toàn.

#### 1.5.3 Quy mô

Elasticity là khả năng scale phần mềm theo tải. Bạn có thể scale một hệ thống elastic để bảo đảm mức dịch vụ phù hợp cho mọi khách hàng. Nếu tải cao hơn thường lệ, bạn sẽ cần khởi chạy thêm instance cho các service để đỡ lượng traffic tăng thêm. Hoặc có thể điều tồi tệ đã xảy ra và một số service bị lỗi: bạn sẽ cần khởi chạy instance mới để thay thế.

Dự đoán trước điều gì sẽ xảy ra rất khó, nếu không muốn nói là không thể. Xây dựng ứng dụng scalable là chưa đủ: bạn cần chúng scale một cách động. Mỗi khi tải cao, hệ thống nên scale out một cách động, nhanh chóng và không đau đớn. Khi đỉnh tải qua đi, nó nên scale in trở lại.

Nếu doanh nghiệp của bạn cần thích ứng nhanh và hiệu quả với khách hàng mới, hoặc cần sự linh hoạt để hỗ trợ các loại client mới (làm tăng workload trên máy chủ), thì chính bản chất của cloud có thể cung cấp mọi elasticity bạn cần, kết hợp với ứng dụng cloud native vốn scalable theo định nghĩa.

#### 1.5.4 Chi phí

Là lập trình viên, có thể bạn không trực tiếp đụng đến tiền, nhưng bạn có trách nhiệm tính đến chi phí khi thiết kế giải pháp. Mô hình cloud computing giúp tối ưu chi phí hạ tầng IT nhờ elasticity và chính sách trả theo mức dùng on-demand. Không còn hạ tầng luôn bật: bạn cấp phát tài nguyên khi cần, trả tiền cho mức dùng thực tế, rồi hủy chúng khi không cần nữa.

Hơn thế, áp dụng cách tiếp cận cloud native còn đem lại những tối ưu chi phí khác. Ứng dụng cloud native được thiết kế để scalable nên tận dụng được elasticity của cloud. Chúng resilient, nên chi phí liên quan đến downtime và sự cố nghiêm trọng trong production thấp hơn. Vì loosely coupled, chúng giúp các team đi nhanh hơn và rút ngắn time to market, mang lại lợi thế cạnh tranh đáng kể. Và danh sách còn dài.

> **Chi phí ẩn khi chuyển lên cloud**
>
> Trước khi quyết định migrate lên cloud, điều thiết yếu là cân nhắc cả các loại chi phí khác. Một mặt, bạn có thể tối ưu chi phí bằng cách chỉ trả cho những gì mình dùng. Nhưng mặt khác, bạn nên cân nhắc chi phí migrate và hệ quả của nó.
>
> Migrate lên cloud đòi hỏi những năng lực cụ thể mà nhân viên có thể chưa có. Điều này có thể nghĩa là đầu tư đào tạo để họ có kỹ năng cần thiết và có lẽ thuê chuyên gia tư vấn giúp migrate. Tùy giải pháp được chọn, tổ chức có thể phải gánh thêm một số trách nhiệm, như xử lý bảo mật trên cloud, vốn đòi hỏi kỹ năng chuyên biệt. Còn có những cân nhắc khác, như gián đoạn kinh doanh trong lúc migrate, đào tạo lại người dùng cuối và cập nhật tài liệu cùng tài liệu hỗ trợ.

### 1.6 Các topology cloud native

Phần giải thích của tôi về cloud native không đề cập công nghệ hay kiến trúc cụ thể nào. CNCF có nhắc một số trong định nghĩa, như container và microservices, nhưng đó chỉ là ví dụ. Bạn không nhất thiết phải dùng Docker container thì ứng dụng mới là cloud native. Hãy nghĩ đến serverless hay các giải pháp PaaS. Viết function cho platform AWS Lambda hay deploy ứng dụng lên Heroku không đòi hỏi bạn build container. Dù vậy, chúng vẫn được xếp vào cloud native.

Trong mục này, tôi sẽ mô tả một số topology cloud native phổ biến (xem hình 1.9). Đầu tiên, tôi giới thiệu khái niệm container và orchestration, sẽ được khám phá sâu hơn khi bàn về Docker và Kubernetes. Sau đó tôi trình bày chủ đề công nghệ serverless và function (FaaS). Trong sách này tôi không tập trung nhiều vào mô hình FaaS, nhưng sẽ trình bày những điều cơ bản về cách xây dựng ứng dụng serverless bằng Spring Native và Spring Cloud Function.

![Hình 1.9. Các mô hình computing cloud native chính là container (được orchestrator quản lý) và serverless.](images/01-introduction-to-cloud-native/fig-10.png)

*Hình 1.9. Các mô hình computing cloud native chính là container (được orchestrator quản lý) và serverless.*

#### 1.6.1 Container

Hãy tưởng tượng bạn gia nhập một team và bắt đầu làm một ứng dụng. Việc đầu tiên là làm theo hướng dẫn để dựng môi trường phát triển local giống với môi trường của đồng nghiệp. Bạn phát triển một tính năng mới rồi test nó trong môi trường quality assurance (QA). Sau khi được xác nhận, ứng dụng có thể được deploy lên staging để test thêm và cuối cùng lên production. Ứng dụng được build để chạy trong môi trường có đặc điểm cụ thể, nên điều thiết yếu là các môi trường khác nhau phải giống nhau nhất có thể. Bạn làm việc đó thế nào? Đó là lúc container xuất hiện.

Trước khi có container, bạn dựa vào virtual machine để bảo đảm môi trường tái tạo được, cô lập và cấu hình được. Virtualization hoạt động nhờ một thành phần hypervisor trừu tượng hóa phần cứng, cho phép chạy nhiều hệ điều hành trên cùng một máy một cách cô lập. Hypervisor chạy trực tiếp trên phần cứng máy (type 1) hoặc trên hệ điều hành host (type 2).

Mặt khác, *OS container* là một gói thực thi nhẹ chứa mọi thứ cần để chạy ứng dụng. Container dùng chung kernel với host: không cần khởi động cả hệ điều hành đầy đủ để thêm ngữ cảnh cô lập mới. Trên Linux, điều này khả thi nhờ hai tính năng của Linux kernel:

- *namespaces* để phân vùng tài nguyên giữa các process, sao cho mỗi process (hoặc nhóm process) chỉ thấy một tập con tài nguyên có trên máy
- *cgroups* để kiểm soát và giới hạn mức sử dụng tài nguyên của một process (hoặc nhóm process)

> **Lưu ý**
>
> Khi chỉ dùng virtualization, phần cứng được dùng chung, còn container dùng chung cả kernel của hệ điều hành. Cả hai đều cung cấp môi trường tính toán để chạy phần mềm một cách cô lập, dù mức độ cô lập không giống nhau.

Hình 1.10 cho thấy sự khác nhau giữa công nghệ virtualization và container.

![Hình 1.10. Công nghệ virtualization và container khác nhau ở những gì được dùng chung giữa các ngữ cảnh cô lập. Virtual machine chỉ dùng chung phần cứng. Container dùng chung cả kernel hệ điều hành. Container nhẹ hơn và portable hơn.](images/01-introduction-to-cloud-native/fig-11.png)

*Hình 1.10. Công nghệ virtualization và container khác nhau ở những gì được dùng chung giữa các ngữ cảnh cô lập. Virtual machine chỉ dùng chung phần cứng. Container dùng chung cả kernel hệ điều hành. Container nhẹ hơn và portable hơn.*

Vì sao container phổ biến đến vậy với ứng dụng cloud native? Theo cách truyền thống, bạn phải cài và bảo trì Java Runtime Environment (JRE) và middleware trên virtual machine để ứng dụng chạy được. Trái lại, container có thể chạy ổn định trên hầu như mọi môi trường tính toán, không phụ thuộc vào ứng dụng, dependency hay middleware của nó. Không quan trọng đó là loại ứng dụng nào, viết bằng ngôn ngữ gì hay dùng thư viện nào. Mọi container nhìn từ ngoài đều có hình dạng tương tự nhau, giống như container dùng trong vận tải biển.

Vì vậy, container mang lại sự linh hoạt, tính portable giữa các môi trường và khả năng deploy lặp lại được. Nhờ nhẹ và ít đòi hỏi tài nguyên, chúng rất hợp để chạy trên cloud, nơi ứng dụng là thứ dùng xong bỏ và được scale động, nhanh chóng. So ra, việc tạo và hủy virtual machine tốn kém và mất thời gian hơn nhiều.

> **Container! Đâu đâu cũng là container!**
>
> *Container* là một từ có thể mang nhiều nghĩa. Đôi khi sự mơ hồ này gây nhầm lẫn, nên hãy xem nó nghĩa là gì trong từng ngữ cảnh.
>
> - *OS*: OS container là phương pháp chạy một hoặc nhiều process trong môi trường cô lập khỏi phần còn lại của hệ thống. Sách này tập trung vào *Linux container*, nhưng lưu ý Windows container cũng tồn tại.
> - *Docker*: Docker container là một implementation của Linux container.
> - *OCI*: OCI container là sự chuẩn hóa implementation của Docker container bởi Open Container Initiative (OCI).
> - *Spring*: Spring container là application context, nơi object, property và các tài nguyên khác của ứng dụng được quản lý và thực thi.
> - *Servlet*: Servlet container cung cấp runtime cho các ứng dụng web dùng Java Servlet API. Thành phần Catalina của server Tomcat là một ví dụ về Servlet container.

Virtualization và container không loại trừ lẫn nhau. Bạn có thể dùng cả hai trong ngữ cảnh cloud native, với hạ tầng gồm các virtual machine mà trên đó bạn chạy container. Mô hình Infrastructure as a Service (IaaS) cung cấp một tầng virtualization mà bạn có thể dùng để khởi động virtual machine mới. Trên đó, bạn cài container runtime và chạy container.

Một ứng dụng thường gồm nhiều container khác nhau, có thể chạy trên cùng một máy trong lúc phát triển hay test sớm. Nhưng bạn sẽ nhanh chóng đến lúc việc quản lý nhiều container trở nên quá phức tạp, nhất là khi bắt đầu nhân bản chúng để scale và phân tán chúng lên nhiều máy. Đó là lúc bạn bắt đầu dựa vào mức abstraction cao hơn của mô hình Container as a Service (CaaS), cung cấp chức năng deploy và quản lý container trong cluster nhiều máy. Lưu ý rằng ở hậu trường vẫn có một tầng virtualization.

Container cũng được dùng ngay cả khi bạn dùng PaaS platform như Heroku hay Cloud Foundry. Bạn deploy ứng dụng lên các platform đó chỉ bằng cách cung cấp artifact JAR, vì chúng lo JRE, middleware, OS và mọi dependency cần thiết. Ở hậu trường, chúng build một container từ tất cả những thành phần đó rồi chạy nó. Khác biệt là bạn không còn chịu trách nhiệm build container: platform làm thay. Một mặt, điều đó tiện, vì lập trình viên bớt trách nhiệm. Mặt khác, bạn từ bỏ quyền kiểm soát runtime và middleware, và có thể gặp vendor lock-in.

Trong sách này, bạn sẽ học cách dùng Cloud Native Buildpacks (một dự án của CNCF) để container hóa ứng dụng Spring, và dùng Docker để chạy chúng trên môi trường local.

#### 1.6.2 Orchestration

Vậy là bạn đã quyết định dùng container, tuyệt! Bạn có thể dựa vào tính portable của chúng để deploy lên bất kỳ hạ tầng nào cung cấp container runtime. Bạn đạt được khả năng tái tạo, nên không có bất ngờ khó chịu khi chuyển container từ development sang staging rồi production. Bạn có thể scale chúng nhanh vì chúng rất nhẹ, và đạt high availability cho ứng dụng. Bạn đã sẵn sàng áp dụng chúng cho hệ thống cloud native tiếp theo. Hay là chưa?

Cấp phát và quản lý container trên một máy khá đơn giản. Nhưng khi bạn bắt đầu phải xử lý hàng chục hay hàng trăm container được scale và deploy trên nhiều máy, bạn cần một thứ khác.

Khi chuyển từ máy chủ ảo (mô hình IaaS) sang container cluster (mô hình CaaS), bạn cũng đang đổi góc nhìn.[15] Ở IaaS, bạn tập trung vào từng node tính toán riêng lẻ, tức các máy chủ ảo. Ở CaaS, hạ tầng bên dưới được trừu tượng hóa, và bạn tập trung vào cluster gồm các node.

Với góc nhìn mới mà các giải pháp CaaS mang lại, đích deployment không còn là một máy mà là một cluster máy. Các CaaS platform, chẳng hạn những platform dựa trên Kubernetes, cung cấp nhiều tính năng giải quyết mọi mối quan tâm quan trọng mà ta tìm kiếm trong môi trường cloud native, *orchestrate* (điều phối) container trên nhiều máy. Hai topology khác nhau được minh họa ở hình 1.11.

![Hình 1.11. Đích deployment của container là một máy, còn với orchestrator là một cluster.](images/01-introduction-to-cloud-native/fig-12.png)

*Hình 1.11. Đích deployment của container là một máy, còn với orchestrator là một cluster.*

Container orchestration giúp bạn tự động hóa nhiều công việc khác nhau:

- Quản lý cluster, bật và tắt máy khi cần
- Schedule và deploy container trong cluster lên máy đáp ứng yêu cầu CPU và bộ nhớ của container
- Scale container một cách động để đạt high availability và resilience, dựa vào health monitoring
- Thiết lập mạng cho các container giao tiếp với nhau, định nghĩa routing, service discovery và load balancing
- Expose service ra internet, thiết lập port và mạng
- Cấp phát tài nguyên cho container theo các tiêu chí cụ thể
- Cấu hình ứng dụng chạy bên trong container
- Bảo đảm bảo mật và thực thi chính sách kiểm soát truy cập

Công cụ orchestration được chỉ thị theo kiểu declarative (khai báo), chẳng hạn qua file YAML. Theo định dạng và ngôn ngữ do từng công cụ quy định, bạn thường mô tả trạng thái mình muốn đạt; ví dụ, bạn muốn có ba replica của container ứng dụng web được deploy trong cluster, expose các service của nó ra internet.

Ví dụ về container orchestrator là Kubernetes (một dự án của CNCF), Docker Swarm và Apache Mesos. Trong sách này, bạn sẽ học cách dùng Kubernetes để orchestrate container cho các ứng dụng Spring.

#### 1.6.3 Serverless

Sau khi chuyển từ virtual machine sang container, ta có thể trừu tượng hóa hạ tầng thêm nữa: đó là vị trí của công nghệ serverless. Mô hình serverless computing cho phép lập trình viên tập trung triển khai business logic cho ứng dụng.

Tên gọi *serverless* có thể gây hiểu lầm. Dĩ nhiên là có máy chủ. Khác biệt là bạn không cần quản lý nó hay orchestrate việc deploy ứng dụng lên nó. Giờ đó là trách nhiệm của platform. Khi dùng orchestrator như Kubernetes, bạn vẫn phải tính đến cấp phát hạ tầng, capacity planning và scaling. Trái lại, serverless platform lo việc dựng hạ tầng bên dưới mà ứng dụng cần, gồm virtual machine, container và scale động.

Kiến trúc serverless thường gắn với function, nhưng nó gồm hai mô hình chính hay được dùng cùng nhau:

- *Backend as a Service* (BaaS): Trong mô hình này, ứng dụng dựa nhiều vào dịch vụ bên thứ ba do cloud provider cung cấp, như database, dịch vụ authentication và message queue. Trọng tâm là giảm chi phí phát triển và vận hành liên quan đến các dịch vụ backend. Lập trình viên có thể triển khai ứng dụng frontend (như single-page application hay ứng dụng di động) và chuyển phần lớn hoặc toàn bộ chức năng backend cho các BaaS vendor. Ví dụ, họ có thể dùng Okta để xác thực người dùng, Google Firebase để lưu dữ liệu và Amazon API Gateway để publish và quản lý REST API.
- *Function as a Service* (FaaS): Trong mô hình này, ứng dụng là stateless, được kích hoạt bởi event và do platform quản lý hoàn toàn. Trọng tâm là giảm chi phí deployment và vận hành liên quan đến orchestrate và scale ứng dụng. Lập trình viên triển khai business logic cho ứng dụng, platform lo phần còn lại. Ứng dụng serverless không nhất thiết phải triển khai bằng function mới được xếp vào loại đó. Có hai dạng dịch vụ FaaS chính. Một lựa chọn là dùng FaaS platform riêng của vendor, như AWS Lambda, Azure Functions hay Google Cloud Functions. Lựa chọn khác là chọn serverless platform dựa trên dự án mã nguồn mở, có thể chạy trên public cloud hoặc on premises, giải quyết các mối lo như vendor lock-in và thiếu quyền kiểm soát. Ví dụ về các dự án như vậy là Knative và Apache OpenWhisk. Knative cung cấp môi trường runtime serverless trên Kubernetes, như bạn sẽ thấy ở Chương 16. Nó được dùng làm nền tảng cho các serverless platform doanh nghiệp như VMware Tanzu Application Platform, RedHat OpenShift Serverless và Google Cloud Run.

Ứng dụng serverless thường hướng sự kiện (event-driven) và chỉ chạy khi có event cần xử lý, như HTTP request hay message. Event có thể đến từ bên ngoài hoặc do một function khác tạo ra. Ví dụ, một function có thể được kích hoạt mỗi khi có message được thêm vào queue, xử lý nó rồi kết thúc.

Khi không có gì để xử lý, serverless platform tắt mọi tài nguyên liên quan đến function, nên bạn thực sự chỉ trả tiền cho mức dùng thực tế. Ở các topology cloud native khác như CaaS hay PaaS, luôn có một máy chủ chạy 24/7. So với hệ thống truyền thống, chúng có lợi thế scale động, giảm số tài nguyên được cấp phát tại mỗi thời điểm. Tuy vậy, luôn có thứ gì đó đang chạy, và nó tốn chi phí. Trong mô hình serverless, tài nguyên chỉ được cấp phát khi cần. Nếu không có gì để xử lý, mọi thứ bị tắt. Đó là cái ta gọi là *scaling to zero* (scale về không), một trong những tính năng chính của serverless platform.

Ngoài tối ưu chi phí, công nghệ serverless còn chuyển thêm một số trách nhiệm từ ứng dụng sang platform. Đó có thể là lợi thế, vì cho phép lập trình viên chỉ tập trung vào business logic. Nhưng cũng cần cân nhắc bạn muốn có mức kiểm soát nào và sẽ xử lý vendor lock-in ra sao. Mỗi platform FaaS, và serverless nói chung, có tính năng và API riêng. Khi đã viết function cho một platform cụ thể, bạn không thể dễ dàng chuyển sang platform khác như với container. Với FaaS, bạn có thể phải đánh đổi nhiều hơn mọi cách tiếp cận khác: ưu tiên trách nhiệm và phạm vi, trả giá bằng quyền kiểm soát và tính portable. Đó là lý do Knative nhanh chóng phổ biến: nó được xây trên Kubernetes, nghĩa là bạn có thể dễ dàng chuyển workload serverless giữa các platform và vendor. Rốt cuộc, đó là chuyện trade-off.

### 1.7 Kiến trúc cho ứng dụng cloud native

Chúng ta đã đến bước cuối của hành trình định nghĩa cloud native, và tôi đã giới thiệu các đặc điểm chính mà ta sẽ dựa vào xuyên suốt cuốn sách. Ở mục trước, bạn đã làm quen với các topology cloud native chính, đặc biệt là container, đơn vị tính toán của chúng ta. Giờ hãy nhìn vào bên trong và khám phá một số nguyên tắc ở mức cao trong việc kiến trúc và thiết kế ứng dụng cloud native. Hình 1.12 cho thấy các khái niệm chính được đề cập trong mục này.

![Hình 1.12. Các thành phần kiến trúc cloud native](images/01-introduction-to-cloud-native/fig-13.png)

*Hình 1.12. Các thành phần kiến trúc cloud native*

#### 1.7.1 Từ kiến trúc nhiều tầng đến microservices và xa hơn

Hạ tầng IT luôn ảnh hưởng đến cách ứng dụng phần mềm được kiến trúc và thiết kế. Ban đầu, ứng dụng monolith được deploy trên các mainframe khổng lồ dưới dạng một thành phần duy nhất. Khi internet và PC trở nên phổ biến, ta bắt đầu thiết kế ứng dụng theo mô hình client/server. Kiến trúc nhiều tầng (multi-tiered), dựa trên mô hình đó, được dùng rộng rãi cho ứng dụng desktop và web, phân rã code thành các tầng presentation, business và data.

Khi độ phức tạp ứng dụng tăng và nhu cầu linh hoạt xuất hiện, người ta tìm ra những cách mới để phân rã code sâu hơn, và một phong cách kiến trúc mới bước lên sân khấu: microservices. Trong vài năm qua, phong cách này ngày càng phổ biến, và nhiều công ty quyết định refactor ứng dụng theo nó. Microservices thường được so sánh với ứng dụng monolith, như minh họa ở hình 1.13.

![Hình 1.13. Ứng dụng monolith và microservices. Kiến trúc monolith thường nhiều tầng. Microservices gồm các thành phần khác nhau có thể được deploy độc lập.](images/01-introduction-to-cloud-native/fig-14.png)

*Hình 1.13. Ứng dụng monolith và microservices. Kiến trúc monolith thường nhiều tầng. Microservices gồm các thành phần khác nhau có thể được deploy độc lập.*

Khác biệt chính nằm ở cách ứng dụng được phân rã. Ứng dụng monolith gắn với việc dùng ba tầng lớn. Trái lại, ứng dụng dựa trên microservice gắn với nhiều thành phần, mỗi thành phần chỉ triển khai một phần chức năng. Nhiều pattern đã được đề xuất để phân rã monolith thành microservices và xử lý độ phức tạp do có nhiều thành phần thay vì một.

> **Lưu ý**
>
> Sách này không viết về microservices, nên tôi sẽ không đi vào chi tiết. Nếu bạn quan tâm chủ đề này, có thể xem *Building Microservices*, ấn bản thứ hai, của Sam Newman (O’Reilly, 2021) và *Microservices Patterns* của Chris Richardson (Manning, 2018). Nếu muốn phân tích thiên về Spring hơn, bạn có thể tìm *Spring Microservices in Action*, ấn bản thứ hai, của John Carnell và Illary Huaylupo Sanchez (Manning, 2021) trong danh mục của Manning. Nếu bạn chưa quen với microservices, đừng lo. Không cần kiến thức đó để theo dõi cuốn sách này.

Sau nhiều năm nổi tiếng và những lần migrate thất bại, trong cộng đồng lập trình viên đã nổ ra các cuộc tranh luận gay gắt về tương lai của phong cách kiến trúc phổ biến này. Một số kỹ sư bắt đầu nói về *macroservices* nhằm giảm số thành phần, và do đó giảm độ phức tạp khi quản lý chúng. Thuật ngữ “macroservices” được Cindy Sridharan đề xuất một cách châm biếm, nhưng đã được ngành đón nhận và các công ty như Dropbox và Airbnb dùng để mô tả kiến trúc mới của họ.[16] Những người khác đề xuất phong cách kiến trúc *citadel* (thành trì), gồm một monolith trung tâm được bao quanh bởi các microservice. Lại có người ủng hộ việc quay về ứng dụng monolith dưới dạng modular monolith.

Cuối cùng, điều quan trọng là chọn kiến trúc mang lại giá trị cho khách hàng và doanh nghiệp. Đó là lý do ngay từ đầu ta phát triển ứng dụng. Mỗi phong cách kiến trúc có trường hợp sử dụng riêng. Không có viên đạn bạc hay giải pháp một cỡ vừa cho tất cả. Phần lớn trải nghiệm tiêu cực liên quan đến microservices là do các vấn đề khác, như module hóa code kém hay cơ cấu tổ chức không phù hợp. Không nên có cuộc chiến giữa monolith và microservices.

Trong sách này, tôi muốn chỉ cho bạn cách xây dựng ứng dụng cloud native bằng Spring và deploy chúng lên Kubernetes dưới dạng container. Ứng dụng cloud native là hệ thống phân tán, giống như microservices. Một số chủ đề thường được bàn trong ngữ cảnh microservices thực ra thuộc về mọi hệ thống phân tán, như routing và service discovery. Ứng dụng cloud native theo định nghĩa là loosely coupled, và đó cũng là đặc điểm của microservices.

Dù có một số khía cạnh tương đồng, điều thiết yếu là phải hiểu ứng dụng cloud native và microservices không giống nhau. Bạn hoàn toàn có thể dùng phong cách microservices cho ứng dụng cloud native. Nhiều lập trình viên làm vậy, nhưng đó không phải yêu cầu. Trong sách này, tôi sẽ dùng một phong cách kiến trúc có thể gọi là *service-based*. Có lẽ đó không phải cái tên bắt tai hay hào nhoáng, nhưng đủ cho mục đích của chúng ta. Ta sẽ làm việc với các service. Chúng có thể có kích thước bất kỳ và đóng gói logic theo những nguyên tắc khác nhau. Điều đó không quan trọng. Điều ta muốn là thiết kế service phù hợp với nhu cầu phát triển, tổ chức và kinh doanh của mình.

#### 1.7.2 Kiến trúc service-based cho ứng dụng cloud native

Xuyên suốt cuốn sách, chúng ta sẽ thiết kế và xây dựng ứng dụng cloud native theo kiến trúc service-based.

Đơn vị công việc trung tâm sẽ là service có thể tương tác với các service khác theo nhiều cách. Dùng cách phân biệt do Cornelia Davis đề xuất trong cuốn *Cloud Native Patterns* (Manning, 2019), ta xác định được hai yếu tố của kiến trúc: service và interaction.

- *Service*: Một thành phần cung cấp một loại dịch vụ nào đó cho thành phần khác
- *Interaction*: Sự giao tiếp giữa các service với nhau để hoàn thành yêu cầu của hệ thống

Service là các thành phần khá tổng quát: chúng có thể là bất cứ thứ gì. Ta có thể phân loại chúng theo việc có lưu loại state nào hay không, phân biệt giữa *application service* (stateless) và *data service* (stateful).

Hình 1.14 cho thấy các yếu tố của một kiến trúc cloud native. Một ứng dụng dùng để quản lý kho sách của thư viện là một application service. Một database PostgreSQL dùng để lưu thông tin sách là một data service.

![Hình 1.14. Kiến trúc service-based cho ứng dụng cloud native. Các yếu tố chính là service (application hoặc data) tương tác với nhau theo nhiều cách.](images/01-introduction-to-cloud-native/fig-15.png)

*Hình 1.14. Kiến trúc service-based cho ứng dụng cloud native. Các yếu tố chính là service (application hoặc data) tương tác với nhau theo nhiều cách.*

*APPLICATION SERVICE*

Application service là stateless và chịu trách nhiệm triển khai mọi loại logic. Chúng không phải tuân theo các quy tắc cụ thể như microservices, miễn là thể hiện đủ các thuộc tính cloud native bạn đã học ở phần trước của chương.

Điều tối quan trọng là bạn thiết kế mỗi service với loose coupling và high cohesion trong đầu. Các service nên độc lập nhất có thể. Hệ thống phân tán rất phức tạp, nên bạn cần đặc biệt cẩn thận trong giai đoạn thiết kế. Tăng số service dẫn đến tăng số vấn đề.

Có lẽ bạn sẽ tự phát triển và bảo trì phần lớn application service trong hệ thống, nhưng cũng có thể dùng một số service do cloud provider cung cấp, như dịch vụ authentication hay thanh toán.

*DATA SERVICE*

Data service là stateful và chịu trách nhiệm lưu mọi loại state. *State* là tất cả những gì cần được bảo toàn khi tắt một service hay khởi chạy instance mới.

Data service có thể là database quan hệ như PostgreSQL, key/value store như Redis, hay message broker như RabbitMQ. Bạn có thể tự quản lý các service này. Làm vậy khó hơn quản lý ứng dụng cloud native do cần storage để lưu state, nhưng bạn có nhiều quyền kiểm soát hơn đối với dữ liệu của mình. Lựa chọn khác là dùng data service do cloud provider cung cấp, khi đó nhà cung cấp chịu trách nhiệm quản lý mọi mối quan tâm liên quan đến storage, resilience, scalability và hiệu năng. Trong trường hợp này, bạn có thể tận dụng nhiều data service được xây dựng riêng cho cloud, như Amazon DynamoDB, Azure Cosmos DB và Google BigQuery.

Data service cloud native là một chủ đề hấp dẫn, nhưng trong sách này ta chủ yếu làm việc với ứng dụng. Các mối quan tâm liên quan đến dữ liệu như clustering, replication, consistency và distributed transaction sẽ không được trình bày quá chi tiết. Tôi rất muốn, nhưng chúng xứng đáng có một cuốn sách riêng để được đề cập đầy đủ.

*INTERACTION*

Các service cloud native giao tiếp với nhau để đáp ứng yêu cầu của hệ thống. Cách giao tiếp diễn ra sẽ ảnh hưởng đến các thuộc tính tổng thể của hệ thống. Ví dụ, chọn pattern request/response (lời gọi HTTP đồng bộ) thay vì cách tiếp cận dựa trên event (message truyền qua RabbitMQ) sẽ cho mức resilience khác nhau của ứng dụng. Trong sách này, chúng ta sẽ dùng nhiều loại interaction, học sự khác nhau giữa chúng và xem khi nào dùng cách nào.

### Tóm tắt

- Ứng dụng cloud native là các hệ thống phân tán ở mức độ cao, được thiết kế riêng cho cloud và sống trên đó.
- Cloud là hạ tầng IT được cung cấp như hàng hóa phổ thông dưới dạng tài nguyên tính toán, lưu trữ và mạng.
- Trên cloud, người dùng chỉ trả tiền cho tài nguyên thực sự sử dụng.
- Cloud platform cung cấp dịch vụ ở các mức abstraction khác nhau: hạ tầng (IaaS), container (CaaS), platform (PaaS), function (FaaS) hoặc phần mềm (SaaS).
- Ứng dụng cloud native scale được theo chiều ngang, loosely coupled, cohesion cao, chịu được lỗi, quản trị được và quan sát được.
- Phát triển cloud native được hỗ trợ bởi tự động hóa, continuous delivery và DevOps.
- Continuous delivery là một thực hành kỹ thuật toàn diện để giao phần mềm chất lượng cao một cách nhanh chóng, đáng tin cậy và an toàn.
- DevOps là văn hóa cho phép các vai trò khác nhau cộng tác để cùng mang lại giá trị kinh doanh.
- Doanh nghiệp hiện đại đi theo cloud native để tạo ra phần mềm có thể giao nhanh, scale động theo nhu cầu, luôn sẵn sàng và resilient trước sự cố, đồng thời tối ưu chi phí.
- Container (như Docker container) có thể được dùng làm đơn vị tính toán khi thiết kế hệ thống cloud native. Chúng nhẹ hơn virtual machine, mang lại tính portable, immutability và linh hoạt.
- Các platform chuyên dụng (như Kubernetes) cung cấp dịch vụ quản lý container mà không cần trực tiếp xử lý các tầng bên dưới. Chúng cung cấp container orchestration, quản lý cluster, dịch vụ mạng và scheduling.
- Serverless computing là mô hình trong đó platform (như Knative) quản lý máy chủ và hạ tầng bên dưới, còn lập trình viên chỉ tập trung vào business logic. Chức năng backend được cung cấp trên cơ sở trả theo mức dùng để tối ưu chi phí.
- Có thể dùng kiến trúc microservices để xây dựng ứng dụng cloud native, nhưng đó không phải yêu cầu.
- Để thiết kế ứng dụng cloud native, chúng ta sẽ dùng phong cách service-based, đặc trưng bởi các service và interaction giữa chúng.
- Service cloud native có thể được phân loại thành application service (stateless) và data service (stateful).

**Chú thích**

[1] P. Fremantle, “Cloud Native”, *Paul Fremantle’s Blog*, May 28, 2010, http://mng.bz/Vy1G.

[2] Cloud Native Computing Foundation, “CNCF Cloud Native Definition v1.0,” http://mng.bz/de1w.

[3] NIST, “The NIST Definition of Cloud Computing,” SP 800-145, September 2011, http://mng.bz/rnWy.

[4] N.R. Herbst, S. Kounev, and R. Reussner, “Elasticity in Cloud Computing: What it is, and What it is Not,” in *Proceedings of the 10th International Conference on Autonomic Computing (ICAC 2013)*, http://mng.bz/BZm2.

[5] C. Davis, “Realizing Software Reliability in the Face of Infrastructure Instability,” in *IEEE Cloud Computing* 4, 5, pp. 34-40, September/October 2017.

[6] D.L. Parnas, “On the criteria to be used in decomposing systems into modules,” *Communications of the ACM* 15, 12 (December 1972), 1053-1058, http://mng.bz/gwOl.

[7] J.E. Blyler, “Heuristics for resilience—A richer metric than reliability,” *2016 IEEE International Symposium on Systems Engineering (ISSE)*, 2016, pp. 1-4.

[8] A. Avižienis, J. Laprie, and B. Randell, “Fundamental Concepts of Dependability,” 2001, http://mng.bz/e7ez.

[9] A. Asta, “Observability at Twitter: technical overview, part 1,” March 18, 2016, http://mng.bz/pO8G.

[10] M. Fowler, “Infrastructure As Code,” March 1, 2016, https://martinfowler.com/bliki/InfrastructureAsCode.html.

[11] M. Fowler, “Continuous Delivery,” May 30, 2013, http://mng.bz/lRWo.

[12] M. Fowler, “Continuous Integration Certification,” January 18, 2017, http://mng.bz/xM4X.

[13] K. Mugrage, “My definition of DevOps,” December 8, 2020, http://mng.bz/AVox.

[14] J. Barr, “ACM Queue: Interview with Amazon’s Werner Vogels,” *AWS News Blog*, May 16, 2006, [http://mng .bz/ZpqA](http://mng.bz/ZpqA).

[15] N. Kratzke and R. Peinl, “ClouNS—a Cloud-Native Application Reference Model for Enterprise Architects,” *2016 IEEE 20th International Enterprise Distributed Object Computing Workshop (EDOCW)*, 2016, pp. 1-10, doi: 10.1109/EDOCW.2016.7584353.

[16] C. Sridharan, May 15, 2022, http://mng.bz/YG5N.
