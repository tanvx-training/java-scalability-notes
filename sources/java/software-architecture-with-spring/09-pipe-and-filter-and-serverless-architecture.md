# Chương 9. Pipe-and-Filter và Serverless Architecture

Chương này điểm lại pipe and filter architecture, làm rõ nên dùng ở đâu và nên tránh ở đâu. Chương đề cập các chức năng và khái niệm cốt lõi của framework Spring Batch, đồng thời minh họa cách tạo một ứng dụng batch processing đọc file CSV và ghi vào database bằng cách áp dụng pipe and filter architecture với Spring Batch.

Ngoài ra, chúng ta sẽ khám phá serverless architecture, tập trung vào **function as a service** (**FaaS**) và **Spring Cloud Function**. Cuối cùng, chúng ta sẽ hiện thực một function gửi cảnh báo tới một kênh Slack và deploy ứng dụng ở máy cục bộ cũng như trên **AWS cloud**. Chương này đề cập các chủ đề sau:

- Điểm lại pipe and filter architecture
- Hiện thực một ứng dụng bằng Spring Batch
- Khám phá serverless architecture với FaaS
- Khám phá Spring Cloud Function
- Hiện thực cảnh báo với Spring Cloud Function

Đến cuối chương, bạn sẽ hiểu thấu đáo cả khía cạnh lý thuyết lẫn thực hành của pipe and filter architecture với Spring Batch và các ứng dụng serverless phát triển FaaS bằng Spring Cloud Function, giúp bạn xây dựng các data processing pipeline mở rộng được, bảo trì được và tạo các serverless function portable, tiết kiệm chi phí, tích hợp liền mạch với môi trường cloud.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch9**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ, và code đầy đủ có trên GitHub.

## Điểm lại pipe and filter architecture

Chúng ta đã giới thiệu đầy đủ pipe and filter architecture trong ***Chương 1***, *Diving into Software Architecture*. Ở đây, chúng ta điểm lại ngắn gọn. *Hình 9.1* minh họa workflow của pipe and filter architecture.

![Hình 9.1. Workflow của pipe and filter architecture](images/09-pipe-and-filter-and-serverless-architecture/fig-01.jpg)

*Hình 9.1. Workflow của pipe and filter architecture*

Pipe and filter architecture gồm một chuỗi các đơn vị xử lý, gọi là filter, được nối với nhau bằng pipe. Output của filter này làm input cho filter tiếp theo. Cấu trúc này xử lý dữ liệu theo từng giai đoạn, mang lại tính linh hoạt, modularity và scalability. Filter đảm nhiệm các tác vụ cụ thể, chẳng hạn biến đổi hoặc tổng hợp dữ liệu, còn pipe lo vận chuyển dữ liệu giữa chúng. Nhưng pipe and filter architecture được dùng ở đâu?

### Nên dùng pipe and filter architecture ở đâu

Pipe and filter architecture được dùng phổ biến trong nhiều lĩnh vực của kỹ thuật phần mềm, đặc biệt khi dữ liệu cần được xử lý tuần tự. Sau đây là một số trường hợp sử dụng phổ biến nhất:

- **Tiện ích dòng lệnh**: Một trong những ứng dụng nổi tiếng và nền tảng nhất của pipe and filter architecture là các tiện ích dòng lệnh Unix/Linux. Ở đó, các lệnh khác nhau (filter) được nối chuỗi bằng pipe (|). Trong lệnh sau, `cat` đọc file, `grep` lọc các dòng chứa một từ cụ thể, `sort` sắp xếp các dòng, còn `uniq` loại bỏ trùng lặp, mỗi lệnh đóng vai trò một filter xử lý dữ liệu được truyền qua pipe:

```bash
cat file.txt | grep "searchTerm" | sort | uniq > output.txt
```

- **Data processing pipeline**: Các quy trình **extract, transform, and load** (**ETL**) và hệ thống stream processing:
  - **Quy trình ETL**: ETL pipeline, thường dùng trong data warehousing, hay áp dụng pipe and filter architecture. Dữ liệu được trích xuất từ nhiều nguồn, được các filter khác nhau biến đổi, rồi cuối cùng nạp vào data warehouse.
  - **Hệ thống stream processing**: Các hệ thống như **Apache Flink** và **Apache Beam** dùng pipe and filter architecture để xử lý data stream theo thời gian thực, trong đó dữ liệu chảy qua một chuỗi biến đổi và phân tích.
- **Hệ thống build phần mềm**: Các pipeline **continuous integration/continuous deployment** (**CI/CD**) trong phát triển phần mềm thường dùng pipe and filter architecture. Mỗi bước trong pipeline (ví dụ biên dịch code, kiểm thử, đóng gói và deployment) đóng vai trò một filter, và output của bước này trở thành input của bước sau. Các công cụ như Jenkins và GitHub Actions được dùng rộng rãi để hiện thực những pipeline như vậy. Chúng cung cấp sự linh hoạt và tự động hóa cho workflow tích hợp và deployment liền mạch.
- **Batch processing**: Batch processing thực thi các tác vụ theo nhóm mà không cần can thiệp thủ công. Phương pháp này thu thập, xử lý và xuất dữ liệu theo các khoảng thời gian định sẵn, thường xử lý khối lượng lớn. Nhìn chung, nó được kích hoạt theo lịch định trước, xử lý hiệu quả khối lượng dữ liệu lớn, và kết quả chỉ có sau khi toàn bộ batch được xử lý xong. Nó thường được dùng cho các tác vụ không cần tương tác tức thời của người dùng, chẳng hạn phân tích dữ liệu, sinh báo cáo và chuyển dữ liệu hàng loạt.

Batch processing thường được hiện thực bằng pipe and filter architecture. Sự kết hợp này tạo ra hệ thống modular, bảo trì được, trong đó mỗi bước xử lý có thể được sửa hoặc scale độc lập.

Pipe and filter architecture còn được dùng trong nhiều kịch bản khác, chẳng hạn framework, **robotic process automation** (**RPA**), xử lý đa phương tiện, web server và compiler. Nó thường được áp dụng trong môi trường mà dữ liệu cần qua các bước xử lý liên tiếp, hoặc nơi thiết kế modular và scalable là tối quan trọng.

### Nên tránh pipe and filter architecture ở đâu

