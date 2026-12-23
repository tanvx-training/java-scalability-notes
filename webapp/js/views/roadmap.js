// Lộ trình học đa track — nay là 20 track thuộc 12 lĩnh vực: CKAD, CKA, CKS, đọc
// Kubernetes in Action, đọc CKA Study Guide và đọc Kubernetes: Up and Running
// (Kubernetes), đọc System Programming Coursebook (Lập trình hệ thống), đọc
// Spring Start Here (Spring Start Here), đọc Spring Security in Action (Spring
// Security), đọc Modern Concurrency in Java (Modern Concurrency), đọc Designing
// Data-Intensive Applications (DDIA), đọc Kafka: The Definitive Guide (Kafka),
// đọc Modern Java in Action (Modern Java in Action), đọc Well-Grounded Java (The
// Well-Grounded Java Developer), đọc Java Concurrency in Practice (Java
// Concurrency in Practice), đọc Optimizing Cloud Native Java (Optimizing Cloud
// Native Java), và 4 giai đoạn của Lộ trình Senior Java (Senior
// Java) — giáo trình tương tác theo tuần: mỗi mục là một bài học chi tiết
// (mở/đóng được), tiến độ lưu localStorage.

import { h, pageHead, inlineMd, mdInto, toast, confirmDialog, stripMd, answerDetails } from "../lib/ui.js";
import { icon } from "../lib/icons.js";
import { store } from "../lib/store.js";
import { recordActivity, pushRecent } from "../lib/activity.js";
import { getTrack } from "../data/roadmap.js";
import { getTracks } from "../data/index.js";
import { FIELDS } from "../data/fields.js";
import { currentField } from "../lib/field.js";
import { trackGuide, firstTrackOf } from "../lib/guides.js";
import { trackGuideBody } from "./guide.js";
import { lessonAnswer } from "../lib/review-app.js";

export function render(root, params) {
  const track = getTrack(params[0]);
  if (!track) return renderChooser(root);
  renderTrack(root, track, params[1]);
}

// ---------------- Trang chọn lộ trình ----------------

