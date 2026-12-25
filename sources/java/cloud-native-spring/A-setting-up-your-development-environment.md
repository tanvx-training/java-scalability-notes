# Phụ lục A. Thiết lập môi trường development

Phụ lục này gồm các nội dung

- Thiết lập Java
- Thiết lập Docker
- Thiết lập Kubernetes
- Thiết lập các công cụ khác

Trong phụ lục này, bạn sẽ tìm thấy hướng dẫn thiết lập môi trường development và cài đặt các công cụ ta sẽ dùng xuyên suốt sách để build, quản lý và deploy ứng dụng cloud native.

### A.1 Java

Tất cả ví dụ trong sách này dựa trên Java 17, bản long-term release mới nhất của Java tại thời điểm viết. Bạn có thể cài bất kỳ distribution OpenJDK 17 nào. Tôi sẽ dùng Eclipse Temurin từ dự án Adoptium ([https://adoptium.net](https://adoptium.net/)), trước đây gọi là AdoptOpenJDK, nhưng bạn cứ chọn cái khác.

Quản lý các phiên bản và distribution Java khác nhau trên máy có thể khá phiền. Tôi khuyên dùng công cụ như sdkman ([https://sdkman.io](https://sdkman.io/)) để dễ dàng cài đặt, cập nhật và chuyển đổi giữa các JDK. Trên macOS và Linux, bạn có thể cài sdkman như sau:

```bash
$ curl -s "https://get.sdkman.io" | bash
```

Xem tài liệu chính thức để có hướng dẫn cài đặt trên Windows.

Sau khi cài xong, kiểm tra mọi distribution và phiên bản OpenJDK hiện có bằng lệnh sau:

```bash
$ sdk list java
```

Sau đó chọn một distribution và cài. Ví dụ, tôi có thể cài phiên bản 17 mới nhất của Eclipse Temurin hiện có tại thời điểm viết như sau:

```bash
$ sdk install java 17.0.3-tem
```

Vào lúc bạn đọc mục này, có thể đã có phiên bản mới hơn, nên hãy kiểm tra danh sách mà lệnh `list` trả về để xác định bản mới nhất.

Cuối quy trình cài đặt, sdkman sẽ hỏi bạn có muốn đặt distribution đó làm mặc định không. Tôi khuyên bạn trả lời `yes` để bảo đảm dùng được Java 17 trong mọi dự án bạn xây dựng xuyên suốt sách. Bạn luôn có thể đổi phiên bản mặc định bằng lệnh sau:

```bash
$ sdk default java 17.0.3-tem
```

Giờ hãy kiểm tra việc cài OpenJDK:

```text
$ java --version
openjdk 17.0.3 2022-04-19
OpenJDK Runtime Environment Temurin-17.0.3+7 (build 17.0.3+7)
OpenJDK 64-Bit Server VM Temurin-17.0.3+7 (build 17.0.3+7, mixed mod…
```

Bạn cũng có thể đổi phiên bản Java chỉ trong phạm vi shell hiện tại:

```bash
$ sdk use java 17.0.3-tem
```

Cuối cùng, nếu muốn kiểm tra phiên bản Java nào đang được cấu hình trong shell hiện tại, bạn làm như sau:

```text
$ sdk current java
Using java version 17.0.3-tem
```

### A.2 Docker

Open Container Initiative (OCI), một dự án của Linux Foundation, định nghĩa các chuẩn công nghiệp để làm việc với container ([https://opencontainers.org](https://opencontainers.org/)). Cụ thể, OCI Image Specification định nghĩa cách build container image, OCI Runtime Specification định nghĩa cách chạy các container image đó, còn OCI Distribution Specification định nghĩa cách phân phối chúng. Công cụ ta dùng xuyên suốt sách để làm việc với container là Docker, tuân theo các đặc tả OCI.

Trên trang web Docker ([www.docker.com](http://www.docker.com/)), bạn có thể tìm hướng dẫn thiết lập Docker trong môi trường local. Tôi sẽ dùng các phiên bản mới nhất có tại thời điểm viết: Docker 20.10 và Docker Desktop 4.11.

- Trên Linux, bạn có thể cài trực tiếp nền tảng open source Docker. Nó còn được gọi là Docker Community Edition (Docker CE).
- Trên macOS và Windows, bạn có thể dùng Docker Desktop, một sản phẩm thương mại xây trên Docker cho phép chạy Linux container từ các hệ điều hành đó. Tại thời điểm viết, Docker Desktop miễn phí cho mục đích cá nhân, giáo dục, dự án open source phi thương mại và doanh nghiệp nhỏ. Vui lòng đọc kỹ Docker Subscription Service Agreement trước khi cài phần mềm, và bảo đảm bạn tuân thủ nó ([www.docker.com/legal](http://www.docker.com/legal)).

Docker Desktop hỗ trợ cả kiến trúc ARM64 lẫn AMD64, nghĩa là bạn có thể chạy mọi ví dụ trong sách này trên các máy tính Apple mới dùng bộ xử lý Apple Silicon.

Nếu bạn làm việc trên Windows, Docker Desktop cung cấp hai kiểu thiết lập: Hyper-V hoặc WSL2. Tôi khuyên chọn kiểu sau, vì nó cho hiệu năng tốt hơn và ổn định hơn.

Docker được cấu hình sẵn để tải OCI image từ Docker Hub, một container registry host image của nhiều dự án open source phổ biến, như Ubuntu, PostgreSQL và Redis. Nó miễn phí, nhưng áp dụng chính sách rate limiting nghiêm ngặt nếu bạn dùng ẩn danh. Vì vậy, tôi khuyên bạn tạo tài khoản miễn phí trên trang web Docker ([www.docker.com](http://www.docker.com/)).

Sau khi tạo tài khoản, mở cửa sổ Terminal và đăng nhập Docker Hub (bảo đảm Docker Engine đang chạy). Vì đó là container registry mặc định, bạn không cần chỉ định URL:

```bash
$ docker login
```

Khi được hỏi, nhập username và password của bạn.

Dùng Docker CLI, giờ bạn có thể tương tác với Docker Hub để tải image về (*pull*) hoặc upload image của mình (*push*). Ví dụ, thử pull image Ubuntu chính thức từ Docker Hub:

```bash
$ docker pull ubuntu:22.04
```

Xuyên suốt sách, bạn sẽ học thêm về cách dùng Docker. Trong lúc đó, nếu muốn thử nghiệm với container, tôi để lại cho bạn danh sách các lệnh hữu ích để điều khiển vòng đời container (bảng A.1).

**Bảng A.1. Các lệnh Docker CLI hữu ích để quản lý image và container**

| Lệnh Docker CLI | Chức năng |
|---|---|
| `docker images` | Hiển thị tất cả image |
| `docker ps` | Hiển thị các container đang chạy |
| `docker ps -a` | Hiển thị tất cả container đã được tạo, khởi động và dừng |
| `docker run <image>` | Chạy một container từ image đã cho |
| `docker start <name>` | Khởi động một container đã có |
| `docker stop <name>` | Dừng một container đang chạy |
| `docker logs <name>` | Hiển thị log của một container đã cho |
| `docker rm <name>` | Xóa một container đã dừng |
| `docker rmi <image>` | Xóa một image |

Mọi container ta build xuyên suốt sách đều tuân thủ OCI và sẽ hoạt động với bất kỳ OCI container runtime nào khác, như Podman ([https://podman.io](https://podman.io/)). Nếu quyết định dùng nền tảng khác Docker, hãy lưu ý rằng một số công cụ ta dùng cho local development và integration testing có thể cần cấu hình thêm để hoạt động đúng.

### A.3 Kubernetes

Có vài cách cài Kubernetes trong môi trường local. Đây là một số lựa chọn được dùng phổ biến nhất:

- *minikube* ([https://minikube.sigs.k8s.io](https://minikube.sigs.k8s.io/)) cho phép bạn chạy một Kubernetes cluster local trên mọi hệ điều hành. Nó được cộng đồng Kubernetes duy trì.
- *kind* ([https://kind.sigs.k8s.io](https://kind.sigs.k8s.io/)) cho phép bạn chạy Kubernetes cluster local dưới dạng Docker container. Nó chủ yếu được phát triển để test chính Kubernetes, nhưng bạn cũng có thể dùng cho local development với Kubernetes. Nó được cộng đồng Kubernetes duy trì.
- *k3d* ([https://k3d.io](https://k3d.io/)) cho phép bạn chạy Kubernetes cluster local dựa trên k3s, một distribution tối giản của Kubernetes do Rancher Labs hiện thực. Nó được cộng đồng Rancher duy trì.

Bạn cứ chọn công cụ phù hợp nhất với nhu cầu. Tôi sẽ dùng minikube xuyên suốt sách vì tính ổn định và tương thích với mọi hệ điều hành và kiến trúc, kể cả các máy Apple Silicon mới. Bạn nên có ít nhất hai CPU và 4 GB bộ nhớ trống để dùng minikube chạy mọi ví dụ trong sách.

Bạn có thể tìm hướng dẫn cài đặt trên trang web dự án ([https://minikube.sigs.k8s.io](https://minikube.sigs.k8s.io/)). Tôi sẽ dùng các phiên bản mới nhất có tại thời điểm viết: Kubernetes 1.24 và minikube 1.26. Trên macOS, bạn có thể cài minikube bằng Homebrew như sau:

```bash
$ brew install minikube
```

Chạy một Kubernetes cluster local bằng minikube cần một container runtime hoặc virtual machine manager. Vì ta đang dùng Docker, ta sẽ dùng nó. Bên dưới, mọi cluster minikube sẽ chạy dưới dạng Docker container.

Sau khi cài minikube, bạn có thể khởi động một Kubernetes cluster local mới bằng Docker driver. Lần đầu chạy lệnh này sẽ mất vài phút để tải mọi component cần thiết để chạy cluster:

```bash
$ minikube start --driver=docker
```

Tôi khuyên đặt Docker làm driver mặc định cho minikube bằng lệnh sau:

```bash
$ minikube config set driver docker
```

Để tương tác với Kubernetes cluster vừa tạo, bạn cần cài kubectl, CLI của Kubernetes. Hướng dẫn cài đặt có trên trang web chính thức (https://kubernetes.io/docs/tasks/tools). Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew install kubectl
```

Sau đó bạn có thể xác nhận cluster minikube đã khởi động đúng và kiểm tra có một node đang chạy trong cluster local:

```text
$ kubectl get nodes
NAME       STATUS   ROLES                  AGE     VERSION
minikube   Ready    control-plane,master   2m20s   v1.24.3
```

Tôi khuyên dừng minikube mỗi khi không cần để giải phóng tài nguyên trong môi trường local:

```bash
$ minikube stop
```

Xuyên suốt sách bạn sẽ học thêm về cách dùng Kubernetes và minikube. Trong lúc đó, nếu muốn thử nghiệm với các Kubernetes resource, tôi để lại cho bạn một số lệnh hữu ích (bảng A.2).

**Bảng A.2. Các lệnh Kubernetes CLI hữu ích để quản lý Pod, Deployment và Service**

| Lệnh Kubernetes CLI | Chức năng |
|---|---|
| `kubectl get deployment` | Hiển thị tất cả Deployment |
| `kubectl get pod` | Hiển thị tất cả Pod |
| `kubectl get svc` | Hiển thị tất cả Service |
| `kubectl logs <pod_id>` | Hiển thị log của Pod đã cho |
| `kubectl delete deployment <name>` | Xóa Deployment đã cho |
| `kubectl delete pod <name>` | Xóa Pod đã cho |
| `kubectl delete svc <service>` | Xóa Service đã cho |
| `kubectl port-forward svc <service> <host-port>:<cluster-port>` | Chuyển tiếp traffic từ máy local của bạn vào bên trong cluster |

### A.4 Các công cụ khác

Mục này giới thiệu một loạt công cụ hữu ích được dùng xuyên suốt sách cho những công việc cụ thể, như security vulnerability scanning hay tương tác HTTP.

#### A.4.1 HTTPie

HTTPie là một “client dòng lệnh để test HTTP và API” tiện lợi ([https://httpie.org](https://httpie.org/)). Nó được thiết kế cho con người và đem lại trải nghiệm người dùng vượt trội. Xem tài liệu chính thức để có hướng dẫn cài đặt và thêm thông tin về công cụ.

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew install httpie
```

Khi cài đặt, bạn nhận được hai công cụ dùng được từ cửa sổ Terminal: `http` và `https`. Ví dụ, bạn có thể gửi request `GET` như sau:

```bash
$ http pie.dev/get
```

#### A.4.2 Grype

Trong bối cảnh bảo mật supply chain, ta dùng Grype để scan codebase Java và container image tìm lỗ hổng (https://github.com/anchore/grype). Việc scan diễn ra cục bộ trên máy bạn chạy nó, nghĩa là không file hay artifact nào của bạn bị gửi đến dịch vụ bên ngoài. Nhờ vậy nó phù hợp với các môi trường bị quản lý chặt hơn hoặc kịch bản air-gapped. Xem tài liệu chính thức để biết thêm.

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew tap anchore/grype
$ brew install grype
```

Công cụ này chưa có cho Windows. Nếu bạn là người dùng Windows, tôi khuyên tận dụng Windows Subsystem for Linux 2 (WSL2) và cài Grype ở đó. Để biết thêm về WSL2, bạn có thể xem tài liệu chính thức (https://docs.microsoft.com/en-us/windows/wsl/).

#### A.4.3 Tilt

Tilt ([https://tilt.dev](https://tilt.dev/)) nhằm đem lại developer experience tốt khi làm việc trên Kubernetes. Đây là công cụ open source cung cấp các tính năng build, deploy và quản lý containerized workload trong môi trường local. Xem tài liệu chính thức để có hướng dẫn cài đặt (https://docs.tilt.dev/install.html).

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew install tilt-dev/tap/tilt
```

#### A.4.4 Octant

Octant ([https://octant.dev](https://octant.dev/)) là một “giao diện web open source hướng đến lập trình viên cho Kubernetes, cho phép bạn kiểm tra một Kubernetes cluster và các ứng dụng của nó”. Xem tài liệu chính thức để có hướng dẫn cài đặt ([https://reference.octant.dev](https://reference.octant.dev/)).

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew install octant
```

#### A.4.5 Kubeval

Kubeval ([www.kubeval.com](http://www.kubeval.com/)) là công cụ tiện lợi khi bạn cần “validate một hoặc nhiều file cấu hình Kubernetes”. Ta sẽ dùng nó trong deployment pipeline để bảo đảm mọi Kubernetes manifest của ta đúng định dạng và tuân thủ Kubernetes API. Xem tài liệu chính thức để có hướng dẫn cài đặt ([www.kubeval.com/installation/](http://www.kubeval.com/installation/)).

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew tap instrumenta/instrumenta
$ brew install kubeval
```

#### A.4.6 Knative CLI

Knative là một “platform dựa trên Kubernetes để deploy và quản lý các serverless workload hiện đại” ([https://knative.dev](https://knative.dev/)). Dự án cung cấp công cụ CLI tiện lợi mà bạn có thể dùng để tương tác với các Knative resource trong Kubernetes cluster. Xem tài liệu chính thức để có hướng dẫn cài đặt (https://knative.dev/docs/install/quickstart-install).

Trên macOS và Linux, bạn có thể cài bằng Homebrew như sau:

```bash
$ brew install kn
```
