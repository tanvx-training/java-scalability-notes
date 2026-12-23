// Đáp án mẫu cho câu tự kiểm — track Nước rút CKAD với CKAD Study Guide (Muschko) (ckadbook).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "cd-w1-1": {
    a: "Hai lệnh là `kubectl config set-context k8s-c2 --namespace=mars` rồi `kubectl config use-context k8s-c2`: lệnh đầu gắn namespace `mars` vào context, lệnh sau chuyển sang context đó, nên các lệnh `kubectl` về sau chạy đúng cluster và đúng namespace. Đây phải là việc đầu tiên trước mỗi câu hỏi, vì mỗi câu chỉ định một cluster riêng và thường yêu cầu một namespace khác `default`; bỏ qua thì làm đúng nhưng sai chỗ. Domain có trọng số cao nhất là **Application Environment, Configuration, and Security** với 25% (ba domain khác 20%, Observability and Maintenance 15%). Lệnh `kubectl api-resources` liệt kê mọi resource kèm cột `SHORTNAMES`, ví dụ `pvc` cho `persistentvolumeclaims`.",
    k: [
      "`kubectl config set-context k8s-c2 --namespace=mars` rồi `kubectl config use-context k8s-c2`",
      "Thiết lập context và namespace là việc đầu tiên của mỗi câu, nếu không sẽ làm đúng nhưng sai chỗ",
      "Domain nặng nhất: Application Environment, Configuration, and Security, 25%",
      "`kubectl api-resources` liệt kê tên viết tắt ở cột `SHORTNAMES`",
    ],
  },
  "cd-w1-2": {
    a: "Control plane node có bốn thành phần: API server, scheduler, controller manager và etcd. Ba thành phần chung của mọi node là kubelet, kube proxy và container runtime; kubelet chạy trên mọi node chứ không riêng worker (chỉ là có ý nghĩa nhất ở worker), còn container runtime trên control plane thì cài được nhưng không cần vì node này thường không chạy workload. **Scheduler** là tiến trình chạy nền theo dõi các Pod mới chưa được gán node và gán chúng vào một worker node để thực thi. Lệnh `kubectl get nodes -o wide` cho biết container runtime đang dùng trên từng node ở cột `CONTAINER-RUNTIME`.",
    k: [
      "Control plane: API server, scheduler, controller manager, etcd",
      "Mọi node: kubelet, kube proxy, container runtime",
      "Scheduler gán Pod mới chưa có node vào một worker node",
      "`kubectl get nodes -o wide`, cột `CONTAINER-RUNTIME`",
    ],
  },
  "cd-w1-3": {
    a: "Lệnh `kubectl run frontend --image=nginx:1.25.1 --port=80 -o yaml --dry-run=client > pod.yaml` sinh manifest mà không tạo object: `--dry-run=client` khiến lệnh không thực sự tạo Pod, `-o yaml` in YAML ra để chuyển hướng vào file. Đây là cách tiếp cận kết hợp: sửa file xong mới chạy `kubectl apply -f pod.yaml`, dùng khi không phải tuỳ chọn nào cũng có cờ dòng lệnh. Để tạo mọi object từ cây thư mục kể cả thư mục con, dùng `kubectl apply -f web-app/ -R`, trong đó `-R` yêu cầu xử lý đệ quy. Lệnh `kubectl edit` mở trình soạn thảo do biến môi trường `KUBE_EDITOR` hoặc `EDITOR` quy định; nếu không đặt thì mặc định là `vi` trên Linux và `notepad` trên Windows.",
    k: [
      "`kubectl run frontend --image=nginx:1.25.1 --port=80 -o yaml --dry-run=client > pod.yaml`",
      "`kubectl apply -f web-app/ -R`, cờ `-R` để đi đệ quy qua thư mục con",
      "Trình soạn thảo của `kubectl edit` lấy từ `KUBE_EDITOR` hoặc `EDITOR`, mặc định `vi` trên Linux",
    ],
  },
  "cd-w1-4": {
    a: "Lưu image bằng `docker save -o myapp.tar myapp:2.0.0` và nạp lại bằng `docker load --input myapp.tar`. Lệnh `save` ghi image vào một tar archive chứa mọi layer cha cùng các tag và phiên bản, nên `load` khôi phục cả image lẫn tag mà không cần container registry; lưu ý cờ của `save` là `-o` đứng trước tên file, còn cờ của `load` là `--input`. Với `docker run`, cờ `-d` chạy container ở chế độ nền, tức tách khỏi container và trả lại dấu nhắc terminal, còn `-p 8080:8080` chuyển tiếp port 8080 trên localhost tới port 8080 của container, ví dụ `docker run -d -p 8080:8080 myapp:2.0.0`.",
    k: [
      "`docker save -o myapp.tar myapp:2.0.0`",
      "`docker load --input myapp.tar`, khôi phục cả image lẫn tag",
      "`-d` chạy nền (detach), `-p 8080:8080` chuyển tiếp port máy cục bộ vào port container",
    ],
  },
  "cd-w2-1": {
    a: "Lệnh tạo Pod tạm thời là `kubectl run busybox --image=busybox:1.36.1 --rm -it --restart=Never -- wget 10.244.0.5:80`: cờ `--rm` tự động xoá Pod sau khi lệnh chạy bên trong kết thúc, còn phần đứng sau `--` là lệnh được thực thi trong container. Log của lần chạy trước lấy bằng `kubectl logs api -p`, vì mặc định `logs` chỉ hiển thị log của container hiện tại; sau khi container khởi động lại, phải thêm `-p` mới thấy được nguyên nhân khiến nó bị khởi động lại. Namespace đang được đặt cố định cho context hiện tại kiểm tra bằng `kubectl config view --minify | grep namespace:`; giá trị này được thiết lập bằng `kubectl config set-context --current --namespace=<tên>`.",
    k: [
      "`kubectl run busybox --image=busybox:1.36.1 --rm -it --restart=Never -- wget 10.244.0.5:80`",
      "`kubectl logs api -p` vì `logs` mặc định chỉ hiện log của container hiện tại",
      "`kubectl config view --minify | grep namespace:` để xem namespace cố định của context",
    ],
  },
  "cd-w2-2": {
    a: "Hai thuộc tính là `spec.successfulJobsHistoryLimit` và `spec.failedJobsHistoryLimit`; mặc định CronJob giữ lại 3 Job thành công và 1 Job thất bại gần nhất. Job đặt `completions: 5` và `parallelism: 2` thuộc loại song song với số lần hoàn thành cố định: cần đủ 5 Pod kết thúc thành công thì Job mới hoàn thành, vì `spec.completions` quy định số lần hoàn thành thành công cần có, còn `spec.parallelism` chỉ cho phép tối đa 2 Pod chạy song song. Lệnh tạo CronJob chạy mỗi phút là `kubectl create cronjob current-date --schedule=\"* * * * *\" --image=nginx:1.25.1 -- /bin/sh -c 'date'`, với lệnh shell đặt sau `--` (tên `current-date` tuỳ chọn).",
    k: [
      "`spec.successfulJobsHistoryLimit` (mặc định 3) và `spec.failedJobsHistoryLimit` (mặc định 1)",
      "Cần 5 Pod kết thúc thành công; `parallelism: 2` chỉ là số Pod chạy song song",
      "`kubectl create cronjob <tên> --schedule=\"* * * * *\" --image=nginx:1.25.1 -- /bin/sh -c 'date'`",
    ],
  },
  "cd-w2-3": {
    a: "Lệnh `kubectl describe pvc db-pvc` cho biết Pod đang mount PVC ở trường `Used By`; khi chưa Pod nào mount thì trường này hiện `<none>`. Reclaim policy của PV in bằng `kubectl get pv db-pv -o jsonpath='{.spec.persistentVolumeReclaimPolicy}'`, vì với PersistentVolume tạo tĩnh thuộc tính nằm ở `spec.persistentVolumeReclaimPolicy` (PersistentVolume tạo động thì lấy từ `.reclaimPolicy` của storage class). Giá trị mặc định là `Retain`: khi PersistentVolumeClaim bị xoá, PersistentVolume không bị xoá theo mà được giữ lại ở trạng thái released và có thể được reclaim.",
    k: [
      "`kubectl describe pvc db-pvc`, trường `Used By` (hiện `<none>` nếu chưa Pod nào mount)",
      "`kubectl get pv db-pv -o jsonpath='{.spec.persistentVolumeReclaimPolicy}'`",
      "Mặc định là `Retain`: PVC bị xoá thì PV được giữ lại ở trạng thái released",
    ],
  },
  "cd-w2-4": {
    a: "`Init:1/2` nghĩa là Pod đang trong giai đoạn khởi tạo: tiền tố `Init:` báo một init container đang thực thi, phần sau dấu hai chấm là số init container đã hoàn thành trên tổng số được cấu hình, tức 1 trong 2 đã xong và container chính chưa chạy. Log của init container lấy bằng `kubectl logs shop -c migrate`, còn shell vào sidecar mở bằng `kubectl exec shop -it -c sidecar -- /bin/sh`; với Pod nhiều container phải nhắm đúng container bằng `-c` hoặc `--container`. **Adapter pattern** biến đổi output của ứng dụng sang định dạng mà phần khác của hệ thống cần, còn **ambassador pattern** làm proxy cho container ứng dụng khi giao tiếp với dịch vụ bên ngoài.",
    k: [
      "`Init:1/2`: 1 trên 2 init container đã hoàn thành, init container còn lại đang chạy",
      "`kubectl logs shop -c migrate` và `kubectl exec shop -it -c sidecar -- /bin/sh`",
      "Adapter biến đổi output của ứng dụng; ambassador làm proxy tới dịch vụ bên ngoài",
    ],
  },
  "cd-w3-1": {
    a: "Lệnh `kubectl get pods -l 'env in (prod, staging)',tier=backend` chọn đúng tập Pod đó. Điều kiện \"hoặc\" phải viết bằng set-based requirement với toán tử `in`, vì các điều kiện equality-based ngăn bằng dấu phẩy luôn được ghép bằng AND và không biểu diễn được OR; hai loại yêu cầu kết hợp được trong một truy vấn, và dấu phẩy giữa biểu thức `in` với `tier=backend` chính là phép AND cần có. Đổi giá trị label đang có bằng `kubectl label pod labeled-pod region=us --overwrite`, trong đó `--overwrite` cho phép ghi đè giá trị cũ. Xoá hẳn label bằng `kubectl label pod labeled-pod region-`, tức tên key kèm dấu trừ ở cuối.",
    k: [
      "`kubectl get pods -l 'env in (prod, staging)',tier=backend`",
      "OR chỉ làm được bằng set-based `in`; dấu phẩy giữa các điều kiện luôn là AND",
      "`kubectl label pod labeled-pod region=us --overwrite` để đổi giá trị",
      "`kubectl label pod labeled-pod region-` (key kèm dấu trừ) để xoá label",
    ],
  },
  "cd-w3-2": {
    a: "Change cause không tự được ghi, phải gắn annotation dành riêng lên Deployment: `kubectl annotate deployment app-cache kubernetes.io/change-cause=\"Bump to 1.6.12\"`. Rollback về đúng revision 1 bằng `kubectl rollout undo deployment app-cache --to-revision=1`; thiếu `--to-revision` thì lệnh chỉ quay về revision liền trước. Sau đó `kubectl rollout history deployment app-cache` liệt kê revision 2 và 3: Kubernetes biến revision 1 thành revision 3 và xoá số 1 khỏi danh sách để không giữ một bản trùng lặp. Mặc định Deployment giữ tối đa 10 revision trong lịch sử, và giới hạn này đổi bằng thuộc tính `spec.revisionHistoryLimit`.",
    k: [
      "`kubectl annotate deployment app-cache kubernetes.io/change-cause=\"Bump to 1.6.12\"`",
      "`kubectl rollout undo deployment app-cache --to-revision=1`",
      "History còn revision 2 và 3: revision 1 được đánh số lại thành 3",
      "Mặc định giữ tối đa 10 revision, đổi bằng `spec.revisionHistoryLimit`",
    ],
  },
  "cd-w3-3": {
    a: "Tổng số Pod cũ và mới tối đa là 12: `maxSurge` là số Pod tối đa được tạo vượt quá số Pod mong muốn, nên với 10 replica và 20% thì tổng không vượt quá 120%, tức 10 + 2. Hai trường tinh chỉnh tốc độ rolling update là `spec.strategy.rollingUpdate.maxSurge` và `spec.strategy.rollingUpdate.maxUnavailable`; cả hai nhận số nguyên cố định hoặc tỷ lệ phần trăm và đều mặc định 25%. Để chuyển traffic từ blue sang green, sửa label selection trong `spec.selector` của object Service, ví dụ từ `type: blue` thành `type: green`; không có strategy type nào tên blue-green, vì `spec.strategy.type` chỉ có `RollingUpdate` và `Recreate`, còn blue-green được dựng bằng hai Deployment và một Service.",
    k: [
      "Tối đa 12 Pod: 10 replica cộng 20% surge, tức không quá 120%",
      "`spec.strategy.rollingUpdate.maxSurge` và `spec.strategy.rollingUpdate.maxUnavailable`",
      "Chuyển blue sang green bằng cách đổi `spec.selector` của Service, không phải sửa Deployment",
    ],
  },
  "cd-w3-4": {
    a: "Lệnh cài là `helm install ci-server jenkinsci/jenkins --version 4.6.5 --set controller.adminUser=root -n ci --create-namespace`: tên release đứng trước, chart viết dạng `<repo>/<chart>`, `--version` khoá phiên bản thay vì lấy bản mới nhất, `--set` ghi đè giá trị trực tiếp từ dòng lệnh, `-n` chọn namespace và `--create-namespace` tự tạo namespace khi nó chưa tồn tại. Cờ `--versions` của `helm search repo` liệt kê mọi phiên bản có sẵn của chart, ví dụ `helm search repo jenkinsci --versions`; không có cờ này thì chỉ thấy phiên bản mới nhất. Các giá trị cấu hình mặc định của chart xem bằng `helm show values jenkinsci/jenkins`.",
    k: [
      "`helm install ci-server jenkinsci/jenkins --version 4.6.5 --set controller.adminUser=root -n ci --create-namespace`",
      "`--create-namespace` cần có vì namespace `ci` chưa tồn tại; `-n` một mình chỉ dùng cho namespace đã có",
      "`helm search repo ... --versions` liệt kê mọi phiên bản",
      "`helm show values jenkinsci/jenkins` xem giá trị mặc định",
    ],
  },
  "cd-w4-1": {
    a: "Lệnh `kubectl api-versions` liệt kê mọi API version theo định dạng group/version; output không cho biết trạng thái deprecation mà chỉ là các version đang có sẵn. Lỗi `no matches for kind \"ClusterRole\" in version \"rbac.authorization.k8s.io/v1beta1\"` nghĩa là API đã bị gỡ hẳn (version này không còn được phục vụ từ v1.22), và thông báo không nói lý do nên phải tra Deprecated API Migration Guide: cách sửa là đổi trường `apiVersion` của manifest thành `rbac.authorization.k8s.io/v1`. Manifest HPA dùng `autoscaling/v2beta2` phải chuyển sang `autoscaling/v2`; khác với trường hợp trên, API chỉ bị deprecate thì object vẫn được tạo, kèm một dòng `Warning` gợi ý version thay thế.",
    k: [
      "`kubectl api-versions` liệt kê theo dạng group/version, không kèm trạng thái deprecation",
      "Đổi trường `apiVersion` thành `rbac.authorization.k8s.io/v1`",
      "HPA `autoscaling/v2beta2` chuyển sang `autoscaling/v2`",
      "API đã gỡ thì lệnh báo lỗi thẳng; API chỉ deprecate thì vẫn tạo được kèm `Warning`",
    ],
  },
  "cd-w4-2": {
    a: "Giá trị mặc định là `periodSeconds` 10, `timeoutSeconds` 1 và `failureThreshold` 3 (thêm `initialDelaySeconds` 0, `successThreshold` 1). Với `httpGet`, mã phản hồi HTTP từ 200 đến 399 là thành công, mọi mã khác bị coi là lỗi; với `exec.command`, exit code 0 là thành công, khác 0 là lỗi. Khối cần viết đặt trong container: `startupProbe:` chứa ba khoá cùng cấp là `tcpSocket:` (bên trong có `port: 80`), `initialDelaySeconds: 3` và `periodSeconds: 15`. Probe này thử mở kết nối TCP tới port 80, lần đầu sau 3 giây rồi lặp mỗi 15 giây; trong lúc startup probe chạy, kubelet tạm dừng liveness và readiness probe, và container bị kill nếu ứng dụng không lên kịp.",
    k: [
      "Mặc định: `periodSeconds` 10, `timeoutSeconds` 1, `failureThreshold` 3",
      "`httpGet` thành công với mã 200 đến 399; `exec.command` thành công khi exit code bằng 0",
      "`startupProbe` gồm `tcpSocket.port: 80`, `initialDelaySeconds: 3`, `periodSeconds: 15`",
    ],
  },
  "cd-w4-3": {
    a: "Cờ `--previous` lấy log từ lần khởi tạo trước của container, ví dụ `kubectl logs incorrect-cmd-pod --previous`; nó hữu ích đúng lúc container đã bị restart, khi log hiện tại không còn cho thấy lần chạy trước. Chuyển tiếp port bằng `kubectl port-forward <tên-pod> 2500:80`, số đứng trước dấu hai chấm là port trên máy cục bộ, số đứng sau là container port. Lệnh `port-forward` không tự kết thúc mà giữ terminal đang chạy, nên phải mở một terminal khác để gọi tới Pod, chẳng hạn bằng `curl` vào `localhost:2500`. Mức CPU và memory của Pod xem bằng `kubectl top pod frontend`, của các node bằng `kubectl top nodes`; cả hai cần metrics server, và nếu vừa cài thì phải chờ vài phút rồi chạy lại khi gặp lỗi.",
    k: [
      "`kubectl logs incorrect-cmd-pod --previous` lấy log của lần chạy trước",
      "`kubectl port-forward <pod> 2500:80`, port cục bộ đứng trước, container port đứng sau",
      "`port-forward` không tự kết thúc nên cần terminal thứ hai để gửi request",
      "`kubectl top pod frontend` cho Pod, `kubectl top nodes` cho node",
    ],
  },
  "cd-w4-4": {
    a: "Lệnh `kubectl api-resources --api-group=stable.bmuschko.com` liệt kê các resource của API group đó kèm các cột `SHORTNAMES`, `APIVERSION`, `NAMESPACED` và `KIND`; trong ví dụ của sách, dòng kết quả là `smoketests` với short name `st` và kind `SmokeTest`. `metadata.name` của CRD bắt buộc là `smoketests.stable.bmuschko.com`, vì tên phải là tổ hợp `<plural>.<group>`. Object được liệt kê bằng tên số ít với `kubectl get smoketest backend-smoke-test`. Custom object đó khai `apiVersion: stable.bmuschko.com/v1` theo `<group>/<version>` của CRD, không dùng `apiextensions.k8s.io/v1` vốn là version của chính object CustomResourceDefinition.",
    k: [
      "`kubectl api-resources --api-group=stable.bmuschko.com`",
      "`metadata.name` phải là `smoketests.stable.bmuschko.com`, theo dạng `<plural>.<group>`",
      "`kubectl get smoketest backend-smoke-test`",
    ],
  },
  "cd-w5-1": {
    a: "Tạo Role bằng `kubectl create role read-only --verb=list,get,watch --resource=pods,deployments,services`, rồi gắn cho user bằng `kubectl create rolebinding read-only-binding --role=read-only --user=bmuschko`. Lệnh imperative tự xác định API group của từng resource (Deployment thuộc `apps`, Pod và Service thuộc group rỗng), điều phải khai tường minh nếu viết YAML. Toàn bộ quyền hiệu lực của user xem bằng `kubectl auth can-i --list --as bmuschko`, cờ `--as` kiểm tra thay cho user đó mà không cần đổi context. ServiceAccount của Pod được chọn bằng thuộc tính `spec.serviceAccountName`; để cấp quyền cho nó, dùng cờ `--serviceaccount` của `kubectl create rolebinding` với giá trị dạng `<namespace>:<tên>`, ở đây là `--serviceaccount=k97:sa-api`, vì RBAC mặc định không cấp quyền gì cho service account ngoài `kube-system`.",
    k: [
      "`kubectl create role read-only --verb=list,get,watch --resource=pods,deployments,services`",
      "`kubectl create rolebinding read-only-binding --role=read-only --user=bmuschko`",
      "`kubectl auth can-i --list --as bmuschko` liệt kê quyền mà không đổi context",
      "Pod chọn ServiceAccount qua `spec.serviceAccountName`; RoleBinding dùng cờ `--serviceaccount`",
    ],
  },
  "cd-w5-2": {
    a: "Lệnh `kubectl describe resourcequota awesome-quota -n team-awesome` hiển thị bảng các resource với hai cột `Used` và `Hard`, tức mức đang dùng so với hard limit của namespace. Khi Pod không khai `resources` được tạo trong namespace có LimitRange đặt giá trị mặc định, Pod bị mutate theo hai cách: resource requirement mặc định được gán vào container, và annotation có key `kubernetes.io/limit-ranger` được thêm vào (giá trị dạng `LimitRanger plugin set: cpu ...`), thấy được qua `kubectl describe pod`. Kubernetes đo CPU bằng millicore, viết như `600m`, và đo memory bằng byte, thường viết với hậu tố như `100Mi`.",
    k: [
      "`kubectl describe resourcequota awesome-quota -n team-awesome` cho cột `Used` và `Hard`",
      "Annotation `kubernetes.io/limit-ranger` báo Pod đã được LimitRange gán giá trị mặc định",
      "CPU đo bằng millicore (ví dụ `600m`), memory đo bằng byte (ví dụ `100Mi`)",
    ],
  },
  "cd-w5-3": {
    a: "Tạo Secret bằng `kubectl create secret generic db-creds --from-literal=pwd=s3cre!`. Encode giá trị bằng `echo -n 's3cre!' | base64`: cờ `-n` ngăn `echo` thêm ký tự xuống dòng vào cuối, nếu thiếu thì ký tự đó cũng bị encode vào giá trị. Base64 chỉ là encode chứ không phải mã hoá, ai đọc được object Secret đều decode lại được. Với file `db.json`, dùng `--from-file`, tức `kubectl create configmap db-config --from-file=db.json`: cả nội dung file trở thành giá trị của một key mang tên file, khác với `--from-env-file` vốn đòi file gồm các dòng `KEY=value`. Khi ConfigMap được mount làm volume tại `/etc/config`, mỗi key hiện ra thành một file, nên trong container file có tên `db.json`, đường dẫn `/etc/config/db.json`.",
    k: [
      "`kubectl create secret generic db-creds --from-literal=pwd=s3cre!`",
      "`echo -n 's3cre!' | base64`, cờ `-n` để không dính ký tự xuống dòng",
      "Dùng `--from-file=db.json`, không phải `--from-env-file`",
      "Trong container file hiện ra là `/etc/config/db.json` vì key của ConfigMap chính là tên file",
    ],
  },
  "cd-w5-4": {
    a: "Container `root` chạy với UID 0, tức user root: khi cùng một thuộc tính được khai ở cả hai cấp thì giá trị cấp container được ưu tiên, kể cả khi nó nới lỏng, nên `runAsNonRoot: false` đè `true` của cấp Pod. Giá trị cấp Pod chỉ là mặc định cho các container không khai lại, và thiết lập cấp container chỉ áp lên chính container đó. Lệnh in UID của container `non-root` là `kubectl exec -it -c non-root non-root-user-override -- id -u` (ví dụ của sách trả về 1001); cờ `-c` bắt buộc để nhắm đúng container vì Pod có hai container. Security context cho mọi container của Pod đặt tại `spec.securityContext`, còn cho riêng một container đặt tại `spec.containers[].securityContext`.",
    k: [
      "Container `root` chạy UID 0 vì giá trị cấp container đè giá trị cấp Pod",
      "`kubectl exec -it -c non-root non-root-user-override -- id -u`",
      "`spec.securityContext` cho mọi container; `spec.containers[].securityContext` cho một container",
    ],
  },
  "cd-w6-1": {
    a: "Một lệnh tạo cả Pod lẫn Service là `kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never --port=8080 --expose`: cờ `--expose` tạo luôn Service và thiết lập label selection phù hợp với Pod. Service kiểu `NodePort` tạo bằng `kubectl create service nodeport echoserver --tcp=5005:8080`, trong đó số trước dấu hai chấm là `port` của Service, số sau là `targetPort` và phải trùng `containerPort` thì Pod mới nhận được traffic. Từ Pod trong namespace `other`, gọi bằng hostname `echoserver.default` (tên đầy đủ là `echoserver.default.svc.cluster.local`), vì tên ngắn `echoserver` chỉ phân giải được trong cùng namespace; khác namespace thì phải nối thêm tên namespace.",
    k: [
      "`kubectl run echoserver --image=k8s.gcr.io/echoserver:1.10 --restart=Never --port=8080 --expose`",
      "`kubectl create service nodeport echoserver --tcp=5005:8080`",
      "Gọi bằng `echoserver.default`, đầy đủ là `echoserver.default.svc.cluster.local`",
      "Tên ngắn của Service chỉ phân giải trong cùng namespace",
    ],
  },
  "cd-w6-2": {
    a: "Lệnh tạo là `kubectl create ingress next-app --rule=\"next.example.com/app=app-service:8080\" --rule=\"next.example.com/metrics=metrics-service:9090\"`, mỗi rule theo ký pháp `<host>/<path>=<service>:<port>`. Path type được chọn bằng thuộc tính `spec.rules[].http.paths[].pathType`. Với `Exact`, path `/app` chỉ khớp đúng `/app` và không khớp `/app/`, nên request có dấu gạch chéo cuối nhận mã 404; đổi sang `Prefix` thì cả `/app` lẫn `/app/` đều khớp và `next.example.com/app/` trả về bình thường. Các Ingress class đã cài liệt kê bằng `kubectl get ingressclasses`; rule chỉ có tác dụng khi cluster có Ingress controller.",
    k: [
      "`kubectl create ingress next-app` với hai cờ `--rule=\"<host>/<path>=<service>:<port>\"`",
      "`spec.rules[].http.paths[].pathType`, đổi từ `Exact` sang `Prefix`",
      "`Exact` không khớp `/app/`; `Prefix` khớp cả `/app` và `/app/`",
      "`kubectl get ingressclasses` liệt kê Ingress class",
    ],
  },
  "cd-w6-3": {
    a: "Khối `spec` của `default-deny-all` gồm `podSelector: {}` và `policyTypes:` với hai phần tử `- Ingress` và `- Egress`, không khai rule `ingress` hay `egress` nào. Cặp ngoặc nhọn rỗng nghĩa là áp dụng cho tất cả Pod trong namespace; vì cả hai loại traffic được liệt kê mà không có rule cho phép nên mọi traffic vào và ra bị chặn, sau đó mới mở dần bằng policy khác do các policy cộng dồn. Trong `from`, khai `podSelector` cùng `namespaceSelector` nghĩa là chỉ chọn các Pod khớp label nằm bên trong những namespace khớp label, khác với `podSelector` một mình vốn chỉ chọn Pod trong cùng namespace với policy. IP của Pod lấy bằng `kubectl get pod payment-processor --template '{{.status.podIP}}'`.",
    k: [
      "`podSelector: {}` cùng `policyTypes` gồm `Ingress` và `Egress`, không có rule cho phép nào",
      "`{}` chọn mọi Pod trong namespace của policy",
      "`podSelector` kèm `namespaceSelector`: Pod khớp label bên trong các namespace khớp label",
      "`kubectl get pod payment-processor --template '{{.status.podIP}}'`",
    ],
  },
  "cd-w6-4": {
    a: "\"Understand ServiceAccounts\" nằm ở chương 17 (authentication, authorization và admission control) chứ không có chương riêng, nên dễ bị bỏ sót khi ôn theo tên chương; \"Use provided tools to monitor Kubernetes applications\" nằm ở chương 15 (troubleshooting Pod và container, phần resource metrics với `kubectl top`); \"Understand API deprecations\" nằm ở chương 13. Vế thứ hai không có đáp án chung vì là danh sách của riêng từng người: một danh sách đạt yêu cầu gồm đúng ba bài đã làm quá giờ, mỗi bài gắn với một lệnh hoặc cờ cụ thể đã phải tra, ví dụ `--to-revision` của `rollout undo` hay `--from-file` so với `--from-env-file`. Chọn ưu tiên theo trọng số domain chứ không theo cảm giác, và coi một bài là xong chỉ sau khi kiểm object thật bằng `kubectl get` hoặc `describe`.",
    k: [
      "ServiceAccount: chương 17, không có chương riêng",
      "Giám sát bằng công cụ có sẵn: chương 15; API deprecation: chương 13",
      "Danh sách ôn gồm ba bài quá giờ, mỗi bài kèm đúng một lệnh hoặc cờ cụ thể phải tra",
    ],
  },
};
