# Chương 4. Containers

Kubernetes là một container orchestrator sử dụng container runtime để tạo các container bên trong Pod. Nhiều Kubernetes cluster từ phiên bản 1.24 trở đi sử dụng container runtime containerd.

> **Container runtime được sử dụng trên một node Kubernetes**
>
> Bạn có thể lấy thông tin về container runtime được sử dụng trên bất kỳ node nào của một Kubernetes cluster. Chỉ cần xem output của cột `CONTAINER-RUNTIME` khi chạy lệnh `kubectl get nodes -o wide`. Hãy xem tài liệu Kubernetes để tìm hiểu thêm về cách cấu hình container runtime cho một cluster.

Trong kỳ thi, bạn được kỳ vọng hiểu các khía cạnh thực tế của việc định nghĩa, build và publish container image, những nội dung được đề cập trong chương này. Chúng ta cũng sẽ đề cập đến việc chạy một container image bên trong một container. Với tất cả các thao tác đó, chúng ta sẽ dùng Docker Engine làm container runtime ví dụ, mặc dù các hiện thực khác cũng cung cấp chức năng tương tự.

> **Phạm vi các mục tiêu trong chương trình thi**
>
> Chương này đề cập đến mục tiêu sau của chương trình thi:
>
> - Define, build, and modify container images (Định nghĩa, build và chỉnh sửa container image)

