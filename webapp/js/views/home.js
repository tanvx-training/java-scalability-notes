// Tổng quan (`#/`) — trang chủ toàn cục, không thuộc lĩnh vực nào:
// hôm nay (tuần này · tiếp tục · thực hành) và cây kiến thức
// Con đường › Lĩnh vực › Module, chọn một nút để xem module của nó.

import { h } from "../lib/ui.js";
import { homeGoals } from "./goals.js";
import { homeReview } from "./review.js";
import { homeBank } from "./bank.js";
import { icon } from "../lib/icons.js";
import { store } from "../lib/store.js";
import { FIELDS, FIELD_ORDER } from "../data/fields.js";
import { PATH_ORDER, PATHS, SPINE, pathOfField } from "../data/paths.js";
import { getTracks } from "../data/index.js";
import { goToField, currentField } from "../lib/field.js";
import { recentItems } from "../lib/activity.js";
import { fieldSummary, trackStats } from "../lib/stats.js";
import { pathTree, spineNode, crumbOf, fieldModules, fieldPct, toneOf, STATUS_LABEL } from "../lib/tree.js";
import { planSummary, fmtRange } from "../lib/plan.js";
import { PROGRAMS } from "../data/practice/index.js";
import { practiceState, orderedSessions, doneCount } from "../lib/practice.js";

// Màn hẹp (cây và khung chi tiết xếp chồng): bấm nút là vào thẳng lĩnh vực.
const narrow = () => window.matchMedia("(max-width: 1100px)").matches;

const bar = (pct, tone) =>
  h("span", { class: `tree-bar tone-${tone}` }, h("span", { style: `width:${pct}%` }));

export function render(root) {
  const page = h("div", { class: "page page-wide home" });
  const ps = planSummary();

  page.append(h("header", { class: "page-head" },
    h("h1", {}, "Tổng quan"),
    h("p", { class: "sub" }, `${FIELD_ORDER.length} lĩnh vực trên ${PATH_ORDER.length} con đường và một trục xuyên suốt.`)));

  // ---- Hôm nay ----
  const strip = homeReview();
  if (strip) page.append(strip);
  const bankStrip = homeBank();
  if (bankStrip) page.append(bankStrip);
  page.append(h("section", { class: "home-today", "aria-label": "Hôm nay" }, continueBlock(), weekBlock(ps), practiceBlock()));

  // ---- Cây + chi tiết nút đang chọn ----
  const detail = h("section", { class: "home-detail", "aria-live": "polite" });
  const goals = homeGoals();
  page.append(h("section", { class: "home-goals", "aria-label": "Roadmap theo mục tiêu" },
    h("div", { class: "today-head" }, h("h2", {}, "Roadmap theo mục tiêu"), h("a", { href: "#/goals" }, `Xem cả ${goals.total} roadmap`)),
    goals.rows));

  const tree = h("section", { class: "home-tree", "aria-label": "Cây kiến thức" });
  const split = h("div", { class: "home-split" }, tree, h("aside", { class: "home-aside" }, detail, spineCard()));
  page.append(split);

  const state = {
    sel: FIELDS[store.get("home.sel")] ? store.get("home.sel") : currentField(),
    open: store.get("home.open", {}),
  };
  // Chưa tự mở/đóng thì chỉ mở con đường đang học dở hoặc chứa nút đang chọn.
  const selPath = pathOfField(state.sel);
  const isOpen = (pid) => state.open[pid] ?? (pid === selPath || pathTree().some((p) => p.id === pid && p.pct > 0));

  const pick = (id) => {
    if (narrow()) { goToField(id); return; }
    state.sel = id;
    store.set("home.sel", id);
    draw();
  };
  const setAll = (on) => {
    state.open = Object.fromEntries(PATH_ORDER.map((p) => [p, on]));
    store.set("home.open", state.open);
    draw();
  };

  function draw() {
    drawTree(tree, state, isOpen, pick, setAll, (pid) => {
      state.open = { ...state.open, [pid]: !isOpen(pid) };
      store.set("home.open", state.open);
      draw();
    });
    drawDetail(detail, state.sel);
  }
  draw();

  root.append(page);
}

