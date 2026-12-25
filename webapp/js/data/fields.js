// Khai báo các lĩnh vực học của DevPrep — nguồn sự thật duy nhất.
// Thêm một lĩnh vực hoặc mở thêm module cho lĩnh vực: chỉ sửa file này.
//
// `source` là thư mục nguồn của lĩnh vực dưới sources/ (và dưới content/ sau khi
// build), dạng "<nhóm>/<nguồn>" với nhóm ∈ SOURCE_GROUPS. Riêng kubernetes chiếm cả
// nhóm vì gồm nhiều nguồn. Mọi docs[].file của lĩnh vực phải nằm trong thư mục này
// (bất biến #2c); đổi chỗ một nguồn = dời thư mục + sửa `source` + sửa docs[].file.
//
// `modules` quyết định sidebar hiện những mục nào. Chỉ khai một module khi
// lĩnh vực đó ĐÃ có dữ liệu tương ứng — check-data.mjs sẽ báo lỗi nếu không.

export const FIELDS = {
  kubernetes: {
    label: "Kubernetes & Chứng chỉ",
    source: "kubernetes",
    icon: "☸️",
    short: "K8s",
    unit: "Ch.",
    desc: "Luyện thi CKAD, CKA, CKS: giáo trình theo tuần, tra cứu kubectl, flashcards, trắc nghiệm, thi thử trắc nghiệm; phần làm bằng tay (chương trình theo buổi, đề mock, ngân hàng 532 bài kiểu đề thi) nằm ở mục Thực hành — kèm năm bản dịch Kubernetes in Action, CKAD Study Guide, CKA Study Guide, CKS Study Guide và Kubernetes: Up and Running để đọc sâu.",
    certFilter: true,
    modules: ["dashboard", "guide", "certs", "roadmap", "docs", "commands",
              "flashcards", "quiz", "exam"],
    // Liên kết tham khảo ngoài, hiện ở chân sidebar. Tuỳ chọn — bỏ qua nếu
    // lĩnh vực không có nguồn ngoài phù hợp (xem "java" bên dưới).
    externalRef: { label: "kubernetes.io/docs", href: "https://kubernetes.io/docs/" },
  },
  sysprog: {
    label: "Lập trình hệ thống",
    source: "java/sysprog",
    icon: "🖥️",
    short: "SysProg",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt System Programming Coursebook (University of Illinois, CS 241) — B. Venkatesh, L. Angrave et al., CC BY 4.0. C, tiến trình, luồng, đồng bộ hoá, bộ nhớ ảo, IPC, mạng và hệ thống tệp.",
    certFilter: false,
    // Mở dần theo dữ liệu: "docs" thêm ở Task 6, "roadmap" Task 8,
    // "flashcards" Task 10, "quiz" Task 11. Khai sớm là bất biến #7 báo đỏ.
    modules: ["dashboard", "guide", "roadmap", "docs", "flashcards", "quiz", "interview"],
    externalRef: { label: "illinois-cs241/coursebook", href: "https://github.com/illinois-cs241/coursebook" },
  },
  java: {
    label: "Java & Spring Boot Scalability",
    source: "java/scalability",
    icon: "☕",
    short: "Java",
    unit: "Bài",
    desc: "Series 10 bài về khả năng mở rộng của ứng dụng Java/Spring Boot trên Tomcat: TCP/kernel → Tomcat internals → JVM concurrency → capacity planning → transaction.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "interview"],
    // Không có nguồn ngoài phù hợp cho series này — bỏ qua thay vì bịa link.
  },
  "spring-security": {
    label: "Spring Security",
    source: "java/spring-security",
    icon: "🔒",
    short: "SSIA",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Spring Security in Action, ấn bản 2 (Laurențiu Spilcă, Manning 2024) — xác thực, phân quyền, CSRF/CORS, OAuth 2 & OIDC, ứng dụng phản ứng và kiểm thử cấu hình bảo mật.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "docs.spring.io/spring-security", href: "https://docs.spring.io/spring-security/reference/" },
  },
  "senior-java": {
    label: "Lộ trình Senior Java",
    source: "plans/senior-java",
    icon: "🧭",
    short: "Senior",
    unit: null,
    desc: "Kế hoạch 24 tháng từ Mid-level lên Senior Java + DevOps — 4 giai đoạn, 276 mục tick (mốc Java 17–21) — kèm ma trận năng lực 96 tiêu chí theo 4 cấp độ (mốc Java 25 / Spring Boot 4.1, tự đánh giá độc lập, không ánh xạ 1-1 với lộ trình).",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "tracker"],
    // Lộ trình trải từ Java/Spring qua DevOps, Kubernetes, AWS tới hệ phân tán —
    // không nguồn ngoài nào bao hết, nên bỏ externalRef thay vì bịa link.
  },
  flashsale: {
    label: "Pet project FlashSale",
    source: "plans/flashsale",
    icon: "🛒",
    short: "FlashSale",
    unit: null,
    desc: "Dự án thực chiến 24 tuần: nền tảng flash sale 10.000 người tranh 500 sản phẩm — modular monolith → chịu tải → event-driven → production-grade → góc nhìn Solution Architect, kèm luồng security tự tấn công mỗi giai đoạn.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap"],
    // Kế hoạch cá nhân trải nhiều công nghệ — không nguồn ngoài nào bao hết.
  },
  "modern-concurrency": {
    label: "Modern Concurrency in Java",
    source: "java/modern-concurrency",
    icon: "🧵",
    short: "MCJ",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Modern Concurrency in Java (O'Reilly, ISBN 9781098165406) — virtual thread, structured concurrency, scoped values, và chỗ đứng của reactive sau Loom.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "openjdk.org — Project Loom", href: "https://wiki.openjdk.org/display/loom/Main" },
  },
  ddia: {
    label: "Designing Data-Intensive Applications",
    source: "data/ddia",
    icon: "🗄️",
    short: "DDIA",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Designing Data-Intensive Applications, ấn bản 2 (Martin Kleppmann, O'Reilly) — mô hình dữ liệu, lưu trữ, replication, sharding, transaction, hệ phân tán, batch và stream processing.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "dataintensive.net", href: "https://dataintensive.net/" },
  },
  "pg-internals": {
    label: "PostgreSQL 14 Internals",
    source: "data/pg-internals",
    icon: "🐘",
    short: "PG",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt PostgreSQL 14 Internals (Egor Rogov, Postgres Professional 2023) — isolation và MVCC, vacuum và freezing, buffer cache và WAL, lock, planner và executor, thống kê, các phương thức join, sáu loại index (Hash, B-tree, GiST, SP-GiST, GIN, BRIN).",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "postgrespro.com — PostgreSQL 14 Internals", href: "https://postgrespro.com/community/books/internals" },
  },
  "modern-java": {
    label: "Modern Java in Action",
    source: "java/modern-java",
    icon: "🌊",
    short: "MJIA",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Modern Java in Action (Raoul-Gabriel Urma, Mario Fusco, Alan Mycroft — Manning) — lambda, stream, collector, Optional, Date/Time API, module system, CompletableFuture và reactive, tư duy hàm.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "dev.java", href: "https://dev.java/" },
  },
  "effective-java": {
    label: "Effective Java",
    source: "java/effective-java",
    icon: "📘",
    short: "EJ",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Effective Java, ấn bản 3 (Joshua Bloch, Addison-Wesley 2018) — 90 Item về tạo đối tượng, equals/hashCode, thiết kế class và interface, generics, enum, lambda & stream, thiết kế method, exception, concurrency và serialization.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "jbloch/effective-java-3e-source-code", href: "https://github.com/jbloch/effective-java-3e-source-code" },
  },
  kafka: {
    label: "Kafka: The Definitive Guide",
    source: "data/kafka",
    icon: "📨",
    short: "Kafka",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Kafka: The Definitive Guide, ấn bản 2 (Gwen Shapira, Todd Palino, Rajini Sivaram, Krit Petty — O'Reilly) — chương 2–14: cài đặt, producer, consumer, cơ chế bên trong, truyền tin cậy, exactly-once, data pipeline, mirroring, bảo mật, vận hành, giám sát và stream processing.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "kafka.apache.org/documentation", href: "https://kafka.apache.org/documentation/" },
  },
  "spring-start": {
    label: "Spring Start Here",
    source: "java/spring-start",
    icon: "🌱",
    short: "SSH",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Spring Start Here (Laurențiu Spilcă, Manning 2021) — sách nhập môn Spring: context và bean, wiring, abstraction, bean scope, AOP, Spring Boot và MVC, web scope, REST, data source, transaction, Spring Data và kiểm thử.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "spring.io — Spring Framework", href: "https://spring.io/projects/spring-framework" },
  },
  wgjd: {
    label: "The Well-Grounded Java Developer",
    source: "java/wgjd",
    icon: "🧱",
    short: "WGJD",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt The Well-Grounded Java Developer, ấn bản 2 (Benjamin J. Evans, Jason Clark, Martijn Verburg — Manning) — chương 1–8 và 11–18: Java hiện đại, module, class file và bytecode, JMM, thư viện concurrency, hiệu năng, Gradle/Maven, container, kiểm thử, lập trình hàm và concurrency nâng cao, nội tại JVM. Chương 9 (Kotlin) và 10 (Clojure) không nằm trong bản dịch.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "docs.oracle.com — JVM Specification", href: "https://docs.oracle.com/javase/specs/" },
  },
  "under-hood": {
    label: "Java Under the Hood",
    source: "java/under-hood",
    icon: "🔬",
    short: "JUH",
    unit: "Bài",
    desc: "Series tiếng Việt Java Under the Hood — 26 bài, 6 chặng đi từ dòng mã nguồn xuống HotSpot: class file và bytecode, class loading, vùng nhớ và object layout, interpreter và JIT, khởi động nhanh, G1/ZGC/Shenandoah trong container, memory leak, JMM, monitor, safepoint, virtual threads, invokedynamic, proxy, exception, rồi jcmd/JFR/async-profiler để điều tra sự cố production; mọi output chạy thật trên OpenJDK 17/21/25.",
    certFilter: false,
    // Không có externalRef: series không có trang phát hành công khai.
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
  },
  jcip: {
    label: "Java Concurrency in Practice",
    source: "java/jcip",
    icon: "🔐",
    short: "JCiP",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Java Concurrency in Practice (Brian Goetz với Tim Peierls, Joshua Bloch, Joseph Bowbeer, David Holmes, Doug Lea — Addison-Wesley) — chương 2–8, 10, 11, 13–16 và phụ lục A: thread safety, visibility và safe publication, thiết kế class thread-safe, building block của java.util.concurrent, thực thi và huỷ task, thread pool, deadlock, hiệu năng và khả năng mở rộng, explicit lock, AQS, biến atomic và Java Memory Model. Chương 1, 9 (GUI) và 12 (kiểm thử) không nằm trong bản dịch.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "jcip.net — errata & annotations", href: "https://jcip.net/" },
  },
  ocnj: {
    label: "Optimizing Cloud Native Java",
    source: "java/ocnj",
    icon: "📈",
    short: "OCNJ",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Optimizing Cloud Native Java, ấn bản 2 (Benjamin J. Evans, James Gough, Chris Newland — O'Reilly) — đủ 15 chương: hệ phân loại hiệu năng và cách đọc đồ thị, phương pháp luận kiểm thử và thống kê phi chuẩn, nội tại JVM (classloading, JIT, quản lý bộ nhớ), garbage collection từ mark-and-sweep tới G1/Shenandoah/ZGC, thực thi mã và AOT/GraalVM, phần cứng và mechanical sympathy, cloud stack và triển khai Java trên Kubernetes, observability với Micrometer/Prometheus/OpenTelemetry, profiling với JFR và Async Profiler, kỹ thuật hiệu năng đồng thời, mẫu hình hệ phân tán, và Panama/Leyden/Valhalla. Phụ lục A (microbenchmarking) và B (danh mục antipattern) không có trong bộ nguồn.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "docs.oracle.com — HotSpot GC Tuning Guide", href: "https://docs.oracle.com/en/java/javase/21/gctuning/" },
  },
  jpa: {
    label: "Java Persistence with Spring Data and Hibernate",
    source: "java/jpa",
    icon: "🪢",
    short: "JPA",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Java Persistence with Spring Data and Hibernate (Cătălin Tudose — Manning) — đủ 20 chương: object/relational paradigm mismatch và vai trò của ORM, dựng dự án với JPA thuần, Hibernate native và Spring Data JPA, domain model và metadata, query method và projection, ánh xạ persistent class, value type, inheritance, collection và entity association, vòng đời persistence và EntityManager, transaction và điều khiển đồng thời, fetch plan và fetch profile, cascade, Envers và data filter, tích hợp với Spring theo mẫu DAO, Spring Data JDBC, Spring Data REST, Spring Data MongoDB, Hibernate OGM, Querydsl, và kiểm thử tầng persistence bằng Spring TestContext.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "interview"],
    externalRef: { label: "hibernate.org — ORM documentation", href: "https://hibernate.org/orm/documentation/" },
  },
  "cloud-native-spring": {
    label: "Cloud Native Spring in Action",
    source: "java/cloud-native-spring",
    icon: "🍃",
    short: "CNSA",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Cloud Native Spring in Action (Thomas Vitale, Manning 2022): đủ 16 chương và 2 phụ lục, xây hệ thống Polar Bookshop từ service đầu tiên tới production: cấu hình, dữ liệu, container, Kubernetes, reactive, gateway, event-driven, bảo mật, observability, GitOps, serverless.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "flashcards", "quiz", "interview"],
    externalRef: { label: "ThomasVitale/cloud-native-spring-in-action", href: "https://github.com/ThomasVitale/cloud-native-spring-in-action" },
  },
  devops: {
    label: "Fundamentals of DevOps and Software Delivery",
    source: "fundamentals-of-devops",
    icon: "🚀",
    short: "FDSD",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Fundamentals of DevOps and Software Delivery (Yevgeniy Brikman, O'Reilly): đủ 11 chương, từ deploy ứng dụng đầu tiên qua infrastructure as code, orchestration, CI/CD, nhiều môi trường, networking, bảo mật, dữ liệu tới monitoring.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "flashcards", "quiz", "interview"],
    externalRef: { label: "brikis98/devops-book", href: "https://github.com/brikis98/devops-book" },
  },
  ddd: {
    label: "Learning Domain-Driven Design",
    source: "learning-domain-driven-design",
    icon: "🧩",
    short: "LDDD",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Learning Domain-Driven Design (Vlad Khononov, O'Reilly 2021): đủ 16 chương và phụ lục tình huống, gồm thiết kế chiến lược (subdomain, bounded context), thiết kế chiến thuật (aggregate, domain event, event sourcing), rồi áp dụng DDD vào hệ thống thật, microservices, event-driven và data mesh.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "flashcards", "quiz", "interview"],
    externalRef: { label: "vladikk.com, blog của tác giả", href: "https://vladikk.com/" },
  },
  "sa-spring": {
    label: "Software Architecture with Spring",
    source: "java/software-architecture-with-spring",
    icon: "🏛️",
    short: "SAwS",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt Software Architecture with Spring (Packt): đủ 15 chương, từ ra quyết định kiến trúc, ADR và C4 tới monolith, client-server, microservices với Spring Cloud, event-driven, pipe-and-filter, serverless, cùng bảo mật, observability, kiểm thử, hiệu năng, Kubernetes và CI/CD.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "flashcards", "quiz", "interview"],
    externalRef: { label: "PacktPublishing/Software-Architecture-with-Spring", href: "https://github.com/PacktPublishing/Software-Architecture-with-Spring" },
  },
  "ai-engineering": {
    label: "AI Engineering",
    source: "ai-engineering",
    icon: "🤖",
    short: "AIE",
    unit: "Ch.",
    desc: "Bản dịch tiếng Việt AI Engineering (Chip Huyen, O'Reilly): đủ 10 chương về xây ứng dụng trên foundation model: hiểu model, đánh giá, prompt engineering, RAG và agent, finetuning, dataset, tối ưu inference, kiến trúc và phản hồi người dùng.",
    certFilter: false,
    modules: ["dashboard", "guide", "docs", "roadmap", "flashcards", "quiz", "interview"],
    externalRef: { label: "chiphuyen/aie-book", href: "https://github.com/chiphuyen/aie-book" },
  },
};