function trackStats(track, checked) {
  const items = track.weeks.flatMap((w) => w.items);
  const done = items.filter((it) => checked[it.id]).length;
  return { done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

function renderChooser(root) {
  const fieldKey = currentField();
  const field = FIELDS[fieldKey];
  const list = getTracks(fieldKey);
  const page = h("div", { class: "page" });
  const checked = store.get("roadmap.checked", {});

  page.append(pageHead(
    "Lộ trình học",
    `${field.label}: ${list.length > 1 ? `${list.length} giáo trình` : "một giáo trình"}. Mỗi mục là một bài học, tick tới đâu lưu tới đó.`
  ));

  page.append(
    h("p", { class: "muted" },
      fieldKey === "kubernetes" ? "Thứ tự chứng chỉ: CKAD, rồi CKA, rồi CKS. " : null,
      "Chưa biết bắt đầu từ đâu? Xem ", h("a", { href: "#/guide" }, "Hướng dẫn học"), "."));

  const startHere = firstTrackOf(fieldKey);
  const grid = h("ul", { class: "row-list" });
  for (const track of list) {
    const s = trackStats(track, checked);
    const started = s.done > 0;
    grid.append(h("li", {},
      h("a", { class: "row-link track-row", href: `#/roadmap/${track.id}` },
        h("span", { class: "row-text" },
          h("strong", {}, track.label, track.id === startHere && !started ? h("span", { class: "badge badge-green ml-2" }, "Bắt đầu tại đây") : null),
          track.name !== track.label ? h("small", { class: "track-name" }, track.name) : null,
          h("small", {}, track.desc),
          h("small", { class: "faint" }, track.prereq)),
        h("span", { class: "row-figure" },
          h("strong", {}, `${s.pct}%`),
          h("small", {}, `${s.done}/${s.total} bài`),
          h("span", { class: `progress thin${s.pct >= 100 ? " green" : ""}` }, h("span", { style: `width:${s.pct}%` }))))));
  }
  page.append(grid);
  root.append(page);
}

// ---------------- Trang giáo trình của một track ----------------

function renderTrack(root, track, focusItemId) {
  const page = h("div", { class: "page" });
  const checked = store.get("roadmap.checked", {});

  const allItems = track.weeks.flatMap((w) => w.items);
  const doneCount = () => allItems.filter((it) => checked[it.id]).length;

  const weekRefreshers = [];
  const lessonOpeners = new Map();

  const progressBar = h("span", {});
  const progressText = h("span", { style: "font-weight:700" });

  function refreshProgress() {
    const done = doneCount();
    const pct = Math.round((done / allItems.length) * 100);
    progressBar.style.width = pct + "%";
    progressText.textContent = `${done}/${allItems.length} bài · ${pct}%`;
  }

  page.append(
    h("div", { class: "breadcrumb" },
      h("a", { href: "#/roadmap" }, "Lộ trình học"), " / ", track.label),
    pageHead(
      `Lộ trình ${track.label} (${track.durationWeeks} tuần)`,
      `${track.desc} Bấm vào tiêu đề mỗi mục để mở bài học, tick ô vuông khi đã nắm vững. ${track.prereq}`
    )
  );

  const continueBtn = h("button", { class: "btn btn-primary btn-sm" }, "Tiếp tục học");
  continueBtn.addEventListener("click", () => {
    const next = allItems.find((it) => !checked[it.id]);
    if (!next) { toast(`Bạn đã hoàn thành toàn bộ lộ trình ${track.label}! `, "success"); return; }
    lessonOpeners.get(next.id)?.();
  });

  page.append(
    h("div", { class: "card", style: "margin-bottom:16px" },
      h("div", { class: "flex spread" },
        h("strong", {}, `Tiến độ ${track.label}`),
        progressText),
      h("div", { class: "progress green", style: "margin-top:8px" }, progressBar),
      h("div", { class: "flex", style: "margin-top:12px" },
        continueBtn,
        h("button", {
          class: "btn btn-sm btn-danger",
          onclick: async () => {
            const ok = await confirmDialog(`Xoá tiến độ lộ trình ${track.label}? Các lộ trình khác không bị ảnh hưởng.`,
              { title: "Đặt lại tiến độ", okLabel: "Xoá", danger: true });
            if (!ok) return;
            for (const it of allItems) delete checked[it.id];
            store.set("roadmap.checked", checked);
            location.reload();
          },
        }, "Đặt lại tiến độ"))
    )
  );

  const tg = trackGuide(track.id);
  if (tg) {
    const details = h("details", { class: "card track-guide" },
      h("summary", {},
        h("span", { class: "grow" }, "Cách học track này"),
        h("a", { class: "faint", href: "#/guide", onclick: (e) => e.stopPropagation() }, "Hướng dẫn học đầy đủ"),
        icon("chevron-right", "chev")),
      trackGuideBody(tg));
    if (doneCount() === 0) details.setAttribute("open", "");
    page.append(details);
  }

  const firstOpen = track.weeks.find((w) => w.items.some((it) => !checked[it.id]))?.id;

  for (const week of track.weeks) {
    const weekDone = () => week.items.filter((it) => checked[it.id]).length;

    const weekNum = h("div", { class: "week-num" },
      week.badge ?? week.week.replace("Tuần ", ""));
    const weekCount = h("span", { class: "faint", style: "white-space:nowrap" });
    const weekBar = h("span", {});
    const body = h("div", { style: "margin-top:12px" });

    function refreshWeek() {
      const d = weekDone();
      weekCount.textContent = `${d}/${week.items.length}`;
      weekBar.style.width = `${(d / week.items.length) * 100}%`;
      weekNum.classList.toggle("done", d === week.items.length);
    }
    weekRefreshers.push(refreshWeek);

    if (week.resources && week.resources.length) {
      body.append(
        h("div", { class: "chip-row", style: "margin-bottom:10px" },
          week.resources.map((r) =>
            h("a", {
              class: "chip",
              href: r.href,
              target: /^https?:/.test(r.href) ? "_blank" : null,
              rel: /^https?:/.test(r.href) ? "noopener" : null,
            }, /^https?:/.test(r.href) ? `${r.label} ↗` : r.label)))
      );
    }

    const details = h("details", { class: "card week-card" },
      h("summary", { class: "week-head", style: "list-style:none" },
        weekNum,
        h("div", { class: "grow", style: "min-width:0" },
          h("div", { class: "lab-title" }, `${week.week} — ${week.title}`),
          h("div", { class: "muted small", html: inlineMd(week.goal ?? "") }),
          h("div", { class: "progress", style: "margin-top:7px;height:5px;max-width:220px" }, weekBar)),
        weekCount),
      body
    );

    for (const item of week.items) {
      body.append(buildLessonItem(item, details, week));
    }

    if (week.practice) {
      body.append(
        h("div", { class: "explain-box", style: "margin-top:10px" },
          h("span", { html: "<strong>Thực hành cuối tuần:</strong> " + inlineMd(week.practice) }))
      );
    }
    if (week.doneWhen) {
      body.append(
        h("div", { class: "explain-box", style: "margin-top:10px" },
          h("span", { html: "<strong>Hoàn thành khi:</strong> " + inlineMd(week.doneWhen) }))
      );
    }

    if (week.id === firstOpen) details.setAttribute("open", "");
    refreshWeek();
    page.append(details);
  }

  function buildLessonItem(item, weekDetails, week) {
    const cb = h("input", { type: "checkbox", title: "Đánh dấu đã nắm vững", "aria-label": `Đã nắm vững: ${stripMd(item.text)}` });
    cb.checked = !!checked[item.id];

    const chev = icon("chevron-right", "chev");
    const titleBtn = h("button", { class: "lesson-toggle", type: "button", "aria-expanded": "false" },
      h("span", { class: "check-text", html: inlineMd(item.text) }),
      chev);

    const lessonBody = h("div", { class: "lesson-body prose", hidden: true });
    let rendered = false;

    const wrap = h("div", { class: `lesson-item${cb.checked ? " done" : ""}` },
      h("div", { class: "lesson-row" }, cb, titleBtn),
      lessonBody);

    function setChecked(on) {
      if (on) { checked[item.id] = true; recordActivity(); }
      else delete checked[item.id];
      store.set("roadmap.checked", checked);
      cb.checked = on;
      wrap.classList.toggle("done", on);
      weekRefreshers.forEach((f) => f());
      refreshProgress();
    }

    function toggleLesson(forceOpen) {
      const open = forceOpen === true ? true : lessonBody.hidden;
      if (open) {
        pushRecent({ type: "lesson", icon: track.icon, title: stripMd(item.text), sub: `${track.label} · ${week.week}`,
          field: track.field ?? "kubernetes", href: `#/roadmap/${track.id}/${item.id}` });
      }
      if (open && !rendered) {
        rendered = true;
        if (item.lesson) {
          mdInto(lessonBody, item.lesson);
          const answer = lessonAnswer(item.id);
          if (answer) lessonBody.append(answerDetails(answer, "Đáp án mẫu cho câu tự kiểm tra"));
          lessonBody.append(
            h("div", { style: "margin:14px 0 4px" },
              h("button", {
                class: "btn btn-sm",
                onclick: (e) => {
                  setChecked(true);
                  e.target.textContent = "Đã đánh dấu hoàn thành";
                  e.target.disabled = true;
                },
              }, "Đánh dấu đã học xong"))
          );
        } else {
          lessonBody.append(h("p", { class: "muted small" }, "Chưa có nội dung bài học cho mục này."));
        }
      }
      lessonBody.hidden = !open;
      chev.classList.toggle("open", open);
      titleBtn.setAttribute("aria-expanded", String(open));
    }

    cb.addEventListener("change", () => setChecked(cb.checked));
    titleBtn.addEventListener("click", () => toggleLesson());

    lessonOpeners.set(item.id, () => {
      weekDetails.setAttribute("open", "");
      toggleLesson(true);
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    return wrap;
  }

  refreshProgress();
  root.append(page);

  // Deep-link từ nơi khác (vd YAML mẫu → bài học): #/roadmap/<track>/<itemId>
  if (focusItemId && lessonOpeners.has(focusItemId)) {
    setTimeout(() => lessonOpeners.get(focusItemId)(), 60);
  }
}
