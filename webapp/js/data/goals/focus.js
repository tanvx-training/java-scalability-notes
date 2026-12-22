// Roadmap chuyên đề: đào sâu một phần của roadmap "Làm chủ".
// Chủ đề đã có ở roadmap gốc được lấy lại bằng from() nên dùng chung trạng thái;
// chủ đề viết bằng n() là phần đào sâu thêm, chỉ có ở đây.
// Thứ tự khai báo có nghĩa: roadmap đứng sau được lấy chủ đề của roadmap đứng trước.

import { n, from } from "./node.js";
import { java, spring, data } from "./core.js";

const interview = (label, field) => ({ label: `Phỏng vấn: ${label}`, href: "#/interview", field });

export const jvm = {
  id: "jvm",
  title: "JVM và hiệu năng",
  kind: "Chuyên đề",
  tone: "amber",
  desc: "Bên trong HotSpot: bytecode, bộ nhớ, JIT và GC, rồi phương pháp đo và chẩn đoán một dịch vụ Java chạy trên cloud.",
  outcome: "Nhận một dịch vụ chậm, bạn chọn được công cụ, thu đúng dữ liệu và chỉ ra nguyên nhân bằng số đo.",
  sections: [
    { id: "base", title: "Nền móng", nodes: [
      from(java, "overview"),
      from(java, "bytecode"),
      from(java, "memory"),
    ] },
    { id: "exec", title: "Thực thi mã", nodes: [
      from(java, "jit"),
      from(java, "magic"),
      n("exception", "Chi phí thật của exception", "Phần nào của việc ném một exception là đắt, và khi nào JIT bỏ được chi phí đó?",
        { docs: ["uh-24"], opt: true }),
      from(java, "startup"),
    ] },
    { id: "gc", title: "Bộ nhớ và GC", nodes: [
      from(java, "gcbase"),
      from(java, "collectors"),
      from(java, "container"),
      from(java, "leak"),
      n("gcdrill", "Tuần luyện JVM memory và GC", "Bạn đọc được một dòng log GC của chính ứng dụng mình và nói nó dừng bao lâu, vì pha nào không?",
        { weeks: ["sj-gd1:sj-gd1-w2"] }),
    ] },
    { id: "os", title: "Phần cứng và hệ điều hành", nodes: [
      n("hw", "CPU, cache và hệ điều hành", "False sharing là gì, và vì sao hai biến không liên quan lại làm chậm nhau?",
        { docs: ["ocnj-07"], more: ["sysprog-09", "sysprog-10"] }),
      n("safepoint", "Safepoint và stop-the-world", "Vì sao một thread chậm tới safepoint làm mọi thread khác phải đứng chờ?",
        { docs: ["uh-18"] }),
    ] },
    { id: "measure", title: "Đo và quan sát", nodes: [
      from(java, "method"),
      from(java, "observe"),
      from(java, "profile"),
      from(java, "concperf"),
    ] },
    { id: "cloud", title: "Java trên cloud", nodes: [
      n("stack", "Các tầng của cloud stack", "Từ code của bạn xuống phần cứng có những tầng ảo hoá nào, và mỗi tầng che mất thông tin gì?",
        { docs: ["ocnj-08"] }),
      from(spring, "container", { id: "bootcontainer" }),
      from(data, "patterns"),
    ] },
    { id: "final", title: "Điều tra", nodes: [
      from(java, "capstone"),
      n("future", "Hiệu năng hiện đại và tương lai", "Loom, Valhalla và Leyden mỗi dự án nhắm vào chi phí nào của JVM hôm nay?",
        { docs: ["ocnj-15"], more: ["wgjd-18", "mjia-21"], opt: true }),
    ] },
  ],
  finish: [
    interview("Java Under the Hood", "under-hood"),
    interview("Optimizing Cloud Native Java", "ocnj"),
    interview("The Well-Grounded Java Developer", "wgjd"),
  ],
};

