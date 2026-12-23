// Ôn ngắt quãng dùng chung cho mọi lĩnh vực: thuật toán hẹn lịch, danh mục câu hỏi ôn
// (gom từ câu tự kiểm của bài học, câu hỏi của nút roadmap, câu phỏng vấn, flashcards),
// tự ghi danh theo tiến độ, hàng đợi đến hạn và mức độ nhớ.
//
// Hàm thuần nhận dữ liệu qua tham số để check-data và test dùng chung; phần cuối tệp
// mới chạm localStorage. View không import tệp này trực tiếp mà qua lib/review-app.js,
// nơi danh mục được dựng một lần từ dữ liệu thật của app.

import { store } from "./store.js";
import { dayKey, recordActivity } from "./activity.js";
import { lessonSections, lessonDocIds } from "./lesson.js";
import { nodeKey, allNodes } from "./goals.js";

export const DAY = 24 * 60 * 60 * 1000;
export const GRADES = ["again", "hard", "good", "easy"];
export const GRADE_TEXT = { again: "Lại", hard: "Khó", good: "Tốt", easy: "Dễ" };
export const KINDS = ["lesson", "goal", "card", "interview"];
export const KIND_TEXT = { lesson: "Tự kiểm bài học", goal: "Câu hỏi roadmap", card: "Flashcard", interview: "Câu phỏng vấn" };
export const LEVEL_TEXT = { fresh: "Còn nhớ", due: "Đến hạn ôn", fading: "Đang quên" };

const EASE0 = 3, EASE_MIN = 1.6, EASE_MAX = 3.6;
const FIRST = [2, 7];    // hai bước đầu của một câu mới: 2 ngày, 7 ngày; sau đó nhân với độ dễ (3 → 21, 63…)
const RELEARN = [1, 4];  // sau khi quên: 1 ngày, 4 ngày, rồi mới nhân tiếp
const MAX_INTERVAL = 365;
export const LEECH = 4;  // quên từng ấy lần thì coi là câu "hay quên"
// Roadmap theo tuần: câu tự kiểm được viết từ tiêu đề tuần, không đủ tốt để ôn ngắt quãng.
const SKIP_GOAL_KINDS = new Set(["Dự án", "Dài hạn"]);

// Hạn ôn tính theo ngày lịch (giờ địa phương): câu hẹn "sau 2 ngày" đến hạn từ đầu ngày đó,
// bất kể lần ôn trước rơi vào mấy giờ.
export const startOfDay = (now = Date.now()) => new Date(now).setHours(0, 0, 0, 0);
export const endOfDay = (now = Date.now()) => new Date(now).setHours(23, 59, 59, 999);
// Số ngày lịch từ hôm nay tới `ts` (0 = hôm nay, 1 = ngày mai; âm = đã qua).
export const daysUntil = (ts, now = Date.now()) => Math.floor((ts - startOfDay(now)) / DAY);

const clampEase = (x) => Math.min(EASE_MAX, Math.max(EASE_MIN, Math.round(x * 100) / 100));

// ---------- Thuật toán ----------

// entry: { reps, interval (ngày), due (epoch ms), ease, lapses, last, g, relearn?, auto?, off? }.
// Bản ghi flashcard cũ chỉ có { reps, interval, due }: các trường còn lại lấy mặc định.
export function schedule(entry, grade, now = Date.now()) {
  const e = { reps: 0, interval: 0, ease: EASE0, lapses: 0, ...entry };
  delete e.auto;
  const known = e.interval > 0;
  if (grade === "again") {
    // Bấm "Lại" nhiều lần trong cùng một phiên chỉ tính là một lần quên.
    if (known || e.last == null) {
      e.lapses += 1;
      e.ease = clampEase(e.ease - 0.2);
    }
    e.reps = 0;
    e.interval = 0;
    e.relearn = true;
  } else if (grade === "hard") {
    e.interval = known ? Math.max(e.interval + 1, Math.round(e.interval * 1.2)) : 1;
    e.ease = clampEase(e.ease - 0.15);
    e.reps += 1;
  } else {
    const ladder = e.relearn ? RELEARN : FIRST;
    let next = e.reps < ladder.length ? ladder[e.reps] : Math.round(e.interval * e.ease);
    next = Math.max(next, e.interval + 1);
    if (grade === "easy") {
      next = Math.max(next + 1, Math.round(next * 1.5));
      e.ease = clampEase(e.ease + 0.15);
    }
    e.interval = next;
    e.reps += 1;
  }
  if (e.relearn && e.reps >= RELEARN.length) delete e.relearn;
  e.interval = Math.min(MAX_INTERVAL, e.interval);
  e.due = now + e.interval * DAY;
  e.last = now;
  e.g = grade;
  return e;
}