Chúng ta phải tránh dùng pipe and filter architecture trong hệ thống thời gian thực cần latency thấp, ứng dụng có các component tightly coupled hoặc dùng chung state, ứng dụng tương tác với người dùng, và các trường hợp có workflow phức tạp hoặc tính toán liên tục, chạy dài, vì kiến trúc này có thể gây kém hiệu quả và tạo bottleneck hiệu năng.

Tiếp theo, chúng ta sẽ tìm hiểu framework Spring Batch, một công cụ quan trọng để phát triển các ứng dụng batch processing hiện thực pipe and filter architecture.

## Khám phá Spring Batch

Là một framework nổi tiếng khác trong họ Spring Framework, **Spring Batch** là framework gọn nhẹ, toàn diện, được thiết kế cho batch processing. Nó cung cấp công cụ và tiện ích để xử lý khối lượng dữ liệu lớn, với các chức năng cốt lõi như sau:

- **Framework hướng tác vụ**: Spring Batch được thiết kế xoay quanh khái niệm job, gồm nhiều step. Mỗi step biểu diễn một giai đoạn trong quy trình batch, chẳng hạn đọc dữ liệu, xử lý và ghi output.
- **Chunk-oriented processing**: Một trong các pattern cốt lõi của Spring Batch là chunk-oriented processing, trong đó tập dữ liệu lớn được xử lý theo từng chunk hay phân đoạn. Ví dụ, dữ liệu được đọc theo chunk, xử lý theo chunk rồi ghi theo chunk, giúp quản lý bộ nhớ hiệu quả hơn và tăng fault tolerance.
- **Scalability và partitioning**: Spring Batch cung cấp cơ chế scale batch job để xử lý tập dữ liệu lớn. Nó hỗ trợ xử lý song song, partitioning và multithreaded step, cho phép chia batch job và thực thi đồng thời.
- **Quản lý transaction**: Spring Batch tích hợp với khả năng quản lý transaction của Spring, bảo đảm mỗi step hoặc chunk của job được xử lý trong một transactional context. Điều này bảo đảm tính nhất quán và toàn vẹn dữ liệu, chủ yếu khi xử lý dữ liệu quy mô lớn.
- **Xử lý lỗi và khả năng khởi động lại**: Spring Batch cung cấp cơ chế xử lý lỗi vững chắc, cho phép job thất bại một cách êm thấm và được khởi động lại từ điểm lỗi. Điều này cốt yếu trong các quy trình batch chạy dài, nơi lỗi có thể xảy ra vì nhiều nguyên nhân, như sự cố mạng hoặc dữ liệu không nhất quán.
- **Giám sát và quản lý job**: Spring Batch có công cụ để giám sát và quản lý batch job. Chúng gồm khả năng theo dõi việc thực thi job, log tiến độ job và quản lý vòng đời job, cho khả năng quan sát và kiểm soát các quy trình batch.
- **Hỗ trợ nhiều nguồn dữ liệu**: Spring Batch có thể tương tác với nhiều nguồn dữ liệu, gồm relational database và flat file như CSV, XML, cùng message queue. Nó cung cấp sẵn reader và writer cho các nguồn này và cho phép tự hiện thực.
- **Tích hợp với các dự án Spring khác**: Spring Batch tích hợp liền mạch với các dự án Spring khác, như Spring Boot, Spring Data và Spring Cloud. Sự tích hợp này đơn giản hóa việc phát triển ứng dụng batch nhờ tận dụng hệ sinh thái Spring rộng lớn.

Giờ hãy làm quen với các khái niệm cốt lõi của Spring Batch, đi vào domain language của nó:

- `JobLauncher`: Job launcher là component chịu trách nhiệm khởi chạy job, thường được kích hoạt bởi scheduler hoặc yêu cầu thủ công.
- `Job`: Job biểu diễn toàn bộ quy trình batch. Nó gồm một hoặc nhiều step, định nghĩa trình tự các hành động cần thực hiện.
- `JobParameters`: Job parameter là input của job và định nghĩa các cấu hình hay thiết lập cụ thể cho một lần thực thi.
- `Step`: Step là một giai đoạn trong job. Nó có thể gồm đọc, xử lý và ghi dữ liệu. Mỗi step có thể được cấu hình với reader, processor và writer riêng.
- `ItemReader`, `ItemProcessor` và `ItemWriter`: Đây là các component cốt lõi của một chunk-oriented processing step:
  - `ItemReader`: Đọc dữ liệu từ nguồn
  - `ItemProcessor`: Xử lý dữ liệu, áp dụng business logic hoặc biến đổi cần thiết
  - `ItemWriter`: Ghi dữ liệu đã xử lý vào đích
- `JobRepository`: Spring Batch dùng job repository để quản lý metadata về việc thực thi job bằng cách tạo các bảng trong database để theo dõi job, step, trạng thái thực thi, parameter và lịch sử. Chức năng này cho phép tiếp tục job, retry và monitoring, đồng thời duy trì tính toàn vẹn và độ tin cậy của quy trình batch. Nên dùng relational database bền vững (persistent) cho môi trường production, còn in-memory database như H2 có thể dùng ở môi trường không phải production. Job repository là thiết yếu để theo dõi việc thực thi job và step.

Sơ đồ sau, *Hình 9.2*, trình bày các khái niệm cốt lõi của Spring Batch.

![Hình 9.2. Các khái niệm cốt lõi của Spring Batch](images/09-pipe-and-filter-and-serverless-architecture/fig-02.jpg)

*Hình 9.2. Các khái niệm cốt lõi của Spring Batch*

Sơ đồ trên minh họa các khái niệm tạo nên domain language của Spring Batch và workflow của nó. `JobLauncher` khởi động việc thực thi `Job`, và metadata của tiến trình đang chạy được lưu trong `JobRepository`. `Job` gồm một hoặc nhiều step, và mỗi step (`Step`) gắn với một `ItemReader`, `ItemProcessor` và `ItemWriter`. Giờ hãy xem Spring Batch khớp với pipe and filter architecture như thế nào.

### Spring Batch khớp với pipe and filter architecture như thế nào?

Trong Spring Batch, một job thường gồm nhiều step, mỗi step thực hiện một tác vụ xử lý cụ thể, tương tự filter trong pipe and filter architecture. Kết quả của một step có thể được truyền làm input cho step tiếp theo, giống dữ liệu chảy qua pipe giữa các filter. Có thể xem Spring Batch là một hiện thực thực tiễn của pipe and filter architecture, đặc biệt phù hợp với batch processing, nơi dữ liệu chảy qua một chuỗi giai đoạn biến đổi.

