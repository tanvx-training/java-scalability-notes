// webapp/check-data.mjs — kiểm tính toàn vẹn dữ liệu học tập.
//
//   node webapp/scripts/check-data.mjs
//
// Chạy webapp/scripts/build-content.sh webapp/content trước, nếu muốn kiểm cả bất biến
// #2 (file tài liệu tồn tại trên đĩa) và #2b (ảnh trong tài liệu tồn tại trên
// đĩa). Không có bước này thì #2/#2b được bỏ qua kèm cảnh báo, không tính là
// lỗi.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { baseProblems, borrowProblems, isLabless, labReferenceProblems, parseMilestones, programShapeProblems, sessionContentProblems, sessionLabProblems } from "./practice-rules.mjs";

// scripts/ nằm trong webapp/ — mọi đường dẫn tính từ gốc webapp.
const WEBAPP = dirname(dirname(fileURLToPath(import.meta.url)));

// Các module mà view của chúng đọc dữ liệu Kubernetes cứng (không nhận field
// làm tham số) — chỉ lĩnh vực "kubernetes" được khai những module này.
const K8S_ONLY_MODULES = ["certs", "commands", "exam"];

// ---- Bảng kỳ vọng: sửa Ở ĐÂY TRƯỚC khi viết dữ liệu mới ----
const EXPECTED = {
  counts: {
    "docs:sysprog": 18,
    "interview:sysprog": 24,
    "roadmap-items:sysprog": 50,
    "flashcards:sysprog": 90,
    "questions:sysprog": 110,
    // Nội dung Kubernetes có từ trước — chốt luôn để xoá/thiếu bản ghi không
    // âm thầm lọt qua (vd xoá bớt câu hỏi vẫn qua đủ 23 bất biến trước đây).
    // 25 gốc + 25 tài liệu CKAD Study Guide (23 chương + 2 phụ lục) + 23 chương
    // CKA Study Guide (Muschko, O'Reilly) + 23 chương
    // Kubernetes: Up and Running, ấn bản 3 (Burns, Beda, Hightower, Evenson — O'Reilly).
    // + 8 tài liệu CKS Study Guide (7 chương + phụ lục đáp án).
    // 25 gốc = 7 tài liệu luyện thi tự biên + 18 chương Kubernetes in Action ấn bản 2.
    "docs:kubernetes": 104,
    // 184 gốc + 24 nước rút CKAD Study Guide + 24 nước rút CKA Study Guide + 20 nước rút CKS Study Guide + 36 đọc Kubernetes: Up and Running
    // (trong 184 gốc, lộ trình đọc Kubernetes in Action là 36 mục = 9 tuần × 4).
    "roadmap-items:kubernetes": 294,
    "flashcards:kubernetes": 84,
    "questions:kubernetes": 110,
    // Lĩnh vực Java chỉ có tài liệu, không có lộ trình/flashcard/trắc nghiệm.
    "docs:java": 10,
    "interview:java": 24,
    // Lĩnh vực Spring Security — 17 chương (2–18) Spring Security in Action ấn bản 2;
    // chương 1 và hai phụ lục không có bản dịch. Cộng 1 phụ lục A tự biên (ứng dụng shop của chương trình thực hành).
    "docs:spring-security": 18,
    "interview:spring-security": 24,
    "roadmap-items:spring-security": 30,
    // Lĩnh vực Lộ trình Senior Java — 5 tài liệu kế hoạch 24 tháng.
    "docs:senior-java": 13,
    "roadmap-items:senior-java": 276,
    // Ma trận năng lực Senior Java — chuyển từ roadmap-seed.yaml.
    "matrix-modules:senior-java": 6,
    "matrix-topics:senior-java": 34,
    "matrix-criteria:senior-java": 96,
    // Lĩnh vực Modern Concurrency in Java — 8 chương sách O'Reilly.
    "docs:modern-concurrency": 8,
    "interview:modern-concurrency": 24,
    "roadmap-items:modern-concurrency": 32,
    // Lĩnh vực DDIA — 14 chương Designing Data-Intensive Applications ấn bản 2.
    "docs:ddia": 14,
    "interview:ddia": 24,
    "roadmap-items:ddia": 48,
    // Lĩnh vực PostgreSQL 14 Internals — 29 chương + "Về cuốn sách" (00) + "Lời kết" (30).
    "docs:pg-internals": 31,
    "roadmap-items:pg-internals": 48,
    "interview:pg-internals": 24,
    // Lĩnh vực Modern Java in Action — 21 chương sách Manning.
    "docs:modern-java": 21,
    "interview:modern-java": 24,
    "roadmap-items:modern-java": 48,
    // Lĩnh vực Effective Java — 11 chương (2–12) Effective Java ấn bản 3;
    // chương 1 (Introduction) không có bản dịch và không chứa Item nào.
    "docs:effective-java": 11,
    "roadmap-items:effective-java": 40,
    "interview:effective-java": 24,
    // Lĩnh vực Kafka — 13 chương (2–14) Kafka: The Definitive Guide ấn bản 2.
    "docs:kafka": 13,
    "interview:kafka": 24,
    "roadmap-items:kafka": 44,
    // Lĩnh vực Spring Start Here — 15 chương + 1 hướng dẫn học (Manning 2021).
    "docs:spring-start": 16,
    "interview:spring-start": 24,
    "roadmap-items:spring-start": 32,
    // Lĩnh vực The Well-Grounded Java Developer — 16 chương (1–8, 11–18);
    // chương 9 (Kotlin) và 10 (Clojure) không có trong bản dịch.
    "docs:wgjd": 16,
    "interview:wgjd": 24,
    "roadmap-items:wgjd": 48,
    // Lĩnh vực Java Under the Hood — 26 bài + lộ trình series (00, Phần A của PDF Bài 01).
    "docs:under-hood": 27,
    "roadmap-items:under-hood": 52,
    "interview:under-hood": 24,
    // Lĩnh vực Java Concurrency in Practice — 13 chương (2–8, 10, 11, 13–16)
    // + phụ lục A; chương 1, 9 (GUI) và 12 (kiểm thử) không có trong bản dịch.
    "docs:jcip": 14,
    "roadmap-items:jcip": 40,
    "interview:jcip": 24,
    // Lĩnh vực Optimizing Cloud Native Java — 15 chương (1–15), bản dịch đủ chương.
    "docs:ocnj": 15,
    "roadmap-items:ocnj": 48,
    "interview:ocnj": 24,
    // Lĩnh vực JPA — 20 chương Java Persistence with Spring Data and Hibernate.
    "docs:jpa": 20,
    "roadmap-items:jpa": 52,
    // Ngân hàng câu hỏi phỏng vấn JPA — 6 chủ đề × 4 cấp độ, viết dần qua
    // các task. Số này TĂNG DẦN cho tới 24; sửa ở đây TRƯỚC khi viết dữ liệu.
    "interview:jpa": 24,
    // Năm cuốn sách dịch trọn ; lộ trình 4 mục mỗi tuần, 6 chủ đề × (4 câu phỏng vấn + 7 thẻ + 7 câu trắc nghiệm).
    "docs:cloud-native-spring": 18, // 16 chương + phụ lục A, B
    "roadmap-items:cloud-native-spring": 56,
    "interview:cloud-native-spring": 24,
    "flashcards:cloud-native-spring": 42,
    "questions:cloud-native-spring": 42,
    "docs:devops": 11,
    "roadmap-items:devops": 48,
    "interview:devops": 24,
    "flashcards:devops": 42,
    "questions:devops": 42,
    "docs:ddd": 17, // 16 chương + phụ lục A
    "roadmap-items:ddd": 32,
    "interview:ddd": 24,
    "flashcards:ddd": 42,
    "questions:ddd": 42,
    "docs:sa-spring": 15,
    "roadmap-items:sa-spring": 40,
    "interview:sa-spring": 24,
    "flashcards:sa-spring": 42,
    "questions:sa-spring": 42,
    "docs:ai-engineering": 10,
    "roadmap-items:ai-engineering": 48,
    "interview:ai-engineering": 24,
    "flashcards:ai-engineering": 42,
    "questions:ai-engineering": 42,
    // Lĩnh vực FlashSale — pet project 24 tuần: kế hoạch, môi trường, 6 giai
    // đoạn, security, quy ước (không phải sách: chapter/part null).
    "docs:flashsale": 10,
    // 6 track fs-gd0..5 = 96 buổi + 69 tiêu chí nghiệm thu (18 + 27 + 27 + 33 + 29 + 31).
    "roadmap-items:flashsale": 165,
    // Module Thực hành — chương trình CKA: 53 buổi (11 chặng). Số buổi đã phát
    // hành TĂNG DẦN theo từng đợt nội dung; sửa ở đây TRƯỚC khi phát hành buổi.
    "practice-sessions:ckad": 43,
    "practice-sessions:cka": 53,
    "practice-published:ckad": 43,
    "practice-published:cka": 53,
    // Chương trình ssia: 17 chặng (chương 2–18 của sách), 53 buổi. Số buổi đã phát hành TĂNG DẦN
    // theo từng đợt nội dung (đợt 1 = st02–st04, s01–s08); sửa ở đây TRƯỚC khi phát hành buổi.
    "practice-sessions:ssia": 53,
    "practice-published:ssia": 8,
  },
};

// ---- Khung chạy ----
const failures = [];
let checked = 0;
let skipped = 0;
const SKIP = Symbol("skip");

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function check(name, fn) {
  checked++;
  try {
    const result = await fn();
    if (result === SKIP) {
      skipped++;
      console.log(`  – ${name} (bỏ qua)`);
    } else {
      console.log(`  ✓ ${name}`);
    }
  } catch (err) {
    failures.push(`${name}: ${err.message}`);
    console.log(`  ✗ ${name}\n      ${err.message}`);
  }
}

function dupes(ids) {
  const seen = new Set(), dup = new Set();
  for (const id of ids) (seen.has(id) ? dup : seen).add(id);
  return [...dup];
}

// ---- Nạp dữ liệu ----
const { DOMAINS, TOPICS, INTERVIEW_TOPICS } = await import("../js/data/meta.js");
const { docs } = await import("../js/data/docs-index.js");
const { tracks } = await import("../js/data/roadmap.js");
const { allFlashcards: flashcards, allQuestions: questions, allMatrices: matrices,
        allInterviews: interviews } =
  await import("../js/data/index.js");
const { bookCrossref } = await import("../js/data/book-crossref.js");
const { weeksPart1 } = await import("../js/data/kubernetes/roadmap-ckad-part1.js");
const { weeksPart2 } = await import("../js/data/kubernetes/roadmap-ckad-part2.js");
const { weeksPart3 } = await import("../js/data/kubernetes/roadmap-ckad-part3.js");
const { ckaWeeksPart1 } = await import("../js/data/kubernetes/roadmap-cka-part1.js");
const { ckaWeeksPart2 } = await import("../js/data/kubernetes/roadmap-cka-part2.js");
const { ckaWeeksPart3 } = await import("../js/data/kubernetes/roadmap-cka-part3.js");
const { cksWeeksPart1 } = await import("../js/data/kubernetes/roadmap-cks-part1.js");
const { cksWeeksPart2 } = await import("../js/data/kubernetes/roadmap-cks-part2.js");

// Tuần "thô" — trước khi roadmap.js merge crossref vào resources.
const rawWeeks = new Map(
  [...weeksPart1, ...weeksPart2, ...weeksPart3,
   ...ckaWeeksPart1, ...ckaWeeksPart2, ...ckaWeeksPart3,
   ...cksWeeksPart1, ...cksWeeksPart2].map((w) => [w.id, w]));

const allItems = tracks.flatMap((t) => t.weeks.flatMap((w) => w.items));
const matrixModules = matrices.flatMap((m) => m.modules);
const matrixTopics = matrixModules.flatMap((m) => m.topics);
const matrixCriteria = matrixTopics.flatMap((t) => t.checklist);
const fieldOf = (rec) => rec.field ?? "kubernetes";

console.log("Kiểm tra dữ liệu DevPrep\n");

// #1 — Id duy nhất
await check("Id tài liệu duy nhất", () => {
  const d = dupes(docs.map((x) => x.id));
  expect(!d.length, `id trùng: ${d.join(", ")}`);
});
await check("Id mục lộ trình duy nhất (mọi track)", () => {
  const d = dupes(allItems.map((x) => x.id));
  expect(!d.length, `id trùng giữa các track: ${d.join(", ")} — kiểm tiền tố`);
});
await check("Id tuần lộ trình duy nhất (mọi track)", () => {
  const d = dupes(tracks.flatMap((t) => t.weeks.map((w) => w.id)));
  expect(!d.length, `id tuần trùng: ${d.join(", ")}`);
});

