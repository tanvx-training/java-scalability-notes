// Quy tắc dữ liệu của chương trình Thực hành, tách khỏi check-data.mjs để test được.
// Mọi hàm thuần: nhận dữ liệu (và hàm existsFn nếu cần), trả mảng thông báo lỗi tiếng Việt.
import { findSession, hasExam, isPublished, orderedSessions, restoreHint } from "../js/lib/practice.js";

const nonEmptyStr = (v) => typeof v === "string" && v.trim().length > 0;
const strList = (v, n) => Array.isArray(v) && v.length >= n && v.every(nonEmptyStr);
const isObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);

export const ENV_TOOLS = ["multipass", "local", "none"];
// "none": chương trình chỉ có nội dung, không gắn lab (không VM, không lệnh, không script).
export const isLabless = (p) => p?.env?.tool === "none";
export const TASK_KINDS = ["dissect"];

// Hình dạng các trường cấp chương trình: env.tool, labels, book, rules.
export function programShapeProblems(p) {
  const bad = [];
  const at = p.id;
  const tool = p.env?.tool;
  if (tool !== undefined && !ENV_TOOLS.includes(tool)) bad.push(`${at}: env.tool "${tool}" lạ (${ENV_TOOLS.join(" | ")})`);
  if (p.labels !== undefined) {
    if (!isObj(p.labels)) bad.push(`${at}: labels phải là object`);
    else for (const k of Object.keys(p.labels)) {
      if (!["workBlock", "startStep"].includes(k)) bad.push(`${at}: labels.${k} lạ`);
      else if (!nonEmptyStr(p.labels[k])) bad.push(`${at}: labels.${k} phải là chuỗi không rỗng`);
    }
  }
  if (p.book !== undefined) {
    if (!isObj(p.book) || !nonEmptyStr(p.book.label) || !nonEmptyStr(p.book.docPrefix)) bad.push(`${at}: book cần label + docPrefix`);
  }
  if (p.rules !== undefined) {
    if (!isObj(p.rules)) bad.push(`${at}: rules phải là object`);
    else for (const [k, v] of Object.entries(p.rules)) {
      if (!["diagram", "dissect"].includes(k)) bad.push(`${at}: rules.${k} lạ`);
      else if (typeof v !== "boolean") bad.push(`${at}: rules.${k} phải là true/false`);
    }
  }
  return bad;
}

// Quy tắc nội dung của một buổi (ngoài các quy tắc sẵn có của PR8).
export function sessionContentProblems(p, s) {
  const bad = [];
  const at = `${p.id}/${s.id}`;
  for (const t of s.tasks ?? []) {
    if (t?.kind !== undefined && !TASK_KINDS.includes(t.kind)) bad.push(`${at}: tasks[${t.id}].kind "${t.kind}" lạ`);
  }
  if (s.bookDiff !== undefined) {
    const ok = Array.isArray(s.bookDiff) && s.bookDiff.every((d) => nonEmptyStr(d?.book) && nonEmptyStr(d?.now) && nonEmptyStr(d?.why));
    if (!ok) bad.push(`${at}: bookDiff cần mảng { book, now, why } đều không rỗng`);
  }
  if (!isPublished(s)) return bad;

  const practice = s.exam ?? s.work;
  if (!hasExam(p)) {
    if (!strList(s.work?.patterns, 1)) bad.push(`${at}: work.patterns cần ≥1`);
    if (!(Number.isFinite(s.work?.timeTargetMin) && s.work.timeTargetMin > 0)) bad.push(`${at}: thiếu work.timeTargetMin`);
  } else {
    if (s.domain && !strList(practice?.patterns, 1)) bad.push(`${at}: exam.patterns cần ≥1`);
    if (!(Number.isFinite(s.exam?.timeTargetMin) && s.exam.timeTargetMin > 0)) bad.push(`${at}: thiếu exam.timeTargetMin`);
  }
  if (p.book) {
    const prefix = `#/docs/${p.book.docPrefix}`;
    if (!(s.refs ?? []).some((r) => String(r?.href ?? "").startsWith(prefix))) bad.push(`${at}: refs cần ≥1 link ${prefix}…`);
  }
  if (p.rules?.diagram && !/```mermaid/.test(String(s.mindset ?? ""))) bad.push(`${at}: mindset cần một khối \`\`\`mermaid`);
  if (p.rules?.dissect && !(s.tasks ?? []).some((t) => t?.kind === "dissect")) bad.push(`${at}: cần ≥1 nhiệm vụ kind "dissect"`);
  return bad;
}

