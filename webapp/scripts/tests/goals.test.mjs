// Roadmap theo mục tiêu: phân giải tham chiếu, luật hình dạng, trạng thái và tiến độ.
import { test } from "node:test";
import assert from "node:assert/strict";
import { goalProblems, resolveNode, nodeStatus, nodeWork, goalStats, goalDone, nextNode, unusedDocs } from "../../js/lib/goals.js";
import { n, from } from "../../js/data/goals/node.js";

const ctx = {
  docs: [
    { id: "d1", field: "f", title: "Một", chapter: 1, group: "Sách", file: "content/f/1.md" },
    { id: "d2", field: "f", title: "Hai", chapter: null, file: "content/f/2.md" },
    { id: "d3", field: "f", title: "Ba", chapter: 3, file: "content/f/3.md" },
  ],
  tracks: [{ id: "t", field: "f", label: "Track", weeks: [{ id: "w1", week: "Tuần 1", title: "Mở đầu", items: [{ id: "i1" }, { id: "i2" }] }] }],
  programs: [{ id: "p", field: "f", label: "Prog", stages: [{ id: "st", sessions: ["s1"] }], sessions: [{ id: "s1", stage: "st", title: "Buổi", status: "published" }] }],
};
const node = (over = {}) => ({ id: "a", t: "A", q: "Vì sao?", docs: ["d1"], more: [], weeks: [], sessions: [], goals: [], ...over });
const goal = (nodes, id = "g") => ({ id, title: "G", kind: "K", desc: "d", outcome: "o", sections: [{ id: "s", title: "S", nodes }], finish: [] });
const empty = { docsRead: {}, checked: {}, practiceDone: {}, status: {} };

test("resolveNode: nhãn chương, đường dẫn, và đánh dấu tham chiếu hỏng", () => {
  const r = resolveNode(node({ docs: ["d1", "d2"], more: ["khong-co"], weeks: ["t:w1"], sessions: ["p:s1"] }), ctx);
  assert.equal(r.read[0].label, "Ch. 1 · Một");
  assert.equal(r.read[1].label, "Hai");
  assert.equal(r.read[0].href, "#/docs/d1");
  assert.equal(r.deep[0].missing, true);
  assert.equal(r.lessons[0].href, "#/roadmap/t/i1");
  assert.equal(r.practice[0].href, "#/practice/p/s1");
});

test("goalProblems: dữ liệu đúng thì sạch; bắt thiếu câu hỏi, node rỗng, id trùng, tham chiếu hỏng", () => {
  assert.deepEqual(goalProblems([goal([node()])], ctx), []);
  assert.match(goalProblems([goal([node({ q: "Không phải câu hỏi." })])], ctx).join(), /câu hỏi tự kiểm/);
  assert.match(goalProblems([goal([node({ docs: [] })])], ctx).join(), /không có tài liệu chính/);
  assert.match(goalProblems([goal([node(), node()])], ctx).join(), /trùng id "a"/);
  assert.match(goalProblems([goal([node({ weeks: ["t:w9"] })])], ctx).join(), /"t:w9" không tồn tại/);
  assert.match(goalProblems([goal([node({ more: ["d1"] })])], ctx).join(), /lặp d1/);
  assert.match(goalProblems([goal([node({ opt: true })])], ctx).join(), /mọi node đều tuỳ chọn/);
});

test("trạng thái: có việc đã làm thì đang học, nhưng không bao giờ tự thành đã nắm", () => {
  const g = goal([node({ weeks: ["t:w1"], sessions: ["p:s1"] })]);
  const n = g.sections[0].nodes[0];
  assert.equal(nodeStatus(g, n, ctx, empty), "todo");
  const all = { docsRead: { d1: 1 }, checked: { i1: true, i2: true }, practiceDone: { "p:s1": 1 }, status: {} };
  assert.deepEqual(nodeWork(g, n, ctx, all), { done: 3, total: 3 });
  assert.equal(nodeStatus(g, n, ctx, all), "doing");
  assert.equal(nodeStatus(g, n, ctx, { ...all, status: { "g/a": "done" } }), "done");
  // Tuần chỉ tính khi mọi bài của tuần đã tick.
  assert.equal(nodeWork(g, n, ctx, { ...empty, checked: { i1: true } }).done, 0);
  // Người học tự đặt lại "chưa học" thì thắng suy luận tự động.
  assert.equal(nodeStatus(g, n, ctx, { ...all, status: { "g/a": "todo" } }), "todo");
});

