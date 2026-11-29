// Chặng d3 — Quan sát và bảo trì. d07 đầy đủ, d08 còn khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  // ───────────────────────────── d07 ─────────────────────────────
  {
    id: "d07",
    stage: "st-d3",
    title: "API deprecation: tìm, đọc cảnh báo, sửa manifest cũ",
    durationMin: 80,
    domain: "observability",
    competencies: ["ob-deprecation"],
    requires: ["d06"],
    status: "published",
    pieces: [],
    goals: [
      "Đọc lỗi `no matches for kind … in version …` của một bộ manifest cũ và dùng `kubectl api-resources`, `kubectl api-versions`, `kubectl explain --recursive` để tìm phiên bản và cấu trúc hiện hành trên cluster 1.37.",
      "Cài plugin `kubectl-convert` đúng bản, đúng kiến trúc, có kiểm sha256; biết nó nâng được tệp nào, hỏng ở tệp nào và để lại gì phải sửa tay.",
      "Sửa tay một manifest mà convert không đọc được (HPA `autoscaling/v2beta2`, kể cả `scaleTargetRef`), bỏ `replicas` khi có HPA, và chứng minh tệp khớp cluster bằng `kubectl diff -f`.",
      "Đọc cảnh báo deprecation mà API server gửi khi dùng một version deprecated của CRD, rồi chuyển object sang version hiện hành.",
    ],
    skills: [
      { skill: "k-api-versions", level: "Gõ được không tra" },
      { skill: "k-explain-api", level: "Gõ được không tra" },
      { skill: "k-kubectl-convert", level: "Làm được có tra docs" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Phiên bản API có vòng đời, và luật gỡ có số.** Một kind ra đời ở \`v1alpha1\`, lên \`v1beta1\`, rồi ổn định ở \`v1\`. Chính sách deprecation của Kubernetes ([Deprecation Policy](https://kubernetes.io/docs/reference/using-api/deprecation-policy/)) nói rõ mỗi bậc được giữ bao lâu:

| Bậc | Bị gỡ khi nào | Giống Java ở chỗ |
|---|---|---|
| alpha | bất kỳ bản nào, không cần báo trước | API \`jdk.internal.*\`: dùng là chịu |
| beta | deprecated rồi vẫn được phục vụ ít nhất 9 tháng hay 3 minor release (lấy mốc dài hơn), sau đó ngừng phục vụ | \`@Deprecated(forRemoval = true)\`: javac in cảnh báo *removal*, một bản JDK sau đó gỡ thật (như Nashorn: deprecated for removal ở JDK 11, gỡ ở JDK 15) |
| GA (\`v1\`) | không gỡ trong cả major version 1 (có thể bị đánh dấu deprecated) | \`@Deprecated\` không có \`forRemoval\`: kêu nhưng không mất (như \`java.util.Date\` vẫn còn) |

Sáu tệp trong \`~/ckad/d07/legacy/\` đi đúng con đường đó: Deployment \`extensions/v1beta1\` ngừng phục vụ từ 1.16, Ingress \`extensions/v1beta1\` từ 1.22, CronJob \`batch/v1beta1\` và PDB \`policy/v1beta1\` từ 1.25, HPA \`autoscaling/v2beta2\` từ 1.26 (theo [Deprecated API Migration Guide](https://kubernetes.io/docs/reference/using-api/deprecation-guide/)). Cluster 1.37 của lab không còn phục vụ bản nào trong số đó, nên \`kubectl apply -f legacy/\` tạo được đúng một object (Service \`v1\`) và báo năm lỗi \\\`resource mapping not found … no matches for kind "Deployment" in version "extensions/v1beta1"\\\` (đo). Lỗi này sinh ở **kubectl**, trước khi gửi request: kubectl hỏi discovery (\`/apis\`) xem group/version đó có kind ấy không, không có thì dừng. Khác hẳn một bản **deprecated nhưng còn phục vụ**: request tới được server, object được tạo, kèm một dòng \`Warning:\`.

**Một object, nhiều phiên bản, một bản lưu.** API server phục vụ cùng một object ở mọi phiên bản còn served và chuyển đổi khi đọc/ghi; trong etcd nó chỉ được lưu ở **một** phiên bản (storage version). Đo trên HPA \`legacy-web\` của buổi này: \`k get --raw /apis/autoscaling/v1/namespaces/ckad/horizontalpodautoscalers/legacy-web\` trả \`apiVersion: autoscaling/v1\` với \`targetCPUUtilizationPercentage: 80\`, còn \`k get hpa\` trả \`autoscaling/v2\` với \`metrics: [{type: Resource, …averageUtilization: 80}]\`: cùng một object, hai cách nhìn. Với CRD bạn thấy được bản lưu: \`status.storedVersions\` của \`notices.ckad.devprep.io\` là \`["v1"]\` dù Notice \`welcome\` được tạo bằng \`v1alpha1\` (đo). Giống một bảng trong database có hai REST controller \`/api/v1/notices\` và \`/api/v2/notices\` đọc cùng một repository: đổi controller không đổi dữ liệu.

Hệ quả cho việc sửa: **ngừng phục vụ một phiên bản không làm mất object** (object đã lưu vẫn đọc được qua bản mới), thứ hỏng là **tệp YAML** trong Git, Helm chart, CI vẫn ghi bản cũ. Vì vậy bạn sửa manifest và apply lại, không "migrate" cluster.

**Cảnh báo deprecation đến từ server, kubectl chỉ in ra.** Khi request dùng một phiên bản deprecated, API server gắn header HTTP \`Warning: 299 - "<nội dung>"\` vào response (đo bằng \`-v=8\`); kubectl in nó ra stderr thành dòng \`Warning: …\`, client-go, fabric8 hay bất kỳ client nào khác đều nhận cùng header. Với kind có sẵn, nội dung do API server biết (bảng deprecation của nó); với CRD, nội dung là trường \`deprecationWarning\` của version đó. Vì cảnh báo là của server nên nó hiện ở mọi verb, cả \`get\` (đo: \`k get notices.v1alpha1.ckad.devprep.io welcome\` cũng in cảnh báo). Không có gì ở phía kubectl để tắt hay bật "bảng deprecation"; muốn CI đỏ khi có cảnh báo thì \`--warnings-as-errors\` (đo: \`error: 1 warning received\`, mã thoát 1). Khác Java ở thời điểm: \`@Deprecated\` được javac đọc lúc biên dịch, còn cảnh báo của Kubernetes chỉ tới lúc chạy, khi request thật gặp server; giống hơn với header \`Deprecation\` (RFC 9745) và \`Sunset\` (RFC 8594) mà một REST API trả cho client. Cảnh báo không chỉ về \`apiVersion\`: tạo Ingress còn annotation \`kubernetes.io/ingress.class\` cũng nhận \`Warning: annotation "kubernetes.io/ingress.class" is deprecated, please use 'spec.ingressClassName' instead\` (đo).

**\`kubectl convert\` làm được gì, đo trên 1.37.2.** \`kubectl-convert\` là plugin riêng (tệp \`kubectl-convert\` trong PATH, kubectl gọi khi bạn gõ \`kubectl convert\`). Nó không hỏi cluster: nó giải mã tệp bằng scheme biên dịch sẵn trong binary, chạy **defaulting của phiên bản cũ**, rồi in ra phiên bản mới nhất nó biết.

| Tệp trong \`legacy/\` | Kết quả của \`kubectl convert -f\` | Còn phải sửa tay |
|---|---|---|
| \`deployment.yaml\` (\`extensions/v1beta1\`, không có selector) | \`apps/v1\`, **có** \`selector.matchLabels: {app: legacy-web}\` lấy từ nhãn template | \`revisionHistoryLimit\` và \`progressDeadlineSeconds\` bằng \`2147483647\` (default của \`extensions/v1beta1\`: giữ mọi ReplicaSet, không bao giờ báo rollout kẹt), \`maxSurge\`/\`maxUnavailable\` \`1\`, \`replicas: 1\` |
| \`ingress.yaml\` (\`extensions/v1beta1\`) | \`networking.k8s.io/v1\`, \`backend.service.name/port.number\`, \`pathType: ImplementationSpecific\` | annotation \`kubernetes.io/ingress.class\` vẫn còn; đề đòi \`ingressClassName: nginx\` và \`pathType: Prefix\` |
| \`cronjob.yaml\` (\`batch/v1beta1\`) | \`batch/v1\`, thêm các default (\`concurrencyPolicy: Allow\`, \`successfulJobsHistoryLimit: 3\`…) | không |
| \`pdb.yaml\` (\`policy/v1beta1\`) | \`policy/v1\` | không (khối \`status\` bỏ cũng được) |
| \`hpa.yaml\` (\`autoscaling/v2beta2\`) | lỗi \\\`no kind "HorizontalPodAutoscaler" is registered for version "autoscaling/v2beta2" in scheme "pkg/api/legacyscheme/scheme.go:30"\\\` | **viết lại tay** sang \`autoscaling/v2\`, kể cả \`scaleTargetRef.apiVersion\` |
| \`service.yaml\` (\`v1\`) | \`v1\` với các default (\`sessionAffinity\`, \`internalTrafficPolicy\`…) | không |

Ba điều rút ra. Một: convert chỉ đổi \`apiVersion\` của **object**, không đổi chuỗi \`apiVersion\` nằm **bên trong** spec: \`scaleTargetRef.apiVersion: extensions/v1beta1\` của HPA vẫn y nguyên, và HPA như thế báo \`AbleToScale False FailedGetScale … no matches for kind "Deployment" in group "extensions"\` (đo). Hai: \`kubectl convert -f legacy/\` (cả thư mục) gặp \`hpa.yaml\` là dừng, không in gì cho năm tệp còn lại (đo, mã 1): convert từng tệp. Ba: output là kết quả của defaulting, không phải thứ bạn sẽ viết; đọc nó trước khi apply.

**HPA và \`replicas\`.** HPA sở hữu \`spec.replicas\` của Deployment. Trong một lần đo, HPA nâng \`legacy-web\` lên 2 ngay sau khi tạo vì CPU lúc container khởi động vượt 80% của 10m (\`SuccessfulRescale New size: 2\`); lần khác nó giữ 1. Tệp còn ghi \`replicas: 1\` thì mỗi lần \`apply\` kéo về 1 và \`kubectl diff -f\` thấy khác (đo: \`- replicas: 2 / + replicas: 1\`). [Trang HPA của kubernetes.io](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/#migrating-deployments-and-statefulsets-to-horizontal-autoscaling) dặn bỏ \`spec.replicas\` khỏi manifest khi đã có HPA; verify đòi đúng như vậy.

**ingress-nginx dễ dãi hơn đề.** Đo với controller của CKA s29: Ingress chỉ có annotation (không \`ingressClassName\`) vẫn được phục vụ; \`pathType: ImplementationSpecific\` với \`/\` chạy như tiền tố; backend \`port.number: 8080\` (cổng của container, không phải của Service) vẫn trả 200 vì controller tự dò theo \`targetPort\`; chỉ cổng không có thật (\`8081\`) mới ra 503. Controller khác không hứa những điều đó, và đề chấm theo trường của object: verify đòi \`ingressClassName: nginx\`, \`pathType: Prefix\` và cổng của Service (\`80\` hay tên \`http\`).`,
    refs: [
      { label: "CKAD Study Guide, chương 13 (API Deprecations)", href: "#/docs/ckadbook-13" },
      { label: "CKAD Study Guide, chương 16 (CustomResourceDefinitions)", href: "#/docs/ckadbook-16" },
      { label: "Bài lộ trình CKAD: API deprecations — kubectl api-resources, kubectl explain", href: "#/roadmap/ckad/w5-8" },
      { label: "Bài lộ trình CKAD: CRD & Operators", href: "#/roadmap/ckad/w7-6" },
      { label: "CKA s29: Ingress controller và Ingress", href: "#/practice/cka/s29" },
      {
        label: "kubernetes.io: Deprecated API Migration Guide",
        href: "https://kubernetes.io/docs/reference/using-api/deprecation-guide/",
      },
      {
        label: "kubernetes.io: Kubernetes Deprecation Policy",
        href: "https://kubernetes.io/docs/reference/using-api/deprecation-policy/",
      },
      {
        label: "kubernetes.io: Install kubectl convert plugin (Linux)",
        href: "https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/#install-kubectl-convert-plugin",
      },
      {
        label: "kubernetes.io: Versions in CustomResourceDefinitions",
        href: "https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definition-versioning/",
      },
      {
        label: "kubernetes.io: HPA — Migrating Deployments to horizontal autoscaling",
        href: "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/#migrating-deployments-and-statefulsets-to-horizontal-autoscaling",
      },
    ],
    stateIn: "Đầu ra d06 (`./labs/lab verify ckad d06` đạt 5/5): namespace `ckad` có object của d01–d06 (`hello`, `web-*`, `api-*`, release `ckad-web`, `dev-kz-web`…); ingress-nginx của CKA s29 chạy trên cka-cp (IngressClass `nginx`, Service NodePort 30080, `externalTrafficPolicy: Cluster`). Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d06`. Rồi `./labs/lab begin ckad d07`: verify d06 kiểm đầu vào; `setup.sh` kiểm image agnhost 2.67.0 trên cka-w1, cka-w2 (đã có từ d05), chép đề vào `~/ckad/d07/legacy/` (sáu manifest dùng API đã bị gỡ) và `~/ckad/d07/notice-old.yaml`, tạo CRD `notices.ckad.devprep.io` (`v1alpha1` served và deprecated, `v1` served và storage), tạo `~/drills/d07` và xoá `~/drills/d07/answers.env` của lần trước. `begin` lần hai chỉ chép lại đề và đưa CRD về đúng đề, không đụng `fixed/`, object `legacy-web`/`legacy-report`, Notice hay `kubectl-convert` (nhưng xoá `answers.env`: ghi lại hai đáp án). Object của d01–d06 giữ nguyên (đo `free -m` trong buổi: cka-w2 còn ít nhất 526 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì). Buổi cần mạng từ cka-cp tới `dl.k8s.io`.",
    stateOut: "Namespace `ckad` có thêm Deployment `legacy-web` (agnhost 2.67.0, 1–2 Pod theo HPA), Service, Ingress (`legacy.ckad.local`, class `nginx`), PodDisruptionBudget và HorizontalPodAutoscaler cùng tên `legacy-web`, CronJob `legacy-report` (`suspend: true`), tất cả ở API hiện hành; CRD `notices.ckad.devprep.io` với Notice `welcome` áp lần cuối bằng `v1`; `/usr/local/bin/kubectl-convert` (v1.37.2 linux/arm64) trên cka-cp; `~/ckad/d07/fixed/` khớp cluster; `NOT_SERVED` và `DEPRECATION_WARNING` trong `~/drills/d07/answers.env`; sha256 của sáu tệp đề ở `/root/.lab/ckad-d07/legacy.sha256`. PDB `legacy-web` (`minAvailable: 1`) khi HPA giữ 1 replica cho 0 disruption: `kubectl drain` node đang chạy Pod `legacy-web` bị chặn eviction cho tới khi có 2 replica hay PDB được nới. Object của d01–d06 không đổi.",
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d07` (verify d06 phải đạt 5/5). Trên cka-cp: `cd ~/ckad/d07 && head -3 legacy/*.yaml`, rồi `k apply -f legacy/` và đọc từng dòng lỗi: object nào được tạo, object nào không, vì sao. Bước đọc này không để lại dấu vết riêng nên verify không chấm (Service `v1` được tạo là bình thường).",
      },
      {
        id: "t2",
        text: "Với mỗi kind trong `legacy/`, tìm phiên bản cluster đang phục vụ: `k api-resources | grep …`, `k api-versions`, và `k explain ingress.spec.rules.http.paths --recursive` (cấu trúc backend mới, `pathType`). Ghi `NOT_SERVED=<các apiVersion ở dòng đầu của các tệp trong legacy/ mà cluster không phục vụ, cách nhau bằng dấu phẩy>` vào `~/drills/d07/answers.env` (chỉ `apiVersion` của object, không tính chuỗi `apiVersion` bên trong spec). Không sửa hay xoá tệp trong `legacy/`: verify tính đáp án từ đúng sáu tệp đề.",
      },
      {
        id: "t3",
        text: "Cài plugin `kubectl-convert` trên cka-cp theo trang kubernetes.io (Install kubectl convert plugin), nhưng lấy **đúng bản** của `kubectl version --client` và kiến trúc **arm64** (`uname -m` là `aarch64`): tải binary và tệp `.sha256` từ `https://dl.k8s.io/release/<bản>/bin/linux/arm64/`, kiểm bằng `sha256sum --check`, cài vào `/usr/local/bin` (hay thư mục khác trong PATH của `ubuntu`). Kiểm `kubectl convert --help`. Đề CKAD có thể bắt cài plugin này: tập cho thuộc ba lệnh tải, kiểm, cài.",
      },
      {
        id: "t4",
        text: "`mkdir -p ~/ckad/d07/fixed`. Chạy `kubectl convert -f legacy/` một lần cho cả thư mục và đọc kết quả, rồi convert **từng tệp** vào `fixed/<tên>.yaml`. Tệp nào convert không đọc được? Với tệp ra được, đọc output (đừng apply mù): convert thêm những trường nào, để nguyên những gì của bản cũ?",
      },
      {
        id: "t5",
        text: "Sửa tay `fixed/` cho đúng đề. Deployment: không ghi `replicas` (HPA quản lý), không giữ `revisionHistoryLimit`/`progressDeadlineSeconds` `2147483647` của bản cũ (để default `apps/v1`: 10 và 600). Ingress: `ingressClassName: nginx` thay annotation `kubernetes.io/ingress.class` (xoá annotation), path `/` với `pathType: Prefix`, backend Service `legacy-web` cổng của Service (80). HPA: viết lại tay sang `autoscaling/v2`, giữ 1–2 replica và CPU 80%. **Tình huống hỏng:** nếu chỉ đổi dòng `apiVersion` đầu tệp HPA, `k -n ckad describe hpa legacy-web` sau khi apply báo gì ở `Conditions`, và phải sửa thêm dòng nào?",
      },
      {
        id: "t6",
        text: "`k apply -f fixed/`, chờ `deploy/legacy-web` Ready, rồi `k diff -f fixed/; echo $?` phải in `0`. Gọi Ingress từ cka-cp: `w1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type==\"InternalIP\")].address}'); curl -s -H 'Host: legacy.ckad.local' http://$w1:30080/` phải trả tên một Pod `legacy-web-…`. Xem `k -n ckad get hpa,pdb legacy-web`: HPA đang giữ mấy replica?",
      },
      {
        id: "t7",
        text: "`k apply -f notice-old.yaml` **trước** (verify đòi dấu vết ghi bằng `v1alpha1` trong `managedFields`) và đọc dòng `Warning:`. Ghi `DEPRECATION_WARNING=<nội dung cảnh báo, không cần chữ Warning:>` vào `~/drills/d07/answers.env`. Xem CRD: `k get crd notices.ckad.devprep.io -o yaml` (versions, `deprecated`, `storage`, `status.storedVersions`). Chép `notice-old.yaml` thành `~/ckad/d07/notice.yaml` dùng `ckad.devprep.io/v1` (spec giữ nguyên) và `k apply -f notice.yaml`: còn cảnh báo không? Đọc `last-applied-configuration` của `welcome`.",
      },
      { id: "t8", text: "Trên Mac: `./labs/lab verify ckad d07` phải đạt 6/6." },
    ],
    hints: [
      "`no matches for kind \"X\" in version \"g/v\"` nghĩa là cluster không phục vụ `g/v` (hay không có kind X trong đó). `k api-resources | grep -i <kind>` cho phiên bản hiện hành; Migration Guide trên kubernetes.io cho biết đổi gì ngoài `apiVersion`.",
      "`k explain <kind>.<đường dẫn> --recursive` in cây trường của phiên bản ưu tiên; thêm `--api-version=g/v` để xem phiên bản khác còn phục vụ. `explain` không biết phiên bản đã bị gỡ.",
      "`kubectl --request-timeout=15s convert …` báo `flags cannot be placed before plugin name` (đo): cờ toàn cục của kubectl phải đứng sau tên plugin, hay dùng thẳng `kubectl-convert`.",
      "Convert cả thư mục mà một tệp lỗi thì không ra gì cho các tệp khác: dùng vòng `for f in …; do kubectl convert -f legacy/$f.yaml > fixed/$f.yaml; done`.",
      "HPA `autoscaling/v2` có cùng `spec.metrics` như `v2beta2`: chỉ cần đổi `apiVersion` của object và của `scaleTargetRef` (sang `apps/v1`).",
      "`k diff -f fixed/` trả 1 khi cluster khác tệp (không phải lỗi), 0 khi khớp, lớn hơn 1 khi lỗi thật. Còn `replicas: 1` trong tệp mà HPA đã nâng lên 2 thì luôn ra 1.",
      "Notice tạo thẳng bằng bản `v1` thì không còn cách nào thêm dấu vết `v1alpha1` vào nó: `k -n ckad delete notice welcome`, rồi `k apply -f notice-old.yaml` và `k apply -f notice.yaml`.",
      "Dòng `Warning:` in ra stderr: `k apply -f notice-old.yaml 2>&1 | sed -n 's/^Warning: //p'` lấy đúng nội dung. Nội dung đó cũng là trường `deprecationWarning` của version `v1alpha1` trong CRD.",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, ingress-nginx của CKA s29 với NodePort 30080, sau \`begin ckad d07\`); tên Pod và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d07\`, với \`alias k=kubectl\`.

**1. Đọc lỗi**

\`\`\`bash
k apply -f legacy/
# service/legacy-web created
# resource mapping not found for name: "legacy-report" namespace: "ckad" from "legacy/cronjob.yaml": no matches for kind "CronJob" in version "batch/v1beta1"
# ensure CRDs are installed first
# resource mapping not found for name: "legacy-web" namespace: "ckad" from "legacy/deployment.yaml": no matches for kind "Deployment" in version "extensions/v1beta1"
# ensure CRDs are installed first
# resource mapping not found for name: "legacy-web" namespace: "ckad" from "legacy/hpa.yaml": no matches for kind "HorizontalPodAutoscaler" in version "autoscaling/v2beta2"
# ensure CRDs are installed first
# resource mapping not found for name: "legacy-web" namespace: "ckad" from "legacy/ingress.yaml": no matches for kind "Ingress" in version "extensions/v1beta1"
# ensure CRDs are installed first
# resource mapping not found for name: "legacy-web" namespace: "ckad" from "legacy/pdb.yaml": no matches for kind "PodDisruptionBudget" in version "policy/v1beta1"
# ensure CRDs are installed first
\`\`\`

"ensure CRDs are installed first" là gợi ý chung của kubectl cho mọi kind lạ, ở đây không liên quan CRD: kind có sẵn, chỉ phiên bản không còn. Service \`v1\` vẫn được tạo; không sao, bản trong \`fixed/\` giống hệt.

**2. Tìm phiên bản hiện hành, ghi NOT_SERVED**

\`\`\`bash
k api-resources | grep -E '^(deployments|ingresses|cronjobs|poddisruptionbudgets|horizontalpodautoscalers) '
# deployments                         deploy                            apps/v1                             true         Deployment
# horizontalpodautoscalers            hpa                               autoscaling/v2                      true         HorizontalPodAutoscaler
# cronjobs                            cj                                batch/v1                            true         CronJob
# ingresses                           ing                               networking.k8s.io/v1                true         Ingress
# poddisruptionbudgets                pdb                               policy/v1                           true         PodDisruptionBudget
k api-versions | grep -E '^(apps|networking|batch|policy|autoscaling|extensions)'
# apps/v1
# autoscaling/v1
# autoscaling/v2
# batch/v1
# networking.k8s.io/v1
# policy.networking.k8s.io/v1alpha2
# policy/v1
grep -h '^apiVersion' legacy/*.yaml | sort -u
# apiVersion: autoscaling/v2beta2
# apiVersion: batch/v1beta1
# apiVersion: extensions/v1beta1
# apiVersion: policy/v1beta1
# apiVersion: v1
echo 'NOT_SERVED=autoscaling/v2beta2,batch/v1beta1,extensions/v1beta1,policy/v1beta1' >> ~/drills/d07/answers.env
k explain ingress.spec.rules.http.paths --recursive
# GROUP:      networking.k8s.io
# KIND:       Ingress
# VERSION:    v1
# …
# FIELDS:
#   backend	<IngressBackend> -required-
#     resource	<TypedLocalObjectReference>
#       apiGroup	<string>
#       kind	<string> -required-
#       name	<string> -required-
#     service	<IngressServiceBackend>
#       name	<string> -required-
#       port	<ServiceBackendPort>
#         name	<string>
#         number	<integer>
#   path	<string>
#   pathType	<string> -required-
#   enum: Exact, ImplementationSpecific, Prefix
\`\`\`

\`api-resources\` cho phiên bản **ưu tiên** của mỗi kind; \`api-versions\` cho **mọi** group/version đang phục vụ (\`autoscaling/v1\` và \`v2\` cùng có). Không lệnh nào nói phiên bản nào đã deprecated: thông tin đó chỉ tới dưới dạng cảnh báo khi bạn dùng nó, hay trong Migration Guide. \`explain\` (mặc định theo bản ưu tiên) cho cấu trúc mới: \`serviceName\`/\`servicePort\` thành \`service.name\`/\`service.port.number\`, và \`pathType\` bắt buộc.

**3. Cài kubectl-convert**

\`\`\`bash
kubectl version --client | head -1
# Client Version: v1.37.2
uname -m
# aarch64
curl -LO https://dl.k8s.io/release/v1.37.2/bin/linux/arm64/kubectl-convert
curl -LO https://dl.k8s.io/release/v1.37.2/bin/linux/arm64/kubectl-convert.sha256
echo "$(cat kubectl-convert.sha256)  kubectl-convert" | sha256sum --check
# kubectl-convert: OK
sudo install -o root -g root -m 0755 kubectl-convert /usr/local/bin/kubectl-convert
rm kubectl-convert kubectl-convert.sha256
kubectl plugin list 2>/dev/null
# The following compatible plugins are available:
#
# /usr/local/bin/kubectl-convert
\`\`\`

Binary nặng 59 MB (59 179 170 byte); lần đo đầu tải cả hai tệp mất 66 giây. Trang kubernetes.io dùng \`$(curl -L -s https://dl.k8s.io/release/stable.txt)\` (lúc đo là \`v1.37.3\`) và \`amd64\`; trên VM arm64 bản amd64 báo \`cannot execute binary file: Exec format error\` (đo). Lấy đúng bản của \`kubectl version --client\` và \`arm64\`.

**4. Convert từng tệp vào fixed/**

\`\`\`bash
mkdir -p fixed
kubectl convert -f legacy/                       # cả thư mục: một tệp lỗi là không ra gì
# error: unable to decode "legacy/hpa.yaml": no kind "HorizontalPodAutoscaler" is registered for version "autoscaling/v2beta2" in scheme "pkg/api/legacyscheme/scheme.go:30"
for f in deployment service ingress cronjob pdb; do kubectl convert -f legacy/$f.yaml > fixed/$f.yaml; done
kubectl convert -f legacy/hpa.yaml
# error: unable to decode "legacy/hpa.yaml": no kind "HorizontalPodAutoscaler" is registered for version "autoscaling/v2beta2" in scheme "pkg/api/legacyscheme/scheme.go:30"
grep -n 'selector\\|revisionHistoryLimit\\|progressDeadline\\|replicas\\|maxSurge\\|maxUnavailable' fixed/deployment.yaml
# 9:  progressDeadlineSeconds: 2147483647
# 10:  replicas: 1
# 11:  revisionHistoryLimit: 2147483647
# 12:  selector:
# 17:      maxSurge: 1
# 18:      maxUnavailable: 1
grep -n -A1 'annotations\\|pathType' fixed/ingress.yaml
# 4:  annotations:
# 5-    kubernetes.io/ingress.class: nginx
# --
# 19:        pathType: ImplementationSpecific
# 20-status:
\`\`\`

Selector có rồi (defaulting của \`extensions/v1beta1\` lấy từ nhãn template), nhưng cùng với nó là các default kỳ quặc của bản cũ.

**5. Sửa tay**

\`fixed/deployment.yaml\`: xoá ba dòng \`progressDeadlineSeconds\`, \`replicas\`, \`revisionHistoryLimit\` (cùng khối \`status: {}\` ở cuối nếu muốn). Sau khi apply, Deployment nhận default của \`apps/v1\`: \`revisionHistoryLimit: 10\`, \`progressDeadlineSeconds: 600\`.

\`fixed/ingress.yaml\` sau khi sửa (bỏ annotation, thêm \`ingressClassName\`, \`pathType: Prefix\`, bỏ \`status\`):

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: legacy-web
  namespace: ckad
spec:
  ingressClassName: nginx
  rules:
  - host: legacy.ckad.local
    http:
      paths:
      - backend:
          service:
            name: legacy-web
            port:
              number: 80
        path: /
        pathType: Prefix
\`\`\`

\`fixed/hpa.yaml\` viết tay từ \`legacy/hpa.yaml\`: đổi \`apiVersion\` của object **và** của \`scaleTargetRef\`.

\`\`\`yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: legacy-web
  namespace: ckad
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: legacy-web
  minReplicas: 1
  maxReplicas: 2
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 80
\`\`\`

\`spec.metrics\` của \`v2beta2\` và \`v2\` cùng cấu trúc, nên phần dưới chép nguyên. Tình huống hỏng (đo với một bản sao tên khác): chỉ đổi dòng \`apiVersion\` đầu tệp thì HPA tạo được nhưng không chạy:

\`\`\`bash
k -n ckad describe hpa x-legacy | sed -n '/Conditions/,$p'
# Conditions:
#   Type         Status  Reason          Message
#   ----         ------  ------          -------
#   AbleToScale  False   FailedGetScale  the HPA controller was unable to get the target's current scale: no matches for kind "Deployment" in group "extensions"
\`\`\`

**6. Apply, kiểm, gọi Ingress**

\`\`\`bash
k apply -f fixed/
# cronjob.batch/legacy-report created
# deployment.apps/legacy-web created
# horizontalpodautoscaler.autoscaling/legacy-web created
# ingress.networking.k8s.io/legacy-web created
# poddisruptionbudget.policy/legacy-web created
# service/legacy-web configured
k -n ckad rollout status deploy/legacy-web
# deployment "legacy-web" successfully rolled out
k diff -f fixed/; echo $?
# 0
w1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
curl -s -H 'Host: legacy.ckad.local' http://$w1:30080/; echo
# legacy-web-5fcf9c84f6-vvzvp
k -n ckad get hpa,pdb legacy-web
# NAME                                             REFERENCE               TARGETS        MINPODS   MAXPODS   REPLICAS   AGE
# horizontalpodautoscaler.autoscaling/legacy-web   Deployment/legacy-web   cpu: 10%/80%   1         2         1          33s
#
# NAME                                    MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE
# poddisruptionbudget.policy/legacy-web   1               N/A               0                     33s
\`\`\`

Service ghi \`configured\` vì nó đã được tạo ở bước 1 từ \`legacy/service.yaml\` (annotation \`last-applied-configuration\` đổi theo tệp mới). Ngay sau \`apply\`, curl trả 404 vì ingress-nginx chưa nạp lại cấu hình; khoảng một giây sau mới ra tên Pod (đo). Với 1 replica và \`minAvailable: 1\`, PDB cho phép 0 disruption: \`kubectl drain\` node chạy Pod này sẽ chờ tới khi HPA có 2 replica hay bạn nới PDB. \`apply\` lần hai in \`poddisruptionbudget.policy/legacy-web configured\` dù không đổi gì: kubectl luôn gửi một patch \`selector\` rỗng nghĩa cho PDB (đo: \`resourceVersion\` không đổi, \`diff\` vẫn 0). Cách khác cho cùng kết quả (đo: verify đạt, trừ dòng \`kubectl-convert\` khi không cài): viết tay cả sáu object, gộp nhiều object vào một tệp với \`---\`, ghi backend Ingress bằng tên cổng (\`port: {name: http}\`).

**7. Notice: đọc cảnh báo, sửa sang v1**

\`\`\`bash
k apply -f notice-old.yaml
# Warning: ckad.devprep.io/v1alpha1 Notice is deprecated and will be removed in the 2027-01 cluster upgrade; migrate to ckad.devprep.io/v1
# notice.ckad.devprep.io/welcome created
k get crd notices.ckad.devprep.io -o jsonpath='{range .spec.versions[*]}{.name} served={.served} storage={.storage} deprecated={.deprecated}{"\\n"}{end}{.status.storedVersions}{"\\n"}'
# v1alpha1 served=true storage=false deprecated=true
# v1 served=true storage=true deprecated=
# ["v1"]
echo 'DEPRECATION_WARNING=ckad.devprep.io/v1alpha1 Notice is deprecated and will be removed in the 2027-01 cluster upgrade; migrate to ckad.devprep.io/v1' >> ~/drills/d07/answers.env
sed 's#^apiVersion: ckad.devprep.io/v1alpha1$#apiVersion: ckad.devprep.io/v1#' notice-old.yaml > notice.yaml
k apply -f notice.yaml
# notice.ckad.devprep.io/welcome configured
k -n ckad get notice welcome -o jsonpath='{.metadata.annotations.kubectl\\.kubernetes\\.io/last-applied-configuration}'; echo
# {"apiVersion":"ckad.devprep.io/v1","kind":"Notice","metadata":{"annotations":{},"name":"welcome","namespace":"ckad"},"spec":{"audience":"developers","message":"Chào mừng tới d07"}}
k -n ckad get notice welcome -o json --show-managed-fields | python3 -c 'import json,sys; [print(m["manager"], m["operation"], m["apiVersion"]) for m in json.load(sys.stdin)["metadata"]["managedFields"]]'
# kubectl-client-side-apply Update ckad.devprep.io/v1
# kubectl-client-side-apply Update ckad.devprep.io/v1alpha1
\`\`\`

\`configured\` chỉ vì annotation \`last-applied-configuration\` đổi \`apiVersion\`; spec giữ nguyên, và object vẫn lưu ở \`v1\` như trước. \`managedFields\` giữ một mục cho mỗi phiên bản mà một manager đã dùng để ghi: dấu vết bền rằng object từng được ghi bằng \`v1alpha1\`, và verify đòi dấu vết đó (apply thẳng bản \`v1\` cho một Notice mới thì không có mục \`v1alpha1\`, dòng Notice đỏ, đo). Lỡ làm vậy: \`k -n ckad delete notice welcome\`, rồi apply \`notice-old.yaml\` và \`notice.yaml\` theo thứ tự.

Lời giải tự động: \`labs/ckad/sessions/d07/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; đề ở \`labs/ckad/sessions/d07/files/legacy/\`, \`notice-crd.yaml\`, \`notice-old.yaml\`).`,
    exam: {
      patterns: [
        "\"Tệp F dùng một API đã bị gỡ; sửa để nó apply được trên cluster hiện tại, lưu bản sửa vào F2\" — `k apply -f F --dry-run=server` (đọc lỗi), `k api-resources | grep -i <kind>`, `k explain <kind>.spec --recursive`, sửa `apiVersion` và các trường đổi tên, `k apply -f F2 --dry-run=server` rồi apply.",
        "\"Cài plugin kubectl-convert rồi dùng nó chuyển F sang phiên bản mới, ghi vào F2\" — `kubectl version --client`, `uname -m`, tải `kubectl-convert` và `.sha256` từ `dl.k8s.io/release/<bản>/bin/linux/<arch>/`, `sha256sum --check`, `sudo install … /usr/local/bin/kubectl-convert`, `kubectl convert -f F --output-version <g/v> > F2`; đọc F2 trước khi apply.",
        "\"Ghi vào tệp A những apiVersion mà các manifest trong thư mục D dùng nhưng cluster không phục vụ\" — `grep -h '^apiVersion' D/*.yaml | sort -u` so với `k api-versions`.",
        "\"Apply X in cảnh báo deprecation; ghi nội dung cảnh báo vào tệp W và chuyển X sang phiên bản không deprecated\" — `k apply -f X 2>&1 | sed -n 's/^Warning: //p' > W`, với CRD xem `k get crd <tên> -o yaml` (versions, `deprecated`, `storage`), đổi `apiVersion` rồi apply lại.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 5 phút, không dùng `kubectl convert`, namespace `ckad`: tạo `~/ckad/d07/drill/role-old.yaml` (Role `drill-reader`, `rbac.authorization.k8s.io/v1beta1`, `get`/`list` trên `pods`) và `~/ckad/d07/drill/ing-old.yaml` (Ingress `drill-web`, `networking.k8s.io/v1beta1`, `ingressClassName: nginx`, host `drill.ckad.local`, path `/` tới `serviceName: legacy-web`, `servicePort: 80`). Sửa cả hai cho cluster 1.37 nhận và kiểm bằng `k apply -f ~/ckad/d07/drill --dry-run=server` (không tạo thật). Dọn thư mục drill.",
          timeLimitMin: 5,
          solution: `\`\`\`bash
mkdir -p ~/ckad/d07/drill && cd ~/ckad/d07/drill
# (tạo role-old.yaml, ing-old.yaml như đề)
k apply -f . --dry-run=server
# resource mapping not found for name: "drill-web" namespace: "ckad" from "ing-old.yaml": no matches for kind "Ingress" in version "networking.k8s.io/v1beta1"
# ensure CRDs are installed first
# resource mapping not found for name: "drill-reader" namespace: "ckad" from "role-old.yaml": no matches for kind "Role" in version "rbac.authorization.k8s.io/v1beta1"
# ensure CRDs are installed first
k api-resources | grep -E '^(roles|ingresses) '
# ingresses                           ing                               networking.k8s.io/v1                true         Ingress
# roles                                                                 rbac.authorization.k8s.io/v1        true         Role
sed -i 's#rbac.authorization.k8s.io/v1beta1#rbac.authorization.k8s.io/v1#' role-old.yaml
\`\`\`
\`\`\`yaml
# ing-old.yaml sau khi sửa
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: drill-web
  namespace: ckad
spec:
  ingressClassName: nginx
  rules:
  - host: drill.ckad.local
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: legacy-web
            port:
              number: 80
\`\`\`
\`\`\`bash
k apply -f . --dry-run=server
# ingress.networking.k8s.io/drill-web created (server dry run)
# role.rbac.authorization.k8s.io/drill-reader created (server dry run)
cd ~ && rm -rf ~/ckad/d07/drill
\`\`\`
Role chỉ đổi dòng \`apiVersion\` (schema RBAC \`v1beta1\` và \`v1\` giống nhau); Ingress phải đổi cấu trúc backend và thêm \`pathType\`. \`kubectl convert\` làm được cả hai tệp này (đo: Role ra \`rbac.authorization.k8s.io/v1\` y nguyên, Ingress ra \`networking.k8s.io/v1\` với \`pathType: ImplementationSpecific\`), nhưng sửa tay nhanh hơn cài plugin khi đề không bắt. \`--dry-run=server\` cho API server kiểm thật (schema, admission webhook của ingress-nginx) mà không tạo gì.`,
        },
        {
          text: "Trong 6 phút, namespace `ckad`: viết CRD `memos.ckad.devprep.io` (kind `Memo`, namespaced) với hai version cùng schema `spec.text` (string): `v1beta1` served, deprecated, `deprecationWarning` do bạn đặt; `v1` served và storage. Tạo Memo `m1` (`text: hello`) bằng `v1beta1` và đọc cảnh báo, đọc lại `m1` bằng `v1`, xem `status.storedVersions`. Rồi cho `v1beta1` thôi phục vụ (`served: false`): đọc `m1` bằng `v1beta1` và apply lại tệp cũ báo gì, `m1` còn không? Xoá CRD.",
          timeLimitMin: 6,
          solution: `\`\`\`yaml
# ~/ckad/d07/drill/memo-crd.yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: memos.ckad.devprep.io
spec:
  group: ckad.devprep.io
  scope: Namespaced
  names: {plural: memos, singular: memo, kind: Memo}
  versions:
  - name: v1beta1
    served: true
    storage: false
    deprecated: true
    deprecationWarning: "Memo v1beta1 is going away, use v1"
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              text: {type: string}
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              text: {type: string}
\`\`\`
\`\`\`bash
k apply -f memo-crd.yaml && k wait --for=condition=Established crd/memos.ckad.devprep.io
k apply -f m1.yaml                                  # m1.yaml dùng ckad.devprep.io/v1beta1
# Warning: Memo v1beta1 is going away, use v1
# memo.ckad.devprep.io/m1 created
k -n ckad get memos.v1.ckad.devprep.io m1 -o jsonpath='{.apiVersion} {.spec.text}'; echo
# ckad.devprep.io/v1 hello
k get crd memos.ckad.devprep.io -o jsonpath='{.status.storedVersions}'; echo
# ["v1"]
k patch crd memos.ckad.devprep.io --type=json -p '[{"op":"replace","path":"/spec/versions/0/served","value":false}]'
k -n ckad get memos.v1beta1.ckad.devprep.io m1
# error: the server doesn't have a resource type "memos" in group "v1beta1.ckad.devprep.io"
k apply -f m1.yaml
# error: resource mapping not found for name: "m1" namespace: "ckad" from "m1.yaml": no matches for kind "Memo" in version "ckad.devprep.io/v1beta1"
# ensure CRDs are installed first
k -n ckad get memo m1 -o jsonpath='{.apiVersion} {.spec.text}'; echo
# ckad.devprep.io/v1 hello
k delete crd memos.ckad.devprep.io                  # xoá CRD là xoá luôn mọi Memo
cd ~ && rm -rf ~/ckad/d07/drill
\`\`\`
Đây là toàn bộ vòng đời ở quy mô nhỏ: \`deprecated: true\` là cảnh báo, \`served: false\` là "đã bị gỡ" (cùng lỗi \`no matches for kind\` như \`legacy/\`), còn object \`m1\` vẫn nguyên vì nó lưu ở \`v1\`. CRD phải có **đúng một** version \`storage: true\` (đặt cả hai \`false\` thì API server từ chối: \`must have exactly one version marked as storage version\`, đo). Hai version cùng schema nên \`conversion\` mặc định \`None\` là đủ (API server chỉ đổi chuỗi \`apiVersion\`); schema khác nhau thì cần webhook conversion, ngoài phạm vi CKAD. Đừng sửa CRD \`notices.ckad.devprep.io\` của đề: dòng Notice của verify đòi nó còn nguyên.`,
        },
      ],
    },
    tips: [
      "Trong phòng thi, mở sẵn trang Deprecated API Migration Guide và tìm theo kind (Ctrl+F): nó ghi bản bị gỡ ở release nào và **trường nào đổi**, thứ mà `api-resources` không cho.",
      "`k api-resources` cho phiên bản ưu tiên của mỗi kind; `k api-versions` cho mọi group/version đang phục vụ (`autoscaling/v1` và `autoscaling/v2` cùng có). Không lệnh nào cho biết phiên bản nào đã deprecated: thông tin đó chỉ tới dưới dạng `Warning:` khi dùng, hay trong Migration Guide.",
      "Kiểm một bản sửa mà không tạo gì: `k apply -f F --dry-run=server` (API server kiểm schema và admission webhook thật). `--dry-run=client` vẫn hỏi discovery nên bắt được `no matches for kind`, nhưng không gửi object lên server nên bỏ qua trường gõ sai (đo: `port.numbr: 80` qua được client, server báo `strict decoding error: unknown field \"spec.rules[0].http.paths[0].backend.service.port.numbr\"`).",
      "Muốn đọc một object qua phiên bản khác còn phục vụ, dùng tên resource đầy đủ: `k get horizontalpodautoscalers.v1.autoscaling legacy-web -o yaml` trả `autoscaling/v1`; viết tắt `hpa.v1.autoscaling` vẫn trả `autoscaling/v2` (đo). Hay `k get --raw /apis/autoscaling/v1/namespaces/ckad/horizontalpodautoscalers/legacy-web`.",
      "`kubectl plugin list` cho biết kubectl thấy plugin nào trong PATH. Plugin là tệp thực thi tên `kubectl-<lệnh>`; không có thì `kubectl convert` báo `unknown command \"convert\" for \"kubectl\"` (đo).",
    ],
    outcome: {
      md: `Namespace \`ckad\` có thêm bộ \`legacy-web\` (Deployment, Service, Ingress, PDB, HPA) và CronJob \`legacy-report\` ở API hiện hành, nâng từ sáu manifest cũ; \`kubectl-convert\` trên cka-cp; Notice \`welcome\` áp lần cuối bằng \`v1\`. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d07
\`\`\`

Verify đọc sự thật trên cluster và trên cka-cp. \`kubectl-convert\` phải nằm trong PATH của user \`ubuntu\`, \`kubectl convert --help\` chạy được, và sha256 trùng tệp \`.sha256\` chính thức của một bản v1.37.x linux/arm64 (bảng sha256 của v1.37.0–v1.37.3 đo 2026-11-30; bản amd64 đỏ với lý do riêng, đo). \`~/ckad/d07/fixed/\` phải đọc được, mọi document dùng \`apiVersion\` có trong \`kubectl api-versions\`, có đủ sáu object, Deployment không ghi \`replicas\`, chính các document trong tệp mang trường đề cho (cùng phép kiểm như trên cluster; với tệp, \`revisionHistoryLimit\`/\`progressDeadlineSeconds\` được phép vắng), và \`kubectl diff -f fixed/\` trả 0. Hai chiều đều đỏ: tệp đúng mà object trên cluster bị sửa khác (đo: \`patch\` \`maxUnavailable\` của Deployment), và cluster đúng nhờ \`kubectl patch\` trong khi tệp còn thiếu (đo: tệp Ingress thiếu \`ingressClassName\`, cluster được \`patch\` thêm, \`diff\` vẫn ra 0 vì client-side apply chỉ so trường có trong tệp, nhưng dòng \`fixed/\` đỏ \`fixed/ingress.yaml: Ingress: ingressClassName None, cần nginx\`). Sáu object được so với trường đề cho: selector \`app=legacy-web\` khớp nhãn template, agnhost và requests/limits, \`revisionHistoryLimit: 10\` và \`progressDeadlineSeconds: 600\` (giữ default \`2147483647\` của bản cũ thì đỏ, đo), Service 80 → 8080 có endpoint là Pod Ready, Ingress \`ingressClassName: nginx\` không còn annotation, host, \`/\` với \`pathType: Prefix\`, backend cổng 80 hay \`http\` (đúng như convert in, hay cổng 8080, đều đỏ, đo), CronJob (lịch, \`suspend: true\`, container), PDB \`minAvailable: 1\` khớp Pod, HPA \`scaleTargetRef\` \`apps/v1\` (để \`extensions/v1beta1\` thì đỏ, đo), 1–2 replica, CPU 80%. Dòng Ingress gọi thật \`curl -H 'Host: legacy.ckad.local'\` tới NodePort 30080 của cka-w1 và đòi tên một Pod \`legacy-web\` Ready (cổng \`8081\` thì 503 và đỏ, đo). Notice \`welcome\` phải có spec của đề, một mục \`managedFields\` ghi bằng \`ckad.devprep.io/v1alpha1\` (tức \`notice-old.yaml\` đã được apply) và \`last-applied-configuration\` ghi \`ckad.devprep.io/v1\` (chỉ áp bản cũ, tạo bằng \`kubectl create\`, hay xoá rồi apply thẳng bản \`v1\`, đều đỏ, đo); \`DEPRECATION_WARNING\` so với \`deprecationWarning\` đọc từ CRD lúc verify (câu chung chung thì đỏ, đo). \`NOT_SERVED\` so với tập \`apiVersion\` của \`legacy/\` mà \`api-versions\` không có, tính lúc verify, và \`legacy/\` phải còn đúng sáu tệp \`setup.sh\` đã chép (sha256 ghi lúc setup ở chỗ chỉ root đọc được; xoá hay sửa một tệp thì đỏ, đo; \`begin\` chép lại đề); thêm \`v1\` hay thiếu một bản đều đỏ (đo). HPA nâng \`legacy-web\` lên 2 replica không làm đỏ dòng nào (đo).

Verify không phân biệt được: bạn có dùng \`kubectl convert\` để ra \`fixed/\` hay viết tay (cùng object; viết tay mà không cài plugin thì chỉ dòng đầu đỏ, đo), có chạy \`api-resources\`/\`explain\` hay không, có thật sự đọc dòng \`Warning:\` hay không (\`DEPRECATION_WARNING\` chép từ output của \`apply\` hay đọc thẳng từ CRD đều đạt), và một Pod \`legacy-web\` trả lời qua Ingress vì \`pathType: Prefix\` hay vì bất kỳ kiểu path nào ingress-nginx tha (dòng Ingress gọi HTTP thật, dòng trường của đề mới chấm \`pathType\`).`,
      verifyOutput: `lab: kiểm d07
  (chờ apiserver, shop và Pod legacy-web, nếu đang khởi động: tối đa ~12 phút)
  ✓ kubectl-convert trên cka-cp (PATH của ubuntu): bản v1.37.x linux/arm64, sha256 khớp tệp .sha256 chính thức
  ✓ ~/ckad/d07/fixed/: đủ sáu object mang trường của đề, apiVersion được phục vụ, không ghi replicas; kubectl diff -f fixed/ không khác
  ✓ Sáu object ở API hiện hành với trường của đề: selector, defaults apps/v1, Ingress class nginx + pathType Prefix + cổng 80, HPA trỏ apps/v1
  ✓ Ingress legacy.ckad.local qua ingress-nginx (InternalIP cka-w1:30080) trả tên một Pod legacy-web Ready
  ✓ Notice welcome từng ghi bằng v1alpha1 (managedFields), áp lần cuối bằng ckad.devprep.io/v1; DEPRECATION_WARNING khớp CRD
  ✓ NOT_SERVED khớp các apiVersion trong legacy/ (còn nguyên như setup) mà cluster không phục vụ; gốc còn khoẻ
  → 6/6 đạt`,
      projectDelta: "Không thêm mảnh project mới: d07 là việc bảo trì mà mọi dự án sống lâu gặp, nâng bộ manifest viết cho cluster cũ (Deployment, Service, Ingress, PDB, HPA, CronJob) lên API hiện hành và chuyển một custom resource khỏi version deprecated. Buổi d08 thêm probe và debug cho các Deployment đã có.",
    },
    review: [
      {
        q: "`kubectl apply -f old.yaml` báo `no matches for kind \"Deployment\" in version \"extensions/v1beta1\"`. Lỗi này sinh ở đâu, và khác gì với một dòng `Warning: … is deprecated`?",
        a: "Ở kubectl: trước khi gửi request, kubectl tra discovery của API server xem group/version `extensions/v1beta1` có kind `Deployment` không; cluster không còn phục vụ bản đó nên kubectl dừng, không có request nào tới server (đo: năm tệp của `legacy/` đều như vậy, chỉ Service `v1` được tạo). Một dòng `Warning:` thì ngược lại: phiên bản còn được phục vụ, request tới server, object được tạo, và server gắn header `Warning` vào response để báo phiên bản đó sắp bị gỡ.",
      },
      {
        q: "So chính sách deprecation của Kubernetes với `@Deprecated(forRemoval = true)` của Java. Một Deployment đã tạo bằng `extensions/v1beta1` trên cluster cũ có mất khi nâng cluster lên bản đã gỡ phiên bản đó không?",
        a: "Giống ở chỗ cảnh báo trước rồi mới gỡ: beta bị deprecated vẫn được phục vụ ít nhất 9 tháng hay 3 minor release rồi mới ngừng; GA `v1` không bị gỡ trong major version 1 (như `@Deprecated` không `forRemoval`); alpha gỡ lúc nào cũng được. Khác ở chỗ \"gỡ\" chỉ là ngừng **phục vụ** phiên bản đó: object lưu trong etcd ở storage version và đọc được qua phiên bản mới (đo: Notice tạo bằng `v1alpha1` có `storedVersions: [\"v1\"]`; HPA đọc được bằng cả `autoscaling/v1` và `v2`). Object không mất; thứ hỏng là manifest, chart, pipeline còn ghi phiên bản cũ.",
      },
      {
        q: "`kubectl convert` 1.37.2 làm gì với sáu tệp của buổi này, và vì sao không nên apply thẳng output của nó?",
        a: "Năm tệp ra phiên bản mới (Deployment `apps/v1` có selector suy từ nhãn template, Ingress `networking.k8s.io/v1` với `pathType: ImplementationSpecific`, CronJob `batch/v1`, PDB `policy/v1`, Service `v1`); HPA `autoscaling/v2beta2` thì lỗi `no kind … is registered` vì phiên bản đó không còn trong scheme của plugin (đo), và convert cả thư mục thì một lỗi làm mất hết. Output là kết quả của defaulting bản cũ: Deployment mang `revisionHistoryLimit`/`progressDeadlineSeconds` `2147483647` và `replicas: 1`, Ingress giữ annotation `kubernetes.io/ingress.class`. Convert cũng không đổi chuỗi `apiVersion` bên trong spec như `scaleTargetRef`. Phải đọc và sửa trước khi apply.",
      },
      {
        q: "Bạn chép `replicas: 1` vào manifest của một Deployment có HPA (1–2 replica). Chuyện gì xảy ra với `kubectl apply` và `kubectl diff` khi HPA nâng lên 2?",
        a: "HPA sở hữu `spec.replicas`; mỗi lần `apply` tệp ghi `replicas: 1` sẽ kéo Deployment về 1 (rồi HPA nâng lại), và `kubectl diff -f` luôn thấy khác (đo: `- replicas: 2 / + replicas: 1`, mã 1). Trên lab, có lần HPA nâng `legacy-web` lên 2 ngay sau khi tạo vì CPU lúc khởi động vượt 80% của 10m (đo). Bỏ `spec.replicas` khỏi manifest (kubernetes.io khuyên như vậy khi chuyển sang HPA): `apply` không đụng tới số replica nữa và `diff` ra 0 dù HPA đang giữ 1 hay 2.",
      },
      {
        q: "CRD `notices.ckad.devprep.io` có `v1alpha1` (`deprecated: true`, `deprecationWarning`) và `v1` (storage). Ai in dòng `Warning:` khi bạn `apply` hay `get` qua `v1alpha1`, và làm sao để pipeline CI đỏ khi gặp nó?",
        a: "API server: với mọi request qua version deprecated nó gắn header `Warning: 299 - \"<deprecationWarning>\"` (đo bằng `-v=8`, cả với `get`), kubectl chỉ in ra stderr; client khác (client-go, fabric8 của Java) nhận cùng header. `kubectl --warnings-as-errors apply -f …` biến cảnh báo thành lỗi: in `error: 1 warning received` và thoát mã 1 (đo), dù object vẫn được ghi. Chuyển sang `ckad.devprep.io/v1` (cùng schema, conversion `None`) thì hết cảnh báo; `served: false` cho `v1alpha1` là bước \"gỡ\" (drill 2).",
      },
    ],
  },
  skeleton({
    id: "d08", stage: "st-d3", domain: "observability", competencies: ["ob-probes", "ob-debug", "ob-cli"], requires: "d07",
    title: "Probe đủ loại và debug kiểu developer",
    goals: [
      "Viết startup, liveness và readiness probe bằng exec, http, tcp và grpc cho đúng tình huống.",
      "Debug bằng `logs -p`, `--all-containers`, `events` và `kubectl debug` (ephemeral, copy).",
      "Dùng `kubectl top` để tìm Pod ngốn tài nguyên.",
    ],
    skills: [["k-probe-startup", "v"], ["k-probe-grpc-exec", "v"], ["k-logs-previous", "g"], ["k-kubectl-debug", "d"], ["k-events-sorted", "g"]],
    docs: [["CKAD Study Guide, chương 14 (Container Probes)", "14"], ["CKAD Study Guide, chương 15 (Troubleshooting)", "15"]],
    stateIn: "Đầu ra d07.",
    stateOut: "Ba service shop có probe đúng loại; bạn debug được một Pod crash bằng ephemeral container.",
  }),
];
