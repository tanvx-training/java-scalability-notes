// Tách markdown của một bài học thành các mục có nhãn. Thuần, không import gì,
// để lib/guides.js (hướng dẫn đọc) và lib/review.js (hàng đợi ôn) dùng chung.

const SECTION_RE = /\*\*(Mục tiêu|Đọc|Bẫy|Tự kiểm tra|Việc cần làm|Nguồn)\.\*\*\s*/g;

// { "Mục tiêu": "...", "Bẫy": "...", … } — lấy tới hết đoạn (dòng trống kế tiếp)
// hoặc tới nhãn kế tiếp.
export function lessonSections(lesson) {
  const out = {};
  if (!lesson) return out;
  const text = String(lesson);
  const marks = [...text.matchAll(SECTION_RE)];
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    const start = m.index + m[0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    let body = text.slice(start, end).trim();
    const para = body.indexOf("\n\n");
    if (para > 0) body = body.slice(0, para).trim();
    if (body && !out[m[1]]) out[m[1]] = body;
  }
  return out;
}

// Id các tài liệu mà bài học link tới (#/docs/<id>), theo thứ tự xuất hiện, không lặp.
export function lessonDocIds(lesson) {
  return [...new Set([...String(lesson ?? "").matchAll(/#\/docs\/([A-Za-z0-9_-]+)/g)].map((m) => m[1]))];
}