// ---------- Cây kiến thức ----------

function drawTree(el, state, isOpen, pick, setAll, toggle) {
  el.innerHTML = "";
  const allOpen = PATH_ORDER.every(isOpen);
  el.append(
    h("div", { class: "home-tree-head" },
      h("h2", {}, "Cây kiến thức"),
      h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => setAll(!allOpen) }, allOpen ? "Thu gọn" : "Mở hết")),
    h("div", { class: "tree-legend", "aria-label": "Chú giải" },
      ["done", "active", "todo", "optional"].map((s) =>
        h("span", { class: `is-${s}` }, h("i", { class: "tree-node", "aria-hidden": "true" }),
          s === "todo" ? "Chưa học" : s === "done" ? "Xong" : s === "active" ? "Đang học" : "Nền tuỳ chọn"))),
    h("div", { class: "tree-root" }, h("i", { class: "root-dot", "aria-hidden": "true" }), h("strong", {}, "DevPrep"),
      h("span", { class: "faint" }, `gốc · ${FIELD_ORDER.length} lĩnh vực`)));

  const branches = h("ul", { class: "tree-branches" });
  for (const p of pathTree()) {
    const open = isOpen(p.id);
    const head = h("button", { class: "tree-row tree-row-path", type: "button", "aria-expanded": String(open), onclick: () => toggle(p.id) },
      h("span", { class: "path-badge", "aria-hidden": "true" }, String(p.steps)),
      h("span", { class: "tree-title" }, h("strong", {}, p.label),
        h("small", {}, `${p.steps} ${p.steps > 1 ? "chặng" : "lĩnh vực"}${p.fields.some((f) => f.optional) ? ` + ${p.fields.length - p.steps} nền tuỳ chọn` : ""}`)),
      h("span", { class: "tree-prog" }, p.pct ? bar(p.pct, p.tone) : null, h("span", { class: "tree-pct" }, `${p.pct}%`)),
      icon("chevron-right", "tree-chev"));
    const lead = p.fields[0] && p.fields[0].status !== "todo" ? "var(--tone)" : "var(--border)";
    const li = h("li", { class: `tree-branch tone-${p.tone}${open ? " open" : ""}`, style: `--lead:${lead}` }, head);
    if (open) {
      li.append(h("ul", { class: "tree-fields" }, p.fields.map((f, i) => {
        const next = p.fields[i + 1];
        const reached = (x) => x && !x.optional && x.status !== "todo";
        const rail = `--up:${reached(f) ? "var(--tone)" : "var(--border)"};--dn:${!next ? "transparent" : reached(next) ? "var(--tone)" : "var(--border)"}`;
        const st = f.optional ? "optional" : f.status;
        const sel = f.id === state.sel;
        return h("li", { class: `tree-field is-${st}${sel ? " current" : ""}`, style: rail },
          h("button", { class: "tree-row", type: "button", "aria-pressed": String(sel), onclick: () => pick(f.id) },
            h("span", { class: "tree-rail", "aria-hidden": "true" }, h("i", { class: "tree-node" })),
            h("span", { class: "tree-num" }, f.num),
            h("span", { class: "tree-name" }, f.label,
              STATUS_LABEL[st] ? h("span", { class: `tree-chip is-${st}` }, STATUS_LABEL[st]) : null),
            h("span", { class: "tree-prog" }, f.pct ? bar(f.pct, p.tone) : null, h("span", { class: `tree-pct${f.pct ? "" : " zero"}` }, `${f.pct}%`))));
      })));
    }
    branches.append(li);
  }
  // Trục xuyên suốt
  const sp = spineNode();
  branches.append(h("li", { class: `tree-branch tree-spine${state.sel === sp.id ? " current" : ""}` },
    h("button", { class: "tree-row tree-row-path", type: "button", "aria-pressed": String(state.sel === sp.id), onclick: () => pick(sp.id) },
      h("span", { class: "path-badge spine", "aria-hidden": "true" }, String(sp.stages)),
      h("span", { class: "tree-title" }, h("strong", {}, sp.label), h("small", {}, `${FIELDS[sp.id].label} · ${sp.stages} giai đoạn đi qua cả ba con đường`)),
      h("span", { class: "tree-prog" }, sp.pct ? bar(sp.pct, "accent") : null, h("span", { class: "tree-pct" }, `${sp.pct}%`)))));
  el.append(branches);
}

