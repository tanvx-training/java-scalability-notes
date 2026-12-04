// Chặng d5 — Mạng. d13 đang viết (bản nháp, chưa phát hành).

export const sessions = [
  // ───────────────────────────── d13 ─────────────────────────────
  {
    id: "d13",
    stage: "st-d5",
    title: "Service, Ingress, NetworkPolicy dạng đề CKAD",
    durationMin: 90,
    domain: "networking",
    competencies: ["nw-svc", "nw-ingress", "nw-netpol"],
    requires: ["d12"],
    status: "skeleton",
    pieces: ["exposed"],
    goals: [
      "Làm đề nhiều namespace: sửa selector hoặc port sai của Service, kiểm endpoints.",
      "Viết Ingress theo host và path trỏ đúng Service.",
      "Viết NetworkPolicy chỉ mở đúng một cặp Pod và nhớ egress cho DNS.",
    ],
    skills: [
      { skill: "k-svc-selector-fix", level: "Sửa được trong 2 phút" },
      { skill: "k-ingress-host-path", level: "Viết được không tra" },
      { skill: "k-netpol-one-pair", level: "Viết được không tra" },
      { skill: "k-cross-ns-dns", level: "Gõ được không tra" },
    ],
    uses: [],
    foundation: null,
    mindset: `CKA s27 (Service, Endpoints, kube-proxy), s29 (ingress-nginx và Ingress), s31 (NetworkPolicy trên shop) và s32 (sự cố Service không tới được Pod) đã dạy nền trên namespace \`shop\`. Buổi này không dạy lại và không đụng \`shop\`: nó là một đề CKAD bấm giờ trên hai namespace riêng, \`ckad-front\` và \`ckad-back\`, gom đủ ba mảng của domain mạng (Service, Ingress, NetworkPolicy) vào một tình huống. Cái khó của đề kiểu này không nằm ở từng object, mà ở chỗ mọi thứ đi qua ranh giới namespace: tên DNS, backend của Ingress, selector của policy.

**Service là địa chỉ ổn định chọn Pod theo nhãn.** Service không "chứa" Pod; nó có \`selector\`, và EndpointSlice controller liên tục gom IP của các Pod **Ready** khớp selector vào EndpointSlice cùng tên. Giống một \`@LoadBalanced\` client của Spring Cloud: tên cố định, danh sách instance phía sau do registry cập nhật. Khi "gọi không được", câu hỏi đầu tiên luôn là endpoints có rỗng không. Đo trên lab: Service \`api\` do \`setup.sh\` tạo có \`selector: {app: apis}\` và \`targetPort: 8081\`; EndpointSlice của nó in \`PORTS <unset>  ENDPOINTS <unset>\`, \`k get endpoints api\` in \`<none>\` kèm \`Warning: v1 Endpoints is deprecated in v1.33+; use discovery.k8s.io/v1 EndpointSlice\`, còn curl từ Pod front ra \`curl: (7) Failed to connect to api.ckad-back port 8080 … Could not connect to server\` (kube-proxy từ chối ngay vì Service không có endpoint). Hai lỗi xếp chồng: sửa selector thì endpoints có hai IP nhưng vẫn \`connection refused\` vì không ai nghe 8081; sửa cả \`targetPort: 8080\` mới thông. Thứ tự chẩn đoán: endpoints rỗng → so selector với \`--show-labels\`; endpoints có mà vẫn refused → \`targetPort\` so với \`containerPort\`.

**Tên DNS đi qua namespace.** Từ Pod ở \`ckad-front\`, \`api\` không phân giải được (search domain đầu tiên là \`ckad-front.svc.…\`), \`api.ckad-back\` thì được nhờ search domain thứ hai \`svc.<cluster domain>\`. Tên đầy đủ là \`<service>.<namespace>.svc.<cluster domain>\`; cluster domain là cấu hình của kubelet (\`clusterDomain\`), thường là \`cluster.local\` nhưng không bắt buộc, nên đọc nó từ \`/etc/resolv.conf\` của Pod hay \`nslookup\`, đừng gõ thuộc lòng.

**Ingress cùng host ở nhiều namespace được ingress-nginx gộp.** Backend của Ingress luôn là Service **cùng namespace** với Ingress: không có cú pháp \`api.ckad-back\` trong \`backend.service.name\`. Vì vậy một Ingress không phục vụ được cả \`/\` (front) lẫn \`/api\` (api) khi hai Service ở hai namespace. Lời giải là hai Ingress cùng host \`shop.ckad.local\`, mỗi cái một path; ingress-nginx đọc mọi Ingress có \`ingressClassName: nginx\` và gộp các rule cùng host vào một khối \`server\`. @@MERGE@@ Một điều đo được trên lab: controller ingress-nginx chạy bằng mạng Pod (\`hostNetwork\` false, IP \`10.244.160.46\` khác IP node), nên nó tới Pod api từ IP Pod của chính nó, và một policy chọn nguồn theo namespace \`ingress-nginx\` khớp được. Nếu controller chạy \`hostNetwork: true\` thì gói đến từ IP node, và \`namespaceSelector\` không bao giờ khớp.

**NetworkPolicy là allow-list cộng dồn, không có rule deny.** Pod không bị policy nào chọn thì mở hoàn toàn. Ngay khi một policy chọn Pod theo hướng Ingress (hay Egress), hướng đó của Pod chỉ còn những gì **tổng** các policy chọn nó cho phép. \`default-deny\` (\`podSelector: {}\`, \`policyTypes: [Ingress]\`, không rule) chỉ làm một việc: chọn mọi Pod của \`ckad-back\` để chúng thành "đóng"; \`api-from-front\` cộng thêm một lối vào cho Pod api. Không có cách viết "chặn X": muốn chặn thì đừng cho phép. Hệ quả ngược: một policy \`allow-all\` thêm vào sau sẽ mở lại mọi thứ, dù \`default-deny\` vẫn còn. Trong một phần tử \`from\`, \`namespaceSelector\` và \`podSelector\` cùng chỗ là AND (Pod \`app=front\` **của** \`ckad-front\`); tách thành hai phần tử (hai dấu \`-\`) là OR (mọi Pod của \`ckad-front\`, **hoặc** Pod \`app=front\` của chính \`ckad-back\`). Drill 2 đo đúng khác biệt này. Nhãn \`kubernetes.io/metadata.name\` có sẵn trên mọi namespace, nên chọn namespace theo tên mà không phải tự gắn nhãn.

**Egress chặn cả DNS nếu quên.** \`front-egress\` chọn Pod front theo hướng Egress: từ lúc đó front chỉ đi ra được những đích được liệt kê, **kể cả CoreDNS**. Quên rule UDP/TCP 53 tới \`kube-system\` thì mọi tên đều hỏng và lỗi trông như mạng tới đích chậm: đo trên lab, bỏ rule DNS khỏi \`front-egress\` thì \`curl api.ckad-back:8080\` từ front ra \`curl: (28) Resolving timed out after 3002 milliseconds\`. Gói DNS bị bỏ nên curl hết giờ ở bước tra tên (mã 28), chứ không phải \`Could not resolve host\` (mã 6) như khi tên không tồn tại. Đọc kỹ chữ \`Resolving\`: đó là DNS, không phải đích. Mở DNS trước, rồi mới mở đích.

**Calico áp policy nhanh, nhưng một lần hết giờ chưa phải bằng chứng.** Calico chặn bằng cách bỏ gói (không trả RST), nên đường bị chặn là curl hết giờ (mã 28), còn \`connection refused\` (mã 7) nghĩa là có ai đó trả lời. Đo trên lab (ba lần mỗi chiều): áp \`netpol.yaml\` rồi thử ngay từ front thì front → db hết giờ ngay lần thử đầu, dưới 1 giây sau \`apply\`, và front → api được ngay lần đầu; xoá policy thì front → db mở lại trong 0–1 giây. Trên lab rảnh, policy gần như tức thì. Nhưng trên máy bận, \`exec\` có thể hết giờ vì lý do khác (đo: lúc tải máy chủ trên 40, \`kubectl exec\` hết giờ và verify đỏ \`không kết luận được\` chứ không xanh). Vì vậy verify thử lại đường được phép tới 10 giây, chỉ coi một đường là bị chặn khi hết giờ 3 giây hai lần liền, và chỉ tính front → 1.1.1.1 bị chặn khi một Pod không bị policy nào chọn tới được đúng địa chỉ đó (để VM mất Internet không thành xanh giả).`,
    refs: [
      { label: "CKAD Study Guide, chương 21 (Services)", href: "#/docs/ckadbook-21" },
      { label: "CKAD Study Guide, chương 22 (Ingresses)", href: "#/docs/ckadbook-22" },
      { label: "CKAD Study Guide, chương 23 (Network Policies)", href: "#/docs/ckadbook-23" },
      { label: "Bài lộ trình CKAD: Endpoints — cách Service tìm Pod qua selector", href: "#/roadmap/ckad/w6-3" },
      { label: "Bài lộ trình CKAD: DNS trong cluster", href: "#/roadmap/ckad/w6-2" },
      { label: "Bài lộ trình CKAD: Ingress (rules, pathType, ingressClassName)", href: "#/roadmap/ckad/w6-4" },
      { label: "Bài lộ trình CKAD: NetworkPolicies, default deny", href: "#/roadmap/ckad/w6-5" },
      { label: "CKA s27: Service, Endpoints, kube-proxy", href: "#/practice/cka/s27" },
      { label: "CKA s29: Ingress controller và Ingress", href: "#/practice/cka/s29" },
      { label: "CKA s31: NetworkPolicy", href: "#/practice/cka/s31" },
      { label: "CKA s32: Sự cố Service không tới được Pod", href: "#/practice/cka/s32" },
      { label: "kubernetes.io: Service", href: "https://kubernetes.io/docs/concepts/services-networking/service/" },
      { label: "kubernetes.io: Ingress", href: "https://kubernetes.io/docs/concepts/services-networking/ingress/" },
      { label: "kubernetes.io: Network Policies", href: "https://kubernetes.io/docs/concepts/services-networking/network-policies/" },
      { label: "kubernetes.io: DNS for Services and Pods", href: "https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/" },
    ],
    stateIn: `@@STATEIN@@`,
    stateOut: `@@STATEOUT@@`,
    tasks: [
      {
        id: "t1",
        text: "Trên Mac: `./labs/lab begin ckad d13`. Trên cka-cp: `k get all -n ckad-front`, `k get all -n ckad-back`. Từ Pod front, `curl api.ckad-back:8080` thất bại. Tìm vì sao bằng `k -n ckad-back get endpointslices` (hay `get endpoints api`), `describe svc api`, `get pod --show-labels`, rồi sửa **Service `api`** (giữ tên, `port: 8080`) cho tới khi endpoints có đúng IP hai Pod api và curl từ front trả `api-…`.",
      },
      {
        id: "t2",
        text: "Viết Ingress `shop-front` trong `ckad-front`: `ingressClassName: nginx`, host `shop.ckad.local`, path `/` (`pathType: Prefix`) → Service `front` cổng 8080. Viết Ingress `shop-api` trong `ckad-back`: cùng host, path `/api` (`pathType: Prefix`) → Service `api` cổng 8080. Kiểm từ cka-cp: `curl -H 'Host: shop.ckad.local' http://<InternalIP của cka-w1>:30080/` trả `front-…`, `/api` trả `api-…`.",
      },
      {
        id: "t3",
        text: "Trong `ckad-back`: NetworkPolicy `default-deny` chặn mọi ingress tới mọi Pod; NetworkPolicy `api-from-front` cho phép tới Pod `app=api` cổng TCP 8080 chỉ từ (a) Pod `app=front` của namespace `ckad-front` (chọn namespace theo nhãn `kubernetes.io/metadata.name`) và (b) namespace `ingress-nginx`. Kiểm: `/api` qua 30080 vẫn chạy; Pod `db` không ai tới được.",
      },
      {
        id: "t4",
        text: "Trong `ckad-front`: NetworkPolicy `front-egress` cho Pod `app=front` chỉ được đi ra: DNS (UDP và TCP 53) tới namespace `kube-system`, và Pod `app=api` của `ckad-back` cổng TCP 8080. Thử từ Pod front: `api.ckad-back:8080` được; `db` và `1.1.1.1:80` hết giờ.",
      },
      {
        id: "t5",
        text: "Ghi tên DNS đầy đủ (FQDN) của Service `api` vào `~/drills/d13/answers.env` dạng `API_FQDN=<tên>`. Đọc từ cluster (nslookup trong Pod, `resolv.conf`), đừng đoán cluster domain.",
      },
      { id: "t6", text: "Trên Mac: `./labs/lab verify ckad d13` phải đạt 4/4." },
    ],
    hints: [
      "Gọi Service không được thì nhìn endpoints trước: `k -n ckad-back get endpointslices -l kubernetes.io/service-name=api`. Rỗng nghĩa là selector không khớp Pod Ready nào; có địa chỉ mà vẫn `connection refused` thì nhìn `targetPort`.",
      "So selector với nhãn thật: `k -n ckad-back get svc api -o jsonpath='{.spec.selector}'` và `k -n ckad-back get pod --show-labels`. Sửa nhanh: `k -n ckad-back edit svc api` (sửa `selector` và `targetPort`).",
      "Không có `k create ingress` trong đầu? Có: `k create ingress shop-api -n ckad-back --class=nginx --rule='shop.ckad.local/api*=api:8080' $do`. Dấu `*` cuối path cho `pathType: Prefix`, không có `*` là `Exact`.",
      "Một Ingress không trỏ được Service ở namespace khác: backend luôn cùng namespace với Ingress. Hai namespace thì hai Ingress cùng host; ingress-nginx gộp chúng vào một server `shop.ckad.local`.",
      "NetworkPolicy không có lệnh `create`: chép mẫu từ trang Network Policies trên kubernetes.io. Một phần tử `from` có cả `namespaceSelector` và `podSelector` là AND; hai phần tử riêng (hai dấu `-`) là OR.",
      "Egress mà quên DNS thì mọi tên đều hỏng: curl báo `Resolving timed out` (mã 28, gói DNS bị bỏ), trông như đích chậm. Mở UDP và TCP 53 tới `kube-system` trước, rồi mới mở đích.",
      "Thử kết nối bị chặn luôn có hạn giờ: `curl -sS --max-time 3`. Bị policy chặn thì curl hết giờ (mã 28); `connection refused` (mã 7) là có gói trả lời, không phải policy.",
    ],
    solution: `@@SOLUTION@@`,
    exam: {
      patterns: [
        "\"Pod X không gọi được Service S trong N; sửa S\" — `k -n N get endpointslices -l kubernetes.io/service-name=S` (hay `get ep S`), `k -n N get svc S -o yaml`, `k -n N get pod --show-labels`; sửa `selector`/`targetPort` bằng `edit` hay `patch`, kiểm lại endpoints.",
        "\"Expose ứng dụng qua Ingress với host H, path P → Service S cổng C trong N\" — `k create ingress … --class=nginx --rule='H/P*=S:C' $do`, kiểm `curl -H 'Host: H' http://<node>:<nodePort>/P`.",
        "\"Hai team ở hai namespace dùng chung host H\" — hai Ingress cùng host, mỗi cái trỏ Service cùng namespace với nó.",
        "\"Chặn mọi ingress vào N, chỉ cho Pod L ở namespace M tới Pod K cổng C\" — `default-deny` (`podSelector: {}`) + một policy `from: [{namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: M}}, podSelector: {matchLabels: L}}]`.",
        "\"Pod chỉ được gọi ra đích D\" — policy Egress với hai rule: DNS 53 UDP/TCP tới `kube-system`, và đích D; thử bằng `k exec … -- curl --max-time 3`.",
        "\"Ghi FQDN của Service S vào T\" — `nslookup S.N` trong một Pod, hay `<svc>.<ns>.svc.<clusterDomain>` với clusterDomain đọc từ `resolv.conf` của Pod.",
      ],
      timeTargetMin: 7,
      drills: [
        {
          text: "Trong 5 phút, namespace mới `ckad-drill13`: Deployment `web` (agnhost 2.67.0 `serve-hostname --port 8080`, resources 10m/16Mi – 50m/32Mi), `k expose` với `--port 80` mà không khai `targetPort`. Thử curl tới Service, đọc lỗi, sửa. Rồi Ingress `web` bằng lệnh imperative: host `drill.ckad.local`, path `/app` dạng Prefix → `web:80`. Kiểm `pathType`, curl `/app/x` và `/other` qua 30080. Xoá namespace.",
          timeLimitMin: 5,
          solution: `\`\`\`bash
k create ns ckad-drill13
k -n ckad-drill13 create deploy web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 -- /agnhost serve-hostname --port 8080
k -n ckad-drill13 set resources deploy web --requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi
k -n ckad-drill13 expose deploy web --port 80
k -n ckad-drill13 rollout status deploy web --timeout=90s
k -n ckad-drill13 get endpointslices -l kubernetes.io/service-name=web
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS                     AGE
# web-w94fh   IPv4          80      10.244.62.168,10.244.95.134   3s
k -n ckad-drill13 exec deploy/web -- curl -sS --max-time 3 http://web/
# curl: (7) Failed to connect to web port 80 after 91 ms: Could not connect to server
# command terminated with exit code 7
k -n ckad-drill13 patch svc web --type json -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'
k -n ckad-drill13 create ingress web --class=nginx --rule='drill.ckad.local/app*=web:80'
k -n ckad-drill13 get ingress web -o jsonpath='{.spec.rules[0].http.paths[0].pathType}{"\\n"}'
# Prefix
W1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
sleep 5
curl -sS --max-time 3 -H 'Host: drill.ckad.local' "http://$W1:30080/app/x"; echo
# web-7b4f676976-rznn8
curl -sS --max-time 3 -o /dev/null -w '%{http_code}\\n' -H 'Host: drill.ckad.local' "http://$W1:30080/other"
# 404
k delete ns ckad-drill13
\`\`\`
Đo trên cka-cp với đúng các lệnh này. \`expose --port 80\` không khai \`--target-port\` thì \`targetPort\` mặc định bằng \`port\`: EndpointSlice có đủ hai IP nhưng ở cổng 80, nơi không ai nghe, nên curl bị từ chối ngay (mã 7). Endpoints có mà vẫn refused là dấu hiệu của \`targetPort\`, không phải selector. \`*\` cuối path trong \`--rule\` cho \`pathType: Prefix\`, nên \`/app/x\` tới \`web\`; \`/other\` không khớp rule nào nên ingress-nginx trả 404 từ backend mặc định. (\`set resources\` sau \`create deploy\` làm Deployment rollout thêm một lần; \`rollout status\` chờ bản cũ xong.) Lab không chấm drill này.`,
        },
        {
          text: "Trong 6 phút, AND hay OR trong `from`: namespace `ckad-drill13a` có Pod `srv` (agnhost `serve-hostname --port 8080`, nhãn `app=srv`) và Pod `c1` (nhãn `role=client`); namespace `ckad-drill13b` có `c2` (`role=client`) và `c3` (`role=other`). Viết policy `srv-in` cho `srv` với một phần tử `from` gồm cả `namespaceSelector` (ckad-drill13b) và `podSelector` (`role=client`). Đoán ai vào được, thử từ ba Pod. Tách thành hai phần tử, đoán lại, thử lại. Xoá hai namespace.",
          timeLimitMin: 6,
          solution: `\`\`\`bash
k create ns ckad-drill13a
k create ns ckad-drill13b
img=registry.k8s.io/e2e-test-images/agnhost:2.67.0
lim='{"spec":{"containers":[{"name":"%s","image":"'$img'","args":%s,"resources":{"requests":{"cpu":"10m","memory":"16Mi"},"limits":{"cpu":"50m","memory":"32Mi"}}}]}}'
k -n ckad-drill13a run srv --image=$img -l app=srv --overrides="$(printf "$lim" srv '["serve-hostname","--port","8080"]')"
k -n ckad-drill13a run c1 --image=$img -l role=client --overrides="$(printf "$lim" c1 '["pause"]')"
k -n ckad-drill13b run c2 --image=$img -l role=client --overrides="$(printf "$lim" c2 '["pause"]')"
k -n ckad-drill13b run c3 --image=$img -l role=other --overrides="$(printf "$lim" c3 '["pause"]')"
k -n ckad-drill13a wait --for=condition=Ready pod/srv pod/c1 --timeout=90s
k -n ckad-drill13b wait --for=condition=Ready pod/c2 pod/c3 --timeout=90s
SRV=$(k -n ckad-drill13a get pod srv -o jsonpath='{.status.podIP}')
cat > drill-and.yaml <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: srv-in
  namespace: ckad-drill13a
spec:
  podSelector:
    matchLabels:
      app: srv
  policyTypes: [Ingress]
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ckad-drill13b
      podSelector:
        matchLabels:
          role: client
YAML
try() { for p in "ckad-drill13a c1" "ckad-drill13b c2" "ckad-drill13b c3"; do set -- $p; printf '%s/%s: ' $1 $2; k -n $1 exec $2 -- curl -sS --max-time 3 -o /dev/null -w '%{http_code}\\n' http://$SRV:8080/ 2>&1 | tail -n1; done; }
k apply -f drill-and.yaml; sleep 5; try
# ckad-drill13a/c1: command terminated with exit code 28
# ckad-drill13b/c2: 200
# ckad-drill13b/c3: command terminated with exit code 28
sed -i 's/^      podSelector:/    - podSelector:/' drill-and.yaml
k apply -f drill-and.yaml; sleep 5; try
# ckad-drill13a/c1: 200
# ckad-drill13b/c2: 200
# ckad-drill13b/c3: 200
k delete ns ckad-drill13a ckad-drill13b
rm drill-and.yaml
\`\`\`
Đo trên cka-cp với đúng các lệnh này. Một phần tử có cả hai selector là AND: chỉ \`c2\` (\`role=client\` **và** ở \`ckad-drill13b\`) vào được. Lệnh \`sed\` biến \`podSelector\` thành phần tử thứ hai của \`from\` (thêm \`- \`): giờ là OR. \`c3\` vào được vì nó ở \`ckad-drill13b\` (phần tử 1). \`c1\` vào được vì \`podSelector\` đứng một mình chỉ chọn Pod **cùng namespace với policy**, tức \`role=client\` ở \`ckad-drill13a\` (phần tử 2). Chỉ một dấu \`-\` mà đổi hẳn ý nghĩa. Đây là chỗ \`api-from-front\` của buổi này viết AND. Lab không chấm drill này.`,
        },
      ],
    },
    tips: [
      "`k get endpoints` vẫn chạy trên 1.37 nhưng in cảnh báo `v1 Endpoints is deprecated in v1.33+`; `k get endpointslices -l kubernetes.io/service-name=<svc>` là cách mới, cột ENDPOINTS `<unset>` nghĩa là rỗng.",
      "`k create ingress --rule='host/path*=svc:port'`: `*` cuối path là `Prefix`; thêm `--class=nginx`. Sinh YAML bằng `$do` rồi sửa nếu đề có hai path hay TLS.",
      "Thử mạng luôn từ Pod của chính đề (`k exec deploy/front -- curl -sS --max-time 3 …`), có `--max-time`; không hạn giờ thì một đường bị chặn treo cả phút.",
      "Nhãn `kubernetes.io/metadata.name` có sẵn trên mọi namespace (do apiserver gắn): chọn namespace theo tên mà không phải tự gắn nhãn.",
      "Viết policy xong, đợi vài giây rồi mới kết luận: Calico cần thời gian áp luật mới; một lần hết giờ chưa chắc là bị chặn.",
    ],
    outcome: {
      md: `@@OUTCOME@@`,
      verifyOutput: `@@VERIFYOUT@@`,
      projectDelta: "Ứng dụng mẫu tách thành hai namespace: `ckad-front` mở ra ngoài qua Ingress `/`, `ckad-back` qua `/api` cùng host `shop.ckad.local`; mạng nội bộ đóng mặc định, chỉ mở front → api và ingress-nginx → api, front chỉ đi ra DNS và api. Buổi d14 chuyển sang kỹ năng phòng thi CKAD: imperative, dry-run, explain, tra docs.",
    },
    review: [
      {
        q: "Từ Pod front, `curl api.ckad-back:8080` bị `connection refused`. `k get endpoints api` in `<none>`. Bạn làm gì, theo thứ tự nào?",
        a: "Endpoints rỗng nghĩa là selector không khớp Pod Ready nào: so `k -n ckad-back get svc api -o jsonpath='{.spec.selector}'` (`app=apis`) với `k -n ckad-back get pod --show-labels` (`app=api`), sửa selector. Endpoints có hai IP rồi mà vẫn refused thì nhìn `targetPort` (8081) so với `containerPort` (8080). Refused đến ngay (mã 7) vì kube-proxy từ chối kết nối tới Service không có endpoint; policy thì làm hết giờ (mã 28).",
      },
      {
        q: "Vì sao không viết một Ingress duy nhất trong `ckad-front` cho cả `/` lẫn `/api`?",
        a: "`backend.service.name` chỉ trỏ Service cùng namespace với Ingress; không có cú pháp `api.ckad-back`. Một Ingress trong `ckad-front` với `/api` → `api` sẽ trỏ tới Service `api` không tồn tại trong `ckad-front`. Hai Ingress cùng host, mỗi cái ở namespace của Service nó trỏ; ingress-nginx gộp các rule cùng host vào một server.",
      },
      {
        q: "Bạn đã có `default-deny` và `api-from-front` trong `ckad-back`. Một đồng nghiệp thêm policy `allow-all` (`podSelector: {}`, `ingress: [{}]`) để \"thử nhanh\". Chuyện gì xảy ra với `db`?",
        a: "`db` mở cho mọi nguồn. NetworkPolicy là allow-list cộng dồn, không có rule deny: tổng các policy chọn Pod quyết định, và `allow-all` cho phép tất cả. `default-deny` không \"thắng\" được gì. Đo: verify đỏ `Pod trong ckad → api:8080 cần bị chặn, đang kết nối được; Pod trong ckad → db…`. Front thì vẫn không tới được db vì `front-egress` chặn ở phía đi ra; chỉ một Pod không bị egress giới hạn mới thấy lỗ hổng.",
      },
      {
        q: "`front-egress` chỉ có rule tới `api` cổng 8080. Curl từ front ra gì, và vì sao?",
        a: "`curl: (28) Resolving timed out after 3002 milliseconds` (đo): front không gửi được gói DNS tới CoreDNS (UDP/TCP 53 ở `kube-system`), nên hết giờ ở bước tra tên trước khi chạm tới api. Thêm rule egress UDP và TCP 53 tới namespace `kube-system`. Dùng IP thay tên thì qua được, nhưng đề và app thật đều gọi bằng tên.",
      },
      {
        q: "Trong `api-from-front`, `namespaceSelector` và `podSelector` nằm cùng một phần tử `from`. Nếu tách thành hai phần tử thì ai vào được `api`?",
        a: "Thành OR: mọi Pod của `ckad-front` (phần tử namespaceSelector), **hoặc** Pod `app=front` của chính `ckad-back` (podSelector đứng một mình chọn Pod cùng namespace với policy). Drill 2 đo đúng điều này: bản AND chỉ cho `c2`, bản OR cho cả `c1`, `c2`, `c3`. Verify d13 đòi peer có cả hai selector cùng chỗ.",
      },
    ],
  },
];
