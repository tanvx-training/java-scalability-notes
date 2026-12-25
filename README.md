# Java / Spring Boot Scalability — Bộ tài liệu chuyên sâu

Bộ ghi chú nghiên cứu về khả năng mở rộng (scalability) của ứng dụng Java/Spring Boot trên Tomcat: đi từ tầng TCP/kernel → Tomcat internals → JVM concurrency → capacity planning định lượng. Mỗi tài liệu độc lập đọc được, nhưng được thiết kế thành một mạch kiến thức có tham chiếu chéo.

## Cấu trúc chủ đề

### Chủ đề I — Connection & Request Lifecycle
| # | Tài liệu | Nội dung chính |
|---|---|---|
| 01 | [Hành trình một request](./sources/java/scalability/01-connection-request-flow.md) | 3-way handshake, SYN/Accept Queue, `somaxconn` cắt ngọn `accept-count`, mã nguồn Acceptor + LimitLatch, Poller/epoll (C10K), keep-alive, bảng "5 cánh cửa", playbook chẩn đoán 5 phút, thí nghiệm tự kiểm chứng |
| 02 | [Giải phẫu các Timeout](./sources/java/scalability/02-timeouts-and-exceptions.md) | 4 lỗi ở tầng gói tin (SYN retransmit, RST, FIN), ai-là-người-ngắt, retry + idempotency key, idle-timeout lệch pha client/LB/server, timeout budget giảm dần, bảng chẩn đoán 2h sáng |

### Chủ đề II — Concurrency Model
| # | Tài liệu | Nội dung chính |
|---|---|---|
| 03 | [Sync ≠ Blocking, Async ≠ Non-blocking](./sources/java/scalability/03-sync-async-blocking-nonblocking.md) | Hai trục độc lập, cơ chế từng ô (socketRead0, Selector, event loop), bẫy `@Async` + JDBC và pool 8 thread mặc định, BlockHound, cây quyết định chọn mô hình |
| 04 | [Thread Lifecycle & bí ẩn RUNNABLE](./sources/java/scalability/04-java-thread-lifecycle.md) | 6 trạng thái + điều kiện chuyển, ranh giới JVM/kernel (vì sao chờ DB vẫn RUNNABLE), bảng đối chiếu JVM state vs Linux state, ReentrantLock=WAITING, đọc thread dump bằng pattern đỉnh stack, bẫy jstack với virtual thread (bài học Netflix) |
| 05 | [Virtual Threads](./sources/java/scalability/05-virtual-threads.md) | Mount/unmount/continuation từng bước, carrier = ForkJoinPool ≈ số core, scale-not-speed, pinning + JEP 491 (Java 24), Semaphore thay pool, ThreadLocal/ScopedValue, điểm nghẽn dời sang connection pool |

### Chủ đề III — Capacity Planning & Pool Sizing
| # | Tài liệu | Nội dung chính |
|---|---|---|
| 06 | [Tomcat TaskQueue internals](./sources/java/scalability/06-tomcat-threadpool-taskqueue.md) | Mã nguồn `TaskQueue.offer()` "nói dối" (thread-trước-queue-sau, ngược executor chuẩn), phép tính latency khi queue vô hạn, cascading failure, van 2 tầng (max-queue-capacity vs Bulkhead), Bulkhead-concurrency ≠ Bucket4j-rate |
| 07 | [Thread pool sizing](./sources/java/scalability/07-threadpool-sizing.md) | Chi phí thật của thread (10GB off-heap, context switch), công thức Goetz `core×U×(1+W/C)` + trực giác đằng sau, Little's Law → capacity, container-aware JVM (cgroup/CFS throttling), Cloud Run concurrency phải khớp threads.max, 2 kiểu nghẽn cùng triệu chứng |
| 08 | [DB connection pool sizing](./sources/java/scalability/08-database-connection-pool-sizing.md) | Chuỗi 5 phép tính: 1600 RPS → 5 instance → Hikari 17 → 85 tổng → 17 execute → 8 core DB; vì sao more-connections-is-slower (Oracle RWP ~50×), 3 con số 17/85/max_connections, 4 ca giữ-connection-quá-lâu kèm code fix, virtual threads dời van sang connection pool |

