# Chương 10. Cách monitor hệ thống của bạn

Ở Chương 9, bạn đã học cách lưu, query, replicate và backup dữ liệu. Chương đó chủ yếu tập trung vào dữ liệu về khách hàng, như hồ sơ người dùng, giao dịch mua và ảnh. Chương này chủ yếu tập trung vào dữ liệu cho bạn khả năng nhìn thấu công việc kinh doanh, hay thường được gọi là *monitoring*.

Trong Lời nói đầu, bạn đã nghe về những khó khăn software delivery của LinkedIn. Chúng tôi cũng vật lộn với monitoring. Chúng tôi có thu thập metric và log, nhưng công cụ để hiểu dữ liệu đó thì không dùng nổi, nên chúng tôi thường bay mù, và bug cùng outage có thể trôi qua không ai hay. Năm 2010, [một thực tập sinh đã tạo ra inGraphs](https://oreil.ly/pHZHF), một UI để trực quan hóa metric của chúng tôi. Nó tác động sâu sắc đến công ty, vì đột nhiên chúng tôi có thể phát hiện vấn đề sớm hơn và hiểu người dùng đang làm gì. Chúng tôi đại tu monitoring mạnh hơn nữa trong khuôn khổ Project Inversion, và chẳng bao lâu inGraphs đã xuất hiện trên màn hình khắp văn phòng. Như David Henke, phó chủ tịch cấp cao phụ trách engineering và operations của LinkedIn, thường nói: không đo được thì không sửa được.

Vậy bạn nên đo gì? Bốn mục sau là các công cụ và kỹ thuật monitoring phổ biến nhất:

- Log
- Metric
- Event
- Alert

Chương này đi sâu vào từng chủ đề, và khi đi qua chúng, bạn sẽ thử các ví dụ, gồm dùng structured logging trong Node.js, tạo dashboard metric EC2 trong Amazon CloudWatch, và cấu hình Route 53 health check kèm alert để báo cho bạn khi service sập. Hãy bắt đầu với log.

## Log

```javascript
// How real programmers debug
console.log("*************************** here")
```

Gần như mọi phần mềm đều ghi *log*, là bản ghi về những gì đang xảy ra trong phần mềm đó (ví dụ sự kiện đáng chú ý, lỗi, thông tin debug, v.v.). Công cụ CLI tương tác thường ghi log message ra terminal (ra các stream `stdout` và `stderr`); các loại phần mềm khác thường ghi log message vào file. Các log message này hữu ích cho nhiều mục đích:

- **Debug vấn đề**: Khi có gì đó trục trặc, log thường là thứ đầu tiên bạn xem để hiểu chuyện gì đang diễn ra. Nếu làm logging tốt, bạn sẽ tìm được các sự kiện dẫn tới lỗi, và đôi khi có cả error message và thậm chí *stack trace* (chuỗi các lời gọi hàm lồng nhau dẫn tới lỗi) chỉ đúng dòng code gây vấn đề.
- **Phân tích phần mềm**: Phân tích file log có thể cho bạn hiểu biết về hành vi người dùng, điểm nghẽn hiệu năng và các khía cạnh khác của hệ thống.
- **Audit phần mềm**: Log cung cấp *audit trail* về các sự kiện trong hệ thống, có thể hữu ích cho compliance và bảo mật (ví dụ để điều tra một sự cố bảo mật).

> **Điểm cốt lõi 1**
>
> Thêm logging xuyên suốt code để bạn nhìn thấy được những gì đang xảy ra trong hệ thống.

Thay vì `console.log` (hay tương đương trong ngôn ngữ lập trình của bạn), bạn nên dùng một thư viện logging chuyên dụng, như Log4j hay winston ([danh sách đầy đủ](https://oreil.ly/2x3ZA)), để có các lợi ích sau:

- Log level
- Log formatting
- Structured logging
- File log và rotation
- Log aggregation

Hãy xem từng thứ.

### Log level

Phần lớn thư viện logging hỗ trợ nhiều *log level*, cho phép bạn chỉ định mức độ nghiêm trọng của mỗi log message. Bảng 10-1 liệt kê các log level điển hình bạn thấy trong hầu hết thư viện (đôi khi tên hơi khác), xếp từ ít đến nhiều nghiêm trọng.

**Bảng 10-1. Các log level điển hình trong hầu hết thư viện logging**

| **Level** | **Mục đích** | **Ví dụ** |
|---|---|---|
| Trace | Nhìn chi tiết, tỉ mỉ đường thực thi từng bước của code | Log điểm vào của mọi hàm để thấy trọn đường thực thi code. |
| Debug | Thông tin chẩn đoán có thể hữu ích khi debug và troubleshoot | Log nội dung một data structure để hiểu một bug. |
| Info | Thông tin quan trọng bạn muốn ghi lại cho mọi người dùng và request | Log mỗi lần người dùng hoàn tất mua hàng thành công. |
| Warn | Vấn đề bất ngờ *không* làm phần mềm hỏng | Log warning khi database thiếu một ít dữ liệu nhưng bạn có fallback dùng được. |
| Error | Lỗi làm một phần phần mềm hỏng | Log error khi database thiếu dữ liệu khiến một tính năng bị hỏng. |
| Fatal | Lỗi làm phần mềm hỏng hoàn toàn và phải xử lý ngay | Log fatal error khi database sập hẳn và bạn không phục vụ được request nào. |

Ví dụ 10-1 cho thấy cách dùng thư viện winston để logging trong JavaScript.

**Ví dụ 10-1. Logging bằng thư viện winston (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const logger = winston.createLogger({  ❶
  level: 'info',  ❷
  format: winston.format.simple(),  ❸
  transports: [new winston.transports.Console()]  ❹
});

logger.info('Hello, World!');  ❺
```

Code này làm những việc sau:

❶ Tạo một instance mới của thư viện logging.

❷ Đặt log level là `info`.

❸ Dùng formatter `simple` của winston. Bạn sẽ tìm hiểu thêm về log formatting sau.

❹ Xuất log ra terminal.

❺ Dùng instance của thư viện logging để log `Hello, World!` ở level `info`.

Nếu chạy code này, bạn sẽ thấy:

```text
info: Hello, World!
```

Trông có vẻ không cải thiện nhiều so với `console.log`, nhưng dùng log level có vài lợi thế. Thứ nhất, mọi thư viện logging đều cho bạn chỉ định log level tối thiểu, và chúng sẽ tự bỏ mọi message có mức nghiêm trọng thấp hơn. Ví dụ, xét các câu lệnh log trong Ví dụ 10-2.

**Ví dụ 10-2. Dùng nhiều log level (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
logger.debug('A message at debug level');
logger.info('A message at info level');
logger.error('A message at error level');
```

Khi chạy code này, bạn sẽ thấy output sau:

```text
info: A message at info level
error: A message at error level
```

Để ý là message debug bị mất. Vì logger trong Ví dụ 10-1 đặt log level là `info`, chỉ các message từ `info` trở lên được ghi lại. Log level cho phép bạn thêm thật nhiều trace và debug logging khắp code mà không làm log quá ồn khi dùng trên production, đồng thời vẫn có thể dùng log level thấp hơn ở dev hay thậm chí ở prod (tạm thời) khi troubleshoot.

Log level cũng giúp quét log dễ hơn, cả bằng mắt lẫn bằng công cụ như `grep`. Ví dụ, nếu có một file log dài hàng nghìn dòng, bạn có thể dùng `grep` để lọc chỉ lấy các error message, như Ví dụ 10-3.

**Ví dụ 10-3. Dùng** `grep` **để lọc lỗi trong file log**

```bash
$ grep '^error:' log.txt
error: Example error message.
error: Another example of an error message.
```

Log level chỉ là một trong các lợi ích khi dùng thư viện logging. Một lợi ích lớn khác là khả năng chuẩn hóa định dạng của mọi log message, giúp đọc và quét log còn dễ hơn, như bàn sau đây.

### Log formatting

Gần như mọi thư viện logging đều cho bạn định nghĩa định dạng dùng cho log message. Ví dụ 10-4 cho thấy cách áp định dạng cơ bản cho một winston logger.

**Ví dụ 10-4. Log formatting (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const logger = winston.createLogger({
  level: 'info',
  defaultMeta: req,                                                       // ❶
  format: winston.format.combine(
    winston.format.timestamp(),                                           // ❷
    // ❸
    winston.format.printf(({timestamp, ip, method, path, level, message}) =>
      `${timestamp} ${ip} ${method} ${path} [${level}]: ${message}`
    ),
  ),
  transports: [new winston.transports.Console()]
});

logger.info('A message at info level');
logger.warn('A message at warn level');
logger.error('A message at error level');
```

Code này áp định dạng sau cho mỗi log message:

❶ Cung cấp đối tượng request (ví dụ từ Express) cho log formatter.

❷ Cung cấp timestamp cho log formatter.

❸ Định dạng mỗi log message để hiển thị timestamp, dữ liệu từ đối tượng request (IP người dùng, HTTP method, HTTP path), log level, rồi đến message.

Khi chạy code này, bạn thấy như sau:

```text
2024-10-05T20:17:49.332Z 1.2.3.4 GET /foo [info]: A message at info level
2024-10-05T20:17:49.332Z 1.2.3.4 GET /foo [warn]: A message at warn level
2024-10-05T20:17:49.332Z 1.2.3.4 GET /foo [error]: A message at error level
```

Dùng log formatting đảm bảo mọi message theo cùng một mẫu chuẩn hóa, giúp đọc và parse log dễ hơn. Nó cũng cho phép bạn kèm thông tin ngữ cảnh hữu ích (*metadata*) để hiểu chuyện gì đang diễn ra khi mỗi message được log. Giờ, mỗi log message kể một câu chuyện nhỏ khép kín: vào thời điểm này, một người dùng nào đó gửi HTTP request tới một path cụ thể, và đây là một message về việc đó, ở một mức nghiêm trọng cụ thể. Những câu chuyện này còn hữu ích hơn nếu bạn dùng nhiều logger có tên và cập nhật log format để hiển thị tên của từng logger. Ví dụ 10-5 cho thấy cách tạo nhiều winston logger.

**Ví dụ 10-5. Tạo nhiều logger có tên (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const createLogger = (name, level) => {  ❶
  return winston.createLogger({
    level: level,
    defaultMeta: req,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.label({label: name}),  ❷
      winston.format.printf(
        ({timestamp, label, ip, method, path, level, message}) =>  ❸
        `${timestamp} [${label}] ${ip} ${method} ${path} [${level}]: ${message}`
      ),
    ),
    transports: [new winston.transports.Console()]
  });
};

const loggerA = createLogger('A', 'info');  ❹
const loggerB = createLogger('B', 'warn');  ❺

loggerA.info('A message at info level');
loggerB.info('A message at info level');
loggerA.warn('A message at warn level');
loggerB.warn('A message at warn level');
```

Code này làm những việc sau:

❶ `createLogger` tạo một logger với `name` và `level` đã cho.

❷ Trong winston, quy ước đặt tên cho logger là đặt nó làm label.

❸ Cập nhật log format để kèm label (tên logger) trong ngoặc vuông.

❹ Tạo logger cho module A, đặt ở level `info`.

❺ Tạo logger cho module B, đặt ở level `warn`.

Output của code như sau:

```text
2024-10-05T20:19:43.040Z [A] 1.2.3.4 GET /foo [info]: A message at info level
2024-10-05T20:19:43.040Z [A] 1.2.3.4 GET /foo [warn]: A message at warn level
2024-10-05T20:19:43.040Z [B] 1.2.3.4 GET /foo [warn]: A message at warn level
```

Dùng nhiều logger cho phép bạn thấy phần nào trong code đang ghi log. Nó cũng cho phép cấu hình thiết lập logging khác nhau (chẳng hạn log level khác nhau) cho các phần code khác nhau, để nếu thấy hành vi lạ ở một subsystem, bạn có thể tăng logging chỉ cho phần code đó, hoặc nếu một subsystem khác xả log quá nhiều, bạn có thể giảm log level chỉ cho subsystem ấy. Bạn cũng có thể chọn kèm metadata khác nhau vào log cho từng subsystem, khiến các câu chuyện khép kín liên quan hơn đến lĩnh vực riêng của chúng.

Có một xu hướng bạn có thể đã nhận thấy: log càng hữu ích khi bạn thêm càng nhiều metadata (ví dụ địa chỉ IP, tên module và timestamp). Điều này dẫn tới structured logging, được mô tả ngay sau đây.

### Structured logging

Suốt nhiều năm, log chuỗi text và định nghĩa các định dạng cầu kỳ là tiêu chuẩn vàng, và mỗi phần mềm, mỗi thư viện, mỗi ngôn ngữ, mỗi developer lại định dạng log hơi khác nhau. Điều này khiến việc xây công cụ tự động parse, tìm kiếm và lọc log trở nên khó.

Những năm gần đây, có một làn sóng thúc đẩy chuyển sang *structured logging*, xuất log ở một định dạng dữ liệu được định nghĩa rõ như JSON thay vì chuỗi tùy ý. Nhờ vậy việc xây công cụ parse và diễn giải log dễ hơn. Ví dụ 10-6 cho thấy cách cấu hình winston xuất log dạng JSON.

**Ví dụ 10-6. Structured logging với JSON (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const createLogger = (name, level) => {
  return winston.createLogger({
    level: level,
    defaultMeta: req,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.label({label: name}),
      winston.format.json()  ❶
    ),
    transports: [new winston.transports.Console()]
  });
};
const loggerA = createLogger('A', 'info');

loggerA.info('A message at info level');
```

Code này chỉ thay đổi một điểm so với ví dụ trước:

❶ Chuyển từ định dạng tự viết dựa trên `printf` sang định dạng JSON.

Đây là output của code này (lưu ý, output đã được định dạng lại cho vừa trang sách; bình thường nó nằm trên một dòng):

```json
{
  "ip":"1.2.3.4",
  "label":"A",
  "level":"info",
  "message":"A message at info level",
  "method":"GET",
  "path":"/foo",
  "timestamp":"2024-10-05T20:21:49.231Z"
}
```

Ưu điểm của structured logging là nó vừa con người đọc được — thậm chí còn dễ đọc hơn, vì mỗi trường có nhãn rõ ràng — vừa máy đọc được, nên dễ parse, tìm kiếm, lọc và phân tích hơn. Ngoài ra, theo thời gian, structured logging thay đổi cách bạn dùng thư viện log, từ log chuỗi (ví dụ `logger.info("text")`) sang log các cặp key-value, như Ví dụ 10-7.

**Ví dụ 10-7. Log các cặp key-value (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
loggerA.info({
  request_id: req.id,
  user_id: user.id,
  action: "complete-purchase",
  product_id: product.id,
  product_price: product.price,
  message: `User bought ${product.name}`
});
```

Code này cho output sau (một lần nữa, được định dạng lại thành nhiều dòng cho vừa trang sách):

```json
{
  "action":"complete-purchase",
  "id":"53ebcb5a-038d-4e6a-a171-7132000c68fd",
  "ip":"1.2.3.4",
  "label":"A",
  "level":"info",
  "message":"User bought Fundamentals of DevOps and Software Delivery",
  "method":"GET",
  "path":"/foo",
  "product_id":1098174593,
  "product_price":"$54.99",
  "request_id":"53ebcb5a-038d-4e6a-a171-7132000c68fd",
  "timestamp":"2024-10-05T20:21:49.231Z",
  "user_id":53345644345655
}
```

Thay vì nghĩ về những chuỗi tùy ý kèm chút thông tin liên quan, bạn bắt đầu nghĩ về logging như cách ghi lại càng nhiều ngữ cảnh càng tốt, dưới dạng cặp key-value, về những gì đang diễn ra. Như bạn sẽ thấy ở mục “Event”, những ý tưởng này gắn chặt với việc chuyển sang structured event, observability và tracing.

Cho đến giờ, mọi ví dụ trong chương đều log thẳng ra terminal, nhưng phần lớn phần mềm lưu log vào file, như bạn sẽ tìm hiểu tiếp theo.

### File log và rotation

Xem log trong một phiên terminal tương tác khi đang code thì tuyệt, nhưng khi bạn không có mặt (ví dụ khi code chạy trên production, trên server), bạn cần bắt output của log và lưu vào file. Nhờ vậy lịch sử log được giữ lại, bạn có thể quay lại bất cứ lúc nào để xem chuyện đã xảy ra. Ví dụ 10-8 cho thấy cách gửi output log vào file.

**Ví dụ 10-8. Logging ra file (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const createLogger = (name, level) => {
  return winston.createLogger({
    level: level,
    defaultMeta: req,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.label({label: name}),
      winston.format.json()
    ),
    transports: [
      new winston.transports.Console(),
      new winston.transports.File({  ❶
        filename: `module${name}.log`
      })
    ]
  });
};

const loggerA = createLogger('A', 'info');
const loggerB = createLogger('B', 'info');
```

Code này chỉ thay đổi một điểm:

❶ Log vào file tên `module-`, theo sau là `name` của logger đã cho.

Khi chạy code này và bắt đầu log message bằng `loggerA` và `loggerB`, bạn sẽ có hai file trên đĩa, *moduleA.log* và *moduleB.log*. File *moduleA.log* chỉ chứa log từ `loggerA`, còn *moduleB.log* chỉ chứa log từ `loggerB`. Giờ bạn có thể xem file của module mình quan tâm và dùng timestamp để quay về bất cứ thời điểm nào cần.

Theo thời gian, file log có thể trở nên khổng lồ. Để file không lớn đến mức khó duyệt, và để tránh hết dung lượng đĩa, thông thường bạn nên cấu hình *log rotation*: một quy trình tự động đổi tên, nén và có thể xóa file log sau khi chúng đạt một kích thước hay độ tuổi nhất định. Trên hầu hết hệ Linux, bạn có thể dùng `logrotate` để làm việc này. Ngoài ra, một số thư viện logging có sẵn tính năng log rotation, như Ví dụ 10-9.

**Ví dụ 10-9. Bật rotation cho file log (**[***ch10/javascript/logging-examples.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/javascript/logging-examples.js)**)**

```javascript
const createLogger = (name, level) => {
  return winston.createLogger({
    level: level,
    defaultMeta: req,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.label({label: name}),
      winston.format.json()
    ),
    transports: [
      new winston.transports.Console(),
      new winston.transports.File({
        filename: `module${name}.log`,
        maxsize: 10000000,  ❶
        maxFiles: 10,  ❷
        zippedArchive: true  ❸
      })
    ]
  });
};
```

Code này dùng thư viện winston để làm những việc sau:

❶ Rotate các file log vượt quá 10 MB. Dữ liệu log cũ hơn được chuyển sang file có gắn thêm số đếm ở hậu tố (ví dụ *moduleA1.log*, *moduleA2.log*).

❷ Khi vượt quá 10 file log, xóa file cũ nhất.

❸ Nén các file log cũ để chúng tốn ít dung lượng đĩa hơn. Nghĩa là các file log cũ thực ra sẽ có tên *moduleA1.log.gz*, *moduleA2.log.gz*, v.v.

Ngoài việc cấu hình log rotation để server không hết dung lượng đĩa, bạn nên cấu hình log aggregation, như bàn ở mục tiếp theo.

### Log aggregation

Nếu phần mềm của bạn nằm trên một server duy nhất, xem file log của nó không thành vấn đề. Nhưng khi chạy phần mềm trên hàng chục server, mà server nào cũng có thể chứa log message bạn cần, việc tìm đúng file log có thể là một thách thức lớn. Giải pháp là dùng công cụ *log aggregation*, gửi log từ mọi server về một đích tập trung duy nhất, nơi lưu dữ liệu log và cung cấp giao diện để phân tích (tìm kiếm và lọc) dữ liệu đó.

Một số cái tên lớn trong lĩnh vực lưu trữ và phân tích log gồm Elasticsearch (cùng Logstash), Loggly, Sumo Logic và Splunk ([danh sách đầy đủ](https://oreil.ly/hYtDF)). Phần lớn các công cụ này cung cấp công cụ *data collector* riêng mà bạn chạy trên server để chuyển log về data store trung tâm. Ngoài ra, có vài công cụ data collector không phụ thuộc data store ([danh sách đầy đủ](https://oreil.ly/z6WRb)) có thể chuyển log tới nhiều đích, gồm syslog, Fluentd và OpenTelemetry Collector (bạn sẽ tìm hiểu thêm về OpenTelemetry ở phần sau chương).

Ví dụ, các Lambda function bạn deploy ở các chương trước tự động aggregate log của chúng trong Amazon CloudWatch Logs. Log trong CloudWatch được tổ chức thành *log group*; với Lambda function tên `function-name` thì sẽ là log group tên `/aws/lambda/<function-name>`. Nếu bạn vào [CloudWatch Logs Console](https://oreil.ly/oQOy5), tìm tên một Lambda function, chẳng hạn `lambda-rds-app` ở Chương 9, rồi click log group của nó (`/aws/lambda/lambda-rds-app`), bạn sẽ thấy mọi *log stream* đại diện cho các instance khác nhau của Lambda function đó, như Hình 10-1.

![Hình 10-1. Các CloudWatch log stream của Lambda function lambda-rds-app](images/10-how-to-monitor-your-systems/fig-01.png)

*Hình 10-1. Các CloudWatch log stream của Lambda function `lambda-rds-app`*

Dù Lambda function này đã có nhiều instance chạy trên nhiều server, toàn bộ log được aggregate vào CloudWatch Logs, nên bạn xem và tìm được chúng ở một nơi. Click nút “Search all log streams” ở góc trên bên phải và thử tìm một từ như “knex” (vì `lambda-rds-app` dùng Knex.js để truy cập database), như Hình 10-2.

![Hình 10-2. Tìm query database của Knex.js trên mọi log stream](images/10-how-to-monitor-your-systems/fig-02.png)

*Hình 10-2. Tìm query database của Knex.js trên mọi log stream*

Nếu thấy một số kết quả có query database, chúc mừng, bạn đang thấy log aggregation hoạt động! Lưu ý rằng Lambda cũng tự kèm metadata vào mỗi log message, như timestamp và request ID.

> **Bắt tay vào làm**
>
> Sau đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Khác với Lambda function, EC2 instance không tự aggregate log. Cấu hình một EC2 instance aggregate log vào CloudWatch bằng cách cài [CloudWatch agent](https://oreil.ly/HMANr).
> - Thử nghiệm các công cụ logging khác, như Loggly hay Elasticsearch. Chúng so với nhau ra sao?

Log aggregation có vài lợi thế lớn:

- **Một khung nhìn duy nhất**: Bạn có thể tìm trong mọi log, trên mọi server, ở một nơi.
- **Công cụ phân tích mạnh**: Nếu xem file log trực tiếp trên server, bạn thường chỉ dùng được các công cụ như `grep` để tìm. Phần lớn công cụ log aggregation có công cụ phân tích mạnh hơn (ví dụ tìm kiếm, filter và so sánh theo lịch sử).
- **Lưu trữ hiệu quả**: Công cụ log aggregation thường lưu dữ liệu log hiệu quả hơn app server, cho phép bạn giữ log lâu hơn.

> **Điểm cốt lõi 2**
>
> Dùng log level, log formatting, nhiều logger, structured logging, rotation cho file log và log aggregation để logging hiệu quả hơn.

Log có mặt khắp nơi trong thế giới phần mềm, và thường là nơi đầu tiên bạn tìm đến để phát hiện và điều tra vấn đề. Tuy nhiên, để phát hiện và điều tra một số vấn đề, bạn cần đo đạc, phân tích và trực quan hóa. Đây là chỗ metric xuất hiện.

## Metric

*Metric* là các phép đo định lượng về những khía cạnh quan trọng của phần mềm. Thu thập, phân tích và trực quan hóa metric cho bạn hiểu biết giá trị về phần mềm, gồm khả năng làm những việc sau:

- **Phát hiện vấn đề**: Metric thường là cách bạn phát hiện vấn đề trong hệ thống. Ví dụ, latency đột ngột tăng vọt thường là dấu hiệu cảnh báo sớm của một vấn đề.
- **Hiểu hành vi người dùng**: Metric giúp bạn hiểu người dùng đang dùng sản phẩm thế nào, cái gì hiệu quả và cái gì không. Ví dụ, phần lớn website theo dõi metric page view và monthly active users (MAU) để nắm mức độ gắn kết của người dùng.
- **Cải thiện hiệu năng hệ thống**: Metric giúp bạn nhận ra điểm nghẽn trong phần mềm và cải thiện latency, throughput, mức dùng tài nguyên, v.v. Ví dụ, theo dõi metric garbage collector (GC) cho app Java có thể giúp bạn tinh chỉnh thiết lập GC để giảm thiểu stop-the-world pause.
- **Cải thiện hiệu suất team**: Metric cũng cho bạn hiểu biết về các điểm nghẽn trong quy trình phát triển phần mềm, giúp cải thiện hiệu suất của team. Ví dụ, nhiều công ty cố theo dõi và cải thiện các DORA metric (bạn đã thấy ở mục “Tác động của software delivery đẳng cấp thế giới”).

Metric là một nguồn *continuous feedback* (phản hồi liên tục) then chốt cho phép *continuous improvement* (cải tiến liên tục), hai nguyên lý trung tâm của phong trào DevOps và Agile.

> **Điểm cốt lõi 3**
>
> Dùng metric để phát hiện vấn đề, hiểu hành vi người dùng, cải thiện hiệu năng sản phẩm và hiệu suất team, và nói rộng hơn, làm cơ chế cho phản hồi và cải tiến liên tục.

Sau đây là các chủ đề trong phần còn lại của mục:

- Các loại metric
- Sử dụng metric
- Ví dụ: metric trong CloudWatch

Hãy bắt đầu bằng việc xem các loại metric.

### Các loại metric

Nói chung, bạn có thể phân metric vào các nhóm sau:

- Availability metric
- Business metric
- Application metric
- Server metric
- Team metric

Hãy đi sâu vào từng nhóm.

#### Availability metric

*Availability*, tức người dùng có truy cập và dùng được sản phẩm của bạn hay không, là metric cơ bản nhất mà mọi công ty nên đo. Đây phần lớn là câu hỏi có-hay-không: service của bạn dùng được với người dùng, hoặc không. Do đó, để theo dõi availability, bạn cần test đúng giao diện mà khách hàng dùng. Chẳng hạn, nếu sản phẩm là website, bạn cần một công cụ monitoring định kỳ gửi HTTP request tới các endpoint và kiểm tra response mong đợi. Bạn có thể tự dựng công cụ monitor availability, nhưng chính những vấn đề làm sập sản phẩm (ví dụ data center outage) cũng có thể làm hỏng công cụ đó. Lựa chọn tốt hơn có thể là dùng service bên thứ ba test service của bạn từ nhiều địa điểm trên thế giới. Một số cái tên lớn gồm Pingdom, Uptime Robot và Amazon Route 53 health check ([danh sách đầy đủ](https://oreil.ly/7daRg)).

Các sản phẩm này có thể thu thập availability metric trong thời gian dài, cho bạn thước đo độ reliability của service, thường được biểu diễn theo bậc độ lớn dựa trên *số con số 9*; ví dụ, reliability 99,9% là *three nines*, còn 99,999% là *five nines*. Nhiều tổ chức đặt mục tiêu sẽ cung cấp bao nhiêu con số 9, và một số công ty đưa *service-level agreement* (SLA) vào hợp đồng với khách hàng để cam kết một hay nhiều mục tiêu reliability, gọi là *service-level objective* (SLO). Ví dụ, một SLO có thể là reliability five nines, kèm phạt tiền nếu bạn không đạt SLO đó.

Lưu ý rằng availability 100% không phải mục tiêu thực tế, khả thi hay hữu ích cho bất kỳ SLO nào trong đời thực. Có ba lý do chính. Thứ nhất, mỗi con số 9 reliability thêm vào khó và đắt hơn theo cấp số mũ, như Bảng 10-2.

**Bảng 10-2. Thời gian downtime cho phép theo số con số 9 của reliability**

| **Downtime mỗi…** | **90%** | **99%** | **99,9%** | **99,99%** | **99,999%** | **99,9999%** | **99,99999%** |
|---|---|---|---|---|---|---|---|
| Ngày | 2,4 giờ | 14 phút | 1,4 phút | 8 giây | 0,8 giây | 0,08 giây | 0,008 giây |
| Tuần | 16 giờ | 1,6 giờ | 10 phút | 1 phút | 6 giây | 0,6 giây | 0,06 giây |
| Tháng | 73 giờ | 7 giờ | 44 phút | 4 phút | 26 giây | 2,6 giây | 0,26 giây |
| Năm | 36 ngày | 3,6 ngày | 8,7 giờ | 52 phút | 5 phút | 31 giây | 3 giây |

Khi đạt tới seven nines (99,99999%), bạn chỉ được phép downtime 3 giây *mỗi năm*. Thêm bất kỳ con số 9 nào nữa nghĩa là bạn chỉ sập vài microsecond mỗi năm, điều đặc biệt khó đạt. Để tham chiếu, [Amazon Compute SLA](https://oreil.ly/M4dap) và [Google Compute Engine SLA](https://oreil.ly/h43cu) nhắm four nines (99,99%), còn [Azure SLA](https://oreil.ly/4dMDH) nhắm three nines (99,9%), và ba cloud provider này nhiều khả năng đầu tư vào reliability service của họ nhiều hơn bạn có thể, nên nhắm quá four hay five nines là không thực tế với phần lớn use case.

Lý do thứ hai là vượt quá một số con số 9 nhất định, khách hàng không phân biệt được nữa. Ví dụ, nếu khách hàng dùng mạng di động có reliability two nines (99%), họ không thể phân biệt một service đạt three nines (99,9%) với four nines (99,99%), nên chi phí thêm là không đáng.

Lý do thứ ba khiến availability 100% không phải mục tiêu hợp lý là để đạt reliability cực cao, bạn phải ngừng mọi phát triển mới. Đó là vì thay đổi code và deployment là nguồn gây outage phổ biến nhất (xem lại Bảng 6-2), nên nếu muốn một service ổn định hoàn hảo, về cơ bản bạn phải ngừng thay đổi nó. Khách hàng và developer của bạn có thể muốn reliability cao, nhưng có lẽ không phải với giá là bạn không bao giờ ra tính năng mới nữa.

Trên thực tế, mục tiêu reliability của bạn cần cân bằng giữa lượng downtime khách hàng chịu được, việc phát triển tính năng mới khách hàng muốn, và khả năng mà doanh nghiệp cung cấp được với chi phí hợp lý.

#### Business metric

*Business metric* là thước đo về những gì người dùng đang làm với sản phẩm, như page view, ad impression, doanh số và lượt cài đặt. Nhiều công cụ theo dõi business metric, gồm Google Analytics, Kissmetrics, Mixpanel và PostHog ([danh sách đầy đủ](https://oreil.ly/Y6ZDs)).

Đối tượng điển hình của business metric gồm CEO, team sản phẩm và team marketing, những người dùng các metric này để ra quyết định kinh doanh. Phiên bản cơ bản nhất là ra mắt tính năng, sản phẩm mới rồi xem chúng tác động thế nào đến business metric.

Cách tinh vi hơn là làm *A/B testing* (còn gọi là *bucket testing*), chia ngẫu nhiên người dùng vào các bucket, mỗi bucket thấy một phiên bản sản phẩm khác nhau, rồi theo dõi phiên bản nào cải thiện business metric nhiều nhất (việc này thường làm bằng feature toggle, bạn gặp lần đầu ở Chương 5). Ví dụ, bạn có thể chia ngẫu nhiên người dùng thành hai bucket, bucket A bật tính năng mới và bucket B tắt, rồi so sánh các metric chính giữa hai bucket. Tính năng mới có tăng mức gắn kết không? Lượt tải? Lượt mua? Lượt giới thiệu?

Việc này y hệt một thí nghiệm khoa học, có nhóm đối chứng và nhóm thực nghiệm. Chừng nào (a) bạn phân người dùng vào bucket một cách ngẫu nhiên, (b) khác biệt duy nhất giữa các bucket là tính năng mới, và (c) bạn thu đủ dữ liệu để có [ý nghĩa thống kê](http://experimentcalculator.com/), thì bạn có thể khá tin rằng mọi khác biệt về metric giữa các bucket là do tính năng mới. Nói cách khác, bạn đang dùng dữ liệu để xác lập quan hệ nhân quả. Việc này đôi khi được gọi là *data-driven product development* (phát triển sản phẩm dựa trên dữ liệu), và nếu bạn có loại sản phẩm phù hợp (tức là có thể cho người dùng xem các phiên bản khác nhau, và có đủ traffic để tạo kết quả có ý nghĩa thống kê), nó có thể mang tính chuyển đổi.[1]

#### Application metric

Bên dưới business metric là *application metric*. Chúng đo phần mềm của bạn đang làm gì bên dưới để vận hành công việc kinh doanh, gồm server-side metric (như người dùng đang gọi URL nào, họ nhận response code gì, server mất bao lâu để phản hồi và xử lý bao nhiêu traffic) và client-side metric (như thời gian tải trang, lỗi JavaScript, vị trí người dùng, loại trình duyệt và độ phân giải màn hình). Bạn cũng có thể tính metric từ log ứng dụng (ví dụ đếm số lần một error message xuất hiện trong log, vì đó có thể là tín hiệu sớm của vấn đề).

Để thu thập server-side metric, thông thường bạn dùng công cụ *application performance monitoring* (APM) như Datadog, New Relic và AppDynamics ([danh sách đầy đủ](https://oreil.ly/CQp7p)). Để thu thập client-side metric, thông thường bạn dùng công cụ *real user monitoring* (RUM) như Datadog RUM, New Relic Browser Monitoring và AppDynamics Browser RUM ([danh sách đầy đủ](https://oreil.ly/GfPsC)).

Một điểm khởi đầu tốt với application metric là tập trung vào bốn metric đôi khi gọi là *four golden signals* (hay viết tắt là LETS):

- **Latency**: Thước đo thời gian ứng dụng mất để phục vụ một request. Latency tăng thường là chỉ báo sớm của vấn đề, chẳng hạn server quá tải. Latency cao cũng ảnh hưởng xấu tới người dùng. Service của bạn có thể vẫn “up” (availability metric trông ổn), nhưng nếu trang tải quá lâu, khách hàng có thể bỏ sản phẩm.
- **Errors**: Thước đo tỉ lệ phần trăm request thất bại, gồm cả thất bại người dùng thấy (ví dụ response 500) lẫn thất bại ẩn với người dùng (ví dụ kết nối database lúc đầu thất bại nhưng retry thì thành công).
- **Traffic**: Thước đo nhu cầu đặt lên phần mềm, thường đo bằng *requests per second* (rps), còn gọi là *queries per second* (QPS). Traffic tăng đột ngột có thể làm quá tải hệ thống và dẫn tới vấn đề; traffic giảm đột ngột có thể là chỉ báo sớm rằng có gì đó sai, chẳng hạn người dùng không truy cập được service vì DNS cấu hình sai.
- **Saturation**: Thước đo nhu cầu đặt lên phần cứng, thường đo bằng phần trăm mức sử dụng một tài nguyên (ví dụ tỉ lệ dùng CPU, bộ nhớ hay đĩa). Vượt quá một ngưỡng saturation nhất định, hiệu năng hệ thống thường suy giảm, dẫn tới latency tăng hoặc có thể outage. Ví dụ, nếu CPU usage luôn trên 90%, đó có thể là dấu hiệu CPU đang *thrashing*, dùng phần lớn chu kỳ để context switch giữa các thread thay vì làm việc có ích, khiến latency tăng mạnh. Nếu dung lượng đĩa dùng trên 90%, đó có thể là dấu hiệu bạn cần giải phóng dung lượng ngay, nếu không có thể bị outage khi hết đĩa.

#### Server metric

Bên dưới code ứng dụng, bạn xuống tới *server metric*, đo phần cứng nền tảng, gồm các metric như CPU usage, memory usage, hard drive usage và network traffic. Đây là lĩnh vực của các *công cụ infrastructure monitoring*. Nhiều công cụ APM ở mục trước (ví dụ Datadog, New Relic) cũng đo được server metric; nếu bạn deploy lên cloud, công cụ monitoring của cloud provider (ví dụ CloudWatch, Google Cloud Monitoring) có thể cung cấp nhiều server metric bạn cần. Một số công cụ cũng chuyên về infrastructure monitoring, đặc biệt cho deployment on-prem, gồm Nagios, Zabbix và Sensu ([danh sách đầy đủ](https://oreil.ly/rL-QX)).

#### Team metric

*Team metric* liên quan đến quy trình phát triển phần mềm, như thời gian build, pull request đang mở, bug chưa giải quyết và code coverage. Có nhiều nguồn team metric, gồm hệ thống version control (Chương 4), CI server (Chương 5), công cụ automated test và code coverage (Chương 4), hệ thống theo dõi issue (ví dụ Jira, Linear; [danh sách đầy đủ](https://oreil.ly/kV4tN)), công cụ chất lượng code (ví dụ Codacy, SonarQube; [danh sách đầy đủ](https://oreil.ly/iNluq)) và công cụ năng suất developer (ví dụ Pluralsight, Faros AI; [danh sách đầy đủ](https://oreil.ly/juq80)).

Nếu bạn chỉ đủ nguồn lực theo dõi một nhúm team metric, các DORA metric bạn thấy ở Bảng P-1 là điểm khởi đầu tốt: deployment frequency, lead time, change failure rate và recovery time. Nếu cải thiện được các metric này trong team, bạn có thể tăng tốc đáng kể quy trình phát triển phần mềm.

Giờ bạn đã thấy tất cả các loại metric, hãy bàn cách sử dụng chúng.

### Sử dụng metric

Để tận dụng mọi loại metric vừa thấy, có ba bước:

- Thu thập metric (instrumentation)
- Lưu metric
- Trực quan hóa và phân tích metric

Một số công cụ monitoring được thiết kế để làm cả ba bước, số khác chỉ tập trung vào một hoặc hai.

#### Thu thập metric (instrumentation)

Bước đầu tiên là *instrument* phần mềm để ghi lại và phơi ra các metric quan trọng. Tùy loại metric bạn muốn thu, có vài cách:

- **Availability metric**: Với phần lớn công cụ availability (ví dụ Pingdom, Route 53 health check), bạn cấu hình các endpoint muốn chúng kiểm tra, và chúng tự lo việc thu thập availability metric cho bạn, không cần instrumentation gì thêm.
- **Business metric**: Để thu business metric, bạn phải instrument code, nhất là phía client. Ví dụ, để dùng Google Analytics, bạn thêm một thư viện JavaScript của Google vào mọi trang trên website, và thư viện đó tự thu dữ liệu về mọi page view, click, scroll event, v.v. Bạn cũng có thể ghi custom metric khi có hành động quan trọng (ví dụ khi người dùng hoàn tất mua hàng, bạn gọi một hàm trong thư viện Google Analytics để ghi một custom metric kèm ID sản phẩm).
- **Application metric**: Để thu application metric, bạn phải instrument code ở cả phía server lẫn client. Với server-side metric, bạn thường có được mức instrumentation tự động nào đó bằng cách cài *agent* trên mỗi server hoặc làm sidecar cho mỗi container. Để instrumentation chi tiết hơn và tùy chỉnh được metric gửi đi, bạn cũng có thể cài thư viện riêng cho ngôn ngữ. Ví dụ, nếu dùng Datadog làm APM, bạn có thể cài [Datadog Agent](https://oreil.ly/L-uBW) để có instrumentation tự động. Nếu ứng dụng viết bằng Java, bạn có thể dùng [thư viện *dd-java-agent.jar*](https://oreil.ly/Vh3Jm) để ghi custom metric. Với client-side metric, bạn thường chạy một thư viện RUM trên client (ví dụ chạy [thư viện JavaScript Datadog RUM](https://oreil.ly/xz4bo) trong trình duyệt hoặc [thư viện Datadog Mobile RUM](https://oreil.ly/-mIk8) trong mobile app).
- **Server metric**: Để thu server metric, thông thường bạn cần cài agent trên mỗi server. Một lựa chọn là agent thiết kế cho phần mềm monitoring cụ thể, như Nagios Agent hay Zabbix Agent. Lựa chọn khác là dùng agent không phụ thuộc nền tảng, làm việc được với nhiều công cụ monitoring, như collectd hay StatsD ([danh sách đầy đủ](https://oreil.ly/UeYsO)). Cuối cùng, nếu bạn dùng cloud, cloud provider thường có agent riêng tích hợp trong hypervisor, nên bạn có sẵn một mức server metric nào đó mà không cần cài gì.
- **Team metric**: Để thu team metric, thông thường bạn dựa vào các công cụ đang dùng (ví dụ metric có sẵn của Jira hay Codacy).

Phải chạy quá nhiều công cụ và agent để thu metric là kém hiệu quả và khiến việc chuyển đổi giữa các nhà cung cấp khó hơn. Điều này dẫn tới sự ra đời của OpenTelemetry (OTel), một bộ công cụ mã nguồn mở, trung lập với nhà cung cấp để thu thập *dữ liệu telemetry* — tức là metric, log và trace (bạn sẽ tìm hiểu thêm về trace ở mục “Tracing”). OTel hỗ trợ phần lớn ngôn ngữ lập trình chính, nhiều công cụ orchestration (ví dụ Kubernetes, Lambda) và nhiều metrics backend (chủ đề bạn sẽ tìm hiểu tiếp theo). Vì OTel đang nổi lên như chuẩn de facto để instrument code, tôi thường khuyến nghị dùng nó thay cho công cụ độc quyền, đặc biệt để thu application metric và server metric.

Sau khi instrument code để phơi metric, bạn cần lưu các metric đó ở đâu đó.

#### Lưu metric

Mọi metric bạn thu thập phải được lưu trong một data store chuyên dụng, một *metrics backend*, xử lý được những việc sau:

- **Lưu khối lượng dữ liệu lớn**: Mọi service, server và container của bạn sẽ liên tục phát ra metric, nên data store cần xử lý được khối lượng ghi lớn.
- **Lưu dữ liệu time-series**: Dữ liệu metric là một dạng *dữ liệu time-series* gồm một chuỗi điểm dữ liệu, mỗi điểm có timestamp, và thông thường bạn cần lưu sao cho sau này có thể cắt lát, xoay chiều dữ liệu theo timestamp.
- **Lưu dữ liệu để hỗ trợ phân tích**: Mục đích lưu dữ liệu metric là để rút ra hiểu biết từ nó. Vì vậy, data store cần hỗ trợ phân tích dữ liệu theo nhiều cách (bạn sẽ thấy thêm ở mục “Trực quan hóa và phân tích metric” ngay sau).

Thông thường, bạn dùng một columnar database chuyên dụng (như đã thấy ở Chương 9) để lưu dữ liệu metric. Phần lớn công cụ monitoring bạn thấy trước đó, như Google Analytics và Datadog, dùng data store độc quyền của riêng họ bên dưới. Dù vậy, có vài metrics backend dùng được với nhiều công cụ khác, như Open Time Series Database (OpenTSDB) và Prometheus ([danh sách đầy đủ](https://oreil.ly/V-Ux0)).

Khi metric đã được lưu, bước cuối là tận dụng chúng qua trực quan hóa và phân tích.

#### Trực quan hóa và phân tích metric

Ba việc phổ biến nhất bạn làm với dữ liệu metric là:

- **Trực quan hóa và phân tích dữ liệu**: Trước tiên, bạn cắt lát, xoay chiều dữ liệu để tìm thông tin mong muốn (ví dụ latency của một service trong một giờ qua). Để hiểu dữ liệu, thông thường bạn cần trực quan hóa nó dưới dạng đồ thị, line chart, histogram, heatmap, v.v. Nhiều công cụ monitoring bạn đã đọc ở trên (ví dụ Google Analytics, Datadog) có sẵn giao diện người dùng để phân tích và trực quan hóa kiểu này. Một số *metrics frontend* cũng làm việc được với nhiều metrics backend, như Grafana và Kibana ([danh sách đầy đủ](https://oreil.ly/Z-0UX)).
- **Tạo dashboard và report**: Khi đã cắt lát dữ liệu và tìm được các biểu đồ ưng ý, bạn có thể gom những cái quan trọng nhất vào một *dashboard*. Đó là một trang duy nhất mà chỉ liếc qua bạn đã cảm nhận được sức khỏe hệ thống. Nhiều team treo dashboard trên màn hình lớn quanh văn phòng, và bạn xem thường xuyên để chắc mọi thứ đang chạy. Bạn cũng có thể tạo *report* từ dữ liệu, là tài liệu bạn chia sẻ với ban điều hành, team sản phẩm hay nhà đầu tư để hỗ trợ quyết định kinh doanh.
- **Cấu hình alert**: Không ai nhìn chằm chằm vào dashboard cả ngày được, nên bạn thường cấu hình alert để được báo khi có vấn đề. Bạn sẽ tìm hiểu thêm ở mục “Alert”.

> **Điểm cốt lõi 4**
>
> Thu thập nhiều loại metric (availability, business, application, server, team) và xây dashboard để tập trung vào các metric quan trọng nhất với doanh nghiệp của bạn.

Giờ hãy thử một ví dụ metric trong thực tế bằng CloudWatch.

### Ví dụ: Metric trong CloudWatch

Trong mục này, bạn sẽ dùng CloudWatch, một công cụ monitoring tích hợp trong AWS, để lấy metric cho EC2 instance, ASG và ALB. Sẵn có, CloudWatch cung cấp application metric và server metric cho phần lớn tài nguyên AWS; bạn cũng sẽ deploy [Route 53 health check](https://oreil.ly/jbXWa) để lấy availability metric. Cuối cùng, bạn sẽ gom tất cả metric này vào một CloudWatch dashboard tùy chỉnh.

> **Code ví dụ**
>
> Xin nhắc lại, bạn có thể tìm mọi code ví dụ trong [repo GitHub](https://github.com/brikis98/devops-book) của sách.

Để bắt đầu, vào thư mục bạn đã dùng cho mọi ví dụ trong sách và tạo thư mục mới *ch10/tofu/live*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch10/tofu/live
```

Tiếp theo, copy module `asg-sample` từ Chương 3 vào thư mục *tofu/live*:

```bash
$ cp -r ch3/tofu/live/asg-sample ch10/tofu/live
$ cd ch10/tofu/live/asg-sample
```

Module `asg-sample` deploy một ASG với một ALB đứng trước. Nó được cấu hình để deploy một AMI build từ Packer template trong *ch3/packer* (đây là app mẫu *trước khi* bạn thêm code TLS vào ở Chương 8). Nếu vẫn còn AMI đó, bạn dùng lại được; nếu không, xem mục “Example: Build a VM Image by Using Packer” để biết cách build lại.

Tiếp theo, thêm một Route 53 health check vào *main.tf*, như Ví dụ 10-10.

**Ví dụ 10-10. Thêm Route 53 health check (**[***ch10/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/tofu/live/asg-sample/main.tf)**)**

```hcl
resource "aws_route53_health_check" "example" {
  fqdn              = module.alb.alb_dns_name  ❶
  type              = "HTTP"  ❷
  request_interval  = "10"
  resource_path     = "/"
  port              = 80
  failure_threshold = 1  ❸

  tags = {
    Name = "sample-app-health-check"  ❹
  }
}
```

Code này cấu hình một Route 53 health check test service của bạn từ nhiều điểm trên thế giới, với cấu hình sau:

❶ Gửi health check request tới domain name của ALB.

❷ Gửi HTTP request mỗi 10 giây tới path “/” và port 80.

❸ Nếu ALB trượt dù chỉ một lần kiểm tra, nó bị coi là down.

❹ Đặt tên health check là `sample-app-health-check`.

Tiếp theo, bạn có thể tạo CloudWatch dashboard bằng một module tên `cloudwatch-dashboard`, có trong repo code mẫu của sách ở thư mục *ch10/tofu/modules/cloudwatch-dashboard*. Module này tạo một dashboard làm nổi bật vài metric cụ thể của ASG, ALB và Route 53 health check. Ví dụ 10-11 cho thấy cách cập nhật *main.tf* để dùng module `cloudwatch-dashboard`.

**Ví dụ 10-11. CloudWatch dashboard (**[***ch10/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/tofu/live/asg-sample/main.tf)**)**

```hcl
module "cloudwatch_dashboard" {
  source  = "brikis98/devops/book//modules/cloudwatch-dashboard"
  version = "1.0.0"

  name            = "sample-app-dashboard"  ❶
  asg_name        = module.asg.asg_name  ❷
  alb_name        = module.alb.alb_name  ❸
  alb_arn_suffix  = module.alb.alb_arn_suffix
  health_check_id = aws_route53_health_check.example.id  ❹
}
```

Code trên cấu hình dashboard như sau:

❶ Đặt tên dashboard là `sample-app-dashboard`.

❷ Tên ASG được dùng để làm nổi bật metric của các EC2 instance trong ASG đó.

❸ Tên ALB và ARN suffix được dùng để làm nổi bật metric của ALB đó.

❹ ID của Route 53 health check được dùng để làm nổi bật metric của check đó.

Cuối cùng, thêm URL của dashboard làm output variable trong *outputs.tf*, như Ví dụ 10-12.

**Ví dụ 10-12. Output variable (**[***ch10/tofu/live/asg-sample/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/tofu/live/asg-sample/outputs.tf)**)**

```hcl
output "dashboard_url" {
  description = "The URL of the dashboard"
  value       = module.cloudwatch_dashboard.dashboard_url
}
```

Deploy như thường lệ, authenticate với AWS rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

ASG sẽ mất 3–10 phút để deploy và để app khởi động, nên hãy kiên nhẫn. Khi mọi thứ xong, bạn sẽ thấy hai output variable:

```text
alb_dns_name = "<ALB_DOMAIN_NAME>"
dashboard_url = "<DASHBORD_URL>"
```

Test URL trong output `alb_dns_name` để kiểm tra app đang chạy (nhớ dùng HTTP, vì app từ Chương 3 này *không* hỗ trợ HTTPS):

```bash
$ curl http://<ALB_DOMAIN_NAME>
Hello, World!
```

Bạn sẽ thấy dòng `Hello, World!` như thường lệ. Tiếp theo mở URL trong output `dashboard_url`, bạn sẽ thấy một dashboard tương tự Hình 10-3.

![Hình 10-3. CloudWatch dashboard cho app mẫu](images/10-how-to-monitor-your-systems/fig-03.png)

*Hình 10-3. CloudWatch dashboard cho app mẫu*

Nếu dashboard còn trống, chờ vài phút để Route 53 health check gửi request tới app, và bạn sẽ bắt đầu thấy các metric sau:

- Số request tới ALB
- Thời gian phản hồi trung bình của ALB
- Thời gian phản hồi *p99* (percentile thứ 99) của ALB — tức 99% request được xử lý trong khoảng thời gian này hoặc ít hơn
- CPU utilization trung bình trên cả ASG
- Lượng network traffic đi vào ASG
- Lượng network traffic đi ra khỏi ASG
- Route 53 health check: 1 nghĩa là đang pass, 0 nghĩa là đang fail
- Tỉ lệ phần trăm Route 53 health check đang pass

Chúc mừng, giờ bạn đã thấy một tập nhỏ application metric, server metric và availability metric hữu ích! Nếu muốn xem mọi metric có trong CloudWatch, vào [dashboard CloudWatch metrics](https://oreil.ly/68hAD); nếu muốn xem thêm thông tin về availability metric, vào [dashboard Route 53 health check](https://oreil.ly/5lPCQ).

> **Bắt tay vào làm**
>
> Sau đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - CloudWatch chỉ cho bạn thấy các EC2 metric nhìn được từ bên ngoài VM (ví dụ CPU và network usage). Cài [unified CloudWatch agent](https://oreil.ly/GeJpw) để thấy được metric từ bên trong VM (ví dụ mức dùng bộ nhớ và dung lượng đĩa).
> - Thử nghiệm công cụ monitoring khác cho mỗi loại metric. Ví dụ, thử Datadog cho application metric, Mixpanel cho business metric, v.v. Chúng so với nhau ra sao?

Khi test xong, bạn có thể muốn chạy `tofu destroy` để dọn hạ tầng và không phát sinh phí. Hoặc bạn có thể chờ đến phần sau của chương, khi cập nhật code ví dụ này để bật alert trong CloudWatch. Dù cách nào, nhớ commit code mới nhất vào Git.

Giờ hãy bàn về structured event và so sánh chúng với các loại monitoring bạn đã thấy.

## Event

Ở Chương 9, bạn đã học về event-driven architecture, trong đó mỗi service có thể publish event vào một event stream, và các event này được một hay nhiều service khác consume và xử lý. Một cách consume event đặc biệt hữu ích là cho mục đích monitoring, gồm:

- Observability
- Tracing
- Testing in production (TIP)

Trong mục này, ta đi sâu vào từng thứ, bắt đầu với observability.

### Observability

Khi kiến trúc của bạn phức tạp dần và tiến hóa theo hướng bạn đã thấy ở mục “Sự tiến hóa của DevOps” (ví dụ chuyển từ monolith sang microservices, từ hệ thống một node sang distributed system, v.v.), hai điều sẽ bắt đầu xảy ra:

- Bạn sẽ gặp ngày càng nhiều vấn đề mà bạn chưa từng dự đoán hay lường trước.
- Tỉ lệ giữa vấn đề không đoán trước được và vấn đề đoán được sẽ ngày càng xấu đi.

Khi đạt tới quy mô của những công ty khổng lồ như Google và Meta, bạn sẽ liên tục đối mặt với những vấn đề mà bạn không có, và cũng chẳng bao giờ nghĩ đến việc có, automated test, metric hay dashboard. Trong khi bạn có thể lường trước rằng gần như công ty nào cũng đáng monitor four golden signals (latency, traffic, errors và saturation), thì làm sao xử lý các vấn đề phức tạp, không lường trước, thậm chí không tưởng tượng nổi? Làm sao đối phó với những unknown unknown (những điều ta không biết là mình không biết)? Đây là chỗ observability xuất hiện.

*Observability* là một tính chất của hệ thống. Trong lý thuyết điều khiển, nó đo mức độ có thể suy ra trạng thái bên trong của hệ thống từ hiểu biết về output bên ngoài. Trong DevOps, nó đo mức độ bạn hiểu được bất kỳ trạng thái nào phần mềm của mình rơi vào, chỉ bằng cách tra hỏi phần mềm bằng công cụ bên ngoài. Nghĩa là bạn có thể tìm ra nguyên nhân một vấn đề, dù kỳ quặc hay khó đoán đến đâu, mà không cần ship code mới, chỉ bằng việc điều tra dữ liệu monitoring một cách ad hoc, lặp dần. Nếu dữ liệu duy nhất bạn có là các metric đã thu (vì bạn lường trước được chúng sẽ hữu ích), thì khi gặp vấn đề mới lạ, việc điều tra sẽ nhanh chóng đâm vào tường. Đó là lý do các công ty bắt đầu chuyển sang structured event.

*Structured event* về cơ bản là tập các cặp key-value mà service publish để mô tả service đang làm gì. Nghe quen chứ: event trong event-driven architecture bạn đọc ở Chương 9 là structured event; structured log ở trước trong chương này là structured event; và bạn thậm chí có thể publish mọi loại metric đã đọc ở trên dưới dạng structured event. Ý tưởng là instrument các service để publish structured event chứa mọi dữ liệu đáng quan tâm về service đó, và dựng công cụ consume các event này, lưu sao cho bạn phân tích được hiệu quả những gì đang xảy ra trong hệ thống. Công cụ đó là loại gì?

Lưu ý rằng structured event có nhiều *dimension* (nhiều cặp key-value): thời điểm event xảy ra, service nơi event xảy ra, service upstream đã gọi nó, host mà service chạy trên đó, ID người dùng đang truy cập service, v.v. Hơn nữa, nhiều dimension trong số đó có *cardinality* cao, là thước đo số giá trị khác nhau mà một dimension có thể nhận. Ví dụ, dimension user ID có thể nhận hàng triệu giá trị, tùy số người dùng trong hệ thống. Vì vậy bạn cần công cụ lưu và phân tích hiệu quả dữ liệu có dimensionality và cardinality cao.

Tôi chưa thấy tên nào được chấp nhận rộng rãi cho loại công cụ này — tôi từng nghe “observability platform”, “application visibility platform”, “software debugging tool” và nhiều tên khác — nên trong sách này, tôi sẽ dùng *observability tooling* riêng để chỉ công cụ lưu và phân tích dữ liệu structured event có dimensionality và cardinality cao. Honeycomb phát hành một trong những công cụ observability công khai đầu tiên năm 2016 và đã làm nhiều việc nền tảng để phổ biến khái niệm observability. Từ đó, nhiều công cụ observability khác xuất hiện, như SigNoz và Uptrace ([danh sách đầy đủ](https://oreil.ly/Z0lXR)), và nhiều công cụ monitoring bạn thấy trước đó, như New Relic và Datadog, đã bắt đầu thêm tính năng observability (hoặc ít ra là dùng từ “observability” trong marketing).

Khả năng cắt lát, xoay chiều hiệu quả dữ liệu có dimensionality và cardinality cao của công cụ observability là thứ cho phép bạn tra hỏi hệ thống theo vòng lặp mà không cần biết trước sẽ phải hỏi gì. Ví dụ, giả sử latency trên website của bạn tăng vọt và bạn không biết vì sao. Phiên debug mẫu sau cho thấy bạn có thể debug vấn đề này bằng công cụ observability ra sao:

1. Bạn xem latency heatmap trong công cụ observability, như Hình 10-4 (đây là ảnh chụp từ Honeycomb, chỉ để bạn hình dung quy trình này trông thế nào).

![Hình 10-4. Dùng Honeycomb để debug một đợt latency tăng vọt](images/10-how-to-monitor-your-systems/fig-04.png)

*Hình 10-4. Dùng Honeycomb để debug một đợt latency tăng vọt*

2. Bạn chọn phần biểu đồ latency có đỉnh nhọn (hình chữ nhật được tô ở giữa Hình 10-4). Thao tác này chạy auto-correlation cho bạn thấy các request đó có điểm chung gì so với baseline, như Hình 10-5.

![Hình 10-5. Tương quan giữa các request được chọn và baseline](images/10-how-to-monitor-your-systems/fig-05.png)

*Hình 10-5. Tương quan giữa các request được chọn và baseline*

3. Kết quả cho thấy một HTTP route dường như gây ra toàn bộ latency thêm, nên bạn click vào để lọc biểu đồ chỉ còn URL đó.
4. Thao tác này chạy thêm một auto-correlation, lần này tập trung vào URL đó. Kết quả cho thấy mọi request chậm đều ứng với một user ID duy nhất.
5. Bạn zoom vào một lần tải trang mà URL đó chậm với user ID ấy. Nó cho thấy có năm lời gọi service để xử lý request này, và một trong số đó chiếm 95% latency.
6. Bạn zoom vào lời gọi service chậm để xem các database query mà nó thực hiện. Kết quả lộ ra một query cực chậm với một số người dùng nhất định.

Trong khi bạn có thể dựng sẵn metric và alert cho thứ như latency, không có cách nào biết trước mọi query bạn sẽ cần trong phiên debug. Và dù sau sự cố này bạn thêm metric và dashboard cho các query đã giúp giải quyết, vấn đề tiếp theo nhiều khả năng cần các query hoàn toàn khác. Quá trình tìm kiếm lặp dần kiểu này là nơi công cụ observability tỏa sáng, vì chúng giúp bạn tìm ra câu trả lời khi bạn không biết, và không thể biết, trước những câu hỏi mình sẽ phải đặt.

> **Điểm cốt lõi 5**
>
> Instrument code để publish structured event. Dùng công cụ observability để hiểu phần mềm đang làm gì bằng cách chạy các query ad hoc, lặp dần trên những structured event này.

Một nhóm công cụ khác cũng nằm dưới chiếc ô observability là công cụ tracing, bàn ngay sau đây.

### Tracing

Khi kiến trúc có nhiều service, một request duy nhất từ người dùng có thể dẫn tới hàng chục request nội bộ trong kiến trúc. Ví dụ, khi service frontend nhận một request, nó có thể gửi request tới service A, B và C; service A lại gửi request tới service D, E và F, còn service B gửi request tới service G, H và I; v.v., như Hình 10-6.

Sơ đồ này là tĩnh, nhưng trong thực tế, các service và luồng request của bạn thay đổi liên tục. Vượt quá một quy mô nhất định, việc hiểu luồng request và debug vấn đề trong đó có thể thành thách thức nghiêm trọng. Vì thế, nhiều công ty chuyển sang *distributed tracing*, một phương pháp theo dõi request khi chúng chảy qua một distributed system.

![Hình 10-6. Luồng request phát sinh từ một request duy nhất của người dùng](images/10-how-to-monitor-your-systems/fig-06.png)

*Hình 10-6. Luồng request phát sinh từ một request duy nhất của người dùng*

Ý tưởng cơ bản là khi nhận request khởi đầu luồng, chẳng hạn request của người dùng tới frontend, bạn instrument code để gán cho request đó một ID duy nhất, gọi là *trace ID*, và truyền trace ID đó qua mọi request downstream. Mỗi service sau đó có thể publish structured event chứa trace ID, cùng các dữ liệu hữu ích khác như timestamp và thời gian xử lý request, và công cụ distributed tracing có thể ghép mọi event này lại. Nhờ vậy, với mỗi request, bạn có được một *waterfall diagram* tương tự Hình 10-7.

Waterfall diagram gồm một chuỗi *span* lồng nhau, mỗi request một span, cho bạn thấy service nào tham gia, thứ tự request (điều này lộ ra dependency giữa các service), request mất bao lâu và các metadata hữu ích khác. Loại biểu đồ này giúp debug vấn đề và tinh chỉnh hiệu năng trong kiến trúc microservices.

Có vô số công cụ để instrument code, thu thập và phân tích distributed trace. Một số tập trung chủ yếu vào distributed tracing, gồm Zipkin và Jaeger ([danh sách đầy đủ](https://oreil.ly/qYX8B)). Nhiều công cụ observability tôi nhắc trước đó (ví dụ Honeycomb, SigNoz, Uptrace) cũng hỗ trợ tracing ở mức hạng nhất. Cuối cùng, nhiều công cụ monitoring sẵn có cũng thêm hỗ trợ distributed tracing ở các mức khác nhau (ví dụ Grafana, Dynatrace, New Relic và Datadog).

![Hình 10-7. Một waterfall diagram của distributed tracing](images/10-how-to-monitor-your-systems/fig-07.png)

*Hình 10-7. Một waterfall diagram của distributed tracing*

Ngày nay, dùng OTel thường là cách tốt nhất. Nó mã nguồn mở; làm việc với nhiều ngôn ngữ lập trình, công cụ orchestration và metrics backend; và là một bộ công cụ duy nhất bạn dùng được để thu mọi dữ liệu telemetry (metric, log và trace). Ngoài ra, như bạn đã thấy ở Chương 7, một số công cụ service mesh cung cấp sẵn distributed tracing, như Istio, vốn dùng OTel bên dưới.

> **Điểm cốt lõi 6**
>
> Dùng distributed tracing để trực quan hóa đường đi của request qua kiến trúc microservices của bạn.

Giờ bạn đã thấy nhiều công cụ để hiểu chuyện đang xảy ra trên production. Nếu dùng các công cụ này đủ giỏi, bạn sẽ mở ra cánh cửa đến một cách tiếp cận gọi là testing in production.

### Testing in Production

> *Thường thì testing kiểm tra một khái niệm đúng đắn rất mạnh trên vài trường hợp, còn monitoring kiểm tra một khái niệm đúng đắn rất yếu dưới tải production thật.*
>
> —Jay Kreps, đồng sáng lập Confluent

Một cách nghĩ về monitoring là coi nó như âm đối với dương của automated testing. Tức là bạn dùng automated test để bắt một số loại lỗi, và dùng monitoring để bắt các loại khác. Automated testing rất tốt để bắt lỗi khi (a) bạn lường trước được lỗi và (b) bạn mô phỏng production đủ tốt để tái hiện lỗi. Như bạn đã thấy ở mục “Observability”, khi công ty scale lên, bạn sẽ gặp ngày càng nhiều lỗi không lường trước được. Tương tự, khi công ty scale, bạn sẽ thấy ngày càng khó mô phỏng production. Nếu có lúc đạt quy mô Google hay Meta, với hàng tỷ người dùng và hàng petabyte dữ liệu, đơn giản là không có cách thực tế nào để có một bản sao trung thực của production.

Do đó, một số công ty lớn hơn chẳng buồn làm — tức là họ không có staging environment. Thay vào đó, họ thực hiện *testing in production* (TIP) — test phần mềm bằng cách deploy lên production và xem chuyện gì xảy ra. Nghe có vẻ liều lĩnh và nguy hiểm, và nếu làm không đúng thì đúng là vậy. Tuy nhiên, thực tế là *tất cả* chúng ta đều test trên production ở mức độ nào đó; mỗi deployment, mỗi thay đổi cấu hình, mỗi request của người dùng đều là một phép test. Nó có thể chạy được, hoặc dính bug. Ý tưởng của TIP là ở một quy mô nhất định, công sức test trong các environment trước production lớn đến mức có lẽ bạn nên đầu tư công sức đó vào việc làm hệ thống production resilient hơn. Thay vì bỏ hàng nghìn giờ cố bắt mọi bug bằng automated test, bạn dành một phần thời gian đó để giảm tác động của bug.

Điều này không có nghĩa là bạn vứt hết automated testing ra cửa sổ và cứ thế ném code chưa test lên production trong khi hét [Leeeeeeerooooooy Jenkins](https://oreil.ly/5mQ-Y). Trái lại, TIP đòi hỏi *nhiều* kỷ luật hơn để làm tốt, gồm:

- **Automated testing**: Bạn vẫn cần nhiều automated test để cố bắt vấn đề trước khi chúng lên production, đúng như đã thấy ở Chương 4, gồm static analysis, unit test và integration test. Tuy nhiên, ở quy mô lớn, bạn thay một phần integration test, end-to-end test và performance test bằng TIP.
- **Automated deployment**: Để test trên production, quy trình deployment phải tự động hoàn toàn, như đã thấy ở Chương 5, và nhanh, để bạn roll back hay roll forward mau chóng khi có vấn đề. Lý tưởng là bạn cũng làm canary deployment để giới hạn blast radius nếu có sự cố.
- **Metric**: Như đã thấy ở trước trong chương, bạn nên theo dõi các metric then chốt (ví dụ four golden signals) và đảm bảo có một baseline tốt cho “bình thường” trông ra sao. Nhờ vậy, nếu code đang test trên production gây vấn đề, bạn phát hiện được nhanh vì metric không còn trông bình thường.
- **Observability và tracing**: Testing in production phụ thuộc nhiều vào việc hệ thống có observability cao và đã có distributed tracing. Nếu có gì đó sai, bạn có thể tra hỏi hệ thống nhanh chóng để tìm nguyên nhân và áp bản sửa.
- **Feature toggle, ramping và A/B test**: Một ý tưởng then chốt của testing in production là bạn không test với mọi người dùng. Thay vào đó, như đã thấy ở Chương 5, bạn giới hạn blast radius bằng cách bọc mỗi chức năng mới trong một feature toggle, mặc định tắt, và chỉ bật cho một tỉ lệ nhỏ người dùng, có lẽ ban đầu chỉ nhân viên công ty. Nếu tính năng chạy tốt, bạn tăng dần (ramp up), bắt đầu với tỉ lệ rất nhỏ người dùng, và tăng tỉ lệ theo thời gian chừng nào chưa gặp vấn đề. Hơn nữa, bạn có thể muốn A/B test code mới với code gốc, điều này đòi hỏi không chỉ thu metric mà còn cắt lát được metric theo feature bucket (A hay B) mà người dùng thuộc về. Nhờ vậy, bạn test không chỉ code có chạy không mà còn nó có cho kết quả tốt hơn cho khách hàng và doanh nghiệp không, có thể nói là phép test quan trọng nhất bạn làm được trên production!

Nếu làm TIP đúng cách, bạn sẽ thấy cải thiện đáng kể ở mọi DORA metric. Deployment frequency sẽ tăng, lead time sẽ giảm, vì deploy sẽ là việc mọi team làm hàng chục lần mỗi ngày như một phần bình thường của quy trình code, thay vì chỉ làm ở cuối. Ngoài ra, change failure rate và recovery time sẽ giảm, vì công cụ của bạn được thiết kế để giới hạn blast radius và phục hồi nhanh khi có lỗi.

Dù vậy, testing in production không phải không có rủi ro và thách thức. Với mỗi tính năng bạn làm, bạn sẽ liên tục phải cân bằng giữa lượng thời gian đầu tư test trước production và lượng testing muốn làm trên production. Khi cái giá của bug cao, bạn sẽ muốn nghiêng nhiều hơn về automated testing trước production, chẳng hạn với các loại tính năng sau:

- **Tính năng bảo mật**: Nếu làm sai authentication, authorization hay encryption, bạn có thể đặt dữ liệu khách hàng và cả doanh nghiệp vào nguy hiểm.
- **Tính năng tài chính**: Làm sai giao dịch tài chính, chẳng hạn vô tình tính tiền khách nhiều lần hoặc không lần nào cho một giao dịch đáng ra chỉ một lần, có thể rất tốn kém (theo đúng nghĩa đen) cho doanh nghiệp.
- **Tính năng lưu trữ dữ liệu**: Một rủi ro với lưu trữ dữ liệu là bạn vô tình làm hỏng hoặc xóa dữ liệu. Với chiến lược backup tốt, như đã thấy ở Chương 9, bạn có thể phục hồi từ những tai nạn như vậy, nhưng không tránh được outage và mất lòng tin của khách hàng.
- **Tính năng liên quan đến tính mạng con người**: Nếu bạn xây phần mềm y tế, autopilot hay bất cứ thứ gì đặt tính mạng con người vào rủi ro, mỗi bug đều có thể dẫn tới bi kịch và tổn thất to lớn.

Với các loại tính năng này, hãy test nhiều nhất có thể trước production. Ngược lại, khi cái giá của bug thấp, bạn sẽ muốn nghiêng nhiều hơn về testing in production. Ví dụ, nếu một nhân viên Meta đang test trên production và dẫn tới một bug làm hỏng news feed Facebook với một số ít người dùng, thì cũng chẳng phải chuyện lớn. Chính vì lý do này, khẩu hiệu của Meta từng là “move fast and break things” (đi nhanh và phá vỡ mọi thứ). Công ty sau đó đổi thành “move fast with stable infra” (đi nhanh với hạ tầng ổn định), khẩu hiệu ở một góc độ nào đó còn gói gọn tốt hơn triết lý TIP về tốc độ và resiliency.

Dù vậy, mọi thứ vẫn sẽ trục trặc ngay cả với hệ thống resilient nhất, và khi đó, bạn sẽ muốn được cảnh báo. Đó là trọng tâm của mục tiếp theo.

## Alert

Log, metric và event hữu ích để hiểu nguyên nhân một sự cố, nhưng làm sao bạn biết được ngay từ đầu là có sự cố? Có lẽ bạn không muốn dựa vào việc một developer tình cờ nhìn đúng metric, và chắc chắn không muốn chờ người dùng phàn nàn. Thay vào đó, gần như mọi công cụ logging, metric và event bạn thấy trước đó trong chương đều cho phép cấu hình *alert* để báo cho bạn khi có vấn đề. Trong mục này, ta đi qua các chủ đề sau về alert:

- Trigger
- Notification
- On call
- Incident response

Hãy bắt đầu bằng việc xem loại sự kiện nào có thể kích hoạt alert.

### Trigger

Với mỗi alert, bạn định nghĩa *trigger*, hay *rule*, cho việc khi nào gửi notification cho ai đó. Thông thường bạn định nghĩa trigger theo các metric, event hay log vượt một trong các loại ngưỡng sau:

- **Ngưỡng tuyệt đối**: Dựa trên các giá trị cụ thể, rõ ràng (ví dụ kích hoạt alert khi latency trung bình vượt 500 ms). Đây thường là loại trigger đầu tiên bạn tìm đến, vì dễ hiểu và được hỗ trợ trong gần như mọi công cụ monitoring. Chúng đặc biệt hữu ích cho metric có giá trị “xấu” không mơ hồ, chẳng hạn dung lượng đĩa trống tụt về không. Tuy nhiên, không phải metric nào cũng rõ như vậy. Ví dụ, định nghĩa giá trị “xấu” cho latency có thể phụ thuộc vào sản phẩm, giờ trong ngày, mùa trong năm và nhiều yếu tố khác có thể thay đổi khi doanh nghiệp lớn lên. Nếu hiểu rõ “bình thường” của metric là gì, bạn có thể dùng ngưỡng tuyệt đối, nhưng rất dễ đặt sai và nhận về nhiều *false positive*, tức alert nổ dù chẳng có gì sai. Điều này nhanh chóng dẫn tới alert fatigue (chủ đề bạn sẽ tìm hiểu thêm ở mục “Notification” ngay sau), nên bạn cũng cần dùng hai loại ngưỡng còn lại dưới đây.
- **Ngưỡng tương đối**: Dựa trên so sánh với giá trị baseline (ví dụ kích hoạt alert khi latency tăng hơn 50%). Ngưỡng tương đối không buộc bạn chỉ định một giá trị tuyệt đối duy nhất cho “bình thường”. Thay vào đó, chúng giúp bạn bắt các đợt tăng vọt, mà trong một số trường hợp có thể là dấu hiệu rõ của vấn đề.
- **Ngưỡng lịch sử**: Dựa trên so sánh với cùng metric ở một thời điểm tương đương trước đó (ví dụ kích hoạt alert nếu latency hôm nay cao hơn 50% so với latency cùng giờ tuần trước). Ngưỡng lịch sử đặc biệt giá trị với doanh nghiệp có mẫu traffic lặp lại, như biến động theo mùa ở doanh nghiệp thương mại điện tử.

Khi đã định nghĩa một loạt trigger, câu hỏi tiếp theo là làm gì khi trigger nổ. Bất cứ khi nào có thể, hành động mặc định nên là xử lý bằng automation, như auto healing (ví dụ thay một server hay container) hay auto scaling (ví dụ tăng hay giảm số server hay container). Nếu không thể tự động xử lý trigger, bước tiếp theo là báo cho con người, như bàn sau đây.

### Notification

Dù cả mục này nói về alert, thực tế là bạn nên dùng alert một cách dè sẻn. Tôi đang nói cụ thể về loại alert báo cho một người, cắt ngang việc họ đang làm, như alert trên pager hay, phổ biến hơn ngày nay, smartphone. Loại alert này có cái giá đáng kể. Thứ nhất, chúng cắt ngang công việc. Ở một số công ty, alert nổ liên miên, nên team Operations không bao giờ có thời gian cho việc gì ngoài “chữa cháy”. Thứ hai, chúng cắt ngang đời sống cá nhân. Vì alert có thể đến bất cứ lúc nào — giữa bữa tối, giữa đêm, hay trong kỳ nghỉ Giáng sinh — chúng có thể can thiệp đáng kể vào cuộc sống ngoài giờ làm.

Nếu alert nổ quá thường xuyên, thành viên trong team sẽ bị *alert fatigue* (mệt mỏi vì alert), trở nên căng thẳng, kém năng suất và không vui. Trường hợp tốt nhất, họ sẽ bắt đầu phớt lờ alert, như trong ngụ ngôn “Cậu bé chăn cừu”. Trường hợp xấu nhất, thành viên trong team sẽ burn out và nghỉ việc. Để tránh alert fatigue, bạn chỉ nên dùng alert nếu trigger thỏa mọi tiêu chí sau:

- **Có thể hành động (actionable)**: Báo cho một người là vô nghĩa nếu họ không làm được gì với alert đó.
- **Quan trọng**: Ngay cả khi trigger hành động được, báo cho một người là vô nghĩa nếu nó không quan trọng. Ví dụ, CPU usage cao hơn bình thường có lẽ không đáng một alert, trong khi outage toàn bộ sản phẩm thì có.
- **Khẩn cấp**: Ngay cả khi trigger hành động được và quan trọng, bạn không nên báo ai đó trừ khi nó khẩn cấp và phải xử lý ngay. Hãy nghĩ alert như tín hiệu để team bỏ hết mọi việc và điều tra ngay lập tức. Với phần lớn vấn đề, chờ vài giờ cũng ổn, nên chỉ dùng alert khi việc chờ đợi sẽ gây hại đáng kể cho khách hàng hay doanh nghiệp.

Nếu trigger không đạt cả ba tiêu chí, thì thay vì alert, bạn nên gửi một notification không khẩn, chẳng hạn tạo ticket trong hệ thống theo dõi issue hoặc gửi tin vào chat room (ví dụ Slack hay Microsoft Teams) hay mailing list mà team Operations thỉnh thoảng kiểm tra. Như vậy, bạn biết sẽ có người xem và điều tra vấn đề, mà không buộc họ bỏ mọi thứ để làm.

> **Điểm cốt lõi 7**
>
> Dùng alert để báo cho bạn về vấn đề, nhưng chỉ khi vấn đề đó actionable, quan trọng và khẩn cấp.

Nếu trigger đạt mọi tiêu chí này, bạn gửi alert, thường là tới các thành viên đang on call, như mục tiếp theo.

### On Call

Nếu bạn ở một startup tí hon và có sự cố, bạn có thể báo cho tất cả mọi người. Khi công ty lớn lên, cách này trở nên kém hiệu quả và phản tác dụng, nên phổ biến hơn là có *on-call rotation* (lịch trực luân phiên): bạn tạo một lịch phân công thành viên cụ thể chịu trách nhiệm phản hồi alert vào những khoảng thời gian cụ thể. Trước đây, bạn có thể quản lý on-call rotation bằng spreadsheet và cho người on call mang pager, nhưng ngày nay phổ biến hơn là dùng phần mềm chuyên dụng để quản lý rotation và gửi alert tới smartphone. Một số cái tên lớn trong lĩnh vực này là PagerDuty và Opsgenie ([danh sách đầy đủ](https://oreil.ly/tma4Q)).

On call rất căng thẳng, nên sau đây là vài thực hành nên cân nhắc:

- **Đo toil**: *Toil* là công việc thủ công, lặp lại, mang tính phản ứng và tạm thời, trái với *engineering*, là công việc chủ động tự động hóa thứ gì đó để tạo ra giải pháp dài hạn, tái sử dụng được. Ví dụ, nếu cứ vài ngày bạn lại phải sửa outage do deployment thủ công hỏng, đó là toil. Nếu sau đó bạn dành thời gian tự động hóa quy trình deployment, đó là engineering. Một thực hành tốt là cố ước tính tỉ lệ thời gian mỗi team dành cho toil so với engineering — thậm chí có thể là một metric bạn theo dõi trên dashboard — và chủ động dịch cán cân về phía engineering. Không team nào nên dành hơn khoảng 50% thời gian cho toil; lý tưởng là toil của mọi team dưới 20%.
- **Đặt error budget**: Căng thẳng thường nảy sinh giữa team Development và Operations, vì developer muốn deploy thường xuyên hơn để ra tính năng mới, còn thành viên Operations muốn deploy ít hơn vì deployment là nguyên nhân phổ biến nhất của các outage (xem Bảng 6-2) đánh thức họ lúc 3 giờ sáng. Một cách giải tỏa căng thẳng này là thiết lập *error budget*, bằng một trừ đi availability bạn đang nhắm (ví dụ nếu nhắm 99,9% availability, error budget là 0,1%, tức khoảng 10 phút mỗi tuần). Chừng nào còn nằm trong error budget, bạn deploy thường xuyên nhất có thể, và mọi outage gặp phải không bị coi là thất bại cần tránh mà là phần được dự liệu của quy trình phát triển. Nếu vượt budget, bạn làm chậm việc phát triển tính năng mới và cho mọi người đầu tư làm phần mềm resilient hơn (qua các kỹ thuật bạn đã học trong sách này!), cho đến khi bạn ổn định nằm trong error budget.
- **Đưa developer vào on-call rotation**: Một cách khác để giải tỏa căng thẳng giữa team Development và Operations là đưa developer vào on-call rotation. Đây là cách nhanh để dập tắt tâm lý “ném qua bức tường”. Sau khi bị đánh thức vài lần lúc 3 giờ sáng, dev sẽ bắt đầu viết code hơi khác, đầu tư nhiều hơn vào automated testing, feature toggle, monitoring, v.v.
- **Ghi nhận những người đã giải quyết sự cố**: Ngay cả khi bạn làm theo mọi hướng dẫn trên, bạn vẫn sẽ có outage, alert và căng thẳng. Một cách xoa dịu phần nào là ghi nhận nhân viên giải quyết sự cố thành công, nhất là khi phản hồi alert ngoài giờ làm việc bình thường. Ví dụ, bạn có thể nêu công sức của họ trước đồng nghiệp, tự động cho họ nghỉ một ngày sau một đêm khuya chữa cháy, hay thậm chí thưởng một khoản tiền nhỏ. Nó chỉ nên vừa đủ để thừa nhận rõ rằng on call là vất vả và bạn trân trọng sự hy sinh, nhưng không quá nhiều đến mức khuyến khích thành viên tạo ra sự cố (ví dụ để kiếm thưởng lớn). Nói cách khác, thành viên trong team vẫn nên mong không có sự cố nào xảy ra, nhưng sự ghi nhận sẽ làm dịu bớt nỗi khó chịu.

> **Điểm cốt lõi 8**
>
> Dùng on-call rotation để xử lý alert, nhưng nhớ kiềm chế toil, thực thi error budget, đưa developer vào rotation và ghi nhận những người đã giải quyết sự cố.

Nếu bạn đang on call và một alert nổ, bạn sẽ cần giải quyết sự cố bằng cách đi qua quy trình incident response.

### Incident Response

Bất cứ khi nào sự cố xảy ra, team nên tuân theo *incident-response plan* (kế hoạch ứng phó sự cố), nêu chi tiết các bước giải quyết vấn đề. Ở startup nhỏ, đây thường là quy trình ad hoc, nhưng khi công ty lớn lên, bạn sẽ muốn viết kế hoạch ra. Thực tế, đây là yêu cầu của nhiều chuẩn compliance (ví dụ SOC 2). Nó cho các team on call một cách có hệ thống, lặp lại được để giải quyết sự cố, giúp họ tự tin hơn và giải quyết nhanh hơn (so với, chẳng hạn, bấm nút ngẫu nhiên và mong là được). Mỗi incident-response plan mỗi khác, nhưng phần lớn gồm các mục sau:

- **Response team**: Xác định ai chịu trách nhiệm xử lý các loại sự cố khác nhau. Gồm on-call rotation, cộng với các đường escalation cho các loại vấn đề (ví dụ nếu xảy ra sự cố bảo mật, liên hệ team security).
- **Thời gian phản hồi**: Tùy loại sự cố, bạn có thể có SLO nội bộ hoặc hướng khách hàng phải đạt. Chúng cần được định nghĩa rõ và dễ thấy để mọi người xử lý sự cố biết mình có bao nhiêu thời gian.
- **Kênh giao tiếp**: Bạn có thể muốn xác định response team sẽ giao tiếp thế nào với mọi stakeholder liên quan, gồm các team nội bộ khác và bên ngoài như khách hàng, nhà đầu tư và truyền thông. Có thể kết hợp email, chat room, trang wiki, status page, tài khoản mạng xã hội, v.v. Đặc biệt quan trọng là có một nơi được xác định rõ để response team ghi chép (ví dụ wiki), ghi lại các bước đang làm để giải quyết sự cố. Các ghi chép này là cơ sở cho playbook, contingency plan và postmortem, mô tả sau đây.
- **Playbook và contingency plan**: Nhiều công ty tạo playbook và contingency plan, chỉ dẫn từng bước cách tiếp cận các loại vấn đề cụ thể. Ví dụ, bạn có thể có một playbook xử lý vấn đề latency ở service A và một playbook khác debug vấn đề bộ nhớ ở service B. Các playbook này thường là kết quả của việc ghi lại cách một sự cố trước đó được giải quyết, và nên tạo bằng công cụ cộng tác như wiki, để mỗi lần dùng playbook, bạn có thể cập nhật cho nó tốt hơn.
- **Blameless postmortem**: Sau khi giải quyết xong sự cố, bạn có thể muốn làm *postmortem*. Trong quy trình này, bạn tập hợp các stakeholder liên quan để thảo luận và ghi lại điều gì đã sai, bạn giải quyết thế nào và lần sau có thể làm gì tốt hơn. Thất bại là chuyện thường; mục đích của postmortem là học từ chúng. Đặc biệt, bạn nên làm *blameless postmortem* (postmortem không đổ lỗi), tránh quy tội cho cá nhân mà tìm nguyên nhân và giải pháp mang tính hệ thống. Với tuyệt đại đa số sự cố phần mềm, lỗi nằm ở hệ thống và quy trình, không ở một người nào. Ngay cả khi một thực tập sinh vô tình xóa database production, lỗi không thật sự ở thực tập sinh, mà ở hệ thống của bạn đã cho phép một thực tập sinh truy cập database production với đủ quyền để xóa nó, mà không có review hay testing nào. Nếu bạn đổ lỗi cho người, postmortem sẽ chủ yếu là hoạt động che đậy cho bản thân (cover-your-ass, CYA); nếu làm blameless postmortem, tổ chức của bạn có thể liên tục học hỏi và cải thiện.
- **Cập nhật alert**: Mỗi lần giải quyết một alert, bạn nên tự hỏi alert đó có chỉ ra một vấn đề actionable, quan trọng và khẩn cấp không. Nếu không, hãy lập tức cập nhật hoặc xóa alert đó. Bạn sẽ không bao giờ đặt alert đúng ngay lần đầu, lần hai, hay thật ra là bao giờ, vì mọi thứ thay đổi liên tục, gồm phần mềm, hạ tầng, sản phẩm và hành vi người dùng. Do đó, bạn cần rèn kỷ luật tinh chỉnh alert như một phần của quy trình phản hồi, luôn tìm điểm cân bằng đúng giữa được báo đủ sớm và giảm thiểu alert fatigue.
- **Cập nhật automation**: Mỗi lần giải quyết một alert, bạn cũng nên hỏi liệu có thể thêm automation để giải quyết vấn đề trong tương lai mà không cần báo cho con người không. Ví dụ, nếu alert thường xuyên liên quan đến latency cao, bạn có thể dùng auto scaling để tự tăng tài nguyên trong các đợt traffic cao, nhờ đó giữ latency ở mức hợp lý mà không ai phải làm gì không? Nói cách khác, mỗi lần phản hồi alert, hãy xét xem đây có phải chỗ bạn làm được chút engineering để giảm toil.

> **Điểm cốt lõi 9**
>
> Giải quyết sự cố bằng cách lập response team, cập nhật cho stakeholder, hoàn thành SLA và SLO, và làm theo playbook. Sau mỗi sự cố, tổ chức blameless postmortem và cập nhật thiết lập alert.

Giờ bạn đã biết cơ bản về alert, hãy thử một ví dụ với CloudWatch.

### Ví dụ: Alert trong CloudWatch

Ở trước trong chương, bạn đã tạo module `asg-sample` deploy một ASG với ALB, Route 53 health check và một CloudWatch dashboard với vài metric. Hãy dựng alert cho một trong các metric đó — Route 53 health check — bằng [CloudWatch alarm](https://oreil.ly/K5HVA). Bạn muốn trigger nổ khi metric `HealthCheckStatus` tụt dưới 1, vì điều đó cho thấy website đang sập. Khi trigger nổ, nó sẽ publish một message tới Amazon Simple Notification Service (SNS), và bạn có thể subscribe SNS để nhận notification qua email hay SMS. Thêm một CloudWatch alarm vào *main.tf* trong module `asg-sample`, như Ví dụ 10-13.

**Ví dụ 10-13. Cấu hình CloudWatch alarm (**[***ch10/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/tofu/live/asg-sample/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-1"  ❶
  alias  = "us_east_1"
}

resource "aws_cloudwatch_metric_alarm" "sample_app_is_down" {
  provider = aws.us_east_1  ❷

  alarm_name          = "sample-app-is-down"  ❸

  namespace           = "AWS/Route53"  ❹
  metric_name         = "HealthCheckStatus"
  dimensions = {
    HealthCheckId = aws_route53_health_check.example.id
  }

  statistic           = "Minimum"  ❺
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  period              = 60
  evaluation_periods  = 1

  alarm_actions       = [aws_sns_topic.cloudwatch_alerts.arn]  ❻
}

resource "aws_sns_topic" "cloudwatch_alerts" {
  provider = aws.us_east_1

  name = "sample-app-cloudwatch-alerts"  ❼
}
```

Code này làm những việc sau:

❶ Mọi metric của Route 53 health check được gửi tới region `us-east-1`, bất kể tài nguyên thực được deploy ở đâu (trong trường hợp này, mọi thứ khác deploy ở `us-east-2`), nên code này cấu hình thêm một block `provider` để OpenTofu gọi được API tới `us-east-1`.

❷ Cấu hình CloudWatch alarm dùng `provider` `us-east-1` để nó tra cứu được metric của Route 53 health check ở region đó. Bạn sẽ thấy cấu hình `provider` tương tự trên SNS topic ở ❼.

❸ CloudWatch alarm sẽ có tên `sample-app-is-down`.

❹ Alarm sẽ kiểm tra metric `HealthCheckStatus` của Route 53 health check bạn tạo ở trước trong chương.

❺ Alarm sẽ kiểm tra giá trị nhỏ nhất của metric `HealthCheckStatus` mỗi 60 giây, kích hoạt nếu giá trị tụt dưới 1.

❻ Khi trigger nổ, nó sẽ publish một message tới SNS *topic* ở ❼.

❼ Tạo một SNS topic tên `sample-app-cloudwatch-alerts`.

Để bạn test alarm này dễ hơn, bạn cũng có thể cập nhật module `asg-sample` để tự subscribe bạn vào SNS topic, như Ví dụ 10-14.

**Ví dụ 10-14. Subscribe vào SNS topic (**[***ch10/tofu/live/asg-sample/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch10/tofu/live/asg-sample/main.tf)**)**

```hcl
resource "aws_sns_topic_subscription" "sms" {
  provider = aws.us_east_1

  topic_arn = aws_sns_topic.cloudwatch_alerts.arn  ❶
  protocol  = "email-json"  ❷

  # TODO: fill in your own email address
  endpoint  = "USERNAME@DOMAIN.COM"  ❸
}
```

Code trên làm những việc sau:

❶ Subscribe vào SNS topic bạn tạo trước đó cho CloudWatch alert.

❷ Dùng protocol `email-json`, sẽ gửi notification dưới dạng email có phần thân JSON. Thực tế hơn thì nên dùng protocol `sms` ở đây để nhận tin nhắn, nhưng cần [thêm các bước thiết lập](https://oreil.ly/__z7H) và phát sinh thêm phí, cả từ AWS lẫn nhà mạng di động. SNS cũng hỗ trợ vài protocol notification khác, như `email` (gửi notification dạng email plaintext, dễ đọc hơn, nhưng tôi gặp vấn đề subscription với nó), `http` / `https` (gửi notification tới một HTTP/HTTPS endpoint tùy ý) và `lambda` (gửi notification tới một Lambda function).

❸ Bạn cần điền địa chỉ email của mình vào đây để nhận notification.

Chạy `apply` để deploy các thay đổi này:

```bash
$ tofu apply
```

Sau một hai phút, bạn sẽ nhận email xác nhận SNS subscription. Nhớ click link trong Subscribe URL. Giờ bạn đã subscribe và alarm đã deploy, hãy xem nó có chạy không. Muốn vậy, bạn cần làm một việc thú vị: tự làm hỏng app mẫu của mình! Bạn cứ sáng tạo trong cách làm. Một lựa chọn là vào [AWS Load Balancers Console](https://oreil.ly/xcuHk), chọn ALB `sample-app`, rồi bấm Actions → “Delete load balancer”. Sau vài phút, Route 53 health check sẽ bắt đầu fail, và bạn sẽ nhận email tương tự Hình 10-8.

![Hình 10-8. Email cho thấy một alert đã nổ trong CloudWatch alarm](images/10-how-to-monitor-your-systems/fig-08.png)

*Hình 10-8. Email cho thấy một alert đã nổ trong CloudWatch alarm*

Nếu bạn thấy email có subject “ALARM: sample-app-is-down” thì chúc mừng, alert đang hoạt động! Giờ bạn đã có cách monitor phần mềm 24/7 và được báo ngay khi có gì đó sai.

> **Bắt tay vào làm**
>
> Sau đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Cấu hình các alert phức tạp hơn, kích hoạt dựa trên ngưỡng tương đối hoặc ngưỡng lịch sử.
> - Thử nghiệm các công cụ alerting khác, như Datadog hay New Relic. Chúng so với nhau ra sao?

Nếu muốn sửa alert đang thấy, bạn có thể chạy `apply` thêm lần nữa để redeploy phần hạ tầng đã phá. Nếu đã test xong, commit code mới nhất vào Git, rồi chạy `destroy` để dọn sạch mọi thứ.

## Kết luận

Giờ bạn đã thấy cách monitor hệ thống, theo chín điểm cốt lõi của chương này:

- Thêm logging xuyên suốt code để bạn nhìn thấy được những gì đang xảy ra trong hệ thống.
- Dùng log level, log formatting, nhiều logger, structured logging, rotation cho file log và log aggregation để logging hiệu quả hơn.
- Dùng metric để phát hiện vấn đề, hiểu hành vi người dùng, cải thiện hiệu năng sản phẩm và hiệu suất team, và nói rộng hơn, làm cơ chế cho phản hồi và cải tiến liên tục.
- Thu thập nhiều loại metric (availability, business, application, server, team) và xây dashboard để tập trung vào các metric quan trọng nhất với doanh nghiệp của bạn.
- Instrument code để publish structured event. Dùng công cụ observability để hiểu phần mềm đang làm gì bằng cách chạy các query ad hoc, lặp dần trên những structured event này.
- Dùng distributed tracing để trực quan hóa đường đi của request qua kiến trúc microservices của bạn.
- Dùng alert để báo cho bạn về vấn đề, nhưng chỉ khi vấn đề đó actionable, quan trọng và khẩn cấp.
- Dùng on-call rotation để xử lý alert, nhưng nhớ kiềm chế toil, thực thi error budget, đưa developer vào rotation và ghi nhận những người đã giải quyết sự cố.
- Giải quyết sự cố bằng cách lập response team, cập nhật cho stakeholder, hoàn thành SLA và SLO, và làm theo playbook. Sau mỗi sự cố, làm blameless postmortem và cập nhật thiết lập alert.

Nếu bạn bắt đầu monitoring từ con số không, việc tìm hiểu hết instrumentation và công cụ có vẻ đáng ngại, nhưng hãy nhớ bạn có thể làm dần dần. Bạn không phải monitor mọi thứ, và không cần thiết lập monitoring hoàn hảo ngay từ ngày đầu mới có được giá trị từ monitoring. Thực tế, bạn thường được lợi nhiều nhất từ vài thứ thiết lập ban đầu, rồi lợi ích giảm dần với các phương pháp cầu kỳ hơn. Hãy bắt đầu nhỏ, có lẽ bằng cách thêm logging cơ bản và theo dõi một nhúm metric (ví dụ availability metric cộng four golden signals), rồi thêm dần khi scale.

Tôi cũng khuyên nên đặc biệt rộng tay với structured logging (miễn là dùng nhiều logger và log level) và với structured event. Instrument code bằng chúng tương đối rẻ, và bạn sẽ ngạc nhiên khi thấy dữ liệu này thường xuyên có ích cho debug và phân tích. Tôi hiếm khi thấy mình có quá nhiều dữ liệu monitoring, nhưng đã từng tuyệt vọng ước gì có thêm dữ liệu log và event để làm việc sau nhiều giờ cố debug một vấn đề gai góc.

Đến điểm này trong sách, bạn đã học gần như mọi kiến thức cơ bản về DevOps và software delivery như hiện nay. Giờ hãy sang Chương 11 để hình dung chúng có thể trông ra sao trong tương lai.

**Chú thích**

[1] Xem [“Data Driven Products Now!”](https://oreil.ly/JR_ng) của Dan McKinley để đọc một bài viết rất hay về data-driven product development.
