// Liên kết chéo: tuần của giáo trình chứng chỉ → chương sách.
//
// Năm cuốn dùng CHUNG bảng này: Kubernetes in Action (k8sbook-*), CKAD Study
// Guide (ckadbook-*), CKA Study Guide (ckabook-*), CKS Study Guide (cksbook-*, chỉ nối vào track cks) và Kubernetes: Up and
// Running (kuar-*). CKAD Study Guide chỉ nối vào track ckad, đặt CUỐI mỗi
// mảng để chip cũ không đổi chỗ. Đây là MỘT object,
// mỗi id tuần đúng MỘT khoá — viết một tuần thành hai khoá cho hai cuốn là lỗi
// im lặng: JavaScript giữ khoá cuối và bỏ khoá trước, không cảnh báo, và N1
// không bắt được vì nó chỉ thấy object đã hợp nhất.
//
// roadmap.js merge bảng này vào `week.resources` lúc dựng track, nên dữ liệu
// lộ trình chứng chỉ (154 mục) không phải sửa một ký tự nào.
//
// Khoá là id tuần CÓ THẬT của track ckad/cka/cks; giá trị là id tài liệu sách.
// check-data.mjs (N1) chặn cả hai loại gõ nhầm.

export const bookCrossref = {
  // ----- CKAD -----
  "w1": ["k8sbook-01", "k8sbook-02", "k8sbook-03", "k8sbook-04", "k8sbook-07", "kuar-04", "ckadbook-03", "ckadbook-04"],
  "w2": ["k8sbook-05", "k8sbook-06", "kuar-05", "kuar-06", "ckadbook-05", "ckadbook-08", "ckadbook-09"],
  "w3": ["k8sbook-14", "k8sbook-15", "k8sbook-18", "kuar-10", "kuar-12", "ckadbook-06", "ckadbook-10", "ckadbook-11"],
  "w4": ["k8sbook-08", "kuar-13", "ckadbook-17", "ckadbook-18", "ckadbook-19", "ckadbook-20"],
  "w5": ["k8sbook-06", "ckadbook-13", "ckadbook-14", "ckadbook-15"],
  "w6": ["k8sbook-11", "k8sbook-12", "k8sbook-13", "kuar-07", "kuar-08", "ckadbook-21", "ckadbook-22", "ckadbook-23"],
  "w7": ["k8sbook-09", "k8sbook-10", "k8sbook-16", "kuar-16", "ckadbook-07", "ckadbook-12", "ckadbook-16"],
  "w8": ["ckadbook-B"],
  "w10": ["ckadbook-01", "ckadbook-A"],

  // ----- CKA -----
  "cka-w1": ["k8sbook-01", "k8sbook-04", "ckabook-02", "ckabook-03", "kuar-A"],
  "cka-w2": ["ckabook-04"],
  "cka-w3": ["ckabook-05"],
  "cka-w4": ["k8sbook-07", "k8sbook-17", "ckabook-13", "ckabook-14"],
  "cka-w5": ["k8sbook-09", "k8sbook-10", "ckabook-15", "ckabook-16", "kuar-16"],
  "cka-w6": ["k8sbook-11", "k8sbook-12", "k8sbook-13", "ckabook-17", "ckabook-18", "ckabook-19", "ckabook-20"],
  "cka-w7": ["ckabook-06", "ckabook-07", "ckabook-08"],
  "cka-w8": ["ckabook-21", "ckabook-22"],
  "cka-w9": ["ckabook-01", "ckabook-A"],

  // ----- CKS -----
  "cks-w1": ["cksbook-02"],
  "cks-w2": ["kuar-14", "cksbook-03"],
  "cks-w3": ["cksbook-04"],
  "cks-w4": ["k8sbook-08", "kuar-19", "cksbook-05"],
  "cks-w5": ["kuar-20", "cksbook-05"],
  "cks-w6": ["cksbook-06"],
  "cks-w7": ["cksbook-07"],
  "cks-w9": ["cksbook-01", "cksbook-A"],
};
