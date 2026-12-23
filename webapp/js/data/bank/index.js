// Ngân hàng đề — TỆP SINH TỰ ĐỘNG bằng scripts/build-bank.mjs (không sửa tay).
// Dữ liệu từng kỳ thi nặng vài trăm KB nên chỉ nạp khi mở trang Ngân hàng đề của kỳ thi đó.
export const BANK_COUNTS = {"ckad":{"total":202,"domains":{"design":41,"deployment":40,"observability":31,"environment":50,"networking":40}},"cka":{"total":180,"domains":{"troubleshooting":54,"architecture":45,"networking":36,"workloads":27,"storage":18}},"cks":{"total":150,"domains":{"setup":22,"hardening":23,"system":15,"microservice":30,"supply":30,"runtime":30}}};

const LOADERS = {
  "ckad": () => import("./ckad.js"),
  "cka": () => import("./cka.js"),
  "cks": () => import("./cks.js"),
};

// loadBank(cert) → Promise<mảng câu> (mảng rỗng nếu không có kỳ thi đó).
export const loadBank = (cert) => (LOADERS[cert] ? LOADERS[cert]().then((m) => m.tasks) : Promise.resolve([]));