Giờ đã hiểu pipe and filter architecture và Spring Batch, hãy áp dụng kiến thức này vào ứng dụng đấu giá trực tuyến.

## Hiện thực một ứng dụng bằng Spring Batch

Thật tuyệt khi bổ sung vào hộp công cụ của chúng ta pipe and filter architecture và framework Spring Batch. Hãy đưa những gì đã học vào thực hành qua case study đấu giá trực tuyến.

### Case study đấu giá trực tuyến

Sau khi bật giao dịch trực tuyến, ứng dụng của chúng ta tăng vọt về số người dùng và số giao dịch. Ứng dụng được ra mắt ở nhiều quốc gia và thành công vang dội.

Giờ các stakeholder yêu cầu báo cáo dữ liệu, điều này dễ hiểu vì phân tích dữ liệu là yếu tố cốt yếu cho thành công của bất kỳ công ty nào. Họ sẽ dùng công cụ của bên thứ ba để làm báo cáo và phân tích. Tuy nhiên, họ cần một database chứa toàn bộ dữ liệu của công ty.

Vì ứng dụng đấu giá trực tuyến được xây dựng theo kiến trúc microservices, mỗi service có database riêng, chúng ta cần tạo database mới này và gom mọi dữ liệu vào đó.

#### Định nghĩa hệ thống và sứ mệnh

Gom dữ liệu từ nhiều database vào một database mới là việc phức tạp, chủ yếu vì các database khác nhau: một số là relational, số khác là NoSQL. Ngoài ra, không nên truy vấn trực tiếp các database mà microservice đang dùng, vì có thể làm quá tải database và gián đoạn service.

Một architect đề xuất rằng cách tốt nhất là team phụ trách mỗi business domain tự lo việc trích xuất dữ liệu. Nghĩa là team quản lý người dùng trích dữ liệu người dùng từ database ra file CSV, team sản phẩm trích dữ liệu sản phẩm, còn team đấu giá trích dữ liệu phiên đấu giá và giá đặt ra file CSV. *Hình 9.3* trình bày thiết kế giải pháp được đề xuất.

![Hình 9.3. Thiết kế giải pháp](images/09-pipe-and-filter-and-serverless-architecture/fig-03.jpg)

*Hình 9.3. Thiết kế giải pháp*

Giải pháp đề xuất gồm một ứng dụng đọc các file CSV từ một thư mục. Các file CSV này chứa dữ liệu trích từ database của các service. File `Users.csv` chứa dữ liệu từ bảng `users`, file `Products.csv` từ bảng `products`, file `Bids.csv` từ bảng `bids`, và file `Auction.csv` từ bảng `auction`. Sau đó ứng dụng xử lý dữ liệu này và lưu vào database báo cáo.

Chúng ta có thể xây ứng dụng bằng framework Spring Batch, vốn bao hàm pipe and filter architecture. Vậy trước khi hiện thực dự án, hãy thiết lập môi trường.

#### Thiết lập môi trường

Để thiết lập database báo cáo, chạy lệnh sau trong terminal tại thư mục `ch9/docker/postgres`:

```bash
docker-compose up -d
```

Database báo cáo sẽ chứa các bảng từ các service của chúng ta gộp chung trong một database: các bảng `users`, `product`, `bid` và `auction`. Giờ môi trường đã được cấu hình và đang chạy, hãy hiện thực ứng dụng.

### Hiện thực ứng dụng batch

Hãy dùng **Spring Initializr** để tạo ứng dụng batch, đặt tên là `etl-batch-process`. *Hình 9.4* là ảnh chụp các dependency của ứng dụng.

![Hình 9.4. Các dependency của ứng dụng](images/09-pipe-and-filter-and-serverless-architecture/fig-04.jpg)

*Hình 9.4. Các dependency của ứng dụng*

Dependency Spring Batch cung cấp mọi tài nguyên batch cần thiết để tạo ứng dụng batch, chẳng hạn batch processing, chunk-based processing, retry và skip, cùng transaction.

Khi làm ứng dụng batch, dùng JDBC thuần hoặc Spring Data JDBC thay cho JPA sẽ tốt hơn. Nhờ đó bạn giảm được overhead, giảm độ phức tạp, giải quyết các thách thức hiệu năng, tối ưu sử dụng bộ nhớ, tăng khả năng kiểm soát tương tác với database, và đạt được việc thực thi batch job hiệu quả, đáng tin cậy hơn.

Hai dependency còn lại là PostgreSQL driver, cần để kết nối tới database báo cáo, và Lombok, cung cấp các annotation giảm boilerplate code, như constructor, getter và setter. *Hình 9.5* cho thấy trình tự hiện thực chúng ta sẽ theo để tạo các component của ứng dụng.

![Hình 9.5. Trình tự hiện thực các component](images/09-pipe-and-filter-and-serverless-architecture/fig-05.jpg)

*Hình 9.5. Trình tự hiện thực các component*

Quy trình hiện thực bắt đầu với `ItemReader`, tiếp đến `ItemProcessor`, `ItemWriter`, `Step`, `Job`, và cuối cùng là `JobLauncher`, chịu trách nhiệm khởi động việc thực thi `Job`. Trình tự này là thứ tự hiện thực component, vậy hãy bắt đầu.

#### Hiện thực ItemReader

`ItemReader` là component của Spring Batch đọc nguồn, có thể là CSV, XML hoặc database. Trong thư mục `ch9/data-files`, có bốn file CSV: `Auctions.csv`, `Bids.csv`, `Products.csv` và `Users.csv`. Nội dung các file này sẽ được đọc và lưu vào database. Để học, hãy làm với file `Users.csv`; nội dung của nó được trình bày trong đoạn sau:

```text
id,city,country,email,name,phone_number,state
1,New York,United States,user@wxauction.com,User X,123456789,NY
```

Dòng đầu tiên của file CSV là header, định nghĩa tên các cột trong file: `id`, `city`, `country`, `email`, `name`, `phone_number` và `state`. Các dòng tiếp theo chứa dữ liệu tương ứng với mỗi cột trong header.

Đoạn code tiếp theo trình bày các thuộc tính của class `User` và `UserDto`, ánh xạ với các cột CSV:

```java
private Long id;
private String name;
private String email;
…
```

Class `UserDto` xử lý dữ liệu từ file và, qua một quy trình, chuyển nó sang class `User`, class này sau đó có thể được dùng để lưu dữ liệu vào database.

