# Chương 2. Cách quản lý hạ tầng bằng Infrastructure as Code

Ở Chương 1, bạn đã học cách deploy ứng dụng bằng PaaS và IaaS, nhưng việc đó đòi hỏi nhiều bước thủ công là click qua lại trên web UI. Làm vậy thì ổn khi bạn đang học và thử nghiệm, nhưng quản lý mọi thứ ở một công ty theo cách này — đôi khi gọi là *ClickOps* — nhanh chóng dẫn tới các vấn đề:

- **Deployment chậm và tẻ nhạt**: Bạn không thể deploy thường xuyên hay phản ứng nhanh với vấn đề hoặc cơ hội.
- **Deployment dễ sai và không nhất quán**: Rốt cuộc bạn gặp rất nhiều bug, sự cố và những đêm thức khuya debug. Bạn trở nên e dè và chậm đưa tính năng mới ra.
- **Chỉ một người biết cách deploy**: Người đó bị quá tải và không bao giờ có thời gian cho những cải tiến dài hạn. Nếu họ nghỉ việc hoặc bị xe buýt tông, mọi thứ sẽ đình trệ.[1]

May mắn là ngày nay có cách làm tốt hơn: bạn có thể quản lý *infrastructure as code* (IaC). Thay vì click thủ công, bạn dùng code để định nghĩa, deploy, cập nhật và hủy hạ tầng của mình. Đây là một nhận thức then chốt của DevOps: phần lớn các tác vụ bạn từng làm thủ công giờ có thể tự động hóa bằng code, như Bảng 2-1.

**Bảng 2-1. Một nhận thức then chốt của DevOps là bạn có thể quản lý gần như mọi thứ dưới dạng code**

| **Tác vụ** | **Cách quản lý bằng code** | **Ví dụ** | **Chương** |
|---|---|---|---|
| Provision server | Công cụ provisioning | Dùng OpenTofu để deploy một server | Chương này |
| Cấu hình server | Công cụ server templating | Dùng Packer để tạo image của một server | Chương này |
| Cấu hình ứng dụng | File và service cấu hình | Đọc cấu hình từ một file JSON | Chương 6 |
| Cấu hình networking | Software-defined networking | Dùng Istio làm service mesh | Chương 7 |
| Build ứng dụng | Build system | Build ứng dụng bằng npm | Chương 4 |
| Test ứng dụng | Automated test | Viết automated test bằng Jest | Chương 4 |
| Deploy ứng dụng | Automated deployment | Thực hiện rolling deployment bằng Kubernetes | Chương 3 |
| Scale ứng dụng | Auto scaling | Thiết lập chính sách auto-scaling trên AWS | Chương 3 |
| Phục hồi sau sự cố | Auto healing | Thiết lập liveness probe trong Kubernetes | Chương 3 |
| Quản lý database | Schema migration | Dùng Knex.js để cập nhật database schema | Chương 9 |
| Kiểm tra compliance | Policy as code | Kiểm tra compliance qua Open Policy Agent | Chương 4 |

Nếu tìm quanh, bạn sẽ nhanh chóng thấy nhiều công cụ cho phép quản lý hạ tầng bằng code, gồm Chef, Puppet, Ansible, Pulumi, Terraform, OpenTofu, AWS, CloudFormation, Docker và Packer. Nên dùng cái nào? Nhiều bài so sánh bạn gặp trên mạng chẳng làm gì hơn ngoài liệt kê tính chất chung của từng công cụ, khiến người ta tưởng rằng dùng cái nào cũng thành công như nhau. Về lý thuyết thì đúng, nhưng trên thực tế thì không. Các công cụ này khác nhau đáng kể, và khả năng thành công của bạn tăng rõ rệt nếu biết chọn đúng công cụ cho công việc.

Chương này giúp bạn định hướng trong không gian IaC bằng cách giới thiệu bốn nhóm công cụ IaC phổ biến nhất:

- Ad hoc script (ví dụ dùng Bash script để deploy server)
- Công cụ configuration management (ví dụ dùng Ansible để deploy server)
- Công cụ server templating (ví dụ dùng Packer để build image của server)
- Công cụ provisioning (ví dụ dùng OpenTofu để deploy server)

Bạn sẽ làm các ví dụ deploy cùng một hạ tầng bằng từng cách tiếp cận, qua đó thấy các nhóm IaC khác nhau thể hiện ra sao trên nhiều khía cạnh (ví dụ độ dài dòng, tính nhất quán và quy mô), để chọn đúng công cụ cho công việc.

Lưu ý rằng chương này tập trung vào công cụ quản lý *hạ tầng*, còn chương tiếp theo tập trung vào công cụ quản lý *ứng dụng*. Hai lĩnh vực này chồng lấn nhiều, vì bạn deploy hạ tầng để chạy ứng dụng, và thậm chí có thể deploy các ứng dụng đó bằng công cụ IaC (bạn sẽ thấy ví dụ đúng như vậy trong chương này). Tuy nhiên, như bạn sẽ thấy, có những khác biệt then chốt giữa lĩnh vực hạ tầng và lĩnh vực ứng dụng. Ở lĩnh vực hạ tầng, bạn dùng công cụ IaC như OpenTofu để cấu hình server, load balancer và network. Ở lĩnh vực ứng dụng, bạn dùng các *công cụ orchestration* như Kubernetes để lo scheduling, auto scaling, auto healing và giao tiếp giữa các service.

Trước khi đi sâu vào chi tiết các công cụ IaC, đáng để hỏi: sao phải bận tâm? Học và áp dụng công cụ mới tốn công sức, vậy IaC mang lại lợi ích gì để đáng với cái giá đó? Đó là trọng tâm của mục tiếp theo.

## Lợi ích của IaC

Khi hạ tầng được định nghĩa bằng code, bạn có thể dùng nhiều thực hành software engineering để cải thiện đáng kể quy trình software delivery, gồm:

- **Tốc độ và an toàn**: Thay vì để một người deploy thủ công, vừa chậm vừa dễ sai, định nghĩa hạ tầng bằng code cho phép máy tính thực hiện các bước deployment, nhanh và đáng tin cậy hơn hẳn.
- **Tài liệu hóa**: Nếu hạ tầng được định nghĩa bằng code, trạng thái hạ tầng nằm trong các file mã nguồn mà ai cũng đọc được, thay vì bị khóa trong đầu một người. IaC đóng vai trò như một dạng tài liệu, giúp mọi người trong tổ chức hiểu mọi thứ vận hành ra sao.
- **Version control**: Lưu các file mã nguồn IaC trong version control (bạn sẽ làm ở Chương 4) giúp cộng tác trên hạ tầng dễ hơn, debug sự cố (ví dụ xem lịch sử phiên bản để biết đã đổi gì) và khắc phục sự cố (ví dụ revert về phiên bản trước) dễ hơn.
- **Validation**: Nếu trạng thái hạ tầng được định nghĩa bằng code, thì với từng thay đổi, bạn có thể code review, chạy một bộ automated test và cho code đi qua các công cụ static analysis — đều là những thực hành đã được biết là giảm đáng kể khả năng có lỗi (bạn sẽ thấy ví dụ cho tất cả ở Chương 4).
- **Self-service**: Nếu hạ tầng được định nghĩa bằng code, developer có thể tự khởi động deployment của mình thay vì phải nhờ người khác làm.
- **Tái sử dụng**: Bạn có thể đóng gói hạ tầng thành các module tái sử dụng, để thay vì làm mọi deployment cho mọi sản phẩm ở mọi environment từ đầu, bạn xây trên những mảnh ghép đã biết, có tài liệu và được tôi luyện qua thực chiến.
- **Hạnh phúc**: Một lý do quan trọng khác, thường bị bỏ qua, để dùng IaC là hạnh phúc. Deployment thủ công lặp đi lặp lại và tẻ nhạt. Phần lớn mọi người chán ghét kiểu công việc này, vì nó không có sáng tạo, không thử thách, không được ghi nhận. Bạn có thể deploy code hoàn hảo suốt nhiều tháng mà chẳng ai để ý — cho đến cái ngày bạn làm hỏng. IaC mang lại một lựa chọn tốt hơn, cho phép máy tính làm việc chúng giỏi nhất (tự động hóa) và developer làm việc họ giỏi nhất (sáng tạo).

Giờ bạn đã hình dung vì sao IaC giá trị đến vậy, ở các mục sau, bạn sẽ khám phá các nhóm công cụ IaC phổ biến nhất, bắt đầu với ad hoc script.

## Ad hoc script

Cách đầu tiên bạn có thể nghĩ tới để quản lý hạ tầng bằng code là dùng *ad hoc script*. Bạn lấy bất kỳ tác vụ nào đang làm thủ công, chia thành các bước rời rạc, rồi dùng ngôn ngữ script yêu thích (ví dụ Bash, Ruby, Python) để ghi lại từng bước đó bằng code. Khi chạy code đó, nó có thể tự động hóa quá trình tạo hạ tầng cho bạn. Cách tốt nhất để hiểu là thử làm, nên hãy đi qua một ví dụ ad hoc script viết bằng Bash, sau đó bạn sẽ tìm hiểu điểm mạnh và điểm yếu của việc dùng script để quản lý hạ tầng.

### Ví dụ: Deploy một EC2 instance bằng Bash script

> **Mã ví dụ**
>
> Xin nhắc lại, bạn có thể tìm thấy toàn bộ code ví dụ trong [repo của sách trên GitHub](https://github.com/brikis98/devops-book).

Làm ví dụ, hãy tạo một Bash script tự động hóa toàn bộ các bước thủ công bạn đã làm ở Chương 1 để deploy một ứng dụng Node.js đơn giản lên AWS. Vào thư mục *fundamentals-of-devops* bạn đã tạo ở Chương 1 để làm các ví dụ của sách, và tạo một thư mục con mới cho chương này cùng Bash script:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch2/bash
```

Copy đúng user data script ở Chương 1 vào file tên *user-data.sh* trong thư mục *ch2/bash*:

```bash
$ cp ch1/ec2-user-data-script/user-data.sh ch2/bash/
```

Tiếp theo, tạo một Bash script tên *deploy-ec2-instance.sh* với nội dung như Ví dụ 2-1.

**Ví dụ 2-1. Bash script để deploy một EC2 instance (**[***ch2/bash/deploy-ec2-instance.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/bash/deploy-ec2-instance.sh)**)**

```bash
#!/usr/bin/env bash

set -e

export AWS_DEFAULT_REGION="us-east-2"
user_data=$(cat user-data.sh)
```

```bash
# ❶
security_group_id=$(aws ec2 create-security-group \
  --group-name "sample-app" \
  --description "Allow HTTP traffic into the sample app" \
  --output text \
  --query GroupId)

# ❷
aws ec2 authorize-security-group-ingress \
  --group-id "$security_group_id" \
  --protocol tcp \
  --port 80 \
  --cidr "0.0.0.0/0" > /dev/null

# ❸
```

```bash
image_id=$(aws ec2 describe-images \
  --owners amazon \
  --filters 'Name=name,Values=al2023-ami-2023.*-x86_64' \
  --query 'reverse(sort_by(Images, &CreationDate))[:1] | [0].ImageId' \
  --output text)
```

```bash
# ❹
instance_id=$(aws ec2 run-instances \
  --image-id "$image_id" \
  --instance-type "t2.micro" \
  --security-group-ids "$security_group_id" \
  --user-data "$user_data" \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=sample-app}]' \
  --output text \
  --query Instances[0].InstanceId)
```

```bash
public_ip=$(aws ec2 describe-instances \
  --instance-ids "$instance_id" \
  --output text \
  --query 'Reservations[*].Instances[*].PublicIpAddress')