export const sysprog = {
  id: "sysprog",
  title: "Lập trình hệ thống",
  kind: "Chuyên đề",
  tone: "purple",
  desc: "Hệ điều hành nhìn từ chỗ lập trình viên: C, tiến trình, bộ nhớ, luồng, mạng và hệ thống tệp, theo giáo trình CS 241 của Illinois.",
  outcome: "Giải thích được một chương trình C đang gọi những system call nào, và mỗi lời gọi làm gì với tiến trình, bộ nhớ, tệp.",
  sections: [
    { id: "base", title: "Nền tảng", nodes: [
      n("intro", "Hệ thống và công cụ", "System call khác lời gọi hàm thư viện ở điểm nào?",
        { docs: ["sysprog-01", "sysprog-02"], weeks: ["sysprog:sp-w1"] }),
      n("c", "Ngôn ngữ C", "Dùng một con trỏ sau khi đã free thì chuyện gì có thể xảy ra, và vì sao lỗi không hiện ngay?",
        { docs: ["sysprog-03"], weeks: ["sysprog:sp-w2"] }),
    ] },
    { id: "proc", title: "Tiến trình và bộ nhớ", nodes: [
      n("process", "Tiến trình: fork, exec, wait", "Sau fork, tiến trình cha và con chia sẻ gì, và zombie sinh ra khi nào?",
        { docs: ["sysprog-04"], weeks: ["sysprog:sp-w4"] }),
      n("malloc", "Bộ cấp phát bộ nhớ", "malloc tìm khối trống theo những chiến lược nào, và phân mảnh sinh ra từ đâu?",
        { docs: ["sysprog-05"], weeks: ["sysprog:sp-w3"] }),
      n("signals", "Tín hiệu", "Vì sao trong signal handler chỉ được gọi hàm async-signal-safe?",
        { docs: ["sysprog-13"], weeks: ["sysprog:sp-w5"] }),
      n("vm", "Bộ nhớ ảo và IPC", "Page fault xảy ra khi nào, và pipe khác shared memory ở chi phí gì?",
        { docs: ["sysprog-09"], weeks: ["sysprog:sp-w8"] }),
    ] },
    { id: "conc", title: "Luồng và đồng bộ", nodes: [
      n("threads", "Luồng", "Các luồng của một tiến trình dùng chung gì và có riêng gì?",
        { docs: ["sysprog-06"], weeks: ["sysprog:sp-w6"] }),
      n("sync", "Đồng bộ hoá", "Vì sao phải kiểm tra điều kiện trong vòng while khi chờ condition variable?",
        { docs: ["sysprog-07"], weeks: ["sysprog:sp-w7"] }),
      n("deadlock", "Deadlock", "Bốn điều kiện Coffman là gì, và phá điều kiện nào thì dễ nhất trong thực tế?",
        { docs: ["sysprog-08"] }),
    ] },
    { id: "sys", title: "Hệ điều hành và mạng", nodes: [
      n("sched", "Lập lịch", "Round robin và shortest job first đánh đổi gì giữa thời gian phản hồi và thông lượng?",
        { docs: ["sysprog-10"] }),
      n("net", "Lập trình mạng", "Từ socket tới accept, server gọi những gì, và epoll giải bài toán nào của select?",
        { docs: ["sysprog-11"], weeks: ["sysprog:sp-w9"] }),
      n("fs", "Hệ thống tệp", "Inode chứa gì, và hard link khác symbolic link ở đâu?",
        { docs: ["sysprog-12"], weeks: ["sysprog:sp-w10"] }),
      n("security", "Bảo mật", "Buffer overflow chiếm quyền điều khiển chương trình bằng cách nào?",
        { docs: ["sysprog-14"] }),
    ] },
    { id: "wrap", title: "Tổng kết", nodes: [
      n("review", "Ôn tập", "Chương nào trong phần ôn tập bạn còn phải mở sách mới trả lời được?",
        { docs: ["sysprog-15"] }),
      n("postmortem", "Phân tích hậu sự cố", "Trong các sự cố được phân tích, sự cố nào bắt nguồn từ một giả định sai về bộ nhớ hay đồng thời?",
        { docs: ["sysprog-18"] }),
      n("advanced", "Chủ đề nâng cao", "Chủ đề nâng cao nào bạn muốn đào tiếp, và nó nối với chương nào đã học?",
        { docs: ["sysprog-16"], more: ["sysprog-17"], opt: true }),
    ] },
    { id: "bridge", title: "Nối sang Java", note: "Cùng những khái niệm ấy, nhìn từ JVM và từ một dịch vụ web.", nodes: [
      from(jvm, "hw", { opt: true }),
      from(java, "states", { opt: true }),
      from(spring, "request", { opt: true }),
    ] },
  ],
  finish: [
    { label: "Trắc nghiệm Lập trình hệ thống", href: "#/quiz", field: "sysprog" },
    { label: "Flashcards Lập trình hệ thống", href: "#/flashcards", field: "sysprog" },
    interview("Lập trình hệ thống", "sysprog"),
  ],
};

