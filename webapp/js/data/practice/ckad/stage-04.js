// Chặng d4 — Môi trường, cấu hình và bảo mật. Bốn buổi khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  skeleton({
    id: "d09", stage: "st-d4", domain: "environment", competencies: ["en-security", "en-authz"], requires: "d08", pieces: ["hardened"],
    title: "SecurityContext, capabilities và Pod Security Admission",
    goals: [
      "Đặt runAsUser, runAsGroup, runAsNonRoot và fsGroup ở cấp Pod; readOnlyRootFilesystem và allowPrivilegeEscalation ở cấp container.",
      "Thêm và bỏ capabilities, đặt seccomp profile.",
      "Đọc lỗi từ chối của Pod Security Admission và sửa manifest cho qua mức restricted.",
    ],
    skills: [["k-securitycontext-pod", "v"], ["k-securitycontext-container", "v"], ["k-capabilities", "v"], ["k-psa-labels", "d"]],
    docs: [["CKAD Study Guide, chương 20 (Security Contexts)", "20"]],
    stateIn: "Đầu ra d08.",
    stateOut: "Container shop chạy non-root, rootfs chỉ đọc, bỏ hết capabilities không cần.",
  }),
  skeleton({
    id: "d10", stage: "st-d4", domain: "environment", competencies: ["en-sa", "en-authz"], requires: "d09", pieces: ["app-sa"],
    title: "ServiceAccount của app và authn, authz, admission góc developer",
    goals: [
      "Tạo ServiceAccount cho app, tắt automount khi không cần và đọc token được cấp.",
      "Kiểm quyền bằng `auth can-i --as system:serviceaccount:<ns>:<tên>` và viết Role tối thiểu.",
      "Đọc lỗi admission (PSA, quota, LimitRange) và biết ai đã từ chối.",
    ],
    skills: [["k-sa-token-automount", "v"], ["k-auth-can-i-as", "g"], ["k-role-minimal", "v"], ["k-admission-errors", "e"]],
    docs: [["CKAD Study Guide, chương 17 (Authentication, Authorization và Admission Control)", "17"]],
    stateIn: "Đầu ra d09.",
    stateOut: "App có ServiceAccount riêng với Role chỉ đủ dùng.",
  }),
  skeleton({
    id: "d11", stage: "st-d4", domain: "environment", competencies: ["en-configmap", "en-secret", "en-resources", "en-quota"], requires: "d10",
    title: "ConfigMap, Secret, resources và quota bấm giờ",
    goals: [
      "Tạo ConfigMap và Secret từ literal, file và env-file, nạp bằng envFrom, items và subPath, đặt immutable.",
      "Đặt requests và limits, tạo ResourceQuota và LimitRange ở namespace mới.",
      "Làm mỗi câu trong thời gian đề cho.",
    ],
    skills: [["k-cm-from-file", "g"], ["k-secret-envfrom", "v"], ["k-subpath-immutable", "v"], ["k-quota-new-namespace", "v"]],
    docs: [["CKAD Study Guide, chương 19 (ConfigMaps và Secrets)", "19"], ["CKAD Study Guide, chương 18 (Resource Requirements, Limits và Quotas)", "18"]],
    stateIn: "Đầu ra d10.",
    stateOut: "Namespace thử có quota và LimitRange; cấu hình shop tạo lại được từ file trong vài phút.",
  }),
  skeleton({
    id: "d12", stage: "st-d4", domain: "environment", competencies: ["en-crd"], requires: "d11",
    title: "CRD và operator góc developer",
    goals: [
      "Dò CR có sẵn bằng `api-resources` và `explain` trên cluster có cert-manager và ShopFeature.",
      "Tạo và sửa một CR của operator đã cài (Certificate, ShopFeature).",
      "Đọc status và events của CR để biết operator đã xử lý chưa.",
    ],
    skills: [["k-cr-discover", "g"], ["k-cr-create-edit", "v"], ["k-cr-status-events", "g"]],
    docs: [["CKAD Study Guide, chương 16 (CustomResourceDefinitions)", "16"]],
    stateIn: "Đầu ra d11; trạng thái gốc có cert-manager và CRD ShopFeature từ s39.",
    stateOut: "Bạn tạo và sửa CR của hai operator có sẵn mà không cần tra.",
  }),
];
