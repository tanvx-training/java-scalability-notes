// Chương trình giả dùng cho test logic thuần của module Thực hành.
const base = { durationMin: 30, tasks: [], review: [], pieces: [], skills: [], uses: [] };

export function makeProgram() {
  return {
    id: "tst",
    field: "kubernetes",
    exam: {
      domains: [
        { id: "a", label: "Domain A", weight: 60 },
        { id: "b", label: "Domain B", weight: 40 },
      ],
    },
    project: {
      pieces: [
        { id: "p1", label: "Mảnh 1", sinceSession: "x1" },
        { id: "p2", label: "Mảnh 2", sinceSession: "x3" },
      ],
    },
    stages: [
      { id: "st0", title: "Chặng 0", sessions: ["x1", "x2"] },
      { id: "st1", title: "Chặng 1", sessions: ["x3", "x4"] },
    ],
    sessions: [
      { ...base, id: "x1", stage: "st0", status: "published", domain: "", pieces: ["p1"], requires: [],
        review: [{ q: "Câu 1?", a: "Đáp 1" }] },
      { ...base, id: "x2", stage: "st0", status: "published", domain: "a", requires: ["x1"],
        skills: [{ skill: "k-one", level: "Gõ được" }] },
      { ...base, id: "x3", stage: "st1", status: "published", domain: "b", pieces: ["p2"], requires: ["x2"],
        uses: ["k-one"] },
      { ...base, id: "x4", stage: "st1", status: "skeleton", domain: "a", requires: ["x3"] },
    ],
    skills: [
      { id: "k-one", kind: "command", area: "kubernetes", label: "Một" },
      { id: "k-two", kind: "command", area: "kubernetes", label: "Hai" },
      { id: "k-orphan", kind: "concept", area: "kubernetes", label: "Mồ côi" },
    ],
    mocks: [{ id: "m1", title: "Đề 1", durationMin: 120, questions: [] }],
  };
}

// Chương trình theo chủ đề: không có đề thi, không có project, không có mock, mảng kỹ năng khác hẳn.
export function makeTopicProgram() {
  return {
    id: "topic",
    field: "java",
    skillAreas: [{ id: "jvm", label: "JVM", prefix: "jvm-" }],
    stages: [{ id: "st0", title: "Chặng 0", sessions: ["y1", "y2"] }],
    sessions: [
      { ...base, id: "y1", stage: "st0", status: "published", domain: null, requires: [],
        skills: [{ skill: "jvm-gc", level: "Đọc được log GC" }], review: [{ q: "GC là gì?", a: "Thu gom rác." }] },
      { ...base, id: "y2", stage: "st0", status: "skeleton", domain: null, requires: ["y1"], uses: ["jvm-gc"] },
    ],
    skills: [{ id: "jvm-gc", kind: "concept", area: "jvm", label: "Log GC" }],
    mocks: [],
  };
}

// Chương trình theo sách, chạy cục bộ: không có đề thi; có labels, book, rules, work, bookDiff, nhiệm vụ dissect.
export function makeBookProgram() {
  return {
    id: "bk",
    field: "java",
    env: { tool: "local", commands: { up: "./labs/lab up bk", begin: "./labs/lab begin bk <session>" } },
    labels: { workBlock: "🧩 Trong công việc", startStep: "Chuẩn bị workspace" },
    book: { label: "Sách X", docPrefix: "bookx-" },
    rules: { diagram: true, dissect: true },
    skillAreas: [{ id: "sec", label: "Bảo mật", prefix: "sec-" }],
    stages: [{ id: "st0", title: "Chặng 0", sessions: ["w1", "w2"] }],
    sessions: [
      { ...base, id: "w1", stage: "st0", status: "published", domain: null, requires: [],
        mindset: "Tư duy.\n\n```mermaid\nflowchart LR\nA-->B\n```",
        refs: [{ label: "Chương 1", href: "#/docs/bookx-01" }],
        tasks: [{ id: "t1", text: "Làm" }, { id: "t2", text: "Mổ xẻ", kind: "dissect" }, { id: "t3", text: "Xong" }],
        work: { patterns: ["Thêm bộ lọc"], timeTargetMin: 25 },
        bookDiff: [{ book: "Sách viết A", now: "Bản mới làm B", why: "Đổi phiên bản" }] },
      { ...base, id: "w2", stage: "st0", status: "skeleton", domain: null, requires: ["w1"] },
    ],
    skills: [],
    mocks: [],
  };
}

// Hai chương trình để thử buổi mượn: dst mượn một phần buổi của src (a3 bị bỏ qua, a5 chưa phát hành).
export function makeBorrowPrograms() {
  const mk = (id, status) => ({ ...base, id, stage: "st0", status, domain: null, requires: [], title: `Buổi ${id}`, durationMin: 40 });
  const src = {
    id: "src",
    field: "kubernetes",
    label: "Nguồn",
    stages: [{ id: "st0", title: "Chặng nguồn", sessions: ["a1", "a2", "a3", "a4", "a5"] }],
    sessions: [mk("a1", "published"), mk("a2", "published"), mk("a3", "published"), mk("a4", "published"), mk("a5", "skeleton")],
    skills: [],
    mocks: [],
  };
  const borrow = (n) => ({ id: `src-${n}`, stage: "b", borrow: { program: "src", session: n }, domain: null, competencies: [], why: "Dùng lại" });
  const dst = {
    id: "dst",
    field: "kubernetes",
    label: "Đích",
    env: { base: { program: "src", session: "a4" } },
    stages: [
      { id: "b", title: "Chặng mượn", sessions: ["src-a1", "src-a2", "src-a4", "src-a5"] },
      { id: "d", title: "Chặng riêng", sessions: ["d1"] },
    ],
    sessions: [borrow("a1"), borrow("a2"), borrow("a4"), borrow("a5"),
      { ...base, id: "d1", stage: "d", status: "published", domain: null, requires: [], title: "Riêng 1" }],
    skills: [],
    mocks: [],
  };
  return [src, dst];
}
