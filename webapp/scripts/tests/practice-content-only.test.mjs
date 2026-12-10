// Kiểu môi trường `none`: chương trình chỉ có nội dung, không gắn lab.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../../js/lib/practice.js";
import {
  ENV_TOOLS, programShapeProblems, sessionLabProblems, borrowProblems, baseProblems, labReferenceProblems,
} from "../practice-rules.mjs";
import { makeProgram, makeBorrowPrograms } from "./fixtures/program.mjs";

const mockOf = () => ({
  id: "m1", title: "Đề 1", durationMin: 120,
  questions: [
    { id: "q1", domain: "a", weight: 30, text: "x" },
    { id: "q2", domain: "a", weight: 30, text: "x" },
    { id: "q3", domain: "b", weight: 40, text: "x" },
  ],
});
const withMock = () => { const p = makeProgram(); p.mocks = [mockOf()]; return p; };

test("mockRecordFromScores cộng đúng theo domain", () => {
  const p = withMock();
  const r = P.mockRecordFromScores(p, p.mocks[0], { q1: 30, q2: 10, q3: 25 }, "2026-12-10");
  assert.deepEqual(r, { program: "tst", mock: "m1", date: "2026-12-10", total: 65,
    byDomain: { a: { got: 40, max: 60 }, b: { got: 25, max: 40 } } });
});

test("mockRecordFromScores: câu bỏ trống tính 0", () => {
  const p = withMock();
  const r = P.mockRecordFromScores(p, p.mocks[0], { q1: 30 }, "2026-12-10");
  assert.deepEqual(r.byDomain, { a: { got: 30, max: 60 }, b: { got: 0, max: 40 } });
});

test("mockRecordFromScores giống hệt bản ghi parseMockResult tạo từ dòng tương ứng", () => {
  const p = withMock();
  const r = P.mockRecordFromScores(p, p.mocks[0], { q1: 30, q2: 10, q3: 25 }, "2026-12-10");
  const parsed = P.parseMockResult(P.formatMockLine(r), p);
  assert.equal(parsed.ok, true);
  assert.deepEqual(r, parsed.record);
  assert.deepEqual(Object.keys(r), Object.keys(parsed.record));
  assert.equal(P.isMockRecord(r), true);
});

test("mockRecordFromScores chặn điểm ngoài 0…weight, không nguyên, câu lạ, ngày sai", () => {
  const p = withMock();
  const m = p.mocks[0];
  for (const bad of [{ q1: 31 }, { q1: -1 }, { q1: 1.5 }, { q1: NaN }, { q1: "x" }, { q9: 1 }]) {
    assert.throws(() => P.mockRecordFromScores(p, m, bad, "2026-12-10"), RangeError, JSON.stringify(bad));
  }
  assert.throws(() => P.mockRecordFromScores(p, m, {}, "2026-13-40"), RangeError);
  assert.doesNotThrow(() => P.mockRecordFromScores(p, m, { q1: 0, q2: 30 }, "2026-12-10"));
});

test("lưu hai lần cùng ngày cùng điểm không nhân đôi (qua addMockResult)", () => {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; },
  };
  try {
    const p = withMock();
    const mk = () => P.mockRecordFromScores(p, p.mocks[0], { q1: 30, q3: 20 }, "2026-12-10");
    assert.equal(P.addMockResult(mk()), true);
    assert.equal(P.addMockResult(mk()), false);
    assert.equal(P.practiceState().mock.length, 1);
  } finally { delete globalThis.localStorage; }
});

test("ENV_TOOLS nhận none; programShapeProblems không kêu", () => {
  assert.ok(ENV_TOOLS.includes("none"));
  const p = makeProgram(); p.env = { tool: "none" };
  assert.deepEqual(programShapeProblems(p), []);
});

test("luật lab trả rỗng cho chương trình none", () => {
  const p = makeProgram(); p.env = { tool: "none" };
  assert.deepEqual(sessionLabProblems(p, "x1", () => false), []);
  const q = makeProgram(); q.env = { tool: "multipass" };
  assert.ok(sessionLabProblems(q, "x1", () => false).length > 0);

  const [src, dst] = makeBorrowPrograms();
  src.env = { tool: "none" }; dst.env = { tool: "none" }; delete dst.env.base;
  const list = P.resolveBorrows([src, dst]);
  const byId = new Map(list.map((x) => [x.id, x]));
  assert.deepEqual(borrowProblems(list[1], byId, () => []), []);
  assert.deepEqual(baseProblems(list[1], byId, () => [], null), []);
});

test("borrowProblems vẫn bắt lỗi nội dung của chương trình none", () => {
  const [src, dst] = makeBorrowPrograms();
  src.env = { tool: "none" }; dst.env = { tool: "none" };
  const list = P.resolveBorrows([src, dst]);
  list[1].sessions[0].why = "";
  const byId = new Map(list.map((x) => [x.id, x]));
  assert.ok(borrowProblems(list[1], byId, () => []).some((m) => m.includes("why")));
});

