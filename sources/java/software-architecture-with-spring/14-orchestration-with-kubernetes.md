# Chương 14. Orchestration với Kubernetes

Chương này giới thiệu Kubernetes như một nền tảng container orchestration (điều phối container) mạnh mẽ, mã nguồn mở. Chương mở đầu bằng việc khám phá kiến trúc của một Kubernetes cluster và các component của nó. Chương cũng nêu bật các lợi ích của Kubernetes, như tự động hóa, scalability và độ tin cậy, đồng thời bàn về các hạn chế và đánh giá những kịch bản mà nó hiệu quả nhất.

Chương đi sâu vào việc quản lý container image bằng registry, tạo các Kubernetes manifest và deploy chúng vào một Kubernetes cluster. Bằng cách bao quát những khía cạnh quan trọng này, chương thiết lập một cách tiếp cận toàn diện để tận dụng Kubernetes cho việc deploy và quản lý ứng dụng hiện đại.

Chương này đề cập các nội dung sau:

- Tìm hiểu Kubernetes
- Quản lý container image bằng registry
- Kubernetes manifest là gì?
- Deploy ứng dụng vào Kubernetes

Đến cuối chương, bạn sẽ hiểu vững các khả năng của Kubernetes, cách deploy ứng dụng được container hóa bằng manifest và cách quản lý hiệu quả các deployment này trong môi trường Kubernetes.

## Yêu cầu kỹ thuật

Toàn bộ mã nguồn của chương này có trên GitHub tại **https://github.com/PacktPublishing/Software-Architecture-with-Spring/tree/main/ch14**. Dấu ba chấm trong các khối code cho biết một phần code đã được lược bỏ; code đầy đủ có trên GitHub.

## Tìm hiểu Kubernetes

**Kubernetes**, thường gọi là **K8s** hay **kube**, là một nền tảng mã nguồn mở để container orchestration. Nó tinh gọn và tự động hóa các tác vụ như deploy, quản lý và scale ứng dụng được container hóa, giảm nhu cầu can thiệp thủ công.

Trong tiếng Hy Lạp, *Kubernetes* nghĩa là người cầm lái hay hoa tiêu. Chữ viết tắt *K8s* biểu thị tám chữ cái nằm giữa chữ *K* và chữ *s*. Do Google phát triển, Kubernetes được phát hành dưới dạng dự án mã nguồn mở năm 2014. Nó kết hợp chuyên môn của Google về workload quy mô lớn với đóng góp từ cộng đồng mã nguồn mở. Hãy đi sâu hơn vào Kubernetes để hiểu về Kubernetes cluster.

### Kubernetes cluster là gì?

Một Kubernetes cluster gồm nhiều node, là những máy riêng lẻ cùng làm việc để chạy các ứng dụng được container hóa. Nó tạo nên nền tảng của kiến trúc Kubernetes và hỗ trợ việc quản lý, deploy và scale ứng dụng trong môi trường phân tán. Một cluster có hai component chính: control plane và các worker node. *Hình 14.1* minh họa Kubernetes cluster.

![Hình 14.1. Kubernetes cluster](images/14-orchestration-with-kubernetes/fig-01.jpg)

*Hình 14.1. Kubernetes cluster*

Hãy khám phá các component cấu thành Kubernetes cluster được minh họa trong hình:

- **Control plane**: Control plane đóng vai trò bộ não của cluster. Nó quản lý desired state (trạng thái mong muốn) của hệ thống bằng cách lập lịch workload, quản lý node và giám sát tình trạng của chúng. Nó cũng chịu trách nhiệm bảo đảm số replica chỉ định của ứng dụng đang chạy trên các node và ứng dụng hoạt động đúng như dự định. Control plane gồm các component chính sau:
  - **Cloud controller manager**: `cloud-controller-manager` tích hợp cluster với API của nhà cung cấp cloud và quản lý các tác vụ đặc thù cloud như xóa node, thiết lập route và thao tác load balancer. Nó gộp nhiều control loop vào một process duy nhất, có thể scale ngang để tăng hiệu năng và độ tin cậy, và không được dùng trong môi trường on-premises hay standalone.
  - **Api server**: `kube-api-server` công khai Kubernetes API, xử lý giao tiếp giữa người dùng và cluster.
  - **Controller manager**: `kube-controller-manager` chạy nhiều controller process dưới dạng một binary duy nhất để đơn giản hóa vận hành. Các controller đảm nhiệm những tác vụ cụ thể như giám sát tính sẵn sàng của node, quản lý các tác vụ chạy một lần qua đối tượng `Job`, duy trì liên kết `EndpointSlice` giữa Service và Pod, và tạo Service account mặc định cho namespace mới. Nó bảo đảm cluster ở đúng desired state.
  - **Scheduler**: `kube-scheduler` gán các Pod mới tạo chưa có node vào những node phù hợp. Quyết định của nó xét đến yêu cầu tài nguyên, ràng buộc phần cứng và phần mềm, quy tắc affinity và anti-affinity, data locality, sự can nhiễu giữa các workload và deadline.
  - **etcd**: Đây là một key-value store vững chắc, lưu dữ liệu cấu hình và thông tin trạng thái của Kubernetes cluster, gồm chi tiết về node, Pod, service và các resource khác.
- **Worker node**: Đây là các máy, ảo hoặc vật lý, nơi ứng dụng chạy. Mỗi worker node gồm:
  - **kubelet**: `kubelet` là một service giao tiếp với control plane để nhận chỉ thị. Nó bảo đảm các container chạy đúng như đặc tả bằng cách liên tục giám sát trạng thái của chúng và restart khi cần để duy trì desired state.
  - **kube-proxy**: `kube-proxy` quản lý các network rule để cho phép giao tiếp giữa các Pod. Nó duy trì kết nối mạng bên trong cluster bằng cách xử lý routing, load balancing và chuyển tiếp traffic đến service thích hợp.
  - **Container runtime**: Đây là một component cốt lõi của Kubernetes, quản lý việc thực thi và vòng đời của container. Kubernetes hỗ trợ các container runtime như containerd, CRI-O và các bản hiện thực khác tương thích với **Container Runtime Interface** (**CRI**).

*“DESIRED STATE” NGHĨA LÀ GÌ?*

*Trong Kubernetes, desired state là cấu hình hạ tầng của ứng dụng do người dùng định nghĩa, gồm số replica, cấp phát tài nguyên và các network rule. Kubernetes giám sát hệ thống và sửa mọi sai lệch giữa trạng thái thực tế và desired state để duy trì cluster vận hành đúng.*

