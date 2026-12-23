// Roadmap theo mục tiêu (`#/goals`, `#/goals/<id>`): bản đồ kiểu roadmap.sh.
// Trục chính ở giữa là các chặng; chủ đề toả ra hai bên, nối bằng đường cong.
// Bấm một chủ đề mở bảng bên phải: câu hỏi tự kiểm, trạng thái, và đường dẫn tới
// tài liệu, bài học, buổi thực hành của dự án. Màn hẹp: một cột, không vẽ đường nối.

import { h, pageHead, openOverlay, answerDetails } from "../lib/ui.js";
import { icon } from "../lib/icons.js";
import { store } from "../lib/store.js";
import { goToField } from "../lib/field.js";
import { GOALS, GOAL_KINDS, getGoal } from "../data/goals.js";
import { FIELDS } from "../data/fields.js";
import { allDocs, allTracks } from "../data/index.js";
import { PROGRAMS } from "../data/practice/index.js";
import { isDone } from "../lib/practice.js";
import {
  STATUSES, STATUS_TEXT, resolveNode, nodeWork, nodeStatus, goalStats, goalDone, nextNode, goalProgress, setNodeStatus, findNode, nodeKey,
} from "../lib/goals.js";
import { loadState, unenrol, LEVEL_TEXT } from "../lib/review.js";
import { goalNodeMemory, getItem, goalAnswer, sync as syncReview } from "../lib/review-app.js";
import { untilText } from "./review.js";

const ctx = { docs: allDocs, tracks: allTracks, programs: PROGRAMS, goals: GOALS, fieldLabel: (id) => FIELDS[id]?.label ?? null };
const SVG = "http://www.w3.org/2000/svg";
let observer = null;

export function cleanup() {
  observer?.disconnect();
  observer = null;
}

export function render(root, params) {
  const goal = params[0] ? getGoal(params[0]) : null;
  if (goal) renderGoal(root, goal);
  else renderIndex(root);
}

// ---------- Danh sách mục tiêu ----------

export function goalRows(goals = GOALS, progress = goalProgress()) {
  return h("ul", { class: "row-list" }, goals.map((g) => {
    const st = goalStats(g, ctx, progress);
    return h("li", {}, h("a", { class: "row-link", href: `#/goals/${g.id}` },
      h("span", { class: "row-text" }, h("strong", {}, g.title), h("small", {}, g.desc)),
      h("span", { class: "row-figure" },
        h("strong", {}, `${st.done}/${st.total}`),
        h("small", {}, st.doing ? `chủ đề, ${st.doing} đang học` : "chủ đề đã nắm"),
        h("span", { class: `progress thin tone-${g.tone}` }, h("span", { style: `width:${st.pct}%` })))));
  }));
}

// Trang Tổng quan: roadmap đang học trước, rồi tới các roadmap còn lại theo thứ tự khai báo.
export function homeGoals(limit = 5) {
  const progress = goalProgress();
  const started = (g) => { const st = goalStats(g, ctx, progress); return st.done + st.doing > 0 && st.done < st.total; };
  const picked = [...GOALS.filter(started), ...GOALS.filter((g) => !started(g))].slice(0, limit);
  return { rows: goalRows(picked, progress), total: GOALS.length };
}

function renderIndex(root) {
  const progress = goalProgress();
  const page = h("div", { class: "page" });
  page.append(
    pageHead("Roadmap", "Mỗi roadmap là một đích. Chọn một cái, đi từ trên xuống, bấm vào một chủ đề để mở tài liệu, bài học và buổi thực hành của nó."),
    ...GOAL_KINDS.map((k) => {
      const goals = GOALS.filter((g) => g.kind === k.id);
      return goals.length ? h("section", { class: "goal-group" },
        h("h2", {}, k.id), h("p", { class: "muted" }, k.note), goalRows(goals, progress)) : null;
    }));
  root.append(page);
}

// ---------- Bản đồ của một mục tiêu ----------

