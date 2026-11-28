# Thực hành CKAD — Đợt 1 (nền tảng) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chương trình `ckad` xuất hiện trong module Thực hành. Nó có:
- 26 buổi mượn từ CKA (tiến độ dùng chung với CKA);
- 17 buổi riêng ở trạng thái khung;
- bộ lab biết "trạng thái gốc" (`LAB_BASE`) và chặn chụp snapshot khi thiếu đĩa.

Đợt này không chạy VM nào.

**Architecture:**
- Buổi mượn khai trong dữ liệu `ckad` là `{ borrow: { program, session } }`. `lib/practice.js` phân giải nó thành buổi `kind: "borrow"` và tính khoá tiến độ theo buổi nguồn. View hiện buổi mượn như một trang mỏng.
- Lab: `env.sh` khai `LAB_BASE="cka s42"`. Khi chưa có mốc riêng, restore/selftest không bao giờ xoá VM. Chúng kiểm mốc phía nguồn, gọi `labs/lab restore cka s42 --yes` như một tiến trình con, rồi áp chuỗi buổi riêng.

**Tech Stack:** JS thuần (ES module, không build), `node --test`, bash 3.2 (macOS), Multipass (chỉ qua stub trong đợt này).

**Spec:** `docs/superpowers/specs/2026-11-28-practice-ckad-design.md`. Đọc §5–§7 và §9 trước khi bắt tay.

## Global Constraints

- PR12: `webapp/js/lib/practice.js` và `webapp/js/views/practice.js` không được chứa chuỗi `cka`, `kubernetes`, `ssia`, `spring` (không phân biệt hoa thường). Chuỗi `ckad` cũng chứa `cka`, nên cũng không được xuất hiện. Nhãn hiển thị lấy từ `program.label`.
- Chữ hướng tới người học: tiếng Việt, gọi người học là "bạn".
- Bash phải chạy được trên bash 3.2: không mảng kết hợp, không `${x,,}`. `set -e` vẫn bật ở `labs/lab`.
- Bộ kiểm hiện có phải xanh sau mỗi task:
  - `node webapp/scripts/check-data.mjs`
  - `node --test "webapp/scripts/tests/*.test.mjs"`
  - `/bin/bash labs/tests/run.sh`
- Đợt này **không chạy `multipass` hay `./labs/lab` thật**; lab chỉ test bằng stub trong `labs/tests/`. Quy tắc §9 của spec vẫn chép nguyên vào mọi lần giao việc.
- Mỗi task một commit. Commit message tiếng Việt, kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Làm trên nhánh mới `feat/practice-ckad`, tách từ `feat/ckad-study-guide` (cần docs `ckadbook-*` cho link). Không push, không merge.

## Review Focus

1. **Gốc đã có mốc trên một VM nhưng thiếu trên VM khác** (ví dụ chỉ `cka-cp` có `st8-upgraded`). `restore ckad` phải coi như thiếu mốc và dừng, không gọi tiến trình con → test ở Task 2 (`MP_SNAPS` chỉ một VM).
2. **Dò snapshot của nguồn lỗi** (multipass trả mã lạ). Phải dừng, không xoá VM, không gọi restore nguồn → test ở Task 2 (`MP_FAIL=info MP_FAIL_RC=1`).
3. **Dữ liệu `localStorage` cũ đã có `cka:s12`** từ khi học CKA. Bên `ckad`, buổi `cka-s12` phải hiện "xong" ngay, không cần làm lại → test ở Task 3.
4. **Buổi nguồn của một buổi mượn chưa phát hành**, hoặc buổi nguồn bị đổi id. Buổi mượn phải hiện "chưa có nội dung", không văng lỗi, và check-data báo đỏ → test ở Task 3 (phân giải) và Task 4 (luật).
5. **Đĩa thiếu đúng lúc selftest tới buổi mốc.** Thông báo phải nói buổi nào đã verify xong và in lệnh `--from <buổi kế>`; không có lệnh `stop` hay `snapshot` nào được gửi → test ở Task 1.

---

### Task 1: Lab — chặn chụp snapshot khi đĩa còn dưới ngưỡng

**Files:**
- Modify: `labs/lib/snapshot.sh` (thêm `disk_free_gb`, `require_disk_for_snapshot`; gọi trong `snapshot_take` và trong vòng `cmd_selftest` trước khi chụp mốc)
- Create: `labs/tests/stubs/df`
- Modify: `labs/tests/run.sh` (thêm ca kiểm; `new_case` thêm `DF_AVAIL_KB` vào `unset`)

