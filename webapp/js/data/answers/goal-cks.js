// Đáp án mẫu cho câu tự kiểm — roadmap CKS (cks).
// Khoá = khoá nút roadmap (goalId/nodeId). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cks/cka": {
    a: "Chỉ nên tự trả lời là có khi làm được các việc sau trên một cluster kubeadm mà không mở tài liệu: `kubeadm init` và `kubeadm join`, nâng cấp đúng thứ tự control plane trước worker sau, sao lưu và khôi phục etcd, sửa node `NotReady` qua `systemctl status kubelet` và `journalctl -u kubelet`, và cứu API server sau khi sửa sai manifest static pod bằng `crictl ps -a`, `crictl logs`. Lý do: CKS đòi CKA còn hiệu lực và coi toàn bộ kỹ năng CKA là đương nhiên, vì hầu hết tác vụ CKS (audit log, encryption at rest, admission plugin, fix finding của kube-bench) đều sửa cờ trong `/etc/kubernetes/manifests/kube-apiserver.yaml` hoặc cấu hình kubelet, và một cờ sai là API server chết. Thói quen bắt buộc: sao lưu manifest ra ngoài thư mục `manifests` trước khi sửa, sửa từng cờ một và chờ API server lên (`watch crictl ps`) rồi mới sửa tiếp.",
    k: [
      "Làm được không tra: init, join, nâng cấp, sao lưu và khôi phục etcd, sửa node `NotReady`",
      "Cứu được API server sau khi sửa sai manifest bằng `crictl ps -a` và `crictl logs`",
      "CKS coi kỹ năng CKA là đương nhiên: hầu hết tác vụ đều sửa manifest API server hoặc cấu hình kubelet",
      "Luôn sao lưu manifest trước khi sửa và sửa từng cờ một",
    ],
  },
  "cks/cis": {
    a: "Mỗi finding của kube-bench có mã số và phần Remediation nói rõ cờ cần thêm, bỏ hay đổi. API server là static pod nên sửa trong `/etc/kubernetes/manifests/kube-apiserver.yaml` trên node control plane, sau khi đã sao lưu manifest ra ngoài thư mục `manifests` (ví dụ `cp /etc/kubernetes/manifests/kube-apiserver.yaml /root/apiserver-bak.yaml`). Lưu file xong kubelet tự tạo lại pod; theo dõi bằng `watch crictl ps`, nếu container `Exited` thì đọc `crictl logs <id>` hoặc log trong `/var/log/pods`, không cứu được thì chép bản sao lưu đè lại. Khi API server đã lên, chạy lại `kube-bench run --targets master` hoặc `kube-bench run --check <mã>` và xác nhận mục đó chuyển sang PASS. Nên sửa từng cờ một rồi kiểm, để biết cờ nào làm hỏng.",
    k: [
      "Sửa `/etc/kubernetes/manifests/kube-apiserver.yaml` theo phần Remediation của finding",
      "Sao lưu manifest ra ngoài thư mục `manifests` trước khi sửa",
      "Chờ kubelet tạo lại pod: `watch crictl ps`, lỗi thì `crictl logs`",
      "Chạy lại `kube-bench` (`--check <mã>` hoặc `--targets master`) cho tới khi PASS",
    ],
  },
  "cks/netpol": {
    a: "Mặc định Kubernetes cho phép giao tiếp Pod-với-Pod không hạn chế trên mọi namespace, nên một Pod bị xâm nhập ở namespace này có thể truy cập thẳng các dịch vụ nhạy cảm ở namespace khác. Policy từ chối mặc định (`podSelector: {}`, khai báo `policyTypes` mà không có quy tắc cho phép nào) đảo mặc định đó thành đặc quyền tối thiểu: mọi Pod trong namespace bị cô lập, sau đó chỉ mở từng luồng thật sự cần bằng các policy cộng dồn; cách ngược lại, tức liệt kê thứ cần chặn, luôn bỏ sót. Nó chặn di chuyển ngang ở tầng mạng: từ Pod đã chiếm quét và kết nối sang Pod khác trong cùng namespace hay khác namespace như database, API nội bộ; nếu chặn cả egress thì chặn luôn kết nối ra ngoài, ví dụ tới metadata endpoint `169.254.169.254` của cloud. Nó vô tác dụng nếu CNI không có network policy controller, và khi chặn egress phải mở lại DNS.",
    k: [
      "Mặc định mọi Pod nói chuyện được với mọi Pod, kể cả xuyên namespace",
      "Từ chối mặc định đổi thành đặc quyền tối thiểu: cô lập tất cả rồi mở dần bằng policy cho phép",
      "Chặn di chuyển ngang ở tầng mạng từ Pod bị chiếm sang Pod, namespace khác; chặn egress thì chặn cả metadata endpoint",
      "Cần network policy controller thực thi; chặn egress thì phải mở lại DNS",
    ],
  },
  "cks/ingress": {
    a: "Chứng chỉ và khoá riêng nằm trong một **Secret** kiểu `kubernetes.io/tls` với hai key `tls.crt` và `tls.key`, tạo bằng `kubectl create secret tls <tên> --cert=tls.crt --key=tls.key`; Ingress tham chiếu nó ở `spec.tls[].secretName` cùng danh sách `hosts`, và Secret phải ở cùng namespace với Ingress. Đọc được nó gồm: Ingress controller, vì nó cần đọc Secret để thực hiện TLS termination; mọi user hay service account có quyền RBAC `get`, `list` hoặc `watch` trên Secret của namespace đó; bất kỳ ai tạo được Pod trong namespace, vì Pod có thể mount Secret; và ai đọc được etcd hay bản sao lưu etcd, bởi mặc định Secret chỉ được encode Base64 chứ không mã hoá. Vì vậy cần RBAC hẹp trên Secret và bật encryption at rest.",
    k: [
      "Secret kiểu `kubernetes.io/tls` (`tls.crt`, `tls.key`), cùng namespace với Ingress, tham chiếu ở `spec.tls[].secretName`",
      "Ingress controller đọc Secret để làm TLS termination",
      "Ai có quyền đọc Secret hoặc tạo Pod trong namespace, và ai đọc được etcd, đều lấy được khoá riêng",
    ],
  },
  "cks/rbac": {
    a: "Những quyền cho phép tự nâng quyền thì coi như cluster-admin. Wildcard `*` trên verbs và resources ở phạm vi cluster chính là cluster-admin dưới tên khác. Quyền tạo hay sửa RoleBinding, ClusterRoleBinding cùng verb `bind`, hoặc verb `escalate` trên Role, ClusterRole, cho phép tự gán cho mình bất kỳ quyền nào; ClusterRole mặc định `admin` có sẵn quyền trên Role và RoleBinding trong namespace; verb `impersonate` thì cho phép đóng vai user hay nhóm khác. Quyền `get`, `list` Secret trên toàn cluster đọc được token của mọi service account; quyền tạo Pod (trực tiếp hoặc qua Deployment, DaemonSet, Job) cho phép chạy Pod dùng service account quyền cao, mount Secret hay `hostPath`; quyền `create` trên `serviceaccounts/token` phát hành được token cho service account khác. Kiểm tra bằng `kubectl auth can-i --list --as=<danh tính>`.",
    k: [
      "Wildcard `*` trên verbs và resources ở phạm vi cluster",
      "Tự cấp quyền: tạo hay sửa RoleBinding/ClusterRoleBinding, verb `bind`, `escalate`, `impersonate`",
      "Đọc Secret toàn cluster, hoặc tạo Pod dùng service account quyền cao, mount Secret, `hostPath`",
    ],
  },
  "cks/api": {
    a: "Với **anonymous access**, request không kèm credential vẫn được nhận dưới danh tính `system:anonymous` thuộc nhóm `system:unauthenticated`; chỉ cần một binding lỡ cấp quyền cho danh tính hay nhóm này là bất kỳ ai chạm được tới cổng API server đều đọc hoặc sửa được cluster, còn trên kubelet thì anonymous cho phép gọi thẳng API của kubelet. Phòng bằng `--anonymous-auth=false`, với kubelet là `authentication.anonymous.enabled: false` và `authorization.mode: Webhook`; kiểm bằng `kubectl auth can-i list pods --as=system:anonymous`. Với **token tự gắn**, mọi Pod mặc định có token của service account tại `/var/run/secrets/kubernetes.io/serviceaccount`; kẻ chiếm được container đọc file đó và gọi API server với đúng quyền của service account. Phòng bằng `automountServiceAccountToken: false` cho Pod không cần gọi API, và service account riêng với RBAC tối thiểu.",
    k: [
      "Anonymous: request không credential chạy dưới `system:anonymous`; một binding sai là lộ API cho mọi người",
      "Tắt bằng `--anonymous-auth=false`; kubelet tắt anonymous và dùng `authorization.mode: Webhook`",
      "Token tự gắn: chiếm được container là có token để gọi API với quyền của service account",
      "Phòng bằng `automountServiceAccountToken: false`, service account riêng, RBAC tối thiểu",
    ],
  },
  "cks/upgrade": {
    a: "Bản vá bảo mật chỉ được phát hành cho các phiên bản còn được hỗ trợ: dự án Kubernetes ra ba phiên bản minor mỗi năm và chỉ duy trì bản vá cho ba minor gần nhất. Cluster chạy phiên bản cũ vì thế mang những CVE đã được công bố, có mô tả và thường có cả mã khai thác, trong API server, kubelet, etcd hay container runtime, mà không bao giờ được vá; kẻ tấn công chỉ việc dò phiên bản rồi dùng lỗ hổng đã biết. Càng tụt lại càng khó vá gấp, vì chỉ nên nâng từng minor một và mỗi minor có thể gỡ API cũ, nên không nhảy thẳng lên bản đã vá được. Do đó nâng cấp đều đặn theo quy trình kubeadm, control plane trước, worker sau, là một biện pháp hardening chứ không chỉ để có tính năng mới.",
    k: [
      "Bản vá bảo mật chỉ có cho các phiên bản còn được hỗ trợ (ba minor gần nhất)",
      "Phiên bản cũ mang CVE đã công khai mà không được vá",
      "Tụt nhiều minor thì không vá gấp được, vì chỉ nâng được từng minor một",
    ],
  },
  "cks/kernel": {
    a: "**seccomp** chặn ngay ở cửa vào kernel: mỗi khi tiến trình gọi một syscall, bộ lọc xét tên syscall rồi cho qua (`SCMP_ACT_ALLOW`), trả lỗi (`SCMP_ACT_ERRNO`) hoặc ghi log (`SCMP_ACT_LOG`) trước khi kernel thực hiện bất cứ việc gì; nó trả lời câu hỏi tiến trình có được gọi syscall này hay không, nhưng không biết đối tượng bị tác động là file nào. **AppArmor** là một Linux Security Module, chặn sâu hơn, ở lúc kernel sắp cấp quyền truy cập một tài nguyên cụ thể: nó xét theo profile xem tiến trình có được đọc, ghi, thực thi đường dẫn này, dùng capability này hay mở kết nối mạng này không. Ví dụ seccomp cấm hẳn `mkdir`, còn AppArmor vẫn cho thao tác file nói chung nhưng cấm ghi ở mọi đường dẫn bằng một dòng `deny` trong profile. Trong Pod, hai cái khai báo ở `securityContext.seccompProfile` và `securityContext.appArmorProfile`, và profile phải có sẵn trên đúng node.",
    k: [
      "seccomp lọc ở cửa vào kernel: theo syscall, trước khi kernel thực hiện",
      "AppArmor (LSM) kiểm ở điểm truy cập tài nguyên: đường dẫn file, capability, mạng",
      "seccomp quyết định được gọi syscall nào; AppArmor quyết định được đụng tới tài nguyên nào",
      "Khai báo ở `seccompProfile` và `appArmorProfile`; profile phải nằm trên đúng node",
    ],
  },
  "cks/host": {
    a: "Node chỉ nên chạy đúng những gì Kubernetes cần: kubelet, container runtime và các thành phần hệ thống tối thiểu. Mọi dịch vụ khác đang chạy, mọi cổng lạ đang lắng nghe và mọi gói không dùng (ví dụ `telnetd`, máy chủ web hay FTP cài thừa) đều là bề mặt tấn công, nên phải tắt rồi gỡ. Tìm cổng và tiến trình mở nó bằng `ss -tlnp`; từ PID truy ra binary bằng `ls -l /proc/<pid>/exe` và ra unit bằng `systemctl status <pid>`; liệt kê dịch vụ đang chạy bằng `systemctl list-units --type=service --state=running`. Vô hiệu hoá bằng `systemctl disable --now <unit>` (chỉ `stop` thì sau reboot nó chạy lại), gỡ gói bằng `apt remove`, rồi chạy lại `ss -tlnp` để xác nhận cổng đã đóng. Trước khi tắt phải chắc đó không phải kubelet hay containerd.",
    k: [
      "Chỉ giữ kubelet, container runtime và thành phần hệ thống tối thiểu; còn lại tắt rồi gỡ",
      "`ss -tlnp` tìm cổng đang lắng nghe và tiến trình; `/proc/<pid>/exe`, `systemctl status <pid>` truy ra dịch vụ",
      "`systemctl disable --now` thay vì chỉ `stop`; gỡ gói bằng `apt remove`",
    ],
  },
  "cks/psa": {
    a: "Ba mức xếp từ mở tới chặt. **privileged** không hạn chế trường nào. **baseline** chặn các đường nâng quyền đã biết: cấm `privileged: true`, cấm dùng namespace của host (`hostNetwork`, `hostPID`, `hostIPC`), cấm volume `hostPath` và `hostPort`, không cho `capabilities.add` ngoài bộ mặc định, không cho seccomp hay AppArmor ở chế độ `Unconfined`. **restricted** giữ toàn bộ baseline và bắt buộc thêm: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: [\"ALL\"]` (chỉ được add `NET_BIND_SERVICE`), `seccompProfile.type` là `RuntimeDefault` hoặc `Localhost`, và chỉ dùng một số loại volume an toàn. Mức được áp theo namespace bằng label `pod-security.kubernetes.io/<mode>=<mức>` với ba mode `enforce`, `audit`, `warn`.",
    k: [
      "privileged: không hạn chế; baseline: chặn nâng quyền đã biết; restricted: hardening tối đa",
      "baseline cấm `privileged`, `hostNetwork`/`hostPID`/`hostIPC`, `hostPath`, `hostPort`, capability thêm ngoài mặc định",
      "restricted thêm `runAsNonRoot`, `allowPrivilegeEscalation: false`, drop `ALL`, seccomp `RuntimeDefault`",
      "Áp theo namespace bằng label `pod-security.kubernetes.io/` với mode `enforce`, `audit`, `warn`",
    ],
  },
  "cks/secrets": {
    a: "Mặc định Secret chỉ được **encode Base64**, không mã hoá: Base64 đảo ngược được ngay, nên dữ liệu nằm trong etcd coi như plaintext. Thứ bảo vệ nó lúc đó chỉ là RBAC ở API server và việc etcd đòi chứng chỉ client; ai đọc được file dữ liệu của etcd, bản snapshot sao lưu, hoặc có chứng chỉ để chạy `etcdctl get /registry/secrets/<ns>/<tên>` đều thấy nội dung. **Encryption at rest** thêm một lớp: API server mã hoá Secret trước khi ghi vào etcd theo `EncryptionConfiguration` (provider như `aescbc` hay `secretbox`, provider đứng đầu danh sách dùng để mã hoá) nạp qua cờ `--encryption-provider-config`; khi đó giá trị trong etcd mang tiền tố `k8s:enc:aescbc:v1:`. Secret có từ trước chỉ được mã hoá khi được ghi lại (`kubectl get secrets -A -o json | kubectl replace -f -`), và ai có quyền đọc qua API vẫn nhận plaintext.",
    k: [
      "Mặc định chỉ Base64, tức plaintext trong etcd và trong bản sao lưu",
      "Lớp bảo vệ mặc định chỉ là RBAC và chứng chỉ client của etcd",
      "Encryption at rest: API server mã hoá trước khi ghi, theo `EncryptionConfiguration` và `--encryption-provider-config`",
      "Secret cũ phải ghi lại mới được mã hoá; đọc qua API vẫn ra plaintext",
    ],
  },
  "cks/admission": {
    a: "Một request đi qua API server theo thứ tự xác thực, ủy quyền, rồi admission control; trong admission, **mutating** admission chạy trước, tiếp đó là **validating** admission, sau cùng tài nguyên mới được lưu vào bộ lưu trữ. Mutating admission controller được phép sửa tài nguyên, còn validating thì không, chỉ chấp nhận hoặc từ chối; thứ tự này bảo đảm validating thấy tài nguyên ở dạng cuối cùng sau mọi mutation. Policy engine như Gatekeeper hay Kyverno chạy thành Pod trong cluster và cắm vào bằng admission webhook cấu hình động: nó tạo một `ValidatingWebhookConfiguration` (thêm `MutatingWebhookConfiguration` nếu dùng mutation) để API server gửi yêu cầu tới service của nó đánh giá. `failurePolicy` quyết định khi webhook không phản hồi thì yêu cầu được chấp nhận (`Ignore`, fail open) hay bị từ chối (`Fail`).",
    k: [
      "Thứ tự: xác thực, ủy quyền, mutating admission, validating admission, rồi mới lưu",
      "Mutating sửa được tài nguyên; validating chỉ chấp nhận hoặc từ chối, và thấy tài nguyên sau mutation",
      "Policy engine (Gatekeeper, Kyverno) cắm vào bằng admission webhook qua WebhookConfiguration",
      "`failurePolicy` quyết định fail open hay fail closed khi webhook không phản hồi",
    ],
  },
  "cks/isolation": {
    a: "**Sandbox runtime** như gVisor (handler `runsc`) chặn kiểu tấn công thoát khỏi container qua kernel của host: container thường gọi syscall thẳng vào kernel dùng chung, nên một lỗ hổng kernel đủ để chiếm node; với gVisor, syscall bị một kernel giả lập chắn lại và không tới thẳng kernel host. Dùng bằng cách tạo `RuntimeClass` rồi đặt `runtimeClassName` trong Pod, hợp cho workload không tin cậy hoặc multi-tenant. **mTLS của service mesh** chặn tấn công trên đường truyền giữa các service: cả client lẫn server trình chứng chỉ để xác thực lẫn nhau và lưu lượng được mã hoá, nên kẻ đã vào được mạng cluster không nghe lén, không sửa gói và không giả danh service khác được; mesh như Istio hay Linkerd tự động hoá việc này qua sidecar proxy. Hai lớp bổ sung nhau: một lớp giữ ranh giới giữa container và node, một lớp giữ ranh giới giữa các service.",
    k: [
      "Sandbox runtime chặn container escape: syscall không tới thẳng kernel của host",
      "Dùng qua `RuntimeClass` (handler `runsc`) và `runtimeClassName` trong Pod",
      "mTLS: hai phía xác thực nhau bằng chứng chỉ và mã hoá, chặn nghe lén và giả danh service trong mạng cluster",
    ],
  },
  "cks/images": {
    a: "Image nhỏ hơn chứa ít gói, thư viện và công cụ hơn, nên có ít CVE hơn và kẻ chiếm được container có ít thứ để dùng tiếp: không shell, không trình quản lý gói, không `curl` hay trình biên dịch. Vì vậy nên dùng base image tối giản (alpine, distroless), multi-stage build để bỏ công cụ build khỏi image cuối, ghim tag cụ thể hoặc digest, và chạy bằng user không phải root. Trivy không phân tích hành vi mà đọc nội dung các layer của image, lập danh sách thành phần rồi đối chiếu phiên bản với cơ sở dữ liệu lỗ hổng. Nó báo CVE ở hai tầng: gói của hệ điều hành trong base image (apk, deb, rpm) và thư viện phụ thuộc của ứng dụng theo từng ngôn ngữ (jar, npm, pip, module Go), kèm mức độ và phiên bản đã vá. Lọc bằng `trivy image --severity HIGH,CRITICAL <image>`.",
    k: [
      "Ít gói và công cụ hơn: ít CVE hơn, ít phương tiện cho kẻ tấn công sau khi vào container",
      "Base tối giản (alpine, distroless), multi-stage build, ghim tag hoặc digest, user không phải root",
      "Trivy đối chiếu thành phần trong image với cơ sở dữ liệu CVE: gói hệ điều hành và thư viện của ứng dụng",
    ],
  },
  "cks/registry": {
    a: "Phải chặn ở bước admission, vì chỉ ở đó mới từ chối được Pod trước khi nó được tạo. Cách một là policy engine: Kyverno `ClusterPolicy` có rule `validate` với pattern image dạng `registry.company.io/*` và `validationFailureAction: Enforce`, hoặc Gatekeeper với một ConstraintTemplate và Constraint về registry được phép; nhớ phủ cả `initContainers`. Cách hai là admission plugin **ImagePolicyWebhook**: viết `AdmissionConfiguration` trỏ `kubeConfigFile` tới webhook bên ngoài, đặt `defaultAllow: false` để webhook chết thì từ chối (fail-closed), rồi thêm `ImagePolicyWebhook` vào `--enable-admission-plugins` và khai báo `--admission-control-config-file` cho API server. Với yêu cầu đã ký: ký image bằng cosign và để policy xác minh chữ ký lúc admission, đồng thời tham chiếu image bằng digest `@sha256:...` để nội dung không bị thay sau khi ký.",
    k: [
      "Chặn ở admission: policy Kyverno hoặc Gatekeeper giới hạn registry, ở chế độ enforce",
      "Hoặc ImagePolicyWebhook với `defaultAllow: false` (fail-closed), cấu hình qua cờ của API server",
      "Đã ký: ký bằng cosign, xác minh chữ ký lúc admission, tham chiếu image bằng digest",
    ],
  },
  "cks/falco": {
    a: "Một rule Falco gồm `rule` (tên), `desc` (mô tả), `condition` (biểu thức lọc trên các sự kiện syscall, thường ghép từ macro và list như `spawned_process and container and shell_procs`), `output` (mẫu thông báo với các field như `%evt.time`, `%user.name`, `%container.id`, `%proc.cmdline`) và `priority` (từ `EMERGENCY` tới `DEBUG`). Rule mặc định nằm ở `/etc/falco/falco_rules.yaml`; muốn sửa thì chép rule sang `/etc/falco/falco_rules.local.yaml`, chỉnh ở đó rồi `systemctl restart falco`. Falco quan sát syscall ở tầng kernel của node, nên thấy những hành vi mà ứng dụng không bao giờ tự ghi log: shell được mở trong container, tiến trình lạ được chạy, file nhạy cảm bị đọc, binary bị ghi đè, kết nối mạng bất thường. Log ứng dụng chỉ có những gì lập trình viên chủ động in ra, và kẻ tấn công có thể tắt hay xoá nó.",
    k: [
      "Rule gồm `rule`, `desc`, `condition`, `output`, `priority`",
      "`condition` lọc sự kiện syscall bằng macro và list; `output` dùng các field `%...`",
      "Rule tuỳ biến đặt ở `/etc/falco/falco_rules.local.yaml`, sửa xong restart Falco",
      "Thấy hành vi ở tầng syscall (shell trong container, tiến trình lạ, đọc file nhạy cảm) mà ứng dụng không tự log",
    ],
  },
  "cks/audit": {
    a: "Bốn mức tăng dần về lượng dữ liệu: `None` không ghi sự kiện; `Metadata` chỉ ghi siêu dữ liệu của request (user, verb, resource, thời điểm), không có body; `Request` ghi thêm body của request nhưng không ghi response; `RequestResponse` ghi cả body request lẫn body response. Nội dung Secret lọt vào audit log ở hai mức sau: `Request` ghi dữ liệu Secret khi có lệnh tạo hoặc sửa, vì nó nằm trong body gửi lên, còn `RequestResponse` ghi cả khi đọc, vì response của `get` hay `list` chứa dữ liệu Secret. Vì thế trên hệ thống thật, rule cho Secret thường chỉ nên ở mức `Metadata`. Trong audit policy, rule khớp đầu tiên được áp dụng nên thứ tự rule quan trọng; policy được nạp bằng `--audit-policy-file` và log ghi ra theo `--audit-log-path`.",
    k: [
      "`None` < `Metadata` < `Request` (thêm body request) < `RequestResponse` (thêm body response)",
      "`RequestResponse` ghi nội dung Secret cả khi đọc; `Request` ghi khi tạo hoặc sửa",
      "Trên hệ thống thật, Secret chỉ nên audit ở mức `Metadata`",
      "Rule khớp đầu tiên được áp dụng; bật bằng `--audit-policy-file` và `--audit-log-path`",
    ],
  },
  "cks/scenario": {
    a: "Bước tiếp theo của kẻ tấn công đi theo bốn hướng, mỗi hướng có một lớp chặn: gọi API server bằng token của Pod thì bị chặn bởi lớp danh tính, tức `automountServiceAccountToken: false` hoặc service account riêng với RBAC tối thiểu. Nâng quyền và thoát ra node: bị chặn bởi lớp Pod, gồm SecurityContext mức restricted (`runAsNonRoot`, `allowPrivilegeEscalation: false`, drop `ALL` capabilities, `readOnlyRootFilesystem`, không `privileged`, không `hostPath`), seccomp, AppArmor, Pod Security Admission ở namespace, và gVisor cho workload không tin cậy. Di chuyển ngang sang Pod khác hoặc tới metadata endpoint: bị chặn bởi NetworkPolicy từ chối mặc định cả ingress lẫn egress. Hoạt động lén trong container: bị Falco phát hiện ở tầng syscall và để lại dấu vết trong audit log. Khi phát hiện thì cô lập Pod bằng label và NetworkPolicy thay vì xoá, để giữ tang chứng.",
    k: [
      "Danh tính: không tự gắn token, service account riêng với RBAC tối thiểu",
      "Pod: SecurityContext restricted, seccomp, AppArmor, Pod Security Admission, sandbox runtime",
      "Mạng: NetworkPolicy từ chối mặc định ingress và egress chặn di chuyển ngang",
      "Runtime: Falco và audit log phát hiện; cô lập Pod thay vì xoá để giữ tang chứng",
    ],
  },
  "cks/mock": {
    a: "Đây là câu tự đánh giá: sau mỗi đề mock, liệt kê những tác vụ còn phải mở tài liệu và ghi sẵn trang cần mở cho từng cái. Những tác vụ nhiều YAML thường phải tra là audit policy và các cờ `--audit-*` (trang Auditing), `EncryptionConfiguration` (Encrypting Secret Data at Rest), yêu cầu của từng mức (Pod Security Standards), profile seccomp và AppArmor, tất cả ở kubernetes.io/docs; field output của rule Falco ở falco.org/docs (Supported Fields); tuỳ chọn của Trivy ở tài liệu Trivy. Tra để chép khối YAML mẫu rồi sửa, không viết tay từ đầu. Những việc không nên còn phải tra: NetworkPolicy, RBAC, SecurityContext, `trivy image`, sao lưu và khôi phục manifest API server. Mốc tốc độ: audit policy dưới 8 phút, rule Falco dưới 6 phút, encryption at rest dưới 8 phút, mỗi finding kube-bench dưới 5 phút.",
    k: [
      "Sau mỗi đề mock, lập danh sách tác vụ còn phải tra kèm đúng trang cần mở",
      "kubernetes.io/docs: Auditing, Encrypting Secret Data at Rest, Pod Security Standards, seccomp, AppArmor",
      "Tài liệu của tool: falco.org/docs (Supported Fields), tài liệu Trivy",
      "Mốc: audit policy < 8 phút, Falco < 6 phút, encryption at rest < 8 phút, kube-bench < 5 phút mỗi finding",
    ],
  },
};
