// Chặng d1 — Build và thiết kế ứng dụng. Bốn buổi khung; lab ở labs/ckad/sessions/ khi phát hành (đợt sau).
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d01", stage: "st-d1", domain: "design", competencies: ["de-image"], requires: "cka-s39", pieces: ["image"],
    title: "Container image: Dockerfile, build, nạp vào containerd, sửa image",
    goals: [
      "Viết Dockerfile cho một service shop, build và tag bằng podman trên node rồi `save` và nạp vào containerd.",
      "Sửa image có sẵn theo yêu cầu đề: multi-stage để giảm kích thước, đổi sang user non-root.",
      "Chạy image vừa build trên cluster và đọc lỗi `ErrImagePull` hoặc `ImagePullBackOff` khi tag sai.",
    ],
    skills: [["ct-dockerfile-write", "v"], ["ct-podman-build-save", "g"], ["ct-ctr-import", "g"], ["ct-multistage-build", "v"], ["ct-nonroot-user", "f"]],
    docs: [["CKAD Study Guide, chương 4 (Containers)", "04"]],
    stateIn: "Trạng thái gốc: cluster 1.37 sau buổi s42 của CKA, shop cài bằng Helm, CRD `ShopFeature` và cert-manager có mặt trên cluster.",
    stateOut: "Image shop tự build, nạp vào containerd của cả ba node và chạy được trên cluster.",
  }),
  skeleton({
    id: "d02", stage: "st-d1", domain: "design", competencies: ["de-multi"], requires: "d01", pieces: ["sidecar"],
    title: "Multi-container Pod: init, sidecar native, adapter, ambassador",
    goals: [
      "Viết initContainer chờ một phụ thuộc và sidecar native (`restartPolicy: Always` trong initContainers).",
      "Chia dữ liệu giữa các container bằng `emptyDir` và phân biệt adapter với ambassador.",
      "Chọn đúng mẫu cho một đề bài và đọc log từng container trong Pod.",
    ],
    skills: [["k-init-container", "v"], ["k-sidecar-native", "v"], ["k-shared-emptydir", "v"], ["k-adapter-ambassador", "e"]],
    docs: [["CKAD Study Guide, chương 8 (Multi-container Pods)", "08"]],
    stateIn: "Đầu ra d01: image shop tự build chạy trên cluster.",
    stateOut: "Pod gateway có sidecar ghi log chạy cùng container chính.",
  }),
  skeleton({
    id: "d03", stage: "st-d1", domain: "design", competencies: ["de-workload"], requires: "d02",
    title: "Chọn đúng workload; Job nâng cao và CronJob",
    goals: [
      "Chọn đúng giữa Deployment, StatefulSet, DaemonSet, Job và CronJob cho một mô tả bài toán.",
      "Cấu hình Job với completions, parallelism, Indexed, backoffLimit, activeDeadlineSeconds và ttlSecondsAfterFinished.",
      "Đặt concurrencyPolicy, suspend và history cho CronJob rồi chạy thử một lần bằng `create job --from`.",
    ],
    skills: [["k-pick-workload", "e"], ["k-job-completions", "v"], ["k-job-indexed", "d"], ["k-job-deadline-ttl", "v"], ["k-cronjob-policy", "v"]],
    docs: [["CKAD Study Guide, chương 6 (Jobs và CronJobs)", "06"]],
    stateIn: "Đầu ra d02.",
    stateOut: "Một Job và một CronJob của shop (dọn dữ liệu) chạy đúng cấu hình.",
  }),
  skeleton({
    id: "d04", stage: "st-d1", domain: "design", competencies: ["de-volumes"], requires: "d03",
    title: "Volume tạm và projected, Downward API",
    goals: [
      "Dùng emptyDir với `medium: Memory` và `sizeLimit`, và generic ephemeral volume.",
      "Gộp ConfigMap, Secret, downwardAPI và token vào một projected volume.",
      "Đưa thông tin Pod vào container bằng Downward API qua biến môi trường.",
    ],
    skills: [["k-emptydir-memory", "v"], ["k-ephemeral-volume", "d"], ["k-projected-volume", "d"], ["k-downward-api", "v"]],
    docs: [["CKAD Study Guide, chương 7 (Volumes)", "07"]],
    stateIn: "Đầu ra d03.",
    stateOut: "Pod của shop đọc cấu hình từ projected volume và biết tên Pod của chính nó.",
  }),
];