### Chủ đề IV — Transaction Management
| # | Tài liệu | Nội dung chính |
|---|---|---|
| 09 | [Proxy & ThreadLocal trong @Transactional](./sources/java/scalability/09-transactional-proxy-threadlocal.md) | Tắt `autoCommit`, cơ chế AOP Proxy (JDK Dynamic vs CGLIB), `TransactionInterceptor`, cất Connection vào `ThreadLocal` via `TransactionSynchronizationManager`, lý do self-invocation lơ annotation |
| 10 | [Năm cái bẫy @Transactional](./sources/java/scalability/10-transactional-five-traps.md) | 5 bẫy production: Annotation bị lơ, Captive Connection (I/O REST call trong Transaction), Exception Mismatch (Unchecked vs Checked), Transactional Event Listener, Deadlock `REQUIRES_NEW` |

### System Programming — Lập trình hệ thống (UIUC CS 241)
| # | Tài liệu | Nội dung chính |
|---|---|---|
| — | [`sources/java/sysprog/`](./sources/java/sysprog/) | Bản dịch tiếng Việt đầy đủ **System Programming Coursebook** (University of Illinois, CS 241 — B. Venkatesh, L. Angrave et al.), giấy phép **CC BY 4.0**. 18 chương: C, tiến trình, bộ cấp phát bộ nhớ, luồng, đồng bộ hoá, deadlock, bộ nhớ ảo & IPC, lập lịch, mạng, hệ thống tệp, tín hiệu, bảo mật và các chủ đề nâng cao. Xem [mục lục đầy đủ](./sources/java/sysprog/README.md). |

## Phương pháp tiếp thu & Lộ trình đọc

### 🔄 Vòng xoay tiếp thu 4 bước (Learning Flywheel)
```mermaid
flowchart TD
    A["1. Mental Model<br/>(Hiểu tư duy bản chất & 4 tài nguyên)"] --> B["2. Code & Metric Deep Dive<br/>(Mổ xẻ mã nguồn Tomcat/JVM/AOP & Metrics)"]
    B --> C["3. Simulation Lab<br/>(Tái hiện sự cố quá tải với k6/Docker)"]
    C --> D["4. Self-Assessment<br/>(Tự kiểm chứng & trả lời câu hỏi phỏng vấn)"]
    D --> A
```

### 🎯 Lộ trình đọc khuyến nghị theo vai trò
* **Backend Engineer (Med-Senior):** [01](./sources/java/scalability/01-connection-request-flow.md) → [03](./sources/java/scalability/03-sync-async-blocking-nonblocking.md) → [04](./sources/java/scalability/04-java-thread-lifecycle.md) → [05](./sources/java/scalability/05-virtual-threads.md) → [08](./sources/java/scalability/08-database-connection-pool-sizing.md) → [09](./sources/java/scalability/09-transactional-proxy-threadlocal.md) → [10](./sources/java/scalability/10-transactional-five-traps.md) *(Nắm vững Request Flow, Threading, Sizing và Transaction Traps)*.
* **SRE / DevOps Engineer:** [01](./sources/java/scalability/01-connection-request-flow.md) → [02](./sources/java/scalability/02-timeouts-and-exceptions.md) → [06](./sources/java/scalability/06-tomcat-threadpool-taskqueue.md) → [07](./sources/java/scalability/07-threadpool-sizing.md) *(Nắm Kernel Queue, Timeouts, OS Limits và Container Throttling)*.
* **Software Architect / Tech Lead:** [06](./sources/java/scalability/06-tomcat-threadpool-taskqueue.md) → [07](./sources/java/scalability/07-threadpool-sizing.md) → [08](./sources/java/scalability/08-database-connection-pool-sizing.md) → [05](./sources/java/scalability/05-virtual-threads.md) → [10](./sources/java/scalability/10-transactional-five-traps.md) *(Nắm System Sizing, Architectural Limits, Virtual Threads và Ranh giới Transaction)*.
* **Đang chữa cháy production:** [02](./sources/java/scalability/02-timeouts-and-exceptions.md) (tra lỗi socket/timeout) → [04](./sources/java/scalability/04-java-thread-lifecycle.md) §6 (đọc Thread Dump) → [10](./sources/java/scalability/10-transactional-five-traps.md) (check cạn connection do Transaction) → [06](./sources/java/scalability/06-tomcat-threadpool-taskqueue.md)/[07](./sources/java/scalability/07-threadpool-sizing.md)/[08](./sources/java/scalability/08-database-connection-pool-sizing.md) (tuỳ điểm nghẽn).

