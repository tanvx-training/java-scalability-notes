// Tổng quan lĩnh vực (`#/dashboard`) — điểm vào của một lĩnh vực. Thứ tự trả lời:
// làm gì tiếp (bước kế tiếp theo Hướng dẫn học) → lĩnh vực có gì và đã tới đâu
// (mỗi module một dòng, số liệu nằm ngay trên dòng) → cột phụ: mục mở gần đây,
// buổi thực hành, vị trí trên con đường, chuỗi ngày.
// Kế hoạch tuần là chuyện toàn cục nên chỉ ở trang Tổng quan `#/` và thanh bên.

import { h, sectionTitle, fmtRelative } from "../lib/ui.js";
import { FIELDS, moduleAllowed } from "../data/fields.js";
import { PATHS, SPINE, positionOfField } from "../data/paths.js";
import { getMatrices, getTracks } from "../data/index.js";
import { labs } from "../data/kubernetes/labs.js";
import { currentField, goToField } from "../lib/field.js";
import { recentItems, streakInfo } from "../lib/activity.js";
import { roadmapStats, docsStats, flashStats, quizStats, examStats, matrixStats, interviewStats, trackStats } from "../lib/stats.js";
import { fieldProgress } from "../lib/guides.js";
import { programsOfField } from "../data/practice/index.js";
import { practiceState, nextSession, orderedSessions } from "../lib/practice.js";
import { crumbOf, fieldModules } from "../lib/tree.js";

// Breadcrumb theo cây: Tổng quan / Con đường / chặng.
function treeCrumb(fieldKey) {
  const c = crumbOf(fieldKey);
  const step = c.step ? (c.step.includes("/") ? `Chặng ${c.step}` : c.step) : null;
  return h("nav", { class: "breadcrumb", "aria-label": "Vị trí trong cây" },
    h("a", { href: "#/" }, "Tổng quan"),
    [c.pathLabel, step].filter(Boolean).map((x) => [" / ", h("span", {}, x)]));
}

export function render(root) {
  const fieldKey = currentField();
  const field = FIELDS[fieldKey];
  const fp = moduleAllowed(fieldKey, "guide") ? fieldProgress(fieldKey) : null;

  const page = h("div", { class: "page" });
  page.append(
    treeCrumb(fieldKey),
    h("header", { class: "page-head" }, h("h1", {}, field.label), clampText(field.desc)));

  const main = h("div", { class: "field-main" });
  if (fp) main.append(nextStep(fp));
  if (fieldKey === SPINE.field) main.append(spineBlock());
  main.append(sectionTitle("Trong lĩnh vực này"), moduleList(fieldKey, fp));

  const aside = h("aside", { class: "field-aside" },
    recentBlock(fieldKey), practiceBlock(fieldKey), pathBlock(fieldKey), streakBlock());

  page.append(h("div", { class: "field-split" }, main, aside));
  root.append(page);
}

// Mô tả lĩnh vực có thể dài cả đoạn mục lục sách: gọn ba dòng, mở ra khi cần.
function clampText(text) {
  if (text.length <= 260) return h("p", { class: "sub" }, text);
  const p = h("p", { class: "sub clamp-3" }, text);
  const btn = h("button", { class: "text-btn", type: "button", "aria-expanded": "false", onclick: () => {
    const clamped = p.classList.toggle("clamp-3");
    btn.setAttribute("aria-expanded", String(!clamped));
    btn.textContent = clamped ? "Đọc hết mô tả" : "Thu gọn mô tả";
  } }, "Đọc hết mô tả");
  return [p, btn];
}

// ---------- Việc tiếp theo ----------