// Ít chủ đề thì dồn một bên, đổi bên theo chặng; nhiều thì chia đôi.
// Roadmap dự án (`sides: "split"`): việc phải làm bên trái, chủ đề nên đọc trước bên phải.
function splitSides(nodes, index, mode) {
  if (mode === "split") return [nodes.filter((x) => !x.opt), nodes.filter((x) => x.opt)];
  if (nodes.length <= 3) return index % 2 ? [nodes, []] : [[], nodes];
  const half = Math.ceil(nodes.length / 2);
  return [nodes.slice(0, half), nodes.slice(half)];
}

function renderGoal(root, goal) {
  let progress = goalProgress();
  const page = h("div", { class: "page page-wide" });
  const buttons = new Map(); // id node → { btn, meta, node }

  const statLine = h("p", { class: "rm-stat" });
  const nextBtn = h("button", { class: "btn btn-primary", type: "button" });
  const bar = h("span", {});
  const reviewLink = h("a", { class: "rm-review", href: "#/review", hidden: true });

  function refresh() {
    progress = goalProgress();
    const st = goalStats(goal, ctx, progress);
    statLine.textContent = `Đã nắm ${st.done} trên ${st.total} chủ đề${st.doing ? `, đang học ${st.doing}` : ""}.`;
    bar.style.width = `${st.pct}%`;
    // Bản đồ trí nhớ: chủ đề đã nắm mà đến hạn ôn thì nhạt dần, quá hạn lâu thì báo "đang quên".
    const memory = syncReview();
    let needReview = 0;
    for (const { btn, meta, node } of buttons.values()) {
      const status = nodeStatus(goal, node, ctx, progress);
      const work = nodeWork(goal, node, ctx, progress);
      const mem = status === "done" ? goalNodeMemory(nodeKey(goal, node), memory)?.level : null;
      const stale = mem === "due" || mem === "fading";
      if (stale) needReview++;
      btn.className = `rm-node is-${status}${node.opt ? " is-opt" : ""}${stale ? ` mem-${mem}` : ""}`;
      btn.setAttribute("aria-label", `${node.t}, ${STATUS_TEXT[status].toLowerCase()}${stale ? `, ${LEVEL_TEXT[mem].toLowerCase()}` : ""}${node.opt ? ", tuỳ chọn" : ""}`);
      meta.textContent = stale ? (mem === "fading" ? "đang quên" : "cần ôn") : work.total ? `${work.done}/${work.total}` : "";
    }
    reviewLink.hidden = !needReview;
    reviewLink.textContent = `${needReview} chủ đề đã nắm cần ôn lại`;
    const next = nextNode(goal, ctx, progress);
    nextBtn.hidden = !next;
    if (next) {
      nextBtn.textContent = st.done || st.doing ? `Học tiếp: ${next.node.t}` : `Bắt đầu: ${next.node.t}`;
      nextBtn.onclick = () => openNode(next.node);
    }
  }

  function openNode(node) {
    store.set("goals.last", { ...store.get("goals.last", {}), [goal.id]: node.id });
    openPanel(goal, node, refresh, buttons.get(node.id)?.btn);
  }

  page.append(
    h("nav", { class: "breadcrumb", "aria-label": "Vị trí" }, h("a", { href: "#/goals" }, "Roadmap")),
    h("header", { class: "page-head" },
      h("h1", {}, goal.title),
      h("p", { class: "sub" }, goal.desc),
      h("p", { class: "sub rm-outcome" }, h("strong", {}, "Tới đích khi: "), goal.outcome)),
    h("div", { class: "rm-bar" },
      h("div", { class: "grow" }, statLine, h("div", { class: `progress tone-${goal.tone}` }, bar), reviewLink),
      nextBtn),
    h("ul", { class: "rm-legend", "aria-label": "Chú giải" },
      [["todo", "Chưa học"], ["doing", "Đang học"], ["done", "Đã nắm"], ["stale", "Đã nắm, cần ôn lại"], ["opt", "Tuỳ chọn"]].map(([k, label]) =>
        h("li", {}, h("i", { class: `rm-key is-${k}`, "aria-hidden": "true" }), label))));

  const lines = document.createElementNS(SVG, "svg");
  lines.setAttribute("class", "rm-lines");
  lines.setAttribute("aria-hidden", "true");
  const map = h("div", { class: `rm tone-${goal.tone}` }, lines);

  const nodeBtn = (node) => {
    const meta = h("span", { class: "rm-node-meta" });
    const btn = h("button", { type: "button", "data-node": node.id, onclick: () => openNode(node) },
      h("i", { class: "rm-dot", "aria-hidden": "true" }, icon("check")),
      h("span", { class: "rm-node-title" }, node.t), meta);
    buttons.set(node.id, { btn, meta, node });
    return h("li", {}, btn);
  };

  goal.sections.forEach((s, i) => {
    const [left, right] = splitSides(s.nodes, i, goal.sides);
    map.append(h("section", { class: "rm-sec", "aria-label": s.title },
      h("div", { class: "rm-hub" }, h("h2", {}, s.title), s.note ? h("p", {}, s.note) : null,
        s.goal ? h("a", { class: "rm-deep", href: `#/goals/${s.goal}` }, `Đào sâu: ${getGoal(s.goal).title}`, icon("chevron-right")) : null),
      left.length ? h("ul", { class: "rm-side rm-left" }, left.map(nodeBtn)) : null,
      right.length ? h("ul", { class: "rm-side rm-right" }, right.map(nodeBtn)) : null));
  });
  map.append(h("section", { class: "rm-sec rm-end", "aria-label": "Kiểm tra cuối" },
    h("div", { class: "rm-hub rm-finish" },
      h("h2", {}, "Kiểm tra cuối"),
      h("ul", { class: "plain-list" }, goal.finish.map((f) =>
        h("li", {}, h("a", { href: f.href, onclick: (e) => { e.preventDefault(); goToField(f.field, f.href); } }, f.label)))))));

  page.append(map);
  root.append(page);
  refresh();

  cleanup();
  observer = new ResizeObserver(() => drawLines(map, lines));
  observer.observe(map);

  // Quay lại từ một tài liệu: đưa chủ đề vừa mở về giữa màn hình thay vì đầu trang.
  const last = buttons.get(store.get("goals.last", {})[goal.id]);
  if (last) requestAnimationFrame(() => { last.btn.scrollIntoView({ block: "center" }); last.btn.focus({ preventScroll: true }); });
}

