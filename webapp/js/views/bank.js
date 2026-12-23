// Ngân hàng đề — phần luyện đề của module Thực hành, dành cho các kỳ thi có ngân hàng câu hỏi.
// views/practice.js chuyển mọi đường dẫn #/practice/<kỳ thi>/bank/… sang đây:
//
//   …/bank                      trang chính của kỳ thi
//   …/bank/list                 toàn bộ câu hỏi, lọc theo domain / mức / trạng thái
//   …/bank/t/<id>               làm một câu
//   …/bank/daily                bộ đề hôm nay
//   …/bank/exam[/run|/result|/retry]   sinh đề thi thử, làm bài, chấm, xem kết quả
//   …/bank/challenge[/<id>]     thử thách theo chủ đề
//   …/bank/weak                 luyện điểm yếu
//
// Dữ liệu câu hỏi nạp theo kỳ thi (data/bank/index.js → loadBank), logic ở lib/bank.js.

import { h, pageHead, sectionTitle, emptyState, mdInto, inlineMd, toast, confirmDialog, fmtClock, fmtDate } from "../lib/ui.js";
import { icon } from "../lib/icons.js";
import { allDocs } from "../data/index.js";
import { BANK_CERTS, bankCert } from "../data/bank/certs.js";
import { BANK_COUNTS, loadBank } from "../data/bank/index.js";
import { getProgram } from "../data/practice/index.js";
import { orderedSessions, doneCount, practiceState } from "../lib/practice.js";
import { daysUntil } from "../lib/review.js";
import * as B from "../lib/bank.js";

const timers = new Set();
let keyHandler = null;
let renderToken = 0;
let listFilter = { domain: null, level: null, status: null, q: "" };

export function cleanup() {
  for (const id of timers) clearInterval(id);
  timers.clear();
  if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; }
}

// Gọi `fn` mỗi giây cho tới khi `el` rời trang hoặc view bị dọn.
function everySecond(el, fn) {
  const id = setInterval(() => {
    if (!el.isConnected) { clearInterval(id); timers.delete(id); return; }
    fn();
  }, 1000);
  timers.add(id);
}

const plural = (n, word) => `${n} ${word}`;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const go = (hash) => { location.hash = hash; };
const docOf = (id) => allDocs.find((d) => d.id === id);

function untilText(ts, now = Date.now()) {
  const d = Math.max(0, daysUntil(ts, now));
  if (d === 0) return "hôm nay";
  if (d === 1) return "ngày mai";
  if (d < 14) return `sau ${d} ngày`;
  return `sau ${Math.round(d / 7)} tuần`;
}

// params: [kỳ thi, trang con, tham số] — phần sau "#/practice/" đã bỏ đoạn "bank".
export function render(root, params = []) {
  cleanup();
  const [certId, sub, arg] = params;
  const cert = bankCert(certId);
  if (!cert) { location.replace("#/practice"); return; }
  // Mở một câu bằng đường dẫn của kỳ thi khác: chuyển về đúng kỳ thi của câu đó.
  const owner = sub === "t" && arg ? arg.split("-")[0] : cert.id;
  if (owner !== cert.id && bankCert(owner)) { location.replace(`#/practice/${owner}/bank/t/${arg}`); return; }
  B.setCert(cert.id);

  const token = ++renderToken;
  root.append(h("div", { class: "page bank" }, pageHead("Ngân hàng đề", "Đang nạp câu hỏi…")));
  loadBank(cert.id).then((tasks) => {
    if (token !== renderToken || !root.isConnected) return;
    const ctx = { root, cert, exam: cert.exam, tasks, byId: new Map(tasks.map((t) => [t.id, t])),
      base: `#/practice/${cert.id}/bank`, program: getProgram(cert.id) ?? null };
    draw(ctx, sub, arg);
  }).catch(() => {
    if (token !== renderToken || !root.isConnected) return;
    root.replaceChildren(h("div", { class: "page bank" }, pageHead("Ngân hàng đề"),
      emptyState("Không nạp được câu hỏi.", "Kiểm tra kết nối rồi tải lại trang.")));
  });
}

function draw(ctx, sub, arg) {
  cleanup();
  ctx.root.innerHTML = "";
  if (sub === "list") renderList(ctx);
  else if (sub === "t") renderTask(ctx, arg);
  else if (sub === "daily") renderDaily(ctx);
  else if (sub === "exam") renderExam(ctx, arg);
  else if (sub === "challenge") renderChallenge(ctx, arg);
  else if (sub === "weak") renderWeak(ctx);
  else renderHub(ctx);
  const heading = ctx.root.querySelector("h1")?.textContent.trim();
  document.title = heading ? `${heading} · DevPrep` : "DevPrep";
  window.scrollTo({ top: 0 });
}

const page = (ctx, ...children) => {
  const el = h("div", { class: "page bank" }, ...children);
  ctx.root.replaceChildren(el);
  return el;
};

// Thực hành / <kỳ thi> / Ngân hàng đề [/ trang con]; kỳ thi chỉ có link khi có chương trình theo buổi.
const crumbs = (ctx, last) => h("div", { class: "breadcrumb" },
  h("a", { href: "#/practice" }, "Thực hành"), " / ",
  ctx.program ? h("a", { href: `#/practice/${ctx.cert.id}` }, ctx.cert.label) : ctx.cert.label, " / ",
  last ? [h("a", { href: ctx.base }, "Ngân hàng đề"), " / ", last] : "Ngân hàng đề");

const domainLabel = (ctx, id) => ctx.exam.domains.find((d) => d.id === id)?.label ?? id;
const compText = (ctx, id) => ctx.exam.competencies.find((c) => c.id === id)?.text ?? id;

const STATUS_BADGE = { new: "", weak: "badge-red", due: "badge-amber", ok: "badge-green" };
const statusBadge = (status) => h("span", { class: `badge ${STATUS_BADGE[status]}` }, B.STATUS_TEXT[status]);
const RESULT_BADGE = { fail: "badge-red", partial: "badge-amber", pass: "badge-green" };

// ---------- Trang chính ----------

