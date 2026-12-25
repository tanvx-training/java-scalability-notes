// Đáp án mẫu cho câu tự kiểm — roadmap "AI Engineering".
// Khoá = khoá nút roadmap (goalId/nodeId). a: trả lời mẫu; k: ý phải có khi tự chấm.
export default {
  "ai/start": {
    a: "Một use case đáng xây khi nó giải một rủi ro hoặc cơ hội rõ ràng cho công việc kinh doanh và có cách đo thành công. Hãy đặt business metric, rồi ngưỡng hữu ích về chất lượng, latency và chi phí. Xác định AI là thiết yếu hay bổ trợ, phản ứng hay chủ động, và con người đứng ở đâu: duyệt mọi câu, chỉ xử lý ca khó, hay không tham gia. Nên tăng tự động hoá dần theo số đo. Nhớ rằng demo làm nhanh, còn đưa lên mức sản phẩm tốn hơn nhiều lần.",
    k: ["Lý do kinh doanh và metric đo được", "Ngưỡng hữu ích trước khi ra mắt", "Vai trò của con người, tăng tự động hoá dần"],
  },
  "ai/fm": {
    a: "Model chỉ tốt ở điều dữ liệu của nó bao phủ: ngôn ngữ và lĩnh vực bị đại diện thiếu sẽ kém hơn và có thể tốn token hơn. Kiến trúc transformer và kích thước quyết định năng lực, context length, chi phí chạy. Pre-training cho một máy viết tiếp văn bản; supervised finetuning dạy nó trả lời, preference finetuning kéo nó về phía sở thích con người. Vì thế hành vi như từ chối, dài dòng hay làm theo chỉ dẫn phần lớn đến từ post-training, và mỗi model mỗi khác.",
    k: ["Dữ liệu quyết định điểm mạnh yếu", "Kiến trúc và kích thước quyết định chi phí, context", "SFT và preference finetuning định hình hành vi"],
  },
  "ai/sample": {
    a: "Cần đầu ra ổn định như phân loại, trích xuất thì hạ temperature; cần đa dạng như brainstorm thì tăng. Top-p giới hạn tập token theo xác suất tích luỹ. Điều kiện dừng giữ latency và chi phí, nhưng dừng sớm làm hỏng JSON. Để đúng định dạng, đi từ rẻ đến đắt: chỉ dẫn rõ trong prompt, post-processing hoặc retry, constrained sampling, rồi finetuning. JSON hợp lệ không có nghĩa nội dung đúng, nên vẫn phải validate.",
    k: ["Temperature theo nhu cầu ổn định hay đa dạng", "Điều kiện dừng có thể cắt đầu ra", "Các tầng bảo đảm định dạng và phải validate"],
  },
  "ai/metric": {
    a: "Exact evaluation cho phán định rõ: chạy test cho code, exact match cho đáp án ngắn. Độ tương đồng so đầu ra với reference, theo bề mặt chữ hoặc theo embedding, và chỉ tốt bằng bộ reference cùng embedding. AI judge linh hoạt, không cần reference, nhưng mang tính xác suất và có bias, điểm phụ thuộc model và prompt của judge. Nên dùng exact ở chỗ làm được, judge cho phần chủ quan, và đối chiếu định kỳ với người chấm.",
    k: ["Exact khi kiểm chứng được", "Giới hạn của similarity", "Judge có bias, phải ghim phiên bản và đối chiếu người"],
  },
  "ai/pipeline": {
    a: "Đánh giá từng thành phần lẫn đầu ra cuối. Viết guideline nói rõ nên và không nên làm gì, chọn vài tiêu chí, mỗi tiêu chí một thang điểm kèm ví dụ và để người khác chấm thử cho khớp. Gắn điểm với business metric và ngưỡng hữu dụng. Chọn phương pháp theo tiêu chí, soạn dữ liệu đã annotate giống production, chia theo lát. Kiểm xem bộ đủ lớn chưa bằng bootstrap, log cấu hình mỗi lần chạy, rồi lặp khi hành vi người dùng đổi.",
    k: ["Guideline và rubric có ví dụ", "Dữ liệu đại diện, chia lát, cỡ đủ", "Gắn với business metric và lặp lại"],
  },
  "ai/choose": {
    a: "Loại trước theo hard attribute như license, quyền riêng tư, quyền kiểm soát. Giữa API và tự host, cân bảy trục: privacy, lineage, hiệu năng, chức năng, chi phí, quyền kiểm soát, chạy trên thiết bị. Leaderboard công khai chỉ giúp thu hẹp ứng viên: chúng chọn một ít benchmark, có thể không có năng lực bạn cần, và benchmark dễ bị contaminate. Quyết định cuối dựa trên eval của chính bạn cùng chi phí và latency đo được.",
    k: ["Hard attribute lọc trước", "Các trục giữa API và tự host", "Tự đo, không tin mỗi leaderboard"],
  },
  "ai/write": {
    a: "Nói rõ task, tiêu chí, định dạng đầu ra; cho vai phù hợp và ví dụ cho ca dễ nhầm; đưa đủ context; đánh dấu ranh giới đầu vào. Task nhiều bước thì chia thành các prompt nhỏ để theo dõi và sửa riêng, đổi lại thêm lời gọi và latency. Tách prompt khỏi code, gắn metadata, version trong catalog. Mỗi thay đổi chạy lại bộ eval và đánh giá cả hệ, vì tốt ở một bước có thể hại toàn cục.",
    k: ["Chỉ dẫn rõ, ví dụ, context", "Chia task và cái giá của nó", "Version prompt và đo mỗi lần đổi"],
  },
  "ai/defend": {
    a: "Hở ở mọi chỗ văn bản không tin được vào context: tin nhắn người dùng, trang web, email, bản ghi được truy xuất. Rủi ro là lộ prompt và dữ liệu, hoặc công cụ bị dùng sai. Câu cấm trong prompt chỉ giảm một phần. Ở cấp hệ thống: cô lập việc chạy code, quyền tối thiểu, người duyệt hành động có tác động, giới hạn chủ đề, guardrail đầu vào và đầu ra, phát hiện mẫu dùng bất thường. Đo cả tỉ lệ bị phá lẫn tỉ lệ từ chối nhầm.",
    k: ["Đầu vào trực tiếp và gián tiếp", "Cô lập, quyền tối thiểu, người duyệt", "Violation rate và false refusal rate"],
  },
  "ai/rag": {
    a: "Term-based như BM25 rẻ, nhanh, giỏi từ khoá chính xác, nên thử trước. Embedding bắt được nghĩa nhưng tốn hơn và có thể làm mờ mã hay tên riêng. Hybrid kết hợp hai bên, thêm reranking. Chunk theo cấu trúc tài liệu, có overlap và context của tài liệu gốc; kích thước phải thử. Đo context precision, recall trên tập câu hỏi có nhãn, thứ hạng bằng NDCG hay MRR, và cuối cùng là chất lượng câu trả lời.",
    k: ["BM25 làm baseline, hybrid khi cần", "Chunking phải thử nghiệm", "Đo retrieval và đầu ra cuối"],
  },
  "ai/agent": {
    a: "Dùng agent khi số bước và thứ tự không biết trước mà phụ thuộc kết quả trung gian; còn lại pipeline cố định dễ đoán hơn. Agent hỏng do planning: công cụ không tồn tại, tham số sai, không đạt mục tiêu, tưởng đã xong; do công cụ trả sai; và do kém hiệu quả. Lỗi cộng dồn qua bước. Tách plan khỏi thực thi, validate, reflection, bắt duyệt write action, log mọi lời gọi và đo tần suất từng loại lỗi.",
    k: ["Khi nào thật sự cần agent", "Ba nhóm lỗi: planning, công cụ, hiệu quả", "Validate plan và kiểm soát write action"],
  },
  "ai/memory": {
    a: "Thứ cần ở mọi task thuộc kiến thức của model, thông tin tức thời ở context, thứ hiếm khi cần ở bộ nhớ ngoài và truy xuất khi liên quan. Khi context đầy, FIFO là cách đơn giản nhất nhưng có thể vứt điều quan trọng ở đầu; tóm tắt và theo dõi thực thể giữ được nhiều hơn. Với mâu thuẫn, quyết định chèn, hợp nhất hay thay mục cũ, tuỳ use case.",
    k: ["Internal, short-term, long-term", "Chiến lược khi context đầy", "Xử lý thông tin mâu thuẫn"],
  },
  "ai/when": {
    a: "Đầu ra sai sự thật hay cũ vì model thiếu dữ liệu là lỗi thông tin, giải bằng RAG. Đầu ra đúng nhưng sai định dạng, phong cách, không hợp task là lỗi hành vi, finetuning giúp. Thử prompt có hệ thống trước. Finetuning cần dữ liệu có nhãn, người hiểu training, hạ tầng serving, bảo trì khi model nền mới ra, và có thể làm model kém ở task khác.",
    k: ["RAG cho sự thật, finetune cho hình thức", "Prompt và eval trước", "Chi phí dữ liệu, serving, bảo trì"],
  },
  "ai/lora": {
    a: "Inference cần bộ nhớ cho weight cộng activation; training cần thêm gradient và optimizer state cho mỗi trainable parameter, với Adam là ba giá trị. Số byte mỗi giá trị đổi theo precision. PEFT giảm số trainable parameter; LoRA train hai ma trận hạng thấp rồi có thể merge vào weight gốc. QLoRA lưu weight 4 bit để tiết kiệm hơn, đổi lại train chậm hơn. Hiệu năng thường không bằng full finetuning khi có rất nhiều dữ liệu.",
    k: ["Công thức bộ nhớ gồm gradient, state", "LoRA phân rã hạng thấp", "Đánh đổi của quantization và PEFT"],
  },
  "ai/data": {
    a: "Chất lượng là liên quan, khớp yêu cầu, nhất quán, đúng định dạng, không trùng, tuân thủ. Độ phủ là đủ loại yêu cầu người dùng thật. Số lượng tuỳ kỹ thuật, thử tập nhỏ rồi vẽ đường hiệu năng theo dữ liệu. Nhìn dữ liệu bằng mắt, thống kê phân phối, deduplicate, lọc PII. Dữ liệu tổng hợp kiểm bằng test chạy được, AI judge, heuristic, và chứng minh bằng hiệu năng thật của model; trộn với dữ liệu người.",
    k: ["Chất lượng, độ phủ, số lượng", "Kiểm tra thủ công, khử trùng lặp, lọc", "Kiểm chứng dữ liệu tổng hợp"],
  },
  "ai/infer": {
    a: "TTFT là chờ tới token đầu, TPOT là tốc độ mỗi token sau đó, throughput là token mỗi giây toàn hệ, gắn với chi phí. Xem theo percentile và đặt SLO, đo goodput. Trước khi mua phần cứng: bỏ input thừa, prompt caching cho tiền tố lặp, streaming để giảm chờ cảm nhận, batch API cho việc không gấp, và nếu tự host thì quantization cùng continuous batching.",
    k: ["Ba metric và percentile", "Đánh đổi latency với throughput", "Caching, batching, quantization trước"],
  },
  "ai/serveadv": {
    a: "Batching, nhất là continuous batching, tăng throughput mà request ngắn không phải chờ request dài. Speculative decoding phá một phần nút thắt sinh tuần tự bằng draft model. KV cache tránh tính lại attention nhưng ngốn bộ nhớ, giảm bằng quản lý theo block, quantize cache hay thiết kế attention chia sẻ key value. Tensor parallelism cho model không vừa một chip, replica cho nhiều request, tách prefill và decode để khỏi tranh tài nguyên.",
    k: ["Batching cho throughput", "Speculative decoding và KV cache", "Replica, tensor parallelism, tách prefill decode"],
  },
  "ai/arch": {
    a: "Bắt đầu bằng gọi model trực tiếp, rồi thêm khi có nhu cầu: xây context, guardrail vào ra, router và gateway, cache, cuối cùng agent và write action. Guardrail thêm latency và có thể từ chối nhầm; router sai thì gửi nhầm chỗ; semantic cache có thể trả đáp án sai hoặc lộ dữ liệu người khác; write action gây tác động thật. Mỗi thành phần phải có metric và log riêng.",
    k: ["Thứ tự thêm theo nhu cầu", "Rủi ro của guardrail, cache, write action", "Đo từng thành phần"],
  },
  "ai/observe": {
    a: "Metric cho biết có gì đó sai: lỗi định dạng, factual consistency, kích hoạt guardrail, TTFT, TPOT, token, chi phí, bóc theo người dùng, phiên bản prompt, thời gian. Log ghi mọi sự kiện kèm cấu hình model, sampling, prompt cuối, đầu ra trung gian, lời gọi công cụ. Trace nối chúng theo request để chỉ ra bước hỏng. Theo dõi drift và đưa lỗi trở lại pipeline đánh giá; che dữ liệu nhạy cảm trong log.",
    k: ["Metric, log, trace làm việc khác nhau", "Gắn ID và phiên bản", "Drift và vòng về evaluation"],
  },
  "ai/feedback": {
    a: "Thu cả tường minh như thumbs, lẫn ngầm như dừng giữa chừng, diễn đạt lại, sửa đầu ra, sinh lại, xoá hội thoại. Đặt đúng lúc và đừng cản công việc, lưu kèm context, tôn trọng quyền riêng tư và xin phép. Tín hiệu ngầm nhiễu, tường minh thưa và thiên lệch. Vì chỉ có feedback cho thứ đã hiển thị, train vội dễ tạo degenerate feedback loop hay model chiều người dùng, nên phải soi bias và kiểm bằng eval.",
    k: ["Tín hiệu tường minh và ngầm", "Lưu context, tôn trọng quyền riêng tư", "Bias và degenerate feedback loop"],
  },
};
