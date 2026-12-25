// Đáp án mẫu cho câu tự kiểm — track AI Engineering (Chip Huyen, O'Reilly).
// Khoá = id mục bài học. a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "ai-w1-1": {
    a: "Language modeling là self-supervised: mỗi chuỗi đầu vào tự cung cấp cả nhãn (token cần dự đoán) lẫn context, nên tận dụng được văn bản có khắp nơi để tạo tập huấn luyện khổng lồ và scale up thành LLM. Ba yếu tố là: foundation model có năng lực đa dụng nên làm được nhiều task hơn; đầu tư vào AI tăng mạnh sau ChatGPT; và rào cản gia nhập thấp nhờ model as a service qua API, cùng việc AI viết được code và nhận chỉ dẫn bằng ngôn ngữ thông thường.",
    k: [
      "Nhãn và context đều lấy từ chính chuỗi đầu vào, gỡ nút thắt gán nhãn",
      "Năng lực AI đa dụng và đầu tư vào AI tăng",
      "Rào cản gia nhập thấp nhờ model as a service",
    ],
  },
  "ai-w1-2": {
    a: "Ứng dụng nội bộ giúp công ty tích lũy chuyên môn AI engineering trong khi giảm thiểu rủi ro về quyền riêng tư dữ liệu, tuân thủ và sự cố nghiêm trọng. Task phân loại là close-ended nên dễ đánh giá hơn, rủi ro vì thế dễ ước lượng hơn. Trong thí nghiệm MIT với 453 chuyên viên, nhóm được dùng ChatGPT giảm 40% thời gian trung bình và tăng 18% chất lượng đầu ra, khoảng cách chất lượng giữa người lao động cũng thu hẹp.",
    k: [
      "Nội bộ: tích lũy kinh nghiệm, ít rủi ro dữ liệu, tuân thủ, sự cố",
      "Close-ended dễ đánh giá nên dễ ước lượng rủi ro",
      "MIT: thời gian giảm 40%, chất lượng tăng 18%",
    ],
  },
  "ai-w1-3": {
    a: "Usefulness threshold là mức sản phẩm phải đạt mới hữu ích, gồm quality metric đo chất lượng phản hồi, latency metric (TTFT, TPOT, total latency), cost metric là chi phí mỗi inference request, và các metric khác như interpretability, fairness. Tính năng proactive được đưa ra khi người dùng không yêu cầu, nên nếu chất lượng thấp họ dễ thấy phiền; vì vậy nó cần ngưỡng cao hơn. Đổi lại, nó có thể được tính sẵn nên latency ít quan trọng hơn.",
    k: [
      "Quality, latency (TTFT, TPOT, total), cost mỗi request và metric khác",
      "Proactive không được người dùng yêu cầu nên kém chất lượng sẽ gây phiền",
    ],
  },
  "ai-w1-4": {
    a: "Thứ nhất, AI engineering dùng model người khác đã huấn luyện nên tập trung vào model adaptation hơn là modeling và training. Thứ hai, model lớn hơn, ngốn compute hơn và latency cao hơn nên áp lực về training hiệu quả và inference optimization lớn hơn. Thứ ba, đầu ra open-ended khiến đánh giá khó hơn nhiều. Pre-training huấn luyện từ đầu với weight khởi tạo ngẫu nhiên; finetuning tiếp tục huấn luyện từ weight đã có, nên thường cần ít dữ liệu và compute hơn.",
    k: [
      "Chuyển trọng tâm từ training sang model adaptation",
      "Model lớn hơn nên inference optimization quan trọng hơn",
      "Đầu ra open-ended khó đánh giá",
      "Pre-training từ weight ngẫu nhiên, finetuning từ weight đã huấn luyện",
    ],
  },
  "ai-w2-1": {
    a: "Latency và chi phí tỷ lệ với số token đầu vào và đầu ra, mà tokenization kém hiệu quả với một số ngôn ngữ: trên MASSIVE, độ dài token trung vị của tiếng Anh là 7 còn tiếng Miến Điện là 72, nên cùng ý tốn gấp khoảng mười lần. Transformer dùng attention và bỏ RNN nên xử lý input token song song, gỡ nút thắt ở đầu vào; nhưng autoregressive model vẫn sinh từng token một trong bước decode, nên đầu ra vẫn tuần tự.",
    k: [
      "Cùng nội dung cần nhiều token hơn khoảng mười lần",
      "Chi phí và latency tính theo số token",
      "Đầu vào (prefill) song song, đầu ra (decode) vẫn tuần tự",
    ],
  },
  "ai-w2-2": {
    a: "Số parameter là chỉ số đại diện cho khả năng học của model; số token được huấn luyện đại diện cho lượng model đã học; số FLOPs đại diện cho chi phí huấn luyện. Theo Chinchilla scaling law, để compute-optimal thì số training token xấp xỉ 20 lần kích thước model, nên model 3B parameter cần khoảng 60B training token, và khi kích thước model tăng gấp đôi thì số training token cũng nên tăng gấp đôi.",
    k: [
      "Parameter: khả năng học; training token: lượng đã học",
      "FLOPs: chi phí huấn luyện",
      "Model 3B cần khoảng 60B training token (khoảng 20 lần)",
    ],
  },
  "ai-w2-3": {
    a: "Điểm tuyệt đối dao động: hai labeler có thể cho 5 và 7 với cùng một sample, thậm chí một người chấm hai lần cũng khác nhau, còn so sánh xem phản hồi nào tốt hơn thì dễ hơn. SFT giải quyết việc pre-trained model được tối ưu cho text completion chứ không phải hội thoại: finetune trên các cặp (prompt, phản hồi) chất lượng cao để model trả lời đúng kiểu, thay vì chỉ viết tiếp câu hỏi.",
    k: [
      "Chấm điểm trực tiếp không nhất quán, so sánh cặp dễ hơn",
      "SFT chuyển model từ completion sang hội thoại",
      "SFT dùng demonstration data dạng (prompt, phản hồi)",
    ],
  },
  "ai-w2-4": {
    a: "Giả thuyết thứ nhất là self-delusion: model không phân biệt được dữ liệu được đưa cho nó với thứ do chính nó sinh ra, nên một giả định sai ban đầu có thể lăn thành nhiều điều sai; giả thuyết này gắn với self-supervision. Giả thuyết thứ hai là lệch kiến thức: trong SFT, model bắt chước phản hồi của labeler dùng kiến thức mà model không có, tức là bị dạy hallucinate; giả thuyết này gắn với supervision. Hai giả thuyết bổ sung cho nhau.",
    k: [
      "Self-delusion: coi đầu ra của chính mình là sự thật (self-supervision)",
      "Lệch kiến thức giữa model và labeler trong SFT (supervision)",
    ],
  },
  "ai-w3-1": {
    a: "Perplexity thấp nhất ở văn bản model đã thấy và ghi nhớ khi training, nên perplexity thấp trên dữ liệu benchmark gợi ý data contamination: benchmark nhiều khả năng đã nằm trong training data, khiến điểm của model trên đó kém đáng tin. Mỗi ký tự 7 bit là 7/8 byte, nên BPB = 3 / (7/8), xấp xỉ 3,43, tức model biểu diễn mỗi byte gốc bằng khoảng 3,43 bit và nén được văn bản xuống dưới một nửa.",
    k: [
      "Dấu hiệu data contamination, điểm benchmark kém tin cậy",
      "BPB = 3 / (7/8), khoảng 3,43",
    ],
  },
  "ai-w3-2": {
    a: "Pass@k tính một bài là giải được nếu bất kỳ mẫu nào trong k mẫu code vượt qua toàn bộ test case, nên sinh càng nhiều mẫu càng nhiều cơ hội đúng, và pass@10 cao hơn pass@1. Semantic similarity không cần một tập reference response đầy đủ như lexical similarity vì nó so nghĩa thay vì so mặt chữ, nhưng độ tin cậy của nó phụ thuộc vào chất lượng thuật toán embedding bên dưới, và việc tính embedding có thể tốn compute.",
    k: [
      "Chỉ cần một trong k mẫu vượt hết test là tính đạt",
      "Không cần tập reference đầy đủ",
      "Phụ thuộc chất lượng thuật toán embedding",
    ],
  },
  "ai-w3-3": {
    a: "Self-bias là judge ưu ái phản hồi do chính model của nó sinh ra; first-position bias là ưu ái câu trả lời hoặc lựa chọn đứng đầu, ngược với recency bias của con người; verbosity bias là ưu ái câu trả lời dài hơn bất kể chất lượng. Spot-checking chỉ đánh giá một tập con phản hồi nên rẻ hơn, đổi lại có thể bỏ lọt lỗi và độ tin cậy của kết quả evaluation giảm khi tỉ lệ mẫu nhỏ đi.",
    k: [
      "Self-bias: ưu ái phản hồi của chính nó",
      "Ưu ái vị trí đầu và ưu ái câu trả lời dài",
      "Spot-checking: rẻ hơn nhưng có thể bỏ lọt lỗi",
    ],
  },
  "ai-w3-4": {
    a: "Bảng xếp hạng đúng nếu với mọi cặp model, model xếp cao hơn có khả năng thắng cao hơn trong một match; chất lượng của nó đo bằng việc dự đoán kết quả các match tương lai tốt đến đâu. Transitivity cho phép suy ra A hơn C từ A hơn B và B hơn C mà không cần so trực tiếp, giảm số phép so sánh cần thu thập. Nó đáng ngờ vì sở thích con người không nhất thiết bắc cầu, và các cặp được đánh giá bởi evaluator và prompt khác nhau.",
    k: [
      "Model xếp trên có khả năng thắng cao hơn, kiểm bằng dự đoán match mới",
      "Transitivity giảm số cặp phải so",
      "Sở thích không chắc bắc cầu, evaluator và prompt mỗi cặp khác nhau",
    ],
  },
  "ai-w4-1": {
    a: "Local factual consistency đánh giá đầu ra dựa trên một context đã cho, đúng nếu được context hỗ trợ, hợp với summarization hay chatbot theo chính sách công ty. Global factual consistency đối chiếu với kiến thức mở, cần cho chatbot tổng quát hay fact-checking, và khó hơn vì phải tìm nguồn đáng tin trước. SelfCheckGPT giả định rằng nếu model sinh nhiều phản hồi mâu thuẫn với nhau thì phản hồi ban đầu nhiều khả năng là hallucination.",
    k: [
      "Local: đối chiếu với context được cung cấp",
      "Global: đối chiếu với kiến thức mở, khó kiểm chứng hơn",
      "Đầu ra sinh nhiều lần mà mâu thuẫn thì nghi hallucination",
    ],
  },
  "ai-w4-2": {
    a: "Bảy trục là data privacy, data lineage (kèm bản quyền), hiệu năng, chức năng, chi phí, quyền kiểm soát (cùng truy cập và minh bạch) và on-device deployment. Hard attribute là thứ bạn không thể hoặc không thực tế để thay đổi, thường do nhà cung cấp quyết định (license, training data, kích thước) hoặc do chính sách của bạn, dùng để loại model trước. Soft attribute là thứ có thể cải thiện, như accuracy, toxicity hay factual consistency.",
    k: [
      "Privacy, lineage, hiệu năng, chức năng",
      "Chi phí, quyền kiểm soát, on-device",
      "Hard: không đổi được, dùng để loại; soft: cải thiện được",
    ],
  },
  "ai-w4-3": {
    a: "N-gram overlapping coi một mẫu đánh giá là dirty nếu một chuỗi token của nó, ví dụ 13 token, cũng có trong training data; cách này chính xác hơn nhưng tốn thời gian và chi phí vì phải so từng ví dụ với toàn bộ training data, và không làm được nếu không truy cập được dữ liệu đó. Perplexity coi điểm thấp bất thường trên dữ liệu đánh giá là dấu hiệu model đã thấy nó; kém chính xác hơn nhưng ít tốn tài nguyên hơn nhiều.",
    k: [
      "N-gram chính xác hơn, đắt hơn, cần training data",
      "Perplexity thấp bất thường: rẻ hơn nhưng kém chính xác",
    ],
  },
  "ai-w4-4": {
    a: "Theo Bảng 4-7 (ước lượng của OpenAI), phát hiện chênh lệch 3% với độ tin cậy 95% cần khoảng 1.000 mẫu; quy tắc là chênh lệch giảm 3 lần thì số mẫu tăng 10 lần. Bootstrap lấy mẫu có hoàn lại từ evaluation set nhiều lần rồi đánh giá trên mỗi bản; nếu kết quả dao động mạnh giữa các bản, ví dụ 90% so với 70%, thì pipeline chưa đáng tin và cần evaluation set lớn hơn.",
    k: [
      "Khoảng 1.000 mẫu cho chênh lệch 3%",
      "Lấy mẫu có hoàn lại nhiều lần để xem kết quả dao động",
      "Dao động mạnh thì cần evaluation set lớn hơn",
    ],
  },
  "ai-w5-1": {
    a: "System prompt và user prompt được nối thành một chuỗi theo chat template trước khi vào model, nên mức tăng hiệu năng nhiều khả năng đến từ một hoặc cả hai lý do: system prompt đứng đầu và model có thể xử lý chỉ dẫn đứng đầu tốt hơn, hoặc model đã được post-train để chú ý nhiều hơn đến system prompt. Để tránh lệch template, hãy dựng đầu vào đúng chat template của model, kiểm tra công cụ bên thứ ba dùng đúng template, và in prompt cuối cùng ra kiểm tra trước khi gửi.",
    k: [
      "Hai prompt được nối thành một prompt duy nhất theo chat template",
      "Lợi thế đến từ vị trí đứng đầu hoặc do post-train ưu tiên system prompt",
      "In prompt cuối cùng ra và đối chiếu với chat template của model",
    ],
  },
  "ai-w5-2": {
    a: "Ngoài tăng hiệu năng, tách task thành các prompt nhỏ giúp monitoring được cả đầu ra trung gian, debugging cô lập đúng bước lỗi mà không đổi hành vi các bước khác, chạy song song các bước độc lập để giảm thời gian, và viết prompt dễ hơn. Nhược điểm về cảm nhận là khi người dùng không thấy đầu ra trung gian: càng nhiều bước thì càng lâu mới thấy output token đầu tiên của bước cuối. Số truy vấn model tăng cũng có thể làm tăng chi phí.",
    k: [
      "Lợi ích: monitoring, debugging, parallelization, prompt dễ viết hơn",
      "Người dùng không thấy đầu ra trung gian nên chờ lâu mới có token đầu tiên",
    ],
  },
  "ai-w5-3": {
    a: "Công cụ thường sinh lời gọi API ẩn, có thể đội hóa đơn nhanh (mười biến thể trên 30 ví dụ đã là 300 lời gọi), và người làm công cụ có thể mắc lỗi như dùng sai template, nối token sai cách hay gõ sai trong prompt mặc định; công cụ còn có thể đổi mà không báo trước. Prompt catalog version tường minh từng prompt nên các ứng dụng có thể dùng phiên bản khác nhau, kèm metadata, tìm kiếm, và có thể báo cho chủ ứng dụng khi có bản mới; với git, ứng dụng dùng chung prompt bị buộc theo bản mới.",
    k: [
      "Lời gọi API ẩn làm chi phí tăng nhanh",
      "Công cụ có thể sai template, gõ sai hoặc đổi mà không báo",
      "Catalog cho mỗi ứng dụng chọn phiên bản prompt riêng và có metadata",
    ],
  },
  "ai-w5-4": {
    a: "Instruction hierarchy xếp ưu tiên system prompt, rồi user prompt, đầu ra model, và cuối cùng là tool output. Indirect injection thường đến qua tool output (email, trang web, dữ liệu truy xuất), vốn ưu tiên thấp nhất, nên chỉ dẫn cài trong đó bị chỉ dẫn cấp trên lấn át. Ở cấp system: chỉ chạy code sinh ra trong máy ảo cô lập, yêu cầu con người phê duyệt trước khi chạy lệnh có tác động như truy vấn chứa DELETE, DROP hay UPDATE, định nghĩa chủ đề ngoài phạm vi, đặt guardrail đầu vào và đầu ra, và theo dõi pattern sử dụng bất thường.",
    k: [
      "Tool output có ưu tiên thấp nhất nên chỉ dẫn cài trong đó bị lấn át",
      "Chạy code trong máy ảo cô lập",
      "Con người duyệt lệnh thay đổi database; thêm guardrail đầu vào và đầu ra",
    ],
  },
  "ai-w6-1": {
    a: "Retriever lấy thông tin từ các nguồn bộ nhớ bên ngoài, với hai chức năng là indexing (xử lý dữ liệu để về sau truy xuất nhanh) và querying (lấy dữ liệu liên quan đến một truy vấn). Generator sinh phản hồi dựa trên thông tin đã truy xuất. Vẫn cần RAG vì lượng dữ liệu tăng theo thời gian nên luôn có ứng dụng cần nhiều hơn context hiện có; model xử lý được context dài chưa chắc dùng nó tốt, càng dài càng dễ tập trung sai chỗ; và mỗi token thêm vào tốn chi phí, có thể tăng latency.",
    k: [
      "Retriever truy xuất (indexing và querying), generator sinh phản hồi",
      "Dữ liệu chỉ tăng nên luôn có nhu cầu vượt quá context length",
      "Context dài tốn chi phí, latency và model có thể dùng nó kém",
    ],
  },
  "ai-w6-2": {
    a: "TF chỉ đếm số lần một term xuất hiện trong document, nên coi mọi term quan trọng như nhau. IDF giảm trọng số của term xuất hiện ở nhiều document, ví dụ for hay at, và tăng trọng số cho term hiếm, giàu thông tin như vietnamese hay recipes; độ quan trọng tỉ lệ nghịch với số document chứa term. k-NN tính độ tương đồng của truy vấn với mọi vector nên cho kết quả chính xác nhưng tốn tính toán và chậm, chỉ nên dùng cho tập dữ liệu nhỏ; tập lớn thì dùng ANN.",
    k: [
      "IDF hạ trọng số term xuất hiện trong nhiều document",
      "k-NN chính xác nhưng chậm, chỉ hợp tập dữ liệu nhỏ",
      "Tập lớn dùng approximate nearest neighbor (ANN)",
    ],
  },
  "ai-w6-3": {
    a: "Điểm RRF là 1/(60+1) + 1/(60+2), xấp xỉ 0,0164 + 0,0161 = 0,0325. Context precision là tỉ lệ document được truy xuất thực sự liên quan, nên chỉ cần so các document trả về với truy vấn, việc AI judge làm được. Context recall là tỉ lệ document liên quan đã được truy xuất, nên phải gán nhãn mức liên quan của mọi document trong cơ sở dữ liệu cho truy vấn đó mới biết mẫu số; vì vậy một số framework chỉ hỗ trợ precision trong production.",
    k: [
      "RRF = 1/61 + 1/62, khoảng 0,0325",
      "Precision chỉ cần xét các document được trả về",
      "Recall cần gán nhãn toàn bộ document trong cơ sở dữ liệu",
    ],
  },
  "ai-w6-4": {
    a: "Được: context chứa được gấp đôi số chunk, thông tin đa dạng hơn nên model có thể trả lời tốt hơn. Mất: chunk nhỏ có thể làm rơi thông tin quan trọng, ví dụ nửa sau của document không còn nhắc tên chủ đề nên không được truy xuất; phải index, sinh và lưu gấp đôi số embedding vector, tăng overhead tính toán; và không gian vector search lớn gấp đôi có thể làm truy vấn chậm đi.",
    k: [
      "Được nhiều chunk và thông tin đa dạng hơn trong context",
      "Có nguy cơ mất thông tin quan trọng của document",
      "Gấp đôi embedding phải sinh, lưu và tìm kiếm, truy vấn có thể chậm hơn",
    ],
  },
  "ai-w7-1": {
    a: "Read-only action cho phép agent nhận thức môi trường, tức đọc dữ liệu, như lấy một bảng, đọc email, xem số dư. Write action cho phép tác động và thay đổi môi trường, như sửa hay xóa bảng, trả lời email, chuyển khoản, nên thất bại gây hậu quả nặng hơn và cần các biện pháp bảo mật. Độ chính xác từng bước cao vẫn chưa đủ vì lỗi cộng dồn qua nhiều bước: 95% mỗi bước chỉ còn khoảng 60% sau 10 bước và 0,6% sau 100 bước.",
    k: [
      "Read-only chỉ đọc, write action thay đổi môi trường",
      "Write action cần tin cậy và bảo mật vì hậu quả lớn",
      "Lỗi cộng dồn: 95% mỗi bước còn 60% sau 10 bước",
    ],
  },
  "ai-w7-2": {
    a: "Nếu gộp, model có thể đưa ra plan rất dài không đạt mục tiêu mà agent vẫn chạy hàng giờ, lãng phí thời gian và tiền API. Tách ra thì plan được validate (heuristic như loại hành động không hợp lệ hoặc quá nhiều bước, hay AI judge) rồi mới thực thi. Plan bằng ngôn ngữ tự nhiên vững hơn khi tool API đổi tên, tái dùng được và ít hallucinate hơn, nhưng cần một translator dịch từng hành động thành lệnh thực thi.",
    k: [
      "Validate plan trước để tránh thực thi vô ích, tốn kém",
      "Ngôn ngữ tự nhiên bền trước thay đổi tool API",
      "Cái giá là cần translator sang lệnh thực thi",
    ],
  },
  "ai-w7-3": {
    a: "Công cụ không hợp lệ: plan gọi bing_search trong khi kho không có. Công cụ hợp lệ nhưng tham số không hợp lệ: gọi lbs_to_kg với hai tham số trong khi chỉ cần lbs. Công cụ hợp lệ nhưng giá trị sai: dùng lbs bằng 100 thay vì 120. Reflection tương đối dễ cài và cải thiện hiệu năng tốt đến bất ngờ, nhưng thought, observation và ví dụ định dạng tốn nhiều token, làm tăng chi phí, latency và chiếm chỗ trong context.",
    k: [
      "Ba dạng: công cụ không hợp lệ, tham số không hợp lệ, giá trị sai",
      "Reflection cải thiện hiệu năng và khá dễ cài",
      "Đổi lại tốn token, chi phí, latency và context",
    ],
  },
  "ai-w7-4": {
    a: "Internal knowledge là kiến thức model giữ từ dữ liệu huấn luyện, chỉ đổi khi model được cập nhật và dùng được ở mọi truy vấn. Short-term memory là context, truy cập nhanh, dung lượng có hạn, không tồn tại qua các task. Long-term memory là nguồn bên ngoài truy cập qua retrieval, duy trì qua các task và xóa được mà không cần cập nhật model. Nếu dành 30% context cho thông tin truy xuất thì short-term memory tối đa 70% giới hạn context, phần tràn chuyển sang long-term memory.",
    k: [
      "Internal knowledge, short-term (context), long-term (nguồn ngoài)",
      "Khác nhau ở độ bền qua task, dung lượng và cách cập nhật",
      "Short-term tối đa 70% context, phần tràn sang long-term",
    ],
  },
  "ai-w8-1": {
    a: "Rủi ro là finetune để cải thiện một task có thể làm giảm hiệu năng ở task khác: finetune trên dữ liệu đổi đơn hàng khiến model làm việc đó tốt hơn nhưng gợi ý sản phẩm và phản hồi chung kém đi. Cách xử lý: finetune trên dữ liệu của tất cả loại truy vấn bạn quan tâm; nếu một model không làm tốt được mọi task thì dùng model riêng cho từng task; muốn gộp lại cho dễ serving thì cân nhắc merge các model đó.",
    k: [
      "Finetune một task có thể làm giảm hiệu năng task khác",
      "Finetune trên dữ liệu của mọi loại truy vấn",
      "Hoặc dùng model riêng, sau đó có thể merge",
    ],
  },
  "ai-w8-2": {
    a: "Trả lời sai số album là lỗi thông tin, có thể do cut-off date trước khi album ra mắt, nên dùng RAG để cấp nguồn thông tin cập nhật. HTML không compile được là lỗi hành vi, có thể do model tiếp xúc chưa đủ HTML khi huấn luyện, nên finetune thêm trên nhiều code HTML. Nếu có cả hai, bắt đầu với RAG vì dễ hơn: không phải tuyển chọn training data hay host model finetune, và nên bắt đầu bằng giải pháp term-based đơn giản.",
    k: [
      "Lỗi thông tin (sai, lỗi thời) thì dùng RAG",
      "Lỗi hành vi (sai định dạng) thì finetune",
      "Có cả hai thì làm RAG trước vì dễ hơn",
    ],
  },
  "ai-w8-3": {
    a: "Cần 13 tỷ × 3 × 2 byte = 78 GB. Nhân 3 vì mỗi trainable parameter cần một giá trị gradient cộng hai giá trị optimizer state mà Adam lưu; SGD thuần không có state và momentum chỉ lưu một. Con số này chưa gồm 26 GB weight và bộ nhớ activation. Nếu chỉ có 1 tỷ trainable parameter thì phần gradient và state chỉ còn 6 GB, đó là động lực của việc giảm số trainable parameter trong PEFT.",
    k: [
      "13B × 3 × 2 byte = 78 GB",
      "Ba giá trị: một gradient và hai state của Adam",
      "Giảm trainable parameter thì giảm mạnh bộ nhớ, là động lực của PEFT",
    ],
  },
  "ai-w8-4": {
    a: "BF16 và FP16 cùng 16 bit, nhưng BF16 dành nhiều bit cho range và ít bit cho precision hơn, nên biểu diễn được giá trị lớn vượt miền FP16 song kém chính xác hơn. QAT mô phỏng hành vi precision thấp trong lúc training để model cho chất lượng cao khi inference, nhưng không giảm thời gian training vì vẫn tính ở precision cao. Training trực tiếp ở precision thấp có thể đạt cả hai: chất lượng khi inference và giảm thời gian, chi phí training, song khó làm hơn.",
    k: [
      "BF16 có range rộng hơn, precision thấp hơn FP16",
      "QAT chỉ nhằm chất lượng khi inference ở precision thấp",
      "Training ở precision thấp còn giảm chi phí nhưng khó hơn",
    ],
  },
  "ai-w9-1": {
    a: "Không có ngưỡng rõ ràng, nhưng nhìn chung một kỹ thuật được coi là parameter-efficient khi đạt hiệu năng gần full finetuning mà dùng ít hơn vài bậc độ lớn trainable parameter. Soft prompt khác hard prompt ở chỗ: hard prompt gồm token rời rạc con người đọc được, còn soft prompt là vector liên tục giống embedding, con người không đọc được; hard prompt tĩnh, không huấn luyện được, còn soft prompt được tối ưu bằng backpropagation cho task cụ thể.",
    k: [
      "Hiệu năng gần full finetuning với ít hơn nhiều bậc trainable parameter",
      "Soft prompt là vector liên tục, người không đọc được",
      "Soft prompt huấn luyện được bằng backpropagation",
    ],
  },
  "ai-w9-2": {
    a: "Merge A và B vào W trước khi serving khi chỉ phục vụ một model LoRA: không thêm latency. Giữ tách khi multi-LoRA serving, nhiều adapter chung một base model: tốn thêm latency lúc inference nhưng giảm mạnh dung lượng lưu trữ và đổi task nhanh vì chỉ nạp adapter. LoRA nhìn chung không mạnh bằng full finetuning và phải sửa phần cài đặt model. QLoRA tiết kiệm bộ nhớ nhưng NF4 tốn kém, quantize rồi dequantize có thể làm training lâu hơn.",
    k: [
      "Một model LoRA thì merge, không thêm latency",
      "Multi-LoRA thì giữ tách: ít lưu trữ, đổi task nhanh",
      "LoRA thua full finetuning; QLoRA có thể làm training chậm hơn",
    ],
  },
  "ai-w9-3": {
    a: "Linear combination hiệu quả nhất khi các model được finetune trên cùng một base model. Task vector, còn gọi là delta parameter, là model đã finetune trừ đi base model, nắm cốt lõi của task; cộng hai task vector để gộp năng lực, trừ để giảm bớt. Phần lớn thay đổi khi finetuning là nhỏ và dư thừa, không hại một model đơn lẻ nhưng có thể gây nhiễu task khác trong model merge, nên TIES và DARE cắt tỉa trước; càng nhiều model thì càng quan trọng.",
    k: [
      "Tốt nhất với các model finetune từ cùng base model",
      "Task vector là model finetune trừ base model",
      "Prune parameter dư thừa để tránh nhiễu giữa các task",
    ],
  },
  "ai-w9-4": {
    a: "Training loss vẫn giảm nhưng validation loss tăng nghĩa là model đang overfitting với training data, nên thử giảm số epoch; nếu cả hai còn giảm đều thì thêm epoch và dữ liệu có thể còn lợi. Đường loss dao động mạnh nhiều khả năng do learning rate quá lớn, hãy giảm nó; nếu loss ổn định nhưng giảm quá chậm thì tăng learning rate lên mức cao nhất mà đường loss vẫn ổn định.",
    k: [
      "Validation loss tăng là overfitting, giảm số epoch",
      "Loss dao động mạnh thì giảm learning rate",
      "Loss ổn nhưng chậm thì tăng learning rate",
    ],
  },
  "ai-w10-1": {
    a: "Sáu đặc tính là liên quan, khớp với yêu cầu của task, nhất quán, đúng định dạng, đủ duy nhất và tuân thủ. Về tỉ lệ trộn, Meta làm thí nghiệm kiểu scaling law: với mỗi data mix ứng viên, họ train vài model nhỏ trên tỉ lệ đó, dùng kết quả để dự đoán hiệu năng của model lớn, rồi chọn tỉ lệ được ước đoán tốt nhất. Một cách đơn giản hơn mà sách nêu là chọn tỉ lệ phản ánh đúng việc sử dụng ứng dụng ngoài thực tế.",
    k: [
      "Liên quan, aligned, nhất quán, đúng định dạng, đủ duy nhất, tuân thủ",
      "Train model nhỏ trên mỗi data mix ứng viên để dự đoán hiệu năng model lớn",
    ],
  },
  "ai-w10-2": {
    a: "Với vài trăm đến vài nghìn ví dụ, PEFT như LoRA có thể hiệu quả nhất, và nên dùng model tiên tiến hơn; nếu có rất nhiều dữ liệu thì dùng full finetuning với model nhỏ hơn. Để biết thêm dữ liệu có đáng không, finetune trên các tập con như 25%, 50%, 100% rồi vẽ hiệu năng theo kích thước dataset: độ dốc còn lớn thì gấp đôi dữ liệu hứa hẹn cải thiện đáng kể, đi ngang thì chỉ được chút ít.",
    k: [
      "PEFT (ví dụ LoRA) trên model tiên tiến hơn khi ít dữ liệu",
      "Finetune trên các tập con 25%, 50%, 100% và vẽ đường cong",
      "Đường cong đi ngang nghĩa là gấp đôi dữ liệu lợi ít",
    ],
  },
  "ai-w10-3": {
    a: "Model collapse là suy giảm không đảo ngược khi train đệ quy trên dữ liệu AI sinh: một giải thích khả dĩ là model sinh sự kiện xác suất cao nhiều hơn và sự kiện hiếm ít hơn, qua nhiều vòng thì quên dần các sự kiện hiếm. Các nghiên cứu cho thấy trộn dữ liệu tổng hợp với dữ liệu thật có thể tránh được. Reverse instruction lấy nội dung dài, chất lượng cao có sẵn rồi cho AI sinh prompt tương ứng, nên response là nội dung thật và tránh được hallucination do AI sinh trong response.",
    k: [
      "Sự kiện phổ biến bị đại diện quá mức, sự kiện hiếm bị quên dần",
      "Trộn dữ liệu tổng hợp với dữ liệu thật",
      "Response là nội dung chất lượng cao có sẵn, AI chỉ sinh instruction",
    ],
  },
  "ai-w10-4": {
    a: "Trùng lặp làm lệch phân phối và đưa bias vào model, gây test set contamination khi bản trùng rơi vào cả tập train lẫn test, và lãng phí compute; một nghiên cứu cho thấy lặp 0.1% dữ liệu 100 lần làm model 800M tham số tụt xuống ngang model 400M. So từng cặp thì tốn kém với dataset lớn, nên có thể hashing ví dụ vào bucket rồi chỉ so trong cùng bucket (MinHash, Bloom filter), hoặc giảm chiều dữ liệu trước rồi mới so.",
    k: [
      "Lệch phân phối, bias và test set contamination",
      "Hashing vào bucket như MinHash hoặc Bloom filter",
      "Giảm chiều dữ liệu trước khi so từng cặp",
    ],
  },
  "ai-w11-1": {
    a: "Decode sinh từng output token một, mỗi bước phải nạp các ma trận lớn như model weight từ bộ nhớ vào đơn vị tính toán, nên tốc độ bị chặn bởi tốc độ truyền dữ liệu chứ không phải lượng phép tính; prefill xử lý input token song song nên là compute-bound. Goodput chỉ đếm request thỏa SLO, vì vậy dịch vụ này có goodput 30 request mỗi phút dù hoàn thành 100.",
    k: [
      "Mỗi bước decode phải nạp weight lớn, bị chặn bởi memory bandwidth",
      "Goodput là 30 request mỗi phút vì chỉ tính request đạt SLO",
    ],
  },
  "ai-w11-2": {
    a: "CPU DRAM có bandwidth thấp nhất, khoảng 25 đến 50 GB/s, dung lượng từ vài chục GB đến hơn một TB. HBM của GPU nằm gần chip, khoảng 256 GB/s đến hơn 1,5 TB/s, GPU tiêu dùng có khoảng 24 đến 80 GB. SRAM on-chip nhanh nhất, thường trên 10 TB/s nhưng rất nhỏ, khoảng 40 MB trở xuống. Workload memory-bound nên chọn chip có bandwidth cao hơn và nhiều bộ nhớ hơn, còn compute-bound thì tìm thêm FLOP/s.",
    k: [
      "DRAM chậm và lớn, HBM ở giữa, SRAM rất nhanh nhưng rất nhỏ",
      "Memory-bound cần bandwidth cao và nhiều bộ nhớ hơn",
    ],
  },
  "ai-w11-3": {
    a: "Xác minh một chuỗi token song song hóa được nên nhanh hơn sinh tuần tự; nhiều token dễ đoán nên một draft model nhỏ, nhanh có thể đoán đúng với tỉ lệ chấp nhận cao; và decode vốn bandwidth-bound nên thường còn FLOP rảnh để xác minh. KV cache tỉ lệ với batch size, độ dài chuỗi, số transformer layer, model dimension và số byte mỗi giá trị, nhân hai cho key và value, nên context dài và batch lớn làm nó phình nhanh.",
    k: [
      "Xác minh chạy song song, nhanh hơn sinh tuần tự",
      "Token dễ đoán được draft model nhỏ đoán đúng, tận dụng FLOP rảnh",
      "KV cache tăng theo batch size, độ dài chuỗi, số layer, model dimension, precision",
    ],
  },
  "ai-w11-4": {
    a: "Ở batching ngây thơ, mọi request trong batch phải xong mới được trả, nên một phản hồi 10 token phải chờ phản hồi 1.000 token. Continuous batching trả ngay phản hồi nào đã hoàn thành rồi đưa request mới vào chỗ trống, giữ batch đầy mà không để request ngắn bị giữ chân. Với đầu vào thường dài và ưu tiên TTFT, công việc prefill nặng nên tỉ lệ prefill trên decode instance có thể từ 2:1 đến 4:1.",
    k: [
      "Request ngắn không còn phải chờ request dài trong cùng batch",
      "Request mới được đưa vào ngay chỗ trống trong batch",
      "Đầu vào dài, ưu tiên TTFT thì prefill trên decode khoảng 2:1 đến 4:1",
    ],
  },
  "ai-w12-1": {
    a: "Dùng công cụ phát hiện dữ liệu nhạy cảm ở input guardrail, rồi chặn cả truy vấn hoặc mask số điện thoại bằng placeholder như [PHONE NUMBER]; nếu phản hồi chứa placeholder thì dùng PII reverse dictionary để unmask. Retry song song là gửi cùng truy vấn cho model hai lần một lúc rồi chọn phản hồi tốt hơn: tốn thêm lời gọi API dư thừa, đổi lại người dùng không phải chịu latency gấp đôi như khi chờ lỗi rồi mới retry.",
    k: [
      "Mask PII bằng placeholder rồi unmask bằng reverse dictionary, hoặc chặn truy vấn",
      "Retry song song tốn thêm lời gọi API để giữ latency thấp",
    ],
  },
  "ai-w12-2": {
    a: "Chính sách đổi trả phụ thuộc hạng thành viên, nên hệ thống truy xuất thông tin của người dùng X rồi sinh câu trả lời chứa thông tin đó. Nếu hệ thống nhầm đây là câu hỏi chung và cache lại, người dùng Y hỏi cùng câu sẽ nhận kết quả đã cache và thấy thông tin của X. Semantic cache đáng làm khi cache hit rate cao, tức phần đáng kể truy vấn trả lời được từ cache, sau khi đã đánh giá rủi ro về hiệu quả, chi phí và hiệu năng.",
    k: [
      "Câu trả lời riêng của X bị cache như câu hỏi chung và trả cho Y",
      "Chỉ đáng khi hit rate cao và đã đánh giá rủi ro, chi phí",
    ],
  },
  "ai-w12-3": {
    a: "Metric là số đo tổng hợp, báo cho bạn có gì đó sai và cho thấy cơ hội cải thiện. Log là bản ghi sự kiện chỉ ghi thêm, giúp biết chuyện gì đã xảy ra quanh thời điểm đó. Trace liên kết các sự kiện của một request thành dòng thời gian, chỉ ra bước nào sai, mất bao lâu, tốn bao nhiêu. Ba loại drift: system prompt thay đổi mà bạn không biết, người dùng điều chỉnh hành vi theo thời gian, và model phía sau API được cập nhật mà không được công bố.",
    k: [
      "Metric báo có lỗi, log cho biết chuyện gì xảy ra",
      "Trace chỉ ra bước nào sai cùng thời gian và chi phí",
      "Drift từ system prompt, hành vi người dùng và model bên dưới",
    ],
  },
  "ai-w12-4": {
    a: "Chỉnh sửa của người dùng là tín hiệu rất mạnh rằng phần bị sửa chưa đúng, và tạo ra một ví dụ preference data: truy vấn, phản hồi đã sửa là bên thắng, phản hồi gốc là bên thua, dùng được cho preference finetuning. Degenerate feedback loop xảy ra khi dự đoán ảnh hưởng đến feedback rồi feedback lại ảnh hưởng đến model kế tiếp: ví dụ video xếp cao hơn một chút được bấm nhiều hơn nên càng được đẩy lên, khuếch đại bias ban đầu.",
    k: [
      "Cặp preference: bản đã sửa thắng, bản gốc thua",
      "Dự đoán ảnh hưởng feedback, feedback lại huấn luyện model, bias bị khuếch đại",
    ],
  },
};