// Bản ghi đầu tiên của một câu vừa học xong (đọc xong chương, chọn "Đã nắm"): coi lần học
// là lần ôn số 0, nên lần ôn đầu rơi vào 2 ngày sau, tiếp theo là 7, 21, 63 ngày.
// `grade` là kết quả gợi nhớ ngay lúc đó (không gợi nhớ thì coi như "good").
export function enrolEntry(grade = "good", at = Date.now()) {
  const base = { reps: 1, interval: FIRST[0], ease: EASE0, lapses: 0 };
  if (grade === "again") return { reps: 0, interval: 0, ease: clampEase(EASE0 - 0.2), lapses: 1, relearn: true, due: at, last: at, g: "again" };
  if (grade === "hard") return { ...base, interval: 1, ease: clampEase(EASE0 - 0.15), due: at + DAY, last: at, g: "hard" };
  if (grade === "easy") return { ...base, interval: FIRST[0] * 2, due: at + FIRST[0] * 2 * DAY, last: at, g: "easy" };
  return { ...base, due: at + FIRST[0] * DAY };
}

// Mức độ nhớ của một câu đã ghi danh: null (chưa ghi danh hoặc đã tạm bỏ) | fresh | due | fading.
// "Đang quên": quá hạn lâu hơn chính khoảng cách ôn (ít nhất 2 ngày).
export function retention(entry, now = Date.now()) {
  if (!entry || entry.off) return null;
  if (entry.due > endOfDay(now)) return "fresh";
  return now - entry.due > Math.max(2, entry.interval || 0) * DAY ? "fading" : "due";
}

export const isLeech = (e) => !!e && !e.off && (e.lapses || 0) >= LEECH;
export const isWeak = (e) => !!e && !e.off && ((e.lapses || 0) >= 2 || e.g === "again");

// ---------- Danh mục câu hỏi ôn ----------

// ctx: { goals[], tracks[], interviews[], flashcards[], docs[] }.
// item: { id, kind, ref, field, title, prompt, where, href, docs[], answer? }
//   id   : "l:<id bài học>" | "g:<khoá nút roadmap>" | "i:<id câu phỏng vấn>" | "f:<id thẻ>"
//   docs : tài liệu để đối chiếu; với bài học, docs[0] là tài liệu chính của bài. Bài tự học
//          ngoài sách không link tài liệu nào: câu của nó chỉ vào hàng ôn khi bài được tick.
// Đáp án mẫu của câu tự kiểm (data/answers/): { a: đáp án, k: [ý phải có] } → cùng dạng với câu phỏng vấn.
const modelOf = (x) => (x ? { model: x.a, mustCover: x.k ?? [] } : undefined);