function renderHub(ctx) {
  const { cert, exam, tasks } = ctx;
  const now = Date.now();
  const stats = B.loadStats();
  const cov = B.coverage(tasks, stats, exam, now);
  const el = page(ctx, crumbs(ctx));

  el.append(pageHead("Ngân hàng đề",
    `${tasks.length} bài thực hành kiểu đề thi ${cert.label}. Làm trên cluster của bạn hoặc nhẩm lời giải, mở đáp án rồi tự chấm; câu làm chưa được sẽ quay lại sớm hơn.`));

  el.append(h("div", { class: "seg bank-certs", role: "group", "aria-label": "Kỳ thi" }, BANK_CERTS.map((c) =>
    h("button", { type: "button", class: c.id === cert.id ? "on" : "", "aria-pressed": String(c.id === cert.id), onclick: () => go(`#/practice/${c.id}/bank`) },
      `${c.label} · ${BANK_COUNTS[c.id]?.total ?? 0} câu`))));

  el.append(h("dl", { class: "stat-row" },
    [["Đã làm", `${cov.all.seen}/${cov.all.total}`], ["Đã vững", cov.all.solid], ["Cần làm lại", cov.all.weak + cov.all.due], ["Mức sẵn sàng", `${cov.ready}%`]].map(([label, n]) =>
      h("div", {}, h("dt", {}, label), h("dd", {}, String(n))))));

  // ---- Bộ đề hôm nay ----
  const today = B.todaySet(cert.id, tasks, exam, now);
  const done = today.ids.filter((id) => today.marks[id]).length;
  const streak = B.dailyStreak(B.dailyLog(), now);
  const minutes = today.ids.reduce((a, id) => a + (ctx.byId.get(id)?.minutes ?? 0), 0);
  const finished = done === today.ids.length;
  el.append(h("div", { class: "lead-panel bank-today" },
    h("p", { class: "lead-meta" }, streak ? `Chuỗi ${plural(streak, "ngày")} làm đủ bộ đề` : "Mỗi ngày một bộ đề nhỏ, rút theo tỷ trọng đề thi"),
    h("h2", {}, finished ? "Xong bộ đề hôm nay" : done ? `Bộ đề hôm nay: còn ${today.ids.length - done}/${today.ids.length} câu` : `Bộ đề hôm nay: ${plural(today.ids.length, "câu")}, khoảng ${minutes} phút`),
    h("p", {}, finished
      ? `${today.ids.filter((id) => today.marks[id] === "pass").length}/${today.ids.length} câu làm đúng trong giờ. Bộ đề mới có vào ngày mai; còn sức thì thử một thử thách.`
      : "Gồm câu đến hạn làm lại và câu mới. Bộ đề giữ nguyên cả ngày, làm dở có thể quay lại."),
    h("div", { class: "flex flex-wrap" },
      finished
        ? h("a", { class: "btn btn-primary", href: `${ctx.base}/challenge` }, "Chọn một thử thách")
        : h("a", { class: "btn btn-primary btn-lg", href: `${ctx.base}/daily` }, done ? "Làm tiếp" : "Bắt đầu"),
      finished ? h("a", { class: "btn", href: `${ctx.base}/daily` }, "Xem lại bộ đề") : null)));
  const size = B.config().daily;
  el.append(h("p", { class: "bank-size" }, h("span", { class: "muted" }, "Cỡ bộ đề hằng ngày"),
    h("span", { class: "seg", role: "group", "aria-label": "Cỡ bộ đề hằng ngày" }, B.DAILY_SIZES.map((n) =>
      h("button", { type: "button", class: n === size ? "on" : "", "aria-pressed": String(n === size), onclick: () => {
        if (n === size) return;
        const now2 = B.setDailySize(n, cert.id);
        toast(now2 ? `Bộ đề hôm nay đã rút lại với ${n} câu.` : `Từ ngày mai bộ đề có ${n} câu; bộ đề hôm nay đang làm dở nên giữ nguyên.`, "info", 4000);
        draw(ctx);
      } }, `${n} câu`)))));

  // ---- Các cách luyện ----
  const run = B.currentRun();
  const weak = B.weakComps(cov, exam);
  const row = (href, title, desc, figure) => h("li", {}, h("a", { class: "row-link", href },
    h("span", { class: "row-text" }, h("strong", {}, title), h("small", {}, desc)),
    figure ? h("span", { class: "row-figure" }, h("small", {}, figure)) : null,
    icon("chevron-right")));
  const prog = ctx.program;
  const sessions = prog ? orderedSessions(prog).length : 0;
  const mocks = prog?.mocks?.length ?? 0;
  el.append(sectionTitle("Luyện tập"), h("ul", { class: "row-list" },
    prog ? row(`#/practice/${cert.id}`, "Chương trình theo buổi",
      `${plural(sessions, "buổi")} có hướng dẫn từng bước${mocks ? `, kết thúc bằng ${plural(mocks, "đề mock")} cố định` : ""}. Học ở đó, luyện đề ở đây.`,
      `${doneCount(prog, practiceState().done)}/${sessions} buổi`) : null,
    row(`${ctx.base}/exam`, "Sinh đề thi thử", `Đề ngẫu nhiên theo tỷ trọng domain, bấm giờ như thi thật (${exam.durationMin} phút, đậu từ ${exam.passPct}%).`,
      run ? "đang làm dở" : `${B.examHistory(cert.id).length} đề đã làm`),
    row(`${ctx.base}/challenge`, "Thử thách theo chủ đề", "Một chủ đề, vài câu, có giới hạn thời gian và ba hạng thành tích.", plural(cert.topics.length + B.SPECIALS.length, "thử thách")),
    row(`${ctx.base}/weak`, "Luyện điểm yếu", weak.length ? `Yếu nhất: ${compText(ctx, weak[0].id)}.` : "Hiện ra khi bạn đã làm ít nhất hai câu của một năng lực.", weak.length ? plural(weak.length, "năng lực") : ""),
    row(`${ctx.base}/list`, "Toàn bộ câu hỏi", "Duyệt theo domain, mức độ và trạng thái; tìm theo tên.", plural(tasks.length, "câu"))));

  // ---- Độ phủ theo domain ----
  el.append(sectionTitle("Độ phủ theo domain"),
    h("ul", { class: "mem-legend", "aria-label": "Chú giải" },
      [["is-fresh", "Đã vững"], ["is-due", "Đã làm, chưa vững"], ["is-fading", "Làm chưa được"]].map(([c, t]) => h("li", {}, h("i", { class: `mem-key ${c}`, "aria-hidden": "true" }), t))),
    h("ul", { class: "row-list mem-list bank-cov" }, exam.domains.map((d) => {
      const c = cov.domains[d.id];
      const mid = c.seen - c.solid - c.weak;
      return h("li", {},
        h("a", { class: "mem-name", href: `${ctx.base}/list`, onclick: () => { listFilter = { domain: d.id, level: null, status: null, q: "" }; } }, `${d.label} · ${d.weight}%`),
        h("span", { class: "mem-bar bank-bar", role: "img", "aria-label": `${c.solid} đã vững, ${mid} chưa vững, ${c.weak} chưa làm được, ${c.total - c.seen} chưa làm` },
          c.solid ? h("i", { class: "is-fresh", style: `flex:${c.solid}` }) : null,
          mid ? h("i", { class: "is-due", style: `flex:${mid}` }) : null,
          c.weak ? h("i", { class: "is-fading", style: `flex:${c.weak}` }) : null,
          c.total - c.seen ? h("i", { class: "is-none", style: `flex:${c.total - c.seen}` }) : null),
        h("span", { class: "mem-num" }, `${c.seen}/${c.total} đã làm`));
    })));

  const p = B.pace(tasks, stats);
  if (p != null) {
    const full = B.examSize("full");
    el.append(h("p", { class: "muted", style: "margin-top:16px" },
      `Nhịp làm bài: ${p.toFixed(1).replace(".", ",")} lần thời gian mục tiêu. `,
      p <= 1.05 ? "Giữ nhịp này là kịp một đề đầy đủ." : `Với nhịp này, một đề ${full.n} câu cần khoảng ${Math.round(full.minutes * 0.85 * p)} phút so với ${full.minutes} phút được phép.`));
  }

  const history = B.examHistory(cert.id).slice(-3).reverse();
  if (history.length) {
    el.append(sectionTitle("Đề thi thử gần đây"), h("ul", { class: "row-list" }, history.map((r) => h("li", {},
      h("a", { class: "row-link", href: `${ctx.base}/exam` },
        h("span", { class: "row-text" }, h("strong", {}, `${B.examSize(r.size).label} · mã ${r.seed}`), h("small", {}, fmtDate(r.at))),
        h("span", { class: "row-figure" }, h("strong", {}, `${r.total}%`), h("small", {}, r.pass ? "đạt" : "chưa đạt")))))));
  }

  el.append(h("p", { class: "faint bank-note" },
    `Câu hỏi soạn theo curriculum ${cert.label} v${exam.curriculum.version}; lời giải chưa được chạy kiểm trên cluster thật. Gặp lệnh không chạy như mô tả, hãy tin tài liệu chính thức ghi ở cuối mỗi câu.`));
}