## 📊 Bảng tra cứu Prometheus & Micrometer Metrics cốt lõi

| Tầng / Chủ đề | Metrics quan trọng | Mô tả & Cảnh báo cần đặt Alert |
|---|---|---|
| **OS Kernel & Network** | `node_netstat_TcpExt_ListenOverflows`<br/>`node_netstat_TcpExt_ListenDrops` | Tăng khi Accept Queue bị tràn do Tomcat `accept()` không kịp. Alert: `rate > 0`. |
| **Tomcat Thread Pool** | `tomcat.threads.busy`<br/>`tomcat.threads.config.max` | Tỷ lệ `busy / max > 80%` liên tục cảnh báo cạn Worker Threads. |
| **JVM Threading** | `jvm.threads.live`<br/>`jvm.threads.states{state="blocked/waiting"}` | Theo dõi số lượng thread đang nằm ở trạng thái nghẽn hoặc chờ khóa lock. |
| **Virtual Threads** | `jdk.VirtualThreadPinned`<br/>`jvm.threads.virtual.pinned` | Cảnh báo khi Virtual Thread bị pinned vào Carrier Thread do khối `synchronized`. |
| **HikariCP Connection Pool** | `hikaricp.connections.active`<br/>`hikaricp.connections.pending`<br/>`hikaricp.connections.timeout` | `pending > 0` nghĩa là request đang phải xếp hàng chờ DB Connection. Alert ngay khi `timeout > 0`. |
| **Spring Transactions** | `spring.data.repository.invocations`<br/>`hikaricp.connections.usage` | Thời gian giữ Connection kéo dài bất thường cảnh báo cạm bẫy Transaction bọc I/O (Bẫy 2). |

## Năm nguyên tắc xuyên suốt

1. **Connection ≠ Request ≠ Thread ≠ DB connection** — bốn tài nguyên, bốn giới hạn, bốn cách tràn khác nhau.
2. **Throughput = mắt xích hẹp nhất** trong chuỗi `concurrency nền tảng → threads.max → connection pool → DB core`; nới mắt khác chỉ dời chỗ xếp hàng.
3. **Queue vô hạn không chống quá tải — nó giấu quá tải** (đổi triệu chứng dễ thấy lấy triệu chứng khó thấy).
4. **Đo, đừng đoán** — mọi công thức chỉ cho điểm xuất phát; chốt số bằng load test + metrics (Deming: *"Without data you're just another person with an opinion."*).
5. **Framework che giấu phức tạp chứ không xoá nó** — lúc 2 giờ sáng, hiểu tầng dưới quyết định gỡ trong 15 phút hay 15 tiếng.

## Ảnh minh hoạ

Thư mục [`sources/java/scalability/images/`](./sources/java/scalability/images/) — 21 hình được nhúng đúng ngữ cảnh trong từng tài liệu.

---

## 🗂️ Cấu trúc repo

```
.
├── sources/            # MỌI nguồn học (markdown + ảnh) — cấp 1 = nhóm, cấp 2 = một nguồn
│   ├── README.md       # quy ước đặt tên, cách thêm nguồn mới
│   ├── kubernetes/     # certs/ · kubernetes-in-action/ · ckad-study-guide/ · cka-study-guide/ · cks-study-guide/ · kubernetes-up-and-running/
│   ├── java/           # spring-start/ · modern-java/ · effective-java/ · wgjd/ · under-hood/ · jcip/ · ocnj/ · jpa/
│   │                   # scalability/ (series 10 bài) · modern-concurrency/ · spring-security/ · sysprog/
│   ├── data/           # ddia/ · pg-internals/ · kafka/
│   └── plans/          # senior-java/ · flashsale/
├── originals/          # bản gốc KHÔNG lên web: PDF sách, zip mã nguồn lab — cùng cây với sources/
├── webapp/             # DevPrep — vanilla JS, không build
│   ├── js/data/<lĩnh vực>/   # dữ liệu học tập; fields.js khai `source` trỏ về thư mục nguồn
│   ├── scripts/        # dev.sh · build-content.sh · check-data.mjs · tests/
│   └── content/        # ảnh gương của sources/, sinh lúc chạy (gitignored)
├── docs/               # deploy-offline.md · superpowers/ (spec & kế hoạch từng lần tích hợp)
└── Dockerfile · docker-compose.yml · .github/workflows/deploy-pages.yml
```