Phần thảo luận về container trong cuốn sách này chỉ mới chạm đến bề mặt. Còn rất nhiều thông tin về chủ đề này nếu bạn muốn tìm hiểu thật sâu. Tôi có thể giới thiệu cuốn sách *Docker: Up & Running* (O'Reilly) của Sean P. Kane và Karl Matthias để có lời giải thích chi tiết về Docker.

## Thuật ngữ về Container

Một *container* đóng gói một ứng dụng thành một đơn vị phần mềm duy nhất, bao gồm cả môi trường runtime và cấu hình của nó. Đơn vị phần mềm này thường bao gồm hệ điều hành, source code hoặc file binary của ứng dụng, các dependency của nó và các công cụ hệ thống cần thiết khác. Mục tiêu được tuyên bố của container là tách biệt môi trường runtime khỏi ứng dụng để tránh vấn đề "nhưng nó chạy được trên máy tôi mà".

*Container runtime engine* là thành phần phần mềm có thể chạy container trên một hệ điều hành host. Các ví dụ bao gồm Docker Engine hoặc containerd. Một *container orchestrator* sử dụng container runtime engine để tạo container, đồng thời bổ sung các tính năng phức tạp như khả năng mở rộng quy mô và networking trên toàn bộ workload. Kubernetes là một ví dụ về container orchestrator. Các công cụ khác như Nomad có khả năng lập lịch cho nhiều loại workload khác nhau, bao gồm cả container.

Quá trình đóng gói một ứng dụng vào container được gọi là *containerization* (container hóa). Containerization hoạt động dựa trên các chỉ thị được định nghĩa trong một *container file*. Cộng đồng Docker gọi đây là *Dockerfile*. Dockerfile nêu rõ những gì cần xảy ra khi phần mềm được build. Kết quả của thao tác này là một *container image*.

Container image thường được publish lên một *container registry* để các bên liên quan khác sử dụng. Docker Hub là registry chính cho các container image dành cho công chúng sử dụng. Ngoài ra còn có các public registry khác như GCR và Quay. Hình 4-1 minh họa các khái niệm này trong bối cảnh container hóa một ứng dụng.

![Hình 4-1. Quy trình containerization](images/04-containers/fig-01.png)

*Hình 4-1. Quy trình containerization*

Tóm lại, Dockerfile là bản thiết kế (blueprint) về cách phần mềm sẽ được đóng gói, image là artifact được tạo ra bởi quy trình, còn container là một instance đang chạy của image, phục vụ ứng dụng. Tiếp theo, chúng ta sẽ xem xét một ví dụ cụ thể hơn.

## Container hóa một ứng dụng Java

Giả sử chúng ta muốn container hóa một ứng dụng web viết bằng Java. Ứng dụng này không tự viết chức năng cốt lõi từ đầu mà sử dụng framework Spring Boot như một thư viện bên ngoài. Ngoài ra, chúng ta muốn điều khiển hành vi runtime với sự trợ giúp của các environment variable. Ví dụ, bạn có thể muốn cung cấp các URL và thông tin xác thực (credential) để kết nối tới các service khác như database. Chúng ta sẽ đi qua quy trình từng bước một và thực thi các lệnh Docker liên quan từ terminal. Nếu muốn làm theo, bạn có thể tải xuống một ứng dụng mẫu từ trình tạo project Spring Initializr.

### Viết Dockerfile

Trước khi có thể tạo image, chúng ta phải viết một Dockerfile. Dockerfile có thể nằm ở bất kỳ thư mục nào và là một file văn bản thuần (plain-text). Các chỉ thị dưới đây sử dụng bản phân phối Azul JRE của Java 21 làm base image. Một base image chứa hệ điều hành và các công cụ cần thiết, trong trường hợp này là Java.

Hơn nữa, chúng ta đưa file binary, một file Java archive (JAR) có thể thực thi, vào thư mục `/app` của image. Cuối cùng, chúng ta định nghĩa lệnh Java để thực thi chương trình và expose port 8080 để ứng dụng có thể truy cập được khi chạy trong container. Ví dụ 4-1 trình bày một Dockerfile mẫu.

**Ví dụ 4-1. Dockerfile để build một ứng dụng Java**

```dockerfile
FROM azul/zulu-openjdk:21-jre
WORKDIR /app
COPY target/java-hello-world-0.0.1.jar java-hello-world.jar
ENTRYPOINT ["java", "-jar", "/app/java-hello-world.jar"]
EXPOSE 8080
```

❶ Định nghĩa base image.

❷ Thiết lập thư mục làm việc (working directory) của container. Mọi chỉ thị `RUN`, `CMD`, `ADD`, `COPY` hoặc `ENTRYPOINT` sẽ được thực thi trong thư mục làm việc được chỉ định.

❸ Sao chép file JAR chứa code đã biên dịch của ứng dụng vào thư mục làm việc.

❹ Thiết lập lệnh mặc định được thực thi khi một container khởi động từ image.

❺ Ghi chú (các) network port mà container sẽ lắng nghe.

Mặc dù việc viết Dockerfile trông có vẻ đơn giản đối với người mới bắt đầu, việc tối ưu container image để có kích thước nhỏ gọn và đảm bảo các khía cạnh bảo mật thì không hề đơn giản. Bạn có thể tìm thấy danh sách chi tiết hơn về các best practice khi viết Dockerfile trong tài liệu Docker.

### Build container image

Khi đã có Dockerfile, chúng ta có thể tạo image. Lệnh sau cung cấp tên của image và tag. Argument cuối cùng trỏ tới thư mục context. Thư mục context chứa Dockerfile cũng như mọi thư mục và file cần đưa vào image. Ở đây, thư mục context là thư mục hiện tại mà chúng ta đang đứng, được tham chiếu bằng "`.`":

```bash
$ docker build -t java-hello-world:1.1.0 .
[+] Building 2.0s (9/9) FINISHED
 => [internal] load .dockerignore
 => => transferring context: 2B
 => [internal] load build definition from Dockerfile
 => => transferring dockerfile: 284B
 => [internal] load metadata for docker.io/azul/zulu-openjdk:21-jre
 => [auth] azul/zulu-openjdk:pull token for registry-1.docker.io
 => [1/3] FROM docker.io/azul/zulu-openjdk:21-jre@sha256:d1e675cac0e5...
 => => resolve docker.io/azul/zulu-openjdk:21-jre@sha256:d1e675cac0e5...
 => => sha256:d1e675cac0e5ce9604283df2a6600d3b46328d32d83927320757ca7...
 => => sha256:67aa3090031eac26c946908c33959721730e42f9195f4f70409e4ce...
 => => sha256:ba408da684370e4d8448bec68b36fadf15c3819b282729df3bc8494...
 => [internal] load build context
 => => transferring context: 19.71MB
 => [2/3] WORKDIR /app
 => [3/3] COPY target/java-hello-world-0.0.1.jar java-hello-world.jar
 => exporting to image
 => => exporting layers
 => => writing image sha256:4b676060678b63de137536da24a889fc9d2d5fe0c...
 => => naming to docker.io/library/java-hello-world:1.1.0


What's Next?
  View a summary of image vulnerabilities and recommendations → ...
```

### Liệt kê container image

Như output trên terminal cho thấy, image đã được tạo. Có thể bạn đã nhận thấy base image được tải xuống như một phần của quy trình. Image được tạo ra có thể được tìm thấy trong cache cục bộ của Docker Engine bằng cách chạy lệnh sau:

```bash
$ docker images
REPOSITORY               TAG          IMAGE ID            CREATED           SIZE
java-hello-world        1.1.0        4b676060678b       49 seconds ago     342MB
```

### Chạy container

Đã đến lúc chạy ứng dụng trong một container. Lệnh `run` trỏ tới một image và thực thi logic của nó trong một container:

```bash
$ docker run -d -p 8080:8080 java-hello-world:1.1.0
b0ee04accf078ea7c73cfe3be0f9d1ac6a099ac4e0e903773bc6bf6258acbb66
```

Chúng ta đã yêu cầu lệnh chuyển tiếp port 8080 truy cập được trên localhost tới port 8080 của container bằng CLI option `-p`. CLI option `-d` chạy container ở chế độ nền (background), nghĩa là nó sẽ tách khỏi (detach) container và trả về dấu nhắc của terminal. Điều này có nghĩa là giờ đây chúng ta có thể truy cập endpoint của ứng dụng từ máy cục bộ. Như lệnh sau cho thấy, một lệnh `curl` đơn giản tới context path gốc sẽ hiển thị thông điệp "Hello World!":

```bash
$ curl localhost:8080
Hello World!
```

### Liệt kê container

Mọi container đang chạy đều có thể được liệt kê để hiển thị các thuộc tính runtime của chúng. Lệnh sau hiển thị container đã được khởi động trước đó. Output bao gồm container ID để tham chiếu sau này. Thêm flag `-a` để hiển thị cả các container đã kết thúc:

```bash
$ docker container ls
CONTAINER ID       IMAGE                           COMMAND                     ...
b0ee04accf07       java-hello-world:1.1.0          "java -jar /app/java…"      ...
```

### Tương tác với container

Khi container đã được khởi động, bạn có thể tương tác với nó. Tất cả những gì bạn cần là container ID. Sử dụng lệnh `logs` để kiểm tra các log message do ứng dụng tạo ra. Kiểm tra log có thể hữu ích cho việc troubleshooting. Lệnh sau hiển thị các log message do Spring Boot tạo ra khi container khởi động:

```bash
$ docker logs b0ee04accf07
...
2023-06-19 21:06:27.757          INFO 1 --- [nio-8080-exec-1] \
o.a.c.c.C.[Tomcat].[localhost].[/]       : Initializing \
Spring DispatcherServlet 'dispatcherServlet'
2023-06-19 21:06:27.757 INFO 1 --- [nio-8080-exec-1] \
o.s.web.servlet.DispatcherServlet       : Initializing \
Servlet 'dispatcherServlet'
2023-06-19 21:06:27.764 INFO 1 --- [nio-8080-exec-1] \
o.s.web.servlet.DispatcherServlet                      : Completed \
initialization in 7 ms
```

Bạn có thể tìm hiểu sâu hơn về bên trong các container đang chạy nếu container image được đóng gói kèm một command-line shell. Ví dụ, bạn có thể muốn kiểm tra các file mà ứng dụng sử dụng hoặc tạo ra. Sử dụng lệnh `exec` để chạy một lệnh trong container. Flag `-it` cho phép tương tác với container cho đến khi bạn sẵn sàng thoát ra. Lệnh sau mở một bash shell tương tác tới container đang chạy:

```bash
$ docker exec -it b0ee04accf07 bash
root@b0ee04accf07:/app# pwd
/app
root@b0ee04accf07:/app# exit
exit
```

Để rời khỏi bash shell tương tác, hãy chạy lệnh `exit`. Bạn sẽ quay về dấu nhắc terminal trên máy host của mình.

### Publish container image

Để publish một image lên registry, bạn sẽ phải thực hiện một số công việc chuẩn bị. Hầu hết các registry yêu cầu bạn cung cấp một tiền tố biểu thị username hoặc hostname như một phần của tên container image, điều mà bạn có thể thực hiện bằng lệnh `tag`.

Ví dụ, Docker Hub yêu cầu bạn cung cấp username. Username của tôi là `bmuschko`, vì vậy tôi phải gắn lại tag cho image trước khi push nó:

```bash
$ docker tag java-hello-world:1.1.0 bmuschko/java-hello-world:1.1.0
```

Lệnh `tag` không tạo ra bản sao của container image. Nó chỉ đơn giản thêm một định danh khác trỏ tới container image hiện có, như minh họa trong output sau. Image ID và kích thước của container image là như nhau cho cả hai mục:

```bash
$ docker images
REPOSITORY                            TAG          IMAGE ID            CREATED         SIZE
bmuschko/java-hello-world             1.1.0        4b676060678b        6 minutes ago   342MB
java-hello-world                      1.1.0        4b676060678b        6 minutes ago   342MB
```

Nếu registry được bảo vệ, bạn cũng sẽ phải cung cấp thông tin xác thực. Với Docker Hub, chúng ta đăng nhập bằng username:

```bash
$ docker login --username=bmuschko
Password: *****
Login Succeeded
```

Cuối cùng, bạn có thể push image lên registry bằng lệnh `push`:

```bash
$ docker push bmuschko/java-hello-world:1.1.0
The push refers to repository [docker.io/bmuschko/java-hello-world]
a7b86a39983a: Pushed
df1b2befe5f0: Pushed
e4db97f0e9ef: Mounted from azul/zulu-openjdk
8e87ff28f1b5: Mounted from azul/zulu-openjdk
1.1.0: digest: sha256:6a5069bd9396a7eded10bf8e24ab251df434c121f8f4293c2d3
```

Bạn có thể tìm thấy container image đã publish thông qua trang web Docker Hub, như minh họa trong Hình 4-2. Tab "Tags" liệt kê tất cả các tag có sẵn của image, bao gồm thông tin chi tiết và tham chiếu nhanh đến lệnh `docker` để pull image.

![Hình 4-2. Tìm kiếm container image trên Docker Hub](images/04-containers/fig-02.png)

*Hình 4-2. Tìm kiếm container image trên Docker Hub*

Giờ đây, bất kỳ ai có quyền truy cập registry đều có thể sử dụng container image bằng lệnh `pull`.

### Lưu và nạp container image

Thay vì publish container image lên một container registry, bạn có thể muốn lưu nó vào một file. File có thể dễ dàng được lưu trữ và sao lưu trên một ổ đĩa dùng chung và không yêu cầu container registry. Lệnh `save` lưu một hoặc nhiều image vào một tar archive. File archive tạo ra chứa tất cả các layer cha cùng tất cả các tag + phiên bản. Lệnh sau lưu container image vào file `java-hello-world.tar`:

```bash
$ docker save -o java-hello-world.tar java-hello-world:1.1.0
```

Để nạp một container image từ tar archive, hãy dùng lệnh `load`. Lệnh này khôi phục cả image lẫn tag. Lệnh sau nạp container image từ file `java-hello-world.tar`:

```bash
$ docker load --input java-hello-world.tar
Loaded image: java-hello-world:1.1.0
```

Image giờ đã có sẵn trong cache, như được hiển thị khi chạy lệnh `images`:

```bash
$ docker images
REPOSITORY              TAG          IMAGE ID            CREATED          SIZE
java-hello-world        1.1.0        4b676060678b        7 minutes ago    342MB
```

### Tìm hiểu thêm

Đến đây bạn đã trải nghiệm các quy trình làm việc phổ biến nhất của developer: container hóa một ứng dụng và push image lên registry. Còn rất nhiều điều cần học về việc build và chạy container, nhưng điều đó nằm ngoài phạm vi của cuốn sách này, và chúng ta sẽ không đi sâu hơn ở đây. Nếu bạn muốn tìm hiểu thêm, tài liệu Docker là một điểm khởi đầu tốt.

## Tóm tắt

Các application developer sử dụng containerization để đóng gói code ứng dụng vào một container image, nhờ đó nó có thể được deploy lên các Kubernetes cluster như một đơn vị phần mềm có thể chạy duy nhất. Quy trình containerization định nghĩa, build, chạy và publish một container image bằng một container runtime engine. Trong chương này, chúng ta đã dùng Docker Engine để minh họa quy trình cho một ứng dụng Java; tuy nhiên, các bước thực hiện cũng sẽ tương tự đối với các ứng dụng viết bằng ngôn ngữ lập trình khác.

## Những điểm cốt yếu cho kỳ thi

**Tích lũy kinh nghiệm thực tế với quy trình containerization**

Pod chạy các container image bên trong một container. Bạn cần hiểu cách định nghĩa, build, chạy và publish một container image tách biệt khỏi Kubernetes. Hãy luyện tập sử dụng công cụ command-line của container runtime engine để thực hiện quy trình này.

**So sánh chức năng của các container runtime engine khác nhau**

Bạn nên làm quen với Docker Engine, đặc biệt là để hiểu quy trình containerization. Tại thời điểm viết sách, Docker Engine vẫn là container runtime engine được sử dụng rộng rãi nhất. Hãy mở rộng bằng cách thử nghiệm với các container runtime engine khác như containerd hoặc Podman.

**Làm quen với các quy trình làm việc khác**

Là một application developer, bạn sẽ phải làm việc với việc định nghĩa, build và chỉnh sửa container image hằng ngày. Container runtime engine hỗ trợ các tính năng và quy trình làm việc khác ít được biết đến hơn. Đọc qua tài liệu của container runtime engine để có cái nhìn rộng hơn cũng chẳng hại gì.

## Bài tập mẫu

Lời giải cho các bài tập này có trong Phụ lục A.

1. Di chuyển đến thư mục *app-a/ch04/containerized-java-app* của GitHub repository *bmuschko/ckad-study-guide* đã được check out. Kiểm tra *Dockerfile*.

   Build container image từ *Dockerfile* với tag `nodejs-hello-world:1.0.0`.

   Chạy một container với container image đó. Làm cho ứng dụng có thể truy cập được trên port 80.

   Thực thi lệnh `curl` hoặc `wget` tới endpoint của ứng dụng.

   Lấy log của container.

2. Sửa đổi *Dockerfile* từ bài tập trước. Thay đổi base image sang tag `20.4-alpine` và thư mục làm việc thành `/node`.

   Build container image từ *Dockerfile* với tag `nodejs-hello-world:1.1.0`.

   Đảm bảo rằng container image đã được tạo bằng cách liệt kê nó.

3. Pull container image `alpine:3.18.2` có sẵn trên Docker Hub.

   Lưu container image vào file *alpine-3.18.2.tar*.

   Xóa container image. Xác minh rằng container image không còn xuất hiện trong danh sách nữa.

   Khôi phục container image từ file *alpine-3.18.2.tar*.

   Xác minh rằng container image có thể được liệt kê.

> **Thực hành thi tương tác**
>
> Hãy thực hành nhiều hơn và kiểm tra mức độ sẵn sàng cho kỳ thi CKAD của bạn bằng cách làm qua danh sách các lab CKAD tương tác của chúng tôi. Mỗi bước của lab phải được hoàn thành chính xác trước khi bạn có thể chuyển sang bước tiếp theo. Nếu bị mắc kẹt, bạn có thể xem lời giải và học cách hoàn thành bước đó.
>
> Lab sau đây bao gồm nội dung từ chương này:
>
> - Defining, Building, and Running a Container Image
