// Thư viện tài liệu — gộp từ js/data/<lĩnh vực>/docs.js.
// Mỗi lĩnh vực tự quản danh mục của mình; tệp này chỉ nối lại theo thứ tự cố định
// (thứ tự giữa các lĩnh vực không ảnh hưởng gì — mọi view lọc theo field).
// Thêm lĩnh vực mới: tạo js/data/<id>/docs.js rồi thêm một dòng import ở đây.

import { docs as kubernetes } from "./kubernetes/docs.js";
import { docs as java } from "./java/docs.js";
import { docs as sysprog } from "./sysprog/docs.js";
import { docs as springSecurity } from "./spring-security/docs.js";
import { docs as seniorJava } from "./senior-java/docs.js";
import { docs as modernConcurrency } from "./modern-concurrency/docs.js";
import { docs as ddia } from "./ddia/docs.js";
import { docs as pgInternals } from "./pg-internals/docs.js";
import { docs as modernJava } from "./modern-java/docs.js";
import { docs as kafka } from "./kafka/docs.js";
import { docs as springStart } from "./spring-start/docs.js";
import { docs as wgjd } from "./wgjd/docs.js";
import { docs as underHood } from "./under-hood/docs.js";
import { docs as jcip } from "./jcip/docs.js";
import { docs as ocnj } from "./ocnj/docs.js";
import { docs as jpa } from "./jpa/docs.js";
import { docs as effectiveJava } from "./effective-java/docs.js";
import { docs as cloudNativeSpring } from "./cloud-native-spring/docs.js";
import { docs as devops } from "./devops/docs.js";
import { docs as ddd } from "./ddd/docs.js";
import { docs as saSpring } from "./sa-spring/docs.js";
import { docs as aiEngineering } from "./ai-engineering/docs.js";
import { docs as flashsale } from "./flashsale/docs.js";

export const docs = [
  ...kubernetes,
  ...java,
  ...sysprog,
  ...springSecurity,
  ...seniorJava,
  ...modernConcurrency,
  ...ddia,
  ...pgInternals,
  ...modernJava,
  ...kafka,
  ...springStart,
  ...wgjd,
  ...underHood,
  ...jcip,
  ...ocnj,
  ...jpa,
  ...effectiveJava,
  ...cloudNativeSpring,
  ...devops,
  ...ddd,
  ...saSpring,
  ...aiEngineering,
  ...flashsale,
];