Class `UserFieldSetMapper` trong đoạn code sau hiện thực interface `FieldSetMapper`:

```java
public class UserFieldSetMapper implements
    FieldSetMapper<UserDto> {
  public UserDto mapFieldSet(final FieldSet fieldSet)
      throws BindException {
    return UserDto.builder()
      .id(fieldSet.readLong("id"))
      .name(fieldSet.readString("name"))
      …
```

Class `UserFieldSetMapper` là một mapper; nó ánh xạ dữ liệu lấy từ `FieldSet` vào đối tượng `UserDto`. `FieldSet` là abstraction của Spring Batch cho phép bind các field từ flat file, tương tự cách ta xử lý dữ liệu từ database. Câu lệnh `fieldSet.readLong("id")` đọc dữ liệu `Long`, còn `fieldSet.readString("name")` đọc dữ liệu `String`.

Tương tự class `FieldSetMapper` dùng để ánh xạ flat file, các class khác, chẳng hạn `RowMapper`, ánh xạ các hàng của database.

Đoạn code sau trình bày class `UserItemReader` kế thừa class `FlatFileItemReader`:

```java
@Component
@StepScope
public class UserItemReader extends
    FlatFileItemReader<UserDto> {
```

Class `UserItemReader` kế thừa `FlatFileItemReader`, class cung cấp chức năng thiết yếu để đọc và parse flat file. Spring Batch cung cấp nhiều interface để làm việc với các nguồn khác, như `JdbcCursorItemReader` và `JpaPagingItemReader` cho relational database, `MongoItemReader` cho document NoSQL, `StaxEventItemReader` cho file XML, và `JsonItemReader` cho file JSON.

Annotation `@StepScope` bảo đảm bean được tạo và khởi tạo cho mỗi lần thực thi step, cho phép cấu hình riêng theo step như late binding các job parameter:

```java
public UserItemReader(
    @Value("#{jobParameters['usersFile']}") String
    usersFile){
…
    this.setLineMapper(lineMapper());
    this.setResource(new FileSystemResource(usersFile));
…
```

Constructor của `UserItemReader` nhận đường dẫn file `Users.csv` làm tham số qua `@Value("#{jobParameters['usersFile']}")`. Đó là một biểu thức **Spring Expression Language** (**SpEL**) dùng để inject một job parameter cụ thể khi job được khởi chạy.

Method `setResource` chỉ định resource cần xử lý, ở đây là file `Users.csv`.

`setLineMapper` thiết lập interface `LineMapper` qua method `lineMapper()`, method ánh xạ các dòng trong flat file thành đối tượng. Đoạn code sau trình bày phần hiện thực của nó:

```java
private LineMapper<UserDto> lineMapper() {
  var defaultLineMapper = new
      DefaultLineMapper<UserDto>();
  var lineTokenizer = new DelimitedLineTokenizer();
  lineTokenizer.setDelimiter(",");
  lineTokenizer.setNames("id","city","country …
  lineTokenizer.setStrict(false);
  defaultLineMapper.setLineTokenizer(lineTokenizer);
  defaultLineMapper.setFieldSetMapper(new
      UserFieldSetMapper());
  return defaultLineMapper;
}
```

Method `lineMapper` định nghĩa cách mỗi dòng của file được ánh xạ vào class `UserDto` qua class `DefaultLineMapper`, class hiện thực interface `LineMapper`.

Class `DelimitedLineTokenizer` chịu trách nhiệm thiết lập các đặc điểm của file, chẳng hạn khai báo delimiter của file (ở đây là dấu phẩy), đặt tên các cột của file, v.v.

Cuối cùng, chúng ta truyền `UserFieldSetMapper` làm tham số để thiết lập `FieldSetMapper`, ở đây chuyển dữ liệu đã tokenize thành các đối tượng `UserDto`. Giờ hãy hiện thực `ItemProcessor`.

#### Hiện thực ItemProcessor

Interface `ItemProcessor` biểu diễn business logic xử lý từng item dữ liệu trong một batch job. Nó đóng vai trò trung gian giữa việc đọc dữ liệu từ `ItemReader` và ghi dữ liệu vào `ItemWriter`. `ItemProcessor` cho phép áp dụng biến đổi, kiểm tra hợp lệ hoặc lọc cho mỗi item trước khi chuyển cho writer. Trong trường hợp của chúng ta, ta dùng nó để biến đổi dữ liệu từ class `UserDto` sang class `User`, như đoạn code sau:

```java
@Component
public class UserItemProcessor implements
    ItemProcessor<UserDto, User> {
  public User process(UserDto userDto) throws Exception {
    return User.builder()
      .id(userDto.getId())
      …
```

Class `UserItemProcessor` hiện thực `ItemProcessor`, interface cung cấp method `process` để biến đổi `UserDto`, do `ItemReader` trả về, thành đối tượng `User` sẽ được dùng trong `ItemWriter`.

#### Hiện thực ItemWriter

`ItemWriter` hoạt động tương tự `ItemReader` nhưng thực hiện chức năng ngược lại. Thay vì đọc dữ liệu, `ItemWriter` ghi dữ liệu ra một resource đầu ra. Nó vẫn liên quan đến việc định vị, mở và đóng resource nhưng chủ yếu tập trung vào thao tác output. Thông thường đó là insert, update hoặc gửi message tới database hay queue.

Đoạn code sau cho thấy class `UserItemWriter` hiện thực interface `ItemWriter`:

```java
@Component
public class UserItemWriter implements ItemWriter<User> {
  private final JdbcTemplate jdbcTemplate;
  public void write(Chunk<? extends User> users) throws
      Exception {
    jdbcTemplate.batchUpdate(
      "INSERT INTO users (id, city, country, email, …
```

Method `write` nhận một chunk các đối tượng `User` đã được đọc và xử lý. Các đối tượng này được ghi trong một lần gọi tới database, thực thi các thao tác insert hiệu quả theo batch bằng method `batchUpdate` của `JdbcTemplate`.

Đến đây, chúng ta đã có các component đọc, biến đổi và ghi dữ liệu người dùng; giờ ta sẽ hiện thực component `Step`, thành phần điều phối các component này.

#### Hiện thực Step