// ctx.answers (tuỳ chọn): { lesson: { <id mục bài học>: {a, k} }, goal: { <khoá nút>: {a, k} } }
export function buildItems(ctx) {
  const docField = new Map(ctx.docs.map((d) => [d.id, d.field ?? "kubernetes"]));
  const trackField = new Map(ctx.tracks.map((t) => [t.id, t.field ?? "kubernetes"]));
  const items = new Map();
  const add = (it) => items.set(it.id, it);

  for (const t of ctx.tracks) {
    for (const w of t.weeks) {
      for (const it of w.items) {
        const q = lessonSections(it.lesson)["Tự kiểm tra"];
        if (!q) continue;
        add({ id: `l:${it.id}`, kind: "lesson", ref: it.id, field: t.field ?? "kubernetes", title: it.text, prompt: q,
          where: `${t.label} · ${w.week}`, href: `#/roadmap/${t.id}/${it.id}`,
          docs: lessonDocIds(it.lesson).filter((id) => docField.has(id)), answer: modelOf(ctx.answers?.lesson?.[it.id]) });
      }
    }
  }
  for (const g of ctx.goals) {
    if (SKIP_GOAL_KINDS.has(g.kind)) continue;
    for (const node of allNodes(g)) {
      if (node.as) continue; // bản lấy lại từ roadmap khác: bản gốc đã có mục
      const key = nodeKey(g, node);
      add({ id: `g:${key}`, kind: "goal", ref: key, field: docField.get(node.docs?.[0]) ?? trackField.get(String(node.weeks?.[0] ?? "").split(":")[0]) ?? null, title: node.t, prompt: node.q,
        where: `Roadmap ${g.title}`, href: `#/goals/${g.id}`, docs: (node.docs ?? []).filter((id) => docField.has(id)),
        answer: modelOf(ctx.answers?.goal?.[key]) });
    }
  }
  for (const q of ctx.interviews) {
    add({ id: `i:${q.id}`, kind: "interview", ref: q.id, field: q.field ?? "kubernetes", title: null, prompt: q.question,
      where: `Câu phỏng vấn · khoảng ${q.minutes} phút`, href: "#/interview",
      docs: (q.refs ?? []).filter((id) => docField.has(id)), answer: { model: q.model, mustCover: q.mustCover ?? [] } });
  }
  for (const c of ctx.flashcards) {
    add({ id: `f:${c.id}`, kind: "card", ref: c.id, field: c.field ?? "kubernetes", title: null, prompt: c.front,
      where: null, href: "#/flashcards", docs: [], answer: { back: c.back, code: c.code ?? null } });
  }
  return items;
}

// Lỗi dữ liệu khiến hàng đợi ôn hỏng (check-data R1).
// Câu tự kiểm của bài học và của nút roadmap chưa có đáp án mẫu.
export function missingAnswers(ctx) {
  return [...buildItems(ctx).values()].filter((i) => (i.kind === "lesson" || i.kind === "goal") && !i.answer?.model).map((i) => i.id);
}

export function reviewProblems(ctx) {
  const bad = [];
  const ids = [
    ...ctx.tracks.flatMap((t) => t.weeks.flatMap((w) => w.items.map((i) => `l:${i.id}`))),
    ...ctx.interviews.map((q) => `i:${q.id}`),
    ...ctx.flashcards.map((c) => `f:${c.id}`),
  ];
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) bad.push(`id trùng trong hàng đợi ôn: ${id}`);
    seen.add(id);
  }
  const built = buildItems(ctx);
  for (const item of built.values()) {
    if (!item.prompt || !String(item.prompt).trim()) bad.push(`${item.id}: câu hỏi rỗng`);
    if (item.kind === "interview" && !item.answer.model) bad.push(`${item.id}: thiếu đáp án mẫu`);
  }
  // Đáp án mẫu: khoá phải trỏ tới một câu đang có, đúng dạng { a, k }.
  for (const [group, prefix] of [["lesson", "l:"], ["goal", "g:"]]) {
    for (const [key, v] of Object.entries(ctx.answers?.[group] ?? {})) {
      if (!built.has(prefix + key)) bad.push(`đáp án "${key}" không khớp câu tự kiểm nào`);
      else if (typeof v?.a !== "string" || !v.a.trim() || !Array.isArray(v.k) || !v.k.length || v.k.some((s) => typeof s !== "string" || !s.trim())) {
        bad.push(`đáp án "${key}" sai dạng (cần a và k)`);
      }
    }
  }
  return bad;
}

// ---------- Trạng thái, ghi danh, hàng đợi ----------

// state: { review: { [itemId]: entry }, flash: { [cardId]: entry } } — flashcards giữ khoá cũ `flash.srs`.
export const entryOf = (state, item) => (item.kind === "card" ? state.flash[item.ref] : state.review[item.id]) ?? null;

// progress: { docsRead{}, checked{}, status{}, interview{} } — ảnh chụp localStorage.
// Trả về thời điểm (hoặc true nếu không biết thời điểm) người học đã học xong nội dung của câu.
export function trigger(item, progress) {
  if (item.kind === "lesson") return progress.checked[item.ref] || (item.docs[0] && progress.docsRead[item.docs[0]]) || 0;
  if (item.kind === "goal") return progress.status[item.ref] === "done";
  if (item.kind === "interview") {
    const s = progress.interview[item.ref];
    return s?.seen > 0 ? s.lastAt || true : 0;
  }
  return 0; // flashcard: vào hàng ôn khi được chấm lần đầu ở trang Flashcards
}