// Vẽ trục giữa các chặng và đường cong từ chặng tới từng chủ đề. Toạ độ theo khung .rm.
function drawLines(map, svg) {
  svg.replaceChildren();
  if (getComputedStyle(svg).display === "none") return;
  const box = map.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  const rel = (el) => {
    const r = el.getBoundingClientRect();
    return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2 };
  };
  const path = (d, cls) => {
    const p = document.createElementNS(SVG, "path");
    p.setAttribute("d", d);
    p.setAttribute("class", cls);
    svg.append(p);
  };
  const hubs = [...map.querySelectorAll(".rm-hub")].map(rel);
  for (let i = 0; i + 1 < hubs.length; i++) path(`M${hubs[i].cx} ${hubs[i].b}V${hubs[i + 1].t}`, "rm-spine");
  for (const sec of map.querySelectorAll(".rm-sec")) {
    const hub = rel(sec.querySelector(".rm-hub"));
    for (const btn of sec.querySelectorAll(".rm-node")) {
      const b = rel(btn);
      const left = b.cx < hub.cx;
      const x1 = left ? hub.l : hub.r;
      const x2 = left ? b.r : b.l;
      const mid = (x1 + x2) / 2;
      path(`M${x1} ${hub.cy}C${mid} ${hub.cy} ${mid} ${b.cy} ${x2} ${b.cy}`, `rm-link${btn.classList.contains("is-opt") ? " is-opt" : ""}`);
    }
  }
}

// ---------- Bảng chi tiết của một chủ đề ----------

