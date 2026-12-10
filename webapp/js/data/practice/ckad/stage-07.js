// Chặng d7 — Mock. Hai buổi mock (kind "mock") dẫn sang đề m1 và m2 ở mocks.js; người học tự chấm trên trang đề.

export const sessions = [
  {
    id: "d16",
    stage: "st-d7",
    kind: "mock",
    title: "Mock 1",
    durationMin: 120,
    domain: null,
    competencies: [],
    requires: ["d15"],
    status: "published",
    pieces: [],
    goals: ["Làm trọn đề m1 (16 câu, 120 phút) trên cluster của bạn, chỉ tra kubernetes.io, theo nhịp phòng thi: ba lượt đọc đề, đổi đúng namespace trong mỗi lệnh, ghi đáp án đúng đường dẫn.","Đạt ít nhất 66% theo điểm bạn tự chấm trên trang đề và biết domain nào kéo điểm xuống.","Chữa bài: đọc lời giải từng câu mất điểm, làm lại câu đó trên chính cluster cho tới khi tự chấm đủ điểm câu đó."],
    skills: [],
    uses: ["ex-imperative-dryrun","ex-context-namespace","ex-docs-lookup","k-triage-order"],
    mindset: `**Phòng thi là bài toán ngân sách: 120 phút, 100 điểm, mỗi câu một giá.** Đề m1 chấm từng phần như đề thật: tạo đúng tên mà sai một trường chỉ mất phần của trường đó, còn câu bỏ trắng là 0. Vì vậy thứ tự làm quan trọng ngang kỹ thuật. m1 có 16 câu theo tỉ lệ của đề CKAD: Application Design and Build 20, Application Deployment 20, Application Observability and Maintenance 15, Application Environment, Configuration and Security 25, Services and Networking 20 điểm. Tổng thời gian mục tiêu của 16 câu là khoảng 93 phút: còn gần 30 phút cho đọc đề, kiểm lại và câu kẹt.

**Ba lượt đọc đề.**

| Lượt | Làm gì | Thời gian |
|---|---|---|
| 1. Đọc lướt | Đọc hết 16 câu, ghi ra giấy: số câu, trọng số, ước lượng phút (≤ 5 / 5–8 / > 8), câu nào phải ghi bằng chứng **trước** khi sửa (q8, q9) | 3–5 phút |
| 2. Câu nhanh | Mọi câu ước ≤ 6 phút, theo thứ tự đề: q2, q7, q12, q14, q4, q5, q6, q10, q11, q13 | ~55 phút |
| 3. Câu dài | q1, q3, q8, q9, q15, q16, mỗi câu trần 1,5 lần ước lượng; quá trần thì ghi số câu, đi tiếp | ~45 phút |
| Cuối | Quay lại câu đã đánh dấu; \`cat\` lại mọi tệp đáp án trong \`/opt/ckad-m1/\` | ~10 phút |

**Mỗi câu một nghi thức.** Đề thật mở đầu mỗi câu bằng một dòng \`kubectl config use-context <cluster>\`: dán nó trước tiên, kể cả khi nghĩ là đang đúng context — làm đúng bài trên sai cluster là 0 điểm. Đề này dùng một cluster, nên nghi thức là \`k config current-context\` và đọc kỹ dòng "Làm việc trên: …" (namespace). Rồi: đọc yêu cầu thành danh sách tiêu chí → làm → **tự kiểm từng tiêu chí** (\`-o yaml\`, \`exec\`, \`curl\`, \`cat /opt/ckad-m1/<tệp>\`). Trong lệnh luôn khai \`-n <namespace>\`, không đổi namespace mặc định của context.

**Đọc đề như đọc spec.** Mỗi danh từ cụ thể (tên, cổng, đường dẫn, "chỉ tên Pod", "không xoá probe") là một tiêu chí chấm. Câu hỏi về trạng thái **lúc sự cố** (q8: image không kéo được, q9: log của lần chạy trước) làm trước khi sửa cùng đối tượng: sửa xong thì bằng chứng đổi. Câu "không được làm X" thường có một lối tắt bị cấm mà tiêu chí chấm riêng.

**Ghi nhớ khối Chuẩn bị là phần dựng đề, không phải việc của bạn trong phòng thi.** Đề thật đã dựng sẵn mọi thứ; ở đây khối Chuẩn bị của mỗi câu thay phần đó. Chạy hết các khối này trước khi bấm giờ (khoảng 10–15 phút, không tính vào 120 phút), để đồng hồ đo đúng phần bạn làm.

Như chạy test suite Java: chạy hết test nhanh trước để biết mình đang ở đâu, test tích hợp chậm để sau — đừng để một test treo chặn cả buổi.`,
    refs: [
      { label: "CKAD Study Guide, chương 1 (Thông tin kỳ thi và tài nguyên học tập)", href: "#/docs/ckadbook-01" },
      { label: "CKAD Study Guide, chương 15 (Troubleshooting)", href: "#/docs/ckadbook-15" },
      { label: "kubectl Quick Reference", href: "https://kubernetes.io/docs/reference/kubectl/quick-reference/" },
      { label: "Sidecar containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/" },
      { label: "Configure a Security Context for a Pod or Container", href: "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/" },
      { label: "Ingress", href: "https://kubernetes.io/docs/concepts/services-networking/ingress/" },
      { label: "Network Policies", href: "https://kubernetes.io/docs/concepts/services-networking/network-policies/" },
    ],
    tasks: [
      { id: "t1", text: `Chuẩn bị (không tính giờ, khoảng 15 phút). Mở trang đề \`#/practice/ckad/mock/m1\` và đọc "Chuẩn bị chung" ở đầu mỗi câu. Cluster của bạn cần: \`kubectl\`, \`helm\`, \`podman\` (q3), metrics-server (q9, \`k top\` chạy được), Ingress controller class \`nginx\` với NodePort 30080 (q15; đổi cổng nếu khác) và CNI có thực thi NetworkPolicy (q16). Đặt \`alias k=kubectl\`, \`export do="--dry-run=client -o yaml"\`, tạo \`/opt/ckad-m1\`, rồi chạy khối **Chuẩn bị** của từng câu cần nó (q1–q16, theo thứ tự). Mở sẵn một tab kubernetes.io/docs. Sẵn sàng thì bấm **Bắt đầu đếm giờ** trên trang đề.` },
      { id: "t2", text: `**Lượt 1 (3–5 phút).** Đọc lướt 16 câu, ghi ra giấy bảng \`câu | trọng số | ước phút | ghi bằng chứng trước khi sửa?\`. Đánh dấu q8 và q9 là câu "lúc sự cố"; q3 cần \`podman\`, q6 cần \`helm\`, q15 và q16 cần Ingress controller và CNI.` },
      { id: "t3", text: `**Lượt 2 (~55 phút).** Làm mọi câu ước ≤ 6 phút theo thứ tự đề. Mỗi câu: \`k config current-context\`, đọc dòng "Làm việc trên", làm, tự kiểm từng tiêu chí, rồi bấm "Đánh dấu để quay lại" nếu còn nghi.` },
      { id: "t4", text: `**Lượt 3 (~45 phút).** Câu nhiều bước và câu sự cố (q1, q3, q8, q9, q15, q16), mỗi câu trần 1,5 lần ước lượng. Kẹt quá trần: ghi số câu, đi tiếp. 10 phút cuối: quay lại câu đã đánh dấu, \`ls -l /opt/ckad-m1/\` và \`cat\` từng tệp đáp án.` },
      { id: "t5", text: "Hết giờ (hay xong sớm): trên trang đề, mở form **Tự chấm**, đối chiếu từng tiêu chí (dòng \"Chấm: …\" trong lời giải của câu) và nhập điểm từng câu: app lưu điểm theo domain và mở lời giải từng câu. Chấm thật thà ngay, trước khi chữa bài. Đạt khi tổng ≥ 66%." },
      { id: "t6", text: `**Tình huống hỏng.** Câu q8 có lối tắt: xoá Pod mới hay \`rollout undo\` mà quên ghi bằng chứng trước, nên tệp đáp án trống hay sai. Và q9: \`logs crasher\` (không \`-p\`) in log của lần chạy hiện tại, có thể rỗng lúc Pod vừa khởi động lại. Tự hỏi: câu nào trong bài làm của bạn mất điểm vì thao tác sai thứ tự (sửa rồi mới ghi) chứ không vì thiếu kiến thức?` },
      { id: "t7", text: `Chữa bài (ngoài 120 phút): với mỗi câu chưa đủ điểm, mở lời giải trên trang đề, làm lại câu đó trên chính cluster, tự chấm lại tới khi đủ. Ghi vào sổ tay \`~/notes/ckad-mock.md\` một mục \`## m1\` (≥ 3 dòng): câu mất điểm, vì sao, thời gian thật so với ước lượng, domain yếu nhất (so điểm theo domain của trang đề với 20/20/15/25/20). Dọn: \`for n in 01 02 04 05 07 08 09 10 11 12 13 14 15 16; do k delete ns ckad-m1-q$n --wait=false; done; helm -n ckad-m1-q06 uninstall web; k delete ns ckad-m1-q06 --wait=false; podman rmi hello:1.0\`.` },
    ],
    hints: [
      "Không biết bắt đầu câu nào: câu có trọng số cao mà ước ≤ 6 phút (q4 7%, q6 7%, q10 7%) đáng làm trước câu 5% dài.",
      `Câu ghi tệp: đề nói "chỉ tên Pod" thì ghi tên trơn, không cột CPU; \`--no-headers | head -1 | awk '{print $1}'\`. Đề nói "chỉ dòng lỗi" thì \`grep\` đúng dòng, không cả log.`,
      `Câu YAML nhiều object (q1, q5, q14, q16): \`k apply -f - <<'EOF'\` một lần, rồi \`describe\`/\`get -o yaml\` kiểm. Cờ thiếu thì \`$do\` rồi sửa tay, đừng gõ từ trang trắng.`,
      `Service không trả lời (q14): hai lỗi che nhau. Sửa selector xong vẫn kiểm \`get ep\` và gọi thật bằng Pod tạm; \`targetPort\` sai chỉ lộ ở lúc gọi.`,
      `Ingress (q15): \`ingressClassName\`, \`host\`, \`pathType\` đều bắt buộc đúng; 404 của nginx là host hay path không khớp, 503 là Service không có endpoint.`,
      `NetworkPolicy (q16): \`ports\` là cổng của Pod đích, không phải cổng Service. Kiểm cả chiều được lẫn chiều bị chặn, và nhớ bị chặn là hết giờ, không phải bị từ chối.`,
    ],
    solution: `Lời giải từng câu nằm trên trang đề (\`#/practice/ckad/mock/m1\`), mở ra khi bạn nhập điểm tự chấm; mỗi lời giải ghi thời gian mục tiêu, lệnh, vì sao và dòng "Chấm: …" với điểm từng tiêu chí.

Trọng số 16 câu (tổng 100): q1 7, q2 6, q3 7, q4 7, q5 6, q6 7, q7 5, q8 5, q9 5, q10 7, q11 6, q12 6, q13 6, q14 6, q15 7, q16 7. Theo domain: design 20 (q1–q3), deployment 20 (q4–q6), observability 15 (q7–q9), environment 25 (q10–q13), networking 20 (q14–q16).

Phân bổ theo ước lượng của từng câu: tổng thời gian mục tiêu 16 câu là 93 phút — còn khoảng 27 phút cho đọc đề, kiểm lại và câu kẹt.`,
    exam: {
      patterns: [
        `**Mỗi câu một context**: đề thật có nhiều cluster, mỗi câu mở bằng \`kubectl config use-context …\` — dán dòng đó trước tiên, mỗi câu, không ngoại lệ.`,
        "**Chấm từng phần**: phần nào làm được là có điểm phần đó. Câu kẹt vẫn làm phần dễ (tạo đúng tên, đúng namespace) rồi đi tiếp.",
        "**Câu \"lúc sự cố\"** (image không kéo được, log lần chạy trước ghi ra tệp) làm trước khi sửa đối tượng đó.",
      ],
      timeTargetMin: 120,
    },
    tips: [
      `Đừng dựng lại đề giữa giờ để "làm sạch" một câu: nó xoá mọi namespace \`ckad-m1-*\` và đáp án trong \`/opt/ckad-m1/\`.`,
      "Tự chấm thật thà ngay sau khi hết giờ, trước khi chữa bài: điểm đó mới là điểm thật của lần làm; điểm sau khi chữa bài chỉ để biết bạn đã hiểu ra chưa.",
      `Tiêu chí "chỉ chứa phần đề yêu cầu" (q8, q9, q12) là chỗ mất điểm ngớ ngẩn nhất: sau khi ghi tệp, \`cat\` nó và so từng chữ với đề.`,
      `Câu nào lỡ làm hỏng namespace (xoá nhầm, apply sai chỗ): \`k delete ns\` rồi chạy lại khối Chuẩn bị của câu đó, rẻ hơn gỡ tay trong giờ thi.`,
    ],
    outcome: {
      md: `Một lần làm trọn đề bấm giờ, có điểm theo domain trong app (bạn tự chấm trên trang đề). Tự kiểm: tổng điểm ≥ 66%, mỗi câu bạn đã đối chiếu từng tiêu chí "Chấm: …" của lời giải, bạn biết domain nào thấp nhất so với tỉ lệ 20/20/15/25/20, và sổ tay \`~/notes/ckad-mock.md\` có mục \`## m1\`.`,
      projectDelta: "Không thêm mảnh project (buổi mock). Kết quả mock đầu tiên lưu trong app theo domain; d17 dùng nó để chọn domain cần ôn.",
    },
    review: [
      {
        q: `Vì sao phải ghi \`q8.txt\` (tên image không kéo được) trước khi sửa Deployment, và \`logs -p\` khác \`logs\` ở chỗ nào?`,
        a: `Sau khi sửa, template Deployment đã đổi nên image hỏng không còn ở đó: bằng chứng của sự cố biến mất cùng với lỗi. \`logs -p\` (\`--previous\`) đọc log của container đã chết ở lần chạy trước; Pod đang chờ khởi động lại (CrashLoopBackOff) chỉ có thứ đó, còn \`logs\` thường in lần chạy hiện tại (có thể rỗng).`,
      },
      {
        q: `\`k top pod --sort-by=cpu\` và \`-l tier=batch\` làm gì, và vì sao \`crasher\` không có trong kết quả?`,
        a: `\`-l tier=batch\` lọc theo nhãn, \`--sort-by=cpu\` xếp giảm dần, nên dòng đầu là Pod ngốn CPU nhất trong nhóm. \`crasher\` không có nhãn \`tier=batch\` nên bị lọc ra: đề tách "Pod tốn CPU" khỏi "Pod hay chết" để kiểm hai kỹ năng khác nhau (số liệu \`top\` và log lần chạy trước).`,
      },
      {
        q: `NetworkPolicy \`db-from-api\` cho phép \`app=api\` vào \`db\` cổng 8080. Vì sao \`ports\` là 8080 mà không phải cổng 80 của Service, và Pod \`other\` thấy gì khi gọi?`,
        a: `Policy lọc gói tin tới **Pod** (sau khi Service đã đổi 80 thành 8080), nên \`ports\` là cổng của Pod đích. Pod \`other\` bị chặn: gói tin bị bỏ nên \`curl\` báo hết giờ (\`Connection timed out\`), không phải \`Connection refused\`.`,
      },
      {
        q: "Bạn còn 15 phút, ba câu chưa làm: q15 (7%, ước 7 phút), q9 (5%, ước 6 phút), q2 (6%, ước 4 phút). Làm theo thứ tự nào?",
        a: `q2 trước (rẻ và chắc: 6% trong 4 phút), rồi q15 (7% trong 7 phút, ~11 phút tổng), và phần dễ của q9 (ghi tên Pod từ \`top\`) nếu còn giờ. Trọng số chia cho thời gian, không phải thứ tự trong đề.`,
      },
    ],
  },
  {
    id: "d17",
    stage: "st-d7",
    kind: "mock",
    title: "Mock 2",
    durationMin: 120,
    domain: null,
    competencies: [],
    requires: ["d16"],
    status: "published",
    pieces: [],
    goals: ["Làm trọn đề m2 (16 câu, 120 phút, khó hơn m1 một bậc, không câu nào lặp lại dạng của m1) theo nhịp phòng thi: lượt đọc lướt phát hiện câu có thứ tự bên trong, đúng namespace trong mỗi lệnh, đáp án đúng đường dẫn.","Đạt ít nhất 75% theo điểm bạn tự chấm trên trang đề: biên an toàn trên ngưỡng đỗ 66% trước khi đặt lịch thi thật; so với Mock 1 theo từng domain.","Chữa bài: mỗi câu mất điểm, đọc lời giải, làm lại trên chính cluster tới khi tự chấm đủ điểm câu đó; ghi các domain còn yếu vào sổ tay để ôn trước ngày thi."],
    skills: [],
    uses: ["ex-imperative-dryrun","ex-context-namespace","ex-docs-lookup","k-triage-order"],
    mindset: `**Mock 2 kiểm thứ mà Mock 1 chưa kiểm: bạn có đọc kỹ rồi mới sửa không.** Nhiều câu không bắt bạn tạo từ đầu mà đưa một thứ đã có lỗi: manifest dùng API đã gỡ (q7), rollout kẹt vì probe sai (q8), app bị liveness giết (q9), Pod bị từ chối bởi Pod Security (q10) hay LimitRange (q13). Cách đọc lỗi quyết định thời gian: một thông báo admission liệt kê **mọi** vi phạm trong một lần, người đọc kỹ sửa cả bốn rồi áp lại một lần; người đọc lướt sửa từng lỗi và áp bốn lần.

**Lượt đọc lướt, bản m2.** Ngoài bảng \`câu | trọng số | ước phút | ghi bằng chứng trước khi sửa?\` của Mock 1, thêm một cột: **câu này có thứ tự bên trong không**. Bốn câu m2 phạt làm sai thứ tự:

| Câu | Thứ tự bắt buộc | Vì sao |
|---|---|---|
| q5 | kiểm \`app-green\` Ready **rồi** đổi selector Service | đổi trước khi sẵn sàng thì traffic tới Pod chưa có |
| q6 | \`upgrade\` lên 6.17.0 **rồi** \`rollback\` về revision 1 **rồi** ghi \`history\` | \`history\` sau rollback mới có đủ ba revision |
| q8 | ghi dòng \`Readiness probe failed\` **rồi** sửa cổng | sửa xong thì event mới không còn chứng cứ lỗi |
| q10 | gắn nhãn \`enforce=restricted\` **rồi** áp manifest | áp trước thì Pod được nhận và không có lỗi để đọc |

**Tín hiệu và nghĩa của chúng.**

| Tín hiệu | Nghĩa là | Câu |
|---|---|---|
| \`no matches for kind … in version …\` | cluster không còn phục vụ apiVersion đó | q7 |
| Pod \`Running 0/1\`, \`Readiness probe failed\` | probe sai, app khoẻ | q8 |
| \`RESTARTS\` tăng đều, \`Liveness probe failed\` | app khởi động chậm hơn ngân sách liveness | q9 |
| \`violates PodSecurity "restricted:latest"\` | thiếu các trường bảo mật bắt buộc | q10 |
| \`maximum cpu usage per Container is …\` | LimitRange chặn lúc admission | q13 |
| \`curl\` hết giờ nhưng tên phân giải được | NetworkPolicy chặn kết nối, không chặn DNS | q16 |

**Kiểm bằng data plane, không bằng status.** Ingress có ADDRESS chưa có nghĩa nginx đã nạp route (q15); NetworkPolicy tạo xong chưa có nghĩa CNI đã chặn (q16); Service có selector chưa có nghĩa có endpoint (q5, q14). Mỗi câu mạng kết thúc bằng một \`curl\` thật cả chiều được lẫn chiều bị chặn.

Như sự cố production với Spring: khi một thông báo lỗi liệt kê nhiều vi phạm, đừng sửa từng cái theo thứ tự xuất hiện; đọc hết, sửa tất cả, rồi thử lại một lần.`,
    refs: [
      { label: "CKAD Study Guide, chương 1 (Thông tin kỳ thi và tài nguyên học tập)", href: "#/docs/ckadbook-01" },
      { label: "CKAD Study Guide, chương 15 (Troubleshooting)", href: "#/docs/ckadbook-15" },
      { label: "Pod Security Standards", href: "https://kubernetes.io/docs/concepts/security/pod-security-standards/" },
      { label: "Pod Security Admission", href: "https://kubernetes.io/docs/concepts/security/pod-security-admission/" },
      { label: "Limit Ranges", href: "https://kubernetes.io/docs/concepts/policy/limit-range/" },
      { label: "Configure Liveness, Readiness and Startup Probes", href: "https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/" },
      { label: "Declarative management with Kustomize", href: "https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/" },
    ],
    tasks: [
      { id: "t1", text: `Chuẩn bị (không tính giờ, khoảng 15 phút). Mở trang đề \`#/practice/ckad/mock/m2\` và đọc "Chuẩn bị chung" ở đầu mỗi câu. Cluster cần: \`kubectl\`, \`helm\`, StorageClass \`local-path\` (q1; dùng tên lớp khác nếu cluster đặt khác), Ingress controller class \`nginx\` với NodePort 30080 (q15), CNI có thực thi NetworkPolicy và CoreDNS trong \`kube-system\` (q16). Plugin \`kubectl convert\` là tuỳ chọn (q7 làm tay được). Đặt \`alias k=kubectl\`, \`export do="--dry-run=client -o yaml"\`, tạo \`/opt/ckad-m2\`, rồi chạy khối **Chuẩn bị** của từng câu cần nó. Mở sẵn một tab kubernetes.io/docs. Sẵn sàng thì bấm **Bắt đầu đếm giờ** trên trang đề.` },
      { id: "t2", text: `**Lượt 1 (3–5 phút).** Đọc lướt 16 câu, ghi ra giấy bảng \`câu | trọng số | ước phút | bằng chứng trước khi sửa? | thứ tự bên trong?\`. Đánh dấu: q8 (ghi trước khi sửa), q5, q6, q10 (thứ tự bên trong), q7, q13 (đọc lỗi rồi sửa một lần).` },
      { id: "t3", text: `**Lượt 2 (~50 phút).** Mọi câu ước ≤ 6 phút theo thứ tự đề: q2, q5, q7, q8, q9, q11, q12, q13, q14. Mỗi câu: \`k config current-context\`, đọc dòng "Làm việc trên", làm, tự kiểm từng tiêu chí, đánh dấu nếu còn nghi.` },
      { id: "t4", text: `**Lượt 3 (~50 phút).** Câu dài (q1, q3, q4, q6, q10, q15, q16), mỗi câu trần 1,5 lần ước lượng. Kẹt quá trần: ghi số câu, đi tiếp. 10 phút cuối: quay lại câu đã đánh dấu, \`ls -l /opt/ckad-m2/\` và \`cat\` từng tệp đáp án (q5, q6, q8, q11, q12, q13, q14).` },
      { id: "t5", text: "Hết giờ (hay xong sớm): trên trang đề, mở form **Tự chấm**, đối chiếu từng tiêu chí (dòng \"Chấm: …\" trong lời giải của câu) và nhập điểm từng câu. Chấm thật thà ngay, trước khi chữa bài. Đạt khi tổng ≥ 75%. So điểm theo domain với Mock 1." },
      { id: "t6", text: `**Tình huống hỏng.** Hai câu có lối tắt thường gặp: q9 tăng \`initialDelaySeconds\` của liveness thay vì thêm \`startupProbe\` (app sống, nhưng đề đòi \`startupProbe\` và mất điểm tiêu chí đó); q13 sửa LimitRange cho rộng ra thay vì sửa manifest (đề cấm đổi LimitRange). Tự hỏi: câu nào của bạn "xanh" mà vẫn mất điểm vì đã chọn lối tắt?` },
      { id: "t7", text: `Chữa bài (ngoài 120 phút): với mỗi câu chưa đủ điểm, mở lời giải trên trang đề, làm lại câu đó trên chính cluster, tự chấm lại tới khi đủ. Ghi vào sổ tay \`~/notes/ckad-mock.md\` một mục \`## m2\` (≥ 3 dòng): câu mất điểm, vì sao, thời gian thật so với ước lượng, domain yếu nhất so với m1 và với tỉ lệ 20/20/15/25/20. Domain nào còn dưới 75% thì ôn lại buổi tương ứng (design d01–d04, deployment d05–d07, observability d08–d09, environment d10–d12, networking d13) rồi mới đặt lịch thi. Dọn: \`for n in 01 02 03 04 05 07 08 09 10 11 12 13 16; do k delete ns ckad-m2-q$n --wait=false; done; helm -n ckad-m2-q06 uninstall web; k delete ns ckad-m2-q06 ckad-m2-q14a ckad-m2-q14b ckad-m2-q15a ckad-m2-q15b --wait=false\`.` },
    ],
    hints: [
      "Câu có lỗi sẵn (q7, q8, q9, q10, q13): chạy lệnh làm hỏng trước, **đọc nguyên văn lỗi**, rồi mới sửa. Thông báo lỗi chỉ ra trường cần đổi.",
      `Admission nhiều lỗi (q10, q13): sửa tất cả vi phạm trong một lần áp, không từng lỗi một. \`describe limitrange\` cho \`Max\`/\`Min\` ngay.`,
      `Helm (q6): \`helm upgrade\` không giữ \`--set\` cũ; dùng \`--reset-then-reuse-values\` (hay \`-f\` cộng \`--set\` rõ ràng), vì khi đổi phiên bản chart \`--reuse-values\` mang theo giá trị đã tính của chart cũ và mất mặc định mới; \`helm rollback\` tạo revision mới chứ không xoá revision 2. \`helm history\` ghi cuối cùng.`,
      `Kustomize (q4): \`k kustomize overlay/\` trước \`apply -k\`; tên object sau \`namePrefix\` là \`prod-web\`, ConfigMap sinh ra có hậu tố băm.`,
      `Probe (q8, q9): \`describe pod\` ở mục Events cho dòng \`probe failed\` kèm cổng/lệnh; \`startupProbe\` chặn liveness cho tới khi thành công, ngân sách khởi động là \`periodSeconds × failureThreshold\`.`,
      `DNS chéo namespace (q14): \`<svc>.<ns>.svc.<cluster-domain>\`; tên miền cụm đọc ở dòng \`search\` của \`/etc/resolv.conf\` trong Pod.`,
      `NetworkPolicy egress (q16): thiếu rule DNS thì hỏng ở bước phân giải tên, không ở bước kết nối; chọn \`kube-system\` bằng nhãn \`kubernetes.io/metadata.name\`.`,
    ],
    solution: `Lời giải từng câu nằm trên trang đề (\`#/practice/ckad/mock/m2\`), mở ra khi bạn nhập điểm tự chấm; mỗi lời giải ghi thời gian mục tiêu, lệnh, vì sao và dòng "Chấm: …" với điểm từng tiêu chí.

Trọng số 16 câu (tổng 100): q1 7, q2 6, q3 7, q4 7, q5 6, q6 7, q7 5, q8 5, q9 5, q10 7, q11 6, q12 6, q13 6, q14 6, q15 7, q16 7. Theo domain: design 20 (q1–q3), deployment 20 (q4–q6), observability 15 (q7–q9), environment 25 (q10–q13), networking 20 (q14–q16).

Phân bổ theo ước lượng của từng câu: tổng thời gian mục tiêu 16 câu là 101 phút — còn khoảng 19 phút cho đọc đề, kiểm lại và câu kẹt. m2 chặt hơn m1 (93 phút) vì nhiều câu đọc rồi sửa.`,
    exam: {
      patterns: [
        `**Mỗi câu một context**: đề thật có nhiều cluster, mỗi câu mở bằng \`kubectl config use-context …\` — dán dòng đó trước tiên, mỗi câu, không ngoại lệ.`,
        "**Chấm từng phần**: phần nào làm được là có điểm phần đó. Câu kẹt vẫn làm phần dễ rồi đi tiếp.",
        "**Đọc lỗi trước khi sửa**: lỗi admission và lỗi probe liệt kê đủ thứ cần đổi; câu \"ghi lỗi ra tệp\" làm trước khi sửa.",
      ],
      timeTargetMin: 120,
    },
    tips: [
      `Chạy lệnh làm hỏng trước (q7 \`apply\` bản cũ, q10 \`apply\` trước khi sửa) cho bạn thông báo lỗi nguyên văn: đó là bản đồ của chỗ cần sửa, rẻ hơn đoán.`,
      `Tiêu chí "chỉ chứa phần đề yêu cầu" (q5, q11, q14) là chỗ mất điểm ngớ ngẩn nhất: sau khi ghi tệp, \`cat\` nó và so từng chữ với đề.`,
      `Đừng dựng lại đề giữa giờ để "làm sạch" một câu: nó xoá mọi namespace \`ckad-m2-*\` và đáp án trong \`/opt/ckad-m2/\`.`,
      "Đủ điểm m2 (≥ 75%) hai lần liên tiếp, ở hai ngày khác nhau, là dấu hiệu tốt hơn một lần đạt cao: một lần đạt có thể là may mắn trong đề.",
    ],
    outcome: {
      md: `Một lần làm trọn đề m2 bấm giờ, có điểm theo domain trong app. Tự kiểm: tổng điểm ≥ 75%, mỗi câu bạn đã đối chiếu từng tiêu chí "Chấm: …", bạn biết domain nào thấp nhất so với m1 và với 20/20/15/25/20, và sổ tay \`~/notes/ckad-mock.md\` có mục \`## m2\` kèm danh sách buổi cần ôn lại.

Đây là buổi cuối của chương trình CKAD. Nếu cần ôn thêm kiến thức nền Kubernetes, chương trình CKA (\`#/practice/cka\`) vẫn còn nguyên: nhiều buổi CKAD mượn nội dung từ đó.`,
      projectDelta: "Không thêm mảnh project (buổi mock cuối). Bạn có hai điểm mock theo domain trong app để quyết định đặt lịch thi thật.",
    },
    review: [
      {
        q: `Thông báo admission của LimitRange liệt kê hai vi phạm (\`maximum cpu\` và \`minimum memory\`). Vì sao sửa cả hai trước khi áp lại, và vì sao không được sửa LimitRange?`,
        a: "Admission trả **mọi** vi phạm trong một lần, nên sửa từng cái thì mất một vòng áp cho mỗi lỗi. LimitRange là chính sách của namespace do quản trị đặt: đề đòi manifest của bạn tuân theo, nên nới LimitRange cho Pod qua là làm sai chiều (và đổi thứ không thuộc về bạn).",
      },
      {
        q: `Pod \`slow\` bị liveness giết vì khởi động mất 40 giây. Vì sao \`startupProbe\` đúng hơn việc tăng \`initialDelaySeconds\` của liveness?`,
        a: `\`initialDelaySeconds\` là một độ trễ cố định cho **mọi** lần khởi động, kể cả khi app lên nhanh, và chỉ trì hoãn liveness. \`startupProbe\` kiểm liên tục với ngân sách \`periodSeconds × failureThreshold\` và chỉ khi nó thành công mới bật liveness: app lên nhanh thì liveness bật sớm, app chậm vẫn được chờ tới hết ngân sách.`,
      },
      {
        q: `Sau \`helm upgrade\` lên 6.17.0 rồi \`helm rollback web 1\`, \`helm history\` có mấy revision, và release đang ở chart nào?`,
        a: `Ba revision: 1 (6.16.0), 2 (6.17.0), 3 (rollback về nội dung của revision 1, chart 6.16.0). Rollback không xoá revision 2 mà tạo revision mới; vì thế \`history\` lấy sau rollback mới có đủ ba dòng, và Deployment về lại số replica của revision 1.`,
      },
      {
        q: `Hai Ingress ở hai namespace cùng host \`m2.local\`, path \`/a\` và \`/b\`. Vì sao cần hai Ingress, và \`curl\` tới \`/a\` đi qua những bước nào?`,
        a: `Ingress chỉ tham chiếu Service cùng namespace nên mỗi namespace có Ingress riêng; controller gộp cả hai theo host và path vào một cấu hình. \`curl -H 'Host: m2.local' http://<node>:30080/a\` tới NodePort của controller, nginx khớp host + path \`/a\` và chuyển tới Service \`app\` của \`ckad-m2-q15a\`, rồi tới một Pod \`app-a-…\`.`,
      },
    ],
  },
];