// ---------- Danh sách câu ----------

function renderList(ctx) {
  const { tasks, exam } = ctx;
  const now = Date.now();
  const stats = B.loadStats();
  const el = page(ctx, crumbs(ctx, "Toàn bộ câu hỏi"), pageHead("Toàn bộ câu hỏi", `${tasks.length} câu ${ctx.cert.label}, xếp theo curriculum.`));

  const list = h("ul", { class: "row-list" });
  const count = h("p", { class: "faint", "aria-live": "polite" });
  const chipRow = (items, key) => h("div", { class: "chip-row" }, items.map(([value, label]) => {
    const chip = h("button", { type: "button", class: "chip" }, label);
    chip.dataset.value = String(value);
    chip.addEventListener("click", () => { listFilter = { ...listFilter, [key]: listFilter[key] === value ? null : value }; sync(); });
    chip.dataset.key = key;
    return chip;
  }));
  const search = h("input", { class: "input", type: "search", placeholder: "Tìm theo tên câu…", "aria-label": "Tìm theo tên câu", value: listFilter.q });
  search.addEventListener("input", () => { listFilter = { ...listFilter, q: search.value }; sync(); });

  const filters = h("div", { class: "bank-filters" },
    chipRow(exam.domains.map((d) => [d.id, d.label]), "domain"),
    h("div", { class: "flex flex-wrap" },
      chipRow([1, 2, 3].map((l) => [l, B.LEVEL_TEXT[l]]), "level"),
      chipRow(B.STATUSES.map((s) => [s, B.STATUS_TEXT[s]]), "status")),
    search);

  function sync() {
    for (const chip of filters.querySelectorAll(".chip")) {
      const on = String(listFilter[chip.dataset.key]) === chip.dataset.value;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-pressed", String(on));
    }
    const q = listFilter.q.trim().toLowerCase();
    const shown = tasks.filter((t) =>
      (!listFilter.domain || t.domain === listFilter.domain) &&
      (!listFilter.level || t.level === listFilter.level) &&
      (!listFilter.status || B.statusOf(stats[t.id], now) === listFilter.status) &&
      (!q || t.title.toLowerCase().includes(q) || t.id.includes(q)));
    count.textContent = shown.length === tasks.length ? "" : `${shown.length}/${tasks.length} câu khớp bộ lọc.`;
    list.replaceChildren(...shown.map((t) => taskRow(ctx, t, B.statusOf(stats[t.id], now))));
    if (!shown.length) list.replaceChildren(h("li", { class: "faint", style: "padding:16px 0" }, "Không có câu nào khớp bộ lọc."));
  }
  el.append(filters, count, list);
  sync();
}

function taskRow(ctx, t, status, extra) {
  return h("li", {}, h("a", { class: "row-link", href: `${ctx.base}/t/${t.id}` },
    h("span", { class: "row-text" },
      h("strong", { html: inlineMd(t.title) }),
      h("small", {}, [domainLabel(ctx, t.domain), B.LEVEL_TEXT[t.level], `${t.minutes} phút`].join(" · "))),
    extra ?? (status === "new" ? null : statusBadge(status))));
}

// ---------- Một câu ----------

// Phần đầu và đề bài của một câu. `weight`: điểm của câu trong đề thi thử (nếu có).
function taskHead(ctx, t, { weight, tag = "h2" } = {}) {
  return h("header", { class: "bank-head" },
    h("p", { class: "review-meta" },
      h("span", { class: "badge badge-blue" }, domainLabel(ctx, t.domain)),
      h("span", { class: "badge" }, B.LEVEL_TEXT[t.level]),
      h("span", { class: "badge" }, `Mục tiêu ${t.minutes} phút`),
      weight ? h("span", { class: "badge" }, `${weight}% điểm`) : null),
    h(tag, { class: "bank-title", html: inlineMd(t.title) }),
    h("p", { class: "bank-context" }, "Làm việc trên: ", h("span", { html: inlineMd(t.context) })));
}