PDF sách gốc và mã nguồn lab dạng zip nằm trong [`originals/`](./originals/), cùng cây thư mục với `sources/`, và **không** được đưa vào bản deploy hay image Docker. Chi tiết quy ước: [`sources/README.md`](./sources/README.md).

## 📚 DevPrep — nền tảng học đa lĩnh vực

Ngoài mảng Java, repo còn chứa bộ tài liệu luyện thi **CKAD/CKA/CKS**, bản dịch **System Programming Coursebook**, bản dịch **Kubernetes in Action**, bản dịch **CKAD Study Guide**, bản dịch **CKA Study Guide**, bản dịch **CKS Study Guide**, bản dịch **Kubernetes: Up and Running**, bản dịch **Modern Java in Action**, bản dịch **Effective Java**, bản dịch **The Well-Grounded Java Developer**, series **Java Under the Hood**, bản dịch **Java Concurrency in Practice**, bản dịch **Optimizing Cloud Native Java**, bản dịch **Java Persistence with Spring Data and Hibernate**, bản dịch **Designing Data-Intensive Applications**, bản dịch **PostgreSQL 14 Internals**, bản dịch **Kafka: The Definitive Guide**, bản dịch **Modern Concurrency in Java**, bản dịch **Spring Start Here**, bản dịch **Spring Security in Action**, **Lộ trình Senior Java** (chương trình tự học 24 tháng), **pet project FlashSale** (dự án thực chiến 24 tuần) và web app **DevPrep** để học/ôn tập/thi thử cả mười bảy lĩnh vực:

