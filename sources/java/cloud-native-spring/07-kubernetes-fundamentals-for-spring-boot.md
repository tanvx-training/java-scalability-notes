# Chương 7. Kiến thức nền tảng Kubernetes cho Spring Boot

Chương này gồm các nội dung

- Chuyển từ Docker sang Kubernetes
- Deploy ứng dụng Spring Boot trên Kubernetes
- Hiểu service discovery và load balancing
- Xây dựng ứng dụng scalable và disposable
- Thiết lập workflow phát triển Kubernetes cục bộ
- Kiểm tra hợp lệ Kubernetes manifest bằng GitHub Actions

Ở chương trước, bạn đã tìm hiểu về Docker và các đặc điểm chính của image và container. Với Buildpacks và Spring Boot, bạn có thể build một image sẵn sàng cho production chỉ bằng một lệnh, thậm chí không cần tự viết Dockerfile hay cài thêm công cụ. Với Docker Compose, bạn có thể điều khiển đồng thời nhiều ứng dụng, điều này tiện cho các kiến trúc như microservices. Nhưng nếu một container ngừng hoạt động thì sao? Nếu máy đang chạy các container của bạn (Docker host) bị crash thì sao? Nếu bạn muốn scale ứng dụng thì sao? Chương này sẽ đưa Kubernetes vào workflow của bạn để giải quyết những vấn đề mà một mình Docker không làm được.

Là một lập trình viên, việc cấu hình và quản lý cluster Kubernetes không phải nhiệm vụ của bạn. Có lẽ bạn sẽ dùng một managed service của cloud provider như Amazon, Microsoft hay Google, hoặc một service được một team chuyên trách trong tổ chức (thường gọi là *platform team*) quản lý on premises. Trước mắt, bạn sẽ dùng một cluster Kubernetes cục bộ được provision bằng *minikube*. Ở phần sau của sách, bạn sẽ dùng managed Kubernetes service của một cloud provider.

Trong công việc hằng ngày của lập trình viên, chúng ta không muốn tốn quá nhiều thời gian vào các mối quan tâm về hạ tầng, nhưng nắm được những điều cơ bản là rất quan trọng. Kubernetes đã trở thành công cụ orchestration tiêu chuẩn trên thực tế và là ngôn ngữ chung khi nói về containerized deployment. Các nhà cung cấp cloud đã và đang xây dựng platform trên nền Kubernetes để mang lại trải nghiệm tốt hơn cho lập trình viên. Một khi đã biết Kubernetes hoạt động ra sao, việc dùng các platform đó sẽ rất dễ dàng, vì bạn đã quen với ngôn ngữ và các abstraction.

Chương này sẽ dẫn bạn qua các tính năng chính của Kubernetes và hướng dẫn bạn tạo, quản lý Pod, Deployment và Service cho ứng dụng Spring Boot. Trên đường đi, bạn sẽ bật graceful shutdown cho ứng dụng, học cách scale chúng, và học cách dùng các tính năng service discovery và load balancing do Kubernetes cung cấp. Bạn cũng sẽ học cách tự động hóa workflow phát triển cục bộ bằng Tilt, trực quan hóa workload bằng Octant và kiểm tra hợp lệ các Kubernetes manifest.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong thư mục Chapter07/07-begin và Chapter07/07-end, chứa trạng thái đầu và cuối của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 7.1 Chuyển từ Docker sang Kubernetes

Với Docker Compose, bạn có thể quản lý việc deploy nhiều container cùng lúc, kể cả cấu hình network và storage. Cách này cực kỳ mạnh, nhưng bị giới hạn trong một máy.

Khi dùng Docker CLI và Docker Compose, tương tác diễn ra với một Docker daemon duy nhất quản lý các tài nguyên Docker trên một máy, gọi là Docker host. Hơn nữa, không thể scale một container. Tất cả những điều này trở thành hạn chế khi hệ thống của bạn cần các thuộc tính cloud native như scalability và resilience. Hình 7.1 cho thấy khi dùng Docker, bạn nhắm tới một máy duy nhất.

![Hình 7.1. Docker client tương tác với Docker daemon chỉ quản lý được tài nguyên trên máy cài nó](images/07-kubernetes-fundamentals-for-spring-boot/fig-01.png)

*Hình 7.1. Docker client tương tác với một Docker daemon chỉ có thể quản lý tài nguyên trên máy nơi nó được cài đặt, gọi là Docker host. Ứng dụng được deploy dưới dạng container lên Docker host.*

Bạn đã biết ở Chương 2 rằng góc nhìn của chúng ta thay đổi khi chuyển từ container runtime như Docker sang orchestration platform như Kubernetes. Với Docker, ta deploy container lên một máy riêng lẻ. Với Kubernetes, ta deploy container lên một cluster gồm nhiều máy, nhờ đó có được scalability và resilience.

Các Kubernetes client dùng API để tương tác với Kubernetes Control Plane, thành phần chịu trách nhiệm tạo và quản lý các object trong cluster Kubernetes. Trong kịch bản mới này, ta vẫn gửi lệnh đến một thực thể duy nhất, nhưng nó tác động lên nhiều máy thay vì chỉ một. Hình 7.2 thể hiện hạ tầng logic khi ta dùng Kubernetes.

![Hình 7.2. Kubernetes client tương tác với Control Plane quản lý ứng dụng container trong cluster](images/07-kubernetes-fundamentals-for-spring-boot/fig-02.png)

*Hình 7.2. Kubernetes client tương tác với Control Plane, thành phần quản lý các ứng dụng container hóa trong một cluster gồm một hoặc nhiều node. Ứng dụng được deploy dưới dạng Pod lên các node của cluster.*

Đây là các thành phần chính trong hình 7.2:

- *Cluster*: Một tập hợp các node chạy ứng dụng container hóa. Nó chứa Control Plane và gồm một hoặc nhiều worker node.
- *Control Plane*: Thành phần của cluster cung cấp API và interface để định nghĩa, deploy và quản lý vòng đời của Pod. Nó gồm tất cả thành phần thiết yếu hiện thực các tính năng điển hình của một orchestrator, như quản lý cluster, scheduling và health monitoring.
- *Worker node*: Máy vật lý hoặc máy ảo cung cấp năng lực như CPU, bộ nhớ, network và storage để container có thể chạy và kết nối vào network.
- *Pod*: Đơn vị deploy nhỏ nhất, bọc một application container.

Giờ bạn đã hiểu rõ hạ tầng Kubernetes, hãy xem cách tạo và quản lý một cluster Kubernetes trên máy cục bộ.

#### 7.1.1 Làm việc với cluster Kubernetes cục bộ