// hints: hiện khối gợi ý (tắt trong phòng thi thử, vì đề thật không có gợi ý).
function taskBody(t, { hints = true } = {}) {
  const body = h("div", { class: "prose bank-task" });
  mdInto(body, t.task);
  const out = [body];
  if (hints && t.hints?.length) {
    out.push(h("details", { class: "reveal" },
      h("summary", {}, `Gợi ý (${t.hints.length})`),
      h("ul", { class: "reveal-body bank-traps" }, t.hints.map((x) => h("li", { html: inlineMd(x) })))));
  }
  if (t.setup) {
    const setup = h("div", { class: "reveal-body prose" });
    mdInto(setup, t.setup);
    out.push(h("details", { class: "reveal" },
      h("summary", {}, "Dựng tình huống trên cluster của bạn"),
      h("p", { class: "faint", style: "margin:0 16px" }, "Đề thật đã dựng sẵn; khối này thay cho phần đó. Với câu xử lý sự cố, đọc kỹ khối này là lộ nguyên nhân."),
      setup));
  }
  return out;
}

function answerBlock(ctx, t) {
  const sol = h("div", { class: "prose" });
  mdInto(sol, t.solution);
  const check = h("div", { class: "prose" });
  mdInto(check, t.check);
  const refs = (t.refs ?? []).map(docOf).filter(Boolean);
  return h("section", { class: "bank-answer" },
    h("h3", {}, "Lời giải"), sol,
    h("h3", {}, "Cách kiểm"), check,
    h("h3", {}, "Bẫy hay gặp"), h("ul", { class: "bank-traps" }, t.traps.map((x) => h("li", { html: inlineMd(x) }))),
    h("h3", {}, "Tra cứu"),
    h("ul", { class: "plain-list bank-links" },
      t.docs.map((d) => h("li", {}, h("a", { href: d.href, target: "_blank", rel: "noopener" }, `${d.label} ↗`))),
      refs.map((d) => h("li", {}, h("a", { href: `#/docs/${d.id}`, target: "_blank", rel: "noopener" }, d.title)))),
    h("p", { class: "faint" }, `Năng lực trong curriculum: ${compText(ctx, t.comp)}.`));
}

const draftBox = (value = "") => h("textarea", {
  class: "input bank-draft", rows: 5, spellcheck: "false", "aria-label": "Nháp lời giải",
  placeholder: "Không có cluster bên cạnh? Gõ các lệnh và YAML bạn sẽ dùng, rồi mở lời giải để đối chiếu.",
}, value);

const gradeRow = (onPick, current) => h("div", { class: "grade-row bank-grades" }, B.RESULTS.map((r) =>
  h("button", { type: "button", class: `grade-btn grade-${r}${current === r ? " on" : ""}`, "aria-pressed": String(current === r), onclick: () => onPick(r) },
    B.RESULT_TEXT[r], h("small", {}, B.RESULT_HINT[r]))));

// Thẻ làm một câu ở chế độ luyện: bấm giờ, mở lời giải, tự chấm. onResult(result, secs) gọi một lần.
function drillCard(ctx, t, { onResult, after }) {
  let secs = 0;
  let revealed = false;
  let graded = false;
  const limit = t.minutes * 60;
  const clock = h("span", { class: "pr-timer", role: "timer" }, `${fmtClock(0)} / ${fmtClock(limit)}`);
  everySecond(clock, () => {
    if (revealed) return;
    secs += 1;
    clock.textContent = `${fmtClock(secs)} / ${fmtClock(limit)}`;
    clock.classList.toggle("over", secs > limit);
  });
  const draft = draftBox();
  const showBtn = h("button", { class: "btn btn-primary", type: "button" }, "Xem lời giải và tự chấm");
  const reveal = h("div", { class: "bank-reveal", hidden: true, tabindex: "-1" });
  const result = h("div", { "aria-live": "polite" });

  function open() {
    if (revealed) return;
    revealed = true;
    showBtn.parentElement.hidden = true;
    draft.readOnly = true;
    reveal.hidden = false;
    reveal.append(answerBlock(ctx, t),
      h("p", { class: "review-ask" }, `Bạn làm thế nào? Thời gian: ${fmtClock(secs)} (mục tiêu ${fmtClock(limit)}).`),
      gradeRow(pick), result);
    reveal.focus({ preventScroll: true });
    reveal.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function pick(r) {
    if (graded) return;
    graded = true;
    for (const b of reveal.querySelectorAll(".grade-btn")) b.disabled = true;
    const stat = B.recordResult(t.id, r, secs);
    result.replaceChildren(h("p", { class: "muted" }, `Đã ghi: ${B.RESULT_TEXT[r].toLowerCase()}. Câu này quay lại ${untilText(stat.due)}.`), after ? after() : null);
    onResult?.(r, secs);
  }
  showBtn.addEventListener("click", open);

  const el = h("article", { class: "review-card bank-card" },
    taskHead(ctx, t), h("p", { class: "bank-clock" }, clock), taskBody(t), draft,
    h("div", { class: "review-show" }, showBtn), reveal);
  return { el, open, pick, isRevealed: () => revealed, isGraded: () => graded };
}

function bindDrillKeys(getCard) {
  keyHandler = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.matches("input, select, textarea, button, summary, a")) return;
    const card = getCard();
    if (!card) return;
    if (e.code === "Space" && !card.isRevealed()) { e.preventDefault(); card.open(); }
    else if (card.isRevealed() && !card.isGraded() && ["1", "2", "3"].includes(e.key)) { e.preventDefault(); card.pick(B.RESULTS[+e.key - 1]); }
  };
  document.addEventListener("keydown", keyHandler);
}

function renderTask(ctx, id) {
  const t = ctx.byId.get(id);
  if (!t) {
    page(ctx, crumbs(ctx, "Không tìm thấy"), pageHead("Không có câu này"), emptyState(`Không có câu “${id ?? ""}”.`, "", h("a", { class: "btn btn-primary", href: `${ctx.base}/list` }, "Mở danh sách câu")));
    return;
  }
  const stat = B.loadStats()[t.id];
  const same = ctx.tasks.filter((x) => x.comp === t.comp);
  const i = same.indexOf(t);
  const next = same[i + 1] ?? ctx.tasks[ctx.tasks.indexOf(t) + 1];
  const card = drillCard(ctx, t, {
    after: () => h("div", { class: "flex flex-wrap" },
      next ? h("a", { class: "btn btn-primary", href: `${ctx.base}/t/${next.id}` }, "Câu kế tiếp") : null,
      h("a", { class: "btn", href: `${ctx.base}/list` }, "Về danh sách")),
  });
  const el = page(ctx, crumbs(ctx, t.id),
    h("h1", { class: "sr-only" }, t.title),
    stat?.n ? h("p", { class: "faint" }, `Đã làm ${plural(stat.n, "lần")}, lần gần nhất: ${B.RESULT_TEXT[stat.r].toLowerCase()}.`) : null,
    card.el);
  bindDrillKeys(() => (el.isConnected ? card : null));
}