Trong Spring Batch, `Step` biểu diễn một giai đoạn đơn lẻ, độc lập của một batch job. Nó là khối xây dựng căn bản trong framework Spring Batch, đóng gói logic cho một tác vụ hoặc tập tác vụ cụ thể phải được thực thi trong job tổng thể. Mỗi `Step` thường gồm đọc, xử lý và ghi dữ liệu, được thực thi tuần tự hoặc có điều kiện như một phần của `Job`. Đoạn code sau trình bày class `BatchConfig`, một Spring configuration class định nghĩa thiết lập batch processing:

```java
@Configuration
public class BatchConfig {
  private final UserItemReader userItemReader;
  private final ItemProcessor<UserDto, User>
      userItemProcessor;
  private final ItemWriter<User> userItemWriter;
  @Bean
  public Step importUsersStep(final JobRepository
      jobRepository, final PlatformTransactionManager
      transactionManager) {
    return new StepBuilder("importUsersStep", jobRepository)
        .<UserDto, User>chunk(100, transactionManager)
        .reader(userItemReader)
        .processor(userItemProcessor)
        .writer(userItemWriter)
        .build();
  }
```

Class `UserItemReader` hiện thực interface `ItemReader` để đọc dữ liệu người dùng, `ItemProcessor` để xử lý dữ liệu, và `ItemWriter` để ghi dữ liệu đã xử lý.

Method `importUsersStep` tạo một `Step` bằng helper class `StepBuilder`. `StepBuilder` thiết lập việc xử lý theo chunk 100 item một lúc, nối chuỗi reader, processor và writer, những thành phần chịu trách nhiệm đọc, xử lý và ghi dữ liệu người dùng.

`JobRepository` chịu trách nhiệm lưu state của job, step và các lần thực thi, còn `PlatformTransactionManager` là interface trong Spring định nghĩa các thao tác cần cho quản lý transaction. Giờ hãy hiện thực component `Job`.

#### Hiện thực Job

Trong Spring Batch, `Job` biểu diễn toàn bộ workflow batch processing. Nó là container cấp cao nhất điều phối việc thực thi một hoặc nhiều `Step` và định nghĩa trình tự thực thi các step này. `Job` chịu trách nhiệm quản lý vòng đời của quy trình batch, gồm khởi động, dừng, khởi động lại job và theo dõi trạng thái thực thi.

Đoạn code sau là một method trong class `BatchConfig` định nghĩa `Job`:

```java
public Job importFiles(final JobRepository jobRepository, final PlatformTransactionManager transactionManager) {
    return new JobBuilder("importFiles", jobRepository)
            .start(importUsersStep(jobRepository, transactionManager))
            .next(importBidsStep(jobRepository, transactionManager))
            .next(importProductsStep(jobRepository,
                                     transactionManager))
…
```

Method `importFiles` là một Spring Bean định nghĩa `Job`. `Job` này gồm một chuỗi các step (`Step`), bắt đầu với `importUsersStep` được truyền vào method `start`, rồi `importBidsStep` và `importProductsStep` được truyền vào method `next`. `JobBuilder` được dùng để build và trả về `Job` hoàn chỉnh, điều phối việc thực thi các step theo thứ tự đã chỉ định.

#### Hiện thực JobLauncher

`JobLauncher` là interface trong Spring Batch chịu trách nhiệm khởi chạy các batch job. Nó là cơ chế chính để khởi động một `Job` và quản lý việc thực thi, gồm cung cấp các job parameter cần thiết và xử lý vòng đời `Job`.

Đoạn code sau là một method trong class `EtlBatchProcessApplication`:

```java
@Scheduled(fixedRate = 60000)
public void importFiles() throws Exception {
  JobParameters jobParameters = new
      JobParametersBuilder()
      .addDate("timestamp",
          Calendar.getInstance().getTime())
      .addString("usersFile", USERS_FILE)
      …
      .toJobParameters();
  JobExecution jobExecution = jobLauncher.run(job,
      jobParameters);
```

Đoạn code trên trình bày một scheduled method, `importFiles`, chạy mỗi 60 giây để kích hoạt `Job`. `JobParameters` chịu trách nhiệm thêm timestamp hiện tại và tên file, `USERS_FILE`, làm parameter.

Sau đó job được khởi chạy bằng method `jobLauncher.run()` với các parameter đã định nghĩa.

Mọi bước phát triển ứng dụng batch processing đã hoàn tất. Khi thực thi, có thể xem kết quả trong ảnh chụp ở *Hình 9.6*.

![Hình 9.6. Bảng users được ứng dụng ghi dữ liệu](images/09-pipe-and-filter-and-serverless-architecture/fig-06.jpg)

*Hình 9.6. Bảng users được ứng dụng ghi dữ liệu*

Bảng `users` đã được ghi dữ liệu từ file `Users.csv`. Nếu xem bằng database client, bạn sẽ thấy có các bảng với tiền tố `batch_`. `JobRepository` đã tạo các bảng này để quản lý việc thực thi job. Giờ hãy tìm hiểu một kiến trúc quan trọng khác: serverless architecture với FaaS.

## Khám phá serverless architecture với FaaS

Serverless architecture là mô hình cloud computing trong đó chúng ta tập trung viết và deploy code mà không phải quản lý hạ tầng bên dưới. Trong mô hình này, cloud provider tự động provision, scale và quản lý tài nguyên cần để chạy ứng dụng. Ở đây, chúng ta tập trung trình bày FaaS và hiện thực một ứng dụng với Spring Cloud Function, chạy nó trên máy cục bộ, rồi deploy và chạy trên cloud provider AWS. Giờ hãy tiếp tục và tìm hiểu thêm về FaaS.

### FaaS là gì?

FaaS là một mô hình serverless trong đó code chạy để đáp lại event mà không cần quản lý hạ tầng. Ứng dụng được chia thành các function nhỏ, độc lập, được kích hoạt bởi event như HTTP request hoặc việc upload file.

Các function này stateless, tồn tại ngắn và được thiết kế để thực thi nhanh, lý tưởng cho các tác vụ có thể xử lý độc lập.

#### Lợi ích của FaaS

Lợi ích của FaaS gồm hiệu quả chi phí, auto-scaling, giảm độ phức tạp, tập trung vào giá trị kinh doanh và rút ngắn thời gian đưa ra thị trường.

