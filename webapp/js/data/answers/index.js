// Đáp án mẫu của câu tự kiểm: mỗi track và mỗi roadmap một tệp. Dùng bởi lib/review-app.js.

import lessonK8sbook from "./lesson-k8sbook.js";
import lessonCkadbook from "./lesson-ckadbook.js";
import lessonCkabook from "./lesson-ckabook.js";
import lessonCksbook from "./lesson-cksbook.js";
import lessonKuar from "./lesson-kuar.js";
import lessonSysprog from "./lesson-sysprog.js";
import lessonSpringsec from "./lesson-springsec.js";
import lessonModconc from "./lesson-modconc.js";
import lessonDdia from "./lesson-ddia.js";
import lessonPg from "./lesson-pg.js";
import lessonModernJava from "./lesson-modern-java.js";
import lessonEj from "./lesson-ej.js";
import lessonKafka from "./lesson-kafka.js";
import lessonSpringStart from "./lesson-spring-start.js";
import lessonWgjd from "./lesson-wgjd.js";
import lessonUh from "./lesson-uh.js";
import lessonJcip from "./lesson-jcip.js";
import lessonOcnj from "./lesson-ocnj.js";
import lessonJpa from "./lesson-jpa.js";
import lessonDdd from "./lesson-ddd.js";
import lessonSaspring from "./lesson-sa-spring.js";
import lessonCnspring from "./lesson-cloud-native-spring.js";
import lessonDevops from "./lesson-devops.js";
import lessonAieng from "./lesson-ai-engineering.js";
import goalCkad from "./goal-ckad.js";
import goalCka from "./goal-cka.js";
import goalCks from "./goal-cks.js";
import goalJava from "./goal-java.js";
import goalSpring from "./goal-spring.js";
import goalData from "./goal-data.js";
import goalConcurrency from "./goal-concurrency.js";
import goalJvm from "./goal-jvm.js";
import goalJpa from "./goal-jpa.js";
import goalSpringsec from "./goal-springsec.js";
import goalPostgres from "./goal-postgres.js";
import goalKafka from "./goal-kafka.js";
import goalSysprog from "./goal-sysprog.js";
import goalDevops from "./goal-devops.js";
import goalArchitecture from "./goal-architecture.js";
import goalAi from "./goal-ai.js";
import goalCloudspring from "./goal-cloudspring.js";

// Khoá: id mục bài học.
export const LESSON_ANSWERS = {
  ...lessonK8sbook,
  ...lessonCkadbook,
  ...lessonCkabook,
  ...lessonCksbook,
  ...lessonKuar,
  ...lessonSysprog,
  ...lessonSpringsec,
  ...lessonModconc,
  ...lessonDdia,
  ...lessonPg,
  ...lessonModernJava,
  ...lessonEj,
  ...lessonKafka,
  ...lessonSpringStart,
  ...lessonWgjd,
  ...lessonUh,
  ...lessonJcip,
  ...lessonOcnj,
  ...lessonJpa,
  ...lessonDdd,
  ...lessonSaspring,
  ...lessonCnspring,
  ...lessonDevops,
  ...lessonAieng,
};

// Khoá: khoá nút roadmap (goalId/nodeId).
export const GOAL_ANSWERS = {
  ...goalCkad,
  ...goalCka,
  ...goalCks,
  ...goalJava,
  ...goalSpring,
  ...goalData,
  ...goalConcurrency,
  ...goalJvm,
  ...goalJpa,
  ...goalSpringsec,
  ...goalPostgres,
  ...goalKafka,
  ...goalSysprog,
  ...goalDevops,
  ...goalArchitecture,
  ...goalAi,
  ...goalCloudspring,
};