function nextStep(fp) {
  const next = fp.next;
  if (!next) {
    return h("section", { class: "lead-panel" },
      h("h2", {}, "Bạn đã đi hết lộ trình khuyến nghị"),
      h("p", {}, "Xem lại tiêu chí “Coi như xong” trong Hướng dẫn học, hoặc sang lĩnh vực kế tiếp trên con đường."),
      h("div", { class: "flex flex-wrap" }, h("a", { class: "btn btn-primary", href: "#/guide" }, "Mở Hướng dẫn học")));
  }
  return h("section", { class: "lead-panel", "aria-label": "Bước tiếp theo" },
    h("p", { class: "lead-meta" }, `Bước tiếp theo, ${fp.doneCount + 1} trên ${fp.total}`),
    h("h2", {}, next.step.title),
    h("p", {}, next.step.desc),
    h("div", { class: "flex flex-wrap" },
      next.step.href ? h("a", { class: "btn btn-primary", href: next.step.href }, "Làm bước này") : null,
      h("a", { class: "btn btn-ghost", href: "#/guide" }, "Xem cả lộ trình"),
      h("span", { class: "faint" }, next.status.detail)));
}

// ---------- Danh sách module kèm số liệu ----------

// Mỗi module: [mô tả ngắn, con số hiện tại, ghi chú của con số].
function moduleFacts(id, fieldKey, fp) {
  switch (id) {
    case "guide":
      return ["Thứ tự học, cách học và tiêu chí hoàn thành", fp ? `${fp.doneCount}/${fp.total}` : "", "bước đã xong"];
    case "certs":
      return ["So sánh KCNA, KCSA, CKAD, CKA và CKS", "", ""];
    case "roadmap": {
      const rm = roadmapStats(fieldKey);
      return [rm.per.length > 1 ? `${rm.per.length} giáo trình: ${rm.per.map((p) => p.label).join(", ")}` : "Bài học theo tuần, tick tới đâu lưu tới đó",
        `${rm.pct}%`, `${rm.done}/${rm.total} bài`];
    }
    case "tracker": {
      const mx = matrixStats(fieldKey);
      return [`Tự đánh giá theo 4 cấp độ, ${getMatrices(fieldKey)[0]?.modules.length ?? 0} module năng lực`, `${mx.pct}%`, `${mx.done}/${mx.total} tiêu chí`];
    }
    case "docs": {
      const dc = docsStats(fieldKey);
      return ["Đọc theo sách và Phần, có mục lục và hướng dẫn đọc", `${dc.read}/${dc.total}`, "đã đọc"];
    }
    case "commands":
      return ["Lệnh, YAML mẫu, quy trình và thẻ trước giờ thi", "", ""];
    case "flashcards": {
      const fl = flashStats(fieldKey);
      return ["Ôn bằng lặp lại ngắt quãng", String(fl.due), `đến hạn, ${fl.fresh} thẻ mới`];
    }
    case "quiz": {
      const qz = quizStats(fieldKey);
      return ["Biết đúng sai ngay sau mỗi câu, có giải thích", qz.acc == null ? `${qz.total}` : `${qz.acc}%`, qz.acc == null ? "câu chưa làm" : `đúng, đã gặp ${qz.seen}/${qz.total}`];
    }
    case "interview": {
      const iv = interviewStats(fieldKey);
      return ["Trả lời thành lời rồi tự chấm theo rubric", iv.passPct == null ? `${iv.total}` : `${iv.passPct}%`, iv.passPct == null ? "câu chưa làm" : `đạt, đã chấm ${iv.seen}/${iv.total}`];
    }
    case "exam": {
      const ex = examStats();
      return ["Bấm giờ, chấm điểm theo domain", ex.best == null ? "" : `${ex.best}%`, ex.best == null ? "chưa thi lần nào" : `cao nhất trong ${ex.count} lượt`];
    }
    case "labs":
      return ["Bài kiểu đề thật, có lời giải và cách kiểm chứng", String(labs.length), "bài"];
    default:
      return ["", "", ""];
  }
}

function moduleList(fieldKey, fp) {
  return h("ul", { class: "row-list" },
    fieldModules(fieldKey).filter((m) => m.id !== "dashboard").map((m) => {
      const [desc, num, note] = moduleFacts(m.id, fieldKey, fp);
      return h("li", {}, h("a", { class: "row-link", href: m.href },
        h("span", { class: "row-text" }, h("strong", {}, m.label), h("small", {}, desc)),
        h("span", { class: "row-figure" }, num ? h("strong", {}, num) : null, note ? h("small", {}, note) : null)));
    }));
}

