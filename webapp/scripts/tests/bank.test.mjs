// Ngân hàng đề: chia theo tỷ trọng, ngẫu nhiên lặp lại được, bộ đề hằng ngày, ra đề, chấm, tiến độ, thử thách,
// và bộ đọc tệp nguồn câu hỏi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DAY } from "../../js/lib/review.js";
import { allocate, rng, hashSeed, shuffled, newSeed, cleanSeed, statusOf, applyResult, pickDaily, composeExam, scoreExam,
  coverage, weakComps, pace, tierOf, challengeList, pickChallenge, pickWeak, dailyStreak, EXAM_SIZES, SPECIALS } from "../../js/lib/bank.js";
import { parseBank, validateTasks, toRecord } from "../bank-lib.mjs";
import { dayKey } from "../../js/lib/activity.js";

const NOW = new Date(2026, 11, 23, 10).getTime();
const sum = (o) => Object.values(o).reduce((a, x) => a + x, 0);

// Kỳ thi giả: 3 domain 50/30/20, mỗi domain 2 năng lực, mỗi năng lực 6 câu (36 câu).
const exam = {
  passPct: 66,
  domains: [{ id: "a", label: "A", weight: 50 }, { id: "b", label: "B", weight: 30 }, { id: "c", label: "C", weight: 20 }],
  competencies: ["a1", "a2", "b1", "b2", "c1", "c2"].map((id) => ({ id, domain: id[0], text: `Năng lực ${id}` })),
};
const tasks = exam.competencies.flatMap((c) => Array.from({ length: 6 }, (_, i) =>
  ({ id: `x-${c.id}-0${i + 1}`, comp: c.id, domain: c.domain, level: (i % 3) + 1, minutes: 4 + i })));
const topics = [{ id: "ta", title: "A", comps: ["a1", "a2"] }, { id: "tb", title: "B+C", comps: ["b1", "b2", "c1", "c2"] }];
const done = (result, at = NOW, secs = null) => applyResult(null, result, secs, at);

test("allocate: chia theo tỷ trọng bằng số dư lớn nhất, tổng luôn đúng", () => {
  assert.deepEqual(allocate(10, exam.domains), { a: 5, b: 3, c: 2 });
  assert.deepEqual(allocate(16, exam.domains), { a: 8, b: 5, c: 3 });
  for (const n of [1, 3, 4, 7, 16, 33]) assert.equal(sum(allocate(n, exam.domains)), n);
  assert.deepEqual(allocate(0, exam.domains), { a: 0, b: 0, c: 0 });
});

test("allocate: phần bị chặn bởi cap thì số dư chuyển sang phần khác, không vượt tổng sức chứa", () => {
  const out = allocate(10, [{ id: "a", weight: 50, cap: 1 }, { id: "b", weight: 30 }, { id: "c", weight: 20 }]);
  assert.equal(out.a, 1);
  assert.equal(sum(out), 10);
  assert.equal(sum(allocate(10, [{ id: "a", weight: 1, cap: 2 }, { id: "b", weight: 1, cap: 3 }])), 5);
});

