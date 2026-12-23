// DevPrep — shell của ứng dụng: router theo hash, theme, sidebar mobile, thanh bên
// dạng cây (Con đường › Lĩnh vực › Module), tìm kiếm toàn cục, phím tắt.
// `#/` là Tổng quan toàn cục; `#/dashboard` là tổng quan của lĩnh vực đang học.

import { store } from "./lib/store.js";
import { currentField, setCurrentField, goToField } from "./lib/field.js";
import { h, openOverlay, hasOpenOverlay } from "./lib/ui.js";
import { icon } from "./lib/icons.js";
import { openSearch } from "./lib/search.js";
import { pathTree, spineNode, globalItems, fieldModules } from "./lib/tree.js";
import { planSummary } from "./lib/plan.js";
import { FIELDS, moduleAllowed } from "./data/fields.js";
import { pathOfField } from "./data/paths.js";
import { fieldOfDoc, fieldOfTrack, fieldOfMatrixModule } from "./data/index.js";
import * as home from "./views/home.js";
import * as dashboard from "./views/dashboard.js";
import * as certs from "./views/certs.js";
import * as roadmap from "./views/roadmap.js";
import * as docs from "./views/docs.js";
import * as commands from "./views/commands.js";
import * as flashcards from "./views/flashcards.js";
import * as quiz from "./views/quiz.js";
import * as interview from "./views/interview.js";
import * as exam from "./views/exam.js";
import * as tracker from "./views/tracker.js";
import * as settings from "./views/settings.js";
import * as guide from "./views/guide.js";
import * as planner from "./views/planner.js";
import * as practice from "./views/practice.js";
import * as goals from "./views/goals.js";
import * as review from "./views/review.js";
import { LEGACY_LABS } from "./data/bank/legacy.js";
import { reviewSummary } from "./lib/review-app.js";
import { fieldOfProgram } from "./data/practice/index.js";

const routes = {
  home,
  dashboard,
  certs,
  roadmap,
  docs,
  commands,
  flashcards,
  quiz,
  interview,
  exam,
  tracker,
  settings,
  guide,
  planner,
  practice,
  goals,
  review,
};

// Khôi phục "chế độ gọn" (ẩn sidebar, mật độ cao) nếu người dùng đã bật.
if (store.get("ref.compact")) document.body.classList.add("compact-mode");

const main = document.getElementById("main");
const sidebar = document.getElementById("sidebar");
const backdrop = document.getElementById("backdrop");

// ---------- Theme ----------

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  settings.setThemePref(cur === "dark" ? "light" : "dark");
}

document.getElementById("theme-btn").addEventListener("click", toggleTheme);
document.getElementById("theme-btn-mobile").addEventListener("click", toggleTheme);

// ---------- Sidebar (mobile / chế độ gọn) ----------
// Đóng thì ngăn kéo có visibility: hidden (style.css) nên không nhận tiêu điểm bàn phím.

const menuBtn = document.getElementById("menu-btn");

function openSidebar() {
  sidebar.classList.add("open");
  backdrop.classList.add("show");
  menuBtn.setAttribute("aria-expanded", "true");
  document.getElementById("menu-close").focus();
}

function closeSidebar() {
  if (!sidebar.classList.contains("open")) return;
  sidebar.classList.remove("open");
  backdrop.classList.remove("show");
  menuBtn.setAttribute("aria-expanded", "false");
  if (sidebar.contains(document.activeElement)) menuBtn.focus();
}

menuBtn.addEventListener("click", openSidebar);
document.getElementById("menu-close").addEventListener("click", closeSidebar);
backdrop.addEventListener("click", closeSidebar);

// Hash là của router, nên "Tới nội dung chính" tự chuyển tiêu điểm thay vì đổi hash.
document.getElementById("skip-link").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });

// ---------- Thanh bên dạng cây ----------
// Của tôi (module toàn cục) · Con đường › Lĩnh vực › Module · Trục xuyên suốt.
// Lĩnh vực đang học là nút đang mở: module của nó hiện thành lá ngay dưới nó.

const navEl = document.getElementById("nav");
const refLink = document.getElementById("ref-link");

// Link tham khảo ngoài ở chân sidebar — theo lĩnh vực hiện tại, ẩn nếu không có.
function renderFooterLink() {
  const ref = FIELDS[currentField()].externalRef;
  if (!ref) {
    refLink.hidden = true;
    return;
  }
  refLink.href = ref.href;
  refLink.textContent = `${ref.label} ↗`;
  refLink.hidden = false;
}

// Con đường nào đang mở trong thanh bên. Người dùng tự mở/đóng (lưu lại); khi
// lĩnh vực hiện tại đổi, con đường chứa nó tự mở để thấy nút đang học.
let lastField = null;
function navOpen() { return store.get("nav.open", {}); }
function setNavOpen(pid, on) { store.set("nav.open", { ...navOpen(), [pid]: on }); }