export const concurrency = {
  id: "concurrency",
  title: "Java Concurrency",
  kind: "Chuyên đề",
  tone: "amber",
  desc: "Từ thread của hệ điều hành tới virtual thread: viết code đồng thời cho đúng, rồi hiểu JVM thực thi nó ra sao.",
  outcome: "Đọc một thread dump và chỉ ra được thread nào đang chờ gì, vì sao, và phải sửa ở đâu.",
  sections: [
    { id: "base", title: "Thread là gì", nodes: [
      n("why", "Vì sao concurrency khó", "Race condition và data race khác nhau ở đâu?",
        { docs: ["wgjd-05"], more: ["modconc-01"] }),
      from(java, "os", { opt: false }),
      from(java, "states"),
      from(jvm, "safepoint"),
    ] },
    { id: "safe", title: "Viết code an toàn", nodes: [
      from(java, "safety"),
      from(java, "compose"),
      from(java, "jmm"),
      n("monitor", "synchronized bên trong HotSpot", "Khi tranh chấp tăng dần, một khoá synchronized đổi trạng thái thế nào, và mỗi bước tốn thêm gì?",
        { docs: ["uh-17"], more: ["uh-16"] }),
      n("annot", "Chú thích cho concurrency", "@GuardedBy nói với người đọc code điều gì mà comment thường hay bỏ sót?",
        { docs: ["jcip-A"], opt: true }),
    ] },
    { id: "tasks", title: "Tổ chức công việc", nodes: [
      from(java, "executors"),
      from(spring, "threads"),
      n("juc", "Bên trong java.util.concurrent", "AbstractQueuedSynchronizer là gì, và những lớp nào được xây trên nó?",
        { docs: ["wgjd-06", "uh-20"] }),
    ] },
    { id: "live", title: "Liveness và hiệu năng", nodes: [
      from(java, "liveness"),
      from(java, "locks"),
      from(java, "concperf"),
      from(sysprog, "deadlock", { opt: true }),
    ] },
    { id: "async", title: "Bất đồng bộ", nodes: [
      from(java, "cf"),
      n("forkjoin", "Fork/Join và parallel stream", "Work stealing hoạt động thế nào, và vì sao mọi parallel stream dùng chung một pool lại là cái bẫy?",
        { docs: ["mjia-07"], more: ["wgjd-16"] }),
      from(java, "reactive"),
    ] },
    { id: "virtual", title: "Virtual thread", nodes: [
      from(java, "vt"),
      n("vtinside", "Virtual thread bên trong", "Khi một virtual thread bị chặn ở I/O, stack của nó được cất đi đâu, và carrier thread làm gì tiếp?",
        { docs: ["uh-19", "java-05"] }),
      from(java, "structured"),
      n("vtframework", "Virtual thread trong framework", "Bật virtual thread cho Spring Boot rồi thì connection pool còn giới hạn bạn ở chỗ nào?",
        { docs: ["modconc-07"], more: ["modconc-06", "modconc-08"] }),
    ] },
    { id: "apply", title: "Áp dụng", nodes: [
      n("drill", "Ba tuần luyện concurrency", "Với mỗi bài tập race condition đã làm, bạn nói được nó sai ở đâu và sửa bằng cơ chế nào không?",
        { weeks: ["sj-gd1:sj-gd1-w5", "sj-gd1:sj-gd1-w6", "sj-gd1:sj-gd1-w7"] }),
      n("fsorder", "FlashSale: đặt hàng đúng dưới đồng thời", "500 sản phẩm, 10.000 người bấm cùng lúc: bạn chặn bán vượt bằng cơ chế nào, và chứng minh nó đúng ra sao?",
        { docs: ["fs-03"], more: ["fs-04"], weeks: ["fs-gd1:fs-gd1-w4"] }),
    ] },
  ],
  finish: [
    interview("Java Concurrency in Practice", "jcip"),
    interview("Modern Concurrency in Java", "modern-concurrency"),
    interview("Java Under the Hood", "under-hood"),
  ],
};