**Interfaces:**
- Produces:
  - `disk_free_gb` in ra số nguyên GiB còn trống của `${LAB_DISK_PATH:-$HOME}`, lấy từ `df -Pk` (cột 4 chia 1048576, làm tròn xuống).
  - `require_disk_for_snapshot <tên mốc> [<thông báo thêm>]`: `die` khi `disk_free_gb` nhỏ hơn `${LAB_SNAPSHOT_MIN_FREE_GB:-10}`. Thông báo gồm số GiB còn trống, ngưỡng và tên mốc.
  - Biến môi trường mới: `LAB_SNAPSHOT_MIN_FREE_GB` (mặc định 10) và `LAB_DISK_PATH` (mặc định `$HOME`).
- Stub `df`:
  - in header, rồi một dòng kiểu `df -Pk` với cột Available là `${DF_AVAIL_KB:-104857600}` (100 GiB);
  - bỏ qua mọi đối số.
  - Vì mặc định là 100 GiB, mọi ca test cũ giữ nguyên hành vi.

- [ ] **Step 1: Viết các ca test hỏng** trong `labs/tests/run.sh`, đặt sau khối ca restore:
  - `snapshot tst manual-1 --yes` với `DF_AVAIL_KB=5242880` (5 GiB):
    - `RC≠0`;
    - `ERR` chứa `5 GiB` và `10 GiB`;
    - `MP_LOG` không có dòng `^stop\|^snapshot\|^delete`.
  - `selftest tst --from a1 --yes` với `DF_AVAIL_KB=5242880`, VM đang chạy (`sess_case`):
    - `RC≠0`;
    - trace là `a1/apply a1/verify`;
    - `ERR` chứa `a1` và `selftest tst --from a2`;
    - `MP_LOG` không có `^snapshot\|^stop`.
  - `snapshot tst manual-1 --yes` với `DF_AVAIL_KB=11534336` (11 GiB):
    - `RC=0`;
    - `MP_LOG` có `^snapshot tst-a --name manual-1`.
  - `snapshot tst manual-1 --yes` với `LAB_SNAPSHOT_MIN_FREE_GB=20` và 11 GiB: `RC≠0`.
- [ ] **Step 2: Chạy, xác nhận các ca mới FAIL:** `/bin/bash labs/tests/run.sh 2>&1 | grep -E '^FAIL|ca đạt'`.
- [ ] **Step 3: Viết stub `labs/tests/stubs/df`** (chmod +x) và hai hàm ở `labs/lib/snapshot.sh`.
  - `snapshot_take` gọi `require_disk_for_snapshot "$name"` ngay sau `snap_name_ok`, tức trước `stop_running`.
  - `cmd_selftest` gọi `require_disk_for_snapshot "$name" "..."` trước `snapshot_take`. Thông báo thêm theo mẫu `buổi '<sid>' đã verify xong; dọn đĩa rồi chạy: $LAB_CMD snapshot $LAB_PROGRAM <tên> rồi $LAB_CMD selftest $LAB_PROGRAM --from <buổi kế>`. Buổi kế lấy bằng `order_list` (bỏ dòng "--from" nếu không còn buổi kế).
- [ ] **Step 4: Chạy lại toàn bộ `labs/tests/run.sh`.** Kỳ vọng dòng cuối dạng `N/N ca đạt`.
- [ ] **Step 5: Commit:** `feat(lab): từ chối chụp snapshot khi đĩa còn dưới 10 GiB, selftest báo lệnh chạy tiếp`.

### Task 2: Lab — chương trình có trạng thái gốc (`LAB_BASE`)

**Files:**
- Modify: `labs/lib/core.sh` (`load_program`: đọc và kiểm `LAB_BASE`; thêm `LAB_BASE` vào danh sách `unset`)
- Modify: `labs/lib/snapshot.sh` (`base_milestone`, `restore_base`; nhánh gốc trong `cmd_restore` và `cmd_selftest`)
- Modify: `labs/lab` (`cmd_destroy` từ chối chương trình có gốc; dòng `usage` cho `destroy` ghi chú điều này)
- Create: `labs/tests/fixtures/bse/env.sh`, `labs/tests/fixtures/bse/milestones`, `labs/tests/fixtures/bse/sessions/ORDER` (`b1`, `b2`), `labs/tests/fixtures/bse/sessions/b1/{apply.sh,verify.sh}`, `labs/tests/fixtures/bse/sessions/b2/{apply.sh,verify.sh}` (ghi trace `b1/apply`… theo mẫu của `tst`)
- Create: `labs/tests/fixtures/bsx/env.sh` (`LAB_BASE="nope a1"`), `labs/tests/fixtures/bsy/env.sh` (`LAB_BASE` trỏ `tst a2` nhưng `LAB_VMS="tst-a"`, khác VM nguồn)
- Modify: `labs/tests/run.sh`