Ở Chương 2, chúng ta đã làm việc với *minikube* ([https://minikube.sigs.k8s.io](https://minikube.sigs.k8s.io/)), một công cụ để chạy cluster Kubernetes trên môi trường cục bộ. Ta đã dùng minikube CLI để tạo một cluster Kubernetes cục bộ với cấu hình mặc định. Trong mục này, bạn sẽ xem cách định nghĩa một cấu hình tùy chỉnh cho minikube để dùng khi khởi tạo một cluster Kubernetes cục bộ mới nhằm deploy Polar Bookshop.

> **Lưu ý**
>
> Nếu bạn chưa cài minikube, xem hướng dẫn ở mục A.3 của phụ lục A.

Vì chúng ta chạy minikube trên Docker, hãy nhớ khởi động Docker Engine trước. Sau đó, đảm bảo cluster mặc định không chạy bằng lệnh `minikube stop`. Từ giờ, ta sẽ không dùng cluster mặc định nữa, mà tạo một cluster riêng để làm việc với Polar Bookshop. Với `minikube`, bạn có thể tạo và điều khiển nhiều cluster được định danh qua *profile*. Khi không chỉ định profile, `minikube` dùng cluster mặc định.

> **Cảnh báo**
>
> Để chạy các ví dụ trên cluster Kubernetes cục bộ, Docker cần có ít nhất 2 CPU và 4 GB bộ nhớ. Nếu bạn đang dùng Docker Desktop cho Mac hoặc Windows và cần tăng tài nguyên cấp cho Docker Engine, hãy xem tài liệu sản phẩm để biết cách làm trên hệ điều hành của bạn (https://docs.docker.com/desktop).

Hãy tạo một cluster Kubernetes mới tên `polar` trên Docker. Lần này, ta cũng muốn khai báo giới hạn tài nguyên cho CPU và bộ nhớ:

```bash
$ minikube start --cpus 2 --memory 4g --driver docker --profile polar
```

Bạn có thể lấy danh sách tất cả node trong cluster bằng lệnh sau:

```bash
$ kubectl get nodes

NAME    STATUS   ROLES                  AGE   VERSION
polar   Ready    control-plane,master   21s   v1.24.3
```

Cluster ta vừa tạo gồm một node duy nhất, node này chứa Control Plane và đồng thời đóng vai trò worker node để deploy các containerized workload.

Bạn có thể dùng cùng một Kubernetes client (`kubectl`) để tương tác với các cluster cục bộ hoặc từ xa khác nhau. Lệnh sau liệt kê tất cả *context* mà bạn có thể tương tác:

```bash
$ kubectl config get-contexts

CURRENT   NAME      CLUSTER     AUTHINFO
*         polar     polar       polar
```

Nếu bạn có nhiều hơn một context, hãy đảm bảo `kubectl` được cấu hình để dùng `polar`. Bạn có thể kiểm tra context hiện tại bằng lệnh:

```bash
$ kubectl config current-context
polar
```

Nếu kết quả khác `polar`, bạn có thể đổi context hiện tại như sau:

```bash
$ kubectl config use-context polar
Switched to context "polar".
```

Trong phần còn lại của chương, tôi giả định bạn đã có cluster cục bộ này đang chạy. Bất cứ lúc nào, bạn có thể dừng cluster bằng `minikube stop --profile polar` và khởi động lại bằng `minikube start --profile polar`. Nếu muốn xóa nó và làm lại từ đầu, bạn chạy lệnh `minikube delete --profile polar`.

Ở mục tiếp theo, bạn sẽ hoàn tất việc thiết lập cluster Kubernetes cục bộ bằng cách deploy một database PostgreSQL.

#### 7.1.2 Quản lý data service trong cluster cục bộ

Như bạn đã biết ở Chương 5, data service là các thành phần stateful của một hệ thống và cần được chăm sóc đặc biệt trong môi trường cloud do những thách thức khi xử lý storage của chúng. Quản lý persistence và storage trong Kubernetes là một chủ đề phức tạp, và thường không thuộc trách nhiệm của lập trình viên.

Khi deploy hệ thống Polar Bookshop lên production, bạn sẽ dựa vào các managed data service của cloud provider, nên tôi đã chuẩn bị sẵn cấu hình để deploy PostgreSQL trong cluster Kubernetes cục bộ của bạn. Hãy xem repository mã nguồn đi kèm sách (Chapter07/07-end) và sao chép nội dung thư mục polar-deployment/kubernetes/platform/development vào cùng đường dẫn trong repository `polar-deployment` của bạn. Thư mục này chứa các Kubernetes manifest cơ bản để chạy database PostgreSQL.

Mở cửa sổ Terminal, chuyển đến thư mục kubernetes/platform/development trong repository `polar-deployment` và chạy lệnh sau để deploy PostgreSQL vào cluster cục bộ:

```bash
$ kubectl apply -f services
```

> **Lưu ý**
>
> Lệnh trên tạo các resource được định nghĩa trong các manifest trong thư mục services. Ở mục tiếp theo, bạn sẽ tìm hiểu thêm về lệnh `kubectl apply` và Kubernetes manifest.

Kết quả là một Pod chạy container PostgreSQL trong cluster Kubernetes cục bộ. Bạn có thể kiểm tra bằng lệnh sau:

```bash
$ kubectl get pod

NAME                              READY   STATUS    RESTARTS   AGE
polar-postgres-677b76bfc5-lkkqn   1/1     Running   0          48s
```

> **Mẹo**
>
> Bạn có thể xem log của database bằng cách chạy `kubectl logs deployment/polar-postgres`.

> **Chạy Kubernetes service bằng Helm**
>
> Một cách phổ biến để chạy các service của bên thứ ba trong cluster Kubernetes là dùng Helm ([https://helm.sh](https://helm.sh/)). Hãy coi nó như một package manager. Để cài phần mềm trên máy tính, bạn có thể dùng một trong các package manager của hệ điều hành, như Apt (Ubuntu), Homebrew (macOS) hay Chocolatey (Windows); trong Kubernetes, bạn cũng có thể dùng Helm tương tự, nhưng ta gọi là *chart* thay vì *package*.
>
> Ở giai đoạn này của hành trình cloud native, dùng Helm sẽ hơi sớm và có lẽ gây rối. Để hiểu đầy đủ cách nó hoạt động, điều thiết yếu là phải quen thuộc hơn với Kubernetes trước.

Trong phần còn lại của chương, tôi giả định bạn có một instance PostgreSQL đang chạy trong cluster cục bộ. Nếu lúc nào đó cần gỡ database, bạn có thể chạy lệnh `kubectl delete -f services` từ cùng thư mục đó.

Mục sau sẽ trình bày các khái niệm chính của Kubernetes và hướng dẫn bạn deploy ứng dụng Spring Boot lên cluster cục bộ.

### 7.2 Kubernetes Deployment cho Spring Boot

Mục này sẽ dẫn bạn qua các Kubernetes object chính mà bạn sẽ làm việc với tư cách lập trình viên, cùng vốn từ cần thiết để trao đổi hiệu quả với platform team và deploy ứng dụng lên cluster.

Bạn đã đi qua việc container hóa một ứng dụng Spring Boot. Ứng dụng Spring Boot trên Kubernetes vẫn được đóng gói thành container, nhưng nó chạy trong một Pod được điều khiển bởi một object Deployment.

Pod và Deployment là các khái niệm cốt lõi bạn cần hiểu khi làm việc với Kubernetes. Hãy bắt đầu bằng việc xem một số đặc điểm chính của chúng, sau đó bạn sẽ thực hành khai báo và tạo Kubernetes resource để deploy ứng dụng Catalog Service.

#### 7.2.1 Từ container đến Pod

Như đã bàn ở mục trước, Pod là đơn vị deploy nhỏ nhất trong Kubernetes. Khi chuyển từ Docker sang Kubernetes, chúng ta chuyển từ quản lý container sang quản lý Pod.

*Pod* là Kubernetes object nhỏ nhất, và nó “đại diện cho một tập các container đang chạy” trong một cluster. Thường thì nó được thiết lập để chạy một container chính duy nhất (ứng dụng của bạn), nhưng cũng có thể chạy các container phụ trợ tùy chọn với các tính năng bổ sung như logging, monitoring hay security (https://kubernetes.io/docs/reference/glossary).

Một Pod thường gồm một container: instance của ứng dụng. Trong trường hợp đó, nó không khác mấy so với làm việc trực tiếp với container. Tuy nhiên, có những kịch bản mà application container cần được deploy cùng một số container *helper*, chẳng hạn để thực hiện các tác vụ khởi tạo mà ứng dụng yêu cầu hoặc thêm chức năng phụ như logging. Ví dụ, Linkerd (một *service mesh*) thêm container riêng của nó (một *sidecar*) vào Pod để thực hiện các thao tác như chặn lưu lượng HTTP và mã hóa nó nhằm đảm bảo giao tiếp an toàn giữa tất cả Pod qua mTLS (mutual Transport Layer Security). Hình 7.3 minh họa Pod một container và Pod nhiều container.

![Hình 7.3. Pod là đơn vị deploy nhỏ nhất trong Kubernetes](images/07-kubernetes-fundamentals-for-spring-boot/fig-03.png)

*Hình 7.3. Pod là đơn vị deploy nhỏ nhất trong Kubernetes. Chúng chạy ít nhất một container chính (ứng dụng) và có thể chạy các container helper tùy chọn cho các tính năng bổ sung như logging, monitoring hay security.*

Trong sách này, bạn sẽ làm việc với Pod một container, trong đó container chính là ứng dụng. So với container, Pod cho phép bạn quản lý các container liên quan như một thực thể duy nhất. Nhưng như vậy chưa đủ. Tạo và quản lý Pod trực tiếp sẽ không khác mấy so với làm việc với container Docker thuần. Ta cần một thứ ở mức abstraction cao hơn để định nghĩa cách ta muốn deploy và scale ứng dụng. Đó là lúc object Deployment vào cuộc.

#### 7.2.2 Điều khiển Pod bằng Deployment

Làm sao scale một ứng dụng để có năm replica đang chạy? Làm sao đảm bảo luôn có năm replica đang chạy ngay cả khi có sự cố? Làm sao deploy phiên bản mới của ứng dụng mà không có downtime? Bằng *Deployment*.

*Deployment* là một object quản lý vòng đời của một ứng dụng stateless được replicate. Mỗi replica được đại diện bởi một Pod. Các replica được phân bố giữa các node của cluster để tăng resilience (https://kubernetes.io/docs/reference/glossary).

Trong Docker, bạn quản lý các instance ứng dụng trực tiếp bằng cách tạo và xóa container. Trong Kubernetes, bạn không quản lý Pod. Bạn để Deployment làm việc đó thay bạn. Object Deployment có một số đặc điểm quan trọng và giá trị. Bạn có thể dùng chúng để deploy ứng dụng, roll out bản nâng cấp mà không có downtime, rollback về phiên bản trước khi có lỗi, và tạm dừng rồi tiếp tục việc nâng cấp.

Deployment cũng cho phép bạn quản lý replication. Chúng dùng một object tên *ReplicaSet* để đảm bảo cluster luôn có đúng số Pod mong muốn đang chạy. Nếu một Pod bị crash, một Pod mới được tạo tự động để thay thế. Hơn nữa, các replica được deploy trên các node khác nhau trong cluster để đảm bảo availability còn cao hơn nữa nếu một node bị crash. Hình 7.4 thể hiện mối quan hệ giữa container, Pod, ReplicaSet và Deployment.

![Hình 7.4. Deployment quản lý ứng dụng được replicate bằng ReplicaSet và Pod](images/07-kubernetes-fundamentals-for-spring-boot/fig-04.png)

*Hình 7.4. Deployment quản lý các ứng dụng được replicate bằng ReplicaSet và Pod trong cluster. ReplicaSet đảm bảo luôn có đúng số Pod mong muốn đang chạy. Pod chạy một ứng dụng container hóa.*

Deployment cung cấp một abstraction tiện lợi để ta khai báo điều muốn đạt được (*desired state*), và để Kubernetes hiện thực nó. Bạn không cần lo làm thế nào để đạt được một kết quả cụ thể. Khác với các công cụ imperative như Ansible hay Puppet, bạn chỉ cần nói cho Kubernetes điều bạn muốn, và orchestrator sẽ tìm cách đạt được kết quả đó và giữ cho nó nhất quán. Đó là điều ta gọi là *declarative configuration*.

Kubernetes dùng các controller theo dõi hệ thống và so sánh desired state với actual state. Khi có bất kỳ khác biệt nào giữa hai bên, nó hành động để làm chúng khớp lại. Deployment và ReplicaSet là các controller object, xử lý rollout, replication và self-healing. Ví dụ, giả sử bạn khai báo muốn deploy ba replica của ứng dụng Spring Boot. Nếu một replica bị crash, ReplicaSet tương ứng sẽ nhận ra và tạo một Pod mới để đưa actual state về đúng desired state.

Sau khi đóng gói ứng dụng Spring Boot thành OCI image, tất cả những gì bạn cần làm để chạy nó trong cluster Kubernetes là định nghĩa một object Deployment. Bạn sẽ học cách làm ở mục tiếp theo.

#### 7.2.3 Tạo Deployment cho ứng dụng Spring Boot

Có một vài cách để tạo và quản lý Kubernetes object trong cluster. Ở Chương 2, ta đã dùng trực tiếp client kubectl, nhưng cách đó thiếu version control và khả năng tái lập. Đó cũng là lý do ta ưu tiên Docker Compose hơn Docker CLI.

Trong Kubernetes, cách được khuyến nghị là mô tả desired state của một object trong một file *manifest*, thường viết theo định dạng YAML. Ta dùng *declarative configuration*: khai báo điều ta muốn thay vì cách đạt được nó. Ở Chương 2, ta dùng kubectl theo kiểu *imperative* để tạo và xóa object, còn khi làm việc với manifest, ta *apply* chúng vào cluster. Sau đó Kubernetes sẽ tự động reconcile actual state trong cluster với desired state trong manifest.

Một Kubernetes manifest thường gồm bốn phần chính, như trong hình 7.5:

- `apiVersion` định nghĩa schema có version của cách biểu diễn object cụ thể. Các core resource như Pod hay Service tuân theo schema có version chỉ gồm số version (chẳng hạn `v1`). Các resource khác như Deployment hay ReplicaSet tuân theo schema gồm group và số version (ví dụ `apps/v1`). Nếu không chắc nên dùng version nào, bạn có thể tra tài liệu Kubernetes (https://kubernetes.io/docs) hoặc dùng lệnh `kubectl explain <object_name>` để biết thêm về object, gồm cả API version cần dùng.
- `kind` là loại Kubernetes object bạn muốn tạo, như Pod, ReplicaSet, Deployment hay Service. Bạn có thể dùng lệnh `kubectl api-resources` để liệt kê tất cả object mà cluster hỗ trợ.
- `metadata` cung cấp thông tin chi tiết về object bạn muốn tạo, gồm tên và một tập label (cặp key/value) dùng để phân loại. Ví dụ, bạn có thể yêu cầu Kubernetes replicate tất cả object có gắn một label cụ thể.
- `spec` là phần riêng cho từng loại object, dùng để khai báo cấu hình mong muốn.

![Hình 7.5. Một Kubernetes manifest thường gồm bốn phần chính](images/07-kubernetes-fundamentals-for-spring-boot/fig-05.png)

*Hình 7.5. Một Kubernetes manifest thường gồm bốn phần chính: `apiVersion`, `kind`, `metadata` và `spec`.*

Giờ bạn đã quen với các phần chính của một Kubernetes manifest, hãy định nghĩa một manifest cho object Deployment sẽ chạy ứng dụng Spring Boot.

*ĐỊNH NGHĨA DEPLOYMENT MANIFEST BẰNG YAML*

Có nhiều chiến lược khác nhau để tổ chức Kubernetes manifest. Với ứng dụng Catalog Service, hãy tạo thư mục “k8s” ở thư mục gốc của dự án (catalog-service). Ta sẽ dùng nó để chứa các manifest của ứng dụng.

> **Lưu ý**
>
> Nếu bạn chưa làm theo các ví dụ đã hiện thực ở các chương trước, bạn có thể tham khảo repository đi kèm sách (https://github.com/ThomasVitale/cloud-native-spring-in-action) và dùng dự án trong Chapter07/07-begin/catalog-service làm điểm khởi đầu.

Hãy bắt đầu bằng cách tạo file deployment.yml trong thư mục catalog-service/k8s. Như bạn thấy ở hình 7.5, các phần đầu tiên cần có là `apiVersion`, `kind` và `metadata`.

**Listing 7.1 Khởi tạo Deployment manifest cho Catalog Service**

```yaml
apiVersion: apps/v1  ❶
kind: Deployment  ❷
metadata:
  name: catalog-service  ❸
  labels:  ❹
    app: catalog-service  ❺
```

❶ API version cho object Deployment

❷ Loại object cần tạo

❸ Tên của Deployment

❹ Một tập label gắn vào Deployment

❺ Deployment này được gắn label “app=catalog-service”.

> **Lưu ý**
>
> Kubernetes API có thể thay đổi theo thời gian. Hãy đảm bảo bạn luôn dùng API được hỗ trợ bởi phiên bản Kubernetes đang chạy. Nếu bạn đã làm theo đến đây thì sẽ không gặp vấn đề này. Nhưng nếu có, kubectl sẽ trả về thông báo lỗi rất chi tiết cho biết chính xác điều gì sai và cách sửa. Bạn cũng có thể dùng lệnh `kubectl explain <object_ name>` để kiểm tra API version mà bản cài Kubernetes của bạn hỗ trợ cho một object nhất định.

Phần `spec` của Deployment manifest chứa phần `selector` để định nghĩa chiến lược xác định những object nào sẽ được ReplicaSet scale (nói thêm sau) và phần `template` mô tả đặc tả để tạo Pod và container mong muốn.

**Listing 7.2 Desired state cho deployment của Catalog Service**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  labels:
    app: catalog-service
spec:
  selector:  ❶
    matchLabels:
      app: catalog-service
  template:  ❷
    metadata:
      labels:  ❸
        app: catalog-service
    spec:
      containers:  ❹
      - name: catalog-service  ❺
        image: catalog-service  ❻
        imagePullPolicy: IfNotPresent  ❼
        ports:
          - containerPort: 9001  ❽
        env:  ❾
          - name: BPL_JVM_THREAD_COUNT  ❿
            value: "50"
          - name: SPRING_DATASOURCE_URL  ⓫
            value: jdbc:postgresql://polar-postgres/polardb_catalog
          - name: SPRING_PROFILES_ACTIVE  ⓬
            value: testdata
```

❶ Định nghĩa các label dùng để chọn những Pod cần scale

❷ Template để tạo Pod

❸ Label gắn vào object Pod. Chúng phải khớp với các label dùng làm selector.

❹ Danh sách container trong Pod (trường hợp này là một)

❺ Tên của Pod

❻ Image dùng để chạy container. Không chỉ định tag nên “latest” sẽ được ngầm dùng.

❼ Yêu cầu Kubernetes chỉ pull image từ container registry nếu nó chưa có ở cục bộ

❽ Các port mà container expose

❾ Danh sách biến môi trường truyền vào Pod

❿ Một biến môi trường của Paketo Buildpacks để cấu hình số thread dùng khi tính toán bộ nhớ

⓫ Giá trị cho property spring.datasource.url trỏ đến Pod PostgreSQL đã deploy trước đó

⓬ Bật Spring profile “testdata”

Phần `containers` hẳn trông quen thuộc, vì nó giống cách bạn đã định nghĩa container trong phần `services` của file Docker Compose. Giống như với Docker, bạn có thể dùng biến môi trường để định nghĩa URL của instance PostgreSQL mà ứng dụng sẽ dùng. Phần hostname của URL (`polar-postgres`) là tên của object Service đã dùng để expose database, được tạo trước đó từ thư mục kubernetes/platform/development. Bạn sẽ tìm hiểu thêm về Service ở phần sau của chương. Hiện tại, chỉ cần biết `polar-postgres` là tên mà qua đó các object khác trong cluster có thể giao tiếp với instance PostgreSQL.

Trong kịch bản production, image sẽ được lấy từ container registry. Khi phát triển, làm việc với image cục bộ tiện hơn. Hãy build một image cho Catalog Service, như bạn đã học ở chương trước.

Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service (catalog-service) và build một container image mới như sau:

```bash
$ ./gradlew bootBuildImage
```

> **Mẹo**
>
> Nếu bạn đang dùng máy ARM64 (như máy tính Apple Silicon), bạn có thể thêm tham số `--builder ghcr.io/thomasvitale/java-builder-arm64` vào lệnh trên để dùng một phiên bản thử nghiệm của Paketo Buildpacks có hỗ trợ ARM64. Lưu ý đây là bản thử nghiệm và chưa sẵn sàng cho production. Để biết thêm, xem tài liệu trên GitHub: https://github.com/ThomasVitale/paketo-arm64. Không có cách lách này thì cho đến khi có hỗ trợ chính thức (https://github.com/paketo-buildpacks/stacks/issues/51), bạn vẫn có thể dùng Buildpacks để build container và chạy chúng bằng Docker Desktop trên máy Apple Silicon, nhưng quá trình build và giai đoạn khởi động ứng dụng sẽ chậm hơn bình thường.

Mặc định, minikube không truy cập được các container image cục bộ của bạn, nên nó sẽ không tìm thấy image bạn vừa build cho Catalog Service. Nhưng đừng lo: bạn có thể import thủ công vào cluster cục bộ:

```bash
$ minikube image load catalog-service --profile polar
```

> **Lưu ý**
>
> YAML là ngôn ngữ giàu khả năng biểu đạt, nhưng có thể làm trải nghiệm viết code của bạn khá tệ do các ràng buộc về dấu cách hoặc do editor hỗ trợ thiếu. Khi một lệnh `kubectl` liên quan đến file YAML thất bại, hãy kiểm tra xem dấu cách và thụt lề đã dùng đúng chưa. Với Kubernetes, bạn có thể cài plugin vào editor để hỗ trợ khi viết YAML manifest, đảm bảo luôn dùng đúng cú pháp, dấu cách và thụt lề. Bạn có thể tìm một vài lựa chọn plugin trong file README.md ở repository đi kèm sách: https://github.com/ThomasVitale/cloud-native-spring-in-action.

Giờ bạn đã có Deployment manifest, hãy tiếp tục và xem cách apply nó vào cluster Kubernetes cục bộ.

*TẠO OBJECT DEPLOYMENT TỪ MANIFEST*

Bạn có thể apply Kubernetes manifest vào cluster bằng client kubectl. Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service (catalog-service) và chạy lệnh sau:

```bash
$ kubectl apply -f k8s/deployment.yml
```

Lệnh được Kubernetes Control Plane xử lý, thành phần này sẽ tạo và duy trì tất cả object liên quan trong cluster. Bạn có thể kiểm tra những object nào đã được tạo bằng lệnh sau:

```text
$ kubectl get all -l app=catalog-service

NAME                                   READY   STATUS    RESTARTS   AGE
pod/catalog-service-68bc5659b8-k6dpb   1/1     Running   0          42s

NAME                              READY   UP-TO-DATE   AVAILABLE   AGE
deployment.apps/catalog-service   1/1     1            1           42s

NAME                                         DESIRED   CURRENT   READY   AGE
replicaset.apps/catalog-service-68bc5659b8   1         1         1       42s
```

Vì bạn đã dùng label nhất quán trong Deployment manifest, bạn có thể dùng label `app=catalog-service` để lấy tất cả Kubernetes object liên quan đến deployment của Catalog Service. Như bạn thấy, khai báo trong deployment.yml đã tạo ra một Deployment, một ReplicaSet và một Pod.

Để xác nhận Catalog Service đã khởi động đúng, bạn có thể xem log từ Deployment của nó như sau:

```bash
$ kubectl logs deployment/catalog-service
```

> **Lưu ý**
>
> Bạn có thể theo dõi xem Pod đã được tạo thành công chưa bằng cách xem cột `STATUS` khi chạy `kubectl get pods`. Nếu một Pod deploy thất bại, hãy xem cột đó. Các status lỗi thường gặp là `ErrImagePull` hoặc `ImagePullBackOff`. Chúng xảy ra khi Kubernetes không pull được image mà Pod dùng từ container registry đã cấu hình. Hiện ta đang làm việc với image cục bộ, nên hãy đảm bảo bạn đã build và load container image của Catalog Service vào minikube. Bạn có thể dùng lệnh `kubectl describe pod <pod_name>` để biết thêm về lỗi và `kubectl logs <pod_name>` để lấy log ứng dụng từ một Pod instance cụ thể.

Khi deploy container trong môi trường cloud như cluster Kubernetes, bạn sẽ muốn chắc rằng nó có đủ tài nguyên để hoạt động. Ở Chương 15, bạn sẽ học cách gán tài nguyên CPU và bộ nhớ cho container chạy trong Kubernetes và cách cấu hình bộ nhớ cho JVM bằng Java memory calculator do Cloud Native Buildpacks cung cấp. Hiện tại, ta dựa vào cấu hình tài nguyên mặc định.

Đến đây, bạn đã tạo Deployment cho ứng dụng Spring Boot và chạy nó trong cluster Kubernetes cục bộ. Nhưng chưa thể sử dụng nó, vì nó đang bị cô lập bên trong cluster. Ở mục tiếp theo, bạn sẽ học cách expose ứng dụng ra thế giới bên ngoài và cách dùng chức năng service discovery và load balancing do Kubernetes cung cấp.

### 7.3 Service discovery và load balancing

Chúng ta đã nói về Pod và Deployment, giờ hãy tìm hiểu Service một chút. Bạn đã có ứng dụng Catalog Service chạy dưới dạng Pod trong cluster Kubernetes cục bộ, nhưng vẫn còn những câu hỏi chưa được trả lời. Làm sao nó tương tác với Pod PostgreSQL đang chạy trong cluster? Làm sao nó biết tìm Pod đó ở đâu? Làm sao expose một ứng dụng Spring Boot để các Pod khác trong cluster sử dụng? Làm sao expose nó ra ngoài cluster?

Mục này sẽ trả lời những câu hỏi đó bằng cách giới thiệu hai khía cạnh quan trọng của hệ thống cloud native: service discovery và load balancing. Tôi sẽ trình bày hai pattern chính có thể dùng để hiện thực chúng khi làm việc với ứng dụng Spring: client-side và server-side. Sau đó bạn sẽ áp dụng cách thứ hai, vốn được Kubernetes cung cấp sẵn một cách tiện lợi qua object Service, nghĩa là bạn không phải thay đổi gì trong code để hỗ trợ nó (khác với phương án client-side). Cuối cùng, bạn sẽ tìm hiểu giao tiếp giữa Pod Catalog Service và Pod PostgreSQL diễn ra ra sao, và expose ứng dụng Catalog Service thành một network service.

#### 7.3.1 Hiểu về service discovery và load balancing

Khi một service cần giao tiếp với service khác, nó phải được cung cấp thông tin về nơi tìm service đó, chẳng hạn địa chỉ IP hoặc DNS name. Xét hai ứng dụng: Alpha App và Beta App. Hình 7.6 cho thấy giao tiếp giữa hai ứng dụng diễn ra thế nào nếu chỉ có một instance Beta App.

![Hình 7.6. Giao tiếp giữa Alpha App và một instance Beta App dựa trên DNS name](images/07-kubernetes-fundamentals-for-spring-boot/fig-06.png)

*Hình 7.6. Nếu chỉ có một instance Beta App, giao tiếp liên tiến trình giữa Alpha App và Beta App sẽ dựa trên một DNS name được phân giải thành địa chỉ IP của Beta App.*

Trong kịch bản ở hình 7.6, ta nói Alpha App là *upstream* và Beta App là *downstream*. Hơn nữa, Beta App là một *backing service* đối với Alpha App. Chỉ có một instance Beta App đang chạy, nên DNS name được phân giải thành địa chỉ IP của nó.

Trên cloud, có lẽ bạn sẽ muốn chạy nhiều instance của một service, và mỗi instance có địa chỉ IP riêng. Khác với máy vật lý hay máy ảo chạy dài hạn, một service instance trên cloud không sống lâu. Các instance ứng dụng là disposable: chúng có thể bị xóa hoặc thay thế vì nhiều lý do, chẳng hạn khi không còn phản hồi. Bạn thậm chí có thể bật tính năng auto-scaling để tự động scale ứng dụng ra và vào tùy theo workload. Dùng địa chỉ IP cho giao tiếp liên tiến trình trên cloud không phải là một lựa chọn.

Để khắc phục vấn đề đó, bạn có thể cân nhắc dùng DNS record, dựa vào việc phân giải tên kiểu round-robin trỏ đến một trong các địa chỉ IP gán cho các replica. Biết hostname, bạn có thể truy cập backing service ngay cả khi một địa chỉ IP thay đổi, vì DNS server sẽ được cập nhật địa chỉ mới. Tuy nhiên, cách này không phù hợp nhất cho môi trường cloud vì topology thay đổi quá thường xuyên. Một số implementation của DNS cache kết quả tra cứu tên ngay cả khi đáng lẽ chúng đã hết hạn. Tương tự, một số ứng dụng cache phản hồi DNS lookup quá lâu. Dù thế nào, khả năng cao là dùng một kết quả phân giải hostname/địa chỉ IP không còn hợp lệ.

Service discovery trong môi trường cloud cần một giải pháp khác. Trước hết, ta cần theo dõi tất cả service instance đang chạy và lưu thông tin đó trong một *service registry*. Mỗi khi một instance mới được tạo, một mục cần được thêm vào registry. Khi nó bị tắt, mục đó cần được xóa tương ứng. Registry nhận biết được rằng nhiều instance của cùng một ứng dụng có thể đang chạy. Khi một ứng dụng cần gọi backing service, nó thực hiện *lookup* trong registry để xác định địa chỉ IP cần liên hệ. Nếu có nhiều instance, một chiến lược *load balancing* được áp dụng để phân phối workload giữa chúng.

Ta phân biệt service discovery phía client và phía server, tùy vào nơi vấn đề được giải quyết. Hãy xem cả hai phương án.

#### 7.3.2 Service discovery và load balancing phía client

Service discovery phía client yêu cầu ứng dụng tự đăng ký với service registry khi khởi động và hủy đăng ký khi tắt. Mỗi khi cần gọi backing service, chúng hỏi service registry địa chỉ IP. Nếu có nhiều instance, registry trả về danh sách địa chỉ IP. Ứng dụng sẽ chọn một trong số đó, tùy theo chiến lược load balancing do chính ứng dụng định nghĩa. Hình 7.7 minh họa cách hoạt động.

![Hình 7.7. Giao tiếp giữa Alpha App và Beta App dựa trên IP lấy từ service registry](images/07-kubernetes-fundamentals-for-spring-boot/fig-07.png)

*Hình 7.7. Giao tiếp liên tiến trình giữa Alpha App và Beta App dựa trên địa chỉ IP của instance cụ thể cần gọi, được chọn từ danh sách địa chỉ IP trả về khi lookup trong service registry.*

Dự án Spring Cloud cung cấp một vài lựa chọn để thêm service discovery phía client vào ứng dụng Spring. Một trong những lựa chọn phổ biến là Spring Cloud Netflix Eureka, bọc service registry Eureka do Netflix phát triển. Các phương án khác là Spring Cloud Consul, Spring Cloud Zookeeper Discovery và Spring Cloud Alibaba Nacos.

Ngoài việc quản lý service registry một cách tường minh, bạn còn cần thêm phần tích hợp đúng vào tất cả ứng dụng. Với mỗi lựa chọn kể trên, Spring Cloud cung cấp một client library bạn có thể thêm vào ứng dụng Spring để nó dùng service registry với công sức tối thiểu. Cuối cùng, Spring Cloud Load Balancer có thể dùng cho load balancing phía client, đây là lựa chọn được ưu tiên hơn Spring Cloud Netflix Ribbon (không còn được bảo trì).

Tất cả những library do Spring Cloud cung cấp đó góp phần biến nó thành lựa chọn tuyệt vời để xây dựng ứng dụng cloud native và hiện thực kiến trúc microservices. Một lợi ích của giải pháp này là ứng dụng của bạn có toàn quyền kiểm soát chiến lược load balancing. Giả sử bạn cần hiện thực các pattern như *hedging*: gửi cùng một request tới nhiều instance để tăng khả năng một instance phản hồi đúng trong một giới hạn thời gian cụ thể. Service discovery phía client có thể giúp bạn làm điều đó.

Một nhược điểm là service discovery phía client giao nhiều trách nhiệm hơn cho lập trình viên. Nếu hệ thống của bạn gồm các ứng dụng viết bằng nhiều ngôn ngữ và framework khác nhau, bạn sẽ phải xử lý phần client của từng cái theo những cách khác nhau. Ngoài ra, nó dẫn đến thêm một service phải deploy và bảo trì (service registry), trừ khi bạn dùng giải pháp PaaS như Azure Spring Apps hoặc VMware Tanzu Application Service, vốn cung cấp sẵn. Các giải pháp discovery phía server giải quyết những vấn đề này, đổi lại ứng dụng mất quyền kiểm soát chi tiết. Hãy xem cách làm.

#### 7.3.3 Service discovery và load balancing phía server

Các giải pháp service discovery phía server chuyển nhiều trách nhiệm sang deployment platform, để lập trình viên có thể tập trung vào business logic và dựa vào platform cung cấp mọi chức năng cần thiết cho service discovery và load balancing. Những giải pháp này tự động đăng ký và hủy đăng ký các instance ứng dụng, và dựa vào một thành phần load balancer để định tuyến mọi request đến tới một trong các instance đang sẵn sàng theo một chiến lược cụ thể. Trong trường hợp này, ứng dụng không cần tương tác với service registry, vốn được platform cập nhật và quản lý. Hình 7.8 minh họa cách hoạt động.

![Hình 7.8. Giao tiếp giữa Alpha App và Beta App qua DNS name được load balancer phân giải](images/07-kubernetes-fundamentals-for-spring-boot/fig-08.png)

*Hình 7.8. Giao tiếp liên tiến trình giữa Alpha App và Beta App dựa trên một DNS name được thành phần load balancer phân giải thành một trong các địa chỉ IP của instance. Quá trình đăng ký service được platform xử lý một cách trong suốt.*

Hiện thực của Kubernetes cho pattern service discovery này dựa trên object Service. *Service* là “một cách trừu tượng để expose một ứng dụng chạy trên một tập Pod thành một network service” (https://kubernetes.io/docs/reference/glossary).

Object Service là một abstraction nhắm tới một tập Pod (thường bằng label) và định nghĩa chính sách truy cập. Khi một ứng dụng cần liên hệ với một Pod được expose bởi object Service, nó có thể dùng tên Service thay vì gọi Pod trực tiếp. Đó chính là điều bạn đã làm để ứng dụng Catalog Service tương tác với instance PostgreSQL (`polar-postgres` là tên của Service expose Pod PostgreSQL). Tên Service sau đó được một DNS server cục bộ chạy trong Kubernetes Control Plane phân giải thành địa chỉ IP của chính Service.

> **Lưu ý**
>
> Địa chỉ IP gán cho Service là cố định trong suốt vòng đời của nó. Do đó, kết quả phân giải DNS của tên Service không thay đổi thường xuyên như với các instance ứng dụng.

Sau khi phân giải tên Service thành địa chỉ IP, Kubernetes dựa vào một proxy (gọi là *kube-proxy*), proxy này chặn kết nối đến object Service và chuyển tiếp request tới một trong các Pod mà Service nhắm tới. Proxy biết tất cả replica đang sẵn sàng và áp dụng một chiến lược load balancing tùy theo loại Service và cấu hình proxy. Không có phân giải DNS nào ở bước này, nên giải quyết được các vấn đề tôi nêu trước đó. Cách Kubernetes hiện thực service discovery được thể hiện ở hình 7.9.

![Hình 7.9. Trong Kubernetes, giao tiếp giữa Alpha App và Beta App đi qua object Service](images/07-kubernetes-fundamentals-for-spring-boot/fig-09.png)

*Hình 7.9. Trong Kubernetes, giao tiếp liên tiến trình giữa Alpha App và Beta App diễn ra qua một object Service. Mọi request đến Service đều bị một proxy chặn lại và chuyển tiếp tới một trong các replica mà Service nhắm tới, dựa trên một chiến lược load balancing cụ thể.*

Giải pháp này trong suốt đối với ứng dụng Spring Boot của bạn. Khác với các lựa chọn như Spring Cloud Netflix Eureka, trong Kubernetes bạn có sẵn service discovery và load balancing mà không cần thay đổi gì trong code. Đó là lý do nó là lựa chọn được ưu tiên khi bạn dùng platform dựa trên Kubernetes để deploy ứng dụng.

> **Service discovery và Spring Cloud Kubernetes**
>
> Nếu bạn cần migrate các ứng dụng hiện có đang dùng một trong các phương án service discovery phía client tôi đã nêu ở mục trước, bạn có thể dùng Spring Cloud Kubernetes để việc chuyển đổi suôn sẻ hơn. Bạn có thể giữ nguyên logic service discovery và load balancing hiện có trong ứng dụng. Tuy nhiên, thay vì các giải pháp như Spring Cloud Netflix Eureka, bạn có thể dùng *Spring Cloud Kubernetes Discovery Server* làm service registry. Đây có thể là cách tiện lợi để migrate ứng dụng lên Kubernetes mà không phải đổi quá nhiều code ứng dụng. Để biết thêm, xem tài liệu dự án: https://spring.io/projects/spring-cloud-kubernetes.
>
> Trừ khi công việc của bạn đòi hỏi xử lý đặc thù đối với service instance và load balancing trong ứng dụng, khuyến nghị của tôi là dần dần chuyển sang dùng chức năng service discovery native của Kubernetes, hướng tới việc loại bỏ các mối quan tâm về hạ tầng khỏi ứng dụng.

Với hiểu biết tổng quát về cách service discovery và load balancing được hiện thực trong Kubernetes, hãy xem cách định nghĩa một Service để expose ứng dụng Spring Boot.

#### 7.3.4 Expose ứng dụng Spring Boot bằng Kubernetes Service

Như bạn đã biết ở mục trước, Kubernetes Service cho phép expose một tập Pod qua một interface mà các ứng dụng khác có thể gọi mà không cần biết chi tiết về từng Pod instance. Mô hình này cung cấp cho ứng dụng chức năng service discovery và load balancing trong suốt.

Trước hết, có nhiều loại Service khác nhau, tùy vào chính sách truy cập bạn muốn áp đặt cho ứng dụng. Loại mặc định và phổ biến nhất gọi là *ClusterIP*, nó expose một tập Pod cho cluster. Đây là thứ giúp các Pod giao tiếp được với nhau (ví dụ Catalog Service và PostgreSQL).

Một ClusterIP Service được đặc trưng bởi bốn thông tin:

- Label `selector` dùng để khớp tất cả Pod mà Service cần nhắm tới và expose
- `protocol` mạng mà Service dùng
- `port` mà Service lắng nghe (ta sẽ dùng port 80 cho tất cả application Service)
- `targetPort`, tức port được các Pod đích expose, nơi Service sẽ chuyển tiếp request tới

Hình 7.10 thể hiện mối quan hệ giữa một ClusterIP Service và một tập Pod đích chạy các ứng dụng expose trên port 8080. Tên của Service phải là một DNS name hợp lệ, vì các Pod khác sẽ dùng nó làm hostname để truy cập các Pod đích.

![Hình 7.10. ClusterIP Service expose một tập Pod cho network bên trong cluster](images/07-kubernetes-fundamentals-for-spring-boot/fig-10.png)

*Hình 7.10. Một ClusterIP Service expose một tập Pod cho network bên trong cluster.*

*ĐỊNH NGHĨA SERVICE MANIFEST BẰNG YAML*

Hãy xem cách định nghĩa manifest cho object Service để expose ứng dụng Catalog Service qua DNS name `catalog-service` và port `80`. Mở thư mục catalog-service/k8s bạn đã tạo trước đó và thêm file service.yml mới.

**Listing 7.3 Service manifest cho ứng dụng Catalog Service**

```yaml
apiVersion: v1  ❶
kind: Service  ❷
metadata:
  name: catalog-service  ❸
  labels:
    app: catalog-service  ❹
spec:
  type: ClusterIP  ❺
  selector:
    app: catalog-service  ❻
  ports:
  - protocol: TCP  ❼
    port: 80  ❽
    targetPort: 9001  ❾
```

❶ API version cho object Service

❷ Loại object cần tạo

❸ Tên của Service; phải là một DNS name hợp lệ.

❹ Một label gắn vào Service

❺ Loại Service

❻ Label dùng để khớp các Pod cần nhắm tới và expose

❼ Network protocol mà Service dùng

❽ Port được Service expose

❾ Port được expose bởi các Pod mà Service nhắm tới

*TẠO OBJECT SERVICE TỪ MANIFEST*

Bạn có thể apply Service manifest như đã làm với Deployment. Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service (catalog-service) và chạy lệnh sau:

```bash
$ kubectl apply -f k8s/service.yml
```

Lệnh sẽ được Kubernetes Control Plane xử lý, thành phần này sẽ tạo và duy trì object Service trong cluster. Bạn có thể kiểm tra kết quả bằng lệnh sau:

```text
$ kubectl get svc -l app=catalog-service

NAME              TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE
catalog-service   ClusterIP   10.102.29.119   <none>        80/TCP    …
```

Vì thuộc loại `ClusterIP`, Service cho phép các Pod khác trong cluster giao tiếp với ứng dụng Catalog Service, hoặc bằng địa chỉ IP của nó (gọi là cluster IP) hoặc qua tên của nó. Điều đó sẽ hữu ích cho các ứng dụng bạn xây dựng ở những chương sau, nhưng còn chúng ta thì sao? Làm sao expose ứng dụng ra ngoài cluster để test?

Hiện tại, ta sẽ dựa vào tính năng port forwarding của Kubernetes để expose một object (ở đây là Service) ra máy cục bộ. Bạn đã làm việc này ở Chương 2, nên lệnh hẳn trông quen thuộc:

```bash
$ kubectl port-forward service/catalog-service 9001:80
Forwarding from 127.0.0.1:9001 -> 9001
Forwarding from [::1]:9001 -> 9001
```

Cuối cùng, bạn có thể gọi ứng dụng từ localhost trên port 9001, và mọi request sẽ được chuyển tiếp đến object Service rồi tới Pod Catalog Service. Hãy thử mở http://localhost:9001 trên trình duyệt để xem thông điệp chào mừng, hoặc http://localhost:9001/books để duyệt các sách có trong catalog.

> **Mẹo**
>
> Tiến trình do lệnh `kubectl port-forward` khởi động sẽ tiếp tục chạy cho đến khi bạn dừng nó bằng Ctrl-C. Cho đến lúc đó, nếu muốn chạy lệnh CLI, bạn cần mở một cửa sổ Terminal khác.

Hình 7.11 minh họa giao tiếp giữa máy tính của bạn, Catalog Service và PostgreSQL.

![Hình 7.11. Catalog Service được expose ra máy cục bộ qua port forwarding](images/07-kubernetes-fundamentals-for-spring-boot/fig-11.png)

*Hình 7.11. Ứng dụng Catalog Service được expose ra máy cục bộ của bạn qua port forwarding. Cả Catalog Service và PostgreSQL đều được expose vào bên trong cluster qua hostname cục bộ của cluster, địa chỉ IP và port gán cho các object Service.*

Đến giờ ta mới chỉ làm việc với một instance Catalog Service, nhưng ta có thể tận dụng Kubernetes để scale out nó. Mục sau sẽ nói về cách scale ứng dụng Spring Boot và xử lý các khía cạnh như fast startup và graceful shutdown, vốn thiết yếu cho ứng dụng cloud native.

> **Lưu ý**
>
> Hãy tưởng tượng phải chạy tất cả những lệnh đó mỗi khi bạn đổi gì đó trong ứng dụng và muốn test cục bộ. Nghe không hấp dẫn lắm, phải không? Đừng lo! Ở mục 7.5, tôi sẽ chỉ bạn cách thiết lập workflow phát triển Kubernetes cục bộ để tự động hóa tất cả thao tác đó.

### 7.4 Scalability và disposability

Deploy nhiều instance của cùng một ứng dụng giúp đạt high availability. Khi workload cao, nó có thể được phân phối giữa các replica. Khi một instance rơi vào trạng thái lỗi và không xử lý được request nữa, nó có thể bị xóa và tạo instance mới. Việc scale liên tục và linh động các instance ứng dụng đòi hỏi ứng dụng phải stateless và disposable, theo phương pháp luận 15-Factor.

Mục này sẽ cho bạn thấy một ứng dụng disposable nghĩa là gì, cách bật graceful shutdown và cách scale ứng dụng trong Kubernetes.

#### 7.4.1 Đảm bảo disposability: Fast startup

Các ứng dụng truyền thống deploy trên application server khởi động khá lâu. Không hiếm khi chúng mất vài phút mới sẵn sàng nhận kết nối. Ngược lại, ứng dụng cloud native nên được tối ưu để khởi động nhanh, mất vài giây chứ không phải vài phút để sẵn sàng. Spring Boot vốn đã được tối ưu cho fast startup, và mỗi phiên bản mới đều có thêm cải tiến.

Fast startup quan trọng trong môi trường cloud vì ứng dụng là disposable, thường xuyên được tạo, hủy và scale. Khởi động càng nhanh thì instance mới càng sớm sẵn sàng nhận kết nối.

Các ứng dụng thông thường, như microservices, ổn với thời gian khởi động cỡ vài giây. Ngược lại, ứng dụng serverless thường đòi hỏi giai đoạn khởi động nhanh hơn, cỡ mili giây chứ không phải giây. Spring Boot đáp ứng cả hai nhu cầu, nhưng trường hợp thứ hai có thể cần thêm một chút cấu hình.

Ở Chương 16, bạn sẽ tìm hiểu về ứng dụng serverless với Spring Cloud Function, và tôi sẽ chỉ bạn cách đóng gói chúng thành native image bằng Spring Native và GraalVM. Kết quả là một ứng dụng có thời gian khởi động gần như tức thì, tiêu thụ tài nguyên giảm và kích thước image nhỏ hơn.

#### 7.4.2 Đảm bảo disposability: Graceful shutdown

Ứng dụng khởi động nhanh thôi chưa đủ để đáp ứng nhu cầu scalability. Mỗi khi một instance ứng dụng bị tắt, việc đó phải diễn ra một cách graceful mà client không gặp downtime hay lỗi. Graceful shutdown nghĩa là ứng dụng ngừng nhận request mới, hoàn thành tất cả request còn đang xử lý, và đóng mọi tài nguyên đang mở, như kết nối database.

Tất cả embedded server có trong Spring Boot đều hỗ trợ chế độ graceful shutdown, nhưng theo những cách hơi khác nhau. Tomcat, Jetty và Netty ngừng hẳn việc nhận request mới khi nhận tín hiệu shutdown. Ngược lại, Undertow vẫn tiếp tục nhận request mới nhưng trả lời ngay bằng HTTP 503.

Mặc định, Spring Boot dừng server ngay sau khi nhận tín hiệu kết thúc (`SIGTERM`). Bạn có thể chuyển sang chế độ graceful bằng cách cấu hình property `server.shutdown`. Bạn cũng có thể cấu hình *grace period*, là khoảng thời gian ứng dụng được dùng để xử lý tất cả request đang chờ. Sau khi grace period hết, ứng dụng bị kết thúc ngay cả khi vẫn còn request đang chờ. Mặc định, grace period là 30 giây. Bạn có thể đổi nó qua property `spring.lifecycle.timeout-per-shutdown-phase`.

Hãy cấu hình graceful shutdown cho Catalog Service. Ta có thể làm qua biến môi trường hoặc đặt làm cấu hình mặc định. Ta chọn cách thứ hai. Mở file application.yml trong thư mục catalog-service/src/main/resources và cập nhật cấu hình như sau:

```yaml
server:
  port: 9001
  shutdown: graceful  ❶
  tomcat:
    connection-timeout: 2s
    keep-alive-timeout: 15s
    threads:
      max: 50
      min-spare: 5

spring:
  application:
    name: catalog-service
  lifecycle:
    timeout-per-shutdown-phase: 15s  ❷
...
```

❶ Bật graceful shutdown

❷ Định nghĩa grace period 15 giây

Vì đã sửa mã nguồn ứng dụng, ta cần build container image mới và load nó vào minikube. Làm vậy không hiệu quả lắm, phải không? Ở phần sau của chương, tôi sẽ chỉ bạn cách tốt hơn. Còn bây giờ, hãy làm theo quy trình tôi mô tả trước đó để đóng gói Catalog Service thành container image (`./gradlew bootBuildImage`) và load vào cluster Kubernetes ta đang dùng cho Polar Bookshop (`minikube image load catalog-service --profile polar`).

Sau khi bật hỗ trợ graceful shutdown cho ứng dụng, bạn cần cập nhật Deployment manifest tương ứng. Khi một Pod phải bị kết thúc (ví dụ trong quá trình downscale hoặc khi nâng cấp), Kubernetes gửi tín hiệu `SIGTERM` cho nó. Spring Boot sẽ chặn tín hiệu đó và bắt đầu tắt một cách graceful. Mặc định, Kubernetes chờ một grace period 30 giây. Nếu sau khoảng đó Pod vẫn chưa kết thúc, Kubernetes gửi tín hiệu `SIGKILL` để buộc Pod kết thúc. Vì grace period của Spring Boot nhỏ hơn của Kubernetes, ứng dụng là bên quyết định khi nào nó kết thúc.

Khi gửi tín hiệu `SIGTERM` cho Pod, Kubernetes cũng thông báo cho các thành phần của chính nó ngừng chuyển tiếp request tới Pod đang kết thúc. Vì Kubernetes là hệ thống phân tán và hai hành động này diễn ra song song, có một khoảng thời gian ngắn mà Pod đang kết thúc vẫn có thể nhận request, dù nó đã bắt đầu quy trình graceful shutdown. Khi đó, các request mới sẽ bị từ chối, gây lỗi ở client. Mục tiêu của ta là làm cho quy trình shutdown trong suốt với client, nên kịch bản đó không thể chấp nhận được.

Giải pháp được khuyến nghị là trì hoãn việc gửi tín hiệu `SIGTERM` cho Pod để Kubernetes có đủ thời gian lan truyền thông tin khắp cluster. Làm vậy, tất cả thành phần Kubernetes sẽ đã biết không gửi request mới đến Pod khi nó bắt đầu quy trình graceful shutdown. Về mặt kỹ thuật, độ trễ có thể được cấu hình qua hook `preStop`. Hãy xem cách cập nhật Deployment manifest của Catalog Service để hỗ trợ shutdown trong suốt và graceful.

Mở file deployment.yml trong catalog-service/k8s và thêm hook `preStop` để trì hoãn tín hiệu `SIGTERM` 5 giây.

**Listing 7.4 Cấu hình độ trễ trong Kubernetes trước khi bắt đầu shutdown**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  labels:
    app: catalog-service
spec:
  ...
  template:
    metadata:
      labels:
        app: catalog-service
    spec:
      containers:
        - name: catalog-service
          image: catalog-service
          imagePullPolicy: IfNotPresent
          lifecycle:
            preStop:  ❶
              exec:
                command: [ "sh", "-c", "sleep 5" ]
          ...
```

❶ Khiến Kubernetes chờ 5 giây trước khi gửi tín hiệu SIGTERM cho Pod

Cuối cùng, apply phiên bản cập nhật của object Deployment bằng `kubectl apply -f k8s/deployment.yml`. Kubernetes sẽ reconcile desired state mới và thay Pod hiện có bằng Pod mới được cấu hình đầy đủ cho graceful shutdown.

> **Lưu ý**
>
> Khi một Pod chứa nhiều container, tín hiệu `SIGTERM` được gửi cho tất cả chúng song song. Kubernetes sẽ chờ tối đa 30 giây. Nếu còn container nào trong Pod chưa kết thúc, nó sẽ buộc tắt chúng.

Giờ ta đã cấu hình hành vi graceful shutdown cho Catalog Service, hãy xem cách scale nó trong cluster Kubernetes.

#### 7.4.3 Scale ứng dụng Spring Boot

Scalability là một trong những thuộc tính chính của ứng dụng cloud native, như bạn đã học ở Chương 1. Để scalable, ứng dụng nên disposable và stateless, theo phương pháp luận 15-Factor.

Ta đã xử lý disposability ở mục trước, và Catalog Service vốn đã là ứng dụng stateless. Nó không có state mà dựa vào một service stateful (database PostgreSQL) để lưu trữ lâu dài dữ liệu về sách. Ta scale ứng dụng ra và vào, và nếu chúng không stateless, ta sẽ mất state mỗi khi một instance bị tắt. Ý tưởng chung là giữ ứng dụng stateless và dựa vào data service để lưu state, đúng như ta làm trong Catalog Service.

Trong Kubernetes, replication được xử lý ở mức Pod bởi object ReplicaSet. Như bạn đã thấy, object Deployment vốn đã được cấu hình để dùng ReplicaSet. Tất cả những gì bạn cần làm là chỉ định muốn deploy bao nhiêu replica. Bạn có thể làm việc đó trong Deployment manifest.

Mở file deployment.yml trong catalog-service/k8s và định nghĩa số replica bạn muốn cho Pod chạy Catalog Service. Ta chọn hai.

**Listing 7.5 Cấu hình số replica cho Pod Catalog Service**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-service
  labels:
    app: catalog-service
spec:
  replicas: 2  ❶
  selector:
    matchLabels:
      app: catalog-service
  ...
```

❶ Số Pod replica cần deploy

Replication được điều khiển bằng label. Trong listing 7.5, cấu hình yêu cầu Kubernetes quản lý tất cả Pod có label `app=catalog-service` sao cho luôn có hai replica đang chạy.

Hãy kiểm tra. Mở cửa sổ Terminal, chuyển đến thư mục catalog-service và apply phiên bản cập nhật của resource Deployment:

```bash
$ kubectl apply -f k8s/deployment.yml
```

Kubernetes sẽ nhận ra actual state (một replica) và desired state (hai replica) không khớp, và nó sẽ lập tức deploy một replica Catalog Service mới. Bạn có thể kiểm tra kết quả bằng lệnh sau:

```bash
$ kubectl get pods -l app=catalog-service

NAME                               READY   STATUS    RESTARTS   AGE
catalog-service-68bc5659b8-fkpcv   1/1     Running   0          2s
catalog-service-68bc5659b8-kmwm5   1/1     Running   0          3m94s
```

Ở cột “age”, bạn có thể nhận ra Pod nào vừa được deploy để đạt trạng thái hai replica.

Điều gì xảy ra nếu một trong số chúng kết thúc? Hãy tìm hiểu. Chọn một trong hai Pod replica và sao chép tên của nó. Ví dụ, tôi có thể dùng Pod tên `catalog-service-68bc5659b8-kmwm5`. Sau đó, từ cửa sổ Terminal, xóa Pod đó bằng lệnh sau:

```bash
$ kubectl delete pod <pod-name>
```

Deployment manifest khai báo desired state là hai replica. Vì giờ chỉ còn một, Kubernetes sẽ lập tức hành động để actual state khớp với desired state. Nếu bạn xem lại các Pod bằng `kubectl get pods -l app=catalog-service`, bạn vẫn thấy hai Pod, nhưng một trong số đó vừa được tạo để thay Pod đã xóa. Bạn có thể nhận ra nó qua age:

```bash
$ kubectl get pods -l app=catalog-service

NAME                               READY   STATUS    RESTARTS   AGE
catalog-service-68bc5659b8-fkpcv   1/1     Running   0          42s
catalog-service-68bc5659b8-wqchr   1/1     Running   0          3s
```

Bên dưới, object ReplicaSet liên tục kiểm tra số replica đã deploy và đảm bảo chúng luôn ở desired state. Đó là chức năng cơ bản, trên nền đó bạn có thể cấu hình một autoscaler để tăng hoặc giảm số Pod một cách linh động tùy theo workload mà không phải cập nhật manifest mỗi lần.

Trước khi chuyển sang mục tiếp theo, hãy đảm bảo bạn đổi số replica về một và dọn dẹp cluster bằng cách xóa tất cả resource đã tạo đến giờ. Trước tiên, mở cửa sổ Terminal, chuyển đến thư mục catalog-service nơi bạn định nghĩa các Kubernetes manifest, và xóa tất cả object đã tạo cho Catalog Service:

```bash
$ kubectl delete -f k8s
```

Cuối cùng, vào repository `polar-deployment`, chuyển đến thư mục kubernetes/platform/development và xóa bản cài PostgreSQL:

```bash
$ kubectl delete -f services
```

### 7.5 Phát triển Kubernetes cục bộ với Tilt

Ở các mục trước, bạn đã tìm hiểu các khái niệm cơ bản của Kubernetes và làm việc với các object nền tảng dùng để deploy ứng dụng lên cluster: Pod, ReplicaSet, Deployment và Service. Sau khi định nghĩa Deployment manifest và Service manifest, có lẽ bạn không muốn cứ phải build lại container image bằng tay và dùng client kubectl để cập nhật Pod mỗi khi thay đổi gì đó. May cho bạn là không cần.

Mục này sẽ chỉ bạn cách thiết lập workflow phát triển Kubernetes cục bộ để tự động hóa các bước như build image và apply manifest vào cluster Kubernetes. Đây là một phần của việc hiện thực *inner development loop* khi làm việc với Kubernetes platform. Tilt lo nhiều mối quan tâm về hạ tầng và cho phép bạn tập trung hơn vào business logic của ứng dụng. Tôi cũng sẽ giới thiệu Octant, công cụ giúp bạn trực quan hóa và quản lý các Kubernetes object qua một GUI tiện lợi.

#### 7.5.1 Inner development loop với Tilt

Tilt ([https://tilt.dev](https://tilt.dev/)) hướng tới mang lại trải nghiệm phát triển tốt khi làm việc trên Kubernetes. Đây là công cụ mã nguồn mở cung cấp các tính năng build, deploy và quản lý containerized workload trong môi trường cục bộ. Ta sẽ dùng một số tính năng cơ bản của nó để tự động hóa workflow phát triển cho một ứng dụng cụ thể, nhưng Tilt cũng có thể giúp bạn orchestrate việc deploy nhiều ứng dụng và service theo cách tập trung. Bạn có thể tìm thông tin cài đặt ở mục A.4 của phụ lục A.

Mục tiêu của ta là thiết kế một workflow tự động hóa các bước sau:

- Đóng gói ứng dụng Spring Boot thành container image bằng Cloud Native Buildpacks.
- Upload image lên cluster Kubernetes (trong trường hợp của ta là cluster tạo bằng minikube).
- Apply tất cả Kubernetes object khai báo trong các YAML manifest.
- Bật chức năng port forwarding để truy cập ứng dụng từ máy tính cục bộ.
- Cho bạn truy cập dễ dàng vào log của các ứng dụng chạy trên cluster.

Trước khi cấu hình Tilt, hãy đảm bảo bạn có instance PostgreSQL đang chạy trong cluster Kubernetes cục bộ. Mở cửa sổ Terminal, chuyển đến thư mục kubernetes/platform/development trong repository `polar-deployment` và chạy lệnh sau để deploy PostgreSQL:

```bash
$ kubectl apply -f services
```

Giờ hãy xem cách cấu hình Tilt để thiết lập workflow phát triển tự động đó.

Tilt có thể được cấu hình qua *Tiltfile*, một file cấu hình mở rộng được viết bằng Starlark (một phương ngữ Python đơn giản hóa). Vào dự án Catalog Service (`catalog-service`) và tạo file tên “Tiltfile” (không có phần mở rộng) ở thư mục gốc. File này sẽ chứa ba cấu hình chính:

- Cách build container image (Cloud Native Buildpacks)
- Cách deploy ứng dụng (Kubernetes YAML manifest)
- Cách truy cập ứng dụng (port forwarding)

**Listing 7.6 Cấu hình Tilt cho Catalog Service (Tiltfile)**

```python
# Build
custom_build(
    # Name of the container image
    ref = 'catalog-service',
    # Command to build the container image
    command = './gradlew bootBuildImage --imageName $EXPECTED_REF',
    # Files to watch that trigger a new build
    deps = ['build.gradle', 'src']
)

# Deploy
k8s_yaml(['k8s/deployment.yml', 'k8s/service.yml'])

# Manage
k8s_resource('catalog-service', port_forwards=['9001'])
```

> **Mẹo**
>
> Nếu bạn đang dùng máy ARM64 (như máy tính Apple Silicon), bạn có thể thêm tham số `--builder ghcr.io/thomasvitale/java-builder-arm64` vào lệnh `./gradlew bootBuildImage --imageName $EXPECTED_REF` để dùng phiên bản thử nghiệm của Paketo Buildpacks có hỗ trợ ARM64. Lưu ý đây là bản thử nghiệm và chưa sẵn sàng cho production. Để biết thêm, xem tài liệu trên GitHub: https://github.com/ThomasVitale/paketo-arm64.

Tiltfile cấu hình Tilt dùng đúng cách tiếp cận ta đã dùng suốt chương để build, load, deploy và publish ứng dụng trên cluster Kubernetes cục bộ. Khác biệt chính? Giờ tất cả đã tự động! Hãy thử.

Mở cửa sổ Terminal, chuyển đến thư mục gốc của dự án Catalog Service và chạy lệnh sau để khởi động Tilt:

```bash
$ tilt up
Tilt started on http://localhost:10350/
```

Tiến trình do lệnh `tilt up` khởi động sẽ tiếp tục chạy cho đến khi bạn dừng nó bằng Ctrl-C. Một trong những tính năng hữu ích của Tilt là GUI tiện lợi, nơi bạn có thể theo dõi các service do Tilt quản lý, xem log ứng dụng và kích hoạt cập nhật thủ công. Truy cập URL nơi Tilt khởi động các service của nó (mặc định là http://localhost:10350) và theo dõi quá trình Tilt thực hiện để build và deploy Catalog Service (hình 7.12). Lần đầu có thể mất một hai phút vì phải tải các thư viện Buildpacks. Những lần sau sẽ nhanh hơn nhiều.

![Hình 7.12. GUI của Tilt để theo dõi và quản lý ứng dụng](images/07-kubernetes-fundamentals-for-spring-boot/fig-12.png)

*Hình 7.12. Tilt cung cấp GUI tiện lợi để bạn theo dõi và quản lý ứng dụng.*

Ngoài việc build và deploy ứng dụng, Tilt còn kích hoạt port forwarding về máy cục bộ của bạn trên port `9001`. Hãy xác nhận ứng dụng hoạt động đúng:

```bash
$ http :9001/books
```

Tilt sẽ giữ ứng dụng đồng bộ với mã nguồn. Mỗi khi bạn thay đổi ứng dụng, Tilt sẽ kích hoạt thao tác *update* để build và deploy container image mới. Tất cả diễn ra tự động và liên tục.

> **Lưu ý**
>
> Build lại toàn bộ container image mỗi khi đổi gì đó trong code không hiệu quả lắm. Bạn có thể cấu hình Tilt chỉ đồng bộ các file đã thay đổi và upload chúng vào image hiện tại. Để làm vậy, bạn có thể dựa vào các tính năng của Spring Boot DevTools (https://mng.bz/nY8v) và Paketo Buildpacks (https://mng.bz/vo5x).

Khi test xong ứng dụng, hãy dừng tiến trình Tilt trong dự án Catalog Service và chạy lệnh sau để undeploy ứng dụng:

```bash
$ tilt down
```

#### 7.5.2 Trực quan hóa Kubernetes workload bằng Octant

Khi bạn bắt đầu deploy nhiều ứng dụng lên cluster Kubernetes, việc quản lý tất cả Kubernetes object liên quan hoặc điều tra sự cố khi chúng xảy ra có thể trở nên khó khăn. Có nhiều giải pháp để trực quan hóa và quản lý Kubernetes workload. Mục này sẽ giới thiệu Octant ([https://octant.dev](https://octant.dev/)), một “giao diện web mã nguồn mở, lấy lập trình viên làm trung tâm cho Kubernetes, cho phép bạn kiểm tra cluster Kubernetes và các ứng dụng của nó”. Bạn có thể tìm thông tin cài đặt ở mục A.4 của phụ lục A.

Tôi cho rằng bạn vẫn còn cluster Kubernetes cục bộ đã dùng ở mục trước đang chạy và PostgreSQL đã được deploy. Bạn cũng có thể deploy Catalog Service bằng cách vào thư mục gốc của dự án và chạy `tilt up`. Sau đó, mở cửa sổ Terminal mới và chạy lệnh sau:

```bash
$ octant
```

Lệnh này sẽ mở Octant Dashboard trên trình duyệt (thường tại http://localhost:7777). Hình 7.13 cho thấy Dashboard. Trang Overview cung cấp bức tranh về tất cả Kubernetes object đang chạy trong cluster. Nếu bạn đã làm theo, trong cluster sẽ có PostgreSQL và Catalog Service đang chạy.

![Hình 7.13. Giao diện web của Octant để kiểm tra cluster Kubernetes và workload](images/07-kubernetes-fundamentals-for-spring-boot/fig-13.png)

*Hình 7.13. Octant cung cấp giao diện web để kiểm tra cluster Kubernetes và các workload của nó.*

Từ trang Overview, bạn có thể mở rộng các object để xem thêm chi tiết. Ví dụ, nếu nhấp vào mục tương ứng với Pod Catalog Service, bạn sẽ xem được thông tin về object, như trong hình 7.14. Bạn cũng có thể thực hiện một số thao tác như bật port forwarding, đọc log, sửa manifest của Pod và điều tra sự cố.

![Hình 7.14. Octant cho phép xem thông tin Pod, kiểm tra log và bật port forward](images/07-kubernetes-fundamentals-for-spring-boot/fig-14.png)

*Hình 7.14. Octant cho phép bạn xem thông tin Pod dễ dàng, kiểm tra log và bật port forward.*

Hãy dành thời gian khám phá nhiều tính năng của Octant. Đây là công cụ tiện lợi bạn có thể dùng để kiểm tra và troubleshoot cluster Kubernetes cục bộ hoặc từ xa. Ta cũng sẽ dùng Octant để xem xét cluster production từ xa nơi ta deploy ứng dụng Polar Bookshop. Hiện tại, hãy đóng Octant bằng cách dừng tiến trình của nó với Ctrl-C.

Khi xong, bạn có thể dừng tiến trình Tilt trong dự án Catalog Service và chạy `tilt down` để undeploy ứng dụng. Sau đó vào repository `polar-deployment`, chuyển đến thư mục kubernetes/platform/development và xóa bản cài PostgreSQL bằng `kubectl delete -f services`. Cuối cùng, dừng cluster như sau:

```bash
$ minikube stop --profile polar
```

### 7.6 Deployment pipeline: Kiểm tra hợp lệ Kubernetes manifest

Chương 3 đã giới thiệu khái niệm deployment pipeline và tầm quan trọng của nó trong cách tiếp cận continuous delivery để phân phối phần mềm nhanh chóng, tin cậy và an toàn. Đến giờ ta đã tự động hóa phần đầu của deployment pipeline: commit stage. Sau khi lập trình viên commit code mới vào mainline, stage này đi qua build, unit test, integration test, static code analysis và đóng gói. Cuối stage, một application artifact có thể thực thi được publish vào artifact repository. Đó là một *release candidate*.

Trong chương này, bạn đã học cách deploy ứng dụng Spring Boot trên Kubernetes bằng cách tiếp cận declarative dựa trên *resource manifest*. Chúng là nền tảng cho việc deploy thành công release candidate lên Kubernetes, nên ta cần đảm bảo tính đúng đắn của chúng. Mục này sẽ chỉ bạn cách kiểm tra hợp lệ Kubernetes manifest như một phần của commit stage.

#### 7.6.1 Kiểm tra hợp lệ Kubernetes manifest trong commit stage

Suốt chương này, ta đã làm việc với resource manifest để tạo Deployment và Service trong cluster Kubernetes. *Manifest* là “đặc tả của một Kubernetes API object theo định dạng JSON hoặc YAML”. Nó chỉ định “desired state của một object mà Kubernetes sẽ duy trì khi bạn apply manifest” (https://kubernetes.io/docs/reference/glossary).

Vì manifest chỉ định desired state của object, ta nên đảm bảo đặc tả của mình tuân thủ API do Kubernetes cung cấp. Nên tự động hóa việc kiểm tra này trong commit stage của deployment pipeline để nhận phản hồi nhanh khi có lỗi (thay vì chờ đến acceptance stage, khi ta cần dùng các manifest đó để deploy ứng dụng lên cluster Kubernetes). Hình 7.15 minh họa các bước chính của commit stage sau khi bổ sung việc kiểm tra hợp lệ Kubernetes manifest.

![Hình 7.15. Commit stage có thêm bước kiểm tra Kubernetes manifest](images/07-kubernetes-fundamentals-for-spring-boot/fig-15.png)

*Hình 7.15. Khi Kubernetes manifest nằm trong repository của ứng dụng, một bước mới được thêm vào commit stage để kiểm tra chúng.*

Có một số cách kiểm tra Kubernetes manifest theo Kubernetes API. Ta sẽ dùng Kubeval ([www.kubeval.com](http://www.kubeval.com/)), một công cụ mã nguồn mở. Bạn có thể tìm thông tin cài đặt ở mục A.4 của phụ lục A.

Hãy xem nó hoạt động ra sao. Mở cửa sổ Terminal và chuyển đến thư mục gốc của dự án Catalog Service (catalog-service). Sau đó dùng lệnh `kubeval` để kiểm tra các Kubernetes manifest trong thư mục k8s (`-d k8s`). Cờ `--strict` không cho phép thêm các property không được định nghĩa trong schema của object:

```text
$ kubeval --strict -d k8s

PASS - k8s/deployment.yml contains a valid Deployment (catalog-service)
PASS - k8s/service.yml contains a valid Service (catalog-service)
```

Ở mục tiếp theo, bạn sẽ xem cách dùng Kubeval trong workflow commit stage mà ta đã hiện thực bằng GitHub Actions.

#### 7.6.2 Tự động hóa việc kiểm tra Kubernetes manifest bằng GitHub Actions

GitHub Actions là workflow engine ta đã dùng để hiện thực commit stage cho deployment pipeline của Catalog Service. Hãy mở rộng nó để thêm bước kiểm tra Kubernetes manifest, như minh họa ở hình 7.15.

Vào dự án Catalog Service (catalog-service) và mở file commit-stage.yml trong thư mục .github/workflows. Để hiện thực bước kiểm tra, ta sẽ dựa vào một action do Stefan Prodan xây dựng. Ông là maintainer của FluxCD, một dự án đang ở giai đoạn incubating của CNCF cung cấp giải pháp continuous deployment trên Kubernetes dựa trên các nguyên tắc GitOps. Action này cho phép cài các phiên bản cụ thể của những công cụ hữu ích liên quan đến Kubernetes. Ta sẽ cấu hình action để cài kubectl và Kubeval.

**Listing 7.7 Kiểm tra hợp lệ Kubernetes manifest cho Catalog Service**

```yaml
name: Commit Stage
on: push
...

jobs:
  build:
    name: Build and Test
    ...
    steps:
      ...
      - name: Validate Kubernetes manifests
        uses: stefanprodan/kube-tools@v1  ❶
        with:
          kubectl: 1.24.3  ❷
          kubeval: 0.16.1  ❸
          command: |
            kubeval --strict -d k8s  ❹
  package:
    ...
```

❶ Một action có khả năng cài các công cụ hữu ích để làm việc với Kubernetes

❷ Đưa Kubernetes CLI vào phần cài đặt

❸ Đưa Kubeval vào phần cài đặt

❹ Dùng Kubeval để kiểm tra các Kubernetes manifest trong thư mục k8s

Sau khi cập nhật file commit-stage.yml với bước kiểm tra bổ sung, bạn có thể commit và push thay đổi lên repository `catalog-service` trên GitHub và xác nhận workflow commit stage hoàn thành thành công, nghĩa là những gì bạn đưa vào manifest tuân thủ Kubernetes API.

> **Polar Labs**
>
> Hãy áp dụng những gì bạn học ở chương này cho Config Service và chuẩn bị ứng dụng để deploy.
>
> 1. Cấu hình graceful shutdown và grace period cho ứng dụng.
> 2. Viết Deployment manifest và Service manifest để deploy Config Service lên cluster Kubernetes.
> 3. Cập nhật commit stage của deployment pipeline cho Config Service để kiểm tra Kubernetes manifest.
> 4. Cấu hình Deployment của Catalog Service với URL của Config Service qua biến môi trường `SPRING_CLOUD_CONFIG_URI`, dựa vào tính năng service discovery native của Kubernetes.
> 5. Cấu hình Tilt để tự động hóa việc deploy Config Service vào cluster Kubernetes cục bộ được bootstrap bằng minikube.
>
> Khi xong, hãy thử deploy tất cả thành phần của hệ thống Polar Bookshop mà ta đã xây dựng đến giờ, và kiểm tra status của chúng trong Octant. Bạn có thể xem thư mục Chapter07/ 07-end trong repository code đi kèm sách để kiểm tra kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action).
>
> Chúc mừng!

### Tóm tắt

- Docker hoạt động tốt khi chạy container một instance trên một máy. Khi hệ thống cần các thuộc tính như scalability và resilience, bạn có thể dùng Kubernetes.
- Kubernetes cung cấp mọi tính năng để scale container trên một cluster gồm nhiều máy, đảm bảo resilience cả khi một container hỏng lẫn khi một máy ngừng hoạt động.
- Pod là đơn vị deploy nhỏ nhất trong Kubernetes.
- Thay vì tạo Pod trực tiếp, bạn có thể dùng object Deployment để khai báo desired state cho ứng dụng, và Kubernetes sẽ đảm bảo actual state khớp với nó. Điều đó bao gồm việc luôn có đúng số replica mong muốn đang chạy.
- Cloud là môi trường động, topology liên tục thay đổi. Service discovery và load balancing cho phép bạn thiết lập tương tác giữa các service một cách linh động, được quản lý hoặc ở phía client (ví dụ dùng Spring Cloud Netflix Eureka) hoặc ở phía server (ví dụ dùng Kubernetes).
- Kubernetes cung cấp tính năng service discovery và load balancing native mà bạn có thể dùng qua object Service.
- Mỗi tên Service có thể dùng làm DNS name. Kubernetes sẽ phân giải tên đó thành địa chỉ IP của Service và cuối cùng chuyển tiếp request tới một trong các instance đang sẵn sàng.
- Bạn có thể deploy ứng dụng Spring Boot lên cluster Kubernetes bằng cách định nghĩa hai YAML manifest: một cho object Deployment và một cho object Service.
- Client kubectl cho phép bạn tạo object từ file bằng lệnh `kubectl apply -f <your-file.yml>`.
- Ứng dụng cloud native nên disposable (fast startup và graceful shutdown) và stateless (dựa vào data service để lưu state).
- Graceful shutdown được cả Spring Boot và Kubernetes hỗ trợ và là khía cạnh thiết yếu của ứng dụng scalable.
- Kubernetes dùng ReplicaSet controller để replicate các Pod ứng dụng và giữ chúng chạy.
- Tilt là công cụ tự động hóa workflow phát triển cục bộ với Kubernetes: bạn làm việc trên ứng dụng còn Tilt lo build image, deploy vào cluster Kubernetes cục bộ và giữ nó luôn cập nhật mỗi khi bạn đổi gì đó trong code.
- Bạn có thể khởi động Tilt cho dự án bằng `tilt up`.
- Dashboard của Octant cho phép bạn trực quan hóa Kubernetes workload.
- Octant là công cụ tiện lợi không chỉ để kiểm tra và troubleshoot cluster Kubernetes cục bộ mà cả cluster từ xa.
- Kubeval là công cụ tiện lợi để kiểm tra hợp lệ Kubernetes manifest. Nó đặc biệt hữu ích khi được đưa vào deployment pipeline.
