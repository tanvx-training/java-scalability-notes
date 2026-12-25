// Đáp án mẫu cho câu tự kiểm — track Fundamentals of DevOps and Software Delivery (Yevgeniy Brikman, O'Reilly).
// Khoá = id mục bài học. a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "do-w1-1": {
    a: "`localhost` là hostname trỏ tới loopback network interface, bỏ qua mọi network interface thật nên chỉ chính máy đó truy cập được. Máy cá nhân thua server ở security (nhiều phần mềm thừa, không hardened), availability (có thể tắt bất cứ lúc nào, không có nguồn dự phòng), performance (còn phải chạy việc khác) và collaboration (đồng nghiệp không có và không nên có quyền vào máy bạn).",
    k: [
      "localhost trỏ tới loopback interface nên chỉ máy đó truy cập được",
      "Server được hardened và thiết kế chạy liên tục, có nguồn dự phòng",
      "Máy cá nhân dùng cho nhiều việc khác và không phù hợp cho cả nhóm cùng truy cập",
    ],
  },
  "do-w1-2": {
    a: "Dấu `&` chạy ứng dụng ở background để không chặn user data script kết thúc, còn `nohup` giữ ứng dụng chạy tiếp sau khi script thoát và phiên terminal kết thúc. Chưa đủ cho production vì không có gì khởi động lại ứng dụng khi nó crash hoặc server reboot (cần process supervisor). Ngoài ra ứng dụng còn chạy bằng root, nghe port 80, chỉ dùng một CPU core ở development mode, và user data bị giới hạn 16 KB.",
    k: [
      "& đưa tiến trình ra background, nohup giữ nó sống sau khi script thoát",
      "Không có process supervisor để khởi động lại khi crash hoặc reboot",
      "Còn các vấn đề root user, port 80, giới hạn 16 KB, một CPU core",
    ],
  },
  "do-w1-3": {
    a: "Nên bắt đầu trên cloud, cụ thể là PaaS: startup chạy đua với thời gian, PaaS đưa ứng dụng lên trong vài phút và nhu cầu scalability, availability, security, compliance ban đầu rất thấp. Họ chuyển sang IaaS khi giá PaaS quá đắt do tải lớn hoặc loại kiến trúc bị giới hạn, khi công ty lớn lên và cần governance, kiểm soát truy cập, khi cần cam kết uptime và khả năng debug cao hơn, hoặc khi yêu cầu security và compliance vượt quá PaaS.",
    k: [
      "Bắt đầu bằng PaaS trên cloud để nhanh và tốn ít công delivery",
      "Tải lớn hoặc quy mô công ty làm PaaS quá đắt hoặc thiếu kiểm soát truy cập",
      "Yêu cầu availability, security, compliance cao hơn buộc chuyển sang IaaS",
    ],
  },
  "do-w1-4": {
    a: "False incrementalism là chia dự án thành các bước nhỏ nhưng chỉ khi mọi bước xong mới có giá trị, như thiết kế lại UI, viết lại backend rồi di chuyển dữ liệu mà không launch được gì giữa chừng; nếu bị hủy thì mất trắng. Incremental đúng nghĩa là mỗi bước tự mang lại giá trị kể cả khi các bước sau không xảy ra, ví dụ tìm một nhóm đang gặp khó, di chuyển riêng nhóm đó, lấy thắng lợi nhanh rồi làm tiếp.",
    k: [
      "Bước nhỏ nhưng giá trị chỉ có khi mọi bước hoàn tất là giả",
      "Mỗi bước phải đáng làm kể cả khi dự án bị hủy sau đó",
      "Giải từng vấn đề cụ thể, ví dụ di chuyển một nhóm trước",
    ],
  },
  "do-w2-1": {
    a: "Script không biết đọc trạng thái hiện tại nên lại cố tạo security group và EC2 instance mới từ đầu. Lệnh tạo security group sẽ lỗi vì không thể có hai security group trùng tên `sample-app`, và `set -e` làm script dừng. Tính chất thiếu là idempotency: chạy lại nhiều lần phải cho cùng hiệu quả như chạy một lần. Đây cũng là hệ quả của việc script chỉ xử lý thao tác create trong CRUD.",
    k: [
      "Script cố tạo lại từ đầu vì không đọc được trạng thái hiện tại",
      "Trùng tên security group gây lỗi",
      "Thiếu idempotency và các thao tác read, update, delete",
    ],
  },
  "do-w2-2": {
    a: "Task `yum` chỉ cài phần mềm khi chưa được cài nên chạy bao nhiêu lần cũng cho cùng kết quả. Task `shell` chạy nguyên lệnh bạn đưa: `nohup node app.js &` khởi động thêm một process, gặp xung đột port 8080 với process đang chạy. Với mutable infrastructure, server sống lâu bị cập nhật nhiều lần nên tích lũy lịch sử riêng (configuration drift), khác nhau một cách tinh vi, khó suy luận và khó tái hiện lỗi.",
    k: [
      "yum kiểm tra trạng thái trước nên idempotent",
      "shell chạy lại lệnh node gây xung đột port",
      "Configuration drift làm server khác nhau dần và khó debug",
    ],
  },
  "do-w2-3": {
    a: "Server templating phục vụ immutable infrastructure: muốn thay đổi thì tạo image mới và deploy lên server mới, không sửa server hay image cũ, nên không cần read, update, delete (công cụ deploy image mới cần đủ CRUD). Container dùng chung OS kernel và phần cứng của host, nhờ vậy boot trong vài mili giây và gần như không có overhead CPU, bộ nhớ, nhưng khó đạt mức cô lập và bảo mật như VM.",
    k: [
      "Thay đổi bằng cách build image mới, không sửa cái đã deploy",
      "Container dùng chung kernel và phần cứng nên gần như không overhead",
      "Đổi lại cô lập và bảo mật kém hơn VM",
    ],
  },
  "do-w2-4": {
    a: "State file (mặc định `terraform.tfstate` với local backend) ghi ánh xạ giữa resource trong code và đối tượng thật cùng ID của chúng. Nhờ vậy mỗi lần apply OpenTofu refresh trạng thái, chỉ thực hiện phần khác biệt: cập nhật tại chỗ, hoặc destroy đúng những gì đã tạo, thay vì tạo lại từ đầu. Reusable module không khai báo `provider` mà kế thừa từ root module, để người dùng tự cấu hình region, account theo ý.",
    k: [
      "State ánh xạ resource trong code với đối tượng thật",
      "Nhờ đó tính được diff để update hoặc destroy đúng thứ đã tạo",
      "Root module cấu hình provider để tái sử dụng module ở region, account khác",
    ],
  },
  "do-w3-1": {
    a: "Một replica duy nhất là single point of failure: gián đoạn có thể đến từ phần cứng (server chết), phần mềm (bug làm ứng dụng crash) hoặc tải (vượt sức chứa của một server). Scheduling là quyết định, với mỗi deployment, ứng dụng nào chạy trên server nào sao cho đủ CPU, bộ nhớ, đĩa. Có công cụ để bạn làm thủ công, có công cụ có scheduler tự động, thường dùng một dạng thuật toán bin packing.",
    k: [
      "Sự cố phần cứng, sự cố phần mềm và quá tải",
      "Scheduling chọn server cho ứng dụng và bảo đảm đủ tài nguyên",
      "Scheduler tự động thường dùng bin packing",
    ],
  },
  "do-w3-2": {
    a: "Với `serial: 1`, Ansible cập nhật từng server một, nên luôn có hai server tiếp tục phục vụ traffic trong khi server còn lại được cập nhật. `max_fail_percentage: 30` bảo Ansible hủy deployment nếu tỷ lệ server lỗi vượt quá 30%. Với ba server, chỉ một server lỗi đã là khoảng 33%, nên deployment bị hủy ngay và bản cập nhật hỏng không bao giờ làm mất quá một server.",
    k: [
      "Cập nhật từng server nên còn hai server phục vụ",
      "Một server lỗi trên ba đã vượt 30% nên deployment bị hủy",
      "Không mất quá một server vì bản cập nhật hỏng",
    ],
  },
  "do-w3-3": {
    a: "ALB gửi cho mỗi server một health check mỗi 30 giây trên port ứng dụng và chỉ coi server là healthy, tức mới route traffic tới, nếu nó trả về 200 OK. Đặt `target_group_arns` làm ASG tự đăng ký mọi instance với ALB, kể cả instance tạo sau do deployment, auto healing hay auto scaling; đồng thời ASG dùng ALB cho health check, nên auto healing xử lý cả sự cố phần mềm chứ không chỉ phần cứng.",
    k: [
      "Health check mỗi 30 giây, healthy khi trả về 200 OK",
      "ASG tự đăng ký các instance với ALB",
      "Auto healing dựa trên ALB nên bắt được cả lỗi ứng dụng",
    ],
  },
  "do-w3-4": {
    a: "Với `max_healthy_percentage` 200, cluster được tăng tối đa gấp đôi, tức sáu instance gồm ba cũ và ba mới. Vì `min_healthy_percentage` là 100, số instance khỏe không bao giờ xuống dưới ba. Instance cũ chỉ bị undeploy khi instance mới đã qua health check của ALB. Nếu instance mới không qua, `auto_rollback` tự đưa cluster về trạng thái hoạt động trước đó.",
    k: [
      "Tối đa sáu instance, ba cũ và ba mới",
      "Không bao giờ ít hơn ba instance khỏe",
      "Chỉ gỡ instance cũ sau khi instance mới qua health check, lỗi thì rollback",
    ],
  },
  "do-w4-1": {
    a: "Container được cô lập với host cả filesystem lẫn networking, nên ứng dụng chỉ đang lắng nghe trên port 8080 bên trong container. Muốn truy cập từ host phải forward port bằng cờ `-p 8080:8080` khi `docker run`; `EXPOSE` chỉ cho người dùng image biết nên forward port nào. Dòng `USER node` tăng bảo mật: ứng dụng chạy bằng user `node` có sẵn trong image chính thức thay vì `root`.",
    k: [
      "Networking của container cô lập với host",
      "Cần cờ -p để forward port, EXPOSE chỉ để khai báo",
      "USER node để không chạy bằng root",
    ],
  },
  "do-w4-2": {
    a: "Deployment tìm Pod qua `selector`: `matchLabels` phải khớp label đặt trong metadata của Pod template (`app: sample-app-pods`), và Service cũng dùng label đó để chia traffic. `docker build` mặc định build cho kiến trúc CPU của máy đang build, nên Mac dòng M cho image `arm64`, còn worker node `t2.micro` là `amd64`. Cần dùng `docker buildx` với `--platform=linux/amd64,linux/arm64`.",
    k: [
      "selector matchLabels khớp label của Pod template",
      "Mac ARM build ra arm64 còn worker node là amd64",
      "Dùng docker buildx build đa kiến trúc rồi push lên ECR",
    ],
  },
  "do-w4-3": {
    a: "Cold start xảy ra ở lần chạy đầu, lần chạy đầu sau một thời gian rảnh, hoặc sau một đợt traffic tăng mạnh, khi provider phải tải và khởi động deployment package, có thể thêm tới vài giây. Về giá, các cách khác thường thuê phần cứng theo giờ dù ngồi không, còn FaaS tính theo mức dùng: không dùng thì không trả (scale to zero), và code nhanh hơn 10% thì chi phí giảm khoảng 10%.",
    k: [
      "Lần đầu, sau khi rảnh, hoặc khi traffic tăng vọt",
      "Trả theo mức dùng, không dùng thì không trả",
      "Code chạy nhanh hơn thì chi phí giảm gần tương ứng",
    ],
  },
  "do-w4-4": {
    a: "Theo Bảng 3-2, container orchestration bị xếp Kém ở bảo trì (phải lo server, K8s cluster và container) và ở độ dễ học; debugging và performance tuning chỉ ở mức Trung bình vì abstraction phức tạp và noisy neighbor nặng hơn. Tác vụ chạy lâu là điểm yếu của serverless orchestration, xếp Kém, trong khi server, VM và container orchestration đều Xuất sắc.",
    k: [
      "Container orchestration Kém ở bảo trì và độ dễ học",
      "Debugging và performance tuning chỉ Trung bình",
      "Serverless không hợp với tác vụ chạy lâu",
    ],
  },
  "do-w5-1": {
    a: "Commit message tốt gồm dòng tóm tắt ngắn, dưới 50 ký tự, và với thay đổi không nhỏ nhặt thì thêm một dòng trống rồi bối cảnh, tập trung vào cái gì và vì sao hơn là làm thế nào. Branch protection có thể bắt mọi thay đổi lên `main` đi qua PR, được ít nhất n developer khác review và qua các kiểm tra như security scan. Vì vậy kẻ chiếm một tài khoản vẫn không merge được code vào `main` mà không qua soi xét.",
    k: [
      "Tóm tắt dưới 50 ký tự cộng bối cảnh cái gì và vì sao",
      "Bắt buộc PR, review của người khác và kiểm tra trước khi merge",
      "Một tài khoản bị chiếm không tự merge được vào main",
    ],
  },
  "do-w5-2": {
    a: "Caret range `^4.19.2` cho phép cài bất kỳ phiên bản Express nào từ 4.19.2 trở lên trong dòng 4, như 4.20.0, nhưng không cho 5.0.0. `npm ci` thực hiện clean install: xóa dependency đã cài rồi cài lại từ đầu theo `package-lock.json`, và báo lỗi nếu `package.json` không khớp lock file. Nó dành cho môi trường tự động, nơi bạn muốn build reproducible.",
    k: [
      "Cho 4.19.2 trở lên, không cho 5.0.0",
      "npm ci cài sạch đúng theo lock file",
      "npm ci báo lỗi khi package.json và lock file lệch nhau",
    ],
  },
  "do-w5-3": {
    a: "Endpoint chèn thẳng tham số do người dùng nhập vào response, nên một thẻ `<script>` được URL encode sẽ được trình duyệt thực thi: đây là injection kiểu cross-site scripting (XSS). Cách sửa là sanitize input. Khi chuyển sang render template EJS, cú pháp `<%= name %>` tự escape các ký tự HTML như dấu ngoặc nhọn, nên đoạn script chỉ hiện ra như văn bản và test mong đợi HTML đã escape sẽ qua.",
    k: [
      "Lỗ hổng XSS do đưa input người dùng vào response",
      "Cú pháp <%= %> của EJS tự escape ký tự HTML",
      "Viết test thất bại trước rồi sửa cho qua",
    ],
  },
  "do-w5-4": {
    a: "Đáy kim tự tháp là các loại test viết nhanh, chạy nhanh và ổn định: compiler, static analysis, plan test, policy test và unit test; phía trên là ít integration test hơn, đỉnh là ít E2E và performance test nhất. Mức đầu tư được cân nhắc theo chi phí của bug, khả năng xảy ra bug, chi phí testing, và chi phí của việc không có test, tức là nỗi sợ khiến cả đội không dám thay đổi.",
    k: [
      "Đáy là compiler, static analysis, plan, policy và unit test",
      "Càng lên cao càng đắt, mong manh và chậm",
      "Chi phí bug, khả năng bug, chi phí test và chi phí không có test",
    ],
  },
  "do-w6-1": {
    a: "Giá trị mặc định của mọi feature toggle là tắt, nên code mới được bọc trong câu kiểm tra toggle không ảnh hưởng tới developer khác hay người dùng, miễn là hợp lệ cú pháp, điều mà automated test kiểm được. Branch by abstraction bắt đầu bằng việc đưa một abstraction nằm giữa các module và thư viện cũ, bên dưới vẫn dùng thư viện cũ nên hành vi không đổi; sau đó chuyển dần module, rồi đổi sang thư viện mới và bỏ cái cũ.",
    k: [
      "Toggle mặc định tắt nên code dở dang không tới người dùng",
      "Thêm abstraction bọc thư viện cũ, hành vi giữ nguyên",
      "Chuyển dần qua nhiều commit rồi mới bỏ thư viện cũ",
    ],
  },
  "do-w6-2": {
    a: "Thứ nhất, credential được provision tự động nên không phải copy và paste thủ công. Thứ hai, credential là short-lived, hết hạn sau khoảng thời gian cấu hình được, ví dụ một giờ, nên bị lộ thì kẻ xấu có ít thời gian khai thác. Test hạ tầng deploy resource thật; nếu tên bị hardcode, nhiều lần chạy đồng thời sẽ lỗi trùng tên, nên workflow đặt `TF_VAR_name` kèm `github.run_id` để mỗi lần chạy có namespace riêng.",
    k: [
      "Không phải copy credential thủ công",
      "Credential ngắn hạn tự hết hạn",
      "Tên duy nhất tránh trùng resource khi test chạy song song",
    ],
  },
  "do-w6-3": {
    a: "Với stateful app mà mỗi replica giữ dữ liệu riêng trên đĩa, rolling deployment có thay thế thường là cách nên dùng: tắt một replica v1 rồi khởi động v2 với ổ cứng của nó, lặp lại đến hết. Rolling không thay thế và blue-green đều được xếp Kém cho stateful app. Feature toggle tách deployment khỏi release: code mới được deploy ở trạng thái tắt, sau đó mới bật dần cho người dùng, và có thể tắt lại mà không cần deploy code.",
    k: [
      "Rolling có thay thế cho stateful app",
      "Tách deployment khỏi release",
      "Có thể ramp dần hoặc tắt tính năng mà không deploy lại",
    ],
  },
  "do-w6-4": {
    a: "`plan` chạy trên bất kỳ branch nào ngay khi mở PR, có thể trước khi ai kịp review, nên role của nó chỉ có quyền đọc, đủ để xem thay đổi mà không sửa được gì. Nếu dùng chung quyền ghi, kẻ xấu mở PR là thay đổi được hạ tầng, bỏ qua mọi review và phê duyệt. `apply` cần quyền ghi nên chỉ được assume từ `main`, tức chỉ code đã được review và merge mới được deploy.",
    k: [
      "plan chạy trước khi review nên chỉ được đọc",
      "Quyền ghi chỉ dành cho code đã merge vào main",
      "Ngăn PR độc hại đi vòng qua review",
    ],
  },
  "do-w7-1": {
    a: "Sáu mức từ thấp tới cao là logical environment, server riêng, network riêng, tài khoản riêng, data center riêng trong cùng khu vực, và data center ở nhiều khu vực địa lý. Càng đi lên, các environment càng cô lập và càng chịu lỗi tốt, đổi lại chi phí thiết lập, bảo trì và trả tiền cũng tăng theo đúng thứ tự đó. Chỉ data center ở nhiều region mới giảm được latency tới người dùng và cho phép tuân thủ luật địa phương, nhưng có thể phải thiết kế lại kiến trúc.",
    k: [
      "Thang từ logical, server, network, tài khoản tới data center cùng vùng và nhiều vùng",
      "Cô lập và resiliency tăng thì chi phí vận hành cũng tăng",
      "Chỉ nhiều region mới giảm latency và đáp ứng data residency",
    ],
  },
  "do-w7-2": {
    a: "Mặc định nên dùng cấu hình lúc build: file nằm trong version control, được code review và đi qua toàn bộ pipeline CI/CD. Chỉ dùng cấu hình lúc runtime khi giá trị đổi thường xuyên, như service discovery hay feature toggle, lúc việc phải deploy lại để lấy giá trị mới là quá chậm. Active/standby chỉ có một data center phục vụ traffic thật tại một thời điểm, cái kia chờ khi nó sập, nên người dùng ở xa vẫn đi tới đúng một nơi. Nó tăng resiliency nhưng không giảm latency và không giải quyết luật địa phương.",
    k: [
      "Build-time là mặc định vì được version control, review và test",
      "Runtime chỉ cho giá trị đổi thường xuyên như service discovery, feature toggle",
      "Active/standby chỉ một nơi phục vụ tại một thời điểm nên không giảm latency",
    ],
  },
  "do-w7-3": {
    a: "Theo SemVer: sửa bug tương thích ngược thì lên `1.2.4`, thêm chức năng tương thích ngược thì tăng MINOR thành `1.3.0`, còn đổi API không tương thích thì lên `2.0.0`. Khi chạy, library dù là artifact riêng vẫn nằm trong cùng một process với code dùng nó và được gọi bằng lời gọi hàm trong bộ nhớ. Service thì được deploy trong process riêng, thường trên server riêng, và giao tiếp bằng message qua mạng, nhờ đó mỗi team sở hữu, chọn ngôn ngữ và scale phần của mình độc lập.",
    k: [
      "1.2.4 cho bug fix, 1.3.0 cho tính năng mới, 2.0.0 cho breaking change",
      "Library chạy chung process, gọi hàm trong bộ nhớ",
      "Service chạy process riêng, giao tiếp qua mạng, scale độc lập",
    ],
  },
  "do-w7-4": {
    a: "Trước hết cân nhắc có đáng phá tương thích không. Nếu đáng, thêm endpoint mới `bar` nhưng giữ `foo`, deploy phiên bản có cả hai, thông báo và ghi `foo` là deprecated, chờ mọi team chuyển sang (có thể theo dõi access log), rồi mới xóa `foo` khi không còn ai dùng; với public API có khi phải giữ mãi. Để không phụ thuộc thứ tự deploy, bọc đoạn code trong `A` gọi endpoint mới bằng feature flag mặc định tắt, deploy cả hai, rồi bật khi chắc cả hai đã lên. Có lỗi thì tắt flag.",
    k: [
      "Thêm endpoint mới, giữ endpoint cũ, deprecate rồi mới xóa khi hết người dùng",
      "Bọc lời gọi mới bằng feature flag mặc định tắt",
      "Bật sau khi cả hai phiên bản đã deploy, lỗi thì tắt lại",
    ],
  },
  "do-w8-1": {
    a: "Máy bạn gửi request tới DNS resolver cục bộ. Resolver hỏi root nameserver để lấy địa chỉ các TLD nameserver của `.com`, rồi hỏi TLD nameserver để lấy địa chỉ authoritative nameserver của `google`, cuối cùng hỏi authoritative nameserver để lấy DNS record cho subdomain `www`. Trình duyệt dùng IP trong A hoặc AAAA record để tải trang, và record được cache dọc đường. Tăng TTL giúp giảm latency cho người dùng và giảm tải cho DNS server, đổi lại cập nhật record lâu có hiệu lực hơn.",
    k: [
      "Thứ tự: resolver, root (trả TLD nameserver), TLD (trả authoritative nameserver), authoritative (trả record)",
      "Trình duyệt dùng IP trong A hoặc AAAA record; nhiều tầng cache record",
      "TTL cao giảm latency và tải DNS, nhưng thay đổi lâu có hiệu lực",
    ],
  },
  "do-w8-2": {
    a: "Để subnet thành public cần: tạo internet gateway; thêm route trong route table của subnet gửi traffic (thường là `0.0.0.0/0`) tới internet gateway; và cấu hình VPC gán public IP cho mọi EC2 instance deploy vào đó. Trên AWS subnet mặc định là private. Với Bảng 7-2, `10.0.0.8` đi tới VPC Foo vì `10.0.0.0/16` là route cụ thể nhất khớp; `3.4.5.6` không khớp route VPC nào nên rơi về route bắt-tất-cả `0.0.0.0/0` và đi tới NAT gateway.",
    k: [
      "Internet gateway, route 0.0.0.0/0 tới gateway đó, và gán public IP cho instance",
      "10.0.0.8 đi VPC Foo vì route cụ thể nhất được chọn",
      "3.4.5.6 rơi về route bắt-tất-cả và đi NAT gateway",
    ],
  },
  "do-w8-3": {
    a: "Với castle-and-moat, chỉ bastion host được bảo vệ, còn resource private bên trong đều để ngỏ, nên vượt được bastion là truy cập được tất cả. Với zero trust, từng resource private được bảo vệ riêng và đòi authorization qua access proxy, nên vào được một điểm không tự mở mọi thứ khác; quyền theo least privilege. RDP nói chung không được coi là an toàn và đã có rất nhiều lỗ hổng, nên port 3389 chỉ mở trong network cho VPN hoặc Remote Desktop Gateway đặt phía trước.",
    k: [
      "Castle-and-moat: qua bastion là truy cập được mọi thứ bên trong",
      "Zero trust: vành đai quanh từng resource, least privilege",
      "RDP nhiều lỗ hổng nên phải đặt sau VPN hoặc RD Gateway",
    ],
  },
  "do-w8-4": {
    a: "Có hai policy độc lập cùng tác động. Tắt mTLS cho frontend chỉ gỡ phần authentication, nên Istio không còn cắt kết nối (lỗi `curl: (52)`), nhưng authorization policy `allow-nothing` vẫn chặn mọi request nên trả 403 `RBAC: access denied`. Phải thêm policy ALLOW cho frontend và backend. Istio dùng Kubernetes service account làm identity, tự cấp TLS certificate theo đó và dùng mTLS xác thực hai chiều; policy của backend cho phép GET từ principal là service account của frontend.",
    k: [
      "Authentication đã nới nhưng authorization allow-nothing vẫn chặn",
      "Cần policy ALLOW riêng cho frontend và backend",
      "Identity là Kubernetes service account, Istio lo certificate và mTLS",
    ],
  },
  "do-w9-1": {
    a: "Asymmetric-key encryption chậm hơn symmetric nhiều và thường bị giới hạn kích thước thông điệp, nên thực tế dùng hybrid: phần bất đối xứng để trao đổi một key, còn dữ liệu mã hóa bằng symmetric-key. Key dẫn xuất bằng PBKDF2 không mạnh bằng key ngẫu nhiên: việc dẫn xuất chỉ biến password thành key đủ độ dài chứ không thêm entropy, nên password do người nghĩ ra dễ bị brute force hơn hẳn một key 128 bit sinh ngẫu nhiên.",
    k: [
      "Bất đối xứng chậm và giới hạn kích thước nên dùng hybrid",
      "Bất đối xứng chỉ để trao đổi key, dữ liệu mã hóa đối xứng",
      "PBKDF2 không thêm entropy, password yếu vẫn yếu",
    ],
  },
  "do-w9-2": {
    a: "Cookie chỉ chứa username thì ai cũng tự tạo được cookie giả để làm người dùng bất kỳ. Cách sửa là lưu kèm authentication tag tính từ username và một secret key phía server; mỗi lần nhận cookie, server tính lại tag và so sánh, chỉ cần sửa một bit username là tag khác hẳn, mà không có key thì không đoán được tag mới. MAC dùng một secret key chung cho cả bên tạo lẫn bên kiểm, còn digital signature ký bằng private key và ai có public key đều kiểm được.",
    k: [
      "Cookie không có tag thì giả mạo được tùy ý",
      "Tag tính từ username và secret key, server tính lại để so",
      "MAC dùng key chung, signature dùng cặp private và public key",
    ],
  },
  "do-w9-3": {
    a: "Salt là chuỗi ngẫu nhiên riêng cho từng người dùng, lưu plaintext cạnh dữ liệu của họ trong database; nhờ nó hai password giống nhau cho hash khác nhau và kẻ tấn công phải tính bảng riêng cho từng người. Pepper là một chuỗi chung cho mọi người, lưu dạng mã hóa tách khỏi database, ví dụ trong secret store, nên chỉ lộ database là chưa đủ. Full-disk encryption chủ yếu chống mất ổ cứng; data store encryption còn chống kẻ đã vào được OS đang chạy, vì file data store ghi ra đĩa không đọc được nếu thiếu key.",
    k: [
      "Salt riêng từng người, lưu plaintext trong database",
      "Pepper dùng chung, lưu mã hóa ở secret store tách biệt",
      "Data store encryption chặn cả kẻ đã vào được OS đang chạy",
    ],
  },
  "do-w9-4": {
    a: "Server gửi certificate gồm public key và signature của CA, đồng thời ký thông điệp bằng private key. Trình duyệt kiểm certificate đúng cho domain đang mở, chain được ký hợp lệ dẫn về một root CA đã tin sẵn, và signature trên thông điệp chứng tỏ server giữ private key tương ứng. Mã hóa ở mọi nơi vẫn để công ty cung cấp phần mềm, vốn giữ key, đọc được dữ liệu. E2E theo nghĩa hiện đại mã hóa phía client trước khi dữ liệu rời thiết bị, nên chỉ chủ dữ liệu hoặc người nhận mong muốn đọc được.",
    k: [
      "Certificate đúng domain và chain dẫn về root CA đã tin",
      "Signature chứng tỏ server giữ private key khớp certificate",
      "E2E mã hóa phía client, nhà cung cấp cũng không đọc được",
    ],
  },
  "do-w10-1": {
    a: "Không có ACID transaction, câu lệnh trừ 100 USD có thể đã hoàn tất còn câu cộng thì chưa chạy, để lại trạng thái dở dang và 100 USD bốc hơi; relational database bảo đảm cả hai cùng xảy ra hoặc không gì xảy ra. Nên tách migration thành bước riêng ngay trước khi deploy app khi migration mất nhiều thời gian (orchestration tool có thể tưởng app hỏng và deploy lại) hoặc khi app là serverless vốn đã chịu cold start. Chạy lúc boot thì tiện ở máy developer và được test liên tục.",
    k: [
      "Không atomicity thì tiền bị trừ mà không được cộng",
      "Tách bước riêng khi migration lâu khiến orchestration deploy lại app",
      "Serverless không nên thêm việc vào boot vì cold start",
    ],
  },
  "do-w10-2": {
    a: "Với 20 replica, mỗi lần ghi vào primary data store bạn phải phát hiện thay đổi rồi invalidate hoặc cập nhật cả 20 cache, và mỗi lần deploy lại thì cache rỗng (cold start). Một data store cache tập trung tránh được cold start và chỉ có một nơi phải cập nhật, ví dụ bằng write-through: ghi primary thì ghi luôn cache. Key-value store nằm giữa app server và database, trả nhanh các cache hit; CDN nằm giữa người dùng và app server, phục vụ từ PoP gần người dùng nhất.",
    k: [
      "Invalidation phải cập nhật 20 cache, deploy lại thì cache rỗng",
      "Cache tập trung: một nơi cập nhật, ví dụ write-through",
      "Key-value store giữa app và database; CDN giữa người dùng và app",
    ],
  },
  "do-w10-3": {
    a: "`COUNT(*)` lọc theo `year_published` chỉ cần đọc một column, mà store lưu theo cột xếp các giá trị column đó tuần tự; row-oriented phải nhảy khắp đĩa. `SELECT *` cần mọi column của row khớp: row-oriented giữ chúng cạnh nhau, còn lưu theo cột thì rải rác, phải đọc ngẫu nhiên. Với event stream, producer chỉ publish event vào log mà không biết consumer; service mới subscribe cùng stream, có offset riêng, có thể bắt đầu từ offset 0 để xử lý lịch sử hoặc từ offset mới nhất.",
    k: [
      "Đếm chỉ đọc một column nằm tuần tự; SELECT * cần cả row",
      "Producer publish mà không biết consumer",
      "Mỗi consumer có offset riêng, đọc được từ đầu hoặc từ mới nhất",
    ],
  },
  "do-w10-4": {
    a: "Read replica không cứu được vì dữ liệu sai được replicate sang nó. Cứu được bằng backup đĩa hoặc data store theo lịch (mất phần ghi sau snapshot gần nhất), tốt nhất là continuous backup: replay WAL để khôi phục về đúng thời điểm trước khi bug chạy. Partitioning làm mất sequence tự tăng, query trải nhiều partition, foreign-key constraint và ACID transaction giữa các partition, chẳng hạn chuyển tiền giữa hai khách ở hai partition; còn có nguy cơ hot spot và phải rebalancing.",
    k: [
      "Replica không chống được dữ liệu hỏng",
      "Continuous backup replay WAL về trước lúc lỗi; snapshot thì mất phần sau nó",
      "Mất sequence, query chéo, foreign key và ACID giữa các partition",
    ],
  },
  "do-w11-1": {
    a: "Message `debug` bị bỏ vì thấp hơn level tối thiểu `info`. Nhờ vậy bạn có thể rải nhiều trace và debug log khắp code mà production không ồn, rồi tạm hạ level khi cần troubleshoot, kể cả chỉ cho một module nếu dùng nhiều logger. Structured logging xuất log theo định dạng được định nghĩa rõ như JSON, mỗi trường có nhãn: người vẫn đọc được, còn máy parse, tìm kiếm, lọc và phân tích dễ hơn hẳn so với chuỗi tự do mỗi nơi một kiểu.",
    k: [
      "Debug bị bỏ vì dưới level tối thiểu info",
      "Thêm log chi tiết thoải mái, hạ level khi cần troubleshoot",
      "JSON có nhãn trường nên máy parse, tìm, lọc được mà người vẫn đọc được",
    ],
  },
  "do-w11-2": {
    a: "Theo Bảng 10-2, three nines cho phép khoảng 10 phút downtime mỗi tuần, tương đương khoảng 8,7 giờ mỗi năm. Công cụ kiểm tra nên là dịch vụ bên thứ ba, như Pingdom, Uptime Robot hay Route 53 health check, gọi đúng giao diện khách hàng dùng từ nhiều địa điểm trên thế giới. Lý do là chính những sự cố làm sập sản phẩm, ví dụ cả data center mất, cũng có thể làm hỏng luôn công cụ tự dựng nằm cùng chỗ, khiến bạn không hề được biết.",
    k: [
      "99,9% tương đương khoảng 10 phút mỗi tuần",
      "Sự cố làm sập sản phẩm có thể làm sập luôn công cụ giám sát cùng chỗ",
      "Kiểm tra đúng giao diện khách hàng dùng, từ nhiều địa điểm",
    ],
  },
  "do-w11-3": {
    a: "User ID là dimension có cardinality cao, có thể nhận hàng triệu giá trị, mà structured event lại có rất nhiều dimension, nên cần công cụ lưu và phân tích hiệu quả dữ liệu có cả dimensionality lẫn cardinality cao. Với tracing, service nhận request đầu tiên gán cho nó một trace ID duy nhất và truyền ID đó qua mọi request downstream. Mỗi service publish event chứa trace ID cùng timestamp và thời gian xử lý, công cụ ghép chúng theo ID thành waterfall diagram gồm các span lồng nhau.",
    k: [
      "User ID có cardinality cao, hàng triệu giá trị",
      "Trace ID gán ở request đầu và truyền xuống mọi request sau",
      "Công cụ ghép event theo trace ID thành waterfall các span",
    ],
  },
  "do-w11-4": {
    a: "Thường là không: sách nêu CPU cao hơn bình thường như ví dụ về thứ không đủ quan trọng để thành alert, trừ khi nó gây hại đáng kể cho khách hàng và phải xử lý ngay. Alert chỉ dành cho điều actionable, quan trọng và khẩn cấp; còn lại tạo ticket hoặc nhắn chat, và nếu được thì để auto scaling tự xử. Error budget bằng một trừ availability mục tiêu; khi đã vượt, team làm chậm việc ra tính năng mới và đầu tư làm phần mềm resilient hơn cho tới khi ổn định trong budget.",
    k: [
      "Không: alert phải actionable, quan trọng và khẩn cấp",
      "Việc không khẩn thì ticket, chat hoặc tự động hóa",
      "Vượt error budget thì chậm tính năng mới, đầu tư vào độ bền",
    ],
  },
  "do-w12-1": {
    a: "Với serverless bạn từ bỏ quyền kiểm soát phần cứng và runtime environment, đổi lại không phải lo lắp server vào rack, vá OS, auto scaling, auto healing, và tập trung hơn vào miền vấn đề của mình. Dù vậy, dùng AWS Lambda vẫn phải nghĩ về region và AZ, endpoint như function URL, caching như CloudFront, database như RDS, kết nối database như RDS Proxy và networking như VPC. Vì thế tác giả cho rằng chúng ta mới ở những ngày đầu của serverless.",
    k: [
      "Mất quyền kiểm soát phần cứng và runtime environment",
      "Khỏi lo vá OS, rack server, auto scaling, auto healing",
      "Vẫn phải nghĩ region/AZ, endpoint, cache, database, VPC",
    ],
  },
  "do-w12-2": {
    a: "Code sinh ra đến một cách chắc nịch mà không biết do chuyên gia hay người mới viết, cho môi trường compliance hay side project, đã thử lửa production hay chưa. Với open source hay Stack Overflow, bạn so được nhiều lựa chọn bằng tín hiệu chất lượng như tác giả, người dùng, sao, upvote, bình luận. RAG cung cấp cho model dữ liệu bổ sung ngoài tập huấn luyện, như trạng thái hạ tầng, metric, log, event của bạn, nên response liên quan và cập nhật hơn, giúp hiểu hạ tầng, debug và phát hiện pattern.",
    k: [
      "Không biết nguồn gốc, độ an toàn và mức đã kiểm chứng của code",
      "Open source có tín hiệu để so sánh chất lượng",
      "RAG đưa thêm dữ liệu của bạn vào model: hạ tầng, metric, log",
    ],
  },
  "do-w12-3": {
    a: "Trạng thái mặc định của thang Otis là không thể di chuyển; chỉ dây cáp còn nguyên mới cho phép di chuyển, nên khi hỏng thì hệ thống rơi về trạng thái an toàn. Áp vào network, mặc định nên là không cho truy cập inbound hay outbound nào, chỉ mở khi có chủ ý, ngược với nhiều công cụ hiện cho phép tất cả. Thiết kế an toàn trên lý thuyết nhưng tốn quá nhiều thời gian thiết lập hoặc phức tạp đến mức không ai hiểu thì người ta làm sai hoặc đi đường vòng, nên đường an toàn phải là đường dễ.",
    k: [
      "Mặc định là trạng thái an toàn, hoạt động chỉ khi được cho phép rõ",
      "Network: chặn mặc định thay vì cho phép mọi truy cập",
      "Khó thiết lập, khó hiểu thì người dùng làm sai hoặc đi đường vòng",
    ],
  },
  "do-w12-4": {
    a: "IDP không phải một công cụ đơn lẻ mà là sự chưng cất văn hóa, yêu cầu và quy trình, khác nhau giữa các công ty và cả các team, nên công cụ dễ rơi vào cực rất opinionated (không hợp thì không dùng được) hoặc rất tùy biến (phức tạp đến mức ai cũng ghét). Tác giả gợi ý IDP opinionated theo mặc định nhưng tùy biến được bằng code. IaC bắt bạn viết định nghĩa hạ tầng, còn IfC suy ra hạ tầng từ code ứng dụng, có lợi về portable giữa các cloud và không phải nghĩ tới hạ tầng.",
    k: [
      "IDP phản ánh văn hóa, quy trình riêng nên kẹt giữa opinionated và tùy biến",
      "Lối ra: mặc định opinionated, tùy biến bằng code",
      "IfC suy hạ tầng từ code ứng dụng; portable, khỏi nghĩ về hạ tầng",
    ],
  },
};
