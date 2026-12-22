// Roadmap theo mục tiêu: phân giải tham chiếu của node thành liên kết thật, tính tiến độ,
// lưu trạng thái node. Hàm thuần nhận dữ liệu qua tham số để check-data và test dùng chung;
// chỉ `goalState`/`setNodeStatus` chạm localStorage.

import { store } from "./store.js";
import { orderedSessions, isDone } from "./practice.js";

export const STATUSES = ["todo", "doing", "done"];
export const STATUS_TEXT = { todo: "Chưa học", doing: "Đang học", done: "Đã nắm" };
// Khoá trạng thái: chủ đề lấy từ roadmap khác (from()) dùng khoá của bản gốc.
export const nodeKey = (goal, node) => node.as ?? `${goal.id}/${node.id}`;
export const findNode = (goals, key) => {
  const [goalId, nodeId] = key.split("/");
  const goal = goals.find((g) => g.id === goalId);
  const node = goal ? allNodes(goal).find((x) => x.id === nodeId) : null;
  return node ? { goal, node } : null;
};
export const allNodes = (goal) => goal.sections.flatMap((s) => s.nodes);

// ctx: { docs[], tracks[], programs[], goals[], fieldLabel?(id) } — toàn bộ dữ liệu của app.
// Trả về các liên kết của node theo nhóm; tham chiếu hỏng có `missing: true` (check-data G2 bắt).
export function resolveNode(node, ctx) {
  const doc = (id) => {
    const d = ctx.docs.find((x) => x.id === id);
    if (!d) return { kind: "doc", id, missing: true };
    const label = d.chapter != null ? `Ch. ${d.chapter} · ${d.title}` : d.title;
    return { kind: "doc", id, label, sub: d.group ?? ctx.fieldLabel?.(d.field) ?? null, href: `#/docs/${d.id}`, field: d.field, path: d.file };
  };
  const week = (ref) => {
    const [trackId, weekId] = ref.split(":");
    const t = ctx.tracks.find((x) => x.id === trackId);
    const w = t?.weeks.find((x) => x.id === weekId);
    if (!w || !w.items.length) return { kind: "week", id: ref, missing: true };
    return { kind: "week", id: ref, label: w.title, sub: `${t.label} · ${w.week}`, href: `#/roadmap/${t.id}/${w.items[0].id}`,
      field: t.field, items: w.items.map((i) => i.id) };
  };
  const session = (ref) => {
    const [programId, sessionId] = ref.split(":");
    const p = ctx.programs.find((x) => x.id === programId);
    const list = p ? orderedSessions(p) : [];
    const idx = list.findIndex((x) => x.id === sessionId);
    if (idx < 0) return { kind: "session", id: ref, missing: true };
    return { kind: "session", id: ref, label: list[idx].title, sub: `${p.label} · buổi ${idx + 1}`, href: `#/practice/${p.id}/${sessionId}`,
      field: p.field, program: p, sessionId, skeleton: list[idx].status === "skeleton" };
  };
  const roadmap = (id) => {
    const g = (ctx.goals ?? []).find((x) => x.id === id);
    if (!g) return { kind: "goal", id, missing: true };
    return { kind: "goal", id, label: g.title, sub: g.kind, href: `#/goals/${g.id}`, field: null, goal: g };
  };
  return {
    roadmaps: (node.goals ?? []).map(roadmap),
    read: node.docs.map(doc),
    deep: node.more.map(doc),
    lessons: node.weeks.map(week),
    practice: node.sessions.map(session),
  };
}

