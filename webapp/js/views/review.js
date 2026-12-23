// Ôn hôm nay (`#/review`) — hàng đợi ôn ngắt quãng chung cho mọi lĩnh vực: câu tự kiểm của
// bài học, câu hỏi của nút roadmap, flashcards và câu phỏng vấn đã luyện. Trang gồm phần
// chuẩn bị (số câu đến hạn, chỗ yếu, trí nhớ theo lĩnh vực) và phiên ôn từng câu.
// Tệp cũng xuất `openRecall()` (gợi nhớ ngay khi đọc xong một tài liệu) và `homeReview()`.

import { h, pageHead, sectionTitle, emptyState, inlineMd, codeNode, openOverlay, toast } from "../lib/ui.js";
import { icon } from "../lib/icons.js";
import { FIELDS } from "../data/fields.js";
import { allDocs } from "../data/index.js";
import { goToField } from "../lib/field.js";
import { DAY, daysUntil, GRADES, GRADE_TEXT, KINDS, KIND_TEXT, LEVEL_TEXT, config, setConfig, gradeItem, enrolItem, setSuspended,
  saveAnswer, answersOf, reviewedToday } from "../lib/review.js";
import { reviewSummary, todayQueue, sync } from "../lib/review-app.js";

let keyHandler = null;

export function cleanup() {
  if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; }
}

const fieldLabel = (id) => FIELDS[id]?.label ?? "Roadmap";
const docOf = (id) => allDocs.find((d) => d.id === id);
const docTitle = (d) => (d.chapter != null ? `Ch. ${d.chapter} · ${d.title}` : d.title);
const plural = (n, word) => `${n} ${word}`;

// "hôm nay" / "ngày mai" / "sau 5 ngày" / "sau 3 tuần" — cho mốc ôn kế tiếp.
export function untilText(ts, now = Date.now()) {
  const d = Math.max(0, daysUntil(ts, now));
  if (d === 0) return "hôm nay";
  if (d === 1) return "ngày mai";
  if (d < 14) return `sau ${d} ngày`;
  if (d < 60) return `sau ${Math.round(d / 7)} tuần`;
  return `sau ${Math.round(d / 30)} tháng`;
}

const shortDate = (ts) => new Date(ts).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });

export function render(root, params = []) {
  cleanup();
  renderSetup(root);
}

// ---------- Trang chuẩn bị ----------

