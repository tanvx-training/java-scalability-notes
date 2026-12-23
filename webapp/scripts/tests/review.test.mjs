// Ôn ngắt quãng: thuật toán hẹn lịch, danh mục câu hỏi, ghi danh theo tiến độ, hàng đợi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DAY, schedule, enrolEntry, retention, isWeak, isLeech, buildItems, reviewProblems, missingAnswers, trigger, enrolMissing,
  dueList, interleave, summarize, recallFor, entryOf, endOfDay, daysUntil } from "../../js/lib/review.js";

const NOW = Date.UTC(2026, 11, 23, 3);
const days = (e) => Math.round((e.due - (e.last ?? NOW)) / DAY);

const lesson = (id, doc, q = "Vì sao X?") =>
  ({ id, text: `Bài ${id}`, lesson: `**Mục tiêu.** Hiểu X.\n\n**Đọc.** [Chương](#/docs/${doc}) và [thêm](#/docs/d2).\n\n**Tự kiểm tra.** ${q}` });
const ctx = {
  docs: [{ id: "d1", field: "fa" }, { id: "d2", field: "fa" }, { id: "d3", field: "fb" }],
  tracks: [
    { id: "ta", field: "fa", label: "Sách A", weeks: [{ id: "w1", week: "Tuần 1", items: [lesson("a1", "d1"), lesson("a2", "d1"), { id: "a3", text: "Không có câu hỏi", lesson: "**Đọc.** [x](#/docs/d1)" }] }] },
    { id: "tb", field: "fb", label: "Sách B", weeks: [{ id: "w1", week: "Tuần 1", items: [lesson("b1", "d3")] }] },
  ],
  goals: [
    { id: "g", title: "Làm chủ A", kind: "Làm chủ", sections: [{ id: "s", nodes: [
      { id: "n1", t: "Chủ đề 1", q: "Giải thích 1?", docs: ["d1"] },
      { id: "n2", t: "Lấy lại", q: "Giải thích 2?", docs: ["d3"], as: "h/x" }] }] },
    { id: "p", title: "Dự án", kind: "Dự án", sections: [{ id: "s", nodes: [{ id: "w1", t: "Tuần 1", q: "Tuần 1 làm gì?", docs: ["d2"] }] }] },
  ],
  interviews: [{ id: "q1", field: "fa", question: "Thiết kế gì?", minutes: 8, model: "Đáp án", mustCover: ["ý 1"], refs: ["d1", "khong-co"] }],
  flashcards: [{ id: "c1", front: "Mặt trước", back: "Mặt sau" }],
};
const items = buildItems(ctx);
const empty = () => ({ review: {}, flash: {} });
const noProgress = { docsRead: {}, checked: {}, status: {}, interview: {} };

test("schedule: câu mới đi 2 → 7 → 21 → 63 ngày khi luôn chấm Tốt", () => {
  let e = {};
  const seen = [];
  for (let i = 0; i < 4; i++) { e = schedule(e, "good", NOW); seen.push(e.interval); }
  assert.deepEqual(seen, [2, 7, 21, 63]);
  assert.equal(e.reps, 4);
  assert.equal(days(e), 63);
});

test("schedule: câu vừa ghi danh (đã tính lần học) ôn lần đầu sau 2 ngày rồi 7, 21", () => {
  let e = enrolEntry("good", NOW);
  assert.equal(e.due, NOW + 2 * DAY);
  e = schedule(e, "good", NOW);
  assert.equal(e.interval, 7);
  assert.equal(schedule(e, "good", NOW).interval, 21);
});

test("schedule: Lại đưa câu về ngay, tính một lần quên, rồi học lại 1 → 4 ngày", () => {
  let e = schedule({ reps: 3, interval: 21, ease: 3, lapses: 0, last: NOW - DAY }, "again", NOW);
  assert.equal(e.due, NOW);
  assert.equal(e.lapses, 1);
  assert.equal(e.interval, 0);
  assert.equal(e.ease, 2.8);
  e = schedule(e, "again", NOW);
  assert.equal(e.lapses, 1, "bấm Lại lần nữa trong cùng phiên không tính thêm");
  e = schedule(e, "good", NOW);
  assert.equal(e.interval, 1);
  e = schedule(e, "good", NOW);
  assert.equal(e.interval, 4);
  assert.equal(e.relearn, undefined);
  assert.equal(schedule(e, "good", NOW).interval, Math.round(4 * 2.8));
});

