// Ngân hàng đề (CKA / CKAD / CKS): chọn câu, ra đề, chấm điểm và theo dõi tiến độ.
//
// Mỗi câu là một bài thực hành kiểu đề thi; người học tự làm rồi tự chấm một trong ba mức
// (RESULTS). Kết quả đi vào cùng thuật toán hẹn lịch với trang Ôn hôm nay (lib/review.js):
// câu làm chưa được quay lại sớm, câu đã vững thưa dần.
//
// Nửa đầu tệp là hàm thuần (nhận dữ liệu qua tham số, ngẫu nhiên qua `rand`) để test và
// check-data dùng chung; nửa cuối mới chạm localStorage.

import { store } from "./store.js";
import { dayKey, recordActivity } from "./activity.js";
import { schedule, endOfDay, DAY } from "./review.js";

export const RESULTS = ["fail", "partial", "pass"];
export const RESULT_TEXT = { fail: "Chưa làm được", partial: "Làm được một phần", pass: "Làm đúng trong giờ" };
export const RESULT_HINT = { fail: "phải xem lời giải", partial: "chậm, sai chi tiết hoặc phải tra nhiều", pass: "đủ yêu cầu, kịp thời gian mục tiêu" };
export const RESULT_MARK = { fail: 0, partial: 0.5, pass: 1 };
const RESULT_GRADE = { fail: "again", partial: "hard", pass: "good" };

export const STATUSES = ["new", "weak", "due", "ok"];
export const STATUS_TEXT = { new: "Chưa làm", weak: "Làm chưa được", due: "Đến hạn làm lại", ok: "Đã vững" };
export const LEVEL_TEXT = { 1: "Dễ", 2: "Vừa", 3: "Khó" };

// Cỡ đề thi thử. Đề thật 15–20 câu trong 120 phút; "full" lấy 16 câu.
export const EXAM_SIZES = [
  { id: "full", label: "Đề đầy đủ", n: 16, minutes: 120 },
  { id: "half", label: "Nửa đề", n: 8, minutes: 60 },
  { id: "quick", label: "Đề nhanh", n: 4, minutes: 30 },
];
export const examSize = (id) => EXAM_SIZES.find((s) => s.id === id) ?? EXAM_SIZES[0];

export const DAILY_SIZES = [3, 5, 8];
export const DEFAULTS = { daily: 5 };

// ---------- Ngẫu nhiên có hạt giống ----------
// Bộ đề hằng ngày và đề thi thử phải lặp lại được: cùng hạt giống, cùng ngân hàng thì ra cùng đề.