```

```bash
# ❺
echo "Instance ID = $instance_id"
echo "Security Group ID = $security_group_id"
echo "Public IP = $public_ip"
```

Nếu bạn không rành cú pháp Bash, tất cả những gì cần biết về script này là nó dùng AWS CLI để tự động hóa đúng các bước bạn đã làm thủ công trên AWS console ở Chương 1:

❶ Tạo một security group.

❷ Cập nhật security group để cho phép HTTP request đi vào trên port 80.

❸ Tra cứu ID của Amazon Linux AMI.

❹ Deploy một EC2 instance chạy Amazon Linux AMI ở ❸, trên instance t2.micro, với security group ở ❶, user data script từ *user-data.sh*, và tag `Name` đặt là `sample-app`. ID của instance vừa tạo được lấy ra bằng query `Instances[0].InstanceId` và lưu vào biến để dùng ở bước sau.

❺ In ra ID của security group và EC2 instance cùng public IP của EC2 instance.

> **Coi chừng rắn: các ví dụ đơn giản hóa này để học, không phải cho production**
>
> Các ví dụ trong chương này vẫn được đơn giản hóa để học và *không* phù hợp dùng cho production, vì các lo ngại bảo mật và hạn chế của user data đã giải thích trong “Coi chừng rắn: các ví dụ này có nhiều vấn đề”. Bạn sẽ thấy cách giải quyết những hạn chế này ở chương tiếp theo.

Nếu muốn chạy script, trước hết bạn cần cấp quyền thực thi cho nó:

```bash
$ cd ch2/bash
$ chmod u+x deploy-ec2-instance.sh
```

Tiếp theo, [cài đặt AWS CLI](https://oreil.ly/AX23O) (phiên bản tối thiểu 2.0), [xác thực vào AWS](https://oreil.ly/5UhZs), rồi chạy script như sau:

```bash
$ ./deploy-ec2-instance.sh
Instance ID = i-0335edfebd780886f
Security Group ID = sg-09251ea2fe2ab2828
Public IP = 52.15.237.52
```

Sau khi script chạy xong, cho EC2 instance một hai phút để boot rồi thử mở `http://<Public IP>` trong trình duyệt, với `<Public IP>` là địa chỉ IP mà script in ra ở cuối. Bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, giờ bạn đang chạy ứng dụng bằng ad hoc script!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Chuyện gì xảy ra nếu bạn chạy Bash script lần thứ hai? Vì sao?
> - Sửa script thế nào để chạy nhiều EC2 instance?

Khi đã thử nghiệm xong với script này, bạn nên undeploy EC2 instance thủ công, như đã minh họa ở Hình 1-9. Việc này đảm bảo tài khoản không phát sinh các khoản phí ngoài ý muốn.

Giờ bạn đã thấy một cách quản lý hạ tầng bằng code. À, gần như thế. Script này, và phần lớn ad hoc script, có khá nhiều nhược điểm khi dùng để quản lý hạ tầng, như trình bày tiếp theo.

### Ad hoc script so sánh thế nào

Bạn có thể dùng một số tiêu chí, mà tôi gọi là *tiêu chí phân loại IaC*, để so sánh các nhóm công cụ IaC. Trong mục này, tôi sẽ làm rõ ad hoc script đáp ứng các tiêu chí đó ra sao; ở các mục sau, bạn sẽ thấy các nhóm IaC khác thể hiện thế nào trên cùng bộ tiêu chí, giúp bạn so sánh các lựa chọn một cách nhất quán. Các tiêu chí gồm:

- **CRUD**: *CRUD* là viết tắt của *create* (tạo), *read* (đọc), *update* (cập nhật) và *delete* (xóa). Để quản lý hạ tầng bằng code, bạn thường cần hỗ trợ cả bốn thao tác này, trong khi phần lớn ad hoc script chỉ xử lý một: create. Ví dụ, script này tạo được security group và EC2 instance, nhưng nếu chạy lần thứ hai hay thứ ba, script không biết cách “đọc” trạng thái hiện tại, nên nó không hề biết security group và EC2 instance đã tồn tại, và sẽ luôn cố tạo hạ tầng mới từ đầu. Tương tự, script này không có sẵn khả năng xóa bất kỳ hạ tầng nào nó tạo ra (đó là lý do bạn phải terminate EC2 instance thủ công). Vậy nên dù ad hoc script giúp *tạo* hạ tầng nhanh hơn, chúng không thực sự giúp bạn *quản lý* nó.
- **Scale**: Giải bài toán CRUD trong ad hoc script cho một EC2 instance đã đủ khó, nhưng một kiến trúc thực tế có thể gồm hàng trăm instance, cộng với database, load balancer, cấu hình networking, v.v. Không có cách dễ dàng nào để mở rộng script nhằm theo dõi và quản lý ngần ấy hạ tầng.
- **Deployment strategy**: Trong kiến trúc thực tế, bạn thường cần dùng nhiều *deployment strategy* khác nhau để triển khai bản cập nhật, chẳng hạn rolling deployment và blue-green deployment (bạn sẽ học thêm về deployment strategy ở Chương 5). Với ad hoc script, bạn phải tự viết logic cho từng strategy từ đầu.
- **Idempotency**: Để quản lý hạ tầng, bạn thường muốn code *idempotent*, nghĩa là chạy lại nhiều lần vẫn an toàn, vì nó luôn cho cùng hiệu quả như khi chạy một lần. Phần lớn ad hoc script không idempotent (tức không có tính lũy đẳng). Ví dụ, nếu bạn chạy Bash script một lần và nó tạo security group cùng EC2 instance, rồi chạy lại, nó sẽ cố tạo thêm một security group và EC2 instance nữa. Có lẽ đó không phải điều bạn muốn, và nó còn dẫn tới lỗi, vì không thể có hai security group trùng tên.
- **Tính nhất quán**: Điều tuyệt vời ở ad hoc script là bạn có thể dùng bất kỳ ngôn ngữ lập trình nào và viết code theo bất kỳ cách nào. Điều tệ hại ở ad hoc script là bạn có thể dùng bất kỳ ngôn ngữ lập trình nào và viết code theo bất kỳ cách nào. Tôi viết Bash script theo một kiểu; bạn có thể viết kiểu khác; đồng nghiệp của bạn có thể chọn hẳn một ngôn ngữ khác. Nếu từng phải bảo trì một repository lớn chứa ad hoc script, bạn biết nó gần như luôn thoái hóa thành đống spaghetti code không bảo trì nổi. Như bạn sẽ sớm thấy, các công cụ thiết kế riêng cho infrastructure as code thường đưa ra một cách duy nhất, theo đúng thành ngữ (idiomatic), để giải từng vấn đề, nên codebase có xu hướng nhất quán và dễ bảo trì hơn.
- **Độ dài dòng**: Bash script khởi chạy một EC2 instance đơn giản, cộng với user data script, tổng cộng khoảng 80 dòng code — và đó là khi *chưa có* code cho CRUD, deployment strategy và idempotency. Một ad hoc script xử lý đúng cả những thứ này sẽ dài hơn gấp nhiều lần. Mà ta mới nói về một EC2 instance; hạ tầng production có thể gồm hàng trăm instance, cộng database, load balancer, cấu hình network, v.v. Lượng code tự viết cần để quản lý tất cả bằng ad hoc script nhanh chóng trở nên không thể kham nổi. Như bạn sẽ sớm thấy, các công cụ thiết kế riêng cho infrastructure as code thường cung cấp API gọn hơn cho các tác vụ hạ tầng thông dụng.

Ad hoc script đã luôn và sẽ luôn là một phần lớn của software delivery. Chúng là keo dán và băng keo của thế giới DevOps. Tuy nhiên, chúng không phải lựa chọn tốt nhất để làm công cụ chính quản lý hạ tầng bằng code.

> **Điểm cốt lõi 1**
>
> Ad hoc script rất tuyệt cho các tác vụ nhỏ, làm một lần, nhưng không phải để quản lý toàn bộ hạ tầng bằng code.

Nếu định quản lý toàn bộ hạ tầng bằng code, bạn nên dùng một công cụ IaC được làm riêng cho việc đó, chẳng hạn một trong những công cụ được bàn ở các mục tiếp theo.

## Công cụ configuration management

