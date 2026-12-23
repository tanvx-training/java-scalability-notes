// Đáp án mẫu cho câu tự kiểm — track Nước rút CKA với CKA Study Guide (Muschko) (ckabook).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cb-w1-1": {
    a: "Theo trọng số giảm dần: **Xử lý sự cố** 30%, Kiến trúc, cài đặt và cấu hình cluster 25%, Service và mạng 20%, Workload và lập lịch 15%, Lưu trữ 10%. Xử lý sự cố là lĩnh vực nặng điểm nhất chứ không phải phần phụ, nên thời gian ôn phải nghiêng về nó trước tiên. Kỳ thi thường gồm 15–20 câu thực hành trong 2 giờ, trung bình khoảng 6–8 phút mỗi câu, và thường có điểm thành phần, vì vậy cố làm hết mọi câu có lợi hơn làm hoàn hảo chỉ vài câu.",
    k: [
      "Xử lý sự cố 30% đứng đầu, kế đến Kiến trúc, cài đặt và cấu hình cluster 25%",
      "Service và mạng 20%, Workload và lập lịch 15%, Lưu trữ 10%",
      "Xử lý sự cố là lĩnh vực chiếm điểm nhiều nhất, không phải phần phụ",
    ],
  },
  "cb-w1-2": {
    a: "Bốn thành phần của node control plane là **API server**, **scheduler**, **controller manager** và **etcd**; hai thành phần chạy trên mọi node, kể cả worker, là **kubelet** và **kube-proxy**. Container runtime cũng thuộc nhóm thành phần chung nhưng chỉ bắt buộc trên worker node, vì node control plane thường không xử lý workload. `status: {}` cho biết object chưa được hiện thực hóa: `status` mô tả trạng thái thực tế, còn `spec` là trạng thái mong muốn, và giá trị rỗng nghĩa là các controller chưa đưa object đó vào trạng thái thực nào trên cluster.",
    k: [
      "Chỉ trên control plane: API server, scheduler, controller manager, etcd",
      "Trên mọi node: kubelet và kube-proxy",
      "Container runtime không bắt buộc trên node control plane",
      "`status: {}` nghĩa là object chưa được hiện thực hóa (status là trạng thái thực tế)",
    ],
  },
  "cb-w1-3": {
    a: "Thêm `-o yaml --dry-run=client` vào lệnh `run` hoặc `create` rồi chuyển hướng ra file, ví dụ `kubectl run frontend --image=nginx:1.29.2 --port=80 -o yaml --dry-run=client > pod.yaml`; lệnh chỉ sinh manifest chứ không tạo object, sau đó sửa file và chạy `kubectl apply -f pod.yaml`. Xóa ngay Pod `nginx` bằng `kubectl delete pod nginx --now`. Mặc định `delete` xóa êm thấm và chờ grace period 30 giây; trong phòng thi tác động tới người dùng cuối không phải mối bận tâm nên chờ như vậy là lãng phí thời gian, còn `--now` buộc xóa ngay lập tức.",
    k: [
      "Sinh YAML không tạo object: lệnh `run`/`create` kèm `-o yaml --dry-run=client > pod.yaml`",
      "Xóa ngay: `kubectl delete pod nginx --now`",
      "Mặc định `delete` chờ grace period 30 giây, phòng thi không cần chờ",
    ],
  },
  "cb-w1-4": {
    a: "Thứ tự trên node control plane: trước hết cài `kubeadm` ở phiên bản đích (việc này phải xong trước khi chạy `upgrade plan`); kế đến `sudo kubeadm upgrade plan` rồi `sudo kubeadm upgrade apply v<phiên bản>`; sau đó `kubectl drain <node> --ignore-daemonsets`, nâng `kubelet` và `kubectl` lên cùng phiên bản rồi `sudo systemctl daemon-reload` và `sudo systemctl restart kubelet`; cuối cùng `kubectl uncordon <node>` để node nhận workload trở lại. Mỗi lần chỉ nên nhảy một phiên bản minor hoặc nhiều patch trong cùng minor. Topology cần gấp đôi số host là **topology node etcd bên ngoài**, vì etcd chạy trên các máy chuyên dụng tách khỏi node control plane.",
    k: [
      "Nâng `kubeadm` trước, rồi `kubeadm upgrade plan` và `kubeadm upgrade apply`",
      "Tiếp theo drain node, nâng `kubelet`/`kubectl`, khởi động lại kubelet",
      "Kết thúc bằng `kubectl uncordon` để node nhận workload lại",
      "Topology node etcd bên ngoài cần gấp đôi số host so với etcd xếp chồng",
    ],
  },
  "cb-w2-1": {
    a: "Lệnh sao lưu: `sudo ETCDCTL_API=3 etcdctl --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key snapshot save /opt/etcd-backup.db`; đường dẫn ba file lấy từ `kubectl describe pod` của Pod etcd trong `kube-system`, còn `--endpoints` không cần khi chạy trên cùng máy với etcd. Khôi phục bằng `etcdutl --data-dir=/var/lib/from-backup snapshot restore /opt/etcd-backup.db`, không dùng `etcdctl snapshot restore` đã lỗi thời. Giải nén snapshot chưa khiến etcd dùng nó: phải sửa `spec.volumes[].hostPath.path` của volume `etcd-data` trong `/etc/kubernetes/manifests/etcd.yaml` từ `/var/lib/etcd` sang thư mục vừa khôi phục.",
    k: [
      "`etcdctl snapshot save <file>` kèm đủ ba cờ `--cacert`, `--cert`, `--key`",
      "Khôi phục bằng `etcdutl snapshot restore` với `--data-dir`, không dùng `etcdctl snapshot restore`",
      "Sửa `spec.volumes[].hostPath.path` (volume `etcd-data`) trong `/etc/kubernetes/manifests/etcd.yaml`",
      "Trỏ `hostPath` từ `/var/lib/etcd` sang thư mục dữ liệu vừa khôi phục",
    ],
  },
  "cb-w2-2": {
    a: "Request đã qua giai đoạn một là **xác thực** (API server nhận ra danh tính người gọi, thông báo lỗi nêu đúng tên user) và bị chặn ở giai đoạn hai là **ủy quyền**: RBAC không cấp cho user đó verb `list` trên tài nguyên `replicasets`. Request chưa tới giai đoạn ba là kiểm soát tiếp nhận. Nếu chứng chỉ client hoặc bearer token sai thì request đã bị chặn ngay ở xác thực, trước khi RBAC được xét. Tra toàn bộ quyền của một user bằng `kubectl auth can-i --list --as <user>`, ví dụ `kubectl auth can-i --list --as bmuschko`; muốn kiểm một quyền cụ thể thì dùng dạng `kubectl auth can-i list pods --as bmuschko`.",
    k: [
      "Đã qua xác thực (giai đoạn 1), bị chặn ở ủy quyền RBAC (giai đoạn 2)",
      "Thứ tự xử lý: xác thực, ủy quyền, rồi mới tới kiểm soát tiếp nhận",
      "Liệt kê mọi quyền của user: `kubectl auth can-i --list --as <user>`",
    ],
  },
  "cb-w2-3": {
    a: "Cần một **Role** và một **RoleBinding**, cùng nằm trong namespace `k97`. Role (ví dụ `list-pods-role`) khai báo quy tắc cho tài nguyên `pods` với verb `list`; RoleBinding có `subjects` là `kind: ServiceAccount`, `name: sa-api` và `roleRef` trỏ tới Role đó. Lỗi xuất hiện vì các chính sách RBAC mặc định không cấp quyền nào cho service account nằm ngoài namespace `kube-system`, nên Pod gọi API luôn nhận Forbidden cho tới khi service account được gắn quyền riêng. Liệt kê mọi CRD đã cài bằng `kubectl get crds`, xem chi tiết một CRD bằng `kubectl describe crd <tên>`.",
    k: [
      "Tạo Role cho phép verb `list` trên `pods` trong namespace `k97`",
      "Tạo RoleBinding gắn Role đó với ServiceAccount `sa-api`",
      "Service account ngoài `kube-system` mặc định không có quyền nào nên bị Forbidden",
      "Liệt kê CRD: `kubectl get crds`",
    ],
  },
  "cb-w2-4": {
    a: "Chuỗi lệnh: `helm repo add jenkinsci https://charts.jenkins.io/` để đăng ký repository; `helm repo update` để lấy thông tin chart mới nhất từ repository; `helm search repo jenkinsci --versions` để liệt kê các phiên bản có sẵn; rồi `helm install my-jenkins jenkinsci/jenkins --version 5.8.25`, trong đó `my-jenkins` là tên gán cho bản cài đặt. Phải có `--version` vì nếu bỏ, Helm cài bản mới nhất (5.8.26 trong ví dụ), là bản được giả định có lỗ hổng bảo mật. Lệnh chỉ hiển thị kết quả Kustomize sinh ra trên console mà không tạo object là `kubectl kustomize <target>`; `kubectl apply -k <target>` mới tạo object thật.",
    k: [
      "`helm repo add jenkinsci https://charts.jenkins.io/`, rồi `helm repo update`",
      "`helm search repo jenkinsci --versions` để xem các phiên bản",
      "`helm install my-jenkins jenkinsci/jenkins --version 5.8.25` để khóa phiên bản",
      "Xem trước Kustomize: `kubectl kustomize <target>`; tạo thật: `kubectl apply -k <target>`",
    ],
  },
  "cb-w3-1": {
    a: "`kubectl run hazelcast --image=hazelcast/hazelcast:5.1.7 --port=5701 --env=\"DNS_DOMAIN=cluster\" --labels=\"app=hazelcast,env=prod\"` tạo Pod với image, container port, một biến môi trường và hai label phân tách bằng dấu phẩy. Đặt namespace cố định bằng `kubectl config set-context --current --namespace=code-red`; từ đó các lệnh `kubectl` không cần `-n code-red` nữa. Việc này đáng làm vì hầu hết câu hỏi thi yêu cầu làm việc trong một namespace cho trước, quên `-n` là tạo đúng object nhưng sai chỗ. Chuyển về lại bằng cùng lệnh với `--namespace=default`.",
    k: [
      "`kubectl run hazelcast` với `--image`, `--port`, `--env` và `--labels` (hai label cách nhau dấu phẩy)",
      "`kubectl config set-context --current --namespace=code-red`",
      "Namespace cố định giúp tránh tạo object nhầm namespace khi quên `-n`",
    ],
  },
  "cb-w3-2": {
    a: "`--from-env-file=db.env` đọc file theo định dạng `KEY=value` mỗi dòng và tách thành hai key riêng `DB_HOST` và `DB_USER`, ví dụ `kubectl create configmap db-config --from-env-file=db.env`. `--from-file=db.env` thì coi file là nội dung tùy ý: tên file trở thành một key duy nhất `db.env`, toàn bộ nội dung file là giá trị; cờ này hợp với file cấu hình có cấu trúc như JSON, XML, properties. Secret từ literal: `kubectl create secret generic db-creds --from-literal=pwd=s3cre!`. Giá trị chỉ được encode Base64 (`s3cre!` thành `czNjcmUh`), không phải mã hóa.",
    k: [
      "`--from-env-file=db.env` tách mỗi dòng `KEY=value` thành một key riêng",
      "`--from-file=db.env` tạo một key tên `db.env` chứa cả nội dung file",
      "`kubectl create secret generic db-creds --from-literal=pwd=s3cre!`",
      "Secret chỉ encode Base64 chứ không mã hóa",
    ],
  },
  "cb-w3-3": {
    a: "`kubectl set image deployment web-server nginx=nginx:1.25.2`, trong đó vế trái dấu bằng là tên container trong Pod template, vế phải là image mới; đổi Pod template như vậy kích hoạt rollout, theo dõi bằng `kubectl rollout status deployment web-server`. Rollback về đúng revision 1 bằng `kubectl rollout undo deployment app-cache --to-revision=1`; thiếu `--to-revision` thì lệnh rollback về revision ngay trước đó. `rollout undo` chỉ hoàn nguyên Pod template (`.spec.template`), không khôi phục dữ liệu bền vững và giữ nguyên các thiết lập khác như số replica.",
    k: [
      "`kubectl set image deployment web-server nginx=nginx:1.25.2` (tên container = image mới)",
      "`kubectl rollout undo deployment app-cache --to-revision=1`",
      "Không có `--to-revision` thì chỉ lùi về revision liền trước",
      "`rollout undo` chỉ hoàn nguyên `.spec.template`, không đụng dữ liệu hay số replica",
    ],
  },
  "cb-w3-4": {
    a: "Cột `TARGETS` hiển thị `<unknown>/80%`: Pod template chưa định nghĩa `resources.requests.cpu` nên HPA không có đường cơ sở để tính phần trăm sử dụng CPU (giá trị này cũng xuất hiện khi không lấy được metric CPU từ Metrics Server). Object HPA vẫn tồn tại nhưng không có dữ liệu để ra quyết định scale. Trong lúc chờ có thể scale tay bằng `kubectl scale deployment nginx --replicas=3`, nhưng đó chỉ là biện pháp tạm; cách sửa gốc là thêm `resources.requests.cpu` cho container trong Pod template của Deployment và bảo đảm Metrics Server đã được cài.",
    k: [
      "`TARGETS` hiện `<unknown>/80%`",
      "Thiếu `resources.requests.cpu` nên HPA không có đường cơ sở tính phần trăm CPU",
      "Scale tay tạm thời: `kubectl scale deployment nginx --replicas=3`",
      "Sửa gốc: thêm CPU request vào Pod template (và cần Metrics Server)",
    ],
  },
  "cb-w4-1": {
    a: "Xem quota bằng `kubectl describe resourcequota awesome-quota -n team-awesome` và xem LimitRange bằng `kubectl describe limitrange cpu-resource-constraint` (thêm `-n <namespace>` nếu object không nằm ở namespace hiện tại). Trong output đầu, cột `Used` là mức tiêu thụ tài nguyên tổng hợp thực tế của cả namespace, bằng `0` khi chưa có Pod nào; cột `Hard` chỉ lặp lại đúng các giá trị đã khai trong định nghĩa ResourceQuota và không đổi chừng nào chưa sửa đặc tả. Output của LimitRange hiện mỗi ràng buộc trên một dòng, thuộc tính nào không đặt tường minh thì hiển thị dấu `-`.",
    k: [
      "`kubectl describe resourcequota awesome-quota -n team-awesome`",
      "`kubectl describe limitrange cpu-resource-constraint`",
      "`Used` là mức tiêu thụ thực tế cộng dồn của namespace",
      "`Hard` chỉ lặp lại giá trị đã khai trong manifest ResourceQuota",
    ],
  },
  "cb-w4-2": {
    a: "Khai báo dưới `spec.affinity.nodeAffinity` loại `requiredDuringSchedulingIgnoredDuringExecution`, bên trong là `nodeSelectorTerms` chứa một `matchExpressions` với `key: disk`, `operator: In`, `values: [ssd, hdd]`. Toán tử `In` khớp node có giá trị label nằm trong tập cho trước, nên biểu đạt được logic OR mà node selector không làm được. Đổi thành `NotIn` thì tập node bị đảo ngược: Pod chỉ được lập lịch lên những node không có giá trị label `disk` nằm trong tập `ssd`, `hdd`, tức thành quy tắc node anti-affinity đẩy Pod khỏi hai nhóm node đó. Vì là yêu cầu cứng nên không node nào thỏa thì Pod không được lập lịch, và quy tắc chỉ được xét tại thời điểm lập lịch.",
    k: [
      "`requiredDuringSchedulingIgnoredDuringExecution` với `nodeSelectorTerms` và `matchExpressions`",
      "Biểu thức: `key: disk`, `operator: In`, `values` gồm `ssd` và `hdd`",
      "`NotIn` đảo ngược: chỉ còn các node không có `disk` là `ssd` hay `hdd` (anti-affinity)",
    ],
  },
  "cb-w4-3": {
    a: "Gán taint bằng `kubectl taint node multi-node-m02 special=true:NoSchedule`. Toleration khớp nằm dưới `spec.tolerations` của Pod, là một phần tử gồm `key: \"special\"`, `operator: \"Equal\"`, `value: \"true\"`, `effect: \"NoSchedule\"`; nó phải khớp đúng cả key, value lẫn effect, và nếu thiếu `effect` thì toleration không khớp taint nào (chỉ được bỏ khi dùng toán tử `Exists`, dù vậy vẫn nên khai effect). Effect vừa chặn lập lịch Pod mới vừa trục xuất Pod đang chạy không có toleration tương ứng là `NoExecute`; `NoSchedule` chỉ là chặn cứng lúc lập lịch, còn `PreferNoSchedule` chỉ là gợi ý mềm.",
    k: [
      "`kubectl taint node multi-node-m02 special=true:NoSchedule`",
      "Toleration: `key: special`, `operator: Equal`, `value: \"true\"`, `effect: NoSchedule`",
      "Toleration phải khớp key, value và effect; thiếu `effect` thì không khớp taint nào",
      "`NoExecute` vừa chặn lập lịch vừa trục xuất Pod đang chạy",
    ],
  },
  "cb-w4-4": {
    a: "PVC đứng ở trạng thái `Pending` và cứ ở đó: PersistentVolume chỉ được tạo khi storage class cung cấp được volume phù hợp bằng provisioner của nó, và Kubernetes không hiển thị thông báo lỗi hay cảnh báo nào khi điều đó không xảy ra. Pod tham chiếu PVC qua `spec.volumes[].persistentVolumeClaim.claimName: db-pvc`, rồi mount volume đó theo tên trong `spec.containers[].volumeMounts[]`. Pod không trỏ thẳng tới PersistentVolume; PVC đứng trung gian giữa Pod và PersistentVolume. Khi muốn cung cấp tĩnh mà không bị tự gán storage class mặc định thì đặt `storageClassName: \"\"` cho PVC.",
    k: [
      "PVC ở trạng thái `Pending`, không có lỗi hay cảnh báo nào",
      "Pod tham chiếu qua `spec.volumes[].persistentVolumeClaim.claimName: db-pvc`",
      "Pod chỉ trỏ tới PVC theo tên, không trỏ thẳng tới PersistentVolume",
    ],
  },
  "cb-w5-1": {
    a: "Tạo Pod: `kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never --port=8080 -l app=echoserver`; tạo Service: `kubectl create service nodeport echoserver --tcp=5005:8080`, trong đó 5005 là port vào của Service và 8080 là container port, còn selector `app=echoserver` khớp label của Pod. Service NodePort được gán thêm một node port trong khoảng 30000–32767 trên địa chỉ IP của node, và port 5005 vẫn dùng được qua ClusterIP từ trong cluster. Từ namespace `other`: `wget echoserver.default.svc.cluster.local:5005`; dạng rút gọn `wget echoserver.default:5005` cũng đủ, nhưng chỉ `echoserver` thì không phân giải được xuyên namespace.",
    k: [
      "`kubectl run echoserver --image=... --restart=Never --port=8080 -l app=echoserver`",
      "`kubectl create service nodeport echoserver --tcp=5005:8080`",
      "`wget echoserver.default.svc.cluster.local:5005` (rút gọn: `echoserver.default:5005`)",
      "Gọi xuyên namespace phải thêm tên namespace vào hostname của Service",
    ],
  },
  "cb-w5-2": {
    a: "`kubectl create ingress next-app --rule=\"next.example.com/app=app-service:8080\" --rule=\"next.example.com/metrics=metrics-service:9090\"`; mỗi `--rule` theo ký pháp `<host>/<path>=<service>:<port>`. Thông báo `<error: endpoints \"app-service\" not found>` nhiều khả năng nhất là do Service `app-service` mà quy tắc tham chiếu không thực sự tồn tại trong cluster: Ingress chỉ định tuyến tới Service có sẵn chứ không tự tạo Service, và quy tắc vẫn được chấp nhận dù backend chưa có. Cách sửa là tạo Pod và Service backend đúng tên, đúng port (ví dụ `kubectl create service clusterip app-service --tcp=8080:8080`) rồi `describe` lại để thấy backend hiện địa chỉ IP và port của Pod.",
    k: [
      "`kubectl create ingress next-app` với hai cờ `--rule`",
      "Ký pháp mỗi quy tắc: `<host>/<path>=<service>:<port>`",
      "Lỗi do Service backend `app-service` chưa tồn tại (Ingress không tự tạo Service)",
      "Sửa bằng cách tạo Pod và Service đúng tên, đúng port rồi `describe` lại",
    ],
  },
  "cb-w5-3": {
    a: "Thứ tự tạo: **GatewayClass** (mô tả gateway controller sẽ xử lý lưu lượng; cluster của nhà cung cấp cloud thường có sẵn, kiểm tra bằng `kubectl get gatewayclasses`), rồi **Gateway** tham chiếu class qua `spec.gatewayClassName` và mở listener HTTP, rồi **HTTPRoute** gắn vào Gateway qua `spec.parentRefs` và trỏ `backendRefs` tới Service `web` port 3000, cùng với **Service** backend `web` để nhận lưu lượng. Trong HTTPRoute, `spec.hostnames` xác định host mà quy tắc định tuyến áp dụng, còn `spec.rules[].matches[].path.type: PathPrefix` (đi kèm `value`, ví dụ `/`) chọn kiểu khớp path theo tiền tố.",
    k: [
      "GatewayClass, rồi Gateway, rồi HTTPRoute, cùng Service backend `web`",
      "Gateway trỏ class qua `gatewayClassName`; HTTPRoute trỏ Gateway qua `parentRefs`",
      "`spec.hostnames` xác định host áp dụng quy tắc",
      "`rules[].matches[].path.type: PathPrefix` chọn khớp theo tiền tố",
    ],
  },
  "cb-w5-4": {
    a: "Manifest gồm `apiVersion: networking.k8s.io/v1`, `kind: NetworkPolicy`, `metadata` với `name: default-deny-all` và `namespace: internal-tools`, `spec` với `podSelector: {}` và `policyTypes` liệt kê cả `Ingress` lẫn `Egress`, không khai quy tắc `ingress` hay `egress` nào. `podSelector: {}` nghĩa là áp dụng cho mọi Pod trong namespace. Sau khi thêm policy thứ hai chỉ cho phép ingress từ Pod `app=consumer`, Pod đích vẫn không egress được: network policy có tính cộng dồn nên policy mới chỉ mở thêm đúng chiều ingress đó, còn chiều egress vẫn bị `default-deny-all` cấm vì chưa có policy nào cho phép tường minh.",
    k: [
      "`podSelector: {}` chọn mọi Pod trong namespace `internal-tools`",
      "`policyTypes` gồm cả `Ingress` và `Egress`, không có quy tắc cho phép nào",
      "Pod đích vẫn không egress được vì chưa policy nào mở chiều egress",
      "Policy cộng dồn: policy thứ hai chỉ mở thêm ingress từ `app=consumer`",
    ],
  },
  "cb-w6-1": {
    a: "Với `CrashLoopBackOff`, container đã chạy rồi crash nên chạy `kubectl logs <pod>` trước để xem lỗi mà ứng dụng hoặc lệnh trong container in ra (ví dụ `/bin/sh: unknown: not found`); nếu container đã restart thì thêm `--previous` (viết tắt `-p`) để lấy log của lần khởi tạo trước. Khi log không cho manh mối thì xem event bằng `kubectl describe pod <pod>`. Với Pod chạy image distroless `k8s.gcr.io/pause:3.1`, `kubectl exec ... -- /bin/sh` lỗi vì image không có shell; thay vào đó chèn ephemeral container và mở shell tương tác bằng `kubectl debug -it <pod> --image=busybox:1.37.0`, ví dụ `kubectl debug -it minimal-pod --image=busybox:1.37.0`.",
    k: [
      "`kubectl logs <pod>` để xem vì sao container crash",
      "`--previous` (hoặc `-p`) lấy log của lần khởi tạo trước khi container đã restart",
      "`kubectl debug -it <pod> --image=busybox:<tag>` chèn ephemeral container và mở shell",
      "`exec` vào image distroless thất bại vì không có `/bin/sh`",
    ],
  },
  "cb-w6-2": {
    a: "Danh sách endpoint rỗng nghĩa là hoặc label selector hoặc ánh xạ port của Service chưa đúng, nên kiểm tra lần lượt hai thứ đó. Trước hết đối chiếu selector với label của Pod: `kubectl describe service myservice` để đọc dòng `Selector`, rồi `kubectl get pods --show-labels`. Kế đến đối chiếu port: `kubectl get service myservice -o yaml | grep targetPort:` và `kubectl get pods <pod> -o yaml | grep containerPort:`, hai giá trị phải khớp nhau. Số liệu tài nguyên lấy bằng `kubectl top node worker-1` cho node và `kubectl top pod frontend` cho Pod; cả hai cần Metrics Server, và lỗi `Metrics API not available` ngay sau khi cài chỉ có nghĩa là phải chờ vài phút rồi chạy lại.",
    k: [
      "Bước 1, label selector: `kubectl describe service myservice` rồi `kubectl get pods --show-labels`",
      "Bước 2, ánh xạ port: `targetPort` của Service phải khớp `containerPort` của Pod",
      "`kubectl top node worker-1` và `kubectl top pod frontend`",
      "`kubectl top` cần Metrics Server, mới cài phải chờ vài phút mới có số liệu",
    ],
  },
  "cb-w6-3": {
    a: "Trình tự: `kubectl describe node worker-1` để đọc mục `Conditions` (`MemoryPressure`, `DiskPressure`, `PIDPressure`, `Ready`) và cột `Message` có nhắc tới kubelet; SSH vào node rồi `systemctl status kubelet`, nếu thuộc tính `Active` không phải `active (running)` thì kubelet đang có vấn đề; tiếp theo `journalctl -u kubelet.service` để đọc log tìm nguyên nhân, sửa xong thì `systemctl restart kubelet`. Manifest của các static Pod control plane (API server, controller-manager, scheduler, etcd) nằm trong `/etc/kubernetes/manifests`. Không cần lệnh khởi động lại thủ công vì việc sửa trực tiếp file manifest sẽ kích hoạt kubelet tự động khởi động lại Pod.",
    k: [
      "`kubectl describe node worker-1` để đọc `Conditions`",
      "Trên node: `systemctl status kubelet` (xem `Active`), rồi `journalctl -u kubelet.service`",
      "Manifest static Pod nằm ở `/etc/kubernetes/manifests`",
      "kubelet tự khởi động lại Pod khi file manifest thay đổi",
    ],
  },
  "cb-w6-4": {
    a: "Câu này không có đáp án chung: danh sách là tên ba chương, trong các chương 4 đến 22, mà khi làm lại bài tập vẫn phải mở sách hoặc tra cứu mới xong, hoặc làm chậm hơn hẳn mức 6–8 phút mỗi câu. Một bài chỉ được tính là làm được khi đã kiểm bằng `kubectl get` hoặc `describe` rằng object đạt đúng trạng thái yêu cầu, không phải khi lời giải trông gần giống Phụ lục A. Nếu có hơn ba ứng viên, ưu tiên theo trọng số đề cương: Chương 21 \"Xử lý sự cố ứng dụng\" và Chương 22 \"Xử lý sự cố cluster\" thuộc lĩnh vực 30%, rồi tới chương ít được luyện như Chương 19 \"Gateway API\". Buổi ôn cuối chỉ luyện lại đúng ba chương đó, có bấm giờ.",
    k: [
      "Nêu được đúng ba tên chương (trong chương 4–22) còn phải tra cứu hoặc làm quá chậm",
      "Tính là làm được chỉ khi đã kiểm object bằng `kubectl get`/`describe`",
      "Khi phải chọn, ưu tiên chương thuộc lĩnh vực nặng điểm: chương 21, 22 (xử lý sự cố)",
      "Buổi ôn cuối luyện lại đúng ba chương đó có bấm giờ, không đọc lại sách từ đầu",
    ],
  },
};
