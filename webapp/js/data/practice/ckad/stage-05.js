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

**Egress chặn cả DNS nếu quên.** \`front-egress\` chọn Pod front theo hướng Egress: từ lúc đó front chỉ đi ra được những đích được liệt kê, **kể cả CoreDNS**. Quên rule UDP/TCP 53 tới \`kube-system\` thì mọi tên đều hỏng và lỗi trông như Service sai: @@NODNS@@ Mở DNS trước, rồi mới mở đích.

**Calico cần vài giây, và một lần hết giờ chưa phải bằng chứng.** Calico chặn bằng cách bỏ gói (không trả RST), nên đường bị chặn là curl hết giờ (mã 28), còn \`connection refused\` (mã 7) nghĩa là có ai đó trả lời. Đo trên lab: @@TIMING@@ Vì vậy verify thử lại đường được phép tới 10 giây và chỉ coi một đường là bị chặn khi hết giờ 3 giây hai lần liền.`,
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
      "Egress mà quên DNS thì mọi tên đều hỏng: curl báo `Could not resolve host`, trông như Service sai. Mở UDP và TCP 53 tới `kube-system` trước, rồi mới mở đích.",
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
        { text: "@@DRILL1@@", timeLimitMin: 5, solution: `CHƯA ĐO (bản nháp script):

\`\`\`bash
alias k=kubectl; shopt -s expand_aliases
do="--dry-run=client -o yaml"
set -x
k create ns ckad-drill13
k -n ckad-drill13 create deploy web --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 -- /agnhost serve-hostname --port 8080
k -n ckad-drill13 set resources deploy web --requests=cpu=10m,memory=16Mi --limits=cpu=50m,memory=32Mi
k -n ckad-drill13 expose deploy web --port 80
k -n ckad-drill13 rollout status deploy web --timeout=90s
k -n ckad-drill13 get endpointslices -l kubernetes.io/service-name=web
k -n ckad-drill13 exec deploy/web -- curl -sS --max-time 3 http://web/
k -n ckad-drill13 patch svc web --type json -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'
k -n ckad-drill13 create ingress web --class=nginx --rule='drill.ckad.local/app*=web:80'
k -n ckad-drill13 get ingress web -o jsonpath='{.spec.rules[0].http.paths[0].pathType}{"\\n"}'
W1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
sleep 5
curl -sS --max-time 3 -H 'Host: drill.ckad.local' "http://$W1:30080/app/x"; echo
curl -sS --max-time 3 -o /dev/null -w '%{http_code}\\n' -H 'Host: drill.ckad.local' "http://$W1:30080/other"
k delete ns ckad-drill13
\`\`\`` },
        { text: "@@DRILL2@@", timeLimitMin: 6, solution: `CHƯA ĐO (bản nháp script):

\`\`\`bash
alias k=kubectl; shopt -s expand_aliases
set -x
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
sed -i 's/^      podSelector:/    - podSelector:/' drill-and.yaml
k apply -f drill-and.yaml; sleep 5; try
k delete ns ckad-drill13a ckad-drill13b
rm drill-and.yaml
\`\`\`` },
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
      projectDelta: "Ứng dụng mẫu tách thành hai namespace: `ckad-front` mở ra ngoài qua Ingress `/`, `ckad-back` qua `/api` cùng host `shop.ckad.local`; mạng nội bộ đóng mặc định, chỉ mở front → api và ingress-nginx → api, front chỉ đi ra DNS và api. Đây là buổi cuối của đợt CKAD có lab; d14 trở đi là ôn và mock.",
    },
    review: [
      
    ],
  },
];