- **Hiệu quả chi phí**: Với FaaS, chúng ta chỉ trả tiền cho thời gian thực tế function chạy, tránh chi phí tài nguyên server nhàn rỗi.
- **Auto-scaling**: FaaS tự động scale theo nhu cầu, bảo đảm ứng dụng xử lý được tải biến động mà không cần can thiệp thủ công.
- **Giảm độ phức tạp**: Khi cloud provider lo hạ tầng, lập trình viên không còn phải bận tâm về bảo trì server, scaling và deployment, giúp quá trình phát triển đơn giản hơn.
- **Tập trung vào giá trị kinh doanh**: Lập trình viên có thể tập trung xây dựng chức năng và giải quyết bài toán nghiệp vụ thay vì lo chuyện vận hành.
- **Đưa ra thị trường nhanh hơn**: FaaS giúp lập trình viên xây dựng và phát hành tính năng nhanh hơn nhờ bỏ được gánh nặng quản lý hạ tầng và đơn giản hóa deployment.

Bên cạnh các ưu điểm này, FaaS có những thách thức chúng ta phải lưu ý trước khi chọn nó cho một chức năng nào đó.

#### Thách thức của FaaS

Có một số thách thức khi dùng FaaS; hãy điểm những cái chính:

- **Cold start**: Khi một function không được gọi trong một thời gian, lần chạy đầu có thể mất nhiều thời gian hơn vì cloud provider cần khởi tạo môi trường. Latency này có thể ảnh hưởng hiệu năng, đặc biệt với ứng dụng nhạy về thời gian. Có các chiến lược giảm cold start, như giữ function ở trạng thái warm hoặc dùng provisioned concurrency có trên một số nền tảng như **AWS Lambda**, nhưng chúng có thể làm tăng độ phức tạp và chi phí.
- **Vendor lock-in**: Mỗi cloud provider hiện thực FaaS khác nhau, khiến việc di chuyển function giữa các nền tảng hoặc duy trì deployment multi-cloud trở nên khó khăn.

Chúng ta có thể dựa vào framework Spring Cloud Function để đối phó với vendor lock-in. Hãy tìm hiểu Spring Cloud Function là gì và nó hỗ trợ chúng ta ra sao.

## Khám phá Spring Cloud Function

Spring Cloud Function là một dự án trong hệ sinh thái Spring, cung cấp framework để xây dựng và deploy ứng dụng serverless bằng Java. Chúng ta có thể tạo các function dễ dàng deploy trên nhiều nền tảng serverless như AWS Lambda, Azure Functions, Google Cloud Functions, hoặc thậm chí chạy cục bộ hay trong môi trường server truyền thống.

Mục tiêu chính của Spring Cloud Function là thúc đẩy tái sử dụng code, cho phép portability và đơn giản hóa việc deploy business logic trên các môi trường khác nhau. Hãy xem các tính năng chính:

- **Functional programming**: Spring Cloud Function hỗ trợ mô hình functional programming bằng cách cho phép định nghĩa business logic qua các interface `Function`, `Supplier` và `Consumer` của Java.
- **Không phụ thuộc nền tảng serverless**: Bạn có thể tạo function một lần rồi deploy lên các nền tảng serverless khác nhau mà không phải viết lại hoặc sửa nhiều code.
- **Tự động chuyển đổi kiểu**: Spring Cloud Function hỗ trợ sẵn việc tự động chuyển đổi giữa nhiều định dạng dữ liệu như JSON, XML và đối tượng Java, đơn giản hóa việc xử lý dữ liệu input và output trong function.
- **Hỗ trợ event-driven architecture**: Framework hỗ trợ lập trình hướng event, cho phép function được kích hoạt bởi các event như HTTP request, message hoặc thay đổi trong database. Điều này đặc biệt hữu ích để xây dựng ứng dụng reactive và phản hồi nhanh.
- **Compose function tùy chỉnh**: Spring Cloud Function cho phép compose bằng cách kết hợp nhiều function, tạo ra các processing pipeline phức tạp với lượng boilerplate code tối thiểu.

Spring Cloud Function là framework vững chắc để xây dựng ứng dụng serverless, cho phép lập trình viên tạo các function portable, tái sử dụng được và dễ deploy. Nó che đi độ phức tạp của các nền tảng serverless khác nhau, để chúng ta tập trung viết business logic chạy được ở bất cứ đâu, từ môi trường serverless trên cloud đến ứng dụng server truyền thống. Nhờ tích hợp sâu với hệ sinh thái Spring, Spring Cloud Function mang lại trải nghiệm phát triển liền mạch để xây dựng ứng dụng hiện đại hướng event. Giờ đã hiểu serverless architecture và Spring Cloud Function, hãy chuyển sang hiện thực ứng dụng.

## Hiện thực cảnh báo với Spring Cloud Function

Tiếp tục với ứng dụng đấu giá trực tuyến, các stakeholder yêu cầu rằng những người phụ trách sinh báo cáo và phân tích dữ liệu phải được cảnh báo khi ứng dụng batch ghi xong dữ liệu vào database báo cáo.

Công ty hư cấu *WX-Auction* dùng Slack, một công cụ cộng tác và giao tiếp. Một software engineer đề xuất một ứng dụng FaaS gửi cảnh báo tới một kênh (nhóm) Slack để thông báo khi quy trình batch hoàn tất.

FaaS là cách tiếp cận phù hợp vì quy trình batch chạy mỗi ngày một lần, và xây một ứng dụng cảnh báo chạy liên tục là không cần thiết, lãng phí tài nguyên và tiền bạc.

Trong bài thực hành này, chúng ta sẽ hiện thực ứng dụng, chạy cục bộ, rồi sửa đổi để deploy lên cloud provider AWS.

Hãy bắt đầu bằng cách tạo ứng dụng với Spring Initializr. *Hình 9.7* là ảnh chụp các thư viện cần cho dự án.

![Hình 9.7. Các dependency của ứng dụng](images/09-pipe-and-filter-and-serverless-architecture/fig-07.jpg)

*Hình 9.7. Các dependency của ứng dụng*

Chúng ta chỉ cần thêm dependency Spring Cloud Function và Spring Web MVC vào dự án, đặt tên là `alert-faas`.

> **Cảnh báo**
>
> *Việc hướng dẫn từng bước cách tạo tài khoản, kênh hoặc app trên Slack nằm ngoài phạm vi cuốn sách. Bạn có thể truy cập Slack để tạo tài khoản tại* **https://slack.com/get-started#/createnew***, tạo kênh tại* **https://slack.com/help/articles/201402297-Create-a-channel***, và tạo app cùng lấy webhook để đăng message tại* **https://api.slack.com/messaging/webhooks**[*.*](https://api.slack.com/messaging/webhooks)
>
> *Nếu không muốn thiết lập Slack, hãy dùng phiên bản ứng dụng chỉ in message ra console, phiên bản này cũng có sẵn.*

