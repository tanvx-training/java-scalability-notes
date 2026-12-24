// Lộ trình NƯỚC RÚT ôn thi CKS — bám cuốn CKS Study Guide.
//
// Nguồn: bản dịch tiếng Việt "Certified Kubernetes Security Specialist (CKS) Study Guide"
// — Benjamin Muschko, O'Reilly 2023. Thư mục nguồn: sources/kubernetes/cks-study-guide/
// Sách có bản quyền thương mại, không phải giấy phép mở như CC BY 4.0.
//
// ĐỊNH VỊ: track này chạy SAU khi học xong giáo trình CKS (#/roadmap/cks). Nó là vòng ôn thứ hai,
// mỗi mục là KẾ HOẠCH ĐỌC trỏ vào sách; đề "Bài tập mẫu" KHÔNG được chép sang đây.
// Phần **Bẫy** ghi cả chỗ sách (2023) lệch với đề và Kubernetes hiện hành — xem README của thư mục nguồn.
// GIỮ NGUYÊN id (cs-w<N> / cs-w<N>-<M>) — tiến độ localStorage lưu theo id này.

export const cksbookWeeks = [
  {
    id: "cs-w1",
    week: "Tuần 1",
    title: "Luật chơi phòng thi và Cluster Setup (15%)",
    goal: "Nói lại được sáu domain của đề CKS cùng trọng số hiện hành, rồi khoá mạng, chạy kube-bench, dựng Ingress TLS và kiểm checksum binary mà không tra lệnh.",
    practice: "Làm **Bài tập mẫu** cuối chương 2 (bài 1–3 và 6 trước; bài 4–5 về Dashboard để cuối vì không còn là mục tiêu riêng của đề), đối chiếu [Phụ lục A](#/docs/cksbook-A). Bấm giờ 7 phút/bài. Cần cluster có CNI hỗ trợ NetworkPolicy.",
    resources: [
      { label: "CKS Book 01 — Thông tin về kỳ thi và tài nguyên học tập", href: "#/docs/cksbook-01" },
      { label: "CKS Book 02 — Cluster Setup", href: "#/docs/cksbook-02" },
      { label: "Ôn lại: giáo trình CKS", href: "#/roadmap/cks" },
      { label: "kubernetes.io — Network Policies", href: "https://kubernetes.io/docs/concepts/services-networking/network-policies/" },
    ],
    items: [
      {
        id: "cs-w1-1",
        text: "Đề cương CKS, công cụ bên ngoài và chỗ sách đã cũ",
        lesson: `**Mục tiêu.** Kể đúng sáu domain cùng trọng số **hiện hành**, và biết trước phần nào của sách năm 2023 không còn khớp với đề để khỏi ôn nhầm.

**Đọc.** [CKS Book 01](#/docs/cksbook-01) §"Chương trình thi (Curriculum)", §"Các công cụ bên ngoài liên quan" (bảy công cụ tối thiểu), §"Tài liệu tham khảo" và §"Kỹ năng của thí sinh". Sau đó mở [trang CKS của Linux Foundation](https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist/) và so từng gạch đầu dòng với sách.

**Bẫy.** Học theo trọng số trong sách. Sách ghi Cluster Setup 10% và System Hardening 15%; đề hiện hành đảo lại: 15% và 10%. Bẫy thứ hai: tin rằng sách phủ hết đề. Đề hiện hành nêu đích danh SBOM, KubeLinter và mã hoá Pod-to-Pod bằng Cilium hoặc Istio, là những thứ sách không dạy; [giáo trình CKS](#/roadmap/cks) tuần 6 có bài SBOM. Bẫy thứ ba: luyện trên 1.26 như sách, trong khi môi trường thi bám minor mới (v1.37 lúc kiểm tra tháng 12/2026).

**Tự kiểm tra.** Ba domain nào nặng 20%? Hai domain nào đã đổi trọng số so với sách? Kể ba nội dung có trong đề hiện hành mà sách không dạy.`,
      },
      {
        id: "cs-w1-2",
        text: "NetworkPolicy: chặn mặc định rồi mở từng luồng",
        lesson: `**Mục tiêu.** Trong 6 phút viết được một policy chặn mặc định cả hai hướng cho một namespace, mở lại DNS, rồi cho đúng một nhóm Pod gọi vào một port.

**Đọc.** [CKS Book 02](#/docs/cksbook-02) §"Sử dụng network policy để hạn chế giao tiếp Pod-to-Pod", gồm §"Quan sát hành vi mặc định", §"Từ chối lưu lượng mạng theo hướng" và §"Cho phép lưu lượng đi vào một cách chi tiết". Đọc kèm §"Bảo vệ quyền truy cập metadata server bằng network policy" cho mẫu \`ipBlock\` với \`except\`.

**Bẫy.** Khai cả \`Egress\` trong \`policyTypes\` rồi quên mở port 53, thế là mọi lời gọi theo tên Service đều hỏng và bạn tưởng rule ingress sai. Bẫy thứ hai: viết \`namespaceSelector\` và \`podSelector\` thành hai phần tử của danh sách \`from\` — đó là HOẶC; muốn VÀ thì đặt chung một phần tử. Bẫy thứ ba: nghĩ policy sau ghi đè policy trước. Các policy cộng dồn, nên chỉ có thể mở thêm chứ không chặn bớt. Bẫy cuối: thử trên CNI không hỗ trợ NetworkPolicy; object vẫn tạo được nhưng không chặn gì.

**Tự kiểm tra.** \`podSelector: {}\` chọn những Pod nào? Khác nhau giữa một phần tử \`from\` chứa cả hai selector và hai phần tử, mỗi phần tử một selector? Hai policy cùng chọn một Pod thì kết quả là gì?`,
      },
      {
        id: "cs-w1-3",
        text: "CIS benchmark: chạy kube-bench và sửa static Pod",
        lesson: `**Mục tiêu.** Chạy kube-bench, tìm đúng mục FAIL được yêu cầu, sửa manifest của thành phần control plane và chứng minh mục đó đã PASS, trong 8 phút.

**Đọc.** [CKS Book 02](#/docs/cksbook-02) §"Sử dụng kube-bench", §"Kết quả xác minh của kube-bench" (đọc mã mục, trạng thái và phần remediation) và §"Sửa các vấn đề bảo mật được phát hiện" (thêm \`AlwaysPullImages\` vào \`--enable-admission-plugins\`).

**Bẫy.** Để bản sao lưu \`kube-apiserver.yaml.bak\` ngay trong \`/etc/kubernetes/manifests\`. Kubelet đọc mọi tệp ở thư mục đó, nên có thể chạy nhầm bản cũ; hãy lưu ra chỗ khác. Bẫy thứ hai: thấy \`kubectl\` báo từ chối kết nối thì hoảng và sửa tiếp. API server cần một lúc để khởi động lại; nếu quá lâu, xem \`crictl ps -a\` và log trong \`/var/log/pods\`. Bẫy thứ ba: chỉ chạy kube-bench trên control plane, trong khi các mục của kubelet phải kiểm trên từng node.

**Tự kiểm tra.** API server chạy dạng static Pod: bạn sửa ở đâu và có cần \`kubectl apply\` không? API server không lên lại sau khi sửa: xem gì, khi \`kubectl\` không dùng được?`,
      },
      {
        id: "cs-w1-4",
        text: "Ingress TLS, metadata server và checksum của binary",
        lesson: `**Mục tiêu.** Tạo Secret TLS và Ingress dùng nó trong 5 phút, chặn Pod gọi \`169.254.169.254\`, và đối chiếu một binary với SHA256 chính thức.

**Đọc.** [CKS Book 02](#/docs/cksbook-02) §"Tạo Secret kiểu TLS", §"Tạo Ingress", §"Bảo vệ quyền truy cập metadata server bằng network policy" và §"Kiểm tra binary dựa trên hash". Phần §"Bảo vệ các thành phần GUI" chỉ đọc lướt để nắm cách dùng RBAC.

**Bẫy.** Đặt Secret TLS khác namespace với Ingress; Ingress chỉ đọc được Secret cùng namespace. Bẫy thứ hai: certificate có tên không khớp \`host\`. Ví dụ của sách tạo CN \`accounting.tls\` cho host \`accounting.internal.acme.com\`, và output trả về certificate giả của controller. Bẫy thứ ba: Bảng 2-1 in port API server là 6643; số đúng là **6443**. Bẫy thứ tư: hộp về token nói tới cờ \`--ttl\` và token không hết hạn; \`kubectl create token\` dùng \`--duration\`, và không tạo được token vĩnh viễn.

**Tự kiểm tra.** Viết lệnh tạo Secret TLS từ \`tls.crt\` và \`tls.key\`. Cần viết gì để chặn metadata server mà vẫn cho phép mọi egress khác? Lệnh nào kiểm SHA256 của một tệp \`kubelet\` với giá trị cho sẵn?`,
      },
    ],
  },
  {
    id: "cs-w2",
    week: "Tuần 2",
    title: "Cluster Hardening (15%) và System Hardening (10%)",
    goal: "Cấp cho user và ServiceAccount đúng quyền cần dùng, đóng các đường vào API server, rồi thu nhỏ bề mặt của node và gắn được AppArmor, seccomp vào container.",
    practice: "Làm **Bài tập mẫu** cuối chương 3 (bài 1–6; bài 7 nâng cấp cluster làm nếu lâu chưa ôn CKA) và chương 4, đối chiếu [Phụ lục A](#/docs/cksbook-A). Bấm giờ 7 phút/bài. AppArmor cần node Linux thật, không làm được trên node macOS.",
    resources: [
      { label: "CKS Book 03 — Cluster Hardening", href: "#/docs/cksbook-03" },
      { label: "CKS Book 04 — System Hardening", href: "#/docs/cksbook-04" },
      { label: "Ôn lại: giáo trình CKS", href: "#/roadmap/cks" },
      { label: "kubernetes.io — Restrict a Container's Access to Resources with AppArmor", href: "https://kubernetes.io/docs/tutorials/security/apparmor/" },
    ],
    items: [
      {
        id: "cs-w2-1",
        text: "Đường vào API server: client certificate và quyền ẩn danh",
        lesson: `**Mục tiêu.** Đi trọn vòng tạo user bằng CertificateSigningRequest (key, CSR, approve, kubeconfig) trong 8 phút, và phân biệt lỗi 401 với 403 khi gọi API bằng \`curl\`.

**Đọc.** [CKS Book 03](#/docs/cksbook-03) §"Xử lý một request", §"Truy cập ẩn danh", §"Truy cập bằng client certificate", rồi §"Tạo private key", §"Tạo và approve một CertificateSigningRequest" và §"Thêm người dùng vào file kubeconfig". Lướt §"Nhịp phát hành" và §"Thực hiện quy trình nâng cấp" để nhớ vì sao cluster cũ là rủi ro.

**Bẫy.** Dán CSR mã hoá base64 còn xuống dòng vào \`spec.request\`; dùng \`base64 | tr -d "\\n"\`. Bẫy thứ hai: nhầm CN với O. CN thành tên user, O thành group, nên RoleBinding cho group phải khớp O. Bẫy thứ ba: một lệnh trong sách in \`base64 -\` để giải mã; đúng ra là \`base64 -d\`. Bẫy cuối: sách nói mỗi quý một bản minor; nhịp hiện nay khoảng ba bản mỗi năm.

**Tự kiểm tra.** Một request ẩn danh tới \`/api/v1/namespaces\` trả về mã nào, vì sao không phải 401? Hai trường nào của subject trong CSR quyết định tên user và group? Viết lệnh approve CSR tên \`johndoe\`.`,
      },
      {
        id: "cs-w2-2",
        text: "RBAC tối thiểu quyền và ServiceAccount không thừa token",
        lesson: `**Mục tiêu.** Thu hẹp quyền của một ServiceAccount còn đúng verb và resource cần dùng, tắt token tự mount, rồi chứng minh bằng \`kubectl auth can-i\`, trong 7 phút.

**Đọc.** [CKS Book 03](#/docs/cksbook-03) §"Những điểm cốt yếu cho kỳ thi", rồi §"Giảm thiểu quyền cho một service account": §"Kiểm tra quyền mặc định", §"Tạo ClusterRole", §"Tạo RoleBinding", §"Vô hiệu hóa automount của service account token", §"Sinh một service account token" và §"Tạo Secret cho một service account".

**Bẫy.** Bind ClusterRole bằng ClusterRoleBinding khi chỉ cần quyền trong một namespace; dùng RoleBinding trỏ tới ClusterRole là đủ. Bẫy thứ hai: quên rằng \`automountServiceAccountToken\` ở Pod thắng giá trị ở ServiceAccount. Bẫy thứ ba: sách nói gọi \`create token\` lần nữa sẽ vô hiệu token cũ; thực tế token cũ còn dùng được tới khi hết hạn. Bẫy cuối: đổi ServiceAccount của Pod đang chạy; trường này không sửa được, phải tạo lại Pod.

**Tự kiểm tra.** Lệnh nào kiểm tra ServiceAccount \`sa-api\` ở namespace \`k97\` có được liệt kê Pod không? Tắt token tự mount ở hai chỗ nào, chỗ nào thắng? Vì sao quyền \`create\` trên \`pods\` có thể nguy hiểm hơn vẻ ngoài?`,
      },
      {
        id: "cs-w2-3",
        text: "Thu nhỏ bề mặt node: service, package, port và user",
        lesson: `**Mục tiêu.** Từ một port lạ đang mở, lần ra process, service và package đứng sau nó, tắt hẳn rồi xác nhận port đã đóng, trong 5 phút.

**Đọc.** [CKS Book 04](#/docs/cksbook-04) §"Vô hiệu hóa service", §"Gỡ bỏ các package không mong muốn", §"Xác định và vô hiệu hóa các port đang mở", §"Thiết lập firewall rule". Lướt §"Tìm hiểu về quản lý user" và §"Tìm hiểu về file permission và ownership" để thuộc lệnh.

**Bẫy.** Chỉ \`systemctl stop\` mà quên \`disable\`: service sống lại sau khi khởi động. Với service kích hoạt qua socket như snapd, còn phải xử lý cả unit \`.socket\`. Bẫy thứ hai: bật \`ufw\` với chặn mặc định trước khi cho phép SSH và port của Kubernetes, tự khoá mình khỏi node. Bẫy thứ ba: \`usermod -g\` đổi group chính; muốn thêm vào group phụ thì dùng \`usermod -aG\`. Bẫy cuối: gỡ package bằng \`apt remove\` để lại tệp cấu hình; \`apt purge\` xoá luôn.

**Tự kiểm tra.** Lệnh nào cho biết process nào đang nghe port 21? Muốn một service tắt ngay và không chạy lại sau reboot thì dùng lệnh gì? \`usermod -g\` và \`usermod -aG\` khác nhau thế nào?`,
      },
      {
        id: "cs-w2-4",
        text: "AppArmor và seccomp gắn vào container",
        lesson: `**Mục tiêu.** Nạp một AppArmor profile lên đúng node, đặt một seccomp profile đúng thư mục, gắn cả hai vào Pod bằng cú pháp hiện hành và chứng minh chúng chặn thật, trong 8 phút.

**Đọc.** [CKS Book 04](#/docs/cksbook-04) §"Sử dụng AppArmor" (§"Tìm hiểu về profile", §"Thiết lập một custom profile", §"Áp dụng profile cho container") và §"Sử dụng seccomp" (profile mặc định và custom). Đọc kèm trang AppArmor của kubernetes.io để lấy cú pháp mới.

**Bẫy.** Dùng annotation \`container.apparmor.security.beta.kubernetes.io/...\` như sách. Từ 1.30, cách chính thức là trường \`securityContext.appArmorProfile\` với \`type: Localhost\` và \`localhostProfile\`. Bẫy thứ hai: ghi tên tệp thay vì tên profile. AppArmor cần **tên sau từ khoá \`profile\`**, còn seccomp cần **đường dẫn tệp** tính từ \`/var/lib/kubelet/seccomp\`. Bẫy thứ ba: nạp profile trên control plane trong khi Pod chạy ở worker. Bẫy thứ tư: chép khối JSON của sách cùng các dấu chú thích; JSON không cho phép chú thích.

**Tự kiểm tra.** Viết khối \`securityContext\` gắn AppArmor profile \`k8s-deny-write\`. \`localhostProfile\` của seccomp là đường dẫn tương đối từ thư mục nào? Lệnh nào nạp và lệnh nào kiểm tra AppArmor profile?`,
      },
    ],
  },
  {
    id: "cs-w3",
    week: "Tuần 3",
    title: "Minimize Microservice Vulnerabilities (20%)",
    goal: "Chặn Pod nguy hiểm bằng Pod Security Admission và Gatekeeper, mã hoá Secret trong etcd rồi chứng minh, và chạy workload trong sandbox bằng RuntimeClass.",
    practice: "Làm **Bài tập mẫu** cuối chương 5, đối chiếu [Phụ lục A](#/docs/cksbook-A). Bấm giờ 8 phút/bài. Bài mã hoá etcd làm hai lần, lần hai không mở sách; nhớ sao lưu manifest của API server trước.",
    resources: [
      { label: "CKS Book 05 — Minimizing Microservice Vulnerabilities", href: "#/docs/cksbook-05" },
      { label: "Ôn lại: giáo trình CKS", href: "#/roadmap/cks" },
      { label: "kubernetes.io — Pod Security Standards", href: "https://kubernetes.io/docs/concepts/security/pod-security-standards/" },
    ],
    items: [
      {
        id: "cs-w3-1",
        text: "Security context và Pod Security Admission",
        lesson: `**Mục tiêu.** Sửa một Pod bị namespace mức \`restricted\` từ chối cho tới khi chạy được, chỉ dựa vào thông báo lỗi, trong 6 phút.

**Đọc.** [CKS Book 05](#/docs/cksbook-05) §"Tìm hiểu Security Context", §"Bắt buộc sử dụng user không phải root", §"Tránh dùng Privileged Container", §"Tìm hiểu Pod Security Admission (PSA)" (bảng mode và bảng level) và §"Cưỡng chế Pod Security Standards cho một Namespace".

**Bẫy.** Gắn mode \`warn\` hoặc \`audit\` rồi tưởng đã chặn; chỉ \`enforce\` mới từ chối Pod. Bẫy thứ hai: tin câu trong sách rằng \`allowPrivilegeEscalation\` mặc định là \`false\`. Khi bỏ trống, việc leo thang được phép, nên phải ghi \`false\` tường minh. Bẫy thứ ba: gắn \`enforce\` lên namespace đang có Pod rồi nghĩ Pod cũ bị dừng; PSA chỉ xét lúc tạo hoặc sửa. Bẫy cuối: Deployment vẫn tạo được dù Pod của nó bị chặn; phải xem event của ReplicaSet.

**Tự kiểm tra.** Viết lệnh bật \`enforce\` mức \`restricted\` cho namespace \`psa\`. Bốn thiết lập nào của container phải có để qua mức này? Deployment tạo xong mà không có Pod nào: xem lỗi ở đâu?`,
      },
      {
        id: "cs-w3-2",
        text: "OPA Gatekeeper: ConstraintTemplate và Constraint",
        lesson: `**Mục tiêu.** Đọc một ConstraintTemplate có sẵn, chỉ ra tham số và điều kiện vi phạm của nó, rồi viết Constraint áp dụng đúng loại resource, trong 7 phút.

**Đọc.** [CKS Book 05](#/docs/cksbook-05) §"Tìm hiểu Open Policy Agent (OPA) và Gatekeeper", §"Cài đặt Gatekeeper" và §"Triển khai một OPA Policy". Đối chiếu với [CKS Book 06](#/docs/cksbook-06) §"Đưa các Image Registry được phép vào whitelist bằng OPA GateKeeper" để thấy cùng khuôn với bài toán registry.

**Bẫy.** Cố học thuộc Rego. Việc cần làm thường là sửa tham số hoặc \`match\` của Constraint, hay sửa một điều kiện có sẵn. Bẫy thứ hai: \`kind\` của Constraint phải trùng \`spec.crd.spec.names.kind\` của template, không phải tên template. Bẫy thứ ba: \`apiGroups\` của Pod và Namespace là chuỗi rỗng, của Deployment là \`apps\`. Bẫy cuối: object có từ trước không bị xoá; Gatekeeper chỉ ghi vi phạm vào \`status\` của Constraint.

**Tự kiểm tra.** ConstraintTemplate và Constraint, mỗi thứ giữ phần nào của policy? Trong Rego, khối \`violation\` đúng nghĩa là Pod được nhận hay bị từ chối? Làm sao xem những object cũ đang vi phạm?`,
      },
      {
        id: "cs-w3-3",
        text: "Mã hoá Secret trong etcd và chứng minh bằng etcdctl",
        lesson: `**Mục tiêu.** Bật mã hoá at rest cho Secret bằng \`EncryptionConfiguration\`, mã hoá lại Secret cũ, rồi đọc thẳng etcd để chứng minh, trong 12 phút.

**Đọc.** [CKS Book 05](#/docs/cksbook-05) §"Quản lý Secret", §"Truy cập dữ liệu etcd" (lệnh \`etcdctl\` với ba tệp certificate) và §"Mã hóa dữ liệu etcd" (tệp cấu hình, cờ \`--encryption-provider-config\`, mount tệp vào API server).

**Bẫy.** Đặt \`identity: {}\` lên đầu danh sách \`providers\`. Provider **đầu tiên** dùng để ghi, nên như vậy là không mã hoá gì. Bẫy thứ hai: chỉ thêm cờ mà quên \`volumeMounts\` và \`volumes\`, API server không thấy tệp nên không lên lại. Bẫy thứ ba: sách in \`readonly: true\`; trường đúng là \`readOnly\`. Bẫy thứ tư: nghĩ Secret cũ tự được mã hoá; chỉ những lần ghi mới đi qua provider. Bẫy cuối: key \`aescbc\` phải là chuỗi base64 của đủ 32 byte.

**Tự kiểm tra.** Lệnh nào sinh key? Lệnh nào mã hoá lại mọi Secret đang có? Khi đọc etcd, dấu hiệu nào cho biết Secret đã được mã hoá?`,
      },
      {
        id: "cs-w3-4",
        text: "RuntimeClass, gVisor và mã hoá Pod-to-Pod",
        lesson: `**Mục tiêu.** Tạo RuntimeClass trỏ tới handler có sẵn, gắn vào Pod và chứng minh Pod chạy trong sandbox, trong 5 phút; rồi nói được mTLS chặn kiểu tấn công nào và Cilium khác service mesh ở đâu.

**Đọc.** [CKS Book 05](#/docs/cksbook-05) §"Tìm hiểu Container Runtime Sandbox", §"Tạo và sử dụng Runtime Class", §"Tìm hiểu mã hóa Pod-to-Pod với mTLS" và §"Áp dụng mTLS trong Kubernetes". Phần §"Cài đặt và cấu hình gVisor" đọc để hiểu; sách nói rõ bạn không phải tự cài. Đọc thêm [Cilium Transparent Encryption](https://docs.cilium.io/en/stable/security/network/encryption/).

**Bẫy.** Đặt \`handler\` theo tên RuntimeClass. Nó phải trùng tên runtime trong cấu hình containerd (với gVisor thường là \`runsc\`). Bẫy thứ hai: chỉ học định nghĩa mTLS như sách dặn. Đề hiện hành ghi rõ mã hoá Pod-to-Pod bằng Cilium hoặc Istio, nên hãy tập đọc cấu hình của chúng. Bẫy thứ ba: đoạn giải thích TLS trong sách viết ngược; ở TLS thường, **server** đưa certificate còn client không bị xác thực.

**Tự kiểm tra.** RuntimeClass nối với Pod qua trường nào, và với containerd qua trường nào? Lệnh nào trong Pod cho thấy nó đang chạy trên gVisor? TLS thường và mTLS khác nhau ở đâu?`,
      },
    ],
  },
  {
    id: "cs-w4",
    week: "Tuần 4",
    title: "Supply Chain Security (20%)",
    goal: "Thu nhỏ và ghim image, chỉ cho chạy image từ nguồn được phép, đọc cảnh báo phân tích tĩnh rồi sửa đúng chỗ, và dùng Trivy để tìm Pod phải gỡ.",
    practice: "Làm **Bài tập mẫu** cuối chương 6, đối chiếu [Phụ lục A](#/docs/cksbook-A). Bấm giờ 7 phút/bài. Đề bài 2 trong sách bị viết ngược: khi chỉ cho phép `gcr.io` thì `busybox` từ Docker Hub mới là Pod phải bị từ chối.",
    resources: [
      { label: "CKS Book 06 — Supply Chain Security", href: "#/docs/cksbook-06" },
      { label: "Ôn lại: giáo trình CKS", href: "#/roadmap/cks" },
      { label: "kubernetes.io — Admission Controllers", href: "https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/#imagepolicywebhook" },
    ],
    items: [
      {
        id: "cs-w4-1",
        text: "Image nhỏ, multi-stage và ghim bằng digest",
        lesson: `**Mục tiêu.** Sửa một Dockerfile cho nhỏ và an toàn hơn mà ứng dụng vẫn chạy, rồi ghim image trong Pod bằng digest, trong 7 phút.

**Đọc.** [CKS Book 06](#/docs/cksbook-06) §"Chọn Base Image có dung lượng nhỏ", §"Dùng phương pháp Multi-Stage để build Container Image", §"Giảm số lượng Layer", §"Ký Container Image" và §"Xác thực Container Image".

**Bẫy.** Xoá tệp nhạy cảm ở một \`RUN\` sau; nó vẫn nằm trong layer trước và ai có image đều lấy lại được. Bẫy thứ hai: nghĩ ghim tag là đủ. Tag trỏ sang image khác được, digest thì không. Bẫy thứ ba: coi digest là chữ ký. Digest chỉ bảo đảm nội dung không đổi, còn chữ ký (ví dụ bằng cosign) mới cho biết ai phát hành. Bẫy cuối: sách nói mọi chỉ thị đều tạo layer; chỉ \`RUN\`, \`COPY\` và \`ADD\` thêm layer có nội dung.

**Tự kiểm tra.** Vì sao multi-stage build giảm cả dung lượng lẫn bề mặt tấn công? Viết trường \`image\` ghim \`nginx\` bằng digest. Digest và chữ ký trả lời hai câu hỏi khác nhau nào?`,
      },
      {
        id: "cs-w4-2",
        text: "Giới hạn registry và ImagePolicyWebhook",
        lesson: `**Mục tiêu.** Bật ImagePolicyWebhook từ bộ tệp cho sẵn, đặt đúng hành vi khi webhook chết, và biết khi nào chỉ cần Gatekeeper, trong 10 phút.

**Đọc.** [CKS Book 06](#/docs/cksbook-06) §"Đưa các Image Registry được phép vào whitelist bằng OPA GateKeeper", §"Đưa các Image Registry được phép vào whitelist bằng admission controller plugin ImagePolicyWebhook" và §"Cấu hình admission controller plugin ImagePolicyWebhook". Phần §"Triển khai ứng dụng Backend" chỉ đọc để hiểu luồng.

**Bẫy.** Quên một trong ba mảnh: tên plugin trong \`--enable-admission-plugins\`, cờ \`--admission-control-config-file\`, và mount thư mục cấu hình vào Pod API server. Bẫy thứ hai: để \`defaultAllow: true\`, webhook chết thì mọi image đều lọt. Bẫy thứ ba: tên tệp trong sách lúc là \`...-admission-config.yaml\`, lúc là \`...-admission-configuration.yaml\`; cờ phải trỏ đúng tệp thật. Bẫy thứ tư: viết tiền tố registry thiếu dấu \`/\` cuối, \`gcr.io\` sẽ khớp cả \`gcr.io.evil.com\`.

**Tự kiểm tra.** Ba thay đổi nào trong manifest của API server để bật plugin? \`defaultAllow: false\` nghĩa là gì khi webhook không trả lời? Tệp nào chứa địa chỉ của webhook?`,
      },
      {
        id: "cs-w4-3",
        text: "Phân tích tĩnh: Hadolint, Kubesec và KubeLinter",
        lesson: `**Mục tiêu.** Chạy công cụ trên Dockerfile và manifest, dịch từng cảnh báo thành một dòng sửa cụ thể, và chạy lại cho sạch, trong 6 phút.

**Đọc.** [CKS Book 06](#/docs/cksbook-06) §"Phân tích tĩnh Workload", §"Dùng Hadolint để phân tích Dockerfile" và §"Dùng Kubesec để phân tích Kubernetes Manifest". Đọc thêm [KubeLinter](https://docs.kubelinter.io/) vì đề hiện hành nêu tên nó mà sách không có.

**Bẫy.** Sửa mọi cảnh báo khi đề chỉ yêu cầu một số mục, tốn giờ và dễ làm hỏng ứng dụng. Bẫy thứ hai: làm theo gợi ý AppArmor và seccomp dạng annotation trong output Kubesec của sách; hãy dùng các trường trong \`securityContext\`. Bẫy thứ ba: đặt \`runAsNonRoot: true\` cho image chỉ chạy được bằng root rồi không kiểm Pod; phân tích tĩnh sạch không có nghĩa là Pod chạy được. Bẫy cuối: tưởng Kubesec kiểm cluster; nó chỉ chấm nội dung tệp.

**Tự kiểm tra.** Viết lệnh chấm \`pod.yaml\` bằng Kubesec và bằng KubeLinter. Khác nhau giữa phân tích tĩnh và quét lỗ hổng? Kể ba lỗi Dockerfile mà công cụ thường bắt.`,
      },
      {
        id: "cs-w4-4",
        text: "Trivy: quét image, lọc severity và SBOM",
        lesson: `**Mục tiêu.** Quét image của mọi Pod trong một namespace, chỉ ra Pod có lỗ hổng \`CRITICAL\` và gỡ đúng chúng trong 6 phút; thêm vào đó sinh được một SBOM.

**Đọc.** [CKS Book 06](#/docs/cksbook-06) §"Quét Image để tìm các lỗ hổng đã biết" và §"Những điểm cốt yếu cho kỳ thi". Phần SBOM không có trong sách: đọc bài SBOM ở [giáo trình CKS](#/roadmap/cks) tuần 6 và [Trivy SBOM](https://trivy.dev/latest/docs/supply-chain/sbom/).

**Bẫy.** Chép cờ \`--security-checks\` từ hình trong sách; bản mới dùng \`--scanners\`. Bẫy thứ hai: đọc bảng kết quả dài bằng mắt; luôn lọc bằng \`--severity\`. Bẫy thứ ba: xoá Pod do Deployment quản lý, nó được tạo lại ngay; phải xử lý ở Deployment. Bẫy thứ tư: bỏ sót image của init container.

**Tự kiểm tra.** Viết lệnh chỉ liệt kê lỗ hổng \`CRITICAL\` của \`nginx:1.23.3-alpine\`. Lệnh nào liệt kê image theo từng Pod trong namespace \`r61\`? Viết lệnh sinh SBOM dạng SPDX JSON ra tệp.`,
      },
    ],
  },
  {
    id: "cs-w5",
    week: "Tuần 5",
    title: "Monitoring, Logging and Runtime Security (20%) và tổng duyệt",
    goal: "Đọc và sửa được rule Falco, làm container bất biến lúc chạy, bật audit log theo đúng yêu cầu, rồi tổng duyệt bấm giờ để ra danh sách ôn cuối.",
    practice: "Làm **Bài tập mẫu** cuối chương 7, đối chiếu [Phụ lục A](#/docs/cksbook-A). Bài audit log làm hai lần, lần hai không mở sách. Sau đó chọn bài trải đủ sáu domain, làm liền 2 giờ và ghi lại mọi bài quá giờ.",
    resources: [
      { label: "CKS Book 07 — Monitoring, Logging, and Runtime Security", href: "#/docs/cksbook-07" },
      { label: "CKS Book A — Đáp án các câu hỏi ôn tập", href: "#/docs/cksbook-A" },
      { label: "Ôn lại: giáo trình CKS", href: "#/roadmap/cks" },
      { label: "kubernetes.io — Auditing", href: "https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/" },
    ],
    items: [
      {
        id: "cs-w5-1",
        text: "Falco: đọc rule, đổi output và tìm Pod vi phạm",
        lesson: `**Mục tiêu.** Từ một dòng log Falco tìm ra Pod gây ra nó, sửa \`output\` của rule theo định dạng đề cho và thấy log mới, trong 8 phút.

**Đọc.** [CKS Book 07](#/docs/cksbook-07) §"Cấu hình Falco", §"Tạo event và kiểm tra log của Falco", §"Kiến thức cơ bản về file rule của Falco" (rule, macro, list), §"Mổ xẻ một rule có sẵn" và §"Ghi đè các rule có sẵn".

**Bẫy.** Sửa thẳng \`falco_rules.yaml\`; tệp này bị ghi đè khi nâng cấp, hãy đặt bản sửa ở \`falco_rules.local.yaml\`. Bẫy thứ hai: chỉ chép dòng \`output\` sang tệp local. Khi định nghĩa lại rule theo cách của sách, phải có đủ \`desc\`, \`condition\`, \`output\`, \`priority\`. Bẫy thứ ba: tên systemd unit có thể khác \`falco\`; tìm bằng \`systemctl list-units | grep falco\`. Bẫy thứ tư: trong sách, dấu số tròn là chú thích, đừng chép vào rule.

**Tự kiểm tra.** Ba loại phần tử của tệp rule là gì? Viết \`output\` in thời điểm, tên user và ID container. Có \`container_id\` trong log thì tìm Pod bằng cách nào?`,
      },
      {
        id: "cs-w5-2",
        text: "Container bất biến lúc chạy",
        lesson: `**Mục tiêu.** Biến một Pod ghi vào filesystem thành Pod có root filesystem chỉ đọc mà ứng dụng vẫn chạy, trong 5 phút, và lọc ra Pod chưa bất biến trong một namespace.

**Đọc.** [CKS Book 07](#/docs/cksbook-07) §"Đảm bảo tính bất biến của container", §"Sử dụng Distroless Container Image", §"Cấu hình Container bằng ConfigMap hoặc Secret" và §"Cấu hình root filesystem chỉ đọc cho Container".

**Bẫy.** Bật \`readOnlyRootFilesystem: true\` rồi dừng ở đó; ứng dụng cần ghi \`/tmp\`, cache hay tệp PID sẽ chết. Đọc log, tìm đường dẫn bị từ chối, mount \`emptyDir\` đúng vào đó. Bẫy thứ hai: đặt trường này ở cấp Pod; nó chỉ có trong \`securityContext\` của **container**. Bẫy thứ ba: coi container là bất biến trong khi \`privileged: true\`; process đó có thể mount lại filesystem. Bẫy cuối: nghĩ distroless là chặn được mọi shell; \`kubectl debug\` vẫn gắn được container tạm.

**Tự kiểm tra.** \`readOnlyRootFilesystem\` nằm ở cấp nào? nginx báo không ghi được \`/var/cache/nginx\`: sửa thế nào mà vẫn giữ filesystem chỉ đọc? Vì sao \`privileged: true\` làm mất tính bất biến?`,
      },
      {
        id: "cs-w5-3",
        text: "Audit log: policy, cờ và volume của API server",
        lesson: `**Mục tiêu.** Viết audit policy theo ba yêu cầu cho sẵn, bật ghi log ra tệp với giới hạn lưu trữ, và tìm thấy event tương ứng, trong 12 phút.

**Đọc.** [CKS Book 07](#/docs/cksbook-07) §"Tìm hiểu về Audit Log" và bảng bốn level, §"Tạo file Audit Policy", §"Cấu hình Log Backend". Lướt §"Cấu hình Webhook Backend" để biết cờ khác ở đâu.

**Bẫy.** Đặt rule tổng quát lên trước. Rule khớp **đầu tiên** quyết định level, nên rule cụ thể phải đứng trên. Bẫy thứ hai: ghi Secret ở level \`Request\` hay \`RequestResponse\`, nội dung Secret sẽ nằm trong log; dùng \`Metadata\`. Bẫy thứ ba: mount thư mục log với \`readOnly: true\`, hoặc quên mount, API server không lên lại. Bẫy thứ tư: sửa nội dung tệp policy mà không khởi động lại API server; kubelet chỉ tạo lại Pod khi **manifest** đổi.

**Tự kiểm tra.** Bốn level ghi gì khác nhau? Viết hai rule: Secret và ConfigMap ở \`Metadata\`, mọi thứ còn lại không ghi. Cờ nào giữ log 5 ngày?`,
      },
      {
        id: "cs-w5-4",
        text: "Tổng duyệt sáu domain và danh sách ôn cuối",
        lesson: `**Mục tiêu.** Làm liền 2 giờ một bộ bài trải đủ sáu domain, tự chấm bằng Phụ lục A và ra được danh sách ôn không quá năm việc.

**Đọc.** [CKS Book A](#/docs/cksbook-A), mỗi chương từ 2 tới 7 chỉ mở **sau khi** tự làm. Đọc lại mục "Những điểm cốt yếu cho kỳ thi" của chương có nhiều bài quá giờ nhất. Bù phần sách không có bằng [ngân hàng đề CKS](#/practice/cks/bank).

**Bẫy.** Chép lời giải của sách mà không để ý phiên bản: đáp án chương 4 dùng annotation AppArmor cũ, đáp án chương 3 nâng cấp từ kho apt đã ngừng, đáp án chương 2 cài Dashboard bằng manifest cũ. Bẫy thứ hai: sửa API server ở nhiều bài liên tiếp mà không chờ nó chạy lại, rồi không biết thay đổi nào gây lỗi. Bẫy thứ ba: làm đúng nhưng sai chỗ; mỗi bài đều phải kết nối đúng host và namespace trước.

**Tự kiểm tra.** Quy trình an toàn bốn bước khi sửa manifest của API server là gì? Những loại bài nào buộc phải sửa manifest này? Bài nào của bạn quá giờ, và do quên lệnh hay do gỡ lỗi?`,
      },
    ],
  },
];
