# Fundamentals of DevOps and Software Delivery — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Fundamentals of DevOps and Software Delivery* (Yevgeniy Brikman, O'Reilly). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/fundamentals-of-devops/` (không vào bản deploy). Code mẫu chính thức: [brikis98/devops-book](https://github.com/brikis98/devops-book).

## Chỗ sách in sai hoặc đã lỗi thời

Bản dịch giữ nguyên nội dung gốc; lộ trình đọc trong app nhắc nhiều chỗ dưới đây ở phần **Bẫy**. Danh sách soạn tháng 12/2026 trong lúc dịch, phần lớn chưa chạy thử lại; hãy kiểm tài liệu chính thức trước khi dựa vào.

- **Ch.1** sách nói security group mặc định chặn cả vào lẫn ra; thực tế chặn inbound, cho phép mọi outbound.
- **Ch.1-2** Node 21/23 (pub_23.x) đã EOL, dùng LTS. AWS free tier đổi sang cơ chế credit cho tài khoản tạo từ 7/2025.
- **Ch.2** tên AMI trong Packer đặt bằng ami_name (sách ghi name); aws_security_group_rule nay khuyến nghị thay bằng aws_vpc_security_group_ingress_rule.
- **Ch.3** function Lambda trong code tên lambda-sample, văn bản ghi sample-app-lambda; output describe deployment hiện max unavailable/surge trước khi cấu hình được thêm; Bảng 3-1 ghi filesystem Lambda read-only nhưng /tmp ghi được; Node 21/23, EKS 1.32, nodejs20.x đã cũ.
- **Ch.4** đường dẫn lambda-sample-app đúng là lambda-sample; npm ci --only=production → npm ci --omit=dev.
- **Ch.5** output OIDC ghi role/lambda-tests, role tạo ra là lambda-sample-tests; quyền đúng là pull-requests: write; dynamodb_table để khoá S3 backend đã deprecated, dùng use_lockfile.
- **Ch.6** Bảng 6-3 khoảng "2K–6K" đúng là 2K–16K; giải thích Ví dụ 6-21 ghi sample-app-frontend-service nhưng code dùng sample-app-frontend-loadbalancer.
- **Ch.7** mô tả IPv4 là bốn nhóm "hai chữ số thập phân" không đúng, mỗi nhóm là một số từ 0 đến 255; ví dụ curl cổng 8080 nhưng thông báo lỗi in port 80; `ssh -L 8080: <IP>:8080` thừa dấu cách; IPsec "port 50, 51" thật ra là số IP protocol (ESP, AH), chỉ 500 và 4500 là cổng UDP; root server do 12 tổ chức vận hành chứ không phải IANA; nối đôi một n máy cần n(n-1)/2 sợi chứ không phải n²; AWS App Mesh ngừng hỗ trợ từ 30/9/2026; istioctl verify-install đã bị bỏ ở Istio mới.
- **Ch.8** Let's Encrypt đang rút dần thời hạn certificate từ 90 xuống 45 ngày; Frontier không còn là supercomputer nhanh nhất; npm ci --only=production → --omit=dev.
- **Ch.9** Bảng 9-1 có ngày 1965-02-29 không tồn tại (code dùng 1965-02-25); schema migration ghi bảng customer, đúng là customers; bước 6 của message queue nói xoá message bảo đảm chỉ xử lý một lần, mâu thuẫn với đoạn at-least-once; Cassandra/Bigtable/HBase là wide-column store chứ không phải column-oriented như hình minh hoạ; ví dụ Redis "chọn C" trong CAP là giản lược (replication bất đồng bộ); runtime nodejs20.x đã EOL; Redis 8 và Elasticsearch đã có lại lựa chọn giấy phép AGPL.
- **Ch.10** tám số 9 là khoảng 0,3 giây mỗi năm, không phải vài microsecond; Ví dụ 10-8 tạo moduleA.log chứ không phải module-…; Atlassian đã ngừng bán Opsgenie.
- **Ch.11** FindBugs đã ngừng phát triển, kế nhiệm là SpotBugs.

## Ghi chú về khối code

- Dòng code bị cắt ở mép PDF được đối chiếu với repo chính thức; output bị cắt để dấu ….
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép.

## Mục lục

- [Chương 1. Cách deploy ứng dụng của bạn](01-how-to-deploy-your-app.md)
- [Chương 2. Cách quản lý hạ tầng bằng Infrastructure as Code](02-how-to-manage-your-infrastructure-as-code.md)
- [Chương 3. Cách quản lý ứng dụng bằng công cụ Orchestration](03-how-to-manage-your-apps-by-using-orchestration-tools.md)
- [Chương 4. Cách version, build và test code](04-how-to-version-build-and-test-your-code.md)
- [Chương 5. Cách thiết lập Continuous Integration và Continuous Delivery](05-how-to-set-up-continuous-integration-and-continuous-delivery.md)
- [Chương 6. Cách làm việc với nhiều team và environment](06-how-to-work-with-multiple-teams-and-environments.md)
- [Chương 7. Cách thiết lập Networking](07-how-to-set-up-networking.md)
- [Chương 8. Cách bảo mật giao tiếp và lưu trữ](08-how-to-secure-communication-and-storage.md)
- [Chương 9. Cách lưu trữ dữ liệu](09-how-to-store-data.md)
- [Chương 10. Cách monitor hệ thống của bạn](10-how-to-monitor-your-systems.md)
- [Chương 11. Tương lai của DevOps và Software Delivery](11-the-future-of-devops-and-software-delivery.md)
