// Roadmap "DevOps và delivery".
// Nguồn chính: Fundamentals of DevOps and Software Delivery (docs devops-01…11).
import { n } from "./node.js";

export const devops = {
  id: "devops",
  title: "DevOps và delivery",
  kind: "Làm chủ",
  tone: "green",
  desc: "Đi từ ứng dụng chạy trên máy cá nhân tới hệ thống production: hạ tầng bằng code, orchestration, CI/CD, nhiều môi trường, mạng, bảo mật, dữ liệu và giám sát.",
  outcome: "Đưa được một ứng dụng từ máy cá nhân lên production với IaC, CI/CD, nhiều môi trường, bảo mật và giám sát, và giải thích được từng đánh đổi.",
  sections: [
    {
      id: "base", title: "Deploy đầu tiên",
      nodes: [
        n("hosting", "Chọn nơi chạy", "Khi nào PaaS là đủ, và dấu hiệu nào buộc bạn chuyển sang IaaS hoặc giữ on prem?",
          { docs: ["devops-01"], weeks: ["devops:do-w1"] }),
        n("evolution", "Lộ trình DevOps theo giai đoạn", "Với quy mô hiện tại của bạn, bước cải thiện delivery nào đáng làm tiếp theo, và vì sao chưa làm các bước xa hơn?",
          { docs: ["devops-01"], weeks: ["devops:do-w1"] }),
      ],
    },
    {
      id: "iac", title: "Hạ tầng bằng code",
      nodes: [
        n("iactools", "Bốn nhóm công cụ IaC", "Ad hoc script, configuration management, server templating và provisioning mỗi loại giải việc gì?",
          { docs: ["devops-02"], weeks: ["devops:do-w2"] }),
        n("iacteam", "Làm việc với IaC trong đội", "Làm sao đưa một hạ tầng đang sửa tay sang code mà không phải dừng mọi việc để viết lại?",
          { docs: ["devops-02"], weeks: ["devops:do-w2"] }),
      ],
    },
    {
      id: "run", title: "Chạy ứng dụng",
      nodes: [
        n("orchcore", "Bài toán orchestration", "Ngoài việc khởi động process, hệ thống production phải giải những bài toán nào và server orchestration kém ở đâu?",
          { docs: ["devops-03"], weeks: ["devops:do-w3"] }),
        n("containers", "Docker và Kubernetes", "Container giải gì so với VM, và một Deployment rolling update diễn ra thế nào?",
          { docs: ["devops-03"], weeks: ["devops:do-w4"] }),
        n("serverless", "Serverless và chọn nền tảng", "Khi nào function là lựa chọn tốt, và giới hạn nào khiến bạn chọn VM hoặc container?",
          { docs: ["devops-03"], weeks: ["devops:do-w4"] }),
      ],
    },
    {
      id: "ship", title: "Từ commit tới production",
      nodes: [
        n("vcs", "Version control và build", "Commit, pull request và dependency nên được tổ chức ra sao để người khác review và build lại được?",
          { docs: ["devops-04"], weeks: ["devops:do-w5"] }),
        n("testing", "Automated test", "Bạn chia công sức giữa static analysis, unit, integration và E2E test ra sao, và khi nào đáng viết test?",
          { docs: ["devops-04"], weeks: ["devops:do-w5"] }),
        n("ci", "Continuous integration", "Vì sao branch sống lâu gây đau, và làm sao merge hằng ngày khi tính năng lớn chưa xong?",
          { docs: ["devops-05"], weeks: ["devops:do-w6"] }),
        n("cd", "Deployment pipeline", "Pipeline deploy an toàn gồm gì, dùng chiến lược nào và cấp quyền cho nó ra sao?",
          { docs: ["devops-05"], weeks: ["devops:do-w6"] }),
      ],
    },
    {
      id: "scale", title: "Nhiều team, môi trường và mạng",
      nodes: [
        n("envs", "Nhiều environment và cấu hình", "Tách environment ở mức nào, và giữ khác biệt cấu hình giữa chúng ra sao cho an toàn?",
          { docs: ["devops-06"], weeks: ["devops:do-w7"] }),
        n("split", "Tách library và service", "Dấu hiệu nào cho thấy nên tách một phần codebase, và bạn phải trả giá gì?",
          { docs: ["devops-06"], weeks: ["devops:do-w7"], opt: true }),
        n("network", "Networking và truy cập", "Thiết kế mạng thế nào để database không lộ ra internet mà người vận hành vẫn vào được?",
          { docs: ["devops-07"], weeks: ["devops:do-w8"] }),
        n("servicecomm", "Giao tiếp giữa service", "Các service tìm và nói chuyện với nhau bằng gì, và khi nào service mesh đáng giá?",
          { docs: ["devops-07"], weeks: ["devops:do-w8"], opt: true }),
      ],
    },
    {
      id: "secure", title: "Bảo mật",
      nodes: [
        n("secrets", "Secret và mật khẩu", "Secret của đội, của hạ tầng và mật khẩu người dùng nên cất ở đâu?",
          { docs: ["devops-08"], weeks: ["devops:do-w9"] }),
        n("encryption", "Mã hoá at rest và in transit", "Mỗi lớp mã hoá chặn được kẻ tấn công nào, và TLS certificate được tin dựa vào đâu?",
          { docs: ["devops-08"], weeks: ["devops:do-w9"] }),
      ],
    },
    {
      id: "operate", title: "Dữ liệu và vận hành",
      nodes: [
        n("storage", "Chọn data store", "Khi nào cần cache, object store, document store, columnar database hay queue bên cạnh relational database?",
          { docs: ["devops-09"], weeks: ["devops:do-w10"] }),
        n("backup", "Migration, scaling và backup", "Làm sao đổi schema, scale database và chắc chắn khôi phục được khi có người xoá nhầm?",
          { docs: ["devops-09"], weeks: ["devops:do-w10"] }),
        n("monitoring", "Log, metric, event", "Làm sao biết hệ thống lỗi trước khách hàng và tìm ra nguyên nhân mà không SSH từng máy?",
          { docs: ["devops-10"], weeks: ["devops:do-w11"] }),
        n("oncall", "Alert và xử lý sự cố", "Alert nào được phép gọi người dậy, và sau sự cố đội làm gì?",
          { docs: ["devops-10"], weeks: ["devops:do-w11"] }),
        n("future", "Xu hướng delivery", "Secure by default, platform engineering và GenAI đổi công việc DevOps của bạn ở đâu, và chưa đổi ở đâu?",
          { docs: ["devops-11"], weeks: ["devops:do-w12"], opt: true }),
      ],
    },
  ],
  finish: [
    { label: "Phỏng vấn: DevOps", href: "#/interview", field: "devops" },
    { label: "Trắc nghiệm: DevOps", href: "#/quiz", field: "devops" },
  ],
};