test("tiến độ bỏ qua nhánh tuỳ chọn; học tiếp ưu tiên node đang học", () => {
  const g = goal([node(), node({ id: "b", docs: ["d2"] }), node({ id: "c", docs: ["d3"], opt: true })]);
  assert.deepEqual(goalStats(g, ctx, { ...empty, status: { "g/a": "done", "g/c": "done" } }), { total: 2, done: 1, doing: 0, pct: 50 });
  assert.equal(nextNode(g, ctx, empty).node.id, "a");
  assert.equal(nextNode(g, ctx, { ...empty, docsRead: { d2: 1 } }).node.id, "b");
  assert.equal(nextNode(g, ctx, { ...empty, status: { "g/a": "done", "g/b": "done" } }), null);
});

test("unusedDocs: tài liệu không roadmap nào dùng, tính cả phần đọc sâu", () => {
  assert.deepEqual(unusedDocs([goal([node({ more: ["d2"] })])], ctx.docs).map((d) => d.id), ["d3"]);
});

test("from(): chủ đề lấy lại dùng chung trạng thái với bản gốc, kể cả khi lấy lại hai tầng", () => {
  const a = goal([node()], "a");
  const b = goal([from(a, "a", { opt: true })], "b");
  const c = goal([from(b, "a", { id: "x", opt: false })], "c");
  assert.equal(b.sections[0].nodes[0].as, "a/a");
  assert.equal(c.sections[0].nodes[0].as, "a/a");
  assert.equal(c.sections[0].nodes[0].id, "x");
  const p = { ...empty, status: { "a/a": "done" } };
  assert.equal(nodeStatus(c, c.sections[0].nodes[0], ctx, p), "done");
  assert.equal(goalStats(c, ctx, p).done, 1);
  assert.throws(() => from(a, "khong-co"), /không có chủ đề/);
  assert.deepEqual(goalProblems([a, c], { ...ctx, goals: [a, c] }), []);
  // Bản gốc biến mất thì bị bắt.
  assert.match(goalProblems([c], { ...ctx, goals: [c] }).join(), /dùng chung trạng thái với "a\/a" không tồn tại/);
  // Cùng một chủ đề gốc không được xuất hiện hai lần trong một roadmap.
  const twice = goal([from(a, "a"), from(a, "a", { id: "y" })], "t");
  assert.match(goalProblems([a, twice], { ...ctx, goals: [a, twice] }).join(), /xuất hiện hai lần/);
});

test("roadmap con: chủ đề xong khi roadmap con về đích; chỉ cho một tầng", () => {
  const child = goal([node()], "child");
  const parent = goal([n("r", "R", "Xong chưa?", { goals: ["child"] })], "parent");
  const all = { ...ctx, goals: [child, parent] };
  assert.deepEqual(goalProblems([child, parent], all), []);
  const pn = parent.sections[0].nodes[0];
  assert.equal(resolveNode(pn, all).roadmaps[0].href, "#/goals/child");
  assert.deepEqual(nodeWork(parent, pn, all, empty), { done: 0, total: 1 });
  const done = { ...empty, status: { "child/a": "done" } };
  assert.equal(goalDone(child, all, done), true);
  assert.deepEqual(nodeWork(parent, pn, all, done), { done: 1, total: 1 });
  assert.equal(nodeStatus(parent, pn, all, done), "doing");
  assert.match(goalProblems([parent], { ...ctx, goals: [parent] }).join(), /"child" không tồn tại/);
  const top = goal([n("t", "T", "Xong chưa?", { goals: ["parent"] })], "top");
  assert.match(goalProblems([child, parent, top], { ...ctx, goals: [child, parent, top] }).join(), /chỉ cho một tầng/);
  const sec = { ...goal([node()], "s"), sections: [{ id: "s", title: "S", goal: "khong-co", nodes: [node()] }] };
  assert.match(goalProblems([sec], { ...ctx, goals: [sec] }).join(), /roadmap chuyên đề "khong-co" không tồn tại/);
});