test("ngẫu nhiên có hạt giống: cùng hạt giống ra cùng dãy, khác hạt giống ra dãy khác", () => {
  const a = rng("abc"), b = rng("abc"), c = rng("abd");
  const seq = (r) => Array.from({ length: 5 }, () => r());
  const sa = seq(a);
  assert.deepEqual(sa, seq(b));
  assert.notDeepEqual(sa, seq(c));
  assert.ok(sa.every((x) => x >= 0 && x < 1));
  assert.equal(hashSeed("x"), hashSeed("x"));
  const list = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(shuffled(list, rng("s")), shuffled(list, rng("s")));
  assert.deepEqual(shuffled(list, rng("s")).slice().sort(), list);
  assert.deepEqual(list, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("mã đề: 5 ký tự không có ký tự dễ nhầm; cleanSeed chuẩn hoá chữ người dùng gõ", () => {
  assert.match(newSeed(rng("k")), /^[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(cleanSeed(" ab-c 23! "), "ABC23");
  assert.equal(cleanSeed("abcdefghijkl"), "ABCDEFGH");
  assert.equal(cleanSeed(null), "");
});

test("applyResult và statusOf: chưa làm → new, fail → weak, pass → ok rồi đến hạn → due", () => {
  assert.equal(statusOf(undefined, NOW), "new");
  const f = done("fail");
  assert.equal(statusOf(f, NOW), "weak");
  assert.equal(f.n, 1);
  assert.equal(f.pass, 0);
  const p = applyResult(f, "pass", 200, NOW);
  assert.equal(p.n, 2);
  assert.equal(p.pass, 1);
  assert.equal(p.best, 200);
  assert.equal(p.t, 200);
  assert.equal(statusOf(p, NOW), "ok");
  assert.equal(statusOf(p, p.due + DAY), "due");
  assert.equal(applyResult(p, "pass", 150, NOW).best, 150);
  assert.equal(applyResult(p, "partial", 90, NOW).best, 200, "làm một phần không cải thiện thành tích thời gian");
  assert.throws(() => applyResult(null, "great"), RangeError);
});

test("applyResult: làm đúng lâu quay lại hơn làm một phần; chưa được thì quay lại ngay trong ngày", () => {
  const pass = done("pass"), partial = done("partial"), fail = done("fail");
  assert.ok(pass.due > partial.due);
  assert.ok(partial.due >= fail.due);
  assert.ok(fail.due <= NOW + DAY);
});

test("pickDaily: đủ số câu, không trùng, lặp lại được theo hạt giống", () => {
  const args = { tasks, stats: {}, exam, n: 5, seed: "2026-12-23:x", now: NOW };
  const a = pickDaily(args);
  assert.equal(a.length, 5);
  assert.equal(new Set(a).size, 5);
  assert.deepEqual(a, pickDaily(args));
  assert.deepEqual(a, pickDaily({ ...args, tasks: tasks.slice().reverse() }), "không phụ thuộc thứ tự mảng câu hỏi");
  const days = new Set(Array.from({ length: 6 }, (_, i) => pickDaily({ ...args, seed: `d${i}` }).join()));
  assert.ok(days.size > 1, "ngày khác nhau cho bộ đề khác nhau");
});

test("pickDaily: câu mới chia theo tỷ trọng domain", () => {
  const ids = pickDaily({ tasks, stats: {}, exam, n: 10, seed: "s", now: NOW });
  const count = (d) => ids.filter((id) => id.startsWith(`x-${d}`)).length;
  assert.deepEqual([count("a"), count("b"), count("c")], [5, 3, 2]);
});

test("pickDaily: câu làm lại tối đa 40% khi còn câu mới, câu chưa làm được đứng trước câu đến hạn", () => {
  const stats = {};
  for (const t of tasks.slice(0, 4)) stats[t.id] = done("fail", NOW - DAY);
  for (const t of tasks.slice(6, 10)) stats[t.id] = done("pass", NOW - 30 * DAY);
  const ids = pickDaily({ tasks, stats, exam, n: 5, seed: "s", now: NOW });
  const back = ids.filter((id) => stats[id]);
  assert.equal(back.length, 2);
  assert.ok(back.every((id) => stats[id].r === "fail"));
});

test("pickDaily: hết câu mới thì lấy câu làm lại rồi tới câu lâu chưa làm", () => {
  const stats = Object.fromEntries(tasks.map((t, i) => [t.id, done("pass", NOW - (i + 1) * 1000)]));
  const ids = pickDaily({ tasks, stats, exam, n: 5, seed: "s", now: NOW });
  assert.equal(ids.length, 5);
  assert.deepEqual(ids.slice().sort(), tasks.slice(-5).map((t) => t.id).sort(), "năm câu làm lâu nhất");
  assert.equal(pickDaily({ tasks: tasks.slice(0, 3), stats: {}, exam, n: 5, seed: "s", now: NOW }).length, 3);
});

test("composeExam: số câu theo tỷ trọng domain, điểm tổng 100, lặp lại được theo mã đề", () => {
  for (const size of EXAM_SIZES) {
    const e = composeExam({ tasks, exam, n: size.n, seed: "ABC23", now: NOW });
    assert.equal(e.ids.length, size.n);
    assert.equal(new Set(e.ids).size, size.n);
    assert.equal(sum(e.weights), 100);
    assert.ok(Object.values(e.weights).every((w) => w >= 1));
    const want = allocate(size.n, exam.domains);
    for (const d of exam.domains) assert.equal(e.ids.filter((id) => id.startsWith(`x-${d.id}`)).length, want[d.id], `${size.id}/${d.id}`);
    assert.deepEqual(e, composeExam({ tasks: tasks.slice().reverse(), exam, n: size.n, seed: "ABC23", now: NOW }));
  }
  assert.notDeepEqual(composeExam({ tasks, exam, n: 8, seed: "A" }).ids, composeExam({ tasks, exam, n: 8, seed: "B" }).ids);
});

test("composeExam: có thời gian làm bài thì đề được chỉnh cho vừa 80–100% thời gian, vẫn đúng số câu mỗi domain", () => {
  const mins = (e) => e.ids.reduce((a, id) => a + tasks.find((t) => t.id === id).minutes, 0);
  const want = allocate(16, exam.domains);
  let changed = 0;
  for (let i = 0; i < 30; i++) {
    const raw = composeExam({ tasks, exam, n: 16, seed: `s${i}`, now: NOW });
    for (const limit of [90, 120]) {
      const e = composeExam({ tasks, exam, n: 16, seed: `s${i}`, minutes: limit, now: NOW });
      assert.ok(mins(e) <= limit && mins(e) >= limit * 0.8, `mã s${i}, ${limit} phút: ${mins(e)}`);
      assert.equal(new Set(e.ids).size, 16);
      assert.equal(Object.values(e.weights).reduce((a, x) => a + x, 0), 100);
      for (const d of exam.domains) assert.equal(e.ids.filter((id) => id.startsWith(`x-${d.id}`)).length, want[d.id]);
      assert.deepEqual(e, composeExam({ tasks, exam, n: 16, seed: `s${i}`, minutes: limit, now: NOW }));
      if (mins(raw) !== mins(e)) changed += 1;
    }
  }
  assert.ok(changed > 0, "ít nhất một đề phải được chỉnh");
});

test("composeExam: chỉnh thời gian không đưa câu kém ưu tiên vào thay câu được ưu tiên", () => {
  const stats = Object.fromEntries(tasks.map((t) => [t.id, done("pass")]));
  const fresh = tasks.filter((t) => t.minutes >= 8).map((t) => t.id);
  for (const id of fresh) delete stats[id];
  const e = composeExam({ tasks, exam, n: 8, seed: "S", stats, prefer: "new", minutes: 40, now: NOW });
  assert.ok(e.ids.every((id) => fresh.includes(id)), "đề quá dài nhưng không có câu chưa làm nào ngắn hơn để đổi");
});

test("composeExam: câu dài nhận nhiều điểm hơn câu ngắn", () => {
  const e = composeExam({ tasks, exam, n: 8, seed: "W", now: NOW });
  const byMin = e.ids.map((id) => tasks.find((t) => t.id === id)).sort((a, b) => a.minutes - b.minutes);
  assert.ok(e.weights[byMin.at(-1).id] >= e.weights[byMin[0].id]);
});

test("composeExam: prefer new/weak đưa câu chưa làm hoặc chưa được vào trước", () => {
  const stats = Object.fromEntries(tasks.map((t) => [t.id, done("pass")]));
  const fresh = ["x-a1-01", "x-a2-02", "x-b1-03", "x-c1-04"];
  for (const id of fresh) delete stats[id];
  const e = composeExam({ tasks, exam, n: 4, seed: "S", stats, prefer: "new", now: NOW });
  assert.deepEqual(e.ids.slice().sort(), ["x-a1-01", "x-a2-02", "x-b1-03", "x-c1-04"]);
  for (const id of fresh) stats[id] = done("fail");
  const w = composeExam({ tasks, exam, n: 4, seed: "T", stats, prefer: "weak", now: NOW });
  assert.deepEqual(w.ids.slice().sort(), fresh.slice().sort());
});

test("scoreExam: một phần tính nửa điểm, thiếu chấm là 0, đậu theo passPct", () => {
  const ids = ["x-a1-01", "x-a2-01", "x-b1-01", "x-c1-01"];
  const weights = { "x-a1-01": 40, "x-a2-01": 30, "x-b1-01": 20, "x-c1-01": 10 };
  const s = scoreExam({ tasks, exam, ids, weights, marks: { "x-a1-01": "pass", "x-a2-01": "partial", "x-b1-01": "fail" } });
  assert.equal(s.total, 55);
  assert.equal(s.pass, false);
  assert.deepEqual(s.byDomain, { a: { got: 55, max: 70 }, b: { got: 0, max: 20 }, c: { got: 0, max: 10 } });
  const all = scoreExam({ tasks, exam, ids, weights, marks: Object.fromEntries(ids.map((id) => [id, "pass"])) });
  assert.equal(all.total, 100);
  assert.equal(all.pass, true);
  assert.equal(scoreExam({ tasks, exam, ids: [], weights: {}, marks: {} }).total, 0);
  const edge = scoreExam({ tasks, exam, ids, weights: { "x-a1-01": 66, "x-a2-01": 34 }, marks: { "x-a1-01": "pass" } });
  assert.equal(edge.total, 66);
  assert.equal(edge.pass, true, "đúng bằng điểm đậu là đậu");
});

test("coverage: đếm theo domain và năng lực; mức sẵn sàng tính theo tỷ trọng", () => {
  const stats = {};
  for (const t of tasks.filter((t) => t.domain === "a")) stats[t.id] = done("pass");
  stats["x-b1-01"] = done("fail");
  stats["x-b1-02"] = done("partial", NOW - 30 * DAY);
  const cov = coverage(tasks, stats, exam, NOW);
  assert.deepEqual({ ...cov.domains.a, score: 0 }, { total: 12, seen: 12, solid: 12, weak: 0, due: 0, score: 0 });
  assert.equal(cov.domains.b.seen, 2);
  assert.equal(cov.domains.b.weak, 1);
  assert.equal(cov.domains.b.due, 1);
  assert.equal(cov.comps.b1.score, 0.5);
  assert.equal(cov.all.total, 36);
  assert.equal(cov.all.seen, 14);
  assert.equal(cov.ready, 50, "làm vững trọn domain 50% thì sẵn sàng 50%");
  assert.equal(coverage(tasks, {}, exam, NOW).ready, 0);
});

test("weakComps: cần ít nhất hai câu đã làm, điểm trung bình dưới 80%, yếu nhất đứng trước", () => {
  const stats = { "x-b1-01": done("fail"), "x-b1-02": done("fail"), "x-c1-01": done("partial"), "x-c1-02": done("pass"), "x-a1-01": done("fail"),
    "x-a2-01": done("pass"), "x-a2-02": done("pass") };
  const weak = weakComps(coverage(tasks, stats, exam, NOW), exam);
  assert.deepEqual(weak.map((c) => c.id), ["b1", "c1"]);
  assert.equal(weak[0].avg, 0);
  assert.equal(weak[1].avg, 0.75);
});

test("pickWeak: rút từ năng lực yếu, câu chưa làm được đứng trước; chưa có điểm yếu thì rỗng", () => {
  assert.deepEqual(pickWeak({ tasks, stats: {}, exam, seed: "s", now: NOW }), []);
  const stats = { "x-b1-01": done("fail"), "x-b1-02": done("fail") };
  const ids = pickWeak({ tasks, stats, exam, n: 4, seed: "s", now: NOW });
  assert.equal(ids.length, 4);
  assert.deepEqual(ids.slice(0, 2).sort(), ["x-b1-01", "x-b1-02"]);
  assert.ok(ids.every((id) => id.startsWith("x-b1")));
});

test("pace: trung vị thời gian làm so với mục tiêu, cần ít nhất ba câu có ghi giờ", () => {
  const t = tasks.slice(0, 3);
  assert.equal(pace(tasks, { [t[0].id]: done("pass", NOW, t[0].minutes * 60) }), null);
  const stats = { [t[0].id]: done("pass", NOW, t[0].minutes * 60), [t[1].id]: done("pass", NOW, t[1].minutes * 120), [t[2].id]: done("pass", NOW, t[2].minutes * 30) };
  assert.equal(pace(tasks, stats), 1);
});

test("tierOf: ba hạng theo điểm; Thuần thục đòi xong trong giờ", () => {
  assert.equal(tierOf(59), null);
  assert.equal(tierOf(60).id, "bronze");
  assert.equal(tierOf(75).id, "silver");
  assert.equal(tierOf(90).id, "gold");
  assert.equal(tierOf(100, false).id, "silver");
});

test("challengeList và pickChallenge: chủ đề rút đúng năng lực, thử thách đặc biệt rút đúng điều kiện", () => {
  const list = challengeList({ tasks, stats: {}, topics, now: NOW });
  assert.deepEqual(list.map((c) => c.id), ["ta", "tb", ...SPECIALS.map((s) => s.id)]);
  const ta = list[0];
  assert.equal(ta.n, 5);
  assert.equal(ta.size, 12);
  assert.ok(ta.minutes > 0 && ta.minutes % 5 === 0);
  assert.equal(list.find((c) => c.id === "retry").n, 0, "chưa có câu làm hỏng thì không rút được");
  const ids = pickChallenge({ tasks, stats: {}, challenge: ta, topics, seed: "s", now: NOW });
  assert.equal(ids.length, 5);
  assert.ok(ids.every((id) => /^x-a[12]-/.test(id)));
  assert.deepEqual(ids, pickChallenge({ tasks, stats: {}, challenge: ta, topics, seed: "s", now: NOW }));
  const hard = pickChallenge({ tasks, stats: {}, challenge: list.find((c) => c.id === "hard"), topics, seed: "s", now: NOW });
  assert.ok(hard.length === 4 && hard.every((id) => tasks.find((t) => t.id === id).level === 3));
  const stats = { "x-a1-03": done("fail") };
  const again = pickChallenge({ tasks, stats, challenge: ta, topics, seed: "z", now: NOW });
  assert.equal(again[0], "x-a1-03", "câu chưa làm được đứng đầu");
  const retry = challengeList({ tasks, stats, topics, now: NOW }).find((c) => c.id === "retry");
  assert.deepEqual(pickChallenge({ tasks, stats, challenge: retry, topics, seed: "z", now: NOW }), ["x-a1-03"]);
});

test("dailyStreak: đếm các ngày liền nhau; hôm nay chưa làm thì tính từ hôm qua", () => {
  const key = (back) => dayKey(new Date(NOW - back * DAY));
  const entry = { cert: "x", n: 5, pass: 3 };
  assert.equal(dailyStreak({}, NOW), 0);
  assert.equal(dailyStreak({ [key(0)]: entry, [key(1)]: entry, [key(2)]: entry }, NOW), 3);
  assert.equal(dailyStreak({ [key(1)]: entry, [key(2)]: entry }, NOW), 2);
  assert.equal(dailyStreak({ [key(2)]: entry, [key(3)]: entry }, NOW), 0);
  assert.equal(dailyStreak({ [key(0)]: entry, [key(2)]: entry }, NOW), 1);
});

// ---------- Tệp nguồn câu hỏi ----------

const SAMPLE = `@@@ x-a1-01
comp: a1
level: 2
minutes: 6
title: Tạo Deployment với ba replica
context: namespace \`shop\`
docs: Deployments | https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
refs: doc-1
@@task
Tạo Deployment \`web\` trong namespace \`shop\` dùng image \`nginx:1.27\` với ba replica và bảo đảm mọi Pod ở trạng thái Ready.
@@setup
\`\`\`bash
kubectl create namespace shop
\`\`\`
@@solution
Một lệnh là đủ, sau đó chờ rollout xong rồi mới chuyển sang câu khác để chắc chắn ba Pod đã sẵn sàng.

\`\`\`bash
kubectl -n shop create deployment web --image=nginx:1.27 --replicas=3
kubectl -n shop rollout status deployment web
\`\`\`
@@check
\`\`\`bash
kubectl -n shop get deployment web   # READY 3/3
\`\`\`
@@traps
- Quên \`-n shop\` thì Deployment rơi vào namespace mặc định và câu này không có điểm.
`;
const OPTS = { cert: "x", comp: "a1", compIds: new Set(["a1"]), docIds: new Set(["doc-1"]) };

test("parseBank: đọc đủ các phần của một câu và đổi thành bản ghi", () => {
  const { tasks: parsed, errors } = parseBank(SAMPLE);
  assert.deepEqual(errors, []);
  assert.equal(parsed.length, 1);
  assert.deepEqual(validateTasks(parsed, OPTS), []);
  const r = toRecord(parsed[0], "a");
  assert.deepEqual(Object.keys(r), ["id", "comp", "domain", "level", "minutes", "title", "context", "task", "setup", "solution", "check", "traps", "docs", "refs"]);
  assert.equal(r.id, "x-a1-01");
  assert.equal(r.domain, "a");
  assert.equal(r.level, 2);
  assert.equal(r.minutes, 6);
  assert.deepEqual(r.docs, [{ label: "Deployments", href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/" }]);
  assert.deepEqual(r.refs, ["doc-1"]);
  assert.equal(r.traps.length, 1);
  assert.ok(r.solution.includes("```bash"));
});

test("validateTasks: bắt lỗi id, mức, thời gian, lời giải không có mã, tài liệu lạ, link ngoài danh sách", () => {
  const broken = (from, to) => {
    const { tasks: parsed, errors } = parseBank(SAMPLE.replace(from, to));
    return [...errors, ...validateTasks(parsed, OPTS)];
  };
  assert.ok(broken("@@@ x-a1-01", "@@@ x-a1-02").length, "id không bắt đầu từ 01");
  assert.ok(broken("level: 2", "level: 4").length);
  assert.ok(broken("minutes: 6", "minutes: 40").length);
  assert.ok(broken("comp: a1", "comp: zz").length);
  assert.ok(broken("refs: doc-1", "refs: doc-9").length);
  assert.ok(broken("https://kubernetes.io/docs/concepts/workloads/controllers/deployment/", "https://example.com/x").length);
  assert.ok(broken(/```bash\nkubectl -n shop create[\s\S]*?```\n/, "Chỉ có lời, không có lệnh nào ở đây cả.\n").length, "lời giải thiếu khối mã");
  assert.ok(broken("- Quên", "Quên").length, "bẫy phải là gạch đầu dòng");
  assert.ok(broken("@@check", "@@kiem").length, "phần lạ");
});
