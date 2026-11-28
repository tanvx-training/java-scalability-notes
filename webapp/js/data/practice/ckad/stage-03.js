// Chặng d3 — Quan sát và bảo trì. Hai buổi khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d07", stage: "st-d3", domain: "observability", competencies: ["ob-deprecation"], requires: "d06",
    title: "API deprecation: tìm, đọc cảnh báo, sửa manifest cũ",
    goals: [
      "Dùng `api-resources`, `api-versions` và `explain` để biết phiên bản API nào còn dùng được trên cluster 1.37.",
      "Đọc cảnh báo deprecation khi `apply` và dùng `kubectl convert` để nâng manifest.",
      "Sửa tay một manifest dùng phiên bản đã bị gỡ cho chạy được.",
    ],
    skills: [["k-api-versions", "g"], ["k-explain-api", "g"], ["k-kubectl-convert", "d"]],
    docs: [["CKAD Study Guide, chương 13 (API Deprecations)", "13"]],
    stateIn: "Đầu ra d06.",
    stateOut: "Bộ manifest cũ của shop đã nâng lên API hiện hành.",
  }),
  skeleton({
    id: "d08", stage: "st-d3", domain: "observability", competencies: ["ob-probes", "ob-debug", "ob-cli"], requires: "d07",
    title: "Probe đủ loại và debug kiểu developer",
    goals: [
      "Viết startup, liveness và readiness probe bằng exec, http, tcp và grpc cho đúng tình huống.",
      "Debug bằng `logs -p`, `--all-containers`, `events` và `kubectl debug` (ephemeral, copy).",
      "Dùng `kubectl top` để tìm Pod ngốn tài nguyên.",
    ],
    skills: [["k-probe-startup", "v"], ["k-probe-grpc-exec", "v"], ["k-logs-previous", "g"], ["k-kubectl-debug", "d"], ["k-events-sorted", "g"]],
    docs: [["CKAD Study Guide, chương 14 (Container Probes)", "14"], ["CKAD Study Guide, chương 15 (Troubleshooting)", "15"]],
    stateIn: "Đầu ra d07.",
    stateOut: "Ba service shop có probe đúng loại; bạn debug được một Pod crash bằng ephemeral container.",
  }),
];