export function hashSeed(str) {
  let h = 1779033703 ^ String(str).length;
  for (let i = 0; i < String(str).length; i++) {
    h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

export function rng(seed) {
  let a = (typeof seed === "number" ? seed : hashSeed(seed)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mã đề 5 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/I).
const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newSeed(rand = Math.random) {
  let s = "";
  for (let i = 0; i < 5; i++) s += CODE[Math.floor(rand() * CODE.length)];
  return s;
}
export const cleanSeed = (text) => String(text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

// Chia `total` phần nguyên theo tỷ trọng (phương pháp số dư lớn nhất). parts: [{ id, weight, cap? }];
// `cap` là số tối đa phần đó nhận được (thiếu câu thì phần dư chuyển sang nơi khác).
export function allocate(total, parts) {
  const out = Object.fromEntries(parts.map((p) => [p.id, 0]));
  const capOf = (p) => (p.cap == null ? Infinity : p.cap);
  let left = Math.min(total, parts.reduce((a, p) => a + capOf(p), 0));
  let open = parts.filter((p) => p.weight > 0 && capOf(p) > 0);
  while (left > 0 && open.length) {
    const sum = open.reduce((a, p) => a + p.weight, 0);
    const shares = open.map((p) => ({ p, exact: (left * p.weight) / sum }));
    let given = 0;
    for (const s of shares) {
      s.take = Math.min(Math.floor(s.exact), capOf(s.p) - out[s.p.id]);
      out[s.p.id] += s.take;
      given += s.take;
    }
    let rest = left - given;
    const byRemainder = shares.slice().sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)) || b.p.weight - a.p.weight);
    for (const s of byRemainder) {
      if (rest <= 0) break;
      if (out[s.p.id] < capOf(s.p)) { out[s.p.id] += 1; rest -= 1; given += 1; }
    }
    if (!given) break;
    left -= given;
    open = open.filter((p) => out[p.id] < capOf(p));
  }
  return out;
}

// ---------- Trạng thái của một câu ----------
// stat: { n, pass, r, t, best, …trường hẹn lịch của lib/review.js (reps, interval, due, ease, lapses, last, g) }.

export function statusOf(stat, now = Date.now()) {
  if (!stat || !stat.n) return "new";
  if (stat.r === "fail") return "weak";
  if (stat.due != null && stat.due <= endOfDay(now)) return "due";
  return "ok";
}

// Ghi một lần làm: result ∈ RESULTS, secs là thời gian làm (tuỳ chọn).
export function applyResult(stat, result, secs, now = Date.now()) {
  if (!RESULTS.includes(result)) throw new RangeError(`Kết quả lạ: ${result}`);
  const next = schedule(stat ?? {}, RESULT_GRADE[result], now);
  next.n = (stat?.n || 0) + 1;
  next.pass = (stat?.pass || 0) + (result === "pass" ? 1 : 0);
  next.r = result;
  if (Number.isFinite(secs) && secs > 0) {
    next.t = Math.round(secs);
    if (result === "pass") next.best = Math.min(stat?.best ?? Infinity, next.t);
  }
  return next;
}

// ---------- Chọn câu ----------

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const PRIORITY = { weak: 0, due: 1, new: 2, ok: 3 };

// Lấy `n` câu từ `pool` (đã xếp theo thứ tự ưu tiên), tránh lặp năng lực khi còn lựa chọn khác.
function spreadPick(pool, n, used = new Set()) {
  const picked = [];
  const rest = pool.slice();
  while (picked.length < n && rest.length) {
    let i = rest.findIndex((t) => !used.has(t.comp));
    if (i < 0) { used = new Set(); i = 0; }
    const [t] = rest.splice(i, 1);
    picked.push(t);
    used.add(t.comp);
  }
  return picked;
}

// Như spreadPick nhưng theo bậc ưu tiên: lấy hết bậc thấp (tier nhỏ) rồi mới sang bậc sau; việc tránh lặp
// năng lực chỉ áp dụng bên trong một bậc, để câu chưa làm được không bị câu khác chen lên trước.
function tieredPick(pool, n, tier, used = new Set()) {
  const picked = [];
  for (const k of [...new Set(pool.map(tier))].sort((a, b) => a - b)) {
    if (picked.length >= n) break;
    picked.push(...spreadPick(pool.filter((t) => tier(t) === k), n - picked.length, used));
  }
  return picked;
}

// Bộ đề hằng ngày: tối đa 40% là câu đến hạn làm lại (câu làm chưa được và câu đến lịch), còn lại là câu
// mới rút theo tỷ trọng domain của đề thi. Hết câu mới thì lấy câu lâu chưa làm nhất.
export function pickDaily({ tasks, stats, exam, n = DEFAULTS.daily, seed, now = Date.now() }) {
  const rand = rng(seed);
  const st = (t) => statusOf(stats[t.id], now);
  const sorted = tasks.slice().sort(byId);
  const back = sorted.filter((t) => st(t) === "weak" || st(t) === "due")
    .sort((a, b) => PRIORITY[st(a)] - PRIORITY[st(b)] || (stats[a.id].due ?? 0) - (stats[b.id].due ?? 0) || byId(a, b));
  const fresh = sorted.filter((t) => st(t) === "new");
  const maxBack = Math.min(back.length, Math.max(Math.ceil(n * 0.4), n - fresh.length));
  const used = new Set();
  const picked = tieredPick(back, Math.min(n, maxBack), (t) => PRIORITY[st(t)], used);

  const wantNew = n - picked.length;
  if (wantNew > 0 && fresh.length) {
    const counts = allocate(wantNew, exam.domains.map((d) => ({ id: d.id, weight: d.weight, cap: fresh.filter((t) => t.domain === d.id).length })));
    // Phần lẻ của phép chia rơi vào domain nặng nhất; xoay vòng bằng hạt giống để domain nhẹ cũng có lượt.
    const order = shuffled(exam.domains.map((d) => d.id), rand);
    for (const d of order) {
      picked.push(...spreadPick(shuffled(fresh.filter((t) => t.domain === d), rand), counts[d] || 0, used));
    }
  }
  if (picked.length < n) {
    const have = new Set(picked.map((t) => t.id));
    const old = sorted.filter((t) => !have.has(t.id) && st(t) === "ok").sort((a, b) => (stats[a.id].last ?? 0) - (stats[b.id].last ?? 0) || byId(a, b));
    picked.push(...old.slice(0, n - picked.length));
  }
  return shuffled(picked, rand).map((t) => t.id);
}

// Đổi từng câu lấy câu khác cùng domain cho tới khi tổng thời gian mục tiêu của đề nằm trong
// [80%, 100%] thời gian làm bài: đề rút ngẫu nhiên thuần tuý có thể dài tới 140 phút cho 120 phút được phép.
// Câu thay vào không được kém ưu tiên hơn câu bị thay (rank), để "ưu tiên câu chưa làm / câu yếu" vẫn đúng.
function fitTime(picked, pools, limit, rank) {
  const lo = limit * 0.8, hi = limit;
  const out = picked.slice();
  const total = () => out.reduce((a, t) => a + t.minutes, 0);
  for (let guard = 0; guard < 60; guard++) {
    const sum = total();
    if (sum >= lo && sum <= hi) break;
    const over = sum > hi;
    const have = new Set(out.map((t) => t.id));
    // Xét câu dài nhất trước khi đề quá dài, câu ngắn nhất trước khi đề quá ngắn.
    const order = out.map((t, i) => i).sort((a, b) => (over ? out[b].minutes - out[a].minutes : out[a].minutes - out[b].minutes));
    let swapped = false;
    for (const i of order) {
      const cur = out[i];
      const options = (pools.get(cur.domain) ?? []).filter((c) => !have.has(c.id) && rank(c) <= rank(cur) && (over ? c.minutes < cur.minutes : c.minutes > cur.minutes));
      if (!options.length) continue;
      // Chọn câu đưa tổng vào khoảng cho phép mà đổi ít phút nhất; không có thì đổi nhiều phút nhất.
      const lands = options.filter((c) => { const v = sum - cur.minutes + c.minutes; return v >= lo && v <= hi; });
      const byGap = (a, b) => Math.abs(a.minutes - cur.minutes) - Math.abs(b.minutes - cur.minutes);
      out[i] = lands.length ? lands.sort(byGap)[0] : options.sort((a, b) => byGap(b, a))[0];
      swapped = true;
      break;
    }
    if (!swapped) break;
  }
  return out;
}

// Ra một đề thi thử: số câu mỗi domain theo tỷ trọng của curriculum, điểm mỗi câu theo thời gian mục tiêu
// (tổng 100). prefer: "any" (thuần ngẫu nhiên, lặp lại được theo mã đề) | "new" | "weak".
// minutes: thời gian làm bài; có thì đề được chỉnh cho vừa (xem fitTime).
export function composeExam({ tasks, exam, n, seed, stats = {}, prefer = "any", minutes = null, now = Date.now() }) {
  const rand = rng(seed);
  const sorted = tasks.slice().sort(byId);
  const counts = allocate(n, exam.domains.map((d) => ({ id: d.id, weight: d.weight, cap: sorted.filter((t) => t.domain === d.id).length })));
  const rank = (t) => {
    const s = statusOf(stats[t.id], now);
    if (prefer === "weak") return PRIORITY[s];
    if (prefer === "new") return s === "new" ? 0 : 1;
    return 0;
  };
  let picked = [];
  const pools = new Map();
  for (const d of exam.domains) {
    const pool = shuffled(sorted.filter((t) => t.domain === d.id), rand);
    pools.set(d.id, pool);
    picked.push(...tieredPick(pool, counts[d.id] || 0, rank));
  }
  if (minutes) picked = fitTime(picked, pools, minutes, rank);
  const order = shuffled(picked, rand);
  const points = allocate(100, order.map((t) => ({ id: t.id, weight: t.minutes })));
  return { ids: order.map((t) => t.id), weights: points };
}

// Chấm đề: marks = { [id]: "fail" | "partial" | "pass" } (thiếu = fail). Trả tổng điểm (0–100) và điểm theo domain.
export function scoreExam({ tasks, exam, ids, weights, marks }) {
  const map = new Map(tasks.map((t) => [t.id, t]));
  const byDomain = Object.fromEntries(exam.domains.map((d) => [d.id, { got: 0, max: 0 }]));
  for (const id of ids) {
    const t = map.get(id);
    if (!t || !byDomain[t.domain]) continue;
    const w = weights[id] || 0;
    byDomain[t.domain].max += w;
    byDomain[t.domain].got += w * (RESULT_MARK[marks?.[id]] ?? 0);
  }
  const got = Object.values(byDomain).reduce((a, v) => a + v.got, 0);
  const max = Object.values(byDomain).reduce((a, v) => a + v.max, 0);
  const total = max > 0 ? Math.round((got / max) * 100) : 0;
  return { total, pass: total >= exam.passPct, byDomain };
}

// ---------- Tiến độ ----------

// Độ phủ theo domain và năng lực. `solid` = số câu mà lần làm gần nhất đạt "pass".
export function coverage(tasks, stats, exam, now = Date.now()) {
  const blank = () => ({ total: 0, seen: 0, solid: 0, weak: 0, due: 0, score: 0 });
  const domains = Object.fromEntries(exam.domains.map((d) => [d.id, blank()]));
  const comps = Object.fromEntries(exam.competencies.map((c) => [c.id, blank()]));
  const all = blank();
  for (const t of tasks) {
    const s = stats[t.id];
    const status = statusOf(s, now);
    for (const box of [domains[t.domain], comps[t.comp], all]) {
      if (!box) continue;
      box.total += 1;
      if (status === "new") continue;
      box.seen += 1;
      box.score += RESULT_MARK[s.r] ?? 0;
      if (s.r === "pass") box.solid += 1;
      if (status === "weak") box.weak += 1;
      if (status === "due") box.due += 1;
    }
  }
  // Mức sẵn sàng: phần của đề thi (theo tỷ trọng domain) mà bạn đã làm đúng ít nhất một lần gần nhất.
  const ready = Math.round(exam.domains.reduce((a, d) => {
    const box = domains[d.id];
    return a + (box.total ? (d.weight * box.solid) / box.total : 0);
  }, 0));
  return { all, domains, comps, ready };
}

// Năng lực yếu nhất trước: điểm trung bình lần làm gần nhất của các câu đã làm, cần ít nhất `min` câu.
export function weakComps(cov, exam, min = 2) {
  const weightOf = Object.fromEntries(exam.domains.map((d) => [d.id, d.weight]));
  return exam.competencies
    .map((c) => ({ ...c, ...cov.comps[c.id], avg: cov.comps[c.id].seen ? cov.comps[c.id].score / cov.comps[c.id].seen : null }))
    .filter((c) => c.seen >= min && c.avg < 0.8)
    .sort((a, b) => a.avg - b.avg || weightOf[b.domain] - weightOf[a.domain]);
}

// Nhịp làm bài: trung vị của (thời gian làm / thời gian mục tiêu) trên các câu có ghi giờ. null nếu dưới 3 câu.
export function pace(tasks, stats) {
  const ratios = tasks.filter((t) => stats[t.id]?.t).map((t) => stats[t.id].t / (t.minutes * 60)).sort((a, b) => a - b);
  if (ratios.length < 3) return null;
  const mid = Math.floor(ratios.length / 2);
  return ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2;
}

// ---------- Thử thách ----------
// Một thử thách = một tập câu (theo năng lực hoặc theo điều kiện) + số câu + giới hạn thời gian.

export const TIERS = [
  { id: "gold", label: "Thuần thục", min: 90 },
  { id: "silver", label: "Vững", min: 75 },
  { id: "bronze", label: "Đạt", min: 60 },
];
// Hạng của một lượt: "Thuần thục" còn đòi xong trong thời gian cho phép.
export function tierOf(pct, inTime = true) {
  const t = TIERS.find((x) => pct >= x.min && (x.id !== "gold" || inTime));
  return t ?? null;
}

// Thử thách đặc biệt, có ở mọi kỳ thi; `pool(task, status)` quyết định câu nào được rút.
export const SPECIALS = [
  { id: "speed", title: "Nước rút", desc: "Sáu câu dễ trong 20 phút: luyện phản xạ gõ lệnh.", n: 6, minutes: 20, pool: (t) => t.level === 1 },
  { id: "hard", title: "Câu khó", desc: "Bốn câu khó trong 40 phút: kiểu câu quyết định đậu hay rớt.", n: 4, minutes: 40, pool: (t) => t.level === 3 },
  { id: "retry", title: "Làm lại câu chưa được", desc: "Những câu lần gần nhất bạn chưa làm được.", n: 6, minutes: 40, pool: (t, s) => s === "weak" },
];

// topics: [{ id, title, desc, comps, n?, minutes? }] của kỳ thi. Trả danh sách thử thách kèm số câu có thể rút.
export function challengeList({ tasks, stats, topics, now = Date.now() }) {
  const out = [];
  for (const tp of topics) {
    const pool = tasks.filter((t) => tp.comps.includes(t.comp));
    const n = Math.min(tp.n ?? 5, pool.length);
    out.push({ ...tp, kind: "topic", n, minutes: tp.minutes ?? Math.round(pool.slice().sort((a, b) => a.minutes - b.minutes).slice(0, n).reduce((a, t) => a + t.minutes, 0) * 1.6 / 5) * 5, size: pool.length });
  }
  for (const sp of SPECIALS) {
    const pool = tasks.filter((t) => sp.pool(t, statusOf(stats[t.id], now)));
    out.push({ id: sp.id, title: sp.title, desc: sp.desc, kind: "special", n: Math.min(sp.n, pool.length), minutes: sp.minutes, size: pool.length });
  }
  return out;
}

// Rút câu cho một thử thách: ưu tiên câu chưa làm được và câu chưa làm, trải đều năng lực.
export function pickChallenge({ tasks, stats, challenge, topics, seed, now = Date.now() }) {
  const rand = rng(seed);
  const sp = SPECIALS.find((x) => x.id === challenge.id);
  const tp = topics.find((x) => x.id === challenge.id);
  const st = (t) => statusOf(stats[t.id], now);
  const pool = shuffled(tasks.slice().sort(byId).filter((t) => (sp ? sp.pool(t, st(t)) : tp ? tp.comps.includes(t.comp) : false)), rand);
  return tieredPick(pool, challenge.n, (t) => PRIORITY[st(t)]).map((t) => t.id);
}

// Luyện điểm yếu: câu thuộc các năng lực yếu nhất, câu chưa làm được đứng trước.
export function pickWeak({ tasks, stats, exam, n = 6, seed, now = Date.now() }) {
  const rand = rng(seed);
  const cov = coverage(tasks, stats, exam, now);
  const weak = weakComps(cov, exam).slice(0, 4).map((c) => c.id);
  const st = (t) => statusOf(stats[t.id], now);
  const pool = shuffled(tasks.slice().sort(byId).filter((t) => weak.includes(t.comp) || st(t) === "weak"), rand);
  return tieredPick(pool, n, (t) => PRIORITY[st(t)]).map((t) => t.id);
}

// ---------- Chuỗi ngày của bộ đề hằng ngày ----------
// log: { "YYYY-MM-DD": { cert, n, pass } } — chỉ ghi ngày đã làm xong bộ đề.
export function dailyStreak(log, now = Date.now()) {
  let d = new Date(now);
  if (!log[dayKey(d)]) d = new Date(d.getTime() - DAY);
  let n = 0;
  while (log[dayKey(d)]) { n += 1; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1); }
  return n;
}

