// Thư viện tài liệu đa lĩnh vực: gom theo sách rồi theo Phần, nhãn chương thống
// nhất (labels.js), mục lục nổi (desktop) / gọn (mobile), thanh tiến độ đọc, thời
// gian đọc ước tính, đánh dấu đã đọc, chỉnh cỡ chữ, khối "Hướng dẫn đọc" suy từ lộ
// trình, khối "Đọc liền mạch trên con đường" (related.js), highlight code, copy
// nhanh, ảnh (resolve theo file markdown), link .md tương đối → tài liệu trong
// app, mermaid (nạp lười từ CDN).

import { h, pageHead, mdInto, toast, readingMinutes, inlineMd, emptyState } from "../lib/ui.js";
import { icon } from "../lib/icons.js";
import { docs } from "../data/docs-index.js";
import { normalize } from "../lib/search.js";
import { FIELDS } from "../data/fields.js";
import { getDocs, fieldOfRecord } from "../data/index.js";
import { docLabel, docBook, chapterLabel, relatedOf } from "../data/labels.js";
import { currentField } from "../lib/field.js";
import { renderMermaidBlocks } from "../lib/mermaid.js";
import { docsRead, pushRecent, recentItems } from "../lib/activity.js";
import { docGuide } from "../lib/guides.js";
import { recallItems } from "../lib/review-app.js";
import { openRecall } from "./review.js";
import { currentFontScale, setFontScale } from "./settings.js";

let observer = null;
let scrollHandler = null;

export function cleanup() {
  if (observer) { observer.disconnect(); observer = null; }
  if (scrollHandler) { window.removeEventListener("scroll", scrollHandler); scrollHandler = null; }
  const bar = document.getElementById("read-progress");
  if (bar) bar.hidden = true;
}

export function render(root, params) {
  const id = params[0];
  if (!id) return renderIndex(root);
  const doc = docs.find((d) => d.id === id);
  if (!doc) return renderIndex(root);
  renderDoc(root, doc);
}

// ---------------- Trang danh mục ----------------