**Interfaces:**
- Consumes: `require_disk_for_snapshot` (Task 1); `sessions_through`, `milestone_names`, `snapshot_everywhere`, `apply_chain`, `confirm`, `YES`, `LAB_SELF` (đã có).
- Produces:
  - `LAB_BASE="<chương trình> <buổi>"` trong `env.sh`. `load_program` tách thành `LAB_BASE_PROGRAM` và `LAB_BASE_SESSION`.
  - `load_program` từ chối (`die`) khi:
    - id sai dạng;
    - trùng chính chương trình;
    - không có `labs/<base>/env.sh`;
    - buổi không có trong `ORDER` của nguồn;
    - `LAB_VMS` khác `LAB_VMS` của nguồn (nạp nguồn trong subshell để so).
  - `base_milestone`: in tên mốc của nguồn ở hoặc trước `LAB_BASE_SESSION` có mặt trên **mọi** VM, rỗng nếu không có. Chạy trong subshell nạp chương trình nguồn. Dò lỗi thì subshell `die` → kết quả rỗng và mã ≠ 0; người gọi coi như "không có".
  - `restore_base`:
    - `base_milestone` rỗng thì `die` với thông báo "trạng thái gốc cần mốc của '<base>' ở hoặc trước '<buổi>' trên mọi VM; chưa có — lab không xoá VM thay bạn. Đưa <base> tới buổi đó rồi chụp mốc phía <base> (`$LAB_CMD snapshot <base> <tên>`)";
    - có mốc thì chạy `"$LAB_SELF" restore "$LAB_BASE_PROGRAM" "$LAB_BASE_SESSION" --yes`, và mã ≠ 0 thì `die`.
  - `fixtures/bse/env.sh`: `. "$LAB_ROOT/tst/env.sh"` rồi `LAB_BASE="tst a2"`. `fixtures/bse/milestones`: `b1 bse-b1`.

- [ ] **Step 1: Viết các ca test hỏng** (`sess_case`, `SNAPS_A1` đã có):
  - `restore bse b2 --yes`, `MP_SNAPS="$SNAPS_A1"`:
    - `RC=0`;
    - trace `a1/apply a2/apply a2/verify b1/apply b2/apply b2/verify`;
    - `MP_LOG` có `^restore tst-a.m-a1 --destructive$`, không có `^delete`.
  - `restore bse b2 --yes`, không `MP_SNAPS`:
    - `RC≠0`;
    - `ERR` chứa `lab không xoá VM`;
    - `MP_LOG` không có `^delete\|^restore\|^stop\|^launch`;
    - trace rỗng.
  - `restore bse b2 --yes`, `MP_SNAPS="tst-a.m-a1"` (chỉ một VM): giống ca trên, dừng, không đổi gì.
  - `restore bse b2 --yes`, `MP_SNAPS="$SNAPS_A1" MP_FAIL=info MP_FAIL_RC=1`: `RC≠0`, `MP_LOG` không có `^delete\|^restore\|^stop\|^launch`.
  - `restore bse b2 --yes`, `MP_SNAPS="tst-a.bse-b1 tst-b.bse-b1"`:
    - dùng mốc riêng;
    - `MP_LOG` có `^restore tst-a.bse-b1 --destructive$`;
    - trace `b1/apply b2/apply b2/verify`, không có `a1/apply`.
  - `restore bse b2`, trả lời `n`: `RC≠0`, `MP_LOG` không có `^stop\|^restore\|^delete`, `OUT` chứa `tst a2`.
  - `selftest bse --yes` (không `--from`), `MP_SNAPS="$SNAPS_A1"`:
    - `RC=0`;
    - không `^delete`, `^launch`;
    - trace `a1/apply a2/apply a2/verify b1/apply b1/verify b2/apply b2/verify`;
    - `MP_LOG` có `^snapshot tst-a --name bse-b1`.
  - `destroy bse --yes`: `RC≠0`, `ERR` chứa `tst`, `MP_LOG` không có `^delete`.
  - `up bsx`: `RC≠0`, log rỗng.
  - `up bsy`: `RC≠0`, log rỗng, `ERR` chứa `LAB_VMS`.
- [ ] **Step 2: Chạy, xác nhận các ca mới FAIL.**
- [ ] **Step 3: Cài đặt** trong `core.sh`, `snapshot.sh`, `labs/lab`:
  - `cmd_restore`: khi không tìm thấy mốc riêng **và** `LAB_BASE_PROGRAM` có giá trị, thay nhánh "xoá hẳn và dựng lại" bằng các bước:
    - in "Sẽ đưa VM về trạng thái gốc '<base> <buổi>' (dùng chung VM với <base>, trạng thái lab <base> hiện tại bị ghi đè), rồi áp lại tới '<đích>'" kèm danh sách VM;
    - hỏi `confirm` (trừ khi có `--yes`);
    - gọi `restore_base`;
    - chạy `apply_chain $(sessions_through "$target")`;
    - chạy verify của đích.
  - `cmd_selftest` không có `--from` và có gốc: không gọi `existing_vms`/`delete`/`cmd_up`; thay bằng confirm + `restore_base`, rồi chạy vòng hiện có.
  - `cmd_destroy`: có gốc thì `die "VM của '$LAB_PROGRAM' thuộc chương trình '$LAB_BASE_PROGRAM'; lab không xoá chúng từ đây"` trước mọi lời gọi `mp`.