// ================= Phần chạm localStorage =================
// bank.cert       : "cka" | "ckad" | "cks"
// bank.config     : { daily }
// bank.stats      : { [taskId]: stat }
// bank.daily      : { [cert]: { k: "YYYY-MM-DD", ids, marks: { [id]: result } } }
// bank.dailyLog   : { "YYYY-MM-DD": { cert, n, pass } }
// bank.run        : đề thi thử đang làm dở (xem startExam)
// bank.exams      : [ { at, cert, size, seed, n, total, pass, byDomain, usedSec, ids, marks } ] (40 đề gần nhất)
// bank.challenges : { [`${cert}:${id}`]: { best, runs, last, tier } }

const isObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);
const objOf = (key) => { const v = store.get(key, {}); return isObj(v) ? v : {}; };
const listOf = (key) => { const v = store.get(key, []); return Array.isArray(v) ? v.filter(isObj) : []; };

export const config = () => {
  const c = { ...DEFAULTS, ...objOf("bank.config") };
  if (!DAILY_SIZES.includes(c.daily)) c.daily = DEFAULTS.daily;
  return c;
};
export const setConfig = (patch) => store.set("bank.config", { ...objOf("bank.config"), ...patch });

export const loadStats = () => objOf("bank.stats");

// Ghi kết quả một câu; trả bản ghi mới.
export function recordResult(taskId, result, secs, now = Date.now()) {
  const stats = loadStats();
  stats[taskId] = applyResult(isObj(stats[taskId]) ? stats[taskId] : null, result, secs, now);
  store.set("bank.stats", stats);
  recordActivity();
  return stats[taskId];
}

