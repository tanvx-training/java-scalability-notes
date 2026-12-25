// Lộ trình đọc AI Engineering (Chip Huyen, O'Reilly) — tuần 7–12, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const aiengWeeksPart2 = [
  {
    id: "ai-w7",
    week: "Tuần 7",
    title: "Agents: công cụ, planning, lỗi và memory",
    goal: "Thiết kế được một agent nhỏ với danh sách công cụ, chốt kiểm soát cho write action, metric đánh giá lỗi và chiến lược memory.",
    practice: "Chọn một việc bạn làm lặp lại (ví dụ tra cứu đơn hàng rồi trả lời khách) và viết trên giấy: kho công cụ với tham số, đánh dấu công cụ nào là write action cần người duyệt, rồi viết plan cho 3 task. Cố ý tạo một plan có công cụ không tồn tại và một plan sai giá trị tham số, sau đó viết heuristic validate bắt được mỗi lỗi và ghi rõ lỗi nào heuristic không bắt nổi.",
    resources: [
      { label: "Chương 6 — RAG và Agents", href: "#/docs/aie-06" },
      { label: "ReAct (Yao et al., 2022)", href: "https://arxiv.org/abs/2210.03629" },
      { label: "Reflexion (Shinn et al., 2023)", href: "https://arxiv.org/abs/2303.11366" },
    ],
    items: [
      {
        id: "ai-w7-1",
        text: "Agent là gì, ba nhóm công cụ và rủi ro của write action",
        lesson: `**Mục tiêu.** Mô tả được agent qua môi trường và tập hành động, phân loại được công cụ và giải thích vì sao agent cần model mạnh hơn.

**Đọc.** [Agents](#/docs/aie-06) và [Tổng quan về agent](#/docs/aie-06): định nghĩa, SWE-agent ở Hình 6-8, chuỗi tám bước của agent Kitty Vogue, và hai lý do về lỗi cộng dồn (95% mỗi bước còn 60% sau 10 bước, 0,6% sau 100 bước). Rồi [Công cụ](#/docs/aie-06) với ba nhóm: [Bổ sung kiến thức](#/docs/aie-06), [Mở rộng khả năng](#/docs/aie-06) (máy tính, code interpreter, số liệu Chameleon), [Write action](#/docs/aie-06).

**Bẫy.** Coi RAG và agent là hai thứ tách biệt. Sách xem hệ thống RAG cũng là agent, retriever và SQL executor là công cụ của nó. Bẫy thứ hai: cho quyền ghi như cho quyền đọc; sách so sánh với việc không trao cho thực tập sinh quyền xóa database production. Ví dụ ChatGPT dùng DALL-E để sinh ảnh đã lỗi thời, hãy chỉ giữ ý "công cụ biến model thành multimodal".

**Tự kiểm tra.** Read-only action khác write action thế nào? Vì sao độ chính xác từng bước cao vẫn chưa đủ cho agent?`,
      },
      {
        id: "ai-w7-2",
        text: "Planning: tách kế hoạch khỏi thực thi, function calling và control flow",
        lesson: `**Mục tiêu.** Dựng được vòng sinh plan, validate, thực thi và nói được khi nào chọn plan cấp cao, song song, if hay for.

**Đọc.** [Lập kế hoạch](#/docs/aie-06), [Tổng quan về lập kế hoạch](#/docs/aie-06): validate bằng heuristic hoặc AI judge (Hình 6-9), intent classifier, con người phê duyệt thao tác rủi ro, bốn quá trình giải task. [Foundation model làm planner](#/docs/aie-06): lướt tranh luận LeCun, Kambhampati, nhớ ý planning là bài toán tìm kiếm. [Sinh plan](#/docs/aie-06): prompt mẫu với năm action, cách function calling hoạt động (required, none, auto, Hình 6-10), độ chi tiết của plan, bốn loại control flow ở Hình 6-11.

**Bẫy.** Tin rằng function calling chạy đúng là tham số đúng. Một số API chỉ bảo đảm tên hàm hợp lệ, không bảo đảm giá trị; hãy luôn kiểm tra tham số. Đọc code cẩn thận: tên hàm trong sách không khớp nhau (get_today_date rồi get_time, fetch_top_products rồi retrieve_top_products). Cũng đừng kết luận chắc LLM không biết lập kế hoạch: sách để ngỏ câu này.

**Tự kiểm tra.** Vì sao nên tách planning khỏi execution? Sinh plan bằng ngôn ngữ tự nhiên đổi lại được gì và tốn gì?`,
      },
      {
        id: "ai-w7-3",
        text: "Reflection, chọn công cụ và đánh giá failure mode",
        lesson: `**Mục tiêu.** Cài được vòng ReAct hoặc Reflexion trên giấy, lọc được kho công cụ và liệt kê metric cho ba nhóm lỗi agent.

**Đọc.** [Reflection và sửa lỗi](#/docs/aie-06): bốn thời điểm reflect, định dạng Thought/Act/Observation, Reflexion tách evaluator và self-reflection (Hình 6-12, 6-13). [Lựa chọn công cụ](#/docs/aie-06): ablation study, phân bố lần gọi, tool transition. [Failure mode của agent và cách đánh giá](#/docs/aie-06), rồi [Lỗi planning](#/docs/aie-06) (sáu metric trên tuple task và tool inventory), [Lỗi công cụ](#/docs/aie-06), [Hiệu quả](#/docs/aie-06).

**Bẫy.** Cho rằng càng nhiều công cụ càng tốt. Sách nói công cụ nhiều thì khó dùng hiệu quả và mô tả có thể không vừa context; bỏ công cụ nào mà hiệu năng không giảm thì nên bỏ. Bẫy thứ hai: tin agent khi nó báo xong, ví dụ xếp 40 trong 50 người vẫn khăng khăng đã hoàn thành. Lưu ý chữ "Vogager" trong sách là Voyager.

**Tự kiểm tra.** Kể ba dạng lỗi dùng công cụ khi planning, mỗi dạng một ví dụ. Lợi và hại của reflection là gì?`,
      },
      {
        id: "ai-w7-4",
        text: "Memory: ba cơ chế và quản lý phần tràn",
        lesson: `**Mục tiêu.** Xếp được mỗi loại thông tin vào đúng cơ chế memory và chọn được chiến lược thêm, xóa cho short-term memory.

**Đọc.** [Memory](#/docs/aie-06) trọn mục: internal knowledge, short-term, long-term và Hình 6-16; bốn lợi ích (tràn trong phiên, giữa các phiên, nhất quán, giữ cấu trúc dữ liệu); hai chức năng management và retrieval; ví dụ dành 30% context cho phần truy xuất; FIFO, tóm tắt, Bae et al., và cách reflection của Liu et al. để chèn, hợp nhất hay thay thế. Cuối cùng lướt [Tổng kết](#/docs/aie-06) để thấy RAG và agent đều là cách làm dựa trên prompt, dẫn sang finetuning.

**Bẫy.** Mặc định bỏ tin nhắn cũ nhất là an toàn. Sách cảnh báo giả định của FIFO có thể sai tai hại: những tin nhắn đầu thường nêu mục đích cuộc hội thoại và mang nhiều thông tin nhất. Bẫy thứ hai: nhét mọi thứ vào context; thông tin cần cho mọi task nên đưa vào internal knowledge, thứ hiếm dùng nên nằm ở long-term memory.

**Tự kiểm tra.** Ba cơ chế memory của một AI model là gì, khác nhau thế nào? Nếu dành 30% context cho thông tin truy xuất thì short-term memory được gì?`,
      },
    ],
  },
  {
    id: "ai-w8",
    week: "Tuần 8",
    title: "Khi nào finetune, nút thắt bộ nhớ và quantization",
    goal: "Quyết định được một lỗi của model cần prompting, RAG hay finetuning, và ước lượng được bộ nhớ inference, training của một model.",
    practice: "Chọn một model mã nguồn mở bạn muốn chạy. Tính bộ nhớ inference ở FP32, 16 bit và 8 bit theo N × M × 1.2, rồi bộ nhớ weight cộng gradient và optimizer state khi full finetuning bằng Adam ở 16 bit. Ghi một bảng và kết luận cấu hình nào vừa GPU bạn có; nói rõ con số chưa tính những gì.",
    resources: [
      { label: "Chương 7 — Finetuning", href: "#/docs/aie-07" },
      { label: "LLM.int8() (Dettmers et al., 2022)", href: "https://arxiv.org/abs/2208.07339" },
      { label: "BitNet b1.58 (Ma et al.)", href: "https://arxiv.org/abs/2402.17764" },
    ],
    items: [
      {
        id: "ai-w8-1",
        text: "Finetuning là gì, lý do nên và không nên làm",
        lesson: `**Mục tiêu.** Phân biệt được các loại finetuning và cân được lợi, hại trước khi quyết định làm.

**Đọc.** [Tổng quan về Finetuning](#/docs/aie-07): transfer learning, sample efficiency, self-supervised, infilling, supervised, preference, long-context (Code Llama từ 4.096 lên 16.384 token, Hình 7-1). Sau đó [Khi nào nên Finetune](#/docs/aie-07), [Lý do nên Finetune](#/docs/aie-07) (định dạng đầu ra, bias, distillation, Grammarly) và [Lý do không nên Finetune](#/docs/aie-07): giảm hiệu năng ở task khác, chi phí dữ liệu, kiến thức ML, serving, bảo trì, BloombergGPT ở Bảng 7-1, prompt caching làm yếu lợi ích tiết kiệm token.

**Bẫy.** Đòi finetune khi mới thử prompt sơ sài; sách kể chỉnh lại quy trình thử nghiệm prompt thường đã đủ. Cẩn trọng với vài chi tiết: chú thích 4 ghi GPT-4-0314 ra ngày 14/3/2024, đúng là 2023; số "70B parameter" cạnh Claude 3.5 Sonnet không phải con số Anthropic công bố, đừng trích lại.

**Tự kiểm tra.** Ví dụ ba loại truy vấn (gợi ý sản phẩm, đổi đơn hàng, phản hồi chung) cho thấy rủi ro gì, và có những cách nào xử lý?`,
      },
      {
        id: "ai-w8-2",
        text: "Finetuning hay RAG: lỗi thông tin hay lỗi hành vi",
        lesson: `**Mục tiêu.** Phân loại được lỗi của model và vạch được thứ tự thử nghiệm từ prompting đến finetuning.

**Đọc.** [Finetuning và RAG](#/docs/aie-07) trọn mục. Dừng ở Bảng 7-2: với Mistral-7B, base model 0.481, base + RAG 0.875, finetune kèm RAG chỉ 0.810–0.830. Ghi nhớ câu "finetuning là cho hình thức, còn RAG là cho sự thật", số liệu 43% và 57% trên MMLU, và workflow năm bước cùng Hình 7-3. Ví dụ về semantic parsing cho biết khi nào định dạng là lý do finetune.

**Bẫy.** Nghĩ đặt RAG lên model đã finetune luôn tốt hơn. Trong thí nghiệm của Ovadia et al., việc đó tăng hiệu năng trong 43% trường hợp, nhưng 57% còn lại không hơn chỉ dùng RAG. Cũng đừng coi finetuning tự động giảm hallucination: dữ liệu kém chất lượng có thể làm nó tệ hơn. Khi mới làm RAG, bắt đầu bằng term-based như BM25, không nhảy vào vector database.

**Tự kiểm tra.** Model trả lời sai số album mới nhất và model sinh HTML không compile được thì mỗi lỗi nên xử lý bằng gì? Nếu có cả hai loại lỗi thì làm gì trước?`,
      },
      {
        id: "ai-w8-3",
        text: "Nút thắt bộ nhớ: trainable parameter và phép tính nhẩm",
        lesson: `**Mục tiêu.** Tính được bộ nhớ cho inference và training, và giải thích được vì sao training tốn hơn nhiều.

**Đọc.** [Nút thắt bộ nhớ](#/docs/aie-07) và khung "Các điểm cốt lõi". [Backpropagation và Trainable Parameters](#/docs/aie-07): forward, backward, gradient, optimizer, frozen parameter (Hình 7-4). [Phép tính bộ nhớ](#/docs/aie-07), [Bộ nhớ cần cho inference](#/docs/aie-07) (13B × 2 byte × 1,2 = 31,2 GB) và [Bộ nhớ cần cho training](#/docs/aie-07): Adam 2 state, momentum 1, SGD 0; 13B trainable tốn 78 GB, 1B chỉ 6 GB cho gradient và state. Xem Hình 7-5 về activation và gradient checkpointing.

**Bẫy.** Coi công thức N × M × 1.2 là chính xác. Hệ số 20% cho activation và key-value vector chỉ là giả định; context dài hay batch lớn thì cao hơn. Khi training, activation còn có thể lấn át cả weight, mà phép tính 78 GB chưa tính đến. Gradient checkpointing giảm bộ nhớ nhưng làm training lâu hơn.

**Tự kiểm tra.** Model 13B, 2 byte mỗi giá trị, cập nhật toàn bộ bằng Adam cần bao nhiêu bộ nhớ cho gradient và optimizer state, và vì sao nhân 3?`,
      },
      {
        id: "ai-w8-4",
        text: "Biểu diễn số và quantization khi inference, training",
        lesson: `**Mục tiêu.** Chọn được định dạng số cho một workload và phân biệt PTQ, QAT, training ở low precision.

**Đọc.** [Biểu diễn số](#/docs/aie-07): FP32, FP16, BF16, TF32, INT8, INT4, range và precision (Hình 7-6, Bảng 7-3: 1234.56789 thành 1235.0 ở FP16, 1232.0 ở BF16). Rồi [Quantization](#/docs/aie-07), [Inference quantization](#/docs/aie-07) (PTQ, mixed precision, BitNet b1.58 ở Bảng 7-4) và [Training quantization](#/docs/aie-07) (QAT, mixed precision, AMP).

**Bẫy.** Cho rằng cùng số bit là thay thế được nhau: nạp weight BF16 của Llama 2 vào FP16 làm chất lượng kém hẳn. Sách viết "weight activation thường có tác động ổn định hơn", đúng ra là weight quantization. Đừng nghĩ QAT giảm thời gian training: nó vẫn tính ở precision cao, còn có thể chậm hơn. Con số Bảng 7-4 chỉ kiểm chứng ở quy mô tới 3,9B parameter.

**Tự kiểm tra.** BF16 đổi gì so với FP16? QAT khác training trực tiếp ở precision thấp ở mục tiêu nào?`,
      },
    ],
  },
  {
    id: "ai-w9",
    week: "Tuần 9",
    title: "PEFT, LoRA, model merging và chiến thuật finetuning",
    goal: "Cấu hình được một thí nghiệm LoRA (ma trận, rank, α, serving, hyperparameter) và nói được khi nào nên merge model thay vì finetune thêm.",
    practice: "Lập kế hoạch finetune LoRA cho một task của bạn: base model, dữ liệu, ma trận áp dụng, r, α, learning rate, batch size, số epoch và metric. Tính số parameter của A và B cho một ma trận 4096 × 4096 ở r = 4, 8, 64, và tổng parameter khi phục vụ 100 khách hàng theo hai cách merge sẵn và tách adapter.",
    resources: [
      { label: "Chương 7 — Finetuning", href: "#/docs/aie-07" },
      { label: "LoRA (Hu et al., 2021)", href: "https://arxiv.org/abs/2106.09685" },
      { label: "Hugging Face PEFT", href: "https://github.com/huggingface/peft" },
    ],
    items: [
      {
        id: "ai-w9-1",
        text: "Từ full finetuning đến PEFT: adapter và soft prompt",
        lesson: `**Mục tiêu.** Giải thích được vì sao partial finetuning chưa đủ và phân biệt hai họ PEFT.

**Đọc.** [Các kỹ thuật Finetuning](#/docs/aie-07) để thấy bố cục, rồi [Parameter-Efficient Finetuning](#/docs/aie-07): model 7B ở 16 bit cần 14 GB weight, full finetuning với Adam thêm 42 GB, tổng 56 GB; partial finetuning cần cập nhật khoảng 25% parameter của BERT (Hình 7-7); adapter của Houlsby (Hình 7-8) kém 0,4% mà chỉ dùng 3% trainable parameter. Tiếp đó [Các kỹ thuật PEFT](#/docs/aie-07): additive method, BitFit, IA3, LongLoRA, soft prompt khác hard prompt (Hình 7-9), prefix-tuning và prompt tuning, phân tích issue ở Hình 7-10.

**Bẫy.** Coi "đóng băng bớt layer" là PEFT. Sách gọi partial finetuning là parameter-inefficient: nó cần nhiều trainable parameter mới gần được full finetuning. Bẫy thứ hai: tưởng adapter miễn phí. Adapter kiểu Houlsby thêm layer vào forward pass nên tăng inference latency. Con số phổ biến trong Hình 7-10 chỉ là chỉ số đại diện từ GitHub, chụp tại tháng 10/2024.

**Tự kiểm tra.** PEFT được coi là parameter-efficient khi nào? Soft prompt khác hard prompt ở hai điểm nào?`,
      },
      {
        id: "ai-w9-2",
        text: "LoRA: cơ chế, cấu hình, serving và QLoRA",
        lesson: `**Mục tiêu.** Viết được công thức LoRA, chọn được rank và cách serving adapter.

**Đọc.** [LoRA](#/docs/aie-07): W' = W + (α/r)·AB (Hình 7-11), ví dụ 9 × 9 còn 18 parameter; GPT-3 đạt ngang full finetuning với khoảng 4,7M parameter; giải thích intrinsic dimension; bốn ma trận W_q, W_k, W_v, W_o và Bảng 7-5 (rank 2 cho cả bốn là tốt nhất); r từ 4 đến 64 thường đủ; hai cách serving và ví dụ 100 khách hàng (1,68B so với 23,3M parameter, Hình 7-12); QLoRA lưu 4 bit NF4, tính ở BF16 (Bảng 7-7).

**Bẫy.** Tăng r tưởng là tốt hơn: các tác giả thấy không tăng hiệu năng, dù có trường hợp r = 256 lại tốt nhất. Giảm số LoRA parameter cũng chẳng tiết kiệm mấy vì adapter rất nhỏ so với weight. Bảng 7-6 ghi "ma trận query & key", nhưng 18,87M là con số của cả bốn ma trận theo phép tính ở Lưu ý trước đó.

**Tự kiểm tra.** Khi nào merge adapter vào W, khi nào giữ tách? Nhược điểm chính của LoRA và QLoRA là gì?`,
      },
      {
        id: "ai-w9-3",
        text: "Model merging: summing, layer stacking, concatenation",
        lesson: `**Mục tiêu.** Chọn được cách merge phù hợp và phân biệt merging với ensembling.

**Đọc.** [Model Merging và Multi-Task Finetuning](#/docs/aie-07): simultaneous, sequential (catastrophic forgetting) và merging; on-device, federated learning; Hình 7-13, 7-14. [Summing](#/docs/aie-07): linear combination, task vector và task arithmetic, SLERP (Hình 7-16), pruning TIES và DARE (Hình 7-17, giữ 20% parameter). [Layer stacking](#/docs/aie-07): frankenmerging, MoE, depthwise scaling cho SOLAR 10.7B (32 × 2 − 16 = 48 layer). [Concatenation](#/docs/aie-07): rank r₁ + r₂.

**Bẫy.** Nhầm merging với ensembling: merging trộn parameter thành một model, ensembling chỉ kết hợp đầu ra và phải gọi inference nhiều lần. Sách xếp Mixture-of-Agents của Together AI dưới layer stacking, nhưng theo bài báo gốc, đó là cách nhiều model cùng trả lời rồi tổng hợp, không ghép layer. Đừng dùng concatenation để tiết kiệm bộ nhớ: nó không giảm.

**Tự kiểm tra.** Linear combination hiệu quả nhất khi nào, task vector là gì, và vì sao nên prune trước khi merge?`,
      },
      {
        id: "ai-w9-4",
        text: "Chiến thuật: framework, base model và hyperparameter",
        lesson: `**Mục tiêu.** Lên được lộ trình thử nghiệm finetuning và đọc được đường loss để chỉnh hyperparameter.

**Đọc.** [Các chiến thuật Finetuning](#/docs/aie-07), [Finetuning framework và base model](#/docs/aie-07): hướng progression và distillation, bắt đầu bằng LoRA rồi mới full, API so với framework (unsloth, Axolotl, PEFT), DeepSpeed cho nhiều máy. [Finetuning hyperparameter](#/docs/aie-07): learning rate 1e-7 đến 1e-3, batch size và gradient accumulation, số epoch, prompt loss weight. Kết thúc bằng [Tóm tắt](#/docs/aie-07).

**Bẫy.** Bắt đầu thẳng với model đắt nhất khi code chưa chạy thử: hướng progression kiểm code bằng model rẻ và nhanh nhất trước. Nhưng khi còn thăm dò tính khả thi thì sách khuyên dùng model mạnh nhất bạn chi trả được, hai lời khuyên phục vụ hai mục đích khác nhau. Link ColossalAI trong sách trỏ nhầm sang repo DeepSpeed; repo đúng là hpcaitech/ColossalAI. Full finetuning trên vài trăm ví dụ có thể không hơn LoRA.

**Tự kiểm tra.** Training loss giảm mà validation loss tăng nghĩa là gì? Loss dao động mạnh thì chỉnh gì?`,
      },
    ],
  },
  {
    id: "ai-w10",
    week: "Tuần 10",
    title: "Dataset engineering: tuyển chọn, tổng hợp và xử lý dữ liệu training",
    goal: "Lập được đặc tả dataset cho một task theo chất lượng, độ phủ và số lượng, rồi làm ra một tập nhỏ đã kiểm chứng, khử trùng lặp và đúng định dạng.",
    practice: "Chọn một task bạn muốn finetune, viết annotation guideline một trang và annotate tay 50 cặp (instruction, response). Dùng một AI model sinh thêm 100 cặp, lọc bằng ít nhất ba heuristic, loại trùng lặp, rồi ghi lại tỷ lệ bị loại theo từng lý do và 10 lỗi bạn thấy sau 15 phút đọc dữ liệu bằng mắt.",
    resources: [
      { label: "Chương 8 — Dataset Engineering", href: "#/docs/aie-08" },
      { label: "github.com/ekzhu/datasketch — MinHash để deduplicate", href: "https://github.com/ekzhu/datasketch" },
      { label: "arxiv.org — The Llama 3 Herd of Models (Dubey et al., 2024)", href: "https://arxiv.org/abs/2407.21783" },
    ],
    items: [
      {
        id: "ai-w10-1",
        text: "Chất lượng và độ phủ: dữ liệu phải thể hiện đúng hành vi bạn muốn model học",
        lesson: `**Mục tiêu.** Kiểm một tập ví dụ theo sáu đặc tính chất lượng và viết ra được các chiều đa dạng của ứng dụng mình.

**Đọc.** [Data Curation](#/docs/aie-08): định dạng dữ liệu cho từng kiểu finetuning, vì sao dữ liệu CoT và tool use khó kiếm, single-turn so với multi-turn, và ví dụ xóa dữ liệu để model bỏ hành vi xấu. [Chất lượng dữ liệu](#/docs/aie-08): học thuộc sáu đặc tính; nhớ hai con số 10K chỉ dẫn (Yi) và LIMA 1.000 ví dụ, 43%. [Độ phủ dữ liệu](#/docs/aie-08): Bảng 8-1 về data mix của Llama 3 và Hình 8-1.

**Bẫy.** Kết luận “ít mà tinh là đủ” từ LIMA: sách viết ngay rằng LIMA không vững bằng model cấp sản phẩm. Cũng đừng nghĩ cứ thêm đa dạng là tốt; sách dẫn “The Data Addition Dilemma”, thêm dữ liệu không đồng nhất có khi làm hiệu năng tệ đi. Sách chọn chữ “aligned” thay cho “đúng”, vì phản hồi đúng chưa chắc là thứ người dùng muốn.

**Tự kiểm tra.** Sáu đặc tính của dữ liệu chất lượng cao là gì, và Meta quyết định tỉ lệ trộn lĩnh vực cho Llama 3 bằng cách nào?`,
      },
      {
        id: "ai-w10-2",
        text: "Cần bao nhiêu dữ liệu, và lấy chúng từ đâu",
        lesson: `**Mục tiêu.** Ước lượng được số ví dụ cần cho một lần finetune và lập được kế hoạch thu thập trong ngân sách.

**Đọc.** [Số lượng dữ liệu](#/docs/aie-08): ossification, ba yếu tố (kỹ thuật finetuning, độ phức tạp task, hiệu năng base model), Hình 8-2 (100 so với 550.000 ví dụ), ba kiểu finetune hai chặng trong khung Mẹo, đường cong ở Hình 8-3 và con số 282 task. [Thu thập và annotate dữ liệu](#/docs/aie-08): data flywheel, quy trình sáu bước ra 11.000 ví dụ, và annotation guideline. Khung tài nguyên dataset công khai chỉ lướt, nhưng nhớ kiểm tra license.

**Bẫy.** Thử 50 ví dụ không thấy gì rồi bỏ hẳn finetuning. Sách nói dataset lớn hơn hiếm khi làm nên chuyện, nhưng trước khi kết luận hãy loại trừ hyperparameter sai, chất lượng dữ liệu và prompt soạn kém; đa số trường hợp thấy cải thiện sau 50–100 ví dụ. Với base model, finetuning cần ít ví dụ hơn khi model tốt hơn, ngược với pre-training.

**Tự kiểm tra.** Bạn chỉ có vài trăm ví dụ thì nên chọn kỹ thuật và base model nào, và làm sao biết gấp đôi dữ liệu có đáng tiền?`,
      },
      {
        id: "ai-w10-3",
        text: "Data augmentation, data synthesis bằng AI, giới hạn của nó và model distillation",
        lesson: `**Mục tiêu.** Chọn được cách tổng hợp phù hợp và cách kiểm chứng đầu ra của nó.

**Đọc.** [Vì sao cần Data Synthesis](#/docs/aie-08): năm lý do. Lướt [Các kỹ thuật Data Synthesis truyền thống](#/docs/aie-08). Đọc kỹ [Tổng hợp instruction data](#/docs/aie-08): reverse instruction và pipeline sáu bước của Llama 3 ra hơn 2.7 triệu ví dụ lập trình; rồi [Kiểm chứng dữ liệu](#/docs/aie-08) (functional correctness, AI verifier, heuristic). [Hạn chế của dữ liệu do AI sinh](#/docs/aie-08): bốn lý do. Cuối cùng [Model Distillation](#/docs/aie-08): DistilBERT, Alpaca, Nemotron-4.

**Bẫy.** Coi mọi training bằng dữ liệu tổng hợp là distillation: distillation hàm ý teacher là chuẩn vàng, còn student Nemotron-4 vượt teacher trên nhiều task. Model collapse cũng không có tỉ lệ trộn an toàn nào được khuyến nghị dứt khoát. Và nhiều license cấm dùng đầu ra của model để train model khác.

**Tự kiểm tra.** Model collapse xảy ra theo cơ chế nào và giảm bằng cách gì? Vì sao reverse instruction cho dữ liệu chất lượng cao hơn?`,
      },
      {
        id: "ai-w10-4",
        text: "Xử lý dữ liệu: nhìn bằng mắt, deduplicate, làm sạch và định dạng",
        lesson: `**Mục tiêu.** Dựng được pipeline xử lý dữ liệu không sửa tại chỗ, và tránh được lỗi lệch định dạng khi dùng model đã finetune.

**Đọc.** [Xử lý dữ liệu](#/docs/aie-08): khung Mẹo về thứ tự các bước, chạy thử, giữ bản gốc. [Kiểm tra dữ liệu](#/docs/aie-08): thống kê cần vẽ, bất đồng giữa annotator, 15 phút nhìn dữ liệu. [Deduplicate dữ liệu](#/docs/aie-08): Bảng 8-3, thí nghiệm lặp 0.1% dữ liệu 100 lần, ba cách khử trùng. [Làm sạch và lọc dữ liệu](#/docs/aie-08): kết quả của Databricks (accuracy +20%, input token -60%), active learning. [Định dạng dữ liệu](#/docs/aie-08): đọc kỹ ví dụ “burger -->” và Bảng 8-4.

**Bẫy.** Chép nguyên prompt few-shot sang instruction cho model đã finetune. Sách nói instruction khi finetune thường không cần mô tả task hay ví dụ, và prompt lúc dùng phải khớp đúng định dạng training: thiếu mũi tên, thừa tiền tố hay thừa dấu cách cuối đều có thể gây vấn đề.

**Tự kiểm tra.** Vì sao dữ liệu trùng lặp nguy hiểm, và có những cách nào tìm trùng lặp mà không phải so mọi cặp trên toàn dataset?`,
      },
    ],
  },
  {
    id: "ai-w11",
    week: "Tuần 11",
    title: "Inference optimization: metric, phần cứng, model và dịch vụ",
    goal: "Đo được TTFT, TPOT theo percentile và goodput của một endpoint LLM, và chọn được kỹ thuật tối ưu khớp với nút thắt đã xác định.",
    practice: "Gọi một endpoint LLM (model API hoặc vLLM tự host) 100 lần ở streaming mode với hai độ dài prompt, ghi TTFT và TPOT của từng request, tính p50, p95, p99. Đặt một SLO, tính goodput, rồi tính chi phí cho 1.000 request và nêu một kỹ thuật trong chương bạn sẽ thử trước, kèm metric bạn kỳ vọng nó cải thiện.",
    resources: [
      { label: "Chương 9 — Inference Optimization", href: "#/docs/aie-09" },
      { label: "github.com/vllm-project/vllm — vLLM", href: "https://github.com/vllm-project/vllm" },
      { label: "github.com/Dao-AILab/flash-attention — FlashAttention", href: "https://github.com/Dao-AILab/flash-attention" },
    ],
    items: [
      {
        id: "ai-w11-1",
        text: "Nút thắt và metric: compute-bound, bandwidth-bound, TTFT, TPOT, goodput, MFU, MBU",
        lesson: `**Mục tiêu.** Gắn được prefill và decode với đúng nút thắt, và tính được chi phí, goodput, MBU từ số liệu thô.

**Đọc.** [Nút thắt tính toán](#/docs/aie-09): Hình 9-2, 9-3. [Online inference API và batch inference API](#/docs/aie-09): lướt, nhớ batch giảm 50% chi phí và khung Cảnh báo. [Latency, TTFT và TPOT](#/docs/aie-09): công thức tổng latency và ví dụ 10 request (trung bình 390 ms). [Throughput và goodput](#/docs/aie-09): tự tính lại $1.44 cho 1K request. [Utilization, MFU và MBU](#/docs/aie-09): vì sao GPU utilization của \`nvidia-smi\` gây hiểu lầm; Bảng 9-1.

**Bẫy.** Ví dụ MBU in sai phép nhân: 7B tham số × 2 byte × 100 token/s là 1,4 TB/s chứ không phải 700 GB/s; với bandwidth 2 TB/s thì 70% mới đúng. Và utilization cao không phải mục tiêu: nó vô nghĩa nếu chi phí và latency đều tăng.

**Tự kiểm tra.** Vì sao decode bị giới hạn bởi memory bandwidth, và một dịch vụ xong 100 request mỗi phút nhưng chỉ 30 đạt SLO thì goodput là bao nhiêu?`,
      },
      {
        id: "ai-w11-2",
        text: "AI accelerator: tính toán, hệ phân cấp bộ nhớ và điện",
        lesson: `**Mục tiêu.** Đọc được thông số một chip và quyết định FLOP/s hay bandwidth quan trọng hơn cho workload của mình.

**Đọc.** [AI Accelerators](#/docs/aie-09): đọc phần dẫn rất nhanh. [Accelerator là gì?](#/docs/aie-09): CPU so với GPU, chip chuyên inference (inference có thể tới 90% chi phí ML của hệ thống đã deploy). [Năng lực tính toán](#/docs/aie-09): Bảng 9-2 cho thấy FLOP/s phụ thuộc precision. [Dung lượng và bandwidth của bộ nhớ](#/docs/aie-09): Hình 9-7, ba cấp DRAM (25–50 GB/s), HBM (256 GB/s đến hơn 1,5 TB/s), SRAM (trên 10 TB/s, khoảng 40 MB trở xuống). [Mức tiêu thụ điện](#/docs/aie-09): TDP khác maximum power draw; khung “Chọn accelerator” có ba câu hỏi.

**Bẫy.** Mua chip theo peak FLOP/s. Sách nói rất khó ứng dụng nào đạt được con số đó, và workload bandwidth-bound như decode cần bandwidth và dung lượng bộ nhớ hơn là FLOP/s. TDP cũng không phải mức điện đo được: maximum power draw có thể gấp 1,1 đến 1,5 lần.

**Tự kiểm tra.** Ba cấp bộ nhớ mà accelerator tương tác khác nhau thế nào, và với workload memory-bound bạn nên trả tiền cho thông số nào?`,
      },
      {
        id: "ai-w11-3",
        text: "Tối ưu model: nén, speculative decoding, KV cache, attention, kernel và compiler",
        lesson: `**Mục tiêu.** Nói được mỗi kỹ thuật đánh vào nút thắt nào và nó có thể đổi chất lượng model hay không.

**Đọc.** [Model compression](#/docs/aie-09): quantization, distillation, pruning. [Vượt qua nút thắt autoregressive decoding](#/docs/aie-09): đọc kỹ bốn bước speculative decoding (Hình 9-9; draft 4B nhanh tám lần, latency giảm hơn nửa), rồi inference with reference; Medusa và Jacobi đọc lướt. [Tối ưu attention mechanism](#/docs/aie-09): công thức KV cache 2×B×S×L×H×M, ví dụ 54 GB, ba nhóm cách làm. [Kernel và compiler](#/docs/aie-09): bốn kỹ thuật và khái niệm lowering.

**Bẫy.** Sách viết số phép tính attention tăng “theo hàm mũ” theo độ dài chuỗi; chú thích ngay đó ghi O(n²), tức bậc hai. Cũng đừng coi tối ưu cấp model là vô hại: nó sửa chính model nên có thể đổi hành vi. KV cache chỉ dùng khi inference.

**Tự kiểm tra.** Vì sao speculative decoding nhanh hơn dù target model vẫn phải xác minh mọi draft token, và KV cache lớn lên theo những yếu tố nào?`,
      },
      {
        id: "ai-w11-4",
        text: "Tối ưu dịch vụ: batching, tách prefill/decode, prompt caching, parallelism",
        lesson: `**Mục tiêu.** Chọn được cấu hình serving theo độ dài đầu vào và ưu tiên TTFT hay TPOT.

**Đọc.** [Batching](#/docs/aie-09): static, dynamic, continuous (Hình 9-15, 9-16). [Tách prefill và decode](#/docs/aie-09): tỉ lệ instance 2:1 đến 4:1 hay 1:2 đến 1:1. [Prompt caching](#/docs/aie-09): ví dụ một tỷ token mỗi ngày và Bảng 9-3. [Parallelism](#/docs/aie-09): replica, tensor, pipeline, context, sequence. Kết bằng [Tóm tắt](#/docs/aie-09): bốn kỹ thuật thường tác động lớn nhất.

**Bẫy.** Câu đầu mục Batching viết gộp request làm “giảm đáng kể throughput”; đó là lỗi của bản gốc, batching tăng throughput và giảm chi phí, có thể phải trả bằng latency. Prompt caching không miễn phí: cache chiếm bộ nhớ, có nhà cung cấp tính phí lưu, và giá trong sách là tại thời điểm viết. Pipeline parallelism làm tăng latency mỗi request.

**Tự kiểm tra.** Continuous batching giải quyết điểm yếu nào của batching ngây thơ, và ứng dụng đầu vào dài ưu tiên TTFT nên chia instance thế nào?`,
      },
    ],
  },
  {
    id: "ai-w12",
    week: "Tuần 12",
    title: "Kiến trúc ứng dụng AI, observability và user feedback",
    goal: "Vẽ được kiến trúc của một ứng dụng AI, biện minh từng thành phần bằng failure mode nó xử lý, và thiết kế được tín hiệu feedback kèm bias của nó.",
    practice: "Lấy một ứng dụng AI bạn đang làm hoặc muốn làm, vẽ sơ đồ theo năm bước của chương và đánh dấu bước nào chưa cần, kèm lý do. Sau đó lập bảng cho năm failure mode: metric, log phải ghi, guardrail hoặc fallback; và liệt kê ba tín hiệu feedback, mỗi tín hiệu kèm một cách hiểu sai có thể xảy ra.",
    resources: [
      { label: "Chương 10 — Kiến trúc AI Engineering và User Feedback", href: "#/docs/aie-10" },
      { label: "github.com/NVIDIA/NeMo-Guardrails — NeMo Guardrails", href: "https://github.com/NVIDIA/NeMo-Guardrails" },
      { label: "github.com/chiphuyen/aie-book — tài nguyên về observability của sách", href: "https://github.com/chiphuyen/aie-book" },
    ],
    items: [
      {
        id: "ai-w12-1",
        text: "Từ một lời gọi model đến context, guardrail, router và gateway",
        lesson: `**Mục tiêu.** Nói được mỗi bước kiến trúc đầu tiên giải quyết thách thức nào và trả giá gì.

**Đọc.** [Kiến trúc AI Engineering](#/docs/aie-10): Hình 10-1 và năm bước. [Bước 1. Tăng cường context](#/docs/aie-10): lướt. [Bước 2. Đặt guardrail](#/docs/aie-10): đọc kỹ masking PII bằng reverse map (Hình 10-3), các lỗi đầu ra, retry song song, fallback sang người, và trade-off với streaming. [Bước 3. Thêm Model Router và Gateway](#/docs/aie-10): intent classifier, ví dụ context 8.000 token so với giới hạn 4K, và các chức năng gateway (Hình 10-7).

**Bẫy.** Tin guardrail chặn được hết. Sách nói rủi ro không bao giờ loại bỏ hoàn toàn, và output guardrail khó bắt phản hồi đang stream dở. Đừng gộp router với gateway: router chọn đường cho truy vấn, gateway là lớp truy cập thống nhất, kiểm soát quyền, chi phí và fallback. Đoạn code gateway trong sách không nhằm để chạy.

**Tự kiểm tra.** Bạn phải gửi truy vấn có số điện thoại ra API bên thứ ba thì xử lý thế nào, và retry song song đổi cái gì lấy cái gì?`,
      },
      {
        id: "ai-w12-2",
        text: "Cache và agent pattern: nhanh hơn, mạnh hơn và thêm chỗ để hỏng",
        lesson: `**Mục tiêu.** Quyết định được truy vấn nào nên cache, cache kiểu gì, và khi nào mới cấp write action.

**Đọc.** [Bước 4. Giảm latency bằng cache](#/docs/aie-10): đọc phần dẫn để tách system caching khỏi KV cache và prompt cache của chương 9. [Exact caching](#/docs/aie-10): eviction LRU, LFU, FIFO, truy vấn nào không nên cache, và đọc thật kỹ khung Cảnh báo về rò rỉ dữ liệu. [Semantic caching](#/docs/aie-10): ba bước dùng embedding và ngưỡng tương tự. [Bước 5. Thêm Agent Pattern](#/docs/aie-10): vòng lặp và write action (Hình 10-9, 10-10).

**Bẫy.** Bật semantic caching vì tăng hit rate. Sách đánh giá giá trị của nó đáng ngờ hơn các kiểu cache khác: phụ thuộc embedding, vector search, ngưỡng, và có thể trả phản hồi sai. Câu trả lời chứa thông tin riêng của một người mà bị cache như câu hỏi chung sẽ lộ cho người khác.

**Tự kiểm tra.** Trong ví dụ chính sách đổi trả, dữ liệu rò rỉ bằng cách nào, và semantic cache chỉ đáng làm khi nào?`,
      },
      {
        id: "ai-w12-3",
        text: "Monitoring, observability, drift và orchestration",
        lesson: `**Mục tiêu.** Thiết kế metric, log, trace xoay quanh failure mode, đủ để chỉ ra bước nào hỏng.

**Đọc.** [Monitoring và Observability](#/docs/aie-10): MTTD, MTTR, CFR và khung so sánh monitoring với observability. [Metric](#/docs/aie-10): lỗi định dạng, tín hiệu hội thoại, north star, các trục bóc tách. [Log và trace](#/docs/aie-10): log mọi thứ, gắn ID; Hình 10-11. [Phát hiện drift](#/docs/aie-10): ba nguồn thay đổi. [Orchestration cho AI Pipeline](#/docs/aie-10): định nghĩa thành phần, chaining, ba tiêu chí chọn công cụ.

**Bẫy.** Cho rằng cùng một model API thì hành vi không đổi. Sách dẫn khác biệt giữa bản tháng 3 và tháng 6 năm 2023 của GPT-4, GPT-3.5, và Voiceflow giảm 10% khi đổi phiên bản. Cũng đừng nhảy vào orchestrator ngay: sách khuyên có lẽ nên bắt đầu không dùng công cụ, vì nó có thể che chi tiết và khó debug.

**Tự kiểm tra.** Metric, log và trace mỗi thứ trả lời câu hỏi gì, và ba loại drift nào có thể xảy ra mà bạn không chủ động gây ra?`,
      },
      {
        id: "ai-w12-4",
        text: "User feedback: trích tín hiệu từ hội thoại, thiết kế cách thu và hiểu giới hạn",
        lesson: `**Mục tiêu.** Thiết kế được cách thu feedback không làm phiền và diễn giải nó mà không bị bias dẫn dắt.

**Đọc.** [Trích xuất feedback từ hội thoại](#/docs/aie-10), [Natural language feedback](#/docs/aie-10) (dừng sớm, sửa lỗi, Bảng 10-1) và [Các loại conversational feedback khác](#/docs/aie-10). [Khi nào thu thập feedback](#/docs/aie-10) và [Cách thu thập feedback](#/docs/aie-10): Midjourney, Copilot, consent, riêng tư hay công khai. [Hạn chế của feedback](#/docs/aie-10): [Bias](#/docs/aie-10) và [Degenerate feedback loop](#/docs/aie-10).

**Bẫy.** Đọc regeneration, chia sẻ hay hội thoại dài như tín hiệu một chiều. Sách nói ý nghĩa tùy ứng dụng và người dùng. Huấn luyện trên feedback còn có thể sinh sycophancy. Một chỗ in sai: tùy chọn 1 của Midjourney ghi “unscaled”, đúng là upscale như đoạn về feedback công khai viết.

**Tự kiểm tra.** Khi người dùng sửa trực tiếp code model sinh ra, bạn thu được dữ liệu gì, và degenerate feedback loop hình thành thế nào?`,
      },
    ],
  },
];
