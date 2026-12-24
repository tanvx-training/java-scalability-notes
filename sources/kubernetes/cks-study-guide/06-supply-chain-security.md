# Chương 6. Supply Chain Security

Các chương trước chủ yếu tập trung vào việc bảo mật Kubernetes cluster và các thành phần của nó, hạ tầng hệ điều hành dùng để chạy các cluster node, và các khía cạnh vận hành khi chạy workload trên một cluster node với những container image có sẵn. Chương này lùi lại một bước và đi sâu vào quy trình, best practice và công cụ để thiết kế, build và tối ưu container image.

Đôi khi, bạn không muốn tự tạo container image mà thay vào đó sử dụng một image có sẵn do một team hoặc công ty khác tạo ra. Việc quét container image để tìm các lỗ hổng đã biết, theo cách thủ công hoặc tự động, nên là một phần trong quy trình thẩm định của bạn trước khi dùng chúng để chạy workload. Chúng ta sẽ bàn về một số lựa chọn liên quan đến kỳ thi CKS, được dùng để nhận diện, phân tích và giảm thiểu rủi ro bảo mật đối với các container image được build sẵn.

Ở mức tổng quan, chương này đề cập đến các khái niệm sau:

- Minimizing base image footprint
- Securing the supply chain
- Using static analysis of user workload
- Scanning images for known vulnerabilities

## Giảm thiểu dung lượng của Base Image

Quy trình build một container image thoạt nhìn có vẻ đơn giản; tuy nhiên, cái khó thường nằm ở chi tiết. Người mới làm quen với chủ đề này có thể không nhận ra rằng cần tránh build một container image to hơn mức cần thiết, đầy rẫy lỗ hổng và không được tối ưu cho việc cache các layer của container. Trong chương này, chúng ta sẽ giải quyết tất cả các khía cạnh đó với sự trợ giúp của container engine Docker.

### Kịch bản: Kẻ tấn công khai thác lỗ hổng của Container

Một trong những quyết định đầu tiên bạn phải đưa ra khi định nghĩa một Dockerfile là chọn base image. Base image cung cấp hệ điều hành và các dependency bổ sung, và nó có thể để lộ quyền truy cập shell.

Một số base image mà bạn có thể chọn trên một registry công khai như Docker Hub có dung lượng lớn và nhiều khả năng chứa những chức năng mà bạn không nhất thiết cần đến để chạy ứng dụng bên trong nó. Bản thân hệ điều hành, cũng như mọi dependency có sẵn trong base image, đều có thể làm lộ ra lỗ hổng.

Trong Hình 6-1, kẻ tấn công đã tìm ra được các chi tiết về container bằng cách giành quyền truy cập vào nó. Giờ đây, những lỗ hổng đó có thể được dùng làm bàn đạp cho các cuộc tấn công nâng cao hơn.

![Hình 6-1. Kẻ tấn công khai thác lỗ hổng của container image](images/06-supply-chain-security/fig-01.png)

*Hình 6-1. Kẻ tấn công khai thác lỗ hổng của container image*

Bạn nên dùng một base image có tập chức năng và dependency ở mức tối thiểu. Vài phần tiếp theo sẽ giải thích các phương pháp để tạo ra một base image tối ưu hơn: build nhanh hơn, tải từ container registry nhanh hơn, và cuối cùng là có bề mặt tấn công (attack surface) nhỏ hơn chỉ nhờ loại bỏ phần cồng kềnh. Các phần tiếp theo sẽ đề cập đến những kỹ thuật quan trọng nhất. Bạn có thể tìm thấy danh sách best practice chi tiết hơn về cách viết Dockerfile trong tài liệu Docker.

### Chọn Base Image có dung lượng nhỏ

Một số container image có thể có dung lượng đến một gigabyte hoặc thậm chí hơn. Bạn có thực sự cần toàn bộ chức năng được đóng gói trong một container image như vậy không? Khó có khả năng. May mắn là nhiều nhà sản xuất container cung cấp nhiều biến thể khác nhau của container image cho cùng một bản phát hành. Một trong các biến thể đó là image `alpine`, một bản phân phối Linux nhỏ, gọn nhẹ và ít lỗ hổng hơn. Như bạn thấy trong output sau, container image `alpine` với tag `3.17.0` sau khi tải về chỉ có dung lượng 7.05MB:

```bash
$ docker pull alpine:3.17.0
...
$ docker image ls alpine
REPOSITORY   TAG       IMAGE ID       CREATED       SIZE
alpine       3.17.0    49176f190c7e   3 weeks ago   7.05MB
```

Container image `alpine` đi kèm shell `sh` mà bạn có thể dùng để troubleshoot process đang chạy bên trong container. Bạn có thể dùng lệnh sau để mở một shell tương tác trong một container mới:

```bash
$ docker run -it alpine:3.17.0 /bin/sh
/ # exit
```

Mặc dù khả năng troubleshoot lúc runtime có thể hữu ích, việc cung cấp shell như một phần của container image làm tăng dung lượng image và có khả năng mở cửa cho kẻ tấn công. Ngoài ra, bên trong container image càng có nhiều phần mềm thì nó càng có nhiều lỗ hổng.

Bạn có thể giảm thêm dung lượng container image và bề mặt tấn công bằng cách dùng distroless image do Google cung cấp. Lệnh sau tải tag latest của container image `gcr.io/distroless/static-debian11` và hiển thị thông tin chi tiết của nó. Dung lượng của container image này chỉ là 2.34MB:

```bash
$ docker pull gcr.io/distroless/static-debian11
...
$ docker image ls gcr.io/distroless/static-debian11:latest
REPOSITORY                          TAG       IMAGE ID       CREATED      \
  SIZE
gcr.io/distroless/static-debian11   latest    901590160d4d   53 years ago \
  2.34MB
```

Distroless container image không đi kèm bất kỳ shell nào, bạn có thể nhận thấy điều này khi chạy lệnh sau:

```bash
$ docker run -it gcr.io/distroless/static-debian11:latest /bin/sh
docker: Error response from daemon: failed to create shim task: OCI runtime \
create failed: runc create failed: unable to start container process: exec: \
"/bin/sh": stat /bin/sh: no such file or directory: unknown.
```

Kubernetes đưa ra khái niệm ephemeral container để troubleshoot các distroless container. Những container này được thiết kế để dùng xong rồi bỏ, và có thể được triển khai để troubleshoot các container tối giản vốn thường không cho phép mở shell. Việc bàn về ephemeral container nằm ngoài phạm vi của cuốn sách này, nhưng bạn có thể tìm thêm thông tin về chúng trong tài liệu Kubernetes.

### Dùng phương pháp Multi-Stage để build Container Image

Là một developer, bạn có thể quyết định build mã nguồn ứng dụng như một phần của các chỉ thị trong Dockerfile. Quy trình này có thể bao gồm việc biên dịch mã và build ra một binary sẽ trở thành entry point của container image. Việc có sẵn mọi công cụ và dependency cần thiết để thực hiện quy trình đó đương nhiên sẽ làm dung lượng container image phình to, trong khi bạn không còn cần đến những dependency đó lúc runtime nữa.