// Các câu đã đủ điều kiện mà chưa có lịch: trả về [[item, entry]] cần ghi thêm.
// Tiến độ cũ (học từ hơn 2 ngày trước) được rải mỗi ngày tối đa `perDay` câu thay vì dồn hết vào hôm nay.
export function enrolMissing(items, state, progress, now = Date.now(), perDay = 20) {
  const fresh = [];
  const backlog = [];
  for (const item of items.values()) {
    if (item.kind === "card" || entryOf(state, item)) continue;
    const t = trigger(item, progress);
    if (!t) continue;
    const at = typeof t === "number" && t > 1e11 ? Math.min(t, now) : now;
    (at + FIRST[0] * DAY > now ? fresh : backlog).push([item, at]);
  }
  const out = fresh.map(([item, at]) => [item, { ...enrolEntry("good", at), auto: true }]);
  backlog.sort((a, b) => a[1] - b[1]).forEach(([item], i) =>
    out.push([item, { ...enrolEntry("good", now), due: now + Math.floor(i / Math.max(1, perDay)) * DAY, auto: true }]));
  return out;
}

// Câu đến hạn, câu gấp nhất trước (quá hạn nhiều so với khoảng cách ôn của chính nó).
export function dueList(items, state, now = Date.now()) {
  const out = [];
  for (const item of items.values()) {
    const entry = entryOf(state, item);
    const level = retention(entry, now);
    if (level === "due" || level === "fading") {
      out.push({ item, entry, level, urgency: (now - entry.due) / DAY / Math.max(1, entry.interval || 0) });
    }
  }
  return out.sort((a, b) => b.urgency - a.urgency || (a.item.id < b.item.id ? -1 : 1));
}

// Xen kẽ lĩnh vực: lấy lần lượt mỗi lĩnh vực một câu, giữ thứ tự gấp trong từng lĩnh vực.
export function interleave(list) {
  const groups = new Map();
  for (const x of list) {
    const k = x.item.field ?? "";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(x);
  }
  const queues = [...groups.values()];
  const out = [];
  while (queues.some((q) => q.length)) for (const q of queues) if (q.length) out.push(q.shift());
  return out;
}

// Tổng hợp cho trang Ôn hôm nay, trang Tổng quan và thanh bên.
export function summarize(items, state, now = Date.now()) {
  const s = { enrolled: 0, fresh: 0, due: 0, fading: 0, off: 0, byField: {}, byKind: {}, weak: [], nextDue: null, week: Array(7).fill(0) };
  for (const item of items.values()) {
    const entry = entryOf(state, item);
    if (!entry) continue;
    if (entry.off) { s.off++; continue; }
    const level = retention(entry, now);
    s.enrolled++;
    s[level]++;
    const f = (s.byField[item.field ?? ""] ??= { fresh: 0, due: 0, fading: 0 });
    f[level]++;
    if (level !== "fresh") s.byKind[item.kind] = (s.byKind[item.kind] || 0) + 1;
    if (isWeak(entry)) s.weak.push({ item, entry, level, leech: isLeech(entry) });
    if (level === "fresh") {
      if (s.nextDue == null || entry.due < s.nextDue) s.nextDue = entry.due;
      const d = daysUntil(entry.due, now);
      if (d < 7) s.week[d]++;
    }
  }
  s.week[0] = s.due + s.fading; // cột "hôm nay" là mọi câu đang đến hạn
  s.weak.sort((a, b) => (b.entry.lapses || 0) - (a.entry.lapses || 0) || a.entry.due - b.entry.due);
  return s;
}

// Câu để gợi nhớ ngay khi đọc xong một tài liệu: câu tự kiểm của các bài học có tài liệu này là
// tài liệu chính, không có thì bài học có nhắc tới nó, không có nữa thì câu hỏi của nút roadmap.
// Chỉ lấy câu chưa từng được ôn. Tối đa `max` câu.
export function recallFor(items, docId, state, max = 3) {
  const untouched = (item) => {
    const e = entryOf(state, item);
    return !e || (e.auto && e.last == null);
  };
  const all = [...items.values()].filter((i) => i.docs.includes(docId) && untouched(i));
  const lessons = all.filter((i) => i.kind === "lesson");
  const primary = lessons.filter((i) => i.docs[0] === docId);
  const pick = primary.length ? primary : lessons.length ? lessons : all.filter((i) => i.kind === "goal");
  return pick.slice(0, max);
}