Hiểu các component của một Kubernetes cluster là điều thiết yếu để nắm được cách control plane và worker node phối hợp duy trì desired state của các ứng dụng được container hóa. Bây giờ, hãy khám phá kiến trúc mô-đun của Kubernetes, vốn tổ chức các tính năng và component thành những nhóm riêng biệt.

### Phân loại các component của Kubernetes

Kubernetes là một nền tảng container orchestration mạnh mẽ được thiết kế để đơn giản hóa việc deploy, scale và quản lý ứng dụng được container hóa. Kiến trúc mô-đun của nó tổ chức các component thành những nhóm riêng biệt, giúp dễ hiểu và dễ quản lý hơn. Mỗi component được thiết kế để giải quyết những khía cạnh cụ thể của việc quản lý ứng dụng, cho phép Kubernetes xử lý cả các deployment đơn giản lẫn các hệ thống phân tán phức tạp.

Các nhóm chính (component cốt lõi, networking, workload, storage và cấu hình) phối hợp với nhau để tạo nên một giải pháp toàn diện. Cách tổ chức này cho phép ta tập trung vào các tác vụ cụ thể trong khi vẫn khai thác tối đa khả năng của Kubernetes. Dưới đây là tổng quan các component theo nhóm, tạo nên xương sống của Kubernetes:

- **Component cốt lõi**:
  - **Pod**: Đơn vị deploy nhỏ nhất và cơ bản nhất trong Kubernetes, một Pod đại diện cho một instance của một process đang chạy trong cluster. Pod có thể đóng gói một hoặc nhiều container gắn kết chặt chẽ, các storage volume dùng chung và một địa chỉ IP duy nhất để giao tiếp nội bộ. Chúng là nền tảng để scale và điều phối ứng dụng, đồng thời cung cấp một tầng logic để quản lý workload được container hóa.
  - **Namespace**: Đây là các phân vùng logic trong một Kubernetes cluster, cho phép cô lập và tổ chức các resource như Pod, service và deployment. Chúng hữu ích để quản lý các môi trường như development, staging và production, giới hạn tiêu thụ tài nguyên và bảo đảm an ninh qua các policy **role-based access control** (**RBAC**).
  - **Deployment**: Đây là các controller resource dùng để quản lý ứng dụng stateless bằng cách định nghĩa desired state của chúng, chẳng hạn số replica và cấu hình container. Deployment cho phép lập trình viên thực hiện rolling update, bảo đảm không downtime khi nâng cấp ứng dụng, và hỗ trợ rollback về phiên bản trước khi có lỗi. Chúng cũng có khả năng self-healing bằng cách tự động thay thế các Pod bị lỗi.
  - **ReplicaSet**: Các resource này chịu trách nhiệm duy trì một số replica Pod chỉ định để bảo đảm high availability và fault tolerance. ReplicaSet giám sát trạng thái cluster và tự động tạo hoặc hủy Pod cho khớp số replica mong muốn. Tuy thường được Deployment quản lý, chúng cũng có thể dùng độc lập cho các use case đơn giản hơn hoặc ứng dụng legacy.
- **Component networking**:
  - **Service**: Service trong Kubernetes trừu tượng hóa một nhóm Pod, trình bày chúng như một network endpoint duy nhất, ổn định. Cách thiết lập này hỗ trợ giao tiếp liền mạch giữa các component trong Kubernetes cluster. Service tách rời workload khỏi từng instance Pod cụ thể, bảo đảm traffic được định tuyến đúng ngay cả khi Pod được tạo hoặc hủy động. Có nhiều loại service cho giao tiếp nội bộ và bên ngoài linh hoạt, như `ClusterIP`, `NodePort`, `LoadBalancer` và `ExternalName`.
  - **Ingress**: Component này là một API resource chuyên biệt quản lý truy cập HTTP và HTTPS từ bên ngoài vào các Kubernetes Service. Nó cho phép routing nâng cao với các tính năng như rule dựa trên path và host, TLS/SSL termination và load balancing. Ingress đơn giản hóa việc công khai ứng dụng ra internet, đồng thời hỗ trợ cấu hình tùy biến qua annotation, cho phép kiểm soát chi tiết hành vi.
  - **Network Policy**: Chúng thiết lập và thực thi các firewall rule ở mức Pod để điều tiết luồng traffic mạng giữa các Pod và các endpoint bên ngoài. Network Policy định nghĩa traffic được phép dựa trên các tiêu chí như label, namespace và dải IP. Phương pháp này tăng cường bảo mật, giảm thiểu khả năng di chuyển ngang (lateral movement) trong cluster và truy cập trái phép.
  - **Service mesh**: Đây là các networking framework nâng cao, như Istio và Linkerd, hoạt động ở tầng ứng dụng để cung cấp các tính năng như định tuyến traffic, observability và bảo mật. Service mesh đơn giản hóa việc hiện thực các chức năng phức tạp, gồm retry, failover, distributed tracing, service discovery và xác thực mutual TLS. Các tính năng này nâng cao độ tin cậy và khả năng quản lý của kiến trúc microservices.
- **Component workload**:
  - **StatefulSet**: Đây là các workload API object của Kubernetes được thiết kế để quản lý ứng dụng stateful đòi hỏi định danh mạng ổn định và duy nhất, persistent storage và thứ tự deploy nhất quán. StatefulSet bảo đảm mỗi Pod trong tập giữ một định danh và hostname duy nhất, rất lý tưởng cho database, hệ thống phân tán và các workload phụ thuộc state khác.
  - **DaemonSet**: Chúng bảo đảm một Pod chạy trên mọi node hoặc một tập con node trong cluster, thường dùng cho các tác vụ toàn cluster như thu thập log, giám sát hoặc thực thi network policy. DaemonSet tự động thêm hoặc bớt Pod khi node được thêm vào hoặc gỡ đi, bảo đảm dịch vụ nhất quán trên toàn cluster.
- **Jobs/CronJobs**:
  - **Job**: Chúng xử lý các tác vụ chạy một lần, được kỳ vọng kết thúc khi hoàn thành, như xử lý dữ liệu hoặc migration database. Chúng bảo đảm một tác vụ chạy đến khi xong, retry các tác vụ thất bại khi cần.
  - **CronJob**: Chúng lập lịch các tác vụ định kỳ chạy theo khoảng thời gian chỉ định, tương tự cron job truyền thống trên hệ Unix. Chúng hữu ích cho các workload theo chu kỳ như backup, tạo báo cáo hay bảo trì.
