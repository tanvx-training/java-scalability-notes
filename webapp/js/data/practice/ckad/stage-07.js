// Chặng d7 — Mock. Hai buổi khung dẫn sang đề m1 và m2 (phát hành ở đợt 5).
import { mockSession } from "./skeleton.js";

export const sessions = [
  mockSession({
    id: "d16", stage: "st-d7", requires: "d15", title: "Mock 1",
    goals: [
      "Làm trọn đề m1 (khoảng 16 câu, 120 phút) trên cluster lab, chỉ tra kubernetes.io.",
      "Đạt ít nhất 66% và biết domain nào kéo điểm xuống.",
    ],
    stateIn: "Đầu ra d15.",
    stateOut: "Đề m1 đã chấm, điểm theo domain đã ghi.",
  }),
  mockSession({
    id: "d17", stage: "st-d7", requires: "d16", title: "Mock 2",
    goals: [
      "Làm trọn đề m2 (khoảng 16 câu, 120 phút), khó hơn m1 một bậc.",
      "Đạt ít nhất 75% trước khi đặt lịch thi thật.",
    ],
    stateIn: "Đầu ra d16.",
    stateOut: "Đề m2 đã chấm; đây là buổi cuối của chương trình.",
  }),
];