// Song sinh của "Id con của ma trận khớp tiền tố id cha" phía lộ trình. Id
// mục chỉ được bảo vệ bởi tính duy nhất toàn cục ở trên — một mục
// sj-gd2-w5-3 bị chép nhầm vào tuần sj-gd2-w6 vẫn qua lọt vì id đó vẫn duy
// nhất, chỉ sai tiền tố tuần cha.
await check("Id mục lộ trình khớp tiền tố id tuần cha", () => {
  const bad = [];
  for (const t of tracks) {
    for (const w of t.weeks) {
      for (const it of w.items) {
        if (!it.id.startsWith(`${w.id}-`)) bad.push(`${it.id} không thuộc ${w.id}`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});
await check("Id track duy nhất", () => {
  const d = dupes(tracks.map((t) => t.id));
  expect(!d.length, `id track trùng: ${d.join(", ")}`);
});
await check("Id flashcard duy nhất", () => {
  const d = dupes(flashcards.map((x) => x.id));
  expect(!d.length, `id trùng: ${d.join(", ")}`);
});
await check("Id câu hỏi duy nhất", () => {
  const d = dupes(questions.map((x) => x.id));
  expect(!d.length, `id trùng: ${d.join(", ")}`);
});

// #2 — File tài liệu tồn tại
const contentBuilt = existsSync(join(WEBAPP, "content"));
await check("Mọi docs[].file tồn tại trên đĩa", () => {
  if (!contentBuilt) {
    console.log("      (bỏ qua — chưa chạy build-content.sh)");
    return SKIP;
  }
  const missing = docs.filter((d) => !existsSync(join(WEBAPP, d.file)));
  expect(!missing.length, `thiếu file: ${missing.map((d) => d.file).join(", ")}`);
});

// fields.js được nạp lại (cùng module) ở phần kiểm lĩnh vực bên dưới; ở đây chỉ cần `source`.
const { FIELDS: FIELD_DEFS, SOURCE_GROUPS } = await import("../js/data/fields.js");

// #2c — docs[].file phải nằm trong content/<FIELDS[field].source>/ — webapp/content/
// là ảnh gương của sources/, và `source` trong fields.js khai thư mục nguồn của
// từng lĩnh vực ("<nhóm>/<nguồn>"). Bất biến này chặn hai lỗi: tài liệu khai nhầm
// `field`, hoặc nguồn đặt vào thư mục sai.
await check("Mọi docs[].file nằm trong content/<source của lĩnh vực>/", () => {
  const bad = docs.filter((d) => !d.file.startsWith(`content/${FIELD_DEFS[fieldOf(d)]?.source}/`));
  expect(!bad.length, `lệch thư mục: ${bad.map((d) => `${d.id} → ${d.file}`).join(", ")}`);
});

// #2d — Cây sources/ đúng quy ước: cấp một chỉ gồm các nhóm trong SOURCE_GROUPS,
// mỗi thư mục cấp hai (trừ nhóm kubernetes, nơi một lĩnh vực chiếm cả nhóm) là
// `source` của đúng một lĩnh vực, và không lĩnh vực nào dùng chung thư mục.
// Bản gốc (PDF, zip) phải nằm ở originals/, không lẫn trong sources/.
await check("Cây sources/ khớp FIELDS[].source, không lẫn bản gốc", () => {
  const bad = [];
  const sources = Object.entries(FIELD_DEFS).map(([id, f]) => [id, f.source]);
  for (const [id, src] of sources) {
    if (typeof src !== "string" || !src) { bad.push(`FIELD_DEFS.${id} thiếu source`); continue; }
    if (!SOURCE_GROUPS.includes(src.split("/")[0])) bad.push(`FIELD_DEFS.${id}.source="${src}" không thuộc nhóm nào`);
  }
  const d = dupes(sources.map(([, src]) => src));
  if (d.length) bad.push(`source trùng: ${d.join(", ")}`);
  const SRC = join(WEBAPP, "..", "sources");
  if (existsSync(SRC)) {
    const dirs = (p) => readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    const claimed = new Set(sources.map(([, src]) => src));
    for (const g of dirs(SRC)) {
      if (!SOURCE_GROUPS.includes(g)) { bad.push(`sources/${g}/ không phải nhóm đã khai`); continue; }
      if (claimed.has(g)) continue; // một lĩnh vực chiếm cả nhóm
      for (const s of dirs(join(SRC, g))) if (!claimed.has(`${g}/${s}`)) bad.push(`sources/${g}/${s}/ không thuộc lĩnh vực nào`);
    }
    for (const [id, src] of sources) if (src && !existsSync(join(SRC, src))) bad.push(`FIELD_DEFS.${id}.source="${src}" không có trên đĩa`);
    const strays = [];
    const walk = (p) => {
      for (const e of readdirSync(p, { withFileTypes: true })) {
        if (e.isDirectory()) walk(join(p, e.name));
        else if (/\.(pdf|zip)$/i.test(e.name)) strays.push(join(p, e.name).slice(SRC.length + 1));
      }
    };
    walk(SRC);
    if (strays.length) bad.push(`bản gốc lẫn trong sources/ (dời sang originals/): ${strays.slice(0, 5).join(", ")}${strays.length > 5 ? "…" : ""}`);
  }
  expect(!bad.length, bad.join("; "));
});

// #2b — Mọi ảnh markdown ![...](...)  trong docs[].file (đã build) phải tồn
// tại trên đĩa.
//
// Không có bất biến này, đổi đích copy ảnh trong build-content.sh sang một
// thư mục sai vẫn build thoát 0 và #2 cùng 27 bất biến còn lại vẫn xanh —
// build-content.sh chỉ copy file, không đối chiếu với markdown trỏ tới đâu,
// nên 184 ảnh vỡ lọt thẳng qua cổng chặn deploy. Cùng lớp lỗi với N1/N2/N3 ở
// trên: một bước sinh ra ("copy ảnh") không có gì đối chiếu ngược lại dữ
// liệu mà nó phục vụ.
//
// Quy tắc phân giải đường dẫn PHẢI khớp CHÍNH XÁC fixRelativePaths() trong
// webapp/js/views/docs.js: đường dẫn tương đối resolve theo thư mục chứa
// chính tệp markdown (không phải theo webapp/ hay theo content/); bỏ qua
// đường dẫn tuyệt đối ("/...") và http(s):/data: — same regex, cố tình chép
// lại để hai nơi không lệch nhau.
const IMG_MD_RE = /!\[[^\]]*\]\(([^)]+)\)/g;
await check("Mọi ảnh markdown trong docs[].file tồn tại trên đĩa", () => {
  if (!contentBuilt) {
    console.log("      (bỏ qua — chưa chạy build-content.sh)");
    return SKIP;
  }
  const bad = [];
  for (const d of docs) {
    const full = join(WEBAPP, d.file);
    if (!existsSync(full)) continue; // #2 đã báo thiếu chính file markdown
    const text = readFileSync(full, "utf8");
    const fileDir = dirname(d.file); // vd "content/k8sbook" — theo docs-index, khớp cách fixRelativePaths() cắt docFile
    for (const m of text.matchAll(IMG_MD_RE)) {
      const src = m[1].trim();
      if (/^(https?:|data:|\/)/i.test(src)) continue; // giống hệt điều kiện bỏ qua trong fixRelativePaths()
      const resolved = join(fileDir, src);
      if (!existsSync(join(WEBAPP, resolved))) {
        bad.push(`${d.id}: ảnh "${src}" không tồn tại (kỳ vọng ${resolved})`);
      }
    }
  }
  expect(!bad.length, `thiếu ${bad.length} ảnh:\n      ${bad.join("\n      ")}`);
});

// #3 — Link nội bộ trỏ tới doc có thật
await check("Mọi link #/docs/<id> trỏ tới tài liệu có thật", () => {
  const ids = new Set(docs.map((d) => d.id));
  const bad = [];
  const scan = (text, where) => {
    for (const m of String(text ?? "").matchAll(/#\/docs\/([A-Za-z0-9_-]+)/g)) {
      if (!ids.has(m[1])) bad.push(`${where} → #/docs/${m[1]}`);
    }
  };
  for (const t of tracks) {
    for (const w of t.weeks) {
      for (const r of w.resources ?? []) scan(r.href, `${w.id} resources`);
      for (const it of w.items) scan(it.lesson, it.id);
    }
  }
  for (const c of flashcards) scan(c.back, `${c.id} back`);
  for (const q of questions) scan(q.explanation, `${q.id} explanation`);
  for (const q of interviews) scan(q.model, `${q.id} model`);
  expect(!bad.length, `link hỏng:\n      ${bad.join("\n      ")}`);
});

// #3b — Link #/docs/<id> trong lộ trình phải "cùng đường" với track chứa nó:
// cùng lĩnh vực, HOẶC cùng con đường học (paths.js), HOẶC track thuộc con
// đường có crossLinks (capstone), HOẶC track thuộc trục
// Senior Java (đi qua mọi con đường). Bất biến #3 chỉ kiểm id có tồn tại; link
// lạc đường (vd Kafka → CKS) sẽ âm thầm đổi lĩnh vực của người dùng giữa bài
// (navigate() trong app.js suy lĩnh vực từ chính tài liệu).
const { PATHS, PATH_ORDER, SPINE, MATRIX_PATHS, pathOfField } = await import("../js/data/paths.js");
// Con đường capstone (paths.js: crossLinks: true) được link tài liệu mọi lĩnh
// vực — dự án tổng hợp cần trỏ về đúng chương Kafka/PG/K8s… nó dùng.
const crossLinkField = (fieldId) => {
  const p = pathOfField(fieldId);
  return p != null && PATHS[p]?.crossLinks === true;
};
const sameWay = (docFieldId, trackFieldId) =>
  docFieldId === trackFieldId ||
  trackFieldId === SPINE.field ||
  crossLinkField(trackFieldId) ||
  (pathOfField(docFieldId) != null && pathOfField(docFieldId) === pathOfField(trackFieldId));
await check("Link #/docs/<id> trong lộ trình cùng lĩnh vực / cùng con đường với track", () => {
  const docField = new Map(docs.map((d) => [d.id, fieldOf(d)]));
  const bad = [];
  const scan = (text, where, trackField) => {
    for (const m of String(text ?? "").matchAll(/#\/docs\/([A-Za-z0-9_-]+)/g)) {
      const df = docField.get(m[1]);
      // id không tồn tại đã bị bất biến #3 báo — ở đây chỉ xét id có thật.
      if (df && !sameWay(df, trackField)) {
        bad.push(`${where} → #/docs/${m[1]} (doc field="${df}", track field="${trackField}")`);
      }
    }
  };
  for (const t of tracks) {
    const tf = fieldOf(t);
    for (const w of t.weeks) {
      for (const r of w.resources ?? []) scan(r.href, `${w.id} resources`, tf);
      for (const it of w.items) scan(it.lesson, it.id, tf);
    }
  }
  expect(!bad.length, `link khác lĩnh vực:\n      ${bad.join("\n      ")}`);
});

// #3c — Link #/roadmap/<trackId> phải trỏ tới track có thật.
//
// Đợt k8sbook lần này sinh ra 7 chip "Ôn lại: CKAD tuần …" (href
// "#/roadmap/ckad") trong k8sbook-roadmap-part{1,2}.js — lớp link đầu tiên
// thuộc dạng #/roadmap/<trackId> trong toàn bộ dữ liệu repo. #3/#3b chỉ quét
// #/docs/<id>; một trackId gõ sai (vd "#/roadmap/ckadd") không văng lỗi, chỉ
// khiến router rơi im lặng về trang chọn lộ trình.
//
// Viết thành bất biến RIÊNG thay vì nhét vào #3: không gian id ở đây là
// track id (tracks.map(t => t.id)), khác hẳn doc id mà #3 đối chiếu — gộp
// chung sẽ làm thông báo lỗi mơ hồ ("id không tồn tại" mà không rõ đang
// thiếu doc hay thiếu track) và dễ đối chiếu nhầm không gian id.
await check("Mọi link #/roadmap/<trackId> trỏ tới track có thật", () => {
  const trackIds = new Set(tracks.map((t) => t.id));
  const bad = [];
  const scan = (text, where) => {
    for (const m of String(text ?? "").matchAll(/#\/roadmap\/([A-Za-z0-9_-]+)/g)) {
      if (!trackIds.has(m[1])) bad.push(`${where} → #/roadmap/${m[1]}`);
    }
  };
  for (const t of tracks) {
    for (const w of t.weeks) {
      for (const r of w.resources ?? []) scan(r.href, `${w.id} resources`);
      for (const it of w.items) scan(it.lesson, it.id);
    }
  }
  for (const c of flashcards) scan(c.back, `${c.id} back`);
  for (const q of questions) scan(q.explanation, `${q.id} explanation`);
  for (const q of interviews) scan(q.model, `${q.id} model`);
  expect(!bad.length, `link hỏng:\n      ${bad.join("\n      ")}`);
});

// #3d — Mỗi track sj-gd* / fs-gd* phải kết thúc bằng đúng một khối "Nghiệm thu".
//
// Khối nghiệm thu là khối tuần duy nhất khai `badge`, và nó chứa các tiêu chí
// cổng của giai đoạn. Đặt nhầm vị trí (không ở cuối) hay khai hai khối cùng
// badge đều làm hỏng ý nghĩa "cổng cuối giai đoạn" mà không lỗi hiển thị nào
// lộ ra — nên phải có bất biến riêng.
await check("Mỗi track sj-gd* / fs-gd* kết thúc bằng đúng một khối nghiệm thu", () => {
  const bad = [];
  for (const t of tracks.filter((x) => /^(sj|fs)-gd/.test(x.id))) {
    const marked = t.weeks.filter((w) => w.badge === "✓");
    if (marked.length !== 1) {
      bad.push(`${t.id}: có ${marked.length} khối badge "✓", cần đúng 1`);
      continue;
    }
    if (t.weeks[t.weeks.length - 1] !== marked[0]) {
      bad.push(`${t.id}: khối nghiệm thu "${marked[0].id}" không nằm cuối track`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// #3e — Không khối tuần nào được rỗng mục.
//
// renderTrack() tính `d / week.items.length`; với mảng rỗng thì tỷ lệ ra NaN
// (thanh tiến độ không vẽ) và `d === week.items.length` thành 0 === 0 nên ô
// tuần bị tô "done" ngay từ đầu. Nguồn markdown của lộ trình Senior Java có
// hai khối "Tuần 25–26" chỉ có văn xuôi, không bước đánh số — đây chính là
// ca thật khiến bất biến này cần thiết.
await check("Mọi khối tuần có ít nhất 1 mục", () => {
  const bad = tracks.flatMap((t) =>
    t.weeks.filter((w) => !w.items?.length).map((w) => `${t.id}/${w.id}`));
  expect(!bad.length, `khối tuần rỗng: ${bad.join(", ")}`);
});

// #8 — Bất biến của ma trận năng lực.
//
// Dạng dữ liệu này (module → chủ đề → tiêu chí) không đi qua bất kỳ bất biến
// nào ở trên: chúng soát docs/tracks/flashcards/questions. Không có nhóm #8,
// một tiêu chí thiếu `level` hay một module sai `weight` sẽ render lặng lẽ sai.
await check("Id ma trận duy nhất và không đụng id lộ trình/tài liệu", () => {
  const ids = [
    ...matrixModules.map((m) => m.id),
    ...matrixTopics.map((t) => t.id),
    ...matrixCriteria.map((c) => c.id),
  ];
  const d = dupes(ids);
  expect(!d.length, `id trùng trong ma trận: ${d.join(", ")}`);
  const taken = new Set([...docs.map((x) => x.id), ...allItems.map((x) => x.id)]);
  const clash = ids.filter((id) => taken.has(id));
  expect(!clash.length, `id ma trận đụng id tài liệu/lộ trình: ${clash.join(", ")}`);
});

await check("Id con của ma trận khớp tiền tố id cha", () => {
  const bad = [];
  for (const m of matrixModules) {
    for (const t of m.topics) {
      if (!t.id.startsWith(`${m.id}-`)) bad.push(`${t.id} không thuộc ${m.id}`);
      for (const c of t.checklist) {
        if (!c.id.startsWith(`${t.id}-`)) bad.push(`${c.id} không thuộc ${t.id}`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

// Song sinh của #3e phía ma trận. renderMatrix() (views/tracker.js) tính
// `d / modCriteria.length` cho thanh tiến độ module; với module không có
// tiêu chí (topics rỗng, hoặc mọi topic có checklist rỗng) tỷ lệ ra NaN
// (thanh không vẽ) và `d === modCriteria.length` thành 0 === 0 nên module
// bị tô "done" ngay từ đầu, dù chưa tick gì. Bốn bất biến #8 phía trên chỉ
// soát nội dung của topic/tiêu chí đã tồn tại (id, level, importance,
// weight, url) và một đếm TỔNG (6/34/96) — đếm tổng không bắt được một
// module rỗng nếu module khác bù đắp đủ số lượng. Chưa gặp ca thật (cả 6
// module hiện có 12–21 tiêu chí), nhưng #3e ra đời chính từ một ca thật
// tương tự bên lộ trình nên thêm bất biến này trước khi ma trận có module
// rỗng, không phải sau.
await check("Mọi module ma trận có ít nhất 1 chủ đề, mọi chủ đề có ít nhất 1 tiêu chí", () => {
  const bad = [];
  for (const m of matrixModules) {
    if (!m.topics?.length) bad.push(`module ${m.id} không có chủ đề`);
    for (const t of m.topics ?? []) {
      if (!t.checklist?.length) bad.push(`chủ đề ${t.id} không có tiêu chí`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("Tiêu chí có level 1–4 và nội dung không rỗng", () => {
  const bad = matrixCriteria
    .filter((c) => ![1, 2, 3, 4].includes(c.level) || !String(c.criteria ?? "").trim())
    .map((c) => c.id);
  expect(!bad.length, `tiêu chí sai level hoặc rỗng: ${bad.join(", ")}`);
});

await check("Mức quan trọng của chủ đề hợp lệ", () => {
  const ok = ["HIGH", "MEDIUM", "LOW"];
  const bad = matrixTopics.filter((t) => !ok.includes(t.importance)).map((t) => t.id);
  expect(!bad.length, `importance sai: ${bad.join(", ")}`);
});

await check("Tổng trọng số các module của mỗi ma trận bằng 100", () => {
  const bad = matrices
    .map((m) => [m.id, m.modules.reduce((s, x) => s + x.weight, 0)])
    .filter(([, sum]) => sum !== 100)
    .map(([id, sum]) => `${id}: tổng weight = ${sum}`);
  expect(!bad.length, bad.join("; "));
});

await check("Tài nguyên của ma trận là URL http(s)", () => {
  const bad = [];
  for (const t of matrixTopics) {
    for (const r of t.resources ?? []) {
      if (!/^https?:\/\//.test(r.url ?? "")) bad.push(`${t.id} → ${r.url}`);
    }
  }
  expect(!bad.length, `url không hợp lệ: ${bad.join(", ")}`);
});

// N1 — bảng liên kết chéo phải trỏ tới thứ có thật.
// Gõ nhầm id tuần là lỗi IM LẶNG: merge vào một tuần không tồn tại không ném
// lỗi, chip chỉ đơn giản không bao giờ hiện ra.
//
// Mỗi cuốn sách: tiền tố doc id → tiền tố id tuần của track đọc chính cuốn đó.
// Thêm cuốn thứ tư chỉ phải thêm một dòng ở đây.
const BOOK_PREFIXES = { "k8sbook-": "kb-w", "ckadbook-": "cd-w", "ckabook-": "cb-w", "cksbook-": "cs-w", "kuar-": "ku-w" };

await check("bookCrossref trỏ tới tuần và tài liệu có thật", () => {
  const docIds = new Set(docs.map((d) => d.id));
  const bad = [];
  for (const [weekId, refs] of Object.entries(bookCrossref)) {
    if (!rawWeeks.has(weekId)) bad.push(`tuần "${weekId}" không tồn tại`);
    for (const wp of Object.values(BOOK_PREFIXES)) {
      if (weekId.startsWith(wp)) bad.push(`"${weekId}" là tuần của chính track sách`);
    }
    const dup = dupes(refs);
    if (dup.length) bad.push(`tuần "${weekId}" trùng: ${dup.join(", ")}`);
    for (const id of refs) {
      if (!Object.keys(BOOK_PREFIXES).some((p) => id.startsWith(p))) {
        bad.push(`"${weekId}" → "${id}" không phải chương sách`);
      } else if (!docIds.has(id)) {
        bad.push(`"${weekId}" → "${id}" không tồn tại`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

// N2 — merge phải NỐI vào resources, không ghi đè.
//
// Khẳng định định danh đối tượng (raw !== now) đứng trước hai vòng kiểm nội
// dung vì lý do sau: import() trong cùng một tiến trình Node trả về CÙNG MỘT
// module instance cho cùng một đường dẫn, nên `rawWeeks` (nạp trực tiếp từ
// *-roadmap-part*.js) và `tracks` (nạp qua roadmap.js) có thể trỏ tới đúng
// một object tuần. Nếu withBookRefs mutate tại chỗ (`w.resources.push(...);
// return w;`) thay vì trả tuần mới, "tuần thô" bị sửa lây theo — hai vòng
// kiểm nội dung bên dưới khi đó so sánh một object với chính nó và luôn
// xanh, im lặng vô hiệu hoá N2. Đây là bản sao chính xác lớp lỗi mà N1 (tuần
// không tồn tại) và N3 ở Task 3 (bảng kỳ vọng bỏ sót key) được sinh ra để
// chặn: một chỗ hổng khiến bất biến trông như đang chạy nhưng không còn bắt
// được gì.
await check("Merge crossref giữ nguyên resource gốc và thêm đủ chip sách", () => {
  const merged = new Map(
    tracks.flatMap((t) => t.weeks).map((w) => [w.id, w]));
  const bad = [];
  for (const [weekId, refs] of Object.entries(bookCrossref)) {
    const raw = rawWeeks.get(weekId);
    const now = merged.get(weekId);
    if (!raw || !now) continue; // N1 đã báo
    if (raw === now) {
      bad.push(`tuần "${weekId}": withBookRefs trả về chính đối tượng gốc (mutate tại chỗ) — N2 mất hiệu lực`);
      continue;
    }
    for (const r of raw.resources ?? []) {
      if (!(now.resources ?? []).some((x) => x.href === r.href)) {
        bad.push(`tuần "${weekId}" mất resource gốc "${r.href}"`);
      }
    }
    for (const id of refs) {
      if (!(now.resources ?? []).some((x) => x.href === `#/docs/${id}`)) {
        bad.push(`tuần "${weekId}" thiếu chip sách "${id}"`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

// #4 — Khoá phân loại hợp lệ và khớp lĩnh vực
await check("question.domain hợp lệ và khớp field", () => {
  const bad = questions.filter((q) => {
    const d = DOMAINS[q.domain];
    return !d || (d.field ?? "kubernetes") !== fieldOf(q);
  });
  expect(!bad.length, `sai domain/field: ${bad.map((q) => q.id).join(", ")}`);
});
await check("flashcard.topic hợp lệ và khớp field", () => {
  const bad = flashcards.filter((c) => {
    const t = TOPICS[c.topic];
    return !t || (t.field ?? "kubernetes") !== fieldOf(c);
  });
  expect(!bad.length, `sai topic/field: ${bad.map((c) => c.id).join(", ")}`);
});

// #6 — Hình dạng câu hỏi
await check("Mỗi câu hỏi có 4 lựa chọn, answer hợp lệ, có giải thích", () => {
  const validOptions = (opts) => {
    if (!Array.isArray(opts) || opts.length !== 4) return false;
    const trimmed = opts.map((o) => (typeof o === "string" ? o.trim() : ""));
    if (trimmed.some((o) => !o)) return false;
    return new Set(trimmed).size === 4;
  };
  const bad = questions.filter((q) =>
    !validOptions(q.options) ||
    !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3 ||
    !q.explanation || !String(q.explanation).trim());
  expect(!bad.length, `sai hình dạng: ${bad.map((q) => q.id).join(", ")}`);
});

// #6b — độ dài lựa chọn không được tố cáo đáp án.
//
// Áp cho STRICT_BANKS (mọi ngân hàng trừ Kubernetes): ngân hàng Kubernetes có sẵn từ trước và không
// thuộc phạm vi ràng buộc này. Hai luật:
//   1. Không lựa chọn nào dài quá 1.6 lần lựa chọn dài nhất còn lại.
//   2. Trên toàn bộ ngân hàng, đáp án đúng là lựa chọn dài nhất ở tối đa 45%
//      số câu (ngẫu nhiên thuần tuý là 25%; phần dôi ra dành cho những đáp án
//      thật sự cần thêm mệnh đề bổ nghĩa).
// Sửa bằng cách rút gọn đáp án đúng (chi tiết chuyển vào `explanation`) hoặc
// viết phương án nhiễu thành mệnh đề đầy đủ — đừng độn chữ cho dài ra.
const STRICT_BANKS = ["sysprog", "ai-engineering", "devops", "cloud-native-spring", "sa-spring", "ddd"];
const OPTION_LEN_MAX_RATIO = 1.6;
const OPTION_LEN_KEY_LONGEST_SHARE = 0.45;

for (const bankField of STRICT_BANKS) await check(`Độ dài lựa chọn không tố cáo đáp án (${bankField})`, () => {
  const bank = questions.filter((q) => fieldOf(q) === bankField);
  if (!bank.length) return SKIP;

  const bad = [];
  let keyLongest = 0;
  for (const q of bank) {
    const len = (q.options ?? []).map((o) => String(o).length);
    if (len.length < 2) continue;
    const desc = [...len].sort((a, b) => b - a);
    const ratio = desc[0] / desc[1];
    if (ratio > OPTION_LEN_MAX_RATIO) {
      bad.push(`${q.id}: ${desc[0]} vs ${desc[1]} ký tự = ${ratio.toFixed(2)}×`);
    }
    // "Dài nhất" chỉ tính khi đáp án dài nhất một cách duy nhất — hoà thì không
    // còn là dấu hiệu nhận biết nữa.
    if (len[q.answer] === desc[0] && len.filter((n) => n === desc[0]).length === 1) {
      keyLongest++;
    }
  }
  if (bad.length) {
    throw new Error(
      `lựa chọn dài quá ${OPTION_LEN_MAX_RATIO}× lựa chọn dài nhì: ${bad.join("; ")}`);
  }

  const cap = Math.floor(bank.length * OPTION_LEN_KEY_LONGEST_SHARE);
  expect(keyLongest <= cap,
    `đáp án đúng là lựa chọn dài nhất ở ${keyLongest}/${bank.length} câu, vượt trần ${cap}`);
});

// #6c — Không lựa chọn nào (kể cả của câu khác) được trùng y nguyên đáp án
// đúng của một câu hỏi khác trong cùng lĩnh vực. Bất biến #6 chỉ soát trùng
// lặp NỘI BỘ một câu; lỗi thực tế từng gặp là một phương án nhiễu của câu A
// chép nguyên văn đáp án đúng của câu B — cả hai xuất hiện cùng một lượt thi,
// dễ gây lộ đáp án chéo. Chỉ áp cho STRICT_BANKS, cùng lý do với #6b (Kubernetes
// có sẵn từ trước, ngoài phạm vi ràng buộc mới này).
for (const bankField of STRICT_BANKS) await check(`Không lựa chọn nào trùng đáp án đúng của câu khác (${bankField})`, () => {
  const bank = questions.filter((q) => fieldOf(q) === bankField);
  if (!bank.length) return SKIP;

  const keys = bank
    .map((q) => ({ id: q.id, key: String(q.options?.[q.answer] ?? "").trim() }))
    .filter((k) => k.key);

  const bad = [];
  for (const q of bank) {
    for (const opt of q.options ?? []) {
      const text = String(opt).trim();
      if (!text) continue;
      for (const k of keys) {
        if (k.id === q.id) continue;
        if (text === k.key) bad.push(`${q.id} có lựa chọn trùng đáp án đúng của ${k.id}: "${text}"`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

// #5 — modules trỏ tới view có thật
const { FIELDS, FIELD_ORDER, DEFAULT_FIELD, navFor, moduleAllowed, GLOBAL_MODULES, NAV_GROUPS } =
  await import("../js/data/fields.js");

await check("Mọi module của lĩnh vực là view có thật", () => {
  const views = new Set(
    readdirSync(join(WEBAPP, "js/views")).map((f) => f.replace(/\.js$/, "")));
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    for (const m of f.modules) if (!views.has(m)) bad.push(`${id} → ${m}`);
  }
  expect(!bad.length, `module không có view: ${bad.join(", ")}`);
});

await check("FIELD_ORDER khớp FIELDS 1-1 (không trùng, không thiếu) và chứa DEFAULT_FIELD", () => {
  const bad = [];
  const dup = dupes(FIELD_ORDER);
  if (dup.length) bad.push(`FIELD_ORDER trùng: ${dup.join(", ")}`);
  for (const id of FIELD_ORDER) if (!FIELDS[id]) bad.push(`FIELD_ORDER có "${id}" không tồn tại trong FIELDS`);
  const orderSet = new Set(FIELD_ORDER);
  const missing = Object.keys(FIELDS).filter((id) => !orderSet.has(id));
  if (missing.length) bad.push(`FIELD_ORDER thiếu: ${missing.join(", ")}`);
  expect(!bad.length, bad.join("; "));
  expect(FIELDS[DEFAULT_FIELD], `DEFAULT_FIELD "${DEFAULT_FIELD}" không tồn tại`);
});

// #7 — khai module nào thì phải có dữ liệu cho module đó
await check("Lĩnh vực khai quiz/flashcards/roadmap/docs thì phải có dữ liệu", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    const has = {
      docs: docs.some((d) => fieldOf(d) === id),
      roadmap: tracks.some((t) => fieldOf(t) === id),
      flashcards: flashcards.some((c) => fieldOf(c) === id),
      quiz: questions.some((q) => fieldOf(q) === id),
      tracker: matrices.some((m) => fieldOf(m) === id),
    };
    for (const m of f.modules) if (m in has && !has[m]) bad.push(`${id} khai "${m}" nhưng không có dữ liệu`);
  }
  expect(!bad.length, bad.join("; "));
});

// #7c — chiều ngược của #7. #7 chỉ chặn "khai module mà không có dữ liệu"; chiều
// ngược lại — "có dữ liệu mà không khai module" — bị bỏ ngỏ. Một lĩnh vực có bản ghi
// docs/roadmap nhưng quên khai module tương ứng thì dữ liệu đó vẫn tồn tại trong
// nguồn nhưng vô hình trong app (sidebar không hiện trang, không có đường vào), mà
// #7 vẫn xanh vì #7 chỉ soát theo chiều modules → data, không soát chiều data →
// modules. Tự chứng minh: đổi tạm modules của spring-security từ
// ["dashboard","docs","roadmap"] về ["dashboard"] khiến 21 tài liệu và 30 mục lộ
// trình không truy cập được từ UI, nhưng trước khi có bất biến này, check-data vẫn
// 30/30 xanh.
//
// Giới hạn ở hai module "docs" và "roadmap" — đã kiểm thủ công cả 4 lĩnh vực hiện có
// (kubernetes, sysprog, java, spring-security): không lĩnh vực nào có dữ liệu
// flashcards/quiz "mồ côi" (có bản ghi nhưng không khai module), nên không có ca
// thật nào để mở rộng bất biến sang hai module đó. Mở rộng mà không có ca thật kiểm
// chứng dễ tạo bất biến đỏ oan cho một trường hợp hợp lệ chưa lường tới (vd dữ liệu
// soạn trước, công bố module sau).
await check("Lĩnh vực có dữ liệu docs/roadmap thì phải khai module tương ứng (chiều ngược của #7)", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    const hasDocs = docs.some((d) => fieldOf(d) === id);
    const hasRoadmap = tracks.some((t) => fieldOf(t) === id);
    if (hasDocs && !f.modules.includes("docs")) {
      bad.push(`${id} có bản ghi docs nhưng không khai module "docs"`);
    }
    if (hasRoadmap && !f.modules.includes("roadmap")) {
      bad.push(`${id} có track roadmap nhưng không khai module "roadmap"`);
    }
    const hasMatrix = matrices.some((m) => fieldOf(m) === id);
    if (hasMatrix && !f.modules.includes("tracker")) {
      bad.push(`${id} có ma trận năng lực nhưng không khai module "tracker"`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// #7b — module chỉ có dữ liệu Kubernetes không được khai ở lĩnh vực khác
await check("Module chỉ dành cho Kubernetes không bị lĩnh vực khác khai", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    if (id === "kubernetes") continue;
    for (const m of f.modules) {
      if (K8S_ONLY_MODULES.includes(m)) bad.push(`${id} khai "${m}" (chỉ dành riêng cho kubernetes)`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// ---- #IQ — Ngân hàng câu hỏi phỏng vấn ----
//
// Thang cấp độ lấy nguyên từ ma trận năng lực Senior Java. Khác `difficulty`
// 1–3 của ngân hàng trắc nghiệm: difficulty đo ĐỘ KHÓ của một câu, level đo
// LOẠI năng lực câu đó đòi hỏi.
//
// IQ4 là bất biến mang nhiều sức nặng nhất. Mỗi cấp buộc phải có artifact của
// cấp đó và không được có artifact của cấp cao hơn, nên không thể dán nhãn L4
// cho một câu lý thuyết suông: muốn L4 thì phải thật sự viết ra một `incident`
// có triệu chứng, quy mô và ràng buộc. Ngược lại, muốn hạ một câu xuống L1 cho
// dễ viết thì phải bỏ hết artifact đi — lúc ấy nó đã tự trở về đúng tầng.
const IQ_CONTRACT = {
  1: { need: [],            ban: ["code", "tradeoffs", "incident"], minutes: [3, 6] },
  2: { need: ["code"],      ban: ["incident"],                      minutes: [4, 10] },
  3: { need: ["tradeoffs"], ban: [],                                minutes: [5, 12] },
  4: { need: ["incident"],  ban: [],                                minutes: [8, 20] },
};

// Tiền tố doc id của một lĩnh vực — id phỏng vấn phải cùng họ với nó.
// Không dùng thẳng field id vì hai thứ đó lệch nhau ở nhiều lĩnh vực:
// field "modern-java" có doc id "mjia-01", field "spring-security" có
// "springsec-02". Buộc id phỏng vấn theo field id sẽ tạo ra "modern-java-iq01"
// nằm lệch hẳn nếp đặt tên của repo; buộc theo tiền tố doc giữ được cả tính
// kiểm chứng được lẫn tính nhất quán với tài liệu mà câu hỏi trỏ tới.
function docPrefixOf(field) {
  const ids = docs.filter((d) => fieldOf(d) === field).map((d) => d.id);
  const prefixes = new Set(ids.map((id) => id.slice(0, id.indexOf("-"))));
  return prefixes.size === 1 ? [...prefixes][0] : null;
}

await check("IQ1 — interview.id duy nhất và cùng tiền tố với doc id của lĩnh vực", () => {
  const dup = dupes(interviews.map((q) => q.id));
  expect(!dup.length, `id trùng: ${dup.join(", ")}`);
  const bad = [];
  for (const q of interviews) {
    const prefix = docPrefixOf(fieldOf(q));
    if (!prefix) { bad.push(`${q.id}: lĩnh vực "${fieldOf(q)}" không có tiền tố doc id duy nhất`); continue; }
    if (!new RegExp(`^${prefix}-iq\\d{2}$`).test(q.id ?? "")) {
      bad.push(`${q.id}: phải khớp "${prefix}-iq<NN>"`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("IQ2 — interview.topic hợp lệ và khớp field", () => {
  const bad = interviews.filter((q) => {
    const t = INTERVIEW_TOPICS[q.topic];
    return !t || t.field !== fieldOf(q);
  });
  expect(!bad.length, `sai topic/field: ${bad.map((q) => `${q.id}→${q.topic}`).join(", ")}`);
});

await check("IQ3 — khung chung của câu hỏi phỏng vấn", () => {
  const bad = [];
  const nonEmpty = (v) => typeof v === "string" && v.trim().length > 0;
  const listOf = (v, n) => Array.isArray(v) && v.length >= n && v.every(nonEmpty);
  for (const q of interviews) {
    if (![1, 2, 3, 4].includes(q.level)) bad.push(`${q.id}: level "${q.level}" ngoài 1..4`);
    if (!nonEmpty(q.question)) bad.push(`${q.id}: thiếu question`);
    if (!nonEmpty(q.model)) bad.push(`${q.id}: thiếu model`);
    if (!listOf(q.mustCover, 3)) bad.push(`${q.id}: mustCover cần ≥3 chuỗi không rỗng`);
    else if (new Set(q.mustCover.map((x) => x.trim())).size !== q.mustCover.length) {
      bad.push(`${q.id}: mustCover có ý trùng nhau`);
    }
    if (!listOf(q.redFlags, 1)) bad.push(`${q.id}: redFlags cần ≥1 chuỗi không rỗng`);
    if (!listOf(q.probes, 1)) bad.push(`${q.id}: probes cần ≥1 chuỗi không rỗng`);
    if (!Number.isInteger(q.minutes)) bad.push(`${q.id}: minutes phải là số nguyên`);
  }
  expect(!bad.length, bad.join("; "));
});

await check("IQ4 — hợp đồng artifact theo cấp độ", () => {
  const bad = [];
  const filled = (v) => typeof v === "string" && v.trim().length > 0;
  for (const q of interviews) {
    const c = IQ_CONTRACT[q.level];
    if (!c) continue;  // level sai đã do IQ3 bắt; không báo đỏ hai lần cùng một lỗi
    for (const key of c.need) {
      if (!(key in q)) bad.push(`${q.id} (L${q.level}): thiếu "${key}" bắt buộc`);
    }
    for (const key of c.ban) {
      if (key in q) bad.push(`${q.id} (L${q.level}): không được có "${key}"`);
    }
    if ("code" in q && !(filled(q.code?.lang) && filled(q.code?.text))) {
      bad.push(`${q.id}: code cần đủ lang + text`);
    }
    if ("tradeoffs" in q) {
      if (!Array.isArray(q.tradeoffs) || q.tradeoffs.length < 2) {
        bad.push(`${q.id}: tradeoffs cần ≥2 phương án`);
      } else if (!q.tradeoffs.every((t) => filled(t?.option) && filled(t?.when))) {
        bad.push(`${q.id}: mỗi tradeoff cần đủ option + when`);
      }
    }
    if ("incident" in q && !["symptom", "scale", "constraints"].every((k) => filled(q.incident?.[k]))) {
      bad.push(`${q.id}: incident cần đủ symptom + scale + constraints`);
    }
    const [lo, hi] = c.minutes;
    if (Number.isInteger(q.minutes) && (q.minutes < lo || q.minutes > hi)) {
      bad.push(`${q.id} (L${q.level}): minutes=${q.minutes} ngoài khoảng ${lo}–${hi}`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("IQ5 — interview.refs trỏ tài liệu có thật, cùng lĩnh vực", () => {
  const byId = new Map(docs.map((d) => [d.id, d]));
  const bad = [];
  for (const q of interviews) {
    if (!Array.isArray(q.refs) || !q.refs.length) { bad.push(`${q.id}: refs rỗng`); continue; }
    for (const r of q.refs) {
      const d = byId.get(r);
      if (!d) bad.push(`${q.id}: ref "${r}" không phải doc id`);
      else if (fieldOf(d) !== fieldOf(q)) bad.push(`${q.id}: ref "${r}" thuộc lĩnh vực khác`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// IQ6 soát CẢ HAI CHIỀU, khác #7/#7c. Ghi chú ở #7c nói rõ vì sao không mở rộng
// chiều ngược cho flashcards/quiz: không có ca thật để kiểm chứng. Ở đây module
// hoàn toàn mới nên không có dữ liệu cũ nào để làm đỏ oan — đặt cả hai chiều từ
// đầu là rẻ nhất.
await check("IQ6 — khai module interview ⇔ có dữ liệu (hai chiều)", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    const has = interviews.some((q) => fieldOf(q) === id);
    if (f.modules.includes("interview") && !has) {
      bad.push(`${id} khai "interview" nhưng không có câu hỏi`);
    }
    if (!f.modules.includes("interview") && has) {
      bad.push(`${id} có câu hỏi phỏng vấn nhưng không khai module "interview"`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// IQ7 — đề bài không được chứa nguyên văn một ý trong rubric: đọc đề mà thấy
// sẵn đáp án thì phần tự chấm mất hết ý nghĩa. Ngưỡng 12 ký tự để một mệnh đề
// ngắn dùng chung (vd tên một annotation) không bị báo đỏ oan.
await check("IQ7 — đề bài không tiết lộ rubric", () => {
  const bad = [];
  for (const q of interviews) {
    const ask = String(q.question ?? "").toLowerCase();
    for (const m of q.mustCover ?? []) {
      const t = String(m).trim().toLowerCase();
      if (t.length >= 12 && ask.includes(t)) {
        bad.push(`${q.id}: mustCover "${m}" nằm nguyên văn trong question`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("IQ8 — EXPECTED.counts phủ mọi lĩnh vực khai interview", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    if (f.modules.includes("interview") && !(`interview:${id}` in EXPECTED.counts)) {
      bad.push(`thiếu "interview:${id}"`);
    }
  }
  expect(!bad.length, `${bad.join("; ")} trong EXPECTED.counts`);
});

await check("navFor() lọc đúng và bỏ nhóm rỗng", () => {
  for (const id of FIELD_ORDER) {
    const groups = navFor(id);
    const ids = groups.flatMap((g) => g.items.map((i) => i.id));
    // Mục global (planner…) hiện ở MỌI lĩnh vực mà không nằm trong FIELDS[].modules.
    const globalNav = NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.global).map((i) => i.id);
    const mods = [...FIELDS[id].modules, ...globalNav];
    expect(ids.length === mods.length,
      `navFor("${id}") trả ${ids.length} mục, modules + global có ${mods.length}`);
    for (const m of mods) expect(ids.includes(m), `navFor("${id}") thiếu "${m}"`);
    for (const g of globalNav) expect(GLOBAL_MODULES.includes(g), `mục nav global "${g}" phải nằm trong GLOBAL_MODULES`);
    for (const g of groups) expect(g.items.length > 0, `navFor("${id}") còn nhóm rỗng "${g.title}"`);
  }
  expect(moduleAllowed("java", "docs") === true, 'moduleAllowed("java","docs") phải là true');
  expect(moduleAllowed("java", "exam") === false, 'moduleAllowed("java","exam") phải là false');
  expect(moduleAllowed("khong-ton-tai", "docs") === false, "lĩnh vực lạ phải trả false");
});

await check("Mọi DOMAINS/TOPICS khai field hợp lệ", () => {
  const bad = [];
  for (const [k, d] of Object.entries(DOMAINS))
    if (!d.field) bad.push(`DOMAINS.${k} thiếu field`);
    else if (!FIELDS[d.field]) bad.push(`DOMAINS.${k}.field="${d.field}" không tồn tại`);
  for (const [k, t] of Object.entries(TOPICS))
    if (!t.field) bad.push(`TOPICS.${k} thiếu field`);
    else if (!FIELDS[t.field]) bad.push(`TOPICS.${k}.field="${t.field}" không tồn tại`);
  expect(!bad.length, bad.join("; "));
});

await check("field khai rõ (nếu có) phải là lĩnh vực tồn tại", () => {
  const bad = [];
  const scan = (arr, label) => {
    for (const r of arr) {
      if (r.field !== undefined && r.field !== null && !FIELDS[r.field]) {
        bad.push(`${label} ${r.id} field="${r.field}" không tồn tại`);
      }
    }
  };
  scan(docs, "doc");
  scan(tracks, "track");
  scan(flashcards, "flashcard");
  scan(questions, "question");
  scan(matrices, "matrix");
  expect(!bad.length, bad.join("; "));
});

await check("Accessor lọc đúng theo lĩnh vực", async () => {
  const api = await import("../js/data/index.js");
  const sources = [
    ["getDocs", api.getDocs, api.allDocs],
    ["getTracks", api.getTracks, api.allTracks],
    ["getFlashcards", api.getFlashcards, api.allFlashcards],
    ["getQuestions", api.getQuestions, api.allQuestions],
    ["getMatrices", api.getMatrices, api.allMatrices],
  ];
  for (const [name, getX, allX] of sources) {
    const seenAt = new Map(); // id -> lĩnh vực đầu tiên bản ghi xuất hiện
    let count = 0;
    for (const f of FIELD_ORDER) {
      for (const r of getX(f)) {
        expect(api.fieldOfRecord(r) === f,
          `${name}("${f}") trả bản ghi ${r.id} nhưng fieldOfRecord(nó)="${api.fieldOfRecord(r)}"`);
        expect(!seenAt.has(r.id),
          `${name}: bản ghi ${r.id} xuất hiện ở cả "${seenAt.get(r.id)}" và "${f}"`);
        seenAt.set(r.id, f);
        count++;
      }
    }
    expect(count === allX.length,
      `${name}: tổng theo lĩnh vực (${count}) lệch tổng thật (${allX.length}) — bản ghi bị bỏ sót hoặc trùng`);
  }
  expect(api.fieldOfRecord({}) === "kubernetes", "bản ghi không có field phải mặc định kubernetes");
  expect(api.fieldOfDoc("java-01") === "java", "fieldOfDoc('java-01') phải là java");
  expect(api.fieldOfTrack("ckad") === "kubernetes", "fieldOfTrack('ckad') phải là kubernetes");
  expect(api.fieldOfDoc("khong-ton-tai") === null, "doc id lạ phải trả null");
  expect(api.fieldOfMatrixModule("sj-m1") === "senior-java", "fieldOfMatrixModule('sj-m1') phải là senior-java");
  expect(api.fieldOfMatrixModule("khong-ton-tai") === null, "matrix module id lạ phải trả null");
});

await check("Flashcard sysprog phân bổ đúng theo chủ đề", () => {
  const want = { "sp-c": 18, "sp-process": 12, "sp-concurrency": 20,
                 "sp-deadlock": 10, "sp-memory-ipc": 12, "sp-io": 12, "sp-security": 6 };
  const got = {};
  for (const c of flashcards.filter((x) => fieldOf(x) === "sysprog"))
    got[c.topic] = (got[c.topic] ?? 0) + 1;
  const bad = Object.entries(want)
    .filter(([k, v]) => (got[k] ?? 0) !== v)
    .map(([k, v]) => `${k}: kỳ vọng ${v}, thực tế ${got[k] ?? 0}`);
  expect(!bad.length, bad.join("; "));
});

await check("Câu hỏi sysprog phân bổ đúng theo domain", () => {
  const want = { "sp-c": 22, "sp-process": 14, "sp-concurrency": 24,
                 "sp-deadlock": 12, "sp-memory-ipc": 14, "sp-io": 16, "sp-security": 8 };
  const got = {};
  for (const q of questions.filter((x) => fieldOf(x) === "sysprog"))
    got[q.domain] = (got[q.domain] ?? 0) + 1;
  const bad = Object.entries(want)
    .filter(([k, v]) => (got[k] ?? 0) !== v)
    .map(([k, v]) => `${k}: kỳ vọng ${v}, thực tế ${got[k] ?? 0}`);
  expect(!bad.length, bad.join("; "));
});

// ---- Hướng dẫn học (module guide) ----
const { fieldGuides, trackGuides, groupGuides } = await import("../js/data/guides.js");
const VIEW_ROUTES = new Set(readdirSync(join(WEBAPP, "js/views")).map((f) => f.replace(/\.js$/, "")));
const DONE_KINDS = new Set(["track", "roadmap", "docs", "doc", "flashcards", "quiz", "exam", "tracker", "interview", "manual"]);

// G1 — khai module guide ⇔ có fieldGuides[field]; và hình dạng tối thiểu.
await check("Lĩnh vực khai module guide có fieldGuides và ngược lại", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    const has = !!fieldGuides[id];
    if (f.modules.includes("guide") && !has) bad.push(`${id} khai guide nhưng thiếu fieldGuides`);
    if (!f.modules.includes("guide") && has) bad.push(`${id} có fieldGuides nhưng không khai module guide`);
  }
  for (const id of Object.keys(fieldGuides)) if (!FIELDS[id]) bad.push(`fieldGuides.${id} không phải lĩnh vực`);
  for (const [id, g] of Object.entries(fieldGuides)) {
    for (const k of ["tagline", "audience", "hoursPerWeek"]) if (typeof g[k] !== "string" || !g[k].trim()) bad.push(`${id}.${k} rỗng`);
    for (const k of ["prereqs", "steps", "method", "pitfalls", "doneWhen"]) if (!Array.isArray(g[k]) || !g[k].length) bad.push(`${id}.${k} rỗng`);
  }
  expect(!bad.length, bad.join("; "));
});

// G2 — mọi track có trackGuides, không khoá thừa, đủ 4 phần.
await check("Mọi track có trackGuides (rhythm/before/during/after), không khoá thừa", () => {
  const bad = [];
  const ids = new Set(tracks.map((t) => t.id));
  for (const t of tracks) {
    const g = trackGuides[t.id];
    if (!g) { bad.push(`thiếu trackGuides.${t.id}`); continue; }
    if (typeof g.rhythm !== "string" || !g.rhythm.trim()) bad.push(`${t.id}.rhythm rỗng`);
    for (const k of ["before", "during", "after"]) if (!Array.isArray(g[k]) || !g[k].length) bad.push(`${t.id}.${k} rỗng`);
  }
  for (const id of Object.keys(trackGuides)) if (!ids.has(id)) bad.push(`trackGuides.${id} không phải track`);
  expect(!bad.length, bad.join("; "));
});

// G3 — steps: id duy nhất, href trỏ tới route/track/doc có thật và thuộc đúng lĩnh
// vực, done.kind hợp lệ, done.id tồn tại, ngưỡng trong (0, 100].
await check("fieldGuides[].steps: id duy nhất, href/done hợp lệ", () => {
  const bad = [];
  const docIds = new Set(docs.map((d) => d.id));
  const trackIds = new Set(tracks.map((t) => t.id));
  const allStepIds = [];
  for (const [field, g] of Object.entries(fieldGuides)) {
    for (const s of g.steps) {
      allStepIds.push(s.id);
      if (!s.title || !s.desc) bad.push(`${field}/${s.id} thiếu title/desc`);
      const d = s.done ?? {};
      if (!DONE_KINDS.has(d.kind)) bad.push(`${field}/${s.id} done.kind "${d.kind}" lạ`);
      if (d.kind === "track") {
        if (!trackIds.has(d.id)) bad.push(`${field}/${s.id} done.id track "${d.id}" không tồn tại`);
        else if (fieldOf(tracks.find((t) => t.id === d.id)) !== field) bad.push(`${field}/${s.id} trỏ track của lĩnh vực khác`);
      }
      if (d.kind === "doc") {
        if (!docIds.has(d.id)) bad.push(`${field}/${s.id} done.id doc "${d.id}" không tồn tại`);
        else if (fieldOf(docs.find((x) => x.id === d.id)) !== field) bad.push(`${field}/${s.id} trỏ doc của lĩnh vực khác`);
      }
      for (const k of ["pct", "learnedPct", "seenPct", "accuracy", "bestPct", "readPct"]) {
        if (d[k] != null && !(d[k] > 0 && d[k] <= 100)) bad.push(`${field}/${s.id} done.${k}=${d[k]} ngoài (0,100]`);
      }
      // Module mà bước nhắm tới phải được lĩnh vực khai.
      const need = { flashcards: "flashcards", quiz: "quiz", exam: "exam", tracker: "tracker", interview: "interview", track: "roadmap", roadmap: "roadmap", docs: "docs", doc: "docs" }[d.kind];
      if (need && !FIELDS[field].modules.includes(need)) bad.push(`${field}/${s.id} cần module "${need}" mà lĩnh vực không khai`);
      if (s.href) {
        const m = s.href.match(/^#\/([a-z-]+)(?:\/([^/]+))?/);
        if (!m) { bad.push(`${field}/${s.id} href lạ: ${s.href}`); continue; }
        const [, route, param] = m;
        if (!VIEW_ROUTES.has(route)) bad.push(`${field}/${s.id} href route "${route}" không có view`);
        else if (!FIELDS[field].modules.includes(route) && !GLOBAL_MODULES.includes(route)) bad.push(`${field}/${s.id} href tới module "${route}" mà lĩnh vực không khai`);
        if (route === "docs" && param && !docIds.has(param)) bad.push(`${field}/${s.id} href doc "${param}" không tồn tại`);
        if (route === "roadmap" && param && !trackIds.has(param)) bad.push(`${field}/${s.id} href track "${param}" không tồn tại`);
      }
    }
  }
  const dup = dupes(allStepIds);
  if (dup.length) bad.push(`step id trùng: ${dup.join(", ")}`);
  expect(!bad.length, bad.join("; "));
});

// G4 — groupGuides khoá phải là group có thật trong docs.
await check("groupGuides trỏ tới nhóm tài liệu có thật", () => {
  const groups = new Set(docs.map((d) => d.group).filter(Boolean));
  const bad = Object.keys(groupGuides).filter((g) => !groups.has(g));
  expect(!bad.length, `nhóm không tồn tại: ${bad.join(", ")}`);
  for (const [k, g] of Object.entries(groupGuides)) expect(typeof g.howToRead === "string" && g.howToRead.trim(), `${k}.howToRead rỗng`);
});

// ---- Con đường học, chương/Phần, liên kết chéo ----

// P1 — mọi lĩnh vực nằm đúng một con đường (fields ∪ foundation), trừ trục SPINE;
// stages trỏ track thật của SPINE.field; MATRIX_PATHS phủ đúng tập module ma trận.
await check("PATHS phủ mọi lĩnh vực đúng một lần; SPINE và MATRIX_PATHS hợp lệ", () => {
  const bad = [];
  const seen = new Map();
  for (const pid of PATH_ORDER) {
    const p = PATHS[pid];
    if (!p) { bad.push(`PATH_ORDER có "${pid}" không tồn tại`); continue; }
    for (const f of [...p.fields, ...p.foundation]) {
      if (!FIELDS[f]) bad.push(`PATHS.${pid} chứa lĩnh vực lạ "${f}"`);
      seen.set(f, (seen.get(f) ?? 0) + 1);
    }
  }
  for (const [f, n] of seen) if (n > 1) bad.push(`lĩnh vực "${f}" xuất hiện ${n} lần trong PATHS`);
  for (const f of Object.keys(FIELDS)) {
    if (f === SPINE.field) { if (seen.has(f)) bad.push(`trục "${f}" không được nằm trong PATHS`); continue; }
    if (!seen.has(f)) bad.push(`lĩnh vực "${f}" không thuộc con đường nào`);
  }
  if (!FIELDS[SPINE.field]) bad.push(`SPINE.field "${SPINE.field}" không tồn tại`);
  for (const s of SPINE.stages) {
    const t = tracks.find((x) => x.id === s.track);
    if (!t) bad.push(`SPINE stage track "${s.track}" không tồn tại`);
    else if (fieldOf(t) !== SPINE.field) bad.push(`SPINE stage "${s.track}" không thuộc ${SPINE.field}`);
    if (s.path != null && !PATHS[s.path]) bad.push(`SPINE stage "${s.track}" trỏ con đường lạ "${s.path}"`);
  }
  const modIds = new Set(matrixModules.map((m) => m.id));
  for (const id of modIds) if (!(id in MATRIX_PATHS)) bad.push(`MATRIX_PATHS thiếu module "${id}"`);
  for (const [id, p] of Object.entries(MATRIX_PATHS)) {
    if (!modIds.has(id)) bad.push(`MATRIX_PATHS có module lạ "${id}"`);
    if (p != null && !PATHS[p]) bad.push(`MATRIX_PATHS.${id} trỏ con đường lạ "${p}"`);
  }
  expect(!bad.length, bad.join("; "));
});

// D1 — chapter/part đúng hình dạng; chapter không trùng trong cùng (lĩnh vực, nhóm);
// title không còn tiền tố cũ (nhãn giờ sinh bởi labels.js).
await check("docs[].chapter/part hợp lệ, title không còn tiền tố cũ", () => {
  const bad = [];
  const OLD_PREFIX = /^(KIA|KUAR|CKAD Book|CKA Book|SSIA|MCJ|MJIA|Kafka|Spring Start|Chương) (\d+|[A-Z]|Phụ lục [A-Z]) — |^\d\d — /;
  const seen = new Map();
  for (const d of docs) {
    if (!("chapter" in d) || !("part" in d)) { bad.push(`${d.id} thiếu chapter/part`); continue; }
    const c = d.chapter;
    if (!(c === null || (Number.isInteger(c) && c > 0) || /^[A-Z]$/.test(String(c)) && typeof c === "string")) bad.push(`${d.id} chapter=${JSON.stringify(c)} không hợp lệ`);
    if (!(d.part === null || (typeof d.part === "string" && d.part.trim()))) bad.push(`${d.id} part không hợp lệ`);
    if (OLD_PREFIX.test(d.title)) bad.push(`${d.id} title còn tiền tố cũ: "${d.title}"`);
    if (c !== null) {
      const key = `${fieldOf(d)}|${d.group ?? ""}|${c}`;
      if (seen.has(key)) bad.push(`${d.id} trùng chapter ${c} với ${seen.get(key)}`);
      seen.set(key, d.id);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// R1 — related: id tồn tại, không tự trỏ, không lặp, và KHÁC lĩnh vực (cùng lĩnh
// vực đã có prev/next và lộ trình).
const { related } = await import("../js/data/related.js");
await check("related.js: id thật, khác lĩnh vực, không tự trỏ, không lặp", () => {
  const bad = [];
  const byId = new Map(docs.map((d) => [d.id, d]));
  for (const [from, tos] of Object.entries(related)) {
    if (!byId.has(from)) { bad.push(`khoá "${from}" không tồn tại`); continue; }
    if (!Array.isArray(tos) || !tos.length) { bad.push(`"${from}" rỗng`); continue; }
    const dup = dupes(tos);
    if (dup.length) bad.push(`"${from}" lặp: ${dup.join(", ")}`);
    for (const to of tos) {
      if (!byId.has(to)) { bad.push(`"${from}" → "${to}" không tồn tại`); continue; }
      if (to === from) bad.push(`"${from}" tự trỏ`);
      if (fieldOf(byId.get(to)) === fieldOf(byId.get(from))) bad.push(`"${from}" → "${to}" cùng lĩnh vực`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// N3 — bảng kỳ vọng phải phủ mọi lĩnh vực khai docs/roadmap/tracker.
// Vòng kiểm đếm bên dưới chỉ so những key CÓ MẶT trong EXPECTED, nên một lĩnh
// vực mới quên khai key sẽ trôi tự do: xoá sạch dữ liệu của nó vẫn xanh.
await check("EXPECTED.counts phủ mọi lĩnh vực khai docs/roadmap/tracker", () => {
  const bad = [];
  for (const [id, f] of Object.entries(FIELDS)) {
    if (f.modules.includes("docs") && !(`docs:${id}` in EXPECTED.counts)) {
      bad.push(`thiếu "docs:${id}"`);
    }
    if (f.modules.includes("roadmap") && !(`roadmap-items:${id}` in EXPECTED.counts)) {
      bad.push(`thiếu "roadmap-items:${id}"`);
    }
    if (f.modules.includes("tracker")) {
      for (const key of ["matrix-modules", "matrix-topics", "matrix-criteria"]) {
        if (!(`${key}:${id}` in EXPECTED.counts)) bad.push(`thiếu "${key}:${id}"`);
      }
    }
  }
  expect(!bad.length, `${bad.join("; ")} trong EXPECTED.counts`);
});

// ---- PL — Lịch học tổng thể 104 tuần (js/data/senior-java/schedule.js) ----
//
// Lịch là tầng bao: mỗi tuần tham chiếu MỤC của track (sj-gd*, fs-gd*, ckad, cka) và
// TÀI LIỆU. Một id tuần gõ sai hay khoảng mục lệch là lỗi im lặng — tuần chỉ hiện
// ít việc hơn, không văng lỗi. Nặng hơn: một mục của trục Senior hay FlashSale bị
// bỏ sót thì kế hoạch "phủ trọn" thành lời nói suông. Nên có nhóm bất biến riêng.
const { PLAN, RAW_WEEKS, buildSchedule } = await import("../js/data/senior-java/schedule.js");
const tracksById = new Map(tracks.map((t) => [t.id, t]));
const scheduleWeeks = buildSchedule(tracksById);
const plDocIds = new Set(docs.map((d) => d.id));

await check("PL1 — Mọi tham chiếu tuần/mục/tài liệu trong lịch tồn tại và đúng khoảng", () => {
  const bad = [];
  for (const w of scheduleWeeks) {
    for (const r of w.refs) {
      const t = tracksById.get(r.trackId);
      const wk = t?.weeks.find((x) => x.id === r.weekId);
      if (!wk) { bad.push(`tuần ${w.n}: ${r.trackId}/${r.weekId} không tồn tại`); continue; }
      if (!(r.from >= 1 && r.to >= r.from && r.to <= wk.items.length)) {
        bad.push(`tuần ${w.n}: ${r.weekId} khoảng ${r.from}–${r.to} lệch (tuần có ${wk.items.length} mục)`);
      }
    }
    for (const id of w.reads) if (!plDocIds.has(id)) bad.push(`tuần ${w.n}: tài liệu "${id}" không tồn tại`);
  }
  expect(!bad.length, bad.join("; "));
});

await check("PL2 — Mọi mục sj-gd* và fs-gd* xuất hiện đúng một lần; không mục nào lặp", () => {
  const seen = new Map();
  for (const w of scheduleWeeks) for (const id of w.items) seen.set(id, (seen.get(id) ?? 0) + 1);
  const dup = [...seen].filter(([, n]) => n > 1).map(([id, n]) => `${id}×${n}`);
  const missing = [];
  for (const t of tracks) {
    if (!/^(sj|fs)-gd/.test(t.id)) continue;
    for (const wk of t.weeks) for (const it of wk.items) if (!seen.has(it.id)) missing.push(it.id);
  }
  const bad = [];
  if (dup.length) bad.push(`lặp: ${dup.slice(0, 10).join(", ")}${dup.length > 10 ? "…" : ""}`);
  if (missing.length) bad.push(`thiếu ${missing.length} mục: ${missing.slice(0, 10).join(", ")}${missing.length > 10 ? "…" : ""}`);
  expect(!bad.length, bad.join("; "));
});

await check("PL3 — 104 tuần liên tục, quý/giai đoạn khớp, tuần nghỉ đúng khai báo", () => {
  const bad = [];
  expect(RAW_WEEKS.length === PLAN.weeks, `có ${RAW_WEEKS.length} tuần, PLAN.weeks = ${PLAN.weeks}`);
  scheduleWeeks.forEach((w, i) => {
    if (w.n !== i + 1) bad.push(`vị trí ${i + 1} là tuần ${w.n}`);
    const ph = PLAN.phases[w.phase];
    if (!ph) bad.push(`tuần ${w.n}: giai đoạn "${w.phase}" lạ`);
    else if (w.n < ph.weeks[0] || w.n > ph.weeks[1]) bad.push(`tuần ${w.n} khai ${w.phase} nhưng giai đoạn đó là ${ph.weeks.join("–")}`);
    const shouldRest = PLAN.rest.includes(w.n);
    if (shouldRest !== w.rest) bad.push(`tuần ${w.n}: rest=${w.rest} nhưng PLAN.rest ${shouldRest ? "có" : "không có"} tuần này`);
    if (w.rest && w.items.length) bad.push(`tuần nghỉ ${w.n} vẫn có ${w.items.length} mục`);
    if (!w.rest && !w.items.length) bad.push(`tuần ${w.n} không có mục nào`);
    if (!w.focus) bad.push(`tuần ${w.n} thiếu focus`);
  });
  expect(!bad.length, bad.join("; "));
});

await check("PL4 — Giờ mỗi tuần trong ngưỡng 6–10 (tuần nghỉ ≤ 3), mỗi tuần ≤ 4 chương đọc", () => {
  const bad = [];
  for (const w of scheduleWeeks) {
    if (w.rest ? w.hoursTotal > 3 : (w.hoursTotal < 6 || w.hoursTotal > 10)) bad.push(`tuần ${w.n}: ${w.hoursTotal} giờ`);
    if (w.reads.length > 4) bad.push(`tuần ${w.n}: ${w.reads.length} chương đọc`);
    if (!w.rest && !w.practice) bad.push(`tuần ${w.n} thiếu practice`);
  }
  expect(!bad.length, bad.join("; "));
});

// ---- PR — Module Thực hành (js/data/practice/) ----
//
// Chương trình thực hành là dạng dữ liệu riêng (chương trình → chặng → buổi →
// kỹ năng, cộng project, đề mock và thư mục script lab). Id buổi/nhiệm vụ/mock
// là khoá lưu tiến độ và tên thư mục script, nên một tham chiếu gõ sai không
// văng lỗi trong app — chỉ âm thầm làm mất một kỹ năng, một mảnh project hay
// một buổi khỏi thứ tự. Nạp trong try: thiếu dữ liệu thì PROGRAMS rỗng và
// bảng kỳ vọng báo đỏ, thay vì cả script chết giữa chừng.
const { orderedSessions, isPublished, hasExam, RESERVED_SEGMENTS } = await import("../js/lib/practice.js");
let PROGRAMS = [];
try {
  ({ PROGRAMS } = await import("../js/data/practice/index.js"));
} catch (err) {
  console.log(`  (không nạp được js/data/practice/index.js: ${err.message})`);
}
const { commands: kubeCommands } = await import("../js/data/kubernetes/commands.js");
const { adminCommands } = await import("../js/data/kubernetes/commands-admin.js");
const { snippets: kubeSnippets } = await import("../js/data/kubernetes/snippets.js");
const { playbooks: kubePlaybooks } = await import("../js/data/kubernetes/playbooks.js");
// ref của kỹ năng mở trang Thực hành nhanh (module "commands"), nên chỉ hợp lệ khi lĩnh vực của chương
// trình có bật module đó (PR5).
const PRACTICE_REF_IDS = {
  command: new Set([...kubeCommands, ...adminCommands].map((c) => c.id)),
  snippet: new Set(kubeSnippets.map((s) => s.id)),
  playbook: new Set(kubePlaybooks.map((p) => p.id)),
};
const LABS = join(WEBAPP, "..", "labs");
const SKILL_KINDS = ["command", "yaml", "code", "procedure", "concept", "docs", "path"];
// Mảng kỹ năng (id, label, tiền tố id) do từng chương trình khai ở program.skillAreas — PR5.
const SESSION_KINDS = ["lesson", "mock", "borrow"];
const sessionKind = (s) => s.kind ?? "lesson";
const nonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;
const strList = (v, n) => Array.isArray(v) && v.length >= n && v.every(nonEmptyStr);
// Vị trí của từng buổi theo thứ tự chặng (stages[].sessions) — id buổi là định danh mờ.
const orderIndex = (p) => new Map(orderedSessions(p).map((s, i) => [s.id, i]));

// exam là tuỳ chọn (chương trình theo chủ đề không có đề thi); có thì phải đủ và tỷ trọng cộng đúng 100.
await check("PR1 — chương trình: id duy nhất, field tồn tại; đề thi (nếu có) đủ trường, tổng tỷ trọng domain = 100", () => {
  const bad = [];
  const dup = dupes(PROGRAMS.map((p) => p.id));
  if (dup.length) bad.push(`id chương trình trùng: ${dup.join(", ")}`);
  for (const p of PROGRAMS) {
    if (!FIELDS[p.field]) bad.push(`${p.id}: field "${p.field}" không tồn tại`);
    if (p.exam != null) {
      const domains = p.exam.domains;
      if (!Array.isArray(domains) || !domains.length) bad.push(`${p.id}: có exam nhưng exam.domains rỗng`);
      else {
        if (!domains.every((d) => nonEmptyStr(d?.id) && nonEmptyStr(d?.label) && Number.isFinite(d?.weight))) {
          bad.push(`${p.id}: mỗi exam.domains[] cần id, label, weight`);
        }
        const sum = domains.reduce((a, d) => a + (d?.weight ?? 0), 0);
        if (sum !== 100) bad.push(`${p.id}: tổng exam.domains[].weight = ${sum}`);
      }
      for (const k of ["passPct", "durationMin"]) {
        if (!(Number.isFinite(p.exam[k]) && p.exam[k] > 0)) bad.push(`${p.id}: exam.${k} cần là số dương`);
      }
    }
    for (const key of ["practice-sessions", "practice-published"]) {
      if (!(`${key}:${p.id}` in EXPECTED.counts)) bad.push(`EXPECTED.counts thiếu "${key}:${p.id}"`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR2 — id buổi/kỹ năng/chặng/mock không trùng; mỗi buổi thuộc đúng một chặng", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const sessions = p.sessions ?? [];
    for (const [label, arr] of [["buổi", sessions], ["kỹ năng", p.skills ?? []],
                                ["chặng", p.stages ?? []], ["mock", p.mocks ?? []]]) {
      const dup = dupes(arr.map((x) => x.id));
      if (dup.length) bad.push(`${p.id}: id ${label} trùng: ${dup.join(", ")}`);
    }
    const ids = new Set(sessions.map((s) => s.id));
    const stageOf = new Map();
    for (const st of p.stages ?? []) {
      for (const sid of st.sessions ?? []) {
        if (!ids.has(sid)) bad.push(`${p.id}/${st.id}: buổi "${sid}" không tồn tại`);
        if (stageOf.has(sid)) bad.push(`${p.id}: buổi ${sid} nằm ở cả ${stageOf.get(sid)} và ${st.id}`);
        else stageOf.set(sid, st.id);
      }
    }
    for (const s of sessions) {
      if (RESERVED_SEGMENTS.includes(s.id)) bad.push(`${p.id}: id buổi "${s.id}" là đoạn route dành riêng`);
      if (!stageOf.has(s.id)) bad.push(`${p.id}: buổi ${s.id} không thuộc chặng nào`);
      else if (stageOf.get(s.id) !== s.stage) {
        bad.push(`${p.id}: buổi ${s.id} khai stage "${s.stage}" nhưng nằm trong ${stageOf.get(s.id)}`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR3 — tham chiếu của buổi trỏ tới thứ có thật; năng lực cùng domain với buổi", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const sessionIds = new Set((p.sessions ?? []).map((s) => s.id));
    const skillIds = new Set((p.skills ?? []).map((k) => k.id));
    const pieceIds = new Set((p.project?.pieces ?? []).map((x) => x.id));
    const domainIds = new Set((p.exam?.domains ?? []).map((d) => d.id));
    const comps = new Map((p.exam?.competencies ?? []).map((c) => [c.id, c]));
    for (const c of comps.values()) {
      if (!domainIds.has(c.domain)) bad.push(`${p.id}: năng lực ${c.id} có domain lạ "${c.domain}"`);
    }
    for (const s of p.sessions ?? []) {
      const at = `${p.id}/${s.id}`;
      for (const r of s.requires ?? []) if (!sessionIds.has(r)) bad.push(`${at}: requires "${r}" không tồn tại`);
      if (s.domain && !domainIds.has(s.domain)) bad.push(`${at}: domain "${s.domain}" không tồn tại`);
      if (!s.domain && (s.competencies ?? []).length) bad.push(`${at}: domain rỗng nhưng có competencies`);
      for (const cid of s.competencies ?? []) {
        const c = comps.get(cid);
        if (!c) bad.push(`${at}: năng lực "${cid}" không tồn tại`);
        else if (s.domain && c.domain !== s.domain) bad.push(`${at}: năng lực ${cid} thuộc ${c.domain}, buổi thuộc ${s.domain}`);
      }
      for (const x of s.pieces ?? []) if (!pieceIds.has(x)) bad.push(`${at}: mảnh project "${x}" không tồn tại`);
      for (const k of s.skills ?? []) if (!skillIds.has(k.skill)) bad.push(`${at}: kỹ năng "${k.skill}" không tồn tại`);
      for (const k of s.uses ?? []) if (!skillIds.has(k)) bad.push(`${at}: uses "${k}" không tồn tại`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR4 — requires chỉ trỏ tới buổi đứng trước (không vòng)", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const idx = orderIndex(p);
    for (const s of p.sessions ?? []) {
      for (const r of s.requires ?? []) {
        if (idx.has(r) && idx.has(s.id) && idx.get(r) >= idx.get(s.id)) {
          bad.push(`${p.id}/${s.id}: requires "${r}" không đứng trước`);
        }
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR5 — kỹ năng học ở đúng một buổi, dùng lại sau đó; kind/area/ref hợp lệ", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const idx = orderIndex(p);
    const learnedAt = new Map();
    for (const s of orderedSessions(p)) {
      const mine = (s.skills ?? []).map((k) => k.skill);
      const dup = dupes(mine);
      if (dup.length) bad.push(`${p.id}/${s.id}: kỹ năng khai lặp: ${dup.join(", ")}`);
      const dupUse = dupes(s.uses ?? []);
      if (dupUse.length) bad.push(`${p.id}/${s.id}: uses lặp: ${dupUse.join(", ")}`);
      for (const k of new Set(mine)) {
        if (learnedAt.has(k)) bad.push(`${p.id}: kỹ năng ${k} được học ở cả ${learnedAt.get(k)} và ${s.id}`);
        else learnedAt.set(k, s.id);
      }
    }
    for (const s of orderedSessions(p)) {
      for (const k of s.uses ?? []) {
        const at = learnedAt.get(k);
        if (at === undefined) continue; // không được học ở đâu — báo ở dưới
        if (idx.get(at) >= idx.get(s.id)) bad.push(`${p.id}/${s.id}: uses "${k}" nhưng ${k} học ở ${at} (không đứng trước)`);
      }
    }
    // Mảng kỹ năng của chính chương trình: id duy nhất, có nhãn và tiền tố id dạng "abc-".
    const areas = Array.isArray(p.skillAreas) ? p.skillAreas : [];
    if (!areas.length && (p.skills ?? []).length) bad.push(`${p.id}: thiếu skillAreas (mảng { id, label, prefix })`);
    for (const a of areas) {
      if (!nonEmptyStr(a?.id) || !nonEmptyStr(a?.label) || !/^[a-z0-9]+-$/.test(a?.prefix ?? "")) {
        bad.push(`${p.id}: skillAreas cần id, label và prefix dạng "abc-" (${JSON.stringify(a)})`);
      }
    }
    const dupArea = dupes(areas.map((a) => a?.id));
    if (dupArea.length) bad.push(`${p.id}: skillAreas trùng id: ${dupArea.join(", ")}`);
    const dupPrefix = dupes(areas.map((a) => a?.prefix));
    if (dupPrefix.length) bad.push(`${p.id}: skillAreas trùng prefix: ${dupPrefix.join(", ")}`);
    const prefixOf = new Map(areas.map((a) => [a?.id, a?.prefix]));
    const refOk = (FIELDS[p.field]?.modules ?? []).includes("commands");
    for (const k of p.skills ?? []) {
      const at = `${p.id}/${k.id}`;
      if (!learnedAt.has(k.id)) bad.push(`${at}: không buổi nào dạy kỹ năng này`);
      if (!SKILL_KINDS.includes(k.kind)) bad.push(`${at}: kind "${k.kind}" lạ`);
      if (!prefixOf.has(k.area)) bad.push(`${at}: area "${k.area}" không có trong skillAreas của ${p.id}`);
      else if (!k.id.startsWith(prefixOf.get(k.area))) bad.push(`${at}: area ${k.area} cần tiền tố "${prefixOf.get(k.area)}"`);
      if (!nonEmptyStr(k.label)) bad.push(`${at}: label rỗng`);
      if (k.ref != null) {
        const ids = PRACTICE_REF_IDS[k.ref.type];
        if (!refOk) bad.push(`${at}: ref cần lĩnh vực "${p.field}" có module Thực hành nhanh (commands)`);
        else if (!ids) bad.push(`${at}: ref.type "${k.ref.type}" lạ`);
        else if (!ids.has(k.ref.id)) bad.push(`${at}: ref ${k.ref.type} "${k.ref.id}" không tồn tại`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR6 — mọi năng lực curriculum được phủ; mọi mảnh project hoàn thành ở đúng một buổi", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const covered = new Set((p.sessions ?? []).flatMap((s) => s.competencies ?? []));
    for (const c of p.exam?.competencies ?? []) {
      if (!covered.has(c.id)) bad.push(`${p.id}: năng lực ${c.id} không buổi nào phủ`);
    }
    for (const piece of p.project?.pieces ?? []) {
      const by = (p.sessions ?? []).filter((s) => (s.pieces ?? []).includes(piece.id)).map((s) => s.id);
      if (by.length !== 1) bad.push(`${p.id}: mảnh ${piece.id} hoàn thành ở ${by.length} buổi (${by.join(", ")})`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR7 — buổi khung có đủ trường bắt buộc", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    for (const s of p.sessions ?? []) {
      const at = `${p.id}/${s.id ?? "?"}`;
      const kind = sessionKind(s);
      if (!SESSION_KINDS.includes(kind)) { bad.push(`${at}: kind "${kind}" lạ`); continue; }
      if (kind === "borrow") continue; // buổi mượn: PR13 kiểm
      for (const k of ["id", "stage", "title", ...(isLabless(p) ? [] : ["stateIn", "stateOut"])]) {
        if (!nonEmptyStr(s[k])) bad.push(`${at}: thiếu ${k}`);
      }
      if (!("domain" in s)) bad.push(`${at}: thiếu domain (null nếu ngoài đề thi)`);
      for (const k of ["competencies", "requires", "uses", "pieces", "skills"]) {
        if (!Array.isArray(s[k])) bad.push(`${at}: ${k} phải là mảng`);
      }
      if (!["skeleton", "published"].includes(s.status)) bad.push(`${at}: status "${s.status}" lạ`);
      if (!strList(s.goals, 1)) bad.push(`${at}: goals cần ≥1 chuỗi không rỗng`);
      if (!(s.skills ?? []).every((k) => nonEmptyStr(k?.skill) && nonEmptyStr(k?.level))) {
        bad.push(`${at}: mỗi skills[] cần skill + level`);
      }
      if (kind === "lesson") {
        if (!Number.isInteger(s.durationMin) || s.durationMin < 60 || s.durationMin > 90) {
          bad.push(`${at}: durationMin=${s.durationMin} ngoài 60–90`);
        }
        if ((s.skills ?? []).length < 2) bad.push(`${at}: cần ≥2 kỹ năng học mới`);
      } else if (!Number.isInteger(s.durationMin) || s.durationMin <= 0) {
        bad.push(`${at}: durationMin=${s.durationMin} không hợp lệ`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR8 — buổi đã phát hành có đủ nội dung; link #/docs, #/roadmap trong buổi tồn tại", () => {
  const bad = [];
  const docIds = new Set(docs.map((d) => d.id));
  const itemsOf = new Map(tracks.map((t) => [t.id, new Set(t.weeks.flatMap((w) => w.items.map((i) => i.id)))]));
  for (const p of PROGRAMS) {
    bad.push(...programShapeProblems(p));
    for (const s of p.sessions ?? []) {
      const at = `${p.id}/${s.id}`;
      if (s.kind === "borrow") continue; // buổi mượn: nội dung ở chương trình nguồn, PR13 kiểm
      bad.push(...sessionContentProblems(p, s));
      // Link nội bộ: quét toàn bộ buổi (refs, markdown, lời giải…), buổi khung cũng vậy.
      const text = JSON.stringify(s);
      for (const m of text.matchAll(/#\/docs\/([A-Za-z0-9_-]+)/g)) {
        if (!docIds.has(m[1])) bad.push(`${at}: #/docs/${m[1]} không tồn tại`);
      }
      for (const m of text.matchAll(/#\/roadmap\/([A-Za-z0-9_-]+)(?:\/([A-Za-z0-9_-]+))?/g)) {
        const items = itemsOf.get(m[1]);
        if (!items) bad.push(`${at}: #/roadmap/${m[1]} không có track`);
        else if (m[2] && !items.has(m[2])) bad.push(`${at}: #/roadmap/${m[1]}/${m[2]} không có mục`);
      }
      if (!isPublished(s)) continue;
      if (!nonEmptyStr(s.mindset)) bad.push(`${at}: thiếu mindset`);
      const refs = s.refs ?? [];
      if (!refs.every((r) => nonEmptyStr(r?.label) && nonEmptyStr(r?.href))) bad.push(`${at}: refs cần label + href`);
      if (!refs.some((r) => String(r?.href ?? "").startsWith("#/"))) bad.push(`${at}: refs cần ≥1 link trong app (#/…)`);
      const tasks = s.tasks ?? [];
      if (tasks.length < 3 || !tasks.every((t) => nonEmptyStr(t?.id) && nonEmptyStr(t?.text))) bad.push(`${at}: tasks cần ≥3 mục có id + text`);
      const dupTask = dupes(tasks.map((t) => t?.id));
      if (dupTask.length) bad.push(`${at}: id nhiệm vụ trùng: ${dupTask.join(", ")}`);
      if (!strList(s.hints, 2)) bad.push(`${at}: hints cần ≥2`);
      if (!nonEmptyStr(s.solution)) bad.push(`${at}: thiếu solution`);
      if (!strList(s.tips, 2)) bad.push(`${at}: tips cần ≥2`);
      const outcomeKeys = ["md", ...(isLabless(p) ? [] : ["verifyOutput"]), ...(p.project?.pieces?.length ? ["projectDelta"] : [])];
      for (const k of outcomeKeys) {
        if (!nonEmptyStr(s.outcome?.[k])) bad.push(`${at}: thiếu outcome.${k}`);
      }
      const review = s.review ?? [];
      if (review.length < 3 || review.length > 5 || !review.every((r) => nonEmptyStr(r?.q) && nonEmptyStr(r?.a))) {
        bad.push(`${at}: review cần 3–5 câu có q + a`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR9 — số buổi theo domain lệch ≤ 8 điểm % so với tỷ trọng đề", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const withDomain = (p.sessions ?? []).filter((s) => s.domain);
    if (!withDomain.length) continue;
    for (const d of p.exam?.domains ?? []) {
      const share = (withDomain.filter((s) => s.domain === d.id).length * 100) / withDomain.length;
      if (Math.abs(share - d.weight) > 8) bad.push(`${p.id}: ${d.id} ${share.toFixed(1)}% buổi, đề ${d.weight}%`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR10 — đề mock: id câu không trùng, domain hợp lệ, trọng số lệch ≤ 5 điểm %", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    const domains = p.exam?.domains ?? [];
    const domainIds = new Set(domains.map((d) => d.id));
    if ((p.mocks ?? []).length && !hasExam(p)) bad.push(`${p.id}: có đề mock nhưng không có exam.domains để chấm`);
    for (const m of p.mocks ?? []) {
      const at = `${p.id}/${m.id}`;
      const qs = m.questions ?? [];
      const dup = dupes(qs.map((q) => q.id));
      if (dup.length) bad.push(`${at}: id câu trùng: ${dup.join(", ")}`);
      for (const q of qs) if (!domainIds.has(q.domain)) bad.push(`${at}/${q.id}: domain "${q.domain}" lạ`);
      const total = qs.reduce((a, q) => a + (q.weight ?? 0), 0);
      if (!total) { bad.push(`${at}: tổng weight = 0`); continue; }
      for (const d of domains) {
        const share = (qs.filter((q) => q.domain === d.id).reduce((a, q) => a + q.weight, 0) * 100) / total;
        if (Math.abs(share - d.weight) > 5) bad.push(`${at}: ${d.id} ${share.toFixed(1)}%, đề ${d.weight}%`);
      }
    }
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR11 — thư mục lab khớp dữ liệu (ORDER, script buổi đã phát hành, mock, mốc, lỗi gây có chủ ý)", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    if (isLabless(p)) continue; // chương trình chỉ có nội dung: PR15 canh việc không còn nhắc lab
    const dir = join(LABS, p.id);
    const orderFile = join(dir, "sessions", "ORDER");
    const own = orderedSessions(p).filter((s) => s.kind !== "borrow");
    const want = own.map((s) => s.id);
    if (!existsSync(orderFile)) {
      bad.push(`thiếu labs/${p.id}/sessions/ORDER`);
    } else {
      const got = readFileSync(orderFile, "utf8").split("\n").map((l) => l.trim())
        .filter((l) => l && !l.startsWith("#"));
      if (got.join(" ") !== want.join(" ")) {
        const at = want.findIndex((id, k) => got[k] !== id);
        const i = at < 0 ? want.length : at; // chỉ lệch độ dài: ORDER thừa dòng ở cuối
        bad.push(`labs/${p.id}/sessions/ORDER lệch thứ tự chặng từ vị trí ${i + 1} ` +
          `(ORDER "${got[i] ?? "∅"}", dữ liệu "${want[i] ?? "∅"}"; ${got.length} vs ${want.length} dòng)`);
      }
    }
    const published = new Set(own.filter(isPublished).map((s) => s.id));
    for (const id of published) {
      bad.push(...sessionLabProblems(p, id, (rel) => existsSync(join(LABS, "..", rel))));
    }
    const sdir = join(dir, "sessions");
    if (existsSync(sdir)) {
      for (const e of readdirSync(sdir, { withFileTypes: true })) {
        if (e.isDirectory() && !published.has(e.name)) {
          bad.push(`labs/${p.id}/sessions/${e.name} không phải buổi đã phát hành`);
        }
      }
    }
    const mockIds = new Set((p.mocks ?? []).map((m) => m.id));
    for (const m of p.mocks ?? []) {
      for (const f of ["setup.sh", "score.sh"]) {
        if (!existsSync(join(dir, "mocks", m.id, f))) bad.push(`thiếu labs/${p.id}/mocks/${m.id}/${f}`);
      }
      // score.sh khai bảng TABLE="qN:domain:max …" (mocks/m1/files/scorelib.sh): phải trùng id, domain, weight của đề.
      const score = join(dir, "mocks", m.id, "score.sh");
      const table = existsSync(score) ? /^TABLE="([^"]*)"/m.exec(readFileSync(score, "utf8")) : null;
      if (table) {
        const got = table[1].split(/\s+/).filter(Boolean).join(" ");
        const want = (m.questions ?? []).map((q) => `${q.id}:${q.domain}:${q.weight}`).join(" ");
        if (got !== want) bad.push(`labs/${p.id}/mocks/${m.id}/score.sh: TABLE lệch câu/domain/weight của mocks.js`);
      } else if (existsSync(score) && (m.questions ?? []).length > 0) {
        bad.push(`labs/${p.id}/mocks/${m.id}/score.sh: thiếu dòng TABLE="qN:domain:max …" (đề có câu hỏi)`);
      }
    }
    // Chiều ngược lại: thư mục đề mock không có trong mocks.js.
    const mdir = join(dir, "mocks");
    if (existsSync(mdir)) {
      for (const e of readdirSync(mdir, { withFileTypes: true })) {
        if (e.isDirectory() && !mockIds.has(e.name)) bad.push(`labs/${p.id}/mocks/${e.name} không có trong mocks.js`);
      }
    }
    // milestones: mỗi dòng "<id buổi> <tên snapshot>", buổi phải là buổi đã phát hành (có script) trong ORDER.
    const msFile = join(dir, "milestones");
    if (existsSync(msFile)) {
      for (const { sid, name } of parseMilestones(readFileSync(msFile, "utf8"))) {
        const at = `labs/${p.id}/milestones: ${sid}`;
        if (!want.includes(sid)) bad.push(`${at}: buổi "${sid}" không có trong thứ tự chặng`);
        else if (!published.has(sid)) bad.push(`${at}: buổi "${sid}" chưa phát hành, mốc không bao giờ được chụp`);
        if (!/^[a-z0-9-]+$/.test(name ?? "")) bad.push(`${at}: tên snapshot "${name ?? ""}" không hợp lệ`);
      }
    }
    // lab_break <id> trong script, và "./labs/lab break <p> <id>" trong dữ liệu buổi, phải có breaks/<id>/run.sh.
    const breakRefs = new Map(); // id → nơi nhắc tới
    const scan = (d, rel) => {
      if (!existsSync(d)) return;
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const full = join(d, e.name);
        if (e.isDirectory()) { if (e.name !== "files") scan(full, `${rel}/${e.name}`); continue; }
        if (!e.name.endsWith(".sh")) continue;
        for (const m of readFileSync(full, "utf8").matchAll(/^\s*lab_break\s+([^\s;&|]+)/gm)) breakRefs.set(m[1], `${rel}/${e.name}`);
      }
    };
    scan(join(dir, "sessions"), `labs/${p.id}/sessions`);
    scan(join(dir, "mocks"), `labs/${p.id}/mocks`);
    const dataText = JSON.stringify(p.sessions ?? []);
    for (const m of dataText.matchAll(new RegExp(`lab break ${p.id} ([a-z0-9_-]+)`, "g"))) breakRefs.set(m[1], `dữ liệu buổi của ${p.id}`);
    for (const [id, where] of breakRefs) {
      if (!existsSync(join(dir, "breaks", id, "run.sh"))) bad.push(`${where}: lỗi "${id}" không có labs/${p.id}/breaks/${id}/run.sh`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

const milestonesOf = (id) => {
  const f = join(LABS, id, "milestones");
  return existsSync(f) ? parseMilestones(readFileSync(f, "utf8")) : [];
};
const PROGRAMS_BY_ID = new Map(PROGRAMS.map((p) => [p.id, p]));

await check("PR13 — buổi mượn: nguồn, id, thứ tự, an toàn restore theo mốc nguồn", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    bad.push(...borrowProblems(p, PROGRAMS_BY_ID, (id) => milestonesOf(id).map((m) => m.sid)));
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR14 — trạng thái gốc (env.base): nguồn, VM, mốc, LAB_BASE", () => {
  const bad = [];
  for (const p of PROGRAMS) {
    if (!p.env?.base) continue;
    const envFile = join(LABS, p.id, "env.sh");
    bad.push(...baseProblems(p, PROGRAMS_BY_ID, milestonesOf, existsSync(envFile) ? readFileSync(envFile, "utf8") : null));
  }
  expect(!bad.length, bad.join("; "));
});

await check("PR15 — chương trình env.tool none không nhắc ./labs/lab trong buổi, mock, chặng, project", () => {
  const bad = [];
  for (const p of PROGRAMS) bad.push(...labReferenceProblems(p));
  expect(!bad.length, bad.join("; "));
});

// Phần chung của module Thực hành không được biết tới chương trình cụ thể nào
// (spec A5) — mọi thứ riêng của một chương trình nằm trong data/practice/<id>/.
await check("PR12 — lib/practice.js và views/practice.js không nhắc tên chương trình", () => {
  const bad = [];
  for (const rel of ["js/lib/practice.js", "js/views/practice.js"]) {
    const full = join(WEBAPP, rel);
    if (!existsSync(full)) continue;
    const text = readFileSync(full, "utf8");
    for (const word of ["cka", "kubernetes", "ssia", "spring"]) {
      if (new RegExp(word, "i").test(text)) bad.push(`${rel} chứa "${word}"`);
    }
  }
  expect(!bad.length, bad.join("; "));
});

// Roadmap theo mục tiêu (#/goals): id không trùng, node nào cũng có câu hỏi tự kiểm và
// ít nhất một việc để làm, mọi tài liệu / tuần / buổi thực hành được trỏ tới đều tồn tại.
await check("G1–G3 — roadmap mục tiêu: hình dạng, câu hỏi tự kiểm, tham chiếu tồn tại", async () => {
  const { GOALS } = await import("../js/data/goals.js");
  const { goalProblems } = await import("../js/lib/goals.js");
  const { allDocs, allTracks } = await import("../js/data/index.js");
  const bad = goalProblems(GOALS, { docs: allDocs, tracks: allTracks, programs: PROGRAMS, goals: GOALS });
  expect(GOALS.length >= 1, "không có roadmap mục tiêu nào");
  expect(!bad.length, bad.join("; "));
});

// Bảng kỳ vọng
// R1 — hàng đợi ôn (lib/review.js): mọi câu có id duy nhất và câu hỏi không rỗng, câu phỏng
// vấn có đáp án mẫu. Lĩnh vực nào có sách cũng phải có câu để ôn.
await check("R1 — hàng đợi ôn: id duy nhất, câu hỏi không rỗng, mọi lĩnh vực có sách đều có câu ôn", async () => {
  const { GOALS } = await import("../js/data/goals.js");
  const { buildItems, reviewProblems } = await import("../js/lib/review.js");
  const { allDocs, allTracks, allInterviews, allFlashcards } = await import("../js/data/index.js");
  const { LESSON_ANSWERS, GOAL_ANSWERS } = await import("../js/data/answers/index.js");
  const rctx = { goals: GOALS, tracks: allTracks, interviews: allInterviews, flashcards: allFlashcards, docs: allDocs,
    answers: { lesson: LESSON_ANSWERS, goal: GOAL_ANSWERS } };
  const bad = reviewProblems(rctx);
  const withItems = new Set([...buildItems(rctx).values()].map((i) => i.field));
  for (const [id, f] of Object.entries(FIELD_DEFS)) {
    if (f.unit && !withItems.has(id)) bad.push(`lĩnh vực "${id}" không có câu nào trong hàng đợi ôn`);
  }
  expect(!bad.length, bad.slice(0, 12).join("; "));
});

// R2 — đáp án mẫu (data/answers/): mọi câu tự kiểm của bài học và mọi nút roadmap trong hàng ôn đều có
// đáp án; đáp án là một đoạn liền 200–900 ký tự chỉ dùng markdown nội dòng, kèm 2–4 "ý phải có".
await check("R2 — đáp án mẫu: đủ cho mọi câu tự kiểm, đúng dạng và độ dài", async () => {
  const { GOALS } = await import("../js/data/goals.js");
  const { missingAnswers } = await import("../js/lib/review.js");
  const { allDocs, allTracks, allInterviews, allFlashcards } = await import("../js/data/index.js");
  const { LESSON_ANSWERS, GOAL_ANSWERS } = await import("../js/data/answers/index.js");
  const bad = [];
  const missing = missingAnswers({ goals: GOALS, tracks: allTracks, interviews: allInterviews, flashcards: allFlashcards, docs: allDocs,
    answers: { lesson: LESSON_ANSWERS, goal: GOAL_ANSWERS } });
  if (missing.length) bad.push(`${missing.length} câu chưa có đáp án: ${missing.slice(0, 6).join(", ")}`);
  const odd = (s) => (s.match(/`/g) ?? []).length % 2 || (s.match(/\*\*/g) ?? []).length % 2;
  for (const [key, v] of [...Object.entries(LESSON_ANSWERS), ...Object.entries(GOAL_ANSWERS)]) {
    const a = v?.a ?? "", k = v?.k ?? [];
    if (a.length < 200 || a.length > 900) bad.push(`${key}: đáp án dài ${a.length} ký tự`);
    if (/[\n\r\t]|\]\(/.test(a) || a !== a.trim() || odd(a)) bad.push(`${key}: đáp án có xuống dòng, link hoặc lệch dấu markdown`);
    if (k.length < 2 || k.length > 4) bad.push(`${key}: cần 2–4 ý phải có, đang có ${k.length}`);
    for (const s of k) if (typeof s !== "string" || s.length < 12 || s.length > 170 || /[\n\r\t]|\]\(/.test(s) || odd(s)) bad.push(`${key}: ý phải có sai dạng "${String(s).slice(0, 30)}"`);
  }
  expect(!bad.length, bad.slice(0, 12).join("; "));
});

// B1–B3 — ngân hàng đề (scripts/bank/ → js/data/bank/). Câu hỏi soạn ở tệp nguồn dễ đọc rồi dựng thành dữ liệu;
// ba bất biến giữ cho (1) nguồn đúng dạng, (2) dữ liệu đã dựng không lệch nguồn, (3) mọi tính năng luyện tập
// (bộ đề hằng ngày, đề thi thử, thử thách) luôn rút được câu ở cả ba kỳ thi.
const BANK_EXPECTED = { ckad: 202, cka: 180, cks: 150 };
const { buildBank, OUT: BANK_OUT } = await import("./build-bank.mjs");
const bankBuilt = buildBank();

await check("B1 — ngân hàng đề: tệp nguồn đúng dạng (id, mức, thời gian, lời giải có mã, bẫy, link tra cứu)", () => {
  expect(!bankBuilt.errors.length, `${bankBuilt.errors.length} lỗi: ${bankBuilt.errors.slice(0, 8).join("; ")}`);
});

await check("B2 — ngân hàng đề: dữ liệu js/data/bank/ khớp tệp nguồn (chạy lại build-bank.mjs nếu lệch)", () => {
  const stale = [];
  for (const [name, text] of Object.entries(bankBuilt.files)) {
    const path = join(BANK_OUT, name);
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) stale.push(name);
  }
  expect(!stale.length, `lệch nguồn: ${stale.join(", ")}`);
});

await check("B3 — ngân hàng đề: đủ số câu, phủ mọi năng lực theo tỷ trọng, chủ đề và mọi cách luyện đều rút được câu", async () => {
  const { BANK_CERTS } = await import("../js/data/bank/certs.js");
  const { BANK_COUNTS, loadBank } = await import("../js/data/bank/index.js");
  const Bank = await import("../js/lib/bank.js");
  const bad = [];
  const docIds = new Set(docs.map((d) => d.id));
  const seenIds = new Set();
  if (BANK_CERTS.map((c) => c.id).sort().join() !== Object.keys(BANK_EXPECTED).sort().join()) bad.push("danh sách kỳ thi lệch bảng kỳ vọng");
  for (const cert of BANK_CERTS) {
    const { exam, topics } = cert;
    const tasks = await loadBank(cert.id);
    const tag = cert.id;
    if (tasks.length !== BANK_EXPECTED[cert.id]) bad.push(`${tag}: ${tasks.length} câu, kỳ vọng ${BANK_EXPECTED[cert.id]}`);
    if (BANK_COUNTS[cert.id]?.total !== tasks.length) bad.push(`${tag}: BANK_COUNTS lệch số câu thật`);
    if (exam.domains.reduce((a, d) => a + d.weight, 0) !== 100) bad.push(`${tag}: tỷ trọng domain không cộng thành 100`);
    const compDomain = new Map(exam.competencies.map((c) => [c.id, c.domain]));
    const perComp = new Map(), perDomain = new Map();
    for (const t of tasks) {
      if (seenIds.has(t.id)) bad.push(`trùng id ${t.id}`);
      seenIds.add(t.id);
      if (!t.id.startsWith(`${cert.id}-${t.comp}-`)) bad.push(`${t.id}: id không khớp kỳ thi/năng lực`);
      if (compDomain.get(t.comp) !== t.domain) bad.push(`${t.id}: domain "${t.domain}" không khớp năng lực "${t.comp}"`);
      for (const r of t.refs ?? []) if (!docIds.has(r)) bad.push(`${t.id}: refs trỏ tài liệu không tồn tại "${r}"`);
      perComp.set(t.comp, (perComp.get(t.comp) ?? 0) + 1);
      perDomain.set(t.domain, (perDomain.get(t.domain) ?? 0) + 1);
    }
    for (const c of exam.competencies) if ((perComp.get(c.id) ?? 0) < 3) bad.push(`${tag}: năng lực ${c.id} chỉ có ${perComp.get(c.id) ?? 0} câu (cần ≥ 3)`);
    // Số câu mỗi domain lệch tỷ trọng curriculum không quá 2 điểm phần trăm.
    for (const d of exam.domains) {
      const share = ((perDomain.get(d.id) ?? 0) / tasks.length) * 100;
      if (Math.abs(share - d.weight) > 2) bad.push(`${tag}: domain ${d.id} chiếm ${share.toFixed(1)}% số câu, curriculum ${d.weight}%`);
    }
    for (const lv of [1, 2, 3]) if (tasks.filter((t) => t.level === lv).length < 15) bad.push(`${tag}: mức ${lv} có dưới 15 câu`);
    // Mỗi năng lực thuộc đúng một chủ đề thử thách.
    const inTopics = topics.flatMap((tp) => tp.comps);
    if (dupes(inTopics).length) bad.push(`${tag}: năng lực nằm ở nhiều chủ đề: ${dupes(inTopics).join(", ")}`);
    for (const c of exam.competencies) if (!inTopics.includes(c.id)) bad.push(`${tag}: năng lực ${c.id} không thuộc chủ đề nào`);
    for (const id of inTopics) if (!compDomain.has(id)) bad.push(`${tag}: chủ đề nhắc năng lực lạ ${id}`);
    if (dupes([...topics.map((tp) => tp.id), ...Bank.SPECIALS.map((x) => x.id)]).length) bad.push(`${tag}: id thử thách trùng`);

    // Các cách luyện phải rút được đủ câu trên người học mới tinh.
    // Đề thi thử: đủ câu, đúng số câu mỗi domain, tổng 100 điểm và vừa thời gian làm bài, với 40 mã đề bất kỳ.
    for (const size of Bank.EXAM_SIZES) {
      const perDom = Bank.allocate(size.n, exam.domains);
      for (let i = 0; i < 40; i++) {
        const e = Bank.composeExam({ tasks, exam, n: size.n, minutes: size.minutes, seed: `CHECK${i}` });
        const picked = e.ids.map((id) => tasks.find((t) => t.id === id));
        const points = Object.values(e.weights).reduce((a, x) => a + x, 0);
        const minutes = picked.reduce((a, t) => a + t.minutes, 0);
        const where = `${tag}: đề ${size.id} mã CHECK${i}`;
        if (e.ids.length !== size.n || new Set(e.ids).size !== size.n || points !== 100) bad.push(`${where} ra ${e.ids.length} câu, ${points} điểm`);
        for (const d of exam.domains) if (picked.filter((t) => t.domain === d.id).length !== perDom[d.id]) bad.push(`${where} lệch số câu domain ${d.id}`);
        if (minutes > size.minutes || minutes < size.minutes * 0.8) bad.push(`${where} cần ${minutes} phút mục tiêu cho ${size.minutes} phút làm bài`);
      }
    }
    for (const n of Bank.DAILY_SIZES) {
      const ids = Bank.pickDaily({ tasks, stats: {}, exam, n, seed: "check" });
      if (ids.length !== n || new Set(ids).size !== n) bad.push(`${tag}: bộ đề hằng ngày ${n} câu ra ${ids.length}`);
    }
    for (const ch of Bank.challengeList({ tasks, stats: {}, topics })) {
      if (ch.id === "retry") continue; // cần có câu làm hỏng trước
      const ids = Bank.pickChallenge({ tasks, stats: {}, challenge: ch, topics, seed: "check" });
      if (ch.n < 4 || ids.length !== ch.n) bad.push(`${tag}: thử thách ${ch.id} rút được ${ids.length}/${ch.n} câu`);
      const need = ids.reduce((a, id) => a + tasks.find((t) => t.id === id).minutes, 0);
      if (ch.minutes < need * 0.6) bad.push(`${tag}: thử thách ${ch.id} cho ${ch.minutes} phút, câu rút ra cần ${need} phút`);
    }
  }

  // Ngân hàng đề là một phần của module Thực hành: mọi link tới một câu (#/practice/<kỳ thi>/bank/t/<id>) phải
  // trỏ câu có thật, bảng id của 22 lab cũ cũng vậy, và không còn link nào tới module Labs đã bỏ.
  const { LEGACY_LABS } = await import("../js/data/bank/legacy.js");
  if (Object.keys(LEGACY_LABS).length !== 22) bad.push(`LEGACY_LABS có ${Object.keys(LEGACY_LABS).length} mục, kỳ vọng 22`);
  for (const [lab, id] of Object.entries(LEGACY_LABS)) if (!seenIds.has(id)) bad.push(`LEGACY_LABS: ${lab} trỏ câu không tồn tại ${id}`);
  const certIds = new Set(BANK_CERTS.map((c) => c.id));
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".js") ? [join(dir, e.name)] : []));
  for (const file of walk(join(WEBAPP, "js"))) {
    const rel = file.slice(WEBAPP.length + 1);
    if (rel.startsWith("js/data/bank/")) continue;
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(/#\/practice\/([a-z0-9-]+)\/bank\/t\/([a-z0-9-]+)/g)) {
      if (!certIds.has(m[1]) || !seenIds.has(m[2]) || !m[2].startsWith(`${m[1]}-`)) bad.push(`${rel}: link tới câu không tồn tại ${m[0]}`);
    }
    for (const m of text.matchAll(/#\/practice\/([a-z0-9-]+)\/bank\b/g)) {
      if (!certIds.has(m[1])) bad.push(`${rel}: link ngân hàng đề của kỳ thi lạ ${m[0]}`);
    }
    if (rel !== "js/app.js" && /#\/labs\b|["`]#\/bank\b/.test(text)) bad.push(`${rel}: còn link tới #/labs hoặc #/bank (đã gộp vào #/practice/<kỳ thi>/bank)`);
  }
  expect(!bad.length, bad.slice(0, 12).join("; "));
});

await check("Số lượng bản ghi khớp bảng kỳ vọng", () => {
  const actual = {};
  for (const f of new Set([...docs, ...flashcards, ...questions, ...interviews].map(fieldOf))) {
    actual[`docs:${f}`] = docs.filter((d) => fieldOf(d) === f).length;
    actual[`flashcards:${f}`] = flashcards.filter((c) => fieldOf(c) === f).length;
    actual[`questions:${f}`] = questions.filter((q) => fieldOf(q) === f).length;
    actual[`interview:${f}`] = interviews.filter((q) => fieldOf(q) === f).length;
  }
  for (const t of tracks) {
    const f = fieldOf(t);
    actual[`roadmap-items:${f}`] =
      (actual[`roadmap-items:${f}`] ?? 0) + t.weeks.flatMap((w) => w.items).length;
  }
  for (const m of matrices) {
    const f = fieldOf(m);
    actual[`matrix-modules:${f}`] = (actual[`matrix-modules:${f}`] ?? 0) + m.modules.length;
    actual[`matrix-topics:${f}`] =
      (actual[`matrix-topics:${f}`] ?? 0) + m.modules.flatMap((x) => x.topics).length;
    actual[`matrix-criteria:${f}`] = (actual[`matrix-criteria:${f}`] ?? 0)
      + m.modules.flatMap((x) => x.topics).flatMap((t) => t.checklist).length;
  }
  for (const p of PROGRAMS) {
    actual[`practice-sessions:${p.id}`] = (p.sessions ?? []).length;
    actual[`practice-published:${p.id}`] = (p.sessions ?? []).filter(isPublished).length;
  }
  const bad = Object.entries(EXPECTED.counts)
    .filter(([k, v]) => (actual[k] ?? 0) !== v)
    .map(([k, v]) => `${k}: kỳ vọng ${v}, thực tế ${actual[k] ?? 0}`);
  expect(!bad.length, bad.join("; "));
});

// ---- Kết luận ----
const passed = checked - failures.length - skipped;
const skipNote = skipped ? `, ${skipped} bỏ qua (chưa chạy build-content.sh)` : "";
console.log(`\n${passed}/${checked} bất biến đạt${skipNote}`);
if (failures.length) {
  console.error(`\n${failures.length} lỗi:\n` + failures.map((f) => `  - ${f}`).join("\n"));
  process.exit(1);
}
console.log("Dữ liệu hợp lệ.");