Đoạn code sau trình bày một ứng dụng FaaS qua configuration class `SlackAlertFunction`:

```java
@Configuration
public class SlackAlertFunction {
  @Bean
  public Consumer<Message> alertSlackChannelConsumer() {
    return message -> {
      try {
        restClient.post()
          .uri(slackWebhookUrl)
          .header("Content-Type", "application/json")
          .body(message)
          .retrieve();
        System.out.println("Message sent!");
      } catch (Exception e) {
        System.out.println("Error: " + e.getMessage());
      }
    };
  }
}
```

Ứng dụng FaaS là một configuration class tên `SlackAlertFunction`. Function là method `alertSlackChannelConsumer`. Nó dùng interface `Consumer`, một functional interface nhận một input và không trả về giá trị. Nó nhận một message và dùng `restClient.post()` để gửi tới kênh Slack qua webhook được khai báo trong biến `slackWebhookUrl`.

Nếu muốn gọi mà không cung cấp input nào, chỉ nhận xác nhận rằng cảnh báo đã được gửi, ta có thể dùng functional interface `Supplier`. Interface này chỉ tạo ra output, và đoạn code sau minh họa cách dùng:

```java
@Bean
public Supplier<String> alertSlackChannelSupplier() {
  return () -> {
    try {
      String messageContent = "The ETL process is completed! (Supplier Function)";
      String payload = String.format("{\"text\":\"%s\"}",
          messageContent);
      restClient.post()
        .uri(slackWebhookUrl)
        …
```

Function mới, `alertSlackChannelSupplier`, nằm trong class `SlackAlertFunction`. Thay đổi là thay interface `Consumer` bằng interface `Supplier`. Vì không còn input, chúng ta tạo một message hardcode, `messageContent`, và đưa vào `payload`. Sau khi function thực thi, một message kiểu `String` được trả về.

Còn nếu muốn truyền input và nhận output khi gọi function thì sao? Khi đó, ta có thể dùng interface `Function`; nó nhận một đối số và tạo ra một kết quả.

Đoạn code sau trình bày phần sửa đổi để dùng interface `Function`:

```java
@Bean
public Function<Message, String>
    alertSlackChannelFunction() {
  return message -> {
    try {
      restClient.post()
        .uri(slackWebhookUrl)
        …
```

Khi dùng `Function<Message, String>`, ta có thể truyền input (ở đây là đối tượng `Message`) và nhận output (ở đây là đối tượng `String`).

Chúng ta đã hiện thực cả ba function trong configuration class. Thế là xong! Giờ hãy chạy ứng dụng cục bộ và kiểm thử.

### Kiểm thử ứng dụng

Để bắt đầu kiểm thử, hãy import Postman collection có trong thư mục `ch09/postman`. Nó chứa ba request: consumer, supplier và function.

Hãy gọi `alertSlackChannelFunction`. Interface `Function` cần một input và cho ra một output.

*Hình 9.8* là ảnh chụp kết quả khi gọi `alertSlackChannelFunction`.

![Hình 9.8. Kết quả khi gọi alertSlackChannelFunction](images/09-pipe-and-filter-and-serverless-architecture/fig-08.jpg)

*Hình 9.8. Kết quả khi gọi alertSlackChannelFunction*

Chúng ta đã gửi nội dung JSON trong request body (input) và nhận text thô của response (output). Còn kết quả bên ngoài Postman thì sao? Message sẽ được gửi tới kênh đã chỉ định nếu bạn đã cấu hình Slack.

Trong ảnh chụp ở *Hình 9.9*, ta thấy các message trong kênh `#wxauction-team`.

![Hình 9.9. Kênh Slack với các message do ứng dụng gửi](images/09-pipe-and-filter-and-serverless-architecture/fig-09.jpg)

*Hình 9.9. Kênh Slack với các message do ứng dụng gửi*

Chúng ta đã dùng HTTP request để gọi các function, nhưng cũng có thể dùng event; ta có thể kết nối một broker để kích hoạt function qua event, tương tự những gì đã làm trong mục *Implementing the consumer* của ***Chương 8***. Giờ hãy tiến hành deploy ứng dụng lên AWS.

### Deploy ứng dụng lên AWS

Chúng ta cần thay đổi một số thứ trước khi deploy ứng dụng lên AWS. Như đoạn cấu hình sau, phải thêm các dependency mới vào file `pom.xml` để ứng dụng chạy được trên AWS:

```xml
<dependency>
  <groupId>com.amazonaws</groupId>
  <artifactId>aws-lambda-java-core</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.cloud</groupId>
  <artifactId>spring-cloud-function-adapter-aws</artifactId>
</dependency>
<dependency>
  <groupId>com.amazonaws</groupId>
  <artifactId>aws-lambda-java-events</artifactId>
</dependency>
```

Dependency `aws-lambda-java-core` cung cấp các class nền tảng để hiện thực Lambda function bằng Java. Dependency `spring-cloud-function-adapter-aws` bắc cầu giữa Spring Cloud Function và AWS Lambda, giúp chạy các function dựa trên Spring trên AWS Lambda dễ hơn. Dependency `aws-lambda-java-events` cung cấp các class dùng ngay cho nhiều loại AWS event, đơn giản hóa việc làm việc với các AWS service trong Lambda.

Chúng ta cũng cần sửa file `pom.xml` ở phần `<build><plugins>`, thêm plugin `maven-shade-plugin` và dependency `spring-boot-thin-layout` để tạo package có thể deploy lên AWS Lambda:

```xml
<build>
<plugins>
  <plugin>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-maven-plugin</artifactId>
    <dependencies>
      <dependency>
        <groupId>org.springframework.boot.experimental</groupId>
        <artifactId>spring-boot-thin-layout</artifactId>
        <version>1.0.31.RELEASE</version>
      </dependency>
    </dependencies>
  </plugin>
  <plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-shade-plugin</artifactId>
    …
```

Cuối cùng, cần thêm cấu hình sau vào file `application.properties`:

```properties
spring.cloud.function.definition=alertSlackChannelFunction
```