// Bộ đề của hôm nay cho một kỳ thi: tạo một lần rồi giữ nguyên cả ngày.
export function todaySet(cert, tasks, exam, now = Date.now()) {
  const all = objOf("bank.daily");
  const k = dayKey(new Date(now));
  const cur = all[cert];
  const known = new Set(tasks.map((t) => t.id));
  if (isObj(cur) && cur.k === k && Array.isArray(cur.ids) && cur.ids.length && cur.ids.every((id) => known.has(id))) {
    return { k, ids: cur.ids, marks: isObj(cur.marks) ? cur.marks : {} };
  }
  const ids = pickDaily({ tasks, stats: loadStats(), exam, n: config().daily, seed: `${k}:${cert}`, now });
  const fresh = { k, ids, marks: {} };
  store.set("bank.daily", { ...all, [cert]: fresh });
  return fresh;
}

// Chấm một câu của bộ đề hôm nay. Xong cả bộ thì ghi vào nhật ký chuỗi ngày.
export function markDaily(cert, taskId, result, now = Date.now()) {
  const all = objOf("bank.daily");
  const cur = all[cert];
  if (!isObj(cur) || !Array.isArray(cur.ids) || !cur.ids.includes(taskId)) return null;
  cur.marks = { ...(isObj(cur.marks) ? cur.marks : {}), [taskId]: result };
  store.set("bank.daily", { ...all, [cert]: cur });
  if (cur.ids.every((id) => cur.marks[id])) {
    const log = objOf("bank.dailyLog");
    log[cur.k] = { cert, n: cur.ids.length, pass: cur.ids.filter((id) => cur.marks[id] === "pass").length };
    const keys = Object.keys(log).sort();
    for (const old of keys.slice(0, Math.max(0, keys.length - 400))) delete log[old];
    store.set("bank.dailyLog", log);
  }
  return cur;
}

