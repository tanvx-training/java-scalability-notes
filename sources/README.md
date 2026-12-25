# `sources/` — nguồn học của DevPrep

Mọi tài liệu học (markdown + ảnh) nằm ở đây, và **chỉ** ở đây. Web app không đọc trực tiếp thư mục này:
script [`webapp/scripts/build-content.sh`](../webapp/scripts/build-content.sh) sao chép **nguyên cây**
`sources/` vào `webapp/content/` lúc chạy local, build Docker và deploy GitHub Pages. Vì thế
`webapp/content/` luôn là ảnh gương của thư mục này và không được commit.

Bản gốc không lên web (PDF sách, zip mã nguồn lab) nằm ở [`../originals/`](../originals/README.md),
cùng cây thư mục với `sources/`.

## Cấu trúc

```
sources/<nhóm>/<nguồn>/NN-slug.md
sources/<nhóm>/<nguồn>/images/…
originals/<nhóm>/<nguồn>/…           (PDF, src/*.zip — nếu có)
```

Bảy nhóm, khớp các con đường học trong [`webapp/js/data/paths.js`](../webapp/js/data/paths.js):

| Nhóm | Con đường trong app | Số nguồn |
|---|---|---|
| `kubernetes/` | Kubernetes & Cloud | 5 |
| `java/` | Java Backend (kèm nền `sysprog`); riêng `software-architecture-with-spring` thuộc Kiến trúc & Thiết kế | 14 |
| `data/` | Data & Distributed | 3 |
| `plans/` | Trục Senior Java + Dự án thực chiến | 2 |
| `fundamentals-of-devops/` | DevOps & Delivery | 1 (nhóm là một cuốn sách) |
| `learning-domain-driven-design/` | Kiến trúc & Thiết kế | 1 (nhóm là một cuốn sách) |
| `ai-engineering/` | AI Engineering | 1 (nhóm là một cuốn sách) |

## Quy ước

| Quy tắc | Ví dụ |
|---|---|
| **Cấp một = nhóm**, chỉ gồm các tên trong `SOURCE_GROUPS` của [`fields.js`](../webapp/js/data/fields.js) | `sources/java/` |
| **Cấp hai = một nguồn** (một cuốn sách, một series, một bộ kế hoạch), kebab-case | `sources/java/effective-java/` |
| Mỗi lĩnh vực khai thư mục nguồn của mình bằng `source` trong `fields.js`; thường là một nguồn | `FIELDS.ddia.source = "data/ddia"` |
| Lĩnh vực **nhiều nguồn** thì `source` là cả nhóm | `FIELDS.kubernetes.source = "kubernetes"` |
| Tên thư mục nguồn trùng `id` lĩnh vực, trừ khi `id` trùng tên nhóm | `FIELDS.java.source = "java/scalability"` |
| Tệp markdown đánh số thứ tự đọc: `NN-slug.md`; phụ lục dùng chữ (`A-…md`) | `05-pods.md`, `A-building-your-own-kubernetes-cluster.md` |
| Ảnh trong `images/` cạnh markdown, tham chiếu **tương đối theo tệp** (`images/x.png` hoặc `images/chNN/x.png`) | ảnh được resolve theo thư mục chứa tệp, cùng quy tắc ở app và ở `check-data.mjs` #2b |
| `sources/` **không** chứa `*.pdf`, `*.zip`; bản gốc đặt ở `originals/<nhóm>/<nguồn>/` | `originals/data/ddia/…`, `originals/java/under-hood/src/*.zip` |
| Mỗi nguồn dịch từ sách có `README.md` ghi tác giả, ấn bản, giấy phép/bản quyền | `sources/java/sysprog/README.md` |

`check-data.mjs` giữ các quy tắc này: #2c (mọi `docs[].file` nằm trong `content/<source>/`) và #2d
(cây `sources/` khớp `FIELDS[].source`, không thư mục lạ, không lẫn PDF/zip).

## Bản đồ hiện tại

### `kubernetes/` — Kubernetes & Cloud (một lĩnh vực `kubernetes`, sáu nguồn)