// ---------- Phiên luyện nhiều câu (bộ đề hôm nay, thử thách, điểm yếu) ----------
// opts: { title, ids, marks (kết quả đã có, để làm tiếp), limitMin, back, onMark(id, result), onEnd({ marks, pct, inTime }) → node }

function runDrill(ctx, opts) {
  cleanup();
  const { ids } = opts;
  const marks = { ...(opts.marks ?? {}) };
  const startedAt = Date.now();
  const limitSec = opts.limitMin ? opts.limitMin * 60 : null;
  let current = null;

  const progressText = h("span", { class: "muted small" });
  const progressBar = h("span", {});
  const overall = limitSec ? h("span", { class: "pr-timer", role: "timer", title: "Thời gian còn lại của cả lượt" }, fmtClock(limitSec)) : null;
  const stage = h("div", { class: "review-stage" });
  const el = page(ctx,
    h("h1", { class: "sr-only" }, opts.title),
    h("div", { class: "flex spread", style: "margin-bottom:6px" },
      h("a", { class: "btn btn-ghost btn-sm", href: opts.back ?? ctx.base }, "← Thoát"),
      h("span", { class: "flex" }, overall, progressText)),
    h("div", { class: "progress" }, progressBar),
    stage);
  if (overall) {
    everySecond(overall, () => {
      const left = limitSec - Math.floor((Date.now() - startedAt) / 1000);
      overall.textContent = left >= 0 ? fmtClock(left) : `quá ${fmtClock(-left)}`;
      overall.classList.toggle("over", left < 60);
    });
  }

  function show() {
    const todo = ids.filter((id) => !marks[id]);
    const doneN = ids.length - todo.length;
    progressBar.style.width = `${(doneN / ids.length) * 100}%`;
    if (!todo.length) return end();
    const t = ctx.byId.get(todo[0]);
    progressText.textContent = `Câu ${doneN + 1}/${ids.length}`;
    const last = todo.length === 1;
    current = drillCard(ctx, t, {
      onResult: (r) => { marks[t.id] = r; opts.onMark?.(t.id, r); },
      after: () => h("div", { class: "flex flex-wrap" },
        h("button", { class: "btn btn-primary", type: "button", onclick: show }, last ? "Xem kết quả" : "Câu tiếp")),
    });
    stage.replaceChildren(current.el);
    window.scrollTo({ top: 0 });
  }

  function end() {
    current = null;
    progressText.textContent = "Hoàn thành";
    const score = pct(ids.reduce((a, id) => a + B.RESULT_MARK[marks[id]], 0), ids.length);
    const inTime = !limitSec || (Date.now() - startedAt) / 1000 <= limitSec;
    const counts = Object.fromEntries(B.RESULTS.map((r) => [r, ids.filter((id) => marks[id] === r).length]));
    stage.replaceChildren(
      h("h2", { class: "bank-end-title" }, `${opts.title}: ${score}%`),
      opts.onEnd?.({ marks, pct: score, inTime }) ?? null,
      h("dl", { class: "stat-row" }, B.RESULTS.map((r) => h("div", {}, h("dt", {}, B.RESULT_TEXT[r]), h("dd", {}, String(counts[r]))))),
      h("ul", { class: "row-list" }, ids.map((id) => taskRow(ctx, ctx.byId.get(id), null,
        h("span", { class: `badge ${RESULT_BADGE[marks[id]]}` }, B.RESULT_TEXT[marks[id]])))),
      h("div", { class: "flex flex-wrap", style: "margin-top:20px" },
        h("a", { class: "btn btn-primary", href: ctx.base }, "Về ngân hàng đề"),
        h("a", { class: "btn", href: `${ctx.base}/challenge` }, "Thử thách khác")));
    window.scrollTo({ top: 0 });
  }

  bindDrillKeys(() => (el.isConnected ? current : null));
  show();
}

function renderDaily(ctx) {
  const today = B.todaySet(ctx.cert.id, ctx.tasks, ctx.exam);
  runDrill(ctx, {
    title: "Bộ đề hôm nay", ids: today.ids, marks: today.marks,
    onMark: (id, r) => B.markDaily(ctx.cert.id, id, r),
    onEnd: () => {
      const streak = B.dailyStreak(B.dailyLog());
      return h("p", { class: "muted" }, streak > 1 ? `Chuỗi ${plural(streak, "ngày")} liên tiếp làm đủ bộ đề. Bộ đề mới có vào ngày mai.` : "Bộ đề mới có vào ngày mai.");
    },
  });
}

// ---------- Thử thách ----------

const tierBadge = (tierId) => {
  const t = B.TIERS.find((x) => x.id === tierId);
  return t ? h("span", { class: `badge ${{ gold: "badge-green", silver: "badge-blue", bronze: "badge-amber" }[t.id]}` }, t.label) : null;
};

function renderChallenge(ctx, id) {
  const { cert, tasks } = ctx;
  const stats = B.loadStats();
  const all = B.challengeList({ tasks, stats, topics: cert.topics });
  const ch = all.find((c) => c.id === id);
  if (id && ch && ch.n > 0) {
    const ids = B.pickChallenge({ tasks, stats, challenge: ch, topics: cert.topics, seed: `${Date.now()}` });
    runDrill(ctx, {
      title: ch.title, ids, limitMin: ch.minutes, back: `${ctx.base}/challenge`,
      onEnd: ({ pct: score, inTime }) => {
        const rec = B.recordChallenge(cert.id, ch.id, score, inTime);
        const tier = B.tierOf(score, inTime);
        return h("p", { class: "muted" },
          tier ? `Hạng lượt này: ${tier.label}. ` : "Lượt này chưa đạt hạng nào (cần từ 60%). ",
          inTime ? "" : "Quá thời gian cho phép nên không tính hạng Thuần thục. ",
          `Thành tích tốt nhất: ${rec.best}% sau ${plural(rec.runs, "lượt")}.`);
      },
    });
    return;
  }

  const best = B.challengeBest(cert.id);
  const el = page(ctx, crumbs(ctx, "Thử thách"), pageHead("Thử thách theo chủ đề",
    "Mỗi thử thách rút vài câu của một chủ đề, ưu tiên câu bạn chưa làm hoặc làm chưa được, và có giới hạn thời gian cho cả lượt."));
  el.append(h("p", { class: "muted" }, "Hạng: ", B.TIERS.slice().reverse().map((t, i) => [i ? " · " : "", `${t.label} từ ${t.min}%`]), ". Hạng Thuần thục còn đòi xong trong thời gian cho phép."));
  const row = (c) => {
    const b = best[c.id];
    const off = c.n === 0;
    const text = h("span", { class: "row-text" },
      h("strong", {}, c.title),
      h("small", {}, off ? "Chưa có câu nào phù hợp." : [c.desc, `${plural(c.n, "câu")} trong ${c.minutes} phút`, c.kind === "topic" ? `rút từ ${c.size} câu` : `${c.size} câu phù hợp`].filter(Boolean).join(" · ")));
    const fig = b ? h("span", { class: "row-figure" }, h("strong", {}, `${b.best}%`), h("small", {}, plural(b.runs, "lượt"))) : null;
    return h("li", {}, off
      ? h("div", { class: "row-link is-off" }, text)
      : h("a", { class: "row-link", href: `${ctx.base}/challenge/${c.id}` }, text, b ? tierBadge(b.tier) : null, fig, icon("chevron-right")));
  };
  el.append(sectionTitle("Theo chủ đề", cert.topics.length), h("ul", { class: "row-list" }, all.filter((c) => c.kind === "topic").map(row)),
    sectionTitle("Đặc biệt"), h("ul", { class: "row-list" }, all.filter((c) => c.kind === "special").map(row)));
}