test("PR15: bắt ./labs/lab trong buổi và mock của chương trình none", () => {
  const p = withMock(); p.env = { tool: "none" };
  assert.deepEqual(labReferenceProblems(p), []);
  p.sessions[0].tasks = [{ id: "t1", text: "Chạy `./labs/lab begin tst x1`" }];
  p.mocks[0].questions[0].text = "Dựng bằng ./labs/lab mock tst m1 start";
  const bad = labReferenceProblems(p);
  assert.equal(bad.length, 2, bad.join("|"));
  assert.ok(bad.some((m) => m.includes("tst/x1") && m.includes("tasks[0].text")));
  assert.ok(bad.some((m) => m.includes("tst/m1") && m.includes("questions[0].text")));
});

test("PR15: chương trình có lab (multipass/local) không bị bắt", () => {
  const p = withMock(); p.env = { tool: "local" };
  p.sessions[0].tasks = [{ id: "t1", text: "./labs/lab begin tst x1" }];
  assert.deepEqual(labReferenceProblems(p), []);
});

// ---- Giao diện: DOM giả tối thiểu để dựng trang thật ----
const realSetTimeout = globalThis.setTimeout;
function makeDom() {
  globalThis.setTimeout = (f, ms, ...a) => { const t = realSetTimeout(f, ms, ...a); t.unref?.(); return t; };
  class Text { constructor(t) { this.nodeType = 3; this.data = t; } get textContent() { return this.data; } }
  class El {
    constructor(tag) {
      this.nodeType = 1; this.tagName = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.value = ""; this.disabled = false;
      this.classList = { toggle() {}, add() {}, remove() {} }; this.style = {}; this._html = "";
    }
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === "value") this.value = String(v); }
    getAttribute(k) { return this.attrs[k] ?? null; }
    append(...n) { this.children.push(...n); }
    replaceChildren(...n) { this.children = n; }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
    set innerHTML(v) { this._html = v; }
    get innerHTML() { return this._html; }
    set textContent(v) { this.children = [new Text(v)]; }
    get textContent() { return this._html + this.children.map((c) => c.textContent).join(" "); }
    querySelector() { return null; } querySelectorAll() { return []; }
    remove() {}
    click() { for (const f of this.listeners.click || []) f({}); }
    all(pred, out = []) { if (pred(this)) out.push(this); for (const c of this.children) if (c.all) c.all(pred, out); return out; }
  }
  globalThis.document = {
    createElement: (t) => new El(t), createTextNode: (t) => new Text(String(t)),
    getElementById: () => null, body: new El("body"), head: new El("head"), documentElement: new El("html"),
    addEventListener() {}, removeEventListener() {},
  };
  globalThis.window = { addEventListener() {}, dispatchEvent() {} };
  globalThis.location = { hash: "", replace() {} };
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; },
  };
  return { El, mem };
}

async function renderView(params) {
  const { El, mem } = makeDom();
  const V = await import("../../js/views/practice.js");
  const root = new El("div");
  V.render(root, params);
  return { root, El, mem, V };
}

test("view: ckad (none) không còn khối lab, ssia vẫn đủ khối lab", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  const byId = new Map(PROGRAMS.map((x) => [x.id, x]));
  const ssia = byId.get("ssia");
  assert.equal(ssia.env.tool, "local");
  let sawState = false, sawVerifyOut = false, sawCmd = false;
  for (const s of ssia.sessions.filter(P.isPublished)) {
    const { root } = await renderView([ssia.id, s.id]);
    const t = root.textContent;
    if (s.stateIn && t.includes("Trạng thái đầu vào")) sawState = true;
    if (s.outcome?.verifyOutput && t.includes("Output kỳ vọng")) sawVerifyOut = true;
    if (t.includes("./labs/lab")) sawCmd = true;
  }
  assert.ok(sawState && sawVerifyOut && sawCmd, `ssia: state=${sawState} verifyOutput=${sawVerifyOut} lab=${sawCmd}`);

  for (const id of ["cka", "ckad"]) {
    const prog = byId.get(id);
    assert.equal(prog.env.tool, "none");
    for (const s of prog.sessions.filter((x) => P.isPublished(x) && x.kind !== "borrow").slice(0, 6)) {
      const { root } = await renderView([id, s.id]);
      const t = root.textContent;
      assert.ok(!t.includes("Trạng thái đầu vào") && !t.includes("Trạng thái đầu ra") && !t.includes("Output kỳ vọng"), `${id}/${s.id}`);
    }
  }
});

test("view: buổi mượn của ckad không có khối restore, vẫn có nút sang buổi đầy đủ", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  const ckad = PROGRAMS.find((x) => x.id === "ckad");
  const borrowed = ckad.sessions.filter((s) => s.kind === "borrow" && P.isPublished(s));
  assert.ok(borrowed.length > 0);
  for (const s of borrowed) {
    const { root } = await renderView(["ckad", s.id]);
    const t = root.textContent;
    assert.ok(!t.includes("Trước buổi này"), `${s.id}: khối restore`);
    assert.ok(!t.includes("labs/lab") && !/lab restore/.test(t), `${s.id}: lệnh restore`);
    const links = root.all((e) => e.tagName === "a" && (e.attrs.href || "").startsWith(`#/practice/${s.borrow.program}/${s.borrow.session}`));
    assert.ok(links.length >= 1, s.id);
  }
});

