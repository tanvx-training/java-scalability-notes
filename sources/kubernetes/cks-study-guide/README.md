# Certified Kubernetes Security Specialist (CKS) Study Guide — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Certified Kubernetes Security Specialist (CKS) Study Guide* (Benjamin Muschko, O'Reilly, 2023). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/kubernetes/cks-study-guide/` (không vào bản deploy).

Chương 2 tới 7 kết thúc bằng mục **"Những điểm cốt yếu cho kỳ thi"** và **"Bài tập mẫu"**; lời giải dồn vào Phụ lục A.

## Chỗ sách lệch với đề thi và Kubernetes hiện hành

Bản dịch giữ nguyên nội dung gốc; lộ trình `cksbook` trong app nhắc các chỗ sau ở phần **Bẫy**. Đề cương đối chiếu với trang CKS của Linux Foundation ngày 2026-12-24 (đề chạy v1.37); các điểm kỹ thuật chưa chạy thử trên cluster.

- **Ch.1** ghi Cluster Setup 10% và System Hardening 15%; đề hiện hành là 15% và 10%. Sách không dạy SBOM, KubeLinter và mã hoá Pod-to-Pod bằng Cilium/Istio.
- **Ch.2** Bảng 2-1 in port API server `6643` (đúng: `6443`); `kubectl create token` dùng `--duration`, không phải `--ttl`, và không tạo được token vĩnh viễn; manifest Dashboard v2.6.0 đã cũ.
- **Ch.3** một lệnh in `base64 -` (đúng: `base64 -d`); gọi `create token` lần nữa không vô hiệu token cũ.
- **Ch.4** dùng annotation AppArmor beta; từ 1.30 dùng `securityContext.appArmorProfile`.
- **Ch.5** nói `allowPrivilegeEscalation` mặc định là `false` (bỏ trống thì được phép leo thang); in `readonly` (đúng: `readOnly`); đoạn mô tả TLS thường viết ngược vai server và client.
- **Ch.6** cờ Trivy `--security-checks` nay là `--scanners`; đề bài tập 2 viết ngược Pod nào phải bị từ chối; `gcr.io` đã được thay bằng Artifact Registry.
- **Ch.7** cách cài Falco qua `apt-key` và tên systemd unit đã khác ở bản mới.

## Ghi chú về khối code

- PDF gốc cắt mép phải của một số dòng. YAML, rule và lệnh bị cắt đã được **khôi phục theo ngữ cảnh** để dùng được (Ví dụ 3-1, 6-7, 6-10, 7-1, 7-3, 7-6 và một số lệnh ở chương 2, 3, 5, Phụ lục A); vài dòng dài được nối lại thành một dòng. Output bị cắt thì giữ như trong PDF.
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép, nhất là với tệp JSON (Ví dụ 4-4).

## Mục lục

- [Chương 1. Thông tin về kỳ thi và tài nguyên học tập](01-exam-details-and-resources.md)
- [Chương 2. Cluster Setup](02-cluster-setup.md)
- [Chương 3. Cluster Hardening](03-cluster-hardening.md)
- [Chương 4. System Hardening](04-system-hardening.md)
- [Chương 5. Minimizing Microservice Vulnerabilities](05-minimizing-microservice-vulnerabilities.md)
- [Chương 6. Supply Chain Security](06-supply-chain-security.md)
- [Chương 7. Monitoring, Logging, and Runtime Security](07-monitoring-logging-and-runtime-security.md)
- [Phụ lục A. Đáp án các câu hỏi ôn tập](A-answers-to-review-questions.md)
