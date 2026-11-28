// Chặng d2 — Triển khai. Hai buổi khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d05", stage: "st-d2", domain: "deployment", competencies: ["dp-strategy", "dp-rolling"], requires: "d04", pieces: ["canary"],
    title: "Blue/green và canary bằng primitive, tinh chỉnh rolling update",
    goals: [
      "Làm blue/green bằng hai Deployment và đổi selector của Service.",
      "Làm canary bằng tỷ lệ replica dưới cùng một label của Service và đo tỷ lệ lưu lượng.",
      "Đặt maxSurge, maxUnavailable và dùng `rollout pause` và `rollout resume`.",
    ],
    skills: [["k-bluegreen-selector", "v"], ["k-canary-replicas", "v"], ["k-surge-unavailable", "v"], ["k-rollout-pause", "g"]],
    docs: [["CKAD Study Guide, chương 11 (Deployment Strategies)", "11"], ["CKAD Study Guide, chương 10 (Deployments)", "10"]],
    stateIn: "Đầu ra d04.",
    stateOut: "catalog có phiên bản canary nhận một phần lưu lượng, đổi về bản ổn định được.",
  }),
  skeleton({
    id: "d06", stage: "st-d2", domain: "deployment", competencies: ["dp-helm", "dp-kustomize"], requires: "d05",
    title: "Helm và Kustomize góc developer, bấm giờ",
    goals: [
      "Tìm, cài, nâng cấp, rollback và `template` một chart có sẵn với `--set` và `-f`.",
      "Viết kustomization với patches, images, configMapGenerator và `apply -k`.",
      "Làm mỗi câu trong thời gian đề cho, không tra docs quá một lần.",
    ],
    skills: [["k-helm-install-values", "g"], ["k-helm-rollback-template", "g"], ["k-kustomize-patches", "v"], ["k-kustomize-generator", "v"]],
    docs: [["CKAD Study Guide, chương 12 (Helm)", "12"]],
    stateIn: "Đầu ra d05.",
    stateOut: "Một chart công khai cài và nâng cấp được, một overlay Kustomize cho shop áp được.",
  }),
];