- **Autoscaler**:
  - **Horizontal Pod Autoscaler** (**HPA**): Nó điều chỉnh động số replica Pod dựa trên các metric sử dụng tài nguyên như CPU và bộ nhớ hoặc custom metric, bảo đảm ứng dụng xử lý hiệu quả workload biến động.
  - **Vertical Pod Autoscaler** (**VPA**): Nó tối ưu resource request và limit của Pod bằng cách giám sát mức sử dụng theo thời gian và tự động điều chỉnh cấp phát CPU và bộ nhớ để tránh cấp dư (over-provisioning) hoặc dùng không hết.
  - **Custom resource definition** (**CRD**): Bạn có thể cho phép người dùng mở rộng Kubernetes bằng cách định nghĩa các kiểu resource tùy chỉnh cho những use case cụ thể. CRD cho phép lập trình viên tạo và quản lý API resource của riêng mình, tích hợp chức năng tùy chỉnh vào Kubernetes trong khi tận dụng API server và các controller pattern sẵn có của nó.
- **Component storage**:
  - **Persistent volume** (**PV**): Chúng đại diện cho một phần storage được Kubernetes cluster cấp phát. PV trừu tượng hóa phần hiện thực storage bên dưới và hỗ trợ nhiều backend, như local storage, **Network File System** (**NFS**), cloud storage hoặc hệ thống lưu trữ qua mạng.
  - **Persistent volume claim** (**PVC**): Chúng đóng vai trò yêu cầu storage từ ứng dụng. PVC chỉ định dung lượng cần thiết và access mode, như read-write, cùng các tham số khác. Kubernetes bind một PVC với một PV phù hợp, cho Pod truy cập storage liền mạch trong khi tách rời ứng dụng khỏi hạ tầng storage bên dưới.
  - **Storage class**: Chúng định nghĩa các tùy chọn storage khác nhau được cung cấp trong Kubernetes cluster, như SSD, HDD hoặc provisioner cho cloud storage và network storage. Storage class cho phép cấp phát động PV dựa trên các tiêu chí cụ thể, như hiệu năng, policy replication hoặc availability zone. Dùng storage class, quản trị viên có thể đơn giản hóa việc quản lý storage mà vẫn bảo đảm ứng dụng nhận đúng loại storage theo nhu cầu.
- **Cấu hình và Secret**:
  - **ConfigMap**: Chúng cho phép lưu và quản lý dữ liệu không nhạy cảm dưới dạng cặp key-value, có thể dễ dàng inject vào Pod. Chúng tách cấu hình khỏi code ứng dụng, cho phép lập trình viên thay đổi thiết lập (như biến môi trường, tham số dòng lệnh và file cấu hình) mà không cần build lại container image. Cách tiếp cận này tăng tính linh hoạt và nhất quán giữa các môi trường, gồm development, staging và production.
  - **Secret**: Đây là các Kubernetes resource được tạo để lưu an toàn thông tin nhạy cảm, như API key, mật khẩu, token và certificate. Secret mã hóa dữ liệu at rest và kiểm soát truy cập qua policy RBAC. Chúng có thể được inject vào Pod dưới dạng biến môi trường hoặc mount thành file, bảo đảm truy cập thông tin nhạy cảm an toàn và gọn gàng mà không lộ nó trong code ứng dụng hay container image.

Bằng cách phân loại các component của Kubernetes thành các nhóm cốt lõi, networking, workload, storage và cấu hình, ta hiểu rõ hơn kiến trúc mô-đun của nó với tư cách một nền tảng container orchestration đa năng. Bây giờ, hãy bàn về lý do Kubernetes lại thiết yếu.

### Vì sao Kubernetes thiết yếu?

Các microservice của ứng dụng đấu giá trực tuyến của chúng ta hiện dùng Docker Compose để chạy nhiều component, gồm cả database. Tuy Docker Compose là công cụ tuyệt vời để quản lý microservices trong môi trường development hoặc quy mô nhỏ, nó có những hạn chế trong môi trường production, nơi độ tin cậy, scalability và tự động hóa là tối quan trọng. Đây là lúc Kubernetes trở nên thiết yếu, vì nó đáp ứng hiệu quả các nhu cầu này.

Kubernetes là một framework mạnh mẽ để chạy các hệ thống phân tán có khả năng chống chịu. Nó xử lý việc scale, failover và các chiến lược deploy như canary deployment, cho phép bạn tập trung xây ứng dụng thay vì quản lý hạ tầng. Ngoài ra, Kubernetes cung cấp khả năng tự động hóa thiết yếu để duy trì hệ thống ổn định trong môi trường production. Ví dụ, nếu một container crash, Kubernetes phát hiện vấn đề và nhanh chóng thay thế container, bảo đảm uptime liên tục. Việc tự động hóa này loại bỏ gánh nặng can thiệp thủ công và bảo đảm ứng dụng vẫn hoạt động bất chấp sự cố.

Bằng cách đơn giản hóa và tự động hóa việc quản lý container, Kubernetes giúp ta deploy ứng dụng hiệu quả, duy trì high availability và scale liền mạch, khiến nó trở thành lựa chọn lý tưởng cho các hệ thống đạt chuẩn production. Kubernetes cung cấp các tính năng như sau:

