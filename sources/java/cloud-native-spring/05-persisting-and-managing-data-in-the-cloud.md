# Chương 5. Lưu trữ và quản lý dữ liệu trên cloud

Chương này gồm các nội dung

- Hiểu về database trong một hệ thống cloud native
- Triển khai data persistence với Spring Data JDBC
- Test data persistence với Spring Boot và Testcontainers
- Quản lý database trong production bằng Flyway

Ở Chương 1, tôi đã phân biệt application service và data service trong một hệ thống cloud native. Cho đến giờ, chúng ta mới làm việc với application service, vốn nên là stateless để hoạt động tốt trong môi trường cloud. Tuy nhiên, hầu hết ứng dụng đều vô dụng nếu không lưu state hay dữ liệu ở đâu đó. Ví dụ, ứng dụng Catalog Service mà chúng ta xây dựng ở Chương 3 không có cơ chế lưu trữ bền vững nào, nên bạn không thể thực sự dùng nó để quản lý một danh mục sách. Một khi bạn tắt nó, mọi cuốn sách đã thêm vào danh mục đều biến mất. Hệ quả của việc stateful là bạn thậm chí không thể scale ứng dụng theo chiều ngang.

*State* là tất cả những gì cần được giữ lại khi bạn tắt một service và khởi động một instance mới. Data service là các thành phần stateful của một hệ thống. Chẳng hạn, đó có thể là các data store như PostgreSQL, Cassandra và Redis, hoặc các hệ thống messaging như RabbitMQ và Apache Kafka.

Chương này sẽ giới thiệu database cho hệ thống cloud native và những khía cạnh chính của việc lưu trữ dữ liệu trên cloud. Chúng ta sẽ dựa vào Docker để chạy PostgreSQL ở môi trường local, còn trong production sẽ thay nó bằng một managed service do cloud platform cung cấp. Sau đó, ta sẽ thêm một tầng data persistence vào Catalog Service bằng Spring Data JDBC. Cuối cùng, tôi sẽ đề cập một số mối quan tâm thường gặp khi quản lý và phát triển database trong production bằng Flyway.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong các thư mục Chapter05/05-begin, Chapter05/05-intermediate và Chapter05/05-end trên GitHub, chứa trạng thái ban đầu, trung gian và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 5.1 Database cho hệ thống cloud native

Dữ liệu có thể được lưu theo nhiều cách. Theo truyền thống, có lẽ bạn sẽ dùng một máy chủ database khổng lồ duy nhất để chứa càng nhiều càng tốt, vì xin một máy mới vừa tốn kém vừa mất thời gian. Tùy quy trình của tổ chức, một việc như vậy có thể mất từ vài ngày đến vài tháng. Trên cloud thì không.

Cloud cung cấp các tính năng provisioning co giãn, tự phục vụ và theo yêu cầu, những động lực mạnh mẽ để chuyển data service của bạn lên đó. Với mỗi ứng dụng cloud native bạn thiết kế, bạn nên cân nhắc loại lưu trữ phù hợp nhất cho dữ liệu mà nó sẽ tạo ra. Rồi cloud platform nên cho phép bạn provision nó qua API hoặc giao diện đồ họa. Một việc trước đây rất tốn thời gian nay chỉ cần vài phút. Ví dụ, deploy một instance máy chủ database PostgreSQL trên Azure chỉ đơn giản là chạy lệnh `az postgres server create`.

Ứng dụng cloud native được thiết kế để stateless do bản chất của chính cloud. Đó là một hạ tầng động, nơi các computing node có thể trải rộng trên nhiều cluster, khu vực địa lý và cloud khác nhau. Vấn đề của ứng dụng lưu state là rõ ràng. Làm sao state có thể sống sót trong một môi trường phân tán và biến động như vậy? Đó là lý do chúng ta muốn giữ cho ứng dụng stateless.

Thế nhưng, chúng ta vẫn cần có statefulness trên cloud. Phần này sẽ trình bày các thách thức của data service và việc quản lý persistence trên cloud, đồng thời mô tả các lựa chọn của bạn, tùy vào việc bạn muốn tự quản lý data service hay dựa vào dịch vụ của nhà cung cấp cloud. Sau đó, tôi sẽ hướng dẫn bạn dựng một instance database PostgreSQL dưới dạng container cho môi trường local.

#### 5.1.1 Data service trên cloud

Data service là các thành phần trong kiến trúc cloud native được thiết kế để stateful. Bằng cách thiết kế ứng dụng stateless, bạn có thể giới hạn các thách thức về lưu trữ trên cloud vào một số ít thành phần đó.

Theo truyền thống, việc lưu trữ do kỹ sư vận hành và database administrator đảm nhận. Nhưng cloud và các thực hành DevOps cho phép lập trình viên tự chọn data service phù hợp nhất với yêu cầu của ứng dụng và deploy nó theo cùng cách tiếp cận dùng cho ứng dụng cloud native. Các chuyên gia như database administrator được tham vấn để khai thác tối đa công nghệ mà lập trình viên đã chọn, xử lý các khía cạnh như hiệu năng, bảo mật và hiệu quả. Tuy vậy, mục tiêu là cung cấp dịch vụ lưu trữ và dữ liệu theo yêu cầu, giống như với ứng dụng cloud native, và cấu hình chúng theo kiểu tự phục vụ.

Sự khác biệt giữa application service và data service cũng có thể được hình dung theo ba khối xây dựng cơ bản của hạ tầng cloud: compute, storage và network. Như hình 5.1 cho thấy, application service dùng tài nguyên compute và network vì chúng stateless. Ngược lại, data service là stateful và cần storage để lưu state.

![Hình 5.1. Application service stateless chỉ dùng compute và network, data service stateful còn cần storage](images/05-persisting-and-managing-data-in-the-cloud/fig-01.png)

*Hình 5.1. Application service (stateless) chỉ dùng tài nguyên compute và network trong hạ tầng cloud. Data service (stateful) còn cần thêm storage.*

Hãy xem các thách thức của data service trong môi trường cloud. Chúng ta cũng sẽ tìm hiểu các nhóm data service chính, từ đó bạn có thể chọn giải pháp phù hợp nhất cho ứng dụng của mình.

*THÁCH THỨC VỚI DATA SERVICE*

Data service trong hệ thống cloud native thường là các thành phần có sẵn như database và message broker. Có một vài thuộc tính bạn nên cân nhắc để bảo đảm chọn được công nghệ phù hợp nhất.

- *Scalability*: Ứng dụng cloud native có thể scale in và scale out một cách linh động. Data service cũng không khác: chúng nên scale để thích ứng với workload tăng hay giảm. Thách thức mới là vừa scale vừa bảo đảm truy cập an toàn đến kho dữ liệu. Lượng dữ liệu chạy qua một hệ thống trên cloud lớn hơn bao giờ hết và có thể tăng đột biến, vì vậy data service nên hỗ trợ khả năng workload tăng lên và phải resilient.
- *Resilience*: Cũng như ứng dụng cloud native, data service nên resilient trước sự cố. Khía cạnh mới ở đây là dữ liệu được lưu bằng một công nghệ lưu trữ cụ thể cũng phải resilient. Một trong những chiến lược then chốt để dữ liệu resilient và tránh mất dữ liệu là nhân bản. Replicate dữ liệu qua các cluster và vùng địa lý khác nhau làm nó resilient hơn nữa, nhưng phải trả giá. Các data service như relational database cho phép replication mà vẫn bảo đảm tính nhất quán dữ liệu. Những loại khác, như một số non-relational database, mang lại mức resilience cao nhưng không phải lúc nào cũng bảo đảm được tính nhất quán (chúng cung cấp cái gọi là *eventual consistency*).
- *Hiệu năng*: Cách dữ liệu được nhân bản có thể ảnh hưởng đến hiệu năng, vốn còn bị giới hạn bởi I/O access latency của công nghệ lưu trữ cụ thể và network latency. Vị trí đặt storage so với các data service phụ thuộc vào nó trở nên quan trọng. Đây là mối quan tâm ta chưa gặp với ứng dụng cloud native.
- *Compliance*: Bạn có thể gặp thách thức compliance với data service nhiều hơn với ứng dụng cloud native. Dữ liệu được lưu trữ thường mang tính sống còn với doanh nghiệp và thường chứa thông tin được bảo vệ bởi các luật, quy định hoặc thỏa thuận cụ thể với khách hàng về cách quản lý. Ví dụ, khi xử lý thông tin cá nhân và nhạy cảm, điều tối quan trọng là bạn quản lý dữ liệu theo đúng luật về quyền riêng tư. Ở châu Âu, điều đó có nghĩa là tuân theo General Data Protection Regulation (GDPR). Ở California, có California Consumer Privacy Act (CCPA). Trong các lĩnh vực khác, còn những luật khác được áp dụng. Chẳng hạn, dữ liệu y tế ở Hoa Kỳ phải được xử lý tuân theo Health Insurance Portability and Accountability Act (HIPAA). Cả cloud native storage lẫn nhà cung cấp cloud đều phải tuân thủ mọi luật hoặc thỏa thuận mà bạn buộc phải tôn trọng. Vì thách thức này, một số tổ chức xử lý dữ liệu rất nhạy cảm, như cơ sở y tế và ngân hàng, thích dùng một loại cloud native storage on premises để kiểm soát việc quản lý dữ liệu tốt hơn và bảo đảm tuân thủ các quy định liên quan.

*CÁC NHÓM DATA SERVICE*

Data service có thể được phân loại dựa trên ai chịu trách nhiệm về chúng: nhà cung cấp cloud hay bạn. Nhà cung cấp cloud có nhiều dịch vụ dữ liệu, giải quyết mọi thách thức chính của cloud native storage.

