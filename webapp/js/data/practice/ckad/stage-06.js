// Chặng d6 — Tốc độ. d14 (kỹ năng phòng thi) và d15 (sáu sự cố ẩn), cả hai viết dạng nội dung.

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
  // ───────────────────────────── d15 ─────────────────────────────
  {
    id: "d15",
    stage: "st-d6",
    title: "Bộ sự cố app bấm giờ: sáu lỗi ẩn, một thứ tự triage",
    durationMin: 75,
    domain: "observability",
    competencies: ["ob-debug","ob-logs"],
    requires: ["d14"],
    status: "published",
    pieces: [],
    goals: ["Chẩn đoán sáu lỗi ẩn của một app web: image sai, probe sai, selector lệch, Secret thiếu key, quota chặn, policy chặn.","Đi theo thứ tự cố định: get, describe, logs, events, rồi mới sửa; mỗi sự cố trong khoảng 8 phút.","Sửa tận gốc: không xoá quota, không xoá probe, không bỏ env để cho rollout xong."],
    skills: [{"skill":"k-triage-order","level":"Giải thích được"},{"skill":"k-find-hidden-fault","level":"Sửa được trong 2 phút"}],
    uses: [],
    foundation: null,
    mindset: `d01–d14 dạy từng mảng và tốc độ. Buổi này kiểm bạn có **đi đúng thứ tự khi không biết lỗi nằm ở đâu** không. Sáu namespace \`ckad-inc-1\` … \`ckad-inc-6\` chạy cùng một app (Deployment \`web\` 2 replica, Service \`web\`, Secret \`web-cred\`, ResourceQuota và NetworkPolicy đều tên \`baseline\`), mỗi namespace có đúng một sự cố, và sáu sự cố thuộc sáu loại khác nhau. Không có tên object nào gợi ý lỗi, không có thông báo nào nói lỗi ở đâu: bạn phải tìm.

**Lỗi ẩn nguy hiểm vì app trông vẫn sống.** Deployment \`web\` đặt \`maxUnavailable: 0\`, nên khi rollout hỏng, hai Pod cũ vẫn Ready và vẫn phục vụ qua Service. Gọi \`curl\` vào app vẫn trả lời 200 trong khi bản mới không bao giờ lên. Giống một canary hỏng mà load balancer vẫn trả 200 từ các bản cũ: nhìn vào kết quả cuối thì mọi thứ xanh, chỉ nhìn vào *rollout* mới thấy hỏng. Quy tắc đầu tiên: **đừng hỏi "app có trả lời không", hãy hỏi "trạng thái mong muốn đã đạt chưa"** (\`rollout status\`, \`READY\` so với \`DESIRED\`, endpoints).

**Triage là một thuật toán cố định, không phải trực giác.** Trực giác bảo bạn nhảy vào \`logs\` ngay; nhưng với ba trong sáu lỗi, không có log nào để đọc vì container chưa từng chạy. Thứ tự dưới đây đi từ rộng đến hẹp và mỗi bước loại trừ một nhóm lỗi:

| Bước | Lệnh | Loại trừ được |
|---|---|---|
| 1. Bức tranh | \`k get pod,rs,svc,ep,quota,netpol\` | Pod nào không Ready, ReplicaSet mới có Pod không, Service có endpoint không, quota đầy chưa |
| 2. Rollout | \`k rollout status deploy/web --timeout=10s\`, \`k describe deploy web\` (Conditions) | rollout kẹt hay xong; \`ReplicaFailure\` nghĩa là ReplicaSet không tạo nổi Pod |
| 3. Pod lỗi | \`k describe pod <pod>\` (State, Events cuối trang) | \`ErrImagePull\`, \`CreateContainerConfigError\`, \`Readiness probe failed\` |
| 4. Log | \`k logs <pod>\` (và \`-p\` nếu Pod khởi động lại) | chỉ khi container đã chạy: app lỗi hay app khoẻ mà bị đánh giá sai |
| 5. Events | \`k get events --sort-by=.lastTimestamp\` | lời của controller và admission: \`FailedCreate\`, \`exceeded quota\`, \`FailedScheduling\` |
| 6. Từ trong ra | \`k run … curl http://web/\` từ một Pod cùng namespace | Pod Ready, Service có endpoint mà vẫn không gọi được: policy |

**Events là log của control plane.** Log của container nói app làm gì; events nói *Kubernetes* làm gì với app: không kéo được image, quota từ chối Pod, probe thất bại. Bước 5 trả lời những câu mà bước 4 không thể.

Ba cặp dễ nhầm, và phép tách chúng:
- \`ErrImagePull\` (Pod mới không có container nào chạy) khác \`Running 0/1\` (container chạy, nhưng probe thất bại): trạng thái ở cột STATUS đã tách hai lỗi ngay ở bước 1.
- Pod mới *không tồn tại* (ReplicaSet mới \`CURRENT 0\`) khác Pod mới *tồn tại nhưng hỏng*: Pod không tồn tại thì không có gì để \`describe\`; lỗi ở ReplicaSet và events (quota).
- Service có endpoint nhưng gọi hết giờ (policy chặn) khác Service không có endpoint (selector lệch): \`k get ep web\` tách hai lỗi trong một lệnh.

**Sửa tận gốc nghĩa là sửa đúng thứ hỏng, không xoá thứ báo lỗi.** Xoá ResourceQuota làm rollout xong nhưng bỏ guardrail của namespace; xoá readinessProbe làm Pod Ready nhưng traffic tới cả Pod chưa sẵn sàng; bỏ env \`API_KEY\` làm app lên mà không có cấu hình. Cả ba đều "xanh" mà vẫn sai, và đề thi chấm đúng những chỗ đó.

Như đọc stack trace trong Java: dòng cuối cùng (\`Caused by\`) mới là nguyên nhân, dòng trên chỉ là hậu quả. Ở đây, \`STATUS\` của Pod là hậu quả; dòng cuối của \`describe\` hay một event là nguyên nhân.`,
    refs: [
      { label: "CKAD Study Guide, chương 15 (Troubleshooting)", href: "#/docs/ckadbook-15" },
      { label: "CKAD Study Guide, chương 3 (Interacting with Kubernetes)", href: "#/docs/ckadbook-03" },
      { label: "kubernetes.io: Debug Pods", href: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/" },
      { label: "kubernetes.io: Debug Services", href: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/" },
      { label: "kubernetes.io: Determine the Reason for Pod Failure", href: "https://kubernetes.io/docs/tasks/debug/debug-application/determine-reason-pod-failure/" },
      { label: "kubernetes.io: Resource Quotas", href: "https://kubernetes.io/docs/concepts/policy/resource-quotas/" },
      { label: "kubernetes.io: Network Policies", href: "https://kubernetes.io/docs/concepts/services-networking/network-policies/" },
    ],
    tasks: [
      { id: "t1", text: `Điều kiện đầu: bạn đã xong d01–d14, \`kubectl\` chạy được trên một cluster bạn dùng thoải mái (cần quyền tạo namespace) và CNI của cluster có thực thi NetworkPolicy (nếu không, sự cố policy sẽ không chặn gì: bạn vẫn đọc được policy bằng \`describe\`, nhưng bước gọi thử sẽ không hỏng). Làm các bước dưới đây trước, rồi đừng đọc lại chúng khi đang tìm lỗi.

**Dựng sự cố (làm trước, đừng đọc kỹ nếu muốn tự tìm).** Dán nguyên hai khối dưới đây vào terminal mà không đọc phần thân của chúng. Khối đầu dựng app nền ở cả sáu namespace; khối thứ hai định nghĩa sáu lỗi \`f1\`…\`f6\`, **trộn ngẫu nhiên** chúng vào sáu namespace và ghi ánh xạ vào tệp riêng \`~/drills/d15/.map\` (không in ra màn hình). Mỗi lần dựng lại cho một ánh xạ mới, nên làm lần hai không còn là bài kiểm trí nhớ.

\`\`\`bash
k() { kubectl "$@"; }
mkdir -p ~/ckad/d15 ~/drills/d15 && cd ~/ckad/d15
k delete ns ckad-inc-1 ckad-inc-2 ckad-inc-3 ckad-inc-4 ckad-inc-5 ckad-inc-6 --ignore-not-found >/dev/null
key=$(head -c 12 /dev/urandom | od -An -tx1 | tr -d ' \\n')
cat > app.yaml <<'EOF'
apiVersion: v1
kind: Namespace
metadata:
  name: __NS__
  labels:
    app.kubernetes.io/part-of: ckad
---
apiVersion: v1
kind: Secret
metadata:
  name: web-cred
  namespace: __NS__
type: Opaque
stringData:
  api-key: "__KEY__"
---
apiVersion: v1
kind: ResourceQuota
metadata:
  name: baseline
  namespace: __NS__
spec:
  hard:
    pods: "10"
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: baseline
  namespace: __NS__
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector: {}
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: __NS__
  labels:
    app: web
spec:
  replicas: 2
  progressDeadlineSeconds: 120
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      terminationGracePeriodSeconds: 5
      containers:
      - name: web
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        ports:
        - containerPort: 8080
        env:
        - name: API_KEY
          valueFrom:
            secretKeyRef:
              name: web-cred
              key: api-key
        readinessProbe:
          httpGet:
            path: /
            port: 8080
          periodSeconds: 5
        resources:
          requests:
            cpu: 10m
            memory: 16Mi
          limits:
            cpu: 50m
            memory: 32Mi
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: __NS__
  labels:
    app: web
spec:
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 8080
EOF
for n in 1 2 3 4 5 6; do
  sed -e "s/__NS__/ckad-inc-$n/g" -e "s/__KEY__/$key/g" app.yaml | k apply -f - >/dev/null
done
for n in 1 2 3 4 5 6; do k -n ckad-inc-$n rollout status deploy/web --timeout=120s >/dev/null; done
\`\`\`

Rồi trộn và gây lỗi (không in gì; đừng \`cat\` tệp \`.map\` cho tới khi sửa xong):

\`\`\`bash
f1() { k -n "$1" patch resourcequota baseline --type=merge -p '{"spec":{"hard":{"pods":"2"}}}'
  until [ "$(k -n "$1" get resourcequota baseline -o jsonpath='{.status.hard.pods}')" = 2 ]; do sleep 1; done
  k -n "$1" set env deploy/web BUILD=7f3a; }
f2() { k -n "$1" patch networkpolicy baseline --type=json -p '[{"op":"add","path":"/spec/ingress","value":[]}]'; }
f3() { k -n "$1" set image deploy/web web=registry.k8s.io/e2e-test-images/agnhost:2.67.9; }
f4() { k -n "$1" patch svc web -p '{"spec":{"selector":{"app":"wep"}}}'; }
f5() { k -n "$1" patch deploy web --type=json -p '[{"op":"test","path":"/spec/template/spec/containers/0/env/0/name","value":"API_KEY"},{"op":"replace","path":"/spec/template/spec/containers/0/env/0/valueFrom/secretKeyRef/key","value":"api_key"}]'; }
f6() { k -n "$1" patch deploy web --type=json -p '[{"op":"test","path":"/spec/template/spec/containers/0/name","value":"web"},{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8081}]'; }
perm=$(awk 'BEGIN { srand(); for (i = 1; i <= 6; i++) a[i] = i
  for (i = 6; i > 1; i--) { j = int(rand() * i) + 1; t = a[i]; a[i] = a[j]; a[j] = t }
  for (i = 1; i <= 6; i++) print a[i] }')
: > ~/drills/d15/.map
i=0
for x in $perm; do
  i=$((i + 1))
  echo "ckad-inc-$i $(echo quota netpol image selector secret probe | cut -d' ' -f$x)" >> ~/drills/d15/.map
  "f$x" "ckad-inc-$i" >/dev/null
done
\`\`\`

Ba nhận xét để bạn không tự lộ đáp án: (1) tên \`f1\`…\`f6\` là số thứ tự ngẫu nhiên, không liên quan loại lỗi; (2) đợi khoảng 20 giây cho các rollout hỏng kẹt hẳn; (3) chạy lại cả hai khối (sau khi dọn ở t7) sẽ cho một ánh xạ khác.` },
      { id: "t2", text: `Đề: sáu namespace \`ckad-inc-1\` … \`ckad-inc-6\`, mỗi namespace một sự cố, sáu loại khác nhau (thuộc \`image\`, \`probe\`, \`selector\`, \`secret\`, \`quota\`, \`netpol\`). Mục tiêu 8 phút cho mỗi namespace (khoảng 4 phút tìm, 4 phút sửa), cả bộ 50 phút. Bấm đồng hồ từ namespace đầu tiên. Cách sửa phải **tận gốc**:
- \`web\` rollout xong, 2/2 Ready và Service \`web\` có 2 endpoint;
- một Pod tạm trong chính namespace đó gọi được \`http://web/\`;
- \`API_KEY\` trong container bằng giá trị gốc của Secret \`web-cred\`;
- ResourceQuota \`baseline\` còn đó với \`hard.pods\` ≥ 3 (2 replica cộng 1 Pod surge);
- readinessProbe của \`web\` còn đó và trỏ đúng cổng ứng dụng.` },
      { id: "t3", text: `Với mỗi namespace theo đúng thứ tự triage ở phần Tư duy (không nhảy bước), ví dụ cho \`ckad-inc-1\`:

\`\`\`bash
ns=ckad-inc-1
k -n $ns get pod,rs,svc,ep,quota,netpol
k -n $ns rollout status deploy/web --timeout=10s
k -n $ns describe pod -l app=web | tail -30
k -n $ns logs deploy/web --tail=5
k -n $ns get events --sort-by=.lastTimestamp | tail -15
\`\`\`

Sau bước 1–2 hãy dừng lại và đoán trước khi đọc tiếp: lỗi này thuộc nhóm nào (Pod không chạy được, Pod chạy mà không Ready, rollout không tạo được Pod, Service không chọn Pod, hay gọi hết giờ)? Mỗi bước sau phải xác nhận hoặc bác bỏ đoán đó bằng một dòng cụ thể (một event, một dòng \`describe\`, một trường), không bằng cảm giác.` },
      { id: "t4", text: `Ghi kết luận trước khi sửa, để lần sau còn nhìn lại: \`~/drills/d15/answers.env\`, mỗi dòng \`INC_<N>=<loại>\`, với \`<loại>\` là một trong \`image|probe|selector|secret|quota|netpol\` (ví dụ \`INC_1=quota\`), sáu giá trị khác nhau. Một ô còn nghi thì để trống và đọc thêm một bước triage, đừng đoán.` },
      { id: "t5", text: `Sửa tận gốc từng namespace theo các tiêu chí ở t2, bấm giờ từng sự cố. Ba lối tắt cần tránh vì chúng "làm rollout xong" mà không sửa lỗi: xoá ResourceQuota, xoá readinessProbe khỏi Deployment, bỏ env \`API_KEY\` khỏi Deployment. Với policy thì có hai cách đúng: xoá NetworkPolicy \`baseline\` cũng cho app chạy, nhưng cách tốt là sửa nó lại cho phép đúng Pod \`app=web\` nhận từ Pod cùng namespace.` },
      { id: "t6", text: `Tự kiểm cả sáu namespace bằng một vòng lặp (cần quyền chạy Pod tạm trong namespace):

\`\`\`bash
for n in 1 2 3 4 5 6; do
  ns=ckad-inc-$n
  echo "== $ns"
  k -n $ns rollout status deploy/web --timeout=60s
  k -n $ns get deploy web -o jsonpath='{.status.readyReplicas}/{.spec.replicas}{"\\n"}'
  k -n $ns get endpointslices -l kubernetes.io/service-name=web -o jsonpath='{.items[*].endpoints[*].addresses}{"\\n"}'
  k -n $ns get quota baseline -o jsonpath='hard.pods={.spec.hard.pods}{"\\n"}'
  k -n $ns get deploy web -o jsonpath='probe port={.spec.template.spec.containers[0].readinessProbe.httpGet.port}{"\\n"}'
  k -n $ns exec deploy/web -- printenv API_KEY
  k -n $ns get secret web-cred -o jsonpath='{.data.api-key}' | base64 -d; echo
  k -n $ns run probe --rm -i --restart=Never --image=curlimages/curl:8.23.0 \\
    --overrides='{"spec":{"containers":[{"name":"probe","image":"curlimages/curl:8.23.0","resources":{"requests":{"cpu":"10m","memory":"16Mi"},"limits":{"cpu":"50m","memory":"32Mi"}}}]}}' \\
    -- curl -sS -m 3 http://web/
done
\`\`\`

Mỗi namespace phải cho: \`2/2\`, hai địa chỉ endpoint, \`hard.pods\` ≥ 3, \`probe port=8080\`, hai dòng \`API_KEY\` giống nhau, và một tên Pod \`web-…\` từ lệnh \`curl\`. Rồi so đáp án của bạn với \`cat ~/drills/d15/.map\` (mỗi dòng \`<namespace> <loại>\`): ghi lại loại lỗi nào bạn nhận ra chậm nhất và bước triage nào lẽ ra đã chỉ ra nó sớm hơn.` },
      { id: "t7", text: `Dọn: \`for n in 1 2 3 4 5 6; do k delete ns ckad-inc-$n --wait=false; done\`, rồi \`rm ~/drills/d15/.map\` khi đã đối chiếu xong. Làm lần hai khi có thời gian (tuỳ chọn): chạy lại hai khối ở t1 để có ánh xạ mới (khối đầu tự xoá namespace cũ). Mục tiêu lần hai: cả bộ dưới 40 phút.` },
    ],
    hints: [
      `Ở bước 1, nhìn vào cột \`READY\` và \`STATUS\` của Pod, cột \`CURRENT\` của ReplicaSet và cột \`ENDPOINTS\` của \`get ep\`: bốn cột đó đã tách được phần lớn sáu lỗi trước khi bạn mở \`describe\`.`,
      `\`ErrImagePull\` và \`CreateContainerConfigError\` đều là trạng thái chờ của container chưa chạy, nên không có log. \`Running\` mà \`0/1\` là container đã chạy, nên \`describe\` ở mục Events (readiness probe) mới nói lý do. Phân biệt hai nhóm đó bằng cột \`STATUS\`.`,
      `Pod cũ vẫn \`Running 1/1\` nhưng có Pod mới kẹt: đừng xoá Pod mới (ReplicaSet tạo lại y hệt). Xem \`k rollout status\` và \`k describe deploy web\`: lỗi nằm trong template của Deployment, không nằm ở một Pod.`,
      `ReplicaSet mới có \`CURRENT 0\` và không có Pod mới nào để \`describe\`: hỏi events (\`k get events --sort-by=.lastTimestamp\`) và \`k describe rs\`. Cụm \`exceeded quota\` trả lời ngay, và \`k get quota baseline\` cho thấy \`USED\` chạm \`HARD\`.`,
      `Service không có endpoint (\`ENDPOINTS <none>\`) mà Pod Ready: so \`k describe svc web\` (dòng \`Selector\`) với \`k get pod --show-labels\`. Pod Ready, Service có endpoint mà \`curl\` hết giờ chứ không bị từ chối: nghĩ tới NetworkPolicy (\`k describe netpol\`).`,
      `Mỗi lần sửa xong, chạy lại \`k rollout status deploy/web\`, đừng chỉ nhìn \`STATUS\` của Pod: Pod cũ vẫn Ready nên lỗi chưa hết vẫn trông "xanh".`,
    ],
    solution: `Mỗi đoạn dưới đây là lời giải của một loại lỗi, xếp theo loại chứ không theo namespace (ánh xạ của bạn nằm ở \`~/drills/d15/.map\`; trong lệnh dưới đây, \`$ns\` là namespace đang xử lý). **Đọc sau khi đã tự tìm.**

Các lệnh dưới đây giả định \`alias k=kubectl\`.

**Sổ tay sáu sự cố** (khoá theo triệu chứng)

| Lỗi | \`get pod\` | Dấu hiệu quyết định | Cách sửa tận gốc | Bẫy |
|---|---|---|---|---|
| quota | 2 Pod cũ Ready; không có Pod mới | \`get rs\`: ReplicaSet mới \`CURRENT 0\`; event \`exceeded quota\` | nâng \`hard.pods\` | xoá quota |
| netpol | 2/2 Ready, Service có 2 endpoint | \`curl\` từ Pod khác hết giờ; \`describe netpol\`: ingress rỗng | sửa policy | tưởng Service hỏng |
| image | 2 Pod cũ Ready; Pod mới \`ErrImagePull\`/\`ImagePullBackOff\` | event \`Failed to pull image … not found\` | đặt lại image đúng | xoá Pod mới |
| selector | 2/2 Ready, rollout xong | \`get ep web\`: \`<none>\`; \`describe svc\`: Selector khác nhãn Pod | sửa selector của Service | sửa nhãn Pod |
| secret | 2 Pod cũ Ready; Pod mới \`CreateContainerConfigError\` | event \`couldn't find key … in Secret\` | trỏ lại key có thật | thêm key giả vào Secret, bỏ env |
| probe | 2 Pod cũ Ready; Pod mới \`Running 0/1\` | event \`Readiness probe failed … connection refused\` | đặt lại cổng probe | xoá probe |

**Sự cố quota chặn rollout**

- *Tình huống:* app \`web\` đang chạy tốt, một lần đổi env tạo rollout, và rollout đứng im.
- *Triệu chứng:* \`k get pod\` chỉ có hai Pod cũ Running 1/1, không có Pod mới nào (không có gì để \`describe pod\`). \`k get rs\` có ReplicaSet mới với \`DESIRED 1 CURRENT 0\`. \`k rollout status\` đứng; sau hai phút báo \`ProgressDeadlineExceeded\`.
- *Chẩn đoán:* bước 1 cho thấy ReplicaSet mới không tạo được Pod. Bước 5 nói lý do: \`k get events --sort-by=.lastTimestamp\` có \`FailedCreate\` kèm \`exceeded quota: baseline, requested: pods=1, used: pods=2, limited: pods=2\`. \`k get quota baseline\` ra \`pods 2/2\`. Quota đếm cả Pod surge của rollout: hai Pod cũ cộng một Pod mới là ba, nhiều hơn giới hạn.
- *Sửa tận gốc:* nâng giới hạn có chừa chỗ cho surge và một Pod debug:

\`\`\`bash
k -n $ns patch quota baseline -p '{"spec":{"hard":{"pods":"4"}}}'
k -n $ns rollout status deploy/web --timeout=120s
\`\`\`

- *Bẫy:* \`k delete quota baseline\` làm rollout xong nhưng bỏ hàng rào của namespace; hạ \`replicas\` xuống 1 làm app yếu đi. Không đếm Pod đang Running mà đếm cả Pod đang kết thúc: quota đo *đối tượng*, không đo Pod đang chạy.

**Sự cố policy chặn**

- *Tình huống:* mọi thứ Ready, Service có endpoint, nhưng không Pod nào gọi được \`web\`.
- *Triệu chứng:* \`get pod\` 2/2 Running, \`get ep web\` có hai địa chỉ, rollout xong. \`curl -m 3 http://web/\` từ Pod khác **hết giờ** (không phải \`Connection refused\`: gói tin bị bỏ, không bị từ chối).
- *Chẩn đoán:* bước 1 không thấy gì sai (đó chính là dấu hiệu). Bước 6 gọi thử từ trong namespace: hết giờ. \`k get netpol\` có \`baseline\`, \`k describe netpol baseline\` ghi ingress rỗng, kèm dòng "Selected pods are isolated for ingress connectivity" hoặc tương tự: Pod \`app=web\` bị cô lập và không có rule nào cho phép gì đi vào.
- *Sửa tận gốc:* cho phép đúng nguồn cần (Pod cùng namespace) vào đúng Pod \`app=web\`:

\`\`\`bash
k -n $ns apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: baseline
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector: {}
EOF
\`\`\`

- *Bẫy:* tưởng Service hỏng và sửa Service (Service vẫn đúng). Xoá policy cũng cho gọi được, nhưng bỏ luôn cô lập; lưu ý Pod phải chọn bằng \`podSelector\` trong cùng \`from\`: viết \`ingress: [{}]\` mở cho cả cluster. Nếu CNI không thực thi NetworkPolicy thì sự cố này không hiện: \`describe netpol\` vẫn cho thấy rule rỗng, nhưng \`curl\` sẽ thành công.

**Sự cố image sai**

- *Tình huống:* sau một lần cập nhật image, rollout đứng.
- *Triệu chứng:* \`get pod\`: hai Pod cũ Running 1/1 và một Pod mới \`ErrImagePull\`, sau đó \`ImagePullBackOff\`, \`0/1\`. Service vẫn trả lời (từ Pod cũ).
- *Chẩn đoán:* bước 1 cho Pod mới có \`STATUS\` kẹt trước khi chạy: không có container, nên không có log (\`logs\` báo container đang tạo). \`k describe pod <pod mới>\` ở Events: \`Failed to pull image "…agnhost:2.67.9": … not found\`. Tag không tồn tại.
- *Sửa tận gốc:* đặt lại image đúng (hay \`rollout undo\` nếu bản trước đúng):

\`\`\`bash
k -n $ns set image deploy/web web=registry.k8s.io/e2e-test-images/agnhost:2.67.0
k -n $ns rollout status deploy/web --timeout=120s
\`\`\`

- *Bẫy:* xoá Pod mới (ReplicaSet tạo lại y hệt và hỏng y hệt). Gõ nhầm tên container khi \`set image\` (\`web=\` là tên container, không phải tên Deployment).

**Sự cố selector lệch**

- *Tình huống:* Pod khoẻ, rollout xong, nhưng Service không dẫn traffic tới đâu.
- *Triệu chứng:* \`get pod\` 2/2, \`rollout status\` xong. \`k get ep web\` hiện \`<none>\` hoặc \`get endpointslices\` không có địa chỉ; \`curl\` bị từ chối ngay (\`Connection refused\`), khác với hết giờ của policy.
- *Chẩn đoán:* bước 1 \`ep\`: rỗng. \`k describe svc web\`: \`Selector: app=wep\`, \`Endpoints: <none>\`; \`k get pod --show-labels\`: nhãn Pod là \`app=web\`. Lệch một chữ.
- *Sửa tận gốc:* sửa **Service**, vì Deployment mới là nguồn của nhãn:

\`\`\`bash
k -n $ns patch svc web -p '{"spec":{"selector":{"app":"web"}}}'
k -n $ns get ep web
\`\`\`

- *Bẫy:* gắn nhãn \`app=wep\` lên Pod (chạy được nhưng sai nguồn; rollout kế tiếp mất nhãn đó) hay sửa template Deployment (bắt đầu một rollout mới không cần thiết).

**Sự cố Secret thiếu key**

- *Tình huống:* sau một thay đổi cấu hình, Pod mới không khởi động.
- *Triệu chứng:* hai Pod cũ Running; Pod mới \`CreateContainerConfigError\`. Container chưa tạo xong nên không có log.
- *Chẩn đoán:* \`k describe pod <pod mới>\`: \`Error: couldn't find key api_key in Secret <ns>/web-cred\`. \`k -n $ns describe secret web-cred\` liệt kê các key có thật (không in giá trị): chỉ có \`api-key\`. Env trong Deployment tham chiếu \`api_key\`: gạch dưới thay vì gạch ngang.
- *Sửa tận gốc:* trỏ env về key có thật, để \`API_KEY\` trong container bằng đúng giá trị của Secret:

\`\`\`bash
k -n $ns patch deploy web --type=json -p '[{"op":"replace","path":"/spec/template/spec/containers/0/env/0/valueFrom/secretKeyRef/key","value":"api-key"}]'
k -n $ns rollout status deploy/web --timeout=120s
k -n $ns exec deploy/web -- printenv API_KEY
\`\`\`

- *Bẫy:* thêm key \`api_key\` giả vào Secret (lệch giá trị gốc), bỏ env khỏi Deployment (app chạy nhưng thiếu cấu hình). Đọc giá trị Secret chỉ để kiểm, đừng dán vào lệnh sửa.

**Sự cố probe sai cổng**

- *Tình huống:* sau một thay đổi probe, Pod mới chạy mà không nhận traffic và rollout kẹt.
- *Triệu chứng:* hai Pod cũ Ready; Pod mới \`Running\` nhưng \`0/1\`, không bao giờ Ready. \`rollout status\` đứng.
- *Chẩn đoán:* bước 4: \`k logs <pod mới>\` cho thấy app khoẻ (\`Serving on port 8080\`). Vậy lỗi là cách đánh giá, không phải app. \`k describe pod <pod mới>\`: \`Readiness probe failed: Get "http://…:8081/": … connection refused\`. Probe gọi cổng 8081, app nghe 8080.
- *Sửa tận gốc:* đặt lại cổng probe, giữ nguyên probe:

\`\`\`bash
k -n $ns patch deploy web --type=json -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/port","value":8080}]'
k -n $ns rollout status deploy/web --timeout=120s
\`\`\`

- *Bẫy:* xoá readinessProbe (Pod Ready ngay, bỏ cổng kiểm tra), hay đổi \`args\` của app sang 8081 (lệch với Service \`targetPort: 8080\` và làm hỏng Service).

**Tổng kết thời gian.** Mục tiêu cho mỗi sự cố là 8 phút, và quy trình 6 bước ở trên thường cho bạn lý do trong 2–3 phút, phần còn lại là một lệnh sửa và \`rollout status\`. Nếu một namespace vượt 10 phút, quay lại bước 1 và đọc lại từng cột thay vì thử thêm lệnh.`,
    exam: {
      patterns: [
        `"Ứng dụng X trong namespace N không phục vụ / rollout không xong: tìm nguyên nhân và sửa" — \`get pod,rs,svc,ep,quota,netpol\`, \`rollout status\`, \`describe\`, \`events\`; sửa đúng thứ hỏng.`,
        `"Ghi nguyên nhân sự cố ra tệp" — lấy đúng dòng từ \`describe\`/\`events\` (lý do hay message), không viết lại bằng lời của bạn; làm **trước** khi sửa nếu đề hỏi trạng thái lúc sự cố.`,
        `"Pod mới không Ready nhưng ứng dụng vẫn trả lời" — nghĩ tới \`maxUnavailable: 0\`: rollout kẹt chứ không phải app chết; xem \`rollout status\` và Pod mới.`,
        "\"Không xoá probe / quota / policy\" — đề có thể cấm lối tắt; sửa trường sai, không xoá object bảo vệ.",
      ],
      timeTargetMin: 8,
    },
    tips: [
      `Triage theo bảng, không theo cảm giác: bước 1 (\`get pod,rs,svc,ep,quota,netpol\`) thường đã chỉ ra nhóm lỗi trước khi bạn mở \`describe\`.`,
      `Sau mỗi lần sửa chạy \`k rollout status deploy/<tên>\`: Pod cũ còn phục vụ nên \`get pod\` toàn xanh dù rollout vẫn kẹt.`,
      `Tách "chưa chạy" khỏi "chạy mà không Ready": \`ErrImagePull\` và \`CreateContainerConfigError\` không có log; \`Running 0/1\` thì \`logs\` thấy app khoẻ và \`describe\` có dòng probe thất bại.`,
      "Làm lần hai bằng cách chạy lại khối trộn ở t1: ánh xạ mới rèn nhận diện triệu chứng thay vì nhớ namespace nào có lỗi nào.",
      "Quá 10 phút ở một sự cố thì quay lại bước 1 và đọc lại từng cột: lỗi gần như luôn đã hiện ở đó từ đầu.",
    ],
    outcome: {
      md: `Bạn có sáu namespace \`ckad-inc-1\` … \`ckad-inc-6\` đều khoẻ: \`web\` 2/2 Ready, Service có 2 endpoint, \`API_KEY\` bằng giá trị gốc của Secret, quota \`baseline\` còn với \`hard.pods\` ≥ 3, readinessProbe còn trỏ cổng 8080 và NetworkPolicy \`baseline\` cho Pod cùng namespace gọi \`web\`. \`~/drills/d15/answers.env\` có \`INC_1\` … \`INC_6\` khớp \`~/drills/d15/.map\`, và bạn có một sổ tay thứ tự triage riêng.

Lỗi hay gặp để tự kiểm: nâng \`hard.pods\` mà quên chờ quota controller cập nhật \`status\` (chờ vài giây rồi mới \`rollout status\`); sửa Service trong sự cố selector bằng \`kubectl edit\` rồi lưu sai thụt lề (kiểm \`get ep web\` có địa chỉ); \`patch --type=json\` với \`op: replace\` trên đường dẫn không tồn tại báo lỗi (đường dẫn \`env/0\` đúng khi \`API_KEY\` là env đầu tiên).`,
      projectDelta: `Ứng dụng mẫu không đổi. Buổi này dùng sáu bản sao nhỏ của app web trong các namespace \`ckad-inc-*\` để luyện chẩn đoán, và để lại một thứ tự triage cố định dùng cho đề mock d16, d17.`,
    },
    review: [
      {
        q: `Rollout đứng, \`curl\` vào Service vẫn trả 200. Vì sao app vẫn "sống", và lệnh nào cho bạn biết rollout đã hỏng?`,
        a: `Deployment đặt \`maxUnavailable: 0\`: Pod cũ chỉ bị thay khi Pod mới Ready, nên Pod cũ vẫn phục vụ. \`k rollout status deploy/web\` (hay \`READY\` so với \`DESIRED\`, cột \`UP-TO-DATE\`) cho thấy bản mới chưa lên; sau \`progressDeadlineSeconds\` Deployment có condition \`Progressing=False\` với lý do \`ProgressDeadlineExceeded\`. Nhìn kết quả cuối (HTTP 200) thì không thấy gì: hãy kiểm trạng thái mong muốn.`,
      },
      {
        q: `Hai sự cố đều có Pod cũ Ready và rollout kẹt: một cái Pod mới \`ErrImagePull\`, cái kia \`Running 0/1\`. Hai lỗi khác nhau ở đâu và bạn đọc gì để tách chúng trong một lần nhìn?`,
        a: `\`ErrImagePull\` nghĩa là container chưa tạo được: không có log, lý do ở Events của \`describe pod\` (\`Failed to pull image … not found\`). \`Running 0/1\` là container đã chạy nhưng readiness thất bại: \`logs\` thấy app khoẻ, lý do ở Events (\`Readiness probe failed\`). Cột \`STATUS\` tách hai lỗi ngay ở bước đầu; cách sửa cũng khác (image của template, hay cổng probe của template).`,
      },
      {
        q: `Rollout kẹt nhưng \`k get pod\` không có Pod mới nào để \`describe\`. Bạn tìm lý do ở đâu và dấu hiệu nào cho biết là quota?`,
        a: `ReplicaSet mới không tạo nổi Pod, nên lý do nằm ở ReplicaSet và events, không ở Pod: \`k get rs\` thấy ReplicaSet mới \`CURRENT 0\`, \`k describe rs\` hay \`k get events --sort-by=.lastTimestamp\` có \`FailedCreate\` kèm \`exceeded quota: baseline, requested: pods=1, used: pods=2, limited: pods=2\`. \`k get quota baseline\` cho \`USED\` bằng \`HARD\`. Sửa bằng nâng \`hard.pods\`, không xoá quota.`,
      },
      {
        q: `Pod Ready, Service có endpoint, mà gọi \`http://web/\` từ một Pod khác thì hết giờ. Bạn nghĩ tới gì, và lỗi này khác lỗi selector lệch ở triệu chứng nào?`,
        a: `NetworkPolicy chặn ingress: \`describe netpol\` cho thấy Pod \`app=web\` bị cô lập mà không có rule nào mở. Triệu chứng tách: policy làm gói tin bị bỏ nên \`curl\` **hết giờ** và \`get ep\` vẫn có địa chỉ; selector lệch làm \`get ep\` rỗng và \`curl\` bị **từ chối ngay** (không có backend). Hai lỗi đều "không gọi được" nhưng khác ở endpoints và kiểu lỗi.`,
      },
      {
        q: `Vì sao xoá ResourceQuota, xoá readinessProbe, hay bỏ env \`API_KEY\` không tính là sửa dù rollout xong?`,
        a: `Ba cách đó làm triệu chứng biến mất bằng cách bỏ thứ bảo vệ hay cấu hình: không còn giới hạn Pod của namespace, traffic tới cả Pod chưa sẵn sàng, app chạy mà thiếu khoá cấu hình. Sửa tận gốc là đổi đúng trường sai: nâng \`hard.pods\`, trả cổng probe về 8080, trỏ env về key có thật của Secret. Đề thi chấm đúng những chỗ đó.`,
      },
    ],
  },
];
