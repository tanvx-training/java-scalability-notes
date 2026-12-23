// Hàng đợi ôn gắn với dữ liệu thật của app: dựng danh mục một lần, rồi cho view các hàm đã buộc sẵn.
// Logic nằm ở lib/review.js (thuần, có test); tệp này chỉ nối dữ liệu.

import { allDocs, allTracks, allInterviews, allFlashcards } from "../data/index.js";
import { GOALS } from "../data/goals.js";
import { LESSON_ANSWERS, GOAL_ANSWERS } from "../data/answers/index.js";
import { buildItems, syncReview, dueList, interleave, summarize, recallFor, entryOf, retention, loadState } from "./review.js";

let cache = null;
export function reviewItems() {
  cache ??= buildItems({ goals: GOALS, tracks: allTracks, interviews: allInterviews, flashcards: allFlashcards, docs: allDocs,
    answers: { lesson: LESSON_ANSWERS, goal: GOAL_ANSWERS } });
  return cache;
}

export const getItem = (id) => reviewItems().get(id) ?? null;

// Đáp án mẫu ({ model, mustCover }) của câu tự kiểm một bài học / một nút roadmap; null nếu chưa có.
export const lessonAnswer = (itemId) => getItem(`l:${itemId}`)?.answer ?? null;
export const goalAnswer = (key) => getItem(`g:${key}`)?.answer ?? null;

// Ghi danh câu mới đủ điều kiện rồi trả về trạng thái hiện tại.
export const sync = (now = Date.now()) => syncReview(reviewItems(), now);

export function reviewSummary(now = Date.now()) {
  return summarize(reviewItems(), sync(now), now);
}

// Hàng đợi hôm nay: câu gấp nhất trước, tối đa `limit`, rồi xen kẽ lĩnh vực.
export function todayQueue({ kinds = null, limit = Infinity, now = Date.now() } = {}) {
  const all = dueList(reviewItems(), sync(now), now).filter((x) => !kinds || kinds.has(x.item.kind));
  return { total: all.length, queue: interleave(all.slice(0, limit)) };
}

export const recallItems = (docId, max = 3) => recallFor(reviewItems(), docId, sync(), max);

// Mức độ nhớ của một nút roadmap (theo khoá trạng thái) — null nếu nút không có trong hàng ôn.
export function goalNodeMemory(key, state = loadState(), now = Date.now()) {
  const item = getItem(`g:${key}`);
  const entry = item ? entryOf(state, item) : null;
  return entry ? { item, entry, level: retention(entry, now) } : null;
}
