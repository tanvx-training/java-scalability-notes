# Chương 1. Cách deploy ứng dụng của bạn

Trong Lời tựa, bạn đã đọc rằng DevOps gồm hàng chục khái niệm. Nhưng gần như mọi thứ luôn bắt đầu chỉ bằng một câu hỏi: “Tôi viết xong một ứng dụng rồi. Giờ làm gì?”

Bạn và nhóm của mình đã bỏ ra nhiều tháng để hoàn thiện một ứng dụng. Bạn đã chọn ngôn ngữ lập trình, hiện thực backend, thiết kế và xây dựng giao diện người dùng (UI), và cuối cùng cũng đến lúc đưa ứng dụng đến với người dùng thật. Cụ thể thì bạn làm việc đó bằng cách nào?

Ở đây có rất nhiều câu hỏi cần giải đáp. Nên dùng AWS hay Azure? (Còn Heroku hay Vercel thì sao?) Bạn cần một server hay nhiều server? (Hay serverless?) Có cần dùng Docker không? (Hay Kubernetes?) Có cần VPC không? (Hay VPN?) Làm sao để có domain name? (Còn TLS certificate thì sao?) Thiết lập database thế nào cho đúng? (Và backup nó ra sao?) Sao ứng dụng kia lại crash? Sao chẳng có gì chạy được cả? Sao chuyện này khó thế?

Được rồi, bình tĩnh nào. Hít một hơi thật sâu. Nếu bạn mới làm quen với software delivery — cả sự nghiệp của bạn là lập trình viên ứng dụng, hoặc bạn mới bắt đầu làm operations — thì mọi thứ có thể gây choáng ngợp, và bạn dễ mắc kẹt trong trạng thái phân tích quá mức (analysis paralysis). Cuốn sách này ra đời để giúp bạn. Tôi sẽ cùng bạn đi qua từng câu hỏi trên — và nhiều câu hỏi khác mà bạn chưa nghĩ tới — rồi giúp bạn tìm ra lời giải, từng bước một.

Bước đầu tiên là deploy ứng dụng lên một server và làm cho nó chạy theo cách đơn giản nhất có thể. Trong chương này, bạn sẽ làm các ví dụ deploy cùng một ứng dụng trên máy tính của chính bạn, trên Render (một platform as a service) và trên AWS (một infrastructure as a service). Sau đó, bạn sẽ thấy cách phát triển dần deployment cơ bản ấy khi công ty lớn lên.

Không dài dòng nữa, hãy bắt tay ngay vào việc deploy vài ứng dụng!

## Ví dụ: Deploy ứng dụng mẫu trên máy cục bộ

