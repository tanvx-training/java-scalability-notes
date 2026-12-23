// Đáp án mẫu cho câu tự kiểm — roadmap CKAD (ckad).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "ckad/linux": {
    a: "Trước khi sửa, gõ `:set tabstop=2 expandtab shiftwidth=2` (hoặc ghi sẵn ba thiết lập đó vào `~/.vimrc` ngay đầu giờ) để phím Tab chèn 2 dấu cách, vì YAML không chấp nhận ký tự tab. Thêm dòng mới bằng `o` hoặc `O`; chép một khối thì chọn theo dòng bằng `V` rồi `j`, `y` để copy, `p` để dán, sau đó chọn lại khối vừa dán và nhấn `>` hoặc `<` để đẩy cả khối sang phải hay sang trái đúng một mức. Dán từ clipboard thì bật `:set paste` trước và `:set nopaste` sau để vim không tự thụt thêm. Lỡ làm hỏng thì `u` để undo, hoặc `:q!` để thoát không lưu.",
    k: [
      "`:set tabstop=2 expandtab shiftwidth=2` (hoặc `~/.vimrc`): Tab thành 2 dấu cách vì YAML không nhận ký tự tab",
      "Chọn khối bằng `V`, copy và dán bằng `y`, `p`, chỉnh mức thụt của cả khối bằng `>` và `<`",
      "`:set paste` trước khi dán từ clipboard, `:set nopaste` sau khi dán",
      "`u` để undo, `:q!` để thoát không lưu khi lỡ làm hỏng file",
    ],
  },
  "ckad/image": {
    a: "**Image** là artifact tĩnh do quá trình build từ Dockerfile tạo ra: nó đóng gói hệ điều hành nền, binary của ứng dụng cùng các dependency, và thường được publish lên một container registry. **Container** là một instance đang chạy của image đó. Khi container khởi động, runtime chỉ đặt thêm một lớp ghi tạm thời lên trên các layer chỉ đọc của image, nên file sửa trong container đang chạy chỉ nằm ở lớp tạm của riêng container ấy và mất khi container bị xoá hay được tạo lại; image trong registry không hề đổi. Muốn thay đổi bền vững thì sửa Dockerfile, build lại image với tag mới rồi chạy container từ image mới.",
    k: [
      "Image là artifact tĩnh build từ Dockerfile; container là một instance đang chạy của image",
      "Thay đổi trong container chỉ nằm ở lớp ghi tạm của container đó, mất khi container bị xoá hay tạo lại",
      "Muốn đổi bền vững: sửa Dockerfile, build lại image với tag mới, chạy container từ image mới",
    ],
  },
  "ckad/arch": {
    a: "`kubectl` gửi một lời gọi RESTful tới **API server**; API server đưa request qua authentication, authorization và admission control rồi lưu trạng thái mong muốn của object vào **etcd**. **Controller manager** theo dõi trạng thái cluster và tạo các object còn thiếu, ví dụ Deployment sinh ReplicaSet, ReplicaSet sinh Pod. **Scheduler** theo dõi các Pod mới chưa được gán node và gán mỗi Pod cho một worker node. **Kubelet** trên node đó thấy Pod được giao cho mình, yêu cầu container runtime pull image và khởi động container, rồi báo trạng thái về API server; **kube-proxy** duy trì các network rule để Service trỏ được tới Pod.",
    k: [
      "API server xác thực, phân quyền, chạy admission control rồi ghi object vào etcd",
      "Controller manager tạo object con và kéo trạng thái thực về trạng thái mong muốn",
      "Scheduler gán Pod chưa có node cho một worker node",
      "Kubelet trên node đó gọi container runtime để pull image và chạy container",
    ],
  },
  "ckad/kubectl": {
    a: "Dùng lệnh imperative `kubectl create deployment <tên> --image=<image> --replicas=<n>` kèm hai cờ `--dry-run=client -o yaml` và chuyển hướng ra file, ví dụ `kubectl create deployment web --image=nginx --replicas=3 --dry-run=client -o yaml > deploy.yaml`. Cờ `--dry-run=client` khiến `kubectl` chỉ dựng object ở phía client chứ không tạo thật trong cluster, còn `-o yaml` in manifest ra. Sau đó mở file bằng vim để thêm những phần không có cờ dòng lệnh rồi chạy `kubectl apply -f deploy.yaml`. Trong phòng thi nên đặt sẵn `export do=\"--dry-run=client -o yaml\"` để chỉ cần gõ `$do`.",
    k: [
      "`kubectl create deployment <tên> --image=... --replicas=...`",
      "Thêm `--dry-run=client -o yaml` và chuyển hướng ra file để lấy manifest mà không tạo object",
      "Sửa file rồi `kubectl apply -f`; đặt biến `$do` để gõ nhanh hai cờ này",
    ],
  },
  "ckad/pods": {
    a: "Pod là một lớp bọc quanh container: ngoài việc chạy container, nó cho Kubernetes một chỗ để gắn các tính năng dùng chung như storage (Volume), dữ liệu cấu hình, địa chỉ IP, label và restart policy, những thứ mà một container trần của runtime không có. Pod cũng là đơn vị nhỏ nhất được lập lịch và quản lý vòng đời: các container trong cùng một Pod luôn chạy trên cùng một node, dùng chung network namespace (một địa chỉ IP, gọi nhau qua `localhost`) và chia sẻ được Volume, nhờ vậy mới dựng được init container và sidecar. Thông thường vẫn là một container cho mỗi Pod; nhiều container chỉ dùng khi chúng gắn chặt với nhau.",
    k: [
      "Pod là lớp bọc để gắn storage, cấu hình, IP, label cho container",
      "Pod là đơn vị lập lịch và vòng đời: các container trong Pod chạy cùng một node",
      "Container cùng Pod dùng chung network namespace (một IP, `localhost`) và Volume, nên làm được init container, sidecar",
    ],
  },
  "ckad/labels": {
    a: "Service không giữ danh sách Pod cố định mà dùng **label selector**: mọi Pod trong cùng namespace mang đủ các cặp key-value khai báo ở `spec.selector` và đang ready được đưa vào danh sách endpoint của Service, và danh sách này được tính lại liên tục. Vì vậy sửa label của một Pod đang chạy có hiệu lực ngay mà Pod không khởi động lại. Nếu label không còn khớp, Pod bị rút khỏi endpoint và thôi nhận traffic từ Service dù vẫn chạy; nếu Pod thuộc một ReplicaSet thì nó còn rời khỏi tầm kiểm soát của ReplicaSet, nên ReplicaSet tạo thêm một Pod mới để bù đủ số replica. Ngược lại, gán đúng label cho một Pod khác thì Pod đó lập tức nhận traffic.",
    k: [
      "Service chọn Pod bằng label selector (`spec.selector`), không theo tên hay địa chỉ IP",
      "Danh sách endpoint được tính lại liên tục, nên đổi label có hiệu lực ngay và Pod không khởi động lại",
      "Label hết khớp: Pod vẫn chạy nhưng thôi nhận traffic; ReplicaSet tạo Pod mới để bù",
    ],
  },
  "ckad/multi": {
    a: "**Init container** khai báo ở `spec.initContainers`, luôn chạy trước các container ứng dụng, lần lượt từng cái theo thứ tự trong manifest, cái trước kết thúc thành công thì cái sau mới bắt đầu; nếu một init container lỗi thì cả Pod được khởi động lại và mọi init container chạy lại từ đầu, vì thế logic của chúng nên idempotent. **Container chính** ở `spec.containers` chỉ khởi động sau khi mọi init container đã xong. **Sidecar** là container phụ chạy song song với container chính để làm việc hỗ trợ (đồng bộ file, xử lý log, watcher) và tiếp tục chạy trong suốt vòng đời của Pod; từ Kubernetes 1.29, sidecar được chính thức hoá dưới dạng một init container có `restartPolicy: Always`, khởi động trước container chính nhưng không kết thúc.",
    k: [
      "Init container: chạy trước, tuần tự, phải kết thúc thành công; lỗi thì Pod khởi động lại và chạy lại tất cả",
      "Container chính chỉ khởi động sau khi mọi init container đã xong",
      "Sidecar chạy song song với container chính suốt vòng đời của Pod để làm việc hỗ trợ",
    ],
  },
  "ckad/jobs": {
    a: "`spec.completions` là số lần workload phải kết thúc thành công thì Job mới được coi là hoàn thành; `spec.parallelism` là số Pod được phép chạy song song cùng lúc. Cả hai mặc định là 1, tức một Job không song song chạy một Pod và chờ một lần thành công. `spec.backoffLimit` là số lần Job thử lại khi workload thất bại trước khi Job bị coi là không thành công, mặc định là 6. Cách thử lại phụ thuộc `spec.template.spec.restartPolicy`, vốn chỉ được là `OnFailure` (chạy lại container trong cùng Pod) hoặc `Never` (tạo Pod mới).",
    k: [
      "`completions`: số lần kết thúc thành công cần đạt, mặc định 1",
      "`parallelism`: số Pod chạy song song cùng lúc, mặc định 1",
      "`backoffLimit`: số lần thử lại trước khi Job bị coi là thất bại, mặc định 6",
    ],
  },
  "ckad/volumes": {
    a: "Volume `emptyDir` chỉ được giữ trong suốt vòng đời của Pod: dữ liệu sống sót khi một container trong Pod crash và được kubelet khởi động lại, nhưng mất hẳn khi Pod bị xoá, bị thay bằng Pod mới hoặc bị chuyển sang node khác. PersistentVolumeClaim tách vòng đời của dữ liệu khỏi vòng đời của Pod: PVC là một yêu cầu về kích thước storage và access mode, được gắn kết với một PersistentVolume có vòng đời riêng (do administrator tạo sẵn hoặc được cấp động qua storage class), còn Pod chỉ mount PVC bằng Volume loại `persistentVolumeClaim`. Pod mới tham chiếu lại đúng PVC đó là thấy lại dữ liệu cũ.",
    k: [
      "`emptyDir` sống theo Pod: qua được lần container khởi động lại, mất khi Pod bị xoá hay bị thay thế",
      "PVC yêu cầu kích thước và access mode, được gắn kết với một PersistentVolume có vòng đời riêng",
      "Pod mount PVC bằng Volume loại `persistentVolumeClaim`; Pod mới dùng lại PVC là thấy lại dữ liệu",
    ],
  },
  "ckad/deployments": {
    a: "Khi Pod template thay đổi, Deployment tạo một ReplicaSet mới rồi chuyển dần replica theo từng đợt: tăng số Pod của ReplicaSet mới, giảm số Pod của ReplicaSet cũ, lặp lại cho tới khi ReplicaSet cũ về 0 và ReplicaSet mới đạt `spec.replicas`; trong lúc đó hai phiên bản cùng tồn tại. `maxSurge` là số Pod tối đa được tạo vượt quá số Pod mong muốn, `maxUnavailable` là số Pod tối đa được phép không khả dụng trong lúc cập nhật; cả hai nhận số nguyên hoặc tỷ lệ phần trăm và mặc định là 25%. Tăng `maxSurge` thì Pod mới được tạo sớm và nhiều hơn, tăng `maxUnavailable` thì Pod cũ bị tắt sớm hơn, nên rollout nhanh hơn; ví dụ `maxUnavailable: 40%` cho phép ReplicaSet cũ scale xuống 60% ngay khi bắt đầu.",
    k: [
      "ReplicaSet mới tăng dần, ReplicaSet cũ giảm dần về 0; hai phiên bản cùng tồn tại trong lúc rollout",
      "`maxSurge`: số Pod tối đa được tạo vượt quá số Pod mong muốn",
      "`maxUnavailable`: số Pod tối đa được phép không khả dụng trong lúc cập nhật",
      "Cả hai mặc định 25%, nhận số nguyên hoặc phần trăm, và quyết định tốc độ rollout",
    ],
  },
  "ckad/strategies": {
    a: "Tạo hai Deployment, mỗi cái đại diện một phiên bản ứng dụng: Deployment của bản cũ giữ nhiều replica (ví dụ 4), Deployment của bản mới chỉ có ít replica (ví dụ 1). Pod template của cả hai mang cùng một label (ví dụ `app: httpd`) và một Service duy nhất chọn đúng label chung đó, nên Service gửi request tới Pod của cả hai phiên bản; tỷ lệ traffic vào bản mới xấp xỉ tỷ lệ số replica, ở đây khoảng một phần năm. Khi bản mới đạt tiêu chí thành công thì tăng dần replica của Deployment mới và giảm của Deployment cũ cho tới khi tắt hẳn bản cũ.",
    k: [
      "Hai Deployment cho hai phiên bản, bản mới có ít replica hơn",
      "Pod template của cả hai dùng chung label mà một Service duy nhất chọn",
      "Tỷ lệ traffic xấp xỉ tỷ lệ replica; tăng dần bản mới, giảm bản cũ đến khi tắt hẳn",
    ],
  },
  "ckad/helm": {
    a: "**Helm** hợp khi cần đóng gói và phân phối: cài một ứng dụng có sẵn từ chart repository, truyền giá trị cấu hình vào template, rồi nâng cấp hay gỡ theo từng release có phiên bản. **Kustomize** hợp khi đã có các manifest YAML của riêng mình và chỉ cần sinh, kết hợp hoặc tùy chỉnh chúng cho từng môi trường; nó tích hợp sẵn trong `kubectl` (`kubectl apply -k`) và không dùng templating engine. Helm ghi trạng thái của mỗi release vào chính cluster, mặc định là một Secret trong namespace của release, nhờ đó có `helm list`, `helm upgrade`, `helm rollback`. Kustomize không lưu trạng thái nào trong cluster: nguồn sự thật là các file manifest cùng `kustomization.yaml`, lịch sử thay đổi theo dõi bằng commit hoặc tag của Git.",
    k: [
      "Helm: đóng gói, phân phối, cài chart có sẵn và quản lý vòng đời theo release",
      "Kustomize: sinh, kết hợp, tùy chỉnh manifest sẵn có theo môi trường; có sẵn trong `kubectl`, không template",
      "Helm lưu trạng thái release trong cluster (Secret trong namespace của release)",
      "Kustomize không lưu trạng thái trong cluster; lịch sử nằm ở file và Git",
    ],
  },
  "ckad/probes": {
    a: "**Liveness probe** thất bại thì Kubernetes coi ứng dụng không còn khoẻ và khởi động lại container. **Readiness probe** thất bại thì container không bị khởi động lại; Pod chỉ bị đánh dấu chưa sẵn sàng và bị rút khỏi danh sách endpoint của Service, nên không nhận traffic cho tới khi probe thành công trở lại (probe này vẫn chạy định kỳ sau khi ứng dụng đã khởi động xong). **Startup probe** hoãn liveness probe cho tới khi ứng dụng khởi động xong; nếu ứng dụng không khởi động được trong khung thời gian đã đặt thì container bị kill.",
    k: [
      "Liveness thất bại: khởi động lại container",
      "Readiness thất bại: không khởi động lại, chỉ ngừng nhận traffic qua Service",
      "Startup: hoãn liveness cho tới khi ứng dụng lên; quá thời hạn thì kill container",
    ],
  },
  "ckad/debug": {
    a: "Bắt đầu bằng `kubectl get pods` để xem các cột `READY`, `STATUS`, `RESTARTS`, rồi `kubectl describe pod <tên>` để đọc phần Events, `Last State`, exit code và lý do (ví dụ `OOMKilled`), đồng thời soi lại command, args, image và cấu hình liveness probe. Tiếp theo đọc log bằng `kubectl logs <tên>`; vì container đã bị restart nên dùng thêm `kubectl logs <tên> --previous` để lấy log của lần chạy ngay trước khi crash, và `-c <container>` nếu Pod có nhiều container. `CrashLoopBackOff` nghĩa là ứng dụng hoặc command trong container cứ crash rồi được chạy lại, nên nguyên nhân thường là command sai, thiếu cấu hình hoặc image không chạy được. `kubectl exec` ít khi dùng được vì container không sống đủ lâu; khi đó thử chạy riêng image hoặc dùng `kubectl debug`.",
    k: [
      "`kubectl get pods` rồi `kubectl describe pod`: xem Events, Last State, exit code, lý do",
      "`kubectl logs`, và `--previous` để lấy log của lần chạy trước khi crash",
      "Nguyên nhân thường gặp: command hoặc args sai, thiếu cấu hình, image không chạy được, liveness probe sai",
    ],
  },
  "ckad/deprecation": {
    a: "Có hai dấu hiệu khác nhau. API mới chỉ **deprecated** thì object vẫn được tạo nhưng `kubectl` in một dòng `Warning` nêu phiên bản sẽ gỡ và API thay thế. API **đã bị gỡ** thì lệnh thất bại với lỗi dạng `no matches for kind \"ClusterRole\" in version \"rbac.authorization.k8s.io/v1beta1\"`, không hề nhắc tới deprecation. Cách sửa: tìm đúng API version đó trong Deprecated API Migration Guide để biết API thay thế, đối chiếu với `kubectl api-versions` xem cluster đang phục vụ version nào, rồi gán `apiVersion` mới trong manifest (chỉnh cả các field đã đổi nếu có) và apply lại.",
    k: [
      "Deprecated: vẫn tạo được, kèm `Warning`; đã gỡ: lỗi `no matches for kind ... in version ...`",
      "Tra Deprecated API Migration Guide để biết API thay thế",
      "Kiểm tra bằng `kubectl api-versions`, sửa `apiVersion` trong manifest rồi apply lại",
    ],
  },
  "ckad/configmaps": {
    a: "Environment variable được nạp đúng một lần lúc container khởi động: sửa ConfigMap sau đó không làm đổi giá trị trong các Pod đang chạy, container chỉ thấy giá trị mới khi nó được khởi động lại hoặc Pod được tạo lại (ví dụ bằng `kubectl rollout restart`). Mount ConfigMap dưới dạng Volume thì mỗi key thành một file, và kubelet tự cập nhật nội dung file sau một độ trễ ngắn mà không cần khởi động lại Pod; tuy vậy ứng dụng phải tự đọc lại file thì mới dùng được giá trị mới. Ngoại lệ: file được mount bằng `subPath` không được cập nhật khi ConfigMap thay đổi.",
    k: [
      "Environment variable chỉ nạp lúc container khởi động; muốn giá trị mới phải khởi động lại container hoặc tạo lại Pod",
      "Volume: file được kubelet tự cập nhật sau một độ trễ, không cần khởi động lại Pod",
      "Ứng dụng phải tự đọc lại file; mount bằng `subPath` thì không được cập nhật",
    ],
  },
  "ckad/resources": {
    a: "Memory là tài nguyên không nén được: container dùng quá memory limit thì process của nó bị kết liễu (OOM kill), container hiện lý do `OOMKilled` ở `Last State` và được khởi động lại theo restart policy; lặp lại nhiều lần thì Pod rơi vào `CrashLoopBackOff`. CPU là tài nguyên nén được: container chạm CPU limit không bị kill mà chỉ bị bóp (throttle), tức bị cắt bớt thời gian CPU nên chạy chậm đi. Vì vậy vượt memory limit biểu hiện bằng số lần restart tăng, còn chạm CPU limit biểu hiện bằng độ trễ tăng trong khi Pod vẫn `Running`. Cách xử lý cũng khác: `OOMKilled` thì tăng memory limit hoặc sửa memory leak, còn bị throttle thì nới CPU limit.",
    k: [
      "Vượt memory limit: process bị OOM kill, trạng thái `OOMKilled`, container khởi động lại",
      "Chạm CPU limit: bị throttle, chạy chậm đi nhưng không bị kill",
      "Lý do: memory không nén được, CPU nén được",
    ],
  },
  "ckad/secctx": {
    a: "`runAsNonRoot: true` chặn rủi ro tiến trình trong container chạy bằng user root: container sẽ không được khởi động nếu image chạy bằng root, nhờ đó kẻ chiếm được ứng dụng không có sẵn quyền root để lợi dụng. `capabilities` chia quyền root thành từng đặc quyền nhỏ của kernel; `drop` (thường là `ALL`) rồi chỉ `add` thứ thật cần sẽ chặn việc lạm dụng những đặc quyền như `NET_ADMIN` hay `SYS_ADMIN`, kể cả khi tiến trình là root. `readOnlyRootFilesystem: true` chặn việc ghi lên filesystem gốc của container, nên kẻ tấn công không thả được mã độc và không sửa được binary hay cấu hình; chỗ nào ứng dụng cần ghi thì mount `emptyDir`. Cả ba đặt trong `securityContext`; `capabilities` và `readOnlyRootFilesystem` chỉ có ở cấp container.",
    k: [
      "`runAsNonRoot`: không cho container chạy bằng root; image chạy root thì container không khởi động",
      "`capabilities`: bỏ bớt đặc quyền kernel của tiến trình (drop `ALL`, chỉ add thứ cần)",
      "`readOnlyRootFilesystem`: chặn ghi vào filesystem gốc, không thả hay sửa được file thực thi",
    ],
  },
  "ckad/auth": {
    a: "Pod gọi API server bằng danh tính của **service account** gán cho nó qua `spec.serviceAccountName`; nếu không gán tường minh thì đó là service account `default` của namespace, vốn không xem hay sửa được resource nào ngoài việc lấy thông tin cơ bản về cluster. Token của service account được tự động mount vào container tại `/var/run/secrets/kubernetes.io/serviceaccount/token` và được gửi làm bearer token trong header `Authorization`; quyền thật sự đến từ Role gắn với service account qua RoleBinding. Kiểm tra bằng `kubectl auth can-i <verb> <resource> --as=system:serviceaccount:<namespace>:<tên> -n <namespace>`, hoặc thêm `--list` để liệt kê mọi quyền.",
    k: [
      "Danh tính là service account của Pod; không gán thì dùng `default` của namespace",
      "Token được mount tại `/var/run/secrets/kubernetes.io/serviceaccount/token`, gửi làm bearer token",
      "`kubectl auth can-i ... --as=system:serviceaccount:<ns>:<sa>` (thêm `--list` để xem tất cả)",
    ],
  },
  "ckad/crd": {
    a: "CRD thêm vào API server một kiểu resource mới: group, version, kind, tên gọi và schema để validate. Ngay sau đó API server phục vụ endpoint cho kiểu này, nên `kubectl get`, `create`, `describe` các custom object hoạt động như với primitive có sẵn và dữ liệu được lưu vào etcd. Nhưng CRD chỉ là schema, tức bản thiết kế cho dữ liệu: tạo một custom object mới chỉ là ghi lại một trạng thái mong muốn. Cluster chỉ hành xử khác đi khi có một **controller** theo dõi các object đó và chạy logic reconciliation để biến chúng thành hành động thật; cặp CRD cộng controller chính là operator pattern.",
    k: [
      "CRD đăng ký kiểu resource mới (group, version, kind, schema) và endpoint API tương ứng",
      "Custom object chỉ là dữ liệu trạng thái mong muốn lưu trong etcd",
      "Phải có controller chạy reconciliation thì mới có hành vi; CRD cộng controller là operator pattern",
    ],
  },
  "ckad/services": {
    a: "Ba Service type được xây chồng lên nhau, type sau mang cả đặc tính của type trước. `ClusterIP` (mặc định) cấp cho Service một địa chỉ IP ảo ổn định chỉ truy cập được từ bên trong cluster. `NodePort` vẫn có ClusterIP đó và mở thêm một port tĩnh trong khoảng 30000 đến 32767 trên địa chỉ IP của mỗi node, nên truy cập được cả từ trong lẫn ngoài cluster. `LoadBalancer` gồm cả NodePort và ClusterIP, đồng thời cấp phát một load balancer bên ngoài của nhà cung cấp cloud, có địa chỉ IP riêng để phân phối request tới các node. Vì thế một Service `LoadBalancer` vẫn gọi được bằng ClusterIP từ trong cluster và bằng IP node kèm node port từ bên ngoài.",
    k: [
      "ClusterIP: IP ảo nội bộ, chỉ truy cập từ bên trong cluster",
      "NodePort = ClusterIP + một port tĩnh 30000–32767 trên mỗi node",
      "LoadBalancer = NodePort + ClusterIP + load balancer bên ngoài của nhà cung cấp cloud",
    ],
  },
  "ckad/ingress": {
    a: "Trước hết cluster phải có một **Ingress controller** đang chạy (ví dụ NGINX Ingress Controller trong namespace `ingress-nginx`): object Ingress chỉ là tập rule, chính controller mới đánh giá rule và định tuyến traffic, thiếu nó thì Ingress vẫn được tạo nhưng không có tác dụng. Ingress phải trỏ tới đúng controller qua `spec.ingressClassName`, hoặc cluster có một Ingress class được đánh dấu mặc định bằng annotation `ingressclass.kubernetes.io/is-default-class: \"true\"`. Mỗi rule phải trỏ tới một Service tồn tại trong cùng namespace, đúng tên và port, và Service đó phải có Pod ready phía sau. Cuối cùng controller phải được expose ra ngoài (thường qua load balancer) và host trong rule phải phân giải về địa chỉ đó.",
    k: [
      "Ingress controller đang chạy; thiếu nó thì Ingress chỉ là dữ liệu",
      "Ingress class khớp qua `spec.ingressClassName`, hoặc có Ingress class mặc định",
      "Service backend cùng namespace, đúng tên và port, có Pod ready làm endpoint",
      "Controller được expose ra ngoài và host phân giải về địa chỉ của nó",
    ],
  },
  "ckad/netpol": {
    a: "Khi namespace chưa có NetworkPolicy nào, giao tiếp Pod-to-Pod không bị hạn chế: mọi Pod nhận được traffic từ mọi Pod khác, kể cả khác namespace, và gửi đi đâu cũng được. Policy đầu tiên chỉ ảnh hưởng tới những Pod được `spec.podSelector` của nó chọn: các Pod đó bị cô lập theo chiều khai báo trong `policyTypes` (ingress, egress hoặc cả hai) và từ đó chỉ còn traffic được rule cho phép tường minh; Pod không bị policy nào chọn vẫn mở như cũ. Network policy mang tính cộng dồn và chỉ có rule cho phép, nên thông lệ là tạo một policy deny mặc định với `podSelector: {}` rồi mở dần từng luồng cần thiết. Tất cả chỉ có hiệu lực khi cluster có network policy controller, ví dụ CNI Cilium.",
    k: [
      "Mặc định: giao tiếp Pod-to-Pod không hạn chế, kể cả xuyên namespace",
      "Policy đầu tiên cô lập các Pod được `podSelector` chọn theo chiều trong `policyTypes`; chỉ traffic được cho phép mới qua",
      "Policy cộng dồn, chỉ có rule cho phép; Pod không bị chọn vẫn mở",
      "Cần network policy controller (CNI hỗ trợ) thì policy mới được thực thi",
    ],
  },
  "ckad/review": {
    a: "Không có đáp án chung: domain chậm nhất là domain mà thời gian làm bài bấm giờ vượt chỉ tiêu nhiều nhất, chứ không phải domain có cảm giác khó nhất. Cách đo là bấm giờ từng câu theo năm domain (Design and Build 20%, Deployment 20%, Observability and Maintenance 15%, Environment, Configuration and Security 25%, Services and Networking 20%) rồi so với mốc: trung bình khoảng 6 phút mỗi câu, câu cơ bản như tạo Pod, Deployment, Service, ConfigMap dưới 2 phút, gỡ `CrashLoopBackOff`, `ImagePullBackOff`, `Pending` dưới 3 phút. Số đo thứ hai là điểm theo domain và số câu phải flag trong một đề mock 2 giờ. Scenario nào mất gấp đôi thời gian chuẩn thì ghi vào sổ lỗi và làm lại sau 2 ngày; khi hai domain chậm ngang nhau thì ưu tiên domain nặng điểm hơn.",
    k: [
      "Đo bằng thời gian bấm giờ từng câu theo domain, không theo cảm giác",
      "Mốc so sánh: khoảng 6 phút mỗi câu, câu cơ bản dưới 2 phút, câu gỡ lỗi dưới 3 phút",
      "Đối chiếu thêm điểm theo domain và số câu bị flag trong đề mock 2 giờ",
      "Ưu tiên luyện lại domain vừa chậm vừa nặng điểm (Environment, Configuration and Security 25%)",
    ],
  },
  "ckad/mock": {
    a: "Bỏ qua (flag) một câu khi đã bí quá khoảng 6–7 phút, tức vượt mức trung bình 6 phút mỗi câu, hoặc khi câu vừa khó vừa ít điểm; dành 15 phút cho một câu 4% điểm là sai lầm điển hình. Quy tắc quay lại là chia 2 giờ thành hai lượt: lượt 1 khoảng 80 phút làm hết câu dễ và trung bình, lượt 2 khoảng 30 phút quay lại các câu đã flag, câu nhiều điểm làm trước, và 10 phút cuối để verify các câu điểm cao. Mỗi lần quay lại một câu phải chuyển đúng context và namespace của câu đó trước khi gõ lệnh, vì làm đúng ở sai cluster vẫn mất trắng điểm.",
    k: [
      "Flag khi bí quá khoảng 6–7 phút, hoặc khi câu khó mà ít điểm",
      "Lượt 1 khoảng 80 phút cho câu dễ và trung bình, lượt 2 khoảng 30 phút cho câu đã flag, 10 phút cuối verify",
      "Khi quay lại: câu nhiều điểm trước, và chuyển đúng context, namespace của câu đó",
    ],
  },
};
