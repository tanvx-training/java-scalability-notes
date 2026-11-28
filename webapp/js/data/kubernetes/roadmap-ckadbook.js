// Lộ trình NƯỚC RÚT ôn thi CKAD — bám cuốn CKAD Study Guide (ấn bản 2).
//
// Nguồn: bản dịch tiếng Việt "Certified Kubernetes Application Developer (CKAD)
// Study Guide", ấn bản 2 — Benjamin Muschko, O'Reilly. Thư mục nguồn: sources/kubernetes/ckad-study-guide/
// Sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0.
//
// ĐỊNH VỊ: track này chạy SAU khi học xong giáo trình CKAD (#/roadmap/ckad).
// Nó là vòng ôn thứ hai, KHÔNG dạy lại từ đầu — mỗi mục ưu tiên phần
// "Những điểm cốt yếu cho kỳ thi" của chương, và giao bài tập mẫu cuối chương.
//
// Mỗi mục là KẾ HOẠCH ĐỌC trỏ vào sách, không chép lại nội dung sách.
// Đề bài "Bài tập mẫu" KHÔNG được chép sang đây — chỉ trỏ tới chương.
// GIỮ NGUYÊN id (cd-w<N> / cd-w<N>-<M>) — tiến độ localStorage lưu theo id này.
// Tiền tố là cd-, KHÔNG phải w (đã thuộc track chứng chỉ CKAD).