- [ ] **Step 4: Chạy lại toàn bộ `labs/tests/run.sh`.** Kỳ vọng mọi ca đạt.
- [ ] **Step 5: Commit:** `feat(lab): chương trình có trạng thái gốc (LAB_BASE) — restore/selftest không xoá VM, destroy từ chối`.

### Task 3: Logic buổi mượn trong `lib/practice.js`

**Files:**
- Modify: `webapp/js/lib/practice.js`
- Modify: `webapp/js/data/practice/index.js` (`PROGRAMS = resolveBorrows([...])`)
- Modify: `webapp/js/lib/search.js` (bỏ qua buổi `kind === "borrow"` khi đánh chỉ mục, để không trùng kết quả với buổi nguồn)
- Modify: `webapp/scripts/tests/fixtures/program.mjs` (thêm `makeBorrowPrograms()`)
- Test: `webapp/scripts/tests/practice.test.mjs`

**Interfaces:**
- Produces (tất cả export từ `lib/practice.js`):
  - `resolveBorrows(programs: Program[]) -> Program[]`
    - Trả bản sao; với mỗi buổi có `borrow`, thay bằng:
      `{ ...entry, kind: "borrow", title, durationMin, status, requires, skills: [], uses: [], pieces: [], goals: [] }`.
    - `title`, `durationMin`, `status` lấy từ buổi nguồn. Không có nguồn thì `title = entry.id` và `status = "skeleton"`.
    - `requires` = `[id buổi đứng ngay trước trong orderedSessions của chương trình]`, hoặc `[]` nếu là buổi đầu.
    - Không động tới buổi thường.
  - `doneTarget(program, session) -> { programId: string, sessionId: string }`: buổi mượn trả `borrow.program`/`borrow.session`, buổi thường trả `program.id`/`session.id`.
  - `isDone(program, sessionId, done)`: giữ chữ ký, khoá tính qua `doneTarget`.
  - `restoreHint(program, session, source) -> { program: string, session: string } | null`
    - Trả `null` khi:
      - buổi không phải buổi mượn;
      - buổi nguồn đứng đầu nguồn;
      - buổi đứng ngay trước trong `program` là buổi mượn của đúng buổi nguồn liền trước.
    - Ngoài ra trả `{ program: source.id, session: <id buổi đứng ngay trước buổi nguồn trong orderedSessions(source)> }`.
  - `baseRestoreFor(program, session) -> { program: string, session: string } | null`
    - Trả `program.env.base` khi `session` là buổi thường, chương trình có `env.base`, và buổi đứng ngay trước nó là buổi mượn hoặc không có.
    - Ngoài ra trả `null`.
- Consumes: `orderedSessions`, `findSession`, `sessionKey`, `isPublished` (đã có).

- [ ] **Step 1: Viết fixture và test hỏng.**
  - `makeBorrowPrograms()` trả `[src, dst]`:
    - `src`: id `"src"`, `label: "Nguồn"`. Chặng `st0: [a1,a2,a3,a4,a5]`, đều `published`, riêng `a5` là `"skeleton"`.
    - `dst`: id `"dst"`, `env.base = { program: "src", session: "a4" }`.
      - Chặng `b`: `src-a1`, `src-a2`, `src-a4`, `src-a5`, khai bằng `{ id, stage, borrow, domain: null, competencies: [], why: "…" }`.
      - Chặng `d`: buổi thường `d1`, `published`.
  - Test bắt buộc:
    - `resolveBorrows`:
      - `src-a2` có `kind "borrow"`, `title` của `a2`, `requires ["src-a1"]`, `skills []`;
      - `src-a5` có `status "skeleton"`;
      - `d1` giữ nguyên;
      - mảng vào không bị sửa (so `JSON.stringify` trước và sau).
    - Dữ liệu cũ `{ "src:a2": 1 }`:
      - `isDone(dst, "src-a2", …) === true`;
      - `isDone(src, "a2", …) === true`;
      - `isDone(dst, "src-a5", { "src:a5": 1 }) === false` (nguồn chưa phát hành).
    - `doneTarget(dst, src-a2) = { programId: "src", sessionId: "a2" }`; `doneTarget(dst, d1) = { programId: "dst", sessionId: "d1" }`.
    - `restoreHint`:
      - `src-a1 → null`;
      - `src-a2 → null`;
      - `src-a4 → { program: "src", session: "a3" }`;
      - `d1 → null`.
    - `baseRestoreFor`:
      - `d1 → { program: "src", session: "a4" }`;
      - `src-a4 → null`;
      - với chương trình không có `env.base`, kết quả là `null`.
    - Mượn buổi không tồn tại (`borrow.session: "zz"`):
      - không văng lỗi;
      - `status "skeleton"`;
      - `title` là id.
