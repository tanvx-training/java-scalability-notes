// Ngân hàng đề — đọc và kiểm tệp nguồn (scripts/bank/<cert>/<năng lực>.md).
//
// Mỗi tệp nguồn chứa các câu của MỘT năng lực. Định dạng (dòng điều khiển bắt đầu bằng "@@"):
//
//   @@@ cka-ar-rbac-01
//   comp: ar-rbac
//   level: 2                      1 dễ · 2 vừa · 3 khó
//   minutes: 6                    thời gian mục tiêu
//   title: …
//   context: …                    "Làm việc trên": node, namespace
//   docs: <nhãn> | <https://…>    lặp lại được, 1–3 dòng
//   refs: ckabook-06, kuar-14     id tài liệu trong app, tuỳ chọn
//   @@task       đề bài (markdown)
//   @@setup      dựng tình huống trên cluster tự có (markdown, có thể bỏ trống)
//   @@hints      danh sách "- …": gợi ý mở được trước khi xem lời giải (tuỳ chọn, tối đa 4 dòng)
//   @@solution   lời giải
//   @@check      cách kiểm
//   @@traps      danh sách "- …": bẫy hay gặp
//
// Dùng chung cho build-bank.mjs (sinh js/data/bank/*.js) và check-data.mjs (bất biến B1–B3).

export const SECTIONS = ["task", "setup", "hints", "solution", "check", "traps"];
const HEAD_KEYS = ["comp", "level", "minutes", "title", "context", "docs", "refs"];

// Trang được mở trong phòng thi (kubernetes.io, helm.sh) và tài liệu của công cụ CKS.
export const DOC_HOSTS = [
  "kubernetes.io", "helm.sh", "kubectl.docs.kubernetes.io", "gateway-api.sigs.k8s.io", "etcd.io",
  "falco.org", "trivy.dev", "aquasecurity.github.io", "docs.cilium.io", "istio.io", "gvisor.dev",
  "docs.docker.com", "github.com", "kubesec.io", "docs.kubelinter.io", "www.cisecurity.org", "apparmor.net",
  "man7.org", "docs.sigstore.dev", "kyverno.io", "open-policy-agent.github.io", "coredns.io", "kustomize.io",
];

const LIMITS = {
  title: [10, 90], context: [4, 140],
  task: [120, 2000], setup: [0, 2600], solution: [120, 4500], check: [40, 2000], trap: [25, 340], hint: [15, 400],
};

// Emoji và ký hiệu trang trí: quy ước của app là không dùng (xem đầu css/style.css).
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

// parseBank(text) → { tasks, errors }. Không ném lỗi: mọi sai sót về hình dạng nằm trong `errors`.
export function parseBank(text) {
  const tasks = [];
  const errors = [];
  let cur = null, section = null, buf = [];
  const flush = () => {
    if (cur && section) cur[section] = buf.join("\n").trim();
    buf = [];
  };
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  lines.forEach((line, i) => {
    const at = `dòng ${i + 1}`;
    if (line.startsWith("@@@ ")) {
      flush();
      cur = { id: line.slice(4).trim(), docs: [], refs: [] };
      for (const s of SECTIONS) cur[s] = "";
      section = null;
      tasks.push(cur);
      return;
    }
    if (line.startsWith("@@")) {
      const name = line.slice(2).trim();
      if (!cur) { errors.push(`${at}: "${line}" nằm trước câu đầu tiên`); return; }
      if (!SECTIONS.includes(name)) { errors.push(`${at}: không có phần "@@${name}"`); return; }
      flush();
      section = name;
      return;
    }
    if (!cur) {
      if (line.trim()) errors.push(`${at}: có chữ trước dòng "@@@ <id>" đầu tiên`);
      return;
    }
    if (section) { buf.push(line); return; }
    if (!line.trim()) return;
    const m = /^([a-z]+):\s*(.*)$/.exec(line);
    if (!m || !HEAD_KEYS.includes(m[1])) { errors.push(`${at}: dòng đầu câu không hợp lệ: "${line}"`); return; }
    const [, key, raw] = m;
    const value = raw.trim();
    if (key === "docs") {
      const cut = value.lastIndexOf(" | ");
      if (cut < 0) errors.push(`${at}: docs phải có dạng "<nhãn> | <url>"`);
      else cur.docs.push({ label: value.slice(0, cut).trim(), href: value.slice(cut + 3).trim() });
    } else if (key === "refs") {
      cur.refs.push(...value.split(",").map((s) => s.trim()).filter(Boolean));
    } else if (key === "level" || key === "minutes") {
      cur[key] = /^\d+$/.test(value) ? Number(value) : NaN;
    } else {
      cur[key] = value;
    }
  });
  flush();
  // Danh sách "- …"; dòng không mở đầu bằng "- " được đánh dấu "!" để validateTasks báo lỗi.
  const bullets = (text) => String(text || "").split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => (l.startsWith("- ") ? l.slice(2).trim() : `!${l}`));
  for (const t of tasks) {
    t.traps = bullets(t.traps);
    t.hints = bullets(t.hints);
  }
  return { tasks, errors };
}