// Lỗi hình dạng và tham chiếu của toàn bộ roadmap (check-data G1–G3).
export function goalProblems(goals, ctx) {
  const bad = [];
  const goalIds = new Set();
  for (const g of goals) {
    if (goalIds.has(g.id)) bad.push(`mục tiêu trùng id "${g.id}"`);
    goalIds.add(g.id);
    for (const f of ["title", "kind", "desc", "outcome"]) if (!g[f]) bad.push(`${g.id}: thiếu ${f}`);
    const ids = new Set();
    const keys = allNodes(g).map((x) => nodeKey(g, x));
    for (const k of new Set(keys.filter((x, i) => keys.indexOf(x) !== i))) bad.push(`${g.id}: chủ đề "${k}" xuất hiện hai lần`);
    for (const s of g.sections) {
      if (s.goal && (s.goal === g.id || !goals.some((x) => x.id === s.goal))) bad.push(`${g.id}/${s.id}: roadmap chuyên đề "${s.goal}" không tồn tại`);
      if (!s.nodes.length) bad.push(`${g.id}/${s.id}: chặng không có node`);
      for (const node of [s, ...s.nodes]) {
        if (ids.has(node.id)) bad.push(`${g.id}: trùng id "${node.id}"`);
        ids.add(node.id);
      }
      for (const node of s.nodes) {
        const at = `${g.id}/${node.id}`;
        if (!node.t || !node.q || !node.q.trim().endsWith("?")) bad.push(`${at}: thiếu tên hoặc câu hỏi tự kiểm (phải kết thúc bằng "?")`);
        if (!node.docs.length && !node.weeks.length && !node.sessions.length && !node.goals.length) bad.push(`${at}: không có tài liệu chính, bài học, buổi thực hành hay roadmap con`);
        if (node.as) {
          const src = findNode(goals, node.as);
          if (!src || src.goal.id === g.id) bad.push(`${at}: dùng chung trạng thái với "${node.as}" không tồn tại`);
          else if (src.node.as) bad.push(`${at}: "${node.as}" tự nó cũng là bản lấy lại, phải trỏ về bản gốc`);
        }
        for (const id of node.goals) {
          const child = goals.find((x) => x.id === id);
          if (id === g.id) bad.push(`${at}: roadmap con là chính nó`);
          else if (child && allNodes(child).some((x) => x.goals.length)) bad.push(`${at}: roadmap con "${id}" lại có roadmap con (chỉ cho một tầng)`);
        }
        const r = resolveNode(node, ctx);
        for (const l of [...r.roadmaps, ...r.read, ...r.deep, ...r.lessons, ...r.practice]) if (l.missing) bad.push(`${at}: tham chiếu "${l.id}" không tồn tại`);
        const dup = [...node.docs, ...node.more].filter((x, i, a) => a.indexOf(x) !== i);
        if (dup.length) bad.push(`${at}: tài liệu lặp ${dup.join(", ")}`);
      }
    }
    if (g.sections.every((s) => s.nodes.every((x) => x.opt))) bad.push(`${g.id}: mọi node đều tuỳ chọn`);
  }
  return bad;
}

// Tài liệu không được roadmap nào dùng (kể cả phần đọc sâu).
export function unusedDocs(goals, docs) {
  const used = new Set(goals.flatMap((g) => allNodes(g).flatMap((x) => [...x.docs, ...x.more])));
  return docs.filter((d) => !used.has(d.id));
}

// ---------- Tiến độ ----------

// progress: { docsRead{}, checked{}, practiceDone{}, status{} } — ảnh chụp localStorage.
// Việc đã làm của một node: tài liệu chính đã đọc, bài học đã tick, buổi thực hành đã xong.
export function nodeWork(goal, node, ctx, progress) {
  const r = resolveNode(node, ctx);
  const units = [
    ...r.roadmaps.map((l) => goalDone(l.goal, ctx, progress)),
    ...r.read.map((l) => !!progress.docsRead[l.id]),
    ...r.lessons.map((l) => l.items.every((id) => progress.checked[id])),
    ...r.practice.map((l) => isDone(l.program, l.sessionId, progress.practiceDone)),
  ];
  return { done: units.filter(Boolean).length, total: units.length };
}

// Trạng thái hiển thị: người học tự đặt thì theo người học; chưa đặt thì "đang học"
// ngay khi có việc đã làm. "Đã nắm" không bao giờ tự bật: phải tự trả lời được câu hỏi.
export function nodeStatus(goal, node, ctx, progress) {
  const own = progress.status[nodeKey(goal, node)];
  if (STATUSES.includes(own)) return own;
  return nodeWork(goal, node, ctx, progress).done > 0 ? "doing" : "todo";
}

export function goalStats(goal, ctx, progress) {
  const core = allNodes(goal).filter((x) => !x.opt);
  const st = core.map((x) => nodeStatus(goal, x, ctx, progress));
  const done = st.filter((s) => s === "done").length;
  return { total: core.length, done, doing: st.filter((s) => s === "doing").length, pct: core.length ? Math.round((done / core.length) * 100) : 0 };
}

// Roadmap về đích khi mọi chủ đề bắt buộc đã nắm.
export function goalDone(goal, ctx, progress) {
  const st = goalStats(goal, ctx, progress);
  return st.total > 0 && st.done === st.total;
}

// Node nên học tiếp: node đang học đầu tiên, không có thì node chưa học đầu tiên (bỏ nhánh tuỳ chọn).
export function nextNode(goal, ctx, progress) {
  const core = goal.sections.flatMap((s) => s.nodes.filter((x) => !x.opt).map((node) => ({ section: s, node })));
  return core.find((x) => nodeStatus(goal, x.node, ctx, progress) === "doing")
    ?? core.find((x) => nodeStatus(goal, x.node, ctx, progress) === "todo") ?? null;
}

// ---------- localStorage ----------

export function goalProgress() {
  return {
    docsRead: store.get("docs.read", {}),
    checked: store.get("roadmap.checked", {}),
    practiceDone: store.get("practice.done", {}),
    status: store.get("goals.status", {}),
  };
}

export function setNodeStatus(goal, node, status) {
  const all = store.get("goals.status", {});
  if (status == null) delete all[nodeKey(goal, node)];
  else all[nodeKey(goal, node)] = status;
  store.set("goals.status", all);
}