Property `spring.cloud.function.definition` bảo đảm khi Lambda function được gọi, nó sẽ gọi `alertSlackChannelFunction`. Đây là thiết lập thiết yếu cho deployment trên AWS khi ứng dụng chứa nhiều function. Tuy nhiên, ngay cả khi chỉ có một function, khai báo tường minh property này vẫn được coi là good practice. Giờ hãy tạo JAR của ứng dụng bằng Maven hoặc IDE bạn thích.

#### Thực hiện deployment ứng dụng lên AWS

Giả định bạn đã có tài khoản AWS hoặc đã tạo một tài khoản để deploy ứng dụng. Hãy bắt đầu quy trình deployment:

1. Đăng nhập AWS console, tìm `Lambda` rồi nhấn *Enter*. Sau đó bấm vào kết quả **Lambda**.
2. Trên màn hình mới tải, bấm nút **Create Function**.
3. Thiết lập cấu hình như *Hình 9.10*, rồi bấm nút **Create Function**:
  1. Chọn tùy chọn **Author from scratch**
  2. Ở **Function name**, nhập `alertSlackChannelFunction`
  3. Ở **Runtime**, chọn **Java 21**

![Hình 9.10. Màn hình Create Function](images/09-pipe-and-filter-and-serverless-architecture/fig-10.jpg)

*Hình 9.10. Màn hình Create Function*

4. Vào tab **Code** ở màn hình tiếp theo và bấm nút **Upload from**. Sau đó upload file jar của ứng dụng tên `alerting-faas-0.0.1-SNAPSHOT-aws.jar`.

![Hình 9.11. Upload ứng dụng](images/09-pipe-and-filter-and-serverless-architecture/fig-11.jpg)

*Hình 9.11. Upload ứng dụng*

5. Sau khi upload, vẫn trong tab **Code**, cuộn xuống phần **Runtime settings**, như *Hình 9.12*, và bấm nút **Edit**.

![Hình 9.12. Phần Runtime settings](images/09-pipe-and-filter-and-serverless-architecture/fig-12.jpg)

*Hình 9.12. Phần Runtime settings*

Trên màn hình mới hiện ra, thay nội dung ô **Handler** bằng `org.springframework.cloud.function.adapter.aws.FunctionInvoker::handleRequest`, như *Hình 9.13*, rồi bấm nút **Save**. Thiết lập này cần thiết để tích hợp liền mạch Spring Cloud Function với AWS Lambda, che đi các chi tiết đặc thù của AWS Lambda, đơn giản hóa cấu hình và bảo đảm đúng Spring function được gọi theo cấu hình ứng dụng của bạn.

![Hình 9.13. Màn hình cấu hình Runtime settings](images/09-pipe-and-filter-and-serverless-architecture/fig-13.jpg)

*Hình 9.13. Màn hình cấu hình Runtime settings*

6. Thiết lập đã xong. Giờ là lúc kiểm thử. Bấm tab **Test**, nhập JSON như ảnh chụp ở *Hình 9.14*, rồi bấm nút **Test**.

![Hình 9.14. Màn hình Test](images/09-pipe-and-filter-and-serverless-architecture/fig-14.jpg)

*Hình 9.14. Màn hình Test*

7. Kết quả sẽ hiện ra sau khi function thực thi, như minh họa ở *Hình 9.15*.

![Hình 9.15. Log của lần thực thi function](images/09-pipe-and-filter-and-serverless-architecture/fig-15.jpg)

*Hình 9.15. Log của lần thực thi function*

8. Nếu đã thiết lập webhook của Slack, bạn cũng có thể thấy message trên kênh, như ảnh chụp ở *Hình 9.16*.

![Hình 9.16. Message được gửi tới kênh Slack](images/09-pipe-and-filter-and-serverless-architecture/fig-16.jpg)

*Hình 9.16. Message được gửi tới kênh Slack*

Chúng ta đã khai thác sức mạnh của FaaS với Spring Cloud Function để hỗ trợ lập trình viên deploy và thực thi từng function riêng lẻ trên cloud mà không phải quản lý hạ tầng bên dưới. Sự kết hợp này mang lại tính linh hoạt vượt trội, hiệu quả chi phí và auto-scaling, tinh gọn việc phát triển và cho phép tích hợp liền mạch trên nhiều môi trường cloud để xây dựng ứng dụng hiện đại, mở rộng được.

## Tóm tắt

Chương này đã giới thiệu pipe and filter architecture và framework Spring Batch, nêu bật ưu điểm, thách thức và các ứng dụng điển hình dùng pipe and filter architecture. Chương cũng hướng dẫn bạn phát triển một ứng dụng dựa trên Spring Batch cho kịch bản đấu giá trực tuyến, nhấn mạnh việc trích dữ liệu từ file CSV, xử lý và lưu vào database.

Cuối cùng, chương khám phá serverless architecture (cụ thể là FaaS) bằng Spring Cloud Function. Chúng ta đã tìm hiểu lợi ích của FaaS, như hiệu quả chi phí, auto-scaling và giảm độ phức tạp, đồng thời xử lý các thách thức như cold start và vendor lock-in. Ngoài ra, chúng ta đã bàn cách Spring Cloud Function cho phép tạo các function tái sử dụng được, không phụ thuộc nền tảng, deploy được trên nhiều cloud provider như AWS Lambda. Sau cùng, chúng ta đã minh họa việc xây một cảnh báo Slack bằng FaaS và cách chạy, deploy function ở máy cục bộ và trên AWS.

Chương này đã trang bị cho bạn kiến thức toàn diện về pipe and filter và serverless architecture cùng cách dùng chúng với Spring Batch và framework Spring Cloud trong các tình huống thực tế để xây dựng ứng dụng vững chắc.

Trong ***Chương 10***, *Security*, chúng ta sẽ khám phá các khía cạnh bảo mật thiết yếu của software architecture. Phần này sẽ xem xét kỹ OAuth2 và OpenID cho authentication và authorization liền mạch, giúp tăng khả năng bảo mật và xây dựng các hệ thống phần mềm có resilience. Ngoài ra, chúng ta sẽ hiện thực một ứng dụng dùng những gì đã học về bảo mật.

## Câu hỏi

1. Pipe and filter architecture hoạt động ra sao, và các component cốt lõi của nó là gì?
2. Spring Batch khớp với pipe and filter architecture như thế nào?
3. Spring Batch có những ưu điểm nào trong batch processing?
4. FaaS là gì, và nó hoạt động ra sao?
5. Lợi ích và thách thức của việc dùng FaaS là gì?
6. Spring Cloud Function hỗ trợ những mô hình functional programming nào?
