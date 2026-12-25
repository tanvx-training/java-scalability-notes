// Dữ liệu module "Hướng dẫn học" — ba cấp:
//   fieldGuides[fieldId]  : cách học một LĨNH VỰC — lộ trình cấp module (steps) có
//                           điều kiện hoàn thành máy tính được, cách học, bẫy, tiêu chí xong.
//   trackGuides[trackId]  : cách học một TRACK lộ trình — nhịp, trước/trong/sau.
//   groupGuides[group]    : cách đọc một NHÓM tài liệu (sách) — khoá = docs[].group.
// Hướng dẫn đọc TỪNG tài liệu không viết tay: lib/guides.js suy từ lộ trình.
//
// steps[].done.kind ∈ track | roadmap | docs | doc | flashcards | quiz | exam | tracker | manual
//   track      { id, pct=100 }            — % mục đã tick của một track
//   roadmap    { pct=100 }                — % mục đã tick của cả lĩnh vực
//   docs       { readPct=100 }            — % tài liệu đã đánh dấu đọc
//   doc        { id }                     — một tài liệu đã đánh dấu đọc
//   flashcards { learnedPct=80 }          — % thẻ đã học ít nhất một lần
//   quiz       { seenPct=50, accuracy=70 }— % câu đã gặp và độ chính xác
//   exam       { bestPct=66 }             — điểm thi thử tốt nhất
//   tracker    { pct=100 }                — % tiêu chí ma trận năng lực
//   manual     {}                         — người học tự tick (lưu guide.manual)
// check-data.mjs (G1–G4) kiểm hình dạng, id, href và ngưỡng.

