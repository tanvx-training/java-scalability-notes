@@@ cks-sc-image-01
comp: sc-image
level: 1
minutes: 3
title: Chuyển Deployment sang biến thể image nhỏ hơn
context: namespace `storefront`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
refs: cks-study-guide
@@task
Deployment `landing` trong namespace `storefront` đang dùng image `nginx:1.27` dựa trên Debian. Để giảm số gói trong container:

1. Ghi image đang dùng của container vào `/opt/course/31/old-image.txt`.
2. Đổi image sang `nginx:1.27-alpine` và chờ rollout hoàn tất. Giữ nguyên tên container và số replica.
@@setup
```bash
kubectl create namespace storefront
kubectl -n storefront create deployment landing --image=nginx:1.27 --replicas=2
sudo mkdir -p /opt/course/31 && sudo chown "$USER" /opt/course/31
```
@@solution
Lưu giá trị cũ trước khi đổi. `kubectl set image` cần đúng tên container; lệnh `create deployment` đặt tên container theo tên image là `nginx`.

```bash
kubectl -n storefront get deployment landing \
  -o jsonpath='{.spec.template.spec.containers[0].image}' > /opt/course/31/old-image.txt
kubectl -n storefront set image deployment/landing nginx=nginx:1.27-alpine
kubectl -n storefront rollout status deployment landing
```
@@check
```bash
cat /opt/course/31/old-image.txt   # nginx:1.27
kubectl -n storefront get deployment landing -o wide   # IMAGES là nginx:1.27-alpine, READY 2/2
```
@@traps
- Đổi image trước rồi mới ghi tệp thì tệp chứa image mới, mất điểm phần ghi kết quả.
- Sửa trực tiếp Pod thay vì Deployment thì ReplicaSet tạo lại Pod vẫn với image cũ.

@@@ cks-sc-image-02
comp: sc-image
level: 1
minutes: 4
title: Sửa đúng hai chỉ thị không an toàn trong Dockerfile
context: máy trạm, thư mục `/opt/course/32`
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide, ckadbook-04
@@task
Tệp `/opt/course/32/Dockerfile` có đúng hai chỉ thị vi phạm thực hành bảo mật. Sửa hai chỉ thị đó ngay trong tệp:

- Base image phải được ghim vào bản `ubuntu:24.04`.
- Container phải chạy bằng user không phải root, dùng UID `65534`.

Không thêm, xoá hay sửa dòng nào khác. Không cần build image.
@@setup
```bash
sudo mkdir -p /opt/course/32 && sudo chown "$USER" /opt/course/32
cat > /opt/course/32/Dockerfile <<'DOCKER'
FROM ubuntu:latest
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY report.sh /usr/local/bin/report.sh
RUN chmod 0755 /usr/local/bin/report.sh
USER root
ENTRYPOINT ["/usr/local/bin/report.sh"]
DOCKER
cp /opt/course/32/Dockerfile /opt/course/32/Dockerfile.orig
```
@@solution
Hai chỗ sai là tag `latest` (nội dung thay đổi theo thời gian) và `USER root`. Sửa bằng editor, hoặc bằng `sed` cho nhanh.

```bash
sed -i -e 's/^FROM ubuntu:latest$/FROM ubuntu:24.04/' \
  -e 's/^USER root$/USER 65534/' /opt/course/32/Dockerfile
```
@@check
```bash
diff /opt/course/32/Dockerfile.orig /opt/course/32/Dockerfile   # chỉ khác hai dòng FROM và USER
grep -E '^(FROM|USER)' /opt/course/32/Dockerfile   # FROM ubuntu:24.04 và USER 65534
```
@@traps
- Chèn thêm một dòng `USER 65534` mà vẫn để `USER root` là thêm dòng ngoài phạm vi đề cho phép, và nếu chèn phía trên thì container vẫn chạy bằng root.
- Đổi luôn sang image khác như `alpine` khiến `apt-get` không còn dùng được và trái yêu cầu ghim `ubuntu:24.04`.

