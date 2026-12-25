# Chương 7. Cách thiết lập Networking

Ở Chương 6, bạn đã học cách tách deployment thành nhiều environment và tách codebase thành nhiều service. Cả hai việc này đều phụ thuộc rất nhiều vào networking — cụ thể, các service cần nói chuyện được với service khác qua network, còn các environment cần được cô lập với nhau để chúng *không thể* nói chuyện với nhau qua network. Nói cách khác, networking đóng hai vai trò then chốt: kết nối (connectivity) và bảo mật (security).

Trong chương này, bạn sẽ đi sâu hơn vào networking, học các khái niệm ở mức tổng quan cần có để kết nối và bảo vệ ứng dụng của mình. Cụ thể, chương này dẫn bạn qua các khái niệm và ví dụ trong Bảng 7-1.

**Bảng 7-1. Các khái niệm và ví dụ bạn sẽ đi qua trong chương này**

| **Khái niệm** | **Mô tả** | **Ví dụ** |
|---|---|---|
| Public networking | Quản lý truy cập tới ứng dụng của bạn qua internet công cộng bằng public IP và domain name. | Deploy các server có public IP trên AWS và đăng ký domain name cho chúng trong Route 53. |
| Private networking | Chạy ứng dụng trong private network để bảo vệ chúng khỏi truy cập từ internet công cộng. | Tạo một VPC trên AWS và deploy server vào đó. |
| Network access | Học cách truy cập private network một cách an toàn bằng SSH, RDP và VPN. | Kết nối tới một server trong VPC trên AWS bằng bastion host và SSH. |
| Service communication | Kết nối an toàn các ứng dụng trong kiến trúc microservice. | Dùng Istio làm service mesh cho các microservice chạy trên Kubernetes. |

Hãy bắt đầu với mục đầu tiên là public networking.

## Public Networking

Gần như mọi thứ bạn đã deploy trong cuốn sách này đến giờ đều truy cập được trực tiếp qua internet công cộng. Ví dụ, bạn đã truy cập được EC2 instance deploy ở Chương 1 bằng một địa chỉ public IP như `3.22.99.215`, và load balancer deploy ở Chương 3 bằng một domain name như `xx.us-east-2.elb.amazonaws.com`. IP và domain name đó từ đâu ra, và chúng hoạt động thế nào? Đó là trọng tâm của mục này.

### Địa chỉ Public IP

Gần như toàn bộ internet chạy trên *Internet Protocol* (IP), một tập quy tắc để định tuyến và đánh địa chỉ dữ liệu qua các network. Phiên bản lớn đầu tiên của IP, *IPv4*, tồn tại từ những năm 1980, ngày nay vẫn là giao thức thống trị. Phiên bản kế nhiệm, *IPv6*, bắt đầu triển khai khoảng năm 2006 và đang dần được áp dụng.

*Địa chỉ IP* là phần trung tâm của IP. Mỗi địa chỉ định danh một endpoint trên network và chỉ rõ vị trí của endpoint đó để bạn có thể định tuyến traffic tới nó. Địa chỉ IPv4 là số 32 bit, thường hiển thị thành bốn nhóm số thập phân hai chữ số, chẳng hạn `11.22.33.44`. Với chỉ 32 bit, số địa chỉ IPv4 duy nhất có thể có là 2³², tức khoảng 4 tỷ; đây là vấn đề, vì từ lâu chúng ta đã có nhiều hơn 4 tỷ thiết bị kết nối internet.[1]

Cạn IP là một trong những lý do thế giới đang chuyển sang IPv6, dùng địa chỉ 128 bit thường hiển thị thành tám nhóm bốn chữ số hexadecimal, chẳng hạn `2001:0db8:85a3:0000:0000:8a2e:0370:7334`. Với địa chỉ 128 bit, số địa chỉ duy nhất có thể có là 2¹²⁸, tức khoảng 340 undecillion (340 theo sau bởi 36 số 0), khó mà cạn được.

Đáng tiếc, mức độ áp dụng IPv6 trên toàn thế giới vẫn dưới 50%.[2] Nhiều thiết bị networking cũ không hỗ trợ IPv6, nên việc áp dụng mất nhiều thời gian vì phải cập nhật phần mềm và phần cứng trên hàng nghìn thiết bị và network khắp thế giới. Do đó, phần lớn những gì bạn làm với networking hiện nay, và phần lớn nội dung chương này, là IPv4.