function renderIndex(root) {
  const fieldKey = currentField();
  const field = FIELDS[fieldKey];
  const list = getDocs(fieldKey);
  const readMap = docsRead.all();
  const readCount = list.filter((d) => readMap[d.id]).length;

  const page = h("div", { class: "page" });
  page.append(pageHead("Tài liệu", `${field.label}: ${list.length} tài liệu, đã đọc ${readCount}.`));

  // Gom theo `group` (sách), giữ thứ tự xuất hiện đầu tiên trong mảng docs — thứ tự
  // mảng đang là thứ tự đọc có chủ ý, không được sắp xếp lại. Tài liệu không
  // khai `group` rơi vào nhóm không tiêu đề đứng trước.
  const groups = new Map();
  for (const d of list) {
    const key = d.group ?? "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }

  // Nhiều sách thì chỉ mở một cuốn: cuốn vừa đọc, không có thì cuốn đầu còn dở.
  const lastHref = recentItems(fieldKey).find((r) => r.type === "doc")?.href;
  const lastDoc = list.find((d) => `#/docs/${d.id}` === lastHref);
  const startGroup = lastDoc ? (lastDoc.group ?? "")
    : [...groups].find(([, items]) => items.some((d) => !readMap[d.id]))?.[0] ?? [...groups.keys()][0];

  const books = [...groups].map(([label, items]) => bookBlock(label, items, readMap, groups.size === 1 || label === startGroup, groups.size === 1));

  const input = h("input", { class: "input", type: "search", placeholder: "Lọc theo tên chương, chủ đề…", "aria-label": "Lọc tài liệu", autocomplete: "off" });
  const unreadBtn = h("button", { class: "chip", type: "button", "aria-pressed": "false" }, "Chỉ chưa đọc");
  const none = h("p", { class: "empty", hidden: true }, "Không có tài liệu nào khớp. Thử bớt từ khoá hoặc bỏ “Chỉ chưa đọc”.");
  let onlyUnread = false;
  let filtering = false;
  const apply = () => {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    const now = terms.length > 0 || onlyUnread;
    let shown = 0;
    for (const b of books) {
      if (now && !filtering) b.wasOpen = b.el.open;
      const n = b.filter(terms, onlyUnread);
      shown += n;
      b.el.hidden = n === 0;
      if (now) b.el.open = true;
      else if (filtering) b.el.open = b.wasOpen;
    }
    filtering = now;
    none.hidden = shown > 0;
  };
  input.addEventListener("input", apply);
  unreadBtn.addEventListener("click", () => {
    onlyUnread = !onlyUnread;
    unreadBtn.classList.toggle("on", onlyUnread);
    unreadBtn.setAttribute("aria-pressed", String(onlyUnread));
    apply();
  });

  page.append(h("div", { class: "filter-bar" }, input, unreadBtn), ...books.map((b) => b.el), none);
  root.append(page);
}

// Một cuốn sách: tiêu đề kèm tiến độ, bên trong là các Phần và dòng tài liệu.
// Sách không chia Phần (part null cho mọi tài liệu) là một danh sách phẳng.
function bookBlock(label, items, readMap, open, single) {
  const done = items.filter((d) => readMap[d.id]).length;
  const parts = new Map();
  for (const d of items) {
    const key = d.part ?? "";
    if (!parts.has(key)) parts.set(key, []);
    parts.get(key).push(d);
  }
  const rows = [];
  const sections = [...parts].map(([part, docsInPart]) => {
    const lis = docsInPart.map((d) => {
      const li = docRow(d, !!readMap[d.id]);
      rows.push({ li, read: !!readMap[d.id], hay: normalize([docLabel(d), d.desc, d.tags.join(" "), d.part ?? ""].join(" ")) });
      return li;
    });
    return { lis, el: h("div", { class: "doc-part" }, part ? h("h3", {}, part) : null, h("ul", { class: "row-list" }, lis)) };
  });
  const el = h("details", { class: "book", open },
    h("summary", {},
      icon("chevron-right", "chev"),
      h("h2", {}, label || (single ? "Tất cả chương" : "Khác")),
      h("span", { class: "faint" }, `đã đọc ${done}/${items.length}`)),
    sections.map((x) => x.el));
  return {
    el,
    wasOpen: open,
    filter(terms, onlyUnread) {
      let n = 0;
      for (const row of rows) {
        const ok = (!onlyUnread || !row.read) && terms.every((t) => row.hay.includes(t));
        row.li.hidden = !ok;
        if (ok) n++;
      }
      for (const x of sections) x.el.hidden = x.lis.every((li) => li.hidden);
      return n;
    },
  };
}

function docRow(d, read) {
  const chap = chapterLabel(d);
  return h("li", {}, h("a", { class: `row-link doc-row${read ? " is-read" : ""}`, href: `#/docs/${d.id}` },
    chap ? h("span", { class: "row-lead" }, chap) : null,
    h("span", { class: "row-text" }, h("strong", {}, d.title), h("small", {}, d.desc)),
    read ? h("span", { class: "row-figure read-mark" }, icon("check"), "Đã đọc") : null));
}

// ---------------- Trang đọc tài liệu ----------------

async function renderDoc(root, doc) {
  const field = FIELDS[doc.field];
  const book = docBook(doc);
  // Cùng sách = cùng lĩnh vực và cùng nhóm (kubernetes có 4 nhóm; lĩnh vực khác một sách).
  const sameBook = getDocs(fieldOfRecord(doc)).filter((d) => (d.group ?? null) === (doc.group ?? null));
  const chapters = sameBook.filter((d) => typeof d.chapter === "number");
  const chapPos = typeof doc.chapter === "number" ? `${chapterLabel(doc)}/${chapters.length}` : chapterLabel(doc);

  const prose = h("article", { class: "prose" },
    h("div", { class: "skeleton", style: "width:60%;height:22px" }),
    h("div", { class: "skeleton" }), h("div", { class: "skeleton", style: "width:90%" }), h("div", { class: "skeleton", style: "width:75%" }));
  const tocBox = h("nav", { class: "doc-toc", "aria-label": "Mục lục" });
  const tocMobile = h("details", { class: "card doc-toc-mobile", hidden: true },
    h("summary", {}, "Mục lục"), h("div", { class: "doc-toc-list" }));
  const meta = h("div", { class: "doc-meta" });
  const actions = h("div", { class: "doc-actions" });
  const guideBox = h("div", {});
  const bottom = h("div", { class: "doc-actions mt-5" });

  // Trang đọc giữ bề rộng `page` chuẩn: cột prose đã bị chặn ở 76ch nên nới rộng
  // thêm chỉ tạo khoảng trống giữa bài đọc và mục lục.
  const page = h("div", { class: "page" },
    h("nav", { class: "breadcrumb", "aria-label": "Vị trí" },
      h("a", { href: "#/docs" }, "Tài liệu"),
      [field?.label, doc.group].filter(Boolean).map((x) => [" / ", h("span", {}, x)])),
    h("div", { class: "doc-layout" },
      h("div", {}, h("div", { class: "doc-bar" }, meta, actions), guideBox, tocMobile, prose, bottom, relatedBlock(doc), navRow(doc, sameBook)),
      tocBox)
  );
  root.append(page);

  pushRecent({ type: "doc", icon: doc.icon, title: docLabel(doc), sub: book.label, field: doc.field, href: `#/docs/${doc.id}` });

  // ---- Nút đánh dấu đã đọc (xuất hiện hai lần: đầu và cuối bài) ----
  const readBtns = [];
  function syncRead() {
    const on = docsRead.is(doc.id);
    for (const b of readBtns) {
      b.classList.toggle("on", on);
      b.replaceChildren(...(on ? [icon("check"), "Đã đọc"] : ["Đánh dấu đã đọc"]));
      b.setAttribute("aria-pressed", String(on));
      b.title = on ? "Bấm để bỏ đánh dấu" : "Đánh dấu tài liệu này là đã đọc xong";
    }
  }
  function makeReadBtn() {
    const b = h("button", { class: "btn btn-sm btn-success", type: "button" });
    b.addEventListener("click", () => {
      const on = docsRead.toggle(doc.id);
      syncRead();
      // Đọc xong thì gợi nhớ ngay: tối đa ba câu tự kiểm của chương, kết quả quyết định lịch ôn.
      const recall = on ? recallItems(doc.id) : [];
      if (recall.length) openRecall(recall, { title: "Đã đọc xong. Thử gợi nhớ" });
      else toast(on ? "Đã đánh dấu đọc xong " : "Đã bỏ đánh dấu", on ? "success" : "info");
    });
    readBtns.push(b);
    return b;
  }

  // ---- Cỡ chữ ----
  const fontCtl = h("div", { class: "reader-controls", role: "group", "aria-label": "Cỡ chữ" },
    h("button", { type: "button", title: "Chữ nhỏ hơn", onclick: () => setFontScale(currentFontScale() - 0.1) }, "A−"),
    h("button", { type: "button", title: "Chữ lớn hơn", onclick: () => setFontScale(currentFontScale() + 0.1) }, "A+"));

  const timeEl = h("span", {}, "…");
  // DOM append() không làm phẳng mảng như h() — gom rồi spread.
  meta.append(...[
    doc.part ? h("span", {}, doc.part) : null,
    chapPos ? h("span", { class: "bold" }, chapPos) : null,
    timeEl,
  ].flat(Infinity).filter(Boolean));
  actions.append(makeReadBtn(), fontCtl);
  bottom.append(
    h("span", { class: "muted small grow" }, "Đọc xong thì đánh dấu để tiến độ và hướng dẫn học ghi nhận."),
    makeReadBtn());
  syncRead();

  // ---- Khối hướng dẫn đọc (suy từ lộ trình) ----
  const g = docGuide(doc.id);
  if (g.hasAny || g.group) guideBox.append(readingGuide(g));

  // ---- Tải markdown ----
  let text;
  try {
    const res = await fetch(doc.file);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    text = await res.text();
  } catch {
    prose.innerHTML = "";
    prose.append(emptyState("Chưa tải được nội dung tài liệu.",
      null,
      h("p", { class: "small" },
        "Khi chạy local, hãy khởi động bằng script ",
        h("code", {}, "webapp/scripts/dev.sh"),
        " (script sao chép sources/ vào webapp/content/ rồi mở server).")));
    timeEl.textContent = "—";
    return;
  }
  if (!prose.isConnected) return; // đã điều hướng đi

  timeEl.textContent = `khoảng ${readingMinutes(text)} phút đọc`;
  const headings = mdInto(prose, text);
  fixRelativePaths(prose, doc.file);
  rewriteMarkdownLinks(prose, doc.file);
  renderMermaidBlocks(prose);

  // Link neo nội bộ trong tài liệu (#muc-luc…) không được đụng vào hash router:
  // chặn click và cuộn tới heading tương ứng (chấp nhận slug kiểu GitHub "--").
  prose.addEventListener("click", (e) => {
    const a = e.target.closest("a[href^='#']");
    if (!a) return;
    const href = a.getAttribute("href");
    if (href.startsWith("#/")) return; // link của app
    e.preventDefault();
    const raw = decodeURIComponent(href.slice(1)).toLowerCase();
    const target =
      document.getElementById(raw) ||
      document.getElementById(raw.replace(/-+/g, "-").replace(/^-|-$/g, ""));
    target?.scrollIntoView({ behavior: "smooth" });
  });

  // ---- Mục lục + scroll spy ----
  if (headings.length) {
    tocBox.append(h("div", { class: "doc-toc-title" }, "Mục lục"));
    const links = new Map();
    const mobileList = tocMobile.querySelector(".doc-toc-list");
    for (const hd of headings) {
      const go = (e) => { e.preventDefault(); document.getElementById(hd.id)?.scrollIntoView({ behavior: "smooth" }); tocMobile.removeAttribute("open"); };
      const a = h("a", { href: `#/docs/${doc.id}`, class: hd.level === 3 ? "lvl-3" : "", onclick: go }, hd.text);
      links.set(hd.id, a);
      tocBox.append(a);
      mobileList.append(h("a", { href: `#/docs/${doc.id}`, class: hd.level === 3 ? "lvl-3" : "", onclick: go }, hd.text));
    }
    tocMobile.hidden = false;
    cleanup();
    observer = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) {
          links.forEach((a) => a.classList.remove("active"));
          const a = links.get(en.target.id);
          a?.classList.add("active");
          // Mục lục dài hơn màn hình: kéo mục đang đọc vào tầm nhìn (chỉ cuộn chính mục lục).
          if (a && (a.offsetTop < tocBox.scrollTop || a.offsetTop + a.offsetHeight > tocBox.scrollTop + tocBox.clientHeight)) {
            tocBox.scrollTop = a.offsetTop - tocBox.clientHeight / 3;
          }
        }
      }
    }, { rootMargin: "0px 0px -75% 0px" });
    for (const hd of headings) {
      const el = document.getElementById(hd.id);
      if (el) observer.observe(el);
    }
  }

  // ---- Thanh tiến độ đọc ----
  const bar = document.getElementById("read-progress");
  if (bar) {
    bar.hidden = false;
    const fill = bar.firstElementChild;
    scrollHandler = () => {
      const rect = prose.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const seen = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      fill.style.width = `${total > 0 ? Math.round((seen / total) * 100) : 100}%`;
    };
    window.addEventListener("scroll", scrollHandler, { passive: true });
    scrollHandler();
  }
}