export const postgres = {
  id: "postgres",
  title: "PostgreSQL chuyên sâu",
  kind: "Chuyên đề",
  tone: "teal",
  desc: "PostgreSQL từ bên trong: MVCC, vacuum, WAL, lock, planner và từng loại index, theo PostgreSQL Internals.",
  outcome: "Đọc một EXPLAIN ANALYZE và giải thích được vì sao planner chọn kế hoạch đó, và một bảng phình to vì đâu.",
  sections: [
    { id: "base", title: "Trước khi vào", nodes: [
      n("intro", "Bức tranh tổng thể", "Một câu truy vấn đi qua những tiến trình và vùng nhớ nào của PostgreSQL?",
        { docs: ["pg-01"], more: ["pg-00", "pg-30"] }),
      from(data, "storage"),
      from(data, "tx"),
    ] },
    { id: "iso", title: "Isolation và MVCC", nodes: [
      from(data, "mvcc"),
      from(data, "vacuum"),
      n("rebuild", "Dựng lại bảng và index", "VACUUM FULL khác VACUUM thường ở khoá nó giữ và việc nó làm thế nào, và khi nào mới đáng dùng?",
        { docs: ["pg-08"] }),
    ] },
    { id: "durable", title: "Buffer cache, WAL và lock", nodes: [
      from(data, "wal"),
      from(data, "locks"),
      n("locksmore", "Lock khác và lock trên bộ nhớ", "Advisory lock dùng cho việc gì, và spinlock khác lightweight lock ở đâu?",
        { docs: ["pg-14", "pg-15"] }),
    ] },
    { id: "query", title: "Thực thi truy vấn", nodes: [
      from(data, "planner"),
      from(data, "joins"),
      n("plandrill", "Tuần luyện index và execution plan", "Với một truy vấn chậm của chính bạn, kế hoạch trước và sau khi thêm index khác nhau ở node nào?",
        { weeks: ["sj-gd1:sj-gd1-w11"] }),
    ] },
    { id: "indexes", title: "Các loại index", nodes: [
      from(data, "index"),
      n("hashgin", "Hash, GIN, BRIN", "GIN hợp với kiểu dữ liệu nào, và BRIN nhỏ được như vậy nhờ giả định gì về dữ liệu?",
        { docs: ["pg-24", "pg-28", "pg-29"] }),
      from(data, "indexmore"),
    ] },
    { id: "apply", title: "Dùng từ ứng dụng", nodes: [
      from(spring, "pool"),
      from(spring, "jpatx"),
      from(spring, "fetch"),
    ] },
  ],
  finish: [
    interview("PostgreSQL Internals", "pg-internals"),
    interview("DDIA", "ddia"),
  ],
};