Ý tưởng của multi-stage build trong Docker là bạn tách giai đoạn build khỏi giai đoạn runtime. Nhờ đó, mọi dependency cần cho giai đoạn build sẽ bị loại bỏ sau khi quy trình hoàn tất, và do vậy không nằm trong container image cuối cùng. Cách tiếp cận này giúp container image nhỏ đi rất nhiều nhờ loại bỏ toàn bộ những thứ thừa thãi không cần thiết.

Mặc dù chúng ta sẽ không đi vào chi tiết cách viết và hiểu trọn vẹn một multi-stage Dockerfile, tôi muốn cho bạn thấy sự khác biệt ở mức tổng quan. Chúng ta sẽ bắt đầu bằng một Dockerfile build và test một chương trình đơn giản viết bằng ngôn ngữ lập trình Go, như trong Ví dụ 6-1. Về cơ bản, chúng ta đang dùng một base image có chứa Go 1.19.4. Go runtime cung cấp file thực thi `go`, thứ mà chúng ta sẽ gọi để chạy test và build binary của ứng dụng.

**Ví dụ 6-1. Build và test một chương trình Go bằng Go base image**

```dockerfile
FROM golang:1.19.4-alpine # ❶
WORKDIR /app

COPY go.mod .
COPY go.sum .
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 go test -v # ❷
RUN go build -o /go-sample-app . # ❸
CMD ["/go-sample-app"]
```

❶ Dùng một Go base image

❷ Chạy các test đối với mã nguồn ứng dụng

❸ Build binary của ứng dụng Go

Bạn có thể tạo image bằng lệnh `docker build`, như sau:

```bash
$ docker build . -t go-sample-app:0.0.1
...
```

Dung lượng của container image thu được khá lớn, 348MB, và điều đó có lý do của nó. Image này bao gồm Go runtime, dù chúng ta thực ra không còn cần đến nó khi khởi động container. Lệnh `go build` đã tạo ra binary mà chúng ta có thể chạy làm entry point của container:

```bash
$ docker images
REPOSITORY      TAG     IMAGE ID       CREATED          SIZE
go-sample-app   0.0.1   88175f3ab0d3   44 seconds ago   358MB
```

Tiếp theo, chúng ta sẽ xem cách tiếp cận multi-stage. Trong một multi-stage Dockerfile, bạn định nghĩa ít nhất hai stage. Trong Ví dụ 6-2, chúng ta khai báo một stage có bí danh `build` để chạy test và build binary, tương tự như những gì đã làm trước đó. Stage thứ hai copy binary do stage `build` tạo ra vào một thư mục riêng; tuy nhiên, nó dùng base image `alpine` để chạy binary đó. Khi chạy lệnh `docker build`, stage `build` sẽ không còn nằm trong container image cuối cùng nữa.

**Ví dụ 6-2. Build và test một chương trình Go trong một multi-stage Dockerfile**

```dockerfile
FROM golang:1.19.4-alpine AS build # ❶
RUN apk add --no-cache git
WORKDIR /tmp/go-sample-app
COPY go.mod .
COPY go.sum .
RUN go mod download
COPY . .

RUN CGO_ENABLED=0 go test -v # ❷
RUN go build -o ./out/go-sample-app . # ❸

FROM alpine:3.17.0 # ❹
RUN apk add ca-certificates
COPY --from=build /tmp/go-sample-app/out/go-sample-app /app/go-sample-app # ❺
CMD ["/app/go-sample-app"]
```

❶ Dùng một Go base image để build và test chương trình trong stage có tên `build`.

❷ Chạy các test đối với mã nguồn ứng dụng.

❸ Build binary của ứng dụng Go.

❹ Dùng một base image nhỏ hơn nhiều để chạy ứng dụng trong container.

❺ Copy binary của ứng dụng được tạo ra ở stage `build` và dùng nó làm lệnh sẽ chạy khi container khởi động.

Dung lượng container image thu được nhỏ hơn đáng kể khi dùng base image `alpine`, chỉ 12MB. Bạn có thể kiểm chứng kết quả bằng cách chạy lại lệnh `docker build` và xem dung lượng container image khi liệt kê nó:

```bash
$ docker build . -t go-sample-app:0.0.1
...
$ docker images
REPOSITORY      TAG     IMAGE ID       CREATED          SIZE
go-sample-app   0.0.1   88175f3ab0d3   44 seconds ago   12MB
```

Chúng ta không chỉ giảm được dung lượng mà còn thu hẹp bề mặt tấn công nhờ đưa vào ít dependency hơn. Bạn có thể giảm thêm dung lượng container image bằng cách dùng distroless base image thay cho base image `alpine`.

### Giảm số lượng Layer

Mỗi Dockerfile gồm một danh sách các chỉ thị có thứ tự. Chỉ một số chỉ thị tạo ra layer chỉ đọc (read-only) trong container image thu được. Đó là các chỉ thị `FROM`, `COPY`, `RUN` và `CMD`. Tất cả các chỉ thị khác sẽ không tạo layer vì chúng chỉ tạo ra các image trung gian tạm thời. Bạn thêm càng nhiều layer vào container image thì thời gian build càng chậm và/hoặc dung lượng container image càng lớn. Do đó, bạn cần thận trọng với các chỉ thị dùng trong Dockerfile để giảm thiểu dung lượng của container image.

Việc thực thi nhiều lệnh liên tiếp là chuyện thường gặp. Bạn có thể định nghĩa các lệnh đó bằng một danh sách các chỉ thị `RUN` trên từng dòng riêng, như trong Ví dụ 6-3.

**Ví dụ 6-3. Một Dockerfile khai báo nhiều chỉ thị `RUN`**

```dockerfile
FROM ubuntu:22.10
RUN apt-get update -y
RUN apt-get upgrade -y
RUN apt-get install -y curl
```

Mỗi chỉ thị `RUN` sẽ tạo một layer, có thể làm tăng dung lượng container image. Sẽ hiệu quả hơn nếu nối chúng lại bằng `&&` để đảm bảo chỉ một layer được tạo ra. Ví dụ 6-4 minh họa kỹ thuật tối ưu này.

**Ví dụ 6-4. Một Dockerfile khai báo nhiều chỉ thị `RUN`**

```dockerfile
FROM ubuntu:22.10
RUN apt-get update -y && apt-get upgrade -y && apt-get install -y curl
```

### Dùng công cụ tối ưu Container Image

Người ta rất dễ quên các kỹ thuật tối ưu đã nêu ở trên. Cộng đồng mã nguồn mở đã phát triển một vài công cụ có thể giúp kiểm tra một container image đã được tạo ra. Chức năng của chúng đưa ra các gợi ý hữu ích để cắt giảm những layer, file và thư mục không cần thiết:

*DockerSlim*

DockerSlim sẽ tối ưu và bảo mật container image của bạn bằng cách phân tích ứng dụng và các dependency của nó. Bạn có thể tìm thêm thông tin trong GitHub repository của công cụ.

*Dive*

Dive là công cụ để khám phá các layer được đóng vào một container image. Nó giúp bạn dễ dàng nhận ra các layer không cần thiết để có thể tối ưu thêm. Mã nguồn và tài liệu của Dive có trong một GitHub repository.

Đây chỉ là danh sách ngắn các công cụ tối ưu container image. Trong phần “Phân tích tĩnh Workload”, chúng ta sẽ xem xét các công cụ khác tập trung vào việc phân tích tĩnh (static analysis) các Dockerfile và Kubernetes manifest.

