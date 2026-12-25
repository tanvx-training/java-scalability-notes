# Chương 9. Cách lưu trữ dữ liệu

Ở Chương 8, bạn đã học cách bảo vệ dữ liệu khi đang truyền (in transit) và khi đang lưu (at rest). Trong chương này, bạn sẽ học về những khía cạnh khác của dữ liệu, gồm lưu trữ, truy vấn và replication. Tôi đang nói tới dữ liệu nào? Gần như mọi phần mềm đều dựa vào dữ liệu: ứng dụng mạng xã hội cần dữ liệu hồ sơ, kết nối và tin nhắn; ứng dụng mua sắm cần dữ liệu tồn kho và mua hàng; ứng dụng thể dục cần dữ liệu tập luyện và vận động.

Dữ liệu là một trong những tài sản giá trị nhất, sống lâu nhất của bạn. Rất có thể dữ liệu của bạn sẽ sống lâu hơn web framework bóng bẩy, công cụ orchestration, service mesh, CI/CD pipeline, phần lớn nhân viên trong công ty, và thậm chí cả chính công ty, rồi bắt đầu cuộc đời thứ hai như một phần của thương vụ mua lại. Dữ liệu rất quan trọng, và chương này sẽ chỉ bạn cách quản lý nó đúng đắn, bao quát các use case sau:

- **Local storage**: Ổ cứng
- **Primary data store**: Relational database
- **Caching**: Key-value store và content distribution network (CDN)
- **File storage**: File server và object store
- **Dữ liệu bán cấu trúc và tìm kiếm**: Document store
- **Analytics**: Columnar database
- **Xử lý bất đồng bộ**: Queue và stream
- **Scalability và availability**: Replication và partitioning
- **Backup và recovery**: Snapshot, continuous backup và replication

Khi đi qua các use case này, chương sẽ dẫn bạn qua những ví dụ thực hành, gồm deploy một database PostgreSQL, tự động hóa schema migration, cấu hình backup và replication, phục vụ file từ S3, và dùng CloudFront làm CDN. Hãy bắt đầu ngay bằng việc tìm hiểu về ổ cứng.

## Local storage: Ổ cứng

Hình thức lưu trữ dữ liệu cơ bản nhất là ghi vào ổ cứng cục bộ. Sau đây là các loại ổ cứng phổ biến nhất hiện nay:

