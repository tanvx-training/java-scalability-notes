// Chặng d6 — Tốc độ. d14 đầy đủ, d15 còn khung.
import { skeleton } from "./skeleton.js";

export const sessions = [
  // ───────────────────────────── d14 ─────────────────────────────
  {
    id: "d14",
    stage: "st-d6",
    title: "Kỹ năng phòng thi CKAD: imperative, dry-run, explain, context, 15 câu bấm giờ",
    durationMin: 75,
    domain: null,
    competencies: [],
    requires: ["d13"],
    status: "published",
    pieces: [],
    goals: [
      "Tạo mọi tài nguyên phổ biến bằng lệnh imperative và `--dry-run=client -o yaml`.",
      "Đổi context và namespace đúng lúc, đặt alias, tra docs nhanh bằng `explain` và trang kubernetes.io.",
      "Làm một bộ 15 câu ngắn bấm giờ trong khoảng 30 phút.",
    ],
    skills: [
      { skill: "ex-imperative-dryrun", level: "Gõ được không tra" },
      { skill: "ex-explain-fields", level: "Gõ được không tra" },
      { skill: "ex-context-namespace", level: "Gõ được không tra" },
      { skill: "ex-docs-lookup", level: "Tìm được trong 30 giây" },
    ],
    uses: [],
    foundation: null,
    mindset: `d01–d13 dạy từng mảng của đề CKAD. Buổi này không dạy object mới. Nó luyện cách làm bài: 15 câu ngắn trong namespace \`ckad-speed\`, mỗi câu một object hay một thao tác, bấm giờ cả bộ. Đề thật có khoảng 15–20 câu trong 2 giờ, nghĩa là trung bình 6–8 phút một câu, mà mỗi câu thật thường gồm hai ba việc nhỏ như ở đây. Ai tạo được một Pod có resources trong 2 phút thì còn thời gian đọc đề và kiểm lại; ai viết YAML từ trang trắng thì hết giờ ở câu thứ mười.

**Phòng thi là ngân sách thời gian: imperative trước, YAML sau.** Giống Spring Initializr sinh khung project rồi bạn chỉ sửa phần riêng, \`kubectl create\`/\`run\`/\`expose\` sinh đúng cấu trúc object (apiVersion, kind, selector khớp nhãn template), bạn chỉ thêm phần lệnh không có cờ. Đo được: máy chạy cả 15 câu trong khoảng 47 giây: phần lớn là chờ hai lần rollout của \`s02\` (10,7 giây và 29,3 giây), mỗi câu còn lại dưới 1 giây. Thời gian của bạn là thời gian gõ và đọc, không phải thời gian của cluster. Thứ tự cho mỗi câu:
- có lệnh và cờ cho mọi thứ đề đòi → gõ thẳng (\`create cm --from-literal\`, \`create quota --hard\`, \`create role --verb --resource\`, \`expose --port --target-port\`, \`label\`, \`annotate\`, \`set env\`, \`set resources\`, \`patch\`);
- thiếu cờ cho một trường → \`$do > tệp.yaml\`, sửa đúng trường đó trong vim, \`apply\`. Ở d14 đó là resources của Pod trần, \`completions\`/\`parallelism\` của Job, \`envFrom\` và \`serviceAccountName\` của Pod.

Hai điều đo được khi sinh YAML: \`k run s01 … -l tier=tools\` **thay** nhãn mặc định \`run=s01\` chứ không thêm vào; \`$do\` của kubectl 1.37 không còn dòng \`creationTimestamp: null\` nhưng vẫn có \`resources: {}\` và \`status: {}\`, chỗ bạn thay bằng requests/limits. Với Pod, Job, CronJob, cách nhanh hơn cả vim là \`k set resources --local -f - … -o yaml\` trong một đường ống (drill 1 và 2 đo: Pod và Job tạo ra có đúng \`{"limits":{"cpu":"50m","memory":"32Mi"},"requests":{"cpu":"10m","memory":"16Mi"}}\`).

**\`$do\` và \`explain\` thay cho trí nhớ.** Không ai nhớ hết tên trường. \`k explain <resource>.<đường dẫn>\` in một dòng \`FIELD: <tên> <kiểu>\` cùng mô tả, đủ để biết trường nằm ở đâu và kiểu gì: drill 1 đo \`k explain deploy.spec.strategy.rollingUpdate.maxSurge\` ra \`FIELD: maxSurge <IntOrString>\`, nghĩa là \`25%\` và \`1\` đều hợp lệ. Không nhớ đường dẫn thì tìm theo từ khoá: \`k explain job.spec | grep -A1 ttl\` tìm ra \`ttlSecondsAfterFinished\` trong vài giây (drill 2). Câu s03 cũng không cần trí nhớ: Deployment \`s02\` không khai \`containerPort\`, nên cổng không nằm trong spec mà ở chính ứng dụng: agnhost in cổng nó nghe vào log lúc khởi động, và \`--help\` của nó ghi cổng mặc định. Đọc cluster nhanh hơn đoán.

**Đổi context và namespace là điểm mất ngớ ngẩn nhất.** Đề thật bắt đầu mỗi câu bằng một lệnh \`kubectl config use-context …\`: bỏ qua nó thì bạn làm đúng việc trên sai cluster, và câu đó 0 điểm dù YAML hoàn hảo. Cluster này chỉ có một, nên s14 luyện phần còn lại: tạo context mà **không** chuyển sang nó. Đo: context admin của ubuntu là \`kubernetes-admin@kubernetes\`, cluster \`kubernetes\`, user \`kubernetes-admin\`, **namespace \`shop\`**. Nghĩa là \`k get pod\` không có \`-n\` đang đọc \`shop\`, không phải \`default\`. Nếu bạn "tiện tay" chạy \`kubectl config set-context --current --namespace=ckad-speed\`, mọi lệnh thiếu \`-n\` sau đó rơi vào \`ckad-speed\`; đó là lỗi cần tự bắt (đặt lại bằng \`kubectl config set-context --current --namespace=shop\`). Thói quen an toàn: luôn gõ \`-n <ns>\` trong lệnh; cần một context khác cho một lệnh thì dùng \`--context=speed\` (drill 2 đo: \`k --context=speed get pod s01\` đọc \`ckad-speed\`, \`current-context\` vẫn là \`kubernetes-admin@kubernetes\`).

**Quota vừa khít làm rollout chờ.** \`s10\` đặt \`pods=10\` trong \`ckad-speed\`. Lúc s13 đổi env của \`s02\`, rollout cần thêm một Pod surge. Đo khi chạy cả bộ: từ \`deployment.apps/s02 env updated\` tới lúc replica mới đầu tiên được cập nhật mất khoảng 20 giây, rồi rollout tự đi tiếp (s13 tốn 29,3 giây, s02 lúc đầu chỉ 10,7). Cơ chế đáng nghi đầu tiên là quota: lúc đó hai Pod cũ của lần rollout trước (\`set resources\`) còn đang kết thúc (agnhost in \`Awaiting pod deletion\` khi nhận SIGTERM) và Pod của Job \`s06\` vừa tạo còn chạy, nên số Pod mà quota đếm có thể chạm 10. Khi đó Pod surge bị admission từ chối và ReplicaSet ghi một event \`FailedCreate\` với lời \`exceeded quota\`, rồi tự thử lại khi Pod cũ biến mất. Thấy rollout đứng, đọc \`k get events\` và \`k get quota\` trước khi sửa thứ khác.`,
    refs: [
      { label: "CKAD Study Guide, chương 1 (Thông tin kỳ thi và tài nguyên học tập)", href: "#/docs/ckadbook-01" },
      { label: "CKAD Study Guide, chương 3 (Interacting with Kubernetes)", href: "#/docs/ckadbook-03" },
      { label: "Bài lộ trình CKAD: Học thuộc imperative commands", href: "#/roadmap/ckad/w8-1" },
      { label: "Bài lộ trình CKAD: Luyện kubectl explain và tra cứu nhanh kubernetes.io/docs", href: "#/roadmap/ckad/w8-2" },
      { label: "Bài lộ trình CKAD: Luyện vim: sửa YAML, copy/paste block, undo", href: "#/roadmap/ckad/w8-6" },
      { label: "kubernetes.io: kubectl Quick Reference", href: "https://kubernetes.io/docs/reference/kubectl/quick-reference/" },
      { label: "kubernetes.io: Configure Access to Multiple Clusters (kubeconfig, context)", href: "https://kubernetes.io/docs/tasks/access-application-cluster/configure-access-multiple-clusters/" },
      { label: "kubernetes.io: kubectl explain", href: "https://kubernetes.io/docs/reference/kubectl/generated/kubectl_explain/" },
    ],
    tasks: [
      {
        id: "t1",
        text: "Điều kiện đầu: bạn đã xong d01–d13; `kubectl config current-context` là context admin ban đầu (ghi lại tên và namespace của nó, ví dụ `kubernetes-admin@kubernetes`, namespace `shop`) và chưa có context `speed`. Dựng đề bên dưới trước, rồi trên cka-cp: `alias k=kubectl`, `export do=\"--dry-run=client -o yaml\"`, `cat ~/ckad/d14/README.txt`. Bấm đồng hồ ở đây; mục tiêu cả bộ 30 phút. Luật chung: mọi object ở namespace `ckad-speed` (trừ s14), mọi Pod (kể cả Pod do Deployment, Job tạo) có requests `cpu=10m,memory=16Mi`, limits `cpu=50m,memory=32Mi`.\n\n**Chuẩn bị (làm trước):** namespace `ckad-speed` trống và tờ đề 15 câu `~/ckad/d14/README.txt` (token ở s05 là chuỗi ví dụ cố định; ở đề thật nó sinh ngẫu nhiên). Image busybox và agnhost nên có sẵn trên hai worker.\n```bash\nmkdir -p ~/ckad/d14 ~/drills/d14\nkubectl create -f - <<'EOF'\napiVersion: v1\nkind: Namespace\nmetadata:\n  name: ckad-speed\n  labels:\n    app.kubernetes.io/part-of: ckad\n    ckad.devprep.io/d14-setup: \"1\"\nEOF\ncat > ~/ckad/d14/README.txt <<'EOF'\nd14 — kỹ năng phòng thi: 15 câu ngắn, bấm giờ cả bộ (mục tiêu 30 phút). Làm trên cka-cp.\n\nChuẩn bị (10 giây):\n  alias k=kubectl\n  export do=\"--dry-run=client -o yaml\"\n\nLuật chung:\n  - Mọi object ở namespace ckad-speed (trừ s14). Tên object đúng như đề.\n  - Mọi Pod (kể cả Pod do Deployment, Job tạo) có requests cpu=10m,memory=16Mi và limits cpu=50m,memory=32Mi.\n  - Image: busybox:1.37 và registry.k8s.io/e2e-test-images/agnhost:2.67.0 (đã có trên hai worker).\n  - Imperative trước, cần thì $do ra YAML rồi sửa. Tra trường bằng kubectl explain.\n\nNhóm A (mục tiêu 8 phút)\n  s01  Pod s01: busybox:1.37 chạy lệnh sleep 3600, nhãn tier=tools.\n  s02  Deployment s02: agnhost 2.67.0 chạy /agnhost serve-hostname, 2 replica.\n  s03  Service s02 (expose Deployment s02): cổng 80, targetPort là cổng serve-hostname đang nghe (tự tìm).\n  s04  ConfigMap s04: MODE=fast, LEVEL=3.\n  s05  Secret generic s05: key token, giá trị là chuỗi sau dấu = ở dòng dưới:\n       token=Zt8KqW3mPx5RvN7cLb2HdY9a\n\nNhóm B (mục tiêu 10 phút)\n  s06  Job s06: busybox:1.37 chạy echo done, completions 3, parallelism 3.\n  s07  CronJob s07: busybox:1.37 chạy date, schedule */30 * * * *, rồi tạm dừng nó (suspend: true).\n  s08  Pod s08: busybox:1.37 chạy sleep 3600, nạp mọi khoá của ConfigMap s04 làm biến môi trường (envFrom).\n  s09  ServiceAccount s09; Pod s09 (busybox:1.37, sleep 3600) chạy bằng ServiceAccount đó.\n  s10  ResourceQuota s10: pods=10, requests.cpu=1.\n\nNhóm C (mục tiêu 12 phút)\n  s11  Role s11 cho get, list pods; RoleBinding s11 gắn Role đó cho ServiceAccount s09.\n       Kiểm: k auth can-i list pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09\n  s12  Thêm nhãn checked=yes và annotation owner=exam vào Pod s01.\n  s13  Đặt biến MODE=exam cho Deployment s02; chờ rollout xong.\n  s14  Trong kubeconfig của bạn, tạo context speed: cluster và user giống context hiện tại, namespace ckad-speed.\n       KHÔNG chuyển sang nó: current-context phải vẫn là context hiện tại.\n  s15  Kiểu dữ liệu của trường pod.spec.securityContext.runAsUser là gì? Ghi vào ~/drills/d14/answers.env dạng\n       EXPLAIN_TYPE=<kiểu> (đọc từ cluster, đừng đoán).\nEOF\n```",
      },
      {
        id: "t2",
        text: "Nhóm A (8 phút). s01: Pod `s01`, busybox:1.37 chạy `sleep 3600`, nhãn `tier=tools`. s02: Deployment `s02`, agnhost 2.67.0 chạy `/agnhost serve-hostname`, 2 replica. s03: Service `s02` (expose Deployment `s02`) cổng 80, `targetPort` là cổng serve-hostname đang nghe (tự tìm). s04: ConfigMap `s04` với `MODE=fast`, `LEVEL=3`. s05: Secret generic `s05`, key `token`, giá trị là chuỗi sau `token=` trong README.txt.",
      },
      {
        id: "t3",
        text: "Nhóm B (10 phút). s06: Job `s06`, busybox:1.37 chạy `echo done`, `completions: 3`, `parallelism: 3`. s07: CronJob `s07`, busybox:1.37 chạy `date`, schedule `*/30 * * * *`, rồi tạm dừng (`suspend: true`). s08: Pod `s08` (busybox:1.37, `sleep 3600`) nạp mọi khoá của ConfigMap `s04` làm biến môi trường (`envFrom`). s09: ServiceAccount `s09` và Pod `s09` (busybox:1.37, `sleep 3600`) chạy bằng nó. s10: ResourceQuota `s10` với `pods=10`, `requests.cpu=1`.",
      },
      {
        id: "t4",
        text: "Nhóm C, phần 1. s11: Role `s11` cho `get`, `list` pods và RoleBinding `s11` gắn nó cho ServiceAccount `s09`; kiểm bằng `k auth can-i list pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09` (yes) và `delete` (no). s12: thêm nhãn `checked=yes` và annotation `owner=exam` vào Pod `s01`. s13: đặt biến `MODE=exam` cho Deployment `s02`, chờ rollout xong.",
      },
      {
        id: "t5",
        text: "s14: trong kubeconfig của bạn, tạo context `speed` với cluster và user giống context hiện tại, namespace `ckad-speed`. **Không** chuyển sang nó: current-context phải vẫn là context ban đầu, và namespace của context ban đầu không đổi.",
      },
      {
        id: "t6",
        text: "s15: kiểu dữ liệu của trường `pod.spec.securityContext.runAsUser` là gì? Đọc bằng `kubectl explain` (đừng đoán), ghi vào `~/drills/d14/answers.env` dạng `EXPLAIN_TYPE=<kiểu>`. Dừng đồng hồ; nhóm C (s11–s15) mục tiêu 12 phút.",
      },
      { id: "t7", text: "Tự kiểm: (1) `k -n ckad-speed get pod,deploy,svc,cm,secret,job,cronjob,sa,role,rolebinding,quota` có đủ object s01–s13 (`s02` là Deployment 2/2 và Service, `s09` là ServiceAccount và Pod); `k -n ckad-speed get deploy s02 -o jsonpath='{.spec.template.spec.containers[0].env}'` có `MODE=exam`. (2) `k -n ckad-speed exec s08 -- printenv MODE LEVEL` ra `fast` và `3`; `k auth can-i list pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09` ra `yes`, `delete` ra `no`. (3) `k config get-contexts` có `speed` (namespace `ckad-speed`) mà dấu `*` vẫn ở context ban đầu, và `k config view --minify -o jsonpath='{..namespace}'` vẫn ra namespace ban đầu. (4) `k -n ckad-speed get pod -o jsonpath='{range .items[*]}{.metadata.name} {.spec.containers[*].resources}{\"\\n\"}{end}'` cho thấy mọi Pod có 10m/16Mi – 50m/32Mi, và `EXPLAIN_TYPE` trong `~/drills/d14/answers.env` khớp dòng `FIELD:` của `k explain pod.spec.securityContext.runAsUser`." },
    ],
    hints: [
      "Câu nào lệnh có cờ cho mọi thứ thì gõ thẳng; thiếu cờ cho một trường thì `$do > sNN.yaml`, sửa đúng trường đó, `k apply -f sNN.yaml`. Đừng mở trang trắng.",
      "`kubectl run` không có cờ requests/limits. Sửa `resources: {}` trong YAML, hay đi một đường ống: `k run … $do | k set resources --local -f - --requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi -o yaml | k apply -f -`.",
      "Cổng của serve-hostname: `k -n ckad-speed logs deploy/s02 | grep 'Serving on port'`. Deployment không khai `containerPort`, nên `expose` không tự biết; không có `--target-port` thì targetPort bằng `--port`.",
      "`completions` và `parallelism` không có cờ ở `k create job`: thêm hai dòng dưới `spec:` của Job (không phải của template). Thiếu `parallelism` thì mặc định 1: ba Pod chạy lần lượt.",
      "`k create cronjob` không có cờ suspend: tạo xong thì `k patch cronjob s07 -p '{\"spec\":{\"suspend\":true}}'`.",
      "Context: `kubectl config get-contexts` cho tên cluster và user (cột CLUSTER, AUTHINFO). `kubectl config set-context speed --cluster=… --user=… --namespace=ckad-speed` tạo mà không chuyển; `use-context` mới chuyển.",
      "Tìm trường theo từ khoá: `k explain pod.spec.securityContext | grep -i user`, rồi `k explain pod.spec.securityContext.runAsUser`: kiểu nằm trong `<…>` của dòng FIELD.",
    ],
    solution: `Output là của máy soạn bài (2026-12-05, Kubernetes 1.37.2, trên cluster đúng điều kiện đầu); tên Pod, IP và tuổi của bạn sẽ khác, token cũng khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d14\`:

\`\`\`bash
alias k=kubectl
export do="--dry-run=client -o yaml"
cd ~/ckad/d14
\`\`\`

**Nhóm A (s01–s05)**

s01: \`kubectl run\` không có cờ resources, nên sinh YAML rồi thay \`resources: {}\`.

\`\`\`bash
k -n ckad-speed run s01 --image=busybox:1.37 -l tier=tools $do --command -- sleep 3600 > s01.yaml
vim s01.yaml
\`\`\`

\`~/ckad/d14/s01.yaml\` sau khi sửa:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  labels:
    tier: tools
  name: s01
  namespace: ckad-speed
spec:
  containers:
  - command:
    - sleep
    - "3600"
    image: busybox:1.37
    name: s01
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
\`\`\`

\`\`\`bash
k apply -f s01.yaml
# pod/s01 created
k -n ckad-speed create deploy s02 --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 -- /agnhost serve-hostname
# deployment.apps/s02 created
k -n ckad-speed set resources deploy s02 --requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi
# deployment.apps/s02 resource requirements updated
k -n ckad-speed rollout status deploy s02
# deployment "s02" successfully rolled out
k -n ckad-speed logs deploy/s02 | grep 'Serving on port'
# Found 4 pods, using pod/s02-76bb9d7f54-chf5c
# I1205 03:58:41.946133       1 log.go:244] Serving on port 9376.
k -n ckad-speed expose deploy s02 --port 80 --target-port 9376
# service/s02 exposed
k -n ckad-speed get endpointslices -l kubernetes.io/service-name=s02
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS                                               AGE
# s02-6jkcc   IPv4          9376    10.244.95.145,10.244.62.162,10.244.95.154 + 1 more...   1s
k -n ckad-speed create cm s04 --from-literal=MODE=fast --from-literal=LEVEL=3
# configmap/s04 created
grep token= ~/ckad/d14/README.txt
k -n ckad-speed create secret generic s05 --from-literal=token=<chuỗi sau token= trong README.txt>
# secret/s05 created
\`\`\`

\`set resources\` sau \`create deploy\` làm Deployment rollout thêm một lần: "Found 4 pods" là hai Pod mới cộng hai Pod cũ còn đang kết thúc, và EndpointSlice ngay sau đó còn liệt kê cả IP của chúng (\`+ 1 more...\`; Pod đang kết thúc có \`ready: false\`). \`expose\` không có \`--target-port\` thì targetPort bằng 80, nơi không ai nghe. \`--from-literal\` nhận chuỗi thô: đừng tự mã base64 trước.

**Nhóm B (s06–s10)**

s06: \`k create job\` không có cờ \`completions\`, \`parallelism\`:

\`\`\`bash
k -n ckad-speed create job s06 --image=busybox:1.37 $do -- echo done > s06.yaml
vim s06.yaml
\`\`\`

\`~/ckad/d14/s06.yaml\` sau khi sửa (hai dòng mới dưới \`spec:\` của Job, resources trong container):

\`\`\`yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: s06
  namespace: ckad-speed
spec:
  completions: 3
  parallelism: 3
  template:
    metadata: {}
    spec:
      containers:
      - command:
        - echo
        - done
        image: busybox:1.37
        name: s06
        resources:
          requests:
            cpu: 10m
            memory: 16Mi
          limits:
            cpu: 50m
            memory: 32Mi
      restartPolicy: Never
status: {}
\`\`\`

\`\`\`bash
k apply -f s06.yaml
# job.batch/s06 created
k -n ckad-speed create cronjob s07 --image=busybox:1.37 --schedule='*/30 * * * *' -- date
# cronjob.batch/s07 created
k -n ckad-speed patch cronjob s07 -p '{"spec":{"suspend":true}}'
# cronjob.batch/s07 patched
k -n ckad-speed run s08 --image=busybox:1.37 $do --command -- sleep 3600 > s08.yaml
vim s08.yaml
\`\`\`

\`~/ckad/d14/s08.yaml\` sau khi sửa (thêm \`envFrom\` và resources):

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  labels:
    run: s08
  name: s08
  namespace: ckad-speed
spec:
  containers:
  - command:
    - sleep
    - "3600"
    envFrom:
    - configMapRef:
        name: s04
    image: busybox:1.37
    name: s08
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
\`\`\`

\`\`\`bash
k apply -f s08.yaml
# pod/s08 created
k -n ckad-speed create sa s09
# serviceaccount/s09 created
k -n ckad-speed run s09 --image=busybox:1.37 $do --command -- sleep 3600 > s09.yaml
vim s09.yaml
\`\`\`

\`~/ckad/d14/s09.yaml\` sau khi sửa (thêm \`serviceAccountName\` và resources):

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  labels:
    run: s09
  name: s09
  namespace: ckad-speed
spec:
  serviceAccountName: s09
  containers:
  - command:
    - sleep
    - "3600"
    image: busybox:1.37
    name: s09
    resources:
      requests:
        cpu: 10m
        memory: 16Mi
      limits:
        cpu: 50m
        memory: 32Mi
  dnsPolicy: ClusterFirst
  restartPolicy: Always
status: {}
\`\`\`

\`\`\`bash
k apply -f s09.yaml
# pod/s09 created
k -n ckad-speed create quota s10 --hard=pods=10,requests.cpu=1
# resourcequota/s10 created
k -n ckad-speed wait --for=condition=complete job/s06 --timeout=120s
# job.batch/s06 condition met
\`\`\`

Bỏ dòng \`parallelism: 3\` thì Job chạy ba Pod lần lượt (\`parallelism\` còn 1, đo). \`schedule\` có dấu \`*\` nên phải nằm trong nháy (đơn hay kép), kẻo shell mở rộng thành tên tệp. Quota có \`requests.cpu\` thì mọi Pod mới trong \`ckad-speed\` phải khai cpu request, nếu không bị từ chối ngay: đó là lý do cả bộ đòi resources từ đầu.

**Nhóm C (s11–s15)**

\`\`\`bash
k -n ckad-speed create role s11 --verb=get,list --resource=pods
# role.rbac.authorization.k8s.io/s11 created
k -n ckad-speed create rolebinding s11 --role=s11 --serviceaccount=ckad-speed:s09
# rolebinding.rbac.authorization.k8s.io/s11 created
k auth can-i list pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09
# yes
k auth can-i delete pods -n ckad-speed --as=system:serviceaccount:ckad-speed:s09
# no
k -n ckad-speed label pod s01 checked=yes
# pod/s01 labeled
k -n ckad-speed annotate pod s01 owner=exam
# pod/s01 annotated
k -n ckad-speed set env deploy/s02 MODE=exam
# deployment.apps/s02 env updated
k -n ckad-speed rollout status deploy/s02
# deployment "s02" successfully rolled out
kubectl config get-contexts
# CURRENT   NAME                          CLUSTER      AUTHINFO           NAMESPACE
# *         kubernetes-admin@kubernetes   kubernetes   kubernetes-admin   shop
kubectl config set-context speed --cluster=kubernetes --user=kubernetes-admin --namespace=ckad-speed
# Context "speed" created.
kubectl config get-contexts
# CURRENT   NAME                          CLUSTER      AUTHINFO           NAMESPACE
# *         kubernetes-admin@kubernetes   kubernetes   kubernetes-admin   shop
#           speed                         kubernetes   kubernetes-admin   ckad-speed
k explain pod.spec.securityContext.runAsUser | head -4
# KIND:       Pod
# VERSION:    v1
#
# FIELD: runAsUser <integer>
echo EXPLAIN_TYPE=integer > ~/drills/d14/answers.env
\`\`\`

Rollout của s13 đứng khoảng 20 giây trước khi replica mới đầu tiên lên (đo được), rồi tự xong. Nghi quota \`pods=10\` đầy vì Pod đang kết thúc của rollout trước và Pod của Job: kiểm bằng \`k -n ckad-speed get events\` (tìm \`FailedCreate\`) và \`k -n ckad-speed get quota s10\`. Dấu \`*\` ở cột CURRENT vẫn ở context ban đầu: đó là điều s14 đòi. Lỡ \`kubectl config use-context speed\` thì current-context thành \`speed\`: chạy \`kubectl config use-context kubernetes-admin@kubernetes\` (hay context ban đầu của bạn) để đổi lại.

Mẹo khi chạy lại: bỏ qua object tạo bằng \`create\`/\`expose\` khi đã có, đọc token từ README.txt, lấy cluster và user của context hiện tại bằng jsonpath, và lấy kiểu từ dòng FIELD của \`explain\`.`,
    exam: {
      patterns: [
        "\"Tạo Pod/Deployment/Job … với resources, nhãn, lệnh\" — `k run`/`k create … $do > f.yaml`, sửa trường thiếu cờ, `k apply -f f.yaml`; hay `| k set resources --local -f - … -o yaml | k apply -f -`.",
        "\"Expose Deployment D cổng P tới cổng ứng dụng\" — `k logs` hay `--help` của app tìm cổng, `k expose deploy D --port P --target-port <cổng>`, kiểm `get endpointslices`.",
        "\"Tạo ConfigMap/Secret từ giá trị cho sẵn\" — `k create cm|secret generic … --from-literal=K=V` (chuỗi thô, kubectl tự mã base64).",
        "\"Cho ServiceAccount S quyền V trên R\" — `k create role --verb --resource`, `k create rolebinding --role --serviceaccount=ns:S`, kiểm `k auth can-i V R --as=system:serviceaccount:ns:S`.",
        "\"Ghi giá trị của một trường vào tệp\" — `k explain <đường dẫn trường>` hay `k get … -o jsonpath=…`, ghi đúng định dạng đề đòi.",
        "Mỗi câu thật bắt đầu bằng `kubectl config use-context <ctx>`: chạy nó trước khi đọc tiếp; trong lệnh luôn khai `-n`.",
      ],
      timeTargetMin: 2,
      drills: [
        {
          text: "Trong 8 phút, namespace mới `ckad-drill14a`, không mở vim lần nào: (1) Pod `web` agnhost 2.67.0 chạy `/agnhost serve-hostname`, nhãn `app=web`, resources 10m/16Mi – 50m/32Mi bằng `set resources --local` trong đường ống; (2) Service `web` cổng 80 tới cổng của serve-hostname, kiểm EndpointSlice; (3) Secret `db` với `pass=s3cr3t`, đọc lại giá trị bằng jsonpath và `base64 -d`; (4) Job `once` busybox `echo hi` có resources, đọc log; (5) kiểu của `deploy.spec.strategy.rollingUpdate.maxSurge`. Xoá namespace.",
          timeLimitMin: 8,
          solution: `\`\`\`bash
R="--requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi"
k create ns ckad-drill14a
# namespace/ckad-drill14a created
k -n ckad-drill14a run web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 -l app=web $do --command -- /agnhost serve-hostname | k set resources --local -f - $R -o yaml | k apply -f -
# pod/web created
k -n ckad-drill14a wait --for=condition=Ready pod/web --timeout=90s
# pod/web condition met
k -n ckad-drill14a get pod web -o jsonpath="{.spec.containers[0].resources}{\\"\\n\\"}"
# {"limits":{"cpu":"50m","memory":"32Mi"},"requests":{"cpu":"10m","memory":"16Mi"}}
k -n ckad-drill14a expose pod web --port 80 --target-port 9376
# service/web exposed
k -n ckad-drill14a get endpointslices -l kubernetes.io/service-name=web
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS       AGE
# web-5p5pq   IPv4          9376    10.244.62.171   0s
k -n ckad-drill14a create secret generic db --from-literal=pass=s3cr3t
# secret/db created
k -n ckad-drill14a get secret db -o jsonpath="{.data.pass}"; echo
# czNjcjN0
k -n ckad-drill14a get secret db -o jsonpath="{.data.pass}" | base64 -d; echo
# s3cr3t
k -n ckad-drill14a create job once --image=busybox:1.37 $do -- echo hi | k set resources --local -f - $R -o yaml | k apply -f -
# job.batch/once created
k -n ckad-drill14a wait --for=condition=complete job/once --timeout=60s
# job.batch/once condition met
k -n ckad-drill14a logs job/once
# hi
k explain deploy.spec.strategy.rollingUpdate.maxSurge | grep FIELD
# FIELD: maxSurge <IntOrString>
k delete ns ckad-drill14a
# namespace "ckad-drill14a" deleted
\`\`\`
Đo trên cka-cp với đúng các lệnh này. \`set resources --local\` không gọi API: nó sửa YAML từ stdin rồi in ra, nên ghép được giữa \`$do\` và \`apply\` cho Pod và Job (cả CronJob ở drill 2). \`expose pod\` lấy nhãn của Pod làm selector; EndpointSlice ở cổng 9376 là dấu targetPort đã đúng. Lab không chấm drill này.`,
        },
        {
          text: "Trong 8 phút, namespace mới `ckad-drill14b`: (1) dùng context `speed` cho một lệnh mà không chuyển sang nó, rồi kiểm current-context và namespace của context hiện tại; (2) Role `reader` (get, list, watch trên pods, services) gắn cho user `jane`, kiểm `can-i` một quyền có và một quyền không; (3) CronJob `tick` (busybox `date`, mỗi 5 phút, có resources) và chạy tay một lần bằng Job `tick-now`; (4) tìm trường dọn Job đã xong bằng `explain` và `grep`. Xoá namespace.",
          timeLimitMin: 8,
          solution: `\`\`\`bash
R="--requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi"
k create ns ckad-drill14b
# namespace/ckad-drill14b created
k --context=speed get pod s01
# NAME   READY   STATUS    RESTARTS      AGE
# s01    1/1     Running   1 (28m ago)   62m
k config current-context
# kubernetes-admin@kubernetes
k config view --minify -o jsonpath="{..namespace}{\\"\\n\\"}"
# shop
k -n ckad-drill14b create role reader --verb=get,list,watch --resource=pods,services
# role.rbac.authorization.k8s.io/reader created
k -n ckad-drill14b create rolebinding reader --role=reader --user=jane
# rolebinding.rbac.authorization.k8s.io/reader created
k auth can-i list services -n ckad-drill14b --as=jane
# yes
k auth can-i create pods -n ckad-drill14b --as=jane
# no
k -n ckad-drill14b create cronjob tick --image=busybox:1.37 --schedule="*/5 * * * *" $do -- date | k set resources --local -f - $R -o yaml | k apply -f -
# cronjob.batch/tick created
k -n ckad-drill14b create job tick-now --from=cronjob/tick
# job.batch/tick-now created
k -n ckad-drill14b wait --for=condition=complete job/tick-now --timeout=60s
# job.batch/tick-now condition met
k -n ckad-drill14b get pod -l job-name=tick-now -o jsonpath="{.items[0].spec.containers[0].resources}{\\"\\n\\"}"
# {"limits":{"cpu":"50m","memory":"32Mi"},"requests":{"cpu":"10m","memory":"16Mi"}}
k explain job.spec | grep -A1 ttlSecondsAfterFinished
#   ttlSecondsAfterFinished	<integer>
#     ttlSecondsAfterFinished limits the lifetime of a Job that has finished
#     execution (either Complete or Failed). If this field is set,
#     ttlSecondsAfterFinished after the Job finishes, it is eligible to be
#     automatically deleted. When the Job is being deleted, its lifecycle
k delete ns ckad-drill14b
# namespace "ckad-drill14b" deleted
\`\`\`
Đo trên cka-cp với đúng các lệnh này, sau khi d14 đã giải (context \`speed\` có sẵn). \`--context=speed\` dùng cluster, user và namespace của \`speed\` cho đúng một lệnh: \`get pod s01\` không có \`-n\` mà vẫn tìm thấy Pod ở \`ckad-speed\`, còn \`current-context\` và namespace \`shop\` của context admin không đổi. \`--minify\` chỉ giữ context hiện tại, nên \`{..namespace}\` in đúng namespace mặc định của bạn. \`create job --from=cronjob/…\` chép \`jobTemplate\`, kể cả resources (đo trên Pod). \`grep -A1\` in thêm một dòng sau mỗi dòng khớp, nên mô tả nhiều dòng có tên trường bị in nối nhau. Lab không chấm drill này.`,
        },
      ],
    },
    tips: [
      "Hai dòng đầu mỗi buổi thi: `alias k=kubectl` (thường đã có sẵn) và `export do=\"--dry-run=client -o yaml\"`. `$do` dùng được với mọi `run`, `create`, `expose`.",
      "Luôn gõ `-n <ns>` trong lệnh thay vì đổi namespace của context: lệnh tự mang đủ ngữ cảnh, và bạn không để lại bẫy cho câu sau.",
      "Đọc lại đề sau khi làm: tên object, namespace, cổng, nhãn. Cách tự kiểm trong phòng thi là `k get … -o yaml | grep` vài trường đề nêu.",
      "Kẹt quá 3 phút ở một câu thì đánh dấu rồi bỏ qua; quay lại khi xong lượt đầu. Một câu 4% không đáng ba câu 2% phía sau.",
      "Tra kubernetes.io bằng ô tìm kiếm với tên trường (vd. `envFrom`, `serviceAccountName`): trang task có YAML mẫu, chép đúng khối cần.",
    ],
    outcome: {
      md: `Trong \`ckad-speed\` có đủ object của 15 câu, kubeconfig của ubuntu có context \`speed\` mà current-context không đổi, \`answers.env\` có \`EXPLAIN_TYPE\`.

Lỗi hay gặp để tự kiểm: \`kubectl config use-context speed\` làm current-context thành \`speed\` (đổi lại bằng \`kubectl config use-context kubernetes-admin@kubernetes\`); \`kubectl config set-context --current --namespace=ckad-speed\` đổi namespace của context ban đầu (đặt lại \`--namespace=shop\`); Job \`s06\` chỉ \`completions: 3\` thì \`parallelism\` còn 1. ConfigMap \`s04\` viết bằng YAML (\`data: {MODE: fast, LEVEL: "3"}\`) rồi \`k apply -f\` cũng đúng. Mọi container của mọi Pod trong \`ckad-speed\` (kể cả Pod đã xong của Job) và template của \`s02\`, \`s06\` phải có 10m/16Mi – 50m/32Mi.`,
      projectDelta: "Ứng dụng mẫu không đổi. Buổi này luyện tốc độ trên namespace riêng `ckad-speed`: 15 object nhỏ tạo bằng lệnh imperative và `$do`, một context `speed` trong kubeconfig. Buổi d15 dùng tốc độ đó cho sáu sự cố ẩn.",
    },
    review: [
      {
        q: "Đề: \"Tạo Pod p (busybox, sleep 3600) có requests cpu 10m\". Bạn làm nhanh nhất thế nào, và vì sao không gõ YAML từ đầu?",
        a: "`kubectl run` không có cờ resources, nên `k run p --image=busybox:1.37 $do --command -- sleep 3600 > p.yaml`, thay `resources: {}` rồi `k apply -f p.yaml`; hay một đường ống `… $do | k set resources --local -f - --requests=cpu=10m -o yaml | k apply -f -`. Lệnh sinh đúng apiVersion, kind, tên container và lệnh; bạn chỉ thêm phần thiếu. Gõ từ trang trắng tốn gấp mấy lần và dễ sai thụt lề.",
      },
      {
        q: "Bạn `expose deploy s02 --port 80` mà không có `--target-port`. EndpointSlice có hai IP, curl tới Service vẫn bị từ chối. Vì sao, và tìm cổng đúng ở đâu?",
        a: "Không khai `--target-port` thì targetPort bằng `--port` (80), nhưng serve-hostname nghe 9376. Deployment không khai `containerPort`, nên cổng nằm ở app: `k logs deploy/s02` in `Serving on port 9376.`, hay `/agnhost serve-hostname --help` ghi `default 9376`. Sửa targetPort (hay xoá Service rồi expose lại với `--target-port 9376`).",
      },
      {
        q: "Trong phòng thi bạn chạy `kubectl config set-context --current --namespace=ckad-speed` để khỏi gõ `-n`. Chuyện gì có thể xảy ra ở các câu sau?",
        a: "Câu sau bắt đầu bằng `use-context` sang context khác thì namespace bạn đặt không theo sang, còn quay lại context này thì mọi lệnh thiếu `-n` rơi vào `ckad-speed` dù đề nói namespace khác. Ở cluster này còn tệ hơn: context admin đang có namespace `shop`, đổi nó làm mọi lệnh thiếu `-n` của bạn lệch khỏi `shop`. Gõ `-n` trong từng lệnh, hay `--context=…` cho một lệnh.",
      },
      {
        q: "Rollout của s13 đứng khoảng 20 giây rồi tự xong. Namespace có ResourceQuota `pods=10`, và `k get pod` lúc đó chỉ thấy 5 Pod Running. Cái gì có thể chặn Pod surge, và bạn kiểm ở đâu?",
        a: "Quota đếm mọi Pod chưa ở trạng thái cuối, không chỉ Pod Running: Pod cũ của rollout trước còn đang kết thúc (agnhost chờ bị xoá) và Pod của Job `s06` còn chạy có thể đẩy số đếm lên tới giới hạn. Khi đó admission từ chối Pod surge, ReplicaSet ghi event `FailedCreate` với lời `exceeded quota`, và tự thử lại khi Pod cũ biến mất. Kiểm `k get events` và `k get quota` trước khi nâng quota hay sửa Deployment.",
      },
      {
        q: "Làm sao biết kiểu của một trường mà không nhớ, và kiểu `<IntOrString>` nói gì?",
        a: "`k explain <resource>.<đường dẫn>` in dòng `FIELD: <tên> <kiểu>`: `runAsUser <integer>`, `maxSurge <IntOrString>`. Không nhớ đường dẫn thì `k explain <cha> | grep -i <từ khoá>` (vd. `k explain job.spec | grep -A1 ttl`). `IntOrString` nhận cả số (`1`) lẫn chuỗi phần trăm (`25%`).",
      },
    ],
  },
  skeleton({
    id: "d15", stage: "st-d6", domain: "observability", competencies: ["ob-debug", "ob-logs"], requires: "d14",
    title: "Bộ sự cố app bấm giờ",
    goals: [
      "Chẩn đoán lỗi ẩn do `lab break ckad` gây ra: image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn.",
      "Đi theo thứ tự cố định: Pod, describe, logs, events, rồi mới sửa.",
      "Mỗi sự cố trong thời gian mục tiêu của đề.",
    ],
    skills: [["k-triage-order", "e"], ["k-find-hidden-fault", "f"]],
    docs: [["CKAD Study Guide, chương 15 (Troubleshooting)", "15"]],
    stateIn: "Đầu ra d14.",
    stateOut: "Sáu sự cố ẩn đã chẩn đoán xong, bạn có sổ tay thứ tự triage riêng.",
  }),
];