export const fieldGuides = {
  kubernetes: {
    tagline: "Từ Docker tới ba chứng chỉ CNCF — học bằng tay trên cluster thật, không học thuộc YAML.",
    audience: "Developer hoặc DevOps đã dùng Docker, muốn thi **CKAD → CKA → CKS** theo đúng thứ tự hoặc chỉ cần dùng Kubernetes vững ở công ty. Nếu chưa từng chạy container, bắt đầu từ tài liệu Kiến thức nền tảng trước.",
    hoursPerWeek: "8–10 giờ/tuần · 10 tuần cho mỗi chứng chỉ, cộng 9 tuần đọc nền nếu chọn đọc sách",
    prereqs: [
      "Linux terminal: `cd`, `grep`, pipe, `vim` ở mức sửa được file YAML không mất dòng.",
      "Docker: build image, chạy container, hiểu image ≠ container.",
      "YAML: thụt đầu dòng, list vs map, chuỗi phải trong nháy kép khi là số.",
      "Một cluster để tay chân: minikube, kind hoặc Killercoda — không có cluster thì đừng bắt đầu.",
    ],
    steps: [
      { id: "k8s-1", title: "Đọc Kiến thức nền tảng", desc: "Kiểm tra lỗ hổng Linux / vim / Docker / YAML trước khi vào giáo trình. Đọc xong thì đánh dấu đã đọc ở cuối bài.", href: "#/docs/prerequisites", done: { kind: "doc", id: "prerequisites" } },
      { id: "k8s-2", title: "Đọc nền: Kubernetes: Up and Running (nửa đầu)", desc: "Cuốn nhập môn của O'Reilly, 9 tuần. Xong ít nhất tuần 1–5 (cluster, kubectl, Pod, Service, Deployment) trước khi vào giáo trình CKAD để không phải vừa học khái niệm vừa luyện đề.", href: "#/roadmap/kuar", done: { kind: "track", id: "kuar", pct: 50 } },
      { id: "k8s-3", title: "Giáo trình CKAD — 10 tuần", desc: "Track xương sống của lĩnh vực: 55 bài, mỗi bài có lệnh và YAML để gõ lại. Tick một bài chỉ khi bạn làm lại được không nhìn tài liệu.", href: "#/roadmap/ckad", done: { kind: "track", id: "ckad" } },
      { id: "k8s-4", title: "Flashcards mỗi ngày", desc: "84 thẻ theo spaced repetition. Bắt đầu từ tuần 2 của CKAD, 10 phút mỗi ngày; mục tiêu học qua ít nhất 80 % số thẻ.", href: "#/flashcards", done: { kind: "flashcards", learnedPct: 80 } },
      { id: "k8s-5", title: "Trắc nghiệm theo domain", desc: "110 câu có giải thích. Dùng chế độ ưu tiên câu sai; mục tiêu gặp 60 % ngân hàng câu và đúng từ 75 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 60, accuracy: 75 } },
      { id: "k8s-6", title: "Luyện ngân hàng đề CKAD mỗi ngày", desc: "202 bài kiểu đề thi, gồm cả 22 lab trước đây: làm bộ đề hôm nay trên cluster của bạn, bấm giờ, rồi mới mở lời giải và tự chấm. Tự đánh dấu khi mức sẵn sàng ở trang Ngân hàng đề vượt 80 %.", href: "#/practice/ckad/bank", done: { kind: "manual" } },
      { id: "k8s-13", title: "Thực hành CKAD trên cluster lab", desc: "43 buổi: 26 buổi nền mượn từ chương trình CKA (tiến độ dùng chung), 13 chuyên đề CKAD, 2 buổi tốc độ và 2 đề mock trên chính 3 VM lab.", href: "#/practice/ckad", done: { kind: "manual" } },
      { id: "k8s-12", title: "Nước rút CKAD với CKAD Study Guide", desc: "Vòng ôn thứ hai trước khi thi thử, 6 tuần, bám sách luyện thi CKAD của Muschko: ưu tiên mục “Những điểm cốt yếu cho kỳ thi”, bấm giờ bài tập mẫu cuối chương, tuần cuối soát 5 domain bằng Phụ lục B.", href: "#/roadmap/ckadbook", done: { kind: "track", id: "ckadbook" } },
      { id: "k8s-7", title: "Thi thử đạt ≥ 80 %", desc: "Điểm đậu CKAD là 66 %, nhưng phòng thi thật chậm hơn — nhắm 80 % ở thi thử để có biên an toàn. Xem điểm theo domain để biết ôn gì.", href: "#/exam", done: { kind: "exam", bestPct: 80 } },
      { id: "k8s-8", title: "Đọc sâu: Kubernetes in Action", desc: "Sau CKAD, đọc cuốn của Lukša (ấn bản 2, 18 chương) để hiểu cơ chế bên dưới những lệnh đã thuộc. 9 tuần, mỗi mục có mục tiêu / bẫy / tự kiểm tra.", href: "#/roadmap/k8sbook", done: { kind: "track", id: "k8sbook" } },
      { id: "k8s-9", title: "Giáo trình CKA — 10 tuần", desc: "Góc nhìn admin: kubeadm, etcd, upgrade, troubleshooting (30 % đề). Khoảng nửa kiến thức trùng CKAD nên đi nhanh hơn ở tuần 4–7.", href: "#/roadmap/cka", done: { kind: "track", id: "cka" } },
      { id: "k8s-10", title: "Nước rút CKA với CKA Study Guide", desc: "Vòng ôn thứ hai, 6 tuần, bám sách luyện thi của Muschko: ưu tiên mục “Trọng tâm cho kỳ thi” và bấm giờ bài tập mẫu cuối chương.", href: "#/roadmap/ckabook", done: { kind: "track", id: "ckabook" } },
      { id: "k8s-11", title: "Giáo trình CKS — 10 tuần", desc: "Chỉ thi được khi CKA còn hiệu lực. Bảo mật chuyên sâu: CIS benchmark, AppArmor/seccomp, Trivy, Falco, audit logging.", href: "#/roadmap/cks", done: { kind: "track", id: "cks" } },
      { id: "k8s-14", title: "Nước rút CKS với CKS Study Guide", desc: "Vòng ôn thứ hai, 5 tuần, bám sách luyện thi CKS của Muschko: ưu tiên mục “Những điểm cốt yếu cho kỳ thi”, bấm giờ bài tập mẫu cuối chương, tuần cuối bù phần đề mới hơn sách (SBOM, KubeLinter, Cilium).", href: "#/roadmap/cksbook", done: { kind: "track", id: "cksbook" } },
    ],
    method: [
      { title: "Gõ lại, không copy", desc: "Mọi lệnh và YAML trong bài học đều để gõ lại trên cluster của bạn. Nút Copy dành cho lúc tra cứu, không dành cho lúc học." },
      { title: "Sinh YAML bằng lệnh, sửa bằng vim", desc: "Thói quen `k run … $do > pod.yaml` rồi sửa nhanh hơn viết từ đầu và ít lỗi thụt dòng. Đây là kỹ năng ăn điểm số một trong phòng thi." },
      { title: "Một tuần = học + thực hành cuối tuần + tick", desc: "Mỗi tuần trong giáo trình có mục “Thực hành cuối tuần” và “Hoàn thành khi”. Chỉ sang tuần sau khi làm xong hai mục đó, dù đã đọc hết bài." },
      { title: "Đọc sách để hiểu, làm giáo trình để thi", desc: "Ba cuốn sách nối vào tuần giáo trình bằng chip “📖 đọc thêm trong sách”. Bí ở khái niệm nào thì đọc chương đó, không đọc trọn cuốn giữa lúc luyện đề." },
      { title: "Tra cứu như trong phòng thi", desc: "Trang Thực hành nhanh có chế độ gọn để mở cạnh terminal, và thẻ “Trước giờ thi” cho từng chứng chỉ. Tập tra kubernetes.io/docs thay vì hỏi công cụ." },
    ],
    pitfalls: [
      "Học thuộc YAML thay vì hiểu cơ chế — đề thi đổi tên field là lúng túng.",
      "Xem lời giải lab trước khi tự làm trong thời gian mục tiêu.",
      "Nhảy thẳng vào CKA/CKS khi chưa làm được lab CKAD trong giờ.",
      "Đọc ba cuốn sách tuần tự từ đầu đến cuối rồi mới bắt đầu giáo trình — mất động lực trước khi chạm cluster.",
      "Không có cluster để tay chân — mọi thứ chỉ là lý thuyết đến ngày thi.",
    ],
    doneWhen: [
      "Thi thử ổn định ≥ 80 % và mọi lab làm xong trong thời gian mục tiêu.",
      "Đọc `kubectl describe pod` là chỉ ra được vì sao Pod không chạy, không cần Google.",
      "Dựng cluster bằng kubeadm, backup/restore etcd và upgrade một minor version không nhìn tài liệu.",
      "Có ít nhất một chứng chỉ thật, hoặc tự vận hành workload của mình trên Kubernetes ở công ty.",
    ],
  },

  sysprog: {
    tagline: "Hiểu máy tính từ tầng C và syscall — nền của mọi thứ bạn làm ở Java, Kubernetes hay Kafka.",
    audience: "Người đã lập trình được bằng một ngôn ngữ bất kỳ và dùng terminal Linux ở mức cơ bản; **không cần biết C trước**. Đây là bản dịch giáo trình CS 241 của University of Illinois, giấy phép CC BY 4.0.",
    hoursPerWeek: "6–8 giờ/tuần · 10 tuần",
    prereqs: [
      "Một máy Linux (VM, WSL2 hoặc container Ubuntu) có `gcc`, `make`, `gdb`, `valgrind`.",
      "Biết vòng lặp, hàm, mảng ở một ngôn ngữ bất kỳ.",
      "Sẵn sàng đọc lỗi segfault thay vì sợ nó.",
    ],
    steps: [
      { id: "sp-1", title: "Tuần 1–5: C, bộ nhớ, tiến trình, tín hiệu", desc: "Nửa đầu giáo trình đặt nền: mô hình bộ nhớ, con trỏ, malloc, fork/exec/wait, signal. Mỗi mục đọc đúng phần sách được chỉ rồi trả lời câu tự kiểm tra.", href: "#/roadmap/sysprog", done: { kind: "track", id: "sysprog", pct: 50 } },
      { id: "sp-2", title: "Ôn flashcard nửa đầu", desc: "90 thẻ chia theo chủ đề. Chọn đúng chủ đề đã học (C & Bộ nhớ, Tiến trình) và ôn tới khi qua ít nhất nửa bộ thẻ.", href: "#/flashcards", done: { kind: "flashcards", learnedPct: 50 } },
      { id: "sp-3", title: "Tuần 6–10: luồng, đồng bộ, bộ nhớ ảo, mạng, hệ thống tệp", desc: "Nửa sau là phần khó và cũng là phần dùng lại nhiều nhất khi đọc về JVM hay Kubernetes: mutex, condition variable, deadlock, mmap, socket.", href: "#/roadmap/sysprog", done: { kind: "track", id: "sysprog" } },
      { id: "sp-4", title: "Trắc nghiệm toàn giáo trình", desc: "110 câu, nhiều câu có đoạn C để đọc. Mục tiêu gặp 70 % ngân hàng và đúng từ 70 % — dưới ngưỡng thì quay lại chương tương ứng.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "sp-5", title: "Ba chương trình nhỏ tự viết", desc: "Một shell mini (fork/exec/pipe), một `malloc` đơn giản có free-list, và một server TCP echo đa luồng. Tự đánh dấu khi cả ba chạy được và qua `valgrind` không rò bộ nhớ.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Compile mọi đoạn code trong sách", desc: "Đọc C mà không chạy là đọc tiểu thuyết. Gõ lại, thêm `printf`, cố tình phá để xem lỗi gì xảy ra." },
      { title: "Vẽ bộ nhớ ra giấy", desc: "Stack, heap, con trỏ trỏ đi đâu — vẽ được thì hiểu; không vẽ được thì chưa hiểu, dù đọc trôi." },
      { title: "Dùng `gdb` và `valgrind` từ tuần 2", desc: "Hai công cụ này biến “không hiểu vì sao crash” thành “nhìn thấy dòng gây crash”. Đừng để tới tuần luồng mới học dùng." },
      { title: "Đọc man page trước khi Google", desc: "`man 2 fork`, `man 3 pthread_mutex_lock` — giáo trình cố tình dạy bạn đọc man page vì đó là cách nhanh nhất trong công việc thật." },
    ],
    pitfalls: [
      "Đọc chương luồng mà chưa vững con trỏ và bộ nhớ — mọi race condition sẽ chỉ là phép màu.",
      "Bỏ qua các câu tự kiểm tra vì “đọc hiểu rồi” — chúng được viết để lộ ra chỗ bạn chỉ tưởng là hiểu.",
      "Học trên macOS/Windows thuần: một số syscall và hành vi khác Linux; dùng VM hoặc WSL2.",
    ],
    doneWhen: [
      "Giải thích được vì sao chờ I/O trên Linux vẫn là RUNNABLE nhìn từ JVM (câu chuyện sẽ gặp lại ở lĩnh vực Java).",
      "Tự viết được shell mini, allocator và server TCP đa luồng chạy sạch dưới valgrind.",
      "Đọc một đoạn C dùng mutex/condvar và chỉ ra được deadlock tiềm ẩn.",
    ],
  },

  java: {
    tagline: "Mười bài đi từ TCP handshake tới @Transactional — để lúc 2 giờ sáng bạn gỡ sự cố trong 15 phút chứ không 15 tiếng.",
    audience: "Backend engineer Java/Spring Boot mức mid-senior, SRE vận hành dịch vụ Java, hoặc tech lead cần chốt số thread pool và connection pool bằng phép tính thay vì cảm tính. Series tự biên, đọc theo thứ tự.",
    hoursPerWeek: "3–4 giờ/tuần · 5–6 tuần nếu đọc kèm thí nghiệm",
    prereqs: [
      "Đã viết và deploy ít nhất một service Spring Boot có gọi database.",
      "Biết đọc log và metrics cơ bản (Actuator/Prometheus) — không cần biết Tomcat internals.",
      "Có Docker để dựng thí nghiệm k6 + Postgres trong các bài 01, 06–08.",
    ],
    steps: [
      { id: "jv-1", title: "Bài 01 — Hành trình một request", desc: "Bắt đầu ở tầng kernel: SYN/Accept Queue, Acceptor, Poller, worker thread. Làm thí nghiệm tự kiểm chứng cuối bài rồi đánh dấu đã đọc.", href: "#/docs/java-01", done: { kind: "doc", id: "java-01" } },
      { id: "jv-2", title: "Bài 02 — Giải phẫu các Timeout", desc: "Bốn lỗi ở tầng gói tin và ai là người ngắt. Đọc cùng bảng chẩn đoán 2h sáng — đây là bài tra cứu lại nhiều nhất.", href: "#/docs/java-02", done: { kind: "doc", id: "java-02" } },
      { id: "jv-3", title: "Chủ đề II — Concurrency Model (bài 03–05)", desc: "Sync/async ≠ blocking/non-blocking, vì sao chờ DB vẫn RUNNABLE, và virtual threads. Đọc xong nửa series (5/10 bài) thì bước này hoàn thành.", href: "#/docs", done: { kind: "docs", readPct: 50 } },
      { id: "jv-4", title: "Chủ đề III — Capacity Planning (bài 06–08)", desc: "TaskQueue “nói dối”, công thức Goetz, chuỗi 5 phép tính từ RPS ra số connection. Tính lại cho chính service của bạn khi đọc.", href: "#/docs", done: { kind: "docs", readPct: 80 } },
      { id: "jv-5", title: "Chủ đề IV — Transaction (bài 09–10)", desc: "Proxy, ThreadLocal và năm cái bẫy @Transactional. Đọc xong cả 10 bài thì lĩnh vực này khép lại.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "jv-6", title: "Áp dụng lên một service thật", desc: "Đo thread pool, Hikari pool và timeout budget của một service ở công ty theo bài 07–08; viết một ghi chú trước/sau. Tự đánh dấu khi có số liệu.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Đọc theo thứ tự, không nhảy", desc: "Bài sau tham chiếu bài trước bằng link ngay trong bài. Bài 06–08 giả định bạn đã hiểu RUNNABLE ở bài 04." },
      { title: "Làm thí nghiệm, không chỉ đọc", desc: "Bài 01, 06, 07, 08 có phần tái hiện sự cố bằng k6/Docker. Nhìn Accept Queue tràn một lần đáng hơn đọc mười lần." },
      { title: "Tính cho hệ của bạn", desc: "Mỗi công thức trong series chỉ cho điểm xuất phát. Thay số của service bạn vào, rồi kiểm bằng load test — “đo, đừng đoán”." },
      { title: "Dùng bảng tra cứu metrics", desc: "README của series có bảng Prometheus/Micrometer cốt lõi theo tầng. Gắn alert theo bảng đó là bước áp dụng nhanh nhất." },
    ],
    pitfalls: [
      "Đọc bài 05 (virtual threads) rồi bật `spring.threads.virtual.enabled=true` mà chưa đọc bài 08 — điểm nghẽn chỉ dời sang connection pool.",
      "Tăng `threads.max` khi thấy timeout mà chưa xác định CPU-bound hay I/O-bound (bài 02, 07).",
      "Coi công thức là kết luận: mọi con số trong series đều là điểm bắt đầu để load test.",
    ],
    doneWhen: [
      "Đọc thread dump là chỉ ra được thread nằm ở tầng nào (socketRead0, lock, GC) bằng pattern đỉnh stack.",
      "Chốt được `threads.max`, Hikari `maximumPoolSize` và `max_connections` cho một service kèm lý do bằng số.",
      "Kể được năm bẫy @Transactional và chỉ ra bẫy nào đang có trong code của bạn.",
    ],
  },

  "spring-security": {
    tagline: "Đọc Spring Security in Action ấn bản 2 có kỷ luật — 9 tuần từ filter chain tới OAuth 2 / OIDC.",
    audience: "Developer đã viết REST controller và hiểu dependency injection trong Spring Boot; **không cần biết Spring Security trước**. Nếu Spring còn mới, học lĩnh vực Spring Start Here trước.",
    hoursPerWeek: "5–6 giờ/tuần · 9 tuần",
    prereqs: [
      "Dựng được dự án Spring Boot với một REST endpoint và một `@Configuration`.",
      "Hiểu HTTP: header, cookie, status 401 vs 403.",
      "Biết dùng `curl` hoặc Postman để gửi request có header tuỳ ý.",
    ],
    steps: [
      { id: "ss-1", title: "Đủ nền Spring", desc: "Tự đánh giá: viết được controller, bean, `@Configuration`, hiểu context. Chưa vững thì sang lĩnh vực Spring Start Here trước rồi quay lại tick bước này.", done: { kind: "manual" } },
      { id: "ss-2", title: "Tuần 1–5: user, mật khẩu, filter chain, authorization endpoint, CSRF/CORS", desc: "Chương 2–10 là xương sống: UserDetailsService, PasswordEncoder, filter chain, authorizeHttpRequests. Mỗi mục có bẫy và câu tự kiểm tra.", href: "#/roadmap/springsec", done: { kind: "track", id: "springsec", pct: 50 } },
      { id: "ss-3", title: "Tuần 6–9: method security, OAuth 2 / OIDC, reactive & kiểm thử", desc: "Chương 11–18 — phần thường bị làm sai ở production. Tuần 8 dựng đủ ba vai OAuth 2 (authorization server, resource server, client) bằng chính code của sách.", href: "#/roadmap/springsec", done: { kind: "track", id: "springsec" } },
      { id: "ss-4", title: "Đọc trọn 17 chương", desc: "Chương 2–18, có đủ hình figure trích từ bản gốc. Lộ trình phủ hết 17 chương; đánh dấu đã đọc cho từng chương khi xong.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "ss-5", title: "Một PR bảo mật ở dự án thật", desc: "Ví dụ: chuyển một service sang OAuth 2 resource server, hoặc thêm phân quyền cấp phương thức có test. Tự đánh dấu khi PR được review.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Chạy ví dụ của sách trong dự án của bạn", desc: "Không tạo 17 dự án mẫu; mang cấu hình của chương đang đọc vào một dự án duy nhất và xem nó phá gì." },
      { title: "Đọc filter chain bằng log DEBUG", desc: "Bật `logging.level.org.springframework.security=DEBUG` từ tuần 4 để thấy filter nào chạy, theo thứ tự nào." },
      { title: "Viết test cho mọi cấu hình", desc: "Chương kiểm thử ở tuần 9 nhưng nên dùng `@WithMockUser` và `MockMvc` từ tuần 5 — cấu hình bảo mật không có test là cấu hình sẽ vỡ khi refactor." },
    ],
    pitfalls: [
      "Copy cấu hình từ Stack Overflow viết cho phiên bản cũ (`WebSecurityConfigurerAdapter`) — ấn bản 2 dùng `SecurityFilterChain` bean.",
      "Tắt CSRF cho tiện mà không hiểu khi nào được tắt (tuần 6).",
      "Làm OAuth 2 mà không phân biệt được authorization server, resource server và client.",
    ],
    doneWhen: [
      "Vẽ được filter chain của ứng dụng bạn và giải thích 401 vs 403 xảy ra ở filter nào.",
      "Cấu hình được resource server nhận JWT từ một authorization server và kiểm được bằng test.",
      "Chỉ ra được vì sao một endpoint bị lỗi CORS và sửa đúng chỗ.",
    ],
  },

  "senior-java": {
    tagline: "24 tháng từ Mid lên Senior Java + DevOps — bốn giai đoạn, mỗi giai đoạn có output bắt buộc và cổng nghiệm thu.",
    audience: "Java developer đang làm ở mức Mid, có dự án Spring Boot thật để áp dụng, sẵn sàng dành **8–10 giờ/tuần ngoài giờ làm** trong hai năm. Lộ trình trả lời “tuần này làm gì”; ma trận năng lực trả lời “tôi đang ở mức nào” — hai tập độc lập.",
    hoursPerWeek: "8–10 giờ/tuần · 4 giai đoạn × 26 tuần",
    prereqs: [
      "Đang viết Java/Spring Boot hằng ngày và có quyền tạo PR ở dự án công ty.",
      "Tài khoản GitHub công khai để đổ output (repo, blog).",
      "Từ giai đoạn 2: một VPS ≈ 5 USD/tháng; giai đoạn 3: ngân sách cloud 30–50 USD kèm budget alert.",
    ],
    steps: [
      { id: "sj-0", title: "Đọc Hướng dẫn học với kho tài nguyên này", desc: "Phân hạng 14 lĩnh vực thành đọc trọn / đọc chọn / tra cứu để vừa 104 tuần, vòng học một tài liệu, nhịp tuần và lịch chứng chỉ. Đọc trước để không ôm hết 178 tuần sách.", href: "#/docs/sj-05", done: { kind: "doc", id: "sj-05" } },
      { id: "sj-0a", title: "Đọc Kế hoạch tổng thể 104 tuần và Sắp xếp thời gian", desc: "Bản kế hoạch đã gắn ngày (05/10/2026 → 01/10/2028): FlashSale là phòng lab của trục Senior chạy nửa tốc, sách đọc just-in-time, lịch tám quý từng tuần. Khi mâu thuẫn với sj-05 về “tuần này làm gì”, theo tài liệu này. Kèm năm khối tuần, ba chế độ tuần và luật cắt khi thiếu giờ.", href: "#/docs/sj-06", done: { kind: "doc", id: "sj-06" } },
      { id: "sj-0b", title: "Mở Kế hoạch tuần, đặt ngày bắt đầu và giờ mục tiêu", desc: "Trang 🗓️ Kế hoạch tuần (nhóm Kế hoạch, có ở mọi lĩnh vực) gom việc mỗi tuần từ trục Senior, FlashSale và chương sách, tick thẳng vào lộ trình, ghi giờ học và nghi thức tuần/quý. Tự đánh dấu sau khi đã kiểm tra ngày bắt đầu, tạo 5 khối lặp trong calendar và ghi buổi học đầu tiên.", href: "#/planner", done: { kind: "manual" } },
      { id: "sj-1", title: "Đọc Tổng quan roadmap 24 tháng", desc: "Bức tranh bốn giai đoạn, nghi thức review hàng quý và quy tắc học xuyên suốt. Đánh dấu đã đọc trước khi bắt đầu tuần 1.", href: "#/docs/sj-00", done: { kind: "doc", id: "sj-00" } },
      { id: "sj-2", title: "Giai đoạn 1 — Java & Spring chuyên sâu (tháng 1–6)", desc: "Output: repo java-deep-dive ≥ 10 chủ đề, 2 case optimize có số liệu, pass mock interview. Khối “Nghiệm thu” cuối track là cổng sang giai đoạn 2.", href: "#/roadmap/sj-gd1", done: { kind: "track", id: "sj-gd1" } },
      { id: "sj-3", title: "Tự chấm ma trận năng lực lần 1", desc: "Sau giai đoạn 1, tick những tiêu chí bạn trình bày được không nhìn tài liệu — mục tiêu ≥ 25 % tổng số tiêu chí. Không tick theo cảm giác.", href: "#/tracker", done: { kind: "tracker", pct: 25 } },
      { id: "sj-4", title: "Giai đoạn 2 — DevOps nền tảng (tháng 6–12)", desc: "Pipeline CI/CD thật hoặc mô phỏng 1:1, repo springboot-cicd-observability, một bài blog. Yêu cầu vào: ≥ 5/6 tiêu chí nghiệm thu giai đoạn 1.", href: "#/roadmap/sj-gd2", done: { kind: "track", id: "sj-gd2" } },
      { id: "sj-5", title: "Ma trận ≥ 50 %", desc: "Đánh giá lại sau giai đoạn 2. Các module DevOps/Observability phải nhích lên rõ.", href: "#/tracker", done: { kind: "tracker", pct: 50 } },
      { id: "sj-6", title: "Giai đoạn 3 — Kubernetes, AWS & Terraform (tháng 12–18)", desc: "Repo production-ready-platform dựng lại từ số 0 trong một buổi; một chứng chỉ CKA hoặc AWS SAA. Lĩnh vực Kubernetes trong app là nơi luyện CKA.", href: "#/roadmap/sj-gd3", done: { kind: "track", id: "sj-gd3" } },
      { id: "sj-7", title: "Ma trận ≥ 75 %", desc: "Đánh giá lại sau giai đoạn 3.", href: "#/tracker", done: { kind: "tracker", pct: 75 } },
      { id: "sj-8", title: "Giai đoạn 4 — Distributed Systems & System Design (tháng 18–24)", desc: "Hai design doc được review, repo distributed-patterns-demo, hai buổi mock system design, hồ sơ Senior hoàn chỉnh. Sách nền là DDIA — có lĩnh vực riêng trong app.", href: "#/roadmap/sj-gd4", done: { kind: "track", id: "sj-gd4" } },
      { id: "sj-9", title: "Ma trận 100 %", desc: "96 tiêu chí theo 4 cấp độ đều tick được thành thật. Đây là lúc đổi chức danh.", href: "#/tracker", done: { kind: "tracker", pct: 100 } },
    ],
    method: [
      { title: "Output trước, kiến thức sau", desc: "Mỗi giai đoạn định nghĩa bằng output bắt buộc (repo, PR, blog, chứng chỉ). Học thứ gì không đổ ra output là học lan man." },
      { title: "Cổng nghiệm thu là thật", desc: "Khối “Nghiệm thu” cuối mỗi track có 6–7 tiêu chí; chưa đủ ngưỡng thì chưa sang giai đoạn sau — thà chậm một tháng còn hơn kéo lỗ hổng đi hai năm." },
      { title: "Review hàng quý", desc: "Tài liệu tổng quan quy định nghi thức review mỗi quý: nhìn lại ma trận, điều chỉnh tốc độ, không đổi mục tiêu." },
      { title: "Mượn lĩnh vực khác của app", desc: "Giai đoạn 1 mượn Modern Java in Action, Effective Java và Java Scalability; giai đoạn 3 mượn Kubernetes; giai đoạn 4 mượn Kafka và DDIA. Chip trong tuần đã nối sẵn." },
      { title: "Một dự án, mọi cuốn sách", desc: "FlashSale là phòng lab của cả lộ trình, chạy nửa tốc và xong ở tuần 53; mỗi cuốn sách được đọc để làm một việc cụ thể trong dự án tuần đó. Lịch 104 tuần (sj-06) và trang Kế hoạch tuần là nơi ráp ba thứ lại." },
    ],
    pitfalls: [
      "Tick ma trận theo cảm giác — ma trận chỉ có giá trị khi bạn tick sau khi trình bày được cho người khác.",
      "Bỏ qua phần áp dụng ở công ty vì “dự án không cho phép” — hãy tìm một PR nhỏ, đó là điểm khác biệt giữa Mid và Senior.",
      "Chạy song song hai giai đoạn để “tiết kiệm thời gian”.",
    ],
    doneWhen: [
      "Bốn cổng nghiệm thu đều đạt ngưỡng và ma trận 96/96.",
      "Hồ sơ gồm CV, GitHub với ít nhất 3 repo có README nghiêm túc và ≥ 4 bài blog.",
      "Pass mock system design mức Senior hai lần với hai người phỏng vấn khác nhau.",
    ],
  },

  flashsale: {
    tagline: "Xây một hệ thống flash sale thật trong 24 tuần — mỗi giai đoạn có số đo, ADR, buổi tự tấn công và một tag Git.",
    audience: "Java developer đã đi phần lớn con đường Java Backend và Data (Spring, JPA, PostgreSQL, Kafka ở mức dùng được), muốn một dự án chứng minh kỹ năng Senior và mở đầu Solution Architect. Cần **8–10 giờ/tuần** trong 24 tuần; mỗi buổi 2–2,5 giờ.",
    hoursPerWeek: "8–10 giờ/tuần · 24 tuần",
    prereqs: [
      "Máy đủ chạy Docker Compose nhiều container và (từ giai đoạn 4) một cụm kind 3 node — cấu hình tối thiểu ở tài liệu Thiết lập môi trường.",
      "Tài khoản GitHub để chạy GitHub Actions; repo public từ giai đoạn 1 để dùng CodeQL.",
      "Ngân sách tài nguyên học (sách, khoá, cloud) theo mục Ngân sách trong Quy ước & tự đánh giá.",
    ],
    steps: [
      { id: "fs-0", title: "Đọc Kế hoạch & theo dõi tiến độ", desc: "Bài toán, NFR bằng số, stack và nguyên tắc làm việc. Đây là thước đo cho mọi giai đoạn — đọc trước khi dựng máy.", href: "#/docs/fs-00", done: { kind: "doc", id: "fs-00" } },
      { id: "fs-1", title: "Thiết lập môi trường", desc: "Cài công cụ theo danh sách, chạy smoke test môi trường. Đánh dấu đã đọc khi smoke test xanh.", href: "#/docs/fs-01", done: { kind: "doc", id: "fs-01" } },
      { id: "fs-2", title: "Giai đoạn 0 — Thiết kế trước khi code (tuần 1–2)", desc: "NFR, ước lượng, C4, ADR-001/002, threat model sơ bộ, CI xanh. Tag v0-design.", href: "#/roadmap/fs-gd0", done: { kind: "track", id: "fs-gd0" } },
      { id: "fs-3", title: "Giai đoạn 1 — Modular monolith chạy đúng (tuần 3–6)", desc: "100 request đồng thời, tồn kho đúng, idempotency, Keycloak, attack log 1. Tag v1-monolith.", href: "#/roadmap/fs-gd1", done: { kind: "track", id: "fs-gd1" } },
      { id: "fs-4", title: "Giai đoạn 2 — Chịu tải flash sale (tuần 7–10)", desc: "Report p95/p99 trước và sau kèm flame graph; đạt 10.000 request/phút, p99 < 300 ms. Tag v2-perf.", href: "#/roadmap/fs-gd2", done: { kind: "track", id: "fs-gd2" } },
      { id: "fs-5", title: "Giai đoạn 3 — Event-driven và tách service (tuần 11–15)", desc: "Outbox, saga, consumer idempotent, DLQ, hai service tách; chaos tắt payment vẫn không mất đơn. Tag v3-events.", href: "#/roadmap/fs-gd3", done: { kind: "track", id: "fs-gd3" } },
      { id: "fs-6", title: "Giai đoạn 4 — Production-grade (tuần 16–19)", desc: "Kubernetes, CI ký image kèm SBOM, SLO và alert, resilience, chaos, postmortem. Tag v4-prod.", href: "#/roadmap/fs-gd4", done: { kind: "track", id: "fs-gd4" } },
      { id: "fs-7", title: "Giai đoạn 5 — Góc nhìn Solution Architect (tuần 20–24)", desc: "SAD arc42, threat model đầy đủ, TCO và ADR-008, Well-Architected, bài trình bày công khai. Tag v5-sa.", href: "#/roadmap/fs-gd5", done: { kind: "track", id: "fs-gd5" } },
    ],
    method: [
      { title: "Đo trước khi tối ưu", desc: "Không thay đổi gì ở giai đoạn 2 và 4 khi chưa có số baseline; mỗi thay đổi là một mốc trong report với p95/p99 trước và sau." },
      { title: "Mỗi quyết định một ADR", desc: "Theo mẫu MADR trong docs/adr; ADR bị thay thế thì đánh dấu superseded, không xoá. Nhật ký ADR ở tài liệu tổng quan là mục lục." },
      { title: "Xây – tấn công – sửa", desc: "Mỗi giai đoạn có buổi tự tấn công 2–3 giờ trước khi gắn tag; mọi phát hiện vào attack log kèm commit fix và test hồi quy." },
      { title: "Khối Nghiệm thu là cổng thật", desc: "Cuối mỗi track là Definition of Done của giai đoạn; chưa tick đủ thì chưa gắn tag, chưa sang giai đoạn sau." },
    ],
    pitfalls: [
      "Mở rộng scope: làm UI đẹp, thêm tính năng ngoài flash sale, hay tích hợp payment thật — kế hoạch cố tình cấm cả ba.",
      "Tối ưu khi chưa đo, hoặc đo một lần rồi kết luận — mỗi cấu hình đo 3 lần, lấy trung vị.",
      "Trễ lịch thì cắt chất lượng bằng chứng (test, số đo, attack log) — kế hoạch cho phép trượt thời gian, không cho trượt bằng chứng; mỗi giai đoạn ghi sẵn buổi nào được cắt khi trễ.",
    ],
    doneWhen: [
      "Sáu tag v0-design → v5-sa, mỗi tag kèm attack log và README cập nhật.",
      "SAD arc42 hoàn chỉnh, ADR-001…008 có trạng thái cuối, report hiệu năng có số trước/sau.",
      "Bài viết hoặc tech talk công khai và ít nhất 5 phản biện đã ghi lại.",
    ],
  },

  "modern-concurrency": {
    tagline: "Đọc Modern Concurrency in Java — virtual thread, structured concurrency, scoped values — bằng thí nghiệm trên JDK 21+.",
    audience: "Java developer đã dùng thread hoặc ExecutorService; **không cần biết trước virtual thread**. Rất nên đọc sau bài 04–05 của lĩnh vực Java & Spring Boot Scalability.",
    hoursPerWeek: "4–5 giờ/tuần · 9 tuần",
    prereqs: [
      "JDK 21 trở lên cài sẵn (một số ví dụ dùng preview feature — biết bật `--enable-preview`).",
      "Viết được một `ExecutorService` + `Future` cơ bản và hiểu vì sao blocking là tốn kém.",
      "Biết dùng `jcmd` hoặc JFR để nhìn thread — không bắt buộc nhưng tuần 3 sẽ cần.",
    ],
    steps: [
      { id: "mc-1", title: "Tuần 1–5: từ thread cổ điển tới structured concurrency", desc: "Nửa đầu: khái niệm virtual thread, giới hạn (pinning, ThreadLocal), cơ chế ForkJoinPool/continuation, rồi StructuredTaskScope.", href: "#/roadmap/modconc", done: { kind: "track", id: "modconc", pct: 50 } },
      { id: "mc-2", title: "Đo pinning trên một ứng dụng thật", desc: "Bật `jdk.tracePinnedThreads` hoặc JFR event `jdk.VirtualThreadPinned` trên một service có `synchronized` + I/O. Tự đánh dấu khi bạn thấy pinning xảy ra và biết chỗ nào gây ra.", done: { kind: "manual" } },
      { id: "mc-3", title: "Tuần 6–9: ngoại lệ, scoped values, reactive sau Loom, framework", desc: "Phần này quyết định bạn có dùng đúng trong dự án hay không: chính sách join, ScopedValue thay ThreadLocal, và chỗ đứng của reactive.", href: "#/roadmap/modconc", done: { kind: "track", id: "modconc" } },
      { id: "mc-4", title: "Đọc trọn 8 chương", desc: "Đánh dấu đã đọc cho từng chương — track bám sát sách nên bước này thường xong cùng bước trên.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
    ],
    method: [
      { title: "Chạy lại mọi ví dụ trên JDK của bạn", desc: "Sách ra đời khi API còn preview; chạy lại giúp bạn thấy khác biệt giữa phiên bản sách và JDK hiện tại." },
      { title: "Đối chiếu với bài 05 của Java Scalability", desc: "Bài 05 tóm tắt cơ chế; sách đi sâu. Đọc song song để một bên giải thích bên kia." },
      { title: "Đo trước khi kết luận", desc: "Virtual thread là scale-not-speed. Benchmark nhỏ với JMH hoặc đơn giản là `wrk` trên hai cấu hình trước khi tin bất kỳ con số nào." },
    ],
    pitfalls: [
      "Bật virtual thread cho toàn app rồi mong nhanh hơn — nó tăng số request đồng thời chịu được, không tăng tốc từng request.",
      "Dùng ThreadLocal như cũ với hàng triệu virtual thread.",
      "Bỏ qua chương reactive vì “Loom thay reactive rồi” — sách nói kỹ khi nào không phải vậy.",
    ],
    doneWhen: [
      "Giải thích được mount/unmount, carrier thread và vì sao `synchronized` gây pinning (và JEP 491 đổi gì).",
      "Viết được một fan-out với StructuredTaskScope có chính sách join và xử lý ngoại lệ đúng.",
      "Quyết định được cho một service cụ thể: virtual thread, reactive, hay giữ platform thread — kèm số đo.",
    ],
  },

  ddia: {
    tagline: "Đọc Designing Data-Intensive Applications ấn bản 2 có kỷ luật — 12 tuần, mỗi tuần một chương và một câu hỏi thiết kế cho hệ của bạn.",
    audience: "Backend engineer đã làm với một database quan hệ, hiểu index và transaction ở mức dùng được; **không cần biết trước về hệ phân tán**. Đây cũng là sách nền của giai đoạn 4 Lộ trình Senior Java.",
    hoursPerWeek: "5–6 giờ/tuần · 12 tuần",
    prereqs: [
      "Viết được SQL có JOIN và đọc được EXPLAIN ở mức cơ bản.",
      "Đã gặp ít nhất một sự cố dữ liệu thật (mất ghi, đọc cũ, deadlock) — sách sẽ đặt tên cho nó.",
      "Kiên nhẫn: chương 8–9 khó nhất, đừng bỏ giữa chừng.",
    ],
    steps: [
      { id: "dd-1", title: "Chương 1 — Đánh đổi trong kiến trúc hệ thống dữ liệu", desc: "Đọc kỹ cách sách phát biểu yêu cầu phi chức năng; mọi chương sau đều quay về khung này. Đánh dấu đã đọc.", href: "#/docs/ddia-01", done: { kind: "doc", id: "ddia-01" } },
      { id: "dd-2", title: "Tuần 1–6: mô hình dữ liệu, lưu trữ, encoding, replication, sharding", desc: "Nửa đầu là nền của mọi database bạn đang dùng. Sau mỗi tuần, viết một đoạn: hệ của bạn đang chọn gì và trả giá gì.", href: "#/roadmap/ddia", done: { kind: "track", id: "ddia", pct: 50 } },
      { id: "dd-3", title: "Viết một design note cho hệ của bạn", desc: "Một trang: replication kiểu gì, sharding theo khoá nào, isolation level nào, vì sao. Tự đánh dấu khi có người review.", done: { kind: "manual" } },
      { id: "dd-4", title: "Tuần 7–12: transaction, hệ phân tán, consensus, batch, stream", desc: "Nửa sau trừu tượng hơn; câu tự kiểm tra ở mỗi mục là chỗ để biết bạn có đang đọc trôi hay không.", href: "#/roadmap/ddia", done: { kind: "track", id: "ddia" } },
      { id: "dd-5", title: "Đọc trọn 14 chương", desc: "Đánh dấu đã đọc từng chương. Chương 14 (làm điều đúng đắn) đọc chậm.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
    ],
    method: [
      { title: "Một chương một tuần, không nhanh hơn", desc: "DDIA dày ý hơn dày chữ. Đọc nhanh là quên nhanh; track cố tình một chương mỗi tuần." },
      { title: "Gắn vào hệ của bạn", desc: "Mỗi khái niệm (LSM vs B-tree, leader-based replication, snapshot isolation) hãy hỏi: hệ tôi đang dùng chọn gì? Đối chiếu với lĩnh vực PostgreSQL 14 Internals (chặng tiếp theo) hoặc tài liệu MySQL/Kafka." },
      { title: "Vẽ lại hình của sách", desc: "Đặc biệt chương 5–9: vẽ lại timeline replication lag, split-brain, linearizability bằng tay." },
      { title: "Đọc cùng nhóm nếu được", desc: "Một buổi 45 phút mỗi tuần với 2–3 người đọc cùng chương làm rõ nhiều hơn đọc lại lần hai." },
    ],
    pitfalls: [
      "Đọc chương 3 (lưu trữ) rồi đi tối ưu database công ty ngay — hãy đọc hết chương 7 (transaction) trước.",
      "Bỏ chương 8–9 vì khó — đó là phần biến bạn từ người dùng database thành người thiết kế hệ.",
      "Coi consensus là lý thuyết: Kafka, etcd, ZooKeeper bạn đang dùng đều là consensus.",
    ],
    doneWhen: [
      "Giải thích được cho đồng nghiệp vì sao hệ của bạn chọn isolation level hiện tại và rủi ro của nó.",
      "Thiết kế được replication + sharding cho một bài toán mới kèm phân tích đánh đổi.",
      "Đọc tài liệu một database mới là định vị được nó trên bản đồ DDIA trong 30 phút.",
    ],
  },

  "pg-internals": {
    tagline: "Đọc PostgreSQL 14 Internals có kỷ luật — 12 tuần từ MVCC tới sáu loại index, mỗi tuần chạy lại thí nghiệm của sách trên psql.",
    audience: "Backend engineer hoặc DBA đã dùng PostgreSQL, viết được SQL có JOIN và biết transaction là gì; **nên xong DDIA chương 4 (lưu trữ) và chương 8 (transaction) trước** — sách này là bản cài đặt thật của những khái niệm đó. Không cần biết C.",
    hoursPerWeek: "5–6 giờ/tuần · 12 tuần",
    prereqs: [
      "PostgreSQL 14 trở lên chạy local hoặc bằng Docker, kết nối được bằng `psql`.",
      "Quyền tạo extension `pageinspect` và `pg_buffercache` trên database lab (sách dùng chúng liên tục).",
      "Đọc được EXPLAIN ở mức cơ bản; biết Read Committed là mặc định.",
    ],
    steps: [
      { id: "pg-1", title: "Dựng lab psql và tự đánh giá nền", desc: "PostgreSQL 14+ chạy được, tạo được extension pageinspect. Tự hỏi: giải thích được isolation level và index B-tree ở mức người dùng chưa? Chưa thì đọc DDIA chương 4 và 8 trước.", done: { kind: "manual" } },
      { id: "pg-2", title: "Tuần 1–6: mở đầu, isolation và MVCC, vacuum, freezing, buffer cache, WAL", desc: "Nửa đầu là cách PostgreSQL lưu và bảo vệ dữ liệu. Mỗi tuần một thí nghiệm psql — làm trước khi tick.", href: "#/roadmap/pg", done: { kind: "track", id: "pg", pct: 50 } },
      { id: "pg-3", title: "Tuần 7–12: lock, planner, thống kê, scan, join và sáu loại index", desc: "Nửa sau là cách truy vấn chạy và được tăng tốc. Tuần 12 có mục tổng ôn chọn index.", href: "#/roadmap/pg", done: { kind: "track", id: "pg" } },
      { id: "pg-4", title: "Đọc trọn 31 tài liệu", desc: "Chương 1–29 cùng phần mở đầu và lời kết. Đánh dấu đã đọc từng chương khi xong.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "pg-5", title: "Giải thích một query chậm thật bằng kiến thức sách", desc: "Chạy EXPLAIN (ANALYZE, BUFFERS) cho một query chậm ở hệ thật; viết một trang giải thích plan: ước lượng lệch vì thống kê nào, phương thức truy cập và join nào, buffer hit/read. Tự đánh dấu khi xong.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Chạy lại mọi thí nghiệm", desc: "Sách viết quanh các câu lệnh psql có output. Gõ lại, so output của bạn với sách; khác nhau ở đâu thì đó là chỗ đáng hiểu nhất." },
      { title: "Hai phiên psql cạnh nhau", desc: "Chương isolation, snapshot và lock chỉ hiểu thật khi mở hai (có khi ba) phiên và tự tay xen kẽ lệnh." },
      { title: "Nối ngược về DDIA", desc: "Mỗi Phần của sách là bản cài đặt thật của một chương DDIA: Phần I ↔ transaction, Phần II ↔ lưu trữ và durability, Phần V ↔ index. Ghi một dòng đối chiếu sau mỗi tuần." },
    ],
    pitfalls: [
      "Đọc lướt chương 3–4 (page, tuple, snapshot) vì \"chỉ là chi tiết\" — vacuum, freezing, HOT và index-only scan về sau đều dựa vào xmin/xmax và visibility.",
      "Chỉnh tham số trên production ngay sau khi đọc — sách giải thích cơ chế, không phải công thức; đo trên lab trước.",
      "Bỏ Phần V vì \"chỉ dùng B-tree\" — GIN cho jsonb/full-text và BRIN cho bảng log lớn là chỗ nhiều hệ đang trả giá.",
    ],
    doneWhen: [
      "Giải thích được một bảng phình (bloat) bắt đầu từ transaction nào giữ horizon và vì sao autovacuum không dọn được.",
      "Đọc EXPLAIN (ANALYZE, BUFFERS) là nói được ước lượng lệch do thống kê nào và vì sao planner chọn join đó.",
      "Chọn đúng loại index (B-tree, GIN, GiST, BRIN…) cho một truy vấn mới và nêu được cái giá khi ghi.",
    ],
  },

  "modern-java": {
    tagline: "Đọc Modern Java in Action 12 tuần — lambda, stream, Optional, CompletableFuture — mỗi tuần một bài tập gõ code.",
    audience: "Java developer thành thạo cú pháp trước Java 8 (class, interface, generics, collection) nhưng còn viết vòng `for` cho mọi thứ; **không cần biết trước lambda hay stream**. Đây là sách nền của giai đoạn 1 Lộ trình Senior Java.",
    hoursPerWeek: "5–6 giờ/tuần · 12 tuần",
    prereqs: [
      "JDK 17+ và một IDE có gợi ý chuyển for-loop sang stream (IntelliJ làm tốt).",
      "Viết được class, interface, generics; hiểu `Comparator`.",
      "Một codebase (cá nhân hoặc công ty) để thử refactor.",
    ],
    steps: [
      { id: "mj-1", title: "Tuần 1–6: lambda, stream, collector, parallel, refactoring", desc: "Nửa đầu là phần bạn dùng mỗi ngày sau này. Mỗi tuần có một bài tập gõ code — làm trước khi tick.", href: "#/roadmap/modern-java", done: { kind: "track", id: "modern-java", pct: 50 } },
      { id: "mj-2", title: "Refactor một module thật sang stream/Optional", desc: "Chọn một class 200–500 dòng ở dự án của bạn, refactor có test, tạo PR và nhờ review. Tự đánh dấu khi PR merge.", done: { kind: "manual" } },
      { id: "mj-3", title: "Tuần 7–12: Optional, Date/Time, module, CompletableFuture, reactive, FP", desc: "Nửa sau mở rộng sang thiết kế: default method, module system, bất đồng bộ và tư duy hàm.", href: "#/roadmap/modern-java", done: { kind: "track", id: "modern-java" } },
      { id: "mj-4", title: "Đọc trọn 21 chương", desc: "Đánh dấu đã đọc từng chương; chương 21 (hướng đi tiếp) đọc cuối cùng.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
    ],
    method: [
      { title: "Gõ, không đọc", desc: "Mọi ví dụ trong sách đều ngắn — gõ lại và sửa một chi tiết để xem compiler nói gì." },
      { title: "Viết hai phiên bản cạnh nhau", desc: "For-loop cũ bên trái, stream bên phải. Khi nào stream khó đọc hơn thì đừng dùng — sách cũng nói vậy." },
      { title: "Đừng parallel sớm", desc: "Chương parallel stream có nhiều bẫy; đo trước bằng JMH, đừng thêm `.parallel()` vì thấy hay." },
    ],
    pitfalls: [
      "Stream hoá mọi thứ — vòng for ba dòng vẫn là vòng for ba dòng.",
      "Dùng `Optional` làm field hay tham số — sách nói rõ nó chỉ cho giá trị trả về.",
      "Bỏ chương CompletableFuture vì “đã có virtual thread” — hai thứ giải quyết bài toán khác nhau.",
    ],
    doneWhen: [
      "Đọc một pipeline stream 6 bước là nói được nó làm gì mà không chạy.",
      "Viết được `Collector` tuỳ biến và giải thích khi nào cần.",
      "Refactor code cũ sang phong cách hàm mà đồng nghiệp đọc dễ hơn, không khó hơn.",
    ],
  },

  "effective-java": {
    tagline: "Đọc Effective Java ấn bản 3 có kỷ luật — 90 Item trong 10 tuần, mỗi Item một đoạn code bạn tự gõ và một chỗ trong codebase để áp dụng.",
    audience: "Java developer đã viết code production, dùng thành thạo collection, interface và generics ở mức gọi API; **lambda/stream nên xong Modern Java in Action trước** vì chương 7 giả định bạn đã quen chúng. Sách không dạy cú pháp — nó dạy chọn đúng giữa các cách viết đều compile được.",
    hoursPerWeek: "5–6 giờ/tuần · 10 tuần",
    prereqs: [
      "JDK 17+ và một IDE; clone `jbloch/effective-java-3e-source-code` để chạy ví dụ.",
      "Viết được class, interface, generic method; đọc được stream pipeline đơn giản.",
      "Một codebase thật (cá nhân hoặc công ty) để tìm chỗ vi phạm từng Item.",
    ],
    steps: [
      { id: "ej-1", title: "Đủ nền Java hiện đại", desc: "Tự đánh giá: viết được lambda, stream, Optional. Chưa vững thì đi lĩnh vực Modern Java in Action trước rồi quay lại tick bước này.", done: { kind: "manual" } },
      { id: "ej-2", title: "Tuần 1–5: tạo đối tượng, equals/hashCode, class & interface, generics, enum", desc: "Chương 2–6 — nửa sách định hình cách bạn thiết kế type. Mỗi mục có bẫy và câu tự kiểm tra.", href: "#/roadmap/ej", done: { kind: "track", id: "ej", pct: 50 } },
      { id: "ej-3", title: "Tuần 6–10: lambda & stream, method, lập trình tổng quát, exception, concurrency, serialization", desc: "Chương 7–12 — phần API và độ bền khi chạy thật. Tuần 10 có mục tổng ôn đủ 90 Item.", href: "#/roadmap/ej", done: { kind: "track", id: "ej" } },
      { id: "ej-4", title: "Đọc trọn 11 chương", desc: "Chương 2–12, đủ 90 Item. Đánh dấu đã đọc từng chương khi xong.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "ej-5", title: "Dùng Effective Java trong code review thật", desc: "Viết ít nhất ba comment review ở dự án thật dẫn đúng số Item và lý do. Tự đánh dấu khi xong.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Một Item, một đoạn code", desc: "Gõ ví dụ \"sai\" của Item trước, chạy để thấy nó hỏng, rồi mới gõ bản đúng. Item nào không chạy được thì viết test chứng minh." },
      { title: "Tìm vi phạm trong codebase của bạn", desc: "Sau mỗi chương, grep codebase tìm ít nhất một chỗ vi phạm (constructor 6 tham số, equals không hashCode, catch rỗng…). Ghi lại, chưa cần sửa." },
      { title: "Nhớ bằng số Item", desc: "Khi review hay tranh luận, dẫn \"Item 18\" thay vì \"sách bảo\". Buộc bạn nhớ chính xác Item nói gì và ngoại lệ của nó." },
    ],
    pitfalls: [
      "Áp Item như luật tuyệt đối — hầu hết Item bắt đầu bằng \"cân nhắc\" hoặc \"ưu tiên\", và sách nêu rõ khi nào không áp dụng.",
      "Đọc lướt chương 3 vì \"IDE sinh equals/hashCode rồi\" — hợp đồng equals là nguồn bug khó tìm nhất trong collection.",
      "Bỏ chương 12 vì \"không ai dùng Java serialization\" — Item 85 giải thích vì sao đó là lỗ hổng bảo mật, và nó vẫn nằm trong nhiều thư viện.",
    ],
    doneWhen: [
      "Nhìn một class là nói được nó vi phạm Item nào, bằng số Item.",
      "Viết được builder, bản sao phòng vệ, equals/hashCode đúng hợp đồng mà không tra.",
      "Giải thích được PECS và chọn đúng `? extends` / `? super` cho một API mới.",
    ],
  },

  kafka: {
    tagline: "Đọc Kafka: The Definitive Guide ấn bản 2 (chương 2–14) trên cluster thật — producer, consumer, tin cậy, vận hành, stream.",
    audience: "Backend engineer đọc được code Java client, quen dòng lệnh Linux, và **dựng được một cluster Kafka một broker bằng Docker**. Chương 1 (khái niệm) không nằm trong bản dịch — nếu chưa biết topic/partition/offset là gì, đọc tài liệu chính thức 30 phút trước.",
    hoursPerWeek: "5–6 giờ/tuần · 11 tuần",
    prereqs: [
      "Docker Compose để chạy Kafka (KRaft) một broker và một UI như Kafdrop/Redpanda Console.",
      "Java hoặc một ngôn ngữ có client Kafka để viết producer/consumer nhỏ.",
      "Hiểu khái niệm topic, partition, offset, consumer group ở mức định nghĩa.",
    ],
    steps: [
      { id: "kf-1", title: "Dựng cluster Kafka một broker", desc: "Chạy được `kafka-topics.sh --create` và `kafka-console-producer/consumer`. Tự đánh dấu khi cluster lên và bạn gửi/nhận được message.", done: { kind: "manual" } },
      { id: "kf-2", title: "Tuần 1–6: cài đặt, producer, consumer, internals, tin cậy, Connect", desc: "Nửa đầu là phần mọi developer dùng Kafka cần. Mỗi tuần một bài thực hành trên cluster của bạn.", href: "#/roadmap/kafka", done: { kind: "track", id: "kafka", pct: 50 } },
      { id: "kf-3", title: "Tuần 7–11: mirroring, bảo mật, vận hành, giám sát, stream", desc: "Phần SRE/platform. Tuần 9–10 nên đọc cùng dashboard metrics thật của cluster bạn dựng.", href: "#/roadmap/kafka", done: { kind: "track", id: "kafka" } },
      { id: "kf-4", title: "Đọc trọn 13 chương", desc: "Đánh dấu đã đọc từng chương (2–14).", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "kf-5", title: "Pipeline có exactly-once chạy được", desc: "Một producer idempotent + transaction, một consumer đọc `read_committed`, và một connector Connect đổ ra file/DB. Tự đánh dấu khi bạn tắt broker giữa chừng mà không mất/không trùng message.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Cluster thật, phá thật", desc: "Tắt broker, giết consumer, đổi `acks` — sách mô tả điều gì xảy ra; bạn phải thấy nó xảy ra." },
      { title: "Đọc cấu hình như đọc code", desc: "Mỗi chương có bảng tham số. Với mỗi tham số, hỏi: mặc định là gì, khi nào đổi, đổi thì trả giá gì." },
      { title: "Nối với DDIA", desc: "Chương 5–6 (tin cậy, exactly-once) và chương 14 (stream) đọc dễ hơn nhiều nếu đã qua DDIA chương 5, 7, 11." },
    ],
    pitfalls: [
      "Đọc chương producer/consumer mà chưa dựng cluster — mọi tham số chỉ là chữ.",
      "Tin “exactly-once” là một công tắc — sách dành cả chương để nói nó là gì và không là gì.",
      "Bỏ chương giám sát vì chưa vận hành — đó là chương giúp bạn hiểu consumer lag trước khi bị gọi lúc 2 giờ sáng.",
    ],
    doneWhen: [
      "Giải thích được đường đi của một message từ producer qua leader, follower tới consumer và điểm nào có thể mất/trùng.",
      "Cấu hình producer/consumer cho ba mức tin cậy khác nhau kèm lý do.",
      "Đọc dashboard là chỉ ra được cluster đang nghẽn ở đâu (under-replicated partitions, consumer lag, request queue).",
    ],
  },

  wgjd: {
    tagline: "Đọc The Well-Grounded Java Developer ấn bản 2 — xuống dưới nắp JVM: bytecode, JMM, hiệu năng, build, container, kiểm thử.",
    audience: "Lập trình viên Java đã viết được ứng dụng thật và muốn hiểu tầng bên dưới thứ mình gõ hằng ngày. **Không phải sách nhập môn**: sách giả định bạn đọc được stack trace, biết Maven hoặc Gradle ở mức dùng được, và có một dự án thật để thử.",
    hoursPerWeek: "6–8 giờ/tuần · 12 tuần",
    prereqs: [
      "JDK 17 trở lên, và biết `javac`/`java` chạy từ dòng lệnh — nhiều chương yêu cầu gõ tay, không qua IDE.",
      "Một dự án Maven hoặc Gradle thật để áp dụng chương 11 và 12.",
      "Docker chạy được trên máy: chương 12 và phần Testcontainers của chương 14 cần nó.",
      "Chấp nhận rằng chương 9 (Kotlin) và 10 (Clojure) không có trong bản dịch — tuần 6 dành để tự bổ túc cú pháp cơ bản hai ngôn ngữ.",
    ],
    steps: [
      { id: "wg-1", title: "Dựng chỗ để gõ thử", desc: "Một dự án trống với JDK 17+, build được bằng cả Maven và Gradle, và Docker chạy được. Tự đánh dấu khi `javac -version` và `docker run hello-world` đều chạy.", done: { kind: "manual" } },
      { id: "wg-2", title: "Tuần 1–6: ngôn ngữ, JVM, concurrency, hiệu năng", desc: "Nửa đầu sách là phần mọi lập trình viên Java cần: module, Java 17, bytecode, JMM, thư viện concurrency, hiệu năng. Tuần 6 nhẹ, dành để bù cú pháp Kotlin và Clojure.", href: "#/roadmap/wgjd", done: { kind: "track", id: "wgjd", pct: 50 } },
      { id: "wg-3", title: "Tuần 7–12: build, container, kiểm thử, nâng cao", desc: "Nửa sau là phần công cụ và chuyên sâu. Tuần 11 nặng nhất — đọc là chính, thực hành cố ý nhẹ.", href: "#/roadmap/wgjd", done: { kind: "track", id: "wgjd" } },
      { id: "wg-4", title: "Đọc được bytecode của chính mình", desc: "Lấy một class trong dự án của bạn, chạy `javap -c`, và giải thích được vì sao trình biên dịch sinh ra đúng những lệnh đó. Tự đánh dấu khi làm được mà không tra cứu.", done: { kind: "manual" } },
      { id: "wg-5", title: "Một phép đo hiệu năng có số liệu", desc: "Viết một benchmark JMH so hai cách hiện thực cùng một hàm, và kết luận chỉ dựa trên số đo — không dựa trên trực giác. Tự đánh dấu khi có kết quả trước/sau.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Gõ, đừng chỉ đọc", desc: "Sách này khác sách khái niệm: mỗi chương có thứ để chạy — `javap`, JMH, `module-info`, Dockerfile. Chương nào không gõ thì chương đó chưa đọc." },
      { title: "Nối xuống tầng dưới, nối lên tầng trên", desc: "Chương 5–7 là nền của series Java Scalability trong app; chương 16 và 18 là nền của Modern Concurrency in Java. Đọc chip liên kết chéo ở cuối mỗi tài liệu." },
      { title: "Chấp nhận đọc mã ngôn ngữ khác", desc: "Từ chương 14 trở đi sách đọc Kotlin và Clojure liên tục. Mục tiêu không phải viết được hai ngôn ngữ đó, mà là đọc hiểu đủ để theo lập luận của sách." },
    ],
    pitfalls: [
      "Bỏ chương 4 (bytecode) vì tưởng chỉ dành cho người viết compiler — đó là chương làm chương 5, 16 và 17 đọc được.",
      "Đọc chương 7 (hiệu năng) rồi đi tinh chỉnh cờ JVM ngay — sách dành cả chương để nói vì sao đo trước, chỉnh sau.",
      "Gặp mã Kotlin ở chương 14–16 rồi bỏ chương, vì tưởng mình thiếu kiến thức. Chương 9 và 10 không có trong bản dịch — đó là lỗ hổng của nguồn, không phải của bạn; tuần 6 của lộ trình có phần bổ túc.",
      "Đọc chương 11 mà không dựng thử cả Maven lẫn Gradle — hai công cụ này chỉ khác nhau ở chỗ bạn phải tự tay chạm vào.",
    ],
    doneWhen: [
      "Đọc `javap -c` của một method và nói được nó tương ứng với dòng Java nào.",
      "Giải thích được vì sao một đoạn code đồng thời sai, bằng ngôn ngữ của Java Memory Model chứ không bằng cảm giác.",
      "Dựng được cùng một dự án bằng cả Maven và Gradle, và nói được mỗi công cụ mạnh ở đâu.",
      "Đóng gói ứng dụng Java vào container mà JVM nhận đúng giới hạn CPU và bộ nhớ.",
    ],
  },

  "under-hood": {
    tagline: "Đọc Java Under the Hood có kỷ luật — 13 tuần từ bytecode tới điều tra sự cố production, mỗi bài chạy lại thí nghiệm trên JDK thật.",
    audience: "Lập trình viên đã viết Java và Spring Boot vài năm — thạo `@Service`, `@Transactional`, JPA, REST, có thể đã deploy lên Kubernetes — nhưng còn thiếu mô hình trong đầu về những gì xảy ra bên dưới. **Nên xong The Well-Grounded Java Developer trước**: series này đào sâu đúng tầng JVM mà WGJD mới mở ra ở mức tổng quan. Không cần biết C++ hay mã nguồn HotSpot.",
    hoursPerWeek: "5–6 giờ/tuần · 13 tuần",
    prereqs: [
      "JDK 25 (LTS) hoặc JDK 27 chạy từ dòng lệnh; có thêm JDK 17/21 càng tốt — vài bài so hành vi giữa các phiên bản.",
      "Bộ công cụ đi kèm JDK: `javap`, `jcmd`, JFR; cùng JDK Mission Control (JMC) để mở bản ghi `.jfr`.",
      "JOL (Java Object Layout) cho bài 5, async-profiler cho bài 25–26, Eclipse MAT để đọc heap dump ở bài 14.",
      "Linux hoặc Docker chạy được: bài 13 và capstone cần giới hạn CPU/bộ nhớ của container thật.",
    ],
    steps: [
      { id: "uh-1", title: "Dựng lab và tự đánh giá nền", desc: "JDK 25 chạy được `javap`, `jcmd`, JFR; Docker hoặc Linux sẵn sàng. Tự hỏi: giải thích được heap/stack, GC là gì, `volatile` dùng khi nào ở mức người dùng chưa? Chưa thì đọc WGJD chương 4–7 trước.", done: { kind: "manual" } },
      { id: "uh-2", title: "Tuần 1–7: nền móng, execution engine, nền tảng GC và G1", desc: "Nửa đầu là đường đi của mã: class file, class loading, vùng nhớ, object layout, interpreter, JIT, khởi động nhanh, rồi GC và G1. Mỗi tuần một thí nghiệm — chạy trước khi tick.", href: "#/roadmap/uh", done: { kind: "track", id: "uh", pct: 50 } },
      { id: "uh-3", title: "Tuần 8–13: ZGC, container, leak, concurrency, ngôn ngữ dưới lớp vỏ và chẩn đoán", desc: "Nửa sau là thứ làm service chậm hoặc chết trong production. Tuần 13 dựng lại ba sự cố capstone.", href: "#/roadmap/uh", done: { kind: "track", id: "uh" } },
      { id: "uh-4", title: "Đọc trọn 27 tài liệu", desc: "Lộ trình series và 26 bài, từ bức tranh toàn cảnh JVM tới capstone. Đánh dấu đã đọc từng bài khi xong.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "uh-5", title: "Chẩn đoán một sự cố thật bằng jcmd, JFR và heap dump", desc: "Chọn một service thật (hoặc dựng lại một kịch bản capstone): lấy thread dump, bản ghi JFR và heap dump từ tiến trình đang chạy mà không restart; viết một trang đi từ triệu chứng tới nguyên nhân. Tự đánh dấu khi xong.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Chạy lại mọi thí nghiệm", desc: "Mỗi bài viết quanh chương trình nhỏ, lệnh chạy và output thật. Gõ lại trên máy bạn; số sẽ khác — điều cần so là hình dạng của kết quả, và chỗ khác hình dạng là chỗ đáng hiểu nhất." },
      { title: "Vẽ lại sơ đồ cơ chế", desc: "Sau mỗi bài, gập tài liệu lại và vẽ cơ chế lên giấy: vùng nhớ, luồng dữ liệu, trình tự. Vẽ không được là chưa hiểu, dù đọc thấy quen." },
      { title: "Đem về Spring Boot của mình", desc: "Mỗi bài có khung SPRING BOOT. Sau mỗi tuần, áp một điều vào service thật: xem GC nào đang chạy trong pod, đếm thread, mở thử một bản ghi JFR." },
    ],
    pitfalls: [
      "Bỏ qua bài 2 (bytecode) vì \"không ai đọc `javap`\" — bài 6, 16, 21–23 đều đọc bytecode để giải thích cơ chế.",
      "Đọc chặng III rồi chỉnh cờ GC trên production ngay — series giải thích cơ chế và cái giá, không phải công thức; đo trên lab trước.",
      "Coi số trong bài là chuẩn — output lấy từ một máy 2 vCPU cụ thể; so hình dạng, đừng so con số.",
      "Đọc chặng VI mà không tự tay chạy `jcmd`, JFR, async-profiler — bộ đồ nghề chỉ thành phản xạ khi đã dùng trước lúc có sự cố.",
    ],
    doneWhen: [
      "Vẽ được trên bảng trắng một request vào Spring Boot: bytecode nào chạy, nằm ở vùng nhớ nào, được JIT lúc nào, rác được dọn ra sao.",
      "Giải thích được vì sao pod bị OOMKilled dù heap còn trống, bằng số liệu NMT chứ không bằng phỏng đoán.",
      "Chọn GC, heap và tham số container cho một service mới và nêu được lý do cụ thể cho từng lựa chọn.",
      "Đọc được log GC, log JIT, thread dump, heap dump, flame graph và rút ra kết luận.",
    ],
  },

  jcip: {
    tagline: "Đọc Java Concurrency in Practice — nền tảng concurrency của Java: thread safety, visibility, lock, AQS và Java Memory Model.",
    audience: "Lập trình viên Java đã viết code đa luồng và muốn hiểu vì sao nó đúng — hoặc vì sao nó thỉnh thoảng sai. **Không phải sách nhập môn**, và cũng không phải sách dạy API mới nhất: nó dạy các quy tắc mà mọi API concurrency về sau vẫn phải tuân theo.",
    hoursPerWeek: "6–8 giờ/tuần · 10 tuần",
    prereqs: [
      "Viết được Java đa luồng ở mức cơ bản: biết `Thread`, `synchronized` và `ExecutorService` là gì, dù chưa hiểu sâu.",
      "JDK 17 trở lên để chạy ví dụ — mã trong sách viết cho Java 5/6 nhưng chạy nguyên trên JDK hiện đại.",
      "Đọc được stack trace và thread dump; tuần 7 dùng `jstack` để bắt deadlock thật.",
      "Chấp nhận rằng chương 1, chương 9 (GUI) và chương 12 (kiểm thử) không có trong bản dịch — phần kiểm thử được bù bằng jcstress ở tuần 10.",
    ],
    steps: [
      { id: "jc-1", title: "Dựng chỗ để gõ thử", desc: "Một dự án Java trống với JDK 17+, chạy được từ dòng lệnh. Tự đánh dấu khi `java -version` chạy và bạn biên dịch được một class có hai thread.", done: { kind: "manual" } },
      { id: "jc-2", title: "Tuần 1–4: nền tảng — thread safety, visibility, composition, building block", desc: "Phần I của sách. Đây là phần không được đọc lướt: mọi chương sau đều xây trên bốn chương này. Kết thúc tuần 4 bạn nên đọc được một class bất kỳ và nói được nó thread-safe hay không, và vì sao.", href: "#/roadmap/jcip", done: { kind: "track", id: "jcip", pct: 40 } },
      { id: "jc-3", title: "Tuần 5–8: cấu trúc ứng dụng concurrent và cái giá của nó", desc: "Thực thi task, huỷ và shutdown, thread pool, deadlock, hiệu năng và khả năng mở rộng. Tuần 7 bắt một deadlock thật bằng `jstack`; tuần 8 đo tranh chấp lock và đối chiếu với định luật Amdahl.", href: "#/roadmap/jcip", done: { kind: "track", id: "jcip", pct: 80 } },
      { id: "jc-4", title: "Tuần 9–10: chủ đề nâng cao — explicit lock, AQS, CAS, JMM", desc: "ReentrantLock và read-write lock, tự xây synchronizer trên AQS, thuật toán nonblocking, rồi Java Memory Model đóng lại toàn bộ khung lý thuyết. Tuần 10 viết một test jcstress chứng minh một race.", href: "#/roadmap/jcip", done: { kind: "track", id: "jcip", pct: 100 } },
      { id: "jc-5", title: "Đọc lại một class thật trong dự án của bạn", desc: "Chọn một class có state chia sẻ trong codebase bạn đang làm, viết ra synchronization policy của nó bằng ngôn ngữ chương 4.5, và đánh dấu bằng `@GuardedBy`. Nếu không viết ra được policy, đó chính là phát hiện.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Đọc chậm và gõ lại", desc: "Sách này dày đặc listing code, và gần như mỗi listing đều có một phiên bản sai đứng ngay trước phiên bản đúng — giá trị nằm ở chỗ hiểu vì sao bản sai lại sai." },
      { title: "Tự kiểm trước khi xem lại sách", desc: "Mỗi tuần có một câu hỏi tự kiểm tra ở cuối từng mục: trả lời bằng lời trước khi xem lại sách." },
    ],
    pitfalls: [
      "**Đọc lướt Phần I để nhảy tới phần nâng cao.** Chương 13–16 giả định bạn đã thuộc lòng khái niệm của chương 2–5. Nhảy cóc sẽ khiến chương 14 (AQS) thành vô nghĩa.",
      "**Tưởng sách lỗi thời vì xuất bản năm 2006.** `java.util.concurrent` không đổi ngữ nghĩa từ đó tới nay, và Java Memory Model chương 16 mô tả vẫn là JMM hiện hành. Cái đã đổi là **bối cảnh**: virtual thread làm nhiều lời khuyên về sizing pool ở chương 8 không còn là ràng buộc như trước. Chặng Modern Concurrency in Java ở sau trên con đường sẽ nói cái gì đổi — đừng tự suy diễn.",
      "**Chỉ đọc mà không chạy.** Nhiều bug concurrency chỉ hiện ra khi bạn thật sự chạy code sai trên máy nhiều nhân. Bảy trong mười tuần có bài thực hành gõ tay; bỏ chúng là bỏ nửa cuốn sách.",
      "**Nhớ kết luận mà quên điều kiện.** Ví dụ: \"volatile đủ cho biến cờ\" đúng, nhưng \"volatile đủ cho bộ đếm\" sai — cùng một từ khoá, khác điều kiện. Sách rất cẩn thận về ranh giới này; người đọc thường không.",
    ],
    doneWhen: [
      "Nhìn một class có state chia sẻ và nói được nó thread-safe hay không, kèm lý do dựa trên bất biến chứ không dựa trên cảm giác.",
      "Viết được synchronization policy cho một class bằng ngôn ngữ của chương 4.5, và đánh dấu bằng `@GuardedBy`.",
      "Bắt được một deadlock từ thread dump và chỉ ra thứ tự lock gây ra nó.",
      "Giải thích được vì sao double-checked locking là phản mẫu, bằng từ vựng happens-before của chương 16.",
      "Viết được một test jcstress chứng minh một race, và chứng minh bản đã sửa qua được.",
    ],
  },

  ocnj: {
    tagline: "Đọc Optimizing Cloud Native Java — đo trước, tối ưu sau: hệ phân loại hiệu năng, GC, JIT, phần cứng, observability, profiling và hệ phân tán.",
    audience: "Lập trình viên Java đã có một ứng dụng thật đang chạy và muốn biết vì sao nó nhanh hay chậm — bằng số đo, không bằng linh cảm. **Không phải sách dạy Java**: nó giả định bạn viết được ứng dụng rồi, và dạy cách quan sát nó.",
    hoursPerWeek: "6–8 giờ/tuần · 12 tuần",
    prereqs: [
      "Một ứng dụng Java hoặc Spring Boot thật chạy được — bạn cần cái gì đó để đo, mọi tuần đều đo trên nó.",
      "JDK 17 trở lên; tốt nhất JDK 21+ vì chương 13 và 15 dùng virtual thread, structured concurrency và scoped values.",
      "Docker chạy được: chương 8, 9 và 11 dựng container, Docker Compose và ngăn xếp Prometheus/OpenTelemetry.",
      "Đọc được stack trace và biết `jcmd`, `jstack` nằm ở đâu trong JDK.",
      "Chấp nhận rằng Phụ lục A (microbenchmarking) và Phụ lục B (danh mục antipattern) không có trong bộ nguồn; phần microbenchmarking được bù bằng JMH ở tuần 1.",
    ],
    steps: [
      { id: "oc-1", title: "Chọn ứng dụng để đo và dựng chỗ chạy tải", desc: "Một ứng dụng Java thật của bạn, cộng một cách sinh tải lặp lại được (script curl, k6, JMeter — cái nào cũng được). Tự đánh dấu khi bạn chạy được cùng một kịch bản tải hai lần và ra kết quả tương đương.", done: { kind: "manual" } },
      { id: "oc-2", title: "Tuần 1: Phần I — đo cho đúng trước khi chỉnh bất cứ thứ gì", desc: "Bảy đại lượng quan sát được, cách đọc đồ thị, bảy loại kiểm thử, thống kê phi chuẩn và bốn thiên kiến nhận thức. Đây là tuần duy nhất bảo vệ bạn khỏi việc chỉnh cờ JVM theo cảm giác — xong tuần này bạn báo cáo p99 thay vì trung bình.", href: "#/roadmap/ocnj", done: { kind: "track", id: "ocnj", pct: 8 } },
      { id: "oc-3", title: "Tuần 2–6: Phần II — xuống dưới nắp JVM", desc: "Tổng quan JVM, hai chương garbage collection, thực thi mã và JIT, rồi phần cứng cùng hệ điều hành. Phần dày nhất của sách và cũng là phần trả lời nhiều câu hỏi hiệu năng nhất. Kết thúc tuần 6 bạn đọc được một tệp GC log mà không cần tra cứu.", href: "#/roadmap/ocnj", done: { kind: "track", id: "ocnj", pct: 50 } },
      { id: "oc-4", title: "Tuần 7–10: Phần III và IV — chạy trên cloud rồi quan sát nó", desc: "Đóng gói và triển khai (Compose, Kubernetes, canary, container với GC), rồi dựng observability và profiling. Kết thúc tuần 10 ứng dụng của bạn chạy trong container có giới hạn bộ nhớ, xuất metric ra Prometheus, và bạn lấy được flame graph của nó.", href: "#/roadmap/ocnj", done: { kind: "track", id: "ocnj", pct: 83 } },
      { id: "oc-5", title: "Tuần 11–12: Phần V — concurrency, hệ phân tán và tương lai JVM", desc: "Amdahl, java.util.concurrent, Fork/Join và virtual thread; rồi CAP, Paxos/Raft, và ba dự án Panama/Leyden/Valhalla. Tuần 12 khép lại ví dụ Fighting Animals mở từ tuần 7.", href: "#/roadmap/ocnj", done: { kind: "track", id: "ocnj", pct: 100 } },
    ],
    method: [
      { title: "Đo trước, đọc sau, chỉnh cuối cùng", desc: "Mỗi tuần bắt đầu bằng một phép đo trên ứng dụng thật của bạn, rồi mới đọc chương giải thích con số đó. Đọc trước khi đo sẽ biến kiến thức thành định kiến — đúng thứ chương 2 cảnh báo." },
      { title: "Giữ lại mọi kết quả đo", desc: "Các tuần sau liên tục tham chiếu ngược: GC log tuần 3 giải thích được bằng lý thuyết tuần 4, flame graph tuần 10 chỉ có nghĩa khi đặt cạnh số liệu tuần 1." },
    ],
    pitfalls: [
      "**Chỉnh cờ JVM trước khi đo.** Đây là cái bẫy trung tâm mà cả cuốn sách viết ra để chống lại — chương 1 mở đầu bằng mục \"Hiệu năng Java theo cách sai lầm\" và chương 2 dành nguyên một mục cho thiên kiến nhận thức. Danh sách cờ đọc được ở chương 5 và 6 là để **hiểu cơ chế**, không phải để dán vào production.",
      "**Tưởng số liệu và cờ trong sách là hằng số.** Các collector, cờ mặc định ở chương 5, con số phần cứng ở chương 7 và API ở chương 13/15 đều gắn với một mốc JDK cụ thể. Đọc để hiểu cơ chế, còn giá trị mặc định thì tra lại theo JDK bạn đang chạy — HotSpot GC Tuning Guide ở chân thanh bên là chỗ tra.",
      "**Báo cáo trung bình.** Chương 2 dạy rất kỹ vì sao phân phối latency là phi chuẩn và trung bình che mất đúng phần bạn cần thấy. Nếu sau tuần 1 bạn vẫn báo cáo trung bình, tuần 1 chưa xong.",
      "**Bỏ qua chương 7 vì \"không phải việc của dev\".** Cache miss, context switch và false sharing là nguyên nhân của rất nhiều kết quả đo khó hiểu ở các chương sau. Chương này ngắn và trả lời nhiều câu hỏi hơn vẻ ngoài của nó.",
    ],
    doneWhen: [
      "Báo cáo hiệu năng bằng phân vị và nói được vì sao trung bình không đủ.",
      "Đọc được một tệp GC log và chỉ ra allocation rate, tỉ lệ promotion và nguyên nhân một đợt pause dài.",
      "Chọn được collector cho một workload cụ thể và nêu lý do bằng đánh đổi, không bằng danh tiếng.",
      "Dựng được metric và trace cho một service, rồi dùng chúng để chẩn đoán một sự cố thật.",
      "Lấy được flame graph bằng hai công cụ khác nhau và giải thích được vì sao chúng khác nhau.",
    ],
  },

  jpa: {
    tagline: "Đọc Java Persistence with Spring Data and Hibernate — từ paradigm mismatch tới persistence context, transaction, fetch plan và kiểm thử.",
    audience: "Lập trình viên Java đã dùng Spring Data JPA nhưng chưa biết Hibernate làm gì sau lưng mình — người đã từng gặp LazyInitializationException hoặc N+1 mà chỉ chữa được bằng cách thử.",
    hoursPerWeek: "6–8 giờ/tuần · 13 tuần",
    prereqs: [
      "Đọc và viết được SQL ở mức join và index — sách nói thẳng ở chương 1 rằng nắm vững mô hình quan hệ và SQL là điều kiện tiên quyết.",
      "Chạy được một ứng dụng Spring Boot thật để gõ theo từng chương.",
      "Một SQL database chạy được cục bộ hoặc qua Docker; mọi tuần đều đọc SQL do Hibernate sinh ra.",
      "Docker cho chương 17 và 18 — hai chương đó cần MongoDB và Neo4j.",
    ],
    steps: [
      { id: "jp-1", title: "Dựng chỗ chạy và bật SQL log", desc: "Một dự án Spring Boot trống nối tới một SQL database thật, với `spring.jpa.show-sql` đã bật. Bạn sẽ đọc SQL sinh ra ở gần như mọi tuần — không bật nó thì nửa giá trị cuốn sách biến mất.", done: { kind: "manual" } },
      { id: "jp-2", title: "Tuần 1–2: vì sao cần ORM, và repository đầu tiên", desc: "Paradigm mismatch qua năm mặt của nó, ba cách viết \"Hello World\", domain model CaveatEmptor và metadata, rồi toàn bộ cách lấy dữ liệu bằng Spring Data JPA.", href: "#/roadmap/jpa", done: { kind: "track", id: "jpa", pct: 15 } },
      { id: "jp-3", title: "Tuần 3–7: ánh xạ", desc: "Entity với value type và identity, ánh xạ property và embeddable và converter, bốn chiến lược inheritance, collection, rồi mọi hình dạng association. Phần dày nhất sách và là nơi quyết định schema bạn sẽ sống chung nhiều năm.", href: "#/roadmap/jpa", done: { kind: "track", id: "jpa", pct: 54 } },
      { id: "jp-4", title: "Tuần 8–10: cơ chế lúc chạy", desc: "Persistence context và vòng đời entity, transaction và điều khiển đồng thời, rồi fetch plan cùng các cơ chế cascade, Envers và filter. Kết thúc tuần 10 bạn giải thích được vì sao một đoạn mã sinh ra một nghìn câu SQL.", href: "#/roadmap/jpa", done: { kind: "track", id: "jpa", pct: 77 } },
      { id: "jp-5", title: "Tuần 11–13: ráp vào Spring và kiểm thử", desc: "Mẫu DAO viết tay, Spring Data JDBC, Spring Data REST, MongoDB, Hibernate OGM, Querydsl, và kiểm thử tầng persistence bằng Spring TestContext.", href: "#/roadmap/jpa", done: { kind: "track", id: "jpa", pct: 100 } },
      { id: "jp-6", title: "Tự phỏng vấn: kiểm tra mình đứng ở tầng nào", desc: "Trả lời thành lời trước khi lật đáp án mẫu. Đọc hiểu và nói ra được là hai việc khác nhau — chính chỗ này tách người đã hiểu khỏi người mới đọc qua. Bảng tổng kết chia theo bốn cấp cho biết bạn rụng ở tầng nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
    ],
    method: [
      { title: "Bật SQL log trước khi đọc", desc: "Mỗi chương ánh xạ kết thúc bằng một câu hỏi kiểm được: schema sinh ra trông thế nào, và một thao tác sinh ra mấy câu lệnh. Đọc mà không nhìn SQL là học thuộc annotation." },
      { title: "Giữ lại một dự án xuyên suốt", desc: "Sách dùng CaveatEmptor từ chương 3 tới hết. Giữ một dự án của riêng bạn theo cùng cách: mỗi tuần thêm vào nó, đừng dựng dự án mới mỗi chương." },
    ],
    pitfalls: [
      "**Đọc sách như một danh mục annotation.** Giá trị nằm ở đánh đổi giữa các chiến lược — chương 7 dành hẳn một mục \"Chọn chiến lược\" cho bốn cách ánh xạ inheritance. Học thuộc annotation mà không bật SQL log để nhìn schema và câu lệnh thật là bỏ đúng phần đó.",
      "**Chương 18 dạy công nghệ đã ngưng phát triển.** Hibernate OGM không còn được phát triển tích cực và không theo kịp Jakarta EE. Đọc để hiểu ý tưởng mở rộng khả chuyển của JPA sang NoSQL, đừng dựng hệ thống mới trên nó. Đây là ghi chú thời sự, không phải chê nguồn.",
      "**Tưởng tên package và giá trị mặc định là hằng số.** Ranh giới `javax.persistence` và `jakarta.persistence`, mặc định của Hibernate, API của Spring Data — tất cả đổi theo phiên bản. Đọc để hiểu cơ chế, còn cấu hình thì tra lại theo phiên bản đang chạy; Hibernate ORM documentation ở chân thanh bên là chỗ tra.",
      "**Bỏ qua chương 10 vì tên nó nghe hiền.** \"Quản lý dữ liệu\" là chương persistence context — cơ chế mà chương 12 về lazy loading và chương 11 về transaction đều đứng lên trên. Đọc lướt chương này là ba tuần sau không hiểu gì.",
    ],
    doneWhen: [
      "Nhìn một domain model là nói được cái gì nên là entity, cái gì nên là value type, và vì sao.",
      "Chọn được một trong bốn chiến lược inheritance cho một cây thừa kế cụ thể và nêu lý do bằng đánh đổi.",
      "Giải thích được vì sao một vòng lặp trên collection sinh ra n+1 câu SQL, và chữa được bằng ít nhất hai cách khác nhau.",
      "Nói được một entity đang ở trạng thái nào trong vòng đời persistence, và thao tác nào chuyển nó sang trạng thái nào.",
      "Chặn được lost update bằng optimistic locking, và nói được khi nào phải dùng pessimistic thay thế.",
      "Viết được test cho tầng persistence chạy trên database thật mà không rò rỉ trạng thái giữa các test.",
    ],
  },

  "spring-start": {
    tagline: "Spring Start Here 8 tuần — điểm bắt đầu Spring cho người mới, và bước đệm trước Spring Security.",
    audience: "Người viết được Java cơ bản (class, interface, annotation) và dựng được dự án Maven; **không cần biết trước gì về Spring**. Học xong lĩnh vực này rồi mới sang Spring Security.",
    hoursPerWeek: "4–5 giờ/tuần · 8 tuần",
    prereqs: [
      "JDK 17+ và Maven (hoặc Gradle) chạy được `mvn package`.",
      "Java: class, interface, generics, annotation ở mức đọc hiểu.",
      "Biết HTTP request/response là gì; chưa cần biết servlet.",
    ],
    steps: [
      { id: "sh-1", title: "Đọc Hướng dẫn học hiệu quả của sách", desc: "Tệp 00 nói cách đọc cuốn này: đọc gì trước, làm bài tập ra sao. Đánh dấu đã đọc rồi mới vào tuần 1.", href: "#/docs/springstart-00", done: { kind: "doc", id: "springstart-00" } },
      { id: "sh-2", title: "Tuần 1–4: context, bean, wiring, abstraction, scope, AOP", desc: "Phần Spring core — nền của mọi thứ sau này. Mỗi tuần một bài code nhỏ, làm trước khi tick.", href: "#/roadmap/spring-start", done: { kind: "track", id: "spring-start", pct: 50 } },
      { id: "sh-3", title: "Tuần 5–8: Spring Boot, MVC, REST, data source, transaction, Spring Data, test", desc: "Phần ứng dụng: từ context tới một REST service có database và test.", href: "#/roadmap/spring-start", done: { kind: "track", id: "spring-start" } },
      { id: "sh-4", title: "Đọc trọn 16 tệp", desc: "Đánh dấu đã đọc từng chương.", href: "#/docs", done: { kind: "docs", readPct: 100 } },
      { id: "sh-5", title: "Một dự án nhỏ tự làm từ đầu", desc: "REST API + PostgreSQL + `@Transactional` + test tích hợp, không copy từ sách. Tự đánh dấu khi chạy được và có ít nhất 5 test xanh.", done: { kind: "manual" } },
    ],
    method: [
      { title: "Một dự án xuyên suốt", desc: "Sách dùng nhiều dự án mẫu; bạn nên gom vào một dự án và để nó lớn dần theo từng chương." },
      { title: "Đọc log khởi động Spring Boot", desc: "Từ tuần 5, đọc log lúc app khởi động để thấy bean nào được tạo, auto-configuration nào bật." },
      { title: "Hỏi “Spring làm gì ở đây thay tôi?”", desc: "Với mỗi annotation, thử bỏ nó đi xem lỗi gì — hiểu Spring bằng cách tắt Spring." },
    ],
    pitfalls: [
      "Nhảy sang Spring Security hay microservice khi chưa hiểu bean scope và vòng đời.",
      "Dùng `@Autowired` trên field mọi nơi mà không hiểu constructor injection vì sao được khuyên.",
      "Bỏ chương test — đó là chương giúp bạn dám refactor.",
    ],
    doneWhen: [
      "Giải thích được Spring context là gì, bean được tạo và wiring thế nào, không cần nhìn sách.",
      "Tự dựng một REST service có database, transaction và test tích hợp chạy được từ đầu.",
      "Đọc một cấu hình Spring lạ và đoán được nó tạo bean gì.",
    ],
  },
  "ai-engineering": {
    tagline: "AI Engineering 12 tuần: xây ứng dụng trên foundation model và biết nó có tốt hay không.",
    audience: "Kỹ sư phần mềm muốn đưa LLM vào sản phẩm thật. Không cần nền machine learning, nhưng chương 2, 7 và 9 có phần kỹ thuật nặng hơn các chương khác.",
    hoursPerWeek: "5–7 giờ/tuần · 12 tuần",
    prereqs: [
      "Lập trình thành thạo một ngôn ngữ và gọi được API qua HTTP.",
      "Đọc hiểu Python đơn giản.",
      "Truy cập được một model qua API, hoặc chạy được một model nhỏ trên máy."
    ],
    steps: [
      {
        id: "ai-1",
        title: "Chọn một bài toán để theo suốt 12 tuần",
        desc: "Một việc nhỏ, có đầu vào và đầu ra chấm được đúng sai. Tự đánh dấu khi có 20 ví dụ kèm đáp án mong muốn.",
        done: {
          kind: "manual"
        }
      },
      {
        id: "ai-2",
        title: "Tuần 1–4: hiểu model và học đánh giá",
        desc: "Đánh giá đến trước prompt là có chủ ý: không có thước đo thì mọi cải tiến đều là cảm giác.",
        href: "#/roadmap/ai-engineering",
        done: {
          kind: "track",
          id: "ai-engineering",
          pct: 33
        }
      },
      {
        id: "ai-3",
        title: "Tuần 5–7: prompt, RAG và agent",
        desc: "Ba đòn bẩy rẻ nhất, theo đúng thứ tự nên thử.",
        href: "#/roadmap/ai-engineering",
        done: {
          kind: "track",
          id: "ai-engineering",
          pct: 58
        }
      },
      {
        id: "ai-4",
        title: "Tuần 8–12: finetuning, dataset, inference và kiến trúc",
        desc: "Phần tốn kém hơn. Đọc để biết khi nào cần tới, kể cả khi bạn chưa làm ngay.",
        href: "#/roadmap/ai-engineering",
        done: {
          kind: "track",
          id: "ai-engineering"
        }
      },
      { id: "ai-6", title: "Flashcard và trắc nghiệm theo chủ đề", desc: "42 thẻ và 42 câu có giải thích, chia 6 chủ đề bám 10 chương. Học xong phần nào thì ôn thẻ rồi làm câu của chủ đề đó; mục tiêu gặp 70 % ngân hàng và đúng từ 70 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "ai-7", title: "Tự phỏng vấn", desc: "24 câu tự luận, 6 chủ đề × 4 cấp độ. Trả lời thành lời trước khi lật đáp án mẫu; bảng tổng kết cho biết bạn rụng ở cấp nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
      {
        id: "ai-5",
        title: "Đọc trọn 10 chương",
        desc: "Đánh dấu đã đọc từng chương.",
        href: "#/docs",
        done: {
          kind: "docs",
          readPct: 100
        }
      }
    ],
    method: [
      {
        title: "Giữ một bộ đánh giá nhỏ",
        desc: "Chạy lại 20 ví dụ của bạn sau mỗi thay đổi về prompt, model hay cách truy xuất, và ghi điểm lại."
      },
      {
        title: "Đổi một thứ mỗi lần",
        desc: "Đổi model cùng lúc với prompt thì không biết cái nào có tác dụng."
      },
      {
        title: "Tách nguyên lý khỏi con số",
        desc: "Giá, kích thước context và tên model cũ đi rất nhanh; cách đánh giá và đánh đổi thì không."
      }
    ],
    pitfalls: [
      "Bắt đầu bằng finetuning khi chưa thử prompt và RAG cho tử tế.",
      "Tin điểm của AI judge mà không so với người chấm.",
      "Chọn model theo bảng xếp hạng công khai thay vì theo dữ liệu của chính bạn."
    ],
    doneWhen: [
      "Thiết kế được bộ đánh giá cho một ứng dụng AI và nói được giới hạn của nó.",
      "Quyết định được giữa prompt, RAG và finetuning cho một lỗi cụ thể.",
      "Giải thích được độ trễ và chi phí của một ứng dụng LLM đến từ đâu và giảm bằng cách nào."
    ]
  },
  "devops": {
    tagline: "Fundamentals of DevOps and Software Delivery 12 tuần: từ chạy app bằng tay tới hạ tầng có thể lặp lại.",
    audience: "Developer biết viết ứng dụng nhưng chưa tự đưa nó tới người dùng, hoặc đang dùng CI/CD do người khác dựng. Đây cũng là phần đọc nền cho **giai đoạn 2** của Lộ trình Senior Java.",
    hoursPerWeek: "5–6 giờ/tuần · 12 tuần",
    prereqs: [
      "Dùng được terminal Linux và đọc hiểu bash script ngắn.",
      "Biết Git ở mức branch, commit, pull request.",
      "Một tài khoản AWS riêng để thử, đã đặt cảnh báo chi phí; ví dụ trong sách tạo tài nguyên thật và có thể mất tiền."
    ],
    steps: [
      {
        id: "do-1",
        title: "Đặt cảnh báo chi phí AWS trước khi gõ lệnh đầu tiên",
        desc: "Tạo budget và cảnh báo qua email, bật MFA cho tài khoản root. Tự đánh dấu khi đã nhận được email thử.",
        done: {
          kind: "manual"
        }
      },
      {
        id: "do-2",
        title: "Tuần 1–6: deploy, IaC, orchestration, build và CI/CD",
        desc: "Cùng một ứng dụng mẫu được deploy bằng nhiều cách; so sánh các cách đó mới là bài học chính.",
        href: "#/roadmap/devops",
        done: {
          kind: "track",
          id: "devops",
          pct: 50
        }
      },
      {
        id: "do-3",
        title: "Tuần 7–12: nhiều môi trường, networking, bảo mật, dữ liệu, monitoring",
        desc: "Phần này gần với công việc vận hành hằng ngày nhất.",
        href: "#/roadmap/devops",
        done: {
          kind: "track",
          id: "devops"
        }
      },
      {
        id: "do-4",
        title: "Đọc trọn 11 chương",
        desc: "Đánh dấu đã đọc từng chương.",
        href: "#/docs",
        done: {
          kind: "docs",
          readPct: 100
        }
      },
      { id: "do-6", title: "Flashcard và trắc nghiệm theo chủ đề", desc: "42 thẻ và 42 câu có giải thích, chia 6 chủ đề bám 11 chương. Học xong phần nào thì ôn thẻ rồi làm câu của chủ đề đó; mục tiêu gặp 70 % ngân hàng và đúng từ 70 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "do-7", title: "Tự phỏng vấn", desc: "24 câu tự luận, 6 chủ đề × 4 cấp độ. Trả lời thành lời trước khi lật đáp án mẫu; bảng tổng kết cho biết bạn rụng ở cấp nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
      {
        id: "do-5",
        title: "Dựng lại hạ tầng của một dự án thật từ con số không",
        desc: "Xoá môi trường thử rồi dựng lại chỉ bằng code và pipeline. Tự đánh dấu khi không còn bước nào phải bấm tay.",
        done: {
          kind: "manual"
        }
      }
    ],
    method: [
      {
        title: "Làm ví dụ, rồi dọn ngay",
        desc: "Chạy `tofu destroy` (hoặc xoá tay) ở cuối mỗi buổi. Tài nguyên bỏ quên là cách mất tiền phổ biến nhất khi học cloud."
      },
      {
        title: "Hỏi vấn đề trước công cụ",
        desc: "Mỗi chương mở bằng một vấn đề rồi mới tới nhóm công cụ. Ghi lại vấn đề; công cụ sẽ đổi."
      },
      {
        title: "Làm phần “Get your hands dirty”",
        desc: "Các bài tập mở sau ví dụ là chỗ bạn thật sự hiểu, vì không có sẵn lời giải."
      }
    ],
    pitfalls: [
      "Dùng access key của tài khoản root hoặc commit key vào Git.",
      "Quên dọn tài nguyên sau buổi học.",
      "Học cú pháp một công cụ mà không biết nó thuộc nhóm nào và thay thế được bằng gì."
    ],
    doneWhen: [
      "Chọn được giữa server orchestration, VM, container và serverless cho một ứng dụng cụ thể, kèm lý do.",
      "Đưa một thay đổi từ commit tới production qua pipeline, và quay lui được.",
      "Vẽ được đường đi của một request qua DNS, VPC, load balancer tới ứng dụng và chỉ ra chỗ mã hoá."
    ]
  },
  "cloud-native-spring": {
    tagline: "Cloud Native Spring in Action 14 tuần: đưa một hệ thống Spring Boot từ máy của bạn lên production.",
    audience: "Người đã viết được REST service bằng Spring Boot, có database và test, và muốn biết phần còn lại của đường đi: container, Kubernetes, gateway, event, bảo mật, observability, GitOps. **Chưa biết Spring** thì học Spring Start Here trước.",
    hoursPerWeek: "5–6 giờ/tuần · 14 tuần",
    prereqs: [
      "Viết được một REST service Spring Boot có tầng service, repository và test.",
      "JDK 17+, Docker và một cluster cục bộ (minikube hoặc kind); phụ lục A hướng dẫn cài từng thứ.",
      "Biết Git và đọc được YAML."
    ],
    steps: [
      {
        id: "cn-1",
        title: "Dựng môi trường theo phụ lục A",
        desc: "Java, Docker, Kubernetes cục bộ và các công cụ dòng lệnh. Làm xong phần này trước để tuần 3 không phải dừng lại cài đặt.",
        href: "#/docs/cnspring-A",
        done: {
          kind: "doc",
          id: "cnspring-A"
        }
      },
      {
        id: "cn-2",
        title: "Tuần 1–7: từ khái niệm cloud native tới service chạy trên Kubernetes",
        desc: "15-Factor, cấu hình tách ngoài, dữ liệu, container image và Deployment. Tự gõ lại Catalog Service thay vì clone.",
        href: "#/roadmap/cloud-native-spring",
        done: {
          kind: "track",
          id: "cloud-native-spring",
          pct: 50
        }
      },
      {
        id: "cn-3",
        title: "Tuần 8–14: hệ phân tán và production",
        desc: "Reactive, gateway, event-driven, OAuth2, observability, GitOps, native image. Mỗi tuần thêm một mảnh vào Polar Bookshop.",
        href: "#/roadmap/cloud-native-spring",
        done: {
          kind: "track",
          id: "cloud-native-spring"
        }
      },
      {
        id: "cn-4",
        title: "Đọc trọn 18 tài liệu",
        desc: "Đánh dấu đã đọc từng chương, gồm cả hai phụ lục.",
        href: "#/docs",
        done: {
          kind: "docs",
          readPct: 100
        }
      },
      { id: "cn-6", title: "Flashcard và trắc nghiệm theo chủ đề", desc: "42 thẻ và 42 câu có giải thích, chia 6 chủ đề bám 16 chương. Học xong phần nào thì ôn thẻ rồi làm câu của chủ đề đó; mục tiêu gặp 70 % ngân hàng và đúng từ 70 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "cn-7", title: "Tự phỏng vấn", desc: "24 câu tự luận, 6 chủ đề × 4 cấp độ. Trả lời thành lời trước khi lật đáp án mẫu; bảng tổng kết cho biết bạn rụng ở cấp nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
      {
        id: "cn-5",
        title: "Đưa một service của chính bạn đi hết đường",
        desc: "Cùng một service: image không chạy bằng root, probe đủ, cấu hình tách ngoài, log và metric có correlation, pipeline tự build. Tự đánh dấu khi chạy được trên cluster.",
        done: {
          kind: "manual"
        }
      }
    ],
    method: [
      {
        title: "Một hệ thống, lớn dần",
        desc: "Cả cuốn sách xây Polar Bookshop. Giữ repo của bạn chạy được ở cuối mỗi chương rồi mới sang chương sau."
      },
      {
        title: "Đối chiếu phiên bản",
        desc: "Sách dùng Spring Boot 2.7 và Java 17. Học cơ chế từ sách, còn tên thuộc tính và starter thì tra theo phiên bản bạn đang dùng."
      },
      {
        title: "Phá rồi nhìn",
        desc: "Tắt database, giết một pod, làm chậm một service. Phần lớn nội dung nửa sau chỉ có nghĩa khi bạn thấy hệ thống phản ứng."
      }
    ],
    pitfalls: [
      "Clone repo mẫu rồi chỉ đọc: phần khó nằm ở cấu hình, và chỉ lộ ra khi bạn tự gõ sai.",
      "Chép cấu hình Spring Boot 2.7 vào dự án Boot 3 trở lên: nhiều tên thuộc tính và thư viện quan sát đã đổi.",
      "Thêm circuit breaker, gateway, event vào một hệ thống chưa cần tới chúng."
    ],
    doneWhen: [
      "Giải thích được mỗi yếu tố của 15-Factor giải quyết vấn đề vận hành nào.",
      "Tự đưa một service Spring Boot lên Kubernetes với cấu hình, secret, probe và graceful shutdown đúng.",
      "Lần được một request qua gateway, service và message broker chỉ bằng log, metric và trace."
    ]
  },
  "sa-spring": {
    tagline: "Software Architecture with Spring 10 tuần: chọn kiểu kiến trúc có lý do, rồi hiện thực nó bằng Spring.",
    audience: "Developer Spring muốn chuyển sang vai trò thiết kế: ghi lại quyết định, vẽ hệ thống cho người khác hiểu, và biết mỗi kiểu kiến trúc đổi cái gì lấy cái gì.",
    hoursPerWeek: "4–6 giờ/tuần · 10 tuần",
    prereqs: [
      "Dùng thạo Spring Boot: REST, Spring Data, test.",
      "Docker để chạy database, Kafka và các công cụ quan sát trong ví dụ.",
      "Nên đọc xong Learning Domain-Driven Design trước, để biết hệ thống cắt theo ranh giới nào."
    ],
    steps: [
      {
        id: "sa-1",
        title: "Tuần 1–2: quyết định, ngữ cảnh và monolith",
        desc: "ADR, C4 và lý do monolith thường là điểm xuất phát đúng.",
        href: "#/roadmap/sa-spring",
        done: {
          kind: "track",
          id: "sa-spring",
          pct: 20
        }
      },
      {
        id: "sa-2",
        title: "Tuần 3–6: client-server, microservices, event-driven, pipe-and-filter",
        desc: "Mỗi kiểu một ví dụ chạy được. Ghi một ADR ngắn cho mỗi kiểu: khi nào chọn, khi nào không.",
        href: "#/roadmap/sa-spring",
        done: {
          kind: "track",
          id: "sa-spring",
          pct: 60
        }
      },
      {
        id: "sa-3",
        title: "Tuần 7–10: bảo mật, quan sát, kiểm thử, hiệu năng, triển khai",
        desc: "Những mối quan tâm xuyên suốt quyết định một kiến trúc sống được hay không.",
        href: "#/roadmap/sa-spring",
        done: {
          kind: "track",
          id: "sa-spring"
        }
      },
      {
        id: "sa-4",
        title: "Đọc trọn 15 chương",
        desc: "Đánh dấu đã đọc từng chương.",
        href: "#/docs",
        done: {
          kind: "docs",
          readPct: 100
        }
      },
      { id: "sa-6", title: "Flashcard và trắc nghiệm theo chủ đề", desc: "42 thẻ và 42 câu có giải thích, chia 6 chủ đề bám 15 chương. Học xong phần nào thì ôn thẻ rồi làm câu của chủ đề đó; mục tiêu gặp 70 % ngân hàng và đúng từ 70 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "sa-7", title: "Tự phỏng vấn", desc: "24 câu tự luận, 6 chủ đề × 4 cấp độ. Trả lời thành lời trước khi lật đáp án mẫu; bảng tổng kết cho biết bạn rụng ở cấp nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
      {
        id: "sa-5",
        title: "Hồ sơ kiến trúc cho hệ thống bạn đang làm",
        desc: "Sơ đồ C4 hai mức đầu và ít nhất ba ADR, đưa cho một đồng nghiệp đọc. Tự đánh dấu khi họ hiểu mà không cần bạn giải thích.",
        done: {
          kind: "manual"
        }
      }
    ],
    method: [
      {
        title: "Viết đánh đổi, không viết ưu điểm",
        desc: "Mỗi kiểu kiến trúc ghi hai dòng: được gì và mất gì. Dòng thứ hai trống nghĩa là bạn chưa hiểu."
      },
      {
        title: "Cùng một bài toán, nhiều kiểu",
        desc: "Giữ nguyên một bài toán khi đi qua các chương 4–9 để thấy khác biệt nằm ở kiến trúc chứ không ở nghiệp vụ."
      },
      {
        title: "Kiểm code trước khi tin",
        desc: "Vài đoạn code in trong sách không compile. Chạy theo repo chính thức khi nghi ngờ."
      }
    ],
    pitfalls: [
      "Chọn microservices trước khi biết lý do phải tách.",
      "Vẽ sơ đồ C4 cho đủ bốn mức dù không ai đọc mức thứ tư.",
      "Để bảo mật, quan sát và kiểm thử tới sau cùng vì chúng nằm ở nửa sau cuốn sách."
    ],
    doneWhen: [
      "Viết được một ADR có ngữ cảnh, phương án bị loại và hệ quả.",
      "So sánh được monolith, microservices và event-driven cho cùng một bài toán.",
      "Chỉ ra được với một kiến trúc cho trước: hỏng ở đâu, đo bằng gì, triển khai thế nào."
    ]
  },
  "ddd": {
    tagline: "Learning Domain-Driven Design 8 tuần: để nghiệp vụ quyết định ranh giới và độ phức tạp của phần mềm.",
    audience: "Developer hoặc tech lead đang làm hệ thống có nghiệp vụ rối, hoặc sắp tách microservices mà chưa biết cắt ở đâu. Không cần biết trước DDD; ví dụ code bằng C# nhưng đọc được nếu bạn biết Java.",
    hoursPerWeek: "4–5 giờ/tuần · 8 tuần",
    prereqs: [
      "Đã làm ít nhất một hệ thống nghiệp vụ thật, để có chỗ áp các khái niệm vào.",
      "Hiểu transaction trong database quan hệ.",
      "Đọc được code hướng đối tượng (C# trong sách gần với Java)."
    ],
    steps: [
      {
        id: "dm-1",
        title: "Chọn một hệ thống bạn biết rõ làm vật mẫu",
        desc: "Mọi bài thực hành của lộ trình đều áp lên hệ thống này. Tự đánh dấu khi đã viết xong nửa trang mô tả công ty làm gì và kiếm tiền bằng gì.",
        done: {
          kind: "manual"
        }
      },
      {
        id: "dm-2",
        title: "Tuần 1–4: thiết kế chiến lược và chiến thuật",
        desc: "Subdomain, bounded context, rồi bốn cách hiện thực business logic từ transaction script tới event sourcing.",
        href: "#/roadmap/ddd",
        done: {
          kind: "track",
          id: "ddd",
          pct: 50
        }
      },
      {
        id: "dm-3",
        title: "Tuần 5–8: áp dụng vào hệ thống thật",
        desc: "Heuristic chọn pattern, EventStorming, hệ thống brownfield, microservices, event-driven và data mesh.",
        href: "#/roadmap/ddd",
        done: {
          kind: "track",
          id: "ddd"
        }
      },
      {
        id: "dm-4",
        title: "Đọc trọn 17 tài liệu",
        desc: "Đánh dấu đã đọc từng chương. Phụ lục tình huống nên đọc cuối cùng, khi bạn đã tự phán đoán được chỗ họ sai.",
        href: "#/docs",
        done: {
          kind: "docs",
          readPct: 100
        }
      },
      { id: "dm-6", title: "Flashcard và trắc nghiệm theo chủ đề", desc: "42 thẻ và 42 câu có giải thích, chia 6 chủ đề bám 16 chương. Học xong phần nào thì ôn thẻ rồi làm câu của chủ đề đó; mục tiêu gặp 70 % ngân hàng và đúng từ 70 %.", href: "#/quiz", done: { kind: "quiz", seenPct: 70, accuracy: 70 } },
      { id: "dm-7", title: "Tự phỏng vấn", desc: "24 câu tự luận, 6 chủ đề × 4 cấp độ. Trả lời thành lời trước khi lật đáp án mẫu; bảng tổng kết cho biết bạn rụng ở cấp nào.", href: "#/interview", done: { kind: "interview", seenPct: 50, passPct: 70 } },
      {
        id: "dm-5",
        title: "Một buổi EventStorming với người làm nghiệp vụ",
        desc: "Dù chỉ hai người và một góc nhỏ của quy trình. Tự đánh dấu khi có ảnh chụp kết quả và danh sách câu hỏi mở.",
        done: {
          kind: "manual"
        }
      }
    ],
    method: [
      {
        title: "Chiến lược trước, chiến thuật sau",
        desc: "Aggregate và value object không cứu được một ranh giới sai. Đừng nhảy tới chương 6 khi chưa phân loại được subdomain."
      },
      {
        title: "Phân loại rồi mới chọn pattern",
        desc: "Với mỗi phần của hệ thống mẫu, ghi nó là core, supporting hay generic trước khi nói tới cách code."
      },
      {
        title: "Làm bài tập cuối chương",
        desc: "Các câu hỏi ngắn nhưng gài đúng những chỗ hay hiểu nhầm; trả lời trước khi xem đáp án."
      }
    ],
    pitfalls: [
      "Áp domain model và event sourcing cho cả phần CRUD đơn giản.",
      "Coi mỗi bounded context, thậm chí mỗi aggregate, là một microservice.",
      "Dùng ngôn ngữ của bảng dữ liệu thay cho ngôn ngữ của người làm nghiệp vụ."
    ],
    doneWhen: [
      "Phân loại được subdomain của một công ty thật và giải thích vì sao.",
      "Vẽ được context map của hệ thống bạn đang làm, có tên quan hệ giữa các bên.",
      "Chọn được cách hiện thực business logic cho từng phần bằng lý do, không bằng sở thích."
    ]
  },
};

export const trackGuides = {
  ckad: {
    rhythm: "Mỗi tuần 5–6 bài: đọc bài (15 phút) → gõ lại lệnh/YAML trên cluster (30 phút) → làm “Thực hành cuối tuần” → tick khi đạt “Hoàn thành khi”. Tuần 8–10 chuyển sang luyện đề và thi thử.",
    before: ["Cluster chạy được (minikube/kind/Killercoda) và alias `k=kubectl`, biến `$do`, `$now` đã đặt.", "Đọc xong tài liệu Kiến thức nền tảng.", "Bật flashcards từ tuần 2, 10 phút mỗi ngày."],
    during: ["Chỉ tick khi làm lại được không nhìn tài liệu — không tick vì đã đọc.", "Gặp khái niệm lạ thì bấm chip 📖 để đọc chương sách tương ứng, rồi quay lại.", "Cuối tuần làm phần Thực hành và tự kiểm bằng “Hoàn thành khi”."],
    after: ["Chạy track CKAD Study Guide 6 tuần làm vòng ôn thứ hai.", "Làm 22 lab trong thời gian mục tiêu; thi thử tới khi ổn định ≥ 80 %.", "Đăng ký thi; ngày thi đọc thẻ “Trước giờ thi” CKAD ở Thực hành nhanh.", "Sau khi đậu: đọc Kubernetes in Action để hiểu cơ chế, rồi sang CKA."],
  },
  cka: {
    rhythm: "10 tuần, mỗi tuần 5–6 bài. Tuần 1–3 và 8 là trọng tâm (kiến trúc, kubeadm, etcd, troubleshooting); tuần 4–7 trùng CKAD khoảng nửa nên đi nhanh; tuần 9–10 luyện đề.",
    before: ["Xong CKAD hoặc làm được lab CKAD trong giờ.", "Cluster nhiều node bằng kind hoặc VM để tập kubeadm, drain node, upgrade — minikube một node không đủ.", "Có quyền `sudo` trên node để sửa static pod manifest."],
    during: ["Tuần 3 (etcd backup/restore, upgrade) làm ít nhất 3 lần từ đầu tới cuối.", "Tuần 8 (troubleshooting) là 30 % đề: tự phá cluster (đổi cert path, dừng kubelet) rồi tự chữa.", "Playbook ở Thực hành nhanh có chỉ tiêu thời gian — bấm giờ mỗi lần làm."],
    after: ["Chạy track CKA Study Guide 6 tuần làm vòng ôn thứ hai.", "Thi thử và lab; đọc thẻ “Trước giờ thi” CKA.", "Sau khi đậu và còn hiệu lực: sang CKS."],
  },
  cks: {
    rhythm: "10 tuần theo 6 domain của đề: setup, hardening cluster, hardening hệ thống, pod security & secrets, admission, supply chain, runtime. Tuần 8 tổng hợp kịch bản tấn công–phòng thủ, tuần 9–10 luyện đề.",
    before: ["Đang giữ CKA còn hiệu lực — điều kiện bắt buộc để thi.", "Cài sẵn kube-bench, Trivy, Falco trên cluster tập.", "Đọc lại RBAC và NetworkPolicy từ CKA/CKAD."],
    during: ["Mỗi công cụ (AppArmor, seccomp, Falco) viết ít nhất một profile/rule của riêng bạn, không chỉ chạy ví dụ.", "Tuần 8: tự dựng một kịch bản tấn công rồi chặn — đây là cách nhớ lâu nhất.", "Tick khi tự làm lại được, kể cả những bước cài đặt tẻ nhạt."],
    after: ["Chạy track CKS Study Guide 5 tuần làm vòng ôn thứ hai.", "Thi thử; đọc thẻ “Trước giờ thi” CKS.", "Áp dụng Pod Security Admission và NetworkPolicy mặc định ở cluster công ty.", "Theo dõi thay đổi curriculum CKS — đề đổi nhanh hơn CKAD/CKA."],
  },
  k8sbook: {
    rhythm: "9 tuần, mỗi tuần 2 chương và 4 mục; mỗi mục nêu mục tiêu, chỉ đúng mục sách cần đọc, bẫy và câu tự kiểm tra. Đọc chương (40–60 phút) rồi trả lời câu tự kiểm tra bằng lời của mình.",
    before: ["Biết terminal Linux và Docker; không cần biết Kubernetes.", "Có cluster để chạy ví dụ của sách (kind là đủ).", "Nếu đang luyện CKAD: dùng chip 📖 từ tuần giáo trình để đọc đúng chương, không đọc tuần tự."],
    during: ["Đọc phần được chỉ, không đọc cả chương nếu mục không yêu cầu.", "Trả lời câu tự kiểm tra bằng lời trước khi tick.", "Ghi lại bẫy bạn từng gặp ở công ty khớp với bẫy trong mục."],
    after: ["Quay lại giáo trình chứng chỉ với hiểu biết cơ chế — tốc độ làm lab sẽ tăng.", "Đọc Kubernetes: Up and Running nếu muốn góc nhìn vận hành của Google.", "Sang CKA."],
  },
  ckadbook: {
    rhythm: "6 tuần, 4 mục mỗi tuần bám 23 chương sách luyện thi CKAD: mỗi mục ưu tiên phần “Những điểm cốt yếu cho kỳ thi” rồi làm “Bài tập mẫu” cuối chương có bấm giờ; đáp án ở Phụ lục A, bảng ánh xạ đề cương ở Phụ lục B.",
    before: ["Đã hoàn thành lộ trình CKAD — track này ôn và bấm giờ, không dạy từ đầu.", "Cluster sẵn sàng (minikube/kind) có Ingress controller và CNI hỗ trợ NetworkPolicy cho tuần 6.", "Docker hoặc Podman để làm bài tập chương 4 (build image)."],
    during: ["Làm bài tập mẫu TRƯỚC khi đọc lời giải ở Phụ lục A.", "Bấm giờ mỗi bài; ghi lại bài nào vượt thời gian để làm lại ở tuần 6.", "Đối chiếu “Những điểm cốt yếu cho kỳ thi” với tuần tương ứng của giáo trình CKAD."],
    after: ["Thi thử tới khi ổn định ≥ 80 %; đọc thẻ “Trước giờ thi” CKAD.", "Đăng ký thi trong 2 tuần sau khi xong track — để kiến thức còn nóng."],
  },
  ckabook: {
    rhythm: "6 tuần, 4 mục mỗi tuần bám 22 chương sách luyện thi: mỗi mục ưu tiên phần “Trọng tâm cho kỳ thi” rồi làm “Bài tập mẫu” cuối chương có bấm giờ; đáp án ở Phụ lục A.",
    before: ["Đã hoàn thành lộ trình CKA — track này ôn và bấm giờ, không dạy từ đầu.", "Cluster nhiều node sẵn sàng để làm bài tập mẫu.", "Đọc chương 1 (luật chơi phòng thi) trước tuần 1."],
    during: ["Làm bài tập mẫu TRƯỚC khi đọc lời giải ở Phụ lục A.", "Bấm giờ mỗi bài; ghi lại bài nào vượt thời gian để ôn tuần 6.", "Đối chiếu “Trọng tâm cho kỳ thi” với tuần tương ứng của track CKA."],
    after: ["Thi thử lần cuối; đọc thẻ “Trước giờ thi” CKA.", "Đăng ký thi trong 2 tuần sau khi xong track — để kiến thức còn nóng."],
  },
  cksbook: {
    rhythm: "5 tuần, 4 mục mỗi tuần bám 7 chương sách luyện thi CKS: mỗi mục ưu tiên phần “Những điểm cốt yếu cho kỳ thi” rồi làm “Bài tập mẫu” cuối chương có bấm giờ; đáp án ở Phụ lục A.",
    before: ["Đã đậu CKA và hoàn thành lộ trình CKS — track này ôn và bấm giờ, không dạy từ đầu.", "Cluster kubeadm mà bạn sửa được static pod manifest, với CNI hỗ trợ NetworkPolicy.", "Cài sẵn kube-bench, Trivy và Falco trên node tập."],
    during: ["Làm bài tập mẫu TRƯỚC khi đọc lời giải ở Phụ lục A.", "Sao lưu `kube-apiserver.yaml` ra ngoài thư mục manifests trước mỗi lần sửa.", "Đọc phần **Bẫy** của từng mục: sách viết năm 2023, một số cú pháp đã đổi."],
    after: ["Thi thử tới khi ổn định ≥ 80 %; đọc thẻ “Trước giờ thi” CKS.", "Làm lại các bài vượt giờ trong ngân hàng đề CKS."],
  },
  kuar: {
    rhythm: "9 tuần, 4 mục mỗi tuần; mỗi tuần một bài thực hành trên cluster thật. Tuần 2 đọc Phụ lục (tự dựng cluster) ngay sau chương 3 thay vì để cuối sách.",
    before: ["Biết terminal Linux và Docker cơ bản; không cần biết Kubernetes.", "Docker Desktop hoặc kind + minikube cài sẵn (tuần 2 so hai công cụ).", "Một registry công khai (Docker Hub) để đẩy image ở tuần 1."],
    during: ["Làm bài thực hành tuần trước khi tick mục cuối tuần.", "Tuần 3–5 (Pod, Service, Deployment) đọc song song tuần 1–3 của giáo trình CKAD nếu đang luyện thi.", "Câu tự kiểm tra thường hỏi một lệnh hoặc một tham số cụ thể — trả lời được thì tick."],
    after: ["Vào giáo trình CKAD với nền vững.", "Chương 19–20 (bảo mật, chính sách) đọc lại khi làm CKS.", "Chương 22 (tổ chức ứng dụng) áp dụng cho repo manifest ở công ty."],
  },
  sysprog: {
    rhythm: "10 tuần, 5 mục mỗi tuần; mỗi mục chỉ đúng mục sách cần đọc, bẫy và câu tự kiểm tra. Đọc (30–45 phút) rồi compile và chạy đoạn code của mục đó.",
    before: ["Máy Linux có `gcc`, `make`, `gdb`, `valgrind`.", "Tạo một repo `sysprog-notes` để lưu code từng tuần.", "Đọc chương 1 (giới thiệu) và cài công cụ trong tuần 1."],
    during: ["Mọi đoạn C trong mục: gõ lại, compile với `-Wall -Wextra -g`, chạy dưới valgrind.", "Câu tự kiểm tra trả lời bằng cách viết chương trình nhỏ chứng minh, không chỉ bằng lời.", "Tuần 6–7 (luồng, đồng bộ) làm chậm; đây là phần khó nhất và dùng lại nhiều nhất."],
    after: ["Ôn flashcards và trắc nghiệm của lĩnh vực.", "Viết ba chương trình nhỏ (shell, malloc, server TCP).", "Đọc lại bài 04 của Java Scalability để nối JVM với kernel."],
  },
  springsec: {
    rhythm: "9 tuần, 2–4 mục mỗi tuần, phủ đủ 17 chương (2–18) — không chương nào chỉ nằm ở tài nguyên tuần. Mỗi mục: mục tiêu, đọc gì, bẫy, tự kiểm tra.",
    before: ["Dự án Spring Boot có REST controller để áp cấu hình từng chương.", "Xong Spring Start Here hoặc tự tin về bean, context, `@Configuration`.", "Bật `logging.level.org.springframework.security=DEBUG` sẵn."],
    during: ["Mang cấu hình của chương vào dự án của bạn, không tạo dự án mới mỗi chương.", "Viết ít nhất một test `MockMvc` cho mỗi cấu hình từ tuần 5.", "Tuần 8 (OAuth 2): dựng authorization server thật (Spring Authorization Server hoặc Keycloak)."],
    after: ["Dựng lại đủ ba vai OAuth 2 của tuần 8 mà không nhìn sách.", "Một PR bảo mật ở dự án thật.", "Quay lại lĩnh vực Senior Java giai đoạn 1 nếu đang theo lộ trình đó."],
  },
  "sj-gd1": {
    rhythm: "26 tuần, mỗi khối 2 tuần có 5–7 việc cụ thể; mỗi việc là MỘT bước trong “Cách thực hiện” của tài liệu giai đoạn. Khối cuối “Nghiệm thu” là cổng sang giai đoạn 2.",
    before: ["Tạo repo `java-deep-dive` theo việc đầu tiên của tuần 1.", "Effective Java và Java Concurrency in Practice đều có sẵn trong app — mở hai lĩnh vực đó song song.", "Xác định 2 điểm nóng hiệu năng ở dự án công ty làm case optimize."],
    during: ["Mỗi việc kết thúc bằng commit hoặc ghi chú Feynman — không có artifact thì chưa xong.", "Tuần 15–22 (Spring, @Transactional, JPA, SQL) mượn lĩnh vực Java Scalability bài 09–10.", "Không sang khối mới nếu khối cũ còn việc chưa tick."],
    after: ["Tự chấm ma trận năng lực lần đầu (mục tiêu ≥ 25 %).", "Đủ ≥ 5/6 tiêu chí nghiệm thu mới sang giai đoạn 2.", "Viết bài blog tổng kết 6 tháng."],
  },
  "sj-gd2": {
    rhythm: "26 tuần: Linux & networking → Docker → CI → CD → metrics → dashboard → logs → game day → portfolio. Mỗi khối 2 tuần có việc cụ thể và tuần 25–26 là buffer.",
    before: ["Một VPS ≈ 5 USD/tháng và một domain rẻ.", "Repo `springboot-cicd-observability` khởi tạo từ tuần 5.", "Đủ ≥ 5/6 tiêu chí nghiệm thu giai đoạn 1."],
    during: ["Mọi pipeline/dashboard phải chạy trên VPS thật, có URL để chỉ cho người khác.", "Tuần 21–22 game day: tự gây sự cố rồi dùng đúng metrics/logs của mình để chẩn đoán.", "Ghi số liệu trước/sau cho mỗi cải tiến — đây là chất liệu blog."],
    after: ["Chấm ma trận lần hai (≥ 50 %).", "Đủ ≥ 6/7 tiêu chí nghiệm thu mới sang giai đoạn 3.", "Bài blog về hành trình tự động hoá."],
  },
  "sj-gd3": {
    rhythm: "26 tuần: Kubernetes 12 tuần (mượn lĩnh vực Kubernetes trong app) → AWS & Terraform 8 tuần → dự án production-ready-platform → nước rút chứng chỉ 4 tuần → blog.",
    before: ["Tài khoản AWS với budget alert 10 USD đặt ngay ngày đầu.", "Cluster kind local cho 6 tuần đầu; EKS chỉ dùng khi làm dự án.", "Đủ ≥ 6/7 tiêu chí nghiệm thu giai đoạn 2."],
    during: ["Tuần 1–12 làm song song giáo trình CKAD/CKA ở lĩnh vực Kubernetes.", "Terraform: mọi tài nguyên phải `destroy` được sạch cuối ngày để giữ ngân sách.", "Dự án phải dựng lại được từ số 0 trong một buổi — tập ít nhất hai lần."],
    after: ["Chấm ma trận lần ba (≥ 75 %).", "Một chứng chỉ CKA hoặc AWS SAA.", "Đủ ≥ 6/7 tiêu chí nghiệm thu mới sang giai đoạn 4."],
  },
  "sj-gd4": {
    rhythm: "26 tuần: Kafka, idempotency/outbox, Redis, resilience (8 tuần) → đọc DDIA có kỷ luật (6 tuần, dùng lĩnh vực DDIA trong app) → design doc và luyện system design → mock interview → hồ sơ.",
    before: ["Đủ ≥ 6/7 tiêu chí nghiệm thu giai đoạn 3.", "Xin trước một bài toán thật ở công ty để viết design doc #1.", "Tìm 2 người có thể làm mock system design với bạn."],
    during: ["Tuần 1–2 dùng lĩnh vực Kafka; tuần 9–14 dùng lĩnh vực DDIA — tick ở cả hai nơi.", "Design doc phải được review thật và ít nhất một cái được triển khai.", "Mock interview ghi âm lại và tự nghe."],
    after: ["Chấm ma trận lần cuối (100 %).", "Hồ sơ Senior: CV, GitHub, ≥ 4 bài blog.", "Phỏng vấn thật."],
  },
  "fs-gd0": {
    rhythm: "2 tuần, 8 buổi 2–2,5 giờ, làm đúng thứ tự vì buổi sau dùng đầu ra của buổi trước. Mỗi buổi: đọc mục tương ứng trong tài liệu giai đoạn → làm → commit đầu ra → tick.",
    before: ["Smoke test môi trường xanh (tài liệu Thiết lập môi trường).", "Đọc tài liệu tổng quan: NFR ở bảng đầu là thước đo cho mọi quyết định của giai đoạn này.", "Tạo repo trống, bật branch protection cho `main`."],
    during: ["Viết NFR bằng số, không bằng tính từ — \"nhanh\" không kiểm được, \"p99 < 300 ms\" thì được.", "Mỗi ADR nêu ít nhất hai phương án thay thế và vì sao không chọn.", "gitleaks và Dependency-Check vào CI ngay từ commit đầu, đừng để \"sau\"."],
    after: ["Tick đủ khối Nghiệm thu rồi mới gắn tag `v0-design`.", "Cập nhật dòng giai đoạn 0 trong bảng tiến độ và nhật ký tuần.", "Sang track Giai đoạn 1."],
  },
  "fs-gd1": {
    rhythm: "4 tuần, 16 buổi: tuần 3 dựng nền, tuần 4 đặt hàng đúng, tuần 5 thanh toán và hết hạn, tuần 6 tấn công và chốt. Mỗi buổi kết thúc bằng một test xanh hoặc một tài liệu đầu ra.",
    before: ["Tag `v0-design` và CI xanh.", "Keycloak chạy được trong Docker Compose.", "Đọc mục 3–6 của tài liệu giai đoạn 1 (module, domain, API, luồng đồng thời) trước buổi 1."],
    during: ["Buổi 8 và 10 dễ trượt nhất; nếu trượt, cắt buổi 15 xuống 1 giờ chứ không bỏ buổi 13–14.", "Test đồng thời chạy lại 10 lần liên tiếp — một lần xanh không chứng minh gì.", "Không thêm Redis hay cache dù thấy chậm: đó là việc của giai đoạn 2."],
    after: ["`docs/security/attack-log-1.md` có 6 kịch bản và commit fix.", "`docs/perf/baseline-v1.md` — số liệu nền cho giai đoạn 2.", "Tick khối Nghiệm thu, gắn tag `v1-monolith`, sang Giai đoạn 2."],
  },
  "fs-gd2": {
    rhythm: "4 tuần, 16 buổi: tuần 7 đo và tìm nút thắt, tuần 8 đường ghi qua Redis, tuần 9 chặn lạm dụng và đổi mô hình thread, tuần 10 đường đọc, tấn công và chốt. Mỗi thay đổi là một mốc trong report.",
    before: ["Tag `v1-monolith` và `baseline-v1.md`.", "Môi trường đo cố định (Docker resource limit) — không đo trên máy đang chạy việc khác.", "Đọc mục 3 (phương pháp đo) của tài liệu giai đoạn 2 trước buổi 1."],
    during: ["Đo mỗi cấu hình 3 lần, lấy trung vị; ghi cả thử nghiệm không có tác dụng.", "Sau mỗi tối ưu chạy lại verify-no-oversell — nhanh mà oversell là hỏng.", "ADR-003 viết ở trạng thái Proposed trước khi code, chỉ sang Accepted khi có số."],
    after: ["`docs/perf/report.md` có bảng p95/p99 trước/sau mỗi mốc kèm flame graph.", "`docs/security/attack-log-2.md` có 6 kịch bản, gồm race trên đường Redis (buổi tấn công 3–4).", "Tick khối Nghiệm thu, gắn tag `v2-perf`, sang Giai đoạn 3."],
  },
  "fs-gd3": {
    rhythm: "5 tuần, 20 buổi: tuần 11 hạ tầng event, tuần 12 outbox và consumer trong monolith, tuần 13 tách order-service, tuần 14 tách payment-service và saga đầy đủ, tuần 15 security, chaos và chốt.",
    before: ["Tag `v2-perf` và report hiệu năng làm mốc hồi quy.", "Kafka KRaft, Apicurio, Kafka UI chạy trong Compose.", "Đọc mục 4–7 của tài liệu giai đoạn 3 (topic, outbox, saga, consumer) trước buổi 1."],
    during: ["Không tách service trước khi bốn đường saga xanh trong monolith (buổi 8).", "Mỗi consumer idempotent ngay từ đầu — replay 1.000 event không được đổi trạng thái.", "ADR-005/006/007 viết kèm số đo, không chỉ lập luận."],
    after: ["Chaos tắt payment-service 2 phút vẫn đúng 100% đơn.", "Attack log 3 có 6 kịch bản; Kafka chạy SASL/SCRAM + ACL.", "Tick khối Nghiệm thu, gắn tag `v3-events`, sang Giai đoạn 4."],
  },
  "fs-gd4": {
    rhythm: "4 tuần, 16 buổi: tuần 16 observability trên Compose, tuần 17 đóng gói và lên kind, tuần 18 pipeline và resilience, tuần 19 security, chaos và postmortem.",
    before: ["Tag `v3-events`.", "Máy đủ chạy kind 3 node cùng Strimzi, CloudNativePG, Grafana stack (xem Thiết lập môi trường).", "Đọc mục 3 (observability) trước buổi 1 — cần có mắt trước khi chuyển nhà."],
    during: ["Làm observability trên Compose trước; lên kind rồi mới thêm trace là mất khả năng so sánh.", "Pipeline fail thật khi có lỗ hổng High/Critical — không hạ ngưỡng để CI xanh.", "Chaos nào cũng đối chiếu dashboard và alert: alert không bắn là một phát hiện."],
    after: ["`docs/postmortem-001.md` blameless kèm 4 runbook.", "CI xanh có SBOM và chữ ký cosign; Kyverno chặn image không chữ ký.", "Tick khối Nghiệm thu, gắn tag `v4-prod`, sang Giai đoạn 5."],
  },
  "fs-gd5": {
    rhythm: "5 tuần, 20 buổi: tuần 20–21 SAD và threat model, tuần 22 chi phí và Well-Architected, tuần 23 thí nghiệm và đối chiếu, tuần 24 viết, nói và chốt.",
    before: ["Tag `v4-prod`; mọi ADR, report, attack log và postmortem ở một chỗ.", "Tài khoản AWS Pricing Calculator (không cần chạy cloud thật).", "Đọc mục 3 (arc42) trước buổi 1."],
    during: ["SAD dùng lại C4, ADR và số liệu đã có — không vẽ lại từ đầu.", "Mỗi phương án chi phí ghi rõ giả định; độ nhạy quan trọng hơn con số tuyệt đối.", "Trình bày cho người thật và ghi phản biện; tự trình bày cho mình không tính."],
    after: ["`docs/sad` hoàn chỉnh, ADR-008 có bảng chi phí.", "Bài viết hoặc slide công khai và proposal 2 trang từ phản biện.", "Tick khối Nghiệm thu, gắn tag `v5-sa`; xem mục \"Sau giai đoạn 5\" của tài liệu giai đoạn 5."],
  },
  modconc: {
    rhythm: "9 tuần, 3–4 mục mỗi tuần bám 8 chương; mỗi mục: mục tiêu, đọc phần nào, bẫy, tự kiểm tra. Mỗi tuần có ít nhất một đoạn code chạy trên JDK 21+.",
    before: ["JDK 21+ (tốt nhất là bản mới nhất) và biết bật `--enable-preview`.", "Một dự án nhỏ có I/O thật (HTTP client, JDBC) để thử virtual thread.", "Đọc bài 04–05 của Java Scalability nếu chưa."],
    during: ["Chạy lại ví dụ; ghi khác biệt giữa sách và JDK hiện tại.", "Tuần 3: đo pinning trên dự án của bạn bằng JFR.", "Tuần 8–9: đọc với câu hỏi “dự án tôi nên chọn gì?”, không chỉ hiểu API."],
    after: ["Áp một fan-out bằng StructuredTaskScope vào dự án thật.", "Đọc lại bài 08 của Java Scalability về connection pool — nút thắt mới sau virtual thread."],
  },
  ddia: {
    rhythm: "12 tuần, 4 mục mỗi tuần, một chương mỗi tuần; mỗi mục: mục tiêu, đọc phần nào, bẫy, tự kiểm tra. Cuối tuần viết một đoạn ngắn nối chương với hệ của bạn.",
    before: ["Chọn một hệ thật (của công ty hoặc dự án cá nhân) làm “ca nghiên cứu” xuyên suốt.", "Sổ tay hoặc file ghi chú theo chương.", "Chấp nhận tốc độ một chương mỗi tuần."],
    during: ["Đọc phần được chỉ; vẽ lại hình quan trọng bằng tay.", "Câu tự kiểm tra trả lời bằng ví dụ từ hệ của bạn.", "Tuần 8–9 khó nhất: đọc hai lần nếu cần, không bỏ."],
    after: ["Viết design note cho hệ của bạn và xin review.", "Nếu đang theo Lộ trình Senior Java giai đoạn 4: tick tuần 9–14 ở đó.", "Sang lĩnh vực PostgreSQL 14 Internals — chặng tiếp theo trên con đường Data, nơi isolation, lưu trữ và index của DDIA được xem trong một CSDL thật.", "Đọc Kafka: The Definitive Guide chương 5–6 và 14 với nền vừa có."],
  },
  pg: {
    rhythm: "12 tuần, 4 mục mỗi tuần bám năm Phần của sách; mỗi tuần một thí nghiệm psql. Đọc (40–60 phút) → gõ lại lệnh của sách trên lab → so output → trả lời tự kiểm tra → tick.",
    before: ["PostgreSQL 14+ chạy local hoặc Docker; tạo được extension `pageinspect` và `pg_buffercache`.", "Xong DDIA chương 4 và 8, hoặc tự tin với index B-tree và isolation level ở mức người dùng.", "Mở sẵn hai cửa sổ psql — chương isolation, snapshot và lock cần xen kẽ lệnh giữa hai phiên."],
    during: ["Mọi câu lệnh có output trong sách: gõ lại và so với output của bạn.", "Tuần 1 và 6 nhẹ chữ: dùng thời gian dư cho lab `pageinspect` và `pg_waldump`, đừng đọc vượt.", "Tuần 9–10 (scan và join): mỗi phương thức ép bằng `enable_*` một lần để thấy chi phí planner tính."],
    after: ["Một trang giải thích EXPLAIN (ANALYZE, BUFFERS) của một query chậm thật.", "Nếu đang theo Lộ trình Senior Java giai đoạn 1: quay lại tuần 21–22 (index và EXPLAIN) với nền vừa có.", "Sang lĩnh vực Kafka: The Definitive Guide — chặng tiếp theo trên con đường Data."],
  },
  "modern-java": {
    rhythm: "12 tuần, 4 mục mỗi tuần bám 21 chương; mỗi tuần một bài tập gõ code. Đọc (30–40 phút) → gõ ví dụ → làm bài tập → tick.",
    before: ["JDK 17+ và IDE có gợi ý refactor sang stream.", "Một codebase để thử refactor.", "Repo `modern-java-notes` lưu bài tập mỗi tuần."],
    during: ["Viết hai phiên bản (for-loop và stream) cho bài tập của tuần.", "Tuần 5 (parallel) đo bằng JMH trước khi kết luận.", "Tuần 9–11 (bất đồng bộ, reactive) đọc chậm và chạy ví dụ có độ trễ giả."],
    after: ["Một PR refactor thật được review.", "Nếu đang theo Lộ trình Senior Java giai đoạn 1: tick tuần 7–8 ở đó.", "Sang lĩnh vực Effective Java — chặng tiếp theo trên con đường Java Backend.", "Đọc Modern Concurrency in Java để tiếp phần bất đồng bộ."],
  },
  ej: {
    rhythm: "10 tuần, 4 mục mỗi tuần, một chương mỗi tuần (tuần 9 gộp chương 10–11); đủ 90 Item. Mỗi mục: mục tiêu, đọc Item nào, bẫy, tự kiểm tra. Đọc (30–45 phút) → gõ ví dụ sai rồi ví dụ đúng → tick.",
    before: ["JDK 17+ và clone `jbloch/effective-java-3e-source-code`.", "Xong Modern Java in Action hoặc tự tin với lambda/stream.", "Chọn một codebase thật làm nơi tìm vi phạm sau mỗi chương."],
    during: ["Mỗi Item: gõ bản sai, chạy thấy hỏng, rồi mới gõ bản đúng.", "Cuối mỗi tuần ghi một vi phạm tìm được trong codebase, kèm số Item.", "Tuần 9 nặng nhất (chương 10–11): chia làm hai nửa tuần nếu cần."],
    after: ["Bản đồ 90 Item một trang của riêng bạn (mục cuối tuần 10).", "Ba comment code review thật dẫn số Item.", "Sang lĩnh vực The Well-Grounded Java Developer — chặng tiếp theo trên con đường Java Backend."],
  },
  kafka: {
    rhythm: "11 tuần, 4 mục mỗi tuần bám chương 2–14; mỗi tuần một bài thực hành trên cluster của bạn. Đọc → làm trên cluster → trả lời tự kiểm tra → tick.",
    before: ["Cluster Kafka một broker (KRaft) chạy bằng Docker Compose.", "Một producer/consumer nhỏ bằng Java để sửa tham số theo từng chương.", "Đọc khái niệm topic/partition/offset 30 phút nếu chưa biết (chương 1 không trong bản dịch)."],
    during: ["Mọi tham số trong chương: đổi và quan sát trên cluster.", "Tuần 5 (tin cậy, exactly-once): tắt broker giữa chừng để thấy mất/trùng.", "Tuần 9–10: dựng Prometheus + Grafana cho cluster và đọc chương giám sát cùng dashboard."],
    after: ["Pipeline Connect + consumer exactly-once chạy được.", "Nếu đang theo Lộ trình Senior Java giai đoạn 4: tick tuần 1–4 ở đó.", "Đọc DDIA chương 11 (stream processing) nếu chưa."],
  },
  "spring-start": {
    rhythm: "8 tuần, 4 mục mỗi tuần bám 15 chương và hướng dẫn học; mỗi tuần một bài code. Đọc chương (30–40 phút) → làm ví dụ trong một dự án xuyên suốt → tick.",
    before: ["Đọc tệp 00 (hướng dẫn học hiệu quả) của sách.", "Dự án Maven trống với Spring Boot starter.", "Java: class, interface, annotation ở mức đọc hiểu."],
    during: ["Mọi ví dụ đưa vào một dự án duy nhất, để nó lớn theo chương.", "Với mỗi annotation, thử bỏ đi để xem Spring báo gì.", "Tuần 8 (test) không bỏ — test là thứ cho bạn dám refactor."],
    after: ["Một dự án REST + DB + transaction + test tự làm.", "Sang lĩnh vực Spring Security.", "Nếu đang theo Lộ trình Senior Java giai đoạn 1: tick tuần 15–18 ở đó."],
  },
  wgjd: {
    rhythm: "12 tuần, 4 mục mỗi tuần bám 16 chương; mỗi tuần một bài gõ tay trên máy thật. Đọc (40–60 phút) → gõ lại ví dụ → làm bài thực hành của tuần → trả lời tự kiểm tra → tick.",
    before: ["JDK 17 trở lên, gọi được `javac`, `java` và `javap` từ dòng lệnh.", "Một dự án Java thật để áp dụng chương build và chương container.", "Docker chạy được — tuần 8 và phần Testcontainers tuần 9 cần nó.", "Biết trước rằng chương 9 (Kotlin) và 10 (Clojure) không có trong bản dịch; tuần 6 dành để bù."],
    during: ["Mỗi chương có thứ để chạy — chương nào không gõ thì chương đó chưa đọc.", "Tuần 2 và tuần 11 dùng chung một công cụ: `javap -c`. Giữ lại output tuần 2 để đối chiếu ở tuần 11.", "Tuần 9–11 đọc mã Kotlin và Clojure liên tục: mở lại phần bổ túc tuần 6 thay vì bỏ chương."],
    after: ["Một ghi chú cho đội: ba chỗ trong codebase hiện tại sẽ được lợi từ Loom, Valhalla, Amber hoặc Panama.", "Sang lĩnh vực Java Under the Hood — chặng tiếp theo trên con đường Java Backend, đào sâu đúng tầng HotSpot mà chương 4–7 mới vẽ tổng quan: bytecode, class loading, JIT, GC, JMM.", "Đọc Modern Concurrency in Java để đi tiếp phần virtual thread mà chương 18 mới chỉ giới thiệu."],
  },  uh: {
    rhythm: "13 tuần, 4 mục mỗi tuần bám sáu chặng của series; mỗi tuần một thí nghiệm chạy thật. Đọc (40–60 phút) → chạy lại lệnh của bài trên máy mình → so hình dạng output với bài → trả lời tự kiểm tra → tick.",
    before: ["JDK 25 gọi được `javap`, `jcmd`, `jfr`; cài sẵn JOL, JMH, async-profiler và Eclipse MAT (đều miễn phí).", "Linux hoặc Docker chạy được — bài 13 và capstone cần giới hạn CPU/bộ nhớ của container thật.", "Giải nén mã lab bài 16–26 từ `originals/java/under-hood/src/` vào một thư mục làm việc riêng."],
    during: ["Số của bạn sẽ khác số trong bài — so hình dạng kết quả, không so từng con số.", "Mỗi bài có mục \"Ghép lại\": tự vẽ lại hình đó trên giấy trước khi đọc bảng tóm tắt.", "Tuần 10–11 (JMM, monitor, safepoint, virtual threads) nặng nhất: chạy litmus test và thread dump trước khi đọc phần giải thích."],
    after: ["Một trang chẩn đoán một sự cố thật (hoặc một kịch bản capstone) đi từ triệu chứng tới nguyên nhân bằng jcmd, JFR và heap dump.", "Nếu đang theo Lộ trình Senior Java giai đoạn 1: các mục GC, JMM, virtual thread và proxy ở đó đã có link sang bài tương ứng.", "Sang lĩnh vực Java Concurrency in Practice — chặng tiếp theo trên con đường Java Backend, nơi thread safety được dạy ở tầng thiết kế thay vì tầng mã máy."],
  },


  jcip: {
    rhythm: "10 tuần, 4 mục mỗi tuần bám 13 chương và phụ lục A; bảy trong mười tuần có bài gõ tay trên máy thật. Đọc (45–60 phút) → gõ lại listing sai rồi listing đúng → làm bài thực hành của tuần → trả lời tự kiểm tra → tick.",
    before: [
      "JDK 17 trở lên, biên dịch và chạy được từ dòng lệnh.",
      "Một máy nhiều nhân — nhiều bài thực hành chỉ lộ bug khi thật sự chạy song song.",
      "`jstack` gọi được (đi kèm JDK): tuần 7 dùng nó để bắt deadlock.",
      "Biết trước rằng chương 1, 9 (GUI) và 12 (kiểm thử) không có trong bản dịch; phần kiểm thử được bù bằng jcstress ở tuần 10.",
    ],
    during: [
      "Tuần 1–4 là Phần I của sách và là phần không được đọc lướt — mọi chương sau đều xây trên nó.",
      "Mỗi listing sai trong sách đứng ngay trước listing đúng. Gõ cả hai; giá trị nằm ở chỗ hiểu vì sao bản sai lại sai.",
      "Tuần 3, 5 và 9 không có bài gõ tay riêng — đó là ba tuần nặng về đọc thiết kế, dùng thời gian đó để đọc chậm chứ không phải để đi nhanh hơn.",
      "Giữ lại kết quả đo của tuần 8 (ConcurrentHashMap so với synchronizedMap): tuần 10 sẽ hiểu vì sao chênh lệch đó tồn tại.",
    ],
    after: [
      "Viết synchronization policy cho một class thật trong dự án của bạn, đánh dấu bằng `@GuardedBy`.",
      "Sang lĩnh vực Optimizing Cloud Native Java — chặng tiếp theo trên con đường Java Backend, nơi những gì bạn vừa học về lock và thread pool được đem ra đo bằng GC log, JFR và flame graph.",
      "Rồi tới Java & Spring Boot Scalability, nơi công thức sizing pool của chương 8 được dùng lại vào bài toán Tomcat thật.",
      "Đọc Modern Concurrency in Java để thấy virtual thread đổi những giả định nào của cuốn này, và giữ nguyên những gì.",
    ],
  },

  ocnj: {
    rhythm: "12 tuần, 4 mục mỗi tuần bám 15 chương theo năm Phần của sách; mười một trong mười hai tuần có bài đo trên máy thật. Đo trước (30 phút) → đọc chương giải thích con số vừa đo (45–60 phút) → làm bài thực hành của tuần → trả lời tự kiểm tra → tick.",
    before: [
      "Một ứng dụng Java hoặc Spring Boot thật đang chạy — mọi tuần đều đo trên nó.",
      "Một cách sinh tải lặp lại được (script curl, k6, JMeter): tuần 1 dựng nó, mười một tuần sau dùng lại.",
      "JDK 17 trở lên; JDK 21+ cho chương 13 và 15 (virtual thread, structured concurrency, scoped values).",
      "Docker chạy được: tuần 7 đóng gói container, tuần 9 dựng Prometheus và OpenTelemetry Collector.",
      "Biết trước rằng Phụ lục A (microbenchmarking) và Phụ lục B (danh mục antipattern) không có trong bộ nguồn; phần microbenchmarking được bù bằng JMH ở tuần 1.",
    ],
    during: [
      "Tuần 1 là trọn Phần I và là tuần quan trọng nhất: nó dạy đo cho đúng trước khi bạn kịp chỉnh bất cứ thứ gì.",
      "Giữ lại mọi kết quả đo. GC log tuần 3 được giải thích bằng lý thuyết tuần 4; flame graph tuần 10 chỉ có nghĩa khi đặt cạnh số liệu tuần 1.",
      "Tuần 8 không có bài gõ tay — đó là tuần thiết kế observability trên giấy, và kế hoạch viết ra ở đó chính là bài thực hành của tuần 9.",
      "Ví dụ Fighting Animals mở ở tuần 7 và khép lại ở tuần 12: đừng bỏ nó giữa chừng.",
      "Cờ JVM và giá trị mặc định trong sách gắn với một mốc JDK cụ thể. Đọc để hiểu cơ chế, rồi tra lại theo JDK của bạn — HotSpot GC Tuning Guide ở chân thanh bên.",
    ],
    after: [
      "Chạy lại phép đo của tuần 1 trên chính ứng dụng đó và so với con số ban đầu; giải thích mọi chênh lệch bằng từ vựng của sách.",
      "Sang lĩnh vực Java & Spring Boot Scalability — chặng tiếp theo trên con đường Java Backend, nơi kỷ luật đo lường này được áp vào bài toán Tomcat và pool sizing thật.",
      "Đọc Modern Concurrency in Java để đi sâu phần virtual thread mà chương 13 và 15 chỉ mở đầu.",
    ],
  },

  jpa: {
    rhythm: "13 tuần, 4 mục mỗi tuần bám đủ 20 chương theo thứ tự sách; cả mười ba tuần đều có bài gõ tay. Đọc mục được chỉ (45–60 phút) → gõ ví dụ vào dự án xuyên suốt của bạn → bật SQL log và đối chiếu với điều chương vừa nói → trả lời tự kiểm tra → tick.",
    before: [
      "Đọc và viết được SQL ở mức join và index — chương 1 nói thẳng đây là điều kiện tiên quyết của cả cuốn sách.",
      "Một dự án Spring Boot trống để giữ xuyên suốt 13 tuần; đừng dựng dự án mới mỗi chương.",
      "Một SQL database chạy được cục bộ hoặc qua Docker, và `spring.jpa.show-sql` đã bật từ tuần 1.",
      "Docker cho tuần 12 và 13 — chương 17 cần MongoDB, chương 18 cần cả MongoDB lẫn Neo4j.",
    ],
    during: [
      "Bật SQL log rồi mới đọc. Gần như mọi chương ánh xạ kết thúc bằng một câu hỏi kiểm được: schema sinh ra trông thế nào, và một thao tác sinh ra mấy câu lệnh.",
      "Tuần 8 (chương 10) là bản lề: persistence context là cơ chế mà chương 11 về transaction và chương 12 về lazy loading đều đứng lên trên. Đọc lướt tuần này là ba tuần sau không hiểu gì.",
      "Giữ lại schema và SQL log của từng tuần. Tuần 10 về n+1 chỉ có nghĩa khi đặt cạnh các ánh xạ association bạn viết ở tuần 6 và 7.",
      "Tuần 5 hiện thực cùng một cây thừa kế bằng cả bốn chiến lược. Nghe thừa nhưng đó là cách duy nhất để mục \"Chọn chiến lược\" của chương 7 trở thành hiểu biết thay vì một bảng thuộc lòng.",
      "Tên package và giá trị mặc định trong sách gắn với một phiên bản cụ thể. Đọc để hiểu cơ chế, rồi tra lại theo phiên bản của bạn — Hibernate ORM documentation ở chân thanh bên.",
    ],
    after: [
      "Mở lại một dự án Spring Data JPA cũ của bạn, bật SQL log, và tìm ít nhất một chỗ đang sinh n+1 hoặc đang giữ transaction dài hơn cần thiết.",
      "Sang lĩnh vực Java & Spring Boot Scalability — chặng tiếp theo trên con đường Java Backend, nơi bẫy @Transactional và việc sizing connection pool được nhìn từ phía vận hành.",
      "Đọc lại chương 11 khi bạn gặp một sự cố đồng thời thật; nó đọc khác hẳn khi đã có một lost update trong log.",
    ],
  },

  "ai-engineering": {
    rhythm: "12 tuần, 4 mục mỗi tuần. Chương 6 (RAG và agent) và chương 7 (finetuning) mỗi chương hai tuần vì dài và nhiều kỹ thuật.",
    before: [
      "Có 20 ví dụ kèm đáp án mong muốn cho bài toán bạn chọn.",
      "Đặt giới hạn chi tiêu cho API key trước khi viết vòng lặp gọi model.",
      "Tạo một bảng ghi thí nghiệm: ngày, thay đổi, điểm, chi phí."
    ],
    during: [
      "Chạy lại bộ ví dụ sau mỗi thay đổi và ghi vào bảng.",
      "Chương 2, 7 và 9 có công thức: nắm trực giác trước, quay lại công thức sau.",
      "Đánh dấu những chỗ nêu giá hay tên model cụ thể, và kiểm lại số hiện hành khi cần dùng."
    ],
    after: [
      "Viết một trang tổng kết: kỹ thuật nào nâng điểm nhiều nhất trên mỗi đồng bỏ ra.",
      "Quay lại module Generative AI trong ma trận năng lực Senior Java và tự chấm lại."
    ]
  },

  "devops": {
    rhythm: "12 tuần, 4 mục mỗi tuần. Riêng chương 3 về orchestration được chia hai tuần vì có bốn cách deploy khác nhau. Mỗi buổi: đọc, chạy ví dụ, dọn tài nguyên.",
    before: [
      "Tài khoản AWS thử nghiệm có budget alert và MFA.",
      "Cài Docker, OpenTofu, Ansible, Packer và Node.js bản LTS hiện hành.",
      "Tạo một repo GitHub trống để dùng cho các tuần CI/CD."
    ],
    during: [
      "Kết thúc buổi nào cũng dọn tài nguyên, kể cả khi ví dụ chưa chạy xong.",
      "Ghi một bảng so sánh các cách deploy qua chương 1–3: thời gian, chi phí, cách quay lui.",
      "Phiên bản trong sách cũ dần; kiểm phiên bản AMI, runtime và provider trước khi chạy."
    ],
    after: [
      "Áp bảng so sánh của bạn vào dự án đang làm và đề xuất đúng một cải tiến.",
      "Sang giai đoạn 2 của Lộ trình Senior Java để làm bản thực chiến có nghiệm thu."
    ]
  },

  "cloud-native-spring": {
    rhythm: "14 tuần, 4 mục mỗi tuần, đi theo thứ tự sách vì Polar Bookshop lớn dần từng chương. Đọc mục được chỉ, gõ phần code tương ứng, làm bài thực hành của tuần, rồi trả lời câu tự kiểm tra không nhìn sách.",
    before: [
      "Hoàn thành phụ lục A và chạy được `kubectl get nodes` trên cluster cục bộ.",
      "Tạo repo riêng cho Polar Bookshop của bạn; commit ở cuối mỗi chương.",
      "Ghi sẵn phiên bản Spring Boot bạn dùng nếu khác 2.7 của sách."
    ],
    during: [
      "Tuần 4 và 5 (cấu hình, dữ liệu) là nền của mọi chương sau; đừng đọc lướt.",
      "Từ tuần 8, giữ Docker Compose chạy được toàn hệ thống trước khi đưa lên Kubernetes.",
      "Khi cấu hình trong sách không chạy ở phiên bản của bạn, tra migration guide rồi ghi lại khác biệt."
    ],
    after: [
      "Gỡ một mảnh khỏi Polar Bookshop (gateway hoặc broker) và viết ra hệ thống mất gì.",
      "Sang con đường Kubernetes & Cloud nếu bạn muốn đi sâu phần cluster."
    ]
  },

  "sa-spring": {
    rhythm: "10 tuần, 4 mục mỗi tuần. Hai tuần đầu là quyết định và tài liệu, bốn tuần giữa là các kiểu kiến trúc, bốn tuần cuối là vận hành.",
    before: [
      "Chọn một bài toán nhỏ để dựng lại qua nhiều kiểu kiến trúc.",
      "Tạo thư mục `docs/adr` trong repo của bạn.",
      "Clone repo chính thức của sách để đối chiếu code."
    ],
    during: [
      "Mỗi tuần viết ít nhất một ADR, dù chỉ mười dòng.",
      "Khi code in trong sách không compile, so với repo trước khi nghi ngờ bản thân.",
      "Ở mỗi kiểu kiến trúc, hỏi: một thành phần chết thì người dùng thấy gì?"
    ],
    after: [
      "Gom ADR và sơ đồ C4 thành hồ sơ kiến trúc cho một hệ thống thật.",
      "Đưa hồ sơ cho đồng nghiệp phản biện, rồi cập nhật những quyết định không đứng vững."
    ]
  },

  "ddd": {
    rhythm: "8 tuần, 4 mục mỗi tuần, khoảng hai chương ngắn một tuần. Phần thực hành luôn áp lên cùng một hệ thống bạn chọn từ đầu.",
    before: [
      "Chọn hệ thống mẫu và viết nửa trang mô tả nghiệp vụ.",
      "Tìm một người làm nghiệp vụ chịu trả lời câu hỏi của bạn.",
      "Chuẩn bị một chỗ vẽ: giấy khổ lớn hoặc bảng trắng online."
    ],
    during: [
      "Tuần 1 và 2 quyết định giá trị của phần còn lại; làm lại nếu phân loại subdomain còn gượng.",
      "Ghi từ điển ubiquitous language từ tuần 1 và sửa nó mỗi tuần.",
      "Với mỗi pattern ở tuần 3 và 4, tìm trong hệ thống mẫu một chỗ hợp và một chỗ không hợp."
    ],
    after: [
      "Đọc lại context map vẽ ở tuần 2 và sửa bằng những gì bạn biết bây giờ.",
      "Sang Software Architecture with Spring để hiện thực các ranh giới vừa vẽ."
    ]
  },
};

// Cách đọc một NHÓM tài liệu (khoá = docs[].group). Hiện chỉ lĩnh vực Kubernetes
// có nhóm; lĩnh vực một nguồn không cần vì trackGuides đã nói cách đọc cuốn đó.
export const groupGuides = {
  "Luyện thi & tra cứu (tự biên)": {
    howToRead: "Ba Study Guide đọc một lần từ đầu tới cuối trước khi vào giáo trình tương ứng; ba Cheat Sheet không đọc — mở khi làm lab và trước giờ thi. Prerequisites đọc trước tất cả.",
    pace: "Study Guide: 1–2 buổi mỗi cuốn. Cheat Sheet: tra cứu.",
  },
  "Kubernetes in Action (Lukša, Manning)": {
    howToRead: "Sách nền đọc tuyến tính; theo track “Kubernetes in Action” 9 tuần, hoặc đọc đúng chương mà chip 📖 trong tuần giáo trình CKAD/CKA/CKS trỏ tới. Mỗi chương có ví dụ chạy được trên kind — chạy, đừng chỉ đọc.",
    pace: "Một chương 40–60 phút; 2 chương mỗi tuần.",
  },
  "CKAD Study Guide (Muschko, O'Reilly)": {
    howToRead: "Sách luyện thi bám curriculum CKAD: đọc SAU giáo trình CKAD làm vòng ôn thứ hai, hoặc đọc đúng chương mà chip 📖 trong tuần giáo trình trỏ tới. Mỗi chương ưu tiên mục “Những điểm cốt yếu cho kỳ thi” rồi làm “Bài tập mẫu” có bấm giờ; đáp án ở Phụ lục A — đọc sau khi tự làm. Phụ lục B ánh xạ từng mục tiêu đề tới chương.",
    pace: "4 chương mỗi tuần trong 6 tuần theo track “CKAD Study Guide”.",
  },
  "CKA Study Guide (Muschko, O'Reilly)": {
    howToRead: "Sách luyện thi bám curriculum CKA: đọc SAU giáo trình CKA làm vòng ôn thứ hai. Mỗi chương ưu tiên mục “Trọng tâm cho kỳ thi” rồi làm “Bài tập mẫu” có bấm giờ; đáp án ở Phụ lục A — đọc sau khi tự làm.",
    pace: "4 chương mỗi tuần trong 6 tuần theo track “CKA Study Guide”.",
  },
  "CKS Study Guide (Muschko, O'Reilly)": {
    howToRead: "Sách luyện thi bám 6 domain của đề CKS: đọc SAU giáo trình CKS làm vòng ôn thứ hai, hoặc đọc đúng chương mà chip 📖 trong tuần giáo trình trỏ tới. Mỗi chương ưu tiên mục “Những điểm cốt yếu cho kỳ thi” rồi làm “Bài tập mẫu” có bấm giờ; đáp án ở Phụ lục A — đọc sau khi tự làm. Sách viết năm 2023 nên đọc kèm phần Bẫy của track để biết chỗ đã đổi.",
    pace: "7 chương trong 5 tuần theo track “CKS Study Guide”; mỗi chương dài gấp đôi chương CKAD/CKA nên chia thành 3–4 mục.",
  },
  "Kubernetes: Up and Running (O'Reilly)": {
    howToRead: "Cuốn nhập môn của các tác giả từ Google: đọc trước hoặc song song giáo trình CKAD theo track “Kubernetes: Up and Running” 9 tuần. Phụ lục (tự dựng cluster) đọc ở tuần 2 ngay sau chương 3.",
    pace: "Một chương 30–45 phút; 2–3 chương mỗi tuần, kèm một bài thực hành.",
  },
};
