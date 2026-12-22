// Hai cách tạo một chủ đề (node) của roadmap.

// Chủ đề mới.
export const n = (id, t, q, links = {}) => ({ id, t, q, docs: [], more: [], weeks: [], sessions: [], goals: [], ...links });

// Chủ đề lấy lại từ một roadmap khác: cùng tên, cùng câu hỏi, cùng tài liệu, và DÙNG CHUNG
// trạng thái (`as` là khoá trạng thái của bản gốc). Đánh dấu "Đã nắm" ở một nơi là đủ.
// `over` cho phép đổi `opt`, thêm `weeks`… cho hợp với roadmap đang viết.
export const from = (goal, nodeId, over = {}) => {
  const src = goal.sections.flatMap((s) => s.nodes).find((x) => x.id === nodeId);
  if (!src) throw new Error(`from(): roadmap "${goal.id}" không có chủ đề "${nodeId}"`);
  return { ...src, ...over, as: src.as ?? `${goal.id}/${nodeId}` };
};