// Tệp/thư mục bắt buộc của một buổi đã phát hành trong labs/<p>/sessions/<id>/ theo driver.
// existsFn(tương đối) → boolean. Trả lỗi dạng đường dẫn thiếu.
export function sessionLabProblems(p, id, existsFn) {
  const bad = [];
  if (isLabless(p)) return bad;
  const rel = (f) => `labs/${p.id}/sessions/${id}/${f}`;
  const has = (f) => existsFn(rel(f));
  if (p.env?.tool === "local") {
    if (!has("verify.sh")) bad.push(`thiếu ${rel("verify.sh")}`);
    if (!has("solution") && !has("apply.sh")) bad.push(`thiếu ${rel("solution")}/ hoặc ${rel("apply.sh")}`);
  } else {
    for (const f of ["verify.sh", "apply.sh"]) if (!has(f)) bad.push(`thiếu ${rel(f)}`);
  }
  return bad;
}

// Tệp milestones: mỗi dòng "<id buổi> <tên snapshot>"; bỏ dòng trống và dòng bắt đầu bằng #.
export function parseMilestones(text) {
  const out = [];
  for (const raw of String(text ?? "").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [sid, name] = line.split(/\s+/);
    out.push({ sid, name });
  }
  return out;
}

// Luật buổi mượn (PR13). p và programsById là chương trình đã qua resolveBorrows.
// milestoneSidsOf(programId) -> id các buổi có mốc trong labs/<id>/milestones.
export function borrowProblems(p, programsById, milestoneSidsOf) {
  const bad = [];
  const sources = new Set();
  const lastIdx = new Map(); // nguồn → vị trí (theo nguồn) của buổi mượn trước đó
  for (const s of orderedSessions(p)) {
    if (!s.borrow) continue;
    const at = `${p.id}/${s.id}`;
    const { program: sp, session: ss } = s.borrow;
    const src = programsById.get(sp);
    if (!src || sp === p.id) { bad.push(`${at}: nguồn mượn "${sp}" không có hoặc trùng chính chương trình`); continue; }
    sources.add(sp);
    const from = findSession(src, ss);
    if (!from) bad.push(`${at}: buổi nguồn ${sp}/${ss} không tồn tại`);
    else if (from.kind === "mock") bad.push(`${at}: buổi nguồn ${sp}/${ss} là mock, không mượn được`);
    else if (from.borrow) bad.push(`${at}: buổi nguồn ${sp}/${ss} cũng là buổi mượn`);
    if (s.id !== `${sp}-${ss}`) bad.push(`${at}: id phải là "${sp}-${ss}"`);
    if (!nonEmptyStr(s.why)) bad.push(`${at}: thiếu why (lý do mượn)`);
    if (!("domain" in s)) bad.push(`${at}: thiếu khoá domain`);
    if (!Array.isArray(s.competencies)) bad.push(`${at}: competencies phải là mảng`);
    if (from) {
      const i = orderedSessions(src).findIndex((x) => x.id === ss);
      if (lastIdx.has(sp) && i <= lastIdx.get(sp)) bad.push(`${at}: buổi mượn không đi đúng thứ tự tăng của nguồn ${sp}`);
      lastIdx.set(sp, i);
    }
    const hint = isLabless(p) || isLabless(src) ? null : restoreHint(p, s, src);
    if (hint) {
      const order = orderedSessions(src).map((x) => x.id);
      const at2 = order.indexOf(hint.session);
      if (!milestoneSidsOf(sp).some((m) => order.indexOf(m) >= 0 && order.indexOf(m) <= at2)) {
        bad.push(`${at}: gợi ý restore ${hint.program} ${hint.session} nhưng nguồn không có mốc nào ở hoặc trước ${hint.session}`);
      }
    }
  }
  // An toàn restore (b): đường quay về nguồn qua mọi buổi nguồn không được mượn, kể cả mock.
  for (const sp of sources) {
    const src = programsById.get(sp);
    if (isLabless(p) || isLabless(src)) continue;
    const order = orderedSessions(src);
    const idx = (sid) => order.findIndex((x) => x.id === sid);
    const msIdx = milestoneSidsOf(sp).map(idx).filter((k) => k >= 0);
    const borrowed = new Set(orderedSessions(p).filter((s) => s.borrow && s.borrow.program === sp).map((s) => s.borrow.session));
    order.forEach((x, i) => {
      if (i === 0 || borrowed.has(x.id)) return;
      if (!msIdx.some((k) => k <= i - 1)) {
        bad.push(`${p.id}: quay về ${sp}/${x.id} cần mốc ở hoặc trước ${order[i - 1].id} nhưng nguồn không có`);
      }
    });
  }
  return bad;
}

