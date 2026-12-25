// Cây kiến thức: Con đường › Lĩnh vực › Module — mô hình dùng chung cho thanh bên
// và trang Tổng quan. Không có dữ liệu riêng: mọi nút suy ra từ PATHS / SPINE
// (paths.js), FIELDS / NAV_GROUPS (fields.js) và tiến độ trong localStorage.
// Thêm lĩnh vực, con đường hay module ở hai file đó là cây tự có nút mới.

import { FIELDS, NAV_GROUPS } from "../data/fields.js";
import { PATHS, PATH_ORDER, SPINE, positionOfField } from "../data/paths.js";
import { roadmapStats, docsStats } from "./stats.js";

// Màu nhận diện của từng con đường — tên token trong style.css (--<tone>, --<tone>-soft).
// Con đường mới chưa khai tone thì dùng "accent".
export const PATH_TONE = { kubernetes: "accent", java: "amber", data: "teal", project: "purple", devops: "green", architecture: "slate", ai: "violet" };
export const toneOf = (pathId) => PATH_TONE[pathId] ?? "accent";

// Tiến độ đại diện của một lĩnh vực: lộ trình nếu có, không thì tài liệu đã đọc.
export function fieldPct(id) {
  const rm = roadmapStats(id);
  return rm.total ? rm.pct : docsStats(id).pct;
}

// Trạng thái nút: done (≥100%) · active (đang học) · todo (chưa học).
export const statusOf = (pct) => (pct >= 100 ? "done" : pct > 0 ? "active" : "todo");
export const STATUS_LABEL = { done: "xong", active: "đang học", todo: "", optional: "tuỳ chọn" };

const pad2 = (n) => String(n).padStart(2, "0");

// Một nút lĩnh vực trong cây.
function fieldNode(id, num, optional) {
  const pct = fieldPct(id);
  return { id, label: FIELDS[id].label, num, optional, pct, status: statusOf(pct) };
}

// Toàn bộ cây: mỗi con đường kèm các lĩnh vực theo thứ tự học, nền tuỳ chọn ở cuối.
// pct của con đường là trung bình các chặng chính (không tính nền tuỳ chọn).
export function pathTree() {
  return PATH_ORDER.map((pid) => {
    const p = PATHS[pid];
    const fields = [
      ...p.fields.map((id, i) => fieldNode(id, pad2(i + 1), false)),
      ...p.foundation.map((id) => fieldNode(id, "nền", true)),
    ];
    const main = fields.filter((f) => !f.optional);
    const pct = main.length ? Math.round(main.reduce((a, f) => a + f.pct, 0) / main.length) : 0;
    return { id: pid, label: p.label, desc: p.desc, tone: toneOf(pid), steps: main.length, fields, pct };
  });
}

// Trục xuyên suốt (Senior Java) — một nút riêng cạnh các con đường.
export function spineNode() {
  const pct = fieldPct(SPINE.field);
  return { id: SPINE.field, label: SPINE.label, desc: SPINE.desc, stages: SPINE.stages.length, pct, status: statusOf(pct) };
}

// Đường dẫn ngắn của một lĩnh vực trong cây — cho breadcrumb và nhãn.
// vd { path: "java", pathLabel: "Java Backend", step: "06/11", tone: "amber" }
export function crumbOf(fieldId) {
  if (fieldId === SPINE.field) return { path: null, pathLabel: SPINE.label, step: null, tone: "accent" };
  const pos = positionOfField(fieldId);
  if (!pos) return { path: null, pathLabel: "", step: null, tone: "accent" };
  return {
    path: pos.path,
    pathLabel: PATHS[pos.path].label,
    step: pos.isFoundation ? "nền tuỳ chọn" : `${pad2(pos.index + 1)}/${pad2(pos.total)}`,
    tone: toneOf(pos.path),
  };
}

// Mục "Của tôi" (module toàn cục có trong nav).
export function globalItems() {
  return NAV_GROUPS.flatMap((g) => g.items).filter((i) => i.global);
}

// Module của một lĩnh vực, theo thứ tự và nhóm của NAV_GROUPS.
export function fieldModules(fieldId) {
  const mods = new Set(FIELDS[fieldId]?.modules ?? []);
  return NAV_GROUPS.flatMap((g) => g.items
    .filter((i) => !i.global && mods.has(i.id))
    .map((i) => ({ ...i, group: g.title })));
}
