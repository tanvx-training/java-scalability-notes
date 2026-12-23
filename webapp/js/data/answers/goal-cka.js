// Đáp án mẫu cho câu tự kiểm — roadmap CKA (cka).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cka/exam": {
    a: "Trong lúc thi được mở tài liệu chính thức của Kubernetes, gồm sổ tay tham khảo `kubernetes.io/docs` và blog `kubernetes.io/blog`, cùng tài liệu Helm tại `helm.sh/docs`; được sao chép code từ đó vào terminal, nhưng YAML dán vào có thể mất thụt đầu dòng và phải tự chỉnh lại. Alias `k` cho `kubectl` và tự động hoàn thành đã được môi trường thi bật sẵn, nên thứ đáng đặt ngay phút đầu là các biến rút gọn những cờ hay gõ: `export do=\"--dry-run=client -o yaml\"` để sinh manifest, `export now=\"--force --grace-period=0\"` để xoá nhanh, cùng `set tabstop=2 expandtab shiftwidth=2` trong `~/.vimrc`. Trên máy luyện tập thì tự đặt `alias k=kubectl`.",
    k: [
      "Được mở `kubernetes.io/docs`, `kubernetes.io/blog` và `helm.sh/docs`",
      "Alias `k` và tự động hoàn thành đã có sẵn trong môi trường thi",
      "Đặt `$do` (`--dry-run=client -o yaml`), `$now` (`--force --grace-period=0`) và cấu hình vim 2 dấu cách",
    ],
  },
  "cka/linux": {
    a: "Đọc `systemctl status <unit>` trước, vì nó cho bức tranh tổng quát trong một màn hình: dòng `Loaded` (tệp unit nào, có `enabled` không), dòng `Active` (`active (running)`, `inactive`, `failed` hay `activating (auto-restart)`), PID chính, exit code và vài dòng log cuối. Nếu `Active` không phải `active (running)` thì chuyển sang `journalctl -u <unit>` (thêm `-n 50`, `-f` hoặc `--since`) để đọc đủ log và tìm dòng lỗi đầu tiên trước khi dịch vụ thoát: sai đường dẫn `ExecStart`, sai cờ, thiếu tệp cấu hình, lỗi quyền, cổng đã bị chiếm. Sửa tệp unit xong phải `systemctl daemon-reload` rồi `systemctl restart`, và `systemctl enable --now` nếu dịch vụ chưa được bật cùng máy.",
    k: [
      "`systemctl status` trước: xem `Loaded`/`enabled`, `Active`, exit code và vài dòng log cuối",
      "Sau đó `journalctl -u <unit>` để đọc đủ log và tìm dòng lỗi đầu tiên",
      "Sửa unit xong phải `daemon-reload` rồi `restart`; `enable` để dịch vụ tự chạy khi boot",
    ],
  },
  "cka/linuxnet": {
    a: "Mỗi network namespace có card, địa chỉ IP, bảng route và iptables riêng, nên gói tin chỉ rời được namespace qua một card ảo nối ra ngoài. Thành phần nối là cặp **veth**: hai card ảo dính nhau như một sợi dây, gói vào đầu này thì ra đầu kia. Hai namespace nối trực tiếp thì bảng route của namespace nguồn chọn card veth, gói sang đầu veth bên kia và vào ngăn xếp mạng của namespace đích. Khi có nhiều namespace, như các Pod trên một node, đầu còn lại của mỗi veth nằm ở namespace gốc của host và cắm vào một **bridge**; gói đi từ `eth0` của Pod nguồn, qua veth, tới bridge, sang veth của Pod đích rồi vào `eth0` của nó. Nếu hai bên khác subnet thì host còn phải định tuyến: cần bật `net.ipv4.ip_forward` và gói đi qua chain `FORWARD` của iptables.",
    k: [
      "Mỗi namespace có card, IP, bảng route, iptables riêng",
      "Cặp veth là sợi dây nối: một đầu trong namespace, đầu kia ở namespace khác hoặc trên host",
      "Nhiều namespace: các đầu veth phía host cắm vào một bridge để chuyển tiếp",
      "Khác subnet thì host định tuyến: cần `ip_forward` và gói đi qua chain `FORWARD`",
    ],
  },
  "cka/runtime": {
    a: "kubelet nói chuyện với containerd qua **CRI** (Container Runtime Interface), một API gRPC trên Unix socket của runtime, với containerd là `unix:///run/containerd/containerd.sock`; qua đó kubelet yêu cầu tạo sandbox của Pod, pull image, tạo, chạy và dừng container. `crictl` là công cụ dòng lệnh gọi chính API CRI đó ngay trên node, nên vẫn dùng được khi API server đã chết và `kubectl` vô dụng: `crictl ps -a` cho biết container nào, kể cả của static Pod như kube-apiserver hay etcd, đang chạy hay đã `Exited`; `crictl logs <id>` đọc log của nó; `crictl pods` và `crictl inspect <id>` xem sandbox và cấu hình. Phải chạy bằng root trên đúng node chứa container cần xem.",
    k: [
      "Qua CRI: API gRPC trên Unix socket của containerd (`/run/containerd/containerd.sock`)",
      "`crictl` gọi thẳng CRI trên node, không cần API server",
      "`crictl ps -a` tìm container đã `Exited`, `crictl logs <id>` đọc lỗi của thành phần control plane",
    ],
  },
  "cka/components": {
    a: "Pod đang chạy không bị ảnh hưởng: chúng đã được gán node, và việc giữ container sống là của kubelet cùng container runtime trên node đó, nên container crash vẫn được khởi động lại. Pod mới tạo, dù tạo trực tiếp hay do Deployment, ReplicaSet, Job sinh ra, vẫn được API server nhận và lưu vào etcd, nhưng không có ai gán node cho chúng, vì scheduler chính là tiến trình theo dõi các Pod chưa được gán node; chúng nằm mãi ở `Pending` và không có event `Scheduled`. Hệ quả là Pod của một node hỏng cũng không được chạy lại ở node khác. Ngoại lệ là Pod đã chỉ định sẵn `spec.nodeName` và static Pod, vì hai loại này không đi qua scheduler. Bật lại scheduler thì các Pod `Pending` được lập lịch ngay.",
    k: [
      "Pod đang chạy vẫn chạy: kubelet và container runtime trên node lo việc đó",
      "Pod mới được tạo và lưu nhưng không được gán node, kẹt ở `Pending`",
      "Ngoại lệ: Pod đặt sẵn `nodeName` và static Pod không cần scheduler",
    ],
  },
  "cka/kubeadm": {
    a: "`kubeadm init` chạy trên node control plane: kiểm tra preflight, sinh CA và chứng chỉ trong `/etc/kubernetes/pki`, viết các tệp kubeconfig như `admin.conf`, viết manifest static Pod của API server, controller manager, scheduler và etcd vào `/etc/kubernetes/manifests` để kubelet khởi động chúng, tạo bootstrap token, cài CoreDNS và kube-proxy, rồi in ra lệnh `kubeadm join`. Sau đó còn phải chép `admin.conf` vào `$HOME/.kube/config` và cài một plug-in CNI thì node mới `Ready`. Worker node cần có sẵn container runtime, `kubelet` và `kubeadm`, kết nối được tới API server ở cổng 6443, rồi chạy `kubeadm join <địa chỉ>:6443 --token <token> --discovery-token-ca-cert-hash sha256:<hash>`; mất lệnh này thì lấy lại bằng `kubeadm token create --print-join-command`.",
    k: [
      "`init`: preflight, sinh chứng chỉ và kubeconfig, viết manifest static Pod của control plane, tạo token, cài CoreDNS và kube-proxy",
      "Sau `init`: chép `admin.conf` vào `$HOME/.kube/config` và cài plug-in CNI",
      "Worker cần container runtime, kubelet, kubeadm và lệnh `kubeadm join` kèm token cùng hash của CA",
      "Lấy lại lệnh join: `kubeadm token create --print-join-command`",
    ],
  },
  "cka/upgrade": {
    a: "Nâng cấp các node control plane trước, worker sau, lần lượt từng node. Trên node control plane: nâng `kubeadm`, chạy `kubeadm upgrade plan` rồi `kubeadm upgrade apply v<phiên bản>`, `kubectl drain` node, nâng `kubelet` và `kubectl`, `systemctl daemon-reload` và `systemctl restart kubelet`, rồi `kubectl uncordon`. Trên mỗi worker: nâng `kubeadm`, chạy `kubeadm upgrade node`, drain, nâng `kubelet` và `kubectl`, khởi động lại kubelet, uncordon. Chỉ nên đi từ một phiên bản minor lên minor kế tiếp (ví dụ 1.31 lên 1.32) hoặc lên patch cao hơn: các thành phần chỉ được bảo đảm tương thích trong một độ lệch phiên bản hẹp và mỗi minor có thể gỡ API cũ hay đổi cấu hình, nên nhảy cóc bỏ qua các bước chuyển đổi trung gian và dễ gây tác dụng phụ không mong muốn.",
    k: [
      "Control plane trước, worker sau, từng node một",
      "Control plane: nâng kubeadm, `upgrade plan`, `upgrade apply`, drain, nâng kubelet và kubectl, restart kubelet, uncordon",
      "Worker dùng `kubeadm upgrade node` thay cho `upgrade apply`",
      "Chỉ lên minor kế tiếp: tương thích giữa các thành phần và việc gỡ API chỉ được bảo đảm theo từng bước",
    ],
  },
  "cka/etcd": {
    a: "Lệnh `etcdutl snapshot restore <file> --data-dir=<thư mục mới>` chỉ giải nén dữ liệu ra một thư mục mới, ví dụ `/var/lib/from-backup`; tiến trình etcd đang chạy chưa hề dùng nó. Phải sửa manifest static Pod `/etc/kubernetes/manifests/etcd.yaml`: đổi `hostPath.path` của volume tên `etcd-data` từ `/var/lib/etcd` sang thư mục vừa khôi phục. kubelet thấy manifest đổi sẽ tạo lại Pod etcd trỏ vào dữ liệu mới, và API server, vốn chỉ đọc ghi trạng thái qua etcd, tự phục vụ dữ liệu đã khôi phục mà không cần sửa gì trong manifest của nó. Nếu Pod etcd không chuyển sang `Running` thì xoá thủ công bằng `kubectl delete pod etcd-<tên node> -n kube-system` để nó được tạo lại.",
    k: [
      "Restore chỉ giải nén dữ liệu ra `--data-dir` mới, etcd chưa dùng nó",
      "Sửa `/etc/kubernetes/manifests/etcd.yaml`: `hostPath.path` của volume `etcd-data` trỏ sang thư mục mới",
      "kubelet tạo lại Pod etcd; API server tự thấy dữ liệu mới, không phải sửa manifest của nó",
    ],
  },
  "cka/rbac": {
    a: "Cần hai phần tách biệt: danh tính để qua bước xác thực và quyền để qua bước ủy quyền. Danh tính là một chứng chỉ client do CA của cluster ký: tạo khoá riêng và CSR bằng `openssl` (tên người dùng nằm ở CN), gửi lên dưới dạng object CertificateSigningRequest, phê duyệt bằng `kubectl certificate approve` rồi lấy chứng chỉ về. Trong kubeconfig: đăng ký người dùng bằng `kubectl config set-credentials <tên> --client-key=... --client-certificate=... --embed-certs=true`, tạo context nối cluster với người dùng và namespace, rồi `kubectl config use-context`. Về quyền: tạo Role hoặc ClusterRole với đúng verb và resource cần, rồi RoleBinding hoặc ClusterRoleBinding gắn nó với tên người dùng; chưa có binding thì request qua được xác thực nhưng bị từ chối. Kiểm tra bằng `kubectl auth can-i <verb> <resource> --as <tên>`.",
    k: [
      "Chứng chỉ client do CA của cluster ký: khoá và CSR, object CertificateSigningRequest, approve",
      "kubeconfig: `set-credentials`, context nối cluster với người dùng và namespace, `use-context`",
      "Role/ClusterRole cùng RoleBinding/ClusterRoleBinding gắn với tên người dùng",
      "Kiểm tra bằng `kubectl auth can-i ... --as <tên>`",
    ],
  },
  "cka/extend": {
    a: "Helm chart là một gói manifest có template: `helm install` hay `helm upgrade` thay giá trị vào template và tạo các đối tượng trong cluster mỗi lần có người chạy lệnh, sau đó Helm không theo dõi gì nữa. **Operator** gồm một hoặc nhiều CRD cùng một controller chạy liên tục trong cluster: controller tương tác với API Kubernetes và chạy logic reconciliation để kéo trạng thái thực của các custom resource về trạng thái mong muốn, nhờ đó tự động hoá những tác vụ lẽ ra con người phải làm như triển khai, cấu hình, scaling, nâng cấp. Điểm cốt lõi: chart là cơ chế đóng gói và cài đặt, còn operator là logic vận hành sống trong cluster. Hai thứ không loại trừ nhau, vì operator thường được cài bằng chính một Helm chart.",
    k: [
      "Helm chart: gói manifest có template, áp dụng mỗi lần chạy lệnh, không theo dõi sau đó",
      "Operator = CRD + controller chạy liên tục logic reconciliation trên custom resource",
      "Operator tự động hoá việc vận hành; thường được cài bằng Helm chart",
    ],
  },
  "cka/ha": {
    a: "Triệu chứng đầu tiên thường là `kubectl` không dùng được nữa với lỗi x509 kiểu `certificate has expired or is not yet valid`, vì chứng chỉ client trong `admin.conf` hoặc chứng chỉ phục vụ của API server đã hết hạn; các thành phần control plane cũng không xác thực được với nhau. Kiểm tra hạn bằng `kubeadm certs check-expiration`, hoặc `openssl x509 -in <tệp> -noout -enddate` cho từng chứng chỉ; chứng chỉ do kubeadm cấp cho control plane có hạn một năm. Gia hạn bằng `kubeadm certs renew all` trên từng node control plane, sau đó khởi động lại các static Pod của control plane để chúng nạp chứng chỉ mới và chép lại `/etc/kubernetes/admin.conf` vào `$HOME/.kube/config`. Nâng cấp cluster bằng kubeadm cũng tự gia hạn các chứng chỉ này.",
    k: [
      "Triệu chứng: `kubectl` báo lỗi x509 `certificate has expired`, thành phần control plane không xác thực được với nhau",
      "Kiểm tra: `kubeadm certs check-expiration`; chứng chỉ kubeadm cấp có hạn một năm",
      "Gia hạn: `kubeadm certs renew all`, rồi khởi động lại static Pod control plane và chép lại `admin.conf`",
    ],
  },
  "cka/deployments": {
    a: "Deployment sở hữu ReplicaSet, ReplicaSet sở hữu Pod; quan hệ này ghi ở `metadata.ownerReferences`, còn việc nhận Pod dựa trên label selector. Deployment không tự tạo Pod: nó ủy thác cho ReplicaSet giữ đúng số replica, còn mình lo rollout bằng cách tạo một ReplicaSet mới mỗi khi Pod template thay đổi, tăng dần ReplicaSet mới và giảm ReplicaSet cũ. Mỗi thay đổi là một revision trong lịch sử rollout, mặc định giữ tối đa 10 (`spec.revisionHistoryLimit`). `kubectl rollout undo` (thêm `--to-revision=N` để chọn) chỉ hoàn nguyên `.spec.template` của Deployment về revision cũ rồi thực hiện một rolling update; số replica và các thiết lập khác giữ nguyên, dữ liệu bền vững không được khôi phục, và revision cũ được đánh số lại thành revision mới nhất.",
    k: [
      "Deployment sở hữu ReplicaSet, ReplicaSet sở hữu Pod (ownerReferences, label selector)",
      "Mỗi thay đổi Pod template sinh một ReplicaSet mới và một revision (giữ mặc định 10)",
      "`rollout undo` chỉ đưa `.spec.template` về revision cũ bằng một rolling update",
      "Rollback không đổi số replica, không khôi phục dữ liệu bền vững",
    ],
  },
  "cka/daemon": {
    a: "DaemonSet không có số replica: trong mỗi lượt của vòng lặp điều hòa, DaemonSet controller kiểm tra rằng mỗi node đủ điều kiện có đúng một pod khớp label selector, tạo pod cho node mới gia nhập và xoá pod của node bị gỡ. Tập node đủ điều kiện được thu hẹp bằng `spec.template.spec.nodeSelector` và bằng taint: node có taint mà Pod template không có toleration tương ứng thì không nhận pod, đó là lý do mặc định daemon Pod không chạy trên control plane node. Controller gắn pod với node bằng cách thêm `nodeAffinity` trỏ tới đúng node đó vào từng pod và để trống `nodeName`, còn việc lập lịch do Scheduler thực hiện; ở các phiên bản Kubernetes cũ, controller tự ghi `spec.nodeName`.",
    k: [
      "Controller bảo đảm mỗi node đủ điều kiện có đúng một pod, theo node gia nhập hay rời cluster",
      "Thu hẹp tập node bằng `nodeSelector` trong Pod template và bằng taint, toleration",
      "Controller thêm `nodeAffinity` cho từng pod; Scheduler mới là bên lập lịch pod lên node",
    ],
  },
  "cka/resources": {
    a: "HPA cần hai thứ: **Metrics Server** đã được cài để cung cấp metric CPU và memory của Pod, và container trong Pod template phải định nghĩa resource request cho đúng tài nguyên dùng để scale (`resources.requests.cpu` hoặc `resources.requests.memory`), vì mức sử dụng được tính theo phần trăm của request. Thiếu một trong hai thì cột `TARGETS` hiện `<unknown>` và HPA không scale. Công thức: số replica mong muốn = ceil(số replica hiện tại × giá trị metric hiện tại / giá trị metric mục tiêu), trong đó metric là mức sử dụng trung bình trên mọi replica, và kết quả bị chặn trong khoảng `minReplicas` đến `maxReplicas`. Ví dụ 4 replica đang dùng trung bình 90% CPU với mục tiêu 60% thì cần ceil(4 × 90 / 60) = 6 replica.",
    k: [
      "Cần Metrics Server để có metric sử dụng của Pod",
      "Container phải định nghĩa resource request, vì mức sử dụng tính theo phần trăm của request",
      "desired = ceil(current × metric hiện tại / metric mục tiêu), chặn trong khoảng min–max replica",
    ],
  },
  "cka/scheduling": {
    a: "Hai cơ chế ngược chiều nhau. **Taint** đặt trên node và là node đẩy lùi Pod: mọi Pod không có **toleration** khớp đều bị chặn khỏi node đó (`NoSchedule`), bị tránh nếu có thể (`PreferNoSchedule`), hoặc còn bị trục xuất khi đang chạy (`NoExecute`). **Node affinity** khai báo trên Pod và là Pod tự kéo mình về phía các node mang label nhất định. Vì thế toleration chỉ là giấy phép chứ không phải chỉ dẫn: Pod có toleration vẫn có thể được lập lịch lên node khác không có taint. Muốn dành riêng một nhóm node cho một nhóm Pod phải dùng cả hai: taint node để đẩy Pod lạ ra, và node affinity (hoặc `nodeSelector`) trên Pod để kéo Pod về đúng các node đó.",
    k: [
      "Taint: node đẩy lùi Pod, trừ Pod có toleration khớp",
      "Node affinity: Pod tự chọn (kéo về) node theo label",
      "Toleration chỉ cho phép chứ không bắt buộc Pod lên node bị taint",
      "Dành riêng node: taint cộng node affinity hoặc `nodeSelector`",
    ],
  },
  "cka/pv": {
    a: "PVC ở `Pending` nghĩa là chưa gắn kết được với PersistentVolume nào. Bắt đầu bằng `kubectl describe pvc <tên>` để đọc Events, rồi kiểm theo thứ tự: (1) storage class, tức `storageClassName` của PVC có tồn tại và khớp với của PV không, và nếu trông vào cấp phát động thì cluster có storage class mặc định hay provisioner hoạt động không; (2) với cấp phát tĩnh, có PV nào ở trạng thái `Available` không (`kubectl get pv`), vì quan hệ gắn kết là một-một; (3) dung lượng PV có lớn hơn hoặc bằng dung lượng PVC yêu cầu không; (4) access mode có tương thích không; (5) nếu PVC ghi `volumeName` thì PV đó có tồn tại không. Một trường hợp không phải lỗi: storage class có `volumeBindingMode: WaitForFirstConsumer` thì PVC ở `Pending` cho tới khi có Pod dùng nó.",
    k: [
      "Đọc Events bằng `kubectl describe pvc` trước",
      "Kiểm storage class: tên khớp, có storage class mặc định hoặc provisioner hoạt động",
      "PV phải `Available`, dung lượng lớn hơn hoặc bằng yêu cầu, access mode tương thích",
      "`WaitForFirstConsumer`: PVC `Pending` cho tới khi có Pod dùng nó là bình thường",
    ],
  },
  "cka/sc": {
    a: "Reclaim policy quyết định số phận của PersistentVolume sau khi PersistentVolumeClaim gắn kết với nó bị xoá. Với `Retain`, object PV và thiết bị lưu trữ bên dưới đều được giữ lại cùng dữ liệu; PV được \"giải phóng\" (trạng thái `Released`), không tự gắn kết được với claim khác và phải được thu hồi thủ công. Với `Delete`, cả object PV lẫn thiết bị lưu trữ liên kết với nó bị loại bỏ, dữ liệu mất theo. PV tạo tĩnh mặc định là `Retain` và đặt qua `spec.persistentVolumeReclaimPolicy`; PV tạo động lấy giá trị từ `.reclaimPolicy` của storage class, thường là `Delete`. Giá trị `Recycle` đã deprecated.",
    k: [
      "`Retain`: giữ PV và dữ liệu, PV thành `Released`, phải thu hồi thủ công mới dùng lại được",
      "`Delete`: xoá cả object PV lẫn thiết bị lưu trữ bên dưới",
      "PV tĩnh mặc định `Retain`; PV tạo động lấy `reclaimPolicy` của storage class (thường `Delete`)",
    ],
  },
  "cka/sts": {
    a: "StatefulSet cho mỗi replica một danh tính ổn định mà Deployment không có. Tên pod không ngẫu nhiên mà mang số thứ tự (`<tên>-0`, `<tên>-1`...), và pod được tạo lại vẫn mang đúng tên của pod nó thay thế. Mỗi replica có PersistentVolumeClaim riêng sinh từ PersistentVolumeClaim template, và pod mang số thứ tự nào luôn được gắn lại đúng claim mang số đó, nên trạng thái đi theo từng replica. Qua headless Service quản lý, mỗi pod có bản ghi DNS riêng; mặc định các pod còn được tạo lần lượt từng cái, pod trước ready thì mới tạo pod sau. Cuối cùng là ngữ nghĩa tối-đa-một: không bao giờ có hai pod cùng danh tính chạy đồng thời, nên khi một node mất liên lạc, controller không tự tạo pod thay thế như ReplicaSet.",
    k: [
      "Tên pod ổn định theo số thứ tự, tạo lại vẫn giữ tên",
      "Mỗi replica một PersistentVolumeClaim riêng từ template, luôn gắn lại đúng claim cũ",
      "DNS riêng cho từng pod qua headless Service; pod được tạo lần lượt",
      "Ngữ nghĩa tối-đa-một: không tự thay pod khi node mất liên lạc",
    ],
  },
  "cka/cni": {
    a: "Mỗi Pod có một địa chỉ IP duy nhất trong toàn cluster, lấy từ subnet được cấp riêng cho node của nó, và hai Pod nói chuyện thẳng bằng IP của Pod, không qua NAT. Đường đi: gói rời `eth0` của Pod nguồn qua cặp veth ra namespace gốc của node, tới bridge hoặc bảng route của node; vì đích thuộc subnet Pod của node khác nên plug-in CNI đưa gói sang node kia, hoặc bằng overlay (đóng gói VXLAN, như flannel) hoặc bằng định tuyến trực tiếp giữa các node (như Calico với BGP); tại node đích gói được gỡ đóng gói nếu có, rồi qua veth vào Pod đích. Kubernetes không tự làm việc này: chưa cài plug-in CNI thì Pod không có mạng và node ở trạng thái `NotReady`.",
    k: [
      "Mỗi Pod một IP duy nhất từ subnet Pod của node, giao tiếp thẳng không NAT",
      "Trong node: `eth0` của Pod, cặp veth, bridge hoặc bảng route của node",
      "Giữa các node: plug-in CNI lo, bằng overlay (VXLAN) hoặc định tuyến trực tiếp",
    ],
  },
  "cka/services": {
    a: "ClusterIP là địa chỉ IP ảo, không gắn với card mạng nào. **kube-proxy** chạy trên từng node, theo dõi Service và EndpointSlice qua API server rồi duy trì các quy tắc mạng trong kernel của node, phổ biến nhất là bằng iptables (ngoài ra có chế độ IPVS và nftables). Khi một gói có đích là ClusterIP và port của Service đi qua node, quy tắc trong bảng `nat` (chain `KUBE-SERVICES`) chọn ngẫu nhiên một endpoint và đổi địa chỉ đích (DNAT) thành IP của Pod cùng `targetPort`; conntrack ghi nhớ kết nối để gói trả lời được dịch ngược lại. Sau đó gói tới Pod theo mạng Pod thông thường. Như vậy kube-proxy không đứng trên đường đi của dữ liệu mà chỉ lập trình quy tắc, và chỉ Pod ready có trong EndpointSlice mới được chọn.",
    k: [
      "ClusterIP là IP ảo; kube-proxy trên từng node viết quy tắc mạng từ Service và EndpointSlice",
      "Kernel DNAT gói từ ClusterIP:port sang IP Pod:`targetPort` (iptables, hoặc IPVS, nftables)",
      "Endpoint được chọn ngẫu nhiên trong các Pod ready; kube-proxy không tự chuyển tiếp gói",
    ],
  },
  "cka/dns": {
    a: "Tên đầy đủ có dạng `<service>.<namespace>.svc.cluster.local`, ví dụ `myservice.default.svc.cluster.local`; từ namespace khác tối thiểu phải viết `<service>.<namespace>`, còn tên trần `<service>` chỉ phân giải được trong cùng namespace. Lý do nằm ở `/etc/resolv.conf` do kubelet sinh ra trong mỗi Pod: `nameserver` là ClusterIP của Service `kube-dns` trong `kube-system`, và dòng `search` liệt kê `<namespace của Pod>.svc.cluster.local svc.cluster.local cluster.local` nên tên ngắn được tự nối đuôi. Phía máy chủ, các Pod CoreDNS chạy trong `kube-system` với label `k8s-app=kube-dns`, và cấu hình của chúng là Corefile trong ConfigMap `coredns`; địa chỉ DNS và tên miền cluster mà kubelet ghi vào Pod lấy từ `clusterDNS`, `clusterDomain` trong `/var/lib/kubelet/config.yaml`.",
    k: [
      "FQDN: `<service>.<namespace>.svc.cluster.local`; khác namespace phải kèm namespace",
      "`/etc/resolv.conf` của Pod: `nameserver` là ClusterIP của `kube-dns`, `search` nối đuôi cho tên ngắn",
      "Cấu hình CoreDNS là Corefile trong ConfigMap `coredns` ở `kube-system`",
    ],
  },
  "cka/ingress": {
    a: "Ingress dồn mọi thứ vào một object, cộng với annotation riêng của từng controller, nên người viết quy tắc định tuyến cho ứng dụng cũng đụng tới cấu hình hạ tầng. Gateway API có thiết kế hướng vai trò và tách thành các tài nguyên do ba vai trò (persona) quản lý: **GatewayClass** do nhà cung cấp nền tảng, ví dụ nhà cung cấp cloud, cung cấp và mô tả loại gateway controller sẽ xử lý lưu lượng; **Gateway** và ReferenceGrant do quản trị viên cluster cài đặt, định nghĩa điểm tiếp nhận lưu lượng đến; **HTTPRoute** và GRPCRoute do nhà phát triển ứng dụng tạo, định nghĩa quy tắc định tuyến tới Service và gắn vào một Gateway. Nhờ vậy mỗi vai trò chỉ cần quyền trên loại tài nguyên của mình.",
    k: [
      "Ingress gộp cấu hình hạ tầng và quy tắc định tuyến của ứng dụng vào một object",
      "GatewayClass: nhà cung cấp nền tảng; Gateway và ReferenceGrant: quản trị viên cluster",
      "HTTPRoute, GRPCRoute: nhà phát triển ứng dụng, gắn vào Gateway",
    ],
  },
  "cka/netpol": {
    a: "Cần hai đối tượng NetworkPolicy trong namespace đó. Policy thứ nhất là từ chối mặc định cho ingress: `podSelector: {}` chọn mọi Pod, `policyTypes` chứa `Ingress` và không có quy tắc `ingress` nào, nên mọi lưu lượng đi vào bị chặn. Policy thứ hai mở đúng port cần: `podSelector` chọn Pod đích theo label, phần `ingress` có `ports` ghi `protocol` và `port`, kèm `from` nếu muốn giới hạn nguồn. Không cần quy tắc deny nào và cũng không có thứ tự ưu tiên, vì network policy có tính cộng dồn: Pod bị nhiều policy chọn thì được phép mọi lưu lượng mà ít nhất một policy cho phép. Tách policy từ chối mặc định riêng mới bảo đảm phủ cả những Pod không được policy cho phép nào chọn.",
    k: [
      "Hai NetworkPolicy: một từ chối mặc định cho ingress, một cho phép port cần mở",
      "Từ chối mặc định: `podSelector: {}`, `policyTypes` có `Ingress`, không có quy tắc `ingress`",
      "Cho phép: `podSelector` chọn Pod đích, `ingress.ports` ghi protocol và port",
      "Policy cộng dồn, chỉ có quy tắc cho phép, không có thứ tự ưu tiên",
    ],
  },
  "cka/app": {
    a: "Bắt đầu từ tầng ngoài cùng, rẻ nhất, rồi đi sâu dần. Tầng Pod: `kubectl get pods` (hoặc `get all`) xem `READY`, `STATUS`, `RESTARTS`, sau đó `kubectl describe pod` để đọc Event. Tầng container: `kubectl logs` (thêm `--previous` nếu container đã restart, `-c` nếu có nhiều container), rồi `kubectl exec` mở shell, hoặc `kubectl debug` với container distroless. Tầng Service và mạng: so label selector với label của Pod, so `targetPort` với `containerPort`, xem endpoint có rỗng không, thử gọi từ một Pod tạm bằng ClusterIP rồi bằng tên DNS đầy đủ, kiểm CoreDNS, rồi mới tới network policy và số liệu tài nguyên bằng `kubectl top`. Dừng ở tầng đầu tiên có bằng chứng sai lệch giải thích được triệu chứng; sửa đúng chỗ đó rồi kiểm lại từ đầu chuỗi, vì một sự cố có thể hỏng hai chỗ.",
    k: [
      "Bắt đầu ở Pod: `kubectl get pods`, rồi Event trong `kubectl describe pod`",
      "Tiếp theo là container: `logs` (`--previous`), `exec` hoặc `debug`",
      "Rồi Service và mạng: selector, port, endpoint, DNS, network policy; cuối cùng là `kubectl top`",
      "Dừng ở tầng đầu tiên có bằng chứng giải thích được triệu chứng, sửa rồi kiểm lại từ đầu",
    ],
  },
  "cka/netfail": {
    a: "Thứ nhất là endpoint: `kubectl get endpoints <svc>` (hoặc `kubectl get endpointslices`); danh sách rỗng nghĩa là Service không chọn được Pod nào, khi đó so `Selector` trong `kubectl describe service` với `kubectl get pods --show-labels`, và nhớ rằng Pod `Running` nhưng chưa ready cũng không vào endpoint. Thứ hai là ánh xạ port: `targetPort` của Service phải khớp `containerPort`, tức cổng mà container thật sự lắng nghe. Thứ ba là đường đi: thử từ một Pod tạm bằng ClusterIP rồi bằng tên đầy đủ `<svc>.<ns>.svc.cluster.local`; nếu gọi thẳng IP của Pod được mà qua Service không được thì xem các Pod kube-proxy trong `kube-system`, nếu chỉ tên DNS hỏng thì xem CoreDNS, còn nếu kết nối thất bại trong im lặng thì kiểm NetworkPolicy của namespace.",
    k: [
      "Endpoint rỗng: selector lệch label hoặc Pod chưa ready",
      "`targetPort` của Service phải khớp cổng container lắng nghe",
      "Thử bằng ClusterIP và FQDN từ một Pod tạm; rồi kiểm kube-proxy, CoreDNS, NetworkPolicy",
    ],
  },
  "cka/node": {
    a: "Trước khi ssh nên chạy `kubectl describe node <tên>` để đọc phần Conditions và cột `Message`. Vào node thì xem kubelet trước tiên, vì chính kubelet báo trạng thái node về API server: `systemctl status kubelet` và nhìn dòng `Active`; nếu không phải `active (running)` thì đọc `journalctl -u kubelet` để tìm lỗi, thường là sai đường dẫn tệp cấu hình `/var/lib/kubelet/config.yaml`, chứng chỉ lỗi hoặc hết hạn, thiếu cấu hình CNI trong `/etc/cni/net.d`, hay container runtime chết (`systemctl status containerd`). Tiếp theo kiểm tài nguyên của node (memory, dung lượng đĩa), hiệu lực chứng chỉ và Pod kube-proxy. Sửa xong chạy `systemctl daemon-reload` và `systemctl restart kubelet`; nếu kubelet chỉ bị dừng thì `systemctl enable --now kubelet`.",
    k: [
      "`systemctl status kubelet` trước, xem dòng `Active`",
      "Rồi `journalctl -u kubelet` để tìm lỗi: tệp cấu hình, chứng chỉ, CNI, container runtime",
      "Kiểm thêm tài nguyên node (memory, đĩa), hiệu lực chứng chỉ, Pod kube-proxy",
      "Sửa xong `daemon-reload` và `restart kubelet`",
    ],
  },
  "cka/cp": {
    a: "API server, etcd, scheduler và controller-manager là static Pod do kubelet trên node control plane chạy từ manifest trong `/etc/kubernetes/manifests`, nên vẫn điều tra được ngay trên node mà không cần API server. Ssh vào node control plane, kiểm `systemctl status kubelet`, rồi `crictl ps -a` để xem container nào không chạy, ở `Exited` hay cứ restart liên tục; `crictl logs <container-id>` đọc lỗi, hoặc xem tệp log trong `/var/log/pods`. Nếu container không hề được tạo thì lỗi nằm ở chính manifest và hiện trong `journalctl -u kubelet`. Nguyên nhân thường là manifest bị sửa sai: image tag, cờ, đường dẫn chứng chỉ, endpoint etcd. Sửa tệp trong `/etc/kubernetes/manifests` thì kubelet tự tạo lại Pod; chờ 30–60 giây và theo dõi bằng `watch crictl ps`.",
    k: [
      "Control plane là static Pod, manifest ở `/etc/kubernetes/manifests`, do kubelet chạy",
      "`crictl ps -a` tìm container `Exited`, `crictl logs <id>` hoặc `/var/log/pods` để đọc lỗi",
      "Container không được tạo: xem `journalctl -u kubelet`, vì manifest sai",
      "Sửa manifest, kubelet tự tạo lại Pod; chờ 30–60 giây, theo dõi bằng `watch crictl ps`",
    ],
  },
  "cka/review": {
    a: "Đây là câu tự đo, không có đáp án chung. Cách trả lời: chia sự cố thành bốn loại theo bản đồ (ứng dụng; Service, DNS, NetworkPolicy; node và kubelet; control plane), bấm giờ từng câu từ lúc đọc đề tới lúc kiểm lại xong, và ghi loại nào vượt 8 phút. Mốc để so: sửa node `NotReady`, sao lưu và khôi phục etcd, tạo user bằng CSR đều dưới 5 phút. Những loại hay vượt ngưỡng là sự cố hỏng hai chỗ cùng lúc (sửa một chỗ thì triệu chứng đổi chứ chưa hết, phải đọc lại tầng kế tiếp), sự cố control plane phải dùng `crictl` và chờ static Pod 30–60 giây, và sự cố mạng nhiều tầng. Với loại vượt ngưỡng thì luyện lại theo cây quyết định: bắt đầu từ `kubectl get nodes`, khoanh vùng, rồi `systemctl`, `journalctl`, `crictl`; trong đề thì đánh dấu câu kẹt quá thời gian mục tiêu và quay lại sau.",
    k: [
      "Bấm giờ theo bốn loại sự cố: ứng dụng, mạng, node và kubelet, control plane",
      "Mốc: node `NotReady`, sao lưu và khôi phục etcd, tạo user CSR đều dưới 5 phút",
      "Loại hay vượt 8 phút: hỏng hai chỗ cùng lúc, control plane, mạng nhiều tầng",
      "Luyện lại theo cây quyết định từ `kubectl get nodes`; trong đề thì đánh dấu câu kẹt và quay lại",
    ],
  },
  "cka/mock": {
    a: "Lấy phần chưa đạt của từng domain trong đề mock nhân với trọng số của domain để ra số điểm đang mất, rồi quay lại chặng tương ứng trên bản đồ, ưu tiên nơi mất nhiều điểm nhất chứ không phải nơi có tỷ lệ đúng thấp nhất. Troubleshooting 30% ứng với các nút sự cố ứng dụng, sự cố Service/DNS/NetworkPolicy, sự cố node và kubelet, sự cố control plane; Cluster Architecture, Installation and Configuration 25% ứng với thành phần cluster, kubeadm, nâng cấp, etcd, PKI/kubeconfig/RBAC, CRD/operator/Helm/Kustomize; Services and Networking 20% ứng với CNI, Service và kube-proxy, CoreDNS, Ingress và Gateway API, NetworkPolicy; Workloads and Scheduling 15% ứng với Deployment, DaemonSet và Job, tài nguyên và autoscale, lập lịch Pod; Storage 10% ứng với PV/PVC, StorageClass, StatefulSet. Điểm đậu là 66%; trong mỗi domain thì chọn đúng nút của những câu làm sai.",
    k: [
      "Điểm mất = phần chưa đạt của domain × trọng số; ưu tiên domain mất nhiều nhất",
      "Trọng số: Troubleshooting 30%, Cluster Architecture 25%, Services and Networking 20%, Workloads 15%, Storage 10%",
      "Mỗi domain ứng với một chặng của bản đồ; quay lại đúng nút của những câu làm sai",
      "Điểm đậu 66%: domain dưới mức này đều phải ôn lại",
    ],
  },
};