// ---------- Luyện điểm yếu ----------

function renderWeak(ctx) {
  const { tasks, exam } = ctx;
  const stats = B.loadStats();
  const cov = B.coverage(tasks, stats, exam);
  const weak = B.weakComps(cov, exam);
  const ids = B.pickWeak({ tasks, stats, exam, seed: `${Date.now()}` });
  const el = page(ctx, crumbs(ctx, "Điểm yếu"), pageHead("Luyện điểm yếu",
    "Xếp các năng lực theo kết quả lần làm gần nhất của từng câu. Lượt luyện rút câu từ những năng lực yếu nhất, câu làm chưa được đứng trước."));
  if (!ids.length) {
    el.append(emptyState("Chưa thấy điểm yếu nào.", "Danh sách hiện ra khi bạn đã làm ít nhất hai câu của một năng lực và kết quả trung bình dưới 80%.",
      h("a", { class: "btn btn-primary", href: `${ctx.base}/daily` }, "Làm bộ đề hôm nay")));
    return;
  }
  const start = h("button", { class: "btn btn-primary btn-lg", type: "button" }, `Luyện ${plural(ids.length, "câu")}`);
  start.addEventListener("click", () => runDrill(ctx, { title: "Luyện điểm yếu", ids, back: `${ctx.base}/weak` }));
  el.append(h("div", { class: "flex flex-wrap", style: "margin-bottom:8px" }, start));
  if (weak.length) {
    el.append(sectionTitle("Năng lực yếu nhất", weak.length), h("ul", { class: "row-list" }, weak.map((c) => h("li", {},
      h("div", { class: "row-link is-static" },
        h("span", { class: "row-text" }, h("strong", {}, c.text), h("small", {}, `${domainLabel(ctx, c.domain)} · đã làm ${c.seen}/${c.total} câu`)),
        h("span", { class: "row-figure" }, h("strong", {}, `${Math.round(c.avg * 100)}%`), h("small", {}, c.weak ? `${c.weak} câu chưa được` : "chưa vững")))))));
  }
}

// ---------- Đề thi thử ----------

function renderExam(ctx, arg) {
  const run = B.currentRun();
  if (arg === "run") {
    if (run && run.cert === ctx.cert.id) return run.phase === "mark" ? renderMarking(ctx, run) : renderExamRun(ctx, run);
    return go(`${ctx.base}/exam`);
  }
  if (arg === "result") return renderExamResult(ctx);
  if (arg === "retry") {
    const last = B.examHistory(ctx.cert.id).at(-1);
    const ids = (last?.ids ?? []).filter((id) => last.marks?.[id] !== "pass" && ctx.byId.has(id));
    if (!ids.length) return go(`${ctx.base}/exam`);
    return runDrill(ctx, { title: "Làm lại câu chưa đạt", ids, back: `${ctx.base}/exam` });
  }
  renderExamSetup(ctx, run);
}