@@@ cks-sc-image-03
comp: sc-image
level: 2
minutes: 6
title: Thu gọn image Debian chỉ còn những gói ứng dụng cần
context: máy trạm, thư mục `/opt/course/33`
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide, ckadbook-04
@@task
Sửa `/opt/course/33/Dockerfile` để giảm bề mặt tấn công của image:

- Dùng base image `debian:bookworm-slim`.
- Script `healthcheck.sh` chỉ cần `curl` và `ca-certificates`; bỏ mọi gói khác được cài thêm.
- Không cài các gói recommends.
- `apt-get update`, cài gói và xoá danh sách gói của apt phải nằm trong cùng một layer.

Giữ nguyên các chỉ thị `COPY`, `USER` và `CMD`.
@@setup
```bash
sudo mkdir -p /opt/course/33 && sudo chown "$USER" /opt/course/33
printf '#!/bin/sh\ncurl -fsS https://kubernetes.io >/dev/null && echo ok\n' > /opt/course/33/healthcheck.sh
cat > /opt/course/33/Dockerfile <<'DOCKER'
FROM debian:bookworm
RUN apt-get update
RUN apt-get install -y ca-certificates curl vim netcat-openbsd openssh-client
COPY --chmod=0755 healthcheck.sh /usr/local/bin/healthcheck.sh
USER 10001
CMD ["/usr/local/bin/healthcheck.sh"]
DOCKER
```
@@solution
Gộp ba việc vào một `RUN`: xoá `/var/lib/apt/lists` ở một `RUN` riêng không làm image nhỏ đi vì dữ liệu đã nằm trong layer trước.

```bash
cat > /opt/course/33/Dockerfile <<'DOCKER'
FROM debian:bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
COPY --chmod=0755 healthcheck.sh /usr/local/bin/healthcheck.sh
USER 10001
CMD ["/usr/local/bin/healthcheck.sh"]
DOCKER
```
@@check
```bash
grep -E 'vim|netcat|openssh' /opt/course/33/Dockerfile   # không in gì
grep -c '^RUN' /opt/course/33/Dockerfile   # 1
grep -E 'bookworm-slim|no-install-recommends|/var/lib/apt/lists' /opt/course/33/Dockerfile   # đủ cả ba
```
Nếu máy có Docker với BuildKit: `docker build -t health:slim /opt/course/33 && docker run --rm health:slim` in `ok` khi có mạng.
@@traps
- Dùng `--no-install-recommends` mà không liệt kê `ca-certificates`: gói này chỉ là recommends, `curl` sẽ lỗi xác minh chứng chỉ HTTPS.
- Tách `apt-get update` và `rm -rf` ra các `RUN` riêng: dữ liệu vẫn nằm trong layer cũ, image không nhỏ lại.

@@@ cks-sc-image-04
comp: sc-image
level: 2
minutes: 8
title: Viết lại Dockerfile Go thành multi-stage với image chạy tối giản
context: máy trạm, thư mục `/opt/course/34`
docs: Images | https://kubernetes.io/docs/concepts/containers/images/
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide, ckadbook-04
@@task
`/opt/course/34/Dockerfile` đang đóng gói cả toolchain Go vào image chạy. Viết lại tệp này:

- Stage build tên `build`, dùng `golang:1.23-alpine`, tạo binary tĩnh `/out/api`.
- Stage cuối dùng `gcr.io/distroless/static-debian12:nonroot`, chỉ chứa thêm binary tại `/api`.
- Image cuối chạy `/api` bằng user không phải root.
@@setup
```bash
sudo mkdir -p /opt/course/34 && sudo chown "$USER" /opt/course/34
cd /opt/course/34
printf 'module api\n\ngo 1.23\n' > go.mod
cat > main.go <<'GO'
package main

import (
    "fmt"
    "net/http"
)

func main() {
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) { fmt.Fprintln(w, "ok") })
    http.ListenAndServe(":8080", nil)
}
GO
cat > Dockerfile <<'DOCKER'
FROM golang:1.23
WORKDIR /src
COPY . .
RUN go build -o /out/api .
CMD ["/out/api"]
DOCKER
```
@@solution
Distroless static không có libc, shell hay package manager, nên binary phải được build tĩnh (`CGO_ENABLED=0`) và `ENTRYPOINT` phải ở dạng exec.

