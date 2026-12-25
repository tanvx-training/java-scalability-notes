# Chương 6. Container hóa Spring Boot

Chương này gồm các nội dung

- Làm việc với container image trên Docker
- Đóng gói ứng dụng Spring Boot thành container image
- Quản lý container Spring Boot bằng Docker Compose
- Tự động hóa build và push image bằng GitHub Actions

Cho đến giờ, chúng ta đã phát triển ứng dụng Catalog Service expose một REST API và lưu dữ liệu qua một database PostgreSQL chạy trong container. Ta đang tiến gần đến việc deploy những thành phần đầu tiên của hệ thống Polar Bookshop lên một Kubernetes cluster. Tuy nhiên, trước đó, bạn cần học cách đóng gói ứng dụng Spring Boot thành container image và quản lý vòng đời của chúng.

Chương này sẽ dạy bạn những đặc điểm cốt yếu của container image và cách build một image. Chúng ta sẽ dùng Docker để làm việc với container, nhưng bạn có thể làm tương tự với bất kỳ container runtime nào khác tương thích với các chuẩn Open Container Initiative (OCI) ([https://opencontainers.org](https://opencontainers.org/)). Trong phần còn lại của sách, mỗi khi tôi nói đến *container image* hay *Docker image*, ý tôi là một image tương thích với OCI Image Specification.

Trên đường đi, tôi sẽ chia sẻ với bạn một số cân nhắc khi build container image cho production, như bảo mật và hiệu năng. Ta sẽ khám phá hai khả năng: Dockerfile và Cloud Native Buildpacks.

Khi bắt đầu làm việc với nhiều hơn một container, Docker CLI không còn hiệu quả lắm. Thay vào đó, ta sẽ dùng Docker Compose để quản lý nhiều container và vòng đời của chúng.

Cuối cùng, ta sẽ tiếp tục công việc trên deployment pipeline đã bắt đầu ở Chương 3. Tôi sẽ chỉ cho bạn cách thêm các bước mới vào commit stage để đóng gói và publish container image tự động lên GitHub Container Registry.

> **Lưu ý**
>
> Mã nguồn cho các ví dụ trong chương này nằm trong các thư mục Chapter06/06-begin và Chapter06/06-end, chứa trạng thái ban đầu và cuối cùng của dự án (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### 6.1 Làm việc với container image trên Docker

Ở Chương 2, tôi đã giới thiệu các thành phần chính của Docker platform. Docker Engine có kiến trúc client/server. Docker CLI là client bạn dùng để tương tác với Docker server. Server chịu trách nhiệm quản lý mọi tài nguyên Docker (ví dụ image, container và network) thông qua Docker daemon. Server cũng có thể tương tác với container registry để upload và download image. Để tiện theo dõi, hình 6.1 cho thấy lại luồng tương tác giữa các thành phần đó.

![Hình 6.1. Docker Engine có kiến trúc client/server và tương tác với container registry](images/06-containerizing-spring-boot/fig-01.png)

*Hình 6.1. Docker Engine có kiến trúc client/server và tương tác với một container registry.*

Phần này sẽ tiếp nối chỗ chúng ta dừng ở Chương 2 và nói kỹ hơn về container image, là các gói thực thi nhẹ chứa mọi thứ cần thiết để chạy ứng dụng bên trong. Bạn sẽ học các đặc điểm chính của một container image, cách tạo một image, và cuối cùng là cách publish nó lên container registry. Trước khi tiếp tục, hãy bảo đảm Docker Engine trên máy bạn đang chạy bằng cách thực thi lệnh `docker version` trong cửa sổ Terminal.

#### 6.1.1 Hiểu về container image

Container image là sản phẩm của việc thực thi một chuỗi lệnh có thứ tự, mỗi lệnh tạo ra một *layer*. Mỗi image gồm nhiều layer, và mỗi layer biểu diễn một thay đổi do lệnh tương ứng tạo ra. Artifact cuối cùng, tức image, có thể được chạy dưới dạng container.

Image có thể được tạo từ con số không hoặc bắt đầu từ một base image. Cách sau phổ biến nhất. Ví dụ, bạn có thể bắt đầu từ một image Ubuntu rồi áp một loạt thay đổi lên trên. Chuỗi lệnh sẽ như sau:

1. Dùng Ubuntu làm base image.
2. Cài Java Runtime Environment.
3. Chạy lệnh `java --version`.

Mỗi lệnh này sẽ sinh ra một layer, tạo nên container image cuối cùng như ở hình 6.2.

![Hình 6.2. Container image gồm một chuỗi layer chỉ đọc có thứ tự](images/06-containerizing-spring-boot/fig-02.png)

*Hình 6.2. Container image gồm một chuỗi layer chỉ đọc có thứ tự. Layer đầu tiên biểu diễn base image; các layer còn lại biểu diễn những thay đổi áp lên trên nó.*

Mọi layer trong container image đều chỉ đọc (read-only). Một khi đã áp, bạn không thể sửa chúng nữa. Nếu cần thay đổi gì, bạn có thể làm bằng cách áp một layer mới lên trên (bằng cách thực thi một lệnh mới). Thay đổi ở các layer trên không ảnh hưởng đến các layer dưới. Cách tiếp cận này gọi là *copy-on-write*: một bản sao của item gốc được tạo ở layer trên, và thay đổi được áp lên bản sao thay vì item gốc.

Khi một image được *chạy* thành container, một layer cuối cùng tự động được áp lên trên tất cả các layer hiện có: *container layer*. Đây là layer duy nhất ghi được, dùng để lưu dữ liệu tạo ra trong lúc container thực thi. Lúc runtime, layer này có thể được dùng để sinh các file mà ứng dụng cần để chạy, hoặc để lưu dữ liệu tạm. Dù ghi được, hãy nhớ rằng nó dễ mất (volatile): khi bạn xóa container, mọi thứ lưu trong layer đó đều biến mất. Hình 6.3 so sánh các layer trong một container đang chạy với các layer trong image tương ứng.

![Hình 6.3. Container đang chạy có thêm một layer ghi được trên các layer của image](images/06-containerizing-spring-boot/fig-03.png)

*Hình 6.3. Container đang chạy có thêm một layer nằm trên các layer của image. Đó là layer duy nhất ghi được, nhưng hãy nhớ rằng nó volatile.*

> **Lưu ý**
>
> Việc mọi layer trong container image đều chỉ đọc có một số hệ quả về bảo mật. Bạn không bao giờ nên lưu secret hay thông tin nhạy cảm ở các layer dưới, vì chúng luôn truy cập được, ngay cả khi các layer trên xóa chúng. Ví dụ, bạn không nên đóng gói password hay encryption key trong container image.

Đến đây bạn đã biết container image được cấu thành thế nào, nhưng chưa thấy cách tạo một image. Đó là phần tiếp theo.

#### 6.1.2 Tạo image bằng Dockerfile

Theo định dạng OCI, bạn có thể định nghĩa một container image bằng cách liệt kê chuỗi lệnh trong một file đặc biệt gọi là *Dockerfile*. Đó là một script đóng vai trò công thức chứa mọi bước để *build* ra image mong muốn.

Trong Dockerfile, mỗi instruction bắt đầu bằng một lệnh theo cú pháp riêng của Docker. Sau đó bạn có thể truyền các lệnh shell quen thuộc làm tham số cho instruction, tùy vào bản phân phối Linux bạn dùng làm base image. Định dạng như sau:

```dockerfile
INSTRUCTION arguments
```

> **Lưu ý**
>
> Docker hỗ trợ Linux container trên các máy kiến trúc AMD64 và ARM64. Nó cũng hỗ trợ Windows container (chỉ chạy được trên hệ Windows), nhưng trong sách này ta chỉ dùng Linux container.

Hãy thực hành bằng cách định nghĩa một Dockerfile để build container image nhắc đến ở mục trước, gồm các instruction chính sau:

1. Dùng Ubuntu làm base image.
2. Cài Java Runtime Environment.
3. Chạy lệnh `java --version`.

Tạo thư mục my-java-image và bên trong là một file rỗng tên Dockerfile, không có phần mở rộng (Chapter06/06-end/my-java-image). Bạn có thể đặt tên khác, nhưng ở đây ta theo quy ước mặc định.

**Listing 6.1 Dockerfile chứa các instruction để build một OCI image**

```dockerfile
FROM ubuntu:22.04  ❶

RUN apt-get update && apt-get install -y default-jre  ❷

ENTRYPOINT ["java", "--version"]  ❸
```

❶ Tạo image mới dựa trên image chính thức của Ubuntu, phiên bản 22.04

❷ Cài JRE bằng các lệnh bash quen thuộc

❸ Định nghĩa entry point thực thi cho container đang chạy

Mặc định, Docker được cấu hình để tìm và tải image từ Docker Hub. Image `ubuntu:22.04` đến từ đó. Docker Hub là registry bạn có thể dùng miễn phí (trong các giới hạn rate limit nhất định), và được cấu hình sẵn khi bạn cài Docker.

Lệnh `java --version` là *entry point* của container khi thực thi. Nếu bạn không chỉ định entry point nào, container sẽ không chạy như một executable. Khác với virtual machine, container được thiết kế để chạy tác vụ, không phải hệ điều hành. Thật vậy, khi chạy một container Ubuntu bằng `docker run ubuntu`, container sẽ thoát ngay vì chưa có tác vụ nào được định nghĩa làm entry point, chỉ có hệ điều hành.

Các instruction phổ biến nhất được định nghĩa trong Dockerfile được liệt kê ở bảng 6.1.

**Bảng 6.1. Các instruction phổ biến nhất dùng trong Dockerfile để build container image**

| Instruction | Mô tả | Ví dụ |
|---|---|---|
| `FROM` | Định nghĩa base image cho các instruction tiếp theo. Phải là instruction đầu tiên trong Dockerfile. | `FROM ubuntu:22.04` |
| `LABEL` | Thêm metadata vào image theo định dạng key/value. Có thể định nghĩa nhiều instruction `LABEL`. | `LABEL version="1.2.1"` |
| `ARG` | Định nghĩa một biến mà người dùng có thể truyền vào lúc build. Có thể định nghĩa nhiều instruction `ARG`. | `ARG JAR_FILE` |
| `RUN` | Thực thi các lệnh được truyền làm tham số trong một layer mới trên các layer hiện có. Có thể định nghĩa nhiều instruction `RUN`. | `RUN apt-get update && apt-get install -y default-jre` |
| `COPY` | Copy file hoặc thư mục từ filesystem của host vào filesystem bên trong container. | `COPY app-0.0.1-SNAPSHOT.jar app.jar` |
| `USER` | Định nghĩa user sẽ chạy tất cả instruction tiếp theo và chính image (khi là container). | `USER sheldon` |
| `ENTRYPOINT` | Định nghĩa chương trình thực thi khi image được chạy thành container. Chỉ instruction `ENTRYPOINT` cuối cùng trong Dockerfile được tính. | `ENTRYPOINT ["/bin/bash"]` |
| `CMD` | Chỉ định giá trị mặc định cho container đang thực thi. Nếu có instruction `ENTRYPOINT`, chúng được truyền làm tham số. Nếu không, nó cũng phải chứa một executable. Chỉ instruction `CMD` cuối cùng trong Dockerfile được tính. | `CMD ["sleep", "10"]` |

Khi đã khai báo đặc tả tạo container image trong Dockerfile, bạn có thể dùng lệnh `docker build` để chạy lần lượt mọi instruction, mỗi instruction tạo ra một layer mới. Toàn bộ quy trình từ Dockerfile đến image rồi container được minh họa ở hình 6.4. Hãy để ý rằng instruction đầu tiên trong Dockerfile tạo ra layer thấp nhất của image.

![Hình 6.4. Image được build từ Dockerfile, mỗi instruction tạo ra một layer theo thứ tự](images/06-containerizing-spring-boot/fig-04.png)

*Hình 6.4. Image được build từ Dockerfile. Mỗi instruction trong Dockerfile tạo ra một chuỗi layer có thứ tự trong image.*

Giờ mở cửa sổ Terminal, chuyển đến thư mục my-java-image nơi có Dockerfile và chạy lệnh sau (đừng quên dấu chấm cuối).

```bash
$ docker build -t my-java-image:1.0.0 .
```

Cú pháp lệnh được giải thích ở hình 6.5.

![Hình 6.5. Lệnh Docker CLI để build một image mới với tên và phiên bản cho trước](images/06-containerizing-spring-boot/fig-05.png)

*Hình 6.5. Lệnh Docker CLI để build một image mới với tên và phiên bản cho trước*

Khi build xong, bạn có thể xem vài thông tin về image vừa tạo bằng lệnh `docker images`:

```bash
$ docker images my-java-image
REPOSITORY      TAG       IMAGE ID       CREATED         SIZE
my-java-image   1.0.0     96d1f58857aa   6 seconds ago   549MB
```

Cách tiếp cận theo layer khiến việc build image rất hiệu quả. Mỗi image layer là một delta so với layer trước, và Docker cache tất cả. Nếu bạn chỉ thay đổi một trong số chúng rồi build lại image, chỉ layer đó và các layer sau được tạo lại. Nếu bạn chạy container từ phiên bản mới của một image lưu trong registry, chỉ các layer mới được tải về, cải thiện hiệu năng lúc runtime.

Vì lý do đó, bạn nên sắp xếp layer theo khả năng thay đổi của chúng để tối ưu quy trình build image. Đặt các instruction thay đổi thường xuyên hơn về cuối Dockerfile.

Container image có thể được chạy bằng lệnh `docker run`, lệnh này khởi động container và thực thi tiến trình được mô tả làm entry point trong Dockerfile:

```text
$ docker run --rm my-java-image:1.0.0

openjdk 11.0.15 2022-04-19
OpenJDK Runtime Environment (build 11.0.15+10-Ubuntu-0ubuntu0.22.04.1)
OpenJDK 64-Bit Server VM (build 11.0.15+10-Ubuntu-0ubuntu0.22.04.1, mixed mode, sharing)
```

Sau khi thực thi xong, container sẽ dừng. Vì bạn đã dùng tham số `--rm`, container sẽ được tự động xóa sau khi kết thúc.

> **Lưu ý**
>
> Khi chạy lệnh trên, bạn sẽ thấy OpenJDK mặc định trong Ubuntu 22.04 là Java 11 thay vì phiên bản 17 mà ta dùng xuyên suốt cuốn sách.

Giờ hãy xem cách publish image lên container registry.

#### 6.1.3 Publish image lên GitHub Container Registry

Đến đây bạn đã học cách định nghĩa, build và chạy một container image. Trong phần này, tôi sẽ hoàn thiện bức tranh bằng cách nói thêm về container registry.

Container registry đối với image cũng như Maven repository đối với Java library. Nhiều nhà cung cấp cloud có registry riêng kèm các dịch vụ bổ sung, như quét lỗ hổng image và image được chứng nhận. Mặc định, bản cài Docker được cấu hình dùng container registry do công ty Docker cung cấp (Docker Hub), nơi lưu image cho nhiều dự án mã nguồn mở phổ biến như PostgreSQL, RabbitMQ và Redis. Ta sẽ tiếp tục dùng nó để pull image của bên thứ ba, như bạn đã làm với Ubuntu ở mục trước.

Thế còn publish image của riêng bạn thì sao? Bạn hoàn toàn có thể dùng Docker Hub hoặc một registry của nhà cung cấp cloud như Azure Container Registry. Với dự án cụ thể mà chúng ta làm xuyên suốt sách, tôi chọn dựa vào GitHub Container Registry (https://docs.github.com/en/packages) vì một vài lý do:

- Nó dùng được với mọi tài khoản GitHub cá nhân và miễn phí cho repository công khai. Bạn cũng có thể dùng với repository riêng tư, nhưng có một số hạn chế.
- Nó cho phép truy cập ẩn danh các container image công khai mà không bị rate limit, ngay cả với tài khoản miễn phí.
- Nó tích hợp trọn vẹn vào hệ sinh thái GitHub, cho phép đi từ image đến mã nguồn liên quan một cách liền mạch.
- Nó cho phép sinh nhiều token để truy cập registry ngay cả với tài khoản miễn phí. Bạn nên cấp một access token khác nhau cho mỗi trường hợp sử dụng, và GitHub cho phép điều đó qua tính năng personal access token (PAT) mà không giới hạn số token. Hơn nữa, nếu truy cập GitHub Container Registry từ GitHub Actions, bạn không cần cấu hình PAT: bạn được GitHub tự cấu hình sẵn một token, và nó được cung cấp an toàn cho pipeline tự động mà không cần cấu hình thêm.

Publish image lên GitHub Container Registry đòi hỏi bạn phải được xác thực, và để làm vậy bạn cần một personal access token (PAT). Vào tài khoản GitHub, chọn Settings > Developer Settings > Personal access tokens, rồi chọn Generate New Token. Nhập một tên có nghĩa và gán scope `write:packages` để token có quyền publish image lên container registry (hình 6.6). Cuối cùng, sinh token và copy giá trị của nó. GitHub chỉ hiện giá trị token đúng một lần. Nhớ lưu lại, vì bạn sẽ cần nó ngay.

![Hình 6.6. Personal access token cấp quyền ghi vào GitHub Container Registry](images/06-containerizing-spring-boot/fig-06.png)

*Hình 6.6. Personal access token cấp quyền ghi vào GitHub Container Registry*

Tiếp theo, mở cửa sổ Terminal và xác thực với GitHub Container Registry (bảo đảm Docker Engine đang chạy). Khi được hỏi, nhập username (username GitHub của bạn) và password (PAT GitHub của bạn):

```bash
$ docker login ghcr.io
```

Nếu đã làm theo, trên máy bạn sẽ có Docker image tùy chỉnh `my-java-image`. Nếu chưa, hãy bảo đảm bạn đã thực hiện các thao tác mô tả ở mục trước.

Container image tuân theo các quy ước đặt tên chung, được các container registry tương thích OCI áp dụng: `<container_registry>/<namespace>/<name>[:<tag>]`:

- *Container registry*: Hostname của container registry nơi lưu image. Khi dùng Docker Hub, hostname là `docker.io` và thường được bỏ qua. Docker Engine sẽ ngầm thêm `docker.io` vào trước tên image nếu bạn không chỉ định registry. Khi dùng GitHub Container Registry, hostname là `ghcr.io` và phải ghi tường minh.
- *Namespace*: Khi dùng Docker Hub hoặc GitHub Container Registry, namespace là username Docker/GitHub của bạn viết toàn chữ thường. Ở các registry khác, nó có thể là đường dẫn đến repository.
- *Name và tag*: Tên image đại diện cho repository (hay *package*) chứa mọi phiên bản image của bạn. Theo sau có thể là một tag để chọn phiên bản cụ thể. Nếu không định nghĩa tag, tag `latest` được dùng mặc định.

Các image chính thức như `ubuntu` hay `postgresql` có thể được tải về chỉ bằng tên, tên này được ngầm chuyển thành tên đầy đủ như `docker.io/library/ubuntu` hoặc `docker.io/library/postgres`.

Khi upload image lên GitHub Container Registry, bạn bắt buộc dùng tên đầy đủ, theo định dạng `ghcr.io/<your_github_username>/<image_name>`. Ví dụ, username GitHub của tôi là `ThomasVitale`, và mọi image cá nhân của tôi có tên `ghcr.io/thomasvitale/<image_name>` (hãy để ý username được chuyển thành chữ thường).

Vì trước đó bạn đã build image với tên `my-java-image:1.0.0`, bạn phải gán cho nó một tên đầy đủ trước khi publish lên container registry (tức là cần *tag* image). Bạn có thể làm bằng lệnh `docker tag`:

```bash
$ docker tag my-java-image:1.0.0 \
    ghcr.io/<your_github_username>/my-java-image:1.0.0
```

Sau đó bạn cuối cùng cũng có thể *push* nó lên GitHub Container Registry:

```bash
$ docker push ghcr.io/<your_github_username>/my-java-image:1.0.0
```

Vào tài khoản GitHub, chuyển đến trang profile và mở mục Packages. Bạn sẽ thấy một mục `my-java-image` mới. Nếu bấm vào, bạn sẽ thấy image `ghcr.io/<your_github_username>/my-java-image:1.0.0` vừa publish (hình 6.7). Mặc định, repository lưu image mới của bạn sẽ ở chế độ riêng tư.

![Hình 6.7. GitHub Container Registry, image nằm trong mục Packages của profile](images/06-containerizing-spring-boot/fig-07.png)

*Hình 6.7. GitHub Container Registry là registry công khai mà bạn có thể dùng để publish container image. Bạn có thể xem image của mình trong mục Packages của profile GitHub.*

> **Mẹo**
>
> Cũng từ trang Packages đó, bạn có thể xóa image đã publish hoặc toàn bộ image repository (được gọi là *package* trong GitHub) bằng cách vào Package Settings qua link ở sidebar.

Phần này kết thúc ở đây. Giờ bạn đã biết các đặc điểm chính của container image, cách tạo và publish chúng, hãy đi sâu vào việc đóng gói ứng dụng Spring Boot thành image.

### 6.2 Đóng gói ứng dụng Spring Boot thành container image

Ở các chương trước, ta đã xây dựng ứng dụng Catalog Service với REST API và tích hợp database. Trong phần này, như một bước trung gian trước khi deploy lên Kubernetes, ta sẽ build một image để chạy Catalog Service dưới dạng container trên Docker.

Trước hết tôi sẽ điểm qua một số khía cạnh bạn nên cân nhắc khi đóng gói ứng dụng Spring Boot thành container image. Sau đó tôi sẽ chỉ cách làm bằng Dockerfile và bằng Cloud Native Buildpacks.

#### 6.2.1 Chuẩn bị Spring Boot để container hóa

Đóng gói ứng dụng Spring Boot thành container image nghĩa là ứng dụng sẽ chạy trong một ngữ cảnh cô lập, bao gồm tài nguyên tính toán và network. Từ sự cô lập này có thể nảy sinh hai câu hỏi chính:

- Làm sao bạn truy cập ứng dụng qua network?
- Làm sao cho nó tương tác với các container khác?

Ta sẽ xem xét hai vấn đề đó ngay sau đây.

*EXPOSE APPLICATION SERVICE QUA PORT FORWARDING*

Ở Chương 2, khi chạy Catalog Service dưới dạng container, bạn đã map port 8080, nơi ứng dụng expose các service của nó, tới port 8080 trên máy local. Sau đó, bạn có thể dùng ứng dụng bằng cách truy cập http://localhost:8080. Việc bạn làm ở đó gọi là *port forwarding* hay *port mapping* hay *port publishing*, được dùng để làm cho ứng dụng đã container hóa truy cập được từ thế giới bên ngoài.

Mặc định, container tham gia một network cô lập bên trong Docker host. Nếu muốn truy cập bất kỳ container nào từ mạng local, bạn phải cấu hình port mapping một cách tường minh. Ví dụ, khi chạy ứng dụng Catalog Service, bạn đã chỉ định mapping làm tham số cho lệnh `docker run`: `-p 8080:8080` (số đầu là port bên ngoài, số sau là port của container). Hình 6.8 minh họa cách hoạt động.

![Hình 6.8. Port mapping chuyển tiếp traffic từ network của container ra bên ngoài](images/06-containerizing-spring-boot/fig-08.png)

*Hình 6.8. Port mapping cho phép truy cập các service mà ứng dụng container hóa expose bằng cách chuyển tiếp traffic từ network của container ra thế giới bên ngoài.*

*DÙNG DNS SERVER TÍCH HỢP CỦA DOCKER CHO SERVICE DISCOVERY*

Nhờ port forwarding, ứng dụng Catalog Service ở chương trước có thể truy cập máy chủ database PostgreSQL qua URL `jdbc:postgresql://localhost:5432`, dù database chạy trong container. Tương tác này được thể hiện ở hình 6.9. Tuy nhiên, khi chạy Catalog Service dưới dạng container, bạn sẽ không làm vậy được nữa, vì `localhost` lúc này đại diện cho bên trong container chứ không phải máy local của bạn. Làm sao giải quyết vấn đề này?

![Hình 6.9. Catalog Service tương tác với container PostgreSQL nhờ port mapping](images/06-containerizing-spring-boot/fig-09.png)

*Hình 6.9. Ứng dụng Catalog Service có thể tương tác với container PostgreSQL nhờ port mapping, khiến database truy cập được từ bên ngoài.*

Docker có một DNS server tích hợp cho phép các container trong cùng network tìm thấy nhau bằng tên container thay vì hostname hay địa chỉ IP. Ví dụ, Catalog Service sẽ có thể gọi server PostgreSQL qua URL `jdbc:postgresql://polar-postgres:5432`, trong đó `polar-postgres` là tên container. Hình 6.10 cho thấy cách hoạt động. Ở phần sau của chương, bạn sẽ thấy cách đạt được kết quả này bằng code.

![Hình 6.10. Container Catalog Service tương tác trực tiếp với PostgreSQL trên cùng Docker network](images/06-containerizing-spring-boot/fig-10.png)

*Hình 6.10. Container Catalog Service có thể tương tác trực tiếp với container PostgreSQL vì cả hai cùng nằm trên một Docker network.*

Vậy trước khi tiếp tục, hãy tạo một network để Catalog Service và PostgreSQL nói chuyện với nhau bằng tên container thay vì địa chỉ IP hay hostname. Bạn có thể chạy lệnh này từ bất kỳ cửa sổ Terminal nào:

```bash
$ docker network create catalog-network
```

Tiếp theo, kiểm tra xem network đã được tạo thành công:

```bash
$ docker network ls
NETWORK ID     NAME              DRIVER    SCOPE
178c7a048fa9   catalog-network   bridge    local
...
```

Sau đó bạn có thể khởi động một container PostgreSQL, chỉ định nó thuộc `catalog-network` vừa tạo. Dùng tham số `--net` bảo đảm container tham gia network được chỉ định và dựa vào DNS server tích hợp của Docker:

```bash
$ docker run -d \
    --name polar-postgres \
    --net catalog-network \
    -e POSTGRES_USER=user \
    -e POSTGRES_PASSWORD=password \
    -e POSTGRES_DB=polardb_catalog \
    -p 5432:5432 \
    postgres:14.4
```

Nếu lệnh thất bại, có thể container PostgreSQL từ Chương 5 vẫn đang chạy. Xóa nó bằng `docker rm -fv polar-postgres` rồi chạy lại lệnh trên.

#### 6.2.2 Container hóa Spring Boot bằng Dockerfile

Ứng dụng cloud native là self-contained. Spring Boot cho phép đóng gói ứng dụng thành JAR độc lập, gồm mọi thứ cần để chạy trừ runtime environment. Điều đó làm việc container hóa rất đơn giản, vì ngoài JAR artifact, thứ duy nhất bạn cần trong container image là một hệ điều hành và một JRE. Phần này sẽ chỉ cho bạn cách container hóa ứng dụng Catalog Service bằng Dockerfile.

Trước hết, bạn cần xác định muốn dựa image của mình trên image nào. Bạn có thể chọn image Ubuntu như ta đã làm trước đó rồi cài JRE tường minh, hoặc chọn một base image đã có sẵn JRE, tiện hơn. Mọi bản phân phối OpenJDK lớn đều có image tương ứng trên Docker Hub. Cứ chọn bản bạn thích. Trong ví dụ này tôi sẽ dùng Eclipse Temurin 17, cùng bản OpenJDK tôi đã dùng ở local đến giờ. Sau đó bạn cần copy file JAR của Catalog Service vào chính image. Cuối cùng, khai báo entry point cho việc thực thi container là lệnh chạy ứng dụng trên JRE.

Mở dự án Catalog Service (catalog-service) và tạo một file rỗng tên Dockerfile (không có phần mở rộng) ở thư mục gốc. File đó sẽ chứa công thức để container hóa ứng dụng.

**Listing 6.2 Dockerfile mô tả image Catalog Service**

```dockerfile
FROM eclipse-temurin:17  ❶
WORKDIR workspace  ❷
ARG JAR_FILE=build/libs/*.jar  ❸
COPY ${JAR_FILE} catalog-service.jar  ❹
ENTRYPOINT ["java", "-jar", "catalog-service.jar"]  ❺
```

❶ Base image Ubuntu đã cài sẵn bản phân phối Eclipse Temurin của JRE

❷ Đổi thư mục làm việc hiện tại thành “workspace”

❸ Build argument chỉ định vị trí file JAR của ứng dụng trong dự án

❹ Copy file JAR của ứng dụng từ máy local vào image

❺ Đặt entry point của container để chạy ứng dụng

Dockerfile này khai báo argument `JAR_FILE`, có thể chỉ định khi tạo image bằng lệnh `docker build`.

Trước khi tiếp tục, bạn cần build JAR artifact cho ứng dụng Catalog Service. Mở cửa sổ Terminal và chuyển đến thư mục gốc của dự án Catalog Service. Trước hết, build JAR artifact:

```bash
$ ./gradlew clean bootJar
```

Mặc định, script Dockerfile sẽ copy file JAR của ứng dụng từ đường dẫn mà Gradle dùng: `build/libs/`. Vì vậy nếu dùng Gradle, bạn có thể build container image bằng lệnh:

```bash
$ docker build -t catalog-service .
```

Nếu dùng Maven, bạn có thể chỉ định vị trí mà Maven dùng dưới dạng build argument bằng lệnh sau (đừng quên dấu chấm cuối):

```bash
$ docker build --build-arg JAR_FILE=target/*.jar -t catalog-service .
```

Cả hai trường hợp đều cho bạn ứng dụng Catalog Service được đóng gói thành container image. Vì ta chưa chỉ định phiên bản nào, image sẽ tự động được tag là `latest`. Hãy kiểm tra xem nó hoạt động không.

Nhớ hai khía cạnh tôi đã đề cập ở mục trước: port forwarding và việc dùng DNS server tích hợp của Docker. Bạn có thể xử lý chúng bằng cách thêm hai tham số vào lệnh `docker run`:

- `-p 9001:9001` sẽ map port 9001 bên trong container (nơi Catalog Service expose các service) tới port 9001 trên localhost của bạn.
- `--net catalog-network` sẽ kết nối container Catalog Service vào catalog-network đã tạo trước đó để nó liên lạc được với container PostgreSQL.

Vậy vẫn chưa đủ. Ở chương trước, ta đã đặt property `spring.datasource.url` cho Catalog Service là `jdbc:postgresql://localhost:5432/polardb_catalog`. Vì nó trỏ đến `localhost`, nó sẽ không hoạt động từ bên trong container. Bạn đã biết cách cấu hình ứng dụng Spring Boot từ bên ngoài mà không cần compile lại, đúng không? Một environment variable là đủ. Ta cần ghi đè property `spring.datasource.url` và chỉ định cùng URL đó, thay `localhost` bằng tên container PostgreSQL: `polar-postgres`. Dùng thêm một environment variable khác, ta cũng có thể bật Spring profile `testdata` để kích hoạt việc tạo dữ liệu test trong danh mục:

```bash
$ docker run -d \
    --name catalog-service \
    --net catalog-network \
    -p 9001:9001 \
    -e SPRING_DATASOURCE_URL=jdbc:postgresql://polar-postgres:5432/polardb_catalog \
    -e SPRING_PROFILES_ACTIVE=testdata \
    catalog-service
```

Lệnh khá dài nhỉ? Nhưng bạn sẽ không dùng Docker CLI lâu đâu, tôi hứa. Ở phần sau của chương, tôi sẽ giới thiệu Docker Compose.

Mở cửa sổ Terminal, gọi ứng dụng và kiểm tra nó hoạt động đúng như ở Chương 5:

```bash
$ http :9001/books
```

Khi xong, nhớ xóa cả hai container:

```bash
$ docker rm -f catalog-service polar-postgres
```

Cách làm bạn vừa theo hoàn toàn ổn để thử nghiệm Docker trong môi trường phát triển và hiểu cách image hoạt động, nhưng bạn cần cân nhắc một số khía cạnh trước khi đạt được image đạt chuẩn production. Đó là chủ đề của phần tiếp theo.

#### 6.2.3 Build container image cho production

Bắt đầu với Dockerfile ban đầu có thể không khó lắm, nhưng build image đạt chuẩn production có thể đầy thách thức. Trong phần này, bạn sẽ thấy cách cải thiện image đã build ở mục trước.

Bạn sẽ dùng tính năng layered-JAR của Spring Boot để build image hiệu quả hơn. Sau đó bạn sẽ xem xét các khía cạnh bảo mật thiết yếu liên quan đến container image. Cuối cùng, tôi sẽ bàn một số yếu tố cần cân nhắc khi chọn giữa Dockerfile và Cloud Native Buildpacks để container hóa ứng dụng.

*HIỆU NĂNG*

Khi build container image, bạn nên cân nhắc hiệu năng cả lúc build lẫn lúc chạy. Kiến trúc theo layer đặc trưng của OCI image cho phép cache và tái sử dụng các layer không đổi khi build image. Container registry lưu image theo layer, nên khi bạn pull phiên bản mới, chỉ các layer thay đổi được tải về. Đó là một lợi thế đáng kể trong môi trường cloud, xét đến thời gian và băng thông bạn tiết kiệm được cho mọi instance của ứng dụng.

Ở mục trước, bạn đã copy file JAR độc lập của Catalog Service vào một layer trong image. Kết quả là mỗi khi bạn thay đổi điều gì trong ứng dụng, toàn bộ layer phải được build lại. Xét tình huống bạn chỉ thêm một REST endpoint mới vào ứng dụng. Ngay cả khi mọi Spring library và dependency không đổi, khác biệt duy nhất nằm trong code của bạn, bạn vẫn phải build lại cả layer, vì mọi thứ nằm chung. Ta có thể làm tốt hơn. Và Spring Boot có thể giúp.

Đặt uber-JAR vào container image chưa bao giờ hiệu quả. JAR artifact là một file nén chứa mọi dependency, class và resource mà ứng dụng dùng. Tất cả file đó được tổ chức thành thư mục và thư mục con bên trong JAR. Ta có thể giải nén các JAR artifact chuẩn và đặt mỗi thư mục ở một image layer khác nhau. Từ phiên bản 2.3, Spring Boot làm việc đó còn hiệu quả hơn bằng cách đưa vào một cách đóng gói ứng dụng thành JAR artifact mới: chế độ layered-JAR. Và từ Spring Boot 2.4, đó là chế độ mặc định, nên bạn không cần cấu hình gì thêm để dùng tính năng mới.

Ứng dụng đóng gói ở *chế độ layered-JAR* được cấu thành từ các layer, tương tự cách container image hoạt động. Tính năng mới này rất tốt để build image hiệu quả hơn. Với cách đóng gói JAR mới, ta có thể giải nén JAR artifact rồi tạo một image layer riêng cho mỗi JAR layer. Mục tiêu là để các class của bạn (thay đổi thường xuyên hơn) nằm ở layer riêng so với các dependency của dự án (thay đổi ít hơn).

Mặc định, ứng dụng Spring Boot được đóng gói thành JAR artifact gồm các layer sau, tính từ layer thấp nhất:

- `dependencies`: Cho mọi dependency chính được thêm vào dự án
- `spring-boot-loader`: Cho các class mà thành phần Spring Boot loader dùng
- `snapshot-dependencies`: Cho mọi snapshot dependency
- `application`: Cho các class và resource của ứng dụng

Nếu xét tình huống trước đó, bạn thêm một REST endpoint mới vào ứng dụng đã có, khi container hóa chỉ layer `application` phải build lại. Hơn nữa, khi nâng cấp ứng dụng trong production, chỉ layer mới đó phải được tải về các node đang chạy container, khiến việc nâng cấp nhanh và rẻ hơn (nhất là trên cloud platform, nơi tính tiền theo băng thông đã dùng).

Hãy cập nhật Dockerfile trước đó để container hóa Catalog Service hiệu quả hơn bằng chế độ layered-JAR. Dùng chiến lược mới này nghĩa là cần một số công việc chuẩn bị để copy file JAR vào image và giải nén nó thành bốn layer đã mô tả. Ta không muốn giữ file JAR gốc trong image, nếu không kế hoạch tối ưu sẽ không hiệu quả. Docker có giải pháp cho việc đó: *multi-stage build*.

Ta sẽ chia công việc thành hai stage. Ở stage đầu, ta trích các layer từ file JAR. Stage thứ hai là nơi đặt mỗi JAR layer vào một image layer riêng. Cuối cùng, kết quả của stage đầu bị loại bỏ (kể cả file JAR gốc), còn stage thứ hai tạo ra container image cuối cùng.

**Listing 6.3 Dockerfile hiệu quả hơn để build image Catalog Service**

```dockerfile
FROM eclipse-temurin:17 AS builder  ❶
WORKDIR workspace
ARG JAR_FILE=build/libs/*.jar  ❷
COPY ${JAR_FILE} catalog-service.jar  ❸
RUN java -Djarmode=layertools -jar catalog-service.jar extract  ❹

FROM eclipse-temurin:17  ❺
WORKDIR workspace
COPY --from=builder workspace/dependencies/ ./  ❻
COPY --from=builder workspace/spring-boot-loader/ ./
COPY --from=builder workspace/snapshot-dependencies/ ./
COPY --from=builder workspace/application/ ./
ENTRYPOINT ["java", "org.springframework.boot.loader.JarLauncher"]  ❼
```

❶ Base image OpenJDK cho stage đầu

❷ Build argument chỉ định vị trí file JAR của ứng dụng trong dự án

❸ Copy file JAR của ứng dụng từ máy local vào image, trong thư mục “workspace”

❹ Trích các layer từ file nén theo chế độ layered-JAR

❺ Base image OpenJDK cho stage thứ hai

❻ Copy mỗi JAR layer từ stage đầu sang stage thứ hai, trong thư mục “workspace”

❼ Dùng Spring Boot Launcher để khởi động ứng dụng từ các layer thay vì từ uber-JAR

> **Lưu ý**
>
> Nếu bạn muốn đổi cấu hình các layer trong file JAR thì sao? Như mọi khi, Spring Boot cung cấp giá trị mặc định hợp lý, nhưng bạn có thể tùy chỉnh cho phù hợp nhu cầu. Có lẽ dự án của bạn có các dependency dùng chung nội bộ mà bạn muốn đặt vào layer riêng, vì chúng thay đổi thường xuyên hơn dependency bên thứ ba. Bạn có thể làm điều đó qua Spring Boot Gradle hoặc Maven plugin. Để biết thêm, tham khảo tài liệu Spring Boot tại https://spring.io/projects/spring-boot.

Quy trình build và chạy container giống như trước, nhưng giờ image hiệu quả hơn và được tối ưu lúc build lẫn lúc thực thi. Tuy nhiên, nó vẫn chưa sẵn sàng cho production. Còn bảo mật thì sao? Đó là chủ đề của phần tiếp theo.

*BẢO MẬT*

Bảo mật là khía cạnh trọng yếu mà những người mới bắt đầu với Docker và container hóa quá thường đánh giá thấp. Bạn nên biết rằng container mặc định chạy bằng user root, có thể cho phép chúng chiếm quyền root trên Docker host. Bạn có thể giảm rủi ro bằng cách tạo một user không đặc quyền và dùng nó để chạy tiến trình entry point định nghĩa trong Dockerfile, theo nguyên tắc least privilege.

Xét Dockerfile bạn đã viết cho Catalog Service. Bạn có thể cải thiện nó bằng cách thêm các bước mới để tạo một user không phải root sẽ chạy ứng dụng.

**Listing 6.4 Dockerfile an toàn hơn để build image Catalog Service**

```dockerfile
FROM eclipse-temurin:17 AS builder
WORKDIR workspace
ARG JAR_FILE=build/libs/*.jar
COPY ${JAR_FILE} catalog-service.jar
RUN java -Djarmode=layertools -jar catalog-service.jar extract

FROM eclipse-temurin:17
RUN useradd spring  ❶
USER spring  ❷
WORKDIR workspace
COPY --from=builder workspace/dependencies/ ./
COPY --from=builder workspace/spring-boot-loader/ ./
COPY --from=builder workspace/snapshot-dependencies/ ./
COPY --from=builder workspace/application/ ./
ENTRYPOINT ["java", "org.springframework.boot.loader.JarLauncher"]
```

❶ Tạo user “spring”

❷ Cấu hình “spring” làm user hiện tại

Như đã lưu ý, bạn không bao giờ nên lưu secret như password hay key trong container image. Ngay cả khi chúng bị xóa ở layer trên, chúng vẫn nguyên vẹn ở layer gốc và dễ dàng truy cập được.

Cuối cùng, điều cũng rất quan trọng là dùng base image và library cập nhật trong Dockerfile. Quét lỗ hổng container image là một best practice nên được áp dụng và tự động hóa trong deployment pipeline. Ở Chương 3, bạn đã học cách dùng grype để quét lỗ hổng codebase. Giờ ta cũng sẽ dùng nó để quét container image.

Dùng Dockerfile đã cập nhật, build một container image mới cho Catalog Service. Mở cửa sổ Terminal, chuyển đến thư mục gốc của Catalog Service và chạy lệnh này (đừng quên dấu chấm cuối):

```bash
$ docker build -t catalog-service .
```

Tiếp theo, dùng `grype` để kiểm tra xem image mới tạo có lỗ hổng nào không:

```bash
$ grype catalog-service
```

Bạn có tìm thấy lỗ hổng mức độ nghiêm trọng cao nào không? Bàn về supply chain security và quản lý rủi ro liên quan nằm ngoài phạm vi sách này. Tôi muốn chỉ cho bạn cách thực hiện và tự động hóa việc quét lỗ hổng cho application artifact, còn việc xử lý kết quả quét thì tôi để bạn. Tôi không thể nhấn mạnh đủ tầm quan trọng của việc xác định một chiến lược bảo mật trong tổ chức và tự động hóa, nhiều nhất có thể, việc kiểm tra tuân thủ nó xuyên suốt toàn bộ value stream.

Trong phần này, tôi đã đề cập một vài khía cạnh thiết yếu bạn nên cân nhắc khi build container image đạt chuẩn production, nhưng còn nhiều điều nữa. Có cách nào khác để build container image đạt chuẩn production không? Phần sau giới thiệu một lựa chọn khác.

*DOCKERFILE HAY BUILDPACKS*

Dockerfile rất mạnh, và cho bạn toàn quyền kiểm soát chi tiết đối với kết quả. Tuy nhiên, chúng đòi hỏi chăm sóc và bảo trì thêm, và có thể dẫn đến một số thách thức trong value stream.

Là lập trình viên, bạn có thể không muốn phải lo mọi vấn đề hiệu năng và bảo mật ta vừa bàn. Bạn có thể thích tập trung vào code ứng dụng hơn. Suy cho cùng, một lý do để chuyển lên cloud là mang giá trị đến khách hàng nhanh hơn. Thêm bước Dockerfile và xét mọi vấn đề đó có thể không dành cho bạn.

Là người vận hành, có thể khó kiểm soát và bảo vệ supply chain trong tổ chức khi container image được build từ Dockerfile. Khá phổ biến là đầu tư thời gian viết một Dockerfile *hoàn hảo* rồi copy nó sang nhiều repository của các ứng dụng khác nhau. Nhưng khó giữ mọi team thống nhất, kiểm tra việc tuân theo Dockerfile đã được phê duyệt, đồng bộ mọi thay đổi trong toàn tổ chức, và hiểu ai chịu trách nhiệm cái gì.

Cloud Native Buildpacks đem lại một cách tiếp cận khác, tập trung vào tính nhất quán, bảo mật, hiệu năng và governance. Là lập trình viên, bạn có một công cụ tự động build OCI image sẵn sàng cho production từ mã nguồn ứng dụng mà không cần viết Dockerfile. Là người vận hành, bạn có một công cụ định nghĩa, kiểm soát và bảo vệ application artifact trong toàn tổ chức.

Rốt cuộc, quyết định dùng Dockerfile hay công cụ như Buildpacks tùy vào tổ chức và yêu cầu của bạn. Cả hai cách đều hợp lệ và được dùng trong production. Nhìn chung, tôi khuyên dùng Buildpacks trừ khi có lý do hợp lý để không dùng.

> **Lưu ý**
>
> Một lựa chọn khác để đóng gói ứng dụng Java thành container image mà không viết Dockerfile là dùng Jib, một plugin Gradle và Maven do Google phát triển (https://github.com/GoogleContainerTools/jib).

Trong phần tiếp theo và phần còn lại của sách, ta sẽ dùng Cloud Native Buildpacks thay vì Dockerfile. Với tôi, việc cho bạn thấy Dockerfile hoạt động thế nào là quan trọng, vì nó giúp hiểu các tính năng và layer của container image dễ hơn. Hơn nữa, tôi muốn chỉ cho bạn cách viết một Dockerfile cơ bản để container hóa ứng dụng Spring Boot, nhằm làm rõ cần những gì và minh họa việc thực thi JAR của ứng dụng từ bên trong container. Cuối cùng, bạn sẽ debug container dễ hơn khi có sự cố, ngay cả khi chúng do Buildpacks tự sinh, vì giờ bạn biết cách build image từ đầu. Nếu muốn tìm hiểu thêm về Dockerfile cho ứng dụng Spring Boot, tôi khuyên bạn xem tài liệu chính thức (https://spring.io/projects/spring-boot).

#### 6.2.4 Container hóa Spring Boot bằng Cloud Native Buildpacks

Cloud Native Buildpacks ([https://buildpacks.io](https://buildpacks.io/)) là dự án do CNCF bảo trợ nhằm “biến mã nguồn ứng dụng của bạn thành image chạy được trên mọi cloud”. Khi giới thiệu container ở Chương 1, tôi đã nhấn mạnh rằng các nền tảng PaaS như Heroku và Cloud Foundry thực ra dùng container ở hậu trường, chuyển mã nguồn ứng dụng của bạn thành container trước khi chạy. Buildpacks là công cụ họ dùng để làm việc đó.

Cloud Native Buildpacks được phát triển và hoàn thiện dựa trên kinh nghiệm nhiều năm của Heroku và Pivotal trong việc chạy ứng dụng cloud native dưới dạng container trên nền tảng PaaS của họ. Đây là một dự án đã trưởng thành, và từ Spring Boot 2.3, nó được tích hợp native vào Spring Boot Plugin cho cả Gradle và Maven, nên bạn không bắt buộc cài Buildpacks CLI chuyên dụng (`pack`).

Dưới đây là một số tính năng của nó:

- Tự nhận diện loại ứng dụng và đóng gói mà không cần Dockerfile.
- Hỗ trợ nhiều ngôn ngữ và nền tảng.
- Hiệu năng cao nhờ caching và layering.
- Bảo đảm build tái lập được (reproducible build).
- Dựa trên các best practice về bảo mật.
- Tạo ra image đạt chuẩn production.
- Hỗ trợ build native image bằng GraalVM.

> **Lưu ý**
>
> Nếu muốn biết thêm về Cloud Native Buildpacks, tôi khuyên bạn xem “Cloud Native Buildpacks with Emily Casey” (http://mng.bz/M0xB). Emily Casey là thành viên của team cốt lõi Buildpacks.

Quy trình sinh container được điều phối bởi một image *builder* chứa toàn bộ thông tin về cách container hóa ứng dụng. Thông tin đó được cung cấp dưới dạng một chuỗi *buildpack*, mỗi cái chuyên về một khía cạnh cụ thể của ứng dụng (như hệ điều hành, OpenJDK và cấu hình JVM). Spring Boot Plugin dùng builder Paketo Buildpacks, một implementation của đặc tả Cloud Native Buildpacks, hỗ trợ nhiều loại ứng dụng, gồm cả ứng dụng Java và Spring Boot ([https://paketo.io](https://paketo.io/)).

Thành phần builder Paketo dựa vào một loạt buildpack mặc định để thực hiện việc build. Cấu trúc này rất module hóa và tùy biến được. Bạn có thể thêm buildpack mới vào chuỗi (ví dụ để thêm một monitoring agent vào ứng dụng), thay buildpack có sẵn (ví dụ thay Bellsoft Liberica OpenJDK mặc định bằng Microsoft OpenJDK), hoặc thậm chí dùng hẳn một builder image khác.

> **Lưu ý**
>
> Dự án Cloud Native Buildpacks quản lý một registry nơi bạn có thể khám phá và phân tích các buildpack dùng để container hóa ứng dụng, gồm mọi buildpack của implementation Paketo ([https://registry.buildpacks.io](https://registry.buildpacks.io/)).

Phần tích hợp Buildpacks do Spring Boot Plugin cung cấp có thể cấu hình trong file build.gradle của dự án Catalog Service. Hãy cấu hình tên image và chỉ định phiên bản Java qua một environment variable.

**Listing 6.5 Cấu hình để container hóa Catalog Service**

```groovy
bootBuildImage {  ❶
  imageName = "${project.name}"  ❷
  environment = ["BP_JVM_VERSION" : "17.*"]  ❸
}
```

❶ Task của Spring Boot Plugin để build OCI image bằng Buildpacks

❷ Tên OCI image cần build. Tên này trùng với tên định nghĩa trong cấu hình Gradle của dự án. Khi làm việc ở local, ta dựa vào tag ngầm “latest” thay vì số phiên bản.

❸ Phiên bản JVM sẽ cài trong image. Nó dùng phiên bản Java 17 mới nhất.

Hãy build image bằng cách chạy lệnh sau:

```bash
$ ./gradlew bootBuildImage
```

> **Cảnh báo**
>
> Tại thời điểm viết sách, dự án Paketo đang bổ sung hỗ trợ cho image ARM64. Bạn có thể theo dõi tiến độ tính năng trên dự án Paketo Buildpacks trên GitHub: https://github.com/paketo-buildpacks/stacks/issues/51. Cho đến khi hoàn tất, bạn vẫn có thể dùng Buildpacks để build container và chạy chúng qua Docker Desktop trên máy Apple Silicon. Tuy nhiên, quá trình build và giai đoạn khởi động ứng dụng sẽ chậm hơn bình thường. Cho đến khi có hỗ trợ chính thức, bạn có thể thay bằng lệnh sau, trỏ đến một phiên bản thử nghiệm của Paketo Buildpacks có hỗ trợ ARM64: `./gradlew bootBuildImage --builder ghcr.io/thomasvitale/java-builder-arm64`. Lưu ý rằng đây là bản thử nghiệm, chưa sẵn sàng cho production. Để biết thêm, bạn có thể tham khảo tài liệu trên GitHub: https://github.com/ThomasVitale/paketo-arm64.

Lần đầu chạy task, sẽ mất một phút để tải các package mà Buildpacks dùng để tạo container image. Lần thứ hai chỉ mất vài giây. Nếu nhìn kỹ output của lệnh, bạn có thể thấy mọi bước Buildpacks thực hiện để sinh image. Các bước này gồm thêm JRE và dùng layered JAR do Spring Boot build. Plugin còn nhận thêm nhiều property để tùy chỉnh hành vi, như cung cấp thành phần builder của riêng bạn thay cho của Paketo. Xem tài liệu chính thức để biết danh sách đầy đủ các tùy chọn cấu hình (https://spring.io/projects/spring-boot).

Hãy thử chạy Catalog Service dưới dạng container một lần nữa, nhưng lần này dùng image do Buildpacks sinh. Nhớ khởi động container PostgreSQL trước, theo hướng dẫn ở mục 6.2.1:

```bash
$ docker run -d \
    --name catalog-service \
    --net catalog-network \
    -p 9001:9001 \
    -e SPRING_DATASOURCE_URL=jdbc:postgresql://polar-postgres:5432/polardb_catalog \
    -e SPRING_PROFILES_ACTIVE=testdata \
    catalog-service
```

> **Cảnh báo**
>
> Nếu chạy container trên máy Apple Silicon, lệnh trên có thể trả về thông báo kiểu “WARNING: The requested image’s platform (linux/amd64) does not match the detected host platform (linux/arm64/v8) and no specific platform was requested.” Trong trường hợp đó, bạn cần thêm tham số sau vào lệnh trên (trước tên image) cho đến khi Paketo Buildpacks hỗ trợ ARM64: `--platform linux/amd64`.

Mở trình duyệt, gọi ứng dụng tại http://localhost:9001/books và kiểm tra nó hoạt động đúng. Khi xong, nhớ xóa cả container PostgreSQL và Catalog Service:

```bash
$ docker rm -f catalog-service polar-postgres
```

Cuối cùng, bạn có thể xóa network đã dùng để Catalog Service giao tiếp với PostgreSQL. Bạn sẽ không cần nó nữa sau khi tôi giới thiệu Docker Compose ở phần tiếp theo:

```bash
$ docker network rm catalog-network
```

Từ Spring Boot 2.4, bạn cũng có thể cấu hình Spring Boot plugin để publish image thẳng lên container registry. Để làm vậy, trước tiên bạn cần thêm cấu hình xác thực với container registry cụ thể vào file build.gradle.

**Listing 6.6 Cấu hình để container hóa Catalog Service**

```groovy
bootBuildImage {
  imageName = "${project.name}"
  environment = ["BP_JVM_VERSION" : "17.*"]

  docker {  ❶
    publishRegistry {  ❷
      username = project.findProperty("registryUsername")
      password = project.findProperty("registryToken")
      url = project.findProperty("registryUrl")
    }
  }
}
```

❶ Section cấu hình kết nối với container registry

❷ Section cấu hình xác thực với container registry để publish. Các giá trị được truyền dưới dạng Gradle property.

Chi tiết xác thực với container registry được đưa ra ngoài thành Gradle property, vừa để linh hoạt (bạn có thể publish image lên các registry khác nhau mà không đổi Gradle build) vừa để bảo mật (đặc biệt token không bao giờ được đưa vào version control).

Hãy nhớ quy tắc vàng về credential: bạn không bao giờ nên đưa password của mình cho ai. Không bao giờ! Nếu cần ủy quyền cho một service truy cập tài nguyên thay mặt bạn, hãy dựa vào access token. Spring Boot plugin cho phép dùng password để xác thực với registry, nhưng bạn nên dùng token thay vào đó. Ở mục 6.1.3, bạn đã sinh một personal access token trên GitHub để push image lên GitHub Container Registry từ môi trường local. Nếu không còn nhớ giá trị của nó, cứ sinh token mới theo quy trình tôi đã giải thích ở phần trước của chương.

Cuối cùng, bạn có thể build và publish image bằng cách chạy task `bootBuildImage`. Với tham số `--imageName`, bạn có thể định nghĩa tên image đầy đủ theo yêu cầu của container registry. Với tham số `--publishImage`, bạn yêu cầu Spring Boot plugin push image thẳng lên container registry. Đồng thời, nhớ truyền các giá trị cho container registry qua Gradle property:

```bash
$ ./gradlew bootBuildImage \
    --imageName ghcr.io/<your_github_username>/catalog-service \
    --publishImage \
    -PregistryUrl=ghcr.io \
    -PregistryUsername=<your_github_username> \
    -PregistryToken=<your_github_token>
```

> **Mẹo**
>
> Nếu làm việc trên máy ARM64 (như máy Apple Silicon), bạn có thể thêm tham số `--builder ghcr.io/thomasvitale/java-builder-arm64` vào lệnh trên để dùng phiên bản thử nghiệm của Paketo Buildpacks hỗ trợ ARM64. Lưu ý đây là bản thử nghiệm, chưa sẵn sàng cho production. Để biết thêm, tham khảo tài liệu trên GitHub: https://github.com/ThomasVitale/paketo-arm64. Không có cách vòng này, cho đến khi có hỗ trợ chính thức (https://github.com/paketo-buildpacks/stacks/issues/51), bạn vẫn có thể dùng Buildpacks để build container và chạy qua Docker Desktop trên máy Apple Silicon, nhưng quá trình build và giai đoạn khởi động ứng dụng sẽ chậm hơn bình thường.

Khi lệnh hoàn tất thành công, vào tài khoản GitHub, chuyển đến trang profile và mở mục Packages. Bạn sẽ thấy một mục `catalog-service` mới (mặc định, các package chứa container image là riêng tư), tương tự như đã thấy với `my-java-image` bạn publish ở mục 6.1.3. Nếu bấm vào mục `catalog-service`, bạn sẽ thấy image `ghcr.io/<your_github_username>/catalog-service:latest` vừa publish (hình 6.11).

![Hình 6.11. Image publish lên GitHub Container Registry được tổ chức thành các package](images/06-containerizing-spring-boot/fig-11.png)

*Hình 6.11. Image publish lên GitHub Container Registry được tổ chức thành các “package”.*

Tuy nhiên, package `catalog-service` chưa được liên kết với source code repository `catalog-service` của bạn. Sau này, tôi sẽ chỉ cho bạn cách tự động build và publish image bằng GitHub Actions, cho phép publish image trong ngữ cảnh của source code repository mà chúng được build từ đó.

Còn bây giờ, hãy xóa package `catalog-service` đã tạo khi bạn publish image, để nó không gây xung đột khi bạn bắt đầu dùng GitHub Actions publish image. Từ trang package `catalog-service` (hình 6.11), bấm Package Settings ở menu sidebar, cuộn xuống cuối trang settings và bấm Delete This Package (hình 6.12).

![Hình 6.12. Xóa package catalog-service tạo thủ công](images/06-containerizing-spring-boot/fig-12.png)

*Hình 6.12. Xóa package `catalog-service` được tạo thủ công.*

> **Lưu ý**
>
> Cho đến giờ, ta đã dùng tag ngầm `latest` để đặt tên container image. Điều này không được khuyến nghị trong các tình huống production. Ở Chương 15, bạn sẽ thấy cách xử lý phiên bản khi release ứng dụng. Cho đến lúc đó, ta sẽ dựa vào tag ngầm `latest`.

### 6.3 Quản lý container Spring Boot bằng Docker Compose

Cloud Native Buildpacks cho phép bạn container hóa ứng dụng Spring Boot nhanh chóng và hiệu quả mà không cần tự viết Dockerfile. Nhưng khi chạy nhiều container, Docker CLI có thể hơi cồng kềnh. Gõ lệnh trong cửa sổ Terminal dễ sai, khó đọc và khó áp dụng version control.

Docker Compose mang lại trải nghiệm tốt hơn Docker CLI. Thay vì command line, bạn làm việc với các file YAML mô tả muốn chạy container nào và đặc điểm của chúng. Với Docker Compose, bạn có thể định nghĩa mọi ứng dụng và service cấu thành hệ thống ở một nơi và quản lý vòng đời của chúng cùng nhau.

Trong phần này, bạn sẽ cấu hình việc chạy các container Catalog Service và PostgreSQL bằng Docker Compose. Sau đó bạn sẽ học cách debug ứng dụng Spring Boot chạy trong container.

Nếu đã cài Docker Desktop for Mac hoặc Docker Desktop for Windows, bạn đã có sẵn Docker Compose. Nếu dùng Linux, vào trang cài đặt Docker Compose tại [www.docker.com](http://www.docker.com/) và làm theo hướng dẫn cho bản phân phối của bạn. Trong mọi trường hợp, bạn có thể kiểm tra Docker Compose đã cài đúng bằng lệnh `docker-compose --version`.

#### 6.3.1 Dùng Docker Compose để quản lý vòng đời container

Cú pháp Docker Compose rất trực quan và tự giải thích. Thường thì nó ánh xạ một-một sang các tham số của Docker CLI. Hai section gốc của file docker-compose.yml là `version`, nơi bạn chỉ định muốn dùng cú pháp Docker Compose nào, và `services`, chứa đặc tả cho mọi container muốn chạy. Các section tùy chọn khác ở cấp gốc mà bạn có thể thêm là `volumes` và `networks`.

> **Lưu ý**
>
> Nếu bạn không thêm cấu hình network nào, Docker Compose sẽ tự tạo một network và cho mọi container trong file tham gia. Điều đó nghĩa là chúng có thể tương tác qua tên container, dựa vào DNS server tích hợp của Docker.

Một thực hành tốt là gom mọi script liên quan đến deployment vào một codebase riêng và, nếu được, một repository riêng. Hãy tạo repository `polar-deployment` mới trên GitHub. Nó sẽ chứa mọi script Docker và Kubernetes cần để chạy các ứng dụng cấu thành hệ thống Polar Bookshop. Trong repository, tạo thư mục “docker” để chứa cấu hình Docker Compose cho Polar Bookshop. Trong mã nguồn đi kèm sách, bạn có thể tham khảo Chapter06/06-end/polar-deployment để xem kết quả cuối cùng.

Trong thư mục polar-deployment/docker, tạo file docker-compose.yml và định nghĩa các service cần chạy như sau.

**Listing 6.7 File Docker Compose mô tả các service danh mục**

```yaml
version: "3.8"  ❶
services:  ❷

  catalog-service:  ❸
    depends_on:
      - polar-postgres  ❹
    image: "catalog-service"  ❺
    container_name: "catalog-service"  ❻
    ports:  ❼
      - 9001:9001
    environment:  ❽
      - BPL_JVM_THREAD_COUNT=50  ❾
      - SPRING_DATASOURCE_URL=jdbc:postgresql://polar-postgres:5432/polardb_catalog
      - SPRING_PROFILES_ACTIVE=testdata  ❿

  polar-postgres:  ⓫
    image: "postgres:14.4"
    container_name: "polar-postgres"
    ports:
      - 5432:5432
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=password
      - POSTGRES_DB=polardb_catalog
```

❶ Phiên bản cú pháp Docker Compose

❷ Section chứa mọi container cần chạy

❸ Section mô tả container catalog-service

❹ Catalog Service nên khởi động sau database PostgreSQL.

❺ Image dùng để chạy container

❻ Tên của container

❼ Section liệt kê các port mapping

❽ Section liệt kê các environment variable

❾ Một environment variable của Paketo Buildpacks để cấu hình số thread dùng cho việc tính toán bộ nhớ

❿ Bật Spring profile “testdata”

⓫ Section mô tả container polar-postgres

Có lẽ bạn đã để ý có thêm một environment variable cho container Catalog Service. Ở Chương 15, bạn sẽ tìm hiểu về Java memory calculator của Paketo Buildpacks và cách cấu hình CPU cùng bộ nhớ cho ứng dụng Spring Boot. Hiện tại, chỉ cần biết environment variable `BPL_JVM_THREAD_COUNT` được dùng để cấu hình số thread mà bộ nhớ stack của JVM cần cấp phát cho. Giá trị mặc định cho ứng dụng dựa trên Servlet là 250. Ở Chương 3, ta đã dùng giá trị thấp cho thread pool của Tomcat, và nên làm tương tự với cấu hình bộ nhớ JVM để giữ mức dùng bộ nhớ của container thấp ở local. Xuyên suốt sách bạn sẽ deploy rất nhiều container (cả ứng dụng lẫn backing service), và cấu hình như vậy giúp làm được điều đó mà không làm quá tải máy tính.

Docker Compose mặc định cấu hình cả hai container trên cùng một network, nên bạn không cần chỉ định tường minh như trước đây.

Giờ hãy xem cách khởi động chúng. Mở cửa sổ Terminal, chuyển đến thư mục chứa file và chạy lệnh sau để khởi động các container ở chế độ detached:

```bash
$ docker-compose up -d
```

Khi lệnh chạy xong, thử gọi ứng dụng Catalog Service tại http://localhost:9001/books và kiểm tra nó hoạt động đúng. Sau đó cứ để các container chạy và chuyển sang phần tiếp theo, nơi bạn sẽ debug ứng dụng Catalog Service.

#### 6.3.2 Debug container Spring Boot

Khi chạy ứng dụng Spring Boot dưới dạng Java thông thường từ IDE, bạn có thể chỉ định muốn chạy ở chế độ debug hay không. Nếu có, IDE sẽ gắn một debugger vào tiến trình Java local đang chạy ứng dụng. Tuy nhiên, khi chạy trong container, IDE không làm vậy được nữa vì tiến trình không chạy trên máy local.

May mắn là ứng dụng Spring Boot chạy trong container có thể được debug gần như dễ dàng như khi chạy local. Trước hết bạn cần bảo JVM bên trong container lắng nghe kết nối debug trên một port cụ thể. Container image do Paketo Buildpacks tạo ra hỗ trợ các environment variable chuyên dụng để chạy ứng dụng ở chế độ debug (`BPL_DEBUG_ENABLED` và `BPL_DEBUG_PORT`). Sau đó bạn cần expose port debug ra ngoài container để IDE truy cập được. Hình 6.13 minh họa cách hoạt động.

![Hình 6.13. Container Catalog Service expose cả server port lẫn debug port](images/06-containerizing-spring-boot/fig-13.png)

*Hình 6.13. Từ một container, bạn có thể expose bao nhiêu port tùy ý. Với Catalog Service, expose cả server port lẫn debug port.*

Tiếp theo, cập nhật file docker-compose.yml để cấu hình ứng dụng Catalog Service cho việc debug.

**Listing 6.8 Cấu hình Catalog Service chạy ở chế độ debug**

```yaml
version: "3.8"
services:

  catalog-service:
    depends_on:
      - polar-postgres
    image: "catalog-service"
    container_name: "catalog-service"
    ports:
      - 9001:9001
      - 8001:8001  ❶
    environment:
      - BPL_JVM_THREAD_COUNT=50
      - BPL_DEBUG_ENABLED=true  ❷
      - BPL_DEBUG_PORT=8001  ❸
      - SPRING_DATASOURCE_URL=jdbc:postgresql://polar-postgres:5432/polardb_catalog
      - SPRING_PROFILES_ACTIVE=testdata
  ...
```

❶ Port mà JVM sẽ lắng nghe kết nối debug

❷ Kích hoạt cấu hình JVM để chấp nhận kết nối debug (do Buildpacks cung cấp)

❸ Kết nối debug được chấp nhận qua socket trên port 8001 (do Buildpacks cung cấp).

Từ cửa sổ Terminal, chuyển đến thư mục chứa file docker-compose.yml và chạy lại lệnh sau:

```bash
$ docker-compose up -d
```

Bạn sẽ thấy Docker Compose đủ thông minh để biết cấu hình container PostgreSQL không đổi và sẽ không làm gì với nó. Thay vào đó, nó sẽ nạp lại container Catalog Service với cấu hình mới.

Sau đó, trong IDE bạn chọn, bạn cần cấu hình một remote debugger trỏ đến port `8001`. Tham khảo tài liệu IDE để biết cách làm. Hình 6.14 cho thấy cách cấu hình remote debugger trong IntelliJ IDEA.

![Hình 6.14. Cấu hình debug ứng dụng Java đã container hóa từ IntelliJ IDEA](images/06-containerizing-spring-boot/fig-14.png)

*Hình 6.14. Cấu hình để debug ứng dụng Java đã container hóa từ IntelliJ IDEA*

Khi chạy Catalog Service, bạn có thể debug nó như thể đang chạy local.

Phần này đến đây là hết. Bạn có thể dừng và xóa cả hai container bằng lệnh sau, chạy từ cùng thư mục chứa file docker-compose.yml:

```bash
$ docker-compose down
```

> **Lưu ý**
>
> Trong sách này tôi chỉ đề cập những chủ đề Docker cần thiết trên hành trình deploy thành công ứng dụng Spring Boot lên production bằng Kubernetes. Nếu muốn tìm hiểu thêm về Docker image, network, volume, bảo mật và kiến trúc, tham khảo tài liệu chính thức tại [https://docs.docker.com](https://docs.docker.com/). Manning cũng có vài cuốn sách về chủ đề này, như *Learn Docker in a Month of Lunches* của Elton Stoneman (Manning, 2020) và *Docker in Practice*, tái bản lần hai, của Ian Miell và Aidan Hobson Sayers (Manning, 2019).

Khi thay đổi ứng dụng, bạn không muốn build và publish image mới bằng tay. Đó là việc của một workflow engine tự động như GitHub Actions. Phần sau sẽ chỉ cho bạn cách hoàn thiện commit stage của deployment pipeline đã bắt đầu ở Chương 3.

### 6.4 Deployment pipeline: đóng gói và publish

Ở Chương 3, ta đã bắt đầu triển khai một deployment pipeline để hỗ trợ continuous delivery cho dự án Polar Bookshop. Continuous delivery là một cách tiếp cận kỹ thuật toàn diện để giao phần mềm chất lượng cao một cách nhanh chóng, đáng tin cậy và an toàn. Deployment pipeline là pattern chủ đạo để tự động hóa toàn bộ hành trình từ commit code đến phần mềm sẵn sàng release. Ta đã xác định ba stage chính cho deployment pipeline: commit stage, acceptance stage và production stage.

Ta sẽ tiếp tục tập trung vào commit stage. Sau khi lập trình viên commit code mới vào mainline, stage này trải qua build, unit test, integration test, static code analysis và đóng gói. Cuối stage này, một application artifact thực thi được được publish lên artifact repository. Đó là một *release candidate*. Chương 3 đã đề cập mọi bước chính trừ việc đóng gói và publish release candidate ở cuối. Đó là điều bạn sẽ thấy trong phần này.

#### 6.4.1 Build release candidate trong commit stage

Sau khi chạy static code analysis, compile, unit test và integration test, đã đến lúc đóng gói ứng dụng thành artifact thực thi được và publish nó. Trong trường hợp của ta, artifact thực thi được là một container image mà ta sẽ publish lên container registry.

Một ý tưởng cốt yếu trong continuous delivery, cũng có trong phương pháp luận 15-Factor, là bạn chỉ nên build artifact một lần. Cuối commit stage, ta sẽ tạo một container image có thể tái sử dụng ở mọi stage sau trong deployment pipeline cho đến production. Nếu pipeline chứng minh có gì đó sai (một test thất bại) ở bất kỳ điểm nào, release candidate bị loại. Nếu release candidate qua được mọi stage sau, nó được chứng minh là sẵn sàng để deploy lên production.

Sau khi build artifact thực thi được, ta có thể thực hiện thêm vài thao tác trước khi publish. Ví dụ, ta có thể quét lỗ hổng của nó. Đó là điều ta sẽ làm với grype, giống như đã làm với codebase. Container image gồm application library nhưng cả system library chưa được đưa vào lần phân tích bảo mật trước. Vì vậy ta cần quét lỗ hổng cả codebase lẫn artifact. Hình 6.15 minh họa các bước mới ta sẽ thêm vào commit stage để build và publish release candidate.

![Hình 6.15. Cuối commit stage, release candidate được publish lên artifact repository](images/06-containerizing-spring-boot/fig-15.png)

*Hình 6.15. Cuối commit stage, một release candidate được publish lên artifact repository. Trong trường hợp này, container image được publish lên container registry.*

Khi release candidate đã được publish, nhiều bên có thể tải về và dùng nó, kể cả các stage tiếp theo trong deployment pipeline. Làm sao bảo đảm mọi bên quan tâm dùng một container image hợp lệ từ dự án Polar Bookshop, chứ không phải một image đã bị xâm phạm? Ta có thể làm được bằng cách ký (sign) image. Sau bước publish, ta có thể thêm một bước mới để ký release candidate. Ví dụ, ta có thể dùng Sigstore ([www.sigstore.dev](http://www.sigstore.dev/)), một dịch vụ phi lợi nhuận cung cấp công cụ mã nguồn mở để ký, xác minh và bảo vệ tính toàn vẹn của phần mềm. Nếu quan tâm đến chủ đề này, tôi khuyên bạn ghé website của dự án.

Trong phần sau, tôi sẽ chỉ cho bạn cách triển khai các bước mới trong commit stage của deployment pipeline.

#### 6.4.2 Publish container image bằng GitHub Actions

GitHub Actions là engine bạn có thể dùng để tự động hóa các workflow phần mềm ngay từ GitHub repository. Theo quy ước, định nghĩa workflow được lưu trong thư mục .github/workflows đặt ở gốc repository trên GitHub.

Ở Chương 3, ta đã bắt đầu phát triển một workflow triển khai commit stage của deployment pipeline cho Catalog Service. Giờ hãy tiếp tục triển khai bằng cách thêm các bước đóng gói và publish ứng dụng.

Từ dự án Catalog Service (catalog-service), mở định nghĩa workflow cho commit stage (.github/workflows/commit-stage.yml) và định nghĩa vài environment variable để lưu một số thông tin cốt yếu bạn sẽ cần khi build container image cho ứng dụng. Dùng environment variable, bạn có thể dễ dàng đổi container registry đang dùng hoặc phiên bản của release artifact. Nhớ điền username GitHub của bạn, toàn chữ thường, thay cho placeholder trong listing sau. Chương 15 sẽ bàn về chiến lược release phần mềm, nhưng cho đến lúc đó ta sẽ tag mọi image là `latest` thay vì số phiên bản.

**Listing 6.9 Cấu hình thông tin về release candidate**

```yaml
name: Commit Stage
on: push

env:
  REGISTRY: ghcr.io  ❶
  IMAGE_NAME: <your_github_username>/catalog-service  ❷
  VERSION: latest  ❸

jobs:
  ...
```

❶ Dùng GitHub Container Registry

❷ Tên image. Nhớ thêm username GitHub của bạn, toàn chữ thường.

❸ Hiện tại, mọi image mới sẽ được tag là “latest”.

Tiếp theo, hãy thêm một job “Package and Publish” mới vào workflow. Nếu job “Build and Test” hoàn tất thành công và workflow chạy trên branch `main`, job mới sẽ được thực thi. Ta sẽ dùng cùng chiến lược đã dùng ở local để đóng gói Catalog Service thành container image, dựa vào tích hợp Buildpacks của Spring Boot Gradle plugin. Hãy để ý ta không push image trực tiếp. Lý do là ta muốn quét lỗ hổng image trước, việc sẽ làm ngay sau đây. Còn bây giờ, cập nhật file commit-stage.yml như sau.

**Listing 6.10 Đóng gói ứng dụng thành OCI image bằng Buildpacks**

```yaml
name: Commit Stage
on: push

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: <your_github_username>/catalog-service
  VERSION: latest

jobs:
  build:
    ...
  package:  ❶
    name: Package and Publish
    if: ${{ github.ref == 'refs/heads/main' }}  ❷
    needs: [ build ]  ❸
    runs-on: ubuntu-22.04  ❹
    permissions:
      contents: read  ❺
      packages: write  ❻
      security-events: write  ❼
    steps:
      - name: Checkout source code
        uses: actions/checkout@v3  ❽
      - name: Set up JDK
        uses: actions/setup-java@v3  ❾
        with:
          distribution: temurin
          java-version: 17
          cache: gradle
      - name: Build container image
        run: |
          chmod +x gradlew
          ./gradlew bootBuildImage \  ❿
            --imageName ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ env.VERSION }}
```

❶ Định danh duy nhất của job

❷ Chỉ chạy job trên branch main

❸ Chỉ chạy job nếu job “build” hoàn tất thành công

❹ Chạy job trên máy Ubuntu 22.04

❺ Quyền checkout Git repository hiện tại

❻ Quyền upload image lên GitHub Container Registry

❼ Quyền gửi security event lên GitHub

❽ Checkout Git repository hiện tại (catalog-service)

❾ Cài đặt và cấu hình một Java runtime

❿ Dựa vào tích hợp Buildpacks trong Spring Boot để build container image và định nghĩa tên cho release candidate

Sau khi đóng gói ứng dụng thành container image, hãy cập nhật file commit-stage.yml để dùng grype quét lỗ hổng image và publish báo cáo lên GitHub, tương tự như đã làm ở Chương 3. Cuối cùng, ta có thể xác thực với container registry và push image đại diện cho release candidate.

**Listing 6.11 Quét lỗ hổng image và publish nó**

```yaml
name: Commit Stage
on: push

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: polarbookshop/catalog-service
  VERSION: latest

jobs:
  build:
    ...
  package:
    ...
    steps:
      - name: Checkout source code
        ...
      - name: Set up JDK
        ...
      - name: Build container image
        ...
      - name: OCI image vulnerability scanning
        uses: anchore/scan-action@v3  ❶
        id: scan
        with:  ❷
          image: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ env.VERSION }}
          fail-build: false  ❸
          severity-cutoff: high
          acs-report-enable: true
      - name: Upload vulnerability report
        uses: github/codeql-action/upload-sarif@v2  ❹
        if: success() || failure()
        with:
          sarif_file: ${{ steps.scan.outputs.sarif }}
      - name: Log into container registry
        uses: docker/login-action@v2  ❺
        with:
          registry: ${{ env.REGISTRY }}  ❻
          username: ${{ github.actor }}  ❼
          password: ${{ secrets.GITHUB_TOKEN }}  ❽
      - name: Publish container image  ❾
        run: docker push ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ env.VERSION }}
```

❶ Quét lỗ hổng image release candidate bằng grype

❷ Image cần quét là release candidate.

❸ Không làm build thất bại nếu phát hiện lỗ hổng trong image.

❹ Upload báo cáo lỗ hổng bảo mật lên GitHub (định dạng SARIF)

❺ Xác thực với GitHub Container Registry

❻ Giá trị registry như đã định nghĩa trong environment variable ở trên

❼ Username GitHub của người dùng hiện tại, do GitHub Actions cung cấp

❽ Token cần để xác thực với registry, do GitHub Actions cung cấp

❾ Push release candidate lên registry

Ở listing 6.11, ta không làm workflow thất bại nếu phát hiện lỗ hổng nghiêm trọng. Tuy nhiên, bạn có thể xem kết quả quét ở mục Security của GitHub repository `catalog-service`. Tại thời điểm viết sách, không tìm thấy lỗ hổng mức high hay critical nào trong dự án Catalog Service, nhưng sau này có thể khác. Như đã nói ở Chương 3, trong tình huống thực tế, tôi khuyên bạn cấu hình và tinh chỉnh grype cẩn thận theo chính sách supply chain security của công ty, và làm workflow thất bại nếu kết quả không tuân thủ (đặt property `fail-build` thành `true`). Để biết thêm, tham khảo tài liệu chính thức của grype (https://github.com/anchore/grype).

Sau khi hoàn thiện commit stage của deployment pipeline, hãy bảo đảm GitHub repository `catalog-service` của bạn là công khai. Sau đó push thay đổi lên branch `main` của repository remote và xem kết quả thực thi workflow ở tab Actions.

> **Cảnh báo**
>
> Hành động upload báo cáo lỗ hổng đòi hỏi GitHub repository phải công khai. Nó chỉ hoạt động với repository riêng tư nếu bạn có gói enterprise. Nếu muốn giữ repository riêng tư, bạn cần bỏ bước “Upload vulnerability report”. Xuyên suốt sách, tôi giả định mọi repository bạn tạo trên GitHub cho dự án Polar Bookshop đều công khai.

Image publish từ GitHub Actions và được đặt tên theo một repository sẽ tự động được liên kết. Sau khi workflow thực thi xong, bạn sẽ thấy mục Packages ở sidebar trang chính của GitHub repository `catalog-service`, có mục “catalog-service” (hình 6.16). Bấm vào đó, bạn sẽ được đưa đến container image repository của Catalog Service.

![Hình 6.16. Với GitHub Container Registry, container image nằm cạnh mã nguồn](images/06-containerizing-spring-boot/fig-16.png)

*Hình 6.16. Khi dùng GitHub Container Registry, bạn có thể lưu container image ngay cạnh mã nguồn.*

> **Lưu ý**
>
> Image publish lên GitHub Container Registry sẽ có cùng visibility với GitHub code repository liên quan. Nếu image không gắn với repository nào, mặc định nó là riêng tư. Xuyên suốt sách, tôi giả định mọi image bạn build cho Polar Bookshop đều truy cập công khai được qua GitHub Container Registry. Nếu không phải vậy, bạn có thể vào trang chính của package, chọn Package Settings ở menu sidebar, cuộn xuống cuối trang settings và làm cho package công khai bằng cách bấm nút Change Visibility.

Làm tốt lắm! Đến đây bạn đã xây dựng một ứng dụng Spring Boot expose REST API và tương tác với relational database; bạn đã viết unit test và integration test cho ứng dụng; bạn đã quản lý database schema bằng Flyway để nó sẵn sàng cho production; và bạn đã chạy mọi thứ trong container, xử lý việc sinh image, Docker, Cloud Native Buildpacks và quét lỗ hổng. Chương tiếp theo sẽ hoàn tất phần đầu của hành trình cloud native hướng tới production bằng cách đi sâu vào Kubernetes. Nhưng trước khi tiếp tục, hãy nghỉ một chút, tự chúc mừng những gì đã đạt được, và có lẽ ăn mừng bằng một thức uống bạn thích.

> **Polar Labs**
>
> Cứ áp dụng những gì bạn đã học ở chương này cho Config Service.
>
> 1. Cấu hình tích hợp Cloud Native Buildpacks và đóng gói ứng dụng thành container.
> 2. Cập nhật file Docker Compose để chạy Config Service dưới dạng container.
> 3. Cấu hình Catalog Service với URL của Config Service qua environment variable `SPRING_CLOUD_CONFIG_URI`, dựa vào DNS tích hợp của Docker.
> 4. Khởi tạo một deployment pipeline cho Config Service bằng cách triển khai workflow cho commit stage bằng GitHub Actions.
>
> Bạn có thể tham khảo thư mục Chapter06/06-end trong code repository đi kèm sách để xem kết quả cuối cùng (https://github.com/ThomasVitale/cloud-native-spring-in-action).

### Tóm tắt

- Container image là các gói thực thi nhẹ chứa mọi thứ cần để chạy ứng dụng bên trong.
- Mỗi image gồm nhiều layer, và mỗi layer biểu diễn một thay đổi do instruction tương ứng tạo ra. Artifact cuối cùng có thể được chạy dưới dạng container.
- Khi bạn chạy container, một layer ghi được bổ sung được thêm lên trên các layer của image.
- Cách chuẩn để định nghĩa container image là liệt kê chuỗi instruction trong một file đặc biệt gọi là Dockerfile.
- Dockerfile đóng vai trò công thức chứa mọi bước để build image mong muốn.
- Hiệu năng và bảo mật là những mối quan tâm quan trọng khi build container image. Ví dụ, bạn không nên lưu secret ở bất kỳ image layer nào, và không bao giờ chạy container bằng user root.
- Container registry đối với OCI image cũng như Maven repository đối với Java library. Ví dụ về container registry là Docker Hub và GitHub Container Registry.
- Bạn có thể đóng gói ứng dụng Spring Boot thành container image theo nhiều cách.
- Dockerfile cho bạn sự linh hoạt tối đa nhưng buộc bạn chịu trách nhiệm cấu hình mọi thứ cần thiết.
- Cloud Native Buildpacks (tích hợp với Spring Boot Plugin) cho phép build OCI image thẳng từ mã nguồn, tối ưu bảo mật, hiệu năng và lưu trữ cho bạn.
- Khi chạy ứng dụng Spring Boot dưới dạng container, bạn nên cân nhắc port nào muốn mở cho bên ngoài (như 8080) và các container có nên giao tiếp với nhau không. Nếu có, bạn có thể dùng DNS server của Docker để liên lạc với container trong cùng network bằng tên container thay vì IP hay hostname.
- Nếu muốn debug ứng dụng chạy dưới dạng container, nhớ expose port debug.
- Docker Compose là client tương tác với Docker server và mang lại trải nghiệm người dùng tốt hơn Docker CLI. Từ một file YAML, bạn có thể quản lý mọi container.
- Bạn có thể dùng GitHub Actions để tự động hóa việc đóng gói ứng dụng thành container image, quét lỗ hổng và publish lên container registry. Đó là một phần của commit stage trong deployment pipeline.
- Kết quả của commit stage trong deployment pipeline là một release candidate.