// Đổi cỡ bộ đề hằng ngày. Bộ đề hôm nay chưa chấm câu nào thì rút lại theo cỡ mới (trả true);
// đã làm dở thì giữ nguyên, cỡ mới áp dụng từ ngày mai (trả false).
export function setDailySize(n, cert, now = Date.now()) {
  if (!DAILY_SIZES.includes(n)) return false;
  setConfig({ daily: n });
  const all = objOf("bank.daily");
  const cur = all[cert];
  const started = isObj(cur) && cur.k === dayKey(new Date(now)) && isObj(cur.marks) && Object.keys(cur.marks).length > 0;
  if (started) return false;
  delete all[cert];
  store.set("bank.daily", all);
  return true;
}

export const dailyLog = () => objOf("bank.dailyLog");

// Tình trạng bộ đề hôm nay mà không cần nạp câu hỏi (cho trang Tổng quan). null nếu chưa từng dùng ngân hàng đề.
// total == null: hôm nay chưa mở bộ đề.
export function dailyGlance(now = Date.now()) {
  const stats = loadStats();
  const all = objOf("bank.daily");
  if (!Object.keys(stats).length && !Object.keys(all).length) return null;
  const cert = currentCert();
  const cur = all[cert];
  const streak = dailyStreak(dailyLog(), now);
  if (!isObj(cur) || cur.k !== dayKey(new Date(now)) || !Array.isArray(cur.ids)) return { cert, total: null, done: 0, streak };
  const marks = isObj(cur.marks) ? cur.marks : {};
  return { cert, total: cur.ids.length, done: cur.ids.filter((id) => marks[id]).length, streak };
}