// Nhóm cấp một của sources/ — khớp con đường học: Kubernetes, Java Backend,
// Data & Distributed; "plans" gom các kế hoạch cá nhân (trục Senior, FlashSale). Ba nhóm cuối mỗi nhóm là một cuốn sách, do một lĩnh vực chiếm cả nhóm.
export const SOURCE_GROUPS = ["kubernetes", "java", "data", "plans", "fundamentals-of-devops", "learning-domain-driven-design", "ai-engineering"];

export const FIELD_ORDER = ["kubernetes", "sysprog", "java", "modern-java", "effective-java", "wgjd", "under-hood", "jcip", "ocnj", "jpa", "ddia", "pg-internals", "kafka", "modern-concurrency", "spring-start", "spring-security", "cloud-native-spring", "devops", "ddd", "sa-spring", "ai-engineering", "senior-java", "flashsale"];
export const DEFAULT_FIELD = "kubernetes";

// Thứ tự, nhãn và nhóm của từng module. Thanh bên dạng cây đọc bảng này:
// - nhóm có mục `global: true` thành phần "Của tôi" (không thuộc lĩnh vực nào);
// - các mục còn lại là lá dưới nút lĩnh vực đang mở, theo đúng thứ tự ở đây,
//   và `title` của nhóm là nhãn nhóm module ở trang Tổng quan.
// Thêm module mới: thêm một mục vào đúng nhóm — cây và trang Tổng quan tự có.
export const NAV_GROUPS = [
  // Nhóm global: mục có `global: true` hiện ở MỌI lĩnh vực (module thuộc GLOBAL_MODULES),
  // navFor() giữ lại chúng dù không nằm trong FIELDS[].modules.
  { title: "Của tôi", items: [
      { id: "home",       label: "Tổng quan",       icon: "🌳", href: "#/", global: true },
      { id: "review",     label: "Ôn hôm nay",      icon: "🔁", href: "#/review", global: true },
      { id: "goals",      label: "Roadmap",         icon: "🎯", href: "#/goals", global: true },
      { id: "planner",    label: "Kế hoạch tuần",   icon: "🗓️", href: "#/planner", global: true },
      { id: "practice",   label: "Thực hành",       icon: "🛠️", href: "#/practice", global: true } ] },
  { title: "Định hướng", items: [
      { id: "dashboard",  label: "Tổng quan lĩnh vực", icon: "🏠", href: "#/dashboard" },
      { id: "guide",      label: "Hướng dẫn học",   icon: "🧭", href: "#/guide" },
      { id: "certs",      label: "Chứng chỉ K8s",   icon: "🎓", href: "#/certs" },
      { id: "roadmap",    label: "Lộ trình học",    icon: "🗺️", href: "#/roadmap" },
      { id: "tracker",    label: "Ma trận năng lực", icon: "📊", href: "#/tracker" } ] },
  { title: "Học", items: [
      { id: "docs",       label: "Tài liệu",        icon: "📚", href: "#/docs" },
      { id: "commands",   label: "Thực hành nhanh", icon: "⚡", href: "#/commands" } ] },
  { title: "Luyện tập", items: [
      { id: "flashcards", label: "Flashcards",      icon: "🃏", href: "#/flashcards" },
      { id: "quiz",       label: "Trắc nghiệm",     icon: "✅", href: "#/quiz" },
      { id: "interview",  label: "Câu hỏi phỏng vấn", icon: "🎤", href: "#/interview" },
      { id: "exam",       label: "Thi thử trắc nghiệm", icon: "⏱️", href: "#/exam" } ] },
];