- **Service discovery và load balancing**: Kubernetes giúp truy cập container bằng DNS name hoặc địa chỉ IP duy nhất, và phân phối traffic mạng hiệu quả để duy trì ổn định, ngay cả trong lúc nhu cầu cao.
- **Storage orchestration**: Nó tự động mount hệ thống storage bạn chọn, dù là local hay trên cloud.
- **Tự động rollout và rollback**: Tính năng này bảo đảm ứng dụng luôn ở desired state bằng cách tự động hóa quá trình deploy. Nó cũng triển khai cập nhật từng bước hoặc rollback về phiên bản trước nếu phát sinh vấn đề.
- **Tự động tối ưu tài nguyên**: Nó cấp phát tài nguyên hiệu quả bằng cách khớp yêu cầu CPU và bộ nhớ của container với các node sẵn có, tối ưu việc dùng tài nguyên trên toàn cluster.
- **Khả năng self-healing**: Nó restart các container bị lỗi, thay thế container không khỏe và loại bỏ container không phản hồi. Nó cũng bảo đảm container đã sẵn sàng trước khi cho client truy cập.
- **Quản lý Secret và cấu hình**: Tính năng này lưu trữ và quản lý an toàn dữ liệu nhạy cảm như mật khẩu, API key và token. Nó cũng cập nhật cấu hình và Secret mà không cần build lại container image hay để lộ thông tin nhạy cảm.
- **Xử lý batch**: Nó quản lý các batch job và workload **continuous integration** (**CI**), đồng thời xử lý lỗi container một cách trơn tru.
- **Scale ngang (horizontal scaling)**: Nó dễ dàng scale ứng dụng lên hoặc xuống qua lệnh, giao diện người dùng hoặc trigger tự động, như mức sử dụng CPU.
- **Hỗ trợ IPv4/IPv6 dual-stack**: Nó cấp địa chỉ IPv4 và IPv6 cho Pod và service để có networking linh hoạt.
- **Khả năng mở rộng (extensibility)**: Nó cho phép thêm tính năng tùy chỉnh mà không phải sửa mã nguồn Kubernetes.

Kubernetes đã thay đổi cách deploy và quản lý ứng dụng. Nó cung cấp một nền tảng mạnh mẽ, scale được và chống chịu tốt, đáp ứng yêu cầu của các hệ thống đạt chuẩn production. Các tính năng toàn diện của nó, như tự động rollout, self-healing, quản lý Secret và scale ngang, khiến nó thành công cụ không thể thiếu để chạy ứng dụng được container hóa. Bằng cách trừu tượng hóa sự phức tạp của việc quản lý hạ tầng, Kubernetes cho phép ta tập trung vào đổi mới và hiệu quả.

Tuy Kubernetes mang lại lợi ích đáng kể, nó cũng đặt ra thách thức.

### Kubernetes có những hạn chế gì?

Kubernetes có rất nhiều lợi ích nhưng cũng có một số hạn chế phải cân nhắc khi quyết định nó có phải công cụ phù hợp cho dự án của bạn hay không:

- **Đường cong học tập dốc**: Nó đòi hỏi hiểu biết đáng kể về các khái niệm và cấu hình.
- **Độ phức tạp**: Quản lý và debug các cluster quy mô lớn có thể rất khó.
- **Overhead**: Nó có overhead về tài nguyên và chi phí đối với các ứng dụng nhỏ.

Tuy Kubernetes cung cấp một nền tảng vững chắc để quản lý ứng dụng được container hóa, những hạn chế này khiến nó kém lý tưởng cho một số use case. Các thách thức này nhấn mạnh tầm quan trọng của việc đánh giá kỹ xem Kubernetes có phù hợp với nhu cầu dự án của bạn hay không.

### Phân tích khi nào nên và không nên dùng Kubernetes

Hãy dùng Kubernetes khi ứng dụng của bạn đòi hỏi high availability và scalability để xử lý hiệu quả workload biến động. Nó đặc biệt phù hợp để quản lý kiến trúc microservices, nhất là những hệ thống có nhu cầu networking phức tạp. Ngoài ra, Kubernetes có lợi trong môi trường mà tự động hóa deployment và rollback là khía cạnh then chốt của quy trình phát triển và vận hành.

Mặt khác, hãy tránh dùng Kubernetes cho các ứng dụng đơn giản ít cần scale, vì độ phức tạp có thể lớn hơn lợi ích. Nó có thể không lý tưởng cho các team nhỏ thiếu chuyên môn để quản lý và bảo trì Kubernetes hiệu quả.

Với nền tảng này, bước tiếp theo trong workflow Kubernetes là quản lý container image bằng registry, điều thiết yếu để deployment trơn tru và hiệu quả. Tiếp theo hãy bàn về cách quản lý container image.

## Quản lý container image bằng registry

Image registry là một dịch vụ tập trung để lưu trữ, quản lý và phân phối container image. Nó đóng vai trò kho chứa, nơi lập trình viên có thể push container image sau khi build và pull các image này khi deploy ứng dụng ở các môi trường khác nhau. Image registry là thiết yếu trong các workflow dùng container vì chúng đơn giản hóa việc chia sẻ, đánh phiên bản và deploy container image. Có ba loại image registry: public, private và self-hosted:

- **Public registry**: Được truy cập rộng rãi và chứa nhiều loại container image. Chúng lý tưởng để chia sẻ các image thông dụng hoặc truy cập tài nguyên do cộng đồng đóng góp. Các registry cung cấp public repository gồm Docker Hub, nổi tiếng với bộ sưu tập phong phú các image chính thức và cộng đồng; Quay.io, hỗ trợ repository public và private kèm bảo mật và phân tích nâng cao; và GitHub Container Registry, tích hợp với GitHub để quản lý và chia sẻ image gắn với dự án.
- **Private registry**: Được thiết kế để dùng trong nội bộ tổ chức hoặc dự án cụ thể, các registry này cung cấp bảo mật tốt hơn, hạn chế truy cập và kiểm soát container image chặt chẽ hơn. Các registry cung cấp private repository gồm Docker Hub, hỗ trợ private repository giới hạn truy cập cho những người cộng tác cụ thể; Amazon **Elastic Container Registry** (**ECR**), một lựa chọn trên cloud tích hợp với các dịch vụ AWS; và Harbor, registry mã nguồn mở có tính năng quét lỗ hổng nâng cao và ký image.
- **Self-hosted registry**: Cho phép ta tự host và quản lý registry, kiểm soát hoàn toàn hạ tầng và policy. Docker Registry là lựa chọn mã nguồn mở, nhẹ để lưu private image, còn Harbor cung cấp deployment self-hosted với các tính năng nâng cao như kiểm soát truy cập và quét lỗ hổng.

Image registry tinh gọn workflow container bằng cách tập trung việc lưu trữ và phân phối image, trở thành thành phần thiết yếu cho CI/CD pipeline, deployment production và quản lý image an toàn. Chọn registry phù hợp phụ thuộc vào scalability, yêu cầu tích hợp và nhu cầu bảo mật.

Giờ ta đã hiểu vai trò và các loại image registry, hãy tìm hiểu cách tạo container image và push chúng lên registry của Docker Hub.

### Tạo và push image lên Docker Hub