test("schedule: Khó tăng chậm và giảm độ dễ, Dễ tăng nhanh và tăng độ dễ, có trần", () => {
  const base = { reps: 3, interval: 10, ease: 3, lapses: 0, last: NOW };
  const hard = schedule(base, "hard", NOW);
  assert.equal(hard.interval, 12);
  assert.equal(hard.ease, 2.85);
  const easy = schedule(base, "easy", NOW);
  assert.equal(easy.interval, 45);
  assert.equal(easy.ease, 3.15);
  assert.equal(schedule({ ...base, interval: 300 }, "easy", NOW).interval, 365);
  assert.equal(schedule({ ...base, ease: 1.6 }, "again", NOW).ease, 1.6);
});

test("schedule: bản ghi flashcard cũ { reps, interval, due } vẫn dùng được", () => {
  const e = schedule({ reps: 2, interval: 6, due: NOW - DAY }, "good", NOW);
  assert.equal(e.interval, 18);
  assert.equal(e.ease, 3);
  assert.equal(e.lapses, 0);
});

test("enrolEntry: mức tự chấm lúc gợi nhớ quyết định lịch đầu tiên", () => {
  assert.equal(enrolEntry("hard", NOW).due, NOW + DAY);
  assert.equal(enrolEntry("easy", NOW).due, NOW + 4 * DAY);
  const again = enrolEntry("again", NOW);
  assert.equal(again.due, NOW);
  assert.equal(again.lapses, 1);
  assert.equal(schedule(again, "good", NOW).interval, 1);
});

test("retention, isWeak, isLeech", () => {
  assert.equal(retention(null, NOW), null);
  assert.equal(retention({ due: NOW + DAY, interval: 2 }, NOW), "fresh");
  assert.equal(retention({ due: endOfDay(NOW), interval: 2 }, NOW), "due", "đến hạn trong hôm nay là đến hạn");
  assert.equal(retention({ due: NOW - DAY, interval: 7 }, NOW), "due");
  assert.equal(retention({ due: NOW - 8 * DAY, interval: 7 }, NOW), "fading");
  assert.equal(retention({ due: NOW - 3 * DAY, interval: 0 }, NOW), "fading");
  assert.equal(retention({ due: NOW - DAY, interval: 7, off: true }, NOW), null);
  assert.equal(isWeak({ lapses: 2 }), true);
  assert.equal(isWeak({ lapses: 0, g: "again" }), true);
  assert.equal(isWeak({ lapses: 1, g: "good" }), false);
  assert.equal(isLeech({ lapses: 4 }), true);
  assert.equal(isLeech({ lapses: 4, off: true }), false);
});

test("buildItems: gom bốn loại câu, bỏ roadmap theo tuần và nút lấy lại, lọc tài liệu không tồn tại", () => {
  assert.deepEqual([...items.keys()].sort(), ["f:c1", "g:g/n1", "i:q1", "l:a1", "l:a2", "l:b1"]);
  const l = items.get("l:a1");
  assert.equal(l.prompt, "Vì sao X?");
  assert.deepEqual(l.docs, ["d1", "d2"]);
  assert.equal(l.href, "#/roadmap/ta/a1");
  assert.equal(l.where, "Sách A · Tuần 1");
  assert.equal(items.get("g:g/n1").field, "fa");
  assert.deepEqual(items.get("i:q1").docs, ["d1"]);
  assert.equal(items.get("f:c1").field, "kubernetes");
  assert.deepEqual(reviewProblems(ctx), []);
});

