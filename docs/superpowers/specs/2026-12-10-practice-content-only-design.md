# Thực hành CKA và CKAD chỉ còn nội dung — thiết kế ngắn

Ngày: 2026-12-10. Liên quan: `2026-11-13-practice-module-cka-design.md`, `2026-11-28-practice-ckad-design.md`.

## Ý định

Chủ dự án đã hiểu nhầm phạm vi phần Thực hành. Thứ anh cần cho mỗi buổi là:
- danh sách bài tập;
- hướng dẫn chi tiết kiến thức cần chuẩn bị;
- cách tư duy và cách xử lý vấn đề;
- mẹo làm bài.

Anh **không cần** lab tự dựng, chấm tự động hay đo đạc trên VM. Việc đo trên 3 VM `cka-*` tốn nhiều ngày, đẩy tải máy vượt ngưỡng và ăn ổ đĩa. Anh chọn hướng nhẹ nhất: giữ nội dung đã viết, gỡ phần gắn với lab, áp cho cả CKA và CKAD.

## Mục tiêu / Không phải mục tiêu / Phản mục tiêu

- **Mục tiêu:**
  - Trang buổi của `cka` và `ckad` không còn lệnh `./labs/lab`, khối khởi động lab, output verify, trạng thái vào/ra của lab hay gợi ý restore.
  - Đề mock tự chấm được trên trang.
  - CKAD đủ 43/43 buổi với d15–d17 và hai đề mock viết dạng nội dung.
- **Không phải mục tiêu:**
  - Viết lại bài tập. Bài tập vẫn lấy app shop làm bối cảnh, người học làm trên cluster nào cũng được.
  - Xoá thư mục `labs/`.
  - Đụng chương trình `ssia`.
- **Phản mục tiêu:**
  - Trang buổi còn lệnh lab, hoặc còn câu bảo người học chạy verify.
  - Đề mock không chấm được.
  - `ssia` mất khối lab của nó.
  - `check-data` đỏ.

## Cách làm (hướng đã chọn)

| Hướng | Đánh đổi | Kết luận |
|---|---|---|
| Gỡ phần lab, giữ nội dung | Nhanh, làm offline. Bài tập vẫn mang bối cảnh shop. | **Chọn** |
| Viết lại bài tập 96 buổi thành câu độc lập | Hợp mọi cluster, nhưng là dự án lớn | Loại |
| Xoá cả `labs/` | Repo gọn hơn, nhưng xoá công đã làm và test | Loại; giữ `labs/` nguyên |

### Cơ chế chung (không viết cứng tên chương trình, PR12)

- **Kiểu môi trường mới:** `env.tool: "none"` thêm vào `ENV_TOOLS`. `cka` và `ckad` khai `env: { tool: "none" }` và bỏ `vms`, `commands`, `base`.
- **Giao diện (`views/practice.js`):**
  - Chương trình không có lệnh lab thì ẩn lệnh khởi động, restore, khối trạng thái đầu vào/đầu ra và output verify. Hiện nay `labCmd` đã trả `null` khi không có lệnh, nên phần lớn tự ẩn; chỉ cần ẩn thêm `stateIn`, `stateOut`, `verifyOutput`.
  - Trang mock khi không có lệnh `mockScore` hiện form **tự chấm**. Mỗi câu có nút mở lời giải (gồm tiêu chí chấm) và ô điểm 0…weight. Nút "Lưu kết quả" tạo đúng bản ghi mà dòng `devprep-mock:v1:…` vẫn tạo, nên lịch sử và bảng điểm theo domain vẫn dùng chung.
- **`check-data`:** với chương trình `tool: "none"`, bỏ qua các luật chỉ có nghĩa khi có lab:
  - script của buổi, mốc, lỗi gây có chủ ý và thư mục mock (PR11);
  - an toàn restore (PR13, phần restore);
  - `env.base` (PR14);
  - `verifyOutput` (PR8).

  Thêm luật mới PR15: chương trình `tool: "none"` không được có chuỗi `./labs/lab` hay `labs/lab` trong dữ liệu buổi và đề mock.

### Dữ liệu

- **Quét các stage của `cka` và `ckad`:**
  - bỏ nhiệm vụ chỉ để chạy lệnh lab (`begin`, `verify … phải đạt N/N`, `mock … start/score`);
  - câu nào nhắc lệnh lab thì viết lại cho không còn lệnh lab;
  - bỏ `stateIn`/`stateOut` khỏi dữ liệu, `outcome.verifyOutput`;
  - nhiệm vụ cuối thành "Tự kiểm" theo `outcome.md`;
  - `multipass shell cka-cp` thành "trên control plane";
  - giữ nguyên Tư duy, gợi ý, lời giải, mẹo, câu ôn, `exam`.
- **CKAD còn thiếu, viết dạng nội dung:**
  - d15: sáu sự cố (image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn), mỗi sự cố có tình huống, triệu chứng, thứ tự chẩn đoán, cách sửa tận gốc và bẫy.
  - d16, d17 và `mocks.js` m1, m2: 16 câu mỗi đề theo bảng câu của `docs/superpowers/plans/2026-12-05-practice-ckad-wave5.md` (Quyết định → Mock), đúng tỉ lệ domain. Mỗi lời giải có thời gian mục tiêu, lệnh và tiêu chí chấm theo điểm.
- **Phần lab dở của d15:** bỏ khỏi nhánh (`labs/ckad/sessions/d15`, `labs/ckad/breaks/`).

## Còn để builder quyết

- Cách viết lại từng câu nhắc lệnh lab.
- Lời của form tự chấm.
- Cách tách nhiệm vụ "Tự kiểm".