- [ ] **Step 2: Chạy `node --test webapp/scripts/tests/practice.test.mjs`,** xác nhận FAIL (`resolveBorrows is not a function`).
- [ ] **Step 3: Cài đặt** các hàm trên.
  - `index.js` gói mảng `PROGRAMS` hiện có bằng `resolveBorrows(...)`.
  - `search.js` thêm `if (s.kind === "borrow") continue;` (hoặc tương đương) trong vòng buổi.
- [ ] **Step 4: Chạy unit test và `node webapp/scripts/check-data.mjs`.** Cả hai phải xanh. Chưa có dữ liệu mượn, nên check-data không đổi.
- [ ] **Step 5: Commit:** `feat(practice): buổi mượn từ chương trình khác — phân giải, tiến độ dùng chung, gợi ý restore`.

### Task 4: Luật dữ liệu cho buổi mượn và trạng thái gốc

**Files:**
- Modify: `webapp/scripts/practice-rules.mjs` (thêm `parseMilestones`, `borrowProblems`, `baseProblems`)
- Modify: `webapp/scripts/check-data.mjs`:
  - `SESSION_KINDS` thêm `"borrow"`;
  - PR7 và nội dung PR8 bỏ qua buổi mượn;
  - PR11 tính `want`/`published` không gồm buổi mượn và đọc mốc qua `parseMilestones`;
  - thêm PR13, PR14.
- Test: `webapp/scripts/tests/practice.test.mjs`

**Interfaces:**
- Consumes: `restoreHint`, `orderedSessions`, `findSession`, `isPublished` (Task 3).
- Produces:
  - `parseMilestones(text: string) -> Array<{ sid: string, name: string }>`. Bỏ dòng trống và dòng `#`.
  - `borrowProblems(p, programsById: Map<string, Program>, milestoneSidsOf: (programId) => string[]) -> string[]`. Báo lỗi khi:
    - nguồn không tồn tại, hoặc trùng chính `p`;
    - buổi nguồn không tồn tại, là `mock`, hoặc là buổi mượn;
    - `id` khác `` `${borrow.program}-${borrow.session}` ``;
    - thiếu `why` (chuỗi không rỗng), thiếu khoá `domain`, hoặc `competencies` không phải mảng;
    - các buổi mượn cùng nguồn không đi đúng thứ tự tăng của nguồn;
    - **an toàn restore**, hai trường hợp:
      - (a) với mỗi `restoreHint` khác null, nguồn không có mốc nào ở hoặc trước `hint.session`;
      - (b) với mỗi buổi nguồn không được mượn (mọi buổi trừ buổi đầu của nguồn, kể cả buổi mock), buổi đứng ngay trước nó không có mốc ở hoặc trước. Đây là đường quay về nguồn.
  - `baseProblems(p, programsById, milestonesOf: (programId) => Array<{sid,name}>, envText: string|null) -> string[]`. Báo lỗi khi:
    - `env.base` trỏ chương trình hay buổi không có, hoặc buổi chưa phát hành;
    - danh sách tên `env.vms` khác nguồn;
    - mốc của `p` không bắt đầu bằng `` `${p.id}-` `` hoặc trùng tên mốc của nguồn;
    - `envText` thiếu dòng `LAB_BASE="<program> <session>"` khớp `env.base`.
  - PR13 = `borrowProblems` cho mọi chương trình. PR14 = `baseProblems` cho chương trình có `env.base`.
    - `milestoneSidsOf`/`milestonesOf` đọc `labs/<id>/milestones` qua `parseMilestones`; không có tệp thì trả `[]`.
    - `envText` đọc `labs/<id>/env.sh`.

- [ ] **Step 1: Viết test hỏng** dùng `makeBorrowPrograms()`, với mốc nguồn `[{sid:"a1",name:"m1"},{sid:"a3",name:"m3"}]`:
  - `borrowProblems(dst, …)` trả `[]` cho fixture hợp lệ:
    - gợi ý của `src-a4` là `src a3`, và có mốc ở `a3`;
    - đường quay về `a3` cần mốc ở hoặc trước `a2`, và có mốc ở `a1`.
  - Mỗi luật có một ca âm. Khẳng định bằng `assert.ok(out.some((m) => m.includes("<từ khoá>")))`:
    - id sai dạng;
    - mượn buổi `mock`;
    - đảo thứ tự;
    - thiếu `why`.
  - Mốc nguồn chỉ còn `[{sid:"a3",name:"m3"}]`, tức kịch bản bỏ s03–s04 của CKA. Đường quay về `a3` cần mốc ở hoặc trước `a2`, mà không có → có lỗi an toàn restore nhắc `a2`.
  - Mốc nguồn rỗng → có lỗi nhắc gợi ý `a3`.
  - `baseProblems`:
    - hợp lệ khi `envText = 'LAB_BASE="src a4"'` và mốc `dst-x`;
    - lỗi khi mốc tên `m3`;
    - lỗi khi `envText` thiếu dòng;
    - lỗi khi `env.vms` lệch.
  - `parseMilestones("# c\n\ns05 st0-done\n")` → `[{ sid: "s05", name: "st0-done" }]`.
