// Chặng 10 — Mock. Hai buổi là trang mỏng dẫn sang đề mock tương ứng (spec mục
// 12): kind "mock", 120 phút, không dạy kỹ năng mới, ngoài domain đề thi.

export const sessions = [
  {
    id: "s52",
    stage: "st10",
    kind: "mock",
    title: "Mock 1",
    durationMin: 120,
    domain: null,
    competencies: [],
    requires: ["s51"],
    status: "published",
    pieces: [],
    goals: [
      "Làm trọn đề m1 (16 câu, 120 phút) trên cluster lab, chỉ tra kubernetes.io, theo nhịp phòng thi: ba lượt đọc đề, `k config current-context` trước mỗi câu, ghi đáp án đúng đường dẫn.",
      "Đạt ít nhất 66% theo điểm bạn tự chấm trên trang đề và biết domain nào kéo điểm xuống.",
      "Chữa bài: đọc lời giải từng câu mất điểm, làm lại câu đó trên chính cluster cho tới khi tự chấm đủ điểm câu đó.",
    ],
    skills: [],
    uses: ["k-exam-triage", "k-use-context", "k-answer-to-file"],
    mindset: `**Phòng thi là bài toán ngân sách: 120 phút, 100 điểm, mỗi câu một giá.** Đề m1 chấm từng phần như đề thật: tạo đúng tên mà sai một trường chỉ mất phần của trường đó, còn câu bỏ trắng là 0. Vì vậy thứ tự làm quan trọng ngang kỹ thuật.

**Ba lượt đọc đề.**

| Lượt | Làm gì | Thời gian |
|---|---|---|
| 1. Đọc lướt | Đọc hết 16 câu, ghi ra giấy: số câu, trọng số, ước lượng phút (≤ 5 / 5–8 / > 8), câu nào "lúc sự cố" phải làm trước khi sửa | 3–5 phút |
| 2. Câu nhanh | Mọi câu ước ≤ 5 phút, theo thứ tự đề: ghi tệp, RBAC, rollout, PV/PVC, Helm, etcd snapshot | ~45 phút |
| 3. Câu dài | Câu sự cố và câu nhiều bước, mỗi câu trần 1,5 lần ước lượng; quá trần thì ghi số câu, đi tiếp | ~55 phút |
| Cuối | Quay lại câu đã đánh dấu; \`cat\` lại mọi tệp đáp án | ~10 phút |

**Mỗi câu một nghi thức.** Đề thật mở đầu mỗi câu bằng một dòng \`kubectl config use-context <cluster>\`: dán nó trước tiên, kể cả khi nghĩ là đang đúng context — làm đúng bài trên sai cluster là 0 điểm. Lab có một cluster nên nghi thức ở đây là \`k config current-context\` và đọc kỹ dòng "Làm việc trên: …" (namespace, node). Rồi: đọc yêu cầu thành danh sách tiêu chí → làm → **tự kiểm từng tiêu chí** (\`k get … -o yaml\`, \`k auth can-i\`, \`curl\`, \`cat\` tệp) → mới sang câu sau.

**Đọc đề như đọc spec.** Mỗi danh từ cụ thể (tên, cổng, đường dẫn, "chỉ tên Pod", "không xoá probe") là một tiêu chí chấm. Câu hỏi về trạng thái **lúc sự cố** (log, Event, Pod không Ready) làm trước khi sửa cùng đối tượng: sửa xong bằng chứng đổi. Câu "không được làm X" thường có một lối tắt bị cấm (xoá readinessProbe, gắn ClusterRole \`edit\`, chép binary, chèn cờ) mà score.sh chấm riêng.

Như chạy test suite Java: chạy hết test nhanh trước để biết mình đang ở đâu, test tích hợp chậm để sau — đừng để một test treo chặn cả buổi.`,
    refs: [
      { label: "Bài lộ trình CKA: Tuần 9 — Mock bấm giờ 2 tiếng", href: "#/roadmap/cka/cka-w9-2" },
      { label: "Bài lộ trình CKA: Tuần 9 — Chỉ tiêu tốc độ bài trọng điểm", href: "#/roadmap/cka/cka-w9-4" },
      { label: "CKA Cheat Sheet", href: "#/docs/cka-cheat-sheet" },
      { label: "CKA Study Guide, chương 1 — Kỳ thi CKA", href: "#/docs/ckabook-01" },
      { label: "kubectl Quick Reference", href: "https://kubernetes.io/docs/reference/kubectl/quick-reference/" },
      { label: "Sidecar containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/" },
      { label: "Gateway API — HTTPRoute", href: "https://kubernetes.io/docs/concepts/services-networking/gateway/" },
      { label: "Customizing DNS Service (CoreDNS)", href: "https://kubernetes.io/docs/tasks/administer-cluster/dns-custom-nameservers/" },
    ],
    tasks: [
      { id: "t1", text: "Chuẩn bị như phòng thi (≤ 2 phút): trên control plane (`cka-cp`) đặt `alias k=kubectl`, `export do=\"--dry-run=client -o yaml\"`, mở sẵn một tab kubernetes.io/docs. Đề giả định cluster 3 node ở trạng thái cuối s51 (kubeadm, có app shop). Câu nào cần đồ dựng sẵn (namespace, object, tệp, sự cố) thì tự mang khối **Chuẩn bị** của riêng nó: chạy khối đó trước khi đọc đề, rồi làm. Thư mục đáp án `/opt/m1/` do khối Chuẩn bị hoặc chính bạn tạo. Mở trang đề `#/practice/cka/mock/m1`, bấm **Bắt đầu đếm giờ**." },
      { id: "t2", text: "**Lượt 1 (3–5 phút).** Đọc lướt 16 câu, ghi ra giấy bảng `câu | trọng số | ước phút | làm trước khi sửa?`. Đánh dấu q4 (log, top) và q16 (reason của Event) là câu \"lúc sự cố\"; q12 làm trên node `cka-w1`." },
      { id: "t3", text: "**Lượt 2 (~45 phút).** Làm mọi câu ước ≤ 5 phút theo thứ tự đề. Mỗi câu: `k config current-context`, đọc dòng \"Làm việc trên\", làm, tự kiểm từng tiêu chí (`-o yaml`, `auth can-i`, `curl`, `cat /opt/m1/<tệp>`), rồi bấm \"Đánh dấu để quay lại\" nếu còn nghi." },
      { id: "t4", text: "**Lượt 3 (~55 phút).** Câu sự cố và câu nhiều bước (q8, q9, q12, q14, q16…), mỗi câu trần 1,5 lần ước lượng. Kẹt quá trần: ghi số câu, đi tiếp. 10 phút cuối: quay lại câu đã đánh dấu, `ls -l /opt/m1/` và `cat` từng tệp đáp án." },
      { id: "t5", text: "Hết giờ (hay xong sớm): trên trang đề, mở form **Tự chấm**, đối chiếu từng tiêu chí (dòng \"Chấm: …\" trong lời giải của câu) và nhập điểm từng câu: app lưu điểm theo domain và mở lời giải từng câu. Muốn biết câu nào mất điểm vì sao: so từng tiêu chí của câu đó với kết quả thật trên cluster." },
      { id: "t6", text: "**Tình huống hỏng.** Câu q12 có lối tắt: sửa xong `config.yaml` của kubelet nhưng chưa restart, hay restart mà Pod `dns-probe` vẫn là Pod cũ — node vẫn Ready, chỉ Pod MỚI mới nhận cấu hình, nên tiêu chí \"Pod mới nhận đúng nameserver\" vẫn mất điểm dù bạn \"đã sửa tệp\". Đọc `k get --raw /api/v1/nodes/cka-w1/proxy/configz` (cấu hình kubelet ĐANG chạy) và `cat /etc/resolv.conf` trong Pod mới, sửa cho tới khi cả hai đúng." },
      { id: "t7", text: "Chữa bài (ngoài 120 phút): với mỗi câu chưa đủ điểm, mở lời giải trên trang đề, làm lại câu đó trên chính cluster, tự chấm lại tới khi đủ. Ghi vào sổ tay `~/notes/runbook.md` một mục `## s52` (≥ 3 dòng): câu mất điểm, vì sao, thời gian thật so với ước lượng, domain yếu nhất. Dọn hai Pod ngốn CPU của q4: `k -n m1-q4 delete pod -l 'app in (cache,burner)'` (để chúng chạy thì câu đo CPU của Mock 2 lệch)." },
    ],
    hints: [
      "Không biết bắt đầu câu nào: câu có trọng số cao mà ước ≤ 5 phút (q4 8%, q6 7%) đáng làm trước câu 5% dài.",
      "Câu ghi tệp: đề nói \"chỉ tên Pod\" thì không ghi `<ns>/<pod>`, không ghi cả dòng của `top`. `awk '{print $1}'` sau `--no-headers`.",
      "RBAC: `k create role` gán cùng một bộ verb cho mọi `--resource`; đề đòi hai bộ verb khác nhau thì viết YAML hai rule. Kiểm bằng `k auth can-i … --as=system:serviceaccount:<ns>:<sa>` cả chiều \"được\" lẫn \"không được\".",
      "HPA `<unknown>`: `k describe hpa` → `missing request for cpu`. HPA tính phần trăm trên requests.",
      "PVC Pending: `k describe pvc` — `WaitForFirstConsumer` là bình thường tới khi có Pod; PVC không ghi `storageClassName` thì nhận lớp mặc định và không bao giờ khớp PV tĩnh.",
      "Service không trả lời: `k get endpointslice -l kubernetes.io/service-name=<svc>`. Rỗng thì Pod chưa Ready hay selector lệch; có địa chỉ mà vẫn lỗi thì `targetPort`.",
      "HTTPRoute: `k get httproute <tên> -o yaml` phần `status.parents[].conditions` — `Accepted` (gắn được listener) và `ResolvedRefs` (backend có thật) là hai câu hỏi khác nhau.",
      "Pod cùng spec chạy được ở node này mà hỏng ở node kia: so `cat /etc/resolv.conf`, image có trên node chưa, `k describe node` — thứ khác nhau nằm ở node, không ở Pod.",
    ],
    solution: `Lời giải từng câu nằm trên trang đề (\`#/practice/cka/mock/m1\`), mở ra khi bạn nhập điểm tự chấm; mỗi lời giải ghi thời gian mục tiêu, lệnh, vì sao và dòng "Chấm: …" với điểm từng tiêu chí.

Trọng số 16 câu (tổng 100): q1 6, q2 5, q3 5, q4 8, q5 7, q6 7, q7 5, q8 7, q9 7, q10 6, q11 5, q12 8, q13 5, q14 6, q15 6, q16 7. Theo domain: architecture 25, workloads 15, storage 10, troubleshooting 30, networking 20.

Phân bổ theo ước lượng của từng câu: tổng thời gian mục tiêu 16 câu là 90 phút — còn ~30 phút cho đọc đề, kiểm lại và câu kẹt.`,
    exam: {
      timeTargetMin: 120,
      patterns: [
        "**Mỗi câu một context**: đề thật có 4–6 cluster, mỗi câu mở bằng `kubectl config use-context …` — dán dòng đó trước tiên, mỗi câu, không ngoại lệ.",
        "**Chấm từng phần**: phần nào làm được là có điểm phần đó. Câu kẹt vẫn làm phần dễ (tạo đối tượng đúng tên, đúng namespace) rồi đi tiếp.",
        "**Câu \"lúc sự cố\"** (log, Event, Pod không Ready ghi ra tệp) làm trước khi sửa đối tượng đó.",
      ],
    },
    tips: [
      "Đừng dựng lại đề giữa giờ để \"làm sạch\" một câu: nó xoá cả 16 câu và mọi tệp trong `/opt/m1/`.",
      "Tự chấm thật thà ngay sau khi hết giờ, trước khi chữa bài: điểm đó mới là điểm thật của lần làm; điểm sau khi chữa bài chỉ để biết bạn đã hiểu ra chưa.",
      "Thứ m1 để lại (namespace `m1-*`, StorageClass `m1-fast`, PV `m1-*`, dòng `legacy.m1.lab` trong Corefile) không ảnh hưởng Mock 2. Bỏ dở q12 (kubelet `cka-w1` còn `clusterDNS` sai) hay q14 (Corefile làm DNS hỏng) cũng không chặn s53; muốn sửa ngay thì làm theo lời giải của q12 và q14.",
      "Câu nào lỡ làm hỏng cluster (sửa nhầm `etcd.yaml`, xoá nhầm namespace `shop`): khôi phục bằng cách bạn đã học (etcd ở s43–s45, shop từ release Helm ở s37) rồi làm tiếp — rẻ hơn gỡ tay trong giờ thi.",
    ],
    outcome: {
      md: "Một lần làm trọn đề bấm giờ, có điểm theo domain trong app (bạn tự chấm trên trang đề). Tự kiểm: tổng điểm ≥ 66%, mỗi câu bạn đã đối chiếu từng tiêu chí \"Chấm: …\" của lời giải; q12 đủ điểm (kubelet `cka-w1` chạy với `clusterDNS` đúng, `config.yaml` như bản kubeadm, Pod `dns-probe` mới Ready); ba node Ready, control plane và shop trải hai worker vẫn khoẻ.",
      projectDelta: "Không thêm mảnh project (buổi mock). Cluster giữ mốc `st9-done` cộng đồ của đề m1; kết quả mock đầu tiên lưu trong app theo domain.",
    },
    review: [
      { q: "Vì sao đề bắt ghi số revision của `VERSION=v1` **trước** khi rollback, và vì sao `rollout undo` trần không đủ?", a: "`rollout undo` không đối số quay về revision liền trước (v2). `--to-revision=N` mới về đúng v1, và sau rollback bản v1 được đánh số revision mới nhất: số cũ biến mất khỏi `rollout history`, nên ghi sau thì không còn gì để đọc." },
      { q: "Pod `dns-probe` trên cka-w1 không phân giải được tên, Pod cùng spec trên cka-w2 thì được, CoreDNS khoẻ. Bạn khoanh vùng thế nào trong 2 phút?", a: "Cùng spec, khác node → lỗi ở node. `cat /etc/resolv.conf` trong hai Pod: nameserver khác nhau. Nameserver do kubelet của node ghi từ `clusterDNS` trong `/var/lib/kubelet/config.yaml`, nên so tệp đó với `k -n kube-system get svc kube-dns`. Sửa, restart kubelet (nó chỉ đọc tệp lúc khởi động), tạo lại Pod (Pod cũ giữ resolv.conf cũ)." },
      { q: "NetworkPolicy chỉ cho `app=client` vào `api`: vì sao thêm `namespaceSelector: {}` vào cùng phần tử `from` là sai, dù client vẫn gọi được?", a: "Trong một phần tử `from`, `namespaceSelector` và `podSelector` cùng lúc nghĩa là \"Pod khớp nhãn ở các namespace khớp selector\"; `{}` khớp mọi namespace, nên Pod `app=client` ở `m1-q14` cũng vào được. Chỉ `podSelector` thì giới hạn trong namespace của policy. Thử cả chiều bị chặn, không chỉ chiều được." },
      { q: "Bạn còn 15 phút, ba câu chưa làm: q15 (6%, ước 6 phút), q9 (7%, ước 7 phút, đã làm được Service), q2 (5%, ước 4 phút). Làm theo thứ tự nào?", a: "q2 rồi q15 (rẻ, chắc điểm: 11% trong ~10 phút), rồi phần còn lại của q9 (HTTPRoute) nếu còn giờ — q9 đã có 3/7 từ Service, phần route là phần rủi ro nhất. Trọng số chia thời gian, không phải thứ tự trong đề." },
      { q: "Vì sao m1 không có câu \"node NotReady\" như s48, dù đó là câu sự cố node kinh điển?", a: "Đo trên lab: worker NotReady quá 300 giây thì Pod bị đuổi sang worker còn lại; metrics-server (system-cluster-critical) preempt `postgres-0` trên cka-w2 vì thiếu bộ nhớ, shop mất cơ sở dữ liệu cho tới khi gỡ tay. Đề thật mỗi câu một cluster riêng nên không có hiệu ứng dây chuyền đó; lab một cluster thì câu node phải hỏng mà node vẫn Ready. NotReady đã luyện ở s09 và s48." },
    ],
  },
  {
    id: "s53",
    stage: "st10",
    kind: "mock",
    title: "Mock 2",
    durationMin: 120,
    domain: null,
    competencies: [],
    requires: ["s52"],
    status: "published",
    pieces: [],
    goals: [
      "Làm trọn đề m2 (16 câu, 120 phút, khó hơn m1 một bậc, không câu nào lặp lại dạng của m1) theo nhịp phòng thi: lượt đọc lướt phát hiện câu chặn các câu khác, `k config current-context` trước mỗi câu, đáp án đúng đường dẫn.",
      "Đạt ít nhất 75% theo điểm bạn tự chấm trên trang đề: biên an toàn trên ngưỡng đỗ 66% trước khi đặt lịch thi thật; so với Mock 1 theo từng domain.",
      "Chữa bài: mỗi câu mất điểm, đọc lời giải, làm lại trên chính cluster tới khi tự chấm đủ điểm câu đó; ghi các domain còn yếu vào sổ tay để ôn trước ngày thi.",
    ],
    skills: [],
    uses: ["k-exam-triage", "k-use-context", "k-answer-to-file", "k-etcd-member-list", "k-etcd-restore", "k-kustomization-yaml",
      "k-priorityclass", "k-default-sc", "k-pv-release", "k-headless-svc", "k-netpol-dns-egress", "k-job-from-cronjob", "k-oomkilled",
      "k-limitrange-yaml", "k-kubeadm-token", "k-crictl-images", "k-endpointslice", "k-gateway-httproute"],
    mindset: `**Mock 2 kiểm thứ mà Mock 1 chưa kiểm: bạn có nhận ra câu chặn cả đề không.** Đề thật mỗi câu một cluster nên một sự cố không lan. Lab có một cluster: câu q1 làm kube-scheduler ngừng xếp lịch, và mọi câu cần Pod **mới** (rollout, PVC chờ Pod, Job, StatefulSet) đứng \`Pending\` theo. Người đọc lướt cả đề sẽ thấy "Pod Pending không có Event" ở q1 và hiểu vì sao làm q1 trước; người đi thẳng từ q2 sẽ mất 20 phút gỡ những câu không hỏng.

**Lượt đọc lướt, bản m2.** Ngoài bảng \`câu | trọng số | ước phút | lúc sự cố?\` của Mock 1, thêm một cột: **câu này có làm hỏng thứ dùng chung không** (control plane, DNS, StorageClass mặc định, node). Câu như vậy làm trước, rồi kiểm cả cluster (\`k get pod -A | grep -v Running\`) trước khi sang câu sau.

| Tín hiệu | Nghĩa là | Câu |
|---|---|---|
| Pod \`Pending\`, **không** Event | scheduler không làm việc (Pod scheduler vẫn có thể Running) | q1 |
| Pod \`Pending\`, \`FailedScheduling\` | scheduler làm việc, không node nào hợp | — |
| \`ErrImageNeverPull\` | image không có trên node, policy cấm kéo | q16 |
| Exit 137, RESTARTS tăng | bị SIGKILL — thường là OOM | q7 |
| Service không trả lời, Pod Ready | EndpointSlice: selector hay \`targetPort\` | q11 |
| PVC Pending mãi với PV tĩnh | lớp, cỡ, hay \`claimRef\` cũ (PV Released) | q12 |

**Câu có thứ tự bên trong.** Bốn câu m2 phạt làm sai thứ tự: đổi StorageClass mặc định **trước** khi tạo PVC (q4), có LimitRange **trước** khi tạo lại Pod (q3), đọc exit code và log \`--previous\` **trước** khi sửa (q7), đọc reason **trước** khi nạp image (q16). Viết thứ tự ra giấy ở lượt 1.

**Kiểm bằng data plane, không bằng status.** HTTPRoute \`Accepted\` chưa có nghĩa nginx đã nạp route; NetworkPolicy tạo xong chưa có nghĩa Calico đã chặn; Service có selector chưa có nghĩa có endpoint. Mỗi câu mạng kết thúc bằng một \`curl\`/\`wget\` thật cả chiều được lẫn chiều bị chặn.

Như sự cố production với Spring: khi một nửa endpoint cùng lỗi, đừng mở từng controller — tìm thứ chúng dùng chung (connection pool, DNS, config server) trước.`,
    refs: [
      { label: "Bài lộ trình CKA: Tuần 9 — Mock bấm giờ 2 tiếng", href: "#/roadmap/cka/cka-w9-2" },
      { label: "Bài lộ trình CKA: Tuần 9 — Chỉ tiêu tốc độ bài trọng điểm", href: "#/roadmap/cka/cka-w9-4" },
      { label: "CKA Cheat Sheet", href: "#/docs/cka-cheat-sheet" },
      { label: "CKA Study Guide, chương 1 — Kỳ thi CKA", href: "#/docs/ckabook-01" },
      { label: "Leader election của thành phần control plane (Lease)", href: "https://kubernetes.io/docs/concepts/architecture/leases/" },
      { label: "Pod Priority and Preemption", href: "https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/" },
      { label: "Resource Quotas", href: "https://kubernetes.io/docs/concepts/policy/resource-quotas/" },
      { label: "Operating etcd clusters — restoring", href: "https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/" },
      { label: "Declarative management with Kustomize", href: "https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/" },
      { label: "Gateway API — HTTPRoute", href: "https://kubernetes.io/docs/concepts/services-networking/gateway/" },
    ],
    tasks: [
      { id: "t1", text: "Chuẩn bị như phòng thi (≤ 2 phút): trên control plane (`cka-cp`) đặt `alias k=kubectl`, `export do=\"--dry-run=client -o yaml\"`, một tab kubernetes.io/docs. Đề giả định cluster ở trạng thái cuối s52 (lõi khoẻ: ba node, control plane, shop trải hai worker). Câu nào cần đồ dựng sẵn thì tự mang khối **Chuẩn bị** của riêng nó: chạy khối đó trước khi đọc đề, rồi làm. Thư mục đáp án `/opt/m2/` do khối Chuẩn bị hoặc chính bạn tạo. Mở trang đề `#/practice/cka/mock/m2`, bấm **Bắt đầu đếm giờ**." },
      { id: "t2", text: "**Lượt 1 (3–5 phút).** Đọc lướt 16 câu, ghi bảng `câu | trọng số | ước phút | lúc sự cố? | phá thứ dùng chung?`. Đánh dấu: q1 (control plane, làm trước), q7 và q16 (đọc trước khi sửa), q3 và q4 (thứ tự bên trong câu), q16 làm trên `cka-w2`." },
      { id: "t3", text: "**q1 trước tiên (~8 phút).** Pod `nightly` Pending không Event: đọc log của `kube-scheduler-cka-cp`, sửa manifest (sao lưu ngoài `manifests/`), chờ Pod scheduler giữ lease `kube-system/kube-scheduler`. Kiểm cả cluster: `k get pod -A | grep -v -E 'Running|Completed'` — chỉ còn Pod của các câu khác." },
      { id: "t4", text: "**Lượt 2 (~40 phút).** Mọi câu ước ≤ 6 phút theo thứ tự đề: q13, q15, q4, q11, q8, q16, q6, q3, q12. Mỗi câu: `k config current-context`, đọc dòng \"Làm việc trên\", làm, tự kiểm từng tiêu chí, đánh dấu nếu còn nghi." },
      { id: "t5", text: "**Lượt 3 (~50 phút).** Câu dài: q2 (CSR + kubeconfig), q5 (egress), q7, q9 (HTTPRoute), q10 (Kustomize), q14 (headless + NodePort). Câu mạng kết thúc bằng `curl`/`wget` thật cả chiều được lẫn chiều bị chặn. 10 phút cuối: `ls -l /opt/m2/`, `cat` từng tệp đáp án." },
      { id: "t6", text: "**Tình huống hỏng.** Ở q1, thay vì sửa manifest, tạo namespace `kube-sytem`: scheduler giành được lease ở namespace sai và Pod `nightly` chạy. Khi tự chấm, q1 chỉ còn điểm tên cờ (tiêu chí \"không lách bằng namespace\" mất). Xoá namespace đó, sửa manifest đúng cách, tự chấm lại tới khi q1 8/8." },
      { id: "t7", text: "Hết giờ: trên trang đề, mở form **Tự chấm**, đối chiếu từng tiêu chí \"Chấm: …\" của lời giải và nhập điểm từng câu. So với Mock 1 theo từng domain trong app." },
      { id: "t8", text: "Chữa bài (ngoài 120 phút): mỗi câu chưa đủ điểm, mở lời giải, làm lại trên cluster, tự chấm lại tới khi đủ. Ghi vào `~/notes/runbook.md` mục `## s53` (≥ 3 dòng): domain yếu nhất qua hai đề, câu mất điểm vì đọc sai đề, kế hoạch ôn trước ngày thi." },
    ],
    hints: [
      "Pod Pending mà `describe` không có Event: hỏi \"ai lẽ ra phải ghi Event?\" — scheduler. `k -n kube-system logs kube-scheduler-cka-cp`, `k -n kube-system get lease`.",
      "Sửa static pod: sửa đúng tệp trong `/etc/kubernetes/manifests/`, đừng để bản sao `.bak` trong thư mục đó (kubelet đọc mọi tệp ở đó). Chờ ~20 giây cho kubelet thấy tệp đổi.",
      "Egress NetworkPolicy: `namespaceSelector` và `podSelector` trong **cùng một** phần tử `to` là phép AND; hai phần tử riêng là OR. Quên DNS (UDP/TCP 53 tới kube-dns) thì gọi theo tên chết, theo IP vẫn chạy.",
      "`kubectl set resources` không có `-c <container>` sửa mọi container của Pod.",
      "PVC mới không gắn được vào PV `Released`: `k get pv <pv> -o jsonpath='{.spec.claimRef}'` — gỡ `claimRef`, không xoá PV.",
      "`ctr` mặc định dùng namespace `default` của containerd; kubelet dùng `k8s.io`. Kiểm bằng `crictl images` — nó thấy đúng như kubelet.",
      "Kustomize: `k kustomize <overlay>` xem trước trước khi `apply -k`; ConfigMap từ generator mang hậu tố hash và tham chiếu trong Deployment tự đổi theo.",
      "Token bootstrap: `kubeadm token create --ttl 2h --description … --print-join-command` in sẵn cả lệnh join; `kubeadm token list` cột DESCRIPTION để tìm token cần xoá.",
    ],
    solution: `Lời giải từng câu nằm trên trang đề (\`#/practice/cka/mock/m2\`), mở ra khi bạn nhập điểm tự chấm; mỗi lời giải ghi thời gian mục tiêu, lệnh, vì sao và dòng "Chấm: …" với điểm từng tiêu chí.

Trọng số 16 câu (tổng 100): q1 8, q2 6, q3 5, q4 5, q5 7, q6 7, q7 8, q8 5, q9 7, q10 6, q11 7, q12 5, q13 5, q14 6, q15 6, q16 7. Theo domain: troubleshooting 30, architecture 25, workloads 15, storage 10, networking 20.

Một lượt "đúng tên, sai spec" trên cả 16 câu (mỗi câu một lối tắt: cờ kèm giá trị, binding cho user, hai lớp mặc định, policy mở cả namespace, revision của etcd đang chạy, \`set resources\` không \`-c\`, bỏ rule header, đổi image…) chỉ được khoảng 70/100: dưới ngưỡng 75% của buổi. Tổng thời gian mục tiêu 16 câu là 96 phút — còn ~24 phút cho đọc đề, kiểm lại và câu kẹt.`,
    exam: {
      timeTargetMin: 120,
      patterns: [
        "**Câu chặn cả đề**: đề thật không có (mỗi câu một cluster), nhưng một câu control plane trong đề thật vẫn chặn **chính nó**: sửa xong phải thấy thành phần làm việc (Pod mới được xếp lịch, lease mới), không chỉ thấy Pod Running.",
        "**Thứ tự trong một câu**: đề viết \"trước khi sửa\", \"không ghi storageClassName\", \"Pod phải nhận mặc định\" là đang chấm thứ tự — làm ngược thì phải xoá tạo lại, tốn gấp đôi.",
        "**Kiểm bằng request thật**: câu Service/Gateway/NetworkPolicy chấm bằng curl thật; `status` đẹp mà curl lỗi là 0 phần đó.",
      ],
    },
    tips: [
      "Token của q15 hết hạn sau 2 giờ kể từ lúc bạn tạo nó (tokencleaner xoá), và tiêu chí token của q15 không còn kiểm được từ đó. Hãy tự chấm q15 trong vòng 2 giờ sau khi làm xong, nếu không điểm có thể tụt dưới 75% dù bạn làm đúng.",
      "Đừng dựng lại đề giữa giờ để \"làm sạch\" một câu: nó xoá cả 16 câu, mọi tệp trong `/opt/m2/` và đưa StorageClass mặc định về `local-path`.",
      "Câu q12 của m1 (kubelet `cka-w1`) hay q14 (Corefile) còn hỏng thì sửa trước Mock 2 theo lời giải của m1 (Corefile trước nếu DNS đang hỏng, rồi kubelet `cka-w1`, rồi tạo lại Pod ngoài `m1-*` còn giữ nameserver sai); không xoá gì của `m1-*`.",
      "Câu nào lỡ làm hỏng cluster (sửa nhầm `etcd.yaml`, xoá nhầm namespace `shop`): khôi phục bằng cách bạn đã học (etcd ở s43–s45, shop từ release Helm ở s37) rồi làm tiếp — rẻ hơn gỡ tay trong giờ thi.",
      "Hai đề đều ≥ 75% và không domain nào dưới 60%: sẵn sàng đặt lịch. Domain nào dưới 60% ở cả hai đề: làm lại các buổi của chặng đó (bản đồ chặng ở trang chương trình) trước khi thi.",
    ],
    outcome: {
      md: "Lần làm trọn đề thứ hai, có điểm theo domain trong app để so với Mock 1 (bạn tự chấm trên trang đề). Tự kiểm: tổng điểm ≥ 75%, mỗi câu đã đối chiếu từng tiêu chí \"Chấm: …\" của lời giải; q1 đủ 8/8 (manifest kube-scheduler như bản kubeadm, Pod scheduler giữ lease `kube-system/kube-scheduler`, Pod `nightly` được xếp lịch, không lách bằng namespace); ba node Ready, control plane và shop trải hai worker vẫn khoẻ.",
      projectDelta: "Không thêm mảnh project (buổi mock). Cluster giữ trạng thái cuối s52 cộng đồ của đề m2; kết quả mock thứ hai lưu trong app theo domain, cạnh Mock 1.",
    },
    review: [
      { q: "Pod `kube-scheduler-cka-cp` Running và Ready, vậy mà không Pod mới nào được xếp lịch. Vì sao có thể như vậy, và bạn chứng minh scheduler đã thật sự làm việc lại bằng gì?", a: "Scheduler chạy leader election: chỉ bản giữ Lease `kube-system/kube-scheduler` mới xếp lịch; không giành được lease (namespace của lock gõ sai, không tồn tại) thì nó chờ mãi mà healthz/readyz vẫn ok. Bằng chứng làm việc là Lease có `holderIdentity` cka-cp và `renewTime` mới, Pod `Pending` có `nodeName` và Event `Scheduled` — không phải trạng thái Pod của scheduler." },
      { q: "Vì sao tạo namespace `kube-sytem` làm Pod chạy lại mà vẫn là lời giải sai?", a: "Nó che triệu chứng: scheduler giữ lease ở namespace lạ, manifest vẫn khác bản kubeadm; lần nâng cấp `kubeadm upgrade` hay ai xoá namespace rác đó là cluster lại ngừng xếp lịch. Sửa tận gốc là sửa cờ trong manifest; namespace lách còn làm hai bản scheduler (nếu sau này có HA) giành hai lease khác nhau và xếp lịch đôi." },
      { q: "Egress của fetcher: viết `- namespaceSelector: {...m2-q5-db}` và `- podSelector: {app: store}` thành hai phần tử `to` khác nhau thì chuyện gì xảy ra?", a: "Hai phần tử là OR: \"mọi Pod trong m2-q5-db\" hoặc \"Pod app=store trong chính m2-q5\". Pod `cache` ở m2-q5-db lọt qua. Phải gộp vào cùng một phần tử (AND). Và đừng quên một rule DNS tới kube-dns, không thì gọi theo tên chết." },
      { q: "PV `Retain` bị xoá PVC: dữ liệu ở đâu, PV ở trạng thái gì, và cách đúng để PVC mới dùng lại dữ liệu?", a: "Dữ liệu còn nguyên trên đĩa (hostPath/đĩa thật); PV chuyển `Released` và vẫn giữ `claimRef` (uid của PVC cũ), nên không PVC nào khác gắn được. Gỡ `claimRef` (`kubectl patch pv … --type json -p '[{\"op\":\"remove\",\"path\":\"/spec/claimRef\"}]'`) → `Available` → PVC mới (cùng lớp, cỡ ≤, `volumeName` nếu muốn chắc) Bound. Xoá PV tạo lại cũng được với hostPath nhưng mất metadata và dễ nhầm đường dẫn." },
      { q: "Mock 1 và Mock 2 đều có câu etcd. Một câu chụp snapshot, một câu khôi phục thử vào thư mục mới. Vì sao khôi phục thử là kỹ năng riêng?", a: "Bản sao lưu chưa từng khôi phục là bản sao lưu chưa được kiểm. `etcdutl snapshot restore … --data-dir <thư mục mới>` dựng data-dir mà không đụng etcd đang chạy; `snapshot status` trên `member/snap/db` cho cùng revision với tệp sao lưu là bằng chứng tệp dùng được. Chỉ đổi `--data-dir`/hostPath trong `etcd.yaml` khi thật sự muốn quay lại thời điểm đó." },
    ],
  },
];