Sau khi thử ad hoc script và đụng tất cả các vấn đề nêu ở mục trước, ngành phần mềm chuyển sang các *công cụ configuration management* (quản lý cấu hình), như Chef, Puppet và Ansible ([danh sách đầy đủ](https://oreil.ly/K_8hA)). Các công cụ này bắt đầu xuất hiện trước khi cloud computing phổ biến khắp nơi, nên ban đầu được thiết kế với giả định rằng đã có người khác lo phần thiết lập phần cứng (ví dụ team Ops của bạn đã lắp server vào rack trong data center riêng), và mục đích chính của chúng là xử lý phần mềm, gồm cấu hình OS, cài dependency, deploy và cập nhật ứng dụng.

Mỗi công cụ configuration management bắt bạn viết code bằng một *domain-specific language* (DSL) khác nhau. Ví dụ, với Chef, bạn viết code bằng một DSL xây trên Ruby, còn với Ansible, bạn viết bằng một DSL xây trên YAML. Sau khi bạn viết code, phần lớn công cụ configuration management sẽ cập nhật server cho khớp với desired state trong code. Để cập nhật server, chúng dựa vào hai thành phần sau:

- **Management server**: Bạn chạy một hoặc nhiều *management server* (Chef Server, Puppet Server, hoặc Ansible Automation Controller),[2] chịu trách nhiệm giao tiếp với các server còn lại, theo dõi trạng thái của chúng, cung cấp UI và API tập trung để quản lý, và chạy một *reconciliation loop* để liên tục đảm bảo cấu hình của mỗi server khớp với cấu hình mong muốn.
- **Agent**: Chef và Puppet yêu cầu bạn cài các *agent* riêng (Chef Client và Puppet Agent) lên mỗi server, chịu trách nhiệm kết nối và xác thực với management server. Bạn có thể cấu hình để management server push thay đổi tới agent, hoặc để agent pull thay đổi từ management server. Ansible thì push thay đổi tới server qua SSH, thứ được cài sẵn trên phần lớn server Linux/Unix (bạn sẽ học thêm về SSH ở Chương 7). Dù dựa vào agent hay SSH, điều này đều dẫn tới bài toán con gà và quả trứng: để cấu hình được server (bằng công cụ configuration management), trước hết bạn phải cấu hình server (cài agent hoặc thiết lập xác thực SSH). Giải bài toán này thường cần can thiệp thủ công hoặc thêm công cụ khác.

Cách tốt nhất để hiểu configuration management là xem nó hoạt động, nên hãy đi qua ví dụ dùng Ansible để deploy và cấu hình server. Sau đó bạn sẽ thấy các công cụ configuration management đáp ứng tiêu chí phân loại IaC thế nào.

### Ví dụ: Deploy một EC2 instance bằng Ansible

Để dùng được configuration management, trước hết bạn cần một server. Mục này hướng dẫn cách deploy một EC2 instance bằng Ansible. Lưu ý rằng deploy và quản lý server (phần cứng) không thực sự là việc mà công cụ configuration management được thiết kế để làm, nhưng để dựng một server đơn lẻ phục vụ học và thử nghiệm thì Ansible là đủ.

Tạo một thư mục mới tên *ansible*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch2/ansible
$ cd ch2/ansible
```

Trong thư mục Ansible, tạo một *Ansible playbook* tên *create_ec2_instances_playbook.yml* với nội dung như Ví dụ 2-2.

**Ví dụ 2-2. Ansible playbook để deploy các EC2 instance (**[***ch2/ansible/create_ec2_instances_playbook.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/ansible/create_ec2_instances_playbook.yml)**)**

```yaml
- name: Deploy EC2 instances in AWS
  hosts: localhost  ❶
  gather_facts: no
  environment:
    AWS_REGION: us-east-2
  vars:  ❷
    num_instances: 1
    base_name: sample_app_ansible
    http_port: 8080
  tasks:
    - name: Create security group  ❸
      amazon.aws.ec2_security_group:
        name: "{{ base_name }}"
        description: "{{ base_name }} HTTP and SSH"
        rules:
          - proto: tcp
            ports: ["{{ http_port }}"]
            cidr_ip: 0.0.0.0/0
          - proto: tcp
            ports: [22]
            cidr_ip: 0.0.0.0/0
      register: aws_security_group

    - name: Create a new EC2 key pair  ❹
      amazon.aws.ec2_key:
        name: "{{ base_name }}"
        file_name: "{{ base_name }}.key"  ❺
      no_log: true
      register: aws_ec2_key_pair

    - name: 'Get all Amazon Linux AMIs'  ❻
      amazon.aws.ec2_ami_info:
        owners: amazon
        filters:
          name: al2023-ami-2023.*-x86_64
      register: amazon_linux_amis

    - name: Create EC2 instances with Amazon Linux  ❼
      loop: "{{ range(num_instances | int) | list }}"
      amazon.aws.ec2_instance:
        name: "{{ '%s_%d' | format(base_name, item) }}"
        key_name: "{{ aws_ec2_key_pair.key.name }}"
        instance_type: t2.micro
        security_group: "{{ aws_security_group.group_id }}"
        image_id: "{{ amazon_linux_amis.images[-1].image_id }}"
        tags:
          Ansible: "{{ base_name }}"  ❽
```

Một Ansible playbook chỉ định các host sẽ chạy trên đó, một số biến, rồi danh sách task cần thực thi trên các host ấy. Mỗi task chạy một *module*, là đơn vị code có thể thực thi nhiều loại lệnh. Playbook trên làm những việc sau:

❶ **Chỉ định host**: Mục `hosts` chỉ định playbook này chạy ở đâu. Phần lớn playbook chạy trên remote host (trên các server bạn đang cấu hình), như bạn sẽ thấy ở mục tiếp theo, nhưng playbook này chạy trên `localhost`, vì nó chỉ thực hiện một loạt API call tới AWS để deploy một server.

❷ **Định nghĩa biến**: Khối `vars` định nghĩa ba biến dùng xuyên suốt playbook: `num_instances`, quy định số EC2 instance cần tạo (mặc định: 1); `base_name`, quy định tên cho mọi resource do playbook này tạo (mặc định: `sample_app_ansible`); và `http_port`, quy định port mà các instance lắng nghe HTTP request (mặc định: 8080). Trong chương này, bạn dùng giá trị mặc định cho tất cả các biến, nhưng ở Chương 3, bạn sẽ thấy cách ghi đè chúng.

❸ **Tạo security group**: Task đầu tiên trong playbook dùng module `amazon.aws.ec2_security_group` để tạo một security group trên AWS. Đoạn code trên cấu hình security group này cho phép HTTP request đi vào trên `http_port` và SSH request đi vào trên port 22. Chú ý việc dùng [cú pháp Jinja templating](https://jinja.palletsprojects.com/), như `{{ base_name }}` và `{{ http_port }}`, để điền động giá trị của các biến định nghĩa ở ❶.

❹ **Tạo EC2 key pair**: *EC2 key pair* là một cặp public/private key có thể dùng để xác thực vào EC2 instance qua SSH.

❺ **Lưu private key**: Lưu private key của EC2 key pair ở local trong file tên `{{ base_name }}.key`, với giá trị biến mặc định sẽ thành *sample_app_ansible.key*. Bạn sẽ dùng private key này ở mục tiếp theo để xác thực vào EC2 instance.

❻ **Tra cứu ID của Amazon Linux AMI**: Dùng module `ec2_ami_info` để thực hiện cùng phép tra cứu bạn đã thấy trong Bash script với `aws ec2 describe-images`.

❼ **Tạo EC2 instance**: Tạo một hoặc nhiều EC2 instance (theo biến `num_instances`) chạy Amazon Linux, dùng security group và public key từ các bước trước.

❽ **Gắn tag cho instance**: Đặt tag `Ansible` trên instance thành `{{ base_name }}`, mặc định là `sample_app_ansible`. Bạn sẽ dùng tag này ở mục tiếp theo.

Để chạy Ansible playbook này, [cài đặt Ansible](https://oreil.ly/RxVNV) (phiên bản tối thiểu 2.17), xác thực vào AWS, rồi chạy:

```bash
$ ansible-playbook -v create_ec2_instances_playbook.yml
```

Khi playbook chạy xong, bạn sẽ có một server chạy trên AWS. Giờ bạn có thể thấy công cụ configuration management thực sự được thiết kế để làm gì: cấu hình server để chạy phần mềm.

### Ví dụ: Cấu hình một server bằng Ansible

Để Ansible cấu hình được server của bạn, bạn phải cung cấp một *inventory*, là file chỉ định những server nào cần cấu hình và cách kết nối tới chúng. Nếu có một bộ physical server on prem, bạn có thể đặt địa chỉ IP của chúng vào một *inventory file*, như Ví dụ 2-3.

**Ví dụ 2-3. Ansible inventory tĩnh (*****inventory.yml*****)**

```yaml
webservers:
  hosts:
    10.16.10.5:
    10.16.10.6:
dbservers:
  hosts:
    10.16.20.3:
    10.16.20.4:
    10.16.20.5:
```

File trên tổ chức server thành các *group*: group `webservers` có hai server và group `dbservers` có ba server. Sau đó bạn có thể viết Ansible playbook nhắm tới các host trong những group cụ thể.

Nếu bạn chạy server trên cloud, nơi server đến rồi đi thường xuyên và địa chỉ IP thay đổi liên tục, tốt hơn nên dùng một *inventory plugin* có thể tự động phát hiện server. Ví dụ, bạn có thể dùng inventory plugin `aws_ec2` để phát hiện EC2 instance đã deploy ở mục trước. Tạo file tên *inventory.aws_ec2.yml* với nội dung như Ví dụ 2-4.

**Ví dụ 2-4. Ansible inventory động (**[***ch2/ansible/inventory.aws_ec2.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/ansible/inventory.aws_ec2.yml)**)**

```yaml
plugin: amazon.aws.aws_ec2
regions:
  - us-east-2
keyed_groups:
  - key: tags.Ansible  ❶
leading_separator: ''  ❷
```

Đoạn code này làm những việc sau:

❶ Tạo group dựa trên tag `Ansible` của instance. Ở mục trước, bạn đặt tag này là `sample_app_ansible`, nên đó sẽ là tên group.

❷ Mặc định, Ansible thêm dấu gạch dưới vào đầu tên group. Thiết lập này tắt việc đó để tên group khớp với tên tag.

Với mỗi group trong inventory, bạn có thể chỉ định *group variable* để cấu hình cách kết nối tới các server trong group đó. Bạn định nghĩa các biến này trong file YAML ở thư mục *group_vars*, với tên file trùng tên group. Ví dụ, với EC2 instance trong group `sample_app_ansible`, bạn nên tạo file *group_vars/sample_app_ansible.yml* với nội dung như Ví dụ 2-5.

**Ví dụ 2-5. Group variable (**[***ch2/ansible/group_vars/sample_app_ansible.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/ansible/group_vars/sample_app_ansible.yml)**)**

```yaml
ansible_user: ec2-user  ❶
ansible_ssh_private_key_file: sample_app_ansible.key  ❷
ansible_host_key_checking: false  ❸
```

File này định nghĩa các group variable sau:

❶ Dùng `ec2-user` làm username để kết nối tới EC2 instance. Đây là username bạn cần dùng với các Amazon Linux AMI.

❷ Dùng private key tại *sample_app_ansible.key* để xác thực vào instance. Đây là private key mà playbook ở mục trước đã lưu.

❸ Bỏ qua host key checking để Ansible không hiện các prompt tương tác.

Được rồi, xong phần inventory, giờ bạn có thể tạo playbook cấu hình server để chạy ứng dụng Node.js mẫu. Tạo file tên *configure_sample_app_playbook.yml* với nội dung như Ví dụ 2-6.

**Ví dụ 2-6. Playbook cho ứng dụng mẫu (**[***ch2/ansible/configure_sample_app_playbook.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/ansible/configure_sample_app_playbook.yml)**)**

```yaml
- name: Configure the EC2 instance to run a sample app
  hosts: sample_app_ansible  ❶
  gather_facts: true
  become: true
  roles:
    - sample-app  ❷
```

Playbook này làm hai việc:

❶ Nhắm tới các server trong group `sample_app_ansible`, tức group chứa EC2 instance bạn đã deploy ở mục trước.

❷ Cấu hình server bằng một Ansible role tên `sample-app`, như trình bày tiếp theo.

Một Ansible *role* định nghĩa một hồ sơ logic của ứng dụng theo cách thúc đẩy tính module và tái sử dụng code. Ansible role cũng cung cấp cách chuẩn hóa để tổ chức task, template, file và cấu hình khác theo cấu trúc thư mục sau:

```text
roles
  └── <role-name>
      ├── defaults
      │   └── main.yml
      ├── files
      │   └── foo.txt
      ├── handlers
      │   └── main.yml
      ├── tasks
      │   └── main.yml
      ├── templates
      │   └── foo.txt.j2
      └── vars
          └── main.yml
```

Mỗi thư mục có mục đích riêng: ví dụ thư mục *tasks* định nghĩa các task chạy trên server; thư mục *files* chứa các file cần copy lên server; thư mục *templates* cho phép dùng Jinja templating để điền dữ liệu động vào file; v.v. Cấu trúc chuẩn hóa này giúp việc điều hướng và hiểu một codebase Ansible dễ hơn.

Để tạo role `sample-app` cho playbook này, tạo thư mục *roles/sample-app* cùng cấp với *configure_sample_app_playbook.yml*:

```text
.
├── configure_sample_app_playbook.yml
├── group_vars
├── inventory.aws_ec2.yml
└── roles
    └── sample-app
        ├── files
        │   └── app.js
        └── tasks
            └── main.yml
```

Bên trong *roles/sample-app*, bạn nên tạo các thư mục con *files* và *tasks*, là hai phần duy nhất trong cấu trúc role chuẩn mà ví dụ đơn giản này cần. Copy ứng dụng Node.js mẫu ở Chương 1 vào *files/app.js*:

```bash
$ cp ../../ch1/sample-app/app.js roles/sample-app/files/
```

Tiếp theo, tạo *tasks/main.yml* với code như Ví dụ 2-7.

**Ví dụ 2-7. Task của ứng dụng mẫu (**[***ch2/ansible/roles/sample-app/tasks/main.yml***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/ansible/roles/sample-app/tasks/main.yml)**)**

```yaml
- name: Add Node Yum repo  ❶
  yum_repository:
    name: nodesource-nodejs
    description: Node.js Packages for x86_64 Linux RPM based distros
    baseurl: https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64
    gpgkey: https://rpm.nodesource.com/gpgkey/ns-operations-public.key

- name: Install Node.js
  yum:
    name: nodejs

- name: Copy sample app  ❷
  copy:
    src: app.js
    dest: app.js

- name: Start sample app  ❸
  shell: nohup node app.js &
```

Đoạn code này làm những việc sau:

❶ **Cài Node.js**: Đây là cùng code bạn đã dùng trong Bash script để cài Node.js, nhưng được chuyển sang dùng các module Ansible native cho từng bước. Module `yum_repository` thêm một repository vào `yum`, và module `yum` dùng repository đó để cài Node.js.

❷ **Copy ứng dụng mẫu**: Dùng module `copy` để copy *app.js* lên server.

❸ **Khởi động ứng dụng mẫu**: Dùng module `shell` để thực thi binary `node` nhằm chạy ứng dụng ở background.

Để chạy playbook này, xác thực vào AWS rồi chạy lệnh sau:

```bash
$ ansible-playbook -v -i inventory.aws_ec2.yml configure_sample_app_playbook.yml
```

Cuối cùng, bạn sẽ thấy output log trông đại loại như sau:

```text
PLAY RECAP
xxx.us-east-2.compute.amazonaws.com : ok=5    changed=4    failed=0
```

Giá trị bên trái, `xxx.us-east-2.compute.amazonaws.com`, là domain name bạn có thể dùng để truy cập instance. Trong trình duyệt, mở [*http://xxx.us-east-2.compute.amazonaws.com:8080*](http://xxx.us-east-2.compute.amazonaws.com:8080/) (lưu ý lần này là port 8080, không phải 80), bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, giờ bạn đang dùng công cụ configuration management để quản lý hạ tầng bằng code!

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Chuyện gì xảy ra nếu bạn chạy Ansible playbook lần thứ hai? So với Bash script thì thế nào?
> - Bạn phải sửa playbook ra sao để cấu hình nhiều EC2 instance?

Khi đã thử nghiệm xong với Ansible, hãy undeploy EC2 instance thủ công như đã minh họa ở Hình 1-9.

### Công cụ configuration management so sánh thế nào

Dưới đây là cách các công cụ configuration management đáp ứng tiêu chí phân loại IaC:

- **CRUD**: Phần lớn công cụ configuration management hỗ trợ ba trên bốn thao tác CRUD. Chúng tạo được cấu hình ban đầu, đọc cấu hình hiện tại để xem có khớp với cấu hình mong muốn không, và nếu không thì cập nhật cấu hình hiện có. Tuy vậy, việc hỗ trợ read và update khá hên xui. Nó hoạt động tốt khi đọc và cập nhật cấu hình bên trong một server (nếu bạn dùng các task idempotent, như sẽ thấy ngay sau đây), nhưng để quản lý chính các server, hoặc bất kỳ loại hạ tầng cloud nào khác, nó chỉ chạy được nếu bạn nhớ gán cho mỗi mảnh hạ tầng một tên hoặc tag duy nhất, việc dễ làm khi chỉ có vài resource nhưng khó hơn khi ở quy mô lớn. Một thách thức khác là phần lớn công cụ configuration management *không* hỗ trợ delete (đó là lý do bạn phải undeploy EC2 instance thủ công). Ansible có hỗ trợ tham số `state` trên phần lớn module, có thể đặt là `absent` để bảo module xóa resource mà nó quản lý, nhưng vì Ansible không theo dõi dependency, việc dùng `state` trong playbook có các bước phụ thuộc lẫn nhau có thể khó khăn. Ví dụ, nếu bạn sửa *create_ec2_instances_playbook.yml* để đặt `state` là `absent` cho các module `ec2_security_group` và `ec2_instance` rồi chạy playbook, Ansible sẽ cố xóa security group trước rồi mới xóa EC2 instance (vì đó là thứ tự chúng xuất hiện trong playbook). Điều này gây lỗi, vì security group không thể bị xóa khi EC2 instance đang dùng nó.
- **Scale**: Phần lớn công cụ configuration management được thiết kế riêng để quản lý nhiều remote server. Ví dụ, nếu bạn đã deploy ba EC2 instance, đúng cùng một playbook đó sẽ cấu hình cả ba để chạy web server (bạn sẽ thấy ví dụ ở Chương 3).
- **Deployment strategy**: Một số công cụ configuration management hỗ trợ sẵn deployment strategy. Ví dụ, Ansible hỗ trợ native rolling deployment (bạn cũng sẽ thấy ví dụ ở Chương 3).
- **Idempotency**: Một số task làm bằng công cụ configuration management là idempotent, một số thì không. Ví dụ, task `yum` trong Ansible là idempotent: nó chỉ cài phần mềm nếu chưa được cài, nên chạy lại bao nhiêu lần cũng an toàn. Ngược lại, các task `shell` tùy ý có thể idempotent hoặc không, tùy lệnh shell bạn thực thi. Ví dụ, playbook trên dùng task `shell` để thực thi trực tiếp binary `node`, vốn *không* idempotent. Sau lần chạy đầu, các lần chạy tiếp theo của playbook này sẽ thất bại, vì ứng dụng Node.js đã đang chạy và lắng nghe trên port 8080, nên bạn gặp lỗi xung đột port. Ở Chương 3, bạn sẽ thấy cách chạy ứng dụng bằng Ansible tốt hơn và idempotent.
- **Tính nhất quán**: Phần lớn công cụ configuration management áp đặt một cấu trúc nhất quán, dễ đoán cho code, gồm tài liệu, bố cục file, tham số đặt tên rõ ràng và secrets management. Trong khi mỗi developer tổ chức ad hoc script theo một kiểu, phần lớn công cụ configuration management đi kèm một bộ quy ước giúp điều hướng và bảo trì code dễ hơn, như bạn đã thấy với cấu trúc thư mục của Ansible role.
- **Độ dài dòng**: Phần lớn công cụ configuration management cung cấp một DSL để khai báo cấu hình server gọn hơn so với ad hoc script tương đương. Ví dụ, Ansible playbook và role cộng lại khoảng 80 dòng code, thoạt nhìn có vẻ chẳng khá hơn Bash script (cũng xấp xỉ 80 dòng), nhưng 80 dòng code Ansible làm được nhiều hơn đáng kể: code Ansible hỗ trợ phần lớn thao tác CRUD, deployment strategy, idempotency, mở rộng thao tác ra nhiều server và cấu trúc code nhất quán. Một ad hoc script hỗ trợ được tất cả những điều này sẽ dài gấp nhiều lần.

Công cụ configuration management mang lại nhiều lợi thế so với ad hoc script, nhưng cũng kéo theo nhược điểm riêng. Một nhược điểm lớn là một số công cụ có chi phí thiết lập đáng kể; ví dụ bạn có thể cần dựng management server và agent. Nhược điểm lớn thứ hai là phần lớn công cụ configuration management được thiết kế cho mô hình *mutable infrastructure* (hạ tầng khả biến), nơi bạn có những server chạy lâu dài mà công cụ cập nhật (làm biến đổi) hết lần này đến lần khác, qua nhiều năm. Điều này có thể gây rắc rối do *configuration drift* (trôi cấu hình): theo thời gian, các server chạy lâu tích lũy những lịch sử thay đổi riêng, nên mỗi server khác các server còn lại một cách tinh vi. Điều đó khiến khó suy luận về những gì đang được deploy và càng khó tái hiện lỗi trên server khác, làm cho việc debug trở nên vất vả.

Khi cloud và virtualization ngày càng phổ biến, mô hình *immutable infrastructure* (hạ tầng bất biến) cũng trở nên thông dụng hơn. Trong mô hình này, thay vì physical server chạy lâu dài, bạn dùng virtual server sống ngắn, được thay thế mỗi lần cập nhật. Ý tưởng này lấy cảm hứng từ functional programming, nơi biến là bất biến: một khi đã gán giá trị, bạn không thể thay đổi biến đó nữa, và nếu cần cập nhật gì thì tạo biến mới. Vì biến không bao giờ đổi, suy luận về code dễ hơn.

Ý tưởng của immutable infrastructure cũng tương tự. Một khi đã deploy server, bạn không bao giờ sửa nó nữa. Nếu cần cập nhật, chẳng hạn deploy phiên bản code mới, bạn deploy một server mới. Vì server không bao giờ thay đổi sau khi deploy, việc suy luận về những gì đang được deploy dễ hơn. Phép ví von điển hình ở đây (xin lỗi những người ăn chay và yêu động vật) là *cattle versus pets* (gia súc so với thú cưng): với mutable infrastructure, bạn đối xử với server như thú cưng, đặt cho mỗi con một cái tên riêng, chăm sóc và cố giữ nó sống càng lâu càng tốt; với immutable infrastructure, bạn đối xử với server như gia súc, con nào cũng gần như không phân biệt được, mang ID ngẫu nhiên hoặc tuần tự thay vì tên, và bạn loại bỏ rồi thay thế chúng thường xuyên.

> **Điểm cốt lõi 2**
>
> Công cụ configuration management rất tuyệt để quản lý cấu hình server, nhưng không phải để deploy chính các server hay hạ tầng khác.

Dù có thể dùng công cụ configuration management theo các pattern immutable infrastructure, đó không phải mục đích thiết kế ban đầu của chúng. Điều đó dẫn tới những cách tiếp cận mới, như bàn ở mục tiếp theo.

## Công cụ server templating

Một lựa chọn thay thế configuration management đang ngày càng phổ biến gần đây là dùng *công cụ server templating* (tạo khuôn mẫu cho server), như virtual machine (VM) và container. Thay vì khởi chạy một loạt server rồi cấu hình bằng cách chạy cùng một code trên từng cái, ý tưởng của server templating là tạo một *image* của server, chụp lại một “snapshot” khép kín của toàn bộ filesystem. Sau đó bạn dùng một công cụ IaC khác để cài image đó lên các server.

Như Hình 2-1, có hai loại công cụ làm việc với image.

![Hình 2-1. Hai loại image chính: VM (bên trái) ảo hóa phần cứng, còn container (bên phải) chỉ ảo hóa user space](images/02-how-to-manage-your-infrastructure-as-code/fig-01.png)

*Hình 2-1. Hai loại image chính: VM (bên trái) ảo hóa phần cứng, còn container (bên phải) chỉ ảo hóa user space*

- **Virtual machine**: Loại này giả lập toàn bộ một hệ máy tính, kể cả phần cứng. Bạn chạy một *hypervisor*, như VMware vSphere, VirtualBox hoặc Parallels ([danh sách đầy đủ](https://oreil.ly/mrGUF)), để ảo hóa (mô phỏng) CPU, bộ nhớ, ổ cứng và networking bên dưới. Lợi ích là mọi *VM image* chạy trên hypervisor chỉ thấy phần cứng đã ảo hóa, nên nó được cô lập hoàn toàn khỏi máy host và các VM image khác, và sẽ chạy y hệt nhau ở mọi environment (ví dụ máy của bạn, staging server, production server). Nhược điểm là việc ảo hóa toàn bộ phần cứng này và chạy một OS hoàn toàn riêng cho mỗi VM gây overhead lớn về CPU, bộ nhớ và thời gian khởi động. Bạn có thể định nghĩa VM image bằng code với các công cụ như [Packer](https://www.packer.io/), thường dùng để tạo image cho server production, và [Vagrant](https://vagrantup.com/), thường dùng để tạo image cho phát triển local.[3]
- **Container**[4]: Loại này giả lập *user space* của một OS. Bạn chạy một *container engine*, như Docker, Moby hoặc CRI-O ([danh sách đầy đủ](https://oreil.ly/9ZbDO)), để cô lập process, bộ nhớ, mount point và networking. Lợi ích là mọi container chạy trên container engine chỉ thấy user space của chính nó, nên được cô lập khỏi máy host và các container khác, và sẽ chạy y hệt nhau ở mọi environment. Nhược điểm là tất cả container trên một server dùng chung OS kernel và phần cứng của server đó, nên khó đạt được mức cô lập và bảo mật như với VM.[5] Tuy nhiên, vì kernel và phần cứng được dùng chung, container có thể boot trong vài mili giây và gần như không có overhead CPU hay bộ nhớ. Bạn có thể định nghĩa container image bằng code với các công cụ như Docker.

Bạn sẽ làm ví dụ dùng container image với Docker ở Chương 3. Trong mục này, hãy đi qua ví dụ dùng VM image với Packer. Sau đó bạn sẽ thấy các công cụ server templating đáp ứng tiêu chí phân loại IaC thế nào.

### Ví dụ: Tạo VM image bằng Packer

Làm ví dụ, hãy xem cách dùng Packer để tạo một VM image cho AWS, gọi là *AMI*. Trước hết, tạo thư mục tên *packer*:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch2/packer
$ cd ch2/packer
```

Tiếp theo, copy ứng dụng Node.js mẫu ở Chương 1 vào thư mục *packer*:

```bash
$ cp ../../ch1/sample-app/app.js .
```

Tạo một *Packer template* tên *sample-app.pkr.hcl* với nội dung như Ví dụ 2-8.

**Ví dụ 2-8. Packer template (**[***ch2/packer/sample-app.pkr.hcl***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/packer/sample-app.pkr.hcl)**)**

```hcl
packer {
  required_plugins {
    amazon = {
      version = ">= 1.3.1"
      source  = "github.com/hashicorp/amazon"
    }
  }
}

data "amazon-ami" "amazon-linux" {  ❶
  filters = {
    name = "al2023-ami-2023.*-x86_64"
  }
  owners      = ["amazon"]
  most_recent = true
  region      = "us-east-2"
}

source "amazon-ebs" "amazon-linux" {  ❷
  ami_name        = "sample-app-packer-${uuidv4()}"
  ami_description = "Amazon Linux AMI with a Node.js sample app."
  instance_type   = "t2.micro"
  region          = "us-east-2"
  source_ami      = data.amazon-ami.amazon-linux.id
  ssh_username    = "ec2-user"
}

build {  ❸
  sources = ["source.amazon-ebs.amazon-linux"]

  provisioner "file" {  ❹
    source      = "app.js"
    destination = "/home/ec2-user/app.js"
  }

  provisioner "shell" {  ❺
    script       = "install-node.sh"
    pause_before = "30s"
  }
}
```

Bạn tạo Packer template bằng *HashiCorp Configuration Language* (HCL) trong các file có đuôi *.hcl*. Template trên làm những việc sau:

❶ **Tra cứu ID của Amazon Linux AMI**: Dùng data source `amazon-ami` để thực hiện cùng phép tra cứu bạn đã thấy trong Bash script và Ansible playbook.

❷ **Source image**: Packer sẽ khởi động một server chạy từng *source image* bạn chỉ định. Đoạn code này khiến Packer khởi động một EC2 instance chạy Amazon Linux AMI ở ❶.

❸ **Build step**: Sau đó Packer kết nối tới server (ví dụ qua SSH) và chạy các *build step* theo đúng thứ tự bạn chỉ định. Khi mọi build step hoàn tất, Packer sẽ chụp *snapshot* của server rồi tắt server. Snapshot này là một AMI mới bạn có thể deploy, với tên được đặt dựa trên tham số `name` trong khối `source` ở ❷, mà đoạn code trên đặt là `sample-app-packer-<UUID>`, trong đó `UUID` là giá trị sinh ngẫu nhiên đảm bảo bạn có tên AMI duy nhất mỗi lần chạy `packer build`. Code này chạy hai build step, mô tả ở ❹ và ❺.

❹ **File provisioner**: Build step đầu tiên chạy một *file provisioner* để copy file lên server. Code này dùng nó để copy code ứng dụng Node.js mẫu trong *app.js* lên server.

❺ **Shell provisioner**: Build step thứ hai chạy một *shell provisioner* để thực thi shell script trên server. Code này dùng nó để chạy script *install-node.sh*, mô tả tiếp theo.

Tạo file tên *install-node.sh* với nội dung như Ví dụ 2-9.

**Ví dụ 2-9. Bash script cài Node.js (**[***ch2/packer/install-node.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/packer/install-node.sh)**)**

```bash
#!/usr/bin/env bash

set -e

sudo tee /etc/yum.repos.d/nodesource-nodejs.repo > /dev/null <<EOF
[nodesource-nodejs]
baseurl=https://rpm.nodesource.com/pub_23.x/nodistro/nodejs/x86_64
gpgkey=https://rpm.nodesource.com/gpgkey/ns-operations-public.key
EOF
sudo yum install -y nodejs
```

Script này giống hệt phần đầu của Bash script, dùng `yum` để cài Node.js. Nói rộng hơn, Packer template gần như giống hệt Bash script và Ansible playbook, chỉ khác là kết quả chạy Packer không phải một server đang chạy ứng dụng của bạn, mà là image của một server đã cài ứng dụng cùng mọi dependency. Ý tưởng là dùng các công cụ IaC khác để khởi chạy một hoặc nhiều server chạy image đó; bạn sẽ thấy ví dụ trong “Công cụ provisioning”.

Để build AMI, [cài đặt Packer](https://oreil.ly/9qHCH) (phiên bản tối thiểu 1.10), xác thực vào AWS, rồi chạy các lệnh sau:

```bash
$ packer init sample-app.pkr.hcl
$ packer build sample-app.pkr.hcl
```

Lệnh đầu tiên, `packer init`, cài mọi *plugin* được dùng trong Packer template này. Packer có thể tạo image cho nhiều cloud provider (ví dụ AWS, Google Cloud, Azure), và code cho mỗi provider nằm trong plugin riêng mà bạn cài qua lệnh `init`. Lệnh thứ hai, `packer build`, khởi động quá trình build. Khi build xong, thường mất 3–5 phút, bạn sẽ thấy output log như sau:

```text
==> Builds finished. The artifacts of successful builds are:
--> amazon-ebs.amazon_linux: AMIs were created:
us-east-2: ami-0ee5157dd67ca79fc
```

Chúc mừng, giờ bạn đang dùng công cụ server templating để quản lý cấu hình server bằng code! Giá trị `ami-xxx` là ID của AMI được tạo từ template này. Bạn sẽ thấy cách deploy AMI này trong “Công cụ provisioning”.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Chuyện gì xảy ra nếu bạn chạy `packer build` trên template này lần thứ hai? Vì sao?
> - Tìm cách sửa Packer template để nó build image không chỉ cho AWS mà còn cả image chạy được trên các cloud khác (ví dụ Azure hay Google Cloud) hoặc trên máy của bạn (ví dụ VirtualBox hay Docker).

### Công cụ server templating so sánh thế nào

Các công cụ server templating đáp ứng tiêu chí phân loại IaC ra sao?

- **CRUD**: Server templating chỉ cần hỗ trợ thao tác create trong CRUD. Lý do là server templating là thành phần then chốt của sự chuyển dịch sang immutable infrastructure. Nếu cần triển khai một thay đổi, thay vì cập nhật server hiện có, bạn dùng công cụ server templating tạo image mới và deploy image đó lên một server mới. Vậy nên với server templating, bạn luôn tạo image hoàn toàn mới; không bao giờ có lý do để read, update hay delete. Tuy vậy, công cụ server templating không được dùng độc lập; bạn cần công cụ khác để deploy các image này (ví dụ công cụ provisioning, như sẽ thấy ngay sau đây), và thường bạn muốn công cụ đó hỗ trợ mọi thao tác CRUD.
- **Scale**: Công cụ server templating scale rất tốt, vì bạn tạo image một lần rồi triển khai cùng image đó tới 1 server hay 1.000 server tùy nhu cầu.
- **Deployment strategy**: Công cụ server templating chỉ tạo image; bạn dùng công cụ khác và bất kỳ deployment strategy nào công cụ đó hỗ trợ để triển khai image mới.
- **Idempotency**: Công cụ server templating idempotent ngay từ thiết kế. Vì mỗi lần bạn tạo image mới, công cụ thực thi đúng các bước như nhau. Nếu gặp lỗi giữa chừng, chỉ cần chạy lại.
- **Tính nhất quán**: Phần lớn công cụ server templating áp đặt cấu trúc nhất quán, dễ đoán cho code, gồm tài liệu, bố cục file và tham số đặt tên rõ ràng.
- **Độ dài dòng**: Vì công cụ server templating thường cung cấp DSL súc tích, không phải xử lý phần lớn thao tác CRUD và idempotent “miễn phí”, lượng code bạn cần thường khá ít.

> **Điểm cốt lõi 3**
>
> Công cụ server templating rất tuyệt để quản lý cấu hình server theo các thực hành immutable infrastructure.

Như tôi đã nhắc vài lần, công cụ server templating rất mạnh, nhưng không tự hoạt động một mình. Bạn cần một công cụ khác để deploy và quản lý các image đã tạo, chẳng hạn công cụ provisioning, là trọng tâm của mục tiếp theo.

## Công cụ provisioning

Trong khi configuration management và server templating định nghĩa code chạy trên mỗi server, *công cụ provisioning* (khởi tạo và cấp phát hạ tầng) như OpenTofu/Terraform, CloudFormation và Pulumi ([danh sách đầy đủ](https://oreil.ly/Vc4ii)) chịu trách nhiệm tạo ra chính các server.[6] Thực ra, bạn có thể dùng công cụ provisioning để tạo không chỉ server mà cả database, cache, load balancer, queue và nhiều thành phần khác của hạ tầng.

Bên dưới, phần lớn công cụ provisioning hoạt động bằng cách dịch code bạn viết thành các API call tới cloud provider bạn dùng. Ví dụ, giả sử bạn viết code OpenTofu để tạo một server trên AWS (bạn sẽ làm ngay trong mục này). Khi chạy OpenTofu, nó parse code của bạn, rồi dựa trên cấu hình bạn chỉ định, gọi API tới AWS để tạo EC2 instance, security group, v.v.

Do đó, khác với công cụ configuration management, bạn không phải làm thêm việc gì để dựng management server hay thiết lập kết nối. Tất cả được xử lý bằng API và cơ chế xác thực mà cloud bạn đang dùng đã cung cấp sẵn. Bạn sẽ được thử điều này ở các mục sau, với những ví dụ dùng OpenTofu để deploy hạ tầng, cập nhật hạ tầng, đóng gói hạ tầng thành module của riêng bạn và tái sử dụng hạ tầng từ module của bên thứ ba. Sau đó, bạn sẽ thấy công cụ provisioning đáp ứng tiêu chí phân loại IaC thế nào.

### Ví dụ: Deploy một EC2 instance bằng OpenTofu

Làm ví dụ về công cụ provisioning, hãy tạo một OpenTofu *module* có thể deploy một EC2 instance. Bạn viết module OpenTofu bằng HCL (cùng ngôn ngữ đã dùng với Packer), trong các *configuration file* có đuôi *.tf*. OpenTofu sẽ tìm mọi file có đuôi đó trong một thư mục, nên bạn có thể đặt tên file tùy ý, nhưng thường nên theo quy ước đặt tên chuẩn: đặt các resource chính trong *main.tf*, input variable trong *variables.tf*, và output variable trong *outputs.tf*.

Trước hết, tạo thư mục *tofu/ec2-instance* mới cho module:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch2/tofu/ec2-instance
$ cd ch2/tofu/ec2-instance
```

Trong thư mục *tofu/ec2-instance*, tạo file tên *main.tf* với nội dung như Ví dụ 2-10.

**Ví dụ 2-10. OpenTofu module (**[***ch2/tofu/ec2-instance/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/main.tf)**)**

```hcl
provider "aws" {  ❶
  region = "us-east-2"
}

resource "aws_security_group" "sample_app" {  ❷
  name        = var.name
  description = "Allow HTTP traffic into ${var.name}"
}

resource "aws_security_group_rule" "allow_http_inbound" {  ❸
  type              = "ingress"
  protocol          = "tcp"
  from_port         = 8080
  to_port           = 8080
  security_group_id = aws_security_group.sample_app.id
  cidr_blocks       = ["0.0.0.0/0"]
}

data "aws_ami" "sample_app" {  ❹
  filter {
    name   = "name"
    values = ["sample-app-packer-*"]
  }
  owners      = ["self"]
  most_recent = true
}

resource "aws_instance" "sample_app" {  ❺
  ami                    = data.aws_ami.sample_app.id
  instance_type          = "t2.micro"
  vpc_security_group_ids = [aws_security_group.sample_app.id]
  user_data              = file("${path.module}/user-data.sh")

  tags = {
    Name = var.name
  }
}
```

Code trong *main.tf* làm việc tương tự Bash script và Ansible playbook ở đầu chương:

❶ **Cấu hình AWS provider**: OpenTofu làm việc với nhiều *provider*, như AWS, Google Cloud và Azure. Đoạn code này cấu hình AWS provider dùng region `us-east-2` (Ohio).

❷ **Tạo security group**: Với mỗi loại provider, có nhiều kiểu *resource* bạn có thể tạo, như server, database và load balancer. Cú pháp chung để tạo một resource trong OpenTofu như sau:

```hcl
resource "<PROVIDER>_<TYPE>" "<NAME>" {
  [CONFIG ...]
}
```

trong đó `PROVIDER` là tên của một provider (ví dụ `aws`), `TYPE` là loại resource cần tạo trong provider đó (ví dụ `security_group`), `NAME` là định danh bạn dùng xuyên suốt code OpenTofu để tham chiếu resource này (ví dụ `sample_app`), và `CONFIG` gồm một hoặc nhiều *argument* đặc thù cho resource đó. Code này dùng resource `aws_security_group` để tạo security group. Nó đặt tên security group là `var.name`, tức giá trị của input variable `name`, như bạn sẽ thấy ở Ví dụ 2-12.

❸ **Cho phép HTTP request**: Dùng resource `aws_security_group_rule` để thêm vào security group ở ❷ một rule cho phép HTTP request đi vào trên port 8080.

❹ **Tra cứu ID của AMI bạn đã build bằng Packer**: Trước đó, bạn đã thấy cách tra cứu AMI ID trong Bash, Ansible và Packer. Ở đây là phiên bản OpenTofu, nhưng lần này, thay vì tìm một Amazon Linux AMI thuần, code tìm AMI bạn đã build bằng Packer ở đầu chương, được đặt tên `sample-app-packer-<UUID>`.

❺ **Deploy một EC2 instance**: Dùng resource `aws_instance` để tạo một EC2 instance dùng AMI ở ❹, security group ở ❷, user data script từ *user-data.sh* (bạn sẽ thấy ở Ví dụ 2-11), và đặt tag `Name` là `var.name`.

Tạo file tên *user-data.sh* với nội dung như Ví dụ 2-11.

**Ví dụ 2-11. User data script (**[***ch2/tofu/ec2-instance/user-data.sh***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/user-data.sh)**)**

```bash
#!/usr/bin/env bash
nohup node /home/ec2-user/app.js &
```

Lưu ý user data script này chỉ bằng một phần nhỏ so với bản bạn thấy trong code Bash. Đó là vì mọi dependency (Node.js) và code (*app.js*) đã được Packer cài sẵn trong AMI. Nên việc duy nhất user data script này làm là khởi động ứng dụng mẫu. Đây là cách dùng user data đúng thành ngữ hơn.

Tiếp theo, tạo file tên *variables.tf* để định nghĩa *input variable*, giống như tham số đầu vào của một hàm, như Ví dụ 2-12.

**Ví dụ 2-12. Input variable (**[***ch2/tofu/ec2-instance/variables.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/variables.tf)**)**

```hcl
variable "name" {
  description = "The name for the EC2 instance and all resources."
  type        = string
}
```

Code này định nghĩa input variable tên `name`, cho phép bạn chỉ định tên dùng cho EC2 instance, security group và các resource khác. Bạn sẽ thấy cách đặt biến ngay sau đây. Cuối cùng, tạo file tên *outputs.tf* với nội dung như Ví dụ 2-13.

**Ví dụ 2-13. Output variable (**[***ch2/tofu/ec2-instance/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/outputs.tf)**)**

```hcl
output "instance_id" {
  description = "The ID of the EC2 instance"
  value       = aws_instance.sample_app.id
}

output "security_group_id" {
  description = "The ID of the security group"
  value       = aws_security_group.sample_app.id
}

output "public_ip" {
  description = "The public IP of the EC2 instance"
  value       = aws_instance.sample_app.public_ip
}
```

Code này định nghĩa *output variable*, giống như giá trị trả về của một hàm. Các output variable này sẽ được in ra log và có thể chia sẻ với module khác. Code định nghĩa output variable cho ID của EC2 instance, ID của security group và public IP của EC2 instance.

Hãy thử code này bằng cách [cài đặt OpenTofu](https://oreil.ly/n2KZ4) (phiên bản tối thiểu 1.9), xác thực vào AWS, rồi chạy lệnh sau:

```bash
$ tofu init
```

Tương tự Packer, OpenTofu làm việc với nhiều provider, và code cho mỗi provider nằm trong các binary riêng mà bạn cài qua lệnh `init`. Khi `init` hoàn tất, chạy lệnh `apply` để bắt đầu quá trình deployment:

```bash
$ tofu apply
```

Việc đầu tiên lệnh `apply` làm là hỏi bạn giá trị input variable `name`:

```text
var.name
  The name for the EC2 instance and all resources.

  Enter a value:
```

Bạn có thể gõ một tên như `sample-app-tofu` rồi nhấn Enter. Hoặc nếu không muốn bị hỏi tương tác, bạn có thể dùng flag `-var`:

```bash
$ tofu apply -var name=sample-app-tofu
```

Bạn cũng có thể đặt bất kỳ input variable `foo` nào bằng biến môi trường `TF_VAR_foo`:

```bash
$ export TF_VAR_name=sample-app-tofu
$ tofu apply
```

Một lựa chọn nữa là định nghĩa giá trị `default`, như Ví dụ 2-14.

**Ví dụ 2-14. Định nghĩa giá trị default (**[***ch2/tofu/ec2-instance/variables.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/variables.tf)**)**

```hcl
variable "name" {
  description = "The name for the EC2 instance and all resources."
  type        = string
  default     = "sample-app-tofu"
}
```

Khi mọi input variable đã được đặt, lệnh `apply` sẽ hiển thị cho bạn *execution plan* (gọi tắt là *plan*), trông đại loại như sau (đã cắt bớt cho dễ đọc):

```text
OpenTofu will perform the following actions:

  # aws_instance.sample_app will be created
  + resource "aws_instance" "sample_app" {
      + ami                                  = "ami-0ee5157dd67ca79fc"
      + instance_type                        = "t2.micro"
      ... (truncated) ...
    }

  # aws_security_group.sample_app will be created
  + resource "aws_security_group" "sample_app" {
      + description            = "Allow HTTP traffic into the sample app"
      + name                   = "sample-app-tofu"
      ... (truncated) ...
    }

  # aws_security_group_rule.allow_http_inbound will be created
  + resource "aws_security_group_rule" "allow_http_inbound" {
      + from_port                = 8080
      + protocol                 = "tcp"
      + to_port                  = 8080
      + type                     = "ingress"
      ... (truncated) ...
    }

Plan: 3 to add, 0 to change, 0 to destroy.
```

Plan cho bạn thấy OpenTofu sẽ làm gì trước khi thực sự thay đổi điều gì, và yêu cầu bạn xác nhận trước khi tiếp tục. Đây là cách tuyệt vời để kiểm tra lại code trước khi thả nó ra thế giới. Output của plan tương tự output của lệnh `diff` trong Unix, Linux và `git`: mọi thứ có dấu cộng (+) sẽ được tạo, có dấu trừ (–) sẽ bị xóa, có cả dấu cộng và trừ sẽ bị thay thế, và có dấu ngã (~) sẽ được sửa tại chỗ. Mỗi lần bạn chạy `apply`, OpenTofu sẽ hiển thị execution plan này; bạn cũng có thể sinh execution plan mà không áp dụng thay đổi nào bằng cách chạy `tofu plan` thay vì `tofu apply`.

Trong output plan ở trên, bạn thấy OpenTofu dự định tạo một EC2 instance, security group và security group rule, đúng là điều bạn muốn. Gõ `yes` rồi nhấn Enter để OpenTofu tiến hành. Khi `apply` hoàn tất, bạn sẽ thấy output log như sau:

```text
Apply complete! Resources: 3 added, 0 changed, 0 destroyed.

Outputs:

instance_id = "i-0a4c593f4c9e645f8"
public_ip = "3.138.110.216"
security_group_id = "sg-087227914c9b3aa1e"
```

Đó là ba output variable, gồm cả địa chỉ public IP trong `public_ip`. Đợi một hai phút cho EC2 instance boot xong, mở `http://<public_ip>:8080`, bạn sẽ thấy:

```text
Hello, World!
```

Chúc mừng, bạn đang dùng công cụ provisioning để quản lý hạ tầng bằng code!

### Ví dụ: Cập nhật và hủy hạ tầng bằng OpenTofu

Một trong những lợi thế lớn của công cụ provisioning là chúng không chỉ hỗ trợ deploy hạ tầng mà còn cập nhật và hủy nó. Ví dụ, giờ bạn đã deploy một EC2 instance qua OpenTofu, hãy sửa cấu hình, chẳng hạn thêm một tag `Test` mới với giá trị `update`, như Ví dụ 2-15.

**Ví dụ 2-15. Cập nhật tag trên EC2 instance (**[***ch2/tofu/ec2-instance/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/ec2-instance/main.tf)**)**

```hcl
resource "aws_instance" "sample_app" {

  # ... (other params omitted) ...

  tags = {
    Name = var.name
    Test = "update"
  }
}
```

Chạy lại lệnh `apply`, bạn sẽ thấy output như sau:

```text
$ tofu apply

aws_security_group.sample_app: Refreshing state...
aws_security_group_rule.allow_http_inbound: Refreshing state...
aws_instance.sample_app: Refreshing state...

OpenTofu will perform the following actions:

  # aws_instance.sample_app will be updated in-place
  ~ resource "aws_instance" "sample_app" {
        id                                   = "i-0738de27643533e98"
      ~ tags                                 = {
            "Name" = "sample-app-tofu"
          + "Test" = "update"
        }
        # (31 unchanged attributes hidden)

        # (8 unchanged blocks hidden)
    }

Plan: 0 to add, 1 to change, 0 to destroy.
```

Mỗi lần bạn chạy OpenTofu, nó ghi lại thông tin về hạ tầng đã tạo trong một *OpenTofu state file*. OpenTofu quản lý state bằng các *backend*; nếu bạn không chỉ định backend, mặc định là dùng *local backend*, lưu state cục bộ trong file *terraform.tfstate* cùng thư mục với module OpenTofu (bạn sẽ thấy cách dùng các backend khác ở Chương 5). File này chứa một định dạng JSON riêng, ghi lại ánh xạ từ các resource OpenTofu trong file cấu hình của bạn tới biểu diễn của chúng trong thế giới thực.

Khi bạn chạy `apply` lần đầu trên module `ec2-instance`, OpenTofu ghi vào state file các ID của EC2 instance, security group, security group rule và mọi resource khác nó đã tạo. Khi chạy `apply` lại, bạn thấy `Refreshing state` trong output log, tức OpenTofu đang tự cập nhật trạng thái mới nhất của thế giới thực. Kết quả là plan bạn thấy chính là phần khác biệt giữa những gì đang được deploy ngoài thực tế và những gì có trong code OpenTofu. Phần diff ở trên cho thấy OpenTofu muốn tạo đúng một tag tên Test, đúng là điều bạn muốn, nên gõ `yes` rồi nhấn Enter, bạn sẽ thấy OpenTofu thực hiện thao tác update, cập nhật EC2 instance với tag mới.

Khi thử nghiệm xong, bạn có thể chạy `tofu destroy` để OpenTofu undeploy mọi thứ đã deploy trước đó:

```text
$ tofu destroy

OpenTofu will perform the following actions:

  # aws_instance.sample_app will be destroyed
  - resource "aws_instance" "sample_app" {
      - ami                                  = "ami-0ee5157dd67ca79fc" -> null
      - associate_public_ip_address          = true -> null
      - id                                   = "i-0738de27643533e98" -> null
      ... (truncated) ...
    }

  # aws_security_group.sample_app will be destroyed
  - resource "aws_security_group" "sample_app" {
      - id                     = "sg-066de0b621838841a" -> null
      ... (truncated) ...
    }

  # aws_security_group_rule.allow_http_inbound will be destroyed
  - resource "aws_security_group_rule" "allow_http_inbound" {
      - from_port              = 8080 -> null
      - protocol               = "tcp" -> null
      - to_port                = 8080 -> null
      ... (truncated) ...
    }

Plan: 0 to add, 0 to change, 3 to destroy.
```

Khi bạn chạy `destroy`, OpenTofu hiển thị một *destroy plan*, cho biết mọi resource nó sắp xóa. Đây là cơ hội cuối để bạn kiểm tra xem mình có thực sự muốn xóa những thứ này trước khi làm. Khỏi phải nói, bạn hiếm khi, nếu không muốn nói là không bao giờ, nên chạy `destroy` trong môi trường production — lệnh `destroy` không có “undo”. Nếu mọi thứ ổn, gõ `yes` rồi nhấn Enter, sau một hai phút, OpenTofu sẽ dọn sạch mọi thứ nó đã deploy.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Bạn deploy nhiều EC2 instance bằng OpenTofu thế nào?
> - Chuyện gì xảy ra nếu bạn terminate một instance rồi chạy lại `apply`?

### Ví dụ: Deploy một EC2 instance bằng OpenTofu module

Một trong những tính năng mạnh hơn của OpenTofu là module *tái sử dụng được*. Trong ngôn ngữ lập trình đa dụng (ví dụ JavaScript, Python, Java), bạn đặt code tái sử dụng trong hàm; trong OpenTofu, bạn đặt code tái sử dụng trong module. Sau đó bạn có thể dùng module đó nhiều lần để dựng nhiều bản sao của cùng một hạ tầng mà không phải copy-paste code.

Cho tới giờ, bạn dùng module `ec2-instance` như một *root module*, là bất kỳ module nào bạn chạy `apply` trực tiếp trên đó. Tuy nhiên, bạn cũng có thể dùng nó như một *reusable module*, là module được thiết kế để được include vào module khác (ví dụ vào các root module khác) nhằm tái sử dụng code.

Hãy thử xem. Trước hết, tạo thư mục *modules* để chứa các reusable module:

```bash
$ cd fundamentals-of-devops
$ mkdir -p ch2/tofu/modules
```

Tiếp theo, chuyển module `ec2-instance` vào thư mục *modules*:

```bash
$ mv ch2/tofu/ec2-instance ch2/tofu/modules/ec2-instance
```

Tạo thư mục *live* để chứa các root module:

```bash
$ mkdir -p ch2/tofu/live
```

Trong thư mục *live*, tạo thư mục mới tên *sample-app*, chứa root module mới mà bạn dùng để deploy ứng dụng mẫu:

```bash
$ mkdir -p ch2/tofu/live/sample-app
$ cd ch2/tofu/live/sample-app
```

Trong thư mục *live/sample-app*, tạo *main.tf* với nội dung như Ví dụ 2-16.

**Ví dụ 2-16. Cách dùng module cơ bản (**[***ch2/tofu/live/sample-app/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app/main.tf)**)**

```hcl
module "sample_app_1" {
  source = "../../modules/ec2-instance"

  name = "sample-app-tofu-1"
}
```

Để dùng một module từ module khác, bạn chỉ cần:

- Một khối `module`.
- Một tham số `source` chứa filepath của module bạn muốn dùng. Code trên đặt `source` là filepath tương đối tới module `ec2-instance` trong thư mục *modules*.
- Nếu module định nghĩa input variable, bạn có thể đặt chúng như tham số bên trong khối `module`. Module `ec2-instance` định nghĩa input variable `name`, được code trên đặt là `sample-app-tofu-1`.

Nếu chạy `apply` trên code này, nó sẽ dùng code của module `ec2-instance` để tạo một EC2 instance. Nhưng cái hay của tái sử dụng code là bạn có thể dùng module nhiều lần, như Ví dụ 2-17.

**Ví dụ 2-17. Dùng một module nhiều lần (**[***ch2/tofu/live/sample-app/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app/main.tf)**)**

```hcl
module "sample_app_1" {
  source = "../../modules/ec2-instance"

  name = "sample-app-tofu-1"
}

module "sample_app_2" {
  source = "../../modules/ec2-instance"

  name = "sample-app-tofu-2"
}
```

Code này có hai khối `module`, nên nếu chạy `apply`, nó sẽ tạo hai EC2 instance, một cái có mọi resource đặt tên `sample-app-tofu-1` và một cái có mọi resource đặt tên `sample-app-tofu-2`. Nếu bạn có ba khối `module`, nó sẽ tạo ba EC2 instance; cứ thế tiếp. Và dĩ nhiên, bạn có thể phối hợp các module khác nhau, include module trong module khác, v.v. Việc module được tái sử dụng hàng chục hay hàng trăm lần trong một công ty là chuyện thường, nên bạn chỉ bỏ công một lần để tạo module đáp ứng nhu cầu công ty, rồi dùng đi dùng lại.

Trước khi chạy `apply`, bạn cần thực hiện hai thay đổi nhỏ. Thứ nhất, chuyển khối `provider` từ module `ec2-instance` (reusable) sang module `sample-app` (root), như Ví dụ 2-18.

**Ví dụ 2-18. Chuyển khối** `provider` **(**[***ch2/tofu/live/sample-app/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app/main.tf)**)**

```hcl
provider "aws" {
  region = "us-east-2"
}

module "sample_app_1" {
  source = "../../modules/ec2-instance"

  name = "sample-app-tofu-1"
}

module "sample_app_2" {
  source = "../../modules/ec2-instance"

  name = "sample-app-tofu-2"
}
```

Reusable module thường không định nghĩa khối `provider`, mà kế thừa cấu hình `provider` từ root module, cho phép người dùng cấu hình provider theo ý thích (ví dụ dùng region, account khác nhau, v.v.). Thứ hai, tạo file *outputs.tf* trong thư mục *sample-app* với nội dung như Ví dụ 2-19.

**Ví dụ 2-19. Proxy output variable (**[***ch2/tofu/live/sample-app/outputs.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app/outputs.tf)**)**

```hcl
output "sample_app_1_public_ip" {
  description = "The public IP of the sample-app-1 instance"
  value       = module.sample_app_1.public_ip
}

output "sample_app_2_public_ip" {
  description = "The public IP of the sample-app-2 instance"
  value       = module.sample_app_2.public_ip
}

output "sample_app_1_instance_id" {
  description = "The ID of the sample-app-1 instance"
  value       = module.sample_app_1.instance_id
}
output "sample_app_2_instance_id" {
  description = "The ID of the sample-app-2 instance"
  value       = module.sample_app_2.instance_id
}
```

Code trên “proxy” các output variable từ module `ec2-instance` bên dưới để bạn thấy được các output đó khi chạy `apply` trên root module `sample-app`. Được rồi, cuối cùng bạn đã sẵn sàng chạy code này:

```bash
$ tofu init
$ tofu apply
```

Khi `apply` hoàn tất, bạn sẽ có hai EC2 instance đang chạy, và output variable hiển thị IP cùng instance ID của chúng. Nếu đợi một hai phút cho các instance boot xong rồi mở `http://<IP>:8080` trong trình duyệt, với `<IP>` là public IP của một trong hai instance, bạn sẽ thấy dòng chữ quen thuộc “Hello, World!”. Khi thử nghiệm xong, chạy `tofu destroy` để dọn sạch mọi thứ.

### Ví dụ: Deploy một EC2 instance bằng OpenTofu Registry module

Còn một mẹo nữa với OpenTofu module: tham số `source` có thể đặt không chỉ là filepath cục bộ mà còn là URL. Ví dụ, [repo code mẫu của sách trên GitHub](https://github.com/brikis98/devops-book) có một module `ec2-instance` gần như giống hệt module `ec2-instance` của bạn. Bạn có thể dùng module trực tiếp từ repo GitHub của sách bằng cách đặt tham số `source` là một URL GitHub, như Ví dụ 2-20.

**Ví dụ 2-20. Đặt** `source` **là một URL GitHub (**[***ch2/tofu/live/sample-app/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app-github/main.tf)**)**

```hcl
module "sample_app_1" {
  source = "github.com/brikis98/devops-book//ch2/tofu/modules/ec2-instance?ref=1.0.0"

  # ... (other params omitted) ...
}
```

Code này đặt `source` là một URL GitHub. Chú ý hai chi tiết:

- **Dấu gạch chéo đôi**: URL `source` cố ý chứa hai dấu gạch chéo (`//`): phần bên trái hai dấu gạch chỉ repo GitHub, phần bên phải chỉ thư mục con trong repo đó.
- **Tham số ref**: Tham số `ref` ở cuối URL chỉ định một Git reference (ví dụ một Git tag) trong repo. Nhờ vậy bạn có thể chỉ định phiên bản module cần dùng.

OpenTofu hỗ trợ không chỉ URL GitHub cho [module source](https://oreil.ly/xJ26p), mà còn URL GitLab, URL Bitbucket, v.v. Một lựa chọn đặc biệt tiện lợi là publish module lên *module registry*, là cách tập trung để chia sẻ, tìm và dùng module. OpenTofu và Terraform mỗi bên đều cung cấp một public registry cho module open source; bạn cũng có thể vận hành private registry trong công ty. Tôi đã publish mọi reusable module trong sách này lên public registry của OpenTofu và Terraform. Các registry này có yêu cầu cụ thể về tên repo và cấu trúc thư mục, nên để publish các reusable module này, tôi phải copy chúng sang một repo khác tên *https://github.com/brikis98/terraform-book-devops*, theo cấu trúc thư mục `modules/<MODULE_NAME>`, cho phép bạn dùng module bằng URL registry dạng `brikis98/devops/book//modules/<MODULE>`. Ví dụ, thay cho URL GitHub ở Ví dụ 2-20, bạn có thể dùng URL `source` tiện hơn ở Ví dụ 2-21.

**Ví dụ 2-21. Đặt** `source` **là một URL registry (**[***ch2/tofu/live/sample-app/main.tf***](https://github.com/brikis98/devops-book/blob/1.0.0/ch2/tofu/live/sample-app-github/main.tf)**)**

```hcl
module "sample_app_1" {
  source  = "brikis98/devops/book//modules/ec2-instance"
  version = "1.0.0"

  # ... (other params omitted) ...
}
```

URL registry ngắn hơn một chút, và cho phép dùng tham số `version` để chỉ định phiên bản, gọn hơn việc nối tham số `ref`, lại hỗ trợ [version constraint](https://oreil.ly/azVId).

Chạy `init` trên code này thêm một lần:

```text
$ tofu init

Initializing the backend...
Initializing modules...
Downloading registry.opentofu.org/brikis98/devops/book 1.0.0 for sample_app_1…
Downloading registry.opentofu.org/brikis98/devops/book 1.0.0 for sample_app_2…

Initializing provider plugins...
```

Lệnh `init` chịu trách nhiệm tải code của provider và code của module, và bạn có thể thấy trong output trên rằng lần này nó đã tải code module từ OpenTofu registry. Nếu giờ chạy `apply`, bạn sẽ nhận đúng hai EC2 instance như trước. Khi thử nghiệm xong, chạy `destroy` để dọn sạch mọi thứ.

Giờ bạn đã thấy sức mạnh của reusable module. Một pattern phổ biến ở nhiều công ty là team Ops định nghĩa và quản lý một thư viện các module OpenTofu tái sử dụng đã được kiểm duyệt (ví dụ một module deploy server, một module deploy database, một module cấu hình networking), còn các team Dev dùng các module này như cách *self-service* để deploy và quản lý hạ tầng mà ứng dụng của họ cần.

Sách này dùng pattern đó ở các chương sau. Thay vì viết từng dòng code từ đầu, bạn có thể dùng module trực tiếp từ repo code mẫu của sách để deploy hạ tầng cần thiết cho mỗi chương.

> **Tự tay thực hành**
>
> Dưới đây là vài bài tập bạn có thể thử ở nhà để tìm hiểu sâu hơn:
>
> - Làm cho module `ec2-instance` của bạn cấu hình được nhiều hơn (ví dụ thêm input variable cho instance type, tên AMI, v.v.).
> - Tìm hiểu cách [*đánh version* cho module của bạn](https://oreil.ly/tP-kM).

### Công cụ provisioning so sánh thế nào

Công cụ provisioning đáp ứng tiêu chí phân loại IaC ở trên ra sao? Hãy xem:

- **CRUD**: Phần lớn công cụ provisioning hỗ trợ đầy đủ cả bốn thao tác CRUD. Ví dụ, bạn vừa thấy OpenTofu tạo một EC2 instance, đọc trạng thái EC2 instance, cập nhật EC2 instance (để thêm tag) và xóa EC2 instance.
- **Scale**: Công cụ provisioning scale rất tốt. Ví dụ, cách tiếp cận self-service nêu ở mục trước — nơi bạn có một thư viện reusable module do team Ops quản lý và team Dev dùng để deploy hạ tầng cần thiết — có thể scale tới hàng nghìn developer và hàng chục nghìn resource.
- **Deployment strategy**: Công cụ provisioning thường cho phép bạn dùng bất kỳ deployment strategy nào mà hạ tầng bên dưới hỗ trợ. Ví dụ, OpenTofu cho phép dùng *instance refresh* để thực hiện rolling deployment không downtime cho các nhóm server trên AWS; bạn sẽ thử ví dụ này ở Chương 3.
- **Idempotency**: Trong khi phần lớn ad hoc script mang tính *procedural* (thủ tục), chỉ định từng bước để đạt trạng thái cuối mong muốn, phần lớn công cụ provisioning mang tính *declarative* (khai báo): bạn chỉ định trạng thái cuối mong muốn, và công cụ provisioning tự tìm cách đưa bạn từ trạng thái hiện tại tới đó. Kết quả là phần lớn công cụ provisioning idempotent ngay từ thiết kế.
- **Tính nhất quán**: Phần lớn công cụ provisioning áp đặt cấu trúc nhất quán, dễ đoán cho code, gồm tài liệu, bố cục file, tham số đặt tên rõ ràng, v.v.
- **Độ dài dòng**: Bản chất declarative và DSL riêng của công cụ provisioning thường cho ra code súc tích, nhất là khi xét rằng code đó sẵn có mọi thao tác CRUD, deployment strategy, scale và idempotency. Code OpenTofu deploy một EC2 instance dài khoảng một nửa code Bash, dù làm được nhiều hơn đáng kể.

Công cụ provisioning nên là lựa chọn đầu tiên để quản lý hạ tầng. Hơn nữa, nhiều công cụ provisioning có thể quản lý không chỉ hạ tầng truyền thống (ví dụ server), mà còn nhiều khía cạnh khác của software delivery. Ví dụ, bạn có thể dùng OpenTofu để quản lý hệ thống version control (ví dụ dùng GitHub provider), metric (ví dụ dùng Grafana provider) và lịch on-call (ví dụ dùng PagerDuty provider), buộc tất cả lại với nhau bằng code.

> **Điểm cốt lõi 4**
>
> Công cụ provisioning rất tuyệt để deploy và quản lý server cùng hạ tầng.

Dù suốt chương này tôi so sánh các công cụ IaC với nhau, thực tế là có lẽ bạn sẽ cần dùng nhiều công cụ IaC cùng nhau, như bàn ở mục tiếp theo.

## Kết hợp nhiều công cụ IaC

Mỗi công cụ bạn thấy trong chương này đều có điểm mạnh và điểm yếu. Không công cụ nào làm được tất cả, nên trong phần lớn tình huống thực tế, bạn sẽ cần nhiều công cụ.

> **Điểm cốt lõi 5**
>
> Bạn thường cần dùng nhiều công cụ IaC cùng nhau để quản lý hạ tầng.

Mục này trình bày vài cách phổ biến để kết hợp công cụ.

### Provisioning kết hợp configuration management

Ví dụ: OpenTofu và Ansible. Bạn dùng OpenTofu để deploy hạ tầng bên dưới, gồm network topology, data store, load balancer và server, rồi dùng Ansible để deploy ứng dụng lên các server đó, như minh họa ở Hình 2-2.

![Hình 2-2. OpenTofu deploy hạ tầng, gồm cả server, và Ansible deploy ứng dụng lên các server đó](images/02-how-to-manage-your-infrastructure-as-code/fig-02.png)

*Hình 2-2. OpenTofu deploy hạ tầng, gồm cả server, và Ansible deploy ứng dụng lên các server đó*

Đây là cách dễ để bắt đầu, và có nhiều cách để Ansible và OpenTofu phối hợp (ví dụ OpenTofu thêm tag vào server, và Ansible dùng inventory plugin để tự phát hiện các server có tag đó). Nhược điểm chính là dùng Ansible thường đồng nghĩa với mutable infrastructure thay vì immutable, nên khi codebase, hạ tầng và đội ngũ lớn lên, việc bảo trì và debug có thể khó khăn hơn.

### Provisioning kết hợp server templating

Ví dụ: OpenTofu và Packer. Bạn dùng Packer để đóng gói ứng dụng thành VM image, rồi dùng OpenTofu để deploy hạ tầng, gồm cả các server chạy những VM image này, như Hình 2-3.

![Hình 2-3. OpenTofu deploy hạ tầng, gồm cả server, và Packer tạo các VM chạy trên những server đó](images/02-how-to-manage-your-infrastructure-as-code/fig-03.png)

*Hình 2-3. OpenTofu deploy hạ tầng, gồm cả server, và Packer tạo các VM chạy trên những server đó*

Đây cũng là cách dễ để bắt đầu. Thực ra, bạn đã có dịp thử tổ hợp này ở đầu chương. Hơn nữa, đây là cách tiếp cận immutable infrastructure, giúp bảo trì dễ hơn. Nhược điểm chính là VM có thể mất nhiều thời gian để build và deploy, làm chậm tốc độ lặp.

### Provisioning kết hợp server templating và orchestration

Ví dụ: OpenTofu, Packer, Docker và Kubernetes. Bạn dùng Packer để tạo một VM image đã cài Docker và Kubernetes. Bạn dùng OpenTofu để deploy hạ tầng, gồm cả các server chạy VM image này. Khi các server boot lên, chúng hợp thành một Kubernetes cluster mà bạn dùng để chạy các ứng dụng đã Docker hóa. Toàn bộ được minh họa ở Hình 2-4.

![Hình 2-4. OpenTofu deploy hạ tầng, gồm cả server; Packer tạo các VM chạy trên những server đó; và Kubernetes quản lý các VM đó như một cluster để chạy Docker container](images/02-how-to-manage-your-infrastructure-as-code/fig-04.png)

*Hình 2-4. OpenTofu deploy hạ tầng, gồm cả server; Packer tạo các VM chạy trên những server đó; và Kubernetes quản lý các VM đó như một cluster để chạy Docker container*

Bạn sẽ được thử điều này ở Chương 3. Ưu điểm của cách này là bạn có sức mạnh của một công cụ IaC (OpenTofu) để quản lý hạ tầng, sức mạnh của server templating (Docker) để cấu hình server (build nhanh và có thể chạy image trên máy cục bộ), và sức mạnh của một công cụ orchestration (Kubernetes) để quản lý ứng dụng (gồm scheduling, auto healing, auto scaling và giao tiếp giữa các service). Nhược điểm là độ phức tạp tăng thêm, cả về hạ tầng phải vận hành thêm (Kubernetes cluster) lẫn vài tầng trừu tượng bổ sung (Kubernetes, Docker, Packer) phải học, quản lý và debug.

## Áp dụng IaC

Ở đầu chương, bạn đã nghe về mọi lợi ích của IaC (gồm self-service, tốc độ và an toàn, tái sử dụng code), nhưng điều quan trọng là hiểu rằng áp dụng IaC cũng có chi phí đáng kể. Thành viên trong nhóm không chỉ phải học công cụ và kỹ thuật mới mà còn phải làm quen với một cách làm việc hoàn toàn mới. Đây là sự chuyển dịch lớn: từ cách làm sysadmin kiểu cũ, suốt ngày quản lý hạ tầng thủ công và trực tiếp (ví dụ kết nối tới server rồi sửa cấu hình), sang cách làm DevOps mới, suốt ngày viết code và thay đổi một cách gián tiếp (ví dụ viết code rồi để quy trình tự động áp dụng thay đổi).

> **Điểm cốt lõi 6**
>
> Áp dụng IaC đòi hỏi nhiều hơn việc chỉ đưa vào một công cụ hay công nghệ mới; nó còn đòi hỏi thay đổi văn hóa và quy trình của cả nhóm.

Thay đổi văn hóa và quy trình là một công việc lớn, nhất là ở công ty lớn. Vì văn hóa và quy trình của mỗi nhóm khác nhau, không có cách làm nào phù hợp cho tất cả. Dưới đây là vài mẹo hữu ích trong phần lớn tình huống:

- **Điều chỉnh kiến trúc và quy trình theo nhu cầu của bạn**: Tác giả một cuốn sách về DevOps mà nói điều này có lẽ hơi “dị giáo”, nhưng không phải nhóm nào cũng cần IaC. Áp dụng IaC có chi phí tương đối cao, và dù nó sinh lợi trong một số tình huống, ở tình huống khác thì không. Ví dụ, nếu nhóm bạn dành toàn bộ thời gian xử lý bug và sự cố phát sinh từ quy trình deployment thủ công, ưu tiên IaC có thể hợp lý. Nhưng nếu bạn ở một startup tí hon nơi một người quản được toàn bộ hạ tầng, hoặc đang làm một prototype có thể bị bỏ sau vài tháng, quản lý hạ tầng bằng tay có thể là lựa chọn đúng. Đừng áp dụng IaC (hay bất kỳ thực hành nào) chỉ vì đọc đâu đó rằng đó là “best practice”. Như đã học ở Chương 1, không có một best practice duy nhất; bạn cần điều chỉnh kiến trúc và quy trình theo nhu cầu công ty.
- **Làm từng bước**: Ngay cả khi bạn ưu tiên áp dụng IaC (hay thực hành nào khác), đừng cố làm tất cả trong một bước khổng lồ. Thay vào đó, hãy áp dụng mọi thực hành mới theo từng bước, như đã học ở Chương 1: chia công việc thành các bước nhỏ, mỗi bước tự thân mang lại giá trị. Ví dụ, đừng cố làm một dự án khổng lồ nhằm chuyển toàn bộ hạ tầng sang IaC bằng cách viết hàng chục nghìn dòng code. Thay vào đó, dùng quy trình lặp: xác định phần hạ tầng nhiều vấn đề nhất (ví dụ phần gây nhiều bug và sự cố nhất), sửa các vấn đề ở phần đó (có thể bằng cách chuyển phần đó sang IaC), rồi lặp lại.
- **Cho nhóm thời gian để học**: Nếu muốn nhóm áp dụng IaC, bạn phải sẵn sàng dành đủ thời gian và nguồn lực cho việc đó. Nếu nhóm không có thời gian và nguồn lực cần thiết, cuộc chuyển đổi sang IaC của bạn nhiều khả năng sẽ thất bại. Một tình huống tôi thấy nhiều lần là không ai trong nhóm biết dùng IaC đúng cách, nên rốt cuộc bạn có một mớ code lộn xộn, đầy bug, không bảo trì nổi, gây nhiều vấn đề hơn là giải quyết. Một tình huống phổ biến khác là một phần nhóm biết làm IaC đúng cách và viết hàng nghìn dòng code tuyệt đẹp, nhưng phần còn lại không biết dùng, nên tiếp tục thay đổi thủ công, làm mất hiệu lực phần lớn lợi ích của IaC. Nếu quyết định ưu tiên IaC, tôi khuyên bạn (a) làm cho mọi người cùng đồng thuận, (b) cung cấp tài nguyên học tập như lớp học, tài liệu, video hướng dẫn và dĩ nhiên cả cuốn sách này, và (c) dành đủ thời gian chuyên biệt cho các thành viên bắt kịp *trước khi* bạn dùng IaC khắp nơi.
- **Đưa đúng người vào nhóm**: Muốn dùng được IaC, bạn phải học viết code. Thực tế, như đã thấy ở đầu chương, một chuyển dịch then chốt của DevOps hiện đại là quản lý ngày càng nhiều thứ dưới dạng code, nên khi công ty áp dụng thêm các thực hành DevOps, kỹ năng viết code vững càng quan trọng. Nếu nhóm có người chưa mạnh về code, hãy nhận thức rằng một số người sẽ nâng cấp được (khi có đủ thời gian và nguồn lực, như ở ý trên), nhưng một số thì không, nghĩa là bạn có thể phải tuyển thêm developer có kỹ năng viết code cho nhóm.

## Kết luận

Giờ bạn đã hiểu cách quản lý hạ tầng bằng code. Thay vì click qua lại trên web UI, vốn tẻ nhạt và dễ sai, bạn có thể tự động hóa quy trình, làm cho nó nhanh và đáng tin cậy hơn. Hơn nữa, trong khi deployment thủ công luôn đòi ai đó trong công ty phải làm việc vặt, với IaC bạn có thể tái sử dụng code do người khác viết. Ví dụ khi học, bạn có thể tái sử dụng code từ [repo code mẫu của sách trên GitHub](https://github.com/brikis98/devops-book), còn trong production, bạn có thể tái sử dụng code từ các bộ sưu tập như Ansible Galaxy, Docker Hub, OpenTofu Registry và Gruntwork Infrastructure as Code Library ([danh sách đầy đủ](https://oreil.ly/nKUvY)).

Để giúp bạn chọn công cụ IaC, đây là sáu điểm cốt lõi của chương:

- Ad hoc script rất tuyệt cho các tác vụ nhỏ, làm một lần, nhưng không phải để quản lý toàn bộ hạ tầng bằng code.
- Công cụ configuration management rất tuyệt để quản lý cấu hình server, nhưng không phải để deploy chính các server hay hạ tầng khác.
- Công cụ server templating rất tuyệt để quản lý cấu hình server theo các thực hành immutable infrastructure.
- Công cụ provisioning rất tuyệt để deploy và quản lý server cùng hạ tầng.
- Bạn thường cần dùng nhiều công cụ IaC cùng nhau để quản lý hạ tầng.
- Áp dụng IaC đòi hỏi nhiều hơn việc chỉ đưa vào một công cụ hay công nghệ mới; nó còn đòi hỏi thay đổi văn hóa và quy trình của cả nhóm.

Nếu việc bạn làm là provision hạ tầng, có lẽ bạn muốn dùng công cụ provisioning. Nếu việc bạn làm là cấu hình server, có lẽ bạn muốn dùng công cụ server templating hoặc configuration management. Và vì phần lớn hệ thống software delivery thực tế đòi hỏi bạn làm nhiều việc, rất có thể bạn sẽ phải kết hợp vài công cụ (ví dụ provisioning cộng server templating).

Cũng đáng nhớ rằng ngay trong một nhóm IaC cũng rất đa dạng; ví dụ, có khác biệt lớn giữa Ansible và Chef trong nhóm configuration management, và giữa OpenTofu và CloudFormation trong nhóm công cụ provisioning. Để phân tích chi tiết hơn, hãy xem [bài so sánh Chef, Puppet, Ansible, Pulumi, CloudFormation và Terraform/OpenTofu](https://oreil.ly/-V3KU).

> **Tìm hiểu sâu hơn về OpenTofu/Terraform**
>
> Nhiều ví dụ trong phần còn lại của sách liên quan tới provision hạ tầng bằng OpenTofu, nên bạn có thể muốn làm quen kỹ hơn với bộ công cụ này. Cách tốt nhất — xin lỗi vì hơi tự quảng cáo — là tìm đọc cuốn sách khác của tôi, [*Terraform: Up & Running*](https://terraformupandrunning.com/) (O’Reilly).

Dùng được code để chạy một server là lợi thế rất lớn so với quản lý thủ công, nhưng một server đơn lẻ cũng là single point of failure. Nếu nó crash thì sao? Nếu tải vượt quá sức chứa của một server thì sao? Làm sao triển khai thay đổi mà không downtime? Những chủ đề này đưa ta vào lĩnh vực công cụ orchestration và quản lý ứng dụng, trọng tâm của Chương 3.

**Chú thích**

[1] Đây là nguồn gốc của thuật ngữ *bus factor*. Bus factor của nhóm là số người bạn có thể mất (ví dụ vì bị xe buýt tông, hoặc điều gì đó ít kịch tính hơn, như đổi việc) trước khi không còn vận hành được công việc kinh doanh. Bạn không bao giờ muốn bus factor bằng 1.

[2] Lưu ý rằng với Chef và Puppet, dùng management server là cách làm đúng thành ngữ, còn với Ansible, cách đúng thành ngữ là dùng trực tiếp Ansible client (ví dụ từ máy của bạn), và Automation Controller là một add-on trả phí, không bắt buộc.

[3] Vài công nghệ virtualization mới xuất hiện trong những năm gần đây, gồm Firecracker và V8 isolate ([danh sách đầy đủ](https://oreil.ly/68P5u)), đưa ra các trade-off khác về bảo mật và overhead. Khi các công nghệ này trưởng thành, chúng có thể đáng để tìm hiểu sâu hơn.

[4] Trên phần lớn hệ điều hành hiện đại, code chạy trong một trong hai “không gian”: *kernel space* hoặc *user space*. Code chạy trong kernel space có quyền truy cập trực tiếp, không hạn chế vào toàn bộ phần cứng. Không có hạn chế bảo mật (tức bạn có thể thực thi bất kỳ lệnh CPU nào, truy cập bất kỳ phần nào của ổ cứng, ghi vào bất kỳ địa chỉ nào trong bộ nhớ) hay hạn chế an toàn (ví dụ một crash trong kernel space thường làm sập cả máy), nên kernel space thường chỉ dành cho những chức năng cấp thấp nhất, được tin cậy nhất của OS (thường gọi là *kernel*). Code chạy trong user space không có quyền truy cập trực tiếp vào phần cứng mà phải dùng các API do OS kernel cung cấp. Các API này có thể áp đặt hạn chế bảo mật (ví dụ quyền người dùng) và an toàn (ví dụ crash trong một ứng dụng user space thường chỉ ảnh hưởng ứng dụng đó), nên gần như mọi code ứng dụng đều chạy trong user space.

[5] Theo quy tắc chung, container cung cấp mức cô lập đủ tốt để ngăn các ứng dụng của chính bạn vô tình cản trở lẫn nhau, nhưng nếu bạn cần chạy ứng dụng của bên thứ ba (ví dụ bạn đang xây cloud provider của riêng mình) có thể cố ý thực hiện hành vi độc hại, bạn sẽ muốn những đảm bảo cô lập cao hơn của VM.

[6] OpenTofu là một [fork open source của Terraform](https://oreil.ly/huS-t), được tạo ra sau khi Terraform rời bỏ giấy phép open source. Tôi thích dùng công cụ open source bất cứ khi nào có thể, nên sách này dùng OpenTofu cho code ví dụ, nhưng phần lớn ví dụ cũng chạy được với Terraform.