// Số liệu nhanh của một kỳ thi (cho trang Thực hành), không cần nạp câu hỏi:
// seen = số câu đã làm; today = { total, done } của bộ đề hôm nay, null nếu hôm nay chưa mở.
export function certGlance(cert, now = Date.now()) {
  const seen = Object.entries(loadStats()).filter(([id, s]) => id.startsWith(`${cert}-`) && isObj(s) && s.n > 0).length;
  const cur = objOf("bank.daily")[cert];
  const open = isObj(cur) && cur.k === dayKey(new Date(now)) && Array.isArray(cur.ids);
  const marks = open && isObj(cur.marks) ? cur.marks : {};
  return { seen, today: open ? { total: cur.ids.length, done: cur.ids.filter((id) => marks[id]).length } : null };
}

// ---- Đề thi thử đang làm ----
export const currentRun = () => { const r = store.get("bank.run", null); return isObj(r) && Array.isArray(r.ids) ? r : null; };
export const saveRun = (run) => store.set("bank.run", run);
export const clearRun = () => store.remove("bank.run");

export function startExam({ cert, size, seed, tasks, exam, prefer = "any", now = Date.now() }) {
  const sz = examSize(size);
  const { ids, weights } = composeExam({ tasks, exam, n: sz.n, minutes: sz.minutes, seed: `${cert}:${sz.id}:${seed}`, stats: loadStats(), prefer, now });
  const run = { cert, size: sz.id, seed, prefer, ids, weights, minutes: sz.minutes, startedAt: now, phase: "run", flags: {}, done: {}, marks: {}, at: 0 };
  saveRun(run);
  return run;
}

