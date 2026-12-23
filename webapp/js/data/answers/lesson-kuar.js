// Đáp án mẫu cho câu tự kiểm — track Đọc Kubernetes: Up and Running (ấn bản 3) (kuar).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "ku-w1-1": {
    a: "Lệnh đó là `apt-get update`. Chạy `apt` sẽ tuần tự tải mọi file nhị phân được cập nhật, sao chép chúng đè lên các file nhị phân cũ hơn và sửa tăng dần các file cấu hình, nên trạng thái hệ thống không còn là một artifact duy nhất mà là sự tích lũy của nhiều thay đổi theo thời gian, thường do nhiều người làm và không được ghi lại. Một khi file mới đã chép đè lên file cũ thì bản cũ không còn để quay về, nên rollback gần như là không thể. Với cách bất biến, mỗi thay đổi là build một image hoàn toàn mới rồi thay cả image trong một thao tác duy nhất; image cũ vẫn còn đó nên dùng lại được ngay để rollback, và bản ghi về cách tạo image cho biết chính xác điều gì đã thay đổi.",
    k: [
      "Ví dụ của sách là `apt-get update`",
      "Cập nhật khả biến chép đè file nhị phân mới lên file cũ, bản cũ không còn nên gần như không rollback được",
      "Cách bất biến build image mới và thay cả image; image cũ vẫn còn để rollback nhanh",
    ],
  },
  "ku-w1-2": {
    a: "Tính năng đó là **namespace**: môi trường kiểm thử của mỗi nhà phát triển chỉ là một tập container chạy trong một góc nhìn cá nhân của cluster Kubernetes dùng chung, tạo ra nhanh và rẻ. Trước đây dựng cluster kiểm thử cho một người có thể đồng nghĩa với dựng ba máy; khi mọi người chia sẻ một cluster duy nhất, mức sử dụng của họ được gom lên một tập máy nhỏ hơn nhiều. Vì nhà phát triển không còn tư duy theo máy, tác vụ của nhiều người được xếp chặt lên cùng các máy, nên CPU, RAM trên từng máy được dùng nhiều hơn thay vì nằm nhàn rỗi, tổng số máy cần mua giảm và chi phí cho mỗi container thấp hơn nhiều.",
    k: [
      "Tính năng là namespace: mỗi người một góc nhìn cá nhân trong cluster dùng chung",
      "Thay vì mỗi người ba máy riêng, mức sử dụng của mọi người được gom lên một tập máy nhỏ hơn nhiều",
      "Tài nguyên trên từng máy được dùng nhiều hơn, ít thời gian nhàn rỗi, nên chi phí mỗi container giảm",
    ],
  },
  "ku-w1-3": {
    a: "Vì image là một chuỗi lớp filesystem, mỗi lớp phụ thuộc vào các lớp đứng trước nó, nên một lớp đổi thì mọi lớp phía sau cũng phải build, push và pull lại. Nếu gộp một `COPY . .` rồi mới `npm install`, lớp cài dependency sẽ nằm sau lớp chứa mã nguồn; chỉ sửa một dòng trong `server.js` cũng khiến lớp dependency bị coi là thay đổi dù `package.json` vẫn nguyên. Dockerfile mẫu sao chép `package*.json` và chạy `npm install` trước, nên khi chỉ `server.js` thay đổi thì lớp dependency được dùng lại và chỉ lớp `COPY . .` nhỏ cần push hoặc pull. Quy tắc chung của sách là xếp các lớp từ ít khả năng thay đổi nhất đến nhiều khả năng thay đổi nhất, vì mã chương trình đổi thường xuyên hơn nhiều so với dependency.",
    k: [
      "Mỗi lớp phụ thuộc lớp trước, lớp đổi thì các lớp sau cũng phải build/push/pull lại",
      "Đặt `package*.json` và `npm install` trước để lớp dependency không phụ thuộc mã nguồn",
      "Khi chỉ `server.js` đổi, chỉ lớp `COPY . .` cần push/pull, lớp dependency được dùng lại",
      "Quy tắc: xếp lớp từ ít khả năng thay đổi nhất đến nhiều khả năng thay đổi nhất",
    ],
  },
  "ku-w1-4": {
    a: "Image cũ không tự mất: build image mới với tên giống hệt chỉ chuyển tag `kuard:blue` sang image mới, không xóa hay thay thế image cũ, nên nó tồn tại mãi trên máy và chiếm dung lượng cho tới khi bị xóa tường minh. `docker rmi` nhận tên tag hoặc image ID; vì tag giờ đã trỏ sang image mới, image cũ phải được xóa bằng `docker rmi <image-id>` (xem ID bằng `docker images`, có thể viết tắt còn ba, bốn ký tự miễn vẫn duy nhất). Để dọn tổng quát có `docker system prune`, lệnh này xóa mọi container đã dừng, mọi image không có tag và các lớp cache không dùng đến của quá trình build; có thể đặt nó chạy định kỳ bằng cron job, mỗi ngày hoặc mỗi giờ một lần, và cần dùng cẩn thận.",
    k: [
      "Build lại cùng tag chỉ chuyển tag sang image mới, image cũ vẫn còn và chiếm dung lượng",
      "Xóa tường minh bằng `docker rmi` với tên tag hoặc image ID; image cũ đã mất tag nên dùng image ID",
      "Dọn tổng quát bằng `docker system prune`, chạy định kỳ được qua cron job",
    ],
  },
  "ku-w2-1": {
    a: "Với `kind`, cluster được tạo bằng `kind create cluster --wait 5m` và xóa bằng `kind delete cluster`; với `minikube`, cluster được tạo bằng `minikube start` và xóa bằng `minikube delete`. Điểm khác là `minikube` tách hai mức: `minikube stop` chỉ dừng VM khi dùng xong, còn `minikube delete` mới xóa hẳn cluster, trong khi phần `kind` của sách chỉ có một lệnh xóa. Khác biệt này đến từ cơ chế: `minikube start` tạo một VM cục bộ chứa cluster một node (cần hypervisor cài sẵn), còn `kind` dùng các Docker container để mô phỏng các node, nên xóa cluster `kind` là gỡ các container đó chứ không phải một máy ảo.",
    k: [
      "`kind`: tạo bằng `kind create cluster --wait 5m`, xóa bằng `kind delete cluster`",
      "`minikube`: tạo bằng `minikube start`, xóa bằng `minikube delete`; `minikube stop` chỉ dừng VM",
      "`minikube` chạy một VM đơn node, `kind` mô phỏng các node bằng Docker container",
    ],
  },
  "ku-w2-2": {
    a: "kube-proxy thường chạy dưới dạng một **DaemonSet**, vì proxy phải hiện diện trên mọi node của cluster để định tuyến lưu lượng đến các service được cân bằng tải. Lệnh xem là `kubectl get daemonSets --namespace=kube-system kube-proxy`; kết quả có các cột `DESIRED`, `CURRENT`, `READY`, `UP-TO-DATE`, `AVAILABLE`, trong đó `READY` cho biết số bản sao đang sẵn sàng (ví dụ của sách là 5 trên cluster năm node). Tùy cách cluster được thiết lập, DaemonSet này có thể mang tên khác hoặc cluster hoàn toàn không dùng DaemonSet cho proxy, nhưng container `kube-proxy` vẫn phải chạy trên tất cả các node.",
    k: [
      "kube-proxy chạy như một DaemonSet để có mặt trên mọi node",
      "Lệnh: `kubectl get daemonSets --namespace=kube-system kube-proxy`",
      "Cột `READY` (cùng `DESIRED`, `CURRENT`) cho biết số bản sao sẵn sàng trên toàn cluster",
    ],
  },
  "ku-w2-3": {
    a: "Cờ đó là `--pod-network-cidr`, và giá trị sách dùng trong ví dụ Raspberry Pi là `10.244.0.0/16`. Lệnh đầy đủ chạy trên node API server là `sudo kubeadm init --pod-network-cidr 10.244.0.0/16 --apiserver-advertise-address 10.0.0.1 --apiserver-cert-extra-sans kubernetes.cluster.home`, trong đó địa chỉ được quảng bá là IP hướng nội bộ của node chứ không phải địa chỉ bên ngoài. Dải CIDR này dành cho mạng Pod-đến-Pod, thứ sau đó được thiết lập bằng Flannel. Khi chạy xong, `kubeadm init` in ra lệnh `kubeadm join` kèm token để chạy trên từng worker node.",
    k: [
      "Cờ khai dải CIDR mạng Pod là `--pod-network-cidr`",
      "Giá trị sách dùng là `10.244.0.0/16`",
      "`kubeadm init` chạy trên node API server và in ra lệnh `kubeadm join` cho các worker",
    ],
  },
  "ku-w2-4": {
    a: "Lệnh xóa label là `kubectl label pods bar color-`: dấu gạch ngang đặt ngay sau tên khóa của label, không có dấu bằng và không có giá trị, theo cú pháp `<label-name>-`. Viết `color=\"\"` không xóa label mà chỉ đặt giá trị rỗng. Còn để ghi đè giá trị của một label đã tồn tại thì phải thêm cờ `--overwrite`, vì theo mặc định cả `kubectl label` lẫn `kubectl annotate` đều từ chối ghi đè một khóa đã có; cú pháp của annotation giống hệt label.",
    k: [
      "Xóa label: `kubectl label pods bar color-`, gạch ngang ngay sau tên khóa, không có dấu bằng",
      "Ghi đè label hoặc annotation đã tồn tại phải thêm cờ `--overwrite`",
      "Mặc định `label` và `annotate` không cho ghi đè khóa đã có",
    ],
  },
  "ku-w3-1": {
    a: "Trường đó là `name` nằm trong từng phần tử của mảng `spec.containers`, đứng cạnh `image` và `ports`; nó đặt tên cho riêng container, còn `metadata.name` đặt tên cho cả Pod. Trong Ví dụ 5-1 cả hai cùng mang giá trị `kuard`, nhưng đó chỉ là cách đặt tên của ví dụ chứ không phải ràng buộc: hai trường thuộc hai đối tượng khác nhau và không bắt buộc trùng nhau. Một Pod có thể chứa nhiều container nên mỗi container cần tên riêng để phân biệt trong Pod đó, ví dụ khi chọn container để xem log hay chạy lệnh.",
    k: [
      "Tên container là trường `name` trong mỗi phần tử của `spec.containers`",
      "`metadata.name` là tên của cả Pod, khác với tên container",
      "Hai tên không bắt buộc trùng nhau; trong Ví dụ 5-1 cùng là `kuard` chỉ do cách đặt",
    ],
  },
  "ku-w3-2": {
    a: "Khi các probe liên tiếp thất bại tới ngưỡng `failureThreshold: 3`, container bị coi là không khỏe và Kubernetes giết rồi khởi động lại nó; phần Events của `kubectl describe pods kuard` ghi rằng container sẽ bị killed và re-created. Đây là hậu quả riêng của liveness probe, khác với readiness probe, vốn chỉ loại Pod khỏi danh sách nhận lưu lượng của Service chứ không khởi động lại gì. `initialDelaySeconds: 5` trì hoãn lần gọi probe đầu tiên: probe không được gọi cho đến 5 giây sau khi tất cả container trong Pod được tạo, để ứng dụng có thời gian khởi động. Sau đó probe được gọi mỗi 10 giây (`periodSeconds`) và phải phản hồi trong 1 giây (`timeoutSeconds`) với mã HTTP từ 200 đến dưới 400.",
    k: [
      "Thất bại liên tiếp tới `failureThreshold` thì container bị giết và khởi động lại",
      "Readiness probe thất bại thì chỉ bị ngừng nhận lưu lượng, không bị khởi động lại",
      "`initialDelaySeconds: 5`: probe chưa được gọi cho đến 5 giây sau khi mọi container trong Pod được tạo",
    ],
  },
  "ku-w3-3": {
    a: "`500m` là 500 millicore, tức 0,5 lõi CPU (nửa CPU); chữ `m` thường là milli-đơn vị, khác hẳn `M` hoa là mega-đơn vị. Với bộ nhớ, container không bị điều tiết mà bị chấm dứt: kernel không cấp thêm bộ nhớ khi vượt limit 256Mi (ví dụ `malloc` thất bại), và vì bộ nhớ đã cấp phát thì OS không thể lấy lại khỏi tiến trình, `kubelet` chấm dứt các container dùng quá mức bộ nhớ, sau đó chúng được tự động khởi động lại. CPU thì khác vì thu hồi được: container có CPU limit chỉ nhận đúng mức limit dù CPU của node đang nhàn rỗi, nó chạy chậm lại chứ tiến trình vẫn sống.",
    k: [
      "`500m` CPU bằng 0,5 lõi (500 millicore)",
      "Vượt bộ nhớ thì container bị chấm dứt rồi khởi động lại, không bị điều tiết",
      "Lý do: bộ nhớ đã cấp phát không lấy lại được khỏi tiến trình như CPU",
      "Vượt CPU limit chỉ bị giới hạn ở mức limit, tiến trình vẫn chạy nhưng chậm hơn",
    ],
  },
  "ku-w3-4": {
    a: "Biểu thức đúng dùng toán tử `in`: `kubectl get pods --selector=\"app in (alpaca,bandicoot)\"`. Toán tử `in` hỏi label `app` có là một trong tập giá trị đã liệt kê hay không, tức phép OR trên cùng một khóa, nên trả về mọi Pod của cả `alpaca` lẫn `bandicoot` (sáu Pod trong ví dụ của sách). Ngược lại, dấu phẩy giữa hai selector là phép AND logic: chỉ đối tượng thỏa mãn cả hai mới được trả về. `app=alpaca,app=bandicoot` vì thế đòi label `app` vừa bằng `alpaca` vừa bằng `bandicoot`; một khóa chỉ có một giá trị nên không Pod nào khớp.",
    k: [
      "Cú pháp: `--selector=\"app in (alpaca,bandicoot)\"`, toán tử `in`",
      "`in (...)` là phép OR trên các giá trị của cùng một khóa",
      "Dấu phẩy giữa các selector là phép AND",
      "`app=alpaca,app=bandicoot` đòi `app` có cả hai giá trị cùng lúc nên không Pod nào khớp",
    ],
  },
  "ku-w4-1": {
    a: "`kubectl expose` lấy cả label selector lẫn cổng liên quan (8080 trong ví dụ) trực tiếp từ định nghĩa của Deployment `alpaca-prod`, nên không cần khai lại bằng tay. Tên DNS đầy đủ là `alpaca-prod.default.svc.cluster.local.`, gồm bốn phần theo thứ tự: `alpaca-prod` là tên của service; `default` là namespace chứa service; `svc` nhận diện đây là một service, để sau này Kubernetes có thể phơi bày các loại đối tượng khác qua DNS; `cluster.local.` là tên miền cơ sở mặc định của cluster mà quản trị viên có thể đổi. Trong cùng namespace chỉ cần gọi `alpaca-prod`, từ namespace khác dùng `alpaca-prod.default`.",
    k: [
      "Selector và cổng được lấy từ định nghĩa của Deployment",
      "Tên đầy đủ: `alpaca-prod.default.svc.cluster.local.`",
      "Thứ tự bốn phần: tên service, namespace, `svc`, tên miền cơ sở `cluster.local.`",
    ],
  },
  "ku-w4-2": {
    a: "Loại `LoadBalancer` xây dựng trên loại `NodePort`: nó giữ nguyên NodePort đã có và bổ sung việc cấu hình cloud để tạo một load balancer mới trỏ vào các node của cluster. Vì vậy sau khi đổi `spec.type`, `kubectl describe service` vẫn hiện dòng `NodePort:` (32711/TCP trong ví dụ), và Events ghi `Type NodePort -> LoadBalancer`. Địa chỉ bên ngoài do cloud cấp nằm ở trường `LoadBalancer Ingress` của kết quả `describe` (104.196.248.204 trong ví dụ); trong `kubectl get services` nó là cột `EXTERNAL-IP`, ban đầu ghi `<pending>` cho tới khi cloud gán xong. Service loại này bị phơi ra internet công cộng nên cần cân nhắc trước khi tạo.",
    k: [
      "`LoadBalancer` xây dựng trên `NodePort`, nên dòng `NodePort:` vẫn còn trong `describe`",
      "Nó bổ sung việc cloud tạo load balancer trỏ vào các node của cluster",
      "Địa chỉ ngoài nằm ở trường `LoadBalancer Ingress` (cột `EXTERNAL-IP` của `get services`)",
    ],
  },
  "ku-w4-3": {
    a: "Lệnh `apply` không báo lỗi: Ingress chỉ là một đặc tả tài nguyên chung, người dùng tạo và sửa đối tượng Ingress như mọi đối tượng khác nên API server vẫn lưu nó bình thường. Nhưng Kubernetes không tích hợp sẵn Ingress controller tiêu chuẩn nào, nên theo mặc định không có code nào đang chạy để hành động trên đối tượng đó; không có load balancer nào được cấu hình, lưu lượng HTTP không được định tuyến tới service, và cũng không có lỗi hay cảnh báo nào hiện ra. Chỉ khi cài một controller như Contour (lệnh cài cần người dùng có quyền `cluster-admin`), controller mới đọc các đối tượng Ingress và biến chúng thành cấu hình định tuyến thật.",
    k: [
      "`kubectl apply` thành công, đối tượng Ingress vẫn được tạo",
      "Ingress chỉ là đặc tả; Kubernetes không có Ingress controller tiêu chuẩn tích hợp sẵn",
      "Chưa có controller thì không code nào hành động trên đối tượng, lưu lượng không được định tuyến",
      "Phải cài controller như Contour thì Ingress mới có tác dụng",
    ],
  },
  "ku-w4-4": {
    a: "Trường đó là `spec.ingressClassName`: khi cluster chạy nhiều Ingress controller, tài nguyên IngressClass tồn tại để một đối tượng Ingress có thể yêu cầu đúng một hiện thực cụ thể, và `spec.ingressClassName` chỉ ra IngressClass cần dùng. Trước Kubernetes 1.18 trường này chưa có, và annotation `kubernetes.io/ingress.class` được dùng thay; nhiều controller vẫn hỗ trợ annotation đó nhưng sách khuyên chuyển khỏi nó vì có khả năng bị các controller loại bỏ trong tương lai. Nếu Ingress không khai `spec.ingressClassName`, controller mặc định sẽ xử lý, tức IngressClass mang annotation `ingressclass.kubernetes.io/is-default-class`.",
    k: [
      "Trường chọn controller là `spec.ingressClassName`, tham chiếu một tài nguyên IngressClass",
      "Annotation cũ trước 1.18 là `kubernetes.io/ingress.class`, nay không còn được khuyến nghị",
      "Thiếu trường này thì IngressClass mặc định (annotation `is-default-class`) được dùng",
    ],
  },
  "ku-w5-1": {
    a: "Sửa tập label của chính Pod đó (`metadata.labels`) sao cho nó không còn khớp selector. ReplicaSet và Service chỉ tìm Pod bằng truy vấn label chứ không giữ tham chiếu trực tiếp, nên đổi label là đủ để tách Pod khỏi cả hai: nó thôi nhận lưu lượng nhưng vẫn tiếp tục chạy. Ngay sau đó ReplicaSet controller nhận thấy thiếu một Pod khớp selector và tạo một bản sao mới để giữ đủ số replica. Pod bị cách ly vẫn sống nên nhà phát triển có thể gỡ lỗi tương tác trên nó, điều có giá trị hơn nhiều so với việc giết Pod rồi chỉ còn lại log.",
    k: [
      "Sửa label của Pod để nó không còn khớp selector, không xóa Pod",
      "Pod bị tách khỏi cả ReplicaSet lẫn Service vì cả hai tìm Pod qua label",
      "ReplicaSet controller thấy thiếu một Pod và tạo bản sao mới",
      "Pod cũ vẫn chạy để gỡ lỗi tương tác thay vì chỉ còn log",
    ],
  },
  "ku-w5-2": {
    a: "Theo mặc định, `kubectl delete rs kuard` xóa luôn mọi Pod mà ReplicaSet đó đang quản lý; chạy `kubectl get pods` sau đó sẽ thấy các Pod `kuard` do nó tạo cũng đã biến mất. Muốn chỉ xóa đối tượng ReplicaSet và giữ nguyên các Pod đang chạy thì đặt cờ `--cascade` thành `false`: `kubectl delete rs kuard --cascade=false`. Khi đó các Pod vẫn chạy nhưng không còn controller nào giữ số lượng của chúng, nên Pod nào chết sẽ không được tạo lại.",
    k: [
      "Mặc định xóa ReplicaSet thì các Pod nó quản lý cũng bị xóa",
      "Thêm `--cascade=false` để chỉ xóa đối tượng ReplicaSet",
      "Lệnh đầy đủ: `kubectl delete rs kuard --cascade=false`",
    ],
  },
  "ku-w5-3": {
    a: "`kubectl get replicasets` vẫn cho thấy 2 replica ở cột `DESIRED`, dù vừa scale ReplicaSet về 1. Nguồn chân lý là trường `spec.replicas` của Deployment, đang đặt là `2`: Deployment là đối tượng cấp cao nhất quản lý ReplicaSet này, nên khi số replica của ReplicaSet không còn khớp trạng thái mong muốn của Deployment, Deployment controller nhận ra và chỉnh lại về hai. Đây là hệ thống tự phục hồi hoạt động đúng thiết kế chứ không phải lỗi. Muốn scale thì sửa trên Deployment; muốn quản lý trực tiếp ReplicaSet thì phải xóa Deployment với `--cascade=false`, nếu không cả ReplicaSet lẫn Pod sẽ bị xóa theo.",
    k: [
      "ReplicaSet quay lại 2 replica mong muốn sau vài giây",
      "Nguồn chân lý là `spec.replicas` của Deployment",
      "Deployment controller thấy trạng thái quan sát lệch trạng thái mong muốn và sửa lại ReplicaSet",
      "Muốn quản lý ReplicaSet trực tiếp phải xóa Deployment với `--cascade=false`",
    ],
  },
  "ku-w5-4": {
    a: "Bước đầu tiên là tăng ReplicaSet mới thêm 2 replica (20% của 10), đưa tổng số lên 12, tức 120% năng lực; chưa có Pod cũ nào bị đụng tới. Sau đó rollout mới thu nhỏ ReplicaSet cũ xuống 8, tổng trở lại 10 (8 cũ, 2 mới), rồi lặp lại cặp bước này cho đến khi xong. Vì `maxUnavailable: 0` không cho phép Pod nào không khả dụng, rollout chỉ được bớt Pod cũ sau khi đã có Pod mới thay thế, nên năng lực luôn ít nhất 100%, còn `maxSurge: 20%` giới hạn tài nguyên dùng thêm ở mức tối đa 20%. Nếu thu nhỏ ReplicaSet cũ trước thì năng lực tụt dưới 100% ngay từ bước đầu, trái với ràng buộc đã đặt.",
    k: [
      "Bước đầu: tăng ReplicaSet mới thêm 2 replica, tổng 12 (120%)",
      "Sau đó mới giảm ReplicaSet cũ xuống 8, tổng 10; lặp lại đến khi xong",
      "`maxUnavailable: 0` buộc có Pod mới trước khi bớt Pod cũ nên năng lực luôn ít nhất 100%",
      "`maxSurge: 20%` giới hạn tài nguyên dùng thêm tối đa 20%",
    ],
  },
  "ku-w6-1": {
    a: "Trường `nodeSelector` trong Pod spec của template (`spec.template.spec.nodeSelector`) với giá trị `ssd: \"true\"` giới hạn DaemonSet `nginx-fast-storage` chỉ chạy trên node mang label `ssd=true`. Ràng buộc này động: thêm label đó vào node khác thì Pod được triển khai lên node ấy, còn gỡ label khỏi một node thì DaemonSet controller xóa Pod trên node đó. Về việc xóa, mặc định xóa một DaemonSet cũng xóa mọi Pod nó quản lý; muốn chỉ xóa đối tượng DaemonSet và giữ các Pod `fluentd` thì đặt cờ `--cascade` thành `false`: `kubectl delete -f fluentd.yaml --cascade=false`.",
    k: [
      "Trường `nodeSelector` trong Pod spec, giá trị `ssd: \"true\"`",
      "Gỡ label khỏi node thì Pod của DaemonSet trên node đó bị xóa; thêm label thì Pod được triển khai",
      "Xóa DaemonSet mặc định xóa cả Pod; thêm `--cascade=false` để giữ Pod",
    ],
  },
  "ku-w6-2": {
    a: "Trong `job-parallel.yaml`, `completions` là `10` và `parallelism` là `5`: Job cần đủ 10 lần chạy `kuard` thành công (mỗi lần tạo 10 khóa, tổng 100 khóa) nhưng không bao giờ chạy quá 5 Pod cùng lúc để khỏi làm ngập cluster. Hai tham số vì thế mang nghĩa khác nhau: một bên là tổng số lần hoàn thành cần đạt, bên kia là số Pod chạy song song. Ở mẫu work queue của `job-consumers.yaml`, `parallelism` vẫn là `5` nhưng `completions` bị bỏ không đặt, đưa Job vào chế độ worker-pool: khi Pod đầu tiên thoát với mã 0, Job bắt đầu kết thúc dần và không khởi động Pod mới, nên không worker nào được thoát trước khi công việc trong hàng đợi đã xong.",
    k: [
      "Ví dụ 12-3: `completions: 10`, `parallelism: 5`",
      "`completions` là số lần hoàn thành cần đạt, `parallelism` là số Pod chạy đồng thời",
      "Work queue (Ví dụ 12-7): không đặt `completions`, chỉ có `parallelism: 5`",
      "Chế độ worker-pool: Pod đầu tiên thoát mã 0 thì Job kết thúc dần, không tạo Pod mới",
    ],
  },
  "ku-w6-3": {
    a: "CronJob `example-cron` kích hoạt mỗi 5 giờ một lần, không phải mỗi 5 phút. Năm trường của biểu thức cron theo thứ tự là phút, giờ, ngày trong tháng, tháng, thứ trong tuần; trường phút cố định là `0` còn trường giờ là `*/5`, nên lịch chạy vào phút 0 của mỗi giờ thứ năm, đúng như chú thích \"Run every fifth hour\" trong ví dụ. Pod template nằm ở `spec.jobTemplate.spec.template`, và danh sách container `batch-job` ở `spec.jobTemplate.spec.template.spec.containers`. Cấu hình lồng sâu hơn một Job thường vì CronJob không tự chạy Pod: mỗi lần đến giờ nó tạo một đối tượng Job mới từ `jobTemplate`, và chính Job đó tạo Pod.",
    k: [
      "Lịch `0 */5 * * *` chạy mỗi 5 giờ (phút 0), không phải mỗi 5 phút",
      "Pod template ở `spec.jobTemplate.spec.template`, container ở `.spec.containers` bên trong",
      "CronJob tạo một đối tượng Job mới mỗi lần kích hoạt, Job đó mới tạo Pod",
    ],
  },
  "ku-w6-4": {
    a: "Nửa đầu, `kubectl create secret generic kuard-tls --from-file=kuard.crt --from-file=kuard.key --dry-run -o yaml`, dựng một Secret cùng tên với Secret hiện có từ các file trên đĩa, nhưng `--dry-run` khiến `kubectl` không gửi gì lên server mà chỉ xuất YAML lẽ ra sẽ gửi ra `stdout`; việc mã hóa base64 do `kubectl` tự làm. Nếu không có `--dry-run`, API server sẽ báo lỗi vì Secret đã tồn tại. Nửa sau, `kubectl replace -f -`, đọc YAML đó từ `stdin` (nhờ `-f -`) và thay thế Secret đang có trên cluster. Để đặt tên khóa khác tên file gốc, dùng `--from-file=<key>=<filename>`; dạng `--from-file=<filename>` lấy luôn tên file làm khóa.",
    k: [
      "Nửa đầu: `create ... --dry-run -o yaml` chỉ xuất YAML của Secret ra stdout, không gửi lên server",
      "Nửa sau: `kubectl replace -f -` đọc từ stdin và thay Secret hiện có",
      "`kubectl` tự mã hóa base64 nội dung file nên không phải làm tay",
      "Đặt tên khóa tùy ý bằng `--from-file=<key>=<filename>`",
    ],
  },
  "ku-w7-1": {
    a: "Phải thêm annotation `rbac.authorization.kubernetes.io/autoupdate` với giá trị `false` vào ClusterRole `edit`, và thêm trước khi thực hiện bất kỳ sửa đổi nào khác. Lý do là mỗi khi khởi động, API server tự cài lại các ClusterRole mặc định định nghĩa trong chính code của nó, nên mọi sửa đổi lên role tích hợp sẵn chỉ là tạm thời và bị ghi đè ở lần khởi động lại kế tiếp, chẳng hạn khi nâng cấp; annotation đặt là `false` báo API server không ghi đè role đã sửa. Role `pod-and-services` cấp bảy verb trên `pods` và `services` (API group rỗng): `create`, `delete`, `get`, `list`, `patch`, `update`, `watch`, và chỉ có hiệu lực trong namespace `default` chứa nó.",
    k: [
      "Annotation `rbac.authorization.kubernetes.io/autoupdate` với giá trị `false`, thêm trước khi sửa",
      "API server cài lại ClusterRole tích hợp sẵn mỗi lần khởi động nên sửa đổi bị ghi đè nếu thiếu annotation",
      "Bảy verb: `create`, `delete`, `get`, `list`, `patch`, `update`, `watch`",
    ],
  },
  "ku-w7-2": {
    a: "Thêm cờ `--subresource=logs`: lệnh `kubectl auth can-i get pods --subresource=logs` kiểm tra quyền trên tài nguyên con log chứ không phải trên chính Pod; cùng cách này dùng được cho tài nguyên con khác như port-forwarding. Với ClusterRole tổng hợp, label selector nằm trong trường `aggregationRule`, cụ thể là `aggregationRule.clusterRoleSelectors`; đây là trường cấp cao nhất của ClusterRole, vì ClusterRole không có khối `spec`. Mọi ClusterRole khớp selector được gộp động vào mảng `rules` của role tổng hợp; role `edit` chẳng hạn gộp mọi ClusterRole mang label `rbac.authorization.k8s.io/aggregate-to-edit: \"true\"`, nên không cần sao chép `rules` bằng tay.",
    k: [
      "Cờ `--subresource=logs` cho `kubectl auth can-i get pods`",
      "Selector nằm ở `aggregationRule.clusterRoleSelectors` của ClusterRole tổng hợp",
      "ClusterRole khớp selector được gộp động vào mảng `rules`, không sao chép thủ công",
      "Role `edit` gộp theo label `rbac.authorization.k8s.io/aggregate-to-edit: \"true\"`",
    ],
  },
  "ku-w7-3": {
    a: "Sidecar dùng `iptables`, công cụ lâu năm, hoặc gần đây hơn là eBPF. Vì sidecar nằm trong cùng network stack với Pod ứng dụng, nó quan sát và chặn được lưu lượng mạng đến từ container ứng dụng rồi đưa lưu lượng đó vào service mesh mà ứng dụng không hề hay biết. Việc tiêm sidecar do một **mutating admission controller** đảm nhiệm: mọi yêu cầu REST API tạo Pod được định tuyến đến admission controller này trước, và nó sửa định nghĩa Pod bằng cách thêm container sidecar. Controller này do quản trị viên cluster cài đặt nên mesh được áp dụng trong suốt và nhất quán cho cả cluster, nhà phát triển không phải sửa image hay Pod manifest.",
    k: [
      "Sidecar chặn lưu lượng bằng `iptables` hoặc, mới hơn, eBPF",
      "Làm được vậy vì sidecar chung network stack với Pod ứng dụng",
      "Một mutating admission controller tự thêm sidecar vào định nghĩa Pod khi Pod được tạo",
      "Nhà phát triển không cần sửa image hay Pod manifest",
    ],
  },
  "ku-w7-4": {
    a: "Với server chỉ có IP, cần tạo thêm một đối tượng `kind: Endpoints` mang cùng tên với Service, và địa chỉ đặt trong `subsets[].addresses[].ip` (giá trị `192.168.0.1`), kèm `ports` như 3306. Lý do: Service không có selector vẫn được cấp một IP ảo và bản ghi A, nhưng không có gì tự điền endpoint, nên người dùng phải điền thủ công và tự giữ địa chỉ IP đó luôn đúng. Với server có tên DNS, đặt `spec.type: ExternalName` và `spec.externalName: database.company.com`; khi đó Kubernetes DNS điền một bản ghi CNAME đặt bí danh tên service sang tên bên ngoài thay vì bản ghi A, không cần selector. Cả hai cách đều không được Kubernetes kiểm tra sức khỏe.",
    k: [
      "Chỉ có IP: tạo `kind: Endpoints` cùng tên Service, IP ở `subsets[].addresses[].ip`",
      "Service không selector không tự có endpoint nên phải điền thủ công",
      "Có tên DNS: `spec.type: ExternalName` và `spec.externalName: database.company.com`",
      "`ExternalName` tạo bản ghi CNAME trỏ sang tên bên ngoài thay vì bản ghi A",
    ],
  },
  "ku-w8-1": {
    a: "Trường đó là `storage` trong mỗi phần tử của mảng `versions`: phiên bản có `storage: true` là phiên bản dùng để lưu dữ liệu trong bộ lưu trữ nền của API server. Trường này phải là `true` cho đúng một phiên bản duy nhất, nên giữa `v1` và `v2` chỉ một bên được đặt `true`; việc một phiên bản có được API server phục vụ hay không do một trường khác trong cùng phần tử quyết định. Để đăng ký admission controller chỉ xác thực mà không sửa đổi cho LoadTest, khai `kind: ValidatingWebhookConfiguration`; đối tượng này chỉ ra endpoint nơi admission controller chạy cùng tài nguyên và hành động (ví dụ `CREATE`) cần kiểm. Loại có sửa đổi tài nguyên là `MutatingWebhookConfiguration`.",
    k: [
      "Trường `storage` trong mỗi phần tử của `versions` chọn phiên bản dùng để lưu dữ liệu",
      "`storage: true` chỉ được đặt cho đúng một phiên bản",
      "Admission controller xác thực được đăng ký bằng `kind: ValidatingWebhookConfiguration`",
    ],
  },
  "ku-w8-2": {
    a: "Extension LoadTest là ví dụ của mẫu **trình biên dịch** (compiler, còn gọi là mẫu trừu tượng hóa): người dùng làm việc với khái niệm cấp cao `loadtest`, còn một API controller chạy trong cluster theo dõi các LoadTest và tạo biểu diễn đã biên dịch của chúng, tức một tập Pod và service, đồng thời xóa các biểu diễn không còn tồn tại. Khác với mẫu operator, mẫu này không có bảo trì sức khỏe trực tuyến cho thứ đã biên dịch; việc đó được ủy quyền xuống các đối tượng cấp thấp như Pod. Để bắt đầu, sách gợi ý dự án Kubebuilder, nơi chứa một thư viện code giúp xây dựng các Kubernetes API extension đáng tin cậy.",
    k: [
      "LoadTest thuộc mẫu trình biên dịch (compiler)",
      "Controller biên dịch đối tượng cấp cao thành Pod và service, không bảo trì sức khỏe trực tuyến như operator",
      "Dự án sách gợi ý để bắt đầu là Kubebuilder",
    ],
  },
  "ku-w8-3": {
    a: "Trong Pod, gọi `config.load_incluster_config()` thay cho `config.load_kube_config()`. Code chạy trong Pod có quyền truy cập service account gắn với Pod đó: các file chứa token và certificate authority được Kubernetes đặt vào Pod dưới dạng volume khi Pod được tạo, và API server luôn có ở một tên DNS cố định, thường là `kubernetes`, nên client tự tổng hợp cấu hình từ ngữ cảnh mà không cần file kubeconfig. Để xem toàn bộ yêu cầu và phản hồi HTTP mà `kubectl` gửi, thêm cờ `--v=10`; cờ này bật logging chi tiết, hữu ích khi một tính năng chỉ là logic phía client của `kubectl` và phải tự tái tạo trong code.",
    k: [
      "Trong cluster dùng `config.load_incluster_config()`",
      "Token và CA của service account được mount vào Pod dưới dạng volume, không cần kubeconfig",
      "Cờ `--v=10` của `kubectl` in mọi request/response HTTP gửi tới API server",
    ],
  },
  "ku-w8-4": {
    a: "Ba trường là `runAsNonRoot: true` (container không khởi động được nếu chạy dưới quyền root), `readOnlyRootFilesystem: true` (mount root filesystem của container ở chế độ chỉ đọc; dữ liệu cần ghi thì mount qua volume) và `capabilities.drop: [\"ALL\"]` để bỏ hết mọi Linux capability. `runAsNonRoot` đặt được ở `securityContext` cấp Pod hoặc cấp container, còn hai trường kia nằm trong `securityContext` của container; nên đặt kèm `allowPrivilegeEscalation: false`, vì `privileged: false` không tự chặn việc nâng quyền. Để enforce mức `baseline`, gắn vào Namespace label `pod-security.kubernetes.io/enforce: baseline`, trong đó `enforce` là MODE và `baseline` là LEVEL; có thể ghim phiên bản bằng label tùy chọn `pod-security.kubernetes.io/enforce-version`.",
    k: [
      "`runAsNonRoot: true` và `readOnlyRootFilesystem: true`",
      "Bỏ hết capability bằng `capabilities.drop: [\"ALL\"]`",
      "Label trên Namespace: `pod-security.kubernetes.io/enforce: baseline`",
    ],
  },
  "ku-w9-1": {
    a: "Admission controller chạy **trước** khi tài nguyên được lưu vào bộ lưu trữ nền: nó hoạt động nội tuyến khi yêu cầu API chảy qua API server, để biến đổi hoặc xác thực tài nguyên của yêu cầu. Hai `kind` cấu hình webhook là `MutatingWebhookConfiguration` và `ValidatingWebhookConfiguration`. Mutating admission controller được phép sửa đổi tài nguyên, ví dụ gán giá trị mặc định; validating admission controller thì không sửa mà chỉ chấp nhận hoặc từ chối. Tạo một trong hai tài nguyên này là cách quản trị viên cluster cấu hình động một endpoint để API server gửi yêu cầu tới đánh giá; webhook trả về chỉ thị admit hoặc deny, cho API server biết có lưu tài nguyên hay không.",
    k: [
      "Admission chạy trước khi tài nguyên được ghi vào bộ lưu trữ",
      "`MutatingWebhookConfiguration`: được sửa đổi tài nguyên",
      "`ValidatingWebhookConfiguration`: không sửa, chỉ chấp nhận hoặc từ chối",
      "Webhook trả về admit hoặc deny để API server quyết định có lưu hay không",
    ],
  },
  "ku-w9-2": {
    a: "Nên đặt `enforcementAction: dryrun`. Giá trị này dùng tính năng audit của Gatekeeper để chỉ ra tài nguyên nào vi phạm mà vẫn cho phép tạo và cập nhật, không chặn và không cảnh báo người dùng; `warn` thì cho phép nhưng gửi cảnh báo, còn `deny` từ chối hẳn. Trên cluster đã có workload, sách khuyên chạy `dryrun` và kiểm toán cho tới khi mọi vi phạm đều đã được biết rồi mới chuyển sang `deny`, vì constraint được đánh giá khi tạo và cập nhật, nên chỉ một lần scale Deployment cũng có thể làm Pod mới bị từ chối. Trường `kind` trong `spec.crd.spec.names` của ConstraintTemplate (ví dụ `K8sAllowedRepos`) đặt tên cho loại tài nguyên constraint: khi tạo constraint, chính tên đó được khai làm `kind` của constraint.",
    k: [
      "Chọn `dryrun`: dùng audit để thấy vi phạm, không chặn và không cảnh báo",
      "`warn` cho phép kèm cảnh báo, `deny` mới từ chối yêu cầu",
      "`kind` trong `spec.crd.spec.names` của template trở thành `kind` của constraint, ví dụ `K8sAllowedRepos`",
      "Xác nhận hết vi phạm bằng kiểm toán rồi mới chuyển sang `deny`",
    ],
  },
  "ku-w9-3": {
    a: "Mỗi shard được đặt ở đúng hai cluster để dự phòng: shard 1 ở A và D, shard 2 ở B và E, shard 3 ở C và F. Cái giá là mỗi cluster theo vùng chỉ phục vụ được một phần ba dữ liệu, nên service phải có thêm một tầng định tuyến để xác định yêu cầu cần đến shard cục bộ hay phải đi xuyên vùng. Kỹ thuật cân bằng tải thay cho GeoDNS là **anycast**: một địa chỉ IP tĩnh duy nhất được quảng bá từ nhiều địa điểm khắp internet bằng các giao thức định tuyến cốt lõi, và lưu lượng đi tới địa điểm gần nhất tính theo khoảng cách hiệu năng mạng chứ không theo khoảng cách địa lý. Anycast nói chung cho kết quả tốt hơn nhưng không phải môi trường nào cũng có sẵn.",
    k: [
      "Mỗi shard nằm ở hai cluster (1: A và D, 2: B và E, 3: C và F)",
      "Mỗi cluster chỉ phục vụ một phần ba dữ liệu nên cần thêm tầng định tuyến",
      "Kỹ thuật là anycast: một IP tĩnh duy nhất quảng bá từ nhiều địa điểm",
      "Anycast định tuyến theo khoảng cách hiệu năng mạng, không theo địa lý",
    ],
  },
  "ku-w9-4": {
    a: "Trong template Helm, tham số được đặt trong hai cặp ngoặc nhọn và có dấu chấm đứng trước: `name: {{ .Release.Name }}-deployment` dưới `metadata`. Phần `{{ .Release.Name }}` được thay bằng giá trị lấy từ file tham số *values.yaml* (ví dụ `Release.Name` là `my-release` cho ra `my-release-deployment`), nhờ đó một template dùng chung cho nhiều môi trường, mỗi môi trường một file tham số. Trong bố trí dựa trên thư mục, giai đoạn được ánh xạ sang revision bằng symbolic link, ghi là `canary/ -> v2/` (và `release/ -> v1/`) bên trong thư mục `frontend/`. Cách này tránh nhân bản một bộ cấu hình cho từng tổ hợp phiên bản và giai đoạn; chuyển giai đoạn sang phiên bản mới chỉ là đổi đích của link.",
    k: [
      "Cú pháp mustache: `{{ .Release.Name }}`, ví dụ `name: {{ .Release.Name }}-deployment`",
      "Giá trị tham số lấy từ file *values.yaml*",
      "Ánh xạ giai đoạn sang revision bằng symbolic link: `canary/ -> v2/`",
      "Ánh xạ thay cho việc nhân bản cấu hình theo từng tổ hợp phiên bản và giai đoạn",
    ],
  },
};