- [ ] **Step 2: Chạy unit test,** xác nhận FAIL.
- [ ] **Step 3: Cài ba hàm** và nối vào `check-data.mjs`. PR11 không còn tự tách dòng mốc; dùng `parseMilestones`.
- [ ] **Step 4: Chạy:** `node --test "webapp/scripts/tests/*.test.mjs" && node webapp/scripts/check-data.mjs`. Kỳ vọng xanh; số check tăng 2 (PR13, PR14).
- [ ] **Step 5: Commit:** `feat(check-data): PR13 buổi mượn (kể cả an toàn restore theo mốc nguồn), PR14 trạng thái gốc`.

### Task 5: Giao diện buổi mượn và trạng thái gốc

**Files:**
- Modify: `webapp/js/views/practice.js`

**Interfaces:**
- Consumes: `doneTarget`, `restoreHint`, `baseRestoreFor` (Task 3); `getProgram` (đã import); `labCmd`, `cmd`, `block`, `sessionHead`, `sessionNav`, `pushRecentSession` (đã có trong tệp).
- Produces: hành vi hiển thị bên dưới. Không có export mới.

- [ ] **Step 1: Danh sách chặng (`stagesBlock`).** Buổi mượn có thêm `h("span", { class: "badge ml-2" }, source.label)`, với `source = getProgram(s.borrow.program)`.
- [ ] **Step 2: Trang buổi mượn** (`renderSession` rẽ nhánh khi `session.kind === "borrow"`, gọi hàm mới `renderBorrowed`). Trang gồm, theo thứ tự:
  - `sessionHead`;
  - khối `` `🎯 Góc ${program.label}` `` hiển thị `md(session.why)`;
  - khối "🔁 Trước buổi này" (khi `restoreHint` khác null): câu "Bạn đã bỏ qua vài buổi của {source.label}. Lệnh này đưa lab tới cuối buổi ngay trước, đi qua mốc snapshot:" cùng `cmd(labCmd(source, "restore", { session: hint.session }))`;
  - nút chính `` `Mở buổi đầy đủ bên ${source.label} →` ``, href `#/practice/<source.id>/<borrow.session>`;
  - nút đánh dấu xong. Bật/tắt bằng `setDone(t.programId, t.sessionId, on)` với `t = doneTarget(...)`, trạng thái đọc bằng `isDone(program, session.id, …)`. Nhãn giống `finishBlock`;
  - `sessionNav`;
  - `pushRecentSession`.
  - Buổi mượn chưa phát hành đi nhánh khung có sẵn.
- [ ] **Step 3: Khối "Buổi hôm nay" (`todayBlock`).**
  - Khi `next` là buổi mượn:
    - lệnh `up`/`begin` lấy từ chương trình nguồn, với `session: next.borrow.session`;
    - ghi chú restore dùng `restoreHint` nếu có. Nếu không có, dùng `restore` của nguồn về buổi đứng ngay trước trong nguồn, như hiện nay;
    - nút bước 3 vẫn trỏ trang mượn trong chương trình hiện tại.
  - Khi `baseRestoreFor(program, next)` khác null: bước 1 in `restore` của chương trình gốc **trước** `begin`, kèm câu "Đưa lab về trạng thái gốc của chương trình (dùng chung VM, trạng thái lab hiện tại bị ghi đè):".
  - Trong `finishBlock` thường, thay `setDone(program.id, session.id, …)` bằng đường qua `doneTarget`, để mọi chỗ đều dùng một khoá.
- [ ] **Step 4: Trang buổi thường có `baseRestoreFor` khác null.** Thêm khối "🔁 Đưa lab về trạng thái gốc" ngay trước "📥 Trạng thái đầu vào", nội dung giống câu ở bước 3.
- [ ] **Step 5: Kiểm tra:**
  - `node webapp/scripts/check-data.mjs` (PR12 phải xanh: không chữ `cka`/`kubernetes`);
  - `node --test "webapp/scripts/tests/*.test.mjs"`;
  - `node -e 'import("./webapp/js/views/practice.js").catch(e=>{console.error(e);process.exit(1)})'` từ gốc repo. Ca này có thể báo lỗi `document` không có trong Node; chấp nhận nếu lỗi là thiếu DOM, không phải lỗi cú pháp hay import.