| Thư mục | Lĩnh vực (`fields.js`) | Nội dung | Bản gốc trong `originals/` |
|---|---|---|---|
| `kubernetes/certs/` | `kubernetes` | 7 tài liệu tự biên: Prerequisites, Study Guide + Cheat Sheet cho CKAD / CKA / CKS | — |
| `kubernetes/kubernetes-in-action/` | `kubernetes` | Bản dịch *Kubernetes in Action* 2e (Lukša, Manning) — 17 chương, 184 ảnh | 18 PDF |
| `kubernetes/ckad-study-guide/` | `kubernetes` | Bản dịch *CKAD Study Guide* 2e (Muschko, O'Reilly) — 23 chương + 2 phụ lục, 59 ảnh | 25 PDF |
| `kubernetes/cka-study-guide/` | `kubernetes` | Bản dịch *CKA Study Guide* 2e (Muschko, O'Reilly) — 22 chương + phụ lục, 50 ảnh | 23 PDF |
| `kubernetes/cks-study-guide/` | `kubernetes` | Bản dịch *CKS Study Guide* (Muschko, O'Reilly) — 7 chương + phụ lục đáp án, 36 ảnh | 8 PDF |
| `kubernetes/kubernetes-up-and-running/` | `kubernetes` | Bản dịch *Kubernetes: Up and Running* 3e (Burns, Beda, Hightower, Evenson — O'Reilly) — 22 chương + phụ lục, 18 ảnh | 23 PDF |

### `java/` — Java Backend (thứ tự học khuyến nghị; `sysprog` là nền tuỳ chọn)

| Thư mục | Lĩnh vực (`fields.js`) | Nội dung | Bản gốc trong `originals/` |
|---|---|---|---|
| `java/spring-start/` | `spring-start` | Bản dịch *Spring Start Here* (Spilcă, Manning 2021) — 15 chương + hướng dẫn học, 179 ảnh | 15 PDF |
| `java/modern-java/` | `modern-java` | Bản dịch *Modern Java in Action* (Urma, Fusco, Mycroft — Manning) — 21 chương, 100 ảnh | 21 PDF |
| `java/effective-java/` | `effective-java` | Bản dịch *Effective Java* 3e (Bloch, Addison-Wesley 2018) — 11 chương (2–12), 90 Item | 11 PDF |
| `java/wgjd/` | `wgjd` | Bản dịch *The Well-Grounded Java Developer* 2e (Evans, Clark, Verburg — Manning) — 16 chương (1–8, 11–18), 93 ảnh | 16 PDF |
| `java/under-hood/` | `under-hood` | Series *Java Under the Hood* (tiếng Việt, bản thẩm định 10/2026) — 26 bài + lộ trình series (Bài 01 Phần A), hình cắt từ PDF | 26 PDF, 11 zip mã lab |
| `java/jcip/` | `jcip` | Bản dịch *Java Concurrency in Practice* (Goetz, Peierls, Bloch, Bowbeer, Holmes, Lea — Addison-Wesley 2006) — 13 chương (2–8, 10, 11, 13–16) + phụ lục A, 204 ảnh | 14 PDF |
| `java/ocnj/` | `ocnj` | Bản dịch *Optimizing Cloud Native Java* 2e (Evans, Gough, Newland — O'Reilly) — 15 chương, 116 ảnh | 15 PDF |
| `java/jpa/` | `jpa` | Bản dịch *Java Persistence with Spring Data and Hibernate* (Tudose — Manning) — 20 chương, 127 ảnh | 20 PDF |
| `java/scalability/` | `java` | Series 10 bài Java & Spring Boot Scalability (tự biên) + 21 hình | — |
| `java/modern-concurrency/` | `modern-concurrency` | Bản dịch *Modern Concurrency in Java* (O'Reilly) — 8 chương, 19 ảnh | 8 PDF |
| `java/spring-security/` | `spring-security` | Bản dịch *Spring Security in Action* 2e (Spilca, Manning) — 17 chương (2–18), 142 ảnh; thêm phụ lục A tự biên `A-ung-dung-shop-khoi-dau.md` (mã nguồn ứng dụng shop của chương trình Thực hành) | 17 PDF |
| `java/cloud-native-spring/` | `cloud-native-spring` | Bản dịch *Cloud Native Spring in Action* (Vitale, Manning 2022) — 16 chương + 2 phụ lục, 154 ảnh | không kèm PDF |
| `java/software-architecture-with-spring/` | `sa-spring` | Bản dịch *Software Architecture with Spring* (Xesquevixos, Packt) — 15 chương, 200 ảnh | không kèm PDF |
| `java/sysprog/` | `sysprog` | Bản dịch *System Programming Coursebook* (UIUC CS 241, CC BY 4.0) — 18 chương | — |

### `data/` — Data & Distributed

| Thư mục | Lĩnh vực (`fields.js`) | Nội dung | Bản gốc trong `originals/` |
|---|---|---|---|
| `data/ddia/` | `ddia` | Bản dịch *Designing Data-Intensive Applications* 2e (Kleppmann, O'Reilly) — 14 chương, 105 ảnh | 14 PDF |
| `data/pg-internals/` | `pg-internals` | Bản dịch *PostgreSQL 14 Internals* (Rogov, Postgres Professional 2023) — 29 chương + 00/30, 146 ảnh | 1 PDF |
| `data/kafka/` | `kafka` | Bản dịch *Kafka: The Definitive Guide* 2e (O'Reilly) — chương 2–14, 47 ảnh | 13 PDF |

### Ba nhóm một cuốn sách

Markdown nằm ngay cấp một (`sources/<nguồn>/NN-slug.md`), không có cấp hai.

| Thư mục | Lĩnh vực (`fields.js`) | Nội dung | Bản gốc trong `originals/` |
|---|---|---|---|
| `fundamentals-of-devops/` | `devops` | Bản dịch *Fundamentals of DevOps and Software Delivery* (Brikman, O'Reilly) — 11 chương, 100 ảnh | không kèm PDF |
| `learning-domain-driven-design/` | `ddd` | Bản dịch *Learning Domain-Driven Design* (Khononov, O'Reilly 2021) — 16 chương + phụ lục, 140 ảnh | không kèm PDF |
| `ai-engineering/` | `ai-engineering` | Bản dịch *AI Engineering* (Huyen, O'Reilly) — 10 chương, 162 ảnh | không kèm PDF |

### `plans/` — kế hoạch cá nhân (trục Senior Java, pet project FlashSale)

| Thư mục | Lĩnh vực (`fields.js`) | Nội dung | Bản gốc trong `originals/` |
|---|---|---|---|
| `plans/senior-java/` | `senior-java` | Lộ trình Senior Java 24 tháng (6 tài liệu) + kế hoạch học tập cá nhân 104 tuần gắn ngày: kế hoạch tổng thể, sắp xếp thời gian, cách học và ghi chép, thực hành, sợi chỉ xuyên stack, đo lường và review, mẫu ghi chép (7 tài liệu, `06`–`12`) — 13 tài liệu | — |
| `plans/flashsale/` | `flashsale` | Pet project FlashSale 24 tuần — kế hoạch, môi trường, 6 giai đoạn, security, quy ước: 10 tài liệu | — |

Các bản dịch sách thương mại **không** phải giấy phép mở; chỉ *System Programming Coursebook* là CC BY 4.0.

## Thêm một nguồn học mới

1. Chọn nhóm rồi tạo `sources/<nhóm>/<ten-nguon>/`, đặt markdown theo `NN-slug.md`, ảnh vào `images/`.
   PDF gốc (nếu giữ) đặt ở `originals/<nhóm>/<ten-nguon>/`.
2. Khai lĩnh vực trong `webapp/js/data/fields.js` với `source: "<nhóm>/<ten-nguon>"` (nếu là lĩnh vực
   mới) và danh mục tài liệu trong `webapp/js/data/<fieldId>/docs.js` với
   `file: "content/<nhóm>/<ten-nguon>/…"`, `chapter` (số chương) và `part` (tên Phần nếu sách chia
   Phần — lấy từ README nguồn, không bịa); `title` chỉ là tên chương, nhãn "Ch. N · …" do app sinh.
   Xếp lĩnh vực vào một con đường trong `webapp/js/data/paths.js`.
3. Chạy kiểm:

   ```bash
   webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs
   ```

   `build-content.sh` **không cần sửa** — nó sao chép cả cây.
4. Nguồn thô chưa xử lý (bản dịch chưa chuẩn hoá, PDF chưa tách chương) **không** để trong `sources/`;
   để ngoài repo cho tới khi chuẩn hoá xong.

## Dời một nguồn sang chỗ khác

Mã tài liệu (`id` trong `docs.js`) và tiến độ học đã lưu không phụ thuộc đường dẫn tệp, nên dời thư mục
là an toàn: `git mv` thư mục trong `sources/` (và `originals/`), sửa `source` trong `fields.js`, sửa tiền
tố `file:` trong `docs.js` của lĩnh vực, rồi chạy lại bước kiểm ở trên.
