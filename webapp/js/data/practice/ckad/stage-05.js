// Chặng d5 — Mạng. Một buổi khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d13", stage: "st-d5", domain: "networking", competencies: ["nw-svc", "nw-ingress", "nw-netpol"], requires: "d12", pieces: ["exposed"],
    title: "Service, Ingress, NetworkPolicy dạng đề CKAD",
    durationMin: 90,
    goals: [
      "Làm đề nhiều namespace: sửa selector hoặc port sai của Service, kiểm endpoints.",
      "Viết Ingress theo host và path trỏ đúng Service.",
      "Viết NetworkPolicy chỉ mở đúng một cặp Pod và nhớ egress cho DNS.",
    ],
    skills: [["k-svc-selector-fix", "f"], ["k-ingress-host-path", "v"], ["k-netpol-one-pair", "v"], ["k-cross-ns-dns", "g"]],
    docs: [["CKAD Study Guide, chương 21 (Services)", "21"], ["CKAD Study Guide, chương 22 (Ingresses)", "22"], ["CKAD Study Guide, chương 23 (Network Policies)", "23"]],
    stateIn: "Đầu ra d12.",
    stateOut: "Shop mở ra ngoài đúng một đường qua Ingress, mạng nội bộ chỉ mở các cặp cần thiết.",
  }),
];
