// Con đường học — tầng bao trên các lĩnh vực. Lĩnh vực vẫn là đơn vị dữ liệu và
// tiến độ (field/id/localStorage không đổi); con đường chỉ trả lời "học theo thứ
// tự nào" và "cái này thuộc nghề gì". Thứ tự `fields` là thứ tự học khuyến nghị.
//
// Lộ trình Senior Java là TRỤC XUYÊN SUỐT (SPINE), đi qua bốn con đường theo
// thời gian — không xếp ngang hàng con đường. check-data.mjs (P1) kiểm mọi lĩnh
// vực xuất hiện đúng một lần trong PATHS ∪ SPINE.
// Con đường có crossLinks: true (capstone) được link tài liệu mọi con đường — xem #3b.

export const PATHS = {
  kubernetes: {
    label: "Kubernetes & Cloud",
    icon: "☸️",
    desc: "Từ container tới ba chứng chỉ CNCF: giáo trình CKAD → CKA → CKS, ba cuốn sách đọc nền và đọc sâu, thực hành theo buổi, ngân hàng đề và thi thử.",
    fields: ["kubernetes"],
    foundation: [],
  },
  java: {
    label: "Java Backend",
    icon: "☕",
    desc: "Một nghề, mười hai chặng: Spring cơ bản → Java hiện đại → dùng ngôn ngữ cho đúng (API, generics, equals/hashCode, exception) → xuống dưới nắp JVM (bytecode, JMM, build, container) → đào sâu HotSpot (bytecode, class loading, JIT, GC, JMM, công cụ chẩn đoán) → nền concurrency cổ điển (thread safety, lock, AQS, JMM) → đo và tối ưu trên cloud (GC, JIT, observability, profiling) → persistence (ánh xạ, persistence context, transaction, fetch) → khả năng mở rộng trên Tomcat → concurrency sau Loom → bảo mật. Lập trình hệ thống là nền tuỳ chọn cho ai muốn hiểu tới tầng kernel.",
    fields: ["spring-start", "modern-java", "effective-java", "wgjd", "under-hood", "jcip", "ocnj", "jpa", "java", "modern-concurrency", "spring-security", "cloud-native-spring"],
    foundation: ["sysprog"],
  },
  data: {
    label: "Data & Distributed",
    icon: "🗄️",
    desc: "Ba chặng: lý thuyết hệ dữ liệu phân tán (DDIA) → một CSDL thật từ bên trong (PostgreSQL: MVCC, vacuum, WAL, lock, planner, index) → một hệ stream để chạm tay (Kafka): replication, sharding, transaction, exactly-once, stream.",
    fields: ["ddia", "pg-internals", "kafka"],
    foundation: [],
  },
  devops: {
    label: "DevOps & Delivery",
    icon: "🚀",
    desc: "Đưa phần mềm tới người dùng một cách lặp lại được: infrastructure as code, orchestration, CI/CD, nhiều môi trường, networking, bảo mật, dữ liệu và monitoring. Là nền cho giai đoạn 2 của Lộ trình Senior Java.",
    fields: ["devops"],
    foundation: [],
  },
  architecture: {
    label: "Kiến trúc & Thiết kế",
    icon: "🏛️",
    desc: "Hai chặng: chia hệ thống theo nghiệp vụ (Learning Domain-Driven Design), rồi chọn và hiện thực kiểu kiến trúc bằng Spring (Software Architecture with Spring).",
    fields: ["ddd", "sa-spring"],
    foundation: [],
  },
  ai: {
    label: "AI Engineering",
    icon: "🤖",
    desc: "Xây ứng dụng trên foundation model: đánh giá trước, rồi prompt, RAG, agent, finetuning và tối ưu inference. Là nền cho module Generative AI của ma trận năng lực.",
    fields: ["ai-engineering"],
    foundation: [],
  },
  project: {
    label: "Dự án thực chiến",
    icon: "🛒",
    desc: "Ráp mọi thứ đã học vào một hệ thống chạy thật: FlashSale đi qua Java/Spring, PostgreSQL, Redis, Kafka, Kubernetes và bảo mật, kết thúc bằng hồ sơ kiến trúc — nên được trỏ tới tài liệu của mọi con đường.",
    fields: ["flashsale"],
    foundation: [],
    // Capstone: track của con đường này được link #/docs của MỌI lĩnh vực
    // (bất biến #3b), giống ngoại lệ của trục Senior Java.
    crossLinks: true,
  },
};

export const PATH_ORDER = ["kubernetes", "java", "data", "devops", "architecture", "ai", "project"];

export const SPINE = {
  field: "senior-java",
  label: "Trục xuyên suốt",
  desc: "Kế hoạch 24 tháng đi qua bốn con đường: mỗi giai đoạn mượn một con đường làm nội dung, còn ma trận năng lực đo bạn đang ở đâu.",
  stages: [
    { track: "sj-gd1", path: "java" },
    { track: "sj-gd2", path: "devops" },
    { track: "sj-gd3", path: "kubernetes" },
    { track: "sj-gd4", path: "data" },
  ],
};

// Module ma trận năng lực → con đường (null = không thuộc con đường nào trong app).
export const MATRIX_PATHS = {
  "sj-m1": "java",
  "sj-m2": "java",
  "sj-m3": "data",
  "sj-m4": "data",
  "sj-m5": "kubernetes",
  "sj-m6": "ai",
};

// Con đường chứa một lĩnh vực (kể cả nền tuỳ chọn); null cho trục Senior Java.
export function pathOfField(fieldId) {
  for (const [id, p] of Object.entries(PATHS)) {
    if (p.fields.includes(fieldId) || p.foundation.includes(fieldId)) return id;
  }
  return null;
}

// Vị trí của lĩnh vực trong con đường: { path, index, total, isFoundation, prev, next }
export function positionOfField(fieldId) {
  const pid = pathOfField(fieldId);
  if (!pid) return null;
  const p = PATHS[pid];
  const idx = p.fields.indexOf(fieldId);
  if (idx < 0) return { path: pid, index: null, total: p.fields.length, isFoundation: true, prev: null, next: p.fields[0] ?? null };
  return { path: pid, index: idx, total: p.fields.length, isFoundation: false, prev: p.fields[idx - 1] ?? null, next: p.fields[idx + 1] ?? null };
}