// Khối "📖 Hướng dẫn đọc": cách đọc nhóm sách, mục tiêu, bài học liên quan, bẫy,
// câu tự kiểm tra. Mặc định đóng để bài đọc bắt đầu ngay màn hình đầu — tất cả suy từ các mục lộ trình trỏ tới tài liệu này.
function readingGuide(g) {
  const body = h("div", { class: "rg-body" });
  if (g.group) {
    body.append(h("div", {},
      h("h4", {}, "Cách đọc cuốn này"),
      h("p", { class: "mt0 mb0 small", html: inlineMd(g.group.howToRead) }),
      g.group.pace ? h("p", { class: "faint mt-1 mb0" }, `Nhịp: ${g.group.pace}`) : null));
  }
  if (g.goals.length) {
    body.append(h("div", {},
      h("h4", {}, `Mục tiêu đọc (${g.goals.length})`),
      h("ul", {}, g.goals.slice(0, 4).map((x) => h("li", { html: inlineMd(x) })))));
  }
  if (g.lessons.length) {
    const shown = g.lessons.slice(0, 8);
    body.append(h("div", { class: "rg-lessons" },
      h("h4", {}, `Bài học trỏ tới tài liệu này (${g.lessons.length})`),
      shown.map((l) => h("a", { href: l.href, class: l.checked ? "done" : "" },
        l.checked ? icon("check") : null,
        h("span", { class: "grow", html: inlineMd(l.text) }),
        h("span", { class: "faint" }, `${l.trackLabel} · ${l.weekLabel}`))),
      g.lessons.length > shown.length ? h("p", { class: "faint mb0" }, `… và ${g.lessons.length - shown.length} bài khác`) : null));
  } else if (g.weeks.length) {
    body.append(h("div", {},
      h("h4", {}, "Tài nguyên của tuần"),
      h("ul", {}, g.weeks.slice(0, 6).map((w) => h("li", {}, h("a", { href: `#/roadmap/${w.trackId}` }, `${w.trackLabel} · ${w.weekLabel} — ${w.weekTitle}`))))));
  }
  if (g.pitfalls.length) {
    body.append(h("details", {},
      h("summary", { class: "small bold", style: "cursor:pointer" }, `Bẫy thường gặp (${g.pitfalls.length})`),
      h("ul", { class: "mt-2" }, g.pitfalls.slice(0, 5).map((x) => h("li", { html: inlineMd(x) })))));
  }
  if (g.selfChecks.length) {
    body.append(h("details", {},
      h("summary", { class: "small bold", style: "cursor:pointer" }, `Câu tự kiểm tra sau khi đọc (${g.selfChecks.length})`),
      h("ol", { class: "mt-2" }, g.selfChecks.map((x) => h("li", { html: inlineMd(x) })))));
  }
  const details = h("details", { class: "card reading-guide" },
    h("summary", {},
      h("span", { class: "grow" }, "Hướng dẫn đọc"),
      h("span", { class: "faint" }, g.lessons.length ? `${g.lessons.length} bài học liên quan` : "theo lộ trình"),
      icon("chevron-right", "chev")),
    body);
  return details;
}

