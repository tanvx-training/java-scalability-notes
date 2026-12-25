# Phụ lục B. Kubernetes trong production với DigitalOcean

Phụ lục này gồm các nội dung

- Chạy một Kubernetes cluster trên DigitalOcean
- Chạy database PostgreSQL trên DigitalOcean
- Chạy Redis trên DigitalOcean
- Chạy RabbitMQ bằng một Kubernetes Operator
- Chạy Keycloak bằng một Helm chart

Kubernetes là chuẩn de facto để deploy và quản lý các workload container hóa. Xuyên suốt cuốn sách, ta đã dựa vào một Kubernetes cluster local để deploy ứng dụng và service trong hệ thống Polar Bookshop. Cho production, ta cần thứ khác.

Mọi nhà cung cấp cloud lớn đều có dịch vụ managed Kubernetes. Trong phụ lục này, bạn sẽ thấy cách dùng DigitalOcean để dựng một Kubernetes cluster. Ta cũng sẽ dựa vào các managed service khác do nền tảng cung cấp, gồm PostgreSQL và Redis. Cuối cùng, phụ lục này sẽ hướng dẫn bạn deploy RabbitMQ và Keycloak trực tiếp trong Kubernetes.

Trước khi tiếp tục, bạn cần bảo đảm mình có tài khoản DigitalOcean. Khi đăng ký, DigitalOcean cho dùng thử miễn phí 60 ngày với 100 USD credit, quá đủ để làm qua các ví dụ ở Chương 15. Làm theo hướng dẫn trên website chính thức để tạo tài khoản và bắt đầu dùng thử (https://try.digitalocean.com/freetrialoffer).

> **Lưu ý**
>
> Source code repository đi kèm sách này có thêm hướng dẫn thiết lập Kubernetes cluster trên một vài cloud platform khác, phòng khi bạn muốn dùng thứ khác ngoài DigitalOcean.

Có hai cách chính để tương tác với nền tảng DigitalOcean. Cách đầu là qua web portal ([https://cloud.digitalocean.com](https://cloud.digitalocean.com/)), rất tiện để khám phá các dịch vụ có sẵn và tính năng của chúng. Cách thứ hai là qua doctl, DigitalOcean CLI. Đó là thứ ta sẽ dùng trong các phần sau.

Bạn có thể tìm hướng dẫn cài doctl trên website chính thức ([https://docs.digitalocean.com/reference/doctl/how-to/install](https://docs.digitalocean.com/reference/doctl/how-to/install)). Nếu dùng macOS hoặc Linux, bạn có thể cài dễ dàng bằng Homebrew:

```bash
$ brew install doctl
```

Bạn có thể làm theo các hướng dẫn tiếp theo trên cùng trang doctl đó để sinh API token và cấp cho doctl quyền truy cập tài khoản DigitalOcean.

> **Lưu ý**
>
> Trong một tình huống production thực tế, bạn sẽ tự động hóa các tác vụ quản lý nền tảng bằng công cụ như Terraform hoặc Crossplane. Việc đó thường là trách nhiệm của platform team, không phải lập trình viên ứng dụng, nên tôi sẽ không làm tăng độ phức tạp ở đây bằng cách giới thiệu thêm một công cụ. Thay vào đó ta dùng trực tiếp DigitalOcean CLI. Nếu quan tâm đến Terraform, Manning có một cuốn sách về chủ đề này: *Terraform in Action* của Scott Winkler (Manning, 2021; https://www.manning.com/books/terraform-in-action). Với Crossplane, tôi khuyên đọc Chương 4 của *Continuous Delivery for Kubernetes* của Mauricio Salatino (https://livebook.manning.com/book/continuous-delivery-for-kubernetes/chapter-4).

### B.1 Chạy một Kubernetes cluster trên DigitalOcean

Tài nguyên đầu tiên ta cần tạo trên DigitalOcean là một Kubernetes cluster. Bạn có thể dựa vào khả năng IaaS của nền tảng và tự cài Kubernetes cluster trên virtual machine. Thay vào đó, ta sẽ leo lên bậc thang abstraction và chọn giải pháp do nền tảng quản lý. Khi dùng DigitalOcean Kubernetes (https://docs.digitalocean.com/products/kubernetes), nền tảng sẽ lo nhiều mối quan tâm về hạ tầng, để lập trình viên chúng ta tập trung hơn vào phát triển ứng dụng.

Bạn có thể tạo Kubernetes cluster mới một cách đơn giản bằng doctl. Tôi đã hứa rằng ta sẽ deploy Polar Bookshop lên một môi trường production thật, và ta sẽ làm đúng vậy, dù tôi sẽ không yêu cầu bạn định cỡ và cấu hình cluster như tôi sẽ làm trong tình huống thực.

Trước hết, thiết lập Kubernetes cluster không phải trách nhiệm của lập trình viên mà là việc của platform team. Thứ hai, để hiểu đầy đủ cấu hình sẽ cần trình bày Kubernetes sâu hơn mức cuốn sách này cung cấp. Thứ ba, tôi không muốn bạn phải trả thêm chi phí trên DigitalOcean vì dùng nhiều tài nguyên tính toán và dịch vụ. Tối ưu chi phí là một thuộc tính cloud áp dụng cho ứng dụng thật. Tuy nhiên, nó có thể trở nên tốn kém nếu bạn đang thử nghiệm hoặc chạy ứng dụng demo. Hãy để mắt đến tài khoản DigitalOcean để theo dõi khi nào bản dùng thử miễn phí và 100 USD credit hết hạn.

Mỗi tài nguyên cloud có thể được tạo trong một data center ở một khu vực địa lý cụ thể. Để có hiệu năng tốt hơn, tôi khuyên chọn khu vực gần bạn. Tôi sẽ dùng “Amsterdam 3” (`ams3`), nhưng bạn có thể xem danh sách đầy đủ các region bằng lệnh sau:

```bash
$ doctl k8s options regions
```

Hãy khởi tạo một Kubernetes cluster bằng DigitalOcean Kubernetes (DOKS). Nó gồm ba worker node, mà bạn có thể quyết định thông số kỹ thuật. Bạn có thể chọn giữa các tùy chọn khác nhau về CPU, bộ nhớ và kiến trúc. Tôi sẽ dùng node có 2 vCPU và 4 GB bộ nhớ:

```bash
$ doctl k8s cluster create polar-cluster \  ❶
    --node-pool "name=basicnp;size=s-2vcpu-4gb;count=3;label=type=basic" \  ❷
    --region <your_region>  ❸
```

❶ Định nghĩa tên cluster cần tạo

❷ Cung cấp thông số yêu cầu cho các worker node

❸ Region của data center bạn chọn, như “ams3”

> **Lưu ý**
>
> Nếu muốn biết thêm về các tùy chọn compute và giá, bạn có thể dùng lệnh `doctl compute size list`.

Việc provision cluster mất vài phút. Cuối cùng, nó sẽ in ra ID duy nhất được gán cho cluster. Hãy ghi lại, vì bạn sẽ cần sau này. Bạn có thể lấy cluster ID bất kỳ lúc nào bằng lệnh sau (tôi đã lọc kết quả cho dễ đọc):

```bash
$ doctl k8s cluster list

ID              Name             Region    Status     Node Pools
<cluster-id>    polar-cluster    ams3      running    basicnp
```

Khi provision cluster xong, doctl cũng cấu hình context cho Kubernetes CLI để bạn tương tác với cluster đang chạy trên DigitalOcean từ máy tính của mình, tương tự những gì bạn đã làm với cluster local. Bạn có thể kiểm tra context hiện tại của kubectl bằng lệnh sau:

```bash
$ kubectl config current-context
```

> **Lưu ý**
>
> Nếu muốn đổi context, bạn có thể chạy `kubectl config use-context <context-name>`.

Khi cluster đã được provision, bạn có thể lấy thông tin về các worker node như sau:

```bash
$ kubectl get nodes

NAME       STATUS   ROLES    AGE     VERSION
<node-1>   Ready    <none>   2m34s   v1.24.3
<node-2>   Ready    <none>   2m36s   v1.24.3
<node-3>   Ready    <none>   2m26s   v1.24.3
```

Bạn còn nhớ dashboard Octant đã dùng để trực quan hóa workload trên Kubernetes cluster local không? Giờ bạn cũng có thể dùng nó để lấy thông tin về cluster trên DigitalOcean. Mở cửa sổ Terminal và khởi động Octant bằng lệnh sau:

```bash
$ octant
```

Octant sẽ mở trong trình duyệt và hiển thị dữ liệu từ Kubernetes context hiện tại, tức là cluster trên DigitalOcean. Từ menu phía trên bên phải, bạn có thể chuyển giữa các context qua hộp drop-down, như ở hình B.1.

![Hình B.1. Octant trực quan hóa workload từ các Kubernetes cluster khác nhau bằng cách chuyển context](images/B-kubernetes-in-production-with-digitalocean/fig-01.png)

*Hình B.1. Octant cho phép trực quan hóa workload từ các Kubernetes cluster khác nhau bằng cách chuyển context.*

Như tôi đã nói ở Chương 9, Kubernetes không đi kèm sẵn Ingress Controller; việc cài đặt là của bạn. Vì ta sẽ dựa vào tài nguyên Ingress để cho phép traffic từ internet công cộng vào cluster, ta cần cài một Ingress Controller. Hãy cài đúng thứ đã dùng ở local: ingress-nginx.

Trong repository `polar-deployment`, tạo thư mục mới kubernetes/platform/production, và copy nội dung từ thư mục Chapter15/15-end/polar-deployment/kubernetes/platform/production trong source code repository đi kèm sách.

Sau đó mở cửa sổ Terminal, chuyển đến thư mục kubernetes/platform/production/ingress-nginx trong dự án polar-deployment và chạy lệnh sau để deploy ingress-nginx lên Kubernetes cluster production:

```bash
$ ./deploy.sh
```

Cứ mở file ra xem các lệnh bên trong trước khi chạy.

> **Lưu ý**
>
> Có thể bạn cần làm cho script thực thi được trước bằng lệnh `chmod +x deploy.sh`.

Ở phần tiếp theo, bạn sẽ thấy cách khởi tạo database PostgreSQL trên DigitalOcean.

### B.2 Chạy database PostgreSQL trên DigitalOcean

Trong phần lớn cuốn sách, bạn đã chạy các instance database PostgreSQL dưới dạng container, cả trong Docker lẫn trong Kubernetes cluster local. Trong production, ta muốn tận dụng nền tảng và dùng dịch vụ managed PostgreSQL do DigitalOcean cung cấp (https://docs.digitalocean.com/products/databases/postgresql).

Các ứng dụng ta phát triển xuyên suốt sách là cloud native và tuân theo phương pháp luận 15-Factor. Vì vậy, chúng coi backing service như attached resource có thể thay thế mà không cần đổi gì trong code ứng dụng. Hơn nữa, ta đã tuân theo nguyên tắc environment parity và dùng database PostgreSQL thật cho cả phát triển lẫn testing, cũng chính là database ta muốn dùng trong production.

Chuyển từ container PostgreSQL chạy ở môi trường local sang managed service có high availability, scalability và resilience chỉ là chuyện đổi giá trị của vài configuration property cho Spring Boot. Tuyệt không?

Trước hết, tạo một server PostgreSQL mới tên `polar-postgres`, như trong đoạn code sau. Ta sẽ dùng PostgreSQL 14, cùng phiên bản đã dùng cho phát triển và testing. Nhớ thay `<your_region>` bằng khu vực địa lý bạn muốn dùng. Nên trùng với region đã dùng cho Kubernetes cluster. Trường hợp của tôi là `ams3`:

```bash
$ doctl databases create polar-db \
    --engine pg \
    --region <your_region> \
    --version 14
```

Việc provision database server mất vài phút. Bạn có thể kiểm tra trạng thái cài đặt bằng lệnh sau (tôi đã lọc kết quả cho dễ đọc):

```bash
$ doctl databases list

ID               Name        Engine    Version    Region    Status
<polar-db-id>    polar-db    pg        14         ams3      online
```

Khi database ở trạng thái `online`, database server đã sẵn sàng. Ghi lại ID của database server. Bạn sẽ cần sau này.

Để giảm các attack vector không cần thiết, bạn có thể cấu hình firewall để server PostgreSQL chỉ truy cập được từ Kubernetes cluster đã tạo trước đó. Còn nhớ tôi đã bảo bạn ghi lại resource ID của PostgreSQL và Kubernetes chứ? Dùng chúng trong lệnh sau để cấu hình firewall và bảo vệ truy cập đến database server:

```bash
$ doctl databases firewalls append <postgres_id> --rule k8s:<cluster_id>
```

Tiếp theo, hãy tạo hai database cho Catalog Service (`polardb_catalog`) và Order Service (`polardb_order`). Nhớ thay `<postgres_id>` bằng resource ID PostgreSQL của bạn:

```bash
$ doctl databases db create <postgres_id> polardb_catalog
$ doctl databases db create <postgres_id> polardb_order
```

Cuối cùng, lấy thông tin để kết nối đến PostgreSQL. Nhớ thay `<postgres_id>` bằng resource ID PostgreSQL của bạn:

```bash
$ doctl databases connection <postgres_id> --format Host,Port,User,Password

Host         Port         User         Password
<db-host>    <db-port>    <db-user>    <db-password>
```

Trước khi kết thúc phần này, hãy tạo vài Secret trong Kubernetes cluster chứa credential PostgreSQL mà hai ứng dụng cần. Trong tình huống thực tế, ta nên tạo user riêng cho hai ứng dụng và cấp quyền hạn chế. Để đơn giản, ta dùng tài khoản admin cho cả hai.

Trước hết, tạo một Secret cho Catalog Service bằng thông tin do lệnh `doctl` trước đó trả về:

```bash
$ kubectl create secret generic polar-postgres-catalog-credentials \
    --from-literal=spring.datasource.url=jdbc:postgresql://<postgres_host>:<postgres_port>/polardb_catalog \
    --from-literal=spring.datasource.username=<postgres_username> \
    --from-literal=spring.datasource.password=<postgres_password>
```

Tương tự, tạo một Secret cho Order Service. Chú ý cú pháp hơi khác mà Spring Data R2DBC yêu cầu cho URL:

```bash
$ kubectl create secret generic polar-postgres-order-credentials \
    --from-literal="spring.flyway.url=jdbc:postgresql://<postgres_host>:<postgres_port>/polardb_order" \
    --from-literal="spring.r2dbc.url=r2dbc:postgresql://<postgres_host>:<postgres_port>/polardb_order?ssl=true&sslMode=require" \
    --from-literal=spring.r2dbc.username=<postgres_username> \
    --from-literal=spring.r2dbc.password=<postgres_password>
```

Vậy là xong phần PostgreSQL. Ở phần tiếp theo, bạn sẽ thấy cách khởi tạo Redis bằng DigitalOcean.

### B.3 Chạy Redis trên DigitalOcean

Trong phần lớn cuốn sách, bạn đã chạy các instance Redis dưới dạng container, cả trong Docker lẫn trong Kubernetes cluster local. Trong production, ta muốn tận dụng nền tảng và dùng dịch vụ managed Redis do DigitalOcean cung cấp (https://docs.digitalocean.com/products/databases/redis/).

Một lần nữa, vì tuân theo phương pháp luận 15-Factor, ta có thể thay Redis backing service mà Edge Service dùng mà không đổi gì trong code ứng dụng. Ta chỉ cần đổi vài configuration property cho Spring Boot.

Trước hết, tạo một server Redis mới tên `polar-redis` như trong đoạn code sau. Ta sẽ dùng Redis 7, cùng phiên bản đã dùng cho phát triển và testing. Nhớ thay `<your_region>` bằng khu vực địa lý bạn muốn dùng. Nên trùng với region đã dùng cho Kubernetes cluster. Trường hợp của tôi là `ams3`:

```bash
$ doctl databases create polar-redis \
    --engine redis \
    --region <your_region> \
    --version 7
```

Việc provision server Redis mất vài phút. Bạn có thể kiểm tra trạng thái cài đặt bằng lệnh sau (tôi đã lọc kết quả cho dễ đọc):

```text
$ doctl databases list

ID               Name           Engine    Version    Region    Status
<redis-db-id>    polar-redis    redis     7          ams3      creating
```

Khi server ở trạng thái `online`, server Redis đã sẵn sàng. Ghi lại resource ID của Redis. Bạn sẽ cần sau này.

Để giảm các attack vector không cần thiết, ta có thể cấu hình firewall để server Redis chỉ truy cập được từ Kubernetes cluster đã tạo trước đó. Còn nhớ tôi đã bảo bạn ghi lại resource ID của Redis và Kubernetes chứ? Dùng chúng trong lệnh sau để cấu hình firewall và bảo vệ truy cập đến server Redis:

```bash
$ doctl databases firewalls append <redis_id> --rule k8s:<cluster_id>
```

Cuối cùng, lấy thông tin để kết nối đến Redis. Nhớ thay `<redis_id>` bằng resource ID Redis của bạn:

```bash
$ doctl databases connection <redis_id> --format Host,Port,User,Password

Host            Port            User            Password
<redis-host>    <redis-port>    <redis-user>    <redis-password>
```

Trước khi kết thúc phần này, hãy tạo một Secret trong Kubernetes cluster chứa credential Redis mà Edge Service cần. Trong tình huống thực tế, ta nên tạo user riêng cho ứng dụng và cấp quyền hạn chế. Để đơn giản, ta dùng tài khoản mặc định. Điền vào Secret thông tin do lệnh `doctl` trước đó trả về:

```bash
$ kubectl create secret generic polar-redis-credentials \
    --from-literal=spring.redis.host=<redis_host> \
    --from-literal=spring.redis.port=<redis_port> \
    --from-literal=spring.redis.username=<redis_username> \
    --from-literal=spring.redis.password=<redis_password> \
    --from-literal=spring.redis.ssl=true
```

Vậy là xong phần Redis. Phần sau sẽ trình bày cách deploy RabbitMQ bằng Kubernetes Operator.

### B.4 Chạy RabbitMQ bằng một Kubernetes Operator

Ở các phần trước, ta đã khởi tạo và cấu hình server PostgreSQL và Redis do nền tảng cung cấp và quản lý. Ta không làm tương tự cho RabbitMQ được vì DigitalOcean không có dịch vụ RabbitMQ, giống các nhà cung cấp cloud khác như Azure hay GCP.

Một cách phổ biến và tiện lợi để deploy và quản lý các service như RabbitMQ trong Kubernetes cluster là dùng pattern *operator*. Operator là “các phần mở rộng phần mềm cho Kubernetes, sử dụng custom resource để quản lý ứng dụng và các thành phần của chúng” (https://kubernetes.io/docs/concepts/extend-kubernetes/operator).

Hãy nghĩ về RabbitMQ. Để dùng trong production, bạn cần cấu hình nó cho high availability và resilience. Tùy workload, bạn có thể muốn scale nó một cách linh động. Khi có phiên bản mới của phần mềm, bạn cần một cách đáng tin cậy để nâng cấp service và migrate các construct và dữ liệu hiện có. Bạn có thể làm mọi tác vụ đó bằng tay. Hoặc bạn có thể dùng một Operator để nắm bắt mọi yêu cầu vận hành đó và chỉ thị Kubernetes tự động lo liệu. Trên thực tế, Operator là một ứng dụng chạy trên Kubernetes và tương tác với API của nó để thực hiện chức năng của mình.

Dự án RabbitMQ cung cấp một Operator chính thức để chạy event broker trên Kubernetes cluster ([www.rabbitmq.com](http://www.rabbitmq.com/)). Tôi đã cấu hình sẵn mọi tài nguyên cần thiết để dùng RabbitMQ Kubernetes Operator và chuẩn bị một script để deploy nó.

Mở cửa sổ Terminal, vào dự án Polar Deployment (polar-deployment) và chuyển đến thư mục kubernetes/platform/production/rabbitmq. Bạn hẳn đã copy thư mục đó vào repository của mình khi cấu hình Kubernetes cluster. Nếu chưa, hãy làm ngay từ source code repository đi kèm sách này (Chapter15/15-end/polar-deployment/platform/production/rabbitmq).

Sau đó chạy lệnh sau để deploy RabbitMQ lên Kubernetes cluster production:

```bash
$ ./deploy.sh
```

Cứ mở file ra xem các lệnh bên trong trước khi chạy.

> **Lưu ý**
>
> Có thể bạn cần làm cho script thực thi được trước bằng lệnh `chmod +x deploy.sh`.

Script sẽ in ra chi tiết về mọi thao tác đã thực hiện để deploy RabbitMQ. Cuối cùng, nó sẽ tạo một Secret `polar-rabbitmq-credentials` chứa credential mà Order Service và Dispatcher Service cần để truy cập RabbitMQ. Bạn có thể kiểm tra Secret đã được tạo thành công như sau:

```bash
$ kubectl get secrets polar-rabbitmq-credentials
```

RabbitMQ broker được deploy trong namespace riêng `rabbitmq-system`. Ứng dụng có thể tương tác với nó tại `polar-rabbitmq.rabbitmq-system.svc.cluster.local` trên port `5672`.

Vậy là xong phần RabbitMQ. Ở phần tiếp theo, bạn sẽ thấy cách deploy một server Keycloak lên Kubernetes cluster production.

### B.5 Chạy Keycloak bằng một Helm chart

Cũng như với RabbitMQ, DigitalOcean không cung cấp dịch vụ managed Keycloak. Dự án Keycloak đang phát triển một Operator, nhưng tại thời điểm viết sách nó vẫn ở bản beta, nên ta sẽ deploy bằng cách khác: Helm chart.

Hãy coi Helm như một package manager. Để cài phần mềm trên máy tính, bạn sẽ dùng một trong các package manager của hệ điều hành, như apt (Ubuntu), Homebrew (macOS) hay Chocolatey (Windows). Trong Kubernetes bạn có thể dùng Helm tương tự, nhưng chúng được gọi là *chart* thay vì *package*.

Hãy cài Helm trên máy tính. Bạn có thể tìm hướng dẫn trên website chính thức ([https://helm.sh](https://helm.sh/)). Nếu dùng macOS hoặc Linux, bạn có thể cài Helm bằng Homebrew:

```bash
$ brew install helm
```

Tôi đã cấu hình sẵn mọi tài nguyên cần thiết để dùng Keycloak Helm chart do Bitnami cung cấp ([https://bitnami.com](https://bitnami.com/)), và chuẩn bị một script để deploy nó. Mở cửa sổ Terminal, vào dự án Polar Deployment (polar-deployment) và chuyển đến thư mục kubernetes/platform/production/keycloak. Bạn hẳn đã copy thư mục đó vào repository của mình khi cấu hình Kubernetes cluster. Nếu chưa, hãy làm ngay từ source code repository đi kèm sách này (Chapter15/15-end/polar-deployment/platform/production/keycloak).

Sau đó chạy lệnh sau để deploy Keycloak lên Kubernetes cluster production:

```bash
$ ./deploy.sh
```

Cứ mở file ra xem các lệnh bên trong trước khi chạy.

> **Lưu ý**
>
> Có thể bạn cần làm cho script thực thi được trước bằng lệnh `chmod +x deploy.sh`.

Script sẽ in ra chi tiết về mọi thao tác đã thực hiện để deploy Keycloak, cùng username và password admin để bạn truy cập Keycloak Admin Console. Bạn có thể đổi password sau lần đăng nhập đầu. Ghi lại credential, vì có thể bạn sẽ cần sau này. Việc deploy có thể mất vài phút, nên đây là lúc tốt để nghỉ một chút và uống một thức uống bạn thích như phần thưởng cho mọi thứ đã đạt được đến giờ. Làm tốt lắm!

Cuối cùng, script sẽ tạo một Secret `polar-keycloak-client-credentials` chứa Client secret mà Edge Service cần để xác thực với Keycloak. Bạn có thể kiểm tra Secret đã được tạo thành công như sau. Giá trị được script sinh ngẫu nhiên:

```bash
$ kubectl get secrets polar-keycloak-client-credentials
```

> **Lưu ý**
>
> Keycloak Helm chart khởi động một instance PostgreSQL bên trong cluster và dùng nó để lưu dữ liệu của Keycloak. Ta đã có thể tích hợp nó với dịch vụ PostgreSQL do DigitalOcean quản lý, nhưng cấu hình phía Keycloak sẽ khá phức tạp. Nếu muốn dùng database PostgreSQL bên ngoài, bạn có thể tham khảo tài liệu Keycloak Helm chart (https://bitnami.com/stack/keycloak/helm).

Server Keycloak được deploy trong namespace riêng `keycloak-system`. Từ bên trong cluster, ứng dụng có thể tương tác với nó tại `polar-keycloak.keycloak-system.svc.cluster.local` trên port `8080`. Nó cũng được expose ra ngoài cluster qua một địa chỉ IP công cộng. Bạn có thể tìm địa chỉ IP bên ngoài bằng lệnh sau:

```bash
$ kubectl get service polar-keycloak -n keycloak-system

NAME             TYPE           CLUSTER-IP       EXTERNAL-IP
polar-keycloak   LoadBalancer   10.245.191.181   <external-ip>
```

Nền tảng có thể mất vài phút để provision load balancer. Trong lúc provision, cột `EXTERNAL-IP` sẽ hiện trạng thái `<pending>`. Đợi và thử lại cho đến khi thấy địa chỉ IP. Ghi lại nó, vì ta sẽ dùng trong nhiều tình huống.

Vì Keycloak được expose qua load balancer công cộng, bạn có thể dùng địa chỉ IP bên ngoài để truy cập Admin Console. Mở trình duyệt, truy cập http://<external-ip>/admin và đăng nhập bằng credential mà script deploy trước đó trả về.

Giờ bạn đã có tên DNS công cộng cho Keycloak, bạn có thể định nghĩa vài Secret để cấu hình việc tích hợp Keycloak trong Edge Service (OAuth2 Client), Catalog Service và Order Service (OAuth2 Resource Server). Mở cửa sổ Terminal, chuyển đến thư mục kubernetes/platform/production/keycloak trong dự án polar-deployment và chạy lệnh sau để tạo các Secret mà ứng dụng sẽ dùng để tích hợp với Keycloak. Cứ mở file ra xem các lệnh bên trong trước khi chạy. Nhớ thay `<external-ip>` bằng địa chỉ IP bên ngoài được gán cho server Keycloak:

```bash
$ ./create-secrets.sh http://<external-ip>/realms/PolarBookshop
```

Vậy là xong phần Keycloak. Phần sau sẽ chỉ cho bạn cách deploy Polar UI lên cluster production.

### B.6 Chạy Polar UI

Polar UI là một single-page application xây bằng Angular và được NGINX phục vụ. Như bạn đã thấy ở Chương 11, tôi đã chuẩn bị sẵn một container image để deploy ứng dụng này, vì phát triển frontend nằm ngoài phạm vi sách.

Mở cửa sổ Terminal, vào dự án Polar Deployment (polar-deployment) và chuyển đến thư mục kubernetes/platform/production/polar-ui. Bạn hẳn đã copy thư mục đó vào repository của mình khi cấu hình Kubernetes cluster. Nếu chưa, hãy làm ngay từ source code repository đi kèm sách này (Chapter15/15-end/polar-deployment/platform/production/polar-ui).

Sau đó chạy lệnh sau để deploy Polar UI lên Kubernetes cluster production. Cứ mở file ra xem các lệnh bên trong trước khi chạy:

```bash
$ ./deploy.sh
```

> **Lưu ý**
>
> Có thể bạn cần làm cho script thực thi được trước bằng lệnh `chmod +x deploy.sh`.

Giờ Polar UI và mọi platform service chính đã chạy, bạn có thể đọc tiếp Chương 15 và hoàn tất cấu hình tất cả ứng dụng Spring Boot trong Polar Bookshop để deploy production.

### B.7 Xóa toàn bộ tài nguyên cloud

Khi đã thử nghiệm xong dự án Polar Bookshop, làm theo hướng dẫn trong phần này để xóa mọi tài nguyên cloud đã tạo trên DigitalOcean. Việc đó rất quan trọng để tránh phát sinh chi phí ngoài dự kiến.

Trước hết, xóa Kubernetes cluster:

```bash
$ doctl k8s cluster delete polar-cluster
```

Tiếp theo, xóa các database PostgreSQL và Redis. Bạn cần biết ID của chúng trước, nên chạy lệnh này để lấy thông tin đó:

```text
$ doctl databases list

ID               Name           Engine    Version    Region    Status
<polar-db-id>    polar-db       pg        14         ams3      online
<redis-db-id>    polar-redis    redis     7          ams3      creating
```

Sau đó xóa cả hai bằng các resource identifier mà lệnh trước trả về:

```bash
$ doctl databases delete <polar-db-id>
$ doctl databases delete <redis-db-id>
```

Cuối cùng, mở trình duyệt, vào giao diện web DigitalOcean ([https://cloud.digitalocean.com](https://cloud.digitalocean.com/)) và duyệt qua các nhóm tài nguyên cloud khác nhau trong tài khoản để xác nhận không còn dịch vụ nào tồn đọng. Nếu có, hãy xóa chúng. Có thể có load balancer hoặc persistent volume được tạo như tác dụng phụ của việc tạo cluster hay database, và có thể chưa bị các lệnh trước xóa.
