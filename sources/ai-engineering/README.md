# AI Engineering — Bản dịch tiếng Việt

Bản dịch tiếng Việt cá nhân phục vụ tự học của cuốn *AI Engineering* (Chip Huyen, O'Reilly). Sách có **bản quyền thương mại**, không phải giấy phép mở như CC BY 4.0.

Thuật ngữ chuyên ngành được giữ nguyên tiếng Anh; hình minh hoạ giữ nguyên bản gốc (thư mục [`images/`](images/), mỗi chương một thư mục con). PDF gốc từng chương nằm trong `originals/ai-engineering/` (không vào bản deploy).

## Chỗ sách in sai hoặc đã lỗi thời

Bản dịch giữ nguyên nội dung gốc; lộ trình đọc trong app nhắc nhiều chỗ dưới đây ở phần **Bẫy**. Danh sách soạn tháng 12/2026 trong lúc dịch, phần lớn chưa chạy thử lại; hãy kiểm tài liệu chính thức trước khi dựa vào.

- **Ch.1 và 5** mốc về model (GPT-4, Claude 3.5, Gemini 1.5, context 2M, PaLM 2) phản ánh thời điểm 2024; phần cụt của CODE 9 và 10 ở ch5 kết thúc bằng dấu … vì mép PDF cắt mất chữ.
- **Ch.2** công thức chi phí huấn luyện ghi 256 days, đúng là 236; p(I | love) đúng là p(love | I); cả GPT-2 và GPT-3 đều dùng GELU; Bảng 2-4 ghi Llama 3-7B, đúng là Llama 3-8B.
- **Ch.3** "greatest common denominator" đúng là divisor (bản dịch ghi ước chung lớn nhất); LMSYS Chatbot Arena nay là LMArena; Bảng 3-4 được dựng lại vì trích vỡ.
- **Ch.4** Bảng 4-5 không đối xứng (HellaSwag–TruthfulQA ghi 0.4809 và 0.4228); Bảng 4-6 in đậm nhầm ở nhóm 2 (Model A 73% cao hơn); chú thích 28: căn bậc hai của 10 khoảng 3,16; các bảng xếp hạng benchmark là của 2023–2024.
- **Ch.5** class Prompt dùng datetime nhưng thiếu import; Humanloop đã ngừng hoạt động (2025).
- **Ch.6** ví dụ IDF = 10/5 = 2 nhưng công thức ngay sau dùng log(N/C(t)); RRF ví dụ 1+0.5 bỏ qua hằng số k; tên hàm trong plan không khớp (get_today_date/get_time, fetch_top_products/retrieve_top_products); "Vogager" = Voyager; ChatGPT dùng DALL-E đã lỗi thời.
- **Ch.7** chú thích 4 ghi GPT-4-0314 ra ngày 14/3/2024, đúng là 2023; mục Quantization viết "weight activation", đúng là weight quantization; link ColossalAI trỏ nhầm sang repo DeepSpeed (đúng: github.com/hpcaitech/ColossalAI); chú thích Bảng 7-4 in hỏng, bản dịch ghi "tới 3,9B parameter (Ma et al., 2024)"; Bảng 7-6 ghi "ma trận query & key" nhưng con số 18,87M là của cả bốn ma trận; "70B parameter" của Claude 3.5 Sonnet không phải số Anthropic công bố.
- **Ch.8** 16 nghìn tỷ token chia 2.000 token mỗi ví dụ là 8 tỷ ví dụ, không phải 15 tỷ; bước thu thập dữ liệu nêu 100 rồi lại 10 template, hai số mâu thuẫn; text-davinci-003 đã ngừng.
- **Ch.9** câu "batching reduces throughput" đúng là tăng; "batching improves throughput but reduce latency" đúng là làm latency tăng; SLO là service-level objective; số phép tính attention tăng theo bậc hai chứ không theo hàm mũ; "RAM" ở phần phân cấp bộ nhớ đúng là SRAM; giá prompt caching là số năm 2024.
- **Ch.10** code model gateway không chạy nguyên trạng (thiếu import os và phần Flask; openai.Completion đã bị bỏ từ openai 1.0; response Gemini không có ["choices"]); google.generativeai nay thay bằng google-genai; Midjourney "unscaled" đúng là upscaled.

## Ghi chú về khối code

- Sách không có repo code đi kèm; các prompt và dòng code bị cắt ở mép PDF được khôi phục theo ngữ cảnh, chỗ không chắc để dấu …. Công thức toán (vẽ bằng nét trong PDF) được gõ lại bằng chữ và ký hiệu Unicode theo ảnh trang.
- Số ❶ ❷ ❸ trong code là chú thích của sách. Bỏ chúng khi chép.

## Mục lục

- [Chương 1. Giới thiệu về xây dựng ứng dụng AI với Foundation Models](01-introduction-to-building-ai-applications-with-foundation-models.md)
- [Chương 2. Tìm hiểu Foundation Models](02-understanding-foundation-models.md)
- [Chương 3. Phương pháp Evaluation](03-evaluation-methodology.md)
- [Chương 4. Đánh giá AI Systems](04-evaluate-ai-systems.md)
- [Chương 5. Prompt Engineering](05-prompt-engineering.md)
- [Chương 6. RAG và Agents](06-rag-and-agents.md)
- [Chương 7. Finetuning](07-finetuning.md)
- [Chương 8. Dataset Engineering](08-dataset-engineering.md)
- [Chương 9. Inference Optimization](09-inference-optimization.md)
- [Chương 10. Kiến trúc AI Engineering và User Feedback](10-ai-engineering-architecture-and-user-feedback.md)
