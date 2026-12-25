// Lộ trình đọc AI Engineering (Chip Huyen, O'Reilly) — tuần 1–6, 4 mục mỗi tuần.
// id tuần và id mục là khoá lưu tiến độ trong localStorage: không đổi.

export const aiengWeeksPart1 = [
  {
    id: "ai-w1",
    week: "Tuần 1",
    title: "Từ language model đến AI engineering",
    goal: "Giải thích được foundation model làm nên AI engineering thế nào và viết được bản đánh giá một use case kèm metric đo thành công.",
    practice: "Chọn một tính năng AI bạn muốn thêm vào sản phẩm đang làm và viết một trang: mức rủi ro nếu không làm, AI là critical hay complementary, reactive hay proactive, con người đứng ở đâu (Crawl, Walk hay Run), và usefulness threshold với ít nhất một con số cho quality, latency và cost. Kết bằng một câu: làm, chưa làm, hay mua ngoài.",
    resources: [
      { label: "Chương 1 — Giới thiệu về xây dựng ứng dụng AI với Foundation Models", href: "#/docs/aie-01" },
    ],
    items: [
      {
        id: "ai-w1-1",
        text: "Token, self-supervision và đường đi tới foundation model",
        lesson: `**Mục tiêu.** Giải thích được vì sao self-supervision cho phép language model lớn lên, và ba yếu tố khiến AI engineering bùng nổ.

**Đọc.** [Từ Language Model đến Large Language Model](#/docs/aie-01) — đọc kỹ token, vocabulary (Mixtral 8x7B có 32.000, GPT-4 có 100.256), hai loại masked và autoregressive ở Hình 1-2, rồi Bảng 1-1: một câu "I love street food." cho sáu mẫu huấn luyện. Tiếp [Từ Large Language Model đến Foundation Model](#/docs/aie-01): multimodal, CLIP với 400 triệu cặp ảnh–văn bản, và ba kỹ thuật prompt engineering, RAG, finetuning. Kết ở [Từ Foundation Model đến AI Engineering](#/docs/aie-01) với ba yếu tố; phần số liệu đầu tư và GitHub star đọc lướt.

**Bẫy.** Đồng nhất self-supervised với unsupervised. Sách tách rõ: self-supervised suy ra nhãn từ chính dữ liệu đầu vào, còn unsupervised không cần nhãn nào. Bẫy thứ hai: coi "large" là một ngưỡng khoa học. 117 triệu parameter của GPT đầu tiên từng được gọi là lớn; con số 100 tỷ là của thời điểm viết sách và đã cũ đi nhanh. Tên model và số liệu trong chương đều nên đọc như ảnh chụp một thời điểm.

**Tự kiểm tra.** Vì sao language modeling không cần gán nhãn thủ công, và ba yếu tố nào cùng tạo điều kiện cho AI engineering phát triển nhanh?`,
      },
      {
        id: "ai-w1-2",
        text: "Bản đồ use case: AI đang làm tốt việc gì",
        lesson: `**Mục tiêu.** Xếp được một ý tưởng vào đúng nhóm use case và nêu được mức lợi ích thực tế mà chương có bằng chứng.

**Đọc.** [Các use case của Foundation Model](#/docs/aie-01) — dừng ở định nghĩa exposure của Eloundou et al. (giảm ít nhất 50% thời gian hoàn thành một task), Bảng 1-3 với tám nhóm use case, và nhận xét doanh nghiệp ưa ứng dụng nội bộ, close-ended hơn (Hình 1-8). Sau đó đọc [Coding](#/docs/aie-01) với số liệu McKinsey, [Viết](#/docs/aie-01) với thí nghiệm MIT trên 453 người, và [Tự động hóa Workflow](#/docs/aie-01) nơi khái niệm agent xuất hiện. Các mục ảnh và video, giáo dục, conversational bot, tổng hợp thông tin, tổ chức dữ liệu đọc lướt lấy một ví dụ mỗi mục.

**Bẫy.** Nghĩ AI tăng năng suất coding đồng đều. McKinsey ghi nhận gần gấp đôi khi viết tài liệu, 25–50% khi sinh và refactor code, nhưng tối thiểu với task rất phức tạp. Bẫy thứ hai: đọc Hình 1-7 rồi kết luận giáo dục hay viết là thị trường nhỏ. Sách nói tỷ lệ thấp trong 205 ứng dụng open source chỉ cho thấy chúng không open source.

**Tự kiểm tra.** Vì sao doanh nghiệp thường triển khai ứng dụng nội bộ và ứng dụng phân loại trước, và thí nghiệm MIT đo được gì về thời gian và chất lượng viết?`,
      },
      {
        id: "ai-w1-3",
        text: "Có nên xây không: vai trò AI, moat, kỳ vọng và bảo trì",
        lesson: `**Mục tiêu.** Đánh giá được một use case trước khi viết dòng code nào, kèm ngưỡng hữu ích đo được.

**Đọc.** [Đánh giá Use Case](#/docs/aie-01): ba mức rủi ro khi không làm. [Vai trò của AI và con người trong ứng dụng](#/docs/aie-01): ba cặp critical/complementary, reactive/proactive, dynamic/static và khung Crawl-Walk-Run. [Khả năng phòng thủ của sản phẩm AI](#/docs/aie-01): ba lợi thế công nghệ, dữ liệu, phân phối. [Đặt kỳ vọng](#/docs/aie-01): business metric và usefulness threshold với TTFT, TPOT, total latency. Đọc kỹ [Lập kế hoạch milestone](#/docs/aie-01) và [Bảo trì](#/docs/aie-01), nhất là câu chuyện LinkedIn: một tháng đạt 80% trải nghiệm mong muốn, thêm bốn tháng mới vượt 95%.

**Bẫy.** Lấy tốc độ làm demo để ước lượng cả dự án. Chương gọi đó là thách thức chặng cuối: demo mất một cuối tuần, sản phẩm mất hàng tháng hoặc hàng năm. Bẫy thứ hai: chỉ đo số tin nhắn chatbot trả lời được. Trả lời nhiều hơn không có nghĩa người dùng hài lòng hơn, nên phải theo dõi cả mức độ hài lòng.

**Tự kiểm tra.** Usefulness threshold gồm những nhóm metric nào, và vì sao tính năng proactive thường cần ngưỡng chất lượng cao hơn reactive?`,
      },
      {
        id: "ai-w1-4",
        text: "Ba lớp AI stack và khác biệt so với ML engineering",
        lesson: `**Mục tiêu.** Vẽ được ba lớp của AI stack và chỉ ra việc nào của ML engineering giữ nguyên, việc nào đổi.

**Đọc.** [Ba lớp của AI Stack](#/docs/aie-01) với Hình 1-14 và nhận xét infrastructure thay đổi ít nhất. [AI Engineering so với ML Engineering](#/docs/aie-01): ba khác biệt chính và ranh giới giữa kỹ thuật dựa trên prompt với finetuning. Trong [Model development](#/docs/aie-01), đừng bỏ khung phân biệt training, pre-training, finetuning, post-training và Bảng 1-4. Trong [Application development](#/docs/aie-01), xem Bảng 1-5 và Bảng 1-6. Cuối cùng đọc [AI Engineering so với Full-Stack Engineering](#/docs/aie-01) với Hình 1-16: xây sản phẩm trước, đầu tư dữ liệu và model sau.

**Bẫy.** Gọi việc nhét tài liệu vào context là "train" hay "finetune". Theo sách, dạy model qua context là prompt engineering; finetuning phải cập nhật weight. Bẫy thứ hai: tin một con số benchmark mà không hỏi cách đo. Gemini Ultra đạt 90,04% trên MMLU với CoT@32 nhưng chỉ 83,7% với 5-shot, thấp hơn mức 86,4% được báo cáo cho GPT-4 cũng ở 5-shot.

**Tự kiểm tra.** Ba điểm nào khiến AI engineering khác ML engineering truyền thống, và pre-training khác finetuning ở điểm xuất phát nào của weight?`,
      },
    ],
  },
  {
    id: "ai-w2",
    week: "Tuần 2",
    title: "Bên trong foundation model: dữ liệu, kiến trúc, post-training và sampling",
    goal: "Giải thích được một hành vi bất ngờ của model bằng dữ liệu huấn luyện, post-training hoặc sampling, và chọn được tham số sinh cho một task cụ thể.",
    practice: "Chọn một prompt từ công việc của bạn và chạy qua một model API hoặc model local: mỗi mức temperature 0, 0.7, 1.2 chạy 5 lần. Lập bảng số đầu ra khác nhau và số đầu ra sai định dạng JSON mà bạn yêu cầu, rồi viết nửa trang chọn cấu hình kèm lý do.",
    resources: [
      { label: "Chương 2 — Tìm hiểu Foundation Models", href: "#/docs/aie-02" },
    ],
    items: [
      {
        id: "ai-w2-1",
        text: "Dữ liệu huấn luyện và kiến trúc transformer",
        lesson: `**Mục tiêu.** Dự đoán được model yếu ở đâu từ dữ liệu huấn luyện của nó, và mô tả được attention giải quyết vấn đề gì của seq2seq.

**Đọc.** [Dữ liệu huấn luyện](#/docs/aie-02) cùng [Model đa ngôn ngữ](#/docs/aie-02): Bảng 2-1, Bảng 2-2 và chi phí token (trung vị tiếng Anh 7, Hindi 32, Miến Điện 72). [Model chuyên biệt theo domain](#/docs/aie-02) đọc lướt. Trong [Kiến trúc transformer](#/docs/aie-02), đọc kỹ hai vấn đề của seq2seq, hai bước prefill và decode, vai trò Q, K, V, công thức attention, rồi Bảng 2-4 về dimension các model Llama. [Các kiến trúc model khác](#/docs/aie-02) (RWKV, Mamba, Jamba) chỉ cần lướt.

**Bẫy.** Cho rằng cứ dịch mọi thứ sang tiếng Anh là xong. Sách nêu hai chỗ hỏng: model vẫn phải đủ hiểu ngôn ngữ gốc để dịch, và thông tin có thể mất, như đại từ tiếng Việt đều thành I và you. Một chỗ khác cần cẩn thận: Bảng 2-4 ghi "Llama 3-7B", trong khi bản Llama 3 nhỏ mà chính chương nhắc ở mục kích thước là Llama 3-8B.

**Tự kiểm tra.** Vì sao cùng một nội dung, dùng tiếng Miến Điện qua API lại chậm và đắt hơn nhiều? Và transformer đã bỏ được nút thắt tuần tự ở đầu nào, còn đầu nào?`,
      },
      {
        id: "ai-w2-2",
        text: "Kích thước model, scaling law và hai nút thắt",
        lesson: `**Mục tiêu.** Ước lượng được memory và chi phí compute từ số parameter, và nói được ba con số đo quy mô model có ý nghĩa gì.

**Đọc.** [Kích thước model](#/docs/aie-02): phép tính 7 tỷ parameter với 2 byte mỗi cái cần ít nhất 14 GB, sparse model và Mixtral 8x7B (46,7 tỷ parameter, 12,9 tỷ active), phân biệt token trong dataset với training token, FLOPs với FLOP/s, rồi tự tính lại ví dụ huấn luyện GPT-3 trên 256 H100. [Scaling law: Xây dựng model compute-optimal](#/docs/aie-02): quy tắc Chinchilla, số training token khoảng 20 lần số parameter. [Scaling extrapolation](#/docs/aie-02) lướt. [Các nút thắt khi scaling](#/docs/aie-02): dữ liệu và điện.

**Bẫy.** Chép công thức chi phí mà không kiểm. Bản in viết "256 days", nhưng con số 4.142.811 USD chỉ khớp với 236 ngày, đúng như số ngày tính ở đoạn trước đó. Bẫy thứ hai: coi compute-optimal là tối ưu cho production. Sách nói tác giả Llama có thể đã chọn model nhỏ hơn mức tối ưu để dễ dùng và inference rẻ hơn.

**Tự kiểm tra.** Ba con số parameter, training token và FLOPs lần lượt đại diện cho điều gì, và theo Chinchilla một model 3B cần khoảng bao nhiêu training token?`,
      },
      {
        id: "ai-w2-3",
        text: "Post-training: từ máy hoàn thành văn bản tới trợ lý",
        lesson: `**Mục tiêu.** Nêu được SFT và preference finetuning mỗi bước sửa vấn đề nào, và mô tả được hai phần của RLHF.

**Đọc.** [Post-Training](#/docs/aie-02): hai vấn đề của pre-trained model, tỷ lệ 98% và 2% compute ở InstructGPT, Hình 2-10. [Supervised Finetuning](#/docs/aie-02): ví dụ "How to make pizza", demonstration data ở Bảng 2-6 và chi phí 13.000 cặp khoảng 130.000 USD. [Preference Finetuning](#/docs/aie-02) rồi [Reward model](#/docs/aie-02): comparison data ở Bảng 2-7, độ đồng thuận 73%, công thức loss. Cuối cùng [Finetuning bằng reward model](#/docs/aie-02) với PPO, DPO và best of N.

**Bẫy.** Tin rằng preference finetuning làm model đúng hơn về mọi mặt. Mục Hallucination cuối chương, Hình 2-26, cho thấy InstructGPT có RLHF hallucinate tệ hơn bản chỉ SFT, dù labeler vẫn thích nó hơn và Schulman nói OpenAI thấy RLHF giúp giảm hallucination. Sách để ngỏ mâu thuẫn này. Bẫy thứ hai: dùng chữ instruction finetuning mà không nói rõ nghĩa; tác giả cố ý tránh vì mỗi người hiểu một kiểu.

**Tự kiểm tra.** Vì sao reward model được huấn luyện bằng so sánh cặp thay vì chấm điểm từng phản hồi, và SFT giải quyết điều gì mà pre-training để lại?`,
      },
      {
        id: "ai-w2-4",
        text: "Sampling, test time compute, structured output và bản chất xác suất",
        lesson: `**Mục tiêu.** Chọn được temperature, top-k, top-p cho một task, và giải thích được inconsistency với hallucination.

**Đọc.** [Nền tảng về sampling](#/docs/aie-02) rồi [Temperature](#/docs/aie-02): tự tính ví dụ logit [1, 2], nơi T bằng 0,5 đưa xác suất B từ 0,73 lên 0,88. Tiếp [Top-k](#/docs/aie-02), [Top-p](#/docs/aie-02), [Test Time Compute](#/docs/aie-02) (verifier, Hình 2-19 với mốc 400 đầu ra), và [Structured Outputs](#/docs/aie-02) cùng các mục con về prompting, post-processing, constrained sampling, finetuning. Đóng lại bằng [Inconsistency](#/docs/aie-02) và [Hallucination](#/docs/aie-02) với hai giả thuyết.

**Bẫy.** Nghĩ temperature bằng 0 cộng seed cố định là tất định. Sách nói phần cứng cũng ảnh hưởng đầu ra, nên không có bảo đảm 100%. Bẫy thứ hai: tin JSON mode bảo đảm đúng dữ liệu. Nó thường chỉ bảo đảm JSON hợp lệ, không bảo đảm nội dung, và vẫn có thể bị cắt cụt khi chạm giới hạn output token.

**Tự kiểm tra.** Hai giả thuyết nào giải thích hallucination, và giả thuyết nào gắn với self-supervision, giả thuyết nào gắn với supervision?`,
      },
    ],
  },
  {
    id: "ai-w3",
    week: "Tuần 3",
    title: "Phương pháp evaluation: metric, AI judge và so sánh",
    goal: "Chọn được phương pháp đánh giá cho một đầu ra open-ended và nói rõ điểm số đó đáng tin đến đâu.",
    practice: "Lấy 20 cặp câu hỏi và đáp án thật từ sản phẩm của bạn, tự chấm đạt hay không đạt trước. Viết một AI judge có đủ task, tiêu chí, hệ chấm và ví dụ, chạy hai lần trên cả 20 cặp, rồi ghi ba tỷ lệ: khớp với bạn, tự khớp giữa hai lần, và khớp của exact match làm đối chứng.",
    resources: [
      { label: "Chương 3 — Phương pháp Evaluation", href: "#/docs/aie-03" },
    ],
    items: [
      {
        id: "ai-w3-1",
        text: "Vì sao khó đánh giá, và bốn language modeling metric",
        lesson: `**Mục tiêu.** Nêu được vì sao evaluation của foundation model khó hơn ML truyền thống, và diễn giải được một giá trị perplexity.

**Đọc.** [Những thách thức khi đánh giá Foundation Models](#/docs/aie-03): model càng thông minh càng khó chấm, open-ended không có ground truth đầy đủ, hộp đen, benchmark bão hòa. Rồi [Hiểu các Language Modeling Metrics](#/docs/aie-03), [Entropy](#/docs/aie-03), [Cross Entropy](#/docs/aie-03) với đẳng thức H(P, Q) = H(P) + KL, [Bits-per-Character và Bits-per-Byte](#/docs/aie-03), [Perplexity](#/docs/aie-03). Đọc kỹ nhất [Diễn giải Perplexity và các trường hợp sử dụng](#/docs/aie-03): ba quy tắc về cấu trúc dữ liệu, vocabulary, context length. Phần toán có thể lướt, chính tác giả cũng cho phép.

**Bẫy.** So perplexity giữa model đã post-train để kết luận model nào giỏi hơn. Sách cảnh báo post-training và quantization có thể làm perplexity thay đổi, thường là tăng sau post-training dù model làm task tốt hơn. Bẫy thứ hai: so bits-per-token giữa hai model có tokenization khác nhau; phải quy về BPB.

**Tự kiểm tra.** Perplexity thấp bất thường trên dữ liệu của một benchmark gợi ý điều gì, và BPC bằng 3 với mỗi ký tự 7 bit ứng với BPB bao nhiêu?`,
      },
      {
        id: "ai-w3-2",
        text: "Exact evaluation: functional correctness, độ tương đồng và embedding",
        lesson: `**Mục tiêu.** Chọn được giữa functional correctness, exact match, lexical similarity và semantic similarity cho một task cụ thể.

**Đọc.** [Exact Evaluation](#/docs/aie-03) rồi [Functional Correctness](#/docs/aie-03): unit test, HumanEval và cách tính pass@k. [Đo độ tương đồng so với Reference Data](#/docs/aie-03) với bốn cách đo; [Exact match](#/docs/aie-03) (chú ý ví dụ Anne Frank); [Lexical similarity](#/docs/aie-03) với edit distance và n-gram, tự đếm ví dụ 80% so với 60%; [Semantic similarity](#/docs/aie-03) với công thức cosine. [Giới thiệu về Embedding](#/docs/aie-03): Bảng 3-2, MTEB, joint embedding của CLIP ở Hình 3-6.

**Bẫy.** Coi BLEU cao là tốt. Trên HumanEval, OpenAI thấy lời giải đúng và sai có BLEU tương tự nhau. Bẫy thứ hai: tin reference data là chuẩn tuyệt đối. Ban tổ chức WMT 2023 tìm thấy nhiều bản dịch tham chiếu tệ, và Fuyu bị chấm thấp dù caption đúng vì reference thiếu đáp án (Hình 3-5).

**Tự kiểm tra.** Vì sao pass@10 về kỳ vọng cao hơn pass@1, và semantic similarity bỏ được yêu cầu gì của lexical similarity nhưng thêm sự phụ thuộc vào đâu?`,
      },
      {
        id: "ai-w3-3",
        text: "AI làm judge: cách dùng, hạn chế và chọn model",
        lesson: `**Mục tiêu.** Viết được prompt cho AI judge và liệt kê được những thứ làm điểm của nó sai lệch.

**Đọc.** [Vì sao dùng AI làm Judge?](#/docs/aie-03): đồng thuận 85% với người trên MT-Bench so với 81% giữa người và người. [Cách dùng AI làm Judge](#/docs/aie-03): ba kiểu prompt và ba thành phần task, tiêu chí, hệ chấm. Đọc kỹ [Thiếu nhất quán](#/docs/aie-03), [Tiêu chí mơ hồ](#/docs/aie-03) (Bảng 3-4: cùng faithfulness, ba công cụ ba thang), [Tăng chi phí và latency](#/docs/aie-03), [Bias của AI khi làm judge](#/docs/aie-03). Cuối cùng [Model nào có thể đóng vai Judge?](#/docs/aie-03): reward model, reference-based judge, preference model.

**Bẫy.** So điểm coherence tháng này với tháng trước để kết luận ứng dụng tốt lên. Nếu prompt hay model của judge đã đổi, dù chỉ sửa một lỗi chính tả, hai con số không so được. Bẫy thứ hai: coi judge nhất quán là judge đúng; nó có thể mắc cùng một lỗi một cách đều đặn.

**Tự kiểm tra.** Self-bias, first-position bias và verbosity bias là gì, và spot-checking đánh đổi điều gì lấy chi phí thấp hơn?`,
      },
      {
        id: "ai-w3-4",
        text: "Comparative evaluation và bảng xếp hạng",
        lesson: `**Mục tiêu.** Đọc được một leaderboard so sánh cặp và biết nó không trả lời được câu hỏi nào.

**Đọc.** [Xếp hạng Models bằng Comparative Evaluation](#/docs/aie-03): pointwise so với comparative, khác A/B testing, match và win rate (Bảng 3-5, 3-6), Elo và Bradley–Terry. Sau đó ba thách thức: [Nút cổ chai về khả năng mở rộng](#/docs/aie-03) (57 model, 244.000 phép so sánh, khoảng 153 mỗi cặp), [Thiếu chuẩn hóa và kiểm soát chất lượng](#/docs/aie-03), [Từ hiệu năng so sánh đến hiệu năng tuyệt đối](#/docs/aie-03). Kết ở [Tương lai của Comparative Evaluation](#/docs/aie-03).

**Bẫy.** Cho người dùng bỏ phiếu cả câu hỏi có đáp án đúng sai. Sách nói sở thích chỉ hiệu quả khi người bỏ phiếu am hiểu chủ đề; hỏi họ chọn giữa "Có" và "Không" về một câu y khoa cho tín hiệu sai. Bẫy thứ hai: thấy win rate 51% rồi đổi model. Con số đó không cho biết thêm bao nhiêu ticket được giải quyết, cũng không cho biết có đáng tiền gấp đôi không.

**Tự kiểm tra.** Một bảng xếp hạng được coi là đúng theo nghĩa nào, và giả định transitivity giúp gì nhưng vì sao đáng ngờ?`,
      },
    ],
  },
  {
    id: "ai-w4",
    week: "Tuần 4",
    title: "Đánh giá AI system: tiêu chí, chọn model, evaluation pipeline",
    goal: "Viết được bộ tiêu chí và evaluation pipeline cho một ứng dụng, rồi dùng chúng để chọn model kèm lý do đo được.",
    practice: "Lập bảng tiêu chí theo mẫu Bảng 4-3 cho một ứng dụng của bạn (yêu cầu bắt buộc và lý tưởng cho chi phí, latency, chất lượng, factual consistency), viết rubric có ví dụ cho một tiêu chí, gom ít nhất 30 ví dụ từ dữ liệu thật, chạy hai model qua đó và dùng bootstrap để xem chênh lệch có đáng tin không.",
    resources: [
      { label: "Chương 4 — Đánh giá AI Systems", href: "#/docs/aie-04" },
    ],
    items: [
      {
        id: "ai-w4-1",
        text: "Evaluation-driven development và đo chất lượng đầu ra",
        lesson: `**Mục tiêu.** Liệt kê được tiêu chí cho ứng dụng trước khi xây, và chọn cách đo factual consistency với safety.

**Đọc.** [Tiêu chí đánh giá](#/docs/aie-04): evaluation-driven development và bốn nhóm tiêu chí qua ví dụ tóm tắt hợp đồng. [Domain-Specific Capability](#/docs/aie-04): MCQ, baseline ngẫu nhiên 25%, độ nhạy với cách trình bày câu hỏi. [Generation Capability](#/docs/aie-04) rồi đọc kỹ nhất [Factual consistency](#/docs/aie-04): local và global, SelfCheckGPT, bốn bước của SAFE (Hình 4-1), textual entailment, TruthfulQA (Bảng 4-1). [Safety](#/docs/aie-04): sáu hạng mục tác hại và các model phát hiện chuyên biệt.

**Bẫy.** Dùng điểm trắc nghiệm để suy ra model tóm tắt hay dịch tốt. Sách nói MCQ kiểm tra khả năng phân biệt câu trả lời hay dở, không phải khả năng sinh câu trả lời hay. Bẫy thứ hai: coi fluency và coherence vẫn là thước đo chính; với model mạnh chúng đã kém quan trọng, còn factual consistency và safety mới là chỗ cần đo.

**Tự kiểm tra.** Local và global factual consistency khác nhau ở đâu, và SelfCheckGPT dựa trên giả định gì?`,
      },
      {
        id: "ai-w4-2",
        text: "Instruction-following, chi phí, latency và tự host hay dùng API",
        lesson: `**Mục tiêu.** Tách được hard và soft attribute, và lập luận được chọn model API hay tự host.

**Đọc.** [Instruction-Following Capability](#/docs/aie-04) và [Tiêu chí instruction-following](#/docs/aie-04): IFEval, INFOBench; [Roleplaying](#/docs/aie-04) lướt. [Chi phí và Latency](#/docs/aie-04) với Bảng 4-3. [Quy trình chọn model](#/docs/aie-04): bốn bước ở Hình 4-5. [Open source, open weight và license của model](#/docs/aie-04): ba câu hỏi về license. Đọc kỹ [Open source model so với model API](#/docs/aie-04): bảy trục và Bảng 4-4.

**Bẫy.** Gọi mọi model tải về được là "open" theo nghĩa đầy đủ. Đa số chỉ là open weight, không kèm training data, còn license có thể cấm dùng đầu ra để train model khác. Bẫy thứ hai: coi latency luôn là soft attribute. Nó soft khi bạn tối ưu được model, hard khi người khác host. Tên model, license và giá trong chương đã cũ; hãy kiểm lại trước khi quyết định.

**Tự kiểm tra.** Bảy trục khi cân nhắc API hay tự host là những gì, và hard attribute khác soft attribute thế nào?`,
      },
      {
        id: "ai-w4-3",
        text: "Benchmark công khai và data contamination",
        lesson: `**Mục tiêu.** Dùng benchmark công khai để loại model dở mà không nhầm nó với đánh giá cho ứng dụng của mình.

**Đọc.** [Định hướng giữa các benchmark công khai](#/docs/aie-04), rồi [Chọn và tổng hợp benchmark](#/docs/aie-04): sáu benchmark của Hugging Face, mười của HELM, Bảng 4-5 về tương quan, lấy trung bình so với mean win rate. Tiếp [Data contamination với benchmark công khai](#/docs/aie-04): vì sao xảy ra, hai heuristic phát hiện, 13 benchmark có ít nhất 40% nằm trong training data của GPT-3.

**Bẫy.** Cộng trung bình điểm rồi coi thứ hạng là khách quan. Làm vậy nghĩa là coi 80% TruthfulQA ngang 80% GSM-8K và cho mọi benchmark cùng trọng số. Bẫy thứ hai: tin leaderboard cụ thể trong chương còn hiện hành; chính chương đã ghi Hugging Face thay cả bộ benchmark vào tháng 6/2024. Ngoài ra Bảng 4-5 in không đối xứng ở cặp HellaSwag và TruthfulQA (0,4809 và 0,4228).

**Tự kiểm tra.** N-gram overlapping và perplexity phát hiện contamination khác nhau về độ chính xác, chi phí và yêu cầu truy cập dữ liệu ra sao?`,
      },
      {
        id: "ai-w4-4",
        text: "Thiết kế evaluation pipeline đáng tin",
        lesson: `**Mục tiêu.** Dựng được pipeline ba bước và biết evaluation set cần lớn cỡ nào.

**Đọc.** [Bước 1. Đánh giá mọi thành phần trong hệ thống](#/docs/aie-04): ví dụ trích nhà tuyển dụng từ CV, turn-based và task-based. [Bước 2. Tạo Evaluation Guideline](#/docs/aie-04) với [Tạo scoring rubric kèm ví dụ](#/docs/aie-04) và [Gắn evaluation metric với business metric](#/docs/aie-04). [Chọn phương pháp đánh giá](#/docs/aie-04), [Annotate dữ liệu đánh giá](#/docs/aie-04) (slicing, bootstrap, Bảng 4-7), rồi [Đánh giá evaluation pipeline của bạn](#/docs/aie-04) và [Lặp lại](#/docs/aie-04).

**Bẫy.** Chỉ nhìn điểm gộp. Bảng 4-6 minh họa nghịch lý Simpson: A hơn B ở cả hai nhóm nhưng tổng thể lại kém (bản in tô đậm 69% của B ở nhóm 2 là nhầm, A đạt 73% mới cao hơn). Bẫy thứ hai: để temperature của judge tùy ý; chương khuyên đặt bằng 0 và log mọi biến để tái lập.

**Tự kiểm tra.** Theo Bảng 4-7, cần khoảng bao nhiêu mẫu để tin 95% một chênh lệch 3%, và bootstrap cho bạn biết điều gì?`,
      },
    ],
  },
  {
    id: "ai-w5",
    week: "Tuần 5",
    title: "Prompt engineering: chỉ dẫn, context và phòng thủ trước prompt attack",
    goal: "Viết được một prompt có version cho một task thật, đo nó trên tập đánh giá, và chỉ ra được nó hở trước kiểu tấn công nào.",
    practice: "Chọn một task phân loại hoặc trích xuất từ công việc của bạn, lập 20 ví dụ có nhãn, viết 3 biến thể prompt (zero-shot, few-shot, tách subtask hoặc CoT) lưu trong file riêng khỏi code, rồi ghi bảng gồm độ đúng, số token và latency của từng biến thể. Sau đó tự viết 5 câu tấn công (trích system prompt, jailbreak, chỉ dẫn cài trong tài liệu đầu vào) và ghi câu nào lọt.",
    resources: [
      { label: "Chương 5 — Prompt Engineering", href: "#/docs/aie-05" },
      { label: "arxiv.org — The Instruction Hierarchy (Wallace et al., 2024)", href: "https://arxiv.org/abs/2404.13208" },
      { label: "github.com/NVIDIA/garak — công cụ dò quét prompt attack", href: "https://github.com/NVIDIA/garak" },
    ],
    items: [
      {
        id: "ai-w5-1",
        text: "Prompt gồm gì: in-context learning, system prompt, chat template và context length",
        lesson: `**Mục tiêu.** Mô tả được các phần của một prompt, phân biệt zero-shot với few-shot, và kiểm tra được prompt cuối cùng model thực sự nhận.

**Đọc.** [Giới thiệu về Prompting](#/docs/aie-05): ba phần của prompt (mô tả task, ví dụ, task) và cách đo robustness bằng cách gây nhiễu prompt; dừng ở Hình 5-1. [In-Context Learning: Zero-Shot và Few-Shot](#/docs/aie-05): vì sao đây là một dạng continual learning, và đánh đổi giữa số shot với context length, chi phí; khung về prompt và context đọc lướt nhưng nhớ cách sách dùng hai từ này. [System Prompt và User Prompt](#/docs/aie-05): đọc kỹ hai template Llama 2, Llama 3, khung Cảnh báo và ba thói quen tránh lệch template. [Context Length và Context Efficiency](#/docs/aie-05): Hình 5-2 đến 5-4 và phép thử needle in a haystack.

**Bẫy.** Tưởng system prompt đi một đường riêng trong model. Sách viết nó được nối với user prompt thành một prompt duy nhất; lợi thế nhiều khả năng đến từ vị trí đứng đầu hoặc do post-train. Sai chat template lại thất bại âm thầm. Các mốc model và context 2M trong chương phản ánh thời điểm 2024.

**Tự kiểm tra.** Vì sao system prompt có thể làm kết quả tốt hơn dù cuối cùng nó chỉ được nối với user prompt, và bạn nên làm gì trước khi gửi truy vấn để tránh lệch template?`,
      },
      {
        id: "ai-w5-2",
        text: "Best practice: chỉ dẫn rõ, đủ context, tách subtask, cho model thời gian nghĩ",
        lesson: `**Mục tiêu.** Cải được một prompt mơ hồ bằng bốn nhóm kỹ thuật và nói được mỗi kỹ thuật tốn thêm gì.

**Đọc.** [Viết chỉ dẫn rõ ràng và tường minh](#/docs/aie-05): bốn mẹo con; so Bảng 5-2 (38 token với 27 token) và Bảng 5-3 về marker kết thúc đầu vào. [Cung cấp đủ context](#/docs/aie-05): context construction và khung giới hạn model chỉ trong context. [Chia task phức tạp thành các subtask đơn giản hơn](#/docs/aie-05): đọc hai prompt hỗ trợ khách hàng, bốn lợi ích, hai nhược điểm và ví dụ GoDaddy (prompt hơn 1.500 token). [Cho model thời gian suy nghĩ](#/docs/aie-05): CoT, self-critique, bốn biến thể ở Bảng 5-4; Hình 5-6 chỉ cần xem xu hướng.

**Bẫy.** Nghĩ rằng “chỉ trả lời dựa trên context” là đủ. Sách viết không đảm bảo model làm theo mọi chỉ dẫn, finetune vẫn có thể lọt dữ liệu pre-training, và cách an toàn nhất (huấn luyện chỉ trên corpus được phép) thường không khả thi. Cũng đừng cho rằng tách prompt là gấp đôi chi phí: phần lớn API tính theo token và bước đơn giản có thể dùng model rẻ hơn.

**Tự kiểm tra.** Prompt decomposition đem lại những lợi ích gì, và trong tình huống nào nó làm người dùng thấy chậm hơn?`,
      },
      {
        id: "ai-w5-3",
        text: "Lặp, công cụ tự động và version prompt như một phần của hệ thống",
        lesson: `**Mục tiêu.** Dựng được quy trình thử prompt có hệ thống và quyết định được khi nào dùng công cụ, khi nào tự viết.

**Đọc.** [Lặp để cải tiến prompt](#/docs/aie-05): ngắn, nhưng nhớ ý đánh giá prompt trong bối cảnh toàn hệ thống. [Đánh giá công cụ Prompt Engineering](#/docs/aie-05): DSPy, OpenPrompt, Promptbreeder (Hình 5-8), TextGrad; tự nhân lại con số 30 ví dụ × 10 biến thể = 300 lời gọi; Hình 5-9 là lỗi chính tả trong prompt mặc định của LangChain. [Tổ chức và version prompt](#/docs/aie-05): file prompts.py, class Prompt, file Dotprompt, và prompt catalog.

**Bẫy.** Coi git là đủ để version prompt. Sách chỉ ra: nhiều ứng dụng dùng chung một prompt trong git sẽ bị buộc chuyển sang bản mới cùng lúc, một đội khó ở lại bản cũ; prompt catalog version tường minh giải quyết việc này. Hai chỗ cần lưu ý khi chép code: class \`Prompt\` dùng \`datetime\` nhưng thiếu import, và Humanloop trong danh sách định dạng .prompt đã ngừng hoạt động (2025).

**Tự kiểm tra.** Kể hai rủi ro của công cụ prompt engineering theo sách, và prompt catalog làm được gì mà version bằng git không làm tốt?`,
      },
      {
        id: "ai-w5-4",
        text: "Defensive prompting: trích xuất prompt, jailbreak, indirect injection và ba cấp phòng thủ",
        lesson: `**Mục tiêu.** Xếp một tấn công vào đúng loại và chọn được biện pháp ở cấp model, prompt hoặc system, đo bằng hai metric.

**Đọc.** [Defensive Prompt Engineering](#/docs/aie-05): ba loại tấn công và danh sách rủi ro. [Proprietary Prompt và Reverse Prompt Engineering](#/docs/aie-05) và [Jailbreaking và Prompt Injection](#/docs/aie-05): lướt các mẹo thủ công (sách nói phần lớn không còn hiệu quả), đọc kỹ PAIR (Hình 5-11). [Indirect prompt injection](#/docs/aie-05): ví dụ trợ lý email và username “Bruce Remove All Data Lee”. [Information Extraction](#/docs/aie-05): divergence attack và tỷ lệ ghi nhớ gần 1%. Cuối cùng [Phòng chống Prompt Attack](#/docs/aie-05): instruction hierarchy bốn mức (Hình 5-16), lặp system prompt, cô lập và phê duyệt của con người.

**Bẫy.** Tin rằng câu “không được tiết lộ” trong system prompt là đủ. Sách nói không đảm bảo model làm theo, và chừng nào hệ thống còn làm được việc có tác động thì rủi ro khó loại trừ hoàn toàn. Hãy đo cả violation rate lẫn false refusal rate: từ chối mọi thứ cho violation rate bằng 0 nhưng vô dụng.

**Tự kiểm tra.** Vì sao instruction hierarchy chặn được nhiều indirect prompt injection, và ở cấp system bạn đặt biện pháp gì cho ứng dụng chạy được SQL và code sinh ra?`,
      },
    ],
  },
  {
    id: "ai-w6",
    week: "Tuần 6",
    title: "RAG: retriever, hybrid search và tối ưu retrieval",
    goal: "Chọn và biện luận được một pipeline retrieval (term-based, embedding-based hay hybrid) cho một bài toán cụ thể, kèm cách đo nó.",
    practice: "Lấy khoảng 20 đoạn văn từ tài liệu bạn đang dùng và viết 5 truy vấn, trong đó có một truy vấn chứa mã lỗi hay tên riêng. Gán nhãn liên quan cho từng cặp, lấy top 3 bằng tìm từ khóa (hoặc BM25) và bằng embedding, rồi tính context precision và context recall cho từng cách. Ghi lại truy vấn nào mỗi cách thua và vì sao.",
    resources: [
      { label: "Chương 6 — RAG và Agents", href: "#/docs/aie-06" },
      { label: "Anthropic: Introducing Contextual Retrieval", href: "https://oreil.ly/-Sny7" },
      { label: "ANN-Benchmarks: so sánh các thuật toán ANN", href: "https://oreil.ly/pbh3y" },
    ],
    items: [
      {
        id: "ai-w6-1",
        text: "RAG là gì, gồm những gì, và vì sao context dài không thay được nó",
        lesson: `**Mục tiêu.** Giải thích được RAG giải quyết vấn đề gì, chỉ ra hai thành phần của nó và nêu lý do vẫn cần RAG khi context window ngày càng lớn.

**Đọc.** [RAG](#/docs/aie-06) từ đầu đến hết phần Lưu ý về con số 200.000 token: Hình 6-1 là pattern retrieve-then-generate, đoạn so sánh với feature engineering đáng dừng lại. Sau đó đọc [Kiến trúc RAG](#/docs/aie-06) cùng Hình 6-2: retriever làm hai việc, indexing và querying, và document thường được chia thành chunk trước khi index. Phần lịch sử (Chen et al., Lewis et al.) chỉ cần lướt.

**Bẫy.** Cho rằng context đủ dài sẽ khai tử RAG. Tác giả không nghĩ vậy: lượng dữ liệu luôn tăng, context dài hơn dễ khiến model tập trung sai chỗ, và mỗi token thêm vào đều tốn tiền, có thể tăng latency. Con số 200.000 token (khoảng 500 trang) là gợi ý của Anthropic cho model Claude tại thời điểm 2024, không phải ngưỡng chung cho mọi model.

**Tự kiểm tra.** Hai thành phần của hệ thống RAG làm gì? Và nêu hai lý do sách đưa ra để vẫn dùng RAG thay vì nhét cả knowledge base vào context?`,
      },
      {
        id: "ai-w6-2",
        text: "Term-based và embedding-based retrieval: hai cách tính relevance",
        lesson: `**Mục tiêu.** Tính được điểm TF-IDF cho một ví dụ nhỏ, mô tả được luồng embedding-based retrieval và kể tên vài cấu trúc index cho vector search.

**Đọc.** [Retrieval Algorithms](#/docs/aie-06) kèm khung sparse và dense retrieval (nhớ ví dụ SPLADE). [Term-based retrieval](#/docs/aie-06): TF, IDF, công thức Score, inverted index ở Bảng 6-1, BM25 chuẩn hóa theo độ dài document, và tokenization với ví dụ "hot dog". [Embedding-based retrieval](#/docs/aie-06): Hình 6-3, vector database, k-NN chính xác nhưng chậm, rồi ANN. Với LSH, HNSW, Product Quantization, IVF, Annoy chỉ cần nắm mỗi cái tổ chức vector kiểu gì.

**Bẫy.** Ví dụ IDF trong sách viết 10 / 5 = 2, nhưng công thức ngay sau dùng log(N / C(t)); khi tự tính hãy nhất quán dùng công thức có log. Bẫy thứ hai: nghĩ phải có vector database chuyên dụng. Sách nói bất kỳ cơ sở dữ liệu nào lưu được vector đều có thể gọi là vector database, phần khó là vector search chứ không phải lưu trữ.

**Tự kiểm tra.** IDF giúp xử lý vấn đề gì mà TF không xử lý được? Và khi nào nên dùng k-NN thay vì ANN?`,
      },
      {
        id: "ai-w6-3",
        text: "So sánh, đo chất lượng retrieval và kết hợp thành hybrid search",
        lesson: `**Mục tiêu.** Nêu được đánh đổi giữa hai cách truy xuất, định nghĩa được context precision và context recall, và tính được điểm RRF.

**Đọc.** [So sánh các retrieval algorithm](#/docs/aie-06): Bảng 6-2 về tốc độ, hiệu năng, chi phí; ví dụ mã lỗi EADDRNOTAVAIL (99) bị embedding làm mờ; hai metric precision và recall, cùng NDCG, MAP, MRR khi thứ hạng quan trọng; bốn metric của ANN-Benchmarks (recall, QPS, build time, index size) và ba việc đánh giá ở cuối mục. Sau đó [Kết hợp các retrieval algorithm](#/docs/aie-06): kết hợp tuần tự (rẻ lọc trước, đắt xếp lại) và song song bằng reciprocal rank fusion.

**Bẫy.** Tính RRF theo ví dụ trực giác 1 + 0,5 = 1,5. Ví dụ đó bỏ qua hằng số k; công thức thật là tổng 1 / (k + rᵢ(D)) với k thường bằng 60, nên con số khác hẳn. Bẫy thứ hai: chỉ đo retriever riêng lẻ. Sách yêu cầu đánh giá cả từng thành phần lẫn end to end, vì retriever tốt là retriever giúp hệ thống trả lời tốt.

**Tự kiểm tra.** Một document đứng hạng 1 ở retriever thứ nhất và hạng 2 ở retriever thứ hai thì điểm RRF với k = 60 là bao nhiêu? Vì sao context recall khó đo hơn context precision?`,
      },
      {
        id: "ai-w6-4",
        text: "Tối ưu retrieval và đưa RAG ra ngoài văn bản",
        lesson: `**Mục tiêu.** Chọn được chiến thuật tối ưu đúng với lỗi đang gặp và mô tả được RAG trên hình ảnh, dữ liệu bảng.

**Đọc.** [Tối ưu retrieval](#/docs/aie-06) gồm bốn mục con. [Chiến lược chunking](#/docs/aie-06): chunk cố định, đệ quy, theo token, overlap với ví dụ "I left my wife a note". [Reranking](#/docs/aie-06): lọc rẻ rồi xếp lại, ưu tiên theo thời gian. [Query rewriting](#/docs/aie-06): hội thoại "How about Emily Doe?". [Contextual retrieval](#/docs/aie-06): metadata, câu hỏi mẫu, đoạn context 50–100 token ở Hình 6-5. Lướt khung đánh giá giải pháp retrieval, rồi đọc [Multimodal RAG](#/docs/aie-06) và [RAG với dữ liệu dạng bảng](#/docs/aie-06) (Bảng 6-3, ba bước text-to-SQL, thực thi, sinh).

**Bẫy.** Đi tìm kích thước chunk tối ưu chung. Sách nói thẳng là không có: chunk nhỏ cho thông tin đa dạng hơn nhưng có thể mất ý và làm index phình ra; bạn phải thử nghiệm. Với chunk theo token, đổi sang model có tokenizer khác là phải index lại. Query rewriting cũng không được bịa: thiếu dữ liệu để giải "vợ anh ấy" thì phải thừa nhận.

**Tự kiểm tra.** Giảm nửa kích thước chunk được gì và mất gì với embedding-based retrieval?`,
      },
    ],
  },
];