function renderSetup(root) {
  cleanup();
  root.innerHTML = "";
  const now = Date.now();
  const s = reviewSummary(now);
  const cfg = config();
  const dueTotal = s.due + s.fading;
  const page = h("div", { class: "page review" });

  page.append(pageHead("Ôn hôm nay",
    "Mỗi câu bạn đã học sẽ quay lại sau 2, 7, 21 rồi 63 ngày. Trả lời được thì khoảng cách giãn ra, quên thì câu quay lại sớm."));

  if (!s.enrolled) {
    page.append(emptyState("Chưa có câu nào trong hàng ôn.",
      "Câu hỏi tự vào hàng ôn khi bạn đánh dấu một tài liệu là đã đọc, tick một bài học, chọn “Đã nắm” ở một chủ đề roadmap, chấm một flashcard hoặc luyện một câu phỏng vấn.",
      h("div", { class: "flex flex-wrap", style: "justify-content:center" },
        h("a", { class: "btn btn-primary", href: "#/goals" }, "Mở roadmap"),
        h("a", { class: "btn", href: "#/docs" }, "Mở tài liệu"))));
    root.append(page);
    return;
  }

  page.append(h("dl", { class: "stat-row" },
    [["Đến hạn hôm nay", dueTotal], ["Trong đó đang quên", s.fading], ["Đã ôn hôm nay", reviewedToday()], ["Đang theo dõi", s.enrolled]].map(([label, n]) =>
      h("div", {}, h("dt", {}, label), h("dd", {}, String(n))))));

  // ---- Bắt đầu phiên ----
  const selected = new Set(KINDS.filter((k) => s.byKind[k]));
  const startBtn = h("button", { class: "btn btn-primary btn-lg", type: "button" });
  const note = h("p", { class: "faint", style: "margin:12px 0 0" });
  const chipRow = h("div", { class: "chip-row" });
  const countIn = () => KINDS.filter((k) => selected.has(k)).reduce((n, k) => n + (s.byKind[k] || 0), 0);
  const drawStart = () => {
    const n = Math.min(countIn(), cfg.perDay);
    startBtn.textContent = n ? `Bắt đầu ôn ${plural(n, "câu")}` : "Không có câu nào được chọn";
    startBtn.disabled = !n;
    note.textContent = countIn() > cfg.perDay
      ? `Còn ${countIn() - cfg.perDay} câu nữa đến hạn. Phiên này lấy ${cfg.perDay} câu gấp nhất; ôn xong có thể làm tiếp.`
      : "Phím tắt: Space xem đối chiếu, 1 đến 4 để chấm.";
  };
  for (const k of KINDS) {
    if (!s.byKind[k]) continue;
    const chip = h("button", { class: "chip on", type: "button", "aria-pressed": "true" }, `${KIND_TEXT[k]} (${s.byKind[k]})`);
    chip.addEventListener("click", () => {
      if (selected.has(k)) selected.delete(k); else selected.add(k);
      chip.classList.toggle("on", selected.has(k));
      chip.setAttribute("aria-pressed", String(selected.has(k)));
      drawStart();
    });
    chipRow.append(chip);
  }
  startBtn.addEventListener("click", () => {
    const { queue } = todayQueue({ kinds: selected, limit: cfg.perDay });
    if (queue.length) renderSession(root, queue);
  });

  if (dueTotal) {
    drawStart();
    page.append(h("div", { class: "lead-panel review-start" },
      h("h2", {}, s.fading ? `${plural(dueTotal, "câu")} đến hạn, ${s.fading} câu đang quên` : `${plural(dueTotal, "câu")} đến hạn`),
      chipRow, h("div", { class: "flex flex-wrap", style: "margin-top:16px" }, startBtn), note));
  } else {
    page.append(h("div", { class: "lead-panel review-start" },
      h("h2", {}, "Hôm nay không có câu nào đến hạn"),
      h("p", {}, s.nextDue ? `Câu kế tiếp đến hạn ${untilText(s.nextDue, now)}. Dùng thời gian này để học phần mới.` : "Dùng thời gian này để học phần mới."),
      h("div", { class: "flex flex-wrap" }, h("a", { class: "btn btn-primary", href: "#/goals" }, "Học tiếp trên roadmap"))));
  }

  // ---- Bảy ngày tới ----
  const max = Math.max(1, ...s.week);
  const dayName = (i) => (i === 0 ? "Hôm nay" : i === 1 ? "Mai" : new Date(now + i * DAY).toLocaleDateString("vi-VN", { weekday: "short" }));
  page.append(sectionTitle("Bảy ngày tới"),
    h("ol", { class: "review-week", "aria-label": "Số câu đến hạn trong bảy ngày tới" },
      s.week.map((total, i) => {
        return h("li", { title: `${dayName(i)}: ${total} câu` },
          h("span", { class: "review-week-n" }, String(total)),
          h("span", { class: "review-week-bar", "aria-hidden": "true" }, h("i", { style: `height:${Math.round((total / max) * 100)}%` })),
          h("span", { class: "review-week-d" }, dayName(i)));
      })));

  // ---- Chỗ yếu ----
  if (s.weak.length) {
    page.append(sectionTitle("Chỗ yếu", s.weak.length),
      h("p", { class: "muted", style: "margin:-4px 0 12px" }, "Những câu bạn đã quên từ hai lần trở lên hoặc vừa trả lời sai. Đọc lại phần liên quan trước lần ôn tới."),
      h("ul", { class: "row-list review-weak" }, s.weak.slice(0, 12).map((w) => weakRow(w, now))),
      ...(s.weak.length > 12 ? [h("p", { class: "faint" }, `Còn ${s.weak.length - 12} câu nữa, sẽ hiện khi các câu trên được cải thiện.`)] : []));
  }

  // ---- Trí nhớ theo lĩnh vực ----
  const fields = Object.entries(s.byField).map(([id, c]) => ({ id, ...c, total: c.fresh + c.due + c.fading }))
    .sort((a, b) => (b.due + b.fading) - (a.due + a.fading) || b.total - a.total);
  page.append(sectionTitle("Trí nhớ theo lĩnh vực"),
    h("ul", { class: "mem-legend", "aria-label": "Chú giải" },
      ["fresh", "due", "fading"].map((l) => h("li", {}, h("i", { class: `mem-key is-${l}`, "aria-hidden": "true" }), LEVEL_TEXT[l]))),
    h("ul", { class: "row-list mem-list" }, fields.map((f) =>
      h("li", {},
        h("span", { class: "mem-name" }, fieldLabel(f.id)),
        h("span", { class: "mem-bar", role: "img", "aria-label": `${f.fresh} còn nhớ, ${f.due} đến hạn, ${f.fading} đang quên` },
          ["fresh", "due", "fading"].map((l) => (f[l] ? h("i", { class: `is-${l}`, style: `flex:${f[l]}` }) : null))),
        h("span", { class: "mem-num" }, f.due + f.fading ? `${f.due + f.fading}/${f.total} cần ôn` : `${f.total} câu`)))));

  // ---- Cấu hình ----
  const perDay = h("select", { class: "select", "aria-label": "Số câu mỗi phiên" },
    [10, 20, 30, 50].map((n) => h("option", { value: String(n), selected: n === cfg.perDay }, `${n} câu mỗi phiên`)));
  perDay.addEventListener("change", () => { setConfig({ perDay: +perDay.value }); renderSetup(root); });
  page.append(sectionTitle("Nhịp ôn"),
    h("div", { class: "flex flex-wrap review-config" }, perDay,
      h("span", { class: "muted small" }, s.off ? `${s.off} câu đang tạm bỏ khỏi hàng ôn.` : "Câu gấp nhất được ôn trước, xen kẽ giữa các lĩnh vực.")));

  root.append(page);
}