// Luật trạng thái gốc (PR14), chỉ cho chương trình có env.base.
export function baseProblems(p, programsById, milestonesOf, envText) {
  const bad = [];
  const base = p.env && p.env.base;
  if (!base || isLabless(p)) return bad;
  const src = programsById.get(base.program);
  if (!src) return [`${p.id}: env.base trỏ chương trình "${base.program}" không có`];
  const from = findSession(src, base.session);
  if (!from) bad.push(`${p.id}: env.base trỏ buổi ${base.program}/${base.session} không có`);
  else if (!isPublished(from)) bad.push(`${p.id}: env.base trỏ buổi ${base.program}/${base.session} chưa phát hành`);
  if (from && isPublished(from)) {
    const order = orderedSessions(src).map((x) => x.id);
    const at = order.indexOf(base.session);
    if (!milestonesOf(src.id).some((m) => order.indexOf(m.sid) >= 0 && order.indexOf(m.sid) <= at)) {
      bad.push(`${p.id}: env.base ${base.program}/${base.session} nhưng ${src.id} không có mốc nào ở hoặc trước buổi đó, restore về trạng thái gốc không thể thành công`);
    }
  }
  const names = (q) => ((q.env && q.env.vms) || []).map((v) => v.name).join(" ");
  if (names(p) !== names(src)) bad.push(`${p.id}: env.vms phải giống ${src.id} (${names(src)})`);
  const srcNames = new Set(milestonesOf(src.id).map((m) => m.name));
  for (const m of milestonesOf(p.id)) {
    if (!m.name.startsWith(`${p.id}-`)) bad.push(`${p.id}: mốc "${m.name}" phải bắt đầu bằng "${p.id}-"`);
    if (srcNames.has(m.name)) bad.push(`${p.id}: mốc "${m.name}" trùng tên mốc của ${src.id}`);
  }
  const want = `LAB_BASE="${base.program} ${base.session}"`;
  if (!String(envText ?? "").split("\n").some((l) => l.trim() === want)) bad.push(`labs/${p.id}/env.sh: thiếu dòng ${want}`);
  return bad;
}

// PR15: chương trình `none` không được nhắc lệnh lab (./labs/lab …) trong dữ liệu buổi, đề mock, chặng và project.
// Mỗi buổi/đề một thông báo, kèm đường dẫn trường (vd. tasks[2].text) để dọn từng chỗ.
export function labReferenceProblems(p) {
  if (!isLabless(p)) return [];
  const RE = /labs\/lab\b/;
  const bad = [];
  const walk = (v, path, hits) => {
    if (typeof v === "string") { if (RE.test(v)) hits.push(path); }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`, hits));
    else if (isObj(v)) for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k, hits);
  };
  const scan = (items) => {
    for (const it of items ?? []) {
      const hits = [];
      walk(it, "", hits);
      if (hits.length) bad.push(`${p.id}/${it.id}: ${hits.length} chỗ nhắc ./labs/lab (${hits.join(", ")})`);
    }
  };
  scan(p.sessions);
  scan(p.mocks);
  scan(p.stages);
  scan(p.project ? [{ id: "project", ...p.project }] : []);
  return bad;
}