export const ckadbookWeeks = [
  {
    id: "cd-w1",
    week: "Tuần 1",
    title: "Luật chơi phòng thi, kiến trúc, `kubectl` và container image",
    goal: "Nói lại được năm domain của đề cương CKAD cùng trọng số, biến việc chuyển context/namespace thành phản xạ, và tự đi trọn vòng build → chạy → tag → lưu một container image mà không tra lệnh.",
    practice: "Chương 1–3 không có bài tập mẫu. Làm **Bài tập mẫu** cuối chương 4, đối chiếu [Phụ lục A](#/docs/ckadbook-A). Cần Docker Engine (hoặc công cụ tương đương) trên máy bạn — bấm giờ 8 phút/bài, vì đề CKAD chỉ có 2 giờ và cần đạt 66% để đậu.",
    resources: [
      { label: "CKAD Book 01 — Thông tin về kỳ thi và tài nguyên học tập", href: "#/docs/ckadbook-01" },
      { label: "CKAD Book 02 — Tổng quan nhanh về Kubernetes", href: "#/docs/ckadbook-02" },
      { label: "CKAD Book 03 — Tương tác với Kubernetes", href: "#/docs/ckadbook-03" },
      { label: "CKAD Book 04 — Containers", href: "#/docs/ckadbook-04" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — kubectl Quick Reference", href: "https://kubernetes.io/docs/reference/kubectl/quick-reference/" },
    ],
    items: [
      {
        id: "cd-w1-1",
        text: "Đề cương chấm điểm, môi trường thi và mẹo dòng lệnh",
        lesson: `**Mục tiêu.** Nói lại chính xác năm domain của đề cương CKAD kèm trọng số, nắm luật hai giờ/66%, và gõ được cặp lệnh chuyển context + namespace trong dưới 20 giây — việc bạn sẽ làm trước mỗi câu hỏi trong phòng thi.

**Đọc.** [CKAD Book 01](#/docs/ckadbook-01) §"Chương trình thi" — khớp lại năm con số (20% Design and Build, 20% Deployment, 15% Observability and Maintenance, 25% Environment/Configuration/Security, 20% Services and Networking). Rồi §"Tài liệu" (những trang được phép mở: kubernetes.io/docs, blog Kubernetes, tài liệu Helm), §"Môi trường thi và các mẹo" (PSI, giám thị qua video, voucher cho hai lần thi), §"Quản lý thời gian" (làm câu dễ trước, đánh dấu câu bỏ qua vào notepad tích hợp, quay lại ở lượt hai), và §"Mẹo và thủ thuật với command line" với bốn mục con: §"Thiết lập context và namespace", §"Sử dụng alias cho kubectl", §"Sử dụng auto-completion cho lệnh kubectl", §"Thuộc lòng tên viết tắt của resource".

**Bẫy.** Bắt tay giải câu hỏi khi chưa chuyển context và namespace. Mỗi câu chỉ rõ cluster phải dùng và thường yêu cầu một namespace khác \`default\` — sách dặn thiết lập hai thứ này là việc đầu tiên, nếu không bạn làm đúng nhưng sai chỗ. Bẫy thứ hai: copy YAML từ trang tài liệu rồi apply ngay — thụt lề có thể bị mất khi dán, bạn phải tự chỉnh lại. Bẫy thứ ba: luyện trên một phiên bản Kubernetes tuỳ ý. Sách viết theo 1.28 và nhắc môi trường thi được nâng lên minor mới nhất trong khoảng bốn đến tám tuần sau mỗi bản phát hành — hãy xem release notes. Cuối cùng, điểm thành phần (partial credit) chỉ là phỏng đoán của tác giả, Linux Foundation không công bố cách chấm.

**Tự kiểm tra.** Không mở sách: viết hai lệnh \`kubectl config\` để làm việc trên context \`k8s-c2\` với namespace \`mars\` cho mọi lệnh sau đó. Domain nào có trọng số cao nhất, và lệnh nào liệt kê tên viết tắt của mọi resource?`,
      },
      {
        id: "cd-w1-2",
        text: "Kiến trúc cluster: control plane và các thành phần chung của node",
        lesson: `**Mục tiêu.** Vẽ lại sơ đồ cluster trong hai phút — node control plane với bốn thành phần, các thành phần chạy trên mọi node — và chỉ ra đúng thành phần chịu trách nhiệm khi đề bài mô tả một triệu chứng (Pod chưa được gán node, object không tiến về trạng thái mong muốn, mất dữ liệu trạng thái cluster).

**Đọc.** [CKAD Book 02](#/docs/ckadbook-02) §"Kiến trúc tổng quan" (control plane node và worker node, cluster production thường có từ ba control plane node), §"Các thành phần của control plane node" (API server, scheduler, controller manager, etcd) và §"Các thành phần chung của node" (kubelet, kube proxy, container runtime). Lướt §"Các tính năng" để gắn mô hình declarative với vòng lặp đối soát mà chương 3 sẽ dùng. Đọc kèm [CKAD Book 01](#/docs/ckadbook-01) §"Kỹ năng của thí sinh": CKAD không bắt bạn dựng cluster từ đầu — chỉ cần hiểu kiến trúc đủ để lý giải hành vi.

**Bẫy.** Nghĩ node control plane bắt buộc phải có container runtime. Sách nói cài được nhưng không cần, vì control plane thường không chạy workload. Bẫy thứ hai: tưởng kubelet chỉ có trên worker — nó chạy trên mọi node, chỉ là có ý nghĩa nhất ở worker. Bẫy thứ ba: quên rằng kube proxy là một phần của cách Kubernetes hiện thực Service — khi tới chương Service, đây là thành phần bạn cần nhớ ra.

**Tự kiểm tra.** Kể tên bốn thành phần của control plane node và ba thành phần chung của mọi node, không nhìn sách. Thành phần nào gán Pod mới vào một worker node? Lệnh \`kubectl\` nào, và cột nào trong output, cho biết container runtime đang chạy trên từng node (gợi ý: ghi chú ở đầu [CKAD Book 04](#/docs/ckadbook-04))?`,
      },
      {
        id: "cd-w1-3",
        text: "`kubectl` ở tốc độ phòng thi: imperative, declarative và cách kết hợp",
        lesson: `**Mục tiêu.** Với mỗi yêu cầu đề bài, chọn trong năm giây cách nhanh nhất — lệnh imperative, manifest declarative, hay sinh YAML bằng \`--dry-run=client\` rồi sửa — và gõ trọn lệnh đó mà không dừng lại tra cú pháp.

**Đọc.** [CKAD Book 03](#/docs/ckadbook-03) §"Primitive và object của API" (năm phần của một object: API version, kind, metadata, spec, status; lệnh \`kubectl api-versions\`), §"Sử dụng kubectl" (cú pháp \`kubectl [command] [TYPE] [NAME] [flags]\`, tên object khác UID), rồi §"Quản lý object theo cách imperative" (\`run\`/\`create\`, \`edit\`, \`patch -p\`, \`delete --now\`), §"Quản lý object theo cách declarative" (\`apply -f\` với một file, một thư mục, \`-R\` cho cây thư mục, hoặc URL; annotation \`kubectl.kubernetes.io/last-applied-configuration\`), §"Cách tiếp cận kết hợp" và §"Nên sử dụng cách tiếp cận nào?".

**Bẫy.** Ngồi chờ \`kubectl delete\` xoá êm (grace period mặc định 30 giây). Trong phòng thi, tác động lên người dùng cuối không quan trọng — thêm \`--now\` để xoá ngay. Bẫy thứ hai: xoá object bằng \`apply --prune -l\`. Sách nói làm được nhưng khuyến nghị \`kubectl delete -f\` trỏ tới chính file cấu hình. Bẫy thứ ba: cố nhồi mọi thứ vào cờ dòng lệnh. Không phải tuỳ chọn nào cũng có cờ — khi đó dùng cách kết hợp thay vì viết YAML từ số không. Bẫy cuối: thấy \`status: {}\` trong YAML rồi nghĩ object bị lỗi — nó chỉ có nghĩa object chưa được hiện thực hoá.

**Tự kiểm tra.** Viết lệnh sinh file \`pod.yaml\` cho Pod \`frontend\` chạy \`nginx:1.25.1\` với port 80 mà không tạo object thật. Lệnh nào tạo mọi object từ cây thư mục \`web-app/\`, kể cả thư mục con? Khi chạy \`kubectl edit\`, biến môi trường nào quyết định trình soạn thảo được mở?`,
      },
      {
        id: "cd-w1-4",
        text: "Định nghĩa, build và chỉnh sửa container image",
        lesson: `**Mục tiêu.** Trong dưới 10 phút và không tra tài liệu: sửa một Dockerfile có sẵn, build image với tag mới, chạy container có chuyển tiếp port, đọc log, mở shell vào container, gắn tag kèm tiền tố registry, rồi lưu image ra file tar và nạp lại — đúng mục tiêu "Define, build, and modify container images" của đề cương.

**Đọc.** [CKAD Book 04](#/docs/ckadbook-04) §"Thuật ngữ về Container" (container file, image, container, registry), §"Viết Dockerfile" (năm chỉ thị trong ví dụ: \`FROM\`, \`WORKDIR\`, \`COPY\`, \`ENTRYPOINT\`, \`EXPOSE\`), §"Build container image" (\`docker build -t\` và thư mục context), §"Chạy container" (\`-d\`, \`-p\`), §"Liệt kê container", §"Tương tác với container" (\`docker logs\`, \`docker exec -it\`), §"Publish container image" (\`tag\`, \`login\`, \`push\`), §"Lưu và nạp container image". Chốt bằng §"Những điểm cốt yếu cho kỳ thi" — luyện quy trình tách biệt khỏi Kubernetes, và thử thêm containerd hoặc Podman.

**Bẫy.** Quên đối số cuối của \`docker build\` — thư mục context (thường là \`.\`) chứa Dockerfile và mọi file cần đưa vào image. Bẫy thứ hai: tưởng \`docker tag\` tạo bản sao image. Nó chỉ thêm một định danh trỏ vào cùng image — \`docker images\` cho thấy cùng IMAGE ID và cùng kích thước. Bẫy thứ ba: push lên registry mà chưa gắn tag có tiền tố username/hostname — phần lớn registry đòi tiền tố đó. Bẫy thứ tư: \`docker container ls\` không hiện container đã kết thúc; cần thêm \`-a\`. Và nhớ \`WORKDIR\` quyết định thư mục thực thi cho \`RUN\`, \`CMD\`, \`ADD\`, \`COPY\`, \`ENTRYPOINT\` phía sau nó.

**Tự kiểm tra.** Viết lệnh lưu image \`myapp:2.0.0\` vào file \`myapp.tar\` và lệnh nạp lại image từ file đó, đúng tên cờ. Cờ nào của \`docker run\` chạy container ở chế độ nền, và cờ nào chuyển tiếp port 8080 của máy bạn vào port 8080 của container?`,
      },
    ],
  },
  {
    id: "cd-w2",
    week: "Tuần 2",
    title: "Pod, namespace, Job/CronJob, Volume và multi-container Pod",
    goal: "Tạo, điều tra và sửa Pod trong đúng namespace bằng lệnh imperative, rồi viết được manifest có Job song song, PersistentVolumeClaim, và init container/sidecar dùng chung Volume.",
    practice: "Làm **Bài tập mẫu** cuối chương 5–8, đối chiếu [Phụ lục A](#/docs/ckadbook-A). Bấm giờ 8 phút/bài. Bài cuối chương 6 có một bước bắt bạn tra tài liệu Kubernetes — tập tìm bằng ô tìm kiếm của kubernetes.io thay vì duyệt menu, như sách gợi ý ở chương 1.",
    resources: [
      { label: "CKAD Book 05 — Pods và Namespaces", href: "#/docs/ckadbook-05" },
      { label: "CKAD Book 06 — Jobs và CronJobs", href: "#/docs/ckadbook-06" },
      { label: "CKAD Book 07 — Volumes", href: "#/docs/ckadbook-07" },
      { label: "CKAD Book 08 — Multi-Container Pods", href: "#/docs/ckadbook-08" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — Init Containers", href: "https://kubernetes.io/docs/concepts/workloads/pods/init-containers/" },
    ],
    items: [
      {
        id: "cd-w2-1",
        text: "Pod và namespace: tạo, điều tra, cấu hình, xoá",
        lesson: `**Mục tiêu.** Tạo một Pod có image, port, biến môi trường và label chỉ bằng một lệnh \`kubectl run\`, rồi điều tra nó bằng \`describe\`/\`logs\`/\`exec\` và một Pod tạm thời gọi tới IP của nó — toàn bộ trong dưới 5 phút, trong đúng namespace đề bài chỉ định.

**Đọc.** [CKAD Book 05](#/docs/ckadbook-05) §"Những điểm cốt yếu cho kỳ thi" trước tiên. Sau đó §"Tạo Pod" (Bảng 5-1: \`--image\`, \`--port\`, \`--rm\`, \`--env\`, \`--labels\`), §"Các giai đoạn trong vòng đời của Pod" (Bảng 5-2), §"Hiển thị chi tiết Pod" (ghép \`describe\` với \`grep\`), §"Truy cập logs của Pod" (\`-f\`, \`-p\`), §"Thực thi lệnh trong container" (vai trò của \`--\`), §"Tạo Pod tạm thời", §"Sử dụng địa chỉ IP của Pod để giao tiếp mạng", §"Định nghĩa command với argument", và §"Thiết lập Namespace ưu tiên".

**Bẫy.** Đọc \`kubectl logs\` của một container vừa khởi động lại và tưởng mất dấu lỗi — lệnh mặc định chỉ hiện log của container hiện tại, thêm \`-p\` để xem container trước đó. Bẫy thứ hai: lẫn giai đoạn vòng đời của Pod (\`Pending\`, \`Running\`, \`Succeeded\`, \`Failed\`, \`Unknown\`) với trạng thái container (\`Waiting\`, \`Running\`, \`Terminated\`). Bẫy thứ ba: \`command\` ghi đè \`ENTRYPOINT\`, \`args\` thay \`CMD\` — và khi bạn truyền lệnh sau \`--\` cho \`kubectl run\`, nó được sinh thành \`args\`. Bẫy thứ tư: dựa vào IP của Pod cho giao tiếp lâu dài; IP đổi mỗi lần Pod khởi động lại. Và xoá một namespace sẽ xoá dây chuyền mọi object bên trong.

**Tự kiểm tra.** Viết lệnh tạo Pod tạm thời \`busybox:1.36.1\` chạy \`wget\` tới \`10.244.0.5:80\` và tự xoá khi xong, đủ các cờ. Lệnh nào xem log của lần chạy trước của container trong Pod \`api\`? Lệnh nào kiểm tra namespace đang được đặt cố định cho context hiện tại?`,
      },
      {
        id: "cd-w2-2",
        text: "Job và CronJob: chế độ vận hành, restart policy, lịch sử",
        lesson: `**Mục tiêu.** Tạo Job và CronJob bằng lệnh imperative, rồi chỉnh được \`completions\`, \`parallelism\`, \`backoffLimit\` và giới hạn lịch sử trong manifest — mỗi object dưới 4 phút — và dự đoán trước sẽ có bao nhiêu Pod xuất hiện.

**Đọc.** [CKAD Book 06](#/docs/ckadbook-06) §"Những điểm cốt yếu cho kỳ thi" (ba chế độ vận hành của Job). Sau đó §"Tạo và kiểm tra Job" (\`kubectl create job\`, Pod mang tên Job làm tiền tố), §"Các loại vận hành của Job" (Bảng 6-1 — tổ hợp \`spec.completions\`/\`spec.parallelism\`), §"Hành vi khởi động lại" cùng hai mục con §"Khởi động lại container khi thất bại" và §"Khởi chạy Pod mới khi thất bại", §"Tạo và kiểm tra CronJob" (\`kubectl create cronjob --schedule\`), và §"Cấu hình lịch sử Job được giữ lại".

**Bẫy.** Để mặc định restart policy cho Job. Pod mặc định là \`Always\`, nhưng Job chỉ chấp nhận \`OnFailure\` hoặc \`Never\` — và hai giá trị này khác nhau: \`OnFailure\` chạy lại container, \`Never\` khởi chạy một Pod mới mỗi lần thất bại. Bẫy thứ hai: chờ Job và Pod tự biến mất khi xong. Chúng được giữ lại để bạn đọc log, trừ khi đặt \`spec.ttlSecondsAfterFinished\`. Bẫy thứ ba: quên rằng \`spec.backoffLimit\` mặc định là 6, và CronJob mặc định giữ ba Job thành công cùng một Job thất bại gần nhất.

**Tự kiểm tra.** Hai thuộc tính nào điều khiển số Job thành công và thất bại mà CronJob giữ lại, đúng tên đầy đủ dưới \`spec\`? Một Job đặt \`completions: 5\` và \`parallelism: 2\` — cần bao nhiêu Pod kết thúc thành công thì Job mới hoàn thành? Viết lệnh \`kubectl create cronjob\` chạy mỗi phút với image \`nginx:1.25.1\` và một lệnh shell \`date\`.`,
      },
      {
        id: "cd-w2-3",
        text: "Volume: emptyDir, PersistentVolume, PVC và storage class",
        lesson: `**Mục tiêu.** Từ con số không, đi trọn chuỗi PersistentVolume tĩnh → PersistentVolumeClaim → Pod mount PVC trong dưới 8 phút, và xác minh được binding lẫn việc mount bằng lệnh — đồng thời viết một \`emptyDir\` dùng chung cho hai container mà không mở tài liệu.

**Đọc.** [CKAD Book 07](#/docs/ckadbook-07) §"Những điểm cốt yếu cho kỳ thi" trước. Sau đó §"Các loại Volume" (Bảng 7-1), §"Ephemeral Volume" (hai bước \`spec.volumes[]\` + \`spec.containers[].volumeMounts[]\`, ghép theo tên), §"Static provisioning so với dynamic provisioning", §"Tạo PersistentVolume", §"Các tùy chọn cấu hình cho PersistentVolume" (volume mode, bốn access mode RWO/ROX/RWX/RWOP, reclaim policy), §"Tạo PersistentVolumeClaim", §"Mount PersistentVolumeClaim trong Pod", §"Storage Class" và §"Sử dụng storage class".

**Bẫy.** Tìm lệnh \`kubectl create\` cho PersistentVolume — không có; PV chỉ tạo được từ manifest, storage class cũng vậy. Bẫy thứ hai: bỏ trống \`spec.storageClassName\` khi muốn static provisioning. Sách dặn đặt chuỗi rỗng \`""\` để không bị gán storage class mặc định. Bẫy thứ ba: chờ thông báo lỗi khi storage class không provision được PV — Kubernetes không báo lỗi hay cảnh báo gì cả. Bẫy thứ tư: binding PV–PVC là một-một, PV đã được claim thì không gì khác bind vào được nữa. Thêm: \`hostPath\` chỉ dùng cho cluster một node, \`Recycle\` đã bị deprecated, và cột \`VOLUMEMODE\` chỉ hiện khi thêm \`-o wide\`.

**Tự kiểm tra.** Lệnh nào, và trường nào trong output, cho biết PVC \`db-pvc\` đang được Pod nào mount? Viết lệnh \`kubectl get\` dùng \`-o jsonpath\` để in reclaim policy của PV \`db-pv\`. Reclaim policy mặc định của một PV tạo tĩnh là gì?`,
      },
      {
        id: "cd-w2-4",
        text: "Multi-container Pod: init container, sidecar, adapter, ambassador",
        lesson: `**Mục tiêu.** Viết một Pod có init container và sidecar dùng chung một \`emptyDir\` trong dưới 8 phút, rồi nhắm đúng từng container khi đọc log hoặc mở shell — và gọi đúng tên pattern khi đề bài chỉ mô tả hành vi.

**Đọc.** [CKAD Book 08](#/docs/ckadbook-08) §"Những điểm cốt yếu cho kỳ thi" trước. Sau đó §"Làm việc với nhiều container trong một Pod" (khi nào nên, và nguyên tắc một microservice mỗi Pod), §"Init Container" (\`spec.initContainers\`, chạy tuần tự trước container chính, trạng thái \`Init:0/1\`, \`kubectl logs -c\`), §"Sidecar Pattern" (kèm ghi chú về sidecar container chính thức từ Kubernetes 1.29), §"Adapter Pattern" và §"Ambassador Pattern" (các container trong cùng Pod nói chuyện qua \`localhost\`).

**Bẫy.** Viết logic init container không idempotent. Nếu một init container lỗi, cả Pod khởi động lại và mọi init container chạy lại từ đầu theo thứ tự. Bẫy thứ hai: thêm probe cho init container — chúng dùng gần hết thuộc tính của container thường, nhưng không được định nghĩa probe. Bẫy thứ ba: chạy \`logs\` hoặc \`exec\` trên Pod nhiều container mà quên \`--container\`/\`-c\`. Bẫy thứ tư: nghĩ thứ tự khai báo trong manifest quyết định init container chạy trước — chúng luôn chạy trước container chính bất kể vị trí. Và đề thi dùng Kubernetes 1.29 trở lên có thể hỏi tới sidecar container chính thức.

**Tự kiểm tra.** Cột STATUS hiển thị \`Init:1/2\` nghĩa là gì? Viết lệnh lấy log của init container \`migrate\` trong Pod \`shop\`, và lệnh mở shell vào container \`sidecar\` của cùng Pod đó. Pattern nào biến đổi output của ứng dụng sang định dạng hệ thống khác cần, và pattern nào làm proxy tới dịch vụ bên ngoài?`,
      },
    ],
  },
  {
    id: "cd-w3",
    week: "Tuần 3",
    title: "Label, Deployment, deployment strategy và Helm",
    goal: "Rollout, ghi change cause, rollback và scale một Deployment hoàn toàn bằng lệnh imperative; dựng được blue-green và canary bằng hai Deployment và một Service; cài một Helm chart đúng phiên bản.",
    practice: "Làm **Bài tập mẫu** cuối chương 9–12, đối chiếu [Phụ lục A](#/docs/ckadbook-A). Bấm giờ 6 phút cho bài chương 9 và 10 phút cho mỗi bài chương 10–12. Bài chương 11 dùng readiness probe và Service — sách trỏ sang chương 14 và chương 21 cho hai khái niệm này, hãy mở sẵn nếu cần.",
    resources: [
      { label: "CKAD Book 09 — Labels và Annotations", href: "#/docs/ckadbook-09" },
      { label: "CKAD Book 10 — Deployments", href: "#/docs/ckadbook-10" },
      { label: "CKAD Book 11 — Deployment Strategies", href: "#/docs/ckadbook-11" },
      { label: "CKAD Book 12 — Helm", href: "#/docs/ckadbook-12" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — Deployments", href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/" },
    ],
    items: [
      {
        id: "cd-w3-1",
        text: "Label, label selector và annotation",
        lesson: `**Mục tiêu.** Thêm, đổi giá trị và xoá label lẫn annotation trên một live object bằng lệnh imperative, rồi viết một truy vấn \`-l\` kết hợp điều kiện equality-based với set-based — mỗi thao tác dưới 30 giây.

**Đọc.** [CKAD Book 09](#/docs/ckadbook-09) §"Những điểm cốt yếu cho kỳ thi" trước. Sau đó §"Khai báo Label", §"Kiểm tra Label" (\`--show-labels\`), §"Sửa đổi Label cho một Live Object" (\`kubectl label\`, \`--overwrite\`, hậu tố \`-\` để xoá), §"Chọn theo label từ command line" (toán tử \`=\`, \`==\`, \`!=\` ghép bằng AND; \`in\`, \`notin\`, \`exists\`), §"Chọn theo label trong manifest", §"Các Label được khuyến nghị" (tiền tố \`app.kubernetes.io\`), §"Sửa đổi Annotation cho một Live Object" và §"Annotation dành riêng".

**Bẫy.** Cố diễn đạt "giá trị A hoặc B" bằng equality-based — nhiều điều kiện phân tách bằng dấu phẩy luôn là AND; muốn OR phải dùng set-based \`in\`/\`notin\`. Bẫy thứ hai: tìm cờ annotation cho \`kubectl run\` — không có; bạn viết vào \`metadata.annotations\` của manifest hoặc dùng \`kubectl annotate\` sau khi tạo. Bẫy thứ ba: dùng annotation để lọc object — annotation không truy vấn được. Bẫy thứ tư: quên đặt giá trị annotation trong nháy đơn hoặc kép khi có khoảng trắng hay ký tự đặc biệt. Và cú pháp selector trong manifest có thể khác nhau giữa các primitive tuỳ API version.

**Tự kiểm tra.** Viết một lệnh \`kubectl get pods -l\` chọn mọi Pod có \`env\` là \`prod\` hoặc \`staging\` và đồng thời có \`tier=backend\`. Lệnh nào đổi giá trị label \`region\` đang có của Pod \`labeled-pod\` thành \`us\`, và lệnh nào xoá hẳn label đó?`,
      },
      {
        id: "cd-w3-2",
        text: "Deployment: rolling update, change cause, rollback và autoscaling",
        lesson: `**Mục tiêu.** Trong dưới 4 phút: tạo Deployment nhiều replica, đổi image, ghi change cause, đọc rollout history, rollback về đúng một revision, scale thủ công, và tạo một HPA không bị kẹt ở \`<unknown>\`.

**Đọc.** [CKAD Book 10](#/docs/ckadbook-10) §"Những điểm cốt yếu cho kỳ thi" trước. Sau đó §"Tạo Deployment" (label key \`app\` ở ba vị trí), §"Liệt kê Deployment và các Pod của chúng" (Bảng 10-1: READY, UP-TO-DATE, AVAILABLE), §"Cập nhật Pod Template của Deployment" (năm cách: \`apply\`, \`edit\`, \`set image\`, \`replace\`, \`patch\`), §"Rollout một Revision mới" (\`rollout status\`, \`rollout history --revision\`), §"Thêm Change Cause cho một Revision", §"Rollback về một Revision trước đó", §"Scale thủ công một Deployment", §"Tạo Horizontal Pod Autoscaler", §"Liệt kê Horizontal Pod Autoscaler" và §"Định nghĩa nhiều Scaling Metric".

**Bẫy.** Sửa \`metadata.labels\` của Deployment khi label selection không khớp — chỉ \`spec.selector.matchLabels\` và label trong \`spec.template.metadata\` phải khớp nhau. Bẫy thứ hai: tưởng change cause tự được ghi — bạn phải gắn annotation \`kubernetes.io/change-cause\`. Bẫy thứ ba: \`rollout undo\` không kèm \`--to-revision\` chỉ quay về revision liền trước; và sau khi quay về revision 1, history đánh số lại nó thành revision mới nhất. Rollback cũng không khôi phục dữ liệu persistent. Bẫy thứ tư: \`kubectl autoscale\` chỉ có \`--cpu-percent\`, không có ngưỡng memory — ngưỡng memory phải viết trong YAML. Cột \`TARGETS\` hiện \`<unknown>\` nếu Pod template thiếu resource request hoặc không lấy được metric từ metrics server.

**Tự kiểm tra.** Viết lệnh gán change cause "Bump to 1.6.12" cho Deployment \`app-cache\`, và lệnh rollback nó về đúng revision 1. History đang có revision 1 và 2; sau khi rollback về 1, lệnh \`rollout history\` liệt kê những số revision nào? Theo mặc định Deployment giữ tối đa bao nhiêu revision, và thuộc tính nào đổi giới hạn đó?`,
      },
      {
        id: "cd-w3-3",
        text: "Deployment strategy: rolling, fixed (Recreate), blue-green, canary",
        lesson: `**Mục tiêu.** Cấu hình được \`RollingUpdate\` với \`maxSurge\`/\`maxUnavailable\` theo đúng tốc độ đề bài yêu cầu, chuyển sang \`Recreate\` bằng một dòng, và dựng blue-green hoặc canary bằng hai Deployment cộng một Service trong dưới 10 phút.

**Đọc.** [CKAD Book 11](#/docs/ckadbook-11) §"Những điểm cốt yếu cho kỳ thi" trước. Sau đó §"Rolling Deployment Strategy" cùng §"Cách triển khai" của nó (mặc định 25% cho cả hai thuộc tính, giá trị số nguyên hoặc phần trăm, \`spec.minReadySeconds\`, readiness probe), §"Fixed Deployment Strategy" (\`spec.strategy.type: Recreate\`), §"Blue-Green Deployment Strategy" (đổi label selection của Service) và §"Canary Deployment Strategy" (ít replica hơn cho bản mới). Đọc kỹ cả bốn §"Trường hợp sử dụng và đánh đổi" — đề bài thường mô tả ràng buộc (chấp nhận downtime hay không, có dư tài nguyên hay không) chứ không gọi tên strategy.

**Bẫy.** Tìm \`blueGreen\` hay \`canary\` trong \`spec.strategy.type\` — chỉ có \`RollingUpdate\` và \`Recreate\`; blue-green và canary là kỹ thuật bạn tự dựng bằng nhiều Deployment và một Service. Bẫy thứ hai: dùng cùng label trong Pod template cho blue-green (Service sẽ chọn cả hai), hoặc dùng label khác nhau cho canary (Service chỉ chọn một). Hai kỹ thuật cần điều ngược nhau. Bẫy thứ ba: quên rằng rolling update để hai phiên bản chạy song song — breaking change trong API có thể làm hỏng consumer. Bẫy thứ tư: \`Recreate\` có thể gây downtime, còn blue-green cần tài nguyên tương đương bản cũ. Và kỳ thi không yêu cầu công cụ ngoài như Argo Rollouts.

**Tự kiểm tra.** Deployment có 10 replica, đặt \`maxSurge: 20%\`. Trong lúc rollout, tổng số Pod cũ và mới tối đa là bao nhiêu? Viết đủ đường dẫn thuộc tính của hai trường tinh chỉnh tốc độ rolling update. Để chuyển traffic từ blue sang green, bạn sửa trường nào, trên object nào?`,
      },
      {
        id: "cd-w3-4",
        text: "Helm: cài, nâng cấp và gỡ một chart có sẵn",
        lesson: `**Mục tiêu.** Với một URL repository đề bài đưa sẵn, gõ trọn chuỗi lệnh thêm repo → cập nhật → tìm phiên bản → cài đúng phiên bản với giá trị tuỳ chỉnh vào namespace mới → liệt kê → nâng cấp → gỡ, trong dưới 5 phút.

**Đọc.** [CKAD Book 12](#/docs/ckadbook-12) §"Những điểm cốt yếu cho kỳ thi" trước (Helm coi như đã cài sẵn; chỉ cần dùng chart có sẵn). Sau đó §"Quản lý một Chart có sẵn" (quy trình bảy bước), §"Thêm một Chart Repository" (\`helm repo list\`, \`helm repo add\`), §"Tìm kiếm Chart trong một Repository" (\`helm search repo\`, \`--versions\`), §"Cài đặt một Chart" (\`--version\`, \`helm show values\`, \`--values\`/\`--set\`, \`-n\`, \`--create-namespace\`), §"Liệt kê các Chart đã cài đặt", §"Nâng cấp một Chart đã cài đặt" (\`helm repo update\`, \`helm upgrade --version\`) và §"Gỡ cài đặt một Chart".

**Bẫy.** Chạy \`helm list\` không cờ rồi kết luận chart chưa được cài — nó chỉ xem namespace \`default\`; thêm \`-n\` hoặc \`--all-namespaces\`. Tương tự, \`helm uninstall\` cần \`-n\` nếu chart nằm ngoài \`default\`. Bẫy thứ hai: cài không khoá phiên bản. Sách minh hoạ tình huống bản mới nhất có lỗ hổng, nên phải chỉ định \`--version\`. Bẫy thứ ba: nâng cấp mà quên truyền lại giá trị tuỳ chỉnh — \`helm upgrade\` cũng cần bạn cung cấp chúng như lúc \`install\`. Bẫy thứ tư: định tìm chart trên Artifact Hub trong phòng thi — trang này có lẽ không nằm trong danh sách được phép, và bạn cũng không cài trực tiếp từ đó được; đề bài sẽ cho URL repository. Build và publish chart riêng nằm ngoài phạm vi thi.

**Tự kiểm tra.** Viết lệnh \`helm install\` cài chart \`jenkins\` từ repo \`jenkinsci\` với tên release \`ci-server\`, phiên bản \`4.6.5\`, ghi đè \`controller.adminUser=root\` từ dòng lệnh, vào namespace \`ci\` chưa tồn tại. Cờ nào của \`helm search repo\` liệt kê mọi phiên bản của chart, và lệnh nào xem các giá trị cấu hình mặc định của chart?`,
      },
    ],
  },
  {
    id: "cd-w4",
    week: "Tuần 4",
    title: "API deprecation, probe, troubleshooting và CRD",
    goal: "Sửa được một manifest dùng API đã bị gỡ, gắn đủ ba loại probe cho container, và đi từ cột `STATUS` lỗi tới nguyên nhân gốc của một Pod trong 5 phút — phần cốt lõi của lĩnh vực Observability and Maintenance (15%).",
    practice: "Làm **Bài tập mẫu** cuối chương 13–16, đối chiếu [Phụ lục A](#/docs/ckadbook-A). Bấm giờ 7 phút/bài. Hai bài chương 15 cần GitHub repository của sách (`bmuschko/ckad-study-guide`, thư mục *app-a/ch15*) — checkout trước khi bấm giờ.",
    resources: [
      { label: "CKAD Book 13 — API Deprecations", href: "#/docs/ckadbook-13" },
      { label: "CKAD Book 14 — Container Probes", href: "#/docs/ckadbook-14" },
      { label: "CKAD Book 15 — Troubleshooting Pods và Containers", href: "#/docs/ckadbook-15" },
      { label: "CKAD Book 16 — CustomResourceDefinitions (CRDs)", href: "#/docs/ckadbook-16" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — Deprecated API Migration Guide", href: "https://kubernetes.io/docs/reference/using-api/deprecation-guide/" },
    ],
    items: [
      {
        id: "cd-w4-1",
        text: "API deprecation: cảnh báo hay lỗi, và đổi sang version nào",
        lesson: `**Mục tiêu.** Nhận một manifest dùng \`apiVersion\` cũ, trong 3 phút phân biệt được đây là API chỉ bị deprecate (object vẫn tạo được, kèm cảnh báo) hay API đã bị gỡ hẳn (lệnh thất bại), rồi sửa sang đúng version thay thế bằng cách tra trang Deprecated API Migration Guide.

**Đọc.** [CKAD Book 13](#/docs/ckadbook-13) §"Những điểm cốt yếu cho kỳ thi" trước tiên — lời khuyên duy nhất nhưng quyết định: mở sẵn trang Deprecated API Migration Guide trong phòng thi, tìm bằng chức năng search của trình duyệt và nhảy theo phiên bản bằng các link bên phải trang. Sau đó đọc §"Liệt kê các API Version có sẵn" (\`kubectl api-versions\`, định dạng group/version, ví dụ \`autoscaling\` có cả \`v1\` lẫn \`v2\`), §"Xử lý cảnh báo Deprecation" (HPA \`autoscaling/v2beta2\` vẫn được tạo nhưng kèm \`Warning\` gợi ý \`autoscaling/v2\`) và §"Xử lý một API đã bị loại bỏ hoặc thay thế" (ClusterRole \`rbac.authorization.k8s.io/v1beta1\` trên cluster 1.22).

**Bẫy.** Chờ một dòng cảnh báo để biết manifest có vấn đề. Với API đã bị gỡ, \`kubectl\` không cảnh báo gì cả mà trả thẳng lỗi \`no matches for kind ... in version ...\` — và sách nhấn mạnh thông báo đó không nói lý do, bạn phải tự tra migration guide mới biết version thay thế. Bẫy thứ hai: tin rằng \`kubectl api-versions\` cho biết API nào sắp bị gỡ; output của lệnh này không mang trạng thái deprecation, chỉ liệt kê các version đang được phục vụ. Bẫy thứ ba: nghĩ mọi API bị gỡ đều có bản thay thế cùng tên — PodSecurityPolicy là ví dụ sách nêu, bị thay bằng một cơ chế khác hẳn (Pod Security Admission) chứ không có \`apiVersion\` mới để đổi.

**Tự kiểm tra.** Lệnh nào liệt kê mọi API version theo dạng group/version? Một ClusterRole báo \`no matches for kind "ClusterRole" in version "rbac.authorization.k8s.io/v1beta1"\` — bạn đổi đúng trường nào thành giá trị gì? Và manifest HPA đang dùng \`autoscaling/v2beta2\` phải chuyển sang version nào?`,
      },
      {
        id: "cd-w4-2",
        text: "Readiness, liveness và startup probe",
        lesson: `**Mục tiêu.** Viết được readiness, liveness và startup probe cho một container trong dưới 4 phút, chọn đúng phương thức kiểm tra cho loại ứng dụng, và đọc được dòng \`Readiness:\`/\`Liveness:\`/\`Startup:\` trong \`kubectl describe pod\` để biết probe đang chạy với tham số nào.

**Đọc.** [CKAD Book 14](#/docs/ckadbook-14) §"Những điểm cốt yếu cho kỳ thi" (hiểu mục đích cả ba probe, tự mô phỏng điều kiện thành công/thất bại, biết khi nào dùng phương thức nào). Rồi §"Các loại Probe" (mỗi probe làm gì khi thất bại), §"Các phương thức kiểm tra Health" (Bảng 14-1: \`exec.command\` theo exit code, \`httpGet\` theo mã HTTP, \`tcpSocket\`, \`grpc\`), §"Các thuộc tính Health Check" (Bảng 14-2 cùng giá trị mặc định — đây là bảng nên thuộc) và ba ví dụ §"Readiness Probe", §"Liveness Probe", §"Startup Probe" (đặt tên cho container port rồi tham chiếu tên đó trong probe).

**Bẫy.** Thấy \`STATUS\` là \`Running\` rồi kết luận container đã nhận traffic. Ví dụ readiness trong sách cho thấy Pod \`Running\` nhưng cột \`READY\` vẫn \`0/1\` cho tới khi probe đạt. Bẫy thứ hai: lẫn hành động của từng probe — liveness thất bại thì Kubernetes khởi động lại container, readiness chỉ quyết định container có nhận request hay không, còn startup sẽ kill container nếu ứng dụng không lên kịp trong khung thời gian đã đặt; trong lúc startup probe chạy, kubelet tạm dừng hai probe kia. Bẫy thứ ba: nghĩ readiness chỉ chạy lúc khởi động — sách nói rõ nó tiếp tục kiểm tra định kỳ cả sau khi ứng dụng đã lên.

**Tự kiểm tra.** Không mở sách: giá trị mặc định của \`periodSeconds\`, \`timeoutSeconds\` và \`failureThreshold\` là bao nhiêu? Khoảng mã phản hồi HTTP nào được \`httpGet\` coi là thành công, và exit code nào được \`exec.command\` coi là thành công? Viết khối \`startupProbe\` dùng \`tcpSocket\` port 80, lần đầu sau 3 giây, lặp mỗi 15 giây.`,
      },
      {
        id: "cd-w4-3",
        text: "Troubleshooting Pod và container, đọc resource metrics",
        lesson: `**Mục tiêu.** Đi từ \`kubectl get pods\` tới nguyên nhân gốc của một Pod lỗi trong 5 phút theo đúng thứ tự sách xây dựng — tổng quan, events, log, rồi mới tới shell hoặc ephemeral container — và đọc được mức CPU/memory của Pod và node bằng \`kubectl top\`.

**Đọc.** [CKAD Book 15](#/docs/ckadbook-15) §"Những điểm cốt yếu cho kỳ thi" (luyện mọi lệnh \`kubectl\` chẩn đoán; giả định môi trường thi đã cài sẵn metrics server). Sau đó §"Lấy thông tin tổng quan" (cột \`READY\`/\`STATUS\`/\`RESTARTS\` và Bảng 15-1: \`ImagePullBackOff\`/\`ErrImagePull\`, \`CrashLoopBackOff\`, \`CreateContainerConfigError\`), §"Kiểm tra events" (\`kubectl describe pod\`, \`kubectl get events\`), §"Sử dụng port forwarding", §"Kiểm tra log" (\`-f\` và \`--previous\`), §"Mở một interactive shell", §"Tương tác với một distroless container" và §"Kiểm tra resource metrics".

**Bẫy.** Chờ một trạng thái lỗi rõ ràng. Pod mount một Secret không tồn tại không hiện lỗi nào trong \`STATUS\` mà chỉ kẹt ở \`ContainerCreating\`; nguyên nhân (\`FailedMount\`) chỉ lộ ra trong events của \`describe pod\`. Bẫy thứ hai: chạy \`kubectl exec ... -- /bin/sh\` vào image distroless như \`k8s.gcr.io/pause:3.1\` — lệnh thất bại với exit code 126 vì image không có shell; công cụ đúng là ephemeral container qua lệnh \`debug\` (sách minh hoạ bằng dạng \`kubectl alpha debug\` của thời 1.18; kubectl đời mới gọi thẳng \`kubectl debug\`). Bẫy thứ ba: quên cờ \`-c\`/\`--container\` khi Pod có nhiều container, và kết luận metrics server hỏng khi \`kubectl top\` báo lỗi ngay sau khi cài — sách nói cần vài phút để có dữ liệu, chạy lại là được.

**Tự kiểm tra.** Pod \`incorrect-cmd-pod\` ở \`CrashLoopBackOff\` và đã restart nhiều lần: cờ nào của \`kubectl logs\` lấy log của lần chạy trước? Viết lệnh chuyển port 2500 trên máy bạn tới container port 80 của một Pod, và cho biết vì sao bạn cần mở terminal thứ hai. Lệnh nào hiển thị CPU/memory của Pod \`frontend\`, lệnh nào cho các node?`,
      },
      {
        id: "cd-w4-4",
        text: "CRD: khám phá schema và CRUD custom object",
        lesson: `**Mục tiêu.** Trong 4 phút, khám phá một CRD đã cài trên cluster (group, version, kind, short name, phạm vi namespace) và tạo, liệt kê, xoá một custom object của nó bằng \`kubectl\` — không đụng tới controller.

**Đọc.** [CKAD Book 16](#/docs/ckadbook-16) §"Những điểm cốt yếu cho kỳ thi" (đề không bắt bạn viết CRD schema, controller chắc chắn nằm ngoài phạm vi; điều cần là khám phá và dùng CRD bằng \`kubectl get crds\`). Rồi §"Làm việc với CRD" (operator pattern = CRD + controller, OperatorHub.io), §"Hiện thực một CRD schema" (đọc để nhận diện chứ không để viết: \`metadata.name\` dạng \`<plural>.<group>\`, \`spec.group\`, \`versions[]\` với \`served\`/\`storage\`, \`openAPIV3Schema\`, \`scope\`, khối \`names\`), §"Khởi tạo một object cho CRD" và §"Khám phá CRD" (\`kubectl api-resources --api-group=...\`, \`kubectl get crds\`).

**Bẫy.** Dồn thời gian ôn vào Kubebuilder hay cách viết controller — sách nói rõ phần đó ngoài phạm vi thi, và bản thân custom object chỉ là dữ liệu, không làm gì nếu thiếu controller. Bẫy thứ hai: chép \`apiVersion: apiextensions.k8s.io/v1\` sang manifest của custom object. Đó là version của bản thân object CustomResourceDefinition; custom object phải dùng \`<group>/<version>\` mà CRD khai báo (ví dụ \`stable.bmuschko.com/v1\`) cùng \`kind\` trong khối \`names\`. Bẫy thứ ba: thấy CRD lạ trong \`kubectl get crds\` rồi tưởng cluster bị cấu hình sai — sách nhắc chúng thường do operator bên ngoài đã cài.

**Tự kiểm tra.** Lệnh nào liệt kê các resource thuộc API group \`stable.bmuschko.com\` kèm cột \`SHORTNAMES\` và \`KIND\`? Một CRD có plural \`smoketests\` và group \`stable.bmuschko.com\` thì \`metadata.name\` bắt buộc là gì? Viết lệnh liệt kê object \`backend-smoke-test\` bằng tên kind số ít.`,
      },
    ],
  },
  {
    id: "cd-w5",
    week: "Tuần 5",
    title: "Môi trường, cấu hình và bảo mật — lĩnh vực 25%",
    goal: "Làm chủ lĩnh vực nặng điểm nhất của CKAD (25% — Application Environment, Configuration and Security): cấp quyền tối thiểu cho một ServiceAccount, đoán trước Pod nào bị quota hay limit range chặn, nạp ConfigMap/Secret theo cả hai cách và đặt security context đúng cấp.",
    practice: "Làm **Bài tập mẫu** cuối chương 17–20, đối chiếu [Phụ lục A](#/docs/ckadbook-A). Đây là lĩnh vực 25% nên làm đủ cả 10 bài, bấm giờ 6 phút/bài; riêng bài RBAC cho service account của chương 17 làm hai lần, lần hai không mở sách. CRD (chương 16, tuần 4) cũng thuộc lĩnh vực này — nếu tuần trước quá giờ thì làm lại luôn.",
    resources: [
      { label: "CKAD Book 17 — Authentication, Authorization và Admission Control", href: "#/docs/ckadbook-17" },
      { label: "CKAD Book 18 — Resource Requirements, Limits và Quotas", href: "#/docs/ckadbook-18" },
      { label: "CKAD Book 19 — ConfigMaps và Secrets", href: "#/docs/ckadbook-19" },
      { label: "CKAD Book 20 — Security Contexts", href: "#/docs/ckadbook-20" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — Using RBAC Authorization", href: "https://kubernetes.io/docs/reference/access-authn-authz/rbac/" },
    ],
    items: [
      {
        id: "cd-w5-1",
        text: "Kubeconfig, RBAC, ServiceAccount và admission control",
        lesson: `**Mục tiêu.** Trong 6 phút: chuyển đúng context, tạo một ServiceAccount, một Role và một RoleBinding bằng lệnh mệnh lệnh, gắn ServiceAccount vào Pod, rồi xác minh quyền bằng \`kubectl auth can-i\` — và đọc được một lỗi \`Forbidden\` để biết subject nào đang thiếu quyền gì.

**Đọc.** [CKAD Book 17](#/docs/ckadbook-17) §"Những điểm cốt yếu cho kỳ thi" (phân tích kỹ quyền của từng subject; token ServiceAccount tự mount vào Pod; cấu hình admission plugin không thuộc phạm vi thi). Rồi §"Xử lý một request" (ba giai đoạn), §"Quản lý kubeconfig bằng kubectl" (\`config view\`, \`current-context\`, \`use-context\`, \`set-credentials\`), §"Các Role mặc định dành cho người dùng", §"Tạo Role" (\`--verb\`, \`--resource\`, \`--resource-name\`), §"Tạo RoleBinding" (\`--role\` cùng \`--user\`/\`--group\`/\`--serviceaccount\`), §"Xem các quy tắc RBAC có hiệu lực", §"RBAC trong phạm vi namespace và toàn cluster", §"Service account mặc định", §"Bind service account với Pod" (\`spec.serviceAccountName\`, đường dẫn token đã mount) và §"Admission Control".

**Bẫy.** Viết Role bằng YAML rồi gộp \`deployments\` chung rule với \`pods\`. Resource thuộc một API group (Deployment thuộc \`apps\`) phải khai \`apiGroups\` tường minh trong rule riêng, còn Pod/Service dùng chuỗi rỗng \`""\` — lệnh \`kubectl create role\` tự xác định group nên nhanh và an toàn hơn trong phòng thi. Bẫy thứ hai: tưởng ServiceAccount \`default\` đọc được cluster; nó chỉ ngang một user chưa xác thực (ngoài Role \`system:discovery\`), và RBAC mặc định không cấp quyền gì cho service account bên ngoài \`kube-system\`. Bẫy thứ ba: \`kubectl get rolebindings\` chỉ hiện Role được gắn, không hiện subject — phải \`describe\` mới thấy; và Role/RoleBinding chỉ có hiệu lực trong namespace của chúng, tài nguyên không thuộc namespace như node hay CRD cần ClusterRole/ClusterRoleBinding.

**Tự kiểm tra.** Viết đủ lệnh tạo Role \`read-only\` cho phép \`list\`, \`get\`, \`watch\` trên \`pods\`, \`deployments\`, \`services\`, rồi lệnh tạo RoleBinding gắn Role đó cho user \`bmuschko\`. Lệnh nào liệt kê toàn bộ quyền hiệu lực của user này mà không phải đổi context? Log Pod báo \`User "system:serviceaccount:k97:sa-api" cannot list resource "pods"\` — thuộc tính nào trong Pod spec đã chọn ServiceAccount đó, và cờ nào của \`kubectl create rolebinding\` dùng để gắn quyền cho nó?`,
      },
      {
        id: "cd-w5-2",
        text: "Resource requests/limits, ResourceQuota và LimitRange",
        lesson: `**Mục tiêu.** Viết đúng khối \`resources.requests\`/\`resources.limits\` cho từng container, và nhìn một namespace có ResourceQuota hoặc LimitRange là đoán trước được Pod sắp tạo sẽ bị từ chối, bị gán giá trị mặc định hay được chấp nhận — trước khi chạy \`apply\`.

**Đọc.** [CKAD Book 18](#/docs/ckadbook-18) §"Những điểm cốt yếu cho kỳ thi" (biết lệnh hiển thị hard limit cùng mức đang dùng của quota; lỗi tạo object không nói LimitRange nào đang chặn). Rồi §"Định nghĩa Resource Request cho container" (scheduler cộng request của mọi container trong Pod để so với node; lý do \`PodExceedsFreeCPU\`/\`PodExceedsFreeMemory\`), §"Định nghĩa Resource Limit cho container", §"Định nghĩa cả Resource Request và Limit cho container" (năm khuyến nghị sách dẫn lại), §"Hiển thị chi tiết ResourceQuota" (cột \`Used\` so với \`Hard\`), §"Khám phá hành vi runtime của ResourceQuota" và §"Khám phá hành vi runtime của LimitRange" (hai mục con: gán mặc định và bắt buộc min/max).

**Bẫy.** Nghĩ ResourceQuota chỉ chặn khi namespace đã đầy. Ví dụ của sách cho thấy một khi quota ràng buộc \`requests.*\`/\`limits.*\`, Pod không khai \`resources\` bị từ chối ngay với \`failed quota: ... must specify ...\`. Bẫy thứ hai: tìm tên thủ phạm trong thông báo lỗi của LimitRange — lỗi chỉ nêu min/max mong đợi, không nêu tên object, nên bạn phải chủ động chạy \`kubectl get limitranges\`. Bẫy thứ ba: tạo nhiều LimitRange trong một namespace (giá trị mặc định được chọn không xác định được), hoặc sửa LimitRange rồi chờ Pod đang chạy thay đổi theo — ràng buộc chỉ áp lên object tạo mới.

**Tự kiểm tra.** Viết đủ lệnh hiển thị bảng \`Used\`/\`Hard\` của ResourceQuota \`awesome-quota\` trong namespace \`team-awesome\`. Một Pod không khai \`resources\` được tạo trong namespace có LimitRange đặt CPU mặc định: annotation nào xuất hiện trên Pod để báo nó đã bị mutate? Đơn vị nào Kubernetes dùng cho CPU, và cho memory?`,
      },
      {
        id: "cd-w5-3",
        text: "ConfigMap và Secret: tạo đúng nguồn, nạp đúng cách",
        lesson: `**Mục tiêu.** Tạo ConfigMap và Secret bằng đúng cờ nguồn dữ liệu cho định dạng đề bài đưa, nạp chúng vào container theo cả hai cách — biến môi trường và volume — và đọc được giá trị thật của một Secret có sẵn, tất cả trong 5 phút.

**Đọc.** [CKAD Book 19](#/docs/ckadbook-19) §"Những điểm cốt yếu cho kỳ thi" (năm điểm: tạo imperative lẫn declarative cho cả hai loại, mục đích các kiểu Secret chuyên biệt, kiểm tra dữ liệu bằng \`get\`/\`describe\`, nạp vào Pod theo hai cách). Rồi §"Tạo ConfigMap" (Bảng 19-1, bốn tuỳ chọn nguồn), §"Sử dụng ConfigMap dưới dạng Environment Variable" (\`envFrom[].configMapRef\`), §"Mount ConfigMap dưới dạng Volume" (tên file trở thành key), §"Tạo Secret" (Bảng 19-2: \`generic\`, \`docker-registry\`, \`tls\` và internal type tương ứng), §"Định nghĩa dữ liệu Secret với giá trị plain text" (\`stringData\`), §"Ánh xạ lại key của environment variable" (\`env[].valueFrom\`) và §"Mount Secret dưới dạng Volume".

**Bẫy.** Tin rằng Secret đã được mã hoá. Giá trị chỉ được encode Base64, ai đọc được object là decode được, nên sách khuyên không lưu manifest Secret trong kho mã nguồn. Bẫy thứ hai: nhầm \`--from-env-file\` (file \`KEY=value\` mỗi dòng, tách thành nhiều key) với \`--from-file\` (cả nội dung file thành giá trị của một key mang tên file) — sách gọi đây là cặp cờ rất dễ lẫn. Bẫy thứ ba, mất điểm vì một chữ: volume kiểu \`secret\` tham chiếu bằng \`secretName\`, còn volume ConfigMap dùng \`name\`. Thêm một điểm khi viết YAML tay: trường \`data\` phải chứa giá trị đã encode sẵn, còn live object luôn hiện \`data\` dạng Base64 kể cả khi bạn khai \`stringData\`.

**Tự kiểm tra.** Viết đủ lệnh tạo Secret \`db-creds\` kiểu \`generic\` với cặp \`pwd=s3cre!\` từ giá trị literal. Lệnh Unix nào encode \`s3cre!\` sang Base64 mà không dính ký tự xuống dòng ở cuối? Bạn có file \`db.json\` cần mount vào \`/etc/config\`: cờ nào của \`kubectl create configmap\` dùng cho file này, và trong container file hiện ra dưới tên gì?`,
      },
      {
        id: "cd-w5-4",
        text: "Security context ở cấp Pod và cấp container",
        lesson: `**Mục tiêu.** Đặt security context đúng cấp — Pod hay container — theo yêu cầu đề bài, đoán đúng giá trị nào có hiệu lực khi hai cấp cùng khai một thuộc tính, và tự kiểm chứng kết quả bằng một lệnh \`kubectl exec\` thay vì tin vào manifest.

**Đọc.** [CKAD Book 20](#/docs/ckadbook-20) §"Những điểm cốt yếu cho kỳ thi" (PodSecurityContext và SecurityContext API chồng lấn nhau; kiểm chứng bằng một thao tác lẽ ra được phép hoặc bị cấm; đề có thể đưa Pod đã khai cả hai cấp và hỏi giá trị nào thắng). Rồi §"Làm việc với Security Context" (không phải primitive mà là khối \`securityContext\`; hai đường dẫn \`spec.securityContext\` và \`spec.containers[].securityContext\`; Deployment khai trong Pod template), §"Định nghĩa Security Context ở cấp Pod" (\`runAsNonRoot\` với image NGINX gốc so với \`bitnami/nginx\`), §"Định nghĩa Security Context ở cấp container" (file mới trên volume mang group ID 3500) và §"Định nghĩa Security Context ở cả cấp Pod và cấp container".

**Bẫy.** Thấy \`kubectl apply\` báo \`created\` rồi coi như xong. Đặt \`runAsNonRoot: true\` cho một image buộc phải chạy bằng root thì Pod vẫn được tạo, nhưng container kẹt ở \`CreateContainerConfigError\`, và lý do chỉ lộ ra trong events của \`describe pod\`. Bẫy thứ hai: nghĩ giá trị cấp Pod là "luật cứng" — nếu container khai lại cùng thuộc tính thì giá trị cấp container được ưu tiên, kể cả khi nó nới lỏng (\`false\` đè \`true\`). Bẫy thứ ba: đặt thiết lập cho một container rồi chờ container khác trong cùng Pod chịu ảnh hưởng — security context cấp container chỉ áp lên chính container đó.

**Tự kiểm tra.** Pod khai \`runAsNonRoot: true\` ở cấp Pod, container \`root\` khai \`runAsNonRoot: false\`: container đó chạy với UID nào? Viết đủ lệnh in UID đang chạy của container \`non-root\` trong Pod \`non-root-user-override\` có hai container. Đường dẫn YAML nào đặt security context cho mọi container của Pod, và đường dẫn nào chỉ cho một container?`,
      },
    ],
  },
  {
    id: "cd-w6",
    week: "Tuần 6",
    title: "Service, Ingress, NetworkPolicy và tổng duyệt",
    goal: "Expose ứng dụng bằng đúng loại Service hoặc Ingress, khoá lưu lượng bằng NetworkPolicy (lĩnh vực 20% Services and Networking), rồi dùng Phụ lục B để biến kết quả tổng duyệt thành danh sách ôn cho những ngày cuối.",
    practice: "Làm **Bài tập mẫu** cuối chương 21–23, đối chiếu [Phụ lục A](#/docs/ckadbook-A); bài thứ hai của chương 23 cần thư mục *app-a/ch23* trong GitHub repository của sách. Sau đó chạy một lượt tổng duyệt bấm giờ như phòng thi: chọn bài mẫu trải đủ năm lĩnh vực theo [Phụ lục B](#/docs/ckadbook-B), làm liền 2 giờ, tự chấm với mốc đậu 66% và ghi lại mọi bài quá giờ.",
    resources: [
      { label: "CKAD Book 21 — Services", href: "#/docs/ckadbook-21" },
      { label: "CKAD Book 22 — Ingresses", href: "#/docs/ckadbook-22" },
      { label: "CKAD Book 23 — Network Policies", href: "#/docs/ckadbook-23" },
      { label: "CKAD Book B — Hướng dẫn ôn thi", href: "#/docs/ckadbook-B" },
      { label: "CKAD Book A — Đáp án các câu hỏi ôn tập", href: "#/docs/ckadbook-A" },
      { label: "Ôn lại: giáo trình CKAD", href: "#/roadmap/ckad" },
      { label: "kubernetes.io — Ingress", href: "https://kubernetes.io/docs/concepts/services-networking/ingress/" },
    ],
    items: [
      {
        id: "cd-w6-1",
        text: "Service: chọn type, port mapping và chữa Service không có endpoint",
        lesson: `**Mục tiêu.** Tạo Pod kèm Service trong một lệnh, chọn đúng \`ClusterIP\`/\`NodePort\`/\`LoadBalancer\` khi đề bài chỉ mô tả ai cần truy cập, và sửa được một Service không định tuyến được traffic trong 5 phút bằng cách đối chiếu selector và port.

**Đọc.** [CKAD Book 21](#/docs/ckadbook-21) §"Những điểm cốt yếu cho kỳ thi" (CoreDNS chạy trong \`kube-system\`; truy cập theo từng type; lỗi thường gặp nhất là label selector và port sai, \`kubectl get endpoints\` cho biết Service đang định tuyến tới Pod nào). Rồi §"Tính kế thừa giữa các Service type", §"Khi nào dùng Service type nào?", §"Port Mapping" (\`port\` → \`targetPort\` = \`containerPort\`), §"Tạo Service" (\`create service clusterip --tcp=\`, \`run --expose\`, \`expose deployment --port --target-port\`), §"Hiển thị chi tiết Service", §"Khám phá Service bằng DNS lookup", §"Khám phá Service bằng environment variable" và §"Service type NodePort".

**Bẫy.** Kết luận "Service hỏng" khi danh sách endpoint trống mà không tách hai nguyên nhân: selector không khớp label của Pod nào, hoặc \`targetPort\` không khớp \`containerPort\` — sách nói Pod chỉ nhận traffic khi hai port này trùng nhau. Bẫy thứ hai: gọi Service ở namespace khác bằng tên ngắn; tên ngắn chỉ phân giải trong cùng namespace, xuyên namespace phải thêm \`.<namespace>\` (tên đầy đủ có dạng \`<svc>.<namespace>.svc.cluster.local\`). Bẫy thứ ba: trông chờ biến môi trường \`<SERVICE_NAME>_SERVICE_HOST\`/\`_SERVICE_PORT\` trong một Pod tạo trước Service — chúng chỉ được điền nếu Service có trước. Thêm một chi tiết dễ gõ sai: \`NodePort\` là type, \`nodePort\` là key chứa số port, và nên để Kubernetes tự chọn port trong dải 30000–32767.

**Tự kiểm tra.** Viết một lệnh duy nhất tạo Pod \`echoserver\` (image \`k8s.gcr.io/echoserver:1.10\`, container port 8080) cùng Service của nó. Viết lệnh tạo Service \`NodePort\` tên \`echoserver\` ánh xạ port 5005 vào 8080. Từ một Pod tạm trong namespace \`other\`, bạn gọi Service \`echoserver\` của namespace \`default\` bằng hostname nào?`,
      },
      {
        id: "cd-w6-2",
        text: "Ingress: rule theo host/path, path type và Ingress class",
        lesson: `**Mục tiêu.** Tạo một Ingress nhiều rule bằng \`kubectl create ingress\` không cần mở YAML, chọn đúng path type để URL có hay không có dấu gạch chéo cuối đều trả về như đề yêu cầu, và chẩn đoán backend lỗi qua \`kubectl describe ingress\` trong 5 phút.

**Đọc.** [CKAD Book 22](#/docs/ckadbook-22) §"Những điểm cốt yếu cho kỳ thi" (Ingress khác Service; cần Ingress controller nhưng đề giả định đã cài sẵn; TLS termination thuộc CKS, không thi). Rồi §"Triển khai nhiều Ingress controller" (\`spec.ingressClassName\`, \`kubectl get ingressclasses\`, annotation \`ingressclass.kubernetes.io/is-default-class\`), §"Cấu hình Ingress rule" (Bảng 22-1: host tuỳ chọn, path, backend \`service:port\`), §"Tạo Ingress" (cú pháp \`--rule="<host>/<path>=<service>:<port>"\`), §"Định nghĩa path type", §"Hiển thị chi tiết Ingress" và §"Truy cập Ingress" (lấy IP load balancer bằng jsonpath, ánh xạ hostname trong \`/etc/hosts\`).

**Bẫy.** Chọn \`Exact\` rồi ngạc nhiên vì 404. Theo bảng của sách, \`Exact\` với \`/app\` không khớp \`/app/\`, trong khi \`Prefix\` chấp nhận cả \`/app\` lẫn \`/app/\` — sách minh hoạ đúng tình huống \`wget\` có gạch chéo cuối trả 404 cho tới khi đổi sang \`Prefix\`. Bẫy thứ hai: nhầm Ingress là thứ thay Service; Ingress định tuyến HTTP(S) từ ngoài vào các Service có sẵn, nên nếu \`describe ingress\` báo backend không tìm thấy thì việc cần làm là tạo đúng Service (đúng tên, đúng port) chứ không sửa Ingress. Bẫy thứ ba: quên rằng không có controller thì rule chẳng có tác dụng, và Ingress không khai class sẽ rơi vào class được đánh dấu mặc định.

**Tự kiểm tra.** Viết đủ lệnh tạo Ingress \`next-app\` cho host \`next.example.com\` với hai rule: \`/app\` tới \`app-service:8080\` và \`/metrics\` tới \`metrics-service:9090\`. Thuộc tính YAML nào chọn path type, và giá trị nào giúp \`next.example.com/app/\` không còn trả 404? Lệnh nào liệt kê các Ingress class đã cài?`,
      },
      {
        id: "cd-w6-3",
        text: "NetworkPolicy: chặn mặc định, mở có chọn lọc",
        lesson: `**Mục tiêu.** Viết từ con số không một NetworkPolicy "deny all" cho cả namespace và một policy mở đúng một nguồn, đúng một port — chỉ bằng YAML vì không có lệnh mệnh lệnh để tạo — rồi kiểm chứng bằng \`kubectl exec ... -- wget --spider --timeout=1\` trong 6 phút.

**Đọc.** [CKAD Book 23](#/docs/ckadbook-23) §"Những điểm cốt yếu cho kỳ thi" (giao tiếp Pod-to-Pod mặc định không hạn chế; \`spec.podSelector\` chọn Pod đích; policy cộng dồn; kho "Kubernetes Network Policy Recipes" để luyện). Rồi §"Cài đặt network policy controller", §"Tạo một network policy" (Bảng 23-1: \`podSelector\`, \`policyTypes\`, \`ingress\`, \`egress\`; Bảng 23-2: \`podSelector\`, \`namespaceSelector\` và kết hợp cả hai trong \`from\`/\`to\`), §"Liệt kê network policy" (viết tắt \`netpol\`), §"Hiển thị chi tiết network policy", §"Áp dụng network policy mặc định" (\`podSelector: {}\`) và §"Hạn chế truy cập đến các port cụ thể".

**Bẫy.** Viết policy nhắm vào Service. Sách nói thẳng network policy không liên quan gì tới Service — mọi rule gắn với namespace và label của Pod. Bẫy thứ hai: tin output của \`get\` hay \`describe\` là đủ. \`kubectl get networkpolicy\` không hiện rule ingress/egress, còn \`describe\` hiện rule nhưng không cho biết Pod nào thực sự bị chọn — sách khuyên tạo Pod khớp và không khớp label để thử. Bẫy thứ ba: quên rằng policy cần network policy controller mới được thực thi, và cố "thu hẹp" một policy đã mở bằng policy khác — các policy cộng dồn, nên cách đúng là chặn mặc định trước rồi mở dần từng chiều.

**Tự kiểm tra.** Viết đủ khối \`spec\` của policy \`default-deny-all\` trong namespace \`internal-tools\`: chọn mọi Pod và chặn cả hai chiều. Trong \`from\`, khai \`podSelector\` và \`namespaceSelector\` cùng nhau nghĩa là gì? Viết lệnh lấy IP của Pod \`payment-processor\` bằng \`--template\` để dùng cho \`wget\`.`,
      },
      {
        id: "cd-w6-4",
        text: "Tổng duyệt: Phụ lục B chọn chương yếu, Phụ lục A làm lại bài quá giờ",
        lesson: `**Mục tiêu.** Trong một buổi, chạy một lượt bài mẫu dưới áp lực 2 giờ như phòng thi, tự chấm theo mốc 66%, rồi dùng bảng ánh xạ đề cương của sách để biến kết quả thành danh sách chương cần ôn — không đọc lại sách từ đầu.

**Đọc.** Không có chương mới. Mở [CKAD Book B](#/docs/ckadbook-B) trước: mỗi mục tiêu của năm lĩnh vực đề cương được ánh xạ tới một chương, kèm trang tài liệu và tutorial kubernetes.io tương ứng — chính những trang bạn được mở trong phòng thi. Đánh dấu mục tiêu nào bạn còn ngập ngừng, rồi dò ngược ra chương. Sau đó mới tới [CKAD Book A](#/docs/ckadbook-A) — đáp án của toàn bộ 40 bài mẫu thuộc 20 chương có bài (ch.4–23), xếp theo thứ tự chương; chỉ mở đáp án của một chương **sau khi** đã tự làm xong bài của chương đó, và làm lại mọi bài bạn đã quá giờ ở các tuần trước.

**Bẫy.** Ôn theo cảm giác thay vì theo trọng số. Phụ lục B cho thấy lĩnh vực 25% (Environment, Configuration and Security) trải trên năm chương 16–20, và mục tiêu ServiceAccount không có chương riêng mà nằm trong chương 17 — dễ bị bỏ sót nếu chỉ ôn theo tên chương. Bẫy thứ hai: đối chiếu Phụ lục A, thấy "gần giống" là cho qua; điểm được chấm trên object thật trong cluster, nên luôn kiểm bằng \`kubectl get\`/\`describe\` (Pod có \`READY\` đủ không, Service có endpoint không) trước khi coi bài là xong. Bẫy thứ ba: quên rằng mỗi câu thi chỉ định context và namespace riêng — tập thói quen chạy \`kubectl config use-context\` trước mỗi bài ngay trong buổi tổng duyệt.

**Tự kiểm tra.** Không mở Phụ lục B: ba mục tiêu "Understand ServiceAccounts", "Use provided tools to monitor Kubernetes applications" và "Understand API deprecations" nằm ở chương nào? Sau buổi tổng duyệt, ghi ra ba bài bạn quá giờ, kèm đúng một lệnh hoặc cờ bạn phải tra cho mỗi bài — đó là danh sách ôn của ngày cuối.`,
      },
    ],
  },
];
