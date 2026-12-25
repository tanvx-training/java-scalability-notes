// Lộ trình học nhiều track (3 chứng chỉ Kubernetes, đọc sách Kubernetes in
// Action, đọc sách CKAD Study Guide, đọc sách CKA Study Guide, đọc sách CKS Study Guide, đọc sách
// Kubernetes: Up and Running, lập
// trình hệ thống, đọc sách Spring Security in Action, đọc sách Modern
// Concurrency in Java, đọc sách Designing Data-Intensive Applications,
// đọc sách PostgreSQL 14 Internals, đọc
// sách Modern Java in Action, đọc sách Effective Java, đọc sách Kafka: The Definitive Guide, đọc
// sách Spring Start Here, đọc sách Java Concurrency in Practice, đọc sách
// Optimizing Cloud Native Java, đọc sách Java Persistence with Spring Data
// and Hibernate, 4 giai đoạn của Lộ trình Senior Java và 6 giai đoạn của pet
// project FlashSale) — mỗi
// track là một giáo trình tương tác: mỗi mục là một bài học chi tiết
// (markdown), mỗi tuần kèm tài nguyên liên quan.
//
// Nội dung tách tệp theo lĩnh vực (js/data/<fieldId>/) rồi theo track/tuần:
//   kubernetes/roadmap-ckad-part{1,2,3}.js  (Tuần 1–3 / 4–5 / 6–10) — 55 bài
//   kubernetes/roadmap-cka-part{1,2,3}.js   (Tuần 1–3 / 4–6 / 7–10) — 55 bài
//   kubernetes/roadmap-cks-part{1,2}.js     (Tuần 1–4 / 5–10)       — 44 bài
//   kubernetes/roadmap-kia-part{1,2}.js     (Tuần 1–5 / 6–9)        — 30 mục  (Kubernetes in Action)
//   kubernetes/roadmap-ckadbook.js          (Tuần 1–6)              — 24 mục  (CKAD Study Guide)
//   kubernetes/roadmap-ckabook.js           (Tuần 1–6)              — 24 mục  (CKA Study Guide)
//   kubernetes/roadmap-cksbook.js           (Tuần 1–5)              — 20 mục  (CKS Study Guide)
//   kubernetes/roadmap-kuar-part{1,2}.js    (Tuần 1–5 / 6–9)        — 36 mục  (Kubernetes: Up and Running)
//   sysprog/roadmap-part{1,2}.js            (Tuần 1–5 / 6–10)       — 50 mục
//   spring-security/roadmap-part{1,2}.js    (Tuần 1–5 / 6–9)        — 30 mục
//   modern-concurrency/roadmap-part{1,2}.js (Tuần 1–5 / 6–9)        — 32 mục
//   ddia/roadmap-part{1,2}.js               (Tuần 1–6 / 7–12)       — 48 mục
//   pg-internals/roadmap-part{1,2}.js       (Tuần 1–6 / 7–12)       — 48 mục
//   modern-java/roadmap-part{1,2}.js        (Tuần 1–6 / 7–12)       — 48 mục
//   kafka/roadmap-part{1,2}.js              (Tuần 1–6 / 7–11)       — 44 mục
//   spring-start/roadmap-part{1,2}.js       (Tuần 1–4 / 5–8)        — 32 mục
//   wgjd/roadmap-part{1,2}.js               (Tuần 1–6 / 7–12)       — 48 mục
//   under-hood/roadmap-part{1,2}.js         (Tuần 1–7 / 8–13)       — 52 mục
//   jcip/roadmap-part{1,2}.js               (Tuần 1–5 / 6–10)       — 40 mục
//   ocnj/roadmap-part{1,2}.js               (Tuần 1–6 / 7–12)       — 48 mục
//   jpa/roadmap-part{1,2}.js                (Tuần 1–7 / 8–13)       — 52 mục
//   effective-java/roadmap-part{1,2}.js     (Tuần 1–5 / 6–10)       — 40 mục
//   ai-engineering/roadmap-part{1,2}.js    (Tuần 1–6 / 7–12)      — 48 mục
//   devops/roadmap-part{1,2}.js            (Tuần 1–6 / 7–12)      — 48 mục
//   cloud-native-spring/roadmap-part{1,2}.js (Tuần 1–7 / 8–14)    — 56 mục
//   sa-spring/roadmap-part{1,2}.js         (Tuần 1–5 / 6–10)      — 40 mục
//   ddd/roadmap-part{1,2}.js               (Tuần 1–4 / 5–8)       — 32 mục
//   senior-java/roadmap-gd{1,2,3,4}.js      (Tuần 1–26 mỗi giai đoạn) — 81 / 66 / 64 / 65 mục
//   flashsale/roadmap-gd{0..5}.js           (Tuần 1–24 theo giai đoạn) — 18 / 27 / 27 / 33 / 29 / 31 mục
//
// Lĩnh vực senior-java (4 track SJ1–SJ4) có tổng 276 mục lộ trình.
//
// LƯU Ý: id tuần (w1, cka-w1, sp-w1, kb-w1, cd-w1, cb-w1, ku-w1, ss-w1, mc-w1, dd-w1, pg-w1, mj-w1, kf-w1, sh-w1, wg-w1, uh-w1, jc-w1, oc-w1, jp-w1, ej-w1, sj-gd1-w1, fs-gd0-w1…) và id
// mục (w1-1, cka-w1-1, sp-w1-1, kb-w1-1, cd-w1-1, cb-w1-1, ku-w1-1, ss-w1-1, mc-w1-1, dd-w1-1, pg-w1-1, mj-w1-1, kf-w1-1, sh-w1-1, wg-w1-1, uh-w1-1, jc-w1-1, oc-w1-1, jp-w1-1, ej-w1-1, sj-gd1-w1-1, fs-gd0-w1-1…) là khóa lưu
// tiến độ trong localStorage — không được đổi.