function weakRow(w, now) {
  const doc = w.item.docs.map(docOf).find(Boolean);
  const go = (href, field) => (e) => { e.preventDefault(); if (field) goToField(field, href); else location.hash = href; };
  return h("li", {},
    h("div", { class: "review-weak-q" },
      h("span", { html: inlineMd(w.item.prompt) }),
      h("small", {}, [fieldLabel(w.item.field), w.item.title, `quên ${w.entry.lapses || 0} lần`, w.level === "fresh" ? `ôn lại ${untilText(w.entry.due, now)}` : LEVEL_TEXT[w.level].toLowerCase()].filter(Boolean).join(" · "))),
    h("div", { class: "review-weak-act" },
      w.leech ? h("span", { class: "badge badge-red" }, "Hay quên") : null,
      doc ? h("a", { class: "btn btn-sm", href: `#/docs/${doc.id}`, onclick: go(`#/docs/${doc.id}`, doc.field) }, "Đọc lại") : null));
}

// ---------- Phiên ôn ----------

function renderSession(root, list) {
  cleanup();
  root.innerHTML = "";
  const page = h("div", { class: "page review" });
  root.append(page);

  const queue = list.map((x) => x.item);
  const counts = { again: 0, hard: 0, good: 0, easy: 0 };
  let total = queue.length;
  let done = 0;
  let revealed = false;
  let answerBox = null;

  const progressText = h("span", { class: "muted small" });
  const progressBar = h("span", {});
  const stage = h("div", { class: "review-stage" });

  function doGrade(g) {
    const item = queue[0];
    if (answerBox) saveAnswer(item.id, answerBox.value);
    counts[g]++;
    gradeItem(item, g);
    if (g === "again") { queue.push(item); total++; } // quay lại cuối phiên
    done++;
    queue.shift();
    if (!queue.length) renderEnd(); else show();
  }

  function skip() {
    const item = queue.shift();
    setSuspended(item, true);
    total--;
    toast("Đã tạm bỏ câu này khỏi hàng ôn.", "info");
    if (!queue.length) renderEnd(); else show();
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    const item = queue[0];
    const typed = answerBox?.value.trim();
    const box = stage.querySelector(".review-reveal");
    box.hidden = false;
    stage.querySelector(".review-show").hidden = true;
    if (answerBox) answerBox.readOnly = true;
    const prev = answersOf(item.id).filter((a) => a.t !== typed)[0];
    if (prev) {
      box.prepend(h("details", { class: "review-prev" },
        h("summary", {}, `Lần trước bạn trả lời (${shortDate(prev.at)})`), h("p", {}, prev.t)));
    }
    // Rời ô nhập để phím 1–4 chấm được, nhưng không đặt tiêu điểm lên một mức chấm nào:
    // Enter lỡ tay không được tự chấm "Lại".
    box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function show() {
    revealed = false;
    const item = queue[0];
    progressText.textContent = `Câu ${done + 1}/${total}`;
    progressBar.style.width = `${(done / total) * 100}%`;
    stage.innerHTML = "";

    answerBox = item.kind === "card" ? null : h("textarea", {
      class: "input review-answer", rows: 4, "aria-label": "Câu trả lời của bạn",
      placeholder: "Gõ câu trả lời bằng lời của bạn trước khi xem đối chiếu (không bắt buộc). Ctrl + Enter để xem.",
    });
    answerBox?.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); reveal(); }
    });

    const grades = h("div", { class: "grade-row" }, GRADES.map((g) => {
      const hint = { again: "chưa trả lời được", hard: "nhớ mơ hồ", good: "trả lời được", easy: "trả lời trôi chảy" }[g];
      return h("button", { class: `grade-btn grade-${g}`, type: "button", onclick: () => doGrade(g) }, GRADE_TEXT[g], h("small", {}, hint));
    }));

    stage.append(h("article", { class: "review-card" },
      h("p", { class: "review-meta" },
        h("span", { class: "badge badge-blue" }, fieldLabel(item.field)),
        h("span", { class: "badge" }, KIND_TEXT[item.kind]),
        item.where ? h("span", { class: "faint" }, item.where) : null),
      item.title ? h("p", { class: "review-title" }, item.title) : null,
      h("h2", { class: "review-q", html: inlineMd(item.prompt) }),
      answerBox,
      h("div", { class: "review-show" },
        h("button", { class: "btn btn-primary", type: "button", onclick: reveal }, "Xem đối chiếu")),
      h("div", { class: "review-reveal", hidden: true, tabindex: "-1" },
        reference(item),
        h("p", { class: "review-ask" }, "Bạn trả lời thế nào?"),
        grades,
        h("button", { class: "muted-link review-skip", type: "button", onclick: skip }, "Tạm bỏ câu này khỏi hàng ôn"))));
    (answerBox ?? stage.querySelector(".review-show .btn")).focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  function renderEnd() {
    cleanup();
    page.innerHTML = "";
    const left = todayQueue().total;
    page.append(
      pageHead("Xong phiên ôn", `${plural(done, "lượt trả lời")}. Lịch ôn của từng câu đã được cập nhật.`),
      h("dl", { class: "stat-row" }, GRADES.map((g) => h("div", {}, h("dt", {}, GRADE_TEXT[g]), h("dd", {}, String(counts[g]))))),
      h("div", { class: "flex flex-wrap" },
        left ? h("button", { class: "btn btn-primary", type: "button", onclick: () => renderSession(root, todayQueue({ limit: config().perDay }).queue) }, `Ôn tiếp ${plural(Math.min(left, config().perDay), "câu")}`) : null,
        h("button", { class: left ? "btn" : "btn btn-primary", type: "button", onclick: () => renderSetup(root) }, "Về trang ôn"),
        h("a", { class: "btn", href: "#/goals" }, "Học phần mới")));
  }

  keyHandler = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.matches("input, select, textarea")) return;
    if (!queue.length) return;
    if (e.code === "Space" && !revealed) { e.preventDefault(); reveal(); }
    else if (revealed && ["1", "2", "3", "4"].includes(e.key)) { e.preventDefault(); doGrade(GRADES[+e.key - 1]); }
  };
  document.addEventListener("keydown", keyHandler);

  page.append(
    h("div", { class: "flex spread", style: "margin-bottom:6px" },
      h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => renderSetup(root) }, "← Thoát phiên"),
      progressText),
    h("div", { class: "progress" }, progressBar),
    stage);
  show();
}