export const kafka = {
  id: "kafka",
  title: "Kafka",
  kind: "Chuyên đề",
  tone: "teal",
  desc: "Kafka từ producer, consumer tới cơ chế bên trong, bảo đảm giao nhận, exactly-once và vận hành, theo Kafka: The Definitive Guide.",
  outcome: "Thiết kế được một luồng sự kiện không mất, không trùng cho một nghiệp vụ, và chỉ ra cấu hình nào bảo đảm điều đó.",
  sections: [
    { id: "base", title: "Nền", nodes: [
      n("setup", "Cài đặt và broker", "Topic, partition và replica quan hệ với nhau thế nào, và số partition quyết định điều gì?",
        { docs: ["kafka-02"] }),
      from(data, "encoding"),
    ] },
    { id: "client", title: "Client", nodes: [
      from(data, "clients"),
      n("admin", "AdminClient", "Việc quản trị nào nên làm bằng code thay vì bằng lệnh, và vì sao?",
        { docs: ["kafka-05"], opt: true }),
    ] },
    { id: "inside", title: "Bên trong và độ tin cậy", nodes: [
      from(data, "internals"),
      from(data, "reliable"),
      from(data, "eos"),
    ] },
    { id: "flow", title: "Pipeline và stream", nodes: [
      from(data, "pipeline"),
      from(data, "stream"),
    ] },
    { id: "run", title: "Vận hành", nodes: [
      from(data, "ops", { opt: false }),
      n("security", "Bảo mật Kafka", "mTLS, SASL và ACL mỗi lớp trả lời câu hỏi nào về một client?",
        { docs: ["kafka-11"] }),
      n("mirror", "Mirroring liên cluster", "Active-active giữa hai datacenter gặp vấn đề gì mà active-passive không gặp?",
        { docs: ["kafka-10"], opt: true }),
    ] },
    { id: "apply", title: "Áp dụng", nodes: [
      n("drill", "Hai tuần luyện messaging", "Consumer của bạn xử lý lại một message hai lần thì dữ liệu có sai không, và vì sao?",
        { weeks: ["sj-gd4:sj-gd4-w1", "sj-gd4:sj-gd4-w2"] }),
      n("outbox", "FlashSale: outbox và consumer idempotent", "Vì sao ghi database rồi gửi Kafka trong cùng một phương thức vẫn có thể mất hoặc trùng sự kiện?",
        { docs: ["fs-05"], weeks: ["fs-gd3:fs-gd3-w11", "fs-gd3:fs-gd3-w12"] }),
    ] },
  ],
  finish: [
    interview("Kafka", "kafka"),
    interview("DDIA", "ddia"),
  ],
};