- [ ] **Step 6: Commit:** `feat(practice): trang buổi mượn, chip nguồn, lệnh restore về trạng thái gốc`.

### Task 6: Dữ liệu chương trình `ckad` và lab `labs/ckad`

**Files:**
- Create: `webapp/js/data/practice/ckad/program.js`, `skills.js`, `mocks.js` (`export const mocks = [];`, đề phát hành ở đợt 5), `stage-00.js` (26 buổi mượn), `stage-01.js` … `stage-07.js` (17 buổi khung)
- Modify: `webapp/js/data/practice/index.js` (import và `assemble(ckadMeta, [ckad00 … ckad07], ckadSkills, ckadMocks)`, đặt **trước** `cka` trong mảng, vì thứ tự học là CKAD rồi CKA)
- Create: `labs/ckad/env.sh`, `labs/ckad/sessions/ORDER`, `labs/ckad/README.md`
- Modify: `webapp/scripts/check-data.mjs` (`EXPECTED.counts`: `"practice-sessions:ckad": 43`, `"practice-published:ckad": 26`)
- Modify: `webapp/js/data/guides.js` (bước mới `k8s-13`, đặt ngay sau `k8s-6`)
- Modify: `README.md`, `labs/README.md` (thêm dòng chương trình `ckad` ở chỗ đang liệt kê chương trình)

**Interfaces:**
- Consumes: hình dạng buổi mượn và `env.base` (Task 3 và 4).
- Produces (dùng ở các đợt sau):
  - Id buổi mới `d01`…`d17`. Id chặng:

    | Id chặng | Buổi |
    |---|---|
    | `st-b1` | `cka-s01`…`cka-s05` |
    | `st-b2` | `cka-s10`…`cka-s21` |
    | `st-b3` | `cka-s22`…`cka-s39` |
    | `st-d1` | d01–d04 |
    | `st-d2` | d05–d06 |
    | `st-d3` | d07–d08 |
    | `st-d4` | d09–d12 |
    | `st-d5` | d13 |
    | `st-d6` | d14–d15 |
    | `st-d7` | d16–d17, `kind: "mock"` |
  - Id domain và năng lực đúng bảng §3 của spec: `design`, `deployment`, `observability`, `environment`, `networking`; `de-image` … `nw-ingress`.

- [ ] **Step 1: `program.js`.** Khuôn theo `cka/program.js`, với các giá trị:
  - `id: "ckad"`, `field: "kubernetes"`, `label: "CKAD"`, `icon: "🧑‍💻"`;
  - `name: "Thực hành CKAD: đưa hệ shop Spring Boot lên Kubernetes theo góc nhìn developer"`;
  - `exam`:
    - `k8sVersion: "1.37"`;
    - `curriculum: { version: "1.37", href: "https://github.com/cncf/curriculum/blob/main/CKAD_Curriculum_v1.37.pdf", checkedOn: "2026-11-28" }`;
    - `infoHref: "https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/"`;
    - `passPct: 66`, `durationMin: 120`;
    - domain và năng lực **nguyên văn** bảng §3;
  - `env`:
    - `tool: "multipass"`, `image: "24.04"`, `vms` giống hệt `cka`;
    - `base: { program: "cka", session: "s42" }`;
    - `commands` giống `cka` nhưng thay `cka` bằng `ckad` trong mọi lệnh, trừ `shell: "multipass shell cka-cp"`;
    - **bỏ** `destroy`;
  - `skillAreas`: `[{ id: "kubernetes", label: "Kubernetes", prefix: "k-" }, { id: "container", label: "Container", prefix: "ct-" }, { id: "exam", label: "Phòng thi", prefix: "ex-" }]`;
  - `project`:
    - `summary` và `architectureMd` mô tả shop trên cluster CKA đã dựng sẵn, tức trạng thái gốc sau buổi s42 của CKA;
    - `pieces`: `image` (d01), `sidecar` (d02), `canary` (d05), `hardened` (d09), `app-sa` (d10), `exposed` (d13);
  - `stages`: như bảng ở Interfaces, mỗi chặng có `title`, `goal`, `projectMilestone` tiếng Việt.
- [ ] **Step 2: `stage-00.js`.** Gồm 26 buổi mượn đúng bảng §5.1 của spec (s01–s05, s10–s18, s20–s22, s24, s27, s29, s31, s32, s35, s37–s39).
  - Mỗi buổi: `{ id: "cka-sNN", stage, borrow: { program: "cka", session: "sNN" }, domain, competencies, why }`.
  - Domain và năng lực theo bảng.
  - `why`: 1–3 câu tiếng Việt, góc thi CKAD (phần nào của buổi CKA đáng bấm giờ, phần nào lướt). Ví dụ: s35 lướt phần Group/ClusterRole cho người, tập trung ServiceAccount của app; s29/s31 bấm giờ mỗi câu ≤ 6 phút.
