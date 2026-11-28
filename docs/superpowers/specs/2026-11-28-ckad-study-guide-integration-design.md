# Tích hợp *CKAD Study Guide* vào DevPrep — thiết kế

Ngày: 2026-11-28
Trạng thái: đã triển khai trên nhánh `feat/ckad-study-guide`
**Không có lĩnh vực mới** — sách vào lĩnh vực `kubernetes`, theo đúng khuôn của
[`2026-09-05-k8s-two-books-design.md`](2026-09-05-k8s-two-books-design.md) (CKA Study Guide).

## 1. Bối cảnh

Bản dịch tiếng Việt *Certified Kubernetes Application Developer (CKAD) Study Guide*, ấn bản 2
(Benjamin Muschko, O'Reilly) có sẵn ở `~/Dev/DevOps-Learning/ebook/ckad/vi/`. Sách có bản quyền
thương mại, không phải giấy phép mở.

| Chỉ số | Giá trị đo |
|---|---:|
| Tệp markdown | 25 (ch.1–23 + Phụ lục A đáp án + Phụ lục B hướng dẫn ôn thi) |
| Số ảnh | 59 (`images/<NN-slug>/`), 59 tham chiếu, 0 gãy, 0 mồ côi |
| PDF gốc | 25, ~13 MB |

Repo đã có track `ckad` (giáo trình 10 tuần, id tuần `w1`…`w8`, `w10`) nhưng chưa có sách luyện
thi CKAD nào nối vào. Sách là cặp song sinh của CKA Study Guide: chương 4–23 kết thúc bằng
"Những điểm cốt yếu cho kỳ thi" và "Bài tập mẫu", lời giải dồn vào Phụ lục A.

## 2. Quyết định

| # | Quyết định | Lý do |
|---|---|---|
| 1 | Vào lĩnh vực `kubernetes`, nhóm `CKAD Study Guide (Muschko, O'Reilly)`, đặt **trước** nhóm CKA trong `docs.js` | Thứ tự đọc CKAD → CKA của lĩnh vực; group gom theo thứ tự xuất hiện đầu tiên. |
| 2 | Thư mục `sources/kubernetes/ckad-study-guide/`, **giữ slug tiếng Anh** của bản dịch | Tiền lệ KUAR: README mục lục của bản dịch trỏ theo slug này; đổi tên chỉ thêm rủi ro gãy link. |
| 3 | Doc id `ckadbook-01`…`ckadbook-23`, `ckadbook-A`, `ckadbook-B`; `books.js` short `CKAD SG` | Tiền tố trống, không trùng `ckabook-`. |
| 4 | `part` theo 5 domain đề CKAD, ánh xạ lấy **nguyên văn** từ Phụ lục B; chương nền tảng ngoài đề cương (2, 3, 5, 9) vào "Nền tảng Kubernetes"; 01/A/B vào "Kỳ thi & đáp án" | Phụ lục B là nguồn có thẩm quyền của chính sách. |
| 5 | Track `ckadbook` — nước rút **6 tuần / 24 mục**, mỗi mục một chương; tuần 6 mục 4 = tổng duyệt Phụ lục B + A | Cùng định vị với `ckabook`: vòng ôn thứ hai SAU giáo trình CKAD. 23 chương + 1 mục tổng duyệt vừa khít 24. |
| 6 | Id tiến độ `cd-w*` | Tiền tố còn trống; thêm `"ckadbook-": "cd-w"` vào `BOOK_PREFIXES` (N1). |
| 7 | Không chép "Bài tập mẫu" sang dữ liệu app | Nguyên tắc "mục lộ trình là kế hoạch đọc"; trường `practice` của tuần giao bài. |
| 8 | Chip CKAD Study Guide chỉ nối vào track `ckad`, **nối cuối mảng** trong `book-crossref.js` | Chip cũ không đổi chỗ. Thêm hai khoá mới `w8` (Phụ lục B) và `w10` (ch.1 + Phụ lục A). |

### 2.1 Nhịp tuần

| Tuần | Chương | Từ |
|---:|---|---:|
| 1 | 1–4 Kỳ thi, tổng quan, kubectl, container image | 12.606 |
| 2 | 5–8 Pod/Namespace, Job/CronJob, Volume, multi-container | 15.449 |
| 3 | 9–12 Label/Annotation, Deployment, chiến lược triển khai, Helm | 14.039 |
| 4 | 13–16 API deprecation, probe, troubleshooting, CRD | 10.320 |
| 5 | 17–20 Authn/authz/admission, tài nguyên & quota, ConfigMap/Secret, SecurityContext (domain 25%) | 17.287 |
| 6 | 21–23 + B (+A) Service, Ingress, NetworkPolicy, tổng duyệt | 12.891 |

### 2.2 Crossref vào giáo trình CKAD

| Tuần `ckad` | Chương CKAD Book |
|---|---|
| `w1` Nền tảng | 03, 04 |
| `w2` Pod & multi-container | 05, 08, 09 |
| `w3` Workloads | 06, 10, 11 |
| `w4` Configuration | 17, 18, 19, 20 |
| `w5` Observability | 13, 14, 15 |
| `w6` Services & Networking | 21, 22, 23 |
| `w7` Storage, Helm, CRD | 07, 12, 16 |
| `w8` Luyện thi | B |
| `w10` Thi thật | 01, A |

Cái giá: `w1`, `w3`, `w6` lên 8 chip — vượt trần 6 của spec cũ (trần không nằm trong bộ kiểm;
`cka-w6` vốn đã 7). Chấp nhận vì đây là sách bám đúng curriculum của track; cắt bớt nếu thấy rối
khi xem trên trình duyệt.

## 3. Chỗ sách lệch với Kubernetes hiện hành

Bản dịch giữ nguyên; lộ trình né thay vì dạy theo, và ghi ở README nguồn:

- Ch.15 `kubectl alpha debug` → nay là `kubectl debug` (câu duy nhất trong lộ trình không lấy từ sách).
- Ch.20 Ví dụ 20-3 đặt `fsGroup` ở cấp container — chỉ có ở cấp Pod.
- Ch.22 Bảng 22-2: `Prefix` `/app` thực tế **có** khớp `/app/test`.

## 4. Thay đổi

`sources/kubernetes/ckad-study-guide/` (mới), `webapp/js/data/kubernetes/docs.js` (+25),
`books.js`, `kubernetes/roadmap-ckadbook.js` (mới), `roadmap.js`, `book-crossref.js`,
`guides.js` (bước `k8s-12`, `trackGuides.ckadbook`, `groupGuides`, `ckad.after`), `fields.js`,
`scripts/check-data.mjs` (`BOOK_PREFIXES`, D1, `docs:kubernetes` 96, `roadmap-items:kubernetes`
274), `README.md`, `sources/README.md`. Không sửa `webapp/js/views/` hay `webapp/js/lib/`.

## 5. Kiểm

- `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs` — 73/73.
- `node --test "webapp/scripts/tests/*.test.mjs"` — 26/26.
- 59 link `#/docs/…` trong track trỏ tới tài liệu có thật; mọi §"…" trích dẫn khớp heading của chương.
- Còn nợ: xem trên trình duyệt — trang Tài liệu (nhóm + Phần), `#/roadmap/ckadbook`, chip ở
  tuần `w1`–`w10` của `#/roadmap/ckad`, trang hướng dẫn lĩnh vực, hai theme, 380px.