// Phần đầu ghi chú bên phải mục "Của tôi".
function globalMeta(id) {
  if (id === "planner") {
    const ps = planSummary();
    return ps.started && !ps.finished ? `${ps.n}/${ps.total}` : "";
  }
  if (id === "review") {
    const s = reviewSummary();
    return s.due + s.fading ? String(s.due + s.fading) : "";
  }
    return "";
}

const chevron = () => icon("chevron-right", "tree-chev");

// Lá module dưới nút lĩnh vực đang học.
function moduleLeaves(fieldId) {
  return h("ul", { class: "tree-mods" },
    fieldModules(fieldId).map((m) =>
      h("li", {}, h("a", { class: "nav-link tree-mod", href: m.href, "data-route": m.id }, m.label))));
}

// Một nút lĩnh vực trên tuyến của con đường. up/dn: đoạn tuyến trên/dưới nút đã đi qua chưa.
function fieldRow(f, next, cur) {
  const on = f.id === cur;
  const reached = (x) => x && !x.optional && x.status !== "todo";
  const rail = `--up:${reached(f) ? "var(--tone)" : "var(--border)"};--dn:${!next ? "transparent" : reached(next) ? "var(--tone)" : "var(--border)"}`;
  return h("li", { class: `tree-field is-${f.optional ? "optional" : f.status}${on ? " current" : ""}`, style: rail },
    h("a", {
      class: "tree-field-link", href: "#/dashboard", title: `${f.label} · ${f.pct}%`,
      "aria-current": on ? "true" : null,
      onclick: (e) => { e.preventDefault(); goToField(f.id); },
    },
      h("span", { class: "tree-rail", "aria-hidden": "true" }, h("i", { class: "tree-node" })),
      h("span", { class: "tree-num" }, f.num),
      h("span", { class: "tree-name" }, f.label)),
    on ? moduleLeaves(f.id) : null);
}

function renderNav() {
  const cur = currentField();
  const open = navOpen();
  const curPath = pathOfField(cur);
  if (cur !== lastField) {
    if (curPath && open[curPath] === false) setNavOpen(curPath, true);
    lastField = cur;
  }
  const isOpen = (pid) => navOpen()[pid] ?? pid === curPath;

  navEl.innerHTML = "";

  navEl.append(h("div", { class: "nav-group" },
    h("div", { class: "nav-title" }, "Của tôi"),
    globalItems().map((i) => h("a", { class: "nav-link", href: i.href, "data-route": i.id },
      h("span", { class: "grow" }, i.label),
      globalMeta(i.id) ? h("span", { class: "nav-meta" }, globalMeta(i.id)) : null))));

  const paths = h("div", { class: "nav-group" }, h("div", { class: "nav-title" }, "Con đường"));
  for (const p of pathTree()) {
    const expanded = isOpen(p.id);
    const hasCur = p.fields.some((f) => f.id === cur);
    const curF = p.fields.find((f) => f.id === cur);
    // Đang học trong con đường nhiều chặng: vị trí "06/11"; còn lại: tiến độ trung bình.
    const meta = hasCur && p.steps > 1 ? (curF.optional ? "nền" : `${curF.num}/${String(p.steps).padStart(2, "0")}`) : `${p.pct}%`;
    const lead = p.fields[0] && p.fields[0].status !== "todo" ? "var(--tone)" : "var(--border)";
    const block = h("div", { class: `tree-path tone-${p.tone}${expanded ? " open" : ""}`, style: `--lead:${lead}` });
    const btn = h("button", { class: "tree-path-btn", type: "button", "aria-expanded": String(expanded) },
      h("span", { class: "path-badge", "aria-hidden": "true" }, String(p.steps)),
      h("span", { class: "grow" }, p.label),
      h("span", { class: "nav-meta" }, meta),
      chevron());
    btn.addEventListener("click", () => { setNavOpen(p.id, !expanded); renderNav(); markActive(); });
    block.append(btn);
    if (expanded) {
      block.append(h("ul", { class: "tree-fields" },
        p.fields.map((f, i) => fieldRow(f, p.fields[i + 1], cur))));
    }
    paths.append(block);
  }

  // Trục xuyên suốt — nút riêng, vòng tròn thay vì ô vuông của con đường.
  const sp = spineNode();
  const spOn = cur === sp.id;
  paths.append(h("div", { class: `tree-path tree-spine${spOn ? " open" : ""}` },
    h("a", {
      class: "tree-path-btn", href: "#/dashboard", title: sp.desc, "aria-current": spOn ? "true" : null,
      onclick: (e) => { e.preventDefault(); goToField(sp.id); },
    },
      h("span", { class: "path-badge spine", "aria-hidden": "true" }, String(sp.stages)),
      h("span", { class: "grow" }, sp.label),
      h("span", { class: "nav-meta" }, `${sp.pct}%`)),
    spOn ? moduleLeaves(sp.id) : null));
  navEl.append(paths);
}

