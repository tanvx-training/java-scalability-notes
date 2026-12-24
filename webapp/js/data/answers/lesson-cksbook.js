// Đáp án mẫu cho câu tự kiểm — track Nước rút CKS với CKS Study Guide (Muschko) (cksbook).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cs-w1-1": {
    a: "Ba domain nặng 20% là Minimize Microservice Vulnerabilities, Supply Chain Security, và Monitoring, Logging and Runtime Security, cộng lại đã 60% điểm. Hai domain đổi trọng số so với sách là **Cluster Setup** (sách 10%, nay 15%) và **System Hardening** (sách 15%, nay 10%); Cluster Hardening giữ 15%. Ba nội dung đề nêu đích danh mà sách không dạy: SBOM trong phần hiểu supply chain, `KubeLinter` trong phần phân tích tĩnh, và mã hoá Pod-to-Pod bằng Cilium hoặc Istio (sách chỉ nói khái niệm mTLS). Vì đề đổi theo thời gian, hãy đối chiếu lại trang chính thức ngay trước khi đăng ký thi.",
    k: [
      "Ba domain 20%: Microservice Vulnerabilities, Supply Chain, Monitoring/Logging/Runtime",
      "Cluster Setup nay 15%, System Hardening nay 10%, ngược với sách",
      "Sách thiếu SBOM, KubeLinter và mã hoá Pod-to-Pod bằng Cilium hoặc Istio",
    ],
  },
  "cs-w1-2": {
    a: "`podSelector: {}` ở `spec` chọn **mọi Pod trong namespace của policy**, nên cùng `policyTypes: [Ingress, Egress]` và không có rule nào thì thành chặn mặc định cả hai hướng. Trong `from`, một phần tử chứa cả `namespaceSelector` và `podSelector` nghĩa là VÀ: Pod có label đó nằm trong namespace có label đó. Tách thành hai phần tử là HOẶC: mọi Pod của namespace kia, cộng với Pod khớp label trong namespace hiện tại, thường rộng hơn ý định. Khi hai policy cùng chọn một Pod, các rule cho phép được cộng dồn; không policy nào thu hẹp được quyền mà policy khác đã mở. Nhớ mở DNS port 53 UDP và TCP khi chặn egress.",
    k: [
      "`podSelector: {}` chọn mọi Pod trong namespace của policy",
      "Chung một phần tử là VÀ, tách hai phần tử là HOẶC",
      "Nhiều policy trên một Pod thì cộng dồn quyền cho phép",
      "Chặn egress thì phải mở lại DNS port 53 UDP và TCP",
    ],
  },
  "cs-w1-3": {
    a: "Bạn sửa `/etc/kubernetes/manifests/kube-apiserver.yaml` trên control plane node. Không cần `kubectl apply`: kubelet theo dõi thư mục này và tự tạo lại static Pod khi tệp thay đổi. Trước khi sửa, chép bản lưu ra **ngoài** thư mục manifests. Nếu API server không lên lại, `kubectl` vô dụng, nên dùng `crictl ps -a` để tìm container đã thoát, `crictl logs <id>` hoặc thư mục `/var/log/pods` để đọc lỗi, và `journalctl -u kubelet` nếu container còn chưa được tạo (thường do YAML sai). Khi cluster chạy lại, chạy kube-bench lần nữa để xác nhận mục đã chuyển sang PASS.",
    k: [
      "Sửa `/etc/kubernetes/manifests/kube-apiserver.yaml`, kubelet tự tạo lại Pod",
      "Bản sao lưu phải nằm ngoài thư mục manifests",
      "Khi `kubectl` hỏng: `crictl ps -a`, `crictl logs`, `/var/log/pods`, `journalctl -u kubelet`",
    ],
  },
  "cs-w1-4": {
    a: "Tạo Secret bằng `kubectl create secret tls accounting-secret --cert=tls.crt --key=tls.key -n <ns>`, trong cùng namespace với Ingress, rồi khai `spec.tls[].hosts` và `secretName`. Chặn metadata server bằng một NetworkPolicy egress có `ipBlock` với `cidr: 0.0.0.0/0` và `except: [\"169.254.169.254/32\"]`: mọi đích IPv4 khác vẫn được phép, riêng địa chỉ đó không khớp rule nào nên bị chặn. Kiểm binary bằng `echo \"<sha256>  kubelet\" | sha256sum --check`, kết quả `OK` là khớp; có thể chạy `sha256sum kubelet` rồi so bằng mắt nhưng dễ sót. Checksum phải lấy từ nguồn chính thức và đúng phiên bản, đúng kiến trúc.",
    k: [
      "`kubectl create secret tls <tên> --cert=... --key=...`, cùng namespace với Ingress",
      "`ipBlock` `0.0.0.0/0` với `except` `169.254.169.254/32`",
      "`echo \"<sha256>  kubelet\" | sha256sum --check`",
    ],
  },
  "cs-w2-1": {
    a: "Request ẩn danh nhận **403 Forbidden**. Khi anonymous auth đang bật, API server gán cho nó user `system:anonymous` thuộc group `system:unauthenticated`, tức là đã qua bước authentication; nó bị chặn ở bước authorization vì RBAC không cấp quyền liệt kê namespace. Nếu gửi credential sai, hoặc tắt anonymous auth, bạn mới nhận 401 Unauthorized. Trong subject của CSR, **CN** thành tên user và **O** thành group, nên RoleBinding phải khớp hai giá trị này. Approve bằng `kubectl certificate approve johndoe`, sau đó lấy certificate từ `.status.certificate` của CSR, giải mã base64 rồi nạp vào kubeconfig bằng `kubectl config set-credentials`.",
    k: [
      "403: request ẩn danh thành `system:anonymous`, bị chặn ở authorization",
      "401 khi credential sai hoặc anonymous auth bị tắt",
      "CN là tên user, O là group",
      "`kubectl certificate approve johndoe`",
    ],
  },
  "cs-w2-2": {
    a: "Kiểm bằng `kubectl auth can-i list pods --as=system:serviceaccount:k97:sa-api -n k97`. Token tự mount tắt được bằng `automountServiceAccountToken: false` ở **ServiceAccount** hoặc ở `spec` của **Pod**; khi cả hai cùng khai thì giá trị ở Pod thắng. Quyền `create` trên `pods` nguy hiểm vì người có nó chọn được ServiceAccount bất kỳ trong namespace để chạy Pod, rồi dùng token của ServiceAccount đó, hoặc mount Secret của namespace vào Pod để đọc dù không có quyền `get` trên Secret. Nếu namespace không bị Pod Security Admission ràng buộc, họ còn tạo được Pod privileged hoặc mount `hostPath` để ra node.",
    k: [
      "`kubectl auth can-i list pods --as=system:serviceaccount:k97:sa-api -n k97`",
      "`automountServiceAccountToken: false` ở ServiceAccount hoặc Pod; Pod thắng",
      "Tạo được Pod là dùng được token và Secret khác trong namespace",
    ],
  },
  "cs-w2-3": {
    a: "Dùng `sudo ss -ltnp | grep ':21 '` (cần `sudo` để thấy tên process và PID), hoặc `sudo lsof -i :21`. Tắt ngay và không cho chạy lại bằng `sudo systemctl disable --now <service>`, tương đương `stop` rồi `disable`; nếu có unit `.socket` kích hoạt nó thì tắt cả unit đó, và `systemctl mask` nếu cần chặn hẳn. Sau đó chạy lại `ss` để xác nhận port đã đóng, rồi gỡ package bằng `apt purge` nếu đề yêu cầu. `usermod -g` **thay** group chính của user, còn `usermod -aG` **thêm** user vào group phụ mà vẫn giữ các group cũ; dùng `-G` mà quên `-a` sẽ xoá các group phụ khác.",
    k: [
      "`sudo ss -ltnp` cho thấy process và PID đang nghe port",
      "`systemctl disable --now` và xử lý cả unit `.socket` nếu có",
      "`-g` thay group chính, `-aG` thêm group phụ",
    ],
  },
  "cs-w2-4": {
    a: "Trong `securityContext` của container khai `appArmorProfile` với `type: Localhost` và `localhostProfile: k8s-deny-write`; giá trị là **tên profile** đã nạp, không phải đường dẫn tệp. Annotation beta trong sách đã bị thay từ Kubernetes 1.30. Với seccomp, `localhostProfile` là đường dẫn tương đối từ `/var/lib/kubelet/seccomp`, ví dụ `profiles/audit.json`; muốn dùng profile của runtime thì đặt `type: RuntimeDefault`. Nạp AppArmor bằng `sudo apparmor_parser /etc/apparmor.d/k8s-deny-write` và kiểm bằng `sudo aa-status`, cả hai chạy trên đúng node sẽ chạy Pod. Cuối cùng `kubectl exec` thử thao tác bị cấm để thấy lỗi từ chối.",
    k: [
      "`appArmorProfile` với `type: Localhost` và tên profile, thay annotation cũ",
      "seccomp tính đường dẫn từ `/var/lib/kubelet/seccomp`",
      "`apparmor_parser` để nạp, `aa-status` để kiểm, trên node chạy Pod",
    ],
  },
  "cs-w3-1": {
    a: "Lệnh là `kubectl label ns psa pod-security.kubernetes.io/enforce=restricted`. Để qua mức `restricted`, container cần `allowPrivilegeEscalation: false`, `capabilities.drop: [\"ALL\"]`, `runAsNonRoot: true` và `seccompProfile.type` là `RuntimeDefault` hoặc `Localhost`; hai mục sau đặt được ở cấp Pod. Nếu Deployment tạo xong mà không có Pod, lỗi nằm ở **ReplicaSet**: PSA chỉ từ chối Pod, còn Deployment thì chỉ nhận cảnh báo nếu có mode `warn`. Xem bằng `kubectl describe rs -n psa` hoặc `kubectl get events -n psa`, đọc danh sách vi phạm trong thông báo `FailedCreate` rồi sửa từng mục.",
    k: [
      "`kubectl label ns psa pod-security.kubernetes.io/enforce=restricted`",
      "Cần `allowPrivilegeEscalation: false`, drop `ALL`, `runAsNonRoot: true`, seccomp profile",
      "Lỗi nằm ở event của ReplicaSet, không ở Deployment",
    ],
  },
  "cs-w3-2": {
    a: "**ConstraintTemplate** giữ logic: đoạn Rego cùng schema của tham số, và khi tạo nó sinh ra một CRD mới. **Constraint** là một object của CRD đó: nó chọn resource nào bị xét qua `match` và truyền giá trị qua `parameters`. Một template dùng được cho nhiều Constraint. Trong Rego, khi mọi điều kiện trong khối `violation` đều đúng thì có vi phạm, tức request **bị từ chối** kèm thông báo `msg`; vì vậy điều kiện phải mô tả trạng thái sai. Object có từ trước không bị xoá, nhưng lượt audit định kỳ ghi chúng vào Constraint; xem bằng `kubectl describe <kind> <tên>` ở phần `Violations` của `status`.",
    k: [
      "Template giữ logic Rego và schema; Constraint giữ `match` và `parameters`",
      "`violation` đúng nghĩa là request bị từ chối",
      "Vi phạm của object cũ nằm trong `status` của Constraint",
    ],
  },
  "cs-w3-3": {
    a: "Sinh key bằng `head -c 32 /dev/urandom | base64`. Sau khi API server chạy lại với `--encryption-provider-config`, mã hoá lại dữ liệu cũ bằng `kubectl get secrets -A -o json | kubectl replace -f -`: mỗi Secret được đọc ra rồi ghi lại, lần ghi này đi qua provider đầu danh sách. Kiểm chứng bằng `etcdctl get /registry/secrets/<ns>/<tên>` kèm `--cacert`, `--cert`, `--key`, đưa qua `hexdump -C`: giá trị đã mã hoá bắt đầu bằng tiền tố **`k8s:enc:aescbc:v1:<tên key>`** và không còn đọc được nội dung. Giữ `identity: {}` ở **cuối** danh sách để API server vẫn đọc được Secret chưa mã hoá trong lúc chuyển đổi.",
    k: [
      "`head -c 32 /dev/urandom | base64` sinh key 32 byte",
      "`kubectl get secrets -A -o json | kubectl replace -f -` để ghi lại",
      "Dữ liệu trong etcd có tiền tố `k8s:enc:aescbc:v1:`",
      "Provider đầu danh sách dùng để ghi; `identity` đặt cuối",
    ],
  },
  "cs-w3-4": {
    a: "Pod chọn RuntimeClass bằng `spec.runtimeClassName`; RuntimeClass nối với container runtime trên node qua `handler`, giá trị phải trùng tên runtime khai trong cấu hình containerd, ví dụ `runsc`. Kiểm bằng `kubectl exec <pod> -- dmesg`: trong gVisor output có dòng `Starting gVisor...`, vì Pod nói chuyện với kernel giả lập ở user space chứ không phải kernel của node. Ở TLS thường chỉ **server** chứng minh danh tính bằng certificate; ở **mTLS** cả hai bên đều phải đưa certificate, nên chặn được cả nghe lén lẫn giả mạo client. Istio làm mTLS bằng proxy, còn Cilium có thể mã hoá lưu lượng giữa các node bằng WireGuard hoặc IPsec mà không cần sidecar.",
    k: [
      "`runtimeClassName` ở Pod, `handler` trùng tên runtime trong containerd",
      "`dmesg` trong Pod in ra dòng khởi động gVisor",
      "TLS thường xác thực server; mTLS xác thực cả hai phía",
    ],
  },
  "cs-w4-1": {
    a: "Multi-stage build biên dịch ở stage đầu với đủ compiler và package, rồi stage cuối chỉ `COPY --from` tệp kết quả sang một base nhỏ. Image cuối không có compiler, mã nguồn, package manager, nên vừa nhẹ vừa ít thành phần có thể dính CVE hay bị kẻ tấn công tận dụng. Ghim digest bằng dạng `image: nginx@sha256:<64 ký tự hex>`; nếu ghi cả tag lẫn digest thì digest quyết định, và nội dung không khớp thì không pull được. **Digest** trả lời \"nội dung có đúng là bản này không\", còn **chữ ký** trả lời \"ai đã phát hành bản này\"; muốn chỉ chạy image do mình ký thì cần thêm bước xác minh chữ ký lúc admission.",
    k: [
      "Image cuối chỉ chứa kết quả build, không có compiler hay package manager",
      "`image: nginx@sha256:<digest>`; digest thắng tag",
      "Digest bảo đảm nội dung, chữ ký bảo đảm người phát hành",
    ],
  },
  "cs-w4-2": {
    a: "Trong manifest của API server cần: thêm `ImagePolicyWebhook` vào `--enable-admission-plugins` (giữ các plugin cũ như `NodeRestriction`), thêm `--admission-control-config-file` trỏ tới tệp AdmissionConfiguration, và mount thư mục chứa các tệp cấu hình cùng certificate bằng `volumes` và `volumeMounts`. `defaultAllow: false` nghĩa là **fail closed**: khi API server không gọi được webhook thì từ chối tạo Pod, an toàn hơn nhưng webhook hỏng sẽ chặn mọi Pod mới. Địa chỉ webhook nằm ở `clusters[].cluster.server` trong tệp **kubeconfig** mà `kubeConfigFile` của cấu hình plugin trỏ tới, kèm CA và client certificate.",
    k: [
      "`--enable-admission-plugins` có `ImagePolicyWebhook`, cộng `--admission-control-config-file`",
      "Mount thư mục cấu hình vào Pod API server",
      "`defaultAllow: false` là từ chối khi webhook không trả lời",
      "Địa chỉ webhook nằm trong tệp kubeconfig của plugin",
    ],
  },
  "cs-w4-3": {
    a: "Chạy `kubesec scan pod.yaml` và `kube-linter lint pod.yaml`; nếu chỉ có image thì dùng `docker run -i kubesec/kubesec:<tag> scan /dev/stdin < pod.yaml`. **Phân tích tĩnh** đọc cách viết Dockerfile hay manifest để tìm cấu hình kém an toàn mà không cần chạy hay build. **Quét lỗ hổng** (Trivy) xem các package bên trong image và đối chiếu với cơ sở dữ liệu CVE. Hai việc bổ sung nhau: manifest chuẩn vẫn có thể dùng image đầy CVE. Ba lỗi Dockerfile hay gặp: base image không ghim phiên bản hoặc dùng `latest`, user cuối là root, và dùng `ADD` ở chỗ `COPY` là đủ; ngoài ra là cài package mà không ghim phiên bản.",
    k: [
      "`kubesec scan pod.yaml` và `kube-linter lint pod.yaml`",
      "Phân tích tĩnh xét cách viết; quét lỗ hổng xét package trong image theo CVE",
      "Lỗi hay gặp: tag `latest`, chạy bằng root, dùng `ADD` thay vì `COPY`",
    ],
  },
  "cs-w4-4": {
    a: "Quét bằng `trivy image --severity CRITICAL nginx:1.23.3-alpine`; thêm `--ignore-unfixed` nếu chỉ quan tâm lỗ hổng đã có bản vá. Liệt kê image theo Pod bằng `kubectl get pods -n r61 -o custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[*].image`, và nhớ xem cả `.spec.initContainers[*].image`. Sinh SBOM bằng `trivy image --format spdx-json --output sbom.json nginx:1.23.3-alpine` (hoặc `cyclonedx`). **SBOM** là danh sách thành phần của image; có nó rồi, `trivy sbom sbom.json` quét lại được mà không cần image. Với Pod do Deployment quản lý, hãy sửa hoặc scale Deployment thay vì xoá Pod.",
    k: [
      "`trivy image --severity CRITICAL <image>`",
      "`custom-columns` hoặc `jsonpath` để ghép Pod với image, gồm cả init container",
      "`trivy image --format spdx-json --output sbom.json <image>`",
    ],
  },
  "cs-w5-1": {
    a: "Tệp rule gồm **rule** (điều kiện sinh cảnh báo, kèm `desc`, `condition`, `output`, `priority`), **macro** (điều kiện đặt tên để dùng lại) và **list** (tập giá trị dùng trong rule hay macro). Output theo yêu cầu là `output: \"%evt.time,%user.name,%container.id\"`, đặt trong bản định nghĩa lại rule ở `/etc/falco/falco_rules.local.yaml`; tệp này được nạp sau nên thắng bản gốc. Từ container ID, chạy `crictl ps --id <id>` trên node đó để thấy container và Pod chứa nó, hoặc `crictl inspect <id>` rồi đọc các label `io.kubernetes.pod.name` và `io.kubernetes.pod.namespace`. Sau khi sửa, khởi động lại Falco nếu nó không tự nạp lại, rồi xem log bằng `journalctl -u <unit>`.",
    k: [
      "Ba phần tử: rule, macro, list",
      "`%evt.time,%user.name,%container.id` đặt trong `falco_rules.local.yaml`",
      "`crictl ps --id <id>` hoặc `crictl inspect` để ra Pod",
    ],
  },
  "cs-w5-2": {
    a: "`readOnlyRootFilesystem: true` chỉ có ở `spec.containers[].securityContext`, nên phải đặt cho **từng container**. Khi nginx không ghi được `/var/cache/nginx`, giữ nguyên thiết lập đó và mount một volume `emptyDir` vào đúng đường dẫn; thường cần thêm `/var/run` cho tệp PID, và `/tmp` tuỳ ứng dụng. Volume vẫn ghi được vì nó không thuộc root filesystem, và dữ liệu mất khi Pod bị xoá. Container `privileged: true` có gần như toàn quyền của root trên node, kể cả quyền mount, nên process bên trong có thể mount lại filesystem ở chế độ ghi hoặc sửa thẳng node; vì vậy khi rà Pod bất biến phải kiểm cả hai trường.",
    k: [
      "`readOnlyRootFilesystem` đặt ở `securityContext` của từng container",
      "Mount `emptyDir` vào đúng đường dẫn cần ghi",
      "`privileged: true` cho phép mount lại, nên không còn bất biến",
    ],
  },
  "cs-w5-3": {
    a: "`None` không ghi; `Metadata` ghi ai, lúc nào, verb và resource nào, không có body; `Request` thêm body của request; `RequestResponse` thêm cả body của response. Hai rule viết theo thứ tự: đầu tiên `level: Metadata` với `resources: [{group: \"\", resources: [\"secrets\",\"configmaps\"]}]`, sau đó `level: None` không kèm điều kiện để bắt phần còn lại. Đảo thứ tự thì rule `None` khớp trước và không có gì được ghi. Giữ log 5 ngày bằng `--audit-log-maxage=5`, đi cùng `--audit-policy-file` và `--audit-log-path`. Cả tệp policy lẫn thư mục log phải được mount vào Pod API server, thư mục log ở chế độ ghi được.",
    k: [
      "`None`, `Metadata`, `Request`, `RequestResponse`, mỗi mức ghi thêm một phần",
      "Rule khớp đầu tiên quyết định, nên rule cụ thể đứng trước",
      "`--audit-log-maxage=5`, cùng `--audit-policy-file` và `--audit-log-path`",
      "Mount tệp policy và thư mục log ghi được vào Pod API server",
    ],
  },
  "cs-w5-4": {
    a: "Bốn bước: (1) chép `kube-apiserver.yaml` ra ngoài thư mục manifests; (2) chỉ sửa **một nhóm** thay đổi, gồm đủ cờ, `volumeMounts` và `volumes`; (3) chờ container mới chạy bằng `watch crictl ps` rồi thử `kubectl get nodes`; (4) nếu không lên, đọc `crictl logs` hoặc `/var/log/pods`, không sửa được nhanh thì trả lại bản lưu. Các bài phải sửa manifest này: mã hoá etcd, audit log, ImagePolicyWebhook, và các mục CIS về cờ hoặc admission plugin. Khi phân loại bài quá giờ, quên lệnh thì cần luyện gõ lặp lại, còn mất giờ vì gỡ lỗi thì luyện quy trình trên cho tới khi thành phản xạ.",
    k: [
      "Sao lưu ra ngoài manifests, sửa một nhóm, chờ `crictl ps`, lỗi thì đọc log hoặc trả lại",
      "Bài mã hoá etcd, audit log, ImagePolicyWebhook và CIS đều sửa manifest này",
      "Phân biệt quá giờ do quên lệnh với quá giờ do gỡ lỗi",
    ],
  },
};