test("đáp án mẫu: gắn vào câu bài học và nút roadmap; khoá lạ hoặc sai dạng bị bắt", () => {
  const firstLesson = [...items.values()].find((i) => i.kind === "lesson");
  const firstGoal = [...items.values()].find((i) => i.kind === "goal");
  const answers = { lesson: { [firstLesson.ref]: { a: "Đáp án bài học.", k: ["ý một", "ý hai"] } }, goal: { [firstGoal.ref]: { a: "Đáp án nút.", k: ["ý"] } } };
  const withAns = buildItems({ ...ctx, answers });
  assert.deepEqual(withAns.get(firstLesson.id).answer, { model: "Đáp án bài học.", mustCover: ["ý một", "ý hai"] });
  assert.equal(withAns.get(firstGoal.id).answer.model, "Đáp án nút.");
  assert.equal(items.get(firstLesson.id).answer, undefined, "không có đáp án thì để trống");
  assert.deepEqual(reviewProblems({ ...ctx, answers }), []);
  const missing = missingAnswers({ ...ctx, answers });
  assert.ok(!missing.includes(firstLesson.id) && !missing.includes(firstGoal.id));
  assert.equal(missing.length, [...items.values()].filter((i) => i.kind === "lesson" || i.kind === "goal").length - 2);
  assert.deepEqual(reviewProblems({ ...ctx, answers: { lesson: { "khong-co": { a: "x", k: ["y"] } }, goal: { [firstGoal.ref]: { a: "x" } } } }),
    ['đáp án "khong-co" không khớp câu tự kiểm nào', `đáp án "${firstGoal.ref}" sai dạng (cần a và k)`]);
});

test("reviewProblems: bắt id trùng và câu phỏng vấn thiếu đáp án; bài không link tài liệu vẫn hợp lệ", () => {
  const bad = reviewProblems({ ...ctx,
    tracks: [{ id: "t", field: "fa", label: "T", weeks: [{ id: "w", week: "T1", items: [
      { id: "x", text: "x", lesson: "**Tự kiểm tra.** Hỏi gì?" }, { id: "x", text: "x", lesson: "**Tự kiểm tra.** Hỏi gì?" }] }] }] });
  assert.deepEqual(bad, ["id trùng trong hàng đợi ôn: l:x"]);
  assert.deepEqual(reviewProblems({ ...ctx, interviews: [{ id: "q", field: "fa", question: "Hỏi?", minutes: 5 }] }), ["i:q: thiếu đáp án mẫu"]);
});

test("trigger: bài học theo tick hoặc tài liệu chính đã đọc; nút roadmap theo Đã nắm; phỏng vấn theo đã luyện", () => {
  assert.equal(trigger(items.get("l:a1"), noProgress), 0);
  assert.equal(trigger(items.get("l:a1"), { ...noProgress, docsRead: { d2: NOW } }), 0, "d2 không phải tài liệu chính");
  assert.equal(trigger(items.get("l:a1"), { ...noProgress, docsRead: { d1: NOW } }), NOW);
  assert.equal(trigger(items.get("l:a1"), { ...noProgress, checked: { a1: true } }), true);
  assert.equal(trigger(items.get("g:g/n1"), { ...noProgress, status: { "g/n1": "doing" } }), false);
  assert.equal(trigger(items.get("g:g/n1"), { ...noProgress, status: { "g/n1": "done" } }), true);
  assert.equal(trigger(items.get("i:q1"), { ...noProgress, interview: { q1: { seen: 1, lastAt: NOW } } }), NOW);
  assert.equal(trigger(items.get("f:c1"), noProgress), 0);
});

test("enrolMissing: vừa học thì hẹn 2 ngày sau; tiến độ cũ được rải theo ngày; không ghi đè lịch đã có", () => {
  const progress = { ...noProgress, docsRead: { d1: NOW - DAY, d3: NOW - 30 * DAY }, status: { "g/n1": "done" } };
  const add = new Map(enrolMissing(items, empty(), progress, NOW, 1).map(([i, e]) => [i.id, e]));
  assert.deepEqual([...add.keys()].sort(), ["g:g/n1", "l:a1", "l:a2", "l:b1"]);
  assert.equal(add.get("l:a1").due, NOW + DAY, "đọc hôm qua → đến hạn ngày mai");
  assert.equal(add.get("g:g/n1").due, NOW + 2 * DAY);
  assert.equal(add.get("l:b1").due, NOW, "đọc từ tháng trước → đến hạn ngay");
  assert.equal(add.get("l:a1").auto, true);

  const old = { ...noProgress, checked: { a1: NOW - 9 * DAY, a2: NOW - 8 * DAY, b1: NOW - 7 * DAY } };
  const spread = enrolMissing(items, empty(), old, NOW, 2).map(([i, e]) => [i.id, (e.due - NOW) / DAY]);
  assert.deepEqual(spread, [["l:a1", 0], ["l:a2", 0], ["l:b1", 1]]);

  const state = { review: { "l:a1": { due: NOW + 9 * DAY, interval: 9 } }, flash: {} };
  assert.ok(!enrolMissing(items, state, progress, NOW).some(([i]) => i.id === "l:a1"));
});

