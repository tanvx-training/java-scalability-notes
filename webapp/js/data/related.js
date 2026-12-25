// Liên kết chéo giữa tài liệu KHÁC lĩnh vực — "đọc liền mạch trên con đường".
// Khai MỘT chiều; lib/labels.js (relatedOf) phản chiếu hai chiều khi đọc.
// Chỉ nối cặp có lý do đọc-liền-mạch thật (cùng cơ chế nhìn từ hai tầng, hoặc
// lý thuyết ↔ hệ thật), không nối vì trùng từ khoá. Cùng lĩnh vực đã có
// prev/next và lộ trình nên KHÔNG khai ở đây (bất biến R1 chặn).

export const related = {
  // ---- Java Scalability ↔ kernel (Lập trình hệ thống) và Loom (Modern Concurrency) ----
  "java-01": ["sysprog-11"],                        // accept queue, socket ↔ lập trình mạng
  "java-02": ["sysprog-11", "kafka-07"],            // timeout, retry, idempotency ↔ socket; truyền tin cậy
  "java-03": ["mjia-15", "modconc-06"],             // sync/async ↔ CompletableFuture & reactive nền; reactive sau Loom
  "java-04": ["sysprog-06", "sysprog-10"],          // thread JVM ↔ luồng và lập lịch kernel
  "java-05": ["modconc-02", "modconc-03"],          // virtual thread tóm tắt ↔ sách đi sâu
  "java-06": ["modconc-03"],                        // TaskQueue/pool ↔ cơ chế pool, ForkJoinPool
  "java-07": ["modconc-03"],                        // pool sizing ↔ carrier pool
  "java-08": ["springstart-12"],                    // HikariCP ↔ data source trong Spring
  "java-09": ["springstart-06", "springstart-13"],  // AOP proxy, @Transactional ↔ AOP và transaction nhập môn
  "java-10": ["springstart-13", "ddia-08"],         // bẫy @Transactional ↔ transaction Spring; isolation trong DDIA

  // ---- Modern Java ↔ Modern Concurrency ----
  "mjia-07":  ["modconc-03"],                       // parallel stream/ForkJoin ↔ ForkJoinPool trong Loom
  "mjia-16":  ["modconc-01", "modconc-04"],         // CompletableFuture ↔ hành trình concurrency, structured concurrency
  "mjia-17":  ["modconc-06"],                       // reactive ↔ reactive trong bối cảnh virtual thread

  // ---- Spring Security ↔ Spring Start Here ----
  "springsec-02": ["springstart-07"],               // ứng dụng Spring Boot đầu tiên
  "springsec-05": ["springstart-08"],               // filter chain ↔ web app MVC
  "springsec-18": ["springstart-15"],               // kiểm thử cấu hình bảo mật ↔ kiểm thử Spring

  // ---- DDIA (lý thuyết) ↔ Kafka (hệ thật) ----
  "ddia-05": ["kafka-03"],                          // encoding/schema ↔ serializer, Avro ở producer
  "ddia-06": ["kafka-06", "kafka-10"],              // replication ↔ replication nội bộ, mirroring liên cluster
  "ddia-07": ["kafka-06"],                          // sharding ↔ partition
  "ddia-08": ["kafka-08"],                          // transaction ↔ exactly-once
  "ddia-10": ["kafka-06"],                          // consensus ↔ controller, KRaft
  "ddia-11": ["kafka-09"],                          // batch ↔ data pipeline (Connect)
  "ddia-12": ["kafka-14"],                          // stream processing ↔ Kafka Streams
  "ddia-13": ["kafka-14"],

  // ---- Kubernetes ↔ Lập trình hệ thống ----
  "k8sbook-02": ["sysprog-04"],                     // container là tiến trình
  "kuar-02":    ["sysprog-04"],

  // ---- Trục Senior Java → điểm vào từng con đường ----
  "sj-01": ["java-01", "mjia-01", "springstart-01"],
  "sj-03": ["study-guide", "cka-study-guide"],
  "sj-04": ["ddia-01", "kafka-02"],

  // ---- The Well-Grounded Java Developer ↔ phần còn lại của con đường Java Backend ----
  "wgjd-02": ["mjia-14"],                                 // module system nhìn từ hai cuốn
  "wgjd-05": ["java-04", "modconc-01"],                   // JMM ↔ thread lifecycle, hành trình concurrency
  "wgjd-06": ["java-06", "java-07", "modconc-03"],        // thư viện pool ↔ TaskQueue Tomcat, sizing, ForkJoinPool
  "wgjd-07": ["java-07", "mjia-07"],                      // đo hiệu năng ↔ capacity planning, parallel stream
  "wgjd-12": ["java-07"],                                 // JVM trong container ↔ cgroup/CFS throttling
  "wgjd-14": ["springstart-15"],                          // kiểm thử ngoài JUnit ↔ kiểm thử ứng dụng Spring
  "wgjd-15": ["mjia-18", "mjia-19"],                      // FP nâng cao ↔ tư duy hàm, kỹ thuật lập trình hàm
  "wgjd-16": ["modconc-02", "modconc-04", "java-05"],     // coroutine ↔ virtual thread, structured concurrency
  "wgjd-17": ["modconc-03"],                              // invokedynamic, nội tại ↔ cơ chế concurrency hiện đại
  "wgjd-18": ["modconc-02", "java-05"],                   // Loom ↔ virtual thread

  // ---- Java Concurrency in Practice ↔ phần còn lại của con đường Java Backend ----
  "jcip-02": ["wgjd-05"],                                 // thread safety, atomicity ↔ nền tảng concurrency và JMM
  "jcip-03": ["wgjd-05", "java-04"],                      // visibility, safe publication ↔ JMM; bí ẩn RUNNABLE
  "jcip-05": ["wgjd-06", "mjia-15"],                      // building block ↔ thư viện concurrency JDK; CompletableFuture
  "jcip-06": ["java-06", "modconc-01"],                   // Executor ↔ TaskQueue Tomcat; hành trình concurrency của Java
  "jcip-07": ["modconc-04", "java-05"],                   // huỷ task ↔ structured concurrency giải lại bài này; virtual thread
  "jcip-08": ["java-07", "java-06"],                      // NGUỒN GỐC công thức sizing ↔ bài dùng lại công thức Goetz; TaskQueue
  "jcip-10": ["java-04", "java-10"],                      // deadlock ↔ đọc thread dump; bẫy deadlock REQUIRES_NEW
  "jcip-11": ["java-07", "wgjd-07", "mjia-07"],           // Amdahl, chi phí thread ↔ capacity planning; đo hiệu năng; parallel stream
  "jcip-13": ["java-04", "modconc-03"],                   // ReentrantLock ↔ ReentrantLock=WAITING; cơ chế concurrency hiện đại
  "jcip-14": ["modconc-04", "wgjd-16"],                   // AQS, synchronizer ↔ structured concurrency; concurrency nâng cao
  "jcip-15": ["wgjd-17", "modconc-03"],                   // CAS, nonblocking ↔ nội tại JVM; cơ chế hiện đại
  "jcip-16": ["wgjd-05", "java-03"],                      // JMM ↔ JMM ở WGJD; sync≠blocking

  // ---- Optimizing Cloud Native Java ↔ WGJD (nội tại JVM), sysprog (kernel),
  //      java (ứng dụng), jcip & modern-concurrency (concurrency), ddia & kafka (phân tán) ----
  "ocnj-01": ["wgjd-07", "java-07"],              // bảy đại lượng ↔ hiệu năng Java; ↔ capacity planning dùng chính chúng
  "ocnj-02": ["wgjd-07"],                         // phương pháp luận đo ↔ đo hiệu năng
  "ocnj-03": ["wgjd-04", "wgjd-17"],              // classloading, bytecode, JIT ↔ class file; ↔ nội tại JVM hiện đại
  "ocnj-04": ["wgjd-07", "sysprog-05"],           // GC, TLAB, allocation ↔ GC và JIT làm gì sau lưng bạn; ↔ bộ cấp phát bộ nhớ tầng C
  "ocnj-05": ["wgjd-12"],                         // GC ergonomics ↔ chạy Java trong container
  "ocnj-06": ["wgjd-04", "wgjd-17"],              // JIT, code cache, AOT ↔ bytecode; ↔ nội tại JVM hiện đại
  "ocnj-07": ["sysprog-06", "sysprog-10"],        // cache, context switch ↔ luồng và lập lịch kernel
  "ocnj-08": ["wgjd-12"],                         // image, container, mạng ↔ chạy Java trong container
  "ocnj-09": ["wgjd-12", "java-01"],              // triển khai, canary ↔ container; ↔ hành trình một request
  "ocnj-10": ["java-02"],                         // chẩn đoán hệ phân tán ↔ giải phẫu các timeout
  "ocnj-11": ["java-02", "java-06"],              // Micrometer, OTel ↔ đặt ngưỡng timeout bằng số thật; ↔ TaskQueue sinh ra metric pool
  "ocnj-12": ["java-04", "wgjd-07"],              // JFR, safepointing bias ↔ đọc thread dump; ↔ đo hiệu năng
  "ocnj-13": ["jcip-11", "modconc-02", "java-05"],// Amdahl, CAS, virtual thread ↔ ba tầng khác của cùng câu hỏi
  "ocnj-14": ["ddia-10", "kafka-06"],             // CAP, Paxos, Raft ↔ nhất quán và consensus; ↔ nội tại Kafka
  "ocnj-15": ["modconc-04", "modconc-05", "wgjd-18"], // structured concurrency, scoped values ↔ hai chương chuyên đề; ↔ Java trong tương lai

  // ---- Java Persistence ↔ ddia (lý thuyết dữ liệu), java (bẫy production),
  //      spring-start (nhập môn Spring), jcip (race condition), spring-security ----
  "jpa-01": ["ddia-03"],                                      // paradigm mismatch ↔ mô hình dữ liệu và ngôn ngữ truy vấn
  "jpa-04": ["springstart-14"],                               // Spring Data JPA đầy đủ ↔ lưu trữ dữ liệu với Spring Data nhập môn
  "jpa-10": ["java-09"],                                      // persistence context ↔ Connection trong ThreadLocal, cùng một ranh giới transaction
  "jpa-11": ["ddia-08", "java-10", "springstart-13", "jcip-02"], // transaction ↔ isolation lý thuyết; bẫy production; nhập môn; lost update ↔ check-then-act
  "jpa-12": ["java-08"],                                      // n+1 và fetch strategy ↔ giữ connection quá lâu khi sizing pool
  "jpa-14": ["springstart-03", "springstart-12"],             // mẫu DAO, DI ↔ wiring bean; ↔ data source
  "jpa-16": ["springstart-10", "springsec-11"],               // Spring Data REST ↔ REST service viết tay; ↔ phân quyền cấp phương thức
  "jpa-17": ["ddia-03"],                                      // tham chiếu document ↔ mô hình document so với quan hệ
  "jpa-20": ["springstart-15"],                               // kiểm thử persistence ↔ kiểm thử ứng dụng Spring

  // ---- Effective Java ↔ Modern Java (lambda, stream, Optional, default method),
  //      JPA (equals/hashCode entity), JCiP (đồng bộ hoá), WGJD (đo hiệu năng), DDIA (encoding) ----
  "ej-03": ["jpa-08", "jpa-10"],                    // hợp đồng equals/hashCode ↔ equality của value type trong Set; entity detached
  "ej-04": ["mjia-13"],                             // Item 21 thiết kế interface cho hậu thế ↔ default method
  "ej-07": ["mjia-03", "mjia-05", "mjia-07"],       // lambda; dùng stream; song song hoá stream
  "ej-08": ["mjia-11"],                             // Item 55 Optional ↔ dùng Optional thay null
  "ej-09": ["wgjd-07"],                             // Item 67 tối ưu thận trọng ↔ hiểu hiệu năng Java, đo trước
  "ej-11": ["jcip-02", "jcip-03", "jcip-05"],       // đồng bộ hoá, visibility, tiện ích concurrency ↔ thread safety, sharing objects, building blocks
  "ej-12": ["ddia-05"],                             // Item 85 tránh Java serialization ↔ encoding và tiến hoá schema

  // ---- PostgreSQL 14 Internals ↔ DDIA (isolation, lưu trữ, replication), JPA (lock, transaction) ----
  "pg-02": ["ddia-08", "jpa-11"],     // isolation level trong PG ↔ lý thuyết isolation; transaction/lost update trong JPA
  "pg-04": ["ddia-08"],               // snapshot trong PG ↔ snapshot isolation (DDIA ch.8 trích dẫn chính sách này)
  "pg-10": ["ddia-04"],               // WAL ↔ write-ahead log trong B-tree
  "pg-11": ["ddia-06"],               // wal_level & WAL ↔ replication dựa trên log
  "pg-13": ["jpa-11"],                // row-level lock ↔ pessimistic lock (SELECT … FOR UPDATE)
  "pg-25": ["ddia-04"],               // B-tree cài đặt thật ↔ B-tree trong lý thuyết lưu trữ

  // ---- Java Under the Hood ↔ WGJD, OCNJ (JVM/GC/JIT/profiling), JCiP & Modern Concurrency (JMM, VT),
  //      Java Scalability (container, @Transactional), Effective Java, Spring nhập môn ----
  "uh-02": ["wgjd-04", "wgjd-05"],              // javap, constant pool, opcode ↔ class file & bytecode; count++ lost update ↔ §5.5 lost update qua bytecode
  "uh-03": ["wgjd-04"],                         // class loader, uỷ quyền, liên kết, module ↔ §4.1–4.2 class loading
  "uh-06": ["wgjd-17", "ocnj-06"],              // vtable/itable, gọi method ↔ §17.1 gọi virtual/interface; interpreter, klass word & vtable
  "uh-07": ["ocnj-06", "wgjd-07"],              // tiered C1/C2, code cache, log biên dịch ↔ JIT trong HotSpot; §7.6 JIT HotSpot
  "uh-08": ["wgjd-07"],                         // inlining, mono/megamorphic, deoptimization ↔ §7.6.3–7.6.6
  "uh-09": ["ocnj-06"],                         // CDS/AOT cache/native image ↔ AOT, GraalVM
  "uh-10": ["ocnj-04", "wgjd-07"],              // mark–sweep, GC root, thế hệ, TLAB ↔ cùng các khái niệm; §7.5 GC cơ bản
  "uh-11": ["ocnj-05"],                         // region, mixed GC, remembered set, Full GC của G1 ↔ mục G1
  "uh-12": ["ocnj-05"],                         // ZGC load barrier, Shenandoah forwarding ↔ concurrent evacuation, forwarding pointer, ZGC
  "uh-13": ["java-07", "wgjd-12", "ocnj-09"],   // CPU limit = CFS throttling ↔ §3.1 sizing pool; hiệu năng trong container; Container và GC, OOME
  "uh-14": ["ocnj-12"],                         // heap dump, dominator tree ↔ memory profiling, heap dump
  "uh-15": ["ej-02"],                           // SoftReference cache, Cleaner, ThreadLocal rò rỉ ↔ Item 7 tham chiếu lỗi thời, Item 8 finalizer/cleaner
  "uh-16": ["jcip-16", "wgjd-05", "ocnj-13"],   // reordering, happens-before, safe publication ↔ JMM ở ba cuốn (VarHandle ở OCNJ)
  "uh-17": ["jcip-13"],                         // synchronized vs ReentrantLock khi tranh chấp ↔ §13.2/13.4 hiệu năng, chọn khoá
  "uh-18": ["ocnj-05", "java-04"],              // safepoint, stop-the-world ↔ JVM safepoint; thread Java = thread OS, thread dump
  "uh-19": ["java-05", "modconc-02", "modconc-03"], // pinning, ThreadLocal, dời nghẽn ↔ bẫy production; pinning; continuation & ForkJoinPool
  "uh-20": ["jcip-14", "mjia-07"],              // AQS ↔ §14.5–14.6 AbstractQueuedSynchronizer; commonPool/parallelStream ↔ stream song song
  "uh-21": ["wgjd-17"],                         // invokedynamic, LambdaMetafactory, StringConcatFactory, hidden class ↔ §17.4–17.7
  "uh-22": ["ej-05"],                           // type erasure, TypeReference ↔ Item 28 list vs mảng (erasure), Item 33 type token
  "uh-23": ["java-09", "wgjd-17", "springstart-06"], // proxy & self-invocation ↔ @Transactional proxy; reflection/MethodHandle/proxy; Spring AOP
  "uh-24": ["ej-10"],                           // chi phí exception làm luồng điều khiển ↔ Item 69
  "uh-25": ["ocnj-12"],                         // jcmd, JFR, flame graph, async-profiler ↔ chương Profiling

  // ---- Cloud Native Spring ↔ Kubernetes, Kafka, DDIA, Fundamentals of DevOps ----
  "cnspring-04": ["k8sbook-08"],                // cấu hình tách ngoài, config server ↔ ConfigMap và Secret
  "cnspring-06": ["kuar-02", "k8sbook-02"],     // image, layer, Buildpacks ↔ tạo và chạy container
  "cnspring-07": ["k8sbook-15", "k8sbook-11"],  // Deployment, Service cho Spring Boot ↔ cùng object nhìn từ Kubernetes
  "cnspring-10": ["kafka-04", "saspring-08"],   // Spring Cloud Stream, consumer group ↔ consumer Kafka; kiến trúc event-driven
  "cnspring-15": ["devops-05"],                 // GitOps, pipeline ↔ CI/CD nói chung

  // ---- Fundamentals of DevOps ↔ Kubernetes, observability, dữ liệu, trục Senior Java ----
  "devops-01": ["sj-02"],                       // điểm vào giai đoạn DevOps nền tảng
  "devops-03": ["kuar-10", "saspring-14"],      // orchestration ↔ Deployment; triển khai Spring trên Kubernetes
  "devops-09": ["ddia-06", "ddia-07"],          // replication, partitioning trong vận hành ↔ lý thuyết
  "devops-10": ["ocnj-10", "cnspring-13"],      // log, metric, trace, alert ↔ observability trong Java và Spring

  // ---- Learning DDD ↔ JPA, DDIA, Cloud Native Spring ----
  "ddd-06": ["jpa-03"],                         // domain model ↔ domain model và metadata khi ánh xạ
  "ddd-07": ["ddia-12"],                        // event sourcing ↔ event sourcing và stream trong DDIA
  "ddd-09": ["ddia-12", "kafka-08"],            // outbox, saga ↔ change data capture; exactly-once

  // ---- Software Architecture with Spring ↔ Spring Security, Cloud Native Spring, OCNJ, Spring nhập môn ----
  "saspring-07": ["cnspring-09"],               // gateway, circuit breaker ↔ cùng pattern trong Polar Bookshop
  "saspring-10": ["springsec-13", "cnspring-11"], // bảo mật kiến trúc ↔ OAuth 2, OpenID Connect
  "saspring-12": ["springstart-15"],            // chiến lược kiểm thử ↔ kiểm thử ứng dụng Spring
  "saspring-13": ["ocnj-02"],                   // tối ưu hiệu năng ↔ phương pháp luận kiểm thử hiệu năng
};
