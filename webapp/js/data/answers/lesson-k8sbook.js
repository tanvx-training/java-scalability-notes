// Đáp án mẫu cho câu tự kiểm — track Đọc Kubernetes in Action (ấn bản 2) (k8sbook).
// Khoá = id mục bài học (roadmap). a: đáp án mẫu (một đoạn, markdown nội dòng); k: 2–4 ý phải có.
// Sửa tay được; scripts/check-data.mjs (R2) kiểm tra đủ câu và đúng dạng.

export default {
  "kb-w1-1": {
    a: "Container biến mất trong chốc lát rồi một container mới được khởi động thay thế. Kubernetes dùng mô hình khai báo: thứ được lưu lại là **trạng thái mong muốn** (ứng dụng này phải đang chạy), và hệ thống liên tục so trạng thái thực tế với mô tả đó để đưa thực tế về khớp. Container bị xoá tay làm thực tế lệch khỏi mong muốn, nên Kubelet trên node khởi động lại nó. Muốn container mất hẳn thì phải đổi chính trạng thái mong muốn, tức xoá Pod hoặc object đang quản lý Pod đó.",
    k: [
      "Container được tạo lại chứ không mất hẳn",
      "Kubernetes lưu trạng thái mong muốn và liên tục đưa trạng thái thực tế về khớp; Kubelet trên node khởi động lại container",
      "Muốn gỡ thật phải thay đổi trạng thái mong muốn: xoá Pod hoặc object quản lý nó",
    ],
  },
  "kb-w1-2": {
    a: "Các pod đang chạy vẫn tiếp tục phục vụ, vì ứng dụng chạy trên worker node chứ không chạy trên control plane: Kubelet và container runtime trên mỗi node vẫn giữ container chạy và khởi động lại container bị crash, còn `kube-proxy` vẫn giữ các luật cân bằng tải đã thiết lập. Thứ ngừng là mọi việc cần tới control plane: API Server không nhận lệnh nên không tạo, sửa, xoá hay đọc được object nào; Scheduler không gán pod mới cho node; các controller không còn đối chiếu, nên pod bị mất không được thay, không scale, không rollout, và pod trên node hỏng không được chuyển sang node khác. Cụm đứng yên ở trạng thái cuối cùng cho tới khi control plane trở lại.",
    k: [
      "Pod đang chạy vẫn phục vụ vì workload nằm trên worker node, nơi Kubelet, container runtime và kube-proxy vẫn hoạt động",
      "Mất API: không tạo, sửa, xoá hay truy vấn object bằng `kubectl` được",
      "Không lập lịch pod mới và controller ngừng đối chiếu: pod mất không được thay, không scale, không rollout",
    ],
  },
  "kb-w1-3": {
    a: "Về bảo mật: mọi container đều gọi system call vào cùng một kernel của host, nên nếu kernel có lỗi, ứng dụng trong một container có thể lợi dụng lỗi đó để đọc bộ nhớ của ứng dụng trong container khác; các container còn dùng chung không gian bộ nhớ, nên container không bị giới hạn có thể làm container khác cạn bộ nhớ. Về tính di động: Linux kernel không được đóng gói trong image, nên ứng dụng cần một phiên bản kernel hay kernel module cụ thể sẽ lỗi trên máy có kernel khác hoặc chưa nạp module đó. Máy ảo ít dính cả hai vì mỗi VM chạy hệ điều hành và kernel riêng trên hypervisor: các VM chỉ dùng chung phần cứng nên tấn công chéo khó hơn nhiều, và kernel đi cùng VM nên không phụ thuộc kernel của host. Cái giá là VM tốn tài nguyên và khởi động chậm hơn.",
    k: [
      "Bảo mật: lỗi trong kernel dùng chung cho phép một container đọc bộ nhớ hoặc gây ảnh hưởng tới container khác",
      "Di động: image không chứa kernel, nên phụ thuộc phiên bản kernel và kernel module của máy chạy nó",
      "VM có kernel riêng trên hypervisor và chỉ dùng chung phần cứng, nên cô lập tốt hơn và không phụ thuộc kernel của host",
    ],
  },
  "kb-w1-4": {
    a: "Container không còn được cấp **PID namespace** riêng mà dùng luôn Process ID namespace của host. Bình thường `ps aux` trong container chỉ liệt kê vài tiến trình của chính nó và ứng dụng mang PID 1, vì PID namespace biến một cây con tiến trình thành một cây riêng với dãy số riêng. Với `--pid=host`, `ps aux` hiện toàn bộ tiến trình của host, kể cả tiến trình của các container khác, và ứng dụng hiện ra với PID thật trên host chứ không phải PID 1. Các namespace khác (mount, network, UTS…) vẫn riêng nên filesystem và giao diện mạng vẫn được cô lập; cgroups cũng không đổi, vì namespace chỉ quyết định tiến trình nhìn thấy gì chứ không quyết định nó dùng được bao nhiêu tài nguyên.",
    k: [
      "Bỏ PID namespace riêng: container dùng chung Process ID namespace của host",
      "`ps aux` trong container thấy mọi tiến trình của host và của container khác, ứng dụng không còn là PID 1",
      "Các namespace khác và giới hạn cgroups không bị ảnh hưởng",
    ],
  },
  "kb-w2-1": {
    a: "Câu trả lời tuỳ cách dựng cụm và phải đọc từ chính cụm đang dùng: `kubectl get nodes` liệt kê mỗi node một dòng, thêm `-o wide` thì có cột `CONTAINER-RUNTIME` ghi tên và phiên bản runtime của từng node, bên cạnh `INTERNAL-IP`. Docker Desktop và Minikube cho cụm **một node**; kind mặc định cũng một node, nhưng với file cấu hình khai một `control-plane` và hai `worker` thì có ba node, mỗi node là một container. Runtime trên node không nhất thiết là Docker: node của kind chạy một runtime gọn nhẹ thay cho Docker, và muốn xem container bên trong node phải dùng `crictl ps` chứ không phải `docker ps`. Cụm một node thì không quan sát được các bài về lập lịch, DaemonSet và hành vi khi node hỏng.",
    k: [
      "Số node là số dòng của `kubectl get nodes`: Docker Desktop và Minikube một node, kind nhiều node khi có file cấu hình",
      "Cột `CONTAINER-RUNTIME` của `kubectl get nodes -o wide` cho biết runtime và phiên bản trên từng node",
      "Cụm một node không quan sát được lập lịch giữa các node, DaemonSet và sự cố node",
    ],
  },
  "kb-w2-2": {
    a: "Lệnh `kubectl create deployment` chỉ trực tiếp tạo một object là **Deployment**, tức lời khai báo trạng thái mong muốn: image nào và bao nhiêu replica. Từ Deployment đó Kubernetes tự tạo **Pod** object, mỗi replica một Pod; Scheduler gán Pod cho một worker node, rồi Kubelet trên node đó bảo container runtime kéo image và chạy container. Giữa Deployment và Pod còn có một object trung gian chưa được gọi tên ở bước này, chính là ReplicaSet: Deployment tạo ReplicaSet, ReplicaSet tạo Pod. **Service** thì không tự sinh ra: phải tạo riêng bằng `kubectl expose deployment` để có một địa chỉ IP ổn định đứng trước các Pod, vì Pod là phù du và Pod thay thế mang IP mới.",
    k: [
      "Người dùng chỉ tạo Deployment; Pod object do Kubernetes tự tạo từ Deployment (qua ReplicaSet ở giữa)",
      "Pod được Scheduler gán cho node, Kubelet trên node chạy container",
      "Service không tự sinh ra mà được tạo riêng bằng `kubectl expose`",
    ],
  },
  "kb-w2-3": {
    a: "Đọc trường `lastTransitionTime` của chính condition đó: nó ghi thời điểm condition chuyển từ status này sang status khác, tức lúc `Ready` đổi sang `False`. Đừng nhầm với `lastHeartbeatTime`, trường chỉ cho biết lần cuối controller nhận được cập nhật về condition, nên nó nói thông tin còn mới hay không chứ không nói sự cố bắt đầu khi nào. Bên cạnh `reason` hướng tới máy, trường `message` hướng tới con người mô tả chi tiết lần chuyển trạng thái. Tất cả nằm trong `status.conditions` của Node, phần do Kubernetes ghi chứ không phải do người dùng viết; xem bằng `kubectl get node <tên> -o json | jq .status.conditions` hoặc `kubectl describe node`.",
    k: [
      "`lastTransitionTime` cho biết thời điểm condition đổi status",
      "`lastHeartbeatTime` chỉ là lần cuối nhận cập nhật về condition, không phải lúc sự cố bắt đầu",
      "`message` đi kèm `reason` cho chi tiết dễ đọc; tất cả nằm trong `status.conditions` do Kubernetes ghi",
    ],
  },
  "kb-w2-4": {
    a: "Lệnh đầu là `kubectl describe pod <tên>`: phần Events ở cuối chỉ chứa event của riêng pod đó và cho biết pod đã được lập lịch lên node chưa, nhờ vậy tách được hai khả năng: chưa node nào nhận pod, hay đã có node nhưng còn đang kéo image và khởi động container. Lệnh thứ hai là `kubectl get events --field-selector type=Warning`, thêm `-A` để xem mọi namespace: nó loại trừ nguyên nhân nằm ở object khác hoặc namespace khác mà `describe` không hiện. Lệnh thứ ba là `kubectl get nodes` rồi `kubectl describe node`: kiểm tra node có `Ready` không và có dính `MemoryPressure`, `DiskPressure`, `PIDPressure` không, để loại trừ nguyên nhân phía node. Phải làm sớm, vì mỗi Event object bị xoá sau khoảng một giờ nên sự cố cũ không còn dấu vết.",
    k: [
      "`kubectl describe pod` trước: event của riêng pod cho biết đã được lập lịch chưa hay kẹt ở kéo image, khởi động container",
      "`kubectl get events` lọc `type=Warning`, thêm `-A`: bắt nguyên nhân nằm ở object hoặc namespace khác",
      "`kubectl get nodes` và `kubectl describe node`: loại trừ node không `Ready` hoặc đang cạn tài nguyên",
      "Event chỉ tồn tại khoảng một giờ, không phải toàn bộ lịch sử",
    ],
  },
  "kb-w3-1": {
    a: "Các container trong cùng pod dùng chung Network namespace, nên chung giao diện mạng, địa chỉ IP và không gian cổng: chúng gọi nhau được qua thiết bị loopback và không thể cùng bind một số cổng. Chúng cũng chung UTS namespace nên thấy cùng hostname, và chung IPC namespace nên giao tiếp được qua các cơ chế IPC. Thứ không chia sẻ là filesystem: mỗi container luôn có Mount namespace riêng, lấy file từ image của riêng nó; muốn dùng chung file thì phải thêm một volume vào pod và mount vào cả hai container. PID namespace mặc định cũng riêng, nên chúng không thấy tiến trình của nhau và không gửi tín hiệu cho nhau được, trừ khi bật dùng chung PID namespace một cách tường minh cho pod đó.",
    k: [
      "Chia sẻ: Network namespace (IP, giao diện mạng, không gian cổng), cùng hostname (UTS) và IPC",
      "Riêng: filesystem, vì mỗi container có Mount namespace riêng; chỉ chung file khi cùng mount một volume",
      "PID namespace mặc định riêng, phải bật tường minh mới dùng chung cây tiến trình",
    ],
  },
  "kb-w3-2": {
    a: "Chạy `kubectl port-forward <pod> 8080` rồi `curl localhost:8080` ở terminal khác. Lệnh này nối thẳng tới **một pod cụ thể** theo tên, không qua Service: kết nối đi từ proxy cục bộ tới API server, tới Kubelet trên node, rồi vào container qua thiết bị loopback của pod. Nếu ứng dụng trả lời đúng thì ứng dụng khoẻ, và lỗi nằm ở tầng phía trước nó, tức Service, selector, endpoint hoặc mạng của cụm. Nếu không trả lời thì nghi ứng dụng trước và xem log của nó. Hai điều cần nhớ khi đọc kết quả: ứng dụng phải lắng nghe trên loopback, chỉ bind vào `eth0` thì `port-forward` không tới được; và đường đi này dài, nên hỏng ở một khâu giữa chừng cũng làm lệnh thất bại dù pod vẫn tới được qua kênh thông thường.",
    k: [
      "`port-forward` nối thẳng vào một pod cụ thể, bỏ qua Service và đường mạng thông thường của cụm",
      "Trả lời đúng qua `localhost` nghĩa là ứng dụng ổn, lỗi nằm ở Service, selector, endpoint hoặc mạng",
      "Không trả lời thì nghi ứng dụng, nhưng nhớ rằng ứng dụng phải lắng nghe trên loopback và đường qua API server, Kubelet cũng có thể hỏng",
    ],
  },
  "kb-w3-3": {
    a: "Dùng cả hai, vì đó là hai việc có vòng đời khác nhau. Tải chứng chỉ lần đầu là việc của **init container**: init container chạy tuần tự và phải kết thúc thành công trước khi container chính khởi động, nên bảo đảm file đã có sẵn; nó ghi file vào một volume dùng chung với container chính. Làm mới mỗi giờ là việc chạy suốt đời pod nên thuộc về **sidecar**; đặt nó vào init container thường thì init container không bao giờ thoát và pod kẹt ở `Init:0/1`. Từ Kubernetes 1.28 có native sidecar: một mục trong `initContainers` khai `restartPolicy: Always`, khởi động trong giai đoạn init nhưng Kubernetes không chờ nó kết thúc; nó chạy tiếp suốt vòng đời pod và chỉ bị dừng sau các container thông thường.",
    k: [
      "Cả hai: init container tải chứng chỉ lần đầu, sidecar làm mới định kỳ",
      "Init container chạy tuần tự và phải kết thúc trước khi container chính khởi động, nên không dùng cho việc chạy lâu dài",
      "Native sidecar là init container có `restartPolicy: Always`, chạy suốt vòng đời pod",
      "Hai container trao đổi file qua một volume dùng chung",
    ],
  },
  "kb-w3-4": {
    a: "Khi Pod object bị xoá, status của pod chuyển thành `Terminating` và `metadata.deletionGracePeriodSeconds` được khởi tạo, mặc định lấy từ `spec.terminationGracePeriodSeconds` (30 giây) trừ khi ghi đè bằng `--grace-period`. Các container bị kết thúc song song, mỗi container theo cùng một trình tự: gọi pre-stop hook nếu có; khi hook xong, hoặc không có hook, thì gửi `SIGTERM` tới tiến trình chính; nếu tiến trình vẫn còn chạy khi hết thời gian ân hạn thì bị giết bằng `SIGKILL`. Khi mọi container đã dừng, Pod object mới bị xoá. Đồng hồ ân hạn bắt đầu chạy từ lúc pre-stop hook được gọi, hoặc từ lúc gửi `SIGTERM` nếu không có hook, nên thời gian hook chạy bị trừ vào quỹ 30 giây chứ không được cộng thêm. Đặt thời gian ân hạn bằng 0 thì pre-stop hook không được thực thi.",
    k: [
      "Thứ tự: pod `Terminating`, pre-stop hook, `SIGTERM`, hết ân hạn thì `SIGKILL`, cuối cùng Pod object bị xoá",
      "Thời gian ân hạn mặc định 30 giây, lấy từ `terminationGracePeriodSeconds`, ghi đè được bằng `--grace-period`",
      "Đồng hồ tính từ lúc gọi pre-stop hook (hoặc từ `SIGTERM` nếu không có hook), nên hook ăn vào quỹ thời gian",
      "Các container của pod bị kết thúc song song",
    ],
  },
  "kb-w4-1": {
    a: "Tên đầy đủ là `b.prod.svc.cluster.local`, theo dạng `<service-name>.<service-namespace>.svc.cluster.local`; viết gọn `b.prod` cũng phân giải được, còn tên trần `b` thì chỉ dùng được khi ở cùng namespace với service. Mặc định lời gọi đi tới nơi: namespace chỉ chia không gian tên để các object không trùng tên, còn Kubernetes không cô lập mạng giữa các namespace trừ khi được cấu hình tường minh, nên pod ở `dev` nói chuyện thẳng được với ứng dụng ở `prod`. Muốn chặn phải tạo NetworkPolicy quy định ứng dụng ở namespace nào được kết nối tới đâu. Cũng vì thiếu cô lập thật mà không nên dùng namespace để tách production, staging và development trên cùng một cluster vật lý.",
    k: [
      "FQDN là `b.prod.svc.cluster.local`; dạng ngắn `b.prod` cũng dùng được từ namespace khác",
      "Mặc định gọi được, vì không có cô lập mạng giữa các namespace",
      "Namespace chỉ tách không gian tên; muốn chặn phải dùng NetworkPolicy",
    ],
  },
  "kb-w4-2": {
    a: "Label đặt trên **node**: gắn cho các node có SSD một label, ví dụ `kubectl label node <node> disk=ssd`. Selector đặt trong **pod**, ở trường `spec.nodeSelector`, ghi đúng cặp khoá–giá trị đó; pod chỉ được lập lịch lên node có label khớp. Nếu pod sinh ra từ Deployment hay controller khác thì khai trong Pod template để mọi replica đều mang selector. `nodeSelector` chỉ hỗ trợ selector dựa trên đẳng thức; cần selector dựa trên tập hợp hoặc muốn loại trừ node thì dùng `nodeAffinity`. Nên gắn label cho nhiều node chứ không ghim vào một node, để khi một node hỏng pod còn node khác để chạy.",
    k: [
      "Gắn label lên các node có SSD bằng `kubectl label node`",
      "Khai cặp khoá–giá trị đó trong `spec.nodeSelector` của pod (trong Pod template nếu dùng controller)",
      "`nodeSelector` chỉ khớp đẳng thức; cần selector dựa trên tập hợp thì dùng `nodeAffinity`",
    ],
  },
  "kb-w4-3": {
    a: "Giá trị khai trực tiếp trong `env` của container thắng: biến môi trường cấu hình ở `env` được ưu tiên hơn biến cùng tên được nạp từ ConfigMap qua `envFrom`. Tương tự, khi `envFrom` liệt kê nhiều ConfigMap chứa cùng một khoá thì ConfigMap đứng cuối danh sách được ưu tiên. Kiểm chứng bằng cách xem môi trường thật của container: `kubectl exec <pod> -- env` rồi tìm biến đó. Thứ nhìn thấy là giá trị lúc container khởi động: sửa ConfigMap sau đó không làm biến môi trường của pod đang chạy thay đổi, phải đợi container được khởi động lại hoặc tạo pod mới thì giá trị mới mới có hiệu lực.",
    k: [
      "`env` được ưu tiên hơn `envFrom`",
      "Kiểm chứng bằng `kubectl exec <pod> -- env`",
      "Biến môi trường chỉ được đọc lúc container khởi động; sửa ConfigMap không đổi pod đang chạy",
    ],
  },
  "kb-w4-4": {
    a: "Cả hai đi qua biến môi trường với `valueFrom`, nhưng dùng hai trường khác nhau. Tên node là metadata chung của pod nên lấy bằng `fieldRef` với `fieldPath: spec.nodeName`; trường này chỉ được phép đưa vào biến môi trường, không chiếu được thành file trong `downwardAPI` volume. Giới hạn bộ nhớ là ràng buộc tài nguyên của container nên lấy bằng `resourceFieldRef` với `resource: limits.memory`, kèm `divisor` nếu muốn đổi đơn vị (ví dụ `1k`, `1Mi`); các trường tài nguyên dùng được cả qua biến môi trường lẫn qua `downwardAPI` volume. Downward API không phải REST endpoint để ứng dụng gọi: nó chỉ chèn giá trị từ `metadata`, `spec`, `status` của chính Pod object xuống container.",
    k: [
      "Tên node: `fieldRef` với `fieldPath: spec.nodeName`, chỉ dùng được qua biến môi trường",
      "Giới hạn bộ nhớ: `resourceFieldRef` với `resource: limits.memory`, dùng được qua env hoặc `downwardAPI` volume",
      "Downward API chèn giá trị của chính Pod object vào container, không phải một API để gọi",
    ],
  },
  "kb-w5-1": {
    a: "Khi container A crash và được khởi động lại, B không mất gì: volume được định nghĩa ở cấp pod, vòng đời của nó gắn với pod và độc lập với container mount nó, nên dữ liệu còn nguyên và container A mới mount lại đúng volume đó. Khi cả pod chuyển sang node khác thì dữ liệu mất sạch, vì thực chất pod cũ bị xoá và một pod mới được tạo thay thế: `emptyDir` bị xoá cùng với pod, còn pod mới bắt đầu bằng một thư mục trống. Vì vậy `emptyDir` chỉ hợp cho dữ liệu cần sống qua lần khởi động lại container hoặc cần chia sẻ giữa các container trong cùng pod; dữ liệu phải bền thật thì dùng persistent volume.",
    k: [
      "Container khởi động lại: dữ liệu còn, vì volume thuộc về pod chứ không thuộc về container",
      "Pod bị xoá hoặc được tạo lại ở node khác: `emptyDir` mất theo pod, pod mới nhận thư mục trống",
      "Dữ liệu cần bền phải dùng persistent volume",
    ],
  },
  "kb-w5-2": {
    a: "Biến môi trường được gán một lần khi tiến trình trong container khởi động, nên cập nhật ConfigMap không làm đổi giá trị trong các pod đang chạy; chỉ container được khởi động lại hoặc pod mới mới thấy giá trị mới. Với `configMap` volume, các entry là file và Kubernetes tự cập nhật file khi ConfigMap đổi: nó tạo một thư mục mới có dấu thời gian, ghi các file mới vào đó rồi trỏ symbolic link `..data` sang thư mục mới, nên mọi file được thay cùng lúc một cách nguyên tử. Ứng dụng theo dõi file cấu hình có thể tải lại mà không cần restart. Hai giới hạn: việc cập nhật có thể trễ tới một phút, và nếu mount bằng `subPath` thì file không được cập nhật.",
    k: [
      "Biến môi trường chỉ được đặt lúc container khởi động nên không đổi khi ConfigMap đổi",
      "File trong `configMap` volume được Kubernetes tự cập nhật, nguyên tử nhờ đổi symbolic link `..data`",
      "Có độ trễ tới khoảng một phút và không cập nhật khi mount bằng `subPath`",
      "Ứng dụng vẫn phải tự đọc lại file",
    ],
  },
  "kb-w5-3": {
    a: "PV đó do **provisioner** tạo ra, tức CSI driver mà StorageClass của PVC trỏ tới: khi PVC xuất hiện, provisioner tạo PersistentVolume object và cấp phát luôn phần lưu trữ bên dưới, không cần quản trị viên tạo PV trước. PV hiện ra ngay vì StorageClass dùng `volumeBindingMode: Immediate`; với `WaitForFirstConsumer` thì PV chỉ được cấp khi pod đầu tiên dùng claim được tạo. `reclaimPolicy` của StorageClass trở thành reclaim policy của các PV thuộc lớp đó và quyết định số phận PV khi claim bị xoá: `Delete`, mặc định cho cấp phát động, xoá cả PV object lẫn phần lưu trữ bên dưới, tức mất dữ liệu; `Retain` giữ lại volume ở trạng thái `Released` để quản trị viên thu hồi thủ công.",
    k: [
      "Provisioner (CSI driver) của StorageClass tạo PV object và phần lưu trữ bên dưới khi PVC được tạo",
      "`reclaimPolicy` quyết định PV và dữ liệu ra sao khi PVC bị xoá",
      "`Delete` (mặc định với cấp phát động) xoá cả PV lẫn lưu trữ; `Retain` giữ lại, PV ở trạng thái `Released`",
      "Thời điểm cấp phát phụ thuộc `volumeBindingMode`: `Immediate` hay `WaitForFirstConsumer`",
    ],
  },
  "kb-w5-4": {
    a: "Chọn kiểu volume `ephemeral` khi pod cần chỗ lưu dữ liệu tạm của riêng nó, bỏ đi khi pod kết thúc, nhưng lại cần những thứ chỉ PersistentVolume thật mới có. Pod khai một `volumeClaimTemplate`; khi pod được tạo, Kubernetes sinh ra một PersistentVolumeClaim dành riêng cho pod đó, cấp phát động một PV, và xoá cả hai khi pod bị xoá. PVC thông thường thì ngược lại: vòng đời độc lập với pod, dữ liệu còn sau khi pod mất và nhiều pod có thể dùng chung. So với `emptyDir`, cũng là chỗ lưu tạm dành riêng cho pod, volume `ephemeral` là một PV bình thường, cục bộ hoặc gắn qua mạng, nên tạo được snapshot, khởi tạo được từ nguồn dữ liệu khác, đặt được kích thước cố định mà pod không vượt qua được và về sau thay đổi kích thước được.",
    k: [
      "Dùng khi cần dữ liệu tạm theo vòng đời pod nhưng muốn tính năng của PersistentVolume",
      "Pod khai `volumeClaimTemplate`; PVC và PV được tạo riêng cho pod và bị xoá cùng pod",
      "Khác `emptyDir`: là PV thật (cục bộ hoặc qua mạng), có snapshot, nguồn dữ liệu khởi tạo, kích thước cố định, thay đổi kích thước được",
      "Khác PVC thường: không sống độc lập với pod và không chia sẻ giữa các pod",
    ],
  },
  "kb-w6-1": {
    a: "Chạy `kubectl get endpoints <service>`, hoặc `kubectl describe svc <service>` và đọc dòng `Endpoints`: nếu danh sách trống thì selector của service không khớp pod nào. Service không lưu danh sách pod trong `spec` hay `status`; Kubernetes dùng label selector để tìm pod rồi ghi IP và cổng của chúng vào Endpoints và EndpointSlice object, nên selector lệch một ký tự vẫn tạo được service, chỉ là không có endpoint nào và kết nối bị treo. Đối chiếu tiếp bằng `kubectl get pods -l <selector>` hoặc `kubectl get pods --show-labels`. Đừng dùng `ping` để kiểm tra: IP của service là địa chỉ ảo, chỉ có nghĩa khi đi kèm một cổng được định nghĩa trong service, nên ping luôn thất bại dù service hoàn toàn bình thường.",
    k: [
      "`kubectl get endpoints <service>` hoặc dòng `Endpoints` của `kubectl describe svc`; trống nghĩa là selector không khớp pod nào",
      "Service tìm pod bằng label selector; selector sai thì service vẫn được tạo nhưng không có endpoint",
      "IP của service là địa chỉ ảo nên không `ping` được; phải thử bằng kết nối tới cổng",
    ],
  },
  "kb-w6-2": {
    a: "Endpoints object gom mọi endpoint của một service vào một object duy nhất, và các thành phần control plane phải gửi lại toàn bộ object đó tới tất cả các node mỗi khi có thay đổi. Service càng nhiều endpoint thì object càng lớn, và ở cluster lớn việc này gây vấn đề hiệu năng đáng kể. EndpointSlice chia endpoint của một service thành nhiều lát để việc xử lý nhẹ hơn, còn Endpoints bị đánh dấu deprecated. Sách không đưa ra một ngưỡng số pod cho cả cụm mà nêu giới hạn theo từng service: mặc định mỗi slice chứa tối đa 100 endpoint (trần là 1.000) và tối đa 100 cổng, nên service có hàng trăm endpoint trở lên sẽ có nhiều EndpointSlice. Cả hai loại object đều được tạo và quản lý tự động.",
    k: [
      "Endpoints là một object lớn duy nhất cho mỗi service, phải gửi lại toàn bộ tới mọi node mỗi khi đổi",
      "EndpointSlice chia endpoint thành nhiều lát, mặc định tối đa 100 endpoint mỗi slice (trần 1.000)",
      "Khác biệt đáng kể với service có từ hàng trăm endpoint trở lên ở cluster lớn; Endpoints đã deprecated",
    ],
  },
  "kb-w6-3": {
    a: "Tên đầy đủ là `kiada.prod.svc.cluster.local`, theo dạng `<service-name>.<service-namespace>.svc.cluster.local`; từ namespace khác cũng dùng được dạng ngắn `kiada.prod`, còn tên trần `kiada` chỉ phân giải được khi pod ở cùng namespace, nhờ dòng `search` trong `/etc/resolv.conf` của pod. Với service thường, DNS trả về một bản ghi `A` duy nhất trỏ tới cluster IP, và kết nối tới IP đó được chuyển tiếp tới một pod ngẫu nhiên phía sau. Với headless service, tức service có `clusterIP: None`, DNS trả về nhiều bản ghi `A`, mỗi bản ghi là IP của một pod thuộc service; client lấy được IP của mọi pod, kết nối trực tiếp tới pod và tự quyết định cân bằng tải.",
    k: [
      "FQDN: `kiada.prod.svc.cluster.local` (dạng ngắn `kiada.prod`)",
      "Service thường: một bản ghi `A` trỏ tới cluster IP",
      "Headless (`clusterIP: None`): nhiều bản ghi `A`, mỗi bản ghi là IP của một pod, client nối thẳng tới pod",
    ],
  },
  "kb-w6-4": {
    a: "Với TLS passthrough, ingress proxy để nguyên luồng HTTPS đi xuyên qua và chính backend pod kết thúc kết nối TLS; Kubernetes không có cách chuẩn để khai điều này trong Ingress object, nên phải dùng annotation riêng của controller, ví dụ `nginx.ingress.kubernetes.io/ssl-passthrough` với Nginx. Với TLS termination, proxy kết thúc TLS giữa client và chính nó, dùng chứng chỉ và khoá riêng lấy từ Secret được tham chiếu ở trường `tls` của Ingress, rồi chuyển tiếp HTTP request không mã hoá tới backend. Chỉ termination cho phép định tuyến theo path: proxy phải giải mã mới đọc được HTTP request, còn với passthrough nó chỉ thấy luồng đã mã hoá và nhiều nhất là hostname của bên nhận.",
    k: [
      "Passthrough: proxy không giải mã, backend pod kết thúc TLS; cấu hình bằng annotation riêng của controller",
      "Termination: proxy kết thúc TLS bằng chứng chỉ trong Secret tham chiếu ở `tls`, gửi HTTP không mã hoá tới backend",
      "Chỉ termination định tuyến theo path được, vì proxy phải đọc được HTTP request",
    ],
  },
  "kb-w7-1": {
    a: "Địa chỉ nằm ở `status.addresses`: danh sách các địa chỉ đã được gán cho gateway, mỗi mục có `type` (`IPAddress`, `Hostname`…) và `value`; nó có thể không khớp với `spec.addresses`, trường vốn không bắt buộc khai. Trạng thái listener nằm ở `status.listeners`: mỗi listener trong `spec.listeners` có một mục tương ứng, gồm `conditions`, `attachedRoutes` (số route đã gắn) và `supportedKinds`. Listener ổn khi các condition `Accepted`, `Programmed`, `ResolvedRefs`, `Ready` là `True` và `Conflicted` là `False`. Ở cấp Gateway, `status.conditions` có `Accepted` và `Programmed`. Cách đọc: tìm `type` trước, xem `status`, nếu `False` thì đọc `reason` và `message`. Listener sẵn sàng mà `attachedRoutes` bằng 0 thì gateway vẫn trả `404 Not Found`.",
    k: [
      "`status.addresses` (cặp `type` và `value`) cho biết gateway đang nhận kết nối ở địa chỉ nào",
      "`status.listeners[].conditions` cho trạng thái từng listener: `Accepted`, `Programmed`, `ResolvedRefs`, `Ready` phải `True`",
      "`attachedRoutes` cho biết số route đã gắn vào listener; bằng 0 thì gateway trả 404",
    ],
  },
  "kb-w7-2": {
    a: "Viết bằng match. Trong HTTPRoute khai hai rule: rule đầu có `matches` với một mục `headers` (`type: Exact`, `name: x-beta`, `value: true`) và `backendRefs` trỏ tới service của phiên bản mới; rule thứ hai không có `matches`, nhận mọi request còn lại và trỏ tới service ổn định. Weight không làm được việc này vì nó chỉ chia một tỉ lệ request cho mỗi backend mà không nhìn vào nội dung request: request có header vẫn có thể rơi vào bản cũ, request không có header vẫn có thể vào bản mới, và cùng một người dùng có thể lần này gặp bản này, lần sau gặp bản kia. Chỉ điều kiện theo header mới cho kết quả xác định: request nào mang header thì luôn vào phiên bản mới.",
    k: [
      "Dùng `matches` theo header (`type: Exact`) trỏ tới backend mới, kèm một rule không điều kiện cho phần còn lại",
      "`weight` chỉ chia theo tỉ lệ request, không chọn được request nào và không dính theo người dùng",
      "Match theo header cho kết quả xác định với từng request",
    ],
  },
  "kb-w7-3": {
    a: "Thứ nhất, Gateway ở namespace B phải cho phép: mỗi listener có trường `allowedRoutes.namespaces.from`, mặc định là `Same` nên chỉ nhận route cùng namespace; phải đặt thành `All`, hoặc `Selector` kèm label selector khớp namespace A. Route thì khai `namespace` của gateway trong `parentRefs`. Thứ hai, để route trỏ tới service ở namespace C cần một **ReferenceGrant** tạo trong chính namespace C, tức namespace của đối tượng được tham chiếu: `from` ghi kind HTTPRoute và namespace A, `to` ghi kind Service, tên service là tuỳ chọn. Thiếu cái nào thì route vẫn tạo được nhưng không chạy, và chỉ lộ ra trong status của route: condition `Accepted` là `False` với reason `NotAllowedByListeners`, hoặc `ResolvedRefs` là `False` với reason `RefNotPermitted`.",
    k: [
      "`allowedRoutes.namespaces.from` trên listener của Gateway (mặc định `Same`) phải là `All` hoặc `Selector` khớp namespace của route",
      "ReferenceGrant đặt ở namespace của service, cho phép HTTPRoute từ namespace A tham chiếu Service",
      "Thiếu thì route bị từ chối lặng lẽ, chỉ thấy ở status: `Accepted` hoặc `ResolvedRefs` là `False`",
    ],
  },
  "kb-w7-4": {
    a: "Số pod tăng thêm một: với ReplicaSet có `replicas: 3` thì sau đó tồn tại bốn pod, gồm ba pod khớp selector và pod cũ vừa bị đổi label. ReplicaSet controller chỉ đếm những pod khớp label selector; khi một pod rời khỏi tập đó, số pod khớp thấp hơn số replica mong muốn, nên vòng lặp đối chiếu lập tức tạo một pod mới từ Pod template. Pod cũ không bị xoá: nó vẫn chạy nhưng không còn thuộc ReplicaSet, và tham chiếu tới ReplicaSet bị gỡ khỏi trường `ownerReferences` của nó. Từ đó controller không để ý tới pod này nữa, nên phải tự xoá nó khi dùng xong. Đây chính là cách tách một pod lỗi ra để tìm nguyên nhân mà không giảm số pod đang phục vụ.",
    k: [
      "Tổng số pod là số replica cộng một: controller tạo pod mới để bù, pod cũ vẫn chạy",
      "ReplicaSet chỉ đếm pod khớp label selector và đối chiếu với số replica mong muốn",
      "Tham chiếu tới ReplicaSet bị gỡ khỏi `ownerReferences` của pod cũ; pod đó phải xoá thủ công",
    ],
  },
  "kb-w8-1": {
    a: "Tối đa bốn pod tồn tại cùng lúc và luôn có ít nhất ba pod khả dụng. Cả hai tham số đều tính tương đối so với số replica mong muốn: `maxSurge: 1` cho phép vượt lên một pod, tức 3 + 1 = 4; `maxUnavailable: 0` không cho phép thiếu pod khả dụng nào, tức 3 − 0 = 3. Vì vậy Deployment controller không thể scale down ReplicaSet cũ trước; nó scale up ReplicaSet mới thêm một pod, đợi pod đó khả dụng rồi mới xoá một pod cũ, và lặp lại cho tới hết. Khả dụng ở đây được đo bằng readiness của pod: nếu readiness probe hời hợt thì một phiên bản hỏng vẫn đi hết rollout dù `maxUnavailable` bằng 0.",
    k: [
      "Tối đa 4 pod (số replica cộng `maxSurge`)",
      "Tối thiểu 3 pod khả dụng (số replica trừ `maxUnavailable`)",
      "Controller thêm một pod mới trước, đợi nó khả dụng rồi mới bớt một pod cũ",
      "Khả dụng được đo bằng readiness, nên probe yếu làm cái phanh này mất tác dụng",
    ],
  },
  "kb-w8-2": {
    a: "Tạo một Deployment thứ hai (Green) chạy phiên bản mới bên cạnh Deployment đang phục vụ (Blue); hai nhóm pod mang label khác nhau, và label selector của Service chỉ khớp một nhóm tại một thời điểm. Khi các pod Green đã sẵn sàng, sửa label selector của Service cho khớp nhóm Green: toàn bộ traffic chuyển sang phiên bản mới trong một lần, rồi mới xoá các pod Blue. Cách này tốn gấp đôi tài nguyên vì phiên bản mới phải được triển khai đủ số pod song song với phiên bản cũ trước khi chuyển, và bản cũ còn nguyên cho tới khi bị xoá, nên có lúc hai bộ pod đầy đủ cùng chạy. Deployment không có sẵn chế độ này, nó chỉ có `Recreate` và `RollingUpdate`; Blue/Green được dựng bằng tay từ hai Deployment và một Service, không cần công cụ nào thêm.",
    k: [
      "Hai Deployment với label khác nhau; Service chỉ chọn một nhóm qua label selector",
      "Chuyển traffic bằng cách sửa label selector của Service sang nhóm Green, sau đó mới xoá Blue",
      "Tốn gấp đôi vì hai bộ pod đầy đủ chạy song song trong lúc chuyển",
      "Deployment chỉ hỗ trợ `Recreate` và `RollingUpdate`; Blue/Green phải tự dựng",
    ],
  },
  "kb-w8-3": {
    a: "Pod thay thế vẫn tên `db-1`: pod của StatefulSet được đặt tên theo số thứ tự chứ không ngẫu nhiên, và pod tạo lại nhận đúng tên của pod nó thay. Nó gắn lại với chính PersistentVolumeClaim mang số thứ tự 1, tên có dạng `<tên claim template>-db-1` (ví dụ `data-db-1`), nên dữ liệu của replica đó còn nguyên. Tên DNS cũng giữ nguyên: nhờ headless Service gắn với StatefulSet, mỗi pod có bản ghi `A` riêng dạng `db-1.<tên headless Service>.<namespace>.svc.cluster.local`. Địa chỉ IP của pod mới có thể khác, nhưng bản ghi DNS được cập nhật sang IP mới, nên client dùng hostname không nhận thấy gì. Pod mới có thể sang node khác nếu volume gắn qua mạng; với volume cục bộ của node thì pod luôn quay về node đó.",
    k: [
      "Tên giữ nguyên là `db-1`, đặt theo số thứ tự",
      "Gắn lại đúng PVC có cùng số thứ tự, dạng `<claim template>-db-1`, nên giữ được dữ liệu",
      "DNS giữ nguyên: `db-1.<headless Service>.<namespace>.svc.cluster.local`; IP có thể đổi nhưng bản ghi được cập nhật",
    ],
  },
  "kb-w8-4": {
    a: "Chỉ hai pod có số thứ tự 3 và 4 nhận template mới, tức `<tên>-3` và `<tên>-4`: `partition` chỉ ra số thứ tự tại đó StatefulSet bị phân vùng, pod có số thứ tự lớn hơn hoặc bằng giá trị này được cập nhật, còn pod có số thứ tự thấp hơn (0, 1, 2) giữ nguyên phiên bản cũ. StatefulSet cập nhật từng pod một theo thứ tự giảm dần, nên pod 4 được thay trước, sẵn sàng rồi mới tới pod 3. Nhờ vậy `partition` dùng được để làm canary (đặt bằng số replica trừ một thì chỉ pod cuối được cập nhật) hoặc để dàn dựng một cập nhật mà chưa kích hoạt (đặt bằng hoặc lớn hơn số replica). Muốn hoàn tất rollout thì hạ `partition` dần về 0.",
    k: [
      "Pod số thứ tự 3 và 4 được cập nhật (số thứ tự lớn hơn hoặc bằng `partition`)",
      "Pod 0, 1, 2 giữ phiên bản cũ",
      "Cập nhật từng pod theo thứ tự giảm dần: pod 4 trước, rồi pod 3",
      "Hạ `partition` về 0 để hoàn tất; đặt bằng số replica trừ một để làm canary",
    ],
  },
  "kb-w9-1": {
    a: "**DaemonSet controller** tạo pod đó, không cần ai can thiệp: ở mỗi lượt của vòng lặp điều hoà nó kiểm tra rằng mỗi node thuộc phạm vi có đúng một pod khớp label selector, nên khi node mới gia nhập cụm nó tạo ngay một Pod object dành cho node ấy. DaemonSet không có trường `replicas`; số pod bằng số node khớp. Controller không tự đặt pod lên node: nó ghi vào pod một `nodeAffinity` chỉ đích danh node đó và để trống `nodeName`, còn **Scheduler** là bên gán pod cho node, đồng thời tính tới yêu cầu tài nguyên và các thuộc tính khác của pod. Ở các phiên bản Kubernetes cũ, controller ghi thẳng `spec.nodeName` và bỏ qua Scheduler. Sau khi pod được gán, Kubelet trên node mới khởi động container.",
    k: [
      "DaemonSet controller tự tạo pod cho node mới trong vòng lặp điều hoà; không có trường `replicas`",
      "Controller gắn `nodeAffinity` trỏ tới đúng node đó và để trống `nodeName`",
      "Scheduler vẫn là bên gán pod cho node, có tính tới yêu cầu tài nguyên của pod",
    ],
  },
  "kb-w9-2": {
    a: "Priority class cho Kubernetes biết pod nào quan trọng hơn: mỗi PriorityClass có một giá trị, giá trị càng cao thì độ ưu tiên càng cao, và pod chọn lớp qua trường `priorityClassName` trong `spec`. Khi node đã đầy và một pod ưu tiên cao không lập lịch lên được, Kubernetes trục xuất các pod ưu tiên thấp hơn để nhường chỗ, theo preemption policy của lớp đó. Mặc định pod của DaemonSet không quan trọng hơn pod của Deployment hay StatefulSet, nên tác nhân node thiết yếu phải được gán lớp cao; mỗi cụm thường có sẵn `system-cluster-critical` và `system-node-critical`, trong đó lớp sau dành cho pod quan trọng với từng node và không thể chuyển sang node khác. `kube-proxy` dùng `system-node-critical`, vì thiếu nó các pod trên node không dùng được Service.",
    k: [
      "Pod ưu tiên cao được nhường chỗ: Kubernetes trục xuất pod ưu tiên thấp hơn khi node đã đầy",
      "Gán qua `priorityClassName`; giá trị của PriorityClass càng cao càng ưu tiên",
      "Mặc định daemon Pod không được ưu tiên hơn; tác nhân thiết yếu nên dùng `system-node-critical`",
    ],
  },
  "kb-w9-3": {
    a: "Tối đa ba pod chạy cùng lúc. `parallelism` là số pod được phép chạy song song, còn `completions` là số pod phải hoàn thành thành công để Job được coi là xong. Job controller tạo ba pod đầu tiên; mỗi khi một pod hoàn thành, nó tạo ngay pod kế tiếp để giữ đủ ba pod đang chạy, và tiếp tục như vậy cho tới khi đủ số lần thành công. Job kết thúc khi mười pod đã hoàn thành thành công, không phải khi mười pod đã được tạo: với `restartPolicy: Never`, pod thất bại bị đánh dấu thất bại và được thay bằng pod mới, nên tổng số pod có thể nhiều hơn mười; với `OnFailure`, Kubelet khởi động lại container ngay trong pod đó. Job bị coi là thất bại nếu số lần thử lại chạm `backoffLimit`.",
    k: [
      "Tối đa 3 pod chạy song song (`parallelism`)",
      "Job hoàn thành khi 10 pod kết thúc thành công (`completions`)",
      "Pod thất bại không được tính, nên tổng số pod tạo ra có thể lớn hơn 10",
    ],
  },
  "kb-w9-4": {
    a: "Tại phút 30, với `Allow` có hai Job đang chạy: Job của phút 25 (chạy tới phút 33) và Job vừa tạo ở phút 30. Mỗi lần chạy lấn sang chu kỳ sau ba phút, nên số Job đang chạy luân phiên giữa hai và một chứ không tăng mãi, nhưng luôn có lúc hai lần chạy chồng nhau. Với `Forbid` chỉ có một Job: các mốc 5, 15, 25 bị bỏ qua vì Job trước còn hoạt động (controller ghi event `JobAlreadyActive`), nên thực tế tác vụ chạy mười phút một lần, và Job ở phút 30 vừa bắt đầu. Với `Replace` cũng chỉ một Job đang hoạt động, là Job của phút 30, nhưng mỗi Job đều bị xoá ở phút thứ năm để nhường Job mới, nên không lần chạy nào kịp hoàn thành; pod của Job bị thay còn được kết thúc êm, nên trong chốc lát vẫn thấy hai Job cùng tồn tại.",
    k: [
      "`Allow`: 2 Job chồng nhau tại phút 30; số Job luân phiên 2 và 1, không tăng vô hạn vì 8 phút ngắn hơn hai chu kỳ",
      "`Forbid`: tối đa 1 Job; các mốc 5, 15, 25 bị bỏ qua nên thực chất chạy 10 phút một lần",
      "`Replace`: 1 Job đang hoạt động, nhưng mỗi Job bị huỷ sau 5 phút nên không lần nào hoàn thành",
    ],
  },
};
