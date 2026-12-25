// Roadmap theo mục tiêu (`#/goals`) — bản đồ kiểu roadmap.sh cho một đích.
//
// Khác "Lộ trình học" (giáo trình theo tuần của MỘT nguồn): roadmap mục tiêu đi theo
// NĂNG LỰC cần có để tới đích, và mỗi chủ đề gom tài liệu từ nhiều nguồn.
//
// Hình dạng:
//   goal    { id, title, kind, tone, desc, outcome, sides?, sections[], finish[] }
//     sides    "split" = chủ đề bắt buộc bên trái, tuỳ chọn bên phải (roadmap dự án)
//   section { id, title, note?, goal?, nodes[] }   — một chặng trên trục chính;
//                                                    `goal` = id roadmap chuyên đề đào sâu chặng này
//   node    { id, t, q, docs[], more[], weeks[], sessions[], goals[], opt?, as? }
//     t        tên chủ đề
//     q        câu hỏi tự kiểm: trả lời được thành lời mới nên đánh dấu "Đã nắm"
//     docs     id tài liệu ĐỌC CHÍNH (thứ tự là thứ tự đọc)
//     more     id tài liệu đọc sâu
//     weeks    "<track>:<id tuần>" trong Lộ trình học
//     sessions "<chương trình>:<id buổi>" trong Thực hành
//     goals    id roadmap con: chủ đề này xong khi roadmap con về đích
//     opt      true = nhánh tuỳ chọn, không tính vào tiến độ
//     as       "<goal>/<node>": dùng chung trạng thái với chủ đề gốc (do from() đặt)
//   finish  [{ label, href, field }] — bài kiểm tra cuối
//
// check-data G1–G3 canh: id không trùng, mọi tham chiếu tồn tại, chủ đề nào cũng có `q`
// và ít nhất một việc để làm.

import { ckad, cka, cks, java, spring, data } from "./goals/core.js";
import { concurrency, jvm, sysprog, postgres, kafka, springsec, jpa } from "./goals/focus.js";
import { flashsale, senior } from "./goals/paths.js";
import { devops } from "./goals/devops.js";
import { architecture } from "./goals/architecture.js";
import { ai } from "./goals/ai.js";
import { cloudspring } from "./goals/cloudspring.js";

// Thứ tự nhóm trên trang danh sách.
export const GOAL_KINDS = [
  { id: "Chứng chỉ", note: "Có ngày thi và có đề mock để biết mình đã sẵn sàng chưa." },
  { id: "Làm chủ", note: "Một mảng rộng, đi từ nền tới chỗ áp dụng." },
  { id: "Chuyên đề", note: "Đào sâu một phần của roadmap Làm chủ. Chủ đề trùng nhau dùng chung trạng thái." },
  { id: "Dự án", note: "Học bằng cách dựng một hệ thống thật, từng giai đoạn có tag." },
  { id: "Dài hạn", note: "Kế hoạch nhiều tháng gom các roadmap ngắn hơn." },
];

export const GOALS = [ckad, cka, cks, java, spring, data, devops, architecture, ai, concurrency, jvm, jpa, springsec, cloudspring, postgres, kafka, sysprog, flashsale, senior];

export const getGoal = (id) => GOALS.find((g) => g.id === id) ?? null;
