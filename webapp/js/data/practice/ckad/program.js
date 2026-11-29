// Chương trình thực hành CKAD — meta, đề thi, môi trường lab, project, chặng.
// 26 buổi mượn từ CKA (stage-00.js, tiến độ dùng chung với CKA), 17 buổi riêng (stage-01…07.js), kỹ năng ở skills.js,
// đề mock ở mocks.js (phát hành ở đợt sau). Ráp lại ở data/practice/index.js.
//
// Đối chiếu nguồn ngày 2026-11-28: curriculum CNCF CKAD_Curriculum_v1.37.pdf (github.com/cncf/curriculum) và trang
// kỳ thi CKAD của Linux Foundation (đề chạy Kubernetes v1.37, 2 giờ). Ngưỡng đậu 66% theo Candidate Handbook.
// Năng lực dưới đây chép nguyên văn PDF; id do thiết kế đặt.

export const program = {
  id: "ckad",
  field: "kubernetes",
  label: "CKAD",
  icon: "🧑‍💻",
  name: "Thực hành CKAD: đưa hệ shop Spring Boot lên Kubernetes theo góc nhìn developer",
  skillAreas: [
    { id: "kubernetes", label: "Kubernetes", prefix: "k-" },
    { id: "container", label: "Container", prefix: "ct-" },
    { id: "exam", label: "Phòng thi", prefix: "ex-" },
  ],
  exam: {
    k8sVersion: "1.37",
    curriculum: {
      version: "1.37",
      href: "https://github.com/cncf/curriculum/blob/main/CKAD_Curriculum_v1.37.pdf",
      checkedOn: "2026-11-28",
    },
    infoHref: "https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/",
    passPct: 66,
    durationMin: 120,
    domains: [
      { id: "design", label: "Application Design and Build", weight: 20 },
      { id: "deployment", label: "Application Deployment", weight: 20 },
      { id: "observability", label: "Application Observability and Maintenance", weight: 15 },
      { id: "environment", label: "Application Environment, Configuration and Security", weight: 25 },
      { id: "networking", label: "Services and Networking", weight: 20 },
    ],
    competencies: [
      { id: "de-image", domain: "design", text: "Define, build and modify container images" },
      { id: "de-workload", domain: "design", text: "Choose and use the right workload resource (Deployment, DaemonSet, CronJob, etc.)" },
      { id: "de-multi", domain: "design", text: "Understand multi-container Pod design patterns (e.g. sidecar, init and others)" },
      { id: "de-volumes", domain: "design", text: "Utilize persistent and ephemeral volumes" },
      { id: "dp-strategy", domain: "deployment", text: "Use Kubernetes primitives to implement common deployment strategies (e.g. blue/green or canary)" },
      { id: "dp-rolling", domain: "deployment", text: "Understand Deployments and how to perform rolling updates" },
      { id: "dp-helm", domain: "deployment", text: "Use the Helm package manager to deploy existing packages" },
      { id: "dp-kustomize", domain: "deployment", text: "Kustomize" },
      { id: "ob-deprecation", domain: "observability", text: "Understand API deprecations" },
      { id: "ob-probes", domain: "observability", text: "Implement probes and health checks" },
      { id: "ob-cli", domain: "observability", text: "Use built-in CLI tools to monitor Kubernetes applications" },
      { id: "ob-logs", domain: "observability", text: "Utilize container logs" },
      { id: "ob-debug", domain: "observability", text: "Debugging in Kubernetes" },
      { id: "en-crd", domain: "environment", text: "Discover and use resources that extend Kubernetes (CRD, Operators)" },
      { id: "en-authz", domain: "environment", text: "Understand authentication, authorization and admission control" },
      { id: "en-quota", domain: "environment", text: "Understand requests, limits, quotas" },
      { id: "en-configmap", domain: "environment", text: "Understand ConfigMaps" },
      { id: "en-resources", domain: "environment", text: "Define resource requirements" },
      { id: "en-secret", domain: "environment", text: "Create & consume Secrets" },
      { id: "en-sa", domain: "environment", text: "Understand ServiceAccounts" },
      { id: "en-security", domain: "environment", text: "Understand Application Security (SecurityContexts, Capabilities, etc.)" },
      { id: "nw-netpol", domain: "networking", text: "Demonstrate basic understanding of NetworkPolicies" },
      { id: "nw-svc", domain: "networking", text: "Provide and troubleshoot access to applications via services" },
      { id: "nw-ingress", domain: "networking", text: "Use Ingress rules to expose applications" },
    ],
  },
  env: {
    tool: "multipass",
    image: "24.04",
    // Dùng chung ba VM với CKA; trạng thái gốc = CKA sau buổi s42 (cluster 1.37).
    vms: [
      { name: "cka-cp", role: "control plane", cpus: 2, memGB: 3, diskGB: 20 },
      { name: "cka-w1", role: "worker", cpus: 2, memGB: 2, diskGB: 15 },
      { name: "cka-w2", role: "worker", cpus: 2, memGB: 2, diskGB: 15 },
    ],
    base: { program: "cka", session: "s42" },
    // Chạy từ gốc repo trên máy Mac. <session>, <mock>, <id> là chỗ điền. Không có `destroy`: VM thuộc về CKA.
    commands: {
      up: "./labs/lab up ckad",
      down: "./labs/lab down ckad",
      status: "./labs/lab status ckad",
      shell: "multipass shell cka-cp",
      begin: "./labs/lab begin ckad <session>",
      check: "./labs/lab check ckad <session>",
      verify: "./labs/lab verify ckad <session>",
      restore: "./labs/lab restore ckad <session>",
      break: "./labs/lab break ckad <id>",
      images: "./labs/lab images ckad",
      mockStart: "./labs/lab mock ckad <mock> start",
      mockScore: "./labs/lab mock ckad <mock> score",
      selftest: "./labs/lab selftest ckad",
    },
  },
  project: {
    summary:
      "Hệ thống \"shop\" quen thuộc từ CKA — `gateway`, `catalog`, `order` viết bằng Spring Boot cùng một PostgreSQL — nay nhìn bằng mắt " +
      "developer: bạn không dựng cluster mà nhận một cluster 1.37 đã dựng sẵn, tức trạng thái gốc sau buổi s42 của CKA (shop cài bằng Helm, " +
      "có CRD `ShopFeature` và cert-manager). Mỗi chặng đưa phần ứng dụng tiến thêm một bước: tự build image, thêm sidecar, chia lưu lượng canary, " +
      "khoá container bằng SecurityContext, cấp ServiceAccount tối thiểu rồi mở ra ngoài đúng một đường bằng Service, Ingress và NetworkPolicy.",
    architectureMd: [
      "```mermaid",
      "flowchart LR",
      "  mac[Máy Mac: curl / trình duyệt] --> ing[Ingress]",
      "  ing --> gw[gateway]",
      "  gw --> cat[catalog]",
      "  gw --> ord[order]",
      "  ord --> cat",
      "  cat --> pg[(PostgreSQL)]",
      "  ord --> pg",
      "  gw -.-> sc[sidecar log]",
      "```",
      "",
      "Chạy trên cluster 3 node có sẵn của CKA (`cka-cp`, `cka-w1`, `cka-w2`, Kubernetes 1.37) ở trạng thái sau buổi s42: shop cài bằng Helm, " +
        "CRD `ShopFeature` và cert-manager đã có mặt. Image build bằng podman trên node rồi nạp vào containerd, không cần registry.",
    ].join("\n"),
    pieces: [
      { id: "image", label: "Image shop tự build" },
      { id: "sidecar", label: "Sidecar ghi log" },
      { id: "canary", label: "Canary bằng tỷ lệ replica" },
      { id: "hardened", label: "Container đã siết SecurityContext" },
      { id: "app-sa", label: "ServiceAccount tối thiểu của app" },
      { id: "exposed", label: "Service, Ingress và NetworkPolicy" },
    ],
  },
  stages: [
    {
      id: "st-b1",
      title: "Nền: VM, Linux và container",
      goal: "Có ba VM lab, tay nghề vim, tmux, bash, Linux quản trị và network, và công cụ container thuần mà các buổi CKAD sau cần.",
      projectMilestone: "3 VM sẵn sàng, containerd/crictl dùng được",
      sessions: ["cka-s01", "cka-s02", "cka-s03", "cka-s04", "cka-s05"],
    },
    {
      id: "st-b2",
      title: "Workload, cấu hình và quan sát (mượn từ CKA)",
      goal: "Chạy shop bằng Pod, Deployment, ConfigMap/Secret, probe, rolling update; đặt requests/limits, quota, metrics và chẩn đoán Pod hỏng.",
      projectMilestone: "Ba service chạy, cấu hình tách khỏi image, có giới hạn tài nguyên",
      sessions: ["cka-s10", "cka-s11", "cka-s12", "cka-s13", "cka-s14", "cka-s15", "cka-s16", "cka-s17", "cka-s18", "cka-s20", "cka-s21"],
    },
    {
      id: "st-b3",
      title: "Lưu trữ, mạng, bảo mật và đóng gói (mượn từ CKA)",
      goal: "Cấp lưu trữ bền, đưa shop ra ngoài bằng Service, Ingress, NetworkPolicy, phân quyền cho ServiceAccount, đóng gói bằng Helm, Kustomize và dùng CRD.",
      projectMilestone: "PostgreSQL bền, mạng khoá đúng mức, cài lại bằng Helm/Kustomize",
      sessions: ["cka-s22", "cka-s24", "cka-s27", "cka-s29", "cka-s31", "cka-s32", "cka-s35", "cka-s37", "cka-s38", "cka-s39"],
    },
    {
      id: "st-d1",
      title: "Build và thiết kế ứng dụng",
      goal: "Tự build và sửa image, dùng đúng mẫu multi-container, chọn đúng workload và volume tạm cho từng bài toán.",
      projectMilestone: "Image shop tự build chạy trên cluster, có sidecar ghi log",
      sessions: ["d01", "d02", "d03", "d04"],
    },
    {
      id: "st-d2",
      title: "Triển khai",
      goal: "Triển khai blue/green và canary bằng primitive, tinh chỉnh rolling update, dùng Helm và Kustomize nhanh trong phòng thi.",
      projectMilestone: "Canary cho catalog chạy được",
      sessions: ["d05", "d06"],
    },
    {
      id: "st-d3",
      title: "Quan sát và bảo trì",
      goal: "Đọc cảnh báo API deprecation, viết đủ loại probe và debug Pod kiểu developer.",
      projectMilestone: "Manifest không còn API cũ, probe đủ loại",
      sessions: ["d07", "d08"],
    },
    {
      id: "st-d4",
      title: "Môi trường, cấu hình và bảo mật",
      goal: "Siết SecurityContext, cấp ServiceAccount tối thiểu, tạo ConfigMap/Secret/quota nhanh và dùng tài nguyên CRD của operator.",
      projectMilestone: "Container chạy non-root, app có ServiceAccount riêng",
      sessions: ["d09", "d10", "d11", "d12"],
    },
    {
      id: "st-d5",
      title: "Mạng",
      goal: "Làm đề Service, Ingress, NetworkPolicy nhiều namespace: sửa selector và port sai, mở đúng một cặp.",
      projectMilestone: "Shop mở ra ngoài đúng một đường",
      sessions: ["d13"],
    },
    {
      id: "st-d6",
      title: "Tốc độ",
      goal: "Quen lệnh imperative, dry-run, explain và tra docs; chẩn đoán nhanh các lỗi ẩn có bấm giờ.",
      projectMilestone: "Bộ phản xạ phòng thi",
      sessions: ["d14", "d15"],
    },
    {
      id: "st-d7",
      title: "Mock",
      goal: "Làm hai đề thi thử đầy đủ 120 phút trên chính cluster lab, chấm điểm theo domain.",
      projectMilestone: "Điểm theo domain",
      sessions: ["d16", "d17"],
    },
  ],
};