- **Ổ cứng vật lý on prem**: Nếu dùng server vật lý trong data center on-prem, bạn thường dùng ổ cứng gắn vật lý vào các server đó. Đi sâu vào công nghệ ổ cứng nằm ngoài phạm vi cuốn sách này. Hiện giờ tôi chỉ nói rằng bạn nên tìm hiểu các loại ổ cứng khác nhau (ví dụ ổ từ, SSD), các giao tiếp ổ cứng (ví dụ SATA, NVMe), và các kỹ thuật cải thiện độ tin cậy và hiệu năng, như *redundant array of independent disks* (RAID).
- **Ổ cứng gắn qua mạng trên cloud**: Nếu dùng cloud, bạn thường gắn ổ cứng qua mạng. Ví dụ về loại ổ này gồm Amazon Elastic Block Store (EBS) và Google Persistent Disk ([danh sách đầy đủ](https://oreil.ly/3kcX4)). Ổ gắn qua mạng được mount vào filesystem cục bộ, cung cấp một đường dẫn filesystem để bạn đọc và ghi, trông và hoạt động y hệt một ổ cứng cục bộ gắn vật lý. Ưu điểm của ổ gắn qua mạng là bạn có thể dùng phần mềm (ví dụ OpenTofu, Pulumi) để tháo và gắn lại chúng (ví dụ như một phần của deployment); nhược điểm là latency cao hơn.
- **Ổ cứng dùng chung trên cloud và on prem**: Với một số use case, như phục vụ file (bạn sẽ đọc ở mục “File storage: File server và object store”), việc chia sẻ một ổ cứng gắn qua mạng giữa nhiều server có thể có lợi, để tất cả cùng đọc và ghi trên một đĩa. Có vài giao thức phổ biến để chia sẻ ổ cứng qua mạng: *Network File System* (NFS), *Common Internet File System* (CIFS) và *Server Message Block* (SMB). Một số nhà cung cấp cloud có managed service dùng các giao thức này ở bên trong, như Amazon Elastic File System (EFS) và Google Cloud Filestore ([danh sách đầy đủ](https://oreil.ly/SglXQ)).
- **Volume trong công cụ container orchestration**: Mặc định, filesystem của container là ephemeral (tạm thời), nên mọi dữ liệu ghi vào đó sẽ mất khi container bị thay thế. Nếu cần lưu dữ liệu lâu dài, bạn phải cấu hình công cụ orchestration tạo một *persistent volume* và mount nó vào một đường dẫn cụ thể trong container. Phần mềm trong container đó khi ấy ghi vào đường dẫn này như thể đó là ổ cứng cục bộ bình thường, và dữ liệu trong persistent volume đó được giữ lại ngay cả khi container được deploy lại hay thay thế. Về bên trong, công cụ orchestration có thể xử lý persistent volume khác nhau tùy môi trường deployment. Ví dụ, nếu dùng Kubernetes trên AWS (EKS), bạn có thể nhận một EBS volume; trên Google Cloud (GKE), một Google Persistent Disk; còn trên máy tính cục bộ (Docker Desktop), một thư mục trên ổ cứng của máy.

> **Chạy data store trong container**
>
> Container được thiết kế để dễ phân phối, scale và vứt bỏ (vì thế mặc định đĩa là ephemeral), rất hợp cho ứng dụng stateless và phát triển cục bộ, nhưng không hợp cho data store trên production. Không phải data store, công cụ dữ liệu và nhà cung cấp dữ liệu nào cũng hỗ trợ chạy trong container, và không phải công cụ orchestration nào cũng hỗ trợ persistent volume (những công cụ có hỗ trợ thì thường triển khai còn non). Tôi thích chạy data store trên production bằng managed service, như Relational Database Service của Amazon (bạn sẽ thấy ở mục “Ví dụ: PostgreSQL, Lambda và schema migration”). Tôi chỉ chạy data store trong container nếu công ty tôi đã dồn toàn lực vào Kubernetes, công cụ có persistent volume hoàn thiện nhất, và chúng tôi có nhiều kinh nghiệm vận hành với nó.

Chỉ vì bạn có ổ cứng cục bộ không có nghĩa lúc nào cũng nên dùng nó. Nhiều năm trước, khi là thực tập sinh mùa hè ở một công ty dịch vụ tài chính, tôi được giao viết một ứng dụng tạo tải (load generator) để kiểm thử cách phần mềm tài chính của công ty xử lý các mẫu traffic khác nhau. Ứng dụng này cần ghi lại các response nhận được từ phần mềm tài chính, và vì lúc đó chẳng biết gì về lưu trữ dữ liệu, tôi quyết định ghi dữ liệu đó ra file trên ổ cứng cục bộ, bằng một định dạng file tự chế. Điều này nhanh chóng dẫn tới vấn đề:

- **Truy vấn dữ liệu**: Khi tôi bắt đầu chạy test bằng ứng dụng tạo tải, đồng nghiệp hỏi tôi về kết quả. Bao nhiêu phần trăm request thành công? Request trung bình mất bao lâu? Tôi nhận được những response code nào? Để trả lời từng câu hỏi, tôi phải viết thêm ngày càng nhiều code để rút thông tin từ định dạng file tự chế.
- **Tiến hóa định dạng dữ liệu**: Thỉnh thoảng tôi phải cập nhật định dạng file mà ứng dụng tạo tải dùng, để rồi sau đó nhận ra mình không còn đọc được các file viết theo định dạng cũ.
- **Xử lý concurrency**: Để tạo đủ tải, tôi nhận ra mình phải chạy ứng dụng tạo tải trên nhiều máy. Code của tôi hoàn toàn không xử lý được việc này, vì nó chỉ biết ghi dữ liệu trên một máy và không xử lý được concurrency.

Rốt cuộc mùa hè kết thúc, và tôi hết thời gian trước khi sửa được tất cả các vấn đề đó. Tôi ngờ rằng công ty đã lặng lẽ bỏ ứng dụng tạo tải của tôi sau đó. Những vấn đề tôi gặp — truy vấn dữ liệu, tiến hóa định dạng dữ liệu, xử lý concurrency — là thứ bạn phải đối mặt bất cứ khi nào lưu dữ liệu. Như bạn sẽ sớm thấy, giải quyết chúng mất rất nhiều thời gian (hàng thập kỷ), nên bất cứ khi nào cần lưu dữ liệu, thay vì dùng định dạng file tự chế trên ổ cứng cục bộ, bạn nên lưu nó trong một *data store* chuyên dụng và trưởng thành.

Bạn sẽ thấy các ví dụ về data store ở phần sau của chương, như relational database, document store và key-value store. Hiện giờ, điều cốt lõi là các data store chuyên dụng này phải là những hệ thống stateful duy nhất trong kiến trúc của bạn — tức là những hệ thống duy nhất dùng ổ cứng cục bộ để lưu dữ liệu lâu dài (*persistent data*). Mọi ứng dụng của bạn nên stateless, chỉ dùng ổ cứng cục bộ để chứa dữ liệu ephemeral mà mất cũng không sao. Giữ ứng dụng stateless giúp chúng dễ deploy, bảo trì và scale hơn, và bảo đảm dữ liệu của bạn nằm trong những hệ thống được thiết kế để lưu dữ liệu (có sẵn giải pháp cho truy vấn, định dạng dữ liệu, concurrency, v.v.).

> **Điểm cốt lõi 1**
>
> Giữ ứng dụng stateless. Lưu toàn bộ dữ liệu trong các data store chuyên dụng.

Giờ hãy chuyển sự chú ý sang một số data store chuyên dụng đó, bắt đầu với primary data store của phần lớn công ty: relational database.

## Primary data store: Relational database

*Relational database* đã là giải pháp lưu trữ dữ liệu thống trị suốt nhiều thập kỷ — và có lý do chính đáng. Chúng linh hoạt; làm rất tốt việc duy trì tính toàn vẹn và nhất quán của dữ liệu; có thể cấu hình để đạt scalability và availability đáng kinh ngạc; có mô hình bảo mật mạnh; có hệ sinh thái công cụ, nhà cung cấp và developer khổng lồ; lưu dữ liệu hiệu quả (về thời gian lẫn không gian); và là công nghệ lưu trữ dữ liệu trưởng thành nhất hiện có.

Điểm cuối, độ trưởng thành của relational database, đáng để chú ý. Hãy xem thời điểm phát hành đầu tiên của một số relational database phổ biến nhất ([danh sách đầy đủ](https://oreil.ly/LEq8b)): Oracle (1979), Microsoft SQL Server (1989), MySQL (1995), PostgreSQL (1996, dù nó phát triển từ một codebase ra đời từ thập niên 1970) và SQLite (2000). Các database này đã được phát triển suốt 25–50 năm, và đến nay vẫn đang được phát triển tích cực.

Lưu trữ dữ liệu không phải công nghệ có thể phát triển nhanh. Như Joel Spolsky viết, [phần mềm tốt cần](https://oreil.ly/ad-Ba) [*ít nhất*](https://oreil.ly/ad-Ba) [một thập kỷ để phát triển](https://oreil.ly/ad-Ba); với database, có lẽ gần hai thập kỷ. Đó là thời gian cần để xây một phần mềm có thể được tin tưởng giao cho một trong những tài sản giá trị nhất của công ty bạn, dữ liệu, để bạn yên tâm rằng nó sẽ không làm mất, không làm hỏng và không làm rò rỉ dữ liệu.

Một trong những điểm cốt lõi của Chương 8 là bạn không nên tự chế cryptography trừ khi được đào tạo sâu rộng và có nhiều kinh nghiệm trong lĩnh vực đó; data store cũng vậy. Lần duy nhất việc tự tạo data store có lý là khi use case của bạn nằm ngoài khả năng của mọi data store hiện có, một chuyện hiếm gặp, thường chỉ xảy ra ở quy mô khổng lồ (quy mô của Google, Meta hay X). Và kể cả khi đó, chỉ làm nếu bạn có ít nhất một thập kỷ để dành cho nó.

> **Điểm cốt lõi 2**
>
> Đừng tự chế data store; luôn dùng các giải pháp có sẵn, trưởng thành, đã qua thực chiến và được chứng minh.

Relational database không chỉ là giải pháp trưởng thành, mà như bạn sẽ sớm thấy, chúng còn cung cấp bộ công cụ khiến chúng đủ tin cậy và linh hoạt để xử lý vô số use case đáng kinh ngạc, từ việc nhúng trực tiếp trong ứng dụng (SQLite có thể chạy in-process hay thậm chí trong trình duyệt) cho tới cluster hàng nghìn server lưu hàng petabyte dữ liệu. So với vậy, gần như mọi công nghệ lưu trữ dữ liệu khác bạn sẽ học trong chương này đều trẻ hơn relational database rất nhiều, và chỉ được thiết kế cho một tập use case hẹp. Vì thế phần lớn công ty dùng relational database làm *primary data store* — *source of truth* (nguồn sự thật) cho dữ liệu của họ.

Trong mục này, ta sẽ xem qua cách relational database xử lý các khái niệm lưu trữ dữ liệu sau:

- Đọc và ghi dữ liệu
- ACID transaction
- Schema và constraint

Ở phần sau của chương, bạn có thể so sánh cách các data store khác xử lý những khái niệm này. Hãy bắt đầu với đọc và ghi dữ liệu.

### Đọc và ghi dữ liệu

Relational database lưu dữ liệu trong các *table*, biểu diễn một tập các mục liên quan. Mỗi mục được lưu trong một *row*, và mọi row trong một table đều có cùng các *column*. Ví dụ, nếu đang làm website cho một ngân hàng và cần lưu dữ liệu về khách hàng, bạn có thể có table `customers` với mỗi row biểu diễn một khách hàng dưới dạng tuple gồm `id`, `name`, `date_of_birth` và `balance`, như Bảng 9-1.

**Bảng 9-1. Table `customers`**

| `id` | `name` | `date_of_birth` | `balance` |
|---|---|---|---|
| 1 | Brian Kim | 1948-09-23 | 1500 |
| 2 | Karen Johnson | 1989-11-18 | 4853 |
| 3 | Wade Feinstein | 1965-02-29 | 2150 |

Relational database yêu cầu bạn định nghĩa một *schema* mô tả cấu trúc của mỗi table trước khi có thể ghi dữ liệu vào table đó. Bạn sẽ thấy cách định nghĩa schema cho table `customers` ở Bảng 9-1 ngay sau đây trong chương. Hiện giờ, cứ giả sử schema đã tồn tại và tập trung vào cách đọc và ghi dữ liệu. Để tương tác với relational database, bạn dùng *Structured Query Language* (SQL).

> **Coi chừng rắn: SQL có nhiều phương ngữ**
>
> Về lý thuyết, SQL là ngôn ngữ được American National Standards Institute (ANSI) và ISO chuẩn hóa, và giống nhau trên mọi relational database. Trên thực tế, mỗi relational database có phương ngữ SQL riêng hơi khác nhau. Trong sách này, tôi tập trung vào các khái niệm SQL áp dụng cho mọi relational database, nhưng tôi phải test code của mình ở *đâu đó*, nên các ví dụ này dùng phương ngữ PostgreSQL.

SQL để ghi dữ liệu là câu lệnh `INSERT INTO`, theo sau là tên table, các column cần chèn và các giá trị đưa vào những column đó. Ví dụ 9-1 cho thấy cách chèn ba row từ Bảng 9-1 vào table `customers`.

**Ví dụ 9-1. Chèn dữ liệu vào table** `customers` **(**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```sql
INSERT INTO customers (name, date_of_birth, balance)
VALUES                ('Brian Kim', '1948-09-23', 1500);

INSERT INTO customers (name, date_of_birth, balance)
VALUES                ('Karen Johnson', '1989-11-18', 4853);

INSERT INTO customers (name, date_of_birth, balance)
VALUES                ('Wade Feinstein', '1965-02-25', 2150);
```

Làm sao biết các câu lệnh `INSERT` này đã chạy được? Một cách là thử đọc dữ liệu ra lại. Để đọc dữ liệu từ relational database, bạn dùng cùng ngôn ngữ, SQL, để viết *query*. Cú pháp SQL cho query là câu lệnh `SELECT`, theo sau là các column muốn chọn, hoặc ký tự đại diện `*` cho mọi column, rồi `FROM`, rồi tên table cần truy vấn. Ví dụ 9-2 cho thấy cách lấy toàn bộ dữ liệu từ table `customers`.

**Ví dụ 9-2. Truy vấn toàn bộ dữ liệu từ table** `customers` **(**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```text
SELECT * FROM customers;

 id |      name      | date_of_birth | balance
----+----------------+---------------+---------
  1 | Brian Kim      | 1948-09-23    |    1500
  2 | Karen Johnson  | 1989-11-18    |    4853
  3 | Wade Feinstein | 1965-02-25    |    2150
```

Đúng như mong đợi, query này trả về ba row đã chèn ở Ví dụ 9-1. Bạn có thể lọc kết quả bằng cách thêm mệnh đề `WHERE` với các điều kiện cần khớp. Ví dụ 9-3 là một SQL query chọn những khách hàng sinh sau năm 1950, sẽ chỉ trả về hai trong ba row.

**Ví dụ 9-3. Tìm khách hàng sinh sau năm 1950 (**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```text
SELECT * FROM customers WHERE date_of_birth > '1950-12-31';

 id |      name      | date_of_birth | balance
----+----------------+---------------+---------
  2 | Karen Johnson  | 1989-11-18    |    4853
  3 | Wade Feinstein | 1965-02-25    |    2150
```

SQL có mặt khắp nơi trong thế giới phần mềm, nên đáng bỏ thời gian học, vì nó sẽ giúp bạn xây ứng dụng, tối ưu hiệu năng, phân tích dữ liệu và hơn thế nữa. Dù vậy, đi vào mọi chi tiết của SQL nằm ngoài phạm vi cuốn sách; nếu quan tâm, hãy xem [tài liệu đọc thêm Chương 9](https://oreil.ly/r7GFZ). Hiện giờ tôi chỉ nói rằng SQL và mô hình quan hệ cực kỳ linh hoạt, cho phép bạn truy vấn dữ liệu theo vô số cách; ví dụ, bạn có thể dùng `WHERE` để lọc dữ liệu; `ORDER BY` để sắp xếp; `GROUP BY` để nhóm; `JOIN` để truy vấn dữ liệu từ nhiều table; `COUNT`, `SUM`, `AVG` và nhiều *aggregate function* khác để tính toán trên dữ liệu; *index* để query nhanh hơn; v.v. Nếu hồi làm thực tập sinh mùa hè tôi dùng relational database cho ứng dụng tạo tải đó, tôi đã có thể thay hàng nghìn dòng code truy vấn tự viết bằng chục dòng SQL.

Sự linh hoạt và sức biểu đạt của SQL là một trong nhiều lý do phần lớn công ty dùng relational database làm primary data store. Một lý do lớn khác là ACID transaction, như phần tiếp theo sẽ bàn.

### ACID transaction

*Transaction* là một tập các thao tác gắn kết với nhau cần được thực hiện như một đơn vị. Trong relational database, transaction phải đáp ứng bốn tính chất sau:

- **Atomicity**: Hoặc mọi thao tác trong transaction đều diễn ra, hoặc không thao tác nào diễn ra. Không cho phép thành công một phần hay thất bại một phần.
- **Consistency**: Các thao tác luôn để dữ liệu ở trạng thái hợp lệ theo mọi quy tắc và constraint bạn đã định nghĩa trong database.
- **Isolation**: Dù các transaction có thể diễn ra đồng thời, kết quả phải giống như thể chúng diễn ra tuần tự.
- **Durability**: Khi transaction đã hoàn tất, nó được ghi xuống persistent storage (thường là ổ cứng), để ngay cả khi hệ thống gặp sự cố, transaction đó không bị mất.

Bốn tính chất này ghép lại thành từ viết tắt *ACID*, và đây là một trong những tính chất định danh của gần như mọi relational database. Ví dụ, quay lại ví dụ ngân hàng với table `customers`, giả sử ngân hàng thu phí thường niên 100 USD với mỗi khách hàng. Khi đến hạn thu, bạn có thể dùng câu lệnh SQL `UPDATE` để trừ 100 USD của mọi khách hàng, như Ví dụ 9-4.

**Ví dụ 9-4. Trừ 100 USD của mọi khách hàng (**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```sql
UPDATE customers
SET balance = balance - 100;
```

Relational database sẽ áp dụng thay đổi này cho mọi khách hàng trong một ACID transaction duy nhất. Hoặc transaction hoàn tất thành công và mọi khách hàng đều bị trừ 100 USD, hoặc không khách hàng nào bị ảnh hưởng. Điều này có vẻ hiển nhiên, nhưng nhiều data store bạn sẽ thấy ở phần sau của chương *không* hỗ trợ ACID transaction, nên những data store đó có thể crash giữa chừng transaction này, để lại một số khách hàng bị trừ 100 USD còn số khác không bị.

Relational database cũng hỗ trợ transaction trải trên nhiều câu lệnh. Ví dụ kinh điển là chuyển tiền, như chuyển 100 USD từ khách hàng có ID 1 (Brian Kim) sang khách hàng có ID 2 (Karen Johnson), như Ví dụ 9-5.

**Ví dụ 9-5. Chuyển 100 USD từ khách hàng 1 sang khách hàng 2 (**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```sql
START TRANSACTION;
    UPDATE customers
    SET balance = balance - 100
    WHERE id = 1;

    UPDATE customers
    SET balance = balance + 100
    WHERE id = 2;
COMMIT;
```

Mọi câu lệnh giữa `START TRANSACTION` và `COMMIT` sẽ thực thi như một ACID transaction duy nhất, bảo đảm một tài khoản giảm số dư 100 USD và tài khoản kia tăng 100 USD, hoặc không tài khoản nào bị ảnh hưởng. Nếu dùng một trong các data store ở phần sau của chương không hỗ trợ ACID transaction, bạn có thể rơi vào trạng thái dở dang không nhất quán. Ví dụ, câu lệnh đầu hoàn tất, trừ 100 USD, nhưng data store crash trước khi câu lệnh thứ hai chạy, và kết quả là 100 USD bốc hơi. Với relational database, chuyện này không thể xảy ra, bất kể crash hay concurrency. Đây là lý do lớn khiến relational database là lựa chọn tuyệt vời để làm source of truth cho công ty bạn. Một lý do lớn khác để dùng relational data store là khả năng hỗ trợ schema và constraint, như phần tiếp theo sẽ bàn.

### Schema và constraint

Relational database yêu cầu bạn định nghĩa schema cho mỗi table trước khi có thể đọc và ghi dữ liệu vào table đó. Để định nghĩa schema, bạn lại dùng SQL, lần này là câu lệnh `CREATE TABLE`, theo sau là tên table và danh sách column. Ví dụ 9-6 là SQL tạo table customers ở Bảng 9-1.

**Ví dụ 9-6. Tạo table** `customers` **(**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```sql
CREATE TABLE customers (
   id            SERIAL PRIMARY KEY,
   name          VARCHAR(128),
   date_of_birth DATE,
   balance       INT
);
```

Code này tạo table tên `customers` với các column `id`, `name`, `date_of_birth` và `balance`. Lưu ý rằng schema còn gồm các *integrity constraint* để thực thi business rule, chẳng hạn:

- **Domain constraint**: Chúng giới hạn loại dữ liệu bạn có thể lưu trong table. Ví dụ, mỗi column có một kiểu, như `INT`, `VARCHAR` và `DATE`, nên database sẽ ngăn bạn chèn dữ liệu sai kiểu. Ngoài ra, column `id` khai báo `SERIAL`, là một *pseudo type* (một bí danh) cho bạn cách tiện lợi để nắm ba domain constraint: thứ nhất, đặt kiểu của column `id` là `INT`; thứ hai, thêm constraint `NOT NULL`, nên database không cho chèn row thiếu giá trị ở column này; thứ ba, đặt giá trị mặc định của column này là một *sequence tự tăng*, sinh ra ID tăng đơn điệu, được bảo đảm là duy nhất cho mỗi row mới. Vì thế column `id` có các ID 1, 2, 3 ở Ví dụ 9-2.
- **Key constraint**: *Primary key* là một hoặc nhiều column có thể dùng để định danh duy nhất từng row trong table. Ví dụ 9-6 đặt `id` làm primary key, nên database bảo đảm mọi row có giá trị duy nhất ở column này.
- **Foreign-key constraint**: Chúng cho phép một table tham chiếu tới table khác. Ví dụ, vì khách hàng ngân hàng có thể có hơn một tài khoản, mỗi tài khoản có số dư riêng, thay vì có một column `balance` duy nhất trong table `customers`, bạn có thể tạo một table riêng tên `accounts`, như Ví dụ 9-7.

**Ví dụ 9-7. Tạo table** `accounts` **(**[***ch9/sql/bank-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/bank-example.sql)**)**

```sql
CREATE TABLE accounts (
    account_id      SERIAL PRIMARY KEY,  ❶
    account_type    VARCHAR(20),  ❷
    balance         INT,  ❸
    customer_id     INT REFERENCES customers(id)  ❹
);
```

Table `accounts` có các column sau:

❶ ID duy nhất cho mỗi tài khoản (primary key).

❷ Loại tài khoản (ví dụ thanh toán hay tiết kiệm).

❸ Số dư của tài khoản.

❹ ID của khách hàng sở hữu tài khoản này. Từ khóa `REFERENCES` đánh dấu column này là foreign key trỏ tới column `id` của table `customers`. Điều này ngăn bạn vô tình chèn vào table `accounts` một row có customer ID không hợp lệ.

Foreign-key constraint là một đặc trưng định danh khác của relational database — thêm một lý do lớn khiến chúng là source of truth tốt. Các constraint này cho phép bạn biểu đạt và thực thi quan hệ giữa các table (đó chính là ý của chữ “relational” trong “relational database”), điều thiết yếu để duy trì *referential integrity* (toàn vẹn tham chiếu) của dữ liệu.

> **Điểm cốt lõi 3**
>
> Dùng relational database làm primary data store (source of truth), vì chúng an toàn, tin cậy, trưởng thành, và hỗ trợ schema, integrity constraint, foreign-key constraint, join, ACID transaction và một ngôn ngữ truy vấn linh hoạt (SQL).

Ngoài việc dùng `CREATE TABLE` để định nghĩa schema cho table mới, bạn có thể dùng `ALTER TABLE` để sửa schema của table đã có (ví dụ thêm column mới). Cẩn thận định nghĩa và sửa đổi schema là điều cho phép bạn tiến hóa nơi lưu dữ liệu theo thời gian mà không vướng vấn đề tương thích ngược, như tôi đã gặp với ứng dụng tạo tải.

Ban đầu, bạn có thể quản lý schema thủ công, kết nối trực tiếp vào database và tự tay chạy các lệnh `CREATE TABLE` và `ALTER TABLE`. Tuy nhiên, như thường thấy với việc thủ công, làm vậy trở nên dễ sai và tẻ nhạt. Theo thời gian, số lệnh `CREATE TABLE` và `ALTER TABLE` chồng chất, và khi ngày càng nhiều environment cần thiết lập database schema (ví dụ dev, stage, prod), bạn sẽ cần cách quản lý database schema bài bản hơn. Giải pháp, như bạn đã thấy ở Chương 2, là quản lý schema dưới dạng code.

Cụ thể, các công cụ *schema migration* có thể giúp, như Redgate Flyway, Liquibase và Knex.js ([danh sách đầy đủ](https://oreil.ly/x58wd)). Các công cụ này cho phép bạn định nghĩa schema ban đầu và mọi sửa đổi về sau dưới dạng code, thường là một chuỗi *migration file* có thứ tự mà bạn check in vào version control. Ví dụ, Flyway dùng SQL chuẩn trong các file *.sql* (ví dụ *v1_create_customers.sql*, *v2_create_accounts.sql* và *v3_update_customers.sql*), còn Knex.js dùng một JavaScript DSL trong các file *.js* (ví dụ *20240825_create_customers.js*, *20240827_create_accounts.js* và *20240905_update_customers.js*). Bạn áp dụng các migration file này bằng công cụ schema migration, công cụ theo dõi file nào đã được áp dụng và file nào chưa, nên dù database đang ở trạng thái nào, hay bạn chạy công cụ migration bao nhiêu lần, bạn vẫn yên tâm database sẽ kết thúc với schema mong muốn.

Khi bạn thay đổi ứng dụng, các phiên bản code mới sẽ dựa vào phiên bản mới của database schema. Để bảo đảm các phiên bản này được tự động deploy lên từng environment, bạn cần tích hợp công cụ schema migration vào CI/CD pipeline (điều bạn đã học ở Chương 5). Một cách là chạy schema migration trong phần boot code của ứng dụng, ngay trước khi ứng dụng bắt đầu lắng nghe request. Ưu điểm chính của cách này là nó không chỉ hoạt động ở các environment dùng chung (ví dụ dev, stage, prod), mà cả ở môi trường cục bộ của từng developer, vừa tiện, vừa bảo đảm schema migration của bạn liên tục được test. Nhược điểm chính là migration đôi khi mất nhiều thời gian, và nếu ứng dụng boot quá lâu, một số công cụ orchestration sẽ tưởng có vấn đề và cố deploy lại ứng dụng trước khi migration kịp xong. Ngoài ra, nếu đang chạy ứng dụng serverless, vốn đã khổ vì cold start, bạn không nên thêm vào boot code bất cứ thứ gì làm chuyện đó tệ hơn. Trong những trường hợp này, tốt hơn là chạy migration như một bước riêng trong deployment pipeline, ngay trước khi deploy ứng dụng.

Giờ bạn đã thấy các khái niệm đằng sau relational database, hãy xem chúng hoạt động qua một ví dụ thực tế.

### Ví dụ: PostgreSQL, Lambda và schema migration

Trong mục này, bạn sẽ đi qua một ví dụ deploy PostgreSQL, một relational database mã nguồn mở phổ biến, bằng Relational Database Service (RDS) của Amazon, một service được quản lý hoàn toàn, cung cấp cách an toàn, tin cậy và scale được để chạy nhiều loại relational database, gồm PostgreSQL, MySQL, Microsoft SQL Server và Oracle Database. Sau đó bạn sẽ quản lý schema của database này bằng Knex.js và deploy một Lambda function chạy ứng dụng Node.js kết nối tới database PostgreSQL qua TLS và chạy các query.

Các bước thiết lập như sau:

1. Tạo một OpenTofu module.
2. Tạo schema migration.
3. Tạo Lambda function.

Hãy bắt đầu với việc tạo OpenTofu module.

#### Tạo OpenTofu module

> **Code ví dụ**
>
> Xin nhắc lại, bạn có thể tìm mọi code ví dụ trong [repo trên GitHub](https://github.com/brikis98/devops-book) của sách.

Vào thư mục bạn vẫn dùng cho các ví dụ của sách, tạo một thư mục con mới cho chương này, và bên trong đó tạo một OpenTofu root module mới tên `lambda-rds`:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch9/tofu/live/lambda-rds
$ cd ch9/tofu/live/lambda-rds
```

Bạn có thể deploy PostgreSQL trên RDS bằng một module tái sử dụng tên `rds-postgres`, nằm trong repo code mẫu của sách ở thư mục *ch9/tofu/modules/rds-postgres*. Để dùng module này, tạo file *main.tf* trong module `lambda-rds`, với nội dung ban đầu như Ví dụ 9-8.

**Ví dụ 9-8. Deploy PostgreSQL trên RDS (**[***ch9/tofu/live/lambda-rds/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "rds_postgres" {
  source  = "brikis98/devops/book//modules/rds-postgres"
  version = "1.0.0"

  name              = "bank"  ❶
  instance_class    = "db.t4g.micro"  ❷
  allocated_storage = 20  ❸
  username          = var.username  ❹
  password          = var.password  ❺
}
```

Code này deploy PostgreSQL trên RDS, với cấu hình sau:

❶ Đặt tên database là `bank`, vì bạn sẽ dùng database này cho ví dụ ngân hàng đã thấy ở phần trước của chương.

❷ Dùng một RDS instance cỡ micro, thuộc AWS free tier.

❸ Cấp 20 GB dung lượng đĩa cho database instance.

❹ Đặt username của master user bằng một input variable bạn sẽ định nghĩa ngay sau đây.

❺ Đặt password của master user bằng một input variable bạn sẽ định nghĩa ngay sau đây.

Thêm file *variables.tf* với các input variable như Ví dụ 9-9.

**Ví dụ 9-9. Input variable (**[***ch9/tofu/live/lambda-rds/variables.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/variables.tf)**)**

```hcl
variable "username" {
  description = "Username for master DB user."
  type        = string
}

variable "password" {
  description = "Password for master DB user."
  type        = string
  sensitive   = true
}
```

Các input variable này cho phép bạn truyền username và password vào qua environment variable, nên bạn không phải đặt các secret này trực tiếp trong code (như đã học ở Chương 8, đừng lưu secret dưới dạng plaintext!). Tiếp theo, cập nhật *main.tf* với code ở Ví dụ 9-10 để deploy một Lambda function.

**Ví dụ 9-10. Deploy một Lambda function (**[***ch9/tofu/live/lambda-rds/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/main.tf)**)**

```hcl
module "app" {
  source  = "brikis98/devops/book//modules/lambda"
  version = "1.0.0"

  name        = "lambda-rds-app"
  src_dir     = "${path.module}/src"  ❶
  handler     = "app.handler"
  runtime     = "nodejs20.x"
  memory_size = 128
  timeout     = 5

  environment_variables = {  ❷
    NODE_ENV    = "production"
    DB_NAME     = module.rds_postgres.db_name
    DB_HOST     = module.rds_postgres.hostname
    DB_PORT     = module.rds_postgres.port
    DB_USERNAME = var.username
    DB_PASSWORD = var.password
  }

  create_url = true  ❸
}
```

Code này dùng cùng module `lambda` bạn đã thấy nhiều lần trong sách để deploy một ứng dụng Node.js serverless:

❶ Mã nguồn của function sẽ nằm trong thư mục *src*. Bạn sẽ thấy code này ngay sau đây.

❷ Dùng environment variable để truyền cho Lambda function mọi thông tin về database, gồm tên database, hostname, port, username và password.

❸ Tạo một Lambda function URL sẽ kích hoạt Lambda function khi có request HTTP(S).

Cuối cùng, thêm các output variable cho Lambda function URL, cùng tên, host và port của database, vào file *outputs.tf*, như Ví dụ 9-11.

**Ví dụ 9-11. Output variable (**[***ch9/tofu/live/lambda-rds/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/outputs.tf)**)**

```hcl
output "function_url" {
  description = "The URL of the Lambda function"
  value       = module.app.function_url
}

output "db_name" {
  description = "The name of the database"
  value       = module.rds_postgres.db_name
}

output "db_host" {
  description = "The hostname of the database"
  value       = module.rds_postgres.hostname
}

output "db_port" {
  description = "The port of the database"
  value       = module.rds_postgres.port
}
```

Giờ code OpenTofu đã được định nghĩa, hãy chuyển sang schema migration.

#### Tạo schema migration

Để tạo schema migration, tạo thư mục *src* trong module `lambda-rds`:

```bash
$ mkdir -p src
$ cd src
```

Tiếp theo, tạo file *package.json* với nội dung như Ví dụ 9-12.

**Ví dụ 9-12.** ***package.json*** **tối thiểu (**[***ch9/tofu/live/lambda-rds/src/package.json***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/src/package.json)**)**

```json
{
  "name": "lambda-rds-example",
  "version": "0.0.1",
  "description": "Example app 'Fundamentals of DevOps and Software Delivery'",
  "author": "Yevgeniy Brikman"
}
```

Giờ bạn có thể cài các dependency cần thiết bằng cách chạy các lệnh sau trong thư mục *src*:

```bash
$ npm install knex pg --save
$ npm install knex --global
```

Các lệnh này cài những dependency sau:

```text
knex
```

Đây là thư viện Knex.js. Lệnh `npm install` đầu tiên cài nó để Lambda function dùng được, còn lệnh `npm install` thứ hai cài nó với flag `--global` để dùng được như một công cụ CLI trong terminal của bạn.

```text
pg
```

Đây là thư viện `node-postgres` mà Knex.js sẽ dùng để nói chuyện với PostgreSQL.

Giờ bạn đã sẵn sàng cấu hình cách Knex.js kết nối tới PostgreSQL. Knex.js sẽ giao tiếp với PostgreSQL qua mạng, và để bảo vệ giao tiếp này, PostgresSQL mã hóa kết nối bằng TLS (bạn đã học ở Chương 8). Để xác thực TLS certificate của database, bạn cần làm hai bước sau:

1. **Tải certificate của CA đã ký TLS certificate của PostgreSQL:** Vì bạn dùng RDS để chạy PostgreSQL, AWS là CA. Tải certificate của nó cho region `us-east-2` từ [website AWS](https://oreil.ly/foDbC), ở định dạng PEM. Lưu với tên file *rds-us-east-2-ca-cert.pem* trong thư mục *src*.
2. **Cấu hình ứng dụng tin cậy CA certificate:** Cấu hình Knex.js dùng CA certificate bằng cách tạo file *knexfile.js*, với nội dung như Ví dụ 9-13.

**Ví dụ 9-13. Cấu hình Knex.js (**[***ch9/tofu/live/lambda-rds/src/knexfile.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/src/knexfile.js)**)**

```javascript
const fs = require('fs').promises;

module.exports = {
❶
  client: 'postgresql',

  connection: async () => {
❷
    const rdsCaCert = await fs.readFile('rds-us-east-2-ca-cert.pem');

❸
    return {
      database: process.env.DB_NAME,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USERNAME || process.env.TF_VAR_username,
      password: process.env.DB_PASSWORD || process.env.TF_VAR_password,
      ssl: {rejectUnauthorized: true, ca: rdsCaCert.toString()}
    }
  },

❹
  debug: true
};
```

Code này cấu hình Knex.js như sau:

❶ Dùng thư viện PostgreSQL (`node-postgres`) để nói chuyện với database.

❷ Đọc CA certificate bạn vừa tải từ website AWS.

❸ JSON object này cấu hình kết nối để dùng tên database, host, port, username và password lấy từ các environment variable bạn đã truyền cho Lambda function trong code OpenTofu, và để xác thực TLS certificate bằng CA cert bạn đã đọc ở ❷. Lưu ý code này cũng cho phép truyền username và password của database qua các environment variable dạng `TF_VAR_xxx`; bạn sẽ thấy cách dùng ngay sau đây.

❹ Bật debug logging để bạn thấy các query Knex.js đang chạy.

Tiếp theo, tạo schema migration đầu tiên như sau:

```bash
$ knex migrate:make create_customers_tables
```

Lệnh này tạo thư mục *migrations*, và trong đó một file tên *<TIMESTAMP>_create_customers_table.js*, với *TIMESTAMP* là thời điểm bạn chạy lệnh `knex migrate:make`. Thay nội dung file này bằng Ví dụ 9-14.

**Ví dụ 9-14. Định nghĩa schema migration cho table** `customers` **(**[***ch9/tofu/live/lambda-rds/src/migrations/20240828131226_create_customers_tables.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/src/migrations/20240828131226_create_customers_tables.js)**)**

```javascript
exports.up = async (knex) => {  ❶
  await knex.schema
    .createTable('customers', (table) => {  ❷
      table.increments('id').primary();
      table.string('name', 128);
      table.date('date_of_birth');
      table.integer('balance');
    });

  return knex('customers').insert([  ❸
    {name: 'Brian Kim', date_of_birth: '1948-09-23', balance: 1500},
    {name: 'Karen Johnson', date_of_birth: '1989-11-18', balance: 4853},
    {name: 'Wade Feinstein', date_of_birth: '1965-02-25', balance: 2150}
  ]);
}

exports.down = async (knex) => {  ❹
  return knex.schema.dropTable('customers');
}
```

Với Knex.js, bạn quản lý schema trong các file *.js* tuần tự như sau:

❶ Hàm `up` là nơi bạn định nghĩa cách cập nhật database schema.

❷ Tạo table `customers` với cùng schema bạn thấy lần đầu ở Ví dụ 9-6, chỉ khác là thay vì dùng SQL thô (ví dụ `CREATE TABLE`), bạn dùng một JavaScript API kiểu fluent (ví dụ `createTable()`).

❸ Nạp một ít dữ liệu ban đầu vào database, thêm đúng ba khách hàng đã thấy ở Ví dụ 9-1 vào table `customers`, lại bằng JavaScript API kiểu fluent thay vì SQL thô.

❹ Hàm `down` là nơi bạn định nghĩa cách *hoàn tác* các thay đổi schema trong hàm `up`. Nhờ đó bạn có cách roll back thay đổi khi có bug, sự cố, hay trong lúc test. Code ở đây xóa table `customer`.

Giờ bạn đã định nghĩa xong schema migration, hãy viết Lambda function.

#### Tạo Lambda function

Hãy tạo một Lambda function có thể kết nối tới database PostgreSQL qua TLS, chạy vài query và trả kết quả dưới dạng JSON. Tạo *app.js*, entry point của function này, với nội dung như Ví dụ 9-15.

**Ví dụ 9-15. Lambda function (**[***ch9/tofu/live/lambda-rds/src/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/src/app.js)**)**

```javascript
const knex = require('knex');
const knexConfig = require('./knexfile.js');  ❶
const knexClient = knex(knexConfig);  ❷

exports.handler = async (event, context) => {
  const result = await knexClient('customers')  ❸
    .select()
    .where('date_of_birth', '>', '1950-12-31');
  return {  ❹
    statusCode: 200,
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({result})
  };
};
```

Code này làm những việc sau:

❶ Nạp cấu hình kết nối database từ *knexfile.js*.

❷ Tạo một Knex.js client, dùng cấu hình ở ❶.

❸ Dùng Knex.js client để chạy đúng query database bạn đã thấy ở Ví dụ 9-3, lấy mọi khách hàng sinh sau năm 1950.

❹ Trả kết quả query dưới dạng JSON.

Giờ bạn đã sẵn sàng deploy. Trước hết, đặt environment variable `TF_VAR_username` và `TF_VAR_password` bằng username và password của database master user:

```bash
$ export TF_VAR_username=(username)
$ export TF_VAR_password=(password)
```

Giờ bạn có thể deploy code như thường lệ: authenticate với AWS, rồi chạy `init` và `apply` từ thư mục *lambda-rds*:

```bash
$ cd ..
$ tofu init
$ tofu apply
```

RDS có thể mất 5–10 phút để deploy, nên bạn cần kiên nhẫn. Khi `apply` xong, bạn sẽ thấy một số output variable:

```text
function_url = "https://765syuwsz2.execute-api.us-east-2.amazonaws.com"
db_name = "bank"
db_port = 5432
db_host = "bank.c8kglmys7qwb.us-east-2.rds.amazonaws.com"
```

Giờ database PostgreSQL đã được deploy, bạn có thể dùng Knex CLI để áp dụng schema migration. Thông thường bạn sẽ tích hợp bước này vào CI/CD pipeline, nhưng trong ví dụ này, bạn có thể áp dụng schema migration từ máy của mình. Trước hết, bạn cần đưa tên, host và port của database vừa thấy trong output variable ra các environment variable mà *knexfile.js* mong đợi (bạn đã đưa username và password ra environment variable rồi):

```bash
$ export DB_NAME=bank
$ export DB_PORT=5432
$ export DB_HOST=(value of db_host output variable)
```

Tiếp theo, chạy `knex migrate:latest` trong thư mục *src* để áp dụng schema migration:

```bash
$ cd src
$ knex migrate:latest
Batch 1 run: 1 migrations
```

Nếu migration áp dụng thành công, database đã sẵn sàng để dùng. Để thử, sao chép URL trong output variable `function_url` và mở nó ra xem query database trong Lambda function đó có trả về các khách hàng sinh sau năm 1950 không:

```bash
$ curl https://<FUNCTION_URL>
{
  "result":[
    {"id":2,"name":"Karen Johnson","date_of_birth":"1989-11-18","balance":4853},
    {"id":3,"name":"Wade Feinstein","date_of_birth":"1965-02-25","balance":2150}
  ]
}
```

Nếu bạn thấy response JSON, chúc mừng, bạn đã áp dụng thành công schema migration lên một database PostgreSQL, và có một web app chạy trên AWS nói chuyện được với database PostgreSQL qua TLS!

> **Bắt tay vào làm**
>
> Dưới đây là vài bài tập bạn có thể tự làm ở nhà để đào sâu hơn:
>
> - Module `rds-postgres` deploy database vào các public subnet của default VPC. Hãy cập nhật code để deploy vào private subnet của một custom VPC (xem Chương 7). Bạn sẽ phải cập nhật cách Lambda function kết nối tới database (ví dụ xem [Amazon RDS Proxy](https://aws.amazon.com/rds/proxy)).
> - Lambda function đang dùng master user để truy vấn database. Hãy chuyển sang một database user có quyền hạn chế hơn.
> - Vì OpenTofu state của bạn giờ chứa password database (một secret), hãy [bật client-side encryption cho backend](https://oreil.ly/v6ei2), [để RDS quản lý password](https://oreil.ly/gFME2), hoặc dùng [IAM cho database authentication](https://oreil.ly/l-X_k).

Bạn có thể muốn chạy `tofu destroy` ngay để dọn hạ tầng, tránh phát sinh phí. Hoặc bạn có thể đợi tới phần sau của chương, khi cập nhật code ví dụ này để bật backup và replica cho database. Dù thế nào, nhớ commit code mới nhất vào Git.

Giờ bạn đã xem qua use case primary data store, hãy chuyển sang use case tiếp theo: caching.

## Caching: Key-value store và CDN

*Cache* là cách lưu một tập con dữ liệu để bạn có thể phục vụ dữ liệu đó với latency thấp hơn. Cache đạt latency thấp hơn primary data store nhờ lưu dữ liệu trong bộ nhớ thay vì trên đĩa (xem lại Bảng 6-1), và/hoặc lưu dữ liệu ở định dạng được tối ưu để lấy ra nhanh (ví dụ hash table) thay vì để truy vấn linh hoạt (ví dụ table quan hệ). Cache cũng có thể giảm latency ở primary data store bằng cách gánh bớt một phần workload của primary data store.

Phiên bản đơn giản nhất của cache là một hash table in-memory ngay trong code ứng dụng. Ví dụ 9-16 là ví dụ đã giản lược về một cache như vậy.

**Ví dụ 9-16. Một cache giản lược (**[***ch9/javascript/cache-example.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/javascript/cache-example.js)**)**

```javascript
const cache = {};  ❶
function query(key) {
  if (cache[key]) {  ❷
    return cache[key];
  }

  const result = expensiveQuery(key);  ❸
  cache[key] = result;
  return result;
}
```

Code này làm những việc sau:

❶ Cache là một hash table (còn gọi là map hay object) mà ứng dụng giữ trong bộ nhớ.

❷ Kiểm tra dữ liệu bạn muốn đã có trong cache chưa. Nếu có, trả về ngay, không phải chạy query tốn kém.

❸ Nếu dữ liệu chưa có trong cache, chạy query tốn kém, lưu kết quả vào cache (để các lần tra sau nhanh), rồi trả kết quả. Cách này gọi là *cache-aside strategy*.

Tôi gọi cách làm này là “giản lược” vì những lý do sau:

- **Dùng bộ nhớ**: Với code như trên, cache sẽ phình vô hạn, nên nếu có đủ nhiều key khác nhau, ứng dụng có thể hết bộ nhớ. Cơ chế caching thực tế thường cần cách cấu hình kích thước cache tối đa và chính sách evict dữ liệu khi vượt kích thước đó (ví dụ evict các entry cũ nhất hoặc ít dùng nhất).
- **Concurrency**: Tùy ngôn ngữ lập trình, bạn có thể phải dùng synchronization primitive (ví dụ locking) để xử lý các query đồng thời cùng cập nhật cache.
- **Cold start**: Nếu cache chỉ nằm trong bộ nhớ, thì cứ mỗi lần deploy lại ứng dụng, nó sẽ khởi động với cache rỗng, có thể gây vấn đề hiệu năng.
- **Cache invalidation**: Code này xử lý thao tác đọc nhưng không xử lý thao tác ghi. Mỗi khi ghi vào primary data store, bạn cũng cần cập nhật cache. Nếu không, các query về sau sẽ trả dữ liệu cũ (stale).

Vấn đề thứ nhất và thứ hai khá dễ giải quyết bằng code tốt hơn. Vấn đề thứ ba và thứ tư khó hơn. Riêng cache invalidation là một trong những bài toán khó hơn vẻ ngoài rất nhiều.[1] Chẳng hạn, nếu bạn có 20 replica của ứng dụng, tất cả đều có code giống ví dụ này, thì mỗi lần ghi vào primary data store, bạn phải tìm cách (a) phát hiện thay đổi đã xảy ra và (b) invalidate hoặc cập nhật 20 cache.

Vì thế, trừ những trường hợp đơn giản, cách phần lớn công ty xử lý caching là deploy một data store tập trung chuyên để cache. Nhờ vậy bạn tránh được cold start, và chỉ có một nơi phải cập nhật khi làm cache invalidation. Ví dụ, bạn có thể làm *write-through caching*: mỗi khi ghi vào primary data store, bạn cũng cập nhật cache. Hai loại data store phổ biến nhất dùng cho caching tập trung là key-value store và CDN.

### Key-value store

*Key-value store* được tối ưu cho đúng một use case: tra cứu nhanh theo một định danh đã biết (key). Về bản chất, chúng là một hash table phân tán trên nhiều server. Ý tưởng là deploy key-value store giữa app server và primary data store, như Hình 9-1, để các request có trong cache (*cache hit*) được trả về nhanh, không phải nói chuyện với primary data store, và chỉ những request không có trong cache (*cache miss*) mới đi tới primary data store (sau đó được thêm vào cache để tăng tốc các request về sau).

![Hình 9-1. Key-value store đóng vai trò cache giữa app server và primary data store](images/09-how-to-store-data/fig-01.png)

*Hình 9-1. Key-value store đóng vai trò cache giữa app server và primary data store*

Một số tên tuổi lớn trong mảng key-value store gồm Redis/Valkey[2] và Memcached ([danh sách đầy đủ](https://oreil.ly/wS3LS)). API của hầu hết key-value store chủ yếu chỉ có hai loại hàm, một để chèn cặp key-value và một để tra giá trị theo key. Ví dụ, với Redis, bạn dùng `SET` để chèn cặp key-value và `GET` để tra một key:

```text
$ SET key value
OK
$ GET key
value
```

Key-value store không yêu cầu bạn định nghĩa schema từ trước (đôi khi gọi là *schemaless*, nhưng đây là cách gọi sai, như bạn sẽ học ở mục “Schema và constraint”), nên bạn có thể lưu bất kỳ loại giá trị nào. Thông thường, giá trị là scalar đơn giản (ví dụ string, integer) hoặc *blob* chứa dữ liệu tùy ý mà key-value store không hiểu được bên trong. Vì data store chỉ biết key và các kiểu giá trị cơ bản, chức năng thường bị hạn chế. Bạn không nên trông đợi nó hỗ trợ query linh hoạt, join, foreign-key constraint, ACID transaction hay nhiều tính năng mạnh khác của relational database.

> **Điểm cốt lõi 4**
>
> Dùng key-value store để cache dữ liệu, tăng tốc query và giảm tải cho primary data store.

Bạn có thể tự deploy key-value store, hoặc dùng managed service như Redis Cloud và Amazon ElastiCache ([danh sách đầy đủ](https://oreil.ly/zBnLY)). Khi đã deploy key-value store, nhiều thư viện có thể tự động dùng chúng cho cache-aside và write-through caching mà bạn không phải tự triển khai các chiến lược đó. Ví dụ, bạn có thể tự động cache nội dung WordPress bằng plugin [Redis](https://oreil.ly/L5YW_) và [Memcached](https://oreil.ly/7R6Vf); và bạn có thể tự động cache mọi nội dung truy cập qua Java Database Connectivity (JDBC) API bằng [plugin Redis Smart Cache](https://oreil.ly/TlfMd).

Giờ hãy xem loại data store thứ hai thường dùng cho caching: CDN.

### CDN

*Content delivery network* (CDN) gồm các server phân bố khắp thế giới, gọi là *point of presence* (PoP), cache dữ liệu từ *origin server* của bạn (tức app server), và phục vụ dữ liệu đó từ một PoP gần người dùng nhất có thể. Trong khi key-value store nằm giữa app server và database, CDN nằm giữa người dùng và app server, như Hình 9-2.

![Hình 9-2. CDN đóng vai trò cache giữa người dùng và app server](images/09-how-to-store-data/fig-02.png)

*Hình 9-2. CDN đóng vai trò cache giữa người dùng và app server*

Khi người dùng gửi request, request đi tới PoP gần người dùng đó nhất trước, và nếu nội dung đã được cache, người dùng nhận response ngay. Nếu nội dung chưa được cache, PoP chuyển tiếp request tới origin server, cache response (để các request về sau nhanh), rồi trả về cho người dùng. Một số tên tuổi lớn trong mảng CDN gồm CloudFlare, Akamai, Fastly và Amazon Cloudfront ([danh sách đầy đủ](https://oreil.ly/YByBm)). CDN mang lại nhiều lợi thế:

- **Giảm latency**: Server CDN phân bố khắp thế giới; ví dụ Akamai có hơn 4.000 PoP ở hơn 130 quốc gia. Điều này cho phép bạn phục vụ nội dung từ những vị trí gần người dùng hơn, giảm latency đáng kể (xem lại Bảng 6-1), mà công ty không phải đầu tư thời gian và nguồn lực để deploy và bảo trì app server khắp thế giới.
- **Giảm tải**: Khi CDN đã cache response cho một key, nó không cần gửi request tới app server phía sau cho key đó nữa — ít nhất là cho tới khi dữ liệu trong cache hết hạn hoặc bị invalidate. Nếu bạn có *cache hit ratio* (tỉ lệ request là cache hit) tốt, điều này có thể giảm đáng kể tải cho các app server phía sau.
- **Cải thiện bảo mật**: Nhiều CDN cung cấp thêm các lớp bảo mật, như *web application firewall* (WAF), có thể kiểm tra và lọc traffic HTTP để ngăn một số loại tấn công (ví dụ SQL injection, XSS), và bảo vệ chống *distributed denial-of-service* (DDoS), che chắn bạn khỏi các nỗ lực ác ý làm quá tải server bằng traffic giả sinh ra từ các server khắp thế giới.
- **Lợi ích khác**: CDN dần cung cấp ngày càng nhiều tính năng cho phép bạn tận dụng mạng lưới PoP phân tán khổng lồ của chúng. Vài ví dụ: với *edge computing*, CDN cho phép bạn chạy những đoạn code nhỏ trên PoP, gần người dùng (gần “edge”) nhất có thể; với *compression*, CDN tự động dùng các thuật toán như gzip hay Brotli để giảm tối đa băng thông; và với *localization*, việc biết PoP cục bộ nào được dùng cho phép bạn chọn ngôn ngữ để phục vụ nội dung.

CDN giá trị nhất với nội dung giống nhau cho mọi người dùng và ít thay đổi. Ví dụ, báo chí thường có thể đẩy phần rất lớn traffic sang CDN, vì khi một bài đã đăng, người dùng nào cũng thấy cùng nội dung, và nội dung đó không được cập nhật quá thường xuyên. Ngược lại, mạng xã hội và phần mềm cộng tác không tận dụng CDN được nhiều như vậy, vì mỗi người dùng thấy nội dung khác nhau, và nội dung thay đổi thường xuyên.

> **Điểm cốt lõi 5**
>
> Dùng CDN để cache static content, giảm latency cho người dùng và giảm tải cho server.

Gần như mọi công ty đều có thể hưởng lợi từ CDN khi phục vụ *static content* (nội dung tĩnh) hoàn toàn, như ảnh, video, binary, JavaScript và CSS. Thay vì để app server phí CPU và bộ nhớ phục vụ static content, bạn có thể đẩy phần lớn việc này sang CDN. Thực tế, nhiều công ty chọn không để app server dính gì tới static content, kể cả làm origin server cho CDN, mà đẩy toàn bộ static content sang file server và object store chuyên dụng, như mô tả ở mục tiếp theo.

## File storage: File server và object store

Một loại dữ liệu mà phần lớn công ty phải xử lý ở dạng static file. Một số là file do developer của công ty tạo ra, như JavaScript, CSS và ảnh bạn dùng trên website. Số khác là file do khách hàng tạo, như ảnh và video người dùng tải lên một ứng dụng mạng xã hội.

Bạn có thể lưu static file trong một database thông thường (ví dụ dạng blob), ưu điểm là giữ toàn bộ dữ liệu trong một hệ thống duy nhất đã có sẵn kiểm soát bảo mật, backup dữ liệu, monitoring, v.v. Tuy nhiên, dùng database cho static content cũng có nhiều nhược điểm:

- **Database chậm hơn**: Lưu file trong database làm database phình to, khiến mọi thứ chậm đi. Database vốn đã là điểm nghẽn thường gặp của scalability và availability (bạn sẽ học ở mục “Scalability và availability”); lưu file trong đó chỉ làm tệ thêm.
- **Replica và backup chậm và đắt hơn**: Replicate và backup một database lớn hơn thì đắt và chậm hơn.
- **Latency tăng**: Phục vụ file từ database tới trình duyệt đòi hỏi bạn proxy từng file qua app server, làm tăng latency.
- **Overhead CPU, bộ nhớ và băng thông**: Proxy file trong database qua app server làm tăng mức dùng băng thông, CPU và bộ nhớ, cả ở app server lẫn database.

Thay vì lưu static file trong database, bạn thường lưu và phục vụ chúng từ file server hoặc object store chuyên dụng.

### File server

*File server* được thiết kế để lưu và phục vụ static content, như ảnh, video, binary, JavaScript và CSS, để app server của bạn có thể tập trung hoàn toàn vào phục vụ *dynamic content* (nội dung khác nhau theo từng người dùng và request). Request trước tiên đi tới CDN, CDN trả response ngay nếu đã cache, còn nếu chưa, CDN dùng app server và file server làm origin server tương ứng cho dynamic content và static content, như Hình 9-3.

![Hình 9-3. App server phục vụ dynamic content, file server phục vụ static content, CDN cache những gì có thể của cả hai](images/09-how-to-store-data/fig-03.png)

*Hình 9-3. App server phục vụ dynamic content, file server phục vụ static content, CDN cache những gì có thể của cả hai*

Hầu hết phần mềm web server và load balancer đều dễ dàng cấu hình để phục vụ file, gồm mọi phần mềm bạn thấy ở Chương 3 (ví dụ Apache, nginx, HAProxy). Phần khó là xử lý những việc sau:

- **Lưu trữ**: Bạn cần cung cấp đủ dung lượng ổ cứng để chứa file.
- **Metadata**: Bạn thường cần lưu metadata liên quan tới file, như chủ sở hữu, ngày tải lên và tag. Bạn có thể lưu metadata trên filesystem ngay cạnh file, nhưng cách phổ biến hơn là lưu trong một data store riêng (ví dụ relational database) giúp truy vấn metadata dễ hơn.
- **Bảo mật**: Bạn cần kiểm soát ai được tạo, đọc, cập nhật và xóa file. Bạn cũng có thể cần mã hóa dữ liệu khi lưu và khi truyền, như đã học ở Chương 8.
- **Scalability và availability**: Bạn có thể chứa mọi file trên một server duy nhất, nhưng như bạn biết từ Chương 3, một server đơn lẻ là single point of failure. Để chịu được nhiều traffic và chống chịu sự cố, bạn thường cần dùng nhiều server.

Giải quyết các vấn đề này với số lượng file nhỏ thì có thể đơn giản, nhưng nếu đạt tới quy mô của Snapchat, nơi người dùng tải lên hơn [4 tỷ ảnh mỗi ngày](https://oreil.ly/HWA4H), chúng trở thành thách thức đáng kể, đòi hỏi nhiều công cụ tự viết, số lượng khổng lồ server và ổ cứng, RAID, NFS, v.v. Một cách làm các thách thức này dễ hơn là đẩy phần lớn công việc này sang object store.

### Object store

*Object store* (đôi khi gọi là *blob store*) là hệ thống được thiết kế để lưu các object, hay blob, không cần hiểu bên trong (opaque), thường ở dạng file kèm metadata. Thông thường, đây là các cloud service, nên bạn có thể coi object store là file server dưới dạng service. Một số tên tuổi lớn trong mảng này là Amazon Simple Storage Service (S3), Google Cloud Storage (GCS) và Azure Blog Storage ([danh sách đầy đủ](https://oreil.ly/sv2SV)). Object store cung cấp sẵn giải pháp cho các thách thức bạn đã thấy với file server ở mục trước:

- **Lưu trữ**: Object store cung cấp dung lượng đĩa gần như không giới hạn, thường với giá thấp. Ví dụ, Amazon S3 khoảng 0,02 USD mỗi GB mỗi tháng, với free tier rộng rãi.
- **Metadata**: Hầu hết object store cho phép gắn metadata với mỗi file bạn tải lên. Chẳng hạn, S3 cho phép cấu hình cả metadata do hệ thống định nghĩa (ví dụ các HTTP header chuẩn như entity tag và content type, bạn sẽ thấy ở mục “Ví dụ: Phục vụ file bằng S3 và CloudFront”) lẫn metadata do người dùng định nghĩa (các cặp key-value tùy ý).
- **Bảo mật**: Hầu hết object store có access control và mã hóa. Ví dụ, S3 cung cấp IAM cho access control, TLS cho mã hóa khi truyền, và AES cho mã hóa khi lưu.
- **Scalability và availability**: Object store thường cung cấp scalability và availability ở mức ít công ty đạt được. Ví dụ, S3 cung cấp durability 99,999999999% và availability 99,99%.

Nhiều object store còn có nhiều tính năng hữu ích khác, như tự động lưu trữ (archive) hoặc xóa file cũ, replication giữa các data center ở các region khác nhau, tìm kiếm, analytics và tích hợp với compute.[3] Chính tổ hợp tính năng này khiến ngay cả những công ty vốn giữ mọi thứ on prem cũng thường tìm đến cloud và object store để lưu file.

> **Điểm cốt lõi 6**
>
> Dùng file server và object store để phục vụ static content, để app server tập trung phục vụ dynamic content.

Để hiểu rõ hơn về file storage, hãy đi qua một ví dụ.

### Ví dụ: Phục vụ file bằng S3 và CloudFront

Trong mục này, bạn sẽ thiết lập việc host static content scale được, highly available, phân bố toàn cầu qua ba bước sau:

1. Tạo một S3 bucket được cấu hình cho website hosting.
2. Tải static content lên S3 bucket.
3. Deploy CloudFront làm CDN phía trước S3 bucket.

Hãy bắt đầu với việc tạo S3 bucket.

#### Tạo S3 bucket được cấu hình cho website hosting

Vào thư mục bạn vẫn dùng cho các ví dụ của sách, và tạo thư mục cho một OpenTofu root module mới tên `static-website`:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch9/tofu/live/static-website
$ cd ch9/tofu/live/static-website
```

Bạn có thể deploy website trên S3 bằng module `s3-website`, nằm trong repo code mẫu của sách ở thư mục *ch9/tofu/modules/s3-website*. Module `s3-website` tạo một S3 bucket, cho phép truy cập công khai nội dung của nó, và cấu hình nó thành website, nghĩa là nó hỗ trợ redirect, trang lỗi, v.v. Để dùng module `s3-website`, tạo file *main.tf* trong module `static-website`, với nội dung như Ví dụ 9-17.

**Ví dụ 9-17. Deploy website trên S3 (**[***ch9/tofu/live/static-website/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "s3_bucket" {
  source  = "brikis98/devops/book//modules/s3-website"
  version = "1.0.0"

  # TODO: fill in your own bucket name!
  name           = "fundamentals-of-devops-static-website"  ❶
  index_document = "index.html"  ❷
}
```

Code này tạo một S3 bucket với cấu hình sau:

❶ Tên dùng cho S3 bucket. Tên S3 bucket phải duy nhất trên toàn cầu, nên bạn phải điền tên bucket của riêng mình ở đây.

❷ Hậu tố dùng cho request tới thư mục. Ví dụ, nếu đặt là *index.html*, request tới thư mục */foo* sẽ trả về nội dung của */foo/index.html*.

Giờ đã có S3 bucket, hãy đưa nội dung vào đó.

#### Tải static content lên S3 bucket

Làm ví dụ về static content, hãy tạo một trang HTML có CSS và một ảnh. Trước hết, tạo thư mục *content* trong thư mục *static-website*:

```bash
$ mkdir -p content
```

Trong thư mục này, tạo *index.html* với nội dung như Ví dụ 9-18.

**Ví dụ 9-18. Trang HTML đơn giản (**[***ch9/tofu/live/static-website/content/index.html***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/content/index.html)**)**

```xml
<html lang="en">
  <head>
    <title>Fundamentals of DevOps and Software Delivery</title>
    <link rel="stylesheet" href="styles.css">
  </head>
  <body>
    <h1>Hello, World!</h1>
    <p>This is a static website hosted on S3, with CloudFront as a CDN.</p>
    <img src="cover.png" alt="Fundamentals of DevOps and Software Delivery">
  </body>
</html>
```

Đây là một trang HTML đơn giản hiển thị một ảnh và được trang trí bằng stylesheet. Thêm một ảnh tùy chọn vào thư mục *content*, đặt tên *cover.png*. Với stylesheet, tạo *styles.css* với nội dung như Ví dụ 9-19.

**Ví dụ 9-19. Một stylesheet đơn giản (**[***ch9/tofu/live/static-website/content/styles.css***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/content/styles.css)**)**

```text
html {
    max-width: 70ch;
    margin: 3em auto;
}

h1, p {
    color: #1d1d1d;
    font-family: sans-serif;
}
```

Tiếp theo, cập nhật *main.tf* để tải nội dung này lên S3 bucket như Ví dụ 9-20.

**Ví dụ 9-20. Tải static content lên S3 (**[***ch9/tofu/live/static-website/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/main.tf)**)**

```hcl
resource "aws_s3_object" "content" {
  for_each = {  ❶
    "index.html" = "text/html"
    "styles.css" = "text/css"
    "cover.png"  = "image/png"
  }

  bucket        = module.s3_bucket.bucket_name  ❷
  key           = each.key  ❸
  source        = "content/${each.key}"  ❹
  etag          = filemd5("content/${each.key}")  ❺
  content_type  = each.value  ❻
  cache_control = "public, max-age=300"  ❼
}
```

Code này dùng resource `aws_s3_object` để tải file lên như sau:

❶ Cho resource `aws_s3_object` lặp qua một map; key là file cần tải lên từ thư mục *content*, value là content type của file đó.

❷ Tải file lên S3 bucket bạn đã tạo trước đó.

❸ Với mỗi file, dùng key trong map làm đường dẫn của nó trong S3 bucket.

❹ Đọc nội dung mỗi file từ thư mục *content*.

❺ Đặt HTTP response header *entity tag* (ETag) bằng hash MD5 của nội dung mỗi file. Header này cho trình duyệt biết file đã thay đổi và cần tải lại hay chưa. OpenTofu cũng dùng giá trị này để biết file có cần tải lên lại không.

❻ Đặt HTTP response header *content type* của mỗi file bằng value trong map. Header này cho trình duyệt biết cách hiển thị nội dung file (ví dụ trình duyệt biết render `text/html` thành HTML, `image/png` thành ảnh PNG, v.v.).

❼ Đặt HTTP response header *cache control* cho mỗi file. Directive `public` cho biết các shared cache (ví dụ CDN) được phép cache resource này, còn `max-age=300` cho biết shared cache và trình duyệt có thể cache nội dung này tối đa 300 giây (5 phút).

> **Coi chừng rắn: đừng dùng OpenTofu để tải file lên S3**
>
> Tôi không khuyến nghị dùng resource `aws_s3_object` để quản lý số lượng file lớn trên production vì (a) các vấn đề hiệu năng và throttling, và (b) thiếu cách xử lý file (ví dụ minification, fingerprinting, compression). Thay vào đó, hãy dùng *asset pipeline* (ví dụ [Rails Asset Pipeline](https://oreil.ly/rHN1p) với [asset_sync Gem](https://oreil.ly/ROqtn)) hoặc một thư viện được thiết kế để đồng bộ file với S3 (ví dụ [s3_website](https://oreil.ly/dO6RD)).

Cuối cùng, thêm output variable vào *outputs.tf* như Ví dụ 9-21.

**Ví dụ 9-21. Output variable (**[***ch9/tofu/live/static-website/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/outputs.tf)**)**

```hcl
output "s3_website_endpoint" {
  description = "The endpoint for the website hosted in the S3 bucket"
  value       = module.s3_bucket.website_endpoint
}
```

Deploy code này như thường lệ: authenticate với AWS, rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` xong, bạn sẽ thấy output `s3_website_endpoint`. Mở *http://<S3_WEBSITE_ENDPOINT>* (S3 website chỉ hỗ trợ HTTP; CloudFront hỗ trợ HTTPS, như bạn sẽ thấy ngay sau đây), và bạn sẽ thấy một trang giống Hình 9-4.

![Hình 9-4. Static website trên S3](images/09-how-to-store-data/fig-04.png)

*Hình 9-4. Static website trên S3*

Nếu trang hiển thị đúng, chúc mừng, bạn đã dùng S3 làm file server thành công! Giờ hãy đặt một CDN phía trước nó.

#### Deploy CloudFront làm CDN phía trước S3 bucket

Để deploy CloudFront làm CDN, bạn có thể dùng module `cloudfront-s3-website`, nằm trong repo code mẫu của sách ở thư mục *ch9/tofu/modules/cloudfront-s3-website*. Module `cloudfront-s3-website` tạo một CloudFront distribution phân bố toàn cầu, cấu hình static website trên S3 của bạn làm origin, thiết lập domain name và TLS certificate, và cắm sẵn vài thiết lập caching cơ bản. Cập nhật *main.tf* để dùng module `cloudfront-s3-website` như Ví dụ 9-22.

**Ví dụ 9-22. Deploy CloudFront làm CDN (**[***ch9/tofu/live/static-website/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/main.tf)**)**

```hcl
module "cloudfront" {
  source  = "brikis98/devops/book//modules/cloudfront-s3-website"
  version = "1.0.0"

  bucket_name             = module.s3_bucket.bucket_name  ❶
  bucket_website_endpoint = module.s3_bucket.website_endpoint  ❷

  min_ttl     = 0  ❸
  max_ttl     = 300
  default_ttl = 0

  default_root_object = "index.html"  ❹
}
```

Code này cấu hình CloudFront như sau:

❶ Truyền vào tên S3 bucket. Tên này chủ yếu được dùng làm ID duy nhất trong CloudFront distribution.

❷ Truyền vào website endpoint của S3 bucket. CloudFront sẽ dùng nó làm origin, gửi request tới đó cho mọi nội dung chưa được cache.

❸ Các thiết lập *time-to-live* (TTL) cho CloudFront biết nên cache nội dung bao lâu trước khi gửi request mới tới origin server (S3 bucket). Code trên đặt TTL tối thiểu và mặc định bằng 0, tức bảo CloudFront cấu hình caching dựa trên các header của nội dung (ví dụ cache control), và TTL tối đa bằng 300 giây (5 phút), tức bảo CloudFront không cache bất cứ thứ gì lâu hơn thế, bất kể header (tiện cho việc test).

❹ Cấu hình CloudFront trả về nội dung của *index.html* mỗi khi có request tới root của domain name của CloudFront distribution.

Thêm domain name của CloudFront distribution làm output variable trong *outputs.tf*, như Ví dụ 9-23.

**Ví dụ 9-23. Thêm domain name của CloudFront distribution làm output variable (**[***ch9/tofu/live/static-website/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/static-website/outputs.tf)**)**

```hcl
output "cloudfront_domain_name" {
  description = "The domain name of the CloudFront distribution"
  value       = module.cloudfront.domain_name
}
```

Chạy lại `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

CloudFront có thể mất 2–10 phút để deploy, nên hãy kiên nhẫn. Khi `apply` xong, bạn sẽ thấy output variable `cloudfront_domain_name`. Mở *https://<CLOUDFRONT_DOMAIN_NAME>* (đúng, lần này là HTTPS!) trong trình duyệt, và bạn sẽ thấy cùng nội dung như Hình 9-4. Chúc mừng, giờ bạn đang phục vụ và cache static content qua mạng lưới hơn 600 CloudFront PoP rải khắp thế giới!

> **Bắt tay vào làm**
>
> Dưới đây là vài bài tập bạn có thể tự làm ở nhà để đào sâu hơn:
>
> - Cấu hình CloudFront dùng [custom domain name và TLS certificate](https://oreil.ly/QdOks). Ví dụ, dùng `static.<YOUR-DOMAIN>` làm domain name (dùng domain name bạn đã đăng ký ở Chương 7), và dùng ACM để provision TLS certificate.
> - Cấu hình S3 bucket để [chỉ cho phép truy cập qua CloudFront](https://oreil.ly/CvbNi), để người dùng không truy cập trực tiếp vào S3 bucket được.

Khi test xong, commit thay đổi vào Git, và chạy `tofu destroy` để dọn sạch mọi thứ. Giờ bạn đã thấy cách lưu file, hãy chuyển sang use case tiếp theo, đó là xử lý dữ liệu bán cấu trúc và tìm kiếm.

## Dữ liệu bán cấu trúc và tìm kiếm: Document store

Relational database là lựa chọn tuyệt vời khi dữ liệu của bạn có cấu trúc rõ ràng, nhất quán và dự đoán được, cho phép lưu dữ liệu trong các table có schema được định nghĩa rõ và chạy query trên các tên column xác định. Tuy nhiên, không phải lúc nào cũng vậy. Ví dụ, nếu bạn đang xây phần mềm kiểu wiki, nơi người dùng có thể tạo tùy ý document, tag, category, label, v.v., việc nhét tất cả vào một schema quan hệ tĩnh có thể rất khó. Với những use case xử lý *semistructured data* (dữ liệu bán cấu trúc) như thế, document store có thể phù hợp hơn.

*Document store* tương tự key-value store, chỉ khác là value là các cấu trúc dữ liệu phong phú hơn gọi là *document* mà document store hiểu được một cách native, nên bạn có được chức năng nâng cao hơn để truy vấn và cập nhật dữ liệu đó.

Các document store đa dụng phổ biến gồm MongoDB và Couchbase ([danh sách đầy đủ](https://oreil.ly/MVBO_)). Một số document store được tối ưu cho tìm kiếm, xây search index trên các document để bạn dùng được free-text search, faceted search, v.v. Các lựa chọn phổ biến cho tìm kiếm gồm Elasticsearch/OpenSearch[4] và Algolia ([danh sách đầy đủ](https://oreil.ly/nLTC8)).

Mục này xem qua document store bằng cách xét cùng các khái niệm lưu trữ dữ liệu bạn đã thấy với relational database:

- Đọc và ghi dữ liệu
- ACID transaction
- Schema và constraint

Ta sẽ bắt đầu với đọc và ghi dữ liệu.

### Đọc và ghi dữ liệu

Để hình dung document store hoạt động ra sao, hãy lấy MongoDB làm ví dụ. MongoDB cho phép lưu JSON document trong các *collection*, hơi tương tự cách relational database cho phép lưu row trong table. MongoDB không yêu cầu định nghĩa schema cho document, nên bạn có thể lưu dữ liệu JSON ở bất kỳ định dạng nào. Để đọc và ghi dữ liệu, bạn dùng *MongoDB Query Language* (MQL), tương tự JavaScript. Ví dụ 9-24 cho thấy cách dùng lệnh `insertMany` để lưu các JSON document vào collection tên `bank`.

**Ví dụ 9-24. Chèn document vào collection** `bank` **(**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.insertMany([
  {name: "Brian Kim", date_of_birth: new Date("1948-09-23"), balance: 1500},
  {name: "Karen Johnson", date_of_birth: new Date("1989-11-18"), balance: 4853},
  {name: "Wade Feinstein", date_of_birth: new Date("1965-02-25"), balance: 2150}
]);
```

Đây chính là ví dụ ngân hàng bạn đã thấy với relational database ở phần trước của chương, với đúng ba khách hàng như Bảng 9-1. Để đọc dữ liệu ra, bạn có thể dùng lệnh `find` như Ví dụ 9-25.

**Ví dụ 9-25. Tra mọi document trong collection** `bank` **(**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.find();

[
  {
    _id: ObjectId('66e02de6107a0497244ec05e'),
    name: 'Brian Kim',
    date_of_birth: ISODate('1948-09-23T00:00:00.000Z'),
    balance: 1500
  },
  {
    _id: ObjectId('66e02de6107a0497244ec05f'),
    name: 'Karen Johnson',
    date_of_birth: ISODate('1989-11-18T00:00:00.000Z'),
    balance: 4853
  },
  {
    _id: ObjectId('66e02de6107a0497244ec060'),
    name: 'Wade Feinstein',
    date_of_birth: ISODate('1965-02-25T00:00:00.000Z'),
    balance: 2150
  }
]
```

Bạn nhận lại đúng các document đã chèn, chỉ thêm một thứ mới: MongoDB tự động thêm field `_id` vào mọi document, dùng làm định danh duy nhất, tương tự primary key. Bạn có thể tra document theo ID như Ví dụ 9-26.

**Ví dụ 9-26. Tra document theo ID (**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.find({_id: ObjectId('66e02de6107a0497244ec05e')});

{
  _id: ObjectId('66e02de6107a0497244ec05e'),
  name: 'Brian Kim',
  date_of_birth: ISODate('1948-09-23T00:00:00.000Z'),
  balance: 1500
}
```

Khác biệt lớn giữa key-value store và document store là document store hiểu và xử lý được một cách native toàn bộ nội dung của mỗi document, thay vì coi chúng là blob không nhìn được bên trong. Điều này cho bạn chức năng truy vấn phong phú hơn. Ví dụ 9-27 cho thấy cách tìm mọi khách hàng sinh sau năm 1950, cùng query bạn đã thấy bằng SQL ở Ví dụ 9-3.

**Ví dụ 9-27. Tra khách hàng sinh sau năm 1950 (**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.find({date_of_birth: {$gt: new Date("1950-12-31")}});

[
  {
    _id: ObjectId('66e02de6107a0497244ec05f'),
    name: 'Karen Johnson',
    date_of_birth: ISODate('1989-11-18T00:00:00.000Z'),
    balance: 4853
  },
  {
    _id: ObjectId('66e02de6107a0497244ec060'),
    name: 'Wade Feinstein',
    date_of_birth: ISODate('1965-02-25T00:00:00.000Z'),
    balance: 2150
  }
]
```

Bạn cũng có chức năng phong phú hơn khi cập nhật document. Ví dụ 9-28 cho thấy cách dùng lệnh `updateMany` để trừ 100 USD của mọi khách hàng, tương tự SQL `UPDATE` bạn đã thấy ở Ví dụ 9-4.

**Ví dụ 9-28. Trừ 100 USD của mọi khách hàng (**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.updateMany({}, {$inc: {balance: -100}});
```

Toàn bộ chức năng truy vấn và cập nhật phong phú này rất hay, nhưng có hai hạn chế lớn. Thứ nhất, hầu hết document store không hỗ trợ làm việc với nhiều collection; không có hỗ trợ join.[5] Thứ hai, hầu hết document store không hỗ trợ ACID transaction, như phần tiếp theo sẽ bàn.

### ACID transaction

Code ở Ví dụ 9-28 có một vấn đề nghiêm trọng: hầu hết document store không hỗ trợ ACID transaction.[6] Bạn có thể có thao tác atomic trên một document đơn lẻ (ví dụ nếu cập nhật một document bằng lệnh `updateOne`), nhưng hiếm khi có cho các cập nhật trên nhiều document. Nghĩa là code đó có thể trừ 100 USD của một số khách hàng mà không trừ số khác (ví dụ nếu MongoDB crash giữa chừng thao tác `updateMany`).

Điều này hoàn toàn không hiển nhiên khi nhìn code, và nhiều developer không biết đã bị bất ngờ khi các thao tác trên document store không cho kết quả như mong đợi. Đây là một trong nhiều cái bẫy khi dùng database phi quan hệ, nhất là khi dùng làm source of truth. Những bẫy lớn khác gồm phải đối phó với eventual consistency, bạn sẽ thấy ở mục “Hệ thống phân tán”, và việc thiếu hỗ trợ schema và constraint, như phần tiếp theo sẽ bàn.

### Schema và constraint

Hầu hết document store không yêu cầu định nghĩa trước schema hay constraint. Điều này đôi khi được gọi là *schemaless*, nhưng cách gọi đó hơi sai. Thực tế là *luôn luôn* có schema. Câu hỏi duy nhất là bạn thực thi schema-on-read hay schema-on-write.

Relational database thực thi *schema-on-write*, nghĩa là schema và constraint phải được định nghĩa trước, và database chỉ cho phép ghi dữ liệu khớp với schema và constraint đó. Hầu hết document store, như MongoDB, không yêu cầu định nghĩa trước schema hay constraint, nên bạn có thể cấu trúc dữ liệu tùy ý, nhưng rốt cuộc sẽ có thứ gì đó đọc dữ liệu ấy, và code đó sẽ phải thực thi *schema-on-read* để parse được dữ liệu và làm gì đó hữu ích với nó. Ví dụ, để parse dữ liệu từ collection `bank` ở mục trước, bạn có thể viết code Java như Ví dụ 9-29.

**Ví dụ 9-29. Một Java class biểu diễn một khách hàng (**[***ch9/java/Customer.java***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/java/Customer.java)**)**

```java
public class Customer {
    private String name;
    private int balance;
    private Date dateOfBirth;
}
```

Java class này định nghĩa một schema và các constraint: bạn đang mong đợi các tên field như `name` và `balance` với kiểu tương ứng là `String` và `int`. Chính xác hơn, đây là ví dụ về schema-on-read, vì class này định nghĩa schema bạn mong đợi từ data store, và hoặc dữ liệu đọc được khớp với cấu trúc `Customer`, hoặc bạn nhận lỗi. Vì document store không thực thi schema hay constraint, bạn có thể chèn bất kỳ dữ liệu nào vào bất kỳ collection nào, như Ví dụ 9-30.

**Ví dụ 9-30. Chèn một document có lỗi khó thấy (**[***ch9/mongodb/bank.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/mongodb/bank.js)**)**

```javascript
db.bank.insertOne(
  {name: "Jon Smith", birth_date: new Date("1991-04-04"), balance: 500}
);
```

Bạn có bắt được lỗi không? Code dùng `birth_date` thay vì `date_of_birth`. Ối. MongoDB cho phép bạn chèn dữ liệu này mà không phàn nàn gì, nhưng khi parse dữ liệu này bằng class `Customer`, bạn có thể gặp lỗi. Và đây mới chỉ là một trong nhiều loại lỗi bạn có thể gặp với schema-on-read. Vì hầu hết document store không hỗ trợ domain constraint hay foreign-key constraint, bạn còn phải lo về lỗi gõ sai tên field, field sai kiểu, ID tham chiếu tới document không tồn tại ở collection khác, v.v.

Xử lý những lỗi này khi đọc dữ liệu rất khó, nên tốt hơn là ngăn chúng ngay từ đầu bằng cách chặn dữ liệu không hợp lệ lúc ghi. Đó là chỗ schema-on-write có lợi thế rõ rệt, vì nó cho phép bạn bảo đảm dữ liệu đúng khuôn bằng cách thực thi schema và constraint ở một nơi duy nhất, data store (đã được test kỹ), thay vì cố thực thi ở hàng chục nơi, gồm mọi phần trong code ứng dụng, mọi script và mọi thao tác trên console.

Dù vậy, schema-on-read có lợi khi bạn xử lý dữ liệu bán cấu trúc hoặc không đồng nhất. Tôi sẽ không dùng document store cho dữ liệu ngân hàng có cấu trúc chặt, nhưng có thể dùng cho document do người dùng tạo, dữ liệu theo dõi sự kiện và log message. Schema-on-read cũng có lợi nếu schema thay đổi thường xuyên. Với relational database, một số loại thay đổi schema mất nhiều thời gian hay thậm chí đòi hỏi downtime. Với schema-on-read, bạn chỉ cần cập nhật code ứng dụng để xử lý được cả định dạng dữ liệu mới lẫn cũ là xong migration. Hay nói chính xác hơn, migration của bạn mới chỉ bắt đầu, và nó sẽ diễn ra dần khi dữ liệu mới được ghi vào.

> **Điểm cốt lõi 7**
>
> Dùng document store cho dữ liệu bán cấu trúc và không đồng nhất, khi bạn không thể định nghĩa schema từ trước, hoặc cho tìm kiếm, khi bạn cần free-text search, faceted search, v.v.

Bạn nên cân nhắc thêm một trade-off khi chọn giữa schema-on-read và schema-on-write: hiệu năng. Với schema-on-write, như ở relational database, data store biết schema từ trước, và schema giống nhau cho mọi dữ liệu trong một table, nên dữ liệu có thể được lưu hiệu quả, cả về dung lượng đĩa lẫn hiệu năng của thao tác tra cứu trên đĩa. Với schema-on-read, như ở document store, vì mỗi document có thể có schema khác nhau, data store phải lưu schema cùng với document đó, kém hiệu quả hơn. Đây là một trong những lý do các data store được thiết kế cho hiệu năng và hiệu quả thường dùng schema-on-write. Trong đó có các data store được thiết kế để rút insight từ dữ liệu bằng analytics, được bàn ở mục tiếp theo.

## Analytics: Columnar database

Một số công nghệ lưu trữ dữ liệu được tối ưu để lưu dữ liệu ở định dạng giúp phân tích dễ và nhanh hơn. Đây là một phần của lĩnh vực rộng hơn giờ gọi là *data science*, kết hợp thống kê, khoa học máy tính, khoa học thông tin, software engineering và trực quan hóa để rút insight từ dữ liệu. Đi sâu vào data science nằm ngoài phạm vi cuốn sách này, nhưng đáng nói qua về một số công nghệ lưu trữ dữ liệu liên quan, vì việc deploy và bảo trì các hệ thống này thường thuộc trách nhiệm của DevOps.

Về bên trong, nhiều hệ thống analytics dựa trên columnar database, nên mục này trình bày những điều cơ bản về columnar database là gì rồi xem các use case phổ biến của nó.

### Cơ bản về columnar database

Nhìn bề ngoài, *columnar database* (còn gọi là *column-oriented database*) giống relational database. Chúng lưu dữ liệu trong các table gồm row và column, thường yêu cầu định nghĩa schema trước, và đôi khi hỗ trợ ngôn ngữ truy vấn trông giống SQL. Tuy nhiên, có vài khác biệt lớn. Thứ nhất, hầu hết columnar database không hỗ trợ ACID transaction, join, foreign-key constraint và nhiều tính năng then chốt khác của relational database. Thứ hai, nguyên tắc thiết kế then chốt của columnar database, và cũng là nguồn gốc tên gọi, là chúng *column oriented* (hướng cột), nghĩa là được tối ưu cho thao tác theo column, còn relational database thường *row oriented* (hướng hàng), nghĩa là được tối ưu cho thao tác theo row. Cách giải thích tốt nhất là qua một ví dụ. Hãy xem table `books` ở Bảng 9-2.

**Bảng 9-2. Table `books`**

| `id` | `title` | `genre` | `year_published` |
|---|---|---|---|
| 1 | Clean Code | tech | 2008 |
| 2 | Code Complete | tech | 1993 |
| 3 | The Giver | sci-fi | 1993 |
| 4 | World War Z | sci-fi | 2006 |

Dữ liệu này được lưu trên ổ cứng ra sao? Trong một relational database row-oriented, các giá trị trong mỗi row được giữ cạnh nhau, nên về khái niệm, dữ liệu được serialize có thể trông như Ví dụ 9-31.

**Ví dụ 9-31. Cách database row-oriented có thể serialize dữ liệu trên đĩa**

```text
[1] Clean Code,tech,2008
[2] Code Complete,tech,1993
[3] The Giver,sci-fi,1993
[4] World War Z,sci-fi,2006
```

So sánh với cách một store column-oriented có thể serialize cùng dữ liệu đó, như Ví dụ 9-32.

**Ví dụ 9-32. Cách database column-oriented có thể serialize dữ liệu trên đĩa**

```text
[title] Clean Code:1,Code Complete:2,The Giver:3,World War Z:4
[genre] tech:1,2,sci-fi:3,4
[year_published] 2008:1,1993:2,3,2006:4
```

Ở định dạng này, mọi giá trị trong một column được xếp tuần tự, với nội dung của column làm key (ví dụ `Clean Code` hay `tech`), và các ID làm value (ví dụ `1` hay `1,2`). Giờ xét query ở Ví dụ 9-33.

**Ví dụ 9-33. Tìm mọi sách xuất bản năm 1993 (**[***ch9/sql/books-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/books-example.sql)**)**

```text
SELECT * FROM books WHERE year_published = 1993;

 id |     title     | genre  | year_published
----+---------------+--------+----------------
  2 | Code Complete | tech   |           1993
  3 | The Giver     | sci-fi |           1993
```

Vì query này dùng `SELECT *`, nó phải đọc mọi column của các row khớp. Với cách lưu row-oriented ở Ví dụ 9-31, dữ liệu của mọi column trong một row nằm tuần tự trên ổ cứng, còn với cách lưu column-oriented ở Ví dụ 9-32, dữ liệu của từng column nằm rải rác trên ổ cứng. Ổ cứng đọc tuần tự nhanh hơn đọc ngẫu nhiên, nên với loại query này, nhất là khi dữ liệu lớn (hàng triệu hay hàng tỷ row), cách row-oriented sẽ nhanh hơn đáng kể. So sánh với query ở Ví dụ 9-34.

**Ví dụ 9-34. Đếm số sách xuất bản năm 1993 (**[***ch9/sql/books-example.sql***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/sql/books-example.sql)**)**

```text
SELECT COUNT(*) FROM books WHERE year_published = 1993;

 count
-------
     2
```

Query này dùng aggregate, `SELECT COUNT(*)`, nên chỉ cần đọc các giá trị trong column `year_published` để thỏa mệnh đề `WHERE`, rồi đếm số kết quả khớp. Với cách lưu row-oriented ở Ví dụ 9-31, việc này đòi hỏi nhảy khắp ổ cứng để đọc giá trị `year_published` của từng row, còn với cách lưu column-oriented ở Ví dụ 9-32, toàn bộ dữ liệu của column `year_published` nằm tuần tự. Vì vậy, với loại query này, khi có hàng triệu hay hàng tỷ row, cách column-oriented sẽ nhanh hơn đáng kể. Khi làm analytics, các aggregate function như `COUNT`, `SUM`, `AVG` xuất hiện liên tục, đó là lý do cách column-oriented được dùng trong nhiều use case analytics, như mô tả tiếp theo.

### Các use case analytics

Sau đây là một số use case phổ biến nhất của columnar database:

- **Columnar database đa dụng**: Các columnar database phổ biến dùng được cho nhiều loại use case gồm Apache Cassandra, Google Bigtable và Apache HBase ([danh sách đầy đủ](https://oreil.ly/ebVqy)).
- **Time-series database**: Nhiều data store được thiết kế để lưu và phân tích *time-series data* (dữ liệu chuỗi thời gian), như metric và log, cũng dùng thiết kế column-oriented, vì việc chạy aggregate query trên loại dữ liệu này rất phổ biến (ví dụ cho tôi xem response time trung bình của ứng dụng). Các time-series database phổ biến gồm Prometheus và InfluxDB ([danh sách đầy đủ](https://oreil.ly/ZjFgw)).
- **Big data**: *Big data* là thuật ngữ hơi mơ hồ, chỉ các tập dữ liệu lớn hơn rất nhiều so với khả năng xử lý của các hệ thống phân tích dữ liệu truyền thống, như relational database và document store. Đây là thách thức đáng kể với các công ty hoạt động ở quy mô khổng lồ, như Google, Meta và X. Năm 2004, Google công bố bài báo về [MapReduce](https://oreil.ly/Anoy-) mô tả cách họ batch processing lượng dữ liệu khổng lồ bằng hệ thống phân tán. Bài báo khơi mào một làn sóng công cụ big data. Một số tên tuổi lớn trong mảng này gồm Apache Hadoop (một bản triển khai MapReduce mã nguồn mở) và Cloudera ([danh sách đầy đủ](https://oreil.ly/PB4lg)).
- **Fast data**: Hệ thống big data thường làm batch processing, tạo analytics từ các tập dữ liệu lớn bằng cách chạy nền định kỳ (ví dụ mỗi ngày một lần). Hệ thống *fast data* được thiết kế để làm *stream processing* (chủ đề bạn sẽ học thêm ở mục “Event stream”), tạo analytics từ các tập dữ liệu lớn bằng cách chạy liên tục, xử lý tăng dần các luồng dữ liệu gần như real-time (ví dụ trong vài mili giây). Một số tên tuổi lớn trong mảng này gồm Apache Spark và Apache Flink ([danh sách đầy đủ](https://oreil.ly/5E9zi)).
- **Data warehouse**: *Data warehouse* là kho trung tâm tích hợp dữ liệu từ mọi hệ thống khác của bạn, như Hình 9-5. Khi toàn bộ dữ liệu nằm một chỗ, bạn có thể thực hiện nhiều loại phân tích và tạo báo cáo. Data warehouse thường column oriented và dùng các schema chuyên biệt (ví dụ star schema và snowflake schema) được tối ưu cho analytics. Các tên tuổi lớn trong mảng data warehouse gồm Snowflake, Amazon Redshift và Google BigQuery ([danh sách đầy đủ](https://oreil.ly/ZObJj)).

![Hình 9-5. Tích hợp toàn bộ dữ liệu vào data warehouse](images/09-how-to-store-data/fig-05.png)

*Hình 9-5. Tích hợp toàn bộ dữ liệu vào data warehouse*

> **Điểm cốt lõi 8**
>
> Dùng columnar database cho time-series data, big data, fast data, data warehouse, và bất cứ chỗ nào khác bạn cần thực hiện nhanh các thao tác aggregate trên column.

Hình 9-5 được giản lược rất nhiều. Thứ nhất, những mũi tên trông đơn giản từ các hệ thống tới data warehouse thực ra là các tiến trình nền phức tạp gọi là *extract, transform, and load* (ETL): trích dữ liệu từ một hệ thống ở một định dạng, chuyển đổi sang định dạng mà hệ thống khác dùng (đồng thời làm sạch và chuẩn hóa dữ liệu), rồi nạp vào hệ thống kia. Việc này đủ phức tạp để cả một hệ sinh thái công cụ ETL mọc lên, gồm Apache Airflow, Stitch và Qlik ([danh sách đầy đủ](https://oreil.ly/GrbMS)). Thứ hai, không chỉ có mũi tên từ mỗi hệ thống tới data warehouse, mà còn có mũi tên giữa nhiều hệ thống khác, biểu diễn các background job, giao tiếp dựa trên event, v.v. Tất cả thuộc về lĩnh vực xử lý bất đồng bộ, chủ đề của mục tiếp theo.

## Xử lý bất đồng bộ: Queue và stream

Ở Chương 7, bạn đã học cách các microservice giao tiếp với nhau bằng các công cụ như service discovery và service mesh. Cách này thường dùng giao tiếp *synchronous* (đồng bộ): service A gửi request tới service B và chờ service B trả response rồi mới làm tiếp. Trong nhiều use case, bạn sẽ muốn dùng *asynchronous communication* (giao tiếp bất đồng bộ): service A gửi message cho service B rồi làm tiếp mà không chờ response. Service B có thể xử lý message đó theo nhịp của mình, và nếu cần gửi phản hồi, nó có thể gửi một asynchronous message mới cho service A.

Lưu ý rằng kiểu giao tiếp bất đồng bộ có một hàm ý ngầm: bạn muốn chắc rằng mỗi message (rốt cuộc) đều được xử lý. Mất message hay xử lý nó nhiều lần có thể gây hậu quả tiêu cực cho doanh nghiệp. Vì thế, bạn thường không chỉ gửi các message này thẳng từ service A tới service B, rồi để service B giữ message trong bộ nhớ. Tùy số lượng message, cách này có thể dùng nhiều bộ nhớ hơn mức service B có, và nếu service B crash, mọi message chưa xử lý sẽ mất.

Thay vào đó, service A gửi message vào, và service B đọc message từ, một data store được thiết kế để hỗ trợ kiểu giao tiếp bất đồng bộ này bằng cách ghi message xuống đĩa và theo dõi trạng thái của chúng (ví dụ đã được xử lý hay chưa). Nói chung, có hai loại data store làm được việc này:

- Message queue
- Event stream

Mục này đi vào từng loại.

### Message queue

*Message queue* là data store dùng được cho giao tiếp bất đồng bộ giữa các *producer*, bên ghi message vào queue, và các *consumer*, bên đọc message từ queue, như Hình 9-6.

![Hình 9-6. Các bước sử dụng message queue](images/09-how-to-store-data/fig-06.png)

*Hình 9-6. Các bước sử dụng message queue*

Quy trình dùng queue điển hình như sau:

1. Một producer, như service A, publish một message vào queue.
2. Queue ghi message xuống đĩa. Điều này bảo đảm message rốt cuộc sẽ được xử lý, kể cả khi queue hoặc một trong hai service gặp sự cố.
3. Một consumer, như service B, định kỳ poll queue để tìm message mới.
4. Khi có message mới, queue trả message cho service B. Queue có thể ghi nhận message đang “in progress” để không consumer nào khác đọc được message đó cùng lúc.
5. Service B xử lý message.
6. Khi message đã được xử lý thành công, service B xóa message khỏi queue. Điều này bảo đảm message chỉ được xử lý một lần.

Queue thường được dùng nhất cho các tác vụ chạy nền, khác với các tác vụ bạn làm trong lúc đang xử lý request trực tiếp của người dùng. Ví dụ, nếu bạn đang xây một ứng dụng cho người dùng tải ảnh lên, và cần xử lý từng ảnh (ví dụ tạo các bản ở nhiều kích thước cho web, mobile và thumbnail), bạn có thể muốn làm việc đó ở nền thay vì bắt người dùng chờ. Để làm vậy, frontend server lưu ảnh gốc lên file server và thêm vào queue một message chứa vị trí của ảnh. Sau đó, một tiến trình consumer riêng đọc message từ queue, tải ảnh từ file server, xử lý ảnh, và khi xong thì xóa message khỏi queue. Các use case phổ biến khác gồm encode video, gửi chiến dịch email, gửi notification, tạo báo cáo và xử lý đơn hàng.

Các message queue phổ biến gồm RabbitMQ, Apache ActiveMQ và ZeroMQ ([danh sách đầy đủ](https://oreil.ly/6HCjR)). Queue mang lại một số lợi ích then chốt:

- **Xử lý traffic tăng đột biến**: Queue đóng vai trò buffer giữa các service, giúp bạn đối phó với các đợt traffic tăng vọt. Nếu service A và B giao tiếp đồng bộ, và traffic đột ngột tăng gấp 10 lần, B có thể không chịu nổi tải, và bạn sẽ gặp sự cố và mất message. Với queue ở giữa, service A có thể ghi bao nhiêu message tùy ý, và service B xử lý chúng với tốc độ nó kham được.
- **Decoupling**: Với giao tiếp đồng bộ, mọi service phải biết interface để nói chuyện với mọi service khác. Trong một công ty lớn, service này có thể dùng JSON qua HTTP, service kia dùng gRPC; service này nằm trong service mesh yêu cầu mTLS, service khác là legacy service không nằm trong mesh; v.v. Kết nối nhiều service khác biệt như vậy có thể là công việc đồ sộ. Với giao tiếp bất đồng bộ qua message queue, mỗi service chỉ cần biết cách nói chuyện với một thứ duy nhất, API của message queue, nên bạn có một cơ chế giao tiếp decoupled và chuẩn hóa.
- **Bảo đảm tác vụ được hoàn thành**: Nếu service A gửi message đồng bộ cho service B mà không bao giờ nhận được response hoặc nhận lỗi, bạn làm gì? Phần lớn code chỉ báo lỗi. Một số code dùng retry logic, nhưng nếu không cẩn thận, việc này có thể khiến service B xử lý message nhiều lần, hoặc, nếu service B đang quá tải, làm vấn đề tệ hơn. Dùng giao tiếp bất đồng bộ với message queue cho phép bạn bảo đảm mỗi tác vụ (rốt cuộc) được hoàn thành, kể cả khi có sự cố và crash, vì queue lưu bền dữ liệu và metadata của message (ví dụ message đó đã được xử lý chưa). Lưu ý rằng trong lý thuyết hệ thống phân tán, người ta chứng minh được là không thể bảo đảm message được giao *exactly once* (nếu tò mò vì sao, hãy tra *two generals problem*), nên trên thực tế, hầu hết message queue cung cấp delivery *at least once*, và bạn tạo các consumer idempotent (có thể bỏ qua message trùng).
- **Bảo đảm thứ tự và độ ưu tiên**: Một số message queue không chỉ bảo đảm delivery at-least-once mà còn bảo đảm message được giao theo thứ tự cụ thể. Ví dụ, *first-in, first-out (FIFO) queue* giao message theo thứ tự nhận được, còn *priority queue* giao message có độ ưu tiên cao nhất trước.

> **Điểm cốt lõi 9**
>
> Dùng message queue để chạy các tác vụ nền, với bảo đảm rằng tác vụ được hoàn thành và thực thi theo một thứ tự cụ thể.

Message queue dùng cho giao tiếp một-một giữa producer và consumer, còn event stream dùng cho giao tiếp một-nhiều, như phần tiếp theo sẽ bàn.

### Event stream

Các công cụ *event streaming* cho phép service giao tiếp bất đồng bộ theo cách tương tự message queue. Khác biệt chính là thay vì mỗi message chỉ được một consumer tiêu thụ, streaming cho phép mỗi message được nhiều consumer tiêu thụ, như Hình 9-7. Một số công cụ event streaming phổ biến nhất gồm Apache Kafka, Amazon Kinesis và NATS ([danh sách đầy đủ](https://oreil.ly/zIHSZ)).

![Hình 9-7. Các bước sử dụng nền tảng event streaming](images/09-how-to-store-data/fig-07.png)

*Hình 9-7. Các bước sử dụng nền tảng event streaming*

Quy trình dùng event streaming điển hình như sau:

1. Một producer, như service A, publish một message vào event stream.
2. Event stream ghi message xuống đĩa. Điều này bảo đảm message rốt cuộc sẽ được xử lý, kể cả khi event stream hay bất kỳ service nào khác gặp sự cố. Về bên trong, các message được ghi vào một *log*, là chuỗi record chỉ ghi nối thêm (append-only), có thứ tự toàn phần, sắp theo thời gian, như Hình 9-8.

![Hình 9-8. Log event streaming với một publisher và ba consumer](images/09-how-to-store-data/fig-08.png)

*Hình 9-8. Log event streaming với một publisher và ba consumer*

3. Một hoặc nhiều consumer, như service B, C và D, poll nền tảng event streaming để tìm message mới.
4. Với mỗi consumer, nền tảng streaming ghi lại *offset* của consumer đó trong log — message cuối cùng consumer đó đã thấy. Khi có message mới sau offset đó, nền tảng streaming trả message đó cho consumer.
5. Service B, C và D xử lý bất kỳ message nào chúng nhận được.
6. Khi một service đã xử lý thành công một message, nó cập nhật offset của mình trong log của nền tảng streaming, bảo đảm nó không thấy lại cùng message đó.

Ở mức cơ bản nhất, event streaming có thể dùng để thay message queue, cho phép service giao tiếp bất đồng bộ. Tuy nhiên, đó không phải use case chính. Message queue thường được dùng để service A gửi message dành riêng cho service B. Ngược lại, trong event streaming, mọi service publish một luồng *event* biểu diễn các điểm dữ liệu quan trọng hoặc thay đổi trạng thái trong service đó, nhưng không nhất thiết được thiết kế cho một người nhận cụ thể nào. Cách tiếp cận này cho phép nhiều service khác subscribe và phản ứng với bất kỳ luồng event nào liên quan tới chúng. Đây gọi là *event-driven architecture*.

Khác biệt giữa message trong message queue và event trong event stream ảnh hưởng sâu sắc tới cách bạn xây service. Ở Hình 9-5, bạn đã thấy sơ đồ giản lược cho thấy mọi hệ thống gửi dữ liệu tới data warehouse. Hình 9-9 là bức tranh thực tế hơn một chút.

![Hình 9-9. Kiến trúc hệ thống không có event streaming có n² kết nối](images/09-how-to-store-data/fig-09.png)

*Hình 9-9. Kiến trúc hệ thống không có event streaming có n² kết nối*

Khi số service tăng, số kết nối giữa chúng tăng còn nhanh hơn. Với *n* service, bạn kết thúc với khoảng *n*² kết nối qua đủ loại interface và giao thức, thường đòi hỏi ETL phức tạp. Thiết lập và bảo trì tất cả các kết nối này có thể là công việc đồ sộ. Event streaming đưa ra giải pháp thay thế, như Hình 9-10.

![Hình 9-10. Kiến trúc hệ thống có event streaming có n kết nối](images/09-how-to-store-data/fig-10.png)

*Hình 9-10. Kiến trúc hệ thống có event streaming có n kết nối*

Ở Chương 7, bạn đã thấy network switch cho phép kết nối *n* máy tính bằng *n* sợi cáp (mỗi máy có một sợi cắm vào switch) thay vì *n*². Tương tự, nền tảng event streaming cho phép kết nối *n* service bằng *n* kết nối (mỗi service có một kết nối tới nền tảng event streaming) thay vì *n*². Kết nối được đơn giản hóa triệt để là một trong những lợi ích lớn của event-driven architecture. Một lợi ích lớn khác, ít hiển nhiên hơn, là event-driven architecture cho phép bạn thêm service mới — consumer mới — *mà không phải sửa bất kỳ producer nào đã có*.

Một ví dụ có thể minh họa sức mạnh của khái niệm này. Trước hết, hãy xét kiến trúc mà các service gửi message trực tiếp cho nhau. Ví dụ, service A có thể gửi message `một ảnh mới đã được tải lên vị trí X, vui lòng xử lý ảnh đó` cho service B. Sáu tháng sau, bạn muốn thêm service C mới để quét ảnh tìm nội dung không phù hợp. Để service này làm được việc, bạn phải cập nhật service A để gửi thêm một message cho service C: `một ảnh mới đã được tải lên vị trí X, vui lòng quét ảnh đó tìm nội dung không phù hợp`.

Giờ so sánh với event-driven architecture, nơi service A hoàn toàn không cần biết về sự tồn tại của các service khác. Service A chỉ publish các event quan trọng, như `một ảnh mới đã được tải lên vị trí X`. Có lẽ ngay ngày đầu, service B subscribe vào event stream này và có thể xử lý từng ảnh. Sáu tháng sau, khi bạn thêm service C, nó có thể subscribe cùng event stream đó để bắt đầu quét ảnh tìm nội dung không phù hợp — không cần sửa service A chút nào. Bạn có thể thêm hàng chục service nữa tiêu thụ event stream của service A, vẫn không cần A biết gì về chúng.

Trong event-driven architecture, mọi service publish các event quan trọng, như `một người dùng mới đã đăng ký`, `một người dùng đã click một nút`, `một đơn hàng đã được đặt`, `một server bị down`, v.v. Bất kỳ service nào khác cũng có thể subscribe bất kỳ event stream nào trong số đó để thực hiện nhiều loại hành động (ví dụ cập nhật search index, phát hiện hoạt động gian lận, tạo báo cáo hay gửi notification). Hơn nữa, mỗi khi một service subscribe một event stream, nó có thể chọn bắt đầu ở offset 0 trong stream đó (xem Hình 9-8), thực chất là “quay ngược thời gian”, xử lý mọi event lịch sử của stream đó (ví dụ mọi ảnh từng được tải lên) cho tới khi đuổi kịp offset mới nhất, hoặc bắt đầu ngay ở offset mới nhất và chỉ xử lý event mới.

Event-driven architecture mang lại nhiều lợi ích:

- **Mọi lợi ích của message queue**: Event stream mang lại phần lớn các lợi ích bạn đã thấy với message queue ở trên: giúp xử lý traffic tăng đột biến, decouple các service, bảo đảm tác vụ được hoàn thành và bảo đảm thứ tự tác vụ.
- **Decoupling còn mạnh hơn**: Message queue cung cấp mức decoupling hạn chế bằng cách cho các service giao tiếp mà chỉ phải tương tác với một interface duy nhất, là queue, nhưng vẫn còn coupling, vì mỗi service phải biết về các service khác để gửi message cho chúng. Event streaming cũng cho phép service chỉ tương tác với một interface duy nhất, nền tảng event streaming, nhưng còn decoupled hơn nữa, vì publisher hoàn toàn không cần biết về consumer. Điều này mở ra sự linh hoạt và scalability đáng kinh ngạc cho kiến trúc của bạn.
- **Monitoring**: Event streaming hóa ra là cách tuyệt vời để triển khai monitoring, gồm metric và log. Luồng event từ mỗi service vốn dĩ cho bạn visibility về việc service đó đang làm gì, và bạn có thể cắm nhiều consumer vào để giúp dữ liệu monitoring dễ trực quan hóa, tìm kiếm, v.v. Bạn sẽ học thêm về monitoring ở Chương 10.
- **ETL và stream processing**: Ở mục “Các use case analytics”, bạn đã học về big data, fast data và data warehouse. Event stream đóng vai trò then chốt trong cả ba. Thứ nhất, event streaming cho bạn một cách làm ETL duy nhất, chuẩn hóa. Thứ hai, tôi đã nói fast data xoay quanh việc xử lý các luồng dữ liệu; vâng, chính nền tảng event stream cung cấp những luồng dữ liệu đó!

> **Điểm cốt lõi 10**
>
> Dùng event stream để xây các kiến trúc event-driven, decoupled và scale rất cao.

Giờ hãy chuyển sang, không phải một use case lưu trữ dữ liệu cụ thể, mà là bài toán tổng quát về scalability và availability của data store.

## Scalability và availability

Với nhiều công ty, data store là điểm nghẽn lớn nhất về scalability và availability. Làm phần mềm stateless scale được và highly available tương đối dễ; làm điều đó với phần mềm stateful khó hơn đáng kể. Qua nhiều năm, đã có nhiều nỗ lực giải bài toán này, và bài học then chốt chúng ta rút ra là không có giải pháp nào vừa cho mọi trường hợp. Không data store hay kiến trúc nào là viên đạn bạc có thể thần kỳ giải quyết mọi thách thức scalability và availability của bạn. Dù vậy, có một số pattern lặp đi lặp lại. Mục này xem các pattern phổ biến đó trong những hệ thống sau:

- Relational database
- NoSQL và NewSQL database
- Hệ thống phân tán

Hãy bắt đầu với các pattern scalability và availability cho relational database.

### Relational database

Hầu hết relational database được thiết kế để chạy trên một server duy nhất. Tuy nhiên, như bạn đã học ở Chương 3, một server đơn lẻ là single point of failure — điểm nghẽn của scalability và availability. Đây không phải điều bạn cần lo cho tới khi bạn phải lưu trữ khối dữ liệu cực lớn và phục vụ lượng traffic cực lớn. Tuy nhiên, khi tới mức đó, bạn nên biết rằng scale database theo chiều dọc (vertically) bằng cách làm một server mạnh hơn (nhiều CPU hơn, nhiều bộ nhớ hơn, nhiều dung lượng đĩa hơn) thì dễ, nhưng scale database theo chiều ngang (horizontally) trên nhiều server thì khó hơn. Để scale ngang một relational database — hay bất kỳ data store nào — có hai chiến lược chính: replication và partitioning.

#### Replication

*Replication* là sao chép cùng một dữ liệu sang nhiều server gọi là *replica*. Một trong những lợi ích then chốt của replication là fault tolerance. Server và ổ cứng hỏng liên tục, nên có một bản sao dữ liệu ở nhiều nơi có thể giúp cải thiện availability.

Một lựa chọn là replicate dữ liệu sang *standby replica*, replica này không phục vụ traffic thật nhưng có thể được đưa vào thay nhanh chóng nếu primary database sập. Lựa chọn khác là replicate dữ liệu sang một hoặc nhiều *active replica*, phục vụ traffic thật, qua đó cho phép scale ngang database bằng cách thêm replica.

Lưu ý rằng với relational database, đây là các *read replica*, xử lý được traffic đọc, còn mọi traffic ghi phải đi tới primary database. Điều này giúp bạn gỡ toàn bộ traffic đọc khỏi primary database, đặc biệt hữu ích với nhiều loại phần mềm có số lần đọc nhiều hơn ghi rất nhiều.

#### Partitioning

Trong khi replication là sao chép cùng dữ liệu sang nhiều server, *partitioning* (còn gọi là *sharding*) là sao chép các tập con dữ liệu khác nhau sang các server khác nhau, mỗi server xử lý được cả đọc lẫn ghi. Mục tiêu của partitioning là chia tập dữ liệu một cách tất định giữa *n* server để mỗi server chỉ phải xử lý 1/*n* tổng tải.

Quay lại ví dụ ngân hàng một lần nữa, nếu bạn đã phát triển tới 10 triệu khách hàng, bạn có thể partition họ trên 10 server, để mọi dữ liệu trong table `customers` của khách hàng có `id` 0–1.000.000 nằm trên server 0, mọi dữ liệu của khách hàng 1.000.001–2.000.000 nằm trên server 1, v.v. Nếu ngân hàng có website mà hầu hết trang mỗi lần chỉ hiển thị dữ liệu của một khách hàng, mỗi database chỉ phải xử lý khoảng 10% tải, một thắng lợi lớn.

Partitioning thực chất biến database một node thành hệ thống phân tán, giúp ích cho availability và scalability, nhưng phải trả giá. Ta sẽ đi sâu vào các thách thức của hệ thống phân tán ở mục “Hệ thống phân tán” phía sau, còn hiện giờ tôi chỉ liệt kê vài ví dụ. Với partitioning, bạn mất khả năng dùng sequence tự tăng, query trải trên dữ liệu ở các partition khác nhau, và foreign-key constraint giữa dữ liệu ở các partition khác nhau. Bạn thậm chí mất ACID transaction cho dữ liệu ở các partition khác nhau; ví dụ, nếu khách hàng có `id` 50 muốn chuyển tiền cho khách hàng có `id` 3.000.000, bạn không thể thực hiện cập nhật này trong một transaction duy nhất vì dữ liệu của mỗi khách nằm ở một partition riêng. Hơn nữa, nếu partition dữ liệu không đúng, hoặc access pattern thay đổi, có thể xuất hiện *hot spot*, khi một số partition nhận tỉ lệ traffic cao bất cân xứng và bị quá tải. Để khắc phục, bạn phải cập nhật chiến lược partitioning, gọi là *rebalancing*, việc này có thể khó và tốn kém vì có thể phải di chuyển nhiều dữ liệu.

> **Điểm cốt lõi 11**
>
> Dùng replication và partitioning để relational database scale tốt hơn và highly available hơn.

Replication và partitioning có thể mang lại cho relational database mức scalability và availability đáng kinh ngạc. Ví dụ, Meta dùng relational database (MySQL) làm primary data store cho hơn 3 tỷ người dùng, và quy mô deployment của họ thật đáng kinh ngạc, gồm hàng nghìn server trải trên nhiều châu lục, chứa hàng triệu shard và lưu hàng petabyte dữ liệu.[7] Dù vậy, một số công ty chọn xử lý thách thức scalability và availability bằng cách rời bỏ hẳn relational database, như phần tiếp theo sẽ bàn.

### NoSQL và NewSQL database

Từ giữa đến cuối thập niên 2000, những thách thức về scalability và high availability của relational database dẫn tới sự ra đời của các database phi quan hệ, thường gọi là NoSQL database. *NoSQL*, ở những thời điểm khác nhau từng được hiểu là Non-SQL hay Not-Only-SQL, là thuật ngữ mơ hồ chỉ các database không dùng SQL hay mô hình quan hệ. Qua nhiều năm, nhiều loại database phi quan hệ đã được tạo ra, phần lớn không được dùng rộng rãi (ví dụ object database thập niên 90, XML database đầu thập niên 2000), nhưng riêng NoSQL chỉ các database được xây vào cuối thập niên 2000, chủ yếu bởi các công ty internet đang chật vật thích ứng relational database với những đòi hỏi chưa từng có về hiệu năng, availability và khối lượng dữ liệu.

Những nguồn cảm hứng đầu tiên của NoSQL gồm bài báo năm 2006 của Google về [Bigtable](https://oreil.ly/ZizSf) và bài báo năm 2007 của Amazon về [Dynamo](https://oreil.ly/tbIFQ). Bản thân thuật ngữ “NoSQL” xuất hiện sau các bài báo này, khởi nguồn là một hashtag Twitter (#NoSQL) cho một [buổi meetup năm 2009](https://oreil.ly/XT6Rl) ở San Francisco để bàn về “các database mã nguồn mở, phân tán, phi quan hệ”, và đó vẫn là định nghĩa NoSQL tốt nhất chúng ta có. Các loại data store chính nằm dưới cái ô NoSQL là key-value store, document store và columnar database, tất cả bạn đều đã thấy trong chương này.[8]

Hầu hết NoSQL database được thiết kế ngay từ đầu cho scalability và availability, nên deployment mặc định thường gồm replication và partitioning. Ví dụ, MongoDB thường được deploy thành một cluster gồm nhiều shard, mỗi shard có một primary (để ghi) và một hoặc nhiều replica (để đọc), cộng thêm các server chuyên dụng xử lý query routing, auto-sharding và auto-rebalancing. Lợi ích là bạn có một data store dễ scale và highly available. Cái giá là đây là những hệ thống phân tán phức tạp, kéo theo các thách thức, như bạn sẽ thấy ở mục tiếp theo. Hiện giờ tôi chỉ nói rằng để theo đuổi scalability và high availability, hầu hết NoSQL data store hy sinh các tính năng then chốt của relational database, như ACID transaction, referential integrity và ngôn ngữ truy vấn linh hoạt hỗ trợ join.

Với một số use case, đó là quá nhiều hy sinh, dẫn tới sự ra đời của một thế hệ relational database mới vào giữa đến cuối thập niên 2010, thường gọi là *NewSQL*, cố giữ điểm mạnh của relational database (ví dụ ACID transaction, SQL), đồng thời cho availability và scalability tốt hơn. Một số tên tuổi lớn trong mảng này gồm Google Spanner, Amazon Aurora và CockroachDB ([danh sách đầy đủ](https://oreil.ly/K9MwV)). Về bên trong, chúng cũng là các hệ thống phân tán phức tạp dùng replication và partitioning để đạt scalability và availability cao, nhưng dùng các kỹ thuật mới để không phải hy sinh quá nhiều lợi ích của relational database trên đường đi. Các cách tiếp cận của chúng rất thú vị nhưng nằm ngoài phạm vi cuốn sách, nhất là khi nhiều sản phẩm NewSQL đời đầu đã biến mất, còn những sản phẩm còn lại vẫn tương đối trẻ và chưa trưởng thành.

Hãy nhớ, công nghệ lưu trữ dữ liệu cần ít nhất một thập kỷ để trưởng thành. Tại thời điểm viết sách này, hầu hết NoSQL data store được 10–15 năm tuổi, nên chúng mới bắt đầu trở thành hệ thống trưởng thành và tin cậy. Hầu hết hệ thống NewSQL vẫn chưa tới 10 năm tuổi, nên còn tương đối trẻ (ít nhất là xét theo chuẩn công nghệ lưu trữ dữ liệu). Vì cả NoSQL lẫn NewSQL database thường là các hệ thống phân tán phức tạp, chúng đối mặt với những thách thức có thể còn mất hơn một thập kỷ để giải, như phần tiếp theo sẽ bàn.

### Hệ thống phân tán

Như bạn có thể nhớ từ Chương 6, hệ thống phân tán rất phức tạp, và data store phân tán còn phức tạp hơn. Một trong những thách thức là mọi hệ thống phân tán đều chịu sự chi phối của [*CAP theorem*](https://oreil.ly/zF5qT), được đặt tên theo ba tính chất sau:

- **Consistency (C)**: Mọi lần đọc đều nhận được lần ghi mới nhất.
- **Availability (A)**: Mọi request đều nhận được response, kể cả khi một số server bị down.
- **Partition tolerance (P)**: Hệ thống phân tán vẫn tiếp tục hoạt động kể cả khi liên lạc giữa một số server bị đứt (gọi là *partition*).

Cả ba đều là tính chất đáng mong muốn của hệ thống phân tán, nhưng CAP theorem nói bạn chỉ chọn được hai. Hơn nữa, trên thực tế, không network nào bảo đảm được sẽ không bao giờ có partition, nên mọi hệ thống phân tán thực tế đều phải có partition tolerance — phải chọn P — nghĩa là bạn thực chất chỉ được chọn thêm một. Tức là, khi có network partition, hệ thống phân tán của bạn cung cấp consistency (C) hay availability (A)?

Một số hệ thống, như HBase và Redis, chọn C, nên cố giữ dữ liệu nhất quán trên mọi node, và khi có network partition, chúng mất availability. Nếu dùng data store chọn C, bạn phải chấp nhận rằng thỉnh thoảng data store đó sẽ down. Các hệ thống khác, như Cassandra, Riak và CouchDB, chọn A, nên chúng *eventually consistent*, nghĩa là khi có network partition, chúng vẫn available, nhưng các node khác nhau có thể rốt cuộc có dữ liệu khác nhau. Thực tế, ngay cả khi không có partition, các hệ thống eventually consistent cũng có thể có dữ liệu khác nhau trên các node khác nhau, ít nhất trong một khoảng ngắn. Nếu dùng data store chọn A, bạn phải đối phó với mô hình dữ liệu eventually consistent, điều có thể gây bối rối cho lập trình viên và người dùng (ví dụ bạn vừa cập nhật dữ liệu, nhưng sau khi refresh trang, bạn vẫn thấy dữ liệu cũ).

Một thách thức khác của hệ thống phân tán là chúng đưa vào nhiều failure mode mới. Đến một lúc nào đó, mọi data store đều sẽ hỏng. Câu hỏi là hệ thống có thể hỏng theo bao nhiêu cách, và mỗi cách dễ hiểu, dễ sửa tới đâu? Thường thì số lượng và độ phức tạp của failure mode trên hệ thống một node (ví dụ relational database) thấp hơn nhiều so với hệ thống NoSQL hay NewSQL phân tán có nhiều writer, auto-sharding, auto-rebalancing, eventual consistency, consensus algorithm, v.v. Phải đối phó với quá nhiều failure mode là một trong những lý do chính khiến [Pinterest ngừng dùng Cassandra](https://oreil.ly/bFV3q) và [Etsy ngừng dùng MongoDB](https://oreil.ly/b6Gvy).

Thêm một thách thức nữa của hệ thống phân tán là tìm ra mô hình kinh doanh để nuôi chúng. Xây một data store tin cậy mất một hai thập kỷ, và tìm cách trả lương developer bền vững trong suốt thời gian đó rất khó. Nhiều công ty data store đã đóng cửa (ví dụ [RethinkDB](https://oreil.ly/qpDpp), [FoundationDB](https://oreil.ly/YvxGL), GenieDB, ScaleDB và nhiều công ty khác), đó là vấn đề khổng lồ nếu công ty bạn dựa vào các công nghệ này để lưu tài sản giá trị nhất của mình! Một data store đã tồn tại hơn 20 năm không chỉ trưởng thành hơn cái mới ra vài năm gần đây, mà còn có khả năng cao hơn vẫn tồn tại 20 năm nữa (đây gọi là *Lindy effect*).

Điều này không có nghĩa bạn nên tránh hệ thống phân tán, NoSQL hay NewSQL. Nó chỉ có nghĩa là bạn cần hiểu chúng giỏi gì, không giỏi gì, và những rủi ro bạn đang gánh. Ví dụ, nếu bạn có yêu cầu cực cao về quy mô và availability mà relational database không đáp ứng nổi, và có một đội sẵn sàng bỏ thời gian và công sức để deploy và bảo trì NoSQL hay NewSQL database, thì cứ làm. Nhưng nếu bạn là startup tí hon gần như không có traffic, dùng một data store phân tán phức tạp ngay từ đầu có lẽ không phải cách đúng để tiêu nguồn lực có hạn của mình.

> **Điểm cốt lõi 12**
>
> Dùng NoSQL và NewSQL database khi yêu cầu scalability và availability của bạn vượt quá khả năng của relational database — nhưng chỉ khi bạn có thể đầu tư thời gian và chuyên môn để deploy và bảo trì một data store phân tán.

Lưu ý rằng mọi thứ có thể hỏng ngay cả với data store trưởng thành và được tôi luyện nhất. Vì thế, chủ đề cuối của chương này là cách quản lý backup và recovery để giảm thiểu rủi ro mất dữ liệu.

## Backup và recovery

Dù chọn data store nào, bạn cũng nên nghĩ kỹ về chiến lược backup-and-recovery — tức là làm sao bảo vệ công ty khỏi các kịch bản thảm họa khiến bạn mất dữ liệu. Mất dữ liệu của công ty có thể gây thiệt hại khủng khiếp hay thậm chí khiến bạn phá sản. Nói chung, bạn cần phòng ba loại kịch bản thảm họa:

- **Mất dữ liệu (data loss)**: Bạn có thể mất dữ liệu vì lỗi phần cứng, như server hay ổ cứng chết, hoặc lỗi phần mềm, như vô tình xóa dữ liệu vì bug trong code.
- **Hỏng dữ liệu (data corruption)**: Có thể bạn không mất dữ liệu nào, nhưng dữ liệu bị hỏng. Nguyên nhân có thể là bug phần mềm, lỗi con người hoặc kẻ xấu.
- **Dữ liệu không truy cập được (inaccessible data)**: Cũng có thể bạn không mất hay làm hỏng dữ liệu, nhưng không còn truy cập được nữa. Chuyện này có thể xảy ra, chẳng hạn, vì bạn làm mất encryption key dùng để mã hóa dữ liệu.

Ở một mức độ nào đó, giải pháp rất đơn giản: backup dữ liệu. Định kỳ sao chép dữ liệu và cất các bản sao ở nơi khác, để nếu có chuyện, bạn khôi phục từ một trong các bản sao đó. Nhưng không đơn giản như nghe qua, như bạn sẽ học ở các mục sau:

- Các chiến lược backup
- Khuyến nghị về backup
- Ví dụ: Backup và read replica với PostgreSQL

Hãy bắt đầu với các chiến lược backup.

### Các chiến lược backup

Sau đây là các chiến lược backup dữ liệu phổ biến nhất:

- Backup đĩa theo lịch
- Backup data store theo lịch
- Backup data store liên tục
- Replication data store

Các chiến lược này không loại trừ lẫn nhau. Thực tế, mỗi chiến lược có ưu nhược điểm khác nhau và chống được các loại thảm họa khác nhau, nên thường nên dùng vài chiến lược để bảo đảm được che chắn đầy đủ. Hãy xem kỹ hơn.

#### Backup đĩa theo lịch

Cách backup cơ bản nhất là chụp *snapshot* toàn bộ ổ cứng theo lịch đều đặn (ví dụ hằng ngày), và lưu snapshot đó trên một server riêng.

- **Ưu điểm**
  - Chống mất dữ liệu.
  - Chống hỏng dữ liệu.
  - Portable ở mức vừa phải. Một số phần mềm backup cho snapshot có thể chuyển sang server ở môi trường hosting khác (ví dụ on prem lên cloud), nhưng một số thì không (ví dụ backup của nhà cung cấp cloud đôi khi chỉ dùng được với nhà cung cấp đó).
  - Độ tin cậy cao. Snapshot đĩa lưu chính xác cấu hình và phiên bản data store tại thời điểm chụp, nên nhiều khả năng nó chạy được như trước.
- **Nhược điểm**
  - Overhead dung lượng đĩa. Bạn lưu rất nhiều dữ liệu thừa có thể không cần (ví dụ OS và phần mềm khác), nên backup tốn nhiều đĩa hơn.
  - Overhead CPU và bộ nhớ. Backup nhiều dữ liệu hơn đòi hỏi nhiều CPU và bộ nhớ hơn trong khi tiến trình backup chạy.
  - Dữ liệu không nhất quán. Data store có thể còn dữ liệu đang buffer trong bộ nhớ hoặc mới ghi dở xuống đĩa khi bạn chụp snapshot, nên bạn có thể có snapshot chứa dữ liệu thiếu hoặc không nhất quán. Bạn có thể giảm thiểu bằng cách tắt data store trong khi chụp snapshot, đổi lại là downtime.
  - *Không* chống được dữ liệu không truy cập được. Dữ liệu trong snapshot ổ cứng vẫn được mã hóa bằng cùng key, nên nếu mất key đó, bạn sẽ không đọc được dữ liệu khi khôi phục từ snapshot.
  - Mất dữ liệu giữa các snapshot. Khi xảy ra crash, bạn mất mọi dữ liệu giữa các snapshot. Chụp snapshot thường xuyên hơn có thể giảm lượng dữ liệu mất, đổi lại tốn thêm tài nguyên và dung lượng đĩa.

Ba nhược điểm đầu của cách này — overhead dung lượng đĩa, overhead CPU và bộ nhớ, dữ liệu không nhất quán — có thể giải quyết bằng cách tiếp theo.

#### Backup data store theo lịch

Nhiều data store cung cấp cách native để backup riêng dữ liệu trong data store đó (thay vì cả ổ cứng), nên bạn có thể chụp snapshot dữ liệu đó theo lịch đều đặn và lưu các snapshot trên server riêng. Ví dụ, nhiều relational database làm được *SQL dump*, xuất ra một snapshot gồm các câu lệnh SQL (ví dụ `CREATE TABLE`, `INSERT INTO`, v.v.) biểu diễn nội dung database tại một thời điểm cụ thể.

- **Ưu điểm**
  - Chống mất dữ liệu.
  - Chống hỏng dữ liệu.
  - Chống được dữ liệu không truy cập được nếu bạn mã hóa snapshot bằng key khác.
  - Dữ liệu nhất quán. Snapshot data store được bảo đảm nhất quán.
  - Ít overhead dung lượng đĩa hơn. Bạn chỉ lưu những gì trong data store, không lưu OS và phần mềm xung quanh.
  - Ít overhead CPU và bộ nhớ hơn. Ít dữ liệu cần backup hơn nghĩa là dùng ít CPU và bộ nhớ hơn khi tiến trình backup chạy. Bạn thậm chí có thể đẩy tiến trình backup sang replica, nhờ đó giảm overhead CPU và bộ nhớ trên primary xuống bằng không.
  - Rất portable. Backup data store theo lịch thường vẫn dùng được kể cả khi bạn chuyển sang server, OS, môi trường hosting khác, v.v.
  - Độ tin cậy vừa phải. Nếu không deploy được data store với cùng cấu hình và phiên bản như bản gốc, có một rủi ro nhỏ là không khôi phục được toàn bộ dữ liệu. Chuyện này thường chỉ xảy ra nếu bạn cố chạy các backup rất cũ với phiên bản mới hơn (có thể không tương thích ngược) của phần mềm data store.
- **Nhược điểm**
  - Mất dữ liệu giữa các snapshot. Khi xảy ra crash, bạn mất mọi dữ liệu giữa các snapshot. Chụp snapshot thường xuyên hơn có thể giảm lượng dữ liệu mất, đổi lại tốn thêm tài nguyên và dung lượng đĩa.

Nhiều công ty dùng cách này, nhưng nhược điểm cuối, có thể mất dữ liệu giữa các snapshot, khiến một số công ty tìm đến lựa chọn tiếp theo.

#### Backup data store liên tục

Một số data store cho phép chụp snapshot sau từng thay đổi một. Cách hoạt động tùy data store. Dù vậy, một cách phổ biến để triển khai data store là dùng *write-ahead log* (WAL), một file chỉ ghi nối thêm, trong đó với mỗi thay đổi được yêu cầu (ví dụ mỗi câu lệnh `INSERT` và `UPDATE`), data store ghi thay đổi đó vào WAL trước rồi mới thực hiện trên dữ liệu thật. Nếu backup từng entry WAL sang một server riêng, bạn có *continuous backup*, cho phép replay WAL để khôi phục về bất kỳ thời điểm nào.

- **Ưu điểm**
  - Chống mất dữ liệu.
  - Chống hỏng dữ liệu.
  - Chống được dữ liệu không truy cập được nếu bạn mã hóa backup bằng key khác.
  - Không mất dữ liệu giữa các snapshot.
  - Dữ liệu nhất quán. Backup data store được bảo đảm nhất quán.
  - Ít overhead dung lượng đĩa hơn. Bạn chỉ lưu những gì trong data store, không lưu OS và phần mềm xung quanh. Dù vậy, continuous backup sẽ lớn hơn vì lưu từng thay đổi một, còn backup data store theo lịch chỉ lưu kết quả. Ví dụ, nếu một row đã thay đổi 1.000 lần, continuous backup sẽ có đủ 1.000 entry, còn backup data store theo lịch chỉ có một entry duy nhất là giá trị mới nhất.
- **Nhược điểm**
  - Overhead CPU và bộ nhớ. Backup từng thay đổi có thể làm tăng nhẹ latency của database và lúc nào cũng tốn thêm CPU và bộ nhớ (còn snapshot định kỳ chỉ thêm overhead khi tiến trình backup chạy).
  - Không phải data store nào cũng hỗ trợ continuous backup.
  - Kém portable hơn. Chuyển continuous backup sang server, OS hay môi trường hosting khác không phải lúc nào cũng được hỗ trợ.
  - Kém tin cậy hơn. Nếu không deploy được data store với cùng cấu hình và phiên bản như bản gốc, có một rủi ro nhỏ là không khôi phục được toàn bộ dữ liệu. Chuyện này thường chỉ xảy ra nếu bạn cố chạy các backup rất cũ với phiên bản mới hơn (có thể không tương thích ngược) của phần mềm data store.

Continuous backup là tiêu chuẩn vàng, nên nếu dùng được, bạn thường nên dùng. Hơn nữa, cơ chế bạn dùng cho continuous backup cũng có thể dùng cho replication.

#### Replication data store

Ở phần trước của chương, bạn đã thấy có thể tạo replica của database để làm failover hoặc gánh bớt tải. Replication cũng đóng vai trò một cơ chế backup. Thực tế, replication thường dựa trên WAL (mỗi thay đổi được yêu cầu được gửi tới các server replica, và sau khi thực thi các thay đổi đó, chúng có dữ liệu giống hệt), nên về thực chất nó là một dạng continuous backup.

- **Ưu điểm**
  - Chống mất dữ liệu.
  - Không mất dữ liệu giữa các snapshot.
  - Dữ liệu nhất quán. Replication data store được bảo đảm nhất quán.
  - Ít overhead dung lượng đĩa hơn. Bạn chỉ lưu những gì trong data store, không lưu OS và phần mềm xung quanh.
  - Cung cấp thêm replica để phân tán tải hoặc làm standby cho failover.
- **Nhược điểm**
  - *Không* chống được hỏng dữ liệu. Nếu dữ liệu không hợp lệ được ghi vào primary data store, mọi replica cũng sẽ có dữ liệu không hợp lệ đó!
  - Overhead CPU và bộ nhớ. Replicate từng thay đổi có thể làm tăng nhẹ latency của database và lúc nào cũng tốn thêm CPU và bộ nhớ (còn snapshot định kỳ chỉ thêm overhead khi tiến trình backup chạy).
  - *Không* chống được dữ liệu không truy cập được, vì replica thường dùng cùng encryption key với primary.
  - Đắt hơn, vì bạn cần một server đang chạy, đang hoạt động (replica). Bạn có thể giảm bớt chi phí phụ này bằng cách dùng standby replica.

Giờ bạn đã thấy các chiến lược backup cơ bản, hãy bàn về một số thực hành giúp backup hiệu quả hơn.

### Khuyến nghị về backup

Tôi khuyến nghị vài thực hành khi backup dữ liệu:

- **Quy tắc backup 3-2-1**: Bạn nên có ít nhất ba bản sao dữ liệu, lưu trên ít nhất hai loại phương tiện, và ít nhất một bản sao lưu offsite. Ví dụ, nếu có primary database (SSD), replica database (SSD), và snapshot hằng đêm lưu trên ổ cứng từ ở một data center khác, thế là đạt yêu cầu 3-2-1. Quy tắc dễ nhớ này bảo đảm dữ liệu của bạn sống sót qua nhiều loại thảm họa, từ mất một server production cho tới mất cả một region.
- **Test backup thường xuyên**: Nếu không bao giờ test backup, khả năng cao là chúng không chạy. Bảo đảm quy trình từng bước khôi phục từ backup được ghi thành tài liệu, để đội của bạn không phải mò ra quy trình giữa lúc khủng hoảng. Chạy qua quy trình này đều đặn — cả thủ công, như một buổi diễn tập bạn lên lịch mỗi năm một lần, lẫn tự động, bằng một automated test định kỳ khôi phục hệ thống từ backup và kiểm tra mọi thứ hoạt động như mong đợi (ví dụ query trên backup trả cùng dữ liệu như primary).
- **Bảo vệ backup**: Bạn cần bảo vệ backup cẩn thận y như dữ liệu gốc. Như đã học ở Chương 8, nhiều vụ rò rỉ dữ liệu không đến từ những cú hack thuật toán xuất sắc, mà từ việc hacker tình cờ vớ được một bản sao dữ liệu cũ được bảo vệ sơ sài. Vì vậy, bạn cần bảo đảm backup có nhiều lớp bảo vệ (defense in depth), gồm mã hóa, private network, authentication, v.v.

> **Điểm cốt lõi 13**
>
> Bảo đảm data store được backup an toàn để chống mất và hỏng dữ liệu, bảo vệ các bản backup, test chiến lược backup thường xuyên, và tuân theo quy tắc 3-2-1.

Giờ bạn đã học về các chiến lược backup và pattern được khuyến nghị, hãy đưa vào thực hành bằng một ví dụ thực tế dùng PostgreSQL.

### Ví dụ: Backup và read replica với PostgreSQL

Ở phần trước của chương, bạn đã tạo root module `lambda-rds` deploy được PostgreSQL trên AWS bằng RDS. Hãy cập nhật ví dụ đó để làm những việc sau:

- **Chụp snapshot hằng ngày**: Backup database bằng cách chụp snapshot mỗi ngày.
- **Tạo read replica**: Tạo thêm một database instance đóng vai trò read replica. Việc này giúp scale traffic đọc và đóng vai trò thêm một dạng backup (liên tục).

Vào module `lambda-rds`, mở *main.tf*, tìm chỗ bạn dùng module `rds-postgres`, và cập nhật như Ví dụ 9-35.

**Ví dụ 9-35. Bật backup theo lịch (**[***ch9/tofu/live/lambda-rds/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/main.tf)**)**

```hcl
module "rds_postgres" {
  source  = "brikis98/devops/book//modules/rds-postgres"
  version = "1.0.0"
  # ... (other params omitted) ...

  backup_retention_period = 14  ❶
  backup_window           = "04:00-05:00"  ❷
}
```

Một trong những lợi ích của việc dùng managed service như RDS là nó giúp bật các chức năng phổ biến, như backup, rất dễ:

❶ Đặt backup retention period lớn hơn 0 sẽ bật snapshot hằng ngày. Code này cấu hình RDS giữ các snapshot đó trong 14 ngày. Snapshot cũ hơn sẽ tự động bị xóa, giúp bạn tiết kiệm chi phí lưu trữ.

❷ Code này cấu hình tiến trình snapshot chạy từ 4 đến 5 giờ sáng theo Coordinated Universal Time (UTC). Bạn nên đặt vào thời điểm tải trên database thường thấp. Ngoài ra, hãy nhớ mọi dữ liệu ghi giữa các snapshot đều có thể mất, nên nếu bạn chạy một quy trình nghiệp vụ quan trọng vào một giờ cố định mỗi ngày, bạn có thể muốn lên lịch snapshot ngay sau quy trình đó.

Để thêm read replica, dùng module `rds-postgres` lần thứ hai, như Ví dụ 9-36.

**Ví dụ 9-36. Deploy một read replica (**[***ch9/tofu/live/lambda-rds/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/main.tf)**)**

```hcl
module "rds_postgres_replica" {
  source  = "brikis98/devops/book//modules/rds-postgres"
  version = "1.0.0"

  name                = "bank-replica"  ❶
  replicate_source_db = module.rds_postgres.identifier  ❷
  instance_class      = "db.t4g.micro"
}
```

Một lần nữa, dùng RDS giúp dùng các chức năng phổ biến như read replica rất dễ:

❶ Vì primary database tên là `bank`, đặt tên replica là `bank-replica`.

❷ Đặt tham số `replicate_source_db` bằng identifier của primary database. Đây là thiết lập cấu hình database instance này thành read replica.

Read replica, đúng như tên gọi, chỉ đọc được, còn primary database nhận cả đọc lẫn ghi. Để chạy schema migration, bạn cần cả quyền đọc và ghi, nên vẫn tiếp tục dùng URL của primary cho việc đó. Tuy nhiên, Lambda function chỉ cần quyền đọc cho query database duy nhất của nó, nên bạn có thể cập nhật để nó nói chuyện với read replica thay vì primary, như Ví dụ 9-37.

**Ví dụ 9-37. Nói chuyện với read replica (**[***ch9/tofu/live/lambda-rds/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch9/tofu/live/lambda-rds/main.tf)**)**

```hcl
module "app" {
  source  = "brikis98/devops/book//modules/lambda"
  version = "1.0.0"

  # ... (other params omitted) ...

  environment_variables = {
    DB_HOST = module.rds_postgres_replica.hostname

    # ... (other env vars omitted) ...
  }
}
```

Code này cập nhật environment variable `DB_HOST` để dùng hostname của replica thay vì primary. Chạy `init` và `apply` để deploy các thay đổi này:

```bash
$ cd fundamentals-of-devops/ch9/tofu/live/lambda-rds
$ tofu init
$ tofu apply
```

Một RDS replica có thể mất 5–15 phút để deploy, nên hãy kiên nhẫn. Khi `apply` xong, vào [Lambda console](https://oreil.ly/H0OkN), click function `lambda-rds-app`, chọn tab Configuration, rồi click “Environment variables” ở thanh bên trái. Bạn sẽ thấy thứ giống Hình 9-11.

![Hình 9-11. Lambda function cần được cấu hình để nói chuyện với replica](images/09-how-to-store-data/fig-11.png)

*Hình 9-11. Lambda function cần được cấu hình để nói chuyện với replica*

Lambda function giờ phải có `DB_HOST` đặt bằng URL của replica, không phải của primary. Nếu mọi thứ đúng, hãy thử URL trong output variable `function_url` thêm một lần nữa:

```bash
$ curl https://<FUNCTION_URL>
{
  "result":[
    {"id":2,"name":"Karen Johnson","date_of_birth":"1989-11-18","balance":4853},
    {"id":3,"name":"Wade Feinstein","date_of_birth":"1965-02-25","balance":2150}
  ]
}
```

Nếu bạn thấy kết quả y hệt như trước, chúc mừng, nghĩa là Lambda function giờ đang đọc dữ liệu từ read replica! Hơn nữa, database của bạn giờ đã được backup, cả qua replica lẫn snapshot hằng ngày.

> **Bắt tay vào làm**
>
> Dưới đây là vài bài tập bạn có thể tự làm ở nhà để đào sâu hơn:
>
> - Test backup của bạn! Đặt tham số `snapshot_identifier` của module `rds-postgres` để khôi phục từ một snapshot.
> - Bật [continuous backup](https://oreil.ly/Gc0O8) cho database.
> - Replicate backup [sang một AWS region hoặc account khác](https://oreil.ly/zCjeS).

Khi test xong, commit code, và chạy `destroy` để dọn sạch mọi thứ. Trong quá trình `destroy`, RDS sẽ chụp một snapshot cuối cùng của database, một phương án dự phòng tiện lợi phòng khi bạn lỡ tay xóa database.

## Kết luận

Hãy ôn lại các điểm cốt lõi của chương này. Đây là vài điểm đầu tiên:

- Giữ ứng dụng stateless. Lưu toàn bộ dữ liệu trong các data store chuyên dụng.
- Đừng tự chế data store; luôn dùng các giải pháp có sẵn, trưởng thành, đã qua thực chiến và được chứng minh.
- Dùng relational database làm primary data store (source of truth), vì chúng an toàn, tin cậy, trưởng thành, và hỗ trợ schema, integrity constraint, foreign-key constraint, join, ACID transaction và một ngôn ngữ truy vấn linh hoạt (SQL).

Mấy điểm đầu này về cơ bản quy về một ý đơn giản: lựa chọn mặc định của bạn cho lưu trữ dữ liệu nên là relational database. Có lẽ nghe chán. Có lẽ bạn đang ngứa ngáy muốn thử cái NoSQL database mới hấp dẫn mà bạn đọc được trên Hacker News. Nó khớp hoàn hảo với use case của bạn! Nó mượt quá! Nó nhanh và tân tiến quá! Với lưu trữ dữ liệu, tân tiến (cutting-edge) thường là điều *xấu*. Đúng là cutting-edge có thể cho bạn tính năng mới, nhưng ý nghĩa thật của nó là bạn cũng sẽ là người phát hiện ra mọi bug, corner case, tích hợp còn thiếu, failure mode, v.v. Thông thường, bạn muốn data store tin cậy, dự đoán được và ổn định. Đó là điều ngược lại với cutting-edge. Nó nhàm chán. Nhưng với lưu trữ dữ liệu, nhàm chán là *tốt*, và bạn nên [chọn công nghệ nhàm chán](https://boringtechnology.club/).

Điều đó không có nghĩa bạn không bao giờ nên dùng data store khác. Nhưng chỉ nên dùng khi bạn có use case mà relational database không xử lý được, nghĩa là bạn cần hiểu các data store khác này giỏi gì — và không giỏi gì. Vài điểm cốt lõi tiếp theo của chương bao quát các use case điển hình cho những loại data store khác:

- Dùng key-value store để cache dữ liệu, tăng tốc query và giảm tải cho primary data store.
- Dùng CDN để cache static content, giảm latency cho người dùng và giảm tải cho server.
- Dùng file server và object store để phục vụ static content, để app server tập trung phục vụ dynamic content.
- Dùng document store cho dữ liệu bán cấu trúc và không đồng nhất, khi bạn không thể định nghĩa schema từ trước, hoặc cho tìm kiếm, khi bạn cần free-text search, faceted search, v.v.
- Dùng columnar database cho time-series data, big data, fast data, data warehouse, và bất cứ chỗ nào khác bạn cần thực hiện nhanh các thao tác aggregate trên column.
- Dùng message queue để chạy các tác vụ nền, với bảo đảm rằng tác vụ được hoàn thành và thực thi theo một thứ tự cụ thể.
- Dùng event stream để xây các kiến trúc event-driven, decoupled và scale rất cao.

Ngoài các use case này, bạn có thể cần chọn data store theo yêu cầu scalability và availability, theo các điểm cốt lõi sau:

- Dùng replication và partitioning để relational database scale tốt hơn và highly available hơn.
- Dùng NoSQL và NewSQL database khi yêu cầu scalability và availability của bạn vượt quá khả năng của relational database — nhưng chỉ khi bạn có thể đầu tư thời gian và chuyên môn để deploy và bảo trì một data store phân tán.

Cuối cùng, dù chọn data store nào, hãy ghi nhớ điểm cốt lõi sau:

- Bảo đảm data store được backup an toàn để chống mất và hỏng dữ liệu, bảo vệ các bản backup, test chiến lược backup thường xuyên, và tuân theo quy tắc 3-2-1.

Giờ hãy chuyển sang Chương 10, toàn bộ nói về cách monitor hệ thống, gồm log, metric và alert.

**Chú thích**

[1] Như Phil Karlton có câu nói nổi tiếng: “Trong Computer Science chỉ có hai điều khó: cache invalidation và đặt tên.” Tôi cũng thích phiên bản của Leon Bambrick: “Trong khoa học máy tính có hai bài toán khó: cache invalidation, đặt tên, và lỗi off-by-one.”

[2] Valkey là bản fork mã nguồn mở của Redis, được tạo ra sau khi Redis rời bỏ giấy phép mã nguồn mở.

[3] Với tìm kiếm và analytics, [Amazon Athena](https://aws.amazon.com/athena) cho phép bạn dùng SQL để truy vấn một số định dạng file (ví dụ CSV, JSON, Avro) trên S3. Còn về tích hợp với compute, [S3 có thể tự động kích hoạt một Lambda function](https://oreil.ly/DmUWH) mỗi khi bạn tải file lên.

[4] OpenSearch là bản fork mã nguồn mở của Elasticsearch, được tạo ra sau khi Elasticsearch rời bỏ giấy phép mã nguồn mở.

[5] Có một số ngoại lệ, như MongoDB, hỗ trợ join qua [toán tử lookup](https://oreil.ly/hpSzi), dù hạn chế hơn các loại join bạn có ở relational database.

[6] Lại có một số ngoại lệ, như MongoDB, hỗ trợ [distributed transaction](https://oreil.ly/DTVxf), dù vẫn hạn chế hơn những gì bạn có ở relational database. Hơn nữa, transaction không phải mặc định mà là thứ bạn phải nhớ dùng, rất dễ sai.

[7] Số liệu này lấy từ [bài blog “Building and Deploying MySQL Raft at Meta”](https://oreil.ly/nO71C), trong đó mô tả rằng để xử lý quy mô cỡ này, Meta đã phải tạo MySQL Raft, một consensus engine biến MySQL thành “hệ thống phân tán thực thụ”, nên không rõ còn gọi nó là relational database được không.

[8] Loại NoSQL data store còn lại duy nhất là *graph database*, tôi hiếm khi gặp ngoài thực tế, nhưng nếu quan tâm, hãy xem [danh sách graph database này](https://oreil.ly/PtuXh).