import { weeksPart1 } from "./kubernetes/roadmap-ckad-part1.js";
import { weeksPart2 } from "./kubernetes/roadmap-ckad-part2.js";
import { weeksPart3 } from "./kubernetes/roadmap-ckad-part3.js";
import { ckaWeeksPart1 } from "./kubernetes/roadmap-cka-part1.js";
import { ckaWeeksPart2 } from "./kubernetes/roadmap-cka-part2.js";
import { ckaWeeksPart3 } from "./kubernetes/roadmap-cka-part3.js";
import { cksWeeksPart1 } from "./kubernetes/roadmap-cks-part1.js";
import { cksWeeksPart2 } from "./kubernetes/roadmap-cks-part2.js";
import { sysprogWeeksPart1 } from "./sysprog/roadmap-part1.js";
import { sysprogWeeksPart2 } from "./sysprog/roadmap-part2.js";
import { k8sbookWeeksPart1 } from "./kubernetes/roadmap-kia-part1.js";
import { k8sbookWeeksPart2 } from "./kubernetes/roadmap-kia-part2.js";
import { ckadbookWeeks } from "./kubernetes/roadmap-ckadbook.js";
import { ckabookWeeks } from "./kubernetes/roadmap-ckabook.js";
import { cksbookWeeks } from "./kubernetes/roadmap-cksbook.js";
import { kuarWeeksPart1 } from "./kubernetes/roadmap-kuar-part1.js";
import { kuarWeeksPart2 } from "./kubernetes/roadmap-kuar-part2.js";
import { springsecWeeksPart1 } from "./spring-security/roadmap-part1.js";
import { springsecWeeksPart2 } from "./spring-security/roadmap-part2.js";
import { modconcWeeksPart1 } from "./modern-concurrency/roadmap-part1.js";
import { modconcWeeksPart2 } from "./modern-concurrency/roadmap-part2.js";
import { ddiaWeeksPart1 } from "./ddia/roadmap-part1.js";
import { ddiaWeeksPart2 } from "./ddia/roadmap-part2.js";
import { pgWeeksPart1 } from "./pg-internals/roadmap-part1.js";
import { pgWeeksPart2 } from "./pg-internals/roadmap-part2.js";
import { mjiaWeeksPart1 } from "./modern-java/roadmap-part1.js";
import { mjiaWeeksPart2 } from "./modern-java/roadmap-part2.js";
import { kafkaWeeksPart1 } from "./kafka/roadmap-part1.js";
import { kafkaWeeksPart2 } from "./kafka/roadmap-part2.js";
import { springStartWeeksPart1 } from "./spring-start/roadmap-part1.js";
import { springStartWeeksPart2 } from "./spring-start/roadmap-part2.js";
import { wgjdWeeksPart1 } from "./wgjd/roadmap-part1.js";
import { wgjdWeeksPart2 } from "./wgjd/roadmap-part2.js";
import { uhWeeksPart1 } from "./under-hood/roadmap-part1.js";
import { uhWeeksPart2 } from "./under-hood/roadmap-part2.js";
import { jcipWeeksPart1 } from "./jcip/roadmap-part1.js";
import { jcipWeeksPart2 } from "./jcip/roadmap-part2.js";
import { ocnjWeeksPart1 } from "./ocnj/roadmap-part1.js";
import { ocnjWeeksPart2 } from "./ocnj/roadmap-part2.js";
import { jpaWeeksPart1 } from "./jpa/roadmap-part1.js";
import { jpaWeeksPart2 } from "./jpa/roadmap-part2.js";
import { ejWeeksPart1 } from "./effective-java/roadmap-part1.js";
import { ejWeeksPart2 } from "./effective-java/roadmap-part2.js";
import { seniorJavaGd1 } from "./senior-java/roadmap-gd1.js";
import { seniorJavaGd2 } from "./senior-java/roadmap-gd2.js";
import { seniorJavaGd3 } from "./senior-java/roadmap-gd3.js";
import { seniorJavaGd4 } from "./senior-java/roadmap-gd4.js";
import { aiengWeeksPart1 } from "./ai-engineering/roadmap-part1.js";
import { aiengWeeksPart2 } from "./ai-engineering/roadmap-part2.js";
import { devopsWeeksPart1 } from "./devops/roadmap-part1.js";
import { devopsWeeksPart2 } from "./devops/roadmap-part2.js";
import { cnspringWeeksPart1 } from "./cloud-native-spring/roadmap-part1.js";
import { cnspringWeeksPart2 } from "./cloud-native-spring/roadmap-part2.js";
import { saspringWeeksPart1 } from "./sa-spring/roadmap-part1.js";
import { saspringWeeksPart2 } from "./sa-spring/roadmap-part2.js";
import { dddWeeksPart1 } from "./ddd/roadmap-part1.js";
import { dddWeeksPart2 } from "./ddd/roadmap-part2.js";
import { flashsaleGd0 } from "./flashsale/roadmap-gd0.js";
import { flashsaleGd1 } from "./flashsale/roadmap-gd1.js";
import { flashsaleGd2 } from "./flashsale/roadmap-gd2.js";
import { flashsaleGd3 } from "./flashsale/roadmap-gd3.js";
import { flashsaleGd4 } from "./flashsale/roadmap-gd4.js";
import { flashsaleGd5 } from "./flashsale/roadmap-gd5.js";
import { bookCrossref } from "./book-crossref.js";
import { docs as allDocsRaw } from "./docs-index.js";
import { docLabelWithBook } from "./labels.js";

