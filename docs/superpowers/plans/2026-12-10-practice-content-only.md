# Thực hành CKA và CKAD chỉ còn nội dung — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gỡ mọi phần gắn với lab khỏi chương trình Thực hành `cka` và `ckad`, thêm form tự chấm cho đề mock, và hoàn tất CKAD 43/43 bằng nội dung thuần (d15–d17, mock m1/m2).

**Architecture:** Thêm kiểu môi trường chung `env.tool: "none"`. Giao diện và `check-data` dựa vào kiểu này để ẩn khối lab và bỏ qua các luật lab; không chỗ nào viết cứng tên chương trình. Dữ liệu buổi được quét để bỏ lệnh lab. Thư mục `labs/` giữ nguyên.

**Tech Stack:** ES module trong `webapp/js/` (không build), `node --test`, `webapp/scripts/check-data.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-10-practice-content-only-design.md`

## Global Constraints

- Nhánh `feat/practice-content-only` tách từ `feat/practice-ckad-wave5` (đã có d14). Không push, không merge.
- **Không bật VM.** Không chạy `./labs/lab`, `multipass` hay `kubectl`. Mọi việc đều offline.
- Không sửa chương trình `ssia` (dữ liệu và hành vi). Giữ nguyên `labs/` (trừ Task 4 bỏ phần lab dở của d15).
- `lib/practice.js` và `views/practice.js` không nhắc tên chương trình (PR12).
- **Id bất biến:** id buổi, chặng, nhiệm vụ `t1…`, kỹ năng, đề `m1/m2`, câu `q1…`. Nhiệm vụ bị bỏ thì bỏ hẳn (không đánh số lại các id còn lại).
- Nội dung tiếng Việt, xưng "bạn". Template literal: backslash của shell viết đôi (`webapp/scripts/tests/practice-shell.test.mjs` canh).
- **Lệnh:**
  - **CHECK** `webapp/scripts/build-content.sh webapp/content && node webapp/scripts/check-data.mjs`
  - **UNIT** `node --test "webapp/scripts/tests/*.test.mjs"`
  - **LABTEST** `/bin/bash labs/tests/run.sh` (offline)
- Commit tiếng Việt, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Trang buổi mượn của CKAD trỏ sang buổi CKA: không còn khối restore, và nút sang buổi đầy đủ vẫn chạy.
2. `ssia` vẫn hiện đủ lệnh lab, khối trạng thái và output verify như trước.
3. Form tự chấm: điểm ngoài 0…weight bị chặn; lưu hai lần cùng ngày không nhân đôi; lịch sử cũ (dòng `devprep-mock` đã lưu) vẫn hiện.
4. Câu nhắc lệnh lab bị viết lại mà làm sai nghĩa bài tập (vd. bỏ mất bước chuẩn bị dữ liệu).

---

### Task 1: Kiểu môi trường `none`, giao diện và check-data

**Files:**
- `webapp/scripts/practice-rules.mjs` (`ENV_TOOLS` thêm `"none"`, các luật lab bỏ qua chương trình `none`)
- `webapp/scripts/check-data.mjs` (PR8 `verifyOutput`, PR11, PR13 phần restore, PR14 bỏ qua `none`; thêm PR15)
- `webapp/js/views/practice.js` (ẩn `stateIn`/`stateOut`/`verifyOutput` khi chương trình không có lệnh `verify`; form tự chấm khi không có lệnh `mockScore`)
- `webapp/js/lib/practice.js` (nếu cần, hàm tạo bản ghi mock từ điểm từng câu)
- `webapp/js/data/practice/cka/program.js`, `ckad/program.js` (`env: { tool: "none" }`)
- Tests: `webapp/scripts/tests/practice-content-only.test.mjs`

**Interfaces:**
- Produces:
  - `mockRecordFromScores(program, mock, scores: {[qId]: number}, date: string) → record`, cùng hình dạng với `parseMockResult(...).record`;
  - luật PR15.

Các bước:
- [ ] **Step 1:** Viết test UNIT:
  - `mockRecordFromScores` cộng đúng theo domain, chặn điểm ngoài 0…weight;
  - bản ghi giống hệt bản ghi `parseMockResult` tạo từ dòng tương ứng;
  - `ENV_TOOLS` nhận `none`;
  - các hàm luật lab trả rỗng cho chương trình `none`;
  - PR15 bắt `./labs/lab` trong dữ liệu.

  Chạy UNIT: FAIL.
- [ ] **Step 2:** Cài đặt; đổi `env` của `cka`, `ckad`. UNIT xanh.
- [ ] **Step 3:** CHECK: PR15 phải đỏ, liệt kê đúng các chỗ còn `./labs/lab` (Task 2–3 sẽ dọn). Các luật khác xanh. Ghi danh sách vào báo cáo.
- [ ] **Step 4:** Kiểm giao diện bằng node + DOM giả hoặc đọc code:
  - `ssia` vẫn có khối lab (Review Focus 2);
  - trang buổi mượn không còn khối restore (Review Focus 1).