function renderExamSetup(ctx, run) {
  const { cert, exam, tasks } = ctx;
  const el = page(ctx, crumbs(ctx, "Đề thi thử"), pageHead("Sinh đề thi thử",
    `Đề rút ngẫu nhiên theo đúng tỷ trọng domain của ${cert.label}, điểm mỗi câu theo độ dài của câu. Không xem được lời giải cho tới khi nộp bài; sau đó bạn tự chấm từng câu theo lời giải.`));

  if (run) {
    const other = run.cert !== cert.id;
    el.append(h("div", { class: "lead-panel" },
      h("h2", {}, `Đang có một đề ${bankCert(run.cert)?.label ?? ""} làm dở`),
      h("p", {}, run.phase === "mark" ? "Bạn đã nộp bài nhưng chưa chấm xong." : "Đồng hồ vẫn chạy từ lúc bắt đầu, như thi thật."),
      h("div", { class: "flex flex-wrap" },
        h("a", { class: "btn btn-primary", href: `#/practice/${run.cert}/bank/exam/run` }, run.phase === "mark" ? "Chấm tiếp" : "Làm tiếp"),
        h("button", { class: "btn", type: "button", onclick: async () => {
          if (await confirmDialog("Huỷ đề đang làm? Kết quả của đề này sẽ không được lưu.", { okLabel: "Huỷ đề", danger: true })) { B.clearRun(); draw(ctx, "exam"); }
        } }, "Huỷ đề này"))));
  } else {
    let size = "full";
    let prefer = "any";
    const seg = (items, get, set, label) => {
      const box = h("div", { class: "seg", role: "group", "aria-label": label });
      const paint = () => box.replaceChildren(...items.map(([v, text]) =>
        h("button", { type: "button", class: get() === v ? "on" : "", "aria-pressed": String(get() === v), onclick: () => { set(v); paint(); } }, text)));
      paint();
      return box;
    };
    const seed = h("input", { class: "input", type: "text", maxlength: "8", placeholder: "để trống = đề mới", "aria-label": "Mã đề", style: "max-width:200px" });
    const start = h("button", { class: "btn btn-primary btn-lg", type: "button" }, "Bắt đầu làm bài");
    start.addEventListener("click", () => {
      const typed = B.cleanSeed(seed.value);
      B.startExam({ cert: cert.id, size, seed: typed || B.newSeed(), tasks, exam, prefer: typed ? "any" : prefer });
      go(`${ctx.base}/exam/run`);
    });
    el.append(h("div", { class: "lead-panel bank-setup" },
      h("h2", {}, "Đề mới"),
      h("div", { class: "bank-field" }, h("span", {}, "Cỡ đề"),
        seg(B.EXAM_SIZES.map((s) => [s.id, `${s.label}: ${s.n} câu, ${s.minutes} phút`]), () => size, (v) => { size = v; }, "Cỡ đề")),
      h("div", { class: "bank-field" }, h("span", {}, "Chọn câu"),
        seg([["any", "Ngẫu nhiên"], ["new", "Ưu tiên câu chưa làm"], ["weak", "Ưu tiên câu yếu"]], () => prefer, (v) => { prefer = v; }, "Cách chọn câu")),
      h("div", { class: "bank-field" }, h("span", {}, "Mã đề"), seed,
        h("small", { class: "faint" }, "Nhập mã của một đề cũ để làm lại đúng đề đó (bỏ qua mục Chọn câu).")),
      h("div", { class: "flex flex-wrap", style: "margin-top:16px" }, start)));
  }

  const fixed = ctx.program?.mocks ?? [];
  if (fixed.length) {
    el.append(sectionTitle("Đề cố định của chương trình", fixed.length),
      h("p", { class: "muted" }, "Đề soạn sẵn, làm ở cuối chương trình theo buổi; câu của các đề này không nằm trong ngân hàng."),
      h("ul", { class: "row-list" }, fixed.map((m) => h("li", {}, h("a", { class: "row-link", href: `#/practice/${cert.id}/mock/${m.id}` },
        h("span", { class: "row-text" }, h("strong", {}, m.title), h("small", {}, `${plural((m.questions ?? []).length, "câu")} · ${m.durationMin} phút`)),
        icon("chevron-right"))))));
  }

  const history = B.examHistory(cert.id).slice().reverse();
  if (history.length) {
    el.append(sectionTitle("Lịch sử", history.length), h("div", { class: "table-wrap" }, h("table", { class: "table bank-history" },
      h("thead", {}, h("tr", {}, ["Ngày", "Đề", "Mã đề", "Điểm", "Kết quả", "Thời gian"].map((x) => h("th", {}, x)))),
      h("tbody", {}, history.map((r) => h("tr", {},
        h("td", {}, fmtDate(r.at)), h("td", {}, `${B.examSize(r.size).label} (${r.n} câu)`), h("td", {}, h("code", {}, r.seed)),
        h("td", {}, `${r.total}%`), h("td", {}, h("span", { class: `badge ${r.pass ? "badge-green" : "badge-red"}` }, r.pass ? "Đạt" : "Chưa đạt")),
        h("td", {}, r.usedSec != null ? `${Math.round(r.usedSec / 60)} phút` : "")))))),
      h("p", { class: "flex flex-wrap" },
        h("a", { class: "btn btn-sm", href: `${ctx.base}/exam/result` }, "Xem đề gần nhất"),
        h("a", { class: "btn btn-sm", href: `${ctx.base}/exam/retry` }, "Làm lại câu chưa đạt của đề gần nhất")));
  }
}

function renderExamRun(ctx, run) {
  cleanup();
  const total = run.minutes * 60;
  const leftSec = () => total - Math.floor((Date.now() - run.startedAt) / 1000);
  const submit = (usedSec) => { run.phase = "mark"; run.usedSec = Math.min(total, usedSec); B.saveRun(run); draw(ctx, "exam", "run"); };
  if (leftSec() <= 0) { toast("Đề này đã hết giờ. Chuyển sang phần chấm.", "info", 5000); return submit(total); }

  let at = Math.min(run.at ?? 0, run.ids.length - 1);
  run.notes = run.notes ?? {};
  const clock = h("span", { class: "exam-timer", role: "timer" }, fmtClock(leftSec()));
  const where = h("span", { class: "muted small grow" });
  const nav = h("div", { class: "palette bank-palette", role: "group", "aria-label": "Chọn câu" });
  const stage = h("div", {});
  const flagBtn = h("button", { class: "btn btn-sm", type: "button" });
  const prevBtn = h("button", { class: "btn btn-sm", type: "button", onclick: () => move(at - 1) }, "← Trước");
  const nextBtn = h("button", { class: "btn btn-sm", type: "button", onclick: () => move(at + 1) }, "Sau →");
  const submitBtn = h("button", { class: "btn btn-sm btn-primary", type: "button" }, "Nộp bài");
  submitBtn.addEventListener("click", async () => {
    const open = run.ids.filter((id) => !run.done[id]).length;
    const msg = open ? `Còn ${plural(open, "câu")} chưa đánh dấu làm xong. Nộp bài và chuyển sang chấm?` : "Nộp bài và chuyển sang chấm?";
    if (await confirmDialog(msg, { okLabel: "Nộp bài" })) submit(total - leftSec());
  });

  page(ctx,
    h("h1", { class: "sr-only" }, `Đề thi thử ${ctx.cert.label}`),
    h("div", { class: "exam-topbar bank-topbar" }, clock, where, prevBtn, nextBtn, flagBtn, submitBtn),
    nav, stage);

  everySecond(clock, () => {
    const left = leftSec();
    clock.textContent = fmtClock(Math.max(0, left));
    clock.classList.toggle("low", left <= 600);
    if (left <= 0) { toast("Hết giờ. Chuyển sang phần chấm.", "info", 5000); submit(total); }
  });

  function paintNav() {
    nav.replaceChildren(...run.ids.map((id, i) => h("button", {
      type: "button",
      class: [i === at ? "current" : "", run.done[id] ? "answered" : "", run.flags[id] ? "flagged" : ""].filter(Boolean).join(" "),
      "aria-label": `Câu ${i + 1}${run.done[id] ? ", đã làm" : ""}${run.flags[id] ? ", đã đánh dấu" : ""}`,
      "aria-current": i === at ? "true" : null,
      onclick: () => move(i),
    }, String(i + 1))));
  }

  function move(i) {
    at = Math.max(0, Math.min(run.ids.length - 1, i));
    run.at = at;
    B.saveRun(run);
    const id = run.ids[at];
    const t = ctx.byId.get(id);
    where.textContent = `Câu ${at + 1}/${run.ids.length} · mã đề ${run.seed}`;
    prevBtn.disabled = at === 0;
    nextBtn.disabled = at === run.ids.length - 1;
    flagBtn.textContent = run.flags[id] ? "Bỏ đánh dấu" : "Đánh dấu xem lại";
    flagBtn.onclick = () => { run.flags[id] = !run.flags[id]; B.saveRun(run); move(at); };
    const draft = draftBox(run.notes[id] ?? "");
    draft.addEventListener("change", () => { run.notes[id] = draft.value.slice(0, 4000); B.saveRun(run); });
    const doneBox = h("input", { type: "checkbox" });
    doneBox.checked = !!run.done[id];
    doneBox.addEventListener("change", () => { run.done[id] = doneBox.checked; B.saveRun(run); paintNav(); });
    stage.replaceChildren(h("article", { class: "review-card bank-card" },
      taskHead(ctx, t, { weight: run.weights[id] }), taskBody(t, { hints: false }), draft,
      h("label", { class: "bank-donebox" }, doneBox, " Tôi đã làm xong câu này"),
      h("div", { class: "flex flex-wrap", style: "margin-top:16px" },
        at < run.ids.length - 1 ? h("button", { class: "btn btn-primary", type: "button", onclick: () => move(at + 1) }, "Câu sau") : null)));
    paintNav();
    window.scrollTo({ top: 0 });
  }
  move(at);
}