- [ ] **Step 3: `stage-01.js`…`stage-07.js` và `skills.js`.** Gồm 17 buổi khung theo bảng §5.2 của spec.
  - Đủ trường PR7: `title`, `stateIn`, `stateOut`, `goals` ≥ 1, `domain`, `competencies`, `requires: [buổi đứng trước]`, `uses`, `pieces`, `skills`, `status: "skeleton"`.
  - Buổi lesson: `durationMin` 60–90 và ≥ 2 kỹ năng mới.
  - Buổi d14 có `domain: null`.
  - Buổi d16/d17: `kind: "mock"`, `durationMin: 120`.
  - `d01.stateIn` nói rõ trạng thái gốc: cluster 1.37 sau buổi s42 của CKA, shop cài bằng Helm, CRD ShopFeature và cert-manager có mặt.
  - Mỗi kỹ năng mới khai trong `skills.js`, với `area` ∈ `skillAreas` và id đúng tiền tố.
  - Mỗi buổi d01–d13 có `refs` tới chương CKAD Study Guide tương ứng (`#/docs/ckadbook-NN`). Cho phép ở buổi khung; PR8 kiểm link tồn tại.
- [ ] **Step 4: `labs/ckad/env.sh`.** Nội dung:

```sh
# Chương trình ckad: dùng chung VM và image với cka; trạng thái gốc = cka sau buổi s42 (cluster 1.37).
. "$LAB_ROOT/cka/env.sh"
LAB_BASE="cka s42"
```

  Thêm vào đó:
  - `labs/ckad/sessions/ORDER` liệt kê `d01`…`d17`, mỗi dòng một id;
  - chưa có `milestones`;
  - `labs/ckad/README.md` (ngắn, tiếng Việt) nói ba điều: dùng chung VM `cka-*`; restore/selftest không xoá VM; mốc phải mang tiền tố `ckad-`.
- [ ] **Step 5: Bước hướng dẫn trong `guides.js`.** Thêm:

```js
{ id: "k8s-13", title: "Thực hành CKAD trên cluster lab", desc: "43 buổi: 26 buổi nền mượn từ chương trình CKA (tiến độ dùng chung), 13 chuyên đề CKAD, 2 buổi tốc độ và 2 đề mock trên chính 3 VM lab.", href: "#/practice/ckad", done: { kind: "manual" } }
```

  Xác nhận `lib/guides.js` nhận `kind: "manual"` (bước `k8s-6` đang dùng). Cập nhật `EXPECTED` và README.
- [ ] **Step 6: Chạy:**
  - `node webapp/scripts/check-data.mjs`: xanh mọi PR, kể cả PR6 (đủ 25 năng lực), PR9 (domain lệch ≤ 8), PR11 (ORDER của ckad = d01…d17), PR13 và PR14;
  - `node --test "webapp/scripts/tests/*.test.mjs"`;
  - `/bin/bash labs/tests/run.sh`.

  Nếu PR9 đỏ, chỉnh domain của buổi mới trong phạm vi bảng §5.2. Không đổi danh sách buổi mượn.
- [ ] **Step 7: Commit:** `feat(practice): chương trình ckad — 26 buổi mượn từ CKA, 17 buổi khung, lab dùng chung VM với trạng thái gốc cka s42`.

### Task 7: Cập nhật tài liệu và chốt đợt

**Files:**
- Modify: `docs/superpowers/specs/2026-11-28-practice-ckad-design.md` (dòng `Trạng thái:` → `đợt 1 (nền tảng) đã triển khai trên nhánh feat/practice-ckad`)

- [ ] **Step 1:** Chạy đủ ba bộ kiểm ở Global Constraints. Ghi lại số `check-data N/N`, `node --test` pass/total và `labs/tests` `N/N ca đạt` vào message commit.
- [ ] **Step 2:** Sửa dòng trạng thái của spec. Commit: `docs: chốt đợt 1 thực hành CKAD`.
- [ ] **Step 3:** Liệt kê cho anh những gì cần xem trên trình duyệt (agent không mở được):
  - `#/practice` có thẻ CKAD;
  - `#/practice/ckad`: chặng, chip "CKA", khối "Buổi hôm nay" với buổi mượn;
  - `#/practice/ckad/cka-s12`: trang mỏng, nút sang CKA, đánh dấu xong thì CKA s12 cũng xong;
  - `#/practice/ckad/cka-s10`: lệnh `restore cka s09`;
  - `#/practice/ckad/d01`: khối trạng thái gốc;
  - kiểm ở hai theme và ở 380px.