function openPanel(goal, node, onChange, returnTo) {
  const progress = goalProgress();
  const links = resolveNode(node, ctx);
  let overlay;

  const linkRow = (l, done) => h("li", { class: done ? "is-done" : "" },
    h("a", { href: l.href, onclick: (e) => { e.preventDefault(); overlay.close(); if (l.field) goToField(l.field, l.href); else location.hash = l.href; } },
      h("span", { class: "rm-res-title" }, l.label),
      h("small", {}, [l.sub, l.skeleton ? "chưa có nội dung đầy đủ" : null].filter(Boolean).join(", "))),
    done ? h("span", { class: "read-mark" }, icon("check"), h("span", { class: "sr-only" }, "đã xong")) : null);

  const group = (title, hint, list, isDoneFn) => list.length
    ? h("section", { class: "rm-res" }, h("h3", {}, title, hint ? h("small", {}, hint) : null), h("ul", {}, list.map((l) => linkRow(l, isDoneFn(l)))))
    : null;

  const shared = node.as ? findNode(GOALS, node.as) : null;
  const seg = h("div", { class: "seg rm-status", role: "group", "aria-label": "Trạng thái của chủ đề" });
  // Lịch ôn của chủ đề: có khi đã chọn "Đã nắm" (roadmap theo tuần không có lịch ôn).
  const key = nodeKey(goal, node);
  const nodeAnswer = goalAnswer(key);
  const memLine = h("p", { class: "faint rm-memory", "aria-live": "polite" });
  const drawMemory = () => {
    const mem = goalNodeMemory(key, loadState());
    memLine.hidden = !mem || !mem.level;
    if (memLine.hidden) return;
    const stale = mem.level !== "fresh";
    memLine.replaceChildren(
      stale ? `${LEVEL_TEXT[mem.level]}. ` : `Câu hỏi này sẽ quay lại ở trang Ôn hôm nay ${untilText(mem.entry.due)}. `,
      stale ? h("a", { href: "#/review", onclick: () => overlay.close() }, "Ôn ngay") : null);
  };
  const drawSeg = () => {
    const cur = nodeStatus(goal, node, ctx, goalProgress());
    seg.replaceChildren(...STATUSES.map((s) => h("button", {
      type: "button", class: s === cur ? "on" : "", "aria-pressed": String(s === cur),
      onclick: () => {
        setNodeStatus(goal, node, s);
        // Bỏ "Đã nắm" khi chưa ôn lần nào thì rút câu hỏi khỏi hàng ôn.
        const item = getItem(`g:${key}`);
        if (s === "done") syncReview(); else if (item) unenrol(item);
        drawSeg(); drawMemory(); onChange();
      },
    }, STATUS_TEXT[s])));
  };
  drawSeg();
  drawMemory();

  const body = h("div", { class: "overlay-body" },
    h("div", { class: "rm-check" },
      h("h3", {}, "Tự kiểm"),
      h("p", {}, node.q),
      h("p", { class: "faint" }, "Trả lời thành lời, không nhìn tài liệu. Trả lời trôi chảy rồi hãy chọn “Đã nắm”."),
      nodeAnswer ? answerDetails(nodeAnswer, "Trả lời xong rồi, xem đáp án mẫu") : null),
    seg,
    memLine,
    shared ? h("p", { class: "faint rm-shared" }, "Chủ đề này cũng nằm trong roadmap ",
      h("a", { href: `#/goals/${shared.goal.id}`, onclick: () => overlay.close() }, shared.goal.title), ". Trạng thái được dùng chung.") : null,
    group("Roadmap", "chủ đề xong khi roadmap này về đích", links.roadmaps.map((l) => {
      const st = goalStats(l.goal, ctx, progress);
      return { ...l, sub: `${l.sub}, đã nắm ${st.done}/${st.total} chủ đề` };
    }), (l) => goalDone(l.goal, ctx, progress)),
    group("Đọc", "bắt đầu từ đây", links.read, (l) => !!progress.docsRead[l.id]),
    group("Bài học", "trong lộ trình theo tuần", links.lessons, (l) => l.items.every((id) => progress.checked[id])),
    group("Thực hành", null, links.practice, (l) => isDone(l.program, l.sessionId, progress.practiceDone)),
    group("Đọc sâu", "khi muốn hiểu kỹ hơn", links.deep, (l) => !!progress.docsRead[l.id]));

  overlay = openOverlay({
    head: h("div", { class: "grow" }, h("strong", {}, node.t), node.opt ? h("span", { class: "badge ml-2" }, "Tuỳ chọn") : null),
    body,
    className: "rm-panel",
    onClose: () => returnTo?.focus({ preventScroll: true }),
  });
}
