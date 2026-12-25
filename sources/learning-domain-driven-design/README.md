# Learning Domain-Driven Design — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *Learning Domain-Driven Design* (Vlad Khononov, O'Reilly, 2021). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/learning-domain-driven-design/` (không vào bản deploy).

## Chỗ sách in sai hoặc đã lỗi thời

Bản dịch giữ nguyên nội dung gốc; lộ trình đọc trong app nhắc nhiều chỗ dưới đây ở phần **Bẫy**. Danh sách soạn tháng 12/2026 trong lúc dịch, phần lớn chưa chạy thử lại; hãy kiểm tài liệu chính thức trước khi dựa vào.

- **Ch.3** nhắc ví dụ telemarketing "ở chương 2" nhưng chương 2 không có ví dụ này.
- **Ch.5** DataTime = DateTime; Guid.New() = Guid.NewGuid(); CODE thiếu dấu ngoặc/chấm phẩy; tham số expectedVisits nhưng truyền visits.
- **Ch.6** `for:` là từ khóa nên named argument không hợp lệ; value object viết tay nay thường thay bằng record của C# 9.
- **Ch.7** Bảng 7-1 cột cuối và Bảng 11-1 tiêu đề cột cuối bị mép PDF cắt, bản dịch đặt tên theo suy đoán (updated-on, converted-on) và để dấu …; code dùng List.Append (của LINQ, không thêm phần tử), phải là Add; "version 5 thì áp dụng 5 event đầu" sai vì version bắt đầu từ 0 nên cần 6 event.
- **Ch.8** "request mới" trong đoạn checkpoint đúng ra là bản ghi mới.
- **Ch.9** code không compile (for phải là foreach, publish/Publish, repository/_repository); tên command không thống nhất TrackPublishingConfirmation và TrackConfirmation.
- **Ch.10** chú thích 2 trỏ Chương 11, đúng là Chương 14.
- **Ch.11** `player.Points *= 1 + percentage/100.0` không compile với int; ví dụ Supporting to Generic lẫn tên "document management" với quản lý hợp đồng.
- **Ch.14** sách gọi cả value object là ranh giới transaction, chỉ aggregate mới là ranh giới transaction.
- **Ch.15** ví dụ marriage-recorded nói không có thông tin khác nhưng payload có person-id thứ hai.
- **Ch.16** nói dimension được normalize cao, thực ra star schema thường denormalize dimension, normalize là đặc điểm của snowflake schema.

## Ghi chú về khối code

- Sách không có repo code đi kèm; dòng code C# bị cắt ở mép PDF được khôi phục theo cú pháp và ngữ cảnh.
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép.

## Mục lục

- [Chương 1. Phân tích Business Domain](01-analyzing-business-domains.md)
- [Chương 2. Khám phá Domain Knowledge](02-discovering-domain-knowledge.md)
- [Chương 3. Quản lý độ phức tạp của Domain](03-managing-domain-complexity.md)
- [Chương 4. Tích hợp các Bounded Context](04-integrating-bounded-contexts.md)
- [Chương 5. Hiện thực Business Logic đơn giản](05-implementing-simple-business-logic.md)
- [Chương 6. Xử lý Business Logic phức tạp](06-tackling-complex-business-logic.md)
- [Chương 7. Mô hình hóa chiều thời gian](07-modeling-the-dimension-of-time.md)
- [Chương 8. Architectural Pattern](08-architectural-patterns.md)
- [Chương 9. Communication Pattern](09-communication-patterns.md)
- [Chương 10. Heuristic thiết kế](10-design-heuristics.md)
- [Chương 11. Phát triển các quyết định thiết kế theo thời gian](11-evolving-design-decisions.md)
- [Chương 12. EventStorming](12-eventstorming.md)
- [Chương 13. Domain-Driven Design trong thực tế](13-domain-driven-design-in-the-real-world.md)
- [Chương 14. Microservices](14-microservices.md)
- [Chương 15. Event-Driven Architecture](15-event-driven-architecture.md)
- [Chương 16. Data Mesh](16-data-mesh.md)
- [Phụ lục A. Áp dụng DDD: Một nghiên cứu tình huống](A-applying-ddd-a-case-study.md)