// Phần đối chiếu của một câu: đáp án nếu có, không thì nơi để tự kiểm lại.
function reference(item) {
  const docLinks = item.docs.map(docOf).filter(Boolean).slice(0, 3);
  const links = [
    ...docLinks.map((d) => ({ href: `#/docs/${d.id}`, label: docTitle(d), sub: d.group ?? fieldLabel(d.field) })),
    item.kind === "lesson" ? { href: item.href, label: "Mở bài học", sub: item.where } : null,
    item.kind === "goal" ? { href: item.href, label: "Mở roadmap", sub: item.where.replace(/^Roadmap /, "") } : null,
  ].filter(Boolean);
  // Mở thẻ mới để không mất phiên ôn đang dở.
  const linkList = links.length ? h("ul", { class: "plain-list review-links" }, links.map((l) =>
    h("li", {}, h("a", { href: l.href, target: "_blank", rel: "noopener" }, l.label, h("small", {}, l.sub))))) : null;

  if (item.kind === "card") {
    return h("div", { class: "explain-box ok" }, h("div", { html: inlineMd(item.answer.back) }), codeNode(item.answer.code));
  }
  if (item.kind === "interview") {
    return h("div", {},
      item.answer.mustCover.length ? h("div", { class: "explain-box" },
        h("strong", {}, "Ý phải có"), h("ul", {}, item.answer.mustCover.map((m) => h("li", { html: inlineMd(m) })))) : null,
      h("div", { class: "explain-box ok" }, h("strong", {}, "Đáp án mẫu"), h("div", { html: inlineMd(item.answer.model) })),
      linkList);
  }
  return h("div", { class: "explain-box" },
    h("strong", {}, "Tự đối chiếu"),
    h("p", {}, "Câu này không có đáp án mẫu. Nếu chưa chắc, mở lại phần liên quan rồi chấm theo đúng những gì bạn nhớ được trước khi mở."),
    linkList);
}

