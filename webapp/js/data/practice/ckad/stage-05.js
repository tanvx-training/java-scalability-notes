// Chặng d5 — Mạng. d13 đầy đủ.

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
    status: "published",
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

**Service là địa chỉ ổn định chọn Pod theo nhãn.** Service không "chứa" Pod; nó có \`selector\`, và EndpointSlice controller liên tục gom IP của các Pod **Ready** khớp selector vào EndpointSlice cùng tên. Giống một \`@LoadBalanced\` client của Spring Cloud: tên cố định, danh sách instance phía sau do registry cập nhật. Khi "gọi không được", câu hỏi đầu tiên luôn là endpoints có rỗng không. Đo thử: Service \`api\` do phần Dựng sự cố tạo có \`selector: {app: apis}\` và \`targetPort: 8081\`; EndpointSlice của nó in \`PORTS <unset>  ENDPOINTS <unset>\`, \`k get endpoints api\` in \`<none>\` kèm \`Warning: v1 Endpoints is deprecated in v1.33+; use discovery.k8s.io/v1 EndpointSlice\`, còn curl từ Pod front ra \`curl: (7) Failed to connect to api.ckad-back port 8080 … Could not connect to server\` (kube-proxy từ chối ngay vì Service không có endpoint). Hai lỗi xếp chồng: chỉ sửa selector thì endpoints có hai IP nhưng ở cổng 8081, nơi không ai nghe, nên vẫn bị từ chối (drill 1 đo đúng kiểu lỗi này: endpoints đủ mà \`curl: (7)\`); sửa cả \`targetPort: 8080\` mới thông. Thứ tự chẩn đoán: endpoints rỗng → so selector với \`--show-labels\`; endpoints có mà vẫn refused → \`targetPort\` so với \`containerPort\`.

**Tên DNS đi qua namespace.** Từ Pod ở \`ckad-front\`, \`api\` không phân giải được (search domain đầu tiên là \`ckad-front.svc.…\`), \`api.ckad-back\` thì được nhờ search domain thứ hai \`svc.<cluster domain>\`. Tên đầy đủ là \`<service>.<namespace>.svc.<cluster domain>\`; cluster domain là cấu hình của kubelet (\`clusterDomain\`), thường là \`cluster.local\` nhưng không bắt buộc, nên đọc nó từ \`/etc/resolv.conf\` của Pod hay \`nslookup\`, đừng gõ thuộc lòng.

**Ingress cùng host ở nhiều namespace được ingress-nginx gộp.** Backend của Ingress luôn là Service **cùng namespace** với Ingress: không có cú pháp \`api.ckad-back\` trong \`backend.service.name\`. Vì vậy một Ingress không phục vụ được cả \`/\` (front) lẫn \`/api\` (api) khi hai Service ở hai namespace. Lời giải là hai Ingress cùng host \`shop.ckad.local\`, mỗi cái một path; ingress-nginx đọc mọi Ingress có \`ingressClassName: nginx\` và gộp các rule cùng host vào một khối \`server\`. Đo trong \`/etc/nginx/nginx.conf\` của controller: chỉ có một khối \`## start server shop.ckad.local\` (\`server_name "shop.ckad.local"\`), chứa location của cả hai Ingress (hai cái mang \`$ingress_name "shop-api"\`, một cái \`"shop-front"\`); nginx chọn location khớp dài nhất, nên \`/api/v1/x\` tới api (curl trả \`api-78c65d868d-nh64z\`) và mọi path khác tới front. Một điều đo được: controller ingress-nginx chạy bằng mạng Pod (\`hostNetwork\` false, IP \`10.244.160.46\` khác IP node), nên nó tới Pod api từ IP Pod của chính nó, và một policy chọn nguồn theo namespace \`ingress-nginx\` khớp được. Nếu controller chạy \`hostNetwork: true\` thì gói đến từ IP node, và \`namespaceSelector\` không bao giờ khớp.

**NetworkPolicy là allow-list cộng dồn, không có rule deny.** Pod không bị policy nào chọn thì mở hoàn toàn. Ngay khi một policy chọn Pod theo hướng Ingress (hay Egress), hướng đó của Pod chỉ còn những gì **tổng** các policy chọn nó cho phép. \`default-deny\` (\`podSelector: {}\`, \`policyTypes: [Ingress]\`, không rule) chỉ làm một việc: chọn mọi Pod của \`ckad-back\` để chúng thành "đóng"; \`api-from-front\` cộng thêm một lối vào cho Pod api. Không có cách viết "chặn X": muốn chặn thì đừng cho phép. Hệ quả ngược: một policy \`allow-all\` thêm vào sau sẽ mở lại mọi thứ, dù \`default-deny\` vẫn còn. Trong một phần tử \`from\`, \`namespaceSelector\` và \`podSelector\` cùng chỗ là AND (Pod \`app=front\` **của** \`ckad-front\`); tách thành hai phần tử (hai dấu \`-\`) là OR (mọi Pod của \`ckad-front\`, **hoặc** Pod \`app=front\` của chính \`ckad-back\`). Drill 2 đo đúng khác biệt này. Nhãn \`kubernetes.io/metadata.name\` có sẵn trên mọi namespace, nên chọn namespace theo tên mà không phải tự gắn nhãn.

**Egress chặn cả DNS nếu quên.** \`front-egress\` chọn Pod front theo hướng Egress: từ lúc đó front chỉ đi ra được những đích được liệt kê, **kể cả CoreDNS**. Quên rule UDP/TCP 53 tới \`kube-system\` thì mọi tên đều hỏng và lỗi trông như mạng tới đích chậm: đo được, bỏ rule DNS khỏi \`front-egress\` thì \`curl api.ckad-back:8080\` từ front ra \`curl: (28) Resolving timed out after 3002 milliseconds\`. Gói DNS bị bỏ nên curl hết giờ ở bước tra tên (mã 28), chứ không phải \`Could not resolve host\` (mã 6) như khi tên không tồn tại. Đọc kỹ chữ \`Resolving\`: đó là DNS, không phải đích. Mở DNS trước, rồi mới mở đích.

**Calico áp policy nhanh, nhưng một lần hết giờ chưa phải bằng chứng.** Calico chặn bằng cách bỏ gói (không trả RST), nên đường bị chặn là curl hết giờ (mã 28), còn \`connection refused\` (mã 7) nghĩa là có ai đó trả lời. Đo (ba lần mỗi chiều): áp \`netpol.yaml\` rồi thử ngay từ front thì front → db hết giờ ngay lần thử đầu, dưới 1 giây sau \`apply\`, và front → api được ngay lần đầu; xoá policy thì front → db mở lại trong 0–1 giây. Trên máy rảnh, policy gần như tức thì. Nhưng trên máy bận, \`exec\` có thể hết giờ vì lý do khác (đo: lúc tải máy chủ trên 40, \`kubectl exec\` hết giờ không vì policy). Vì vậy hãy thử lại đường được phép vài lần, chỉ coi một đường là bị chặn khi hết giờ 3 giây hai lần liền, và chỉ coi front → 1.1.1.1 bị chặn khi một Pod không bị policy nào chọn tới được đúng địa chỉ đó (để VM mất Internet không thành bằng chứng giả).`,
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
    tasks: [
      {
        id: "t1",
        text: "Điều kiện đầu: bạn đã xong d01–d12, ingress-nginx của CKA s29 (NodePort 30080) và Calico còn chạy. Dựng sự cố bên dưới trước, rồi trên cka-cp: `k get all -n ckad-front`, `k get all -n ckad-back`. Từ Pod front, `curl api.ckad-back:8080` thất bại. Tìm vì sao bằng `k -n ckad-back get endpointslices` (hay `get endpoints api`), `describe svc api`, `get pod --show-labels`, rồi sửa **Service `api`** (giữ tên, `port: 8080`) cho tới khi endpoints có đúng IP hai Pod api và curl từ front trả `api-…`.\n\n**Dựng sự cố (làm trước, đừng đọc kỹ nếu muốn tự tìm):** hai namespace `ckad-front` (Deployment và Service `front`, đúng) và `ckad-back` (Deployment `api` 2 replica, `db` 1 replica, Service `db` đúng, còn Service `api` có lỗi đặt sẵn). Image agnhost nên có sẵn trên hai worker. Không gắn nhãn Pod Security cho hai namespace này.\n```bash\nmkdir -p ~/ckad/d13 ~/drills/d13 && cd ~/ckad/d13\ncat > front.yaml <<'EOF'\napiVersion: v1\nkind: Namespace\nmetadata:\n  name: ckad-front\n  labels:\n    app.kubernetes.io/part-of: ckad\n---\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: front\n  namespace: ckad-front\n  labels:\n    app: front\nspec:\n  replicas: 1\n  selector:\n    matchLabels:\n      app: front\n  template:\n    metadata:\n      labels:\n        app: front\n    spec:\n      containers:\n      - name: front\n        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0\n        args: [\"serve-hostname\", \"--port\", \"8080\"]\n        ports:\n        - containerPort: 8080\n        readinessProbe:\n          httpGet:\n            path: /\n            port: 8080\n          periodSeconds: 5\n        resources:\n          requests:\n            cpu: 10m\n            memory: 16Mi\n          limits:\n            cpu: 50m\n            memory: 32Mi\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: front\n  namespace: ckad-front\n  labels:\n    app: front\nspec:\n  selector:\n    app: front\n  ports:\n  - port: 8080\n    targetPort: 8080\nEOF\ncat > back.yaml <<'EOF'\napiVersion: v1\nkind: Namespace\nmetadata:\n  name: ckad-back\n  labels:\n    app.kubernetes.io/part-of: ckad\n---\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: api\n  namespace: ckad-back\n  labels:\n    app: api\n    tier: back\nspec:\n  replicas: 2\n  selector:\n    matchLabels:\n      app: api\n      tier: back\n  template:\n    metadata:\n      labels:\n        app: api\n        tier: back\n    spec:\n      containers:\n      - name: api\n        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0\n        args: [\"serve-hostname\", \"--port\", \"8080\"]\n        ports:\n        - containerPort: 8080\n        readinessProbe:\n          httpGet:\n            path: /\n            port: 8080\n          periodSeconds: 5\n        resources:\n          requests:\n            cpu: 10m\n            memory: 16Mi\n          limits:\n            cpu: 50m\n            memory: 32Mi\n---\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: db\n  namespace: ckad-back\n  labels:\n    app: db\nspec:\n  replicas: 1\n  selector:\n    matchLabels:\n      app: db\n  template:\n    metadata:\n      labels:\n        app: db\n    spec:\n      containers:\n      - name: db\n        image: registry.k8s.io/e2e-test-images/agnhost:2.67.0\n        args: [\"serve-hostname\", \"--port\", \"8080\"]\n        ports:\n        - containerPort: 8080\n        readinessProbe:\n          httpGet:\n            path: /\n            port: 8080\n          periodSeconds: 5\n        resources:\n          requests:\n            cpu: 10m\n            memory: 16Mi\n          limits:\n            cpu: 50m\n            memory: 32Mi\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: api\n  namespace: ckad-back\n  labels:\n    app: api\nspec:\n  selector:\n    app: apis\n  ports:\n  - port: 8080\n    targetPort: 8081\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: db\n  namespace: ckad-back\n  labels:\n    app: db\nspec:\n  selector:\n    app: db\n  ports:\n  - port: 8080\n    targetPort: 8080\nEOF\nkubectl create -f front.yaml -f back.yaml\nkubectl -n ckad-front rollout status deploy/front --timeout=180s\nkubectl -n ckad-back rollout status deploy/api --timeout=180s\nkubectl -n ckad-back rollout status deploy/db --timeout=180s\n```",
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
      { id: "t6", text: "Tự kiểm: (1) `k -n ckad-back get endpointslices -l kubernetes.io/service-name=api` có đúng IP hai Pod api ở cổng 8080, và từ Pod front `curl -s --max-time 3 api.ckad-back:8080` trả `api-…`. (2) `curl -s -H 'Host: shop.ckad.local' http://$w1:30080/` trả `front-…`, còn `…:30080/api` trả `api-…`. (3) Từ Pod front: `curl -sS --max-time 3 db.ckad-back:8080` và `curl -sS --max-time 3 http://1.1.1.1:80` đều hết giờ (mã 28), chạy mỗi lệnh hai lần; một Pod tạm trong `ckad` (`k -n ckad run t --rm -it --image=registry.k8s.io/e2e-test-images/agnhost:2.67.0 --restart=Never -- curl -sS --max-time 3 api.ckad-back:8080`) cũng hết giờ. (4) `k -n ckad-back get netpol` có `default-deny`, `api-from-front` và `k -n ckad-front get netpol` có `front-egress`; `cat ~/drills/d13/answers.env` ra `API_FQDN=api.ckad-back.svc.cluster.local` (đúng cluster domain bạn đọc được)." },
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
    solution: `Output là của máy soạn bài (2026-12-05, Kubernetes 1.37, Calico v3.33, ingress-nginx NodePort 30080, trên cluster đúng điều kiện đầu); tên Pod, IP và tuổi của bạn sẽ khác. Mọi lệnh chạy trên cka-cp với \`alias k=kubectl\`, trong \`~/ckad/d13\`.

**1. Service api (khoảng 4 phút)**

\`\`\`bash
k -n ckad-front exec deploy/front -- curl -sS --max-time 3 http://api.ckad-back:8080/
# curl: (7) Failed to connect to api.ckad-back port 8080 after 5 ms: Could not connect to server
# command terminated with exit code 7
k -n ckad-back get endpointslices -l kubernetes.io/service-name=api
# NAME        ADDRESSTYPE   PORTS     ENDPOINTS   AGE
# api-s4c5m   IPv4          <unset>   <unset>     104s
k -n ckad-back get svc api -o jsonpath='{.spec.selector}{" "}{.spec.ports[0].targetPort}{"\\n"}'
# {"app":"apis"} 8081
k -n ckad-back get pod --show-labels
# NAME                   READY   STATUS    RESTARTS   AGE    LABELS
# api-78c65d868d-8qgtr   1/1     Running   0          105s   app=api,pod-template-hash=78c65d868d,tier=back
# api-78c65d868d-nh64z   1/1     Running   0          105s   app=api,pod-template-hash=78c65d868d,tier=back
# db-65db7b95b9-znjfl    1/1     Running   0          105s   app=db,pod-template-hash=65db7b95b9
k -n ckad-back patch svc api --type json -p '[{"op":"replace","path":"/spec/selector","value":{"app":"api"}},{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'
# service/api patched
k -n ckad-back get endpointslices -l kubernetes.io/service-name=api
# NAME        ADDRESSTYPE   PORTS   ENDPOINTS                     AGE
# api-s4c5m   IPv4          8080    10.244.95.147,10.244.62.167   104s
\`\`\`

\`k -n ckad-back get endpoints api\` cho cùng kết luận (\`<none>\`) kèm \`Warning: v1 Endpoints is deprecated in v1.33+\`; \`describe svc api\` in \`Selector: app=apis\`, \`TargetPort: 8081/TCP\`, \`Endpoints:\` trống. Refused sau 5 ms là kube-proxy từ chối kết nối tới Service không có endpoint. \`k -n ckad-back edit svc api\` (sửa hai dòng) cũng được: kết quả đúng mới quan trọng, không phải cách sửa.

**2. Hai Ingress cùng host (khoảng 5 phút)**

\`~/ckad/d13/ingress.yaml\`:

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-front
  namespace: ckad-front
spec:
  ingressClassName: nginx
  rules:
  - host: shop.ckad.local
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: front
            port:
              number: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-api
  namespace: ckad-back
spec:
  ingressClassName: nginx
  rules:
  - host: shop.ckad.local
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api
            port:
              number: 8080
\`\`\`

\`\`\`bash
k apply -f ingress.yaml
# ingress.networking.k8s.io/shop-front created
# ingress.networking.k8s.io/shop-api created
k get ingress -A | grep -E 'NAMESPACE|shop.ckad'
# NAMESPACE    NAME         CLASS   HOSTS               ADDRESS          PORTS     AGE
# ckad-back    shop-api     nginx   shop.ckad.local     192.168.252.35   80        20s
# ckad-front   shop-front   nginx   shop.ckad.local     192.168.252.35   80        20s
W1=$(k get node cka-w1 -o jsonpath='{.status.addresses[?(@.type=="InternalIP")].address}')
curl -sS --max-time 3 -H 'Host: shop.ckad.local' "http://$W1:30080/"; echo
# front-5bcbbf9987-85wp9
curl -sS --max-time 3 -H 'Host: shop.ckad.local' "http://$W1:30080/api"; echo
# api-78c65d868d-8qgtr
\`\`\`

Bản imperative tương đương: \`k -n ckad-front create ingress shop-front --class=nginx --rule='shop.ckad.local/*=front:8080'\` và \`k -n ckad-back create ingress shop-api --class=nginx --rule='shop.ckad.local/api*=api:8080'\` (\`*\` cho Prefix). Ingress mới cần một lúc để ingress-nginx nạp vào cấu hình, nên \`solve.sh\` thử lại curl tới 15 giây.

**3. NetworkPolicy (khoảng 8 phút)**

\`~/ckad/d13/netpol.yaml\`:

\`\`\`yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: ckad-back
spec:
  podSelector: {}
  policyTypes:
  - Ingress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-from-front
  namespace: ckad-back
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes:
  - Ingress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ckad-front
      podSelector:
        matchLabels:
          app: front
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ingress-nginx
    ports:
    - protocol: TCP
      port: 8080
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: front-egress
  namespace: ckad-front
spec:
  podSelector:
    matchLabels:
      app: front
  policyTypes:
  - Egress
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: kube-system
    ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53
  - to:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ckad-back
      podSelector:
        matchLabels:
          app: api
    ports:
    - protocol: TCP
      port: 8080
\`\`\`

\`\`\`bash
k apply -f netpol.yaml
# networkpolicy.networking.k8s.io/default-deny created
# networkpolicy.networking.k8s.io/api-from-front created
# networkpolicy.networking.k8s.io/front-egress created
k -n ckad-front exec deploy/front -- curl -sS --max-time 3 http://api.ckad-back:8080/; echo
# api-78c65d868d-8qgtr
DB=$(k -n ckad-back get pod -l app=db -o jsonpath='{.items[0].status.podIP}')
k -n ckad-front exec deploy/front -- curl -sS --max-time 3 "http://$DB:8080/"
# curl: (28) Connection timed out after 3002 milliseconds
# command terminated with exit code 28
k -n ckad-front exec deploy/front -- curl -sS --max-time 3 http://1.1.1.1/
# curl: (28) Connection timed out after 3009 milliseconds
# command terminated with exit code 28
curl -sS --max-time 3 -H 'Host: shop.ckad.local' "http://$W1:30080/api/v1/x"; echo
# api-78c65d868d-nh64z
\`\`\`

\`/api\` vẫn chạy sau \`default-deny\`: ingress-nginx chạy bằng mạng Pod nên gói tới api mang IP Pod của controller trong namespace \`ingress-nginx\`, khớp peer thứ hai. Trước khi có policy, front → db và front → \`1.1.1.1:80\` đều được (\`db-…\`, \`301\`, đo): hết giờ ở đây là do policy, không phải do mạng. \`default-deny\` chặn cả Pod ngoài \`ckad-front\`, không chỉ front: hãy kiểm điều đó bằng một Pod tạm trong \`ckad\` (không policy nào chọn nó): tới api và db đều hết giờ (đo).

**4. API_FQDN (khoảng 1 phút)**

\`\`\`bash
k -n ckad-front exec deploy/front -- cat /etc/resolv.conf
# search ckad-front.svc.cluster.local svc.cluster.local cluster.local
# nameserver 10.96.0.10
# options ndots:5
k -n ckad-front exec deploy/front -- nslookup api.ckad-back | grep Name
# Name:	api.ckad-back.svc.cluster.local
echo API_FQDN=api.ckad-back.svc.cluster.local > ~/drills/d13/answers.env
\`\`\`

Cluster domain ở đây là \`cluster.local\`, đọc được từ dòng \`search\` của \`resolv.conf\` hay từ \`nslookup\` (và là \`clusterDomain\` của kubelet); cluster dùng domain khác thì đáp án khác. \`nslookup\` trong agnhost in thêm \`;; Got recursion not available from 10.96.0.10\` (CoreDNS không đệ quy cho tên trong cluster), bỏ qua được.

Mẹo khi chạy lại: sửa Service bằng \`patch --type json\`, chờ endpoints đủ 2, thử lại curl qua Ingress khi ingress-nginx chưa nạp, và lấy \`API_FQDN\` từ \`nslookup\` trong Pod front.`,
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
Đo trên cka-cp với đúng các lệnh này. \`expose --port 80\` không khai \`--target-port\` thì \`targetPort\` mặc định bằng \`port\`: EndpointSlice ở cổng 80, nơi không ai nghe, nên curl bị từ chối ngay (mã 7). Endpoints có mà vẫn refused là dấu hiệu của \`targetPort\`, không phải selector. \`*\` cuối path trong \`--rule\` cho \`pathType: Prefix\`, nên \`/app/x\` tới \`web\`; \`/other\` không khớp rule nào nên ingress-nginx trả 404 từ backend mặc định. (\`set resources\` sau \`create deploy\` làm Deployment rollout thêm một lần; \`rollout status\` chờ bản cũ xong.) Deployment chỉ có 1 replica: IP thứ hai trong EndpointSlice là Pod cũ còn đang kết thúc sau rollout của \`set resources\`, không phải replica thứ hai. Pod đầu tiên chạy một lúc không có requests/limits cho tới khi \`set resources\` thay nó. Lab không chấm drill này.`,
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
      md: `Trong \`ckad-front\` và \`ckad-back\` có Service \`api\` đã sửa, hai Ingress cùng host, ba NetworkPolicy; \`answers.env\` có \`API_FQDN\`.

Tự kiểm bằng kết nối thật, không chỉ đọc YAML:

- **Service \`api\`**: selector có \`app=api\` chọn đúng hai Pod api và không chọn db, \`port\` 8080, \`targetPort\` tới cổng agnhost đang nghe, EndpointSlice có đúng IP hai Pod ở cổng 8080.
- **Ingress**: \`ingressClassName: nginx\`, host, path, \`pathType: Prefix\`, backend của cả hai; curl thật qua NodePort 30080 với \`Host: shop.ckad.local\`: \`/\` trả \`front-…\`, \`/api\` trả \`api-…\`.
- **NetworkPolicy**: \`default-deny\` chọn mọi Pod, không rule; \`api-from-front\` có peer \`namespaceSelector\` theo \`kubernetes.io/metadata.name\` **cùng chỗ** với \`podSelector\` front (một phần tử \`from\` là AND, hai phần tử tách rời là OR); \`front-egress\` có UDP và TCP 53 tới \`kube-system\` và một peer \`namespaceSelector\` \`ckad-back\` cùng chỗ với \`podSelector\` chọn api, cổng 8080. Rồi thử thật: front → \`api.ckad-back:8080\` theo tên phải được; front → db, front → \`1.1.1.1:80\` và một Pod tạm trong \`ckad\` → api, db phải hết giờ (mã 28) hai lần liền.
- **Đường khác cũng đúng**: \`default-deny\` với \`policyTypes: [Ingress, Egress]\` (gộp hai chiều trong một object, đóng cả đường ra của \`ckad-back\`).
- **\`API_FQDN\`** khớp \`<service>.<namespace>.svc.<cluster domain>\` với cluster domain đọc từ cluster.`,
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
        a: "`db` mở cho mọi nguồn. NetworkPolicy là allow-list cộng dồn, không có rule deny: tổng các policy chọn Pod quyết định, và `allow-all` cho phép tất cả. `default-deny` không \"thắng\" được gì. Đo: một Pod trong `ckad` vẫn tới được api:8080 và db. Front thì vẫn không tới được db vì `front-egress` chặn ở phía đi ra; chỉ một Pod không bị egress giới hạn mới thấy lỗ hổng.",
      },
      {
        q: "`front-egress` chỉ có rule tới `api` cổng 8080. Curl từ front ra gì, và vì sao?",
        a: "`curl: (28) Resolving timed out after 3002 milliseconds` (đo): front không gửi được gói DNS tới CoreDNS (UDP/TCP 53 ở `kube-system`), nên hết giờ ở bước tra tên trước khi chạm tới api. Thêm rule egress UDP và TCP 53 tới namespace `kube-system`. Dùng IP thay tên thì qua được, nhưng đề và app thật đều gọi bằng tên.",
      },
      {
        q: "Trong `api-from-front`, `namespaceSelector` và `podSelector` nằm cùng một phần tử `from`. Nếu tách thành hai phần tử thì ai vào được `api`?",
        a: "Thành OR: mọi Pod của `ckad-front` (phần tử namespaceSelector), **hoặc** Pod `app=front` của chính `ckad-back` (podSelector đứng một mình chọn Pod cùng namespace với policy). Drill 2 đo đúng điều này: bản AND chỉ cho `c2`, bản OR cho cả `c1`, `c2`, `c3`. Đề d13 đòi peer có cả hai selector cùng chỗ.",
      },
    ],
  },
];