// Lưu kết quả đề đang chấm vào lịch sử, cập nhật thống kê từng câu rồi xoá đề đang làm.
export function finishExam(run, tasks, exam, now = Date.now()) {
  const score = scoreExam({ tasks, exam, ids: run.ids, weights: run.weights, marks: run.marks });
  const record = {
    at: now, cert: run.cert, size: run.size, seed: run.seed, n: run.ids.length, total: score.total, pass: score.pass,
    byDomain: score.byDomain, usedSec: run.usedSec ?? null, ids: run.ids, marks: run.marks,
  };
  const stats = loadStats();
  for (const id of run.ids) stats[id] = applyResult(isObj(stats[id]) ? stats[id] : null, run.marks[id] ?? "fail", null, now);
  store.set("bank.stats", stats);
  store.set("bank.exams", [...listOf("bank.exams"), record].slice(-40));
  clearRun();
  recordActivity();
  return record;
}

export const examHistory = (cert) => listOf("bank.exams").filter((r) => !cert || r.cert === cert);

// ---- Thử thách ----
export const challengeBest = (cert) => {
  const all = objOf("bank.challenges");
  const out = {};
  for (const [k, v] of Object.entries(all)) if (k.startsWith(`${cert}:`) && isObj(v)) out[k.slice(cert.length + 1)] = v;
  return out;
};

export function recordChallenge(cert, id, pct, inTime, now = Date.now()) {
  const all = objOf("bank.challenges");
  const key = `${cert}:${id}`;
  const prev = isObj(all[key]) ? all[key] : { best: 0, runs: 0 };
  const tier = tierOf(pct, inTime)?.id ?? null;
  const order = ["bronze", "silver", "gold"];
  const bestTier = order.indexOf(tier) > order.indexOf(prev.tier ?? "") ? tier : prev.tier ?? null;
  all[key] = { best: Math.max(prev.best || 0, pct), runs: (prev.runs || 0) + 1, last: now, tier: bestTier };
  store.set("bank.challenges", all);
  return all[key];
}

export const currentCert = (fallback = "ckad") => {
  const c = store.get("bank.cert", null);
  return typeof c === "string" ? c : fallback;
};
export const setCert = (id) => store.set("bank.cert", id);
