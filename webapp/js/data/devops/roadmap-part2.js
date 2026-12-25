// Lộ trình đọc Fundamentals of DevOps and Software Delivery (Yevgeniy Brikman, O'Reilly) — tuần 7–12, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const devopsWeeksPart2 = [
  {
    id: "do-w7",
    week: "Tuần 7",
    title: "Nhiều environment và nhiều codebase: chia để trị và cái giá phải trả",
    goal: "Chọn được mức cô lập environment cho một hệ thống và quyết định có nên tách một phần code thành library hay service, kèm chi phí đo được của quyết định đó.",
    practice: "Lấy một hệ thống bạn đang bảo trì và viết một trang: hiện có những environment nào, cô lập ở mức nào trong sáu mức của sách, cấu hình nào đọc lúc build và cấu hình nào đọc lúc runtime. Sau đó xem lịch sử commit gần đây, chỉ ra một nhóm file luôn đổi cùng nhau và ghi rõ tách hay không tách, vì sao.",
    resources: [
      { label: "Chương 6 — Cách làm việc với nhiều team và environment", href: "#/docs/devops-06" },
      { label: "github.com/brikis98/devops-book — code ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
    ],
    items: [
      {
        id: "do-w7-1",
        text: "Vì sao cần nhiều environment, và sáu mức cô lập",
        lesson: `**Mục tiêu.** Nêu được lý do cụ thể để thêm một environment và chọn mức cô lập tương xứng với lý do đó.

**Đọc.** [Vì sao deploy qua nhiều environment](#/docs/devops-06): năm lý do, từ cô lập việc test tới tăng resiliency. Dừng ở bộ ba dev, stage, prod và ở Bảng 6-1; chép ra ba con số: đọc DRAM 100 ns, round trip trong data center 500.000 ns, California tới Australia 183.000.000 ns. Phần compliance đọc lấy ý: tách riêng environment PCI DSS để thu nhỏ phạm vi phải quản trị chặt. Rồi đọc kỹ [Cách thiết lập nhiều environment](#/docs/devops-06): sáu mức, từ logical environment (namespace) tới data center ở nhiều khu vực địa lý, xếp theo cô lập, resiliency và chi phí.

**Bẫy.** "Tạo namespace dev là đã cô lập." Sách xếp logical environment ở mức cô lập và resiliency thấp nhất: phần cứng, network bên dưới vẫn chung. Bẫy ngược lại: cứ chọn mức cao nhất. Nhiều region tốn kém nhất và có thể buộc bạn thiết kế lại kiến trúc, dù đó là cách duy nhất giảm latency và đáp ứng luật data residency.

**Tự kiểm tra.** Sáu mức được xếp theo thứ tự nào, và khi đi lên thang đó bạn được gì, mất gì? Yêu cầu nào chỉ mức cao nhất đáp ứng được?`,
      },
      {
        id: "do-w7-2",
        text: "Cái giá của nhiều environment: dữ liệu, cấu hình và tài khoản AWS",
        lesson: `**Mục tiêu.** Phân loại được một thiết lập cấu hình vào lúc build hay lúc runtime, và dựng được ba environment trên ba tài khoản từ cùng một bộ code.

**Đọc.** [Thách thức khi có nhiều environment](#/docs/devops-06): so active/standby với active/active; dừng ở phép tính chậm hơn 366 lần và Bảng 6-2 (push binary 37%, push cấu hình 31% số sự cố ở Google). Sau đó đọc [Ví dụ: Thiết lập nhiều tài khoản AWS](#/docs/devops-06): lý do mỗi environment một tài khoản, management account không chạy workload, Ví dụ 6-5 (mỗi environment một state file), các file \`.tfvars\` và Ví dụ 6-12 nạp file JSON theo \`ENV_NAME\`. Các lệnh apply lặp lại thì lướt.

**Bẫy.** Coi sửa cấu hình là thay đổi nhỏ, khỏi review. Bảng 6-2 cho thấy nó rủi ro gần như đổi code; tác giả khuyên để càng nhiều cấu hình lúc build càng tốt. Dùng biến trong khối \`backend\` hiện chỉ OpenTofu hỗ trợ, Terraform không làm được. AWS free tier cũng đã đổi sang cơ chế credit cho tài khoản tạo từ 7/2025, nên kiểm tra chi phí trước khi thực hành.

**Tự kiểm tra.** Khi nào nên đọc cấu hình lúc runtime thay vì lúc build? Vì sao active/standby không giúp gì cho latency?`,
      },
      {
        id: "do-w7-3",
        text: "Chia codebase: library có version và service qua mạng",
        lesson: `**Mục tiêu.** Phân biệt tách library với tách service, và đánh đúng số phiên bản theo SemVer cho một thay đổi.

**Đọc.** [Vì sao chia nhỏ codebase](#/docs/devops-06): bốn lý do; dừng ở Bảng 6-3 về mật độ bug tăng theo kích cỡ dự án. [Chia codebase thành nhiều library](#/docs/devops-06): ý cốt lõi là phụ thuộc vào versioned artifact thay vì mã nguồn (Hình 6-2 và 6-3), quy tắc \`MAJOR.MINOR.PATCH\`, và cập nhật tự động bằng Dependabot hay Renovate. [Chia codebase thành nhiều service](#/docs/devops-06) nói về process riêng, giao tiếp qua mạng, ba lợi thế; SOA, microservices, event-driven chỉ cần lướt.

**Bẫy.** Bảng 6-3 in hàng thứ hai là "2K–6K"; đúng phải là 2K–16K, vì hàng kế tiếp bắt đầu từ 16K. Đừng tưởng phải tách repo mới gọi là library: \`A\`, \`B\`, \`C\` vẫn có thể ở chung một repo, miễn phụ thuộc qua artifact. Và lợi thế "thay đổi không ảnh hưởng ai cho tới khi họ chủ động nâng" cũng là nhược điểm: dependency dễ bị bỏ quên, kèm lỗ hổng bảo mật.

**Tự kiểm tra.** Library đang ở \`1.2.3\`: phiên bản kế tiếp là gì nếu bạn sửa bug tương thích ngược, thêm chức năng tương thích ngược, hoặc phá API? Service khác library ở điểm nào khi chạy?`,
      },
      {
        id: "do-w7-4",
        text: "Chi phí của microservices và ví dụ frontend gọi backend trong Kubernetes",
        lesson: `**Mục tiêu.** Liệt kê được chi phí của việc tách codebase và lập kế hoạch đổi một public API mà không làm hỏng bên gọi.

**Đọc.** [Thách thức khi quản lý nhiều codebase](#/docs/devops-06): đi qua ba quy trình đổi tên \`foo\` thành \`bar\` và chuyện \`util-security.jar\` ở LinkedIn. [Thách thức về tích hợp](#/docs/devops-06): late integration và diamond dependency (Hình 6-5). [Thách thức khi quản lý nhiều service](#/docs/devops-06): đọc kỹ thứ tự deployment, debug, hạ tầng, hiệu năng. Cuối cùng làm [Ví dụ: Deploy microservice trong Kubernetes](#/docs/devops-06): backend dùng \`ClusterIP\`, frontend dùng \`LoadBalancer\`, gọi nhau bằng tên Service (Ví dụ 6-17).

**Bẫy.** "Microservices nhanh hơn vì scale được." Sách nói trừ việc scale độc lập, hiệu năng nhìn chung tệ hơn: lời gọi qua mạng chậm hơn đọc bộ nhớ ít nhất 5.000 lần, cộng chi phí serialization. Lời giải thích Ví dụ 6-21 ghi tên Service là \`sample-app-frontend-service\`, nhưng code và output dùng \`sample-app-frontend-loadbalancer\`.

**Tự kiểm tra.** Đổi tên một endpoint của service gồm những bước nào? Làm sao để \`A\` và \`B\` deploy được theo bất kỳ thứ tự nào?`,
      },
    ],
  },
  {
    id: "do-w8",
    week: "Tuần 8",
    title: "Networking: public, private, truy cập và giao tiếp giữa service",
    goal: "Vẽ được đường đi của một request từ DNS tới app server trong private subnet, và giải thích được mỗi lớp bảo vệ trên đường đó chặn điều gì.",
    practice: "Chọn một hệ thống bạn đang làm và vẽ sơ đồ network theo mẫu Hình 7-15: domain và DNS record, load balancer, public và private subnet kèm CIDR, đường truy cập của nhân viên, cách service tìm nhau. Đánh dấu mọi resource có public IP và ghi lý do cho từng cái. Kết thúc bằng ba chỗ mà chỉ một sai sót cấu hình là đủ gây sự cố, kèm lớp phòng thủ bạn sẽ thêm.",
    resources: [
      { label: "Chương 7 — Cách thiết lập Networking", href: "#/docs/devops-07" },
      { label: "github.com/brikis98/devops-book — code ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
      { label: "RFC 1918 — các dải địa chỉ private IP", href: "https://oreil.ly/2syTc" },
    ],
    items: [
      {
        id: "do-w8-1",
        text: "Public networking: từ địa chỉ IP tới DNS record",
        lesson: `**Mục tiêu.** Kể được đúng thứ tự các bước phân giải một tên miền, và cấu hình được một A record với TTL có chủ ý.

**Đọc.** [Địa chỉ Public IP](#/docs/devops-07): IPv4 32 bit (khoảng 4 tỷ địa chỉ), IPv6 128 bit, và chuỗi cấp phát IANA → internet registry → network operator → thiết bị. Đọc kỹ [Domain Name System](#/docs/devops-07): dừng ở Hình 7-1, ba bước phân giải (resolver, root, TLD, authoritative nameserver), bốn loại record A, AAAA, CNAME, TXT, và ý bạn chỉ thuê chứ không sở hữu domain. Cuối cùng là [Ví dụ: Đăng ký và cấu hình Domain Name trong Amazon Route 53](#/docs/devops-07): đọc kỹ Ví dụ 7-4 (\`aws_route53_record\`, \`ttl = 300\`) và output của \`dig\`; phần bấm chuột đăng ký domain thì lướt. Lưu ý đăng ký domain không nằm trong free tier (khoảng 14 USD một năm cho \`.com\`).

**Bẫy.** Sách viết root nameserver do IANA quản lý; thực tế các root server do 12 tổ chức độc lập vận hành, IANA quản lý dữ liệu của root zone. Sách cũng tả IPv4 là bốn nhóm số "hai chữ số", trong khi mỗi nhóm nhận giá trị từ 0 đến 255. Và đừng coi TTL chỉ là thiết lập hiệu năng: TTL cao giảm latency và tải cho DNS server nhưng thay đổi record lâu có hiệu lực hơn.

**Tự kiểm tra.** Khi bạn gõ \`www.google.com\`, resolver hỏi những nameserver nào theo thứ tự nào, mỗi nơi trả về gì? Tăng TTL thì được gì và mất gì?`,
      },
      {
        id: "do-w8-2",
        text: "Private network, defense in depth và VPC",
        lesson: `**Mục tiêu.** Đọc được một route table, tính được dải IP từ ký hiệu CIDR, và nói được điều gì khiến một subnet là public.

**Đọc.** [Private Networking](#/docs/devops-07): lập luận defense in depth (lâu đài ở Hình 7-3) và ba lợi ích của private network. [Physical Private Network](#/docs/devops-07): bốn đặc điểm, ba dải RFC 1918, cách đọc CIDR, và bốn loại gateway (load balancer, NAT gateway, forward proxy, ISP router); đọc kỹ forward proxy vì nó chặn data exfiltration. [Virtual Private Network](#/docs/devops-07): làm tay Bảng 7-2 với hai địa chỉ \`10.0.0.8\` và \`3.4.5.6\`; Bảng 7-3 về CNI plugin chỉ cần lướt. [Ví dụ: Tạo VPC trên AWS](#/docs/devops-07): Hình 7-8, VPC \`10.0.0.0/16\`, ba việc biến subnet thành public, và vì sao private instance có output public IP rỗng.

**Bẫy.** "Đã có security group thì deploy public cũng được." Sách coi đó là một lớp khá mỏng: một port mở nhầm là đủ. Thêm nữa, private subnet trong module này không có NAT gateway, nên server ở đó không gọi được ra internet. Trong ví dụ \`curl\` vào private IP, lệnh gọi port 8080 nhưng thông báo lỗi in ra port 80: đây là chỗ sách in không khớp, đừng suy luận gì từ nó.

**Tự kiểm tra.** Ba việc nào biến một subnet trên AWS thành public? Với route table ở Bảng 7-2, packet tới \`10.0.0.8\` và tới \`3.4.5.6\` đi đâu, vì sao?`,
      },
      {
        id: "do-w8-3",
        text: "Truy cập private network: castle-and-moat, zero trust, SSH, RDP, VPN",
        lesson: `**Mục tiêu.** Phân biệt hai mô hình truy cập và chọn đúng SSH, RDP hay VPN cho một đối tượng người dùng.

**Đọc.** [Mô hình Castle-and-Moat](#/docs/devops-07) với bastion host ở Hình 7-9, rồi [Zero Trust Architecture](#/docs/devops-07): sáu nguyên tắc, câu chuyện BeyondCorp và Hình 7-10. [SSH](#/docs/devops-07): key pair, \`authorized_keys\`, port 22. [Ví dụ: SSH bastion host trên AWS](#/docs/devops-07): dừng ở bước kiểm tra host key fingerprint, \`ssh-agent\`, \`ssh -A\` và jump host. [RDP](#/docs/devops-07) và [VPN](#/docs/devops-07): port 3389, full tunnel so với split tunnel, site-to-site VPN.

**Bẫy.** Tưởng access proxy của zero trust chỉ là bastion đổi tên. Sách nói khác biệt ở chỗ castle-and-moat chỉ bảo vệ bastion, còn zero trust bảo vệ từng resource. Ví dụ dùng EC2 key pair nhưng sách khuyên không dùng nó làm cách quản lý SSH key chính trong production. Sách liệt kê port IPsec là "500, 4500, 50, 51": chỉ 500 và 4500 là port UDP, còn 50 và 51 là số IP protocol (ESP, AH), cấu hình firewall theo đó. Lệnh port forwarding \`ssh -L 8080: <PRIVATE_IP>:8080\` in thừa một dấu cách sau \`8080:\`.

**Tự kiểm tra.** Trong castle-and-moat và zero trust, điều gì xảy ra khi kẻ tấn công vượt được điểm vào duy nhất? Vì sao không phơi port 3389 ra internet?`,
      },
      {
        id: "do-w8-4",
        text: "Service discovery, protocol và service mesh với Istio",
        lesson: `**Mục tiêu.** Chọn được giải pháp service discovery theo trade-off, và đọc được cặp policy authentication và authorization của Istio.

**Đọc.** [Service Discovery](#/docs/devops-07) phân biệt library với local proxy; ở [So sánh các công cụ service discovery](#/docs/devops-07) dừng ở Bảng 7-4, chú ý cột DNS và các ô **Kém** của library, local proxy. [Service Communication Protocol](#/docs/devops-07): sáu yếu tố, và mặc định của tác giả là HTTP + JSON. [Service Mesh](#/docs/devops-07): bốn vấn đề security, observability, resiliency, traffic management. [Ví dụ: Istio Service Mesh với các Microservice Kubernetes](#/docs/devops-07): theo đúng chuỗi kết quả \`curl\` (52), rồi 403, rồi 200, và đọc kỹ Ví dụ 7-11, 7-15.

**Bẫy.** Cài Istio xong tưởng đã an toàn: mặc định nó vẫn cho request không mã hóa, không xác thực đi qua cho tới khi bạn thêm policy. Và service mesh không miễn phí: sách nói startup bé dùng nó chỉ bị chậm lại. Hai chỗ đã lỗi thời: \`istioctl verify-install\` đã bị bỏ ở Istio mới, và AWS App Mesh ngừng hỗ trợ từ 30/9/2026.

**Tự kiểm tra.** Sau khi áp \`PeerAuthentication\` STRICT và \`allow-nothing\`, rồi tắt mTLS cho frontend, vì sao vẫn nhận 403? Istio dùng gì làm identity để cho phép frontend gọi backend?`,
      },
    ],
  },
  {
    id: "do-w9",
    week: "Tuần 9",
    title: "Bảo mật dữ liệu: cryptography, secret, mã hóa at rest và TLS",
    goal: "Chọn được đúng primitive mật mã và đúng công cụ lưu trữ cho từng loại secret, và giải thích được trình duyệt xác thực một server HTTPS bằng cách nào.",
    practice: "Kiểm kê secret của một dự án bạn đang làm: mỗi secret thuộc nhóm cá nhân, hạ tầng hay khách hàng, hiện nằm ở đâu, có chỗ nào plaintext (kể cả trong lịch sử git), và xoay vòng nó bằng cách nào. Sau đó chạy `openssl s_client -connect <domain>:443 -showcerts` cho một domain của bạn, ghi lại certificate chain, ngày hết hạn và phiên bản TLS.",
    resources: [
      { label: "Chương 8 — Cách bảo mật giao tiếp và lưu trữ", href: "#/docs/devops-08" },
      { label: "github.com/brikis98/devops-book — code ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
      { label: "certbot.eff.org — Certbot", href: "https://certbot.eff.org/" },
    ],
    items: [
      {
        id: "do-w9-1",
        text: "Encryption: symmetric, asymmetric và hybrid",
        lesson: `**Mục tiêu.** Nói được mỗi loại encryption giải quyết gì, trả giá gì, và chọn đúng thuật toán mặc định.

**Đọc.** [Nhập môn cryptography](#/docs/devops-08): bộ ba confidentiality, integrity, authenticity và lời khuyên không tự chế cryptography. [Encryption](#/docs/devops-08): nguyên lý Kerckhoffs, computational security, và ví dụ entropy (16 chữ cái thường chỉ được 75 bit dù dài 128 bit). Đọc kỹ [Symmetric-key encryption](#/docs/devops-08) (AES-GCM, ChaCha20-Poly1305), [Asymmetric-key encryption](#/docs/devops-08) (RSA-OAEP, ECIES) và [Hybrid encryption](#/docs/devops-08), nhìn Hình 8-1 và 8-2. Gõ lại các lệnh ở [Ví dụ: Mã hóa và giải mã bằng OpenSSL](#/docs/devops-08).

**Bẫy.** Mang lệnh \`openssl\` trong ví dụ vào production: sách cảnh báo nó không hỗ trợ AES-GCM và mặc định không an toàn. Một chỗ cần đọc tỉnh táo: sách nói forward secrecy đạt được nhờ mỗi phiên dùng một key ngẫu nhiên được mã hóa bằng public key người nhận. Thực tế chừng đó chưa đủ: ai ghi lại traffic rồi lấy được private key người nhận vẫn giải ra key phiên. TLS 1.3 đạt forward secrecy bằng trao đổi key Diffie-Hellman tạm thời. Số liệu Frontier "nhanh nhất thế giới" cũng đã cũ.

**Tự kiểm tra.** Vì sao hiếm khi dùng riêng asymmetric-key encryption? Key dẫn xuất từ password bằng PBKDF2 có mạnh bằng key ngẫu nhiên không?`,
      },
      {
        id: "do-w9-2",
        text: "Hashing, MAC, authenticated encryption và digital signature",
        lesson: `**Mục tiêu.** Với một yêu cầu toàn vẹn hoặc xác thực, chọn đúng giữa hash trần, MAC và digital signature.

**Đọc.** [Hashing](#/docs/devops-08): một chiều và tất định, ba tính chất pre-image, second pre-image, collision resistance; chỉ dùng SHA-2, SHA-3 hoặc SHAKE. Rồi bốn công dụng: [Kiểm tra tính toàn vẹn của thông điệp và file](#/docs/devops-08), [Message authentication code](#/docs/devops-08) (ví dụ cookie chứa username), [Authenticated encryption](#/docs/devops-08) (AEAD) và [Digital signature](#/docs/devops-08) với Hình 8-3. Làm tay [Ví dụ: Toàn vẹn file, HMAC và signature bằng OpenSSL](#/docs/devops-08): đổi một ký tự và so ba output.

**Bẫy.** Coi hashing là "mã hóa không cần key". Mã hóa là biến đổi hai chiều, còn hash không lấy lại được input. Bẫy thứ hai: công bố hash SHA-256 rồi nghĩ đã chứng minh được nguồn gốc. Hash trần cho toàn vẹn so với giá trị tham chiếu bạn đã tin; muốn biết ai tạo ra thì cần MAC (chung secret) hoặc signature (private key). Và mã hóa đối xứng đơn thuần không phát hiện được ciphertext bị sửa, vì thế mặc định là AES-GCM hay ChaCha20-Poly1305.

**Tự kiểm tra.** Cookie chỉ lưu username thì hỏng ở đâu và MAC sửa thế nào? MAC khác digital signature ở loại key nào?`,
      },
      {
        id: "do-w9-3",
        text: "Secrets management, lưu password và encryption at rest",
        lesson: `**Mục tiêu.** Xếp một secret vào đúng nhóm, chọn đúng công cụ, và thiết kế được cách lưu password người dùng.

**Đọc.** [Secrets Management](#/docs/devops-08): hai quy tắc về plaintext, ba nhóm secret và ba cách khỏi phải lưu. [Secret cá nhân](#/docs/devops-08) lướt, lấy ý password manager và end-to-end encryption. [Secret hạ tầng](#/docs/devops-08): đọc kỹ KMS, envelope encryption, secret store, audit, rotate, secret ephemeral. [Secret của khách hàng và lưu trữ password](#/docs/devops-08): đọc từng chữ \`hash(password + salt + pepper)\`. [Encryption at Rest](#/docs/devops-08): với mỗi cấp full-disk, data store, application-level, ghi nó chặn được kẻ tấn công nào.

**Bẫy.** "Database đã bật full-disk encryption nên lộ tài khoản cũng không sao." TDE giải mã trong suốt cho mọi ai đã authenticate vào hệ đang chạy; chỉ application-level encryption còn che được trước một tài khoản database bị chiếm, đổi lại khó query. Bẫy thứ hai: băm password bằng SHA-256. Sách yêu cầu Argon2id, scrypt, bcrypt hoặc PBKDF2, cố ý chậm. AWS Secrets Manager dùng ở phần sau không nằm trong free tier.

**Tự kiểm tra.** Salt và pepper khác nhau ở phạm vi và nơi lưu thế nào? Data store encryption bảo vệ được gì mà full-disk encryption không?`,
      },
      {
        id: "do-w9-4",
        text: "TLS, chain of trust, HTTPS thật và end-to-end encryption",
        lesson: `**Mục tiêu.** Kể lại được handshake và chuỗi tin cậy, và tự dựng một HTTPS server lấy certificate từ secret store.

**Đọc.** [Transport Layer Security](#/docs/devops-08): TLS 1.2 hoặc 1.3, ba việc của handshake, root CA, ACME, Hình 8-4, 8-5 và Web PKI so với private PKI. [Ví dụ: HTTPS với Let’s Encrypt và AWS Secrets Manager](#/docs/devops-08): dừng ở challenge DNS TXT, Ví dụ 8-3 (IAM chỉ cho \`GetSecretValue\` đúng một secret) và Ví dụ 8-5. Cuối cùng [End-to-End Encryption](#/docs/devops-08) với Hình 8-8 tới 8-11 và ba câu hỏi về key, phạm vi dữ liệu, lòng tin.

**Bẫy.** Terminate TLS ở load balancer rồi coi là xong: bên trong vẫn là mô hình lâu đài và hào nước. Certificate Let's Encrypt trong sách hết hạn sau 90 ngày, nhưng thời hạn đang rút dần xuống 45 ngày, nên phải tự động gia hạn. Ví dụ 8-6 dùng \`npm ci --only=production\`; npm mới dùng \`npm ci --omit=dev\`. Và chữ "E2E" của nhà cung cấp không tự chứng minh gì: xem chuyện Zoom trong sách.

**Tự kiểm tra.** Trình duyệt kiểm những gì để tin nó đang nói chuyện đúng với domain? E2E theo định nghĩa hiện đại khác "mã hóa at rest và in transit ở mọi nơi" ra sao?`,
      },
    ],
  },
  {
    id: "do-w10",
    week: "Tuần 10",
    title: "Lưu trữ dữ liệu: chọn data store, scale và backup",
    goal: "Chọn được data store cho một use case cụ thể và lý giải được lựa chọn đó, kèm một chiến lược backup đạt quy tắc 3-2-1.",
    practice: "Liệt kê mọi loại dữ liệu của một hệ thống bạn biết và gán cho mỗi loại một data store, ghi rõ vì sao relational database không đủ ở những chỗ bạn chọn thứ khác. Sau đó dựng PostgreSQL cục bộ, dump một database, khôi phục sang database mới và so kết quả query của hai bên. Ghi lại thời gian khôi phục và cách kế hoạch backup của bạn đáp ứng (hoặc chưa đáp ứng) 3-2-1.",
    resources: [
      { label: "Chương 9 — Cách lưu trữ dữ liệu", href: "#/docs/devops-09" },
      { label: "boringtechnology.club — Choose Boring Technology", href: "https://boringtechnology.club/" },
      { label: "github.com/brikis98/devops-book — code ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
    ],
    items: [
      {
        id: "do-w10-1",
        text: "App stateless, relational database, ACID và schema migration",
        lesson: `**Mục tiêu.** Giải thích được vì sao relational database là lựa chọn mặc định làm source of truth, và viết được một migration có cả \`up\` lẫn \`down\`.

**Đọc.** [Local storage: Ổ cứng](#/docs/devops-09): bốn loại đĩa và câu chuyện load generator; rút ra ba vấn đề truy vấn, tiến hóa định dạng, concurrency. [ACID transaction](#/docs/devops-09): bốn tính chất và Ví dụ 9-5 chuyển tiền. [Schema và constraint](#/docs/devops-09): domain, key, foreign-key constraint, và hai cách chạy migration (lúc app boot hay một bước riêng trong pipeline). [Ví dụ: PostgreSQL, Lambda và schema migration](#/docs/devops-09): đọc kỹ \`knexfile.js\` (\`rejectUnauthorized: true\`) và Ví dụ 9-14; phần HCL lướt.

**Bẫy.** Bảng 9-1 in ngày sinh 1965-02-29, một ngày không tồn tại; code dùng 1965-02-25. Sách mô tả hàm \`down\` xóa table \`customer\` nhưng code xóa \`customers\`. Runtime \`nodejs20.x\` trong ví dụ đã EOL, hãy dùng bản LTS còn hỗ trợ. Và đừng mặc định chạy migration lúc boot: migration lâu có thể khiến công cụ orchestration deploy lại app giữa chừng, còn serverless thì thêm cold start.

**Tự kiểm tra.** Nếu data store không có ACID transaction và crash giữa lúc chuyển 100 USD thì sao? Khi nào nên tách migration thành bước riêng trong pipeline?`,
      },
      {
        id: "do-w10-2",
        text: "Cache, CDN, file server và object store",
        lesson: `**Mục tiêu.** Đặt đúng key-value store, CDN và object store vào đường đi của request, và nêu được bốn chỗ một cache tự viết sẽ hỏng.

**Đọc.** [Caching: Key-value store và CDN](#/docs/devops-09): Ví dụ 9-16 cache-aside, bốn lý do nó "giản lược" (bộ nhớ, concurrency, cold start, invalidation) và write-through. [Key-value store](#/docs/devops-09) với Hình 9-1, [CDN](#/docs/devops-09) với Hình 9-2: PoP nằm giữa người dùng và app server. [File storage: File server và object store](#/docs/devops-09): vì sao không nên để file trong database. [Object store](#/docs/devops-09): S3 có durability 99,999999999% và availability 99,99%. [Ví dụ: Phục vụ file bằng S3 và CloudFront](#/docs/devops-09): đọc kỹ \`cache_control\`, \`etag\` và ba TTL của CloudFront; phần HTML, CSS lướt.

**Bẫy.** Kỳ vọng CDN giúp mọi hệ thống như nhau: sách nói nó đáng giá nhất với nội dung giống nhau cho mọi người và ít đổi; mạng xã hội, phần mềm cộng tác tận dụng được ít hơn nhiều. Đừng dùng \`aws_s3_object\` để đẩy số lượng file lớn trên production. Chú thích nói Redis rời giấy phép mã nguồn mở (nên có Valkey) nay đã cũ: Redis 8 có lại lựa chọn AGPL.

**Tự kiểm tra.** Cache trong bộ nhớ của 20 replica gây khó gì khi dữ liệu thay đổi, và cache tập trung giải quyết ra sao? Key-value store và CDN khác nhau ở vị trí nào?`,
      },
      {
        id: "do-w10-3",
        text: "Document store, columnar database, message queue và event stream",
        lesson: `**Mục tiêu.** Phân biệt schema-on-read với schema-on-write, dự đoán query nào hợp lưu theo cột, và chọn giữa queue với stream.

**Đọc.** [Dữ liệu bán cấu trúc và tìm kiếm: Document store](#/docs/devops-09): \`updateMany\` không atomic trên nhiều document, lỗi \`birth_date\` ở Ví dụ 9-30. [Cơ bản về columnar database](#/docs/devops-09): so Ví dụ 9-31 với 9-32, rồi query 9-33 và 9-34. [Các use case analytics](#/docs/devops-09): lướt, giữ ý ETL. [Message queue](#/docs/devops-09): sáu bước ở Hình 9-6. [Event stream](#/docs/devops-09): log, offset, từ khoảng n² kết nối ở Hình 9-9 còn n ở Hình 9-10.

**Bẫy.** Bước 6 của queue nói xóa message "bảo đảm message chỉ được xử lý một lần", nhưng ngay dưới đó sách viết không thể bảo đảm exactly once; thực tế là at least once và consumer phải idempotent. Cassandra, Bigtable, HBase được xếp là columnar database, nhưng chính xác chúng là wide-column store, không lưu theo cột như Ví dụ 9-32. "Schemaless" cũng là cách gọi sai. Elasticsearch nay đã có lại lựa chọn AGPL.

**Tự kiểm tra.** Vì sao \`SELECT COUNT(*)\` lọc theo năm nhanh hơn trên store lưu theo cột còn \`SELECT *\` thì không? Event stream cho phép thêm service mới mà không sửa producer bằng cách nào?`,
      },
      {
        id: "do-w10-4",
        text: "Replication, partitioning, CAP và backup",
        lesson: `**Mục tiêu.** Nêu được cái giá của partitioning, và biết chiến lược backup nào chống được mất, hỏng, hay không truy cập được dữ liệu.

**Đọc.** [Replication](#/docs/devops-09) và [Partitioning](#/docs/devops-09): standby, read replica, hot spot, rebalancing. [NoSQL và NewSQL database](#/docs/devops-09): cái gì bị hy sinh. [Hệ thống phân tán](#/docs/devops-09): CAP, failure mode, Lindy effect. [Các chiến lược backup](#/docs/devops-09): tự lập bảng bốn chiến lược × ba loại thảm họa từ các gạch ưu, nhược. [Khuyến nghị về backup](#/docs/devops-09): 3-2-1, test khôi phục. [Ví dụ: Backup và read replica với PostgreSQL](#/docs/devops-09): \`backup_retention_period = 14\`, \`replicate_source_db\`.

**Bẫy.** Coi replica là backup đủ dùng: replication không chống được dữ liệu hỏng, vì ghi sai ở primary là mọi replica sai theo, và replica thường chung encryption key. Ví dụ "Redis chọn C" trong CAP là giản lược, vì replication của Redis là bất đồng bộ. Chiều ngược lại cũng đừng quên: snapshot hằng ngày vẫn mất dữ liệu ghi giữa hai lần chụp.

**Tự kiểm tra.** Một bug ghi đè số dư sai lúc 10 giờ; read replica có cứu được không, chiến lược nào cứu được? Partition theo \`id\` khách hàng làm bạn mất những khả năng gì?`,
      },
    ],
  },
  {
    id: "do-w11",
    week: "Tuần 11",
    title: "Monitoring: log, metric, event và alert",
    goal: "Dựng được logging có cấu trúc, một bộ metric tối thiểu và một alert đáng đánh thức người, và giải thích được vì sao mỗi thứ có mặt.",
    practice: "Chọn một service bạn đang bảo trì và viết một trang monitoring: bốn golden signals đo ở đâu, một SLO availability cùng error budget tính ra phút mỗi tuần, và tối đa ba alert, mỗi alert ghi trigger, người nhận và hành động đầu tiên. Rà các alert hiện có và đánh dấu cái nào không đạt đủ actionable, quan trọng, khẩn cấp.",
    resources: [
      { label: "Chương 10 — Cách monitor hệ thống của bạn", href: "#/docs/devops-10" },
      { label: "github.com/brikis98/devops-book — code ví dụ của sách", href: "https://github.com/brikis98/devops-book" },
    ],
    items: [
      {
        id: "do-w11-1",
        text: "Logging cho đúng: level, format, structured, rotation, aggregation",
        lesson: `**Mục tiêu.** Cấu hình được một logger xuất JSON có level và tên module, không làm đầy đĩa, và tìm được log trên nhiều server ở một chỗ.

**Đọc.** [Log](#/docs/devops-10) rồi [Log level](#/docs/devops-10): chép Bảng 10-1 với sáu level từ Trace tới Fatal. [Log formatting](#/docs/devops-10) xem Ví dụ 10-5 về nhiều logger có tên. Đọc kỹ [Structured logging](#/docs/devops-10), nhất là Ví dụ 10-7 ghi cặp key-value kèm \`request_id\`, \`user_id\`. [File log và rotation](#/docs/devops-10): ba tham số \`maxsize\`, \`maxFiles\`, \`zippedArchive\` ở Ví dụ 10-9. [Log aggregation](#/docs/devops-10): log group \`/aws/lambda/<function-name>\` và ba lợi thế.

**Bẫy.** Nghĩ rằng \`console.log\` cộng file là đủ. Không có level thì không lọc được, không có cấu trúc thì công cụ khó parse, và khi có hàng chục server thì không biết mở file nào. Đừng cho rằng cloud tự gom hết: Lambda tự aggregate vào CloudWatch Logs, EC2 thì không. Chú thích của Ví dụ 10-8 ghi file tên \`module-\` kèm tên logger, nhưng code tạo ra \`moduleA.log\`.

**Tự kiểm tra.** Logger đặt level \`info\` thì câu \`logger.debug\` đi đâu, và điều đó có ích gì? Structured logging hơn chuỗi text ở điểm nào?`,
      },
      {
        id: "do-w11-2",
        text: "Metric: năm loại, số 9, golden signals và dashboard",
        lesson: `**Mục tiêu.** Đổi được một mục tiêu availability thành số phút downtime, và chọn metric cho một service.

**Đọc.** [Metric](#/docs/devops-10) và năm nhóm trong đó; đọc kỹ [Availability metric](#/docs/devops-10) với Bảng 10-2 và ba lý do không nhắm 100%. [Business metric](#/docs/devops-10) lướt, giữ ý A/B testing. [Application metric](#/docs/devops-10): four golden signals (latency, errors, traffic, saturation). [Team metric](#/docs/devops-10): bốn DORA metric. [Sử dụng metric](#/docs/devops-10): instrumentation, OpenTelemetry, time-series store, dashboard. Làm [Ví dụ: Metric trong CloudWatch](#/docs/devops-10) và dừng ở danh sách metric trên dashboard, gồm p99.

**Bẫy.** "Thêm một số 9 chỉ tốn thêm chút ít." Sách nói khó và đắt hơn theo cấp số mũ, và quá một mức khách hàng không còn nhận ra. Sách viết vượt seven nines thì chỉ còn vài microsecond downtime mỗi năm; tính ra tám số 9 vẫn là khoảng 0,3 giây mỗi năm. Availability xanh cũng chưa chắc ổn: service vẫn "up" mà trang tải quá lâu thì khách vẫn bỏ đi.

**Tự kiểm tra.** 99,9% availability cho phép khoảng bao nhiêu downtime mỗi tuần? Vì sao công cụ kiểm tra availability nên đặt ngoài hạ tầng của bạn?`,
      },
      {
        id: "do-w11-3",
        text: "Event, observability, tracing và testing in production",
        lesson: `**Mục tiêu.** Nói được observability khác dashboard metric ở đâu, và khi nào testing in production chấp nhận được.

**Đọc.** [Observability](#/docs/devops-10): unknown unknown, structured event, high cardinality và high dimensionality; đi theo sáu bước debug latency với Hình 10-4 và 10-5. [Tracing](#/docs/devops-10): trace ID truyền qua mọi request downstream, span, waterfall diagram (Hình 10-7), OTel, Zipkin, Jaeger. [Testing in Production](#/docs/devops-10): năm điều kiện kỷ luật và bốn loại tính năng phải test kỹ trước production.

**Bẫy.** "Có nhiều dashboard là đã observable." Metric chỉ trả lời câu hỏi bạn đoán trước; observability là tra hỏi được trạng thái mới lạ mà không cần ship code. Bẫy thứ hai: hiểu testing in production là bỏ test. Sách đòi nhiều kỷ luật hơn: vẫn có automated test, deploy tự động, baseline metric, tracing và feature toggle ramp dần. Với bảo mật, tiền, lưu trữ dữ liệu và tính mạng con người, hãy test tối đa trước production.

**Tự kiểm tra.** Vì sao user ID là thách thức với công cụ lưu trữ, và trace ID giúp ghép các event lại ra sao?`,
      },
      {
        id: "do-w11-4",
        text: "Alert, on call và incident response",
        lesson: `**Mục tiêu.** Quyết định được một điều kiện nên gửi alert, ticket hay tự động xử lý, và viết được khung incident-response plan.

**Đọc.** [Trigger](#/docs/devops-10): ngưỡng tuyệt đối, tương đối, lịch sử. [Notification](#/docs/devops-10): ba tiêu chí actionable, quan trọng, khẩn cấp. [On Call](#/docs/devops-10): toil (trần 50%, lý tưởng dưới 20%), error budget, developer vào rotation. [Incident Response](#/docs/devops-10): playbook, blameless postmortem, cập nhật alert và automation. Làm [Ví dụ: Alert trong CloudWatch](#/docs/devops-10): \`HealthCheckStatus\` nhỏ hơn 1 gửi vào SNS, phải ở \`us-east-1\`.

**Bẫy.** "Alert càng nhiều càng an toàn." Alert fatigue khiến người ta phớt lờ hoặc nghỉ việc; việc chờ được vài giờ thì tạo ticket hoặc nhắn vào chat. Ngay cả khi thực tập sinh xóa database production, postmortem tìm lỗi của hệ thống, không đổ cho người. Opsgenie mà sách nêu đã được Atlassian ngừng bán, đừng chọn nó cho hệ thống mới.

**Tự kiểm tra.** CPU cao hơn bình thường lúc 3 giờ sáng có nên gọi người dậy không? Hết error budget thì team làm gì?`,
      },
    ],
  },
  {
    id: "do-w12",
    week: "Tuần 12",
    title: "Tương lai của DevOps và software delivery",
    goal: "Đánh giá được từng xu hướng ở chương 11 áp vào công việc của bạn: cái gì dùng ngay được, cái gì mới là dự đoán của tác giả.",
    practice: "Đi qua mười dòng tính năng IDP trong chương và chấm cho dự án hoặc công ty của bạn: đã tự động, làm tay, hay chưa có. Chọn một mặc định không an toàn trong danh sách của mục Secure by Default đang tồn tại ở hệ thống của bạn và đổi nó, hoặc viết đề xuất một trang nêu cách đổi, cái giá và cách kiểm chứng.",
    resources: [
      { label: "Chương 11 — Tương lai của DevOps và Software Delivery", href: "#/docs/devops-11" },
      { label: "fundamentals-of-devops.com — danh sách đọc đề xuất của sách", href: "https://www.fundamentals-of-devops.com/#outline" },
    ],
    items: [
      {
        id: "do-w12-1",
        text: "Infrastructureless: leo tiếp thang trừu tượng",
        lesson: `**Mục tiêu.** Trình bày được lập luận của tác giả về hướng đi tới infrastructureless và phản biện được ít nhất một điểm.

**Đọc.** [Infrastructureless](#/docs/devops-11): so hai chuỗi tiến hóa, ngôn ngữ lập trình (Machine code → … → Java → …) và Server → VM → Container → Serverless. Dừng ở cái giá và cái được của mỗi nấc: từ bỏ quyền kiểm soát để khỏi lo cả lớp vấn đề. Đọc kỹ đoạn thừa nhận những lần đi lùi (Basecamp rời cloud, abstraction penalty) và danh sách những thứ dùng Lambda hôm nay vẫn phải nghĩ tới. Khép lại bằng phần liệt kê trong [Kết luận](#/docs/devops-11) để thấy mình đã đi qua bao nhiêu tầng.

**Bẫy.** Đọc thành "Kubernetes và VM sắp biến mất, serverless đã xong". Sách nói đây là đặt cược của tác giả, rằng serverless mới chỉ là khởi đầu, và hạ tầng vẫn tồn tại, chỉ là phần lớn trường hợp không còn cần bạn nghĩ tới. Đoạn mở chương cũng nhắc dự đoán tương lai thường sai. Chiều ngược lại cũng là bẫy: thấy vài công ty rời cloud rồi kết luận xu hướng đảo chiều; tác giả ước lượng cứ một công ty như vậy thì có mười công ty mới chọn IaaS, PaaS, serverless.

**Tự kiểm tra.** Đi từ VM lên serverless bạn mất quyền kiểm soát gì và khỏi phải lo gì? Kể ba thứ về hạ tầng mà người dùng Lambda hiện vẫn phải nghĩ tới.`,
      },
      {
        id: "do-w12-2",
        text: "Generative AI trong software delivery: điểm yếu và chỗ dùng được",
        lesson: `**Mục tiêu.** Nói được vì sao tác giả dè dặt với việc để GenAI sinh hạ tầng nhưng lại kỳ vọng ở RAG.

**Đọc.** [Generative AI](#/docs/devops-11): phần định nghĩa lướt. Dừng ở ba nghiên cứu về năng suất và ghi cả ai thực hiện: GitHub 2022 (95 developer, nhanh hơn 55%), Uplevel 2024 (hơn 800 developer, không tăng đáng kể, bug nhiều hơn 41%), Upwork 2024 (77% nói khối lượng việc tăng). Đọc kỹ ba điểm yếu: hallucination, không nhất quán, không trích nguồn, và vì sao chúng đụng đúng bốn ưu tiên security, reliability, repeatability, resiliency. Rồi ba hướng dùng RAG: hiểu hạ tầng, debug, phát hiện pattern; và bài toán chia sẻ dữ liệu giữa các công ty.

**Bẫy.** Trích con số 55% như sự thật đã chốt: sách nhắc nghiên cứu từ công ty bán GenAI phải tiếp nhận dè dặt, và chưa đủ kinh nghiệm để biết tác động. Chương cũng tự cảnh báo lĩnh vực này đổi cực nhanh; bức tranh công cụ và nhận định "giai đoạn rất sớm" là tính đến 2025, hãy kiểm lại trước khi dựa vào. Dùng GenAI sinh boilerplate có thể ích, nhưng không thay được việc học DevOps và tự kiểm tra kết quả.

**Tự kiểm tra.** Vì sao thiếu trích nguồn đặc biệt rủi ro khi sinh infrastructure code, so với lấy code từ open source? RAG khác gì một model chỉ dùng dữ liệu huấn luyện?`,
      },
      {
        id: "do-w12-3",
        text: "Secure by default: đường an toàn phải là đường dễ",
        lesson: `**Mục tiêu.** Chỉ ra được mặc định không an toàn trong hệ thống của mình và xu hướng nào giải quyết nó.

**Đọc.** [Secure by Default](#/docs/devops-11): câu chuyện thang máy Otis định nghĩa *safe by default*; năm mặc định không an toàn (không mã hóa, mở mọi truy cập network, dependency không kiểm chứng, không bắt MFA, không monitoring hay audit log); chuyện vendor tính phí SSO, RBAC, audit log. Rồi năm xu hướng: shift left (SAST, DAST), supply-chain security (XZ Utils, khoảng 70% code đến từ open source, SBOM), ngôn ngữ memory-safe (khoảng 70% lỗ hổng là memory safety), zero-trust networking, least privilege trong app framework. Đoạn về quy tắc mật khẩu đáng đọc vì nó là lập luận ergonomics.

**Bẫy.** Ví dụ FindBugs cho Java trong danh sách SAST đã cũ: dự án ngừng phát triển, kế nhiệm là SpotBugs. Đừng nghĩ siết chính sách càng gắt càng an toàn: bắt đổi mật khẩu quá thường với quy tắc rối khiến người ta ghi ra Post-it. Hai con số 70% nói về hai thứ khác nhau (tỉ lệ code open source và tỉ lệ lỗ hổng memory safety), đừng trộn lẫn. Sách cũng nói còn lâu mới đạt secure by default.

**Tự kiểm tra.** Nguyên tắc của thang máy Otis là gì, áp vào network rules thành ra sao? Vì sao một thiết kế an toàn trên lý thuyết vẫn có thể không an toàn?`,
      },
      {
        id: "do-w12-4",
        text: "Platform engineering và tương lai của infrastructure code",
        lesson: `**Mục tiêu.** Mô tả được một IDP cần cung cấp gì, và phân biệt interactive playbook với infrastructure from code.

**Đọc.** [Platform Engineering](#/docs/devops-11): định nghĩa IDP ("PaaS của riêng công ty"), rồi danh sách từ Hosting đến Monitoring; đối chiếu từng dòng với các tuần bạn đã học. Đọc kỹ so sánh với applicant tracking system và hai cực rất opinionated, rất tùy biến. [Tương lai của Infrastructure Code](#/docs/devops-11): interactive playbook giống Jupyter cho DevOps (RunDeck, Runme), và infrastructure from code (Ampt, Nitric) suy ra Lambda, function URL, RDS từ code ứng dụng.

**Bẫy.** Tin rằng platform engineering là thứ mới thay thế DevOps. Sách nói công ty đã xây IDP hàng chục năm; cái mới là các công cụ IDP tái sử dụng như Backstage, Humanitec, OpsLevel. Bẫy thứ hai: tưởng cài một công cụ là có IDP, trong khi IDP chưng cất văn hóa và quy trình riêng của công ty. Đừng nhầm infrastructure *from* code với infrastructure *as* code: một bên suy ra hạ tầng từ code ứng dụng, một bên bạn tự viết định nghĩa hạ tầng. Cả hai công cụ mới đều đang ở dạng nổi lên.

**Tự kiểm tra.** Vì sao công cụ IDP khó vừa lòng mọi công ty, và tác giả gợi ý lối ra nào? IfC khác IaC ở đâu, lợi ích là gì?`,
      },
    ],
  },
];
