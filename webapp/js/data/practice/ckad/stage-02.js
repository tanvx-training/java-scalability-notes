// Chặng d2 — Triển khai. d05 đầy đủ (lab ở labs/ckad/sessions/d05/); d06 còn là buổi khung.
import { skeleton } from "./skeleton.js";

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
  skeleton({
    id: "d06", stage: "st-d2", domain: "deployment", competencies: ["dp-helm", "dp-kustomize"], requires: "d05",
    title: "Helm và Kustomize góc developer, bấm giờ",
    goals: [
      "Tìm, cài, nâng cấp, rollback và `template` một chart có sẵn với `--set` và `-f`.",
      "Viết kustomization với patches, images, configMapGenerator và `apply -k`.",
      "Làm mỗi câu trong thời gian đề cho, không tra docs quá một lần.",
    ],
    skills: [["k-helm-install-values", "g"], ["k-helm-rollback-template", "g"], ["k-kustomize-patches", "v"], ["k-kustomize-generator", "v"]],
    docs: [["CKAD Study Guide, chương 12 (Helm)", "12"]],
    stateIn: "Đầu ra d05.",
    stateOut: "Một chart công khai cài và nâng cấp được, một overlay Kustomize cho shop áp được.",
  }),
];