// Đánh dấu mục đang mở (module của lĩnh vực hiện tại, hoặc mục toàn cục).
let activeRoute = null;
function markActive() {
  navEl.querySelectorAll(".nav-link").forEach((a) => {
    const on = a.dataset.route === activeRoute;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

function renderSidebar() {
  renderNav();
  renderFooterLink();
}

// ---------- Tìm kiếm & phím tắt ----------

document.getElementById("search-btn").addEventListener("click", () => openSearch());
document.getElementById("search-btn-mobile").addEventListener("click", () => openSearch());
document.getElementById("shortcuts-btn").addEventListener("click", openShortcuts);

function openShortcuts() {
  const rows = [
    ["Ctrl / ⌘ + K", "Mở tìm kiếm toàn cục"],
    ["/", "Mở tìm kiếm (khi không gõ trong ô nhập)"],
    ["?", "Bảng phím tắt này"],
    ["Esc", "Đóng bảng đang mở"],
    ["Space", "Lật flashcard, hoặc xem đối chiếu khi ôn"],
    ["1 · 2 · 3 · 4", "Chấm Lại / Khó / Tốt / Dễ sau khi lật hoặc xem đối chiếu"],
    ["Ctrl / ⌘ + Enter", "Xem đối chiếu khi đang gõ câu trả lời"],
  ];
  openOverlay({
    title: "Phím tắt",
    body: h("div", { class: "overlay-body" },
      h("table", { class: "shortcut-table" },
        h("tbody", {}, rows.map(([k, d]) =>
          h("tr", {}, h("td", {}, k.split(" · ").map((x, i) => [i ? " · " : null, h("kbd", { class: "kbd" }, x)])), h("td", {}, d)))))),
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !hasOpenOverlay()) closeSidebar();
  const typing = e.target instanceof Element && e.target.matches("input, select, textarea, [contenteditable]");
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openSearch();
    return;
  }
  if (typing || hasOpenOverlay() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); openSearch(); }
  else if (e.key === "?") { e.preventDefault(); openShortcuts(); }
});

// ---------- Router ----------

function parseHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  const segments = hash.split("/").filter(Boolean).map(decodeURIComponent);
  return { name: segments[0] || "home", params: segments.slice(1) };
}

let currentView = null;

function navigate() {
  const { name, params } = parseHash();

  // Module "Labs thực hành" đã nhập vào ngân hàng đề của Thực hành: link cũ #/labs/labNN mở đúng câu tương ứng.
  if (name === "labs") {
    const id = LEGACY_LABS[params[0]] ?? null;
    const cert = (id ?? Object.values(LEGACY_LABS)[0] ?? "").split("-")[0];
    location.replace(id ? `#/practice/${cert}/bank/t/${id}` : cert ? `#/practice/${cert}/bank/list` : "#/practice");
    return;
  }

  // Deep-link tới tài liệu/track của lĩnh vực khác → chuyển lĩnh vực theo nội dung.
  let owner = null;
  if (name === "docs" && params[0]) owner = fieldOfDoc(params[0]);
  if (name === "roadmap" && params[0]) owner = fieldOfTrack(params[0]);
  if (name === "tracker" && params[0]) owner = fieldOfMatrixModule(params[0]);
  if (name === "practice" && params[0]) owner = fieldOfProgram(params[0]);
  if (owner) setCurrentField(owner);
  // Sidebar luôn đồng bộ với lĩnh vực hiện tại — tìm kiếm/bộ chọn có thể đã đổi nó.
  renderSidebar();

  // Route lạ → Tổng quan; module lĩnh vực đang chọn không có → tổng quan lĩnh vực.
  let routeName = routes[name] ? name : "home";
  if (!moduleAllowed(currentField(), routeName)) routeName = "dashboard";
  const view = routes[routeName];

  if (currentView && typeof currentView.cleanup === "function") {
    try { currentView.cleanup(); } catch { /* ignore */ }
  }
  currentView = view;

  activeRoute = routeName;
  markActive();
  document.getElementById("settings-link")?.classList.toggle("active", routeName === "settings");
  document.getElementById("read-progress").hidden = true;
  main.dataset.route = routeName;

  closeSidebar();
  main.innerHTML = "";
  const page = document.createElement("div");
  page.className = "fade-in";
  main.append(page);
  view.render(page, routeName === name ? params : []);
  const heading = page.querySelector("h1")?.textContent.trim();
  document.title = heading ? `${heading} · DevPrep` : "DevPrep";
  window.scrollTo({ top: 0 });
}

// Lịch ôn đổi (chấm một câu, gợi nhớ khi đọc xong): cập nhật số câu đến hạn ở thanh bên.
window.addEventListener("devprep:review", () => { renderNav(); markActive(); });
window.addEventListener("hashchange", navigate);
navigate();