// ---------- Gợi nhớ ngay khi đọc xong ----------

const RECALL = [["good", "Trả lời được"], ["hard", "Còn mơ hồ"], ["again", "Chưa trả lời được"]];

// items: câu lấy từ recallItems(docId). Đóng mà không chấm thì câu vẫn vào hàng ôn với lịch mặc định (2 ngày).
export function openRecall(items, { title = "Gợi nhớ nhanh" } = {}) {
  if (!items.length) return null;
  let overlay;
  const blocks = items.map((item, i) => {
    const area = h("textarea", { class: "input", rows: 3, "aria-label": `Câu trả lời cho câu ${i + 1}`, placeholder: "Trả lời bằng lời của bạn (không bắt buộc)…" });
    const when = h("p", { class: "faint recall-when", "aria-live": "polite" });
    const seg = h("div", { class: "seg", role: "group", "aria-label": "Bạn trả lời thế nào?" });
    const draw = (cur) => seg.replaceChildren(...RECALL.map(([g, label]) => h("button", {
      type: "button", class: g === cur ? "on" : "", "aria-pressed": String(g === cur),
      onclick: () => {
        const entry = enrolItem(item, g, Date.now(), { force: true });
        saveAnswer(item.id, area.value);
        when.textContent = `Hẹn ôn lại: ${untilText(entry.due)}.`;
        draw(g);
      },
    }, label)));
    draw(null);
    return h("section", { class: "recall-item" },
      h("p", { class: "recall-q", html: inlineMd(item.prompt) }), area, seg, when);
  });
  overlay = openOverlay({
    title,
    className: "recall-panel",
    body: h("div", { class: "overlay-body" },
      h("p", { class: "muted" }, "Không nhìn lại tài liệu, thử trả lời rồi tự chấm. Kết quả quyết định khi nào câu quay lại ở trang Ôn hôm nay."),
      blocks),
    foot: h("div", { class: "overlay-foot" },
      h("span", { class: "faint grow" }, "Bỏ qua thì các câu này vẫn được hẹn ôn sau 2 ngày."),
      h("button", { class: "btn btn-primary", type: "button", onclick: () => overlay.close() }, "Xong")),
    onClose: () => { window.removeEventListener("hashchange", onNav); sync(); },
  });
  // Bảng nằm ngoài vùng router quản lý: đổi trang thì tự đóng.
  function onNav() { overlay.close(); }
  window.addEventListener("hashchange", onNav);
  overlay.panel.querySelector("textarea")?.focus();
  return overlay;
}

// ---------- Dải "Ôn hôm nay" trên trang Tổng quan ----------

export function homeReview() {
  const now = Date.now();
  const s = reviewSummary(now);
  if (!s.enrolled) return null;
  const due = s.due + s.fading;
  const text = due
    ? [`${plural(due, "câu")} đến hạn ôn`, s.fading ? `${s.fading} câu đang quên` : null].filter(Boolean).join(", ")
    : `Không có câu nào đến hạn${s.nextDue ? `, câu kế tiếp ${untilText(s.nextDue, now)}` : ""}`;
  return h("a", { class: `review-strip${due ? " has-due" : ""}`, href: "#/review" },
    h("span", { class: "review-strip-main" }, h("strong", {}, "Ôn hôm nay"), h("span", {}, text)),
    h("span", { class: "review-strip-go" }, due ? "Ôn ngay" : "Xem lịch ôn", icon("chevron-right")));
}
