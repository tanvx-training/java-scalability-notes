// Roadmap chuyên đề: xây và vận hành một hệ thống Spring Boot nhiều service trên Kubernetes.
// Nguồn: Cloud Native Spring in Action (Thomas Vitale). id node là khoá lưu tiến độ: không đổi.

import { n } from "./node.js";

export const cloudspring = {
  id: "cloudspring",
  title: "Spring trên cloud",
  kind: "Chuyên đề",
  tone: "amber",
  desc: "Từ một REST service Spring Boot tới hệ thống nhiều service trên Kubernetes: cấu hình, dữ liệu, gateway, event, bảo mật, quan sát và GitOps.",
  outcome: "Bạn dựng được một hệ thống Spring Boot nhiều service trên Kubernetes, phát hành không gián đoạn và lần ra nguyên nhân khi nó lỗi.",
  sections: [
    { id: "base", title: "Nền tảng", nodes: [
      n("cnmodel", "Cloud native là gì", "Một ứng dụng chạy trong container còn thiếu những thuộc tính nào thì chưa thể gọi là cloud native?",
        { docs: ["cnspring-01"], weeks: ["cloud-native-spring:cn-w1"] }),
      n("factors", "Nguyên tắc 15-Factor", "Vì sao một artifact chỉ nên được build một lần rồi đi qua mọi môi trường?",
        { docs: ["cnspring-02"], more: ["cnspring-01"], weeks: ["cloud-native-spring:cn-w2"] }),
      n("service", "REST service và test", "Vì sao `@NotBlank` trên record vẫn có thể không chặn được request rỗng?",
        { docs: ["cnspring-03"], weeks: ["cloud-native-spring:cn-w3"] }),
    ] },
    { id: "state", title: "Cấu hình và dữ liệu", nodes: [
      n("config", "Cấu hình ngoài và Config Server", "Khi cùng một key có ở tham số dòng lệnh, environment variable và file, Spring Boot chọn gì?",
        { docs: ["cnspring-04"], weeks: ["cloud-native-spring:cn-w4"] }),
      n("persist", "Dữ liệu và migration", "Vì sao thêm một cột `NOT NULL` trong một bước có thể làm hỏng rolling update?",
        { docs: ["cnspring-05"], weeks: ["cloud-native-spring:cn-w5"] }),
      n("k8sconfig", "ConfigMap, Secret và Kustomize", "Secret của Kubernetes bảo vệ được gì, và không bảo vệ được gì?",
        { docs: ["cnspring-14"], more: ["cnspring-04", "k8sbook-08"], weeks: ["cloud-native-spring:cn-w13"] }),
    ] },
    { id: "run", title: "Đóng gói và chạy trên Kubernetes", nodes: [
      n("image", "Container image", "Đổi một dòng code Java thì những phần nào của image phải build và đẩy lại?",
        { docs: ["cnspring-06"], weeks: ["cloud-native-spring:cn-w6"] }),
      n("deploy", "Deployment và Service", "Request gửi tới tên một Service đi đến Pod nào, và ai quyết định?",
        { docs: ["cnspring-07"], more: ["cnspring-A"], weeks: ["cloud-native-spring:cn-w7"] }),
      n("dispose", "Graceful shutdown và scaling", "Vì sao đã bật graceful shutdown mà rolling update vẫn rớt request?",
        { docs: ["cnspring-07"], more: ["cnspring-15", "cnspring-13"], weeks: ["cloud-native-spring:cn-w7"] }),
      n("devloop", "Môi trường local", "Vòng lặp sửa code, build image, deploy vào cluster local nên được tự động hóa thế nào?",
        { docs: ["cnspring-A"], more: ["cnspring-07"], weeks: ["cloud-native-spring:cn-w7"], opt: true }),
    ] },
    { id: "talk", title: "Nhiều service nói chuyện", nodes: [
      n("reactive", "Reactive và lời gọi chịu lỗi", "Timeout, retry và fallback phải xếp theo thứ tự nào trên một `WebClient`, và vì sao?",
        { docs: ["cnspring-08"], weeks: ["cloud-native-spring:cn-w8"] }),
      n("gateway", "Gateway, circuit breaker, rate limit", "Circuit breaker chuyển giữa closed, open và half-open dựa trên điều gì?",
        { docs: ["cnspring-09"], weeks: ["cloud-native-spring:cn-w9"] }),
      n("events", "Event-driven", "Vì sao consumer phải idempotent, và điều gì xảy ra nếu ghi database xong mà publish thất bại?",
        { docs: ["cnspring-10"], weeks: ["cloud-native-spring:cn-w10"] }),
    ] },
    { id: "secure", title: "Bảo mật", nodes: [
      n("authn", "Đăng nhập bằng OIDC", "Vì sao backend làm OAuth2 Client còn SPA chỉ giữ session cookie?",
        { docs: ["cnspring-11"], more: ["springsec-13", "springsec-16"], weeks: ["cloud-native-spring:cn-w11"] }),
      n("authz", "Token relay và phân quyền", "Role trong JWT biến thành quyền trên endpoint qua những bước nào?",
        { docs: ["cnspring-12"], more: ["springsec-15"], weeks: ["cloud-native-spring:cn-w12"] }),
      n("ownership", "Quyền theo chủ sở hữu và auditing", "Có đúng role rồi, điều gì ngăn người dùng đọc dữ liệu của người khác?",
        { docs: ["cnspring-12"], weeks: ["cloud-native-spring:cn-w12"] }),
    ] },
    { id: "operate", title: "Vận hành", nodes: [
      n("observe", "Observability và health", "Từ một alert độ trễ, bạn đi tới dòng code gây chậm bằng những tín hiệu nào?",
        { docs: ["cnspring-13"], weeks: ["cloud-native-spring:cn-w13"] }),
      n("deliver", "Pipeline và tài nguyên production", "Một release candidate phải qua những chặng nào trước khi lên production, và được định danh ra sao?",
        { docs: ["cnspring-15"], more: ["cnspring-03", "cnspring-06"], weeks: ["cloud-native-spring:cn-w14"] }),
      n("gitops", "GitOps với Argo CD", "Pull-based deployment đổi gì so với để pipeline chạy `kubectl apply`?",
        { docs: ["cnspring-15"], more: ["cnspring-14"], weeks: ["cloud-native-spring:cn-w14"] }),
      n("production", "Kubernetes trên cloud thật", "Chuyển từ minikube sang cluster quản lý của nhà cung cấp, những gì phải thay đổi?",
        { docs: ["cnspring-B"], more: ["cnspring-15"], opt: true }),
      n("serverless", "Native image và Knative", "Khi nào đáng biên dịch native và cho service scale về không?",
        { docs: ["cnspring-16"], weeks: ["cloud-native-spring:cn-w14"], opt: true }),
    ] },
  ],
  finish: [
    { label: "Phỏng vấn: Cloud Native Spring", href: "#/interview", field: "cloud-native-spring" },
    { label: "Trắc nghiệm: Cloud Native Spring", href: "#/quiz", field: "cloud-native-spring" },
  ],
};
