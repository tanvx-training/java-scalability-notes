// Lớp truy cập dữ liệu học tập theo lĩnh vực.
//
// Bản ghi Kubernetes cũ KHÔNG khai `field` — mặc định "kubernetes" ở đây.
// Nhờ vậy 194 bản ghi hiện có không phải sửa và tiến độ localStorage an toàn.

import { DEFAULT_FIELD, isField } from "./fields.js";
import { DOMAINS, TOPICS } from "./meta.js";
import { docs } from "./docs-index.js";
import { tracks } from "./roadmap.js";
import { flashcards } from "./kubernetes/flashcards.js";
import { sysprogFlashcards } from "./sysprog/flashcards.js";
import { questions } from "./kubernetes/questions.js";
import { sysprogQuestionsPart1 } from "./sysprog/questions-part1.js";
import { sysprogQuestionsPart2 } from "./sysprog/questions-part2.js";
import { seniorJavaMatrix } from "./senior-java/matrix.js";
import { jpaInterview } from "./jpa/interview.js";
import { jcipInterview } from "./jcip/interview.js";
import { ocnjInterview } from "./ocnj/interview.js";
import { javaInterview } from "./java/interview.js";
import { modernJavaInterview } from "./modern-java/interview.js";
import { wgjdInterview } from "./wgjd/interview.js";
import { ddiaInterview } from "./ddia/interview.js";
import { pgInternalsInterview } from "./pg-internals/interview.js";
import { underHoodInterview } from "./under-hood/interview.js";
import { kafkaInterview } from "./kafka/interview.js";
import { modernConcurrencyInterview } from "./modern-concurrency/interview.js";
import { springStartInterview } from "./spring-start/interview.js";
import { springSecurityInterview } from "./spring-security/interview.js";
import { effectiveJavaInterview } from "./effective-java/interview.js";
import { sysprogInterview } from "./sysprog/interview.js";
import { aiEngineeringInterview } from "./ai-engineering/interview.js";
import { aiEngineeringFlashcards } from "./ai-engineering/flashcards.js";
import { aiEngineeringQuestions } from "./ai-engineering/questions.js";
import { devopsInterview } from "./devops/interview.js";
import { devopsFlashcards } from "./devops/flashcards.js";
import { devopsQuestions } from "./devops/questions.js";
import { cloudNativeSpringInterview } from "./cloud-native-spring/interview.js";
import { cloudNativeSpringFlashcards } from "./cloud-native-spring/flashcards.js";
import { cloudNativeSpringQuestions } from "./cloud-native-spring/questions.js";
import { saSpringInterview } from "./sa-spring/interview.js";
import { saSpringFlashcards } from "./sa-spring/flashcards.js";
import { saSpringQuestions } from "./sa-spring/questions.js";
import { dddInterview } from "./ddd/interview.js";
import { dddFlashcards } from "./ddd/flashcards.js";
import { dddQuestions } from "./ddd/questions.js";

export const allDocs = docs;
export const allTracks = tracks;
export const allFlashcards = [...flashcards, ...sysprogFlashcards, ...aiEngineeringFlashcards, ...devopsFlashcards, ...cloudNativeSpringFlashcards, ...saSpringFlashcards, ...dddFlashcards];
export const allQuestions = [...questions, ...sysprogQuestionsPart1, ...sysprogQuestionsPart2, ...aiEngineeringQuestions, ...devopsQuestions, ...cloudNativeSpringQuestions, ...saSpringQuestions, ...dddQuestions];
export const allMatrices = [seniorJavaMatrix];
export const allInterviews = [...jpaInterview, ...jcipInterview, ...ocnjInterview, ...javaInterview, ...modernJavaInterview, ...effectiveJavaInterview, ...wgjdInterview, ...underHoodInterview, ...ddiaInterview, ...pgInternalsInterview, ...kafkaInterview, ...modernConcurrencyInterview, ...springStartInterview, ...springSecurityInterview, ...sysprogInterview, ...aiEngineeringInterview, ...devopsInterview, ...cloudNativeSpringInterview, ...saSpringInterview, ...dddInterview];

export function fieldOfRecord(rec) {
  const f = rec?.field;
  return isField(f) ? f : DEFAULT_FIELD;
}

const by = (arr) => (fieldId) => arr.filter((r) => fieldOfRecord(r) === fieldId);

export const getDocs = by(allDocs);
export const getTracks = by(allTracks);
export const getFlashcards = by(allFlashcards);
export const getQuestions = by(allQuestions);
export const getMatrices = by(allMatrices);
export const getInterviews = by(allInterviews);

export const getDomains = (fieldId) =>
  Object.entries(DOMAINS).filter(([, d]) => d.field === fieldId);

export const getTopics = (fieldId) =>
  Object.entries(TOPICS).filter(([, t]) => t.field === fieldId);

export function fieldOfDoc(docId) {
  const d = allDocs.find((x) => x.id === docId);
  return d ? fieldOfRecord(d) : null;
}

export function fieldOfTrack(trackId) {
  const t = allTracks.find((x) => x.id === trackId);
  return t ? fieldOfRecord(t) : null;
}

// Suy lĩnh vực từ id module của ma trận — dùng cho deep-link #/tracker/<id>,
// đối xứng fieldOfTrack(). Không có nó, mở #/tracker/sj-m4 khi đang đứng ở
// lĩnh vực khác sẽ bị moduleAllowed() đá về bảng điều khiển.
export function fieldOfMatrixModule(moduleId) {
  for (const m of allMatrices) {
    if (m.modules.some((x) => x.id === moduleId)) return fieldOfRecord(m);
  }
  return null;
}
