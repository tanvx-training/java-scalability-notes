# 📚 DevPrep — Học · Ôn tập · Luyện thi

Web app tĩnh (vanilla JS, **không cần build, không dependency**) cho một nền tảng học đa lĩnh vực.
Mười tám lĩnh vực — **Kubernetes & chứng chỉ** (CKAD, CKA, CKS + ba bản dịch sách), **Lập trình hệ thống**
(UIUC CS 241), **Java & Spring Boot Scalability**, **Modern Java in Action**, **Effective Java**, **The Well-Grounded Java
Developer**, **Java Under the Hood**, **Java Concurrency in Practice**, **Optimizing Cloud Native Java**, **Java Persistence with Spring Data and Hibernate**, **Designing Data-Intensive Applications**, **PostgreSQL 14 Internals**, **Kafka: The Definitive Guide**, **Modern
Concurrency in Java**, **Spring Start Here**, **Spring Security** và **Lộ trình Senior Java** — dùng
chung một bộ view; thanh bên dạng cây **Con đường › Lĩnh vực › Module** đổi toàn bộ nội dung.

Nguồn markdown nằm ở [`../sources/`](../sources/README.md); app đọc bản sao `webapp/content/` do
`scripts/build-content.sh` tạo.

## Tính năng

| Trang | Nội dung |
|---|---|
| 🗓️ Kế hoạch tuần | **Toàn cục** (mọi lĩnh vực): lịch 104 tuần gắn ngày (05/10/2026 → 01/10/2028) theo kế hoạch "một dự án, mọi cuốn sách" (`sj-06`): tuần hiện tại tính từ ngày thật; **việc tuần này** gom một lát trục Senior (`sj-gd*`), một lát FlashSale (`fs-gd*`, nửa tốc) hoặc giáo trình CKAD/CKA (năm 2) và chương sách đọc just-in-time — checkbox tick thẳng vào `roadmap.checked` / `docs.read`; **giờ học** ghi từng buổi (ngày, giờ, loại, ghi chú) so với mục tiêu, biểu đồ 8 tuần; **nợ tuần trước**; **nghi thức** review tuần / review quý (tuần 13, 26, …); mốc sắp tới (tag, cổng, thi, nghỉ); thanh 104 tuần + toàn bộ lịch theo quý; cài đặt ngày bắt đầu (thứ Hai) và giờ mục tiêu. Trang Tổng quan và tổng quan mọi lĩnh vực có thẻ *Tuần này* |
| 🧭 Con đường học | Bảy con đường bao trên 23 lĩnh vực: ☸️ **Kubernetes & Cloud**, ☕ **Java Backend** (Spring Start → Modern Java → Effective Java → The Well-Grounded Java Developer → Java Under the Hood → Java Concurrency in Practice → Optimizing Cloud Native Java → Java Persistence → Java Scalability → Modern Concurrency → Spring Security → Cloud Native Spring, nền tuỳ chọn: Lập trình hệ thống), 🗄️ **Data & Distributed** (DDIA → PostgreSQL 14 Internals → Kafka), 🚀 **DevOps & Delivery** (Fundamentals of DevOps), 🏛️ **Kiến trúc & Thiết kế** (Learning DDD → Software Architecture with Spring), 🤖 **AI Engineering**, 🛒 **Dự án thực chiến** (pet project FlashSale — được link tài liệu mọi con đường). Lộ trình Senior Java là **trục xuyên suốt** (4 giai đoạn → con đường). Cây ở thanh bên và trang Tổng quan; thẻ *Con đường của bạn* trên tổng quan lĩnh vực; badge con đường trên module ma trận |
| 🌳 Tổng quan (`#/`) | **Toàn cục**: hàng *Hôm nay* (tuần này · tiếp tục mục mở gần nhất ở mọi lĩnh vực · tiến độ từng chương trình thực hành); **cây kiến thức** gốc → 4 con đường → lĩnh vực theo thứ tự học → nền tuỳ chọn, cộng trục Senior Java. Mỗi lĩnh vực là một nút trên tuyến màu của con đường (đặc = xong, viền = đang học, xám = chưa học, viền đứt = nền tuỳ chọn), đoạn tuyến đã đi qua tô màu; mở/thu gọn từng con đường (`home.open`). Chọn một nút → khung bên phải hiện mô tả, tiến độ và module của nó, bấm module là chuyển lĩnh vực và mở luôn (màn hẹp: bấm nút là vào thẳng lĩnh vực) |
| 🌲 Thanh bên dạng cây | *Của tôi* (Tổng quan, Kế hoạch tuần, Thực hành) · *Con đường* (mỗi con đường mở/đóng được, lưu `nav.open`; con đường của lĩnh vực đang học tự mở) › lĩnh vực trên tuyến › **module của lĩnh vực đang học** thành lá ngay dưới nút · trục Senior Java. Module và nhóm lấy từ `NAV_GROUPS`, tiến độ từ `lib/tree.js` — thêm lĩnh vực/module/con đường ở `fields.js`/`paths.js` là cây tự có nút |
| 🏠 Tổng quan lĩnh vực (`#/dashboard`) | Breadcrumb theo cây; hero theo lĩnh vực; thẻ **Con đường của bạn** (vị trí, lĩnh vực kế tiếp); **Tiếp tục** (mục mở gần đây); **Bước tiếp theo** lấy từ Hướng dẫn học; số liệu lộ trình / tài liệu đã đọc / flashcard / trắc nghiệm / phỏng vấn / thi thử / ma trận; **chuỗi ngày học** 14 ngày |
| 🧭 Hướng dẫn học | Mỗi lĩnh vực: cho ai, bao lâu, cần gì trước; **lộ trình khuyến nghị** cấp module (stepper) với trạng thái tính từ tiến độ thật (track, tài liệu đã đọc, flashcard, trắc nghiệm, thi thử, ma trận, hoặc tự tick); cách học hiệu quả; bẫy phương pháp; “coi như xong khi”; cách học từng track |
| 🗺️ Lộ trình học | 35 track / 1527 mục theo tuần, mỗi mục một bài học markdown; khối **Cách học track này**; badge **Bắt đầu tại đây**; chip 📖 nối tuần chứng chỉ với chương sách; tiến độ lưu riêng từng track |
| 📚 Thư viện tài liệu | 442 tài liệu, gom theo **sách → Phần** (Phần lấy từ README nguồn / domain đề thi, không bịa); nhãn chương thống nhất `Ch. 5 · Pod` sinh từ `chapter` (không viết tay); khối **Đọc liền mạch trên con đường** (204 cặp liên kết chéo khác lĩnh vực); trang đọc có **hướng dẫn đọc suy từ lộ trình** (mục tiêu, bài học liên quan, bẫy, câu tự kiểm tra), thời gian đọc ước tính, **đánh dấu đã đọc**, thanh tiến độ cuộn, chỉnh cỡ chữ, mục lục nổi (desktop) / gọn (mobile), link `.md` tương đối mở trong app, mermaid, ảnh, copy code |
| 📊 Ma trận năng lực | 6 module / 34 chủ đề / 96 tiêu chí Senior Java theo 4 cấp độ — chỉ lĩnh vực Lộ trình Senior Java |
| 🎓 Chứng chỉ K8s · ⚡ Thực hành nhanh · ⏱️ Thi thử trắc nghiệm | Chỉ lĩnh vực Kubernetes: so sánh 5 chứng chỉ; 130 lệnh, 48 YAML mẫu, 16 quy trình, thẻ trước giờ thi (ghim, lọc, chế độ gọn); thi thử trắc nghiệm bấm giờ theo tỷ trọng domain. Module Labs cũ đã nhập vào ngân hàng đề của Thực hành |
| 🗂️ Ngân hàng đề (trong Thực hành, `#/practice/<kỳ thi>/bank`) | Phần luyện đề của module Thực hành cho ba kỳ thi Kubernetes: **532 bài thực hành kiểu đề thi** (CKAD 202 gồm cả 22 lab trước đây, CKA 180, CKS 150), chia theo đúng tỷ trọng domain và phủ mọi năng lực của curriculum v1.37. Mỗi câu có đề bài, khối dựng tình huống, gợi ý (tuỳ câu), lời giải bằng lệnh/YAML, cách kiểm, bẫy hay gặp, link tài liệu chính thức; người học làm (trên cluster riêng hoặc gõ nháp), mở lời giải rồi **tự chấm ba mức**, kết quả đi vào cùng thuật toán hẹn lịch với Ôn hôm nay. Cách luyện: **bộ đề hôm nay** (3/5/8 câu, cố định trong ngày, tối đa 40% câu làm lại, còn lại câu mới theo tỷ trọng, có chuỗi ngày); **sinh đề thi thử** (16 câu/120 phút, 8/60, 4/30; số câu mỗi domain theo tỷ trọng, điểm theo độ dài câu, tổng thời gian mục tiêu vừa 80–100% thời gian làm bài, mã đề để làm lại đúng đề, ưu tiên câu chưa làm hoặc câu yếu; đồng hồ đếm ngược, đánh dấu xem lại, nộp bài rồi mới thấy lời giải, chấm, kết quả theo domain, làm lại câu chưa đạt); **thử thách theo chủ đề** (11–13 chủ đề mỗi kỳ thi + Nước rút, Câu khó, Làm lại câu chưa được; ba hạng Đạt/Vững/Thuần thục); **luyện điểm yếu**; độ phủ theo domain, mức sẵn sàng, nhịp làm bài. Lời giải chưa được chạy kiểm trên cluster thật. Logic thuần ở `lib/bank.js` (có test); bất biến B1–B3. |
| 🃏 Flashcards · ✅ Trắc nghiệm | 384 thẻ spaced repetition (cùng thuật toán với Ôn hôm nay, tối đa 10 thẻ mới mỗi ngày), 430 câu có giải thích — Kubernetes, Lập trình hệ thống và năm cuốn AI Engineering, DevOps, Cloud Native Spring, Software Architecture with Spring, Learning DDD |
| 🎤 Câu hỏi phỏng vấn | **480 câu tự luận** có đáp án mẫu và rubric trên **20 lĩnh vực** (JPA, Java Concurrency in Practice, Optimizing Cloud Native Java, Java Scalability, Modern Java in Action, Effective Java, The Well-Grounded Java Developer, Java Under the Hood, DDIA, PostgreSQL 14 Internals, Kafka, Modern Concurrency, Spring Start Here, Spring Security, Lập trình hệ thống, AI Engineering, DevOps, Cloud Native Spring, Software Architecture with Spring, Learning DDD) — mỗi lĩnh vực 6 chủ đề × 4 cấp năng lực (L1 Hiểu lý thuyết → L4 Thiết kế & xử lý sự cố), đúng 6 câu mỗi cấp. Hai pha: trả lời rồi mới lật đáp án; tự tick từng ý `mustCover` rồi tự chấm ba mức; tổng kết tách theo cấp để thấy rụng ở tầng nào. Hợp đồng cứng theo cấp do `check-data.mjs` ép: L2 phải có `code`, L3 phải có `tradeoffs`, L4 phải có `incident` với `symptom`/`scale`/`constraints` |
| 🛠️ Thực hành | **Toàn cục** (`#/practice`), **nơi duy nhất cho mọi phần làm bằng tay**: trang chính liệt kê từng đường luyện (CKAD, CKA: chương trình theo buổi + đề mock + ngân hàng đề; CKS: chỉ ngân hàng đề; Spring Security: chương trình theo buổi), trang chương trình có dải dẫn sang ngân hàng đề, trang sinh đề liệt kê cả đề mock cố định. Chương trình thực hành theo buổi, mỗi buổi 60–90 phút, **chỉ có nội dung** (`env.tool: "none"`, không kèm công cụ dựng hay chấm): bạn tự làm trên cluster tự dựng (CKA, CKAD) hoặc trên project shop tự dựng theo phụ lục A của lĩnh vực Spring Security (Spring Security in Action, JDK + Maven). Trang buổi có mục tiêu, nhiệm vụ tick từng bước, gợi ý, lời giải, mẹo thi, kết quả mong muốn kèm cách tự kiểm và câu ôn; bấm giờ theo mục tiêu thời gian của đề thi; ghi chú riêng từng buổi; trang **kỹ năng** gom kỹ năng học mới và dùng lại ở buổi nào; thi thử bằng đề mock rồi tự chấm từng câu trên form để lưu điểm theo domain. Buổi khung (chưa phát hành) hiện đề cương nhưng không tính vào tiến độ. Chương trình có sẵn: CKA, CKAD (mượn 26 buổi của CKA), Spring Security in Action (`ssia`). Tổng quan lĩnh vực có thẻ tiến độ Thực hành; trang Tổng quan có tiến độ mọi chương trình |
| 🎯 Roadmap theo mục tiêu (`#/goals`) | Mười chín roadmap dạng roadmap.sh khai trong `js/data/goals/` (gom ở `js/data/goals.js`), chia năm nhóm: Chứng chỉ (CKAD, CKA, CKS), Làm chủ (Java, Spring, Hệ dữ liệu, DevOps, Kiến trúc, AI Engineering), Chuyên đề (Java Concurrency, JVM và hiệu năng, JPA, Spring Security, Spring trên cloud, PostgreSQL, Kafka, Lập trình hệ thống), Dự án (FlashSale), Dài hạn (Senior Java 24 tháng). Chủ đề lấy lại từ roadmap khác bằng `from()` dùng chung trạng thái; chủ đề có `goals` xong khi roadmap con về đích. Trục giữa là các chặng, chủ đề toả hai bên; bấm một chủ đề mở câu hỏi tự kiểm, trạng thái (chưa học / đang học / đã nắm, lưu ở `goals.status`) và liên kết tới tài liệu, bài học theo tuần, buổi thực hành. `check-data` (G1–G3) chặn mọi tham chiếu hỏng. |
| 🔁 Ôn hôm nay (`#/review`) | **Toàn cục.** Một hàng đợi ôn ngắt quãng cho cả 23 lĩnh vực, dựng từ dữ liệu sẵn có (không có tệp dữ liệu riêng): 976 câu "Tự kiểm tra" của bài học, 311 câu hỏi của nút roadmap (bỏ roadmap theo tuần), 480 câu phỏng vấn, 384 flashcards. Câu **tự vào hàng ôn** khi đánh dấu tài liệu chính của bài là đã đọc, tick bài học, chọn "Đã nắm" ở nút roadmap, luyện một câu phỏng vấn hoặc chấm một flashcard; lịch đi 2 → 7 → 21 → 63 ngày, quên thì học lại 1 → 4 ngày, hạn tính theo ngày lịch. Trang gồm số câu đến hạn, bảy ngày tới, **Chỗ yếu** (quên từ hai lần, "hay quên" từ bốn lần), **trí nhớ theo lĩnh vực**; phiên ôn xen kẽ lĩnh vực, có ô **tự gõ câu trả lời** (lưu ba lần gần nhất để so với lần trước), `Space` xem đối chiếu, `1`–`4` chấm. Đánh dấu một tài liệu là đã đọc mở bảng **gợi nhớ** tối đa ba câu của chương; nút roadmap đã nắm mà đến hạn ôn thì đổi viền trên bản đồ. Câu tự kiểm của bài học và của nút roadmap có **đáp án mẫu** kèm 2–4 "ý phải có" (`js/data/answers/`, mỗi track và mỗi roadmap một tệp, 957 câu, viết đối chiếu với chương nguồn): hiện khi xem đối chiếu trong phiên ôn, và gập sẵn ở bài học, bảng gợi nhớ, bảng chủ đề của roadmap. Logic thuần ở `lib/review.js` (có test), nối dữ liệu ở `lib/review-app.js`; bất biến R1 trong `check-data.mjs`. |
| 🔍 Tìm kiếm toàn cục | `Ctrl/⌘ K` hoặc `/`: tài liệu, bài học, lab, lệnh, YAML, quy trình, flashcard — **khớp không dấu**, chuyển lĩnh vực tự động khi mở kết quả |
| ⚙️ Cài đặt & tiến độ | Theme (sáng / tối / hệ thống), cỡ chữ đọc, **xuất / nhập toàn bộ tiến độ** (JSON), dung lượng từng khoá, đặt lại |

