// Tổng quan (`#/`) — trang chủ toàn cục, không thuộc lĩnh vực nào:
// hôm nay (tuần này · tiếp tục · thực hành) và cây kiến thức
// Con đường › Lĩnh vực › Module, chọn một nút để xem module của nó.

import { h } from "../lib/ui.js";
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
import { planCard } from "./dashboard.js";

// Màn hẹp (cây và khung chi tiết xếp chồng): bấm nút là vào thẳng lĩnh vực.
const narrow = () => window.matchMedia("(max-width: 1100px)").matches;

const bar = (pct, tone) =>
  h("span", { class: `tree-bar tone-${tone}` }, h("span", { style: `width:${pct}%` }));

export function render(root) {
  const page = h("div", { class: "page page-wide home" });
  const ps = planSummary();
  const week = ps.started && !ps.finished ? `Tuần ${ps.n} / ${ps.total} · ${fmtRange(ps.entry.dates)} · ` : "";

  page.append(h("header", { class: "page-head" },
    h("div", { class: "eyebrow" }, "DevPrep"),
    h("h1", {}, "Tổng quan"),
    h("p", { class: "sub" }, `${week}${FIELD_ORDER.length} lĩnh vực trên ${PATH_ORDER.length} con đường và 1 trục xuyên suốt`)));

  // ---- Hôm nay ----
  const plan = planCard();
  plan.classList.remove("mb-4");
  page.append(h("section", { class: "home-today", "aria-label": "Hôm nay" }, plan, continueCard(), practiceCard()));

  // ---- Cây + chi tiết nút đang chọn ----
  const detail = h("section", { class: "card home-detail", "aria-live": "polite" });
  const tree = h("section", { class: "card home-tree", "aria-label": "Cây kiến thức" });
  const split = h("div", { class: "home-split" }, tree, h("aside", { class: "home-aside" }, detail, spineCard()));
  page.append(split);

  const state = {
    sel: FIELDS[store.get("home.sel")] ? store.get("home.sel") : currentField(),
    open: store.get("home.open", {}),
  };
  const isOpen = (pid) => state.open[pid] ?? true;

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
  el.append(
    h("div", { class: "home-tree-head" },
      h("h2", {}, "Cây kiến thức"),
      h("button", { class: "btn btn-sm", type: "button", onclick: () => setAll(true) }, "Mở hết"),
      h("button", { class: "btn btn-sm", type: "button", onclick: () => setAll(false) }, "Thu gọn")),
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
      h("span", { class: "tree-prog" }, bar(p.pct, p.tone), h("span", { class: "tree-pct" }, `${p.pct}%`)),
      chev());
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
            h("span", { class: "tree-mods-count" }, `${fieldModules(f.id).length} module`),
            h("span", { class: "tree-prog" }, bar(f.pct, p.tone), h("span", { class: "tree-pct" }, `${f.pct}%`))));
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
      h("span", { class: "tree-prog" }, bar(sp.pct, "accent"), h("span", { class: "tree-pct" }, `${sp.pct}%`)))));
  el.append(branches);
}

function chev() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "tree-chev");
  svg.innerHTML = '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  return svg;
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
    h("p", { class: "muted small mt0" }, f.desc),
    h("div", { class: "tree-prog wide" }, bar(pct, c.tone), h("span", { class: "tree-pct" }, `${pct}%`)),
    h("p", { class: "faint small mt-2 mb0" }, fieldSummary(id).text),
    h("div", { class: "nav-title home-mods-title" }, "Module của nút này"),
    h("ul", { class: "tree-mods home-mods" }, mods.map((m) =>
      h("li", {}, h("a", { href: m.href, onclick: (e) => { e.preventDefault(); goToField(id, m.href); } },
        h("span", { class: "grow" }, m.label), h("span", { class: "faint" }, m.group))))),
    h("button", { class: "btn btn-primary home-go", type: "button", onclick: () => goToField(id) }, "Vào lĩnh vực này"));
}

// ---------- Thẻ "Hôm nay" ----------

function continueCard() {
  const recent = recentItems().filter((r) => FIELDS[r.field]).slice(0, 3);
  const card = h("div", { class: "card home-card" }, h("div", { class: "card-head" }, h("strong", {}, "Tiếp tục")));
  if (!recent.length) {
    card.append(h("p", { class: "muted small mt0 mb0" }, "Chưa có mục nào mở gần đây. Chọn một lĩnh vực trong cây bên dưới để bắt đầu."));
    return card;
  }
  const [first, ...rest] = recent;
  const go = (r) => (e) => { e.preventDefault(); goToField(r.field, r.href); };
  const c = crumbOf(first.field);
  const fieldLabel = FIELDS[first.field].label;
  // Element.append in chữ "null" cho null — lọc trước (khác h(), vốn bỏ qua null).
  card.append(...[
    h("div", { class: "home-crumb" }, [c.pathLabel, fieldLabel].filter(Boolean).join(" › ")),
    h("div", { class: "home-recent-title" }, first.title),
    first.sub && first.sub !== fieldLabel ? h("div", { class: "muted small" }, first.sub) : null,
    rest.length ? h("ul", { class: "home-recent" }, rest.map((r) =>
      h("li", {}, h("a", { href: r.href, onclick: go(r) }, r.title)))) : null,
    h("a", { class: "btn btn-primary btn-sm home-card-cta", href: first.href, onclick: go(first) }, "Học tiếp"),
  ].filter(Boolean));
  return card;
}

function practiceCard() {
  const { done } = practiceState();
  return h("div", { class: "card home-card" },
    h("div", { class: "card-head" }, h("strong", {}, "Thực hành"), h("a", { class: "small", href: "#/practice" }, "Tất cả chương trình")),
    h("ul", { class: "home-programs" }, PROGRAMS.map((p) => {
      const total = orderedSessions(p).length;
      const n = doneCount(p, done);
      const pct = total ? Math.round((n / total) * 100) : 0;
      const tone = toneOf(pathOfField(p.field));
      return h("li", {}, h("a", { href: `#/practice/${p.id}` },
        h("span", { class: "grow" }, p.label),
        bar(pct, tone),
        h("span", { class: "tree-pct" }, `${n}/${total}`)));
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
  return h("section", { class: "card home-spine", "aria-label": "Trục xuyên suốt" },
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
