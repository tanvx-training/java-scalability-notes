// Đáp án mẫu cho câu tự kiểm — roadmap "DevOps và delivery" (js/data/goals/devops.js).
// Khoá = khoá nút roadmap (goalId/nodeId). a: câu trả lời mẫu; k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.
export default {
  "devops/hosting": {
    a: "Chạy trên máy cá nhân không phải production; app thật chạy trên server, mặc định là cloud. Ưu tiên PaaS vì có sẵn quy trình delivery, và chuyển sang IaaS khi tải làm PaaS quá đắt hoặc bó kiến trúc, tổ chức cần governance, cần availability và khả năng debug cao hơn, hoặc phải đáp ứng compliance. On prem hợp lý khi đã có hạ tầng tốt, tải ổn định, tốn nhiều bandwidth hoặc luật yêu cầu.",
    k: [
      "Mặc định cloud và PaaS khi đáp ứng được",
      "IaaS khi tải, quy mô, availability hoặc compliance đòi hỏi",
      "On prem hoặc hybrid cho các trường hợp cụ thể",
    ],
  },
  "devops/evolution": {
    a: "Kiến trúc và quy trình nên khớp giai đoạn công ty: từ một server và thao tác tay, tới tách database, version control, CI, nhiều server sau load balancer, rồi environment, CD, IaC, observability. Chọn bước giải đúng nỗi đau đang có, dùng liều tối thiểu có hiệu quả, và làm từng bước sao cho mỗi bước tự có giá trị. Bê kiến trúc của công ty lớn về chỉ thêm chi phí vận hành.",
    k: [
      "Chọn theo vấn đề đang gặp, không theo trào lưu",
      "Mỗi bước tự mang lại giá trị",
      "Công cụ của công ty lớn có chi phí vận hành lớn",
    ],
  },
  "devops/iactools": {
    a: "Ad hoc script hợp việc nhỏ làm một lần nhưng thường không idempotent. Configuration management như Ansible quản lý phần mềm bên trong server đang chạy. Server templating như Packer và Docker đóng image để thay server thay vì sửa, tức immutable infrastructure. Provisioning như OpenTofu khai báo hạ tầng và lo đủ create, read, update, delete. Thực tế thường ghép nhiều loại theo vai trò.",
    k: [
      "Script thủ tục, không tự idempotent",
      "Image bất biến so với cấu hình tại chỗ",
      "Provisioning declarative cho hạ tầng, ghép công cụ theo vai trò",
    ],
  },
  "devops/iacteam": {
    a: "Đưa vào code từng cụm nhỏ, ưu tiên chỗ hay thay đổi hoặc hay gây sự cố. Cụm nào đã vào code thì ngừng sửa tay, mọi thay đổi qua version control và review, đọc `plan` trước khi apply để bắt drift và việc thay thế resource. Dành thời gian cho đội học công cụ; IaC cũng có chi phí và không phải đội nào cũng cần ngay.",
    k: [
      "Chuyển dần, không big-bang",
      "Không sửa tay resource đã do code quản lý",
      "Đọc plan để bắt drift và replace",
    ],
  },
  "devops/orchcore": {
    a: "Cần deployment không downtime, scheduling, rollback, auto scaling, auto healing, load balancing, cấu hình, secret, giao tiếp giữa service và quản lý đĩa. Server orchestration cập nhật tại chỗ một tập server cố định nên rollback, scaling, healing đều yếu; VM, container và serverless thay mới thay vì sửa. Với auto scaling group, cần health check của load balancer để phát hiện ứng dụng lỗi trên máy còn sống.",
    k: [
      "Kể được các bài toán cốt lõi",
      "Mutable so với immutable",
      "Health check mức ứng dụng để auto healing",
    ],
  },
  "devops/containers": {
    a: "Container ảo hoá user space nên image nhỏ, build và khởi động nhanh, chạy giống nhau ở local và production; VM ảo hoá phần cứng nên nặng hơn. Kubernetes Deployment giữ số replica, tạo pod mới và chỉ gỡ pod cũ khi pod mới sẵn sàng theo `maxSurge` và `maxUnavailable`; Service phân phối traffic. Cần readiness và liveness probe, và hai phiên bản phải chạy song song được.",
    k: [
      "Image nhẹ, nhanh, dev/prod parity",
      "Deployment, Service và rolling update",
      "Readiness, liveness, tương thích hai phiên bản",
    ],
  },
  "devops/serverless": {
    a: "FaaS bỏ việc quản lý server, chạy theo event, scale to zero và trả theo mức dùng, hợp tải thất thường và việc ngắn. Giới hạn gồm cold start, thời gian chạy tối đa, kích thước package và payload, đĩa tạm, khó debug và khó giữ kết nối lâu dài. So các nền tảng cả về chức năng lẫn bảo trì, đường học, độ trưởng thành so với kỹ năng của đội.",
    k: [
      "Scale to zero, ít bảo trì",
      "Cold start, giới hạn thời gian, kết nối",
      "So cả yêu cầu phi chức năng",
    ],
  },
  "devops/vcs": {
    a: "Mọi code vào version control. Commit và PR làm một việc, message nói cả thay đổi gì lẫn vì sao. Branch chính được bảo vệ, bắt review, format tự động, cân nhắc ký commit vì tên trong Git có thể giả. Build system mã hoá cách build cho cả người và máy; dependency khai qua công cụ quản lý với lock file để ghim đúng phiên bản.",
    k: [
      "Commit và PR atomic, message có ngữ cảnh",
      "Branch protection và code review",
      "Dependency management với lock file",
    ],
  },
  "devops/testing": {
    a: "Theo test pyramid: nhiều static analysis và unit test vì nhanh, ổn định; ít integration; rất ít E2E cho luồng sống còn. Quyết định theo chi phí của bug, khả năng có bug và chi phí viết test, không chạy theo 100% coverage. Sửa bug thì viết test tái hiện trước. Test là để tự tin thay đổi nhanh, chạy tự động sau mỗi commit; hạ tầng cũng test được bằng plan test và apply thử.",
    k: [
      "Test pyramid",
      "Ưu tiên theo rủi ro và chi phí",
      "Test tái hiện bug và chạy tự động",
    ],
  },
  "devops/ci": {
    a: "Branch dài là tích hợp muộn: conflict và giả định sai dồn lại tới lúc merge. CI là mọi người merge vào nhánh chính thường xuyên, hằng ngày, có self-testing build làm người gác cổng. Việc lớn thì dùng branch by abstraction cho refactor, hoặc feature toggle mặc định tắt cho tính năng mới, nên code dở dang vẫn tích hợp mà người dùng không thấy.",
    k: [
      "Merge thường xuyên vào nhánh chính",
      "Self-testing build",
      "Branch by abstraction và feature toggle",
    ],
  },
  "devops/cd": {
    a: "Tự động hoá mọi bước và chỉ deploy từ deployment server. Chọn rolling, blue-green hay rolling giữ đĩa theo việc app có state không; thêm canary, feature toggle và promotion qua các environment. Máy dùng credential ngắn hạn qua OIDC, không dùng tài khoản người; PR chỉ `plan` bằng quyền đọc, `apply` sau khi được người khác duyệt, mỗi pipeline quyền tối thiểu.",
    k: [
      "Chiến lược deploy theo stateless hay stateful",
      "Canary, toggle, promotion",
      "OIDC, quyền tối thiểu, có phê duyệt",
    ],
  },
  "devops/envs": {
    a: "Tối thiểu dev, stage, prod, với stage cùng kiến trúc prod. Mức cô lập đi từ namespace, server, network, tài khoản tới region; càng tách càng tốn công, nhiều region còn đụng bài toán dữ liệu. Cấu hình để trong file ở version control, đi qua review và pipeline; chỉ thứ đổi thường xuyên mới đọc lúc runtime. Thay đổi cấu hình rủi ro ngang đổi code nên rollout dần.",
    k: [
      "Chọn mức cô lập theo nhu cầu",
      "Cấu hình có version và review",
      "Đổi cấu hình cũng phải rollout cẩn thận",
    ],
  },
  "devops/split": {
    a: "Tách khi code quá phức tạp, team giẫm chân nhau, một phần cần scale hoặc ngôn ngữ khác, và phần đó thật sự độc lập. Library thêm việc quản lý version và dependency; service thêm vận hành, latency mạng, debug khó, thứ tự deploy và lỗi phân tán. Thay đổi API phải tương thích ngược. Mặc định bắt đầu bằng monolith có module rõ, tìm đường nối từ dữ liệu thay đổi thật.",
    k: [
      "Chỉ tách khi độc lập và có lý do",
      "Chi phí vận hành, mạng, dependency",
      "Tương thích ngược khi đổi API",
    ],
  },
  "devops/network": {
    a: "Dựng VPC với public subnet chỉ chứa thứ cần lộ ra như load balancer, còn app và database ở private subnet, không public IP, security group chỉ mở đúng luồng cần. Chiều ra qua NAT gateway hoặc forward proxy. Truy cập quản trị qua bastion, VPN hoặc công cụ có xác thực, MFA. Theo zero trust thì đã vào mạng vẫn phải xác thực và mã hoá từng kết nối.",
    k: [
      "Private subnet và defense in depth",
      "NAT hoặc proxy cho chiều ra",
      "Truy cập có xác thực, hướng zero trust",
    ],
  },
  "devops/servicecomm": {
    a: "Endpoint thay đổi liên tục nên cần service discovery qua file cấu hình, load balancer, DNS, registry hoặc local proxy, đánh đổi độ cập nhật, latency và hạ tầng phải vận hành. HTTP cộng JSON là mặc định tốt, gRPC khi hiệu năng và schema quan trọng. Service mesh cho mã hoá, observability, resiliency và điều phối traffic trong suốt, nhưng thêm overhead nên ít service thì chưa cần.",
    k: [
      "Service discovery và đánh đổi",
      "Chọn giao thức theo nhu cầu",
      "Mesh có lợi ích và chi phí",
    ],
  },
  "devops/secrets": {
    a: "Không bao giờ để plaintext trong code hay chat; đã lộ thì rotate. Secret cá nhân vào password manager; secret hạ tầng vào KMS hoặc secret store có audit và quyền tối thiểu, ưu tiên credential ngắn hạn. Mật khẩu người dùng không lưu kể cả đã mã hoá: dùng Argon2id, scrypt hoặc bcrypt với salt riêng và pepper, hoặc giao cho SSO.",
    k: [
      "Đúng công cụ cho từng loại secret",
      "Lộ thì rotate",
      "Password hash chậm, có salt và pepper",
    ],
  },
  "devops/encryption": {
    a: "Full-disk chống mất ổ đĩa, data store encryption chống đọc file qua OS, mã hoá tầng ứng dụng chống cả người có quyền database nhưng mất khả năng query. Dùng authenticated encryption đã kiểm chứng và quản lý key tách khỏi dữ liệu. TLS xác thực bằng certificate chain tới root CA mà máy khách tin, rồi trao đổi key đối xứng; tự động gia hạn, và mã hoá cả traffic nội bộ.",
    k: [
      "Ba lớp at rest chống ba loại truy cập",
      "Quản lý key tách khỏi dữ liệu",
      "Certificate chain, tự động gia hạn",
    ],
  },
  "devops/storage": {
    a: "Relational database là source of truth mặc định nhờ ACID và constraint. Thêm cache và CDN khi đọc lặp nhiều, chấp nhận bài toán invalidation; file vào object store; document store cho dữ liệu bán cấu trúc và search; columnar cho phân tích; queue cho việc nền một consumer, event stream cho nhiều bên cùng nghe. Chỉ thêm khi có nhu cầu thật vì mỗi loại là thêm thứ phải vận hành.",
    k: [
      "Relational là mặc định",
      "Mỗi loại store giải một nhu cầu",
      "Thêm store là thêm vận hành",
    ],
  },
  "devops/backup": {
    a: "Schema đổi bằng migration tool chạy trong CI/CD. Scale bằng replication rồi mới tới partitioning, vì sharding biến nó thành hệ phân tán. Replica không phải backup: lệnh xoá cũng được sao y. Cần continuous backup hoặc snapshot, theo quy tắc 3-2-1, mã hoá và phân quyền bản backup, và thử khôi phục định kỳ có ghi quy trình.",
    k: [
      "Migration có version",
      "Replication khác backup",
      "3-2-1 và thử khôi phục",
    ],
  },
  "devops/monitoring": {
    a: "Đo availability từ bên ngoài và bốn golden signal latency, errors, traffic, saturation. Log có cấu trúc, gom về một nơi. Structured event nhiều dimension và distributed tracing với trace ID cho phép hỏi những câu không tính trước. Thêm DORA metric để theo dõi chính quy trình delivery. Bắt đầu từ luồng quan trọng nhất rồi mở rộng.",
    k: [
      "Golden signal và availability",
      "Structured log, aggregation",
      "Tracing và observability",
    ],
  },
  "devops/oncall": {
    a: "Chỉ gọi người khi việc đó actionable, quan trọng và khẩn; còn lại tự động xử lý hoặc thành ticket để tránh alert fatigue. Lịch trực luân phiên, có developer tham gia, đo toil và dùng error budget. Sự cố có người điều phối, kênh thông báo, playbook; sau đó viết blameless postmortem rồi sửa alert và thêm tự động hoá.",
    k: [
      "Ba tiêu chí của alert",
      "On-call bền vững, error budget",
      "Playbook và blameless postmortem",
    ],
  },
  "devops/future": {
    a: "Hạ tầng ngày càng trừu tượng, bảo mật được đẩy sớm và phải là đường dễ đi nhất, internal developer platform gói sẵn delivery cho developer với đánh đổi giữa opinionated và tuỳ biến. GenAI còn hạn chế cho việc đòi độ tin cậy và lặp lại được vì có thể bịa; dùng kèm RAG để hiểu hạ tầng và hỗ trợ debug thì hữu ích hơn.",
    k: [
      "Secure by default",
      "Platform engineering và đánh đổi",
      "Giới hạn của GenAI",
    ],
  },
};