## Bảo mật Supply Chain

Supply chain tự động hóa quy trình tạo ra một container image và vận hành nó trong một môi trường runtime, trong trường hợp này là Kubernetes. Chúng ta đã đề cập đến một vài công cụ có thể được tích hợp vào supply chain để hỗ trợ khía cạnh tối ưu container image. Trong phần này, chúng ta sẽ mở rộng sang các thực hành nhắm đến khía cạnh bảo mật. Hãy tham khảo cuốn sách *Container Security* của Liz Rice (O'Reilly) để tìm hiểu thêm.

### Ký Container Image

Bạn có thể ký một container image trước khi push nó lên container registry. Việc ký có thể được thực hiện bằng lệnh `docker trust sign`, lệnh này thêm một chữ ký vào container image, gọi là image digest. Image digest được suy ra từ nội dung của container image và thường được biểu diễn dưới dạng SHA256. Khi sử dụng container image, Kubernetes có thể so sánh image digest với nội dung của image để đảm bảo nó không bị can thiệp.

### Kịch bản: Kẻ tấn công chèn mã độc vào Container Image

Thành phần Kubernetes thực hiện việc xác minh image digest là kubelet. Nếu bạn cấu hình image pull policy là `Always`, kubelet sẽ truy vấn image digest từ container registry ngay cả khi trước đó nó có thể đã tải về và xác minh container image này rồi.

Kẻ tấn công có thể tìm cách sửa đổi nội dung của một container image có sẵn, chèn mã độc vào, rồi upload nó lên container registry với cùng tag, như trong Hình 6-2. Mã độc chạy trong container khi đó có thể gửi thông tin nhạy cảm đến một server bên thứ ba mà kẻ tấn công truy cập được.

![Hình 6-2. Kẻ tấn công chèn mã độc vào container image](images/06-supply-chain-security/fig-02.png)

*Hình 6-2. Kẻ tấn công chèn mã độc vào container image*

> **Việc xác thực checksum của image không diễn ra tự động**
>
> Xác thực image digest là chức năng phải chủ động bật (opt-in) trong Kubernetes. Khi định nghĩa Pod, hãy đảm bảo bạn ghi rõ image digest cho tất cả các container image.

### Xác thực Container Image

Trong Kubernetes, bạn có thể nối thêm image digest SHA256 vào đặc tả của một container. Ví dụ, có thể làm điều này bằng thuộc tính `spec.containers[].image`. Image digest thường có sẵn trong container registry. Ví dụ, Hình 6-3 cho thấy image digest của container image `alpine:3.17.0` trên Docker Hub. Trong ví dụ này, image digest là `sha256:c0d488a800e4127c334ad20d61d7bc21b4097540327217dfab52262adc02380c`.

![Hình 6-3. Image digest của container image alpine:3.17.0 trên Docker Hub](images/06-supply-chain-security/fig-03.png)

*Hình 6-3. Image digest của container image `alpine:3.17.0` trên Docker Hub*

Hãy xem image digest hoạt động thế nào. Thay vì dùng tag, Ví dụ 6-5 khai báo container image bằng cách nối thêm image digest.

**Ví dụ 6-5. Một Pod dùng container image digest hợp lệ**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: alpine-valid
spec:
  containers:
  - name: alpine
    image: alpine@sha256:c0d488a800e4127c334ad20d61d7bc21b40 \
           97540327217dfab52262adc02380c
    command: ["/bin/sh"]
    args: ["-c", "while true; do echo hello; sleep 10; done"]
```

Việc tạo Pod sẽ hoạt động như mong đợi. Image digest sẽ được xác minh và container chuyển sang trạng thái “Running”:

```bash
$ kubectl apply -f pod-valid-image-digest.yaml
pod/alpine-valid created
$ kubectl get pod alpine-valid
NAME           READY   STATUS    RESTARTS   AGE
alpine-valid   1/1     Running   0          6s
```

Ví dụ 6-6 là cùng định nghĩa Pod đó; tuy nhiên, image digest đã bị thay đổi nên không còn khớp với nội dung của container image.

**Ví dụ 6-6. Một Pod dùng container image digest không hợp lệ**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: alpine-invalid
spec:
  containers:
  - name: alpine
    image: alpine@sha256:d006a643bccb6e9adbabaae668533c7f2e5 \
           111572fffb5c61cb7fcba7ef4150b
    command: ["/bin/sh"]
    args: ["-c", "while true; do echo hello; sleep 10; done"]
```

Bạn sẽ thấy Kubernetes vẫn có thể tạo object Pod nhưng không thể xác thực đúng hash của container image. Kết quả là trạng thái “ErrImagePull”. Như bạn thấy trong event log, container image thậm chí không thể pull được từ container registry:

```bash
$ kubectl get pods
NAME             READY   STATUS         RESTARTS   AGE
alpine-invalid   0/1     ErrImagePull   0          29s
$ kubectl describe pod alpine-invalid
...
Events:
  Type     Reason     Age   From               Message
  ----     ------     ----  ----               -------
  Normal   Scheduled  13s   default-scheduler  Successfully assigned default
  /alpine-invalid to minikube
  Normal   Pulling    13s   kubelet            Pulling image "alpine@sha256:
  d006a643bccb6e9adbabaae668533c7f2e5111572fffb5c61cb7fcba7ef4150b"
  Warning  Failed     11s   kubelet            Failed to pull image \
  "alpine@sha256:d006a643bccb6e9adbabaae668533c7f2e5111572fffb5c61cb7fcba7ef4
  150b": rpc error: code = Unknown desc = Error response from daemon: manifes
  for alpine@sha256:d006a643bccb6e9adbabaae668533c7f2e5111572fffb5c61cb7fcba7
  f4150b not found: manifest unknown: manifest unknown
  Warning  Failed     11s   kubelet            Error: ErrImagePull
  Normal   BackOff    11s   kubelet            Back-off pulling image \
  "alpine@sha256:d006a643bccb6e9adbabaae668533c7f2e5111572fffb5c61cb7fcba7ef4
  0b"
  Warning  Failed     11s   kubelet            Error: ImagePullBackOff
```

### Dùng Image Registry công khai

Mỗi khi một Pod được tạo, container runtime engine sẽ tải container image được khai báo từ một container registry nếu image đó chưa có sẵn trên máy. Hành vi runtime này có thể được điều chỉnh thêm bằng image pull policy.

Tiền tố trong tên image khai báo tên miền của registry; ví dụ, `gcr.io/google-containers/debian-base:v1.0.1` trỏ đến container image `google-containers/debian-base:v1.0.1` trong Google Cloud container registry, được ký hiệu bằng `gcr.io`. Nếu bạn bỏ tên miền trong phần khai báo container image, container runtime sẽ cố phân giải image từ `docker.io`, tức container registry Docker Hub.

### Kịch bản: Kẻ tấn công upload một Container Image độc hại

Việc phân giải container image từ các container registry công khai tuy tiện lợi nhưng không phải không có rủi ro. Bất kỳ ai có tài khoản đăng nhập vào các container registry đó đều có thể upload image mới. Còn việc sử dụng container image thì thường thậm chí không cần tài khoản.

Như trong Hình 6-4, kẻ tấn công có thể dùng thông tin đăng nhập bị đánh cắp để upload một container image chứa mã độc lên một registry công khai. Bất kỳ container nào tham chiếu đến container image từ registry đó sẽ tự động chạy mã độc.

![Hình 6-4. Kẻ tấn công upload một container image độc hại](images/06-supply-chain-security/fig-04.png)

*Hình 6-4. Kẻ tấn công upload một container image độc hại*

Ở cấp độ doanh nghiệp, bạn cần kiểm soát những container registry nào mà mình tin cậy. Bạn nên thiết lập container registry riêng bên trong mạng của công ty, nơi bạn có thể kiểm soát và quản trị hoàn toàn. Ngoài ra, bạn cũng có thể thiết lập một container registry riêng tư trong môi trường của một cloud provider mà không ai khác truy cập được.

Một trong những trình quản lý binary repository nổi bật mà bạn có thể chọn là JFrog Artifactory. Sản phẩm này hỗ trợ đầy đủ việc lưu trữ, quét và cung cấp container image. Mọi bên sử dụng container image chỉ nên được phép pull image từ container registry nằm trong danh sách cho phép (whitelist) của bạn. Tất cả các container registry khác nên bị từ chối.

### Đưa các Image Registry được phép vào whitelist bằng OPA GateKeeper

Một cách để quản trị việc sử dụng container registry là dùng OPA Gatekeeper. Chúng ta đã bàn về quy trình cài đặt và chức năng của OPA Gatekeeper trong phần “Tìm hiểu Open Policy Agent (OPA) và Gatekeeper”. Ở đây, chúng ta sẽ đề cập đến constraint template và constraint để cho phép các container registry tin cậy.

Ví dụ 6-7 là constraint template mà tôi lấy trực tiếp từ thư viện OPA Gatekeeper. Về thuộc tính đầu vào, constraint template định nghĩa một mảng các chuỗi biểu diễn tiền tố của các container registry. Các rule Rego không chỉ xác minh các container image được gán cho thuộc tính `spec.containers[]` mà cả `spec.initContainers[]` và `spec.ephemeralContainers[]`.

**Ví dụ 6-7. Một OPA Gatekeeper constraint template để áp đặt container registry**

```yaml
apiVersion: templates.gatekeeper.sh/v1
kind: ConstraintTemplate
metadata:
  name: k8sallowedrepos
  annotations:
    metadata.gatekeeper.sh/title: "Allowed Repositories"
    metadata.gatekeeper.sh/version: 1.0.0
    description: >-
      Requires container images to begin with a string from the specified list.
spec:
  crd:
    spec:
      names:
        kind: K8sAllowedRepos
      validation:
        openAPIV3Schema:
          type: object
          properties:
            repos:
              description: The list of prefixes a container image is allowed to have.
              type: array
              items:
                type: string
  targets:
    - target: admission.k8s.gatekeeper.sh
      rego: |
        package k8sallowedrepos

        violation[{"msg": msg}] {
          container := input.review.object.spec.containers[_]
          satisfied := [good | repo = input.parameters.repos[_] ; good = startswith(container.image, repo)]
          not any(satisfied)
          msg := sprintf("container <%v> has an invalid image repo <%v>, allowed repos are %v", [container.name, container.image, input.parameters.repos])
        }

        violation[{"msg": msg}] {
          container := input.review.object.spec.initContainers[_]
          satisfied := [good | repo = input.parameters.repos[_] ; good = startswith(container.image, repo)]
          not any(satisfied)
          msg := sprintf("initContainer <%v> has an invalid image repo <%v>, allowed repos are %v", [container.name, container.image, input.parameters.repos])
        }

        violation[{"msg": msg}] {
          container := input.review.object.spec.ephemeralContainers[_]
          satisfied := [good | repo = input.parameters.repos[_] ; good = startswith(container.image, repo)]
          not any(satisfied)
          msg := sprintf("ephemeralContainer <%v> has an invalid image repo <%v>, allowed repos are %v", [container.name, container.image, input.parameters.repos])
        }
```

Constraint trong Ví dụ 6-8 đảm nhiệm việc định nghĩa những container registry mà chúng ta muốn cho phép. Thông thường bạn sẽ dùng tên miền của một server được đặt trong mạng công ty. Ở đây, chúng ta sẽ dùng `gcr.io/` cho mục đích minh họa.

**Ví dụ 6-8. Một OPA Gatekeeper constraint chỉ định registry Google Cloud là repository tin cậy**

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sAllowedRepos
metadata:
  name: repo-is-gcr
spec:
  match:
    kinds:
      - apiGroups: [""]
        kinds: ["Pod"]
  parameters:
    repos:
      - "gcr.io/"
```

Hãy tạo cả hai object bằng lệnh `apply`:

```bash
$ kubectl apply -f allowed-repos-constraint-template.yaml
constrainttemplate.templates.gatekeeper.sh/k8sallowedrepos created
$ kubectl apply -f gcr-allowed-repos-constraint.yaml
k8sallowedrepos.constraints.gatekeeper.sh/repo-is-gcr created
```

Trong constraint, chúng ta không chỉ định namespace mà các rule áp dụng vào. Do đó, chúng sẽ áp dụng cho tất cả các namespace trong cluster. Các lệnh sau xác minh rằng các rule whitelist hoạt động đúng như mong đợi. Lệnh dưới đây thử tạo một Pod dùng container image `nginx` từ Docker Hub. Việc tạo Pod bị từ chối kèm một thông báo lỗi phù hợp:

```bash
$ kubectl run nginx --image=nginx:1.23.3
Error from server (Forbidden): admission webhook "validation.gatekeeper.sh" \
denied the request: [repo-is-gcr] container <nginx> has an invalid image \
repo <nginx:1.23.3>, allowed repos are ["gcr.io/"]
```

Lệnh tiếp theo tạo một Pod với container image từ Google Cloud container registry. Thao tác được cho phép và object Pod được tạo:

```bash
$ kubectl run busybox --image=gcr.io/google-containers/busybox:1.27.2
pod/busybox created
$ kubectl get pods
NAME      READY   STATUS      RESTARTS     AGE
busybox   0/1     Completed   1 (2s ago)   3s
```

### Đưa các Image Registry được phép vào whitelist bằng admission controller plugin ImagePolicyWebhook

Một cách khác để xác thực việc sử dụng các image registry được phép là chặn (intercept) lời gọi đến API server khi một Pod sắp được tạo. Cơ chế này có thể đạt được bằng cách bật một admission controller plugin. Sau khi được cấu hình, logic của admission controller plugin sẽ tự động được gọi khi API server nhận được request, nhưng sau khi nó đã xác thực (authenticate) và phân quyền (authorize) cho bên gọi. Chúng ta đã đề cập đến các giai đoạn mà một lời gọi API phải trải qua trong phần “Xử lý một Request”.

Admission controller cung cấp một cách để chấp thuận, từ chối hoặc biến đổi (mutate) một request trước khi request có hiệu lực. Ví dụ, chúng ta có thể kiểm tra dữ liệu được gửi kèm request API tạo Pod, duyệt qua các container image được gán, và thực thi logic tùy chỉnh để xác thực cách ký hiệu của container image. Nếu container image không tuân theo các quy ước mong đợi, chúng ta có thể từ chối việc tạo Pod. Hình 6-5 minh họa luồng xử lý ở mức tổng quan.

![Hình 6-5. Chặn một lời gọi API liên quan đến Pod và xử lý nó bằng webhook](images/06-supply-chain-security/fig-05.png)

*Hình 6-5. Chặn một lời gọi API liên quan đến Pod và xử lý nó bằng webhook*

Admission controller plugin ImagePolicyWebhook là một trong những plugin chúng ta có thể cấu hình để chặn các lời gọi Kubernetes API. Bạn có lẽ đoán được chức năng của plugin từ tên của nó. Nó định nghĩa một policy cho tất cả các container image được khai báo trong một Pod. Để đối chiếu các container image với policy đã định nghĩa, plugin gọi ra một service nằm ngoài Kubernetes qua HTTPS, tức một webhook. Service bên ngoài này sau đó đưa ra quyết định về cách xác thực dữ liệu. Trong ngữ cảnh của admission controller plugin, service bên ngoài này còn được gọi là *backend*.

### Triển khai ứng dụng Backend

Ứng dụng backend có thể được viết bằng ngôn ngữ lập trình tùy bạn chọn. Nó chỉ phải đáp ứng ba yêu cầu:

1. Là một web application có thể xử lý request HTTPS.
2. Có thể nhận và phân tích (parse) payload request dạng JSON.
3. Có thể gửi payload response dạng JSON.

Việc tự viết ứng dụng backend không nằm trong kỳ thi CKS, nhưng bạn có thể tìm một bản triển khai mẫu viết bằng Go trong GitHub repository của cuốn sách này. Lưu ý rằng mã đó không được coi là sẵn sàng cho production.

Các lệnh sau minh họa hành vi runtime của ứng dụng được truy cập tại `https://localhost:8080/validate`. Bạn có thể tìm ví dụ về JSON body của request và response trong tài liệu Kubernetes.

Lệnh `curl` sau gọi logic xác thực cho container image `nginx:1.19.0`. Như bạn thấy trong JSON response, image bị từ chối:

```bash
$ curl -X POST -H "Content-Type: application/json" -k -d \'{"apiVersion": \
"imagepolicy.k8s.io/v1alpha1", "kind": "ImageReview", "spec": \
{"containers": [{"image": "nginx:1.19.0"}]}}' https://localhost:8080/validat
{"apiVersion": "imagepolicy.k8s.io/v1alpha1", "kind": "ImageReview", \
"status": {"allowed": false, "reason": "Denied request: [container 1 \
has an invalid image repo nginx:1.19.0, allowed repos are [gcr.io/]]"}}
```

Lệnh `curl` sau gọi logic xác thực cho container image `gcr.io/nginx:1.19.0`. Như bạn thấy trong JSON response, image được cho phép:

```bash
$ curl -X POST -H "Content-Type: application/json"  -k -d '{"apiVersion": \
"imagepolicy.k8s.io/v1alpha1", "kind": "ImageReview", "spec": {"containers":
[{"image": "gcr.io/nginx:1.19.0"}]}}' https://localhost:8080/validate
{"apiVersion": "imagepolicy.k8s.io/v1alpha1", "kind": "ImageReview", \
"status": {"allowed": true, "reason": ""}}
```

### Cấu hình admission controller plugin ImagePolicyWebhook

Với kỳ thi, bạn cần hiểu cách “đấu nối” (wire) admission controller plugin ImagePolicyWebhook. Phần này sẽ hướng dẫn bạn từng bước của quy trình đó. Trước tiên, bạn cần tạo một file cấu hình cho admission controller để nó biết cần dùng plugin nào và hành xử ra sao lúc runtime. Hãy tạo file `/etc/kubernetes/admission-control/image-policy-webhook-admission-config.yaml` và điền vào nội dung như trong Ví dụ 6-9.

**Ví dụ 6-9. File cấu hình admission controller**

```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: AdmissionConfiguration
plugins:
  - name: ImagePolicyWebhook # ❶
    configuration:
      imagePolicy:
        kubeConfigFile: /etc/kubernetes/admission-control/ \
                        imagepolicywebhook.kubeconfig # ❷
        allowTTL: 50
        denyTTL: 50
        retryBackoff: 500
        defaultAllow: false # ❸
```

❶ Cung cấp cấu hình cho plugin ImagePolicyWebhook.

❷ Trỏ đến file cấu hình dùng để cấu hình backend.

❸ Từ chối request API nếu không kết nối được đến backend. Mặc định là true, nhưng đặt thành false thì hợp lý hơn nhiều.

Tiếp theo, hãy tạo file được tham chiếu bởi thuộc tính `plugins[].configuration.imagePolicy.kubeConfigFile`. Nội dung file này trỏ đến URL HTTPS của service bên ngoài. Nó cũng định nghĩa file client certificate và key, cũng như file CA trên đĩa. Ví dụ 6-10 cho thấy nội dung của file cấu hình.

**Ví dụ 6-10. File cấu hình image policy**

```yaml
apiVersion: v1
kind: Config
preferences: {}
clusters:
  - name: image-validation-webhook
    cluster:
      certificate-authority: /etc/kubernetes/admission-control/ca.crt
      server: https://image-validation-webhook:8080/validate # ❶
contexts:
- context:
    cluster: image-validation-webhook
    user: api-server-client
  name: image-validation-webhook
current-context: image-validation-webhook
users:
  - name: api-server-client
    user:
      client-certificate: /etc/kubernetes/admission-control/api-server-client.crt
      client-key: /etc/kubernetes/admission-control/api-server-client.key
```

❶ URL đến service backend. Bắt buộc dùng giao thức HTTPS.

Hãy bật admission controller plugin ImagePolicyWebhook cho API server và trỏ admission controller đến file cấu hình. Để làm điều này, hãy sửa file cấu hình của API server, thường nằm tại `/etc/kubernetes/manifests/kube-apiserver.yaml`.

Tìm tùy chọn dòng lệnh `--enable-admission-plugins` và thêm giá trị `ImagePolicyWebhook` vào danh sách plugin hiện có, phân tách bằng dấu phẩy. Khai báo tùy chọn dòng lệnh `--admission-control-config-file` nếu nó chưa tồn tại, và đặt giá trị là `/etc/kubernetes/admission-control/image-policy-webhook-admission-configuration.yaml`. Vì file cấu hình nằm trong một thư mục mới, bạn sẽ phải định nghĩa thư mục đó thành một Volume và mount nó vào container. Ví dụ 6-11 cho thấy các tùy chọn liên quan cho container API server.

**Ví dụ 6-11. File cấu hình API server**

```yaml
...
spec:
  containers:
  - command:
    - kube-apiserver
    - --enable-admission-plugins=NodeRestriction,ImagePolicyWebhook
    - --admission-control-config-file=/etc/kubernetes/admission-control/ \
      image-policy-webhook-admission-configuration.yaml
    ...
    volumeMounts:
    ...
    - name: admission-control
      mountPath: /etc/kubernetes/admission-control
      readonly: true
  volumes:
  ...
  - name: admission-control
    hostPath:
      path: /etc/kubernetes/admission-control
      type: DirectoryOrCreate
...
```

Pod chạy API server sẽ tự động khởi động lại. Quá trình này có thể mất vài phút. Nếu API server không tự chạy lên, hãy khởi động lại service kubelet bằng lệnh `sudo systemctl restart kubelet`. Sau khi khởi động lại hoàn tất, bạn sẽ truy vấn được nó:

```bash
$ kubectl get pods -n kube-system
NAME                           READY   STATUS    RESTARTS   AGE
...
kube-apiserver-control-plane   1/1     Running   0          69s
```

Giờ đây, mọi lời gọi API yêu cầu tạo Pod sẽ được chuyển đến backend. Dựa trên kết quả xác thực, việc tạo object sẽ được cho phép hoặc bị từ chối.

## Phân tích tĩnh Workload

Xuyên suốt cuốn sách này, chúng ta bàn về các best practice cho Dockerfile và Kubernetes manifest. Bạn có thể kiểm tra các file đó bằng tay, tìm những cấu hình không mong muốn và sửa thủ công. Cách tiếp cận này đòi hỏi rất nhiều kiến thức chuyên sâu, lại rất tẻ nhạt và dễ sai sót. Sẽ tiện lợi và hiệu quả hơn nhiều khi phân tích tự động các file workload bằng công cụ phù hợp. Danh sách công cụ phân tích tĩnh, cả thương mại lẫn mã nguồn mở, rất dài. Trong phần này, chúng ta sẽ giới thiệu chức năng của hai lựa chọn là Haskell Dockerfile Linter và Kubesec.

Ở cấp độ doanh nghiệp, nơi bạn phải xử lý hàng trăm hay thậm chí hàng nghìn file workload, bạn sẽ làm việc đó với sự trợ giúp của một continuous delivery pipeline, như trong Hình 6-6.

![Hình 6-6. Một continuous delivery pipeline mẫu cho Kubernetes](images/06-supply-chain-security/fig-06.png)

*Hình 6-6. Một continuous delivery pipeline mẫu cho Kubernetes*

Các công cụ phân tích tĩnh phù hợp có thể được gọi như một cổng kiểm soát chất lượng (quality gate) ở giai đoạn sớm của pipeline, ngay cả trước khi một container image được build, push lên registry hoặc triển khai vào một Kubernetes cluster. Để tìm hiểu sâu về các nguyên tắc và thực hành của continuous delivery, hãy xem cuốn sách xuất sắc *Continuous Delivery* của Jez Humble và David Farley (Addison-Wesley Professional).

### Dùng Hadolint để phân tích Dockerfile

Haskell Dockerfile Linter, còn gọi tắt là hadolint, là một linter cho Dockerfile. Công cụ này kiểm tra Dockerfile dựa trên các best practice được liệt kê trên trang tài liệu Docker. Ví dụ 6-12 là một Dockerfile chưa được tối ưu, dùng để build container image chạy một ứng dụng viết bằng Go.

**Ví dụ 6-12. Một Dockerfile chưa được tối ưu**

```dockerfile
FROM golang
COPY main.go .
RUN go build main.go
CMD ["./main"]
```

Haskell Dockerfile Linter hỗ trợ một chế độ hoạt động cho phép bạn trỏ file thực thi `hadolint` đến một Dockerfile trên đĩa. Bạn có thể thấy việc thực thi lệnh ngay sau đây, kèm các cảnh báo được phát hiện qua phân tích:

```bash
$ hadolint Dockerfile
Dockerfile:1 DL3006 warning: Always tag the version of an image explicitly
Dockerfile:2 DL3045 warning: `COPY` to a relative destination without \
`WORKDIR` set.
```

Output của lệnh gợi ý rằng bạn nên gán tag cho base image. Dockerfile hiện tại sẽ pull tag `latest`, tag này được phân giải thành container image Go mới nhất. Cách làm này có thể dẫn đến sự không tương thích giữa phiên bản Go runtime và mã nguồn ứng dụng. Việc định nghĩa một thư mục làm việc (working directory) để copy tài nguyên giúp tách các thư mục và file của hệ điều hành khỏi các thư mục và file của ứng dụng. Ví dụ 6-13 sửa các cảnh báo mà Haskell Dockerfile Linter tìm thấy.

**Ví dụ 6-13. Một Dockerfile đã được tối ưu**

```dockerfile
FROM golang:1.19.4-alpine
WORKDIR /app
COPY main.go .
RUN go build main.go
CMD ["./main"]
```

Chạy lại lần nữa với Dockerfile đã sửa sẽ cho exit code thành công, và không có thêm cảnh báo nào được hiển thị:

```bash
$ hadolint Dockerfile
```

Giờ đây Dockerfile đã tuân theo các best practice theo đánh giá của hadolint.

### Dùng Kubesec để phân tích Kubernetes Manifest

Kubesec là công cụ để phân tích Kubernetes manifest. Nó có thể được chạy dưới dạng binary, Docker container, admission controller plugin, và thậm chí là plugin cho `kubectl`. Để minh họa cách dùng, chúng ta sẽ tạo một file YAML manifest `pod-initial-kubesec-test.yaml`, như trong Ví dụ 6-14, làm điểm xuất phát.

**Ví dụ 6-14. Một YAML manifest của Pod với các thiết lập bảo mật ban đầu**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: kubesec-demo
spec:
  containers:
  - name: kubesec-demo
    image: gcr.io/google-samples/node-hello:1.0
    securityContext:
      readOnlyRootFilesystem: true
```

Khi xem xét cấu hình Pod, có thể bạn đã có vài gợi ý về những điểm có thể cải thiện dựa trên nội dung các chương trước. Hãy xem Kubesec sẽ khuyến nghị gì.

Cách đơn giản nhất để gọi Kubesec là chạy logic của nó trong một container nhờ Docker. Lệnh sau đưa nội dung của YAML manifest vào standard input. Kết quả, ở định dạng JSON, hiển thị một điểm số, cung cấp thông báo dễ đọc về kết quả và khuyến nghị những thay đổi cần thực hiện:

```bash
$ docker run -i kubesec/kubesec:512c5e0 scan /dev/stdin \
  < pod-initial-kubesec-test.yaml
[
  {
    "object": "Pod/kubesec-demo.default",
    "valid": true,
    "message": "Passed with a score of 1 points",
    "score": 1,
    "scoring": {
      "advise": [
        {
          "selector": ".spec .serviceAccountName",
          "reason": "Service accounts restrict Kubernetes API access and \
                     should be configured with least privilege"
        },
        {
          "selector": ".metadata .annotations .\"container.apparmor.security
                       beta.kubernetes.io/nginx\"",
          "reason": "Well defined AppArmor policies may provide greater \
                     protection from unknown threats. WARNING: NOT PRODUCTION
                     READY"
        },
        {
          "selector": "containers[] .resources .requests .cpu",
          "reason": "Enforcing CPU requests aids a fair balancing of \
                     resources across the cluster"
        },
        {
          "selector": ".metadata .annotations .\"container.seccomp.security.
                       alpha.kubernetes.io/pod\"",
          "reason": "Seccomp profiles set minimum privilege and secure agains
                     unknown threats"
        },
        {
          "selector": "containers[] .resources .limits .memory",
          "reason": "Enforcing memory limits prevents DOS via resource \
                     exhaustion"
        },
        {
          "selector": "containers[] .resources .limits .cpu",
          "reason": "Enforcing CPU limits prevents DOS via resource exhaustio
        },
        {
          "selector": "containers[] .securityContext .runAsNonRoot == true",
          "reason": "Force the running image to run as a non-root user to \
                     ensure least privilege"
        },
        {
          "selector": "containers[] .resources .requests .memory",
          "reason": "Enforcing memory requests aids a fair balancing of \
                     resources across the cluster"
        },
        {
          "selector": "containers[] .securityContext .capabilities .drop",
          "reason": "Reducing kernel capabilities available to a container \
                     limits its attack surface"
        },
        {
          "selector": "containers[] .securityContext .runAsUser -gt 10000",
          "reason": "Run as a high-UID user to avoid conflicts with the \
                     host's user table"
        },
        {
          "selector": "containers[] .securityContext .capabilities .drop | \
                       index(\"ALL\")",
          "reason": "Drop all capabilities and add only those required to \
                     reduce syscall attack surface"
        }
      ]
    }
  }
]
```

Một phiên bản đã chỉnh sửa của YAML manifest ban đầu nằm trong Ví dụ 6-15. Ở đây, chúng ta đã đưa vào một số thay đổi được Kubesec khuyến nghị.

**Ví dụ 6-15. Một YAML manifest của Pod với các thiết lập bảo mật được cải thiện**

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: kubesec-demo
spec:
  containers:
  - name: kubesec-demo
    image: gcr.io/google-samples/node-hello:1.0
    resources:
      requests:
        memory: "64Mi"
        cpu: "250m"
      limits:
        memory: "128Mi"
        cpu: "500m"
    securityContext:
      readOnlyRootFilesystem: true
      runAsNonRoot: true
      runAsUser: 20000
      capabilities:
        drop: ["ALL"]
```

Chạy cùng lệnh Docker đó với YAML manifest của Pod đã thay đổi sẽ cho điểm số tốt hơn và giảm số lượng khuyến nghị:

```bash
$ docker run -i kubesec/kubesec:512c5e0 scan /dev/stdin \
  < pod-improved-kubesec-test.yaml
[
  {
    "object": "Pod/kubesec-demo.default",
    "valid": true,
    "message": "Passed with a score of 9 points",
    "score": 9,
    "scoring": {
      "advise": [
        {
          "selector": ".metadata .annotations .\"container.seccomp.security.
                       alpha.kubernetes.io/pod\"",
          "reason": "Seccomp profiles set minimum privilege and secure agains
                     unknown threats"
        },
        {
          "selector": ".spec .serviceAccountName",
          "reason": "Service accounts restrict Kubernetes API access and shou
                     be configured with least privilege"
        },
        {
          "selector": ".metadata .annotations .\"container.apparmor.security
                       beta.kubernetes.io/nginx\"",
          "reason": "Well defined AppArmor policies may provide greater \
                     protection from unknown threats. WARNING: NOT PRODUCTION
                     READY"
        }
      ]
    }
  }
]
```

## Quét Image để tìm các lỗ hổng đã biết

Một trong những nguồn hàng đầu để ghi nhận và tìm hiểu các lỗ hổng bảo mật là CVE Details. Trang này liệt kê và xếp hạng các lỗ hổng đã biết (CVE) theo điểm số. Công cụ tự động có thể nhận diện các thành phần phần mềm nằm trong một container image, đối chiếu chúng với cơ sở dữ liệu lỗ hổng trung tâm, và đánh dấu các vấn đề theo mức độ nghiêm trọng (severity).

Một trong những công cụ mã nguồn mở có khả năng này, được nhắc đến đích danh trong chương trình thi CKS, là Trivy. Trivy có thể chạy ở nhiều chế độ khác nhau: như một công cụ dòng lệnh, trong một container, như một GitHub Action có thể cấu hình trong workflow continuous integration, như một plugin cho IDE VSCode, và như một Kubernetes operator. Để có cái nhìn tổng quan về các phương án và quy trình cài đặt, hãy xem tài liệu Trivy. Trong kỳ thi, bạn không phải cài đặt công cụ này. Nó đã được cấu hình sẵn cho bạn. Tất cả những gì bạn cần nắm là cách chạy nó, cách đọc hiểu và khắc phục các lỗ hổng tìm được.

Giả sử bạn đã cài bản dòng lệnh của Trivy. Bạn có thể kiểm tra phiên bản Trivy bằng lệnh sau:

```bash
$ trivy -v
Version: 0.36.1
Vulnerability DB:
  Version: 2
  UpdatedAt: 2022-12-13 12:07:14.884952254 +0000 UTC
  NextUpdate: 2022-12-13 18:07:14.884951854 +0000 UTC
  DownloadedAt: 2022-12-13 17:09:28.866739 +0000 UTC
```

Như bạn thấy trong Hình 6-7, Trivy cho biết thời điểm một bản sao của các lỗ hổng đã biết được tải về từ cơ sở dữ liệu trung tâm. Trivy có thể quét container image ở nhiều dạng khác nhau. Subcommand `image` chỉ cần bạn ghi rõ tên image và tag, trong trường hợp này là `python:3.4-alpine`.

![Hình 6-7. Báo cáo được tạo ra khi quét một container image bằng Trivy](images/06-supply-chain-security/fig-07.png)

*Hình 6-7. Báo cáo được tạo ra khi quét một container image bằng Trivy*

Thông tin quan trọng nhất trong output gồm thư viện chứa một lỗ hổng cụ thể, mức độ nghiêm trọng của nó, và phiên bản tối thiểu cần dùng để khắc phục vấn đề. Mọi lỗ hổng tìm được có severity high hoặc critical đều nên được cân nhắc sửa. Nếu bạn không kiểm soát được chính container image đó, bạn có thể thử nâng cấp lên một phiên bản mới hơn.

## Tóm tắt

Mục tiêu chính của Kubernetes là chạy các ứng dụng trong container theo cách có khả năng mở rộng và an toàn. Trong chương này, chúng ta đã xem xét quy trình, best practice và công cụ giúp đảm bảo rằng container image được tạo ra có dung lượng nhỏ và mang theo càng ít lỗ hổng bảo mật đã biết càng tốt.

Chúng ta đã điểm qua một số kỹ thuật hiệu quả nhất để giảm dung lượng của container image xuống mức tối thiểu. Hãy bắt đầu bằng việc chọn một base image nhỏ. Bạn thậm chí có thể đi đến mức triệt để là không cung cấp shell nào để giảm dung lượng thêm nữa. Nếu bạn dùng Docker, bạn có thể tận dụng cách tiếp cận multi-stage, cho phép build ứng dụng bên trong container mà không đóng gói kèm compiler, runtime và các công cụ build cần thiết để đạt được mục đích đó.

Khi sử dụng container image trong một Pod, hãy đảm bảo chỉ pull container image từ một registry tin cậy. Bạn nên thiết lập một container registry nội bộ để cung cấp container image, sao cho việc kết nối ra các registry công khai trên internet trở nên không còn cần thiết, nhằm loại bỏ các rủi ro bảo mật tiềm ẩn. Bạn có thể bắt buộc việc sử dụng một danh sách container registry tin cậy với sự trợ giúp của OPA Gatekeeper. Một biện pháp bảo mật khác có thể áp đặt là dùng hash SHA256 của container image để xác thực nội dung mong đợi của nó.

Quy trình build và quét container image có thể được tích hợp vào một CI/CD pipeline. Các công cụ bên thứ ba có thể phân tích các resource file của những artifact triển khai ngay cả trước khi bạn build chúng. Chúng ta đã xem xét Haskell Dockerfile Linter cho Dockerfile và Kubesec cho Kubernetes manifest. Trường hợp sử dụng còn lại cần quan tâm về mặt bảo mật là việc dùng một container image có sẵn do một bên nằm ngoài bạn (với tư cách developer) hoặc công ty bạn build ra. Trước khi chạy một container image trong Kubernetes Pod, hãy đảm bảo quét nội dung của nó để tìm lỗ hổng. Trivy là một trong những công cụ có thể nhận diện và báo cáo lỗ hổng trong container image, giúp bạn hình dung được những rủi ro bảo mật mình đang đối mặt nếu định vận hành nó trong một container.

## Những điểm cốt yếu cho kỳ thi

*Làm quen với các kỹ thuật giúp giảm dung lượng container image.*

Trong phần này, chúng ta đã mô tả một số kỹ thuật giảm dung lượng của container image khi build nó. Tôi khuyên bạn nên đọc các best practice được nêu trên trang web Docker và thử áp dụng chúng cho một số container image mẫu. Hãy so sánh dung lượng của container image thu được trước và sau khi áp dụng một kỹ thuật. Bạn có thể tự thử thách bản thân bằng cách giảm một container image xuống dung lượng nhỏ nhất có thể mà vẫn không làm mất các chức năng thiết yếu.

*Thực hành qua quy trình quản trị nơi container image được phép phân giải từ đó.*

OPA Gatekeeper cung cấp một cách để định nghĩa các registry mà người dùng được phép phân giải container image từ đó. Hãy thiết lập các object cho constraint template và constraint, rồi xem các rule có áp dụng đúng cho một Pod định nghĩa một container ứng dụng chính, một init container và một ephemeral container hay không. Để mở rộng hiểu biết, hãy xem thêm các sản phẩm khác trong hệ sinh thái Kubernetes cung cấp chức năng tương tự. Một trong số đó là Kyverno.

*Ký một container image và xác minh nó bằng hash.*

Sau khi build một container image, hãy đảm bảo tạo cả digest cho nó. Publish container image, cũng như digest, lên một registry. Thực hành cách dùng digest trong định nghĩa Pod và xác minh hành vi của Kubernetes khi pull container image.

*Hiểu cách cấu hình admission controller plugin ImagePolicyWebhook.*

Bạn không phải viết backend cho ImagePolicyWebhook. Việc đó nằm ngoài phạm vi kỳ thi và đòi hỏi kiến thức về một ngôn ngữ lập trình. Tuy vậy, bạn cần hiểu cách bật plugin trong cấu hình API server. Tôi khuyên bạn nên thực hành quy trình này ngay cả khi không có sẵn ứng dụng backend đang chạy.

*Biết cách sửa các cảnh báo do công cụ phân tích tĩnh đưa ra.*

Chương trình thi CKS không quy định công cụ cụ thể nào để phân tích Dockerfile và Kubernetes manifest. Trong kỳ thi, bạn có thể được yêu cầu chạy một lệnh cụ thể tạo ra danh sách các thông báo lỗi và/hoặc cảnh báo. Hãy nắm cách đọc hiểu các thông báo đó, và cách sửa chúng trong các resource file liên quan.

*Thực hành dùng Trivy để nhận diện và khắc phục lỗ hổng bảo mật.*

FAQ của CKS có liệt kê trang tài liệu của Trivy. Vì vậy, có thể hợp lý khi cho rằng Trivy sẽ xuất hiện trong một trong các câu hỏi. Bạn cần hiểu các cách khác nhau để gọi Trivy quét một container image. Báo cáo được tạo ra sẽ cho bạn chỉ dẫn rõ ràng về những gì cần sửa và severity của lỗ hổng tìm được. Vì bạn không dễ sửa đổi container image, nhiều khả năng bạn sẽ được yêu cầu đánh dấu những Pod đang chạy container image có lỗ hổng đã biết.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Hãy xem Dockerfile sau. Bạn có nhận ra những khả năng nào để giảm dung lượng của container image được tạo ra không?

```dockerfile
FROM node:latest
ENV NODE_ENV development
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
EXPOSE 3001
CMD ["node", "app.js"]
```

   Áp dụng các best practice cho Dockerfile để tối ưu dung lượng container image. Chạy lệnh `docker build` trước và sau khi tối ưu. Dung lượng container image thu được phải nhỏ hơn nhưng ứng dụng vẫn hoạt động.

2. Cài đặt Kyverno vào Kubernetes cluster của bạn. Bạn có thể tìm hướng dẫn cài đặt trong tài liệu.

   Áp dụng policy “Restrict Image Registries” được mô tả trên trang tài liệu. Registry duy nhất được phép là `gcr.io`. Việc dùng bất kỳ registry nào khác phải bị từ chối.

   Tạo một Pod khai báo container image `gcr.io/google-containers/busybox:1.27.2`. Việc tạo Pod phải thất bại.

   Tạo một Pod khác dùng container image `busybox:1.27.2`. Kyverno phải cho phép tạo Pod này.

3. Định nghĩa một Pod dùng container image `nginx:1.23.3-alpine` trong YAML manifest `pod-validate-image.yaml`. Lấy digest của container image từ Docker Hub. Xác thực nội dung container image bằng hash SHA256. Tạo Pod. Kubernetes phải pull được container image thành công.

4. Dùng Kubesec để phân tích nội dung sau của file YAML manifest `pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: hello-world
spec:
  securityContext:
    runAsUser: 0
  containers:
  - name: linux
    image: hello-world:linux
```

   Xem xét các gợi ý do Kubesec đưa ra. Bỏ qua các gợi ý về seccomp và AppArmor. Sửa nguyên nhân gốc của tất cả các thông báo sao cho lần chạy công cụ tiếp theo không báo thêm gợi ý nào.

5. Chuyển đến thư mục *app-a/ch06/trivy* trong GitHub repository bmuschko/cks-study-guide mà bạn đã check out. Chạy lệnh `kubectl apply -f setup.yaml`.

   Lệnh này tạo ba Pod khác nhau trong namespace `r61`. Từ dòng lệnh, chạy Trivy đối với các container image mà các Pod đang dùng. Xóa tất cả các Pod có lỗ hổng “CRITICAL”. Những Pod nào vẫn còn đang chạy?

> **Luyện thi tương tác**
>
> Hãy rèn luyện thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKS bằng cách làm các bài lab CKS tương tác của chúng tôi. Bạn phải hoàn thành đúng từng bước của lab thì mới chuyển được sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Các lab sau đề cập đến nội dung của chương này:
>
> - Reducing the Footprint of a Container Image
> - Governing Allowed Container Registries
> - Validating the Container Image Contents Using Its SHA256 Digest
> - Configuring the ImagePolicyWebhook Admission Controller Plug-in
> - Applying Security Best Practices to a Dockerfile
> - Applying Security Best Practices to a Kubernetes Resource File
> - Scanning Container Images with Trivy
