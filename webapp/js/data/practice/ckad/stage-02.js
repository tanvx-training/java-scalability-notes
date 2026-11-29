// Chặng d2 — Triển khai. d05, d06 đầy đủ (lab ở labs/ckad/sessions/d05/, labs/ckad/sessions/d06/).

export const sessions = [
  // ───────────────────────────── d05 ─────────────────────────────
  {
    id: "d05",
    stage: "st-d2",
    title: "Blue/green và canary bằng primitive, tinh chỉnh rolling update",
    durationMin: 80,
    domain: "deployment",
    competencies: ["dp-strategy", "dp-rolling"],
    requires: ["d04"],
    status: "published",
    pieces: ["canary"],
    goals: [
      "Làm blue/green bằng hai Deployment `web-blue`, `web-green` và đổi selector của Service `web`, giữ bản cũ chạy để quay lại ngay.",
      "Làm canary bằng tỷ lệ replica (4 bản ổn định + 1 bản mới dưới cùng nhãn `app=api` của Service), gọi thử và đếm tỷ lệ lưu lượng thật.",
      "Đặt `maxSurge: 1`, `maxUnavailable: 0` và dùng `rollout pause`/`rollout resume` để gom hai thay đổi vào một revision.",
      "Đọc một rollout kẹt vì tag image sai, đếm Pod còn phục vụ, rồi `rollout undo`.",
    ],
    skills: [
      { skill: "k-bluegreen-selector", level: "Viết được không tra" },
      { skill: "k-canary-replicas", level: "Viết được không tra" },
      { skill: "k-surge-unavailable", level: "Viết được không tra" },
      { skill: "k-rollout-pause", level: "Gõ được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Service là bộ cân bằng tải theo nhãn.** Service không biết Deployment nào cả: nó chỉ có \`selector\`, và mọi Pod Ready mang đủ các nhãn đó (ở cùng namespace) thành endpoint của nó (EndpointSlice). Client gọi tên \`web\` (hay ClusterIP của nó) không bao giờ đổi; thứ đổi là tập Pod phía sau. Nhờ vậy, mọi chiến lược triển khai của buổi này chỉ là ba cách chơi với nhãn và số replica:

| Chiến lược | Dựng bằng | Đổi lưu lượng bằng | Quay lại bằng | Tốn |
|---|---|---|---|---|
| Rolling update (mặc định) | một Deployment | controller thay dần Pod cũ bằng Pod mới (\`maxSurge\`, \`maxUnavailable\`) | \`rollout undo\` (lại một lượt rolling) | thêm tối đa \`maxSurge\` Pod |
| Blue/green | hai Deployment khác nhãn \`color\` | đổi \`selector\` của Service: **cả đội** đổi một lần | đổi selector về, tức thì | gấp đôi số Pod trong lúc chuyển |
| Canary | hai Deployment chung nhãn mà Service chọn | tỷ lệ replica (1 trên 5 ≈ 20%) | scale bản canary về 0 hay xoá nó | thêm vài Pod |

**Blue/green giống đổi bean theo profile, chỉ khác là không khởi động lại.** Ở Spring, \`@Profile("green")\` chọn một cài đặt khác của cùng interface, nhưng phải khởi động lại context. Ở đây \`web-blue\` và \`web-green\` cùng chạy; \`kubectl set selector svc web app=web,color=green\` đổi toàn bộ lưu lượng mới sang green gần như tức thì (đo trên lab: phản hồi \`web-green-\` đầu tiên 86 ms sau lệnh, trước đó còn đúng một phản hồi blue; 20/20 request kế tiếp đều tới green), và \`web-blue\` vẫn 2/2 nên quay lại cũng chỉ là một lệnh. Cái giá: gấp đôi tài nguyên trong lúc chuyển, và hai bản phải dùng chung được dữ liệu (schema cơ sở dữ liệu tương thích cả hai phía). Kết nối TCP đang mở (keep-alive, pool của client Java) vẫn nằm ở Pod cũ cho tới khi đóng: kube-proxy chỉ chọn endpoint lúc **mở kết nối**.

**Canary bằng tỷ lệ replica chỉ thô.** \`api-stable\` (4 Pod, \`track=stable\`) và \`api-canary\` (1 Pod, \`track=canary\`) cùng mang \`app=api\`; Service \`api\` chỉ chọn \`app=api\` nên có 5 endpoint. kube-proxy ở chế độ iptables (của lab) chọn ngẫu nhiên đều một endpoint cho **mỗi kết nối mới**, nên mỗi request mở kết nối riêng có xác suất 1/5 tới canary. 20% là **xác suất, không phải hạn ngạch**: đo trên lab qua 23 lần, mỗi lần 200 request, canary nhận 29–53 (14,5–26,5%, trung bình 19,5%); 8 lần 50 request thì 6–18. Muốn 5% thì cần 1 canary trên 19 Pod ổn định; muốn chia chính xác theo request, hay theo header/cookie ("chỉ nhân viên nội bộ dùng bản mới"), thì cần tầng L7: annotation canary của ingress-nginx ([CKA s29](#/practice/cka/s29)) hay \`weight\` trong \`backendRefs\` của HTTPRoute ([CKA s30](#/practice/cka/s30)). Client giữ kết nối lâu (HTTP keep-alive, gRPC) thì tỷ lệ tính theo kết nối, có thể lệch xa 20%.

**\`maxSurge\` và \`maxUnavailable\`.** Trong lúc rolling, controller giữ số Pod trong khoảng \`[replicas − maxUnavailable, replicas + maxSurge]\`:
- giá trị là số nguyên hoặc phần trăm của \`replicas\`; \`maxSurge\` làm tròn **lên**, \`maxUnavailable\` làm tròn **xuống**; mặc định cả hai 25% (4 replica: surge 1, unavailable 1);
- \`maxSurge: 1, maxUnavailable: 0\`: luôn có đủ 4 Pod Ready, thêm Pod mới từng cái, chỉ xoá Pod cũ khi Pod mới Ready. Chậm hơn, cần dư tài nguyên cho 1 Pod, nhưng **không bao giờ mất sức phục vụ**;
- \`maxSurge: 0, maxUnavailable: 1\`: không cần tài nguyên dư (node chật), nhưng có lúc chỉ còn 3 Pod;
- cả hai bằng 0 thì apiserver từ chối (rollout không đi được).

**\`maxUnavailable: 0\` giữ sức phục vụ khi image lỗi.** Tình huống hỏng của buổi: \`set image\` sang tag \`2.67.0-missing\` không tồn tại. Pod mới kẹt \`ErrImagePull\`/\`ImagePullBackOff\`, không bao giờ Ready, nên controller không được xoá Pod cũ nào: rollout đứng yên với 4 Pod cũ Ready + 1 Pod mới hỏng, Service vẫn trả lời bình thường. Số Pod còn phục vụ khi kẹt luôn là \`replicas − maxUnavailable\`; với mặc định 25%, controller đã kịp xoá 1 Pod cũ và chỉ còn 3. Kubernetes không tự rollback: sau \`progressDeadlineSeconds\` (mặc định 600 giây) condition \`Progressing\` thành \`False\` (\`ProgressDeadlineExceeded\`), \`rollout status\` thoát mã khác 0, còn bạn phải \`rollout undo\`. ReplicaSet tag sai còn lại với 0 replica: đó là lịch sử revision, không phải rác.

**\`rollout pause\` gom nhiều thay đổi vào một revision.** Mỗi lần template của Pod đổi (\`set env\`, \`set resources\`, \`set image\`, \`edit\`) là một ReplicaSet mới và một lượt rolling. Hai lệnh liền nhau không pause: hai lượt rolling, một ReplicaSet trung gian chỉ có env mới mà resources cũ (từng chạy thật trên production). \`rollout pause\` cho Deployment ghi nhận thay đổi vào \`spec\` mà không tạo ReplicaSet mới; \`rollout resume\` tạo **một** ReplicaSet mang tất cả. Giống gom nhiều câu \`UPDATE\` vào một transaction: hoặc thấy cả hai thay đổi, hoặc không thấy cái nào. Đổi \`strategy\` (như \`maxSurge\`) không đổi template nên không tạo revision.`,
    refs: [
      { label: "CKAD Study Guide, chương 11 (Deployment Strategies)", href: "#/docs/ckadbook-11" },
      { label: "CKAD Study Guide, chương 10 (Deployments)", href: "#/docs/ckadbook-10" },
      { label: "Bài lộ trình CKAD: Blue/Green và Canary bằng labels + services", href: "#/roadmap/ckad/w3-5" },
      { label: "Bài lộ trình CKAD: Strategies — RollingUpdate (maxSurge/maxUnavailable) và Recreate", href: "#/roadmap/ckad/w3-4" },
      { label: "Bài lộ trình CKAD: Rolling updates và rollbacks", href: "#/roadmap/ckad/w3-3" },
      { label: "Bài lộ trình CKAD: Endpoints — Service tìm Pod qua selector", href: "#/roadmap/ckad/w6-3" },
      { label: "kubernetes.io: Deployments — Rolling Update Deployment, Max Unavailable, Max Surge", href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#max-surge" },
      { label: "kubernetes.io: Pausing and Resuming a rollout of a Deployment", href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#pausing-and-resuming-a-deployment" },
      { label: "kubernetes.io: Failed Deployment (progressDeadlineSeconds)", href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#failed-deployment" },
      { label: "kubernetes.io: Managing Workloads — Canary deployments", href: "https://kubernetes.io/docs/concepts/workloads/management/#canary-deployments" },
      { label: "kubernetes.io: kubectl set selector", href: "https://kubernetes.io/docs/reference/kubectl/generated/kubectl_set/kubectl_set_selector/" },
    ],
    stateIn: "Đầu ra d04 (`./labs/lab verify ckad d04` đạt 7/7): namespace `ckad` có Deployment `hello` (d01, d02), Job và CronJob của d03, Pod `hello-info` của d04. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d04`. Rồi `./labs/lab begin ckad d05`: verify d04 kiểm đầu vào; `setup.sh` kéo image `registry.k8s.io/e2e-test-images/agnhost:2.67.0` vào containerd của cka-w1, cka-w2 (khoảng 30 giây lần đầu), tạo `~/ckad/d05` và `~/drills/d05`, xoá `~/drills/d05/answers.env` của lần trước, chép `~/ckad/d05/web-blue.yaml` và tạo Deployment `web-blue` (2 replica, nhãn `app=web,color=blue`) cùng Service `web` (cổng 8080, chọn `app=web,color=blue`) nếu chưa có. `begin` lần hai không đụng object đã có. Buổi này không đụng `deploy/hello` hay namespace `shop`.",
    stateOut: "Namespace `ckad` có thêm Deployment `web-blue`, `web-green` (2/2 mỗi cái) với Service `web` chọn `app=web,color=green`; Deployment `api-stable` (4 Pod, `track=stable`) và `api-canary` (1 Pod, `track=canary`, `API_VERSION=v2`) dưới Service `api` chọn `app=api`; `api-stable` có `maxSurge: 1`, `maxUnavailable: 0`, chạy ReplicaSet mang `API_VERSION=v2` và limit CPU `40m`, còn ReplicaSet tag `2.67.0-missing` với 0 replica; `STUCK_READY` trong `~/drills/d05/answers.env`. Deployment `hello`, `hello-info`, Job và CronJob của d01–d04 không đổi.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab begin ckad d05` (verify d04 phải đạt 7/7). Trên cka-cp đọc `~/ckad/d05/web-blue.yaml`, rồi `k -n ckad get deploy,svc,endpointslice -l app=web -o wide` và `k -n ckad get pod -l app=web -L color`. Gọi Service từ cka-cp: `ip=$(k -n ckad get svc web -o jsonpath='{.spec.clusterIP}'); for i in $(seq 10); do curl -s $ip:8080; echo; done`. agnhost `serve-hostname` trả về tên Pod: phản hồi nào đang tới?" },
      { id: "t2", text: "Bản green: sinh khung bằng `k -n ckad create deploy web-green --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 --port=8080 $do -- /agnhost serve-hostname --port 8080 > ~/ckad/d05/web-green.yaml`. Sửa nhãn ở cả ba chỗ (`metadata.labels`, `spec.selector.matchLabels`, `spec.template.metadata.labels`) thành `app: web`, `color: green`; thêm `readinessProbe` httpGet `/` cổng 8080 và resources requests `10m`/`16Mi`, limits `50m`/`32Mi` như `web-blue`. Apply, chờ 2/2. Gọi lại Service `web`: green đã nhận lưu lượng chưa? Vì sao?" },
      { id: "t3", text: "Chuyển sang green: đổi selector của Service `web` thành `app=web,color=green` (`k -n ckad set selector svc web app=web,color=green`, hoặc `patch`/`edit`). Xem EndpointSlice của `web`, rồi gọi 20 lần và đếm theo tên Deployment: `for i in $(seq 20); do curl -s $ip:8080; echo; done | sed -E 's/-[a-z0-9]+-[a-z0-9]{5}$//' | sort | uniq -c`. Thử quay lại blue rồi sang green lần nữa: mất bao lâu? Giữ `web-blue` 2/2." },
      { id: "t4", text: "Canary: trong `~/ckad/d05/api.yaml` viết Deployment `api-stable` (4 replica, nhãn `app=api,track=stable`, env `API_VERSION=v1`), Deployment `api-canary` (1 replica, nhãn `app=api,track=canary`, env `API_VERSION=v2`), cùng image agnhost với `args: [serve-hostname, --port, \"8080\"]`, container tên `api`, readinessProbe và resources như t2; và Service `api` cổng 8080 chọn **chỉ** `app=api`. Apply, chờ cả hai Deployment, xem EndpointSlice của `api` (bao nhiêu endpoint?). Gọi ClusterIP của `api` 50 lần và đếm như t3. Chạy lại vòng 50 lần: số có giống lần trước không?" },
      { id: "t5", text: "Rolling không mất sức phục vụ: đặt `strategy.rollingUpdate` của `api-stable` là `maxSurge: 1`, `maxUnavailable: 0` (`patch` hay `edit`). Rồi `k -n ckad rollout pause deploy/api-stable`, `k -n ckad set env deploy/api-stable -c api API_VERSION=v2`, `k -n ckad set resources deploy/api-stable -c api --limits=cpu=40m,memory=32Mi`; xem `k -n ckad get rs -l app=api,track=stable` (có ReplicaSet mới chưa?). `k -n ckad rollout resume deploy/api-stable`, `rollout status`, `rollout history`: bao nhiêu revision mới?" },
      { id: "t6", text: "Tình huống hỏng: `k -n ckad set image deploy/api-stable api=registry.k8s.io/e2e-test-images/agnhost:2.67.0-missing`, rồi `k -n ckad rollout status deploy/api-stable --timeout=30s` (nó có xong không?) và `k -n ckad get pod -l app=api,track=stable`. Đếm Pod `api-stable` đang Ready (không tính Pod `Terminating`), ghi `STUCK_READY=<số đó>` vào `~/drills/d05/answers.env`, và giải thích con số bằng `spec.replicas` và `maxUnavailable`. Rồi `k -n ckad rollout undo deploy/api-stable`, chờ xong, xem `k -n ckad get rs -l app=api -o wide`." },
      { id: "t7", text: "Trên Mac: `./labs/lab verify ckad d05` phải đạt 5/5." },
    ],
    hints: [
      "`k create deploy … -- <lệnh>`: mọi thứ sau `--` thành `command` của container (ghi đè ENTRYPOINT `/agnhost` của image), nên phải viết cả `/agnhost serve-hostname --port 8080`. Muốn giữ ENTRYPOINT thì sửa YAML thành `args:`. Không có `--port 8080` thì agnhost nghe ở cổng mặc định 9376 và readinessProbe cổng 8080 không bao giờ đạt.",
      "`selector.matchLabels` của Deployment bất biến sau khi tạo: sửa nhãn trong YAML **trước** khi apply lần đầu. Apply nhầm với nhãn `app: web-green` thì `k -n ckad delete deploy web-green` rồi apply lại; Pod của nó không có `color` nên Service `web` không chọn nhầm.",
      "Service chọn Pod theo **mọi** nhãn trong selector. Chỉ `app=web` thì Service trộn blue và green (4 endpoint, khoảng nửa mỗi bên); blue/green cần nhãn phân biệt (`color`) trong selector của Service và của từng Deployment. Ngược lại, canary cần selector **không** có `track`.",
      "`set selector` thay **toàn bộ** selector: `k set selector svc web color=green` làm mất `app=web`. `k patch svc web -p '{\"spec\":{\"selector\":{\"color\":\"green\"}}}'` (merge patch) thì giữ `app=web` và chỉ đổi `color`.",
      "Đang pause, `rollout status` chờ mãi (không có gì để rollout) và `rollout undo` báo lỗi: resume trước. `set env`/`set resources` không cần pause để chạy được; pause chỉ để chúng ra **một** revision.",
      "Đếm Pod Ready lúc kẹt: cột READY `1/1` và STATUS `Running`. Ngay sau `set image`, vài Pod cũ có thể đang `Terminating` (của lượt rolling trước, agnhost cần hết 30 giây grace): không tính chúng. Hay đếm bằng `k -n ckad get deploy api-stable` (cột READY `4/4`, UP-TO-DATE `1`).",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, sau \`begin ckad d05\`); tên Pod, hash và IP của bạn sẽ khác. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d05\`.

**1. Bản blue có sẵn**

\`\`\`bash
k -n ckad get pod -l app=web -o wide
# NAME                       READY   STATUS    RESTARTS   AGE   IP              NODE     NOMINATED NODE   READINESS GATES
# web-blue-675879bfd-bbfbp   1/1     Running   0          13s   10.244.95.164   cka-w1   <none>           <none>
# web-blue-675879bfd-wcl9m   1/1     Running   0          13s   10.244.62.139   cka-w2   <none>           <none>
ip=$(k -n ckad get svc web -o jsonpath='{.spec.clusterIP}')
for i in $(seq 6); do curl -s $ip:8080; echo; done
# web-blue-675879bfd-wcl9m
# web-blue-675879bfd-wcl9m
# web-blue-675879bfd-bbfbp
# …
\`\`\`

\`serve-hostname\` trả lời mọi đường dẫn bằng hostname của Pod, tức tên Pod: nhờ đó đọc phản hồi là biết request tới Deployment nào. Mỗi \`curl\` là một kết nối mới nên kube-proxy chọn lại endpoint mỗi lần.

**2. Bản green**

\`\`\`bash
k -n ckad create deploy web-green --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=2 --port=8080 \\
  $do -- /agnhost serve-hostname --port 8080 > web-green.yaml
\`\`\`

Sửa \`web-green.yaml\` (phần \`spec\`):

\`\`\`yaml
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
      color: green
  template:
    metadata:
      labels:
        app: web
        color: green
    spec:
      containers:
      - name: agnhost
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        command: ["/agnhost", "serve-hostname", "--port", "8080"]
        ports:
        - containerPort: 8080
        readinessProbe:
          httpGet: {path: /, port: 8080}
          periodSeconds: 5
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
\`\`\`

\`\`\`bash
k apply -f web-green.yaml && k -n ckad rollout status deploy/web-green
k -n ckad get pod -l app=web -L color
# NAME                         READY   STATUS    RESTARTS   AGE     COLOR
# web-blue-675879bfd-bbfbp     1/1     Running   0          3m13s   blue
# web-blue-675879bfd-wcl9m     1/1     Running   0          3m13s   blue
# web-green-6dd65c6dd8-mjd2g   1/1     Running   0          4s      green
# web-green-6dd65c6dd8-mwkw2   1/1     Running   0          4s      green
\`\`\`

Green đã chạy nhưng chưa nhận request nào: Service \`web\` vẫn chọn \`color=blue\`. Đây là lúc kiểm bản mới từ bên trong (gọi thẳng IP Pod, \`k port-forward\`) trước khi cho người dùng thấy.

**3. Đổi cả đội sang green**

\`\`\`bash
k -n ckad set selector svc web app=web,color=green
# service/web selector updated
k -n ckad get endpointslice -l kubernetes.io/service-name=web
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS                     AGE
# web-52mnd   IPv4          8080    10.244.95.165,10.244.62.165   3m13s
for i in $(seq 20); do curl -s $ip:8080; echo; done | sed -E 's/-[a-z0-9]+-[a-z0-9]{5}$//' | sort | uniq -c
#      20 web-green
\`\`\`

\`sed\` bỏ đuôi \`-<pod-template-hash>-<5 ký tự>\` của tên Pod để đếm theo Deployment. Quay lại blue là \`k -n ckad set selector svc web app=web,color=blue\`, cũng có hiệu lực ngay vì \`web-blue\` vẫn 2/2. Cách khác cho cùng kết quả: \`k -n ckad patch svc web -p '{"spec":{"selector":{"color":"green"}}}'\` (merge patch giữ \`app=web\`), hay \`k -n ckad edit svc web\`. Verify chấm selector, EndpointSlice và 20 phản hồi thật, không chấm lệnh bạn dùng.

**4. Canary bằng tỷ lệ replica**

\`api.yaml\` (Deployment \`api-canary\` giống \`api-stable\`, chỉ khác tên, \`replicas: 1\`, \`track: canary\`, \`API_VERSION: v2\`):

\`\`\`yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-stable
  namespace: ckad
  labels: {app: api, track: stable}
spec:
  replicas: 4
  selector:
    matchLabels: {app: api, track: stable}
  template:
    metadata:
      labels: {app: api, track: stable}
    spec:
      containers:
      - name: api
        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
        args: ["serve-hostname", "--port", "8080"]
        env:
        - {name: API_VERSION, value: v1}
        ports:
        - containerPort: 8080
        readinessProbe:
          httpGet: {path: /, port: 8080}
          periodSeconds: 5
        resources:
          requests: {cpu: 10m, memory: 16Mi}
          limits: {cpu: 50m, memory: 32Mi}
---
# … api-canary …
---
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: ckad
spec:
  selector: {app: api}
  ports:
  - {port: 8080, targetPort: 8080}
\`\`\`

\`\`\`bash
k apply -f api.yaml
k -n ckad rollout status deploy/api-stable && k -n ckad rollout status deploy/api-canary
k -n ckad get endpointslice -l kubernetes.io/service-name=api
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS                                               AGE
# api-pmblm   IPv4          8080    10.244.62.166,10.244.95.170,10.244.95.166 + 2 more...   7s
api=$(k -n ckad get svc api -o jsonpath='{.spec.clusterIP}')
for i in $(seq 50); do curl -s $api:8080; echo; done | sed -E 's/-[a-z0-9]+-[a-z0-9]{5}$//' | sort | uniq -c
#      18 api-canary
#      32 api-stable
\`\`\`

Kỳ vọng 10 trên 50, lần này 18; bảy lần khác trên lab ra 6, 8, 10, 11, 11, 11, 12. Mỗi kết nối là một lần tung xúc xắc 5 mặt, nên 50 request dao động mạnh; 200 request (verify dùng) cho 14,5–26,5% qua 23 lần đo. Selector của Deployment có \`track\` để hai Deployment không tranh Pod của nhau; selector của Service **không** có \`track\` để gộp cả hai. Canary qua một Service riêng (\`api-canary\`) thì người dùng của \`api\` không bao giờ tới bản mới: đó không còn là canary.

**5. Pause, hai thay đổi, resume: một revision**

\`\`\`bash
k -n ckad patch deploy api-stable -p '{"spec":{"strategy":{"type":"RollingUpdate","rollingUpdate":{"maxSurge":1,"maxUnavailable":0}}}}'
k -n ckad rollout pause deploy/api-stable
k -n ckad set env deploy/api-stable -c api API_VERSION=v2
k -n ckad set resources deploy/api-stable -c api --limits=cpu=40m,memory=32Mi
k -n ckad get rs -l app=api,track=stable
# NAME                    DESIRED   CURRENT   READY   AGE
# api-stable-7f76c9d47c   4         4         4       8s
k -n ckad rollout resume deploy/api-stable
k -n ckad rollout status deploy/api-stable
# Waiting for deployment "api-stable" rollout to finish: 1 out of 4 new replicas have been updated...
# …
# deployment "api-stable" successfully rolled out
k -n ckad rollout history deploy/api-stable
# REVISION  CHANGE-CAUSE
# 1         <none>
# 2         <none>
\`\`\`

Lúc pause vẫn chỉ có ReplicaSet gốc: \`spec.template\` đã đổi nhưng controller chưa tạo ReplicaSet mới. Resume tạo đúng một ReplicaSet (revision 2) mang cả \`API_VERSION=v2\` và limit CPU \`40m\`; Pod thay dần từng cái (\`maxSurge: 1\`), số Pod Ready không lúc nào dưới 4. Không pause thì \`set env\` và \`set resources\` ra hai revision và một ReplicaSet trung gian (env mới, CPU cũ): verify đỏ (đo trên lab).

Giới hạn của phần chấm này: verify chỉ thấy ReplicaSet còn lại trên cluster, không thấy lệnh bạn gõ. Một lệnh duy nhất đổi cả hai trường (\`k edit\`, \`k apply\` một tệp đã sửa cả env và resources, hay \`k patch\` cả hai) cũng ra đúng một ReplicaSet và được chấm đạt như pause/resume: đó cũng là một revision, chỉ là không luyện \`rollout pause\`. Ngược lại, đi hai lệnh không pause rồi xoá ReplicaSet trung gian (0 replica) thì verify không còn dấu vết nào để bắt. Phần chấm bảo đảm kết quả (một revision mang cả hai thay đổi), còn luyện đúng lệnh là việc của bạn.

**6. Tình huống hỏng: tag không tồn tại**

\`\`\`bash
k -n ckad set image deploy/api-stable api=registry.k8s.io/e2e-test-images/agnhost:2.67.0-missing
k -n ckad rollout status deploy/api-stable --timeout=30s
# Waiting for deployment "api-stable" rollout to finish: 1 out of 4 new replicas have been updated...
# error: timed out waiting for the condition
k -n ckad get pod -l app=api,track=stable
# NAME                          READY   STATUS             RESTARTS   AGE
# api-stable-6d7c4f467-9t8ls    0/1     ImagePullBackOff   0          24s
# api-stable-76d9fbbfc8-2s26x   1/1     Running            0          36s
# api-stable-76d9fbbfc8-m2x7x   1/1     Running            0          38s
# api-stable-76d9fbbfc8-pbk2h   1/1     Running            0          33s
# api-stable-76d9fbbfc8-r78cx   1/1     Running            0          31s
# api-stable-7f76c9d47c-72scq   1/1     Terminating        0          46s
# api-stable-7f76c9d47c-hzrzm   1/1     Terminating        0          46s
echo STUCK_READY=4 > ~/drills/d05/answers.env
k -n ckad rollout undo deploy/api-stable
# Warning: resource deployments/api-stable was previously managed with 'kubectl apply'. Rolling back will not update
# the kubectl.kubernetes.io/last-applied-configuration annotation, …
# deployment.apps/api-stable rolled back
k -n ckad get rs -l app=api -o wide
# NAME                    DESIRED   CURRENT   READY   …   IMAGES                                                   …
# api-canary-6c8f66fd95   1         1         1       …   registry.k8s.io/e2e-test-images/agnhost:2.67.0           …
# api-stable-6d7c4f467    0         0         0       …   registry.k8s.io/e2e-test-images/agnhost:2.67.0-missing   …
# api-stable-76d9fbbfc8   4         4         4       …   registry.k8s.io/e2e-test-images/agnhost:2.67.0           …
# api-stable-7f76c9d47c   0         0         0       …   registry.k8s.io/e2e-test-images/agnhost:2.67.0           …
\`\`\`

Pod mới (\`6d7c4f467\`) không bao giờ Ready, nên với \`maxUnavailable: 0\` controller không được xoá thêm Pod cũ nào: 4 Pod \`76d9fbbfc8\` (bản v2 + CPU 40m) vẫn Ready, \`STUCK_READY = replicas − maxUnavailable = 4 − 0 = 4\`. Hai Pod \`7f76c9d47c\` đang \`Terminating\` là đuôi của lượt rolling trước (agnhost \`serve-hostname\` không thoát khi nhận SIGTERM: đo trên lab, xoá một Pod mất 31 giây với \`terminationGracePeriodSeconds: 30\`, tức kubelet phải SIGKILL khi hết grace), không tính. \`rollout undo\` trả template về revision trước (bản v2 + CPU 40m, dùng lại ReplicaSet \`76d9fbbfc8\`); ReplicaSet tag sai còn lại với 0 replica. Cảnh báo của \`undo\`: \`last-applied-configuration\` vẫn là bản trong \`api.yaml\` (v1, 50m), nên lần \`k apply -f api.yaml\` sau sẽ đưa Deployment về v1: sửa \`api.yaml\` cho khớp nếu bạn còn quản lý bằng tệp.

\`STUCK_READY\` tính được ngay từ spec (\`4 − 0\`) mà không cần nhìn rollout kẹt: con số chỉ để bạn đối chiếu lý thuyết với cột READY. Bằng chứng verify thật sự chấm là dấu vết trên cluster: ReplicaSet tag \`2.67.0-missing\` của \`api-stable\` còn đó với 0 replica (có \`set image\` tag sai, rồi \`undo\`), không còn Pod nào của nó, và ReplicaSet hiện tại là bản v2 + CPU 40m.

Lời giải tự động: \`labs/ckad/sessions/d05/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; \`web-blue.yaml\` ở \`labs/ckad/sessions/d05/files/\`).`,
    exam: {
      patterns: [
        "\"Deployment X (bản 1) đang chạy sau Service S. Tạo bản 2 tên Y, chuyển toàn bộ lưu lượng của S sang Y mà không xoá X\" — Deployment mới có nhãn phân biệt (`version=v2`), đợi Ready, rồi `k set selector svc S app=…,version=v2` hay `patch`; kiểm `k get endpointslice -l kubernetes.io/service-name=S`.",
        "\"Chạy canary nhận khoảng 20% lưu lượng của Service S, tổng 5 Pod\" — bản cũ 4 replica, bản mới 1 replica, cùng nhãn mà S chọn; S không được chọn nhãn chỉ bản cũ có. Đề nói \"tổng N Pod\" thì scale bản cũ xuống cho đủ.",
        "\"Cập nhật Deployment sao cho không bao giờ có ít hơn N Pod sẵn sàng / không quá N+1 Pod\" — `strategy.rollingUpdate.maxUnavailable: 0`, `maxSurge: 1` (`k explain deploy.spec.strategy.rollingUpdate`).",
        "\"Tạm dừng rollout, đổi image và biến môi trường, rồi tiếp tục, sao cho chỉ có một revision mới\" — `k rollout pause`, `k set image`, `k set env`, `k rollout resume`, kiểm `k rollout history`.",
        "\"Rollout của Deployment D bị lỗi, đưa về bản chạy được trước đó\" — `k rollout history deploy/D`, `k rollout undo deploy/D` (hay `--to-revision=N`), `k rollout status`.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 6 phút, namespace `ckad`: Deployment `ver-a` (agnhost `2.67.0`, `serve-hostname --port 8080`, 1 replica, nhãn `app=ver,v=a`, requests `10m`/`16Mi`, limits `50m`/`32Mi`) và Service `ver` cổng 8080 chọn `app=ver,v=a`. Rồi tạo `ver-b` (giống hệt, nhãn `v=b`) và chuyển Service `ver` sang `ver-b` mà không xoá `ver-a`. Kiểm bằng `curl` tới ClusterIP của `ver` từ cka-cp trước và sau khi chuyển. Dọn cả ba object.",
          timeLimitMin: 6,
          solution: "```bash\nIMG=registry.k8s.io/e2e-test-images/agnhost:2.67.0\nk -n ckad create deploy ver-a --image=$IMG --port=8080 $do -- /agnhost serve-hostname --port 8080 > ver-a.yaml\nvim ver-a.yaml        # app: ver-a → app: ver + v: a ở ba chỗ (metadata, matchLabels, template); resources: {} → requests/limits\nsed 's/v: a/v: b/; s/ver-a/ver-b/' ver-a.yaml > ver-b.yaml\nk apply -f ver-a.yaml -f ver-b.yaml\nk -n ckad expose deploy ver-a --name=ver --port=8080\nk -n ckad get svc ver -o jsonpath='{.spec.selector}'; echo\n# {\"app\":\"ver\",\"v\":\"a\"}\nip=$(k -n ckad get svc ver -o jsonpath='{.spec.clusterIP}')\ncurl -s $ip:8080; echo\n# ver-a-7c4d475c85-9t7tn\nk -n ckad set selector svc ver app=ver,v=b\ncurl -s $ip:8080; echo\n# ver-b-756f78957d-tgtwn\nk -n ckad delete deploy ver-a ver-b && k -n ckad delete svc ver\n```\nPhần sửa trong vim:\n```yaml\nmetadata:\n  labels:\n    app: ver\n    v: a\n  name: ver-a\nspec:\n  selector:\n    matchLabels:\n      app: ver\n      v: a\n  template:\n    metadata:\n      labels:\n        app: ver\n        v: a\n    spec:\n      containers:\n      - command: [/agnhost, serve-hostname, --port, \"8080\"]\n        …\n        resources:\n          requests: {cpu: 10m, memory: 16Mi}\n          limits: {cpu: 50m, memory: 32Mi}\n```\n`k expose deploy ver-a` chép selector của Deployment (`app=ver,v=a`), nhanh hơn `k create service clusterip` (selector `app=ver` theo tên, phải sửa). `sed` không có `g` vẫn đủ vì mỗi dòng chỉ có một chỗ cần đổi. Chuyển xong, `ver-a` vẫn chạy: quay lại là `set selector` thêm một lần.",
        },
        {
          text: "Trong 5 phút, namespace `ckad`: Deployment `roll` (agnhost `2.67.0`, `serve-hostname --port 8080`, 3 replica, requests `10m`/`16Mi`, limits `50m`/`32Mi`). Đặt strategy sao cho trong lúc cập nhật không bao giờ có quá 3 Pod và thiếu tối đa 1 Pod. Trong **một** revision, đặt env `MODE=fast` và memory limit `48Mi`. Xem `rollout history`, quay về revision 1, xem lại `rollout history` (revision 1 đâu rồi?), rồi xoá Deployment.",
          timeLimitMin: 5,
          solution: "```bash\nk -n ckad create deploy roll --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --replicas=3 --port=8080 \\\n  $do -- /agnhost serve-hostname --port 8080 > roll.yaml\nvim roll.yaml         # resources: {} → requests 10m/16Mi, limits 50m/32Mi\nk apply -f roll.yaml && k -n ckad rollout status deploy/roll\nk -n ckad patch deploy roll -p '{\"spec\":{\"strategy\":{\"rollingUpdate\":{\"maxSurge\":0,\"maxUnavailable\":1}}}}'\nk -n ckad rollout pause deploy/roll\nk -n ckad set env deploy/roll MODE=fast\nk -n ckad set resources deploy/roll --limits=cpu=50m,memory=48Mi\nk -n ckad rollout resume deploy/roll && k -n ckad rollout status deploy/roll\nk -n ckad rollout history deploy/roll\n# REVISION  CHANGE-CAUSE\n# 1         <none>\n# 2         <none>\nk -n ckad rollout undo deploy/roll --to-revision=1 && k -n ckad rollout status deploy/roll\nk -n ckad rollout history deploy/roll\n# REVISION  CHANGE-CAUSE\n# 2         <none>\n# 3         <none>\nk -n ckad delete deploy roll\n```\n\"Không quá 3 Pod\" là `maxSurge: 0`, \"thiếu tối đa 1\" là `maxUnavailable: 1`: Pod cũ bị xoá trước rồi Pod mới mới được tạo, nên không cần dư tài nguyên. Pause → hai thay đổi → resume chỉ thêm revision 2. Quay về revision 1 không tạo ReplicaSet mới: Deployment dùng lại ReplicaSet cũ và **đổi số** của nó thành revision mới nhất (3), nên revision 1 biến mất khỏi `history`. Đổi patch strategy không tạo revision vì không đổi template.",
        },
      ],
    },
    tips: [
      "Không nhớ tên trường: `k explain deploy.spec.strategy.rollingUpdate` (maxSurge, maxUnavailable, kiểu int-or-string). Patch nhanh: `k patch deploy D -p '{\"spec\":{\"strategy\":{\"rollingUpdate\":{\"maxSurge\":1,\"maxUnavailable\":0}}}}'`.",
      "Kiểm Service đang chọn ai: `k get endpointslice -l kubernetes.io/service-name=<svc>` (IP), `k get pod -l <selector của svc> -L <nhãn>` (tên và nhãn), và `k describe svc <svc>` dòng `Selector:`/`Endpoints:`. Endpoint rỗng gần như luôn là selector không khớp nhãn Pod hay Pod chưa Ready.",
      "Gọi Service trong đề: từ node thì `curl <ClusterIP>:<port>`; theo tên DNS thì từ một Pod: `k run tmp --rm -i --restart=Never --image=busybox:1.37 -- wget -qO- <svc>.<ns>:<port>`. `wget` của busybox giữ kết nối riêng cho mỗi lần chạy, như `curl`.",
      "`rollout status --timeout=30s` thoát mã 1 khi kẹt: đừng chờ 10 phút của `progressDeadlineSeconds`. Kẹt thì `k get pod` (ImagePullBackOff, CrashLoopBackOff, Pending), `k describe pod` (Events), rồi `rollout undo`.",
      "`k create deploy … -- cmd args` ghi `command:`, không phải `args:`; với image có ENTRYPOINT như agnhost phải ghi cả đường dẫn binary (`/agnhost`).",
    ],
    outcome: {
      md: `Namespace \`ckad\` có web chạy blue/green (Service \`web\` đã chuyển sang \`web-green\`, \`web-blue\` còn chạy để quay lại), api chạy canary 4 + 1 dưới một Service, và \`api-stable\` đã qua một rolling update không mất Pod nào, một rollout kẹt và một lần \`undo\`. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d05
\`\`\`

Verify đọc Deployment, ReplicaSet (theo ownerReference) và Pod của \`ckad\`: \`web-blue\`, \`web-green\` 2/2 với đúng nhãn; selector của Service \`web\` chọn đúng hai Pod green (chỉ \`app=web\` thì trộn blue và green: đỏ, đo trên lab), EndpointSlice có đúng hai IP đó, và 20 request \`curl\` tới ClusterIP từ cka-cp đều trả tên một Pod \`web-green-\`. Với canary: 4 + 1 Pod, Service \`api\` có selector đúng \`app=api\` và 5 endpoint (canary qua một Service riêng thì đỏ), 200 request đều tới Pod của hai Deployment, tỷ lệ canary trong 8–35% (kỳ vọng 20%; lần đo được in ra). Với rolling: \`maxSurge\` 1, \`maxUnavailable\` 0, không paused; còn ReplicaSet gốc (v1, CPU 50m); đúng một ReplicaSet dùng image đúng mang cả \`API_VERSION=v2\` và CPU \`40m\`, không ReplicaSet nào chỉ mang một trong hai (đổi bằng hai lệnh không pause thì đỏ), và đó là ReplicaSet hiện tại. Tình huống hỏng: ReplicaSet tag \`2.67.0-missing\` còn với 0 replica (dấu vết của \`set image\` sai rồi \`undo\`) và \`STUCK_READY\` bằng \`spec.replicas − maxUnavailable\` tính từ cluster; \`answers.env\` rỗng, chỉ có chú thích hay viết \`STUCK_READY: 4\` (thiếu \`=\`) thì đỏ. Cuối cùng: bốn Deployment dùng agnhost đã ghim, có readinessProbe httpGet \`/\` cổng 8080 như đề (thiếu probe thì đỏ, đo trên lab) và requests/limits ≤ 50m/64Mi, và trạng thái gốc (node, shop, CRD) còn khoẻ.

Verify không phân biệt được hai thứ (đã nói ở lời giải): pause/resume với một lệnh duy nhất sửa cả env và resources (\`edit\`, \`apply\`, \`patch\`), và hai lệnh không pause mà sau đó xoá ReplicaSet trung gian. \`STUCK_READY\` suy được từ spec; phần chấm thật của tình huống hỏng là ReplicaSet tag sai cùng lần \`undo\`.`,
      verifyOutput: "lab: kiểm d05\n  (chờ apiserver, shop và Pod web-*, api-*, nếu đang khởi động: tối đa ~15 phút)\n  ✓ Blue/green: web-blue, web-green 2/2 (app=web, color=blue|green); Service web chỉ chọn Pod green; 20/20 phản hồi từ web-green-\n  ✓ Canary: api-stable 4 Pod (track=stable) + api-canary 1 Pod (track=canary, API_VERSION=v2) dưới Service api chọn app=api; tỷ lệ canary 8–35%\n    (tỷ lệ canary đo lần này: 38/200)\n  ✓ Rolling api-stable: maxSurge 1, maxUnavailable 0, không paused; đúng một ReplicaSet mang cả API_VERSION=v2 và CPU 40m, là bản hiện tại\n  ✓ Tình huống hỏng: ReplicaSet tag 2.67.0-missing của api-stable còn với 0 replica; STUCK_READY = spec.replicas − maxUnavailable\n  ✓ Bốn Deployment dùng agnhost:2.67.0 serve-hostname --port 8080, readinessProbe httpGet / 8080, requests/limits ≤ 50m/64Mi; gốc còn khoẻ\n  → 5/5 đạt",
      projectDelta: "Mảnh project `canary` hoàn thành: bản mới của một dịch vụ chạy song song bản cũ, nhận một phần lưu lượng theo tỷ lệ replica, và quay về bản ổn định được (blue/green bằng selector, canary bằng replica, rollout undo). Buổi d06 đóng gói các Deployment kiểu này bằng Helm và Kustomize.",
    },
    review: [
      { q: "Service `web` có selector `app=web`. Bạn tạo `web-green` (nhãn `app=web,color=green`) bên cạnh `web-blue` (`app=web,color=blue`). Người dùng thấy gì, và sửa thế nào để làm blue/green?", a: "Service chọn mọi Pod mang `app=web`, nên ngay khi Pod green Ready nó thành endpoint: lưu lượng chia ngẫu nhiên cho cả 4 Pod (khoảng nửa mỗi bên), tức một canary 50% ngoài ý muốn. Blue/green cần selector của Service có nhãn phân biệt: `app=web,color=blue` lúc đầu, rồi đổi sang `color=green` khi green sẵn sàng (`set selector`, `patch`, `edit`)." },
      { q: "Canary 4 + 1 Pod dưới Service chọn `app=api`: vì sao 200 request không cho đúng 40 phản hồi từ canary? Khi nào tỷ lệ lệch rất xa 20%?", a: "kube-proxy (iptables) chọn endpoint ngẫu nhiên đều cho mỗi kết nối mới, nên mỗi request là một phép thử xác suất 1/5: số lần tới canary dao động quanh 40 (đo trên lab: 29–53 trên 200). Lệch xa khi client giữ kết nối (HTTP keep-alive, pool của client Java, gRPC): mọi request trên một kết nối tới cùng một Pod. Chia chính xác hay theo header cần tầng L7 (canary của ingress-nginx, `weight` của HTTPRoute)." },
      { q: "`api-stable` 4 replica, image mới bị sai tag. Với `maxSurge: 1, maxUnavailable: 0` và với mặc định (25%/25%), còn bao nhiêu Pod phục vụ trong lúc rollout kẹt? Kubernetes có tự rollback không?", a: "Pod mới không bao giờ Ready nên controller dừng ở giới hạn `replicas − maxUnavailable`: 4 − 0 = 4 Pod cũ với 1/0; với mặc định, maxUnavailable = 25% của 4 làm tròn xuống = 1, nên còn 3 (và 2 Pod mới hỏng, vì maxSurge 1 cộng chỗ trống 1). Không tự rollback: sau `progressDeadlineSeconds` condition `Progressing` thành False (`ProgressDeadlineExceeded`), bạn phải `rollout undo`." },
      { q: "Vì sao `set env` rồi `set resources` không pause lại tệ hơn khi bọc trong `rollout pause`/`resume`?", a: "Không pause: mỗi lệnh đổi template, mỗi lần là một ReplicaSet và một lượt rolling; giữa hai lượt có Pod chạy với env mới nhưng resources cũ, một tổ hợp chưa ai thử, và lịch sử có thêm một revision không ai muốn quay về. Pause: Deployment ghi nhận cả hai thay đổi vào spec mà không rollout; resume ra đúng một ReplicaSet mang cả hai, một lượt rolling." },
      { q: "Sau `rollout undo`, `kubectl` cảnh báo về `last-applied-configuration`. Nghĩa là gì với lần `kubectl apply -f api.yaml` tiếp theo?", a: "`undo` sửa `spec.template` trực tiếp, không sửa annotation `last-applied-configuration` (bản apply cuối từ tệp). Lần apply sau, kubectl so tệp với live: tệp vẫn ghi v1/CPU 50m nên Deployment bị đưa về v1. Nếu còn quản lý bằng tệp, sửa `api.yaml` cho khớp trạng thái muốn giữ (hay coi tệp là nguồn sự thật và rollback bằng cách sửa tệp rồi apply)." },
    ],
  },
  // ───────────────────────────── d06 ─────────────────────────────
  {
    id: "d06",
    stage: "st-d2",
    title: "Helm và Kustomize góc developer, bấm giờ",
    durationMin: 80,
    domain: "deployment",
    competencies: ["dp-helm", "dp-kustomize"],
    requires: ["d05"],
    status: "published",
    pieces: [],
    goals: [
      "Tìm, cài, nâng cấp, rollback và `template` một chart có sẵn (`podinfo/podinfo`) với `-f values.yaml` và `--set`, biết values nào Helm giữ lại qua mỗi lần upgrade.",
      "Đọc một lần upgrade hỏng (`--wait --timeout`): `helm status`, `helm history`, Pod và Service, rồi `helm rollback` về revision tốt.",
      "Viết overlay Kustomize trên một base có sẵn: `namespace`, `namePrefix`, `images`, `patches`, `configMapGenerator`, xem trước bằng `kubectl kustomize`/`kubectl diff -k` rồi `apply -k`.",
      "Làm mỗi câu trong thời gian đề cho (Helm khoảng 6 phút, Kustomize khoảng 6 phút), không tra docs quá một lần.",
    ],
    skills: [
      { skill: "k-helm-install-values", level: "Gõ được không tra" },
      { skill: "k-helm-rollback-template", level: "Gõ được không tra" },
      { skill: "k-kustomize-patches", level: "Viết được không tra" },
      { skill: "k-kustomize-generator", level: "Viết được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `**Buổi này là bản bấm giờ, không phải bài mới.** [CKA s37](#/practice/cka/s37) đã dạy viết chart riêng cho shop (template, \`helm create\`, nhận lại object đang chạy) và [CKA s38](#/practice/cka/s38) đã dạy base/overlay cho shop. Đề CKAD không bắt bạn viết chart: nó cho một chart có sẵn và hỏi cài, nâng cấp, rollback, xem trước; với Kustomize, nó cho base và bắt viết overlay. d06 luyện đúng hai việc đó, trên release và overlay riêng trong namespace \`ckad\`, cho nhanh và không sai.

**Helm là \`mvn\` của manifest.**

| Maven | Helm |
|---|---|
| artifact có phiên bản trong Maven Central | chart có phiên bản (\`version\` trong \`Chart.yaml\`) trong repo (\`helm repo add\`, \`helm search repo --versions\`) |
| \`<version>6.17.0</version>\` ghim phụ thuộc | \`--version 6.17.0\`: không ghim thì Helm lấy bản mới nhất trong cache của repo |
| profile (\`-Pdev\`), \`application-dev.yml\` | \`-f values.yaml\` (nhiều \`-f\` thì tệp sau đè tệp trước), \`--set k=v\` đè lên mọi \`-f\` |
| \`mvn help:effective-pom\` | \`helm get values <rel> -a\` (bỏ \`-a\` chỉ còn phần bạn đưa vào) |
| \`mvn package\` không deploy | \`helm template\`: render ra YAML, không gửi lên cluster |

Mỗi \`install\`/\`upgrade\`/\`rollback\` là một **revision**, lưu trong Secret \`sh.helm.release.v1.<release>.v<N>\` ở namespace của release (\`k -n ckad get secret -l owner=helm,name=ckad-web\`). Rollback không "quay về" revision cũ mà tạo revision **mới** chép chart và values của revision cũ: sau \`helm rollback ckad-web 2\` lịch sử có 4 dòng, dòng 4 ghi \`Rollback to 2\`.

**Helm nhớ values, và mỗi cờ nhớ một kiểu.** Đo trên lab (Helm v4.3.2): cài chart 6.16.0 với \`--set ui.message=giu-lai\` (và resources), rồi \`helm upgrade … --version 6.17.0\` với từng cách:

| Cách upgrade | Image chạy sau đó | \`ui.message\` |
|---|---|---|
| không cờ, không values nào | 6.17.0 | giữ |
| chỉ \`--set ui.color=red\` (không cờ) | 6.17.0 | **mất** (values chỉ còn \`ui.color\`, resources cũng mất) |
| \`--reuse-values\` (có hay không \`--set\`) | **6.16.0** | giữ |
| \`--reset-values\` | 6.17.0 | mất |
| \`--reset-then-reuse-values\` (có hay không \`--set\`) | 6.17.0 | giữ |

Dòng \`--reuse-values\` là cái bẫy của buổi: nó giữ values của revision trước **cùng với values mặc định của chart cũ**, nên \`image.tag\` mặc định của chart 6.16.0 (\`6.16.0\`) thắng chart mới. \`helm list\` ghi \`podinfo-6.17.0\`, \`curl\` vẫn trả \`"version": "6.16.0"\` (đo). Muốn lên chart mới mà giữ values của mình: \`--reset-then-reuse-values\` (có trong Helm 4.3.2 của lab), hay đưa lại đủ \`-f values.yaml\` cộng \`--set\`. Giống Spring Boot nâng starter mà vẫn ghim cứng \`spring.version\` cũ trong \`application.yml\`: thư viện mới, cấu hình cũ. Bẫy này áp cả cho mẫu đề "nâng release lên bản chart mới" ở [CKA s37](#/practice/cka/s37) (\`helm upgrade R <chart> --version … --reuse-values --set …\`): khi \`--version\` đổi, kiểm image thật sau khi nâng, hay dùng \`--reset-then-reuse-values\`.

**\`--wait --timeout\` báo lỗi, không cứu dịch vụ.** Upgrade với \`image.tag=6.99.0\` (tag không có trên ghcr.io): Pod mới \`ErrImagePull\`, hết 45 giây Helm in \`UPGRADE FAILED: resource Deployment/ckad/ckad-web-podinfo not ready … context deadline exceeded\` và ghi revision đó là \`failed\`. Chart podinfo đặt \`maxUnavailable: 1\` (đọc \`k -n ckad get deploy ckad-web-podinfo -o jsonpath='{.spec.strategy}'\`), nên với 1 replica Pod cũ bị xoá **ngay** lúc bắt đầu rollout: trong lúc chờ, Deployment \`0/1\`, \`curl\` tới Service bị từ chối (mã 7, đo). So với d05: ở đó \`maxUnavailable: 0\` giữ 4 Pod cũ. Helm 4 không tự rollback; \`--rollback-on-failure\` (tên cũ \`--atomic\`) mới làm việc đó (theo \`helm upgrade --help\`). Bạn đọc \`helm status\`, \`helm history\`, rồi \`helm rollback <rel> <revision tốt>\`.

**Helm 4 và server-side apply.** Release mới của Helm 4 được cài bằng server-side apply: \`managedFields\` của \`ckad-web-podinfo\` có \`helm Apply\` (đo). Không object nào của release được tạo trước bằng \`kubectl apply\`, nên không có conflict và không cần \`--force-conflicts\` (khác với shop ở CKA s37, nơi Helm nhận lại object của \`kubectl-client-side-apply\`).

**Kustomize là overlay không template.** Base là YAML hợp lệ, không có \`{{ }}\`; overlay chỉ nói "lấy base, đổi những chỗ này", giống \`application-dev.yml\` đè lên \`application.yml\` mà không sửa nó. Trong một \`kustomization.yaml\` của overlay:
- \`resources: [../../base]\`: lấy base (không chép);
- \`namespace\`, \`namePrefix: dev-\`: đổi tên mọi object **và mọi chỗ tham chiếu tới chúng** (\`envFrom\` \`kz-config\` thành \`dev-kz-config-<hash>\`), nhưng không đổi nhãn: \`app: kz-web\` vẫn là \`app: kz-web\`. Đo trong drill: overlay \`prod-\` thứ hai trong cùng namespace làm Service \`dev-kz-web\` (selector \`app=kz-web\`) chọn cả Pod prod;
- \`images\`: đổi tag theo tên image, không cần patch;
- \`patches\`: strategic merge patch (một tệp có \`kind\`/\`metadata.name\`) hay JSON 6902 với \`target\`. \`patchesStrategicMerge\` cũ vẫn chạy với Kustomize v5.8.1 của kubectl 1.37, chỉ in \`Warning: 'patchesStrategicMerge' is deprecated. Please use 'patches' instead.\` (đo);
- \`configMapGenerator\`: sinh ConfigMap có đuôi hash.

**Hash của configMapGenerator làm Pod rollout khi config đổi.** Kubernetes không khởi động lại Pod khi ConfigMap đổi; biến môi trường chỉ đọc lúc container khởi động. Kustomize băm **dữ liệu (và tên generator)** của ConfigMap vào tên (\`dev-kz-config-ht2mt4mmcm\`; đo: cùng dữ liệu và cùng tên generator \`kz-config\` ra cùng hash dù đổi \`namePrefix\`, \`namespace\` hay dùng \`envs:\` thay cho \`literals:\`) và sửa \`envFrom\` theo. Đổi một literal là đổi tên ConfigMap, tức đổi template của Pod, tức một lượt rolling update như mọi lần đổi image, và \`rollout undo\` cũng quay về ConfigMap cũ. ConfigMap cũ không bị xoá (đo: \`apply -k\` để lại \`prod-kz-config-5gmd4b5k2g\` bên cạnh bản mới). Giống bản build có hash nội dung (\`app.3f9a1c.js\`): đổi nội dung là đổi tên, nên không cache nào trả nhầm bản cũ.

**Chọn cái nào.** Helm khi bạn **dùng** phần mềm người khác đóng gói (chart có values được thiết kế sẵn, phiên bản, rollback có lịch sử); Kustomize khi bạn **sở hữu** YAML và chỉ cần vài biến thể theo môi trường. Hai thứ không loại nhau: \`helm template … > base.yaml\` rồi Kustomize đè lên là cách làm thật ở nhiều đội.`,
    refs: [
      { label: "CKAD Study Guide, chương 12 (Helm)", href: "#/docs/ckadbook-12" },
      { label: "CKA Study Guide, chương 8 (Helm và Kustomize)", href: "#/docs/ckabook-08" },
      { label: "Bài lộ trình CKAD: Helm — install/upgrade/rollback/uninstall, repo, --set, values.yaml, helm template", href: "#/roadmap/ckad/w7-3" },
      { label: "Bài lộ trình CKAD: Kustomize — kustomization.yaml, bases/overlays, kubectl apply -k", href: "#/roadmap/ckad/w7-4" },
      { label: "CKA s37: Helm — cài component và viết chart cho shop", href: "#/practice/cka/s37" },
      { label: "CKA s38: Kustomize — base và overlay cho shop", href: "#/practice/cka/s38" },
      { label: "kubernetes.io: Declarative Management of Kubernetes Objects Using Kustomize", href: "https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/" },
      { label: "kubernetes.io: kubectl diff", href: "https://kubernetes.io/docs/reference/kubectl/generated/kubectl_diff/" },
      { label: "helm.sh: helm upgrade (--reuse-values, --reset-then-reuse-values, --wait, --rollback-on-failure)", href: "https://helm.sh/docs/helm/helm_upgrade/" },
      { label: "helm.sh: helm rollback", href: "https://helm.sh/docs/helm/helm_rollback/" },
      { label: "helm.sh: Helm 4 Overview", href: "https://helm.sh/docs/overview/" },
    ],
    stateIn: "Đầu ra d05 (`./labs/lab verify ckad d05` đạt 5/5): namespace `ckad` có `hello`, `hello-info`, Job/CronJob của d01–d04, `web-blue`/`web-green`, `api-stable`/`api-canary` của d05; Helm v4.3.2 và repo `podinfo` (`https://stefanprodan.github.io/podinfo`, thêm ở CKA s37) có trên cka-cp. Lab chưa ở đó thì chạy trên Mac `./labs/lab restore ckad d05`. Rồi `./labs/lab begin ckad d06`: verify d05 kiểm đầu vào; `setup.sh` kéo `ghcr.io/stefanprodan/podinfo:6.16.0` và `:6.17.0` vào containerd của cka-w1, cka-w2 (khoảng 30 giây mỗi image lần đầu, đo), tạo `~/ckad/d06` và `~/drills/d06`, xoá `~/drills/d06/answers.env` của lần trước và chép base Kustomize vào `~/ckad/d06/kz/base` (Deployment và Service `kz-web`, image agnhost với tag giữ chỗ `set-by-overlay`, `envFrom` ConfigMap `kz-config` chưa có). `begin` lần hai chỉ chép lại base, không đụng release `ckad-web` hay overlay của bạn. Object của d05 giữ nguyên (đo `free -m` trong và sau buổi: cka-w2 còn ít nhất 416 MiB available, trên ngưỡng 300 MiB, nên không thu nhỏ gì).",
    stateOut: "Namespace `ckad` có thêm release Helm `ckad-web` (chart `podinfo-6.17.0`; bốn revision cuối: cài 6.16.0, nâng 6.17.0, nâng hỏng tag 6.99.0 `failed`, rollback về bản nâng đang `deployed`; chạy đúng chuỗi một lần thì đó là revision 1–4) với Deployment và Service `ckad-web-podinfo` (1 Pod, `ui.message` và `ui.color` của đề); Deployment `dev-kz-web` (2 Pod agnhost 2.67.0), Service `dev-kz-web` và ConfigMap `dev-kz-config-<hash>` áp từ overlay `~/ckad/d06/kz/overlays/dev`; `~/ckad/d06/values.yaml`, `~/ckad/d06/rendered.yaml`; `FAILED_REVISION` và `HASHED_CM` trong `~/drills/d06/answers.env`. Object của d01–d05 không đổi.",
    tasks: [
      { id: "t1", text: "Trên Mac: `./labs/lab begin ckad d06` (verify d05 phải đạt 5/5). Trên cka-cp: `helm repo list` (có `podinfo` từ CKA s37; không có thì `helm repo add podinfo https://stefanprodan.github.io/podinfo && helm repo update`), `helm search repo podinfo/podinfo --versions | head -4`, rồi `helm show values podinfo/podinfo --version 6.16.0` và tìm các khoá `replicaCount`, `ui.message`, `ui.color`, `image.tag`, `resources`. Bước tra cứu này không để lại dấu vết trên cluster nên verify không chấm." },
      { id: "t2", text: "Viết `~/ckad/d06/values.yaml`: `replicaCount: 1`, `ui.message: \"Xin chào từ d06\"`, resources requests `10m`/`16Mi`, limits `50m`/`64Mi`. Cài release `ckad-web` của chart `podinfo/podinfo` bản **6.16.0** vào namespace `ckad` với `-f ~/ckad/d06/values.yaml --wait`. Gọi Service từ cka-cp: `ip=$(k -n ckad get svc ckad-web-podinfo -o jsonpath='{.spec.clusterIP}'); curl -s $ip:9898/` và đọc `version`, `color`, `message`." },
      { id: "t3", text: "Nâng `ckad-web` lên chart **6.17.0**, giữ mọi values đã đưa ở t2 và thêm `ui.color` = `#2e8b57`. Sau lần nâng, ứng dụng phải chạy **6.17.0** (`curl` trả `\"version\": \"6.17.0\"`). Đọc bảng \"Helm nhớ values\" ở phần Tư duy trước khi chọn cờ: `--reuse-values` ở bước này giữ image 6.16.0. Xem `helm get values ckad-web -n ckad` và thêm `-a`: khác nhau chỗ nào?" },
      { id: "t4", text: "Tình huống hỏng: `helm upgrade ckad-web podinfo/podinfo --version 6.17.0 -n ckad --reuse-values --set image.tag=6.99.0 --wait --timeout 45s`. Trong lúc chờ và sau khi lỗi: `k -n ckad get deploy,pod -l app.kubernetes.io/name=ckad-web-podinfo`, `curl` lại Service (còn trả lời không? vì sao?), `helm status ckad-web -n ckad`, `helm history ckad-web -n ckad`. Ghi `FAILED_REVISION=<số revision failed>` vào `~/drills/d06/answers.env`. Rồi `helm rollback ckad-web <revision tốt> -n ckad --wait` về bản 6.17.0 của t3 và xem `helm history` lần nữa. Verify chấm **bốn revision cuối**: cài 6.16.0, nâng 6.17.0, nâng hỏng, rollback về bản nâng. Lỡ upgrade thêm hay sai một bước thì không cần gỡ: làm lại chuỗi trên chính release, bước cài thay bằng `helm upgrade ckad-web podinfo/podinfo --version 6.16.0 -n ckad -f ~/ckad/d06/values.yaml --reset-values --wait`, rồi t3, t4 như trên (khoảng 2 phút) và ghi lại `FAILED_REVISION` mới." },
      { id: "t5", text: "Xem trước không cài: `helm template ckad-web podinfo/podinfo --version 6.17.0 -n ckad -f ~/ckad/d06/values.yaml > ~/ckad/d06/rendered.yaml`. Tìm Deployment và image trong tệp (`grep -n 'kind:\\|image:' ~/ckad/d06/rendered.yaml`). Ba Pod có annotation `helm.sh/hook: test-success` là gì, và vì sao `helm get manifest ckad-web -n ckad` không có chúng?" },
      { id: "t6", text: "Kustomize: đọc `~/ckad/d06/kz/base` (`cat`, `k kustomize ~/ckad/d06/kz/base`) và **không sửa base**. Viết `~/ckad/d06/kz/overlays/dev/kustomization.yaml`: `namespace: ckad`, `namePrefix: dev-`, `resources: [../../base]`, `images` đặt tag `2.67.0` cho `registry.k8s.io/e2e-test-images/agnhost`, `patches` (2 replica, limits `50m`/`32Mi` cho container `web`), `configMapGenerator` `kz-config` với literal `GREETING=xin-chao`. Xem trước bằng `k kustomize ~/ckad/d06/kz/overlays/dev` và `k diff -k ~/ckad/d06/kz/overlays/dev`, rồi `k apply -k ~/ckad/d06/kz/overlays/dev` và chờ `deploy/dev-kz-web` 2/2." },
      { id: "t7", text: "Ghi `HASHED_CM=<tên ConfigMap mà dev-kz-web đang đọc>` vào `~/drills/d06/answers.env` (lấy từ `envFrom` của Deployment, không gõ lại bằng tay). Kiểm trong container: `k -n ckad exec deploy/dev-kz-web -- printenv GREETING`. Chạy lại `k diff -k ~/ckad/d06/kz/overlays/dev`: không in gì và `echo $?` là 0." },
      { id: "t8", text: "Trên Mac: `./labs/lab verify ckad d06` phải đạt 5/5." },
    ],
    hints: [
      "Tên object của chart podinfo là `<release>-podinfo` (`ckad-web-podinfo`), nhãn Pod `app.kubernetes.io/name=ckad-web-podinfo`, cổng HTTP 9898. Không nhớ thì `helm get manifest ckad-web -n ckad | grep -A3 '^kind:'` hay `helm status ckad-web -n ckad --show-resources`.",
      "`helm get values <rel>` chỉ in values bạn đưa vào (USER-SUPPLIED); thêm `-a` (`--all`) mới thấy values đã gộp với mặc định của chart, gồm `image.tag`. Sau upgrade mà `-a` vẫn ghi `tag: 6.16.0` là bạn đã dùng `--reuse-values`.",
      "`--set ui.color=#2e8b57` không cần nháy (dấu `#` giữa từ không phải chú thích của shell), nhưng viết `--set ui.color='#2e8b57'` cho chắc. Giá trị có dấu phẩy phải thoát (`\\,`) vì `--set` dùng phẩy để tách nhiều khoá.",
      "`FAILED_REVISION` là số trong cột REVISION của dòng `failed` trong `helm history`, không phải số của rollback. `helm list -n ckad --failed` cũng thấy release khi revision hiện tại là failed.",
      "`k kustomize` báo `no resource matches strategic merge patch \"Deployment.v1.apps/dev-kz-web.[noNs]\"` (đo): patch phải dùng tên **trong base** (`kz-web`), không phải tên sau `namePrefix` (`dev-kz-web`). Container trong patch cũng theo tên `web` của base.",
      "`images[].name` khớp phần tên image **không có tag** (`registry.k8s.io/e2e-test-images/agnhost`). Để `newTag` trong nháy: `newTag: 2.70` (không nháy) là số với YAML và kustomize báo `cannot unmarshal number into Go struct field Image.images.newTag of type string` (đo); `2.67.0` có hai dấu chấm nên tình cờ vẫn là chuỗi.",
      "`k diff -k` thoát mã 1 khi có khác biệt (không phải lỗi), mã 0 khi khớp, lớn hơn 1 khi lỗi thật. Ngay sau `apply -k` mà vẫn mã 1: có ai đó (hay một lệnh `k scale`/`k edit`) đã đổi object trên cluster.",
    ],
    solution: `Output là của máy soạn bài (2026-11-30, Kubernetes 1.37.2, Helm v4.3.2, Kustomize v5.8.1 trong kubectl, sau \`begin ckad d06\`); tên Pod, hash và giờ của bạn sẽ khác (trừ hash của ConfigMap và \`pod-template-hash\`: cùng nội dung thì cùng hash). Output \`curl\` của bước 2 và của lúc đang chờ ở bước 4 lấy từ một lần chạy thử với release \`x-web\` (cùng chart, cùng \`values.yaml\`), vì lần chạy chính không gọi Service ở hai thời điểm đó. Mọi lệnh chạy trên cka-cp, trong \`~/ckad/d06\`.

**1. Repo và values của chart**

\`\`\`bash
helm repo list
# NAME    	URL
# podinfo 	https://stefanprodan.github.io/podinfo
# jetstack	https://charts.jetstack.io
helm search repo podinfo/podinfo --versions | head -4
# NAME           	CHART VERSION	APP VERSION	DESCRIPTION
# podinfo/podinfo	6.17.0       	6.17.0     	Podinfo Helm chart for Kubernetes
# podinfo/podinfo	6.16.0       	6.16.0     	Podinfo Helm chart for Kubernetes
# podinfo/podinfo	6.15.0       	6.15.0     	Podinfo Helm chart for Kubernetes
helm show values podinfo/podinfo --version 6.16.0 | grep -A2 '^ui:'
# ui:
#   color: "#34577c"
#   message: ""
\`\`\`

\`helm search repo\` đọc cache trên máy (\`~/.cache/helm/repository/podinfo-index.yaml\`), không gọi mạng; bản mới vừa phát hành mà không thấy thì \`helm repo update\`.

**2. Cài chart 6.16.0 bằng values.yaml**

\`\`\`yaml
# ~/ckad/d06/values.yaml
replicaCount: 1
ui:
  message: "Xin chào từ d06"
resources:
  requests: {cpu: 10m, memory: 16Mi}
  limits: {cpu: 50m, memory: 64Mi}
\`\`\`

\`\`\`bash
helm install ckad-web podinfo/podinfo --version 6.16.0 -n ckad -f values.yaml --wait
# NAME: ckad-web
# LAST DEPLOYED: Mon Nov 30 01:03:43 2026
# NAMESPACE: ckad
# STATUS: deployed
# REVISION: 1
# DESCRIPTION: Install complete
ip=$(k -n ckad get svc ckad-web-podinfo -o jsonpath='{.spec.clusterIP}')
curl -s $ip:9898/ | grep -E '"(version|color|message)"'
#   "version": "6.16.0",
#   "color": "#34577c",
#   "message": "Xin chào từ d06",
\`\`\`

Cài xong trong 3,5–6,4 giây vì \`setup.sh\` đã kéo image vào hai worker; kéo lần đầu từ ghcr.io mất ~30 giây mỗi image (đo).

**3. Lên chart 6.17.0, giữ values, thêm ui.color**

\`\`\`bash
helm upgrade ckad-web podinfo/podinfo --version 6.17.0 -n ckad --reset-then-reuse-values --set ui.color='#2e8b57' --wait
# Release "ckad-web" has been upgraded. Happy Helming!
# …
# REVISION: 2
helm get values ckad-web -n ckad
# USER-SUPPLIED VALUES:
# replicaCount: 1
# resources:
#   limits:
#     cpu: 50m
#     memory: 64Mi
#   requests:
#     cpu: 10m
#     memory: 16Mi
# ui:
#   color: '#2e8b57'
#   message: Xin chào từ d06
curl -s $ip:9898/ | grep -E '"(version|color|message)"'
#   "version": "6.17.0",
#   "color": "#2e8b57",
#   "message": "Xin chào từ d06",
\`\`\`

\`--reset-then-reuse-values\` lấy values mặc định của chart **mới**, gộp values bạn đã đưa (revision 1), rồi \`--set\`. Cách khác cho cùng kết quả: \`helm upgrade … --version 6.17.0 -f values.yaml --set ui.color='#2e8b57'\` (đo: verify đạt). Với \`--reuse-values\` thì \`helm get values -a\` ghi \`tag: 6.16.0\`, Deployment vẫn chạy \`podinfo:6.16.0\` và verify đỏ \`image.tag 6.16.0, cần 6.17.0 (--reuse-values giữ default của chart cũ)\` (đo). Lịch sử Helm không sửa được, nhưng verify chỉ chấm bốn revision cuối: \`helm upgrade … --version 6.16.0 -f values.yaml --reset-values\` làm bước cài mới, rồi nâng, nâng hỏng, rollback lần nữa (đo: lịch sử 9 revision vẫn đạt).

**4. Upgrade hỏng, đọc, rollback**

\`\`\`bash
helm upgrade ckad-web podinfo/podinfo --version 6.17.0 -n ckad --reuse-values --set image.tag=6.99.0 --wait --timeout 45s
# level=WARN msg="upgrade failed" name=ckad-web error="resource Deployment/ckad/ckad-web-podinfo not ready. status: InProgress, message: Available: 0/1\\ncontext deadline exceeded"
# Error: UPGRADE FAILED: resource Deployment/ckad/ckad-web-podinfo not ready. status: InProgress, message: Available: 0/1
# context deadline exceeded
\`\`\`

Trong 45 giây đó, ở terminal thứ hai (output của lần chạy thử với release \`x-web\`, nên tên là \`x-web-podinfo\`; với \`ckad-web\` thay bằng \`ckad-web-podinfo\`):

\`\`\`bash
k -n ckad get pod -l app.kubernetes.io/name=x-web-podinfo      # 15 giây sau lệnh upgrade
# NAME                             READY   STATUS         RESTARTS   AGE
# x-web-podinfo-754fdd98cc-t4tz6   0/1     ErrImagePull   0          15s
curl -s -m 3 $ip:9898/; echo "curl rc=$?"
# curl rc=7
k -n ckad get deploy x-web-podinfo
# NAME            READY   UP-TO-DATE   AVAILABLE   AGE
# x-web-podinfo   0/1     1            0           25s
\`\`\`

Không còn Pod nào phục vụ: chart đặt \`rollingUpdate.maxUnavailable: 1\`, nên với 1 replica controller xoá Pod 6.17.0 ngay khi rollout bắt đầu (mã 7 của curl: kết nối bị từ chối, Service không có endpoint Ready). \`--wait\` chỉ làm Helm chờ rồi báo lỗi.

\`\`\`bash
helm status ckad-web -n ckad | head -6
# NAME: ckad-web
# LAST DEPLOYED: Mon Nov 30 01:04:10 2026
# NAMESPACE: ckad
# STATUS: failed
# REVISION: 3
# DESCRIPTION: Upgrade "ckad-web" failed: resource Deployment/ckad/ckad-web-podinfo not ready. status: InProgress, message: Available: 0/1
helm history ckad-web -n ckad
# REVISION	UPDATED                 	STATUS    	CHART         	APP VERSION	DESCRIPTION
# 1       	Mon Nov 30 01:03:43 2026	superseded	podinfo-6.16.0	6.16.0     	Install complete
# 2       	Mon Nov 30 01:03:57 2026	deployed  	podinfo-6.17.0	6.17.0     	Upgrade complete
# 3       	Mon Nov 30 01:04:10 2026	failed    	podinfo-6.17.0	6.17.0     	Upgrade "ckad-web" failed: resource Deployment/ckad/ckad-web-podinfo not ready. status: InProgress, message: Available: ...
echo FAILED_REVISION=3 > ~/drills/d06/answers.env
helm rollback ckad-web 2 -n ckad --wait
# Rollback was a success! Happy Helming!
helm history ckad-web -n ckad
# REVISION	UPDATED                 	STATUS    	CHART         	APP VERSION	DESCRIPTION
# 1       	Mon Nov 30 01:03:43 2026	superseded	podinfo-6.16.0	6.16.0     	Install complete
# 2       	Mon Nov 30 01:03:57 2026	superseded	podinfo-6.17.0	6.17.0     	Upgrade complete
# 3       	Mon Nov 30 01:04:10 2026	failed    	podinfo-6.17.0	6.17.0     	Upgrade "ckad-web" failed: …
# 4       	Mon Nov 30 01:04:55 2026	deployed  	podinfo-6.17.0	6.17.0     	Rollback to 2
k -n ckad get rs -l app.kubernetes.io/name=ckad-web-podinfo -o wide
# NAME                          DESIRED   CURRENT   READY   …   IMAGES
# ckad-web-podinfo-5bf8df7f98   1         1         1       …   ghcr.io/stefanprodan/podinfo:6.17.0
# ckad-web-podinfo-6fbf7cb444   0         0         0       …   ghcr.io/stefanprodan/podinfo:6.99.0
# ckad-web-podinfo-c5857b6c5    0         0         0       …   ghcr.io/stefanprodan/podinfo:6.16.0
\`\`\`

Lúc lỗi, revision 2 vẫn ghi \`deployed\` (Helm chỉ đánh dấu revision hỏng là \`failed\`), nhưng cluster đang chạy template của revision 3. Rollback mất 3,6 giây và ghi revision 4 = chart + values của 2 (\`Rollback to 2\`). Mỗi revision là một Secret \`sh.helm.release.v1.ckad-web.v1\` … \`v4\` trong \`ckad\`. Muốn Helm tự rollback khi \`--wait\` hết giờ: \`--rollback-on-failure\` (Helm 4; Helm 3 là \`--atomic\`).

**5. helm template ra tệp**

\`\`\`bash
helm template ckad-web podinfo/podinfo --version 6.17.0 -n ckad -f values.yaml > rendered.yaml
grep -n 'kind:\\|image:' rendered.yaml
# 4:kind: Service
# 30:kind: Deployment
# 59:          image: "ghcr.io/stefanprodan/podinfo:6.17.0"
# 127:kind: Pod
# 145:      image: ghcr.io/grpc-ecosystem/grpc-health-probe:v0.4.56
# 152:kind: Pod
# 170:      image: giantswarm/tiny-tools
# 185:kind: Pod
# 203:      image: curlimages/curl:7.69.0
\`\`\`

Ba Pod cuối là hook \`helm.sh/hook: test-success\` của \`helm test\`: \`helm template\` in cả hook, còn \`helm get manifest\` chỉ có object của release (hook lưu riêng, \`helm get hooks\`). Verify dựa vào đó: \`rendered.yaml\` lấy từ \`helm get manifest\` (hay \`k get deploy -o yaml\`) thì đỏ \`thiếu Pod hook test: dùng helm template, không phải helm get manifest\` (đo). \`helm template\` không đọc release đang chạy nên không biết \`ui.color\` của t3: tệp chỉ có values từ \`-f\`.

**6. Overlay dev**

\`\`\`yaml
# ~/ckad/d06/kz/overlays/dev/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: ckad
namePrefix: dev-
resources:
- ../../base
images:
- name: registry.k8s.io/e2e-test-images/agnhost
  newTag: "2.67.0"
patches:
- path: web-patch.yaml
configMapGenerator:
- name: kz-config
  literals:
  - GREETING=xin-chao
\`\`\`

\`\`\`yaml
# ~/ckad/d06/kz/overlays/dev/web-patch.yaml  (tên theo base: kz-web, container web)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kz-web
spec:
  replicas: 2
  template:
    spec:
      containers:
      - name: web
        resources:
          limits: {cpu: 50m, memory: 32Mi}
\`\`\`

\`\`\`bash
cd ~/ckad/d06/kz
k kustomize overlays/dev | grep -E '^kind:|^  name:|image:'
# kind: ConfigMap
#   name: dev-kz-config-ht2mt4mmcm
# kind: Service
#   name: dev-kz-web
# kind: Deployment
#   name: dev-kz-web
#         image: registry.k8s.io/e2e-test-images/agnhost:2.67.0
k apply -k overlays/dev
# configmap/dev-kz-config-ht2mt4mmcm created
# service/dev-kz-web created
# deployment.apps/dev-kz-web created
k -n ckad rollout status deploy/dev-kz-web
# …
# deployment "dev-kz-web" successfully rolled out
\`\`\`

Trước \`apply\`, \`k diff -k overlays/dev\` in toàn bộ object mới (dòng \`+\`) và thoát mã 1. \`namePrefix\` đổi \`kz-config\` trong \`envFrom\` thành tên có hash; tag \`set-by-overlay\` của base không bao giờ tới cluster. Cách khác cho cùng kết quả: \`patchesStrategicMerge: [web-patch.yaml]\` (cũ) in cảnh báo deprecated rồi ra đúng YAML như \`patches\` (đo: \`diff\` hai bản render rỗng, verify đạt); patch JSON 6902 với \`target: {kind: Deployment, name: kz-web}\` cũng được (drill 2).

**7. HASHED_CM và kiểm**

\`\`\`bash
cm=$(k -n ckad get deploy dev-kz-web -o jsonpath='{.spec.template.spec.containers[0].envFrom[0].configMapRef.name}')
echo HASHED_CM=$cm >> ~/drills/d06/answers.env
cat ~/drills/d06/answers.env
# FAILED_REVISION=3
# HASHED_CM=dev-kz-config-ht2mt4mmcm
k -n ckad exec deploy/dev-kz-web -- printenv GREETING
# xin-chao
k diff -k overlays/dev; echo $?
# 0
\`\`\`

\`managedFields\` của \`dev-kz-web\` có \`kubectl-client-side-apply\` (\`apply -k\` là \`kubectl apply\` thường, ghi \`last-applied-configuration\`), còn của \`ckad-web-podinfo\` là \`helm Apply\` (server-side apply của Helm 4).

Lời giải tự động: \`labs/ckad/sessions/d06/apply.sh\` (chạy \`setup.sh\` rồi \`files/solve.sh\`; base ở \`labs/ckad/sessions/d06/files/kz-base/\`).`,
    exam: {
      patterns: [
        "\"Cài chart X bản Y từ repo R thành release Z ở namespace N, đặt key=value\" — `helm repo add R <url>` (nếu chưa có), `helm search repo R/X --versions`, `helm show values R/X --version Y | grep -n key`, `helm install Z R/X --version Y -n N --set key=value` (thêm `--create-namespace` nếu namespace chưa có).",
        "\"Nâng release Z lên bản Y2, giữ cấu hình hiện tại và đổi một giá trị\" — `helm upgrade Z R/X --version Y2 -n N --reset-then-reuse-values --set key=value`; kiểm `helm get values Z -n N -a` và image thật của Deployment. Không có cờ đó (Helm cũ) thì `helm get values Z -n N -o yaml > cur.yaml` rồi `-f cur.yaml --set …`.",
        "\"Release Z đang lỗi sau lần upgrade gần nhất, đưa về bản chạy được và ghi số revision lỗi vào tệp F\" — `helm history Z -n N` (dòng `failed`), `helm rollback Z <revision deployed/superseded trước đó> -n N`, `helm list -n N`.",
        "\"Ghi manifest mà chart X bản Y sinh ra với values V vào tệp F, không cài\" — `helm template Z R/X --version Y -n N -f V > F` (hay `--set`); đề hỏi image hay số replica thì `grep` trong F.",
        "\"Thư mục D có base; tạo overlay ở D/overlays/O đặt namespace, tiền tố tên, tag image, số replica và một ConfigMap sinh từ literal, rồi áp\" — `namespace`, `namePrefix`, `resources: [../../base]`, `images`, `patches` (hay `replicas:`), `configMapGenerator`; `k kustomize`, `k apply -k D/overlays/O`.",
      ],
      timeTargetMin: 6,
      drills: [
        {
          text: "Trong 6 phút, namespace `ckad`: cài release `drill-web` của `podinfo/podinfo` bản 6.16.0 chỉ bằng `--set` (1 replica, `ui.message=drill`, requests `10m`/`16Mi`, limits `50m`/`64Mi`). Nâng lên 6.17.0 giữ nguyên các values đó, kiểm image thật của Deployment. Quay về revision 1 và kiểm image lần nữa. Xem `helm history` (bao nhiêu revision?), rồi gỡ release.",
          timeLimitMin: 6,
          solution: "```bash\nhelm install drill-web podinfo/podinfo --version 6.16.0 -n ckad --set replicaCount=1,ui.message=drill \\\n  --set resources.requests.cpu=10m,resources.requests.memory=16Mi,resources.limits.cpu=50m,resources.limits.memory=64Mi --wait\nhelm upgrade drill-web podinfo/podinfo --version 6.17.0 -n ckad --reset-then-reuse-values --wait\nhelm get values drill-web -n ckad\n# USER-SUPPLIED VALUES:\n# replicaCount: 1\n# resources:\n#   limits:\n#     cpu: 50m\n#     memory: 64Mi\n#   requests:\n#     cpu: 10m\n#     memory: 16Mi\n# ui:\n#   message: drill\nk -n ckad get deploy drill-web-podinfo -o jsonpath='{.spec.template.spec.containers[0].image}'; echo\n# ghcr.io/stefanprodan/podinfo:6.17.0\nhelm rollback drill-web 1 -n ckad --wait\nk -n ckad get deploy drill-web-podinfo -o jsonpath='{.spec.template.spec.containers[0].image}'; echo\n# ghcr.io/stefanprodan/podinfo:6.16.0\nhelm history drill-web -n ckad\n# REVISION\tUPDATED                 \tSTATUS    \tCHART         \tAPP VERSION\tDESCRIPTION\n# 1       \tMon Nov 30 01:12:24 2026\tsuperseded\tpodinfo-6.16.0\t6.16.0     \tInstall complete\n# 2       \tMon Nov 30 01:12:28 2026\tsuperseded\tpodinfo-6.17.0\t6.17.0     \tUpgrade complete\n# 3       \tMon Nov 30 01:12:33 2026\tdeployed  \tpodinfo-6.16.0\t6.16.0     \tRollback to 1\nhelm uninstall drill-web -n ckad --wait\n```\nMột `--set` nhận nhiều khoá cách nhau bằng dấu phẩy; khoá lồng nhau viết bằng dấu chấm. Upgrade không có `--set` nào mà vẫn giữ values thì `--reset-then-reuse-values` (đo: image 6.17.0, values còn nguyên); bỏ cờ cũng giữ được values khi không đưa values mới (đo), nhưng chỉ cần thêm một `--set` là mất hết phần còn lại. Rollback về 1 tạo revision 3 mang chart 6.16.0: lịch sử chỉ thêm, không lùi.",
        },
        {
          text: "Trong 6 phút, từ base `~/ckad/d06/kz/base` (không sửa base): overlay `~/ckad/d06/kz/overlays/prod` với `namespace: ckad`, `namePrefix: prod-`, tag agnhost `2.67.0`, limits `50m`/`32Mi` bằng một patch JSON 6902 (`target`), nhãn `env: prod` gắn cả vào selector, `configMapGenerator` `kz-config` với `GREETING=chao-prod`. Apply, xem ReplicaSet. Đổi literal thành `GREETING=chao-prod-v2`, apply lại: Pod có được thay không, ConfigMap cũ còn không? Dọn sạch overlay prod (cả ConfigMap cũ).",
          timeLimitMin: 6,
          solution: "```yaml\n# ~/ckad/d06/kz/overlays/prod/kustomization.yaml\nnamespace: ckad\nnamePrefix: prod-\nresources:\n- ../../base\nimages:\n- name: registry.k8s.io/e2e-test-images/agnhost\n  newTag: \"2.67.0\"\npatches:\n- target: {kind: Deployment, name: kz-web}\n  patch: |-\n    - op: add\n      path: /spec/template/spec/containers/0/resources/limits\n      value: {cpu: 50m, memory: 32Mi}\nlabels:\n- pairs: {env: prod}\n  includeSelectors: true\nconfigMapGenerator:\n- name: kz-config\n  literals:\n  - GREETING=chao-prod\n```\n```bash\ncd ~/ckad/d06/kz/overlays/prod\nk apply -k . && k -n ckad rollout status deploy/prod-kz-web\n# configmap/prod-kz-config-5gmd4b5k2g created\n# service/prod-kz-web created\n# deployment.apps/prod-kz-web created\nk -n ckad get rs -l env=prod\n# NAME                     DESIRED   CURRENT   READY   AGE\n# prod-kz-web-5c679f5d57   1         1         1       9s\nsed -i 's/GREETING=chao-prod/GREETING=chao-prod-v2/' kustomization.yaml\nk apply -k . && k -n ckad rollout status deploy/prod-kz-web\n# configmap/prod-kz-config-b7988748k8 created\n# service/prod-kz-web unchanged\n# deployment.apps/prod-kz-web configured\nk -n ckad get rs -l env=prod\n# NAME                     DESIRED   CURRENT   READY   AGE\n# prod-kz-web-5c679f5d57   0         0         0       17s\n# prod-kz-web-67d9d6b4c7   1         1         1       8s\nk -n ckad get cm | grep prod-kz\n# prod-kz-config-5gmd4b5k2g   1      17s\n# prod-kz-config-b7988748k8   1      8s\nk delete -k .\nk -n ckad delete cm -l env=prod      # ConfigMap cũ: delete -k chỉ biết bản hiện tại\ncd .. && rm -rf prod\n```\nĐổi literal là đổi hash, tức đổi tên ConfigMap trong template của Pod: một ReplicaSet mới, Pod được thay như khi đổi image. `apply -k` không xoá ConfigMap cũ (`prune` không bật), nên dọn bằng nhãn `env=prod`. `labels` với `includeSelectors: true` thêm `env: prod` vào cả selector của Deployment và Service prod, nhưng Service `dev-kz-web` vẫn chỉ chọn `app=kz-web`: trong lúc overlay prod chạy, EndpointSlice của `dev-kz-web` có cả Pod prod (đo). Hai overlay trong cùng namespace cần nhãn phân biệt ở **cả hai**. Dọn overlay prod trước khi verify: lúc nó còn chạy, dòng cuối của verify d06 đỏ `Service dev-kz-web chưa có đúng hai Pod của dev-kz-web làm endpoint` (đo).",
        },
      ],
    },
    tips: [
      "Tra cứu trong đề không cần mạng: `helm show values R/X --version Y | grep -n -A3 <khoá>`, `helm get values Z -n N -a`, `helm status Z -n N --show-resources`, `helm history Z -n N`. `helm get manifest Z -n N` là YAML đang áp; so với `helm template` để thấy khác.",
      "`helm install … --dry-run=client` không tạo release nhưng in kèm `STATUS: pending-install`, `HOOKS:` và `MANIFEST:` (đo); muốn đúng YAML để `grep` hay ghi tệp thì `helm template` gọn hơn.",
      "`helm list -n N` chỉ hiện revision mới nhất của mỗi release; `--failed`, `--pending` lọc theo trạng thái. Helm 4 bỏ `helm list -a`.",
      "Viết overlay nhanh: lệnh `kustomize` riêng không có trên cka-cp (nên không có `kustomize edit`), nhưng `k kustomize <dir>` có (Kustomize v5.8.1 trong kubectl 1.37). Xem trước bằng `k kustomize <dir> | less`, so với cluster bằng `k diff -k <dir>`, áp bằng `k apply -k <dir>`, gỡ bằng `k delete -k <dir>`.",
      "Trường `replicas:` của kustomization (`replicas: [{name: kz-web, count: 2}]`, tên theo base) đổi số replica không cần patch (đo); `patches` dùng cho trường khác (resources, env, probe).",
    ],
    outcome: {
      md: `Namespace \`ckad\` có release \`ckad-web\` (podinfo) đã đi đủ vòng install → upgrade → upgrade hỏng → rollback, một tệp \`rendered.yaml\` xem trước, và \`dev-kz-web\` áp từ overlay Kustomize trên base có sẵn. Trên Mac:

\`\`\`bash
./labs/lab verify ckad d06
\`\`\`

Verify đọc lịch sử và values thật của release (\`helm history\`, \`helm get values --revision N -a\`): với N là revision mới nhất, N−3 chart \`podinfo-6.16.0\` với values cài của đề (image 6.16.0, \`ui.message\`, 1 replica, resources), N−2 chart \`podinfo-6.17.0\` chạy image 6.17.0 có \`ui.color\` và vẫn giữ \`ui.message\`, N−1 \`failed\` với \`image.tag\` 6.99.0, N \`deployed\` là rollback về N−2; \`FAILED_REVISION\` phải là N−1 (đoán \`2\` thì đỏ; lịch sử 9 revision sau một lần nâng lạc và làm lại chuỗi thì \`FAILED_REVISION=3\` đỏ, \`8\` đạt, đo). Revision cũ hơn N−3 không chấm. Release thứ hai cũng dùng chart podinfo (tên khác) không làm lẫn phần chấm (đo). Bản đang chạy: chart 6.17.0, values và Deployment mang image 6.17.0 (\`--reuse-values\` ở bước nâng thì đỏ, đo), env \`PODINFO_UI_MESSAGE\`/\`PODINFO_UI_COLOR\`, 1/1 Pod Ready, requests 10m/16Mi và limits 50m/64Mi như đề, và \`curl\` tới Service trả \`version\`, \`message\`, \`color\` đúng. \`rendered.yaml\` phải có Deployment \`ckad-web-podinfo\` nhãn \`helm.sh/chart: podinfo-6.17.0\`, image 6.17.0 và \`ui.message\`, resources từ \`values.yaml\`, và các Pod hook \`test-success\` mà chỉ \`helm template\` in ra (render bằng \`--version 6.16.0\`, hay lấy từ \`helm get manifest\`, đều đỏ, đo). Với Kustomize: overlay dựng được, lấy \`../../base\` làm resources, có \`configMapGenerator\` tên \`kz-config\`, base còn nguyên (đặt tag trong base thì đỏ, đo), sinh \`dev-kz-web\` và ConfigMap \`dev-kz-config-<hash>\` trong \`ckad\`, và \`kubectl diff -k\` không thấy khác (sửa overlay mà chưa \`apply -k\` thì đỏ, đo). Dòng cuối: \`dev-kz-web\` 2/2 với agnhost 2.67.0, requests 10m/16Mi và limits 50m/32Mi như đề, \`envFrom\` trỏ ConfigMap mà verify **tính lại hash** từ dữ liệu của nó (và tên generator \`kz-config\`) bằng kustomize (áp YAML thường với ConfigMap \`dev-kz-config\` không hash, hay ConfigMap tự đặt \`dev-kz-config-abcde12345\`, đều đỏ, đo), \`printenv GREETING\` trong container là \`xin-chao\`, Service \`dev-kz-web\` có đúng hai Pod đó làm endpoint, \`HASHED_CM\` khớp, và trạng thái gốc (node, shop, CRD) còn khoẻ.

Verify không phân biệt được: \`--reset-then-reuse-values\` với \`-f values.yaml --set ui.color=…\` ở bước nâng (cùng values, cùng image), \`patches\` với \`patchesStrategicMerge\` (cùng output). Bước \`helm search repo\`/\`helm show values\` không để lại dấu vết nên không chấm.`,
      verifyOutput: "lab: kiểm d06\n  (chờ apiserver, shop và Pod của ckad-web, dev-kz-web, nếu đang khởi động: tối đa ~11 phút)\n  ✓ Lịch sử Helm ckad-web (bốn revision cuối): cài 6.16.0, nâng 6.17.0, nâng hỏng tag 6.99.0 failed, rollback về bản nâng; FAILED_REVISION khớp\n  ✓ ckad-web chạy chart podinfo-6.17.0, image 6.17.0, ui.message và ui.color của đề, 1/1 Pod Ready, 10m/16Mi–50m/64Mi; GET / trả đúng\n  ✓ ~/ckad/d06/rendered.yaml là helm template của ckad-web (có hook test): Deployment chart podinfo-6.17.0, image 6.17.0, values.yaml\n  ✓ Overlay kz/overlays/dev dựng từ ../../base còn nguyên, configMapGenerator kz-config, sinh dev-kz-web; kubectl diff -k không khác\n  ✓ dev-kz-web 2/2 với agnhost:2.67.0, limits 50m/32Mi, envFrom ConfigMap có hash (GREETING=xin-chao), HASHED_CM khớp; gốc còn khoẻ\n  → 5/5 đạt",
      projectDelta: "Không thêm mảnh project mới: d06 đóng gói các Deployment kiểu d05 bằng hai cách mà dự án thật dùng (chart có sẵn cài bằng Helm có lịch sử rollback; YAML của mình biến thể theo môi trường bằng overlay Kustomize với ConfigMap có hash). Buổi d07 làm việc với manifest cũ dùng API đã bị gỡ.",
    },
    review: [
      { q: "Release cài từ chart 6.16.0. Bạn chạy `helm upgrade R repo/chart --version 6.17.0 --reuse-values --set ui.color=red`. `helm list` ghi chart 6.17.0 nhưng ứng dụng báo 6.16.0. Vì sao, và lệnh đúng là gì?", a: "`--reuse-values` giữ values của revision trước cùng với values mặc định của chart cũ, nên `image.tag: 6.16.0` (mặc định của chart 6.16.0) đè mặc định của chart mới (đo trên lab: `helm get values -a` ghi `tag: 6.16.0`, Deployment chạy `podinfo:6.16.0`). Dùng `--reset-then-reuse-values --set ui.color=red` (mặc định của chart mới, rồi values bạn đã đưa, rồi `--set`), hay đưa lại đủ `-f values.yaml --set ui.color=red`." },
      { q: "`helm upgrade … --set image.tag=6.99.0 --wait --timeout 45s` thất bại. Trạng thái của release và của cluster lúc đó là gì, và vì sao Service podinfo không trả lời?", a: "Helm ghi revision mới là `failed`, revision trước vẫn ghi `deployed`, nhưng cluster đang chạy template của revision hỏng: Deployment `0/1`, Pod mới `ErrImagePull`. Chart podinfo đặt `maxUnavailable: 1`, nên với 1 replica controller xoá Pod cũ ngay khi rollout bắt đầu: Service không còn endpoint Ready (curl mã 7, đo). Helm 4 không tự rollback trừ khi có `--rollback-on-failure`; bạn `helm rollback R <revision tốt>`, tạo revision mới chép revision đó." },
      { q: "`helm template` và `helm get manifest` đều in YAML của release. Khác nhau ở đâu?", a: "`helm template` render từ chart và values bạn đưa trên dòng lệnh, không cần release và không đọc values đã lưu (không biết `ui.color` đặt ở lần upgrade); nó in cả hook (Pod `helm.sh/hook: test-success` của podinfo). `helm get manifest` đọc manifest đã lưu trong Secret của revision hiện tại (đúng thứ đang áp), không có hook. Đề hỏi \"sinh manifest mà không cài\" là `helm template`." },
      { q: "Overlay có `namePrefix: dev-` và `configMapGenerator` `kz-config`. Deployment trong base đọc `envFrom` ConfigMap `kz-config`. Trên cluster, Deployment đọc ConfigMap tên gì, và chuyện gì xảy ra khi bạn đổi literal rồi `apply -k`?", a: "Kustomize đổi tên ConfigMap thành `dev-kz-config-<hash của dữ liệu>` và sửa mọi chỗ tham chiếu, kể cả `envFrom` trong template của Pod. Đổi literal là đổi hash, tức đổi tên trong template: Deployment ra ReplicaSet mới và Pod được thay (biến môi trường chỉ đọc lúc khởi động, nên không có hash thì Pod giữ giá trị cũ). ConfigMap cũ còn lại trên cluster; `rollout undo` quay về nó." },
      { q: "Vì sao patch của overlay phải ghi `name: kz-web` chứ không phải `dev-kz-web`, và vì sao hai overlay `dev-`, `prod-` trong cùng namespace có thể giẫm lên nhau?", a: "Patch được khớp với resource của base trước khi `namePrefix` đổi tên, nên dùng tên trong base (`kz-web`); ghi `dev-kz-web` thì kustomize báo không tìm thấy. `namePrefix` chỉ đổi tên, không đổi nhãn: cả hai bản đều có `app: kz-web`, nên Service `dev-kz-web` (selector `app=kz-web`) chọn cả Pod prod (đo trong drill). Cần nhãn phân biệt (`labels` với `includeSelectors: true`) ở cả hai overlay, hay hai namespace." },
    ],
  },
];
