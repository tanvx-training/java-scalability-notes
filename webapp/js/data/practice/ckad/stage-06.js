// Chặng d6 — Tốc độ. Hai buổi khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d14", stage: "st-d6", domain: null, competencies: [], requires: "d13",
    title: "Kỹ năng phòng thi CKAD: imperative, dry-run, explain, tra docs",
    goals: [
      "Tạo mọi tài nguyên phổ biến bằng lệnh imperative và `--dry-run=client -o yaml`.",
      "Đổi context và namespace đúng lúc, đặt alias, tra docs nhanh bằng `explain` và trang kubernetes.io.",
      "Làm một bộ khoảng 15 câu ngắn bấm giờ.",
    ],
    skills: [["ex-imperative-dryrun", "g"], ["ex-explain-fields", "g"], ["ex-context-namespace", "g"], ["ex-docs-lookup", "s"]],
    docs: [["CKAD Study Guide, chương 3 (Interacting with Kubernetes)", "03"]],
    stateIn: "Đầu ra d13.",
    stateOut: "Bộ 15 câu ngắn làm xong trong thời gian mục tiêu.",
  }),
  skeleton({
    id: "d15", stage: "st-d6", domain: "observability", competencies: ["ob-debug", "ob-logs"], requires: "d14",
    title: "Bộ sự cố app bấm giờ",
    goals: [
      "Chẩn đoán lỗi ẩn do `lab break ckad` gây ra: image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn.",
      "Đi theo thứ tự cố định: Pod, describe, logs, events, rồi mới sửa.",
      "Mỗi sự cố trong thời gian mục tiêu của đề.",
    ],
    skills: [["k-triage-order", "e"], ["k-find-hidden-fault", "f"]],
    docs: [["CKAD Study Guide, chương 15 (Troubleshooting)", "15"]],
    stateIn: "Đầu ra d14.",
    stateOut: "Sáu sự cố ẩn đã chẩn đoán xong, bạn có sổ tay thứ tự triage riêng.",
  }),
];