// Nối chip "đọc thêm trong sách" vào resources của tuần, không ghi đè.
// Nhãn sinh từ labels.js ("KIA · Ch. 5 · Pod") để không phải viết tay lần thứ hai.
const docTitle = new Map(allDocsRaw.map((d) => [d.id, docLabelWithBook(d)]));

function withBookRefs(weeks) {
  return weeks.map((w) => {
    const refs = bookCrossref[w.id];
    if (!refs) return w;
    const chips = refs.map((id) => ({
      label: `${docTitle.get(id) ?? id}`,
      href: `#/docs/${id}`,
    }));
    return { ...w, resources: [...(w.resources ?? []), ...chips] };
  });
}

export const tracks = [
  {
    id: "ckad",
    label: "CKAD",
    icon: "🎯",
    name: "Certified Kubernetes Application Developer",
    durationWeeks: 10,
    desc: "Góc nhìn developer: Pod, Deployment, config, networking của ứng dụng. Bắt đầu từ đây nếu bạn mới với Kubernetes.",
    prereq: "Yêu cầu: Docker, YAML, Linux cơ bản (xem tài liệu Kiến thức nền tảng).",
    weeks: withBookRefs([...weeksPart1, ...weeksPart2, ...weeksPart3]),
  },
  {
    id: "cka",
    label: "CKA",
    icon: "🛠️",
    name: "Certified Kubernetes Administrator",
    durationWeeks: 10,
    desc: "Góc nhìn admin: kubeadm, etcd backup/restore, cluster upgrade, troubleshooting mức node (30% đề thi).",
    prereq: "Khuyến nghị: học xong CKAD trước — khoảng 50% kiến thức trùng nhau.",
    weeks: withBookRefs([...ckaWeeksPart1, ...ckaWeeksPart2, ...ckaWeeksPart3]),
  },
  {
    id: "cks",
    label: "CKS",
    icon: "🔐",
    name: "Certified Kubernetes Security Specialist",
    durationWeeks: 10,
    desc: "Bảo mật chuyên sâu: CIS benchmark, hardening, supply chain (Trivy), runtime security (Falco), audit logging.",
    prereq: "Bắt buộc: đang giữ chứng chỉ CKA còn hiệu lực mới được thi.",
    weeks: withBookRefs([...cksWeeksPart1, ...cksWeeksPart2]),
  },
  {
    id: "k8sbook",
    field: "kubernetes",
    label: "Kubernetes in Action",
    icon: "📖",
    name: "Đọc Kubernetes in Action (ấn bản 2)",
    durationWeeks: 9,
    desc: "Kế hoạch đọc 9 tuần × 2 chương bám theo bản dịch ấn bản 2 (18 chương): mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra. Bổ trợ chiều sâu cho ba giáo trình chứng chỉ.",
    prereq: "Yêu cầu: biết dùng terminal Linux và Docker cơ bản. Không cần biết Kubernetes trước.",
    weeks: [...k8sbookWeeksPart1, ...k8sbookWeeksPart2],
  },
  {
    id: "ckadbook",
    field: "kubernetes",
    label: "CKAD Study Guide",
    icon: "📗",
    name: "Nước rút CKAD với CKAD Study Guide (Muschko)",
    durationWeeks: 6,
    desc: "Vòng ôn thứ hai, chạy SAU giáo trình CKAD: 6 tuần bám 23 chương sách luyện thi của O'Reilly, mỗi mục ưu tiên phần 'Những điểm cốt yếu cho kỳ thi' và giao bài tập mẫu cuối chương để bấm giờ; tuần cuối dùng Phụ lục B soát lại 5 domain đề.",
    prereq: "Khuyến nghị: đã hoàn thành lộ trình CKAD. Track này ôn lại và bấm giờ, không dạy từ đầu.",
    weeks: ckadbookWeeks,
  },
  {
    id: "ckabook",
    field: "kubernetes",
    label: "CKA Study Guide",
    icon: "📘",
    name: "Nước rút CKA với CKA Study Guide (Muschko)",
    durationWeeks: 6,
    desc: "Vòng ôn thứ hai, chạy SAU giáo trình CKA: 6 tuần bám 22 chương sách luyện thi của O'Reilly, mỗi mục ưu tiên phần 'Trọng tâm cho kỳ thi' và giao bài tập mẫu cuối chương để bấm giờ.",
    prereq: "Khuyến nghị: đã hoàn thành lộ trình CKA. Track này ôn lại và bấm giờ, không dạy từ đầu.",
    weeks: ckabookWeeks,
  },
  {
    id: "cksbook",
    field: "kubernetes",
    label: "CKS Study Guide",
    icon: "📕",
    name: "Nước rút CKS với CKS Study Guide (Muschko)",
    durationWeeks: 5,
    desc: "Vòng ôn thứ hai, chạy SAU giáo trình CKS: 5 tuần bám 7 chương sách luyện thi của O'Reilly, mỗi mục ưu tiên phần 'Những điểm cốt yếu cho kỳ thi', giao bài tập mẫu để bấm giờ và chỉ rõ chỗ sách 2023 lệch với đề hiện hành.",
    prereq: "Khuyến nghị: đã đậu CKA và hoàn thành lộ trình CKS. Track này ôn lại và bấm giờ, không dạy từ đầu.",
    weeks: cksbookWeeks,
  },
  {
    id: "kuar",
    field: "kubernetes",
    label: "Kubernetes: Up and Running",
    icon: "🚀",
    name: "Đọc Kubernetes: Up and Running (ấn bản 3)",
    durationWeeks: 9,
    desc: "Kế hoạch đọc 9 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một bài thực hành trên cluster thật.",
    prereq: "Yêu cầu: biết dùng terminal Linux và Docker cơ bản. Không cần biết Kubernetes trước — đây là cuốn nhập môn, đọc song song hoặc trước giáo trình CKAD đều được.",
    weeks: [...kuarWeeksPart1, ...kuarWeeksPart2],
  },
  {
    id: "sysprog",
    field: "sysprog",
    label: "System Programming",
    icon: "🖥️",
    name: "Lập trình hệ thống (UIUC CS 241)",
    durationWeeks: 10,
    desc: "Kế hoạch học 10 tuần bám theo giáo trình: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc trong sách, bẫy thường gặp và câu tự kiểm tra.",
    prereq: "Yêu cầu: biết lập trình cơ bản và dùng được terminal Linux. Không cần biết C trước.",
    weeks: [...sysprogWeeksPart1, ...sysprogWeeksPart2],
  },
  {
    id: "springsec",
    field: "spring-security",
    label: "Spring Security",
    icon: "🔒",
    name: "Đọc Spring Security in Action (ấn bản 2)",
    durationWeeks: 9,
    desc: "Kế hoạch đọc 9 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra.",
    prereq: "Yêu cầu: biết Java và Spring Boot cơ bản (REST controller, dependency injection). Không cần biết Spring Security trước.",
    weeks: [...springsecWeeksPart1, ...springsecWeeksPart2],
  },
  {
    id: "ai-engineering",
    field: "ai-engineering",
    label: "AI Engineering",
    icon: "🤖",
    name: "Đọc AI Engineering",
    durationWeeks: 12,
    desc: "Đọc AI Engineering theo thứ tự 10 chương trong 12 tuần: hiểu foundation model, đánh giá, prompt, RAG và agent, finetuning, dataset, inference, kiến trúc. Mỗi tuần 4 mục và một bài thực hành.",
    prereq: "Yêu cầu: lập trình thành thạo và gọi được API; không cần nền machine learning.",
    weeks: [...aiengWeeksPart1, ...aiengWeeksPart2],
  },
  {
    id: "devops",
    field: "devops",
    label: "DevOps & Delivery",
    icon: "🚀",
    name: "Đọc Fundamentals of DevOps and Software Delivery",
    durationWeeks: 12,
    desc: "Đọc trọn 11 chương trong 12 tuần: deploy, infrastructure as code, orchestration, build và CI/CD, nhiều môi trường, networking, bảo mật, dữ liệu, monitoring. Mỗi tuần 4 mục và một bài thực hành.",
    prereq: "Yêu cầu: terminal Linux, Git, một tài khoản AWS riêng đã đặt cảnh báo chi phí.",
    weeks: [...devopsWeeksPart1, ...devopsWeeksPart2],
  },
  {
    id: "cloud-native-spring",
    field: "cloud-native-spring",
    label: "Cloud Native Spring",
    icon: "🍃",
    name: "Đọc Cloud Native Spring in Action",
    durationWeeks: 14,
    desc: "Xây Polar Bookshop qua 16 chương trong 14 tuần: từ cấu hình, dữ liệu và container tới gateway, event, bảo mật, observability, GitOps và native image. Mỗi tuần 4 mục và một bài thực hành.",
    prereq: "Yêu cầu: viết được REST service Spring Boot; máy có Docker và một cluster Kubernetes cục bộ.",
    weeks: [...cnspringWeeksPart1, ...cnspringWeeksPart2],
  },
  {
    id: "sa-spring",
    field: "sa-spring",
    label: "SA with Spring",
    icon: "🏛️",
    name: "Đọc Software Architecture with Spring",
    durationWeeks: 10,
    desc: "Đọc 15 chương trong 10 tuần: quyết định và ADR, các kiểu kiến trúc từ monolith tới serverless, rồi bảo mật, quan sát, kiểm thử, hiệu năng và triển khai. Mỗi tuần 4 mục và một bài thực hành.",
    prereq: "Yêu cầu: dùng thạo Spring Boot; nên đọc Learning Domain-Driven Design trước.",
    weeks: [...saspringWeeksPart1, ...saspringWeeksPart2],
  },
  {
    id: "ddd",
    field: "ddd",
    label: "Learning DDD",
    icon: "🧩",
    name: "Đọc Learning Domain-Driven Design",
    durationWeeks: 8,
    desc: "Đọc 16 chương và phụ lục tình huống trong 8 tuần: thiết kế chiến lược, thiết kế chiến thuật, áp dụng thực tế, rồi quan hệ với microservices, event-driven và data mesh. Mỗi tuần 4 mục và một bài thực hành.",
    prereq: "Yêu cầu: đã làm ít nhất một hệ thống nghiệp vụ thật; đọc được code hướng đối tượng.",
    weeks: [...dddWeeksPart1, ...dddWeeksPart2],
  },
  {
    id: "sj-gd1",
    field: "senior-java",
    label: "Giai đoạn 1",
    icon: "☕",
    name: "Java & Spring chuyên sâu (tháng 1–6)",
    durationWeeks: 26,
    desc: "Output bắt buộc: repo java-deep-dive ≥ 10 chủ đề có code và ghi chú Feynman, 2 case optimize thực tế tại công ty có số liệu trước/sau, và pass mock interview Java Senior.",
    prereq: "Yêu cầu: đang làm Java ở mức Mid-level, có dự án Spring Boot thật để áp dụng. Dành 8–10 giờ/tuần ngoài giờ làm.",
    weeks: seniorJavaGd1,
  },
  {
    id: "sj-gd2",
    field: "senior-java",
    label: "Giai đoạn 2",
    icon: "🔧",
    name: "DevOps nền tảng (tháng 6–12)",
    durationWeeks: 26,
    desc: "Output bắt buộc: pipeline CI/CD tự động hoá deploy tại công ty (hoặc bản mô phỏng 1:1) có số liệu trước/sau, repo springboot-cicd-observability, và 1 bài blog về hành trình tự động hoá.",
    prereq: "Yêu cầu: xong giai đoạn 1 ở mức ≥ 5/6 tiêu chí nghiệm thu. Cần thêm 1 VPS khoảng 5 USD/tháng và 1 domain rẻ.",
    weeks: seniorJavaGd2,
  },
  {
    id: "sj-gd3",
    field: "senior-java",
    label: "Giai đoạn 3",
    icon: "☸️",
    name: "Kubernetes, AWS & Terraform (tháng 12–18)",
    durationWeeks: 26,
    desc: "Output bắt buộc: repo production-ready-platform dựng lại được từ số 0 trong 1 buổi (Terraform → EKS → Helm chart tự viết → HPA → monitoring), 1 chứng chỉ CKA hoặc AWS SAA, và 1 bài blog từ trải nghiệm thật.",
    prereq: "Yêu cầu: xong giai đoạn 2 ở mức ≥ 6/7 tiêu chí nghiệm thu. Ngân sách cloud khoảng 30–50 USD cho cả giai đoạn — đặt Budget alert 10 USD ngay khi có tài khoản AWS.",
    weeks: seniorJavaGd3,
  },
  {
    id: "sj-gd4",
    field: "senior-java",
    label: "Giai đoạn 4",
    icon: "🌐",
    name: "Distributed Systems & System Design (tháng 18–24)",
    durationWeeks: 26,
    desc: "Output bắt buộc: 2 design doc được review với ít nhất 1 được triển khai, repo distributed-patterns-demo, pass 2 buổi mock system design mức Senior, và hồ sơ Senior hoàn chỉnh gồm CV, GitHub và ≥ 4 bài blog.",
    prereq: "Yêu cầu: xong giai đoạn 3 ở mức ≥ 6/7 tiêu chí nghiệm thu. Sách nền của giai đoạn là DDIA — đọc Understanding Distributed Systems trước nếu thấy nặng.",
    weeks: seniorJavaGd4,
  },
  {
    id: "modconc",
    field: "modern-concurrency",
    label: "Modern Concurrency",
    icon: "🧵",
    name: "Đọc Modern Concurrency in Java",
    durationWeeks: 9,
    desc: "Kế hoạch đọc 9 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy thường gặp và câu tự kiểm tra.",
    prereq: "Yêu cầu: biết Java cơ bản và đã từng dùng thread hoặc ExecutorService. Không cần biết trước virtual thread.",
    weeks: [...modconcWeeksPart1, ...modconcWeeksPart2],
  },
  {
    id: "ddia",
    field: "ddia",
    label: "DDIA",
    icon: "🗄️",
    name: "Đọc Designing Data-Intensive Applications (ấn bản 2)",
    durationWeeks: 12,
    desc: "Kế hoạch đọc 12 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy thường gặp và câu tự kiểm tra.",
    prereq: "Yêu cầu: đã làm backend với một database quan hệ, hiểu index và transaction ở mức dùng được. Không cần biết trước về hệ phân tán.",
    weeks: [...ddiaWeeksPart1, ...ddiaWeeksPart2],
  },
  {
    id: "pg",
    field: "pg-internals",
    label: "PG Internals",
    icon: "🐘",
    name: "Đọc PostgreSQL 14 Internals",
    durationWeeks: 12,
    desc: "Kế hoạch đọc 12 tuần bám năm Phần của sách: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một thí nghiệm trên psql.",
    prereq: "Yêu cầu: đã dùng PostgreSQL, viết được SQL có JOIN, biết transaction là gì; nên xong DDIA chương 4 và 8. Cần PostgreSQL 14+ chạy local với extension pageinspect.",
    weeks: [...pgWeeksPart1, ...pgWeeksPart2],
  },
  {
    id: "modern-java",
    field: "modern-java",
    label: "MJIA",
    icon: "🌊",
    name: "Đọc Modern Java in Action",
    durationWeeks: 12,
    desc: "Kế hoạch đọc 12 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một bài tập gõ code.",
    prereq: "Yêu cầu: viết được Java ở mức thành thạo cú pháp trước Java 8 (class, interface, generics, collection). Không cần biết trước lambda hay stream.",
    weeks: [...mjiaWeeksPart1, ...mjiaWeeksPart2],
  },
  {
    id: "ej",
    field: "effective-java",
    label: "Effective Java",
    icon: "📘",
    name: "Đọc Effective Java (ấn bản 3)",
    durationWeeks: 10,
    desc: "Kế hoạch đọc 10 tuần phủ đủ 90 Item: mỗi mục nêu mục tiêu, chỉ đúng Item cần đọc, bẫy thường gặp và câu tự kiểm tra.",
    prereq: "Yêu cầu: viết Java production được, quen collection, interface, generics; lambda/stream nên học trước ở Modern Java in Action.",
    weeks: [...ejWeeksPart1, ...ejWeeksPart2],
  },
  {
    id: "kafka",
    field: "kafka",
    label: "Kafka",
    icon: "📨",
    name: "Đọc Kafka: The Definitive Guide (ấn bản 2)",
    durationWeeks: 11,
    desc: "Kế hoạch đọc 11 tuần bám theo bản dịch chương 2–14: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một bài thực hành trên cluster thật.",
    prereq: "Yêu cầu: biết Java ở mức đọc được code client, quen dòng lệnh Linux, và dựng được một cluster Kafka một broker bằng Docker. Bản dịch bắt đầu từ chương 2 (cài đặt) — chương 1 giới thiệu khái niệm không nằm trong phạm vi.",
    weeks: [...kafkaWeeksPart1, ...kafkaWeeksPart2],
  },
  {
    id: "spring-start",
    field: "spring-start",
    label: "Spring Start",
    icon: "🌱",
    name: "Đọc Spring Start Here",
    durationWeeks: 8,
    desc: "Kế hoạch đọc 8 tuần bám theo bản dịch cuốn sách: mỗi mục nêu mục tiêu, chỉ đúng phần cần đọc, bẫy người mới hay vấp và câu tự kiểm tra; mỗi tuần một bài code.",
    prereq: "Yêu cầu: viết được Java cơ bản (class, interface, annotation) và dựng được một dự án Maven. Không cần biết trước gì về Spring — đây là điểm bắt đầu, và là bước đi trước lĩnh vực Spring Security.",
    weeks: [...springStartWeeksPart1, ...springStartWeeksPart2],
  },
  {
    id: "wgjd",
    field: "wgjd",
    label: "Well-Grounded Java",
    icon: "🧱",
    name: "Đọc The Well-Grounded Java Developer (ấn bản 2)",
    durationWeeks: 12,
    desc: "Kế hoạch đọc 12 tuần bám theo bản dịch 16 chương: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một bài thực hành gõ tay — đọc bytecode bằng javap, đo bằng JMH, dựng build Maven và Gradle, đóng gói image nhận đúng cgroup limit.",
    prereq: "Yêu cầu: viết được Java ở mức thành thạo và có một dự án Maven hoặc Gradle thật để áp dụng — đây không phải sách nhập môn. Bản dịch không có chương 9 (Kotlin) và chương 10 (Clojure); các tuần 9–11 đọc mã hai ngôn ngữ đó, nên tuần 6 có phần tự bổ túc cú pháp cơ bản trước khi tới đó.",
    weeks: [...wgjdWeeksPart1, ...wgjdWeeksPart2],
  },
  {
    id: "uh",
    field: "under-hood",
    label: "Under the Hood",
    icon: "🔬",
    name: "Đọc Java Under the Hood",
    durationWeeks: 13,
    desc: "Kế hoạch đọc 13 tuần bám sáu chặng của series: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; mỗi tuần một thí nghiệm chạy thật — javap, -Xlog, jcmd, JFR, JOL, JMH, heap dump, async-profiler.",
    prereq: "Yêu cầu: đã viết Java/Spring Boot vài năm, hiểu heap/stack, GC và volatile ở mức người dùng; nên xong The Well-Grounded Java Developer trước. Cần JDK 25 và Linux hoặc Docker cho các thí nghiệm container.",
    weeks: [...uhWeeksPart1, ...uhWeeksPart2],
  },
  {
    id: "jcip",
    field: "jcip",
    label: "Java Concurrency",
    icon: "🧷",
    name: "Đọc Java Concurrency in Practice",
    durationWeeks: 10,
    desc: "Kế hoạch đọc 10 tuần bám theo bản dịch 13 chương và phụ lục A: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; bảy tuần có bài thực hành gõ tay — làm hỏng một servlet rồi sửa, tái hiện lỗi visibility, dựng result cache có khả năng mở rộng, bắt deadlock bằng jstack, đo tranh chấp lock đối chiếu định luật Amdahl, và chứng minh một race bằng jcstress.",
    prereq: "Yêu cầu: viết được Java đa luồng ở mức cơ bản và đọc được stack trace — đây không phải sách nhập môn, và nó dạy nền tảng chứ không dạy API mới nhất. Bản dịch không có chương 1 (giới thiệu), chương 9 (ứng dụng GUI) và chương 12 (kiểm thử chương trình concurrent); phần kiểm thử được bù bằng jcstress ở tuần 10. Sách xuất bản 2006: java.util.concurrent vẫn đúng nguyên, nhưng bối cảnh sizing thread pool đã đổi sau virtual thread — chặng Modern Concurrency in Java ở sau sẽ nói cái gì đổi.",
    weeks: [...jcipWeeksPart1, ...jcipWeeksPart2],
  },
  {
    id: "ocnj",
    field: "ocnj",
    label: "Optimizing Java",
    icon: "📈",
    name: "Đọc Optimizing Cloud Native Java (ấn bản 2)",
    durationWeeks: 12,
    desc: "Kế hoạch đọc 12 tuần bám theo bản dịch 15 chương và năm Phần của sách: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; mười một tuần có bài thực hành gõ tay — đo phân vị bằng HdrHistogram, đọc `-Xlog:gc*`, đổi collector so pause, bắt deopt bằng `PrintCompilation`, dựng benchmark false sharing bằng JMH, chạy Fighting Animals trong container, cắm Micrometer/Prometheus/OpenTelemetry, lấy flame graph bằng JFR và Async Profiler, và so Fork/Join với virtual thread.",
    prereq: "Yêu cầu: viết và chạy được một ứng dụng Java/Spring Boot thật để có cái mà đo — đây là sách về đo và tối ưu, không phải sách dạy Java. JDK 17 trở lên (tốt nhất JDK 21+ cho chương 13 và 15), Docker chạy được cho chương 8, 9 và 11, và đọc được stack trace. Bộ nguồn không có Phụ lục A (microbenchmarking) và Phụ lục B (danh mục antipattern); phần microbenchmarking được bù bằng JMH ở tuần 1. Sách bám các mốc JDK cụ thể: đọc để hiểu cơ chế, còn cờ JVM và giá trị mặc định thì tra lại theo JDK bạn đang chạy.",
    weeks: [...ocnjWeeksPart1, ...ocnjWeeksPart2],
  },
  {
    id: "jpa",
    field: "jpa",
    label: "Java Persistence",
    icon: "🪢",
    name: "Đọc Java Persistence with Spring Data and Hibernate",
    durationWeeks: 13,
    desc: "Kế hoạch đọc 13 tuần bám theo bản dịch đủ 20 chương: mỗi mục nêu mục tiêu, chỉ đúng mục cần đọc, bẫy thường gặp và câu tự kiểm tra; cả mười ba tuần đều có bài thực hành gõ tay — dựng cùng một Hello World bằng ba cách, đọc DDL Hibernate sinh ra, so ba chiến lược sinh id, viết converter, hiện thực một cây thừa kế bằng cả bốn chiến lược, đếm câu lệnh khi đổi interface collection, tái hiện LazyInitializationException, chặn lost update bằng optimistic rồi pessimistic lock, đếm query trước và sau khi chữa n+1, chuyển một repository sang Spring Data JDBC, thử ETag, và viết test persistence chạy trên database thật trong container.",
    prereq: "Yêu cầu: đọc và viết được SQL ở mức join và index — sách nói thẳng ở chương 1 rằng nắm vững mô hình quan hệ và SQL là điều kiện tiên quyết. Chạy được một ứng dụng Spring Boot thật để gõ theo từng chương, và có một SQL database chạy được cục bộ hoặc qua Docker vì gần như mọi tuần đều đọc SQL do Hibernate sinh ra. Docker cho chương 17 và 18 (MongoDB và Neo4j). Tên package và giá trị mặc định của Hibernate cùng Spring Data đổi theo phiên bản: đọc để hiểu cơ chế, còn cấu hình thì tra lại theo phiên bản bạn đang chạy.",
    weeks: [...jpaWeeksPart1, ...jpaWeeksPart2],
  },
  {
    id: "fs-gd0",
    field: "flashsale",
    label: "Giai đoạn 0",
    icon: "📐",
    name: "Thiết kế trước khi code (tuần 1–2)",
    durationWeeks: 2,
    desc: "Repo chưa có dòng nghiệp vụ nào nhưng đã có NFR bằng số, ước lượng, C4, ADR-001/002, threat model sơ bộ và CI xanh. Kết thúc bằng tag v0-design.",
    prereq: "Yêu cầu: đã xong Thiết lập môi trường (smoke test xanh). 8 buổi, mỗi buổi 2–2,5 giờ, làm đúng thứ tự.",
    weeks: flashsaleGd0,
  },
  {
    id: "fs-gd1",
    field: "flashsale",
    label: "Giai đoạn 1",
    icon: "🧱",
    name: "Modular monolith chạy đúng (tuần 3–6)",
    durationWeeks: 4,
    desc: "Luồng đặt hàng đúng tuyệt đối dưới 100 request đồng thời: Spring Modulith, Idempotency-Key, optimistic locking, Keycloak, attack log đầu tiên. Kết thúc bằng tag v1-monolith.",
    prereq: "Yêu cầu: tag v0-design. Chưa tối ưu hiệu năng ở giai đoạn này dù thấy chậm.",
    weeks: flashsaleGd1,
  },
  {
    id: "fs-gd2",
    field: "flashsale",
    label: "Giai đoạn 2",
    icon: "⚡",
    name: "Chịu tải flash sale (tuần 7–10)",
    durationWeeks: 4,
    desc: "10.000 request/phút với p99 < 300 ms mà vẫn 0 oversell: đo baseline, profiling, Redis Lua, token hàng chờ, rate limit, virtual threads — mỗi thay đổi một mốc trong report. Kết thúc bằng tag v2-perf.",
    prereq: "Yêu cầu: tag v1-monolith và baseline-v1. Không đổi gì khi chưa có số đo trước.",
    weeks: flashsaleGd2,
  },
  {
    id: "fs-gd3",
    field: "flashsale",
    label: "Giai đoạn 3",
    icon: "📨",
    name: "Event-driven và tách service (tuần 11–15)",
    durationWeeks: 5,
    desc: "Đặt hàng → thanh toán → xác nhận kho chạy bất đồng bộ qua Kafka, tự bù khi lỗi; outbox, saga, consumer idempotent, DLQ; order và payment thành hai service. Kết thúc bằng tag v3-events.",
    prereq: "Yêu cầu: tag v2-perf. Luồng event phải chạy đúng trong monolith trước khi tách service.",
    weeks: flashsaleGd3,
  },
  {
    id: "fs-gd4",
    field: "flashsale",
    label: "Giai đoạn 4",
    icon: "🚀",
    name: "Production-grade (tuần 16–19)",
    durationWeeks: 4,
    desc: "Chạy trên Kubernetes với CI/CD ký image, quan sát theo SLO, resilience và chaos có kiểm chứng; postmortem cho một sự cố tự tạo. Kết thúc bằng tag v4-prod.",
    prereq: "Yêu cầu: tag v3-events. Tuần 19 rơi vào Tết 2027 — dự phòng 1–2 tuần theo kế hoạch trong tài liệu giai đoạn 4.",
    weeks: flashsaleGd4,
  },
  {
    id: "fs-gd5",
    field: "flashsale",
    label: "Giai đoạn 5",
    icon: "🏛️",
    name: "Góc nhìn Solution Architect (tuần 20–24)",
    durationWeeks: 5,
    desc: "Biến dự án thành portfolio kiến trúc: SAD arc42, threat model đầy đủ, TCO ba phương án (ADR-008), Well-Architected, GraalVM native và một bài trình bày công khai. Kết thúc bằng tag v5-sa.",
    prereq: "Yêu cầu: tag v4-prod. Viết SAD trước vì mọi việc sau đều bổ sung vào nó.",
    weeks: flashsaleGd5,
  },
];

export function getTrack(id) {
  return tracks.find((t) => t.id === id);
}

// Giữ cho tương thích cũ: mặc định là lộ trình CKAD.
export const roadmap = tracks[0].weeks;
