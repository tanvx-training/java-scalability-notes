// Lộ trình đọc Fundamentals of DevOps and Software Delivery (Yevgeniy Brikman, O'Reilly) — tuần 1–6, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const devopsWeeksPart1 = [
  {
    id: "do-w1",
    week: "Tuần 1",
    title: "Deploy ứng dụng đầu tiên: server, PaaS, IaaS và lộ trình DevOps",
    goal: "Deploy được một ứng dụng lên PaaS hoặc IaaS và biện luận được lựa chọn hosting phù hợp với giai đoạn của công ty.",
    practice: "Viết app.js như Ví dụ 1-1, chạy ở local rồi deploy lên Render (hoặc một EC2 instance) và lưu lại URL cùng output; xong thì xóa service hoặc terminate instance. Sau đó viết nửa trang: hệ thống bạn đang làm ở bước nào trong chín bước, dựa trên dấu hiệu nào, và một bước nhỏ tiếp theo tự nó đã có giá trị.",
    resources: [
      { label: "Chương 1 — Cách deploy ứng dụng của bạn", href: "#/docs/devops-01" },
      { label: "render.com — Render pricing", href: "https://render.com/pricing" },
      { label: "aws.amazon.com — AWS Free Tier", href: "https://aws.amazon.com/free" },
    ],
    items: [
      {
        id: "do-w1-1",
        text: "Từ localhost lên server: vì sao máy cá nhân không phải nơi chạy production",
        lesson: `**Mục tiêu.** Chạy được ứng dụng mẫu ở local và nêu được những khác biệt khiến bạn phải chạy nó trên server.

**Đọc.** [Ví dụ: Deploy ứng dụng mẫu trên máy cục bộ](#/docs/devops-01) — tự gõ Ví dụ 1-1, để ý hai chỗ đánh số: phản hồi status 200 và port lấy từ biến môi trường \`PORT\`, mặc định 8080. Rồi [Deploy ứng dụng lên server](#/docs/devops-01): dừng ở khái niệm loopback network interface và bốn khác biệt giữa server với máy cá nhân (security, availability, performance, collaboration), kết bằng Điểm cốt lõi 1. Cuối cùng [Hosting on-prem và trên cloud](#/docs/devops-01) để lấy mốc AWS ra đời năm 2006 và định nghĩa IaaS so với PaaS.

**Bẫy.** Sách yêu cầu Node.js tối thiểu bản 21. Bản 21 và 23 nay đã EOL, nên khi làm theo hãy cài một bản LTS mới hơn. Bẫy thứ hai: nghĩ rằng ứng dụng đã chạy được ở localhost thì chỉ cần mở cho người khác truy cập vào máy mình. Sách nói rõ đừng bao giờ đưa ứng dụng đang chạy trên máy cá nhân ra bên ngoài.

**Tự kiểm tra.** Vì sao ứng dụng chạy trên localhost không truy cập được từ máy khác, và máy cá nhân thua server ở những điểm nào?`,
      },
      {
        id: "do-w1-2",
        text: "Cùng một ứng dụng trên Render (PaaS) và trên EC2 (IaaS)",
        lesson: `**Mục tiêu.** Deploy được ứng dụng theo hai cách và kể được cái gì PaaS cho sẵn mà IaaS bắt bạn tự dựng.

**Đọc.** [Ví dụ: Deploy ứng dụng qua PaaS (Render)](#/docs/devops-01) — Bảng 1-1 là cấu hình cần điền; đọc kỹ hai đoạn cuối về việc "phép màu" của PaaS vừa là điểm mạnh vừa là điểm yếu. Rồi [Ví dụ: Deploy ứng dụng qua IaaS (AWS)](#/docs/devops-01): lướt ảnh console, dừng ở ba nhóm IaaS (VPS, CDN, cloud provider), Ví dụ 1-2 (user data script) và Bảng 1-2 liệt kê năm vấn đề của cách làm này: root user, port 80, giới hạn 16 KB, không giám sát process, chỉ một process Node.js.

**Bẫy.** Sách viết security group mặc định không cho traffic nào vào hay ra. Thực tế security group mới chặn inbound nhưng cho phép mọi outbound, nhờ vậy user data script mới tải được Node.js. AWS free tier cũng đã đổi sang cơ chế credit cho tài khoản tạo từ 7/2025, và repo \`pub_23.x\` trong script trỏ tới bản Node.js đã EOL. Xong việc nhớ terminate instance.

**Tự kiểm tra.** Script ở Ví dụ 1-2 dùng \`nohup\` và \`&\` để làm gì, và vì sao như vậy vẫn chưa đủ cho production?`,
      },
      {
        id: "do-w1-3",
        text: "On prem hay cloud, PaaS hay IaaS: tiêu chí chọn",
        lesson: `**Mục tiêu.** Cho một tình huống cụ thể, chọn được on prem, cloud hay hybrid, rồi PaaS hay IaaS, kèm lý do.

**Đọc.** [So sánh các lựa chọn deployment](#/docs/devops-01), lần lượt: [Khi nào nên chọn cloud](#/docs/devops-01) (bảy lợi thế; ví dụ elasticity 10 server so với 50 server), [Khi nào nên chọn on prem](#/docs/devops-01) (bốn trường hợp) kèm sidebar về vendor lock-in — đọc kỹ lập luận *x* và *y*, rồi [Khi nào nên chọn hybrid](#/docs/devops-01). Tiếp theo [Khi nào nên chọn PaaS](#/docs/devops-01) và [Khi nào nên chọn IaaS](#/docs/devops-01): chép ra bốn tín hiệu buộc rời PaaS (tải, quy mô công ty, availability, security và compliance) cùng các Điểm cốt lõi 2, 3, 4.

**Bẫy.** "Chỉ dùng dịch vụ phổ thông để tránh lock-in" nghe an toàn, nhưng sách cho rằng đa số trường hợp chỉ phí thời gian: bạn trả chắc chắn thêm *x* tháng để có thể tiết kiệm *y* tháng, may lắm thì hòa vốn. Bẫy nữa: coi on prem là an toàn hơn cloud; sách gọi đó là quan niệm sai lầm. Cũng đừng nghĩ phải tự làm mọi thứ mới là DevOps: nên dành càng ít thời gian cho software delivery càng tốt.

**Tự kiểm tra.** Một startup năm người chưa có hạ tầng nên bắt đầu ở đâu, và những tín hiệu nào sẽ buộc họ đổi?`,
      },
      {
        id: "do-w1-4",
        text: "Chín bước tiến hóa và nguyên tắc áp dụng từng bước",
        lesson: `**Mục tiêu.** Đặt được hệ thống của bạn vào một trong chín bước và tách một sáng kiến lớn thành các bước nhỏ tự có giá trị.

**Đọc.** [Sự tiến hóa của DevOps](#/docs/devops-01) — xem Hình 1-10 đến 1-18 như một bản đồ; chú ý sách nói phần lớn dự án không cần đi quá ba bước đầu, microservices và infrastructure as code nằm ở bước 6, internal developer platform ở bước 9. Mỗi gạch đầu dòng ghi số chương sẽ học kỹ, không cần nhớ hết. Rồi [Áp dụng các thực hành DevOps](#/docs/devops-01): đọc kỹ số liệu dự án lớn (chỉ 1 trên 10 dự án trên 10 triệu đô hoàn thành đúng hạn và ngân sách) và ví dụ false incrementalism ba bước UI, backend, dữ liệu. Đóng bằng [Kết luận](#/docs/devops-01) với sáu điểm cốt lõi và ý minimum effective dose.

**Bẫy.** Coi chín bước là checklist phải đi đúng thứ tự. Sách nói đó chỉ là mô hình đơn giản hóa: các bước liên tục hơn, có thể đổi thứ tự, ví dụ đưa một ít infrastructure as code từ bước 2 rồi tăng dần. Cũng đừng bắt chước kiến trúc của công ty lớn hơn mình nhiều lần.

**Tự kiểm tra.** Thế nào là false incrementalism, và một kế hoạch di chuyển đúng kiểu incremental khác ở chỗ nào?`,
      },
    ],
  },
  {
    id: "do-w2",
    week: "Tuần 2",
    title: "Infrastructure as code: bốn nhóm công cụ và cách kết hợp",
    goal: "Phân biệt được ad hoc script, configuration management, server templating, provisioning và chọn đúng công cụ (hoặc tổ hợp) cho một việc cụ thể.",
    practice: "Viết một module OpenTofu tạo ít nhất một resource (EC2 như Ví dụ 2-10, hoặc một provider chạy local nếu chưa có tài khoản cloud), chạy plan, apply, sửa một thuộc tính, apply lại rồi destroy. Lưu output plan của từng lần và ghi một dòng giải thích ký hiệu +, ~, - bạn thấy.",
    resources: [
      { label: "Chương 2 — Cách quản lý hạ tầng bằng Infrastructure as Code", href: "#/docs/devops-02" },
      { label: "packer.io — Packer", href: "https://www.packer.io/" },
      { label: "github.com/brikis98 — mã ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
    ],
    items: [
      {
        id: "do-w2-1",
        text: "Vì sao IaC, và giới hạn của ad hoc script",
        lesson: `**Mục tiêu.** Nêu được lợi ích của IaC và dùng sáu tiêu chí phân loại IaC để chỉ ra một Bash script thiếu gì.

**Đọc.** Phần mở đầu [Chương 2. Cách quản lý hạ tầng bằng Infrastructure as Code](#/docs/devops-02) với ba hệ quả của ClickOps và Bảng 2-1. [Lợi ích của IaC](#/docs/devops-02) đọc lướt bảy ý. Rồi [Ví dụ: Deploy một EC2 instance bằng Bash script](#/docs/devops-02): theo năm chỗ đánh số của Ví dụ 2-1. Trọng tâm là [Ad hoc script so sánh thế nào](#/docs/devops-02) — chép sáu tiêu chí (CRUD, scale, deployment strategy, idempotency, tính nhất quán, độ dài dòng) thành cột của một bảng, điền dần qua ba mục sau.

**Bẫy.** Tưởng rằng có script là đã "quản lý" hạ tầng. Sách nói ad hoc script giúp tạo nhanh hơn nhưng không giúp quản lý: nó không đọc được trạng thái hiện tại, không xóa được gì. Script hợp với việc nhỏ làm một lần (Điểm cốt lõi 1). Ví dụ dùng user data cũ của chương 1, vẫn trỏ tới Node.js \`pub_23.x\` đã EOL.

**Tự kiểm tra.** Chạy Ví dụ 2-1 lần thứ hai thì chuyện gì xảy ra, và tính chất nào đang thiếu?`,
      },
      {
        id: "do-w2-2",
        text: "Configuration management với Ansible, và mutable so với immutable",
        lesson: `**Mục tiêu.** Đọc hiểu được playbook, inventory, role và giải thích được configuration drift.

**Đọc.** [Công cụ configuration management](#/docs/devops-02) cho management server, agent và bài toán con gà quả trứng. [Ví dụ: Deploy một EC2 instance bằng Ansible](#/docs/devops-02) đọc lướt Ví dụ 2-2. Đọc kỹ [Ví dụ: Cấu hình một server bằng Ansible](#/docs/devops-02): inventory động (Ví dụ 2-4), group variable (2-5), cấu trúc thư mục role và các task ở 2-7. Rồi [Công cụ configuration management so sánh thế nào](#/docs/devops-02), dừng ở ví dụ xóa sai thứ tự với \`state: absent\`, task \`yum\` so với task \`shell\`, và đoạn cattle versus pets.

**Bẫy.** Cho rằng dùng Ansible thì tự khắc idempotent. Sách chỉ ra task \`shell\` chạy \`node\` không idempotent: lần chạy sau thất bại vì xung đột port 8080. Bẫy thứ hai: dùng công cụ này để quản lý chính các server; Điểm cốt lõi 2 nói nó hợp cho cấu hình bên trong server.

**Tự kiểm tra.** Vì sao \`yum\` chạy lại an toàn còn \`shell\` trong playbook này thì không, và mutable infrastructure dẫn tới vấn đề gì?`,
      },
      {
        id: "do-w2-3",
        text: "Server templating: VM image, container image và Packer",
        lesson: `**Mục tiêu.** Phân biệt được VM với container và đọc được một Packer template.

**Đọc.** [Công cụ server templating](#/docs/devops-02) với Hình 2-1: VM ảo hóa phần cứng, container chỉ ảo hóa user space; ghi lại đánh đổi về overhead và mức cô lập. [Ví dụ: Tạo VM image bằng Packer](#/docs/devops-02): theo năm chỗ đánh số của Ví dụ 2-8 (data, source, build, file provisioner, shell provisioner) và script 2-9. [Công cụ server templating so sánh thế nào](#/docs/devops-02) đọc kỹ vì sao chỉ cần thao tác create và vì sao idempotent từ thiết kế.

**Bẫy.** Phần giải thích ❸ của sách nói tên AMI được đặt theo tham số \`name\`; trong code, tham số đúng là \`ami_name\`. Bẫy thứ hai: tưởng \`packer build\` cho ra một server đang chạy ứng dụng. Kết quả chỉ là image đã cài sẵn mọi thứ, còn server build bị tắt sau khi chụp snapshot; bạn cần công cụ khác để deploy image đó.

**Tự kiểm tra.** Vì sao công cụ server templating chỉ cần hỗ trợ create trong CRUD, và container đánh đổi gì để boot trong vài mili giây?`,
      },
      {
        id: "do-w2-4",
        text: "Provisioning với OpenTofu, module, kết hợp công cụ và áp dụng IaC",
        lesson: `**Mục tiêu.** Dùng được vòng plan, apply, destroy, hiểu vai trò state file và chọn được tổ hợp công cụ.

**Đọc.** [Ví dụ: Deploy một EC2 instance bằng OpenTofu](#/docs/devops-02): Ví dụ 2-10 đến 2-13 và cách đọc ký hiệu trong plan. [Ví dụ: Cập nhật và hủy hạ tầng bằng OpenTofu](#/docs/devops-02) đọc kỹ đoạn về state file. [Ví dụ: Deploy một EC2 instance bằng OpenTofu module](#/docs/devops-02) để thấy root module và reusable module; [Ví dụ: Deploy một EC2 instance bằng OpenTofu Registry module](#/docs/devops-02) lướt lấy \`ref\` và \`version\`. Kết bằng [Công cụ provisioning so sánh thế nào](#/docs/devops-02), [Kết hợp nhiều công cụ IaC](#/docs/devops-02) (Hình 2-2 đến 2-4) và [Áp dụng IaC](#/docs/devops-02).

**Bẫy.** Ví dụ 2-10 dùng \`aws_security_group_rule\`; AWS provider nay khuyến nghị \`aws_vpc_security_group_ingress_rule\`. Đừng chạy \`destroy\` ở production vì không có undo. Cũng đừng áp dụng IaC chỉ vì nghe là best practice: startup tí hon hay prototype có thể làm tay.

**Tự kiểm tra.** State file giúp OpenTofu làm được gì mà Bash script không làm được, và vì sao nên bỏ khối \`provider\` khỏi reusable module?`,
      },
    ],
  },
  {
    id: "do-w3",
    week: "Tuần 3",
    title: "Orchestration: bài toán cốt lõi, server và VM orchestration",
    goal: "Kể được các bài toán orchestration cốt lõi và so sánh được cách server orchestration và VM orchestration deploy, cân bằng tải, rollout bản cập nhật.",
    practice: "Chọn một ứng dụng bạn đang chạy, lập bảng mười bài toán orchestration cốt lõi và ghi mỗi bài toán hiện do ai hoặc công cụ nào lo. Sau đó chạy ba replica của một web app nhỏ sau một load balancer (VM hoặc máy local đều được), cập nhật lần lượt từng replica trong khi một vòng curl chạy liên tục, rồi lưu log output.",
    resources: [
      { label: "Chương 3 — Cách quản lý ứng dụng bằng công cụ Orchestration", href: "#/docs/devops-03" },
      { label: "github.com/brikis98 — mã ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
    ],
    items: [
      {
        id: "do-w3-1",
        text: "Orchestration là gì và mười bài toán cốt lõi",
        lesson: `**Mục tiêu.** Giải thích được vì sao một replica là chưa đủ và gọi tên được từng bài toán mà công cụ orchestration phải giải.

**Đọc.** Phần mở đầu [Chương 3. Cách quản lý ứng dụng bằng công cụ Orchestration](#/docs/devops-03): ba loại gián đoạn khi chỉ có một bản sao (phần cứng, phần mềm, tải), khái niệm single point of failure và replica, rồi bốn nhóm orchestration. Đọc kỹ [Giới thiệu về Orchestration](#/docs/devops-03). Chép mười bài toán cốt lõi: deployment, scheduling, rollback, auto scaling, auto healing, load balancing, cấu hình, quản lý secret, giao tiếp giữa các service, quản lý đĩa. Bạn sẽ dùng lại danh sách này khi đọc Bảng 3-1 ở tuần sau. Dừng lại ở hai cặp khái niệm: vertical và horizontal scaling, service discovery và service mesh.

**Bẫy.** Đồng nhất orchestration với Kubernetes. Sách nói nhiều người ngày nay nghĩ vậy, nhưng các nhu cầu này có từ khi lập trình viên đầu tiên chạy ứng dụng cho người khác dùng; ai chạy production cũng phải giải hầu hết chúng, bằng công cụ hay bằng script tự chắp.

**Tự kiểm tra.** Một replica duy nhất có thể gây gián đoạn vì những lý do nào, và scheduling là quyết định điều gì?`,
      },
      {
        id: "do-w3-2",
        text: "Server orchestration: Ansible, PM2, nginx và rolling deployment",
        lesson: `**Mục tiêu.** Mô tả được một deployment server orchestration hoàn chỉnh và giải thích được \`serial\`, \`max_fail_percentage\`.

**Đọc.** [Server Orchestration](#/docs/devops-03) với Điểm cốt lõi 1. [Ví dụ: Deploy ứng dụng an toàn và đáng tin cậy bằng Ansible](#/docs/devops-03): theo ba cải tiến (không chạy bằng root, có process supervisor PM2, cluster mode dùng mọi CPU) qua Ví dụ 3-3 đến 3-6. [Ví dụ: Deploy load balancer bằng Ansible và nginx](#/docs/devops-03) đọc lướt, chú ý round-robin và cách Jinja lấy private address cho biến \`servers\`. Đọc kỹ [Ví dụ: Rollout bản cập nhật bằng Ansible](#/docs/devops-03), Ví dụ 3-11.

**Bẫy.** Xem cách dựng nhiều EC2 bằng Ansible ở đây là chuẩn cloud. Chú thích 1 của chương nói đây chỉ để minh họa tập server cố định, không idiomatic. Repo \`pub_23.x\` trong Ví dụ 3-4 thuộc Node.js đã EOL; khi làm thật hãy dùng bản LTS.

**Tự kiểm tra.** Với ba server, \`serial: 1\` và \`max_fail_percentage: 30\`, lúc rollout có mấy server phục vụ, và một server lỗi thì chuyện gì xảy ra?`,
      },
      {
        id: "do-w3-3",
        text: "VM orchestration: image Packer, Auto Scaling group và ALB",
        lesson: `**Mục tiêu.** Vẽ được đường đi từ AMI tới một endpoint duy nhất, nêu vai trò launch template, ASG, security group, ALB.

**Đọc.** [VM Orchestration](#/docs/devops-03) với bốn bước và Điểm cốt lõi 2. [Ví dụ: Build VM image bằng Packer](#/docs/devops-03) lướt, chú ý \`app-user\` và PM2 được nướng sẵn vào image. [Ví dụ: Deploy VM image trong Auto Scaling Group bằng OpenTofu](#/docs/devops-03): ba resource của module \`asg\`, các tham số ở Ví dụ 3-16 (\`min_size\` 3, \`max_size\` 10), ghi chú default VPC. Đọc kỹ [Ví dụ: Deploy Application Load Balancer bằng OpenTofu](#/docs/devops-03): năm ưu điểm của managed load balancer, health check và hai tác động của \`target_group_arns\`.

**Bẫy.** Tưởng ASG tự phát hiện ứng dụng chết. Mặc định nó chỉ thay instance khi instance crash; ứng dụng crash mà máy còn chạy thì ASG không biết, cho tới khi bạn đặt \`target_group_arns\` để dùng health check của ALB.

**Tự kiểm tra.** ALB coi một server là healthy khi nào, và đặt \`target_group_arns\` làm thay đổi hai hành vi gì của ASG?`,
      },
      {
        id: "do-w3-4",
        text: "Rollout bằng instance refresh: thay server thay vì sửa server",
        lesson: `**Mục tiêu.** Giải thích được ba tham số instance refresh và so sánh được với rolling deployment bằng Ansible.

**Đọc.** [Ví dụ: Rollout bản cập nhật bằng OpenTofu và Auto Scaling Group](#/docs/devops-03). Đọc kỹ Ví dụ 3-21: \`min_healthy_percentage\` 100, \`max_healthy_percentage\` 200, \`auto_rollback\`. Theo chuỗi nguyên nhân trong plan output: AMI ID mới làm launch template đổi version, từ đó kích hoạt instance refresh. Xem Hình 3-1, rồi đọc log vòng curl: hai thông điệp xen kẽ một lúc trước khi chỉ còn bản mới; cả quá trình khoảng năm phút.

**Bẫy.** Nghĩ zero-downtime nghĩa là người dùng chỉ thấy một phiên bản. Log của sách cho thấy \`Hello, World!\` và \`Fundamentals of DevOps!\` luân phiên, nên bản cũ và mới phải chạy song song được. Bài tập trong chương cũng nhắc: để ASG lấy AMI mới nhất tiện cho dev, còn production nên chỉ định chính xác version.

**Tự kiểm tra.** Với cluster ba instance, trong lúc instance refresh có tối đa bao nhiêu instance, và instance cũ bị gỡ khi nào?`,
      },
    ],
  },
  {
    id: "do-w4",
    week: "Tuần 4",
    title: "Container, Kubernetes, serverless và chọn công cụ orchestration",
    goal: "Deploy được một ứng dụng Docker hóa bằng Kubernetes Deployment và Service, giải thích được mô hình FaaS, và chọn cách orchestration dựa trên Bảng 3-1, 3-2.",
    practice: "Viết Dockerfile cho một web app nhỏ, chạy trên Kubernetes local với Deployment ba replica và Service, rồi rollout v2 với maxUnavailable bằng 0 trong khi vòng curl chạy. Ghi lại output get pods lúc đang rollout, sau đó viết nửa trang chọn một trong bốn cách orchestration cho app đó, nêu ít nhất ba dòng của Bảng 3-1 hoặc 3-2.",
    resources: [
      { label: "Chương 3 — Cách quản lý ứng dụng bằng công cụ Orchestration", href: "#/docs/devops-03" },
      { label: "kubernetes.io — cài kubectl", href: "https://kubernetes.io/docs/tasks/tools" },
      { label: "docs.docker.com — cài Docker", href: "https://docs.docker.com/get-docker" },
    ],
    items: [
      {
        id: "do-w4-1",
        text: "Container orchestration và Docker: cô lập, image, Dockerfile",
        lesson: `**Mục tiêu.** Nêu được vì sao container được chuộng hơn VM và đọc được từng dòng một Dockerfile.

**Đọc.** [Container Orchestration](#/docs/devops-03): năm ưu điểm, con số build-và-deploy 5–30 phút với VM so với 1–5 phút với container, Điểm cốt lõi 3. Làm theo [Ví dụ: Khóa học cấp tốc về Docker](#/docs/devops-03) để tự thấy file \`test.txt\` biến mất ở container mới nhưng còn khi \`docker start\` lại container cũ. Đọc kỹ [Ví dụ: Tạo Docker image cho ứng dụng Node.js](#/docs/devops-03): sáu dòng của Ví dụ 3-23, build context và cờ \`-p\`.

**Bẫy.** Tưởng \`EXPOSE 8080\` làm port truy cập được từ host. Nó chỉ công bố thông tin; muốn gọi được phải chạy với \`-p 8080:8080\`. Đừng bê PM2 vào container: công cụ orchestration đã giám sát process. Image \`node:21.7\` đã cũ, hãy dùng bản LTS.

**Tự kiểm tra.** Vì sao \`curl localhost:8080\` bị Connection refused dù app đang nghe, và Dockerfile này tăng bảo mật bằng dòng nào?`,
      },
      {
        id: "do-w4-2",
        text: "Kubernetes từ local tới EKS: Deployment, Service, rolling update, ECR",
        lesson: `**Mục tiêu.** Nêu vai trò control plane, worker node, Deployment, Pod, Service và những việc phải thêm khi lên EKS.

**Đọc.** [Ví dụ: Deploy ứng dụng Docker hóa bằng Kubernetes](#/docs/devops-03): Hình 3-2, reconciliation loop, mười một chú giải của Ví dụ 3-24. [Ví dụ: Deploy load balancer bằng Kubernetes](#/docs/devops-03) và [Ví dụ: Rollout bản cập nhật bằng Kubernetes](#/docs/devops-03): \`port\` 80, \`targetPort\` 8080, \`maxSurge\` 3, \`maxUnavailable\` 0. Trên AWS, lướt [Ví dụ: Deploy Kubernetes cluster trong AWS bằng EKS](#/docs/devops-03), đọc kỹ cảnh báo \`amd64\`/\`arm64\` ở [Ví dụ: Push Docker image lên ECR](#/docs/devops-03), rồi [Ví dụ: Deploy ứng dụng Docker hóa vào EKS cluster](#/docs/devops-03).

**Bẫy.** EKS không thuộc free tier: control plane 0,10 USD mỗi giờ (tính đến tháng 4/2025). Version 1.32 đã cũ. Output \`describe deployment\` hiện sẵn 0 max unavailable, 3 max surge trước cả khi bạn thêm cấu hình đó; đừng dựa vào nó.

**Tự kiểm tra.** Deployment biết quản lý Pod nào nhờ đâu, và vì sao image build trên Mac dòng M có thể không chạy trên EKS của ví dụ?`,
      },
      {
        id: "do-w4-3",
        text: "Serverless: mô hình FaaS với AWS Lambda",
        lesson: `**Mục tiêu.** Kể được lợi ích và hạn chế của FaaS và deploy được một function có URL.

**Đọc.** Đọc kỹ [Serverless Orchestration](#/docs/devops-03): năm bước FaaS, Điểm cốt lõi 4, scale to zero, rồi danh sách hạn chế (giới hạn kích thước, tối đa 15 phút với Lambda, đĩa ephemeral, cold start, kết nối lâu dài cần RDS Proxy) và hai nghĩa mở rộng là serverless container, serverless database. [Ví dụ: Deploy serverless function bằng AWS Lambda](#/docs/devops-03) theo bảy tham số của Ví dụ 3-33. [Ví dụ: Tạo Lambda function URL](#/docs/devops-03) và [Ví dụ: Rollout bản cập nhật bằng AWS Lambda](#/docs/devops-03) đọc lướt.

**Bẫy.** Code đặt tên function là \`lambda-sample\` nhưng văn bản bảo tìm \`sample-app-lambda\` trong console; hãy tìm theo tên trong code. Runtime \`nodejs20.x\` đã EOL. Serverless cũng không có nghĩa là không có server, chỉ là provider quản lý thay bạn.

**Tự kiểm tra.** Cold start xảy ra trong những tình huống nào, và giá FaaS khác các cách orchestration khác ra sao?`,
      },
      {
        id: "do-w4-4",
        text: "So sánh bốn cách orchestration: chức năng và phi chức năng",
        lesson: `**Mục tiêu.** Bảo vệ được một lựa chọn công cụ bằng cả functional lẫn nonfunctional requirement.

**Đọc.** [So sánh các lựa chọn Orchestration](#/docs/devops-03). Đọc ghi chú "Nén có mất mát" trước. Ở Bảng 3-1, tìm các ô **Kém** của server orchestration và giải thích từng ô, nhất là rollback trên hạ tầng mutable; đọc ba chú thích a, b, c. Ở Bảng 3-2, đánh dấu chỗ container và serverless thua: bảo trì, debugging, performance tuning, dễ học, tác vụ chạy lâu. Kết bằng [Kết luận](#/docs/devops-03) với bốn điểm cốt lõi.

**Bẫy.** Chọn Kubernetes hoặc Lambda chỉ vì Bảng 3-1 toàn ô Xuất sắc. Sách nói các bài toán cốt lõi chỉ định công cụ làm cái gì, không nói làm tốt tới đâu, và dẫn các công ty vật lộn với cả hai. Ô "filesystem của Lambda là read-only" chưa đủ: thư mục \`/tmp\` ghi được, chỉ là tạm thời.

**Tự kiểm tra.** Container orchestration bị xếp Kém ở những khía cạnh phi chức năng nào, và cách nào không hợp với tác vụ chạy lâu?`,
      },
    ],
  },
  {
    id: "do-w5",
    week: "Tuần 5",
    title: "Version control, build system và automated test",
    goal: "Dựng được một repo có lịch sử commit atomic, build bằng một lệnh và bộ test tự động, và giải thích được nên đầu tư vào loại test nào.",
    practice: "Lấy một dự án nhỏ của bạn, thêm .gitignore, một lệnh build và một lệnh test chạy được sau khi clone sạch. Sửa một bug theo kiểu test-driven: commit test thất bại, rồi commit phần sửa. Nộp git log và output test trước và sau khi sửa.",
    resources: [
      { label: "Chương 4 — Cách version, build và test code", href: "#/docs/devops-04" },
      { label: "cbea.ms — How to Write a Good Commit Message", href: "https://cbea.ms/git-commit" },
      { label: "jestjs.io — Jest", href: "https://jestjs.io/" },
    ],
    items: [
      {
        id: "do-w5-1",
        text: "Version control: Git, commit, code review và bảo vệ code",
        lesson: `**Mục tiêu.** Viết được commit message tốt, tách được thay đổi thành commit và PR atomic, kể được hai biện pháp bảo vệ repo.

**Đọc.** Phần mở đầu [Chương 4. Cách version, build và test code](#/docs/devops-04) (ba vấn đề khi làm theo đội). [Ví dụ: Biến code thành Git repo](#/docs/devops-04): giải thích được vì sao từng dòng của Ví dụ 4-1 bị loại; [Ví dụ: Lưu code trên GitHub](#/docs/devops-04) lướt. Đọc kỹ từ [Khuyến nghị về Version Control](#/docs/devops-04) đến hết [Bảo vệ code của bạn](#/docs/devops-04): tóm tắt dưới 50 ký tự, bối cảnh trả lời cái gì và vì sao, review giảm tỷ lệ lỗi 50%–80%, ba cách review, signed commit và branch protection.

**Bẫy.** Tin vào tên tác giả hiện trong log. Sách chỉ ra \`git config\` cho đặt username, email bất kỳ, nên có thể giả mạo người khác; signed commit mới xác thực được. Bẫy khác: gộp tính năng, bug fix và refactor vào một PR, đó nên là ba PR.

**Tự kiểm tra.** Commit message tốt gồm những gì, và branch protection chặn được gì khi một tài khoản developer bị chiếm?`,
      },
      {
        id: "do-w5-2",
        text: "Build system và quản lý dependency bằng npm",
        lesson: `**Mục tiêu.** Ghi được thao tác của dự án vào build và giải thích được vai trò lock file.

**Đọc.** [Build System](#/docs/devops-04) với Điểm cốt lõi 2. [Ví dụ: Cấu hình build bằng npm](#/docs/devops-04): vì sao \`npm start\` hơn \`node app.js\`, và script Ví dụ 4-5 lấy name, version từ *package.json* làm nguồn duy nhất. [Quản lý Dependency](#/docs/devops-04): ba loại dependency, bốn vấn đề của copy-paste, Điểm cốt lõi 3. [Ví dụ: Thêm dependency trong npm](#/docs/devops-04) đọc kỹ caret range \`^4.19.2\`, *package-lock.json*, *node_modules*, \`npm ci\`.

**Bẫy.** Nghĩ *package.json* đã đủ cố định phiên bản. Caret range cho phép cài 4.20.0; chỉ lock file giữ đúng phiên bản. Ví dụ 4-9 dùng \`npm ci --only=production\`; cách viết hiện nay là \`npm ci --omit=dev\`.

**Tự kiểm tra.** \`^4.19.2\` cho phép và cấm những phiên bản nào, và \`npm ci\` khác \`npm install\` ở đâu?`,
      },
      {
        id: "do-w5-3",
        text: "Automated test cho ứng dụng và cho hạ tầng",
        lesson: `**Mục tiêu.** Kể được các loại automated test và viết được một test bằng Jest, SuperTest hoặc \`tofu test\`.

**Đọc.** [Automated Testing](#/docs/devops-04): chuyện sắp xếp khách sạn với khoảng 40.000 lời gọi database, tám loại test từ compiler đến performance test, Điểm cốt lõi 4. [Ví dụ: Thêm automated test cho ứng dụng Node.js](#/docs/devops-04): vì sao tách *app.js* và *server.js*, Ví dụ 4-15, lỗi XSS (Hình 4-1) và cách sửa bằng test viết trước cùng EJS. [Ví dụ: Thêm automated test cho code OpenTofu](#/docs/devops-04): hai block \`run\` và hai \`assert\` của Ví dụ 4-23.

**Bẫy.** Tưởng \`tofu test\` chỉ giả lập. Nó chạy \`apply\` tạo resource thật rồi \`destroy\` ở cuối, mất vài phút và cần credential AWS. Đường dẫn *lambda-sample-app* trong sách gõ sai; thư mục đúng là *lambda-sample*.

**Tự kiểm tra.** Lỗ hổng ở endpoint \`/name/:name\` là gì, và EJS chặn nó bằng cách nào?`,
      },
      {
        id: "do-w5-4",
        text: "Test pyramid, test cái gì và TDD",
        lesson: `**Mục tiêu.** Lập được chiến lược test cho một dự án dựa trên chi phí và rủi ro.

**Đọc.** [Khuyến nghị về Testing](#/docs/devops-04). Ở [Test pyramid](#/docs/devops-04), đọc Bảng 4-1 theo hàng: loại nào bắt được tương tác giữa các unit, loại nào bắt chức năng hệ thống; rồi Hình 4-2. [Test cái gì](#/docs/devops-04): bốn yếu tố để cân nhắc. [Test-driven development](#/docs/devops-04): sáu bước, biến thể cho legacy codebase và test-driven bug fixing. Đọc [Kết luận](#/docs/devops-04) để gom sáu điểm cốt lõi.

**Bẫy.** Đặt mục tiêu 100% coverage hoặc ép TDD cho mọi việc. Tác giả nói mình không theo quan điểm đó, và exploratory coding có thể không hợp TDD vì chưa biết kết quả mong đợi. Chú thích a của Bảng 4-1: unit test cho infrastructure code thường chậm, đừng suy từ application code sang.

**Tự kiểm tra.** Đáy test pyramid gồm những loại nào, và bốn yếu tố quyết định mức đầu tư vào test là gì?`,
      },
    ],
  },
  {
    id: "do-w6",
    week: "Tuần 6",
    title: "Continuous integration và continuous delivery",
    goal: "Giải thích được CI, CD và các deployment strategy, rồi dựng được một pipeline tự chạy test, plan và apply với quyền tối thiểu.",
    practice: "Trên một repo GitHub của bạn, thêm workflow chạy test khi push, cố ý làm một test fail trong PR rồi sửa cho xanh. Thêm một feature toggle đọc từ biến môi trường, mặc định tắt, có test cho cả hai nhánh. Viết nửa trang chọn deployment strategy cho một dịch vụ bạn biết, dựa trên bốn khía cạnh của Bảng 5-1.",
    resources: [
      { label: "Chương 5 — Cách thiết lập Continuous Integration và Continuous Delivery", href: "#/docs/devops-05" },
      { label: "opengitops.dev — nguyên tắc GitOps", href: "https://opengitops.dev/" },
      { label: "pre-commit.com — pre-commit framework", href: "https://pre-commit.com/" },
    ],
    items: [
      {
        id: "do-w6-1",
        text: "Continuous integration: trunk-based development và thay đổi lớn",
        lesson: `**Mục tiêu.** Trả lời được ba câu hỏi hay gặp về trunk-based development: conflict, build hỏng, thay đổi kéo dài.

**Đọc.** Phần mở đầu [Chương 5. Cách thiết lập Continuous Integration và Continuous Delivery](#/docs/devops-05) (release train ở LinkedIn), rồi [Continuous Integration](#/docs/devops-05) với ví dụ ISS và Điểm cốt lõi 1. [Xử lý merge conflict](#/docs/devops-05): phép so 10 file sau một ngày với 500 file sau ba tháng trên repo 10,000 file. [Ngăn breakage bằng self-testing build](#/docs/devops-05): CI server và tự revert. Đọc kỹ [Branch by abstraction](#/docs/devops-05) (Hình 5-2 đến 5-5) và [Feature toggle](#/docs/devops-05) (Ví dụ 5-1).

**Bẫy.** Tưởng có CI server là đã làm CI. CI theo sách là mọi developer merge công việc đều đặn, thường hằng ngày; feature branch sống hàng tuần là late integration dù có chạy test.

**Tự kiểm tra.** Vì sao merge một tính năng dở dang vào \`main\` vẫn an toàn khi dùng feature toggle, và branch by abstraction bắt đầu bằng bước nào?`,
      },
      {
        id: "do-w6-2",
        text: "Self-testing build với GitHub Actions và xác thực cho máy",
        lesson: `**Mục tiêu.** Đọc hiểu một workflow và giải thích được vì sao OIDC hơn access key dài hạn.

**Đọc.** [Ví dụ: Chạy automated test cho ứng dụng trong GitHub Actions](#/docs/devops-05): bảy chú giải của Ví dụ 5-2 (\`on\`, \`jobs\`, runner, \`uses\`, \`run\`). Đọc kỹ [Machine user credential và credential được provision tự động](#/docs/devops-05): bốn lý do không dùng credential của người thật, Điểm cốt lõi 4. [Ví dụ: Cấu hình OIDC với AWS và GitHub Actions](#/docs/devops-05) lướt, chú ý trust policy giới hạn repo. [Ví dụ: Chạy automated test cho hạ tầng trong GitHub Actions](#/docs/devops-05): \`id-token: write\`, \`TF_VAR_name\` duy nhất, \`-backend=false\`.

**Bẫy.** Dán access key hoặc token cá nhân vào CI cho nhanh. Người đó nghỉ việc là tự động hóa hỏng, và audit log không còn tách được ai làm gì. Machine user tốt hơn nhưng vẫn là long-lived credential phải copy tay.

**Tự kiểm tra.** OIDC hơn machine user ở hai điểm nào, và vì sao workflow test hạ tầng phải đặt \`name\` khác nhau cho mỗi lần chạy?`,
      },
      {
        id: "do-w6-3",
        text: "Continuous delivery và các deployment strategy",
        lesson: `**Mục tiêu.** Chọn được core strategy và add-on cho một ứng dụng stateless hoặc stateful.

**Đọc.** [Continuous Delivery](#/docs/devops-05): định nghĩa, khác gì continuous deployment, Điểm cốt lõi 5. [Các core deployment strategy](#/docs/devops-05): bốn chiến lược, Hình 5-10 đến 5-13. Đọc kỹ [So sánh các core deployment strategy](#/docs/devops-05), Bảng 5-1 cùng chú thích (a), (b). Tiếp [Các add-on deployment strategy](#/docs/devops-05) (canary, feature toggle, promotion; Hình 5-14 đến 5-16) và [So sánh các add-on deployment strategy](#/docs/devops-05), nhất là bốn "siêu năng lực" của feature toggle.

**Bẫy.** Coi blue-green luôn tốt nhất. Nó cần tăng gấp đôi resource, được Kém ở stateful app, và không phải công cụ nào cũng hỗ trợ. Feature toggle cũng không miễn phí: thêm nhánh rẽ, phải gỡ toggle cũ. Code hạ tầng thì không có canary hay toggle.

**Tự kiểm tra.** Stateful app có dữ liệu trên đĩa cục bộ nên dùng chiến lược nào, và feature toggle tách được hai việc gì?`,
      },
      {
        id: "do-w6-4",
        text: "Deployment pipeline: GitOps, plan và apply, bảo vệ deployment server",
        lesson: `**Mục tiêu.** Vẽ được pipeline từ commit tới \`apply\` và phân quyền đúng cho từng bước.

**Đọc.** [Deployment pipeline](#/docs/devops-05): năm bước và bốn nguyên tắc GitOps. [Ví dụ: Cấu hình pipeline GitOps tự động trong GitHub Actions](#/docs/devops-05), nhất là khung "pipeline đơn giản hóa". [Ví dụ: Dùng backend cho OpenTofu state](#/docs/devops-05) (S3, DynamoDB locking), [Ví dụ: Thêm IAM role cho deployment hạ tầng trong GitHub Actions](#/docs/devops-05), [Ví dụ: Định nghĩa pipeline cho deployment hạ tầng](#/docs/devops-05) (Ví dụ 5-14, 5-15). Đọc kỹ [Khuyến nghị cho deployment pipeline](#/docs/devops-05) tới hết [Bảo vệ deployment server](#/docs/devops-05).

**Bẫy.** Tưởng chạy pipeline khi có commit là đủ GitOps. Sách nói như vậy chưa reconcile drift xảy ra ở hệ thống thật. Output \`plan\` trong PR cũng có thể cũ nếu PR khác được deploy trước.

**Tự kiểm tra.** Vì sao role cho \`plan\` chỉ đọc còn role cho \`apply\` chỉ assume được từ \`main\`?`,
      },
    ],
  },
];