export function isField(id) {
  return Object.prototype.hasOwnProperty.call(FIELDS, id);
}

// Module toàn cục: có ở MỌI lĩnh vực, không cần dữ liệu riêng. "settings" vào từ
// chân sidebar; "home" (Tổng quan — cây kiến thức, `#/`), "review" (Ôn hôm nay — hàng
// đợi ôn ngắt quãng chung), "goals" (Roadmap theo mục tiêu), "planner" (Kế hoạch tuần,
// lịch 104 tuần) và "practice" (Thực hành) là mục nav `global: true`.
// Không khai trong FIELDS[].modules để bất biến #5/#7 không phải biết tới nó.
export const GLOBAL_MODULES = ["home", "review", "goals", "planner", "practice", "settings"];

export function moduleAllowed(fieldId, moduleId) {
  if (!isField(fieldId)) return false;
  if (GLOBAL_MODULES.includes(moduleId)) return true;
  return FIELDS[fieldId].modules.includes(moduleId);
}

// Nhóm nav của một lĩnh vực: giữ lại module lĩnh vực đó có, bỏ nhóm rỗng.
export function navFor(fieldId) {
  const id = isField(fieldId) ? fieldId : DEFAULT_FIELD;
  const mods = new Set(FIELDS[id].modules);
  return NAV_GROUPS
    .map((g) => ({ title: g.title, items: g.items.filter((i) => i.global || mods.has(i.id)) }))
    .filter((g) => g.items.length > 0);
}