// "Đọc liền mạch trên con đường": tài liệu KHÁC lĩnh vực nối qua related.js —
// bấm vào là app tự chuyển lĩnh vực (deep-link #/docs/<id>).
function relatedBlock(doc) {
  const ids = relatedOf(doc.id);
  if (!ids.length) return null;
  const list = ids.map((id) => docs.find((d) => d.id === id)).filter(Boolean);
  return h("div", { class: "card card-soft mt-5 related-block" },
    h("div", { class: "card-head" },
      h("strong", {}, "Đọc liền mạch trên con đường"),
      h("span", { class: "faint" }, "cùng cơ chế, nhìn từ lĩnh vực khác")),
    h("div", { class: "stack gap-1" },
      list.map((d) => {
        const f = FIELDS[d.field];
        return h("a", { class: "related-item", href: `#/docs/${d.id}` },
          h("span", { class: "txt" },
            h("strong", {}, docLabel(d)),
            h("small", {}, `${docBook(d).label}`)),
          icon("chevron-right", "chev"));
      })));
}

// Ảnh trong markdown dùng đường dẫn tương đối so với FILE (vd images/x.jpg);
// trình duyệt lại resolve theo URL trang, nên phải sửa lại theo thư mục chứa file.
function fixRelativePaths(prose, docFile) {
  const dir = docFile.slice(0, docFile.lastIndexOf("/") + 1);
  const base = new URL(dir, document.baseURI);
  prose.querySelectorAll("img").forEach((img) => {
    img.loading = "lazy";
    const src = img.getAttribute("src") || "";
    if (/^(https?:|data:|\/)/i.test(src)) return;
    img.src = new URL(src, base).href;
  });
}

