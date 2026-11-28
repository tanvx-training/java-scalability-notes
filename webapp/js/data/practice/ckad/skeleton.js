// Dựng một buổi khung của CKAD từ dữ liệu gọn. Buổi khung đủ trường cấu trúc (check-data PR7);
// nội dung đầy đủ (mindset, tasks, lời giải…) viết ở các đợt sau.

const LEVELS = {
  g: "Gõ được không tra",
  v: "Viết được không tra",
  d: "Làm được có tra docs",
  e: "Giải thích được",
  f: "Sửa được trong 2 phút",
  s: "Tìm được trong 30 giây",
};

export function skeleton({ id, stage, title, domain, competencies, requires, pieces = [], goals, skills, uses = [], docs = [], stateIn, stateOut, durationMin = 75 }) {
  return {
    id,
    stage,
    title,
    durationMin,
    domain,
    competencies,
    requires: [requires],
    status: "skeleton",
    pieces,
    goals,
    skills: skills.map(([skill, level]) => ({ skill, level: LEVELS[level] })),
    uses,
    refs: docs.map(([label, n]) => ({ label, href: `#/docs/ckadbook-${n}` })),
    stateIn,
    stateOut,
  };
}

// Buổi mock (kind "mock"): trang mỏng dẫn sang đề, không dạy kỹ năng mới, ngoài domain đề thi.
export function mockSession({ id, stage, title, requires, goals, stateIn, stateOut }) {
  return {
    id,
    stage,
    kind: "mock",
    title,
    durationMin: 120,
    domain: null,
    competencies: [],
    requires: [requires],
    status: "skeleton",
    pieces: [],
    goals,
    skills: [],
    uses: [],
    stateIn,
    stateOut,
  };
}