```bash
cat > /opt/course/34/Dockerfile <<'DOCKER'
FROM golang:1.23-alpine AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /out/api .

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
USER nonroot:nonroot
ENTRYPOINT ["/api"]
DOCKER
```
@@check
```bash
grep -E '^(FROM|COPY|USER|ENTRYPOINT)' /opt/course/34/Dockerfile   # hai FROM, COPY --from=build, ENTRYPOINT dạng ["/api"]
```
Nếu máy có Docker: `docker build -t api:slim /opt/course/34` thành công, `docker run -d -p 8080:8080 api:slim` rồi `curl localhost:8080` trả `ok`.
@@traps
- Viết `ENTRYPOINT /api` (dạng shell) thì container không khởi động được vì distroless không có `/bin/sh`.
- `COPY --from=build /src /` hay chép cả thư mục nguồn sang stage cuối đưa mã nguồn trở lại image, mất tác dụng của multi-stage.

@@@ cks-sc-image-05
comp: sc-image
level: 3
minutes: 10
title: Tách JDK khỏi image chạy của ứng dụng Java
context: máy trạm, thư mục `/opt/course/35`
docs: Security Checklist | https://kubernetes.io/docs/concepts/security/security-checklist/
refs: cks-study-guide, ckadbook-04
@@task
`/opt/course/35/Dockerfile` chạy ứng dụng bằng image JDK, dưới quyền root, kèm cả mã nguồn. Viết lại tệp này:

- Stage build tên `build` dùng `eclipse-temurin:21-jdk`, biên dịch `App.java` và đóng thành `/out/app.jar` có main class `App`.
- Stage cuối dùng `eclipse-temurin:21-jre-alpine`, trong `/app` chỉ có `app.jar`.
- Tạo user `app` với UID `10001` và chạy bằng UID đó.
- Khởi động bằng `ENTRYPOINT` dạng exec: `java -jar /app/app.jar`.
@@setup
```bash
sudo mkdir -p /opt/course/35 && sudo chown "$USER" /opt/course/35
cd /opt/course/35
cat > App.java <<'JAVA'
public class App {
    public static void main(String[] args) {
        System.out.println("report ready");
    }
}
JAVA
cat > Dockerfile <<'DOCKER'
FROM eclipse-temurin:21-jdk
WORKDIR /app
COPY . .
RUN javac App.java
CMD java App
DOCKER
```
@@solution
Trình biên dịch và mã nguồn chỉ nằm ở stage `build`. Image cuối dựa trên Alpine nên tạo user bằng `adduser` của BusyBox (`-D` là không đặt mật khẩu, `-u` là UID).

```bash
cat > /opt/course/35/Dockerfile <<'DOCKER'
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY App.java .
RUN javac -d /out/classes App.java \
    && jar --create --file /out/app.jar --main-class App -C /out/classes .

FROM eclipse-temurin:21-jre-alpine
RUN adduser -D -u 10001 app
COPY --from=build /out/app.jar /app/app.jar
USER 10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
DOCKER
```
@@check
```bash
grep -E '^(FROM|RUN adduser|COPY|USER|ENTRYPOINT)' /opt/course/35/Dockerfile   # hai stage, USER 10001, ENTRYPOINT dạng exec
```
Nếu máy có Docker: `docker build -t report:slim /opt/course/35`, `docker run --rm report:slim` in `report ready`, và `docker run --rm --entrypoint id report:slim -u` in `10001`.
@@traps
- Dùng `useradd` trên image Alpine làm build lỗi vì không có lệnh này; ở đây phải dùng `adduser`.
- `USER` đặt trước `RUN adduser` làm lệnh tạo user chạy không đủ quyền; thiếu `USER` thì container vẫn chạy bằng root.

@@@ cks-sc-image-06
comp: sc-image
level: 2
minutes: 7
title: Tìm và loại bỏ Pod có trình quản lý gói trong container
context: namespace `audit-img`
docs: Get a Shell to a Running Container | https://kubernetes.io/docs/tasks/debug/debug-application/get-shell-running-container/
refs: cks-study-guide
@@task
Quy định của đội bảo mật: container trong namespace `audit-img` không được chứa trình quản lý gói `apk` hoặc `apt-get`. Namespace có 4 Pod, mỗi Pod một container.