// Link `.md` tương đối (vd 07-threadpool-sizing.md, ../README.md) → #/docs/<id>
// khi tìm được tài liệu có `file` tương ứng; không tìm được thì để nguyên.
const fileToId = new Map(docs.map((d) => [new URL(d.file, document.baseURI).pathname, d.id]));
function rewriteMarkdownLinks(prose, docFile) {
  const dir = docFile.slice(0, docFile.lastIndexOf("/") + 1);
  const base = new URL(dir, document.baseURI);
  prose.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href") || "";
    if (/^(https?:|mailto:|#|\/)/i.test(href) || !/\.md(#|$)/i.test(href)) return;
    let path;
    try { path = new URL(href.split("#")[0], base).pathname; } catch { return; }
    const id = fileToId.get(path);
    if (id) {
      a.setAttribute("href", `#/docs/${id}`);
      a.removeAttribute("target");
    }
  });
}

// Trước / sau trong CÙNG SÁCH (không nhảy sang sách khác của lĩnh vực Kubernetes).
function navRow(doc, sameBook) {
  const idx = sameBook.indexOf(doc);
  const prev = sameBook[idx - 1];
  const next = sameBook[idx + 1];
  const short = (t) => (t.length > 34 ? t.slice(0, 32) + "…" : t);
  return h("div", { class: "flex spread flex-wrap mt-4" },
    prev
      ? h("a", { class: "btn", href: `#/docs/${prev.id}`, title: docLabel(prev) }, `← ${short(docLabel(prev))}`)
      : h("span", {}),
    next
      ? h("a", { class: "btn", href: `#/docs/${next.id}`, title: docLabel(next) }, `${short(docLabel(next))} →`)
      : h("a", { class: "btn", href: "#/docs" }, "Về thư viện")
  );
}