| Thành phần | Mô tả |
|---|---|
| [`sources/kubernetes/certs/CKAD-Prerequisites.md`](./sources/kubernetes/certs/CKAD-Prerequisites.md) | Kiến thức nền: Linux, vim, Docker, YAML |
| [`sources/kubernetes/certs/CKAD-Study-Guide.md`](./sources/kubernetes/certs/CKAD-Study-Guide.md) | Lộ trình học 8–10 tuần + chiến lược làm bài thi |
| [`sources/kubernetes/certs/CKAD-Cheat-Sheet.md`](./sources/kubernetes/certs/CKAD-Cheat-Sheet.md) | Tra cứu nhanh lệnh & YAML mẫu theo 20 chủ đề |
| [`sources/kubernetes/certs/`](./sources/kubernetes/certs/) (CKA-*, CKS-*) | Study guide + cheat sheet cho CKA (quản trị cluster) và CKS (bảo mật) |
| [`sources/java/sysprog/`](./sources/java/sysprog/) | Bản dịch tiếng Việt System Programming Coursebook (UIUC CS 241), 18 chương, CC BY 4.0 |
| [`sources/kubernetes/kubernetes-in-action/`](./sources/kubernetes/kubernetes-in-action/) | Bản dịch tiếng Việt *Kubernetes in Action*, ấn bản 2 (Marko Lukša, Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 18 chương, 204 hình. Đọc trong app ở lĩnh vực Kubernetes. |
| [`sources/kubernetes/ckad-study-guide/`](./sources/kubernetes/ckad-study-guide/) | Bản dịch tiếng Việt *Certified Kubernetes Application Developer (CKAD) Study Guide*, ấn bản 2 (Benjamin Muschko, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 23 chương + 2 phụ lục (đáp án, hướng dẫn ôn thi), 59 hình. Đọc trong app ở lĩnh vực Kubernetes, kèm lộ trình nước rút ôn thi 6 tuần. |
| [`sources/kubernetes/cka-study-guide/`](./sources/kubernetes/cka-study-guide/) | Bản dịch tiếng Việt *Certified Kubernetes Administrator (CKA) Study Guide*, ấn bản 2 (Benjamin Muschko, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 22 chương + 1 phụ lục đáp án, 50 hình. Đọc trong app ở lĩnh vực Kubernetes, kèm lộ trình nước rút ôn thi 6 tuần. |
| [`sources/kubernetes/cks-study-guide/`](./sources/kubernetes/cks-study-guide/) | Bản dịch tiếng Việt *Certified Kubernetes Security Specialist (CKS) Study Guide* (Benjamin Muschko, O'Reilly 2023) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 7 chương + 1 phụ lục đáp án, 36 hình. Đọc trong app ở lĩnh vực Kubernetes, kèm lộ trình nước rút ôn thi 5 tuần. |
| [`sources/kubernetes/kubernetes-up-and-running/`](./sources/kubernetes/kubernetes-up-and-running/) | Bản dịch tiếng Việt *Kubernetes: Up and Running*, ấn bản 3 (Brendan Burns, Joe Beda, Kelsey Hightower, Lachlan Evenson — O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 22 chương + 1 phụ lục, 18 hình. Đọc trong app ở lĩnh vực Kubernetes, kèm lộ trình đọc 9 tuần. |
| [`sources/java/spring-start/`](./sources/java/spring-start/) | Bản dịch tiếng Việt *Spring Start Here* (Laurențiu Spilcă, Manning 2021) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 15 chương + 1 hướng dẫn học, 179 hình. Đọc trong app ở lĩnh vực Spring Start Here, kèm lộ trình đọc 8 tuần. |
| [`sources/java/spring-security/`](./sources/java/spring-security/) | Bản dịch tiếng Việt *Spring Security in Action*, ấn bản 2 (Laurentiu Spilca, Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 17 chương (2–18), 142 hình. Đọc trong app ở lĩnh vực Spring Security, kèm lộ trình đọc 9 tuần. |
| [`sources/plans/senior-java/`](./sources/plans/senior-java/) | Kế hoạch tự học 24 tháng từ Mid-level lên Senior Java + DevOps: 4 giai đoạn (Java/Spring, DevOps, K8s/Cloud, System Design) + hướng dẫn học với kho tài nguyên + **kế hoạch học tập cá nhân 104 tuần gắn ngày** (05/10/2026 → 01/10/2028, "một dự án, mọi cuốn sách": FlashSale là phòng lab của trục Senior, sách đọc just-in-time; sắp xếp thời gian, cách học và ghi chép, thực hành, 10 sợi chỉ xuyên stack, đo lường và review, mẫu ghi chép) — 13 tài liệu. Đọc trong app ở lĩnh vực Lộ trình Senior Java, kèm ma trận năng lực 96 tiêu chí; lịch 104 tuần là trang 🗓️ Kế hoạch tuần. |
| [`sources/plans/flashsale/`](./sources/plans/flashsale/) | Pet project FlashSale 24 tuần: nền tảng flash sale chịu tải cao, event-driven — kế hoạch, thiết lập môi trường, 6 giai đoạn (modular monolith → chịu tải → event-driven → production-grade → góc nhìn SA), security xuyên suốt, quy ước & tự đánh giá; 10 tài liệu. Đọc trong app ở lĩnh vực Pet project FlashSale, lộ trình tick theo từng buổi. |
| [`sources/java/modern-concurrency/`](./sources/java/modern-concurrency/) | Bản dịch tiếng Việt *Modern Concurrency in Java* (O'Reilly, ISBN 9781098165406) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 8 chương, 19 hình. Đọc trong app ở lĩnh vực Modern Concurrency in Java. |
| [`sources/data/ddia/`](./sources/data/ddia/) | Bản dịch tiếng Việt *Designing Data-Intensive Applications*, ấn bản 2 (Martin Kleppmann, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 14 chương, 105 hình. Đọc trong app ở lĩnh vực Designing Data-Intensive Applications, kèm lộ trình đọc 12 tuần. |
| [`sources/data/pg-internals/`](./sources/data/pg-internals/) | Bản dịch tiếng Việt *PostgreSQL 14 Internals* (Egor Rogov, Postgres Professional 2023) — sách phát hành miễn phí nhưng không kèm giấy phép mở. 29 chương + phần mở đầu và lời kết, 146 hình. Đọc trong app ở lĩnh vực PostgreSQL 14 Internals, kèm lộ trình đọc 12 tuần. |
| [`sources/data/kafka/`](./sources/data/kafka/) | Bản dịch tiếng Việt *Kafka: The Definitive Guide*, ấn bản 2 (Gwen Shapira, Todd Palino, Rajini Sivaram, Krit Petty — O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 13 chương (2–14), 47 hình. Đọc trong app ở lĩnh vực Kafka: The Definitive Guide, kèm lộ trình đọc 11 tuần. |
| [`sources/java/wgjd/`](./sources/java/wgjd/) | Bản dịch tiếng Việt *The Well-Grounded Java Developer*, ấn bản 2 (Benjamin J. Evans, Jason Clark, Martijn Verburg — Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 16 chương (1–8, 11–18), 93 hình; chương 9 (Kotlin) và 10 (Clojure) không thuộc phạm vi bản dịch. Đọc trong app ở lĩnh vực The Well-Grounded Java Developer, kèm lộ trình đọc 12 tuần. |
| [`sources/java/under-hood/`](./sources/java/under-hood/) | Series tiếng Việt *Java Under the Hood* (bản thẩm định 10/2026; PDF không ghi tác giả hay giấy phép — giữ để học cá nhân): 26 bài, 6 chặng, từ class file và bytecode xuống class loading, vùng nhớ, object layout, JIT, G1/ZGC/Shenandoah, JMM, monitor, safepoint, virtual threads, invokedynamic, proxy, exception và jcmd/JFR/async-profiler. Chuyển từ PDF thành 27 tệp markdown (Bài 01 tách lộ trình series thành tệp 00) + 216 hình cắt từ trang PDF; PDF gốc trong `originals/java/under-hood/`, mã nguồn lab bài 14–26 trong `originals/java/under-hood/src/`. Đọc trong app ở lĩnh vực Java Under the Hood, kèm lộ trình 13 tuần / 52 mục và 24 câu phỏng vấn. |
| [`sources/java/jcip/`](./sources/java/jcip/) | Bản dịch tiếng Việt *Java Concurrency in Practice* (Brian Goetz với Tim Peierls, Joshua Bloch, Joseph Bowbeer, David Holmes, Doug Lea — Addison-Wesley 2006) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 13 chương (2–8, 10, 11, 13–16) + 1 phụ lục, 204 hình. Chương 1, 9 (GUI) và 12 (kiểm thử) không có trong bản dịch. Đọc trong app ở lĩnh vực Java Concurrency in Practice, kèm lộ trình đọc 10 tuần. |
| [`sources/java/ocnj/`](./sources/java/ocnj/) | Bản dịch tiếng Việt *Optimizing Cloud Native Java*, ấn bản 2 (Benjamin J. Evans, James Gough, Chris Newland — O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. Đủ 15 chương, 116 hình. Phụ lục A (microbenchmarking) và B (danh mục antipattern) không có trong bộ nguồn. Đọc trong app ở lĩnh vực Optimizing Cloud Native Java, kèm lộ trình đọc 12 tuần. |
| [`sources/java/jpa/`](./sources/java/jpa/) | Bản dịch tiếng Việt *Java Persistence with Spring Data and Hibernate* (Cătălin Tudose — Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. Đủ 20 chương, 127 hình. Đọc trong app ở lĩnh vực Java Persistence with Spring Data and Hibernate, kèm lộ trình đọc 13 tuần. |
| [`sources/java/modern-java/`](./sources/java/modern-java/) | Bản dịch tiếng Việt *Modern Java in Action* (Raoul-Gabriel Urma, Mario Fusco, Alan Mycroft — Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 21 chương, 100 hình. Đọc trong app ở lĩnh vực Modern Java in Action, kèm lộ trình đọc 12 tuần. |
| [`sources/java/effective-java/`](./sources/java/effective-java/) | Bản dịch tiếng Việt *Effective Java*, ấn bản 3 (Joshua Bloch — Addison-Wesley 2018) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 11 chương (2–12), đủ 90 Item, không có hình. Đọc trong app ở lĩnh vực Effective Java, kèm lộ trình đọc 10 tuần. |
| [`sources/java/cloud-native-spring/`](./sources/java/cloud-native-spring/) | Bản dịch tiếng Việt *Cloud Native Spring in Action* (Thomas Vitale, Manning) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 16 chương + 2 phụ lục, 154 hình. Đọc trong app ở lĩnh vực Cloud Native Spring in Action, kèm lộ trình đọc 14 tuần. |
| [`sources/fundamentals-of-devops/`](./sources/fundamentals-of-devops/) | Bản dịch tiếng Việt *Fundamentals of DevOps and Software Delivery* (Yevgeniy Brikman, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 11 chương, 100 hình. Đọc trong app ở lĩnh vực Fundamentals of DevOps and Software Delivery, kèm lộ trình đọc 12 tuần. |
| [`sources/learning-domain-driven-design/`](./sources/learning-domain-driven-design/) | Bản dịch tiếng Việt *Learning Domain-Driven Design* (Vlad Khononov, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 16 chương + 1 phụ lục, 140 hình. Đọc trong app ở lĩnh vực Learning Domain-Driven Design, kèm lộ trình đọc 8 tuần. |
| [`sources/java/software-architecture-with-spring/`](./sources/java/software-architecture-with-spring/) | Bản dịch tiếng Việt *Software Architecture with Spring* (Wanderson Xesquevixos, Packt) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 15 chương, 200 hình. Đọc trong app ở lĩnh vực Software Architecture with Spring, kèm lộ trình đọc 10 tuần. |
| [`sources/ai-engineering/`](./sources/ai-engineering/) | Bản dịch tiếng Việt *AI Engineering* (Chip Huyen, O'Reilly) — sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0. 10 chương, 162 hình. Đọc trong app ở lĩnh vực AI Engineering, kèm lộ trình đọc 12 tuần. |
| [`webapp/`](./webapp/) | **DevPrep** — web app học tập đa lĩnh vực (23 lĩnh vực): **bảy con đường học** (Kubernetes & Cloud · Java Backend · Data & Distributed · DevOps & Delivery · Kiến trúc & Thiết kế · AI Engineering · Dự án thực chiến) bao trên 23 lĩnh vực, **Hướng dẫn học** cho từng lĩnh vực / track / tài liệu, **🗓️ Kế hoạch tuần** (toàn cục: lịch 104 tuần gắn ngày, việc tuần này gom từ trục Senior + FlashSale/CKAD/CKA + chương sách và tick thẳng vào lộ trình, nhật ký giờ học so với mục tiêu, nợ tuần trước, nghi thức tuần/quý, mốc, toàn bộ lịch theo quý), thư viện theo sách → Phần, lộ trình tương tác (30 giáo trình, 1303 mục), thư viện tài liệu (345 tài liệu, đánh dấu đã đọc), ma trận năng lực (96 tiêu chí), flashcards spaced repetition (384 thẻ), trắc nghiệm (430 câu), thi thử bấm giờ, 22 labs, **🛠️ Thực hành** (chương trình thực hành theo buổi, chỉ có nội dung: CKA, CKAD trên cluster bạn tự dựng, Spring Security in Action trên project shop bạn tự dựng theo phụ lục A), tra cứu kubectl, tìm kiếm toàn cục không dấu, xuất/nhập tiến độ. Không cần build, không dependency. Chi tiết: [`webapp/README.md`](./webapp/README.md). |

### Chạy local

```bash
./webapp/scripts/dev.sh          # mở http://localhost:8888
```

### Deploy lên GitHub Pages

1. Push lên nhánh `main` — workflow [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) tự chạy.
2. Làm **một lần duy nhất**: vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
3. App sẽ có tại `https://<username>.github.io/<repo>/`.

### Triển khai lên server không có mạng

Đóng gói thành một image Docker tự chứa, chép sang bằng file zip, server chỉ `docker load` rồi chạy:
[`docs/deploy-offline.md`](./docs/deploy-offline.md). Lưu ý quan trọng nhất là **kiến trúc CPU đích** —
máy build là arm64, server thường là x86_64, và sai chỗ này thì lỗi chỉ lộ ra lúc `docker run` trên
chính máy không có internet để sửa.

Tiến độ học (lộ trình, flashcards, điểm thi thử…) được lưu trong `localStorage` của trình duyệt — không cần backend.


