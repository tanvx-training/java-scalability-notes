// Câu hỏi phỏng vấn lĩnh vực devops.
// Nguồn: Fundamentals of DevOps and Software Delivery (Yevgeniy Brikman, O'Reilly), sources/fundamentals-of-devops/.
// 6 chủ đề × level 1–4. Tình huống trong `incident` là giả định để luyện tập.
// GIỮ NGUYÊN id — tiến độ lưu theo id.

export const devopsInterview = [
  // ===== devops-deploy — Deploy ứng dụng và infrastructure as code =====
  {
    id: "devops-iq01",
    field: "devops",
    topic: "devops-deploy",
    level: 1,
    minutes: 5,
    question: "Một nhóm ba người chuẩn bị đưa sản phẩm mới lên chạy thật. Bạn khuyên họ chọn PaaS hay IaaS, và dấu hiệu nào về sau khiến bạn đổi lời khuyên?",
    mustCover: [
      "Mặc định chọn PaaS khi nó đáp ứng được yêu cầu, vì quy trình software delivery có sẵn và khách hàng không quan tâm bạn deploy bằng gì",
      "IaaS cho quyền kiểm soát tài nguyên cấp thấp, đổi lại bạn phải tự ghép quy trình delivery",
      "Dấu hiệu chuyển sang IaaS: tải lớn làm giá PaaS quá đắt, quy mô tổ chức cần governance, hoặc cần availability cao hơn cam kết của PaaS",
      "Yêu cầu security và compliance (SOC 2, PCI DSS) là lý do rời PaaS rất thường gặp",
    ],
    model: "Với một nhóm ba người, mình chọn **PaaS** trước. Startup là cuộc đua thời gian: PaaS cho sẵn một quy trình software delivery theo quan điểm riêng của nó, đưa ứng dụng lên trong vài phút, và ở giai đoạn này nhu cầu về scalability, availability, security, compliance thường còn thấp. Nguyên tắc là dành càng ít thời gian cho delivery càng tốt, miễn vẫn đáp ứng được yêu cầu. **IaaS** cho server, mạng, ổ cứng để bạn tự ghép mọi thứ, nên kiểm soát nhiều hơn nhưng tốn công hơn. Mình sẽ đổi lời khuyên khi thấy một trong các dấu hiệu: lượng traffic khiến hoá đơn PaaS không chịu nổi hoặc kiến trúc bị PaaS giới hạn; công ty lên hàng chục nhóm và cần kiểm soát ai được thay đổi gì; khách hàng đòi uptime cao hơn PaaS cam kết, hoặc khi sự cố mà bạn không SSH hay quan sát đủ để debug; và phải đạt SOC 2, ISO 27001, PCI DSS mà PaaS không cho đủ khả năng kiểm soát. Khi đó chuyển từng phần theo nhu cầu, không chuyển big-bang.",
    redFlags: [
      "Chọn IaaS hoặc Kubernetes ngay từ đầu chỉ vì các công ty lớn làm vậy",
      "Khuyên chỉ dùng dịch vụ phổ thông để né lock-in mà không tính cái giá trả trước chắc chắn",
      "Coi việc dùng PaaS là thiếu chuyên nghiệp, không phải DevOps",
    ],
    probes: [
      "Vì sao chạy ứng dụng ngay trên máy cá nhân rồi mở cổng cho người ngoài truy cập là ý tồi?",
      "Khi nào on prem hoặc hybrid vẫn là lựa chọn hợp lý?",
    ],
    refs: ["devops-01"],
  },
  {
    id: "devops-iq02",
    field: "devops",
    topic: "devops-deploy",
    level: 2,
    minutes: 8,
    code: {
      lang: "bash",
      text: `#!/usr/bin/env bash
set -e

sg_id=$(aws ec2 create-security-group \\
  --group-name sample-app --description sample \\
  --output text --query GroupId)

aws ec2 authorize-security-group-ingress \\
  --group-id "$sg_id" --protocol tcp --port 80 --cidr 0.0.0.0/0

aws ec2 run-instances \\
  --image-id ami-EXAMPLE --instance-type t2.micro \\
  --security-group-ids "$sg_id" \\
  --user-data file://user-data.sh`,
    },
    question: "Đồng nghiệp nói: \"Script này nằm trong Git rồi, vậy là mình đã có infrastructure as code\". Chuyện gì xảy ra khi chạy nó lần thứ hai, và bạn đề xuất thay bằng gì?",
    mustCover: [
      "Script không idempotent: lần hai cố tạo thêm security group và instance, hoặc lỗi giữa chừng vì trùng tên",
      "Ad hoc script chỉ làm được create trong CRUD: không đọc trạng thái hiện tại, không cập nhật, không xoá",
      "Công cụ provisioning như OpenTofu mang tính declarative: khai báo trạng thái cuối, công cụ tự tính thay đổi",
      "Ad hoc script vẫn hợp cho việc nhỏ làm một lần",
    ],
    model: "Lần chạy thứ hai, script lại ra lệnh tạo security group cùng tên, nhiều khả năng lỗi ngay, và `set -e` dừng ở đó; nếu đổi tên cho qua thì bạn có thêm một instance nữa chứ không phải cập nhật cái cũ. Nó **không idempotent** vì viết theo kiểu procedural: liệt kê các bước, không biết hạ tầng hiện đang ra sao. Trong CRUD nó chỉ lo create; muốn đổi port hay xoá resource bạn phải tự viết thêm, và logic rolling hay blue-green cũng phải tự làm. Lưu trong Git cho bạn lịch sử của script, nhưng không cho bạn mô tả trạng thái hạ tầng. Mình đề xuất **OpenTofu**: khai báo security group và instance mong muốn, công cụ đọc state, dịch ra API call và chỉ làm phần chênh lệch; `plan` cho xem trước, chạy lại không tạo trùng, `destroy` gỡ sạch. Nếu cần cài phần mềm bên trong máy thì kết hợp Packer để đóng image. Script vẫn giữ cho các tác vụ dán nối, làm một lần, không phải làm công cụ chính quản lý hạ tầng.",
    redFlags: [
      "Cho rằng cứ đưa script vào version control là đã quản lý được hạ tầng bằng code",
      "Vá bằng cách thêm vài câu `if` kiểm tra tồn tại và coi như đã idempotent cho mọi thao tác",
      "Đề xuất Ansible và cho rằng mọi task của nó tự động idempotent",
    ],
    probes: [
      "Task `shell` trong Ansible khác task `yum` thế nào về idempotency?",
      "Nếu ai đó sửa security group bằng tay trên console, script và OpenTofu phản ứng ra sao?",
    ],
    refs: ["devops-02"],
  },
  {
    id: "devops-iq03",
    field: "devops",
    topic: "devops-deploy",
    level: 3,
    minutes: 9,
    question: "Bạn phải deploy vài service lên cloud bằng code. Bạn ghép các công cụ IaC thế nào, và mỗi cách ghép đánh đổi điều gì?",
    tradeoffs: [
      { option: "OpenTofu dựng hạ tầng, Ansible deploy ứng dụng lên server", when: "Muốn bắt đầu nhanh trên server sẵn có. Đổi lại thường là mutable infrastructure, càng lớn càng khó bảo trì và debug." },
      { option: "Packer đóng VM image, OpenTofu deploy image đó", when: "Muốn immutable infrastructure mà không vận hành cluster container. Đổi lại build và deploy VM chậm, vòng lặp dài." },
      { option: "OpenTofu + server templating + orchestration (Docker, Kubernetes)", when: "Cần scheduling, auto healing, auto scaling và giao tiếp giữa service, đồng thời đủ người vận hành độ phức tạp của cluster." },
    ],
    mustCover: [
      "Mỗi nhóm công cụ có vai trò riêng: provisioning tạo hạ tầng, configuration management hoặc server templating lo bên trong server",
      "Immutable infrastructure thay server mới thay vì sửa tại chỗ, nên dễ suy luận thứ gì đang chạy",
      "Đánh đổi giữa tốc độ lặp, độ phức tạp vận hành và khả năng bảo trì",
      "Áp dụng IaC cần thời gian học và đổi quy trình, nên làm từng bước",
    ],
    model: "Không công cụ nào làm hết, nên câu hỏi là ghép theo vai trò. Tạo network, server, load balancer, database là việc của **provisioning** (OpenTofu). Phần bên trong server thì có hai hướng. Ansible cấu hình và deploy lên máy đang chạy: dễ bắt đầu, nhưng máy sống lâu và bị sửa dần, sau này khó biết máy nào đang ở trạng thái nào. Packer đóng ứng dụng thành image rồi OpenTofu thay server bằng server mới: immutable, rollback là quay về image trước, đổi lại mỗi vòng build và deploy mất nhiều phút. Bước xa hơn là Docker cộng Kubernetes trên hạ tầng do OpenTofu dựng: image build nhanh, chạy được ở máy local, có sẵn auto healing, auto scaling, service discovery; cái giá là thêm cả một cluster phải vận hành. Mình chọn theo đội: vài service, ít người thì Packer hoặc serverless là đủ; nhiều service và có người lo nền tảng thì Kubernetes. Dù chọn gì cũng áp dụng từng bước, mỗi bước tự có giá trị, và cho đội thời gian học, nếu không sẽ ra một đống code IaC không ai bảo trì nổi.",
    redFlags: [
      "Muốn dùng một công cụ duy nhất cho mọi việc để khỏi phải học thêm",
      "Chọn Kubernetes mà không nhắc ai sẽ vận hành cluster",
      "Đề xuất chuyển toàn bộ hạ tầng sang IaC trong một đợt lớn",
    ],
    probes: [
      "Vì sao server templating chỉ cần hỗ trợ thao tác create?",
      "Trường hợp nào bạn khuyên đừng áp dụng IaC?",
    ],
    refs: ["devops-02"],
  },
  {
    id: "devops-iq04",
    field: "devops",
    topic: "devops-deploy",
    level: 4,
    minutes: 14,
    incident: {
      symptom: "Sau khi chạy `tofu apply` để đổi một security group, pipeline báo sẽ xoá và tạo lại hai server, đồng thời muốn gỡ luôn một rule mà ai đó đã thêm tay trên console lúc xử lý sự cố đêm trước. Gỡ rule đó thì ứng dụng mất kết nối tới đối tác.",
      scale: "Một đội 8 người, khoảng 60 resource trong cloud, chừng một nửa được tạo bằng tay từ trước khi có IaC.",
      constraints: "Không được gián đoạn dịch vụ trong giờ làm việc, và đội không thể dừng việc hằng ngày để viết lại toàn bộ hạ tầng.",
    },
    question: "Bạn xử lý thay đổi đang treo này thế nào, rồi đưa đội ra khỏi tình trạng nửa tay nửa code bằng cách nào?",
    mustCover: [
      "Không apply mù: đọc output `plan`, xác định resource nào bị thay thế và vì sao",
      "Đưa rule đang cần vào code rồi mới apply, vì code phải là mô tả đúng của trạng thái mong muốn",
      "Ngừng sửa tay: mọi thay đổi đi qua version control, review và pipeline",
      "Chuyển phần còn lại theo từng bước nhỏ có giá trị riêng, ưu tiên nơi hay gây lỗi, không viết lại một lần",
    ],
    model: "Việc đầu tiên là **không bấm apply**. Mình đọc kỹ `plan`: resource nào chỉ cập nhật, resource nào bị destroy rồi tạo lại, và thuộc tính nào gây ra chuyện đó. Rule thêm tay là drift: thực tế đã lệch khỏi code. Nếu rule thật sự cần cho kết nối tới đối tác thì khai nó vào code, mở một PR, để `plan` xác nhận không còn ý định gỡ. Với hai server bị thay thế, nếu chưa bắt buộc thì tách thay đổi đó ra; nếu bắt buộc thì làm kiểu dựng máy mới, qua health check rồi mới gỡ máy cũ, ngoài giờ cao điểm. Về lâu dài, đội thống nhất: sau khi resource đã vào code thì không sửa trên console nữa, khẩn cấp lắm mới sửa và phải đưa về code ngay hôm sau; `apply` chỉ chạy từ pipeline, `plan` hiển thị trong PR. Một nửa hạ tầng còn lại mình không chuyển big-bang: chọn nhóm resource hay phải thay đổi hoặc hay gây sự cố, đưa vào code từng cụm, mỗi cụm xong là có lợi ngay. Cũng phải dành thời gian cho mọi người học công cụ, nếu không code sẽ nhanh chóng bị bỏ.",
    redFlags: [
      "Apply luôn vì code là nguồn sự thật, rồi thêm lại rule sau khi đối tác kêu",
      "Sửa tay tiếp và để code lệch vì sợ `tofu`",
      "Đề xuất đóng băng tính năng vài tháng để viết lại toàn bộ hạ tầng bằng code",
      "Chạy `destroy` rồi dựng lại cho sạch trên production",
    ],
    probes: [
      "Làm sao ngăn output `plan` trong PR bị cũ khi có PR khác được deploy trước?",
      "Bạn chia code thành module thế nào để một thay đổi không đụng cả 60 resource?",
    ],
    refs: ["devops-02", "devops-05"],
  },

  // ===== devops-orch — Orchestration =====
  {
    id: "devops-iq05",
    field: "devops",
    topic: "devops-orch",
    level: 1,
    minutes: 6,
    question: "Ứng dụng của bạn đang chạy đúng một bản trên một máy. Để gọi là chạy được trên production, những bài toán nào phải có lời giải, và thiếu từng cái thì hậu quả là gì?",
    mustCover: [
      "Chạy nhiều replica và load balancing để một máy chết không làm sập dịch vụ",
      "Auto healing để phát hiện và thay bản không khoẻ, auto scaling để theo tải",
      "Deployment không downtime và rollback được",
      "Cấu hình, secret, giao tiếp giữa service và quản lý đĩa",
    ],
    model: "Một bản duy nhất là single point of failure: máy chết là mất dịch vụ. Nên bài đầu tiên là chạy **nhiều replica** và đặt **load balancer** phía trước, kèm **scheduling**: replica nào nằm máy nào, có đủ CPU và bộ nhớ không. Tiếp theo là **auto healing**: phải có thứ phát hiện ứng dụng không trả lời, kể cả khi máy vẫn sống, rồi thay nó, nếu không sẽ có người thức đêm restart tay. **Auto scaling** để tải tăng không làm nghẽn và tải giảm không tốn tiền thừa. **Deployment** phải rollout bản mới dần dần để người dùng không thấy downtime, và **rollback** được khi bản mới lỗi. Ngoài ra còn **cấu hình** khác nhau theo environment, **secret** truyền vào an toàn, **giao tiếp giữa các service** (tìm nhau, kiểm soát, quan sát) và **quản lý đĩa** nếu ứng dụng có dữ liệu: đúng volume phải theo đúng replica. Đây là các bài toán tồn tại trước Kubernetes rất lâu; công cụ orchestration chỉ là cách giải chúng bằng thứ chuẩn hoá thay vì script tự chắp.",
    redFlags: [
      "Đồng nhất orchestration với Kubernetes, không kể được bài toán nào đằng sau",
      "Chỉ nói thêm máy cho mạnh mà không nhắc chuyện một máy chết thì sao",
    ],
    probes: [
      "Vertical scaling và horizontal scaling khác nhau thế nào?",
      "Bài toán nào trong số này bạn đã phải giải bằng tay, và giải ra sao?",
    ],
    refs: ["devops-03"],
  },
  {
    id: "devops-iq06",
    field: "devops",
    topic: "devops-orch",
    level: 2,
    minutes: 8,
    code: {
      lang: "yaml",
      text: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: sample-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: sample-app
  template:
    metadata:
      labels:
        app: sample-app
    spec:
      containers:
        - name: sample-app
          image: sample-app:v1
          ports:
            - containerPort: 8080
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 3
      maxUnavailable: 0`,
    },
    question: "Bạn đổi image sang `v2` rồi apply. Kubernetes làm những gì, người dùng thấy gì trong lúc đó, và manifest này còn thiếu gì để rollout thật sự an toàn?",
    mustCover: [
      "Rolling update: tạo tối đa 3 pod mới trước, chỉ gỡ pod cũ khi pod mới đã sẵn sàng, không lúc nào dưới 3 pod phục vụ",
      "Có giai đoạn v1 và v2 cùng nhận traffic nên hai phiên bản phải tương thích",
      "Thiếu readiness probe thì pod được coi là sẵn sàng khi container chạy, traffic có thể tới bản chưa phục vụ được",
      "Cần liveness probe để auto healing khi ứng dụng treo mà process vẫn sống",
    ],
    model: "Đổi image là đổi pod template, nên Deployment rollout theo `RollingUpdate`. Với `maxSurge: 3` và `maxUnavailable: 0`, nó được tạo thêm tới ba pod v2 ngay, nhưng không được gỡ pod v1 nào khiến số pod sẵn sàng xuống dưới ba; pod mới sẵn sàng tới đâu, pod cũ bị gỡ tới đó. Người dùng không thấy downtime, nhưng trong một khoảng thời gian request rơi ngẫu nhiên vào v1 hoặc v2, nên API, định dạng dữ liệu và schema phải chịu được cả hai. Chỗ thiếu quan trọng là **readiness probe**: không có nó, Kubernetes coi pod sẵn sàng ngay khi container khởi động, trong khi ứng dụng có thể còn đang nạp cấu hình hay mở kết nối, và nếu v2 hỏng ở mức trả lỗi thì rollout vẫn chạy tới cùng. **Liveness probe** để thay container bị treo. Thêm nữa là resource request để scheduler xếp đúng chỗ, và cách quay lại: apply lại v1, vì image là immutable. Trên production nên quản lý YAML bằng Helm hay Kustomize thay vì sửa tay.",
    redFlags: [
      "Nói Kubernetes tắt cả ba pod cũ rồi mới bật pod mới",
      "Cho rằng zero-downtime nghĩa là người dùng chỉ thấy một phiên bản tại mỗi thời điểm",
      "Nghĩ rằng khai `containerPort` là đã có load balancer truy cập từ ngoài",
    ],
    probes: [
      "Tài nguyên Kubernetes nào phân phối traffic giữa ba pod này?",
      "Canary và blue-green khác rolling update này ở đâu?",
    ],
    refs: ["devops-03"],
  },
  {
    id: "devops-iq07",
    field: "devops",
    topic: "devops-orch",
    level: 3,
    minutes: 10,
    question: "Đội bạn chuẩn bị chọn nền tảng cho một hệ thống gồm API HTTP và vài job xử lý nền. Bạn cân giữa VM, container và serverless orchestration ra sao?",
    tradeoffs: [
      { option: "VM orchestration (VM image + auto scaling group)", when: "Ít ứng dụng, cần debug trực tiếp trên server và kiểm soát phần cứng, chấp nhận vòng build và deploy 5–30 phút." },
      { option: "Container orchestration (Kubernetes, ECS)", when: "Nhiều service, cần giải sẵn scheduling, service discovery, cấu hình, dev/prod parity, và có người đủ sức vận hành cluster." },
      { option: "Serverless (function như AWS Lambda)", when: "Tải thất thường hoặc thấp, việc ngắn chạy theo event, muốn scale to zero; chấp nhận cold start, giới hạn thời gian chạy và khó debug." },
    ],
    mustCover: [
      "Phân biệt yêu cầu chức năng với phi chức năng: công cụ giải được bài toán chưa chắc giải tốt cho đội mình",
      "Container mạnh về chức năng nhưng tốn bảo trì và khó học",
      "Hạn chế của FaaS: cold start, thời gian chạy tối đa, đĩa ephemeral, kết nối lâu dài khó",
      "Chọn theo loại workload, có thể kết hợp chứ không nhất thiết một nền tảng",
    ],
    model: "Cả ba đều là immutable infrastructure nên rollback đều tốt; khác nhau ở chỗ công cụ lo thay bạn bao nhiêu và bạn mất gì. **VM** đơn giản, debug dễ vì vào được máy, hợp tác vụ chạy lâu, nhưng chậm và phải tự làm nhiều thứ như giao tiếp giữa service hay secret. **Container** giải sẵn gần hết các bài toán, chạy giống nhau ở local và production, deploy vài phút; cái giá là bảo trì cả cluster lẫn container, đường học dốc, debug qua nhiều lớp trừu tượng. **Serverless** không phải nghĩ tới server hay OS, trả theo mức dùng, hợp job theo event; nhưng cold start có thể thêm vài giây cho request HTTP, function có thời gian chạy tối đa, đĩa tạm, và connection pool hay WebSocket phải làm vòng. Với bài này: nếu tải thấp và đội nhỏ, job nền lên function, API lên function hoặc serverless container để tránh cold start; nếu đã có nhiều service và người vận hành thì Kubernetes cho cả hai. Mình không chọn chỉ vì bảng tính năng toàn ô tốt: bảng nói công cụ làm được gì, không nói đội mình dùng nó tốt tới đâu.",
    redFlags: [
      "Chọn Kubernetes mặc định vì nó đầy đủ chức năng nhất",
      "Cho rằng serverless nghĩa là không có giới hạn nào và luôn rẻ hơn",
      "So sánh chỉ theo tính năng, bỏ qua bảo trì, debug và kỹ năng của đội",
    ],
    probes: [
      "Server orchestration kiểu cũ kém nhất ở bài toán nào và vì sao?",
      "AWS Fargate nằm ở đâu giữa container và serverless?",
    ],
    refs: ["devops-03"],
  },
  {
    id: "devops-iq08",
    field: "devops",
    topic: "devops-orch",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Đội deploy bản mới lên nhóm server chạy sau load balancer. Máy vẫn xanh, nhưng khoảng một nửa request trả lỗi 500 trong hơn 20 phút và nhóm auto scaling không thay máy nào cả.",
      scale: "6 máy ảo trong một auto scaling group, khoảng 800 request mỗi giây vào giờ cao điểm, mỗi vòng build image và deploy mất 18 phút.",
      constraints: "Phải khôi phục dịch vụ ngay, rồi sửa cách rollout để lần sau bản lỗi không lan ra cả đội máy.",
    },
    question: "Bạn giải thích vì sao hệ thống không tự chữa, khôi phục thế nào, và thay đổi gì cho các lần deploy sau?",
    mustCover: [
      "Mặc định auto scaling group chỉ thay instance khi máy chết; cần dùng health check của load balancer để thấy ứng dụng lỗi",
      "Khôi phục bằng cách quay lại đúng phiên bản image trước, không vá tại chỗ trên server",
      "Health check phải phản ánh ứng dụng thật sự phục vụ được, và rolling phải dừng khi bản mới không qua",
      "Thêm canary, giám sát tỉ lệ lỗi và chỉ định chính xác version image cho production",
    ],
    model: "Nguyên nhân khả dĩ nhất: auto scaling group chỉ nhìn trạng thái **máy**. Ứng dụng trả 500 nhưng instance vẫn chạy nên với nó mọi thứ ổn. Phải nối group vào target group của load balancer để dùng health check ở mức HTTP, và health check đó phải gọi một endpoint thật sự cho biết ứng dụng phục vụ được. Khôi phục: trỏ cấu hình về **đúng phiên bản image trước** rồi rollout lại; image bất biến nên đó là trạng thái đã từng chạy. Không SSH vào sửa từng máy. Trong lúc chờ 18 phút có thể nhờ load balancer loại các máy lỗi nếu các máy cũ còn đủ sức. Sau đó sửa quy trình: rolling replacement chỉ gỡ máy cũ khi máy mới qua health check và tự dừng khi không qua; đưa bản mới lên một máy canary trước, so tỉ lệ lỗi và latency với nhóm còn lại; alert theo tỉ lệ 500; production chỉ định chính xác version image thay vì lấy bản mới nhất; tính năng rủi ro bọc feature toggle để tắt mà không cần chờ build. Cuối cùng làm blameless postmortem và xem vì sao test không bắt được.",
    redFlags: [
      "Restart từng máy bằng tay rồi coi như xong",
      "Kết luận auto scaling bị hỏng mà không hỏi nó đang dùng health check nào",
      "SSH vào server vá code trực tiếp, phá tính immutable",
      "Đề xuất cấm deploy ngoài một khung giờ hiếm hoi như biện pháp chính",
    ],
    probes: [
      "Health check quá sâu, kiểm cả database, có thể gây ra rủi ro gì?",
      "Vì sao trong lúc rolling, hai phiên bản phải tương thích ngược với nhau?",
    ],
    refs: ["devops-03", "devops-05"],
  },

  // ===== devops-cicd — Build, kiểm thử và CI/CD =====
  {
    id: "devops-iq09",
    field: "devops",
    topic: "devops-cicd",
    level: 1,
    minutes: 5,
    question: "Đội bạn có một CI server chạy test trên mọi nhánh, nhưng các feature branch thường sống ba đến bốn tuần. Họ đã làm continuous integration chưa? Vì sao?",
    mustCover: [
      "Chưa: CI là mọi developer merge công việc vào chung một nhánh đều đặn, thường hằng ngày",
      "Branch sống lâu là late integration: conflict lớn và giả định sai chỉ lộ ra khi merge",
      "Self-testing build sau mỗi commit giữ nhánh chính luôn deploy được",
      "Việc lớn chưa xong vẫn merge được nhờ branch by abstraction hoặc feature toggle",
    ],
    model: "Chưa. CI server và test là công cụ, còn **continuous integration** là thói quen tích hợp: mọi người merge công việc của nhau thường xuyên, hằng ngày hoặc nhiều lần một ngày, thường theo **trunk-based development** với branch chỉ sống vài giờ tới vài ngày. Test trên một nhánh cô lập chỉ nói nhánh đó chạy được một mình, không nói nó chạy được cùng việc của người khác. Sau ba bốn tuần, API mình gọi có thể đã bị đổi, module mình sửa đã bị refactor, và đợt merge thành nhiều ngày gỡ conflict. Conflict là không tránh được khi nhiều người sửa chung code; merge thường xuyên làm nó nhỏ và còn mới trong đầu. Để không phá nhánh chính thì cần **self-testing build** chạy sau mỗi commit và trên mỗi PR. Với việc kéo dài nhiều tuần, refactor lớn thì đưa abstraction vào rồi chuyển dần, tính năng mới thì bọc feature toggle mặc định tắt, nên code dở dang vẫn nằm trên `main` mà người dùng không thấy.",
    redFlags: [
      "Coi có pipeline chạy test là đã làm CI",
      "Đề xuất merge `main` vào feature branch thỉnh thoảng rồi giữ nguyên nhánh dài",
      "Cho rằng trunk-based không scale được cho đội đông người",
    ],
    probes: [
      "Branch by abstraction được thực hiện qua các bước nào?",
      "Continuous delivery khác continuous deployment ra sao?",
    ],
    refs: ["devops-05"],
  },
  {
    id: "devops-iq10",
    field: "devops",
    topic: "devops-cicd",
    level: 2,
    minutes: 8,
    code: {
      lang: "yaml",
      text: `name: deploy
on: [pull_request]
jobs:
  apply:
    runs-on: ubuntu-latest
    env:
      AWS_ACCESS_KEY_ID: \${{ secrets.MY_PERSONAL_KEY_ID }}
      AWS_SECRET_ACCESS_KEY: \${{ secrets.MY_PERSONAL_SECRET }}
    steps:
      - uses: actions/checkout@v4
      - uses: opentofu/setup-opentofu@v1
      - run: tofu init
      - run: tofu apply -auto-approve`,
    },
    question: "Bạn review workflow này. Những gì sai, và bạn sửa thành thế nào?",
    mustCover: [
      "Dùng credential của người thật cho máy: người nghỉ thì tự động hoá hỏng, quyền quá rộng, audit log lẫn lộn",
      "Access key dài hạn nên thay bằng credential ngắn hạn qua OIDC",
      "`apply` chạy ngay khi mở PR, bỏ qua review; PR chỉ nên `plan` với quyền đọc, `apply` sau khi merge",
      "Tách IAM role theo quyền tối thiểu cho từng bước",
    ],
    model: "Có ba lỗi nặng. Một, key là **credential cá nhân**: khi người đó rời công ty thì pipeline chết, quyền của một con người thường rộng hơn thứ máy cần, audit log không phân biệt được người làm hay máy làm, và người khác trong đội không quản lý được. Hai, đó là **credential dài hạn** được copy tay; mình thay bằng **OIDC**: AWS tin GitHub làm identity provider, workflow assume một IAM role và nhận credential ngắn hạn, có điều kiện giới hạn repo và branch. Ba, `apply -auto-approve` chạy trên **mọi pull request**: bất kỳ ai mở PR là thay đổi được hạ tầng thật, kể cả code chưa ai đọc. Sửa thành hai workflow: trên PR chạy `tofu plan` với role chỉ đọc và đăng kết quả vào PR; sau khi merge vào `main` mới `apply` bằng role có quyền ghi. Kèm theo: branch protection bắt buộc review, người duyệt khác người đề xuất, test chạy trước apply, state để ở backend dùng chung có khoá, và mỗi pipeline chỉ có quyền cho phạm vi của nó.",
    redFlags: [
      "Chỉ đổi key cá nhân sang key của machine user và coi như đã an toàn",
      "Cho rằng secret đã được GitHub che nên việc `apply` trên PR không sao",
      "Dùng cùng một role admin cho cả `plan` lẫn `apply`",
    ],
    probes: [
      "Khi hệ thống không hỗ trợ OIDC thì bạn làm gì?",
      "Output `plan` trong PR có thể sai lệch với lúc apply vì đâu?",
    ],
    refs: ["devops-05"],
  },
  {
    id: "devops-iq11",
    field: "devops",
    topic: "devops-cicd",
    level: 3,
    minutes: 10,
    question: "Một codebase chưa có test nào, đội sắp đầu tư vào automated test. Bạn phân bổ công sức giữa các loại test và chỗ nào đáng test ra sao?",
    tradeoffs: [
      { option: "Đáy pyramid trước: static analysis, unit test", when: "Cần phản hồi nhanh, ổn định, rẻ để viết; hợp làm nền cho hầu hết codebase." },
      { option: "Một vài E2E test cho luồng chính", when: "Code khó tách để unit test và cần ngay bằng chứng hệ thống chạy được. Đổi lại chậm, dễ chập chờn, tốn công bảo trì." },
      { option: "TDD cho mọi thay đổi mới, kể cả sửa bug", when: "Biết rõ kết quả mong đợi. Không hợp khi đang khám phá, chưa biết mình xây gì." },
    ],
    mustCover: [
      "Test pyramid: càng lên cao càng đắt, chậm và mong manh",
      "Đầu tư theo chi phí của bug, khả năng có bug và chi phí viết test, không nhắm 100% coverage",
      "Codebase cũ: thêm test dần ở nơi đang sửa, viết test tái hiện bug trước khi sửa",
      "Mục đích là tự tin thay đổi nhanh, không phải chứng minh code đúng",
    ],
    model: "Mình không đặt đích phủ 100%. Test để đội dám thay đổi, và mỗi test đều có chi phí viết, bảo trì, chạy. Chỗ đáng đầu tư là nơi bug đắt (thanh toán, dữ liệu người dùng, bảo mật), nơi dễ có bug (code lớn, nhiều người sửa) và nơi viết test rẻ. Theo **test pyramid**: nhiều nhất là compiler, static analysis và unit test vì nhanh và ổn định; ít hơn là integration test cho chỗ các phần ghép nhau; rất ít E2E cho vài luồng sống còn. Với codebase chưa có gì, bước đầu có thể chỉ là một E2E chứng minh hệ thống lên được, vì có còn hơn không. Sau đó không làm chiến dịch viết bù hàng nghìn test: mỗi lần sửa chỗ nào thì viết test cho hành vi hiện tại trước, rồi làm TDD cho phần thay đổi; gặp bug production thì viết test fail tái hiện nó rồi mới sửa, giữ lại làm regression test. Nếu code quá khó test, coi đó là tín hiệu thiết kế bị dính chặt và refactor dần. Test phải chạy tự động sau mỗi commit, không thì sẽ bị bỏ quên.",
    redFlags: [
      "Đặt chỉ tiêu 100% coverage làm mục tiêu chính",
      "Chỉ viết E2E vì nó giống người dùng nhất",
      "Cho rằng codebase cũ thì không áp dụng được TDD nữa",
    ],
    probes: [
      "Unit test cho infrastructure code khác unit test cho application code ở điểm nào?",
      "Plan test kiểm được gì mà static analysis không kiểm được?",
    ],
    refs: ["devops-04"],
  },
  {
    id: "devops-iq12",
    field: "devops",
    topic: "devops-cicd",
    level: 4,
    minutes: 15,
    incident: {
      symptom: "Mỗi đợt release hai tuần một lần, đội merge các nhánh dài rồi deploy bằng một trang wiki hướng dẫn; đợt gần nhất mất cả đêm và phải rollback toàn bộ vì một tính năng lỗi.",
      scale: "25 developer, 6 service, khoảng 30 bước thủ công mỗi lần release, tỉ lệ release gây sự cố gần một trên ba.",
      constraints: "Sản phẩm không được dừng phát triển tính năng để làm lại quy trình, và đội chỉ có 2 người làm hạ tầng.",
    },
    question: "Bạn lập lộ trình đưa đội tới chỗ deploy được bất cứ lúc nào. Làm gì trước, và đo tiến bộ bằng gì?",
    mustCover: [
      "Làm từng bước, mỗi bước tự mang lại giá trị, không big-bang",
      "Self-testing build và rút ngắn tuổi branch trước, vì code phải luôn ở trạng thái deploy được",
      "Tự động hoá toàn bộ bước deploy, chạy từ deployment server chứ không từ máy cá nhân",
      "Feature toggle tách deploy khỏi release để một tính năng lỗi không kéo lùi cả bản",
      "Đo bằng DORA metric: deployment frequency, lead time, change failure rate, recovery time",
    ],
    model: "Mình không hứa đổi cả quy trình một lượt. Trước hết đo hiện trạng bằng bốn **DORA metric** để biết có tiến bộ thật. Bước một: **self-testing build** trên mỗi PR, bắt đầu bằng vài test cho luồng hay vỡ nhất; bật branch protection. Bước hai: rút tuổi branch xuống vài ngày, việc lớn thì dùng branch by abstraction hoặc **feature toggle** mặc định tắt. Toggle cũng giải luôn nỗi đau hiện tại: tính năng lỗi thì tắt, không rollback cả bản. Bước ba: lấy trang wiki làm danh sách việc, tự động hoá từng bước, ưu tiên bước hay sai; mục tiêu là không còn bước tay nào, vì chỉ vài bước còn lại đã đủ làm chậm. Deploy chỉ từ một deployment server, credential ngắn hạn, có người duyệt. Bước bốn: khi một service đã trơn thì deploy nó thường xuyên, thêm canary rồi nhân mẫu sang năm service còn lại. Mỗi bước dừng lại vẫn có lợi, nên hai người hạ tầng làm xen được với việc thường ngày, và nếu việc gì đau thì làm nó thường xuyên hơn.",
    redFlags: [
      "Giãn release ra một tháng một lần để có thời gian kiểm thử kỹ hơn",
      "Viết lại toàn bộ pipeline và chuyển sang microservices trước khi có cái gì dùng được",
      "Tự động hoá deploy khi chưa có test nào và nhánh vẫn sống hàng tuần",
      "Chỉ mua công cụ mà không đổi thói quen merge",
    ],
    probes: [
      "Feature toggle có chi phí gì khi dùng lâu?",
      "Promotion qua dev, stage, prod nên promote cái gì để kết quả test còn ý nghĩa?",
    ],
    refs: ["devops-05", "devops-04"],
  },

  // ===== devops-env — Nhiều team, nhiều môi trường và networking =====
  {
    id: "devops-iq13",
    field: "devops",
    topic: "devops-env",
    level: 1,
    minutes: 5,
    question: "Công ty đang chạy mọi thứ, từ thử nghiệm tới khách hàng thật, trong một tài khoản cloud. Vì sao nên tách environment, và các mức tách khác nhau đánh đổi gì?",
    mustCover: [
      "Cô lập việc test khỏi production để giới hạn blast radius",
      "Các mức tách: namespace logic, server riêng, network riêng, tài khoản riêng, data center riêng",
      "Càng cô lập và resilient thì chi phí thiết lập, bảo trì càng cao",
      "Stage nên giống production về kiến trúc, có thể nhỏ hơn",
    ],
    model: "Tách để thử được mà không làm đau người dùng: một script sai ở dev không được phép chạm vào dữ liệu prod. Ngoài ra còn để các team và sản phẩm có yêu cầu khác nhau về bảo mật, compliance, nhịp deploy không giẫm lên nhau. Bộ tối thiểu thường là **dev, stage, prod**; stage cùng kiến trúc với prod nhưng ít và nhỏ server hơn, không thì kết quả test ở đó không nói được nhiều. Mức tách đi từ rẻ tới chắc: **namespace** trong cùng cluster, **server riêng**, **network riêng**, **tài khoản cloud riêng**, rồi **data center hoặc region riêng**. Namespace gần như miễn phí nhưng chung phần cứng và nhiều quyền; tài khoản riêng cô lập quyền và tài nguyên tốt, đổi lại mỗi tài khoản phải cấu hình đăng nhập, phân quyền, mạng, công cụ bảo mật. Nhiều region thêm lợi ích latency, chịu lỗi và luật địa phương, nhưng có thể buộc nghĩ lại cách lưu dữ liệu. Với công ty đang ở một tài khoản, bước đáng làm nhất là tách prod sang tài khoản riêng.",
    redFlags: [
      "Cho rằng chỉ cần đặt tiền tố tên resource là đã cô lập",
      "Đề xuất nhiều region active/active ngay mà không nhắc tới dữ liệu",
    ],
    probes: [
      "Khi nào một công ty lại tạo riêng một bộ environment cho phần xử lý thẻ thanh toán?",
      "Chế độ active/standby giúp được gì và không giúp được gì?",
    ],
    refs: ["devops-06"],
  },
  {
    id: "devops-iq14",
    field: "devops",
    topic: "devops-env",
    level: 2,
    minutes: 8,
    code: {
      lang: "text",
      text: `VPC 10.0.0.0/16

Public subnet 10.0.1.0/24
  route: 10.0.0.0/16 -> local
         0.0.0.0/0   -> internet gateway
  app server   (public IP, mở 22 và 8080 cho 0.0.0.0/0)
  PostgreSQL   (public IP, mở 5432 cho 0.0.0.0/0)`,
    },
    question: "Đây là sơ đồ mạng đang chạy thật. Bạn vẽ lại thế nào, và mỗi thay đổi chặn được rủi ro gì?",
    mustCover: [
      "Database và app server chuyển vào private subnet, không có public IP",
      "Chỉ load balancer nằm ở public subnet, chuyển tiếp tới app; database chỉ nhận kết nối từ app",
      "Truy cập quản trị qua bastion, VPN hoặc công cụ truy cập có xác thực thay vì mở SSH cho cả internet",
      "Defense in depth: một rule cấu hình sai không được đủ để gây thảm hoạ; app cần gọi ra ngoài thì qua NAT gateway",
    ],
    model: "Hiện chỉ có một lớp bảo vệ là firewall, và nó đang mở. Mình chia lại: **public subnet** chỉ chứa load balancer nhận 443 từ internet; **private subnet** chứa app server, chỉ nhận cổng 8080 từ load balancer; database ở một private subnet khác, chỉ nhận 5432 từ security group của app. Cả app lẫn database bỏ public IP, nên kẻ tấn công trước hết phải vào được mạng rồi mới tìm tiếp được lỗ hổng. App cần gọi API bên ngoài thì đi qua **NAT gateway**, chiều vào vẫn đóng; muốn chặt hơn nữa thì dùng forward proxy chỉ cho ra danh sách đích tin cậy. Bỏ cổng 22 mở cho `0.0.0.0/0`: quản trị qua bastion được khoá chặt, VPN, hoặc công cụ như Session Manager, Teleport có xác thực người dùng, MFA, quyền tạm thời. Ngay cả trong mạng vẫn nên đòi xác thực và TLS giữa app và database theo hướng zero trust, vì castle-and-moat tin mọi thứ đã lọt vào trong.",
    redFlags: [
      "Giữ database có public IP và chỉ đổi mật khẩu mạnh hơn",
      "Đổi cổng 22 sang số khác và coi đó là bảo vệ",
      "Cho rằng đã vào private network thì không cần xác thực hay mã hoá gì nữa",
    ],
    probes: [
      "Route table quyết định đường đi thế nào khi nhiều route cùng khớp một địa chỉ?",
      "Bạn muốn biết ai đã nói chuyện với database trong tuần qua thì bật gì?",
    ],
    refs: ["devops-07"],
  },
  {
    id: "devops-iq15",
    field: "devops",
    topic: "devops-env",
    level: 3,
    minutes: 10,
    question: "Một monolith có ba team cùng sửa, release chậm dần. Có người đề xuất tách ngay thành hàng chục microservice. Bạn cân nhắc các phương án nào?",
    tradeoffs: [
      { option: "Giữ monolith, chia module rõ ràng", when: "Đội còn nhỏ, chưa rõ đường nối; thay đổi xuyên module chỉ cần một commit và một lần deploy." },
      { option: "Tách một phần thành library có version", when: "Cần cô lập phát triển nhưng chưa cần process, deploy hay scale riêng; chấp nhận quản lý version và dependency." },
      { option: "Tách service ở chỗ có đường nối rõ", when: "Một phần thật sự độc lập về team, yêu cầu scale hoặc ngôn ngữ; chấp nhận chi phí vận hành, mạng và failure mode mới." },
    ],
    mustCover: [
      "Tách codebase là late integration, chỉ đáng khi các phần thật sự độc lập",
      "Chi phí của service: vận hành, debug, thứ tự deploy, latency mạng và serialization, độ phức tạp phân tán",
      "Tìm đường nối từ dữ liệu: file thay đổi cùng nhau, vùng mỗi team hay sửa, nút thắt đo được",
      "Thay đổi API giữa các phần phải tương thích ngược",
    ],
    model: "Mình chưa đồng ý con số hàng chục. Tách codebase làm mỗi phần đổi nhanh hơn **bên trong**, nhưng thay đổi **xuyên** phần thì chậm đi: phải thêm API mới, deploy, chờ bên gọi chuyển, rồi mới gỡ cũ. Đó là chọn late integration. Service còn kéo theo pipeline, monitoring, hạ tầng cho từng cái, debug qua nhiều log, lời gọi hàm thành lời gọi mạng chậm hơn hàng nghìn lần và có thể lỗi theo nhiều kiểu mới. Trước khi tách, mình xem lịch sử: nhóm file nào đổi cùng nhau, team nào chủ yếu sửa đâu, request chậm ở đâu khi đo bằng profiler. Nếu release chậm do thiếu test và nhánh dài thì tách service không chữa được. Phương án của mình: chia module trong monolith cho ranh giới lộ ra; phần nào ổn định và dùng chung thì làm library có semantic versioning; chỉ tách thành service phần có lý do rõ, ví dụ cần scale khác hẳn hoặc một team sở hữu trọn, tách một cái, chạy ổn rồi mới tính tiếp. Bọc lời gọi mới bằng feature toggle để không phụ thuộc thứ tự deploy.",
    redFlags: [
      "Coi monolith là lỗi thời và microservice là đích tất yếu cho mọi đội",
      "Chia service theo tầng kỹ thuật mà không xem thay đổi thường đi cùng nhau thế nào",
      "Không nhắc chi phí mạng, debug và vận hành",
    ],
    probes: [
      "Diamond dependency xảy ra thế nào khi tách thành nhiều library?",
      "Đổi tên một endpoint đang được nhiều team gọi thì đi qua những bước nào?",
    ],
    refs: ["devops-06"],
  },
  {
    id: "devops-iq16",
    field: "devops",
    topic: "devops-env",
    level: 4,
    minutes: 14,
    incident: {
      symptom: "Một thay đổi cấu hình timeout được sửa thẳng trên production qua giao diện của config store. Vài phút sau, dịch vụ thanh toán bắt đầu lỗi dây chuyền; không ai biết giá trị cũ là gì và stage vẫn chạy bình thường.",
      scale: "12 service, 3 environment, vài trăm khoá cấu hình, khoảng một nửa được sửa trực tiếp lúc runtime.",
      constraints: "Phải khôi phục trong vài phút và sau đó vẫn cho phép bật tắt tính năng nhanh mà không cần deploy.",
    },
    question: "Bạn khôi phục ra sao khi không biết giá trị cũ, và thiết kế lại cách quản lý cấu hình thế nào?",
    mustCover: [
      "Thay đổi cấu hình rủi ro ngang thay đổi code nên phải có version, review và pipeline",
      "Cấu hình đưa vào file trong version control càng nhiều càng tốt; chỉ giữ runtime cho thứ đổi thường xuyên",
      "Rollout cấu hình dần qua environment và canary, theo dõi metric",
      "Tìm lại giá trị cũ từ audit log, lịch sử config store hoặc environment khác, rồi ghi lại",
    ],
    model: "Khôi phục trước: tìm giá trị cũ trong audit log hay lịch sử phiên bản của config store; không có thì đối chiếu với stage, bản backup, hoặc giá trị mặc định trong code, đặt lại và theo dõi tỉ lệ lỗi giảm chưa. Không sửa thêm nhiều khoá cùng lúc. Gốc rễ là cấu hình production thay đổi như một thao tác tay, trong khi nó gây sự cố không kém code: không review, không test, không lịch sử, và stage không có cùng giá trị nên không nói được gì. Thiết kế lại: phần lớn cấu hình thành **file trong version control**, đi qua PR và toàn bộ pipeline, promote dev, stage, prod; khác biệt giữa environment nằm rõ trong file. Chỉ những thứ cần đổi nhanh như **feature toggle** và service discovery mới đọc lúc runtime, và kho đó phải có phân quyền, lịch sử, cách quay lại, rollout theo phần trăm. Thay đổi rủi ro thì áp cho một phần instance trước, so metric. Sau sự cố làm blameless postmortem: vì sao một người sửa được thẳng prod, và thêm alert cho chuỗi timeout này.",
    redFlags: [
      "Đổ lỗi cho người bấm nút và yêu cầu cẩn thận hơn",
      "Cấm mọi cấu hình runtime, kể cả feature toggle",
      "Đoán giá trị cũ rồi đổi thử nhiều khoá một lúc trên production",
    ],
    probes: [
      "Vì sao stage xanh không bảo đảm prod an toàn trong trường hợp này?",
      "Secret có nên nằm cùng chỗ với file cấu hình này không?",
    ],
    refs: ["devops-06", "devops-05"],
  },

  // ===== devops-sec — Bảo mật giao tiếp và lưu trữ =====
  {
    id: "devops-iq17",
    field: "devops",
    topic: "devops-sec",
    level: 1,
    minutes: 6,
    question: "Vì sao không được lưu mật khẩu người dùng, kể cả đã mã hoá? Bạn lưu gì thay thế và đăng nhập được kiểm ra sao?",
    mustCover: [
      "Mã hoá là biến đổi hai chiều: ai có key là lấy lại được mật khẩu; hash là một chiều",
      "Dùng password hash function chuyên dụng cố ý chậm (Argon2id, scrypt, bcrypt), không dùng SHA-2 trần",
      "Salt ngẫu nhiên riêng cho mỗi người, pepper dùng chung cất ngoài database",
      "Nếu được thì tránh giữ mật khẩu bằng SSO hoặc dịch vụ xác thực bên thứ ba",
    ],
    model: "Mã hoá **đảo ngược được**: kẻ lấy được database mà lấy luôn được key, hoặc người trong nội bộ có key, sẽ đọc ra toàn bộ mật khẩu, và người dùng hay dùng lại mật khẩu ở nơi khác. Ta không cần biết mật khẩu, chỉ cần kiểm người dùng gõ đúng. Vì vậy lưu **hash**: lúc đăng ký đưa mật khẩu qua hàm băm, lúc đăng nhập băm lại và so. Nhưng phải là **password hash function** như Argon2id, scrypt, bcrypt: chúng cố ý chậm và tốn bộ nhớ để brute force đắt đỏ, trong khi SHA-256 nhanh nên đoán được rất nhiều lần mỗi giây. Thêm **salt** ngẫu nhiên cho từng người, lưu cạnh hash, để hai người cùng mật khẩu ra hash khác nhau và bảng tính sẵn thành vô dụng; thêm **pepper** chung cất trong secret store, để chỉ lộ database thì chưa đủ. Dùng thư viện đã kiểm chứng, không tự ghép thuật toán. Và trước hết hãy hỏi có cần giữ mật khẩu không: SSO hoặc dịch vụ xác thực uy tín thường an toàn hơn.",
    redFlags: [
      "Đề xuất mã hoá AES mật khẩu để sau này gửi lại được cho người quên",
      "Băm bằng MD5 hoặc SHA-256 một lần không salt",
      "Tự thiết kế thuật toán băm riêng cho khó đoán",
    ],
    probes: [
      "Salt lưu dạng plaintext thì còn tác dụng gì?",
      "Hash khác MAC ở điểm nào?",
    ],
    refs: ["devops-08"],
  },
  {
    id: "devops-iq18",
    field: "devops",
    topic: "devops-sec",
    level: 2,
    minutes: 8,
    code: {
      lang: "javascript",
      text: `// config.js, đã commit vào repo
module.exports = {
  db: {
    host: "db.internal",
    user: "admin",
    password: "S3cret-2024!"
  },
  jwtKey: "abcd1234abcd1234"
};`,
    },
    question: "Repo này đã tồn tại một năm với file trên. Bạn làm gì ngay, và sau đó đưa secret cho ứng dụng bằng cách nào?",
    mustCover: [
      "Coi secret là đã lộ: rotate ngay, xoá dòng code không đủ vì còn trong lịch sử và mọi bản clone",
      "Lưu secret hạ tầng trong secret store hoặc KMS, ứng dụng lấy lúc chạy bằng danh tính máy",
      "Quyền tối thiểu, audit log, rotate định kỳ hoặc credential ngắn hạn; không dùng user admin",
      "Ngăn tái diễn bằng kiểm tra tự động và review",
    ],
    model: "Coi cả mật khẩu database lẫn key ký token là **đã lộ**: bản plaintext nằm trong lịch sử Git, trên máy mọi developer, trên VCS host, máy CI và có thể trong backup. Nên việc đầu tiên là **rotate**: đổi mật khẩu, đổi key (chấp nhận token cũ hết hiệu lực hoặc chạy hai key trong thời gian chuyển), rồi xem audit log database có truy cập lạ. Dọn lịch sử Git là làm thêm, không thay cho rotate. Sau đó secret hạ tầng vào **secret store** như AWS Secrets Manager hay OpenBao; file cấu hình chỉ còn tên secret. Ứng dụng xác thực bằng danh tính được cấp tự động, ví dụ IAM role, lấy secret lúc khởi động và giữ trong bộ nhớ; nhờ vậy có audit log ai đọc gì, và đổi secret không cần sửa code. Tạo user database riêng chỉ có quyền cần thiết thay cho `admin`. Tốt hơn nữa là credential sinh theo yêu cầu và tự hết hạn. Thêm quét secret trong CI và precommit để chặn lần sau.",
    redFlags: [
      "Chỉ xoá dòng mật khẩu trong commit mới rồi coi là xong",
      "Chuyển sang file `.env` commit cùng repo",
      "Mã hoá base64 mật khẩu trong file cấu hình",
    ],
    probes: [
      "KMS và secret store đa dụng khác nhau thế nào? Envelope encryption là gì?",
      "Vì sao password manager không phải chỗ hợp để giữ secret cho server?",
    ],
    refs: ["devops-08"],
  },
  {
    id: "devops-iq19",
    field: "devops",
    topic: "devops-sec",
    level: 3,
    minutes: 10,
    question: "Bạn phải bảo vệ dữ liệu hồ sơ khách hàng at rest. Mã hoá ở lớp nào, và mỗi lớp chặn được kẻ tấn công nào?",
    tradeoffs: [
      { option: "Full-disk encryption", when: "Nên bật mặc định cho mọi máy; chống mất hoặc trộm ổ đĩa, không chống được kẻ đã vào hệ thống đang chạy." },
      { option: "Data store encryption", when: "Bật cho mọi data store; bảo vệ file trên đĩa cả khi kẻ xấu vào được OS, không chống được người đã đăng nhập vào database." },
      { option: "Application-level encryption", when: "Cho trường nhạy cảm nhất; kẻ chiếm được user database vẫn chỉ thấy ciphertext, đổi lại phải sửa code và mất khả năng query, search trên trường đó." },
    ],
    mustCover: [
      "Mỗi lớp chống một loại truy cập khác nhau, dùng chồng lên nhau theo defense in depth",
      "Dùng authenticated encryption đã kiểm chứng như AES-GCM hoặc ChaCha20-Poly1305",
      "Quản lý key là phần quyết định: key tách khỏi dữ liệu, trong KMS hoặc secret store",
      "Dữ liệu còn nhiều bản sao: replica, cache, warehouse, backup đều phải được bảo vệ",
    ],
    model: "Ba lớp không thay nhau. **Full-disk** trong suốt, rẻ, chống việc ổ đĩa vật lý bị lấy đi; một khi máy đang chạy thì mọi thứ được giải mã. **Data store encryption** do chính database làm, nên ai đọc file trên đĩa qua OS cũng chỉ thấy ciphertext, nhưng ai đăng nhập được database thì đọc bình thường. **Application-level** mã hoá trước khi ghi, nên chiếm được database hay chạy được SQL injection vẫn chưa đọc được; giá là sửa code, không lọc hay full-text search được trên cột đó. Mình bật hai lớp đầu cho mọi thứ, và mã hoá tầng ứng dụng cho vài trường thật nhạy cảm, dùng AES-GCM để phát hiện cả việc bị sửa. Key không nằm cạnh dữ liệu: root key trong KMS, data key theo envelope encryption, có rotate và audit. Đừng quên replica, export, warehouse và backup, nhiều vụ lộ dữ liệu đến từ bản sao cũ bị bỏ quên. Và hỏi trước: dữ liệu nào không cần lưu thì đừng lưu.",
    redFlags: [
      "Nói bật mã hoá đĩa là dữ liệu đã an toàn trước SQL injection",
      "Cất encryption key trong cùng database hoặc trong code",
      "Tự viết thuật toán mã hoá, hoặc mã hoá mà không kiểm tính toàn vẹn",
    ],
    probes: [
      "Mất encryption key thì backup của bạn còn giá trị gì?",
      "E2E encryption đi xa hơn mã hoá at rest và in transit ở điểm nào?",
    ],
    refs: ["devops-08"],
  },
  {
    id: "devops-iq20",
    field: "devops",
    topic: "devops-sec",
    level: 4,
    minutes: 12,
    incident: {
      symptom: "Sáng thứ Hai, khách hàng báo trình duyệt chặn truy cập vì certificate của API đã hết hạn. Người từng gia hạn bằng tay đã nghỉ việc và private key được gửi qua chat nội bộ từ năm ngoái.",
      scale: "Một load balancer công cộng, 9 microservice gọi nhau bằng HTTP thuần trong mạng nội bộ, 4 certificate khác nhau không ai thống kê.",
      constraints: "Phải khôi phục HTTPS trong một giờ, và sau đó không còn certificate nào phụ thuộc vào trí nhớ của một người.",
    },
    question: "Bạn khôi phục thế nào, xử lý private key cũ ra sao, và thiết kế lại việc quản lý TLS?",
    mustCover: [
      "Cấp certificate mới từ CA, chứng minh sở hữu domain, sinh key pair mới chứ không dùng lại key đã gửi qua chat",
      "Tự động cấp và gia hạn (ACME như Let's Encrypt, hoặc dịch vụ certificate của cloud), kèm alert trước hạn",
      "Private key lưu trong secret store, không bao giờ truyền plaintext",
      "Kết nối nội bộ cũng nên mã hoá, dùng private PKI hoặc service mesh lo mTLS",
    ],
    model: "Trong một giờ đầu: sinh **key pair mới**, xin certificate cho domain qua một CA hỗ trợ **ACME** như Let's Encrypt, chứng minh sở hữu bằng file trên domain hoặc DNS record, gắn vào load balancer kèm đủ certificate chain, kiểm lại từ ngoài. Key cũ đã đi qua chat nên coi là lộ, xoá và không dùng lại. Sau đó kiểm kê cả bốn certificate: domain nào, hết hạn khi nào, ai sở hữu. Công cộng thì chuyển sang cấp và gia hạn **tự động**, ví dụ dịch vụ certificate của cloud gắn vào load balancer, hoặc Certbot chạy theo lịch; thời hạn certificate đang ngắn dần nên gia hạn tay càng không trụ được. Vẫn đặt alert khi còn ít ngày, vì tự động cũng hỏng. Key nằm trong secret store, có phân quyền và audit. Chín service đang nói HTTP thuần là mô hình chỉ tin vào vành đai mạng; mình lên kế hoạch mã hoá in transit bằng **private PKI**, hoặc service mesh nếu đang chạy Kubernetes, làm từng service. Cuối cùng viết postmortem và playbook.",
    redFlags: [
      "Tắt HTTPS hoặc bảo khách bấm bỏ qua cảnh báo",
      "Dùng self-signed certificate cho API công cộng",
      "Gia hạn tay lần nữa rồi đặt lịch nhắc cá nhân",
    ],
    probes: [
      "Trình duyệt dựa vào đâu để tin certificate của bạn?",
      "Terminate TLS ở load balancer để lại khoảng hở nào?",
    ],
    refs: ["devops-08", "devops-07"],
  },

  // ===== devops-data — Dữ liệu, monitoring và tương lai DevOps =====
  {
    id: "devops-iq21",
    field: "devops",
    topic: "devops-data",
    level: 1,
    minutes: 6,
    question: "Đội mới muốn dùng document store làm database chính vì \"không phải định nghĩa schema\". Bạn trả lời thế nào?",
    mustCover: [
      "Mặc định nên dùng relational database làm source of truth nhờ ACID, constraint, foreign key, join và độ trưởng thành",
      "Không có chuyện không schema: chỉ là schema-on-read thay vì schema-on-write",
      "Nhiều document store hạn chế transaction nhiều document và join",
      "Document store hợp với dữ liệu bán cấu trúc, không đồng nhất, hoặc cần search",
    ],
    model: "Schema không biến mất, nó chuyển vào code đọc dữ liệu. Với **schema-on-write**, database chặn ngay dữ liệu sai kiểu, thiếu tham chiếu; với **schema-on-read**, ghi gì cũng nhận, gõ nhầm tên field vẫn thành công và lỗi nổ muộn ở nơi đọc, lúc dữ liệu bẩn đã tích lại. Thêm nữa, phần lớn document store không có join đầy đủ và không mặc định có ACID transaction trên nhiều document, nên chuyển tiền giữa hai bản ghi có thể thành công một nửa. Mặc định của mình cho database chính là **relational**: linh hoạt với SQL, giữ toàn vẹn bằng constraint, trưởng thành hàng chục năm, và vẫn scale được xa bằng read replica, cache, partitioning. Data store cần rất nhiều năm mới đáng tin, nên đừng chọn theo độ mới. Document store mình dùng khi có lý do cụ thể: dữ liệu bán cấu trúc không định được schema trước như nội dung người dùng tạo hay event, hoặc cần free-text và faceted search, và thường đặt cạnh database chính chứ không thay nó.",
    redFlags: [
      "Đồng ý vì không cần schema thì phát triển nhanh hơn, không nhắc dữ liệu sống lâu",
      "Cho rằng relational database không scale được",
    ],
    probes: [
      "Khi nào bạn thêm columnar database vào hệ thống?",
      "Vì sao không nên lưu file ảnh người dùng trong database chính?",
    ],
    refs: ["devops-09"],
  },
  {
    id: "devops-iq22",
    field: "devops",
    topic: "devops-data",
    level: 2,
    minutes: 8,
    code: {
      lang: "javascript",
      text: `const cache = {};

app.get("/products/:id", async (req, res) => {
  const id = req.params.id;
  if (!cache[id]) {
    cache[id] = await db.query("SELECT * FROM products WHERE id = $1", [id]);
  }
  res.json(cache[id]);
});

app.put("/products/:id", async (req, res) => {
  await db.query("UPDATE products SET price = $1 WHERE id = $2",
    [req.body.price, req.params.id]);
  res.sendStatus(204);
});`,
    },
    question: "Ứng dụng chạy 20 replica và khách phàn nàn thấy giá cũ. Cache này hỏng ở những chỗ nào và bạn sửa ra sao?",
    mustCover: [
      "Ghi không invalidate cache nên trả dữ liệu cũ",
      "Cache trong process: mỗi replica một bản, invalidate ở một bản không tới 19 bản kia",
      "Cache phình vô hạn, không có kích thước tối đa, eviction hay hạn sống; mỗi lần deploy bị cold start",
      "Chuyển sang key-value store tập trung và xoá hoặc cập nhật key khi ghi, kèm TTL",
    ],
    model: "Đây là cache-aside bản giản lược. Lỗi gây phàn nàn là `PUT` ghi database nhưng **không đụng cache**, nên giá cũ sống tới khi process chết. Thêm `delete cache[id]` vẫn chưa đủ: có 20 replica, request cập nhật chỉ rơi vào một, 19 bản còn lại vẫn cũ, và người dùng F5 thấy giá nhảy qua lại. Ngoài ra object này **phình vô hạn** tới hết bộ nhớ, không có eviction, và mỗi lần deploy cache rỗng nên database bị dồn tải. Mình chuyển cache ra một **key-value store tập trung** như Redis hay Valkey: chỉ một nơi để invalidate, sống qua deploy, có giới hạn bộ nhớ và chính sách evict. Đọc thì tra key, trượt thì query rồi ghi kèm TTL; ghi thì update database rồi xoá key. TTL là lưới đỡ khi việc xoá bị lỗi hoặc có race giữa đọc và ghi. Giá là dữ liệu dùng để tính tiền nên đọc thẳng từ database lúc chốt đơn, vì cache invalidation khó hơn vẻ ngoài.",
    redFlags: [
      "Chỉ thêm `delete cache[id]` trong `PUT` và cho là xong với 20 replica",
      "Tắt cache hoàn toàn mà không hỏi database chịu nổi không",
      "Bật sticky session để mỗi khách luôn vào một replica",
    ],
    probes: [
      "Nội dung nào đáng đẩy ra CDN, và invalidate ở đó ra sao?",
      "Read replica khác cache ở điểm nào?",
    ],
    refs: ["devops-09"],
  },
  {
    id: "devops-iq23",
    field: "devops",
    topic: "devops-data",
    level: 3,
    minutes: 10,
    question: "Lập chiến lược backup cho database chứa đơn hàng. Bạn chọn những cơ chế nào và mỗi cái không chống được điều gì?",
    tradeoffs: [
      { option: "Snapshot data store theo lịch", when: "Cần bản khôi phục gọn, mang đi được; chấp nhận mất dữ liệu phát sinh giữa hai lần chụp." },
      { option: "Continuous backup dựa trên write-ahead log", when: "Đơn hàng không được mất và data store hỗ trợ; đổi lại overhead liên tục và kém portable hơn." },
      { option: "Replication sang replica hoặc standby", when: "Cần failover nhanh khi máy chết; không chống được dữ liệu hỏng vì lỗi lan sang replica ngay, cũng không chống mất encryption key." },
    ],
    mustCover: [
      "Replication không thay backup: dữ liệu sai hoặc lệnh xoá được sao y sang replica",
      "Quy tắc 3-2-1: ba bản sao, hai loại phương tiện, một bản offsite",
      "Test khôi phục thường xuyên và ghi quy trình thành tài liệu",
      "Bảo vệ backup như dữ liệu gốc và nghĩ tới chuyện mất key mã hoá",
    ],
    model: "Mình tách ba thảm hoạ: mất dữ liệu, dữ liệu hỏng, và không truy cập được. **Replica** cứu khi máy chết và failover nhanh, nhưng một câu `DELETE` thiếu `WHERE` chạy trên primary sẽ tới replica ngay, và replica thường dùng chung key nên mất key là mất cả hai. **Continuous backup** là chuẩn vàng cho đơn hàng: phát lại WAL tới ngay trước lúc hỏng, gần như không mất dữ liệu. **Snapshot data store** hằng ngày làm lớp thứ hai, nhất quán, chuyển được sang máy khác, mã hoá bằng key khác và đẩy sang region hoặc tài khoản khác để tài khoản chính bị chiếm vẫn còn bản. Như vậy đạt **3-2-1**. Phần hay bị bỏ qua: định kỳ **khôi phục thử** vào môi trường riêng, đo xem mất bao lâu và mất bao nhiêu dữ liệu, viết runbook để lúc khủng hoảng không phải mò. Backup cũng phải phân quyền, mã hoá, audit như production, vì đó là nguồn lộ dữ liệu quen thuộc.",
    redFlags: [
      "Coi có read replica là đã có backup",
      "Bật backup tự động rồi không bao giờ thử khôi phục",
      "Để backup cùng tài khoản, cùng region, cùng key với bản gốc",
    ],
    probes: [
      "Vì sao snapshot cả ổ đĩa của một database đang chạy có thể không nhất quán?",
      "Schema migration nên nằm ở đâu trong quy trình deploy?",
    ],
    refs: ["devops-09"],
  },
  {
    id: "devops-iq24",
    field: "devops",
    topic: "devops-data",
    level: 4,
    minutes: 14,
    incident: {
      symptom: "Đội trực nhận hàng chục alert CPU mỗi đêm và đã quen bỏ qua. Tuần trước trang thanh toán lỗi 40 phút, khách báo trước khi đội biết; lúc điều tra phải SSH vào từng máy đọc log.",
      scale: "14 microservice trên khoảng 40 instance, log là chuỗi text nằm trên từng máy, chỉ có metric CPU và memory.",
      constraints: "Đội 5 người, không thể instrument lại mọi thứ cùng lúc, và phải giảm được số lần bị gọi dậy.",
    },
    question: "Bạn sửa hệ thống monitoring và alert theo thứ tự nào để lần sau biết trước khách hàng và tìm ra nguyên nhân nhanh?",
    mustCover: [
      "Alert chỉ khi actionable, quan trọng và khẩn cấp; phần còn lại thành ticket hoặc xử lý tự động",
      "Đo từ góc người dùng trước: availability check cho luồng thanh toán, latency, errors, traffic, saturation",
      "Structured log và aggregate về một nơi",
      "Distributed tracing với trace ID truyền qua các service, bắt đầu từ luồng quan trọng",
      "Có on-call rõ ràng, playbook và blameless postmortem",
    ],
    model: "Đầu tiên cắt ồn, vì alert bị phớt lờ thì alert thật cũng chết theo. Mỗi alert phải qua ba câu: làm được gì không, có quan trọng không, có khẩn không. CPU cao thường không qua; chuyển thành ticket hoặc để auto scaling lo. Song song, đặt **health check từ bên ngoài** vào trang thanh toán và alert theo **errors** và **latency** của luồng đó, thêm traffic và saturation để đọc bối cảnh. Đó là thứ khiến đội biết trước khách. Thứ hai, **log aggregation**: đưa log của 40 instance về một chỗ, chuyển dần sang **structured log** có request ID, để hết cảnh SSH từng máy. Thứ ba, **tracing** bằng OpenTelemetry cho các service trên đường thanh toán, truyền trace ID để thấy span nào chậm hoặc lỗi, rồi mới mở rộng. Cuối cùng là con người: lịch trực luân phiên có developer tham gia, playbook cho luồng thanh toán, postmortem không đổ lỗi, và sau mỗi alert hỏi có nên sửa, xoá hay tự động hoá nó. Làm theo luồng quan trọng nhất trước thay vì phủ đều 14 service.",
    redFlags: [
      "Thêm nhiều alert hơn cho chắc",
      "Mua một công cụ observability rồi coi vấn đề đã xong mà không instrument code",
      "Đặt mục tiêu 100% availability",
    ],
    probes: [
      "Error budget giải quyết căng thẳng giữa dev và ops thế nào?",
      "Metric có cardinality cao như user ID giúp gì khi debug?",
    ],
    refs: ["devops-10"],
  },
];