// ---------- Khung chi tiết nút đang chọn ----------

function drawDetail(el, id) {
  const f = FIELDS[id];
  const c = crumbOf(id);
  const pct = fieldPct(id);
  const mods = fieldModules(id);
  el.innerHTML = "";
  el.append(
    h("div", { class: "home-crumb" }, [c.pathLabel, c.step ? (c.step.includes("/") ? `chặng ${c.step}` : c.step) : null].filter(Boolean).join(" › ")),
    h("h2", {}, f.label),
    h("p", { class: "muted small mt0 clamp-3" }, f.desc),
    h("div", { class: "tree-prog wide" }, bar(pct, c.tone), h("span", { class: "tree-pct" }, `${pct}%`)),
    h("p", { class: "faint small mt-2 mb0" }, fieldSummary(id).text),
    h("h3", { class: "home-mods-title" }, "Vào thẳng"),
    h("ul", { class: "home-mods" }, mods.map((m) =>
      h("li", {}, h("a", { href: m.href, onclick: (e) => { e.preventDefault(); goToField(id, m.href); } },
        m.label)))),
    h("button", { class: "btn btn-primary home-go", type: "button", onclick: () => goToField(id) }, "Vào lĩnh vực này"));
}

// ---------- Hôm nay: học tiếp (chính) · tuần này · thực hành ----------

function continueBlock() {
  const recent = recentItems().filter((r) => FIELDS[r.field]).slice(0, 3);
  if (!recent.length) {
    const f = currentField();
    return h("div", { class: "lead-panel" },
      h("h2", {}, `Bắt đầu với ${FIELDS[f].label}`),
      h("p", {}, "Bạn chưa mở bài nào. Hướng dẫn học cho biết nên đọc gì trước, hoặc chọn một lĩnh vực khác trong cây bên dưới."),
      h("div", { class: "flex flex-wrap" }, h("button", { class: "btn btn-primary", type: "button", onclick: () => goToField(f, "#/guide") }, "Mở hướng dẫn học")));
  }
  const [first, ...rest] = recent;
  const go = (r) => (e) => { e.preventDefault(); goToField(r.field, r.href); };
  return h("div", { class: "lead-panel" },
    h("p", { class: "lead-meta" }, [FIELDS[first.field].label, first.sub].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(", ")),
    h("h2", {}, first.title),
    h("div", { class: "flex flex-wrap" }, h("a", { class: "btn btn-primary", href: first.href, onclick: go(first) }, "Học tiếp")),
    rest.length ? h("ul", { class: "plain-list lead-more" }, rest.map((r) =>
      h("li", {}, h("a", { href: r.href, onclick: go(r) }, r.title), h("small", {}, FIELDS[r.field].label)))) : null);
}

const meter = (label, value, pct, cls = "") =>
  h("div", { class: "meter" }, h("span", {}, label), h("strong", {}, value),
    h("div", { class: `progress thin${cls}` }, h("span", { style: `width:${pct}%` })));