Toàn bộ tiến độ lưu trong `localStorage` (namespace `kubeprep.` — giữ nguyên vì lịch sử) — không đăng
nhập, không backend. Module Thực hành dùng bốn khoá: `practice.done` (buổi đã xong, kèm thời điểm),
`practice.tasks` (nhiệm vụ đã tick), `practice.notes` (ghi chú theo buổi), `practice.mock` (danh sách
kết quả thi thử); cả bốn đi theo xuất / nhập tiến độ như mọi khoá khác. Phím tắt: `?`.

## Chạy local

```bash
./webapp/scripts/dev.sh        # http://localhost:8888 (cổng tùy chọn: ./webapp/scripts/dev.sh 3000)
```

`dev.sh` gọi `scripts/build-content.sh` sao chép **nguyên cây** `sources/` vào
`webapp/content/` (gitignored) rồi chạy `python3 -m http.server`. Thêm một nguồn học mới không cần
sửa script — xem [`sources/README.md`](../sources/README.md).

## Kiểm tra dữ liệu

```bash
./webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs
```

83 bất biến: id trùng, tệp/ảnh tồn tại, `docs[].file` nằm trong `content/<source của lĩnh vực>/` (#2c), cây `sources/` khớp khai báo (#2d), hàng đợi ôn (R1), đáp án mẫu đủ và đúng dạng (R2), ngân hàng đề (B1–B3), link
`#/docs` hỏng, link chéo sách, khoá phân loại, hình dạng câu hỏi, hợp đồng câu hỏi phỏng vấn theo cấp
độ (#IQ1–#IQ8), module ↔ dữ liệu, hướng dẫn học (G1–G4), con đường (P1), chương/Phần và tiền tố cũ
(D1), liên kết chéo (R1), link lộ trình cùng đường (#3b), lịch 104 tuần (PL1–PL4: mọi tham chiếu
tuần/mục/tài liệu tồn tại và đúng khoảng; mọi mục `sj-gd*`/`fs-gd*` xuất hiện đúng một lần; 104 tuần
liên tục, quý/giai đoạn/tuần nghỉ khớp; giờ 6–10 mỗi tuần, ≤ 4 chương đọc), module Thực hành
(PR1–PR14: chương trình, đề thi tuỳ chọn và tỷ trọng domain khi có; id buổi/kỹ năng/chặng/mock không
trùng; tham chiếu và `requires` hợp lệ; kỹ năng học ở đúng một buổi, `area` thuộc `skillAreas` của chính
chương trình; phủ đủ năng lực của đề và mảnh project; buổi khung đủ trường, buổi đã phát hành đủ nội dung;
số buổi theo domain khớp tỷ trọng đề; đề mock; chương trình `env.tool: "none"` không nhắc lệnh lab (PR15);
phần dùng chung không nhắc tên chương trình; buổi mượn và trạng thái gốc: PR13, PR14) và số lượng bản ghi theo bảng kỳ vọng.

Test đơn vị cho logic thuần của module Thực hành (không cần trình duyệt):

```bash
node --test "webapp/scripts/tests/*.test.mjs"
```
CI chạy trước khi deploy.

## Deploy GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` chạy khi push `main`: build content → check-data →
copy `webapp/` (bỏ `scripts/`) + content → deploy. Bật một lần: **Settings → Pages → Source: GitHub Actions**.

Docker: `docker compose up --build` → http://localhost:9020 (`.dockerignore` loại `originals/`, `docs/`).
Đóng gói cho server không có mạng: [`docs/deploy-offline.md`](../docs/deploy-offline.md).

## Cấu trúc mã

```
webapp/
├── index.html                # shell: sidebar, topbar, theme boot (luôn đặt data-theme)
├── manifest.webmanifest      # cài lên màn hình chính
├── css/style.css             # design system: token light + một bảng dark, utility, component
├── scripts/
│   ├── dev.sh                # build content + http.server
│   ├── build-content.sh      # tar sources/ → content/; dùng bởi dev.sh, Dockerfile, CI
│   ├── check-data.mjs        # 83 bất biến dữ liệu
│   ├── bank/<kỳ thi>/        # nguồn câu hỏi của Ngân hàng đề, mỗi năng lực một tệp .md
│   ├── build-bank.mjs        # dựng scripts/bank/ → js/data/bank/<kỳ thi>.js (bank-lib.mjs: đọc và soát tệp nguồn)
│   └── tests/                # test đơn vị (node --test) cho lib/practice.js, lib/goals.js, lib/review.js, lib/bank.js
├── js/app.js                 # hash router, theme, thanh bên dạng cây, phím tắt
├── js/lib/
│   ├── store.js              # localStorage có namespace + exportAll/importAll
│   ├── field.js              # lĩnh vực đang chọn
│   ├── ui.js                 # h(), badge, toast, confirmDialog, openOverlay, statCard…
│   ├── markdown.js           # render markdown + highlight yaml/bash
│   ├── search.js             # chỉ mục tìm kiếm không dấu + command palette
│   ├── activity.js           # chuỗi ngày, mục gần đây, tài liệu đã đọc
│   ├── stats.js              # số liệu tiến độ theo lĩnh vực (dùng chung)
│   ├── tree.js               # mô hình cây Con đường › Lĩnh vực › Module: tone, trạng thái nút, breadcrumb
│   ├── guides.js             # đảo chỉ mục bài học → tài liệu; trạng thái bước hướng dẫn
│   ├── lesson.js             # tách markdown bài học thành mục có nhãn (Mục tiêu, Bẫy, Tự kiểm tra…)
│   ├── review.js             # ôn ngắt quãng: thuật toán hẹn lịch, danh mục câu ôn, ghi danh theo tiến độ,
│   │                         #   hàng đợi đến hạn, mức độ nhớ; bọc store cho review.* và flash.srs
│   ├── review-app.js         # danh mục câu ôn dựng từ dữ liệu thật + hàm đã buộc sẵn cho view
│   ├── bank.js               # ngân hàng đề: chọn câu có hạt giống, bộ đề hằng ngày, ra đề và chấm đề thi thử,
│   │                         #   thử thách, độ phủ, điểm yếu; bọc store cho bank.*
│   ├── plan.js               # lịch 104 tuần đã nở, tuần hiện tại, tiến độ tuần từ tiến độ thật,
│   │                         #   nhật ký giờ học, nghi thức, mốc (module Kế hoạch tuần)
│   ├── practice.js           # logic thuần của module Thực hành: thứ tự buổi, tiến độ, chấm dòng mock,
│   │                         #   bọc store cho practice.*
│   └── timer.js              # bấm giờ và đếm ngược cho trang Thực hành
├── js/data/
│   ├── fields.js             # 23 lĩnh vực: label, icon, module bật; GLOBAL_MODULES
│   ├── meta.js · index.js · roadmap.js · docs-index.js · book-crossref.js
│   ├── guides.js             # fieldGuides / trackGuides / groupGuides
│   ├── paths.js              # 4 con đường học (con đường capstone crossLinks), trục Senior Java, module ma trận → con đường
│   ├── related.js            # liên kết chéo khác lĩnh vực (một chiều, code phản chiếu)
│   ├── books.js · labels.js  # mã sách; docLabel/docLabelWithBook/docBook/relatedOf
│   ├── answers/              # đáp án mẫu của câu tự kiểm: lesson-<track>.js (khoá = id mục bài học),
│   │                         #   goal-<roadmap>.js (khoá = goalId/nodeId), index.js gom lại; mỗi đáp án { a, k }
│   ├── practice/             # module Thực hành: index.js ráp PROGRAMS; <chương trình>/ có program.js
│   │                         #   (meta, đề thi, project, chặng), stage-NN.js (buổi), skills.js, mocks.js
│   └── <lĩnh vực>/           # dữ liệu của lĩnh vực; nguồn ở sources/<FIELDS[id].source>/:
│       ├── docs.js           #   danh mục tài liệu: id, chapter, part, title (tên chương), file…
│       ├── roadmap-*.js      #   track lộ trình theo tuần
│       │                     #   (senior-java: mỗi mục có dòng "Đọc thêm" và mỗi tuần có `resources`
│       │                     #   trỏ sang chương sách của lĩnh vực khác; tuần không có sách trong kho thì để trống)
│       └── …                 #   kubernetes: certs, commands, snippets, playbooks, examday,
│                             #   flashcards, questions; sysprog: flashcards, questions;
│                             #   senior-java: matrix, schedule (lịch 104 tuần: PLAN + 104 tuần
│                             #     tham chiếu id mục sj-gd*/fs-gd*/ckad/cka và id tài liệu);
│                             #   interview (24 câu/lĩnh vực): jpa · jcip · ocnj ·
│                             #   java · modern-java · effective-java · wgjd · under-hood · ddia · pg-internals · kafka ·
│                             #   modern-concurrency · spring-start ·
│                             #   spring-security · sysprog · ai-engineering · devops ·
│                             #   cloud-native-spring · sa-spring · ddd (năm lĩnh vực này
│                             #   có cả flashcards, questions)
└── js/views/                 # dashboard, guide, roadmap, docs, tracker, certs, commands,
                              # flashcards, quiz, interview, exam, settings,
                              # bank (ngân hàng đề; không có route riêng, views/practice.js gọi sang),
                              # planner, practice (toàn cục — GLOBAL_MODULES + mục nav `global: true`)
```

Sửa lịch 104 tuần: chỉ sửa `js/data/senior-java/schedule.js` (mỗi tuần một khối `w(n, {...})`, tham chiếu `[weekId, from, to]`), chạy `check-data.mjs` (PL1–PL4), rồi sinh lại bảng tuần trong `sources/plans/senior-java/06-…md` từ dữ liệu.
Thêm buổi hay chương trình thực hành: xem mục [Thêm chương trình thực hành](#thêm-chương-trình-thực-hành) dưới đây.
Thêm câu hỏi / câu hỏi phỏng vấn / flashcard / lab: sửa tệp tương ứng trong `js/data/<lĩnh vực>/` theo schema ở đầu tệp,
chạy `check-data.mjs` — không cần đụng view. Thêm lĩnh vực: khai trong `fields.js` (kèm `short`/`unit`), xếp vào một con đường trong `paths.js`, tạo
`js/data/<id>/docs.js` (có `chapter`/`part`), thêm `fieldGuides[id]` và `trackGuides` cho mỗi track.

## Thêm câu vào ngân hàng đề

Ngân hàng đề thuộc module Thực hành: `views/practice.js` chuyển mọi đường dẫn `#/practice/<kỳ thi>/bank/…` cho `views/bank.js` (đoạn `bank` là route dành riêng, PR2). Kỳ thi nào có cả chương trình theo buổi (`data/practice/<id>/`) và ngân hàng đề (`data/bank/certs.js`) cùng id thì hiện chung một dòng ở trang Thực hành. `js/data/bank/legacy.js` giữ bảng id của 22 lab cũ để link `#/labs/labNN` vẫn mở đúng câu.

Câu hỏi soạn ở `scripts/bank/<kỳ thi>/<năng lực>.md`, mỗi năng lực của curriculum một tệp; `js/data/bank/<kỳ thi>.js` là tệp **dựng ra**, không sửa tay. Danh mục kỳ thi, domain, năng lực và chủ đề thử thách nằm ở `js/data/bank/certs.js` (CKA và CKAD lấy `exam` từ chương trình thực hành, CKS khai tại chỗ).

```text
@@@ cka-ar-rbac-07                 # <kỳ thi>-<năng lực>-<số thứ tự hai chữ số, liên tục từ 01>
comp: ar-rbac
level: 2                           # 1 dễ · 2 vừa · 3 khó
minutes: 6                         # thời gian mục tiêu, 3–15
title: Tên câu, không chấm cuối
context: namespace `billing-ops`   # nơi làm việc: namespace, node, tệp
docs: Using RBAC Authorization | https://kubernetes.io/docs/reference/access-authn-authz/rbac/
refs: ckabook-07                   # tuỳ chọn: id tài liệu trong app, tối đa 3
@@task       đề bài như đề thi: bối cảnh, yêu cầu đánh số, tên tài nguyên cụ thể
@@setup      tuỳ chọn: lệnh dựng tình huống trên cluster của người học
@@hints      tuỳ chọn: tối đa 4 dòng "- …", mở được trước khi xem lời giải (không hiện trong phòng thi thử)
@@solution   lời giải, phải có khối mã
@@check      lệnh kiểm kèm kết quả mong đợi
@@traps      1–4 dòng "- …": lỗi hay làm mất điểm
```

Sau khi sửa: `node webapp/scripts/build-bank.mjs` (thêm `--check` để chỉ soát), rồi `check-data.mjs`. B1 soát dạng tệp nguồn, B2 bắt dữ liệu dựng ra lệch nguồn, B3 giữ mọi link tới câu (`#/practice/<kỳ thi>/bank/t/<id>`) trỏ câu có thật, số câu theo tỷ trọng domain (lệch không quá 2 điểm phần trăm, sửa `BANK_EXPECTED` **trước** khi thêm câu), mỗi năng lực ít nhất 3 câu và mọi cỡ đề thi thử, bộ đề hằng ngày, thử thách đều rút được câu. Nội dung chỉ là chữ: không có cluster hay script chấm tự động.

## Thêm chương trình thực hành

Dữ liệu của một chương trình nằm ở `js/data/practice/<id>/`: `program.js` (meta, môi trường, project, chặng), `stage-NN.js` (buổi), `skills.js`, `mocks.js`; `js/data/practice/index.js` import và ráp chúng vào `PROGRAMS`. `lib/practice.js` và `views/practice.js` dùng chung, không được nhắc tên chương trình nào (PR12). Quy tắc nằm ở PR1–PR14 trong `scripts/check-data.mjs`; phần quy tắc của các trường mới tách ra `scripts/practice-rules.mjs` để test đơn vị được. Cả ba chương trình hiện có đều khai `env: { tool: "none" }` (chỉ có nội dung): repo không còn thư mục `labs/`; PR11 và PR14 (khớp dữ liệu với thư mục lab) tự bỏ qua chương trình `none`.

**Thêm một buổi:** khai đủ trường của buổi khung trong `stage-NN.js` — `id`, `stage`, `title`, `durationMin`, `domain` (`null` khi chương trình không có đề thi), `competencies`, `requires`, `pieces`, `goals`, `skills`, `uses` (mảng), `status` (`"skeleton"` hoặc `"published"`), `stateIn`, `stateOut` (`stateIn`, `stateOut` không bắt buộc với chương trình `none`) — rồi thêm id vào `stages[].sessions` trong `program.js`.

**Phát hành một buổi:** đổi `status` thành `"published"`, viết đủ `mindset`, `refs`, `tasks` (≥ 3), `hints` (≥ 2), `solution`, `tips` (≥ 2), `outcome` (`md` nêu kết quả và cách tự kiểm bằng lệnh và kết quả phải thấy; `projectDelta` khi có project; chương trình `none` không có `verifyOutput`), `review` (3–5 câu), và khối luyện tập: `exam` nếu chương trình có đề thi, `work` nếu không (xem dưới). Tăng số `practice-published:<id>` trong bảng kỳ vọng của `check-data.mjs` (sửa số **trước**), rồi chạy `check-data.mjs`.

**Thêm một chương trình:** `program.js` khai `field` là id một lĩnh vực có trong `fields.js` (PR1) và `skillAreas: [{ id, label, prefix }]` (PR5; mỗi kỹ năng trong `skills.js` có `area` thuộc danh sách này và id bắt đầu bằng `prefix` của nó). `exam` là tuỳ chọn: chương trình theo chứng chỉ khai `exam.domains` (tỷ trọng cộng đúng 100), `passPct`, `durationMin`; chương trình theo chủ đề bỏ hẳn `exam`, khi đó trang không hiện độ phủ đề thi, số tuần còn lại, tag domain, ngưỡng đậu, và không có trang mock. Mỗi đề trong `mocks.js` cần `exam` (PR10). Đăng ký trong `index.js`, khai số kỳ vọng (`practice-sessions:<id>`, `practice-published:<id>`) trong `check-data.mjs`.

### Trường dữ liệu cho chương trình chạy cục bộ và theo sách

Các trường dưới đây đều tuỳ chọn. Ví dụ đầy đủ: `js/data/practice/ssia/`.

| Trường | Ở đâu | Ý nghĩa | Quy tắc |
|---|---|---|---|
| `env.tool` | `program.js` | `"none"`: chương trình chỉ có nội dung, không khai `env.commands` (cả ba chương trình hiện có). `"multipass"` và `"local"` là hai driver của bộ lab cũ, luật vẫn nhận nhưng repo không còn bộ lab | PR8: một trong ba giá trị. PR15: chương trình `none` không được nhắc lệnh lab trong buổi, mock, chặng, project |
| `labels.workBlock` | `program.js` | Tiêu đề khối luyện tập của trang buổi khi chương trình không có đề thi (mặc định `🏋️ Luyện tập`; `ssia`: `🧩 Trong công việc`) | PR8: chuỗi không rỗng; `labels` chỉ nhận `workBlock`, `startStep` |
| `labels.startStep` | `program.js` | Tiêu đề bước khởi động lab trên trang chủ chương trình (mặc định `Khởi động lab`); chỉ hiện khi chương trình khai `env.commands`, nên chương trình `none` không dùng | như trên |
| `book` | `program.js` | `{ label, docPrefix }`: chương trình học theo một cuốn sách có trong Thư viện | PR8: cần cả hai; mỗi buổi đã phát hành có ít nhất một `refs` trỏ `#/docs/<docPrefix>…` |
| `rules` | `program.js` | `{ diagram, dissect }` (true/false): bật quy tắc nội dung cho mọi buổi đã phát hành | PR8: `diagram` thì `mindset` có một khối ` ```mermaid `; `dissect` thì có ít nhất một nhiệm vụ `kind: "dissect"` |
| `stages[].num` | `program.js` | Số hiển thị của chặng trên trang chủ (với `ssia`: số chương sách). Không khai thì dùng chỉ số của chặng, đếm từ 0 | — |
| `session.work` | `stage-NN.js` | Khối luyện tập của chương trình **không có đề thi**: `patterns` (dạng tình huống thường gặp), `timeTargetMin`, `drills` (`{ text, timeLimitMin, solution }`) | PR8: buổi đã phát hành cần `work.patterns` (≥ 1) và `work.timeTargetMin` > 0 |
| `session.borrow` | `stage-NN.js` | Buổi **mượn** buổi của chương trình khác: `{ program, session }` cùng `id: "<ct>-<buổi>"`, `why`, `domain`, `competencies`. Tiêu đề, thời lượng, trạng thái lấy từ nguồn; tiến độ và ghi chú ghi chung vào khoá của buổi nguồn | PR13: nguồn có thật, không phải mock hay buổi mượn khác, thứ tự mượn tăng theo nguồn, đường restore về nguồn luôn có mốc |
| `env.base` | `program.js` | `{ program, session }`: chương trình dùng chung VM với chương trình khác và bắt đầu từ trạng thái gốc sau buổi đó (chỉ dùng cho chương trình có lab; không chương trình hiện có nào khai) | PR14: buổi gốc đã phát hành và nguồn có mốc ở hoặc trước nó, `env.vms` giống nguồn, mốc riêng bắt đầu bằng `<id>-` và không trùng mốc nguồn |
| `session.bookDiff` | `stage-NN.js` | Bảng **📕 Khác với sách**: mảng `{ book, now, why }` — sách viết gì, phiên bản đang dùng làm gì (đã quan sát), vì sao | PR8: cả ba chuỗi không rỗng |
| `tasks[].kind` | `stage-NN.js` | `"dissect"`: nhiệm vụ mổ xẻ (đọc log, chạy debugger, ghi kết quả vào sổ tay rồi đối chiếu lời giải); trang buổi gắn nhãn "mổ xẻ" | PR8: chỉ nhận `"dissect"` |
| kỹ năng `kind: "code"` | `skills.js` | Kỹ năng viết code: Java, annotation, SpEL (cấu hình `application.yml`/`.properties` vẫn là `yaml`). Bản đồ kỹ năng lọc theo nhóm "💻 Code" | PR5: `kind` thuộc `command`, `yaml`, `code`, `procedure`, `concept`, `docs`, `path` |

**Chương trình không có `exam` phải dùng `session.work`.** Khối luyện tập đọc `session.exam ?? session.work`, nên một buổi cũ viết `exam: { patterns, timeTargetMin }` vẫn hiển thị, nhưng PR8 báo lỗi: với chương trình không có `exam`, buổi đã phát hành thiếu `work` bị báo `work.patterns cần ≥1` và `thiếu work.timeTargetMin` (đã thử bằng `sessionContentProblems` trong `practice-rules.mjs`).

### Chương trình theo sách, chỉ có nội dung

Các bước cho một chương trình như `ssia` (học theo thứ tự chương một cuốn sách đã có bản dịch trong `sources/`):

1. **Ứng dụng nền**: mã nguồn mà người học tự dựng nằm trong một tài liệu phụ lục của lĩnh vực (với `ssia`: `sources/java/spring-security/A-ung-dung-shop-khoi-dau.md`, `#/docs/springsec-A`), kèm quy ước commit, quay lui và sổ tay trả lời.
2. **`program.js`**: `field` là lĩnh vực của cuốn sách; bỏ `exam`; `env: { tool: "none" }`; `labels.workBlock` cho tiêu đề khối luyện tập; `book: { label, docPrefix }` với `docPrefix` là tiền tố id tài liệu của sách trong `js/data/<lĩnh vực>/docs.js` (với `ssia`: `springsec-`); `rules` nếu muốn bắt buộc sơ đồ và nhiệm vụ mổ xẻ; mỗi chặng một chương, `num` là số chương.
3. **Buổi** (`stage-NN.js`): `domain: null`, khối `work` thay cho `exam`, `refs` trỏ chương sách `#/docs/<docPrefix>NN`, `bookDiff` cho chỗ phiên bản đang dùng khác sách, nhiệm vụ mổ xẻ có `kind: "dissect"`. `outcome.md` là danh sách tự kiểm (lệnh và kết quả phải thấy); `solution` kèm bản đầy đủ của mọi tệp lời giải tạo hoặc sửa. `mocks.js` xuất mảng rỗng.
4. **Kỹ năng** (`skills.js`): `kind` theo bảng trên, để trống `ref` (chỉ lĩnh vực có module Thực hành nhanh mới có `ref`, PR5).
5. Đăng ký trong `index.js`, khai số kỳ vọng, chạy `check-data.mjs` và `node --test "webapp/scripts/tests/*.test.mjs"`.