Nơi đầu tiên bạn phải deploy được một ứng dụng bất kỳ là ở local, trên máy tính của chính bạn. Thông thường đây cũng là cách bạn xây dựng ứng dụng ngay từ đầu: viết và chạy code ở local cho đến khi nó hoạt động. Cách deploy ứng dụng ở local tùy thuộc vào công nghệ. Xuyên suốt cuốn sách, bạn sẽ dùng một ứng dụng mẫu [Node.js](https://nodejs.org/) đơn giản.

> **Mã ví dụ**
>
> Xin nhắc lại, bạn có thể tìm thấy toàn bộ code ví dụ trong [repo của sách trên GitHub](https://github.com/brikis98/devops-book).

Hãy tạo một thư mục mới trên máy, chẳng hạn đặt tên là *fundamentals-of-devops*, để chứa code cho các ví dụ bạn sẽ chạy trong suốt cuốn sách. Bạn có thể chạy các lệnh sau trong terminal để tạo thư mục và chuyển vào đó:

```bash
$ mkdir fundamentals-of-devops
$ cd fundamentals-of-devops
```

Trong thư mục đó, tạo các thư mục con mới cho chương này và cho ứng dụng mẫu:

```bash
$ mkdir -p ch1/sample-app
$ cd ch1/sample-app
```

Ứng dụng mẫu bạn sẽ dùng là một ứng dụng Node.js “Hello, World” tối giản, viết bằng JavaScript. Bạn không cần biết nhiều về JavaScript để hiểu nó. Một điểm hay khi bắt đầu với Node.js là toàn bộ code của một web app đơn giản nằm gọn trong một file duy nhất dài khoảng 10 dòng. Trong thư mục *sample-app*, tạo một file tên *app.js* với nội dung như Ví dụ 1-1.

**Ví dụ 1-1. Ứng dụng mẫu Node.js “Hello, World” (**[***ch1/sample-app/app.js***](https://github.com/brikis98/devops-book/blob/1.0.0/ch1/sample-app/app.js)**)**

```javascript
const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello, World!\n');  ❶
});

const port = process.env.PORT || 8080;  ❷
server.listen(port,() => {
  console.log(`Listening on port ${port}`);
});
```

Ứng dụng “Hello, World” này làm những việc sau:

❶ Phản hồi mọi request bằng status code 200 và đoạn text `Hello, World!`.

❷ Lắng nghe request trên port number được chỉ định qua biến môi trường `PORT`; nếu `PORT` không được đặt thì mặc định dùng port 8080.

Để chạy ứng dụng, trước hết bạn phải [cài đặt Node.js](https://nodejs.org/en/download) (phiên bản tối thiểu 21). Sau đó, bạn khởi động ứng dụng bằng `node app.js`:

```bash
$ node app.js
Listening on port 8080
```

Tiếp theo, mở *http://localhost:8080* trong trình duyệt, bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, bạn đang chạy ứng dụng ở local! Đó là một khởi đầu tuyệt vời, nhưng nếu muốn đưa ứng dụng đến với người dùng, bạn sẽ cần chạy nó trên một server, như trình bày tiếp theo.

## Deploy ứng dụng lên server

Khi bạn chạy một ứng dụng trên máy tính của mình, nó chỉ truy cập được qua *localhost*, một hostname được cấu hình trỏ tới *loopback network interface*, nghĩa là nó bỏ qua mọi network interface thật, và *chỉ* truy cập được từ chính máy của bạn chứ không phải từ thế giới bên ngoài. Đây là chủ ý thiết kế và phần lớn là điều tốt, vì cách bạn chạy ứng dụng trên máy cá nhân để phát triển và kiểm thử *không phải* là cách nên chạy khi muốn đưa nó ra cho người ngoài.

> **Điểm cốt lõi 1**
>
> Đừng bao giờ đưa các ứng dụng đang chạy trên máy tính cá nhân ra thế giới bên ngoài.

Thay vào đó, nếu định đưa ứng dụng ra thế giới bên ngoài, bạn nên chạy nó trên server. *Server* là máy tính được thiết kế chuyên để chạy ứng dụng và đưa các ứng dụng đó ra bên ngoài. Server và máy tính cá nhân khác nhau ở nhiều điểm, trong đó có:

- **Security**: Phần lớn server chạy một OS đã được tinh gọn và được *hardened* (gia cố) để chống tấn công (ví dụ firewall, công cụ ngăn chặn xâm nhập, giám sát tính toàn vẹn file). Máy tính cá nhân của bạn có đủ thứ phần mềm thừa (bất kỳ cái nào trong đó cũng có thể chứa lỗ hổng) và không được hardened.
- **Availability**: Phần lớn server được thiết kế để chạy liên tục và có nguồn điện dự phòng. Máy tính cá nhân của bạn có thể tắt bất cứ lúc nào.
- **Performance**: Phần lớn server chỉ chạy các ứng dụng đặt trên đó. Còn máy cá nhân thì bạn dùng cho cả những việc khác (ví dụ viết code, lướt web), có thể ảnh hưởng tới hiệu năng của ứng dụng.
- **Collaboration**: Phần lớn ứng dụng do cả nhóm cùng làm, và trong khi các developer khác không có (và không nên có) quyền truy cập máy tính cá nhân của bạn, server thường được thiết kế cho cả nhóm cùng truy cập.

Vì những lý do đó, hãy luôn dùng server để chạy ứng dụng production. Nhìn chung, bạn có hai cách để có server (hai lựa chọn để *host* ứng dụng):

- Bạn có thể tự mua và thiết lập server của riêng mình (on premises).
- Bạn có thể thuê server của người khác (cloud).

Chúng ta sẽ lần lượt bàn về từng cách.

### Hosting on-prem và trên cloud

Cách truyền thống để chạy phần mềm là mua server rồi thiết lập *on premises* (gọi tắt là *on prem*), tại một địa điểm do bạn sở hữu. Khi mới bắt đầu, địa điểm đó có thể chỉ đơn giản là một cái tủ trong văn phòng, nhưng khi công ty lớn lên, nhu cầu tính toán cũng tăng theo, và cuối cùng bạn cần một *data center*, với đầy đủ thiết bị cần thiết (ví dụ rack, server, ổ cứng, hệ thống làm mát) và nhân sự (ví dụ thợ điện, quản trị mạng, bảo vệ). Vì vậy, suốt nhiều thập kỷ, muốn xây dựng một công ty phần mềm, bạn còn phải đầu tư khá nhiều vào phần cứng.

Điều này bắt đầu thay đổi vào năm 2006 khi Amazon Web Services (AWS) ra đời — *cloud computing platform* đầu tiên (gọi tắt là *cloud*), cho phép bạn thuê server thông qua một giao diện phần mềm, bằng vài cú click (bạn sẽ làm trong chương này) hoặc vài dòng code (bạn sẽ làm ở Chương 2). Sự chuyển dịch sâu sắc này giúp bạn khởi chạy trong vài phút thay vì vài tháng, với chi phí vài cent (thậm chí miễn phí) thay vì hàng nghìn đô la.

Có hai loại dịch vụ cloud chính: *infrastructure as a service* (IaaS), cho bạn quyền truy cập các tài nguyên tính toán cấp thấp (server, ổ cứng, mạng) và để bạn tự ghép chúng lại thành một quy trình software delivery; và *platform as a service* (PaaS), cho bạn quyền dùng các primitive cấp cao hơn, kèm theo một quy trình software delivery đã định sẵn theo quan điểm riêng (opinionated). Để cảm nhận sự khác biệt, bạn sẽ dùng một PaaS ở mục kế tiếp và một IaaS ở mục sau đó.

### Ví dụ: Deploy ứng dụng qua PaaS (Render)

Các nhà cung cấp PaaS phổ biến gồm Heroku, Render, Fly.io và Vercel (website của sách có [danh sách đầy đủ](https://oreil.ly/ckLVg)). Heroku là một trong những nhà cung cấp PaaS đầu tiên, và từng là lựa chọn ưa thích của tôi, nhưng họ đã ngừng free tier vào năm 2022. Vì vậy, trong các ví dụ của sách, bạn sẽ dùng Render, nơi có [Hobby tier miễn phí](https://render.com/pricing) và hỗ trợ chạy ứng dụng bằng nhiều ngôn ngữ và framework (trong đó có Node.js) mà không cần thiết lập build system hay framework (những chủ đề bạn sẽ học ở phần sau). Render cũng có tiếng tốt trong cộng đồng và thường được xem là người kế thừa tinh thần của Heroku. Để deploy ứng dụng mẫu bằng Render, hãy làm theo các bước sau:

#### Bước 1: Đăng ký tài khoản Render

Tạo tài khoản mới tại [*render.com*](https://render.com/).

#### Bước 2: Deploy một web service mới

Vào [Render Dashboard](https://dashboard.render.com/) và click nút Deploy a Web Service. Ở trang tiếp theo, chọn tab Public Git Repository và nhập URL repo của sách, *https://github.com/brikis98/devops-book*, như Hình 1-1. Repo này chứa code Node.js ở Ví dụ 1-1 trong thư mục *ch1/sample-app*, nên bạn có thể deploy ứng dụng mà không cần tạo repo GitHub riêng.

![Hình 1-1. Dùng repo code mẫu của sách để tạo web service trên Render](images/01-how-to-deploy-your-app/fig-01.png)

*Hình 1-1. Dùng repo code mẫu của sách để tạo web service trên Render*

Click nút Connect, rồi cấu hình web service như Bảng 1-1.

**Bảng 1-1. Các giá trị cấu hình cho web service trên Render**

| **Cấu hình** | **Giá trị** |
|---|---|
| Name | sample-app |
| Language | Node |
| Root Directory | *ch1/sample-app* |
| Build Command | `# (no build command)` |
| Start Command | `node app.js` |
| Instance Type | Free |

Giữ nguyên giá trị mặc định cho các thiết lập còn lại (ví dụ Project, Branch, Region) và click nút Deploy Web Service ở cuối trang để bắt đầu deployment.

#### Bước 3: Kiểm thử ứng dụng

Như Hình 1-2, sau vài phút, log deployment sẽ hiện nội dung kiểu như `Your service is live`.

![Hình 1-2. Một deployment đã hoàn tất trên Render](images/01-how-to-deploy-your-app/fig-02.png)

*Hình 1-2. Một deployment đã hoàn tất trên Render*

Ở góc trên bên trái trang, bạn sẽ thấy một URL được sinh ngẫu nhiên cho ứng dụng, có dạng `https://<NAME>.onrender.com`. Mở URL này, bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, chỉ sau vài bước, giờ bạn đã có một ứng dụng chạy trên server!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Click tab Scale để đổi số lượng server chạy ứng dụng.
> - Click tab Logs để xem log của ứng dụng.
> - Click tab Metrics để xem metric của ứng dụng.

Khi đã thử nghiệm xong với Render, hãy undeploy ứng dụng bằng cách click tab Settings, cuộn xuống cuối và click nút Delete Web Service.

Dùng PaaS thường có nghĩa là bạn không chỉ có server mà còn có sẵn rất nhiều chức năng mạnh: scale ra nhiều server, domain name (`<NAME>.onrender.com`), mã hóa (URL HTTPS), monitoring (log và metric), và hơn thế nữa. Đó là sức mạnh của PaaS: chỉ trong vài phút, một PaaS tốt có thể lo giúp bạn rất nhiều mối bận tâm về software delivery. Giống như phép màu vậy. Và đó là điểm mạnh lớn nhất của PaaS: nó cứ thế chạy được.

Trừ khi nó không chạy. Khi đó, chính phép màu ấy lại trở thành điểm yếu lớn nhất của PaaS. Theo thiết kế, với PaaS, gần như mọi thứ diễn ra phía sau hậu trường, nên nếu có gì đó không hoạt động thì việc debug hay sửa có thể rất khó. Hơn nữa, để tạo ra phép màu đó, phần lớn các PaaS đặt ra giới hạn về những gì bạn có thể deploy, loại ứng dụng nào được chạy, bạn có quyền truy cập phần cứng bên dưới tới mức nào, có những loại phần cứng nào, v.v. Nếu PaaS không hỗ trợ — nếu command-line interface (CLI) hay UI của PaaS không cung cấp khả năng làm điều bạn cần — thì thường bạn không thể làm được.

Vì thế, nhiều dự án khởi đầu trên PaaS, nhưng nếu đủ lớn và cần nhiều quyền kiểm soát hơn thì cuối cùng sẽ chuyển sang IaaS.

### Ví dụ: Deploy ứng dụng qua IaaS (AWS)

Nhìn chung, không gian IaaS chia thành ba nhóm:

- **Virtual private server**: Một số công ty chủ yếu tập trung cung cấp *virtual private server* (VPS) với giá rẻ nhất có thể. Họ có thể có thêm vài tính năng khác (ví dụ networking, storage), nhưng lý do chính để chọn họ là bạn chỉ muốn một thứ thay cho việc tự lắp server vào rack, và thích để người khác làm việc đó rồi cấp quyền truy cập cho mình. Một số tên tuổi lớn trong mảng này là Hetzner, DigitalOcean, Vultr và Akamai Connected Cloud (website của sách có [danh sách đầy đủ](https://oreil.ly/kw53X)).
- **Content delivery network**: Một số công ty khác chủ yếu tập trung vào *content delivery network* (CDN), tức là các server phân tán khắp thế giới, thường dùng để phục vụ và cache nội dung. Họ cũng có thể có thêm vài tính năng (ví dụ chống tấn công), nhưng lý do chính để chọn họ là người dùng của bạn phân tán về địa lý, và bạn cần một cách nhanh, đáng tin cậy để phục vụ nội dung cho họ với latency thấp. Bạn sẽ học đầy đủ về CDN ở Chương 9.
- **Cloud provider**: Cuối cùng, một số ít công ty lớn cố gắng cung cấp giải pháp cloud đa dụng với mọi thứ: VPS, CDN, container, serverless, lưu trữ dữ liệu, lưu trữ file, machine learning, xử lý ngôn ngữ tự nhiên, edge computing, và nhiều nữa. Các tên tuổi lớn ở đây gồm AWS, Google Cloud và Microsoft Azure ([danh sách đầy đủ](https://oreil.ly/lcNwS)).

Nói chung, các nhà cung cấp VPS và CDN là chuyên gia trong lĩnh vực của mình, nên ở những lĩnh vực đó, họ thường vượt một cloud provider đa dụng về tính năng, giá và trải nghiệm người dùng. Ví dụ, VPS của Hetzner thường nhanh hơn, rẻ hơn và ở vài khía cạnh dễ dùng hơn VPS của AWS. Vậy nên nếu bạn *chỉ* cần đúng những thứ đó, hãy chọn nhà chuyên môn. Tuy nhiên, nếu bạn xây dựng hạ tầng cho cả một công ty, kiến trúc của bạn thường cần nhiều loại hạ tầng, và các cloud provider đa dụng thường phù hợp hơn, vì họ là nơi đáp ứng mọi nhu cầu của bạn tại một chỗ. Trong các ví dụ của sách, IaaS provider bạn dùng sẽ là AWS, nơi có [free tier](https://aws.amazon.com/free) và cung cấp một loạt dịch vụ cloud đáng tin cậy, scale được (server, serverless, container, database, load balancer, v.v.), nên bạn có thể dùng nó cho phần lớn ví dụ. Ngoài ra, AWS được công nhận rộng rãi là cloud provider dẫn đầu — nắm [31% thị phần](https://oreil.ly/96Lg3) và đứng đầu [Gartner Magic Quadrant](https://oreil.ly/ZdSNn) suốt 13 năm qua — nên nhiều khả năng bạn sẽ dùng nó trong công việc.

> **Cần có tài khoản AWS để tiếp tục!**
>
> Sách có các ví dụ deploy lên AWS. Để chạy chúng, bạn cần một tài khoản AWS mà bạn có thể xác thực vào với quyền administrator. Nếu bạn chưa có tài khoản AWS, hoặc không biết cách xác thực, hãy xem hướng dẫn [“How to Authenticate to AWS with IAM Identity Center”](https://oreil.ly/Lqhly) trên website của sách để học cách tạo tài khoản AWS (miễn phí), tạo user account với đủ quyền, và xác thực vào AWS trên cả web lẫn command line.

Để deploy ứng dụng mẫu lên AWS, hãy làm theo các bước sau:

#### Bước 1: Chọn AWS region

AWS có data center khắp thế giới, được nhóm thành các region và availability zone. Một *AWS region* là một khu vực địa lý riêng biệt, ví dụ `us-east-2` (Ohio), `eu-west-1` (Ireland) và `ap-southeast-2` (Sydney). Trong mỗi region có nhiều data center cô lập gọi là *availability zone* (AZ), ví dụ `us-east-2a`, `us-east-2b`, v.v. Gần như mọi ví dụ trong sách đều dùng region `us-east-2` (Ohio), nên bạn hãy vào [AWS Console](https://console.aws.amazon.com/), ở góc trên bên phải, chọn `us-east-2` làm region sử dụng, như Hình 1-3. Bạn thậm chí nên [cấu hình `us-east-2` làm region mặc định](https://oreil.ly/rybxa), để không vô tình rơi vào region khác. Tôi đã dùng AWS hơn mười năm, và nếu không làm vậy, tôi vẫn vô tình vào nhầm region.

![Hình 1-3. Chọn us-east-2 (Ohio) làm AWS region](images/01-how-to-deploy-your-app/fig-03.png)

*Hình 1-3. Chọn us-east-2 (Ohio) làm AWS region*

#### Bước 2: Deploy một EC2 instance

Để deploy một server trên AWS, gọi là *Amazon Elastic Compute Cloud (EC2) instance*, hãy vào [EC2 Console](https://oreil.ly/lCa8Q) và click nút “Launch instance”. Bạn sẽ tới trang cấu hình EC2 instance, như Hình 1-4.

![Hình 1-4. Cấu hình tên và AMI cho EC2 instance](images/01-how-to-deploy-your-app/fig-04.png)

*Hình 1-4. Cấu hình tên và AMI cho EC2 instance*

Điền tên cho instance, chẳng hạn “sample-app”. Bên dưới, bạn cần chọn *Amazon Machine Image* (AMI), quy định OS và các phần mềm khác sẽ được cài (bạn sẽ tìm hiểu thêm về machine image ở Chương 2). Tạm thời cứ giữ mặc định, thường là Amazon Linux.

#### Bước 3: Cấu hình EC2 instance

Cấu hình instance type và key pair, như Hình 1-5.

![Hình 1-5. Cấu hình instance type và key pair cho EC2 instance](images/01-how-to-deploy-your-app/fig-05.png)

*Hình 1-5. Cấu hình instance type và key pair cho EC2 instance*

*Instance type* quy định loại server sẽ dùng: tức là CPU, bộ nhớ, ổ cứng, v.v. ra sao. Với bài thử nhanh này, bạn có thể dùng mặc định, thường là `t2.micro` hoặc `t3.micro`, những instance nhỏ (1 CPU, 1 GB bộ nhớ) thuộc AWS free tier. *Key pair* dùng để kết nối tới EC2 instance qua Secure Shell (SSH), chủ đề bạn sẽ học thêm ở Chương 7. Ví dụ này không dùng SSH, nên hãy chọn “Proceed without a key pair”.

#### Bước 4: Cấu hình network settings

Cuộn xuống phần network settings, như Hình 1-6. Bạn sẽ học về networking ở Chương 7. Hiện tại, có thể để phần lớn thiết lập ở mặc định: Network đặt là default VPC của bạn (trong Hình 1-6, default VPC của tôi có ID `vpc-deb90eb6`, nhưng ID của bạn sẽ khác), Subnet đặt là “No preference”, và “Auto-assign public IP” đặt là Enable. Thứ duy nhất bạn cần đổi là thiết lập “Firewall (security groups)”: chọn radio button “Create security group”, bỏ chọn checkbox “Allow SSH traffic from”, và chọn checkbox “Allow HTTP traffic from the internet”, như Hình 1-6. Mặc định, EC2 instance có firewall, gọi là *security group*, không cho bất kỳ network traffic nào vào hay ra. Cho phép HTTP traffic tức là bảo security group cho phép TCP traffic đi vào trên port 80 để ứng dụng mẫu nhận được request.

![Hình 1-6. Cấu hình network settings cho EC2 instance](images/01-how-to-deploy-your-app/fig-06.png)

*Hình 1-6. Cấu hình network settings cho EC2 instance*

#### Bước 5: Cấu hình advanced details

Mở mục “Advanced details” và cuộn xuống “User data”, như Hình 1-7.

![Hình 1-7. Cấu hình user data cho EC2 instance](images/01-how-to-deploy-your-app/fig-07.png)

*Hình 1-7. Cấu hình user data cho EC2 instance*

*User data* là một script mà EC2 instance sẽ thực thi trong lần boot đầu tiên. Copy và dán script ở Ví dụ 1-2 vào ô user data. Bạn cũng nên lưu một bản script này vào *ch1/ec2-user-data-script/user-data.sh* để dùng lại sau.

**Ví dụ 1-2. User data script (**[***ch1/ec2-user-data-script/user-data.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch1/ec2-user-data-script/user-data.sh)**)**

```bash
#!/usr/bin/env bash

set -e
```

```bash
tee /etc/yum.repos.d/nodesource-nodejs.repo > /dev/null <<EOF   # ❶
[nodesource-nodejs]
baseurl=https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64
gpgkey=https://rpm.nodesource.com/gpgkey/ns-operations-public.key
EOF
yum install -y nodejs

tee app.js > /dev/null << "EOF"   # ❷
const http = require('http');
```

```javascript
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello, World!\n');
});
```

```bash
const port = process.env.PORT || 80;   // ❸
server.listen(port,() => {
  console.log(`Listening on port ${port}`);
});
EOF

nohup node app.js &   # ❹
```

User data script này sẽ làm những việc sau khi EC2 instance boot:

❶ Thêm NodeSource repo vào `yum` (baseurl `https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64`, gpgkey `https://rpm.nodesource.com/gpgkey/ns-operations-public.key`) và dùng các repo đó để cài Node.js.

❷ Ghi code của ứng dụng mẫu vào file tên *app.js*. Đây chính là code Node.js bạn đã thấy ở đầu chương, chỉ khác một điểm, mô tả ở ❸.

❸ Khác biệt duy nhất so với code ứng dụng mẫu trước đó là code này mặc định lắng nghe trên port 80 thay vì 8080, vì đó là port bạn đã mở trong security group.

❹ Chạy ứng dụng bằng `node app.js`, giống như bạn đã làm trên máy mình. Lưu ý việc dùng dấu ampersand (`&`), giúp chạy ứng dụng ở background để nó không chặn user data script kết thúc, và `nohup` (“no hangup”), đảm bảo ứng dụng vẫn tiếp tục chạy kể cả sau khi user data script thoát và phiên terminal kết thúc.

> **Coi chừng rắn: các ví dụ này có nhiều vấn đề**
>
> Cách dùng user data trình bày ở đây có vài hạn chế, như giải thích trong Bảng 1-2.

**Bảng 1-2. Các vấn đề của ví dụ đơn giản hóa**

| **Vấn đề** | **Ứng dụng ví dụ đang làm gì** | **Bạn nên làm gì** |
|---|---|---|
| Root user | User data script chạy dưới quyền root user, nên ứng dụng Node.js cũng sẽ chạy dưới quyền root. | Chạy ứng dụng bằng một OS user riêng với quyền hạn chế. |
| Port 80 | Ứng dụng lắng nghe trên port 80, vốn đòi hỏi quyền root user. | Cho ứng dụng lắng nghe trên port lớn hơn 1024. |
| Giới hạn của user data | User data script bị giới hạn 16 KB, nên không phải cách tốt để cấu hình ứng dụng. | Dùng công cụ configuration management hoặc server templating. |
| Giám sát process | Không có gì khởi động lại ứng dụng nếu nó crash hoặc server reboot. | Dùng process supervisor để giám sát ứng dụng. |
| Đặc thù Node.js | Chạy một process Node.js (dùng một CPU core), ở development mode. | Chạy một process Node.js cho mỗi CPU core, ở production mode. |

> Dùng cách đơn giản, không an toàn này làm bước đầu để học thì được, nhưng đừng dùng nó trong production. Bạn sẽ thấy cách giải quyết tất cả các hạn chế này ở Chương 3.

#### Bước 6: Launch EC2 instance

Để mọi thiết lập còn lại ở mặc định và click “Launch instance”. Sau khi EC2 instance được launch, bạn sẽ thấy ID của nó trên trang (dạng như `i-05565e469650271b6`). Click vào ID để tới trang EC2 instances, nơi bạn thấy EC2 instance của mình đang boot. Khi boot xong (instance state chuyển từ Pending sang Running), thường mất 1–2 phút, hãy click vào dòng instance của bạn. Trong khung trượt hiện lên ở cuối trang, bạn sẽ thấy thêm chi tiết về EC2 instance, gồm cả địa chỉ public IP, như Hình 1-8.

![Hình 1-8. Tìm địa chỉ public IP của EC2 instance](images/01-how-to-deploy-your-app/fig-08.png)

*Hình 1-8. Tìm địa chỉ public IP của EC2 instance*

Copy địa chỉ IP đó, mở `http://<IP>` trong trình duyệt (lưu ý: bạn phải thực sự gõ phần *http://* vào trình duyệt, nếu không trình duyệt có thể mặc định thử *https://*, và cách đó sẽ *không* hoạt động), bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, giờ bạn đã có ứng dụng chạy trên một server trong AWS!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Thử restart EC2 instance. Sau khi reboot, *sample-app* có còn chạy không? Nếu không thì vì sao?
> - Tìm CloudWatch trong AWS Console và dùng nó để xem log và metric của EC2 instance. So với monitoring bạn có ở Render thì thế nào?

Khi đã thử nghiệm xong với AWS, bạn nên undeploy ứng dụng bằng cách chọn EC2 instance, click “Instance state”, rồi chọn “Terminate instance” trong menu thả xuống, như Hình 1-9. Việc này đảm bảo tài khoản của bạn không bắt đầu phát sinh các khoản phí ngoài ý muốn.

![Hình 1-9. Nhớ terminate EC2 instance sau khi thử nghiệm xong](images/01-how-to-deploy-your-app/fig-09.png)

*Hình 1-9. Nhớ terminate EC2 instance sau khi thử nghiệm xong*

Với IaaS, thấy gì được nấy: đó chỉ là một server đơn lẻ. Khác với PaaS, bạn không có sẵn nhiều server, domain name và kết nối mã hóa. Cái bạn có là quyền truy cập mọi primitive cấp thấp, nên bạn có thể tự xây dựng tất cả các phần đó của quy trình software delivery, như trình bày trong phần còn lại của sách. Đó vừa là điểm mạnh vừa là điểm yếu lớn nhất của IaaS: bạn có nhiều quyền kiểm soát và khả năng quan sát hơn, nên ít giới hạn hơn, tùy chỉnh được nhiều hơn và đáp ứng được nhiều yêu cầu hơn; nhưng cũng vì thế mà tốn công hơn nhiều so với dùng PaaS.

Giờ bạn đã thấy vài lựa chọn deployment, vậy chúng so với nhau ra sao? Đó là trọng tâm của mục tiếp theo.

## So sánh các lựa chọn deployment

Bạn đã thấy vài lựa chọn để host ứng dụng: có thể chọn on prem hoặc cloud, và nếu chọn cloud thì có thể chọn IaaS hoặc PaaS. Mục này so sánh các lựa chọn đó, bắt đầu với on prem so với cloud, sau đó là IaaS so với PaaS.

### On prem so với cloud

Khi nào nên chọn on prem, khi nào nên dùng cloud? Để bắt đầu trả lời, hãy xem những lý do chính để chọn cloud.

#### Khi nào nên chọn cloud

Nếu bạn khởi động một thứ mới, trong đa số trường hợp nên chọn cloud. Dưới đây chỉ là vài lợi thế:

- **Elasticity và pay as you go**: Với on prem, bạn trả trước cho dung lượng có thể không dùng tới; ví dụ, nếu phần lớn thời gian bạn cần 10 server nhưng dự đoán có đợt traffic tăng vọt, bạn có thể phải mua 50 server. Cloud tính giá *pay-as-you-go* (dùng tới đâu trả tới đó), ban đầu rẻ hoặc miễn phí, chỉ tăng theo mức sử dụng, và cho phép bạn scale một cách *elastic*; ví dụ, phần lớn thời gian bạn trả cho 10 server, chỉ trả cho 50 server trong lúc traffic tăng vọt.
- **Tốc độ**: Có phần cứng mới mất vài tuần với on prem nhưng chỉ vài phút với cloud.
- **Bảo trì và chuyên môn**: Data center đòi hỏi nhiều chuyên môn (về phần cứng, làm mát, nguồn điện) và công bảo trì (thay thiết bị hỏng hoặc lỗi thời), tất cả cloud đều lo cho bạn.
- **Managed service**: Với cloud, bạn không chỉ có server mà còn có các dịch vụ như managed database, load balancer, file store, networking, analytics và machine learning.
- **Security**: Dù có quan niệm sai lầm rằng on prem an toàn hơn, những data center an toàn nhất thế giới thuộc về các cloud provider; ví dụ, AWS tuân thủ [143 tiêu chuẩn bảo mật](https://aws.amazon.com/compliance) (ví dụ PCI DSS, HIPAA và NIST 800-171) và có hàng chục [đợt audit và chứng nhận của bên thứ ba](https://oreil.ly/GpSvO) (ví dụ SOC, ISO và FedRAMP).
- **Phủ sóng toàn cầu**: Cloud cho bạn truy cập tức thì hàng chục data center trên khắp thế giới.
- **Quy mô**: Các cloud provider lớn có thể đầu tư vào data center nhiều hơn gần như bất kỳ ai. Ví dụ, AWS thu về [107 tỷ đô la](https://oreil.ly/37YWa) trong năm 2024 — và vẫn đang tăng.

Vì tất cả những lý do này, cloud là lựa chọn mặc định trên thực tế của phần lớn startup mới, cũng như các dự án mới ở nhiều công ty lâu năm.

> **Điểm cốt lõi 2**
>
> Ngày nay, dùng cloud nên là lựa chọn *mặc định* của bạn cho phần lớn deployment mới.

Với ngần ấy lợi thế của cloud, liệu có lúc nào dùng on prem là hợp lý?

#### Khi nào nên chọn on prem

Tự vận hành server là lựa chọn tốt hơn trong các trường hợp sau:

- **Bạn đã có sẵn hạ tầng on-prem**: Nếu công ty đã có data center riêng và chúng đang hoạt động tốt, hãy tiếp tục dùng! Không hỏng thì đừng sửa.
- **Bạn có usage pattern phù hợp với on prem hơn**: Một số usage pattern có thể hợp với on prem hơn — chẳng hạn mức sử dụng ổn định, dễ dự đoán, không hưởng lợi từ elasticity (xem ví dụ [Basecamp](https://oreil.ly/_WJSS)) hoặc mức sử dụng cần nhiều bandwidth (bandwidth trên cloud có thể đắt).
- **Bạn có yêu cầu compliance phù hợp với on prem hơn**: Bạn có thể thấy một số tiêu chuẩn compliance, quy định, luật, auditor và khách hàng chưa thích nghi với cloud, nên tùy ngành và sản phẩm, on prem có thể phù hợp hơn.
- **Bạn cần kiểm soát giá nhiều hơn**: Mặc dù cạnh tranh giữa các cloud vendor lớn trước nay đã kéo giá xuống, thỉnh thoảng vẫn có vendor đột ngột tăng giá.[1] Một cách giảm rủi ro này là chọn cloud vendor có lịch sử giá tốt và thương lượng hợp đồng dài hạn. Cách khác là tránh hẳn cloud và dùng on prem. Cách duy nhất tôi không khuyến nghị là dùng cloud nhưng cố tránh “lock-in”, như mô tả trong sidebar “Huyền thoại về cloud vendor lock-in” dưới đây.

> **Huyền thoại về cloud vendor lock-in**
>
> Nhiều công ty lo ngại *vendor lock-in*, tức là cloud vendor đột ngột tăng giá mà bạn không làm gì được, vì di chuyển toàn bộ hạ tầng quá tốn kém. Một quan niệm dai dẳng cho rằng cách tránh lock-in kiểu này là chỉ dùng *dịch vụ phổ thông* (generic, ví dụ virtual server) và tránh mọi *dịch vụ độc quyền* (proprietary) của cloud vendor (ví dụ managed database, file store, công cụ machine learning), nhờ đó sẽ “dễ” chuyển sang dịch vụ phổ thông của vendor khác. Trong đa số trường hợp, làm vậy chỉ phí thời gian.
>
> Nếu chỉ dùng dịch vụ phổ thông, rốt cuộc bạn sẽ phải tự tạo các phiên bản riêng của những dịch vụ độc quyền, nên deployment ban đầu sẽ mất thêm *x* tháng. Nếu sau này phải di chuyển, về lý thuyết bạn không phải viết lại code để làm việc với dịch vụ độc quyền của vendor mới, có thể giúp bạn tiết kiệm *y* tháng, và trong trường hợp tốt nhất, *y > x*. Tuy nhiên trên thực tế, dùng dịch vụ độc quyền giúp bạn launch nhanh hơn đáng kể (*x* lớn), và bạn thường phải thay đổi lớn đối với bộ công cụ tự chế để nó chạy được ở môi trường deployment khác (*y* nhỏ), nên may lắm thì bạn hòa vốn (*y = x*).
>
> Như vậy, bạn đang trả trước một cái giá cao hơn *x* được đảm bảo chắc chắn để *có thể* tiết kiệm thời gian *y* về sau, thường là một trade-off tệ (*expected value* thấp hơn, nói theo ngôn ngữ xác suất). Trừ khi bạn di chuyển nhiều lần, thông thường bạn nên chọn công cụ tốt nhất hiện có (ví dụ, nếu deploy lên cloud thì dùng các dịch vụ độc quyền của cloud vendor) và đưa hệ thống vào hoạt động nhanh nhất có thể.

Cũng cần nói rằng không nhất thiết phải là cloud đối lại on prem; có thể là cloud *và* on prem, như trình bày tiếp theo.

#### Khi nào nên chọn hybrid

Trong deployment kiểu *hybrid*, bạn dùng kết hợp cloud và on-prem. Các use case phổ biến nhất là:

- **Di chuyển một phần lên cloud**: Một số công ty chuyển một phần ứng dụng (gồm mọi ứng dụng mới) lên cloud, nhưng giữ một số ứng dụng on prem, tạm thời (vì di chuyển toàn bộ có thể mất nhiều năm) hoặc vĩnh viễn (một số ứng dụng không đáng chi phí di chuyển).
- **Đúng công cụ cho đúng việc**: Bạn có thể chọn dùng cloud khi nó phù hợp (ví dụ ứng dụng cần elasticity) và dùng on prem khi nó phù hợp (ví dụ ứng dụng có pattern traffic ổn định). Dùng đúng công cụ cho đúng việc!

Mục tiêu của tôi là giúp bạn thử các ví dụ trong sách nhanh và rẻ nhất có thể, nên cloud là công cụ đúng cho việc này. Vì vậy, dù các khái niệm nền tảng áp dụng cho cả cloud lẫn on prem, phần lớn ví dụ trong sách dùng cloud. Và nếu đã dùng cloud, bạn cần biết khi nào dùng IaaS, khi nào dùng PaaS.

### IaaS so với PaaS

Nếu bạn dùng cloud, khi nào nên chọn IaaS, khi nào nên chọn PaaS? Để bắt đầu trả lời, hãy xem những lý do chính để chọn PaaS.

#### Khi nào nên chọn PaaS

Nghe có vẻ lạ khi nói điều này trong một cuốn sách về DevOps và software delivery, nhưng nếu bạn tạo ra được một sản phẩm tuyệt vời mà không phải đầu tư nhiều vào DevOps và software delivery, *thì đó là điều tốt*. Khách hàng không quan tâm bạn có deployment pipeline kiểu gì, hay bạn có chạy một cluster Kubernetes hoành tráng hay loại database mới nhất. Điều duy nhất quan trọng là bạn tạo ra được sản phẩm đáp ứng nhu cầu của họ.

> **Điểm cốt lõi 3**
>
> Bạn nên dành càng ít thời gian cho software delivery càng tốt, miễn là vẫn đáp ứng được yêu cầu của công ty.

Nếu tìm được người khác lo giúp software delivery mà vẫn đáp ứng yêu cầu của bạn, hãy tận dụng điều đó hết mức. Và đó chính xác là thứ một PaaS tốt mang lại: software delivery có sẵn. Nếu tìm được PaaS đáp ứng yêu cầu, bạn nên dùng nó, gắn bó với nó càng lâu càng tốt, và tránh phải tự tạo lại mọi mảnh ghép software delivery cho đến khi buộc phải làm. PaaS là lựa chọn tốt trong các trường hợp sau:

- **Side project**: Nếu bạn làm side project, điều cuối cùng bạn muốn là bóp chết đam mê dành cho nó vì dành hết thời gian vật lộn với build, pipeline hay networking. Thay vào đó, hãy để PaaS gánh phần nặng.
- **Startup và công ty nhỏ**: Nếu bạn xây dựng một công ty mới, gần như lúc nào cũng nên bắt đầu với PaaS. Startup là cuộc đua với thời gian: liệu bạn có xây được thứ thị trường cần trước khi hết tiền? Như đã thấy ở đầu chương, bạn có thể đưa ứng dụng lên PaaS trong *vài phút*, và với phần lớn startup, nhu cầu về scalability, availability, security và compliance ở mức tối thiểu, nên bạn có thể chạy trên PaaS nhiều năm trước khi đụng giới hạn. Chỉ khi bạn tìm được product/market fit và bắt đầu gặp bài toán phải scale công ty — một bài toán đáng mơ ước — bạn mới có thể cần rời PaaS.
- **Dự án mới và thử nghiệm**: Nếu bạn ở một công ty lâu năm có quy trình software delivery chậm, dùng PaaS có thể là cách tuyệt vời để thử nhanh các dự án mới và mang tính thử nghiệm, đặc biệt khi chúng không có cùng nhu cầu về scalability, availability, security và compliance như các sản phẩm trưởng thành hơn của công ty.

Theo quy tắc chung, bạn nên dùng PaaS bất cứ khi nào có thể, và chỉ chuyển sang IaaS khi PaaS không còn đáp ứng được yêu cầu, như mục tiếp theo.

#### Khi nào nên chọn IaaS

Trong các trường hợp sau, IaaS thường phù hợp hơn:

- **Tải**: Nếu bạn xử lý lượng traffic lớn, giá PaaS có thể trở nên đắt đến mức không chịu nổi. Hơn nữa, PaaS thường giới hạn loại ứng dụng và kiến trúc được dùng, nên bạn có thể phải chuyển sang IaaS để scale hệ thống.
- **Quy mô công ty**: Khi bạn đi từ một nhúm developer lên hàng chục nhóm với hàng trăm developer, không chỉ giá PaaS trở nên khó trụ được, mà bạn còn có thể đụng giới hạn về governance và kiểm soát truy cập (ví dụ cho phép một số nhóm thực hiện một số loại thay đổi nhưng không cho nhóm khác).
- **Availability**: Doanh nghiệp của bạn có thể cần cam kết uptime cao hơn mức PaaS cung cấp. Hơn nữa, khi ứng dụng bị sự cố hoặc có bug, PaaS thường bị hạn chế về mức độ quan sát và tùy chọn kết nối (ví dụ Heroku không cho kết nối tới server qua SSH), nên bạn có thể phải chuyển sang IaaS để debug và soi xét hệ thống tốt hơn.
- **Security và compliance**: Một trong những lý do phổ biến nhất để rời PaaS là phần lớn chúng (ngoại lệ đáng chú ý là Aptible) không cung cấp đủ khả năng quan sát, truy cập hay kiểm soát để đáp ứng yêu cầu security và compliance (ví dụ SOC 2, ISO 27001, PCI DSS).

Bạn chọn IaaS bất cứ khi nào cần kiểm soát nhiều hơn, hiệu năng cao hơn và/hoặc bảo mật chặt hơn. Nếu công ty đủ lớn, một hay nhiều nhu cầu này nhiều khả năng sẽ đẩy bạn từ PaaS sang IaaS; đó đơn giản là cái giá của thành công.

> **Điểm cốt lõi 4**
>
> Chọn PaaS bất cứ khi nào có thể; chọn IaaS khi bắt buộc.

Giờ bạn đã có dịp làm một deployment ứng dụng cơ bản và so sánh các lựa chọn hosting, câu hỏi là: tiếp theo sẽ ra sao? Kiến trúc và quy trình của bạn sẽ thay đổi thế nào khi công ty lớn lên? Đó là chủ đề của mục tiếp theo.

## Sự tiến hóa của DevOps

Khi viết cuốn sách đầu tiên, [*Hello, Startup*](https://hello-startup.net/) [(O’Reilly)](https://hello-startup.net/), tôi đã phỏng vấn những nhân viên đầu tiên của một số công ty thành công nhất trong 20 năm qua, gồm Google, Facebook, LinkedIn, Twitter, GitHub, Stripe, Instagram, Pinterest và nhiều công ty khác. Một điều làm tôi chú ý là kiến trúc và quy trình software delivery ở gần như mọi công ty phần mềm này đều tiến hóa theo những đường hướng tương tự nhau. Mỗi công ty có vài khác biệt riêng, nhưng điểm giống nhiều hơn hẳn điểm khác, và hình dạng tổng thể của quá trình tiến hóa lặp đi lặp lại. Trong mục này, tôi chia sẻ quá trình đó, chia thành chín bước ở mức tổng quan.

Nếu bạn mới làm quen với DevOps và software delivery, có thể bạn chưa quen một số thuật ngữ dùng ở đây. Đừng hoảng. Ý tưởng là bắt đầu với một cái nhìn tổng quan từ trên xuống — hơi giống một tấm bản đồ khái quát — để giúp bạn hiểu các thành phần khác nhau và cách chúng ăn khớp với nhau. Bạn có thể coi nội dung này là bản xem trước ở mức cao về những chủ đề sẽ học ở các chương sau. Qua mỗi chương, bạn sẽ phóng to vào từng chủ đề, nghiên cứu chi tiết và thử phần lớn bằng ví dụ thật. Sau đó bạn có thể thu nhỏ lại và xem lại tấm bản đồ này bất cứ lúc nào để thấy bức tranh lớn và định vị lại.

Hãy bắt đầu với bước 1, như Hình 1-10, là nơi phần lớn dự án khởi đầu, gồm startup mới, sáng kiến mới ở công ty lâu năm và side project.

![Hình 1-10. Bước 1 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-10.png)

*Hình 1-10. Bước 1 của tiến trình DevOps*

- **Single server**: Toàn bộ code ứng dụng chạy trên một server duy nhất.
- **ClickOps**: Bạn quản lý toàn bộ hạ tầng và deployment một cách thủ công.

Nghe quen không? Đó chính là việc bạn vừa làm ở đầu chương, với Render và AWS. Chúc mừng, bạn đã hoàn thành bước 1! Nhưng đây mới chỉ là khởi đầu. Khi traffic và quy mô nhóm tăng, bạn chuyển sang bước 2, như Hình 1-11.

![Hình 1-11. Bước 2 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-11.png)

*Hình 1-11. Bước 2 của tiến trình DevOps*

- **Standalone database**: Khi database ngày càng trở thành nút thắt cổ chai, bạn chuyển nó sang một server riêng (Chương 9).
- **Version control**: Khi nhóm lớn lên, bạn dùng hệ thống version control để cộng tác trên code và theo dõi mọi thay đổi (Chương 4).
- **Continuous integration**: Để giảm bug và sự cố, bạn thiết lập automated test (Chương 4) và continuous integration (Chương 5).

Khi traffic tiếp tục tăng, bạn chuyển sang bước 3, như Hình 1-12.

![Hình 1-12. Bước 3 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-12.png)

*Hình 1-12. Bước 3 của tiến trình DevOps*

- **Nhiều server**: Khi traffic tăng thêm, một server không còn đủ, nên bạn chạy ứng dụng trên nhiều server (Chương 3).
- **Load balancing**: Bạn phân phối traffic giữa các server bằng load balancer (Chương 3).
- **Networking**: Để bảo vệ server, bạn đặt chúng vào một private network (Chương 7).
- **Quản lý dữ liệu**: Bạn thiết lập schema migration và backup cho các data store (Chương 9).
- **Monitoring**: Để quan sát hệ thống tốt hơn, bạn thiết lập monitoring (Chương 10).

Phần lớn dự án phần mềm không bao giờ cần đi quá ba bước đầu này. Nếu bạn thuộc nhóm đó, đừng lo: đấy là điều tốt. Ba bước đầu tương đối đơn giản. Các công nghệ liên quan học nhanh, dễ thiết lập và làm việc với chúng rất thú vị. Nếu bạn bị buộc phải bước tiếp, đó là vì bạn đang đối mặt với những vấn đề mới đòi hỏi kiến trúc và quy trình phức tạp hơn để giải quyết, và độ phức tạp tăng thêm này có cái giá đáng kể. Nếu không gặp các vấn đề đó, bạn có thể, và nên, tránh cái giá ấy.

Dù vậy, các công ty lớn hơn, lâu năm hơn, có nhiều người dùng hơn, có thể phải chuyển sang bước 4, như Hình 1-13.

![Hình 1-13. Bước 4 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-13.png)

*Hình 1-13. Bước 4 của tiến trình DevOps*

- **Caching cho data store**: Database vẫn là nút thắt cổ chai, nên bạn thêm read replica và cache (Chương 9).
- **Caching cho nội dung tĩnh**: Khi traffic tiếp tục tăng, bạn thêm content delivery network (CDN) để cache những nội dung ít thay đổi (Chương 9).

Đến lúc này, quy mô nhóm thường là vấn đề lớn nhất, nên bạn phải chuyển sang bước 5, như Hình 1-14.

![Hình 1-14. Bước 5 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-14.png)

*Hình 1-14. Bước 5 của tiến trình DevOps*

- **Nhiều environment**: Để giúp các nhóm kiểm thử tốt hơn, bạn thiết lập nhiều environment (ví dụ dev, stage, prod), mỗi cái có một bản sao đầy đủ của hạ tầng (Chương 6).
- **Continuous delivery**: Để deployment nhanh và đáng tin cậy hơn, bạn thiết lập continuous delivery (Chương 5).
- **Giao tiếp và lưu trữ an toàn**: Để giữ an toàn cho tất cả environment mới, bạn làm việc với secrets management và mã hóa toàn bộ dữ liệu at rest lẫn in transit (Chương 8).

Khi các nhóm tiếp tục tăng, để vẫn di chuyển nhanh được, bạn sẽ cần cập nhật kiến trúc và quy trình lên bước 6, như Hình 1-15.

![Hình 1-15. Bước 6 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-15.png)

*Hình 1-15. Bước 6 của tiến trình DevOps*

- **Microservices**: Để các nhóm làm việc độc lập hơn, bạn tách monolith thành nhiều microservice, mỗi cái có data store và cache riêng (Chương 6).
- **Infrastructure as code**: Duy trì ngần ấy environment bằng tay rất khó, nên bạn bắt đầu quản lý hạ tầng bằng code (Chương 2).

Các bước này đánh dấu sự gia tăng đáng kể về độ phức tạp: kiến trúc có nhiều thành phần phải phối hợp hơn, quy trình rắc rối hơn, và nhiều khả năng bạn cần một team infrastructure chuyên trách để quản lý tất cả. Với một tỷ lệ nhỏ công ty — thường là các doanh nghiệp lớn có lượng người dùng khổng lồ — ngay cả vậy vẫn chưa đủ, và bạn buộc phải chuyển sang bước 7, như Hình 1-16.

![Hình 1-16. Bước 7 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-16.png)

*Hình 1-16. Bước 7 của tiến trình DevOps*

- **Service discovery**: Khi số microservice tăng, bạn thiết lập một hệ thống service discovery để giúp chúng giao tiếp với nhau (Chương 7).
- **Observability**: Để quan sát microservice rõ hơn nữa, bạn bắt đầu dùng structured event, tracing và các công cụ observability (Chương 10).
- **Hardening**: Để đáp ứng các tiêu chuẩn compliance (ví dụ NIST, CIS, PCI), bạn gia cố server và network (Chương 7 và 8).
- **Microservice mesh**: Khi microservice còn nhiều hơn nữa, bạn bắt đầu dùng công cụ service mesh như một giải pháp hợp nhất cho các mục trên (observability, service discovery, hardening), cũng như cho traffic control và xử lý lỗi (Chương 7).

Các công ty lớn sinh ra rất nhiều dữ liệu, và nhu cầu phân tích, khai thác dữ liệu đó dẫn tới bước 8, như Hình 1-17.

![Hình 1-17. Bước 8 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-17.png)

*Hình 1-17. Bước 8 của tiến trình DevOps*

- **Công cụ analytics**: Để xử lý và phân tích dữ liệu của công ty, bạn thiết lập data warehouse, hệ thống big data và hệ thống fast data (Chương 9).
- **Event stream**: Khi giao tiếp giữa các microservice nhiều hơn và có nhiều dữ liệu cần luân chuyển hơn, bạn thiết lập một event-streaming platform và chuyển sang event-driven architecture (Chương 9).
- **Feature toggle**: Bạn bắt đầu dùng feature toggle trong code để A/B test tính năng mới và để deployment đáng tin cậy hơn (Chương 5).

Cuối cùng, khi lượng người dùng và nhân viên tiếp tục tăng, bạn chuyển sang bước 9, như Hình 1-18.

- **Nhiều data center**: Để phục vụ người dùng toàn cầu, bạn thiết lập nhiều data center trên khắp thế giới (Chương 6).
- **Advanced networking**: Bạn kết nối tất cả data center với nhau qua mạng (Chương 7).
- **Internal developer platform**: Để tăng năng suất developer và chuẩn hóa cách viết code, bạn thiết lập một internal developer platform (Chương 11).

Ba bước cuối này dành cho những công ty đối mặt với bài toán khó nhất và phải xử lý độ phức tạp lớn nhất: deployment toàn cầu, hàng nghìn developer, hàng triệu khách hàng. Ngay cả kiến trúc bạn thấy ở bước 9 vẫn là bản đơn giản hóa so với những gì nhóm 0,1% công ty hàng đầu phải đối mặt, nhưng nếu bạn đã ở mức đó thì bạn sẽ cần nhiều hơn cuốn sách nhập môn này!

![Hình 1-18. Bước 9 của tiến trình DevOps](images/01-how-to-deploy-your-app/fig-18.png)

*Hình 1-18. Bước 9 của tiến trình DevOps*

Giờ bạn đã thấy tất cả các bước, hãy ghi nhớ hai điểm. Thứ nhất, các bước này là một sự đơn giản hóa. Tôi trình bày chúng như những hành động rời rạc, khép kín, làm một lần để quá trình dễ học hơn, nhưng trong thực tế, bạn có thể thấy nó giống một dải liên tục hơn là các bước tách biệt, các bước có thể diễn ra theo thứ tự khác, và một bước có thể được chia thành nhiều phần, phát triển qua thời gian dài. Ví dụ, thay vì cố đưa infrastructure as code vào một lượt ở bước 6, đôi khi hiệu quả hơn là đưa một lượng tối thiểu infrastructure as code ở bước 2, thêm một chút ở bước 3, thêm nữa ở bước 4, v.v., tăng dần cho đến khi quản lý mọi thứ bằng code ở bước 6. Tôi hy vọng đây là một mô hình tư duy hữu ích về cách DevOps thường tiến hóa trong một công ty, nhưng đừng bao giờ quên nó chỉ là một mô hình.

*Mọi mô hình đều sai, nhưng một số thì hữu ích.* —George E. P. Box

Thứ hai, bạn nên đón đợi sự thay đổi. Không có một best practice duy nhất hay một cách đúng duy nhất để “làm DevOps”. Kiến trúc và quy trình của bạn cần được điều chỉnh theo nhu cầu công ty, và những nhu cầu đó sẽ thay đổi. Hãy ý thức điều đó, lên kế hoạch cho nó, đón nhận nó. Một trong những dấu hiệu của phần mềm tuyệt vời là khả năng thích nghi. Code tuyệt vời, kiến trúc tuyệt vời và quy trình tuyệt vời, trên hết, là dễ thay đổi. Và thay đổi đầu tiên có thể chính là việc áp dụng các thực hành DevOps ngay từ đầu, trọng tâm của mục tiếp theo.

## Áp dụng các thực hành DevOps

Khi đọc qua chín bước, ý tưởng là đối chiếu công ty bạn với một trong các bước và theo đuổi kiến trúc, quy trình của bước đó. Điều bạn *không* muốn làm là nhảy thẳng tới cuối và dùng kiến trúc, quy trình của những công ty lớn nhất. Thành thật mà nói: công ty bạn có lẽ không phải Google hay Netflix; bạn không có cùng quy mô, không có cùng vấn đề cần giải quyết, và vì vậy, cùng những giải pháp đó sẽ không phù hợp. Thực tế, áp dụng giải pháp của một giai đoạn công ty khác có thể gây hại. Mỗi lần thấy một startup ba người vận hành kiến trúc với 12 microservice, Kubernetes, service mesh và event-streaming platform, tôi chỉ biết lắc đầu; họ đang trả cái giá khổng lồ để giải quyết những vấn đề họ không có.

> **Điểm cốt lõi 5**
>
> Hãy áp dụng kiến trúc và quy trình software delivery phù hợp với giai đoạn của công ty bạn.

Ngay cả khi là một công ty khổng lồ, bạn vẫn không nên cố áp dụng mọi thực hành DevOps cùng một lúc. Một trong những bài học quan trọng nhất tôi rút ra trong sự nghiệp là phần lớn dự án phần mềm lớn đều thất bại. Trong khi khoảng 3 trên 4 dự án IT nhỏ (dưới 1 triệu đô la) hoàn thành thành công, chỉ 1 trên 10 dự án lớn (trên 10 triệu đô la) hoàn thành đúng hạn và đúng ngân sách, và hơn một phần ba dự án lớn không bao giờ hoàn thành.[2]

Đó là lý do tôi lo ngại khi thấy CEO hay CTO của một công ty lớn ra lệnh rằng mọi thứ phải chuyển lên cloud, các data center cũ phải đóng cửa, và mọi người sẽ “làm DevOps” (bất kể điều đó nghĩa là gì), tất cả trong vòng sáu tháng. Tôi không phóng đại khi nói rằng tôi đã thấy mô-típ này vài chục lần, và không có ngoại lệ, *mọi sáng kiến kiểu này đều thất bại*. Không thể tránh khỏi, hai đến ba năm sau, công ty nào cũng vẫn đang loay hoay di chuyển, data center cũ vẫn chạy, và không ai biết được họ có thực sự “đang làm DevOps” hay không.

Cách hiệu quả hơn để hoàn thành bất kỳ dự án di chuyển lớn nào là làm từng bước một (incremental). Mấu chốt của *incrementalism* không chỉ là chia công việc thành một chuỗi bước nhỏ, mà là chia sao cho mỗi bước đều tự mang lại giá trị — ngay cả khi các bước sau không bao giờ diễn ra. Để hiểu vì sao điều này quan trọng, hãy xét trường hợp ngược lại — giả sử bạn có một dự án di chuyển khổng lồ, chia thành các bước sau:

1. Thiết kế lại UI.
2. Viết lại backend.
3. Di chuyển dữ liệu.

Bạn hoàn thành bước đầu, nhưng không thể launch UI vì nó phụ thuộc vào backend mới ở bước hai. Thế là bạn viết lại backend, nhưng cũng không launch được, cho đến khi di chuyển dữ liệu ở bước ba. Chỉ khi hoàn thành cả ba bước, bạn mới thu được giá trị từ công việc này. Đây là *incrementalism giả* (false incrementalism): bạn đã chia công việc thành các bước nhỏ hơn, nhưng chỉ có giá trị khi mọi bước đều xong.[3] Đây là rủi ro rất lớn, vì điều kiện thay đổi liên tục, và dự án có thể bị tạm dừng, hủy hoặc sửa đổi giữa chừng, trước khi bạn hoàn thành tất cả các bước. Nếu điều đó xảy ra, bạn nhận kết cục tệ nhất có thể: đã đầu tư rất nhiều thời gian và tiền bạc mà không thu lại được gì.

Thay vào đó, bạn muốn mỗi phần của dự án đều mang lại giá trị, để ngay cả khi toàn bộ dự án không hoàn tất, dù bạn đã làm xong bước nào thì việc đó vẫn đáng làm. Bạn có thể đạt được điều này bằng cách tập trung giải quyết từng vấn đề nhỏ, cụ thể một. Ví dụ, thay vì cố thực hiện một cuộc di chuyển “big-bang” lên cloud, hãy tìm ra một nhóm đang gặp khó khăn rồi tìm cách di chuyển riêng nhóm đó. Nếu có được một thắng lợi nhanh bằng cách sửa ngay một vấn đề thật, cụ thể và giúp một nhóm thành công, bạn sẽ bắt đầu tạo được đà. Nhờ đó bạn có thể đạt thêm một thắng lợi nhanh nữa, rồi thêm một nữa, từng bước đi hết các phần của cuộc di chuyển lớn. Nhưng ngay cả khi cuộc di chuyển lớn bị hủy, ít nhất một nhóm đã thành công hơn, nên khoản đầu tư vẫn đáng giá.

> **Điểm cốt lõi 6**
>
> Hãy áp dụng DevOps từng bước một, như một chuỗi các bước nhỏ, trong đó mỗi bước tự thân đã có giá trị.

## Kết luận

Giờ bạn đã nắm những điều cơ bản về deploy ứng dụng. Dưới đây là sáu điểm cốt lõi của chương:

- **Đừng bao giờ đưa các ứng dụng đang chạy trên máy tính cá nhân ra thế giới bên ngoài**: Thay vào đó, hãy deploy chúng lên server.
- **Ngày nay, dùng cloud nên là lựa chọn mặc định cho phần lớn deployment mới**: Chạy server trên cloud bất cứ khi nào có thể. Chỉ dùng on-prem nếu bạn đã có sẵn hạ tầng on-prem, hoặc có load pattern hay yêu cầu compliance phù hợp nhất với on-prem.
- **Dành càng ít thời gian cho software delivery càng tốt, miễn là vẫn đáp ứng yêu cầu của công ty**: Nếu bạn có thể giao software delivery cho người khác mà vẫn đáp ứng yêu cầu của công ty một cách có trách nhiệm, hãy làm vậy.
- **Chọn PaaS bất cứ khi nào có thể; chọn IaaS khi bắt buộc**: PaaS cho phép bạn giao phó phần lớn nhu cầu software delivery, nên nếu tìm được PaaS đáp ứng yêu cầu của công ty, hãy dùng nó. Chỉ chọn IaaS nếu yêu cầu của công ty vượt quá khả năng của PaaS.
- **Áp dụng kiến trúc và quy trình software delivery phù hợp với giai đoạn của công ty**: Luôn chọn đúng công cụ cho công việc.
- **Áp dụng DevOps từng bước một, như một chuỗi bước nhỏ, mỗi bước tự thân có giá trị**: Tránh di chuyển kiểu big-bang và incrementalism giả, vốn chỉ mang lại giá trị sau khi mọi bước đã hoàn tất.

Một cách tóm gọn những ý này là khái niệm *minimum effective dose* (liều hiệu quả tối thiểu). Đây là thuật ngữ dược lý, chỉ việc dùng liều thuốc nhỏ nhất mà vẫn tạo ra đáp ứng sinh học bạn mong muốn. Lý do là gần như mọi loại thuốc, thực phẩm bổ sung và can thiệp đều trở nên độc ở liều đủ cao, nên bạn chỉ muốn dùng vừa đủ để hưởng lợi ích, không hơn. DevOps cũng vậy: mỗi kiến trúc, quy trình và công cụ đều có cái giá, nên bạn muốn dùng giải pháp đơn giản và tối thiểu nhất mang lại lợi ích mình cần, không hơn. Đừng dùng kiến trúc hay quy trình software delivery cầu kỳ nếu cái đơn giản hơn là đủ; thay vào đó, hãy luôn nhắm tới liều DevOps hiệu quả tối thiểu.

Biết cách deploy ứng dụng là một bước quan trọng, nhưng đó mới chỉ là bước đầu để hiểu DevOps và software delivery. Còn khá nhiều bước phía trước. Chẳng hạn, có thể bạn đã nhận thấy một vấn đề: mọi thứ trong chương này bạn đều phải deploy bằng cách click thủ công trên web UI. Làm thủ công thì tẻ nhạt, chậm và dễ sai. Hãy tưởng tượng thay vì một ứng dụng, bạn phải deploy mười ứng dụng, và phải làm nhiều lần mỗi ngày. Chẳng vui chút nào.

Giải pháp là tự động hóa, và quản lý hạ tầng bằng code, chủ đề của Chương 2.

**Chú thích**

[1] Ví dụ, [thay đổi giá năm 2022 của Google Cloud](https://oreil.ly/jVwzt) làm giá lưu trữ tăng tới 50%, và [thay đổi giá năm 2024 của Vercel](https://oreil.ly/L9zCB) làm giá với một số người dùng tăng tới 10 lần.

[2] The Standish Group, “CHAOS Manifesto 2013: Think Big, Act Small,” 2013, *https://oreil.ly/XGCzJ*.

[3] Dan Milstein, “How to Survive a Ground-Up Rewrite Without Losing Your Sanity,” OnStartups, April 8, 2013, *https://oreil.ly/lAeBz*.