Bạn có thể tìm thấy các dịch vụ chuẩn công nghiệp như PostgreSQL, Redis và MariaDB. Một số nhà cung cấp cloud thậm chí còn cung cấp các cải tiến trên nền chúng, được tối ưu cho scalability, availability, hiệu năng và bảo mật. Ví dụ, nếu cần một relational database, bạn có thể dùng Amazon Relational Database Service (RDS), Azure Database hoặc Google Cloud SQL. Nhà cung cấp cloud cũng đưa ra những loại data service mới được xây dựng riêng cho cloud, với API độc quyền của riêng họ. Chẳng hạn, Google BigQuery là giải pháp data warehouse serverless đặc biệt chú trọng scalability cao. Một ví dụ khác là non-relational database cực nhanh Cosmos DB do Azure cung cấp.

Lựa chọn còn lại là tự quản lý data service, làm tăng độ phức tạp cho bạn nhưng cho bạn nhiều quyền kiểm soát giải pháp hơn. Bạn có thể chọn cách thiết lập truyền thống hơn dựa trên virtual machine, hoặc dùng container và tận dụng những bài học đã có khi quản lý ứng dụng cloud native. Dùng container cho phép bạn quản lý mọi service trong hệ thống qua một giao diện thống nhất, như Kubernetes, xử lý cả tài nguyên compute lẫn storage và giảm chi phí. Hình 5.2 minh họa các nhóm data service trên cloud.

![Hình 5.2. Data service có thể do bạn hoặc do nhà cung cấp cloud quản lý](images/05-persisting-and-managing-data-in-the-cloud/fig-02.png)

*Hình 5.2. Data service có thể do bạn quản lý (dưới dạng container hoặc trên virtual machine) hoặc do nhà cung cấp cloud quản lý. Trong trường hợp đầu, bạn có thể dùng các dịch vụ truyền thống hơn; trong trường hợp sau, bạn còn có thể truy cập nhiều dịch vụ được nhà cung cấp xây dựng riêng cho cloud.*