const fences = (s) => (s.match(/^\s*```/gm) || []).length;
const inRange = (n, [lo, hi]) => n >= lo && n <= hi;

// validateTasks(tasks, { cert, comp, compIds, docIds }) → mảng lỗi (rỗng = đạt).
//   cert, comp : tệp này thuộc kỳ thi / năng lực nào (id câu và trường comp phải khớp)
//   compIds    : Set id năng lực của kỳ thi; docIds: Set id tài liệu trong app (kiểm `refs`)
export function validateTasks(tasks, { cert, comp, compIds, docIds }) {
  const errs = [];
  const seenTitle = new Set();
  tasks.forEach((t, i) => {
    const e = (msg) => errs.push(`${t.id || `câu thứ ${i + 1}`}: ${msg}`);
    const want = `${cert}-${comp}-${String(i + 1).padStart(2, "0")}`;
    if (t.id !== want) e(`id phải là ${want} (đánh số liên tục từ 01)`);
    if (t.comp !== comp) e(`comp phải là ${comp}`);
    if (compIds && !compIds.has(comp)) e(`năng lực ${comp} không có trong curriculum ${cert}`);
    if (![1, 2, 3].includes(t.level)) e("level phải là 1, 2 hoặc 3");
    if (!Number.isInteger(t.minutes) || t.minutes < 3 || t.minutes > 15) e("minutes phải là số nguyên 3–15");
    for (const k of ["title", "context"]) {
      const v = t[k];
      if (typeof v !== "string" || !inRange(v.length, LIMITS[k])) e(`${k} dài ${v ? v.length : 0}, cần ${LIMITS[k].join("–")} ký tự`);
    }
    if (typeof t.title === "string") {
      if (/[.:]$/.test(t.title)) e("title không kết thúc bằng dấu chấm hay hai chấm");
      if (seenTitle.has(t.title)) e("title trùng với câu khác trong tệp");
      seenTitle.add(t.title);
    }
    for (const k of ["task", "setup", "solution", "check"]) {
      const v = t[k] || "";
      if (k === "setup" && !v) continue;
      const lim = k === "setup" ? [30, LIMITS.setup[1]] : LIMITS[k];
      if (!inRange(v.length, lim)) e(`@@${k} dài ${v.length}, cần ${lim.join("–")} ký tự`);
      if (fences(v) % 2) e(`@@${k}: khối \`\`\` chưa đóng`);
      if (/\t/.test(v)) e(`@@${k}: có ký tự tab`);
    }
    if (!/```/.test(t.solution || "")) e("@@solution phải có ít nhất một khối lệnh hoặc YAML");
    if (!/`/.test(t.check || "")) e("@@check phải có lệnh kiểm");
    if (!Array.isArray(t.traps) || t.traps.length < 1 || t.traps.length > 4) e("@@traps cần 1–4 dòng \"- …\"");
    for (const trap of t.traps || []) {
      if (trap.startsWith("!")) e(`@@traps: mỗi dòng phải bắt đầu bằng "- " (${trap.slice(1, 40)}…)`);
      else if (!inRange(trap.length, LIMITS.trap)) e(`@@traps: một dòng dài ${trap.length}, cần ${LIMITS.trap.join("–")} ký tự`);
    }
    if ((t.hints || []).length > 4) e("@@hints tối đa 4 dòng");
    for (const hint of t.hints || []) {
      if (hint.startsWith("!")) e(`@@hints: mỗi dòng phải bắt đầu bằng "- " (${hint.slice(1, 40)}…)`);
      else if (!inRange(hint.length, LIMITS.hint)) e(`@@hints: một dòng dài ${hint.length}, cần ${LIMITS.hint.join("–")} ký tự`);
    }
    if (t.docs.length < 1 || t.docs.length > 3) e("cần 1–3 dòng docs");
    for (const d of t.docs) {
      let host = "";
      try { host = new URL(d.href).host; } catch { /* báo ở dưới */ }
      if (!d.label || !d.href.startsWith("https://") || !DOC_HOSTS.includes(host)) e(`docs không hợp lệ hoặc ngoài danh sách cho phép: ${d.href}`);
    }
    if (t.refs.length > 3) e("refs tối đa 3 tài liệu");
    for (const r of t.refs) if (docIds && !docIds.has(r)) e(`refs: không có tài liệu "${r}"`);
    const all = [t.title, t.context, t.task, t.setup, t.solution, t.check, ...(t.traps || []), ...(t.hints || [])].join("\n");
    if (EMOJI.test(all)) e("có emoji hoặc ký hiệu trang trí");
  });
  return errs;
}

// Một câu ở dạng lưu trong js/data/bank/<cert>.js: thứ tự khoá cố định để tệp sinh ra ổn định.
export function toRecord(t, domain) {
  const rec = {
    id: t.id, comp: t.comp, domain, level: t.level, minutes: t.minutes,
    title: t.title, context: t.context, task: t.task,
  };
  if (t.setup) rec.setup = t.setup;
  if (t.hints?.length) rec.hints = t.hints;
  rec.solution = t.solution;
  rec.check = t.check;
  rec.traps = t.traps;
  rec.docs = t.docs;
  if (t.refs.length) rec.refs = t.refs;
  return rec;
}
