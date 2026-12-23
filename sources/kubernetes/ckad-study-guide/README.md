# Certified Kubernetes Application Developer (CKAD) Study Guide, 2nd Edition — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Certified Kubernetes Application Developer (CKAD) Study Guide*, ấn bản 2 (Benjamin Muschko, O'Reilly). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/kubernetes/ckad-study-guide/` (không vào bản deploy).

Mỗi chương từ 4 tới 23 kết thúc bằng mục **"Những điểm cốt yếu cho kỳ thi"** và **"Bài tập mẫu"**; lời giải dồn vào Phụ lục A. Phụ lục B ánh xạ từng mục tiêu đề thi CKAD tới chương tương ứng.

## Chỗ sách lệch với Kubernetes hiện hành

Bản dịch giữ nguyên nội dung gốc; lộ trình `ckadbook` trong app né ba chỗ sau thay vì dạy theo:

- **Ch.15** dùng `kubectl alpha debug` (cú pháp thời 1.18) — kubectl hiện hành là `kubectl debug`.
- **Ch.20, Ví dụ 20-3** đặt `fsGroup` trong `securityContext` cấp container — trường này chỉ có ở cấp Pod.
- **Ch.22, Bảng 22-2** ghi pathType `Prefix` với `/app` không khớp `/app/test` — thực tế có khớp (Prefix so theo từng phần tử đường dẫn).

## Mục lục

- [Chương 1. Thông tin về kỳ thi và tài nguyên học tập](01-exam-details-and-resources.md)
- [Chương 2. Tổng quan nhanh về Kubernetes](02-kubernetes-in-a-nutshell.md)
- [Chương 3. Tương tác với Kubernetes](03-interacting-with-kubernetes.md)
- [Chương 4. Containers](04-containers.md)
- [Chương 5. Pods và Namespaces](05-pods-and-namespaces.md)
- [Chương 6. Jobs và CronJobs](06-jobs-and-cronjobs.md)
- [Chương 7. Volumes](07-volumes.md)
- [Chương 8. Multi-Container Pods](08-multi-container-pods.md)
- [Chương 9. Labels và Annotations](09-labels-and-annotations.md)
- [Chương 10. Deployments](10-deployments.md)
- [Chương 11. Deployment Strategies](11-deployment-strategies.md)
- [Chương 12. Helm](12-helm.md)
- [Chương 13. API Deprecations](13-api-deprecations.md)
- [Chương 14. Container Probes](14-container-probes.md)
- [Chương 15. Troubleshooting Pods và Containers](15-troubleshooting-pods-and-containers.md)
- [Chương 16. CustomResourceDefinitions (CRDs)](16-customresourcedefinitions-crds.md)
- [Chương 17. Authentication, Authorization và Admission Control](17-authentication-authorization-and-admission-control.md)
- [Chương 18. Resource Requirements, Limits và Quotas](18-resource-requirements-limits-and-quotas.md)
- [Chương 19. ConfigMaps và Secrets](19-configmaps-and-secrets.md)
- [Chương 20. Security Contexts](20-security-contexts.md)
- [Chương 21. Services](21-services.md)
- [Chương 22. Ingresses](22-ingresses.md)
- [Chương 23. Network Policies](23-network-policies.md)
- [Phụ lục A. Đáp án các câu hỏi ôn tập](A-answers-to-review-questions.md)
- [Phụ lục B. Hướng dẫn ôn thi](B-exam-review-guide.md)