function weekBlock(ps) {
  const head = (title, link) => h("div", { class: "today-head" }, h("h2", {}, title), h("a", { href: "#/planner" }, link));
  if (!ps.started) {
    return h("div", { class: "today-block" }, head("Kế hoạch 104 tuần", "Xem trước"),
      h("p", { class: "muted mt0 mb0" }, "Lịch chưa bắt đầu. Mở để xem tuần 1 và đặt ngày bắt đầu."));
  }
  if (ps.finished) {
    return h("div", { class: "today-block" }, head("Kế hoạch 104 tuần", "Mở lịch"),
      h("p", { class: "muted mt0 mb0" }, "Đã qua tuần 104. Xem review quý 8 và quyết định 24 tháng tiếp theo."));
  }
  const { entry, progress, hours, hoursTarget } = ps;
  const hp = Math.min(100, Math.round((hours.total / hoursTarget) * 100));
  return h("div", { class: "today-block" },
    head(`Tuần ${ps.n} trên ${ps.total}`, "Mở tuần này"),
    h("p", { class: "faint mt0 mb-1" }, fmtRange(entry.dates)),
    h("p", { class: "mt0 mb-3" }, entry.focus),
    entry.rest ? h("p", { class: "muted mb0" }, "Tuần nghỉ") : meter("Việc", `${progress.done}/${progress.total}`, progress.pct, progress.complete ? " green" : ""),
    meter("Giờ học", `${hours.total}/${hoursTarget}h`, hp, hp >= 80 ? " green" : ""),
    entry.ms ? h("p", { class: "faint mt-2 mb0" }, `Mốc: ${entry.ms.label}`) : null);
}

function practiceBlock() {
  const { done } = practiceState();
  return h("div", { class: "today-block" },
    h("div", { class: "today-head" }, h("h2", {}, "Thực hành"), h("a", { href: "#/practice" }, "Xem tất cả")),
    h("ul", { class: "home-programs" }, PROGRAMS.map((p) => {
      const total = orderedSessions(p).length;
      const n = doneCount(p, done);
      return h("li", {}, h("a", { href: `#/practice/${p.id}` },
        meter(p.label, `${n}/${total}`, total ? Math.round((n / total) * 100) : 0)));
    })));
}

// ---------- Trục xuyên suốt ----------

function spineCard() {
  const tracks = getTracks(SPINE.field);
  const stages = SPINE.stages.map((s, i) => {
    const t = tracks.find((x) => x.id === s.track);
    const st = t ? trackStats(t) : null;
    return { i, t, st, label: s.path ? PATHS[s.path].label : "DevOps nền tảng", tone: s.path ? toneOf(s.path) : null, note: s.note };
  });
  return h("section", { class: "home-spine", "aria-label": "Trục xuyên suốt" },
    h("div", { class: "card-head" }, h("h2", {}, SPINE.label), h("span", { class: "faint small" }, `${stages.length} giai đoạn`)),
    h("p", { class: "muted small mt0" }, SPINE.desc),
    h("ol", { class: "spine-rail" }, stages.map((s, i) => {
      const up = i === 0 ? "transparent" : "var(--border-strong)";
      const dn = i === stages.length - 1 ? "transparent" : "var(--border-strong)";
      return h("li", { class: `tree-field ${s.tone ? `tone-${s.tone}` : "tone-none"} is-${s.st && s.st.pct >= 100 ? "done" : s.st && s.st.pct > 0 ? "active" : "todo"}`, style: `--up:${up};--dn:${dn}` },
        h("a", {
          class: "tree-row", href: s.t ? `#/roadmap/${s.t.id}` : "#/dashboard", title: s.note ?? "",
          onclick: (e) => { e.preventDefault(); goToField(SPINE.field, s.t ? `#/roadmap/${s.t.id}` : "#/dashboard"); },
        },
          h("span", { class: "tree-rail", "aria-hidden": "true" }, h("i", { class: "tree-node" })),
          h("span", { class: "tree-num" }, `GĐ${i + 1}`),
          h("span", { class: "tree-name" }, s.label),
          h("span", { class: "tree-pct" }, s.st ? `${s.st.pct}%` : "")));
    })),
    h("a", { class: "small", href: "#/tracker", onclick: (e) => { e.preventDefault(); goToField(SPINE.field, "#/tracker"); } }, "Mở ma trận năng lực"));
}