Làm sao để có một địa chỉ public IP? *Internet Assigned Numbers Authority* (IANA) sở hữu toàn bộ địa chỉ public IP và cấp phát chúng theo thứ bậc. Ở cấp cao nhất, IANA ủy quyền các khối địa chỉ IP cho các [*internet registry*](https://iana.org/numbers) phụ trách những khu vực cụ thể trên thế giới. Các registry này lại ủy quyền các khối địa chỉ IP cho các *network operator* trong khu vực của mình, như *internet service provider* (ISP), cloud provider (ví dụ AWS, Azure, Google Cloud) và các doanh nghiệp. Cuối cùng, các network operator này gán IP cho từng thiết bị cụ thể. Ví dụ, khi bạn đăng ký internet ở nhà với một ISP, ISP đó cấp cho bạn một địa chỉ IP từ khối IP của họ; khi bạn deploy EC2 instance trên AWS, AWS cấp cho bạn một địa chỉ IP từ khối IP của AWS.[3]

> **Điểm cốt lõi 1**
>
> Bạn nhận địa chỉ public IP từ các network operator như cloud provider và ISP.

Địa chỉ IP là viên gạch nền tảng của internet, và chúng hoạt động tốt khi máy tính nói chuyện với máy tính, nhưng không mấy thân thiện với con người. Nếu cách duy nhất để truy cập server là ghi nhớ một mớ số ngẫu nhiên có thể thay đổi theo thời gian, thì internet và World Wide Web có lẽ đã không đi được xa. May mắn thay, chúng ta có Domain Name System.

### Domain Name System

*Domain Name System* (DNS) là service cho phép bạn dùng một *domain name* dễ nhớ, nhất quán, thân thiện với con người thay cho địa chỉ IP để truy cập một web service. Ví dụ, bạn có thể dùng *www.google.com* thay cho `172.253.116.139` để truy cập server của Google. DNS lưu ánh xạ từ tên sang địa chỉ IP trong một hệ thống phân cấp *nameserver* phân tán toàn cầu, như Hình 7-1.

![Hình 7-1. Hệ thống phân cấp của các DNS server](images/07-how-to-set-up-networking/fig-01.png)

*Hình 7-1. Hệ thống phân cấp của các DNS server*

Khi bạn nhập một *fully qualified domain name* (FQDN) như *www.google.com* vào trình duyệt, FQDN đó được phân giải như sau:

1. **Máy tính của bạn gửi request tới một** ***DNS resolver*** **cục bộ**. Ở nhà, ISP thường tự cấu hình mình làm DNS resolver; trên cloud, cloud provider thường tự cấu hình mình làm DNS resolver.
2. **DNS resolver thực hiện một loạt truy vấn tới hệ thống phân cấp nameserver**. Nó xử lý FQDN theo thứ tự ngược, qua các bước sau:
  a. **Truy vấn các** ***root nameserver*** **về** ***top-level domain*** **(TLD)**. Các root nameserver do IANA quản lý, chạy ở 13 địa chỉ IP công khai được hardcode vào hầu hết DNS resolver, và trả về địa chỉ IP của các TLD nameserver cho TLD đó (ví dụ *.com*).
  b. **Truy vấn các** ***TLD nameserver*** **về** ***second-level domain*** **(SLD)**. Các TLD nameserver cũng do IANA quản lý, và trả về địa chỉ IP của các authoritative nameserver cho SLD đó (ví dụ *google*).
  c. **Truy vấn các** ***authoritative nameserver*** **về** ***subdomain***. Các authoritative nameserver do nhiều công ty vận hành, như Amazon Route 53, GoDaddy và Namecheap ([danh sách đầy đủ](https://oreil.ly/yxD56)), và trả về DNS record cho subdomain đó (ví dụ *www*). Có nhiều loại *DNS record*, mỗi loại lưu một kiểu thông tin khác nhau. Ví dụ, *DNS A record* và *DNS AAAA record* là address record lưu địa chỉ IPv4 và IPv6 tương ứng; *DNS CNAME record* là canonical name record lưu alias cho một domain name; còn *DNS TXT record* là text record có thể lưu văn bản tùy ý.
3. **Máy tính của bạn dùng địa chỉ IP trong DNS record**. Trình duyệt thường tra DNS A hoặc AAAA record, và khi nhận được, nó dùng địa chỉ IP bên trong để cuối cùng tải website bạn yêu cầu.

Đi qua nhiều vòng request chỉ để lấy vài DNS record có vẻ kém hiệu quả, nhưng DNS thường khá nhanh, và có rất nhiều caching diễn ra dọc đường (ví dụ trình duyệt, OS và DNS resolver có thể cache record trong một khoảng thời gian để giảm số lần tra cứu).

> **Điểm cốt lõi 2**
>
> DNS cho phép bạn truy cập web service qua những cái tên dễ nhớ, thân thiện với con người và nhất quán.

Đó là cách DNS record được tra cứu, nhưng ban đầu chúng vào đó bằng cách nào? Ai quyết định ai sở hữu domain nào? Như hầu hết mọi thứ liên quan đến internet, chuyện này cũng quay về IANA, tổ chức sở hữu và quản lý mọi domain name. IANA ủy quyền việc quản lý domain name cho các *registrar* được công nhận, được phép bán domain name cho người dùng cuối. Registrar thường (nhưng không phải luôn) cũng là các công ty chạy authoritative name server, như Route 53, GoDaddy và Namecheap. Lưu ý rằng về mặt kỹ thuật, bạn không bao giờ sở hữu một domain name. Bạn chỉ có thể thuê nó và trả phí hằng năm. Nếu ngừng trả phí, registrar có thể cho người khác thuê.

Khi đã thuê một domain name, bạn có quyền cấu hình DNS record cho domain đó trong các authoritative nameserver của nó, nhờ đó người dùng khắp thế giới truy cập được server của bạn qua domain name ấy. DNS là một hệ thống đẹp đẽ và có khả năng scale, và khi domain name đầu tiên của bạn chạy được, cảm giác thật kỳ diệu. Hãy thử một ví dụ về phép màu đó bằng cách đăng ký và cấu hình một domain name trong Route 53.

### Ví dụ: Đăng ký và cấu hình Domain Name trong Amazon Route 53

Trong mục này, bạn sẽ deploy một web app và thiết lập domain name cho nó. Ta sẽ dùng Route 53 làm domain name registrar, còn web app là một HTTP server đơn giản chạy trên vài EC2 instance, trả về `Hello, World!` Việc này gồm ba bước: đăng ký domain name, deploy EC2 instance và cấu hình DNS record.

#### Đăng ký domain name

Bước đầu tiên là đăng ký domain name. Mặc dù trong cuốn sách này bạn sẽ quản lý phần lớn hạ tầng dưới dạng code, đăng ký domain name gồm nhiều bước thủ công, nên tôi thường làm bằng web UI.

> **Coi chừng rắn: đăng ký domain name tốn tiền!**
>
> Phần lớn ví dụ trong sách nằm trong AWS free tier, nhưng đăng ký domain name thì không. [Giá](https://oreil.ly/IotUF) khác nhau tùy domain name bạn đăng ký. Ví dụ, tính đến năm 2025, phần lớn địa chỉ *.com* có giá 14 USD một năm.

Vào [Route 53 dashboard](https://oreil.ly/sQp81), chọn “Register a domain” rồi bấm “Get started.” Ở trang tiếp theo, dùng ô tìm kiếm để tìm một domain name còn mua được. Ví dụ, như Hình 7-2, tôi thấy *fundamentals-of-devops-example.com* còn trống; bạn sẽ cần tìm domain khác, vì tôi đã đăng ký cái này rồi. Cứ thoải mái vui với nó. Bạn có thể đăng ký nhiều loại domain name, gồm những loại chuẩn như *.com*, *.net*, *.org*, và cả những loại lạ hơn như *.agency*, *.beer*, *.expert*, *.games*, *.me*, *.fail*, nên hãy sáng tạo.

![Hình 7-2. Tìm một domain name còn trống](images/07-how-to-set-up-networking/fig-02.png)

*Hình 7-2. Tìm một domain name còn trống*

Khi đã tìm được domain name ưng ý và còn trống, bấm Select để thêm vào giỏ hàng, cuộn xuống cuối trang và bấm “Proceed to checkout.” Ở trang tiếp theo, chọn đăng ký domain trong bao nhiêu năm, có muốn tự động gia hạn không, rồi bấm Next. Bạn sẽ tới trang cần điền thông tin liên hệ cho domain. IANA yêu cầu mọi domain phải có thông tin liên hệ, và ai cũng có thể tra thông tin liên hệ của bất kỳ domain nào bằng `whois`, như Ví dụ 7-1.

**Ví dụ 7-1. Dùng** `whois` **để tra thông tin liên hệ của một domain**

```text
$ whois fundamentals-of-devops-example.com
Registrant Organization: Identity Protection Service
Registrant Street: PO Box 786
Registrant City: Hayes
Registrant State/Province: Middlesex
Registrant Email: f7cbd7cd-401a-44fb-xxxx@identity-protect.org
(... truncated ...)
```

Nếu muốn giữ kín thông tin, ở cuối trang thông tin liên hệ, bạn có thể bật *privacy protection* để Amazon ghi thông tin liên hệ của họ lên domain, chuyển tiếp mọi tin nhắn về domain cho bạn trong khi vẫn giữ kín thông tin của bạn. Điền xong thông tin liên hệ, bấm Next, bạn sẽ thấy trang tóm tắt để xem lại thứ mình đang mua, đồng ý điều khoản và bấm Submit để bắt đầu quy trình đăng ký.

Quy trình đăng ký mất 5–30 phút, nên hãy kiên nhẫn. Bạn có thể theo dõi trên [trang registration requests](https://oreil.ly/pT2eq). Trong quá trình này, Route 53 sẽ gửi email xác nhận tới địa chỉ bạn ghi ở trang thông tin liên hệ. Nhận được email, bấm link trong đó để xác nhận bạn sở hữu địa chỉ email. Khi đăng ký hoàn tất, tìm domain của bạn trên [trang registered domains](https://oreil.ly/i0DC5), bấm vào, và ở phần Details bạn sẽ thấy danh sách name server. Khi bạn đăng ký domain trong Route 53, nó tự cấu hình server của chính nó làm authoritative nameserver cho domain đó. Route 53 cũng tự tạo một *hosted zone* cho domain, là nơi chứa các DNS record của domain. Lát nữa bạn sẽ thấy cách thêm DNS record vào hosted zone này.

#### Deploy EC2 instance

> **Code ví dụ**
>
> Nhắc lại, bạn có thể tìm toàn bộ code ví dụ trong [repo GitHub](https://github.com/brikis98/devops-book) của sách.

Bước tiếp theo là deploy vài EC2 instance để chạy web app “Hello, World”. Vào thư mục bạn đang làm các code mẫu của sách, tạo thư mục mới cho chương này, và trong đó tạo một OpenTofu root module mới tên `ec2-dns`:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch7/tofu/live/ec2-dns
$ cd ch7/tofu/live/ec2-dns
```

Trong root module `ec2-dns`, bạn có thể tạo nhiều EC2 instance bằng module `ec2-instances`, nằm trong repo code mẫu của sách ở thư mục *ch7/tofu/modules/ec2-instances*. Module này giống code OpenTofu bạn viết ở Chương 2 để deploy một EC2 instance, ngoại trừ việc `ec2-instances` deploy được nhiều EC2 instance, và cho phép bạn chỉ định user data script để chạy (thay vì tự cung cấp). Để dùng module, tạo file *main.tf* trong thư mục *ec2-dns* với nội dung ban đầu như Ví dụ 7-2.

**Ví dụ 7-2. Tạo nhiều EC2 instance (**[***ch7/tofu/live/ec2-dns/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/ec2-dns/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "instances" {
  source  = "brikis98/devops/book//modules/ec2-instances"
  version = "1.0.0"

  name          = "ec2-dns-example"
  num_instances = 3  ❶
  instance_type = "t2.micro"
  ami_name      = "sample-app-packer-*"  ❷
  http_port     = 8080  ❸
  user_data     = file("${path.module}/user-data.sh")  ❹
}
```

Code này dùng module `ec2-instances` để làm các việc sau:

❶ Deploy ba EC2 instance.

❷ Dùng AMI `sample-app-packer` từ Chương 3, đã cài Node.js, PM2 và ứng dụng “Hello, World!”. Nếu vẫn còn AMI đó, bạn có thể dùng lại. Nếu không, xem “Example: Build a VM Image by Using Packer” để biết cách build lại.

❸ Cho phép các instance nhận HTTP request ở port 8080.

❹ Cho mỗi instance chạy user data script mô tả tiếp theo.

Về user data script, sao chép script từ root module `asg-sample` ở Chương 3, dùng PM2 để khởi chạy ứng dụng Node.js “Hello, World!”:

```bash
$ cp ../../../../ch3/tofu/live/asg-sample/user-data.sh .
```

Cuối cùng, tạo *outputs.tf* với nội dung như Ví dụ 7-3 để xuất địa chỉ public IP của các EC2 instance.

**Ví dụ 7-3. Output variable (**[***ch7/tofu/live/ec2-dns/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/ec2-dns/outputs.tf)**)**

```hcl
output "instance_ips" {
  description = "The IPs of the EC2 instances"
  value       = module.instances.public_ips
}
```

Deploy như thường lệ: xác thực với AWS rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` xong, bạn sẽ thấy địa chỉ IP của các instance trong output variable `instance_ips`:

```text
instance_ips = [
  "3.145.172.12",
  "18.118.205.155",
  "18.224.38.87",
]
```

Cho các instance một hai phút để boot, sao chép một địa chỉ IP và kiểm tra web app đang chạy:

```bash
$ curl http://3.145.172.12:8080
Hello, World!
```

#### Cấu hình DNS record

Giờ bạn đã có web app chạy trên vài server, bạn có thể trỏ domain name tới chúng bằng cách thêm code trong Ví dụ 7-4 vào module `ec2-dns`.

**Ví dụ 7-4. Cấu hình một DNS A record (**[***ch7/tofu/live/ec2-dns/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/ec2-dns/main.tf)**)**

```hcl
data "aws_route53_zone" "zone" {  ❶
  # TODO: fill in your own domain name!
  name = "fundamentals-of-devops-example.com"
}

resource "aws_route53_record" "www" {
  zone_id = data.aws_route53_zone.zone.id  ❷
  # TODO: fill in your own domain name!
  name    = "www.fundamentals-of-devops-example.com"  ❸
  type    = "A"  ❹
  records = module.instances.public_ips  ❺
  ttl     = 300  ❻
}
```

Code này thêm một DNS A record vào Route 53 hosted zone như sau:

❶ Tra hosted zone mà AWS tự tạo cho domain bạn đã đăng ký trước đó. Nhớ điền domain name của chính bạn vào đây.

❷ Tạo DNS record trong hosted zone tìm được ở ❶ .

❸ DNS record dành cho *www.<YOUR-DOMAIN>*. Điền domain của bạn vào đây.

❹ Đây là A record, trỏ tới địa chỉ IPv4.

❺ Trỏ A record tới địa chỉ IPv4 của các EC2 instance bạn đã deploy.

❻ Đặt *time to live* (TTL) cho record là 300 giây (5 phút), chỉ định khoảng thời gian DNS resolver nên cache record. Tăng TTL sẽ giảm latency cho người dùng và tải cho DNS server, nhưng việc cập nhật sẽ lâu có hiệu lực hơn.

Thêm domain name làm output variable trong *outputs.tf*, như Ví dụ 7-5.

**Ví dụ 7-5. Thêm output variable cho domain name (**[***ch7/tofu/live/ec2-dns/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/ec2-dns/outputs.tf)**)**

```hcl
output "domain_name" {
  description = "The domain name for the EC2 instances"
  value       = aws_route53_record.www.name
}
```

Chạy `apply` thêm một lần. Khi xong, test domain name, nhớ ghi rõ `http://` và port 8080 (bạn sẽ học cách để domain name chạy với `https://` và không cần chỉ định port ở Chương 8):

```bash
$ curl http://www.<YOUR-DOMAIN>:8080
Hello, World!
```

Có vẻ đã chạy! Bạn có thể tìm hiểu thêm một chút bằng lệnh `dig`:

```bash
$ dig www.<YOUR-DOMAIN>
```

Bạn sẽ nhận một loạt output ([tìm hiểu thêm về](https://oreil.ly/KLezY) [output](https://oreil.ly/KLezY) [của `dig`](https://oreil.ly/KLezY)), nhưng phần chính cần chú ý là question section và answer section, trông như sau:

```text
;; QUESTION SECTION:
;www.fundamentals-of-devops-example.com.        IN A

;; ANSWER SECTION:
www.fundamentals-of-devops-example.com. 85 IN A 3.145.172.12
www.fundamentals-of-devops-example.com. 85 IN A 18.118.205.155
www.fundamentals-of-devops-example.com. 85 IN A 18.224.38.87
```

Question section cho thấy domain name và loại record bạn đã truy vấn. Answer section cho thấy thông tin nhận được cho truy vấn, tức là địa chỉ IP của các EC2 instance. Nếu bạn thấy đúng như vậy, chúc mừng, bạn vừa cấu hình domain name cho web app! Giờ bạn có một endpoint duy nhất, thân thiện, để đưa cho người dùng, mà bên dưới tự phân giải thành địa chỉ IP của các server. Khi test và thử nghiệm xong, commit code và chạy `tofu destroy` để dọn sạch mọi thứ.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Code này dùng các EC2 instance riêng lẻ để bạn thấy ví dụ về một DNS A record chuẩn với từng địa chỉ IP. Hãy thử deploy một ALB và cấu hình một [*alias*](https://oreil.ly/RnQHm) [record](https://oreil.ly/RnQHm), một phần mở rộng DNS không chuẩn, cho ALB.
> - Redirect *root domain* (ví dụ *foo.com*) sang một subdomain (ví dụ *www.foo.com*) để không vô tình [phát hành cookie mà mọi subdomain đều đọc được](https://oreil.ly/-8Ygm).
> - [Bật](https://oreil.ly/uEOp8) [*DNS Security Extensions*](https://oreil.ly/uEOp8) [(DNSSEC)](https://oreil.ly/uEOp8) cho domain để bảo vệ nó khỏi dữ liệu DNS giả mạo hoặc bị chỉnh sửa.

Giờ bạn đã thấy cách quản lý địa chỉ public IP và domain name công khai, nhưng điều quan trọng là hiểu rằng không phải mọi thứ đều nên truy cập được công khai qua internet. Một lý do là trên thế giới không đủ địa chỉ IP để mọi thứ đều công khai. Như bạn đã thấy, ta đã dùng cạn không gian địa chỉ IPv4, trong khi mức áp dụng IPv6 toàn cầu vẫn thấp. Lý do khác là bảo mật. Nhiều thiết bị không được khóa đủ chặt để đưa ra công khai. Vì vậy, một phần rất lớn của networking là private, và đó là trọng tâm của mục tiếp theo.

## Private Networking

Private networking là một phần của *chiến lược defense-in-depth* (phòng thủ nhiều lớp), thiết lập nhiều lớp bảo mật dự phòng cho nhau. Hãy xem lâu đài trong Hình 7-3.

Người xây lâu đài không chỉ dựa vào một bức tường để giữ an toàn. Họ dùng nhiều lớp phòng thủ, gồm hào nước, tường đồng tâm, cổng, tháp, lô cốt chính, binh lính và bẫy. Nếu một lớp thất thủ, bạn có thể lui về các lớp khác và vẫn an toàn. Bạn nên thiết kế kiến trúc phần mềm tương tự, với nhiều lớp phòng thủ, để nếu một lớp hỏng, các lớp khác vẫn bảo vệ bạn.

Ví dụ, các server bạn đã deploy trong sách này đến giờ đều truy cập được qua internet công cộng. Thứ duy nhất giữ chúng an toàn là firewall (security group), mặc định chặn truy cập tới mọi port. Đó là một lớp bảo vệ khá mỏng. Chỉ cần một sai sót, một port mở mà lẽ ra không được mở, là server của bạn có thể bị tổn thương. Trong thực tế, sớm hay muộn bạn *sẽ* mắc sai lầm. Kẻ xấu quét port mở và các lỗ hổng khác *mọi lúc*, và nhiều sự cố bảo mật không phải do bẻ khóa bằng thuật toán tài tình mà do những kẻ cơ hội chộp lấy lỗ hổng dễ dàng vì ai đó mắc lỗi. Nếu chỉ một người mắc lỗi là đủ gây sự cố bảo mật, lỗi không nằm ở người đó mà ở cách bạn thiết lập bảo mật.

![Hình 7-3. Lâu đài Beaumaris (ảnh của Llywelyn2000)](images/07-how-to-set-up-networking/fig-03.png)

*Hình 7-3. Lâu đài Beaumaris ([ảnh của Llywelyn2000](https://oreil.ly/q6LXF))*

> **Điểm cốt lõi 3**
>
> Dùng chiến lược defense-in-depth để bảo đảm bạn không bao giờ chỉ cách thảm họa đúng một sai lầm.

Cách an toàn hơn là deploy gần như toàn bộ server vào các *private network*. Những network này được tổ chức thiết lập chỉ để tổ chức đó dùng, chẳng hạn network ở văn phòng, trường đại học, data center và gia đình. Thông thường, private network được khóa để chỉ những cá nhân được cấp quyền trong tổ chức đó truy cập được. Cách tiếp cận này có các ưu điểm sau:

- **Defense in depth**: Server trong private network có ít nhất hai lớp bảo vệ: thứ nhất, kẻ xấu phải vào được private network của bạn, và thứ hai, sau đó họ còn phải tìm được lỗ hổng trên một server, chẳng hạn firewall cấu hình sai. Thực ra, một thiết lập private networking tốt có thể tạo ra nhiều hơn hai lớp, như bạn sẽ thấy ở phần sau của chương.
- **Cô lập workload**: Bạn đã thấy ở Chương 6 rằng environment có thể được thiết lập theo nhiều cách: server khác nhau, account khác nhau, data center khác nhau, và, là trọng tâm của chương này, network khác nhau. Private network cho bạn một cách cô lập các loại workload khác nhau. Một pattern phổ biến là deploy các sản phẩm và team khác nhau vào các private network riêng; một pattern phổ biến khác là deploy server data store và server ứng dụng vào các private network riêng. Sau đó bạn có thể chọn không cho phép network traffic nào giữa các loại workload, hoặc chỉ cho phép traffic giữa các IP và port cụ thể. Cách nào cũng giảm khả năng một workload vô tình hoặc cố ý gây vấn đề cho workload khác.
- **Kiểm soát và giám sát tốt hơn**: Private network cho bạn kiểm soát chi tiết việc định tuyến, gồm quản lý các pattern traffic cho traffic *north-south* (giữa server của bạn và thế giới bên ngoài) và traffic *east-west* (giữa các server trong network của bạn). Private network cũng cho phép cấu hình các biện pháp kiểm soát bảo mật và thiết lập giám sát, chẳng hạn thu thập *flow log*, cho bạn thấy toàn bộ traffic đi qua private network.

Vì tất cả những ưu điểm này, private network nên là lựa chọn mặc định của bạn.

> **Điểm cốt lõi 4**
>
> Mặc định deploy toàn bộ server vào private network, chỉ đưa ra internet công cộng một số ít server đã được khóa chặt.

Tiếp theo, bạn sẽ học những điều cơ bản về private networking bằng cách xem các physical network trong data center on-prem, rồi đến virtual network trên cloud.

### Physical Private Network

Hãy điểm qua cách physical network hoạt động. Networking là một chủ đề khổng lồ, nên tôi phải nén rất nhiều thông tin, và những gì bạn thấy ở đây là bức tranh đơn giản hóa, bỏ qua một số sắc thái. Hãy bắt đầu bằng việc nghĩ xem bạn sẽ nối các máy tính với nhau thế nào. Nối hai máy tính thì dễ: chỉ cần một sợi cáp, như Hình 7-4.

![Hình 7-4. Nối hai máy tính](images/07-how-to-set-up-networking/fig-04.png)

*Hình 7-4. Nối hai máy tính*

Nối *n* máy tính thì phức tạp hơn. Nếu phải nối mỗi máy tính với mọi máy tính khác, bạn sẽ cần *n*[2] sợi cáp, vừa lộn xộn vừa đắt. Giải pháp là nối tất cả máy tính vào một *switch* duy nhất, thiết bị có thể chuyển tiếp dữ liệu giữa các máy tính, chỉ cần N sợi cáp, như Hình 7-5.

![Hình 7-5. Nối nhiều máy tính qua một switch](images/07-how-to-set-up-networking/fig-05.png)

*Hình 7-5. Nối nhiều máy tính qua một switch*

Các máy tính được nối này tạo thành một *network*. Nối hai network thì dễ; thường bạn làm bằng *router*, như Hình 7-6.

![Hình 7-6. Nối hai network qua router](images/07-how-to-set-up-networking/fig-06.png)

*Hình 7-6. Nối hai network qua router*

Nối *n* network thì khó, vì bạn lại gặp vấn đề *n*[2]. Giải pháp là nối các router đó bằng internet, như Hình 7-7.

![Hình 7-7. Nối nhiều network với nhau qua internet](images/07-how-to-set-up-networking/fig-07.png)

*Hình 7-7. Nối nhiều network với nhau qua internet*

Thuật ngữ “internet” bắt nguồn từ *inter*connected *net*works: một network của các network. Nhiều network trong số đó là private. Ví dụ, bạn có thể có một private network trong nhà hoặc trong data center. Với network gia đình, có lẽ bạn nhận một router từ ISP, thực chất vừa là switch vừa là router, và nó tạo một private network cho phép các thiết bị ở nhà (ví dụ máy tính, laptop, điện thoại, tablet, máy in, TV) nói chuyện với nhau. Với network trong data center, kỹ thuật viên data center thiết lập nhiều switch và router, tạo một private network cho phép các server trong data center đó nói chuyện với nhau.

Phần lớn private network có một số đặc điểm then chốt:

- Chỉ các thiết bị được cấp quyền mới được kết nối vào private network.
- Private network dùng các dải địa chỉ private IP.
- Private network định nghĩa các quy tắc kết nối.
- Phần lớn thiết bị trong private network truy cập internet công cộng qua một gateway.

Hãy xem từng đặc điểm.

#### Chỉ các thiết bị được cấp quyền mới được kết nối vào private network

Gần như ai cũng kết nối được vào internet công cộng, nhưng một đặc điểm then chốt của private network là chỉ những thiết bị bạn cho phép rõ ràng mới được kết nối. Chẳng hạn, cách duy nhất để kết nối vào private network trong data center là vào tận data center và cắm cáp vào router và switch. Tương tự, cách duy nhất để kết nối vào private network trong nhà bạn là nối trực tiếp với router của ISP bằng cáp Ethernet, hoặc nếu router hỗ trợ WiFi, bạn phải ở trong tầm sóng của ăng-ten và thường cần mật khẩu.

#### Private network dùng các dải địa chỉ private IP

IPv4 dành riêng các địa chỉ IP sau cho private network ([RFC 1918](https://oreil.ly/2syTc)):

```text
10.0.0.0 - 10.255.255.255
172.16.0.0 - 172.31.255.255
192.168.0.0 - 192.168.255.255
```

Bạn có thể diễn đạt các dải địa chỉ IP gọn hơn bằng *ký hiệu Classless Inter-Domain Routing (CIDR)*, định nghĩa các *CIDR block* dạng `a.b.c.d/e`. `a.b.c.d` là một địa chỉ IP, còn `e` là số thập phân cho biết bao nhiêu bit của địa chỉ IP, khi viết ở dạng nhị phân, được giữ nguyên, nên dải IP được xác định bởi tất cả các bit còn lại có thể thay đổi. Ví dụ, `0.0.0.0/0` biểu diễn toàn bộ địa chỉ IP, vì không bit nào giữ nguyên; `1.2.3.4/32` chỉ biểu diễn đúng một địa chỉ IP `1.2.3.4`, vì cả 32 bit giữ nguyên; `10.0.0.0/24` biểu diễn các IP từ `10.0.0.0` đến `10.0.0.255`, vì 24 bit đầu giữ nguyên, còn 8 bit cuối thay đổi. Dùng ký hiệu CIDR, ba dải địa chỉ private IP của RFC 1918 được biểu diễn như sau:

```text
10.0.0.0/8
172.16.0.0/12
192.168.0.0/16
```

Trong khi mỗi địa chỉ public IP phải là duy nhất, các private IP này được dùng đi dùng lại trong gần như mọi private network, vì chúng *chỉ* dùng được cho private network. Ví dụ, nếu xem cài đặt WiFi hoặc Ethernet của máy tính khi đang ở network nhà, bạn thường sẽ thấy địa chỉ IP dạng `192.168.xxx.yyy`. Phần lớn network trong data center dùng `10.0.0.0/8` hoặc `172.16.0.0/12`.

#### Private network định nghĩa các quy tắc kết nối

Trong network gia đình, tùy router, bạn thường định nghĩa được vài quy tắc kết nối cơ bản, như chặn truy cập đi ra tới website cụ thể hoặc request đi vào từ địa chỉ IP cụ thể. Trong network data center, bạn kiểm soát hoàn toàn việc kết nối. Với mỗi thiết bị trong network, bạn có thể chỉ định địa chỉ IP, các port được phép dùng, các thiết bị khác nó được nói chuyện, và cách traffic được định tuyến tới và từ thiết bị đó. Một phần hành vi này bạn kiểm soát bằng phần cứng — cụ thể là thiết bị nào được nối bằng cáp. Phần còn lại bạn kiểm soát bằng phần mềm, dựa trên cấu hình trong switch và router.

Vì data center có thể có hàng trăm hay hàng nghìn server, người ta thường chia private network thành các *subnet* (subnetwork) và gán quy tắc cho subnet thay vì cho từng thiết bị. Ví dụ, một cách làm phổ biến là chạy một số ít server, như load balancer, trong một subnet gọi là *demilitarized zone* (DMZ), cho phép truy cập trực tiếp các server đó từ internet công cộng, và chạy phần server còn lại trong một private subnet khác, không truy cập được từ internet công cộng và được khóa chặt hơn.

#### Phần lớn thiết bị trong private network truy cập internet công cộng qua gateway

Thiết bị trong private network không truy cập được từ internet công cộng. Về bảo mật thì tuyệt vời, nhưng nếu các thiết bị đó cần truy cập internet một cách hạn chế (ví dụ để gọi một API) thì sao? Một lựa chọn là gán địa chỉ public IP cho chúng. Ví dụ, bạn có thể gán một public IP cho server trong DMZ; khi đó server có hai địa chỉ IP, một public dùng để giao tiếp với internet, và một private dùng để giao tiếp với các thiết bị khác trong private network.

Tuy nhiên, cố gán public IP cho mọi thiết bị trong private network phần lớn làm mất ý nghĩa của việc có private network — cụ thể là mong muốn giữ các thiết bị đó riêng tư và tránh cạn địa chỉ IPv4. Vì vậy, đại đa số thiết bị trong private network truy cập internet công cộng qua một *gateway*. Dưới đây là vài loại gateway phổ biến nhất:

- **Load balancer**: Một loại gateway bạn đã thấy là load balancer, cho phép request xuất phát từ internet công cộng được định tuyến tới app server trong private network của bạn theo các quy tắc bạn định nghĩa trong load balancer. Ví dụ, nếu người dùng gửi request tới load balancer ở port 80 cho domain *foo.com*, chuyển tiếp request tới một nhóm app server cụ thể ở port 8080.
- **NAT gateway**: *Network address translation (NAT) gateway* cho phép request xuất phát từ private network được định tuyến ra internet công cộng. Bên dưới, nhiều NAT gateway thực hiện *port address translation* (PAT). Để gọi API tới *some-service.com*, server trong private network gửi request đó tới NAT gateway, NAT gateway chuyển tiếp tới *some-service.com*, đồng thời sửa (“translate”) request trên đường đi để trông như nó xuất phát từ public IP của NAT gateway ở một port number cụ thể. Khi response từ *some-service.com* quay về port đó, NAT gateway biết phải chuyển response cho server nào, và nó translate response để trông như đến thẳng từ *some-service.com*.
- **Forward proxy**: *Forward proxy* giống một NAT gateway chuyên dụng, chỉ cho phép server gửi request đi ra tới một danh sách endpoint tin cậy được quản lý cẩn thận. Networking xoay quanh các lớp phòng thủ, và trong khi phần lớn các lớp đó giữ kẻ tấn công ở ngoài, forward proxy giữ chúng ở trong. Nếu ai đó vượt qua được mọi lớp khác và đột nhập vào hệ thống, tuyến phòng thủ cuối cùng của bạn là làm cho họ khó mang thứ gì giá trị, như dữ liệu khách hàng, ra ngoài nhất có thể. Nhiều kẻ tấn công sẽ cố gửi dữ liệu đánh cắp về server của chúng, và mục tiêu của forward proxy là chặn *data exfiltration* (tuồn dữ liệu ra ngoài) này.
- **ISP router**: Trong network gia đình, router bạn nhận từ ISP thường tự cấu hình làm NAT gateway. Mọi thiết bị trong nhà gửi tất cả request dành cho internet công cộng qua router, router dùng PAT để trả response cho bạn trong khi vẫn giấu các thiết bị đó.

Gateway mang lại ba lợi ích lớn. Thứ nhất, chúng cho phép thiết bị trong private network nói chuyện với public network. Thứ hai, gateway che giấu các thiết bị trong private network, tạo một lớp bảo vệ, và chỉ cho đi qua traffic bạn cho phép rõ ràng. Thứ ba, một gateway có thể chia sẻ một hoặc vài địa chỉ public IP cho hàng nghìn thiết bị trong private network của nó. Đây là một trong những cách giúp chúng ta đưa được nhiều hơn 4 tỷ thiết bị lên internet công cộng, bất chấp giới hạn của IPv4.

Giờ bạn đã thấy những điều cơ bản về private networking trong thế giới vật lý, hãy xem private networking trông ra sao trên cloud, nơi mọi thứ đều được ảo hóa.

### Virtual Private Network

Nếu bạn deploy lên cloud, cloud provider đã lo toàn bộ physical networking cho bạn: tất cả server, switch, router và cáp đã được đấu nối sẵn, phần lớn theo cách bạn không thấy hay kiểm soát được. Thứ bạn kiểm soát được là *virtual network*, cấu hình hoàn toàn bằng phần mềm (vì vậy đôi khi còn gọi là *software-defined networking*). Trong mục này, bạn sẽ học về virtual network trên cloud, virtual network trong các công cụ orchestration, rồi đi qua ví dụ tạo một virtual network trên AWS.

#### Virtual network trên cloud

Mỗi cloud provider cung cấp các tính năng networking hơi khác nhau, nhưng thường có chung các đặc điểm cơ bản sau:

- **Bạn có thể tạo VPC**: Phần lớn cloud provider cho phép tạo một private network gọi là *virtual private cloud* (VPC). Đây là tên AWS và Google Cloud dùng, cũng là tên tôi dùng trong sách này, còn Azure gọi là virtual network (VNet).
- **VPC gồm các subnet**: Mỗi VPC chứa một hoặc nhiều subnet. Mỗi subnet có một dải địa chỉ IP thuộc RFC 1918 (ví dụ `10.0.0.0/24`).
- **Subnet cấp địa chỉ IP**: Các resource bạn deploy vào subnet nhận một địa chỉ IP từ dải IP của subnet đó. Ví dụ, nếu deploy ba server vào subnet có dải IP `10.0.0.0/24`, các server có thể nhận IP `10.0.0.20`, `10.0.0.21` và `10.0.0.22`.
- **Bạn bật kết nối bằng route table**: Mỗi subnet có một *route table* điều khiển cách định tuyến traffic. Mỗi hàng trong route table thường định nghĩa một destination và nơi chuyển traffic gửi tới destination đó. Mỗi lần VPC cần định tuyến một packet, nó duyệt route table và dùng route cụ thể nhất khớp với destination của packet. Ví dụ, xem route table trong Bảng 7-2.

**Bảng 7-2. Một route table**

| **Destination** | **Target** |
|---|---|
| 10.0.0.0/16 | VPC Foo |
| 10.1.0.0/16 | VPC Bar |
| 0.0.0.0/0 | NAT gateway |

Route table này cấu hình mọi traffic tới `10.0.0.0/16` đi vào VPC tên Foo, mọi traffic tới `10.1.0.0/16` đi vào VPC tên Bar, và mọi traffic còn lại ( `0.0.0.0/0`) đi tới NAT gateway (để định tuyến ra internet). Với packet có destination `10.0.0.8`, route cụ thể nhất khớp là VPC Foo. Với packet có destination `3.4.5.6`, không route VPC nào khớp, nên nó rơi về route bắt-tất-cả `0.0.0.0/0` và đi tới NAT gateway.

- **Bạn chặn kết nối bằng firewall**: Mỗi cloud provider cung cấp nhiều loại firewall để chặn traffic. Một số firewall áp dụng cho từng resource riêng lẻ, như server, và thường mặc định chặn mọi traffic. Ví dụ, như bạn đã thấy ở các chương trước, mỗi EC2 instance trên AWS có một security group, và bạn phải mở các port cụ thể trong security group để cho phép truy cập. Các firewall khác áp dụng cho cả subnet hoặc VPC, và thường mặc định cho phép mọi traffic, để bạn chỉ định traffic nào cần chặn. Ví dụ, AWS có network firewall dùng để lọc traffic inbound và outbound trên toàn VPC.
- **Bạn truy cập internet công cộng qua gateway**: Cũng như với data center vật lý, bạn có thể chạy nhiều loại gateway để cho server trong VPC truy cập internet công cộng. Ví dụ, gần như mọi cloud provider đều cung cấp load balancer và NAT gateway.

Để dễ bắt đầu hơn, một số cloud provider cho phép deploy resource mà không cần tạo VPC, đôi khi bằng cách cung cấp default VPC (như bạn đã thấy với AWS). Nếu muốn bảo mật và kiểm soát network tốt hơn, bạn phải tạo custom VPC, như sẽ thấy ở phần sau trong “Example: Create a VPC in AWS”.

#### Virtual network trong các công cụ orchestration

Một số công cụ orchestration tự tạo virtual network của riêng chúng, như [Kubernetes networking](https://oreil.ly/K682q) và [Red Hat OpenShift Networking](https://oreil.ly/_LL76). Lý do là nhiều công cụ orchestration, nhất là công cụ open source, được thiết kế để chạy ở bất kỳ data center hay cloud nào, và để giải các bài toán orchestration cốt lõi ở Chương 3 có liên quan đến networking (ví dụ load balancing, service communication) theo cách portable, chúng tự tạo virtual network. Các virtual network này thường chịu trách nhiệm *IP address management* (cấp địa chỉ IP cho ứng dụng chạy trong công cụ orchestration), *service communication* (cho phép các ứng dụng giao tiếp với nhau) và *ingress* (cho phép ứng dụng nhận request từ bên ngoài).

Điểm mấu chốt cần hiểu là nếu bạn dùng công cụ orchestration có virtual network riêng, bạn sẽ phải tích hợp hai bộ công nghệ networking: một của công cụ orchestration, một của data center hoặc cloud provider. Vì các công cụ orchestration này deploy được trên nhiều môi trường, chúng thường cung cấp plugin để lo việc tích hợp. Ví dụ, Kubernetes hỗ trợ plugin *Container Network Interface* (CNI) để quản lý cluster networking, và *ingress controller* để quản lý ingress. Bảng 7-3 cho thấy CNI plugin và ingress controller điển hình khi deploy Kubernetes với các cloud provider, và cách chúng cho phép bạn tích hợp Kubernetes networking (IP address management, service communication và ingress) với networking của cloud provider đó.

**Bảng 7-3. So sánh hành vi của các networking plugin cho Kubernetes trên nhiều cloud**

| **Cloud** | **CNI plugin điển hình** | **Ingress controller điển hình** | **IP address management** | **Service communication** | **Ingress** |
|---|---|---|---|---|---|
| AWS | [Amazon VPC CNI plugin](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html) | [AWS ELB controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller) | Cấp IP từ các subnet của AWS VPC | Dùng routing của AWS VPC | Deploy AWS load balancer |
| Google Cloud | [Cilium GKE plugin](https://docs.cilium.io/en/latest/network/concepts/ipam/gke) | [GKE ingress controller](https://cloud.google.com/kubernetes-engine/docs/concepts/ingress) | Cấp địa chỉ IP từ các subnet của Cloud VPC | Dùng routing của Cloud VPC | Deploy Cloud load balancer |
| Azure | [Azure CNI plugin](https://github.com/Azure/azure-container-networking/tree/master) | [nginx ingress controller](https://learn.microsoft.com/en-us/azure/aks/app-routing?tabs=default%2Cdeploy-app-default) | Cấp địa chỉ IP từ các subnet của VNet | Dùng routing của VNet | Deploy nginx |

Giờ bạn đã thấy hai loại virtual network phổ biến nhất, hãy đi qua ví dụ deploy một cái trên AWS.

#### Ví dụ: Tạo VPC trên AWS

Ở đây bạn sẽ tạo một custom VPC trên AWS và deploy vài EC2 instance vào đó. Trong repo code mẫu của sách, ở thư mục *ch7/tofu/modules/vpc*, bạn sẽ thấy module `vpc` có thể tạo VPC như Hình 7-8.

![Hình 7-8. Sơ đồ của VPC](images/07-how-to-set-up-networking/fig-08.png)

*Hình 7-8. Sơ đồ của VPC*

VPC này có cấu hình sau:

- **Dải địa chỉ IP**: VPC cho phép bạn chỉ định dải địa chỉ IP (CIDR block) để dùng. Ví dụ, như Hình 7-8, bạn có thể dùng `10.0.0.0/16`, một trong các dải địa chỉ private IP của RFC 1918, và `/16` là CIDR block lớn nhất AWS cho phép. Lựa chọn này cho bạn 65.536 địa chỉ IP, đủ cho phần lớn trường hợp. Module `vpc` tự chia dải IP này thành hai subnet, một public subnet và một private subnet, như mô tả tiếp theo.
- **Public subnet**: VPC có một *public subnet*, truy cập trực tiếp được từ internet công cộng (một DMZ). Bạn thường dùng public subnet để chạy các server như load balancer, vốn được thiết kế để người dùng truy cập trực tiếp. Trên AWS, để biến một subnet thành public, bạn phải làm ba việc (module `vpc` lo hết cho bạn). Thứ nhất, tạo một *internet gateway*, thành phần đặc thù của AWS cho phép giao tiếp giữa internet công cộng và VPC. Thứ hai, tạo một route trong route table của subnet để gửi traffic tới internet gateway, thường làm bằng route bắt-tất-cả ( `0.0.0.0/0`), giả định rằng mọi traffic không khớp destination cụ thể hơn đều nhắm tới internet công cộng. Thứ ba, cấu hình VPC để gán địa chỉ public IP cho mọi EC2 instance deploy vào đó. Public subnet cũng cấp địa chỉ private IP cho EC2 instance từ một phần dải IP của VPC (ví dụ `10.0.0.0/21`).
- **Private subnet**: VPC cũng có một *private subnet*, *không* truy cập trực tiếp được từ internet công cộng. Bạn thường dùng private subnet để chạy phần server còn lại, nhất là data store, trong môi trường được bảo vệ hơn. Trên AWS, subnet mặc định là private. Server trong các subnet đó nói chuyện được với resource khác trong VPC, nhưng không gì bên ngoài VPC nói chuyện được với chúng, và trừ khi bạn thêm NAT gateway (module `vpc` này *không* làm), các server đó không nói chuyện được với bất cứ gì ngoài VPC (chẳng hạn internet công cộng). Thiết lập này khiến kẻ xấu khó đột nhập vào server hơn, và nếu bằng cách nào đó vào được, cũng khó tuồn dữ liệu ra hơn. Không có truy cập internet còn bảo đảm bạn không thể vô tình (hoặc cố ý) cài phần mềm từ internet công cộng (thứ bạn cũng không cần nếu dùng server templating và immutable infrastructure, như đã giới thiệu ở Chương 2).

Để dùng module `vpc`, tạo một OpenTofu root module mới tên `vpc-ec2`:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch7/tofu/live/vpc-ec2
$ cd ch7/tofu/live/vpc-ec2
```

Trong thư mục *vpc-ec2*, tạo *main.tf* với nội dung như Ví dụ 7-6.

**Ví dụ 7-6. Dùng module** `vpc` **(**[***ch7/tofu/live/vpc-ec2/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/vpc-ec2/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "vpc" {
  source  = "brikis98/devops/book//modules/vpc"
  version = "1.0.0"

  name       = "example-vpc"  ❶
  cidr_block = "10.0.0.0/16"  ❷
}
```

Code trên dùng module `vpc` để làm các việc sau:

❶ Đặt tên VPC là `example-vpc`.

❷ Cấu hình VPC dùng `10.0.0.0/16` làm CIDR block.

Tự bản thân VPC chưa làm được gì nhiều, nên hãy deploy vài EC2 instance vào đó. Trước tiên, cập nhật *main.tf* để deploy một EC2 instance vào public subnet, như Ví dụ 7-7:

**Ví dụ 7-7. EC2 instance trong public subnet (**[***ch7/tofu/live/vpc-ec2/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/vpc-ec2/main.tf)**)**

```hcl
module "public_instance" {
  source  = "brikis98/devops/book//modules/ec2-instances"
  version = "1.0.0"

  name          = "public-instance"  ❶
  num_instances = 1  ❷
  instance_type = "t2.micro"
  ami_name      = "sample-app-packer-*"  ❸
  http_port     = 8080
  user_data     = file("${path.module}/user-data.sh")  ❹
  vpc_id        = module.vpc.vpc.id  ❺
  subnet_id     = module.vpc.public_subnet.id  ❻
}
```

Code này dùng module `ec2-instances` mà bạn đã thấy ở đầu chương để deploy một EC2 instance như sau:

❶ Đặt tên instance là `public-instance`.

❷ Chỉ deploy một EC2 instance.

❸ Một lần nữa, chạy AMI `sample-app-packer` bạn đã build ở Chương 3.

❹ Cấu hình instance chạy user data script mà bạn sẽ thấy ngay sau đây.

❺ Cấu hình instance chạy trong VPC bạn đã tạo.

❻ Cấu hình instance chạy trong public subnet của VPC bạn đã tạo.

Sao chép user data script từ Chương 3.

```bash
$ cp ../../../../ch3/tofu/live/asg-sample/user-data.sh .
```

Giờ bạn đã có một instance trong public subnet, hãy cập nhật *main.tf* để deploy một instance vào private subnet như Ví dụ 7-8.

**Ví dụ 7-8. EC2 instance trong private subnet (**[***ch7/tofu/live/vpc-ec2/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/vpc-ec2/main.tf)**)**

```hcl
module "private_instance" {
  source  = "brikis98/devops/book//modules/ec2-instances"
  version = "1.0.0"

  name          = "private-instance"  ❶
  num_instances = 1
  instance_type = "t2.micro"
  ami_name      = "sample-app-packer-*"
  http_port     = 8080
  user_data     = file("${path.module}/user-data.sh")
  vpc_id        = module.vpc.vpc.id
  subnet_id     = module.vpc.private_subnet.id  ❷
}
```

Code này giống hệt code cho public instance, ngoại trừ các điểm sau:

❶ Đặt tên instance là `private-instance`.

❷ Chạy instance trong private subnet của VPC bạn đã tạo.

Tạo file *outputs.tf* với nội dung trong Ví dụ 7-9.

**Ví dụ 7-9. Output variable (**[***ch7/tofu/live/vpc-ec2/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/vpc-ec2/outputs.tf)**)**

```hcl
output "public_instance_public_ip" {
  description = "The public IP of the public instance"
  value       = module.public_instance.public_ips[0]
}

output "public_instance_private_ip" {
  description = "The private IP of the public instance"
  value       = module.public_instance.private_ips[0]
}

output "private_instance_public_ip" {
  description = "The public IP of the private instance"
  value       = module.private_instance.public_ips[0]
}

output "private_instance_private_ip" {
  description = "The private IP of the private instance"
  value       = module.private_instance.private_ips[0]
}
```

Code này xuất địa chỉ public IP và private IP của các EC2 instance. Deploy module `vpc-ec2` như thường lệ: xác thực với AWS rồi chạy `init` và `apply`:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` xong, bạn sẽ thấy một số output:

```text
private_instance_private_ip = "10.0.80.65"
private_instance_public_ip = ""
public_instance_private_ip = "10.0.5.100"
public_instance_public_ip = "3.144.105.254"
```

Output gồm địa chỉ private IP của cả hai instance, phải nằm trong CIDR block `10.0.0.0/16` của VPC, cùng public IP của public instance, nhưng *không* có public IP của private instance (nó sẽ là chuỗi rỗng). Đây không phải bug; vì bạn đã deploy private instance vào private subnet, instance đó không nên có địa chỉ public IP!

Để xem các instance có chạy không, gửi một HTTP request tới public IP, port 8080 của public instance:

```bash
$ curl http://3.144.105.254:8080
Hello, World!
```

Bạn sẽ thấy response `Hello, World!` quen thuộc. Nếu chạy được, chúc mừng, giờ bạn đã có một instance chạy thành công trong custom VPC!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Cập nhật module VPC để deploy một NAT gateway, cho các resource chạy trong private subnet truy cập được internet công cộng. Cân nhắc dùng [managed NAT gateway](https://oreil.ly/I2gnq) (lưu ý, nó *không* thuộc AWS free tier).
> - Cập nhật module VPC để deploy mỗi loại subnet (public và private) trên nhiều AZ, để kiến trúc chịu được sự cố của một AZ.

Bạn đã xác nhận được public instance đang chạy, nhưng làm sao test private instance? Nó không có public IP, và nếu bạn thử gửi request tới private IP từ máy của mình, sẽ không được:

```bash
$ curl http://10.0.80.65:8080
curl: (7) Failed to connect to 10.0.80.65 port 80 after 19 ms
```

Để test được instance trong private subnet, bạn phải học cách truy cập private network, là trọng tâm của mục tiếp theo.

## Truy cập Private Network

Deploy server trong private network bảo đảm bạn không thể truy cập trực tiếp server đó từ internet công cộng. Điều này phần lớn là tốt, vì kẻ xấu khó truy cập server của bạn hơn. Tuy nhiên, nếu chính bạn cũng không truy cập được thì lại là vấn đề. Như bạn đã thấy ở mục trước, server trong private subnet không có địa chỉ public IP. Có thể nó đang chạy tốt, nhưng nếu bạn không truy cập được, việc test, debug và phát triển trở nên khó hơn.

May mắn là có những cách cấp quyền truy cập an toàn, có kiểm soát vào private network. Nói chung, có hai cách chính: mô hình castle-and-moat (lâu đài và hào nước) và kiến trúc zero trust.

### Mô hình Castle-and-Moat

Cách truyền thống nhiều công ty dùng để quản lý truy cập private network là *mô hình castle-and-moat*, dựa trên phép so sánh với một lâu đài có vành đai an toàn (tường, hào, cầu rút, v.v.) và bên trong thì mềm yếu. Vào lâu đài thì khó, nhưng một khi đã ở trong, bạn thoải mái đi lại. Private network tương đương là network không cho bạn truy cập bất cứ gì từ bên ngoài, nhưng một khi đã “ở trong” network, bạn truy cập được mọi thứ.

Trong physical network theo mô hình castle-and-moat, chỉ cần kết nối vào network là bạn đã “ở trong”. Ví dụ, với nhiều network văn phòng công ty, nếu bạn cắm cáp vào network, bạn truy cập được mọi thứ trong đó: mọi trang wiki, issue tracker, IT help desk, v.v. Tuy nhiên, nếu bạn ở ngoài physical network, làm sao kết nối vào? Ví dụ, khi làm việc ở nhà, làm sao vào network văn phòng công ty? Hoặc nếu bạn có hạ tầng deploy trong VPC trên cloud, làm sao truy cập private subnet của VPC đó?

Giải pháp phổ biến là deploy một *bastion host*. Trong pháo đài, bastion (pháo lũy) là công trình được thiết kế nhô ra khỏi tường, cho phép gia cố và trang bị vũ khí nhiều hơn, để chịu đòn tấn công tốt hơn. Trong network, bastion host là server được thiết kế để nhìn thấy được từ bên ngoài network (tức nằm trong DMZ), và server này được hardening và giám sát thêm, để chịu tấn công tốt hơn. Ý tưởng là bạn giữ đại đa số server ở private, với network đóng vai trò vành đai an toàn (như tường và hào), và dùng bastion host làm điểm vào duy nhất của network. Vì chỉ có một bastion, bạn có thể đầu tư nhiều công sức để bảo vệ nó. Người dùng kết nối tới bastion host qua các giao thức như SSH, RDP hoặc VPN, như bạn sẽ thấy ở phần sau. Vì bastion host “ở trong” network, sau khi kết nối thành công tới bastion host, bạn cũng “ở trong”, và truy cập được mọi thứ khác trong network, như Hình 7-9.

![Hình 7-9. Mô hình castle-and-moat với bastion host làm điểm truy cập duy nhất](images/07-how-to-set-up-networking/fig-09.png)

*Hình 7-9. Mô hình castle-and-moat với bastion host làm điểm truy cập duy nhất*

Ví dụ, nếu kết nối được tới bastion host trong Hình 7-9, bạn truy cập được mọi thứ trong private subnet của VPC đó, gồm các private server và database có IP `10.0.0.20`, `10.0.0.21` và `10.0.0.22`. Cách này từng hiệu quả, nhưng trong thế giới hiện đại, cách tiếp cận castle-and-moat dẫn tới các lo ngại về bảo mật, như bàn tiếp theo.

### Zero Trust Architecture

Cách tiếp cận castle-and-moat ra đời trong một thế giới mà:

- Bạn có một physical network (router, switch, cáp) trong văn phòng.
- Bạn phải có mặt ở văn phòng để truy cập network.
- Bạn phải dùng máy tính của công ty để kết nối network.

Tóm lại, *vị trí* của bạn trên network có ý nghĩa; một số vị trí được tin cậy, số khác thì không. Thế giới chúng ta đang sống ngày càng không còn như vậy, vì ngày nay:

- Nhiều network là ảo, chẳng hạn VPC trong một AWS account.
- Nhiều nhân viên làm việc từ xa, truy cập network từ nhà, coworking space, quán cà phê, sân bay, v.v.
- Nhiều thiết bị cá nhân (laptop, tablet, điện thoại) cần kết nối vào network.

Vì thế, với nhiều công ty, ý tưởng về vành đai an toàn và bên trong mềm yếu không còn hợp lý. Không còn “vành đai” hay “bên trong” rõ ràng, và không vị trí nào trên network có thể được ngầm tin cậy. Điều này dẫn tới sự trỗi dậy của *zero trust architecture* (ZTA), dựa trên khái niệm “never trust, always verify” (không bao giờ tin, luôn kiểm chứng): bạn không bao giờ tin một người dùng hay thiết bị chỉ vì họ truy cập được một vị trí trên network. Các nguyên tắc cốt lõi của ZTA có thể tóm tắt như sau:

- **Xác thực mọi người dùng**: Mọi kết nối đều yêu cầu người dùng xác thực, thường bằng single sign-on (SSO) và multi-factor authentication (MFA).
- **Xác thực mọi thiết bị**: Bạn có thể kết nối từ bất kỳ thiết bị nào (laptop, tablet, điện thoại), miễn là đã qua quy trình của công ty để cài các biện pháp bảo mật (ví dụ security scanner), và thiết bị đã được duyệt và thêm vào device inventory.
- **Mã hóa mọi kết nối**: Mọi giao tiếp network phải qua kênh mã hóa. Bạn sẽ học thêm về mã hóa ở Chương 8.
- **Định nghĩa chính sách cho authentication và authorization**: Mỗi phần mềm trong network có thể định nghĩa các chính sách cho biết ai được phép truy cập phần mềm đó và họ có quyền gì. Các chính sách này có thể dùng nhiều nguồn dữ liệu, như vị trí của người dùng (ví dụ văn phòng tại nhà hay một châu lục khác), thời điểm trong ngày (ví dụ trong giờ làm việc hay giữa đêm), và tần suất kết nối (ví dụ lần đầu trong ngày hay 5.000 lần trong 30 giây vừa qua).
- **Áp đặt kiểm soát truy cập least-privilege**: Với mô hình castle-and-moat, một khi ở trong network, bạn truy cập được mọi thứ; ví dụ, khi đã kết nối tới bastion host, bạn truy cập được mọi trang wiki, issue tracker, IT help desk, v.v. Với ZTA, bạn theo *principle of least privilege* (nguyên tắc đặc quyền tối thiểu), nghĩa là chỉ được truy cập những resource thật sự cần cho công việc cụ thể, không hơn; ví dụ, được truy cập wiki nội bộ chỉ cho bạn vào wiki, và *không* cho bạn vào issue tracker, IT help desk hay bất cứ thứ gì khác.
- **Liên tục giám sát và kiểm chứng**: Giả định của ZTA là bạn luôn đang bị tấn công, nên cần liên tục ghi log và audit toàn bộ traffic để nhận ra hành vi đáng ngờ.

Một số ấn phẩm lớn về mô hình ZTA gồm [“No More Chewy Centers: Introducing the Zero Trust Model of Information Security”](https://oreil.ly/fGn1B) của John Kindervag, nơi ông đặt ra thuật ngữ “Zero Trust Model”, [“Zero Trust Architecture"](https://oreil.ly/6sxJJ) của NIST, và [“BeyondCorp: A New Approach to Enterprise Security”](https://oreil.ly/37w62) của Rory Ward và Betsy Beyer ở Google. Bài BeyondCorp của Google có thể nói là thứ làm ZTA trở nên phổ biến, dù bài báo không hề dùng thuật ngữ đó.

Một nguyên tắc đáng ngạc nhiên trong bài BeyondCorp là Google không còn yêu cầu nhân viên làm việc từ xa dùng VPN để truy cập resource nội bộ. Thay vào đó, các resource ấy truy cập trực tiếp qua internet công cộng. Nghe có vẻ nghịch lý: làm sao phơi resource nội bộ ra công khai lại an toàn hơn? Quan điểm của Google là phơi công cụ nội bộ ra công khai buộc bạn đầu tư nhiều công sức bảo vệ chúng hơn so với khi chỉ dựa vào vành đai network. Hình 7-10 cho thấy phiên bản đơn giản hóa của kiến trúc Google mô tả trong BeyondCorp.

![Hình 7-10. Zero-trust architecture](images/07-how-to-set-up-networking/fig-10.png)

*Hình 7-10. Zero-trust architecture*

Ý tưởng là bạn đưa resource nội bộ ra internet công cộng qua một *access proxy*, dùng user database, device registry và access policy để xác thực, phân quyền và mã hóa mọi kết nối. Nhìn lướt qua, cách zero trust ở Hình 7-10 có vẻ không khác mấy cách castle-and-moat ở Hình 7-9: cả hai đều dựa vào một điểm vào duy nhất của network (bastion host hoặc access proxy) để cấp quyền truy cập resource private. Khác biệt then chốt là trong cách castle-and-moat, chỉ bastion host được bảo vệ, còn mọi resource private đều để ngỏ, nên nếu vượt qua được bastion, bạn truy cập được tất cả; trong khi với zero trust, từng resource private đều được bảo vệ, và mỗi cái yêu cầu bạn qua quy trình authorization với access proxy. Thay vì một vành đai quanh toàn bộ resource trong network, zero trust giống như đặt một vành đai riêng quanh từng resource.

Do đó, zero trust không phải một công cụ đơn lẻ bạn áp dụng, mà là thứ bạn tích hợp vào mọi phần của kiến trúc, gồm:

- **Quản lý người dùng và thiết bị**: Một trong những bước đầu khi dùng ZTA là kiểm soát người dùng và thiết bị tốt hơn. Thường bạn muốn bảo đảm authentication cho mọi phần mềm mình dựa vào (ví dụ email, hệ thống version control, bug tracker, cloud account, v.v.) đi qua một identity provider duy nhất (SSO) yêu cầu MFA. Các công cụ hỗ trợ mảng này gồm JumpCloud, Okta và OneLogin ([danh sách đầy đủ](https://oreil.ly/GsGmv)). Bạn cũng cần xác định loại thiết bị nào nhân viên được dùng và cách theo dõi, bảo vệ, xác thực chúng bằng device registry. Đây là lĩnh vực của *mobile device management* (MDM), với một số tên tuổi lớn như JumpCloud, Rippling và Microsoft Intune ([danh sách đầy đủ](https://oreil.ly/Y1qNm)).
- **Truy cập hạ tầng**: Một bài toán khó là quản lý truy cập vào các công cụ hạ tầng rất khác nhau về giao thức, authentication và mã hóa chúng hỗ trợ, như server (ví dụ SSH), database (ví dụ PostgreSQL client), container (ví dụ chạy trên Kubernetes) và network (ví dụ VPC trên AWS). Các công cụ như Teleport và Tailscale ([danh sách đầy đủ](https://oreil.ly/ioNRa)) có thể giúp.
- **Service communication**: Cuối cùng, bạn sẽ phải làm lại cách các microservice giao tiếp với nhau. Ở Chương 6, bạn đã deploy một microservice frontend và backend trên Kubernetes, và frontend nói chuyện được với backend mà không có authentication, authorization hay mã hóa. Nhiều kiến trúc microservice được thiết kế như vậy, dựa vào vành đai network để bảo vệ các service (mô hình castle-and-moat). Trong thế giới ZTA, bạn cần cách an toàn hơn, như sẽ thấy ở “Service Mesh”.

Triển khai một ZTA thật sự là khối lượng công việc khổng lồ, và ít công ty làm được trọn vẹn. Đó là mục tiêu tốt cho mọi công ty hướng tới, nhưng đi xa đến đâu trên con đường ZTA tùy vào quy mô công ty. Các startup nhỏ thường dùng cách castle-and-moat; công ty cỡ vừa thường áp dụng một vài nguyên tắc ZTA, như dùng SSO và bảo vệ giao tiếp giữa các microservice; doanh nghiệp lớn cố đạt phần lớn các nguyên tắc ZTA. Như bạn đã thấy ở “Sự tiến hóa của DevOps”, bạn cần điều chỉnh kiến trúc theo nhu cầu và năng lực của công ty.

> **Điểm cốt lõi 5**
>
> Trong mô hình castle-and-moat, bạn tạo một vành đai network vững chắc để bảo vệ mọi resource trong private network; trong zero trust architecture, bạn tạo một vành đai vững chắc quanh từng resource.

Giờ bạn đã thấy cách tiếp cận castle-and-moat và zero trust, hãy xem một số công cụ phổ biến nhất để truy cập private network: SSH, RDP và VPN.

### SSH

*Secure Shell* (SSH) là một giao thức *client-server* cho phép bạn kết nối tới một máy tính qua network để thực thi lệnh, như Hình 7-11.

![Hình 7-11. Dùng SSH để kết nối tới bastion host](images/07-how-to-set-up-networking/fig-11.png)

*Hình 7-11. Dùng SSH để kết nối tới bastion host*

Ví dụ, client có thể là máy tính của một developer tên Alice trong team bạn, còn server có thể là bastion host. Khi Alice kết nối tới bastion host qua SSH, cô nhận được một terminal từ xa, nơi cô chạy lệnh và truy cập private network như thể đang dùng trực tiếp bastion host.

SSH có mặt khắp nơi: gần như mọi bản phân phối Linux, Unix và macOS hiện đại đều hỗ trợ SSH sẵn, và có nhiều client cho Windows. SSH cũng thường được xem là giao thức trưởng thành và an toàn, vì nó là chuẩn mở có các bản hiện thực open source, đã tồn tại khoảng 30 năm và có một cộng đồng đồ sộ.

Bên dưới, SSH dùng *public-key cryptography* để authentication và mã hóa; bạn sẽ học thêm về các chủ đề này ở Chương 8. Hiện giờ, bạn chỉ cần biết SSH dựa vào một *key pair*, gồm một *public key* và một *private key*. Cấu hình một server chấp nhận public key của một người dùng thì không vấn đề gì, nhưng ở quy mô lớn thì thành thách thức. Nếu cần hỗ trợ rất nhiều server và developer, key rotation và revocation (ví dụ khi developer nghỉ việc), và các mức quyền, truy cập khác nhau (gồm cả truy cập tạm thời), mọi thứ phức tạp hơn nhiều. Một giải pháp là dùng managed service của cloud provider, như Amazon EC2 Instance Connect trên AWS hay metadata-managed SSH connection trên Google Cloud ([danh sách đầy đủ](https://oreil.ly/rgWSc)). Giải pháp khác là dùng các công cụ kết nối đa dụng tôi đã nhắc, như Teleport hoặc Tailscale.

Hãy xem nhanh cách dùng SSH.

#### Cách dùng SSH

Để dùng SSH, trước tiên bạn cấu hình client (ví dụ máy tính của Alice) như sau:

1. Tạo một cặp public key và private key cho Alice.
2. Lưu private key an toàn trên máy của Alice, để chỉ cô ấy truy cập được.

Tiếp theo, bạn cấu hình một hoặc nhiều server, như bastion host và các server trong private subnet ở Hình 7-11, như sau:

1. Chạy SSH dưới dạng tiến trình nền, gọi là *daemon*. Thường bạn làm bằng binary `sshd`. Trên nhiều server, nó được bật sẵn.
2. Cập nhật firewall của server để cho phép kết nối SSH, thường ở port 22.
3. Cấu hình ai được phép xác thực với server bằng cách thêm public key của họ vào *authorized keys file* của một OS user trên server đó, thường ở *~/.ssh/authorized_keys*. Ví dụ, nếu muốn cho Alice SSH vào server bằng OS user `ec2-user`, có home folder */home/ec2-user*, bạn cần thêm public key của Alice vào */home/ec2-user/.ssh/authorized_keys*.

Giờ bạn đã cấu hình client và server, bạn có thể dùng SSH client để kết nối tới server và nhận một terminal, chạy lệnh như thể đang ngồi ngay tại server. Bạn cũng truy cập được network của server đó; ví dụ, nếu Alice kết nối tới bastion host ở Hình 7-11, cô có thể chạy lệnh `curl` trong terminal để truy cập server trong private subnet tại `10.0.0.20`.

Hãy thử SSH với một ví dụ thực trên AWS.

#### Ví dụ: SSH bastion host trên AWS

Ở đầu chương, bạn đã deploy một VPC và hai EC2 instance, một ở public subnet bạn truy cập được, và một ở private subnet bạn không truy cập được. Hãy cập nhật ví dụ đó để bạn truy cập được cả hai instance qua SSH. Ta sẽ dùng một *EC2 key pair*, là key pair mà AWS có thể tạo và quản lý.

> **Coi chừng rắn: EC2 key pair không được khuyến nghị trong production**
>
> Ví dụ này dùng EC2 key pair để bạn thử trải nghiệm SSH đúng kiểu, dùng client `ssh` với private key trên máy mình. Tuy nhiên, AWS chỉ hỗ trợ gắn một EC2 key pair duy nhất, cố định, quản lý thủ công cho mỗi EC2 instance lúc provisioning, nên tôi không khuyên dùng cơ chế này làm chiến lược quản lý SSH key chính trong production. Thay vào đó, bạn nên dùng các công cụ tôi đã nhắc, như EC2 Instance Connect, Teleport hoặc Tailscale.

Vào [trang EC2 key pair](https://oreil.ly/MW7dL) và bấm “Create key pair.” Nhập tên cho key pair, để mọi cài đặt khác ở mặc định, rồi bấm “Create key pair.” AWS sẽ lưu public key của key pair vào database của họ, nhưng sẽ *không* lưu private key. Thay vào đó, nó yêu cầu bạn tải private key về máy. Nhớ lưu ở nơi an toàn, như thư mục *~/.ssh*.

Tiếp theo, thêm passphrase cho private key, để chỉ bạn truy cập được:

```bash
$ ssh-keygen -p -f <KEYPAIR>.pem
Enter new passphrase (empty for no passphrase):
Enter same passphrase again:
```

Cuối cùng, đặt quyền cho private key để chỉ OS user của bạn truy cập được (nếu không, `ssh` sẽ không cho dùng private key):

```bash
$ chmod 400 <KEYPAIR>.pem
```

Giờ private key đã được lưu an toàn trên ổ cứng. Bước còn lại duy nhất là thêm public key vào authorized keys file trên từng EC2 instance. AWS sẽ tự làm việc này nếu bạn chỉ định key pair khi launch EC2 instance. Ví dụ, nếu chỉ định key pair khi launch một Amazon Linux AMI, AWS sẽ thêm public key vào authorized keys file của OS user `ec2-user`. Cập nhật *main.tf* trong root module `vpc-ec2` để chỉ định tên key pair của bạn như Ví dụ 7-10.

**Ví dụ 7-10. Chỉ định key pair (**[***ch7/tofu/live/vpc-ec2/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/tofu/live/vpc-ec2/main.tf)**)**

```hcl
module "public_instance" {
  key_name = "<YOUR_KEYPAIR_NAME>" # TODO: fill in your EC2 key pair name

  # ... (other params omitted) ...
}

module "private_instance" {
  key_name = "<YOUR_KEYPAIR_NAME>" # TODO: fill in your EC2 key pair name

  # ... (other params omitted) ...
}
```

Nhớ cập nhật tham số `key_name` cho cả public instance và private instance thành tên key pair bạn đã đặt. Khi bạn chỉ định `key_name`, module `ec2-instances` tự mở port 22 trong security group để bạn truy cập instance qua SSH.

Để deploy các thay đổi này, chạy `apply`:

```bash
$ tofu apply
```

Trong output của plan, bạn sẽ thấy OpenTofu muốn deploy hai instance mới. Điều này là đúng như dự kiến, vì AWS chỉ cập nhật được authorized keys file ở lần boot đầu tiên, nên nó cần thay thế các instance. Khi `apply` xong, bạn sẽ có các EC2 instance mới, với địa chỉ IP mới:

```text
private_instance_private_ip = "10.0.80.242"
private_instance_public_ip = ""
public_instance_private_ip = "10.0.1.26"
public_instance_public_ip = "18.226.187.40"
```

Lấy địa chỉ public IP của public instance từ output variable `public_instance_public_ip` và thử SSH vào server như sau:

```bash
$ ssh -i <KEYPAIR>.pem ec2-user@<PUBLIC_IP>
The authenticity of host <PUBLIC_IP> can't be established.
ED25519 key fingerprint is SHA256:v+MXP6xY/O3lGxlyywpBhEmr+qFwS0H2ASy77XP…
Are you sure you want to continue connecting (yes/no/[fingerprint])?
```

Bạn sẽ thấy cảnh báo `authenticity of host can't be established` ở lần đầu SSH vào bất kỳ server mới nào, vì SSH client không thể chắc đây đúng là server bạn muốn nói chuyện, mà không phải kẻ xấu đã chặn request của bạn. Nếu muốn cẩn thận, vào [EC2 console](https://oreil.ly/EIwI-), tích ô bên cạnh instance bạn đang kết nối, rồi từ menu trên cùng chọn Actions → Monitor and troubleshoot → Get system log, bạn sẽ thấy log giống Hình 7-12.

![Hình 7-12. System log của một EC2 instance](images/07-how-to-set-up-networking/fig-12.png)

*Hình 7-12. System log của một EC2 instance*

System log hữu ích khi debug EC2 instance ngay từ trình duyệt. Gần cuối file system log, bạn sẽ thấy dòng chữ `BEGIN SSH HOST KEY FINGERPRINTS`, và bên dưới, fingerprint ở đó phải khớp với fingerprint trong cảnh báo của `ssh`. Nếu khớp, gõ `yes` trên terminal rồi nhấn Enter. `ssh` sẽ lưu fingerprint này vào file *~/.ssh/known_hosts*, và sau này không hỏi lại cho địa chỉ IP này (trừ khi fingerprint thay đổi, khi đó bạn sẽ gặp lỗi, vì đó là dấu hiệu có hành vi độc hại).

Sau bước kiểm tra fingerprint, `ssh` sẽ yêu cầu nhập mật khẩu cho SSH key. Gõ vào rồi nhấn Enter. Một hai giây sau, bạn đã kết nối tới server qua SSH và nhận được dấu nhắc terminal trên EC2 instance:

```text
Amazon Linux 2023
https://aws.amazon.com/linux/amazon-linux-2023
[ec2-user@ip-10-0-1-26 ~]$
```

Lúc này bạn có thể chạy lệnh trên EC2 instance. Ví dụ, kiểm tra xem web app đơn giản có chạy cục bộ không:

```bash
[ec2-user@ip-10-0-1-26 ~]$ curl localhost:8080
Hello, World!
```

Thú vị hơn, vì giờ bạn đã “ở trong” network, cuối cùng bạn có thể test xem web app trên private instance có chạy không! Lấy địa chỉ IP của private instance từ output variable `private_instance_private_ip` và thử:

```bash
[ec2-user@ip-10-0-1-26 ~]$ curl <PRIVATE_IP>:8080
Hello, World!
```

Chúc mừng, cuối cùng bạn đã truy cập được một instance trong private network! Thực tế, bạn đang dùng public instance như một bastion host. Có thể SSH vào cả private instance không? Điều này nghĩa là dùng bastion host làm *jump host*, điểm trung chuyển trên đường tới các server khác trong private network. Hãy thử xem.

Nhấn Ctrl-D để ngắt kết nối khỏi public instance, bạn sẽ quay về terminal trên máy của mình. Nếu dùng SSH thường xuyên, việc lần nào cũng phải chỉ định private key và nhập mật khẩu sẽ trở nên tẻ nhạt. Vì vậy, người ta thường dùng `ssh-agent`, một key manager cho SSH lưu tạm private key trong bộ nhớ ở dạng không mã hóa, để bạn xác thực mà không cần chỉ định key hay mật khẩu. Dùng `ssh-add` để thêm key vào `ssh-agent`:

```bash
$ ssh-add <KEYPAIR>.pem
```

Nhập mật khẩu thêm một lần rồi nhấn Enter. Giờ chạy lại lệnh SSH tới public instance, nhưng lần này bỏ tham số `-i`, vì private key đã nạp vào `ssh-agent`, và thêm tham số `-A` để bật *agent forwarding*, cho phép dùng `ssh-agent` để xác thực từ một server trung gian như bastion host mà không phải sao chép hay để lộ private key:

```bash
$ ssh -A ec2-user@<PUBLIC_IP>
```

Vài giây sau, bạn sẽ có terminal trên EC2 instance, nhưng lần này không bị hỏi về host key hay mật khẩu SSH. Tiếp theo, chạy SSH lần nữa, nhưng lần này trỏ tới địa chỉ IP của private instance:

```bash
[ec2-user@ip-10-0-1-26 ~]$ ssh ec2-user@<PRIVATE_IP>
```

Lần này bạn sẽ lại thấy cảnh báo host key, vì chưa từng kết nối tới private instance. Gõ `yes` và nhấn Enter. Một hai giây sau, bạn sẽ có terminal trên private instance mà không bị hỏi gì thêm, vì authentication diễn ra qua `ssh-agent` forwarding. Giờ bạn có thể chạy lệnh trên private instance, chẳng hạn kiểm tra web app có chạy cục bộ không:

```bash
[ec2-user@ip-10-0-80-242 ~]$ curl localhost:8080
Hello, World!
```

Chúc mừng, bạn đã dùng public instance làm jump host để SSH vào private instance! Để ngắt kết nối, nhấn Ctrl-D *hai lần*, một lần cho private instance và một lần cho public instance.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Thay vì EC2 key pair, hãy thử dùng EC2 Instance Connect hoặc Session Manager. Các lựa chọn này so với nhau thế nào?
> - Thử [SSH port forwarding](https://oreil.ly/Rkmya). Ví dụ, để forward port 8080 trên máy bạn tới port 8080 của private EC2 instance, chạy `ssh -L 8080: <PRIVATE_IP>:8080 ec2-user@<PUBLIC_IP>`, rồi mở *http://localhost:8080* trong trình duyệt.
> - Thử [SSH SOCKS proxy](https://oreil.ly/8i9zm). Ví dụ, để chạy một proxy ở port 8080 định tuyến mọi traffic qua public EC2 instance, chạy `ssh -D 8080 ec2-user@<PUBLIC_IP>`, cấu hình trình duyệt dùng *localhost:8080* làm SOCKS proxy, thế là toàn bộ việc lướt web của bạn được proxy qua EC2 instance đó.

Khi test xong, commit code và chạy `tofu destroy` để dọn sạch mọi thứ trong AWS account.

SSH rất tuyệt cho developer; nhưng không tuyệt lắm với những người khác trong công ty. Yêu cầu một product manager, designer hay giám đốc kinh doanh bình thường dùng SSH để truy cập công cụ nội bộ của công ty có lẽ sẽ không được đón nhận. Hơn nữa, ngay cả developer cũng thường muốn một cách dễ dàng để truy cập private network mà không phải vượt qua đủ thứ rắc rối với lệnh CLI, tunnel và proxy. Đôi khi bạn chỉ muốn một UI dễ dùng. Đây chính là chỗ RDP tỏa sáng, như bàn tiếp theo.

### RDP

*Remote Desktop Protocol* (RDP) là cách kết nối từ xa tới một Windows server và quản lý nó qua UI Windows đầy đủ, như Hình 7-13. Giống hệt như đang ngồi tại máy: bạn dùng được chuột, bàn phím và mọi ứng dụng desktop.

![Hình 7-13. Dùng RDP để quản lý từ xa một Windows server](images/07-how-to-set-up-networking/fig-13.png)

*Hình 7-13. Dùng RDP để quản lý từ xa một Windows server*

Việc dùng được UI Windows đầy đủ khiến RDP phù hợp với mọi vai trò trong công ty (không chỉ developer), và có thể dễ chịu hơn so với bị giới hạn trong terminal (như SSH). Tuy nhiên, RDP chỉ hoạt động với Windows server, và khá tai tiếng về lỗ hổng bảo mật, nên bạn không thể phơi nó trực tiếp ra internet công cộng (như sẽ thấy ngay sau đây).

Hãy xem nhanh cách dùng RDP.

Giống SSH, RDP dùng kiến trúc client-server. Trước tiên, bạn cấu hình server:

1. Bật RDP trong Windows settings.
2. Cập nhật firewall của server để cho phép kết nối RDP, thường ở port 3389. Lưu ý rằng RDP nói chung không được coi là an toàn — nó đã có *rất nhiều* lỗ hổng bảo mật qua các năm — nên *không* khuyến nghị phơi port 3389 trực tiếp ra internet công cộng. Thay vào đó, port đó chỉ nên mở trong network của bạn cho một trong hai thiết bị ở bước tiếp theo.
3. Deploy một VPN (bạn sẽ học thêm ở mục sau) hoặc một *Remote Desktop Gateway* (RD Gateway) phía trước (các) server đang chạy RDP. Việc này bảo vệ server khỏi truy cập trực tiếp, và cung cấp authentication cùng mã hóa an toàn hơn.

Tiếp theo, bạn cấu hình client:

1. Cài RDP client. Nó có sẵn trong phần lớn bản cài Windows, nhưng nếu dùng Mac hoặc Linux, bạn phải cài riêng.
2. Lấy credential để xác thực với Windows server. Cách làm tùy server. Ví dụ, nếu launch Windows EC2 instance trên AWS bằng Windows AMI mặc định, AWS có sẵn user Administrator với mật khẩu sinh ngẫu nhiên mà bạn lấy được từ EC2 console; nếu launch Windows server trên Azure, bạn chỉ định user và mật khẩu lúc launch; nếu quản lý tài khoản Windows bằng một identity provider (ví dụ Active Directory, Microsoft 365) thì dùng login của identity provider đó.

Giờ bạn đã cấu hình client và server, bạn mở RDP client, gõ địa chỉ IP của server cần kết nối (có thể là IP của RD Gateway), nhập username và password khi được hỏi, và sau một hai phút là đăng nhập xong. Bạn có toàn bộ UI Windows, như đã thấy ở Hình 7-13, và từ UI đó, bạn truy cập được private network.

Dùng được UI để truy cập private network là tuyệt, nhưng đó là UI của một máy khác. Đôi khi bạn muốn truy cập private network trực tiếp từ UI máy của chính mình, vì đó là nơi bạn có mọi ứng dụng và dữ liệu. Đây là một trong những mảng VPN tỏa sáng, như bàn tiếp theo.

### VPN

*Virtual private network* (VPN) là cách mở rộng một private network qua nhiều network hoặc thiết bị. Việc bạn đang dùng VPN là trong suốt đối với phần mềm chạy trên các thiết bị đó. Phần mềm giao tiếp với private network như thể thiết bị được cắm vật lý vào network, mà không biết đến VPN hay phải làm gì khác.

VPN client có cho gần như mọi OS (kể cả smartphone), cho phép bạn truy cập private network từ thiết bị của mình theo cách phù hợp với mọi vai trò trong công ty (không chỉ developer). Phần lớn công cụ VPN được xây quanh *Internet Protocol Security* (IPsec) hoặc *Transport Layer Security* (TLS), hai giao thức thường được xem là trưởng thành và an toàn, vì đã tồn tại hơn 30 năm, có mặt khắp nơi và có cộng đồng đồ sộ.

IPsec và TLS thường dựa vào *certificate*, dựa trên public-key cryptography (giống SSH) nhưng cho phép *mutual authentication* (xác thực hai chiều), trong đó client kiểm chứng được VPN server đúng là nó tự nhận bằng certificate của server, và server kiểm chứng được người dùng đúng là họ tự nhận bằng certificate của client. Điều này rất tốt cho bảo mật, nhưng quản lý certificate ở quy mô lớn đôi khi khó (bạn sẽ học thêm về IPsec, TLS và certificate ở Chương 8). Một thách thức khác của VPN là định tuyến toàn bộ network traffic qua VPN server có thể làm tăng latency và giảm throughput.

Ngày nay, VPN có ba trường hợp sử dụng phổ biến:

- **Kết nối nhân viên từ xa vào network văn phòng hoặc data center**: Nếu làm việc ở nhà, bạn kết nối VPN và truy cập được network văn phòng công ty như đang ở văn phòng. Tương tự, bạn dùng VPN để kết nối vào data center, dù là on-prem hay VPC trong cloud account, và truy cập được mọi thứ trong private network đó như thể máy bạn ở cùng data center. Trong trường hợp này, VPN đóng vai trò bastion host. Một số tên tuổi lớn trong mảng này gồm Cisco, Palo Alto Networks và Juniper Networks ([danh sách đầy đủ](https://oreil.ly/0YC3N)).
- **Kết nối hai data center với nhau**: Bạn có thể dùng *site-to-site VPN* để nối hai data center; ví dụ, nối hai data center on-prem, hoặc nối data center on-prem với VPC trên cloud. VPN đóng vai trò proxy giữa các data center, chuyển tiếp an toàn một phần traffic của private network này tới các endpoint nhất định trong private network kia. Vendor VPN bạn dùng ở phía on-prem phần lớn giống như cho network văn phòng (ví dụ Cisco, Palo Alto, Juniper); ở phía cloud, bạn thường dùng service site-to-site VPN của cloud provider, như [AWS virtual private gateway](https://oreil.ly/cWAIn) hoặc [Google Cloud VPN](https://oreil.ly/2W0rA).
- **Che giấu hành vi lướt internet**: Bạn có thể proxy internet traffic qua một VPN ở nước khác để vượt hạn chế địa lý hoặc kiểm duyệt, hoặc giữ lịch sử duyệt web ẩn danh. Phần lớn VPN cho network văn phòng là quá mức cần thiết cho việc này, nên người ta thường dùng các dịch vụ VPN cho người tiêu dùng như NordVPN, ExpressVPN và Proton VPN. Tôi nhắc trường hợp này cho đầy đủ, nhưng nó ngoài phạm vi sách, nên tôi không nói thêm.

Hãy xem nhanh cách dùng VPN cho hai trường hợp đầu.

Với trường hợp kết nối nhân viên từ xa vào network văn phòng hoặc data center, bạn thường dùng kiến trúc client/server. Trước tiên, cấu hình VPN server:

1. Deploy một VPN server làm bastion host và cấu hình phần mềm VPN trên đó.
2. Cập nhật firewall của server để cho phép kết nối VPN. Port dùng tùy công cụ VPN. Ví dụ, IPsec thường dùng nhiều port (500, 4500, 50, 51), còn TLS thường dùng port 443.
3. Cấu hình VPN server để xác thực được người dùng. Cách hoạt động cũng tùy công cụ VPN. Ví dụ, OpenVPN cho người dùng xác thực bằng certificate, còn Tailscale cho người dùng xác thực bằng một identity provider sẵn có, như Active Directory, Google hay Okta (bên dưới, Tailscale cũng dùng certificate, nhưng tự quản lý chúng).

Tiếp theo, cấu hình client:

1. Cài VPN client. Client cụ thể tùy công cụ VPN.
2. Dùng VPN client để xác thực với server.
3. Khi đã xác thực, VPN client thiết lập một tunnel mã hóa tới VPN server và cập nhật cài đặt network trên thiết bị để định tuyến mọi network traffic qua tunnel này. Đây gọi là cấu hình *full tunnel*. Kết quả là mọi phần mềm trên thiết bị — trình duyệt, email client, mọi ứng dụng — đều được truy cập private network một cách trong suốt, như thể thiết bị cắm vật lý vào network đó. Lưu ý rằng cấu hình full tunnel có vài nhược điểm. Ví dụ, nếu nhân viên xem nhiều video trên Netflix hay YouTube, toàn bộ traffic đó giờ đi qua VPN, có thể gây tải lớn cho VPN và tốn nhiều tiền băng thông. Vì vậy, một số phần mềm VPN cho phép dùng chế độ *split tunnel*, chỉ một phần traffic đi qua VPN. Ví dụ, bạn có thể cấu hình các domain name và dải CIDR block ứng với công cụ nội bộ đi qua VPN tunnel, còn mọi thứ khác đi qua kết nối internet bình thường của người dùng.

Với trường hợp nối hai data center, chi tiết tùy thiết bị bạn dùng, nhưng ở mức tổng quan, tại mỗi data center, bạn làm như sau:

1. Thiết lập thiết bị site-to-site VPN. On-prem, đó có thể là appliance vật lý của Cisco, Palo Alto Networks hoặc Juniper. Trên cloud, đó có thể là cấu hình ảo, như virtual private gateway (VPG) trên AWS.
2. Cấu hình routing. Thường bạn muốn định tuyến một số CIDR block qua kết nối VPN tới data center kia. Ví dụ, nếu data center on-prem dùng CIDR block `172.16.0.0/12`, bạn có thể cấu hình route table trong AWS VPC gửi mọi traffic tới `172.16.0.0/12` đến VPG.
3. Cấu hình kết nối và authentication. Với VPN ở mỗi data center, bạn cần địa chỉ IP nó dùng, các thông tin định danh, và cách xác thực, mã hóa kết nối, thường bằng certificate hoặc pre-shared secret key.
4. Tạo VPN tunnel. Lúc này bạn thiết lập một tunnel mã hóa, và mọi traffic được định tuyến tới VPN đều trao đổi qua tunnel này.

Giờ bạn đã thấy cách truy cập private network từ bên ngoài, hãy chuyển sang cách các service bên trong private network giao tiếp.

## Service Communication trong Private Network

Ở Chương 6, bạn đã thấy một cách phổ biến để xử lý vấn đề quy mô, như nhiều traffic và nhiều nhân viên hơn, là tách codebase thành nhiều service được deploy độc lập và giao tiếp với nhau bằng cách gửi message qua network. Để hỗ trợ service communication, bạn sẽ phải đưa ra ba quyết định kỹ thuật:

- **Service discovery**: Làm sao một service biết (các) endpoint cần dùng của service khác?
- **Service communication protocol**: Định dạng của message mà các service gửi cho nhau là gì?
- **Service mesh**: Bạn xử lý security, resiliency, observability và traffic management ra sao?

Ai deploy service cũng phải giải quyết ngay hai quyết định đầu, service discovery và communication protocol. Quyết định thứ ba, service mesh, thường chỉ cần ở quy mô lớn hơn. Mục này trình bày từng vấn đề và bàn một số công cụ, cách tiếp cận để giải quyết.

### Service Discovery

Ngay khi có một service A cần nói chuyện với service B, bạn phải giải quyết *service discovery*: làm sao A biết đúng địa chỉ IP để nói chuyện với B? Đây có thể là bài toán khó, vì mỗi service có thể có nhiều replica chạy trên nhiều server, và số replica cũng như server chúng chạy có thể thay đổi thường xuyên khi bạn deploy phiên bản mới, replica crash rồi được thay, hoặc bạn scale số replica lên xuống theo tải.

> **Điểm cốt lõi 6**
>
> Ngay khi có nhiều hơn một service, bạn sẽ cần một giải pháp service discovery.

Hãy điểm qua một số công cụ dùng cho service discovery.

#### Công cụ service discovery

Một cách làm service discovery là tận dụng một trong các công cụ tổng quát sau:

- **File cấu hình**: Giải pháp đơn giản nhất là hardcode địa chỉ IP của server trong file cấu hình, dùng bất kỳ công cụ cấu hình ứng dụng nào đã thấy ở Chương 6, như JSON, YAML, Cue hay Jsonnet. Ví dụ, service A có thể có file config chứa địa chỉ IP hardcode của các server nơi B được deploy. Cách này ổn khi địa chỉ IP của B không đổi quá thường xuyên, chẳng hạn data center on-prem, nơi bạn có một tập server vật lý tương đối cố định cho B.
- **Load balancer**: Thay vì hardcode địa chỉ IP của từng server, bạn có thể deploy một *internal load balancer* (load balancer chỉ truy cập được trong private network) phía trước các service bằng bất kỳ load balancer nào đã thấy ở Chương 3, như AWS ELB, Google Cloud Load Balancer hay nginx, và chỉ hardcode endpoint của load balancer trong mỗi environment. Mỗi service tra endpoint của load balancer trong cấu hình và gửi request tới service khác theo một quy ước (ví dụ, service A biết có thể đến service B ở path `/B` của load balancer).
- **DNS**: Nếu nhìn kỹ, bạn có thể nhận ra service discovery là chuyển một tên (tên service) thành một tập địa chỉ IP. Hóa ra ta có sẵn một hệ thống làm đúng việc đó: DNS! Data center thường có *private DNS server*, và phần lớn cloud provider cung cấp private DNS service như [private hosted zone trên AWS](https://oreil.ly/4JotT), [private zone trên Google Cloud](https://oreil.ly/KIjAl) và [Private DNS trên Azure](https://oreil.ly/R0dBS), nên bạn có thể tạo DNS record trỏ tới địa chỉ IP của từng service, và dùng quy ước cho service discovery (ví dụ, service A biết có thể nói chuyện với service B ở domain `B.internal`).

Cách thứ hai là dùng các công cụ được tạo riêng cho service discovery, phần lớn thuộc hai nhóm sau:

- **Library**: Các công cụ như Consul (nếu dùng trực tiếp Consul client) và Eureka ([danh sách đầy đủ](https://oreil.ly/3rhP6)) có hai thành phần chính: service registry và service discovery library. *Service registry* là data store lưu dữ liệu endpoint của các service, thực hiện health check để phát hiện endpoint nào đang up hay down, và quan trọng nhất, cho phép bạn *subscribe* cập nhật để được thông báo ngay mỗi khi endpoint thay đổi. Sau đó bạn đưa một *service discovery library* vào code ứng dụng để (a) thêm endpoint của service mình vào registry khi service boot, và (b) subscribe registry để lấy dữ liệu endpoint của mọi service khác, cache trong bộ nhớ. Để gọi một service, bạn tra dữ liệu endpoint trong bộ nhớ và gửi request thẳng tới một trong các endpoint đó.
- **Local proxy**: Các công cụ như Consul (nếu dùng Consul DNS hoặc Consul Template), gRPC với etcd, và Envoy, cũng như cơ chế service discovery tích hợp trong các công cụ orchestration như Kubernetes ([danh sách đầy đủ](https://oreil.ly/y-LvQ)), cũng có hai thành phần chính: service registry và local proxy. Bạn chạy *local proxy* trên cùng server với ứng dụng, bằng cách deploy nó làm *sidecar container* (container luôn được deploy song hành với container ứng dụng) hoặc chạy nó làm *daemon* (tiến trình nền trên mỗi server trong cluster). Local proxy làm y hệt service discovery library: thêm endpoint của service bạn vào registry khi service boot, và subscribe, cache dữ liệu endpoint từ registry. Khác biệt là local proxy không yêu cầu bạn thay đổi code ứng dụng. Thay vào đó, proxy ghi đè cài đặt network trong mỗi container hoặc server để gửi mọi traffic qua proxy, hoặc dùng proxy làm DNS server cục bộ, rồi proxy dùng dữ liệu endpoint đã cache để định tuyến request của ứng dụng tới đúng endpoint một cách trong suốt.

Giờ bạn đã thấy các lựa chọn công cụ service discovery, vậy chọn cái nào?

#### So sánh các công cụ service discovery

Dưới đây là một số trade-off chính cần cân nhắc khi chọn công cụ service discovery:

- **Lỗi thủ công**: Bất kỳ giải pháp nào có hardcode dữ liệu đều dễ sai. Mọi nơi tôi từng làm mà hardcode địa chỉ IP, dù của server hay load balancer, đều thường xuyên gặp bug và sự cố do lỗi trong file cấu hình.
- **Tốc độ cập nhật**: Một trong những ưu điểm lớn nhất của công cụ service discovery chuyên dụng là bạn subscribe được cập nhật từ service registry, nên nhận dữ liệu endpoint mới nhất rất nhanh (thường dưới một giây). Ngược lại, IP hardcode chỉ cập nhật khi bạn sửa tay, rất chậm (hàng giờ hoặc hàng ngày giữa các lần cập nhật). DNS nằm đâu đó ở giữa, tùy cài đặt caching: TTL thấp nghĩa là nhận cập nhật nhanh hơn, nhưng phải trả giá bằng latency cao hơn.
- **Khả năng scale**: Nếu hardcode IP trong file cấu hình, bạn gần như luôn gặp nút thắt khi scale lên nhiều hơn một vài service. Load balancer cũng có thể khó scale, vì một request từ bên ngoài có thể dẫn tới hàng chục lời gọi service nội bộ đi qua load balancer, khiến nó thành nút thắt khi traffic lớn.
- **Tính trong suốt**: Một số giải pháp service discovery yêu cầu bạn đưa logic service discovery vào code ứng dụng, chẳng hạn phải dùng service discovery library. Các giải pháp khác thì trong suốt, không yêu cầu cập nhật code ứng dụng, chẳng hạn dùng local proxy. Công bằng mà nói, service discovery không bao giờ hoàn toàn trong suốt được, vì code ứng dụng vẫn phải dùng *một* cơ chế nào đó để gọi service, nhưng ý của giải pháp trong suốt là ứng dụng *không* cần biết về công cụ service discovery cụ thể của bạn, mà có thể dựa vào các cách tổng quát, portable, như dùng domain name.
- **Latency**: *Công cụ service discovery phía server*, như load balancer, yêu cầu mọi lời gọi service đi qua thêm network hop, làm latency tăng đáng kể (xem Bảng 6-1). DNS cũng thêm một network hop để truy vấn DNS server. Nếu cache response DNS, bạn tránh được hop đó cho phần lớn request, nhưng phải trả giá bằng tốc độ cập nhật. Với *công cụ service discovery phía client*, như service discovery library, bạn có toàn bộ dữ liệu endpoint được cache cục bộ, nên gửi request thẳng tới endpoint mà không thêm network hop nào. Local proxy là giải pháp ở giữa: có thêm một hop tới proxy, nhưng vì nó chạy cục bộ, latency thêm vào là rất nhỏ so với việc nói chuyện với server khác.
- **Hiệu năng**: Cách dùng local proxy yêu cầu bạn chạy thêm code cùng mỗi container hoặc mỗi server, làm tăng overhead CPU và memory.
- **Hạ tầng**: Một số công cụ service discovery yêu cầu bạn quản lý thêm hạ tầng, như load balancer hay service registry. Việc này có thể thêm nhiều overhead vận hành, nhất là service registry, vì chúng dựa trên các distributed data store (ví dụ Consul, etcd, ZooKeeper) có thể khó quản lý.

Bảng 7-4 tóm tắt phần so sánh các công cụ service discovery.

**Bảng 7-4. So sánh các công cụ service discovery**

|  | **File cấu hình** | **Load balancer** | **DNS** | **Registry + library** | **Local proxy** |
|---|---|---|---|---|---|
| Lỗi thủ công | **Kém** | **Trung bình** | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** |
| Tốc độ cập nhật | **Kém** | **Tốt** | **Trung bình** | **Xuất sắc** | **Xuất sắc** |
| Khả năng scale | **Kém** | **Trung bình** | **Tốt** | **Xuất sắc** | **Xuất sắc** |
| Tính trong suốt | **Trung bình** | **Trung bình** | **Xuất sắc** | **Kém** | **Xuất sắc** |
| Latency | **Xuất sắc** | **Kém** | **Trung bình** | **Xuất sắc** | **Tốt** |
| Hiệu năng | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Xuất sắc** | **Kém** |
| Hạ tầng | **Xuất sắc** | **Kém** | **Tốt** | **Kém** | **Kém** |

Giờ bạn đã thấy mọi lựa chọn để giải bài toán service discovery, hãy chuyển sang thách thức tiếp theo, service communication protocol.

### Service Communication Protocol

Như bạn đã thấy ở Chương 6, một phần lớn của việc tách code thành service là định nghĩa API cho service và duy trì nó về lâu dài. Một trong những quyết định then chốt bạn phải đưa ra là *protocol* dùng cho API đó, gồm hai lựa chọn chính:

- **Message encoding**: Bạn sẽ serialize dữ liệu thế nào?
- **Network encoding**: Bạn sẽ gửi dữ liệu đó qua network thế nào?

Tiếp theo, ta sẽ điểm qua một số protocol phổ biến nhất hiện nay rồi xem các yếu tố chính cần cân nhắc khi chọn protocol.

#### Các protocol phổ biến

Dưới đây là một số protocol phổ biến nhất hiện nay:

- **REST API: HTTP + JSON**: *REST* là viết tắt của *Representational State Transfer*, là chuẩn de facto để xây web API. Đi vào toàn bộ chi tiết của REST API nằm ngoài phạm vi sách, nhưng hai thành phần chính là network encoding là HTTP và message encoding cung cấp một “uniform interface”. Phần uniform interface của REST luôn hơi mơ hồ: [rất có thể nó ám chỉ thứ gì đó như HTML](https://oreil.ly/aj0E2), nhưng khi xây API, ngày nay phần lớn team dùng JSON.
- **Serialization library**: Nhiều serialization library hỗ trợ định nghĩa schema và compile ra stub cho nhiều ngôn ngữ lập trình. Chúng gồm Protocol Buffers, Cap’n Proto và FlatBuffers ([danh sách đầy đủ](https://oreil.ly/zwMmN)). Đôi khi chúng được gửi qua HTTP, nhưng một trong các lý do dùng serialization library thay cho JSON làm message encoding là serialization library thường cho hiệu năng tốt hơn, nên người ta cũng thường chọn network encoding cho hiệu năng tốt hơn, như HTTP/2 hoặc TCP.
- **RPC library**: Cao hơn serialization library một bậc là các library thiết kế cho *remote procedure call* (RPC), tức cách để một procedure trên máy này thực thi một procedure trên máy khác (ví dụ một service gửi request tới service khác), thường bằng code trông y hệt code gọi một procedure cục bộ. Một số công cụ phổ biến trong mảng này gồm gRPC và Connect ([danh sách đầy đủ](https://oreil.ly/Fwx5V)). Phần lớn các công cụ này định nghĩa cả message encoding, thường dùng serialization library như Protocol Buffers, và network encoding, thường là thứ hiệu năng cao như HTTP/2. Chúng có thể sinh client stub và server stub để giúp bạn hiện thực service.

Vậy nên dùng protocol nào? Hãy điểm qua các yếu tố chính cần cân nhắc khi quyết định.

#### Các yếu tố chính cần cân nhắc

Khi chọn service communication protocol, dưới đây là một số yếu tố chính nên tính đến:

- **Hỗ trợ ngôn ngữ lập trình**: Công ty bạn đang dùng những ngôn ngữ lập trình nào? Bao nhiêu trong số đó hỗ trợ tốt message encoding bạn đang cân nhắc? JSON được hỗ trợ ở gần như mọi ngôn ngữ; các serialization protocol khác thì lúc được lúc không, dù các cái trưởng thành hơn thường được hỗ trợ ở hầu hết ngôn ngữ phổ biến.
- **Hỗ trợ client**: API của bạn cần hỗ trợ những client nào? Trình duyệt web có nói chuyện trực tiếp với service không? Ứng dụng mobile? IoT? Các client đó hỗ trợ protocol nào, cả message lẫn network encoding? HTTP + JSON được hỗ trợ ở gần như mọi client, và là native với trình duyệt web; các serialization protocol khác thì lúc được lúc không, nhất là với trình duyệt.
- **Schema và sinh code**: Message encoding có hỗ trợ định nghĩa schema không? Có tự sinh được client stub bằng nhiều ngôn ngữ cho schema đó không? Có tự sinh được tài liệu không? Đây là mảng serialization library và RPC library thường vượt trội còn HTTP + JSON yếu hơn; dù vậy, các công cụ như OpenAPI có thể giúp lấp khoảng trống đó cho HTTP + JSON.
- **Dễ debug**: Test một API xây bằng công cụ này hay debug vấn đề khó đến đâu? Với HTTP + JSON, thường dễ, vì bạn dùng được bất kỳ HTTP client nào (ví dụ `curl`). Serialization và RPC library thường cần công cụ chuyên biệt để test.
- **Hiệu năng**: Message encoding và network encoding hiệu quả đến đâu về bandwidth, memory và CPU? Đây là mảng serialization và RPC library thường vượt xa HTTP + JSON.
- **Ecosystem**: Ecosystem quanh message encoding lớn đến đâu? Tài liệu thế nào? Tần suất cập nhật và phát hành mới ra sao? Có bao nhiêu công cụ, plugin và dự án liên quan? Tuyển developer biết dùng message encoding này khó đến đâu? Tìm câu trả lời trên Stack Overflow khó đến đâu? HTTP + JSON có ecosystem lớn nhất, vượt xa; Protocol Buffers và gRPC (bên dưới dùng Protocol Buffers) có thể nói là đứng thứ hai nhưng cách khá xa.

Theo nguyên tắc chung, tôi mặc định dùng HTTP + JSON cho phần lớn API và chỉ cân nhắc lựa chọn khác trong trường hợp đặc biệt; ví dụ, ở quy mô lớn, khi bạn có hàng trăm service và hàng chục nghìn query mỗi giây, hiệu năng tốt hơn và sự chuẩn hóa của gRPC có thể đáng giá.

Giờ bạn đã biết cách định nghĩa API cho service, hãy bàn về cách quản lý service ở quy mô lớn bằng service mesh.

### Service Mesh

*Service mesh* là một lớp networking được thiết kế để giúp quản lý giao tiếp giữa các ứng dụng trong kiến trúc microservice, bằng cách cung cấp một giải pháp thống nhất cho các vấn đề sau:

- **Security**: Ở Chương 6, bạn đã deploy các microservice trên Kubernetes nói chuyện được với nhau qua HTTP request. Thực ra, không chỉ các microservice này nói chuyện được với nhau, mà *bất kỳ ai* cũng nói chuyện được với chúng, vì các service này mù quáng trả lời mọi HTTP request đến. Đặt các microservice này trong private network tạo một lớp bảo vệ (mô hình castle-and-moat), nhưng khi công ty scale, rất có thể bạn sẽ muốn tăng cường bảo mật quanh service (ZTA) bằng cách bắt buộc mã hóa, authentication và authorization.
- **Observability**: Như đã thấy ở Chương 6, kiến trúc microservice đưa vào nhiều kiểu lỗi mới và nhiều thành phần phải phối hợp, khiến debug khó hơn so với monolith. Trong kiến trúc service lớn, hiểu một request đơn lẻ được xử lý ra sao có thể là thách thức, vì một request đó có thể dẫn tới hàng chục lời gọi API tới hàng chục service. Đây là lúc các công cụ observability như distributed tracing, metric và logging trở nên thiết yếu. Bạn sẽ học thêm ở Chương 10.
- **Resiliency**: Nếu bạn chạy nhiều service, bạn đang ở quy mô mà bug, vấn đề hiệu năng và các lỗi khác xảy ra nhiều lần mỗi ngày. Nếu phải xử lý thủ công từng vấn đề, bạn sẽ không bao giờ được ngủ. Để có kiến trúc microservice dễ bảo trì và có khả năng chịu lỗi, bạn có thể dùng các công cụ và kỹ thuật như retry, timeout, circuit breaker và rate limiting để tự động phục hồi hoặc tránh lỗi.
- **Traffic management**: Như đã thấy ở Chương 6, tách monolith thành service nghĩa là giờ bạn đang quản lý một distributed system. Với distributed system, bạn thường cần kiểm soát rất chi tiết network traffic, gồm load balancing giữa các service, canary deployment (như đã thấy ở Chương 5) và *traffic mirroring* (gửi bản sao traffic tới một endpoint phụ để phân tích hoặc test).

Gần như tất cả đều là vấn đề của quy mô. Nếu chỉ có hai ba service, một team nhỏ và tải không nhiều, các vấn đề này khó ảnh hưởng tới bạn, và service mesh có thể là overhead không cần thiết. Nếu bạn có hàng trăm service thuộc hàng chục team và tải cao, đây là những vấn đề bạn phải đối phó hằng ngày. Nếu cố giải từng vấn đề một, bạn sẽ thấy đó là khối lượng công việc khổng lồ, và giải pháp cho vấn đề này ảnh hưởng tới vấn đề kia (ví dụ cách bạn quản lý mã hóa ảnh hưởng tới khả năng tracing và traffic mirroring). Hơn nữa, các giải pháp đơn giản bạn dễ thử trước có thể buộc bạn sửa code từng ứng dụng, và như đã học ở Chương 6, triển khai thay đổi toàn cục trên nhiều service có thể mất rất lâu.

Đây là lúc service mesh có ích. Nó cho bạn một giải pháp tích hợp, trọn gói cho các vấn đề này, và quan trọng không kém, nó giải quyết được phần lớn chúng một cách trong suốt, không yêu cầu bạn đổi code ứng dụng.

> **Điểm cốt lõi 7**
>
> Service mesh có thể cải thiện security, observability, resiliency và traffic management trong kiến trúc microservice mà không phải cập nhật code ứng dụng của từng service.

Khi mọi thứ chạy tốt, service mesh có thể cho cảm giác như một phép màu để nâng cấp bảo mật và khả năng debug của kiến trúc microservice. Tuy nhiên, khi mọi thứ trục trặc, chính service mesh cũng khó debug, vì nó đưa vào nhiều thành phần mới phải phối hợp (mã hóa, authentication, authorization, routing, firewall). Hơn nữa, việc hiểu, cài đặt, cấu hình và quản lý service mesh có thể tốn nhiều công sức. Nếu bạn ở quy mô cần giải pháp cho các vấn đề liệt kê ở trên, service mesh đáng giá; nếu bạn là startup bé tí, nó chỉ làm bạn chậm lại.

Công cụ service mesh có thể chia thành ba nhóm. Nhóm thứ nhất là các công cụ service mesh thiết kế để dùng với Kubernetes, gồm Linkerd (dự án đặt ra thuật ngữ “service mesh”), Istio và Cilium. Nhóm thứ hai là managed service mesh của cloud provider, như AWS App Mesh và Google Cloud Service Mesh. Nhóm thứ ba là các công cụ service mesh dùng được với bất kỳ cách orchestration nào (ví dụ Kubernetes, EC2 và server on-prem), như Consul service mesh và Kuma ([danh sách đầy đủ](https://oreil.ly/ygknH)).

Cách tốt nhất để cảm nhận service mesh làm gì là thử một cái, nên hãy đi qua ví dụ dùng Istio với Kubernetes.

### Ví dụ: Istio Service Mesh với các Microservice Kubernetes

Istio là một service mesh phổ biến cho Kubernetes, ban đầu do Google, IBM và Lyft tạo ra, phát hành open source năm 2017. Hãy xem Istio giúp bạn quản lý hai microservice đã deploy trên Kubernetes ở Chương 6 ra sao. Một microservice là ứng dụng backend cung cấp REST API JSON-over-HTTP đơn giản. Cái còn lại là ứng dụng frontend gọi service tới backend, dùng cơ chế service discovery tích hợp trong Kubernetes, rồi hiển thị dữ liệu nhận được bằng HTML. Trước tiên, sao chép hai ứng dụng mẫu đó vào thư mục bạn đang dùng cho ví dụ của chương này:

```bash
$ cd fundamentals-of-devops
$ cp -r ch6/sample-app-frontend ch7/
$ cp -r ch6/sample-app-backend ch7/
```

Thứ hai, bạn cần một Kubernetes cluster. Cluster dễ dùng nhất để học và thử là cái đi kèm Docker Desktop, nên giống như ở Chương 3, khởi động cluster đó và bảo đảm bạn đã xác thực với nó:

```bash
$ kubectl config use-context docker-desktop
```

Thứ ba, [tải và cài bản phát hành Istio mới nhất](https://oreil.ly/vxXvL) (tối thiểu 1.22). Bản phát hành nằm trong thư mục tên *istio-<VERSION>*, trong đó *<VERSION>* là phiên bản Istio bạn đã cài. Thư mục này có thư mục con *samples* chứa một số code mẫu hữu ích (bạn sẽ dùng ngay), và `istioctl`, công cụ CLI có các hàm tiện ích để làm việc với Istio (bạn nên thêm vào `PATH`). Dùng `istioctl` để cài Istio vào Kubernetes cluster như sau:

```bash
$ istioctl install --set profile=minimal -y
```

Lệnh này dùng profile tối giản để cài Istio, đủ tốt cho việc học và thử (xem [hướng dẫn cài đặt](https://oreil.ly/s2Gsu) để biết các profile dùng cho production). Cách Istio hoạt động là inject sidecar của riêng nó vào mọi Pod bạn deploy lên Kubernetes. Sidecar đó cung cấp mọi tính năng security, observability, resiliency và traffic management mà bạn không phải đổi code ứng dụng. Để cấu hình Istio inject sidecar vào mọi Pod bạn deploy vào namespace default, chạy lệnh sau:

```bash
$ kubectl label namespace default istio-injection=enabled
```

Istio hỗ trợ một số [integration](https://oreil.ly/5qZ4I) với công cụ observability. Trong ví dụ này, ta dùng các add-on mẫu đi kèm bản phát hành Istio, gồm một dashboard cho Istio tên [Kiali](https://oreil.ly/iqyHk), một database cho dữ liệu monitoring tên [Prometheus](https://prometheus.io/), một UI trực quan hóa dữ liệu monitoring tên [Grafana](https://grafana.com/) và một công cụ distributed tracing tên [Jaeger](https://jaegertracing.io/):

```bash
$ cd istio-<VERSION>
$ kubectl apply -f samples/addons
$ kubectl rollout status deployment/kiali -n istio-system
```

Lúc này, bạn có thể kiểm tra mọi thứ đã cài đúng bằng lệnh `verify-install`:

```bash
$ istioctl verify-install
```

Nếu mọi thứ ổn, deploy ứng dụng frontend và backend như trước:

```bash
$ cd ../sample-app-backend
$ kubectl apply -f sample-app-deployment.yml
$ kubectl apply -f sample-app-service.yml
$ cd ../sample-app-frontend
$ kubectl apply -f sample-app-deployment.yml
$ kubectl apply -f sample-app-service.yml
```

Vài giây sau, bạn có thể gửi request tới frontend như sau:

```bash
$ curl localhost
<p>Hello from <b>backend microservice</b>!</p>
```

Lúc này, mọi thứ phải chạy y như trước. Vậy Istio có làm gì không? Một cách để biết là mở dashboard Kiali bạn đã cài:

```bash
$ istioctl dashboard kiali
```

Lệnh này mở dashboard trong trình duyệt. Bấm Traffic Graph trong menu bên trái, bạn sẽ thấy thứ giống Hình 7-14.

![Hình 7-14. Traffic graph trong dashboard Kiali của Istio](images/07-how-to-set-up-networking/fig-14.png)

*Hình 7-14. Traffic graph trong dashboard Kiali của Istio*

Nếu traffic graph không hiện gì, chạy `curl localhost` thêm vài lần, rồi bấm nút refresh ở góc trên bên phải dashboard. Bạn sẽ thấy đường đi của request qua các microservice, gồm cả qua Service và Pod. Ngay lập tức, bạn thấy một trong những lợi ích then chốt của service mesh: observability. Bạn không chỉ có phần trực quan hóa service mesh này, mà còn có log tổng hợp (bấm Workloads ở menu trái, chọn sample-app-backend, rồi bấm tab Logs), metric (chạy `istioctl dashboard grafana`) và distributed trace (chạy `istioctl dashboard jaeger`). Khi thử Kiali xong, nhấn Ctrl-C để thoát.

Một lợi ích then chốt khác của service mesh là security, gồm hỗ trợ tự động mã hóa, xác thực và phân quyền mọi request trong service mesh. Mặc định, để có thể cài Istio mà không làm hỏng mọi thứ, ban đầu Istio cho phép các request không mã hóa, không xác thực, không phân quyền đi qua. Tuy nhiên, bạn có thể đổi bằng cách cấu hình policy trong Istio. Tạo một thư mục mới tên *istio*, trong đó tạo file *istio-auth.yml* với nội dung như Ví dụ 7-11.

**Ví dụ 7-11. Các policy authentication và authorization của Istio (**[***ch7/istio/istio-auth.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/istio/istio-auth.yml)**)**

```yaml
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication  ❶
metadata:
  name: require-mtls
  namespace: default
spec:
  mtls:
    mode: STRICT

---  ❷
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy  ❸
metadata:
  name: allow-nothing
  namespace: default
spec:
  {}
```

Code này làm các việc sau:

❶ Tạo một *authentication policy* yêu cầu mọi lời gọi service dùng *mutual TLS* (mTLS), cách bắt buộc mọi kết nối phải được mã hóa và xác thực (bạn sẽ học thêm về TLS ở Chương 8). Một lợi ích của Istio là nó lo mTLS cho bạn, hoàn toàn trong suốt.

❷ Chú ý `---`: đây là dấu phân cách cho phép đặt nhiều cấu hình Kubernetes trong một file YAML.

❸ Tạo một *authorization policy* mặc định chặn mọi lời gọi service, để service của bạn không trả lời bất kỳ ai tình cờ có quyền truy cập network. Sau đó bạn thêm các authorization policy khác để chỉ cho phép những giao tiếp service bạn biết là hợp lệ.

Deploy các policy này như sau:

```bash
$ cd ../istio
$ kubectl apply -f istio-auth.yml
```

Giờ hãy xem chuyện gì xảy ra nếu bạn thử truy cập ứng dụng frontend lần nữa:

```bash
$ curl localhost
curl: (52) Empty reply from server
```

Vì request của bạn tới frontend không dùng mTLS, Istio từ chối kết nối ngay lập tức. Bắt buộc mTLS hợp lý với backend, vì chúng chỉ nên truy cập được từ các service khác. Tuy nhiên, frontend của bạn nên truy cập được bởi người dùng ngoài công ty, nên bạn có thể tắt yêu cầu mTLS cho frontend như Ví dụ 7-12.

**Ví dụ 7-12. Authentication policy để tắt yêu cầu mTLS cho frontend (**[***ch7/sample-app-frontend/kubernetes-config.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/sample-app-frontend/kubernetes-config.yml)**)**

```yaml
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: allow-without-mtls
  namespace: default
spec:
  selector:
    matchLabels:
      app: sample-app-frontend-pods  ❶
  mtls:
    mode: DISABLE  ❷
```

Đây là một authentication policy hoạt động như sau:

❶ Nhắm vào các Pod frontend.

❷ Tắt yêu cầu mTLS cho các Pod frontend.

Bạn có thể đặt YAML ở Ví dụ 7-12 vào một file YAML mới, nhưng xử lý quá nhiều file YAML cho frontend thì tẻ nhạt và dễ sai. Thay vào đó, hãy dùng dấu phân cách `---` để gộp *sample-app-deployment.yml*, *sample-app-service.yml* của frontend và YAML bạn vừa thấy ở Ví dụ 7-12 thành một file duy nhất tên *kubernetes-config.yml*, với cấu trúc như Ví dụ 7-13.

**Ví dụ 7-13. Gộp nhiều cấu hình Kubernetes vào một file YAML (**[***ch7/sample-app-frontend/kubernetes-config.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/sample-app-frontend/kubernetes-config.yml)**)**

```yaml
apiVersion: apps/v1
kind: Deployment
# ... (other params omitted) ...

---
apiVersion: v1
kind: Service
# ... (other params omitted) ...

---
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
# ... (other params omitted) ...
```

Khi toàn bộ YAML nằm trong một file *kubernetes-config.yml*, bạn có thể xóa các file *sample-app-deployment.yml* và *sample-app-service.yml*, rồi deploy thay đổi cho ứng dụng frontend chỉ bằng một lệnh `kubectl apply`:

```bash
$ cd ../sample-app-frontend
$ kubectl apply -f kubernetes-config.yml
```

Thử truy cập frontend lần nữa, thêm flag `--write-out` để `curl` in HTTP response code sau response body:

```bash
$ curl --write-out '\n%{http_code}\n' localhost
RBAC: access denied
403
```

Bạn lại gặp lỗi, nhưng lần này là lỗi khác. Đó là vì có hai policy đang tác động: authentication policy và authorization policy. Bạn đã thêm authentication policy cho phép truy cập frontend không cần mTLS, nên Istio không còn chặn hẳn request, nhưng bạn vẫn nhận response code 403 (Forbidden) vì authorization policy `allow-nothing` vẫn chặn mọi request. Để sửa, bạn cần thêm authorization policy cho backend và frontend.

Điều này đòi hỏi Istio có cách nhận diện frontend và backend. Istio dùng *service account* của Kubernetes làm identity, tự động cấp TLS certificate cho mỗi ứng dụng dựa trên service account của nó, và dùng mTLS để xác thực hai chiều (tức backend sẽ kiểm chứng request đến từ frontend, còn frontend kiểm chứng rằng nó thật sự đang nói chuyện với backend). Istio lo mọi chi tiết TLS cho bạn, nên việc duy nhất bạn cần làm là gắn frontend và backend với service account riêng và thêm authorization policy cho mỗi cái.

Bắt đầu với frontend, cập nhật *kubernetes-config.yml* của nó như Ví dụ 7-14.

**Ví dụ 7-14. Cấu hình frontend với service account và authorization policy (**[***ch7/sample-app-frontend/kubernetes-config.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/sample-app-frontend/kubernetes-config.yml)**)**

```yaml
apiVersion: apps/v1
kind: Deployment
spec:
  replicas: 2
  template:
    metadata:
      labels:
        app: sample-app-frontend-pods
    spec:
      serviceAccountName: sample-app-frontend-service-account  ❶
      containers:
        - name: sample-app-frontend
# ... (other params omitted) ...

---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: sample-app-frontend-service-account  ❷

---
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy  ❸
metadata:
  name: sample-app-frontend-allow-http
spec:
  selector:
    matchLabels:
      app: sample-app-frontend-pods  ❹
  action: ALLOW  ❺
  rules:  ❻
  - to:
    - operation:
        methods: ["GET"]
```

Dưới đây là các cập nhật cho frontend:

❶ Cấu hình Deployment của frontend dùng Service account tạo ở ❷ .

❷ Tạo một Service account cho frontend.

❸ Thêm authorization policy cho frontend.

❹ Authorization policy nhắm vào các Pod của frontend.

❺ Authorization policy sẽ cho phép các request khớp với quy tắc ở ❻ .

❻ Định nghĩa các quy tắc cho authorization policy, trong đó mỗi quy tắc có thể tùy chọn chứa `from` (nguồn) và `to` (đích) để so khớp. Code trên cho phép frontend nhận HTTP GET request từ mọi nguồn.

Chạy `apply` để deploy các thay đổi này cho frontend:

```bash
$ kubectl apply -f kubernetes-config.yml
```

Tiếp theo, chuyển sang backend, gộp định nghĩa Deployment và Service của nó vào một file *kubernetes-config.yml*, phân cách bằng `---`, giống như đã làm với frontend (rồi xóa *sample-app-deployment.yml* và *sample-app-service.yml*). Xong thì cập nhật *kubernetes-config.yml* của backend như Ví dụ 7-15.

**Ví dụ 7-15. Cấu hình backend với service account và authorization policy (**[***ch7/sample-app-backend/kubernetes-config.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch7/sample-app-backend/kubernetes-config.yml)**)**

```yaml
apiVersion: apps/v1
kind: Deployment
spec:
  replicas: 3
  template:
    metadata:
      labels:
        app: sample-app-backend-pods
    spec:
      serviceAccountName: sample-app-backend-service-account  ❶
      containers:
        - name: sample-app-backend
# ... (other params omitted) ...

---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: sample-app-backend-service-account  ❷
---
apiVersion: security.istio.io/v1  ❸
kind: AuthorizationPolicy
metadata:
  name: sample-app-backend-allow-frontend
spec:
  selector:
    matchLabels:
      app: sample-app-backend-pods  ❹
  action: ALLOW
  rules:  ❺
  - from:
    - source:
        principals:
          - "cluster.local/ns/default/sa/sample-app-frontend-service-account"
    to:
    - operation:
        methods: ["GET"]
```

Dưới đây là các cập nhật cho backend:

❶ Cấu hình Deployment của backend dùng Service account tạo ở ❷ .

❷ Tạo một Service account cho backend.

❸ Thêm authorization policy cho backend.

❹ Áp authorization policy cho các Pod của backend.

❺ Định nghĩa các quy tắc cho phép request `HTTP GET` tới backend từ Service account của frontend.

Chạy `apply` để deploy các thay đổi này cho backend:

```bash
$ cd ../sample-app-backend
$ kubectl apply -f kubernetes-config.yml
```

Và giờ test frontend thêm một lần:

```bash
$ curl --write-out '\n%{http_code}\n' localhost
<p>Hello from <b>backend microservice</b>!</p>
200
```

Chúc mừng, bạn nhận được response code 200 (OK) và response body HTML đúng như mong đợi, nghĩa là giờ bạn đã có các microservice chạy trên Kubernetes, dùng service discovery và giao tiếp an toàn qua service mesh! Với các authentication policy và authorization policy đã thiết lập, bạn đã cải thiện đáng kể security posture. Mọi giao tiếp giữa các service (như request mà frontend gửi thành công tới backend) giờ đều được mã hóa, xác thực và phân quyền — tất cả mà bạn không phải sửa mã nguồn Node.js của ứng dụng nào. Hơn nữa, bạn cũng có mọi lợi ích khác của service mesh: observability, resiliency và traffic management.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để đi sâu hơn:
>
> - Thử một số chức năng [traffic management](https://oreil.ly/zmh2k) của Istio, như request timeout, circuit breaking và traffic shifting.
> - Cân nhắc xem [ambient mode](https://oreil.ly/s9UBe) của Istio có phù hợp với workload của bạn hơn sidecar mode mặc định không.

Khi test xong, bạn có thể chạy `delete` trên các file *kubernetes-config.yml* của frontend và backend để dọn ứng dụng. Nếu muốn gỡ Istio, trước tiên xóa các authorization policy và authentication policy toàn cục:

```bash
$ cd ../istio
$ kubectl delete -f istio-auth.yml
```

Tiếp theo, gỡ các add-on:

```bash
$ cd ../istio-<VERSION>
$ kubectl delete -f samples/addons
```

Cuối cùng, gỡ chính Istio, gồm xóa namespace của nó và bỏ hành vi gắn label mặc định:

```bash
$ istioctl uninstall -y --purge
$ kubectl delete namespace istio-system
$ kubectl label namespace default istio-injection-
```

Một lợi ích của software-defined networking là thử các cách tiếp cận networking khác nhau rất nhanh và dễ. Thay vì phải mất hàng giờ hay hàng ngày thiết lập router, switch và cáp vật lý, bạn thử được một công cụ như Istio trong vài phút, và nếu nó không hợp, chỉ mất thêm vài phút để gỡ Istio và thử thứ khác.

## Kết luận

Giờ bạn đã thấy vai trò trung tâm của networking trong kết nối và bảo mật, qua bảy điểm cốt lõi của chương:

- Bạn nhận địa chỉ public IP từ các network operator như cloud provider và ISP.
- DNS cho phép bạn truy cập web service qua những cái tên dễ nhớ, thân thiện với con người và nhất quán.
- Dùng chiến lược defense-in-depth để bảo đảm bạn không bao giờ chỉ cách thảm họa đúng một sai lầm.
- Mặc định deploy toàn bộ server vào private network, chỉ đưa ra internet công cộng một số ít server đã được khóa chặt.
- Trong mô hình castle-and-moat, bạn tạo một vành đai network vững chắc để bảo vệ mọi resource trong private network; trong zero trust architecture, bạn tạo một vành đai vững chắc quanh từng resource.
- Ngay khi có nhiều hơn một service, bạn sẽ cần một giải pháp service discovery.
- Service mesh có thể cải thiện security, observability, resiliency và traffic management trong kiến trúc microservice mà không phải cập nhật code ứng dụng của từng service.

Ghép tất cả lại, giờ bạn có thể hình dung kiến trúc network đầy đủ mình đang hướng tới, như Hình 7-15. Bên trong data center, bạn có một private network, chẳng hạn VPC. Trong network này, gần như mọi server nằm trong private subnet. Ngoại lệ duy nhất là các server được khóa rất chặt, thiết kế để nhận traffic trực tiếp từ khách hàng, như load balancer, và các bastion host được khóa rất chặt cho nhân viên, như access proxy.

![Hình 7-15. Kiến trúc network đầy đủ](images/07-how-to-set-up-networking/fig-15.png)

*Hình 7-15. Kiến trúc network đầy đủ*

Khi một khách hàng truy cập website của bạn, máy của họ tra domain name của bạn qua DNS, lấy địa chỉ public IP của các load balancer, gửi request tới một trong các IP đó, và load balancer định tuyến request tới một app server trong private subnet. App server đó xử lý request, giao tiếp với các service khác — dùng service discovery để tìm các service, và service mesh để bắt buộc authentication, authorization và mã hóa — rồi trả về response. Khi một nhân viên cần truy cập thứ gì trong network nội bộ, như wiki, họ xác thực với access proxy, proxy kiểm tra người dùng, thiết bị và access policy, và nếu nhân viên được phép, proxy chỉ cho họ truy cập đúng wiki đó.

Khi đi qua chương này, bạn nhiều lần gặp một số khái niệm security then chốt như authentication và secret. Các khái niệm này không chỉ ảnh hưởng tới networking mà tới mọi khía cạnh của software delivery, nên hãy sang Chương 8, nơi ta đi sâu hơn về security.

**Chú thích**

[1] [Statista](https://oreil.ly/vJkIo) ước tính có hơn 5 tỷ người dùng internet, nhưng ngay cả con số đó cũng chỉ là giọt nước trong biển so với tổng số thiết bị cần IP, gồm người dùng có nhiều thiết bị (máy tính, điện thoại, tablet, TV, ô tô), thiết bị networking (router, switch) và thiết bị Internet of Things (IoT).

[2] Dựa trên dữ liệu về mức độ áp dụng IPv6 từ [Google](https://oreil.ly/i9Jri) và [Cloudflare](https://oreil.ly/_oIn5).

[3] Mặc định, đây là các *dynamic IP* được chọn ngẫu nhiên từ pool IP thuộc cloud provider, nên có thể thay đổi mỗi lần bạn redeploy. Nếu muốn dùng cùng một địa chỉ IP trong thời gian dài, thường bạn có thể đặt trước một *static IP* với phí bổ sung (ví dụ AWS cung cấp [Elastic IP (EIP)](https://oreil.ly/f5ZNu), Google Cloud cung cấp [static external IP address](https://oreil.ly/Spigf), còn Azure cung cấp [static public IP address](https://oreil.ly/gXpFX)).