function renderMarking(ctx, run) {
  cleanup();
  const { exam } = ctx;
  const el = page(ctx, crumbs(ctx, "Chấm đề"), pageHead("Chấm đề thi thử",
    `Mã đề ${run.seed}. Đối chiếu từng câu với lời giải và cách kiểm, rồi chọn mức phù hợp. "Làm được một phần" tính nửa số điểm của câu.`));
  const status = h("span", { class: "muted grow", "aria-live": "polite" });
  const save = h("button", { class: "btn btn-primary", type: "button" }, "Lưu kết quả");
  const paint = () => {
    const n = run.ids.filter((id) => run.marks[id]).length;
    status.textContent = `Đã chấm ${n}/${run.ids.length} câu.`;
    save.disabled = n < run.ids.length;
  };
  save.addEventListener("click", () => { B.finishExam(run, ctx.tasks, exam); go(`${ctx.base}/exam/result`); });

  run.ids.forEach((id, i) => {
    const t = ctx.byId.get(id);
    const body = h("div", { class: "reveal-body" }, taskBody(t));
    const grades = h("div", {});
    const drawGrades = () => grades.replaceChildren(gradeRow((r) => { run.marks[id] = r; B.saveRun(run); drawGrades(); paint(); }, run.marks[id]));
    drawGrades();
    el.append(h("section", { class: "bank-mark" },
      h("p", { class: "bank-mark-n" }, `Câu ${i + 1}${run.done[id] ? "" : " · bạn chưa đánh dấu làm xong"}`),
      taskHead(ctx, t, { weight: run.weights[id], tag: "h2" }),
      h("details", { class: "reveal" }, h("summary", {}, "Xem lại đề bài"), body),
      run.notes?.[id] ? h("details", { class: "reveal" }, h("summary", {}, "Nháp của bạn"), h("pre", { class: "reveal-body bank-note-pre" }, run.notes[id])) : null,
      answerBlock(ctx, t), grades));
  });
  el.append(h("div", { class: "bank-savebar" }, status, save));
  paint();
}

function renderExamResult(ctx) {
  const { exam } = ctx;
  const r = B.examHistory(ctx.cert.id).at(-1);
  if (!r) return go(`${ctx.base}/exam`);
  const el = page(ctx, crumbs(ctx, "Kết quả"), pageHead(`Kết quả đề thi thử: ${r.total}%`,
    `${B.examSize(r.size).label}, mã đề ${r.seed}, ${fmtDate(r.at)}. ${r.pass ? `Đạt: từ ${exam.passPct}% là đậu.` : `Chưa đạt: cần từ ${exam.passPct}%.`}`));
  el.append(h("dl", { class: "stat-row" },
    [["Điểm", `${r.total}%`], ["Điểm đậu", `${exam.passPct}%`], ["Thời gian dùng", r.usedSec != null ? `${Math.round(r.usedSec / 60)} phút` : "không rõ"],
      ["Câu đạt đủ", `${r.ids.filter((id) => r.marks[id] === "pass").length}/${r.n}`]].map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v)))));

  el.append(sectionTitle("Theo domain"), h("ul", { class: "row-list mem-list" }, exam.domains.filter((d) => r.byDomain[d.id]?.max).map((d) => {
    const v = r.byDomain[d.id];
    const p = pct(v.got, v.max);
    return h("li", {},
      h("span", { class: "mem-name" }, d.label),
      h("span", { class: `progress ${p >= exam.passPct ? "green" : "red"}` }, h("span", { style: `width:${p}%` })),
      h("span", { class: "mem-num" }, `${p}% của ${v.max} điểm`));
  })));

  el.append(sectionTitle("Từng câu", r.n), h("ul", { class: "row-list" }, r.ids.filter((id) => ctx.byId.has(id)).map((id) =>
    taskRow(ctx, ctx.byId.get(id), null, h("span", { class: `badge ${RESULT_BADGE[r.marks[id] ?? "fail"]}` }, B.RESULT_TEXT[r.marks[id] ?? "fail"])))));

  const failed = r.ids.filter((id) => r.marks[id] !== "pass").length;
  el.append(h("div", { class: "flex flex-wrap", style: "margin-top:20px" },
    failed ? h("a", { class: "btn btn-primary", href: `${ctx.base}/exam/retry` }, `Làm lại ${plural(failed, "câu")} chưa đạt`) : null,
    h("a", { class: failed ? "btn" : "btn btn-primary", href: `${ctx.base}/exam` }, "Sinh đề mới"),
    h("a", { class: "btn", href: ctx.base }, "Về ngân hàng đề")));
}

// ---------- Dải "Ngân hàng đề" trên trang Tổng quan ----------
// Chỉ hiện khi đã từng làm câu nào đó; không nạp dữ liệu câu hỏi.
export function homeBank() {
  const state = B.dailyGlance();
  if (!state) return null;
  const label = bankCert(state.cert)?.label ?? "";
  const text = state.total == null
    ? `Bộ đề ${label} hôm nay chưa mở`
    : state.done >= state.total ? `Đã xong bộ đề ${label} hôm nay` : `Bộ đề ${label} hôm nay: còn ${state.total - state.done}/${state.total} câu`;
  const due = state.total == null || state.done < state.total;
  return h("a", { class: `review-strip${due ? " has-due" : ""}`, href: `#/practice/${state.cert}/bank${due ? "/daily" : ""}` },
    h("span", { class: "review-strip-main" }, h("strong", {}, "Ngân hàng đề"), h("span", {}, state.streak > 1 ? `${text} · chuỗi ${state.streak} ngày` : text)),
    h("span", { class: "review-strip-go" }, due ? "Làm ngay" : "Mở", icon("chevron-right")));
}