export const springsec = {
  id: "springsec",
  title: "Spring Security",
  kind: "Chuyên đề",
  tone: "amber",
  desc: "Chuỗi filter, authentication, authorization và OAuth 2 theo Spring Security in Action, kèm tám buổi thực hành trên ứng dụng shop.",
  outcome: "Bảo vệ được một REST API bằng JWT do authorization server của bạn cấp, và có test chứng minh từng luật phân quyền.",
  sections: [
    { id: "prep", title: "Chuẩn bị", nodes: [
      n("shop", "Dựng ứng dụng shop", "Ứng dụng shop gồm những phần nào, và bạn quay về cuối buổi trước bằng cách nào khi làm hỏng?",
        { docs: ["springsec-A"] }),
      from(spring, "request"),
      from(spring, "aop"),
    ] },
    { id: "login", title: "Authentication", nodes: [
      from(spring, "secbase", { weeks: ["springsec:ss-w1"] }),
      from(spring, "users", { weeks: ["springsec:ss-w2"] }),
      from(spring, "authn", { weeks: ["springsec:ss-w3"] }),
    ] },
    { id: "access", title: "Authorization", nodes: [
      from(spring, "authz", { weeks: ["springsec:ss-w4"] }),
      from(spring, "csrf", { weeks: ["springsec:ss-w5"] }),
      from(spring, "method", { weeks: ["springsec:ss-w6"] }),
    ] },
    { id: "oauth2", title: "OAuth 2 và OpenID Connect", nodes: [
      from(spring, "oauth", { weeks: ["springsec:ss-w7"] }),
      from(spring, "oauthimpl", { weeks: ["springsec:ss-w8"] }),
    ] },
    { id: "more", title: "Kiểm thử và reactive", nodes: [
      from(spring, "sectest", { weeks: ["springsec:ss-w9"] }),
      from(spring, "reactive"),
    ] },
    { id: "apply", title: "Áp dụng", nodes: [
      n("threat", "FlashSale: threat model và security xuyên suốt", "Threat model của FlashSale nêu những mối đe doạ nào, và mỗi cái bị chặn ở tầng nào?",
        { docs: ["fs-08"], weeks: ["fs-gd0:fs-gd0-w2"] }),
      n("keycloak", "FlashSale: Keycloak và phân quyền", "Dịch vụ của bạn lấy role từ đâu trong token của Keycloak, và kiểm chữ ký bằng khoá nào?",
        { weeks: ["fs-gd1:fs-gd1-w3", "fs-gd1:fs-gd1-w5"] }),
      from(kafka, "security", { id: "kafkasec", opt: true }),
    ] },
  ],
  finish: [
    interview("Spring Security", "spring-security"),
    { label: "Chương trình thực hành Spring Security", href: "#/practice/ssia", field: "spring-security" },
  ],
};

export const jpa = {
  id: "jpa",
  title: "JPA và Hibernate",
  kind: "Chuyên đề",
  tone: "amber",
  desc: "ORM cho đúng: ánh xạ, persistence context, transaction, fetch plan và Spring Data, theo Java Persistence with Spring Data and Hibernate.",
  outcome: "Nhìn log SQL của một endpoint và chỉ ra được N+1, khoá thừa hay transaction quá dài, rồi sửa mà không đổi kết quả.",
  sections: [
    { id: "base", title: "Nền", nodes: [
      from(spring, "orm"),
      from(spring, "tx"),
      from(spring, "springdata"),
    ] },
    { id: "map", title: "Ánh xạ", nodes: [
      from(spring, "mapping"),
      from(spring, "assoc"),
    ] },
    { id: "runtime", title: "Lúc chạy", nodes: [
      from(spring, "pc"),
      n("integrate", "Ghép JPA với Spring", "EntityManager được tiêm vào một bean singleton dùng được trên nhiều thread nhờ đâu?",
        { docs: ["jpa-14"] }),
      from(spring, "txdeep"),
      from(spring, "jpatx"),
    ] },
    { id: "perf", title: "Truy vấn và hiệu năng", nodes: [
      from(spring, "fetch"),
      from(spring, "pool"),
      n("drill", "Tuần luyện N+1", "Endpoint bạn vừa tối ưu chạy bao nhiêu câu SQL trước và sau, và bạn đếm bằng cách nào?",
        { weeks: ["sj-gd1:sj-gd1-w10"] }),
      from(spring, "jpaother"),
    ] },
    { id: "under", title: "Database bên dưới", goal: "postgres", nodes: [
      from(data, "mvcc"),
      from(data, "locks"),
      from(data, "index"),
    ] },
    { id: "ship", title: "Kiểm thử và áp dụng", nodes: [
      n("test", "Kiểm thử persistence", "Test repository nên chạy trên database nào, và vì sao H2 có thể cho kết quả xanh giả?",
        { docs: ["jpa-20"] }),
      n("jdbc", "Spring Data JDBC", "Spring Data JDBC bỏ đi những gì của JPA, và đổi lại được gì?",
        { docs: ["jpa-15"], opt: true }),
      from(concurrency, "fsorder"),
    ] },
  ],
  finish: [
    interview("JPA và Hibernate", "jpa"),
    interview("PostgreSQL Internals", "pg-internals"),
  ],
};