// ---------- localStorage ----------
// review.srs     : { [itemId]: entry }         (mọi câu trừ flashcard)
// flash.srs      : { [cardId]: entry }         (flashcard — khoá có từ trước)
// review.answers : { [itemId]: [ { t, at } ] } (câu trả lời tự gõ, giữ 3 lần gần nhất)
// review.day     : { k: "YYYY-MM-DD", n }      (số câu đã ôn hôm nay)
// review.config  : { perDay, newPerDay }

export const DEFAULTS = { perDay: 20, newPerDay: 10 };
export const config = () => ({ ...DEFAULTS, ...store.get("review.config", {}) });
export const setConfig = (patch) => store.set("review.config", { ...store.get("review.config", {}), ...patch });

export const loadState = () => ({ review: store.get("review.srs", {}), flash: store.get("flash.srs", {}) });

export const loadProgress = () => ({
  docsRead: store.get("docs.read", {}),
  checked: store.get("roadmap.checked", {}),
  status: store.get("goals.status", {}),
  interview: store.get("interview.stats", {}),
});

function writeEntry(item, entry) {
  const key = item.kind === "card" ? "flash.srs" : "review.srs";
  const id = item.kind === "card" ? item.ref : item.id;
  const all = store.get(key, {});
  if (entry) all[id] = entry;
  else delete all[id];
  store.set(key, all);
  // Thanh bên hiện số câu đến hạn: báo cho shell vẽ lại (app.js nghe sự kiện này).
  if (typeof window !== "undefined") window.dispatchEvent(new Event("devprep:review"));
}

// Ghi danh mọi câu đã đủ điều kiện. Gọi trước khi hiển thị bất kỳ con số nào về hàng đợi ôn.
export function syncReview(items, now = Date.now()) {
  const state = loadState();
  const add = enrolMissing(items, state, loadProgress(), now, config().perDay);
  if (add.length) {
    for (const [item, entry] of add) state.review[item.id] = entry;
    store.set("review.srs", state.review);
  }
  return state;
}

export function reviewedToday() {
  const d = store.get("review.day", null);
  return d && d.k === dayKey() ? d.n : 0;
}

// Chấm một câu trong phiên ôn.
export function gradeItem(item, grade, now = Date.now()) {
  const entry = schedule(entryOf(loadState(), item) ?? {}, grade, now);
  writeEntry(item, entry);
  store.set("review.day", { k: dayKey(), n: reviewedToday() + 1 });
  recordActivity();
  return entry;
}

// Kết quả gợi nhớ ngay sau khi học: đặt lịch đầu tiên theo mức tự chấm. Câu đã ôn rồi thì giữ nguyên.
// `force`: người học đổi mức tự chấm ngay trong bảng gợi nhớ.
export function enrolItem(item, grade, now = Date.now(), { force = false } = {}) {
  const cur = entryOf(loadState(), item);
  if (!force && cur && !(cur.auto && cur.last == null)) return cur;
  const entry = enrolEntry(grade, now);
  writeEntry(item, entry);
  recordActivity();
  return entry;
}

// Bỏ lịch của một câu chưa từng ôn (người học đổi ý, bỏ chọn "Đã nắm").
export function unenrol(item) {
  const cur = entryOf(loadState(), item);
  if (cur && cur.last == null) writeEntry(item, null);
}

// Tạm bỏ / đưa lại một câu vào hàng ôn.
export function setSuspended(item, off) {
  const cur = entryOf(loadState(), item);
  if (!cur) return;
  const next = { ...cur };
  if (off) next.off = true;
  else delete next.off;
  writeEntry(item, next);
}

export function saveAnswer(itemId, text, now = Date.now()) {
  const t = String(text ?? "").trim();
  if (!t) return;
  const all = store.get("review.answers", {});
  all[itemId] = [{ t, at: now }, ...(all[itemId] ?? []).filter((a) => a.t !== t)].slice(0, 3);
  store.set("review.answers", all);
}

export const answersOf = (itemId) => store.get("review.answers", {})[itemId] ?? [];