// ---------- Cột phụ ----------

const asideBlock = (title, ...body) => h("section", { class: "aside-block" }, h("h2", {}, title), body);

function recentBlock(fieldKey) {
  const recent = recentItems(fieldKey).slice(0, 4);
  if (!recent.length) return null;
  return asideBlock("Mở gần đây", h("ul", { class: "plain-list" }, recent.map((r) =>
    h("li", {}, h("a", { href: r.href }, r.title), h("small", {}, `${r.sub ? r.sub + ", " : ""}${fmtRelative(r.ts)}`)))));
}

// Mỗi chương trình thực hành của lĩnh vực một dòng, luôn kèm tên chương trình:
// CKA và CKAD có thể cùng tên buổi kế tiếp.
function practiceBlock(fieldKey) {
  const programs = programsOfField(fieldKey);
  if (!programs.length) return null;
  const state = practiceState();
  return asideBlock("Thực hành", h("ul", { class: "plain-list" }, programs.map((p) => {
    const list = orderedSessions(p);
    const next = nextSession(p, state.done);
    const n = next ? list.findIndex((s) => s.id === next.id) + 1 : list.length;
    return h("li", {},
      h("a", { href: `#/practice/${p.id}` }, next ? `${p.label}: ${next.title}` : `${p.label}: đã xong chương trình`),
      h("small", {}, next ? `Buổi ${n} trên ${list.length}` : `${list.length}/${list.length} buổi`));
  })));
}

// Vị trí trên con đường: cây đầy đủ đã ở thanh bên, ở đây chỉ cần trước và sau.
function pathBlock(fieldKey) {
  const pos = positionOfField(fieldKey);
  if (!pos || (!pos.prev && !pos.next)) return null;
  const go = (label, id) => id
    ? h("li", {}, h("small", {}, label), h("a", { href: "#/dashboard", onclick: (e) => { e.preventDefault(); goToField(id); } }, FIELDS[id].label))
    : null;
  return asideBlock(`Con đường ${PATHS[pos.path].label}`,
    h("ul", { class: "plain-list" }, go("Chặng trước", pos.prev), go(pos.isFoundation ? "Chặng đầu" : "Chặng sau", pos.next)));
}

function streakBlock() {
  const st = streakInfo();
  return asideBlock("Chuỗi ngày học",
    h("p", { class: "mt0 mb-2" }, h("strong", {}, `${st.current} ngày`), h("span", { class: "faint" }, st.best ? `, dài nhất ${st.best}` : "")),
    h("div", { class: "streak-dots", role: "img", "aria-label": `${st.days.filter((d) => d.n).length} trên 14 ngày gần nhất có học` },
      st.days.map((d) => h("span", { class: `${d.n ? "on" : ""}${d.today ? " today" : ""}`, title: `${d.key}: ${d.n} thao tác` }))),
    h("p", { class: "faint mt-1 mb0" }, "14 ngày gần nhất"));
}

// ---------- Trục Senior Java: 4 giai đoạn, mỗi giai đoạn mượn một con đường ----------

function spineBlock() {
  const tracks = getTracks(SPINE.field);
  return h("section", {},
    sectionTitle("Bốn giai đoạn trong 24 tháng"),
    h("p", { class: "muted mt0" }, SPINE.desc),
    h("ol", { class: "row-list" }, SPINE.stages.map((s, i) => {
      const t = tracks.find((x) => x.id === s.track);
      const st = t ? trackStats(t) : null;
      return h("li", {}, h("a", { class: "row-link", href: t ? `#/roadmap/${t.id}` : "#/roadmap", title: s.note ?? null },
        h("span", { class: "row-text" }, h("strong", {}, `${i + 1}. ${t?.name ?? s.track}`),
          h("small", {}, s.path ? `Mượn con đường ${PATHS[s.path].label}` : "DevOps, theo tài liệu giai đoạn")),
        h("span", { class: "row-figure" }, st ? h("strong", {}, `${st.pct}%`) : null, st ? h("small", {}, `${st.done}/${st.total} mục`) : null)));
    })));
}