test("view: mock không có lệnh chấm dùng form tự chấm, chặn điểm sai, lưu không nhân đôi", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  const cka = PROGRAMS.find((x) => x.id === "cka");
  const mock = cka.mocks[0];
  const { root, mem } = await renderView(["cka", "mock", mock.id]);
  const inputs = root.all((e) => e.tagName === "input" && e.attrs.type === "number");
  assert.equal(inputs.length, mock.questions.length);
  const save = root.all((e) => e.tagName === "button" && e.textContent.includes("Lưu điểm"))[0];
  assert.ok(save);
  assert.ok(!root.textContent.includes("devprep-mock"));
  // Điểm ngoài khoảng bị chặn, không lưu.
  inputs[0].value = String(mock.questions[0].weight + 1);
  save.click();
  assert.ok(root.all((e) => e.attrs.role === "alert")[0].textContent.length > 0);
  assert.equal(mem.get("kubeprep.practice.mock"), undefined);
  // Điểm hợp lệ: lưu một lần, bấm lần hai không nhân đôi.
  inputs[0].value = String(mock.questions[0].weight);
  save.click(); save.click();
  const saved = JSON.parse(mem.get("kubeprep.practice.mock"));
  assert.equal(saved.length, 1);
  const parsed = P.parseMockResult(P.formatMockLine(saved[0]), cka);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.record, saved[0]);
  // Mỗi câu có lời giải để mở.
  assert.ok(root.all((e) => e.tagName === "details").length >= mock.questions.filter((q) => q.solution).length);
});

test("view: lịch sử mock đã lưu từ dòng devprep-mock vẫn hiện", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  const cka = PROGRAMS.find((x) => x.id === "cka");
  const m = cka.mocks[0];
  const per = {};
  for (const q of m.questions) { per[q.domain] ??= 0; per[q.domain] += q.weight; }
  const line = `devprep-mock:v1:cka:${m.id}:2026-11-01:` + cka.exam.domains.map((d) => `${d.id}=${per[d.id] ?? 0}/${per[d.id] ?? 0}`).join(",");
  const rec = P.parseMockResult(line, cka).record;
  makeDom();
  localStorage.setItem("kubeprep.practice.mock", JSON.stringify([rec]));
  const V = await import("../../js/views/practice.js");
  const root = document.createElement("div");
  localStorage.setItem("kubeprep.practice.mock", JSON.stringify([rec]));
  V.render(root, ["cka", "mock"]);
  assert.ok(root.textContent.includes("2026-11-01"), root.textContent.slice(0, 300));
});

test("view: buổi mock hiện đủ khối bài học (d17 có nhiệm vụ và kết quả), vẫn có liên kết sang đề", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  const ckad = PROGRAMS.find((x) => x.id === "ckad");
  const d17 = ckad.sessions.find((s) => s.id === "d17");
  assert.equal(d17.kind, "mock");
  const { root } = await renderView(["ckad", "d17"]);
  const t = root.textContent;
  assert.ok(t.includes("Lượt 1"), "nhiệm vụ d17");
  assert.ok(t.includes("Tư duy"), "tư duy");
  assert.ok(t.includes("Làm đề mock"), "khối liên kết");
  assert.ok(root.all((e) => e.tagName === "a" && e.attrs.href === "#/practice/ckad/mock").length >= 1);
  for (const [pid, sid] of [["cka", "s52"], ["cka", "s53"], ["ckad", "d16"]]) {
    const r = await renderView([pid, sid]);
    const prog = PROGRAMS.find((x) => x.id === pid);
    const s = prog.sessions.find((x) => x.id === sid);
    assert.ok(r.root.textContent.includes("Tư duy"), `${pid}/${sid}`);
    assert.ok(r.root.textContent.includes((s.tasks[0].title || s.tasks[0].text).slice(0, 12)), `${pid}/${sid} task`);
  }
});

test("view: trang chủ chương trình none không có bước Khởi động lab, ssia vẫn có", async () => {
  const { PROGRAMS } = await import("../../js/data/practice/index.js");
  for (const id of ["cka", "ckad"]) {
    const { root } = await renderView([id]);
    const t = root.textContent;
    assert.ok(!t.includes("Khởi động lab"), id);
    assert.ok(t.includes("Ôn nhanh buổi trước") && t.includes("Vào buổi"), id);
    const dots = root.all((e) => e.attrs.class === "step-dot").map((e) => e.textContent.trim());
    assert.deepEqual(dots, ["1", "2"], `${id} đánh số lại`);
  }
  const { root } = await renderView(["ssia"]);
  assert.ok(root.textContent.includes("Chuẩn bị workspace"), "bước khởi động của ssia (nhãn riêng)");
  const dots = root.all((e) => e.attrs.class === "step-dot").map((e) => e.textContent.trim());
  assert.deepEqual(dots, ["1", "2", "3"]);
});