test("dueList + interleave: câu gấp nhất trước, rồi xen kẽ lĩnh vực; câu tạm bỏ không vào", () => {
  const state = {
    review: {
      "l:a1": { due: NOW - DAY, interval: 7 },
      "l:a2": { due: NOW - 6 * DAY, interval: 2 },
      "l:b1": { due: NOW - 2 * DAY, interval: 21 },
      "g:g/n1": { due: NOW + DAY, interval: 2 },
      "i:q1": { due: NOW - DAY, interval: 1, off: true },
    },
    flash: { c1: { due: NOW - DAY, interval: 1, reps: 1 } },
  };
  const due = dueList(items, state, NOW);
  assert.deepEqual(due.map((x) => x.item.id), ["l:a2", "f:c1", "l:a1", "l:b1"]);
  assert.equal(due[0].level, "fading");
  assert.equal(entryOf(state, items.get("f:c1")).reps, 1);
  assert.deepEqual(interleave(due).map((x) => x.item.field), ["fa", "kubernetes", "fb", "fa"]);

  const s = summarize(items, state, NOW);
  assert.equal(s.enrolled, 5);
  assert.equal(s.due + s.fading, 4);
  assert.equal(s.fresh, 1);
  assert.equal(s.off, 1);
  assert.equal(s.nextDue, NOW + DAY);
  assert.equal(s.week[1], 1);
  assert.equal(s.week[0], 4, "cột hôm nay là số câu đang đến hạn");
  assert.equal(daysUntil(NOW + DAY, NOW), 1);
  assert.equal(daysUntil(NOW, NOW), 0);
  assert.deepEqual(s.byField.fa, { fresh: 1, due: 1, fading: 1 });
});

test("summarize: chỗ yếu xếp theo số lần quên, đánh dấu câu hay quên", () => {
  const state = { review: { "l:a1": { due: NOW + DAY, interval: 1, lapses: 4, g: "good" }, "l:a2": { due: NOW, interval: 0, lapses: 1, g: "again" }, "l:b1": { due: NOW + DAY, interval: 2, lapses: 1, g: "good" } }, flash: {} };
  const weak = summarize(items, state, NOW).weak;
  assert.deepEqual(weak.map((w) => [w.item.id, w.leech]), [["l:a1", true], ["l:a2", false]]);
});

test("recallFor: ưu tiên bài học có tài liệu là tài liệu chính, rồi bài nhắc tới, rồi nút roadmap; bỏ câu đã ôn", () => {
  assert.deepEqual(recallFor(items, "d1", empty()).map((i) => i.id), ["l:a1", "l:a2"]);
  assert.deepEqual(recallFor(items, "d1", empty(), 1).map((i) => i.id), ["l:a1"]);
  assert.deepEqual(recallFor(items, "d2", empty()).map((i) => i.id), ["l:a1", "l:a2", "l:b1"], "d2 chỉ được nhắc tới");
  const reviewed = { review: { "l:a1": { due: NOW, last: NOW }, "l:a2": { due: NOW, auto: true } }, flash: {} };
  assert.deepEqual(recallFor(items, "d1", reviewed).map((i) => i.id), ["l:a2"]);
  const allDone = { review: { "l:a1": { due: NOW, last: NOW }, "l:a2": { due: NOW, last: NOW } }, flash: {} };
  assert.deepEqual(recallFor(items, "d1", allDone).map((i) => i.id), ["g:g/n1"]);
  assert.deepEqual(recallFor(items, "khong-co", empty()), []);
});