1. Kiểm tra từng Pod và ghi tên các Pod vi phạm vào `/opt/course/36/pods.txt`, mỗi tên một dòng.
2. Xoá đúng các Pod vi phạm, giữ nguyên các Pod còn lại.
@@setup
```bash
kubectl create namespace audit-img
kubectl -n audit-img run ingest --image=nginx:1.27-alpine
kubectl -n audit-img run render --image=httpd:2.4
kubectl -n audit-img run sleeper --image=busybox:1.36 --command -- sleep 1d
kubectl -n audit-img run anchor --image=registry.k8s.io/pause:3.10
kubectl -n audit-img wait --for=condition=Ready pod --all --timeout=120s
sudo mkdir -p /opt/course/36 && sudo chown "$USER" /opt/course/36
```
@@solution
Tên image không đủ để kết luận, nên hỏi thẳng từng container. Pod không có shell sẽ làm `exec` lỗi, tức là cũng không có trình quản lý gói kiểu này để chạy.

```bash
for p in $(kubectl -n audit-img get pods -o jsonpath='{.items[*].metadata.name}'); do
  echo "== $p"
  kubectl -n audit-img exec "$p" -- sh -c 'command -v apk || command -v apt-get'
done
```

`ingest` có `/sbin/apk`, `render` có `/usr/bin/apt-get`; hai Pod còn lại không in đường dẫn nào.

```bash
printf 'ingest\nrender\n' > /opt/course/36/pods.txt
kubectl -n audit-img delete pod ingest render
```
@@check
```bash
cat /opt/course/36/pods.txt   # ingest và render
kubectl -n audit-img get pods   # chỉ còn anchor và sleeper
```
@@traps
- Suy ra từ tên image (ví dụ cho rằng `busybox` vi phạm vì có shell) sẽ xoá nhầm; đề hỏi trình quản lý gói, không hỏi shell.
- Chỉ kiểm `apt-get` bỏ sót các image nền Alpine, vốn dùng `apk`.

@@@ cks-sc-image-07
comp: sc-image
level: 3
minutes: 10
title: Gỡ token khỏi image và cấp cho ứng dụng lúc chạy
context: namespace `invoice-ci`, thư mục `/opt/course/37`
docs: Secrets | https://kubernetes.io/docs/concepts/configuration/secret/
refs: cks-study-guide, ckadbook-19
@@task
Image của ứng dụng `invoicer` đang mang theo một token: tệp `/opt/course/37/Dockerfile` đưa token vào qua cả biến môi trường lẫn tệp.

1. Sửa Dockerfile để không layer hay metadata nào của image chứa token. Giữ nguyên các chỉ thị không liên quan tới token.
2. Tạo Secret `invoicer-token` trong `invoice-ci` từ tệp `/opt/course/37/token.txt`, với key `token`.
3. Mount Secret đó vào Deployment `invoicer` tại thư mục `/etc/invoicer`, chỉ đọc.
@@setup
```bash
kubectl create namespace invoice-ci
kubectl -n invoice-ci create deployment invoicer --image=alpine:3.20 -- sleep 1d
sudo mkdir -p /opt/course/37 && sudo chown "$USER" /opt/course/37
cd /opt/course/37
printf 'demo-4f9a2c71' > token.txt
printf 'cat /etc/invoicer/token >/dev/null && echo ready\n' > run.sh
cat > Dockerfile <<'DOCKER'
FROM alpine:3.20
ENV API_TOKEN=demo-4f9a2c71
COPY token.txt /tmp/token.txt
RUN cat /tmp/token.txt > /etc/token.cache && rm /tmp/token.txt /etc/token.cache
COPY run.sh /app/run.sh
USER 10001
CMD ["sh", "/app/run.sh"]
DOCKER
```
@@solution
Xoá tệp ở layer sau không xoá nó khỏi layer `COPY`, còn `ENV` nằm trong cấu hình image. Vì vậy phải bỏ hẳn ba dòng `ENV`, `COPY token.txt` và `RUN` dùng tệp đó.