> **Lưu ý**
>
> Khi chọn tự chạy và quản lý một data service (dù là virtual machine hay container trên Kubernetes), một quyết định thiết yếu khác là bạn sẽ dùng loại storage nào. Local persistence storage? Remote persistence storage? Chủ đề cloud native storage rất hấp dẫn, nhưng nằm ngoài phạm vi cuốn sách này. Nếu muốn tìm hiểu thêm, tôi khuyên bạn xem mục Cloud Native Storage trong CNCF Cloud Native Interactive Landscape ([https://landscape.cncf.io](https://landscape.cncf.io/)).

Phần sau sẽ tập trung vào relational database và hướng dẫn bạn dựng một container PostgreSQL cho môi trường local.

#### 5.1.2 Chạy PostgreSQL dưới dạng container

Với ứng dụng Catalog Service, chúng ta sẽ dùng một relational database, PostgreSQL, để lưu dữ liệu về các cuốn sách trong danh mục ([www.postgresql.org](http://www.postgresql.org/)). PostgreSQL là database mã nguồn mở phổ biến với độ tin cậy, độ bền vững và hiệu năng cao, hỗ trợ cả dữ liệu relational lẫn non-relational. Hầu hết nhà cung cấp cloud đều cung cấp PostgreSQL dưới dạng managed service, giúp bạn khỏi phải tự xử lý các vấn đề như high availability, resilience và persistent storage. Ví dụ có Azure Database for PostgreSQL, Amazon RDS for PostgreSQL, Google Cloud SQL for PostgreSQL, Alibaba Cloud ApsaraDB RDS for PostgreSQL và DigitalOcean PostgreSQL.

Ở phần sau của sách, chúng ta sẽ deploy hệ thống Polar Bookshop lên một Kubernetes cluster do nhà cung cấp cloud quản lý, và tôi sẽ chỉ cho bạn cách dùng dịch vụ managed PostgreSQL của họ. Bạn sẽ muốn bảo đảm environment parity, như phương pháp luận 15-Factor khuyến nghị, nên bạn cũng sẽ dùng PostgreSQL khi phát triển. Docker giúp việc chạy database ở local dễ hơn bao giờ hết, vì vậy tôi sẽ chỉ cho bạn cách chạy PostgreSQL dưới dạng container trên máy local.

Ở Chương 2, bạn đã thử Docker lần đầu với ứng dụng Catalog Service. Chạy PostgreSQL dưới dạng container cũng không khác. Hãy bảo đảm Docker Engine đang chạy, mở một cửa sổ Terminal và chạy lệnh sau:

```bash
$ docker run -d \
    --name polar-postgres \  ❶
    -e POSTGRES_USER=user \  ❷
    -e POSTGRES_PASSWORD=password \  ❸
    -e POSTGRES_DB=polardb_catalog \  ❹
    -p 5432:5432 \  ❺
    postgres:14.4  ❻
```

❶ Tên của container

❷ Định nghĩa username cho người dùng admin

❸ Định nghĩa password cho người dùng admin

❹ Định nghĩa tên database sẽ được tạo

❺ Expose database ra port 5432 trên máy của bạn

❻ Container image PostgreSQL được pull từ Docker Hub

So với cách bạn chạy container Catalog Service, bạn sẽ thấy vài yếu tố mới. Thứ nhất, Docker image mà bạn dùng để chạy container (`postgres:14.4`) không phải do bạn tạo: nó được pull từ container registry Docker Hub (được cấu hình mặc định khi bạn cài Docker). Điều mới thứ hai là truyền environment variable làm tham số cho container. PostgreSQL chấp nhận một số environment variable được dùng trong lúc tạo container để cấu hình database.

> **Lưu ý**
>
> Trong sách này, tôi sẽ không đề cập cách cấu hình storage trong Docker (*volume*). Điều này nghĩa là toàn bộ dữ liệu lưu trong container PostgreSQL local sẽ mất khi bạn xóa container. Với chủ đề của chương này, điều đó nghe có vẻ trái trực giác, nhưng mọi vấn đề liên quan đến storage trong production sẽ do nhà cung cấp cloud xử lý, nên bạn không phải tự lo. Tuy nhiên, nếu cần thêm persistent storage cho container local, bạn có thể đọc cách dùng volume trong tài liệu chính thức của Docker ([https://docs.docker.com](https://docs.docker.com/)).

Trong phần tiếp theo, bạn sẽ thấy cách thêm data persistence vào ứng dụng Spring Boot bằng Spring Data JDBC và PostgreSQL.

> **Lưu ý**
>
> Nếu cần, bạn có thể dừng container bằng `docker stop polar-postgres` và khởi động lại bằng `docker start polar-postgres`. Nếu muốn làm lại từ đầu, bạn có thể xóa container bằng `docker rm -fv polar-postgres` rồi tạo lại bằng lệnh `docker run` ở trên.

### 5.2 Data persistence với Spring Data JDBC

Spring hỗ trợ rất nhiều công nghệ data persistence thông qua dự án Spring Data, gồm các module chuyên biệt cho relational database (JDBC, JPA, R2DBC) và non-relational database (Cassandra, Redis, Neo4J, MongoDB, v.v.). Spring Data cung cấp các abstraction và pattern chung, giúp bạn dễ dàng làm quen giữa các module khác nhau. Phần này tập trung vào relational database, nhưng những điểm chính trong tương tác giữa ứng dụng dùng Spring Data và database (thể hiện ở hình 5.3) áp dụng cho tất cả.

![Hình 5.3. Driver cấu hình kết nối giữa ứng dụng và database, entity được lưu và truy xuất qua repository](images/05-persisting-and-managing-data-in-the-cloud/fig-03.png)

*Hình 5.3. Driver cấu hình kết nối giữa ứng dụng và database. Entity biểu diễn các domain object và có thể được lưu, truy xuất thông qua repository.*

Các thành phần chính trong tương tác ở hình 5.3 là database driver, entity và repository:

- *Database driver*: Thành phần cung cấp khả năng tích hợp với một database cụ thể (thông qua *connection factory*). Với relational database, bạn có thể dùng JDBC driver (Java Database Connectivity API) trong ứng dụng imperative/blocking hoặc R2DBC driver trong ứng dụng reactive/non-blocking. Với non-relational database, mỗi hãng có giải pháp riêng.
- *Entity*: Domain object được lưu trong database. Chúng phải chứa một field để định danh duy nhất từng instance (một *primary key*) và có thể dùng các annotation chuyên dụng để cấu hình ánh xạ giữa Java object và các bản ghi database.
- *Repository*: Abstraction dùng để lưu và truy xuất dữ liệu. Spring Data cung cấp các implementation cơ bản, được mỗi module mở rộng thêm để cung cấp các tính năng riêng cho database đang dùng.

Phần này sẽ chỉ cho bạn cách dùng Spring Data JDBC để thêm data persistence vào một ứng dụng Spring Boot như Catalog Service. Bạn sẽ cấu hình connection pool để tương tác với database PostgreSQL qua JDBC driver, định nghĩa các entity cần lưu, dùng repository để truy cập dữ liệu và làm việc với transaction. Hình 5.4 cho thấy kiến trúc Polar Bookshop sẽ trông ra sao ở cuối chương này.

![Hình 5.4. Ứng dụng Catalog Service dùng database PostgreSQL để lưu dữ liệu sách](images/05-persisting-and-managing-data-in-the-cloud/fig-04.png)

*Hình 5.4. Ứng dụng Catalog Service dùng database PostgreSQL để lưu dữ liệu sách.*

> **Spring Data JDBC hay Spring Data JPA?**
>
> Spring Data cung cấp hai lựa chọn chính để tích hợp ứng dụng với relational database qua JDBC driver: Spring Data JDBC và Spring Data JPA. Chọn cái nào trong hai? Như mọi khi, câu trả lời là tùy vào yêu cầu và bối cảnh cụ thể của bạn.
>
> Spring Data JPA (https://spring.io/projects/spring-data-jpa) là module được dùng nhiều nhất trong dự án Spring Data. Nó dựa trên Java Persistence API (JPA), một đặc tả chuẩn có trong Jakarta EE (trước đây gọi là Java EE). Hibernate là implementation phổ biến nhất. Đó là một framework object-relational mapping (ORM) vững chắc và đã qua thử thách để quản lý data persistence trong ứng dụng Java. Hibernate có nhiều tính năng hữu ích, nhưng cũng là một framework phức tạp. Nếu không nắm các khía cạnh như persistence context, lazy loading, dirty checking hay session, bạn có thể gặp những vấn đề khó debug nếu không thật quen thuộc với JPA và Hibernate. Khi đã hiểu framework hơn, bạn sẽ thấy Spring Data JPA đơn giản hóa mọi thứ và tăng năng suất nhiều đến mức nào. Để tìm hiểu thêm về JPA và Hibernate, bạn có thể đọc *High-Performance Java Persistence and SQL* của Vlad Mihalcea ([https://vladmihalcea.com](https://vladmihalcea.com/)) và *Java Persistence with Spring Data and Hibernate* của Cătălin Tudose (Manning, 2022).
>
> Spring Data JDBC (https://spring.io/projects/spring-data-jdbc) là thành viên mới hơn của gia đình Spring Data. Nó tích hợp với relational database theo các khái niệm domain-driven design (DDD) như aggregate, aggregate root và repository. Nó nhẹ, đơn giản hơn và là lựa chọn rất tốt cho microservices, nơi domain thường được định nghĩa thành các bounded context (một khái niệm DDD khác). Nó cho lập trình viên nhiều quyền kiểm soát hơn đối với câu truy vấn SQL và cho phép dùng entity immutable. Là phương án đơn giản hơn so với Spring Data JPA, nó không phải thứ thay thế được nguyên xi trong mọi tình huống, vì không cung cấp đủ mọi tính năng của JPA. Tôi khuyên bạn học cả hai, cân nhắc yêu cầu của mình, rồi quyết định module nào hợp với tình huống cụ thể hơn.
>
> Tôi chọn trình bày Spring Data JDBC ở đây vì nó phù hợp với ứng dụng cloud native và đơn giản. Nhờ các abstraction và pattern chung của Spring Data, bạn có thể dễ dàng chuyển một dự án từ Spring Data JDBC sang Spring Data JPA. Trong các phần sau, tôi sẽ chỉ ra những khác biệt chính giữa hai bên để cung cấp cho bạn đủ thông tin nếu muốn thử triển khai cùng những yêu cầu đó bằng Spring Data JPA. Trong code repository đi kèm sách, bạn cũng sẽ thấy phiên bản JPA của Catalog Service để tham khảo (Chapter05/05-end/catalog-service-jpa).

#### 5.2.1 Kết nối database bằng JDBC

Hãy bắt đầu triển khai tầng data persistence cho ứng dụng Catalog Service. Tối thiểu, bạn cần import module Spring Data cho database cụ thể muốn dùng và, nếu cần, cả database driver. Vì Spring Data JDBC hỗ trợ nhiều relational database khác nhau, bạn cần khai báo tường minh dependency cho database driver cụ thể muốn dùng.

Bạn có thể thêm hai dependency mới vào file build.gradle của dự án Catalog Service (catalog-service). Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 5.1 Thêm dependency cho Spring Data JDBC vào Catalog Service**

```groovy
dependencies {
  ...
  implementation 'org.springframework.boot:spring-boot-starter-data-jdbc'
  runtimeOnly 'org.postgresql:postgresql'
}
```

Đây là các dependency chính:

- *Spring Data JDBC* (`org.springframework.boot:spring-boot-starter-data-jdbc`): Cung cấp các library cần thiết để lưu dữ liệu vào relational database bằng Spring Data và JDBC.
- *PostgreSQL* (`org.postgresql:postgresql`): Cung cấp JDBC driver cho phép ứng dụng kết nối đến database PostgreSQL.

Database PostgreSQL là một backing service của ứng dụng Catalog Service. Do đó, nó nên được xử lý như một attached resource theo phương pháp luận 15-factor. Việc gắn kết được thực hiện qua resource binding, mà với PostgreSQL gồm những thứ sau:

- Một URL để xác định dùng driver nào, tìm máy chủ database ở đâu và kết nối ứng dụng tới database nào
- Username và password để thiết lập kết nối với database được chỉ định

Nhờ Spring Boot, bạn có thể cung cấp các giá trị đó dưới dạng configuration property. Điều này nghĩa là bạn có thể dễ dàng thay database được gắn bằng cách đổi các giá trị của resource binding.

Mở file application.yml của dự án Catalog Service và thêm các property để cấu hình kết nối với PostgreSQL. Các giá trị đó chính là những giá trị bạn đã định nghĩa trước đó làm environment variable khi tạo container PostgreSQL.

**Listing 5.2 Cấu hình kết nối database bằng JDBC**

```yaml
spring:
  datasource:  ❶
    username: user
    password: password
    url: jdbc:postgresql://localhost:5432/polardb_catalog
```

❶ Thông tin đăng nhập của người dùng có quyền truy cập database đã cho và một JDBC URL để xác định bạn muốn thiết lập kết nối với database nào

Mở và đóng kết nối database là những thao tác khá tốn kém, nên bạn không muốn làm vậy mỗi lần ứng dụng truy cập dữ liệu. Giải pháp là *connection pooling*: ứng dụng thiết lập sẵn một số kết nối với database và tái sử dụng chúng, thay vì tạo mới cho mỗi thao tác truy cập dữ liệu. Đây là một tối ưu hiệu năng đáng kể.

Spring Boot dùng HikariCP cho connection pooling, và bạn có thể cấu hình nó từ file application.yml. Bạn nên cấu hình ít nhất connection timeout (`spring.datasource.hikari.connection-timeout`) và số kết nối tối đa trong pool (`spring.datasource.hikari.maximum-pool-size`), vì cả hai đều ảnh hưởng đến resilience và hiệu năng của ứng dụng. Như bạn đã thấy với thread pool của Tomcat, nhiều yếu tố ảnh hưởng đến việc nên dùng giá trị nào. Để làm điểm khởi đầu, bạn có thể tham khảo phân tích của HikariCP về kích thước pool (https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing).

**Listing 5.3 Cấu hình connection pool để tương tác với database**

```yaml
spring:
  datasource:
    username: user
    password: password
    url: jdbc:postgresql://localhost:5432/polardb_catalog
    hikari:
      connection-timeout: 2000  ❶
      maximum-pool-size: 5  ❷
```

❶ Thời gian tối đa (ms) chờ lấy một kết nối từ pool

❷ Số kết nối tối đa HikariCP sẽ giữ trong pool

Giờ bạn đã kết nối ứng dụng Spring Boot với database PostgreSQL, bạn có thể tiếp tục định nghĩa dữ liệu nào cần lưu.

#### 5.2.2 Định nghĩa persistent entity với Spring Data

Trong Catalog Service, bạn đã có record `Book` biểu diễn một domain entity của ứng dụng. Tùy business domain và độ phức tạp của nó, bạn có thể muốn tách domain entity khỏi persistent entity, khiến tầng domain hoàn toàn độc lập với tầng persistence. Nếu muốn tìm hiểu cách mô hình hóa trường hợp đó, tôi khuyên bạn tham khảo các nguyên tắc domain-driven design và hexagonal architecture.

Trong trường hợp này, business domain khá đơn giản, nên chúng ta sẽ cập nhật record `Book` để nó đồng thời là persistent entity.

*BIẾN MỘT DOMAIN CLASS THÀNH PERSISTENT*

Spring Data JDBC khuyến khích làm việc với entity immutable. Dùng Java record để mô hình hóa entity là lựa chọn rất tốt, vì chúng immutable ngay từ thiết kế và có constructor nhận đủ tham số (all-args constructor) để framework dùng khi tạo object.

Một persistent entity phải có một field đóng vai trò định danh cho object, sẽ được chuyển thành primary key trong database. Bạn có thể đánh dấu một field làm định danh bằng annotation `@Id` (trong package `org.springframework.data.annotation`). Database chịu trách nhiệm tự động sinh định danh duy nhất cho mỗi object được tạo.

> **Lưu ý**
>
> Sách được định danh duy nhất bằng ISBN, có thể gọi là *natural key* (hay *business key*) của domain entity. Ta có thể quyết định dùng nó làm luôn primary key hoặc đưa vào một *technical key* (hay *surrogate key*). Cả hai cách đều có ưu và nhược điểm. Tôi chọn dùng technical key để dễ quản lý hơn và để tách các mối quan tâm của domain khỏi chi tiết triển khai persistence.

Như vậy là đủ để tạo và lưu một `Book` vào database. Nó cũng ổn khi một người dùng đơn lẻ cập nhật một object `Book` đã có. Nhưng điều gì xảy ra nếu cùng một entity được nhiều người dùng cập nhật đồng thời? Spring Data JDBC hỗ trợ *optimistic locking* để giải quyết vấn đề đó. Người dùng có thể đọc dữ liệu đồng thời. Khi một người dùng thử thao tác update, ứng dụng kiểm tra xem có thay đổi nào kể từ lần đọc cuối không. Nếu có, thao tác không được thực hiện và một exception được ném ra. Việc kiểm tra dựa trên một field số bắt đầu đếm từ 0 và tự động tăng sau mỗi thao tác update. Bạn có thể đánh dấu field đó bằng annotation `@Version` (trong package `org.springframework.data.annotation`).

Khi field `@Id` là `null` và field `@Version` là `0`, Spring Data JDBC coi đó là object mới. Do đó, nó dựa vào database để sinh định danh khi chèn hàng mới vào bảng. Khi các giá trị được cung cấp, nó kỳ vọng object đã có trong database và sẽ update nó.

Hãy thêm hai field mới vào record `Book` cho định danh và số phiên bản. Vì cả hai field đều được Spring Data JDBC điền và xử lý ngầm, việc dùng all-args constructor có thể quá dài dòng trong những tình huống như sinh dữ liệu test. Để tiện, hãy thêm vào record `Book` một static factory method dựng object chỉ bằng các field nghiệp vụ.

**Listing 5.4 Định nghĩa định danh và phiên bản cho object `Book`**

```java
package com.polarbookshop.catalogservice.domain;

public record Book (

  @Id  ❶
  Long id,

  @NotBlank(message = "The book ISBN must be defined.")
  @Pattern(
    regexp = "^([0-9]{10}|[0-9]{13})$",
    message = "The ISBN format must be valid."
  )
  String isbn,

  @NotBlank(message = "The book title must be defined.")
  String title,

  @NotBlank(message = "The book author must be defined.")
  String author,

  @NotNull(message = "The book price must be defined.")
  @Positive(message = "The book price must be greater than zero.")
  Double price,

  @Version  ❷
  int version

){
  public static Book of(
    String isbn, String title, String author, Double price
  ) {
    return new Book(
      null, isbn, title, author, price, 0  ❸
    );
  }
}
```

❶ Xác định field này là primary key của entity

❷ Số phiên bản của entity, dùng cho optimistic locking

❸ Entity được coi là mới khi ID là null và version là 0.

> **Lưu ý**
>
> Spring Data JPA làm việc với object có thể thay đổi (mutable), nên bạn không thể dùng Java record. Các JPA entity class phải được đánh dấu bằng annotation `@Entity` và có constructor không tham số. Định danh JPA được annotate bằng `@Id` và `@Version` từ package `javax.persistence` thay vì `org.springframework.data.annotation`.

Sau khi thêm các field mới, chúng ta cần cập nhật một số class đang dùng constructor của `Book`, giờ đòi hỏi truyền giá trị cho `id` và `version`.

Class `BookService` chứa logic cập nhật sách. Mở nó ra và sửa method `editBookDetails()` để bảo đảm định danh và phiên bản của sách được truyền đúng khi gọi tầng dữ liệu.

**Listing 5.5 Giữ định danh và phiên bản hiện có khi cập nhật sách**

```java
package com.polarbookshop.catalogservice.domain;

@Service
public class BookService {

  ...

  public Book editBookDetails(String isbn, Book book) {
    return bookRepository.findByIsbn(isbn)
      .map(existingBook -> {
        var bookToUpdate = new Book(
          existingBook.id(),  ❶
          existingBook.isbn(),
          book.title(),
          book.author(),
          book.price(),
          existingBook.version());  ❷
        return bookRepository.save(bookToUpdate);
      })
      .orElseGet(() -> addBookToCatalog(book));
  }
}
```

❶ Dùng định danh của cuốn sách hiện có

❷ Dùng phiên bản của cuốn sách hiện có, sẽ được tự động tăng nếu thao tác update thành công

Trong `BookDataLoader`, ta có thể dùng static factory method mới để dựng object `Book`. Framework sẽ lo xử lý các field `id` và `version`.

**Listing 5.6 Dùng static factory method khi tạo sách**

```java
package com.polarbookshop.catalogservice.demo;

@Component
@Profile("testdata")
public class BookDataLoader {

  ...

  @EventListener(ApplicationReadyEvent.class)
  public void loadBookTestData() {
    var book1 = Book.of("1234567891", "Northern Lights",
      "Lyra Silverstar", 9.90);  ❶
    var book2 = Book.of("1234567892", "Polar Journey",
      "Iorek Polarson", 12.90);  ❶
    bookRepository.save(book1);
    bookRepository.save(book2);
  }
}
```

❶ Framework tự lo việc gán giá trị cho định danh và phiên bản ở bên trong.

Tôi để bạn tự cập nhật các autotest tương tự. Bạn cũng có thể mở rộng các test trong class `BookJsonTests` để kiểm tra việc serialize và deserialize các field mới. Để tham khảo, bạn có thể xem Chapter05/05-intermediate/catalog-service trong code repository đi kèm sách này.

Là một persistent entity, record `Book` sẽ được tự động ánh xạ sang các relational resource. Tên class và field được chuyển thành chữ thường, và camel case được chuyển thành các từ nối bằng dấu gạch dưới. Record `Book` sẽ thành bảng `book`, field `title` thành cột `title`, field `price` thành cột `price`, v.v. Hình 5.5 cho thấy ánh xạ giữa Java object và bảng relational.

![Hình 5.5. Java class persistent entity được Spring Data JDBC tự động ánh xạ sang relational resource](images/05-persisting-and-managing-data-in-the-cloud/fig-05.png)

*Hình 5.5. Các Java class được đánh dấu là persistent entity được Spring Data JDBC tự động ánh xạ sang các relational resource trong database.*

*TẠO DATABASE SCHEMA*

Database phải có một bảng được định nghĩa (như ở hình 5.5) thì ánh xạ mới hoạt động. Spring Data cung cấp tính năng khởi tạo data source lúc khởi động. Mặc định, bạn có thể dùng file schema.sql để tạo schema và file data.sql để chèn dữ liệu vào các bảng mới tạo. Các file này nên đặt trong thư mục src/main/resources.

Đó là một tính năng tiện lợi, hữu ích cho demo và thử nghiệm. Tuy nhiên, nó quá hạn chế để dùng trong production. Như bạn sẽ thấy ở phần sau của chương, tốt hơn là tạo và phát triển các relational resource bằng một công cụ tinh vi hơn, như Flyway hay Liquibase, cho phép bạn version control database. Hiện tại ta sẽ dùng cơ chế khởi tạo database có sẵn để tập trung triển khai tầng dữ liệu trước.

> **Lưu ý**
>
> Hibernate, nền tảng của Spring Data JPA, có một tính năng thú vị là tự động sinh schema từ các entity định nghĩa trong Java. Một lần nữa, điều này tiện cho demo và thử nghiệm, nhưng hãy cân nhắc kỹ trước khi dùng trong production.

Trong dự án Catalog Service, thêm file schema.sql mới vào thư mục src/main/resources. Sau đó viết các lệnh SQL để tạo bảng `book`, sẽ được ánh xạ tới record `Book` trong Java.

**Listing 5.7 Định nghĩa các lệnh SQL để tạo bảng `book`**

```sql
DROP TABLE IF EXISTS book;  ❶
CREATE TABLE book (
  id                  BIGSERIAL PRIMARY KEY NOT NULL,  ❷
  author              varchar(255) NOT NULL,
  isbn                varchar(255) UNIQUE NOT NULL,  ❸
  price               float8 NOT NULL,
  title               varchar(255) NOT NULL,  ❹
  version             integer NOT NULL  ❺
);
```

❶ Drop bảng book nếu đã tồn tại

❷ Primary key của bảng. Database sẽ sinh nó dưới dạng một dãy số (kiểu bigserial).

❸ Constraint UNIQUE bảo đảm một ISBN cụ thể chỉ được gán cho một cuốn sách.

❹ Constraint NOT NULL bảo đảm cột tương ứng phải được gán giá trị.

❺ Số phiên bản của entity, lưu dưới dạng số nguyên

Mặc định, Spring Data chỉ nạp file schema.sql khi dùng embedded, in-memory database. Vì đang dùng PostgreSQL, ta cần bật chức năng này một cách tường minh. Trong file application.yml của dự án Catalog Service, thêm cấu hình sau để khởi tạo database schema từ file schema.sql.

**Listing 5.8 Khởi tạo database schema từ một SQL script**

```yaml
spring:
  sql:
    init:
      mode: always
```

Lúc khởi động, Spring Data sẽ đọc file và thực thi các lệnh SQL trong database PostgreSQL để tạo bảng `book` mới, cho phép bắt đầu chèn dữ liệu.

Trong phần tiếp theo, bạn sẽ làm cho ứng dụng ghi nhận được các audit event liên quan đến persistent entity và theo dõi thời điểm mỗi hàng được chèn vào bảng và được sửa lần gần nhất.

#### 5.2.3 Bật và cấu hình JDBC auditing

Khi lưu dữ liệu, sẽ hữu ích nếu biết ngày tạo của mỗi hàng trong bảng và ngày nó được cập nhật lần cuối. Sau khi bảo mật ứng dụng bằng authentication và authorization, bạn thậm chí có thể ghi lại ai đã tạo từng entity và ai cập nhật gần nhất. Tất cả những điều đó gọi là *database auditing*.

Với Spring Data JDBC, bạn có thể bật auditing cho mọi persistent entity bằng annotation `@EnableJdbcAuditing` trên một configuration class. Trong package `com.polarbookshop.catalogservice.config`, thêm class `DataConfig` để gom cấu hình liên quan đến JDBC.

**Listing 5.9 Bật JDBC auditing qua cấu hình bằng annotation**

```java
package com.polarbookshop.catalogservice.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jdbc.repository.config.EnableJdbcAuditing;

@Configuration  ❶
@EnableJdbcAuditing  ❷
public class DataConfig {}
```

❶ Đánh dấu class là một nguồn cấu hình Spring

❷ Bật auditing cho các persistent entity

> **Lưu ý**
>
> Trong Spring Data JPA, bạn sẽ dùng annotation `@EnableJpaAuditing` để bật JPA auditing, và annotate entity class bằng `@EntityListeners(AuditingEntityListener.class)` để nó lắng nghe các audit event, điều không tự động xảy ra như trong Spring Data JDBC.

Khi tính năng này được bật, audit event được sinh ra mỗi khi dữ liệu được tạo, cập nhật hoặc xóa. Spring Data cung cấp các annotation tiện lợi (liệt kê ở bảng 5.1) mà ta có thể dùng trên các field chuyên dụng để thu thập thông tin từ những event đó (*audit metadata*) và lưu vào database như một phần của entity.

**Bảng 5.1. Khi database auditing được bật, các annotation này có thể dùng trên field của entity để thu thập audit metadata.**

| Annotation | Tác dụng trên field của entity |
|---|---|
| `@CreatedBy` | Xác định field biểu diễn người dùng đã tạo entity. Được gán khi tạo và không bao giờ thay đổi. |
| `@CreatedDate` | Xác định field biểu diễn thời điểm entity được tạo. Được gán khi tạo và không bao giờ thay đổi. |
| `@LastModifiedBy` | Xác định field biểu diễn người dùng sửa entity gần nhất. Được cập nhật ở mỗi thao tác create hoặc update. |
| `@LastModifiedDate` | Xác định field biểu diễn thời điểm entity được sửa gần nhất. Được cập nhật ở mỗi thao tác create hoặc update. |

Trong Catalog Service, ta có thể thêm các field `createdDate` và `lastModifiedDate` vào record `Book`. Ở Chương 12, sau khi giới thiệu Spring Security, ta sẽ mở rộng object này để ghi thêm ai đã tạo hoặc cập nhật entity.

Mở record `Book`, thêm hai field mới và cập nhật static factory method tương ứng. Chúng có thể là `null` khi khởi tạo object mới vì sẽ được Spring Data điền ở bên trong.

**Listing 5.10 Thêm field để lưu audit metadata trong persistent entity**

```java
package com.polarbookshop.catalogservice.domain;

public record Book (

  @Id
  Long id,

  ...

  @CreatedDate  ❶
  Instant createdDate,

  @LastModifiedDate  ❷
  Instant lastModifiedDate,

  @Version
  int version

){
  public static Book of(
    String isbn, String title, String author, Double price
  ) {
    return new Book(null, isbn, title, author, price, null, null, 0);
  }
}
```

❶ Thời điểm entity được tạo

❷ Thời điểm entity được sửa lần cuối

Sau khi mở rộng record `Book`, class `BookService` cần được cập nhật thêm một lần nữa. Mở nó ra và sửa method `editBookDetails()` để bảo đảm audit metadata được truyền đúng khi gọi tầng dữ liệu.

**Listing 5.11 Giữ audit metadata hiện có khi cập nhật sách**

```java
package com.polarbookshop.catalogservice.domain;

@Service
public class BookService {

  ...

  public Book editBookDetails(String isbn, Book book) {
    return bookRepository.findByIsbn(isbn)
      .map(existingBook -> {
        var bookToUpdate = new Book(
          existingBook.id(),
          existingBook.isbn(),
          book.title(),
          book.author(),
          book.price(),
          existingBook.createdDate(),  ❶
          existingBook.lastModifiedDate(),  ❷
          existingBook.version());
        return bookRepository.save(bookToUpdate);
      })
      .orElseGet(() -> addBookToCatalog(book));
  }
}
```

❶ Dùng ngày tạo của bản ghi sách hiện có

❷ Dùng ngày sửa cuối của bản ghi sách hiện có. Spring Data sẽ tự động cập nhật nó nếu thao tác thành công.

Tiếp theo, hãy cập nhật file schema.sql để thêm vào bảng `book` các cột cho field mới.

**Listing 5.12 Thêm cột cho audit metadata vào bảng `book`**

```sql
DROP TABLE IF EXISTS book;
CREATE TABLE book (
  id                  BIGSERIAL PRIMARY KEY NOT NULL,
  author              varchar(255) NOT NULL,
  isbn                varchar(255) UNIQUE NOT NULL,
  price               float8 NOT NULL,
  title               varchar(255) NOT NULL,
  created_date        timestamp NOT NULL,  ❶
  last_modified_date  timestamp NOT NULL,  ❷
  version             integer NOT NULL
);
```

❶ Thời điểm entity được tạo (lưu dạng timestamp)

❷ Thời điểm entity được sửa lần cuối (lưu dạng timestamp)

Tôi để bạn tự cập nhật các autotest tương ứng khi cần. Bạn cũng có thể mở rộng các test trong `BookJsonTests` để kiểm tra việc serialize và deserialize các field mới. Để tham khảo, bạn có thể xem Chapter05/05-intermediate/catalog-service trong code repository đi kèm sách này.

Đến đây, bạn đã có đủ mọi thứ để ánh xạ Java object sang relational object trong database, kể cả audit metadata. Tuy nhiên, bạn vẫn cần một cách để truy cập dữ liệu từ database. Đó là chủ đề của phần tiếp theo.

#### 5.2.4 Data repository với Spring Data

Pattern *repository* cung cấp một abstraction để truy cập dữ liệu độc lập với nguồn của nó. Interface `BookRepository` mà `BookService` dùng là một ví dụ về repository. Tầng domain, nơi chứa business logic, không cần biết dữ liệu đến từ đâu, miễn là truy cập được. Ở Chương 3, ta đã thêm một implementation của repository interface để lưu dữ liệu trong bộ nhớ. Giờ đang xây dựng tầng persistence, ta sẽ cần một implementation khác để truy cập dữ liệu từ PostgreSQL.

Tin tốt là ta có thể dùng Spring Data repository, một giải pháp kỹ thuật cho phép truy cập dữ liệu từ data store độc lập với công nghệ persistence cụ thể. Đây là một trong những tính năng giá trị nhất của Spring Data, vì ta có thể dùng cùng một repository abstraction trong mọi kịch bản persistence, dù relational hay non-relational.

*DÙNG DATA REPOSITORY*

Khi dùng Spring Data repository, trách nhiệm của bạn chỉ là định nghĩa một interface. Lúc khởi động, Spring Data sẽ sinh ngay một implementation cho interface của bạn. Trong dự án Catalog Service (catalog-service), hãy xóa class `InMemoryBookRepository`.

Giờ hãy xem cách refactor interface `BookRepository` trong dự án Catalog Service. Trước hết, nó nên extend một trong các interface `Repository` có sẵn của Spring Data. Hầu hết module Spring Data đều bổ sung implementation `Repository` riêng cho data source được hỗ trợ. Ứng dụng Catalog Service cần các thao tác CRUD chuẩn trên object `Book`, nên bạn có thể cho interface `BookRepository` extend `CrudRepository`.

`CrudRepository` cung cấp các method để thực hiện thao tác CRUD, gồm `save()` và `findAll()`, nên bạn có thể bỏ khai báo tường minh của chúng khỏi interface. Các method mặc định mà `CrudRepository` định nghĩa cho object `Book` dựa trên field được annotate `@Id`. Vì ứng dụng cần truy cập sách theo ISBN, ta phải khai báo tường minh các thao tác đó.

**Listing 5.13 Repository interface để truy cập sách**

```java
package com.polarbookshop.catalogservice.domain;

import java.util.Optional;
import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.CrudRepository;

public interface BookRepository
    extends CrudRepository<Book,Long> {  ❶

  Optional<Book> findByIsbn(String isbn);  ❷
  boolean existsByIsbn(String isbn);

  @Modifying  ❸
  @Query("delete from Book where isbn = :isbn")  ❹
  void deleteByIsbn(String isbn);
}
```

❶ Extend một repository cung cấp thao tác CRUD, chỉ định kiểu entity được quản lý (Book) và kiểu primary key của nó (Long)

❷ Các method được Spring Data triển khai lúc runtime

❸ Đánh dấu một thao tác sẽ thay đổi state của database

❹ Khai báo câu query mà Spring Data sẽ dùng để triển khai method

Lúc khởi động, Spring Data sẽ cung cấp implementation cho `BookRepository` với mọi thao tác CRUD phổ biến nhất và các method bạn khai báo trong interface. Có hai cách chính để định nghĩa custom query trong Spring Data:

- Dùng annotation `@Query` để cung cấp một câu lệnh kiểu SQL mà method sẽ thực thi.
- Định nghĩa query method theo một quy ước đặt tên cụ thể, như mô tả trong tài liệu chính thức (https://spring.io/projects/spring-data). Nhìn chung, bạn có thể dựng tên method bằng cách ghép nhiều phần, như mô tả ở bảng 5.2. Tại thời điểm viết sách, Spring Data JDBC chỉ hỗ trợ cách này cho thao tác đọc. Ngược lại, Spring Data JPA hỗ trợ đầy đủ.

**Bảng 5.2. Bạn có thể thêm custom query vào repository và để Spring Data sinh implementation bằng cách tuân theo một quy ước đặt tên gồm các khối sau.**

| Khối xây dựng tên repository method | Ví dụ |
|---|---|
| Action | `find`, `exists`, `delete`, `count` |
| Limit | `One`, `All`, `First10` |
| - | `By` |
| Property expression | `findByIsbn`, `findByTitleAndAuthor`, `findByAuthorOrPrice` |
| Comparison | `findByTitleContaining`, `findByIsbnEndingWith`, `findByPriceLessThan` |
| Ordering operator | `orderByTitleAsc`, `orderByTitleDesc` |

Dùng một số method do interface `CrudRepository` cung cấp và được `BookRepository` kế thừa, ta có thể cải tiến class `BookDataLoader` để khi phát triển ta bắt đầu với database rỗng và tạo sách bằng một lệnh duy nhất.

**Listing 5.14 Dùng method của Spring Data để xóa và lưu sách**

```java
package com.polarbookshop.catalogservice.demo;

@Component
@Profile("testdata")
public class BookDataLoader {
  private final BookRepository bookRepository;

  public BookDataLoader(BookRepository bookRepository) {
    this.bookRepository = bookRepository;
  }

  @EventListener(ApplicationReadyEvent.class)
  public void loadBookTestData() {
    bookRepository.deleteAll();  ❶
    var book1 = Book.of("1234567891", "Northern Lights",
      "Lyra Silverstar", 9.90);
    var book2 = Book.of("1234567892", "Polar Journey",
      "Iorek Polarson", 12.90);
    bookRepository.saveAll(List.of(book1, book2));  ❷
  }
}
```

❶ Xóa toàn bộ sách hiện có, nếu có, để bắt đầu từ database rỗng

❷ Lưu nhiều object cùng lúc

*ĐỊNH NGHĨA TRANSACTIONAL CONTEXT*

Các repository do Spring Data cung cấp được cấu hình sẵn transactional context cho mọi thao tác. Ví dụ, mọi method trong `CrudRepository` đều transactional. Điều đó nghĩa là bạn có thể yên tâm gọi method `saveAll()`, biết rằng nó sẽ được thực thi trong một transaction.

Khi thêm query method của riêng mình, như bạn đã làm với `BookRepository`, việc quyết định method nào thuộc transaction là tùy bạn. Bạn có thể dựa vào declarative transaction management của Spring Framework và dùng annotation `@Transactional` (trong package `org.springframework.transaction.annotation`) trên class hoặc method để bảo đảm chúng được thực thi như một *unit of work* duy nhất.

Trong các custom method bạn định nghĩa trong `BookRepository`, `deleteByIsbn()` là ứng viên tốt để làm transactional, vì nó thay đổi state của database. Bạn có thể bảo đảm nó chạy trong transaction bằng cách áp annotation `@Transactional`.

**Listing 5.15 Định nghĩa thao tác transactional**

```java
package com.polarbookshop.catalogservice.domain;

import java.util.Optional;
import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.transaction.annotation.Transactional;

public interface BookRepository extends CrudRepository<Book,Long> {

  Optional<Book> findByIsbn(String isbn);
  boolean existsByIsbn(String isbn);

  @Modifying
  @Transactional  ❶
  @Query("delete from Book where isbn = :isbn")
  void deleteByIsbn(String isbn);
}
```

❶ Đánh dấu method sẽ được thực thi trong một transaction

> **Lưu ý**
>
> Để biết thêm về declarative transaction management của Spring Framework, bạn có thể tham khảo tài liệu chính thức (https://spring.io/projects/spring-framework).

Làm tốt lắm! Bạn đã thêm thành công khả năng data persistence vào ứng dụng Catalog Service. Hãy kiểm tra xem nó hoạt động đúng không. Trước hết, bảo đảm container PostgreSQL vẫn đang chạy. Nếu không, chạy nó như mô tả ở đầu chương. Sau đó khởi động ứng dụng (`./gradlew bootRun`), gửi HTTP request đến từng REST endpoint và bảo đảm nó hoạt động đúng như mong đợi. Khi xong, xóa container database (`docker rm -fv polar-postgres`) và dừng ứng dụng (Ctrl-C).

> **Mẹo**
>
> Trong repository đi kèm sách, bạn sẽ thấy các lệnh hữu ích để query trực tiếp database PostgreSQL và kiểm tra schema cùng dữ liệu do ứng dụng sinh ra (Chapter05/05-intermediate/catalog-service/README.md).

Kiểm tra data persistence bằng tay thì được, nhưng kiểm tra tự động còn tốt hơn. Đó chính là nội dung của phần tiếp theo.

### 5.3 Test data persistence với Spring và Testcontainers

Ở các phần trước, ta đã thêm chức năng data persistence vào ứng dụng bằng cách phát triển dựa trên database PostgreSQL trong container, đúng công nghệ dùng trong production. Đó là một bước tốt hướng tới environment parity mà phương pháp luận 15-Factor khuyến nghị. Giữ cho mọi môi trường giống nhau nhất có thể sẽ cải thiện chất lượng dự án.

Data source là một trong những nguyên nhân chính gây khác biệt giữa các môi trường. Thói quen phổ biến là dùng in-memory database khi phát triển ở local, như H2 hay HSQL. Nhưng điều đó ảnh hưởng đến tính dự đoán được và độ bền vững của ứng dụng. Dù mọi relational database đều nói ngôn ngữ SQL và Spring Data JDBC cung cấp các abstraction chung, mỗi hãng có dialect riêng và các tính năng độc đáo, khiến việc dùng trong production cùng database với khi phát triển và test là thiết yếu. Nếu không, bạn có thể không bắt được những lỗi chỉ xảy ra trong production.

Bạn có thể hỏi: “Thế còn testing thì sao?” Đó là một câu hỏi rất hay. Một lý do khác để dùng in-memory database là làm cho integration test dễ thực hiện hơn. Tuy nhiên, integration test cũng phải kiểm tra việc tích hợp với các service bên ngoài của ứng dụng. Dùng thứ như H2 khiến những test đó kém tin cậy. Khi áp dụng cách tiếp cận continuous delivery, mỗi commit nên là một ứng viên để release. Giả sử các autotest mà deployment pipeline chạy không dùng cùng backing service như production. Khi đó, bạn sẽ phải test tay thêm trước khi deploy ứng dụng an toàn lên production, vì không thể chắc nó sẽ chạy đúng. Vì vậy, giảm khoảng cách giữa các môi trường là điều thiết yếu.

Docker giúp dựng và phát triển ứng dụng với database thật ở local dễ dàng hơn, như bạn đã trải nghiệm với PostgreSQL. Tương tự, Testcontainers (một Java library dành cho testing) giúp dễ dàng dùng backing service dưới dạng container trong bối cảnh integration test.

Phần này sẽ chỉ cho bạn cách viết slice test cho tầng data persistence bằng annotation `@DataJdbcTest` và đưa database vào integration test bằng annotation `@SpringBootTest`. Trong cả hai trường hợp, bạn sẽ dựa vào Testcontainers để chạy autotest trên một database PostgreSQL thật.

#### 5.3.1 Cấu hình Testcontainers cho PostgreSQL

Testcontainers ([https://testcontainers.org](https://testcontainers.org/)) là một Java library dành cho testing. Nó hỗ trợ JUnit và cung cấp các container nhẹ, dùng xong bỏ như database, message broker và web server. Nó hoàn hảo để triển khai integration test với đúng backing service dùng trong production. Kết quả là các test đáng tin cậy và ổn định hơn, dẫn tới ứng dụng chất lượng cao hơn và thuận lợi cho thực hành continuous delivery.

Bạn có thể cấu hình một container PostgreSQL nhẹ bằng Testcontainers và dùng nó trong các autotest có liên quan đến tầng data persistence. Hãy xem nó hoạt động thế nào.

Trước hết, bạn cần thêm dependency vào module Testcontainers cho PostgreSQL trong file build.gradle của dự án Catalog Service. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 5.16 Thêm dependency Testcontainers vào Catalog Service**

```groovy
ext {
  ...
  set('testcontainersVersion', "1.17.3")  ❶
}

dependencies {
  ...
  testImplementation 'org.testcontainers:postgresql'  ❷
}

dependencyManagement {
  imports {
    ...
    mavenBom "org.testcontainers:testcontainers-bom:${testcontainersVersion}"  ❸
  }
}
```

❶ Định nghĩa phiên bản Testcontainers sẽ dùng

❷ Cung cấp tính năng quản lý container cho database PostgreSQL

❸ BOM (bill of materials) để quản lý dependency của Testcontainers

Khi chạy test, ta muốn ứng dụng dùng instance PostgreSQL do Testcontainers cung cấp thay vì instance đã cấu hình trước đó qua property `spring.datasource.url`. Ta có thể ghi đè giá trị đó trong một file application-integration.yml mới tạo dưới src/test/resources. Mọi property định nghĩa trong file này sẽ được ưu tiên hơn file chính khi profile `integration` được bật. Trong trường hợp này, ta sẽ ghi đè giá trị của `spring.datasource.url` theo một định dạng do Testcontainers quy định.

Tạo file application-integration.yml mới trong src/test/resources và thêm cấu hình sau.

**Listing 5.17 Dùng data source PostgreSQL do Testcontainers cung cấp**

```yaml
spring:
  datasource:
    url: jdbc:tc:postgresql:14.4:///  ❶
```

❶ Chỉ định module PostgreSQL trong Testcontainers. “14.4” là phiên bản PostgreSQL sẽ dùng.

Đó là tất cả những gì cần để cấu hình Testcontainers. Khi profile `integration` được bật, Spring Boot sẽ dùng container PostgreSQL do Testcontainers khởi tạo. Giờ ta đã sẵn sàng viết autotest để kiểm tra tầng data persistence.

#### 5.3.2 Test data persistence với @DataJdbcTest và Testcontainers

Như bạn có thể còn nhớ từ Chương 3, Spring Boot cho phép chạy integration test bằng cách chỉ nạp các Spring component mà một slice cụ thể của ứng dụng dùng (*slice test*). Trong Catalog Service, ta đã tạo test cho slice MVC và JSON. Giờ tôi sẽ chỉ cho bạn cách viết test cho data slice.

Tạo class `BookRepositoryJdbcTests` và đánh dấu nó bằng annotation `@DataJdbcTest`. Điều đó khiến Spring Boot đưa mọi entity và repository của Spring Data JDBC vào application context. Nó cũng auto-configure `JdbcAggregateTemplate`, một object cấp thấp hơn mà ta có thể dùng để dựng context cho từng test case thay vì dùng repository (đối tượng đang được test).

**Listing 5.18 Integration test cho Data JDBC slice**

```java
package com.polarbookshop.catalogservice.domain;

import java.util.Optional;
import com.polarbookshop.catalogservice.config.DataConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.data.jdbc.DataJdbcTest;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.data.jdbc.core.JdbcAggregateTemplate;
import org.springframework.test.context.ActiveProfiles;
import static org.assertj.core.api.Assertions.assertThat;

@DataJdbcTest  ❶
@Import(DataConfig.class)  ❷
@AutoConfigureTestDatabase(  ❸
  replace = AutoConfigureTestDatabase.Replace.NONE
)
@ActiveProfiles("integration")  ❹
class BookRepositoryJdbcTests {

  @Autowired
  private BookRepository bookRepository;

  @Autowired
  private JdbcAggregateTemplate jdbcAggregateTemplate;  ❺

  @Test
  void findBookByIsbnWhenExisting() {
    var bookIsbn = "1234561237";
    var book = Book.of(bookIsbn, "Title", "Author", 12.90);
    jdbcAggregateTemplate.insert(book);  ❻
    Optional<Book> actualBook = bookRepository.findByIsbn(bookIsbn);

    assertThat(actualBook).isPresent();
    assertThat(actualBook.get().isbn()).isEqualTo(book.isbn());
  }
}
```

❶ Đánh dấu một test class tập trung vào các component Spring Data JDBC

❷ Import cấu hình dữ liệu (cần để bật auditing)

❸ Tắt hành vi mặc định là dựa vào embedded test database, vì ta muốn dùng Testcontainers

❹ Bật profile “integration” để nạp cấu hình từ application-integration.yml

❺ Một object cấp thấp hơn để tương tác với database

❻ JdbcAggregateTemplate được dùng để chuẩn bị dữ liệu mà test nhắm tới.

Annotation `@DataJdbcTest` đóng gói sẵn những tính năng tiện lợi. Ví dụ, nó làm cho mỗi test method chạy trong một transaction và rollback khi kết thúc, giữ cho database sạch. Sau khi chạy test method ở listing 5.18, database sẽ không chứa cuốn sách được tạo trong `findBookByIsbnWhenExisting()` vì transaction được rollback khi method thực thi xong.

Hãy kiểm tra xem cấu hình Testcontainers có hoạt động không. Trước hết, bảo đảm Docker Engine đang chạy trên môi trường local. Sau đó mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service và chạy lệnh sau để bảo đảm các test thành công. Về bên trong, Testcontainers sẽ tạo một container PostgreSQL trước khi test chạy và xóa nó khi kết thúc.

```bash
$ ./gradlew test --tests BookRepositoryJdbcTests
```

Trong code repository đi kèm sách, bạn có thể tìm thêm ví dụ unit test và integration test cho dự án Catalog Service. Phần sau sẽ trình bày cách chạy full integration test với Testcontainers.

#### 5.3.3 Integration test với @SpringBootTest và Testcontainers

Trong ứng dụng Catalog Service, ta đã có class `CatalogServiceApplicationTests` được annotate `@SpringBootTest` và chứa các full integration test. Cấu hình Testcontainers định nghĩa ở trên áp dụng cho mọi autotest bật profile `integration`, nên ta cần thêm cấu hình profile vào class `CatalogServiceApplicationTests`.

**Listing 5.19 Bật profile `integration` cho integration test**

```java
package com.polarbookshop.catalogservice;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("integration")  ❶
class CatalogServiceApplicationTests {
  ...
}
```

❶ Bật profile “integration” để nạp cấu hình từ application-integration.yml

Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service và chạy lệnh sau để bảo đảm các test thành công. Về bên trong, Testcontainers sẽ tạo một container PostgreSQL trước khi test chạy và xóa nó khi kết thúc.

```bash
$ ./gradlew test --tests CatalogServiceApplicationTests
```

Làm tốt lắm! Bạn đã thêm data persistence vào ứng dụng Spring Boot và viết test trong khi vẫn bảo đảm environment parity. Hãy tiếp tục và hoàn tất chương này bằng việc bàn về cách quản lý schema và dữ liệu trong production.

### 5.4 Quản lý database trong production bằng Flyway

Ghi nhận mọi thay đổi database là một thực hành tốt, giống như bạn làm với mã nguồn ứng dụng qua version control. Bạn sẽ cần một cách tất định và tự động để suy ra state của database, biết những thay đổi nào đã được áp dụng, làm sao dựng lại database từ đầu, và làm sao migrate nó một cách có kiểm soát, lặp lại được và đáng tin cậy. Cách tiếp cận continuous delivery khuyến khích tự động hóa nhiều nhất có thể, kể cả việc quản lý database.

Trong hệ sinh thái Java, hai công cụ được dùng nhiều nhất để theo dõi, version hóa và deploy các thay đổi database là Flyway ([https://flywaydb.org](https://flywaydb.org/)) và Liquibase ([https://liquibase.org](https://liquibase.org/)). Cả hai đều tích hợp trọn vẹn với Spring Boot. Phần này sẽ chỉ cho bạn cách dùng Flyway.

#### 5.4.1 Hiểu về Flyway: version control cho database

Flyway là công cụ cung cấp version control cho database. Nó là nguồn sự thật duy nhất về phiên bản state của database và theo dõi mọi thay đổi theo từng bước tăng dần. Nó tự động hóa các thay đổi và cho phép bạn tái tạo hoặc rollback state của database. Flyway rất đáng tin cậy, an toàn khi dùng trong môi trường cluster và hỗ trợ nhiều relational database, kể cả các database trên cloud như Amazon RDS, Azure Database và Google Cloud SQL.

> **Lưu ý**
>
> Trong phần này, tôi sẽ giới thiệu một số tính năng của Flyway, nhưng tôi khuyên bạn đọc tài liệu chính thức để khám phá mọi khả năng mạnh mẽ của công cụ này ([https://flywaydb.org](https://flywaydb.org/)).

Về cốt lõi, Flyway quản lý các thay đổi database. Mỗi thay đổi database được gọi là một *migration*, và migration có thể là *versioned* hoặc *repeatable*. Versioned migration được định danh bằng một số phiên bản duy nhất và được áp dụng theo thứ tự đúng một lần. Với mỗi versioned migration *thông thường*, bạn còn có thể cung cấp một migration *undo* tùy chọn để hoàn tác tác động của nó (phòng khi có sự cố). Chúng có thể dùng để tạo, sửa hoặc xóa các relational object như schema, bảng, cột và sequence, hoặc để chỉnh sửa dữ liệu. Ngược lại, repeatable migration được áp dụng mỗi khi checksum của chúng thay đổi. Chúng có thể dùng để tạo hoặc cập nhật view, procedure và package.

Cả hai loại migration đều có thể được định nghĩa bằng SQL script chuẩn (hữu ích cho thay đổi DDL) hoặc Java class (hữu ích cho thay đổi DML, như data migration). Flyway theo dõi những migration đã được áp dụng qua bảng `flyway_schema_history` được tự động tạo trong database ở lần chạy đầu tiên. Bạn có thể hình dung migration như các commit trong một Git repository, còn bảng schema history như log của repository chứa danh sách mọi commit đã áp dụng theo thời gian (hình 5.6).

![Hình 5.6. Flyway migration biểu diễn các thay đổi database, hình dung như các commit trong Git repository](images/05-persisting-and-managing-data-in-the-cloud/fig-06.png)

*Hình 5.6. Flyway migration biểu diễn các thay đổi database, có thể hình dung như các commit trong một Git repository.*

> **Lưu ý**
>
> Điều kiện tiên quyết để dùng Flyway là database bạn muốn quản lý và một người dùng có quyền truy cập phù hợp đều phải tồn tại. Khi đã có database và người dùng, Flyway có thể quản lý thay đổi database cho bạn. Bạn không nên dùng Flyway để quản lý người dùng.

Bạn có thể dùng Flyway ở chế độ độc lập hoặc nhúng trong ứng dụng Java. Spring Boot có auto-configuration cho nó, nên việc đưa Flyway vào ứng dụng rất thuận tiện. Khi tích hợp với Spring Boot, Flyway sẽ tìm SQL migration trong thư mục src/main/resources/db/migration và Java migration trong src/main/java/db/migration.

Chạy schema và data migration là một trong những administrative process được mô tả bởi phương pháp luận 15-Factor đã giới thiệu ở Chương 2. Trong trường hợp này, chiến lược được chọn để quản lý quy trình đó là nhúng nó vào chính ứng dụng. Mặc định, nó được kích hoạt trong giai đoạn khởi động ứng dụng. Hãy xem cách triển khai cho Catalog Service. Mở dự án Catalog Service (catalog-service) và thêm dependency Flyway vào file build.gradle. Nhớ refresh hoặc reimport các Gradle dependency sau khi thêm.

**Listing 5.20 Thêm dependency Flyway vào Catalog Service**

```groovy
dependencies {
  ...
  implementation 'org.flywaydb:flyway-core'
}
```

Trong phần tiếp theo, bạn sẽ học cách tạo migration đầu tiên để khởi tạo database schema.

#### 5.4.2 Khởi tạo database schema bằng Flyway

Thay đổi database đầu tiên bạn áp dụng thường là khởi tạo schema. Cho đến giờ, ta dựa vào khả năng khởi tạo data source có sẵn của Spring Boot và cung cấp file schema.sql chứa các câu lệnh SQL cần chạy. Giờ ta có thể khởi tạo schema bằng một SQL migration của Flyway.

Trước hết, xóa file schema.sql và bỏ property `spring.sql.init.mode` khỏi file application.yml trong dự án Catalog Service.

Tiếp theo, tạo thư mục src/main/resources/db/migration. Đó là nơi Flyway mặc định tìm SQL migration. Trong thư mục này, tạo file V1__Initial_schema.sql chứa câu lệnh SQL khởi tạo database schema mà ứng dụng Catalog Service cần. Bảo đảm bạn gõ hai dấu gạch dưới sau số phiên bản.

Flyway yêu cầu các file SQL migration tuân theo một mẫu đặt tên cụ thể. Versioned migration thông thường nên theo cấu trúc sau:

- *Prefix*: `V` cho versioned migration
- *Version*: Số phiên bản, dùng dấu chấm hoặc gạch dưới để tách thành nhiều phần (ví dụ 2.0.1)
- *Separator*: Hai dấu gạch dưới: `__`
- *Description*: Các từ ngăn cách bằng dấu gạch dưới
- *Suffix*: `.sql`

Trong migration script V1__Initial_schema.sql, bạn có thể đưa vào các lệnh SQL tạo bảng `book` mà Spring Boot JDBC sẽ ánh xạ tới persistent entity `Book`.

**Listing 5.21 Flyway migration script khởi tạo schema**

```sql
CREATE TABLE book (  ❶
  id                  BIGSERIAL PRIMARY KEY NOT NULL,  ❷
  author              varchar(255) NOT NULL,
  isbn                varchar(255) UNIQUE NOT NULL,  ❸
  price               float8 NOT NULL,
  title               varchar(255) NOT NULL,
  created_date        timestamp NOT NULL,
  last_modified_date  timestamp NOT NULL,
  version             integer NOT NULL
);
```

❶ Định nghĩa bảng book

❷ Khai báo field id là primary key

❸ Ràng buộc field isbn phải duy nhất

Khi để Flyway quản lý thay đổi database schema, bạn được hưởng mọi lợi ích của version control. Giờ bạn có thể khởi động một container PostgreSQL mới theo hướng dẫn ở mục 5.1.2 (nếu container cũ vẫn đang chạy, xóa nó bằng `docker rm -fv polar-postgres`), chạy ứng dụng (`./gradlew bootRun`) và kiểm tra mọi thứ hoạt động đúng.

> **Lưu ý**
>
> Trong repository đi kèm sách, bạn có thể tìm thấy các lệnh hữu ích để query trực tiếp database PostgreSQL và kiểm tra schema cùng dữ liệu do Flyway sinh ra (Chapter05/05-end/catalog-service/README.md).

Các autotest của bạn cũng sẽ dùng Flyway. Hãy chạy chúng; tất cả phải thành công. Khi xong, push thay đổi lên Git repository remote và kiểm tra kết quả commit stage từ GitHub Actions. Chúng cũng phải thành công. Cuối cùng, dừng ứng dụng (Ctrl-C) và container PostgreSQL (`docker rm -fv polar-postgres`).

Trong phần cuối, bạn sẽ học cách dùng Flyway migration để phát triển database.

#### 5.4.3 Phát triển database bằng Flyway

Hãy hình dung bạn đã hoàn thành ứng dụng Catalog Service và deploy lên production. Nhân viên hiệu sách đã bắt đầu thêm sách vào danh mục và thu thập phản hồi về ứng dụng. Kết quả là một yêu cầu mới cho chức năng danh mục: nó cần cung cấp thông tin về nhà xuất bản của sách. Bạn làm thế nào?

Vì ứng dụng đã ở production và một số dữ liệu đã được tạo, bạn có thể dùng Flyway để áp dụng một thay đổi database mới, sửa bảng `book` để thêm cột `publisher`. Tạo file V2__Add_publisher_column.sql mới trong thư mục src/main/resources/db/migration của dự án Catalog Service và thêm lệnh SQL sau để thêm cột mới.

**Listing 5.22 Flyway migration script cập nhật schema của bảng**

```sql
ALTER TABLE book
ADD COLUMN publisher varchar(255);
```

Sau đó cập nhật Java record `Book` tương ứng. Thay đổi này cần tính đến việc trong production đã có sách được lưu trong database mà không có thông tin nhà xuất bản, nên nó phải là field tùy chọn, nếu không dữ liệu hiện có sẽ trở nên không hợp lệ. Bạn cũng nên cập nhật static factory method tương ứng.

**Listing 5.23 Thêm field tùy chọn mới vào một data entity đã có**

```java
package com.polarbookshop.catalogservice.domain;

public record Book (
  @Id
  Long id,

  ...

  String publisher,  ❶

  @CreatedDate
  Instant createdDate,

  @LastModifiedDate
  Instant lastModifiedDate,

  @Version
  int version

){
  public static Book of(
    String isbn, String title, String author, Double price, String publisher
  ) {
    return new Book(
      null, isbn, title, author, price, publisher, null, null, 0
    );
  }
}
```

❶ Một field tùy chọn mới

> **Lưu ý**
>
> Sau khi thực hiện thay đổi này, bạn phải cập nhật các class gọi static factory method và constructor `Book()` để thêm giá trị cho field `publisher`. Bạn có thể dùng `null` (vì nó tùy chọn) hoặc một giá trị chuỗi như `Polarsophia`. Xem mã nguồn (Chapter05/05-end/catalog-service) để biết kết quả cuối cùng. Cuối cùng, kiểm tra rằng cả autotest lẫn ứng dụng đều chạy đúng.

Khi phiên bản mới này của Catalog Service được deploy lên production, Flyway sẽ bỏ qua migration V1__Initial_schema.sql vì nó đã được áp dụng, nhưng sẽ thực thi thay đổi mô tả trong V2__Add_publisher_column.sql. Lúc này, nhân viên hiệu sách có thể bắt đầu ghi tên nhà xuất bản khi thêm sách mới vào danh mục, và toàn bộ dữ liệu hiện có vẫn hợp lệ.

Nếu bạn cần biến field `publisher` thành bắt buộc thì sao? Bạn có thể làm điều đó trong phiên bản thứ ba của Catalog Service, dùng một SQL migration để ép cột `publisher` thành `NON NULL` và triển khai một Java migration thêm nhà xuất bản cho mọi cuốn sách hiện có trong database mà chưa có.

Cách tiếp cận hai bước này rất phổ biến để bảo đảm backward compatibility trong quá trình nâng cấp. Như bạn sẽ học ở một chương sau, thường có nhiều instance của cùng một ứng dụng đang chạy. Việc deploy phiên bản mới thường được thực hiện qua quy trình *rolling upgrade*, tức là cập nhật mỗi lần một (hoặc vài) instance để bảo đảm zero downtime. Trong lúc nâng cấp sẽ có cả phiên bản cũ lẫn mới của ứng dụng cùng chạy, nên điều tối quan trọng là các instance cũ vẫn chạy đúng ngay cả sau khi các thay đổi database của phiên bản mới nhất đã được áp dụng.

### Tóm tắt

- State là tất cả những gì cần được giữ lại khi tắt một service và khởi động một instance mới.
- Data service là các thành phần stateful của kiến trúc cloud native, cần công nghệ lưu trữ để giữ state.
- Dùng data service trên cloud đầy thách thức vì đó là môi trường động.
- Một số vấn đề cần cân nhắc khi chọn data service là scalability, resilience, hiệu năng và việc tuân thủ các quy định, luật cụ thể.
- Bạn có thể dùng data service do nhà cung cấp cloud cung cấp và quản lý, hoặc tự quản lý, dựa trên virtual machine hay container.
- Spring Data cung cấp các abstraction và pattern chung để truy cập dữ liệu, giúp dễ dàng làm quen với các module chuyên cho relational và non-relational database.
- Các thành phần chính trong Spring Data là database driver, entity và repository.
- Spring Data JDBC là framework hỗ trợ tích hợp ứng dụng Spring với relational database thông qua JDBC driver.
- Entity biểu diễn domain object và có thể được Spring Data JDBC quản lý dưới dạng object immutable. Chúng phải có field chứa primary key được annotate `@Id`.
- Spring Data cho phép bạn thu thập audit metadata mỗi khi entity được tạo hoặc cập nhật. Bạn có thể bật tính năng này bằng `@EnableJdbcAuditing`.
- Data repository cho phép truy cập entity từ database. Bạn cần định nghĩa một interface, rồi Spring Data sẽ sinh implementation cho bạn.
- Tùy yêu cầu, bạn có thể extend một trong các interface `Repository` có sẵn của Spring Data, như `CrudRepository`.
- Trong Spring Data JDBC, mọi custom operation làm thay đổi dữ liệu (create, update, delete) nên chạy trong transaction.
- Dùng annotation `@Transactional` để chạy các thao tác trong một unit of work duy nhất.
- Bạn có thể chạy integration test cho Spring Data JDBC slice bằng annotation `@DataJdbcTest`.
- Environment parity là thiết yếu cho chất lượng và độ tin cậy của test và deployment pipeline.
- Bạn có thể test việc tích hợp giữa ứng dụng và các backing service được định nghĩa dưới dạng container bằng library Testcontainers. Nó cho phép dùng các container nhẹ, dùng xong bỏ trong integration test.
- Database schema là yếu tố trọng yếu của ứng dụng. Trong production, bạn nên dùng công cụ như Flyway, cung cấp version control cho database.
- Flyway nên quản lý mọi thay đổi database để bảo đảm khả năng tái tạo, truy vết và độ tin cậy.