Hãy tạo và push các image lên registry Docker Hub. Chúng ta sẽ dùng authentication services để phác họa quy trình. Sau khi build xong, image sẽ được gắn tag và push lên Docker Hub, sẵn sàng để deploy ở bất kỳ môi trường nào. Để tiến hành, bạn cần tạo tài khoản tại [**https://hub.docker.com**](https://hub.docker.com/).

*CẢNH BÁO*

*Khi thực thi các lệnh, hãy thay username Docker Hub* `wxesquevixos` *bằng username của bạn.*

Làm theo các bước sau để tạo và push image:

1. Cần có Dockerfile để tạo image. Dockerfile nằm ở thư mục gốc của ứng dụng. Chi tiết cách viết Dockerfile sẽ không trình bày ở đây vì đã được bàn kỹ trong ***Chương 6***, *Kiến trúc Microservices*.
2. Mở Terminal và chuyển đến thư mục dự án `authentication-services` tại `ch14/authentication`. Sau đó, chạy lệnh sau và nhập thông tin đăng nhập Docker Hub để đăng nhập:

```bash
docker login
```

3. Sau khi đăng nhập, hãy tiến hành build image của authentication services. Chạy lệnh sau:

```bash
docker build --platform linux/amd64,linux/arm64 -t wxesquevixos/authentication-services:latest .
```

4. Bây giờ, ta cần push image của ứng dụng lên Docker Hub. Chạy lệnh sau:

```bash
docker push wxesquevixos/authentication-services:latest
```

Sau khi upload image của ứng dụng, bạn có thể xem nó bằng cách vào tài khoản Docker Hub tại **https://hub.docker.com/repositories**, như minh họa trong *Hình 14.2*.

![Hình 14.2. Repository Docker Hub chứa image của ứng dụng](images/14-orchestration-with-kubernetes/fig-02.jpg)

*Hình 14.2. Repository Docker Hub chứa image của ứng dụng*

Image của ứng dụng đã được upload thành công lên Docker Hub, sẵn sàng để pull và deploy trong bất kỳ môi trường Kubernetes nào.

Bây giờ, chúng ta sẽ tạo các Kubernetes manifest cần thiết để deploy ứng dụng, gồm cấu hình cho các resource Deployment, Service và Ingress.

## Kubernetes manifest là gì?

Kubernetes manifest là các file cấu hình viết bằng định dạng YAML hoặc JSON, định nghĩa desired state của một Kubernetes resource. Chúng là bản thiết kế để cấu hình và vận hành ứng dụng, service và các component khác. Nhờ cho phép cấu hình khai báo (declarative), manifest giúp ta đặc tả desired state của hệ thống, còn Kubernetes tự động quản lý và sửa mọi sai lệch để duy trì trạng thái đó. Khác với cách tiếp cận imperative vốn đòi hỏi lệnh trực tiếp để sửa resource, manifest khai báo giúp deployment dễ dự đoán và lặp lại được hơn, đem lại tính nhất quán giữa các môi trường. Manifest tạo điều kiện cho tự động hóa, tích hợp trơn tru với CI/CD pipeline và các công cụ khác để tinh gọn workflow.

Kubernetes manifest có thể định nghĩa nhiều kiểu resource theo nhu cầu cụ thể của ứng dụng hoặc cluster. Các kiểu resource phổ biến gồm Pod, Deployment, Service, Ingress, ConfigMap, Secret, PVC, Job, CronJob và CRD.

Kubernetes manifest là nền tảng để quản lý và deploy ứng dụng trong một Kubernetes cluster.

Khi đã hiểu mục đích và tầm quan trọng của Kubernetes manifest, ta sẵn sàng tạo các manifest cần thiết để deploy ứng dụng.

### Soạn manifest cho ứng dụng

Bây giờ, chúng ta sẽ soạn các Kubernetes manifest cần thiết để deploy authentication services và các component liên quan. Các manifest này then chốt để định nghĩa cách ứng dụng được deploy, công khai và tương tác với resource bên ngoài. Cụ thể, ta sẽ trình bày các manifest sau: `Deployment`, `Service` và `Ingress`, có trong thư mục `ch14/kubernetes`. Hãy bắt đầu với manifest `Deployment`.

#### Manifest Deployment

Deployment định nghĩa desired state của authentication service, gồm đặc tả container, số replica và cấu hình tài nguyên.

Đoạn cấu hình sau của file `authentication-services-deployment.yml` là manifest `Deployment` cho authentication services:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: authentication-services
  labels:
    app: authentication-services
spec:
  replicas: 2
  selector:
    matchLabels:
      app: authentication-services
  template:
    metadata:
      labels:
        app: authentication-services
    spec:
      containers:
        - name: authentication-services
          image: wxesquevixos/authentication-services:latest
          ports:
            - containerPort: 8080
          env:
            - name: MONGODB_URL
              value: "mongodb://auction_app:auction123@192.168.100.89:27017/autentication_db?authSource=admin"
            - name: USER-SERVICES
              value: "http://user-services.default.svc.cluster.local"
```

Trường `kind` cho biết đây là resource `Deployment` và trường `metadata.name` đặt tên nó là `authentication-services`. Trường `metadata.labels` phân loại nó bằng label `app:authentication-services`.

`spec.replicas` định nghĩa số lượng Pod; trong trường hợp này, hai replica sẽ được tạo.

`spec.selector.matchLabels` bảo đảm `Deployment` quản lý các Pod có label `app:authentication-services`.

`template.metadata.labels` gán label `app:authentication-services` cho các Pod.

`template.spec.containers` định nghĩa cấu hình container, trong đó `name` của container là `authentication-services`, còn image chỉ định Docker image. Ở đây, nó sẽ pull image `wxesquevixos/authentication-services:latest` mà ta đã push lên Docker Hub.

`ports.containerPort` khai báo cổng `8080` trong container.

`env` định nghĩa các biến môi trường, trong đó `MONGODB_URL` chỉ định connection string tới database MongoDB bên ngoài, còn `USER-SERVICES` chỉ định URL của endpoint `user-services` bên trong cluster.

URL http://user-services.default.svc.cluster.local là fully qualified domain name của một Kubernetes Service trong cluster. Ý nghĩa từng phần như sau:

- `user-services`: Tên của Service
- `default`: Namespace nơi Service được deploy, ở đây là namespace default
- `svc`: Cho biết đây là resource `Service`
- `cluster.local`: DNS domain mặc định của Kubernetes cluster

URL này cho phép các Pod trong cluster giao tiếp với Service `user-services` trong namespace default.

*CẢNH BÁO*

*Các biến môi trường nhạy cảm phải được lưu trong manifest* `Secret` *để tăng bảo mật và tránh bị lộ. Trong ví dụ này, ta vẫn để chúng trong manifest* `Deployment`.

Sau khi tạo và hiểu manifest `Deployment`, hãy tạo manifest `Service`.

#### Manifest Service

Service cung cấp networking ổn định cho Deployment và cho phép các component khác trong cluster giao tiếp với nó bằng tên, trừu tượng hóa IP của các Pod bên dưới.

Đoạn cấu hình sau là manifest `Service` trong file `authentication-services-deployment.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: authentication-services
spec:
  selector:
    app: authentication-services
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8080
  type: ClusterIP
```

Trường `kind` cho biết resource định nghĩa trong manifest là một Service.

`spec.selector` định tuyến traffic tới các Pod có label `app: authentication-services`.

`spec.ports` ánh xạ các cổng của Service. Protocol chỉ định dùng TCP để giao tiếp. Nó công khai cổng `80` cho Service, và `targetPort` chuyển tiếp traffic tới cổng `8080` trong container.

`type` đặt kiểu Service là `ClusterIP`, khiến nó chỉ truy cập được bên trong cluster qua DNS name `authentication-services.default.svc.cluster.local`.

Bây giờ, hãy tạo manifest `Ingress` để định tuyến traffic HTTP và HTTPS từ bên ngoài.

#### Manifest Ingress

Ingress quản lý truy cập HTTP và HTTPS từ bên ngoài vào các service trong cluster, cho phép routing dựa trên URL, hostname và SSL termination.

Đoạn cấu hình sau là manifest `Ingress` trong file `authentication-services-ingress.yml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: authentication-services-ingress
  annotations:
    nginx.ingress.kubernetes.io/enable-cors: "true"
    nginx.ingress.kubernetes.io/cors-allow-origin: "*"
    nginx.ingress.kubernetes.io/cors-allow-methods: "GET, POST, PUT, DELETE, OPTIONS"
    nginx.ingress.kubernetes.io/cors-allow-headers: "Authorization, Content-Type"
spec:
  ingressClassName: nginx
  rules:
    - host: authentication-services.com
      http:
        paths:
          - path: /v1/api/auth
            pathType: Prefix
            backend:
              service:
                name: authentication-services
                port:
                  number: 80
```

Trường `kind` cho biết đây là resource `Ingress` và `metadata.name` đặt tên cho nó.

Trường `annotations` cấu hình NGINX Ingress với các thiết lập CORS để cho phép request cross-origin và chỉ định origin, method và header được phép.

`spec.ingressClassName` chỉ định Ingress controller, ở đây là NGINX. Trường `rules` định nghĩa các quy tắc routing, trong đó trường `host` dùng để định tuyến traffic cho `authentication-services.com`. Ngoài ra, trường `paths` chuyển các request khớp `/v1/api/auth` tới Service `authentication-services` trên cổng `80`.

Vì ta sẽ dùng MongoDB như một resource bên ngoài Kubernetes, ta sẽ tạo một manifest `Service` để authentication services truy cập được nó.

#### Manifest Service bên ngoài cho MongoDB

Chạy database bên ngoài Kubernetes giúp tối ưu tài nguyên, đơn giản hóa backup và phục hồi với các công cụ như Amazon RDS hay MongoDB Atlas, và tránh overhead của Kubernetes cho StatefulSet và việc scale. Nó còn tăng cường bảo mật nhờ private network và firewall, cải thiện độ tin cậy với các cấu hình đã được kiểm chứng, và hỗ trợ môi trường production quy mô lớn.

Chúng ta sẽ giữ MongoDB và PostgreSQL bên ngoài Kubernetes để tận dụng các lợi ích này.

Đoạn cấu hình sau là một Service cung cấp quyền truy cập tới resource bên ngoài:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: mongodb-service
spec:
  type: ExternalName
  externalName: 192.168.100.89
  ports:
    - port: 27017
      targetPort: 27017
```

Trường `kind` cho biết đây là resource `Service`, và `metadata.name` đặt tên nó là `mongodb-service`.

`spec.type` định nghĩa kiểu `Service` là `ExternalName`, cho phép nó kết nối tới một resource bên ngoài.

`externalName` chỉ định địa chỉ IP của database MongoDB bên ngoài.

Trường `ports` ánh xạ cổng `27017` cho giao tiếp MongoDB.

Vì MongoDB được dùng như một resource bên ngoài Kubernetes, manifest `Service` này cho phép authentication services truy cập nó.

Bằng việc soạn các manifest `Deployment`, `Service`, `Ingress` và `Service` bên ngoài, ta đã định nghĩa các component thiết yếu để deploy và quản lý authentication service cùng các dependency của nó trong Kubernetes. Các manifest này thiết lập cấu hình, networking và kết nối bên ngoài cần thiết cho việc tích hợp trơn tru và scalability.

Manifest đã sẵn sàng, bước tiếp theo là deploy các resource này vào Kubernetes cluster để đưa authentication service và các component liên quan vào hoạt động. Hãy chuyển sang deploy các resource này trong Kubernetes.

## Deploy ứng dụng vào Kubernetes

Giờ ta đã hoàn tất các bước container hóa ứng dụng bằng Dockerfile, push image lên container registry Docker Hub, cũng như tạo các manifest Kubernetes `Deployment`, `Service` và `Ingress` cần thiết, ta sẵn sàng bước sang giai đoạn tiếp theo.

Trong giai đoạn này, ta sẽ refactor ứng dụng, cài minikube để tạo một Kubernetes cluster cục bộ, deploy các manifest đã chuẩn bị và test ứng dụng để bảo đảm nó chạy đúng như mong đợi. Hãy refactor ứng dụng và hiểu vì sao cần thêm bước này.

### Refactor ứng dụng

Để đơn giản, ta sẽ tập trung vào authentication services API để minh họa quy trình deploy một ứng dụng trong Kubernetes, gỡ bỏ các dependency của Spring Cloud để thay bằng các tính năng Kubernetes-native như service discovery và định tuyến traffic.

Bây giờ hãy refactor authentication services:

*CÁC PATTERN SPRING CLOUD VÀ KUBERNETES*

*Để giữ các pattern Spring Cloud quen thuộc mà vẫn tích hợp với các resource của Kubernetes, ta có thể dùng Spring Cloud Kubernetes. Nó cho phép ứng dụng Spring Boot tích hợp trơn tru với hệ sinh thái Kubernetes bằng cách ánh xạ các khái niệm như service discovery và externalized configuration sang các resource Kubernetes-native như Service, ConfigMap và Secret. Để tìm hiểu thêm, hãy truy cập:* **https://spring.io/projects/spring-cloud-kubernetes**.

1. Gỡ các dependency sau khỏi file `pom.xml`: `spring-cloud-starter-netflix-eureka-client`, `spring-cloud-starter-loadbalancer` và `spring-cloud-starter-config`.
2. Vì đã bỏ configuration services, ta phải thêm lại các property của authentication services vào file `application.properties`. Property `user-services.url` được thêm vào để định nghĩa placeholder `USER-SERVICES`, mà Kubernetes sẽ inject địa chỉ của user services vào qua một biến môi trường:

```properties
user-services.url=${USER-SERVICES}
```

3. Trong class `BeansConfiguration`, refactor method `restClient` như đoạn code sau. Nó bỏ annotation `@LoadBalanced` và class `CustomLoadBalancerInterceptor`:

```java
@Bean
public RestClient restClient() {
  return RestClient.create();
}
```

4. Trong class `UserRestApi`, ta thêm biến `userServiceUrl` để lấy giá trị từ biến môi trường được định nghĩa bởi property `user-services.url`:

```java
@Service
public class UserRestApi implements UserRepository {
  @Value("${user-services.url}")
  private String userServiceUrl;
  private final RestClient restClient;
  public List<String> getRolesByUsername(String
    username) {
    RoleResponse result = restClient.get()
      .uri(userServiceUrl + "/v1/users/" + username +
          "/roles")
      .retrieve()
…
```

Các thay đổi này tinh gọn ứng dụng nhờ tận dụng các tính năng Kubernetes-native. Bây giờ, hãy thiết lập minikube.

### Thiết lập minikube

minikube là một bản hiện thực Kubernetes nhẹ, được thiết kế riêng cho phát triển và test cục bộ. Nó tạo một Kubernetes cluster một node trên máy cục bộ, cho phép lập trình viên thử nghiệm các tính năng Kubernetes, deploy ứng dụng và test cấu hình trong môi trường có kiểm soát. minikube lý tưởng cho lập trình viên vì nó hỗ trợ Ingress, DNS và các tính năng storage. Nó mô phỏng sát một Kubernetes cluster hoàn chỉnh mà vẫn tiết kiệm tài nguyên và dễ thiết lập.

*CÀI ĐẶT MINIKUBE*

*Hãy làm theo hướng dẫn tại* **https://minikube.sigs.k8s.io/docs/start** *để cài minikube. Ở đó bạn cũng sẽ tìm thấy tài liệu phong phú về minikube.*

1. Sau khi cài minikube, ta có thể khởi động nó. Mở Terminal và chạy lệnh sau. *Hình 14.3* là ảnh chụp terminal khi minikube đang chạy:

```bash
minikube start
```

![Hình 14.3. minikube đã khởi động](images/14-orchestration-with-kubernetes/fig-03.jpg)

*Hình 14.3. minikube đã khởi động*

2. minikube cung cấp một dashboard, nơi ta xem được tất cả các component Kubernetes đã bàn ở trên. Để truy cập dashboard, chạy lệnh sau. *Hình 14.4* là ảnh chụp dashboard:

```bash
minikube dashboard
```

![Hình 14.4. Dashboard của minikube](images/14-orchestration-with-kubernetes/fig-04.jpg)

*Hình 14.4. Dashboard của minikube*

3. Chạy lệnh sau trong một terminal khác để khởi động minikube tunnel. Bước này rất quan trọng để công khai các service `LoadBalancer`, bằng cách tạo một network tunnel định tuyến traffic từ máy host vào cluster. Nó cũng giúp truy cập service từ bên ngoài và mô phỏng hành vi production:

```bash
minikube tunnel
```

Khi đã thiết lập minikube, hãy khám phá các lệnh Kubernetes thiết yếu để deploy và quản lý ứng dụng tốt hơn.

#### Giới thiệu các lệnh kubectl thiết yếu

Các lệnh `kubectl` thiết yếu rất quan trọng để quản lý hiệu quả các resource Kubernetes. Chúng cho phép thực hiện các tác vụ như apply manifest, quản lý Pod và service, scale deployment và troubleshooting. Bảng sau nêu các lệnh hữu ích nhất, đóng vai trò bộ công cụ nền tảng để deploy và bảo trì ứng dụng trong Kubernetes cluster.

**Bảng 14.1. Các lệnh Kubernetes thiết yếu**

| **Lệnh** | **Mô tả** |
|---|---|
| `kubectl get <resource>` | Liệt kê các resource thuộc kiểu chỉ định trong cluster, như Pod, service hay deployment |
| `kubectl apply -f <file\|directory>` | Deploy hoặc cập nhật các resource được định nghĩa trong file manifest hoặc thư mục |
| `kubectl delete -f <file\|directory>` | Xóa các resource được định nghĩa trong file manifest hoặc thư mục |
| `kubectl describe <resource> <name>` | Hiển thị thông tin chi tiết về một resource cụ thể |
| `kubectl logs <pod-name>` | Lấy log của một Pod cụ thể để debug |
| `kubectl exec -it <pod-name> -- <command>` | Chạy một lệnh bên trong Pod đang chạy, chẳng hạn mở shell |

Khi minikube đã được thiết lập và các lệnh Kubernetes thiết yếu đã được giới thiệu, ta có đủ công cụ nền tảng để làm việc với Kubernetes cluster. Hãy deploy ứng dụng lên Kubernetes.

### Deploy ứng dụng trong Kubernetes

Cài đặt authentication service trong Kubernetes bao gồm việc deploy các resource của nó bằng những file manifest định nghĩa cách ứng dụng vận hành trong cluster. Quy trình này gồm tạo một Deployment để quản lý Pod, một Service để cho phép giao tiếp nội bộ và một Ingress để cho phép truy cập từ bên ngoài.

*CẢNH BÁO*

*Thư mục* `ch14/kubernetes` *trên GitHub chứa manifest cho PostgreSQL, user services và product services. Bạn có thể deploy chúng theo cùng quy trình đã nêu cho MongoDB và authentication services.*

Hãy thực hiện các bước sau để deploy thành công authentication service trong Kubernetes:

1. Để thiết lập MongoDB và PostgreSQL, mở terminal, chuyển đến thư mục `ch14/docker-resources/` và chạy lệnh sau:

```bash
docker-compose up -d
```

2. Để cài Ingress controller, chạy lệnh sau trong terminal. Ingress controller của Kubernetes điều hướng traffic HTTP/HTTPS bên ngoài tới các service trong cluster dựa trên rule của resource `Ingress`. Chúng đóng vai trò reverse proxy, load balancer, và hỗ trợ các công cụ như NGINX và Traefik. Các `Ingress` class liên kết resource với controller cụ thể, bảo đảm quản lý traffic linh hoạt và scale được:

```bash
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/controller-v1.11.3/deploy/static/provider/cloud/deploy.yaml
```

3. Quay lại terminal nơi bạn khởi động minikube tunnel, nhập mật khẩu máy nếu được hỏi rồi nhấn Enter.
4. Mở một terminal khác và chạy lệnh sau để tìm địa chỉ IP của bạn:

```bash
ifconfig | grep "inet " | grep -v 127.0.0.1 | awk '{print $2}'
```

5. Chuyển đến thư mục `ch14/kubernetes/databases` và mở file `mongodb-external-service.yaml`. Thay IP `192.168.100.89` bằng địa chỉ IP bạn lấy được ở bước 3.
6. Chạy lệnh sau để deploy Service vào Kubernetes, giúp các ứng dụng trong Kubernetes truy cập được MongoDB:

```bash
kubectl apply -f mongodb-external-service.yaml
```

7. Chạy lệnh sau để kiểm tra các service đã được deploy, như trong *Hình 14.5*. `mongodb-service` kiểu `ExternalName` ánh xạ tới địa chỉ IP bên ngoài `192.168.100.89` trên cổng `27017/TCP`:

```bash
kubectl get service
```

![Hình 14.5. Service MongoDB đã được deploy](images/14-orchestration-with-kubernetes/fig-05.jpg)

*Hình 14.5. Service MongoDB đã được deploy*

8. Chuyển đến thư mục `ch14/kubernetes/authentication` và mở file `authentication-services-deployment`. Thay IP `192.168.100.89` bằng địa chỉ IP bạn lấy được ở bước 3.
9. Chạy lệnh sau để deploy authentication service bằng manifest `Deployment` của nó:

```bash
kubectl apply -f authentication-services-deployment.yaml
```

10. Chạy lệnh sau để apply manifest `Service` cho authentication service:

```bash
kubectl apply -f authentication-services-service.yaml
```

11. Chạy lệnh sau để apply manifest `Service` cho authentication service:

```bash
kubectl apply -f authentication-services-ingress.yaml
```

12. Quay lại terminal nơi bạn khởi động minikube tunnel, nhập mật khẩu máy nếu được hỏi rồi nhấn Enter.
13. Ứng dụng đã được deploy lên Kubernetes, và ta cần cấu hình hệ thống cục bộ để phân giải DNS bằng cách thêm entry vào file `/etc/hosts`. Thêm dòng sau vào đó:

```text
127.0.0.1  authentication-services.com
```

Ứng dụng và các dependency của nó đã được deploy thành công lên Kubernetes, và authentication service giờ đã hoạt động đầy đủ trong cluster. Ta đã bảo đảm một deployment scale được và đáng tin cậy bằng cách tận dụng các tính năng mạnh mẽ của Kubernetes, như Ingress controller cho truy cập từ bên ngoài và Service cho giao tiếp nội bộ.

Bây giờ, hãy test ứng dụng để xác minh mọi component hoạt động đúng mong đợi và authentication service truy cập được cả từ bên trong lẫn bên ngoài.

### Test ứng dụng

Ta sẽ yêu cầu một token từ authentication service để test ứng dụng đã deploy trong Kubernetes. Việc này xác nhận service được deploy đúng, truy cập được và hoạt động như mong đợi:

1. Chuyển đến thư mục `ch14/postman` và import file `ch14.postman_collection.json` vào Postman.
2. Để lấy token, gửi request tới **http://authentication-services.com/v1/api/auth**. *Hình 14.6* minh họa một request lấy token gửi tới authentication service.

![Hình 14.6. Request lấy token gửi tới authentication services](images/14-orchestration-with-kubernetes/fig-06.jpg)

*Hình 14.6. Request lấy token gửi tới authentication services*

Việc deploy và test authentication service trong Kubernetes đã hoàn tất thành công. Bằng cách tận dụng các tính năng Kubernetes-native và tuân theo best practice, ta đã bảo đảm một thiết lập scale được, đáng tin cậy và sẵn sàng cho production. Kết quả test xác nhận authentication service hoạt động đúng mong đợi, tạo nền tảng vững chắc để phát triển thêm và tích hợp với các service khác trong cluster.

## Tóm tắt

Chương này đã khám phá sâu Kubernetes với tư cách một nền tảng container orchestration, nêu bật khả năng tinh gọn việc deploy, quản lý và scale ứng dụng. Bạn đã được giới thiệu kiến trúc Kubernetes, gồm control plane và worker node, và hiểu rõ vai trò của nó trong việc quản lý hệ thống phân tán và duy trì desired state của ứng dụng.

Chương cũng trình bày các tính năng thiết yếu của Kubernetes như service discovery, load balancing, tự động rollout, self-healing và scale ngang, cho thấy lợi ích của chúng đối với hệ thống đạt chuẩn production. Ngoài ra, chương xem xét việc quản lý container image bằng registry, soạn Kubernetes manifest và deploy authentication services vào minikube cho thiết lập Kubernetes cục bộ.

Chương này kết hợp các khái niệm nền tảng với ứng dụng thực tế, trang bị cho bạn kiến thức để dùng Kubernetes deploy những ứng dụng được container hóa scale được, đáng tin cậy và hiệu quả.

Trong ***Chương 15***, *Continuous Integration và Continuous Deployment*, chúng ta sẽ khám phá những điều căn bản về CI/CD, xem xét các khái niệm và nguyên tắc chính, và có trải nghiệm thực hành thiết lập, tự động hóa một CI/CD pipeline bằng Jenkins.

## Câu hỏi

1. Kubernetes là gì và vì sao nó quan trọng?
2. Các component chính của một Kubernetes cluster là gì?
3. Kubernetes manifest là gì và được dùng để làm gì?
4. Mục đích của manifest `Deployment` trong Kubernetes là gì?
5. Manifest `Service` hoạt động thế nào trong Kubernetes?
6. Chức năng của manifest `Ingress` trong Kubernetes là gì?
