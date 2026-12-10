// Chặng d3 — Quan sát và bảo trì. d07, d08 đầy đủ.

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

**HPA và \`replicas\`.** HPA sở hữu \`spec.replicas\` của Deployment. Trong một lần đo, HPA nâng \`legacy-web\` lên 2 ngay sau khi tạo vì CPU lúc container khởi động vượt 80% của 10m (\`SuccessfulRescale New size: 2\`); lần khác nó giữ 1. Tệp còn ghi \`replicas: 1\` thì mỗi lần \`apply\` kéo về 1 và \`kubectl diff -f\` thấy khác (đo: \`- replicas: 2 / + replicas: 1\`). [Trang HPA của kubernetes.io](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/#migrating-deployments-and-statefulsets-to-horizontal-autoscaling) dặn bỏ \`spec.replicas\` khỏi manifest khi đã có HPA; đề cũng đòi đúng như vậy.

**ingress-nginx dễ dãi hơn đề.** Đo với controller của CKA s29: Ingress chỉ có annotation (không \`ingressClassName\`) vẫn được phục vụ; \`pathType: ImplementationSpecific\` với \`/\` chạy như tiền tố; backend \`port.number: 8080\` (cổng của container, không phải của Service) vẫn trả 200 vì controller tự dò theo \`targetPort\`; chỉ cổng không có thật (\`8081\`) mới ra 503. Controller khác không hứa những điều đó, và đề chấm theo trường của object: cần \`ingressClassName: nginx\`, \`pathType: Prefix\` và cổng của Service (\`80\` hay tên \`http\`).`,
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
    tasks: [
      {
        id: "t1",
        text: "Điều kiện đầu: bạn đã xong d01–d06, và ingress-nginx của CKA s29 (NodePort 30080) còn chạy. Dựng đề bằng phần Chuẩn bị bên dưới. Trên cka-cp: `cd ~/ckad/d07 && head -3 legacy/*.yaml`, rồi `k apply -f legacy/` và đọc từng dòng lỗi: object nào được tạo, object nào không, vì sao. Bước đọc này không để lại dấu vết riêng (Service `v1` được tạo là bình thường).\n\n**Chuẩn bị (làm trước):** sáu manifest dùng API đã bị gỡ (đề, đừng sửa), một Notice viết cho bản cũ của CRD, và CRD `notices.ckad.devprep.io` (`v1alpha1` deprecated, `v1` là bản lưu). Image agnhost nên có sẵn trên hai worker (`ssh cka-w1 sudo crictl pull registry.k8s.io/e2e-test-images/agnhost:2.67.0`, tương tự cka-w2).\n```bash\nmkdir -p ~/ckad/d07/legacy ~/ckad/d07/fixed ~/drills/d07 && cd ~/ckad/d07\ncat > legacy/deployment.yaml <<'EOF'\n# legacy-web — Deployment viết cho Kubernetes 1.15 (extensions/v1beta1). Không sửa tệp này: bản đã nâng để ở ~/ckad/d07/fixed/.\napiVersion: extensions/v1beta1\nkind: Deployment\nmetadata:\n  name: legacy-web\n  namespace: ckad\n  labels:\n    app: legacy-web\nspec:\n  replicas: 1\n  template:\n    metadata:\n      labels:\n        app: legacy-web\n    spec:\n      containers:\n      - name: web\n        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0\n        args: [\"serve-hostname\", \"--port\", \"8080\"]\n        ports:\n        - containerPort: 8080\n        resources:\n          requests: {cpu: 10m, memory: 16Mi}\n          limits: {cpu: 50m, memory: 32Mi}\nEOF\ncat > legacy/service.yaml <<'EOF'\n# legacy-web — Service (v1 chưa bao giờ đổi).\napiVersion: v1\nkind: Service\nmetadata:\n  name: legacy-web\n  namespace: ckad\nspec:\n  selector:\n    app: legacy-web\n  ports:\n  - name: http\n    port: 80\n    targetPort: 8080\nEOF\ncat > legacy/ingress.yaml <<'EOF'\n# legacy-web — Ingress viết cho Kubernetes 1.15 (extensions/v1beta1, chọn controller bằng annotation).\napiVersion: extensions/v1beta1\nkind: Ingress\nmetadata:\n  name: legacy-web\n  namespace: ckad\n  annotations:\n    kubernetes.io/ingress.class: nginx\nspec:\n  rules:\n  - host: legacy.ckad.local\n    http:\n      paths:\n      - path: /\n        backend:\n          serviceName: legacy-web\n          servicePort: 80\nEOF\ncat > legacy/cronjob.yaml <<'EOF'\n# legacy-report — CronJob viết cho Kubernetes 1.20 (batch/v1beta1). Tạm dừng: không chạy Job nào.\napiVersion: batch/v1beta1\nkind: CronJob\nmetadata:\n  name: legacy-report\n  namespace: ckad\nspec:\n  schedule: \"30 2 * * *\"\n  suspend: true\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: OnFailure\n          containers:\n          - name: report\n            image: busybox:1.37\n            command: [\"sh\", \"-c\", \"echo legacy-report $(date)\"]\n            resources:\n              requests: {cpu: 10m, memory: 16Mi}\n              limits: {cpu: 50m, memory: 32Mi}\nEOF\ncat > legacy/pdb.yaml <<'EOF'\n# legacy-web — PodDisruptionBudget viết cho Kubernetes 1.20 (policy/v1beta1).\napiVersion: policy/v1beta1\nkind: PodDisruptionBudget\nmetadata:\n  name: legacy-web\n  namespace: ckad\nspec:\n  minAvailable: 1\n  selector:\n    matchLabels:\n      app: legacy-web\nEOF\ncat > legacy/hpa.yaml <<'EOF'\n# legacy-web — HorizontalPodAutoscaler cùng thời với Deployment ở trên.\napiVersion: autoscaling/v2beta2\nkind: HorizontalPodAutoscaler\nmetadata:\n  name: legacy-web\n  namespace: ckad\nspec:\n  scaleTargetRef:\n    apiVersion: extensions/v1beta1\n    kind: Deployment\n    name: legacy-web\n  minReplicas: 1\n  maxReplicas: 2\n  metrics:\n  - type: Resource\n    resource:\n      name: cpu\n      target:\n        type: Utilization\n        averageUtilization: 80\nEOF\ncat > notice-old.yaml <<'EOF'\n# Notice welcome viết cho bản đầu của CRD (v1alpha1).\napiVersion: ckad.devprep.io/v1alpha1\nkind: Notice\nmetadata:\n  name: welcome\n  namespace: ckad\nspec:\n  audience: developers\n  message: \"Chào mừng tới d07\"\nEOF\ncat > notice-crd.yaml <<'EOF'\n# CRD Notice của d07 (đề dựng sẵn): hai phiên bản cùng schema, conversion None. v1alpha1 còn phục vụ nhưng deprecated\n# (API server gửi deprecationWarning về client trong header Warning của mọi request tới nó); v1 phục vụ và là bản lưu.\napiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nmetadata:\n  name: notices.ckad.devprep.io\nspec:\n  group: ckad.devprep.io\n  scope: Namespaced\n  names:\n    plural: notices\n    singular: notice\n    kind: Notice\n    shortNames: [ntc]\n  versions:\n  - name: v1alpha1\n    served: true\n    storage: false\n    deprecated: true\n    deprecationWarning: \"ckad.devprep.io/v1alpha1 Notice is deprecated and will be removed in the 2027-01 cluster upgrade; migrate to ckad.devprep.io/v1\"\n    schema:\n      openAPIV3Schema:\n        type: object\n        properties:\n          spec:\n            type: object\n            required: [message]\n            properties:\n              message: {type: string}\n              audience: {type: string}\n  - name: v1\n    served: true\n    storage: true\n    schema:\n      openAPIV3Schema:\n        type: object\n        properties:\n          spec:\n            type: object\n            required: [message]\n            properties:\n              message: {type: string}\n              audience: {type: string}\n    additionalPrinterColumns:\n    - {name: Audience, type: string, jsonPath: .spec.audience}\n    - {name: Message, type: string, jsonPath: .spec.message}\nEOF\nkubectl apply -f notice-crd.yaml && kubectl wait --for=condition=Established crd/notices.ckad.devprep.io --timeout=60s\n```",
      },
      {
        id: "t2",
        text: "Với mỗi kind trong `legacy/`, tìm phiên bản cluster đang phục vụ: `k api-resources | grep …`, `k api-versions`, và `k explain ingress.spec.rules.http.paths --recursive` (cấu trúc backend mới, `pathType`). Ghi `NOT_SERVED=<các apiVersion ở dòng đầu của các tệp trong legacy/ mà cluster không phục vụ, cách nhau bằng dấu phẩy>` vào `~/drills/d07/answers.env` (chỉ `apiVersion` của object, không tính chuỗi `apiVersion` bên trong spec). Không sửa hay xoá tệp trong `legacy/`: đáp án tính từ đúng sáu tệp đề.",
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
        text: "`k apply -f notice-old.yaml` **trước** (để `managedFields` giữ dấu vết ghi bằng `v1alpha1`) và đọc dòng `Warning:`. Ghi `DEPRECATION_WARNING=<nội dung cảnh báo, không cần chữ Warning:>` vào `~/drills/d07/answers.env`. Xem CRD: `k get crd notices.ckad.devprep.io -o yaml` (versions, `deprecated`, `storage`, `status.storedVersions`). Chép `notice-old.yaml` thành `~/ckad/d07/notice.yaml` dùng `ckad.devprep.io/v1` (spec giữ nguyên) và `k apply -f notice.yaml`: còn cảnh báo không? Đọc `last-applied-configuration` của `welcome`.",
      },
      { id: "t8", text: "Tự kiểm: (1) `kubectl convert --help` chạy được và `sha256sum --check` của t3 ra `OK`; `ls ~/ckad/d07/legacy | wc -l` vẫn ra `6`. (2) `k apply -f fixed/` rồi `k diff -f fixed/; echo $?` ra `0`; `grep -h '^apiVersion' fixed/*.yaml | sort -u` toàn bản có trong `k api-versions`; `grep -c replicas fixed/deployment.yaml` ra `0`. (3) `curl -s -H 'Host: legacy.ckad.local' http://$w1:30080/` trả tên một Pod `legacy-web-…`; `k -n ckad get ingress legacy-web -o jsonpath='{.spec.ingressClassName}'` ra `nginx`; `k -n ckad get hpa legacy-web -o jsonpath='{.spec.scaleTargetRef.apiVersion}'` ra `apps/v1`. (4) `k -n ckad get notice welcome --show-managed-fields -o yaml | grep -c 'ckad.devprep.io/v1alpha1'` lớn hơn `0`, `last-applied-configuration` của nó ghi `ckad.devprep.io/v1`, và `DEPRECATION_WARNING`, `NOT_SERVED` trong `~/drills/d07/answers.env` khớp những gì bạn đọc được." },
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
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, ingress-nginx của CKA s29 với NodePort 30080, trên cluster đúng điều kiện đầu); tên Pod và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d07\`, với \`alias k=kubectl\`.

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

Service ghi \`configured\` vì nó đã được tạo ở bước 1 từ \`legacy/service.yaml\` (annotation \`last-applied-configuration\` đổi theo tệp mới). Ngay sau \`apply\`, curl trả 404 vì ingress-nginx chưa nạp lại cấu hình; khoảng một giây sau mới ra tên Pod (đo). Với 1 replica và \`minAvailable: 1\`, PDB cho phép 0 disruption: \`kubectl drain\` node chạy Pod này sẽ chờ tới khi HPA có 2 replica hay bạn nới PDB. \`apply\` lần hai in \`poddisruptionbudget.policy/legacy-web configured\` dù không đổi gì: kubectl luôn gửi một patch \`selector\` rỗng nghĩa cho PDB (đo: \`resourceVersion\` không đổi, \`diff\` vẫn 0). Cách khác cho cùng kết quả (đo được; chỉ khác là không có plugin \`kubectl-convert\`): viết tay cả sáu object, gộp nhiều object vào một tệp với \`---\`, ghi backend Ingress bằng tên cổng (\`port: {name: http}\`).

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

\`configured\` chỉ vì annotation \`last-applied-configuration\` đổi \`apiVersion\`; spec giữ nguyên, và object vẫn lưu ở \`v1\` như trước. \`managedFields\` giữ một mục cho mỗi phiên bản mà một manager đã dùng để ghi: dấu vết bền rằng object từng được ghi bằng \`v1alpha1\`, và là thứ cần có ở đây (apply thẳng bản \`v1\` cho một Notice mới thì không có mục \`v1alpha1\`, đo). Lỡ làm vậy: \`k -n ckad delete notice welcome\`, rồi apply \`notice-old.yaml\` và \`notice.yaml\` theo thứ tự.`,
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
Đây là toàn bộ vòng đời ở quy mô nhỏ: \`deprecated: true\` là cảnh báo, \`served: false\` là "đã bị gỡ" (cùng lỗi \`no matches for kind\` như \`legacy/\`), còn object \`m1\` vẫn nguyên vì nó lưu ở \`v1\`. CRD phải có **đúng một** version \`storage: true\` (đặt cả hai \`false\` thì API server từ chối: \`must have exactly one version marked as storage version\`, đo). Hai version cùng schema nên \`conversion\` mặc định \`None\` là đủ (API server chỉ đổi chuỗi \`apiVersion\`); schema khác nhau thì cần webhook conversion, ngoài phạm vi CKAD. Đừng sửa CRD \`notices.ckad.devprep.io\` của đề: các bước sau đọc \`deprecationWarning\` từ chính nó.`,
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
      md: `Namespace \`ckad\` có thêm bộ \`legacy-web\` (Deployment, Service, Ingress, PDB, HPA) và CronJob \`legacy-report\` ở API hiện hành, nâng từ sáu manifest cũ; \`kubectl-convert\` trên cka-cp; Notice \`welcome\` áp lần cuối bằng \`v1\`.`,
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
  // ───────────────────────────── d08 ─────────────────────────────
  {
    id: "d08",
    stage: "st-d3",
    title: "Probe đủ loại, debug kiểu developer",
    durationMin: 85,
    domain: "observability",
    competencies: ["ob-probes", "ob-debug", "ob-cli"],
    requires: ["d07"],
    status: "published",
    pieces: [],
    goals: [
      "Gắn startupProbe, livenessProbe và readinessProbe đúng loại cho một app Java (httpGet, tcpSocket), thêm liveness `exec` cho sidecar native, và viết probe `grpc` cho một server gRPC.",
      "Đọc một Pod CrashLoopBackOff theo thứ tự `get events --sort-by` → log của lần crash (`logs -p`, và biết lúc nào phải dùng `logs` không `-p`) → mã thoát, rồi sửa đúng chỗ hỏng (ConfigMap sai key, không sửa Deployment).",
      "Dùng `kubectl debug`: ephemeral container với `--target` để nhìn tiến trình của container không có công cụ, và `--copy-to` để thử trên bản sao mà không đụng Pod thật.",
      "Dùng `kubectl top pod --sort-by=cpu` để tìm Pod ngốn CPU trong một nhóm Pod trông giống hệt nhau.",
    ],
    skills: [
      { skill: "k-probe-startup", level: "Viết được không tra" },
      { skill: "k-probe-grpc-exec", level: "Viết được không tra" },
      { skill: "k-logs-previous", level: "Gõ được không tra" },
      { skill: "k-kubectl-debug", level: "Làm được có tra docs" },
      { skill: "k-events-sorted", level: "Gõ được không tra" },
    ],
    uses: ["k-sidecar-native"],
    foundation: null,
    mindset: `CKA s13 (probe), s16 (Pod không chạy) và s20 (\`top\`) đã dạy liveness/readiness httpGet, \`describe\`, \`logs\` và metrics-server trên shop. Buổi này chỉ làm phần CKAD có thêm: startup probe, probe \`exec\`/\`tcpSocket\`/\`grpc\`, probe trên sidecar native, \`kubectl debug\` và \`logs\` của container đã chết.

**Ba probe, ba câu hỏi, ba hình phạt.** Startup hỏi "app đã khởi động xong chưa?": chừng nào nó chưa đạt, kubelet **không chạy** liveness và readiness; hết \`failureThreshold × periodSeconds\` mà vẫn chưa đạt thì container bị giết. Liveness hỏi "app còn sống không?": hỏng \`failureThreshold\` lần liền thì kubelet giết và khởi động lại container. Readiness hỏi "nhận traffic được chưa?": hỏng thì Pod bị rút khỏi endpoint của Service, không ai giết nó. Startup chỉ chạy tới lần đạt đầu tiên rồi thôi, nên nó là chỗ dành cho thời gian khởi động dài, thay cho cách cũ đặt \`initialDelaySeconds: 120\` cho liveness (cách đó bắt mọi lần khởi động chờ đủ 120 giây, và vẫn giết app nếu hôm đó nó khởi động 130 giây). Với \`periodSeconds: 2\`, \`failureThreshold: 30\`, hello có 60 giây để khởi động nhưng được coi là xong ngay lần đầu \`/healthz\` trả 200. Đo thử: JVM của hello (một tệp Java, không Spring, CPU limit 100m) in dòng "lắng nghe :8080" 1,5 giây sau khi container chạy, Pod Ready 5 giây sau khi container chạy. Một service Spring Boot thật thường cần 10–60 giây, nhiều hơn khi CPU limit thấp, và đó là lý do probe khởi động nên đo từ app thật.

Spring Boot Actuator làm sẵn hai nhóm cho đúng việc này: \`/actuator/health/liveness\` (trạng thái \`LivenessState\` của chính app) và \`/actuator/health/readiness\` (\`ReadinessState\`, có thể kèm kiểm DB qua \`management.endpoint.health.group.readiness.include\`); trên Kubernetes chúng tự bật (\`management.endpoint.health.probes.enabled\`). Quy tắc rút ra giống hệt: **liveness chỉ hỏi về chính process**, không hỏi về phụ thuộc. DB chết mà liveness kiểm DB thì kubelet khởi động lại mọi Pod cùng lúc, chẳng sửa được DB, còn làm mất luôn các request đang chạy.

**Liveness sai giết app khoẻ.** Đo thử với sidecar \`log-shipper\`: đổi liveness exec thành \`sh -c "pidof tail && exit 1"\` (lệnh chạy được nhưng luôn trả 1) thì cứ 30 giây (\`periodSeconds: 10\` × \`failureThreshold: 3\`) kubelet ghi \`Init container log-shipper failed liveness probe, will be restarted\` và khởi động lại một sidecar đang chạy đúng. Với Pod \`grpc\` (drill 2): gọi \`/make-not-serving\` thì 15 giây sau Pod thành \`0/1\` (readiness), 30 giây sau container bị khởi động lại (liveness), và sau khởi động lại nó lại SERVING: liveness "chữa" được một lỗi chỉ khi khởi động lại thật sự làm hết lỗi. Bạn chọn loại probe theo thứ app có: hello có \`/healthz\` nên startup và liveness là \`httpGet\`; readiness dùng \`tcpSocket\` chỉ để thấy loại thứ hai (cổng mở là nhận được); \`log-shipper\` không có cổng nào nên chỉ \`exec\` hỏi được nó (\`pidof tail\`, đo: busybox:1.37 có \`pidof\`, trả 0 khi có tiến trình, 1 khi không); server gRPC trả lời giao thức [gRPC Health Checking](https://github.com/grpc/grpc/blob/master/doc/health-checking.md), và probe \`grpc\` cho kubelet gọi thẳng \`grpc.health.v1.Health/Check\`, không cần đưa \`grpc_health_probe\` vào image như trước 1.24.

**Probe trên sidecar native.** Init container thường không được có probe (đo: API server từ chối \`livenessProbe\` trên init container không có \`restartPolicy: Always\`). Sidecar native (\`initContainers[]\` có \`restartPolicy: Always\`, d02) thì được: liveness hỏng thì chỉ sidecar bị khởi động lại, container \`hello\` không bị đụng; readiness của sidecar tính vào Ready của Pod. Nhờ vậy READY \`2/2\` của hello nghĩa là cả app lẫn \`log-shipper\` đều ổn.

**Ephemeral container: debug image không có shell.** Image chạy thật nên nhỏ: distroless hay JRE tối giản không có \`sh\`, \`ps\`, \`curl\`, nên \`kubectl exec\` vào cũng không có gì để chạy. \`kubectl debug <pod> -it --image=busybox:1.37 --target=hello\` thêm vào **Pod đang chạy** một container tạm mang công cụ của busybox, chung process namespace với container \`hello\`: \`ps\` trong đó thấy \`1 10001 java -cp /app HelloShop\` (đo), và \`/proc/1/root/\` là filesystem của container đích (đo trên một Pod thử). Ba điều đo được: profile mặc định \`general\` thêm capability \`SYS_PTRACE\`, user là user của image debug (root với busybox) trừ khi Pod đặt \`runAsUser\`; ephemeral container không có resources, probe hay cổng và không tính vào cột READY (vẫn \`2/2\`); nó **không xoá được**, nằm lại trong \`spec.ephemeralContainers\` tới khi Pod mất. Mỗi lần \`kubectl debug\` thêm một container \`debugger-xxxxx\` mới. Rollout tạo Pod mới không có nó, vì vậy nhiệm vụ probe (rollout) làm trước nhiệm vụ ephemeral. Giống \`jcmd\`/\`jstack\` gắn vào một JVM đang chạy: bạn soi tiến trình thật, không khởi động lại gì.

**\`--copy-to\`: thử trên bản sao, không đụng Pod thật.** Pod crash ngay khi khởi động thì không \`exec\` hay ephemeral vào kịp. \`kubectl debug <pod> --copy-to=crashy-debug --container=crashy -- sleep 3600\` tạo một Pod **mới** chép spec của Pod gốc, thay lệnh của container \`crashy\` bằng \`sleep 3600\`, nên bạn vào được và nhìn đúng các volume mà app gốc thấy. Đo trên 1.37.2: bản sao **bỏ nhãn** và annotation (trừ khi \`--keep-labels\`, \`--keep-annotations\`), không có \`ownerReferences\`, bỏ liveness/readiness/startup probe (\`--keep-liveness\`…), giữ init container, bật \`shareProcessNamespace: true\` (\`--share-processes\` mặc định true) và được xếp lịch lại (không ở cùng node trừ khi \`--same-node\`). Nhãn bị bỏ là có lý do: thêm \`--keep-labels\` thì ReplicaSet của Deployment thấy một Pod mồ côi khớp selector, nhận nó làm con rồi xoá ngay vì thừa replica (đo: \`SuccessfulDelete … Deleted pod: x-crashy-debug2\` cùng giây tạo). Bản sao cũng không nhận traffic của Service vì không có nhãn. Đây là "chạy thử trên staging" ở quy mô một Pod.

**\`logs -p\` và \`logs\` trên một Pod CrashLoopBackOff, đo trên 1.37.2.** Kubelet chỉ giữ một container đã chết cho mỗi container của Pod. Container của \`crashy\` thoát sau vài mili giây, nên phần lớn thời gian chờ back-off \`kubectl get pod\` ghi \`Error\` (container hiện tại đã \`terminated\`), container trước đó đã bị dọn, và \`k logs -p\` báo \`unable to retrieve container logs for containerd://…\`; lúc đó \`k logs\` (không \`-p\`) mới in dòng \`FATAL\`. Chỉ trong khoảng ngắn ghi \`CrashLoopBackOff\` (container đang \`waiting\`) thì \`-p\` mới đọc được. Thói quen đúng: thử \`logs -p\`, báo lỗi thì \`logs\`; mã thoát nằm ở \`describe\` (\`Last State: Terminated … Exit Code\`) hay \`.status.containerStatuses[0].lastState.terminated.exitCode\`. App Java cũng vậy: \`System.exit(3)\` hay một exception không bắt ở \`main\` (mã 1) là thứ bạn đọc ở đây.

**Log của Pod nhiều container.** \`k logs <pod>\` của hello in log của \`hello\` vì đó là container mặc định (annotation \`kubectl.kubernetes.io/default-container\` không có thì lấy container đầu trong \`containers\`; sidecar nằm trong \`initContainers\` nên không bao giờ là mặc định). \`-c log-shipper\` chọn sidecar; \`--all-containers --prefix\` in cả init container, sidecar và container chính, mỗi dòng có \`[pod/<tên>/<container>]\` (drill 1). Lab không chấm hai cờ này vì chúng không để lại dấu vết nào trên cluster.

**\`top\` đo trung bình, không đo tức thời.** metrics-server lấy số của kubelet theo chu kỳ (mặc định 15 giây ở bản của CKA s20) và \`top\` in mức dùng trung bình trong cửa sổ đó, nên Pod vừa tạo chưa có số liệu ngay (đo: khoảng 30 giây sau khi tạo năm Pod \`load-*\` mới có đủ cả năm). Pod bận chạm trần CPU limit: \`30m\` đúng bằng limit của nó, bốn Pod kia \`0m\`. Năm Pod trông giống nhau từ \`get pod\`; \`top --sort-by=cpu\` đưa Pod bận lên dòng đầu. Sau khi VM khởi động lại, metrics-server cần 1–2 phút trước khi \`top\` chạy được.`,
    refs: [
      { label: "CKAD Study Guide, chương 14 (Container Probes)", href: "#/docs/ckadbook-14" },
      { label: "CKAD Study Guide, chương 15 (Troubleshooting)", href: "#/docs/ckadbook-15" },
      { label: "Bài lộ trình CKAD: Readiness & Startup probe", href: "#/roadmap/ckad/w5-2" },
      { label: "Bài lộ trình CKAD: Probe parameters — initialDelaySeconds, periodSeconds, failureThreshold", href: "#/roadmap/ckad/w5-3" },
      { label: "Bài lộ trình CKAD: Logging — kubectl logs (multi-container, --previous)", href: "#/roadmap/ckad/w5-4" },
      { label: "Bài lộ trình CKAD: Debug workflow — describe → events → logs → exec", href: "#/roadmap/ckad/w5-5" },
      { label: "Bài lộ trình CKAD: Metrics — kubectl top pod/node", href: "#/roadmap/ckad/w5-6" },
      { label: "CKA s13: liveness và readiness probe (buổi mượn)", href: "#/practice/cka/s13" },
      { label: "CKA s16: Pod không chạy (buổi mượn)", href: "#/practice/cka/s16" },
      { label: "CKA s20: metrics-server và kubectl top (buổi mượn)", href: "#/practice/cka/s20" },
      {
        label: "kubernetes.io: Configure Liveness, Readiness and Startup Probes",
        href: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/",
      },
      {
        label: "kubernetes.io: Debug Running Pods (ephemeral container, --copy-to)",
        href: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/",
      },
      { label: "kubernetes.io: Ephemeral Containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/" },
      { label: "kubernetes.io: Sidecar Containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/" },
      {
        label: "Spring Boot: Kubernetes Probes (Actuator liveness/readiness)",
        href: "https://docs.spring.io/spring-boot/reference/actuator/endpoints.html#actuator.endpoints.kubernetes-probes",
      },
    ],
    tasks: [
      {
        id: "t1",
        text: "Điều kiện đầu: bạn đã xong d01–d07 (namespace `ckad` có `hello` 2/2 với sidecar `log-shipper`, metrics-server của CKA s20 chạy). Dựng sự cố bên dưới trước, rồi trên cka-cp: `k -n ckad get pod` (thấy `crashy-…` ở `Error`/`CrashLoopBackOff` và năm Pod `load-*`), `k -n ckad get deploy hello -o yaml | grep -B1 -A6 Probe` (hello mới có readinessProbe httpGet của d02).\n\n**Dựng sự cố (làm trước, đừng đọc kỹ nếu muốn tự tìm):** image `busybox:1.37` và agnhost nên có sẵn trên hai worker. Một Deployment `crashy` đọc `/config/app.conf` từ ConfigMap `crashy-config` nhưng ConfigMap lại ghi key `app.cfg`; và năm Pod `load-*` (đúng một Pod chạy vòng lặp bận, bốn Pod ngủ):\n```bash\nmkdir -p ~/ckad/d08 ~/drills/d08\ncat > ~/ckad/d08/crashy.yaml <<'EOF'\napiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: crashy-config\n  namespace: ckad\n  labels:\n    app: crashy\ndata:\n  app.cfg: |\n    greeting=xin-chao\n    workers=2\n---\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: crashy\n  namespace: ckad\n  labels:\n    app: crashy\nspec:\n  replicas: 1\n  minReadySeconds: 5\n  selector:\n    matchLabels:\n      app: crashy\n  template:\n    metadata:\n      labels:\n        app: crashy\n    spec:\n      terminationGracePeriodSeconds: 5\n      containers:\n      - name: crashy\n        image: busybox:1.37\n        command:\n        - sh\n        - -c\n        - |\n          if [ ! -r /config/app.conf ]; then\n            echo \"FATAL: cannot load config /config/app.conf: no such file\"\n            exit 3\n          fi\n          echo \"crashy: loaded $(grep -c = /config/app.conf) settings from /config/app.conf\"\n          trap 'exit 0' TERM\n          while :; do sleep 3600 & wait $!; done\n        volumeMounts:\n        - name: config\n          mountPath: /config\n        resources:\n          requests:\n            cpu: 10m\n            memory: 16Mi\n          limits:\n            cpu: 50m\n            memory: 32Mi\n      volumes:\n      - name: config\n        configMap:\n          name: crashy-config\nEOF\nkubectl create -f ~/ckad/d08/crashy.yaml\n# năm Pod load-*, một Pod bận (tên Pod bận ghi vào ~/.d08-burner để bạn tự kiểm ở cuối buổi)\nhot=$((RANDOM % 5))\nfor i in 0 1 2 3 4; do\n  n=load-$(openssl rand -hex 2)\n  if [ $i = $hot ]; then body=':'; echo $n > ~/.d08-burner; else body='sleep 3600 & wait $!'; fi\n  kubectl -n ckad apply -f - <<EOF\napiVersion: v1\nkind: Pod\nmetadata:\n  name: $n\n  namespace: ckad\n  labels:\n    app: load\nspec:\n  terminationGracePeriodSeconds: 5\n  containers:\n  - name: work\n    image: busybox:1.37\n    command: [\"sh\", \"-c\", \"trap 'exit 0' TERM; while :; do $body; done\"]\n    resources:\n      requests: {cpu: 10m, memory: 16Mi}\n      limits: {cpu: 30m, memory: 32Mi}\nEOF\ndone\n```",
      },
      {
        id: "t2",
        text: "**Làm trước nhiệm vụ ephemeral** (rollout tạo Pod mới, Pod mới không có ephemeral container). Sửa `deploy/hello` (`k edit`, hay `k patch --patch-file`): container `hello` có `startupProbe` httpGet `/healthz` cổng 8080 với `periodSeconds: 2`, `failureThreshold: 30`; `livenessProbe` httpGet `/healthz` 8080; `readinessProbe` đổi sang `tcpSocket` 8080 (bỏ httpGet cũ). Sidecar `log-shipper` (trong `initContainers`) có `livenessProbe` `exec` chạy `pidof tail`. `k -n ckad rollout status deploy/hello`, rồi `k -n ckad describe pod -l app=hello | grep -E 'Liveness|Readiness|Startup'` và đọc sự kiện `Startup probe failed` lúc JVM chưa nghe: vì sao nó không giết container?",
      },
      {
        id: "t3",
        text: "Coi như image hello không có shell (distroless). `P=$(k -n ckad get pod -l app=hello -o name)`; `k -n ckad debug -it $P --image=busybox:1.37 --target=hello`, trong đó chạy `ps` (thấy `java` của uid 10001 là PID 1, còn `ps` của bạn chạy bằng root) rồi `exit`. Xem `k -n ckad get $P -o jsonpath='{.spec.ephemeralContainers}'` và cột READY của Pod.",
      },
      {
        id: "t4",
        text: "Viết `~/ckad/d08/grpc-health.yaml`: Pod trần `grpc-health` trong `ckad`, image `registry.k8s.io/e2e-test-images/agnhost:2.67.0`, args `grpc-health-checking --port 5000 --http-port 8080` (xem `--help` của nó), readinessProbe và livenessProbe kiểu `grpc` cổng 5000, requests 10m/16Mi, limits 50m/32Mi. Apply, chờ Ready, đọc probe trong `describe`. Đừng gọi `/make-not-serving` trên Pod này (drill 2 làm trên Pod khác): nếu không, `restartCount` của `grpc-health` lên 1 và bạn mất bằng chứng liveness chưa từng giết container.",
      },
      {
        id: "t5",
        text: "**Tình huống hỏng.** Deployment `crashy` crash liên tục. Đọc theo thứ tự: `k -n ckad get events --sort-by=.lastTimestamp > ~/drills/d08/events.txt` (phải có dòng `BackOff` của Pod crashy; đọc nó), rồi `k -n ckad logs -p <pod crashy>`; nếu báo `unable to retrieve container logs` thì `k -n ckad logs <pod crashy>`: lưu log có dòng `FATAL` vào `~/drills/d08/crashy.log`. Tìm mã thoát của lần crash (`describe`, `Last State`) và ghi `CRASH_EXIT=<mã>` vào `~/drills/d08/answers.env`.",
      },
      {
        id: "t6",
        text: "`k -n ckad debug <pod crashy> --copy-to=crashy-debug --container=crashy -- sleep 3600`, rồi `k -n ckad exec crashy-debug -- ls /config`: app tìm tệp nào, ConfigMap đưa vào tệp nào? Sửa **ConfigMap** `crashy-config` cho có key `app.conf` (không sửa Deployment: lệnh và volume của `crashy` giữ như đề). Chờ `crashy` tự khởi động lại ở lần back-off sau (hay `k -n ckad rollout restart deploy/crashy`) và 1/1 Available. Giữ `crashy-debug` tới khi xong buổi. Xem nhãn của `crashy-debug` và vì sao không nên `--keep-labels`.",
      },
      {
        id: "t7",
        text: "Năm Pod `load-*` trông giống nhau. `k -n ckad top pod --sort-by=cpu` (metrics-server cần 1–2 phút sau khi VM bật, Pod mới cần thêm một chu kỳ đo): ghi `TOP_CPU_POD=<tên Pod ngốn CPU nhất>` vào `~/drills/d08/answers.env`, rồi xoá cả năm Pod: `k -n ckad delete pod -l app=load`.",
      },
      { id: "t8", text: "Tự kiểm: (1) `k -n ckad get deploy hello -o jsonpath='{.spec.template.spec.containers[0].startupProbe}'` có `failureThreshold` × `periodSeconds` ≥ 60 giây; `k -n ckad get pod -l app=hello` READY `2/2`, RESTARTS `0`; `k -n ckad get pod -l app=hello -o jsonpath='{.items[0].spec.ephemeralContainers[*].image}'` ra `busybox:1.37`. (2) `k -n ckad get pod grpc-health` ra `1/1 Running`, RESTARTS `0`. (3) `k -n ckad get deploy crashy` ra `1/1`, `k -n ckad get cm crashy-config -o jsonpath='{.data}'` có `app.conf`, `k -n ckad get pod crashy-debug` đang `Running`, `grep FATAL ~/drills/d08/crashy.log` và `grep BackOff ~/drills/d08/events.txt` mỗi lệnh ra dòng. (4) `k -n ckad get pod -l app=load` không còn Pod nào, `cat ~/drills/d08/answers.env` có `CRASH_EXIT=3` và `TOP_CPU_POD=<tên>` khớp `cat ~/.d08-burner`." },
    ],
    hints: [
      "Strategic merge patch (`k patch`, `--patch-file`) trộn probe mới vào probe cũ: thêm `tcpSocket` vào readinessProbe đang có `httpGet` thì bị từ chối `may not specify more than 1 handler type` (đo). Dùng `k edit` và xoá khối cũ, hay đặt `$patch: replace` trong khối readinessProbe của patch. Đừng đặt nó trên probe chưa có (startupProbe, livenessProbe): với key chưa có, khối đó bị bỏ luôn, `patched` mà template không có probe (đo).",
      "Sidecar native nằm trong `initContainers`, nên probe của `log-shipper` viết ở đó, ngay dưới `restartPolicy: Always`. Init container thường (như `wait-catalog`) không được có probe: `may not be set for init containers without restartPolicy=Always` (đo).",
      "`failureThreshold × periodSeconds` là thời gian tối đa startupProbe chờ. Mặc định 3 × 10 = 30 giây: đề đòi ít nhất 60 giây.",
      "`kubectl debug` không `-it` vẫn tạo ephemeral container và chạy lệnh rồi thôi (`k -n ckad debug $P --image=busybox:1.37 --target=hello -- ps`, đọc kết quả bằng `k logs $P -c debugger-xxxxx`). Mỗi lần gọi thêm một container mới: một cái là đủ.",
      "Probe grpc chỉ cần `grpc: {port: 5000}` (và `service:` nếu server đăng ký tên service). Cổng phải là số, không dùng tên cổng.",
      "`logs -p` báo `unable to retrieve container logs for containerd://…` nghĩa là container trước đã bị kubelet dọn (chỉ giữ một container đã chết): container hiện tại cũng đã chết, nên `k logs` không `-p` đọc chính lần crash đó.",
      "Mã thoát: `k -n ckad get pod <pod> -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}'` (khi đang `Error`, xem `.state.terminated.exitCode`).",
      "ConfigMap đổi key bằng một lệnh: `k -n ckad patch cm crashy-config --type=json -p '[{\"op\":\"move\",\"from\":\"/data/app.cfg\",\"path\":\"/data/app.conf\"}]'`. Volume configMap tự cập nhật trong Pod đang chạy (kubelet đồng bộ theo chu kỳ), nên crash lần sau đã thấy tệp mới.",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, metrics-server của CKA s20, trên cluster đúng điều kiện đầu); tên Pod và giờ của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d08\`.

**1. Probe cho hello (trước ephemeral)**

\`k -n ckad edit deploy hello\` rồi sửa hai chỗ, hay viết patch ra tệp (đây là \`~/ckad/d08/hello-probes.yaml\` của lời giải tự động):

\`\`\`yaml
spec:
  template:
    spec:
      initContainers:
      - name: log-shipper
        livenessProbe:
          exec:
            command: ["pidof", "tail"]
          periodSeconds: 10
          failureThreshold: 3
      containers:
      - name: hello
        startupProbe:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 2
          failureThreshold: 30
        livenessProbe:
          httpGet:
            path: /healthz
            port: 8080
          periodSeconds: 10
          failureThreshold: 3
        readinessProbe:
          $patch: replace
          tcpSocket:
            port: 8080
          periodSeconds: 5
\`\`\`

\`\`\`bash
k -n ckad patch deploy hello --patch-file hello-probes.yaml
# deployment.apps/hello patched
k -n ckad rollout status deploy/hello
# Waiting for deployment "hello" rollout to finish: 1 old replicas are pending termination...
# deployment "hello" successfully rolled out
k -n ckad get pod -l app=hello
# NAME                     READY   STATUS    RESTARTS   AGE
# hello-559dcc79b8-xcj7k   2/2     Running   0          7s
k -n ckad describe pod -l app=hello | grep -E 'Liveness|Readiness|Startup'
#     Liveness:     exec [pidof tail] delay=0s timeout=1s period=10s successThreshold=1 failureThreshold=3
#     Liveness:   http-get http://:8080/healthz delay=0s timeout=1s period=10s successThreshold=1 failureThreshold=3
#     Readiness:  tcp-socket :8080 delay=0s timeout=1s period=5s successThreshold=1 failureThreshold=3
#     Startup:    http-get http://:8080/healthz delay=0s timeout=1s period=2s successThreshold=1 failureThreshold=30
#   Warning  Unhealthy  2m43s  kubelet  spec.containers{hello}: Startup probe failed: Get "http://10.244.62.140:8080/healthz": context deadline exceeded (Client.Timeout exceeded while awaiting headers)
\`\`\`

Dòng \`Liveness: exec [pidof tail]\` đầu tiên là của \`log-shipper\`. Container hello chạy lúc 20:34:58, Pod Ready lúc 20:35:03: JVM nghe cổng 8080 sau khoảng 1,5 giây, startupProbe đạt ở lần thử kế tiếp, rồi readiness tcp mở đường cho traffic. Một lần startup thất bại (\`Startup probe failed … context deadline exceeded\`) lúc JVM chưa nghe là bình thường: còn 29 lần nữa mới tới giới hạn, và liveness chưa chạy chừng nào startup chưa đạt. Chỉ readinessProbe mang \`$patch: replace\` (thay nguyên probe httpGet của d02); startupProbe và livenessProbe chưa có nên trộn thường, vì \`$patch: replace\` trên key chưa có làm apiserver bỏ luôn khối đó (đo: \`patched\`, rollout, mà Pod mới không có startupProbe). \`patch\` này chạy lại trên template đã đúng thì in \`patched (no change)\` và không rollout (đo): Pod hiện tại, cùng ephemeral container của nó, được giữ.

**2. Ephemeral container trong Pod hello**

\`\`\`bash
P=$(k -n ckad get pod -l app=hello -o name)
k -n ckad debug -it $P --image=busybox:1.37 --target=hello
# Targeting container "hello". If you don't see processes from this container it may be because the container runtime doesn't support this feature.
# Defaulting debug container name to debugger-t9m94.
/ # ps
# PID   USER     TIME  COMMAND
#     1 10001     0:00 java -cp /app HelloShop
#    21 root      0:00 ps
/ # exit
k -n ckad get $P -o jsonpath='{.spec.ephemeralContainers[0].name} {.spec.ephemeralContainers[0].targetContainerName} {.spec.ephemeralContainers[0].securityContext}'; echo
# debugger-t9m94 hello {"capabilities":{"add":["SYS_PTRACE"]}}
\`\`\`

\`java\` là PID 1 vì \`--target\` cho ephemeral container vào process namespace của container hello. Ephemeral container chạy bằng user của image busybox (root, cột USER của \`ps\`) vì Pod hello không đặt \`runAsUser\`; Pod có \`securityContext.runAsUser: 10001\` thì ephemeral cũng chạy bằng 10001 (đo trên một Pod thử). Qua \`/proc/1/root/\` bạn đọc filesystem của container đích (đo trên Pod thử đó: \`ls /proc/1/root/tmp/app\` thấy tệp do container đích tạo). Cột READY vẫn \`2/2\`: ephemeral container không tính. \`k -n ckad logs $P\` giờ in \`Defaulted container "hello" out of: hello, debugger-t9m94 (ephem), wait-catalog (init), log-shipper (init)\` (đo).

**3. Pod gRPC**

\`~/ckad/d08/grpc-health.yaml\`:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: grpc-health
  namespace: ckad
  labels:
    app: grpc-health
spec:
  containers:
  - name: grpc
    image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
    args: ["grpc-health-checking", "--port", "5000", "--http-port", "8080"]
    ports:
    - name: grpc
      containerPort: 5000
    - name: http
      containerPort: 8080
    readinessProbe:
      grpc:
        port: 5000
      periodSeconds: 5
    livenessProbe:
      grpc:
        port: 5000
      periodSeconds: 10
      failureThreshold: 3
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
\`\`\`

\`\`\`bash
k apply -f grpc-health.yaml
# pod/grpc-health created
k -n ckad wait --for=condition=Ready pod/grpc-health
# pod/grpc-health condition met
\`\`\`

\`agnhost grpc-health-checking --help\` (đo) cho các cờ: \`--port\` (mặc định 5000), \`--http-port\` (mặc định 8080, có \`/make-serving\`, \`/make-not-serving\`), \`--service\`, \`--delay-unhealthy-sec\` (mặc định -1, không bao giờ tự NOT_SERVING). Pod Ready 3 giây sau khi tạo (đo); log của nó ghi mỗi lần kubelet gọi \`Check\`.

**4. crashy: events, log của lần crash, mã thoát**

\`\`\`bash
k -n ckad get events --sort-by=.lastTimestamp > ~/drills/d08/events.txt
grep crashy ~/drills/d08/events.txt | tail -4
# 63s   Normal    Created    pod/crashy-5487485686-qmzpx   Container created
# 63s   Normal    Pulled     pod/crashy-5487485686-qmzpx   Container image "busybox:1.37" already present on machine and can be accessed by the pod
# 62s   Warning   BackOff    pod/crashy-5487485686-qmzpx   Back-off restarting failed container crashy in pod crashy-5487485686-qmzpx_ckad(559bf783-039a-435f-8b9f-72908ae43272)
# 62s   Normal    Started    pod/crashy-5487485686-qmzpx   Container started
C=crashy-5487485686-qmzpx
k -n ckad logs -p $C
# unable to retrieve container logs for containerd://b892eb67b5fb…
k -n ckad logs $C | tee ~/drills/d08/crashy.log
# FATAL: cannot load config /config/app.conf: no such file
k -n ckad get pod $C -o jsonpath='{.status.containerStatuses[0].lastState.terminated.exitCode}'; echo
# 3
echo CRASH_EXIT=3 >> ~/drills/d08/answers.env
\`\`\`

Lần đo này \`logs -p\` hỏng vì container hiện tại cũng đã chết (\`STATUS Error\`), kubelet chỉ giữ một container chết và container trước đó đã bị dọn; lúc Pod ghi \`CrashLoopBackOff\` (container đang \`waiting\`) thì \`-p\` đọc được, và cả hai lệnh in cùng dòng \`FATAL\`. Mã thoát 3 là \`exit 3\` của lệnh trong \`crashy.yaml\`, như \`System.exit(3)\` của một app Java.

**5. Bản sao debug, sửa ConfigMap**

\`\`\`bash
k -n ckad debug $C --copy-to=crashy-debug --container=crashy -- sleep 3600
k -n ckad wait --for=condition=Ready pod/crashy-debug
# pod/crashy-debug condition met
k -n ckad exec crashy-debug -- ls /config
# app.cfg
k -n ckad get pod crashy-debug -o jsonpath='{.metadata.labels} {.metadata.ownerReferences} {.spec.shareProcessNamespace} {.spec.containers[0].command}'; echo
#   true ["sleep","3600"]
k -n ckad patch cm crashy-config --type=json -p '[{"op":"move","from":"/data/app.cfg","path":"/data/app.conf"}]'
# configmap/crashy-config patched
k -n ckad rollout restart deploy/crashy && k -n ckad rollout status deploy/crashy
# deployment "crashy" successfully rolled out
k -n ckad logs deploy/crashy
# crashy: loaded 2 settings from /config/app.conf
\`\`\`

App đọc \`/config/app.conf\`, ConfigMap chỉ có \`app.cfg\`: sửa ở ConfigMap (cũng có thể \`k -n ckad edit cm crashy-config\` đổi tên key). Bản sao không có nhãn, không có owner, có \`shareProcessNamespace: true\` và lệnh \`sleep 3600\` thay cho lệnh crash. Không cần \`rollout restart\` cũng được: volume configMap trong Pod đang crash được kubelet cập nhật, và lần khởi động lại sau back-off đọc thấy tệp mới (đo trên một bản sao tên khác: Pod tự chạy 50 giây sau khi sửa, Available sau 61 giây). \`--copy-to\` với \`--share-processes=false\` cũng chạy được (đo).

**6. top, xoá Pod load-***

\`\`\`bash
k -n ckad top pod --sort-by=cpu -l app=load
# NAME        CPU(cores)   MEMORY(bytes)
# load-c0c0   30m          0Mi
# load-9acc   0m           0Mi
# load-bd73   0m           0Mi
# load-cabf   0m           0Mi
# load-e076   0m           0Mi
echo TOP_CPU_POD=load-c0c0 >> ~/drills/d08/answers.env
k -n ckad delete pod -l app=load
# pod "load-9acc" deleted from ckad namespace
# …
\`\`\`

\`30m\` là đúng limit CPU của Pod bận: CFS quota chặn nó ở đó, nên \`top\` không bao giờ thấy hơn. Không cần \`-l app=load\` (\`k -n ckad top pod --sort-by=cpu\` cũng đưa \`load-c0c0\` lên đầu, đo), nhưng lọc nhãn làm bảng ngắn hơn.`,
    exam: {
      patterns: [
        "\"Deployment D trong namespace N khởi động chậm và bị liveness giết; thêm startupProbe httpGet <path> cho phép tối đa X giây\" — `k -n N edit deploy D`, `startupProbe` cùng handler với liveness, `periodSeconds × failureThreshold ≥ X`, không đụng liveness; `k -n N rollout status deploy/D`.",
        "\"Thêm livenessProbe exec chạy <lệnh> và readinessProbe tcpSocket cổng P cho container C\" — `k explain pod.spec.containers.livenessProbe.exec`; nhớ xoá handler cũ (một probe chỉ một loại); với sidecar native, probe đặt trong `initContainers`.",
        "\"Pod X chạy server gRPC cổng P; thêm readiness và liveness kiểu gRPC\" — `grpc: {port: P}` (cổng số); Pod trần không sửa probe tại chỗ được: `k get pod X -o yaml > x.yaml`, sửa, `k replace --force -f x.yaml`.",
        "\"Pod Y CrashLoopBackOff: ghi nguyên nhân vào tệp F và sửa\" — `k get events --sort-by=.lastTimestamp`, `k logs -p Y` (hỏng thì `k logs Y`), `k describe pod Y` (Last State, Exit Code), tìm thứ thiếu (ConfigMap, Secret, key, env), sửa object đó.",
        "\"Debug container C của Pod Z không có shell\" / \"tạo bản sao Z-debug với lệnh sleep để xem tệp\" — `k debug -it Z --image=busybox --target=C`; `k debug Z --copy-to=Z-debug --container=C -- sleep 3600`; `k exec Z-debug -- ls …`.",
        "\"Ghi tên Pod dùng nhiều CPU nhất trong namespace N vào tệp F\" — `k -n N top pod --sort-by=cpu --no-headers | head -1 | awk '{print $1}' > F`.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 4 phút, namespace `ckad`, không sửa gì: in 3 dòng log cuối của **mọi** container của Pod hello kèm tên container trên từng dòng; in riêng log của sidecar `log-shipper`; rồi cho biết `k -n ckad logs deploy/hello` (không cờ) đọc container nào và vì sao.",
          timeLimitMin: 4,
          solution: `\`\`\`bash
k -n ckad logs deploy/hello --all-containers --prefix --tail=2
# [pod/hello-559dcc79b8-jwg7z/wait-catalog] Address: 10.101.94.107
# [pod/hello-559dcc79b8-jwg7z/wait-catalog]
# [pod/hello-559dcc79b8-jwg7z/log-shipper] 2026-11-29T20:49:01.544550887Z 192.168.252.37 GET /healthz 200
# [pod/hello-559dcc79b8-jwg7z/log-shipper] 2026-11-29T20:49:11.541521049Z 192.168.252.37 GET /healthz 200
# [pod/hello-559dcc79b8-jwg7z/hello] Picked up JAVA_TOOL_OPTIONS: -Xmx64m
# [pod/hello-559dcc79b8-jwg7z/hello] hello-shop 1.1 lắng nghe :8080, uid=10001
# [pod/hello-559dcc79b8-jwg7z/debugger-f29kd]     1 10001     0:00 java -cp /app HelloShop
# [pod/hello-559dcc79b8-jwg7z/debugger-f29kd]    21 root      0:00 ps
k -n ckad logs deploy/hello -c log-shipper --tail=2
# 2026-11-29T20:49:01.544550887Z 192.168.252.37 GET /healthz 200
# 2026-11-29T20:49:11.541521049Z 192.168.252.37 GET /healthz 200
k -n ckad logs deploy/hello --tail=2
# Defaulted container "hello" out of: hello, debugger-f29kd (ephem), wait-catalog (init), log-shipper (init)
# Picked up JAVA_TOOL_OPTIONS: -Xmx64m
# hello-shop 1.1 lắng nghe :8080, uid=10001
\`\`\`
Đo với \`--tail=2\` (đề hỏi 3 thì \`--tail=3\`). \`--all-containers\` gồm cả init container đã xong (\`wait-catalog\`), sidecar và ephemeral container; \`--prefix\` gắn \`[pod/<tên>/<container>]\`. Không cờ thì kubectl đọc container mặc định: annotation \`kubectl.kubernetes.io/default-container\` nếu có, không thì container đầu trong \`spec.containers\` (\`hello\`); sidecar nằm trong \`initContainers\` nên không bao giờ là mặc định. Log của \`log-shipper\` toàn là \`GET /healthz\`: livenessProbe httpGet của hello gọi \`/healthz\` mỗi 10 giây và app ghi mọi request vào access log; readiness \`tcpSocket\` chỉ mở kết nối nên không để lại dòng nào. Drill này không đổi gì nên lab không chấm.`,
        },
        {
          text: "Trong 6 phút, namespace `ckad`: tạo Pod `drill-grpc` như `grpc-health` (agnhost `grpc-health-checking`, readiness và liveness grpc cổng 5000). Khi Ready, gọi `http://<IP Pod>:8080/make-not-serving` từ cka-cp và theo dõi `k -n ckad get pod drill-grpc -w`: bao lâu thì READY thành `0/1`, bao lâu thì RESTARTS tăng, và sau khi khởi động lại thì sao? Đọc events của Pod. Xoá `drill-grpc` (đừng làm trên `grpc-health`).",
          timeLimitMin: 6,
          solution: `\`\`\`bash
sed -e 's/name: grpc-health$/name: drill-grpc/' -e 's/app: grpc-health/app: drill-grpc/' ~/ckad/d08/grpc-health.yaml | k apply -f -
k -n ckad wait --for=condition=Ready pod/drill-grpc
IP=$(k -n ckad get pod drill-grpc -o jsonpath='{.status.podIP}')
curl -s http://$IP:8080/make-not-serving; echo
for i in $(seq 1 8); do k -n ckad get pod drill-grpc --no-headers; sleep 5; done
# drill-grpc   1/1   Running   0     …     (0–10 giây)
# drill-grpc   0/1   Running   0     …     (15–25 giây)
# drill-grpc   1/1   Running   1     …     (từ 30 giây)
k -n ckad get events --field-selector involvedObject.name=drill-grpc --sort-by=.lastTimestamp | tail -5
# Warning   Unhealthy   pod/drill-grpc   Readiness probe failed: service unhealthy (responded with "NOT_SERVING")
# Warning   Unhealthy   pod/drill-grpc   Liveness probe failed: service unhealthy (responded with "NOT_SERVING")
# Normal    Killing     pod/drill-grpc   Container grpc failed liveness probe, will be restarted
# Warning   Unhealthy   pod/drill-grpc   Readiness probe failed: timeout: failed to connect service "10.244.62.134:5000" within 1s: context deadline exceeded
k -n ckad delete pod drill-grpc
\`\`\`
Đo trên một Pod cùng spec (tên khác): 15 giây sau \`/make-not-serving\` Pod thành \`0/1\` (readiness \`periodSeconds: 5\` × \`failureThreshold: 3\`), 30 giây sau container bị khởi động lại (liveness 10 × 3), và process mới trả SERVING nên Pod về \`1/1\` với RESTARTS 1. Dòng \`failed to connect … within 1s\` là readiness gọi đúng lúc process mới chưa nghe (\`timeoutSeconds: 1\` mặc định). Cùng một tín hiệu cho hai probe nghĩa là "không phục vụ" bị chữa bằng khởi động lại; với app thật, readiness nên phản ánh "tạm thời chưa nhận việc" còn liveness chỉ phản ánh "đã hỏng không tự hồi được" (Spring Boot tách hai trạng thái này thành \`ReadinessState\` và \`LivenessState\`). Làm drill này trên Pod riêng: làm trên \`grpc-health\` của t4 thì RESTARTS của nó lên 1.`,
        },
      ],
    },
    tips: [
      "Chép khối probe từ trang Configure Liveness, Readiness and Startup Probes (kubernetes.io, mục *Define a TCP liveness probe*, *Define a gRPC liveness probe*, *Protect slow starting containers with startup probes*) rồi sửa số: nhanh hơn gõ từ đầu và không sai thụt lề.",
      "`k explain pod.spec.containers.startupProbe --recursive | less` khi quên tên trường (`failureThreshold`, `periodSeconds`, `grpc.service`). Một probe chỉ được một handler (`httpGet`, `tcpSocket`, `exec` hay `grpc`).",
      "Pod trần không đổi được probe tại chỗ (`spec` của Pod gần như bất biến): `k get pod X -o yaml > x.yaml`, sửa, `k replace --force -f x.yaml` (xoá rồi tạo lại). Với Deployment thì `k edit` là đủ, kèm `k rollout status`.",
      "`k get events --sort-by=.lastTimestamp` in cũ trước mới sau: đọc từ dưới lên. Thêm `--field-selector involvedObject.name=<pod>` hay `type=Warning` để bớt nhiễu; events chỉ sống khoảng một giờ.",
      "`kubectl debug` mỗi lần thêm một ephemeral container mới và không xoá được: đặt tên bằng `-c dbg` để lần sau `k attach -it <pod> -c dbg` thay vì tạo cái nữa (container còn chạy mới attach được).",
      "Đừng `--keep-labels` với `--copy-to` khi Pod gốc thuộc một ReplicaSet: ReplicaSet nhận bản sao làm con rồi xoá nó vì thừa replica (đo). Muốn bản sao nhận traffic thì gắn nhãn khác và tạo Service riêng.",
    ],
    outcome: {
      md: `\`deploy/hello\` có đủ ba probe và sidecar có liveness exec; Pod hello hiện tại mang ephemeral container \`busybox:1.37\`; Pod \`grpc-health\` có probe grpc; \`crashy\` chạy sau khi sửa ConfigMap, \`crashy-debug\` là bản sao để soi; năm Pod \`load-*\` đã xoá.`,
      projectDelta: "Không thêm mảnh project mới: hello có probe đúng loại cho một app Java (startup thay cho initialDelaySeconds dài, liveness chỉ hỏi về process), sidecar được canh bằng liveness exec, và bạn có quy trình debug Pod không có shell (ephemeral) và Pod crash ngay khi chạy (bản sao `--copy-to`). Buổi d09 chuyển sang securityContext, capabilities và Pod Security Admission.",
    },
    review: [
      {
        q: "Một service Spring Boot cần 40–90 giây để khởi động, tuỳ CPU. Vì sao `startupProbe` (`periodSeconds: 5`, `failureThreshold: 24`) tốt hơn `livenessProbe` với `initialDelaySeconds: 90`?",
        a: "`initialDelaySeconds: 90` bắt mọi lần khởi động chờ đủ 90 giây mới bắt đầu kiểm (Pod Ready muộn kể cả khi app lên sau 40 giây) và vẫn giết app vào hôm nó cần 95 giây. Startup probe cho tối đa 5 × 24 = 120 giây, nhưng đạt ngay lần đầu app trả 200; trong lúc đó liveness và readiness chưa chạy, và sau khi đạt thì startup không chạy nữa, liveness lại có chu kỳ ngắn như bình thường. Đo trên hello (JVM nhỏ, CPU 100m): nghe cổng sau 1,5 giây, Ready sau 5 giây, dù cửa sổ startup là 60 giây.",
      },
      {
        q: "Vì sao liveness không nên kiểm DB, còn readiness thì có thể? Spring Boot Actuator tách hai việc đó thế nào?",
        a: "Liveness hỏng thì kubelet khởi động lại container. DB chết mà liveness kiểm DB thì mọi Pod bị khởi động lại liên tục, không sửa được DB, còn cắt mọi request đang chạy (đo kiểu hình phạt: liveness sai giết sidecar khoẻ mỗi 30 giây; Pod gRPC NOT_SERVING bị khởi động lại sau 30 giây). Readiness hỏng chỉ rút Pod khỏi endpoint, nên nó hợp để nói \"tạm thời chưa nhận việc\". Actuator có `/actuator/health/liveness` (chỉ `LivenessState` của app) và `/actuator/health/readiness` (`ReadinessState`, thêm kiểm phụ thuộc qua `management.endpoint.health.group.readiness.include`), tự bật trên Kubernetes.",
      },
      {
        q: "Container Java của bạn dùng image distroless (không có `sh`). Làm sao xem tiến trình và tệp của nó, và thứ bạn thêm vào Pod còn lại đến bao giờ?",
        a: "`kubectl debug -it <pod> --image=busybox:1.37 --target=<container>`: thêm một ephemeral container chung process namespace với container đích, nên `ps` thấy `java` là PID 1 và `/proc/1/root/` là filesystem của nó (đo: `1 10001 java -cp /app HelloShop`, capability `SYS_PTRACE` của profile `general`; `ls /proc/1/root/…` đo trên một Pod thử). Ephemeral container không có resources/probe/cổng, không tính vào READY, không xoá được: nó nằm trong `spec.ephemeralContainers` tới khi Pod mất (rollout tạo Pod mới không có nó). Mỗi lần `debug` thêm một cái mới.",
      },
      {
        q: "Pod của Deployment crash ngay khi khởi động. `kubectl debug <pod> --copy-to=x --container=app -- sleep 3600` cho bạn gì, và vì sao `--keep-labels` là bẫy?",
        a: "Một Pod trần mới chép spec (volume, env, resources, init container) với lệnh của `app` thay bằng `sleep 3600`, nên bạn `exec` vào và thấy đúng những gì app gốc thấy (ở đây: `/config` chỉ có `app.cfg`). Đo trên 1.37.2: bản sao không có nhãn, annotation, owner, probe; `shareProcessNamespace: true`; xếp lịch lại tự do. Với `--keep-labels`, ReplicaSet thấy Pod mồ côi khớp selector, nhận làm con rồi xoá vì thừa replica ngay cùng giây (đo: `Deleted pod: x-crashy-debug2`), và bản sao còn có thể nhận traffic của Service.",
      },
      {
        q: "Trên Pod CrashLoopBackOff của buổi này, `kubectl logs -p` có lúc báo `unable to retrieve container logs`. Vì sao, và bạn lấy log, mã thoát của lần crash bằng gì?",
        a: "Kubelet chỉ giữ một container đã chết cho mỗi container của Pod. App thoát sau vài mili giây, nên phần lớn thời gian chờ back-off container hiện tại cũng đã chết (STATUS `Error`), bản trước đã bị dọn, và `-p` (container trước) không còn gì; `k logs` (không `-p`) đọc chính lần crash vừa rồi (đo trên 1.37.2). Chỉ khi container đang `waiting` (STATUS `CrashLoopBackOff`) thì `-p` đọc được. Mã thoát: `describe` (Last State: Terminated, Exit Code: 3) hay `.status.containerStatuses[0].lastState.terminated.exitCode`.",
      },
    ],
  },
];