```bash
sed -i -e '/^ENV API_TOKEN/d' -e '/^COPY token.txt/d' -e '/^RUN cat \/tmp\/token.txt/d' /opt/course/37/Dockerfile
kubectl -n invoice-ci create secret generic invoicer-token --from-file=token=/opt/course/37/token.txt
kubectl -n invoice-ci edit deployment invoicer
```

Trong `spec.template.spec`, thêm `volumeMounts` vào container và `volumes` ở cấp Pod.

```yaml
# trong containers[0]
containers:
- name: alpine
  image: alpine:3.20
  command: ["sleep", "1d"]
  volumeMounts:
  - name: token
    mountPath: /etc/invoicer
    readOnly: true
# cùng cấp với containers
volumes:
- name: token
  secret:
    secretName: invoicer-token
```
@@check
```bash
grep -iE 'token' /opt/course/37/Dockerfile   # không in gì
kubectl -n invoice-ci rollout status deployment invoicer
kubectl -n invoice-ci exec deploy/invoicer -- cat /etc/invoicer/token   # demo-4f9a2c71
kubectl -n invoice-ci exec deploy/invoicer -- touch /etc/invoicer/x   # lỗi Read-only file system
```
@@traps
- Chỉ giữ lại lệnh `rm` hoặc gộp thêm `rm` ở layer sau: tệp vẫn lấy ra được từ layer `COPY`.
- Chuyển token sang `ARG` vẫn để lộ giá trị trong lịch sử image khi `RUN` dùng tới nó.
- Đặt `--from-file` không kèm `token=` thì key mang tên `token.txt` và đường dẫn trong container thành `/etc/invoicer/token.txt`.

@@@ cks-sc-image-08
comp: sc-image
level: 2
minutes: 6
title: Kiểm tra tiến trình trong container không có shell
context: namespace `edge-min`
docs: Debug Running Pods | https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
docs: Ephemeral Containers | https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/
refs: ckadbook-15
@@task
Pod `gateway` trong namespace `edge-min` có container `app` dùng image tối giản, không có shell. Không được sửa image, xoá hay tạo lại Pod.

1. Gắn vào Pod một ephemeral container tên `inspect`, image `busybox:1.36`, nhìn thấy được tiến trình của container `app`.
2. Từ container đó, ghi output của lệnh `ps` vào `/opt/course/38/ps.txt`.
@@setup
```bash
kubectl create namespace edge-min
cat <<'YAML' | kubectl apply -f -
apiVersion: v1
kind: Pod
metadata:
  name: gateway
  namespace: edge-min
spec:
  containers:
  - name: app
    image: registry.k8s.io/pause:3.10
YAML
kubectl -n edge-min wait --for=condition=Ready pod/gateway --timeout=60s
sudo mkdir -p /opt/course/38 && sudo chown "$USER" /opt/course/38
```
@@solution
Image tối giản không `exec` vào được, nên dùng `kubectl debug`. Cờ `--target=app` cho ephemeral container dùng chung PID namespace với container `app`; `sleep` giữ nó sống để chạy lệnh và lấy output.

```bash
kubectl -n edge-min debug gateway --image=busybox:1.36 --target=app -c inspect -- sleep 3600
kubectl -n edge-min get pod gateway -o jsonpath='{.status.ephemeralContainerStatuses[0].state}'
```

Khi trạng thái là `running`, chạy `ps` trong container đó.

```bash
kubectl -n edge-min exec gateway -c inspect -- ps > /opt/course/38/ps.txt
```
@@check
```bash
grep '/pause' /opt/course/38/ps.txt   # có tiến trình /pause của container app
kubectl -n edge-min get pod gateway -o jsonpath='{.spec.ephemeralContainers[0].name} {.spec.ephemeralContainers[0].targetContainerName}'   # inspect app
kubectl -n edge-min get pod gateway   # RESTARTS vẫn là 0
```
@@traps
- Thiếu `--target=app` thì `ps` chỉ thấy tiến trình của chính container `inspect`, tệp kết quả không có `/pause`.
- Ephemeral container không sửa hay xoá được sau khi thêm; gõ sai tên thì phải thêm một container mới đúng tên.
