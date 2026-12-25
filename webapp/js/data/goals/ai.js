import { n } from "./node.js";

export const ai = {
  id: "ai",
  title: "AI Engineering",
  kind: "Làm chủ",
  tone: "violet",
  desc: "Đi từ hiểu foundation model đến tự xây, đo và vận hành một ứng dụng trên nó, theo thứ tự năng lực bạn cần khi làm sản phẩm thật.",
  outcome: "Tự xây, đánh giá và vận hành được một ứng dụng dựa trên foundation model: chọn model, viết prompt, làm RAG hoặc agent, biết khi nào finetune và giữ chi phí, độ trễ trong tầm kiểm soát.",
  sections: [
    {
      id: "nen",
      title: "Nền móng về model",
      nodes: [
        n("start", "Chọn bài toán đáng làm", "Điều gì cho biết một use case đáng xây, và vai trò của AI cùng con người trong đó nên là gì?", {
          docs: ["aie-01"],
          weeks: ["ai-engineering:ai-w1"],
        }),
        n("fm", "Model học từ đâu và được căn chỉnh ra sao", "Dữ liệu huấn luyện, kiến trúc và post-training ảnh hưởng gì đến hành vi bạn thấy khi dùng model?", {
          docs: ["aie-02"],
          more: ["aie-01"],
          weeks: ["ai-engineering:ai-w2"],
        }),
        n("sample", "Sampling và đầu ra có cấu trúc", "Khi nào nên chỉnh temperature, top-p, điều kiện dừng, và làm sao để đầu ra đúng định dạng?", {
          docs: ["aie-02"],
          weeks: ["ai-engineering:ai-w2"],
        }),
      ],
    },
    {
      id: "do",
      title: "Đo trước khi xây",
      note: "Có tiêu chí và bộ đánh giá riêng trước khi chỉnh bất cứ thứ gì.",
      nodes: [
        n("metric", "Phương pháp đánh giá", "Exact evaluation, độ tương đồng và AI judge khác nhau ở đâu, mỗi cái tin được tới mức nào?", {
          docs: ["aie-03"],
          weeks: ["ai-engineering:ai-w3"],
        }),
        n("pipeline", "Pipeline đánh giá của riêng bạn", "Làm sao biến “trả lời tốt” thành tiêu chí, rubric và bộ dữ liệu đủ tin để ra quyết định?", {
          docs: ["aie-04"],
          weeks: ["ai-engineering:ai-w4"],
          more: ["aie-03"],
        }),
        n("choose", "Chọn model", "Chọn model API hay tự host dựa trên những trục nào, và vì sao leaderboard công khai không đủ?", {
          docs: ["aie-04"],
          weeks: ["ai-engineering:ai-w4"],
        }),
      ],
    },
    {
      id: "prompt",
      title: "Điều khiển bằng prompt",
      nodes: [
        n("write", "Viết và quản lý prompt", "Làm sao viết chỉ dẫn rõ, chia nhỏ task và version prompt để sửa mà không đoán mò?", {
          docs: ["aie-05"],
          weeks: ["ai-engineering:ai-w5"],
        }),
        n("defend", "Phòng thủ prompt attack", "Ứng dụng của bạn hở ở đâu trước injection và rò rỉ, và lớp phòng thủ nào đặt ở cấp hệ thống?", {
          docs: ["aie-05"],
          weeks: ["ai-engineering:ai-w5"],
          more: ["aie-10"],
        }),
      ],
    },
    {
      id: "context",
      title: "Đưa dữ liệu và công cụ vào",
      nodes: [
        n("rag", "Retrieval và RAG", "Term-based, embedding, hybrid và chunking được chọn thế nào, đo chất lượng truy xuất ra sao?", {
          docs: ["aie-06"],
          weeks: ["ai-engineering:ai-w6"],
        }),
        n("agent", "Agent, công cụ và lập kế hoạch", "Khi nào cần agent thay cho pipeline cố định, và nó thường hỏng theo những cách nào?", {
          docs: ["aie-06"],
          weeks: ["ai-engineering:ai-w7"],
        }),
        n("memory", "Memory cho hội thoại dài", "Thông tin nào nên ở context, nào ở bộ nhớ ngoài, và xử lý mâu thuẫn ra sao?", {
          docs: ["aie-06"],
          weeks: ["ai-engineering:ai-w7"],
          opt: true,
        }),
      ],
    },
    {
      id: "tune",
      title: "Khi prompt không đủ",
      note: "Chỉ đổi weight khi số đo cho thấy cần.",
      nodes: [
        n("when", "Finetune hay không", "Lỗi nào là lỗi thông tin, lỗi nào là lỗi hành vi, và finetuning kéo theo chi phí gì?", {
          docs: ["aie-07"],
          weeks: ["ai-engineering:ai-w8"],
        }),
        n("lora", "Bộ nhớ, quantization và LoRA", "Ước lượng bộ nhớ finetuning thế nào, và PEFT giúp bạn chạy được trên phần cứng nhỏ ra sao?", {
          docs: ["aie-07"],
          weeks: ["ai-engineering:ai-w8", "ai-engineering:ai-w9"],
          opt: true,
        }),
        n("data", "Dataset engineering", "Dữ liệu huấn luyện đạt chất lượng, độ phủ và số lượng được kiểm bằng cách nào, kể cả dữ liệu tổng hợp?", {
          docs: ["aie-08"],
          weeks: ["ai-engineering:ai-w10"],
        }),
      ],
    },
    {
      id: "ship",
      title: "Đưa vào production",
      nodes: [
        n("infer", "Độ trễ và chi phí inference", "TTFT, TPOT, throughput nói gì, và kỹ thuật nào đáng thử trước khi mua thêm phần cứng?", {
          docs: ["aie-09"],
          weeks: ["ai-engineering:ai-w11"],
        }),
        n("serveadv", "Tối ưu khi tự host", "Batching, speculative decoding, KV cache và parallelism giải từng nút thắt nào?", {
          docs: ["aie-09"],
          weeks: ["ai-engineering:ai-w11"],
          opt: true,
        }),
        n("arch", "Kiến trúc: guardrail, router, cache", "Thêm thành phần nào vào kiến trúc, theo thứ tự nào, và mỗi thành phần mang thêm rủi ro gì?", {
          docs: ["aie-10"],
          weeks: ["ai-engineering:ai-w12"],
        }),
        n("observe", "Observability", "Cần log, trace và metric gì để biết hỏng ở bước nào trước khi người dùng báo?", {
          docs: ["aie-10"],
          weeks: ["ai-engineering:ai-w12"],
        }),
        n("feedback", "Vòng phản hồi người dùng", "Thu tín hiệu nào từ người dùng, đọc nó ra sao để không tự khuếch đại thiên lệch?", {
          docs: ["aie-10"],
          weeks: ["ai-engineering:ai-w12"],
          more: ["aie-08"],
        }),
      ],
    },
  ],
  finish: [
    { label: "Phỏng vấn: AI Engineering", href: "#/interview", field: "ai-engineering" },
    { label: "Trắc nghiệm: AI Engineering", href: "#/quiz", field: "ai-engineering" },
  ],
};