- [ ] **Step 5:** Commit `feat(practice): kiểu môi trường none — ẩn khối lab, form tự chấm mock, luật PR15`. CHECK đỏ ở PR15 là chấp nhận được cho commit này; ghi trong thân commit.

### Task 2: Quét dữ liệu CKA

**Files:** `webapp/js/data/practice/cka/stage-*.js`, `cka/mocks.js`

- [ ] **Step 1:** Với mỗi buổi:
  - bỏ nhiệm vụ chỉ để chạy lệnh lab;
  - nhiệm vụ cuối "verify … phải đạt N/N" thành "Tự kiểm: …", tóm tắt `outcome.md`, giữ id;
  - câu khác nhắc `./labs/lab …` hay `multipass shell cka-cp` thì viết lại cho không còn lệnh lab, giữ nghĩa bài tập (Review Focus 4);
  - bỏ `stateIn`, `stateOut`, `outcome.verifyOutput`.

  Hai buổi mock s52/s53: nhiệm vụ hướng dẫn làm đề và tự chấm trên trang đề. `mocks.js`: mỗi `solution` giữ dòng "Chấm: …" với điểm từng tiêu chí, cộng đúng bằng `weight`.
- [ ] **Step 2:** CHECK: PR15 không còn chỗ nào của `cka`. UNIT, `practice-shell.test.mjs` xanh.
- [ ] **Step 3:** Commit `refactor(practice): cka chỉ còn nội dung — bỏ lệnh lab, trạng thái và output verify`.

### Task 3: Quét dữ liệu CKAD d01–d14

**Files:** `webapp/js/data/practice/ckad/stage-0[1-6].js` (d01–d14), `ckad/program.js` (chú thích)

- [ ] **Step 1:** Như Task 2 Step 1 cho d01–d14 của CKAD. Câu nhắc `restore cka s42` ở d01 thành điều kiện kiến thức: "cluster 1.37 có shop, cert-manager, CRD ShopFeature".
- [ ] **Step 2:** CHECK: PR15 không còn chỗ nào của `ckad` trừ d15–d17 (khung, Task 4). UNIT xanh.
- [ ] **Step 3:** Commit `refactor(practice): ckad d01–d14 chỉ còn nội dung`.

### Task 4: CKAD d15, d16, d17 và đề mock m1, m2 (nội dung thuần)

**Files:**
- `webapp/js/data/practice/ckad/stage-06.js` (d15), `stage-07.js` (d16, d17), `ckad/mocks.js` (m1, m2)
- `webapp/scripts/check-data.mjs` (`practice-published:ckad` → 43)
- Xoá: `labs/ckad/sessions/d15/`, `labs/ckad/breaks/`, cùng các ca d15 trong `labs/tests/run.sh`

**Nội dung:**
- **d15 đủ khối của một buổi** (Tư duy, refs, nhiệm vụ, gợi ý, lời giải, mẹo, kết quả mong muốn, câu ôn, exam). Sáu sự cố: image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn. Mỗi sự cố có:
  - tình huống;
  - triệu chứng thường thấy (`get pod`, `describe`, events);
  - thứ tự chẩn đoán;
  - cách sửa tận gốc;
  - bẫy (xoá quota hay probe không phải sửa).
- **m1, m2:** 16 câu mỗi đề theo bảng "Quyết định → Mock m1 (d16) và m2 (d17)" của `docs/superpowers/plans/2026-12-05-practice-ckad-wave5.md`:
  - đúng domain:weight;
  - tổng mỗi đề 100;
  - mỗi câu có `context`, `text`, `solution`;
  - lời giải có thời gian mục tiêu, lệnh, và dòng "Chấm: …" cộng đúng bằng weight.
- **d16, d17** theo khuôn buổi mock (kind `mock`):
  - ngưỡng 66% và 75%;
  - nhiệm vụ: chuẩn bị, làm đề bấm giờ, tự chấm trên trang đề, xem domain yếu.

Các bước:
- [ ] **Step 1:** Viết d15. CHECK (PR7/PR8/PR15).
- [ ] **Step 2:** Viết m1 và d16. CHECK (PR10 trọng số, PR15).
- [ ] **Step 3:** Viết m2 và d17. Tăng lên 43. Bỏ phần lab dở của d15 và các ca test của nó. CHECK, UNIT, LABTEST xanh.
- [ ] **Step 4:** Commit `feat(practice): ckad d15–d17 và hai đề mock dạng nội dung, 43/43`.

### Task 5: Tài liệu

**Files:**
- `labs/ckad/README.md`, `labs/cka/README.md` (một đoạn đầu: trang Thực hành không còn dùng lab; thư mục giữ để tham khảo)
- `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`, `2026-11-13-practice-module-cka-design.md` (dòng Trạng thái trỏ sang spec mới)

- [ ] **Step 1:** Sửa tài liệu. CHECK, UNIT, LABTEST.
- [ ] **Step 2:** Commit `docs: phần Thực hành CKA/CKAD chỉ còn nội dung`.
- [ ] **Step 3:** Liệt kê trang cần xem trên trình duyệt: một buổi CKA, một buổi CKAD, một buổi mượn, trang đề mock (tự chấm), một buổi `ssia`.
